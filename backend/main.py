# -*- coding: utf-8 -*-
import logging
import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from backend.core.deps import get_current_member
from backend.core.settings import get_settings
from backend.models import FamilyMember
from backend.routers import asr, chat, evidence, members, tasks


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

settings = get_settings()

app = FastAPI(
    title="家庭后台 API",
    description="黑客松 MVP 接口服务：待办流转 + LLM 对话建任务 + 语音识别",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
os.makedirs(STATIC_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

app.include_router(members.router)
app.include_router(tasks.router)
app.include_router(evidence.router)
app.include_router(chat.router)
app.include_router(asr.router)


@app.get("/", tags=["系统"])
def read_root():
    return {
        "status": "healthy",
        "message": "欢迎使用家庭后台 API 服务！",
        "docs_url": "/docs",
        "test_ui": "/test",
    }


@app.get("/health", tags=["系统"])
def health_check():
    return {"status": "ok"}


@app.get("/test", include_in_schema=False, tags=["系统"])
def test_ui():
    """内置的多轮对话 + 语音测试页面。"""
    return FileResponse(os.path.join(STATIC_DIR, "test.html"))


@app.get("/api/members/me", tags=["家庭成员"])
def get_my_info(current_member: FamilyMember = Depends(get_current_member)):
    return {
        "id": current_member.id,
        "display_name": current_member.display_name,
        "role": current_member.role,
    }
