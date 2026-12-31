import type { PublicTrendPoint } from "../../api/contracts";

export function ResolutionTrends({ points }: { points: PublicTrendPoint[] }) {
  const max = Math.max(
    1,
    ...points.map((p) => Math.max(p.registered, p.resolved, p.closed)),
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
            <p style={{ margin: 0, fontSize: "0.875rem", fontWeight: 600 }}>
              {p.period}
            </p>
            <p
              style={{
                margin: "0.125rem 0 0.25rem",
                fontSize: "0.75rem",
                color: "var(--color-text-secondary)",
              }}
            >
              Registered: {p.registered} · Resolved: {p.resolved} · Closed:{" "}
              {p.closed}
            </p>
            <div
              role="img"
              aria-label={`${p.period}: ${p.registered} registered, ${p.resolved} resolved, ${p.closed} closed`}
              style={{
                display: "flex",
                height: "0.75rem",
                borderRadius: "0.5rem",
                overflow: "hidden",
                border: "1px solid var(--color-border)",
              }}
            >
              <div
                style={{
                  width: `${(p.registered / max) * 100}%`,
                  background: "var(--color-info)",
                  height: "100%",
                }}
                title="Registered"
              />
              <div
                style={{
                  width: `${(p.resolved / max) * 100}%`,
                  background: "var(--color-success)",
                  height: "100%",
                }}
                title="Resolved"
              />
              <div
                style={{
                  width: `${(p.closed / max) * 100}%`,
                  background: "var(--color-text-secondary)",
                  height: "100%",
                }}
                title="Closed"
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
        Blue: registered · Green: resolved · Grey: closed. Units are grievance
        counts. Synthetic demonstration data.
      </p>
    </div>
  );
}
