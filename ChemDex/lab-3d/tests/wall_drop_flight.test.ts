import { afterEach, describe, expect, it } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import type { WallDrainageDelivery } from '../src/engine/wallDrainage';
import { createWallDrainageParcels, retargetWallDrop } from '../src/engine/wallDrainage';
import { advancePourParcel, pourPositionAt } from '../src/engine/pourTransport';
import { SCENE_GRAVITY, CENTIMETERS_PER_SCENE_UNIT, liquidDropRadius } from '../src/science/sceneUnits';
import { LAB_GEOMETRY } from '../src/core/labGeometry';
import { TransitStreamGeometry } from '../src/pour/render/transitGeometry';
import { useAppStore } from '../src/store/useAppStore';
import { readWorkbenchInventory } from '../src/handling/workbenchInventory';
import { vesselWorldDimensions } from '../src/science/vesselScale';
import { vesselDropTarget } from '../src/pour/physics/dropCollision';

const original = useAppStore.getState();
afterEach(() => useAppStore.setState(original, true));
const delivery = (patch: Partial<WallDrainageDelivery> = {}): WallDrainageDelivery => ({ sourceId: 'source', sourceName: 'Source',
  position: [0, 4, 0], velocity: [0, 0, 0], outward: [1, 0, 0], sample: { mass_g: .1, volume_ml: .1,
    temperature_c: 7, color: '#f8fafc', substances: ['H2O'], contents: [{ formula: 'H2O', phase: 'l', mass_g: .1, moles: .1 / 18.015 }] }, ...patch });
const receiver = (patch: Partial<VesselState> = {}): VesselState => ({ id: 'receiver', name: 'Receiver', type: 'beaker', capacity_ml: 100,
  position: [0, -.135, 0], rotationY: 0, isLocked: true, mass_g: 30, volume_ml: 30, volume: .3, temperature_c: 25,
  contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
  ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false, ...patch });
const build = (vessels: Record<string, VesselState> = {}, d = delivery()) => createWallDrainageParcels([d], vessels, 1 / 120)[0];

