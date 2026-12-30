import type { AuditEvent } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const COLUMNS = [
  { key: "auditId", header: "Audit ID" },
  {
    key: "eventTimestamp",
    header: "Timestamp",
    render: (a: AuditEvent) => formatISTDateTime(a.eventTimestamp),
  },
  { key: "actorType", header: "Actor type" },
  {
    key: "actorRef",
    header: "Actor ref",
    render: (a: AuditEvent) => a.actorRef ?? "—",
  },
  { key: "action", header: "Action" },
  {
    key: "targetEntityRef",
    header: "Target ref",
    render: (a: AuditEvent) => a.targetEntityRef ?? "—",
  },
  { key: "outcome", header: "Outcome" },
  {
    key: "policyVersion",
    header: "Policy version",
    render: (a: AuditEvent) => a.policyVersion ?? "—",
  },
  {
    key: "correlationId",
    header: "Correlation ID",
    render: (a: AuditEvent) => a.correlationId ?? "—",
  },
  {
    key: "mode",
    header: "Mode",
    render: (a: AuditEvent) => a.mode ?? "unknown",
  },
];

export function AuditLogTable({
  events,
  loading,
}: {
  events: AuditEvent[];
  loading: boolean;
}) {
  return (
    <DataTable<AuditEvent>
      columns={COLUMNS}
      data={events}
      loading={loading}
      error={null}
      emptyMessage="No audit events match the selected filters."
    />
  );
}
