import { DashboardLayout } from "../../shared/components/dashboard/layout/DashboardLayout";
import { DepartmentDashboard } from "./pages/DepartmentDashboard";
import { WorkOrdersPage } from "./pages/WorkOrdersPage";
import { WorkOrderDetailPage } from "./pages/WorkOrderDetailPage";
import { DepartmentReviewPage } from "./pages/DepartmentReviewPage";

export const departmentRoutes = [
  {
    path: "/department",
    element: <DashboardLayout role="DEPARTMENT_OFFICER" section="department" />,
    children: [
      { index: true, element: <DepartmentDashboard /> },
      { path: "work-orders", element: <WorkOrdersPage /> },
      { path: "work-orders/:id", element: <WorkOrderDetailPage /> },
      { path: "review", element: <DepartmentReviewPage /> },
    ],
  },
];
