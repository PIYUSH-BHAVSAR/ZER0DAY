// ─── Phase 01 types preserved ───────────────────────────────────────────────
export type ComponentStatus =
  | "HEALTHY"
  | "DEGRADED"
  | "UNAVAILABLE"
  | "NOT_CONFIGURED"
  | "UNKNOWN"
  | "MOCK";

export interface ComponentHealth {
  name: string;
  status: ComponentStatus;
  message?: string;
  latencyMs?: number;
  lastCheckedAt?: string;
  integrationMode?: "real" | "mock" | "not_configured";
}

export interface AgentMetrics {
  agentName: string;
  purpose?: string;
  modelOrProvider?: string;
  invocations: number;
  successful: number;
  failed: number;
  avgLatencyMs?: number;
  p95LatencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  totalCostReported?: number;
  humanReviewReferrals?: number;
  lastExecutedAt?: string;
}

export interface SystemHealth {
  reportedAt: string;
  components: ComponentHealth[];
  agents: AgentMetrics[];
  mode: "real" | "mock";
}

// ─── Phase 05 types ──────────────────────────────────────────────────────────
export interface SystemOverviewMetrics {
  totalInvocations: number;
  successfulInvocations: number;
  failedInvocations: number;
  humanReviewReferrals: number;
  avgAgentLatencyMs?: number;
  totalInputTokens?: number;
  totalOutputTokens?: number;
  reportedApiCost?: number;
  reportedApiCostCurrency?: string;
  pendingJobs: number;
  failedJobs: number;
  notificationFailures: number;
  lastSchedulerExecution?: string;
}

export type AgentExecutionStatus =
  "RUNNING" | "COMPLETED" | "FAILED" | "PARTIAL" | "HUMAN_REVIEW";

export interface AgentExecution {
  executionId: string;
  traceId?: string;
  correlationId?: string;
  agentName: string;
  grievanceRef?: string;
  startedAt: string;
  durationMs?: number;
  modelName?: string;
  policyVersion?: string;
  status: AgentExecutionStatus;
  inputTokens?: number;
  outputTokens?: number;
  toolInvocations: number;
  humanReviewRequired: boolean;
  sanitizedError?: string;
}

export interface AgentTraceStage {
  stage: string;
  startedAt?: string;
  durationMs?: number;
  outcome?: string;
  note?: string;
  actorType?: "AI_SYSTEM" | "HUMAN";
}

export interface AgentTrace {
  traceId: string;
  executionId: string;
  agentName: string;
  stages: AgentTraceStage[];
  externalTraceUrl?: string;
}

export type CostClassification = "actual" | "estimated" | "unknown" | "zero";

export interface TokenUsageRecord {
  date: string;
  agentName?: string;
  model?: string;
  inputTokens: number;
  outputTokens: number;
  avgInputPerInvocation?: number;
  avgOutputPerInvocation?: number;
}

export interface CostRecord {
  provider: string;
  service: string;
  model?: string;
  usageQuantity?: number;
  billingUnit?: string;
  currency?: string;
  amount?: number;
  classification: CostClassification;
  pricingTimestamp?: string;
  note?: string;
}

export interface CommunicationServiceUsage {
  service: "STT" | "TTS" | "IVR" | "WHATSAPP" | "EMAIL" | "SMS";
  providerStatus: ComponentStatus;
  requestCount?: number;
  successCount?: number;
  failureCount?: number;
  processedAudioSeconds?: number;
  characterCount?: number;
  callCount?: number;
  callDurationSeconds?: number;
  inboundMessages?: number;
  outboundMessages?: number;
  deliveredMessages?: number;
  reportedCost?: number;
  reportedCostCurrency?: string;
  note?: string;
}

export type JobStatus =
  | "QUEUED"
  | "RUNNING"
  | "COMPLETED"
  | "FAILED"
  | "RETRY_SCHEDULED"
  | "SKIPPED"
  | "NO_OP";

export interface SchedulerStatus {
  available: boolean;
  lastHeartbeatAt?: string;
  lastExecutionAt?: string;
  nextScheduledAt?: string;
  activeJobs: number;
  pendingJobs: number;
  failedJobs: number;
  retryCount: number;
  effectiveSystemTime?: string;
  realServerTime?: string;
}

