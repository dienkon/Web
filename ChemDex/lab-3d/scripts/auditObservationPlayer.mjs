import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const origin = process.env.LAB_AUDIT_ORIGIN || 'http://127.0.0.1:6793';
const output = process.env.LAB_AUDIT_OUTPUT || 'artifacts/observations';
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.LAB_BROWSER || 'chrome',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
const errors = [];
page.on('framenavigated', (f) => {
  if (f === page.mainFrame()) console.log('Page', f.url());
});
page.on('pageerror', (e) => {
  errors.push(e.message);
  console.error(e.stack);
});
page.on('console', (m) => {
  if (m.type() === 'error' && /shader|webgl|THREE|React|TypeError/i.test(m.text())) {
    errors.push(m.text());
    console.error(m.text().slice(0, 600));
  }
});
const byName = (name) => page.getByRole('button', { name, exact: true });
try {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await byName('Tạm dừng hướng dẫn').click({ timeout: 60000 });
  await page.getByRole('tab', { name: 'Tự động', exact: true }).click({ timeout: 60000 });
  await byName('Quan sát 3D').click();
  const player = page.getByTestId('observation-player');
  const canvas = player.locator('canvas');
  await canvas.waitFor();
  const menu = player.getByRole('combobox', { name: 'Chọn cảnh quan sát' });
  const n = await menu.locator('option').count();
  assert.ok(n >= 30);
  for (const i of [21, 22, ...Array.from({ length: n }, (_, k) => k).filter((k) => k !== 21 && k !== 22)]) {
    await menu.selectOption(String(i));
    await player.getByRole('slider').evaluate((e, i) => {
      e.value = String(i === 2 ? 670 : 680);
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, i);
    await byName('Phát cảnh').waitFor();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
        ),
    );
    assert.ok(await canvas.isVisible());
    await page.screenshot({ path: output + '/scene-' + i + '.jpg', quality: 87 });
    console.log(i, await menu.locator('option:checked').innerText());
    assert.deepEqual(errors, []);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await menu.selectOption('0');
  await byName('Bọt khí').click();
  await byName('Phát cảnh').waitFor();
  await player.getByRole('combobox', { name: 'Tốc độ quan sát' }).selectOption('0.1');
  await page.waitForTimeout(600);
  await page.screenshot({ path: output + '/mobile.jpg' });
  assert.ok(await player.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
  await byName('Chạy trên bàn tự động').click();
  await page.locator('[data-auto-program="zn_hcl"]').waitFor();
  await page.waitForTimeout(1000);
  assert.deepEqual(errors, []);
  console.log('PASS', n, 'scenes, mobile, bench');
} catch (error) {
  await page.screenshot({ path: output + '/error.jpg' });
  console.error((await page.locator('body').innerText()).slice(0, 1000));
  throw error;
} finally {
  await browser.close();
}
