import { renderToStaticMarkup } from "react-dom/server";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { test, expect, beforeEach, afterEach } from "vitest";
import {
  mockSystemHealth,
  mockCostRecords,
  mockSecurityEvents,
  mockSafeConfiguration,
  mockObservabilityIntegration,
  mockDemoClockState,
  mockTokenUsage,
  mockSchedulerStatus,
  mockJobExecutions,
  mockToolExecutions,
  mockNotificationDeliveries,
  mockAuditEvents,
  DEMO_SUBMISSION_AT,
} from "../fixtures/superadmin.fixtures";
import {
  mockAdapter,
  resetMockSuperAdminStore,
  setMockDemoEnabled,
} from "../api/mock";
import { realAdapter } from "../api/real";
import { ServiceHealthCard } from "../components/health/ServiceHealthCard";
import { ConfigurationOverview } from "../components/health/ConfigurationOverview";
import { AgentMetricsPanel } from "../components/observability/AgentMetricsPanel";
import { AgentTraceDetail } from "../components/observability/AgentTraceDetail";
import { TokenUsageChart } from "../components/observability/TokenUsageChart";
import { CostBreakdown } from "../components/observability/CostBreakdown";
import { CommunicationUsage } from "../components/observability/CommunicationUsage";
import { SchedulerStatusCard } from "../components/jobs/SchedulerStatus";
import { ToolExecutionTable } from "../components/jobs/ToolExecutionTable";
import { NotificationDeliveryTable } from "../components/jobs/NotificationDeliveryTable";
import { AuditLogTable } from "../components/audit/AuditLogTable";
import { SecurityEvents } from "../components/audit/SecurityEvents";
import { DemoClockCard } from "../components/demo/DemoClockCard";
import { EscalationResultTable } from "../components/demo/EscalationResultTable";
import { departmentRoutes } from "../../department/routes";
import { citizenRoutes } from "../../citizen/routes";

