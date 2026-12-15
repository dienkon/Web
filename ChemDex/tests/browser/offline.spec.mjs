import { test, expect } from "@playwright/test";
import { checkOfflineTools } from "./offline-journey.mjs";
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
  await checkOfflineTools(page, errors);
});
