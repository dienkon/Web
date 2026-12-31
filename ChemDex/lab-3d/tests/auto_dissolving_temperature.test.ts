import { it, expect } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';

it.each(['nh4no3_dissolution','naoh_dissolution','cacl2_dissolution'])('%s measures dissolved material and temperature from the sample', id => {
  const e = new AutoExperiment(id, false);
  const mass = e.accountedMass_g;
  const sign = id.startsWith('nh4') ? -1 : 1;
  for (let i=0; i<600 && e.phase !== 'complete'; i++) {
    e.tick(.1);
    if (!e.donors[1].fraction) expect(e.trace.dissolved_g).toBe(0);
    expect(e.trace.dissolved_g).toBeLessThanOrEqual(e.donors[1].totalMass_g + 1e-6);
  }
  expect(e.phase, e.error).toBe('complete');
  expect(e.accountedMass_g).toBeCloseTo(mass,7);
  expect(e.trace.dissolved_g).toBeCloseTo(e.donors[1].totalMass_g, 5);
  expect(sign * (e.sample.temperature_c - 25)).toBeGreaterThan(.1);
  const labels = e.trace.events.map(event => event.text);
  expect(labels.findIndex(label => label.includes('Trước khi thêm'))).toBe(1);
  expect(labels.at(-2)).toContain('một nửa');
  expect(labels.at(-1)).toContain(sign > 0 ? 'ΔT +' : 'ΔT -');
  e.stocks.dispose();
}, 30000); // Includes up to 600 simulation steps with stock physics on a shared CPU.
