import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
const dir = process.env.AUDIT_DIR || '../outputs/drag343';
fs.mkdirSync(dir, { recursive: true });
// Generate doses with BENCH_AUDIT=1 vitest run tests/manual_auto_catalog.test.ts.
const collect = process.argv.includes('--collect');
const cases = collect
  ? [
      { key: 'cu_hno3_conc', stocks: ['Cu', 'HNO3 (conc)'], seen: ['cu_hno3_conc'], gas: 'NO2' },
      { key: 'cu_hno3_dil', stocks: ['Cu', 'HNO3 (dil)'], seen: ['cu_hno3_dilute'], gas: 'NO' },
      { key: 'caco3_hcl', stocks: ['CaCO3', 'HCl (dil)'], seen: ['caco3_hcl_gas'], gas: 'CO2' },
      { key: 'zn_hcl', stocks: ['Zn', 'HCl (dil)'], seen: ['zn_hcl'], gas: 'H2' },
    ]
  : process.argv.includes('--feedback')
    ? [
        ['permanganate_aq_chloride', ['KMnO4', 'HCl (conc)'], 'kmno4_hcl'],
        ['permanganate_s_chloride', ['KMnO4 (solid)', 'HCl (conc)'], 'kmno4_hcl'],
        ['permanganate_aq_iron', ['KMnO4', 'FeSO4', 'H2SO4 (dil)'], 'feso4_kmno4_h2so4'],
        ['permanganate_s_iron', ['KMnO4 (solid)', 'FeSO4', 'H2SO4 (dil)'], 'feso4_kmno4_h2so4'],
        ['glass_hf', ['HF']],
        ['cl2_fecl2', ['Cl2', 'FeCl2'], 'cl2_fecl2'],
        ['cl2_na2so3', ['Cl2', 'Na2SO3'], 'cl2_na2so3'],
        ['cl2_koh', ['Cl2', 'KOH'], 'cl2_koh'],
        ['br2_naoh', ['Br2', 'NaOH'], 'br2_naoh'],
        ['br2_koh', ['Br2', 'KOH'], 'br2_koh'],
      ].map(([key, stocks, id]) => ({ key, stocks, seen: id ? [id] : [] }))
    : JSON.parse(fs.readFileSync('../.cache/manual-results.json', 'utf8'));
