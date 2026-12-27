import { describe, expect, it } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';

describe.each(['water_into_h2so4', 'h2so4_dilution'])('%s dilution', id => {
  it('checks the stock, stirs water first and delivers heat only at drop arrivals', () => {
    const e = new AutoExperiment(id, false);
    const mass = e.accountedMass_g;
    const [water, acid] = e.donors;
    expect(water.row.formula).toBe('H2O');
    expect(water.solutionVolume_ml).toBeGreaterThan(100 * acid.solutionVolume_ml);
    expect(acid.doseMode).toBe('dropper');
    expect(e.program.chemistry.warning_vi).toMatch(/không.*nước vào axit/i);
    expect(e.program.visual.timeline.some(t => t.atom === 'thermalSteam')).toBe(false);
    const temperatures: number[] = [];
    let fraction = 0;
    for (let i = 0; i < 400 && !['complete', 'error'].includes(e.phase); i++) {
      e.tick(.1);
      if (acid.fraction > fraction) {
        expect(water.fraction).toBe(1);
        expect(e.stirringDrive).toBeGreaterThan(0);
        expect(e.sample.temperature_c).toBeGreaterThan(temperatures.at(-1) ?? 25);
        temperatures.push(e.sample.temperature_c);
        fraction = acid.fraction;
      }
      expect(e.sample.programHeatApplied_J ?? 0).toBeCloseTo(95000 * acid.row.moles * fraction, 5);
      expect(e.accountedMass_g).toBeCloseTo(mass, 7);
    }
    expect(e.phase, e.error).toBe('complete');
    expect(temperatures).toHaveLength(4);
    expect(e.trace.events.filter(row => row.text.startsWith('Giọt axit'))).toHaveLength(4);
    expect(e.sample.contents.some(c => c.phase === 'aq' && c.formula.startsWith('H2SO4') && c.moles > 0)).toBe(true);
    e.stocks.dispose();
  });
});
