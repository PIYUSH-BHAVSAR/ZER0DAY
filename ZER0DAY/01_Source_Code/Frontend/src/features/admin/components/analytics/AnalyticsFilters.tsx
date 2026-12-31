import { FilterBar } from "../../../../shared/components/dashboard/common/FilterBar";
import type { FilterField } from "../../../../shared/components/dashboard/common/FilterBar";
import type { AdminAnalyticsFilters } from "../../api/contracts";

const CONFIG: FilterField[] = [
  { key: "dateFrom", label: "From date", type: "dateRange" },
  { key: "dateTo", label: "To date", type: "dateRange" },
  {
    key: "departmentId",
    label: "Department",
    type: "select",
    options: [
      { value: "dept-001", label: "Water Supply" },
      { value: "dept-002", label: "Roads" },
      { value: "dept-003", label: "Electricity" },
      { value: "dept-004", label: "Sanitation" },
      { value: "dept-005", label: "Public Works" },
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
      { value: "Drainage", label: "Drainage" },
      { value: "Public Works", label: "Public Works" },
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
    key: "grievanceStatus",
    label: "Grievance status",
    type: "select",
    options: [
      { value: "REGISTERED", label: "Registered" },
      { value: "ASSIGNED", label: "Assigned" },
      { value: "HUMAN_REVIEW", label: "Human review" },
      { value: "IN_PROGRESS", label: "In progress" },
      { value: "EVIDENCE_REVIEW", label: "Evidence review" },
      { value: "RESOLUTION_REPORTED", label: "Resolution reported" },
      {
        value: "AWAITING_CITIZEN_CONFIRMATION",
        label: "Awaiting confirmation",
      },
      { value: "REOPENED", label: "Reopened" },
      { value: "ESCALATED", label: "Escalated" },
      { value: "CLOSED", label: "Closed" },
    ],
  },
];

interface AnalyticsFiltersBarProps {
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onClear: () => void;
}

export function AnalyticsFiltersBar({
  values,
  onChange,
  onClear,
}: AnalyticsFiltersBarProps) {
  return (
    <div>
      <FilterBar
        config={CONFIG}
        values={values}
        onChange={onChange}
        onClear={onClear}
      />
      <p
        style={{
          margin: "0 0 1rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Filters apply to metrics, tables and charts consistently. Backend
        analytics remain authoritative in real mode.
      </p>
    </div>
  );
}

export function filtersFromValues(
  values: Record<string, string>,
): AdminAnalyticsFilters {
  return {
    dateFrom: values.dateFrom || undefined,
    dateTo: values.dateTo || undefined,
    departmentId: values.departmentId || undefined,
    category: values.category || undefined,
    priority: values.priority as AdminAnalyticsFilters["priority"],
    grievanceStatus:
      values.grievanceStatus as AdminAnalyticsFilters["grievanceStatus"],
  };
}
