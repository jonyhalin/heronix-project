/**
 * 前端 API 统一封装层
 * 统一处理 Token 注入与请求异常，支持普通 REST 接口与包装格式接口 ({code, message, data})
 */

// 统一请求辅助函数
async function request(url, options = {}) {
  const token = localStorage.getItem("user_token") || "token_tangning"; // 默认使用唐宁 Token

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["x-token"] = token;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = "请求失败";
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.detail || errorJson.message || errorMessage;
    } catch (_) {
      errorMessage = errorText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  const data = await response.json();

  // 兼容部分带 code, message, data 包装的接口（如 ASR, LLM Chat）
  if (data && typeof data === "object" && "code" in data) {
    if (data.code !== 0) {
      throw new Error(data.message || "接口返回错误");
    }
    return data.data; // 包装接口返回内部的 data 字段
  }

  return data; // 普通 REST 接口直接返回数据本身
}

// 导出具名 API 函数
export const api = {
  /**
   * 获取家庭成员列表
   * GET /api/members
   */
  async fetchMembers() {
    return request("/api/members");
  },

  /**
   * 获取当前登录人信息
   * GET /api/members/me
   */
  async fetchMyInfo() {
    return request("/api/members/me");
  },

  /**
   * 获取与当前登录人相关的任务列表
   * @param {string} [statusFilter] 状态过滤：pending_accept / accepted / in_progress / completed
   * GET /api/tasks
   */
  async fetchTasks(statusFilter) {
    const url = statusFilter ? `/api/tasks?status_filter=${statusFilter}` : "/api/tasks";
    return request(url);
  },

  /**
   * 创建任务（AI 确认或手动确认后）
   * @param {object} taskData { title, description, member_id, deadline_at }
   * POST /api/tasks
   */
  async createTask(taskData) {
    return request("/api/tasks", {
      method: "POST",
      body: JSON.stringify(taskData),
    });
  },

  /**
   * 接单操作
   * PATCH /api/tasks/{taskId}/accept
   */
  async acceptTask(taskId) {
    return request(`/api/tasks/${taskId}/accept`, {
      method: "PATCH",
    });
  },

  /**
   * 转交任务操作
   * @param {number} taskId 
   * @param {number} targetMemberId 
   * PATCH /api/tasks/{taskId}/transfer
   */
  async transferTask(taskId, targetMemberId) {
    return request(`/api/tasks/${taskId}/transfer`, {
      method: "PATCH",
      body: JSON.stringify({ target_member_id: targetMemberId }),
    });
  },

  /**
   * 开始任务操作
   * PATCH /api/tasks/{taskId}/start
   */
  async startTask(taskId) {
    return request(`/api/tasks/${taskId}/start`, {
      method: "PATCH",
    });
  },

  /**
   * 完成任务操作
   * PATCH /api/tasks/{taskId}/complete
   */
  async completeTask(taskId) {
    return request(`/api/tasks/${taskId}/complete`, {
      method: "PATCH",
    });
  },

  /**
   * 上传任务完成凭证（图片）
   * @param {number} taskId 
   * @param {File} file 
   * POST /api/tasks/{taskId}/evidence
   */
  async uploadEvidence(taskId, file) {
    const formData = new FormData();
    formData.append("evidence_file", file);

    // 上传文件不需要 Content-Type Header（浏览器会自动设置 multipart/form-data 及其 boundary）
    const token = localStorage.getItem("user_token") || "token_tangning";
    const headers = {};
    if (token) {
      headers["x-token"] = token;
    }

    const response = await fetch(`/api/tasks/${taskId}/evidence`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!response.ok) {
      throw new Error("上传凭证失败");
    }

    const data = await response.json();
    return data;
  },

  /**
   * 对话建任务接口
   * @param {Array} messages 对话列表 [{role: "user" | "assistant", content: string}]
   * @param {object} [currentDraft] 上一轮草稿
   * POST /api/tasks/llm-chat-create
   */
  async chatWithLLM(messages, currentDraft = null) {
    return request("/api/tasks/llm-chat-create", {
      method: "POST",
      body: JSON.stringify({
        messages,
        currentDraft,
      }),
    });
  },

  /**
   * 语音识别接口
   * @param {Blob} audioBlob webm音频文件
   * POST /api/asr/transcribe
   */
  async transcribeAudio(audioBlob) {
    const formData = new FormData();
    formData.append("audio", audioBlob, "voice.webm");
    formData.append("format", "webm");

    const token = localStorage.getItem("user_token") || "token_tangning";
    const headers = {};
    if (token) {
      headers["x-token"] = token;
    }

    const response = await fetch("/api/asr/transcribe", {
      method: "POST",
      headers,
      body: formData,
    });

    if (!response.ok) {
      throw new Error("语音识别失败");
    }

    const data = await response.json();
    if (data.code !== 0) {
      throw new Error(data.message || "语音识别接口返回错误");
    }
    return data.data;
  }
};
