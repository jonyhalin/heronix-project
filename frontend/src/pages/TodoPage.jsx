/**
 * 页面组件：待办事项首页
 * 功能：展示当前用户及其家庭成员的待办事项列表
 */
import React from "react";
import "./TodoPage.css";

export default function TodoPage({ setTab, todos, confirmTasks, currentUser }) {
  const hasPendingConfirm = confirmTasks.length > 0;

  const myTodos = todos.filter((item) =>
    item.owner.some((person) => person.role === currentUser.role)
  );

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
