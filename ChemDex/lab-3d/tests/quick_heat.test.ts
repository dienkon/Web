import { describe, expect, it } from 'vitest';
import { quickHeatPatch } from '../src/engine/quickHeat';
import type { VesselState } from '../src/types/chemistry';
import { DEFAULT_LAB_ENVIRONMENT } from '../src/science/labEnvironment';
import { waterPhaseMasses } from '../src/engine/waterPhase';
import { aqueousBoilingPoint } from '../src/engine/thermalState';

const sample = (temperature_c: number, patch: Partial<VesselState> = {}): VesselState => ({
  id: 'test',
  name: 'Sample',
  type: 'beaker',
  capacity_ml: 250,
  position: [0, 0, 0],
  rotationY: 0,
  isLocked: false,
  volume_ml: 100,
  volume: 0.4,
  mass_g: 100,
  temperature_c,
  ph: 7,
  hasGas: false,
  isBoiling: false,
  hasPrecipitate: false,
  substances: ['H2O'],
  contents: [{ formula: 'H2O', phase: 'l', mass_g: 100, moles: 100 / 18.015 }],
  ...patch,
});

describe('Quick thermal controls', () => {
  it('warms aqueous ethanol without inventing a vapor equilibrium', () => {
    const v=sample(25);
    v.contents.push({formula:'C2H5OH (l)',phase:'l',mass_g:4.6,moles:0.1});
    v.mass_g+=4.6;
    const patch=quickHeatPatch(v,'warm')!;
    expect(patch.temperature_c).toBeCloseTo(60);
    expect(patch.isBoiling).toBe(false);
    expect(patch.thermalModelLimit).toBeTruthy();
    expect(patch.mass_g).toBe(v.mass_g);
  });
  it('does not create a boiling event at 95 °C or cool a hot sample on warm', () => {
    const patch = quickHeatPatch(sample(60), 'warm')!;
    expect(patch.temperature_c).toBeCloseTo(95);
    expect(patch.isBoiling).toBe(false);
    expect(patch).not.toHaveProperty('evaporatedStep_g');
    expect(quickHeatPatch(sample(106), 'warm')).toBeNull();
    expect(quickHeatPatch(sample(20), 'cool')).toBeNull();
  });
  it('respects ambient pressure and temperature', () => {
    const v = sample(70, {
      environment: { ...DEFAULT_LAB_ENVIRONMENT, pressure_atm: 0.7, temperature_c: 30 },
    });
    const patch = quickHeatPatch(v, 'warm')!;
    expect(patch.temperature_c).toBeLessThan(95);
    expect(patch.temperature_c).toBeCloseTo(aqueousBoilingPoint(v));
    expect(patch.mass_g).toBeCloseTo(100);
    expect(quickHeatPatch(v, 'cool')!.temperature_c).toBeCloseTo(30);
  });
  it('does not warm an empty, sealed, broken or locked vessel', () => {
    for (const patch of [
      { mass_g: 0, contents: [] },
      { isSealed: true },
      { isShattered: true },
      { isLocked: true },
    ])
      expect(quickHeatPatch(sample(60, patch), 'warm')).toBeNull();
  });
  it('spends heat on melting pure ice at zero with mass conserved', () => {
    const v = sample(0, {
      volume_ml: 0,
      volume: 0,
      contents: [{ formula: 'H2O', phase: 's', mass_g: 100, moles: 100 / 18.015 }],
    });
    const after = { ...v, ...quickHeatPatch(v, 'warm') };
    const { liquid_g, ice_g } = waterPhaseMasses(after);
    expect(after.temperature_c).toBe(0);
    expect(ice_g).toBeGreaterThan(0);
    expect(liquid_g).toBeGreaterThan(0);
    expect(ice_g + liquid_g).toBeCloseTo(100);
  });
});
