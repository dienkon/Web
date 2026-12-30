import { expect,it } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { benchTools } from '../src/vfx/autoplay/benchInstruments';

it('maps all instrument setups to catalog procedures with distinct read and conclusion steps',()=>{
  for(const [id,setup] of benchTools) {
    const e=new AutoExperiment(id,false);
    expect(e.procedure?.bench?.setup,id).toBe(setup);
    expect(e.steps.at(-2),id).toBe(setup.read);
    expect(e.steps.at(-1),id).toContain(setup.finish);
    e.stocks.dispose();
  }
});

it.each(['iodine_clock','thiosulfate_acid_clock','caco3_hcl','h2o2_mno2','naoh_dissolution','nh4no3_dissolution','glucose_cuoh2_hot','fe_cuso4','ch3cooh_naoh'])(
  'reads the sample in %s without advancing an independent clock',id=>{
    const e=new AutoExperiment(id,false), b=e.procedure!.bench!;
    const initial=e.accountedMass_g;
    let step=0;
    try {
      for(let i=0;i<8500 && e.phase!=='complete' && !e.error;i++){
        e.tick(.1);
        if(e.stepIndex<step) throw Error('rewound step '+step);
        step=e.stepIndex;
        if(!e.donors.at(-1)!.fraction && b.start!==undefined) throw Error('premature timer');
      }
      expect(e.phase,e.error).toBe('complete');
      expect(e.steps.every((_,i)=>!!e.procedure!.measurements[i])).toBe(true);
      expect(b.detail(e)).not.toMatch(/undefined|\bNaN\b/);
      const held=b.detail(e);
      e.tick(.1);
      expect(b.detail(e)).toBe(held);
      switch(b.setup.tool) {
        case 'balance': {
          const escaped=e.sample.escapedGas_g![id==='caco3_hcl'?'CO2':'O2'];
          expect(escaped).toBeGreaterThan(0);
          expect(e.accountedMass_g).toBeCloseTo(initial,5);
          expect(b.detail(e)).toContain((escaped*1000).toFixed(2)+' mg');
          break;
        }
        case 'cross': case 'clock':
          expect(b.stop!).toBeGreaterThan(b.start!);
          expect(b.stop!).toBeLessThan(e.elapsed);
          if(id==='iodine_clock') expect(e.trace.events.some(x=>x.text.includes(b.reading(e)))).toBe(true);
          else expect(b.contrast).toBeLessThan(.1);
          break;
        case 'thermometer':
          expect(Math.sign(b.extreme!-b.baseline!)).toBe(id==='nh4no3_dissolution'?-1:1);
          break;
        case 'bath': expect(b.reading(e)).toBe('65.00 °C');break;
        case 'electrode': expect(b.reading(e)).toBe('pH 8.63');break;
        case 'macro': expect(b.detail(e)).toMatch(/Cu rắn 63\.5/);break;
      }
    } finally { e.stocks.dispose(); }
  },120000);
