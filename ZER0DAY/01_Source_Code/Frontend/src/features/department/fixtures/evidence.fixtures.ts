import type {
  EvidenceRecord,
  EvidenceWorkspaceData,
  ResolutionEligibility,
} from "../api/contracts";

function officerRecord(
  evidenceId: string,
  workOrderRef: string,
  stage: "BEFORE" | "AFTER",
  overrides: Partial<EvidenceRecord> = {},
): EvidenceRecord {
  const base: EvidenceRecord = {
    evidenceId,
    workOrderRef,
    metadata: {
      stage,
      captureSource: "CAMERA",
      uploaderRole: "DEPARTMENT_OFFICER",
      uploaderRef: "Demo Officer",
      deviceCapturedAt: "2026-12-14T05:45:00Z",
      serverReceiptAt: "2026-12-14T05:46:00Z",
      fileName: `${evidenceId.toLowerCase()}.jpg`,
      fileSizeKb: 812,
      fileType: "image/jpeg",
      location: {
        latitude: 19.138,
        longitude: 77.321,
        accuracyMeters: 14,
        capturedAt: "2026-12-14T05:45:05Z",
        source: "SYNTHETIC_MOCK",
      },
      gpsCapturedAt: "2026-12-14T05:45:05Z",
    },
    previewUrl: `demo://evidence/${evidenceId}`,
    previewAvailable: true,
    verificationState: "SUPPORTED",
  };
  const record: EvidenceRecord = { ...base, ...overrides };
  record.metadata = { ...base.metadata, ...(overrides.metadata ?? {}) };
  return record;
}

const baseEligibility: ResolutionEligibility = {
  permitted: false,
  blockers: ["Evidence submission incomplete"],
  dependenciesOutstanding: [],
  humanApprovalsOutstanding: [],
  requiredEvidenceComplete: false,
  supportedEvidence: false,
};

/** Scenario A + R — supported before/after with multiple historical submissions. */
const workspaceWO001: EvidenceWorkspaceData = {
  workOrderRef: "WO-001",
  grievanceRef: "GRV-101",
  workOrderStatus: "IN_PROGRESS",
  requirements: {
    physicalEvidenceRequired: true,
    beforeRequired: true,
    afterRequired: true,
    citizenBeforeAvailable: false,
    locationMetadataRequired: true,
    alternativeEvidenceAllowed: true,
    humanApprovalMandatory: false,
    stages: ["BEFORE", "AFTER"],
    policyVersion: "policy-v1 (synthetic)",
  },
  beforeRecords: [
    officerRecord("EVD-001-B1", "WO-001", "BEFORE", {
      verificationState: "SUPPORTED",
    }),
  ],
  afterRecords: [
    officerRecord("EVD-001-A1", "WO-001", "AFTER", {
      verificationState: "SUPPORTED",
    }),
    officerRecord("EVD-001-A0", "WO-001", "AFTER", {
      verificationState: "NEEDS_MORE_EVIDENCE",
    }),
  ],
  citizenRecords: [],
  pendingVerification: [],
  latestAssessment: {
    verificationRef: "VER-001",
    state: "SUPPORTED",
    assessedEvidenceRefs: ["EVD-001-B1", "EVD-001-A1"],
    visibleChangeExplanation:
      "The after photograph shows a replaced pipeline segment and reinstated surface where the earlier photograph showed escaping water.",
    repairConsistency:
      "Visible change is consistent with the reported pipeline repair.",
    confidence: 0.81,
    uncertainty:
      "Advisory assessment only — image comparison cannot conclusively prove the repair.",
    concerns: [],
    recommendedNextAction: "Report resolution for human confirmation workflow.",
    humanReviewRequired: false,
    assessedAt: "2026-12-15T06:20:00Z",
    checks: [
      {
        kind: "EXACT_IMAGE_REUSE",
        result: "PASSED",
        detail:
          "No SHA-256 duplicate found among prior evidence (simulated check).",
      },
      {
        kind: "PERCEPTUAL_SIMILARITY",
        result: "PASSED",
        detail: "Before and after images are visually distinct scenes.",
        score: 0.12,
      },
      {
        kind: "LOCATION_CONSISTENCY",
        result: "PASSED",
        detail: "Reported location is within the expected broad work area.",
        distanceMeters: 60,
        accuracyMeters: 14,
      },
      {
        kind: "TIMESTAMP_CONSISTENCY",
        result: "PASSED",
        detail:
          "After capture follows before capture and precedes server receipt.",
      },
      {
        kind: "VISUAL_REPAIR_CONSISTENCY",
        result: "PASSED",
        detail: "Visible changes align with the reported repair scope.",
      },
    ],
  },
  additionalEvidenceRequests: [],
  history: [
    {
      evidenceRef: "EVD-001-B1",
      stage: "BEFORE",
      submittedAt: "2026-12-14T05:46:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "SUPPORTED",
    },
    {
      evidenceRef: "EVD-001-A0",
      stage: "AFTER",
      submittedAt: "2026-12-14T09:01:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "NEEDS_MORE_EVIDENCE",
      previousAssessmentState: "NEEDS_MORE_EVIDENCE",
      humanReviewOutcome: "Superseded — additional photograph requested.",
    },
    {
      evidenceRef: "EVD-001-A1",
      stage: "AFTER",
      submittedAt: "2026-12-15T06:11:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "SUPPORTED",
      previousAssessmentState: "SUPPORTED",
      auditNote: "AI_SYSTEM assessment recorded (simulated).",
    },
  ],
  resolutionEligibility: {
    ...baseEligibility,
    permitted: true,
    blockers: [],
    requiredEvidenceComplete: true,
    supportedEvidence: true,
  },
};

