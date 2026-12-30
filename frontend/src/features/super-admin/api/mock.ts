import type {
  AdvanceClockRequest,
  AdvanceClockResult,
  AuditEvent,
  AuditFilters,
  CommunicationServiceUsage,
  CostRecord,
  DemoClockHistoryEntry,
  DemoClockState,
  EscalationLevel,
  EscalationResult,
  JobExecution,
  NotificationDelivery,
  ObservabilityIntegration,
  SafeConfiguration,
  SchedulerStatus,
  SecurityEvent,
  SuperAdminApi,
  SystemHealth,
  SystemOverviewMetrics,
  TokenUsageRecord,
  ToolExecution,
} from "./contracts";
import {
  DEMO_BASELINE_DEADLINE,
  DEMO_GRIEVANCE_REF,
  DEMO_INITIAL_EFFECTIVE_TIME,
  DEMO_SUBMISSION_AT,
  DEMO_TRIGGER_1,
  DEMO_TRIGGER_2,
  DEMO_WORK_ORDER_REF,
  mockAgentExecutions,
  mockAgentTrace,
  mockAuditEvents,
  mockCommunicationUsage,
  mockCostRecords,
  mockDemoClockHistory,
  mockDemoClockState,
  mockJobExecutions,
  mockNotificationDeliveries,
  mockObservabilityIntegration,
  mockSafeConfiguration,
  mockSchedulerStatus,
  mockSecurityEvents,
  mockSystemHealth,
  mockSystemOverview,
  mockTokenUsage,
  mockToolExecutions,
} from "../fixtures/superadmin.fixtures";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_DELAY_MS = 400;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function simulated(
  success: boolean,
  message: string,
  extra?: { errorCode?: string; noop?: boolean },
): AdvanceClockResult {
  return {
    simulated: true,
    success,
    message,
    errorCode: extra?.errorCode,
    noop: extra?.noop,
    escalations: [],
  };
}

function addDaysISO(isoString: string, days: number): string {
  const ms = new Date(isoString).getTime() + days * 24 * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}

interface MockClockStore {
  state: DemoClockState;
  history: DemoClockHistoryEntry[];
  processedTriggers: Set<string>;
  advancementCounter: number;
}

function freshClockStore(): MockClockStore {
  return {
    state: clone(mockDemoClockState),
    history: clone(mockDemoClockHistory),
    processedTriggers: new Set(),
    advancementCounter: 0,
  };
}

let clockStore: MockClockStore = freshClockStore();

export function resetMockSuperAdminStore(): void {
  clockStore = freshClockStore();
}

export function setMockDemoEnabled(enabled: boolean): void {
  clockStore.state.demoEnabled = enabled;
}

function buildEscalationResult(
  triggerRef: string,
  fromLevel: EscalationLevel,
  toLevel: EscalationLevel,
  fromOwner: string,
  toOwner: string,
  fromDeadline: string,
  newDeadline: string,
  effectiveNow: string,
): EscalationResult {
  return {
    grievanceRef: DEMO_GRIEVANCE_REF,
    workOrderRef: DEMO_WORK_ORDER_REF,
    originalSubmissionAt: DEMO_SUBMISSION_AT,
    previousEscalationLevel: fromLevel,
    newEscalationLevel: toLevel,
    previousOwner: fromOwner,
    newOwner: toOwner,
    previousDeadlineAt: fromDeadline,
    newDeadlineAt: newDeadline,
    triggerReference: triggerRef,
    processedAt: effectiveNow,
    outcome:
      toLevel === "HUMAN_INTERVENTION_REQUIRED"
        ? "HUMAN_INTERVENTION_REQUIRED"
        : "ESCALATED",
  };
}

