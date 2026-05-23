# -*- coding: utf-8 -*-
import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from backend.core import get_db
from backend.models import FamilyMember
from backend.schemas.domain import EvidenceResponse
from backend.core.deps import get_current_member
from backend.crud import tasks as crud_tasks
from backend.crud import evidence as crud_evidence

router = APIRouter(
    prefix="/api/tasks",
    tags=["任务凭证"]
)

# 确保本地静态上传文件夹存在
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/{task_id}/evidence", response_model=EvidenceResponse, status_code=status.HTTP_201_CREATED)
def upload_evidence(
    task_id: int,
    evidence_file: UploadFile = File(...),
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    【上传凭证】操作。
    为指定的任务上传图片凭证。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务未找到")

    # 处理图片上传逻辑
    file_ext = os.path.splitext(evidence_file.filename)[1].lower()
    if file_ext not in [".jpg", ".jpeg", ".png", ".gif"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="只支持上传 JPG, JPEG, PNG, GIF 格式的图片证据"
        )
        
    # 重命名文件防重名
    filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)
    
    # 写入磁盘存储
    try:
        with open(file_path, "wb") as buffer:
            buffer.write(evidence_file.file.read())
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"服务器保存凭证图片失败: {str(e)}"
        )
        
    # 调用 crud 模块保存图片记录
    relative_url = f"/static/uploads/{filename}"
    return crud_evidence.create_evidence(db, task_id, current_member.id, relative_url)

@router.get("/{task_id}/evidence", response_model=List[EvidenceResponse])
def get_evidences(
    task_id: int,
    current_member: FamilyMember = Depends(get_current_member),
    db: Session = Depends(get_db)
):
    """
    获取指定任务的凭证列表。
    """
    task = crud_tasks.get_task_by_id(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="任务未找到")
        
    return crud_evidence.get_evidences_by_task(db, task_id)
