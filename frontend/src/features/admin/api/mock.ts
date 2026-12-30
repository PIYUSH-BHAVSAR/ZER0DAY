import type {
  ActionResult,
  AdminAnalytics,
  AdminAnalyticsFilters,
  AdminApi,
  AdminReviewItem,
  CategoryMasterEntry,
  DynamicFieldDefinition,
  EscalationRecord,
  Hotspot,
  HotspotFilters,
  PolicyApplyRequest,
  PolicyApplyResult,
  PolicyChange,
  PolicyHistoryEntry,
  PolicyImpactPreview,
  PolicyValidationRequest,
  PolicyValidationResult,
  PolicyVersion,
  ReviewActionRequest,
  SLAConfiguration,
  SLAConfigurationUpdate,
} from "./contracts";
import {
  mockActivePolicyV1,
  mockAdminReviews,
  mockAnalyticsDataset,
  mockBottlenecks,
  mockCategoryMasterV1,
  mockCategoryMasterV2Addition,
  mockDynamicFieldsV1,
  mockDynamicFieldsV2Addition,
  mockEscalations,
  mockHotspots,
  mockPolicyAppliedHistoryEntry,
  mockPolicyChanges,
  mockPolicyHistoryV1,
  mockPolicyImpact,
  mockSLAConfigurations,
} from "../fixtures/admin.fixtures";
import { applyHotspotFilters, buildAdminAnalytics } from "../utils/analytics";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const MOCK_DELAY_MS = 400;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function simulated(
  success: boolean,
  message: string,
  extra?: { errorCode?: string },
): ActionResult {
  return {
    simulated: true,
    success,
    message,
    correlationId: `demo-admin-${Math.floor(Math.random() * 1_000_000)}`,
    errorCode: extra?.errorCode,
  };
}

interface StoredPreview {
  previewReference: string;
  baseVersion: string;
  proposedVersion: string;
  changes: PolicyChange[];
  impact: PolicyImpactPreview;
  applied: boolean;
}

interface MockStore {
  activePolicy: PolicyVersion;
  categoryMaster: CategoryMasterEntry[];
  dynamicFields: DynamicFieldDefinition[];
  policyHistory: PolicyHistoryEntry[];
  reviews: AdminReviewItem[];
  slaConfigurations: SLAConfiguration[];
  escalations: EscalationRecord[];
  hotspots: Hotspot[];
  previews: StoredPreview[];
  previewCounter: number;
}

function freshStore(): MockStore {
  return {
    activePolicy: clone(mockActivePolicyV1),
    categoryMaster: clone(mockCategoryMasterV1),
    dynamicFields: clone(mockDynamicFieldsV1),
    policyHistory: clone(mockPolicyHistoryV1),
    reviews: clone(mockAdminReviews),
    slaConfigurations: clone(mockSLAConfigurations),
    escalations: clone(mockEscalations),
    hotspots: clone(mockHotspots),
    previews: [],
    previewCounter: 0,
  };
}

let store: MockStore = freshStore();

/** Restores fixture state — used by tests and unavailable in real mode. */
export function resetMockAdminStore(): void {
  store = freshStore();
}

const INVALID_SCHEMA_RESULT: PolicyValidationResult = {
  valid: false,
  errors: [
    {
      code: "MISSING_REQUIRED_FIELD",
      message:
        "Row 4 is missing the required responsible_department_id column.",
    },
    {
      code: "DUPLICATE_CATEGORY",
      message: "Category CAT-WS-01 is defined twice in the submitted file.",
      categoryId: "CAT-WS-01",
    },
    {
      code: "INVALID_SLA_VALUE",
      message: "sla_days must be a positive number; received 0 for CAT-SN-01.",
      categoryId: "CAT-SN-01",
    },
  ],
  warnings: [
    "Column 'policy_note_v2' is not supported by the current importer.",
  ],
};

const UNKNOWN_DEPARTMENT_RESULT: PolicyValidationResult = {
  valid: false,
  errors: [
    {
      code: "UNKNOWN_DEPARTMENT_REF",
      message:
        "Department reference 'dept-099' does not exist in the directory.",
    },
  ],
  warnings: [],
};

