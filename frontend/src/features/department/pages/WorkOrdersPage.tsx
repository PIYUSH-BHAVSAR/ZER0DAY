import React from "react";
import { useNavigate } from "react-router-dom";
import { departmentApi } from "../api/index";
import type { WorkOrderFilters, WorkOrderSummary } from "../api/contracts";
import { applyWorkOrderFilters } from "../utils/filters";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import { StatusBadge } from "../../../shared/components/dashboard/common/StatusBadge";
import { PriorityBadge } from "../../../shared/components/dashboard/common/PriorityBadge";
import { SLACountdown } from "../../../shared/components/dashboard/common/SLACountdown";
import { FilterBar } from "../../../shared/components/dashboard/common/FilterBar";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import type { FilterField } from "../../../shared/components/dashboard/common/FilterBar";
import { KanbanBoard } from "../components/kanban/KanbanBoard";

const FILTER_CONFIG: FilterField[] = [
  { key: "search", label: "ID or title", type: "search" },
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
  {
    key: "category",
    label: "Category",
    type: "select",
    options: [
      { value: "Water Supply", label: "Water Supply" },
      { value: "Roads", label: "Roads" },
      { value: "Electricity", label: "Electricity" },
      { value: "Sanitation", label: "Sanitation" },
    ],
  },
  {
    key: "officer",
    label: "Officer",
    type: "select",
    options: [
      { value: "Ramesh Kulkarni", label: "Ramesh Kulkarni" },
      { value: "Suresh Patil", label: "Suresh Patil" },
      { value: "Anjali More", label: "Anjali More" },
      { value: "Prakash Deshmukh", label: "Prakash Deshmukh" },
      { value: "Vinod Jadhav", label: "Vinod Jadhav" },
      { value: "Meena Pawar", label: "Meena Pawar" },
      { value: "Deepak Munde", label: "Deepak Munde" },
      { value: "Sonal Kulkarni", label: "Sonal Kulkarni" },
      { value: "Ravi Shinde", label: "Ravi Shinde" },
    ],
  },
  {
    key: "slaRisk",
    label: "SLA risk",
    type: "select",
    options: [
      { value: "AT_RISK", label: "Predicted at risk" },
      { value: "OVERDUE", label: "Overdue" },
      { value: "ON_TRACK", label: "On track" },
    ],
  },
  {
    key: "overdueOnly",
    label: "Overdue work",
    type: "select",
    options: [{ value: "yes", label: "Overdue only" }],
  },
];

const COLUMNS = [
  { key: "id", header: "ID" },
  { key: "title", header: "Title" },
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

type ViewMode = "kanban" | "table";

export function WorkOrdersPage() {
  const navigate = useNavigate();
  const [data, setData] = React.useState<WorkOrderSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [view, setView] = React.useState<ViewMode>("kanban");

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    departmentApi
      .getWorkOrders()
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
  }, []);

  const apiFilters: WorkOrderFilters = {
    status: filters.status as WorkOrderFilters["status"],
    priority: filters.priority as WorkOrderFilters["priority"],
    category: filters.category,
    officer: filters.officer,
    slaRisk: filters.slaRisk as WorkOrderFilters["slaRisk"],
    overdueOnly: filters.overdueOnly === "yes",
    search: filters.search,
  };
  const visible = applyWorkOrderFilters(data, apiFilters);

  return (
    <div>
      <PageHeader
        title="Work Orders"
        subtitle="Operational Kanban board — transitions are governed by backend-supplied allowed actions"
      />
      <FilterBar
        config={FILTER_CONFIG}
        values={filters}
        onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))}
        onClear={() => setFilters({})}
      />
      <div
        role="group"
        aria-label="View mode"
        style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}
      >
        <button
          type="button"
          aria-pressed={view === "kanban"}
          onClick={() => setView("kanban")}
          style={{
            padding: "0.375rem 0.75rem",
            fontSize: "0.875rem",
            cursor: "pointer",
            fontWeight: view === "kanban" ? 700 : 400,
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            background: view === "kanban" ? "#DBEAFE" : "transparent",
          }}
        >
          Kanban view
        </button>
        <button
          type="button"
          aria-pressed={view === "table"}
          onClick={() => setView("table")}
          style={{
            padding: "0.375rem 0.75rem",
            fontSize: "0.875rem",
            cursor: "pointer",
            fontWeight: view === "table" ? 700 : 400,
            border: "1px solid var(--color-border)",
            borderRadius: "0.375rem",
            background: view === "table" ? "#DBEAFE" : "transparent",
          }}
        >
          Table view
        </button>
      </div>
      {error && <ErrorState message={error} />}
      {view === "kanban" ? (
        <KanbanBoard
          workOrders={visible}
          loading={loading}
          error={null}
          onOpen={(id) => navigate(`/department/work-orders/${id}`)}
        />
      ) : (
        <DataTable<WorkOrderSummary>
          columns={COLUMNS}
          data={visible}
          loading={loading}
          error={error}
          emptyMessage="No work orders match your filters (empty department queue)."
          onRowClick={(item) => navigate(`/department/work-orders/${item.id}`)}
        />
      )}
    </div>
  );
}
