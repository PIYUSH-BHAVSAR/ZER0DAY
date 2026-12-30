import type { AdminApi } from "./contracts";

function pending(endpoint: string): Error {
  return new Error(
    `Real API unavailable: ${endpoint} — pending backend contract. Real mode never falls back to mock data.`,
  );
}

export const realAdapter: AdminApi = {
  async getAdminAnalytics() {
    throw pending("GET /api/admin/analytics");
  },
  async getAdminReviews() {
    throw pending("GET /api/admin/reviews (proposed)");
  },
  async submitReviewDecision() {
    throw pending("POST /api/admin/reviews/{id}/decision (proposed)");
  },
  async getActivePolicy() {
    throw pending("GET /api/admin/policies/active (proposed)");
  },
  async getCategoryMaster() {
    throw pending("GET /api/categories");
  },
  async getDynamicFieldDefinitions() {
    throw pending("GET /api/categories (dynamic fields projection, proposed)");
  },
  async validatePolicyUpdate() {
    throw pending("POST /api/admin/policies/validate");
  },
  async getPolicyChangePreview() {
    throw pending("POST /api/admin/policies/validate (preview projection)");
  },
  async applyPolicyUpdate() {
    throw pending("POST /api/admin/policies/apply");
  },
  async getPolicyHistory() {
    throw pending("GET /api/admin/policies/history (proposed)");
  },
  async getSLAConfiguration() {
    throw pending("GET /api/admin/sla-config (proposed)");
  },
  async updateSLAConfiguration() {
    throw pending("PATCH /api/admin/sla-config (proposed)");
  },
  async getEscalations() {
    throw pending("GET /api/admin/escalations (proposed)");
  },
  async getHotspots() {
    throw pending("GET /api/admin/hotspots");
  },
};
