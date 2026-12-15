import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
const origin = process.env.LAB_AUDIT_ORIGIN || 'http://127.0.0.1:6796';
const out = process.env.LAB_AUDIT_OUTPUT || 'artifacts/gas-practice';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
page.setDefaultTimeout(45000);
const issues = [];
page.on('pageerror', (e) => {
  issues.push(e.message);
  console.error(e.stack);
});
page.on('console', (m) => {
  if (m.type() === 'error' && /shader|WebGL|TypeError/i.test(m.text())) issues.push(m.text());
});
const btn = (name) => page.getByRole('button', { name, exact: true });
const click = async (name) => btn(name).click();
const snap = async (name) => {
  await page.waitForTimeout(340);
  await page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 });
  console.log(name);
  assert.deepEqual(issues, []);
};
const result = (text) => page.getByTestId('gas-tools').getByRole('status').filter({ hasText: text }).waitFor();
try {
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await click('Tạm dừng hướng dẫn');
  if (!process.env.LAB_MANUAL_ONLY) {
    await page.getByRole('tab', { name: 'Tự động', exact: true }).click();
    await click('Thử khí');
    await page.getByTestId('gas-practice').locator('canvas').waitFor();
    await click('Đưa vào');
    await result('đã bùng cháy');
    await snap('oxygen');
    await click('Tạm dừng thử');
    await click('Rút ra');
    await result('đang dừng');
    await click('Tiếp tục thử');
    const gas = page.getByLabel('Mẫu khí', { exact: true });
    await gas.selectOption('carbon');
    await click('Diêm cháy');
    await click('Đưa vào');
    await result('Que đã tắt');
    await snap('co2');
    await click('Giọt Ca(OH)₂');
    await click('Đưa vào');
    await result('vẩn đục');
    await snap('lime');
    await result('trong dần');
    await gas.selectOption('air');
    await click('Diêm cháy');
    await click('Đưa vào');
    await result('vẫn cháy');
    await gas.selectOption('nitrogen');
    await click('Diêm cháy');
    await click('Đưa vào');
    await result('Que đã tắt');
    await click('Giọt Ca(OH)₂');
    await click('Đưa vào');
    await result('vẫn trong');
    await page.setViewportSize({ width: 390, height: 844 });
    await click('Đố lớp');
    await click('Giàu CO₂');
    await snap('blind');
    assert.ok(await page.getByTestId('gas-practice').evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    await click('Đáp án');
    await click('Quay lại');
    await click('Quan sát 3D');
    await click('Tìm cảnh');
    await page.getByLabel('Tìm thí nghiệm').fill('CuSO4');
    await page.keyboard.press('Enter');
    const player = page.getByTestId('observation-player');
    const menu = player.getByLabel('Chọn cảnh quan sát');
    assert.match(await player.locator('p').first().innerText(), /CuSO₄/);
    await click('Ẩn lời giải');
    assert.ok(!(await player.innerText()).includes('CuSO'));
    await snap('hidden');
    await click('Hiện lời giải');
    await page.keyboard.press('ArrowRight');
    assert.ok(Number(await player.getByRole('slider').inputValue()) > 0);
    await click('Dừng ở từng mốc');
    await click('Xem lại cảnh');
    await btn('Phát cảnh').waitFor();
    await page.setViewportSize({ width: 1280, height: 820 });
    for (const [i, t] of [
      [30, 360],
      [31, 255],
      [32, 965],
      [33, 315],
      [34, 990],
      [35, 520],
    ]) {
      await menu.selectOption(String(i));
      await player.getByRole('slider').evaluate((e, t) => {
        e.value = String(t);
        e.dispatchEvent(new Event('input', { bubbles: true }));
      }, t);
      await btn('Phát cảnh').waitFor();
      await snap('study-' + i);
    }
    await menu.selectOption('16');
    await click('Chạy trên bàn tự động');
    await page.locator('[data-auto-program="h2o2_mno2"]').waitFor();
    await click('Thử khí');
    await btn('Que đóm còn tàn').click({ timeout: 90000 });
    await click('Đưa vào');
    await snap('bench');
    await page.waitForTimeout(4000);
    await snap('bench-end');
    await result('Đầu que còn đỏ');
    console.log(await page.getByTestId('gas-tools').innerText());
    await page.getByRole('tab', { name: 'Thao tác', exact: true }).click();
  }
  await page.locator('canvas').first().waitFor();
  await page.waitForTimeout(4200);
  {
    await snap('manual-start');
    await page.mouse.click(504, 482);
    await btn('Thử khí').waitFor({ timeout: 18000 });
    await click('Thử khí');
    await click('Diêm cháy');
    await click('Đưa vào');
    await result('vẫn cháy');
    await snap('manual');
  }
  assert.deepEqual(issues, []);
  console.log('PASS');
} catch (e) {
  console.error((await page.locator('body').innerText()).slice(-1050));
  await snap('error');
  throw e;
} finally {
  await browser.close();
}
