import { describe, expect, it } from 'vitest';
import { AUTO_EXPERIMENTS } from '../AutoExperiment';
import { studies, titrate } from '../textbook';

describe('SGK Kết nối tri thức', () => {
  it('keeps printed page references, sample columns and playable links consistent', () => {
    expect(new Set(studies.map((s) => s.title)).size).toBe(studies.length);
    for (const d of studies) {
      expect(d.page).toBeGreaterThan(0);
      expect(d.page).toBeLessThan({ 10: 122, 11: 158, 12: 147 }[d.grade]);
      expect(d.stages.length).toBeGreaterThan(1);
      for (const stage of d.stages) expect(stage.samples, d.title).toHaveLength(d.columns.length);
      if (d.related)
        expect(
          AUTO_EXPERIMENTS.some((e) => e.id === d.related),
          d.related,
        ).toBe(true);
    }
  });
  it('distinguishes soluble AgF and precipitate colours', () => {
    const samples = studies.find((s) => s.title.includes('halide'))!.stages[1].samples;
    expect(samples.map((s) => s.solid)).toEqual([undefined, 'white', 'cream', 'yellow']);
    expect(samples.every((s) => s.liquid === 'clear')).toBe(true);
  });
  it('keeps Cu(OH)₂ in ethanol and dissolves it in glycerol', () => {
    expect(studies.find((s) => s.title.startsWith('Alcohol'))!.stages[1].samples).toEqual([
      { liquid: 'clear', solid: 'blue' },
      { liquid: 'deep' },
    ]);
  });
  it('requires heating to reduce Cu(II) in alkaline glucose', () => {
    const d = studies.find((s) => s.title.startsWith('Glucose và Cu'))!;
    expect(d.stages.map((s) => s.samples[0].solid)).toEqual(['blue', undefined, 'brick']);
  });
  it('models the equivalence point separately from visible indicator colour', () => {
    expect(titrate('base', 0).ph).toBeCloseTo(1);
    expect(titrate('base', 10)).toMatchObject({ ph: 7, tint: 'clear', target: 10, concentration: 0.1 });
    expect(titrate('base', 10.01).tint).toBe('blush');
    expect(titrate('base', 10.5).tint).toBe('pink');
    expect(titrate('iron', 5)).toMatchObject({ target: 5, tint: 'straw', concentration: 0.1 });
    expect(titrate('iron', 5.05).tint).toBe('blush');
  });
});
