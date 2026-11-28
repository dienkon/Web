import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && /shader|webgl|VFX event/i.test(message.text())) errors.push(message.text()); });
  await prepareLabAuditSession(page);
  await page.routeWebSocket('**', route => route.close());
  await page.addInitScript(() => { localStorage.setItem('chemlab_vfx_quality_preference', 'low'); performance.setResourceTimingBufferSize(6000); });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  const report = await page.evaluate(async () => {
    const resource = part => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { _roots }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/@react-three_fiber.js')),
    ]);
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const id = 'wet-glass-audit';
    const wall = { inner_g: 0.003, outer_g: 0.002, innerWall_c: 25, outerWall_c: 25, dewPoint_c: 12,
      returned_g: 0, drainedOutside_g: 0, ambientCollected_g: 0, ambientReleased_g: 0, heatRejected_J: 0, heatTransferredToSample_J: 0,
      innerBeads: [{ mass_g: 0.003, y: 0.55, theta: 0.3, sliding: false }],
      outerBeads: [{ mass_g: 0.002, y: -0.5, theta: 1.2, sliding: false }] };
    const sample = { id, name: 'Wet glass', type: 'beaker', capacity_ml: 100, position: [0, -.135, 0], rotationY: 0,
      isLocked: true, temperature_c: 25, ph: 7, volume_ml: 30, volume: .3, mass_g: 30,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
      hasGas: false, hasPrecipitate: false, isBoiling: false, wallCondensation: wall };
    app.setState({ vessels: { [id]: sample }, vesselIds: [id], burners: {}, burnerIds: [], isSimulationPaused: true });
    let scene, mesh;
    for (let i = 0; i < 180 && !mesh; i++) {
      await frame();
      scene = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene;
      mesh = scene?.getObjectByName('wall_condensate_haze_' + id + '_inner');
    }
    if (!mesh) throw Error('Expected wet glass renderer');
    let uniforms;
    const compile = mesh.material.onBeforeCompile.bind(mesh.material);
    mesh.material.onBeforeCompile = (shader, renderer) => { compile(shader, renderer); uniforms = shader.uniforms; };
    mesh.material.customProgramCacheKey = () => 'wet-glass-browser-audit';
    mesh.material.needsUpdate = true;
    for (let i = 0; i < 180 && !uniforms; i++) await frame();
    if (!uniforms) throw Error('Condensate shader failed to compile');
    const geometry = mesh.geometry, texture = uniforms.uCondensateCoverage.value;
    const before = [...texture.image.data];
    const plane = uniforms.uCondensateHeadspace.value.toArray();
    for (let i = 0; i < 5; i++) await frame();
    const frozen = before.every((value, i) => value === texture.image.data[i]);
    app.setState({ vessels: { [id]: { ...sample, position: [1, -.135, .4], rotationZ: .65 } } });
    for (let i = 0; i < 5; i++) await frame();
    const tilted = uniforms.uCondensateHeadspace.value.toArray();
    const attached = before.every((value, i) => value === texture.image.data[i]);
    app.setState({ vessels: { [id]: { ...app.getState().vessels[id], volume_ml: 60,
      wallCondensation: { ...wall, inner_g: .001, innerBeads: [{ ...wall.innerBeads[0], mass_g: .001, y: -.3, theta: 2 }] } } } });
    for (let i = 0; i < 5; i++) await frame();
    const movedPatch = before.some((value, i) => value !== texture.image.data[i]);
    const fillPlane = uniforms.uCondensateHeadspace.value.toArray();
    const stableGeometry = mesh.geometry === geometry;
    app.setState({ vessels: { [id]: { ...app.getState().vessels[id], wallCondensation: { ...wall, innerBeads: undefined } } } });
    for (let i = 0; i < 5; i++) await frame();
    const legacy = uniforms.uCondensateLegacy.value.x;
    app.setState({ vessels: { [id]: { ...sample, wallCondensation: { ...wall, inner_g: 0, outer_g: 0 } } } });
    for (let i = 0; i < 5; i++) await frame();
    return { wetPixels: before.filter(value => value > 0).length, totalPixels: before.length,
      frozen, attached, plane, tilted, fillPlane, movedPatch, stableGeometry, legacy,
      dryUnmounted: !scene.getObjectByName('wall_condensate_haze_' + id + '_inner') };
  });
  assert.ok(report.wetPixels > 0 && report.wetPixels < report.totalPixels / 2);
  assert.ok(report.frozen && report.attached && report.movedPatch && report.stableGeometry && report.dryUnmounted);
  assert.ok(Math.abs(report.tilted[0] - Math.sin(.65)) < 1e-6, JSON.stringify(report));
  assert.ok(Math.abs(report.tilted[1] - Math.cos(.65)) < 1e-6);
  assert.ok(report.fillPlane[3] > report.tilted[3]);
  assert.ok(report.legacy > 0);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
