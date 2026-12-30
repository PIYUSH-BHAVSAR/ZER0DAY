import type { HistoricalRAGEvidence } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

export function HistoricalRAGPanel({
  evidence,
}: {
  evidence: HistoricalRAGEvidence[];
}) {
  if (evidence.length === 0) {
    return (
      <div>
        <EmptyState message="No relevant historical cases were retrieved for this work order." />
        <p
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Historical retrieval may be empty for new or rare complaint
          categories.
        </p>
      </div>
    );
  }

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Retrieved historical cases — synthetic demonstration data. Similarity is
        a retrieval similarity score, not a resolution probability.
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
        {evidence.map((item) => (
          <li key={item.caseRef}>
            <details
              style={{
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "0.75rem",
              }}
            >
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                {item.caseRef} · {item.category} · Retrieval similarity{" "}
                {Math.round(item.similarity * 100)}%
              </summary>
              <p style={{ margin: "0.75rem 0 0", fontSize: "0.875rem" }}>
                {item.sanitizedSummary}
              </p>
              <ul
                style={{
                  margin: "0.5rem 0 0",
                  paddingLeft: "1.25rem",
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                <li>
                  Previous department: {item.previousDepartment ?? "Unknown"}
                </li>
                <li>
                  Previous resolution: {item.previousResolution ?? "Unknown"}
                </li>
                <li>
                  Resolution duration:{" "}
                  {item.resolutionDays === undefined
                    ? "Unknown"
                    : `${item.resolutionDays} day(s)`}
                </li>
                <li>Outcome: {item.outcome ?? "Unknown"}</li>
                <li>Source reference: {item.sourceRef ?? "—"}</li>
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
