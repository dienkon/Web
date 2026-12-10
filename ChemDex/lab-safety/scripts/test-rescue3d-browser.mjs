import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';

const dist = path.resolve('dist');
const outDir = path.resolve('.browser-review/rescue3d-tests');
await mkdir(outDir, { recursive: true });

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.webmanifest': 'application/manifest+json',
};

const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (!pathname.startsWith('/lab-safety/')) {
      res.writeHead(404).end();
      return;
    }
    const relative = decodeURIComponent(pathname.slice('/lab-safety/'.length)) || 'index.source.html';
    const file = path.resolve(dist, relative);
    if (!file.startsWith(dist + path.sep)) {
      res.writeHead(404).end();
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(file)] ?? 'application/octet-stream',
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL ?? 'chrome',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];

  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  await page.route(/https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
    route.fulfill({ body: '', contentType: 'text/css' })
  );

  // 1. Open StartScreen with ?debug=1 and click Mode 2 button
  await page.goto(`${origin}/lab-safety/?debug=1`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-open-rescue3d]').waitFor({ timeout: 15000 });
  await page.locator('[data-open-rescue3d]').click();

  await page.locator('[data-rescue-3d="true"]').waitFor({ timeout: 15000 });
  await page.locator('[data-rescue-start]').waitFor({ timeout: 15000 });
  await page.waitForFunction(() => {
    const c = document.querySelector('[data-rescue-3d="true"] canvas');
    return Boolean(c && c.width > 0 && c.height > 0 && window.__RESCUE3D_STORE__ && window.__RESCUE3D_AVATAR__);
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(outDir, '01-briefing.png') });

  // 2. Start Mission 1 (Ethanol Fire) in First-Person view
  await page.locator('[data-rescue-start]').click();
  await page.waitForTimeout(700);

  const fpsCheck = await page.evaluate(() => {
    const s = window.__RESCUE3D_STORE__.getState();
    return {
      phase: s.phase,
      cameraMode: s.cameraMode,
      carriedTool: s.carriedTool,
      hasPPE: s.hasPPE,
    };
  });
  assert.equal(fpsCheck.phase, 'playing');
  assert.equal(fpsCheck.cameraMode, 'fps');
  assert.equal(fpsCheck.carriedTool, null);
  await page.screenshot({ path: path.join(outDir, '02-fps-mission1-barehands.png') });

  // 3. Equip PPE + CO2 Extinguisher, aim at Ethanol Fire on NW Bench 1, and discharge stream!
  await page.evaluate(() => {
    const s = window.__RESCUE3D_STORE__.getState();
    const av = window.__RESCUE3D_AVATAR__;
    s.equipPPE();
    s.pickTool('co2');
    const px = -3.85;
    const pz = -0.35;
    const dx = -3.85 - px;
    const dy = 0.92 - 1.62;
    const dz = -1.95 - pz;
    av.x = px;
    av.z = pz;
    av.yaw = Math.atan2(-dx, -dz);
    av.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    s.setUsingTool(true);
  });
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(outDir, '03-fps-co2-stream-suppression.png') });

  const streamProgress = await page.evaluate(() => {
    const s = window.__RESCUE3D_STORE__.getState();
    return {
      hasPPE: s.hasPPE,
      carriedTool: s.carriedTool,
      focusedKind: s.focusedTarget?.kind ?? null,
      isBaseAim: s.focusedTarget?.isBaseAim ?? false,
      progress: s.hazards[0]?.progress ?? 0,
    };
  });
  assert.equal(streamProgress.hasPPE, true);
  assert.equal(streamProgress.carriedTool, 'co2');
  assert.equal(streamProgress.focusedKind, 'hazard', 'FPS ray/cone must lock onto Bench 1 Ethanol fire');
  assert.ok(streamProgress.progress > 0, 'Holding spray in FPS must progressively advance fire suppression');

  // Cycle through remaining 5 3D viewmodel tools + particle streams to verify zero WebGL/material errors
  for (const toolId of ['blanket', 'sand', 'spill_kit', 'sulfur', 'water_bucket']) {
    await page.evaluate((id) => {
      const s = window.__RESCUE3D_STORE__.getState();
      s.setUsingTool(false);
      s.pickTool(id);
      s.setUsingTool(true);
    }, toolId);
    await page.waitForTimeout(160);
  }
  await page.evaluate(() => {
    window.__RESCUE3D_STORE__.getState().setUsingTool(false);
  });

  // 4. Test Mission 6 (Multi-hazard Boss: Cl2 Hood + Ethanol + H2SO4 Spill + Sodium Class-D Fire) + Radar + Overview
  await page.evaluate(() => {
    const s = window.__RESCUE3D_STORE__.getState();
    const av = window.__RESCUE3D_AVATAR__;
    s.selectMission(5, true);
    s.equipPPE();
    s.pickTool('sand');
    const px = 2.65;
    const pz = 0.35;
    const dx = 4.15 - px;
    const dy = 0.95 - 1.62;
    const dz = 1.95 - pz;
    av.x = px;
    av.z = pz;
    av.yaw = Math.atan2(-dx, -dz);
    av.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  });
  await page.keyboard.press('KeyM');
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(outDir, '04-fps-mission6-sodium-radar.png') });

  // Toggle Tactical Overview [C] and verify Mode 1 full room renders cleanly
  await page.keyboard.press('KeyM');
  await page.keyboard.press('KeyC');
  await page.waitForTimeout(650);
  await page.screenshot({ path: path.join(outDir, '05-overview-mode1-room.png') });

  const afterOverview = await page.evaluate(() => window.__RESCUE3D_STORE__.getState().cameraMode);
  assert.equal(afterOverview, 'overview');

  // Test Mission 4 (Mercury spill + Acid spill) & Mission 2 (Gas leak + Eyewash)
  for (const idx of [3, 1, 4]) {
    await page.evaluate((mIdx) => {
      const s = window.__RESCUE3D_STORE__.getState();
      s.selectMission(mIdx, true);
      s.equipPPE();
      s.pickTool('sulfur');
    }, idx);
    await page.waitForTimeout(250);
  }

  assert.deepEqual(errors, [], `Expected zero browser/WebGL errors, got: ${errors.join(' | ')}`);
  console.log('RESCUE_3D_BROWSER_PASS', JSON.stringify({ screenshots: 5, errors: 0 }));
  await page.close();
} finally {
  if (browser) await browser.close();
  server.close();
}
