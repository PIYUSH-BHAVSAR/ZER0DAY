import React from "react";
import { NavLink } from "react-router-dom";
import type { DevRole } from "../../../auth/DevRoleContext";

export interface NavItem {
  label: string;
  path: string;
}

interface DashboardSidebarProps {
  role: DevRole;
  navItems: NavItem[];
  onClose?: () => void;
}

export function DashboardSidebar({ navItems, onClose }: DashboardSidebarProps) {
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <nav
      aria-label="Sidebar navigation"
      style={{
        width: collapsed ? "3.5rem" : "14rem",
        minHeight: "100vh",
        backgroundColor: "var(--color-sidebar-bg)",
        display: "flex",
        flexDirection: "column",
        transition: "width 0.2s ease",
        flexShrink: 0,
      }}
    >
      {/* Collapse toggle */}
      <div
        style={{
          display: "flex",
          justifyContent: collapsed ? "center" : "flex-end",
          padding: "0.75rem",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <button
          onClick={() => {
            setCollapsed((c) => !c);
            if (onClose) onClose();
          }}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          style={{
            background: "transparent",
            border: "none",
            color: "#94A3B8",
            cursor: "pointer",
            padding: "0.25rem",
            borderRadius: "0.25rem",
            fontSize: "1rem",
          }}
        >
          {collapsed ? "→" : "←"}
        </button>
      </div>

      {/* Nav links */}
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: "0.5rem 0",
          flex: 1,
        }}
      >
        {navItems.map((item) => (
          <li key={item.path}>
            <NavLink
              to={item.path}
              end={item.path.split("/").length <= 2}
              style={({ isActive }) => ({
                display: "flex",
                alignItems: "center",
                gap: "0.625rem",
                padding: collapsed ? "0.625rem" : "0.625rem 1rem",
                justifyContent: collapsed ? "center" : "flex-start",
                color: isActive ? "#FFFFFF" : "#94A3B8",
                background: isActive ? "rgba(255,255,255,0.1)" : "transparent",
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: isActive ? 600 : 400,
                borderLeft: isActive
                  ? "3px solid var(--color-primary)"
                  : "3px solid transparent",
                transition: "background 0.1s, color 0.1s",
              })}
              aria-current={undefined}
            >
              {collapsed ? item.label.charAt(0).toUpperCase() : item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
