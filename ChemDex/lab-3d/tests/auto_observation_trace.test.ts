import { describe, expect, it } from 'vitest';
import { AUTO_EXPERIMENTS, AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { DROPPER_CAPACITY_ML } from '../src/handling/liquidDosePlan';

describe('automatic observation sequence', () => {
  it('has a concrete observation target and valid transfers for every program', () => {
    for (const { id } of AUTO_EXPERIMENTS) {
      const e = new AutoExperiment(id, false);
      expect(e.steps.every(s => !!s.trim() && !/undefined|\bNaN\b|Quan sát phản ứng cận cảnh/.test(s)), id).toBe(true);
      expect(e.trace.events, id).toEqual([]);
      for (const d of e.donors) if (d.doseMode === 'dropper')
        expect(d.solutionVolume_ml, id).toBeLessThanOrEqual(DROPPER_CAPACITY_ML);
    }
  }, 60000);

  it.each(['cuso4_naoh', 'alcl3_naoh', 'fecl3_naoh', 'cuso4_nh3'])('%s records gel only after the relevant dose arrives', id => {
    const e = new AutoExperiment(id, false);
    const first = e.donors.at(-2)!, rest = e.donors.at(-1)!;
    expect(first.doseMode).toBe('dropper');
    expect(first.row.formula).toBe(rest.row.formula);
    expect(first.row.moles / first.solutionVolume_ml).toBeCloseTo(rest.row.moles / rest.solutionVolume_ml, 10);
    const initial = e.accountedMass_g;
    for (let i = 0; i < 600 && e.phase !== 'complete'; i++) e.tick(0.1);
    expect(e.error).toBeNull();
    expect(e.phase).toBe('complete');
    expect(e.accountedMass_g).toBeCloseTo(initial, 5);
    const events = e.trace.events.map(x => x.text);
    const gel = events.findIndex(x => x.startsWith('Xuất hiện'));
    expect(gel).toBeGreaterThan(0);
    const second = events.lastIndexOf('Tiếp nhận ' + rest.row.formula);
    // The ferric speciation solver still predicts undersaturation after the microdose.
    if (id === 'fecl3_naoh') expect(gel).toBeGreaterThan(second);
    else expect(gel).toBeLessThan(second);
    if (id === 'cuso4_nh3') expect(events.at(-1)).toContain('Keo tan');
  }, 90000);

  it('uses actual mixing and the optical endpoint for the Landolt clock', () => {
    const e = new AutoExperiment('iodine_clock', false);
    expect(e.donors.map(d => d.row.formula)).toEqual(['NaHSO3', 'Starch', 'KIO3']);
    for (let i = 0; i < 350 && e.sample.liquidColor !== '#0f172a'; i++) {
      e.tick(0.1);
      expect(e.sample.liquidColor).not.toBe('#99621d');
    }
    const [, , start, end] = e.trace.events;
    expect(start.text).toContain('KIO3');
    expect(end.time).toBeGreaterThan(start.time);
    expect(end.text).toContain((end.time - start.time).toFixed(2));
    e.paused = true;
    e.tick(1);
    expect(e.trace.events).toHaveLength(4);
  }, 60000);
});