export const mockAdapter: AdminApi = {
  async getAdminAnalytics(
    filters?: AdminAnalyticsFilters,
  ): Promise<AdminAnalytics> {
    await delay(MOCK_DELAY_MS);
    return buildAdminAnalytics(
      mockAnalyticsDataset,
      filters ?? {},
      clone(mockBottlenecks),
    );
  },

  async getAdminReviews(): Promise<AdminReviewItem[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.reviews);
  },

  async submitReviewDecision(
    reviewId: string,
    request: ReviewActionRequest,
  ): Promise<ActionResult> {
    await delay(MOCK_DELAY_MS);
    const review = store.reviews.find((r) => r.reviewId === reviewId);
    if (!review) {
      return simulated(
        false,
        `Simulated rejection: review ${reviewId} not found.`,
        {
          errorCode: "NOT_FOUND",
        },
      );
    }
    // Scenario Q — deterministic simulated backend mutation failure.
    if (reviewId === "REV-A5") {
      return simulated(
        false,
        "Simulated backend mutation failure — the review remains pending.",
        { errorCode: "BACKEND_ERROR" },
      );
    }
    if (review.allowedActions.length === 0) {
      return simulated(
        false,
        "Simulated rejection: no review actions are permitted for this item.",
        { errorCode: "NOT_PERMITTED" },
      );
    }
    if (!review.allowedActions.includes(request.action)) {
      return simulated(
        false,
        `Simulated rejection: action ${request.action} is not permitted for ${reviewId}.`,
        { errorCode: "NOT_PERMITTED" },
      );
    }
    review.reviewStatus = "COMPLETED";
    const grievanceNote =
      request.action === "REJECT_PROPOSAL"
        ? " The AI proposal was rejected, but the citizen's grievance remains open."
        : "";
    return simulated(
      true,
      `Simulated review decision recorded (${request.action.replace(/_/g, " ")}).${grievanceNote}`,
    );
  },

  async getActivePolicy(): Promise<PolicyVersion> {
    await delay(MOCK_DELAY_MS);
    return clone(store.activePolicy);
  },

  async getCategoryMaster(): Promise<CategoryMasterEntry[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.categoryMaster);
  },

  async getDynamicFieldDefinitions(): Promise<DynamicFieldDefinition[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.dynamicFields);
  },

  async validatePolicyUpdate(
    request: PolicyValidationRequest,
  ): Promise<PolicyValidationResult> {
    await delay(MOCK_DELAY_MS);
    if (request.payloadKind === "invalid-schema") {
      return clone(INVALID_SCHEMA_RESULT);
    }
    if (request.payloadKind === "unknown-department") {
      return clone(UNKNOWN_DEPARTMENT_RESULT);
    }
    store.previewCounter += 1;
    const preview: StoredPreview = {
      previewReference: `preview-${store.previewCounter}`,
      baseVersion: store.activePolicy.version,
      proposedVersion: "policy-v2",
      changes: clone(mockPolicyChanges),
      impact: clone(mockPolicyImpact),
      applied: false,
    };
    store.previews.push(preview);
    return {
      valid: true,
      proposedVersion: preview.proposedVersion,
      checksum: "demo-checksum-v2",
      previewReference: preview.previewReference,
      errors: [],
      warnings: [
        "Two open grievances will require the newly required affected_households field before reconfirmation.",
      ],
    };
  },

  async getPolicyChangePreview(previewReference: string) {
    await delay(MOCK_DELAY_MS);
    const preview = store.previews.find(
      (p) => p.previewReference === previewReference,
    );
    if (!preview) {
      throw new Error(
        "Unknown preview reference — validate the policy update again.",
      );
    }
    return { changes: clone(preview.changes), impact: clone(preview.impact) };
  },

  async applyPolicyUpdate(
    request: PolicyApplyRequest,
  ): Promise<PolicyApplyResult> {
    await delay(MOCK_DELAY_MS);
    const preview = store.previews.find(
      (p) => p.previewReference === request.previewReference,
    );
    if (!preview) {
      return {
        ...simulated(
          false,
          "Simulated rejection: unknown preview reference — validate the update first.",
          { errorCode: "UNKNOWN_PREVIEW" },
        ),
      };
    }
    if (preview.applied) {
      return {
        ...simulated(
          true,
          "Simulated no-op: this policy update was already applied. The active version is unchanged.",
        ),
        appliedVersion: store.activePolicy.version,
        noop: true,
      };
    }
    if (preview.baseVersion !== store.activePolicy.version) {
      return {
        ...simulated(
          false,
          "Simulated rejection: stale preview — the active policy changed since validation. Revalidate before applying.",
          { errorCode: "STALE_PREVIEW" },
        ),
      };
    }

    // Apply the synthetic v2 policy to the mock store.
    store.activePolicy = {
      version: preview.proposedVersion,
      effectiveAt: "2026-12-15T08:00:00Z",
      checksum: "demo-checksum-v2",
      categoryCount: store.categoryMaster.length + 1,
      changeSummary: mockPolicyAppliedHistoryEntry.changeSummary,
    };
    for (const entry of store.categoryMaster) {
      entry.policyVersion = preview.proposedVersion;
      if (entry.categoryId === "CAT-WS-01") {
        entry.slaDays = 5;
        entry.defaultPriority = "URGENT";
      }
      if (entry.categoryId === "CAT-DR-01") {
        entry.responsibleDepartmentId = "dept-004";
        entry.responsibleDepartmentName = "Sanitation";
      }
      if (entry.categoryId === "CAT-PW-01") {
        entry.autoResolutionEligible = false;
      }
    }
    const addition = clone(mockCategoryMasterV2Addition);
    store.categoryMaster.push(addition);
    store.dynamicFields.push(clone(mockDynamicFieldsV2Addition));
    store.policyHistory.push(clone(mockPolicyAppliedHistoryEntry));
    preview.applied = true;

    return {
      ...simulated(
        true,
        "Simulated policy application recorded — category master refetched from the mock store without a restart.",
      ),
      appliedVersion: store.activePolicy.version,
      reconciliation: clone(mockPolicyAppliedHistoryEntry.reconciliation),
    };
  },

  async getPolicyHistory(): Promise<PolicyHistoryEntry[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.policyHistory);
  },

  async getSLAConfiguration(): Promise<SLAConfiguration[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.slaConfigurations);
  },

  async updateSLAConfiguration(
    update: SLAConfigurationUpdate,
  ): Promise<ActionResult> {
    await delay(MOCK_DELAY_MS);
    const positive = [
      update.initialSlaDays,
      update.supervisorEscalationDays,
      update.seniorOfficerEscalationDays,
    ].every((n) => Number.isFinite(n) && n > 0);
    if (!positive) {
      return simulated(
        false,
        "Simulated rejection: SLA and escalation durations must be positive numbers.",
        { errorCode: "INVALID_VALUE" },
      );
    }
    const config = store.slaConfigurations.find(
      (c) => c.categoryOrScope === update.categoryOrScope,
    );
    if (!config) {
      return simulated(
        false,
        "Simulated rejection: unknown SLA configuration scope.",
        {
          errorCode: "NOT_FOUND",
        },
      );
    }
    config.initialSlaDays = update.initialSlaDays;
    config.supervisorEscalationDays = update.supervisorEscalationDays;
    config.seniorOfficerEscalationDays = update.seniorOfficerEscalationDays;
    config.effectiveAt = "2026-12-15T08:30:00Z";
    config.lastUpdatedActor = "Admin (demo, simulated)";
    config.history.push({
      initialSlaDays: update.initialSlaDays,
      supervisorEscalationDays: update.supervisorEscalationDays,
      seniorOfficerEscalationDays: update.seniorOfficerEscalationDays,
      effectiveAt: config.effectiveAt,
      actor: config.lastUpdatedActor,
    });
    return simulated(
      true,
      "Simulated SLA configuration update recorded. Whether this affects existing cases is pending the backend contract.",
    );
  },

  async getEscalations(): Promise<EscalationRecord[]> {
    await delay(MOCK_DELAY_MS);
    return clone(store.escalations);
  },

  async getHotspots(filters?: HotspotFilters): Promise<Hotspot[]> {
    await delay(MOCK_DELAY_MS);
    return clone(applyHotspotFilters(store.hotspots, filters ?? {}));
  },
};
