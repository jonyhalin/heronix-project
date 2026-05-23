/**
 * 页面组件：待办确认页
 * 功能：展示由语音助手生成、等待用户最终确认接受的新增待办任务
 */
import React from "react";
import "./ConfirmPage.css";

export default function ConfirmPage({ confirmTasks }) {
  return (
    <div className="confirm-page">
      <div className="todo-list">
        {confirmTasks.map((item) => (
          <div className="confirm-card" key={item.id}>
            <span className="tag">新增待办</span>

            <h3>{item.title}</h3>

            <div className="info">
              <p>⏰ {item.time}</p>
              <p>📍 {item.place}</p>
              <div className="owner-row">
                <div className="owner-avatar">
                  {item.owner.avatar}
                </div>
              </div>
            </div>

            <div className="reason">
              <p>{item.reason}</p>
              <p>{item.need}</p>
            </div>

            <div className="confirm-actions">
              <button className="primary">确认接受</button>
              <button>转交</button>
            </div>
          </div>
        ))}
        {confirmTasks.length === 0 && (
          <p style={{textAlign: "center", color: "#999", marginTop: 20}}>暂无待确认事项</p>
        )}
      </div>
    </div>
  );
}
