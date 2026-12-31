import type { EvidenceVerificationAssessment } from "../../api/contracts";
import { EvidenceCheckResults } from "./EvidenceCheckResults";
import { formatISTDateTime } from "../../../../shared/utils/format";

const STATE_STYLES: Record<string, { color: string; label: string }> = {
  NOT_SUBMITTED: {
    color: "var(--color-text-secondary)",
    label: "Not submitted",
  },
  PENDING: { color: "var(--color-info)", label: "Pending" },
  SUPPORTED: { color: "var(--color-success)", label: "Supported" },
  NEEDS_MORE_EVIDENCE: {
    color: "var(--color-warning)",
    label: "Needs more evidence",
  },
  HUMAN_REVIEW_REQUIRED: {
    color: "var(--color-warning)",
    label: "Human review required",
  },
  FAILED: { color: "var(--color-danger)", label: "Failed" },
};

export function VerificationAssessmentPanel({
  assessment,
}: {
  assessment: EvidenceVerificationAssessment;
}) {
  const stateStyle =
    STATE_STYLES[assessment.state] ?? STATE_STYLES.NOT_SUBMITTED;

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        [Simulated] Verification Agent assessment — advisory only. SUPPORTED
        does not prove the repair occurred; suspicious signals do not constitute
        confirmed fraud. No hidden model reasoning is exposed.
      </p>
      <p style={{ margin: "0 0 1rem", fontWeight: 700 }}>
        Verification state:{" "}
        <span style={{ color: stateStyle.color }}>{stateStyle.label}</span>
        {assessment.state === "SUPPORTED" && (
          <span
            style={{
              marginLeft: "0.5rem",
              fontSize: "0.75rem",
              fontWeight: 400,
              color: "var(--color-text-secondary)",
            }}
          >
            (advisory — not proof of repair)
          </span>
        )}
      </p>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "1rem",
          margin: "0 0 1rem",
        }}
      >
        {(
          [
            ["Verification reference", assessment.verificationRef],
            [
              "Assessed evidence",
              assessment.assessedEvidenceRefs.join(", ") || "None",
            ],
            [
              "Human review required",
              assessment.humanReviewRequired ? "Yes" : "No",
            ],
            [
              "Assessed at",
              assessment.assessedAt
                ? formatISTDateTime(assessment.assessedAt)
                : "Unknown",
            ],
            [
              "Confidence",
              assessment.confidence === undefined
                ? "Unknown"
                : `${Math.round(assessment.confidence * 100)}% (advisory, not guaranteed accuracy)`,
            ],
          ] as Array<[string, string]>
        ).map(([label, value]) => (
          <div key={label}>
            <dt
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                textTransform: "uppercase",
              }}
            >
              {label}
            </dt>
            <dd style={{ margin: "0.25rem 0 0" }}>{value}</dd>
          </div>
        ))}
      </dl>
      {assessment.visibleChangeExplanation && (
        <p style={{ margin: "0 0 0.5rem", fontSize: "0.875rem" }}>
          <strong>Visible change:</strong> {assessment.visibleChangeExplanation}
        </p>
      )}
      {assessment.repairConsistency && (
        <p style={{ margin: "0 0 0.5rem", fontSize: "0.875rem" }}>
          <strong>Repair consistency:</strong> {assessment.repairConsistency}
        </p>
      )}
      {assessment.uncertainty && (
        <p
          style={{
            margin: "0 0 0.5rem",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          <strong>Uncertainty:</strong> {assessment.uncertainty}
        </p>
      )}
      {assessment.concerns.length > 0 && (
        <div style={{ margin: "0 0 0.5rem" }}>
          <strong style={{ fontSize: "0.875rem" }}>Concerns:</strong>
          <ul
            style={{
              margin: "0.25rem 0 0",
              paddingLeft: "1.25rem",
              fontSize: "0.875rem",
            }}
          >
            {assessment.concerns.map((concern) => (
              <li key={concern}>{concern}</li>
            ))}
          </ul>
        </div>
      )}
      {assessment.recommendedNextAction && (
        <p style={{ margin: "0 0 0.5rem", fontSize: "0.875rem" }}>
          <strong>Recommended next action:</strong>{" "}
          {assessment.recommendedNextAction}
        </p>
      )}
      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
        Anti-spoofing check results
      </h4>
      <EvidenceCheckResults checks={assessment.checks} />
    </div>
  );
}
