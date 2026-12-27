import { it, expect } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { acidBase } from '../src/vfx/autoplay/observationTrace';
import { solveAqueousEquilibrium } from '../src/science/aqueousEquilibrium';

it('counts only salts containing calcium in the calcite ion product', () => {
  const salts = ['NaCl','NaNO3','KNO3','KCl','CaCl2','Ca(NO3)2'].map(formula => ({formula, phase: 'aq', moles: .001, mass_g: .1}));
  expect(solveAqueousEquilibrium(salts.slice(0,4),100)?.calcium_M).toBe(0);
  expect(solveAqueousEquilibrium(salts,100)?.calcium_M).toBeCloseTo(.02, 9);
});

it.each([...acidBase])('%s records real volumes and distinguishes salt hydrolysis from neutrality', id => {
  const e = new AutoExperiment(id, false);
  for (let i=0; i<500 && e.phase !== 'complete'; i++) e.tick(.1);
  expect(e.phase, e.error).toBe('complete');
  const points = e.trace.phCurve, base = e.donors.at(-1)!;
  expect(points.length).toBeGreaterThan(100);
  expect(points[0].volume_ml).toBe(0);
  expect(points[0].ph).toBeGreaterThan(0);
  expect(points[0].ph).toBeLessThan(4);
  expect(points.at(-1)?.volume_ml).toBeCloseTo(base.solutionVolume_ml, 9);
  expect(points.every((p,i) => !i || (p.volume_ml > points[i-1].volume_ml && p.ph >= points[i-1].ph - 1e-4))).toBe(true);
  const mid = points.find(p=>p.fraction >= .5)!;
  const end = points.at(-1)!.ph;
  if (id.startsWith('ch3cooh')) {
    expect(mid.ph).toBeCloseTo(4.75, 1);
    expect(end).toBeGreaterThan(8);
  } else if (id === 'h3po4_naoh') {
    expect(mid.ph).toBeCloseTo(7.21, 1);
    expect(end).toBeGreaterThan(12);
  } else if (id === 'h2so4_nh3') expect(end).toBeLessThan(6);
  else if (id === 'h2so4_naoh') expect(end).toBeGreaterThan(7);
  else expect(end).toBeCloseTo(7, 2);
  e.stocks.dispose();
});
