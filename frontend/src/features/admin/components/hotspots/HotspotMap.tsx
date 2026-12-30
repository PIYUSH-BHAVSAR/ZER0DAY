import type { Hotspot } from "../../api/contracts";

const SEVERITY_COLORS: Record<string, string> = {
  LOW: "#93C5FD",
  MEDIUM: "#FBBF24",
  HIGH: "#DC2626",
};

/**
 * Accessible SVG broad-locality cluster map. Deliberately dependency-free:
 * no Leaflet install, no tile provider, no private coordinates — synthetic
 * ward-level cells only. The table view remains the always-available fallback.
 */
export function HotspotMap({
  hotspots,
  tilesAvailable,
}: {
  hotspots: Hotspot[];
  tilesAvailable: boolean;
}) {
  const rows = 2;
  const columns = 3;
  const cellSize = 120;

  return (
    <div>
      <svg
        role="img"
        aria-label={`Broad-locality hotspot map with ${hotspots.length} synthetic cluster cells`}
        width={columns * cellSize}
        height={rows * cellSize}
        style={{
          maxWidth: "100%",
          height: "auto",
          border: "1px solid var(--color-border)",
          borderRadius: "0.5rem",
          background: "var(--color-page-bg)",
        }}
      >
        {[...Array(rows)].map((_, rowIndex) =>
          [...Array(columns)].map((__, columnIndex) => (
            <rect
              key={`cell-${rowIndex}-${columnIndex}`}
              x={columnIndex * cellSize}
              y={rowIndex * cellSize}
              width={cellSize}
              height={cellSize}
              fill="#FFFFFF"
              stroke="var(--color-border)"
            />
          )),
        )}
        {hotspots.map((hotspot) => {
          const x = hotspot.mapCell.column * cellSize + cellSize / 2;
          const y = hotspot.mapCell.row * cellSize + cellSize / 2;
          const radius = 16 + hotspot.independentIncidentCount * 8;
          const color =
            SEVERITY_COLORS[hotspot.recurrenceSeverity] ?? "#94A3B8";
          return (
            <g key={hotspot.hotspotId}>
              <circle
                cx={x}
                cy={y}
                r={radius}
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
                {hotspot.independentIncidentCount}
              </text>
              <text
                x={x}
                y={y + radius + 14}
                textAnchor="middle"
                fontSize="0.625rem"
                fill="var(--color-text-secondary)"
              >
                {hotspot.broadLocality.split(" — ")[1] ?? hotspot.broadLocality}
              </text>
            </g>
          );
        })}
      </svg>
      <p
        style={{
          margin: "0.75rem 0 0",
          fontSize: "0.75rem",
          color: "var(--color-text-secondary)",
        }}
      >
        Clusters show broad localities and independent incident counts only.
        Duplicate citizen reports never inflate incident counts, sensitive
        grievance locations are never plotted, and no private household
        coordinates are used.
      </p>
      {!tilesAvailable && (
        <p
          role="note"
          style={{
            margin: "0.75rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-warning)",
          }}
        >
          Map tile provider unavailable — the synthetic cluster view is shown
          and the accessible table below carries the full hotspot data.
        </p>
      )}
    </div>
  );
}
