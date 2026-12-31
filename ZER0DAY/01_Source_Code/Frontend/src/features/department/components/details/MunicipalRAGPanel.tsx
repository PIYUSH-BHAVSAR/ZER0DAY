import type { MunicipalRAGEvidence } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

export function MunicipalRAGPanel({
  citations,
}: {
  citations: MunicipalRAGEvidence[];
}) {
  if (citations.length === 0) {
    return (
      <div>
        <EmptyState message="No municipal document evidence was retrieved for this work order." />
        <p
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Missing evidence leads human review — sources are never fabricated.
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
        Synthetic demonstration references — not official municipal documents.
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
        {citations.map((citation) => (
          <li key={`${citation.documentTitle}-${citation.sectionRef ?? ""}`}>
            <details
              style={{
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "0.75rem",
              }}
            >
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                {citation.documentTitle}
                {citation.documentVersion
                  ? ` (${citation.documentVersion})`
                  : ""}
                {citation.sectionRef ? ` — ${citation.sectionRef}` : ""}
              </summary>
              <blockquote
                style={{
                  margin: "0.75rem 0 0",
                  padding: "0.5rem 0.75rem",
                  borderLeft: "3px solid var(--color-border)",
                  background: "var(--color-page-bg)",
                  fontSize: "0.875rem",
                }}
              >
                {citation.excerpt}
              </blockquote>
              <ul
                style={{
                  margin: "0.5rem 0 0",
                  paddingLeft: "1.25rem",
                  fontSize: "0.8125rem",
                  color: "var(--color-text-secondary)",
                }}
              >
                <li>
                  Retrieval score:{" "}
                  {citation.retrievalScore === undefined
                    ? "Unknown"
                    : `${Math.round(citation.retrievalScore * 100)}%`}
                </li>
                <li>Applicable rule: {citation.applicableRule ?? "—"}</li>
                <li>Source reference: {citation.sourceLink ?? "—"}</li>
              </ul>
              {citation.suggestedResolution && (
                <p style={{ margin: "0.75rem 0 0", fontSize: "0.875rem" }}>
                  <strong>
                    AI-suggested resolution (generated — not part of the
                    document):
                  </strong>{" "}
                  {citation.suggestedResolution}
                </p>
              )}
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
