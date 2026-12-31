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
  args: [
    "--disable-dev-shm-usage",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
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
      assert.equal(await rows.count(), 109);
      if (process.env.SGK_GAS) {
        const run = process.env.SGK_GAS;
        await page
          .locator('[data-sgk-page="11-' + run + '"]')
          .first()
          .click();
        const tray = page.getByTestId("sgk-tray");
        const samples = tray.locator("[data-colored]");
        await samples.first().waitFor();
        await page.waitForTimeout(1800);
        const values = () =>
          samples.evaluateAll((els) =>
            els.map((e) => Number(e.dataset.colored)),
          );
        const initial = await values();
        await shot("gas-" + run + "-start");
        if (run === "6") {
          assert(initial[0] > initial[1]);
          await tray.getByText("Chạy phản ứng").click();
          await page.waitForFunction(() => {
            const [l, r] = document.querySelectorAll("[data-colored]");
            return Math.abs(l.dataset.colored - r.dataset.colored) < 0.001;
          });
        } else if (run === "10") {
          await tray.getByText("Làm lạnh và hâm nóng").click();
          await page.waitForFunction(
            () =>
              Number(
                document.querySelector("[data-temperature]").dataset
                  .temperature,
              ) < 6,
          );
          const [l, m, r] = await values();
          assert(l < m && m < r);
        } else {
          await tray.getByText("Tạm dừng khí").click();
          await tray.getByRole("button", { name: "Nén nhanh" }).click();
          const [instant] = await values();
          assert.equal(instant, 2 * initial[0]);
          await shot("gas-13-press");
          await tray.getByText("Chạy phản ứng").click();
          await page.waitForFunction(
            (n) =>
              Number(document.querySelector("[data-colored]").dataset.colored) <
              n * 0.85,
            instant,
          );
          const [end] = await values();
          assert(end > initial[0]);
        }
        await shot("gas-" + run + "-end");
        console.log(width, run, initial, await values(), errors);
        await tray.getByText("Đặt lại").click();
        assert.deepEqual(await values(), initial);
        await tray.getByLabel("Đóng khay SGK").click();
        await tray.waitFor({ state: "detached" });
        continue;
      }
      if (process.env.SGK_PROBE) {
        await page.locator('[data-sgk-page="11-16"]').nth(1).click();
        const tray = page.getByTestId("sgk-tray");
        await tray.locator("[data-stock]").first().click();
        await page.waitForFunction(
          () => document.querySelector("[data-stock]")?.disabled,
        );
        await tray.getByRole("button", { name: "Thử dẫn điện" }).click();
        await page.locator('[data-lamp="false"]').waitFor();
        await shot("salt");
        await tray.getByRole("button", { name: "Thêm 20 mL nước" }).click();
        await page.locator('[data-lamp="true"]').waitFor();
        await page.waitForFunction(
          () => !document.querySelector("[data-stock]")?.disabled,
        );
        await tray
          .getByText(/Na⁺.*Cl⁻/)
          .first()
          .waitFor();
        assert.equal(await tray.getByText(/Các ion bị giữ/).count(), 0);
        await page.waitForTimeout(4000);
        await shot("solution");
        console.log(width, "conductivity", errors);
        continue;
      }
      if (process.env.SGK_CELL) {
        await page
          .locator(
            width === 390
              ? '[data-sgk-page="12-79"]'
              : '[data-sgk-page="12-80"]',
          )
          .first()
          .click();
        const tray = page.getByTestId("sgk-tray");
        await tray.locator("[data-stock]").first().click();
        await page.waitForFunction(
          () => document.querySelector("[data-stock]")?.disabled,
        );
        await tray.getByText(/Cấp điện/).click();
        await page.waitForFunction(
          () =>
            Number(document.querySelector("[data-charge]")?.dataset.charge) >
            0.7,
        );
        await shot("cell");
        await tray.getByText("Ngắt điện").click();
        await tray.getByText(/Cấp điện/).waitFor();
        const stopped = await tray
          .locator("[data-charge]")
          .getAttribute("data-charge");
        await page.waitForTimeout(650);
        assert.equal(
          await tray.locator("[data-charge]").getAttribute("data-charge"),
          stopped,
        );
        console.log(width, stopped, errors);
        continue;
      }
      if (process.env.SGK_NAIL) {
        await page.locator('[data-sgk-page="10-73"]').first().click();
        const tray = page.getByTestId("sgk-tray");
        await tray.locator("[data-stock]").first().click();
        await page.waitForFunction(
          () => document.querySelector("[data-stock]")?.disabled,
        );
        await page.waitForFunction(
          () => !document.querySelector("[data-stock]")?.disabled,
        );
        await tray.getByRole("button", { name: "Nhúng từ từ" }).click();
        const slider = page.getByRole("slider", { name: /Độ hạ đinh/ });
        await page.waitForFunction(
          () =>
            document.querySelector("[aria-label^='Độ hạ đinh']")?.disabled ===
            false,
        );
        const wet = () => page.locator("[data-wet]").getAttribute("data-wet");
        assert.equal(await wet(), "0");
        await shot("dry");
        const box = await slider.boundingBox();
        const x = box.x + box.width / 2;
        await page.mouse.move(x, box.y + 8);
        await page.mouse.down();
        await page.mouse.move(x, box.y + box.height * 0.53, { steps: 10 });
        await page.mouse.up();
        await page.waitForFunction(
          () => Number(document.querySelector("[data-wet]")?.dataset.wet) > 0,
        );
        const first = Number(await wet());
        await shot("partial");
        await slider.press("End");
        await page.waitForFunction(
          (n) => Number(document.querySelector("[data-wet]")?.dataset.wet) > n,
          first,
        );
        const deep = Number(await wet());
        await page.waitForTimeout(2200);
        await shot("immersed");
        await slider.press("Home");
        await page.waitForFunction(
          () => document.querySelector("[data-wet]")?.dataset.wet === "0",
        );
        await page.waitForTimeout(900);
        await shot("raised");
        await page
          .getByRole("button", { name: "Thả đinh", exact: true })
          .click();
        await slider.waitFor({ state: "detached" });
        await page.waitForTimeout(2000);
        await shot("released");
        console.log(width, first, deep, errors);
        continue;
      }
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
      assert.equal(await rows.count(), 82);
      await page.getByRole("button", { name: "Lớp 11", exact: true }).click();
      const run = process.env.SGK_AUTO_PAGE ?? (width > 1000 ? "44" : "45");
      await page
        .locator('[data-sgk-page="11-' + run + '"]')
        .first()
        .click();
      const playback = page.locator("[data-auto-program]");
      await playback.waitFor();
      assert.equal(await page.locator("dialog[open]").count(), 0);
      // Short intermediate phases can pass while the browser is busy painting.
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
