import type { EscalationResult } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const COLUMNS = [
  {
    key: "grievanceRef",
    header: "Grievance ref",
    render: (e: EscalationResult) => e.grievanceRef ?? "—",
  },
  {
    key: "workOrderRef",
    header: "Work order",
    render: (e: EscalationResult) => e.workOrderRef ?? "—",
  },
  {
    key: "originalSubmissionAt",
    header: "Original submission (preserved)",
    render: (e: EscalationResult) => formatISTDateTime(e.originalSubmissionAt),
  },
  { key: "previousEscalationLevel", header: "Previous level" },
  { key: "newEscalationLevel", header: "New level" },
  {
    key: "previousOwner",
    header: "Previous owner",
    render: (e: EscalationResult) => e.previousOwner ?? "—",
  },
  {
    key: "newOwner",
    header: "New owner",
    render: (e: EscalationResult) => e.newOwner ?? "—",
  },
  {
    key: "previousDeadlineAt",
    header: "Previous deadline",
    render: (e: EscalationResult) =>
      e.previousDeadlineAt ? formatISTDateTime(e.previousDeadlineAt) : "—",
  },
  {
    key: "newDeadlineAt",
    header: "New deadline",
    render: (e: EscalationResult) =>
      e.newDeadlineAt ? formatISTDateTime(e.newDeadlineAt) : "—",
  },
  { key: "outcome", header: "Outcome" },
];

export function EscalationResultTable({
  escalations,
}: {
  escalations: EscalationResult[];
}) {
  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Original submission dates are preserved from the backend. Frontend never
        calculates authoritative escalation deadlines.
      </p>
      <DataTable<EscalationResult>
        columns={COLUMNS}
        data={escalations}
        loading={false}
        error={null}
        emptyMessage="No escalations were processed in this advancement."
      />
    </div>
  );
}
