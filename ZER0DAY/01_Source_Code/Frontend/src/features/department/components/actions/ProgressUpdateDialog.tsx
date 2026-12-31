import React from "react";
import type { ActionResult, WorkOrderStatus } from "../../api/contracts";

interface ProgressUpdateDialogProps {
  open: boolean;
  currentStatus: WorkOrderStatus;
  allowedStatuses: WorkOrderStatus[];
  pending: boolean;
  result: ActionResult | null;
  onSubmit: (status: WorkOrderStatus, note: string) => void;
  onCancel: () => void;
}

const LABEL_STYLE = {
  display: "block",
  fontSize: "0.75rem",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
  marginBottom: "0.25rem",
} as const;

const INPUT_STYLE = {
  width: "100%",
  padding: "0.375rem 0.5rem",
  border: "1px solid var(--color-border)",
  borderRadius: "0.375rem",
  fontSize: "0.875rem",
  marginBottom: "0.75rem",
  boxSizing: "border-box",
} as const;

export function ProgressUpdateDialog({
  open,
  currentStatus,
  allowedStatuses,
  pending,
  result,
  onSubmit,
  onCancel,
}: ProgressUpdateDialogProps) {
  const [status, setStatus] = React.useState<WorkOrderStatus>(
    allowedStatuses[0] ?? currentStatus,
  );
  const [note, setNote] = React.useState("");
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      setStatus(allowedStatuses[0] ?? currentStatus);
      setNote("");
      dialogRef.current?.focus();
    }
  }, [open, allowedStatuses, currentStatus]);

  React.useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
      }}
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="progress-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--color-surface)",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          maxWidth: "26rem",
          width: "90%",
        }}
      >
        <h2
          id="progress-dialog-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Update progress
        </h2>
        <p
          style={{
            margin: "0 0 1rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Current status: <strong>{currentStatus.replace(/_/g, " ")}</strong>.
          Completing a work order does not close the citizen grievance — citizen
          confirmation and policy gates still apply.
        </p>
        <label htmlFor="progress-status" style={LABEL_STYLE}>
          New status
        </label>
        <select
          id="progress-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as WorkOrderStatus)}
          style={INPUT_STYLE}
        >
          {allowedStatuses.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <label htmlFor="progress-note" style={LABEL_STYLE}>
          Progress note (required)
        </label>
        <textarea
          id="progress-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={{ ...INPUT_STYLE, resize: "vertical" }}
        />
        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            justifyContent: "flex-end",
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            style={{ padding: "0.5rem 1rem", cursor: "pointer" }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onSubmit(status, note)}
            style={{
              padding: "0.5rem 1rem",
              cursor: "pointer",
              background: "var(--color-primary)",
              color: "#fff",
              border: "none",
              borderRadius: "0.375rem",
              fontWeight: 600,
            }}
          >
            {pending ? "Submitting…" : "Confirm update"}
          </button>
        </div>
        {result && (
          <p
            role="status"
            style={{
              margin: "1rem 0 0",
              fontSize: "0.875rem",
              fontWeight: 600,
              color: result.success
                ? "var(--color-success)"
                : "var(--color-danger)",
            }}
          >
            {result.simulated ? "[Simulated] " : ""}
            {result.message}
            {result.errorCode ? ` (code: ${result.errorCode})` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
