/**
 * 公共组件：任务草稿确认卡片
 * 功能：在助手聊天中渲染，展示 AI 整理的任务草稿，并提供“确认添加”操作
 */
import React from "react";
import "./DraftCard.css";

export default function DraftCard({
  draftCard,
  onConfirm,
  onCancel,
  isSending,
}) {
  if (!draftCard) return null;

  return (
    <div className="draft-card bubble-anim">
      <p className="draft-label">小顾生成的草稿卡片</p>
      <h3>{draftCard.title}</h3>
      <p>时间：{draftCard.time}</p>
      <p>成员：{draftCard.owner}</p>
      <p>详情：{draftCard.need}</p>

      {draftCard.isComplete ? (
        <div className="draft-actions">
          <button
            className="primary"
            onClick={onConfirm}
            disabled={isSending}
          >
            确认添加
          </button>
          <button onClick={onCancel} disabled={isSending}>
            取消
          </button>
        </div>
      ) : (
        <p className="draft-hint">信息尚不完整，请继续在聊天中补充。</p>
      )}
    </div>
  );
}
