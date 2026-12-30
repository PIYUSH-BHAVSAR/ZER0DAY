import type { Grievance } from "./contracts";

// Public synthetic examples only. Never send these credentials to the backend.
export const demoAccess = [
  { reference: "DEMO-1042", code: "SAMPLE-42" },
  { reference: "DEMO-1038", code: "SAMPLE-38" },
  { reference: "DEMO-1001", code: "SAMPLE-01" },
  { reference: "DEMO-1002", code: "SAMPLE-02" },
  { reference: "DEMO-1003", code: "SAMPLE-03" },
  { reference: "DEMO-1004", code: "SAMPLE-04" },
];
const day = 86_400_000;
const at = (days: number) => new Date(Date.now() + days * day).toISOString();
const event = (id: string, days: number, status: string, note?: string) => ({
  event_id: id,
  occurred_at: at(days),
  status,
  ...(note ? { note } : {}),
});

export const demoCases = [
  {
    grievance_id: "DEMO-1042",
    description: "Water supply interruption",
    category: "Water Supply",
    department: "Demo water department",
    priority: "high",
    registered_at: at(-3),
    sla_deadline_at: at(2),
    escalation_level: 0,
    status: "progress",
    timeline: [
      event("water-progress", -1, "progress"),
      event("water-submitted", -3, "registered"),
      event("water-assigned", -2, "assigned"),
    ],
    department_updates: [
      {
        update_id: "water-update",
        occurred_at: at(-1),
        text: "Inspection scheduled",
      },
    ],
    information_requests: [
      {
        request_id: "water-request",
        occurred_at: at(-1),
        question: "Please share a nearby landmark",
        answered: false,
      },
    ],
    evidence: [
      {
        evidence_id: "water-photo",
        label: "Citizen photo",
        received_at: at(-3),
        mime_type: "image/jpeg",
      },
    ],
    simulated: true,
  },
  {
    grievance_id: "DEMO-1038",
    description: "Streetlight not working",
    category: "Lighting",
    department: "Demo lighting department",
    priority: "normal",
    registered_at: at(-2),
    sla_deadline_at: at(3),
    escalation_level: 0,
    status: "assigned",
    timeline: [
      event("light-submitted", -2, "registered"),
      event("light-assigned", -1, "assigned"),
    ],
    simulated: true,
  },
  {
    grievance_id: "DEMO-1001",
    description: "Water supply interruption",
    category: "Water Supply",
    department: null,
    priority: "normal",
    registered_at: at(-1),
    sla_deadline_at: at(4),
    escalation_level: 0,
    status: "registered",
    timeline: [event("registered-only", -1, "registered")],
    simulated: true,
  },
  {
    grievance_id: "DEMO-1002",
    description: "Streetlight not working",
    category: "Lighting",
    department: "Demo lighting department",
    priority: "high",
    registered_at: at(-6),
    sla_deadline_at: at(-1),
    escalation_level: 0,
    status: "progress",
    timeline: [
      event("overdue-submitted", -6, "registered"),
      event("overdue-progress", -3, "progress"),
    ],
    simulated: true,
  },
  {
    grievance_id: "DEMO-1003",
    description: "Water supply interruption",
    category: "Water Supply",
    department: "Demo water department",
    priority: "high",
    registered_at: at(-8),
    sla_deadline_at: at(1),
    escalation_level: 2,
    status: "escalated",
    timeline: [
      event("escalated-submitted", -8, "registered"),
      event("escalated-assigned", -7, "assigned"),
      event("escalated-event", -2, "escalated"),
    ],
    simulated: true,
  },
  {
    grievance_id: "DEMO-1004",
    description: "Streetlight not working",
    category: "Lighting",
    department: "Demo lighting department",
    priority: "normal",
    registered_at: at(-5),
    sla_deadline_at: at(-1),
    escalation_level: 0,
    status: "resolved",
    timeline: [
      event("resolved-submitted", -5, "registered"),
      event("resolved-assigned", -4, "assigned"),
      event("resolved-done", -2, "resolved"),
    ],
    simulated: true,
  },
] satisfies Grievance[];
