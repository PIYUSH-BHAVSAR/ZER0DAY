import { DashboardLayout } from "../../shared/components/dashboard/layout/DashboardLayout";
import { SuperAdminDashboard } from "./pages/SuperAdminDashboard";
import { ObservabilityPage } from "./pages/ObservabilityPage";
import { JobsPage } from "./pages/JobsPage";
import { AuditLogsPage } from "./pages/AuditLogsPage";
import { DemoClockPage } from "./pages/DemoClockPage";

export const superadminRoutes = [
  {
    path: "/super-admin",
    element: <DashboardLayout role="SUPER_ADMIN" section="super-admin" />,
    children: [
      { index: true, element: <SuperAdminDashboard /> },
      { path: "observability", element: <ObservabilityPage /> },
      { path: "jobs", element: <JobsPage /> },
      { path: "audit-logs", element: <AuditLogsPage /> },
      { path: "demo-clock", element: <DemoClockPage /> },
    ],
  },
];
