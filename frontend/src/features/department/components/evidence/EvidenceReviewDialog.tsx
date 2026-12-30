import React from "react";
import type {
  EvidenceRecord,
  EvidenceReviewActionRequest,
  EvidenceReviewResult,
} from "../../api/contracts";

const ACTION_LABELS: Record<string, string> = {
  ACCEPT_ASSESSMENT: "Accept assessment",
  REQUEST_ADDITIONAL_EVIDENCE: "Request additional evidence",
  REFER_HUMAN_REVIEW: "Refer for human review",
  REJECT_INSUFFICIENT_EVIDENCE: "Reject insufficient evidence",
};

const REASON_REQUIRED: Set<string> = new Set([
  "REJECT_INSUFFICIENT_EVIDENCE",
  "REQUEST_ADDITIONAL_EVIDENCE",
]);

interface EvidenceReviewDialogProps {
  open: boolean;
  record: EvidenceRecord | null;
  pending: boolean;
  result: EvidenceReviewResult | null;
  onSubmit: (request: EvidenceReviewActionRequest) => void;
  onCancel: () => void;
}

export function EvidenceReviewDialog({
  open,
  record,
  pending,
  result,
  onSubmit,
  onCancel,
}: EvidenceReviewDialogProps) {
  const [action, setAction] = React.useState<string>("REFER_HUMAN_REVIEW");
  const [reason, setReason] = React.useState("");
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) {
      setReason("");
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

  if (!open || !record) return null;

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
        aria-labelledby="evidence-review-title"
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
          id="evidence-review-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Evidence review — {record.evidenceId}
        </h2>
        <p
          style={{
            margin: "0 0 1rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Rejecting evidence does not reject the citizen&apos;s grievance.
          Officers cannot approve their own evidence.
        </p>
        <label
          htmlFor="evidence-review-action"
          style={{
            display: "block",
            fontSize: "0.75rem",
            fontWeight: 600,
            marginBottom: "0.25rem",
          }}
        >
          Review action
        </label>
        <select
          id="evidence-review-action"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          style={{
            width: "100%",
            padding: "0.375rem 0.5rem",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
            marginBottom: "0.75rem",
          }}
        >
          {Object.entries(ACTION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {REASON_REQUIRED.has(action) && (
          <>
            <label
              htmlFor="evidence-review-reason"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
              }}
            >
              Reason (required)
            </label>
            <textarea
              id="evidence-review-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{
                width: "100%",
                padding: "0.375rem 0.5rem",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                fontSize: "0.875rem",
                marginBottom: "0.75rem",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
          </>
        )}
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
            onClick={() =>
              onSubmit({
                action: action as EvidenceReviewActionRequest["action"],
                reason: reason || undefined,
              })
            }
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
            {pending ? "Submitting…" : "Confirm review"}
          </button>
        </div>
        {result && (
          <p
            role="status"
            style={{
              margin: "1rem 0 0",
              fontWeight: 600,
              color: result.success
                ? "var(--color-success)"
                : "var(--color-danger)",
              fontSize: "0.875rem",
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
