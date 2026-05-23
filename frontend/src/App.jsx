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
import RoleSwitcher from "./components/RoleSwitcher";
import "./App.css";

const USERS = [
  { id: 1, name: "唐宁", role: "妈妈", avatar: "👩🏻", token: "token_tangning" },
  { id: 3, name: "唐弟", role: "弟弟", avatar: "👦🏻", token: "token_tangdi" },
  { id: 4, name: "周勉", role: "爸爸", avatar: "👨🏻", token: "token_zhoumian" },
  { id: 2, name: "唐母", role: "外婆", avatar: "👵🏻", token: "token_tangmu" },
];


export default function App() {
  const [tab, setTab] = useState("todos");
  const [viewMode, setViewMode] = useState("my");
  const [currentUser, setCurrentUser] = useState(USERS[0]);
  const [todos, setTodos] = useState([]);
  const {
    confirmTasks,
    refreshConfirmTasks,
    handleAcceptTask,
    handleTransferTask
  } = useConfirmTasks();

  async function refreshTodos(mode = viewMode) {
    try {
      const tasks = await api.fetchTasks(mode === "family" ? "family_all" : undefined);
      const filteredTasks = tasks.filter(t => t.status !== "pending_accept");
      
      const statusMap = {
        accepted: "已接住",
        in_progress: "执行中",
        completed: "已完成"
      };

      const mappedTasks = filteredTasks.map((task) => ({
        id: task.id,
        title: task.title,
        time: task.deadline_at || "未定时间",
        place: task.description || "待确认",
        status: statusMap[task.status] || task.status,
        originalStatus: task.status,
        ownerName: task.member?.display_name || "待分配",
        isMine: task.member_id === currentUser.id,
      }));

      mappedTasks.sort((a, b) => {
        const aCompleted = a.originalStatus === "completed";
        const bCompleted = b.originalStatus === "completed";
        if (aCompleted && !bCompleted) return 1;
        if (!aCompleted && bCompleted) return -1;
        return 0;
      });

      setTodos(mappedTasks);
    } catch (err) {
      console.error("拉取待办任务失败", err);
    }
  }

  // 页面加载和每次切换身份、视图时重新拉取
  useEffect(() => {
    localStorage.setItem("user_token", currentUser.token);
    refreshConfirmTasks();
    refreshTodos(viewMode);
  }, [currentUser, viewMode]);

  async function handleStartTodoTask(taskId) {
    try {
      await api.startTask(taskId);
      await refreshTodos();
    } catch (err) {
      console.error(err);
      alert(err.message || "开始任务失败");
    }
  }

  async function handleTransferTodoTask(taskId, targetMemberId) {
    try {
      await api.transferTask(taskId, targetMemberId);
      await refreshTodos();
    } catch (err) {
      console.error(err);
      alert(err.message || "转交任务失败");
    }
  }

  async function handleCompleteTask(taskId, file) {
    try {
      await api.uploadEvidence(taskId, file);
      await api.completeTask(taskId);
      await refreshTodos();
    } catch (err) {
      console.error(err);
      alert(err.message || "完成任务失败");
      throw err;
    }
  }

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
            viewMode={viewMode}
            setViewMode={setViewMode}
            todos={todos}
            confirmTasks={confirmTasks}
            currentUser={currentUser}
            onCompleteTask={handleCompleteTask}
            onStartTask={handleStartTodoTask}
            onTransferTask={handleTransferTodoTask}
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

      <RoleSwitcher currentUser={currentUser} onSwitchUser={handleSwitchUser} />
 
      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}