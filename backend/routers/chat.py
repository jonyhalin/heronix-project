# -*- coding: utf-8 -*-
"""LLM 对话式建任务 API。"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.core import get_db
from backend.core.deps import get_current_member
from backend.crud import members as crud_members
from backend.crud import tasks as crud_tasks
from backend.models import FamilyMember
from backend.schemas import TaskCreate, TaskResponse
from backend.schemas.chat import LLMChatCreateRequest, TaskDraft
from backend.services.llm_chain import get_chain
from backend.services.validator import validate_task_draft
from backend.utils.response import ok


logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/tasks", tags=["LLM 对话建任务"])


def _parse_deadline(value: str) -> datetime:
    try:
        return datetime.fromisoformat(value)
    except ValueError:
        return datetime.strptime(value, "%Y-%m-%d %H:%M:%S")


def _draft_to_task_create(draft: TaskDraft) -> TaskCreate:
    return TaskCreate(
        title=(draft.title or "").strip(),
        description=(draft.description or "").strip(),
        member_id=int(draft.member_id) if draft.member_id is not None else None,
        deadline_at=_parse_deadline(draft.deadline_at) if draft.deadline_at else None,
    )


@router.post("/llm-chat-create")
async def llm_chat_create(
    payload: LLMChatCreateRequest,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    """多轮对话创建任务。信息齐全后写入 tasks 表并返回 TaskResponse。"""
    if not payload.messages:
        raise HTTPException(status_code=400, detail="messages 不能为空")

    chain = get_chain()
    members_text = crud_members.render_members_for_prompt(db)

    try:
        decision = await chain.ainvoke(
            messages=payload.messages,
            members_text=members_text,
            current_draft=payload.currentDraft,
            now=datetime.now(),
        )
    except Exception as exc:
        logger.exception("LLM 调用失败: %s", exc)
        return ok(
            {
                "status": "need_more_info",
                "question": "我没有理解清楚这个任务，请重新描述一下要做什么、谁负责、什么时候完成。",
                "missingFields": [],
                "draft": (payload.currentDraft or TaskDraft()).model_dump(),
            },
            message="need_more_info",
        )

    validation = validate_task_draft(db, decision.draft)

    if decision.status == "need_more_info" or not validation.is_complete:
        return ok(
            {
                "status": "need_more_info",
                "question": decision.question or validation.question,
                "missingFields": list(
                    dict.fromkeys(decision.missing_fields + validation.missing_fields)
                ),
                "draft": decision.draft.model_dump(),
            },
            message="need_more_info",
        )

    task_in = _draft_to_task_create(decision.draft)
    if task_in.member_id:
        assigned_member = crud_members.get_member_by_id(db, task_in.member_id)
        if not assigned_member:
            raise HTTPException(status_code=400, detail=f"member_id={task_in.member_id} 不存在")

    task = crud_tasks.create_task(db, task_in, current_member.id)
    task_response = TaskResponse.model_validate(task)

    return ok(
        {
            "status": "created",
            "task": task_response.model_dump(mode="json"),
            "llmRaw": decision.model_dump(),
        },
        message="created",
    )
