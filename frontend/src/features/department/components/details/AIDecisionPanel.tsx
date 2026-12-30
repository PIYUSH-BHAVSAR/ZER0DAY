import type { AIDecision } from "../../api/contracts";
import { PriorityBadge } from "../../../../shared/components/dashboard/common/PriorityBadge";
import { formatISTDateTime } from "../../../../shared/utils/format";

const LABEL_STYLE = {
  fontSize: "0.75rem",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
} as const;

function percent(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export function AIDecisionPanel({ decision }: { decision: AIDecision }) {
  const recommendationBadge = decision.accepted
    ? "Executed decision (AI recommendation was accepted)"
    : "AI recommendation — not yet executed";

  return (
    <div>
      <p
        style={{
          display: "inline-block",
          margin: "0 0 1rem",
          padding: "0.2rem 0.5rem",
          borderRadius: "9999px",
          fontSize: "0.75rem",
          fontWeight: 600,
          background: decision.accepted ? "#DCFCE7" : "#DBEAFE",
          color: decision.accepted ? "#166534" : "#1E40AF",
        }}
      >
        {recommendationBadge}
      </p>
      {decision.summary && (
        <p style={{ margin: "0 0 1rem", fontSize: "0.875rem" }}>
          <strong>AI summary:</strong> {decision.summary}
        </p>
      )}
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "1rem",
          margin: 0,
        }}
      >
        {(
          [
            ["Detected category", decision.detectedCategory],
            ["Recommended department", decision.recommendedDepartment],
            ["Sentiment / urgency signal", decision.sentimentSignal],
            ["Active policy version", decision.policyVersion],
            [
              "Decision timestamp",
              decision.decidedAt
                ? formatISTDateTime(decision.decidedAt)
                : undefined,
            ],
          ] as Array<[string, string | undefined]>
        ).map(([label, value]) => (
          <div key={label}>
            <dt style={LABEL_STYLE}>{label}</dt>
            <dd style={{ margin: "0.25rem 0 0" }}>{value ?? "Unknown"}</dd>
          </div>
        ))}
        <div>
          <dt style={LABEL_STYLE}>Recommended priority</dt>
          <dd style={{ margin: "0.25rem 0 0" }}>
            <PriorityBadge priority={decision.recommendedPriority} />
          </dd>
        </div>
        <div>
          <dt style={LABEL_STYLE}>Confidence</dt>
          <dd style={{ margin: "0.25rem 0 0" }}>
            {decision.confidence === undefined
              ? "Unknown"
              : `${percent(decision.confidence)} (retrieval confidence — not guaranteed accuracy)`}
          </dd>
        </div>
        <div>
          <dt style={LABEL_STYLE}>Human review required</dt>
          <dd style={{ margin: "0.25rem 0 0" }}>
            {decision.humanReviewRequired ? "Yes" : "No"}
          </dd>
        </div>
      </dl>
      {decision.duplicateDetection && (
        <p style={{ margin: "1rem 0 0", fontSize: "0.875rem" }}>
          <strong>Duplicate detection:</strong>{" "}
          {decision.duplicateDetection.outcome === "UNIQUE"
            ? "Unique grievance"
            : `Grouped under incident ${decision.duplicateDetection.matchedIncidentId ?? "unknown"}`}
          {decision.duplicateDetection.note
            ? ` — ${decision.duplicateDetection.note}`
            : ""}
        </p>
      )}
      {decision.rationale && (
        <p style={{ margin: "1rem 0 0", fontSize: "0.875rem" }}>
          <strong>Decision rationale (authorized explanation):</strong>{" "}
          {decision.rationale}
        </p>
      )}
      {decision.triggeredPolicyRules.length > 0 && (
        <p style={{ margin: "0.75rem 0 0", fontSize: "0.875rem" }}>
          <strong>Triggered policy rules:</strong>{" "}
          {decision.triggeredPolicyRules.join(", ")}
        </p>
      )}
      {decision.sensitivityFlags.length > 0 && (
        <p style={{ margin: "0.75rem 0 0", fontSize: "0.875rem" }}>
          <strong>Sensitivity flags:</strong>{" "}
          {decision.sensitivityFlags.join(", ")}
        </p>
      )}
    </div>
  );
}
