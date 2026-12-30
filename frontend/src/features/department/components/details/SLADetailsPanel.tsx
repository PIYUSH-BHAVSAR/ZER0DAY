import type { SLADetails } from "../../api/contracts";
import { SLACountdown } from "../../../../shared/components/dashboard/common/SLACountdown";
import { formatISTDateTime } from "../../../../shared/utils/format";

const LABEL_STYLE = {
  fontSize: "0.75rem",
  fontWeight: 600,
  color: "var(--color-text-secondary)",
  textTransform: "uppercase",
  letterSpacing: "0.04em",
} as const;

const LEVEL_LABELS: Record<string, string> = {
  OFFICER: "Department Officer",
  SUPERVISOR: "Supervisor",
  SENIOR_OFFICER: "Senior Officer",
  HUMAN_INTERVENTION_REQUIRED: "Human intervention required",
};

export function SLADetailsPanel({ sla }: { sla: SLADetails }) {
  const rows: Array<[string, string]> = [
    [
      "Original grievance submission",
      sla.submittedAt ? formatISTDateTime(sla.submittedAt) : "Unknown",
    ],
    [
      "Initial SLA deadline",
      sla.initialDeadlineAt
        ? formatISTDateTime(sla.initialDeadlineAt)
        : "Unknown",
    ],
    [
      "Current SLA deadline",
      sla.currentDeadlineAt
        ? formatISTDateTime(sla.currentDeadlineAt)
        : "Unknown",
    ],
    [
      "Effective system time",
      sla.effectiveNow ? formatISTDateTime(sla.effectiveNow) : "Unknown",
    ],
    ["Predicted SLA risk", sla.slaRisk ?? "Unknown"],
    ["Actual breach", sla.breached ? "Yes" : "No"],
    [
      "Current escalation level",
      sla.escalationLevel
        ? (LEVEL_LABELS[sla.escalationLevel] ?? sla.escalationLevel)
        : "Unknown",
    ],
    ["Assigned officer", sla.assignedOfficer ?? "Unassigned"],
  ];

  return (
    <div>
      <p style={{ margin: "0 0 0.75rem", fontSize: "0.875rem" }}>
        Time remaining:{" "}
        <SLACountdown
          deadlineAt={sla.currentDeadlineAt}
          slaRisk={sla.slaRisk}
        />
      </p>
      <p
        style={{
          margin: "0 0 1rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Deadlines and escalations are computed by the backend. Predicted risk is
        separate from actual breach.
      </p>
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
            <dt style={LABEL_STYLE}>{label}</dt>
            <dd style={{ margin: "0.25rem 0 0" }}>{value}</dd>
          </div>
        ))}
      </dl>
      <h4 style={{ margin: "1.25rem 0 0.5rem", fontSize: "0.875rem" }}>
        Previous deadlines
      </h4>
      {sla.previousDeadlines.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          No deadline changes recorded.
        </p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
          {sla.previousDeadlines.map((d) => (
            <li key={d.deadlineAt}>
              {formatISTDateTime(d.deadlineAt)}
              {d.reason ? ` — ${d.reason}` : ""}
            </li>
          ))}
        </ul>
      )}
      <h4 style={{ margin: "1rem 0 0.5rem", fontSize: "0.875rem" }}>
        Escalation history
      </h4>
      {sla.escalationHistory.length === 0 ? (
        <p
          style={{
            margin: 0,
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          No escalations recorded.
        </p>
      ) : (
        <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
          {sla.escalationHistory.map((e) => (
            <li key={e.id}>
              {LEVEL_LABELS[e.level] ?? e.level}
              {e.reason ? ` — ${e.reason}` : ""}
              {e.newDeadlineAt
                ? ` · new deadline ${formatISTDateTime(e.newDeadlineAt)}`
                : ""}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
