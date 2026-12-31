import type { EvidenceRequirements as EvidenceRequirementsType } from "../../api/contracts";

function yn(value: boolean | undefined): string {
  if (value === undefined) return "Unknown";
  return value ? "Yes" : "No";
}

export function EvidenceRequirementsPanel({
  requirements,
}: {
  requirements: EvidenceRequirementsType;
}) {
  const rows: Array<[string, string]> = [
    ["Physical evidence required", yn(requirements.physicalEvidenceRequired)],
    ["Before evidence required", yn(requirements.beforeRequired)],
    ["After evidence required", yn(requirements.afterRequired)],
    [
      "Citizen before evidence available",
      yn(requirements.citizenBeforeAvailable),
    ],
    ["Location metadata required", yn(requirements.locationMetadataRequired)],
    [
      "Alternative evidence allowed",
      yn(requirements.alternativeEvidenceAllowed),
    ],
    ["Human approval mandatory", yn(requirements.humanApprovalMandatory)],
    [
      "Required evidence stages",
      requirements.stages.length > 0
        ? requirements.stages.join(", ")
        : "None specified",
    ],
    ["Policy version", requirements.policyVersion ?? "Unknown"],
  ];

  return (
    <div>
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
          gap: "1rem",
          margin: 0,
        }}
      >
        {rows.map(([label, value]) => (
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
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Requirements come from the backend policy. Missing requirements render
        as Unknown rather than assumed.
      </p>
    </div>
  );
}