/** Scenarios B, C, D, G — reuse, crop similarity, location mismatch, timestamp order. */
const workspaceWO003: EvidenceWorkspaceData = {
  workOrderRef: "WO-003",
  grievanceRef: "GRV-103",
  workOrderStatus: "IN_PROGRESS",
  requirements: {
    physicalEvidenceRequired: true,
    beforeRequired: true,
    afterRequired: true,
    citizenBeforeAvailable: true,
    locationMetadataRequired: true,
    alternativeEvidenceAllowed: false,
    humanApprovalMandatory: true,
    stages: ["BEFORE", "AFTER"],
    policyVersion: "policy-v1 (synthetic)",
  },
  beforeRecords: [],
  afterRecords: [
    officerRecord("EVD-003-A1", "WO-003", "AFTER", {
      verificationState: "HUMAN_REVIEW_REQUIRED",
    }),
  ],
  citizenRecords: [
    {
      evidenceId: "EVD-003-C1",
      workOrderRef: "WO-003",
      grievanceRef: "GRV-103",
      metadata: {
        stage: "CITIZEN_VERIFICATION",
        captureSource: "FILE_UPLOAD",
        uploaderRole: "CITIZEN",
        deviceCapturedAt: undefined,
        fileSelectedAt: "2026-12-04T10:05:00Z",
        serverReceiptAt: "2026-12-04T10:06:00Z",
        fileName: "citizen-before.jpg",
        fileSizeKb: 540,
        fileType: "image/jpeg",
        note: "Citizen-submitted before photograph (read-only for officers).",
      },
      previewUrl: "demo://evidence/EVD-003-C1",
      previewAvailable: true,
      verificationState: "NOT_SUBMITTED",
    },
  ],
  pendingVerification: [],
  latestAssessment: {
    verificationRef: "VER-003",
    state: "HUMAN_REVIEW_REQUIRED",
    assessedEvidenceRefs: ["EVD-003-C1", "EVD-003-A1"],
    visibleChangeExplanation:
      "The submitted after image closely matches the citizen before photograph with a shifted crop.",
    repairConsistency:
      "Visual evidence is unclear and may not show a completed repair.",
    confidence: 0.38,
    uncertainty:
      "Signals are advisory — suspicious evidence is not confirmed fraud.",
    concerns: [
      "After image appears to reuse the citizen before photograph.",
      "Reported location is outside the expected work area.",
      "After-capture timestamp precedes the server receipt of the before evidence.",
    ],
    recommendedNextAction:
      "Request additional evidence and refer for authorized human review.",
    humanReviewRequired: true,
    assessedAt: "2026-12-15T07:05:00Z",
    checks: [
      {
        kind: "EXACT_IMAGE_REUSE",
        result: "FAILED",
        detail:
          "SHA-256 hash of the after image matches prior evidence EVD-003-C1 (simulated check).",
        relatedEvidenceRef: "EVD-003-C1",
      },
      {
        kind: "PERCEPTUAL_SIMILARITY",
        result: "WARNING",
        detail:
          "Perceptual similarity suggests a reused or cropped copy of the before photograph.",
        score: 0.93,
      },
      {
        kind: "LOCATION_CONSISTENCY",
        result: "FAILED",
        detail:
          "Reported evidence location is about 4.2 km from the expected work area scope.",
        distanceMeters: 4200,
        accuracyMeters: 18,
      },
      {
        kind: "TIMESTAMP_CONSISTENCY",
        result: "WARNING",
        detail:
          "Unexpected timestamp order: after-capture time precedes the before-evidence server receipt.",
      },
      {
        kind: "VISUAL_REPAIR_CONSISTENCY",
        result: "WARNING",
        detail: "Insufficient visible change to confirm the reported repair.",
      },
    ],
  },
  additionalEvidenceRequests: [],
  history: [
    {
      evidenceRef: "EVD-003-C1",
      stage: "CITIZEN_VERIFICATION",
      submittedAt: "2026-12-04T10:06:00Z",
      uploaderRole: "CITIZEN",
      verificationState: "NOT_SUBMITTED",
    },
    {
      evidenceRef: "EVD-003-A1",
      stage: "AFTER",
      submittedAt: "2026-12-15T07:04:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "HUMAN_REVIEW_REQUIRED",
      auditNote: "AI_SYSTEM assessment requested human review (simulated).",
    },
  ],
  resolutionEligibility: {
    ...baseEligibility,
    blockers: ["Evidence verification requires human review"],
    humanApprovalsOutstanding: ["Authorized reviewer decision pending"],
  },
};

