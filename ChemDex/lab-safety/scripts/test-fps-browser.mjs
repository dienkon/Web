import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL ?? 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
try {
  for (const denied of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 700 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(90000);
    if (denied) await page.addInitScript(() => {
      Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
    });
    await page.goto(process.env.P0_APP_URL ?? 'http://127.0.0.1:3000/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.start-shell');
    await page.evaluate(async () => {
      const url = performance.getEntriesByType('resource').map(r => r.name)
        .findLast(name => /\/src\/store\/useStore\.ts(?:\?|$)/.test(name));
      const game = await import(url || '/src/store/useStore.ts');
      window.coords = game.playerCoords;
      window.addEventListener('lab:control-mode', e => { window.controlMode = e.detail.mode; });
    });
    await page.locator('.start-primary').click();
    await page.waitForFunction(() => window.controlMode === 'fps');
    const read = () => page.evaluate(() => [window.coords.position, window.coords.rotationY]);
    await page.waitForSelector('canvas');
    // Moving immediately must work without clicking a resume prompt first.
    const start = await read();
    await page.keyboard.down('w');
    await page.waitForFunction(z => window.coords.position[2] < z - .05, start[0][2], {timeout:15000});
    await page.keyboard.up('w');
    await page.waitForTimeout(450);
    const initial = await read();
    const resume = page.locator('[data-ui=resume]');
    assert.equal(await resume.count(), 0);
    // WebDriver's synthetic Escape does not release native capture in Chrome.
    if (await page.evaluate(() => !!document.pointerLockElement)) {
      await page.evaluate(() => document.exitPointerLock());
    } else {
      await page.keyboard.press('Escape');
    }
    await resume.waitFor();
    await page.keyboard.down('w');
    await page.waitForTimeout(300);
    await page.keyboard.up('w');
    assert.deepEqual(await read(), initial);
    await resume.click();
    await resume.waitFor({ state: 'detached' });
    if (!denied) await page.waitForFunction(() => !!document.pointerLockElement);
    await page.mouse.move(650, 340);
    await page.mouse.down();
    await page.mouse.move(750, 360, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.down('w');
    await page.waitForFunction(([pos, yaw]) => window.coords.position[2] < pos[2] - .05 &&
      Math.abs(window.coords.rotationY - yaw) > .01, initial, { timeout: 10000 });
    await page.keyboard.up('w');
    assert.equal(await page.evaluate(() => !!document.pointerLockElement), !denied);
    assert.deepEqual(errors, []);
    console.log('FPS movement, mouse look, pause and resume OK. Pointer lock denied =', denied);
    await page.close();
  }
} finally {
  await browser.close();
}
