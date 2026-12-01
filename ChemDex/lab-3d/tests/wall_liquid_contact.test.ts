import { describe, expect, it } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import { DEFAULT_LAB_ENVIRONMENT } from '../src/science/labEnvironment';
import { vesselInterior } from '../src/science/vesselDimensions';
import { vesselLiquidLevel, vesselLiquidUp, wallLiquidContact } from '../src/science/vesselLiquidBoundary';
import { vesselVortexSurface } from '../src/science/vesselLiquidMotion';
import { vortexHeight } from '../src/science/liquidVortex';
import { stepWallCondensation, returnWallWater } from '../src/engine/wallCondensation';

const cp = 4.184, a = { mass_g: .001, y: -.45, theta: 0, sliding: true };
const sample = (patch: Partial<VesselState> = {}): VesselState => {
  const vessel: VesselState = { id: 'wet', name: 'Wet glass', type: 'beaker', capacity_ml: 100,
    position: [0, 0, 0], rotationY: 0, isLocked: false, isSealed: true,
    mass_g: 30, volume_ml: 30, volume: .3, temperature_c: 25, ph: 7,
    contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
    isBoiling: false, hasGas: false, hasPrecipitate: false,
    environment: { ...DEFAULT_LAB_ENVIRONMENT, temperature_c: 25, relativeHumidity: 1, airSpeed_m_s: 0 }, ...patch };
  const wall = stepWallCondensation(vessel, 0, 0).wall;
  return { ...vessel, wallCondensation: { ...wall, inner_g: .002, innerWall_c: 25, outerWall_c: 25,
    innerBeads: [{ ...a }, { ...a, theta: Math.PI }] } };
};

