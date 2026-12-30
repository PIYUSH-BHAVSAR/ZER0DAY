import type {
  ActionResult,
  DepartmentApi,
  DepartmentDirectoryItem,
  DepartmentOverview,
  EvidenceRecord,
  EvidenceReviewActionRequest,
  EvidenceReviewResult,
  EvidenceStage,
  EvidenceSubmissionRequest,
  EvidenceSubmissionResult,
  EvidenceWorkspaceData,
  HumanReviewItem,
  PaginatedResponse,
  ProgressUpdateRequest,
  ResolutionReportRequest,
  ResolutionReportResult,
  TransferRequest,
  WorkOrderDetail,
  WorkOrderSummary,
} from "./contracts";
import {
  mockDepartmentOverview,
  mockDepartments,
  mockReviewItems,
  mockWorkOrderDetails,
  mockWorkOrders,
} from "../fixtures/department.fixtures";
import { mockEvidenceWorkspaces } from "../fixtures/evidence.fixtures";
import {
  isOfficerEvidenceStage,
  validateEvidenceFile,
} from "../utils/evidenceValidation";
import { applyWorkOrderFilters } from "../utils/filters";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_DELAY_MS = 400;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

interface MockStore {
  workOrders: WorkOrderSummary[];
  details: Record<string, WorkOrderDetail>;
  reviews: HumanReviewItem[];
  departments: DepartmentDirectoryItem[];
  evidence: Record<string, EvidenceWorkspaceData>;
}

function freshStore(): MockStore {
  return {
    workOrders: clone(mockWorkOrders),
    details: clone(mockWorkOrderDetails),
    reviews: clone(mockReviewItems),
    departments: clone(mockDepartments),
    evidence: clone(mockEvidenceWorkspaces),
  };
}

let store: MockStore = freshStore();

/** Restores fixture state — used by tests and never exposed in real mode. */
export function resetMockDepartmentStore(): void {
  store = freshStore();
}

function simulated(
  success: boolean,
  message: string,
  extra?: { errorCode?: string; correlationId?: string },
): ActionResult {
  return {
    simulated: true,
    success,
    message,
    correlationId:
      extra?.correlationId ?? `demo-${Math.floor(Math.random() * 1_000_000)}`,
    errorCode: extra?.errorCode,
  };
}

function syncDetailSummary(detail: WorkOrderDetail): void {
  detail.workOrder =
    store.workOrders.find((wo) => wo.id === detail.workOrder.id) ??
    detail.workOrder;
}

function appendActivity(
  detail: WorkOrderDetail,
  title: string,
  actorName: string,
  description: string,
): void {
  detail.activity.push({
    id: `act-mock-${detail.workOrder.id}-${detail.activity.length + 1}`,
    title,
    actorType: "HUMAN",
    actorName,
    timestamp: "2026-12-15T07:30:00Z",
    description,
  });
}

const PROGRESS_ALLOWED: Record<string, string[]> = {
  IN_PROGRESS: ["EVIDENCE_REVIEW", "COMPLETED"],
  EVIDENCE_REVIEW: ["COMPLETED", "EVIDENCE_REVIEW"],
  READY: ["IN_PROGRESS"],
};

