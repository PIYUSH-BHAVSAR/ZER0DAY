import React from "react";
import { NavLink, Link } from "react-router-dom";

interface PublicLayoutProps {
  children: React.ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        background: "var(--color-page-bg)",
      }}
    >
      {/* Header */}
      <header
        style={{
          background: "var(--color-surface)",
          borderBottom: "1px solid var(--color-border)",
          padding: "0 1.5rem",
        }}
      >
        <div
          style={{
            maxWidth: "72rem",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            height: "3.5rem",
            gap: "1rem",
          }}
        >
          <Link
            to="/"
            style={{
              fontWeight: 700,
              fontSize: "1rem",
              color: "var(--color-primary)",
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            HackFusion
          </Link>

          <nav
            aria-label="Public navigation"
            style={{ display: "flex", gap: "1.5rem", alignItems: "center" }}
          >
            <NavLink
              to="/"
              end
              style={({ isActive }) => ({
                fontSize: "0.9375rem",
                color: isActive
                  ? "var(--color-primary)"
                  : "var(--color-text-secondary)",
                textDecoration: "none",
                fontWeight: isActive ? 600 : 400,
              })}
            >
              Home
            </NavLink>
            <NavLink
              to="/transparency"
              style={({ isActive }) => ({
                fontSize: "0.9375rem",
                color: isActive
                  ? "var(--color-primary)"
                  : "var(--color-text-secondary)",
                textDecoration: "none",
                fontWeight: isActive ? 600 : 400,
              })}
            >
              Transparency
            </NavLink>
            <NavLink
              to="/public/issues"
              style={({ isActive }) => ({
                fontSize: "0.9375rem",
                color: isActive
                  ? "var(--color-primary)"
                  : "var(--color-text-secondary)",
                textDecoration: "none",
                fontWeight: isActive ? 600 : 400,
              })}
            >
              Public Issues
            </NavLink>
          </nav>

          <Link
            to="/citizen"
            style={{
              padding: "0.5rem 1rem",
              background: "var(--color-primary)",
              color: "#fff",
              borderRadius: "0.375rem",
              textDecoration: "none",
              fontSize: "0.875rem",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            File Complaint
          </Link>
        </div>
      </header>

      {/* Main content */}
      <main style={{ flex: 1 }}>{children}</main>

      {/* Footer */}
      <footer
        style={{
          background: "var(--color-surface)",
          borderTop: "1px solid var(--color-border)",
          padding: "1rem 1.5rem",
          textAlign: "center",
          fontSize: "0.8125rem",
          color: "var(--color-text-secondary)",
        }}
      >
        HackFusion 4.0 — Prototype. Not an official service.
      </footer>
    </div>
  );
}