describe('finite condensate contact with the actual liquid boundary', () => {
  it('returns only the submerged side of tilted glass and carries its sensible enthalpy', () => {
    const vessel = sample({ rotationZ: .65 }), before = JSON.stringify(vessel);
    const result = stepWallCondensation(vessel, 1 / 120, 0);
    expect(result.returnedStep_g).toBeCloseTo(.001, 13);
    expect(result.wall.innerBeads![0]).toMatchObject({ mass_g: .001, y: a.y, theta: 0, sliding: false });
    expect(result.wall.innerBeads![1].mass_g).toBe(0);
    expect(result.wall.innerMotionLimit).toBe('tilted-wall-motion-unavailable');
    expect(result.wall.inner_g + result.returnedStep_g).toBeCloseTo(.002, 13);
    expect(result.wall.returnedSensibleEnergy_J! + result.wall.inner_g * cp * result.wall.innerWall_c).toBeCloseTo(.002 * cp * 25, 12);
    expect(result.returnedTemperature_c).toBeCloseTo(25, 12);
    const received = returnWallWater({ ...vessel, wallCondensation: result.wall }, result.returnedStep_g, result.returnedTemperature_c);
    expect(received.mass_g + received.wallCondensation!.inner_g).toBeCloseTo(30.002, 12);
    expect(JSON.stringify(vessel)).toBe(before);
  });

  it('uses the physical quaternion instead of a stale Euler tilt', () => {
    const vessel = sample({ rotationZ: 1, physicalMotion: { rotation: [Math.sin(.65 / 2), 0, 0, Math.cos(.65 / 2)],
      velocity_m_s: [0, 0, 0], angularVelocity_rad_s: [0, 0, 0], tick: 0 } });
    vessel.wallCondensation!.innerBeads = [{ ...a, theta: Math.PI / 2 }, { ...a, theta: -Math.PI / 2 }];
    expect(vesselLiquidUp(vessel)![2]).toBeCloseTo(-Math.sin(.65), 12);
    const result = stepWallCondensation(vessel, 1 / 120, 0);
    expect(result.wall.innerBeads![0].mass_g).toBe(0);
    expect(result.wall.innerBeads![1].mass_g).toBeCloseTo(.001, 13);
    expect(result.returnedStep_g).toBeCloseTo(.001, 13);
  });

  it.each(['flask', 'cylinder'] as const)('resolves the two wall sides with the %s interior contour and capacity', type => {
    const capacity_ml = type === 'flask' ? 250 : 100, volume_ml = capacity_ml * .3;
    const vessel = sample({ type, capacity_ml, volume_ml, mass_g: volume_ml, rotationZ: .65,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: volume_ml, moles: volume_ml / 18.015 }] });
    const up = vesselLiquidUp(vessel)!, y = vesselLiquidLevel(vessel, up) / up[1];
    vessel.wallCondensation!.innerBeads = [{ ...a, y }, { ...a, y, theta: Math.PI }];
    const result = stepWallCondensation(vessel, 1 / 120, 0);
    expect(result.returnedStep_g).toBeCloseTo(.001, 12);
    expect(result.wall.innerBeads![0].mass_g).toBeCloseTo(.001, 12);
    expect(result.wall.innerBeads![1].mass_g).toBe(0);
  });

  it('keeps a denied return in place when the receiver is full', () => {
    const vessel = sample({ rotationZ: .65, mass_g: 100, volume_ml: 100, volume: 1,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 100, moles: 100 / 18.015 }] });
    const result = stepWallCondensation(vessel, 1 / 120, 0);
    expect(result.returnedStep_g).toBeLessThan(1e-10);
    for (let i = 0; i < 2; i++) {
      expect(result.wall.innerBeads![i].y).toBe(a.y);
      expect(result.wall.innerBeads![i].theta).toBe(vessel.wallCondensation!.innerBeads![i].theta);
    }
    expect(result.wall.inner_g + result.returnedStep_g).toBeCloseTo(.002, 12);
  });

  it('keeps floor collection for empty upright glass but does not invent a tilted collection path', () => {
    const vessel = sample({ mass_g: 0, volume_ml: 0, volume: 0, contents: [] });
    vessel.wallCondensation!.innerBeads = [{ ...a, y: vesselInterior('beaker').floorY + .001 },
      { ...a, theta: Math.PI, y: vesselInterior('beaker').floorY + .001 }];
    expect(stepWallCondensation(vessel, 1 / 120, 0).returnedStep_g).toBeCloseTo(.002, 12);
    const held = stepWallCondensation({ ...vessel, rotationZ: .65 }, 1 / 120, 0);
    expect(held.returnedStep_g).toBe(0);
    expect(held.wall.inner_g).toBeCloseTo(.002, 12);
  });

  it('returns a cap touched by the raised vortex rim, not by the lower mean fill', () => {
    const vessel = sample({ liquidMotion: { angularSpeed_rad_s: 48, phase_rad: 0, remainder_s: 0 } });
    const flat = vesselLiquidLevel(vessel, [0, 1, 0]), vortex = vesselVortexSurface(vessel)!;
    const wallRadius = vesselInterior('beaker').points.at(-2)![0];
    const y = (flat + vortexHeight(wallRadius, 0, vortex)) / 2;
    vessel.wallCondensation!.inner_g = 1e-7;
    vessel.wallCondensation!.innerBeads = [{ ...a, mass_g: 1e-7, y }];
    const still = stepWallCondensation({ ...vessel, liquidMotion: undefined }, 1 / 120, 0);
    expect(still.returnedStep_g).toBe(0);
    expect(stepWallCondensation(vessel, 1 / 120, 0).returnedStep_g).toBeCloseTo(1e-7, 15);
  });

  it('includes the finite tangent footprint before the cap center crosses the plane', () => {
    const up: [number, number, number] = [Math.sin(.6), Math.cos(.6), 0];
    const contact = wallLiquidContact([[1, -1], [1, 1]], up, 0);
    const bead = { ...a, y: (.02 - up[0]) / up[1] };
    expect(contact(bead, .04)).toBe(true);
    expect(contact(bead, .01)).toBe(false);
  });

  it.each([{ rotation: undefined }, { rotation: [0, 0, 0, 0] }, { rotation: [NaN, 0, 0, 1] },
    { rotation: [0, 0, 0] }])('holds finite film for a malformed orientation $rotation', ({ rotation }) => {
    const vessel = sample({ physicalMotion: { rotation: rotation as [number, number, number, number],
      velocity_m_s: [0, 0, 0], angularVelocity_rad_s: [0, 0, 0], tick: 0 } });
    const result = stepWallCondensation(vessel, 1 / 120, 0);
    expect(result.returnedStep_g).toBe(0);
    expect(result.wall.inner_g).toBeCloseTo(.002, 13);
    expect(result.wall.innerMotionLimit).toBe('invalid-wall-orientation');
  });
});
