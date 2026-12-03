import { afterEach, describe, expect, it } from 'vitest';
import type { VesselState, SpillState } from '../src/types/chemistry';
import type { LiquidAliquot } from '../src/handling/aliquot';
import { transportWallBeads, type WallDropDrainReceipt } from '../src/engine/wallDropletTransport';
import { wallDrainageDeliveries } from '../src/engine/wallDrainage';
import { mergeWorkbenchSpill, mergeWorkbenchSpillDeliveries, type SpillDelivery } from '../src/engine/spillInventory';
import { stepWallCondensation } from '../src/engine/wallCondensation';
import { routeWaterVaporToWall } from '../src/engine/waterVaporRouting';
import { vesselBodyTransform } from '../src/science/vesselScale';
import { DEFAULT_LAB_ENVIRONMENT } from '../src/science/labEnvironment';
import { LAB_GEOMETRY } from '../src/core/labGeometry';
import { useAppStore } from '../src/store/useAppStore';
import { readWorkbenchInventory } from '../src/handling/workbenchInventory';

const cp = 4.184, original = useAppStore.getState();
afterEach(() => useAppStore.setState(original, true));
const water = (mass_g: number, temperature_c: number): LiquidAliquot => ({ mass_g, volume_ml: mass_g,
  temperature_c, color: '#f8fafc', substances: ['H2O'], contents: [{ formula: 'H2O', phase: 'l', mass_g, moles: mass_g / 18.015 }] });
const sample = (temperature_c = 7): VesselState => ({ id: 'wall-drain', name: 'Runoff', type: 'beaker', capacity_ml: 100,
  position: [3, -.135, -2], rotationY: 0, isLocked: true, isSealed: true, ...water(30, temperature_c), volume: .3,
  ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false,
  environment: { ...DEFAULT_LAB_ENVIRONMENT, temperature_c, relativeHumidity: 1, airSpeed_m_s: 0 },
  effectsEnvironment: { temperature_c, relativeHumidity: 1, airSpeed_m_s: 0 } });
function wet(temperature_c = 7) {
  const v = sample(temperature_c);
  v.wallCondensation = { ...stepWallCondensation(v, 0, 0).wall, outer_g: .1, outerWall_c: temperature_c,
    outerBeads: [{ mass_g: .1, y: -.94, theta: .4, sliding: false }] };
  return v;
}
const energy = (spills: Record<string, SpillState>) => Object.values(spills).reduce((sum, s) => sum + cp * s.mass_g * s.temperature_c!, 0);

