import type { VesselState } from '../types/chemistry';

type Sample = Pick<VesselState, 'contents' | 'volume_ml'>;

export function bulkMoles(sample: Sample, formula: string, phase?: string) {
  let mol = 0;
  for (const row of sample.contents) {
    if (
      row.formula === formula &&
      (!phase || (row.phase ?? row.state) === phase) &&
      (!row.location || row.location === 'bulk') &&
      row.moles > 0
    )
      mol += row.moles;
  }
  return mol;
}

/** Fraction of blue complex remaining along a representative path, used only
 * to filter light scattered by oxide suspended in the same sample. */
export function copperComplexFilter(sample: Sample) {
  if (!(sample.volume_ml > 0) || bulkMoles(sample, 'Cu2O', 's') <= 0) return 0;
  const concentration = bulkMoles(sample, '(C6H11O6)2Cu', 'aq') / sample.volume_ml;
  return -Math.expm1(-50000 * concentration);
}

// Optical approximations for the short path through the bath in front of the
// immersed coating. Presentation only, independent of simulation time and rate.
export function copperBathMask(sample: Sample) {
  if (sample.volume_ml <= 0.05) return 0;
  const molar = (bulkMoles(sample, 'CuSO4', 'aq') * 1000) / sample.volume_ml;
  return 0.74 * (1 - Math.exp(-4 * molar));
}

// Sparse silver needles still reveal the dark copper substrate in the gaps.
// A thick deposit scatters more, even when the remaining wire mass is small.
export function silverFringe(plated_g: number, substrate_g: number) {
  return 1 - Math.exp(-Math.max(0, plated_g) / Math.max(0.008, 0.16 * substrate_g));
}

// Fallback between particle updates only. Never replace settled-particle data.
// The effective attenuation is a visual fit, not a measurement of NTU.
export function chlorideHaze(sample: Sample) {
  if (sample.volume_ml <= 0.05) return 0;
  return 1 - Math.exp((-26000 * bulkMoles(sample, 'AgCl', 's')) / sample.volume_ml);
}
