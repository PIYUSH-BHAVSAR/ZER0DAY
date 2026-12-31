import type { ComponentHealth, ComponentStatus } from "../../api/contracts";
import { formatISTDateTime } from "../../../../shared/utils/format";

const STATUS_STYLES: Record<ComponentStatus, { bg: string; color: string }> = {
  HEALTHY: { bg: "#DCFCE7", color: "#166534" },
  DEGRADED: { bg: "#FEF3C7", color: "#92400E" },
  UNAVAILABLE: { bg: "#FEE2E2", color: "#991B1B" },
  NOT_CONFIGURED: { bg: "#F1F5F9", color: "#475569" },
  UNKNOWN: { bg: "#F1F5F9", color: "#475569" },
  MOCK: { bg: "#EDE9FE", color: "#5B21B6" },
};

export function ServiceHealthCard({
  component,
}: {
  component: ComponentHealth;
}) {
  const style = STATUS_STYLES[component.status];
  return (
    <div
      style={{
        background: "var(--color-surface)",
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
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>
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
            margin: "0.25rem 0 0",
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
      {component.lastCheckedAt && (
        <p
          style={{
            margin: "0.25rem 0 0",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Checked: {formatISTDateTime(component.lastCheckedAt)}
        </p>
      )}
      {component.integrationMode && (
        <p
          style={{
            margin: "0.25rem 0 0",
            fontSize: "0.75rem",
            color: "var(--color-text-secondary)",
          }}
        >
          Mode: {component.integrationMode}
        </p>
      )}
    </div>
  );
}
