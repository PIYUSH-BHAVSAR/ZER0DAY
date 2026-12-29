import type { AdminApi, AdminAnalytics } from "./contracts";
import { mockAdminAnalytics } from "../fixtures/admin.fixtures";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const mockAdapter: AdminApi = {
  async getAdminAnalytics(): Promise<AdminAnalytics> {
    await delay(400);
    return mockAdminAnalytics;
  },
};
