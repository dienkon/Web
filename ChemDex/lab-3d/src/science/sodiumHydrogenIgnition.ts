import type { VesselState } from '../types/chemistry';
import { DEFAULT_LAB_ENVIRONMENT } from './labEnvironment';

/**
 * Concurrent H2 / O2 air-pocket mixing & stoichiometric crackling micro-ignition
 * model for vigorous alkali-metal / water reactions (Na + H2O, K + H2O).
 *
 * Physical flammability limits of H2 in air at 1 atm, 25 °C:
 *  - Lower Flammability Limit (LFL): ~4% vol H2
 *  - Upper Flammability Limit (UFL): ~75% vol H2
 *  - Stoichiometric peak (2 H2 + O2 -> 2 H2O): ~29.6% vol H2 in air (phi = 1.0)
 *
 * Requires an open vessel (!isSealed, !isShattered) with real atmospheric oxygen
 * (oxygenFraction >= 0.12) and active H2 evolution above the hot molten globule.
 * Zero flames or sparks occur in inert atmospheres (O2 = 0) or sealed containers.
 */

export const H2_AIR_LFL = 0.04;
export const H2_AIR_UFL = 0.75;
export const H2_O2_CONCURRENT_EQUATION = '2H2(g) + O2(g) -> 2H2O(g)';

export interface HydrogenAirIgnitionState {
  active: boolean;
  inFlammableZone: boolean;
  /** Instantaneous estimated local H2 volume fraction (0..1) in the air pocket above the bead. */
  h2VolFraction: number;
  /** Equivalence ratio phi = (n_H2 / n_O2) / 2 (1.0 = exact stoichiometric 2 H2 : 1 O2). */
  equivalenceRatio: number;
  /** Continuous localized flame intensity (0..2.2) from yellow 589 nm Na D-line or lilac K flame. */
  flameIntensity: number;
  /** 0..1 crackling micro-detonation pulse envelope when stoichiometric H2:O2 pocket snaps ("xẹt xẹt"). */
  cracklePulse: number;
  /** True on frames when a discrete spark micro-pop burst should spawn radial sparks & audio crackle. */
  sparkBurst: boolean;
  /** Cumulative count of crackling micro-ignitions in this reaction episode. */
  burstCount: number;
}

export interface HydrogenAirMixTracker {
  seed: number;
  cooldown_s: number;
  crackleEnvelope: number;
  burstCount: number;
  h2Pocket_mol: number;
}

export function createHydrogenAirMixTracker(key: string): HydrogenAirMixTracker {
  let seed = 2166136261;
  for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return {
    seed: (seed >>> 0) || 1337,
    cooldown_s: 0.35,
    crackleEnvelope: 0,
    burstCount: 0,
    h2Pocket_mol: 0,
  };
}

