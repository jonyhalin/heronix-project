/**
 * 页面组件：语音助手聊天页 (小顾)
 * 功能：处理语音录入、文字输入，与后端大模型(LLM)交互，并生成任务草稿卡片
 */
import React, { useState, useRef } from "react";
import DraftCard from "../components/DraftCard";
import { api } from "../api";
import "./AssistantPage.css";

export default function AssistantPage({ onTaskCreated, currentUser }) {
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "我是小顾。你可以直接告诉我新的家庭待办。",
    },
  ]);
  const [input, setInput] = useState("");
  const [draftCard, setDraftCard] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const wantsRecordingRef = useRef(false);
  const startingRecordingRef = useRef(false);

  async function callLLM(userText) {
    if (!userText.trim()) return;

    const newMessages = [...messages, { role: "user", text: userText }];
    setMessages(newMessages);
    setInput("");
    setErrorMsg("");
    setDraftCard(null);
    setIsSending(true);

    try {
      const apiMessages = newMessages
        .filter((m) => m.role === "user" || m.role === "ai")
        .map((m) => ({
          role: m.role === "ai" ? "assistant" : "user",
          content: m.text,
        }));

      const result = await api.chatWithLLM(apiMessages, draftCard ? draftCard.raw : null);

      if (result.status === "need_more_info") {
        setMessages((prev) => [...prev, { role: "ai", text: result.question }]);
        if (result.draft) {
          setDraftCard({
            raw: result.draft,
            title: result.draft.title || "待确认事项",
            time: result.draft.deadline_at || "待补充",
            place: "待补充",
            owner: result.draft.member_id
              ? `成员ID: ${result.draft.member_id}`
              : "待补充",
            need: result.missingFields.join(", "),
            isComplete: false,
          });
        }
      } else if (result.status === "ready_to_create") {
        setMessages((prev) => [
          ...prev,
          { role: "ai", text: "好的，我已经为您整理好任务卡片，请确认添加。" },
        ]);
        setDraftCard({
          raw: result.draft,
          title: result.draft.title,
          time: result.draft.deadline_at || "未定",
          place: "家", // 模拟
          owner: result.draft.member_id
            ? `成员ID: ${result.draft.member_id}`
            : "未指定",
          need: result.draft.description || "无详情",
          isComplete: true,
        });
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || "发送失败，请重试");
    } finally {
      setIsSending(false);
    }
  }

  async function confirmCreateTask() {
    if (!draftCard || !draftCard.isComplete) return;
    setIsSending(true);
    try {
      const data = await api.createTask(draftCard.raw);
      setDraftCard(null);
      onTaskCreated(data);
    } catch (err) {
      console.error(err);
      alert("确认添加失败: " + err.message);
    } finally {
      setIsSending(false);
    }
  }

  const resetRecordingState = () => {
    wantsRecordingRef.current = false;
    startingRecordingRef.current = false;
    setIsRecording(false);
    mediaRecorderRef.current = null;
  };

  const startRecording = async () => {
    if (isSending || isRecording || startingRecordingRef.current) return;

    wantsRecordingRef.current = true;
    startingRecordingRef.current = true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      if (!wantsRecordingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());

        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });

        if (audioBlob.size < 500) {
          setErrorMsg("录音时间太短，请重新点击录音");
          resetRecordingState();
          return;
        }

        setIsSending(true);
        try {
          const data = await api.transcribeAudio(audioBlob);
          setIsSending(false);

          if (data.text?.trim()) {
            await callLLM(data.text.trim());
          } else {
            setErrorMsg("未识别到语音内容，请重试");
          }
        } catch (err) {
          console.error(err);
          setErrorMsg(err.message || "语音识别失败，请重试");
        } finally {
          setIsSending(false);
          resetRecordingState();
        }
      };

      if (!wantsRecordingRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("获取麦克风权限失败", err);
      setErrorMsg("无法访问麦克风，请检查权限设置");
      resetRecordingState();
    } finally {
      startingRecordingRef.current = false;
    }
  };

  const stopRecording = () => {
    wantsRecordingRef.current = false;
    setIsRecording(false);

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      startingRecordingRef.current = false;
    }
  };

  const toggleVoiceInput = () => {
    if (isSending) return;

    if (isRecording || startingRecordingRef.current || mediaRecorderRef.current) {
      stopRecording();
      return;
    }

    startRecording();
  };

  return (
    <div className="assistant-page">
      <div className="chat-list">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={msg.role === "user" ? "bubble user" : "bubble ai"}
          >
            {msg.text}
          </div>
        ))}
        {isSending && (
          <div className="bubble ai typing">
            <span className="dot"></span>
            <span className="dot"></span>
            <span className="dot"></span>
          </div>
        )}
        {errorMsg && (
          <div
            className="bubble error"
            onClick={() => callLLM(messages[messages.length - 1].text)}
          >
            ⚠️ {errorMsg} (点击重试)
          </div>
        )}

        <DraftCard
          draftCard={draftCard}
          onConfirm={confirmCreateTask}
          onCancel={() => setDraftCard(null)}
          isSending={isSending}
        />
      </div>

      <div className="chat-input">
        <button
          type="button"
          className={`voice ${isRecording ? "recording" : ""}`}
          onClick={toggleVoiceInput}
          disabled={isSending}
        >
          🎙
        </button>

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isRecording ? "正在录音，再次点击 🎙 结束..." : "输入新的待办事项..."
          }
          disabled={isSending || isRecording}
          onKeyDown={(e) => {
            if (e.key === "Enter") callLLM(input);
          }}
        />

        <button
          onClick={() => callLLM(input)}
          disabled={isSending || isRecording}
        >
          发送
        </button>
      </div>
    </div>
  );
}
