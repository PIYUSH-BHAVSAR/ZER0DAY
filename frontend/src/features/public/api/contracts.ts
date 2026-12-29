import type { PaginatedResponse } from "../../department/api/contracts";

export type { PaginatedResponse };

export interface PublicIssue {
  id: string;
  category: string;
  subcategory?: string;
  broadArea: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  reportedMonth: string;
  resolutionDays?: number;
  departmentName: string;
  priority: "HIGH" | "MEDIUM" | "LOW";
}

export interface PublicStatistics {
  totalResolved: number;
  avgResolutionDays?: number;
  topCategories: Array<{ category: string; count: number }>;
  departmentCount: number;
  dataScope: string;
}

export interface PublicIssueFilters {
  category?: string;
  broadArea?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface PublicApi {
  getPublicIssues(
    filters?: PublicIssueFilters,
  ): Promise<PaginatedResponse<PublicIssue>>;
  getPublicStatistics(): Promise<PublicStatistics>;
}
