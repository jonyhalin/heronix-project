import React from 'react';
import './TransferModal.css';

export default function TransferModal({ members, onTransfer, onClose }) {
  return (
    <div className="transfer-modal-overlay" onClick={onClose}>
      <div className="transfer-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="transfer-modal-header">
          <h3>转交给</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        <div className="transfer-member-list">
          {members.map(member => (
            <button
              key={member.id}
              className="transfer-member-btn"
              onClick={() => onTransfer(member.id)}
            >
              <span className="member-avatar">👤</span>
              <span className="member-name">{member.display_name}</span>
            </button>
          ))}
          {members.length === 0 && <p className="empty-text">暂无其他可转交成员</p>}
        </div>
      </div>
    </div>
  );
}
