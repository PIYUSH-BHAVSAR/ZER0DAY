import React from "react";
import { useNavigate } from "react-router-dom";
import { departmentApi } from "../api/index";
import type { WorkOrderSummary, WorkOrderFilters } from "../api/contracts";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import { StatusBadge } from "../../../shared/components/dashboard/common/StatusBadge";
import { PriorityBadge } from "../../../shared/components/dashboard/common/PriorityBadge";
import { SLACountdown } from "../../../shared/components/dashboard/common/SLACountdown";
import { FilterBar } from "../../../shared/components/dashboard/common/FilterBar";
import type { FilterField } from "../../../shared/components/dashboard/common/FilterBar";

const FILTER_CONFIG: FilterField[] = [
  {
    key: "status",
    label: "Status",
    type: "select",
    options: [
      { value: "READY", label: "Ready" },
      { value: "IN_PROGRESS", label: "In Progress" },
      { value: "BLOCKED", label: "Blocked" },
      { value: "EVIDENCE_REVIEW", label: "Evidence Review" },
      { value: "COMPLETED", label: "Completed" },
    ],
  },
  {
    key: "priority",
    label: "Priority",
    type: "select",
    options: [
      { value: "URGENT", label: "Urgent" },
      { value: "HIGH", label: "High" },
      { value: "MEDIUM", label: "Medium" },
      { value: "LOW", label: "Low" },
    ],
  },
  { key: "search", label: "Search", type: "search" },
];

export function WorkOrdersPage() {
  const navigate = useNavigate();
  const [data, setData] = React.useState<WorkOrderSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [filters, setFilters] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const apiFilters: WorkOrderFilters = {};
    if (filters.status)
      apiFilters.status = filters.status as WorkOrderFilters["status"];
    if (filters.priority)
      apiFilters.priority = filters.priority as WorkOrderFilters["priority"];

    departmentApi
      .getWorkOrders(apiFilters)
      .then((res) => {
        if (!cancelled) {
          setData(res.items);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load work orders",
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filters]);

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
        title="Work Orders"
        subtitle="All assigned work orders for your department"
      />
      <FilterBar
        config={FILTER_CONFIG}
        values={filters}
        onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))}
        onClear={() => setFilters({})}
      />
      <DataTable<WorkOrderSummary>
        columns={columns}
        data={data}
        loading={loading}
        error={error}
        emptyMessage="No work orders match your filters."
        onRowClick={(item) => navigate(`/department/work-orders/${item.id}`)}
      />
    </div>
  );
}
