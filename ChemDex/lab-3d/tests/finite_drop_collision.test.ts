import { describe, expect, it } from 'vitest';
import { traceFiniteDrop, vesselDropTarget, type DropCollisionTarget } from '../src/pour/physics/dropCollision';
import { SCENE_GRAVITY } from '../src/science/sceneUnits';
import { LAB_GEOMETRY } from '../src/core/labGeometry';
import type { VesselState } from '../src/types/chemistry';
import { vesselBodyTransform } from '../src/science/vesselScale';
import { vesselLiquidLevel } from '../src/science/vesselLiquidBoundary';

const radius = .1, target: DropCollisionTarget = { id: 'cylinder', position: [0, 0, 0],
  inner: [[0, 0], [1, 0], [1, 2]], outer: [[0, -.05], [1.05, -.05], [1.05, 2]],
  outerRim: [1.05, 2], liquidY: .5, liquidRadius: 1 };
const at = (hit: ReturnType<typeof traceFiniteDrop>, t: number) => hit.exitPos.map((p, i) => p + hit.exitVel[i] * t - (i === 1 ? SCENE_GRAVITY * t * t / 2 : 0));

describe('finite spherical drop first contact', () => {
  it('touches the tabletop with the lower sphere surface rather than waiting for its center', () => {
    const hit = traceFiniteDrop([0, 4, 0], [0, 0, 0], radius);
    const time = Math.sqrt(2 * (4 - LAB_GEOMETRY.tableTop_scene - radius) / SCENE_GRAVITY);
    expect(hit.timeOfFlight).toBeCloseTo(time, 8);
    expect(hit.impactPos[1]).toBe(LAB_GEOMETRY.tableTop_scene);
    expect(hit.impactCenter![1] - hit.impactPos[1]).toBeCloseTo(radius, 7);
    expect(at(hit, time - 1e-5)[1] - radius).toBeGreaterThan(LAB_GEOMETRY.tableTop_scene);
  });

  it('contacts a finite bench edge even when its center would miss the top rectangle', () => {
    const x = LAB_GEOMETRY.tableHalfWidth_scene + radius * .6;
    const hit = traceFiniteDrop([x, 4, 0], [0, 0, 0], radius);
    const h = radius * .8;
    expect(hit.impactPos).toEqual([LAB_GEOMETRY.tableHalfWidth_scene, LAB_GEOMETRY.tableTop_scene, 0]);
    expect(hit.impactCenter![1]).toBeCloseTo(LAB_GEOMETRY.tableTop_scene + h, 7);
    expect(hit.timeOfFlight).toBeCloseTo(Math.sqrt(2 * (4 - LAB_GEOMETRY.tableTop_scene - h) / SCENE_GRAVITY), 8);
    const miss = traceFiniteDrop([LAB_GEOMETRY.tableHalfWidth_scene + radius * 1.01, 4, 0], [0, 0, 0], radius);
    expect(miss.impactPos[1]).toBe(LAB_GEOMETRY.floor_scene);
  });

  it('does not collide with the underside of a bench after starting below it', () => {
    const hit = traceFiniteDrop([0, -2, 0], [0, -.3, 0], radius);
    expect(hit.impactPos[1]).toBe(LAB_GEOMETRY.floor_scene);
    expect(hit.impactCenter![1]).toBeCloseTo(LAB_GEOMETRY.floor_scene + radius, 11);
  });

  it('finds water contact at liquid height plus the radius, preserving a physical surface point', () => {
    const hit = traceFiniteDrop([0, 4, 0], [0, 0, 0], radius, target);
    expect(hit.landingKind).toBe('inside'); expect(hit.detailKind).toBe('liquid');
    expect(hit.impactPos).toEqual([0, .5, 0]);
    expect(hit.impactCenter![1]).toBeCloseTo(.5 + radius, 7);
    expect(hit.timeOfFlight).toBeCloseTo(Math.sqrt(2 * (4 - .5 - radius) / SCENE_GRAVITY), 8);
  });

  it('blocks a large drop at the rim although its centerline fits inside the opening', () => {
    const hit = traceFiniteDrop([.95, 4, 0], [0, 0, 0], radius, target);
    expect(hit.landingKind).toBe('rim');
    expect(hit.impactPos[0]).toBeCloseTo(1, 7);
    expect(hit.impactPos[1]).toBe(2);
    expect(Math.hypot(...hit.impactCenter!.map((p, i) => p - hit.impactPos[i]))).toBeCloseTo(radius, 7);
    const fit = traceFiniteDrop([.95, 4, 0], [0, 0, 0], .02, target);
    expect(fit.landingKind).toBe('inside'); expect(fit.detailKind).toBe('liquid');
  });

  it('stops a sealed mouth at its modeled lid boundary and never classifies it as intake', () => {
    const hit = traceFiniteDrop([0, 4, 0], [0, 0, 0], radius, { ...target, sealed: true });
    expect(hit.landingKind).toBe('rim'); expect(hit.impactPos[1]).toBe(2);
    expect(hit.impactCenter![1]).toBeCloseTo(2 + radius, 7);
  });

  it('resolves a sloped inside wall by its true normal offset, not just a radial shrink', () => {
    const conical: DropCollisionTarget = { ...target, outer: undefined, inner: [[0, 0], [.5, 0], [1.5, 2]],
      outerRim: [1.55, 2], liquidRadius: .75 };
    const hit = traceFiniteDrop([1.2, 4, 0], [0, 0, 0], radius, conical);
    expect(hit.landingKind).toBe('inside'); expect(hit.detailKind).toBe('wall_inner');
    const y = (1.2 - .5 + radius * Math.hypot(1, .5)) / .5;
    expect(hit.impactCenter![1]).toBeCloseTo(y, 7);
    expect(hit.impactPos[0]).toBeCloseTo(.5 + hit.impactPos[1] * .5, 12);
    expect(Math.hypot(...hit.impactCenter!.map((p, i) => p - hit.impactPos[i]))).toBeCloseTo(radius, 7);
  });

  it('classifies exterior contact before any path through the glass could reach the inside', () => {
    const hit = traceFiniteDrop([1.2, 1.5, 0], [-1, 0, 0], radius, target);
    expect(hit.landingKind).toBe('rim'); expect(hit.detailKind).toBe('other_vessel');
    expect(hit.impactPos[0]).toBeCloseTo(1.05, 7);
    expect(hit.impactCenter![0]).toBeCloseTo(1.05 + radius, 7);
  });

  it('detects a grazing ring contact and excludes a nearby miss without fixed time sampling', () => {
    const grazing: DropCollisionTarget = { ...target, position: [0, 1, 0], inner: [[1, 0], [1, 0]], outer: undefined,
      outerRim: [1, 0], liquidY: -10, liquidRadius: 0 };
    const time = .1, height = 1 + SCENE_GRAVITY * time * time / 2;
    const touch = traceFiniteDrop([1 + radius, height, 0], [0, 0, 0], radius, grazing);
    expect(touch.targetVesselId).toBe(grazing.id);
    expect(touch.timeOfFlight).toBeCloseTo(time, 4);
    const miss = traceFiniteDrop([1 + radius + 1e-5, height, 0], [0, 0, 0], radius, grazing);
    expect(miss.targetVesselId).toBeNull();
  });

  it('is invariant under azimuth rotation and translation along the receiver plane', () => {
    const a = traceFiniteDrop([.95, 4, 0], [0, 0, 0], radius, target);
    const angle = 1.2, b = traceFiniteDrop([3 + .95 * Math.cos(angle), 4, -2 + .95 * Math.sin(angle)], [0, 0, 0], radius,
      { ...target, position: [3, 0, -2] });
    expect(b.timeOfFlight).toBeCloseTo(a.timeOfFlight, 11);
    expect(b.impactPos[0]).toBeCloseTo(3 + a.impactPos[0] * Math.cos(angle), 11);
    expect(b.impactPos[2]).toBeCloseTo(-2 + a.impactPos[0] * Math.sin(angle), 11);
  });
});

it('builds the collision surface from the accepted vessel level and its capacity transform', () => {
  const vessel: VesselState = { id: 'glass', name: 'Glass', type: 'beaker', position: [0, -.135, 0], rotationY: 0,
    capacity_ml: 250, mass_g: 30, volume_ml: 30, volume: .12, temperature_c: 25, contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }],
    substances: ['H2O'], isLocked: true, ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false };
  const body = vesselBodyTransform(vessel), shape = vesselDropTarget(vessel)!;
  expect(shape.liquidY).toBeCloseTo(vesselLiquidLevel(vessel, [0, 1, 0]) * body.scale + body.offsetY, 12);
  expect(vesselDropTarget({ ...vessel, rotationZ: .5 })).toBeUndefined();
});
