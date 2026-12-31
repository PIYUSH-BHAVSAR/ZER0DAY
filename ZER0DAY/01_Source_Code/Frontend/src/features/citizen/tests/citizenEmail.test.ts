import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  CitizenEmailRateLimited,
  CitizenEmailUnconfirmed,
  signInCitizen,
  resendCitizenConfirmation,
} from "../../../shared/api/client";

beforeEach(() => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://demo.supabase.co");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "demo");
  vi.stubGlobal("window", { location: { origin: "http://localhost:5173" } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("recognizes unconfirmed accounts and resends only to the submitted email", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error_code: "email_not_confirmed" }, { status: 400 }),
    )
    .mockResolvedValueOnce(Response.json({}));
  vi.stubGlobal("fetch", fetch);
  await expect(
    signInCitizen("demo@example.org", "demo-test"),
  ).rejects.toBeInstanceOf(CitizenEmailUnconfirmed);
  expect(fetch).toHaveBeenCalledTimes(1);
  await resendCitizenConfirmation("demo@example.org");
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
    type: "signup",
    email: "demo@example.org",
  });
  expect(fetch.mock.calls[1][0]).toContain("resend?redirect_to=");
});

it("reports a send limit without retrying or claiming delivery", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json(
        { error_code: "over_email_send_rate_limit" },
        { status: 429 },
      ),
    );
  vi.stubGlobal("fetch", fetch);
  await expect(
    resendCitizenConfirmation("demo@example.org"),
  ).rejects.toBeInstanceOf(CitizenEmailRateLimited);
  expect(fetch).toHaveBeenCalledTimes(1);
});
