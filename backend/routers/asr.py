# -*- coding: utf-8 -*-
"""语音识别 API。"""

from __future__ import annotations

import logging
import os
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from backend.services.asr import ASRError, normalize_format, transcribe_audio
from backend.utils.response import ok


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/asr", tags=["语音识别"])

MAX_AUDIO_BYTES = 20 * 1024 * 1024


@router.post("/transcribe")
async def transcribe(
    audio: UploadFile = File(..., description="录音文件，建议 16kHz 单声道 WAV"),
    format: Optional[str] = Form(default=None, description="音频格式，可选 wav/mp3/opus..."),
):
    if audio is None:
        raise HTTPException(status_code=400, detail="缺少 audio 文件")

    data = await audio.read()
    if not data:
        raise HTTPException(status_code=400, detail="audio 内容为空")
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="音频过大，请控制在 20MB 以内")

    ext = os.path.splitext(audio.filename or "")[1].lstrip(".").lower()
    fmt = normalize_format(format or ext or None, audio.content_type)

    logger.info(
        "ASR 收到音频: filename=%s, content_type=%s, size=%d, used_format=%s",
        audio.filename,
        audio.content_type,
        len(data),
        fmt,
    )

    try:
        text = await transcribe_audio(data, fmt)
    except ASRError as exc:
        logger.warning("ASR 失败: %s", exc)
        raise HTTPException(status_code=502, detail=str(exc))
    except Exception as exc:
        logger.exception("ASR 未知异常: %s", exc)
        raise HTTPException(status_code=500, detail=f"语音识别失败: {exc}")

    return ok({"text": text})
