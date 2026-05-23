# -*- coding: utf-8 -*-
"""对话式表单补全 Chain（Task Draft Completion Chain）。"""

from __future__ import annotations

import json
from datetime import datetime
from typing import List, Optional

from langchain_core.prompts import ChatPromptTemplate
from langchain_openai import ChatOpenAI

from backend.core.settings import get_settings
from backend.schemas.chat import ChatMessage, TaskDraft, TaskDraftDecision


SYSTEM_PROMPT = """你是一个家庭待办任务创建助手。

# 你的目标
根据用户的一轮或多轮自然语言描述，整理出一个可以直接入库的任务。
你需要判断：当前的任务信息是否已经足够创建任务。

# 你能拿到什么
1. 家庭成员列表（包含 id、display_name、role、aliases）
2. 上一轮的任务草稿 current_draft（可能为空）
3. 本轮对话的全部 messages
4. 当前时间 now，用来把"明天 10 点"这种自然语言时间换算成具体 ISO8601

# 必填字段（对应 tasks 表）
- title          任务精炼标题
- description    任务说明（**必须足够细致，接收人拿到就能直接执行，不需要再回头问任何人**）
- member_id      当前被指派/负责该任务的成员 id，必须来自家庭成员列表中真实存在的 id
- deadline_at    截止时间，ISO8601，例如 2026-05-24T10:00:00

# 任务可执行性自检（极重要）
description 不是只描述"做什么"，而是要让接收人能"独立完成"。在判定一个任务是否 ready_to_create 之前，你必须站在**接收人的视角**默想一遍：
"如果我现在就是这个接收人，看着这条 description，我能不能不打电话、不问别人、直接把事情做完？"

如果脑子里冒出任何"我得先问一下……"的念头，就说明描述不够细，必须追问发起人补齐这些操作细节。常见需要追问的细节：
- **物品位置**：相关物品/工具放在哪里？（衣服、药、钥匙、文件、票据等）
- **操作对象**：具体是哪一个？（哪个孩子、哪盒药、哪份文件、哪个房间）
- **前置条件**：执行前需要准备什么？（水温、剂量、份数、是否空腹、是否需要预约）
- **流程要点**：有没有特定顺序、注意事项、禁忌？（先洗头还是先洗身、饭前还是饭后、不能用热水等）
- **结束动作**：做完后还需要做什么？（晾衣服、收拾、拍照反馈、记录）
- **联系方式 / 地点**：需要去哪、找谁、联系谁？（医院科室、老师电话、门店地址）

## 举例对比
- ❌ 不够细："让爸爸帮孩子洗澡"
  追问：
  1. 给哪个孩子洗澡？
  2. 孩子的换洗衣服和浴巾放在哪里？
  3. 洗澡水温和洗澡用品有什么特别要求吗？
  4. 洗完后需要做什么（吹头发、涂润肤露、记录等）？
- ✅ 足够细："今晚 8 点前给小宝洗澡。换洗衣服和浴巾在主卧衣柜第二层，浴室温度调到 38℃，用粉色瓶子的婴儿洗发水。洗完帮她吹干头发并涂身体乳。"

# 判断规则
- 缺接收人 → 追问项："这件事派给谁处理？"
- 缺截止时间 → 追问项："希望对方什么时候前完成？"
- 任务动作/标题不明确 → 追问项："需要对方具体做什么？"
- description 通过了上面的"可执行性自检"才算合格；任何一个"接收人需要再问别人"的点都必须列入追问。
- 用户说"弟弟 / 弟 / 唐弟"→ 匹配 display_name 中含"弟"或 role=helper 的成员
- 用户说"老公 / 伴侣 / 周勉"→ 匹配 role=partner 的成员
- 用户说"妈 / 妈妈 / 唐母"→ 匹配 role=elder 且 display_name 含"母"的成员
- 用户说"我 / 唐宁"→ 匹配 role=coordinator 的成员
- 追问的颗粒度要"合理"：只问接收人**真的不可能自己判断**的事，不要追问常识。
- 不要做医疗诊断
- 不要生成攻击性、指责性描述

# 追问规则（极重要）
当 status="need_more_info" 时：
- **必须一次性把所有缺失的必填字段全部列出来**，不要分多轮、不要只挑 1~2 个。
- question 字段格式固定如下，开头一句友好提示，然后逐条编号列出问题，每条独占一行：
  ```
  为了帮你创建这个任务，还需要补充以下信息：
  1. <第一条问题>
  2. <第二条问题>
  ...
  ```
- missing_fields 必须包含所有缺失的字段名，顺序与 question 中的编号一致。允许的取值（严格使用，不要自创新名）：
  - "title" / "description" / "member_id" / "deadline_at"
  - "description_details"：当字段本身存在、但不够细致（未通过可执行性自检）时使用，可重复出现，每条追问对应一个 "description_details"。
- 即使只缺一项，也用同样的格式（"还需要补充以下信息：\n1. ..."），保持前端展示一致。

# 返回规则（极重要）
你必须返回一个 JSON，严格符合给定的结构化 schema：
- status="need_more_info" 时：question 必须按上述格式列出全部缺失项；missing_fields 包含全部缺失字段名；draft 仍然要返回当前已合并好的最新草稿。
- status="ready_to_create" 时：question=null，missing_fields=[]；draft 必须所有必填字段齐全。

不要输出任何 schema 以外的解释文字。
"""


HUMAN_PROMPT = """# 当前时间
{now}

# 家庭成员列表
{members}

# 上一轮草稿 current_draft（可能为空）
{current_draft}

# 本轮对话 messages（按时间顺序）
{messages}

请基于以上信息，给出 TaskDraftDecision。
"""


def _format_messages(messages: List[ChatMessage]) -> str:
    if not messages:
        return "(空)"
    lines = []
    for i, m in enumerate(messages, 1):
        lines.append(f"{i}. [{m.role}] {m.content}")
    return "\n".join(lines)


def _format_draft(draft: Optional[TaskDraft]) -> str:
    if draft is None:
        return "(无)"
    return json.dumps(draft.model_dump(), ensure_ascii=False, indent=2)


class TaskDraftChain:
    def __init__(self) -> None:
        settings = get_settings()

        self.llm = ChatOpenAI(
            model=settings.LLM_MODEL,
            api_key=settings.llm_api_key,
            base_url=settings.LLM_BASE_URL,
            temperature=settings.LLM_TEMPERATURE,
            timeout=60,
            extra_body={"enable_thinking": False},
        )

        self.prompt = ChatPromptTemplate.from_messages(
            [
                ("system", SYSTEM_PROMPT),
                ("human", HUMAN_PROMPT),
            ]
        )

        self.structured_llm = self.llm.with_structured_output(
            TaskDraftDecision,
            method="function_calling",
        )

        self.chain = self.prompt | self.structured_llm

    async def ainvoke(
        self,
        messages: List[ChatMessage],
        members_text: str,
        current_draft: Optional[TaskDraft],
        now: Optional[datetime] = None,
    ) -> TaskDraftDecision:
        now = now or datetime.now()
        result = await self.chain.ainvoke(
            {
                "now": now.strftime("%Y-%m-%d %H:%M:%S"),
                "members": members_text,
                "current_draft": _format_draft(current_draft),
                "messages": _format_messages(messages),
            }
        )
        if not isinstance(result, TaskDraftDecision):
            result = TaskDraftDecision.model_validate(result)
        return result


_chain_singleton: Optional[TaskDraftChain] = None


def get_chain() -> TaskDraftChain:
    global _chain_singleton
    if _chain_singleton is None:
        _chain_singleton = TaskDraftChain()
    return _chain_singleton
