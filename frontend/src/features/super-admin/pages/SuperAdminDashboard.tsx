import { useSystemHealth } from "../hooks/useSystemHealth";
import { DemoModeBanner } from "../../../shared/components/dashboard/common/DemoModeBanner";
import { PageHeader } from "../../../shared/components/dashboard/common/PageHeader";
import { ErrorState } from "../../../shared/components/dashboard/common/ErrorState";
import { LoadingState } from "../../../shared/components/dashboard/common/LoadingState";
import type {
  ComponentHealth,
  AgentMetrics,
  ComponentStatus,
} from "../api/contracts";

const STATUS_STYLES: Record<ComponentStatus, { bg: string; color: string }> = {
  HEALTHY: { bg: "#DCFCE7", color: "#166534" },
  DEGRADED: { bg: "#FEF3C7", color: "#92400E" },
  UNAVAILABLE: { bg: "#FEE2E2", color: "#991B1B" },
  UNKNOWN: { bg: "#F1F5F9", color: "#475569" },
  MOCK: { bg: "#EDE9FE", color: "#5B21B6" },
};

function ComponentCard({ component }: { component: ComponentHealth }) {
  const style = STATUS_STYLES[component.status];
  return (
    <div
      style={{
        background: "#FFFFFF",
        border: "1px solid var(--color-border)",
        borderRadius: "0.5rem",
        padding: "1rem",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "0.5rem",
        }}
      >
        <span
          style={{
            fontWeight: 600,
            fontSize: "0.9375rem",
            color: "var(--color-text-primary)",
          }}
        >
          {component.name}
        </span>
        <span
          style={{
            fontSize: "0.7rem",
            fontWeight: 700,
            padding: "0.2rem 0.5rem",
            borderRadius: "9999px",
            background: style.bg,
            color: style.color,
            whiteSpace: "nowrap",
          }}
        >
          {component.status}
        </span>
      </div>
      {component.latencyMs !== undefined && (
        <p
          style={{
            margin: "0.375rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Latency: {component.latencyMs} ms
        </p>
      )}
      {component.message && (
        <p
          style={{
            margin: "0.25rem 0 0",
            fontSize: "0.8125rem",
            color: "var(--color-text-secondary)",
          }}
        >
          {component.message}
        </p>
      )}
    </div>
  );
}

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
          color: "var(--color-text-primary)",
          marginBottom: "0.5rem",
        }}
      >
        {agent.agentName}
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0.25rem",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        <span>Invocations:</span>
        <span style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>
          {agent.invocations}
        </span>
        <span>Successful:</span>
        <span style={{ fontWeight: 600, color: "#16A34A" }}>
          {agent.successful}
        </span>
        <span>Failed:</span>
        <span style={{ fontWeight: 600, color: "#DC2626" }}>
          {agent.failed}
        </span>
        <span>Success rate:</span>
        <span style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>
          {successRate}%
        </span>
        {agent.avgLatencyMs !== undefined && (
          <>
            <span>Avg latency:</span>
            <span
              style={{ fontWeight: 600, color: "var(--color-text-primary)" }}
            >
              {agent.avgLatencyMs} ms
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function SuperAdminDashboard() {
  const { data, loading, error, refetch } = useSystemHealth();

  return (
    <div>
      <PageHeader
        title="System Health"
        subtitle="Super Admin — infrastructure and agent monitoring"
      />
      <DemoModeBanner />

      {error && <ErrorState message={error} onRetry={refetch} />}
      {loading && <LoadingState />}

      {data && (
        <>
          <h2
            style={{
              fontSize: "1rem",
              fontWeight: 600,
              color: "var(--color-text-primary)",
              margin: "1rem 0 0.75rem",
            }}
          >
            Infrastructure Components
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
              gap: "1rem",
              marginBottom: "1.5rem",
            }}
          >
            {data.components.map((comp) => (
              <ComponentCard key={comp.name} component={comp} />
            ))}
          </div>

          <h2
            style={{
              fontSize: "1rem",
              fontWeight: 600,
              color: "var(--color-text-primary)",
              margin: "1rem 0 0.75rem",
            }}
          >
            AI Agent Metrics
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(14rem, 1fr))",
              gap: "1rem",
            }}
          >
            {data.agents.map((agent) => (
              <AgentCard key={agent.agentName} agent={agent} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
