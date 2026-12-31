import type { CategoryDistribution as CategoryDistributionData } from "../../api/contracts";

export function CategoryDistribution({
  data,
}: {
  data: CategoryDistributionData[];
}) {
  const max = Math.max(1, ...data.map((d) => d.grievanceCount));
  return (
    <div>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "grid",
          gap: "0.75rem",
        }}
      >
        {data.map((d) => (
          <li key={d.category}>
            <p
              style={{
                margin: 0,
                fontSize: "0.875rem",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>{d.category}</span>
              <span>
                {d.grievanceCount} grievances · {d.incidentCount} incidents
              </span>
            </p>
            <div
              role="img"
              aria-label={`${d.category}: ${d.grievanceCount} grievances across ${d.incidentCount} incidents`}
              style={{
                marginTop: "0.25rem",
                height: "0.75rem",
                background: "var(--color-page-bg)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${(d.grievanceCount / max) * 100}%`,
                  height: "100%",
                  background: "var(--color-primary)",
                }}
              />
            </div>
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
        Grievance bars show complaint counts; incident counts are listed
        separately and never conflated with complaints.
      </p>
    </div>
  );
}
