import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const origin = process.env.LAB_IRON_COPPER_ORIGIN ?? 'http://127.0.0.1:6787';
const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await prepareLabAuditSession(page);
  await page.addInitScript(() => localStorage.setItem('chemlab_vfx_quality_preference', 'potato'));
  await page.goto(`${origin}/lab/`, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#manual-lab canvas')).toBeVisible({ timeout: 45000 });

  const catalog = page.locator('#lab-left-panel');
  const toggle = page.getByRole('button', { name: 'Kho hóa chất và dụng cụ', exact: true });
  const pause = page.getByRole('button', { name: 'Tạm dừng phản ứng', exact: true });
  const resume = page.getByRole('button', { name: 'Tiếp tục phản ứng', exact: true });
  const next = catalog.getByRole('button', { name: 'Bước tiếp', exact: true });
  async function openLesson() {
    if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.tap();
    await catalog.getByRole('button', { name: 'Bài học', exact: true }).tap();
    await catalog.getByRole('button', { name: 'Thi thử', exact: true }).tap();
    await catalog.getByText(/^Phản ứng thế kim loại: .*\(Fe\).*\(CuSO4\)$/).tap();
  }
  await openLesson();
  await expect(next).toBeDisabled();
  await catalog.getByRole('button', { name: 'Tự động bày bàn thí nghiệm' }).tap();
  await expect(next).toBeEnabled();
  await next.tap();
  await expect(next).toBeDisabled();
  await catalog.getByRole('button', { name: 'Thêm 0,500 g iron', exact: true }).tap();
  await expect(next).toBeEnabled({ timeout: 75000 });
  await next.tap();
  const copperReading = catalog.getByText('Copper bám trên iron', { exact: true }).locator('xpath=..').locator('dd');
  const readCopper = async () => Number.parseFloat(await copperReading.textContent());
  await expect.poll(readCopper, { timeout: 45000, intervals: [100, 200] }).toBeGreaterThan(0.01);
  await pause.tap();
  await expect(resume).toBeVisible();
  const partial = await readCopper();
  assert.ok(partial > 0.01 && partial < 0.181, `Expected a partial coating before reload, got ${partial} g`);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('#manual-lab canvas')).toBeVisible({ timeout: 45000 });
  await expect(pause.or(resume)).toBeVisible();
  if (await pause.isVisible()) await pause.tap();
  await expect(resume).toBeVisible();
  await openLesson();
  await expect(next).toBeEnabled();
  await next.tap();
  await expect(next).toBeEnabled();
  await next.tap();
  await expect.poll(readCopper).toBeCloseTo(partial, 3);
  await resume.tap();
  await page.getByLabel('Tốc độ mô phỏng').selectOption('5');
  await expect(catalog.getByText('Hợp lệ', { exact: true })).toBeVisible({ timeout: 90000 });
  await catalog.getByRole('button', { name: 'Hoàn tất & Chấm điểm' }).tap();

  const report = page.getByRole('dialog', { name: 'Báo Cáo Điểm Thi Thực Hành' });
  await expect(report.getByText('40 / 40', { exact: true })).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent('download'), report.getByRole('button', { name: 'Xuất JSON' }).tap(),
  ]);
  const json = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.equal(json.experimentId, 'single_displacement_copper');
  const metrics = json.quantitativeMetrics;
  assert.equal(metrics.ironCopperDose_g, 0.5);
  assert.ok(metrics.ironCopperAttached_g >= 0.181 && metrics.ironCopperAttached_g <= 0.191, JSON.stringify(metrics));
  assert.ok(metrics.ironCopperRemainingCu_mmol <= 0.15, JSON.stringify(metrics));
  assert.equal(metrics.ironCopperReleased_g, 0);
  assert.deepEqual(errors, []);
  console.log(`PASS production Chrome 390 px: physical iron delivery, restored from ${partial} g to ${metrics.ironCopperAttached_g} g attached copper, and JSON report.`);
} finally {
  await browser.close();
}