export interface JobExecution {
  jobId: string;
  jobType: string;
  triggerReference?: string;
  status: JobStatus;
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  attemptNumber: number;
  retryCount: number;
  processedCount?: number;
  successCount?: number;
  failureCount?: number;
  sanitizedError?: string;
  nextRetryAt?: string;
}

export type ToolExecutionMode = "real" | "mock" | "simulated";
export type ToolStatus =
  "PROPOSED" | "INVOKED" | "COMPLETED" | "FAILED" | "SIMULATED";

export interface ToolExecution {
  toolExecutionId: string;
  parentTraceId?: string;
  toolName: string;
  triggeringAgent?: string;
  relatedEntityRef?: string;
  mode: ToolExecutionMode;
  status: ToolStatus;
  durationMs?: number;
  executedAt?: string;
  sanitizedRequestSummary?: string;
  sanitizedResultSummary?: string;
  errorCode?: string;
}

export type NotificationStatus =
  | "QUEUED"
  | "SENT"
  | "DELIVERED"
  | "FAILED"
  | "RETRY_SCHEDULED"
  | "SIMULATED"
  | "UNKNOWN";

export interface NotificationDelivery {
  notificationId: string;
  grievanceRef?: string;
  channel: "WEB" | "SMS" | "EMAIL" | "WHATSAPP" | "IVR" | "PUSH";
  purpose: string;
  triggeringEvent?: string;
  attemptedAt?: string;
  providerAcceptedAt?: string;
  deliveredAt?: string;
  status: NotificationStatus;
  retryCount: number;
  mode: "real" | "simulated";
  sanitizedFailureReason?: string;
}

export type AuditActorType =
  | "AI_SYSTEM"
  | "HUMAN_OFFICER"
  | "HUMAN_ADMIN"
  | "SUPER_ADMIN"
  | "SCHEDULER"
  | "CITIZEN"
  | "EXTERNAL_SERVICE";

export interface AuditEvent {
  auditId: string;
  eventTimestamp: string;
  actorType: AuditActorType;
  actorRef?: string;
  actorRole?: string;
  action: string;
  targetEntityType?: string;
  targetEntityRef?: string;
  previousState?: string;
  newState?: string;
  outcome: "SUCCESS" | "FAILURE" | "PARTIAL";
  policyVersion?: string;
  correlationId?: string;
  triggerReference?: string;
  mode?: "real" | "simulated";
}

export interface AuditFilters {
  actorType?: AuditActorType;
  action?: string;
  outcome?: AuditEvent["outcome"];
  dateFrom?: string;
  dateTo?: string;
  entityRef?: string;
  correlationId?: string;
}

export interface SecurityEvent {
  eventRef: string;
  eventType:
    | "PROMPT_INJECTION_BLOCKED"
    | "UNAUTHORIZED_ACCESS"
    | "FORBIDDEN_TRANSITION"
    | "INVALID_POLICY_UPLOAD"
    | "SENSITIVE_ACCESS_RESTRICTION"
    | "TRANSFER_LOOP_REJECTION"
    | "SUSPICIOUS_EVIDENCE"
    | "DUPLICATE_TRIGGER_PREVENTED"
    | "RATE_LIMIT_VIOLATION";
  severity: "INFO" | "WARNING" | "HIGH";
  timestamp: string;
  affectedService?: string;
  sanitizedDescription: string;
  backendResponse?: string;
  requiresReview?: boolean;
}

export interface SafeConfiguration {
  appEnvironment: string;
  backendIntegrationMode: string;
  databaseConfigured: boolean;
  llmProviderConfigured: boolean;
  embeddingProviderConfigured: boolean;
  speechProviderConfigured: boolean;
  telephonyProviderConfigured: boolean;
  whatsappConfigured: boolean;
  emailConfigured: boolean;
  observabilityProviderConfigured: boolean;
  demoClockEnabled: boolean;
}

