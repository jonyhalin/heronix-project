/**
 * 根组件：App
 * 功能：管理全局状态（如：所有待办数据、当前选中的页面），并负责组合、切换具体的子页面
 */
import { useState, useEffect } from "react";
import { api } from "./api/index.js";
import { useConfirmTasks } from "./hooks/useConfirmTasks.js";
import TodoPage from "./pages/TodoPage";
import AssistantPage from "./pages/AssistantPage";
import ConfirmPage from "./pages/ConfirmPage";
import BottomNav from "./components/BottomNav";
import "./App.css";

const USERS = [
  { id: 1, name: "唐宁", role: "妈妈", avatar: "👩🏻", token: "token_tangning" },
  { id: 3, name: "唐弟", role: "弟弟", avatar: "👦🏻", token: "token_tangdi" },
  { id: 4, name: "周勉", role: "爸爸", avatar: "👨🏻", token: "token_zhoumian" },
  { id: 2, name: "唐母", role: "外婆", avatar: "👵🏻", token: "token_tangmu" },
];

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

export default function App() {
  const [tab, setTab] = useState("todos");
  const [currentUser, setCurrentUser] = useState(USERS[0]);
  const [todos, setTodos] = useState(initialTodos);
  const {
    confirmTasks,
    refreshConfirmTasks,
    handleAcceptTask,
    handleTransferTask
  } = useConfirmTasks();

  // 页面加载和每次切换身份时，写入对应的免密登录 Token
  useEffect(() => {
    localStorage.setItem("user_token", currentUser.token);
    refreshConfirmTasks();
  }, [currentUser]);

  const handleSwitchUser = () => {
    const currentIndex = USERS.findIndex((u) => u.token === currentUser.token);
    const nextIndex = (currentIndex + 1) % USERS.length;
    setCurrentUser(USERS[nextIndex]);
  };

  const handleTaskCreated = async () => {
    await refreshConfirmTasks();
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
            currentUser={currentUser}
          />
        )}
        {tab === "assistant" && (
          <AssistantPage 
            onTaskCreated={handleTaskCreated}
            currentUser={currentUser}
          />
        )}
        {tab === "confirm" && (
          <ConfirmPage
            confirmTasks={confirmTasks}
            onAccept={handleAcceptTask}
            onTransfer={handleTransferTask}
          />
        )}
      </main>

      <button className="role-switcher" onClick={handleSwitchUser}>
        身份: {currentUser.name} ({currentUser.role}) [切换]
      </button>
 
      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}