import { describe, expect, it, vi } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { ironTip } from '../src/vfx/ironCoil';
import { details, initialPair, measure, momentAt, ObservationPhotos, photoLabels } from '../src/vfx/autoplay/observationPhotos';

describe('Observation photos', () => {
  it('keeps the end of the wire on the floor and the reaction front on its path',()=>{
    const floor = -.96;
    const start = ironTip(0, floor);
    expect(start.y).toBeCloseTo(floor + .793);
    for (const progress of [.88,.94,.98,1]) {
      expect(ironTip(progress, floor).y).toBeCloseTo(floor + .013, 3);
    }
    expect(ironTip(.5).y).toBeGreaterThan(.25);
    expect(ironTip(.5).y).toBeLessThan(.45);
  });
  it('retains both white and blue stages at 4x with a slow GPU and preserves the chemistry clock',()=>{
    const e=new AutoExperiment('cuso4_hydration',false), baseline=new AutoExperiment(e.id,false);
    const book=new ObservationPhotos();
    e.speed=baseline.speed=4;
    for (let i=0;i<64;i++){
      const dt = i<20 ? .5 : .1;
      book.sample(e,()=>String(e.progress));
      e.tick(dt,()=>book.needsFrame(e));
      baseline.tick(dt);
    }
    const [a,b]=initialPair(book.frames,e.id);
    expect(book.frames[a].moment).toBe('before');
    expect(Number(book.frames[a].image)).toBe(0);
    expect(Number(book.frames[b].image)).toBeGreaterThan(.99);
    expect(e.elapsed).toBeCloseTo(baseline.elapsed,9);
    expect(e.accountedMass_g).toBeCloseTo(baseline.accountedMass_g,8);
    expect(e.progress).toBeCloseTo(baseline.progress,9);
  },30000);
  it('keeps the actual wet mass, fraction and clock for each frame independent of later ticks', () => {
    const e = new AutoExperiment('cuso4_naoh');
    const book = new ObservationPhotos();
    for(let i=0;i<600 && e.phase!=='complete';i++){
      e.tick(.1);
      book.sample(e,()=>String(e.elapsed));
    }
    expect(e.phase).toBe('complete');
    const shots=book.frames;
    const [early,final]=initialPair(shots,e.id);
    expect(shots[early].moment).toBe('micro');
    expect(shots[early].amount).toBeLessThan(shots[final].amount!);
    const a=shots.findIndex(frame=>frame.moment==='settling'), b=final;
    expect(a).toBeGreaterThan(early);
    expect(shots[a].moment).toBe('settling');
    expect(shots[b].moment).toBe('after');
    expect(shots[a].acceleration).toBeGreaterThan(1);
    expect(shots[a].fraction).toBeLessThan(shots[b].fraction!);
    expect(shots[b].fraction).toBeGreaterThan(.85);
    expect(shots[b].amount).toBeCloseTo(e.sample.precipitateAmount_g!,4);
    expect(shots.map(f=>f.time)).toEqual(shots.map(f=>Number(f.image)));
    expect(new Set(shots.map(f=>f.moment)).size).toBe(shots.length);
    expect(shots.length).toBeLessThanOrEqual(Object.keys(photoLabels).length);
    expect(details(shots[b])).toContain('Kết tủa');
    expect(e.paused).toBe(false);
  },60000);
  it.each(['fe_cl2_burn','cuso4_hydration','luminol_chemiluminescence','hcl_naoh','cuoh2_decomp'])(
    'chooses two chronological views and does not invent a sediment for %s', id => {
      const e=new AutoExperiment(id,false), book=new ObservationPhotos();
      e.speed=4;
      for(let i=0;i<600 && e.phase!=='complete';i++){
        e.tick(.16);
        book.sample(e,()=>String(e.elapsed));
      }
      const [a,b]=initialPair(book.frames);
      expect(book.frames[a].time).toBeLessThan(book.frames[b].time);
      expect(book.frames[b].moment).toBe('after');
      expect(book.frames[b].fraction).toBeNull();
    },30000);
  it('distinguishes cooling from precipitation in the golden rain protocol',()=>{
    const e=new AutoExperiment('golden_rain',false);
    e.phase='cool';
    e.sample.temperature_c=80;
    expect(momentAt(e)).toBe('hot');
    e.sample.temperature_c=42;
    expect(momentAt(e)).toBe('cooling');
    e.phase='settle';
    expect(momentAt(e)).toBe('settling');
    expect(measure(e,'settling').temperature).toBe(42);
  });
  it('skips paused frames and isolates a failed readback to one run',()=>{
    const e=new AutoExperiment('fe_cl2_burn',false);
    const book=new ObservationPhotos(), take=vi.fn(()=>{throw Error('canvas');});
    e.phase='complete';
    e.paused=true;
    book.sample(e,take);
    expect(take).not.toHaveBeenCalled();
    e.paused=false;
    book.sample(e,take);
    book.sample(e,take);
    expect(take).toHaveBeenCalledTimes(1);
    expect(book.frames).toEqual([]);
    expect(e.error).toBeNull();
    const fresh=new ObservationPhotos();
    fresh.sample(e,()=>'frame');
    expect(fresh.frames).toHaveLength(1);
  });
});
