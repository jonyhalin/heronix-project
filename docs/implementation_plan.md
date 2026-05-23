# 家庭后台 — 黑客松 MVP 实施计划

## 一、数据库设计与决策

本项目已确定使用 MySQL 数据库，并且免密登录，API 均由后端封装路由，以配合前端 React + H5 架构。

### 1.1 架构与流程决策

1. **LLM 调用方式**：前端将用户输入发给后端，后端调用通义千问 (Qwen) 提取字段写库，前端只负责对话 UI 的渲染和任务确认展示。
2. **前端架构**：采用 React + H5，打包或套壳成移动端应用。不考虑复杂的权限框架，登录页面只包含“选择角色 -> 免密一键登录”按钮，直接通过请求 Header 的 `x-token` 传递免密登录 Token（如 `token_tangning`）。
3. **任务转交逻辑**：转交操作 = 修改 `member_id` 为目标成员 + 任务 `status` 回退至 `pending_accept`（重新在目标成员的页面 2 亮起红点）。

### 1.4 缺少的东西？

> [!NOTE]
> 以下是 MVP 中**可以不做**但值得意识到的缺失：
> - **家庭组(family)表**：MVP 只演示一个家庭，不需要。
> - **通知/消息表**：MVP 前端轮询或手动刷新即可，不做推送。
> - **LLM 对话历史表**：你说了不做多轮对话的左侧历史记录形态，那就不存对话历史。**但**当前对话轮次内的上下文需要前端在内存中维护（用于 LLM 追问补充信息的场景）。

---

## 二、关键设计决策

> [!IMPORTANT]
> 以下几个决策会影响实施方式，请确认你的偏好。

### Q1：LLM 调用放在哪里？

前端把用户输入发给后端，后端调 LLM API 提取字段，后端直接写库。全链路在后端闭合，前端只管展示。

### Q2：前端框架怎么选？

已选定：**Vite + React (H5 移动端适配)**。黑客松不需要 SEO，Vite 启动快、热更新快，界面按移动端尺寸进行适配，方便手机浏览器预览或套壳打包。

### Q3：你有什么 LLM API 可用？

后端需要调用 LLM 来提取字段（任务标题、描述、责任人、截止时间）。
已选定：**通义千问 (Qwen)**。

### Q4："转交"功能的流转逻辑

当前 status 流转：`pending_accept` → `accepted` → `in_progress` → `completed`

"转交"操作应该怎么流转？我建议：
- 转交 = 把 `member_id` 改为新责任人 + `status` 重置为 `pending_accept`
- 这样新责任人在页面2会看到这个待接住的任务

### Q5：如何免密登录与身份切换？

MVP 不采用复杂的 JWT / 验证码登录。
- 数据库预置 4 个角色和其对应的 `mock_login_token`（例如 `token_tangning`）。
- 前端只提供一个“切换身份”的下拉菜单，切换时将对应的 `mock_login_token` 存入 localStorage。
- 前端每次发请求在 Header 中携带 `Authorization: Bearer <token>`。
- 后端通过拦截器直接查库匹配，将对应成员信息挂载到 Request 上。免开发注册登录流程。

---

## 三、技术架构

```
┌─────────────────────────────────────────────┐
│                  前端 (Vite + React)         │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│  │  页面1    │ │  页面2    │ │  页面3    │    │
│  │ LLM对话  │ │ 待接住    │ │ 全部待办  │    │
│  └──────────┘ └──────────┘ └──────────┘     │
│         ↕ HTTP (fetch / axios)               │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│           后端 (Python + FastAPI)            │
│  ┌────────────┐  ┌────────────────────┐     │
│  │ REST API   │  │ LLM Service        │     │
│  │ /tasks     │  │ 字段提取 + 追问    │     │
│  │ /members   │  │ (调用外部LLM API)  │     │
│  │ /evidence  │  └────────────────────┘     │
│  └────────────┘                              │
│         ↕ SQLAlchemy / 原生SQL                │
└─────────────────────────────────────────────┘
                    ↕
┌─────────────────────────────────────────────┐
│              MySQL / SQLite                  │
│  tasks | evidence_files | family_members    │
└─────────────────────────────────────────────┘
```

