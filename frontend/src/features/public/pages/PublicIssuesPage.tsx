import React from "react";
import { publicApi } from "../api/index";
import type { PublicIssue } from "../api/contracts";
import { FilterBar } from "../../../shared/components/dashboard/common/FilterBar";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import type { FilterField } from "../../../shared/components/dashboard/common/FilterBar";

const FILTER_CONFIG: FilterField[] = [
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
    key: "broadArea",
    label: "Area",
    type: "select",
    options: [
      { value: "North Nanded", label: "North Nanded" },
      { value: "Central Nanded", label: "Central Nanded" },
      { value: "East Nanded", label: "East Nanded" },
      { value: "West Nanded", label: "West Nanded" },
    ],
  },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: [
      { value: "OPEN", label: "Open" },
      { value: "IN_PROGRESS", label: "In Progress" },
      { value: "RESOLVED", label: "Resolved" },
      { value: "CLOSED", label: "Closed" },
    ],
  },
];

const COLUMNS = [
  { key: "category", header: "Category" },
  { key: "broadArea", header: "Area" },
  { key: "status", header: "Status" },
  { key: "reportedMonth", header: "Month Reported" },
  { key: "departmentName", header: "Department" },
  {
    key: "resolutionDays",
    header: "Resolution Days",
    render: (item: PublicIssue) =>
      item.resolutionDays !== undefined ? String(item.resolutionDays) : "—",
  },
];

export function PublicIssuesPage() {
  const [data, setData] = React.useState<PublicIssue[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [filters, setFilters] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    publicApi
      .getPublicIssues(filters)
      .then((res) => {
        if (!cancelled) {
          setData(res.items);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load issues",
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filters]);

  return (
    <div
      style={{ maxWidth: "72rem", margin: "0 auto", padding: "2rem 1.5rem" }}
    >
      <h1
        style={{
          fontSize: "1.75rem",
          fontWeight: 800,
          color: "var(--color-text-primary)",
          marginBottom: "0.5rem",
        }}
      >
        Public Issues
      </h1>
      <p
        style={{ color: "var(--color-text-secondary)", marginBottom: "1.5rem" }}
      >
        Anonymised civic issues — no personal information is shown.
      </p>
      <FilterBar
        config={FILTER_CONFIG}
        values={filters}
        onChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))}
        onClear={() => setFilters({})}
      />
      <DataTable<PublicIssue>
        columns={COLUMNS}
        data={data}
        loading={loading}
        error={error}
        emptyMessage="No issues match your filters."
      />
    </div>
  );
}
