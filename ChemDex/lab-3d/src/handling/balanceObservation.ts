import type { VesselState } from '../types/chemistry';
import { calculateVesselMass, getBalanceDisplayValue } from '../engine/interactionEngine';

export interface BalanceObservation {
  epoch: number;
  vesselId: string;
  sampleRevision: number;
  tare_g: number;
  target_g: number;
  value_g: number;
  point: [number, number, number];
  balancePosition: [number, number, number];
  settled: boolean;
}

export function balanceTargetReading(vessel: VesselState, tare_g: number): number {
  return Number.parseFloat(getBalanceDisplayValue(calculateVesselMass(vessel) - tare_g, 0, true));
}

/** A settled LCD reading is valid only for this sample, placement, tare and timeline. */
export function currentBalanceObservation(
  reading: BalanceObservation | null, vessel: VesselState, epoch: number, tare_g: number,
  balancePosition: readonly [number, number, number],
): reading is BalanceObservation {
  return !!reading && reading.settled && Number.isFinite(reading.value_g)
    && reading.epoch === epoch && reading.vesselId === vessel.id
    && reading.sampleRevision === (vessel.effectSampleRevision ?? 0) && reading.tare_g === tare_g
    && reading.target_g === balanceTargetReading(vessel, tare_g) && reading.value_g === reading.target_g
    && reading.point.every((value, axis) => Math.abs(value - vessel.position[axis]) < 1e-6)
    && reading.balancePosition.every((value, axis) => Math.abs(value - balancePosition[axis]) < 1e-6);
}
