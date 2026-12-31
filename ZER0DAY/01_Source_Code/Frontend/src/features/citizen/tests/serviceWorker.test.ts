// @ts-expect-error The frontend intentionally has no Node type package.
import { readFileSync } from "node:fs";
// @ts-expect-error The frontend intentionally has no Node type package.
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

it("limits the citizen worker cache path to shell and versioned assets", async () => {
  const code = readFileSync(
    new URL("../../../../public/citizen/sw.js", import.meta.url),
    "utf8",
  );
  const listeners = new Map<
    string,
    (event: {
      request: Request;
      respondWith: (value: Promise<Response>) => void;
    }) => void
  >();
  const put = vi.fn();
  const match = vi.fn().mockResolvedValue(undefined);
  const fetch = vi.fn().mockResolvedValue(
    new Response("asset", {
      status: 200,
      headers: { "Content-Type": "application/javascript" },
    }),
  );
  runInNewContext(code, {
    self: {
      location: { origin: "https://example.test" },
      addEventListener: (
        type: string,
        fn: (event: {
          request: Request;
          respondWith: (value: Promise<Response>) => void;
        }) => void,
      ) => listeners.set(type, fn),
    },
    caches: {
      open: vi.fn().mockResolvedValue({ put, match }),
      keys: vi.fn().mockResolvedValue([]),
    },
    fetch,
    Response,
    URL,
  });
  const handle = listeners.get("fetch")!;
  const respondWith = vi.fn();
  for (const path of [
    "/api/grievances/secret",
    "/api/speech/synthesize",
    "/auth/session",
    "/public/issues",
    "/staff/dashboard",
  ]) {
    handle({
      request: new Request("https://example.test" + path),
      respondWith,
    });
  }
  handle({
    request: new Request("https://example.test/assets/index-abcdef12.js", {
      headers: { Authorization: "Bearer private" },
    }),
    respondWith,
  });
  expect(respondWith).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
  handle({
    request: new Request("https://example.test/assets/index-abcdef12.js"),
    respondWith,
  });
  expect(respondWith).toHaveBeenCalledTimes(1);
  await respondWith.mock.calls[0][0];
  expect(put).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  fetch.mockResolvedValueOnce(
    new Response("login", {
      headers: { "Content-Type": "text/html", "Set-Cookie": "session=private" },
    }),
  );
  const second = vi.fn();
  handle({
    request: new Request("https://example.test/assets/other-abcdef12.js"),
    respondWith: second,
  });
  await second.mock.calls[0][0];
  expect(put).toHaveBeenCalledTimes(1);
});

it("preloads only the static citizen shell and hashed build assets", async () => {
  const code = readFileSync(
    new URL("../../../../public/citizen/sw.js", import.meta.url),
    "utf8",
  );
  let install:
    ((event: { waitUntil: (task: Promise<void>) => void }) => void) | undefined;
  const put = vi.fn();
  const fetch = vi.fn((path: string) =>
    path === "/citizen/"
      ? Promise.resolve(
          new Response(
            '<script src="/assets/index-abcdef12.js"></script><div id="root"></div><a href="/api/grievances/secret">x</a>',
            { headers: { "Content-Type": "text/html" } },
          ),
        )
      : Promise.resolve(
          new Response("asset", {
            headers: { "Content-Type": "application/javascript" },
          }),
        ),
  );
  runInNewContext(code, {
    self: {
      location: { origin: "https://example.test" },
      addEventListener: (type: string, fn: typeof install) => {
        if (type === "install") install = fn;
      },
    },
    caches: { open: vi.fn().mockResolvedValue({ put }) },
    fetch,
    Response,
    URL,
  });
  let task: Promise<void> | undefined;
  install!({
    waitUntil: (value) => {
      task = value;
    },
  });
  await task;
  expect(fetch.mock.calls.map(([path]) => path)).toEqual([
    "/citizen/",
    "/assets/index-abcdef12.js",
  ]);
  expect(put.mock.calls.map(([path]) => path)).toEqual([
    "/citizen/",
    "/assets/index-abcdef12.js",
  ]);
});
