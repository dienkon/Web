// Local diagnostic for the plan. Uses a fresh browser context and synthetic data.
// Run from ChemDex with node docs/plan-2026-12-14/probe-offline.mjs msedge
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { engine, options, recordBrowser } from './probe-engines.mjs';
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "node:http";
import { once } from "node:events";

const worker = readFileSync(new URL("../../sw.js", import.meta.url), "utf8");
const urls = ["/first", "/second"];
const modulePath = id => "/lazy-" + id + ".js";
let version = "A";
let fail = false;
let corrupt = false;
let downloads = 0;
let disconnected = false;
const server = createServer((req, res) => {
  if (disconnected) return req.socket.destroy();
  res.setHeader("Cache-Control", "no-store");
  if (req.url === "/sw.js") {
    res.setHeader("Content-Type", "application/javascript");
    const digest = createHash("sha256").update(version).digest("hex");
    const paths = [...urls, modulePath(version)];
    const bundle = { version, bytes: paths.length, urls: paths, checksums: Object.fromEntries(paths.map(url => [url, digest])) };
    return res.end("self.bundle=" + JSON.stringify(bundle) + ";\n" + worker);
  }
  res.setHeader("Content-Type", req.url === "/" ? "text/html" : "text/plain");
  if (fail && req.url === "/second") res.statusCode = 503;
  if (req.url.startsWith("/lazy-") && req.url !== modulePath(version)) res.statusCode = 404;
  if (urls.includes(req.url) || req.url.startsWith("/lazy-")) downloads++;
  res.end(corrupt && req.url === "/second" ? "X" : version);
});

let context;
const profile = mkdtempSync(resolve('.cache', 'upgrade-'));
server.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  context = await engine.launchPersistentContext(profile, options);
  recordBrowser(context.browser());
  // Some engines keep worker requests online during Playwright's page-only
  // network emulation. Disconnect the fixture server as well.
  const setOffline = async value => {
    disconnected = value;
    await context.setOffline(value);
  };
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const message = (action) => page.evaluate((action) => new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timeout = setTimeout(() => reject(Error("No worker reply")), 15000);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(data);
    };
    navigator.serviceWorker.controller.postMessage(action, [channel.port2]);
  }), action);
  const readOffline = async () => {
    await setOffline(true);
    try {
      return await page.evaluate((urls) => Promise.all(urls.map(async (url) => {
        try {
          const response = await fetch(url);
          return response.ok ? await response.text() : String(response.status);
        } catch {
          return "ERROR";
        }
      })), urls);
    } finally {
      await setOffline(false);
    }
  };

  const initial = await message("tools-download");
  assert.equal(initial.ready, true, JSON.stringify(initial));
  assert.deepEqual(await readOffline(), ["A", "A"]);
  const oldTab = await context.newPage();
  const documentUrl = new URL("/first", page.url()).href;
  const lazy = (tab, path = "/second") => tab.evaluate(async path => {
    const response = await fetch(path);
    if (!response.ok) throw Error("Missing " + path);
    return response.text();
  }, path);
  await setOffline(true);
  await oldTab.goto(documentUrl);
  assert.equal(await lazy(oldTab), "A");
  await setOffline(false);
  version = "B";
  fail = true;
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const changed = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("No controller change")), 15000);
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
    });
    await Promise.all([registration.update(), changed]);
  });
  const interrupted = await message("tools-download");
  const oldFile = await page.evaluate(async () =>
    (await (await caches.open("chemdex-tools-A")).match("/second"))?.text());
  assert.ok(interrupted.error);
  if (oldFile !== "A") console.log('cache diagnostics', interrupted, await page.evaluate(async () =>
    Promise.all((await caches.keys()).map(async name => [name, (await (await caches.open(name)).keys()).map(r=>r.url)]))));
  assert.equal(oldFile, "A");
  assert.deepEqual(await readOffline(), ["A", "A"]);
  fail = false;
  corrupt = true;
  assert.ok((await message("tools-download")).error);
  assert.deepEqual(await readOffline(), ["A", "A"]);
  corrupt = false;
  const onlineB = await context.newPage();
  await onlineB.goto(documentUrl);
  assert.equal(await lazy(onlineB), "B");
  assert.equal((await message("tools-download")).ready, true);
  assert.deepEqual(await readOffline(), ["B", "B"]);
  await setOffline(true);
  const newTab = await context.newPage();
  await newTab.goto(documentUrl);
  assert.equal(await lazy(oldTab), "A");
  assert.equal(await lazy(newTab), "B");
  assert.equal(await lazy(oldTab, modulePath("A")), "A");
  assert.equal(await lazy(newTab, modulePath("B")), "B");
  assert.equal(await lazy(onlineB), "B", "online B opened before upgrade must not switch to A");
  assert.equal(await lazy(onlineB, modulePath("B")), "B");
  await onlineB.close();
  await oldTab.close();
  await newTab.close();
  await setOffline(false);
  const removed = await page.evaluate(async () =>
    (await caches.open("chemdex-tools-B")).delete("/second"));
  if (!removed) throw Error("Missing B fixture before simulated cache loss");
  const status = await message("tools-status");
  assert.equal(status.ready, false);
  assert.equal(status.incomplete, true);
  downloads = 0;
  const results = await Promise.all([message("tools-download"), message("tools-download")]);
  assert.ok(results.every(result => result.ready));
  assert.equal(downloads, 1);
  assert.ok(!(await page.evaluate(() => caches.keys())).includes("chemdex-tools-A"));
  assert.deepEqual(await readOffline(), ["B", "B"]);
  console.log("PASS two tabs, collection, offline upgrade, corruption, rollback, partial repair, concurrent requests");
} finally {
  await context?.close();
  server.close();
  server.closeAllConnections();
  rmSync(profile, {recursive:true, force:true, maxRetries:3});
}
