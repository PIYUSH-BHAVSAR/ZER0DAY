import type {
  DepartmentDirectoryItem,
  DepartmentOverview,
  GrievanceDetail,
  HumanReviewItem,
  WorkOrderDetail,
  WorkOrderSummary,
} from "../api/contracts";

export const mockWorkOrders: WorkOrderSummary[] = [
  {
    id: "WO-001",
    grievanceId: "GRV-101",
    incidentId: "INC-001",
    title: "Water supply pipe burst on Main Road",
    category: "Water Supply",
    departmentId: "dept-001",
    departmentName: "Water Supply",
    broadLocation: "North Nanded — Vazirabad Ward",
    priority: "HIGH",
    status: "READY",
    ownerName: "Ramesh Kulkarni",
    submittedAt: "2026-12-01T05:30:00Z",
    deadlineAt: "2026-12-10T07:00:00Z",
    slaRisk: "OVERDUE",
    dependencyIds: [],
    allowedActions: ["START", "TRANSFER"],
  },
  {
    id: "WO-002",
    grievanceId: "GRV-102",
    incidentId: "INC-001",
    title: "Road resurfacing — Vishnupuri sector",
    category: "Roads",
    departmentId: "dept-002",
    departmentName: "Roads",
    broadLocation: "Central Nanded — Vishnupuri",
    priority: "MEDIUM",
    status: "BLOCKED",
    ownerName: "Suresh Patil",
    submittedAt: "2026-12-02T06:00:00Z",
    deadlineAt: "2026-12-20T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: ["WO-001"],
    allowedActions: ["TRANSFER"],
  },
  {
    id: "WO-003",
    grievanceId: "GRV-103",
    incidentId: "INC-001",
    title: "Street light failures — cluster near bus stand",
    category: "Electricity",
    departmentId: "dept-003",
    departmentName: "Electricity",
    broadLocation: "East Nanded — Bus Stand Area",
    priority: "HIGH",
    status: "IN_PROGRESS",
    ownerName: "Anjali More",
    submittedAt: "2026-12-03T08:00:00Z",
    deadlineAt: "2026-12-18T07:00:00Z",
    slaRisk: "AT_RISK",
    dependencyIds: [],
    allowedActions: ["UPDATE_PROGRESS", "SUBMIT_EVIDENCE"],
  },
  {
    id: "WO-004",
    grievanceId: "GRV-104",
    title: "Sewage overflow — residential area cleanup",
    category: "Sanitation",
    departmentId: "dept-001",
    departmentName: "Water Supply",
    broadLocation: "West Nanded — Govindnagar",
    priority: "URGENT",
    status: "EVIDENCE_REVIEW",
    ownerName: "Prakash Deshmukh",
    submittedAt: "2026-12-04T09:00:00Z",
    deadlineAt: "2026-12-15T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: [],
    allowedActions: ["REQUEST_HUMAN_REVIEW"],
  },
  {
    id: "WO-005",
    grievanceId: "GRV-105",
    incidentId: "INC-001",
    title: "Pothole cluster — Aurangabad road",
    category: "Roads",
    departmentId: "dept-002",
    departmentName: "Roads",
    broadLocation: "North Nanded — Aurangabad Road",
    priority: "MEDIUM",
    status: "IN_PROGRESS",
    ownerName: "Vinod Jadhav",
    submittedAt: "2026-12-05T07:30:00Z",
    deadlineAt: "2026-12-22T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: [],
    allowedActions: ["UPDATE_PROGRESS", "SUBMIT_EVIDENCE"],
  },
  {
    id: "WO-006",
    grievanceId: "GRV-106",
    title: "Broken water meter — Sector 7",
    category: "Water Supply",
    departmentId: "dept-001",
    departmentName: "Water Supply",
    broadLocation: "Central Nanded — Sector 7",
    priority: "LOW",
    status: "READY",
    submittedAt: "2026-12-06T06:00:00Z",
    deadlineAt: "2026-12-28T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: [],
    allowedActions: ["START"],
  },
  {
    id: "WO-007",
    grievanceId: "GRV-107",
    title: "Electricity transformer fault — Khanda Naka",
    category: "Electricity",
    departmentId: "dept-003",
    departmentName: "Electricity",
    broadLocation: "East Nanded — Khanda Naka",
    priority: "HIGH",
    status: "BLOCKED",
    ownerName: "Meena Pawar",
    submittedAt: "2026-12-07T10:00:00Z",
    deadlineAt: "2026-12-19T07:00:00Z",
    slaRisk: "AT_RISK",
    dependencyIds: ["WO-003"],
    allowedActions: [],
  },
  {
    id: "WO-008",
    grievanceId: "GRV-108",
    title: "Footpath repair — Market area",
    category: "Roads",
    departmentId: "dept-002",
    departmentName: "Roads",
    broadLocation: "Central Nanded — Market Road",
    priority: "LOW",
    status: "COMPLETED",
    ownerName: "Deepak Munde",
    submittedAt: "2026-11-25T07:00:00Z",
    deadlineAt: "2026-12-05T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: [],
    allowedActions: [],
  },
  {
    id: "WO-009",
    grievanceId: "GRV-109",
    title: "Water tank cleaning — Old City",
    category: "Water Supply",
    departmentId: "dept-001",
    departmentName: "Water Supply",
    broadLocation: "West Nanded — Old City",
    priority: "MEDIUM",
    status: "COMPLETED",
    ownerName: "Sonal Kulkarni",
    submittedAt: "2026-11-20T07:00:00Z",
    deadlineAt: "2026-11-30T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: [],
    allowedActions: [],
  },
  {
    id: "WO-010",
    grievanceId: "GRV-110",
    title: "Drainage blockage — industrial zone",
    category: "Sanitation",
    departmentId: "dept-002",
    departmentName: "Roads",
    broadLocation: "East Nanded — Industrial Zone",
    priority: "HIGH",
    status: "READY",
    ownerName: "Ravi Shinde",
    submittedAt: "2026-12-08T08:00:00Z",
    deadlineAt: "2026-12-25T07:00:00Z",
    slaRisk: "ON_TRACK",
    dependencyIds: [],
    allowedActions: ["START"],
  },
];