export interface ObservabilityIntegration {
  providerName?: string;
  status: ComponentStatus;
  projectRef?: string;
  authorizedTraceUrl?: string;
  lastSyncAt?: string;
}

export interface DemoClockState {
  demoEnabled: boolean;
  realServerTime?: string;
  effectiveNow: string;
  offsetSeconds: number;
  lastAdvancedAt?: string;
  lastActor?: string;
  lastEscalationCount?: number;
}

export interface AdvanceClockRequest {
  advancementDays: 1 | 3;
  requestReference?: string;
}

export type EscalationLevel =
  "OFFICER" | "SUPERVISOR" | "SENIOR_OFFICER" | "HUMAN_INTERVENTION_REQUIRED";

export interface EscalationResult {
  grievanceRef?: string;
  workOrderRef?: string;
  originalSubmissionAt: string;
  previousEscalationLevel: EscalationLevel;
  newEscalationLevel: EscalationLevel;
  previousOwner?: string;
  newOwner?: string;
  previousDeadlineAt?: string;
  newDeadlineAt?: string;
  triggerReference: string;
  processedAt: string;
  outcome: "ESCALATED" | "HUMAN_INTERVENTION_REQUIRED" | "NO_OP";
}

export interface AdvanceClockResult {
  simulated: boolean;
  success: boolean;
  message: string;
  errorCode?: string;
  noop?: boolean;
  previousEffectiveTime?: string;
  newEffectiveTime?: string;
  evaluatedGrievances?: number;
  evaluatedWorkOrders?: number;
  processedTriggers?: number;
  newlyEscalated?: number;
  skippedDuplicateTriggers?: number;
  humanInterventionCases?: number;
  notificationAttempts?: number;
  failedProcessingCount?: number;
  escalations: EscalationResult[];
}

export interface DemoClockHistoryEntry {
  advancementRef: string;
  previousEffectiveTime: string;
  newEffectiveTime: string;
  requestedDays: number;
  actor: string;
  processedAt: string;
  escalationCount: number;
  noopCount: number;
  humanInterventionCount: number;
  outcome: "COMPLETED" | "PARTIAL" | "FAILED" | "NO_OP";
  noop?: boolean;
}

export interface SuperAdminDateFilter {
  dateFrom?: string;
  dateTo?: string;
}

export interface SuperAdminApi {
  getSystemHealth(): Promise<SystemHealth>;
  getSystemOverviewMetrics(
    filter?: SuperAdminDateFilter,
  ): Promise<SystemOverviewMetrics>;
  getAgentExecutions(filters?: {
    agentName?: string;
    status?: AgentExecutionStatus;
    dateFrom?: string;
    dateTo?: string;
    grievanceRef?: string;
    traceId?: string;
  }): Promise<AgentExecution[]>;
  getAgentTrace(traceId: string): Promise<AgentTrace | null>;
  getTokenUsage(filter?: SuperAdminDateFilter): Promise<TokenUsageRecord[]>;
  getCostBreakdown(filter?: SuperAdminDateFilter): Promise<CostRecord[]>;
  getCommunicationUsage(
    filter?: SuperAdminDateFilter,
  ): Promise<CommunicationServiceUsage[]>;
  getSchedulerStatus(): Promise<SchedulerStatus>;
  getJobExecutions(filters?: {
    status?: JobStatus;
    jobType?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<JobExecution[]>;
  getToolExecutions(filters?: {
    status?: ToolStatus;
    agentName?: string;
  }): Promise<ToolExecution[]>;
  getNotificationDeliveries(filters?: {
    status?: NotificationStatus;
    channel?: string;
  }): Promise<NotificationDelivery[]>;
  getAuditEvents(filters?: AuditFilters): Promise<AuditEvent[]>;
  getSecurityEvents(): Promise<SecurityEvent[]>;
  getSafeConfiguration(): Promise<SafeConfiguration>;
  getObservabilityIntegration(): Promise<ObservabilityIntegration>;
  getDemoClockState(): Promise<DemoClockState>;
  getDemoClockHistory(): Promise<DemoClockHistoryEntry[]>;
  advanceDemoClock(request: AdvanceClockRequest): Promise<AdvanceClockResult>;
}
