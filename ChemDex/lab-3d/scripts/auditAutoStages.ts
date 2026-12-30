import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { acidBase } from '../src/vfx/autoplay/observationTrace';
import { AUTO_EXPERIMENTS, AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { gallerySaturation } from '../src/science/gallerySaturation';

// Golden rain requires particle transport to measure settled fraction. Never
// interpret this audit as an optical or experimental calibration.
const ionOnly = process.argv.includes('--ions');
const requested = process.argv.slice(2).filter(arg => !arg.startsWith('--'));
const programs = AUTO_EXPERIMENTS.filter(entry => (!ionOnly || entry.program.chemistry.ionPair)
  && (!requested.length || requested.includes(entry.id)));
if (!programs.length || requested.some(id => !programs.some(entry => entry.id === id))) throw Error('Unknown program');
const rows = [];
for (const { id } of programs) {
  const e = new AutoExperiment(id, id === 'golden_rain');
  if (id === 'golden_rain') await e.stocks.initialize();
  const initial = e.accountedMass_g;
  const maxSeconds = id === 'golden_rain' ? 2400 : id === 'iodine_clock' ? 840 : 260;
  let peak = 0, maxDrift = 0, minTemp = Infinity, maxTemp = -Infinity;
  for (let i = 0; i < maxSeconds * 10 && !['error','complete'].includes(e.phase); i++) {
    e.tick(.1);
    if (id === 'golden_rain' && i % 3000 === 0) console.log(id, e.elapsed, e.phase, e.settledFraction);
    peak = Math.max(peak, e.sample.precipitateAmount_g ?? 0);
    maxDrift = Math.max(maxDrift, Math.abs(initial - e.accountedMass_g));
    if (!e.flameTest && e.sample.mass_g > 1e-8) {
      minTemp = Math.min(minTemp, e.sample.temperature_c);
      maxTemp = Math.max(maxTemp, e.sample.temperature_c);
    }
  }
  const end = gallerySaturation(e.program, e.sample.contents, e.sample.volume_ml);
  const first = e.trace.firstContact;
  const problems: string[] = [];
  if (e.phase !== 'complete') problems.push(e.error || e.phase);
  if (maxDrift > 1e-5) problems.push('mass');
  if (e.donors.some(d => d.remaining !== 0 || d.fraction !== 1)) problems.push('transfer');
  if (e.dyeTest && (e.trace.indicatorSamples.length !== 5 ||
    e.trace.indicatorSamples[0].color === e.trace.indicatorSamples[4].color)) problems.push('indicator');
  if (acidBase.has(id)) {
    const curve = e.trace.phCurve;
    if (curve[0]?.fraction !== 0 || curve.at(-1)?.fraction !== 1 || curve.length < 3 ||
      curve.some((p, i) => !Number.isFinite(p.ph) || (i && p.ph < curve[i-1].ph - .001))) problems.push('pH');
  }
  if (e.flameTest && (e.trace.events.length !== 4 || !e.trace.events[2]?.text.includes(e.flameAppearance.observation)
    || e.flame || e.flameSignal)) problems.push('emission');
  if (e.program.chemistry.ionPair) {
    if (e.trace.firstDoseMass_g === undefined || !peak || e.sample.precipitateSubstance !== e.program.chemistry.species[2].formula) problems.push('solid');
    if (e.trace.drops.length !== 4 || e.trace.drops.some(d => d.solid_g === undefined)) problems.push('drops');
    if (!end) problems.push('missing model');
    if (end?.belowResolution && (!['CuS','Ag2S'].includes(e.sample.precipitateSubstance ?? '') || !peak)) problems.push('resolution');
    if (end && !end.belowResolution && Math.abs(end.q / end.ksp - 1) > .001) problems.push('saturation ' + end.q / end.ksp);
    if (end && !first) problems.push('missing contact');
  }
  if (e.copperSalt) {
    const r=e.recovery;
    if (!r || !r.concentrated || !(r.crystals>0 && r.dissolved>0 && r.waterLeft>0)
      || Math.abs(r.waterLeft+r.evaporated+r.boundWater-r.water.mass_g)>1e-8
      || Math.abs(r.saturation-1)>1e-8 || Math.abs(e.sample.temperature_c-25)>1e-6
      || !e.sample.contents.some(c=>c.formula==='CuSO4·5H2O' && c.phase==='s' && c.moles===r.crystals))
      problems.push('crystallization');
    const cake = e.filterCake;
    const log = e.trace.events.map(x => x.text);
    if (!cake || cake.formula !== 'CuO' || !(cake.mass_g > 0) || !e.material
      || Math.abs(cake.moles * 1000 + e.material.current.formed - e.material.supplied) > 1e-7
      || e.material.current.remaining !== 0 || !(e.electricalHeat_J > 0)
      || log.filter(s => s.includes('đã tan gần hết')).length !== 2
      || !log.some(s => s.startsWith('Lọc lý tưởng'))) problems.push('copper filtration');
  }
  if (e.material) {
    const m = e.material;
    if (!m.points.length || !(m.current.formed > 0) || m.points.some(p => p.formed > m.theoretical + 1e-6
      || p.remaining > m.supplied + 1e-6 || !Number.isFinite(p.formed + p.remaining + p.solidMg))
      || e.trace.events.filter(x => x.text.startsWith('Kết quả mô hình')).length !== 1) problems.push('material');
  }
  if(e.assay && (e.trace.drops.length!==4 || e.trace.drops.some(d=>!Number.isFinite(d.solid_g))
    || e.trace.firstDoseMass_g===undefined)) problems.push('inspection');
  if(e.procedure && e.steps.some((_,i)=>!e.procedure!.measurements[i] ||
    /undefined|\b(?:NaN|Infinity)\b/.test(e.procedure!.measurements[i].text))) problems.push('missing step reading');
  if (e.trace.events.every(x => x.text.startsWith('Tiếp nhận'))) problems.push('missing observation');
  rows.push({ id, problems, measurements:e.procedure?.measurements, seconds: e.elapsed, minTemp, maxTemp, maxDrift, peakSolid_g: peak,
    finalSolid_g: e.sample.precipitateAmount_g ?? 0, solid: e.sample.precipitateSubstance,
    firstDoseSolid_g: e.trace.firstDoseMass_g, finalColor: e.sample.liquidColor,
    ksp: end?.ksp, initialRatio: first && first.q / first.ksp, finalRatio: end && !end.belowResolution ? end.q / end.ksp : null, belowResolution: end?.belowResolution, ph25: end?.ph,
    drops: e.trace.drops, events: e.trace.events });
  e.stocks.dispose();
  if (rows.length % 10 === 0 || problems.length) console.log(rows.length, id, problems);
}
const failed = rows.filter(r => r.problems.length);
const output = process.env.LAB_TRACE_OUTPUT ?? '../tmp/auto-stages.json';
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(rows, null, 2));
console.log({ count: rows.length, failed: failed.length, saturation: rows.filter(r => r.ksp).length });
if (failed.length) process.exitCode = 1;
