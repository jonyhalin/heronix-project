# -*- coding: utf-8 -*-
from sqlalchemy.orm import Session
from sqlalchemy import or_
from datetime import datetime
from typing import Optional
from backend.models import Task, FamilyMember, EvidenceFile
from backend.schemas import TaskCreate

def create_task(db: Session, task_in: TaskCreate, creator_id: int) -> Task:
    """
    在数据库中创建任务。
    如果指派了负责人，并且负责人是创建人自己，直接默认已接住 (accepted)；
    否则（未指派或指派给别人），处于待接住 (pending_accept) 状态。
    """
    if task_in.member_id:
        initial_status = "accepted" if task_in.member_id == creator_id else "pending_accept"
    else:
        initial_status = "pending_accept"

    db_task = Task(
        title=task_in.title,
        description=task_in.description,
        creator_id=creator_id,
        member_id=task_in.member_id,
        deadline_at=task_in.deadline_at,
        status=initial_status
    )
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task


def get_tasks(db: Session, member_id: int, status_filter: Optional[str] = None):
    """
    根据过滤条件查询相关任务列表。
    """
    query = db.query(Task)
    if status_filter:
        if status_filter == "pending_accept":
            # 待接住：指派人为空，或指派给当前登录人但尚未被“接住”的任务
            query = query.filter(
                Task.status == "pending_accept",
                or_(Task.member_id == None, Task.member_id == member_id)
            )
        else:
            # 其他状态：当前登录人负责的，或当前登录人发起的
            query = query.filter(
                Task.status == status_filter,
                or_(Task.member_id == member_id, Task.creator_id == member_id)
            )
    else:
        # 获取与当前用户有关的全部任务
        query = query.filter(
            or_(
                Task.member_id == member_id,
                Task.creator_id == member_id,
                Task.member_id == None
            )
        )
    return query.order_by(Task.created_at.desc()).all()


def get_task_by_id(db: Session, task_id: int) -> Optional[Task]:
    """
    根据任务ID获取任务详情
    """
    return db.query(Task).filter(Task.id == task_id).first()


def accept_task(db: Session, task: Task, member_id: int) -> Task:
    """
    更新任务负责人为指定成员，并将状态置为已接住 (accepted)
    """
    task.member_id = member_id
    task.status = "accepted"
    db.commit()
    db.refresh(task)
    return task


def transfer_task(db: Session, task: Task, target_member_id: int) -> Task:
    """
    将任务转交给另一个成员，并将状态恢复为待接住 (pending_accept) 状态
    """
    task.member_id = target_member_id
    task.status = "pending_accept"
    db.commit()
    db.refresh(task)
    return task


def complete_task(db: Session, task: Task) -> Task:
    """
    完成任务。状态扭转为已完成 (completed)。
    """
    task.status = "completed"
    db.commit()
    db.refresh(task)
    return task
