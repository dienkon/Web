import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { cpus, totalmem, platform, release } from 'node:os';
import { servePreview } from './preview.mjs';

const [file, channel = 'msedge'] = process.argv.slice(2);
if (!file) throw Error('Provide a JSON output path');
const server = createServer(servePreview).listen(0, '127.0.0.1');
await once(server, 'listening');
const baseURL = 'http://127.0.0.1:' + server.address().port;
const samples = {
  mode: 'headless browser, fresh context then reload, OS disk cache unchanged',
  cpu: cpus()[0].model, ramBytes: totalmem(), system: [platform(), release()], channel,
  starts: [], switches: [], errors: [],
};
const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length/2)];
let browser;
try {
  browser = await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader'] });
  samples.browser = browser.version();
  for (let run = 0; run < 5; run++) {
    const page = await browser.newPage({baseURL});
    try {
      for (const mode of ['fresh','reload']) {
        const start = performance.now();
        if (mode === 'fresh') await page.goto('/tien-ich/hoa-ly/tinh-ph/');
        else await page.reload();
        const input = page.locator('#ph-strong-c');
        await input.waitFor();
        const ready = performance.now();
        await input.fill('0.01');
        await page.locator('#strong button[data-action]').click();
        await page.locator('#res-strong').filter({hasText:'2.000'}).waitFor();
        samples.starts.push({run, mode, readyMs: ready-start, actionMs: performance.now()-ready});
      }
    } finally { await page.close(); }
  }
  const page = await browser.newPage({baseURL});
  page.on('pageerror', e => samples.errors.push(e.message));
  await page.addInitScript(() => {
    window.contextLosses = 0;
    document.addEventListener('webglcontextlost', () => window.contextLosses++, true);
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto('/tien-ich/cau-truc-3d/?compound=crystal-nacl');
  const tabs = page.getByRole('group', {name:'Cách biểu diễn cấu trúc'});
  const crystal = page.locator('.published-crystal [role=status][data-state=ready]');
  await crystal.waitFor();
  for (let i=0; i<10; i++) {
    const name = i % 2 ? 'Tinh thể' : 'Thành phần';
    const start = performance.now();
    const tab = tabs.getByRole('button',{name,exact:true});
    await tab.click();
    if (i % 2) await crystal.waitFor();
    else await page.locator('chem-structure-viewer .viewer-status').filter({hasText:'2 nguyên tử'}).waitFor();
    const switchMs = performance.now()-start;
    const frameTimesMs = await page.evaluate(async () => {
      const times = [];
      for (let k=0;k<13;k++) times.push(await new Promise(resolve => requestAnimationFrame(resolve)));
      return times.slice(1).map((time,k) => time-times[k]);
    });
    const {metrics} = await cdp.send('Performance.getMetrics');
    const memory = Object.fromEntries(metrics.filter(m =>
      ['Nodes','Documents','JSHeapUsedSize','JSEventListeners'].includes(m.name)
    ).map(m => [m.name,m.value]));
    const losses = await page.evaluate(() => window.contextLosses);
    samples.switches.push({i,name,switchMs,frameTimesMs,losses,...memory});
  }
  samples.mediansMs = {
    fresh: median(samples.starts.filter(s => s.mode==='fresh').map(s => s.readyMs)),
    reload: median(samples.starts.filter(s => s.mode==='reload').map(s => s.readyMs)),
    switch: median(samples.switches.map(s => s.switchMs)),
  };
  if (samples.errors.length || samples.switches.some(s => s.losses)) throw Error('Scene regression');
  samples.completed = true;
  console.log(samples.mediansMs);
} catch (e) {
  samples.errors.push(e.message);
  process.exitCode = 1;
  console.error(e.message);
} finally {
  await browser?.close();
  server.close();
  writeFileSync(file, JSON.stringify(samples,null,2)+'\n');
}
