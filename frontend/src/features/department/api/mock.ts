import type {
  DepartmentApi,
  DepartmentOverview,
  PaginatedResponse,
  WorkOrderSummary,
} from "./contracts";
import {
  mockDepartmentOverview,
  mockWorkOrders,
} from "../fixtures/department.fixtures";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_DELAY_MS = 400;

export const mockAdapter: DepartmentApi = {
  async getDepartmentOverview(): Promise<DepartmentOverview> {
    await delay(MOCK_DELAY_MS);
    return mockDepartmentOverview;
  },

  async getWorkOrders(): Promise<PaginatedResponse<WorkOrderSummary>> {
    await delay(MOCK_DELAY_MS);
    return {
      items: mockWorkOrders,
      total: mockWorkOrders.length,
      page: 1,
      pageSize: 20,
    };
  },
};
