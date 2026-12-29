import type { AdminApi } from "./contracts";

export const realAdapter: AdminApi = {
  async getAdminAnalytics() {
    throw new Error(
      "Admin API not implemented in real mode — pending backend contract",
    );
  },
};
