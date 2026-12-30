import React from "react";
import type { PublicIssueFilters } from "../api/contracts";
import { usePublicIssues } from "../hooks/usePublicData";
import { FilterBar } from "../../../shared/components/dashboard/common/FilterBar";
import { DataTable } from "../../../shared/components/dashboard/common/DataTable";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import type { FilterField } from "../../../shared/components/dashboard/common/FilterBar";
import type { PublicIssue } from "../api/contracts";
import { useTranslation } from "../utils/i18n";

const FILTER_CONFIG: FilterField[] = [
  { key: "search", label: "Search", type: "search" },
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
    key: "departmentName",
    label: "Department",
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
    label: "Broad Area",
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
  { key: "id", header: "Public Ref" },
  { key: "category", header: "Category" },
  { key: "broadArea", header: "Broad Area" },
  { key: "status", header: "Status" },
  { key: "reportedMonth", header: "Month Reported" },
  { key: "departmentName", header: "Department" },
  {
    key: "resolutionDays",
    header: "Resolution Days",
    render: (item: PublicIssue) =>
      item.resolutionDays !== undefined ? String(item.resolutionDays) : "—",
  },
  {
    key: "relatedComplaintCount",
    header: "Related Complaints",
    render: (item: PublicIssue) =>
      item.relatedComplaintCount !== undefined
        ? String(item.relatedComplaintCount)
        : "—",
  },
];

export function PublicIssuesPage() {
  const { t } = useTranslation();
  const [rawFilters, setRawFilters] = React.useState<Record<string, string>>(
    {},
  );
  const filters: PublicIssueFilters = {
    search: rawFilters.search || undefined,
    category: rawFilters.category || undefined,
    departmentName: rawFilters.departmentName || undefined,
    broadArea: rawFilters.broadArea || undefined,
    status: rawFilters.status as PublicIssueFilters["status"],
  };
  const { data, loading, error, refetch } = usePublicIssues(filters);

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
        Anonymised civic issues — no personal information is shown. Issue
        references cannot be used for private complaint tracking.
      </p>
      <DemoModeBanner />
      {error && <ErrorState message={error} onRetry={refetch} />}
      <FilterBar
        config={FILTER_CONFIG}
        values={rawFilters}
        onChange={(key, value) =>
          setRawFilters((f) => ({ ...f, [key]: value }))
        }
        onClear={() => setRawFilters({})}
      />
      <DataTable<PublicIssue>
        columns={COLUMNS}
        data={data?.items ?? []}
        loading={loading}
        error={null}
        emptyMessage={t("empty.issues")}
      />
      {data && (
        <p
          style={{
            marginTop: "0.75rem",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Showing {data.items.length} of {data.total} public issues.
        </p>
      )}
    </div>
  );
}
