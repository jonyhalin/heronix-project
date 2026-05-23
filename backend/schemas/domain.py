# -*- coding: utf-8 -*-
from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional

# ==========================================
# 家庭成员相关 Schema
# ==========================================
class MemberResponse(BaseModel):
    id: int
    display_name: str = Field(..., description="家庭称呼")
    role: str = Field(..., description="系统角色")

    class Config:
        from_attributes = True  # 允许直接从 SQLAlchemy ORM 对象转换


# ==========================================
# 任务证据相关 Schema
# ==========================================
class EvidenceResponse(BaseModel):
    id: int
    task_id: int
    uploader_member_id: int
    file_url: str = Field(..., description="证据图片相对 URL")
    created_at: datetime

    class Config:
        from_attributes = True


# ==========================================
# 任务相关 Schema
# ==========================================
class TaskCreate(BaseModel):
    title: str = Field(..., max_length=128, description="任务简洁标题")
    description: Optional[str] = Field(None, description="原始语境或具体要求")
    member_id: Optional[int] = Field(None, description="指定负责人 ID，为空则进等待接住池")
    deadline_at: Optional[datetime] = Field(None, description="截止时间")


class TaskTransfer(BaseModel):
    target_member_id: int = Field(..., description="转交目标的成员 ID")


class TaskResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    creator_id: int
    creator: MemberResponse = Field(..., description="创建人简要信息")
    member_id: Optional[int]
    member: Optional[MemberResponse] = Field(None, description="当前责任人简要信息")
    deadline_at: Optional[datetime]
    status: str = Field(..., description="状态：pending_accept/accepted/in_progress/completed")
    created_at: datetime
    updated_at: datetime
    evidences: List[EvidenceResponse] = Field(default=[], description="完成凭证图片列表")

    class Config:
        from_attributes = True