/** Scenarios H, I, L — unclear evidence, additional evidence request, self-approval rejection. */
const workspaceWO004: EvidenceWorkspaceData = {
  workOrderRef: "WO-004",
  grievanceRef: "GRV-104",
  workOrderStatus: "EVIDENCE_REVIEW",
  requirements: {
    physicalEvidenceRequired: true,
    beforeRequired: true,
    afterRequired: true,
    citizenBeforeAvailable: false,
    locationMetadataRequired: true,
    alternativeEvidenceAllowed: true,
    humanApprovalMandatory: true,
    stages: ["BEFORE", "AFTER"],
    policyVersion: "policy-v1 (synthetic)",
  },
  beforeRecords: [
    officerRecord("EVD-004-B1", "WO-004", "BEFORE", {
      verificationState: "PENDING",
    }),
  ],
  afterRecords: [
    officerRecord("EVD-004-A1", "WO-004", "AFTER", {
      verificationState: "NEEDS_MORE_EVIDENCE",
      metadata: {
        stage: "AFTER",
        captureSource: "FILE_UPLOAD",
        uploaderRole: "DEPARTMENT_OFFICER",
        uploaderRef: "Demo Officer",
        deviceCapturedAt: undefined,
        fileSelectedAt: "2026-12-13T08:30:00Z",
        serverReceiptAt: "2026-12-13T08:31:00Z",
        fileName: "overflow-after.jpg",
        fileSizeKb: 980,
        fileType: "image/jpeg",
        location: {
          permissionDenied: true,
          source: "DEVICE_GPS",
          capturedAt: undefined,
        },
      },
    }),
  ],
  citizenRecords: [],
  pendingVerification: [
    officerRecord("EVD-004-A1", "WO-004", "AFTER", {
      verificationState: "NEEDS_MORE_EVIDENCE",
      metadata: {
        stage: "AFTER",
        captureSource: "FILE_UPLOAD",
        uploaderRole: "DEPARTMENT_OFFICER",
        fileSelectedAt: "2026-12-13T08:30:00Z",
        serverReceiptAt: "2026-12-13T08:31:00Z",
        location: { permissionDenied: true, source: "DEVICE_GPS" },
      },
    }),
  ],
  latestAssessment: {
    verificationRef: "VER-004",
    state: "NEEDS_MORE_EVIDENCE",
    assessedEvidenceRefs: ["EVD-004-B1", "EVD-004-A1"],
    visibleChangeExplanation:
      "Lighting differences make the visible change between photographs unclear.",
    repairConsistency:
      "Insufficient visual evidence to support the reported cleanup.",
    confidence: 0.44,
    uncertainty:
      "Advisory assessment — unclear imagery is not evidence of misconduct.",
    concerns: [
      "Uploaded photograph lacks device capture metadata and location.",
    ],
    recommendedNextAction:
      "Request additional daytime photographs with location consent.",
    humanReviewRequired: true,
    assessedAt: "2026-12-13T09:00:00Z",
    checks: [
      {
        kind: "EXACT_IMAGE_REUSE",
        result: "PASSED",
        detail: "No exact duplicate detected (simulated check).",
      },
      {
        kind: "PERCEPTUAL_SIMILARITY",
        result: "NOT_CHECKED",
        detail: "Perceptual comparison skipped for the unclear pair.",
      },
      {
        kind: "LOCATION_CONSISTENCY",
        result: "UNKNOWN",
        detail:
          "Location permission was denied — no device coordinates available.",
      },
      {
        kind: "TIMESTAMP_CONSISTENCY",
        result: "UNKNOWN",
        detail: "Original capture time unknown for the uploaded file.",
      },
      {
        kind: "VISUAL_REPAIR_CONSISTENCY",
        result: "WARNING",
        detail: "Unclear visual evidence — human review recommended.",
      },
    ],
  },
  additionalEvidenceRequests: [
    {
      requestId: "REQ-004-1",
      reason: "Daytime after-photograph with location consent required.",
      requestedAt: "2026-12-13T09:05:00Z",
      requestedBy: "Verification Agent (simulated)",
      fulfilled: false,
    },
  ],
  history: [
    {
      evidenceRef: "EVD-004-B1",
      stage: "BEFORE",
      submittedAt: "2026-12-12T06:00:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "PENDING",
    },
    {
      evidenceRef: "EVD-004-A1",
      stage: "AFTER",
      submittedAt: "2026-12-13T08:31:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "NEEDS_MORE_EVIDENCE",
      auditNote: "Additional evidence requested (simulated).",
    },
  ],
  resolutionEligibility: {
    ...baseEligibility,
    blockers: ["Additional evidence still outstanding"],
    humanApprovalsOutstanding: ["Authorized reviewer decision pending"],
  },
};