describe('finite wall drain receipts', () => {
  it('records only accepted mass at the detachment site and temperature before repositioning a remainder', () => {
    const receipts: WallDropDrainReceipt[] = [], before = { mass_g: .1, y: .05, theta: .3, sliding: false };
    const input = { previous: [before], initialMass_g: .1, deposited_g: 0, evaporated_g: 0, dt: 1 / 120,
      points: [[1, 0], [1, 2]] as const, bottom: 0, top: 2, temperature_c: 65, inner: false,
      maximumDrain_g: .04, onDrain: (receipt: WallDropDrainReceipt) => receipts.push(receipt) };
    const out = transportWallBeads(input);
    expect(receipts).toEqual([{ mass_g: .04, temperature_c: 65, sensibleEnergy_J: .04 * cp * 65, y: .05, theta: .3 }]);
    expect(out.drained_g).toBe(.04); expect(out.retained_g).toBeCloseTo(.06, 14);
    expect(out.beads[0].y).not.toBe(receipts[0].y);
    expect(before).toEqual({ mass_g: .1, y: .05, theta: .3, sliding: false });
    receipts.length = 0;
    transportWallBeads({ ...input, previous: out.beads, initialMass_g: out.retained_g, maximumDrain_g: 0 });
    expect(receipts).toEqual([]);
  });

  it.each([7, 65])('preserves the %s C water packet independently of large lifetime counters', temperature_c => {
    const v = wet(temperature_c);
    v.wallCondensation!.drainedOutside_g = 1e16;
    v.wallCondensation!.outerDrainedSensibleEnergy_J = 1e20;
    const routed = routeWaterVaporToWall(v, v, .1);
    expect(routed.drainedOutside_g).toBeCloseTo(.1, 13);
    expect(routed.wallDrainages.reduce((sum, d) => sum + d.sample.mass_g, 0)).toBeCloseTo(.1, 13);
    const spills = mergeWorkbenchSpillDeliveries({}, routed.wallDrainages);
    expect(energy(spills)).toBeCloseTo(.1 * cp * temperature_c, 10);
    expect(Object.values(spills)[0].temperature_c).toBeCloseTo(temperature_c, 11);
  });

  it('snapshots a capacity-scaled, yawed and tilted wall point before later vessel motion', () => {
    const v = sample(); v.rotationY = .8; v.rotationZ = .35;
    const receipt = { mass_g: .1, temperature_c: 7, sensibleEnergy_J: .1 * cp * 7, y: -.5, theta: .4 };
    const [delivery] = wallDrainageDeliveries(v, [receipt]), { scale, offsetY } = vesselBodyTransform(v);
    const x = Math.cos(.4) * scale, y = -.5 * scale + offsetY, z = Math.sin(.4) * scale;
    const rx = x * Math.cos(.35) - y * Math.sin(.35), ry = x * Math.sin(.35) + y * Math.cos(.35);
    expect(delivery.position[0]).toBeCloseTo(3 + rx * Math.cos(.8) + z * Math.sin(.8), 13);
    expect(delivery.position[1]).toBeCloseTo(-.135 + ry, 13);
    expect(delivery.position[2]).toBeCloseTo(-2 - rx * Math.sin(.8) + z * Math.cos(.8), 13);
    const snapshot = structuredClone(delivery);
    v.position[0] += 5; v.rotationY = 2;
    expect(delivery).toEqual(snapshot);
    expect(delivery.sample).toEqual(water(.1, 7));
  });

  it('captures actual exterior advection receipts while holding a malformed pose or invalid time', () => {
    const v = wet(); v.rotationZ = .3; v.wallCondensation!.outerBeads![0].y = -.4;
    const out = stepWallCondensation(v, 1, 0);
    expect(out.outsideDrainReceipts.length).toBeGreaterThan(0);
    expect(out.outsideDrainReceipts.reduce((sum, r) => sum + r.mass_g, 0)).toBeCloseTo(out.drainedStep_g, 14);
    expect(out.outsideDrainReceipts.reduce((sum, r) => sum + r.sensibleEnergy_J, 0)).toBeCloseTo(out.wall.outerDrainedSensibleEnergy_J!, 13);
    expect(out.outsideDrainReceipts[0].y).toBeLessThan(-.4);
    expect(stepWallCondensation(v, 0, 0).outsideDrainReceipts).toEqual([]);
    const invalid = { ...v, physicalMotion: { rotation: [0, 0, 0, 0] as [number, number, number, number],
      velocity_m_s: [0, 0, 0] as [number, number, number], angularVelocity_rad_s: [0, 0, 0] as [number, number, number], tick: 0 } };
    expect(stepWallCondensation(invalid, .1, 0).outsideDrainReceipts).toEqual([]);
  });
});

