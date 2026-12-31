export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterField {
  key: string;
  label: string;
  type: "search" | "select" | "dateRange";
  options?: FilterOption[];
}

interface FilterBarProps {
  config: FilterField[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onClear: () => void;
}

export function FilterBar({
  config,
  values,
  onChange,
  onClear,
}: FilterBarProps) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "0.75rem",
        alignItems: "flex-end",
        padding: "0.75rem",
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
        marginBottom: "1rem",
      }}
    >
      {config.map((field) => (
        <div
          key={field.key}
          style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}
        >
          <label
            htmlFor={`filter-${field.key}`}
            style={{
              fontSize: "0.75rem",
              fontWeight: 600,
              color: "var(--color-text-secondary)",
            }}
          >
            {field.label}
          </label>
          {field.type === "select" ? (
            <select
              id={`filter-${field.key}`}
              value={values[field.key] ?? ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              style={{
                padding: "0.375rem 0.5rem",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                fontSize: "0.875rem",
                background: "var(--color-surface)",
                color: "var(--color-text-primary)",
              }}
            >
              <option value="">All</option>
              {field.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`filter-${field.key}`}
              type={field.type === "dateRange" ? "date" : "search"}
              value={values[field.key] ?? ""}
              onChange={(e) => onChange(field.key, e.target.value)}
              placeholder={
                field.type === "search" ? `Search ${field.label}…` : undefined
              }
              style={{
                padding: "0.375rem 0.5rem",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                fontSize: "0.875rem",
                background: "var(--color-surface)",
                color: "var(--color-text-primary)",
              }}
            />
          )}
        </div>
      ))}
      <button
        onClick={onClear}
        style={{
          padding: "0.375rem 0.75rem",
          background: "transparent",
          border: "1px solid var(--color-border)",
          borderRadius: "0.375rem",
          fontSize: "0.875rem",
          cursor: "pointer",
          color: "var(--color-text-secondary)",
          alignSelf: "flex-end",
        }}
      >
        Clear filters
      </button>
    </div>
  );
}
