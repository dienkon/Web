// The build injects an inventory of public static files only.
const bundle = self.bundle;
const prefix = "chemdex-tools-";
const key = prefix + bundle?.version;
const marker = "/__tools_ready__";
const urls = new Set(bundle?.urls);
self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

let pending;
async function download(cache) {
  const queue = [...urls];
  async function worker() {
    while (queue.length) {
      const url = queue.pop();
      try {
        const res = await fetch(url, { cache: "reload", credentials: "omit" });
        if (
          !res.ok ||
          res.redirected ||
          (!url.endsWith("/") &&
            !url.endsWith(".html") &&
            res.headers.get("content-type")?.includes("text/html"))
        )
          throw Error(url);
        await cache.put(url, res);
      } catch (error) {
        queue.length = 0;
        throw error;
      }
    }
  }
  const results = await Promise.allSettled(Array.from({ length: 6 }, worker));
  const failure = results.find((x) => x.status === "rejected");
  if (failure) throw failure.reason;
  await cache.put(marker, new Response("ok"));
  for (const name of await caches.keys()) {
    if (
      name !== key &&
      (name.startsWith(prefix) || name.startsWith("chemdex-core-"))
    )
      await caches.delete(name);
  }
}
self.addEventListener("message", (event) => {
  if (!bundle || !["tools-status", "tools-download"].includes(event.data))
    return;
  const port = event.ports[0];
  event.waitUntil(
    (async () => {
      const cache = await caches.open(key);
      if (event.data === "tools-download") {
        pending ??= download(cache).finally(() => {
          pending = null;
        });
        await pending;
      }
      port.postMessage({
        ready: !!(await cache.match(marker)),
        bytes: bundle.bytes,
      });
    })().catch((error) => port.postMessage({ error: String(error) })),
  );
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const file = url.pathname.replace(/\/index\.html$/, "/");
  if (!urls.has(file)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(key);
      if (req.mode !== "navigate") {
        const hit = await cache.match(file);
        if (hit) return hit;
      }
      try {
        return await fetch(req);
      } catch (error) {
        const hit = await cache.match(file);
        if (hit) return hit;
        throw error;
      }
    })(),
  );
});
