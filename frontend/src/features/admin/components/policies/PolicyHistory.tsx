import type { PolicyHistoryEntry } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function PolicyHistory({ entries }: { entries: PolicyHistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <p
        style={{
          margin: 0,
          fontSize: "0.875rem",
          color: "var(--color-text-secondary)",
        }}
      >
        No policy history recorded yet.
      </p>
    );
  }
  return (
    <ul
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "grid",
        gap: "0.75rem",
      }}
    >
      {entries.map((entry) => (
        <li
          key={entry.version + (entry.appliedAt ?? "")}
          style={{
            border: "1px solid var(--color-border)",
            borderRadius: "0.5rem",
            padding: "0.75rem",
            fontSize: "0.875rem",
          }}
        >
          <p style={{ margin: 0, fontWeight: 600 }}>
            {entry.version}
            {entry.previousVersion
              ? ` (previous: ${entry.previousVersion})`
              : ""}
          </p>
          <p
            style={{
              margin: "0.25rem 0 0",
              color: "var(--color-text-secondary)",
            }}
          >
            Applied:{" "}
            {entry.appliedAt ? formatISTDateTime(entry.appliedAt) : "unknown"} ·
            Actor: {entry.actor ?? "unknown"} · Checksum:{" "}
            {entry.checksum ?? "not supplied"}
          </p>
          {entry.changeSummary && (
            <p style={{ margin: "0.25rem 0 0" }}>{entry.changeSummary}</p>
          )}
          <p style={{ margin: "0.25rem 0 0" }}>
            Affected cases: {entry.affectedCaseCount} · Reassignments:{" "}
            {entry.reassignmentCount} · SLA recalculations:{" "}
            {entry.slaRecalculationCount}
          </p>
          {entry.reconciliation && (
            <p
              style={{
                margin: "0.25rem 0 0",
                color: "var(--color-text-secondary)",
              }}
            >
              Reconciliation: {entry.reconciliation.status} — preserved{" "}
              {entry.reconciliation.preservedGrievanceIds} grievance IDs,{" "}
              {entry.reconciliation.preservedSubmissionDates} original
              submission dates and{" "}
              {entry.reconciliation.preservedDeadlineHistory} deadline
              histories.
              {entry.reconciliation.warnings.length > 0
                ? ` Warnings: ${entry.reconciliation.warnings.join(" ")}`
                : ""}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
