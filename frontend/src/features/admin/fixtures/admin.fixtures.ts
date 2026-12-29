import type { AdminAnalytics } from "../api/contracts";

export const mockAdminAnalytics: AdminAnalytics = {
  timeRange: "December 2026",
  totalGrievances: 142,
  distinctIncidents: 38,
  open: 65,
  closed: 77,
  humanReview: 12,
  escalated: 8,
  atRisk: 15,
  overdue: 6,
  departmentPerformance: [
    {
      departmentId: "dept-001",
      departmentName: "Water Supply",
      workload: 42,
      pending: 18,
      completed: 24,
      slaCompliance: 87,
    },
    {
      departmentId: "dept-002",
      departmentName: "Roads",
      workload: 35,
      pending: 14,
      completed: 21,
      slaCompliance: 91,
    },
    {
      departmentId: "dept-003",
      departmentName: "Electricity",
      workload: 28,
      pending: 11,
      completed: 17,
      // slaCompliance intentionally undefined
    },
    {
      departmentId: "dept-004",
      departmentName: "Sanitation",
      workload: 22,
      pending: 10,
      completed: 12,
      // slaCompliance intentionally undefined
    },
    {
      departmentId: "dept-005",
      departmentName: "Public Works",
      workload: 15,
      pending: 6,
      completed: 9,
      slaCompliance: 78,
    },
  ],
};
