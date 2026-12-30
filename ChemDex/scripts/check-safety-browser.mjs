import { createServer as http } from 'node:http';
import { createServer as vite } from 'vite';
import { once } from 'node:events';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { servePreview } from './preview.mjs';
const selected = new Set(process.argv.slice(3));
const enabled = name => !selected.size || selected.has(name);

const root = fileURLToPath(new URL('../lab-safety/', import.meta.url));
const channel = process.argv[2] || (process.platform === 'win32' ? 'msedge' : 'chrome');
const drivers = ['public-assets','navigation','practical','advanced-practice','academy','integrated'];
for (const name of selected) if (!drivers.includes(name)) throw Error('Unknown check ' + name);
const out = resolve('.cache/safety-browser');
await mkdir(out, {recursive: true});
const report = await mkdtemp(join(out,'run-'));
await mkdir(join(report,'docs/academy-upgrade'), {recursive:true});
console.log('Reports', report);
async function listen(server) {
  server.listen(0,'127.0.0.1');
  await once(server, 'listening');
  return server.address().port;
}
async function run(name, cwd, env) {
  const child = spawn(process.execPath, [join(root,'scripts', 'test-'+name+'-browser.mjs')], {
    cwd, env: {...process.env, BROWSER_CHANNEL:channel, ...env}, stdio:'inherit', windowsHide:true,
  });
  const [code] = await once(child,'exit');
  console.log(code === 0 ? 'PASS' : 'FAIL',name);
  if (code !== 0) process.exitCode = 1;
}

// This driver serves the production build at two different prefixes.
if (enabled('public-assets')) await run('public-assets',root,{});

async function runWithBrowser(name, appUrl) {
  const reservation = http();
  const port = await listen(reservation);
  await new Promise(resolve => reservation.close(resolve));
  const browser = await chromium.launch({channel, headless:true,
    args:['--remote-debugging-port='+port,'--remote-debugging-address=127.0.0.1','--enable-unsafe-swiftshader']});
  try {
    await run(name,report,{P0_CDP_ORIGIN:'http://127.0.0.1:'+port,
      P0_APP_URL:appUrl});
  } finally { await browser.close(); }
}

if (enabled('integrated')) {
  const server = http(servePreview);
  const port = await listen(server);
  try {
    await runWithBrowser('integrated', 'http://127.0.0.1:' + port + '/lab-safety/');
  } finally { server.close(); }
}
if (!drivers.some(name => !['public-assets','integrated'].includes(name) && enabled(name))) process.exit(process.exitCode ?? 0);

// These drivers import TypeScript stores directly. Use a fresh browser and a
// private development server so no existing browser data or reports are used.
const dev = await vite({root, optimizeDeps:{ entries:['index.source.html'] }, cacheDir:join(root,'node_modules/.vite/safety-browser'), server:{host:'127.0.0.1',port:0,open:false},logLevel:'error'});
try {
  await dev.listen();
  // Compile the initial module graph once, before timing learner interactions.
  const warm = await chromium.launch({channel, headless:true});
  try {
    const page = await warm.newPage();
    page.on('pageerror', error => console.error(error.message));
    await page.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, route => route.abort());
    await page.goto(dev.resolvedUrls.local[0], {waitUntil:'domcontentloaded',timeout:120000});
    await page.locator('.start-shell').waitFor({timeout:120000});
  } finally { await warm.close(); }
  if (enabled('navigation')) await run('navigation',root,{P0_APP_URL:dev.resolvedUrls.local[0]});
  for (const name of ['practical','advanced-practice','academy']) {
    if (!enabled(name)) continue;
    await runWithBrowser(name, dev.resolvedUrls.local[0]+'?debug=1');
  }
} finally { await dev.close(); }
