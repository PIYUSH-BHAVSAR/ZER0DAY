import type { StatusTrendPoint } from "../../api/contracts";

export function StatusTrend({ points }: { points: StatusTrendPoint[] }) {
  const max = Math.max(
    1,
    ...points.map((p) => Math.max(p.registered, p.closed)),
  );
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
        {points.map((p) => (
          <li key={p.period}>
            <p style={{ margin: 0, fontSize: "0.875rem" }}>
              {p.period} — registered {p.registered}, closed {p.closed}
            </p>
            <div
              role="img"
              aria-label={`${p.period}: ${p.registered} registered and ${p.closed} closed grievances`}
              style={{
                marginTop: "0.25rem",
                height: "0.75rem",
                background: "var(--color-page-bg)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                overflow: "hidden",
                position: "relative",
              }}
            >
              <div
                style={{
                  width: `${(p.registered / max) * 100}%`,
                  height: "100%",
                  background: "var(--color-info)",
                  float: "left",
                }}
              />
              <div
                style={{
                  width: `${(p.closed / max) * 100}%`,
                  height: "100%",
                  background: "var(--color-success)",
                  float: "left",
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
        Blue segments are registrations; green segments are citizen-confirmed
        closures in the same period.
      </p>
    </div>
  );
}
