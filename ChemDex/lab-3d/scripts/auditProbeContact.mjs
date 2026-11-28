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
  await page.addInitScript(() => { localStorage.setItem('chemlab_vfx_quality_preference', 'low'); performance.setResourceTimingBufferSize(6000); });
  await page.goto(process.env.LAB_ORIGIN ?? 'http://127.0.0.1:6793/lab/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#manual-lab canvas', { timeout: 60000 });
  await page.evaluate(async () => {
    const resource = part => performance.getEntriesByType('resource').map(entry => entry.name).find(name => name.includes(part)) ?? part;
    const [{ useAppStore: app }, { _roots }, { readSample, readInstrument }] = await Promise.all([
      import(resource('/src/store/useAppStore.ts')), import(resource('/@react-three_fiber.js')),
      import(resource('/src/handling/instrumentReadings.ts')),
    ]);
    const vessel = { id: 'probe-contact', name: 'Probe contact', type: 'beaker', capacity_ml: 250,
      position: [0, -.135, 0], rotationY: 0, isLocked: true, mass_g: 150, volume_ml: 150, volume: .6,
      temperature_c: 80, ph: 7, contents: [{ formula: 'H2O', phase: 'l', mass_g: 150, moles: 150 / 18.015 }],
      substances: ['H2O'], hasGas: false, hasPrecipitate: false, isBoiling: false };
    app.setState({ vessels: { [vessel.id]: vessel }, vesselIds: [vessel.id], selectedVesselId: vessel.id,
      burners: {}, burnerIds: [], isSimulationPaused: true, timeScale: .1, moveMode: false, activeTool: 'none', language: 'vi' });
    window.probeContactAudit = { app, readSample, readInstrument, roots: _roots, id: vessel.id };
  });
  await page.getByRole('button', { name: 'Điều khiển dụng cụ', exact: true }).click();
  const panel = page.getByRole('complementary', { name: 'Điều khiển dụng cụ', exact: true });
  const checkPanel = async tool => {
    await page.waitForFunction(tool => {
      const a = window.probeContactAudit, read = a.read(), data = a.readInstrument(tool);
      const output = document.querySelector(`output[aria-label="Số đọc ${tool === 'thermometer' ? 'Nhiệt kế' : 'Máy đo pH'}"]`);
      return read && read.text === (tool === 'thermometer' ? `${data.value}°C` : `pH ${data.value}`)
        && output?.textContent === data.value;
    }, tool);
  };
  const reports = [];
  for (const tool of ['thermometer', 'ph_meter']) {
    await panel.getByLabel('Chọn dụng cụ', { exact: true }).selectOption(tool);
    await page.evaluate(tool => {
      const a = window.probeContactAudit;
      a.app.setState({ isSimulationPaused: true, activeTool: tool });
      a.read = () => {
        const scene = a.roots.get(document.querySelector('#manual-lab canvas'))?.store.getState().scene;
        const body = scene?.getObjectByName('tool-' + tool);
        const label = scene?.getObjectByName(tool === 'thermometer' ? 'thermometer-probe-reading' : 'ph-probe-reading');
        const status = scene?.getObjectByName(tool === 'thermometer' ? 'thermometer-probe-status' : 'ph-probe-status');
        const sample = a.readSample(a.app.getState().vessels[a.id]);
        const point = tool === 'thermometer' ? sample.thermometerPoint : sample.phPoint;
        return body && label && point ? { text: label.text, status: status?.text, panel: a.readInstrument(tool), distance: Math.hypot(body.position.x - point[0],
          body.position.y - point[1] - (tool === 'thermometer' ? .75 : .68), body.position.z - point[2]) } : null;
      };
    }, tool);
    await page.waitForFunction(() => {
      const reading = window.probeContactAudit.read();
      return reading?.distance > .4 && reading.status === 'Đang đưa vào mẫu';
    });
    const before = await page.evaluate(() => window.probeContactAudit.read());
    assert.equal(before.text, tool === 'thermometer' ? '25.0°C' : 'pH ---');
    await checkPanel(tool);
    assert.equal(before.panel.valid, false);
    await page.evaluate(() => window.probeContactAudit.app.setState({ isSimulationPaused: false, timeScale: .1 }));
    await page.waitForFunction(distance => {
      const reading = window.probeContactAudit.read();
      return reading?.distance < distance * .98 && reading.distance > .01;
    }, before.distance, { timeout: 30000 });
    await page.evaluate(() => window.probeContactAudit.app.setState({ isSimulationPaused: true }));
    await checkPanel(tool);
    const moving = await page.evaluate(() => window.probeContactAudit.read());
    assert.ok(moving.distance > .01);
    assert.equal(moving.text, before.text);
    assert.equal(moving.status, 'Đang đưa vào mẫu');
    await page.waitForTimeout(150);
    assert.deepEqual(await page.evaluate(() => window.probeContactAudit.read()), moving);
    await page.evaluate(() => window.probeContactAudit.app.setState({ isSimulationPaused: false, timeScale: 8 }));
    await page.waitForFunction(tool => {
      const reading = window.probeContactAudit.read();
      return reading?.distance < .01 && (tool === 'thermometer'
        ? Number.parseFloat(reading.text) > 40 : /^pH \d/.test(reading.text));
    }, tool, { timeout: 30000 });
    await page.evaluate(() => window.probeContactAudit.app.setState({ isSimulationPaused: true }));
    await checkPanel(tool);
    const immersed = await page.evaluate(() => window.probeContactAudit.read());
    assert.equal(immersed.status, tool === 'thermometer' ? 'Đang ổn định' : 'Đã ổn định');
    reports.push({ tool, before, moving, immersed });
  }
  await page.evaluate(() => {
    const a = window.probeContactAudit;
    a.app.setState(state => ({ vessels: { ...state.vessels, [a.id]: {
      ...state.vessels[a.id], rotationZ: .55,
    } } }));
  });
  await page.waitForFunction(() => window.probeContactAudit.read()?.text === 'pH ---');
  await page.evaluate(() => window.probeContactAudit.app.setState({ isSimulationPaused: false, timeScale: 8 }));
  await page.waitForFunction(() => {
    const reading = window.probeContactAudit.read();
    return reading?.distance < .01 && /^pH \d/.test(reading.text);
  });
  await page.evaluate(() => window.probeContactAudit.app.setState({ isSimulationPaused: true }));
  reports.push({ tool: 'ph_meter_tilted', immersed: await page.evaluate(() => window.probeContactAudit.read()) });
  await page.evaluate(() => window.probeContactAudit.app.setState({ language: 'en' }));
  await page.waitForFunction(() => window.probeContactAudit.read()?.status === 'Stable');
  await page.evaluate(() => {
    const a = window.probeContactAudit;
    a.app.setState(state => ({ vessels: { ...state.vessels, [a.id]: { ...state.vessels[a.id],
      contents: [{ formula: 'C6H14', phase: 'l', mass_g: 99, moles: 99 / 86.18 }], substances: ['C6H14'],
      phModel: undefined,
    } } }));
  });
  await page.waitForFunction(() => window.probeContactAudit.read()?.status === 'pH model unavailable');
  await checkPanel('ph_meter');
  assert.equal(await page.evaluate(() => window.probeContactAudit.read().panel.valid), false);
  await page.evaluate(() => window.probeContactAudit.app.setState({ activeTool: 'none' }));
  await page.waitForFunction(() => window.probeContactAudit.read()?.status === 'Probe outside sample');
  await checkPanel('ph_meter');
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(reports));
} finally {
  await browser.close();
}
