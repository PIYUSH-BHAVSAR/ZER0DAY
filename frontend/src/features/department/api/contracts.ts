export type WorkOrderStatus =
  "READY" | "BLOCKED" | "IN_PROGRESS" | "EVIDENCE_REVIEW" | "COMPLETED";

export type Priority = "URGENT" | "HIGH" | "MEDIUM" | "LOW";

export type SLARisk = "ON_TRACK" | "AT_RISK" | "OVERDUE";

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

export type EscalationLevel =
  "OFFICER" | "SUPERVISOR" | "SENIOR_OFFICER" | "HUMAN_INTERVENTION_REQUIRED";

export type PlanStepStatus =
  | "PROPOSED"
  | "APPROVED"
  | "DISPATCHED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED";

export type WorkOrderAction =
  | "START"
  | "UPDATE_PROGRESS"
  | "TRANSFER"
  | "SUBMIT_EVIDENCE"
  | "REQUEST_HUMAN_REVIEW"
  | "VIEW_RELATED";

export type ReviewReasonCode =
  | "LOW_CONFIDENCE"
  | "CATEGORY_UNCERTAIN"
  | "ROUTING_UNCERTAIN"
  | "DUPLICATE_UNCERTAIN"
  | "DEPENDENCY_CONFLICT"
  | "TRANSFER_LOOP"
  | "EVIDENCE_REVIEW"
  | "REOPENED_DISPUTE"
  | "SLA_ESCALATION";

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

export interface AttachmentMeta {
  name: string;
  mediaType: string;
  stage?: "BEFORE" | "CITIZEN_VERIFICATION";
  sizeKb?: number;
}

export interface GrievanceDetail {
  grievanceId?: string;
  workOrderId: string;
  incidentId?: string;
  /** Authorized, already-redacted complaint text. Undefined when restricted. */
  originalDescription?: string;
  translatedDescription?: string;
  language?: string;
  channel?: string;
  submittedAt?: string;
  category?: string;
  subcategory?: string;
  departmentName: string;
  broadLocation?: string;
  grievanceStatus?: GrievanceStatus;
  assignedOfficer?: string;
  attachments: AttachmentMeta[];
  sensitive: boolean;
  redactionNote?: string;
}

export interface AIDecision {
  summary?: string;
  detectedCategory?: string;
  recommendedDepartment?: string;
  recommendedPriority?: Priority;
  sentimentSignal?: string;
  /** Retrieval confidence 0–1. Undefined means unknown — never render 0. */
  confidence?: number;
  rationale?: string;
  policyVersion?: string;
  triggeredPolicyRules: string[];
  sensitivityFlags: string[];
  humanReviewRequired: boolean;
  duplicateDetection?: {
    outcome: "UNIQUE" | "DUPLICATE_OF_INCIDENT";
    matchedIncidentId?: string;
    note?: string;
  };
  decidedAt?: string;
  /** False while this is still a recommendation, not an executed decision. */
  accepted: boolean;
}

export interface HistoricalRAGEvidence {
  caseRef: string;
  category: string;
  sanitizedSummary: string;
  /** Retrieval similarity 0–1 — not a resolution probability. */
  similarity: number;
  previousDepartment?: string;
  previousResolution?: string;
  resolutionDays?: number;
  outcome?: string;
  sourceRef?: string;
}

export interface MunicipalRAGEvidence {
  documentTitle: string;
  documentVersion?: string;
  sectionRef?: string;
  excerpt: string;
  retrievalScore?: number;
  sourceLink?: string;
  applicableRule?: string;
  /** AI-generated suggestion — displayed separately from the document excerpt. */
  suggestedResolution?: string;
}

export interface ResolutionPlanStep {
  stepNumber: number;
  actionTitle: string;
  description: string;
  departmentId: string;
  departmentName: string;
  dependencyStepNumbers: number[];
  estimatedDurationDays?: number;
  status: PlanStepStatus;
  relatedWorkOrderId?: string;
  requiresApproval?: boolean;
}

export interface WorkOrderDependency {
  workOrderId: string;
  direction: "PREREQUISITE" | "DEPENDENT";
  title?: string;
  departmentName?: string;
  status?: WorkOrderStatus;
  blockingReason?: string;
  parallel?: boolean;
}

export interface EscalationEvent {
  id: string;
  level: EscalationLevel;
  actor?: string;
  reason?: string;
  occurredAt?: string;
  newDeadlineAt?: string;
}

export interface TransferEvent {
  id: string;
  fromDepartment: string;
  toDepartment: string;
  actor?: string;
  reason?: string;
  occurredAt?: string;
  outcome: "COMPLETED" | "REJECTED";
  rejectionCode?:
    | "UNAUTHORIZED"
    | "INVALID_DESTINATION"
    | "MISSING_REASON"
    | "TRANSFER_LOOP_DETECTED"
    | "STALE_STATE";
}

