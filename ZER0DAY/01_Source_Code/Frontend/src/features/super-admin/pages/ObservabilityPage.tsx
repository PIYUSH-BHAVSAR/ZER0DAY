import React from "react";
import { superAdminApi } from "../api/index";
import type { AgentTrace } from "../api/contracts";
import {
  useAgentExecutions,
  useCommunicationUsage,
  useCostBreakdown,
  useTokenUsage,
} from "../hooks/useSuperAdminData";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { AgentMetricsPanel } from "../components/observability/AgentMetricsPanel";
import { AgentExecutionTable } from "../components/observability/AgentExecutionTable";
import { AgentTraceDetail } from "../components/observability/AgentTraceDetail";
import { TokenUsageChart } from "../components/observability/TokenUsageChart";
import { CostBreakdown } from "../components/observability/CostBreakdown";
import { CommunicationUsage } from "../components/observability/CommunicationUsage";
import { useSystemHealth } from "../hooks/useSystemHealth";

export function ObservabilityPage() {
  const health = useSystemHealth();
  const executions = useAgentExecutions();
  const tokens = useTokenUsage({});
  const costs = useCostBreakdown({});
  const communication = useCommunicationUsage();
  const [selectedTrace, setSelectedTrace] = React.useState<AgentTrace | null>(
    null,
  );
  const [traceLoading, setTraceLoading] = React.useState(false);

  async function loadTrace(traceId: string | undefined) {
    if (!traceId) return;
    setTraceLoading(true);
    try {
      const trace = await superAdminApi.getAgentTrace(traceId);
      setSelectedTrace(trace ?? null);
    } catch {
      setSelectedTrace(null);
    } finally {
      setTraceLoading(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="AI Agent Observability"
        subtitle="Agent metrics, execution traces, token usage and costs — all data from the backend"
      />
      <DemoModeBanner />
      <SectionCard title="Three-agent metrics">
        {health.loading ? (
          <LoadingState />
        ) : health.error ? (
          <ErrorState message={health.error} onRetry={health.refetch} />
        ) : (
          <AgentMetricsPanel agents={health.data?.agents ?? []} />
        )}
      </SectionCard>
      <SectionCard title="Agent execution traces">
        <AgentExecutionTable
          executions={executions.data ?? []}
          loading={executions.loading}
          onSelect={(traceId) => void loadTrace(traceId)}
        />
      </SectionCard>
      {(selectedTrace || traceLoading) && (
        <SectionCard title="Trace detail">
          {traceLoading ? (
            <LoadingState />
          ) : (
            <AgentTraceDetail trace={selectedTrace} />
          )}
        </SectionCard>
      )}
      <SectionCard title="Token usage">
        {tokens.loading ? (
          <LoadingState />
        ) : tokens.error ? (
          <ErrorState message={tokens.error} onRetry={tokens.refetch} />
        ) : (
          <TokenUsageChart records={tokens.data ?? []} />
        )}
      </SectionCard>
      <SectionCard title="API cost breakdown">
        {costs.loading ? (
          <LoadingState />
        ) : costs.error ? (
          <ErrorState message={costs.error} onRetry={costs.refetch} />
        ) : (
          <CostBreakdown records={costs.data ?? []} />
        )}
      </SectionCard>
      <SectionCard title="Communication service usage">
        {communication.loading ? (
          <LoadingState />
        ) : communication.error ? (
          <ErrorState
            message={communication.error}
            onRetry={communication.refetch}
          />
        ) : (
          <CommunicationUsage usage={communication.data ?? []} />
        )}
      </SectionCard>
    </div>
  );
}
