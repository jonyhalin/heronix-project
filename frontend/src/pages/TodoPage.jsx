/**
 * 页面组件：待办事项首页
 * 功能：展示当前用户及其家庭成员的待办事项列表
 */
import React, { useState } from "react";
import CompleteTaskModal from "../components/CompleteTaskModal";
import TodoCard from "../components/TodoCard";
import "./TodoPage.css";

export default function TodoPage({
  setTab,
  viewMode,
  setViewMode,
  todos,
  confirmTasks,
  currentUser,
  onCompleteTask,
  onStartTask,
  onTransferTask,
}) {
  const [activeTask, setActiveTask] = useState(null);
  const [members, setMembers] = useState([]);
  const hasPendingConfirm = confirmTasks.length > 0;

  React.useEffect(() => {
    async function loadMembers() {
      const [me, allMembers] = await Promise.all([
        import('../api/index.js').then(m => m.api.fetchMyInfo()),
        import('../api/index.js').then(m => m.api.fetchMembers()),
      ]);
      setMembers(allMembers.filter((m) => m.id !== me.id));
    }
    loadMembers().catch(console.error);
  }, []);

  return (
    <div className="todo-page">
      {hasPendingConfirm && (
        <button className="simple-alert" onClick={() => setTab("confirm")}>
          <span className="simple-alert-dot" />
          <span>{confirmTasks.length} 个新增事项待确认</span>
          <span className="simple-alert-arrow">›</span>
        </button>
      )}

      <div className="view-toggle">
        <button 
          className={`toggle-btn ${viewMode === 'my' ? 'active' : ''}`}
          onClick={() => setViewMode('my')}
        >
          我的待办
        </button>
        <button 
          className={`toggle-btn ${viewMode === 'family' ? 'active' : ''}`}
          onClick={() => setViewMode('family')}
        >
          家庭看板
        </button>
      </div>

      <section className="section">
        {viewMode === 'my' && (
          <div className="section-title-row">
            <div className="current-avatar">{currentUser.avatar}</div>
            <h2>{currentUser.role}的事项</h2>
          </div>
        )}

        <div className="todo-list">
          {todos.map((item) => (
            <TodoCard 
              key={item.id} 
              item={item}
              viewMode={viewMode}
              members={members}
              onComplete={() => setActiveTask(item)}
              onStart={() => onStartTask(item.id)}
              onTransfer={(targetId) => onTransferTask(item.id, targetId)}
            />
          ))}
        </div>

        {activeTask && (
          <CompleteTaskModal
            task={activeTask}
            onClose={() => setActiveTask(null)}
            onSubmit={onCompleteTask}
          />
        )}
      </section>
    </div>
  );
}