/** Scenario N — resolution already reported, awaiting citizen confirmation, grievance preserved. */
const workspaceWO005: EvidenceWorkspaceData = {
  workOrderRef: "WO-005",
  grievanceRef: "GRV-105",
  workOrderStatus: "IN_PROGRESS",
  requirements: {
    physicalEvidenceRequired: true,
    beforeRequired: true,
    afterRequired: true,
    citizenBeforeAvailable: true,
    locationMetadataRequired: false,
    alternativeEvidenceAllowed: true,
    humanApprovalMandatory: false,
    stages: ["BEFORE", "AFTER"],
    policyVersion: "policy-v1 (synthetic)",
  },
  beforeRecords: [
    officerRecord("EVD-005-B1", "WO-005", "BEFORE", {
      verificationState: "SUPPORTED",
    }),
  ],
  afterRecords: [
    officerRecord("EVD-005-A1", "WO-005", "AFTER", {
      verificationState: "SUPPORTED",
    }),
  ],
  citizenRecords: [],
  pendingVerification: [],
  latestAssessment: {
    verificationRef: "VER-005",
    state: "SUPPORTED",
    assessedEvidenceRefs: ["EVD-005-B1", "EVD-005-A1"],
    visibleChangeExplanation:
      "After photograph shows filled potholes consistent with the reported repair.",
    repairConsistency: "Visible change matches the reported road repair.",
    confidence: 0.77,
    uncertainty: "Advisory assessment only.",
    concerns: [],
    recommendedNextAction: "Await citizen confirmation.",
    humanReviewRequired: false,
    assessedAt: "2026-12-12T07:00:00Z",
    checks: [
      {
        kind: "EXACT_IMAGE_REUSE",
        result: "PASSED",
        detail: "No duplicate detected (simulated).",
      },
      {
        kind: "PERCEPTUAL_SIMILARITY",
        result: "PASSED",
        detail: "Distinct scenes.",
        score: 0.2,
      },
      {
        kind: "LOCATION_CONSISTENCY",
        result: "NOT_CHECKED",
        detail: "Location metadata not required for this category.",
      },
      {
        kind: "TIMESTAMP_CONSISTENCY",
        result: "PASSED",
        detail: "Capture order is plausible.",
      },
      {
        kind: "VISUAL_REPAIR_CONSISTENCY",
        result: "PASSED",
        detail: "Repair visible.",
      },
    ],
  },
  additionalEvidenceRequests: [],
  history: [
    {
      evidenceRef: "EVD-005-B1",
      stage: "BEFORE",
      submittedAt: "2026-12-11T06:00:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "SUPPORTED",
    },
    {
      evidenceRef: "EVD-005-A1",
      stage: "AFTER",
      submittedAt: "2026-12-12T06:30:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "SUPPORTED",
      humanReviewOutcome: "Accepted by authorized reviewer (simulated).",
    },
  ],
  resolutionEligibility: {
    ...baseEligibility,
    permitted: false,
    blockers: ["Resolution already reported"],
    requiredEvidenceComplete: true,
    supportedEvidence: true,
    awaitingCitizenConfirmation: true,
    alreadyReported: true,
  },
};

