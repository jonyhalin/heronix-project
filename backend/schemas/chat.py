# -*- coding: utf-8 -*-
"""LLM 对话式建任务相关的 Pydantic 模型。"""

from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


DecisionStatus = Literal["need_more_info", "ready_to_create"]


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class TaskDraft(BaseModel):
    """任务草稿，字段对应 tasks 表可写入列。"""

    title: Optional[str] = Field(default=None, description="任务精炼标题")
    description: Optional[str] = Field(default=None, description="任务的具体要求或原始语境描述")
    member_id: Optional[int] = Field(default=None, description="当前被指派/负责该任务的成员 ID")
    deadline_at: Optional[str] = Field(default=None, description="截止时间，ISO8601")


class TaskDraftDecision(BaseModel):
    status: DecisionStatus
    question: Optional[str] = None
    missing_fields: List[str] = Field(default_factory=list)
    draft: TaskDraft


class ValidationResult(BaseModel):
    is_complete: bool
    question: Optional[str] = None
    missing_fields: List[str] = Field(default_factory=list)


class LLMChatCreateRequest(BaseModel):
    """对话式建任务请求体。创建者身份由 x-token 决定，不在 body 中传递。"""

    messages: List[ChatMessage] = Field(description="本轮对话的全部 messages")
    currentDraft: Optional[TaskDraft] = Field(default=None, description="上一轮 LLM 返回的草稿")
