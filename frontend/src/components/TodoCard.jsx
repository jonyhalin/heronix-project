import React from 'react';
import './TodoCard.css';

export default function TodoCard({ item, onClick }) {
  const isCompleted = item.originalStatus === 'completed';

  return (
    <div className={`todo-card ${isCompleted ? 'completed-card' : ''}`}>
      <div className="todo-top">
        <span className={`status ${isCompleted ? 'status-completed' : ''}`}>{item.status}</span>
      </div>

      <h3>{item.title}</h3>

      <div className="info">
        <p>⏰ {item.time}</p>
        <p>📍 {item.place}</p>
      </div>

      {!isCompleted && (
        <button
          type="button"
          className="todo-complete-btn"
          onClick={onClick}
        >
          完成任务
        </button>
      )}
    </div>
  );
}
