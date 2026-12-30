import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = process.env.LAB_AUDIT_OUTPUT ?? 'artifacts/wet-protocols';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.LAB_CHROME_CHANNEL || undefined, headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1260, height: 890 } });
const errors = [];
page.on('pageerror', err => errors.push(err.message));
page.on('console', m => { if (m.type() === 'error' || /shader error|shader warning/i.test(m.text())) errors.push(m.text()); });
page.setDefaultTimeout(120000);
await page.addInitScript(() => {
  performance.setResourceTimingBufferSize(5000);
  localStorage.setItem('chemdex_lab_interactive_tour_v2', JSON.stringify({ index: 0, completed: true, done: [], vesselId: null }));
});
try {
  await page.goto(process.env.LAB_AUDIT_ORIGIN ?? 'http://127.0.0.1:6767', { waitUntil: 'commit' });
  await page.getByRole('tab', { name: 'Tự động', exact: true }).click();
  await page.locator('[data-tour=auto-catalog-toggle]').click();
  await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill('CH3COOH NaOH');
  await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').findLast(x => /\/AutoExperiment\.ts(\?|$)/.test(x.name)).name;
    const { AutoExperiment } = await import(url);
    const original = AutoExperiment.prototype.tick;
    AutoExperiment.prototype.tick = function (...args) {
      window.auditDirector = this;
      return original.apply(this, args);
    };
  });

  const bench=process.argv.includes('--bench');
  let first=true;
  for (const [id,query,stage] of bench ? [
    ['thiosulfate_acid_clock','Na2S2O3','cross'],
    ['naoh_dissolution','NaOH','thermometer'],
    ['caco3_hcl','CaCO3','balance'],
    ['glucose_cuoh2_hot','Glucose','bath'],
    ['fe_cuso4','Fe CuSO4','macro'],
    ['hcl_naoh','HCl NaOH','electrode'],
    ['iodine_clock','KIO3','clock'],
  ] : [
    ['ch3cooh_naoh','CH3COOH NaOH','meter'],
    ['agno3_nacl','AgNO3 NaCl','micro'],
    ['kmno4_na2c2o4_titration','KMnO4 Na2C2O4','meter'],
  ]) {
    if(process.env.LAB_CASE && process.env.LAB_CASE!==id) continue;
    if(!first) await page.locator('[data-tour=auto-catalog-toggle]').click();
    first=false;
    await page.getByRole('textbox', { name: 'Tìm thí nghiệm tự động' }).fill(query);
    console.log('selecting',id);
    await page.locator('[data-tour-reaction='+id+']').click();
    await page.waitForFunction(id=>window.auditDirector?.id===id,id);
    console.log('advancing',id);
    await page.evaluate(stage=>{
      const e=window.auditDirector;
      const reached=()=>stage==='cross'?e.phase==='return' && e.donorIndex===e.donors.length-1 && e.phaseTime>.75:
        stage==='clock'?e.phase==='condition':
        stage==='bath'?e.phase==='react'&&e.phaseTime>3:
        stage!=='micro'&&stage!=='meter'?e.phase==='observe' && e.phaseTime>3:
        stage==='meter'?e.phase==='dose' && e.donors[e.donorIndex]?.metering && e.phaseTime>7.7:e.phase==='inspect' && e.phaseTime>1.5;
      for(let i=0;i<15000 && !reached() && !e.error;i++) e.tick(1/60);
      e.paused=true;
      if(!reached()) throw Error(e.error||e.phase);
    },stage);
    console.log('capturing',id);
    for(const width of [1260,390]){
      await page.setViewportSize({width,height:width===390?844:890});
      await page.waitForTimeout(3500);
      if(bench) {
        const result=await page.evaluate(async()=>{
          const e=window.auditDirector, samples=[];
          for(let i=0;i<9;i++) samples.push(await new Promise(r=>requestAnimationFrame(r)));
          return [e.procedure.bench.setup.tool,e.procedure.bench.detail(e),Math.round(8000/(samples[8]-samples[0]))];
        });
        assert.equal(result[0],stage);
        console.log(width,...result);
      }
      await page.screenshot({path:join(out,id+'-'+width+'.jpg'),quality:90});
    }
    const count=await page.evaluate(()=>{
      const e=window.auditDirector;
      e.paused=false;
      for(let i=0;i<51000 && e.phase!=='complete' && !e.error;i++) e.tick(1/60);
      e.paused=true;
      if(e.phase!=='complete') throw Error(e.error||e.phase);
      return e.steps.length;
    });
    await page.locator('[data-tour=auto-timeline-toggle]').click();
    await page.waitForFunction(n=>document.querySelectorAll('[data-testid=step-reading]').length===n,count);
    if(stage==='micro') assert.equal(await page.getByTestId('ion-drops').locator('tbody tr').count(),4);
    if(id==='ch3cooh_naoh') assert.match(await page.getByTestId('ph-curve').innerText(),/8.63/);
    await page.getByTestId('step-reading').last().scrollIntoViewIfNeeded();
    await page.screenshot({path:join(out,id+'-steps.jpg'),quality:90});
    await page.getByRole('button',{name:'Đóng trình tự tự động'}).click();
  }
  assert.equal(first,false,'No case selected');
  assert.deepEqual(errors,[]);
  console.log('Browser assertions passed');
} finally {
  await page.close();
  await browser.close();
}
