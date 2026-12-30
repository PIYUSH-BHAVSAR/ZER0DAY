import { useAdminAnalytics } from "../hooks/useAdminAnalytics";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { MetricCard } from "../../../shared/components/dashboard/common/MetricCard";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import type { DepartmentPerformanceRow } from "../api/contracts";

export function AdminDashboard() {
  const { data, loading, error, refetch } = useAdminAnalytics();

  const columns = [
    { key: "departmentName", header: "Department" },
    { key: "workload", header: "Workload" },
    { key: "pending", header: "Pending" },
    { key: "completed", header: "Completed" },
    {
      key: "slaCompliance",
      header: "SLA Compliance",
      render: (row: DepartmentPerformanceRow) =>
        row.slaCompliance !== undefined ? `${row.slaCompliance}%` : "—",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Grievance system analytics overview"
      />
      <DemoModeBanner />

      {error && <ErrorState message={error} onRetry={refetch} />}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(10rem, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
          marginTop: "1rem",
        }}
      >
        <MetricCard
          label="Total Grievances"
          value={data?.totalGrievances}
          loading={loading}
        />
        <MetricCard
          label="Distinct Incidents"
          value={data?.distinctIncidents}
          loading={loading}
        />
        <MetricCard label="Open" value={data?.open} loading={loading} />
        <MetricCard label="Closed" value={data?.closed} loading={loading} />
        <MetricCard
          label="Human Review"
          value={data?.humanReview}
          loading={loading}
        />
        <MetricCard
          label="Escalated"
          value={data?.escalated}
          loading={loading}
        />
        <MetricCard label="At Risk" value={data?.atRisk} loading={loading} />
        <MetricCard label="Overdue" value={data?.overdue} loading={loading} />
      </div>

      <h2
        style={{
          fontSize: "1rem",
          fontWeight: 600,
          color: "var(--color-text-primary)",
          marginBottom: "0.75rem",
        }}
      >
        Department Performance
      </h2>
      <DataTable<DepartmentPerformanceRow>
        columns={columns}
        data={data?.departmentPerformance ?? []}
        loading={loading}
        error={null}
        emptyMessage="No department data available."
      />
    </div>
  );
}
