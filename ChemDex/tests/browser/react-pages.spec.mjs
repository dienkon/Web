import { test, expect } from "@playwright/test";
import fs from "node:fs";

test("table, heatmap, cards and element links share React state", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/nguyen-to.html");
  const copper = page.locator('#periodic-table [data-symbol="Cu"]');
  await expect(copper).toBeVisible();
  await page.locator('[data-heatmap="electronegativity"]').click();
  await expect(copper.locator(".el-heat-val")).toHaveText(/\d\.\d\d/);
  await page.locator('[data-legend-cat="khi-hiem"]').click();
  await expect(copper).toHaveClass(/dimmed/);
  await page.locator("#btn-view-cards").click();
  await expect(page.locator(".pt-mobile-card")).toHaveCount(7);
  await page.locator('[data-legend-cat="khi-hiem"]').click();
  await expect(page.locator(".pt-mobile-card")).toHaveCount(118);
  await page.locator("#btn-view-grid").click();
  await page.locator(".series-placeholder").first().click();
  await expect(page.locator('[data-symbol="La"]').first()).toBeVisible();
  await copper.click();
  await expect(page).toHaveURL(/element=Cu/);
  await expect(page.locator("#detail-hero")).toContainText("Cu");
  await page.locator("#element-contents").evaluate((details) => {
    details.open = true;
  });
  await page.getByRole("button", { name: "Về bảng tuần hoàn" }).click();
  await expect(page).not.toHaveURL(/element=/);
  await expect(copper).toBeVisible();
  expect(errors).toEqual([]);
});

test("all React tools mount at their public URLs and the molar calculator updates", async ({
  page,
}) => {
  test.setTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const routes = fs
    .globSync("tien-ich/*/*/Page.jsx")
    .map((path) => "/" + path.replaceAll("\\", "/").replace("Page.jsx", ""));
  expect(routes).toHaveLength(20);
  for (const route of routes) {
    const response = await page.goto(route);
    expect(response.status(), route).toBe(200);
    await expect(page.locator("#root"), route).toContainText(/\S/);
    await expect(page.locator("#root [role=alert]"), route).toHaveCount(0);
    await expect(page.locator("#chemdex-sidebar"), route).toHaveCount(1);
    expect(errors, route).toEqual([]);
  }
  await page.goto("/tien-ich/dai-cuong/chuyen-doi-luong-chat/");
  await page.locator("#molarMass").fill("18");
  await page.locator("#mass").fill("36");
  await expect(page.locator("#mol")).toHaveValue(/^2(\.0+)?$/);
});