describe('simultaneous unequal runoff deliveries', () => {
  const receipts: SpillDelivery[] = [
    { position: [0, -.9, 0], sample: water(.1, 7) },
    { position: [.01, -.9, 0], sample: water(.2, 65) },
    { position: [.02, -.9, 0], sample: water(.7, 20) },
  ];
  it('preserves mass, species, first moment and sensible heat regardless of arrival ordering', () => {
    for (const order of [receipts, [...receipts].reverse(), [receipts[1], receipts[2], receipts[0]]]) {
      const out = mergeWorkbenchSpillDeliveries({}, order), values = Object.values(out);
      expect(values).toHaveLength(1);
      const pool = values[0];
      expect(pool.mass_g).toBeCloseTo(1, 14); expect(pool.volume_ml).toBeCloseTo(1, 14);
      expect(pool.position[0]).toBeCloseTo(.016, 14);
      expect(pool.position.slice(1)).toEqual([LAB_GEOMETRY.tableTop_scene, 0]);
      expect(pool.temperature_c).toBeCloseTo(27.7, 12);
      expect(pool.contents![0].mass_g).toBeCloseTo(1, 14);
      expect(pool.contents![0].moles).toBeCloseTo(1 / 18.015, 14);
      expect(energy(out)).toBeCloseTo(receipts.reduce((sum, r) => sum + cp * r.sample.mass_g * r.sample.temperature_c, 0), 12);
    }
  });

  it('mixes with a contacted old pool while keeping a distant pool intact', () => {
    let before = mergeWorkbenchSpill({}, [0, -.9, 0], .4, ['H2O'], '#fff', 'existing', .4, water(.4, 30).contents, 30);
    before = mergeWorkbenchSpill(before, [5, -.9, 0], 1, ['H2O'], '#fff', 'far', 1, water(1, 10).contents, 10);
    const far = Object.values(before).find(p => p.sourceVesselName === 'far')!;
    const out = mergeWorkbenchSpillDeliveries(before, receipts);
    expect(out[far.id]).toBe(far);
    expect(energy(out)).toBeCloseTo(energy(before) + cp * 27.7, 12);
    expect(Object.values(out).reduce((sum, p) => sum + p.mass_g, 0)).toBeCloseTo(2.4, 14);
  });

  it('rejects an invalid batch atomically and keeps the empty batch unchanged', () => {
    const before = mergeWorkbenchSpillDeliveries({}, receipts);
    expect(mergeWorkbenchSpillDeliveries(before, [])).toBe(before);
    expect(mergeWorkbenchSpillDeliveries(before, [...receipts, { position: [NaN, 0, 0], sample: water(1, 7) }])).toBe(before);
    expect(mergeWorkbenchSpillDeliveries(before, [{ position: [0, 0, 0], sample: water(1, NaN) }])).toBe(before);
  });
});

it('routes cold wall water into the real bench state once, then respects pause and vessel movement', () => {
  const v = wet(7);
  useAppStore.setState({ vessels: { [v.id]: v }, vesselIds: [v.id], burners: {}, spills: {}, activeKinetics: {},
    pendingReactions: {}, dissolvingSubstances: {}, inFlightPours: [], isSimulationPaused: false, timeScale: 1 });
  const massBefore = readWorkbenchInventory(useAppStore.getState()).total_g;
  useAppStore.getState().tickSimulation(.1);
  expect(Object.keys(useAppStore.getState().spills)).toHaveLength(0);
  const parcel = useAppStore.getState().inFlightPours[0];
  expect(parcel.pointDrop).toBe(true);
  expect(parcel.sample.mass_g).toBeCloseTo(.1, 13);
  expect(readWorkbenchInventory(useAppStore.getState()).total_g).toBeCloseTo(massBefore, 12);
  useAppStore.getState().advancePourTransport(parcel.trajectory.timeOfFlight + .01);
  const state = useAppStore.getState(), spill = Object.values(state.spills)[0], wall = state.vessels[v.id].wallCondensation!;
  expect(spill).toBeDefined();
  expect(spill.mass_g).toBeCloseTo(.1, 13); expect(spill.temperature_c).toBeCloseTo(7, 10);
  expect(Math.hypot(spill.position[0] - v.position[0], spill.position[2] - v.position[2])).toBeGreaterThan(.1);
  expect(spill.position[1]).toBe(LAB_GEOMETRY.tableTop_scene);
  expect(energy(state.spills)).toBeCloseTo(wall.outerDrainedSensibleEnergy_J!, 12);
  expect(readWorkbenchInventory(state).total_g).toBeCloseTo(massBefore, 12);
  const snapshot = structuredClone(state.spills);
  useAppStore.setState({ isSimulationPaused: true, vessels: { [v.id]: { ...state.vessels[v.id], position: [8, -.135, 4] } } });
  useAppStore.getState().tickSimulation(.1);
  expect(useAppStore.getState().spills).toEqual(snapshot);
});
