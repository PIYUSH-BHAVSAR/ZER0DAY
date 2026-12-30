import { useNavigate } from "react-router-dom";
import { useDepartmentOverview } from "../hooks/useDepartmentOverview";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { MetricCard } from "../../../shared/components/dashboard/common/MetricCard";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import { StatusBadge } from "../../../shared/components/dashboard/common/StatusBadge";
import { PriorityBadge } from "../../../shared/components/dashboard/common/PriorityBadge";
import { SLACountdown } from "../../../shared/components/dashboard/common/SLACountdown";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import type { WorkOrderSummary } from "../api/contracts";

export function DepartmentDashboard() {
  const { data, loading, error, refetch } = useDepartmentOverview();
  const navigate = useNavigate();

  const columns = [
    { key: "id", header: "ID" },
    { key: "title", header: "Title" },
    { key: "category", header: "Category" },
    {
      key: "broadLocation",
      header: "Broad Location",
      render: (item: WorkOrderSummary) => item.broadLocation ?? "—",
    },
    {
      key: "priority",
      header: "Priority",
      render: (item: WorkOrderSummary) => (
        <PriorityBadge priority={item.priority} />
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item: WorkOrderSummary) => (
        <StatusBadge type="work-order" status={item.status} />
      ),
    },
    {
      key: "ownerName",
      header: "Owner",
      render: (item: WorkOrderSummary) => item.ownerName ?? "—",
    },
    {
      key: "deadlineAt",
      header: "Deadline",
      render: (item: WorkOrderSummary) => (
        <SLACountdown deadlineAt={item.deadlineAt} slaRisk={item.slaRisk} />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Department Dashboard"
        subtitle={
          data ? `${data.departmentName} — ${data.officerName}` : "Department"
        }
      />
      <DemoModeBanner />

      {error && <ErrorState message={error} onRetry={refetch} />}

      {/* Metric cards — always render, show loading state when fetching */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(10rem, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
          marginTop: "1rem",
        }}
      >
        <MetricCard label="Total" value={data?.total} loading={loading} />
        <MetricCard label="Ready" value={data?.ready} loading={loading} />
        <MetricCard
          label="In Progress"
          value={data?.inProgress}
          loading={loading}
        />
        <MetricCard label="Blocked" value={data?.blocked} loading={loading} />
        <MetricCard
          label="Completed"
          value={data?.completed}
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
        Recent Work Orders
      </h2>
      <DataTable<WorkOrderSummary>
        columns={columns}
        data={data?.recentWorkOrders ?? []}
        loading={loading}
        error={null}
        emptyMessage="No recent work orders."
        onRowClick={(item) => navigate(`/department/work-orders/${item.id}`)}
      />
    </div>
  );
}
