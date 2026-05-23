import React, { useEffect, useState } from "react";
import { api } from "../api/index.js";
import ConfirmTaskCard from "../components/ConfirmTaskCard";
import "./ConfirmPage.css";

export default function ConfirmPage({ confirmTasks, onAccept, onTransfer }) {
  const [members, setMembers] = useState([]);

  useEffect(() => {
    async function loadMembers() {
      const [me, allMembers] = await Promise.all([
        api.fetchMyInfo(),
        api.fetchMembers(),
      ]);
      setMembers(allMembers.filter((m) => m.id !== me.id));
    }
    loadMembers().catch(console.error);
  }, []);

  return (
    <div className="confirm-page">
      <div className="todo-list">
        {confirmTasks.map((item) => (
          <ConfirmTaskCard
            key={item.id}
            item={item}
            members={members}
            onAccept={onAccept}
            onTransfer={onTransfer}
          />
        ))}
        {confirmTasks.length === 0 && (
          <p style={{textAlign: "center", color: "#999", marginTop: 20}}>暂无待确认事项</p>
        )}
      </div>
    </div>
  );
}
