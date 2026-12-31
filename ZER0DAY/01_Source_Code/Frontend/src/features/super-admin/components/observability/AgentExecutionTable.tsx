import type { AgentExecution } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const COLUMNS = [
  { key: "executionId", header: "Execution ID" },
  { key: "agentName", header: "Agent" },
  {
    key: "grievanceRef",
    header: "Grievance ref",
    render: (e: AgentExecution) => e.grievanceRef ?? "—",
  },
  { key: "status", header: "Status" },
  {
    key: "startedAt",
    header: "Started at",
    render: (e: AgentExecution) => formatISTDateTime(e.startedAt),
  },
  {
    key: "durationMs",
    header: "Duration",
    render: (e: AgentExecution) =>
      e.durationMs !== undefined ? `${e.durationMs} ms` : "—",
  },
  {
    key: "inputTokens",
    header: "Input tokens",
    render: (e: AgentExecution) =>
      e.inputTokens !== undefined ? e.inputTokens.toString() : "Unknown",
  },
  { key: "toolInvocations", header: "Tools" },
  {
    key: "humanReviewRequired",
    header: "Human review",
    render: (e: AgentExecution) => (e.humanReviewRequired ? "Yes" : "No"),
  },
  {
    key: "sanitizedError",
    header: "Error",
    render: (e: AgentExecution) => e.sanitizedError ?? "—",
  },
];

export function AgentExecutionTable({
  executions,
  loading,
  onSelect,
}: {
  executions: AgentExecution[];
  loading: boolean;
  onSelect: (traceId: string | undefined) => void;
}) {
  return (
    <DataTable<AgentExecution>
      columns={COLUMNS}
      data={executions}
      loading={loading}
      error={null}
      emptyMessage="No agent executions match the selected filters."
      onRowClick={(e) => onSelect(e.traceId)}
    />
  );
}
