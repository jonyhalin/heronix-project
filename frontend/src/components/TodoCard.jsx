import React, { useState } from 'react';
import TransferModal from './TransferModal';
import './TodoCard.css';

export default function TodoCard({ item, viewMode, members, onComplete, onStart, onTransfer }) {
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const isCompleted = item.originalStatus === 'completed';
  const isAccepted = item.originalStatus === 'accepted';
  const isInProgress = item.originalStatus === 'in_progress';
  
  // 如果是家庭看板，总是展示责任人名字（包括自己的）
  const showOwner = viewMode === 'family';

  return (
    <div className={`todo-card ${isCompleted ? 'completed-card' : ''}`}>
      <div className="todo-top">
        <span className={`status ${isCompleted ? 'status-completed' : ''} ${isInProgress ? 'status-inprogress' : ''}`}>
          {item.status}
        </span>
        {showOwner && (
          <span className="owner-badge">👤 {item.ownerName}</span>
        )}
      </div>

      <h3>{item.title}</h3>

      <div className="info">
        <p>⏰ {item.time}</p>
        <p>📍 {item.place}</p>
      </div>

      {viewMode === 'my' && !isCompleted && (
        <div className="todo-actions">
          <button
            type="button"
            className="todo-action-btn secondary-btn"
            onClick={() => setIsTransferModalOpen(true)}
          >
            转交
          </button>

          {isAccepted && (
            <button
              type="button"
              className="todo-action-btn start-btn"
              onClick={onStart}
            >
              开始执行
            </button>
          )}

          {isInProgress && (
            <button
              type="button"
              className="todo-action-btn complete-btn"
              onClick={onComplete}
            >
              完成任务
            </button>
          )}
        </div>
      )}

      {isTransferModalOpen && (
        <TransferModal
          members={members}
          onClose={() => setIsTransferModalOpen(false)}
          onTransfer={(targetId) => {
            onTransfer(targetId);
            setIsTransferModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
