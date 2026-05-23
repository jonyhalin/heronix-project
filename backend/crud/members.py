# -*- coding: utf-8 -*-
from sqlalchemy.orm import Session

from backend.models import FamilyMember

# LLM 自然语言匹配用的别名，不入库
MEMBER_ALIASES = {
    1: ["我", "唐宁", "姐姐", "大姐"],
    2: ["妈", "妈妈", "母亲", "唐母"],
    3: ["弟弟", "弟", "唐弟"],
    4: ["老公", "伴侣", "对象", "周勉"],
}


def get_members(db: Session):
    """获取所有家庭成员列表"""
    return db.query(FamilyMember).all()


def get_member_by_token(db: Session, token: str):
    """通过免密登录 Token 获取家庭成员对象"""
    return db.query(FamilyMember).filter(FamilyMember.mock_login_token == token).first()


def get_member_by_id(db: Session, member_id: int):
    """通过成员 ID 获取家庭成员对象"""
    return db.query(FamilyMember).filter(FamilyMember.id == member_id).first()


def render_members_for_prompt(db: Session) -> str:
    """把成员列表渲染成 LLM 提示词中要用的文本块。"""
    lines = []
    for member in get_members(db):
        aliases = "、".join(MEMBER_ALIASES.get(int(member.id), [])) or "—"
        lines.append(
            f"- id={member.id}, display_name={member.display_name}, "
            f"role={member.role}, aliases={aliases}"
        )
    return "\n".join(lines)
