import { afterEach, describe, expect, it } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import type { PourParcel } from '../src/engine/pourTransport';
import { attachSurfaceDrop, advanceSurfaceDrop, detachSurfaceDrop, surfaceDropFrame, coalesceSurfaceDrops } from '../src/engine/surfaceDropTransport';
import { createWallDrainageParcels } from '../src/engine/wallDrainage';
import { vesselLocalToWorld, vesselWorldDimensions } from '../src/science/vesselScale';
import { SurfaceDropGeometry } from '../src/pour/render/SurfaceDropGeometry';
import { CENTIMETERS_PER_SCENE_UNIT } from '../src/science/sceneUnits';
import { calculateVesselMass } from '../src/engine/interactionEngine';
import { readWorkbenchInventory } from '../src/handling/workbenchInventory';
import { useAppStore } from '../src/store/useAppStore';
import { clearHistory, getHistoryList } from '../src/store/persistence';

const original = useAppStore.getState(), cp = 4.184;
afterEach(() => { useAppStore.setState(original, true); clearHistory(); });
const vessel = (patch: Partial<VesselState> = {}): VesselState => ({ id: 'support', name: 'Support', type: 'beaker', capacity_ml: 100,
  position: [0, .7, 0], rotationY: 0, isLocked: true, mass_g: 30, volume_ml: 30, volume: .3, temperature_c: 25,
  contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
  ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false, ...patch });
function air(mass = .1, temperature = 7): PourParcel {
  return createWallDrainageParcels([{ sourceId: 'source', sourceName: 'Source', position: [0, 5, 0], velocity: [0, 0, 0], outward: [1, 0, 0],
    sample: { mass_g: mass, volume_ml: mass, temperature_c: temperature, color: '#f8fafc', substances: ['H2O'],
      contents: [{ formula: 'H2O', phase: 'l', mass_g: mass, moles: mass / 18.015 }] } }], {}, .01)[0];
}
function attached(v = vessel(), mass = .1, temperature = 7, y = .4, theta = 0) {
  const drop = air(mass, temperature);
  drop.trajectory = { ...drop.trajectory, landingKind: 'rim', detailKind: 'other_vessel', targetVesselId: v.id,
    impactPos: vesselLocalToWorld(v, [Math.cos(theta), y, Math.sin(theta)]) };
  return attachSurfaceDrop(drop, drop.sample, v)!;
}
function plane(v = vessel({ isSealed: true }), mass = .1, temperature = 7, x = 0) {
  const drop = air(mass, temperature);
  drop.trajectory = { ...drop.trajectory, landingKind: 'rim', detailKind: undefined, targetVesselId: v.id,
    impactPos: vesselLocalToWorld(v, [x, 1, 0]) };
  return attachSurfaceDrop(drop, drop.sample, v)!;
}

