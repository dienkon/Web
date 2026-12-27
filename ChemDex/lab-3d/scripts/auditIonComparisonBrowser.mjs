import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = process.env.LAB_AUDIT_OUTPUT ?? 'artifacts/ion-comparison';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.LAB_CHROME_CHANNEL || undefined, headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1260, height: 890 } });
const errors = [];
page.on('pageerror', err => errors.push(err.message));
page.on('console', m => { if (m.type() === 'error' || /shader error|shader warning/i.test(m.text())) errors.push(m.text()); });
page.setDefaultTimeout(90000);
await page.addInitScript(() => {
  performance.setResourceTimingBufferSize(5000);
  localStorage.setItem('chemdex_lab_interactive_tour_v2', JSON.stringify({ index: 0, completed: true, done: [], vesselId: null }));
});
async function check(stage, name = stage) {
  const snapshot = await page.evaluate(stage => {
    const e = window.auditDirector;
    e.paused = false;
    const reached = () => stage === 'drop' ? e.donors.at(-2).fraction === .25
      : stage === 'micro' ? e.trace.firstDoseMass_g !== undefined : e.phase === 'observe';
    for (let i = 0; i < 6000 && !reached() && !e.error; i++) e.tick(1/60);
    e.paused = true;
    if (!reached()) throw Error(e.error || 'Missing stage ' + stage);
    return { first: e.trace.firstContact, mass: e.sample.precipitateAmount_g ?? 0, events: e.trace.events };
  }, stage);
  await page.waitForFunction(count => {
    const rows = document.querySelectorAll('[data-testid=ion-drops] tbody tr');
    return rows.length === count && (count === 1 || !rows[3].textContent.includes('…'));
  }, stage === 'drop' ? 1 : 4);
  await page.waitForTimeout(500);
  console.log(stage, snapshot);
  await page.screenshot({ path: join(out, name + '.jpg'), quality: 86 });
  return snapshot;
}
try {
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6767', { waitUntil: 'commit' });
  await page.getByRole('tab', { name: 'Tự động', exact: true }).click();
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('SrCl2 K2CrO4');
  await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').findLast(x => /\/AutoExperiment\.ts(\?|$)/.test(x.name)).name;
    const { AutoExperiment } = await import(url);
    const original = AutoExperiment.prototype.tick;
    AutoExperiment.prototype.tick = function (...args) {
      window.auditDirector = this;
      return original.apply(this, args);
    };
  });
  if (process.env.LAB_AUDIT_PH_ONLY !== '1') {
  await page.locator('[data-tour-reaction=ion_srcl2_k2cro4]').click();
  await page.waitForFunction(() => !!window.auditDirector);
  await page.locator('[data-tour=auto-timeline-toggle]').click();
  const readout = page.getByTestId('ion-comparison');
  await readout.scrollIntoViewIfNeeded();
  const drop = await check('drop');
  assert.ok(drop.first.q < drop.first.ksp && drop.mass === 0);
  const micro = await check('micro');
  assert.ok(micro.mass > 0 && micro.events.some(row => row.text.includes('Xuất hiện SrCrO4')));
  const drops = await page.getByTestId('ion-drops').locator('tbody tr').allTextContents();
  console.log(drops);
  assert.equal(drops.length, 4);
  assert.ok(drops.every(row => !row.includes('…')));
  const end = await check('end');
  assert.ok(end.mass > micro.mass);
  console.log(await readout.innerText());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  if (!await readout.isVisible()) await page.locator('[data-tour=auto-timeline-toggle]').click();
  await readout.scrollIntoViewIfNeeded();
  assert.ok(await readout.evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.screenshot({ path: join(out, 'mobile.jpg'), quality: 86 });
  await page.getByRole('button', { name: 'Đóng trình tự tự động' }).click();
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('CuCl2 KOH');
  await page.locator('[data-tour-reaction=ion_cucl2_koh]').click();
  await page.waitForFunction(() => window.auditDirector?.id === 'ion_cucl2_koh');
  await page.locator('[data-tour=auto-timeline-toggle]').click();
  await readout.scrollIntoViewIfNeeded();
  await check('end', 'hydroxide');
  console.log(await readout.innerText());
  assert.match(await readout.innerText(), /pH ước tính ở 25 °C\s+\d+\.\d+/);
  assert.equal(await page.getByTestId('ion-drops').locator('tbody tr').count(), 4);
  assert.ok(await readout.evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.getByRole('button', { name: 'Đóng trình tự tự động' }).click();
  await page.setViewportSize({ width: 1260, height: 890 });
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('Pha loãng');
  await page.locator('[data-tour-reaction=h2so4_dilution]').click();
  await page.waitForFunction(() => window.auditDirector?.id === 'h2so4_dilution');
  await page.evaluate(() => {
    const e = window.auditDirector;
    for (let i = 0; i < 1400 && e.donors[1].fraction < .5; i++) e.tick(1/60);
    e.paused = true;
    if (e.stirringDrive <= 0 || e.sample.temperature_c <= 25 || e.error) throw Error('Acid transfer failed');
  });
  await page.getByTestId('dilution-warning').waitFor();
  assert.ok(await page.getByRole('combobox', { name: 'Mức khuấy tự động' }).isDisabled());
  await page.waitForTimeout(1800);
  await page.screenshot({ path: join(out, 'dilution.jpg'), quality: 86 });
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('NaCl');
  await page.locator('[data-tour-reaction=flame_na]').click();
  await page.waitForFunction(() => window.auditDirector?.id === 'flame_na');
  for (const [phase, name] of [['prepare','blank'], ['dose','wire'], ['react','sodium']]) {
    await page.waitForFunction(phase => {
      const e = window.auditDirector;
      if (e.phase !== phase || e.phaseTime < (phase === 'dose' ? .35 : 1.4)) return false;
      e.paused = true;
      return true;
    }, phase);
    await page.waitForTimeout(500);
    const signal = await page.evaluate(() => window.auditDirector.flameSignal);
    assert.equal(signal, phase === 'react' ? 1 : 0);
    await page.screenshot({ path: join(out, name + '.jpg'), quality: 89 });
    await page.evaluate(() => { window.auditDirector.paused = false; });
  }
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  }
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('CH3COOH NaOH');
  await page.locator('[data-tour-reaction=ch3cooh_naoh]').click();
  await page.waitForFunction(() => window.auditDirector?.id === 'ch3cooh_naoh');
  await page.locator('[data-tour=auto-timeline-toggle]').click();
  await page.evaluate(() => {
    const e = window.auditDirector;
    for (let i = 0; i < 2400 && e.phase !== 'observe'; i++) e.tick(1/60);
    e.paused = true;
    if (e.error || e.trace.phCurve.at(-1)?.fraction !== 1) throw Error('Missing pH endpoint');
  });
  const curve = page.getByTestId('ph-curve');
  await curve.getByText('8.63').waitFor();
  await page.setViewportSize({width: 390, height: 844});
  await page.waitForTimeout(600);
  if (!await curve.isVisible()) await page.locator('[data-tour=auto-timeline-toggle]').click();
  await curve.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(900);
  assert.ok(await curve.evaluate(el => el.scrollWidth <= el.clientWidth));
  await page.screenshot({ path: join(out, 'ph.jpg'), quality: 90 });
  await page.getByRole('button', { name: 'Đóng trình tự tự động' }).click();
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('HCl');
  await page.locator('[data-tour-reaction=methyl_orange_hcl]').click();
  await page.waitForFunction(() => window.auditDirector?.id === 'methyl_orange_hcl');
  await page.locator('[data-tour=auto-timeline-toggle]').click();
  await page.evaluate(() => {
    const e = window.auditDirector;
    for (let i = 0; i < 2400 && e.phase !== 'observe'; i++) e.tick(1/60);
    e.paused = true;
    if (e.error || e.trace.indicatorSamples.length !== 5) throw Error('Missing dye readings');
  });
  const dye = page.getByTestId('indicator-samples');
  await dye.getByText('Giọt 4 · đỏ').waitFor();
  assert.match(await dye.innerText(), /HCl · vàng/);
  await dye.evaluate(el => el.scrollIntoView({block:'center'}));
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(out, 'indicator.jpg'), quality: 90 });
  await page.getByRole('button', { name: 'Đóng trình tự tự động' }).click();
  await page.setViewportSize({width: 1260, height: 890});
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('FeCl3 KSCN');
  await page.locator('[data-tour-reaction=fecl3_kscn]').click();
  await page.waitForFunction(() => window.auditDirector?.id === 'fecl3_kscn');
  const colors = [];
  for (const n of [0, 1, 5]) {
    colors.push(await page.evaluate(n => {
      const e = window.auditDirector;
      e.paused = false;
      for (let i = 0; i < 3000; i++) {
        if (!n ? e.donorIndex === 2 && e.phase === 'carry' :
          e.trace.events.filter(row => row.text.includes('[FeSCN]')).length >= n) break;
        e.tick(1/60);
      }
      e.paused = true;
      if (e.error) throw Error(e.error);
      return e.sample.liquidColor;
    }, n));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(out, 'iron-' + n + '.jpg'), quality: 90 });
  }
  console.log(colors);
  assert.equal(new Set(colors).size, 3);
  assert.ok(parseInt(colors[2].slice(1,3), 16) > parseInt(colors[2].slice(3,5), 16) + 50);
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}
