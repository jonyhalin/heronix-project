# -*- coding: utf-8 -*-
"""FastAPI 公共依赖项。"""

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from backend.core import get_db
from backend.crud import members as crud_members
from backend.models import FamilyMember


def get_current_member(
    x_token: str = Header(None, alias="x-token", description="MVP免密登录Token，如 token_tangning"),
    db: Session = Depends(get_db),
) -> FamilyMember:
    """极简的免密登录鉴权依赖项。"""
    if not x_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="请求未携带有效的 x-token Header，无法识别当前家庭成员",
        )

    member = crud_members.get_member_by_token(db, x_token)
    if not member:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="无效的登录 Token，未找到匹配的家庭成员",
        )
    return member