describe('finite drops supported by a real collision', () => {
  it('keeps the impact mass, moles and temperature outside the bulk inventory', () => {
    const v = vessel(), cap = attached(v);
    expect(cap.stage).toBe('surface'); expect(cap.surfaceDrop!.kind).toBe('outer');
    expect(cap.sample.mass_g).toBe(.1); expect(cap.sample.temperature_c).toBe(7);
    expect(cap.sample.contents[0].moles).toBe(.1 / 18.015);
    expect(v.mass_g).toBe(30);
    expect(surfaceDropFrame(cap, v).position).toEqual(vesselLocalToWorld(v, [1, .4, 0]));
  });

  it('holds a small pinned cap without losing water or inventing a puddle', () => {
    const v = vessel(), cap = attached(v, 1e-6), before = structuredClone(cap);
    const next = advanceSurfaceDrop(cap, 1, v);
    expect(next.stage).toBe('surface'); expect(next.surfaceDrop!.y).toBe(cap.surfaceDrop!.y);
    expect(next.surfaceDrop!.theta).toBe(0); expect(next.sample).toEqual(cap.sample);
    expect(cap).toEqual(before);
  });

  it('slides a mobile cap down the glass, detaches at the bottom and retains the complete sample in air', () => {
    const v = vessel(); let cap = attached(v);
    const first = advanceSurfaceDrop(cap, .01, v);
    expect(first.surfaceDrop!.y).toBeLessThan(cap.surfaceDrop!.y);
    cap = first;
    for (let i = 0; i < 300 && cap.stage === 'surface'; i++) cap = advanceSurfaceDrop(cap, .01, v);
    expect(cap.stage).toBe('air'); expect(cap.pointDrop).toBe(true);
    expect(cap.surfaceDrop).toBeUndefined(); expect(cap.sourceId).toBe(v.id);
    expect(cap.sample.mass_g).toBe(.1); expect(cap.sample.temperature_c).toBe(7);
    expect(cap.trajectory.timeOfFlight).toBeGreaterThan(0);
  });

  it('pins a cap on an upright lid and slides it downhill when the same lid is tilted', () => {
    const v = vessel({ isSealed: true }), cap = plane(v), stationary = advanceSurfaceDrop(cap, .1, v);
    expect(stationary.surfaceDrop!.x).toBe(0); expect(stationary.surfaceDrop!.z).toBe(0);
    const tilted = { ...v, rotationZ: .65 }, oldY = surfaceDropFrame(cap, tilted).position[1];
    const moving = advanceSurfaceDrop(cap, .01, tilted);
    expect(moving.surfaceDrop!.x).toBeLessThan(0);
    expect(surfaceDropFrame(moving, tilted).position[1]).toBeLessThan(oldY);
    const edge = advanceSurfaceDrop(moving, 10, tilted);
    expect(edge.stage).toBe('surface'); expect(edge.sample.mass_g).toBe(.1);
    expect(edge.surfaceDrop!.motionLimit).toBe('plane-edge-transfer-unavailable');
  });

  it('keeps an underside hit at its real contact point rather than projecting it onto the outer side', () => {
    const v = vessel(), drop = air();
    drop.trajectory = { ...drop.trajectory, landingKind: 'rim', detailKind: 'other_vessel', impactPos: vesselLocalToWorld(v, [.2, -1, 0]) };
    const cap = attachSurfaceDrop(drop, drop.sample, v)!;
    expect(cap.surfaceDrop!.kind).toBe('plane');
    expect(surfaceDropFrame(cap, v).position).toEqual(drop.trajectory.impactPos);
    expect(surfaceDropFrame(cap, v).normal[1]).toBe(-1);
    expect(advanceSurfaceDrop(cap, .1, v).surfaceDrop!.motionLimit).toBe('overhanging-plane-unavailable');
  });

  it('follows a moved support without time advancement and detaches from the last valid pose after removal', () => {
    const v = vessel(), cap = attached(v), moved = { ...v, position: [3, 1, -2] as [number, number, number], rotationY: .8 };
    const frame = surfaceDropFrame(cap, moved);
    expect(frame.position).toEqual(vesselLocalToWorld(moved, [1, .4, 0]));
    const accepted = advanceSurfaceDrop(cap, .001, moved), saved = JSON.parse(JSON.stringify(accepted));
    const detached = advanceSurfaceDrop(saved, .01, null);
    const point = surfaceDropFrame(saved).position, delta = detached.trajectory.exitPos.map((p, i) => p - point[i]);
    expect(detached.stage).toBe('air'); expect(detached.sample).toEqual(cap.sample);
    expect(Math.hypot(...delta)).toBeLessThan(.1);
    expect(detached.trajectory.exitPos[0]).toBeGreaterThan(2);
    expect(advanceSurfaceDrop(cap, 0, moved)).toBe(cap);
  });

  it('retains a rim-spanning cap with an explicit limit instead of dropping it directly onto the table', () => {
    const v = vessel(), drop = air();
    drop.trajectory = { ...drop.trajectory, landingKind: 'rim', detailKind: undefined,
      impactPos: vesselLocalToWorld(v, [1.0025, .99, 0]) };
    const cap = attachSurfaceDrop(drop, drop.sample, v)!, next = advanceSurfaceDrop(cap, 1, v);
    expect(next.stage).toBe('surface'); expect(next.sample.mass_g).toBe(.1);
    expect(next.surfaceDrop!.kind).toBe('rim'); expect(next.surfaceDrop!.motionLimit).toBe('wall-span-unavailable');
    surfaceDropFrame(next).position.forEach((p, i) => expect(p).toBeCloseTo(drop.trajectory.impactPos[i], 12));
  });
});

it('coalesces touching caps across the periodic seam and conserves water, moles and sensible energy', () => {
  const v = vessel(), a = attached(v, .001, 7, .4, Math.PI - .004), b = attached(v, .002, 65, .4, -Math.PI + .004);
  const before = structuredClone([a, b]), result = coalesceSurfaceDrops([a, b]);
  expect(result).toHaveLength(1);
  expect(result[0].sample.mass_g).toBe(.003);
  expect(result[0].sample.contents[0].moles).toBeCloseTo(.003 / 18.015, 14);
  expect(result[0].sample.temperature_c * result[0].sample.mass_g * cp).toBeCloseTo(cp * (.001 * 7 + .002 * 65), 13);
  expect(Math.abs(result[0].surfaceDrop!.theta - Math.PI)).toBeLessThan(.01);
  expect([a, b]).toEqual(before);
  expect(coalesceSurfaceDrops([a, attached(v, .001, 25, .4, 0)])).toHaveLength(2);
});

