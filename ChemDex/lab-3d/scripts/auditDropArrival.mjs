import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { prepareLabAuditSession } from './fixtures/labAuditSession.mjs';
const out = process.env.LAB_AUDIT_OUTPUT ?? 'artifacts/drop-arrival';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' && /shader|TypeError|WebGL/i.test(m.text())) errors.push(m.text());
});
await prepareLabAuditSession(page);
page.setDefaultTimeout(90000);
await page.addInitScript(() => performance.setResourceTimingBufferSize(8000));
const pictures = {};
const snap = async (name) => {
  pictures[name] = await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 });
  console.log(name);
};
try {
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6803/', { waitUntil: 'domcontentloaded' });
  await page.locator('#manual-lab canvas').waitFor();
  await page.evaluate(async () => {
    const load = (pattern) =>
      import(
        performance
          .getEntriesByType('resource')
          .map((r) => r.name)
          .findLast((n) => pattern.test(n))
      );
    const { useAppStore: app } = await load(/\/useAppStore\.ts(?:\?|$)/);
    const { useInstrumentStore: instruments, inFlightTint } = await load(/\/instrumentState\.ts(?:\?|$)/);
    const { alignSelectedVessel } = await load(/\/instrumentOperations\.ts(?:\?|$)/);
    const get = app.getState;
    const id = 'flask_1';
    get().setupExperimentPreset('acid_base_titration');
    get().setSimulationPaused(false);
    get().setTimeScale(1);
    await get().mixSubstances(id, 'Phenolphthalein', 0.1);
    if (!alignSelectedVessel('burette').ok) throw Error('align');
    const b = get().burette,
      [x, y, z] = b.position;
    app.setState({ burette: { ...b, position: [x + 0.05, y, z] } });
    get().focusVessel(id, true);
    const { _roots } = await load(/@react-three_fiber\.js(?:\?|$)/);
    const { Vector3 } = await load(/\/three\.js(?:\?|$)/);
    const project = (point) => {
      const canvas = document.querySelector('#manual-lab canvas');
      const { camera } = _roots.get(canvas).store.getState();
      const pos = new Vector3(...point).project(camera);
      const rect = canvas.getBoundingClientRect();
      return [rect.left + ((1 + pos.x) * rect.width) / 2, rect.top + ((1 - pos.y) * rect.height) / 2];
    };
    window.audit = { get, instruments, id, project, inFlightTint, current: () => get().vessels[id] };
  });
  await page.waitForFunction(() => !(window.audit.current().recentPourContact?.remaining_s > 0));
  await page.waitForTimeout(1600);
  await snap('before');
  const flight = await page.evaluate(() => {
    const { get, id, current, instruments, inFlightTint } = window.audit;
    get().setTimeScale(0.1);
    get().dispenseBuretteDrop(id);
    const r = structuredClone(instruments.getState().burettePresentations[0]);
    if (!r) throw Error('no drop');
    return {
      duration: r.flight.flightTime,
      world: r.surface,
      before: inFlightTint(id, r.epoch),
      early: !!current().recentPourContact?.impactId,
    };
  });
  console.log(flight);
  assert.ok(flight.duration > 0 && !flight.early && flight.before);
  await page.waitForFunction(() => !!window.audit.current().recentPourContact?.impactId);
  await page.waitForFunction(() => {
    const c = window.audit.current().recentPourContact;
    return c.duration_s - c.remaining_s >= 0.18;
  });
  const impact = await page.evaluate(() => {
    const { current, get } = window.audit;
    get().setSimulationPaused(true);
    const v = current();
    return { ph: v.ph, tint: v.liquidColor, ...v.recentPourContact };
  });
  console.log(impact);
  assert.equal(impact.color, '#ec4899');
  assert.ok(impact.ph < 3 && impact.remaining_s > 0 && Math.abs(impact.point[0]) > 0.01);
  await snap('contact');
  const paused = await page.evaluate(() => window.audit.current().recentPourContact.remaining_s);
  assert.equal(paused, impact.remaining_s);
  await page.evaluate(() => {
    const { get } = window.audit;
    get().setTimeScale(1);
    get().setSimulationPaused(false);
  });
  await page.waitForFunction(() => window.audit.current().recentPourContact.remaining_s === 0);
  await page.waitForTimeout(3500);
  await snap('mixed');
  // Test what reached the screen, not just the optical state. Locate the
  // magenta pixels against the projected collision point and check decay.
  const measurements = {};
  for (const [name, bytes] of Object.entries(pictures)) {
    measurements[name] = await page.evaluate(
      async ({ data, point }) => {
        const [x, y] = window.audit.project(point);
        const img = new Image();
        img.src = 'data:image/jpeg;base64,' + data;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const size = 128;
        const pixels = ctx.getImageData(Math.round(x) - 64, Math.round(y) - 64, size, size).data;
        let count = 0,
          dx = 0,
          dy = 0,
          peak = 0;
        for (let p = 0; p < pixels.length; p += 4) {
          const signal = pixels[p] - pixels[p + 1];
          peak = Math.max(peak, signal);
          if (signal < 28 || pixels[p + 2] < pixels[p + 1] + 6) continue;
          count++;
          dx += ((p / 4) % size) - 64;
          dy += Math.floor(p / 4 / size) - 64;
        }
        return { x, y, count, peak, error_px: count ? Math.hypot(dx, dy) / count : null };
      },
      { data: bytes.toString('base64'), point: flight.world },
    );
  }
  console.log(measurements);
  assert.ok(measurements.contact.count > 40);
  assert.ok(measurements.contact.error_px < 12);
  assert.ok(measurements.before.count < measurements.contact.count * 0.1);
  assert.ok(measurements.mixed.count < measurements.contact.count * 0.1);
  assert.deepEqual(errors, []);
  writeFileSync(out + '/arrival.json', JSON.stringify({ flight, impact, paused, measurements, errors }, null, 2));
  const gallery = [
    ['before', 'Trước khi nhỏ', 'Mẫu acid có phenolphthalein vẫn trong.'],
    ['contact', 'Khi giọt chạm', 'Một vùng nhỏ chuyển hồng ngay dưới đầu buret.'],
    ['mixed', 'Sau khi trộn', 'Vệt hồng tan đi vì mẫu vẫn dư acid.'],
  ].map(([name,title,detail])=>`<figure><a href="${name}.jpg"><img alt="${title}" src="${name}.jpg"></a><figcaption><strong>${title}</strong><p>${detail}</p><small>${measurements[name].count} pixel hồng trong vùng đo</small></figcaption></figure>`).join('');
  writeFileSync(out+'/index.html',`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ChemDex · Quan sát giọt chuẩn độ</title>
<style>
body{max-width:1500px;margin:auto;padding:5vh 4%;background:#eff5f4;font:16px/1.5 system-ui,sans-serif;color:#15353b}
h1{font-size:clamp(28px,3vw,48px);line-height:1.12;letter-spacing:-.045em;margin:.6em 0}
article{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin:32px 0}
figure{margin:0;overflow:hidden;border-radius:14px;background:white}
img{width:100%;display:block;cursor:zoom-in}
figcaption{padding:20px}p{max-width:850px;margin:6px 0 16px}strong{font-size:20px}
a,small{color:#006e67;font-weight:650}header{color:#057469;letter-spacing:.13em;font-size:13px;font-weight:bold}
@media(max-width:940px){article{grid-template-columns:1fr}} </style>
<header>CHEMDEX / BÀN THAO TÁC 3D</header>
<h1>Vì sao màu hồng vừa hiện đã tan?</h1>
<p>Ngay khi giọt NaOH chạm dung dịch, môi trường ở điểm rơi có tính kiềm. Khi giọt phân tán, lượng acid còn dư làm màu hồng biến mất. pH toàn bình lúc quan sát là ${impact.ph.toFixed(2).replace('.',',')}.</p>
<article>${gallery}</article>
<p>Chọn ảnh để phóng to. Ảnh chụp từ Chrome ở tốc độ 0,1× khi giọt rơi. Vùng đo 128 × 128 pixel nằm quanh vị trí va chạm dự kiến. Tâm vùng hồng lệch ${measurements.contact.error_px.toFixed(2).replace('.',',')} pixel trong ảnh 1280 × 820. Phép đo kiểm tra hình ảnh mô phỏng.</p>
<a href="arrival.json">Xem số liệu kiểm tra</a> · <a href="https://commons.wikimedia.org/wiki/File:Titration.webm">Xem phim chuẩn độ để đối chiếu</a></html>`);
  console.log('PASS');
} catch (e) {
  console.log(errors);
  await snap('error');
  throw e;
} finally {
  await browser.close();
}