export const mockDepartments: DepartmentDirectoryItem[] = [
  { departmentId: "dept-001", departmentName: "Water Supply" },
  { departmentId: "dept-002", departmentName: "Roads" },
  { departmentId: "dept-003", departmentName: "Electricity" },
];

export const mockReviewItems: HumanReviewItem[] = [
  {
    reviewId: "REV-001",
    workOrderId: "WO-004",
    grievanceRef: "GRV-104",
    reasonCode: "LOW_CONFIDENCE",
    reason: "AI category confidence below the acceptance gate.",
    priority: "URGENT",
    aiRecommendation:
      "Route to Water Supply department as Sanitation overflow with pipeline involvement.",
    evidenceNote:
      "Historical retrieval returned low-similarity precedents only.",
    requestedAt: "2026-12-04T09:30:00Z",
    assignedReviewer: "Supervisor (demo)",
    allowedReviewActions: [
      "APPROVE_ROUTING",
      "CORRECT_CATEGORY",
      "REQUEST_INFO",
    ],
  },
  {
    reviewId: "REV-002",
    workOrderId: "WO-005",
    grievanceRef: "GRV-105",
    reasonCode: "REOPENED_DISPUTE",
    reason: "Citizen disputed the reported resolution of the linked grievance.",
    priority: "HIGH",
    aiRecommendation:
      "Reopen work order and schedule re-inspection of the pothole cluster.",
    evidenceNote:
      "Citizen feedback received with current-condition photograph metadata.",
    requestedAt: "2026-12-12T06:15:00Z",
    assignedReviewer: "Senior Officer (demo)",
    allowedReviewActions: ["CONFIRM_REOPEN", "REQUEST_INFO"],
  },
  {
    reviewId: "REV-003",
    workOrderId: "WO-006",
    grievanceRef: "GRV-106",
    reasonCode: "EVIDENCE_REVIEW",
    reason: "Sensitive grievance — restricted handling review required.",
    priority: "MEDIUM",
    aiRecommendation: undefined,
    evidenceNote: "Restricted — visible to authorized reviewers only.",
    requestedAt: "2026-12-06T06:30:00Z",
    assignedReviewer: "Authorized reviewer (demo)",
    allowedReviewActions: [],
    restricted: true,
  },
];

