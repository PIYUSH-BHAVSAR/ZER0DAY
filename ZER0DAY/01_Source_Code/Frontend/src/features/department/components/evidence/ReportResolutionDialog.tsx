import React from "react";
import type {
  EvidenceWorkspaceData,
  ResolutionReportResult,
} from "../../api/contracts";

interface ReportResolutionDialogProps {
  open: boolean;
  workspace: EvidenceWorkspaceData;
  pending: boolean;
  result: ResolutionReportResult | null;
  onSubmit: (summary: string) => void;
  onCancel: () => void;
}

const STATE_LABELS: Record<string, string> = {
  SUPPORTED: "Evidence supported",
  NOT_SUBMITTED: "Evidence not submitted",
  PENDING: "Verification pending",
  NEEDS_MORE_EVIDENCE: "Needs more evidence",
  HUMAN_REVIEW_REQUIRED: "Human review required",
  FAILED: "Verification failed",
};

export function ReportResolutionDialog({
  open,
  workspace,
  pending,
  result,
  onSubmit,
  onCancel,
}: ReportResolutionDialogProps) {
  const [summary, setSummary] = React.useState("");
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const { resolutionEligibility: eligibility } = workspace;

  React.useEffect(() => {
    if (open) {
      setSummary("");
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
        aria-labelledby="resolution-dialog-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--color-surface)",
          borderRadius: "0.5rem",
          padding: "1.5rem",
          maxWidth: "28rem",
          width: "90%",
          maxHeight: "80vh",
          overflowY: "auto",
        }}
      >
        <h2
          id="resolution-dialog-title"
          style={{ margin: "0 0 0.5rem", fontSize: "1.125rem" }}
        >
          Report resolution — {workspace.workOrderRef}
        </h2>
        <p
          style={{
            margin: "0 0 0.75rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Reporting resolution does not close the citizen grievance. Backend
          policy gates, mandatory work orders, evidence requirements and citizen
          feedback must all complete independently.
        </p>
        <ul
          style={{
            margin: "0 0 1rem",
            paddingLeft: "1.25rem",
            fontSize: "0.875rem",
          }}
        >
          <li>
            Evidence assessment:{" "}
            {STATE_LABELS[
              workspace.latestAssessment?.state ?? "NOT_SUBMITTED"
            ] ?? workspace.latestAssessment?.state}
          </li>
          <li>
            Dependencies outstanding:{" "}
            {eligibility.dependenciesOutstanding.length === 0
              ? "None"
              : eligibility.dependenciesOutstanding.join(", ")}
          </li>
          <li>
            Human approvals outstanding:{" "}
            {eligibility.humanApprovalsOutstanding.length === 0
              ? "None"
              : eligibility.humanApprovalsOutstanding.join(", ")}
          </li>
        </ul>
        {!eligibility.permitted && (
          <div
            role="alert"
            style={{
              marginBottom: "1rem",
              padding: "0.75rem",
              background: "#FEF3C7",
              border: "1px solid var(--color-warning)",
              borderRadius: "0.375rem",
              fontSize: "0.875rem",
            }}
          >
            <strong>Reporting blocked.</strong> Blockers:{" "}
            {eligibility.blockers.join("; ")}
          </div>
        )}
        {eligibility.permitted && (
          <>
            <label
              htmlFor="resolution-summary"
              style={{
                display: "block",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.25rem",
              }}
            >
              Resolution summary (required)
            </label>
            <textarea
              id="resolution-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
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
          {eligibility.permitted && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onSubmit(summary)}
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
              {pending ? "Reporting…" : "Report resolution"}
            </button>
          )}
        </div>
        {result && (
          <div
            role="status"
            style={{ marginTop: "1rem", fontSize: "0.875rem" }}
          >
            <p
              style={{
                fontWeight: 600,
                color: result.success
                  ? "var(--color-success)"
                  : "var(--color-danger)",
              }}
            >
              {result.simulated ? "[Simulated] " : ""}
              {result.message}
            </p>
            {result.success && result.grievanceStatusAfter && (
              <p style={{ margin: "0.25rem 0 0" }}>
                Grievance status after reporting:{" "}
                <strong>{result.grievanceStatusAfter}</strong> (grievance
                remains open — awaiting citizen confirmation).
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
