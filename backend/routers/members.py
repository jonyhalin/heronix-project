# -*- coding: utf-8 -*-
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from backend.core import get_db
from backend.schemas import MemberResponse
from backend.crud import members as crud_members

router = APIRouter(
    prefix="/api/members",
    tags=["家庭成员"]
)

@router.get("", response_model=List[MemberResponse])
def list_members(db: Session = Depends(get_db)):
    """
    获取家庭所有成员列表。
    """
    return crud_members.get_members(db)

