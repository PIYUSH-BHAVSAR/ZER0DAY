import { Outlet } from "react-router-dom";
import { useCurrentRole } from "../../../auth/DevRoleContext";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardHeader } from "./DashboardHeader";
import { DemoModeBanner } from "../common/DemoModeBanner";
import type { NavItem } from "./DashboardSidebar";

type DashboardSection = "department" | "admin" | "super-admin" | "reviewer";

interface DashboardLayoutProps {
  section: DashboardSection;
}

const NAV_ITEMS: Record<DashboardSection, NavItem[]> = {
  reviewer: [{ label: "My review queue", path: "/reviewer" }],
  department: [
    { label: "Dashboard", path: "/department" },
    { label: "Work Orders", path: "/department/work-orders" },
    { label: "Review Queue", path: "/department/review" },
  ],
  admin: [
    { label: "Dashboard", path: "/admin" },
    ...(import.meta.env.VITE_DASHBOARD_API_MODE === "real"
      ? [{ label: "Performance", path: "/admin/performance" }]
      : []),
    { label: "Reviews", path: "/admin/reviews" },
    { label: "Policies", path: "/admin/policies" },
    { label: "Hotspots", path: "/admin/hotspots" },
    { label: "Escalations", path: "/admin/escalations" },
    { label: "SLA Config", path: "/admin/sla-config" },
  ],
  "super-admin": [
    { label: "Dashboard", path: "/super-admin" },
    ...(import.meta.env.VITE_DASHBOARD_API_MODE === "real"
      ? [{ label: "AI executions", path: "/super-admin/executions" }]
      : []),
    ...(import.meta.env.VITE_DASHBOARD_API_MODE === "real"
      ? [{ label: "Notifications", path: "/super-admin/notifications" }]
      : []),
    { label: "Observability", path: "/super-admin/observability" },
    { label: "Jobs", path: "/super-admin/jobs" },
    { label: "Audit Logs", path: "/super-admin/audit-logs" },
    { label: "Demo Clock", path: "/super-admin/demo-clock" },
  ],
};

const SECTION_TITLES: Record<DashboardSection, string> = {
  reviewer: "Reviewer Portal",
  department: "Department Portal",
  admin: "Admin Portal",
  "super-admin": "Super Admin Portal",
};

export function DashboardLayout({ section }: DashboardLayoutProps) {
  const role = useCurrentRole();
  const navItems = NAV_ITEMS[section];
  const title = SECTION_TITLES[section];

  return (
    <div
      className="nc nc-dashboard"
      style={{
        display: "flex",
        minHeight: "100vh",
        background: "var(--color-page-bg)",
      }}
    >
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {/* Sidebar */}
      <DashboardSidebar role={role} navItems={navItems} />

      {/* Main area */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <DemoModeBanner />
        <DashboardHeader title={title} role={role} />
        <main
          id="main-content"
          tabIndex={-1}
          style={{
            flex: 1,
            padding: "1.5rem",
            overflowY: "auto",
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
