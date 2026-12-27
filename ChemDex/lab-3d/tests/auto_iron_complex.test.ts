import { it, expect } from 'vitest';
import { multiChromophoreBeerLambertColor } from '../src/science/liquidOptics';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { ironEquilibrium, ironTint } from '../src/science/indicatorExperiments';

it('renders the actual iron complex after each thiocyanate arrival and approaches the manual equilibrium', () => {
  const e = new AutoExperiment('fecl3_kscn', false);
  const initial = e.accountedMass_g;
  let count = 0, last = 0;
  for (let i=0; i<550 && e.phase !== 'complete'; i++) {
    e.tick(.1);
    const observations = e.trace.events.filter(x=>x.text.includes('[FeSCN]'));
    if (observations.length > count) {
      count = observations.length;
      const eq = ironEquilibrium(e.sample)!;
      expect(eq.complex).toBeGreaterThan(last);
      expect(eq.iron).toBeCloseTo(.00005, 10);
      expect(e.sample.liquidColor).toBe(ironTint(e.sample));
      expect(multiChromophoreBeerLambertColor(e.sample.contents, e.sample.volume_ml)).toBe(ironTint(e.sample));
      last = eq.complex;
    }
  }
  expect(count).toBe(5);
  expect(e.phase).toBe('complete');
  expect(e.accountedMass_g).toBeCloseTo(initial, 8);
  const eq = ironEquilibrium(e.sample)!;
  expect(eq.ligand).toBeCloseTo(.00005, 10);
  expect(Math.abs(eq.delta)).toBeLessThan(1e-8);
  expect(e.sample.liquidColor).toBe(ironTint(e.sample));
  e.stocks.dispose();
});
