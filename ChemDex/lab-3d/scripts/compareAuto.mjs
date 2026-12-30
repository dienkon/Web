import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { createServer } from 'vite';

const dir = process.env.AUDIT_DIR || '../outputs/visual343/auto';
fs.mkdirSync(dir, { recursive: true });
const server = await createServer({
  server: {
    port: +(process.env.AUDIT_PORT || 6807),
    strictPort: true,
    host: '127.0.0.1',
    hmr: false,
    watch: null,
  },
});
await server.listen();
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    '--use-angle=d3d11',
    '--enable-webgl',
    '--enable-unsafe-swiftshader',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
});
async function init() {
  const page = await browser.newPage({ viewport: { width: 460, height: 330 } });
  page.on('pageerror', (e) => console.error('ERROR', e.message.slice(0, 250)));
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 210));
  });
  await page.route('**/src/main.tsx', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: "import('/scripts/compareAuto.tsx').then(m=>window.driver=m)",
    }),
  );
  await page.goto('http://127.0.0.1:' + server.config.server.port + '/', {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForFunction(() => window.driver !== undefined, null, { timeout: 90000 });
  const catalog = await page.evaluate(() => window.driver.catalog);
  fs.writeFileSync(dir + '/catalog.json', JSON.stringify(catalog, null, 1));
  return [page, catalog];
}
try {
  const [page, cat] = await init();
  const only = process.argv.slice(2);
  const queue = (only.length ? only : cat.map((c) => c.id)).filter(
    (id) => only.length || !fs.existsSync(dir + '/' + id + '.json'),
  );
  if (process.env.REVERSE) queue.reverse();
  console.log('queue', queue.length);
  async function work(p) {
    let runs = 0;
    while (queue.length) {
      if (++runs > 65) {
        await p.close();
        [p] = await init();
        runs = 1;
      }
      const id = queue.shift(),
        start = Date.now();
      if (!only.length && fs.existsSync(dir + '/' + id + '.json')) continue;
      try {
        const data = await p.evaluate(
          (id) =>
            Promise.race([
              window.driver.run(id),
              new Promise((_, r) => setTimeout(() => r(Error('timeout')), 180000)),
            ]),
          id,
        );
        data.forEach((f, i) => {
          fs.writeFileSync(dir + '/' + id + '-' + i + '.jpg', Buffer.from(f.image, 'base64'));
          delete f.image;
        });
        fs.writeFileSync(dir + '/' + id + '.json', JSON.stringify(data));
        console.log(
          id,
          Date.now() - start,
          data.map((f) => f.phase).join(','),
          data.at(-1).f.toFixed(3),
          queue.length,
        );
      } catch (e) {
        console.error(id, e.message.slice(0, 300));
        await p.close();
        [p] = await init();
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(queue.length, +(process.env.AUDIT_JOBS || 1)) }, async (_, i) =>
      work(i ? (await init())[0] : page),
    ),
  );
} finally {
  await browser.close();
  await server.close();
}
