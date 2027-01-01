import { describe, expect, it } from 'vitest';
import { Color } from 'three';
import { PrecipitationSystem } from '../src/simulation/effects/PrecipitationSystem';
import { SuspensionDensityField } from '../src/simulation/effects/SuspensionDensityField';
import { solidDistribution } from '../src/components/SolidObservation';

const sample = {
  temp_c: 25,
  density_g_ml: 1,
  viscosity_mPa_s: 1,
  radius: 1,
  liquidBottomY: 0,
  surfaceY: 1,
  volume_ml: 50,
  precipitateAmount_g: 0.1,
  substance: 'AgCl',
};
const cohort = { key: 'AgCl', formula: 'AgCl', mass_g: 0.1 };

describe('Silver halide appearance and phase readings', () => {
  it('preserves the optical depth and changes the color of the suspension with its grains', () => {
    const system = new PrecipitationSystem(100, 'AgCl');
    const field = new SuspensionDensityField(12);
    for (let i = 0; i < 60; i++) system.update(0.1, { ...sample, lightIntensity: 1 });
    const lit = system.effectiveColor;
    expect(lit).not.toEqual(system.profile.color);
    field.update([system], 1, 0, 1);
    const color = new Color(lit);
    const depth = field.optical.findIndex((v, i) => i % 4 === 3 && v > 0.01);
    expect(depth).toBeGreaterThan(0);
    expect(field.optical[depth - 3] / field.optical[depth]).toBeCloseTo(color.r, 5);
    expect(field.optical[depth - 2] / field.optical[depth]).toBeCloseTo(color.g, 5);
    expect(field.optical[depth - 1] / field.optical[depth]).toBeCloseTo(color.b, 5);
    const original = field.opacity.slice();
    system.lightExposure_s = 0;
    field.update([system], 1, 0, 1);
    expect(field.opacity).toEqual(original);
  });
  it('keeps the tint continuous, stops darkening in shade and dilutes it only with fresh solid', () => {
    const s = new PrecipitationSystem(100, 'AgCl');
    const rate = s.profile.photodarkeningRate!;
    s.update(0.2, { ...sample, lightIntensity: 0 });
    s.lightExposure_s = -Math.log(0.55) / rate - 1e-6;
    const before = new Color(s.effectiveColor);
    s.lightExposure_s += 2e-6;
    const later = new Color(s.effectiveColor);
    expect(
      Math.abs(before.r - later.r) + Math.abs(before.g - later.g) + Math.abs(before.b - later.b),
    ).toBeLessThan(0.02);
    const exposure = s.lightExposure_s;
    s.update(0.2, { ...sample, lightIntensity: 0 });
    expect(s.lightExposure_s).toBe(exposure);
    s.update(0.2, { ...sample, lightIntensity: 0, precipitateAmount_g: 0.2 });
    expect(-Math.expm1(-rate * s.lightExposure_s)).toBeCloseTo(0.225, 6);
    const diluted = s.effectiveColor;
    expect(s.sedimentBed.color).toBe(diluted);
    s.update(0.2, { ...sample, lightIntensity: 0 });
    expect(s.effectiveColor).toBe(diluted);
    s.setSubstance('AgBr');
    expect(s.lightExposure_s).toBe(0);
    expect(s.effectiveColor).toBe(s.profile.color);
  });
  it('never infers suspension or settled mass from an unrelated or stale population', () => {
    const systems = new Map([
      ['AgCl', { representedMass_g: 0.1, sedimentBed: { amount_g: 0.03 }, effectiveColor: '#ccddff' }],
    ]);
    const reading = solidDistribution([cohort], systems)[0];
    expect(reading.suspended).toBeCloseTo(0.07, 10);
    expect(reading.bed).toBe(0.03);
    expect(reading.color).toBe('#ccddff');
    expect(reading.photosensitive).toBe(true);
    expect(solidDistribution([{ ...cohort, mass_g: 0.3 }], systems)[0].suspended).toBeNull();
    expect(solidDistribution([{ ...cohort, key: 'AgCl:other' }], systems)[0].bed).toBeNull();
  });
});
