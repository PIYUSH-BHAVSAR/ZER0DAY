import type { PublicApi } from "./contracts";

function pending(endpoint: string): Error {
  return new Error(
    `Real API unavailable: ${endpoint} — pending backend contract. Real mode never falls back to mock data.`,
  );
}

export const realAdapter: PublicApi = {
  async getPublicIssues() {
    throw pending("GET /api/public/grievances");
  },
  async getPublicStatistics() {
    throw pending("GET /api/public/stats");
  },
  async getPublicStats() {
    throw pending("GET /api/public/stats");
  },
  async getPublicDepartmentPerformance() {
    throw pending("GET /api/public/departments (proposed)");
  },
  async getPublicTrends() {
    throw pending("GET /api/public/trends (proposed)");
  },
  async getPublicHotspots() {
    throw pending("GET /api/public/hotspots (proposed)");
  },
  async getPublicChannels() {
    throw pending("GET /api/public/channels (proposed)");
  },
};
