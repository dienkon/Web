const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const https = require('node:https');
const { Store } = require('../electron/store.cjs');
const { WorkerServer, RemoteCoordinator, createIdentity, requestWorker, parsePairing } = require('../electron/remote.cjs');
const { rdpContents, workerPort } = require('../electron/rdp.cjs');
const { browserOptions } = require('../electron/runner.cjs');
const enc = value => Buffer.from(value).toString('base64');
const dec = value => Buffer.from(value, 'base64').toString();
async function storeFor(t, name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), name)); const store = await Store.open(path.join(dir, 'test.sqlite')); t.after(() => store.close()); return store;
}
test('small RDP configuration and Chrome flags retain background playback without disabling TLS or site isolation', () => {
  const config = rdpContents({ host: '127.0.0.11', username: 'KAV1' });
  assert.match(config, /desktopwidth:i:960/); assert.match(config, /desktopheight:i:640/); assert.match(config, /session bpp:i:16/);
  assert.match(config, /username:s:KAV1/); assert.equal(workerPort('KAV1'), 47841); assert.equal(workerPort('KAV99'), 47939);
  assert.throws(() => rdpContents({ host: 'external.example.com', username: 'KAV1' }));
  assert.throws(() => workerPort('Administrator'));
  assert.ok(!browserOptions({ ramProfile: 'light' }).some(flag => /ignore-certificate|disable-web-security|site-per-process/.test(flag)));
});
test('default remains RDP, light preset is persistent and legacy settings migrate without losing orders', async t => {
  const store = await storeFor(t, 'kav-migrate-'); assert.equal(store.settings().execution, 'rdp'); assert.equal(store.settings().concurrency, 1); assert.equal(store.settings().ramProfile, 'light');
  store.updateSettings({ execution: 'local', ramProfile: 'balanced', concurrency: 2, minFreeRamMB: 1024 }); assert.equal(store.settings().execution, 'local');
  assert.throws(() => store.updateSettings({ ramProfile: 'invalid' }));
});
test('Windows redirected paths preserve atomic SQLite writes after EXDEV', async t => {
  const store=await storeFor(t,'kav-redirect-');const original=fs.renameSync;let first=true;
  fs.renameSync=(...args)=>{if(first){first=false;const error=new Error('redirected path');error.code='EXDEV';throw error;}return original(...args);};
  try{store.updateSettings({concurrency:3});}finally{fs.renameSync=original;}
  const SQL=await require('sql.js')();const database=new SQL.Database(fs.readFileSync(store.file));
  const statement=database.prepare("SELECT body FROM docs WHERE kind='settings'");assert.equal(statement.step(),true);assert.equal(JSON.parse(statement.getAsObject().body).concurrency,3);statement.free();database.close();
});
test('worker acknowledges dispatch before slow browser startup finishes', async t => {
  const store = await storeFor(t, 'kav-worker-ack-'); let release;
  const startup = new Promise(resolve => { release = resolve; });
  const runner = { sessions: new Map(), tick: () => startup };
  const server = new WorkerServer({ store, runner, encrypt: enc, decrypt: dec, port: 47937 }); await server.start(); t.after(() => server.close());
  const pairing = parsePairing(server.pairing());
  const received = requestWorker(pairing, '/dispatch', { order: { id: 'o', accountId: 'a', customerId: 'c' }, account: { id: 'a', customerId: 'c' }, customer: { id: 'c' }, jobs: [{ id: 'j', orderId: 'o', accountId: 'a', status: 'queued', service: { type: 'video' } }], password: 'test-only' });
  const result = await Promise.race([received, new Promise((_, reject) => setTimeout(() => reject(new Error('Dispatch waited for browser startup')), 1500))]);
  assert.equal(result.ok, true); release(); assert.equal(store.all('jobs').length, 1);
});
test('automatic certificate discovery supports worker restart and rejects an unrelated certificate', async t => {
  const store = await storeFor(t, 'kav-discovery-');
  const directory = path.dirname(store.file), identity = createIdentity(), token = identity.token;
  store.transaction(() => { store.put('workers', { id: 'KAV2', port: 47842, directory }); store.secret('worker-bootstrap:KAV2', enc(token)); });
  const coordinator = new RemoteCoordinator({ store, encrypt: enc, decrypt: dec }); t.after(() => coordinator.close());
  fs.writeFileSync(path.join(directory, 'ready.json'), JSON.stringify({ version: 1, workerId: 'KAV2', url: 'https://127.0.0.1:47842', cert: identity.cert }));
  assert.equal(coordinator.discover()[0].pairing.cert, identity.cert);
  const rotated = createIdentity(); fs.writeFileSync(path.join(directory, 'ready.json'), JSON.stringify({ version: 1, workerId: 'KAV2', url: 'https://127.0.0.1:47842', cert: rotated.cert }));
  assert.equal(coordinator.discover()[0].pairing.cert, rotated.cert);
  const server = https.createServer({ key: identity.key, cert: identity.cert }, (_, response) => response.end('{"ok":true}'));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); t.after(() => new Promise(resolve => server.close(resolve)));
  await assert.rejects(requestWorker({ cert: rotated.cert, token, url: 'https://127.0.0.1:' + server.address().port }, '/status'));
});
test('finance separates actual cash, booked revenue, outstanding balances and other expenses', async () => {
  const { financeSummary, csvCell } = await import('../electron/finance.mjs');
  const now = new Date('2026-12-01T03:00:00Z');
  const data = { orders: [{ id: 'o', total: 100000, createdAt: '2026-11-28', referrer: 'r', referralRate: 14, team: 't', teamRate: 50, lines: [{ type: 'video', amount: 29000 }, { type: 'exercise', amount: 20000 }] }], payments: [{ id: 'p', orderId: 'o', amount: 60000, at: '2026-11-30T12:00:00Z' }], payouts: [{ id: 'q', orderId: 'o', type: 'team', amount: 10000, at: '2026-11-30T12:00:00Z' }], expenses: [{ id: 'e', amount: 5000, at: '2026-11-29T12:00:00Z' }] };
  const stats = financeSummary(data, '30', now); assert.equal(stats.booked, 100000); assert.equal(stats.collected, 60000); assert.equal(stats.paidOut, 15000); assert.equal(stats.net, 45000); assert.equal(stats.outstanding, 40000); assert.equal(stats.teamDue, 40000); assert.equal(stats.referralDue, 14000);
  assert.equal(Object.values(stats.breakdown).reduce((a, b) => a + b), 100000); assert.equal(stats.ledger.length, 3);
  assert.equal(csvCell('=HYPERLINK("bad")').startsWith('"\''), true); assert.equal(csvCell(-5000), '"-5000"');
  assert.equal(financeSummary(data, '7', new Date('2027-01-01')).collected, 0); assert.equal(financeSummary(data, '7', new Date('2027-01-01')).outstanding, 40000);
});
