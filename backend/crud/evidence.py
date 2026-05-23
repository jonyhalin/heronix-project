# -*- coding: utf-8 -*-
from sqlalchemy.orm import Session
from backend.models import EvidenceFile

def create_evidence(db: Session, task_id: int, uploader_member_id: int, relative_file_url: str) -> EvidenceFile:
    """
    保存凭证图片记录到数据库
    """
    db_evidence = EvidenceFile(
        task_id=task_id,
        uploader_member_id=uploader_member_id,
        file_url=relative_file_url
    )
    db.add(db_evidence)
    db.commit()
    db.refresh(db_evidence)
    return db_evidence

def get_evidences_by_task(db: Session, task_id: int):
    """
    获取指定任务的所有凭证
    """
    return db.query(EvidenceFile).filter(EvidenceFile.task_id == task_id).all()
