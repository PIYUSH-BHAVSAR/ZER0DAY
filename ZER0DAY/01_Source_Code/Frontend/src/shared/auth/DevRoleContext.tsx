import { ConnectBrand } from "../ConnectBrand";
import { Navigate, useLocation } from "react-router-dom";
import React from "react";
import { json, setAccessToken } from "../api/client";

export type DevRole = "PUBLIC" | "DEPARTMENT_OFFICER" | "ADMIN" | "SUPER_ADMIN";

type Grant = { role: string; department_id: string | null };
export const StaffGrants = React.createContext<Grant[]>([]);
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
  if (import.meta.env.VITE_DASHBOARD_API_MODE === "real") {
    return <LiveRoleProvider>{children}</LiveRoleProvider>;
  }
  return <PreviewRoleProvider>{children}</PreviewRoleProvider>;
}

function LiveRoleProvider({ children }: DevRoleProviderProps) {
  const { pathname } = useLocation();
  const section = pathname.split("/")[1];
  const [grants, setGrants] = React.useState<Grant[]>([]);
  const allowed: Record<string, string[]> = {
    admin: ["admin"],
    department: ["officer", "supervisor", "senior_officer"],
    reviewer: ["reviewer"],
    "super-admin": ["super_admin"],
  };
  const required = Object.prototype.hasOwnProperty.call(allowed, section)
    ? allowed[section]
    : undefined;
  const authorizedHome = [
    "super-admin",
    "admin",
    "reviewer",
    "department",
  ].find((candidate) =>
    allowed[candidate].some((r) => grants.some((g) => g.role === r)),
  );
  const [role, setRole] = React.useState<DevRole>("PUBLIC");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [visible, setVisible] = React.useState(false);
  const panel =
    section === "reviewer"
      ? "Reviewer"
      : section === "super-admin"
        ? "Super admin"
        : section === "department"
          ? "Department"
          : "Admin";
  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const url = import.meta.env.VITE_SUPABASE_URL;
      const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      if (!url || !key) throw new Error("Configure Supabase browser settings");
      const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          password: data.get("password"),
        }),
      });
      if (!response.ok) throw new Error("Login failed");
      const session = await response.json();
      setAccessToken(session.access_token);
      const principal = await json<{ grants: Grant[] }>("/auth/me");
      const roles = principal.grants.map((g) => g.role);
      setGrants(principal.grants);
      if (!roles.length) throw new Error("No staff role assigned");
      setRole(
        roles.includes("super_admin")
          ? "SUPER_ADMIN"
          : roles.includes("admin")
            ? "ADMIN"
            : roles.some((r) =>
                  [
                    "officer",
                    "supervisor",
                    "senior_officer",
                    "reviewer",
                  ].includes(r),
                )
              ? "DEPARTMENT_OFFICER"
              : "PUBLIC",
      );
      setError("");
    } catch (e) {
      setAccessToken();
      setGrants([]);
      setRole("PUBLIC");
      setError(e instanceof Error ? e.message : "Login failed");
    } finally {
      setBusy(false);
      setVisible(false);
    }
  }
  return (
    <DevRoleContext.Provider value={{ role }}>
      {required && (
        <>
          {role === "PUBLIC" ? (
            <main className="nc-login grid min-h-dvh place-items-center bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-100 px-4 py-10 text-slate-900">
              <form
                onSubmit={login}
                aria-label="Staff login"
                className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-10"
              >
                <div className="mb-7">
                  <ConnectBrand />
                </div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  {panel} sign in
                </h1>
                <p className="mt-2 mb-7 text-sm text-slate-600">
                  Use your staff account to access the dashboard.
                </p>
                <label htmlFor="staff-email" className="text-sm font-medium">
                  Work email
                </label>
                <input
                  id="staff-email"
                  className="mt-2 mb-5 block w-full rounded-xl border border-slate-300 px-4 py-3 focus:border-blue-600 focus:ring-3 focus:ring-blue-100 focus:outline-none"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="name@example.org"
                  required
                />
                <label htmlFor="staff-password" className="text-sm font-medium">
                  Password
                </label>
                <div className="relative mt-2">
                  <input
                    id="staff-password"
                    className="block w-full rounded-xl border border-slate-300 py-3 pl-4 pr-18 focus:border-blue-600 focus:ring-3 focus:ring-blue-100 focus:outline-none"
                    name="password"
                    type={visible ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-1 cursor-pointer px-3 text-sm font-medium text-blue-700 hover:underline"
                    aria-controls="staff-password"
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? "Hide" : "Show"}
                  </button>
                </div>
                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"
                  >
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="mt-7 w-full cursor-pointer rounded-xl bg-blue-700 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  {busy ? "Signing in…" : "Sign in"}
                </button>
                <a
                  className="mt-6 block text-center text-sm font-medium text-blue-700 hover:underline"
                  href="/citizen"
                >
                  Go to citizen services
                </a>
              </form>
            </main>
          ) : (
            <button
              className="nc-out"
              onClick={() => {
                setAccessToken();
                setGrants([]);
                setRole("PUBLIC");
              }}
            >
              Sign out
            </button>
          )}
        </>
      )}
      {!required || required.some((r) => grants.some((g) => g.role === r)) ? (
        <StaffGrants.Provider value={grants}>{children}</StaffGrants.Provider>
      ) : (
        role !== "PUBLIC" &&
        (authorizedHome ? (
          <Navigate to={`/${authorizedHome}`} replace />
        ) : (
          <main className="nc-login grid min-h-dvh place-items-center bg-slate-50 px-4">
            <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8">
              <h1 className="text-2xl font-bold">Staff access unavailable</h1>
              <p className="mt-3 text-slate-600">
                This account has no supported staff panel. Sign out and use an
                account with an assigned staff role.
              </p>
            </div>
          </main>
        ))
      )}
    </DevRoleContext.Provider>
  );
}

function PreviewRoleProvider({ children }: DevRoleProviderProps) {
  const isDevMode =
    !import.meta.env.PROD && import.meta.env.VITE_DASHBOARD_API_MODE !== "real";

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