function grievanceBase(wo: WorkOrderSummary): GrievanceDetail {
  return {
    grievanceId: wo.grievanceId,
    workOrderId: wo.id,
    incidentId: wo.incidentId,
    originalDescription: `Authorized summary for ${wo.title}.`,
    translatedDescription: undefined,
    language: "Marathi",
    channel: "Web App",
    submittedAt: wo.submittedAt,
    category: wo.category,
    subcategory: undefined,
    departmentName: wo.departmentName,
    broadLocation: wo.broadLocation,
    grievanceStatus: "IN_PROGRESS",
    assignedOfficer: wo.ownerName,
    attachments: [
      {
        name: "site-photo-01.jpg",
        mediaType: "image/jpeg",
        stage: "BEFORE",
        sizeKb: 812,
      },
    ],
    sensitive: false,
    redactionNote: undefined,
  };
}

function detailBase(wo: WorkOrderSummary): WorkOrderDetail {
  return {
    workOrder: wo,
    grievance: grievanceBase(wo),
    aiDecision: {
      summary: undefined,
      detectedCategory: wo.category,
      recommendedDepartment: wo.departmentName,
      recommendedPriority: wo.priority,
      sentimentSignal: undefined,
      confidence: undefined,
      rationale: "Routing accepted from the active category master.",
      policyVersion: "policy-v1 (synthetic)",
      triggeredPolicyRules: [],
      sensitivityFlags: [],
      humanReviewRequired: false,
      duplicateDetection: { outcome: "UNIQUE" },
      decidedAt: wo.submittedAt,
      accepted: true,
    },
    historicalEvidence: [],
    municipalEvidence: [],
    resolutionPlan: [],
    dependencies: [],
    sla: {
      submittedAt: wo.submittedAt,
      initialDeadlineAt: wo.deadlineAt,
      currentDeadlineAt: wo.deadlineAt,
      effectiveNow: "2026-12-15T07:00:00Z",
      slaRisk: wo.slaRisk,
      breached: wo.slaRisk === "OVERDUE",
      escalationLevel: "OFFICER",
      assignedOfficer: wo.ownerName,
      previousDeadlines: [],
      escalationHistory: [],
    },
    transfers: [],
    incident: undefined,
    activity: [
      {
        id: `act-${wo.id}-1`,
        title: "Complaint registered",
        actorType: "HUMAN",
        actorName: "Citizen (identity withheld)",
        timestamp: wo.submittedAt ?? "2026-12-01T05:30:00Z",
        description: "Grievance received through the web channel.",
      },
      {
        id: `act-${wo.id}-2`,
        title: "AI classification completed",
        actorType: "AI_SYSTEM",
        actorName: "Intake Agent",
        timestamp: wo.submittedAt ?? "2026-12-01T05:35:00Z",
        description: "Category, department and priority recommended.",
      },
      {
        id: `act-${wo.id}-3`,
        title: "Work order dispatched",
        actorType: "AI_SYSTEM",
        actorName: "Decision Agent",
        timestamp: wo.submittedAt ?? "2026-12-01T05:40:00Z",
        description: `Work order ${wo.id} created for ${wo.departmentName}.`,
      },
    ],
  };
}

const WO_BY_ID: Record<string, WorkOrderSummary> = Object.fromEntries(
  mockWorkOrders.map((wo) => [wo.id, wo]),
);

