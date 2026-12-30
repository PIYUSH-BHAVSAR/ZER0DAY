import { useCallback, useEffect, useState } from "react";
import type {
  PublicChannelAvailability,
  PublicDepartmentPerformance,
  PublicHotspot,
  PublicIssue,
  PublicIssueFilters,
  PublicStats,
  PublicTrendPoint,
} from "../api/contracts";
import { publicApi } from "../api/index";
import type { PaginatedResponse } from "../api/contracts";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function useAsync<T>(load: () => Promise<T>, fallback: string): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    load()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : fallback);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick, refetch, load]);

  return { data, loading, error, refetch };
}

export function usePublicStats(): AsyncState<PublicStats> {
  return useAsync(publicApi.getPublicStats, "Failed to load public statistics");
}

export function usePublicDepartmentPerformance(): AsyncState<
  PublicDepartmentPerformance[]
> {
  return useAsync(
    publicApi.getPublicDepartmentPerformance,
    "Failed to load department performance",
  );
}

export function usePublicTrends(): AsyncState<PublicTrendPoint[]> {
  return useAsync(publicApi.getPublicTrends, "Failed to load trends");
}

export function usePublicHotspots(): AsyncState<PublicHotspot[]> {
  return useAsync(publicApi.getPublicHotspots, "Failed to load hotspots");
}

export function usePublicChannels(): AsyncState<PublicChannelAvailability[]> {
  return useAsync(publicApi.getPublicChannels, "Failed to load channel info");
}

export function usePublicIssues(
  filters: PublicIssueFilters,
): AsyncState<PaginatedResponse<PublicIssue>> & { refetch: () => void } {
  const load = useCallback(
    () => publicApi.getPublicIssues(filters),
    [JSON.stringify(filters)],
  );
  return useAsync(load, "Failed to load public issues");
}
