// Run with Node 22 from ChemDex. Only the local fixture worker simulates a full disk.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { engine, options, recordBrowser } from './probe-engines.mjs';

const worker = await readFile(new URL('../../sw.js', import.meta.url), 'utf8');
const root = resolve('.cache');
const profile = await mkdtemp(join(root, 'offline-check-'));
const launch = () => engine.launchPersistentContext(profile, options);
const urls = ['/tool/', '/model.wasm', ...Array.from({length:18},(_,i) => '/chunk-' + i + '.js')];
const digest = createHash('sha256').update('A').digest('hex');
const bundle = {version:'A',bytes:urls.length,urls,checksums:Object.fromEntries(urls.map(p => [p,digest]))};
let limit = 0, requests = 0, scenario = 'interrupt';
let notifyPaused, releaseShared;
const server = createServer((req,res) => {
  if (scenario === 'offline') return res.destroy();
  res.setHeader('Cache-Control','no-store');
  if (req.url === '/sw.js') {
    res.setHeader('Content-Type','application/javascript');
    return res.end('self.bundle=' + JSON.stringify(bundle) + ';\n' +
      'const nativePut = Cache.prototype.put; Cache.prototype.put = async function(path,response) {' +
      'if (path === "/__tools_active__" && (await fetch("/quota")).status === 507) ' +
      'throw new DOMException("Simulated full disk","QuotaExceededError");' +
      'return nativePut.call(this,path,response); };\n' + worker);
  }
  if (req.url === '/quota') {
    res.statusCode = scenario === 'quota' ? 507 : 200;
    return res.end();
  }
  if (!urls.includes(req.url)) {
    res.setHeader('Content-Type','text/html');
    return res.end('<title>Fixture</title>');
  }
  requests++;
  if (scenario === 'interrupt' && requests > limit) return res.destroy();
  if (scenario === 'shared' && req.url === '/tool/') {
    releaseShared = () => {
      res.setHeader('Content-Type','text/html');
      res.end('A');
    };
    notifyPaused();
    return;
  }
  if (scenario === 'pause') {
    notifyPaused();
    return;
  }
  const html = req.url === '/tool/' || (req.url === '/model.wasm' && scenario === 'wrong-type');
  res.setHeader('Content-Type',html ? 'text/html' : 'application/octet-stream');
  res.end('A');
});

function message(page, action) {
  return page.evaluate(action => new Promise((resolve,reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => reject(Error('Missing ' + action + ' result')),30000);
    channel.port1.onmessage = ({data}) => {
      if ('progress' in data) return;
      clearTimeout(timer);
      channel.port1.close();
      resolve(data);
    };
    navigator.serviceWorker.controller.postMessage(action,[channel.port2]);
  }), action);
}

server.listen(0,'127.0.0.1');
let context;
try {
  await once(server,'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  context = await launch();
  recordBrowser(context.browser());
  const page = await context.newPage();
  await page.goto(origin);
  await page.evaluate(async () => {
    localStorage.setItem('lesson','unfinished');
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  const download = () => message(page,'tools-download');
  const notReady = async () => assert.equal((await message(page,'tools-status')).ready,false);
  for (limit of [0,10,19]) {
    await page.evaluate(() => caches.delete('chemdex-tools-A'));
    requests = 0;
    assert.ok((await download()).error);
    await notReady();
    const count = await page.evaluate(async () => (await (await caches.open('chemdex-tools-A')).keys()).length);
    assert.equal(count,limit);
    console.log('PASS interrupted at',count,'of',urls.length);
  }
  scenario = 'pause';
  const paused = new Promise(resolve => {notifyPaused = resolve;});
  const pending = download();
  await Promise.race([paused,pending.then(() => {throw Error('Expected a pending request');})]);
  await page.evaluate(() => navigator.serviceWorker.controller.postMessage('tools-cancel'));
  assert.equal((await pending).cancelled,true);
  await notReady();
  await page.evaluate(async () => (await caches.open('chemdex-tools-A')).delete('/model.wasm'));
  scenario = 'wrong-type';
  assert.ok((await download()).error);
  await notReady();
  scenario = 'quota';
  assert.match((await download()).error,/QuotaExceededError/);
  await notReady();
  assert.equal(await page.evaluate(() => localStorage.getItem('lesson')),'unfinished');
  scenario = 'ok';
  requests = 0;
  assert.equal((await download()).ready,true);
  assert.equal(requests,0);
  console.log('PASS cancel, incorrect MIME, simulated quota failure and repair without refetch');
  // Force exactly one missing file. The initiating tab should be disposable
  // once a second client has subscribed to the in-flight repair.
  assert.equal(await page.evaluate(async () =>
    (await caches.open('chemdex-tools-A')).delete('/tool/')), true);
  const initiator = await context.newPage();
  await initiator.goto(origin);
  await initiator.waitForFunction(() => !!navigator.serviceWorker.controller);
  scenario = 'shared';
  const held = new Promise(resolve => { notifyPaused = resolve; });
  await initiator.evaluate(() => {
    const channel = new MessageChannel();
    navigator.serviceWorker.controller.postMessage('tools-download',[channel.port2]);
  });
  let deadline;
  try {
    await Promise.race([held,new Promise((_,reject) => {
      deadline = setTimeout(() => reject(Error('Expected repair to start')),30000);
    })]);
  } finally {
    clearTimeout(deadline);
  }
  const survivor = download();
  // Both messages from this client are delivered in order. The status
  // reply confirms the transfer is still pending before closing the tab.
  await notReady();
  await initiator.close();
  releaseShared();
  assert.equal((await survivor).ready,true);
  assert.equal(requests,1);
  assert.equal(await page.evaluate(() => localStorage.getItem('lesson')),'unfinished');
  console.log('PASS closing the initiating tab during a shared single-file repair');
  await context.close();
  scenario = 'offline';
  context = await launch();
  await context.setOffline(true);
  const offline = await context.newPage();
  for (const path of ['/tool/index.html?formula=NaCl','/tool/?formula=NaCl']) {
    const response = await offline.goto(origin + path);
    assert.ok(response.fromServiceWorker(),path);
    assert.equal(await offline.locator('body').innerText(),'A');
    assert.equal(new URL(offline.url()).searchParams.get('formula'),'NaCl');
  }
  assert.equal(await offline.evaluate(() => localStorage.getItem('lesson')),'unfinished');
  console.log('PASS restart while offline, index alias, query and retained progress');
} finally {
  await context?.close();
  server.close();
  server.closeAllConnections();
  if (profile.startsWith(join(root,'offline-check-')))
    await rm(profile,{recursive:true,force:true,maxRetries:3});
}
