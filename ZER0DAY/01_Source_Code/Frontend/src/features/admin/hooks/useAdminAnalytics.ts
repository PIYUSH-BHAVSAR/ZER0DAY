import { useState, useEffect, useCallback } from "react";
import type { AdminAnalytics } from "../api/contracts";
import { adminApi } from "../api/index";

interface UseAdminAnalyticsResult {
  data: AdminAnalytics | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAdminAnalytics(): UseAdminAnalyticsResult {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    adminApi
      .getAdminAnalytics()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load admin analytics",
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tick]);

  return { data, loading, error, refetch };
}
