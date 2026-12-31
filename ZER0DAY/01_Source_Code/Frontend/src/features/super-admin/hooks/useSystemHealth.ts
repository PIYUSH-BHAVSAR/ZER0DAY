import { useState, useEffect, useCallback } from "react";
import type { SystemHealth } from "../api/contracts";
import { superAdminApi } from "../api/index";

interface UseSystemHealthResult {
  data: SystemHealth | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useSystemHealth(): UseSystemHealthResult {
  const [data, setData] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    superAdminApi
      .getSystemHealth()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load system health",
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
