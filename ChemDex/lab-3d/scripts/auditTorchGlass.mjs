import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const mobile = !!process.env.MOBILE;
const out = process.env.LAB_AUDIT_OUTPUT ?? '../outputs/torch-glass/' + (mobile ? 'mobile' : 'desktop');
mkdirSync(out, { recursive: true });
const server = process.env.LAB_AUDIT_ORIGIN
  ? null
  : await createServer({
      server: { host: '127.0.0.1', port: 6824, strictPort: true, hmr: false, watch: null },
    });
await server?.listen();
const browser = await chromium.launch({
  channel: process.env.LAB_CHROME_CHANNEL ?? 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--use-angle=d3d11',
    '--enable-webgl',
  ],
});
const page = await browser.newPage({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1152, height: 776 },
  hasTouch: mobile,
  isMobile: mobile,
});
page.setDefaultTimeout(60000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' || /shader (warning|error)|WebGL: INVALID/i.test(m.text()))
    errors.push(m.text().slice(0, 400));
});
try {
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(8000);
    localStorage.setItem(
      'chemdex_lab_interactive_tour_v2',
      JSON.stringify({ index: 0, completed: true, done: [], vesselId: null }),
    );
    localStorage.setItem('chemlab_vfx_quality_preference', 'medium');
  });
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6824/', {
    waitUntil: 'domcontentloaded',
    timeout: 150000,
  });
  const canvas = page.locator('#manual-lab canvas').first();
  await canvas.waitFor({ timeout: 120000 });
  console.log('canvas ready');
  const renderer = await page.evaluate(async () => {
    const from = (re) =>
      import(
        performance
          .getEntriesByType('resource')
          .map((x) => x.name)
          .findLast((n) => re.test(n))
      );
    const { useAppStore: app } = await from(/\/useAppStore\.ts(\?|$)/);

    const { _roots } = await from(/@react-three_fiber\.js/);
    const el = document.querySelector('#manual-lab canvas');
    for (let i = 0; !_roots.get(el) && i < 300; i++) await new Promise(requestAnimationFrame);
    const root = _roots.get(el).store;
    const gl = root.getState().gl.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    const s = app.getState,
      id = 'beaker_1',
      v = () => s().vessels[id];
    window.lab = {
      s,
      v,
      root,
      reset() {
        s().resetWorkbench();
        app.setState({
          leftSidebarOpen: false,
          rightSidebarOpen: false,
          selectedVesselId: id,
          timeScale: 1,
          moveMode: false,
          isSimulationPaused: false,
        });
      },
    };
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  const shot = async (key) => {
    await page.waitForTimeout(350);
    await page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 });
  };
  const click = async (key) => {
    const button = page.getByTestId(key);
    if (mobile) await button.tap();
    else await button.click();
  };
  if (process.argv.includes('--collection')) {
    await page.evaluate(async () => {
      for (let i = 0; i < 15; i++) await new Promise(requestAnimationFrame);
    });
    await page.evaluate(async () => {
      lab.reset();
      await lab.s().mixSubstances('beaker_1', 'H2O', 15);
      lab.s().setRightSidebarOpen(true);
      lab.s().setSimulationPaused(true);
    });
    for (const temp of [10, 0]) {
      await click('sample-chill-' + temp);
      assert(Math.abs((await page.evaluate(() => lab.v().temperature_c)) - temp) < 1e-6);
      await shot('cool-' + temp);
    }
    await page.evaluate(() => lab.reset());
    await page.getByLabel('Tốc độ mô phỏng').selectOption('0.5');
    await click('toolbar-gas-tube-btn');
    await page.getByTestId('gas-source-vessel-select').selectOption('beaker_1');
    await page.getByTestId('gas-target-vessel-select').selectOption('flask_1');
    await shot('setup');
    await click('gas-tube-connect-btn');
    await page.evaluate(async () => {
      await lab.s().mixSubstances('beaker_1', 'Cu', 0.12);
      await lab.s().mixSubstances('beaker_1', 'HNO3 (conc)', 10);
      lab.s().setRightSidebarOpen(false);
    });
    await page.waitForFunction(() => lab.s().vessels.flask_1.mass_g > 0);
    await shot('flow');
    await page.waitForFunction(() => !lab.s().activeKinetics.beaker_1);
    await click('toolbar-gas-tube-btn');
    await shot('tube');
    await click('gas-view-receiver');
    await page.getByTestId('collected-sample').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1800);
    await shot('sample');
    const data = await page.evaluate(() => {
      const s = lab.s(),
        v = s.vessels.flask_1;
      return {
        held: v.mass_g,
        out: lab.v().escapedGas_g.NO2,
        scale: s.timeScale,
        tint: !!lab.root.getState().scene.getObjectByName('collected-gas-flask_1'),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    console.log(data);
    assert(
      data.held > 0 &&
        Math.abs(data.held - data.out) < 1e-7 &&
        data.scale === 0.5 &&
        data.tint &&
        !data.overflow,
    );
    await click('toolbar-gas-tube-btn');
    await page.getByTitle('Tháo ống dẫn khí', { exact: true }).click();
    assert.equal(await page.evaluate(() => lab.s().vessels.flask_1.mass_g), data.held);
    writeFileSync(out + '/results.json', JSON.stringify({ renderer, data, errors }, null, 2));
    assert.deepEqual(errors, []);
  } else {
    await page.evaluate(() => {
      lab.reset();
      lab.s().focusVessel('beaker_1', true);
    });
    await page.waitForTimeout(2000);
    await page.evaluate(async () => {
      await lab.s().mixSubstances('beaker_1', 'HF', 20);
      lab.s().setRightSidebarOpen(false);
    });
    await page.waitForFunction(() => lab.v().glassEtch?.bands[0] > 0.8, null, { timeout: 25000 });
    await shot('hf');
    const etched = await page.evaluate(() => {
      const glass = lab.v().glassEtch;
      if (!lab.root.getState().scene.getObjectByName('etched-glass-beaker_1'))
        throw Error('Missing etch mesh');
      if (!lab.s().emptyVessel('beaker_1')) throw Error('Failed to empty vessel');
      return { old: glass.silica_g, remaining: lab.v().glassEtch?.silica_g, volume: lab.v().volume_ml };
    });
    console.log(etched);
    assert(etched.old > 0 && etched.old === etched.remaining && etched.volume === 0);
    await shot('empty');
    await page.evaluate(() => lab.reset());
    await click('torch-menu');
    await click('torch-sample');
    await page.waitForTimeout(1900);
    await shot('sample');
    await click('torch-level-3');
    await click('torch-toggle');
    await page.waitForFunction(() => lab.s().torch?.power_W > 0, null, { timeout: 12000 });
    await page.evaluate(() => lab.s().setTimeScale(3));
    await page.waitForFunction(() => lab.s().vessels[lab.s().torch?.targetId]?.temperature_c > 180, null, {
      timeout: 35000,
    });
    const hot = await page.evaluate(() => {
      const s = lab.s(),
        v = s.vessels[s.torch.targetId];
      s.setSimulationPaused(true);
      return {
        temp: v.temperature_c,
        boiling: v.isBoiling,
        torch: s.torch,
        visible: !!lab.root.getState().scene.getObjectByName('bench-torch'),
      };
    });
    console.log(hot);
    await shot('hot');
    await click('torch-menu');
    await shot('flame');
    assert(!hot.boiling && hot.visible);
    assert.equal(await page.evaluate(() => lab.s().torch.delivered_J), hot.torch.delivered_J);
    await click('torch-menu');
    await click('torch-toggle');
    await page.evaluate(() => {
      lab.s().setSimulationPaused(false);
      lab.s().setTimeScale(1);
    });
    await page.waitForTimeout(1500);
    const after = await page.evaluate(() => ({
      temperature: lab.s().vessels[lab.s().selectedVesselId].temperature_c,
      off: !lab.s().torch && !lab.root.getState().scene.getObjectByName('bench-torch'),
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
    }));
    console.log(after);
    writeFileSync(out + '/results.json', JSON.stringify({ renderer, etched, hot, after, errors }, null, 2));
    assert(after.off && !after.overflow && after.temperature < hot.temp);
    assert.deepEqual(errors, []);
  }
} finally {
  console.log(errors);
  await browser.close();
  await server?.close();
}
