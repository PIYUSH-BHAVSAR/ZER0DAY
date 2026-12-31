import type { DevRole } from "../../../auth/DevRoleContext";

interface DashboardHeaderProps {
  title: string;
  role: DevRole;
}

const ROLE_LABELS: Record<DevRole, string> = {
  PUBLIC: "Public",
  DEPARTMENT_OFFICER: "Department Officer",
  ADMIN: "Admin",
  SUPER_ADMIN: "Super Admin",
};

const ROLE_COLORS: Record<DevRole, { bg: string; color: string }> = {
  PUBLIC: { bg: "#F1F5F9", color: "#475569" },
  DEPARTMENT_OFFICER: { bg: "#DBEAFE", color: "#1E40AF" },
  ADMIN: { bg: "#FEF3C7", color: "#92400E" },
  SUPER_ADMIN: { bg: "#FEE2E2", color: "#991B1B" },
};

export function DashboardHeader({ title, role }: DashboardHeaderProps) {
  const roleStyle = ROLE_COLORS[role];
  const isDevMode = !import.meta.env.PROD;

  return (
    <header
      style={{
        padding: "0.75rem 1.5rem",
        borderBottom: "1px solid var(--color-border)",
        background: "var(--color-surface)",
        boxShadow: "var(--shadow-sm)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
        minHeight: "3.5rem",
      }}
    >
      <h1
        style={{
          margin: 0,
          fontSize: "1rem",
          fontWeight: 600,
          color: "var(--color-text-primary)",
        }}
      >
        {title}
      </h1>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        {isDevMode && (
          <span
            style={{
              fontSize: "0.6875rem",
              padding: "0.125rem 0.375rem",
              background: "#F1F5F9",
              color: "#64748B",
              borderRadius: "0.25rem",
              fontWeight: 600,
              letterSpacing: "0.05em",
            }}
          >
            DEV
          </span>
        )}
        <span
          style={{
            fontSize: "0.75rem",
            fontWeight: 600,
            padding: "0.2rem 0.6rem",
            borderRadius: "9999px",
            background: roleStyle.bg,
            color: roleStyle.color,
          }}
        >
          {ROLE_LABELS[role]}
        </span>
      </div>
    </header>
  );
}
