import type { SuperAdminApi } from "./contracts";

export const realAdapter: SuperAdminApi = {
  async getSystemHealth() {
    throw new Error(
      "Super Admin API not implemented in real mode — pending backend contract",
    );
  },
};
