import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const mobile = !!process.env.MOBILE;
const out = process.env.LAB_AUDIT_OUTPUT ?? '../outputs/material-cycles/' + (mobile ? 'mobile' : 'desktop');
if (process.argv.includes('--verify')) {
  verifyCycles(JSON.parse(readFileSync(out + '/results.json', 'utf8')));
  process.exit(0);
}
mkdirSync(out, { recursive: true });
const server = process.env.LAB_AUDIT_ORIGIN
  ? null
  : await createServer({
      server: { host: '127.0.0.1', port: 6823, strictPort: true, hmr: false, watch: null },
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
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6823/', {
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

    const { SimulationEngine } = await from(/\/SimulationEngine\.ts(\?|$)/);
    const { _roots } = await from(/@react-three_fiber\.js/);
    const el = document.querySelector('#manual-lab canvas');
    for (let i = 0; !_roots.get(el) && i < 300; i++) await new Promise(requestAnimationFrame);
    const root = _roots.get(el).store;
    const gl = root.getState().gl.getContext(),
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    const s = app.getState,
      id = 'beaker_1',
      v = () => s().vessels[id];
    const { physicalEffectsRuntime } = await from(/\/PhysicalEffectsRuntime\.ts(\?|$)/);
    const { metalSurfaceAppearances } = await from(/\/metalSurfaceAppearance\.ts(\?|$)/);
    const time = () => physicalEffectsRuntime.clock.totalSimTime;
    const { rodIsImmersed } = await from(/\/stirring\.ts(\?|$)/);
    window.cycles = {
      s,
      v,
      time,
      immersed: () => rodIsImmersed(id),
      async dose(formula, qty) {
        await s().mixSubstances(id, formula, qty);
        if (s().mixError) throw Error(s().mixError);
        app.setState({
          rightSidebarOpen: false,
          leftSidebarOpen: false,
          moveMode: false,
          selectedVesselId: id,
        });
      },
      snapshot() {
        const a = v(),
          manager = SimulationEngine.findManager(id),
          scene = root.getState().scene;
        return {
          t: time(),
          id: a.lastReactionId,
          p: s().activeKinetics[id]?.progress ?? 1,
          volume: a.volume_ml,
          preview: a.settlingPreview,
          heat: a.thermalHeatingPower_W,
          temp: a.temperature_c,
          color: a.liquidColor,
          ph: a.ph,
          stirring: s().stirringVesselId === id,
          active: s().activeKinetics[id]?.reactionId,
          contents: a.contents.map((c) => [c.formula, c.phase, c.moles, c.mass_g, c.depositReleased]),
          metals: metalSurfaceAppearances(a).map((c) => [c.product, c.substrate, c.attachedMass_g]),
          effects: [...(manager?.precipitationSystems ?? [])].map(([key, c]) => ({
            key,
            speed: c.particles[0]?.sedimentationSpeed,
            age: c.particles[0]?.age,
            color: c.effectiveColor,
            exposure: c.lightExposure_s,
            mass: c.representedMass_g,
            bed: c.sedimentBed.amount_g,
            n: c.particles.length,
          })),
          bed: manager?.sedimentBed.amount_g,
          cloud: manager?.cloudiness,
          opacity: scene.getObjectByName('liquid_volume_' + id)?.material.opacity,
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      },
    };
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  console.log(renderer);
  const cases = [
    ['copper', ['CuSO4', 20], ['NaOH', 20], [1, 12, 'settle', 19, 'stir', 1.65, 12]],
    ['iron', ['FeCl3', 10], ['NaOH', 30], [1, 12, 'settle', 19, 'stir', 1.65, 12]],
    ['light', ['AgNO3', 10], ['KCl', 1], [12, 'shade', 5, 'lamp', 22, 'shade', 6]],
    ['silver', ['AgNO3', 10], ['KCl', 1], [2, 12, ['NH3 (aq)', 2.5], 14, ['NH3 (aq)', 12], 13]],
    ['nail', ['CuSO4', 25], ['Fe (nail)', 0.5], [2, 13, 48]],
    ['wire', ['AgNO3', 30], ['Cu', 0.5], [2, 15, 148]],
    ['barium', ['BaCl2', 20], ['Na2SO4', 20], [1, 12, 'settle', 19, 'stir', 1.65, 12]],
    ['aluminum', ['AlCl3', 10], ['NaOH', 10], [2, 12, ['NaOH', 30], 14]],
  ];
  for (const [name, first, second, steps] of cases) {
    if (process.env.CASE && !process.env.CASE.split(',').includes(name)) continue;
    await page.evaluate(async (first) => {
      const { s, dose } = cycles;
      s().resetWorkbench();
      s().setSimulationPaused(false);
      s().setTimeScale(1);
      await dose(...first);
      s().focusVessel('beaker_1', true);
    }, first);
    await page.waitForTimeout(1800);
    const keep = page.getByRole('button', { name: /Giữ phiên này|Keep session/ });
    if (await keep.isVisible()) {
      interruptions.push(name);
      await keep.click();
    }
    const snapshots = [];
    let i = 0;
    async function snap() {
      const point = await page.evaluate(() => {
        cycles.s().setSimulationPaused(true);
        return cycles.snapshot();
      });
      await page.waitForTimeout(240);
      point.path = name + '-' + i++ + '.jpg';
      await page.screenshot({ path: out + '/' + point.path, quality: 91 });
      snapshots.push(point);
      console.log(
        point.path,
        point.t.toFixed(2),
        point.id,
        point.p.toFixed(3),
        point.bed,
        point.cloud,
        point.metals,
      );
    }
    async function inspect(mode) {
      await page.evaluate(() => cycles.s().openVesselInfo('beaker_1'));
      await page.getByRole('button', { name: /^(Thông tin bình|Vessel)$/i }).click({ timeout: 12000 });
      const panel = page.getByTestId('solid-observation');
      await panel.waitFor({ timeout: 9000 });
      await panel.scrollIntoViewIfNeeded();
      if (mode) {
        const btn =
          mode === 'settle' ? page.getByTestId('solid-settle-3600') : page.getByTestId('solid-light-' + mode);
        await btn.click({ timeout: 8000 });
        assert.equal(await btn.getAttribute('aria-pressed'), 'true');
      }
      await page.waitForTimeout(350);
      await panel.scrollIntoViewIfNeeded();
      let p = snapshots.at(-1);
      p.label = await panel.innerText();
      p.readout = name + '-readout-' + i + '.jpg';
      await page.screenshot({ path: out + '/' + p.readout, quality: 91 });
      await page.evaluate(() => cycles.s().setRightSidebarOpen(false));
      await page.waitForTimeout(320);
    }
    await snap();
    for (const step of [second, ...steps]) {
      if (['settle', 'shade', 'lamp'].includes(step)) {
        await inspect(step);
        continue;
      }
      if (step === 'stir') {
        await page.evaluate(() => {
          cycles.s().setTimeScale(1);
          cycles.s().setSimulationPaused(false);
          cycles.s().openVesselInfo('beaker_1');
        });
        await page.getByRole('button', { name: /^(Thông tin bình|Vessel)$/i }).click({ timeout: 12000 });
        await page.getByTestId('sample-stir').click({ timeout: 12000 });
        await page.evaluate(() => cycles.s().setRightSidebarOpen(false));
        await page.waitForFunction(() => cycles.immersed(), null, { timeout: 12000 });
        continue;
      }
      const goal = await page.evaluate(async (step) => {
        const { s, time, dose } = cycles;
        s().setTimeScale(typeof step === 'number' && step > 2 ? 5 : 1);
        s().setSimulationPaused(false);
        if (Array.isArray(step)) await dose(...step);
        return time() + (typeof step === 'number' ? step : 0);
      }, step);
      if (Array.isArray(step)) continue;
      await page.waitForFunction((goal) => cycles.time() >= goal, goal, { timeout: 180000 });
      await snap();
      if ((i === 3 && name === 'nail') || (i === 4 && ['copper', 'iron', 'barium'].includes(name)))
        await inspect();
    }
    results.push({ name, snapshots });
    writeFileSync(
      out + '/results.json',
      JSON.stringify({ renderer, results, errors, interruptions }, null, 2),
    );
  }
  verifyCycles({ results, errors });
} finally {
  console.log(errors);
  await browser.close();
  await server?.close();
}

function verifyCycles({ results, errors }) {
  assert.deepEqual(errors, []);
  assert.equal(results.length, process.env.CASE?.split(',').length ?? 8);
  for (const { name, snapshots: s } of results) {
    const end = s.at(-1);
    for (const p of s) {
      assert(!p.overflow, p.path);
      const amounts = new Map();
      for (const { key, mass, bed } of p.effects) {
        assert(bed >= 0 && bed <= mass + 1e-9, p.path);
        amounts.set(key, mass);
      }
      for (const [product, , mass] of p.metals) amounts.set(product, (amounts.get(product) ?? 0) + mass);
      for (const [key, mass] of amounts) {
        const ledger = p.contents
          .filter(([f, phase]) => f === key && phase === 's')
          .reduce((sum, c) => sum + c[3], 0);
        assert(Math.abs(ledger - mass) < 1e-7, p.path + ' ' + key + ' mass discrepancy ' + (ledger - mass));
      }
    }
    if (['copper', 'iron', 'barium'].includes(name)) {
      assert(s[3].preview === 3600 && s[3].bed > s[2].bed + 0.01, name + ' settling');
      assert(s[4].stirring && s[4].bed < s[3].bed * 0.8, name + ' agitation');
      assert(!end.stirring && end.bed > s[4].bed, name + ' re-settling');
      assert.match(s[3].label, /Lơ lửng|Suspended/);
    }
    if (name === 'light') {
      const [, a, b, c, d] = s.map((p) => p.effects[0]);
      assert.equal(a.color, b.color);
      assert.equal(a.exposure, b.exposure);
      assert.notEqual(c.color, b.color);
      assert(c.exposure > b.exposure + 20);
      assert.equal(c.color, d.color);
      assert.equal(c.exposure, d.exposure);
    }
    if (name === 'silver' || name === 'aluminum') {
      assert(s[2].effects[0].mass > 0.1);
      if (name === 'silver') assert(s[3].effects[0].mass > 0 && s[3].effects[0].mass < s[2].effects[0].mass);
      assert.equal(end.effects.length, 0);
      assert.equal(end.bed, 0);
    }
    if (name === 'nail' || name === 'wire') {
      assert(s[2].metals[0][2] > s[1].metals[0][2]);
      assert.equal(end.p, 1);
      if (name === 'nail') {
        assert.equal(end.metals.length, 0);
        assert(Math.abs(end.bed - 0.56895) < 1e-4);
      } else assert(Math.abs(end.metals[0][2] - 0.323604) < 1e-4);
    }
    console.log(name, 'OK');
  }
}
