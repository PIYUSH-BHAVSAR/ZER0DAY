import type { DepartmentApi } from "./contracts";

export const realAdapter: DepartmentApi = {
  async getDepartmentOverview() {
    throw new Error(
      "Department API not implemented in real mode — pending backend contract",
    );
  },

  async getWorkOrders() {
    throw new Error(
      "Department API not implemented in real mode — pending backend contract",
    );
  },
};
