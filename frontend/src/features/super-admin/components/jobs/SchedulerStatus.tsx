import type { SchedulerStatus as SchedulerStatusType } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

export function SchedulerStatusCard({
  status,
}: {
  status: SchedulerStatusType;
}) {
  const rows: Array<[string, string]> = [
    ["Availability", status.available ? "Available" : "Unavailable"],
    [
      "Last heartbeat",
      status.lastHeartbeatAt
        ? formatISTDateTime(status.lastHeartbeatAt)
        : "Unknown",
    ],
    [
      "Last execution",
      status.lastExecutionAt
        ? formatISTDateTime(status.lastExecutionAt)
        : "Unknown",
    ],
    [
      "Next scheduled",
      status.nextScheduledAt
        ? formatISTDateTime(status.nextScheduledAt)
        : "Unknown",
    ],
    ["Active jobs", String(status.activeJobs)],
    ["Pending jobs", String(status.pendingJobs)],
    ["Failed jobs", String(status.failedJobs)],
    ["Retry count", String(status.retryCount)],
    [
      "Effective system time",
      status.effectiveSystemTime
        ? formatISTDateTime(status.effectiveSystemTime)
        : "Unknown",
    ],
    [
      "Real server time",
      status.realServerTime
        ? formatISTDateTime(status.realServerTime)
        : "Unknown",
    ],
  ];

  return (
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
  );
}
