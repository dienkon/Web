import { describe, expect, it } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import type { VesselState } from '../src/types/chemistry';
import { createWallCondensateLiquidClip } from '../src/vfx/materials/wallCondensateLiquidClip';
import { vesselLiquidSurfaceY } from '../src/science/vesselGeometry';
import { vesselVortexSurface } from '../src/science/vesselLiquidMotion';
import { vortexHeight } from '../src/science/liquidVortex';
import { getVesselProfile } from '../src/pour/physics/profiles';
import { volumeBelowPlane } from '../src/pour/physics/retained';

const sample = (patch: Partial<VesselState> = {}): VesselState => ({ id: 'wet', name: 'Wet glass', type: 'beaker',
  capacity_ml: 100, position: [0, 0, 0], rotationY: 0, isLocked: false, mass_g: 30, volume_ml: 30, volume: .3,
  temperature_c: 25, contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }],
  substances: ['H2O'], ph: 7, isBoiling: false, hasGas: false, hasPrecipitate: false, ...patch });

describe('wall condensate uses the liquid boundary in vessel coordinates', () => {
  it.each(['beaker', 'flask', 'cylinder'] as const)('follows the upright fill of %s glassware without changing the specimen', type => {
    const vessel = sample({ type }), before = JSON.stringify(vessel), clip = createWallCondensateLiquidClip(vessel);
    clip.update(vessel, new Matrix4());
    expect(clip.uniforms.uCondensateHeadspace.value.toArray()).toEqual([0, 1, 0, vesselLiquidSurfaceY(vessel)]);
    expect(JSON.stringify(vessel)).toBe(before);
    const level = clip.uniforms.uCondensateHeadspace.value.w;
    clip.update({ ...vessel, volume_ml: 60, mass_g: 60,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 60, moles: 60 / 18.015 }] }, new Matrix4());
    expect(clip.uniforms.uCondensateHeadspace.value.w).toBeGreaterThan(level);
  });

  it('preserves the requested volume when glass is tilted, translated and uniformly scaled', () => {
    const vessel = sample({ rotationZ: .65 }), clip = createWallCondensateLiquidClip(vessel);
    const matrix = new Matrix4().makeRotationZ(.65).scale(new Vector3(1.7, 1.7, 1.7)).setPosition(4, -2, 3);
    clip.update(vessel, matrix);
    const plane = clip.uniforms.uCondensateHeadspace.value;
    expect(plane.x).toBeCloseTo(Math.sin(.65), 12);
    expect(plane.y).toBeCloseTo(Math.cos(.65), 12);
    const profile = getVesselProfile(vessel.type, vessel.capacity_ml);
    const fraction = volumeBelowPlane(profile, plane.x, plane.y, plane.w)
      / volumeBelowPlane(profile, 0, 1, profile.baseY + profile.H);
    expect(fraction * vessel.capacity_ml).toBeCloseTo(30, 5);
    expect(clip.uniforms.uCondensateVortex.value.y).toBe(0);
  });

  it('uses the accepted vortex at the wall and falls back to hydrostatics on tilt', () => {
    const vessel = sample({ liquidMotion: { angularSpeed_rad_s: 35, phase_rad: 1.2, remainder_s: 0 } });
    const clip = createWallCondensateLiquidClip(vessel), before = JSON.stringify(vessel);
    clip.update(vessel, new Matrix4());
    const field = clip.uniforms.uCondensateVortex.value, vortex = vesselVortexSurface(vessel)!;
    expect(field.y).toBeGreaterThan(0);
    const radius = .8, height = field.z + field.y * radius ** 2 / (field.x + radius ** 2);
    expect(height).toBeCloseTo(vortexHeight(radius, 0, vortex), 12);
    clip.update({ ...vessel, rotationZ: .4 }, new Matrix4().makeRotationZ(.4));
    expect(clip.uniforms.uCondensateVortex.value.y).toBe(0);
    expect(JSON.stringify(vessel)).toBe(before);
  });

  it('leaves the full wall exposed after all liquid has been removed', () => {
    const vessel = sample(), clip = createWallCondensateLiquidClip(vessel);
    clip.update(vessel, new Matrix4());
    clip.update({ ...vessel, volume_ml: 0, mass_g: 0, contents: [] }, new Matrix4());
    expect(clip.uniforms.uCondensateHeadspace.value.w).toBeLessThan(-1e6);
    expect(clip.uniforms.uCondensateVortex.value.y).toBe(0);
  });
});