/** Scenario A + E — water leakage with RAG evidence, plan, overdue SLA history. */
const detailWO001: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-001"]),
  grievance: {
    ...grievanceBase(WO_BY_ID["WO-001"]),
    subcategory: "Pipeline burst",
    grievanceStatus: "ESCALATED",
    attachments: [
      {
        name: "leak-photo-1.jpg",
        mediaType: "image/jpeg",
        stage: "BEFORE",
        sizeKb: 640,
      },
      {
        name: "leak-photo-2.jpg",
        mediaType: "image/jpeg",
        stage: "BEFORE",
        sizeKb: 598,
      },
    ],
  },
  aiDecision: {
    summary:
      "Citizen reports a burst drinking-water pipeline flooding Main Road since early morning.",
    detectedCategory: "Water Supply — Pipeline burst",
    recommendedDepartment: "Water Supply",
    recommendedPriority: "HIGH",
    sentimentSignal: "Urgent",
    confidence: 0.87,
    rationale:
      "Category matched the water-supply pipeline rules; high-impact wording raises priority.",
    policyVersion: "policy-v1 (synthetic)",
    triggeredPolicyRules: [
      "water_supply.sla_days=7",
      "priority.boost=flooding",
    ],
    sensitivityFlags: [],
    humanReviewRequired: false,
    duplicateDetection: { outcome: "UNIQUE" },
    decidedAt: "2026-12-01T05:35:00Z",
    accepted: true,
  },
  historicalEvidence: [
    {
      caseRef: "HIST-2019-0042",
      category: "Water Supply — Pipeline burst",
      sanitizedSummary:
        "Main Road pipeline burst repaired by valve replacement.",
      similarity: 0.91,
      previousDepartment: "Water Supply",
      previousResolution: "Valve replacement and trench reinstatement.",
      resolutionDays: 4,
      outcome: "Resolved — citizen confirmed",
      sourceRef: "demo://history/HIST-2019-0042",
    },
    {
      caseRef: "HIST-2021-0117",
      category: "Water Supply — Pipeline burst",
      sanitizedSummary: "Sector 3 leak closed using clamp repair.",
      similarity: 0.78,
      previousDepartment: "Water Supply",
      previousResolution: "Clamp repair; road patching followed.",
      resolutionDays: 6,
      outcome: "Resolved — citizen confirmed",
      sourceRef: "demo://history/HIST-2021-0117",
    },
  ],
  municipalEvidence: [
    {
      documentTitle: "Synthetic Municipal Water Works Manual",
      documentVersion: "draft-demo-2.1",
      sectionRef: "Section 4.2 — Emergency pipeline isolation",
      excerpt:
        "Pipeline bursts on arterial roads must be isolated within 24 hours of reporting.",
      retrievalScore: 0.83,
      sourceLink: "demo://documents/water-works-manual#4.2",
      applicableRule: "Emergency isolation within 24 hours.",
    },
    {
      documentTitle: "Synthetic Road Restoration Guidelines",
      documentVersion: "draft-demo-1.3",
      sectionRef: "Chapter 2 — Trench reinstatement",
      excerpt:
        "Road restoration must follow trench reinstatement within 3 working days of pipe repair.",
      retrievalScore: 0.74,
      sourceLink: "demo://documents/road-guidelines#ch2",
      applicableRule: "Trench reinstatement within 3 working days.",
      suggestedResolution:
        "Coordinate isolation, clamp repair and trench reinstatement across Water Supply and Roads.",
    },
  ],
  resolutionPlan: [
    {
      stepNumber: 1,
      actionTitle: "Isolate pipeline section",
      description: "Shut valves feeding the burst segment on Main Road.",
      departmentId: "dept-001",
      departmentName: "Water Supply",
      dependencyStepNumbers: [],
      estimatedDurationDays: 1,
      status: "DISPATCHED",
      relatedWorkOrderId: "WO-001",
    },
    {
      stepNumber: 2,
      actionTitle: "Depower adjacent street-light circuit",
      description: "Make the flooded stretch safe before excavation.",
      departmentId: "dept-003",
      departmentName: "Electricity",
      dependencyStepNumbers: [1],
      estimatedDurationDays: 1,
      status: "IN_PROGRESS",
      relatedWorkOrderId: "WO-003",
    },
    {
      stepNumber: 3,
      actionTitle: "Repair pipe and reinstate trench",
      description: "Replace the burst segment and backfill the trench.",
      departmentId: "dept-001",
      departmentName: "Water Supply",
      dependencyStepNumbers: [1, 2],
      estimatedDurationDays: 2,
      status: "PROPOSED",
      relatedWorkOrderId: "WO-001",
      requiresApproval: true,
    },
    {
      stepNumber: 4,
      actionTitle: "Restore road surface",
      description:
        "Resurface the trench corridor after pipe repair completion.",
      departmentId: "dept-002",
      departmentName: "Roads",
      dependencyStepNumbers: [3],
      estimatedDurationDays: 2,
      status: "PROPOSED",
      relatedWorkOrderId: "WO-002",
      requiresApproval: true,
    },
  ],
  dependencies: [
    {
      workOrderId: "WO-002",
      direction: "DEPENDENT",
      title: "Road resurfacing — Vishnupuri sector",
      departmentName: "Roads",
      status: "BLOCKED",
      blockingReason: "Waiting for completion of WO-001 pipeline repair.",
    },
    {
      workOrderId: "WO-003",
      direction: "DEPENDENT",
      title: "Street light failures — cluster near bus stand",
      departmentName: "Electricity",
      status: "IN_PROGRESS",
      parallel: true,
    },
  ],
  sla: {
    submittedAt: "2026-12-01T05:30:00Z",
    initialDeadlineAt: "2026-12-08T07:00:00Z",
    currentDeadlineAt: "2026-12-10T07:00:00Z",
    effectiveNow: "2026-12-15T07:00:00Z",
    slaRisk: "OVERDUE",
    breached: true,
    escalationLevel: "SENIOR_OFFICER",
    assignedOfficer: "Ramesh Kulkarni",
    previousDeadlines: [
      {
        deadlineAt: "2026-12-08T07:00:00Z",
        changedAt: "2026-12-08T07:00:00Z",
        reason: "Supervisor escalation extended the deadline by 2 days.",
      },
    ],
    escalationHistory: [
      {
        id: "esc-1",
        level: "OFFICER",
        actor: "Scheduler (simulated)",
        reason: "Initial assignment.",
        occurredAt: "2026-12-01T05:40:00Z",
      },
      {
        id: "esc-2",
        level: "SUPERVISOR",
        actor: "Scheduler (simulated)",
        reason: "Deadline missed at officer level.",
        occurredAt: "2026-12-08T07:05:00Z",
        newDeadlineAt: "2026-12-10T07:00:00Z",
      },
      {
        id: "esc-3",
        level: "SENIOR_OFFICER",
        actor: "Scheduler (simulated)",
        reason:
          "Supervisor deadline also missed — human intervention required.",
        occurredAt: "2026-12-10T07:05:00Z",
      },
    ],
  },
  incident: undefined,
  activity: [
    {
      id: "act-1",
      title: "Complaint registered",
      actorType: "HUMAN",
      actorName: "Citizen (identity withheld)",
      timestamp: "2026-12-01T05:30:00Z",
      description: "Grievance received through the web channel.",
    },
    {
      id: "act-2",
      title: "AI classification completed",
      actorType: "AI_SYSTEM",
      actorName: "Intake Agent",
      timestamp: "2026-12-01T05:35:00Z",
      description: "Category: Water Supply — Pipeline burst; priority HIGH.",
    },
    {
      id: "act-3",
      title: "Historical cases retrieved",
      actorType: "AI_SYSTEM",
      actorName: "Decision Agent",
      timestamp: "2026-12-01T05:36:00Z",
      description:
        "2 similar historical cases retrieved for officer reference.",
    },
    {
      id: "act-4",
      title: "Municipal evidence retrieved",
      actorType: "AI_SYSTEM",
      actorName: "Decision Agent",
      timestamp: "2026-12-01T05:37:00Z",
      description: "Water works manual section 4.2 cited.",
    },
    {
      id: "act-5",
      title: "Resolution plan proposed",
      actorType: "AI_SYSTEM",
      actorName: "Decision Agent",
      timestamp: "2026-12-01T05:38:00Z",
      description: "Four-step cross-department plan generated for approval.",
    },
    {
      id: "act-6",
      title: "Work order dispatched",
      actorType: "AI_SYSTEM",
      actorName: "Decision Agent",
      timestamp: "2026-12-01T05:40:00Z",
      description: "Work order WO-001 created for Water Supply.",
    },
    {
      id: "act-7",
      title: "SLA risk detected",
      actorType: "AI_SYSTEM",
      actorName: "Scheduler (simulated)",
      timestamp: "2026-12-06T07:00:00Z",
      description: "Predicted risk of missing the officer deadline.",
    },
    {
      id: "act-8",
      title: "Escalation processed",
      actorType: "AI_SYSTEM",
      actorName: "Scheduler (simulated)",
      timestamp: "2026-12-08T07:05:00Z",
      description: "Escalated to supervisor with an extended deadline.",
    },
  ],
};

