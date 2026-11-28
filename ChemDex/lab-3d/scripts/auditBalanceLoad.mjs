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
    const [{ useAppStore: app }, { useInstrumentStore: instruments }, { useToolDockStore: dock },
      { _roots }, { Vector3 }, operations, { readInstrument }, { balancePanVesselPosition }, { LAB_PHYSICS }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/src/handling/instrumentState.ts')),
      import(resource('/src/handling/toolDockState.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/three.js')), import(resource('/src/handling/instrumentOperations.ts')),
      import(resource('/src/handling/instrumentReadings.ts')), import(resource('/src/handling/vesselRest.ts')),
      import(resource('/src/engine/interactionEngine.ts')),
    ]);
    const balance = [0, LAB_PHYSICS.TABLE_SURFACE_Y, 2];
    const vessel = { id: 'balance-audit', name: 'Balance sample', type: 'beaker', capacity_ml: 100,
      position: balancePanVesselPosition(balance, 'beaker', 100), rotationY: 0, isLocked: true,
      mass_g: 20, volume_ml: 0, volume: 0, temperature_c: 25, ph: 7,
      contents: [{ formula: 'NaCl', phase: 's', mass_g: 20, moles: 20 / 58.44 }], substances: ['NaCl'],
      hasGas: false, hasPrecipitate: false, isBoiling: false };
    dock.setState(state => ({ positions: { ...state.positions, balance },
      deployed: { ...state.deployed, balance: true }, dragging: null }));
    instruments.setState({ balanceTare_g: 0 });
    app.setState({ vessels: { [vessel.id]: vessel }, vesselIds: [vessel.id], selectedVesselId: vessel.id,
      burners: {}, burnerIds: [], isSimulationPaused: false, timeScale: 8, moveMode: false,
      activeTool: 'balance', draggingVesselId: null, language: 'vi' });
    const root = () => _roots.get(document.querySelector('#manual-lab canvas'))?.store.getState();
    window.balanceAudit = { app, instruments, dock, vessel, operations, root, Vector3,
      read: () => ({
        display: root()?.scene.getObjectByName('balance-reading')?.text,
        status: root()?.scene.getObjectByName('balance-status')?.text,
        reading: readInstrument('balance'), tare: instruments.getState().balanceTare_g,
      }) };
  });
  await page.waitForFunction(() => window.balanceAudit.read().status === 'Đã ổn định');
  await page.evaluate(() => {
    const a = window.balanceAudit, root = a.root();
    root.camera.position.set(3, 3, 9);
    if (root.controls) { root.controls.target.set(0, -.8, 2); root.controls.update(); }
    else root.camera.lookAt(0, -.8, 2);
  });
  const clickTare = async () => {
    const point = await page.evaluate(() => {
      const a = window.balanceAudit, root = a.root();
      const point = root.scene.getObjectByName('balance-tare').getWorldPosition(new a.Vector3()).project(root.camera);
      const rect = document.querySelector('#manual-lab canvas').getBoundingClientRect();
      return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
    });
    await page.mouse.click(point.x, point.y);
  };
  const reports = [];
  const record = async (name, status, valid, display) => {
    await page.waitForFunction(({ status, display }) => {
      const read = window.balanceAudit.read();
      return read.status === status && (display === undefined || read.display === display);
    }, { status, display });
    const read = await page.evaluate(() => window.balanceAudit.read());
    assert.equal(read.reading.valid, valid);
    if (!valid) assert.equal(read.reading.value, '—');
    reports.push({ name, ...read });
  };
  await record('one supported vessel', 'Đã ổn định', true, '105.00 g');
  await clickTare();
  await page.waitForFunction(() => window.balanceAudit.read().tare === 105);
  await record('3D TARE', 'Đã ổn định', true, '0.00 g');
  await page.evaluate(() => {
    const a = window.balanceAudit;
    a.app.setState({ vessels: { [a.vessel.id]: a.vessel,
      second: { ...a.vessel, id: 'second', rotationZ: .1 } } });
  });
  await record('two loads, one tilted', 'Chỉ đặt một bình', false, '— g');
  await clickTare();
  assert.equal(await page.evaluate(() => window.balanceAudit.read().tare), 105);
  assert.equal(await page.evaluate(() => window.balanceAudit.operations.tareBalance().ok), false);
  await page.evaluate(() => {
    const a = window.balanceAudit;
    a.app.setState({ isSimulationPaused: true, vessels: { [a.vessel.id]: { ...a.vessel, rotationZ: .1 } } });
  });
  await record('unsteady load while paused', 'Bình chưa đứng yên', false, '— g');
  await page.evaluate(() => {
    const a = window.balanceAudit, [x, y, z] = a.vessel.position;
    a.app.setState({ isSimulationPaused: false, vessels: { [a.vessel.id]: { ...a.vessel, position: [x, y + 1, z] } } });
  });
  await record('lifted clear', 'Đĩa cân trống', true, '-105.00 g');
  await page.evaluate(() => window.balanceAudit.dock.setState({ dragging: 'balance' }));
  await record('moving balance', 'Đang di chuyển cân', false, '— g');
  await clickTare();
  assert.equal(await page.evaluate(() => window.balanceAudit.read().tare), 105);
  await page.evaluate(() => {
    const a = window.balanceAudit;
    a.dock.setState({ dragging: null });
    a.app.setState({ language: 'en', vessels: { [a.vessel.id]: a.vessel } });
  });
  await record('recovered, English', 'Stable', true, '0.00 g');
  if (process.env.BALANCE_AUDIT_SCREENSHOT) await page.screenshot({ path: process.env.BALANCE_AUDIT_SCREENSHOT });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ reports, pageErrors: errors }, null, 2));
} finally {
  await browser.close();
}
