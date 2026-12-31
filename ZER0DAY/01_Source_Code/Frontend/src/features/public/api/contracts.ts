import type { PaginatedResponse } from "../../department/api/contracts";

export type { PaginatedResponse };

/** Allowed public-facing status labels — no internal grievance lifecycle detail. */
export type PublicIssueStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export type PublicPriority = "HIGH" | "MEDIUM" | "LOW";

/**
 * All fields in this type are explicitly allowed for public display.
 * Prohibited fields are intentionally absent at the type level so fixtures and
 * real API responses can never accidentally leak them.
 *
 * Prohibited (never in this type):
 * grievanceRef, incidentRef, workOrderRef, privateTrackingId,
 * citizenId, citizenName, phone, email, exactLat, exactLng,
 * evidenceUrl, officerNote, agentTrace, rawDescription, addressLine
 */
export interface PublicIssue {
  id: string; // anonymous public reference — not a grievance ID
  category: string;
  subcategory?: string;
  broadArea: string; // ward-level only, never exact address
  status: PublicIssueStatus;
  reportedMonth: string; // e.g. "November 2026" — not exact date
  resolutionDays?: number;
  departmentName: string;
  priority: PublicPriority;
  relatedComplaintCount?: number; // aggregate count only — no individual refs
}

export interface PublicStats {
  reportingPeriod: string;
  lastUpdatedAt?: string;
  totalPublicGrievances: number;
  distinctPublicIncidents: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  avgResolutionDays?: number;
  slaCompliance?: number;
  slaComplianceDenominator?: number;
  dataScope: string;
}

/** Retained for Phase 01 compatibility */
export interface PublicStatistics {
  totalResolved: number;
  avgResolutionDays?: number;
  topCategories: Array<{ category: string; count: number }>;
  departmentCount: number;
  dataScope: string;
}

export interface PublicDepartmentPerformance {
  departmentName: string;
  publicGrievanceCount: number;
  resolvedCount: number;
  closedCount: number;
  avgResolutionDays?: number;
  slaCompliance?: number;
}

export interface PublicTrendPoint {
  period: string;
  registered: number;
  resolved: number;
  closed: number;
}

export interface PublicHotspot {
  id: string;
  broadLocality: string;
  category: string;
  departmentName: string;
  independentIncidentCount: number;
  recurrenceLevel: "LOW" | "MEDIUM" | "HIGH";
  reportingPeriod: string;
  /** Synthetic schematic cell — never exact GPS. */
  schematicCell: { row: number; column: number };
}

export type ChannelAvailability =
  "AVAILABLE" | "DEMONSTRATION_ONLY" | "NOT_CONFIGURED" | "COMING_SOON";

export interface PublicChannelAvailability {
  channel: "WEB" | "WHATSAPP" | "IVR" | "VOICE";
  availability: ChannelAvailability;
  note?: string;
  /** Route path when available, never a real phone or link for unconfigured channels. */
  routePath?: string;
}

export interface PublicIssueFilters {
  search?: string;
  category?: string;
  departmentName?: string;
  broadArea?: string;
  status?: PublicIssueStatus;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "reportedMonth" | "resolutionDays" | "category";
  page?: number;
  pageSize?: number;
}

export interface PublicApi {
  getPublicIssues(
    filters?: PublicIssueFilters,
  ): Promise<PaginatedResponse<PublicIssue>>;
  getPublicStatistics(): Promise<PublicStatistics>;
  getPublicStats(): Promise<PublicStats>;
  getPublicDepartmentPerformance(): Promise<PublicDepartmentPerformance[]>;
  getPublicTrends(): Promise<PublicTrendPoint[]>;
  getPublicHotspots(): Promise<PublicHotspot[]>;
  getPublicChannels(): Promise<PublicChannelAvailability[]>;
}