function render(node: ReactNode): string {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

beforeEach(() => resetMockSuperAdminStore());
afterEach(() => resetMockSuperAdminStore());

// 1. System health status rendering
test("service health cards render correct status text with text labels not colors only", () => {
  const degraded = mockSystemHealth.components.find(
    (c) => c.status === "DEGRADED",
  )!;
  const html = render(<ServiceHealthCard component={degraded} />);
  expect(html).toContain("DEGRADED");
  expect(html).toContain(degraded.name);
});

// 2. Unknown and NOT_CONFIGURED services
test("NOT_CONFIGURED service never shows HEALTHY", () => {
  const notConfigured = mockSystemHealth.components.find(
    (c) => c.status === "NOT_CONFIGURED",
  )!;
  const html = render(<ServiceHealthCard component={notConfigured} />);
  expect(html).toContain("NOT_CONFIGURED");
  expect(html).not.toContain("HEALTHY");
});

test("UNKNOWN service status renders UNKNOWN text", () => {
  const unknown = mockSystemHealth.components.find(
    (c) => c.status === "UNKNOWN",
  )!;
  const html = render(<ServiceHealthCard component={unknown} />);
  expect(html).toContain("UNKNOWN");
});

// 3. Three-agent metrics
test("agent metrics panel renders all three agents", () => {
  const html = render(<AgentMetricsPanel agents={mockSystemHealth.agents} />);
  expect(html).toContain("Intake Agent");
  expect(html).toContain("Decision Agent");
  expect(html).toContain("Verification Agent");
  expect(html).toContain("Invocations:");
});

// 4. Agent execution filtering
test("agent execution filtering by agent name works", async () => {
  const all = await mockAdapter.getAgentExecutions();
  expect(all.length).toBeGreaterThan(0);
  const intakeOnly = await mockAdapter.getAgentExecutions({
    agentName: "Intake",
  });
  expect(intakeOnly.every((e) => e.agentName.includes("Intake"))).toBe(true);
  const failed = await mockAdapter.getAgentExecutions({ status: "FAILED" });
  expect(failed.every((e) => e.status === "FAILED")).toBe(true);
});

// 5. Sanitized trace details
test("trace detail renders only backend-reported stages and no raw prompts", async () => {
  const trace = await mockAdapter.getAgentTrace("TR-003");
  expect(trace).not.toBeNull();
  const html = render(<AgentTraceDetail trace={trace} />);
  expect(html).toContain("Historical RAG retrieval");
  expect(html).toContain("Municipal RAG retrieval");
  expect(html).toContain("AI_SYSTEM");
  expect(html).not.toContain("prompt=");
  expect(html).not.toContain("raw_model_reasoning");
});

test("unknown trace returns null", async () => {
  const trace = await mockAdapter.getAgentTrace("NONEXISTENT");
  expect(trace).toBeNull();
  const html = render(<AgentTraceDetail trace={null} />);
  expect(html).toContain("Select an execution row");
});

// 6. Missing token data renders Unknown not 0
test("token usage chart renders table alternative and handles empty data", () => {
  const html = render(<TokenUsageChart records={[]} />);
  expect(html).toContain("No token usage records");
  const filled = render(<TokenUsageChart records={mockTokenUsage} />);
  expect(filled).toContain("Usage by agent");
  expect(filled).toContain("Intake Agent");
  expect(filled).not.toContain("infer token counts from string length");
});

// 7. Actual versus estimated cost classification
test("cost breakdown shows classification labels for all records", () => {
  const html = render(<CostBreakdown records={mockCostRecords} />);
  expect(html).toContain("unknown");
  expect(html).toContain("estimated");
  expect(html).toContain("not actual billed amount");
  expect(html).toContain("zero");
});

// 8. Currency separation
test("cost records with different currencies are present and not combined", () => {
  const currencies = new Set(
    mockCostRecords.map((r) => r.currency).filter(Boolean),
  );
  expect(currencies.size).toBeGreaterThan(1);
  const html = render(<CostBreakdown records={mockCostRecords} />);
  expect(html).toContain("USD");
  expect(html).toContain("INR");
  expect(html).toContain(
    "Different currencies are shown separately and never combined",
  );
});

// 9. Communication usage with NOT_CONFIGURED service
test("communication usage shows NOT_CONFIGURED for IVR and note text", async () => {
  const ivr = mockSystemHealth.components.find(
    (c) => c.name === "IVR / Telephony",
  )!;
  expect(ivr.status).toBe("NOT_CONFIGURED");
  const { mockCommunicationUsage } =
    await import("../fixtures/superadmin.fixtures");
  const html = render(<CommunicationUsage usage={mockCommunicationUsage} />);
  expect(html).toContain("NOT_CONFIGURED");
  expect(html).toContain("No telephony provider configured");
  expect(html).toContain("Provider acceptance is not guaranteed delivery");
});

// 10. Scheduler status
test("scheduler status card renders all required fields", () => {
  const html = render(<SchedulerStatusCard status={mockSchedulerStatus} />);
  expect(html).toContain("Available");
  expect(html).toContain("Pending jobs");
  expect(html).toContain("Failed jobs");
  expect(html).toContain("Effective system time");
});

// 11. Job failure and retry state
test("job executions have FAILED and RETRY_SCHEDULED entries", () => {
  expect(mockJobExecutions.some((j) => j.status === "FAILED")).toBe(true);
  expect(mockJobExecutions.some((j) => j.status === "RETRY_SCHEDULED")).toBe(
    true,
  );
  const failed = mockJobExecutions.find((j) => j.status === "FAILED");
  expect(failed?.sanitizedError).toBeDefined();
  expect(failed?.nextRetryAt).toBeDefined();
});

// 12. Proposed versus executed tool actions
test("tool execution table distinguishes PROPOSED from COMPLETED and SIMULATED", () => {
  expect(mockToolExecutions.some((t) => t.status === "PROPOSED")).toBe(true);
  expect(mockToolExecutions.some((t) => t.status === "SIMULATED")).toBe(true);
  const html = render(
    <ToolExecutionTable tools={mockToolExecutions} loading={false} />,
  );
  expect(html).toContain("Proposed — not yet executed");
  expect(html).toContain("not a real execution");
  expect(html).toContain("A PROPOSED tool action is not an executed webhook");
});

// 13. Simulated webhook labeling
test("SIMULATED tool execution carries a note that it is not a real operation", () => {
  const simulated = mockToolExecutions.find((t) => t.status === "SIMULATED");
  expect(simulated?.sanitizedResultSummary).toContain("simulated");
});

// 14. Notification delivery distinctions
test("notification deliveries have DELIVERED and FAILED records", () => {
  expect(mockNotificationDeliveries.some((n) => n.status === "DELIVERED")).toBe(
    true,
  );
  expect(mockNotificationDeliveries.some((n) => n.status === "FAILED")).toBe(
    true,
  );
  const failed = mockNotificationDeliveries.find((n) => n.status === "FAILED");
  expect(failed?.sanitizedFailureReason).toBeDefined();
  const html = render(
    <NotificationDeliveryTable
      deliveries={mockNotificationDeliveries}
      loading={false}
    />,
  );
  expect(html).toContain("Provider acceptance is not guaranteed delivery");
  expect(html).not.toContain("@");
});

// 15. Audit actor types
test("audit events represent all core actor types", () => {
  const actorTypes = new Set(mockAuditEvents.map((a) => a.actorType));
  expect(actorTypes).toContain("AI_SYSTEM");
  expect(actorTypes).toContain("HUMAN_ADMIN");
  expect(actorTypes).toContain("SCHEDULER");
  const html = render(
    <AuditLogTable events={mockAuditEvents} loading={false} />,
  );
  expect(html).toContain("AI_SYSTEM");
  expect(html).toContain("HUMAN_ADMIN");
});

// 16. Security event redaction
test("security events contain sanitized descriptions not raw payloads", () => {
  const injection = mockSecurityEvents.find(
    (e) => e.eventType === "PROMPT_INJECTION_BLOCKED",
  );
  expect(injection?.sanitizedDescription).toBeDefined();
  expect(injection?.sanitizedDescription).not.toContain("admin access");
  const html = render(<SecurityEvents events={mockSecurityEvents} />);
  expect(html).toContain("Prompt injection blocked");
  expect(html).toContain("sanitized");
  expect(html).toContain("not confirmed fraud");
});

// 17. Masked configuration
test("configuration overview never exposes secrets and shows configured status", () => {
  const html = render(<ConfigurationOverview config={mockSafeConfiguration} />);
  expect(html).toContain("hackathon-demo");
  expect(html).toContain("Not configured");
  expect(html).toContain("Configuration metadata only");
  expect(html).not.toContain("API_KEY");
  expect(html).not.toContain("sk-");
  expect(mockSafeConfiguration.databaseConfigured).toBe(true);
  expect(mockSafeConfiguration.llmProviderConfigured).toBe(false);
});

// 18. External observability not configured
test("observability integration status is NOT_CONFIGURED and returns no fake URL", () => {
  expect(mockObservabilityIntegration.status).toBe("NOT_CONFIGURED");
  expect(mockObservabilityIntegration.authorizedTraceUrl).toBeUndefined();
  expect(mockObservabilityIntegration.providerName).toBeUndefined();
});

// 19. Demo clock authorization check
test("advancing the clock when demo is disabled returns a rejection", async () => {
  setMockDemoEnabled(false);
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(result.success).toBe(false);
  expect(result.errorCode).toBe("DEMO_DISABLED");
});

// 20. Demo clock disabled state: buttons absent
test("DemoClockCard renders no advance buttons when demoEnabled is false", () => {
  const html = render(
    <DemoClockCard
      state={{ ...mockDemoClockState, demoEnabled: false }}
      onAdvance1Day={() => undefined}
      onAdvance3Days={() => undefined}
    />,
  );
  expect(html).not.toContain("Advance +1 day");
  expect(html).not.toContain("Advance +3 days");
  expect(html).toContain("disabled");
});

// 21. Demo clock enabled state: buttons present
test("DemoClockCard renders advance buttons when demoEnabled is true", () => {
  const html = render(
    <DemoClockCard
      state={{ ...mockDemoClockState, demoEnabled: true }}
      onAdvance1Day={() => undefined}
      onAdvance3Days={() => undefined}
    />,
  );
  expect(html).toContain("Advance +1 day");
  expect(html).toContain("Advance +3 days");
});

// 22. Pending request duplicate-click prevention (state test)
test("mock store tracks processed triggers and prevents duplicate processing", async () => {
  const first = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(first.success).toBe(true);
  expect(first.noop).toBeFalsy();
  const replay = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(replay.success).toBe(true);
  expect(replay.noop).toBe(true);
  expect(replay.skippedDuplicateTriggers).toBe(1);
  expect(replay.newlyEscalated).toBe(0);
});

// 23. Officer-to-supervisor escalation (+1 day)
test("+1 day advancement escalates from OFFICER to SUPERVISOR with correct metadata", async () => {
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(result.success).toBe(true);
  expect(result.escalations.length).toBe(1);
  const esc = result.escalations[0];
  expect(esc.previousEscalationLevel).toBe("OFFICER");
  expect(esc.newEscalationLevel).toBe("SUPERVISOR");
  expect(esc.outcome).toBe("ESCALATED");
  expect(esc.previousOwner).toContain("Officer");
  expect(esc.newOwner).toContain("Supervisor");
});

// 24. Supervisor-to-senior escalation (+3 days)
test("+3 day advancement includes a SENIOR_OFFICER escalation", async () => {
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 3 });
  expect(result.success).toBe(true);
  const seniorEsc = result.escalations.find(
    (e) => e.newEscalationLevel === "SENIOR_OFFICER",
  );
  expect(seniorEsc).toBeDefined();
  expect(seniorEsc?.previousEscalationLevel).toBe("SUPERVISOR");
});

