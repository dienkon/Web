import {it,expect} from 'vitest';
import {advanceSurfaceTilt,sloshFrequency,surfaceDiskRadius} from '../src/science/surfaceTilt';
import {SCENE_GRAVITY} from '../src/science/sceneUnits';
const initial=()=>({x:0,z:0,vx:0,vz:0});
it('responds to depth and radius and has the expected cylindrical first mode',()=>{
  expect(sloshFrequency(.05,.1)).toBeCloseTo(19,1);
  expect(sloshFrequency(.05,.005)).toBeLessThan(sloshFrequency(.05,.1));
  expect(sloshFrequency(.025,.1)).toBeGreaterThan(sloshFrequency(.05,.1));
});
it('tracks apparent gravity at steady acceleration and freezes when paused',()=>{
  const s=initial();
  advanceSurfaceTilt(s,5,.1*SCENE_GRAVITY,-.05*SCENE_GRAVITY,.03,.05);
  expect(s.x).toBeCloseTo(-.1,7);
  expect(s.z).toBeCloseTo(.05,7);
  const snapshot={...s};
  advanceSurfaceTilt(s,0,0,0,.03,.05);
  expect(s).toEqual(snapshot);
});
it('is independent of frame partition before clipping and settles exactly',()=>{
  const a=initial(),b=initial();
  advanceSurfaceTilt(a,.1,30,10,.03,.05);
  for(let i=0;i<12;i++)advanceSurfaceTilt(b,1/120,30,10,.03,.05);
  expect(a.x).toBeCloseTo(b.x,10);
  expect(a.vz).toBeCloseTo(b.vz,10);
  for(let i=0;i<300;i++)advanceSurfaceTilt(a,1/60,0,0,.03,.05);
  expect(a).toEqual(initial());
});
it('bounds diagonal impulses by total slope and resets on emptying',()=>{
  const s=initial();
  for(let i=0;i<100;i++){
    advanceSurfaceTilt(s,.04,10000,10000,.03,.05);
    expect(Math.hypot(s.x,s.z)).toBeLessThanOrEqual(.450001);
    expect(s.x).toBeCloseTo(s.z,9);
  }
  advanceSurfaceTilt(s,.1,0,0,.03,0);
  expect(s).toEqual(initial());
});


it('bounds section points even near inversion and reduces overdraw on a tall tube',()=>{
  const r=.2, h=1.2;
  expect(surfaceDiskRadius(r,h,Math.cos(.01),1,.02)).toBeLessThan(.22);
  for(const angle of [.001,.12,.54,1.3,Math.PI/2,2.7,Math.PI]){
    const nx=Math.sin(angle),ny=Math.cos(angle);
    for(const y of [-h,0,h])for(const x of [-r,0,r]){
      const offset=x*nx+y*ny;
      const distance=Math.hypot(x-offset*nx,y-offset*ny,Math.sqrt(r*r-x*x));
      expect(surfaceDiskRadius(r,h,ny,offset,.02)+1e-8).toBeGreaterThanOrEqual(distance);
    }
  }
});
