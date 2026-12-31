import { chromium } from "@playwright/test";
import { prepareLabAuditSession } from "./fixtures/labAuditSession.mjs";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { practicals, practicalKeys } from "../src/data/schoolPracticals.ts";

const base = process.env.LAB_AUDIT_ORIGIN || "http://127.0.0.1:5278/";
const out = process.env.LAB_AUDIT_OUTPUT || "../tmp/26-check";
const widths = (process.env.CHECK_WIDTHS || "390,1280").split(",").map(Number);
const keys = process.env.CHECK_KEYS?.split(",") || practicalKeys;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const errors = [];
const records = [];
try {
  for (const width of widths) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 840 },
      hasTouch: width === 390,
    });
    await prepareLabAuditSession(page);
    page.setDefaultTimeout(25000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (
        m.type() === "error" ||
        /shader (warning|error)|WebGL: INVALID|too many active WebGL|each child in a list/i.test(
          m.text(),
        )
      )
        errors.push(m.text().slice(0, 200));
    });
    const shot = async (name) => {
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(() => r())),
          ),
      );
      await page.screenshot({ path: out + "/" + width + "-" + name + ".png" });
    };
    try {
      await page.goto(base, { waitUntil: "domcontentloaded", timeout: 75000 });
      const catalog = page.locator('[data-tour="catalog-toggle"]');
      await catalog.waitFor({ timeout: 60000 });
      for (const key of keys) {
        const spec = practicals[key];
        if ((await catalog.getAttribute("aria-expanded")) !== "true")
          await catalog.click();
        await page.locator('[data-tour="lessons-tab"]').click();
        const book = page.getByRole("button", { name: /SGK Kết nối tri thức/ });
        if ((await book.getAttribute("aria-expanded")) !== "true")
          await book.click();
        assert.equal(await page.locator("[data-practical-key]").count(), 26);
        await page.locator('[data-practical-key="' + key + '"]').click();
        const tray = page.locator('[data-practical="' + key + '"]');
        await tray.waitFor();
        const slider = tray.getByRole("slider");
        const seek = async (n) => {
          await slider.evaluate((e, value) => {
            Object.getOwnPropertyDescriptor(
              HTMLInputElement.prototype,
              "value",
            ).set.call(e, String(value));
            e.dispatchEvent(new Event("input", { bubbles: true }));
          }, n);
          await page.waitForFunction(
            ([key, n]) =>
              Number(
                document.querySelector('[data-practical="' + key + '"]')
                  ?.dataset.cursor,
              ) === n,
            [key, n],
          );
        };
        const n = spec.actions.length;
        const start = await tray.locator("[data-reading]").innerText();
        if (key === keys[0] && !process.env.SKIP_GESTURE) {
          await page.waitForTimeout(1700);
          const x = width / 2,
            y = 360;
          if (width === 390) {
            const cdp = await page.context().newCDPSession(page);
            const send = (type, dy = 0) =>
              cdp.send("Input.dispatchTouchEvent", {
                type,
                touchPoints:
                  type === "touchEnd" ? [] : [{ x, y: y + dy, id: 0 }],
              });
            await send("touchStart");
            await send("touchMove", 36);
            await send("touchMove", 90);
            await send("touchEnd");
          } else {
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.mouse.move(x, y + 90, { steps: 5 });
            await page.mouse.up();
          }
          const depth = Number(await tray.getAttribute("data-cursor"));
          console.log("drag", width, depth);
          assert(Math.abs(depth - 0.75) < 0.04);
          await seek(0);
        }
        if (!process.env.QUICK) {
          await tray.locator("[data-action=step]").click();
          await page.waitForFunction(
            () =>
              Number(
                document.querySelector("[data-practical]")?.dataset.cursor,
              ) > 0,
          );
          await seek(0.5);
          if (spec.variable) {
            const input = tray.locator("select");
            await input.selectOption("0");
            await seek(n);
            const other = await tray.locator("[data-reading]").innerText();
            await input.selectOption("1");
            await seek(0);
            assert.equal(await input.inputValue(), "1");
            console.log(key, "comparison", other);
          }
          await tray.locator("[data-action=all]").click();
          await page.waitForFunction(
            (n) =>
              Number(
                document.querySelector("[data-practical]")?.dataset.goal,
              ) === n,
            n,
          );
        }
        const mid =
          {
            hexane: 1.32,
            nitrate: 1.5,
            aluminium: 2,
            hydrolysis: 3.8,
            carrot: 3,
            column: 1.99,
            brine: 1.8,
            distill: 2.68,
            soil: 1.4,
            schweizer: 2,
            soap: 1,
            addition: 1,
            daniell: 2.68,
            rust: 2,
            zinc: 2,
            sugar: 1,
            arene: 2,
          }[key] ?? n / 2;
        await seek(mid);
        if (
          !process.env.QUICK ||
          [
            "nitrate",
            "hexane",
            "aluminium",
            "brine",
            "column",
            "carrot",
          ].includes(key)
        )
          await shot(key + "-mid");
        await seek(n);
        await shot(key);
        const end = await tray.locator("[data-reading]").innerText();
        assert.doesNotMatch(await tray.innerText(), /\bGold\b|oxygen hoá/i);
        const layout = await tray.evaluate((el) => ({
          overflow: el.scrollWidth - el.clientWidth,
          cut: el.scrollHeight - el.clientHeight,
        }));
        assert(layout.overflow <= 2, "overflow " + key);
        assert.equal(await page.locator("dialog[open]").count(), 0);
        assert.equal(await slider.inputValue(), String(n));
        records.push({ width, key, start, end, layout });
        console.log("ok", width, key, end, layout.cut);
        await tray.getByLabel("Đặt lại thí nghiệm").click();
        assert.equal(await slider.inputValue(), "0");
        if (errors.length) throw Error(errors.join(" / "));
      }
      await page.getByLabel("Đóng khay SGK").click();
      await page.locator("[data-practical]").waitFor({ state: "detached" });
    } catch (e) {
      await shot("error");
      console.log(errors);
      throw e;
    } finally {
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(
    out + "/checks.json",
    JSON.stringify({ base, records, errors }, null, 2),
  );
  await browser.close();
}
