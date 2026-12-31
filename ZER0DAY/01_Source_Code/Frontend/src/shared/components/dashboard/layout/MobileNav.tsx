import React from "react";
import { NavLink } from "react-router-dom";

interface NavItem {
  label: string;
  path: string;
}

interface MobileNavProps {
  navItems: NavItem[];
}

export function MobileNav({ navItems }: MobileNavProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <button
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{
          background: "transparent",
          border: "none",
          color: "var(--color-text-primary)",
          cursor: "pointer",
          padding: "0.5rem",
          fontSize: "1.25rem",
        }}
      >
        {/* Hamburger / close icon */}
        {open ? "✕" : "☰"}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Navigation menu"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9000,
            display: "flex",
          }}
          onClick={() => setOpen(false)}
        >
          {/* Overlay */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
            }}
          />
          {/* Drawer */}
          <nav
            aria-label="Mobile navigation"
            style={{
              position: "relative",
              width: "16rem",
              backgroundColor: "var(--color-sidebar-bg)",
              height: "100%",
              overflowY: "auto",
              zIndex: 1,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: "1rem",
                display: "flex",
                justifyContent: "flex-end",
                borderBottom: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <button
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94A3B8",
                  cursor: "pointer",
                  fontSize: "1.25rem",
                }}
              >
                ✕
              </button>
            </div>
            <ul style={{ listStyle: "none", margin: 0, padding: "0.5rem 0" }}>
              {navItems.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path.split("/").length <= 2}
                    onClick={() => setOpen(false)}
                    style={({ isActive }) => ({
                      display: "block",
                      padding: "0.75rem 1.25rem",
                      color: isActive ? "#FFFFFF" : "#94A3B8",
                      background: isActive
                        ? "rgba(255,255,255,0.1)"
                        : "transparent",
                      textDecoration: "none",
                      fontSize: "0.9375rem",
                      fontWeight: isActive ? 600 : 400,
                      borderLeft: isActive
                        ? "3px solid var(--color-primary)"
                        : "3px solid transparent",
                    })}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
