import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const output = resolve(import.meta.dirname, '../../.cache/lab-vapor');
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.LAB_BROWSER_CHANNEL || 'chrome',
  args: process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : ['--enable-gpu'],
});
try {
  for (const [width, height] of [[1280, 800], [844, 390]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 900 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('console', message => {
      if (message.type() === 'error' || (message.type() === 'warning' && /shader/i.test(message.text()))) {
        errors.push(message.text());
      }
    });
    await prepareLabAuditSession(page);
    await page.addInitScript(() => performance.setResourceTimingBufferSize(12000));
    await page.goto(process.env.LAB_AUDIT_ORIGIN || 'http://localhost:6767/', {
      waitUntil: 'domcontentloaded', timeout: 120000,
    });
    await page.locator('#manual-lab canvas').first().waitFor({ timeout: 120000 });
    await page.waitForTimeout(2500);
    const stats = await page.evaluate(async () => {
      const loaded = path => performance.getEntriesByType('resource').findLast(x => x.name.includes(path)).name;
      const { useAppStore: app } = await import(loaded('/useAppStore.ts'));
      const { useQualityStore: quality } = await import(loaded('/vfx/quality.ts'));
      const { _roots } = await import(loaded('@react-three_fiber.js'));
      const { store } = _roots.get(document.querySelector('#manual-lab canvas'));
      const root = store.getState();
      const gl = root.gl.getContext();
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      app.getState().resetWorkbench();
      const water = mass_g => ({ mass_g, volume_ml: mass_g, substances: ['H2O'],
        contents: [{ formula: 'H2O', phase: 'l', moles: mass_g / 18.015, mass_g }] });
      const sample = { ...water(60), id: 'sample', name: 'A', type: 'beaker', capacity_ml: 100,
        position: [0, -0.135, 0], rotationY: 0, isLocked: false, volume: 60, temperature_c: 25,
        ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false };
      app.setState({ vessels: { sample }, vesselIds: ['sample'], selectedVesselId: 'sample',
        leftSidebarOpen: false, rightSidebarOpen: false, isSimulationPaused: false, timeScale: 0.5 });
      // A metered synthetic source isolates rendering from exhaustion of a real sample.
      const refresh = () => app.setState({ spills: { s: { ...water(5), id: 's', isHazard: false,
        timestamp: Date.now(), position: [1.4, 0, 0], radius: 0.45, color: '#d0dfff',
        temperature_c: 100, thermalVaporEnthalpy_J: 10000, vaporRate_g_s: 0.16 } } });
      refresh();
      const timer = setInterval(refresh, 200);
      try {
        await new Promise(done => setTimeout(done, 12000));
        const times = [], tiers = new Set();
        let last = 0, peak = 0;
        await new Promise((done, fail) => {
          const unsubscribe = root.internal.subscribe({ current: () => {
            const t = performance.now();
            if (last) times.push(t - last);
            last = t;
            tiers.add(quality.getState().effectiveTier);
            const vapor = root.scene.getObjectByName('water-vapor:s');
            if (vapor?.visible) peak = Math.max(peak, vapor.count);
            if (times.length === 180) {
              clearTimeout(timeout);
              unsubscribe();
              done();
            }
          } }, 0, store);
          const timeout = setTimeout(() => {
            unsubscribe();
            fail(new Error('Renderer did not produce 180 frame intervals within 120 seconds'));
          }, 120000);
        });
        times.sort((a, b) => a - b);
        return { gpu: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          frames: times.length, fps: 1000 * times.length / times.reduce((a, b) => a + b),
          tiers: [...tiers], medianMs: (times[89] + times[90]) / 2,
          p95Ms: times[170], peak, calls: root.gl.info.render.calls };
      } finally {
        clearInterval(timer);
      }
    });
    await page.screenshot({ path: resolve(output, width + '.png') });
    const report = { width, height, ...stats, errors };
    writeFileSync(resolve(output, width + '.json'), JSON.stringify(report, null, 2));
    console.log(report);
    if (errors.length || !stats.peak || !stats.calls) process.exitCode = 1;
    await page.close();
  }
} finally {
  await browser.close();
}
