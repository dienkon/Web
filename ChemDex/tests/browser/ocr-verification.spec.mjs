import { test, expect } from '@playwright/test';

const url = '/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/';
const history = page => page.evaluate(() => JSON.parse(localStorage.getItem('chem_ocr_history') || '[]'));
const endpoint = '**/api/gemini/verify/**';
const reply = (route, balancedEquation, source = 'ai') =>
  route.fulfill({json:{balancedEquation, source, confidence:99}});

test('OCR batch and retry reject unbalanced, fallback and conflicting answers', async ({page}) => {
  let attempt = 0;
  await page.route(endpoint, route => {
    if (route.request().postDataJSON().rawOCR.includes('He'))
      return reply(route,'He -> Na','fallback');
    attempt++;
    if (attempt === 1) return reply(route,'H2 + O2 -> H2O');
    if (attempt === 2) return reply(route,'2Na + Cl2 -> 2NaCl');
    if (attempt === 3) return reply(route,'H2 + O2 -> H2O','fallback');
    return reply(route,'2H2 + O2 -> 2H2O');
  });
  await page.goto(url);
  await page.locator('#raw-ocr-textarea').fill('H2 + O2 -> H2O; He -> Na');
  const submit = page.locator('#btn-manual-analyze');
  await submit.click();
  await expect(submit).toBeEnabled();
  const lines = async () => (await history(page))[0].results;
  const first = await lines();
  expect(first).toHaveLength(2);
  expect(first[0].verificationSource).toBe('fallback');
  expect(first[1].finalIsBalanced).toBe(false);
  await expect(page.locator('[data-conserved]').nth(1)).toHaveAttribute('data-conserved','false');
  const retry = page.locator('button[title*="Phân tích lại"],button[title*="Re-analyze"]').first();
  for (const source of ['local','fallback','ai']) {
    await retry.click();
    await expect(submit).toBeEnabled();
    const [edited,other] = await lines();
    expect(edited.verificationSource).toBe(source);
    expect(other).toEqual(first[1]);
    if (source !== 'ai') {
      expect(edited.finalEquation).toBe(first[0].finalEquation);
      expect(edited.geminiVerified).toBeNull();
    } else expect(edited.finalIsBalanced).toBe(true);
  }
  expect(await history(page)).toHaveLength(1);
});

test('a delayed OCR response cannot replace a newer local calculation', async ({page}) => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route(endpoint, async route => {
    await pending;
    await reply(route,'2H2 + O2 -> 2H2O');
  });
  await page.goto(url);
  const input = page.locator('#raw-ocr-textarea');
  await input.fill('H2 + O2 -> H2O');
  const sent = page.waitForRequest(endpoint);
  await page.locator('#btn-manual-analyze').click();
  await sent;
  await input.fill('Na + Cl2 -> NaCl');
  await page.locator('#btn-local-balance').click();
  const before = await history(page);
  const responded = page.waitForResponse(endpoint);
  release();
  await (await responded).finished();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await history(page)).toEqual(before);
  expect(before[0].results[0].rawOCR).toContain('NaCl');
  await expect(input).toHaveValue('Na + Cl2 -> NaCl');
});