// 25. Senior-level human intervention
test("+3 day advancement also creates a HUMAN_INTERVENTION_REQUIRED record", async () => {
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 3 });
  const humanInt = result.escalations.find(
    (e) => e.outcome === "HUMAN_INTERVENTION_REQUIRED",
  );
  expect(humanInt).toBeDefined();
  expect(humanInt?.newEscalationLevel).toBe("HUMAN_INTERVENTION_REQUIRED");
  const html = render(
    <EscalationResultTable escalations={result.escalations} />,
  );
  expect(html).toContain("HUMAN_INTERVENTION_REQUIRED");
});

// 26. Original submission date preservation
test("escalation results preserve the original submission date unchanged", async () => {
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  for (const esc of result.escalations) {
    expect(esc.originalSubmissionAt).toBe(DEMO_SUBMISSION_AT);
  }
  const html = render(
    <EscalationResultTable escalations={result.escalations} />,
  );
  expect(html).toContain("Original submission (preserved)");
});

// 27. Previous deadline preservation
test("escalation results record both previous and new deadlines", async () => {
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  const esc = result.escalations[0];
  expect(esc.previousDeadlineAt).toBeDefined();
  expect(esc.newDeadlineAt).toBeDefined();
  expect(esc.previousDeadlineAt).not.toBe(esc.newDeadlineAt);
  const html = render(
    <EscalationResultTable escalations={result.escalations} />,
  );
  expect(html).toContain("Previous deadline");
  expect(html).toContain("New deadline");
});

