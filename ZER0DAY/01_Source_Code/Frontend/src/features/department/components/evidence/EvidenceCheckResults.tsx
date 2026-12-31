import type { EvidenceCheck } from "../../api/contracts";

const RESULT_STYLES: Record<string, { color: string; label: string }> = {
  PASSED: { color: "var(--color-success)", label: "Passed" },
  WARNING: { color: "var(--color-warning)", label: "Warning" },
  FAILED: { color: "var(--color-danger)", label: "Failed" },
  NOT_CHECKED: { color: "var(--color-text-secondary)", label: "Not checked" },
  UNKNOWN: { color: "var(--color-text-secondary)", label: "Unknown" },
};

const KIND_LABELS: Record<string, string> = {
  EXACT_IMAGE_REUSE: "Exact image reuse",
  PERCEPTUAL_SIMILARITY: "Perceptual similarity / crop match",
  LOCATION_CONSISTENCY: "Location consistency",
  TIMESTAMP_CONSISTENCY: "Timestamp consistency",
  VISUAL_REPAIR_CONSISTENCY: "Visual repair consistency",
};

export function EvidenceCheckResults({ checks }: { checks: EvidenceCheck[] }) {
  if (checks.length === 0) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "var(--color-text-secondary)",
        }}
      >
        No anti-spoofing check results available.
      </p>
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
        Results are simulated backend assessments. Status is not color-only —
        each check carries a text label. Suspicious signals are not proof of
        fraud; human review is the backend-authorized next step.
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
        {checks.map((check) => {
          const style = RESULT_STYLES[check.result] ?? RESULT_STYLES.UNKNOWN;
          return (
            <li
              key={check.kind}
              style={{
                border: "1px solid var(--color-border)",
                borderRadius: "0.5rem",
                padding: "0.75rem",
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  display: "flex",
                  gap: "0.5rem",
                  alignItems: "center",
                  flexWrap: "wrap",
                }}
              >
                <span>{KIND_LABELS[check.kind] ?? check.kind}</span>
                <span
                  style={{
                    color: style.color,
                    fontWeight: 700,
                    fontSize: "0.75rem",
                  }}
                >
                  {style.label}
                </span>
              </p>
              <p
                style={{
                  margin: "0.25rem 0 0",
                  fontSize: "0.8125rem",
                }}
              >
                {check.detail}
              </p>
              {check.relatedEvidenceRef && (
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.8125rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  Related evidence: {check.relatedEvidenceRef}
                </p>
              )}
              {check.score !== undefined && (
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.8125rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  Similarity score: {Math.round(check.score * 100)}% (retrieval
                  score — not a probability)
                </p>
              )}
              {check.distanceMeters !== undefined && (
                <p
                  style={{
                    margin: "0.25rem 0 0",
                    fontSize: "0.8125rem",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  Distance from expected area: {check.distanceMeters}m · GPS
                  accuracy: ±{check.accuracyMeters ?? "?"}m
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
