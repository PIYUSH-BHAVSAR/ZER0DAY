let accessToken: string | undefined;
export function setAccessToken(token?: string) {
  accessToken = token;
}

const CITIZEN_ACCOUNT_KEY = "hf.citizen.account";
type CitizenSession = {
  access: string;
  refresh: string;
  expires: number;
  userId: string;
};
type AuthResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id: string };
};

function accountSession(): CitizenSession | undefined {
  if (typeof sessionStorage === "undefined") return undefined;
  const saved = sessionStorage.getItem(CITIZEN_ACCOUNT_KEY);
  if (!saved) return undefined;
  try {
    const session = JSON.parse(saved) as CitizenSession;
    return session.access &&
      session.refresh &&
      session.userId &&
      Number.isFinite(session.expires)
      ? session
      : undefined;
  } catch {
    return undefined;
  }
}

export function citizenAccountId() {
  return accountSession()?.userId;
}

export function signOutCitizen() {
  sessionStorage.removeItem(CITIZEN_ACCOUNT_KEY);
}

function storeAccount(data: AuthResponse, userId = data.user?.id) {
  if (!data.access_token || !data.refresh_token || !userId)
    throw new Error("Citizen session unavailable.");
  sessionStorage.setItem(
    CITIZEN_ACCOUNT_KEY,
    JSON.stringify({
      access: data.access_token,
      refresh: data.refresh_token,
      expires: Date.now() + 1000 * (data.expires_in ?? 3600),
      userId,
    }),
  );
}

async function citizenAuth(path: string, payload: Record<string, string>) {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Citizen sign-in is unavailable.");
  return fetch(url.replace(/\/$/, "") + "/auth/v1/" + path, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export class CitizenEmailUnconfirmed extends Error {}
export class CitizenEmailRateLimited extends Error {}

async function checkAuthResponse(response: Response) {
  if (response.ok) return;
  const data = await response.json().catch(() => null);
  if (
    response.status === 429 ||
    data?.error_code === "over_email_send_rate_limit"
  )
    throw new CitizenEmailRateLimited();
  if (data?.error_code === "email_not_confirmed")
    throw new CitizenEmailUnconfirmed();
}

export async function resendCitizenConfirmation(email: string) {
  const response = await citizenAuth(
    "resend?redirect_to=" +
      encodeURIComponent(window.location.origin + "/citizen/login"),
    { type: "signup", email: email.trim() },
  );
  await checkAuthResponse(response);
  if (!response.ok) throw new Error("Confirmation request failed.");
}

export async function signInCitizen(
  email: string,
  password: string,
  register = false,
) {
  const response = await citizenAuth(
    register
      ? "signup?redirect_to=" +
          encodeURIComponent(window.location.origin + "/citizen/login")
      : "token?grant_type=password",
    { email, password },
  );
  await checkAuthResponse(response);
  if (!response.ok) {
    throw new Error(
      register
        ? "Could not create your account. Check your email and use at least 8 characters for the password."
        : "Could not sign in. Check your email and password and confirm your email first.",
    );
  }
  const data = (await response.json()) as AuthResponse;
  if (register && !data.access_token) return "confirm_email";
  storeAccount(data);
  try {
    await request("/citizen/cases/review-email", { method: "POST" });
  } catch {
    signOutCitizen();
    throw new Error(
      "Could not activate review emails. Confirm your email and try signing in again.",
    );
  }
  return "signed_in";
}

let accountRefresh: Promise<void> | undefined;
async function ensureAccountSession(account: CitizenSession) {
  if (account.expires > Date.now() + 60000) return;
  accountRefresh ??= (async () => {
    const response = await citizenAuth("token?grant_type=refresh_token", {
      refresh_token: account.refresh,
    });
    if (!response.ok)
      throw new Error("Citizen session expired. Sign in again.");
    const data = (await response.json()) as AuthResponse;
    if (accountSession()?.refresh === account.refresh)
      storeAccount(data, account.userId);
  })().finally(() => {
    accountRefresh = undefined;
  });
  await accountRefresh;
}

let guestToken: string | undefined;
let guestLogin: Promise<void> | undefined;
export async function ensureCitizenSession() {
  const account = accountSession();
  if (account) {
    await ensureAccountSession(account);
    return;
  }
  if (import.meta.env.MODE === "test") return;
  guestToken ??= sessionStorage.getItem("hf.guest") ?? undefined;
  const expires = Number(sessionStorage.getItem("hf.expires"));
  if (guestToken && (!expires || expires > Date.now() + 60000)) return;
  if (!guestLogin) {
    guestLogin = (async () => {
      const url = import.meta.env.VITE_SUPABASE_URL;
      const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      if (!url || !key)
        throw new Error("Supabase browser settings are required");
      const refresh = sessionStorage.getItem("hf.refresh");
      if (guestToken && !refresh) throw new Error("Guest session expired");
      const response = await fetch(
        url +
          (refresh
            ? "/auth/v1/token?grant_type=refresh_token"
            : "/auth/v1/signup"),
        {
          method: "POST",
          headers: { apikey: key, "Content-Type": "application/json" },
          body: JSON.stringify(refresh ? { refresh_token: refresh } : {}),
        },
      );
      if (!response.ok) throw new Error("Guest sign-in failed");
      const session = await response.json();
      if (!session.access_token) throw new Error("Guest session unavailable");
      guestToken = session.access_token;
      sessionStorage.setItem("hf.guest", session.access_token);
      if (session.refresh_token)
        sessionStorage.setItem("hf.refresh", session.refresh_token);
      sessionStorage.setItem(
        "hf.expires",
        String(Date.now() + 1000 * (session.expires_in ?? 3600)),
      );
    })().finally(() => {
      guestLogin = undefined;
    });
  }
  await guestLogin;
}

export async function request(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const base = import.meta.env.VITE_API_BASE_URL || "/api";
  const headers = new Headers(init.headers);
  const citizen = /^\/?(?:api\/)?(?:citizen|intake)\//.test(path);
  const token = citizen
    ? (accountSession()?.access ?? guestToken)
    : accessToken;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (
    init.body &&
    !(init.body instanceof Blob) &&
    !(init.body instanceof FormData)
  )
    headers.set("Content-Type", "application/json");
  const options: RequestInit = { ...init };
  if (Array.from(headers.keys()).length) {
    const values: Record<string, string> = {};
    headers.forEach((value, key) => {
      const original =
        init.headers &&
        !(init.headers instanceof Headers) &&
        !Array.isArray(init.headers)
          ? Object.keys(init.headers).find((k) => k.toLowerCase() === key)
          : undefined;
      values[original || (key === "content-type" ? "Content-Type" : key)] =
        value;
    });
    options.headers = values;
  }
  const response = await fetch(
    base.replace(/\/$/, "") + "/" + path.replace(/^\/?(?:api\/)?/, ""),
    options,
  );
  if (!response.ok)
    throw new Error(`API request failed (${response.status})`, {
      cause: response,
    });
  return response;
}

export async function json<T>(path: string, init?: RequestInit): Promise<T> {
  return (await request(path, init)).json() as Promise<T>;
}
