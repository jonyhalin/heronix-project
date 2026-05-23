import { useState } from "react";
import "./CompleteTaskModal.css";

export default function CompleteTaskModal({ task, onClose, onSubmit }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h3>完成任务</h3>
        <p>{task.title}</p>

        <input
          type="file"
          accept="image/jpeg,image/png,image/gif"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            if (!selected) return;
            setFile(selected);
            setPreviewUrl(URL.createObjectURL(selected));
          }}
        />

        {previewUrl && (
          <img src={previewUrl} alt="预览" className="preview" />
        )}

        <div className="modal-actions">
          <button type="button" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            disabled={!file || submitting}
            onClick={async () => {
              setSubmitting(true);
              try {
                await onSubmit(task.id, file);
                onClose();
              } catch (err) {
                alert(err.message || "提交失败");
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {submitting ? "提交中..." : "提交完成"}
          </button>
        </div>
      </div>
    </div>
  );
}