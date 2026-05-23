# -*- coding: utf-8 -*-
import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.core import get_db
from backend.models import FamilyMember
from backend.schemas import TaskResponse, TaskCreate, TaskTransfer
from backend.core.deps import get_current_member
from backend.crud import tasks as crud_tasks
from backend.crud import members as crud_members

router = APIRouter(
    prefix="/api/tasks",
    tags=["待办任务"]
)

# 确保本地静态上传文件夹存在
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    task_in: TaskCreate,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    创建待办任务。
    由 LLM 提取成功并经由用户确认后，调用此接口写入数据库。
    如果指定了负责人，则验证其合法性。
    """
    if task_in.member_id:
        assigned_member = crud_members.get_member_by_id(db, task_in.member_id)
        if not assigned_member:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"被指派的家庭成员 (ID: {task_in.member_id}) 不存在"
            )
            
    # 调用 crud 模块写入数据库
    return crud_tasks.create_task(db, task_in, current_member.id)


@router.get("", response_model=List[TaskResponse])
def list_tasks(
    status_filter: Optional[str] = None,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    获取当前用户相关的任务列表。
    """
    return crud_tasks.get_tasks(db, current_member.id, status_filter)


@router.get("/{task_id}", response_model=TaskResponse)
def get_task_detail(
    task_id: int,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    获取单个任务详情。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务未找到"
        )
    return task


@router.patch("/{task_id}/accept", response_model=TaskResponse)
def accept_task(
    task_id: int,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    【我接住】操作。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务未找到")
        
    if task.status != "pending_accept":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"任务状态为 {task.status}，无法执行接住操作"
        )

    return crud_tasks.accept_task(db, task, current_member.id)


@router.patch("/{task_id}/transfer", response_model=TaskResponse)
def transfer_task(
    task_id: int,
    transfer_in: TaskTransfer,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    【转交】操作。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务未找到")
        
    if task.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="已完成的任务无法再进行转交"
        )

    # 验证目标成员是否存在
    target_member = crud_members.get_member_by_id(db, transfer_in.target_member_id)
    if not target_member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail=f"目标转交家庭成员 (ID: {transfer_in.target_member_id}) 不存在"
        )

    return crud_tasks.transfer_task(db, task, transfer_in.target_member_id)


@router.patch("/{task_id}/start", response_model=TaskResponse)
def start_task(
    task_id: int,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    【开始执行】操作。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务未找到")
        
    if task.status != "accepted":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"任务状态为 {task.status}，无法执行开始操作"
        )

    return crud_tasks.start_task(db, task)


@router.patch("/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: int,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    【完成待办】操作。
    必须事先已上传过图片凭证。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务未找到")
        
    if task.status == "completed":
        return task

    # 凭证强校验：确保当前任务下已有凭证记录
    from backend.crud import evidence as crud_evidence
    evidences = crud_evidence.get_evidences_by_task(db, task_id)
    if not evidences:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="任务完成凭证缺失，必须先上传相关图片才能标记为完成"
        )

    # 调用 crud 模块修改状态
    return crud_tasks.complete_task(db, task)
