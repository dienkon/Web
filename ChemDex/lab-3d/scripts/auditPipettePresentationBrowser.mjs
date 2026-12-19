import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';

const output = resolve(process.env.LAB_PIPETTE_OUTPUT ?? 'artifacts/pipette-presentation/final');
mkdirSync(output, { recursive: true });
const sourceFiles = ['src/handling/pipettePresentation.ts', 'src/handling/instrumentState.ts', 'src/handling/instrumentTransit.ts',
  'src/handling/instrumentOperations.ts', 'src/store/useAppStore.ts', 'src/components/three/interactions/InteractivePipette.tsx'];
const fingerprints = () => Object.fromEntries(sourceFiles.map(file => [file, createHash('sha256').update(readFileSync(resolve(file))).digest('hex')]));
const report = { errors: [], assertions: {}, sourceBefore: fingerprints() };
const browser = await chromium.launch({ channel: process.env.LAB_BROWSER_CHANNEL, headless: true, args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
const page = await context.newPage();
await prepareLabAuditSession(page);
page.setDefaultNavigationTimeout(120000);
await page.routeWebSocket('**', route => {
  const server = route.connectToServer();
  server.onMessage(message => {
    let type; try { type = JSON.parse(String(message)).type; } catch { /* Worker/socket traffic. */ }
    if (type !== 'update' && type !== 'full-reload') route.send(message);
  });
});
await page.addInitScript(() => { performance.setResourceTimingBufferSize(12000); localStorage.setItem('chemlab_vfx_quality_preference', 'low'); });
page.on('pageerror', error => report.errors.push(error.stack ?? error.message));
page.on('console', message => {
  if (message.type() === 'error' || (message.type() === 'warning' && /shader/i.test(message.text())))
    report.errors.push(message.location().url + ' ' + message.text());
});
const distance = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]));

// This fixture uses pure water at 1 g/mL. The thermal step records evaporation
// from the open beaker while the stream and the last droplets are still moving.
function conservedWater({ A, B, pending, pendingMass, spills }, total) {
  const close = value => Math.abs(value - total) < 1e-8;
  return B.volume_ml === 0 && B.mass_g === 0 && spills === 0
    && A.evaporated_ml >= 0 && A.evaporated_ml < .001
    && close(A.volume_ml + A.evaporated_ml + pending.reduce((a, b) => a + b, 0))
    && close(A.mass_g + A.evaporated_ml + pendingMass);
}

async function finishDelivery() {
  await page.evaluate(() => window.pipetteAudit.app.getState().setSimulationPaused(false));
  await page.waitForFunction(() => {
    const a = window.pipetteAudit;
    return !a.app.getState().pipetteFlights.length && !a.instrument.getState().pipettePresentations.length;
  }, undefined, { timeout: 60000 });
  return page.evaluate(() => window.pipetteAudit.capture());
}

async function startAndHold(amount) {
  await page.evaluate(amount => {
    const a = window.pipetteAudit, s = a.app.getState();
    a.instrument.getState().clearPipettePresentations();
    s.setPipetteSample({ volume_ml: amount, mass_g: amount, temperature_c: 25, color: '#b91c1c',
      contents: [{ formula: 'H2O', phase: 'l', mass_g: amount, moles: amount / 18.015 }], substances: ['H2O'] });
    s.setSelectedVesselId('receiverA'); s.setActiveTool('pipette'); s.setSimulationPaused(false);
    a.result = a.operations.dispensePipette(amount, 'receiverA');
    a.issued = a.capture();
  }, amount);
  await page.waitForFunction(() => {
    const a = window.pipetteAudit, receipt = a.instrument.getState().pipettePresentations[0];
    if (!receipt) return false;
    const active = receipt.elapsed_s > receipt.position_s && receipt.elapsed_s < receipt.position_s + receipt.transfer_s;
    if (!active) return false;
    if (receipt.drops.length) {
      const t = receipt.elapsed_s - receipt.position_s;
      if (!receipt.drops.some(drop => t >= drop.release_s && t < drop.release_s + drop.flight.flightTime)) return false;
    }
    a.app.getState().setSimulationPaused(true); return true;
  }, undefined, { polling: 'raf', timeout: 60000 });
  await page.waitForTimeout(250);
  return page.evaluate(() => window.pipetteAudit.capture());
}

