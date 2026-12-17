import { test, expect } from "@playwright/test";
import { checkOfflineTools, prepareOfflineTools } from "./offline-journey.mjs";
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
  await prepareOfflineTools(page);
  await expect(page.locator('a[href*="on-tap"]')).toHaveCount(0);
  await context.setOffline(true);
  await page.reload();
  await checkOfflineTools(page, errors);
});