describe('detached wall-drop flight', () => {
  it('follows the analytic gravity trajectory and transfers the whole drop only at impact', () => {
    const parcel = build(), t = parcel.trajectory.timeOfFlight;
    const radius = liquidDropRadius(parcel.sample.volume_ml);
    expect(t).toBeCloseTo(Math.sqrt(2 * (4 - LAB_GEOMETRY.tableTop_scene - radius) / SCENE_GRAVITY), 8);
    expect(parcel.trajectory.impactCenter![1] - radius).toBeCloseTo(LAB_GEOMETRY.tableTop_scene, 7);
    const early = advancePourParcel(parcel, t / 2);
    expect(early.contact).toBeNull(); expect(early.parcel.sample.mass_g).toBe(.1);
    expect(pourPositionAt(early.parcel.trajectory, early.parcel.elapsed_s)[1]).toBeCloseTo(4 - SCENE_GRAVITY * (t / 2) ** 2 / 2, 13);
    const arrived = advancePourParcel(early.parcel, t / 2 + 1e-10);
    expect(arrived.contact!.mass_g).toBe(.1); expect(arrived.parcel.sample.mass_g).toBe(0);
    expect(advancePourParcel(arrived.parcel, 1).contact).toBeNull();
    let split = parcel, delivered = 0;
    for (let i = 0; i < 50; i++) {
      const step = advancePourParcel(split, t * 1.01 / 50); split = step.parcel;
      if (step.contact) { expect(step.contact.mass_g).toBe(.1); delivered += step.contact.mass_g; }
    }
    expect(delivered).toBe(.1);
  });

  it('keeps the birth position/velocity and temperature through serialization and source movement', () => {
    const d = delivery({ velocity: [1, -2, .3] }), parcel = build({}, d), snapshot = structuredClone(parcel);
    d.position[0] = 9; d.velocity[0] = 9; d.sample.temperature_c = 90;
    expect(parcel).toEqual(snapshot);
    const restored = JSON.parse(JSON.stringify(parcel));
    expect(advancePourParcel(restored, .01)).toEqual(advancePourParcel(parcel, .01));
  });

  it('selects the first receiver reached, including a new receiver moved in before mouth crossing', () => {
    const low = receiver(), high = receiver({ id: 'high', position: [0, 1, 0] });
    expect(build({ receiver: low, high }).targetId).toBe('high');
    const parcel = advancePourParcel(build(), .01).parcel;
    expect(retargetWallDrop(parcel, { receiver: low }).targetId).toBe('receiver');
    const caught = build({ receiver: low });
    expect(retargetWallDrop(caught, { receiver: { ...low, position: [4, -.135, 0] } }).targetId).toBeNull();
    const mouthY = low.position[1] + vesselWorldDimensions(low).topY;
    const pastMouth = Math.sqrt(2 * (4 - mouthY) / SCENE_GRAVITY) + .001;
    const late = advancePourParcel(build(), pastMouth).parcel;
    expect(retargetWallDrop(late, { receiver: low }).targetId).toBeNull();
  });

  it('rejects the source, shattered/tilted glass and nonreceiving tools without steering the launch', () => {
    for (const v of [receiver({ id: 'source' }), receiver({ isShattered: true }), receiver({ rotationZ: .6 }), receiver({ type: 'hot_plate' })]) {
      const parcel = build({ [v.id]: v });
      expect(parcel.targetId).toBeNull(); expect(parcel.trajectory.exitVel).toEqual([0, 0, 0]);
    }
    const sealed = receiver({ isSealed: true }), blocked = build({ receiver: sealed });
    expect(blocked.trajectory.landingKind).toBe('rim');
    expect(blocked.trajectory.targetVesselId).toBe(sealed.id);
  });

  it('lands on the floor when released beyond or already below the bench', () => {
    for (const d of [delivery({ position: [20, 4, 0] }), delivery({ position: [0, -2, 0] }),
      delivery({ position: [15.9, 4, 0], velocity: [10, 0, 0] })]) {
      const parcel = build({}, d);
      expect(parcel.groundY).toBe(LAB_GEOMETRY.floor_scene);
      expect(parcel.trajectory.impactPos[1]).toBeCloseTo(LAB_GEOMETRY.floor_scene, 12);
    }
  });
});

it('renders exactly the carried volume at the engine position, then removes the drop after impact', () => {
  const geometry = new TransitStreamGeometry(), parcel = advancePourParcel(build(), .03).parcel;
  const before = structuredClone(parcel);
  geometry.update([parcel]);
  const pos = geometry.attributes.position, index = geometry.index!, center = pourPositionAt(parcel.trajectory, parcel.elapsed_s);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let volume = 0;
  for (let i = 0; i < geometry.drawRange.count; i += 3) {
    const vertices = [index.getX(i), index.getX(i + 1), index.getX(i + 2)].map(k => [pos.getX(k), pos.getY(k), pos.getZ(k)]);
    for (const vertex of vertices) vertex.forEach((p, axis) => { min[axis] = Math.min(min[axis], p); max[axis] = Math.max(max[axis], p); });
    const [a, b, c] = vertices.map(v => v.map((p, axis) => p - center[axis]));
    volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  }
  expect(Math.abs(volume) * CENTIMETERS_PER_SCENE_UNIT ** 3).toBeCloseTo(.1, 6);
  for (let axis = 0; axis < 3; axis++) expect((min[axis] + max[axis]) / 2).toBeCloseTo(center[axis], 6);
  expect(parcel).toEqual(before);
  geometry.update([]); expect(geometry.drawRange.count).toBe(0); geometry.dispose();
});

