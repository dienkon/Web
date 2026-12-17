import { test, expect } from '@playwright/test';
import { prepareOfflineTools } from './offline-journey.mjs';

for (const offline of [false, true]) {
  test('stoichiometry retains measurements and clears derived values ' + (offline ? 'offline' : 'online'), async ({ page, context }) => {
    if (offline) {
      test.setTimeout(240000);
      await prepareOfflineTools(page);
      await context.setOffline(true);
    }
    await page.goto('/tien-ich/phuong-trinh/tinh-theo-phuong-trinh/');
    const equation = page.locator('#equation');
    const parse = page.locator('#btn-parse');
    const solve = page.locator('#btn-calculate');
    const moles = page.locator('#substance-body [data-field="moles"]');
    const status = page.locator('#status-message');
    await equation.fill('2H2 + O2 -> 2H2O');
    await parse.click();
    await moles.nth(1).fill('1');
    await solve.click();
    await expect(moles.last()).toHaveValue('2');
    await moles.nth(1).fill('2');
    await expect(moles.last()).toHaveValue('');
    await solve.click();
    await expect(moles.last()).toHaveValue('4');
    await moles.first().fill('-1');
    await solve.click();
    await expect(status).toContainText('lớn hơn 0');
    await expect(moles.last()).toHaveValue('');
    await moles.first().fill('3');
    await solve.click();
    await expect(status).toContainText('không khớp');
    await expect(moles.first()).toHaveValue('3');
    await expect(moles.nth(1)).toHaveValue('2');
    await moles.first().fill('4');
    await solve.click();
    await expect(moles.last()).toHaveValue('4');
    await equation.fill('H2 + O2 = H2O');
    await expect(moles).toHaveCount(0);
    await parse.click();
    await expect(page.locator('#equation-error')).toBeVisible();
    await equation.fill('2 H₂ + O₂ → 2 H₂O');
    await parse.click();
    await expect(moles).toHaveCount(3);
    await expect(moles.last()).toHaveValue('');
  });
}
