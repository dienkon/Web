import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const id = process.argv[2] ?? 'fe_cl2_burn';
if (!/^[a-z0-9_]+$/.test(id)) throw new Error('Invalid demo id');
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true,
  args: ['--enable-webgl', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 810 } });
  page.setDefaultTimeout(90_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('chemdex_lab_interactive_tour_v2',
    JSON.stringify({ index: 0, completed: true, done: [], vesselId: null })));
  await page.goto((process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6767/') + '?mode=auto',
    { waitUntil: 'domcontentloaded' });
  const button = name => page.getByRole('button', { name, exact: true });
  await button('Chọn phản ứng').click();
  await page.locator('[data-tour-reaction="' + id + '"]').click();
  await page.getByLabel('Tốc độ tự động').selectOption(process.env.LAB_MOVIE_SPEED || '4');
  await button('Tạm dừng tự động').click();
  const narrated = process.env.LAB_MOVIE_SILENT !== '1';
  const checkbox = page.getByRole('checkbox', { name: 'Lời bình' });
  assert.ok(await checkbox.isChecked());
  if (!narrated) await checkbox.uncheck();
  const paused = page.locator('[data-auto-paused="true"]');
  await paused.waitFor();
  const before = await paused.getAttribute('data-auto-elapsed');
  const verifyPaused = async () => {
    await page.locator('dialog[open]').waitFor({ state: 'detached' });
    await page.waitForTimeout(500);
    assert.equal(await paused.getAttribute('data-auto-elapsed'), before);
  };
  await button('Xuất MP4').click();
  await page.getByText('Hủy xuất', {exact:true}).waitFor();
  await button('Hủy xuất').click();
  await verifyPaused();
  const pending = page.waitForEvent('download', { timeout: 480_000 });
  await button('Xuất MP4').click();
  await page.waitForTimeout(1700);
  const download = await Promise.race([pending, page.getByRole('dialog').getByRole('button',{name:'Đóng',exact:true})
    .waitFor({timeout:480000}).then(async()=>{throw Error(await page.getByRole('status').last().innerText());})]);
  assert.equal(download.suggestedFilename(), 'ChemDex-' + id + '-1080p.mp4');
  assert.equal(await download.failure(), null);
  const meta = await page.evaluate(async () => {
    const video = document.createElement('video');
    video.src = document.querySelector('dialog a').href;
    await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = reject; });
    const canvas = document.createElement('canvas');
    canvas.width = 128; canvas.height = 72;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const samples = [];
    for (const fraction of [0.1, 0.5, 0.7, 0.94]) {
      video.currentTime = video.duration * fraction;
      await new Promise((resolve, reject) => { video.onseeked = resolve; video.onerror = reject; });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const pixels = new Uint32Array(ctx.getImageData(16, 14, 96, 44).data.buffer);
      samples.push(new Set(pixels).size);
    }
    return { width: video.videoWidth, height: video.videoHeight, seconds: video.duration, samples };
  });
  assert.equal(meta.width, 1920);
  assert.equal(meta.height, 1080);
  assert.ok(meta.seconds > 7 && meta.samples.every(n => n > 32) && new Set(meta.samples).size > 1);
  meta.audio = await page.evaluate(async () => {
    const data = await (await fetch(document.querySelector('dialog a').href)).arrayBuffer();
    const context = new OfflineAudioContext(1, 1, 48000);
    const buffer = await context.decodeAudioData(data).catch(()=>null);
    if (!buffer) return null;
    const pcm=buffer.getChannelData(0);
    let power=0, peak=0, active=0;
    for (const n of pcm) {power+=n*n;peak=Math.max(peak,Math.abs(n));if(Math.abs(n)>.01)active++;}
    return {seconds:buffer.duration,peak,rms:Math.sqrt(power/pcm.length),active:active/48000};
  });
  if(narrated){
    assert.ok(meta.audio && meta.audio.active>1,JSON.stringify(meta));
    assert.ok(Math.abs(meta.audio.seconds-meta.seconds)<.15);
  } else assert.equal(meta.audio,null);
  if (process.env.LAB_AUDIT_OUTPUT) {
    const data = await page.evaluate(async () => {
      const blob = await (await fetch(document.querySelector('dialog a').href)).blob();
      const reader = new FileReader();
      return new Promise((resolve, reject) => {
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject; reader.readAsDataURL(blob);
      });
    });
    mkdirSync(process.env.LAB_AUDIT_OUTPUT, { recursive: true });
    writeFileSync(process.env.LAB_AUDIT_OUTPUT + '/' + download.suggestedFilename(), Buffer.from(data, 'base64'));
  }
  await button('Đóng xuất video').click();
  await verifyPaused();
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(meta));
} finally {
  await browser.close();
}
