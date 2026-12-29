import type { Grievance } from "./contracts";
// Public synthetic examples only. Never send these to the backend.
export const demoAccess = [
  { reference: "DEMO-1042", code: "SAMPLE-42" },
  { reference: "DEMO-1038", code: "SAMPLE-38" },
];
export const demoCases = [
  {
    grievance_id: demoAccess[0].reference,
    description: "Water supply interruption",
    category: "Water Supply",
    department: "Demo water department",
    status: "progress",
    timeline: ["submitted", "assigned", "progress"],
    simulated: true,
  },
  {
    grievance_id: demoAccess[1].reference,
    description: "Streetlight not working",
    category: "Lighting",
    department: "Demo lighting department",
    status: "assigned",
    timeline: ["submitted", "assigned"],
    simulated: true,
  },
] satisfies Grievance[];
