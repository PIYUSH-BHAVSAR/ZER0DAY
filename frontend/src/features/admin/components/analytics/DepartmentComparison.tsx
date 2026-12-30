import React from "react";
import type { DepartmentPerformance } from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { EmptyState } from "../../../../shared/components/dashboard/common/EmptyState";

const COLUMNS = [
  { key: "departmentName", header: "Department" },
  { key: "assignedWorkOrders", header: "Assigned work orders" },
  { key: "pendingWorkOrders", header: "Pending work" },
  { key: "blockedWorkOrders", header: "Blocked work" },
  { key: "completedWorkOrders", header: "Completed work" },
  { key: "distinctIncidents", header: "Distinct incidents" },
  {
    key: "averageResolutionDays",
    header: "Avg resolution (days)",
    render: (row: DepartmentPerformance) =>
      row.averageResolutionDays === undefined
        ? "—"
        : String(row.averageResolutionDays),
  },
  {
    key: "slaCompliance",
    header: "SLA compliance",
    render: (row: DepartmentPerformance) =>
      row.slaCompliance === undefined
        ? "— (denominator unavailable)"
        : `${row.slaCompliance}% of ${row.slaComplianceDenominator} closed`,
  },
  { key: "atRiskCount", header: "At risk" },
  { key: "overdueCount", header: "Overdue" },
];

interface DepartmentComparisonProps {
  rows: DepartmentPerformance[];
  loading: boolean;
}

export function DepartmentComparison({
  rows,
  loading,
}: DepartmentComparisonProps) {
  const [sortKey, setSortKey] = React.useState<string>("assignedWorkOrders");

  const sorted = React.useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const av = (a as unknown as Record<string, number | string>)[sortKey];
      const bv = (b as unknown as Record<string, number | string>)[sortKey];
      if (typeof av === "number" && typeof bv === "number") return bv - av;
      return String(av).localeCompare(String(bv));
    });
    return copy;
  }, [rows, sortKey]);

  const numericKeys = COLUMNS.filter((c) => c.key !== "departmentName").map(
    (c) => ({ value: c.key, label: c.header }),
  );

  return (
    <div>
      <label
        htmlFor="department-sort"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "var(--color-text-secondary)",
          marginBottom: "0.25rem",
        }}
      >
        Sort departments by
      </label>
      <select
        id="department-sort"
        value={sortKey}
        onChange={(e) => setSortKey(e.target.value)}
        style={{
          marginBottom: "1rem",
          padding: "0.375rem 0.5rem",
          border: "1px solid var(--color-border)",
          borderRadius: "0.375rem",
        }}
      >
        {numericKeys.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <DataTable<DepartmentPerformance>
        columns={COLUMNS}
        data={sorted}
        loading={loading}
        error={null}
        emptyMessage="No department performance data for the selected filters."
      />
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Cross-department case drill-down is unavailable pending a backend
        permission contract — row clicks are intentionally disabled.
      </p>
      {rows.length === 0 && !loading && (
        <EmptyState message="No departments to compare." />
      )}
    </div>
  );
}
