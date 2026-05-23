/**
 * 公共组件：底部导航栏
 * 功能：提供三个核心页面的切换（待办、助手、确认），包含红点提示和状态高亮
 */
import React from "react";
import "./BottomNav.css";

export default function BottomNav({ active, onChange }) {
  return (
    <nav className="bottom-nav">
      <button
        className={active === "todos" ? "active" : ""}
        onClick={() => onChange("todos")}
      >
        <span className="nav-icon-image">
          <img src="/todo.png" alt="待办事项" />
        </span>
        待办事项
      </button>

      <button
        className={active === "assistant" ? "active logo-tab" : "logo-tab"}
        onClick={() => onChange("assistant")}
      >
        <span className="logo-wrapper">
          <img src="/logo.png" alt="小顾" className="logo-image" />
        </span>
      </button>

      <button
        className={active === "confirm" ? "active" : ""}
        onClick={() => onChange("confirm")}
      >
        <span className="nav-icon-image">
          <img src="/check.png" alt="待办确认" />
        </span>
        待办确认
      </button>
    </nav>
  );
}
