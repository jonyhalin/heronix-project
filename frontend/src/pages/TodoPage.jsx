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
  todos,
  confirmTasks,
  currentUser,
  onCompleteTask,
}) {
  const [activeTask, setActiveTask] = useState(null);
  const hasPendingConfirm = confirmTasks.length > 0;

  return (
    <div className="todo-page">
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
          {todos.map((item) => (
            <TodoCard 
              key={item.id} 
              item={item} 
              onClick={() => setActiveTask(item)} 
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