/** Scenario F — transfer history with a completed Water Supply → Roads transfer. */
const detailWO002: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-002"]),
  grievance: {
    ...grievanceBase(WO_BY_ID["WO-002"]),
    grievanceStatus: "IN_PROGRESS",
  },
  aiDecision: {
    ...detailBase(WO_BY_ID["WO-002"]).aiDecision,
    rationale: "Road resurfacing routed to Roads after pipeline dependency.",
    triggeredPolicyRules: ["roads.depends_on=water_supply"],
  },
  dependencies: [
    {
      workOrderId: "WO-001",
      direction: "PREREQUISITE",
      title: "Water supply pipe burst on Main Road",
      departmentName: "Water Supply",
      status: "READY",
      blockingReason: "Waiting for completion of WO-001 pipeline repair.",
    },
    {
      workOrderId: "WO-003",
      direction: "PREREQUISITE",
      title: "Street light failures — cluster near bus stand",
      departmentName: "Electricity",
      status: "IN_PROGRESS",
      parallel: true,
    },
  ],
  transfers: [
    {
      id: "tr-1",
      fromDepartment: "Water Supply",
      toDepartment: "Roads",
      actor: "Supervisor (demo)",
      reason: "Trench reinstatement belongs to Roads.",
      occurredAt: "2026-12-03T09:00:00Z",
      outcome: "COMPLETED",
    },
    {
      id: "tr-2",
      fromDepartment: "Roads",
      toDepartment: "Water Supply",
      actor: "Officer (demo)",
      reason: "Loop attempt back to the previous owner.",
      occurredAt: "2026-12-05T11:00:00Z",
      outcome: "REJECTED",
      rejectionCode: "TRANSFER_LOOP_DETECTED",
    },
  ],
};

