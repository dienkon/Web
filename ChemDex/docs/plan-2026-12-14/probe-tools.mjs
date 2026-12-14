// Read-only QA of the local dist and the source verification route.
import { build } from "esbuild";
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { servePreview } from "../../scripts/preview.mjs";

// Replace the AI client at build time. No credentials or remote service needed.
const bundle = await build({
  entryPoints: ["server/routes/gemini/verify.ts"],
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  plugins: [{
    name: "local-fixture",
    setup(builder) {
      builder.onResolve({ filter: /^\.\/client$/ }, () => ({ path: "client", namespace: "mock" }));
      builder.onResolve({ filter: /^@google\/genai$/ }, () => ({ path: "types", namespace: "mock" }));
      builder.onLoad({ filter: /.*/, namespace: "mock" }, ({ path }) => ({
        contents: path === "types" ? "export const Type = {}" : [
          'export async function callWithGeminiFallback(){throw Error("Simulated AI outage")}',
          'export function generateContentWithModelFallback(){}',
          'export function safeParseJson(){}',
        ].join("\n"),
      }));
    },
  }],
});
const { default: verify } = await import("data:text/javascript;base64," +
  Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
let status;
const original = console.error;
try {
  console.error = (...args) => {
    if (!args.some(e => e?.message === "Simulated AI outage")) original(...args);
  };
  await verify({ method: "POST", body: { rawOCR: "H2 + O2 -> H2O", language: "vi" } }, {
    status(value) { status = value; return this; },
    json(data) {
      console.log(JSON.stringify({ status, equation: data.balancedEquation,
        clientBooleanAtAudit: !!data.balancedEquation, confidence: data.confidence, notes: data.corrections }));
    },
  });
} finally {
  console.error = original;
}

const server = createServer(servePreview);
let browser;
server.listen(0, "127.0.0.1");
try {
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ channel: process.argv[2] || "msedge" });
  const page = await browser.newPage({ viewport: { width: 320, height: 720 }, serviceWorkers: "block" });
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return url.origin === base && !url.pathname.startsWith("/api/") ? route.continue() : route.abort();
  });
  const data = JSON.parse(readFileSync("data/features/main.json", "utf8"));
  const urls = ["/", "/nguyen-to.html?element=Cu", "/tien-ich/", "/tien-ich/cau-truc-3d/",
    "/trung-tam/tai-lieu-so/", ...data.features.map(x => x.href)];
  let pages = 0, controls = 0;
  for (const url of urls) {
    const response = await page.goto(base + url, { waitUntil: "domcontentloaded" });
    if (!response?.ok()) throw Error("Missing " + url);
    // Fixed observation window for comparison with the original 320px scan.
    await page.waitForTimeout(1500);
    const stats = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      chars: document.body.innerText.length,
    }));
    const empty = [];
    for (const role of ["textbox", "spinbutton", "combobox", "button", "slider"]) {
      const ids = await page.getByRole(role, { name: "", exact: true }).evaluateAll(els =>
        els.filter(el => el.getBoundingClientRect().width > 0).map(el => el.id || el.placeholder || el.tagName));
      if (ids.length) empty.push([role, ids]);
      controls += ids.length;
    }
    if (empty.length) pages++;
    console.log(JSON.stringify({ url, ...stats, empty }));
  }
  console.log(JSON.stringify({ routes: urls.length, pages, controls }));
  await page.goto(base + "/tien-ich/hoa-ly/tinh-ph/");
  for (const c of ["0.01", "-1", "0", ""]) {
    await page.locator("#ph-strong-c").fill(c);
    await page.locator('[data-action="calcStrong"]').click();
    console.log(JSON.stringify({ c, result: await page.locator("#res-strong").innerText() }));
  }
  await page.locator('[data-target="buffer"]').click();
  for (const salt of ["0.1", "0", "-1"]) {
    for (const [key, value] of Object.entries({ pka: "4.76", acid: "0.1", salt }))
      await page.locator("#ph-buf-" + key).fill(value);
    await page.locator('[data-action="calcBuffer"]').click();
    console.log(JSON.stringify({ salt, result: await page.locator("#res-buffer").innerText() }));
  }
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
}
