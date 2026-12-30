import type { AdminReviewItem } from "../../api/contracts";
import { PriorityBadge } from "../../../../shared/components/dashboard/common/PriorityBadge";
import { formatISTDateTime } from "../../../../shared/utils/format";

export const REVIEW_CATEGORY_LABELS: Record<string, string> = {
  SENSITIVE_GRIEVANCE: "Sensitive grievance",
  IDENTITY_HIDING: "Identity-hiding grievance",
  LOW_CONFIDENCE: "Low AI confidence",
  CATEGORY_UNCERTAIN: "Uncertain classification",
  ROUTING_UNCERTAIN: "Uncertain department routing",
  DUPLICATE_UNCERTAIN: "Uncertain duplicate detection",
  EVIDENCE_REVIEW: "Evidence verification review",
  DEPENDENCY_CONFLICT: "Dependency conflict",
  TRANSFER_LOOP: "Transfer-loop conflict",
  URGENT_SILENT_CITIZEN: "Urgent silent citizen",
  REOPENED_DISPUTE: "Reopened grievance",
  MISSED_SLA_DEADLINE: "Missed SLA deadline",
  SENIOR_INTERVENTION_REQUIRED: "Senior-level intervention required",
};

export function ReviewQueue({
  items,
  onSelect,
  canAct,
}: {
  items: AdminReviewItem[];
  onSelect: (reviewId: string) => void;
  canAct: boolean;
}) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Review actions require an authorized admin role. Rejecting an AI
        proposal never rejects the citizen&apos;s grievance. Sensitive and
        identity-hiding items are redacted.
      </p>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: "0.75rem",
        }}
      >
        {items.map((item) => (
          <li key={item.reviewId}>
            <button
              type="button"
              onClick={() => onSelect(item.reviewId)}
              aria-label={`Open review ${item.reviewId}`}
              style={{
                width: "100%",
                textAlign: "left",
                cursor: "pointer",
                padding: "0.875rem",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.375rem",
              }}
            >
              <span
                style={{
                  display: "flex",
                  gap: "0.75rem",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <strong>{item.reviewId}</strong>
                <PriorityBadge priority={item.priority} />
                <span
                  style={{
                    fontSize: "0.8125rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  {REVIEW_CATEGORY_LABELS[item.category] ?? item.category} ·{" "}
                  {item.reviewStatus === "COMPLETED" ? "Completed" : "Pending"}
                </span>
                {item.restricted && (
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "var(--color-warning)",
                    }}
                  >
                    Restricted — redacted content
                  </span>
                )}
              </span>
              <span
                style={{
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                {item.grievanceRef
                  ? `Grievance ${item.grievanceRef}`
                  : "Reference restricted"}
                {item.workOrderRef ? ` · Work order ${item.workOrderRef}` : ""}{" "}
                · {item.departmentName ?? "Department unknown"} · requested{" "}
                {item.requestedAt
                  ? formatISTDateTime(item.requestedAt)
                  : "unknown"}
              </span>
              {!canAct && (
                <span
                  style={{
                    fontSize: "0.8125rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  Current role cannot perform review actions.
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
