export type GrievanceStatus =
  | "REGISTERED"
  | "ASSIGNED"
  | "HUMAN_REVIEW"
  | "IN_PROGRESS"
  | "EVIDENCE_REVIEW"
  | "RESOLUTION_REPORTED"
  | "AWAITING_CITIZEN_CONFIRMATION"
  | "REOPENED"
  | "ESCALATED"
  | "CLOSED";

export type EscalationLevel = "L1" | "L2" | "L3";

export interface DepartmentPerformanceRow {
  departmentId: string;
  departmentName: string;
  workload: number;
  pending: number;
  completed: number;
  slaCompliance?: number;
}

export interface AdminAnalytics {
  timeRange: string;
  totalGrievances: number;
  distinctIncidents: number;
  open: number;
  closed: number;
  humanReview: number;
  escalated: number;
  atRisk: number;
  overdue: number;
  departmentPerformance: DepartmentPerformanceRow[];
}

export interface AnalyticsFilters {
  departmentId?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface AdminApi {
  getAdminAnalytics(filters?: AnalyticsFilters): Promise<AdminAnalytics>;
}