/** Scenario P — informational grievance without physical evidence requirement. */
const workspaceWO006: EvidenceWorkspaceData = {
  workOrderRef: "WO-006",
  grievanceRef: "GRV-106",
  workOrderStatus: "READY",
  requirements: {
    physicalEvidenceRequired: false,
    beforeRequired: false,
    afterRequired: false,
    citizenBeforeAvailable: false,
    locationMetadataRequired: false,
    alternativeEvidenceAllowed: true,
    humanApprovalMandatory: true,
    stages: [],
    policyVersion: undefined,
  },
  beforeRecords: [],
  afterRecords: [],
  citizenRecords: [],
  pendingVerification: [],
  latestAssessment: undefined,
  additionalEvidenceRequests: [],
  history: [],
  resolutionEligibility: {
    ...baseEligibility,
    blockers: ["Informational grievance — physical evidence not applicable"],
    dependenciesOutstanding: [],
  },
};

/** Scenarios O, Q — citizen before evidence read-only and an expired private preview. */
const workspaceWO002: EvidenceWorkspaceData = {
  workOrderRef: "WO-002",
  grievanceRef: "GRV-102",
  workOrderStatus: "BLOCKED",
  requirements: {
    physicalEvidenceRequired: true,
    beforeRequired: true,
    afterRequired: true,
    citizenBeforeAvailable: true,
    locationMetadataRequired: true,
    alternativeEvidenceAllowed: true,
    humanApprovalMandatory: false,
    stages: ["BEFORE", "AFTER"],
    policyVersion: "policy-v1 (synthetic)",
  },
  beforeRecords: [
    officerRecord("EVD-002-B1", "WO-002", "BEFORE", {
      previewAvailable: false,
      previewUrl: "demo://evidence/EVD-002-B1?expired",
      verificationState: "PENDING",
      metadata: {
        stage: "BEFORE",
        captureSource: "CAMERA",
        uploaderRole: "DEPARTMENT_OFFICER",
        uploaderRef: "Suresh Patil",
        deviceCapturedAt: "2026-12-12T05:40:00Z",
        serverReceiptAt: "2026-12-12T05:41:00Z",
      },
    }),
  ],
  afterRecords: [],
  citizenRecords: [
    {
      evidenceId: "EVD-002-C1",
      workOrderRef: "WO-002",
      grievanceRef: "GRV-102",
      metadata: {
        stage: "CITIZEN_VERIFICATION",
        captureSource: "FILE_UPLOAD",
        uploaderRole: "CITIZEN",
        fileSelectedAt: "2026-12-02T06:20:00Z",
        serverReceiptAt: "2026-12-02T06:21:00Z",
        fileName: "citizen-road.jpg",
        fileSizeKb: 466,
        fileType: "image/jpeg",
        note: "Citizen-submitted before photograph — authorized officer reuse permitted.",
      },
      previewUrl: "demo://evidence/EVD-002-C1",
      previewAvailable: true,
      verificationState: "NOT_SUBMITTED",
    },
  ],
  pendingVerification: [
    officerRecord("EVD-002-B1", "WO-002", "BEFORE", {
      previewAvailable: false,
      previewUrl: "demo://evidence/EVD-002-B1?expired",
      verificationState: "PENDING",
    }),
  ],
  latestAssessment: undefined,
  additionalEvidenceRequests: [],
  history: [
    {
      evidenceRef: "EVD-002-C1",
      stage: "CITIZEN_VERIFICATION",
      submittedAt: "2026-12-02T06:21:00Z",
      uploaderRole: "CITIZEN",
      verificationState: "NOT_SUBMITTED",
    },
    {
      evidenceRef: "EVD-002-B1",
      stage: "BEFORE",
      submittedAt: "2026-12-12T05:41:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "PENDING",
      auditNote:
        "Preview reference expired — authorized re-retrieval required.",
    },
  ],
  resolutionEligibility: {
    ...baseEligibility,
    blockers: [
      "After evidence not submitted",
      "Prerequisite work order WO-001 incomplete",
    ],
    dependenciesOutstanding: ["WO-001"],
  },
};

