import { useState } from "react";
import { api } from "../api/index.js";

export function useConfirmTasks() {
  const [confirmTasks, setConfirmTasks] = useState([]);

  // 按照规范：统一抽离使用 api/index.js 封装的网络请求，拒绝在组件内部直接使用 fetch
  async function refreshConfirmTasks() {
    try {
      const tasks = await api.fetchTasks("pending_accept");
      setConfirmTasks(
        tasks.map((task) => ({
          id: task.id,
          title: task.title,
          time: task.deadline_at || "未定时间",
          place: task.description || "待确认",
          owner: {
            role: task.member?.display_name || "待分配",
            avatar: "👤",
          },
          reason: task.description || "",
          need: "请确认并接住任务",
        }))
      );
    } catch (err) {
      console.error("拉取待确认任务失败", err);
    }
  }

  // 按照规范：通过统一的 api 对象进行接口调用，Token 会在底层自动拦截注入
  async function handleAcceptTask(taskId) {
    try {
      await api.acceptTask(taskId);
      setConfirmTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      alert("确认接受失败: " + err.message);
    }
  }

  // 按照规范：通过统一的 api 对象进行接口调用，避免将请求和业务组件深度耦合
  async function handleTransferTask(taskId, targetMemberId) {
    try {
      await api.transferTask(taskId, targetMemberId);
      setConfirmTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      console.error(err);
      alert(err.message || "转交失败");
    }
  }

  return {
    confirmTasks,
    refreshConfirmTasks,
    handleAcceptTask,
    handleTransferTask
  };
}