export interface SLADetails {
  /** Original grievance submission date — never overwritten. */
  submittedAt?: string;
  initialDeadlineAt?: string;
  currentDeadlineAt?: string;
  /** Backend/demo-clock effective time. */
  effectiveNow?: string;
  slaRisk?: SLARisk;
  breached: boolean;
  escalationLevel?: EscalationLevel;
  assignedOfficer?: string;
  previousDeadlines: {
    deadlineAt: string;
    changedAt?: string;
    reason?: string;
  }[];
  escalationHistory: EscalationEvent[];
}

export interface IncidentSummary {
  incidentId: string;
  category: string;
  sharedSummary?: string;
  broadLocality?: string;
  relatedGrievanceRefs: string[];
  linkedWorkOrderIds: string[];
  incidentStatus?: string;
}

export interface ActivityEvent {
  id: string;
  title: string;
  actorType: "AI_SYSTEM" | "HUMAN";
  actorName?: string;
  timestamp: string;
  description?: string;
}

export interface HumanReviewItem {
  reviewId: string;
  workOrderId?: string;
  grievanceRef?: string;
  reasonCode: ReviewReasonCode;
  reason: string;
  priority: Priority;
  aiRecommendation?: string;
  evidenceNote?: string;
  requestedAt?: string;
  assignedReviewer?: string;
  allowedReviewActions: string[];
  restricted?: boolean;
}

export interface WorkOrderDetail {
  workOrder: WorkOrderSummary;
  grievance: GrievanceDetail;
  aiDecision: AIDecision;
  historicalEvidence: HistoricalRAGEvidence[];
  municipalEvidence: MunicipalRAGEvidence[];
  resolutionPlan: ResolutionPlanStep[];
  dependencies: WorkOrderDependency[];
  sla: SLADetails;
  transfers: TransferEvent[];
  incident?: IncidentSummary;
  activity: ActivityEvent[];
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
  evidenceReview: number;
  grievanceCount: number;
  incidentCount: number;
  urgentWorkOrders: WorkOrderSummary[];
  upcomingDeadlines: WorkOrderSummary[];
  recentlyAssigned: WorkOrderSummary[];
  blockedWorkOrders: WorkOrderSummary[];
  pendingReviewCount: number;
  recentWorkOrders: WorkOrderSummary[];
}

