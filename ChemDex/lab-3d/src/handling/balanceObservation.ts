import type { VesselState } from '../types/chemistry';
import { calculateVesselMass, getBalanceDisplayValue } from '../engine/interactionEngine';

export interface BalanceObservation {
  epoch: number;
  vesselId: string | null;
  sampleRevision: number;
  tare_g: number;
  target_g: number;
  value_g: number;
  point: [number, number, number] | null;
  balancePosition: [number, number, number];
  settled: boolean;
}

export type LoadedBalanceObservation = BalanceObservation & { vesselId: string; point: [number, number, number] };

export function balanceTargetReading(vessel: VesselState | null, tare_g: number): number {
  return Number.parseFloat(getBalanceDisplayValue((vessel ? calculateVesselMass(vessel) : 0) - tare_g, 0, true));
}

/** Match the LCD to its current load even while its numerical response is settling. */
export function matchingBalanceObservation(
  reading: BalanceObservation | null, vessel: VesselState | null, epoch: number, tare_g: number,
  balancePosition: readonly [number, number, number],
): reading is BalanceObservation {
  return !!reading && Number.isFinite(reading.value_g)
    && reading.epoch === epoch && reading.vesselId === (vessel?.id ?? null)
    && reading.sampleRevision === (vessel?.effectSampleRevision ?? 0) && reading.tare_g === tare_g
    && reading.target_g === balanceTargetReading(vessel, tare_g)
    && (vessel ? !!reading.point && reading.point.every((value, axis) => Math.abs(value - vessel.position[axis]) < 1e-6)
      : reading.point === null)
    && reading.balancePosition.every((value, axis) => Math.abs(value - balancePosition[axis]) < 1e-6);
}

/** Only a settled reading from this sample may be recorded as a measurement. */
export function currentBalanceObservation(
  reading: BalanceObservation | null, vessel: VesselState, epoch: number, tare_g: number,
  balancePosition: readonly [number, number, number],
): reading is LoadedBalanceObservation {
  return matchingBalanceObservation(reading, vessel, epoch, tare_g, balancePosition)
    && reading.settled && reading.value_g === reading.target_g;
}
