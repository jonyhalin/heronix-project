import { useState, useRef } from "react";
import "./App.css";

const currentUser = {
  role: "妈妈",
  avatar: "👩🏻",
  token: "token_tangning", // 假设使用唐宁的主账号 token
};

const initialTodos = [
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
];

const initialConfirmTasks = [
  {
    id: 101,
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
  const [todos, setTodos] = useState(initialTodos);
  const [confirmTasks, setConfirmTasks] = useState(initialConfirmTasks);

  const handleTaskCreated = (newTask) => {
    // 将后端返回的任务追加到待办确认列表
    const confirmTask = {
      id: newTask.id,
      title: newTask.title,
      time: newTask.deadline_at || "未定时间",
      place: "待确认",
      owner: { role: "协助者", avatar: "👤" },
      reason: newTask.description,
      need: "请确认并接住任务",
    };
    setConfirmTasks((prev) => [...prev, confirmTask]);
    setTab("confirm");
  };

  return (
    <div className="app">
      <main className="page">
        {tab === "todos" && (
          <TodoPage
            setTab={setTab}
            todos={todos}
            confirmTasks={confirmTasks}
          />
        )}
        {tab === "assistant" && (
          <AssistantPage onTaskCreated={handleTaskCreated} />
        )}
        {tab === "confirm" && <ConfirmPage confirmTasks={confirmTasks} />}
      </main>

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}

function TodoPage({ setTab, todos, confirmTasks }) {
  const hasPendingConfirm = confirmTasks.length > 0;

  const myTodos = todos.filter((item) =>
    item.owner.some((person) => person.role === currentUser.role)
  );

  return (
    <div>
      {hasPendingConfirm && (
        <button className="simple-alert" onClick={() => setTab("confirm")}>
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

function AssistantPage({ onTaskCreated }) {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "我是小顾。你可以直接告诉我新的家庭待办。",
    },
  ]);
  const [input, setInput] = useState("");
  const [draftCard, setDraftCard] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const messagesRef = useRef(messages);
  messagesRef.current = messages; // 保持最新引用给录音结束使用

  async function callLLM(userText) {
    if (!userText.trim()) return;

    const newMessages = [...messages, { role: "user", text: userText }];
    setMessages(newMessages);
    setInput("");
    setErrorMsg("");
    setDraftCard(null);
    setIsSending(true);

    try {
      // 提取符合后端要求的 messages
      const apiMessages = newMessages
        .filter((m) => m.role === "user" || m.role === "ai")
        .map((m) => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text }));

      const res = await fetch("/api/tasks/llm-chat-create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-token": currentUser.token,
        },
        body: JSON.stringify({
          messages: apiMessages,
          currentDraft: draftCard ? draftCard.raw : null,
        }),
      });

      if (!res.ok) throw new Error("服务器响应错误");

      const data = await res.json();
      if (data.code !== 0) throw new Error(data.message || "请求失败");

      const result = data.data;

      if (result.status === "need_more_info") {
        setMessages((prev) => [...prev, { role: "ai", text: result.question }]);
        if (result.draft) {
          // 显示部分草稿
          setDraftCard({
            raw: result.draft,
            title: result.draft.title || "待确认事项",
            time: result.draft.deadline_at || "待补充",
            place: "待补充",
            owner: result.draft.member_id ? `成员ID: ${result.draft.member_id}` : "待补充",
            need: result.missingFields.join(", "),
            isComplete: false,
          });
        }
      } else if (result.status === "ready_to_create") {
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: "好的，我已经为您整理好任务卡片，请确认添加。" },
        ]);
        setDraftCard({
          raw: result.draft,
          title: result.draft.title,
          time: result.draft.deadline_at || "未定",
          place: "家", // 模拟
          owner: result.draft.member_id ? `成员ID: ${result.draft.member_id}` : "未指定",
          need: result.draft.description,
          isComplete: true,
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || "发送失败，请重试");
    } finally {
      setIsSending(false);
    }
  }

  async function confirmCreateTask() {
    if (!draftCard || !draftCard.isComplete) return;
    setIsSending(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-token": currentUser.token,
        },
        body: JSON.stringify(draftCard.raw),
      });
      if (!res.ok) throw new Error("创建任务失败");
      const data = await res.json();
      setDraftCard(null);
      onTaskCreated(data);
    } catch (err) {
      console.error(err);
      alert("确认添加失败: " + err.message);
    } finally {
      setIsSending(false);
    }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        setIsSending(true);
        try {
          const formData = new FormData();
          formData.append("audio", audioBlob, "voice.webm");
          formData.append("format", "webm");

          const res = await fetch("/api/asr/transcribe", {
            method: "POST",
            body: formData,
          });

          if (!res.ok) throw new Error("语音识别失败");
          const data = await res.json();
          if (data.code !== 0) throw new Error(data.message || "识别失败");
          
          if (data.data.text) {
             callLLM(data.data.text);
          }
        } catch (err) {
          console.error(err);
          alert("语音识别错误：" + err.message);
        } finally {
          setIsSending(false);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      console.error("获取麦克风权限失败", err);
      alert("无法访问麦克风，请检查权限设置");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
    }
  };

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
        {isSending && (
          <div className="bubble ai typing">
            <span className="dot"></span>
            <span className="dot"></span>
            <span className="dot"></span>
          </div>
        )}
        {errorMsg && (
          <div className="bubble error" onClick={() => callLLM(messages[messages.length-1].text)}>
            ⚠️ {errorMsg} (点击重试)
          </div>
        )}

        {draftCard && (
          <div className="draft-card bubble-anim">
            <p className="draft-label">小顾生成的草稿卡片</p>
            <h3>{draftCard.title}</h3>
            <p>⏰ {draftCard.time}</p>
            <p>👤 {draftCard.owner}</p>
            <p>📎 {draftCard.need}</p>

            {draftCard.isComplete ? (
              <div className="draft-actions">
                <button className="primary" onClick={confirmCreateTask} disabled={isSending}>确认添加</button>
                <button onClick={() => setDraftCard(null)}>取消</button>
              </div>
            ) : (
              <p className="draft-hint">信息尚不完整，请继续在聊天中补充。</p>
            )}
          </div>
        )}
      </div>

      <div className="chat-input">
        <button 
          className={`voice ${isRecording ? 'recording' : ''}`}
          onMouseDown={startRecording}
          onMouseUp={stopRecording}
          onTouchStart={startRecording}
          onTouchEnd={stopRecording}
        >
          🎙
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isRecording ? "正在录音，松开发送..." : "输入新的待办事项..."}
          disabled={isSending || isRecording}
          onKeyDown={(e) => {
            if (e.key === "Enter") callLLM(input);
          }}
        />

        <button onClick={() => callLLM(input)} disabled={isSending || isRecording}>
          发送
        </button>
      </div>
    </div>
  );
}

function ConfirmPage({ confirmTasks }) {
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
        {confirmTasks.length === 0 && (
          <p style={{textAlign: "center", color: "#999", marginTop: 20}}>暂无待确认事项</p>
        )}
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