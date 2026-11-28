import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const browser = await chromium.launch({ channel: 'chrome', headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await prepareLabAuditSession(page);
  await page.routeWebSocket('**', route => route.close());
  await page.addInitScript(() => { localStorage.setItem('chemlab_vfx_quality_preference', 'low'); performance.setResourceTimingBufferSize(6000); });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  const report = await page.evaluate(async () => {
    const resource = part => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { vfxBus }, history, { _roots }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/src/vfx/bus.ts')),
      import(resource('/src/store/persistence.ts')), import(resource('/@react-three_fiber.js')),
    ]);
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const id = 'ripple-lifecycle';
    const vessel = { id, name: id, type: 'beaker', capacity_ml: 100, position: [0, -.135, 0], rotationY: 0,
      isLocked: true, temperature_c: 25, ph: 7, mass_g: 50, volume_ml: 50, volume: .5,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 50, moles: 50 / 18.015 }], substances: ['H2O'],
      hasGas: false, hasPrecipitate: false, isBoiling: false };
    app.setState({ vessels: { [id]: vessel }, vesselIds: [id], burners: {}, burnerIds: [],
      pouringChemical: null, stockDosePending: null, instrumentRinse: null, isSimulationPaused: true });
    history.clearHistory();
    history.pushHistorySnapshot('POUR', { [id]: vessel }, {}, 'before', 'trước');
    history.pushHistorySnapshot('POUR', { [id]: { ...vessel, name: 'After' } }, {}, 'after', 'sau');
    let cap;
    for (let i = 0; i < 180 && !cap; i++) {
      await frame();
      cap = _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene.getObjectByName('liquid_surface_' + id);
    }
    if (!cap) throw Error('Expected liquid surface');
    let uniforms;
    const compile = cap.material.onBeforeCompile.bind(cap.material);
    cap.material.onBeforeCompile = (shader, renderer) => { compile(shader, renderer); uniforms = shader.uniforms; };
    cap.material.customProgramCacheKey = () => 'ripple-lifecycle-audit';
    cap.material.needsUpdate = true;
    for (let i = 0; i < 180 && !uniforms; i++) await frame();
    if (!uniforms) throw Error('Expected compiled ripple shader');
    const count = async () => {
      await frame(); await frame();
      return uniforms.uSurfaceRippleCount.value;
    };
    const impulse = () => vfxBus.emit('surface:ripple', { vesselId: id, x: .3, z: .2, intensity: .5 });
    impulse();
    const first = await count(), frozen = await count();
    const epoch = app.getState().pourEpoch;
    app.getState().undo();
    const undone = await count(), undoEpoch = app.getState().pourEpoch;
    impulse();
    const afterUndo = await count();
    app.getState().redo();
    // An impulse can arrive before the next frame uploads the restored sample.
    impulse();
    const afterRedoImpact = await count();
    app.setState(state => ({ vessels: { ...state.vessels, [id]: {
      ...state.vessels[id], effectSampleRevision: (state.vessels[id].effectSampleRevision ?? 0) + 1,
    } } }));
    const replaced = await count();
    impulse();
    const fresh = await count();
    return { first, frozen, undone, undoAdvanced: undoEpoch === epoch + 1, afterUndo, afterRedoImpact, replaced, fresh };
  });
  assert.deepEqual(report, { first: 1, frozen: 1, undone: 0, undoAdvanced: true,
    afterUndo: 1, afterRedoImpact: 1, replaced: 0, fresh: 1 });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
