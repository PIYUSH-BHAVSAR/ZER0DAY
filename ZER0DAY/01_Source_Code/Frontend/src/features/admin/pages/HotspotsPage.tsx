import React from "react";
import type { Hotspot } from "../api/contracts";
import { useHotspots } from "../hooks/useAdminData";
import { mockMapTilesAvailable } from "../fixtures/admin.fixtures";
import { applyHotspotFilters } from "../utils/analytics";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { HotspotMap } from "../components/hotspots/HotspotMap";
import { HotspotTable } from "../components/hotspots/HotspotTable";
import { HotspotDetail } from "../components/hotspots/HotspotDetail";
import { RecurrenceTrend } from "../components/hotspots/RecurrenceTrend";

type ViewMode = "map" | "table";

export function HotspotsPage() {
  const { data, loading, error, refetch } = useHotspots();
  const [view, setView] = React.useState<ViewMode>("map");
  const [filters, setFilters] = React.useState<Record<string, string>>({});
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  const filtered = applyHotspotFilters((data ?? []) as Hotspot[], {
    category: filters.category || undefined,
    departmentName: filters.departmentName || undefined,
    broadLocality: filters.broadLocality || undefined,
    recurrenceSeverity: filters.recurrenceSeverity as
      Hotspot["recurrenceSeverity"] | undefined,
  });
  const selected = filtered.find((h) => h.hotspotId === selectedId) ?? null;

  return (
    <div>
      <PageHeader
        title="Hotspots and Recurrence"
        subtitle="Broad-locality clusters — duplicate reports never count as separate recurrences"
      />
      <DemoModeBanner />
      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && !data ? (
        <LoadingState />
      ) : (
        <>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              alignItems: "flex-end",
              marginBottom: "1rem",
              padding: "0.75rem",
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "0.5rem",
            }}
          >
            {(
              [
                [
                  "category",
                  "Category",
                  ["Water Supply", "Roads", "Electricity"],
                ],
                [
                  "departmentName",
                  "Department",
                  ["Water Supply", "Roads", "Electricity"],
                ],
                [
                  "broadLocality",
                  "Locality",
                  [
                    "North Nanded — Vazirabad Ward",
                    "North Nanded — Aurangabad Road",
                    "East Nanded — Bus Stand Area",
                  ],
                ],
                [
                  "recurrenceSeverity",
                  "Recurrence severity",
                  ["LOW", "MEDIUM", "HIGH"],
                ],
              ] as Array<[string, string, string[]]>
            ).map(([key, label, options]) => (
              <div key={key}>
                <label
                  htmlFor={`hotspot-${key}`}
                  style={{
                    display: "block",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    marginBottom: "0.25rem",
                  }}
                >
                  {label}
                </label>
                <select
                  id={`hotspot-${key}`}
                  value={filters[key] ?? ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, [key]: e.target.value }))
                  }
                  style={{
                    padding: "0.375rem 0.5rem",
                    border: "1px solid var(--color-border)",
                    borderRadius: "0.375rem",
                  }}
                >
                  <option value="">All</option>
                  {options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setFilters({})}
              style={{
                padding: "0.375rem 0.75rem",
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                background: "transparent",
                cursor: "pointer",
              }}
            >
              Clear filters
            </button>
          </div>
          <div
            role="group"
            aria-label="Hotspot view mode"
            style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}
          >
            <button
              type="button"
              aria-pressed={view === "map"}
              onClick={() => setView("map")}
              style={{
                padding: "0.375rem 0.75rem",
                fontSize: "0.875rem",
                cursor: "pointer",
                fontWeight: view === "map" ? 700 : 400,
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                background: view === "map" ? "#DBEAFE" : "transparent",
              }}
            >
              Map view
            </button>
            <button
              type="button"
              aria-pressed={view === "table"}
              onClick={() => setView("table")}
              style={{
                padding: "0.375rem 0.75rem",
                fontSize: "0.875rem",
                cursor: "pointer",
                fontWeight: view === "table" ? 700 : 400,
                border: "1px solid var(--color-border)",
                borderRadius: "0.375rem",
                background: view === "table" ? "#DBEAFE" : "transparent",
              }}
            >
              Table view (accessible fallback)
            </button>
          </div>
          <SectionCard
            title={
              view === "map"
                ? "Broad-locality hotspot map (synthetic clusters)"
                : "Hotspot table"
            }
          >
            {view === "map" ? (
              <HotspotMap
                hotspots={filtered}
                tilesAvailable={mockMapTilesAvailable}
              />
            ) : (
              <HotspotTable
                hotspots={filtered}
                loading={loading}
                onSelect={setSelectedId}
              />
            )}
          </SectionCard>
          <SectionCard title="Hotspot table (map data alternative)">
            <HotspotTable
              hotspots={filtered}
              loading={loading}
              onSelect={setSelectedId}
            />
          </SectionCard>
          {selected && (
            <>
              <SectionCard title={`Hotspot detail ${selected.hotspotId}`}>
                <HotspotDetail hotspot={selected} />
              </SectionCard>
              <SectionCard title="Recurrence trend">
                <RecurrenceTrend hotspot={selected} />
              </SectionCard>
            </>
          )}
        </>
      )}
    </div>
  );
}