/** Scenarios B + D — incident grouping and predicted-risk-without-breach. */
const detailWO003: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-003"]),
  grievance: {
    ...grievanceBase(WO_BY_ID["WO-003"]),
    grievanceStatus: "IN_PROGRESS",
    attachments: [],
  },
  aiDecision: {
    ...detailBase(WO_BY_ID["WO-003"]).aiDecision,
    confidence: 0.72,
    duplicateDetection: {
      outcome: "DUPLICATE_OF_INCIDENT",
      matchedIncidentId: "INC-001",
      note: "Three citizen reports matched the same street-light outage cluster.",
    },
  },
  incident: {
    incidentId: "INC-001",
    category: "Street light failures",
    sharedSummary:
      "Repeated power interruptions and failed street lights reported around the bus stand.",
    broadLocality: "East Nanded — Bus Stand Area",
    relatedGrievanceRefs: ["GRV-103", "GRV-102", "GRV-105"],
    linkedWorkOrderIds: ["WO-002", "WO-003", "WO-005"],
    incidentStatus: "OPEN",
  },
  activity: [
    ...detailBase(WO_BY_ID["WO-003"]).activity,
    {
      id: "act-w3-4",
      title: "Duplicate detected",
      actorType: "AI_SYSTEM",
      actorName: "Decision Agent",
      timestamp: "2026-12-03T08:10:00Z",
      description:
        "Report grouped under incident INC-001 with independent references.",
    },
    {
      id: "act-w3-5",
      title: "Incident linked",
      actorType: "AI_SYSTEM",
      actorName: "Decision Agent",
      timestamp: "2026-12-03T08:11:00Z",
      description: "Linked work orders remain independently tracked.",
    },
  ],
};

