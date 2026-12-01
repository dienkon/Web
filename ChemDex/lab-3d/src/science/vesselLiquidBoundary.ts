import type { VesselState } from '../types/chemistry';
import type { WallBead } from '../engine/wallDropletTransport';
import type { ContourPoint } from './vesselContours';
import type { VortexSurface } from './liquidVortex';
import { Euler, Quaternion, Vector3 } from 'three';
import { liquidSurfaceVolume } from '../engine/waterPhase';
import { getVesselProfile } from '../pour/physics/profiles';
import { solveLevel } from '../pour/physics/retained';
import { liquidInventoryMass } from '../handling/solidOccupancy';
import { vesselLiquidSurfaceY } from './vesselGeometry';
import { solveStockLiquidSurface } from './stockLiquidSurface';
import { wallSurfaceFrame } from './wallDropletGeometry';

export type LiquidUp = [number, number, number];

export function vesselLiquidUp(vessel: VesselState): LiquidUp | null {
  let rotation: Quaternion;
  if (vessel.physicalMotion) {
    const q = vessel.physicalMotion.rotation;
    if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isFinite)) return null;
    rotation = new Quaternion(...q);
  } else rotation = new Quaternion().setFromEuler(new Euler(0, vessel.rotationY ?? 0, vessel.rotationZ ?? 0, 'YXZ'));
  const length = rotation.length();
  if (!(length > 0) || !Number.isFinite(length)) return null;
  return new Vector3(0, 1, 0).applyQuaternion(rotation.normalize().invert()).toArray();
}

/** Liquid plane in model coordinates, including displacement by finite stocks. */
export function vesselLiquidLevel(vessel: VesselState, up: LiquidUp): number {
  const volume = liquidSurfaceVolume(vessel);
  if (!(volume > 0)) return -1e10;
  const density = vessel.volume_ml > 0 ? liquidInventoryMass(vessel) / vessel.volume_ml : 1;
  const stock = solveStockLiquidSurface(vessel, up, density);
  const tilt = Math.atan2(Math.hypot(up[0], up[2]), up[1]);
  return stock?.c ?? (tilt < 1e-8 ? vesselLiquidSurfaceY(vessel)
    : solveLevel(getVesselProfile(vessel.type, vessel.capacity_ml), tilt, volume).c);
}

/** First contact of a spherical cap's tangent-plane footprint with the liquid.
 * Curved vortex contact uses its local gradient, consistent with the cap model. */
export function wallLiquidContact(points: readonly ContourPoint[], up: LiquidUp, level: number, vortex?: VortexSurface) {
  const frames = new WeakMap<WallBead, { y: number; theta: number; frame: ReturnType<typeof wallSurfaceFrame> }>();
  return (bead: WallBead, radius_local: number): boolean => {
    if (level <= -1e9) return false;
    let cached = frames.get(bead);
    if (!cached || cached.y !== bead.y || cached.theta !== bead.theta) {
      cached = { y: bead.y, theta: bead.theta, frame: wallSurfaceFrame(points, bead.y, bead.theta) };
      frames.set(bead, cached);
    }
    const frame = cached.frame, [x, y, z] = frame.position;
    let gx = up[0], gy = up[1], gz = up[2], clearance = gx * x + gy * y + gz * z - level;
    if (vortex && vortex.amplitude > 1e-7) {
      const r2 = x * x + z * z, a2 = vortex.coreRadius ** 2, denominator = a2 + r2;
      const slope = vortex.amplitude * a2 / denominator ** 2;
      gx = -2 * x * slope; gy = 1; gz = -2 * z * slope;
      clearance = y - vortex.offset - vortex.amplitude * r2 / denominator;
    }
    const dot = gx * frame.normal[0] + gy * frame.normal[1] + gz * frame.normal[2];
    const alongWall = Math.sqrt(Math.max(0, gx * gx + gy * gy + gz * gz - dot * dot));
    return clearance <= Math.max(0, radius_local) * alongWall + 1e-10;
  };
}
