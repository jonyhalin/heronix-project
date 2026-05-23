"""端到端验证脚本：
  Part A. 语音识别端点 /api/asr/transcribe 是否能跑通 fun-asr-realtime
  Part B. 模拟"语音识别完文本 → /api/tasks/llm-chat-create"的多轮链路：
            轮1：识别出"让弟弟办点事"  ->  期望 need_more_info
            轮2：识别出"今晚 8 点前"   ->  期望 need_more_info（还缺更多）

运行方式：
    cd D:\\python10\\family-backstage
    python test_voice_flow.py
"""

from __future__ import annotations

import io
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

BASE = "http://127.0.0.1:8000"
DEFAULT_TOKEN = "token_tangning"


def _http_post_json(url: str, body: dict, *, timeout: float = 60.0, token: str = DEFAULT_TOKEN) -> dict:
    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Content-Type": "application/json",
            "x-token": token,
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def _http_get(url: str, *, timeout: float = 30.0) -> bytes:
    with urllib.request.urlopen(url, timeout=timeout) as r:
        return r.read()


def _http_post_multipart(url: str, filename: str, file_bytes: bytes, fields: dict, *, timeout: float = 90.0) -> dict:
    boundary = "----testboundary" + uuid.uuid4().hex
    buf = io.BytesIO()
    for k, v in fields.items():
        buf.write(f"--{boundary}\r\n".encode())
        buf.write(f'Content-Disposition: form-data; name="{k}"\r\n\r\n'.encode())
        buf.write(str(v).encode("utf-8"))
        buf.write(b"\r\n")
    buf.write(f"--{boundary}\r\n".encode())
    buf.write(
        f'Content-Disposition: form-data; name="audio"; filename="{filename}"\r\n'.encode()
    )
    buf.write(b"Content-Type: audio/wav\r\n\r\n")
    buf.write(file_bytes)
    buf.write(b"\r\n")
    buf.write(f"--{boundary}--\r\n".encode())
    body = buf.getvalue()
    req = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": f"multipart/form-data; boundary={boundary}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return {"_http_error": e.code, "_body": e.read().decode("utf-8", errors="replace")}


def part_a_asr() -> None:
    print("=" * 60)
    print("[A] 语音识别端点测试")
    print("=" * 60)
    sample_url = "https://dashscope.oss-cn-beijing.aliyuncs.com/samples/audio/paraformer/hello_world_female2.wav"
    print(f"  下载官方示例 WAV: {sample_url}")
    try:
        wav_bytes = _http_get(sample_url, timeout=30.0)
    except Exception as e:
        print(f"  [跳过] 下载示例音频失败: {e}")
        return
    print(f"  音频大小: {len(wav_bytes)} bytes")

    print("  POST /api/asr/transcribe (format=wav) ...")
    t0 = time.time()
    resp = _http_post_multipart(
        f"{BASE}/api/asr/transcribe",
        filename="hello_world.wav",
        file_bytes=wav_bytes,
        fields={"format": "wav"},
    )
    dt = time.time() - t0
    print(f"  耗时 {dt:.2f}s")
    print("  响应:", json.dumps(resp, ensure_ascii=False, indent=2))
    if isinstance(resp, dict) and resp.get("code") == 0:
        text = (resp.get("data") or {}).get("text", "")
        print(f"  ==> 识别文本: {text!r}")
    else:
        print("  ==> 识别失败，请查看服务端日志（最常见原因：API Key 不对 或 fun-asr-realtime 在你的账号下未开通）")


def part_b_llm_multiturn() -> None:
    print()
    print("=" * 60)
    print("[B] 模拟语音文本 -> LLM 多轮链路：need_more_info -> need_more_info")
    print("=" * 60)
    messages = []
    current_draft = None

    rounds = [
        ("让弟弟办点事", "[轮1] 故意只给很模糊的描述，应当 need_more_info"),
        ("今晚 8 点前", "[轮2] 只补充时间，依然 need_more_info（缺标题/接收人具体动作/细节）"),
    ]

    for idx, (user_text, hint) in enumerate(rounds, 1):
        print(f"\n  {hint}")
        print(f"    user say: {user_text}")
        messages.append({"role": "user", "content": user_text})
        try:
            resp = _http_post_json(
                f"{BASE}/api/tasks/llm-chat-create",
                {
                    "messages": messages,
                    "currentDraft": current_draft,
                },
                timeout=60.0,
            )
        except urllib.error.HTTPError as e:
            print(f"    HTTP {e.code}: {e.read().decode('utf-8', errors='replace')}")
            return
        except Exception as e:
            print(f"    请求异常: {e}")
            return

        if resp.get("code") != 0:
            print(f"    [失败] code={resp.get('code')} message={resp.get('message')}")
            return
        data = resp.get("data") or {}
        status = data.get("status")
        question = data.get("question")
        missing = data.get("missingFields")
        current_draft = data.get("draft")
        print(f"    status={status}, missingFields={missing}")
        if question:
            print(f"    LLM 追问 ↓\n      " + question.replace("\n", "\n      "))
        messages.append({"role": "assistant", "content": question or ""})

        if status != "need_more_info":
            print("    [注意] 本轮没返回 need_more_info；如果是模型一次性就把任务建出来了，说明判断偏宽松，但链路本身是通的。")
            return

    print("\n  [B] 两轮 need_more_info 链路均通过，语音接入未破坏既有多轮流程。")


def health() -> None:
    print("[*] 健康检查 ...")
    try:
        with urllib.request.urlopen(f"{BASE}/health", timeout=3.0) as r:
            print("    /health ->", r.read().decode("utf-8"))
    except Exception as e:
        print(f"    /health 不可达，服务可能没启动: {e}")
        sys.exit(1)


if __name__ == "__main__":
    health()
    part_a_asr()
    part_b_llm_multiturn()
