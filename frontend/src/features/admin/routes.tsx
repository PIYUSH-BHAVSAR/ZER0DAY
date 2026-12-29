import { DashboardLayout } from "../../shared/components/dashboard/layout/DashboardLayout";
import { AdminDashboard } from "./pages/AdminDashboard";
import { ReviewsPage } from "./pages/ReviewsPage";
import { PoliciesPage } from "./pages/PoliciesPage";
import { HotspotsPage } from "./pages/HotspotsPage";
import { EscalationsPage } from "./pages/EscalationsPage";
import { SLAConfigPage } from "./pages/SLAConfigPage";

export const adminRoutes = [
  {
    path: "/admin",
    element: <DashboardLayout role="ADMIN" section="admin" />,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: "reviews", element: <ReviewsPage /> },
      { path: "policies", element: <PoliciesPage /> },
      { path: "hotspots", element: <HotspotsPage /> },
      { path: "escalations", element: <EscalationsPage /> },
      { path: "sla-config", element: <SLAConfigPage /> },
    ],
  },
];
