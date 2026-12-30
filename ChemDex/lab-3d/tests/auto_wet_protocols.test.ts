import {describe, it, expect} from 'vitest';
import {AUTO_EXPERIMENTS,AutoExperiment} from '../src/vfx/autoplay/AutoExperiment';
import {wetAssays,titrations} from '../src/vfx/autoplay/wetProtocols';

describe('Auto bench procedures',()=>{
  it('reserves the four-drop check for a pair of separate aqueous aliquots',()=>{
    let n=0;
    for (const {id} of AUTO_EXPERIMENTS){
      const e=new AutoExperiment(id,false);
      if(e.assay){
        n++;
        const a=e.donors.at(-2)!, b=e.donors.at(-1)!;
        expect(a.doseMode,id).toBe('dropper');
        expect(a.solutionVolume_ml,id).toBeCloseTo(.2,10);
        expect(a.row.formula,id).toBe(b.row.formula);
        expect(a.row.moles/a.solutionVolume_ml,id).toBeCloseTo(b.row.moles/b.solutionVolume_ml,10);
      }
      expect(e.steps.join(' '),id).not.toMatch(/undefined|\b(?:NaN|Infinity)\b/);
      e.stocks.dispose();
    }
    expect(n).toBe(99+wetAssays.size);
  },60000);

  it.each([...titrations,'kmno4_na2c2o4_titration'])('meters finite stock into %s and stops before reading',id=>{
    const e=new AutoExperiment(id,false), d=e.donors.at(-1)!;
    expect(d.doseMode).toBe('burette');
    expect(d.metering!.reduce((sum,x)=>sum+x.volume,0)).toBeCloseTo(d.solutionVolume_ml,10);
    const initial=e.accountedMass_g;
    let sawFlight=false;
    let heatBeforeAddition=false;
    let previous=-1;
    for(let t=0;t<2200 && e.phase!=='complete' && !e.error;t++){
      e.tick(.1);
      if(e.phase==='warm'){
        expect(d.fraction).toBe(0);
        heatBeforeAddition=true;
      }
      if(e.inFlightMass_g>0 && e.donors[e.donorIndex]===d){
        sawFlight=true;
        const actual=d.liquidDrops!.filter(x=>x.arrived).reduce((n,x)=>n+x.volume_ml,0);
        expect(d.fraction*d.solutionVolume_ml).toBeCloseTo(actual,9);
        expect(e.accountedMass_g).toBeCloseTo(initial,5);
      }
      expect(e.stepIndex).toBeGreaterThanOrEqual(previous);
      previous=e.stepIndex;
    }
    expect(e.phase,e.error).toBe('complete');
    expect(sawFlight).toBe(true);
    expect(d.remaining).toBe(0);
    expect(d.liquidDrops).toHaveLength(124);
    expect(d.liquidDrops!.slice(-4).every(p=>p.arrived && p.volume_ml<=.05)).toBe(true);
    expect(e.accountedMass_g).toBeCloseTo(initial,5);
    if(e.oxalateTitration){
      expect(heatBeforeAddition).toBe(true);
      expect(e.electricalHeat_J).toBeGreaterThan(0);
      expect(e.donors.map(d=>d.row.formula)).toEqual(['Na2C2O4','H2SO4','KMnO4']);
      expect(e.trace.events.some(x=>x.text.includes('Mẫu oxalat đã làm ấm'))).toBe(true);
    } else {
      expect(e.trace.phCurve.at(-1)?.fraction).toBe(1);
      expect(e.trace.events.some(x=>x.text.includes('Chuyển sang nhỏ giọt'))).toBe(true);
    }
    expect(e.steps.every((_,i)=>!!e.procedure!.measurements[i])).toBe(true);
    e.stocks.dispose();
  },90000);

  it.each(['agno3_nacl','ion_srcl2_k2cro4','alcl3_naoh','cuso4_ki'])('%s inspects the first aliquot with no transfer in flight',id=>{
    const e=new AutoExperiment(id,false);
    for(let i=0;i<700 && e.phase!=='inspect';i++) e.tick(.1);
    expect(e.phase,e.error).toBe('inspect');
    expect(e.trace.drops).toHaveLength(4);
    expect(e.trace.drops.every(x=>x.solid_g!==undefined)).toBe(true);
    expect(e.inFlightMass_g).toBe(0);
    e.paused=true;
    const frozen=e.elapsed;
    e.tick(1);
    expect(e.elapsed).toBe(frozen);
    e.paused=false;
    for(let i=0;i<24;i++) e.tick(.1);
    expect(e.phase).toBe('inspect');
    expect(e.donors.at(-1)!.fraction).toBe(0);
    e.stocks.dispose();
  },60000);
});
