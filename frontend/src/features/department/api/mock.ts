import type {
  ActionResult,
  DepartmentApi,
  DepartmentDirectoryItem,
  DepartmentOverview,
  HumanReviewItem,
  PaginatedResponse,
  ProgressUpdateRequest,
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
}

function freshStore(): MockStore {
  return {
    workOrders: clone(mockWorkOrders),
    details: clone(mockWorkOrderDetails),
    reviews: clone(mockReviewItems),
    departments: clone(mockDepartments),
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
};
