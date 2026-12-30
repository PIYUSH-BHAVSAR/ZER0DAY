import { useState, useEffect, useCallback } from "react";
import type { DepartmentOverview } from "../api/contracts";
import { departmentApi } from "../api/index";

interface UseDepartmentOverviewResult {
  data: DepartmentOverview | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useDepartmentOverview(): UseDepartmentOverviewResult {
  const [data, setData] = useState<DepartmentOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    departmentApi
      .getDepartmentOverview()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const msg =
            err instanceof Error
              ? err.message
              : "Failed to load department overview";
          setError(msg);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tick]);

  return { data, loading, error, refetch };
}
