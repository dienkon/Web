import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await prepareLabAuditSession(page);
  await page.routeWebSocket('**', route => route.close());
  await page.addInitScript(() => {
    localStorage.setItem('chemlab_vfx_quality_preference', 'low');
    performance.setResourceTimingBufferSize(6000);
  });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  const installAudit = async () => {
    const resource = part => performance.getEntriesByType('resource').map(e => e.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { _roots }, { createWallDrainageParcels }, { surfaceDropFrame }, { vesselWorldDimensions }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/src/engine/wallDrainage.ts')), import(resource('/src/engine/surfaceDropTransport.ts')),
      import(resource('/src/science/vesselScale.ts')),
    ]);
    const id = 'surface-drop-audit';
    window.surfaceDropAudit = { app, setup(lid, capTemperature = 25, empty = false, dropMass) {
      const v = { id, name: 'Surface drop', type: 'beaker', capacity_ml: 100, position: [0, .7, 0], rotationY: 0,
        isLocked: true, isSealed: lid, mass_g: empty ? 0 : 30, volume_ml: empty ? 0 : 30, volume: empty ? 0 : .3, temperature_c: 25, ph: 7,
        contents: empty ? [] : [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
        hasGas: false, hasPrecipitate: false, isBoiling: false,
        environment: { temperature_c: 25, relativeHumidity: 1, airSpeed_m_s: 0, pressure_atm: 1 },
        effectsEnvironment: { temperature_c: 25, relativeHumidity: 1, airSpeed_m_s: 0 } };
      const mass = dropMass ?? (lid ? .001 : .1), dimensions = vesselWorldDimensions(v);
      const parcel = createWallDrainageParcels([{ sourceId: 'source', sourceName: 'Water drop',
        position: lid ? [0, 4, 0] : [dimensions.rimRadius + .3, v.position[1] + dimensions.topY - .1, 0],
        velocity: lid ? [0, 0, 0] : [-4, 0, 0], outward: lid ? [0, 1, 0] : [1, 0, 0],
        sample: { mass_g: mass, volume_ml: mass, temperature_c: capTemperature, color: '#f8fafc', substances: ['H2O'],
          contents: [{ formula: 'H2O', phase: 'l', mass_g: mass, moles: mass / 18.015 }] } }], { [id]: v }, .01)[0];
      app.setState({ vessels: { [id]: v }, vesselIds: [id], selectedVesselId: id, burners: {}, burnerIds: [],
        inFlightPours: [parcel], spills: {}, wasteMass_g: 0, wasteContents: [], activeKinetics: {}, pendingReactions: {},
        dissolvingSubstances: {}, surfaceWaterExchange: { collected_g: 0, released_g: 0, receivedEnergy_J: 0, releasedEnergy_J: 0 },
        isSimulationPaused: true, timeScale: .05, activeTool: 'none' });
    }, read() {
      const state = app.getState(), v = state.vessels[id], parcel = state.inFlightPours[0];
      const frame = parcel?.stage === 'surface' ? surfaceDropFrame(parcel, v) : null;
      const mesh = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene.getObjectByName('finite_surface_drops');
      const geometry = mesh?.geometry, count = geometry?.drawRange.count ?? 0;
      let volume = 0;
      if (frame && count > 0) {
        const p = geometry.attributes.position, index = geometry.index;
        for (let i = 0; i < count; i += 3) {
          const [a, b, c] = [0, 1, 2].map(k => { const j = index.getX(i + k); return [p.getX(j) - frame.position[0], p.getY(j) - frame.position[1], p.getZ(j) - frame.position[2]]; });
          volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
        }
      }
      const spillMass = Object.values(state.spills).reduce((sum, s) => sum + s.mass_g, 0);
      return { stage: parcel?.stage, kind: parcel?.surfaceDrop?.kind, capMass_g: parcel?.sample.mass_g ?? 0,
        capTemperature_c: parcel?.sample.temperature_c, volume_ml: Math.abs(volume) * 3.5 ** 3,
        thermalStatus: parcel?.surfaceDrop?.thermalStatus, bulkTemperature_c: v?.temperature_c,
        frame, count, version: geometry?.attributes.position?.version, elapsed_s: parcel?.elapsed_s,
        load_g: v?.outerWallCoatingMass_g ?? 0, bulkMass_g: v?.mass_g, spillMass_g: spillMass,
        exchange: state.surfaceWaterExchange,
        total_g: (v?.mass_g ?? 0) + (v?.wallCondensation?.inner_g ?? 0) + (v?.wallCondensation?.outer_g ?? 0)
          + state.inFlightPours.reduce((sum, p) => sum + p.sample.mass_g, 0) + spillMass,
        spills: Object.values(state.spills).map(s => ({ mass_g: s.mass_g, temperature_c: s.temperature_c, position: s.position })) };
    } };
  };
  await page.evaluate(installAudit);
  await page.evaluate(() => window.surfaceDropAudit.setup(false));
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: false }));
  await page.waitForFunction(() => { const r = window.surfaceDropAudit.read(); return r.stage === 'surface' && r.count > 0; });
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
  const outer = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.equal(outer.kind, 'outer'); assert.ok(Math.abs(outer.volume_ml - .1) < 1e-6);
  assert.equal(outer.spillMass_g, 0); assert.equal(outer.capTemperature_c, 25);
  assert.ok(Math.abs(outer.load_g - .1) < 1e-12 && Math.abs(outer.total_g - 30.1) < 1e-10);
  await page.evaluate(async () => { for (let i = 0; i < 5; i++) await new Promise(resolve => requestAnimationFrame(resolve)); });
  assert.deepEqual(await page.evaluate(() => window.surfaceDropAudit.read()), outer);
  await page.evaluate(async () => {
    const app = window.surfaceDropAudit.app;
    app.setState(state => ({ vessels: { 'surface-drop-audit': { ...state.vessels['surface-drop-audit'], position: [2, .7, 1] } },
      inFlightPours: JSON.parse(JSON.stringify(state.inFlightPours)) }));
    for (let i = 0; i < 5; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  });
  const moved = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.ok(Math.abs(moved.frame.position[0] - outer.frame.position[0] - 2) < 1e-12);
  assert.ok(Math.abs(moved.frame.position[2] - outer.frame.position[2] - 1) < 1e-12);
  assert.ok(Math.abs(moved.volume_ml - .1) < 1e-6); assert.equal(moved.elapsed_s, outer.elapsed_s);
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: false, timeScale: 1 }));
  await page.waitForFunction(() => window.surfaceDropAudit.read().spillMass_g > .099999);
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
  const landed = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.ok(Math.abs(landed.total_g - 30.1) < 1e-10); assert.equal(landed.capMass_g, 0); assert.equal(landed.load_g, 0);
  assert.equal(landed.spills[0].temperature_c, 25); assert.ok(landed.spills[0].position[0] > 2);
  await page.evaluate(() => { window.surfaceDropAudit.setup(true); window.surfaceDropAudit.app.setState({ isSimulationPaused: false }); });
  await page.waitForFunction(() => { const r = window.surfaceDropAudit.read(); return r.stage === 'surface' && r.kind === 'plane' && r.count > 0; });
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
  const lid = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.ok(Math.abs(lid.volume_ml - .001) < 1e-7); assert.equal(lid.spillMass_g, 0);
  // Exercise the actual pagehide checkpoint and a new store/renderer instance.
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  await page.evaluate(installAudit);
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
  await page.waitForFunction(() => window.surfaceDropAudit.read().count > 0);
  const reloaded = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.equal(reloaded.stage, 'surface'); assert.equal(reloaded.kind, 'plane');
  assert.deepEqual(reloaded.frame, lid.frame);
  assert.ok(Math.abs(reloaded.volume_ml - .001) < 1e-7);
  assert.ok(Math.abs(reloaded.load_g - .001) < 1e-12 && Math.abs(reloaded.total_g - 30.001) < 1e-9);
  await page.evaluate(() => window.surfaceDropAudit.app.setState(state => ({ vessels: { 'surface-drop-audit': { ...state.vessels['surface-drop-audit'], isSealed: false } },
    isSimulationPaused: false, timeScale: 1 })));
  await page.waitForFunction(() => window.surfaceDropAudit.read().bulkMass_g > 30.000999);
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
  const opened = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.equal(opened.spillMass_g, 0); assert.equal(opened.capMass_g, 0);
  assert.ok(Math.abs(opened.total_g - 30.001) < 1e-9); assert.deepEqual(errors, []);
  const exchangeCases = [];
  for (const temperature of [40, 5]) {
    await page.evaluate(temperature => {
      window.surfaceDropAudit.setup(true, temperature, true);
      window.surfaceDropAudit.app.setState({ isSimulationPaused: false, timeScale: 1 });
    }, temperature);
    await page.waitForFunction(() => window.surfaceDropAudit.read().stage === 'surface');
    await page.waitForFunction(() => {
      const r = window.surfaceDropAudit.read();
      return r.exchange && r.exchange.collected_g + r.exchange.released_g > 1e-7;
    });
    await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
    const r = await page.evaluate(() => window.surfaceDropAudit.read()), e = r.exchange;
    assert.ok(temperature === 40 ? e.released_g > 0 && r.capTemperature_c < temperature : e.collected_g > 0 && r.capTemperature_c > temperature);
    assert.ok(Math.abs(r.volume_ml - r.capMass_g) < 1e-7);
    assert.ok(Math.abs(r.load_g - r.capMass_g) < 1e-12);
    assert.ok(Math.abs(r.total_g + e.released_g - e.collected_g - .001) < 1e-10);
    assert.ok(Math.abs(r.capMass_g * 4.184 * r.capTemperature_c + e.releasedEnergy_J - e.receivedEnergy_J
      - (e.heatFromSupport_J ?? 0) - (e.heatFromAir_J ?? 0) - .001 * 4.184 * temperature) < 1e-8);
    assert.ok(temperature === 40 ? e.heatFromSupport_J < 0 : e.heatFromSupport_J > 0);
    exchangeCases.push(r);
  }
  await page.evaluate(() => {
    const { app, setup } = window.surfaceDropAudit;
    setup(true, 90, true, 1e-6);
    app.setState(s => ({ vessels: { 'surface-drop-audit': { ...s.vessels['surface-drop-audit'], temperature_c: 200,
      effectHeatInput_W: .18 * (200 - 25) } }, isSimulationPaused: false, timeScale: 8 }));
  });
  await page.waitForFunction(() => {
    const r = window.surfaceDropAudit.read();
    return r.thermalStatus === 'finite-boiling' && r.count > 0;
  }, { timeout: 60000 });
  await page.waitForFunction(() => {
    const r = window.surfaceDropAudit.read();
    return !r.stage && r.count === 0 && r.exchange.released_g > .999e-6;
  }, { timeout: 60000 });
  await page.evaluate(() => window.surfaceDropAudit.app.setState({ isSimulationPaused: true }));
  const dryout = await page.evaluate(() => window.surfaceDropAudit.read());
  assert.equal(dryout.load_g, 0); assert.equal(dryout.spillMass_g, 0);
  assert.ok(Math.abs(dryout.exchange.released_g - 1e-6) < 1e-12);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ outer, moved, landed, lid, reloaded, opened, exchangeCases, dryout, pageErrors: errors }, null, 2));
} finally { await browser.close(); }
