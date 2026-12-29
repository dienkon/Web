import { test, expect } from "@playwright/test";

test("pH clears stale answers and rejects invalid log inputs", async ({ page }) => {
  await page.goto("/tien-ich/hoa-ly/tinh-ph/");
  for (const [tab, inputs, expected] of [
    ["strong", { "strong-c": "0.01" }, "2.000"],
    ["weak", { "weak-c": "0.1", "weak-k": "0.00001" }, "3.002"],
    ["buffer", { "buf-pka": "4.76", "buf-acid": "0.1", "buf-salt": "0.1" }, "4.760"],
  ]) {
    await page.locator(`[data-target="${tab}"]`).click();
    const result = page.locator("#res-" + tab);
    const calculate = page.locator("#" + tab + " button[data-action]");
    for (const [id, value] of Object.entries(inputs)) await page.locator("#ph-" + id).fill(value);
    await calculate.click();
    await expect(result).toContainText(expected);
    const [key, value] = Object.entries(inputs).at(-1);
    const field = page.locator("#ph-" + key);
    for (const invalid of ["0", "-1", ""]) {
      await field.fill(invalid);
      await expect(result).toBeHidden();
      await calculate.click();
      await expect(field).toHaveAttribute("aria-invalid", "true");
      await expect(result).toBeVisible();
      await expect(result).not.toContainText(/NaN|Infinity|pH =/);
      await field.fill(value);
      await calculate.click();
      await expect(result).toContainText(expected);
    }
  }
});

test("dilute solutes include water while equilibrium ions use direct logarithms", async ({ page }) => {
  await page.goto("/tien-ich/hoa-ly/tinh-ph/");
  await page.fill("#ph-strong-c", "1e-8");
  const calculate = page.locator("#strong button[data-action]");
  const result = page.locator("#res-strong");
  await calculate.click();
  await expect(result).toContainText("6.978");
  await page.selectOption("#ph-strong-mode", "ion");
  await expect(result).toBeHidden();
  await calculate.click();
  await expect(result).toContainText("8.000");
  await page.selectOption("#ph-strong-mode", "solute");
  await page.check('[name="strongType"][value="base"]');
  await calculate.click();
  await expect(result).toContainText("7.022");
  await page.click('[data-target="weak"]');
  await page.fill("#ph-weak-c", "1e-8");
  await page.fill("#ph-weak-k", "1e-7");
  await page.click("#weak button[data-action]");
  await expect(page.locator("#res-weak")).toContainText("6.989");
});
