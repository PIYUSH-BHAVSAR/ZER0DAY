import React from "react";
import type { ActionResult } from "../../api/contracts";

interface ReviewActionDialogProps {
  open: boolean;
  reviewId: string;
  action: string;
  pending: boolean;
  result: ActionResult | null;
  onConfirm: (note: string) => void;
  onCancel: () => void;
}

export function ReviewActionDialog({
  open,
  reviewId,
  action,
  pending,
  result,
  onConfirm,
  onCancel,
}: ReviewActionDialogProps) {
  const [note, setNote] = React.useState("");
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      setNote("");
      dialogRef.current?.focus();
    }
  }, [open]);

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
        aria-labelledby="review-action-title"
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
          id="review-action-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Confirm review action
        </h2>
        <p
          style={{
            margin: "0 0 1rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          {reviewId} — {action.replace(/_/g, " ")}. Rejecting an AI proposal
          does not reject the citizen&apos;s grievance.
        </p>
        <label
          htmlFor="review-action-note"
          style={{
            display: "block",
            fontSize: "0.75rem",
            fontWeight: 600,
            marginBottom: "0.25rem",
          }}
        >
          Review note (optional)
        </label>
        <textarea
          id="review-action-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          style={{
            width: "100%",
            padding: "0.375rem 0.5rem",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            boxSizing: "border-box",
            marginBottom: "1rem",
          }}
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
            onClick={() => onConfirm(note)}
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
            {pending ? "Submitting…" : "Confirm action"}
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
