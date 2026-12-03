import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } }), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await prepareLabAuditSession(page);
  await page.routeWebSocket('**', route => route.close());
  await page.addInitScript(() => {
    localStorage.setItem('chemlab_vfx_quality_preference', 'low');
    performance.setResourceTimingBufferSize(6000);
  });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  await page.evaluate(async () => {
    const resource = part => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { _roots }, { stepWallCondensation }, { wallSurfaceFrame },
      { vesselContours }, { vesselLocalToWorld }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/src/engine/wallCondensation.ts')), import(resource('/src/science/wallDropletGeometry.ts')),
      import(resource('/src/science/vesselContours.ts')), import(resource('/src/science/vesselScale.ts')),
    ]);
    const fixtures = [7, 65].map((temperature_c, index) => {
      const id = 'wall-runoff-' + index, theta = .4 + index * Math.PI;
      const vessel = { id, name: 'Runoff ' + temperature_c, type: 'beaker', capacity_ml: 100,
        position: [index ? 3 : -3, -.135, index ? 2 : -2], rotationY: .3, isLocked: true, isSealed: true,
        mass_g: 30, volume_ml: 30, volume: .3, temperature_c, ph: 7,
        contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
        hasGas: false, hasPrecipitate: false, isBoiling: false,
        environment: { temperature_c, relativeHumidity: 1, airSpeed_m_s: 0, pressure_atm: 1 },
        effectsEnvironment: { temperature_c, relativeHumidity: 1, airSpeed_m_s: 0 } };
      vessel.wallCondensation = { ...stepWallCondensation(vessel, 0, 0).wall, outer_g: .1, outerWall_c: temperature_c,
        outerBeads: [{ mass_g: .1, y: -.94, theta, sliding: false }] };
      return { vessel, expected: vesselLocalToWorld(vessel, wallSurfaceFrame(vesselContours('beaker').outer, -.94, theta).position) };
    });
    app.setState({ vessels: Object.fromEntries(fixtures.map(f => [f.vessel.id, f.vessel])), vesselIds: fixtures.map(f => f.vessel.id),
      selectedVesselId: fixtures[0].vessel.id, burners: {}, burnerIds: [], spills: {}, activeKinetics: {}, pendingReactions: {},
      dissolvingSubstances: {}, inFlightPours: [], isSimulationPaused: true, timeScale: 1, activeTool: 'none' });
    window.wallDrainageAudit = { app, fixtures, read() {
      const state = app.getState(), scene = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene;
      const spills = Object.values(state.spills).map(spill => {
        const mesh = scene?.getObjectByName('spill-optics:' + spill.id);
        return { ...spill, renderedPosition: mesh ? mesh.position.clone().setFromMatrixPosition(mesh.matrixWorld).toArray() : null };
      });
      return { spills, walls: fixtures.map(f => ({ id: f.vessel.id, expected: f.expected,
        temperature_c: f.vessel.temperature_c, wall: state.vessels[f.vessel.id].wallCondensation })) };
    } };
  });
  await page.evaluate(() => window.wallDrainageAudit.app.setState({ isSimulationPaused: false }));
  await page.waitForFunction(() => {
    const r = window.wallDrainageAudit.read();
    return r.walls.every(w => w.wall.outer_g < 1e-12) && r.spills.length === 2;
  });
  await page.evaluate(() => window.wallDrainageAudit.app.setState({ isSimulationPaused: true }));
  await page.waitForFunction(() => window.wallDrainageAudit.read().spills.every(s => s.renderedPosition));
  const before = await page.evaluate(() => window.wallDrainageAudit.read());
  for (const wall of before.walls) {
    const spill = before.spills.find(s => s.sourceVesselName === 'Runoff ' + wall.temperature_c);
    assert.ok(spill);
    assert.ok(Math.abs(spill.mass_g - .1) < 1e-10);
    assert.ok(Math.abs(spill.temperature_c - wall.temperature_c) < 1e-8);
    assert.ok(Math.abs(spill.position[0] - wall.expected[0]) < 1e-10);
    assert.ok(Math.abs(spill.position[2] - wall.expected[2]) < 1e-10);
    assert.ok(Math.abs(spill.renderedPosition[0] - spill.position[0]) < 1e-7);
    assert.ok(Math.abs(spill.renderedPosition[2] - spill.position[2]) < 1e-7);
    assert.ok(Math.abs(spill.mass_g * 4.184 * spill.temperature_c - wall.wall.outerDrainedSensibleEnergy_J) < 1e-8);
  }
  await page.evaluate(async () => {
    const { app, fixtures } = window.wallDrainageAudit;
    // The copied ledger also exercises remount/serialization without replaying
    // historical drain counters. Glass movement cannot move deposited water.
    app.setState(state => ({ spills: JSON.parse(JSON.stringify(state.spills)), vessels: Object.fromEntries(fixtures.map((f, i) => [f.vessel.id,
      { ...state.vessels[f.vessel.id], position: [i ? 6 : -6, -.135, 0] }])) }));
    for (let i = 0; i < 6; i++) await new Promise(resolve => requestAnimationFrame(resolve));
  });
  const moved = await page.evaluate(() => window.wallDrainageAudit.read());
  // JSON omits optional undefined properties; compare the saved physical state.
  assert.deepEqual(JSON.parse(JSON.stringify(moved.spills)), JSON.parse(JSON.stringify(before.spills)));
  await page.evaluate(() => window.wallDrainageAudit.app.setState({ isSimulationPaused: false }));
  await page.evaluate(async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => requestAnimationFrame(resolve)); });
  await page.evaluate(() => window.wallDrainageAudit.app.setState({ isSimulationPaused: true }));
  const resumed = await page.evaluate(() => window.wallDrainageAudit.read());
  assert.equal(resumed.spills.length, 2);
  assert.ok(Math.abs(resumed.spills.reduce((sum, s) => sum + s.mass_g, 0) - .2) < 1e-10);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ reports: before.spills.map(s => ({ mass_g: s.mass_g, temperature_c: s.temperature_c,
    position: s.position, renderedPosition: s.renderedPosition })), stableAfterMoveAndSerialization: true,
    noReplayedDrain: true, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
}
