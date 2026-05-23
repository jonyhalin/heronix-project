import React, { useState } from 'react';
import TransferModal from './TransferModal';
import './ConfirmTaskCard.css';

export default function ConfirmTaskCard({ item, members, onAccept, onTransfer }) {
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  return (
    <div className="confirm-card">
      <span className="tag">新增待办</span>
      <h3>{item.title}</h3>

      <div className="info">
        <p>⏰ {item.time}</p>
        <p>📍 {item.place}</p>
      </div>

      <div className="reason">
        <p>{item.reason}</p>
        <p>{item.need}</p>
      </div>

      <div className="confirm-actions">
        <button
          className="primary"
          onClick={() => onAccept(item.id)}
        >
          确认接受
        </button>
        <div className="transfer-wrap">
          <button
            type="button"
            onClick={() => setIsTransferModalOpen(true)}
          >
            转交
          </button>
        </div>
      </div>

      {isTransferModalOpen && (
        <TransferModal
          members={members}
          onClose={() => setIsTransferModalOpen(false)}
          onTransfer={(memberId) => {
            onTransfer(item.id, memberId);
            setIsTransferModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
