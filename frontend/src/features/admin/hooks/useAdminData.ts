import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AdminAnalytics,
  AdminAnalyticsFilters,
  AdminReviewItem,
  CategoryMasterEntry,
  DynamicFieldDefinition,
  EscalationRecord,
  Hotspot,
  PolicyHistoryEntry,
  PolicyVersion,
  SLAConfiguration,
} from "../api/contracts";
import { adminApi } from "../api/index";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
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
          setError(errorMessage(err, fallback));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tick, refetch, load]);

  return { data, loading, error, refetch };
}

export function useAdminAnalytics(
  filters: AdminAnalyticsFilters,
): AsyncState<AdminAnalytics> {
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const load = useCallback(
    () => adminApi.getAdminAnalytics(filtersRef.current),
    [],
  );
  return useAsync<AdminAnalytics>(load, "Failed to load admin analytics");
}

export function useAdminReviews(): AsyncState<AdminReviewItem[]> {
  return useAsync<AdminReviewItem[]>(
    adminApi.getAdminReviews,
    "Failed to load review queue",
  );
}

export function useActivePolicy(): AsyncState<PolicyVersion> {
  return useAsync<PolicyVersion>(
    adminApi.getActivePolicy,
    "Failed to load active policy",
  );
}

export function useCategoryMaster(): AsyncState<CategoryMasterEntry[]> {
  return useAsync<CategoryMasterEntry[]>(
    adminApi.getCategoryMaster,
    "Failed to load category master",
  );
}

export function useDynamicFieldDefinitions(): AsyncState<
  DynamicFieldDefinition[]
> {
  return useAsync<DynamicFieldDefinition[]>(
    adminApi.getDynamicFieldDefinitions,
    "Failed to load dynamic field definitions",
  );
}

export function usePolicyHistory(): AsyncState<PolicyHistoryEntry[]> {
  return useAsync<PolicyHistoryEntry[]>(
    adminApi.getPolicyHistory,
    "Failed to load policy history",
  );
}

export function useSLAConfigurations(): AsyncState<SLAConfiguration[]> {
  return useAsync<SLAConfiguration[]>(
    adminApi.getSLAConfiguration,
    "Failed to load SLA configuration",
  );
}

export function useEscalations(): AsyncState<EscalationRecord[]> {
  return useAsync<EscalationRecord[]>(
    adminApi.getEscalations,
    "Failed to load escalations",
  );
}

export function useHotspots(): AsyncState<Hotspot[]> {
  return useAsync<Hotspot[]>(adminApi.getHotspots, "Failed to load hotspots");
}
