import type { VesselState } from '../types/chemistry';
import { applyThermalEnergy, aqueousBoilingPoint, sampleHeatCapacity } from './thermalState';
import { waterPhaseMasses } from './waterPhase';

export function roomTemperature(v: VesselState) {
  return v.effectsEnvironment?.temperature_c ?? v.environment?.temperature_c ?? 25;
}

/** Instant controls deliver one sensible heat budget. Sustained heating and
 * vapor transport belong to the burner/plate simulation on subsequent ticks. */
export function quickHeatTarget(v: VesselState, action: 'warm' | 'cool', requested?:number) {
  if (v.isShattered || v.isLocked || v.isSealed || !(v.mass_g > 0) || !v.contents.length) return null;
  if (action === 'cool') {
    const target = requested === undefined ? roomTemperature(v) : Math.max(0, requested);
    return target < v.temperature_c ? target : null;
  }
  // Unsupported mixtures still have sensible heat capacity. The shortcut
  // ceiling is not an estimate of their boiling point.
  const boiling = waterPhaseMasses(v).liquid_g > 0 ? aqueousBoilingPoint(v) : NaN;
  const max = Number.isFinite(boiling) ? Math.min(100, boiling) : 100;
  const target = Math.min(requested ?? v.temperature_c + 35, max);
  return target > v.temperature_c + 1e-8 ? target : null;
}

export function quickHeatPatch(
  v: VesselState,
  action: 'warm' | 'cool',
  requested?: number,
): Partial<VesselState> | null {
  const target = quickHeatTarget(v, action, requested);
  if (target === null) return null;
  const heat = (target - v.temperature_c) * sampleHeatCapacity(v);
  const {
    evaporatedStep_g,
    boilingPoint_c,
    sensibleEnergy_J,
    latentEnergy_J,
    vaporSensibleEnergy_J,
    storedSensibleEnergyChange_J,
    ...patch
  } = applyThermalEnergy(v, heat);
  // A superheated state needs a normal simulation tick to route vapor first.
  return evaporatedStep_g > 1e-12 ? null : patch;
}
