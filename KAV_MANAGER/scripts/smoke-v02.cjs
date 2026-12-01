const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { requestWorker } = require('../electron/remote.cjs');
const root = path.resolve(__dirname, '..'), artifacts = path.join(root, 'artifacts');
const env = { ...process.env }; delete env.ELECTRON_RUN_AS_NODE;
let app, worker; const errors = [];
async function invoke(page, action, payload = {}) { const response = await page.evaluate(({ action, payload }) => window.kav.invoke(action, payload), { action, payload }); assert.equal(response.ok, true, response.error); return response.data; }
(async () => {
  const executablePath = process.env.KAV_TEST_PACKAGED_EXE || require('electron');
  const baseArgs = process.env.KAV_TEST_PACKAGED_EXE ? [] : [root];
  app = await electron.launch({ executablePath, args: [...baseArgs, '--test-data=' + path.join(artifacts, 'v02-' + Date.now())], env });
  const page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.getByRole('heading', { name: 'Tổng quan', exact: true }).waitFor();
  const initial = await invoke(page, 'snapshot'); assert.equal(initial.settings.execution, 'rdp'); assert.equal(initial.settings.concurrency, 1);
  await page.getByRole('button', { name: 'Chrome Windows', exact: true }).click(); assert.equal((await invoke(page, 'snapshot')).settings.execution, 'local');
  await page.getByRole('button', { name: 'RDP', exact: true }).click(); assert.equal((await invoke(page, 'snapshot')).settings.execution, 'rdp');
  const repaired = await invoke(page, 'repairRdp');
  await invoke(page, 'settings', { execution: 'local' });
  const order = await invoke(page, 'createOrder', { username: 'v02_customer', password: 'TEST-ONLY', name: 'Nguyễn Minh Anh', services: ['FVD11', 'F11'], customPrice: 100000, paid: 60000, referrer: 'Bảo', team: 'Team Linh' });
  await invoke(page, 'payout', { id: order.id, type: 'team', amount: 10000 }); await invoke(page, 'expense', { amount: 5000, note: 'Điện máy / kiểm thử' });
  await page.getByRole('button', { name: 'Thu chi & chia sẻ', exact: true }).click(); await page.getByRole('heading', { name: 'Dòng tiền thu & chi' }).waitFor();
  assert.equal(await page.locator('.finance-metric').count(), 4); assert.equal(await page.locator('.transaction-amount').count(), 3);
  await page.screenshot({ path: path.join(artifacts, 'finance-v02.png'), fullPage: true });
  const csv = path.join(artifacts, 'finance-export-test.csv');
  await app.evaluate(({ dialog }, file) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: file }); }, csv);
  await invoke(page, 'exportFinance', { period: '30' }); const output = fs.readFileSync(csv, 'utf8'); assert.ok(output.includes('60000')); assert.ok(output.includes('-10000')); assert.ok(output.includes('-5000'));
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).click(); await page.getByRole('heading', { name: 'Tài khoản RDP tự động' }).waitFor();
  await page.screenshot({ path: path.join(artifacts, 'rdp-settings-v02.png'), fullPage: true });
  await page.setViewportSize({ width: 1100, height: 800 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const workerDir = path.join(artifacts, 'worker-background-' + Date.now());
  worker = await electron.launch({ executablePath, args: [...baseArgs, '--worker', '--background', '--worker-port=47936', '--test-data=' + workerDir], env });
  let ready; for (let i = 0; i < 30; i++) { const file = path.join(workerDir, 'worker-ready.json'); if (fs.existsSync(file)) { ready = JSON.parse(fs.readFileSync(file, 'utf8')); break; } await new Promise(resolve => setTimeout(resolve, 200)); }
  assert.ok(ready); const status = await requestWorker(ready, '/status'); assert.equal(status.activeSessions, 0);
  const metrics = await worker.evaluate(({ app, BrowserWindow }) => ({ windows: BrowserWindow.getAllWindows().length, rendererProcesses: app.getAppMetrics().filter(process => process.type === 'Tab').length }));
  assert.equal(metrics.windows, 0); assert.equal(metrics.rendererProcesses, 0);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ passed: true, directChromeMode: true, financeLedgerAndCsv: true, existingSelfSignedWorkerConnected: repaired.connected, backgroundWorkerWithoutRenderer: true, realRdpAccountsCreated: false, errors }));
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => { await worker?.close().catch(() => {}); await app?.close().catch(() => {}); });