it('projects a closed, volume-correct cap read-only and avoids GPU writes while only its pinned age changes', () => {
  const v = vessel({ isSealed: true }), cap = plane(v), geometry = new SurfaceDropGeometry();
  geometry.update([cap], { [v.id]: v });
  const p = geometry.attributes.position, indices = geometry.index!, origin = surfaceDropFrame(cap, v).position;
  let volume = 0;
  for (let i = 0; i < geometry.drawRange.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => { const j = indices.getX(i + k); return [p.getX(j) - origin[0], p.getY(j) - origin[1], p.getZ(j) - origin[2]]; });
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  expect(Math.abs(volume) * CENTIMETERS_PER_SCENE_UNIT ** 3).toBeCloseTo(.1, 6);
  const version = (p as { version: number }).version;
  const next = advanceSurfaceDrop(cap, .1, v), state = JSON.stringify(next);
  geometry.update([next], { [v.id]: { ...v } });
  expect((p as { version: number }).version).toBe(version);
  expect(JSON.stringify(next)).toBe(state);
  geometry.update([next], { [v.id]: { ...v, position: [2, .7, 0] } });
  expect((p as { version: number }).version).toBeGreaterThan(version);
  geometry.dispose();
});

it('routes real exterior collision → supported cap → air → puddle once, including the instrument load', () => {
  const v = vessel(), top = v.position[1] + vesselWorldDimensions(v).topY;
  const drop = air();
  const radius = vesselWorldDimensions(v).rimRadius;
  const [launched] = createWallDrainageParcels([{ sourceId: 'source', sourceName: 'Source', position: [radius + .3, top - .1, 0],
    velocity: [-4, 0, 0], outward: [1, 0, 0], sample: drop.sample }], { [v.id]: v }, .01);
  expect(launched.trajectory.detailKind).toBe('other_vessel');
  useAppStore.setState({ vessels: { [v.id]: v }, vesselIds: [v.id], burners: {}, inFlightPours: [launched], spills: {},
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: false });
  const before = readWorkbenchInventory(useAppStore.getState()).total_g;
  useAppStore.getState().advancePourTransport(launched.trajectory.timeOfFlight + 1e-8);
  const hit = useAppStore.getState();
  expect(hit.inFlightPours[0].stage).toBe('surface'); expect(Object.values(hit.spills)).toHaveLength(0);
  expect(hit.vessels[v.id].mass_g).toBe(30);
  expect(calculateVesselMass(hit.vessels[v.id]) - calculateVesselMass(v)).toBeCloseTo(.1, 12);
  for (let i = 0; i < 500 && useAppStore.getState().inFlightPours.length; i++) useAppStore.getState().advancePourTransport(.01);
  const end = useAppStore.getState();
  expect(end.inFlightPours).toHaveLength(0);
  const exchange = end.surfaceWaterExchange!, puddle = Object.values(end.spills)[0];
  expect(puddle.mass_g + exchange.released_g - exchange.collected_g).toBeCloseTo(.1, 12);
  expect(puddle.mass_g * cp * puddle.temperature_c + exchange.releasedEnergy_J - exchange.receivedEnergy_J).toBeCloseTo(.1 * cp * 7, 10);
  expect(readWorkbenchInventory(end).total_g + exchange.released_g - exchange.collected_g).toBeCloseTo(before, 12);
  expect(end.vessels[v.id].outerWallCoatingMass_g).toBe(0);
});

it('releases the lid cap into its now-open receiver without recapturing a removed lid', () => {
  const sealed = vessel({ isSealed: true }), cap = plane(sealed), open = { ...sealed, isSealed: false };
  useAppStore.setState({ vessels: { [open.id]: open }, vesselIds: [open.id], burners: {}, inFlightPours: [cap], spills: {},
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: false });
  const before = readWorkbenchInventory(useAppStore.getState()).total_g;
  useAppStore.getState().advancePourTransport(.01);
  expect(useAppStore.getState().inFlightPours[0].stage).toBe('air');
  for (let i = 0; i < 250 && useAppStore.getState().inFlightPours.length; i++) useAppStore.getState().advancePourTransport(.01);
  const end = useAppStore.getState();
  expect(end.inFlightPours).toHaveLength(0); expect(Object.values(end.spills)).toHaveLength(0);
  expect(end.vessels[open.id].mass_g).toBeCloseTo(30.1, 12);
  expect(readWorkbenchInventory(end).total_g).toBeCloseTo(before, 12);
});