/** Scenario G — low-confidence AI decision feeding the review queue. */
const detailWO004: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-004"]),
  grievance: {
    ...grievanceBase(WO_BY_ID["WO-004"]),
    grievanceStatus: "HUMAN_REVIEW",
  },
  aiDecision: {
    summary: "Overflow reported near a residential drainage line.",
    detectedCategory: "Sanitation — overflow",
    recommendedDepartment: "Water Supply",
    recommendedPriority: "URGENT",
    sentimentSignal: "Distressed",
    confidence: 0.41,
    rationale:
      "Category confidence fell below the acceptance gate; manual confirmation requested.",
    policyVersion: "policy-v1 (synthetic)",
    triggeredPolicyRules: [
      "confidence.gate=0.6",
      "review.queue=low_confidence",
    ],
    sensitivityFlags: [],
    humanReviewRequired: true,
    duplicateDetection: { outcome: "UNIQUE" },
    decidedAt: "2026-12-04T09:30:00Z",
    accepted: false,
  },
};

/** Scenario H — reopened grievance after citizen dispute. */
const detailWO005: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-005"]),
  grievance: {
    ...grievanceBase(WO_BY_ID["WO-005"]),
    grievanceStatus: "REOPENED",
    redactionNote:
      "Reopened on the same grievance reference after citizen dispute.",
  },
  incident: {
    incidentId: "INC-001",
    category: "Street light failures",
    sharedSummary:
      "Repeated power interruptions and failed street lights reported around the bus stand.",
    broadLocality: "East Nanded — Bus Stand Area",
    relatedGrievanceRefs: ["GRV-103", "GRV-102", "GRV-105"],
    linkedWorkOrderIds: ["WO-002", "WO-003", "WO-005"],
    incidentStatus: "OPEN",
  },
  activity: [
    ...detailBase(WO_BY_ID["WO-005"]).activity,
    {
      id: "act-w5-4",
      title: "Grievance reopened",
      actorType: "HUMAN",
      actorName: "Citizen dispute (feedback link)",
      timestamp: "2026-12-12T06:15:00Z",
      description: "Citizen reported the pothole cluster as unresolved.",
    },
    {
      id: "act-w5-5",
      title: "Human review requested",
      actorType: "AI_SYSTEM",
      actorName: "Verification Agent",
      timestamp: "2026-12-12T06:20:00Z",
      description: "Reopened-dispute review queued for a senior officer.",
    },
  ],
};

/** Scenario I — sensitive grievance with restricted information. */
const detailWO006: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-006"]),
  grievance: {
    grievanceId: "GRV-106",
    workOrderId: "WO-006",
    submittedAt: "2026-12-06T06:00:00Z",
    category: "Water Supply",
    departmentName: "Water Supply",
    broadLocation: "Central Nanded — Sector 7",
    grievanceStatus: "HUMAN_REVIEW",
    attachments: [],
    sensitive: true,
    redactionNote:
      "Sensitive grievance — complaint text, attachments and citizen details are restricted to authorized reviewers.",
  },
  aiDecision: {
    detectedCategory: "Water Supply — restricted",
    recommendedDepartment: "Water Supply",
    recommendedPriority: "LOW",
    rationale:
      "Identity-hiding policy applied; routing visible, content restricted.",
    policyVersion: "policy-v1 (synthetic)",
    triggeredPolicyRules: ["sensitive.identity_hiding=true"],
    sensitivityFlags: ["IDENTITY_HIDING"],
    humanReviewRequired: true,
    duplicateDetection: { outcome: "UNIQUE" },
    decidedAt: "2026-12-06T06:05:00Z",
    accepted: false,
  },
};

