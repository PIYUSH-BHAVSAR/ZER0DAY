import { useState, useEffect, useCallback } from "react";
import type { PublicIssue, PublicIssueFilters } from "../api/contracts";
import type { PaginatedResponse } from "../../department/api/contracts";
import { publicApi } from "../api/index";

interface UsePublicIssuesResult {
  data: PaginatedResponse<PublicIssue> | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function usePublicIssues(
  filters?: PublicIssueFilters,
): UsePublicIssuesResult {
  const [data, setData] = useState<PaginatedResponse<PublicIssue> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    publicApi
      .getPublicIssues(filters)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load public issues",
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
