import { useCallback, useEffect, useState } from "react";
import type { EvidenceWorkspaceData } from "../api/contracts";
import { departmentApi } from "../api/index";

interface UseWorkOrderEvidenceResult {
  data: EvidenceWorkspaceData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useWorkOrderEvidence(
  workOrderId: string | undefined,
): UseWorkOrderEvidenceResult {
  const [data, setData] = useState<EvidenceWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const refetch = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    departmentApi
      .getEvidenceWorkspace(workOrderId ?? "")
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
              : "Failed to load evidence workspace",
          );
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [workOrderId, tick]);

  return { data, loading, error, refetch };
}
