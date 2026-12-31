import { DashboardLayout } from "../../shared/components/dashboard/layout/DashboardLayout";
import { LivePanel, liveMode } from "../../shared/LivePanel";
import { DepartmentDashboard } from "./pages/DepartmentDashboard";
import { WorkOrdersPage } from "./pages/WorkOrdersPage";
import { WorkOrderDetailPage } from "./pages/WorkOrderDetailPage";
import { DepartmentReviewPage } from "./pages/DepartmentReviewPage";

export const departmentRoutes = [
  ...(liveMode
    ? [
        {
          path: "/reviewer",
          element: <DashboardLayout section="reviewer" />,
          children: [
            { index: true, element: <LivePanel panel="department" /> },
          ],
        },
      ]
    : []),
  {
    path: "/department",
    element: <DashboardLayout section="department" />,
    children: [
      {
        index: true,
        element: liveMode ? (
          <LivePanel panel="department" />
        ) : (
          <DepartmentDashboard />
        ),
      },
      {
        path: "work-orders",
        element: liveMode ? (
          <LivePanel panel="department" />
        ) : (
          <WorkOrdersPage />
        ),
      },
      {
        path: "work-orders/:id",
        element: liveMode ? (
          <LivePanel panel="department" />
        ) : (
          <WorkOrderDetailPage />
        ),
      },
      {
        path: "review",
        element: liveMode ? (
          <LivePanel panel="department" />
        ) : (
          <DepartmentReviewPage />
        ),
      },
    ],
  },
];
