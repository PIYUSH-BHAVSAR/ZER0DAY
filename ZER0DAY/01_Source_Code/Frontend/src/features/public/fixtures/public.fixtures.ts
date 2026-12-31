import type {
  PublicChannelAvailability,
  PublicDepartmentPerformance,
  PublicHotspot,
  PublicIssue,
  PublicStats,
  PublicStatistics,
  PublicTrendPoint,
} from "../api/contracts";

/** Phase 01 fixture — preserved exactly for existing tests. */
export const mockPublicIssues: PublicIssue[] = [
  {
    id: "PUB-001",
    category: "Water Supply",
    subcategory: "Pipe Burst",
    broadArea: "North Nanded",
    status: "RESOLVED",
    reportedMonth: "November 2026",
    resolutionDays: 4,
    departmentName: "Water Supply",
    priority: "HIGH",
    relatedComplaintCount: 3,
  },
  {
    id: "PUB-002",
    category: "Roads",
    subcategory: "Pothole",
    broadArea: "Central Nanded",
    status: "IN_PROGRESS",
    reportedMonth: "December 2026",
    departmentName: "Roads",
    priority: "MEDIUM",
    relatedComplaintCount: 5,
  },
  {
    id: "PUB-003",
    category: "Electricity",
    subcategory: "Street Light Fault",
    broadArea: "East Nanded",
    status: "OPEN",
    reportedMonth: "December 2026",
    departmentName: "Electricity",
    priority: "MEDIUM",
  },
  {
    id: "PUB-004",
    category: "Sanitation",
    subcategory: "Drain Blockage",
    broadArea: "West Nanded",
    status: "RESOLVED",
    reportedMonth: "November 2026",
    resolutionDays: 7,
    departmentName: "Water Supply",
    priority: "HIGH",
  },
  {
    id: "PUB-005",
    category: "Roads",
    subcategory: "Road Resurfacing",
    broadArea: "Central Nanded",
    status: "CLOSED",
    reportedMonth: "October 2026",
    resolutionDays: 21,
    departmentName: "Roads",
    priority: "LOW",
  },
  {
    id: "PUB-006",
    category: "Water Supply",
    subcategory: "Low Pressure",
    broadArea: "North Nanded",
    status: "OPEN",
    reportedMonth: "December 2026",
    departmentName: "Water Supply",
    priority: "MEDIUM",
  },
  {
    id: "PUB-007",
    category: "Electricity",
    subcategory: "Power Outage",
    broadArea: "East Nanded",
    status: "RESOLVED",
    reportedMonth: "November 2026",
    resolutionDays: 2,
    departmentName: "Electricity",
    priority: "HIGH",
  },
  {
    id: "PUB-008",
    category: "Sanitation",
    subcategory: "Waste Collection Missed",
    broadArea: "West Nanded",
    status: "IN_PROGRESS",
    reportedMonth: "December 2026",
    departmentName: "Sanitation",
    priority: "LOW",
  },
];

/** Phase 01 fixture — preserved exactly for existing tests. */
export const mockPublicStatistics: PublicStatistics = {
  totalResolved: 4,
  avgResolutionDays: 8.5,
  topCategories: [
    { category: "Water Supply", count: 3 },
    { category: "Roads", count: 2 },
    { category: "Electricity", count: 2 },
    { category: "Sanitation", count: 1 },
  ],
  departmentCount: 4,
  dataScope: "December 2026 — synthetic demonstration data",
};

/** Phase 06 extended aggregate stats (scenario A). */
export const mockPublicStats: PublicStats = {
  reportingPeriod: "October–December 2026",
  lastUpdatedAt: "2026-12-15T07:00:00Z",
  totalPublicGrievances: mockPublicIssues.length,
  distinctPublicIncidents: 6,
  open: 2,
  inProgress: 2,
  resolved: 3,
  closed: 1,
  avgResolutionDays: 8.5,
  slaCompliance: 75,
  slaComplianceDenominator: 4,
  dataScope: "October–December 2026 — synthetic demonstration data",
};

