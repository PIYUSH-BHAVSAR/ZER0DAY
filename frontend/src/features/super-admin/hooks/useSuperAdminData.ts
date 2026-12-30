import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AgentExecution,
  AuditEvent,
  AuditFilters,
  CommunicationServiceUsage,
  CostRecord,
  DemoClockHistoryEntry,
  DemoClockState,
  JobExecution,
  NotificationDelivery,
  ObservabilityIntegration,
  SafeConfiguration,
  SchedulerStatus,
  SecurityEvent,
  SuperAdminDateFilter,
  SystemOverviewMetrics,
  TokenUsageRecord,
  ToolExecution,
} from "../api/contracts";
import { superAdminApi } from "../api/index";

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

export function useSystemOverview(
  filter: SuperAdminDateFilter,
): AsyncState<SystemOverviewMetrics> {
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const load = useCallback(
    () => superAdminApi.getSystemOverviewMetrics(filterRef.current),
    [],
  );
  return useAsync(load, "Failed to load system overview metrics");
}

export function useAgentExecutions(filters?: {
  agentName?: string;
}): AsyncState<AgentExecution[]> {
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const load = useCallback(
    () => superAdminApi.getAgentExecutions(filtersRef.current),
    [],
  );
  return useAsync(load, "Failed to load agent executions");
}

export function useTokenUsage(
  filter: SuperAdminDateFilter,
): AsyncState<TokenUsageRecord[]> {
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const load = useCallback(
    () => superAdminApi.getTokenUsage(filterRef.current),
    [],
  );
  return useAsync(load, "Failed to load token usage");
}

export function useCostBreakdown(
  filter: SuperAdminDateFilter,
): AsyncState<CostRecord[]> {
  const filterRef = useRef(filter);
  filterRef.current = filter;
  const load = useCallback(
    () => superAdminApi.getCostBreakdown(filterRef.current),
    [],
  );
  return useAsync(load, "Failed to load cost breakdown");
}

export function useCommunicationUsage(): AsyncState<
  CommunicationServiceUsage[]
> {
  return useAsync(
    superAdminApi.getCommunicationUsage,
    "Failed to load communication usage",
  );
}

export function useSchedulerStatus(): AsyncState<SchedulerStatus> {
  return useAsync(
    superAdminApi.getSchedulerStatus,
    "Failed to load scheduler status",
  );
}

export function useJobExecutions(): AsyncState<JobExecution[]> {
  return useAsync(
    superAdminApi.getJobExecutions,
    "Failed to load job executions",
  );
}

export function useToolExecutions(): AsyncState<ToolExecution[]> {
  return useAsync(
    superAdminApi.getToolExecutions,
    "Failed to load tool executions",
  );
}

export function useNotificationDeliveries(): AsyncState<
  NotificationDelivery[]
> {
  return useAsync(
    superAdminApi.getNotificationDeliveries,
    "Failed to load notification deliveries",
  );
}

export function useAuditEvents(
  filters: AuditFilters,
): AsyncState<AuditEvent[]> {
  const filtersRef = useRef(filters);
  filtersRef.current = filters;
  const load = useCallback(
    () => superAdminApi.getAuditEvents(filtersRef.current),
    [],
  );
  return useAsync(load, "Failed to load audit events");
}

export function useSecurityEvents(): AsyncState<SecurityEvent[]> {
  return useAsync(
    superAdminApi.getSecurityEvents,
    "Failed to load security events",
  );
}

export function useSafeConfiguration(): AsyncState<SafeConfiguration> {
  return useAsync(
    superAdminApi.getSafeConfiguration,
    "Failed to load configuration",
  );
}

export function useObservabilityIntegration(): AsyncState<ObservabilityIntegration> {
  return useAsync(
    superAdminApi.getObservabilityIntegration,
    "Failed to load observability integration",
  );
}

export function useDemoClockState(): AsyncState<DemoClockState> {
  return useAsync(
    superAdminApi.getDemoClockState,
    "Failed to load demo clock state",
  );
}

export function useDemoClockHistory(): AsyncState<DemoClockHistoryEntry[]> {
  return useAsync(
    superAdminApi.getDemoClockHistory,
    "Failed to load demo clock history",
  );
}
