# 家庭后台 — 黑客松 MVP

## 项目简介

这是一个专为家庭心智负担可视化和重新分发设计的 To-Do 协作系统。
整合了 **family** 项目的待办流转后端与 **task_chat_creator** 的 LLM 对话建任务、语音识别能力。

---

## 技术架构

* **前端**：Vite + React (适配 H5 移动端展示，待接入)
* **后端**：Python + FastAPI (Restful API + Swagger 交互文档)
* **数据库**：MySQL (本地开发与演示)
* **AI 字段提取**：通义千问 (Qwen API，LangChain 结构化输出)
* **语音识别**：DashScope Fun-ASR

---

## 项目结构

```
family-backstage/
├── backend/
│   ├── main.py              # FastAPI 入口
│   ├── init.sql             # MySQL 建表 + 种子数据
│   ├── core/                # 数据库、配置、鉴权依赖
│   ├── models/              # SQLAlchemy ORM
│   ├── schemas/             # Pydantic 模型（含 LLM 对话 schema）
│   ├── crud/                  # 数据访问
│   ├── services/            # LLM Chain / 校验 / ASR
│   ├── routers/             # HTTP 路由
│   ├── utils/               # 统一响应封装
│   └── static/              # 静态文件 + 内置测试页 test.html
├── test_voice_flow.py       # ASR + LLM 端到端验证脚本
├── AGENTS.md
└── README.md
```

---

## 快速上手

### 1. 创建虚拟环境并安装依赖

```bash
conda create -n family_env python=3.10 -y
conda activate family_env
pip install -r backend/requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
```

### 2. 配置 `.env`

```bash
copy backend\.env.example backend\.env
```

编辑 `backend/.env`，填入 MySQL 密码和 DashScope API Key。

### 3. 初始化数据库

导入 `backend/init.sql`，会创建 `family_todo_db` 并写入 4 个测试成员：

| 成员 | Token |
|------|-------|
| 唐宁 | `token_tangning` |
| 唐母 | `token_tangmu` |
| 唐弟 | `token_tangdi` |
| 周勉 | `token_zhoumian` |

### 4. 启动服务

在项目根目录 `family-backstage/` 下执行：

```bash
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

常用地址：

* API 文档：http://127.0.0.1:8000/docs
* 健康检查：http://127.0.0.1:8000/health
* 内置测试页：http://127.0.0.1:8000/test

---

## 核心 API

### 待办流转（family 原有）

| 方法 | 路径 | 鉴权 |
|------|------|------|
| GET | `/api/members` | 否 |
| GET | `/api/members/me` | x-token |
| POST | `/api/tasks` | x-token |
| GET | `/api/tasks` | x-token |
| PATCH | `/api/tasks/{id}/accept` | x-token |
| PATCH | `/api/tasks/{id}/transfer` | x-token |
| PATCH | `/api/tasks/{id}/complete` | x-token |
| POST | `/api/tasks/{id}/evidence` | x-token |

### LLM 对话建任务（task_chat_creator 合并）

`POST /api/tasks/llm-chat-create`（需 `x-token`）

```json
{
  "messages": [
    { "role": "user", "content": "让唐弟明天上午10点前确认爸爸降压药还剩多少" }
  ],
  "currentDraft": null
}
```

信息齐全后会**直接写入 tasks 表**，返回 `{code, message, data}` 信封，其中 `data.task` 为 `TaskResponse`。

### 语音识别

`POST /api/asr/transcribe`（multipart，字段 `audio`）

返回识别文本后，前端可继续调用 `llm-chat-create` 多轮链路。

---

## Git 协作规范

1. **禁止直推主干**
2. **分支隔离**：`git checkout -b feat/功能名`
3. **提交格式**：Commit 描述使用中文
