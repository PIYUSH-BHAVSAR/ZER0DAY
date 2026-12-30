import type { PublicHotspot } from "../../api/contracts";

const SEVERITY_COLORS: Record<string, string> = {
  LOW: "#93C5FD",
  MEDIUM: "#FBBF24",
  HIGH: "#DC2626",
};

export function PublicHotspotMap({ hotspots }: { hotspots: PublicHotspot[] }) {
  const rows = 2;
  const cols = 2;
  const cell = 120;

  return (
    <div>
      <p
        style={{
          margin: "0 0 0.75rem",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Schematic broad-area visualization — not a geographic map. No exact
        coordinates are shown. Sensitive or identity-hiding locations are
        excluded. Duplicate complaints within one incident are never counted
        separately.
      </p>
      <svg
        role="img"
        aria-label={`Broad-area public hotspot map with ${hotspots.length} cluster cells`}
        width={cols * cell}
        height={rows * cell}
        style={{
          maxWidth: "100%",
          height: "auto",
          border: "1px solid var(--color-border)",
          borderRadius: "0.5rem",
          background: "var(--color-page-bg)",
        }}
      >
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell}
              height={cell}
              fill="#FFFFFF"
              stroke="var(--color-border)"
            />
          )),
        )}
        {hotspots.map((h) => {
          const x = h.schematicCell.column * cell + cell / 2;
          const y = h.schematicCell.row * cell + cell / 2;
          const r = 16 + h.independentIncidentCount * 8;
          const color = SEVERITY_COLORS[h.recurrenceLevel] ?? "#94A3B8";
          return (
            <g key={h.id}>
              <circle
                cx={x}
                cy={y}
                r={r}
                fill={color}
                fillOpacity={0.35}
                stroke={color}
              />
              <text
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize="0.75rem"
                fill="var(--color-text-primary)"
              >
                {h.independentIncidentCount}
              </text>
              <text
                x={x}
                y={y + r + 14}
                textAnchor="middle"
                fontSize="0.625rem"
                fill="var(--color-text-secondary)"
              >
                {h.broadLocality.split(" ")[0]}
              </text>
            </g>
          );
        })}
      </svg>
      <ul
        style={{
          margin: "1rem 0 0",
          paddingLeft: "1.25rem",
          fontSize: "0.875rem",
        }}
      >
        {hotspots.map((h) => (
          <li key={h.id}>
            <strong>{h.broadLocality}</strong> — {h.category} ·{" "}
            {h.independentIncidentCount} independent incident(s) · Recurrence:{" "}
            {h.recurrenceLevel}
          </li>
        ))}
      </ul>
    </div>
  );
}
