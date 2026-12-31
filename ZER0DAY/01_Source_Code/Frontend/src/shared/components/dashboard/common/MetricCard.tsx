interface MetricCardProps {
  label: string;
  value: string | number | undefined | null;
  unit?: string;
  loading?: boolean;
  description?: string;
}

export function MetricCard({
  label,
  value,
  unit,
  loading,
  description,
}: MetricCardProps) {
  const displayValue =
    value === undefined || value === null ? "\u2014" : String(value);

  return (
    <div
      className="nc-metric"
      aria-label={`${label}: ${displayValue}${unit ? " " + unit : ""}`}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
        padding: "1.25rem",
        minWidth: "10rem",
      }}
    >
      <p
        style={{
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "var(--color-text-secondary)",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "0.5rem",
        }}
      >
        {label}
      </p>
      {loading ? (
        <div
          style={{
            height: "2rem",
            background: "var(--color-border)",
            borderRadius: "0.25rem",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        />
      ) : (
        <p
          style={{
            fontSize: "1.75rem",
            fontWeight: 700,
            color: "var(--color-text-primary)",
          }}
        >
          {displayValue}
          {unit && (
            <span
              style={{
                fontSize: "0.875rem",
                fontWeight: 400,
                marginLeft: "0.25rem",
                color: "var(--color-text-secondary)",
              }}
            >
              {unit}
            </span>
          )}
        </p>
      )}
      {description && (
        <p
          style={{
            marginTop: "0.25rem",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          {description}
        </p>
      )}
    </div>
  );
}
