import { expect } from "@playwright/test";
import fs from "node:fs";

// Test-only entry point. Visiting the directory must never start a bulk download.
export async function prepareOfflineTools(page, onProgress = () => {}) {
  await page.goto("/tien-ich/");
  await expect(page.locator("#root h1")).toBeVisible();
  await expect(page.getByRole("button", { name: "Tải gói ngoại tuyến" })).toHaveCount(0);
  await expect(page.getByLabel("Tra kho hóa học")).toHaveCount(0);
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 30000 });
  const before = await page.evaluate(() => caches.keys());
  expect(before.filter(name => name.startsWith("chemdex-tools-"))).toEqual([]);
  await page.exposeFunction("reportToolProgress", onProgress);
  const result = await page.evaluate(() => new Promise((resolve, reject) => {
    const {port1, port2} = new MessageChannel();
    let timer;
    let done = 0;
    function resetTimer() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        port1.close();
        reject(Error("Offline package stalled after " + done + " files"));
      }, 90000);
    }
    port1.onmessage = ({ data }) => {
      if (data.progress > done) {
        done = data.progress;
        resetTimer();
        window.reportToolProgress(done, data.total);
        return;
      }
      if ("progress" in data) return;
      clearTimeout(timer);
      port1.close();
      resolve(data);
    };
    resetTimer();
    navigator.serviceWorker.controller.postMessage("tools-download", [port2]);
  }));
  expect(result, JSON.stringify(result)).toMatchObject({ready:true, incomplete:false, update:false});
  return result;
}

export async function checkOfflineTools(page, errors) {
  const calculator = await page.goto("/tien-ich/dai-cuong/chuyen-doi-luong-chat/?formula=NaCl");
  expect(calculator.fromServiceWorker()).toBe(true);
  await expect(page.locator("#molarMass")).toHaveValue(/^58/);
  await page.locator("#mass-formula").fill("H₂O");
  await page.locator("#mass").fill("36.03");
  await expect(page.locator("#mol")).toHaveValue(/^2(\.0+)?$/);
  const routes = JSON.parse(
    fs.readFileSync("data/features/main.json", "utf8"),
  ).features.map((x) => x.href);
  expect(routes).toHaveLength(22);
  for (const route of ["/tien-ich/cau-truc-3d/", ...routes]) {
    const r = await page.goto(route);
    expect(r.fromServiceWorker(), route).toBe(true);
    await expect(page.locator("#root"), route).toContainText(/\S/);
    await expect(page.locator("#root [role=alert]"), route).toHaveCount(0);
    expect(errors, route).toEqual([]);
    if (route === "/tien-ich/cau-truc-3d/") {
      // The React shell is visible before the dynamic viewer and its model load.
      const viewer = page.locator("#selected chem-structure-viewer");
      await expect(viewer.locator(".viewer-status")).toContainText(/nguyên tử/, {timeout: 30000});
      await expect(viewer.locator(".canvas-shell canvas").first()).toBeVisible();
      expect(errors, route).toEqual([]);
    }
    if (route.includes("/tinh-tan/")) {
      await page.locator('[data-target="table"]').click();
      await expect(page.locator("#solubility-result")).toContainText("AgCl");
      await page.locator("#cation").selectOption("Ba (+2)");
      await page.locator("#anion").selectOption("SO4 (-2)");
      await expect(page.locator("#solubility-result")).toContainText("BaSO4");
      await expect(page.locator("#solubility-result")).toContainText("kết tủa");
    }
    if (route.includes("nhan-dien")) {
      const png = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 850;
        c.height = 150;
        const g = c.getContext("2d");
        g.fillStyle = "white";
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = "black";
        g.font = "60px Arial";
        g.fillText("NaCl + AgNO3", 45, 90);
        return c.toDataURL().split(",")[1];
      });
      await page
        .locator("input[type=file]")
        .first()
        .setInputFiles({
          name: "sample.png",
          mimeType: "image/png",
          buffer: Buffer.from(png, "base64"),
        });
      await expect(page.locator("textarea").first()).toHaveValue(/Na|Ag/i, {
        timeout: 45000,
      });
      const formula = page.locator("textarea").first();
      await formula.fill("NaCl + AgNO3");
      await expect(formula).toHaveValue("NaCl + AgNO3");
    }
  }
  expect(errors).toEqual([]);
}