/** Scenario J — missing RAG evidence and unknown metrics. */
const detailWO007: WorkOrderDetail = {
  ...detailBase(WO_BY_ID["WO-007"]),
  grievance: {
    ...grievanceBase(WO_BY_ID["WO-007"]),
    grievanceStatus: "ASSIGNED",
  },
  aiDecision: {
    detectedCategory: "Electricity — transformer",
    recommendedDepartment: "Electricity",
    recommendedPriority: "HIGH",
    confidence: undefined,
    rationale: "No retrieval evidence available; metrics unknown.",
    policyVersion: undefined,
    triggeredPolicyRules: [],
    sensitivityFlags: [],
    humanReviewRequired: false,
    duplicateDetection: undefined,
    decidedAt: undefined,
    accepted: false,
  },
  dependencies: [
    {
      workOrderId: "WO-003",
      direction: "PREREQUISITE",
      title: "Street light failures — cluster near bus stand",
      departmentName: "Electricity",
      status: "IN_PROGRESS",
      blockingReason:
        "Circuit must be isolated before transformer replacement.",
    },
  ],
};

/** Scenario B — another incident member with the shared incident summary. */
const detailWO005IncidentClone = (wo: WorkOrderSummary): WorkOrderDetail => ({
  ...detailBase(wo),
  incident: {
    incidentId: "INC-001",
    category: "Street light failures",
    sharedSummary:
      "Repeated power interruptions and failed street lights reported around the bus stand.",
    broadLocality: "East Nanded — Bus Stand Area",
    relatedGrievanceRefs: ["GRV-103", "GRV-102", "GRV-105"],
    linkedWorkOrderIds: ["WO-002", "WO-003", "WO-005"],
    incidentStatus: "OPEN",
  },
});

export const mockWorkOrderDetails: Record<string, WorkOrderDetail> = {
  "WO-001": detailWO001,
  "WO-002": detailWO002,
  "WO-003": detailWO003,
  "WO-004": detailWO004,
  "WO-005": detailWO005,
  "WO-006": detailWO006,
  "WO-007": detailWO007,
  "WO-008": detailBase(WO_BY_ID["WO-008"]),
  "WO-009": detailBase(WO_BY_ID["WO-009"]),
  "WO-010": detailWO005IncidentClone(WO_BY_ID["WO-010"]),
};

const nonCompleted = mockWorkOrders.filter((wo) => wo.status !== "COMPLETED");

export const mockDepartmentOverview: DepartmentOverview = {
  departmentId: "dept-001",
  departmentName: "Water Supply",
  officerName: "Demo Officer",
  total: mockWorkOrders.length,
  ready: 3,
  inProgress: 2,
  blocked: 2,
  completed: 2,
  atRisk: 2,
  overdue: 1,
  evidenceReview: 1,
  grievanceCount: new Set(
    mockWorkOrders.map((wo) => wo.grievanceId).filter(Boolean),
  ).size,
  incidentCount: new Set(
    mockWorkOrders.map((wo) => wo.incidentId).filter(Boolean),
  ).size,
  urgentWorkOrders: nonCompleted.filter((wo) =>
    ["URGENT", "HIGH"].includes(wo.priority),
  ),
  upcomingDeadlines: [...nonCompleted]
    .filter((wo) => wo.deadlineAt)
    .sort((a, b) => String(a.deadlineAt).localeCompare(String(b.deadlineAt)))
    .slice(0, 4),
  recentlyAssigned: [...nonCompleted]
    .sort((a, b) => String(b.submittedAt).localeCompare(String(a.submittedAt)))
    .slice(0, 3),
  blockedWorkOrders: mockWorkOrders.filter((wo) => wo.status === "BLOCKED"),
  pendingReviewCount: mockReviewItems.length,
  recentWorkOrders: mockWorkOrders.slice(0, 5),
};
