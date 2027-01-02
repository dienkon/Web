import type { VesselState } from '../types/chemistry';
import { GAS_FUME_TABLE } from './catalog/gasTable';
import { DEFAULT_LAB_ENVIRONMENT } from '../science/labEnvironment';
import { sealedGasPressure } from '../engine/headspacePressure';
import { isSodiumWaterReaction } from '../science/sodiumWater';
import type { ActiveKineticsState } from '../store/useAppStore';

/** PV=nRT display proxy, capped packets rather than a physical bubble count. */
export function gasVolumeRateMl_s(mol_s: number, temperature_c: number, pressure_atm: number) {
  if (![mol_s, temperature_c, pressure_atm].every(Number.isFinite) || mol_s <= 0 || temperature_c <= -273.15 || pressure_atm <= 0) return 0;
  return mol_s * 82.057 * (temperature_c + 273.15) / pressure_atm;
}
export function gasPacketRate(mol_s: number, temperature_c: number, pressure_atm: number, packet_ml = 0.05, limit = 180) {
  if (![mol_s, temperature_c, pressure_atm, packet_ml, limit].every(Number.isFinite)
    || mol_s <= 0 || temperature_c <= -273.15 || pressure_atm <= 0 || packet_ml <= 0 || limit <= 0) return 0;
  return Math.min(limit, gasVolumeRateMl_s(mol_s, temperature_c, pressure_atm) / packet_ml);
}

/** Read the current chemistry receipt at the physics tick, independently of
 * React's much coarser mount/progress buckets. Instant contact effects spend
 * their finite visual pulse without adding a second gas source. */
export function reactionBubbleRate(v: VesselState, kinetics?: Pick<ActiveKineticsState,
  'reactionId' | 'contactGas_mol' | 'progress' | 'duration'>) {
  if (v.isShattered || !(v.volume_ml > 0) || isSodiumWaterReaction(kinetics?.reactionId)) return 0;
  let generated = 0;
  const rates = v.gasFlux?.generated_mol_s;
  if (rates) for (const key in rates) if (Number.isFinite(rates[key]) && rates[key] > 0) generated += rates[key];
  if (!v.isSealed && kinetics?.contactGas_mol && kinetics.duration > 0 && kinetics.progress < 1)
    generated = Math.max(generated, kinetics.contactGas_mol / kinetics.duration);
  return generated > 0 ? gasPacketRate(generated, v.temperature_c, sealedGasPressure(v)) : 0;
}

export function gasVisualState(v: VesselState) {
  const env = { ...DEFAULT_LAB_ENVIRONMENT, ...v.environment, ...v.effectsEnvironment };
  const bubbleRate = reactionBubbleRate(v);
  const visibleMap = new Map<string, { formula: string; mol_s: number; color: string; molarMass: number }>();
  for (const [rawFormula, rate] of Object.entries(v.gasFlux?.escaped_mol_s ?? {})) {
    const vented = 1 - (v.gasFlux?.collectedFraction ?? 0);
    const mol_s = !v.isShattered && !v.isSealed && Number.isFinite(rate) ? Math.max(0, rate * vented) : 0;
    // Chained atmospheric headspace oxidation: colorless NO(g) escaping into open O2 air
    // oxidizes stoichiometrically (2NO + O2 -> 2NO2) into visible reddish-brown NO2 vapor.
    let formula = rawFormula;
    if (rawFormula === 'NO' && mol_s > 0 && !v.isSealed && !v.isShattered && env.oxygenFraction > 0.05) {
      formula = 'NO2';
    }
    const info = GAS_FUME_TABLE[formula];
    if (!info?.visible || formula === 'H2O') continue;
    const prev = visibleMap.get(formula);
    if (prev) {
      prev.mol_s += mol_s;
    } else {
      visibleMap.set(formula, {
        formula,
        mol_s,
        color: info.colorHex ?? '#ffffff',
        molarMass: info.molarMass_g_mol,
      });
    }
  }
  const visible = Array.from(visibleMap.values()).map(entry => ({
    ...entry,
    rate: gasPacketRate(entry.mol_s, v.temperature_c, env.pressure_atm, 1, 40),
  }));
  const requested = visible.reduce((s, gas) => s + gas.rate, 0);
  const share = requested > 40 ? 40 / requested : 1;
  return { bubbleRate, visible: visible.map(gas => ({ ...gas, rate: gas.rate * share })) };
}

/** Retained colored gas is visible inside a closed vessel, independently of
 * exhaust. Colorless gases never acquire an invented smoke appearance. */
export function retainedGasVisuals(v: VesselState) {
  if (!v.isSealed || v.isShattered) return [];
  const env = { ...DEFAULT_LAB_ENVIRONMENT, ...v.environment, ...v.effectsEnvironment };
  const visible = Object.entries(v.gasFlux?.generated_mol_s ?? {}).flatMap(([formula, mol_s]) => {
    const info = GAS_FUME_TABLE[formula];
    return info?.visible && formula !== 'H2O' && Number.isFinite(mol_s) && mol_s > 0
      ? [{ formula, mol_s, molarMass: info.molarMass_g_mol, rate: gasPacketRate(mol_s, v.temperature_c, env.pressure_atm, 1, 40) }] : [];
  });
  const total = visible.reduce((sum, g) => sum + g.rate, 0), scale = total > 40 ? 40 / total : 1;
  return visible.map(g => ({ ...g, rate: g.rate * scale }));
}
