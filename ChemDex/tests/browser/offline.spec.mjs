import { test, expect } from "@playwright/test";
import fs from "node:fs";
test("download once, disconnect and open unseen tools including OCR", async ({
  page,
  context,
}) => {
  test.setTimeout(240000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  await page.goto("/tien-ich/");
  await expect(page.locator('a[href*="on-tap"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Tải gói ngoại tuyến" }).click();
  await expect(page.getByText(/Sẵn sàng ngoại tuyến/)).toBeVisible({
    timeout: 90000,
  });
  await context.setOffline(true);
  await page.reload();
  await page.getByLabel("Tra kho hóa học").fill("SDS");
  await expect(page.getByText("C12H25NaO4S", { exact: true })).toBeVisible();
  await page.getByLabel("Tra kho hóa học").fill("C4H8O2");
  await expect(page.getByText(/Este có thể có \(3\)/)).toBeVisible();
  await page.getByLabel("Tra kho hóa học").fill("NaCl");
  await expect(page.getByText(/Phản ứng liên quan/)).toBeVisible();
  await page.getByRole("link", { name: /Dùng để tính số mol/ }).click();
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
    }
  }
});
