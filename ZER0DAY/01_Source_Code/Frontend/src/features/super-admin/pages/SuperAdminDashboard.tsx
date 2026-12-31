import { Link } from "react-router-dom";
import { useSystemHealth } from "../hooks/useSystemHealth";
import { useSystemOverview } from "../hooks/useSuperAdminData";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { MetricCard } from "../../../shared/components/dashboard/common/MetricCard";
import { SectionCard } from "../../../shared/components/dashboard/common/SectionCard";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import { ServiceHealthCard } from "../components/health/ServiceHealthCard";
import type { AgentMetrics } from "../api/contracts";

function AgentCard({ agent }: { agent: AgentMetrics }) {
  const successRate =
    agent.invocations > 0
      ? Math.round((agent.successful / agent.invocations) * 100)
      : 0;
  return (
    <div
      style={{
        background: "#FFFFFF",
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
        padding: "1rem",
      }}
    >
      <p
        style={{
          fontWeight: 600,
          fontSize: "0.9375rem",
          marginBottom: "0.5rem",
        }}
      >
        {agent.agentName}
      </p>
      {agent.purpose && (
        <p
          style={{
            margin: "0 0 0.5rem",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          {agent.purpose}
        </p>
      )}
      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0.25rem",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
          margin: 0,
        }}
      >
        <dt>Invocations:</dt>
        <dd style={{ margin: 0, fontWeight: 600 }}>{agent.invocations}</dd>
        <dt>Successful:</dt>
        <dd style={{ margin: 0, fontWeight: 600, color: "#16A34A" }}>
          {agent.successful}
        </dd>
        <dt>Failed:</dt>
        <dd style={{ margin: 0, fontWeight: 600, color: "#DC2626" }}>
          {agent.failed}
        </dd>
        <dt>Success rate:</dt>
        <dd style={{ margin: 0, fontWeight: 600 }}>{successRate}%</dd>
        {agent.avgLatencyMs !== undefined && (
          <>
            <dt>Avg latency:</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>
              {agent.avgLatencyMs} ms
            </dd>
          </>
        )}
        {agent.inputTokens !== undefined && (
          <>
            <dt>Input tokens:</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>
              {agent.inputTokens.toLocaleString()}
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

export function SuperAdminDashboard() {
  const { data, loading, error, refetch } = useSystemHealth();
  const overview = useSystemOverview({});

  return (
    <div>
      <PageHeader
        title="System Health"
        subtitle="Super Admin — infrastructure, agent monitoring and system overview"
      />
      <DemoModeBanner />

      {error && <ErrorState message={error} onRetry={refetch} />}

      <SectionCard title="System overview metrics">
        {overview.loading && !overview.data ? (
          <LoadingState />
        ) : overview.error ? (
          <ErrorState message={overview.error} onRetry={overview.refetch} />
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(10rem, 1fr))",
              gap: "1rem",
            }}
          >
            <MetricCard
              label="Total invocations"
              value={overview.data?.totalInvocations}
              loading={overview.loading}
            />
            <MetricCard
              label="Successful"
              value={overview.data?.successfulInvocations}
              loading={overview.loading}
            />
            <MetricCard
              label="Failed"
              value={overview.data?.failedInvocations}
              loading={overview.loading}
            />
            <MetricCard
              label="Human reviews"
              value={overview.data?.humanReviewReferrals}
              loading={overview.loading}
            />
            <MetricCard
              label="Avg latency (ms)"
              value={overview.data?.avgAgentLatencyMs}
              loading={overview.loading}
            />
            <MetricCard
              label="Input tokens"
              value={overview.data?.totalInputTokens?.toLocaleString()}
              loading={overview.loading}
            />
            <MetricCard
              label="Output tokens"
              value={overview.data?.totalOutputTokens?.toLocaleString()}
              loading={overview.loading}
            />
            <MetricCard
              label="Reported API cost"
              value={overview.data?.reportedApiCost ?? undefined}
              unit={overview.data?.reportedApiCostCurrency}
              loading={overview.loading}
              description="Unknown if no provider configured"
            />
            <MetricCard
              label="Pending jobs"
              value={overview.data?.pendingJobs}
              loading={overview.loading}
            />
            <MetricCard
              label="Failed jobs"
              value={overview.data?.failedJobs}
              loading={overview.loading}
            />
            <MetricCard
              label="Notification failures"
              value={overview.data?.notificationFailures}
              loading={overview.loading}
            />
          </div>
        )}
      </SectionCard>

      {loading && <LoadingState />}

      {data && (
        <>
          <SectionCard title="Infrastructure components">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
                gap: "1rem",
              }}
            >
              {data.components.map((comp) => (
                <ServiceHealthCard key={comp.name} component={comp} />
              ))}
            </div>
          </SectionCard>

          <SectionCard title="AI agent metrics">
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(16rem, 1fr))",
                gap: "1rem",
                marginBottom: "0.75rem",
              }}
            >
              {data.agents.map((agent) => (
                <AgentCard key={agent.agentName} agent={agent} />
              ))}
            </div>
            <Link
              to="/super-admin/observability"
              style={{ fontSize: "0.875rem", color: "var(--color-primary)" }}
            >
              View execution traces and token usage →
            </Link>
          </SectionCard>
        </>
      )}

      <SectionCard title="Quick links">
        <ul
          style={{
            margin: 0,
            padding: 0,
            listStyle: "none",
            display: "flex",
            gap: "1rem",
            flexWrap: "wrap",
            fontSize: "0.875rem",
          }}
        >
          {[
            ["/super-admin/observability", "AI Observability"],
            ["/super-admin/jobs", "Scheduler and Jobs"],
            ["/super-admin/audit-logs", "Audit Logs and Security"],
            ["/super-admin/demo", "Demo Clock"],
          ].map(([path, label]) => (
            <li key={path}>
              <Link to={path} style={{ color: "var(--color-primary)" }}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
