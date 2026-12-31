// Run against a local Lab dev or preview server with LAB_AUDIT_ORIGIN set.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const url = new URL(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:5269/');
url.searchParams.set('mode', 'auto');
const out = process.env.LAB_AUDIT_OUTPUT ?? 'artifacts/textbook';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
const failures = [],
  rows = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await prepareLabAuditSession(page);
  page.setDefaultTimeout(60000);
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('console', (m) => {
    if (m.type() === 'error' || /shader (warning|error)|WebGL: INVALID|too many active WebGL/i.test(m.text())) {
      failures.push(m.text().slice(0, 240));
    }
  });
  await page.addInitScript(() => {
    for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced']) {
      const original = WebGL2RenderingContext.prototype[method];
      WebGL2RenderingContext.prototype[method] = function (...args) {
        if (this.canvas.closest?.('[data-textbook]')) {
          this.canvas.dataset.draws = String(1 + Number(this.canvas.dataset.draws || 0));
        }
        return original.apply(this, args);
      };
    }
  });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Chọn phản ứng', exact: true }).click();
  await page
    .getByRole('button', { name: /SGK Kết nối tri thức/ })
    .first()
    .click();
  const book = page.locator('[data-textbook]');
  const select = book.getByLabel('Thí nghiệm SGK', { exact: true });
  const range = book.locator('article input[type=range]');
  const canvas = book.locator('canvas');
  const title = book.locator('h3');
  await canvas.waitFor();
  const draws = () => canvas.evaluate((el) => Number(el.dataset.draws || 0));
  const waitForPaint = (prev) =>
    page.waitForFunction((previous) => {
      const el = document.querySelector('[data-textbook] canvas');
      return Number(el?.dataset.draws) > previous;
    }, prev);
  for (const width of [1280, 360]) {
    await page.setViewportSize({ width, height: width === 1280 ? 900 : 640 });
    for (const [grade, count] of [
      [10, 27],
      [11, 38],
      [12, 43],
    ]) {
      await book.getByRole('button', { name: 'Lớp ' + grade, exact: true }).click();
      assert.equal(await select.locator('option').count(), count);
      for (let index = 0; index < count; index++) {
        await select.selectOption(String(index));
        const name = await title.textContent();
        const expected = await select.evaluate((el) => el.selectedOptions[0].textContent.split(' · ').at(-1));
        assert.ok(name.includes(expected), name);
        assert.equal(await range.inputValue(), '0', name);
        const manual = (await range.getAttribute('aria-label')) === 'Thể tích thuốc thử';
        if (!manual && index === 0) {
          await book.getByLabel('Tốc độ minh họa').selectOption('2');
          const play = book.locator('[data-study-play]');
          await play.click();
          await page.waitForFunction(
            () => Number(document.querySelector('[data-textbook] article input[type=range]').value) > 0.01,
          );
          await play.click();
          const paused = await range.inputValue();
          await page.waitForTimeout(140);
          assert.equal(await range.inputValue(), paused, name);
        }
        const end = Number(await range.getAttribute('max'));
        const marks = manual ? [1, end - 1 + 0.01] : Array.from({ length: end * 2 }, (_, n) => (n + 1) / 2);
        for (const value of marks) {
          const previous = await draws();
          await range.evaluate((input, next) => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, next);
            input.dispatchEvent(new Event('input', { bubbles: true }));
          }, value);
          assert.equal(Number(await range.inputValue()), value, name);
          await waitForPaint(previous);
        }
        if (manual && width === 1280) {
          await book.locator('[data-endpoint]').filter({ hasText: 'bền khoảng' }).waitFor({ timeout: 35000 });
        }
        const overflow = await book.evaluate((el) => el.scrollWidth - el.clientWidth);
        assert.ok(overflow <= 1, name + ' overflow ' + overflow);
        rows.push({ grade, index, width, name, overflow, draws: await draws() });
        if (process.env.LAB_AUDIT_SCREENSHOTS === '1') {
          await canvas.screenshot({ path: out + '/' + width + '-' + grade + '-' + index + '.jpg' });
        }
      }
      console.log(width, grade, count);
    }
  }
  assert.equal(rows.length, 216);
  assert.deepEqual(failures, []);
  console.log('PASS', rows.length);
} finally {
  await writeFile(out + '/screen.json', JSON.stringify({ rows, failures }, null, 2));
  await browser.close();
}
