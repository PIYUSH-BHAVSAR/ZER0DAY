import type { TransferEvent } from "../../api/contracts";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function TransferHistory({ transfers }: { transfers: TransferEvent[] }) {
  if (transfers.length === 0) {
    return <EmptyState message="No department transfers recorded." />;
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
      {transfers.map((t) => (
        <li
          key={t.id}
          style={{
            border: "1px solid var(--color-border)",
            borderRadius: "0.5rem",
            padding: "0.75rem",
            fontSize: "0.875rem",
          }}
        >
          <p style={{ margin: 0, fontWeight: 600 }}>
            {t.fromDepartment} → {t.toDepartment}
          </p>
          <p
            style={{
              margin: "0.25rem 0 0",
              fontSize: "0.8125rem",
              color: "var(--color-text-secondary)",
            }}
          >
            Actor: {t.actor ?? "Unknown"} ·{" "}
            {t.occurredAt
              ? formatISTDateTime(t.occurredAt)
              : "timestamp unknown"}
          </p>
          {t.reason && (
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem" }}>
              Reason: {t.reason}
            </p>
          )}
          <p
            style={{
              margin: "0.25rem 0 0",
              fontWeight: 600,
              color:
                t.outcome === "COMPLETED"
                  ? "var(--color-success)"
                  : "var(--color-danger)",
            }}
          >
            Outcome: {t.outcome}
            {t.rejectionCode ? ` — ${t.rejectionCode}` : ""}
          </p>
        </li>
      ))}
    </ul>
  );
}