> [!TIP]
> MVP 阶段已使用 **MySQL**。如果需要快速跑起来，可以使用 `init.sql` 导入初始化数据。

---

## 四、项目目录结构

```
ProjectRoot/
├── AGENTS.md
├── docs/
│   └── implementation_plan.md  # 本文档
├── backend/
│   ├── __init__.py
│   ├── .env                    # 环境变量（LLM API Key, DB路径等）
│   ├── requirements.txt
│   ├── main.py                 # FastAPI 入口
│   ├── core/                   # 核心配置
│   │   ├── __init__.py
│   │   └── database.py         # 数据库连接 & 初始化
│   ├── models/                 # SQLAlchemy 模型层
│   │   ├── __init__.py
│   │   └── domain.py
│   ├── schemas/                # Pydantic 校验模型层
│   │   ├── __init__.py
│   │   └── domain.py
│   ├── crud/                   # 数据库操作层
│   │   ├── __init__.py
│   │   ├── members.py
│   │   └── tasks.py
│   ├── routers/                # 路由层
│   │   ├── __init__.py
│   │   ├── tasks.py            # 任务 CRUD API
│   │   ├── members.py          # 成员 API
│   │   └── evidence.py         # 证据上传 API
│   └── services/
│       └── llm_service.py      # LLM 字段提取服务
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx             # 路由 + 导航栏
│   │   ├── index.css           # 全局样式
│   │   ├── api/
│   │   │   └── index.js        # 后端 API 封装
│   │   ├── pages/
│   │   │   ├── ChatPage.jsx    # 页面1：LLM 对话
│   │   │   ├── PendingPage.jsx # 页面2：待接住任务
│   │   │   └── TodoPage.jsx    # 页面3：全部待办
│   │   └── components/
│   │       ├── TaskCard.jsx    # 任务卡片组件
│   │       ├── ChatBubble.jsx  # 聊天气泡
│   │       └── NavBar.jsx      # 底部导航栏
│   └── public/
└── README.md
```

---

## 五、后端 API 设计

### 5.1 LLM 对话接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/chat` | 发送用户消息，返回 LLM 响应（提取的字段 or 追问） |

请求体：
```json
{
  "message": "爸爸的降压药快没了，让弟弟明天去买",
  "context": [],
  "creator_id": 1
}
```

响应体（信息充足时）：
```json
{
  "type": "task_extracted",
  "reply": "我帮你整理了这个待办，请确认：",
  "task": {
    "title": "购买降压药",
    "description": "为爸爸购买降压药",
    "member_name": "唐弟",
    "member_id": 3,
    "deadline_at": "2026-05-24T12:00:00",
    "evidence_required": true
  }
}
```

响应体（信息不足时）：
```json
{
  "type": "need_more_info",
  "reply": "好的，请问截止时间是什么时候？需要指定谁来负责吗？",
  "partial_task": {
    "title": "购买降压药",
    "description": "为爸爸购买降压药",
    "member_name": null,
    "deadline_at": null
  }
}
```

### 5.2 任务 CRUD

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/tasks` | 创建任务（LLM 提取确认后调用） |
| GET | `/api/tasks` | 获取任务列表（支持 `?status=pending_accept` 筛选） |
| GET | `/api/tasks/{id}` | 获取单个任务详情 |
| PATCH | `/api/tasks/{id}/accept` | 接住任务（status → accepted） |
| PATCH | `/api/tasks/{id}/transfer` | 转交任务（更换 member_id，status → pending_accept） |
| PATCH | `/api/tasks/{id}/complete` | 完成任务（需上传证据） |

### 5.3 证据上传

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/tasks/{id}/evidence` | 上传完成证据（图片） |
| GET | `/api/tasks/{id}/evidence` | 获取任务的证据列表 |

