import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
  const errors = [];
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
    const [{ useAppStore: app }, { useLabEnvironment: environment }, { vesselLiquidUp }, { _roots },
      { wallSurfaceFrame }, { vesselInterior }, { vesselLocalToWorld }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/src/store/useLabEnvironment.ts')),
      import(resource('/src/science/vesselLiquidBoundary.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/src/science/wallDropletGeometry.ts')), import(resource('/src/science/vesselDimensions.ts')),
      import(resource('/src/science/vesselScale.ts')),
    ]);
    environment.setState(state => ({ conditions: { ...state.conditions, temperature_c: 25, relativeHumidity: 1, airSpeed_m_s: 0 } }));
    const id = 'wall-contact-audit';
    const wall = { inner_g: .002, outer_g: 0, innerWall_c: 25, outerWall_c: 25, dewPoint_c: 25,
      returned_g: 0, drainedOutside_g: 0, ambientCollected_g: 0, ambientReleased_g: 0, heatRejected_J: 0, heatTransferredToSample_J: 0,
      innerBeads: [{ mass_g: .001, y: -.45, theta: 0, sliding: true },
        { mass_g: .001, y: -.45, theta: Math.PI, sliding: true }] };
    const vessel = { id, name: 'Tilted condensate', type: 'beaker', capacity_ml: 100,
      position: [0, -.135, 0], rotationY: 0, rotationZ: .65, isLocked: true, isSealed: true,
      mass_g: 30, volume_ml: 30, volume: .3, temperature_c: 25, ph: 7,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
      hasGas: false, hasPrecipitate: false, isBoiling: false, wallCondensation: wall,
      environment: environment.getState().conditions };
    app.setState({ vessels: { [id]: vessel }, vesselIds: [id], selectedVesselId: id, burners: {}, burnerIds: [],
      isSimulationPaused: true, timeScale: 1, activeTool: 'none' });
    window.wallContactAudit = { app, id, vessel, roots: _roots, renderedY: () => {
      const drops = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene.getObjectByName('wall_condensate_droplets_' + id);
      if (!drops?.count) return null;
      const matrix = drops.instanceMatrix.array;
      return drops.position.clone().set(matrix[12], matrix[13], matrix[14]).applyMatrix4(drops.matrixWorld).y;
    }, read: () => {
      const live = app.getState().vessels[id], wall = live.wallCondensation;
      const first = wall?.innerBeads?.find(bead => bead.mass_g > 0);
      return { mass_g: live.mass_g, volume_ml: live.volume_ml, temperature_c: live.temperature_c,
        up: vesselLiquidUp(live), inner_g: wall?.inner_g, returned_g: wall?.returned_g,
        returnedEnergy_J: wall?.returnedSensibleEnergy_J, limit: wall?.innerMotionLimit,
        beads: wall?.innerBeads?.slice(0, 2),
        firstWorldY: first ? vesselLocalToWorld(live, wallSurfaceFrame(vesselInterior(live.type).points, first.y, first.theta).position)[1] : null };
    } };
  });
  await page.waitForFunction(() => {
    const a = window.wallContactAudit;
    return !!a.roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene.getObjectByName('wall_condensate_droplets_' + a.id);
  });
  const before = await page.evaluate(() => window.wallContactAudit.read());
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: false }));
  await page.waitForFunction(() => window.wallContactAudit.read().returned_g >= .000999);
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: true }));
  const after = await page.evaluate(() => window.wallContactAudit.read());
  assert.ok(Math.abs(after.mass_g + after.inner_g - before.mass_g - before.inner_g) < 1e-9);
  assert.ok(Math.abs(after.mass_g - 30.001) < 1e-9);
  assert.ok(Math.abs(after.inner_g - .001) < 1e-9);
  assert.equal(after.beads[1].mass_g, 0);
  assert.equal(after.beads[0].y, -.45);
  assert.equal(after.beads[0].sliding, false);
  assert.equal(after.limit, undefined);
  assert.ok(Math.abs(after.up[0] - Math.sin(.65)) < 1e-8);
  assert.ok(Math.abs(after.returnedEnergy_J - .001 * 4.184 * 25) < 1e-9);
  await page.evaluate(async () => {
    const a = window.wallContactAudit;
    a.app.setState({ isSimulationPaused: false, timeScale: 8 });
    for (let i = 0; i < 8; i++) await new Promise(resolve => requestAnimationFrame(resolve));
    a.app.setState({ isSimulationPaused: true });
  });
  const settled = await page.evaluate(() => window.wallContactAudit.read());
  assert.ok(Math.abs(settled.returned_g - after.returned_g) < 1e-12);
  assert.ok(Math.abs(settled.mass_g + settled.inner_g - 30.002) < 1e-9);
  await page.evaluate(() => {
    const a = window.wallContactAudit;
    a.app.setState(state => ({ vessels: { ...state.vessels,
      [a.id]: { ...state.vessels[a.id], rotationZ: 0, physicalMotion: undefined } }, isSimulationPaused: false, timeScale: 1 }));
  });
  await page.waitForFunction(() => window.wallContactAudit.read().returned_g >= .001999);
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: true }));
  const upright = await page.evaluate(() => window.wallContactAudit.read());
  assert.ok(Math.abs(upright.mass_g - 30.002) < 1e-9);
  assert.ok(upright.inner_g < 1e-12);
  assert.equal(upright.limit, undefined);
  await page.evaluate(() => {
    const a = window.wallContactAudit;
    a.app.setState({ vessels: { [a.id]: { ...a.vessel, wallCondensation: { ...a.vessel.wallCondensation, inner_g: .1,
      innerBeads: [{ mass_g: .1, y: .5, theta: Math.PI / 2, sliding: false }] } } },
      isSimulationPaused: true, timeScale: .1 });
  });
  const slideStart = await page.evaluate(() => window.wallContactAudit.read());
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: false }));
  await page.waitForFunction(() => {
    const a = window.wallContactAudit.read(), bead = a.beads?.[0];
    return bead?.mass_g > .099999 && bead.y < .49 && bead.theta > Math.PI / 2 + .002;
  });
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: true }));
  await page.waitForFunction(() => {
    const a = window.wallContactAudit, drawn = a.renderedY(), state = a.read();
    return drawn !== null && Math.abs(drawn - state.firstWorldY) < .001;
  });
  const sliding = await page.evaluate(() => window.wallContactAudit.read());
  const renderedSlidingY = await page.evaluate(() => window.wallContactAudit.renderedY());
  assert.ok(sliding.firstWorldY < slideStart.firstWorldY);
  assert.ok(Math.abs(sliding.mass_g + sliding.inner_g - 30.1) < 1e-9);
  assert.equal(sliding.limit, undefined);
  await page.evaluate(async () => { for (let i = 0; i < 5; i++) await new Promise(resolve => requestAnimationFrame(resolve)); });
  assert.deepEqual(await page.evaluate(() => window.wallContactAudit.read()), sliding);
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: false, timeScale: 8 }));
  await page.waitForFunction(() => window.wallContactAudit.read().returned_g >= .099999);
  await page.evaluate(() => window.wallContactAudit.app.setState({ isSimulationPaused: true }));
  const received = await page.evaluate(() => window.wallContactAudit.read());
  assert.ok(Math.abs(received.mass_g - 30.1) < 1e-9 && received.inner_g < 1e-12);
  assert.ok(Math.abs(received.returnedEnergy_J - .1 * 4.184 * 25) < 1e-8);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ before, after, settled, upright, slideStart, sliding, renderedSlidingY, received, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
}
