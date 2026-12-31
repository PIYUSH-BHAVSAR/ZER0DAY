import { useCallback, useEffect, useState } from "react";
import type {
  DepartmentDirectoryItem,
  HumanReviewItem,
  WorkOrderDetail,
} from "../api/contracts";
import { departmentApi } from "../api/index";

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

function useAsync<T>(
  load: () => Promise<T>,
  fallback: string,
  deps: unknown[],
): AsyncState<T> {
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
  }, [tick, ...deps]);

  return { data, loading, error, refetch };
}

export function useWorkOrderDetail(
  id: string | undefined,
): AsyncState<WorkOrderDetail> {
  return useAsync<WorkOrderDetail>(
    () => departmentApi.getWorkOrderDetail(id ?? ""),
    "Failed to load work order detail",
    [id],
  );
}

export function useDepartmentDirectory(): AsyncState<
  DepartmentDirectoryItem[]
> {
  return useAsync<DepartmentDirectoryItem[]>(
    departmentApi.getDepartments,
    "Failed to load departments",
    [],
  );
}

export function useHumanReviewQueue(): AsyncState<HumanReviewItem[]> {
  return useAsync<HumanReviewItem[]>(
    departmentApi.getHumanReviewQueue,
    "Failed to load review queue",
    [],
  );
}
