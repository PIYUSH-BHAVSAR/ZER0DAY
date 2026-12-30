import type { PolicyVersion } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function ActivePolicyCard({ policy }: { policy: PolicyVersion }) {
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
        {(
          [
            ["Active version", policy.version],
            [
              "Effective since",
              policy.effectiveAt
                ? formatISTDateTime(policy.effectiveAt)
                : "Unknown",
            ],
            ["Checksum", policy.checksum ?? "Not supplied"],
            ["Categories in master", String(policy.categoryCount)],
            ["Change summary", policy.changeSummary ?? "—"],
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
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        The active policy is the source of truth. Validation never mutates it,
        and application requires an explicit confirmation step.
      </p>
    </div>
  );
}
