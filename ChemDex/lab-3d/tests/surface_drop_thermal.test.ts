import { afterEach, expect, it, vi } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import { attachSurfaceDrop } from '../src/engine/surfaceDropTransport';
import { createWallDrainageParcels } from '../src/engine/wallDrainage';
import { wallThermalPaths } from '../src/engine/wallThermalPaths';
import { stepWetWallThermal } from '../src/engine/wetWallThermal';
import { stepVesselThermal, sampleHeatCapacity } from '../src/engine/thermalState';
import { emptySurfaceWaterExchange } from '../src/engine/surfaceDropExchange';
import { stepWallCondensation } from '../src/engine/wallCondensation';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { DEFAULT_LAB_ENVIRONMENT } from '../src/science/labEnvironment';
import { useAppStore } from '../src/store/useAppStore';
import { useLabEnvironment } from '../src/store/useLabEnvironment';
import { SimulationEngine } from '../src/simulation/core/SimulationEngine';
import { loadPersistedLabState } from '../src/store/persistence';

const original = useAppStore.getState(), environment = useLabEnvironment.getState().conditions, cp = 4.184;
afterEach(() => { useAppStore.setState(original, true); useLabEnvironment.setState({ conditions: environment }); SimulationEngine.clearAll(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function fixture(bulk = 60, temperature = 5, mass = .001) {
  const v: VesselState = { id: 'support', name: 'Support', type: 'beaker', capacity_ml: 100, position: [0, .7, 0],
    rotationY: 0, isLocked: true, isSealed: true, mass_g: 0, volume_ml: 0, volume: 0, temperature_c: bulk,
    contents: [], substances: [], ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false,
    outerWallCoatingMass_g: mass, outerWallCoating_ml: mass, environment: DEFAULT_LAB_ENVIRONMENT };
  const [air] = createWallDrainageParcels([{ sourceId: 'source', sourceName: 'Source', position: [0, 4, 0],
    outward: [0, 1, 0], velocity: [0, 0, 0], sample: { mass_g: mass, volume_ml: mass, temperature_c: temperature,
      color: '#fff', substances: ['H2O'], contents: [{ formula: 'H2O', phase: 'l', mass_g: mass, moles: mass / 18.015 }] } }], {}, .01);
  air.trajectory = { ...air.trajectory, landingKind: 'rim', detailKind: undefined, targetVesselId: v.id,
    impactPos: vesselLocalToWorld(v, [0, 1, 0]) };
  return { v, cap: attachSurfaceDrop(air, air.sample, v)! };
}
const bulkEnergy = (v: VesselState) => sampleHeatCapacity(v) * v.temperature_c
  - v.contents.filter(c => c.formula === 'H2O' && c.phase === 's').reduce((s, c) => s + c.mass_g * 334, 0);
const capsEnergy = (caps: ReturnType<typeof fixture>['cap'][]) => caps.reduce((s, p) => s + p.sample.mass_g * cp * p.sample.temperature_c, 0);

it('shares one bounded dry conductance among condensate and independently owned caps', () => {
  const { v, cap } = fixture(), wet = { ...v, wallCondensation: { ...stepWallCondensation(v, 0, 0).wall,
    inner_g: .1, outer_g: .1, innerWall_c: 10, outerWall_c: 15 } };
  const paths = wallThermalPaths(wet, 25, [cap, { ...cap, id: 'second' }]);
  expect(paths.patches).toHaveLength(2); expect(paths.surfacePatches).toHaveLength(2);
  const all = [...paths.patches, ...paths.surfacePatches];
  expect(paths.dry_W_K + all.reduce((s, p) => s + p.replacedDry_W_K, 0)).toBeCloseTo(paths.baseline_W_K, 14);
  for (const p of all) expect(p.sample_W_K * p.air_W_K / (p.sample_W_K + p.air_W_K)).toBeCloseTo(p.replacedDry_W_K, 14);
  const huge = fixture(60, 5, 1e6), bounded = wallThermalPaths(huge.v, 25, [huge.cap]);
  expect(bounded.dry_W_K).toBeGreaterThanOrEqual(0);
  expect(bounded.surfacePatches[0].replacedDry_W_K).toBeLessThanOrEqual(bounded.baseline_W_K);
});
it('transfers finite support/air heat to a cap without changing its water owner or advancing motion', () => {
  const { v, cap } = fixture(), before = structuredClone({ v, cap }), result = stepWetWallThermal(v, 1, 0, true, [cap]);
  expect(result.surfaceCaps[0].sample.temperature_c).toBeGreaterThan(5);
  expect(result.surfaceCaps[0].sample.mass_g).toBe(.001);
  expect(result.surfaceCaps[0].elapsed_s).toBe(cap.elapsed_s);
  expect(result.vessel.temperature_c).toBeLessThan(v.temperature_c);
  const r = result.surfaceExchange;
  expect(capsEnergy([...result.surfaceCaps]) - capsEnergy([cap])).toBeCloseTo(r.heatFromSupport_J! + r.heatFromAir_J!, 12);
  expect(bulkEnergy(result.vessel) - bulkEnergy(v)).toBeCloseTo(-r.heatFromSupport_J!, 10);
  expect({ v, cap }).toEqual(before);
});
it('credits only the already integrated wet share of dry cooling', () => {
  const { v, cap } = fixture(), main = stepVesselThermal(v, 1, 0, 25, [cap]);
  const current = { ...v, ...main }, result = stepWetWallThermal(current, 1, main.wallThermalDryCredit_J, main.wallThermalEligible, [cap]);
  expect(main.wallThermalEligible).toBe(true);
  const actualExternal = bulkEnergy(current) - bulkEnergy(v) + result.surfaceExchange.dryHeatReplaced_J! + result.surfaceExchange.heatFromAir_J!;
  expect(bulkEnergy(result.vessel) + capsEnergy([...result.surfaceCaps]) - bulkEnergy(v) - capsEnergy([cap])).toBeCloseTo(actualExternal, 10);
});
it('does not double heat loss through a cap at the nominal steady wall temperature', () => {
  const { v, cap } = fixture(60, 25 + .9 * 35), main = stepVesselThermal(v, 1, .18 * 35, 25, [cap]);
  const result = stepWetWallThermal({ ...v, ...main }, 1, main.wallThermalDryCredit_J, true, [cap]);
  expect(result.vessel.temperature_c).toBeCloseTo(60, 12);
  expect(result.surfaceCaps[0].sample.temperature_c).toBeCloseTo(cap.sample.temperature_c, 12);
  expect(result.surfaceExchange.heatFromSupport_J).toBeCloseTo(main.wallThermalDryCredit_J!, 12);
  expect(result.surfaceExchange.heatFromAir_J).toBeCloseTo(-main.wallThermalDryCredit_J!, 12);
});
it('keeps multiple cap nodes within thermal bounds and conserves heat for large steps', () => {
  const { v, cap } = fixture(60, 5, .01), second = { ...fixture(60, 80, .02).cap, id: 'second' };
  const result = stepWetWallThermal(v, 1e5, 0, true, [cap, second]);
  for (const t of [result.vessel.temperature_c, ...result.surfaceCaps.map(p => p.sample.temperature_c)]) {
    expect(t).toBeGreaterThanOrEqual(5); expect(t).toBeLessThanOrEqual(80);
  }
  expect(bulkEnergy(result.vessel) + capsEnergy([...result.surfaceCaps]) - bulkEnergy(v) - capsEnergy([cap, second]))
    .toBeCloseTo(result.surfaceExchange.heatFromAir_J!, 8);
});
it('converges toward an independent two-node heat ODE under timestep refinement', () => {
  const { v, cap } = fixture(60, 5, .01), path = wallThermalPaths(v, 25, [cap]).surfacePatches[0];
  const derivative = (t: number[]) => {
    const fromSupport = path.sample_W_K * (t[0] - t[1]);
    return [-fromSupport / sampleHeatCapacity(v), (fromSupport + path.air_W_K * (25 - t[1])) / (.01 * cp)];
  };
  let reference = [60, 5]; const h = 10 / 10000;
  for (let i = 0; i < 10000; i++) {
    const a = derivative(reference), b = derivative(reference.map((x, j) => x + h * a[j] / 2));
    const c = derivative(reference.map((x, j) => x + h * b[j] / 2)), d = derivative(reference.map((x, j) => x + h * c[j]));
    reference = reference.map((x, j) => x + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j]));
  }
  const run = (n: number) => {
    let body = v, drops = [cap], fromAir = 0;
    for (let i = 0; i < n; i++) {
      const step = stepWetWallThermal(body, 10 / n, 0, true, drops);
      body = step.vessel; drops = [...step.surfaceCaps]; fromAir += step.surfaceExchange.heatFromAir_J!;
    }
    expect(bulkEnergy(body) + capsEnergy(drops) - bulkEnergy(v) - capsEnergy([cap])).toBeCloseTo(fromAir, 8);
    return Math.abs(body.temperature_c - reference[0]);
  };
  expect(run(64)).toBeLessThan(run(8)); expect(run(8)).toBeLessThan(run(1)); expect(run(512)).toBeLessThan(1e-6);
});
it('uses hot cap heat for finite melting in the supporting sample', () => {
  const { v, cap } = fixture(0, 80, .01), frozen = { ...v, mass_g: 1, iceVolume_ml: 1 / .917, isSealed: false,
    contents: [{ formula: 'H2O', phase: 's' as const, mass_g: 1, moles: 1 / 18.015 }] };
  // Outer glass remains attached; opening a lid would release a top-plane cap.
  cap.surfaceDrop!.kind = 'outer'; cap.surfaceDrop!.y = .4;
  const result = stepWetWallThermal(frozen, 100, 0, true, [cap]);
  expect(result.vessel.temperature_c).toBe(0);
  expect(result.vessel.contents.find(c => c.phase === 's')!.mass_g).toBeLessThan(1);
  expect(bulkEnergy(result.vessel) + capsEnergy([...result.surfaceCaps]) - bulkEnergy(frozen) - capsEnergy([cap]))
    .toBeCloseTo(result.surfaceExchange.heatFromAir_J!, 8);
});

it('balances shared support heat across wall condensate and separately owned caps', () => {
  const { v, cap } = fixture(), wet = { ...v, wallCondensation: { ...stepWallCondensation(v, 0, 0).wall,
    inner_g: .01, outer_g: .02, innerWall_c: 10, outerWall_c: 70 } };
  const result = stepWetWallThermal(wet, 5, 0, true, [cap]), wall = result.vessel.wallCondensation!;
  const wallEnergy = (v: VesselState) => { const w = v.wallCondensation!; return cp * (w.inner_g * w.innerWall_c + w.outer_g * w.outerWall_c); };
  expect(bulkEnergy(result.vessel) + wallEnergy(result.vessel) + capsEnergy([...result.surfaceCaps])
    - bulkEnergy(wet) - wallEnergy(wet) - capsEnergy([cap])).toBeCloseTo(wall.filmHeatFromAir_J! + result.surfaceExchange.heatFromAir_J!, 9);
  expect(wallEnergy(result.vessel) - wallEnergy(wet)).toBeCloseTo(wall.filmSensibleEnergyChange_J!, 12);
  expect(wall.filmHeatFromSample_J! + result.surfaceExchange.heatFromSupport_J!).toBeCloseTo(bulkEnergy(wet) - bulkEnergy(result.vessel), 9);
});

it('continues exterior cap heating while an unsupported sealed inner film is held', () => {
  const { v, cap } = fixture(200, 90), wet = { ...v, wallCondensation: { ...stepWallCondensation(v, 0, 0).wall,
    inner_g: .1, innerWall_c: 110 } };
  const result = stepWetWallThermal(wet, .1, 0, true, [cap]);
  expect(result.vessel.wallCondensation!.thermalStatus).toBe('partial-sealed-boiling');
  expect(result.vessel.wallCondensation!.inner_g).toBe(.1); expect(result.vessel.wallCondensation!.innerWall_c).toBe(110);
  expect(result.surfaceCaps[0].sample.temperature_c).toBeGreaterThan(90);
  expect(result.surfaceExchange.heatFromSupport_J).toBeGreaterThan(0);
});
it('meters thermal boiling and removes a dry cap and its instrument load exactly once', () => {
  const { v, cap } = fixture(200, 90), result = stepWetWallThermal(v, 1000, 0, true, [cap]), r = result.surfaceExchange;
  expect(result.surfaceCaps).toHaveLength(0); expect(r.released_g).toBeCloseTo(.001, 15);
  expect(result.vessel.outerWallCoatingMass_g).toBe(0); expect(result.vessel.outerWallCoating_ml).toBe(0);
  expect(bulkEnergy(result.vessel) - bulkEnergy(v) - capsEnergy([cap]) + r.releasedEnergy_J).toBeCloseTo(r.heatFromAir_J!, 8);
  const again = stepWetWallThermal(result.vessel, 1, 0, true, result.surfaceCaps);
  expect(again.surfaceExchange.released_g).toBe(0);
});
it('holds unsupported support/phase states and deferred thermal transitions without transferring heat', () => {
  const { v, cap } = fixture();
  for (const invalid of [{ ...v, temperature_c: -1 }, { ...v, position: [NaN, 0, 0] as [number, number, number] },
    { ...v, isShattered: true }, { ...v, isSealed: false }]) {
    const result = stepWetWallThermal(invalid, 1, 0, true, [cap]);
    expect(result.surfaceCaps[0].sample).toEqual(cap.sample); expect(result.surfaceExchange).toEqual(emptySurfaceWaterExchange());
  }
  const deferred = stepWetWallThermal(v, 1, 0, false, [cap]);
  expect(deferred.surfaceCaps[0].surfaceDrop!.thermalStatus).toBe('deferred-state-transition');
  expect(deferred.surfaceCaps[0].sample).toEqual(cap.sample);
});
it('advances cap heat on the thermal clock even on an otherwise idle bench, and respects pause/time scale', () => {
  useLabEnvironment.setState({ conditions: { ...environment, temperature_c: 25, relativeHumidity: 1 } });
  const { v, cap } = fixture(25, 5), room = useLabEnvironment.getState().conditions;
  const setup = (timeScale: number, paused = false) => useAppStore.setState({ vessels: { [v.id]: { ...v, environment: room } },
    vesselIds: [v.id], burners: {}, inFlightPours: [cap], spills: {}, activeKinetics: {}, pendingReactions: {},
    dissolvingSubstances: {}, surfaceWaterExchange: emptySurfaceWaterExchange(), isSimulationPaused: paused, timeScale });
  setup(1, true); useAppStore.getState().tickSimulation(.05);
  expect(useAppStore.getState().inFlightPours[0]).toBe(cap);
  setup(1); useAppStore.getState().tickSimulation(.05);
  const normal = useAppStore.getState(), ledger = normal.surfaceWaterExchange!;
  expect(normal.inFlightPours[0].sample.temperature_c).toBeGreaterThan(5);
  expect(normal.inFlightPours[0].elapsed_s).toBe(cap.elapsed_s); expect(ledger.heatFromSupport_J).toBeGreaterThan(0);
  expect(normal.vessels[v.id].temperature_c).toBeLessThan(25);
  const bodyT = normal.vessels[v.id].temperature_c;
  normal.advancePourTransport(.05);
  expect(useAppStore.getState().surfaceWaterExchange!.heatFromSupport_J).toBe(ledger.heatFromSupport_J);
  expect(useAppStore.getState().vessels[v.id].temperature_c).toBe(bodyT);
  setup(2); useAppStore.getState().tickSimulation(.025);
  expect(useAppStore.getState().inFlightPours[0].sample.temperature_c).toBe(normal.inFlightPours[0].sample.temperature_c);
});

it('commits and checkpoints complete cap dryout with its water/energy receipt and zero instrument load', () => {
  vi.useFakeTimers();
  const data = new Map<string, string>();
  vi.stubGlobal('window', {}); vi.stubGlobal('localStorage', { getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value) });
  const { v, cap } = fixture(200, 90);
  useAppStore.setState({ vessels: { [v.id]: { ...v, effectHeatInput_W: .18 * (200 - 25) } }, vesselIds: [v.id],
    burners: {}, inFlightPours: [cap], spills: {}, activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {},
    surfaceWaterExchange: emptySurfaceWaterExchange(), isSimulationPaused: false, timeScale: 1 });
  useAppStore.getState().tickSimulation(1000);
  const state = useAppStore.getState();
  expect(state.inFlightPours).toHaveLength(0); expect(state.surfaceWaterExchange!.released_g).toBeCloseTo(.001, 15);
  expect(state.surfaceWaterExchange!.releasedEnergy_J).toBeGreaterThan(2);
  expect(state.vessels[v.id].outerWallCoatingMass_g).toBe(0);
  vi.advanceTimersByTime(1001);
  const saved = loadPersistedLabState()!;
  expect(saved.materials!.inFlightPours).toHaveLength(0); expect(saved.materials!.surfaceWaterExchange).toEqual(state.surfaceWaterExchange);
  expect(saved.vessels[v.id].outerWallCoatingMass_g).toBe(0);
});
