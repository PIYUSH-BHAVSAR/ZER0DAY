import type { ActionResult, WorkOrderSummary } from "../../api/contracts";

const BUTTON_BASE = {
  padding: "0.5rem 0.875rem",
  borderRadius: "0.375rem",
  fontSize: "0.875rem",
  fontWeight: 600,
  cursor: "pointer",
} as const;

interface WorkOrderActionsProps {
  workOrder: WorkOrderSummary;
  onStart: () => void;
  onProgress: () => void;
  onTransfer: () => void;
  onRequestReview: () => void;
  pending: boolean;
  lastResult: ActionResult | null;
}

export function WorkOrderActions({
  workOrder,
  onStart,
  onProgress,
  onTransfer,
  onRequestReview,
  pending,
  lastResult,
}: WorkOrderActionsProps) {
  const allowed = workOrder.allowedActions;

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Available actions come from backend-supplied allowed actions. Actions
        not listed are not offered in the UI, and the backend re-authorizes
        every request.
      </p>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        {allowed.includes("START") && (
          <button
            type="button"
            onClick={onStart}
            disabled={pending}
            style={{
              ...BUTTON_BASE,
              background: "var(--color-primary)",
              color: "#fff",
              border: "none",
            }}
          >
            Start work
          </button>
        )}
        {allowed.includes("UPDATE_PROGRESS") && (
          <button
            type="button"
            onClick={onProgress}
            disabled={pending}
            style={{
              ...BUTTON_BASE,
              background: "transparent",
              color: "var(--color-primary)",
              border: "1px solid var(--color-primary)",
            }}
          >
            Update progress
          </button>
        )}
        {allowed.includes("TRANSFER") && (
          <button
            type="button"
            onClick={onTransfer}
            disabled={pending}
            style={{
              ...BUTTON_BASE,
              background: "transparent",
              color: "var(--color-primary)",
              border: "1px solid var(--color-primary)",
            }}
          >
            Transfer department
          </button>
        )}
        {allowed.includes("REQUEST_HUMAN_REVIEW") && (
          <button
            type="button"
            onClick={onRequestReview}
            disabled={pending}
            style={{
              ...BUTTON_BASE,
              background: "transparent",
              color: "var(--color-primary)",
              border: "1px solid var(--color-primary)",
            }}
          >
            Request human review
          </button>
        )}
        {allowed.includes("SUBMIT_EVIDENCE") && (
          <span
            style={{
              padding: "0.5rem 0.875rem",
              border: "1px solid var(--color-border)",
              borderRadius: "0.375rem",
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Evidence submission — scroll to the evidence workspace below
          </span>
        )}
        {allowed.length === 0 && (
          <span
            style={{
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
            }}
          >
            No actions are currently permitted for this work order.
          </span>
        )}
      </div>
      {pending && (
        <p
          role="status"
          style={{ margin: "0.75rem 0 0", fontSize: "0.875rem" }}
        >
          Submitting simulated request…
        </p>
      )}
      {lastResult && (
        <p
          role="status"
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.875rem",
            fontWeight: 600,
            color: lastResult.success
              ? "var(--color-success)"
              : "var(--color-danger)",
          }}
        >
          {lastResult.simulated ? "[Simulated] " : ""}
          {lastResult.message}
          {lastResult.errorCode ? ` (code: ${lastResult.errorCode})` : ""}
        </p>
      )}
    </div>
  );
}
