import { PortalReport } from "../../shared/PortalReport";
import { DashboardLayout } from "../../shared/components/dashboard/layout/DashboardLayout";
import { LivePanel, liveMode } from "../../shared/LivePanel";
import { OperationsOverview } from "../../shared/OperationsOverview";
import { SuperAdminDashboard } from "./pages/SuperAdminDashboard";
import { ObservabilityPage } from "./pages/ObservabilityPage";
import { JobsPage } from "./pages/JobsPage";
import { AuditLogsPage } from "./pages/AuditLogsPage";
import { DemoClockPage } from "./pages/DemoClockPage";

export const superadminRoutes = [
  {
    path: "/super-admin",
    element: <DashboardLayout section="super-admin" />,
    children: [
      ...(liveMode
        ? [
            {
              path: "executions",
              element: <PortalReport report="executions" />,
            },
          ]
        : []),
      ...(liveMode
        ? [
            {
              path: "notifications",
              element: <PortalReport report="notifications" />,
            },
          ]
        : []),
      {
        index: true,
        element: liveMode ? (
          <OperationsOverview mode="super-admin" />
        ) : (
          <SuperAdminDashboard />
        ),
      },
      {
        path: "observability",
        element: liveMode ? (
          <LivePanel panel="super-admin" />
        ) : (
          <ObservabilityPage />
        ),
      },
      {
        path: "jobs",
        element: liveMode ? <PortalReport report="jobs" /> : <JobsPage />,
      },
      {
        path: "audit-logs",
        element: liveMode ? (
          <PortalReport report="events" />
        ) : (
          <AuditLogsPage />
        ),
      },
      {
        path: "demo-clock",
        element: liveMode ? (
          <LivePanel panel="super-admin" />
        ) : (
          <DemoClockPage />
        ),
      },
    ],
  },
];