it('keeps drop mass in transit until receipt and preserves pause, receiver heat and total inventory', () => {
  const target = receiver(), parcel = build({ receiver: target });
  useAppStore.setState({ vessels: { receiver: target }, vesselIds: ['receiver'], burners: {}, inFlightPours: [parcel], spills: {},
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: false });
  const mass = readWorkbenchInventory(useAppStore.getState()).total_g;
  useAppStore.getState().advancePourTransport(parcel.trajectory.timeOfFlight / 2);
  expect(useAppStore.getState().vessels.receiver).toBe(target);
  expect(readWorkbenchInventory(useAppStore.getState()).masses.inFlight).toBe(.1);
  useAppStore.setState({ isSimulationPaused: true });
  const frozen = useAppStore.getState().inFlightPours;
  expect(useAppStore.getState().advancePourTransport(1)).toEqual([]);
  expect(useAppStore.getState().inFlightPours).toBe(frozen);
  useAppStore.setState({ isSimulationPaused: false });
  const arrivals = useAppStore.getState().advancePourTransport(parcel.trajectory.timeOfFlight);
  expect(arrivals[0].accepted_ml).toBeCloseTo(.1, 12);
  const state = useAppStore.getState();
  expect(state.inFlightPours).toHaveLength(0);
  expect(state.vessels.receiver.mass_g).toBeCloseTo(30.1, 12);
  expect(state.vessels.receiver.temperature_c).toBeLessThan(25);
  expect(readWorkbenchInventory(state).total_g).toBeCloseTo(mass, 12);
  expect(Object.values(state.spills)).toHaveLength(0);
});

it('deposits simultaneous ring drops without introducing an arrival-array direction', () => {
  const deliveries = Array.from({ length: 24 }, (_, i) => {
    const d = delivery({ position: [5 + Math.cos(i * Math.PI / 12), 4, -3 + Math.sin(i * Math.PI / 12)], outward: [0, 1, 0] });
    const mass_g = 20 / 24;
    d.sample = { ...d.sample, mass_g, volume_ml: mass_g, contents: [{ formula: 'H2O', phase: 'l', mass_g, moles: mass_g / 18.015 }] };
    return d;
  });
  const run = (order: WallDrainageDelivery[]) => {
    useAppStore.setState({ vessels: {}, vesselIds: [], burners: {}, spills: {}, activeKinetics: {}, pendingReactions: {},
      dissolvingSubstances: {}, isSimulationPaused: false, inFlightPours: createWallDrainageParcels(order, {}, .01) });
    useAppStore.getState().advancePourTransport(1);
    return Object.values(useAppStore.getState().spills).map(s => ({ mass: +s.mass_g.toFixed(10),
      position: s.position.map(v => +v.toFixed(10)), temperature: +s.temperature_c!.toFixed(10) }));
  };
  expect(run(deliveries)).toEqual(run([...deliveries].reverse()));
  expect(run(deliveries)).toHaveLength(1);
});

it('keeps oversized rim contact out of the receiver inventory while closing the material balance', () => {
  const target = receiver(), shape = vesselDropTarget(target)!;
  const d = delivery({ outward: [0, 1, 0] });
  d.position[0] = shape.inner.at(-1)![0] - liquidDropRadius(d.sample.volume_ml) / 2;
  const parcel = build({ receiver: target }, d);
  expect(parcel.trajectory.landingKind).toBe('rim');
  useAppStore.setState({ vessels: { receiver: target }, vesselIds: ['receiver'], burners: {}, spills: {},
    inFlightPours: [parcel], activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: false });
  const before = readWorkbenchInventory(useAppStore.getState()).total_g;
  const arrivals = useAppStore.getState().advancePourTransport(parcel.trajectory.timeOfFlight + .001);
  expect(arrivals).toEqual([]);
  expect(useAppStore.getState().inFlightPours[0].stage).toBe('surface');
  expect(Object.values(useAppStore.getState().spills)).toHaveLength(0);
  expect(useAppStore.getState().vessels.receiver.mass_g).toBe(target.mass_g);
  expect(readWorkbenchInventory(useAppStore.getState()).total_g).toBeCloseTo(before, 12);
});