export const mockAdapter: DepartmentApi = {
  async getDepartmentOverview(): Promise<DepartmentOverview> {
    await delay(MOCK_DELAY_MS);
    return clone(mockDepartmentOverview);
  },

  async getWorkOrders(filters): Promise<PaginatedResponse<WorkOrderSummary>> {
    await delay(MOCK_DELAY_MS);
    const items = applyWorkOrderFilters(store.workOrders, filters ?? {});
    const pageSize = filters?.pageSize ?? 50;
    const page = filters?.page ?? 1;
    const start = (page - 1) * pageSize;
    return {
      items: clone(items.slice(start, start + pageSize)),
      total: items.length,
      page,
      pageSize,
    };
  },

  async getWorkOrderDetail(id): Promise<WorkOrderDetail> {
    await delay(MOCK_DELAY_MS);
    const detail = store.details[id];
    if (!detail) throw new Error(`Work order ${id} not found`);
    return clone(detail);
  },

  async getDepartments(): Promise<DepartmentDirectoryItem[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.departments);
  },

  async getHumanReviewQueue(): Promise<HumanReviewItem[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.reviews);
  },

  async startWorkOrder(id): Promise<ActionResult> {
    await delay(MOCK_DELAY_MS);
    const wo = store.workOrders.find((w) => w.id === id);
    if (!wo) {
      return simulated(false, `Simulated rejection: ${id} not found`, {
        errorCode: "NOT_FOUND",
      });
    }
    // Scenario K — deterministic simulated backend mutation failure.
    if (id === "WO-008") {
      return simulated(
        false,
        "Simulated backend mutation failure — no state was changed.",
        { errorCode: "BACKEND_ERROR" },
      );
    }
    if (!wo.allowedActions.includes("START")) {
      return simulated(
        false,
        "Simulated rejection: start is not an allowed action for this work order.",
        { errorCode: "NOT_PERMITTED" },
      );
    }
    wo.status = "IN_PROGRESS";
    wo.allowedActions = ["UPDATE_PROGRESS", "SUBMIT_EVIDENCE"];
    const detail = store.details[id];
    if (detail) {
      syncDetailSummary(detail);
      appendActivity(
        detail,
        "Work started",
        "Demo Officer (simulated)",
        "Status moved to IN_PROGRESS by a simulated mock action.",
      );
    }
    return simulated(
      true,
      "Simulated start accepted — no real backend mutation occurred.",
    );
  },

  async updateWorkOrderProgress(
    id,
    request: ProgressUpdateRequest,
  ): Promise<ActionResult> {
    await delay(MOCK_DELAY_MS);
    const wo = store.workOrders.find((w) => w.id === id);
    if (!wo) {
      return simulated(false, `Simulated rejection: ${id} not found`, {
        errorCode: "NOT_FOUND",
      });
    }
    if (!wo.allowedActions.includes("UPDATE_PROGRESS")) {
      return simulated(
        false,
        "Simulated rejection: progress update is not permitted for this work order.",
        { errorCode: "NOT_PERMITTED" },
      );
    }
    if (!request.note.trim()) {
      return simulated(
        false,
        "Simulated rejection: a progress note is required.",
        {
          errorCode: "MISSING_REASON",
        },
      );
    }
    const allowed = PROGRESS_ALLOWED[wo.status] ?? [];
    if (!allowed.includes(request.status)) {
      return simulated(
        false,
        `Simulated rejection: transition ${wo.status} → ${request.status} is not allowed.`,
        { errorCode: "INVALID_TRANSITION" },
      );
    }
    wo.status = request.status;
    if (request.status === "COMPLETED") {
      wo.allowedActions = [];
    }
    const detail = store.details[id];
    if (detail) {
      syncDetailSummary(detail);
      appendActivity(
        detail,
        "Progress updated",
        "Demo Officer (simulated)",
        `Status moved to ${request.status}. Note: ${request.note}`,
      );
    }
    return simulated(
      true,
      "Simulated progress update accepted — grievance remains open until citizen confirmation.",
    );
  },

  async transferWorkOrder(id, request: TransferRequest): Promise<ActionResult> {
    await delay(MOCK_DELAY_MS);
    const detail = store.details[id];
    const wo = store.workOrders.find((w) => w.id === id);
    if (!detail || !wo) {
      return simulated(false, `Simulated rejection: ${id} not found`, {
        errorCode: "NOT_FOUND",
      });
    }
    if (!wo.allowedActions.includes("TRANSFER")) {
      return simulated(
        false,
        "Simulated rejection: transfer is not permitted for this work order.",
        { errorCode: "UNAUTHORIZED" },
      );
    }
    if (!request.reason.trim()) {
      return simulated(
        false,
        "Simulated rejection: a transfer reason is required.",
        {
          errorCode: "MISSING_REASON",
        },
      );
    }
    const destination = store.departments.find(
      (d) => d.departmentId === request.destinationDepartmentId,
    );
    if (!destination || destination.departmentId === wo.departmentId) {
      return simulated(
        false,
        "Simulated rejection: invalid destination department.",
        {
          errorCode: "INVALID_DESTINATION",
        },
      );
    }
    // Scenario F — A → B → A loop rejection, judged from transfer history.
    const loopBack = detail.transfers.find(
      (t) =>
        t.outcome === "COMPLETED" &&
        t.fromDepartment === destination.departmentName &&
        t.toDepartment === wo.departmentName,
    );
    if (loopBack) {
      detail.transfers.push({
        id: `tr-mock-${detail.transfers.length + 1}`,
        fromDepartment: wo.departmentName,
        toDepartment: destination.departmentName,
        actor: "Demo Officer (simulated)",
        reason: request.reason,
        occurredAt: "2026-12-15T07:45:00Z",
        outcome: "REJECTED",
        rejectionCode: "TRANSFER_LOOP_DETECTED",
      });
      return simulated(
        false,
        "Simulated rejection: transfer loop detected (A → B → A). The work order stays with its current department.",
        { errorCode: "TRANSFER_LOOP_DETECTED" },
      );
    }
    const previousDepartment = wo.departmentName;
    wo.departmentId = destination.departmentId;
    wo.departmentName = destination.departmentName;
    detail.transfers.push({
      id: `tr-mock-${detail.transfers.length + 1}`,
      fromDepartment: previousDepartment,
      toDepartment: destination.departmentName,
      actor: "Demo Officer (simulated)",
      reason: request.reason,
      occurredAt: "2026-12-15T07:45:00Z",
      outcome: "COMPLETED",
    });
    syncDetailSummary(detail);
    appendActivity(
      detail,
      "Department transferred",
      "Demo Officer (simulated)",
      `${previousDepartment} → ${destination.departmentName}. Reason: ${request.reason}`,
    );
    return simulated(
      true,
      "Simulated transfer accepted — no real backend mutation occurred.",
    );
  },

  async requestHumanReview(id, reason): Promise<ActionResult> {
    await delay(MOCK_DELAY_MS);
    const wo = store.workOrders.find((w) => w.id === id);
    if (!wo) {
      return simulated(false, `Simulated rejection: ${id} not found`, {
        errorCode: "NOT_FOUND",
      });
    }
    if (!wo.allowedActions.includes("REQUEST_HUMAN_REVIEW")) {
      return simulated(
        false,
        "Simulated rejection: human review cannot be requested for this work order.",
        { errorCode: "NOT_PERMITTED" },
      );
    }
    store.reviews.push({
      reviewId: `REV-MOCK-${store.reviews.length + 1}`,
      workOrderId: id,
      grievanceRef: wo.grievanceId,
      reasonCode: "CATEGORY_UNCERTAIN",
      reason,
      priority: wo.priority,
      requestedAt: "2026-12-15T07:50:00Z",
      assignedReviewer: "Supervisor (demo)",
      allowedReviewActions: ["APPROVE_ROUTING", "REQUEST_INFO"],
    });
    return simulated(
      true,
      "Simulated review request queued — rejecting the AI recommendation will not reject the citizen's grievance.",
    );
  },

  async getEvidenceWorkspace(workOrderId): Promise<EvidenceWorkspaceData> {
    await delay(MOCK_DELAY_MS);
    const workspace = store.evidence[workOrderId];
    if (!workspace) {
      throw new Error(`Evidence workspace for ${workOrderId} not found`);
    }
    return clone(workspace);
  },

  async submitEvidence(
    request: EvidenceSubmissionRequest,
  ): Promise<EvidenceSubmissionResult> {
    await delay(MOCK_DELAY_MS);
    const workspace = store.evidence[request.workOrderId];
    if (!workspace) {
      return simulated(
        false,
        `Simulated rejection: no evidence workspace for ${request.workOrderId}.`,
        { errorCode: "NOT_FOUND" },
      );
    }
    if (!isOfficerEvidenceStage(request.stage)) {
      return simulated(
        false,
        "Simulated rejection: citizen verification evidence is read-only for officers.",
        { errorCode: "STAGE_NOT_PERMITTED" },
      );
    }
    if (request.payloadKind === "invalid-format") {
      return simulated(
        false,
        "Simulated validation failure: unsupported image format or size beyond the provisional demonstration limit.",
        { errorCode: "VALIDATION_ERROR" },
      );
    }
    const fileCheck = validateEvidenceFile({
      name: request.fileName,
      sizeKb: request.fileSizeKb,
      type: request.fileType,
    });
    if (!fileCheck.valid) {
      return simulated(
        false,
        `Simulated validation failure: ${fileCheck.errors.join(" ")}`,
        {
          errorCode: "VALIDATION_ERROR",
        },
      );
    }
    if (request.payloadKind === "backend-failure") {
      return simulated(
        false,
        "Simulated backend submission failure — the evidence was not stored.",
        { errorCode: "BACKEND_ERROR" },
      );
    }

    const stage = request.stage as Exclude<
      EvidenceStage,
      "CITIZEN_VERIFICATION"
    >;
    const evidenceId = `EVD-${request.workOrderId.slice(3)}-${stage === "BEFORE" ? "B" : "A"}${(workspace.beforeRecords.length + workspace.afterRecords.length + 1).toString().padStart(2, "0")}`;
    const serverReceiptAt = "2026-12-15T08:00:00Z";
    const record: EvidenceRecord = {
      evidenceId,
      workOrderRef: request.workOrderId,
      grievanceRef: workspace.grievanceRef,
      metadata: {
        stage,
        captureSource: request.captureSource,
        uploaderRole: "DEPARTMENT_OFFICER",
        uploaderRef: "Demo Officer",
        deviceCapturedAt: request.deviceCapturedAt,
        fileSelectedAt: request.fileSelectedAt,
        gpsCapturedAt: request.location?.capturedAt,
        location: request.location,
        serverReceiptAt,
        fileName: request.fileName,
        fileSizeKb: request.fileSizeKb,
        fileType: request.fileType,
        note: request.note,
      },
      previewUrl: `demo://evidence/${evidenceId}`,
      previewAvailable: true,
      verificationState: "PENDING",
    };
    if (stage === "BEFORE") {
      workspace.beforeRecords.unshift(record);
    } else {
      workspace.afterRecords.unshift(record);
    }
    workspace.pendingVerification.push(record);
    workspace.history.unshift({
      evidenceRef: evidenceId,
      stage,
      submittedAt: serverReceiptAt,
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "PENDING",
      auditNote: "Simulated AI_SYSTEM verification pending.",
    });
    for (const additional of workspace.additionalEvidenceRequests) {
      additional.fulfilled = true;
    }
    return {
      ...simulated(
        true,
        "Simulated evidence submission recorded — private storage, verification pending.",
      ),
      evidenceId,
      serverReceiptAt,
    };
  },

  async submitEvidenceReview(
    evidenceId: string,
    request: EvidenceReviewActionRequest,
  ): Promise<EvidenceReviewResult> {
    await delay(MOCK_DELAY_MS);
    const workspaces = Object.values(store.evidence);
    const lists: EvidenceRecord[][] = workspaces.flatMap((w) => [
      w.beforeRecords,
      w.afterRecords,
      w.citizenRecords,
      w.pendingVerification,
    ]);
    const record = lists.flat().find((r) => r.evidenceId === evidenceId);
    if (!record) {
      return {
        simulated: true,
        success: false,
        message: `Simulated rejection: evidence ${evidenceId} not found.`,
        errorCode: "NOT_FOUND",
      };
    }
    if (
      request.action === "ACCEPT_ASSESSMENT" &&
      record.metadata.uploaderRole === "DEPARTMENT_OFFICER" &&
      record.metadata.uploaderRef === "Demo Officer"
    ) {
      return {
        simulated: true,
        success: false,
        message:
          "Simulated rejection: an officer cannot approve their own submitted evidence.",
        errorCode: "NOT_PERMITTED",
      };
    }
    if (
      request.action === "REJECT_INSUFFICIENT_EVIDENCE" &&
      !request.reason?.trim()
    ) {
      return {
        simulated: true,
        success: false,
        message:
          "Simulated rejection: a reason is required to reject evidence.",
        errorCode: "MISSING_REASON",
      };
    }
    if (request.action === "ACCEPT_ASSESSMENT") {
      record.verificationState = "SUPPORTED";
      return {
        simulated: true,
        success: true,
        message: "Simulated assessment acceptance recorded.",
      };
    }
    if (request.action === "REFER_HUMAN_REVIEW") {
      record.verificationState = "HUMAN_REVIEW_REQUIRED";
      return {
        simulated: true,
        success: true,
        message: "Simulated referral to authorized human review recorded.",
      };
    }
    if (request.action === "REJECT_INSUFFICIENT_EVIDENCE") {
      record.verificationState = "NEEDS_MORE_EVIDENCE";
      return {
        simulated: true,
        success: true,
        message:
          "Simulated evidence rejection recorded — the citizen's grievance remains open.",
      };
    }
    const workspace = workspaces.find(
      (w) => w.workOrderRef === record.workOrderRef,
    );
    workspace?.additionalEvidenceRequests.unshift({
      requestId: `REQ-${record.workOrderRef}-${workspace.additionalEvidenceRequests.length + 1}`,
      reason: request.reason ?? "Additional evidence requested.",
      requestedAt: "2026-12-15T08:10:00Z",
      requestedBy: "Demo Officer (simulated)",
      fulfilled: false,
    });
    return {
      simulated: true,
      success: true,
      message: "Simulated additional-evidence request recorded.",
    };
  },

  async requestAdditionalEvidence(
    workOrderId: string,
    reason: string,
  ): Promise<EvidenceReviewResult> {
    await delay(MOCK_DELAY_MS);
    const workspace = store.evidence[workOrderId];
    if (!workspace) {
      return {
        simulated: true,
        success: false,
        message: `Simulated rejection: no evidence workspace for ${workOrderId}.`,
        errorCode: "NOT_FOUND",
      };
    }
    if (!reason.trim()) {
      return {
        simulated: true,
        success: false,
        message: "Simulated rejection: a reason is required.",
        errorCode: "MISSING_REASON",
      };
    }
    workspace.additionalEvidenceRequests.unshift({
      requestId: `REQ-${workOrderId}-${workspace.additionalEvidenceRequests.length + 1}`,
      reason,
      requestedAt: "2026-12-15T08:12:00Z",
      requestedBy: "Demo Officer (simulated)",
      fulfilled: false,
    });
    return {
      simulated: true,
      success: true,
      message: "Simulated additional-evidence request recorded.",
    };
  },

  async reportResolution(
    workOrderId: string,
    request: ResolutionReportRequest,
  ): Promise<ResolutionReportResult> {
    await delay(MOCK_DELAY_MS);
    const workspace = store.evidence[workOrderId];
    if (!workspace) {
      return simulated(
        false,
        `Simulated rejection: unknown work order ${workOrderId}.`,
        {
          errorCode: "NOT_FOUND",
        },
      );
    }
    const eligibility = workspace.resolutionEligibility;
    if (!eligibility.permitted) {
      return simulated(
        false,
        `Simulated rejection: resolution reporting is blocked. Blockers: ${eligibility.blockers.join("; ") || "requirements not met"}.`,
        { errorCode: "RESOLUTION_BLOCKED" },
      );
    }
    if (!request.summary.trim()) {
      return simulated(
        false,
        "Simulated rejection: a resolution summary is required.",
        {
          errorCode: "MISSING_REASON",
        },
      );
    }
    eligibility.permitted = false;
    eligibility.alreadyReported = true;
    eligibility.awaitingCitizenConfirmation = true;
    eligibility.blockers = ["Resolution already reported"];
    workspace.history.unshift({
      evidenceRef: `${workOrderId}-RESOLUTION`,
      stage: "AFTER",
      submittedAt: "2026-12-15T08:15:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: workspace.latestAssessment?.state ?? "NOT_SUBMITTED",
      auditNote:
        "Resolution reported (simulated) — awaiting citizen confirmation.",
    });
    return {
      ...simulated(
        true,
        "Simulated resolution report recorded — the grievance stays open until the citizen confirms and backend policy gates pass.",
      ),
      reportedAt: "2026-12-15T08:15:00Z",
      grievanceStatusAfter: "AWAITING_CITIZEN_CONFIRMATION",
    };
  },
};