if (process.argv.includes('--verify')) {
  for (const r of cases) validateDrops(r, JSON.parse(fs.readFileSync(dir + '/' + r.key + '.json', 'utf8')));
  console.log(cases.length, 'verified');
  process.exit(0);
}
const port = Number(process.env.LAB_DRAG_PORT ?? 6832);
const server = await createServer({
  server: { port, strictPort: true, host: '127.0.0.1', hmr: false, watch: null },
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
    viewport: process.env.MOBILE ? { width: 390, height: 844 } : { width: 1120, height: 690 },
    deviceScaleFactor: 0.7,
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
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.locator('#manual-lab canvas').first().waitFor({ timeout: 120000 });
  await page.evaluate(async () => {
    const url = performance
      .getEntriesByType('resource')
      .map((x) => x.name)
      .findLast((n) => n.includes('/src/store/useAppStore.ts'));
    const { useAppStore: s } = await import(url);
    const g = s.getState;
    const loaded = (re) =>
      performance
        .getEntriesByType('resource')
        .map((r) => r.name)
        .findLast((n) => re.test(n));
    const { _roots } = await import(loaded(/\/@react-three_fiber\.js/));
    const root = () =>
      [..._roots.values()]
        .map((x) => x.store.getState())
        .find((x) => x.gl.domElement === document.querySelector('#manual-lab canvas'));
    const id = 'beaker_1';
    const v = () => g().vessels[id];
    const frame = () => new Promise(requestAnimationFrame);
    const seen = new Set();
    const { findChemical } = await import('/src/data/chemicals.ts');
    const burner = () => g().burners.burner_1;
    const drops = [];
    window.addEventListener(
      'drop',
      (e) => drops.push([e.dataTransfer.getData('chemical'), e.isTrusted, e.target.tagName]),
      true,
    );
    s.subscribe((state) => {
      const rid = state.activeKinetics[id]?.reactionId || state.vessels[id]?.lastReactionId;
      if (rid) seen.add(rid);
      if (burner()?.flameEmission) seen.add(burner().flameEmission.element);
    });
    window.audit = {
      g,
      v,
      seen,
      drops,
      frame,
      findChemical,
      burner,
      async reset(r) {
        g().resetWorkbench();
        g().setSimulationPaused(false);
        g().focusVessel(id, true);
        s.setState({
          leftSidebarOpen: true,
          rightSidebarOpen: true,
          moveMode: false,
          selectedVesselId: id,
          timeScale: 4,
        });
        if (r.key.startsWith('flame_')) {
          const [x, y, z] = burner().position;
          s.setState({ cameraFocusPosition: [x, y + 1.6, z], detailFocusId: null, timeScale: 1 });
          for (let i = 0; i < 30; i++) await frame();
        }
        seen.clear();
        drops.length = 0;
        for (let i = 0; i < 6 || !root(); i++) await frame();
      },
      point(flame = false) {
        const { camera, gl } = root();
        const p = camera.position.clone().set(...(flame ? burner() : v()).position);
        p.y += 0.55;
        p.project(camera);
        const box = gl.domElement.getBoundingClientRect();
        return [box.left + ((1 + p.x) * box.width) / 2, box.top + ((1 - p.y) * box.height) / 2];
      },
      snapshot() {
        const a = v();
        return {
          drops,
          seen: [...seen],
          color: a.liquidColor,
          gas: a.hasGas,
          chlorine_g: a.escapedGas_g?.Cl2,
          foam: a.foam_ml,
          emission: burner()?.flameEmission?.element,
          etched_g: a.glassEtch?.silica_g,
          solid: a.precipitateColor,
          temp: a.temperature_c,
          contents: a.contents.map((c) => [c.formula, c.phase, c.moles]),
          error: g().mixError,
          active: g().activeKinetics[id]?.progress,
        };
      },
    };
  });
  return page;
}
const page = await init();
page.setDefaultTimeout(15000);
const inspect = () => page.evaluate(() => audit.snapshot());
const shot = async (name) => {
  const img = await page.evaluate(async () => {
    await audit.frame();
    return document.querySelector('#manual-lab canvas').toDataURL('image/jpeg', 0.9).split(',')[1];
  });
  fs.writeFileSync(dir + '/' + name + '.jpg', Buffer.from(img, 'base64'));
};
async function run(r) {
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

  await page.evaluate((r) => audit.reset(r), r);
  if (collect) {
    await page.getByLabel('Tốc độ mô phỏng').selectOption('0.5');
    await page.getByTestId('toolbar-gas-tube-btn').click();
    await page.getByTestId('gas-source-vessel-select').selectOption('beaker_1');
    await page.getByTestId('gas-target-vessel-select').selectOption('flask_1');
    await page.screenshot({ path: dir + '/' + key + '-setup.jpg' });
    await page.getByTestId('gas-tube-connect-btn').click();
    await page.waitForFunction(() => audit.g().gasTubeIds.length === 1);
  }
  for (const [i, f] of r.stocks.entries()) {
    const flame = key.startsWith('flame_');
    const gas = r.gasPort && (await page.evaluate((f) => audit.findChemical(f).type === 'gas', f));
    if (gas && !(await page.evaluate(() => audit.v().isSealed))) {
      const summary = page.locator('summary').filter({ hasText: /Buồng khí ảo|Virtual gas chamber/ });
      if (!(await summary.evaluate((el) => el.parentElement.open))) await summary.click();
      await page.getByRole('button', { name: /Đóng buồng ảo|Close chamber/ }).click();
    }
    if (flame) {
      const [x, y] = await page.evaluate(() => audit.point(true));
      await page.mouse.click(x, y);
      await page.waitForFunction(() => audit.burner().isOn);
    }
    const source = page.locator('[data-tour="chemical-' + f + '"]').first();
    await source.scrollIntoViewIfNeeded();
    await source.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const b = await source.boundingBox();
    const [x, y] = await page.evaluate((flag) => audit.point(flag), flame);
    await page.mouse.move(b.x + 34, b.y + b.height / 2);
    await page.mouse.down();
    try {
      await page.mouse.move(b.x + 53, b.y + b.height / 2);
      await page.mouse.move(x - 3, y);
      await page.mouse.move(x, y);
    } finally {
      await page.mouse.up();
    }
    if (flame) {
      await page.waitForFunction(() => audit.burner().flameEmission);
      break;
    }
    await page.waitForFunction(
      (f) =>
        audit.g().pendingDispense?.chemical === f && audit.g().pendingDispense.targetVesselId === 'beaker_1',
      f,
      { timeout: 6000 },
    );
    const slider = page.locator('[data-tour=dose-dialog] input[type=range]');
    if (await slider.count()) {
      const { max, min, step } = await slider.evaluate((a) => ({ max: +a.max, min: +a.min, step: +a.step }));
      const amount =
        key === 'al2so43_naoh' && f === 'NaOH'
          ? 2
          : gas
            ? key === 'fe_cl2_burn'
              ? 30
              : 5
            : (doses?.[i] ??
              (max <= 10 ? 0.1 : max === 250 ? 10 : key === 'golden_rain' ? (f === 'H2O' ? 60 : 2) : 5));
      const val = Math.min(max, Math.max(min, Math.round(amount / step) * step));
      if (+(await slider.inputValue()) !== val) await slider.fill(String(+val.toFixed(2)));
    }
    await page.locator('[data-tour=dose-confirm]').click();
    await page.waitForFunction(
      () => !audit.g().pendingDispense && !audit.g().pouringChemical && !audit.g().isMixing,
      undefined,
      { timeout: 15000 },
    );
    if ((await inspect()).error) throw Error((await inspect()).error);
  }
  if (key.endsWith('tollens_mirror')) {
    await page.getByRole('button', { name: /Gia nhiệt ảo|Simulate heating/ }).click();
  } else if (r.activated || r.temp || key === 'golden_rain') {
    await page.getByRole('button', { name: /^(Thông tin bình|Vessel)$/i }).click();
  }
  if (key.endsWith('tollens_mirror')) {
    await page.waitForFunction((key) => audit.seen.has(key), key);
  } else if (r.activated || r.temp > 100) {
    const form = page.locator('form[data-program="' + key + '"]');
    await form.locator('button').click();
  } else if (key === 'golden_rain') {
    await shot(key + '-mix');
    const heat = page.getByTestId('sample-warm');
    await heat.click();
    await page.getByRole('button', { name: /^(Thông tin bình|Vessel)$/i }).click();
    await heat.click();
    await page.waitForFunction(
      () => !audit.v().contents.some((c) => c.formula === 'PbI2' && c.phase === 's' && c.moles > 1e-8),
    );
    await shot(key + '-hot');
    await page.getByRole('button', { name: /^(Thông tin bình|Vessel)$/i }).click();
    await page.getByTestId('sample-cool').click();
    await page.waitForFunction(() =>
      audit.v().contents.some((c) => c.formula === 'PbI2' && c.phase === 's' && c.moles > 1e-8),
    );
  } else if (r.temp) {
    for (let n = 0; n < 3 && (await inspect()).temp < r.temp + 1; n++)
      await page.getByTestId('sample-warm').click();
  }
  await shot(key + '-0');
  if (collect) {
    const receipt = () =>
      page.evaluate(() => {
        const s = audit.g(),
          tube = s.gasTubes[s.gasTubeIds[0]],
          target = s.vessels.flask_1;
        return {
          scale: s.timeScale,
          gas: tube.activeGasFormula,
          ml: tube.delivered_ml,
          mol: tube.delivered_mol,
          held: target.mass_g,
          exhaust: audit.v().escapedGas_g?.[tube.activeGasFormula],
          sealed: target.isSealed,
          rows: target.contents.map((c) => [c.formula, c.phase, c.moles]),
        };
      });
    await page.waitForFunction(() => audit.g().vessels.flask_1.mass_g > 0, null, { timeout: 12000 });
    const mid = await receipt();
    await page.waitForFunction(() => !audit.g().activeKinetics.beaker_1, null, { timeout: 60000 });
    const final = await receipt();
    await page.getByTestId('toolbar-gas-tube-btn').click();
    await page.getByTestId('gas-view-receiver').click();
    await page.getByTestId('collected-sample').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: dir + '/' + key + '-receiver.jpg', quality: 93 });
    return { ...(await inspect()), mid, final };
  }
  await page.evaluate(async (key) => {
    const slow = /tollens|_garden|_snake|volcano|fermentation|al_cuso4/.test(key);
    for (let i = 0; i < (slow ? 140 : 45); i++) {
      await audit.frame();
      if (i >= 8 && !audit.g().activeKinetics.beaker_1 && (!slow || i > 32)) break;
    }
  }, key);
  if (process.argv.includes('--feedback')) {
    await page.waitForFunction(() => !audit.g().activeKinetics.beaker_1, null, { timeout: 25000 });
  }
  await shot(key + '-1');
  return inspect();
}
function validateDrops(r, data) {
  assert.deepEqual(
    data.drops,
    r.stocks.map((f) => [f, true, 'CANVAS']),
    r.key,
  );
  assert(!data.error, data.error);
  if (collect) {
    const { mid, final } = data;
    assert(mid.scale === 0.5 && final.scale === 0.5 && final.sealed && final.gas === r.gas);
    assert(final.held > 0 && Math.abs(final.held - final.exhaust) < 1e-7, JSON.stringify(final));
    assert(final.rows.some(([f, phase, n]) => f === r.gas && phase === 'g' && n > 0));
    if (r.gas === 'NO2') assert(mid.ml > 0 && mid.ml < final.ml, JSON.stringify({ mid, final }));
  }
  if (process.argv.includes('--feedback')) {
    const has = (f) =>
      data.contents.some(([formula, phase, n]) => formula === f && phase === 'aq' && n > 1e-9);
    assert.equal(data.active, undefined, r.key);
    if (r.key.endsWith('_iron')) {
      assert(has('Fe2(SO4)3') && has('MnSO4') && has('KMnO4'), r.key);
    } else if (r.key.endsWith('_chloride')) {
      assert(has('MnCl2') && data.chlorine_g > 0, r.key);
    } else {
      const product = {
        cl2_fecl2: 'FeCl3',
        cl2_na2so3: 'Na2SO4',
        cl2_koh: 'KClO',
        br2_naoh: 'NaBrO',
        br2_koh: 'KBrO',
        glass_hf: 'H2SiF6',
      };
      assert(has(product[r.key]), r.key);
    }
  }
  // Pouring in pulses can precipitate the hydroxide before the excess base dissolves it.
  if (r.key === 'glass_hf') {
    assert(data.etched_g > 0 && data.contents.some(([f, , n]) => f === 'H2SiF6' && n > 0));
  } else if (r.key === 'al2so43_naoh_excess') {
    assert(
      data.contents.some(([f, , n]) => f === 'Na[Al(OH)4]' && n > 1e-9),
      r.key,
    );
    assert(!data.contents.some(([f, , n]) => f === 'Al(OH)3' && n > 1e-8), r.key);
  } else if (r.seen.length) {
    assert(data.seen.includes(r.seen.at(-1)), r.key + ' missing ' + r.seen.at(-1));
  } else {
    const indicator = {
      phenolphthalein_naoh: '#ec4899',
      methyl_orange_hcl: '#ef4444',
      bromothymol_blue_base: '#1d4ed8',
    };
    assert(indicator[r.key]);
    assert.equal(data.color, indicator[r.key], r.key);
  }
}
const args = process.argv.slice(2).filter((arg) => arg !== '--feedback' && arg !== '--collect');
try {
  for (const r of cases) {
    const special =
      r.activated || r.gasPort || r.temp > 100 || r.key.startsWith('flame_') || r.key === 'golden_rain';
    if (
      args.includes('special')
        ? !special && !args.includes(r.key)
        : args.length && !args.includes(r.key) && !args.includes('normal')
    )
      continue;
    if (args.includes('normal') && (special || fs.existsSync(dir + '/' + r.key + '.json'))) continue;
    const start = Date.now();
    try {
      const data = await run(r);
      validateDrops(r, data);
      fs.writeFileSync(dir + '/' + r.key + '.json', JSON.stringify(data));
      console.log(r.key, Date.now() - start, data.drops.length, data.seen.join(','), data.temp);
    } catch (e) {
      process.exitCode = 1;
      console.log('FAIL', r.key, e.message.slice(0, 180), JSON.stringify(await inspect()).slice(0, 350));
      await page.screenshot({ path: dir + '/' + r.key + '-fail.jpg' });
      if (process.env.BAIL) break;
      await page.keyboard.press('Escape');
    }
  }
} finally {
  await browser.close();
  await server.close();
}
