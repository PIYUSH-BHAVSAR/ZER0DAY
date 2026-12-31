import type {
  PaginatedResponse,
  PublicApi,
  PublicChannelAvailability,
  PublicDepartmentPerformance,
  PublicHotspot,
  PublicIssue,
  PublicIssueFilters,
  PublicStats,
  PublicStatistics,
  PublicTrendPoint,
} from "./contracts";
import {
  mockPublicChannels,
  mockPublicDepartmentPerformance,
  mockPublicHotspots,
  mockPublicIssues,
  mockPublicStats,
  mockPublicStatistics,
  mockPublicTrends,
} from "../fixtures/public.fixtures";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function applyPublicFilters(
  issues: PublicIssue[],
  filters: PublicIssueFilters,
): PublicIssue[] {
  let result = [...issues];
  if (filters.category)
    result = result.filter((i) => i.category === filters.category);
  if (filters.departmentName)
    result = result.filter((i) => i.departmentName === filters.departmentName);
  if (filters.broadArea)
    result = result.filter((i) => i.broadArea === filters.broadArea);
  if (filters.status)
    result = result.filter((i) => i.status === filters.status);
  if (filters.search) {
    const term = filters.search.toLowerCase();
    result = result.filter((i) =>
      `${i.category} ${i.broadArea}`.toLowerCase().includes(term),
    );
  }
  if (filters.sortBy === "resolutionDays") {
    result.sort(
      (a, b) => (a.resolutionDays ?? 999) - (b.resolutionDays ?? 999),
    );
  } else if (filters.sortBy === "category") {
    result.sort((a, b) => a.category.localeCompare(b.category));
  }
  return result;
}

/** Restores fixture state — used by tests only. */
export function resetMockPublicStore(): void {
  // Public store is stateless (read-only); nothing to reset.
}

export const mockAdapter: PublicApi = {
  async getPublicIssues(
    filters?: PublicIssueFilters,
  ): Promise<PaginatedResponse<PublicIssue>> {
    await delay(400);
    const filtered = filters
      ? applyPublicFilters(clone(mockPublicIssues), filters)
      : clone(mockPublicIssues);
    const pageSize = filters?.pageSize ?? 20;
    const page = filters?.page ?? 1;
    const start = (page - 1) * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getPublicStatistics(): Promise<PublicStatistics> {
    await delay(400);
    return clone(mockPublicStatistics);
  },

  async getPublicStats(): Promise<PublicStats> {
    await delay(400);
    return clone(mockPublicStats);
  },

  async getPublicDepartmentPerformance(): Promise<
    PublicDepartmentPerformance[]
  > {
    await delay(400);
    return clone(mockPublicDepartmentPerformance);
  },

  async getPublicTrends(): Promise<PublicTrendPoint[]> {
    await delay(400);
    return clone(mockPublicTrends);
  },

  async getPublicHotspots(): Promise<PublicHotspot[]> {
    await delay(400);
    return clone(mockPublicHotspots);
  },

  async getPublicChannels(): Promise<PublicChannelAvailability[]> {
    await delay(400);
    return clone(mockPublicChannels);
  },
};
