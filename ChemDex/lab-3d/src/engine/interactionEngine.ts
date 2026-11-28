import * as THREE from 'three';
import { LAB_GEOMETRY, VESSEL_TARE_G, vesselTareG } from '../core/labGeometry';
import { VesselState, ChemicalDefinition } from '../types/chemistry';

/**
 * Reusable physical constraint parameters and laboratory geometry dimensions
 */
export const LAB_PHYSICS = {
  TABLE_SURFACE_Y: LAB_GEOMETRY.tableTop_scene,
  VESSEL_REST_Y: LAB_GEOMETRY.defaultVesselOrigin_scene,
  BURNER_SURFACE_Y: LAB_GEOMETRY.tableTop_scene + 0.105,
  BALANCE_PAN_Y: 0.15,
  BALANCE_POSITION: [7.5, -1.175, -2.5] as [number, number, number],
  BALANCE_PAN_RADIUS: 0.78,
  BALANCE_PAN_OFFSET_Z: -0.15,
  BALANCE_PAN_TOP_OFFSET_Y: 0.335,
  TRIPOD_GAUZE_Y: 0.22,
  TABLE_BOUNDS: {
    minX: -14.5,
    maxX: 14.5,
    minZ: -5.5,
    maxZ: 5.5,
  },
  CONTAINER_TARE_MASS: VESSEL_TARE_G,
};

/**
 * Calculate the exact mass of a container on the balance (Tare + Liquids + Dissolved Solids)
 */
export function calculateVesselMass(vessel: VesselState): number {
  const tare = vesselTareG(vessel.type, vessel.tare_g);
  // mass_g includes solvent and solutes; summing contents again double-counts.
  return tare + Math.max(0, vessel.mass_g) + Math.max(0, vessel.wallCoatingMass_g ?? 0) + Math.max(0, vessel.outerWallCoatingMass_g ?? 0)
    + Math.max(0, vessel.wallCondensation?.inner_g ?? 0) + Math.max(0, vessel.wallCondensation?.outer_g ?? 0)
    + Math.max(0, vessel.dynamicLoad_g ?? 0);
}

/**
 * Check the pan footprint. Support and motion are checked separately.
 */
export function isPositionOnBalancePan(x: number, z: number, balance: readonly [number, number, number] = LAB_PHYSICS.BALANCE_POSITION): boolean {
  const [bx, , bz] = balance;
  const dist = Math.hypot(x - bx, z - bz - LAB_PHYSICS.BALANCE_PAN_OFFSET_Z);
  return dist <= LAB_PHYSICS.BALANCE_PAN_RADIUS;
}

/**
 * Check if a vessel is placed on a Bunsen/Alcohol burner tripod gauze
 */
export function getNearestBurnerHeating(
  vesselPos: [number, number, number],
  burners: Record<string, { isOn: boolean; intensity: number; position: [number, number, number] }>
): { isHeating: boolean; intensity: number; distance: number } | null {
  for (const burner of Object.values(burners)) {
    if (!burner.isOn) continue;
    const dx = vesselPos[0] - burner.position[0];
    const dz = vesselPos[2] - burner.position[2];
    const horizontalDist = Math.hypot(dx, dz);
    
    // Within the tripod heating column
    if (horizontalDist < 1.4) {
      return {
        isHeating: true,
        intensity: burner.intensity || 3,
        distance: horizontalDist,
      };
    }
  }
  return null;
}

/**
 * Physics-based Pouring Threshold and Flow Rate Calculation
 * Returns flow rate in mL/s and dynamic stream origin in vessel local space
 */
export interface PourCalculation {
  isPouring: boolean;
  flowRate_ml_s: number; // 0 to 45 mL/s
  streamThickness: number; // 0.02 to 0.08
  dropletFrequency: number;
  rimWorldPosition: THREE.Vector3;
}

const _vesselQuat = new THREE.Quaternion();
const _rimLocal = new THREE.Vector3();
const _rimWorld = new THREE.Vector3();

export function calculatePourPhysics(
  tiltAngleRad: number, // 0 is upright, Math.PI is upside down
  currentVolume_ml: number,
  capacity_ml: number,
  vesselHeight: number = 2.0,
  vesselRadius: number = 0.9
): {
  isPouring: boolean;
  flowRate_ml_s: number;
  streamThickness: number;
  dropletFrequency: number;
} {
  if (currentVolume_ml <= 0.05) {
    return { isPouring: false, flowRate_ml_s: 0, streamThickness: 0, dropletFrequency: 0 };
  }

  const fillRatio = Math.min(1.0, currentVolume_ml / capacity_ml);
  // Pouring threshold angle decreases as fill ratio increases
  // Full vessel starts pouring around ~25° (0.43 rad), nearly empty vessel starts pouring around ~70° (1.22 rad)
  const thresholdAngle = THREE.MathUtils.lerp(1.22, 0.42, fillRatio);

  if (tiltAngleRad < thresholdAngle) {
    return { isPouring: false, flowRate_ml_s: 0, streamThickness: 0, dropletFrequency: 0 };
  }

  // Excess angle beyond threshold governs fluid dynamics
  const excessAngle = tiltAngleRad - thresholdAngle;
  // Normalized tilt power from 0 to 1
  const tiltPower = Math.min(1.0, excessAngle / (Math.PI / 2 - thresholdAngle + 0.2));

  // Max flow rate is ~35 mL/s
  const flowRate_ml_s = THREE.MathUtils.lerp(1.5, 35.0, Math.pow(tiltPower, 1.4));
  const streamThickness = THREE.MathUtils.lerp(0.025, 0.075, tiltPower);
  const dropletFrequency = tiltPower < 0.25 ? 12 : 3;

  return {
    isPouring: true,
    flowRate_ml_s,
    streamThickness,
    dropletFrequency,
  };
}

/**
 * Newton's Law of Cooling / Heating for Thermal Probes
 */
export function updateThermalResponse(
  currentProbeTemp: number,
  targetFluidTemp: number,
  dt: number,
  timeConstant: number = 2.2 // seconds to reach ~63%
): number {
  const alpha = 1 - Math.exp(-dt / timeConstant);
  return currentProbeTemp + (targetFluidTemp - currentProbeTemp) * alpha;
}

/**
 * Analytical Balance Noise Fluctuations
 * Generates realistic microscopic weight jitter before stabilizing
 */
export const BALANCE_RESOLUTION_G = 0.01;

export function getBalanceDisplayValue(
  targetMass: number,
  timeSec: number,
  isSettled: boolean
): string {
  if (Math.abs(targetMass) < BALANCE_RESOLUTION_G / 2) return '0.00 g';
  if (isSettled) return `${targetMass.toFixed(2)} g`;
  
  // Subtle fluctuating noise in the last decimal digit
  const microJitter = (Math.sin(timeSec * 16) * 0.03 + Math.cos(timeSec * 23) * 0.02);
  const displayVal = targetMass + microJitter;
  return `${Math.abs(displayVal) < BALANCE_RESOLUTION_G / 2 ? '0.00' : displayVal.toFixed(2)} g`;
}
