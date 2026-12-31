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

export type Priority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export type AdminReviewCategory =
  | "SENSITIVE_GRIEVANCE"
  | "IDENTITY_HIDING"
  | "LOW_CONFIDENCE"
  | "CATEGORY_UNCERTAIN"
  | "ROUTING_UNCERTAIN"
  | "DUPLICATE_UNCERTAIN"
  | "EVIDENCE_REVIEW"
  | "DEPENDENCY_CONFLICT"
  | "TRANSFER_LOOP"
  | "URGENT_SILENT_CITIZEN"
  | "REOPENED_DISPUTE"
  | "MISSED_SLA_DEADLINE"
  | "SENIOR_INTERVENTION_REQUIRED";

export type EscalationLevel =
  "OFFICER" | "SUPERVISOR" | "SENIOR_OFFICER" | "HUMAN_INTERVENTION_REQUIRED";

export interface AdminAnalyticsFilters {
  departmentId?: string;
  category?: string;
  priority?: Priority;
  grievanceStatus?: GrievanceStatus;
  dateFrom?: string;
  dateTo?: string;
}

export interface DepartmentPerformance {
  departmentId: string;
  departmentName: string;
  assignedWorkOrders: number;
  pendingWorkOrders: number;
  blockedWorkOrders: number;
  completedWorkOrders: number;
  distinctIncidents: number;
  averageResolutionDays?: number;
  slaCompliance?: number;
  slaComplianceDenominator?: number;
  atRiskCount: number;
  overdueCount: number;
}

export interface AnalyticsMetric {
  key: string;
  label: string;
  value: number | undefined;
  unit?: string;
  scope: string;
  denominatorNote?: string;
}

export interface CategoryDistribution {
  category: string;
  grievanceCount: number;
  incidentCount: number;
}

export interface StatusTrendPoint {
  period: string;
  registered: number;
  closed: number;
}

export interface Bottleneck {
  id: string;
  description: string;
  departmentName: string;
  affectedWorkOrders: number;
  evidence: string;
  recommendedAction: string;
  uncertainty?: string;
}

export interface AdminAnalytics {
  timeRange: string;
  filtersApplied: AdminAnalyticsFilters;
  metrics: AnalyticsMetric[];
  departmentPerformance: DepartmentPerformance[];
  categoryDistribution: CategoryDistribution[];
  statusDistribution: { status: GrievanceStatus; count: number }[];
  statusTrend: StatusTrendPoint[];
  bottlenecks: Bottleneck[];
  atRiskVsOverdue: {
    departmentName: string;
    atRisk: number;
    overdue: number;
  }[];
}

export interface AdminReviewItem {
  reviewId: string;
  grievanceRef?: string;
  workOrderRef?: string;
  category: AdminReviewCategory;
  priority: Priority;
  departmentName?: string;
  requestedAt?: string;
  reviewer?: string;
  reviewStatus: "PENDING" | "COMPLETED";
  aiRecommendation?: string;
  rationale?: string;
  evidenceNote?: string;
  allowedActions: string[];
  restricted?: boolean;
}

export interface ReviewActionRequest {
  action: string;
  note?: string;
}

export interface ActionResult {
  simulated: boolean;
  success: boolean;
  message: string;
  correlationId?: string;
  errorCode?: string;
}

export interface DynamicFieldDefinition {
  fieldName: string;
  fieldType: "text" | "number" | "select" | "date";
  required: boolean;
  allowedValues?: string[];
  validationNote?: string;
  applicableCategory: string;
}

export interface CategoryMasterEntry {
  categoryId: string;
  category: string;
  subcategory?: string;
  responsibleDepartmentId: string;
  responsibleDepartmentName: string;
  defaultAssignee?: string;
  defaultPriority: Priority;
  slaDays?: number;
  safetyFlags: string[];
  autoResolutionEligible: boolean;
  requiredIntakeFields: string[];
  policyVersion: string;
}

export interface PolicyVersion {
  version: string;
  effectiveAt?: string;
  checksum?: string;
  categoryCount: number;
  changeSummary?: string;
}

export interface PolicyValidationRequest {
  /** File metadata only — the backend owns parsing and interpretation. */
  fileName: string;
  fileSizeKb: number;
  fileType: string;
  /** Mock demonstration discriminator; real mode sends the file to the backend. */
  payloadKind: "valid-v2" | "invalid-schema" | "unknown-department";
}

export interface PolicyValidationError {
  code:
    | "MISSING_REQUIRED_FIELD"
    | "DUPLICATE_CATEGORY"
    | "INVALID_SLA_VALUE"
    | "UNKNOWN_DEPARTMENT_REF"
    | "UNKNOWN_CATEGORY_REF"
    | "UNSUPPORTED_FIELD";
  message: string;
  categoryId?: string;
}

export interface PolicyValidationResult {
  valid: boolean;
  proposedVersion?: string;
  checksum?: string;
  previewReference?: string;
  errors: PolicyValidationError[];
  warnings: string[];
}

export interface PolicyChange {
  kind:
    | "ADDED_CATEGORY"
    | "REMOVED_CATEGORY"
    | "MODIFIED_CATEGORY"
    | "DEPARTMENT_CHANGE"
    | "SLA_CHANGE"
    | "PRIORITY_CHANGE"
    | "SAFETY_RULE_CHANGE"
    | "AUTO_RESOLUTION_CHANGE"
    | "FIELD_ADDED"
    | "FIELD_REMOVED";
  categoryId: string;
  label: string;
  oldValue?: string;
  newValue?: string;
}

