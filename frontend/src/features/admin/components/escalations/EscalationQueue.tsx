import type { EscalationRecord } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";

const QUEUE_LABELS: Record<string, string> = {
  PREDICTED_RISK: "Predicted SLA risk",
  ACTUAL_BREACH: "Actual SLA breach",
  SUPERVISOR: "Supervisor escalation",
  SENIOR_OFFICER: "Senior officer escalation",
  URGENT_SILENT_CITIZEN: "Urgent silent citizen",
  REOPENED_DISPUTE: "Reopened / disputed grievance",
  MANDATORY_HUMAN_INTERVENTION: "Mandatory human intervention",
};

const LEVEL_LABELS: Record<string, string> = {
  OFFICER: "Department Officer",
  SUPERVISOR: "Supervisor",
  SENIOR_OFFICER: "Senior Officer",
  HUMAN_INTERVENTION_REQUIRED: "Human intervention required",
};

export const ESCALATION_QUEUE_LABELS = QUEUE_LABELS;
export const ESCALATION_LEVEL_LABELS = LEVEL_LABELS;

const COLUMNS = [
  { key: "id", header: "Record" },
  {
    key: "grievanceRef",
    header: "Grievance / work order",
    render: (row: EscalationRecord) =>
      `${row.grievanceRef ?? "—"}${row.workOrderRef ? ` / ${row.workOrderRef}` : ""}`,
  },
  { key: "departmentName", header: "Department" },
  {
    key: "currentOwner",
    header: "Owner (previous → current)",
    render: (row: EscalationRecord) =>
      `${row.previousOwner ? `${row.previousOwner} → ` : ""}${row.currentOwner ?? "—"}`,
  },
  {
    key: "queue",
    header: "Queue",
    render: (row: EscalationRecord) => QUEUE_LABELS[row.queue] ?? row.queue,
  },
  {
    key: "escalationLevel",
    header: "Escalation level",
    render: (row: EscalationRecord) =>
      LEVEL_LABELS[row.escalationLevel] ?? row.escalationLevel,
  },
];

export function EscalationQueueTable({
  records,
  loading,
  onSelect,
}: {
  records: EscalationRecord[];
  loading: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <DataTable<EscalationRecord>
      columns={COLUMNS}
      data={records}
      loading={loading}
      error={null}
      emptyMessage="No escalation records in this queue for the selected filters."
      onRowClick={(row) => onSelect(row.id)}
    />
  );
}
