import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = process.env.LAB_AUDIT_OUTPUT ?? 'artifacts/material';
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
try {
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6767', { waitUntil: 'commit' });
  await page.getByRole('tab', { name: 'Tự động', exact: true }).click();
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('FeSO4 KMnO4');
  await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').findLast(x => /\/AutoExperiment\.ts(\?|$)/.test(x.name)).name;
    const { AutoExperiment } = await import(url);
    const original = AutoExperiment.prototype.tick;
    AutoExperiment.prototype.tick = function (...args) {
      window.auditDirector = this;
      return original.apply(this, args);
    };
  });
  await page.locator('[data-tour-reaction=feso4_kmno4_h2so4]').click();
  await page.waitForFunction(() => !!window.auditDirector);
  await page.evaluate(() => {
    const e = window.auditDirector;
    for (let i=0; i<5000 && e.phase !== 'observe' && !e.error; i++) e.tick(1/60);
    e.paused=true;
    if (e.phase !== 'observe') throw Error(e.error || e.phase);
  });
  const chart = page.getByTestId('material-curve');
  for (const width of [1260,390]) {
    if (width===390) {
      await page.setViewportSize({ width, height:844 });
      await page.waitForTimeout(1200);
    }
    if (!await chart.isVisible()) await page.locator('[data-tour=auto-timeline-toggle]').click();
    await chart.getByText(/MnSO4 tạo thành 2 mmol/).waitFor();
    await chart.scrollIntoViewIfNeeded();
    assert.equal(await chart.locator('polyline').count(),2);
    assert.equal(await page.getByTestId('auto-trace').getByText(/Sau giọt/).count(),4);
    assert.ok(await chart.evaluate(el => el.scrollWidth <= el.clientWidth));
    await page.waitForTimeout(500);
    await chart.screenshot({ path:join(out, width + '.png') });
    await page.screenshot({ path:join(out, width + '.jpg'), quality:85 });
  }
  for (const [id, query, expected] of [
    ['cuo_h2so4_dissolve','CuO H2SO4',/CuSO4 tạo thành 1 mmol/],
    ['alcl3_naoh_excess','AlCl3 NaOH',/tạo thành 0,1 mmol/],
    ['esterification_ethyl_acetate_sandbox','CH3COOH C2H5OH',/tạo thành 0,65 mmol/],
  ]) {
    await page.getByRole('button', { name: 'Đóng trình tự tự động' }).click();
    await page.locator('[data-tour=auto-catalog-toggle]').click();
    await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill(query);
    await page.locator('[data-tour-reaction='+id+']').click();
    await page.waitForFunction(id => window.auditDirector?.id === id, id);
    if (id === 'cuo_h2so4_dissolve') {
      for (const time of [5,13.95]) {
        await page.evaluate(time => {
          const e = window.auditDirector;
          e.paused = false;
          for (let i=0; i<16000 && !(e.phase==='filter' && e.phaseTime>=time) && !e.error; i++) e.tick(1/60);
          e.paused = true;
          if (e.phase !== 'filter') throw Error(e.error || e.phase);
        },time);
        await page.waitForTimeout(3800);
        await page.screenshot({path:join(out,'filter-'+time+'.jpg'),quality:90});
      }
    }
    if (id==='cuo_h2so4_dissolve') {
      for (const stage of ['filtered','basin']) {
        await page.evaluate(stage=>{
          const e=window.auditDirector;
          e.paused=false;
          for(let i=0;i<1800 && !(e.phase==='concentrate' && e.phaseTime>(stage==='filtered'?1:15)) && !e.error;i++) e.tick(1/60);
          e.paused=true;
          if(e.phase!=='concentrate') throw Error(e.error||e.phase);
        },stage);
        await page.waitForTimeout(4000);
        await page.screenshot({path:join(out,stage+'.jpg'),quality:90});
      }
    }
    await page.evaluate(() => {
      const e = window.auditDirector;
      e.paused=false;
      for (let i=0; i<16000 && e.phase !== 'observe' && !e.error; i++) e.tick(1/60);
      e.paused=true;
      if (e.phase !== 'observe') throw Error(e.error || e.phase);
    });
    if (id === 'cuo_h2so4_dissolve') {
      await page.waitForTimeout(4800);
      assert.ok(await page.evaluate(() => window.auditDirector.filterCake.mass_g > .0079));
      await page.screenshot({path:join(out,'crystals.jpg'),quality:90});
    }
    await page.locator('[data-tour=auto-timeline-toggle]').click();
    if (id==='cuo_h2so4_dissolve') {
      const recovery = page.getByTestId('copper-recovery');
      await recovery.getByText(/122.9 mg/).waitFor();
      assert.match(await recovery.innerText(), /Nước bay hơi khi cô/);
      assert.doesNotMatch(await recovery.innerText(), /\bwater\b/i);
      await recovery.screenshot({path:join(out,'recovery.png')});
    }
    await chart.getByText(expected).waitFor();
    await chart.scrollIntoViewIfNeeded();
    assert.ok(await chart.evaluate(el => el.scrollWidth <= el.clientWidth));
    await chart.screenshot({ path:join(out,id+'.png') });
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
