import type { AdminReviewItem } from "../../api/contracts";
import { REVIEW_CATEGORY_LABELS } from "./ReviewQueue";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function ReviewDetail({
  item,
  canAct,
  onAction,
}: {
  item: AdminReviewItem;
  canAct: boolean;
  onAction: (action: string) => void;
}) {
  return (
    <article aria-label={`Review detail ${item.reviewId}`}>
      <p style={{ margin: 0, fontWeight: 600 }}>
        {item.reviewId} —{" "}
        {REVIEW_CATEGORY_LABELS[item.category] ?? item.category}
      </p>
      <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
        Reference: {item.grievanceRef ?? "restricted"} · Department:{" "}
        {item.departmentName ?? "unknown"} · Reviewer:{" "}
        {item.reviewer ?? "unassigned"} · Status: {item.reviewStatus}
      </p>
      <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
        Requested:{" "}
        {item.requestedAt ? formatISTDateTime(item.requestedAt) : "unknown"}
      </p>
      {item.aiRecommendation && (
        <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
          <strong>AI recommendation:</strong> {item.aiRecommendation}
        </p>
      )}
      {item.rationale && (
        <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
          <strong>Rationale (authorized):</strong> {item.rationale}
        </p>
      )}
      {item.evidenceNote && (
        <p
          style={{
            margin: "0.5rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Evidence: {item.evidenceNote}
        </p>
      )}
      {item.restricted ? (
        <p
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-warning)",
          }}
        >
          Restricted review item — actions are unavailable for this role.
        </p>
      ) : canAct && item.allowedActions.length > 0 ? (
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            marginTop: "0.75rem",
          }}
        >
          {item.allowedActions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => onAction(action)}
              style={{
                padding: "0.375rem 0.75rem",
                fontSize: "0.8125rem",
                border: "1px solid var(--color-primary)",
                color: "var(--color-primary)",
                background: "transparent",
                borderRadius: "0.375rem",
                cursor: "pointer",
              }}
            >
              {action.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      ) : (
        <p
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Review actions require an authorized admin role.
        </p>
      )}
    </article>
  );
}
