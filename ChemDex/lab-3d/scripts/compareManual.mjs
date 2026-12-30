import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';
import fs from 'node:fs';
import { createServer } from 'vite';
const dir = process.env.AUDIT_DIR || '../outputs/visual343/manual';
fs.mkdirSync(dir, { recursive: true });
// Generate doses with BENCH_AUDIT=1 vitest run tests/manual_auto_catalog.test.ts.
const cases = JSON.parse(fs.readFileSync('../.cache/manual-results.json', 'utf8'));
const server = await createServer({
  server: { port: 6810, strictPort: true, host: '127.0.0.1', hmr: false, watch: null },
});
await server.listen();
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--use-angle=d3d11',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
});
async function init() {
  const page = await browser.newPage({
    viewport: process.env.MOBILE ? { width: 390, height: 844 } : { width: 560, height: 475 },
    hasTouch: !!process.env.MOBILE,
    isMobile: !!process.env.MOBILE,
  });
  await prepareLabAuditSession(page);
  page.on('pageerror', (e) => console.error('ERROR', e.message.slice(0, 250)));
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 180));
  });
  await page.addInitScript(() => {
    performance.setResourceTimingBufferSize(10000);
    localStorage.setItem('chemlab_vfx_quality_preference', 'medium');
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, o) {
      return get.call(this, type, type === 'webgl2' ? { ...o, preserveDrawingBuffer: true } : o);
    };
  });
  await page.route('**/api/experiment/mix/**', (r) => r.fulfill({ json: {} }));
  await page.goto('http://127.0.0.1:6810/', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('#manual-lab canvas').first().waitFor({ timeout: 120000 });
  await page.evaluate(async () => {
    const url = performance
      .getEntriesByType('resource')
      .map((x) => x.name)
      .findLast((n) => n.includes('/src/store/useAppStore.ts'));
    const { useAppStore: s } = await import(url);
    const g = s.getState;
    const tick = g().tickSimulation;
    s.setState({
      tickSimulation: (t, frame) => {
        if (!frame) tick(t);
      },
    });
    const frames = async (n) => {
      for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
    };
    const id = 'beaker_1',
      v = () => g().vessels[id];
    const focus = () => {
      g().focusVessel(id, true);
      s.setState({ leftSidebarOpen: false, rightSidebarOpen: false, moveMode: false });
    };
    focus();
    await frames(25);
    window.runCase = async (r) => {
      const key = r.key;
      const doses = {
        alcl3_naoh_excess: [2, 8],
        cuso4_hydration: [0.5, 1.5],
        so2_kmno4: [2, 5, 15],
        kmno4_oxalic: [3, 5, 5],
        k2cr2o7_feso4: [1, 5, 5],
        feso4_kmno4_h2so4: [5, 3, 5],
        fe_cuso4: [0.18, 5],
        zn_cuso4: [0.2, 5],
        mg_cuso4: [0.08, 5],
        fe_cucl2: [0.18, 5],
        zn_cucl2: [0.2, 5],
        cuso4_ki: [2, 6],
        cuso4_nh3: [2, 12],
        cu_hno3_conc: [0.12, 10],
        chemical_garden_cuso4: [45, 0.16],
        chemical_garden_cocl2: [45, 0.16],
        carbon_snake_sucrose: [0.35, 5],
        nh42cr2o7_volcano: [0.28],
        luminol_chemiluminescence: [25, 5],
        glucose_tollens_mirror: [5, 5, 5, 25],
        ch3cho_tollens_mirror: [5, 5, 5, 25],
        hcho_tollens_mirror: [5, 5, 5, 25],
        h2s_cuso4: [2, 30],
        h2s_pbno32: [5, 25],
        h2s_agno3: [5, 15],
        zn_hcl: [0.05, 25],
        mg_hcl: [0.05, 25],
        al_hcl: [0.05, 25],
        fe_hcl: [0.05, 25],
        caco3_hcl: [0.08, 25],
        i2_sublimation: [0.18],
        cuoh2_decomp: [0.15],
        h2o2_mno2: [20, 0.05],
      }[key];
      g().resetWorkbench();
      g().setSimulationPaused(false);
      focus();
      await frames(4);
      const k = () => g().activeKinetics[id],
        data = [];
      const capture = async (n) => {
        s.setState({ rightSidebarOpen: false, leftSidebarOpen: false });
        await frames(n);
        const canvas = document.querySelector('#manual-lab canvas');
        const sample = v();
        data.push({
          id: k()?.reactionId ?? sample.lastReactionId,
          progress: k()?.progress,
          volume: sample.volume_ml,
          temperature: sample.temperature_c,
          color: sample.liquidColor,
          solid: sample.precipitateColor,
          mass: sample.precipitateAmount_g,
          pulse: k()?.contactGas_mol,
          flux: sample.gasFlux?.generated_mol_s,
          gas: sample.hasGas,
          foam: sample.foam_ml,
          contents: sample.contents.map((x) => [x.formula, x.phase, x.moles]),
          image: canvas.toDataURL('image/jpeg', 0.92).split(',')[1],
        });
      };
      if (key.startsWith('flame_')) {
        const b = g().burnerIds[0] ?? g().addBurner();
        if (!g().burners[b].isOn) g().toggleBurner(b);
        const pos = g().burners[b].position;
        s.setState({ cameraFocusPosition: [pos[0], pos[1] + 1.6, pos[2]], detailFocusId: null });
        await capture(35);
        g().applyChemicalToBurner(b, r.stocks[0], { source: 'drop' });
        tick(0.15);
        await capture(9);
        tick(0.2);
        await capture(7);
        return data;
      }
      const step = (n) => {
        for (let i = 0; i < n; i++) {
          tick(0.2);
          if (i > 2 && !k()) break;
        }
      };
      for (const [i, f] of r.stocks.entries()) {
        if (i === r.stocks.length - 1 && !r.activated && !r.temp && !r.gasPort) await frames(4);
        const { findChemical } = await import('/src/data/chemicals.ts');
        const d = findChemical(f);
        if (r.gasPort && d.type === 'gas') {
          if (!v().isSealed) g().sealVessel(id);
          const err = g().operateBench(id, { kind: 'gas', formula: f, volume_ml: key === 'fe_cl2_burn' ? 30 : 5 });
          if (err) throw Error(err);
        } else
          await g().mixSubstances(
            id,
            f,
            doses?.[i] ??
              (d.type === 'solid'
                ? f === 'Cu(OH)2'
                  ? 0.025
                  : 0.05
                : d.type === 'gas'
                  ? 10
                  : key === 'golden_rain'
                    ? f === 'H2O'
                      ? 60
                      : 2
                    : key === 'al2so43_naoh' && f === 'NaOH'
                      ? 2
                      : 5),
            undefined,
            { revealInspector: false },
          );
        if (g().mixError) throw Error(g().mixError);
        if (i < r.stocks.length - 1) step(75);
      }
      if (r.activated || r.temp || key === 'golden_rain') step(75);
      if (key === 'glucose_fermentation') g().setVesselState(id, { temperature_c: 33 });
      if (r.activated) {
        const err = g().operateBench(id, {
          kind: 'activate',
          id: key,
          temperature_c: r.temp,
          pressure_bar: key === 'ethene_water' ? 65 : undefined,
        });
        if (err) throw Error(err);
      } else if (r.temp) g().setVesselState(id, { temperature_c: r.temp + 8 });
      if (key === 'golden_rain') {
        s.setState({ timeScale: 5 });
        await capture(18);
        g().setVesselState(id, { temperature_c: 95 });
        for (let i = 0; i < 35; i++) tick(0.2);
        await capture(40);
        g().setVesselState(id, { temperature_c: 22 });
        for (let i = 0; i < 80; i++) tick(0.2);
        await capture(12);
        s.setState({ timeScale: 1 });
      } else {
        tick(key === 'h2_o2_pop_test' ? 0.035 : 0.12);
        await capture(8);
        for (
          let i = 0;
          i < 55 && (i < 2 || (k() && k().progress < (key === 'luminol_chemiluminescence' ? 0.12 : 0.37)));
          i++
        ) {
          tick(0.15);
          if (v().hasGas || key === 'fe_cl2_burn') await frames(2);
        }
        await capture(11);
        step(key === 'al_cuso4' ? 1200 : 280);
        s.setState({ timeScale: 8 });
        await capture(60);
        s.setState({ timeScale: 1 });
      }
      return data;
    };
  });
  return page;
}
try {
  const only = process.argv.slice(2);
  const queue = cases.filter((r) =>
    only.length ? only.includes(r.key) : process.env.ALL || !fs.existsSync(dir + '/' + r.key + '.json'),
  );
  let page = queue.length ? await init() : null,
    n = 0;
  while (queue.length) {
    if (++n > 90) {
      await page.close();
      page = await init();
      n = 1;
    }
    const r = queue.shift(),
      start = Date.now();
    try {
      const data = await page.evaluate(
        (r) =>
          Promise.race([
            window.runCase(r),
            new Promise((_, reject) => setTimeout(() => reject(Error('timeout')), 150000)),
          ]),
        r,
      );
      for (const [i, f] of data.entries()) {
        fs.writeFileSync(dir + '/' + r.key + '-' + i + '.jpg', Buffer.from(f.image, 'base64'));
        delete f.image;
      }
      fs.writeFileSync(dir + '/' + r.key + '.json', JSON.stringify(data));
      console.log(r.key, Date.now() - start, data.at(-1).id, queue.length);
    } catch (e) {
      console.error(r.key, e.message.slice(0, 220));
    }
  }
} finally {
  await browser.close();
  await server.close();
}
