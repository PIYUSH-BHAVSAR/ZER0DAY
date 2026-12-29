import type { PublicApi } from "./contracts";

export const realAdapter: PublicApi = {
  async getPublicIssues() {
    throw new Error(
      "Public API not implemented in real mode — pending backend contract",
    );
  },

  async getPublicStatistics() {
    throw new Error(
      "Public API not implemented in real mode — pending backend contract",
    );
  },
};