/** Department performance (scenario D + E). */
export const mockPublicDepartmentPerformance: PublicDepartmentPerformance[] = [
  {
    departmentName: "Water Supply",
    publicGrievanceCount: 3,
    resolvedCount: 2,
    closedCount: 0,
    avgResolutionDays: 5.5,
    slaCompliance: 80,
  },
  {
    departmentName: "Roads",
    publicGrievanceCount: 3,
    resolvedCount: 1,
    closedCount: 1,
    avgResolutionDays: 13,
    slaCompliance: 100,
  },
  {
    departmentName: "Electricity",
    publicGrievanceCount: 2,
    resolvedCount: 2,
    closedCount: 0,
    avgResolutionDays: 2,
    slaCompliance: undefined,
  },
  {
    departmentName: "Sanitation",
    publicGrievanceCount: 2,
    resolvedCount: 0,
    closedCount: 0,
    avgResolutionDays: undefined,
    slaCompliance: undefined,
  },
];

/** Resolution trends (consistent with fixtures, scenario G). */
export const mockPublicTrends: PublicTrendPoint[] = [
  { period: "2026-10", registered: 3, resolved: 2, closed: 1 },
  { period: "2026-11", registered: 4, resolved: 3, closed: 1 },
  { period: "2026-12", registered: 1, resolved: 0, closed: 0 },
];

/** Public hotspots — broad areas only, no private coordinates (scenario H). */
export const mockPublicHotspots: PublicHotspot[] = [
  {
    id: "PHS-01",
    broadLocality: "North Nanded",
    category: "Water Supply",
    departmentName: "Water Supply",
    independentIncidentCount: 1,
    recurrenceLevel: "MEDIUM",
    reportingPeriod: "Oct–Dec 2026",
    schematicCell: { row: 0, column: 0 },
  },
  {
    id: "PHS-02",
    broadLocality: "Central Nanded",
    category: "Roads",
    departmentName: "Roads",
    independentIncidentCount: 2,
    recurrenceLevel: "HIGH",
    reportingPeriod: "Oct–Dec 2026",
    schematicCell: { row: 0, column: 1 },
  },
  {
    id: "PHS-03",
    broadLocality: "East Nanded",
    category: "Electricity",
    departmentName: "Electricity",
    independentIncidentCount: 1,
    recurrenceLevel: "LOW",
    reportingPeriod: "Oct–Dec 2026",
    schematicCell: { row: 1, column: 0 },
  },
];

/** Communication channels (scenario I). */
export const mockPublicChannels: PublicChannelAvailability[] = [
  {
    channel: "WEB",
    availability: "AVAILABLE",
    note: "File and track complaints online.",
    routePath: "/citizen",
  },
  {
    channel: "VOICE",
    availability: "DEMONSTRATION_ONLY",
    note: "Voice-enabled reporting via the web app (Sarvam AI mock).",
  },
  {
    channel: "WHATSAPP",
    availability: "DEMONSTRATION_ONLY",
    note: "WhatsApp integration is simulated. No real messages are sent.",
  },
  {
    channel: "IVR",
    availability: "NOT_CONFIGURED",
    note: "IVR telephony is not configured for this demonstration.",
  },
];

/**
 * Scenario L — intentionally contaminated payload for privacy regression tests.
 * This object must NEVER appear in rendered public HTML. Tests assert that
 * rendering functions strip or exclude these prohibited fields.
 */
export const privacyRegressionPayload: Record<string, unknown> = {
  id: "PUB-PRIV-01",
  category: "Water Supply",
  broadArea: "North Nanded",
  status: "OPEN",
  reportedMonth: "December 2026",
  departmentName: "Water Supply",
  priority: "HIGH",
  // Prohibited fields that must never reach the DOM:
  grievanceRef: "GRV-SECRET-001",
  incidentRef: "INC-SECRET-001",
  workOrderRef: "WO-SECRET-001",
  privateTrackingId: "TRACK-001",
  citizenName: "Test Citizen",
  phone: "+91-9999999999",
  email: "citizen@example.com",
  exactLat: 18.9876,
  exactLng: 76.5432,
  evidenceUrl: "https://storage.example.com/private/evidence-001.jpg",
  officerNote: "Internal officer note — private",
  agentTrace: "TRACE-001",
};

/** The list of fields prohibited from any public-facing render. */
export const PUBLIC_PROHIBITED_FIELDS = [
  "grievanceRef",
  "incidentRef",
  "workOrderRef",
  "privateTrackingId",
  "citizenId",
  "citizenName",
  "phone",
  "email",
  "exactLat",
  "exactLng",
  "evidenceUrl",
  "officerNote",
  "agentTrace",
  "rawDescription",
  "addressLine",
] as const;
