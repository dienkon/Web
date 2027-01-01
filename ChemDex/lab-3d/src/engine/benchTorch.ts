import type { VesselState } from '../types/chemistry';
import { sampleHeatCapacity } from './thermalState';
import { dryVesselConductance } from './wallThermalPaths';

export type TorchLevel = 1 | 2 | 3;
export type Torch = { targetId: string; level: TorchLevel; delivered_J: number; power_W: number };
export const TORCH_WATTS = { 1: 180, 2: 460, 3: 900 } as const;
export function torchReceiver(v?: VesselState) {
  return (
    !!v &&
    (v.type === 'crucible' || v.type === 'evaporating_dish') &&
    !v.isShattered &&
    !v.isSealed &&
    !v.id.startsWith('lesson_vessel_')
  );
}
export function canApplyTorch(v?: VesselState) {
  if (!v || !torchReceiver(v) || !(v.mass_g > 0) || !v.contents.some((c) => c.mass_g > 0 && c.phase !== 'g'))
    return false;
  const q = v.physicalMotion?.rotation;
  return (
    Math.abs(v.rotationZ ?? 0) < 0.015 &&
    (!q || q[0] ** 2 + q[2] ** 2 < 0.00005) &&
    Number.isFinite(v.temperature_c)
  );
}

// Illustrative net power, not a calibration of a real torch. Heat enters the
// same integration as the plate and lamp. Never assign sample temperature.
export function advanceTorch(
  source: Torch,
  v: VesselState,
  dt: number,
  other_J: number,
  ambient_c: number,
): Torch | null {
  if (!canApplyTorch(v) || source.targetId !== v.id || !Number.isFinite(dt) || dt <= 0) return null;
  const ceiling = v.type === 'crucible' ? 1000 : 350;
  const gap = ceiling - v.temperature_c;
  const limit =
    gap < 0
      ? 0
      : Math.max(
          0,
          gap * sampleHeatCapacity(v) +
            dryVesselConductance(v) * (v.temperature_c - ambient_c) * dt -
            other_J,
        );
  const energy = Math.min(TORCH_WATTS[source.level] * dt, limit);
  return { ...source, delivered_J: source.delivered_J + energy, power_W: energy / dt };
}
