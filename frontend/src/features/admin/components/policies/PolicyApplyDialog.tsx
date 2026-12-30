import React from "react";
import type {
  ActionResult,
  PolicyApplyResult,
  PolicyImpactPreview,
} from "../../api/contracts";

interface PolicyApplyDialogProps {
  open: boolean;
  proposedVersion: string;
  impact: PolicyImpactPreview | null;
  pending: boolean;
  result: PolicyApplyResult | ActionResult | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PolicyApplyDialog({
  open,
  proposedVersion,
  impact,
  pending,
  result,
  onConfirm,
  onCancel,
}: PolicyApplyDialogProps) {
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
        aria-labelledby="policy-apply-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--color-surface)",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          maxWidth: "28rem",
          width: "90%",
        }}
      >
        <h2
          id="policy-apply-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Apply policy update
        </h2>
        <p style={{ margin: "0 0 0.75rem", fontSize: "0.875rem" }}>
          Proposed version: <strong>{proposedVersion}</strong>. This action
          requires the validated preview and is disabled while a request is
          pending.
        </p>
        {impact && (
          <ul
            style={{
              margin: "0 0 1rem",
              paddingLeft: "1.25rem",
              fontSize: "0.875rem",
            }}
          >
            <li>Open grievances affected: {impact.affectedOpenGrievances}</li>
            <li>Work orders affected: {impact.affectedWorkOrders}</li>
            <li>Reassignments proposed: {impact.proposedReassignments}</li>
            <li>
              Baseline deadlines recalculated:{" "}
              {impact.recalculatedBaselineDeadlines}
            </li>
          </ul>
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
            {pending ? "Applying…" : "Apply update"}
          </button>
        </div>
        {result && (
          <div role="status">
            <p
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
              {"noop" in result && result.noop ? " (no-op)" : ""}
            </p>
            {"reconciliation" in result && result.reconciliation && (
              <p
                style={{
                  margin: "0.5rem 0 0",
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                Reconciliation: {result.reconciliation.status} — preserved{" "}
                {result.reconciliation.preservedGrievanceIds} grievance IDs,{" "}
                {result.reconciliation.preservedSubmissionDates} submission
                dates, {result.reconciliation.preservedDeadlineHistory} deadline
                histories.
                {result.reconciliation.warnings.join(" ")}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