/** Scenario M — supported evidence but unfinished mandatory dependency. */
const workspaceWO007: EvidenceWorkspaceData = {
  workOrderRef: "WO-007",
  grievanceRef: "GRV-107",
  workOrderStatus: "BLOCKED",
  requirements: {
    physicalEvidenceRequired: true,
    beforeRequired: false,
    afterRequired: true,
    citizenBeforeAvailable: false,
    locationMetadataRequired: true,
    alternativeEvidenceAllowed: false,
    humanApprovalMandatory: false,
    stages: ["AFTER"],
    policyVersion: "policy-v1 (synthetic)",
  },
  beforeRecords: [],
  afterRecords: [
    officerRecord("EVD-007-A1", "WO-007", "AFTER", {
      verificationState: "SUPPORTED",
    }),
  ],
  citizenRecords: [],
  pendingVerification: [],
  latestAssessment: {
    verificationRef: "VER-007",
    state: "SUPPORTED",
    assessedEvidenceRefs: ["EVD-007-A1"],
    visibleChangeExplanation:
      "After photograph shows a replaced transformer consistent with the reported fault.",
    repairConsistency: "Visible change matches the reported repair.",
    confidence: 0.79,
    uncertainty: "Advisory assessment only.",
    concerns: [],
    recommendedNextAction:
      "Complete prerequisite work before reporting resolution.",
    humanReviewRequired: false,
    assessedAt: "2026-12-14T07:00:00Z",
    checks: [
      {
        kind: "EXACT_IMAGE_REUSE",
        result: "PASSED",
        detail: "No duplicate detected (simulated).",
      },
      {
        kind: "LOCATION_CONSISTENCY",
        result: "PASSED",
        detail: "Within expected area.",
        distanceMeters: 80,
        accuracyMeters: 12,
      },
      {
        kind: "TIMESTAMP_CONSISTENCY",
        result: "PASSED",
        detail: "Capture order plausible.",
      },
      {
        kind: "PERCEPTUAL_SIMILARITY",
        result: "NOT_CHECKED",
        detail: "No before evidence required.",
      },
      {
        kind: "VISUAL_REPAIR_CONSISTENCY",
        result: "PASSED",
        detail: "Repair visible.",
      },
    ],
  },
  additionalEvidenceRequests: [],
  history: [
    {
      evidenceRef: "EVD-007-A1",
      stage: "AFTER",
      submittedAt: "2026-12-14T07:01:00Z",
      uploaderRole: "DEPARTMENT_OFFICER",
      verificationState: "SUPPORTED",
    },
  ],
  resolutionEligibility: {
    ...baseEligibility,
    blockers: ["Prerequisite work order WO-003 incomplete"],
    dependenciesOutstanding: ["WO-003"],
    requiredEvidenceComplete: true,
    supportedEvidence: true,
  },
};

/** Unknown-requirements workspace for remaining work orders (scenario P2). */
function unknownWorkspace(
  workOrderRef: string,
  grievanceRef: string | undefined,
  status: EvidenceWorkspaceData["workOrderStatus"],
): EvidenceWorkspaceData {
  return {
    workOrderRef,
    grievanceRef,
    workOrderStatus: status,
    requirements: {
      stages: [],
    },
    beforeRecords: [],
    afterRecords: [],
    citizenRecords: [],
    pendingVerification: [],
    latestAssessment: undefined,
    additionalEvidenceRequests: [],
    history: [],
    resolutionEligibility: {
      ...baseEligibility,
      blockers: ["Evidence requirements unknown — pending backend contract"],
    },
  };
}

export const mockEvidenceWorkspaces: Record<string, EvidenceWorkspaceData> = {
  "WO-001": workspaceWO001,
  "WO-002": workspaceWO002,
  "WO-003": workspaceWO003,
  "WO-004": workspaceWO004,
  "WO-005": workspaceWO005,
  "WO-006": workspaceWO006,
  "WO-007": workspaceWO007,
  "WO-008": unknownWorkspace("WO-008", "GRV-108", "COMPLETED"),
  "WO-009": unknownWorkspace("WO-009", "GRV-109", "COMPLETED"),
  "WO-010": unknownWorkspace("WO-010", "GRV-110", "READY"),
};
