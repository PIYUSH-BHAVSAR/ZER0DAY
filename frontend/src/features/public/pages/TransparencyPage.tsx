import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import {
  usePublicStats,
  usePublicDepartmentPerformance,
  usePublicTrends,
  usePublicHotspots,
} from "../hooks/usePublicData";
import { PublicMetrics } from "../components/transparency/PublicMetrics";
import { DepartmentPerformance } from "../components/transparency/DepartmentPerformance";
import { ResolutionTrends } from "../components/transparency/ResolutionTrends";
import { PublicHotspotMap } from "../components/transparency/PublicHotspotMap";
import { EmptyState } from "../../../shared/components/dashboard/common/EmptyState";

export function TransparencyPage() {
  const stats = usePublicStats();
  const deptPerf = usePublicDepartmentPerformance();
  const trends = usePublicTrends();
  const hotspots = usePublicHotspots();

  return (
    <div
      style={{ maxWidth: "72rem", margin: "0 auto", padding: "2rem 1.5rem" }}
    >
      <h1
        style={{
          fontSize: "1.75rem",
          fontWeight: 800,
          color: "var(--color-text-primary)",
          marginBottom: "0.5rem",
        }}
      >
        Public Transparency Dashboard
      </h1>
      <p style={{ color: "var(--color-text-secondary)", marginBottom: "1rem" }}>
        Anonymised, aggregate civic issue data for public accountability. No
        private citizen information is included.
      </p>
      <DemoModeBanner />

      <SectionCard title="Aggregate statistics">
        {stats.error ? (
          <ErrorState message={stats.error} onRetry={stats.refetch} />
        ) : (
          <PublicMetrics stats={stats.data} loading={stats.loading} />
        )}
      </SectionCard>

      <SectionCard title="Department performance">
        {deptPerf.loading ? (
          <LoadingState />
        ) : deptPerf.error ? (
          <ErrorState message={deptPerf.error} onRetry={deptPerf.refetch} />
        ) : deptPerf.data && deptPerf.data.length > 0 ? (
          <DepartmentPerformance rows={deptPerf.data} />
        ) : (
          <EmptyState message="No department data available." />
        )}
      </SectionCard>

      <SectionCard title="Registration and resolution trends">
        {trends.loading ? (
          <LoadingState />
        ) : trends.error ? (
          <ErrorState message={trends.error} onRetry={trends.refetch} />
        ) : trends.data && trends.data.length > 0 ? (
          <ResolutionTrends points={trends.data} />
        ) : (
          <EmptyState message="No trend data available." />
        )}
      </SectionCard>

      <SectionCard title="Broad-area issue clusters (schematic)">
        {hotspots.loading ? (
          <LoadingState />
        ) : hotspots.error ? (
          <ErrorState message={hotspots.error} onRetry={hotspots.refetch} />
        ) : hotspots.data && hotspots.data.length > 0 ? (
          <PublicHotspotMap hotspots={hotspots.data} />
        ) : (
          <EmptyState message="No hotspot data available." />
        )}
      </SectionCard>
    </div>
  );
}
