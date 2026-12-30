// Only a completely downloaded version is eligible for offline reads.
// Metadata lives outside versioned caches so a new worker can still serve A.
const bundle = self.bundle;
const prefix = "chemdex-tools-";
const key = prefix + bundle?.version;
const marker = "/__tools_ready__";
const pointer = "/__tools_active__";
const metadata = () => caches.open("chemdex-package-state");
const urls = new Set(bundle?.urls);
const pathname = request => new URL(request.url).pathname;
const pinPath = id => "/__tools_tab__/" + encodeURIComponent(id);

async function readRecord(path) {
  const response = await (await metadata()).match(path);
  return response ? response.json() : null;
}

async function saveRecord(path, value) {
  await (await metadata()).put(path, Response.json(value));
}

async function activate() {
  // Preserve a completed package from the previous marker-only worker.
  if (!(await readRecord(pointer))) {
    for (const name of (await caches.keys()).reverse()) {
      if (!name.startsWith(prefix)) continue;
      const cache = await caches.open(name);
      if (!(await cache.match(marker))) continue;
      const paths = (await cache.keys()).map(pathname).filter(p => p !== marker);
      if (paths.length) {
        await saveRecord(pointer, { name, urls: paths });
        break;
      }
    }
  }
  await self.clients.claim();
}
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(activate()));

async function completeness(record) {
  if (!record) return false;
  const cache = await caches.open(record.name);
  const stored = new Set((await cache.keys()).map(pathname));
  return stored.has(marker) && record.urls.every(url => stored.has(url));
}

async function verify(url, response) {
  if (!response?.ok || response.redirected ||
      (!url.endsWith("/") && !url.endsWith(".html") &&
       response.headers.get("content-type")?.includes("text/html"))) return false;
  if (!bundle.checksums) return true;
  const digest = await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer());
  const hex = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, "0")).join("");
  return hex === bundle.checksums[url];
}

async function collect(active) {
  const meta = await metadata();
  const live = new Set((await self.clients.matchAll({ type: "window", includeUncontrolled: true }))
    .map(client => pinPath(client.id)));
  const keep = new Set([active.name]);
  for (const request of await meta.keys()) {
    const path = pathname(request);
    if (!path.startsWith("/__tools_tab__/")) continue;
    if (!live.has(path)) await meta.delete(request);
    else keep.add((await readRecord(path))?.name);
  }
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && !keep.has(name)) await caches.delete(name);
  }
}

let pending;
let controller;
const subscribers = new Set();
async function download(signal) {
  const old = await readRecord(pointer);
  const cache = await caches.open(key);
  const queue = [...urls];
  let done = 0;
  async function worker() {
    while (queue.length) {
      signal.throwIfAborted();
      const url = queue.pop();
      try {
        // Resume interrupted downloads and repair only changed/missing files.
        if (!(await verify(url, await cache.match(url)))) {
          const response = await fetch(url, { cache: "reload", credentials: "omit", signal });
          if (!(await verify(url, response))) throw Error(url);
          await cache.put(url, response);
        }
        done++;
        if (done % 10 === 0 && urls.size > 10) {
          for (const port of subscribers) port.postMessage({ progress: done, total: urls.size });
        }
      } catch (error) {
        queue.length = 0;
        throw error;
      }
    }
  }
  const results = await Promise.allSettled(Array.from({ length: 6 }, worker));
  const failure = results.find(x => x.status === "rejected");
  if (failure) throw failure.reason;
  signal.throwIfAborted();
  await cache.put(marker, new Response("ok"));
  const next = { name: key, urls: bundle.urls };
  if (!(await completeness(next))) throw Error("Incomplete package");
  if (old && old.name !== key) {
    // Keep already open offline documents on the version that served them.
    for (const client of await self.clients.matchAll({ type: "window" })) {
      const path = pinPath(client.id);
      if (old.urls.includes(new URL(client.url).pathname) && !(await readRecord(path)))
        await saveRecord(path, old);
    }
  }
  signal.throwIfAborted();
  await saveRecord(pointer, next);
  await collect(next).catch(() => {});
}

self.addEventListener("message", event => {
  if (!bundle) return;
  if (event.data === "tools-cancel") {
    controller?.abort();
    return;
  }
  if (!["tools-status", "tools-download"].includes(event.data)) return;
  const port = event.ports[0];
  if (!port) return;
  event.waitUntil((async () => {
    if (event.data === "tools-download") {
      subscribers.add(port);
      if (!pending) {
        controller = new AbortController();
        pending = download(controller.signal).finally(() => { pending = controller = null; });
      }
      await pending;
    }
    const active = await readRecord(pointer);
    const ready = await completeness(active);
    port.postMessage({ ready, incomplete: !!active && !ready, update: ready && active.name !== key,
      bytes: bundle.bytes });
  })().catch(error => port.postMessage({ error: String(error), cancelled: error.name === "AbortError" }))
    .finally(() => subscribers.delete(port)));
});

self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || req.headers.has("range")) return;
  if (/^\/assets\/periodic-table\/minerals\/[a-z0-9-]+\.glb$/i.test(url.pathname)) {
    event.respondWith((async()=>{
      const cache=await caches.open('chemdex-minerals');
      try {
        const response=await fetch(req);
        if(response.status===200 && !response.headers.get('content-type')?.includes('text/html'))
          await cache.put(req,response.clone()).catch(()=>{});
        return response;
      } catch(error) {const saved=await cache.match(req);if(saved)return saved;throw error}
    })());
    return;
  }
  const file = req.mode === 'navigate' && /^\/dau-truong\/(practice|solo|login)\/?$/.test(url.pathname)
    ? '/dau-truong/' : url.pathname.replace(/\/index\.html$/, "/");
  event.respondWith((async () => {
    const navigate = req.mode === "navigate";
    const pinned = !navigate && event.clientId ? await readRecord(pinPath(event.clientId)) : null;
    const active = pinned || await readRecord(pointer);
    if (!active?.urls.includes(file) && !(navigate && urls.has(file))) return fetch(req);
    if (navigate) {
      try {
        const online = await fetch(req);
        if (online.ok) {
          // A network document can already be B while A is still the last
          // complete package. Never assign such a tab to A at promotion.
          if (event.resultingClientId && active?.name !== key && urls.has(file)) {
            const current = { name: key, urls: bundle.urls, network: true };
            await saveRecord(pinPath(event.resultingClientId), current).catch(() => {});
          }
          return online;
        }
        if (!active?.urls.includes(file) || ![404, 503].includes(online.status)) return online;
        const saved = await (await caches.open(active.name)).match(file);
        if (!saved) return online;
      } catch { /* disconnected */ }
      if (!active?.urls.includes(file)) return Response.error();
      if (event.resultingClientId) await saveRecord(pinPath(event.resultingClientId), active);
    }
    if (pinned?.network && pinned.name === key && pinned.name !== (await readRecord(pointer))?.name) {
      // Before publication, only the network or this version's verified
      // partial cache can supply a module for a network-opened document.
      try { return await fetch(req); } catch { /* matching cached asset below */ }
    }
    // Online pages from a newer build must not load old unversioned resources.
    if (!navigate && !pinned && active.name !== key) {
      try { return await fetch(req); } catch { /* previous complete package */ }
    }
    const cached = await (await caches.open(active.name)).match(file);
    return cached || fetch(req);
  })().catch(() => fetch(req)));
});
