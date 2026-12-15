import type { ActiveKineticsState } from '../store/useAppStore';
import { sodiumReactionDuration } from '../science/sodiumWater';

type TimedSample = Pick<ActiveKineticsState, 'program' | 'progress' | 'initialVesselBaseline' | 'inductionElapsed_s'>;

/** Dimensionless teaching curves. A model half-time is the time to convert half
 * of an eligible sample after induction, at full contact. It is not a rate
 * constant measured in the footage. No visual duration enters these curves.
 * Reference families and limits are documented in docs/research/material-rates.vi.md. */
export function materialProgress(sample: TimedSample, seconds: number): number {
  const p = Number.isFinite(sample.progress) ? Math.max(0, Math.min(1, sample.progress)) : 0;
  const program = sample.program;
  if (!program || p >= 1 || !Number.isFinite(seconds) || seconds <= 0) return p;
  if (program.id === 'na_h2o' && sample.initialVesselBaseline) {
    // Preserve the existing sample-dependent pellet model, including temperature.
    const period = sodiumReactionDuration(sample.initialVesselBaseline);
    return Number.isFinite(period) && period > 0 ? Math.min(1, p + seconds / period) : p;
  }
  const { model, halfTime_s, induction_s } = program.chemistry.kinetics;
  if (!(halfTime_s > 0) || !Number.isFinite(halfTime_s)) return p;
  if (model === 'induction_then_fast' || model === 'autocatalytic') {
    const delay = induction_s ?? 0;
    if (!Number.isFinite(delay) || delay < 0) return p;
    const elapsed = sample.inductionElapsed_s ?? 0;
    if (!Number.isFinite(elapsed) || elapsed < 0) return p;
    sample.inductionElapsed_s = elapsed + seconds;
    seconds -= Math.min(seconds, Math.max(0, delay - elapsed));
    if (seconds <= 0) return p;
  }
  const t = seconds / halfTime_s;
  const left = 1 - p;
  let remaining: number;
  switch (model) {
    case 'surface_limited': {
      // Shrinking sphere, constant radial recession. A shrinking core is
      // an approximation for an irregular solid. Detailed metal/HCl uses RK4.
      const radius = Math.max(0, Math.cbrt(left) - (1 - Math.cbrt(0.5)) * t);
      return Math.max(p, 1 - radius ** 3);
    }
    case 'diffusion_limited': {
      // Resistance grows with the product layer. Integrate (1+2p) dp = 0.75 dt/t50,
      // i.e. finite initial film resistance followed by parabolic layer growth.
      const s = p * (1 + p) + 0.75 * t;
      return s >= 2 ? 1 : Math.max(p, (2 * s) / (1 + Math.sqrt(1 + 4 * s)));
    }
    case 'second_order':
      // Equal initial equivalents, x = 1 - 1/(1+t/t50). Retain the long tail.
      remaining = left / (1 + left * t);
      break;
    case 'autocatalytic': {
      // Seeded logistic law, dp/dt proportional to (seed+p)(1-p).
      // Seed is a dimensionless shape parameter, not extra chemical material.
      const seed = 0.04;
      const inverseOdds = (left / (seed + p)) * Math.exp(-Math.log((1 + 2 * seed) / seed) * t);
      remaining = ((1 + seed) * inverseOdds) / (1 + inverseOdds);
      break;
    }
    case 'heat_activated':
      // Nominal constant flux, capped by heat and gas ledgers at the call site.
      return Math.min(1, p + t * 0.5);
    case 'instant':
    case 'first_order':
    case 'induction_then_fast':
      remaining = left * Math.exp(-Math.LN2 * t);
      break;
    default:
      // In particular, Landolt has its own multi-species ledger.
      return p;
  }
  return remaining <= 1e-4 ? 1 : Math.max(p, 1 - remaining);
}
