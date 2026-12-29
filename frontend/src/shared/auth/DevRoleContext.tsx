import React from "react";

export type DevRole =
  | "PUBLIC"
  | "DEPARTMENT_OFFICER"
  | "ADMIN"
  | "SUPER_ADMIN";

interface DevRoleContextValue {
  role: DevRole;
}

const DevRoleContext = React.createContext<DevRoleContextValue>({
  role: "PUBLIC",
});

export function useCurrentRole(): DevRole {
  return React.useContext(DevRoleContext).role;
}

interface DevRoleProviderProps {
  children: React.ReactNode;
}

const ALL_ROLES: DevRole[] = [
  "PUBLIC",
  "DEPARTMENT_OFFICER",
  "ADMIN",
  "SUPER_ADMIN",
];

export function DevRoleProvider({ children }: DevRoleProviderProps) {
  const isDevMode =
    !import.meta.env.PROD &&
    import.meta.env.VITE_DASHBOARD_API_MODE !== "real";

  const [role, setRole] = React.useState<DevRole>("DEPARTMENT_OFFICER");

  if (!isDevMode) {
    return (
      <DevRoleContext.Provider value={{ role: "PUBLIC" }}>
        {children}
      </DevRoleContext.Provider>
    );
  }

  return (
    <DevRoleContext.Provider value={{ role }}>
      {children}
      <div
        style={{
          position: "fixed",
          bottom: "1rem",
          right: "1rem",
          zIndex: 9999,
          background: "#1e293b",
          color: "#f1f5f9",
          borderRadius: "0.5rem",
          padding: "0.5rem 0.75rem",
          fontSize: "0.75rem",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          boxShadow: "0 2px 8px rgba(0,0,0,0.4)",
        }}
        role="complementary"
        aria-label="Development role preview"
      >
        <span
          style={{
            fontWeight: 700,
            letterSpacing: "0.05em",
            color: "#fbbf24",
          }}
        >
          DEV ROLE PREVIEW
        </span>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as DevRole)}
          style={{
            background: "#334155",
            color: "#f1f5f9",
            border: "none",
            borderRadius: "0.25rem",
            padding: "0.125rem 0.25rem",
            fontSize: "0.75rem",
          }}
          aria-label="Select preview role"
        >
          {ALL_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
    </DevRoleContext.Provider>
  );
}
