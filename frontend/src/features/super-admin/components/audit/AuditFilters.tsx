import { FilterBar } from "../../../../shared/components/dashboard/common/FilterBar";
import type { FilterField } from "../../../../shared/components/dashboard/common/FilterBar";
import type { AuditFilters as AuditFiltersType } from "../../api/contracts";

const CONFIG: FilterField[] = [
  { key: "dateFrom", label: "From date", type: "dateRange" },
  { key: "dateTo", label: "To date", type: "dateRange" },
  {
    key: "actorType",
    label: "Actor type",
    type: "select",
    options: [
      { value: "AI_SYSTEM", label: "AI System" },
      { value: "HUMAN_OFFICER", label: "Human Officer" },
      { value: "HUMAN_ADMIN", label: "Human Admin" },
      { value: "SUPER_ADMIN", label: "Super Admin" },
      { value: "SCHEDULER", label: "Scheduler" },
      { value: "CITIZEN", label: "Citizen" },
      { value: "EXTERNAL_SERVICE", label: "External Service" },
    ],
  },
  {
    key: "outcome",
    label: "Outcome",
    type: "select",
    options: [
      { value: "SUCCESS", label: "Success" },
      { value: "FAILURE", label: "Failure" },
      { value: "PARTIAL", label: "Partial" },
    ],
  },
  { key: "entityRef", label: "Entity ref", type: "search" },
  { key: "correlationId", label: "Correlation ID", type: "search" },
];

export function AuditFiltersBar({
  values,
  onChange,
  onClear,
}: {
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onClear: () => void;
}) {
  return (
    <FilterBar
      config={CONFIG}
      values={values}
      onChange={onChange}
      onClear={onClear}
    />
  );
}

export function filtersFromValues(
  values: Record<string, string>,
): AuditFiltersType {
  return {
    dateFrom: values.dateFrom || undefined,
    dateTo: values.dateTo || undefined,
    actorType: values.actorType as AuditFiltersType["actorType"],
    outcome: values.outcome as AuditFiltersType["outcome"],
    entityRef: values.entityRef || undefined,
    correlationId: values.correlationId || undefined,
  };
}
