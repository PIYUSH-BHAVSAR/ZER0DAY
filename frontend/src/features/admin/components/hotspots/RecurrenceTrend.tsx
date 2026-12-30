import type { Hotspot } from "../../api/contracts";
import { formatISTDate } from "../../../../shared/utils/format";

export function RecurrenceTrend({ hotspot }: { hotspot: Hotspot }) {
  const incidents = hotspot.historicalIncidents;
  const max = Math.max(1, ...incidents.map((i) => i.daysSincePrevious ?? 0));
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
        {incidents.map((incident) => (
          <li key={incident.incidentRef}>
            <p style={{ margin: 0, fontSize: "0.875rem" }}>
              {formatISTDate(incident.occurredAt)} — {incident.incidentRef}
              {incident.daysSincePrevious !== undefined
                ? ` · ${incident.daysSincePrevious} days after the previous incident`
                : " · first recorded incident"}
            </p>
            <div
              role="img"
              aria-label={`${incident.incidentRef} recurrence interval`}
              style={{
                marginTop: "0.25rem",
                height: "0.5rem",
                background: "var(--color-page-bg)",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${((incident.daysSincePrevious ?? 0) / max) * 100}%`,
                  height: "100%",
                  background: "var(--color-warning)",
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
        Recurrence intervals are computed by the backend from independent
        incidents only; duplicate reports are excluded.
      </p>
    </div>
  );
}
