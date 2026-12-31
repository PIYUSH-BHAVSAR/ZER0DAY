/* Citizen-only offline shell. No API or private response is cached. */
const CACHE = "hackfusion-citizen-shell-v1";
const PREFIX = "hackfusion-citizen-shell-";
const SHELL = "/citizen/";
const asset = (path) => /^\/assets\/[\w.-]+-[\w-]{6,}\.(?:js|css|png|svg|webmanifest)$/.test(path);
const cacheable = (response) =>
  response.ok &&
  !response.redirected &&
  !response.headers.has("set-cookie") &&
  !/private|no-store/i.test(response.headers.get("cache-control") || "");
const staticType = (path, response) => {
  const type = response.headers.get("content-type") || "";
  if (path.endsWith(".js")) return /javascript/i.test(type);
  if (path.endsWith(".css")) return /text\/css/i.test(type);
  if (path.endsWith(".png")) return /image\/png/i.test(type);
  if (path.endsWith(".svg")) return /image\/svg\+xml/i.test(type);
  return /json/i.test(type);
};

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const response = await fetch(SHELL, { cache: "reload", credentials: "omit" });
    if (!cacheable(response) || !/text\/html/i.test(response.headers.get("content-type") || "")) return;
    const html = await response.clone().text();
    const paths = [...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)]
      .map((match) => match[1]).filter(asset);
    if (!html.includes('<div id="root"') || !paths.some((path) => path.endsWith(".js"))) return;
    const cache = await caches.open(CACHE);
    await cache.put(SHELL, new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
    await Promise.all(paths.map(async (path) => {
      const staticResponse = await fetch(path, { credentials: "omit" });
      if (cacheable(staticResponse) && staticType(path, staticResponse)) await cache.put(path, staticResponse);
    }));
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("authorization")) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && /^\/citizen\/(?:chat|track|login|profile)?\/?$/.test(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => {
      const shell = await (await caches.open(CACHE)).match(SHELL);
      return shell || Response.error();
    }));
    return;
  }
  if (!asset(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (cacheable(response) && staticType(url.pathname, response)) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
