import { test, expect } from '@playwright/test';
import { prepareOfflineTools } from './offline-journey.mjs';

async function checkOxidation(page) {
  await page.goto('/tien-ich/phuong-trinh/so-oxi-hoa/');
  const formula = page.locator('#formula');
  const submit = page.locator('#calcForm [type="submit"]');
  const result = page.locator('#resultBox');
  await formula.fill('H₂O');
  await submit.click();
  await expect(result).toContainText('+1');
  await expect(result).toContainText('-2');
  await formula.fill('H2(');
  await expect(result).toBeEmpty();
  await submit.click();
  await expect(page.locator('#errorContainer')).toBeVisible();
  await formula.fill('H₂O₂');
  await submit.click();
  await expect(result).toContainText('+1');
  await expect(result).toContainText('-1');
  await expect(result).not.toContainText('-2');
  await page.locator('#charge').fill('1');
  await expect(result).toBeEmpty();
}

async function checkIons(page) {
  await page.goto('/tien-ich/phuong-trinh/phuong-trinh-ion-rut-gon/');
  const equation = page.locator('#equationInput');
  const submit = page.locator('#analyzeBtn');
  const net = page.locator('#outNetIonic annotation');
  const expected = String.raw`\ce{ Ag^{+}(aq) + Cl^{-}(aq) -> AgCl(s) }`;
  await equation.fill('AgNO₃(aq) + NaCl(aq) → AgCl(s) + NaNO₃(aq)');
  await submit.click();
  await expect(net).toHaveText(expected);
  const full = page.locator('#outFullIonic annotation');
  await expect(full).toContainText('Na^{+}(aq)');
  await expect(full).toContainText('NO3^{-}(aq)');
  await equation.fill('AgNO3 + NaCl -> AgCl');
  await expect(page.locator('#outNetIonic')).toBeEmpty();
  await submit.click();
  await expect(page.locator('#errorMessage')).toContainText('cân bằng');
  await equation.fill('AgNO3 + NaCl -> AgCl + NaNO3');
  await submit.click();
  await expect(net).toHaveText(expected);
}

for (const offline of [false, true]) {
  test('oxidation states and net ionic equations recover ' + (offline ? 'offline' : 'online'), async ({ page, context }) => {
    if (offline) {
      test.setTimeout(240000);
      await prepareOfflineTools(page);
      await context.setOffline(true);
    }
    await checkOxidation(page);
    await checkIons(page);
  });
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
