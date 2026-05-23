# -*- coding: utf-8 -*-
"""语音识别（DashScope Fun-ASR）调用封装。"""

from __future__ import annotations

import base64
import logging
from typing import Optional

import httpx

from backend.core.settings import get_settings


logger = logging.getLogger(__name__)

SUPPORTED_FORMATS = {"wav", "mp3", "opus", "aac", "amr", "flac", "ogg"}

_MIME_TO_FORMAT = {
    "audio/wav": "wav",
    "audio/x-wav": "wav",
    "audio/wave": "wav",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/ogg": "opus",
    "audio/opus": "opus",
    "audio/webm": "opus",
    "audio/aac": "aac",
    "audio/flac": "flac",
    "audio/amr": "amr",
}


class ASRError(RuntimeError):
    """语音识别失败时抛出的异常。"""


def normalize_format(audio_format: Optional[str], content_type: Optional[str] = None) -> str:
    if audio_format:
        fmt = audio_format.lower().lstrip(".")
        if fmt == "webm":
            fmt = "opus"
        if fmt in SUPPORTED_FORMATS:
            return fmt

    if content_type:
        ct = content_type.split(";")[0].strip().lower()
        if ct in _MIME_TO_FORMAT:
            return _MIME_TO_FORMAT[ct]

    return "wav"


async def transcribe_audio(
    audio_bytes: bytes,
    audio_format: str = "wav",
    *,
    timeout: Optional[float] = None,
) -> str:
    if not audio_bytes:
        raise ASRError("音频内容为空")

    settings = get_settings()
    api_key = settings.asr_api_key
    if not api_key or api_key.startswith("your_"):
        raise ASRError("尚未配置可用的 ASR API Key（请在 .env 中设置 LLM_API_KEY 或 DASHSCOPE_API_KEY）")

    fmt = audio_format.lower().lstrip(".")
    if fmt == "webm":
        fmt = "opus"
    if fmt not in SUPPORTED_FORMATS:
        raise ASRError(f"不支持的音频格式：{audio_format}")

    audio_b64 = base64.b64encode(audio_bytes).decode("ascii")
    mime = f"audio/{'mpeg' if fmt == 'mp3' else fmt}"

    body = {
        "model": settings.ASR_MODEL,
        "input": {
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"audio": f"data:{mime};base64,{audio_b64}"},
                    ],
                }
            ]
        },
        "parameters": {"format": fmt},
        "resources": [],
    }

    url = f"{settings.ASR_BASE_URL.rstrip('/')}/services/aigc/multimodal-generation/generation"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "X-DashScope-SSE": "disable",
    }

    try:
        async with httpx.AsyncClient(timeout=timeout or settings.ASR_TIMEOUT) as client:
            resp = await client.post(url, headers=headers, json=body)
    except httpx.HTTPError as exc:
        logger.exception("ASR 网络异常: %s", exc)
        raise ASRError(f"调用语音识别服务网络异常: {exc}") from exc

    if resp.status_code != 200:
        try:
            err_payload = resp.json()
        except Exception:
            err_payload = {"text": resp.text}
        logger.error("ASR 返回非 200: status=%s, body=%s", resp.status_code, err_payload)
        raise ASRError(
            f"语音识别失败 (HTTP {resp.status_code}): "
            f"{err_payload.get('message') or err_payload.get('text') or err_payload}"
        )

    try:
        data = resp.json()
    except Exception as exc:
        raise ASRError(f"语音识别返回不是合法 JSON: {exc}") from exc

    text = _extract_text(data)
    if text is None:
        logger.error("ASR 返回结构异常: %s", data)
        raise ASRError("语音识别返回结构异常，未能解析出文本")

    return text.strip()


def _extract_text(payload: dict) -> Optional[str]:
    if not isinstance(payload, dict):
        return None

    output = payload.get("output")
    if not isinstance(output, dict):
        return None

    text = output.get("text")
    if isinstance(text, str):
        return text

    sentence = output.get("sentence")
    if isinstance(sentence, dict):
        s_text = sentence.get("text")
        if isinstance(s_text, str):
            return s_text

    choices = output.get("choices")
    if isinstance(choices, list) and choices:
        msg = choices[0].get("message") if isinstance(choices[0], dict) else None
        if isinstance(msg, dict):
            content = msg.get("content")
            if isinstance(content, str):
                return content
            if isinstance(content, list):
                parts = []
                for item in content:
                    if isinstance(item, dict):
                        t = item.get("text")
                        if isinstance(t, str):
                            parts.append(t)
                if parts:
                    return "".join(parts)

    return None
