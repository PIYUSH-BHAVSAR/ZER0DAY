import React from "react";
import type {
  CategoryMasterEntry,
  DynamicFieldDefinition,
} from "../../api/contracts";
import { DataTable } from "../../../../shared/components/dashboard/common/DataTable";
import { PriorityBadge } from "../../../../shared/components/dashboard/common/PriorityBadge";

const COLUMNS = [
  { key: "categoryId", header: "Category ID" },
  {
    key: "category",
    header: "Category / subcategory",
    render: (row: CategoryMasterEntry) =>
      `${row.category}${row.subcategory ? ` — ${row.subcategory}` : ""}`,
  },
  { key: "responsibleDepartmentName", header: "Responsible department" },
  { key: "defaultAssignee", header: "Default assignee" },
  {
    key: "defaultPriority",
    header: "Default priority",
    render: (row: CategoryMasterEntry) => (
      <PriorityBadge priority={row.defaultPriority} />
    ),
  },
  {
    key: "slaDays",
    header: "Configured SLA (days)",
    render: (row: CategoryMasterEntry) =>
      row.slaDays === undefined ? "—" : String(row.slaDays),
  },
  {
    key: "safetyFlags",
    header: "Safety flags",
    render: (row: CategoryMasterEntry) =>
      row.safetyFlags.length === 0 ? "—" : row.safetyFlags.join(", "),
  },
  {
    key: "autoResolutionEligible",
    header: "Auto-resolution eligible",
    render: (row: CategoryMasterEntry) =>
      row.autoResolutionEligible ? "Yes" : "No",
  },
  {
    key: "requiredIntakeFields",
    header: "Required intake fields",
    render: (row: CategoryMasterEntry) => row.requiredIntakeFields.join(", "),
  },
  { key: "policyVersion", header: "Policy version" },
];

export function CategoryMasterTable({
  entries,
  dynamicFields,
  loading,
}: {
  entries: CategoryMasterEntry[];
  dynamicFields: DynamicFieldDefinition[];
  loading: boolean;
}) {
  const [search, setSearch] = React.useState("");
  const visible = entries.filter((entry) =>
    `${entry.category} ${entry.subcategory ?? ""} ${entry.responsibleDepartmentName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <div>
      <label
        htmlFor="category-master-search"
        style={{
          display: "block",
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "var(--color-text-secondary)",
          marginBottom: "0.25rem",
        }}
      >
        Search categories and departments
      </label>
      <input
        id="category-master-search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search category master…"
        style={{
          marginBottom: "1rem",
          padding: "0.375rem 0.5rem",
          border: "1px solid var(--color-border)",
          borderRadius: "0.375rem",
          width: "min(24rem, 100%)",
        }}
      />
      <DataTable<CategoryMasterEntry>
        columns={COLUMNS}
        data={visible}
        loading={loading}
        error={null}
        emptyMessage="No category master entries match the search."
      />
      <h4 style={{ margin: "1.25rem 0 0.5rem", fontSize: "0.875rem" }}>
        Dynamic intake field definitions (schema-driven — not hard-coded)
      </h4>
      <ul style={{ margin: 0, paddingLeft: "1.25rem", fontSize: "0.875rem" }}>
        {dynamicFields.map((field) => (
          <li key={`${field.applicableCategory}-${field.fieldName}`}>
            <strong>{field.fieldName}</strong> — {field.fieldType},{" "}
            {field.required ? "required" : "optional"}
            {field.allowedValues
              ? `, allowed: ${field.allowedValues.join(" / ")}`
              : ""}
            {field.validationNote ? ` · ${field.validationNote}` : ""} · applies
            to {field.applicableCategory}
          </li>
        ))}
      </ul>
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Field definitions come from the active policy version so future V2–V4
        schemas are rendered without frontend changes.
      </p>
    </div>
  );
}
