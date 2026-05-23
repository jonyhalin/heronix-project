import { useState } from "react";
import "./App.css";

const todos = [
  {
    id: 1,
    title: "拍照确认爸爸药盒剩余量",
    time: "明天 10:00 前",
    place: "家里 / 药箱旁",
    owner: [{ role: "妈妈", avatar: "👩🏻" }],
    type: "医疗照护",
    status: "等待接住",
  },
  {
    id: 2,
    title: "确认周一是否能陪爸爸复诊",
    time: "今晚 22:00 前",
    place: "线上确认",
    owner: [
      { role: "妈妈", avatar: "👩🏻" },
      { role: "丈夫", avatar: "👨🏻" },
    ],
    type: "复诊流程",
    status: "未回应",
  },
  {
    id: 3,
    title: "确认血压记录本是否在蓝色袋子里",
    time: "明早前",
    place: "家中蓝色文件袋",
    owner: [{ role: "老人", avatar: "👵🏻" }],
    type: "材料准备",
    status: "待轻量确认",
  },
  {
    id: 4,
    title: "确认孩子手工作品是否放进书包",
    time: "今晚 21:00 前",
    place: "儿童房",
    owner: [{ role: "小孩", avatar: "🧒🏻" }],
    type: "学校事项",
    status: "待确认",
  },
];

const confirmTasks = [
  {
    id: 1,
    title: "爸爸降压药余量确认",
    time: "明天 10:00 前",
    place: "家里药箱",
    owner: {
      role: "妈妈",
      avatar: "👩🏻",
    },
    reason:
      "小顾从聊天中识别到：爸爸降压药可能只剩两三天，需要有人确认药量。",
    need: "上传药盒照片；如不足 3 天，需要购买或转交。",
  },
];

export default function App() {
  const [tab, setTab] = useState("todos");

  return (
    <div className="app">
      <main className="page">
        {tab === "todos" && <TodoPage setTab={setTab} />}
        {tab === "assistant" && <AssistantPage />}
        {tab === "confirm" && <ConfirmPage />}
      </main>

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}

function TodoPage({ setTab }) {
  const hasPendingConfirm = confirmTasks.length > 0;
  const currentUser = {
    role: "妈妈",
    avatar: "👩🏻",
  };

  const myTodos = todos.filter((item) =>
    item.owner.some((person) => person.role === currentUser.role)
  );

  return (
    <div>

      {hasPendingConfirm && (
        <button
            className="simple-alert"
            onClick={() => setTab("confirm")}
          >
          <span className="simple-alert-dot" />
          <span>{confirmTasks.length} 个新增事项待确认</span>
          <span className="simple-alert-arrow">›</span>
        </button>
      )}

<section className="section">
  <div className="section-title-row">
    <div className="current-avatar">{currentUser.avatar}</div>
    <h2>{currentUser.role}的事项</h2>
  </div>

  <div className="todo-list">
    {myTodos.map((item) => (
            <button className="todo-card" key={item.id}>
              <div className="todo-top">
                <span className="tag">{item.type}</span>
                <span className="status">{item.status}</span>
              </div>

              <h3>{item.title}</h3>

              <div className="info">
                <p>⏰ {item.time}</p>
                <p>📍 {item.place}</p>
                <div className="owner-row">
                  {item.owner.map((person) => (
                    <div className="owner-avatar" key={person.role}>
                      {person.avatar}
                    </div>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "我是小顾。你可以直接告诉我新的家庭待办。",
    },
  ]);

  const [input, setInput] = useState("");
  const [draftCard, setDraftCard] = useState(null);

  function sendMessage() {
    if (!input.trim()) return;

    const userText = input;

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userText },
      {
        role: "ai",
        text: "我识别到这是一个家庭待办，还需要确认时间与责任人。",
      },
    ]);

    setDraftCard({
      title: "确认爸爸降压药余量",
      time: "明天 10:00 前",
      place: "家里药箱",
      owner: "弟弟",
      need: "上传药盒照片；如不足 3 天，需要购买或转交。",
    });

    setInput("");
  }

  return (
    <div className="assistant-page">

      <div className="chat-list">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={msg.role === "user" ? "bubble user" : "bubble ai"}
          >
            {msg.text}
          </div>
        ))}

        {draftCard && (
          <div className="draft-card">
            <p className="draft-label">小顾已生成事项卡片</p>

            <h3>{draftCard.title}</h3>

            <p>⏰ {draftCard.time}</p>
            <p>📍 {draftCard.place}</p>
            <p>👤 建议责任人：{draftCard.owner}</p>
            <p>📎 {draftCard.need}</p>

            <div className="draft-actions">
              <button className="primary">确认添加</button>
              <button>调整内容</button>
              <button>取消</button>
            </div>
          </div>
        )}
      </div>

      <div className="chat-input">
        <button className="voice">🎙</button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入新的待办事项..."
        />

        <button onClick={sendMessage}>发送</button>
      </div>
    </div>
  );
}

function ConfirmPage() {
  return (
    <div>

      <div className="todo-list">
        {confirmTasks.map((item) => (
          <div className="confirm-card" key={item.id}>
            <span className="tag">新增待办</span>

            <h3>{item.title}</h3>

            <div className="info">
              <p>⏰ {item.time}</p>
              <p>📍 {item.place}</p>
              <div className="owner-row">
                <div className="owner-avatar">
                  {item.owner.avatar}
                </div>
              </div>
            </div>

            <div className="reason">
              <p>{item.reason}</p>
              <p>{item.need}</p>
            </div>

            <div className="confirm-actions">
              <button className="primary">确认接受</button>
              <button>转交</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BottomNav({ active, onChange }) {
  return (
    <nav className="bottom-nav">
      <button
        className={active === "todos" ? "active" : ""}
        onClick={() => onChange("todos")}
      >
        <span className="nav-icon-image">
          <img src="/todo.png" alt="待办事项" />
        </span>
          待办事项
      </button>

    <button
      className={active === "assistant" ? "active logo-tab" : "logo-tab"}
      onClick={() => onChange("assistant")}
    >
      <span className="logo-wrapper">
        <img src="/logo.png" alt="小顾" className="logo-image" />
      </span>
    </button>

    <button
        className={active === "confirm" ? "active" : ""}
        onClick={() => onChange("confirm")}
      >
        <span className="nav-icon-image">
          <img src="/check.png" alt="待办确认" />
        </span>

        待办确认
      </button>
    </nav>
  );
}