### 5.4 成员

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/members` | 获取所有家庭成员 |
| GET | `/api/members/me` | 通过 Header token 获取当前登录人 |

---

## 六、前端页面设计

### 页面1：LLM 对话页 (ChatPage)

- 顶部显示当前登录人身份（可切换成员，模拟不同家庭成员视角）
- 类似微信对话的气泡界面（不做左侧历史列表）
- 用户发文字 → 后端转发 LLM → 返回提取结果或追问
- 信息充足时：渲染 **任务确认卡片**（展示 title/description/member/deadline），用户可修改字段
- 确认后 → 调 POST `/api/tasks` 写入 → 任务进入页面2

### 页面2：待接住 (PendingPage)

- 显示所有 `status = pending_accept` 且 `member_id` 是当前用户的任务卡片
- 每个卡片显示：标题、描述、创建人、截止时间
- 操作按钮：
  - **我接住** → PATCH accept
  - **转交** → 弹出成员选择 → PATCH transfer

### 页面3：全部待办 (TodoPage)

- 显示当前用户所有非 `pending_accept` 状态的任务
- 按状态分组：已接住 / 进行中 / 已完成
- 操作：
  - **标记完成** → 弹出上传证据（拍照/选图） → POST evidence + PATCH complete
  - **转交** → 同页面2

### 底部导航栏

3 个 Tab：💬 对话 | 📥 待接住(带红点数量) | 📋 待办

---

## 七、LLM Prompt 设计（后端核心）

后端调用 LLM 时的 System Prompt 大致如下：

```
你是一个家庭任务管理助手。用户会用自然语言描述家庭事务，你需要从中提取以下字段：
- title: 任务标题（简洁，如"购买降压药"）
- description: 任务详细描述
- member_name: 应该负责的家庭成员名字
- deadline: 截止时间（ISO 格式）
- evidence_required: 是否需要完成证据（默认 true）

家庭成员列表：{members_json}

如果信息不足（缺少关键字段如负责人或截止时间），请友好地追问用户。
输出格式为 JSON。
```

---

## 八、实施步骤（按优先级排列）

### Phase 1：基础骨架 (预计 2 小时)
1. 初始化后端项目（FastAPI + MySQL + SQLAlchemy）
2. 建表 + 插入 mock 家庭成员数据（唐宁、唐母、唐弟、周勉）
3. 初始化前端项目（Vite + React）
4. 搭建前端路由 + 底部导航栏

### Phase 2：核心 CRUD (预计 2 小时)
5. 后端任务 CRUD API
6. 前端页面3（全部待办）— 最简单的页面，先跑通前后端联调
7. 前端页面2（待接住）

### Phase 3：LLM 集成 (预计 2 小时)
8. 后端 LLM 服务（字段提取 + 追问逻辑）
9. 前端页面1（LLM 对话 + 任务确认卡片）

### Phase 4：完善 + 演示 (预计 2 小时)
10. 证据上传功能
11. 成员切换功能（顶部下拉选择"我是谁"）
12. UI 美化（符合家庭温暖的设计调性）
13. 准备演示 mock 数据和演示脚本

---

## 九、验证计划

### 自动化验证
- 后端：用 FastAPI 自带的 `/docs` Swagger UI 手动测试每个接口
- 前端：浏览器中完整走一遍：对话 → 创建任务 → 接住 → 完成（上传证据）

### 演示验证（全链路）
1. 以**唐宁**身份登录 → 在对话页说"爸爸的降压药快没了，让弟弟明天去买" → 确认任务
2. 切换为**唐弟**身份 → 在待接住页看到任务 → 点"我接住"
3. 唐弟在待办页 → 标记完成 → 上传药品照片作为证据
4. 切换回唐宁 → 在待办页看到任务已完成 + 证据