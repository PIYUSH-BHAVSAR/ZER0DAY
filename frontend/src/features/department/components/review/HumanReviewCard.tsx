import { Link } from "react-router-dom";
import type { HumanReviewItem } from "../../api/contracts";
import { PriorityBadge } from "../../../../shared/components/dashboard/common/PriorityBadge";
import { formatISTDateTime } from "../../../../shared/utils/format";

interface HumanReviewCardProps {
  item: HumanReviewItem;
  canAct: boolean;
  onAction?: (action: string, reviewId: string) => void;
}

export function HumanReviewCard({
  item,
  canAct,
  onAction,
}: HumanReviewCardProps) {
  return (
    <article
      style={{
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
        padding: "1rem",
        background: "var(--color-surface)",
      }}
      aria-label={`Review item ${item.reviewId}`}
    >
      <header
        style={{
          display: "flex",
          gap: "0.75rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "0.9375rem" }}>{item.reviewId}</h3>
        <PriorityBadge priority={item.priority} />
        {item.restricted && (
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              color: "var(--color-warning)",
            }}
          >
            Restricted — authorized reviewers only
          </span>
        )}
      </header>
      <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
        <strong>Reason:</strong> {item.reason} (code: {item.reasonCode})
      </p>
      <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
        {item.grievanceRef ? <>Grievance {item.grievanceRef} · </> : null}
        {item.workOrderId ? (
          <Link to={`/department/work-orders/${item.workOrderId}`}>
            Work order {item.workOrderId}
          </Link>
        ) : null}
      </p>
      {item.aiRecommendation && (
        <p style={{ margin: "0.5rem 0 0", fontSize: "0.875rem" }}>
          <strong>AI recommendation:</strong> {item.aiRecommendation}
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
      <p
        style={{
          margin: "0.5rem 0 0",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Requested:{" "}
        {item.requestedAt ? formatISTDateTime(item.requestedAt) : "Unknown"} ·
        Reviewer: {item.assignedReviewer ?? "Unassigned"}
      </p>
      {item.restricted ? (
        <p
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Review actions are restricted for this item.
        </p>
      ) : canAct && item.allowedReviewActions.length > 0 ? (
        <div
          style={{
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
            marginTop: "0.75rem",
          }}
        >
          {item.allowedReviewActions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => onAction?.(action, item.reviewId)}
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
          Review actions require an authorized reviewer role.
        </p>
      )}
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Rejecting an AI recommendation does not reject the citizen&apos;s
        grievance.
      </p>
    </article>
  );
}