it('holds the last finite pose on malformed orientation and resumes with a valid support', () => {
  const v = vessel(), cap = attached(v, 1e-6), broken = { ...v, physicalMotion: { rotation: [0, 0, 0, 0] as [number, number, number, number],
    velocity_m_s: [0, 0, 0] as [number, number, number], angularVelocity_rad_s: [0, 0, 0] as [number, number, number], tick: 1 } };
  const held = advanceSurfaceDrop(cap, .1, broken);
  expect(held.surfaceDrop!.motionLimit).toBe('invalid-wall-orientation');
  expect(surfaceDropFrame(held, broken)).toEqual(surfaceDropFrame(cap, v));
  expect(advanceSurfaceDrop(held, .1, v).surfaceDrop!.motionLimit).toBeUndefined();
});

it.each(['position', 'orientation'] as const)('releases from the last finite pose when the support has an invalid %s', kind => {
  const v = vessel(), cap = attached(v, .001), expected = detachSurfaceDrop(cap, v);
  const broken: VesselState = kind === 'position' ? { ...v, position: [NaN, .7, 0] }
    : { ...v, physicalMotion: { rotation: [NaN, 0, 0, 1], velocity_m_s: [0, 0, 0], angularVelocity_rad_s: [0, 0, 0], tick: 1 } };
  const released = detachSurfaceDrop(cap, broken);
  expect(released.trajectory.exitPos).toEqual(expected.trajectory.exitPos);
  expect(released.trajectory.exitVel).toEqual(expected.trajectory.exitVel);
  expect(Number.isFinite(released.trajectory.timeOfFlight)).toBe(true);
  expect(released.sample).toEqual(cap.sample);
  // Removal can happen while paused, before transport gets a valid pose again.
  useAppStore.setState({ vessels: { [v.id]: broken }, vesselIds: [v.id], burners: {}, inFlightPours: [cap], spills: {},
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: true });
  useAppStore.getState().removeVessel(v.id);
  expect(useAppStore.getState().inFlightPours[0].trajectory.exitVel).toEqual(expected.trajectory.exitVel);
});

it.each(['remove', 'shatter'] as const)('%s releases caps at the current paused pose without counting a second water inventory', action => {
  const v = vessel(), cap = attached(v, 1e-6), moved = { ...v, position: [3, 1, -2] as [number, number, number] };
  useAppStore.setState({ vessels: { [v.id]: moved }, vesselIds: [v.id], burners: {}, inFlightPours: [cap], spills: {},
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: true });
  const before = readWorkbenchInventory(useAppStore.getState()).total_g;
  if (action === 'remove') useAppStore.getState().removeVessel(v.id);
  else useAppStore.getState().shatterVessel(v.id, 'test');
  const state = useAppStore.getState();
  expect(state.inFlightPours[0].stage).toBe('air');
  expect(state.inFlightPours[0].sample.mass_g).toBe(1e-6);
  expect(state.inFlightPours[0].trajectory.exitPos[0]).toBeGreaterThan(3);
  if (action === 'remove') {
    const saved = getHistoryList().at(-1)!.snapshot.materials!.inFlightPours![0];
    expect(saved.stage).toBe('air'); expect(saved.trajectory.exitPos).toEqual(state.inFlightPours[0].trajectory.exitPos);
  }
  if (action === 'shatter') expect(readWorkbenchInventory(state).total_g).toBeCloseTo(before, 12);
});

it('collects supported caps into waste exactly once without blocking sample collection indefinitely', () => {
  const v = vessel(), cap = attached(v, .1);
  useAppStore.setState({ vessels: { [v.id]: v }, vesselIds: [v.id], burners: {}, inFlightPours: [cap], spills: {},
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, wasteMass_g: 0, wasteContents: [], isSimulationPaused: true });
  const before = readWorkbenchInventory(useAppStore.getState()).total_g;
  expect(useAppStore.getState().emptyVessel(v.id)).toBe(true);
  let state = useAppStore.getState();
  expect(state.inFlightPours).toHaveLength(0); expect(state.wasteMass_g).toBeCloseTo(30.1, 12);
  expect(state.wasteContents.reduce((sum, c) => sum + c.mass_g, 0)).toBeCloseTo(30.1, 12);
  expect(readWorkbenchInventory(state).total_g).toBeCloseTo(before, 12);
  expect(state.vessels[v.id].outerWallCoatingMass_g).toBe(0);
  expect(useAppStore.getState().emptyVessel(v.id)).toBe(true);
  state = useAppStore.getState(); expect(state.wasteMass_g).toBeCloseTo(30.1, 12);
});