export interface WorkOrderFilters {
  status?: WorkOrderStatus;
  priority?: Priority;
  search?: string;
  category?: string;
  officer?: string;
  slaRisk?: SLARisk;
  overdueOnly?: boolean;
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

export interface ActionResult {
  /** True whenever the outcome was produced by the mock adapter. */
  simulated: boolean;
  success: boolean;
  message: string;
  correlationId?: string;
  errorCode?: string;
}

export interface TransferRequest {
  destinationDepartmentId: string;
  reason: string;
  note?: string;
}

export interface ProgressUpdateRequest {
  note: string;
  status: WorkOrderStatus;
}

export interface DepartmentDirectoryItem {
  departmentId: string;
  departmentName: string;
}

export type EvidenceStage = "BEFORE" | "AFTER" | "CITIZEN_VERIFICATION";

export type EvidenceCaptureSource = "CAMERA" | "FILE_UPLOAD";

export type VerificationState =
  | "NOT_SUBMITTED"
  | "PENDING"
  | "SUPPORTED"
  | "NEEDS_MORE_EVIDENCE"
  | "HUMAN_REVIEW_REQUIRED"
  | "FAILED";

export interface EvidenceLocation {
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  capturedAt?: string;
  source: "DEVICE_GPS" | "SYNTHETIC_MOCK";
  permissionDenied?: boolean;
}

export interface EvidenceMetadata {
  stage: EvidenceStage;
  captureSource: EvidenceCaptureSource;
  uploaderRole: "DEPARTMENT_OFFICER" | "CITIZEN" | "SUPERVISOR" | "AI_SYSTEM";
  uploaderRef?: string;
  deviceCapturedAt?: string;
  fileSelectedAt?: string;
  gpsCapturedAt?: string;
  location?: EvidenceLocation;
  serverReceiptAt?: string;
  fileName?: string;
  fileSizeKb?: number;
  fileType?: string;
  note?: string;
}

export interface EvidenceSubmissionRequest {
  workOrderId: string;
  stage: EvidenceStage;
  captureSource: EvidenceCaptureSource;
  fileName: string;
  fileSizeKb: number;
  fileType: string;
  deviceCapturedAt?: string;
  fileSelectedAt?: string;
  location?: EvidenceLocation;
  note?: string;
  /** Mock demonstration discriminator; real mode sends the multipart request. */
  payloadKind: "valid" | "invalid-format" | "backend-failure";
}

export interface EvidenceSubmissionResult extends ActionResult {
  evidenceId?: string;
  serverReceiptAt?: string;
}

export interface EvidenceCheck {
  kind:
    | "EXACT_IMAGE_REUSE"
    | "PERCEPTUAL_SIMILARITY"
    | "LOCATION_CONSISTENCY"
    | "TIMESTAMP_CONSISTENCY"
    | "VISUAL_REPAIR_CONSISTENCY";
  result: "PASSED" | "WARNING" | "FAILED" | "NOT_CHECKED" | "UNKNOWN";
  detail: string;
  relatedEvidenceRef?: string;
  score?: number;
  distanceMeters?: number;
  accuracyMeters?: number;
}

export interface EvidenceVerificationAssessment {
  verificationRef: string;
  state: VerificationState;
  assessedEvidenceRefs: string[];
  visibleChangeExplanation?: string;
  repairConsistency?: string;
  confidence?: number;
  uncertainty?: string;
  concerns: string[];
  recommendedNextAction?: string;
  humanReviewRequired: boolean;
  assessedAt?: string;
  checks: EvidenceCheck[];
}

export interface EvidenceRecord {
  evidenceId: string;
  workOrderRef: string;
  grievanceRef?: string;
  metadata: EvidenceMetadata;
  /** Authorized private preview reference — never a public storage URL. */
  previewUrl?: string;
  previewAvailable: boolean;
  verificationState: VerificationState;
  assessment?: EvidenceVerificationAssessment;
}

export type EvidenceReviewAction =
  | "ACCEPT_ASSESSMENT"
  | "REQUEST_ADDITIONAL_EVIDENCE"
  | "REFER_HUMAN_REVIEW"
  | "REJECT_INSUFFICIENT_EVIDENCE";

export interface EvidenceReviewActionRequest {
  action: EvidenceReviewAction;
  reason?: string;
  note?: string;
}

export interface EvidenceReviewResult {
  simulated: boolean;
  success: boolean;
  message: string;
  errorCode?: string;
}

export interface EvidenceHistoryEntry {
  evidenceRef: string;
  stage: EvidenceStage;
  submittedAt?: string;
  uploaderRole: EvidenceMetadata["uploaderRole"];
  verificationState: VerificationState;
  previousAssessmentState?: VerificationState;
  humanReviewOutcome?: string;
  auditNote?: string;
}

export interface EvidenceAdditionalRequest {
  requestId: string;
  reason: string;
  requestedAt?: string;
  requestedBy?: string;
  fulfilled: boolean;
}

export interface EvidenceRequirements {
  physicalEvidenceRequired?: boolean;
  beforeRequired?: boolean;
  afterRequired?: boolean;
  citizenBeforeAvailable?: boolean;
  locationMetadataRequired?: boolean;
  alternativeEvidenceAllowed?: boolean;
  humanApprovalMandatory?: boolean;
  stages: EvidenceStage[];
  policyVersion?: string;
}

export interface ResolutionEligibility {
  permitted: boolean;
  blockers: string[];
  dependenciesOutstanding: string[];
  humanApprovalsOutstanding: string[];
  requiredEvidenceComplete?: boolean;
  supportedEvidence?: boolean;
  awaitingCitizenConfirmation?: boolean;
  alreadyReported?: boolean;
}

export interface EvidenceWorkspaceData {
  workOrderRef: string;
  grievanceRef?: string;
  workOrderStatus: WorkOrderStatus;
  requirements: EvidenceRequirements;
  beforeRecords: EvidenceRecord[];
  afterRecords: EvidenceRecord[];
  citizenRecords: EvidenceRecord[];
  pendingVerification: EvidenceRecord[];
  latestAssessment?: EvidenceVerificationAssessment;
  additionalEvidenceRequests: EvidenceAdditionalRequest[];
  history: EvidenceHistoryEntry[];
  resolutionEligibility: ResolutionEligibility;
}

export interface ResolutionReportRequest {
  summary: string;
}

export interface ResolutionReportResult extends ActionResult {
  reportedAt?: string;
  grievanceStatusAfter?: string;
}

export interface DepartmentApi {
  getDepartmentOverview(): Promise<DepartmentOverview>;
  getWorkOrders(
    filters?: WorkOrderFilters,
  ): Promise<PaginatedResponse<WorkOrderSummary>>;
  getWorkOrderDetail(id: string): Promise<WorkOrderDetail>;
  getDepartments(): Promise<DepartmentDirectoryItem[]>;
  getHumanReviewQueue(): Promise<HumanReviewItem[]>;
  startWorkOrder(id: string): Promise<ActionResult>;
  updateWorkOrderProgress(
    id: string,
    request: ProgressUpdateRequest,
  ): Promise<ActionResult>;
  transferWorkOrder(
    id: string,
    request: TransferRequest,
  ): Promise<ActionResult>;
  requestHumanReview(id: string, reason: string): Promise<ActionResult>;
  getEvidenceWorkspace(workOrderId: string): Promise<EvidenceWorkspaceData>;
  submitEvidence(
    request: EvidenceSubmissionRequest,
  ): Promise<EvidenceSubmissionResult>;
  submitEvidenceReview(
    evidenceId: string,
    request: EvidenceReviewActionRequest,
  ): Promise<EvidenceReviewResult>;
  requestAdditionalEvidence(
    workOrderId: string,
    reason: string,
  ): Promise<EvidenceReviewResult>;
  reportResolution(
    workOrderId: string,
    request: ResolutionReportRequest,
  ): Promise<ResolutionReportResult>;
}