try {
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6767', { waitUntil: 'domcontentloaded' });
  await page.locator('#manual-lab canvas').waitFor({ timeout: 60000 });
  await page.evaluate(async () => {
    const loaded = pattern => performance.getEntriesByType('resource').map(r => r.name).findLast(name => pattern.test(name));
    const { useAppStore: app } = await import(loaded(/\/useAppStore\.ts(?:\?|$)/));
    const { useInstrumentStore: instrument } = await import(loaded(/\/instrumentState\.ts(?:\?|$)/));
    const { _roots } = await import(loaded(/@react-three_fiber\.js(?:\?|$)/));
    const three = await import(loaded(/\/three\.js(?:\?|$)/));
    const operations = await import(loaded(/\/instrumentOperations\.ts(?:\?|$)/));
    let mounted;
    for (let i = 0; i < 400; i++) {
      mounted = _roots.get(document.querySelector('#manual-lab canvas'));
      if (mounted?.store.getState().internal.active && mounted.store.getState().internal.subscribers.length) break;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    if (!mounted) throw new Error('Manual renderer did not mount');
    const root = mounted.store.getState();
    app.getState().resetWorkbench();
    const vessel = (id, x) => ({ id, name: id, type: 'beaker', capacity_ml: 100, position: [x, -.135, 0],
      rotationY: 0, isLocked: false, mass_g: 0, volume_ml: 0, volume: 0, temperature_c: 25, ph: 7,
      hasGas: false, hasPrecipitate: false, isBoiling: false, contents: [], substances: [] });
    app.setState({ vessels: { receiverA: vessel('receiverA', -1), receiverB: vessel('receiverB', 2) },
      vesselIds: ['receiverA', 'receiverB'], selectedVesselId: 'receiverA', activeTool: 'pipette',
      activeKinetics: {}, pendingReactions: {}, burners: {}, burnerIds: [], spills: {}, inFlightPours: [],
      isSimulationPaused: false, moveMode: false, timeScale: .1, leftSidebarOpen: false, rightSidebarOpen: false });
    root.internal.subscribe({ current: ({ camera }) => { camera.position.set(1, 2.7, 7); camera.lookAt(.3, -.15, 0); camera.updateMatrixWorld(); } }, 0, mounted.store);
    window.pipetteAudit = { app, instrument, operations, root, three, capture: () => {
      const s = app.getState(), scene = root.scene; scene.updateMatrixWorld(true);
      const tool = scene.getObjectByName('tool-pipette'), jet = scene.getObjectByName('pipette-stream-jet');
      const effect = scene.getObjectByName('pipette-stream'), drops = scene.getObjectByName('pipette-transfer-drops');
      const outlet = scene.getObjectByName('tool-pipette-outlet'), column = scene.getObjectByName('pipette-liquid-column');
      const receipt = instrument.getState().pipettePresentations[0];
      const matrix = new three.Matrix4(), point = new three.Vector3(), scale = new three.Vector3(), rotation = new three.Quaternion();
      const drawnDrops = [];
      if (drops) for (let i = 0; i < 4; i++) {
        drops.getMatrixAt(i, matrix); matrix.decompose(point, rotation, scale);
        if (scale.x > 0) drawnDrops.push({ position: point.applyMatrix4(drops.matrixWorld).toArray(), radius: scale.x });
      }
      return { result: window.pipetteAudit.result, receipt: receipt && structuredClone(receipt),
        queueLength: instrument.getState().pipettePresentations.length, sample: s.pipetteSample,
        pending: s.pipetteFlights.map(f => f.sample.volume_ml),
        pendingMass: s.pipetteFlights.reduce((sum, f) => sum + f.sample.mass_g, 0),
        spills: Object.keys(s.spills).length,
        selected: s.selectedVesselId, activeTool: s.activeTool, paused: s.isSimulationPaused,
        A: s.vessels.receiverA && { volume_ml: s.vessels.receiverA.volume_ml, mass_g: s.vessels.receiverA.mass_g,
          evaporated_ml: s.vessels.receiverA.evaporated_ml ?? 0 },
        B: s.vessels.receiverB && { volume_ml: s.vessels.receiverB.volume_ml, mass_g: s.vessels.receiverB.mass_g },
        effectVisible: !!effect?.visible, jetVisible: !!jet?.visible, color: jet?.material.color.getHexString(),
        dropsVisible: !!drops?.visible, dropColor: drops?.material.color.getHexString(), drawnDrops,
        jetEnds: jet ? [-.5, .5].map(y => jet.localToWorld(new three.Vector3(0, y, 0)).toArray()) : [],
        outlet: outlet?.localToWorld(new three.Vector3(0, -.175, 0)).toArray(),
        toolMatrix: tool?.matrixWorld.toArray(), dropMatrices: drops && [...drops.instanceMatrix.array],
        column: { visible: column?.visible, color: column?.material.color.getHexString(), scale: column?.scale.toArray() },
        userData: tool?.userData.pipetteReceipt };
    } };
  });

  report.stream = await startAndHold(1);
  report.issued = await page.evaluate(() => window.pipetteAudit.issued);
  report.assertions.dispenseStartsInTransit = report.issued.A.volume_ml === 0 && report.issued.sample === null
    && report.issued.pending.length === 1 && report.issued.pending[0] === 1;
  const stream = report.stream;
  report.assertions.fullDispenseKeepsAcceptedColor = stream.result.ok && stream.sample === null
    && stream.effectVisible && stream.jetVisible && stream.color === 'b91c1c';
  report.assertions.actualStreamEndpoints = stream.jetEnds.some(end => distance(end, stream.receipt.outlet) < 1e-3)
    && stream.jetEnds.some(end => end[1] < stream.receipt.outlet[1] - 1e-5
      && end[1] >= stream.receipt.surface[1] - 1e-3
      && Math.hypot(end[0] - stream.receipt.outlet[0], end[2] - stream.receipt.outlet[2]) < 1e-3)
    && distance(stream.outlet, stream.receipt.outlet) < 1e-5;
  await page.evaluate(() => { const s = window.pipetteAudit.app.getState(); s.setSelectedVesselId('receiverB'); s.setActiveTool('thermometer'); });
  await page.waitForTimeout(750);
  report.retargeted = await page.evaluate(() => window.pipetteAudit.capture());
  const retargeted = report.retargeted;
  report.assertions.selectionAndToolCannotRetargetAcceptedTransfer = retargeted.selected === 'receiverB' && retargeted.activeTool === 'thermometer'
    && retargeted.userData.targetId === 'receiverA' && retargeted.B.volume_ml === 0
    && retargeted.pending.length === 1 && retargeted.pending[0] > 0
    && conservedWater(retargeted, 1)
    && retargeted.A.volume_ml === stream.A.volume_ml && retargeted.pending[0] === stream.pending[0]
    && JSON.stringify(retargeted.jetEnds) === JSON.stringify(stream.jetEnds)
    && JSON.stringify(retargeted.toolMatrix) === JSON.stringify(stream.toolMatrix) && retargeted.color === 'b91c1c';
  report.assertions.pauseFreezesReceiptAndPose = retargeted.receipt.elapsed_s === stream.receipt.elapsed_s
    && JSON.stringify(retargeted.dropMatrices) === JSON.stringify(stream.dropMatrices);
  await page.screenshot({ path: resolve(output, '01-accepted-stream-remains-on-A.png') });

  report.landed = await finishDelivery();
  report.assertions.fullDoseArrivesOnlyInA = !report.landed.pending.length && conservedWater(report.landed, 1);

  report.microdose = await startAndHold(.12);
  const micro = report.microdose;
  report.assertions.microdoseConservedInTransit = micro.pending.length === 1 && micro.pending[0] > 0
    && conservedWater(micro, 1.12);
  report.assertions.microdoseUsesFiniteDiscreteDrops = !micro.jetVisible && micro.drawnDrops.length > 0
    && micro.receipt.drops.length === 3 && Math.abs(micro.receipt.drops.reduce((sum, drop) => sum + drop.volume_ml, 0) - .12) < 1e-12
    && Math.abs(micro.receipt.drops[2].volume_ml - .02) < 1e-12 && micro.dropColor === 'b91c1c';
  await page.screenshot({ path: resolve(output, '02-finite-red-microdrops.png') });
  if (process.env.LAB_TEST_CONTEXT_LOSS === '1') {
    const other = await context.newPage();
    await other.bringToFront();
    await other.close();
    await page.bringToFront();
    await page.evaluate(async () => {
      const a = window.pipetteAudit;
      a.app.setState({ rightSidebarOpen: false });
      const gl = a.root.gl.getContext();
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) throw Error('WEBGL_lose_context unavailable');
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('WebGL restoration timed out')), 30000);
        gl.canvas.addEventListener('webglcontextlost', event => {
          event.preventDefault();
          setTimeout(() => ext.restoreContext(), 150);
        }, { once: true });
        gl.canvas.addEventListener('webglcontextrestored', () => {
          clearTimeout(timer);
          resolve();
        }, { once: true });
        ext.loseContext();
      });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (gl.isContextLost()) throw Error('WebGL still lost');
    });
    report.restored = await page.evaluate(() => window.pipetteAudit.capture());
    const restored = report.restored;
    report.assertions.contextRestorePreservesPausedDose = restored.paused && restored.queueLength === 1
      && restored.receipt?.id === micro.receipt.id && restored.receipt.elapsed_s === micro.receipt.elapsed_s
      && restored.pending.length === 1 && restored.pending[0] === micro.pending[0]
      && restored.drawnDrops.length === micro.drawnDrops.length && conservedWater(restored, 1.12);
    await page.screenshot({ path: resolve(output, '02b-restored-microdrops.png') });
  }
  report.microLanded = await finishDelivery();
  report.assertions.finalMicrodoseArrivesOnlyInA = !report.microLanded.pending.length && conservedWater(report.microLanded, 1.12);
  report.beforeReset = await startAndHold(.12);
  report.assertions.resetStartsDuringDelivery = report.beforeReset.pending.length === 1 && conservedWater(report.beforeReset, 1.24);
  await page.evaluate(() => window.pipetteAudit.app.getState().resetWorkbench());
  await page.waitForTimeout(250);
  report.reset = await page.evaluate(() => window.pipetteAudit.capture());
  report.assertions.resetClearsStaleReceiptAndEffect = report.reset.queueLength === 0 && !report.reset.effectVisible
    && report.reset.sample === null && report.reset.pending.length === 0;
  await page.screenshot({ path: resolve(output, '03-reset-clears-old-transfer.png') });
  report.assertions.noRuntimeErrors = report.errors.length === 0;
  report.sourceAfter = fingerprints();
  report.assertions.sourceStable = JSON.stringify(report.sourceBefore) === JSON.stringify(report.sourceAfter);
  report.generatedAt = new Date().toISOString();
  writeFileSync(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  assert.ok(Object.values(report.assertions).every(Boolean), 'Pipette presentation assertions');
  console.log(JSON.stringify({ assertions: report.assertions, output }, null, 2));
} catch (error) {
  writeFileSync(resolve(output, 'failure.json'), JSON.stringify({ error: String(error), ...report }, null, 2) + '\n');
  await page.screenshot({ path: resolve(output, 'failure.png') }).catch(() => {});
  throw error;
} finally { await browser.close(); }
