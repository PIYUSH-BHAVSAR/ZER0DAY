import type { SuperAdminApi, SystemHealth } from "./contracts";
import { mockSystemHealth } from "../fixtures/superadmin.fixtures";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const mockAdapter: SuperAdminApi = {
  async getSystemHealth(): Promise<SystemHealth> {
    await delay(400);
    return mockSystemHealth;
  },
};
