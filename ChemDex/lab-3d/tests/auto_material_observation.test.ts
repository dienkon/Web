import { describe, expect, it } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { materialFocus } from '../src/vfx/autoplay/materialObservation';

function run(id: string) {
  const e = new AutoExperiment(id, false);
  for (let i=0; i<2600 && e.phase !== 'complete' && !e.error; i++) e.tick(.1);
  expect(e.error).toBeFalsy();
  expect(e.phase).toBe('complete');
  return e;
}

describe('Automatic material readings', () => {
  it('starts with an empty receiver and no fabricated data', () => {
    expect(materialFocus.size).toBe(66);
    for (const id of materialFocus.keys()) {
      const e = new AutoExperiment(id, false);
      e.material!.update(e);
      expect(e.material!.points).toHaveLength(0);
      expect(e.material!.theoretical).toBeGreaterThan(0);
    }
  });
  it('acidifies Fe(II) first and reads each delivered drop once', () => {
    const e=run('feso4_kmno4_h2so4');
    expect(e.donors.map(d=>d.row.formula)).toEqual(['FeSO4','H2SO4','KMnO4','KMnO4']);
    const events=e.trace.events.filter(x=>x.text.startsWith('Sau giọt'));
    expect(events.map(x=>x.text.split(' ')[2])).toEqual(['1','2','3','4']);
    expect(events[3].time).toBeLessThan(e.trace.events.filter(x=>x.text==='Tiếp nhận KMnO4')[1].time);
    // The kinetics leave a trace of permanganate. Account for both Mn pools.
    const { formed, remaining } = e.material!.current;
    expect(remaining).toBeGreaterThanOrEqual(0);
    expect(remaining).toBeLessThan(.001);
    expect(formed + remaining).toBeCloseTo(2,8);
  });
  it('tracks undissolved black solid separately from dissolved copper salt', () => {
    const e=run('cuo_h2so4_dissolve'), m=e.material!;
    const log=e.trace.events.map(x=>x.text);
    expect(log.findIndex(x=>x.startsWith('Tắt đế điện'))).toBeGreaterThan(0);
    expect(log.findIndex(x=>x.startsWith('Tắt đế điện'))).toBeLessThan(log.indexOf('Tiếp nhận CuO'));
    expect(log.filter(x=>x==='Tiếp nhận CuO')).toHaveLength(3);
    expect(log.filter(x=>x.includes('đã tan gần hết'))).toHaveLength(2);
    const r=e.recovery!;
    expect(r.crystalMg).toBeCloseTo(122.9,1);
    expect(r.crystals+r.dissolved).toBeCloseTo(m.current.formed/1000,10);
    expect(r.waterLeft + r.evaporated + r.boundWater).toBeCloseTo(r.water.mass_g,9);
    expect(r.boundWater/r.waterMW).toBeCloseTo(5*r.crystals,10);
    expect(r.dissolved*r.saltMW/r.waterLeft).toBeCloseTo(.2285,8);
    expect(log.findIndex(x=>x.startsWith('Đạt bão hòa'))).toBeGreaterThan(log.findIndex(x=>x.startsWith('Lọc lý tưởng')));
    expect(log.findIndex(x=>x.startsWith('Tinh thể xanh'))).toBeGreaterThan(log.findIndex(x=>x.startsWith('Đạt bão hòa')));
    expect(e.filterCake!.moles*1000).toBeCloseTo(.1,3);
    expect(m.current.formed + e.filterCake!.moles*1000).toBeCloseTo(m.supplied,7);
    expect(e.sample.contents.some(c=>c.formula==='CuO')).toBe(false);
    expect(e.electricalHeat_J).toBeGreaterThan(0);
    expect(m.points.some(p=>p.solidMg>1 && p.formed>0)).toBe(true);
    expect(m.current.solidMg).toBeLessThan(.001);
    expect(m.current.formed).toBeCloseTo(1,3);
  }, 60000);
  it.each(['alcl3_naoh_excess','al2so43_naoh_excess'])('keeps excess base present before salt in %s', id => {
    const e = run(id);
    expect(e.donors.at(-2)?.row.formula).toBe('NaOH');
    expect(e.trace.events.some(x=>x.text.includes('kiềm đang khuấy'))).toBe(true);
    expect(e.material!.current.formed).toBeCloseTo(e.material!.theoretical,4);
    expect(e.sample.hasPrecipitate).toBeFalsy();
  });
  it('aggregates both monosaccharides exactly once', () => {
    const m=run('sucrose_hydrolysis').material!;
    expect(m.current.formed).toBeCloseTo(2*m.supplied,5);
  });
  it('models reversible conversion without ignition or mandatory phase separation', () => {
    const e=run('esterification_ethyl_acetate_sandbox');
    expect(e.electricalHeat_J).toBeGreaterThan(0);
    expect(e.program.visual.timeline.some(x=>x.atom==='liquidPhaseSplit')).toBe(false);
    expect(e.material!.current.remaining).toBeCloseTo(.35,4);
    expect(e.material!.current.formed).toBeCloseTo(.65,4);
    expect(e.trace.events.some(x=>x.text.includes('65%'))).toBe(true);
  });
  it('records optical signals without attributing a yield', () => {
    const e=run('luminol_chemiluminescence');
    expect(e.material).toBeUndefined();
    expect(e.trace.events.filter(x=>!x.text.startsWith('Tiếp nhận'))).toHaveLength(3);
    expect(e.coldLightPower).toBe(0);
    expect(run('i2_starch').trace.events.at(-1)?.text).toContain('xanh đen');
  });
});
