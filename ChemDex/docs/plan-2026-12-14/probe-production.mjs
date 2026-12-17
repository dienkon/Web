// Serve the actual dist tree, close the server, then reopen a separate browser process.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { servePreview } from '../../scripts/preview.mjs';
import { checkOfflineTools, prepareOfflineTools } from '../../tests/browser/offline-journey.mjs';
import { engine, options, recordBrowser } from './probe-engines.mjs';

const profile = await mkdtemp(resolve('.cache','real-'));
const server = createServer(servePreview).listen(0,'127.0.0.1');
await once(server,'listening');
const baseURL = 'http://127.0.0.1:' + server.address().port;
const launch = () => engine.launchPersistentContext(profile,{...options,baseURL});
let context;
try {
  context = await launch();
  recordBrowser(context.browser());
  const page = await context.newPage();
  const start = performance.now();
  const {bytes} = await prepareOfflineTools(page, (done,total) => {
    if (done % 50 === 0) console.log('verified',done,total,Math.round(performance.now()-start));
  });
  await page.evaluate(() => localStorage.setItem('lesson','unfinished'));
  console.log('verified bytes', bytes);
  console.log('download ms',Math.round(performance.now()-start));
  const status = await page.evaluate(async () => {
    const metadata = await caches.open('chemdex-package-state');
    const {name,urls} = await (await metadata.match('/__tools_active__')).json();
    return {name,urls:urls.length,cacheKeys:(await (await caches.open(name)).keys()).length};
  });
  console.log(status);
  assert.equal(status.urls+1,status.cacheKeys);
  await context.close();
  server.close();
  server.closeAllConnections();
  context = await launch();
  await context.setOffline(true);
  const offline = await context.newPage();
  const errors = [];
  offline.on('pageerror', e => errors.push(e.message));
  const response = await offline.goto('/tien-ich/');
  assert.ok(response.fromServiceWorker());
  assert.equal(await offline.evaluate(() => localStorage.getItem('lesson')),'unfinished');
  await checkOfflineTools(offline,errors);
  console.log('PASS restart with local server stopped, 22 utilities, viewer, OCR and manual correction');
} finally {
  await context?.close();
  if (server.listening) { server.close(); server.closeAllConnections(); }
  await rm(profile,{recursive:true,force:true,maxRetries:3});
}