export const mockAdapter: SuperAdminApi = {
  async getSystemHealth(): Promise<SystemHealth> {
    await delay(MOCK_DELAY_MS);
    return clone(mockSystemHealth);
  },

  async getSystemOverviewMetrics(): Promise<SystemOverviewMetrics> {
    await delay(MOCK_DELAY_MS);
    return clone(mockSystemOverview);
  },

  async getAgentExecutions(filters): Promise<typeof mockAgentExecutions> {
    await delay(MOCK_DELAY_MS);
    let results = clone(mockAgentExecutions);
    if (filters?.agentName) {
      results = results.filter((e) =>
        e.agentName.toLowerCase().includes(filters.agentName!.toLowerCase()),
      );
    }
    if (filters?.status) {
      results = results.filter((e) => e.status === filters.status);
    }
    if (filters?.grievanceRef) {
      results = results.filter((e) => e.grievanceRef === filters.grievanceRef);
    }
    if (filters?.traceId) {
      results = results.filter((e) => e.traceId === filters.traceId);
    }
    return results;
  },

  async getAgentTrace(traceId) {
    await delay(MOCK_DELAY_MS);
    if (traceId === mockAgentTrace.traceId) return clone(mockAgentTrace);
    return null;
  },

  async getTokenUsage(): Promise<TokenUsageRecord[]> {
    await delay(MOCK_DELAY_MS);
    return clone(mockTokenUsage);
  },

  async getCostBreakdown(): Promise<CostRecord[]> {
    await delay(MOCK_DELAY_MS);
    return clone(mockCostRecords);
  },

  async getCommunicationUsage(): Promise<CommunicationServiceUsage[]> {
    await delay(MOCK_DELAY_MS);
    return clone(mockCommunicationUsage);
  },

  async getSchedulerStatus(): Promise<SchedulerStatus> {
    await delay(MOCK_DELAY_MS);
    const s = clone(mockSchedulerStatus);
    s.effectiveSystemTime = clockStore.state.effectiveNow;
    return s;
  },

  async getJobExecutions(filters): Promise<JobExecution[]> {
    await delay(MOCK_DELAY_MS);
    let results = clone(mockJobExecutions);
    if (filters?.status) {
      results = results.filter((j) => j.status === filters.status);
    }
    if (filters?.jobType) {
      results = results.filter((j) => j.jobType.includes(filters.jobType!));
    }
    return results;
  },

  async getToolExecutions(filters): Promise<ToolExecution[]> {
    await delay(MOCK_DELAY_MS);
    let results = clone(mockToolExecutions);
    if (filters?.status) {
      results = results.filter((t) => t.status === filters.status);
    }
    return results;
  },

  async getNotificationDeliveries(filters): Promise<NotificationDelivery[]> {
    await delay(MOCK_DELAY_MS);
    let results = clone(mockNotificationDeliveries);
    if (filters?.status) {
      results = results.filter((n) => n.status === filters.status);
    }
    if (filters?.channel) {
      results = results.filter((n) => n.channel === filters.channel);
    }
    return results;
  },

  async getAuditEvents(filters?: AuditFilters): Promise<AuditEvent[]> {
    await delay(MOCK_DELAY_MS);
    let results = clone(mockAuditEvents);
    if (filters?.actorType) {
      results = results.filter((a) => a.actorType === filters.actorType);
    }
    if (filters?.outcome) {
      results = results.filter((a) => a.outcome === filters.outcome);
    }
    return results;
  },

  async getSecurityEvents(): Promise<SecurityEvent[]> {
    await delay(MOCK_DELAY_MS);
    return clone(mockSecurityEvents);
  },

  async getSafeConfiguration(): Promise<SafeConfiguration> {
    await delay(MOCK_DELAY_MS);
    return clone(mockSafeConfiguration);
  },

  async getObservabilityIntegration(): Promise<ObservabilityIntegration> {
    await delay(MOCK_DELAY_MS);
    return clone(mockObservabilityIntegration);
  },

  async getDemoClockState(): Promise<DemoClockState> {
    await delay(MOCK_DELAY_MS);
    return clone(clockStore.state);
  },

  async getDemoClockHistory(): Promise<DemoClockHistoryEntry[]> {
    await delay(MOCK_DELAY_MS);
    return clone(clockStore.history);
  },

  async advanceDemoClock(
    request: AdvanceClockRequest,
  ): Promise<AdvanceClockResult> {
    await delay(MOCK_DELAY_MS);

    if (!clockStore.state.demoEnabled) {
      return simulated(
        false,
        "Simulated rejection: demo clock is disabled. Enable demo mode in backend configuration.",
        { errorCode: "DEMO_DISABLED" },
      );
    }

    clockStore.advancementCounter += 1;
    const advRef = `ADV-${String(clockStore.advancementCounter).padStart(3, "0")}`;
    const triggerRef =
      request.advancementDays === 1 ? DEMO_TRIGGER_1 : DEMO_TRIGGER_2;
    const prevTime = clockStore.state.effectiveNow;
    const newTime = addDaysISO(prevTime, request.advancementDays);

    const isReplay = clockStore.processedTriggers.has(triggerRef);

    const historyEntry: DemoClockHistoryEntry = {
      advancementRef: advRef,
      previousEffectiveTime: prevTime,
      newEffectiveTime: newTime,
      requestedDays: request.advancementDays,
      actor: "Super Admin (demo, simulated)",
      processedAt: newTime,
      escalationCount: 0,
      noopCount: 0,
      humanInterventionCount: 0,
      outcome: "NO_OP",
      noop: false,
    };

    if (isReplay) {
      clockStore.state.effectiveNow = newTime;
      historyEntry.noopCount = 1;
      historyEntry.noop = true;
      clockStore.history.unshift(historyEntry);
      return {
        simulated: true,
        success: true,
        message:
          "Simulated no-op: this escalation trigger was already processed. Advancing the clock a second time can legitimately create new eligible events.",
        noop: true,
        previousEffectiveTime: prevTime,
        newEffectiveTime: newTime,
        processedTriggers: 0,
        newlyEscalated: 0,
        skippedDuplicateTriggers: 1,
        humanInterventionCases: 0,
        evaluatedGrievances: 1,
        evaluatedWorkOrders: 1,
        escalations: [],
      };
    }

    clockStore.processedTriggers.add(triggerRef);
    clockStore.state.effectiveNow = newTime;
    clockStore.state.lastAdvancedAt = newTime;
    clockStore.state.offsetSeconds += request.advancementDays * 24 * 60 * 60;
    clockStore.state.lastActor = "Super Admin (demo, simulated)";

    let escalations: EscalationResult[] = [];

    if (request.advancementDays === 1) {
      // P — officer → supervisor escalation
      const supervisorDeadline = addDaysISO(DEMO_BASELINE_DEADLINE, 2);
      escalations = [
        buildEscalationResult(
          triggerRef,
          "OFFICER",
          "SUPERVISOR",
          "Demo Officer",
          "Supervisor (demo, simulated)",
          DEMO_BASELINE_DEADLINE,
          supervisorDeadline,
          newTime,
        ),
      ];
      historyEntry.escalationCount = 1;
      historyEntry.outcome = "COMPLETED";
    } else {
      // Q + R — supervisor → senior, then mandatory human intervention
      const prevEffective = addDaysISO(DEMO_INITIAL_EFFECTIVE_TIME, 1);
      const isSupervisorPresent =
        clockStore.history.some((h) => h.requestedDays === 1 && !h.noop) ||
        prevTime !== DEMO_INITIAL_EFFECTIVE_TIME;
      const supervisorDeadline = addDaysISO(DEMO_BASELINE_DEADLINE, 2);
      const seniorDeadline = addDaysISO(supervisorDeadline, 3);
      void prevEffective;
      escalations = [
        buildEscalationResult(
          `${triggerRef}-senior`,
          "SUPERVISOR",
          "SENIOR_OFFICER",
          "Supervisor (demo, simulated)",
          "Senior Officer (demo, simulated)",
          supervisorDeadline,
          seniorDeadline,
          newTime,
        ),
        buildEscalationResult(
          `${triggerRef}-human`,
          "SENIOR_OFFICER",
          "HUMAN_INTERVENTION_REQUIRED",
          "Senior Officer (demo, simulated)",
          "Mandatory human reviewer (demo)",
          seniorDeadline,
          addDaysISO(seniorDeadline, 2),
          newTime,
        ),
      ];
      void isSupervisorPresent;
      historyEntry.escalationCount = 1;
      historyEntry.humanInterventionCount = 1;
      historyEntry.outcome = "COMPLETED";
    }

    clockStore.state.lastEscalationCount = escalations.filter(
      (e) => e.outcome !== "NO_OP",
    ).length;
    clockStore.history.unshift(historyEntry);

    return {
      simulated: true,
      success: true,
      message: `Simulated clock advancement: +${request.advancementDays} day(s). ${escalations.length} escalation(s) processed.`,
      previousEffectiveTime: prevTime,
      newEffectiveTime: newTime,
      evaluatedGrievances: 1,
      evaluatedWorkOrders: 1,
      processedTriggers: escalations.length,
      newlyEscalated: escalations.filter((e) => e.outcome === "ESCALATED")
        .length,
      skippedDuplicateTriggers: 0,
      humanInterventionCases: escalations.filter(
        (e) => e.outcome === "HUMAN_INTERVENTION_REQUIRED",
      ).length,
      notificationAttempts: escalations.length,
      failedProcessingCount: 0,
      escalations,
    };
  },
};
