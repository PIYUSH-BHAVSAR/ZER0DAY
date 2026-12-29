import type { SystemHealth } from "../api/contracts";

export const mockSystemHealth: SystemHealth = {
  reportedAt: "2026-12-15T07:00:00Z",
  mode: "mock",
  components: [
    {
      name: "Backend API",
      status: "HEALTHY",
      latencyMs: 45,
    },
    {
      name: "Database",
      status: "HEALTHY",
      latencyMs: 12,
    },
    {
      name: "AI Provider",
      status: "MOCK",
      message: "Using mock adapter — no real AI provider configured",
    },
    {
      name: "Scheduler",
      status: "HEALTHY",
      latencyMs: 8,
    },
    {
      name: "Notification Queue",
      status: "DEGRADED",
      message: "High queue depth",
      latencyMs: 320,
    },
    {
      name: "Speech Provider",
      status: "MOCK",
      message: "Using mock adapter — IVR not configured",
    },
    {
      name: "WhatsApp Provider",
      status: "UNKNOWN",
      message: "Provider status unavailable",
    },
  ],
  agents: [
    {
      agentName: "Intake Agent",
      invocations: 100,
      successful: 95,
      failed: 5,
      avgLatencyMs: 1200,
    },
    {
      agentName: "Decision Agent",
      invocations: 87,
      successful: 82,
      failed: 5,
      avgLatencyMs: 2100,
    },
    {
      agentName: "Verification Agent",
      invocations: 43,
      successful: 40,
      failed: 3,
      avgLatencyMs: 1800,
    },
  ],
};
