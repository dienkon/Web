import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import { liquidSurfaceVolume } from '../../engine/waterPhase';
import { getVesselProfile } from '../../pour/physics/profiles';
import { solveLevel } from '../../pour/physics/retained';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { vesselVortexSurface } from '../../science/vesselLiquidMotion';
import { solveStockLiquidSurface } from '../../science/stockLiquidSurface';
import { liquidInventoryMass } from '../../handling/solidOccupancy';

/** Shared by the optical film and finite drops, in vessel-model coordinates. */
export const WALL_CONDENSATE_LIQUID_CLIP_GLSL = `
  uniform vec4 uCondensateHeadspace;
  uniform vec3 uCondensateVortex;
  float condensateLiquidClearance(vec3 point) {
    if (uCondensateVortex.y > 0.0000001) {
      float r2 = dot(point.xz, point.xz);
      return point.y - (uCondensateVortex.z + uCondensateVortex.y * r2 / (uCondensateVortex.x + r2));
    }
    return dot(point, uCondensateHeadspace.xyz) - uCondensateHeadspace.w;
  }
`;

export function createWallCondensateLiquidClip(vessel: Pick<VesselState, 'type' | 'capacity_ml'>) {
  const profile = getVesselProfile(vessel.type, vessel.capacity_ml);
  const uniforms = {
    uCondensateHeadspace: { value: new THREE.Vector4(0, 1, 0, -1e10) },
    uCondensateVortex: { value: new THREE.Vector3(1, 0, 0) },
  };
  const up = new THREE.Vector3();
  const cache = { volume: -1, contents: undefined as VesselState['contents'] | undefined,
    stock: undefined as VesselState['stockMotion'] | undefined, up: new THREE.Vector3(), offset: -1e10 };
  return { uniforms, update(live: VesselState, localToWorld: THREE.Matrix4) {
    const elements = localToWorld.elements;
    up.set(elements[1], elements[5], elements[9]).normalize();
    const fillY = vesselLiquidSurfaceY(live), volume = liquidSurfaceVolume(live);
    const vortex = up.y > 1 - 1e-8 ? vesselVortexSurface(live) : undefined;
    uniforms.uCondensateVortex.value.set((vortex?.coreRadius ?? 1) ** 2, vortex?.amplitude ?? 0, vortex?.offset ?? fillY);
    if (cache.volume !== volume || cache.contents !== live.contents || cache.stock !== live.stockMotion || !cache.up.equals(up)) {
      const tilt = Math.atan2(Math.hypot(up.x, up.z), up.y);
      const density = live.volume_ml > 0 ? liquidInventoryMass(live) / live.volume_ml : 1;
      const stockSurface = volume > 0 ? solveStockLiquidSurface(live, up.toArray(), density) : null;
      cache.offset = volume <= 0 ? -1e10 : stockSurface?.c ?? (tilt < 1e-8 ? fillY : solveLevel(profile, tilt, volume).c);
      cache.volume = volume;
      cache.contents = live.contents;
      cache.stock = live.stockMotion;
      cache.up.copy(up);
    }
    uniforms.uCondensateHeadspace.value.set(up.x, up.y, up.z, cache.offset);
  } };
}
