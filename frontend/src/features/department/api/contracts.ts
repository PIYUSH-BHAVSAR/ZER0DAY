export type WorkOrderStatus =
  | "READY"
  | "BLOCKED"
  | "IN_PROGRESS"
  | "EVIDENCE_REVIEW"
  | "COMPLETED";

export type Priority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export type SLARisk = "ON_TRACK" | "AT_RISK" | "OVERDUE";

export interface WorkOrderSummary {
  id: string;
  grievanceId?: string;
  incidentId?: string;
  title: string;
  category: string;
  departmentId: string;
  departmentName: string;
  broadLocation?: string;
  priority: Priority;
  status: WorkOrderStatus;
  ownerName?: string;
  submittedAt?: string;
  deadlineAt?: string;
  slaRisk?: SLARisk;
  dependencyIds: string[];
  allowedActions: string[];
}

export interface DepartmentOverview {
  departmentId: string;
  departmentName: string;
  officerName: string;
  total: number;
  ready: number;
  inProgress: number;
  blocked: number;
  completed: number;
  atRisk: number;
  overdue: number;
  recentWorkOrders: WorkOrderSummary[];
}

export interface WorkOrderFilters {
  status?: WorkOrderStatus;
  priority?: Priority;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  message: string;
  code?: string;
  correlationId?: string;
}

export interface DepartmentApi {
  getDepartmentOverview(): Promise<DepartmentOverview>;
  getWorkOrders(filters?: WorkOrderFilters): Promise<PaginatedResponse<WorkOrderSummary>>;
}
