// Run against a local Lab dev or preview server with LAB_AUDIT_ORIGIN set.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { prepareLabAuditSession } from "./fixtures/labAuditSession.mjs";

const url = process.env.LAB_AUDIT_ORIGIN ?? "http://127.0.0.1:5281/";
const out = process.env.LAB_AUDIT_OUTPUT ?? "artifacts/textbook";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const errors = [];
try {
  for (const width of [1280, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 840 },
    });
    await prepareLabAuditSession(page);
    page.setDefaultTimeout(90000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        m.type() === "error" ||
        /shader (warning|error)|WebGL: INVALID|too many active WebGL/i.test(
          m.text(),
        )
      )
        errors.push(m.text().slice(0, 240));
    });
    const shot = (key) =>
      page.screenshot({ path: out + "/" + width + "-" + key + ".png" });
    try {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      const catalog = page.locator('[data-tour="catalog-toggle"]');
      await catalog.waitFor();
      if ((await catalog.getAttribute("aria-expanded")) !== "true")
        await catalog.click();
      await page.locator('[data-tour="lessons-tab"]').click();
      const book = page.getByRole("button", { name: /SGK Kết nối tri thức/ });
      await book.click();
      const rows = page.locator("[data-sgk-page]");
      assert.equal(await rows.count(), 64);
      await page.getByRole("button", { name: "Lớp 11", exact: true }).click();
      await page.getByLabel("Tìm thí nghiệm SGK").fill("iodoform");
      assert.equal(await rows.count(), 2);
      await shot("catalog");
      await rows.first().click();
      const tray = page.getByTestId("sgk-tray");
      await tray.waitFor();
      await page.locator("[data-lab-viewport] canvas").first().waitFor();
      await page.waitForTimeout(2400);
      assert.equal(await page.locator("dialog[open]").count(), 0);
      await shot("start");
      const portions = tray.locator("[data-stock]");
      for (let i = 0; i < 3; i++) {
        const item = portions.nth(i);
        if (i === 0 && width > 1000) {
          const canvas = page.locator("[data-lab-viewport] canvas").first();
          const rect = await canvas.boundingBox();
          await item.dragTo(canvas, {
            targetPosition: { x: rect.width / 2, y: rect.height / 2 },
          });
        } else await item.click();
        await page.waitForFunction(
          () => document.querySelector("[data-stock]")?.disabled,
          null,
          {
            timeout: 12000,
          },
        );
        await page.waitForFunction(
          () => !document.querySelector("[data-stock]")?.disabled,
        );
        console.log(width, i, await item.innerText());
      }
      await page
        .locator('[data-testid="sgk-tray"][data-solid="CHI3"]')
        .waitFor();
      assert.equal(
        await page
          .locator('[data-tour="inspect-toggle"]')
          .getAttribute("aria-expanded"),
        "false",
      );
      await page.waitForTimeout(1600);
      await shot("result");
      assert.equal(await tray.locator('[role="alert"]').count(), 0);
      assert.equal(await page.locator("dialog[open]").count(), 0);
      await page.locator("#automatic-lab-tab").click();
      await page.locator('[data-tour="auto-catalog-toggle"]').click();
      await book.click();
      assert.equal(await rows.count(), 75);
      await page.getByRole("button", { name: "Lớp 11", exact: true }).click();
      const run = process.env.SGK_AUTO_PAGE ?? (width > 1000 ? "44" : "45");
      await page
        .locator('[data-sgk-page="11-' + run + '"]')
        .first()
        .click();
      const playback = page.locator("[data-auto-program]");
      await playback.waitFor();
      assert.equal(await page.locator("dialog[open]").count(), 0);
      await page.getByLabel("Tốc độ tự động").selectOption("4");
      await page.waitForFunction(
        () =>
          document.querySelector("[data-auto-phase]")?.dataset.autoPhase ===
          "condition",
      );
      await page.getByLabel("Tốc độ tự động").selectOption("1");
      await page.waitForFunction(
        () =>
          document.querySelector("[data-auto-phase]")?.dataset.autoPhase ===
          "react",
      );
      // Freeze an early frame so the transient flame/glow survives slow GPU readback.
      await page.evaluate(() =>
        document.querySelector('[data-tour="auto-pause"]').click(),
      );
      await page.locator('[data-auto-paused="true"]').waitFor();
      await shot("react");
      await page.getByLabel("Tốc độ tự động").selectOption("4");
      await page.getByLabel("Tiếp tục tự động").click();
      await page.waitForFunction(
        () =>
          document.querySelector("[data-auto-phase]")?.dataset.autoPhase ===
          "complete",
      );
      await shot("auto");
      console.log(
        "completed",
        width,
        await playback.getAttribute("data-auto-program"),
        errors,
      );
    } catch (error) {
      await shot("error");
      console.log(errors, (await page.locator("body").innerText()).slice(-570));
      throw error;
    } finally {
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
