import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

// Controlled finite-vapor/cold-glass fixtures, projected through the real
// paused app and its GPU instance matrices. These are runtime model audits,
// not measurements of condensation on laboratory glass.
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
    const [{ useAppStore: app }, { _roots }, { stepWallCondensation }, { vesselLiquidUp, vesselLiquidLevel },
      { vesselInterior }, { vesselContours }, { wallSurfaceFrame }, { vesselLiquidSurfaceY },
      { vesselVortexSurface }, { vortexHeight }, { waterSaturationPressurePa }, { waterLatentHeatJ_G }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/src/engine/wallCondensation.ts')), import(resource('/src/science/vesselLiquidBoundary.ts')),
      import(resource('/src/science/vesselDimensions.ts')), import(resource('/src/science/vesselContours.ts')),
      import(resource('/src/science/wallDropletGeometry.ts')), import(resource('/src/science/vesselGeometry.ts')),
      import(resource('/src/science/vesselLiquidMotion.ts')), import(resource('/src/science/liquidVortex.ts')),
      import(resource('/src/science/waterSaturation.ts')), import(resource('/src/engine/waterProperties.ts')),
    ]);
    const id = 'wall-nucleation-audit';
    let fixture;
    window.wallNucleationAudit = { app, id, setup(kind) {
      const outer = kind === 'outer', vortex = kind === 'vortex';
      const input = { id, name: 'Condensation boundary audit', type: 'beaker', capacity_ml: 100,
        position: [0, -.135, 0], rotationY: 0, rotationZ: vortex ? 0 : .65, isLocked: true, isSealed: outer,
        mass_g: 30, volume_ml: 30, volume: .3, temperature_c: outer ? 5 : 40, ph: 7,
        contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
        isBoiling: false, hasGas: false, hasPrecipitate: false,
        liquidMotion: vortex ? { angularSpeed_rad_s: 48, phase_rad: 1, remainder_s: 0 } : undefined,
        environment: { temperature_c: 25, relativeHumidity: outer ? .9 : 0, airSpeed_m_s: 0, pressure_atm: 1 } };
      const result = stepWallCondensation(input, 1 / 120, outer ? 0 : 1e-7, outer
        ? { wallTemperatures: { outerWall_c: 5 }, dryWallTemperatures: { outerWall_c: 5 } }
        : { headspaceWaterPressure_Pa: waterSaturationPressurePa(40),
          vaporSpecificEnthalpy_J_g: 4.184 * 40 + waterLatentHeatJ_G(40), dryWallTemperatures: { innerWall_c: 10 } });
      const live = { ...input, wallCondensation: result.wall }, up = vesselLiquidUp(live);
      fixture = { live, result, kind, outer, up, level: vesselLiquidLevel(live, up), vortex: vesselVortexSurface(live) };
      app.setState({ vessels: { [id]: live }, vesselIds: [id], selectedVesselId: id, burners: {}, burnerIds: [],
        isSimulationPaused: true, timeScale: 1, activeTool: 'none' });
    }, read() {
      const mesh = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene
        .getObjectByName('wall_condensate_droplets_' + id);
      if (!mesh || !fixture) return null;
      const { live, result, kind, outer, up, level, vortex } = fixture;
      const wall = app.getState().vessels[id].wallCondensation;
      const beads = (outer ? wall.outerBeads : wall.innerBeads).filter(b => b.mass_g > 1e-12);
      const points = outer ? vesselContours(live.type).outer : vesselInterior(live.type).points;
      const matrix = mesh.instanceMatrix.array;
      let maxPositionError = 0, correctSide = true;
      for (let i = 0; i < beads.length; i++) {
        const b = beads[i], p = wallSurfaceFrame(points, b.y, b.theta).position;
        const x = matrix[i * 16 + 12], y = matrix[i * 16 + 13], z = matrix[i * 16 + 14];
        maxPositionError = Math.max(maxPositionError, Math.hypot(x - p[0], y - p[1], z - p[2]));
        const clearance = vortex ? y - vortexHeight(x, z, vortex) : up[0] * x + up[1] * y + up[2] * z - level;
        if (!(outer ? clearance < 0 : clearance > 0)) correctSide = false;
      }
      return { kind, count: mesh.count, expected: beads.length, maxPositionError, correctSide,
        spansMeanFill: beads.some(b => outer ? b.y > vesselLiquidSurfaceY(live) : b.y < vesselLiquidSurfaceY(live)),
        captured_g: outer ? wall.ambientCollected_g : 1e-7 - result.availableVapor_g,
        retained_g: outer ? wall.outer_g : wall.inner_g,
        returned_g: result.returnedStep_g, drained_g: result.drainedStep_g,
        energyReceived_J: outer ? wall.ambientCondensationEnergyReceived_J : wall.innerCondensationEnergyReceived_J,
        state: JSON.stringify(wall), matrixVersion: mesh.instanceMatrix.version };
    } };
  });
  const reports = [];
  for (const kind of ['inner', 'vortex', 'outer']) {
    await page.evaluate(kind => window.wallNucleationAudit.setup(kind), kind);
    await page.waitForFunction(() => {
      const result = window.wallNucleationAudit.read();
      return result && result.expected > 0 && result.count === result.expected && result.maxPositionError < .0002 && result.correctSide;
    });
    const before = await page.evaluate(() => window.wallNucleationAudit.read());
    assert.ok(before.retained_g > 0 && before.count >= 40);
    assert.equal(before.returned_g, 0); assert.equal(before.drained_g, 0);
    assert.ok(Math.abs(before.captured_g - before.retained_g) < 1e-12);
    assert.ok(before.energyReceived_J > 0);
    if (kind !== 'vortex') assert.equal(before.spansMeanFill, true);
    await page.evaluate(async () => { for (let i = 0; i < 8; i++) await new Promise(resolve => requestAnimationFrame(resolve)); });
    assert.deepEqual(await page.evaluate(() => window.wallNucleationAudit.read()), before);
    const { state, ...report } = before;
    reports.push(report);
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ reports, pausedLedgerAndMatricesStable: true, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
}