export function stepSodiumHydrogenAirIgnition(
  tracker: HydrogenAirMixTracker,
  vessel: Pick<VesselState, 'isSealed' | 'isShattered' | 'environment' | 'effectsEnvironment' | 'temperature_c' | 'hydrogenCombustion'>,
  params: {
    dt: number;
    h2Rate_mol_s: number;
    meltFactor: number;
    elapsed_s: number;
    species?: 'Na' | 'K';
  },
): HydrogenAirIgnitionState {
  const { dt, h2Rate_mol_s, meltFactor, elapsed_s, species = 'Na' } = params;
  const env = { ...DEFAULT_LAB_ENVIRONMENT, ...vessel.environment, ...vessel.effectsEnvironment };
  const oxygenFraction = Number.isFinite(env.oxygenFraction) ? Math.max(0, Math.min(1, env.oxygenFraction)) : 0.2095;
  const openAir = !vessel.isSealed && !vessel.isShattered && oxygenFraction >= 0.12;
  const externalBurning = vessel.hydrogenCombustion?.burning === true && (vessel.hydrogenCombustion.power_W ?? 0) > 0;

  if (!(dt > 0) || !Number.isFinite(dt) || !openAir || !(h2Rate_mol_s > 1e-7)) {
    tracker.crackleEnvelope = Math.max(0, tracker.crackleEnvelope - Math.max(0, dt) * 6);
    tracker.h2Pocket_mol *= Math.exp(-Math.max(0, dt) * 4);
    return {
      active: false,
      inFlammableZone: false,
      h2VolFraction: 0,
      equivalenceRatio: 0,
      flameIntensity: 0,
      cracklePulse: 0,
      sparkBurst: false,
      burstCount: tracker.burstCount,
    };
  }

  // Local buoyant H2 vapor pocket above the molten globule (residence time ~0.18s in open air)
  const residence_s = 0.18 / (1 + Math.max(0, env.airSpeed_m_s) * 1.4);
  const airEntrainment_mol_s = Math.max(0.0008, h2Rate_mol_s * 3.1 * (1 + Math.max(0, env.airSpeed_m_s) * 0.6));
  const o2Rate_mol_s = airEntrainment_mol_s * oxygenFraction;
  const targetPocket = h2Rate_mol_s * residence_s;
  tracker.h2Pocket_mol += (targetPocket - tracker.h2Pocket_mol) * (1 - Math.exp(-dt / Math.max(0.04, residence_s)));

  // Instantaneous local H2 volume fraction modulated slightly by turbulent eddies above the darting bead
  const nextRand = () => {
    tracker.seed = (Math.imul(tracker.seed, 1664525) + 1013904223) >>> 0;
    return tracker.seed / 4294967296;
  };
  const eddy = 0.72 + 0.56 * Math.sin(elapsed_s * 17.3 + (tracker.seed & 15)) * Math.cos(elapsed_s * 11.1);
  const effectiveH2Rate = Math.max(0, h2Rate_mol_s * (0.85 + 0.45 * eddy));
  const h2VolFraction = effectiveH2Rate / (effectiveH2Rate + airEntrainment_mol_s);
  const equivalenceRatio = o2Rate_mol_s > 0 ? (effectiveH2Rate / o2Rate_mol_s) / 2 : 0;
  const inFlammableZone = h2VolFraction >= H2_AIR_LFL && h2VolFraction <= H2_AIR_UFL;

  // Exothermic molten globule auto-ignition threshold (K ignites almost immediately; Na once hot H2 film builds)
  const thermalReady = species === 'K'
    ? elapsed_s >= 0.12 && (meltFactor >= 0.05 || elapsed_s >= 0.25)
    : elapsed_s >= 0.35 && (meltFactor >= 0.02 || elapsed_s >= 0.90);

  const autoIgnited = inFlammableZone && thermalReady;
  const active = externalBurning || autoIgnited;

  // Proximity to stoichiometric 2 H2 : 1 O2 ratio (phi ≈ 1.0) maximizes crackling pop vigor
  const stoichSharpness = Math.exp(-Math.pow((equivalenceRatio - 1.0) / 0.85, 2));
  const oxygenBoost = Math.min(1.8, oxygenFraction / 0.2095);

  let sparkBurst = false;
  tracker.cooldown_s -= dt;
  tracker.crackleEnvelope = Math.max(0, tracker.crackleEnvelope - dt * 5.8);

  if (active && tracker.cooldown_s <= 0) {
    const burstProb = species === 'K' ? 0.85 : 0.62 + 0.3 * stoichSharpness;
    if (nextRand() < burstProb) {
      sparkBurst = true;
      tracker.burstCount += 1;
      tracker.crackleEnvelope = Math.min(1, 0.72 + 0.28 * stoichSharpness * oxygenBoost);
      // Fast crackling snaps ("xẹt xẹt") spaced irregularly every 0.16–0.44s
      tracker.cooldown_s = (species === 'K' ? 0.13 : 0.18) + nextRand() * 0.28;
    } else {
      tracker.cooldown_s = 0.08 + nextRand() * 0.12;
    }
  }

  const baseFlame = externalBurning
    ? 1.15
    : active
      ? (species === 'K' ? 1.15 : 0.68 + 0.52 * stoichSharpness) * oxygenBoost
      : 0;
  const flameIntensity = Math.min(2.2, baseFlame + tracker.crackleEnvelope * 0.95);

  return {
    active,
    inFlammableZone,
    h2VolFraction,
    equivalenceRatio,
    flameIntensity,
    cracklePulse: tracker.crackleEnvelope,
    sparkBurst,
    burstCount: tracker.burstCount,
  };
}
