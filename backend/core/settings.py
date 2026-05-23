# -*- coding: utf-8 -*-
"""统一读取 backend/.env 中的配置。"""

from __future__ import annotations

import os
from functools import lru_cache
from typing import List, Optional

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_PATH = os.path.join(BASE_DIR, ".env")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_PATH if os.path.exists(ENV_PATH) else ".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ---------- 数据库 ----------
    DB_HOST: str = "127.0.0.1"
    DB_PORT: str = "3306"
    DB_USER: str = "root"
    DB_PASSWORD: str = "your_mysql_password_here"
    DB_NAME: str = "family_todo_db"

    # ---------- LLM ----------
    LLM_API_KEY: str = "your_dashscope_api_key_here"
    LLM_BASE_URL: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    LLM_MODEL: str = "qwen-plus"
    LLM_TEMPERATURE: float = 0.2

    # 兼容 family 原有命名
    DASHSCOPE_API_KEY: Optional[str] = None

    # ---------- 语音识别 (DashScope Fun-ASR) ----------
    ASR_API_KEY: Optional[str] = None
    ASR_BASE_URL: str = "https://dashscope.aliyuncs.com/api/v1"
    ASR_MODEL: str = "fun-asr-realtime"
    ASR_TIMEOUT: float = 60.0

    # ---------- 服务 ----------
    APP_HOST: str = "127.0.0.1"
    APP_PORT: int = 8000
    CORS_ORIGINS: str = "*"

    @property
    def llm_api_key(self) -> str:
        return (self.DASHSCOPE_API_KEY or self.LLM_API_KEY or "").strip()

    @property
    def asr_api_key(self) -> str:
        return (self.ASR_API_KEY or self.llm_api_key or "").strip()

    @property
    def cors_origins_list(self) -> List[str]:
        raw = (self.CORS_ORIGINS or "").strip()
        if not raw or raw == "*":
            return ["*"]
        return [o.strip() for o in raw.split(",") if o.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
