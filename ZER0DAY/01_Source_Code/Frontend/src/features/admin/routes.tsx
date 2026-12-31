import { PortalReport } from "../../shared/PortalReport";
import { DashboardLayout } from "../../shared/components/dashboard/layout/DashboardLayout";
import { LivePanel, liveMode } from "../../shared/LivePanel";
import { OperationsOverview } from "../../shared/OperationsOverview";
import { AdminDashboard } from "./pages/AdminDashboard";
import { ReviewsPage } from "./pages/ReviewsPage";
import { PoliciesPage } from "./pages/PoliciesPage";
import { HotspotsPage } from "./pages/HotspotsPage";
import { EscalationsPage } from "./pages/EscalationsPage";
import { SLAConfigPage } from "./pages/SLAConfigPage";

export const adminRoutes = [
  {
    path: "/admin",
    element: <DashboardLayout section="admin" />,
    children: [
      ...(liveMode
        ? [
            {
              path: "performance",
              element: <PortalReport report="performance" />,
            },
          ]
        : []),
      {
        index: true,
        element: liveMode ? (
          <OperationsOverview mode="admin" />
        ) : (
          <AdminDashboard />
        ),
      },
      {
        path: "reviews",
        element: liveMode ? <PortalReport report="reviews" /> : <ReviewsPage />,
      },
      {
        path: "policies",
        element: liveMode ? (
          <PortalReport report="policies" />
        ) : (
          <PoliciesPage />
        ),
      },
      {
        path: "hotspots",
        element: liveMode ? <LivePanel panel="admin" /> : <HotspotsPage />,
      },
      {
        path: "escalations",
        element: liveMode ? (
          <PortalReport report="escalations" />
        ) : (
          <EscalationsPage />
        ),
      },
      {
        path: "sla-config",
        element: liveMode ? <PortalReport report="sla" /> : <SLAConfigPage />,
      },
    ],
  },
];
