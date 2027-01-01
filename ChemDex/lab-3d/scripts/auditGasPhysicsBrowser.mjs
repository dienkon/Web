import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const mobile = !!process.env.MOBILE;
const out = process.env.LAB_AUDIT_OUTPUT ?? '../outputs/physics-jan/' + (mobile ? 'mobile' : 'desktop');
mkdirSync(out, { recursive: true });
const server = process.env.LAB_AUDIT_ORIGIN
  ? null
  : await createServer({
      server: { host: '127.0.0.1', port: 6820, strictPort: true, hmr: false, watch: null },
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
const errors = [],
  results = [],
  interruptions = [];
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
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6820/', {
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
    const { stockLiquidContactFraction } = await from(/\/stockLiquidContact\.ts(\?|$)/);
    const { VesselSimulationManager } = await from(/\/SimulationEngine\.ts(\?|$)/);
    const { _roots } = await from(/@react-three_fiber\.js/);
    const el = document.querySelector('#manual-lab canvas');
    for (let i = 0; !_roots.get(el) && i < 300; i++) await new Promise(requestAnimationFrame);
    const root = _roots.get(el).store;
    const gl = root.getState().gl.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    const s = app.getState,
      id = 'beaker_1',
      v = () => s().vessels[id];
    const trace = [],
      frames = [];
    function recordFrame(t) {
      if (s().activeKinetics[id] && !s().isSimulationPaused) frames.push(t);
      requestAnimationFrame(recordFrame);
    }
    requestAnimationFrame(recordFrame);
    const step = VesselSimulationManager.prototype.step;
    VesselSimulationManager.prototype.step = function (a, dt, opt) {
      const result = step.call(this, a, dt, opt);
      if (a.id === id && trace.at(-1)?.receipt !== a.gasFlux) {
        const gas = Object.values(a.gasFlux?.generated_mol_s ?? {}).reduce((x, y) => x + y, 0);
        const rate = Math.min(180, (gas * 82.057 * (a.temperature_c + 273.15)) / 0.05);
        const point = {
          time: performance.now(),
          p: s().activeKinetics[id]?.progress ?? 1,
          temp: a.temperature_c,
          vol: a.volume_ml,
          evap: a.evaporated_ml ?? 0,
          boil: a.isBoiling,
          rate,
          applied: opt.reactionGasRate,
          bubbles: this.boilingSystem.bubbles.length,
          gas: a.escapedGas_g,
          solid: a.contents.find((c) => c.phase === 's')?.mass_g ?? 0,
        };
        Object.defineProperty(point, 'receipt', { value: a.gasFlux });
        trace.push(point);
      }
      return result;
    };
    window.runLab = {
      async prepare(first, dose) {
        s().resetWorkbench();
        s().setSimulationPaused(false);
        app.setState({ leftSidebarOpen: false, rightSidebarOpen: false, timeScale: 1, selectedVesselId: id });
        await s().mixSubstances(id, first, dose);
        s().setRightSidebarOpen(false);
        s().focusVessel(id, true);
      },
      async start(second, dose) {
        trace.length = 0;
        frames.length = 0;
        s().setTimeScale(0.5);
        await s().mixSubstances(id, second, dose);
        s().setRightSidebarOpen(false);
      },
      s,
      v,
      trace,
      snapshot() {
        const a = v(),
          scene = root.getState().scene;
        const solid = a.contents.find((c) => c.phase === 's');
        const gaps = frames
          .slice(1)
          .map((x, i) => x - frames[i])
          .filter((x) => x > 0)
          .sort((a, b) => a - b);
        return {
          medianFps: gaps.length ? Math.round(1000 / gaps[Math.floor(gaps.length / 2)]) : null,
          unmet: s().activeKinetics[id]?.unmetConditions,
          contact: solid && stockLiquidContactFraction(a, solid.formula),
          temp: a.temperature_c,
          heat: a.programHeatApplied_J,
          vol: a.volume_ml,
          evap: a.evaporated_ml,
          gas: a.escapedGas_g,
          contents: a.contents.map((c) => [c.formula, c.phase, c.mass_g, c.moles]),
          limit: a.thermalModelLimit,
          opacity: scene.getObjectByName('liquid_volume_' + id)?.material.opacity,
          progress: s().activeKinetics[id]?.progress,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      },
    };
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  console.log(renderer);
  async function capture(name) {
    const keep = page.getByRole('button', { name: /Giữ phiên này|Keep session/ });
    if (await keep.isVisible()) {
      interruptions.push(await page.getByRole('alertdialog').innerText());
      await keep.click();
    }
    await page.screenshot({ path: out + '/' + name + '.png' });
  }
  async function openInspector() {
    await page.evaluate(() => {
      runLab.s().setSimulationPaused(true);
      runLab.s().openVesselInfo('beaker_1');
    });
    await page.getByRole('button', { name: /^(Thông tin bình|Vessel)$/i }).click({ timeout: 12000 });
  }
  for (const [name, first, n, second, m] of [
    ['peroxide', 'H2O2 (30%)', 20, 'MnO2', 0.05],
    ['chalk', 'HCl (dil)', 55, 'CaCO3', 0.5],
    ['chips', 'HCl (dil)', 55, 'CaCO3 (chips)', 0.5],
    ['zinc', 'HCl (dil)', 55, 'Zn', 0.18],
    ['iron', 'HCl (dil)', 55, 'Fe (nail)', 0.5],
  ]) {
    if (process.env.CASE && name !== process.env.CASE) continue;
    await page.evaluate(([first, n]) => runLab.prepare(first, n), [first, n]);
    await page.waitForTimeout(1600);
    if (name === 'chalk') await capture('clear');
    await page.evaluate(([second, m]) => runLab.start(second, m), [second, m]);
    await page
      .waitForFunction(() => runLab.trace.some((x) => x.p > 0.2 && x.rate > 0 && x.bubbles > 0), null, {
        timeout: 20000,
      })
      .catch((e) => {
        if (e.name !== 'TimeoutError') throw e;
        errors.push(name + ' timeout');
      });
    await page.evaluate(() => runLab.s().setSimulationPaused(true));
    await page.waitForTimeout(400);
    const middle = await page.evaluate(() => runLab.snapshot());
    await capture(name);
    await page.evaluate(() => {
      runLab.s().setTimeScale(4);
      runLab.s().setSimulationPaused(false);
    });
    await page
      .waitForFunction(() => !runLab.s().activeKinetics.beaker_1, null, { timeout: 30000 })
      .catch((e) => {
        if (e.name !== 'TimeoutError') throw e;
        errors.push(name + ' timeout');
      });
    await page.waitForTimeout(450);
    const { end, trace } = await page.evaluate(() => ({ end: runLab.snapshot(), trace: runLab.trace }));
    if (end.progress !== undefined)
      writeFileSync(
        out + '/' + name + '-pending.json',
        JSON.stringify(await page.evaluate(() => runLab.v()), null, 2),
      );
    const peak = Math.max(...trace.map((x) => x.temp)),
      bubbles = Math.max(...trace.map((x) => x.bubbles));
    const stale = trace.filter((x) => Math.abs(x.rate - x.applied) > 1e-6).length;
    const row = { name, middle, end, peak, bubbles, stale };
    console.log(JSON.stringify(row));
    results.push(row);
    writeFileSync(out + '/' + name + '.json', JSON.stringify(trace, null, 2));
    if (process.env.METERS) {
      await openInspector();
      const gas = page.getByTestId('gas-observation');
      await gas.waitFor({ timeout: 10000 });
      await gas.scrollIntoViewIfNeeded();
      const reading = await gas.innerText();
      assert.match(reading, /mmol\/s/);
      if (name === 'peroxide') assert.match(reading, /kJ/);
      writeFileSync(out + '/' + name + '-meter.txt', reading);
      await capture(name + '-meter');
      await page.evaluate(() => runLab.s().setRightSidebarOpen(false));
    }
  }
  if (process.env.METERS) {
    await page.evaluate(() => runLab.prepare('H2O', 30));
    await page.waitForTimeout(1200);
    await openInspector();
    const warm = page.getByTestId('sample-warm');
    const cool = page.getByTestId('sample-cool');
    const readings = [];
    for (const btn of [warm, warm, warm, cool]) {
      await btn.click({ timeout: 10000 });
      readings.push(await page.evaluate(() => [runLab.v().temperature_c, runLab.v().isBoiling]));
    }
    writeFileSync(out + '/heat.json', JSON.stringify(readings));
    for (const [i, [temp, boiling]] of readings.entries()) {
      assert(Math.abs(temp - [60, 95, 100, 25][i]) < 0.5);
      assert(!boiling);
    }
  }
  writeFileSync(out + '/results.json', JSON.stringify({ renderer, results, errors, interruptions }, null, 2));
  assert.ok(results.length);
  assert.deepEqual(errors, []);
  for (const r of results) {
    assert.ok(r.bubbles > 0 && r.stale === 0 && !r.middle.overflow && !r.end.overflow, r.name);
    assert.ok(r.middle.progress > 0 && r.middle.progress < 1 && r.end.progress === undefined, r.name);
    if (r.name === 'zinc') assert.ok(Math.abs(r.end.gas.H2 - (0.18 * 2.016) / 65.38) < 1e-6);
    if (r.name === 'iron') assert.ok(Math.abs(r.end.gas.H2 - (0.5 * 2.016) / 55.845) < 1e-6);
    if (r.name === 'peroxide') assert.ok(r.peak < 106.2 && r.end.evap > 0 && r.end.gas.O2 > 0);
    if (['chips', 'chalk'].includes(r.name))
      assert.ok(Math.abs(r.end.gas.CO2 - (0.5 * 44.009) / 100.086) < 0.0001);
  }
} finally {
  console.log(errors);
  await browser.close();
  await server?.close();
}
