import { it, expect } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { indicatorColor } from '../src/science/indicatorAppearance';

it.each([
  ['phenolphthalein_naoh', 'không màu', 'hồng'],
  ['methyl_orange_hcl', 'vàng', 'đỏ'],
  ['bromothymol_blue_base', 'xanh lục', 'xanh lam'],
])('%s tracks only arriving drops, keeping the actual indicator inventory', (id, start, end) => {
  const e = new AutoExperiment(id, false);
  const dye = e.donors.at(-2)!, reagent = e.donors.at(-1)!;
  expect(dye.doseMode).toBe('dropper');
  expect(reagent.doseMode).toBe('dropper');
  const initial = e.accountedMass_g;
  for (let i=0; i<400 && e.phase !== 'complete'; i++) {
    e.tick(.1);
    const n = reagent.liquidDrops?.filter(d => d.arrived).length ?? 0;
    if (e.trace.indicatorSamples.length) expect(e.trace.indicatorSamples).toHaveLength(n + 1);
    expect(e.accountedMass_g).toBeCloseTo(initial, 7);
  }
  const rows = e.trace.indicatorSamples;
  expect(e.phase, e.error).toBe('complete');
  expect(rows).toHaveLength(5);
  expect(rows[0].appearance).toBe(start);
  expect(rows[4].appearance).toBe(end);
  if (id === 'methyl_orange_hcl') expect(rows[1].appearance).toBe('da cam');
  for (const row of rows) expect(row.color).toBe(indicatorColor(id, row.ph));
  expect(e.sample.contents.find(c=>c.formula===dye.row.formula)?.moles).toBeCloseTo(dye.row.moles,12);
  e.stocks.dispose();
});

it('does not treat starch as a pH indicator', () => {
  const e = new AutoExperiment('i2_starch', false);
  for (let i=0; i<400 && e.phase !== 'complete'; i++) e.tick(.1);
  expect(e.trace.indicatorSamples).toHaveLength(0);
  expect(e.sample.liquidColor).toBe('#0f172a');
  e.stocks.dispose();
});
