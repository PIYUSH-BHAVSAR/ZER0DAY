import type { JobExecution } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { formatISTDateTime } from "../../../../shared/utils/format";

const COLUMNS = [
  { key: "jobId", header: "Job ID" },
  { key: "jobType", header: "Type" },
  { key: "status", header: "Status" },
  {
    key: "startedAt",
    header: "Started",
    render: (j: JobExecution) =>
      j.startedAt ? formatISTDateTime(j.startedAt) : "—",
  },
  {
    key: "durationMs",
    header: "Duration",
    render: (j: JobExecution) =>
      j.durationMs !== undefined ? `${j.durationMs} ms` : "—",
  },
  { key: "attemptNumber", header: "Attempt" },
  {
    key: "processedCount",
    header: "Processed",
    render: (j: JobExecution) => j.processedCount ?? "—",
  },
  {
    key: "failureCount",
    header: "Failures",
    render: (j: JobExecution) => j.failureCount ?? "—",
  },
  {
    key: "sanitizedError",
    header: "Error",
    render: (j: JobExecution) => j.sanitizedError ?? "—",
  },
];

export function JobExecutionTable({
  jobs,
  loading,
  onSelect,
}: {
  jobs: JobExecution[];
  loading: boolean;
  onSelect: (jobId: string) => void;
}) {
  return (
    <DataTable<JobExecution>
      columns={COLUMNS}
      data={jobs}
      loading={loading}
      error={null}
      emptyMessage="No job executions match the selected filters."
      onRowClick={(j) => onSelect(j.jobId)}
    />
  );
}
