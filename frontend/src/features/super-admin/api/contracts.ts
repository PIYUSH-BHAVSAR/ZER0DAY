export type ComponentStatus =
  | "HEALTHY"
  | "DEGRADED"
  | "UNAVAILABLE"
  | "UNKNOWN"
  | "MOCK";

export interface ComponentHealth {
  name: string;
  status: ComponentStatus;
  message?: string;
  latencyMs?: number;
}

export interface AgentMetrics {
  agentName: string;
  invocations: number;
  successful: number;
  failed: number;
  avgLatencyMs?: number;
}

export interface SystemHealth {
  reportedAt: string;
  components: ComponentHealth[];
  agents: AgentMetrics[];
  mode: "real" | "mock";
}

export interface SuperAdminApi {
  getSystemHealth(): Promise<SystemHealth>;
}