export interface PolicyImpactPreview {
  affectedOpenGrievances: number;
  affectedIncidents: number;
  affectedWorkOrders: number;
  proposedReassignments: number;
  recalculatedBaselineDeadlines: number;
  casesRequiringInformation: number;
  casesRequiringHumanReview: number;
}

export interface PolicyApplyRequest {
  previewReference: string;
  proposedVersion: string;
}

export interface PolicyApplyResult extends ActionResult {
  appliedVersion?: string;
  reconciliation?: ReconciliationResult;
  noop?: boolean;
}

export interface ReconciliationResult {
  preservedGrievanceIds: number;
  preservedSubmissionDates: number;
  preservedDeadlineHistory: number;
  status: "COMPLETED" | "PARTIAL" | "FAILED";
  warnings: string[];
}

export interface PolicyHistoryEntry {
  version: string;
  previousVersion?: string;
  appliedAt?: string;
  actor?: string;
  checksum?: string;
  changeSummary?: string;
  affectedCaseCount: number;
  reassignmentCount: number;
  slaRecalculationCount: number;
  reconciliation?: ReconciliationResult;
}

export interface SLAConfiguration {
  categoryOrScope: string;
  initialSlaDays: number;
  supervisorEscalationDays: number;
  seniorOfficerEscalationDays: number;
  unit: "days";
  effectiveAt?: string;
  policyVersion: string;
  lastUpdatedActor?: string;
  history: {
    initialSlaDays: number;
    supervisorEscalationDays: number;
    seniorOfficerEscalationDays: number;
    effectiveAt?: string;
    actor?: string;
  }[];
}

export interface SLAConfigurationUpdate {
  categoryOrScope: string;
  initialSlaDays: number;
  supervisorEscalationDays: number;
  seniorOfficerEscalationDays: number;
}

export interface EscalationRecord {
  id: string;
  grievanceRef?: string;
  workOrderRef?: string;
  departmentName?: string;
  currentOwner?: string;
  previousOwner?: string;
  queue:
    | "PREDICTED_RISK"
    | "ACTUAL_BREACH"
    | "SUPERVISOR"
    | "SENIOR_OFFICER"
    | "URGENT_SILENT_CITIZEN"
    | "REOPENED_DISPUTE"
    | "MANDATORY_HUMAN_INTERVENTION";
  escalationLevel: EscalationLevel;
  originalSubmissionAt?: string;
  baselineDeadlineAt?: string;
  previousDeadlineAt?: string;
  currentDeadlineAt?: string;
  effectiveNow?: string;
  reason?: string;
  triggerReference?: string;
  processedAt?: string;
  noopDuplicateTrigger?: boolean;
  allowedActions: string[];
}

export interface RecurringIncident {
  incidentRef: string;
  occurredAt: string;
  previousRepairRef?: string;
  daysSincePrevious?: number;
}

export interface RootCauseRecommendation {
  hypothesis: string;
  supportingEvidence: string;
  uncertainty: string;
  preventiveRecommendation: string;
}

export interface Hotspot {
  hotspotId: string;
  broadLocality: string;
  category: string;
  departmentName: string;
  independentIncidentCount: number;
  associatedComplaintCount: number;
  recurrenceSeverity: "LOW" | "MEDIUM" | "HIGH";
  duplicateReportCount: number;
  historicalIncidents: RecurringIncident[];
  authorizedGrievanceRefs: string[];
  rootCause?: RootCauseRecommendation;
  /** Synthetic ward-level map placement — never private coordinates. */
  mapCell: { row: number; column: number };
}

export interface HotspotFilters {
  category?: string;
  departmentName?: string;
  broadLocality?: string;
  recurrenceSeverity?: Hotspot["recurrenceSeverity"];
}

export interface AdminDatasetRow {
  grievanceRef: string;
  incidentKey?: string;
  departmentId: string;
  departmentName: string;
  category: string;
  priority: Priority;
  status: GrievanceStatus;
  registeredAt: string;
  resolutionDays?: number;
  compliantClosed?: boolean;
  atRisk?: boolean;
  breached?: boolean;
  blockedWorkOrder?: boolean;
  completedWorkOrder?: boolean;
}

export interface AdminApi {
  getAdminAnalytics(filters?: AdminAnalyticsFilters): Promise<AdminAnalytics>;
  getAdminReviews(): Promise<AdminReviewItem[]>;
  submitReviewDecision(
    reviewId: string,
    request: ReviewActionRequest,
  ): Promise<ActionResult>;
  getActivePolicy(): Promise<PolicyVersion>;
  getCategoryMaster(): Promise<CategoryMasterEntry[]>;
  getDynamicFieldDefinitions(): Promise<DynamicFieldDefinition[]>;
  validatePolicyUpdate(
    request: PolicyValidationRequest,
  ): Promise<PolicyValidationResult>;
  getPolicyChangePreview(
    previewReference: string,
  ): Promise<{ changes: PolicyChange[]; impact: PolicyImpactPreview }>;
  applyPolicyUpdate(request: PolicyApplyRequest): Promise<PolicyApplyResult>;
  getPolicyHistory(): Promise<PolicyHistoryEntry[]>;
  getSLAConfiguration(): Promise<SLAConfiguration[]>;
  updateSLAConfiguration(update: SLAConfigurationUpdate): Promise<ActionResult>;
  getEscalations(): Promise<EscalationRecord[]>;
  getHotspots(filters?: HotspotFilters): Promise<Hotspot[]>;
}
