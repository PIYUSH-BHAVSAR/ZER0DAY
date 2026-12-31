import React from "react";
import type { AdvanceClockResult, DemoClockState } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

function addDaysPreview(isoString: string, days: number): string {
  const ms = new Date(isoString).getTime() + days * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

interface AdvanceClockDialogProps {
  open: boolean;
  clockState: DemoClockState;
  days: 1 | 3;
  pending: boolean;
  result: AdvanceClockResult | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function AdvanceClockDialog({
  open,
  clockState,
  days,
  pending,
  result,
  onConfirm,
  onCancel,
}: AdvanceClockDialogProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (open) dialogRef.current?.focus();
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

  const proposedTime = addDaysPreview(clockState.effectiveNow, days);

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
        aria-labelledby="clock-dialog-title"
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
          id="clock-dialog-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Advance demo clock +{days} day{days > 1 ? "s" : ""}
        </h2>
        <dl
          style={{
            margin: "0 0 1rem",
            fontSize: "0.875rem",
            display: "grid",
            gap: "0.5rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <dt>Current effective time:</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>
              {formatISTDateTime(clockState.effectiveNow)}
            </dd>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <dt>Proposed effective time:</dt>
            <dd
              style={{
                margin: 0,
                fontWeight: 600,
                color: "var(--color-warning)",
              }}
            >
              {formatISTDateTime(proposedTime)} (preview — not yet applied)
            </dd>
          </div>
        </dl>
        <p
          role="note"
          style={{
            margin: "0 0 1rem",
            padding: "0.5rem 0.75rem",
            background: "#FEF3C7",
            border: "1px solid var(--color-warning)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
          }}
        >
          Eligible SLA evaluations and scheduler events may be processed. This
          is a demo-only feature — no real server clock is modified.
        </p>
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
            onClick={onConfirm}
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
            {pending
              ? "Advancing…"
              : `Confirm +${days} day${days > 1 ? "s" : ""}`}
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
            {result.noop ? " (no-op)" : ""}
          </p>
        )}
      </div>
    </div>
  );
}
