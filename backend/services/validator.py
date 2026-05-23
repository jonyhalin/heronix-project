# -*- coding: utf-8 -*-
"""后端二次校验。"""

from __future__ import annotations

from datetime import datetime
from typing import List

from sqlalchemy.orm import Session

from backend.crud import members as crud_members
from backend.schemas.chat import TaskDraft, ValidationResult


def _parse_datetime(value: str) -> bool:
    if not value:
        return False
    try:
        datetime.fromisoformat(value)
        return True
    except ValueError:
        try:
            datetime.strptime(value, "%Y-%m-%d %H:%M:%S")
            return True
        except ValueError:
            return False


def validate_task_draft(db: Session, draft: TaskDraft) -> ValidationResult:
    missing: List[str] = []
    questions: List[str] = []

    if not draft.title or not draft.title.strip():
        missing.append("title")
        questions.append("这个任务的标题/要做什么？")

    if not draft.description or not draft.description.strip():
        missing.append("description")
        questions.append("能简单说一句要做什么以及完成标准吗？")

    if not draft.member_id:
        missing.append("member_id")
        questions.append("这件事派给谁来做？")
    elif crud_members.get_member_by_id(db, int(draft.member_id)) is None:
        missing.append("member_id")
        questions.append("我没有匹配到这个家庭成员，你要派给谁？")

    if not draft.deadline_at:
        missing.append("deadline_at")
        questions.append("希望对方什么时候前完成？")
    elif not _parse_datetime(draft.deadline_at):
        missing.append("deadline_at")
        questions.append("截止时间没看明白，能再说一次具体日期和时间吗？")

    is_complete = len(missing) == 0
    if is_complete or not questions:
        question = None
    else:
        numbered = "\n".join(f"{i}. {q}" for i, q in enumerate(questions, 1))
        question = f"为了帮你创建这个任务，还需要补充以下信息：\n{numbered}"

    return ValidationResult(
        is_complete=is_complete,
        question=question,
        missing_fields=missing,
    )
