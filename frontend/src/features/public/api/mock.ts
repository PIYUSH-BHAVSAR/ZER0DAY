import type {
  PublicApi,
  PublicIssue,
  PublicStatistics,
  PaginatedResponse,
} from "./contracts";
import {
  mockPublicIssues,
  mockPublicStatistics,
} from "../fixtures/public.fixtures";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const mockAdapter: PublicApi = {
  async getPublicIssues(): Promise<PaginatedResponse<PublicIssue>> {
    await delay(400);
    return {
      items: mockPublicIssues,
      total: mockPublicIssues.length,
      page: 1,
      pageSize: 20,
    };
  },

  async getPublicStatistics(): Promise<PublicStatistics> {
    await delay(400);
    return mockPublicStatistics;
  },
};
