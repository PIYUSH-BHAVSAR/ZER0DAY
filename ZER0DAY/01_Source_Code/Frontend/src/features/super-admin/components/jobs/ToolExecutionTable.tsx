import type { ToolExecution } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const STATUS_LABELS: Record<string, string> = {
  PROPOSED: "Proposed — not yet executed",
  INVOKED: "Invoked",
  COMPLETED: "Completed",
  FAILED: "Failed",
  SIMULATED: "Simulated (not a real execution)",
};

const COLUMNS = [
  { key: "toolExecutionId", header: "ID" },
  { key: "toolName", header: "Tool" },
  {
    key: "triggeringAgent",
    header: "Agent",
    render: (t: ToolExecution) => t.triggeringAgent ?? "—",
  },
  {
    key: "status",
    header: "Status",
    render: (t: ToolExecution) => STATUS_LABELS[t.status] ?? t.status,
  },
  { key: "mode", header: "Mode" },
  {
    key: "executedAt",
    header: "At",
    render: (t: ToolExecution) =>
      t.executedAt ? formatISTDateTime(t.executedAt) : "—",
  },
  {
    key: "durationMs",
    header: "Duration",
    render: (t: ToolExecution) =>
      t.durationMs !== undefined ? `${t.durationMs} ms` : "—",
  },
  {
    key: "sanitizedResultSummary",
    header: "Result",
    render: (t: ToolExecution) => t.sanitizedResultSummary ?? "—",
  },
  {
    key: "errorCode",
    header: "Error",
    render: (t: ToolExecution) => t.errorCode ?? "—",
  },
];

export function ToolExecutionTable({
  tools,
  loading,
}: {
  tools: ToolExecution[];
  loading: boolean;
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
        A PROPOSED tool action is not an executed webhook. SIMULATED records
        come from the mock adapter, not real backend operations.
      </p>
      <DataTable<ToolExecution>
        columns={COLUMNS}
        data={tools}
        loading={loading}
        error={null}
        emptyMessage="No tool executions available."
      />
    </div>
  );
}
