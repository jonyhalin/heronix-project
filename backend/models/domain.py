# -*- coding: utf-8 -*-
from datetime import datetime
from sqlalchemy import Column, BigInteger, String, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from backend.core import Base

class FamilyMember(Base):
    """
    家庭成员模型，对应 MySQL 中的 family_members 表
    """
    __tablename__ = "family_members"

    id = Column(BigInteger, primary_key=True, autoincrement=True, comment="成员ID")
    display_name = Column(String(64), nullable=False, comment="显示名字")
    role = Column(String(32), nullable=False, comment="角色（如 coordinator, helper 等）")
    mock_login_token = Column(String(64), nullable=False, unique=True, comment="免密登录Token")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    # 关联关系
    created_tasks = relationship("Task", foreign_keys="Task.creator_id", back_populates="creator")
    assigned_tasks = relationship("Task", foreign_keys="Task.member_id", back_populates="member")
    evidences = relationship("EvidenceFile", back_populates="uploader")


class Task(Base):
    """
    代办任务模型，对应 MySQL 中的 tasks 表
    """
    __tablename__ = "tasks"

    id = Column(BigInteger, primary_key=True, autoincrement=True, comment="任务ID")
    title = Column(String(128), nullable=False, comment="任务标题")
    description = Column(Text, nullable=True, comment="任务描述")
    creator_id = Column(BigInteger, ForeignKey("family_members.id", ondelete="CASCADE"), nullable=False, comment="创建者ID")
    member_id = Column(BigInteger, ForeignKey("family_members.id", ondelete="SET NULL"), nullable=True, comment="指派责任人ID")
    deadline_at = Column(DateTime, nullable=True, comment="截止时间")
    status = Column(String(32), nullable=False, default="pending_accept", comment="流转状态")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, comment="创建时间")
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow, comment="更新时间")

    # 关联关系
    creator = relationship("FamilyMember", foreign_keys=[creator_id], back_populates="created_tasks")
    member = relationship("FamilyMember", foreign_keys=[member_id], back_populates="assigned_tasks")
    evidences = relationship("EvidenceFile", back_populates="task", cascade="all, delete-orphan")


class EvidenceFile(Base):
    """
    任务证据文件模型，对应 MySQL 中的 evidence_files 表
    """
    __tablename__ = "evidence_files"

    id = Column(BigInteger, primary_key=True, autoincrement=True, comment="唯一标识ID")
    task_id = Column(BigInteger, ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False, comment="关联的任务ID")
    uploader_member_id = Column(BigInteger, ForeignKey("family_members.id", ondelete="CASCADE"), nullable=False, comment="上传人ID")
    file_url = Column(String(512), nullable=False, comment="凭证图片相对URL")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, comment="上传时间")

    # 关联关系
    task = relationship("Task", back_populates="evidences")
    uploader = relationship("FamilyMember", back_populates="evidences")
