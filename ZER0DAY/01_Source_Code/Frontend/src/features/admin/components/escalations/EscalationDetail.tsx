import type { EscalationRecord } from "../../api/contracts";
import {
  ESCALATION_LEVEL_LABELS,
  ESCALATION_QUEUE_LABELS,
} from "./EscalationQueue";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function EscalationDetail({ record }: { record: EscalationRecord }) {
  const predicted = record.queue === "PREDICTED_RISK";
  const rows: Array<[string, string]> = [
    ["Grievance reference", record.grievanceRef ?? "—"],
    ["Work order reference", record.workOrderRef ?? "—"],
    ["Department", record.departmentName ?? "Unknown"],
    [
      "Ownership (previous → current)",
      `${record.previousOwner ? `${record.previousOwner} → ` : ""}${record.currentOwner ?? "Unknown"}`,
    ],
    ["Queue", ESCALATION_QUEUE_LABELS[record.queue] ?? record.queue],
    [
      "Escalation level",
      ESCALATION_LEVEL_LABELS[record.escalationLevel] ?? record.escalationLevel,
    ],
    [
      "Original submission date",
      record.originalSubmissionAt
        ? formatISTDateTime(record.originalSubmissionAt)
        : "Unknown",
    ],
    [
      "Baseline deadline",
      record.baselineDeadlineAt
        ? formatISTDateTime(record.baselineDeadlineAt)
        : "Unknown",
    ],
    [
      "Previous deadline",
      record.previousDeadlineAt
        ? formatISTDateTime(record.previousDeadlineAt)
        : "—",
    ],
    [
      "Current deadline",
      record.currentDeadlineAt
        ? formatISTDateTime(record.currentDeadlineAt)
        : "Unknown",
    ],
    [
      "Effective system time",
      record.effectiveNow ? formatISTDateTime(record.effectiveNow) : "Unknown",
    ],
    ["Escalation reason", record.reason ?? "Unknown"],
    ["Trigger reference", record.triggerReference ?? "—"],
    [
      "Processed timestamp",
      record.processedAt ? formatISTDateTime(record.processedAt) : "Unknown",
    ],
    [
      "Status classification",
      predicted
        ? "Predicted risk — not an actual breach"
        : record.queue === "ACTUAL_BREACH"
          ? "Actual SLA breach"
          : "Escalated state",
    ],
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
      {record.noopDuplicateTrigger && (
        <p
          role="note"
          style={{
            margin: "1rem 0 0",
            padding: "0.75rem",
            background: "#F1F5F9",
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
          }}
        >
          Duplicate escalation trigger — the backend reported a no-op replay.
        </p>
      )}
      {record.escalationLevel === "HUMAN_INTERVENTION_REQUIRED" && (
        <p
          role="note"
          style={{
            margin: "1rem 0 0",
            padding: "0.75rem",
            background: "#FEE2E2",
            border: "1px solid var(--color-danger)",
            borderRadius: "0.375rem",
            fontSize: "0.875rem",
          }}
        >
          Senior-level breach — this record is in a mandatory human-intervention
          state. The frontend cannot trigger or resolve escalations.
        </p>
      )}
      {record.allowedActions.length === 0 ? (
        <p
          style={{
            margin: "1rem 0 0",
            fontSize: "0.875rem",
            color: "var(--color-text-secondary)",
          }}
        >
          No escalation actions are permitted for this record.
        </p>
      ) : (
        <p style={{ margin: "1rem 0 0", fontSize: "0.875rem" }}>
          Allowed actions (backend-authorized):{" "}
          {record.allowedActions.join(", ")}
        </p>
      )}
    </div>
  );
}