// 28. Duplicate trigger no-op
test("replay of trigger ref appends a no-op entry to history", async () => {
  await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  const history = await mockAdapter.getDemoClockHistory();
  expect(history.some((h) => h.noop === true)).toBe(true);
  expect(history.some((h) => h.noopCount === 1)).toBe(true);
});

// 29. Clock advancement failure (demo disabled)
test("clock advancement failure returns simulated: true", async () => {
  setMockDemoEnabled(false);
  const result = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(result.simulated).toBe(true);
  expect(result.success).toBe(false);
});

// 30. Mock mutation labeling
test("all clock advancements carry simulated: true", async () => {
  const success = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(success.simulated).toBe(true);
  const replay = await mockAdapter.advanceDemoClock({ advancementDays: 1 });
  expect(replay.simulated).toBe(true);
});

// 31. Real adapter failure without mock fallback
test("real adapter rejects all methods with pending-contract errors", async () => {
  await expect(realAdapter.getSystemHealth()).rejects.toThrow(
    /pending backend contract/,
  );
  await expect(
    realAdapter.advanceDemoClock({ advancementDays: 1 }),
  ).rejects.toThrow(/pending backend contract/);
  await expect(realAdapter.getAuditEvents()).rejects.toThrow(
    /never falls back to mock data/,
  );
  await expect(realAdapter.getAgentExecutions()).rejects.toThrow(
    /pending backend contract/,
  );
});

// 32. Existing route regression
test("department and citizen routes are unmodified by Phase 05", () => {
  expect(departmentRoutes.some((r) => r.path === "/department")).toBe(true);
  expect(citizenRoutes.some((r) => r.path === "/citizen")).toBe(true);
});
