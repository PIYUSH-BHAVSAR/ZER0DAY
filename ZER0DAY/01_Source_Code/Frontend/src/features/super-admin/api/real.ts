import type { SuperAdminApi } from "./contracts";

function pending(endpoint: string): Error {
  return new Error(
    `Real API unavailable: ${endpoint} — pending backend contract. Real mode never falls back to mock data.`,
  );
}

export const realAdapter: SuperAdminApi = {
  async getSystemHealth() {
    throw pending("GET /api/super-admin/health");
  },
  async getSystemOverviewMetrics() {
    throw pending("GET /api/super-admin/health (metrics projection)");
  },
  async getAgentExecutions() {
    throw pending("GET /api/super-admin/agents/executions (proposed)");
  },
  async getAgentTrace() {
    throw pending("GET /api/super-admin/traces/{id} (proposed)");
  },
  async getTokenUsage() {
    throw pending("GET /api/super-admin/usage (proposed)");
  },
  async getCostBreakdown() {
    throw pending("GET /api/super-admin/costs (proposed)");
  },
  async getCommunicationUsage() {
    throw pending("GET /api/super-admin/usage (proposed)");
  },
  async getSchedulerStatus() {
    throw pending("GET /api/super-admin/jobs (proposed)");
  },
  async getJobExecutions() {
    throw pending("GET /api/super-admin/jobs (proposed)");
  },
  async getToolExecutions() {
    throw pending("GET /api/super-admin/tools (proposed)");
  },
  async getNotificationDeliveries() {
    throw pending("GET /api/super-admin/notifications (proposed)");
  },
  async getAuditEvents() {
    throw pending("GET /api/admin/audit-logs");
  },
  async getSecurityEvents() {
    throw pending("GET /api/super-admin/security-events (proposed)");
  },
  async getSafeConfiguration() {
    throw pending("GET /api/super-admin/configuration (proposed)");
  },
  async getObservabilityIntegration() {
    throw pending("GET /api/super-admin/configuration (proposed)");
  },
  async getDemoClockState() {
    throw pending("GET /api/demo/clock (proposed)");
  },
  async getDemoClockHistory() {
    throw pending("GET /api/demo/clock/history (proposed)");
  },
  async advanceDemoClock() {
    throw pending("POST /api/demo/clock/advance");
  },
};
