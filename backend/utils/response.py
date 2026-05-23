# -*- coding: utf-8 -*-
"""LLM / ASR 接口统一返回结构 `{code, message, data}`。"""

from __future__ import annotations

from typing import Any, Optional


def ok(data: Any = None, message: str = "ok") -> dict:
    return {"code": 0, "message": message, "data": data}


def fail(message: str, code: int = 1, data: Optional[Any] = None) -> dict:
    return {"code": code, "message": message, "data": data}
