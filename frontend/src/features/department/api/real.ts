import type { DepartmentApi } from "./contracts";

function pending(endpoint: string): Error {
  return new Error(
    `Real API unavailable: ${endpoint} — pending backend contract. Real mode never falls back to mock data.`,
  );
}

export const realAdapter: DepartmentApi = {
  async getDepartmentOverview() {
    throw pending("GET /api/department/work-orders (overview projection)");
  },

  async getWorkOrders() {
    throw pending("GET /api/department/work-orders");
  },

  async getWorkOrderDetail() {
    throw pending("GET /api/work-orders/{id}");
  },

  async getDepartments() {
    throw pending("GET /api/departments");
  },

  async getHumanReviewQueue() {
    throw pending("GET /api/department/reviews (proposed)");
  },

  async startWorkOrder() {
    throw pending("PATCH /api/work-orders/{id}/status");
  },

  async updateWorkOrderProgress() {
    throw pending("PATCH /api/work-orders/{id}/status");
  },

  async transferWorkOrder() {
    throw pending("POST /api/work-orders/{id}/transfer");
  },

  async requestHumanReview() {
    throw pending("POST /api/work-orders/{id}/request-review (proposed)");
  },

  async getEvidenceWorkspace() {
    throw pending("GET /api/work-orders/{id}/evidence (proposed)");
  },

  async submitEvidence() {
    throw pending("POST /api/grievances/{id}/evidence");
  },

  async submitEvidenceReview() {
    throw pending("POST /api/evidence/{id}/review (proposed)");
  },

  async requestAdditionalEvidence() {
    throw pending("POST /api/evidence/{id}/review (proposed)");
  },

  async reportResolution() {
    throw pending("POST /api/work-orders/{id}/report-resolution (proposed)");
  },
};
