import {describe, expect, it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {AUTO_EXPERIMENTS, AutoExperiment} from '../src/vfx/autoplay/AutoExperiment';
import {commentary} from '../src/vfx/autoplay/movieNarration';
import lines from '../src/vfx/autoplay/voiceLines.json';
import {freePrecipitateCohorts} from '../src/science/freePrecipitateCohorts';

describe('Automatic scene and narration',()=>{
  it('has local voice clips for the entire catalog',()=>{
    const clips = new Set<string>();
    for(const {id} of AUTO_EXPERIMENTS) {
      const experiment = new AutoExperiment(id,false);
      const plan=commentary(experiment);
      expect(plan.open,id).toBeTruthy();
      expect(Object.values(plan).length,id).toBeGreaterThanOrEqual(2);
      for(const name of Object.values(plan)){
        expect(lines[name],id).toBeTruthy();
        clips.add(name);
      }
    }
    for(const name of clips){
      const path='public/auto-voice/'+name+'.mp3';
      expect(existsSync(path),path).toBe(true);
      expect(readFileSync(path).byteLength,path).toBeGreaterThan(12000);
    }
  });
  it('keeps luminol cold in a real liquid carrier and never enables ignition',()=>{
    const e=new AutoExperiment('luminol_chemiluminescence',false);
    let seen=false;
    for(let i=0;i<450 && e.phase!=='complete';i++){
      e.tick(.2);
      if(e.phase==='react'){
        expect(e.flame).toBe(false);
        expect(e.sample.volume_ml).toBeGreaterThan(50);
        expect(e.sample.temperature_c).toBeLessThan(30);
        seen=true;
      }
    }
    expect(seen).toBe(true);
    expect(e.phase).toBe('complete');
    expect(commentary(e).reaction).toBe('glow');
  });
  it('retains oxygen in the foam budget while the detergent is present',()=>{
    const e=new AutoExperiment('elephant_toothpaste_3d',false);
    const initial=e.accountedMass_g;
    let peak=0;
    for(let i=0;i<500&&e.phase!=='complete';i++){
      e.tick(.2);
      peak=Math.max(peak,e.sample.foam_ml??0);
    }
    expect(e.error).toBeNull();
    expect(peak).toBeGreaterThan(5);
    expect(e.sample.foam_ml??0).toBeLessThan(peak);
    expect(e.accountedMass_g).toBeCloseTo(initial,5);
  });
  it('counts attached, porous and dispersed products only once',()=>{
    for(const [id,expected] of [['glucose_tollens_mirror',0],['chemical_garden_cuso4',0],['carbon_snake_sucrose',0],['agno3_nacl',1]] as const){
      const e=new AutoExperiment(id,false);
      for(let i=0;i<900&&e.phase!=='complete';i++)e.tick(.2);
      expect(e.phase,id).toBe('complete');
      expect(e.sample.precipitateAmount_g,id).toBeGreaterThan(.001);
      expect(freePrecipitateCohorts(e.sample).length,id).toBe(expected);
    }
  },60000);
});
