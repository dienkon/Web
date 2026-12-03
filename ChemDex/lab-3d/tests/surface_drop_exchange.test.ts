import { afterEach, expect, it, vi } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import { attachSurfaceDrop } from '../src/engine/surfaceDropTransport';
import { createWallDrainageParcels } from '../src/engine/wallDrainage';
import { exchangeSurfaceDropWater, emptySurfaceWaterExchange } from '../src/engine/surfaceDropExchange';
import { WATER_CP_J_G_K as cp } from '../src/engine/waterProperties';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { useAppStore } from '../src/store/useAppStore';
import { readWorkbenchInventory, workbenchInventoryCSV } from '../src/handling/workbenchInventory';
import { clearHistory, pushHistorySnapshot, loadPersistedLabState } from '../src/store/persistence';
import { storeBridge } from '../src/pour/controller/store-bridge';

const original = useAppStore.getState();
afterEach(() => { useAppStore.setState(original, true); clearHistory(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function fixture(temperature = 40, humidity = .5) {
  const v: VesselState = { id: 'support', name: 'Support', type: 'beaker', capacity_ml: 100, position: [0, 1, 0],
    rotationY: 0, isLocked: true, isSealed: true, mass_g: 0, volume_ml: 0, volume: 0, temperature_c: 25,
    contents: [], substances: [], ph: 7, hasGas: false, hasPrecipitate: false, isBoiling: false,
    environment: { temperature_c: 25, relativeHumidity: humidity, airSpeed_m_s: .1, pressure_atm: 1, oxygenFraction: .2095 } };
  const mass = .001, [air] = createWallDrainageParcels([{ sourceId: 'source', sourceName: 'Source', position: [0, 4, 0],
    outward: [0, 1, 0], velocity: [0, 0, 0], sample: { mass_g: mass, volume_ml: mass, temperature_c: temperature,
      color: '#fff', substances: ['H2O'], contents: [{ formula: 'H2O', phase: 'l', mass_g: mass, moles: mass / 18.015 }] } }], {}, .01);
  air.trajectory = { ...air.trajectory, landingKind: 'rim', detailKind: undefined, targetVesselId: v.id,
    impactPos: vesselLocalToWorld(v, [0, 1, 0]) };
  return { v, cap: attachSurfaceDrop(air, air.sample, v)! };
}
function setup(temperature = 40, humidity = .5) {
  const { v, cap } = fixture(temperature, humidity);
  useAppStore.setState({ vessels: { [v.id]: v }, vesselIds: [v.id], burners: {}, inFlightPours: [cap], spills: {},
    wasteMass_g: 0, wasteContents: [], workbenchEscapedGas_g: {}, surfaceWaterExchange: emptySurfaceWaterExchange(),
    activeKinetics: {}, pendingReactions: {}, dissolvingSubstances: {}, isSimulationPaused: false });
  return { v, cap };
}
it.each([[40, .5, 'drying'], [5, .9, 'condensation']] as const)('meters finite water and enthalpy at %s C / RH %s (%s)', (temperature, rh, mode) => {
  const { v, cap } = fixture(temperature, rh), before = structuredClone(cap);
  const { parcel: next, receipt: r } = exchangeSurfaceDropWater(cap, 1, v);
  expect(mode === 'drying' ? r.released_g : r.collected_g).toBeGreaterThan(0);
  expect(mode === 'drying' ? next.sample.temperature_c < temperature : next.sample.temperature_c > temperature).toBe(true);
  expect(next.sample.mass_g + r.released_g - r.collected_g).toBeCloseTo(cap.sample.mass_g, 15);
  expect(next.sample.mass_g * cp * next.sample.temperature_c + r.releasedEnergy_J - r.receivedEnergy_J)
    .toBeCloseTo(cap.sample.mass_g * cp * temperature, 12);
  expect(next.sample.contents[0].moles * 18.015).toBeCloseTo(next.sample.mass_g, 15);
  expect(next.sample.volume_ml).toBeCloseTo(next.sample.mass_g, 15);
  expect(cap).toEqual(before); expect(v.mass_g).toBe(0);
});
it('has zero room exchange at equal water vapor pressures and no ambient heat source', () => {
  const { v, cap } = fixture(25, 1), r = exchangeSurfaceDropWater(cap, 100, v);
  expect(r.parcel.sample).toEqual(cap.sample); expect(r.receipt).toEqual(emptySurfaceWaterExchange());
});
it.each([NaN, -1, 2])('holds unsupported humidity %s without inventing water or heat', rh => {
  const { v, cap } = fixture(25, rh), r = exchangeSurfaceDropWater(cap, 1, v);
  expect(r.parcel.sample).toEqual(cap.sample); expect(r.receipt).toEqual(emptySurfaceWaterExchange());
  expect(r.parcel.surfaceDrop!.waterExchangeLimit).toBe('unsupported-water-or-room-state');
});
it('keeps freezing and invalid support transitions outside liquid exchange', () => {
  const { v, cap } = fixture(-1, 0), held = exchangeSurfaceDropWater(cap, 1, v);
  expect(held.parcel.sample).toEqual(cap.sample); expect(held.receipt).toEqual(emptySurfaceWaterExchange());
  const warm = fixture();
  expect(exchangeSurfaceDropWater(warm.cap, 1, { ...warm.v, isSealed: false }).parcel).toBe(warm.cap);
  expect(exchangeSurfaceDropWater(warm.cap, 1, { ...warm.v, position: [NaN, 0, 0] }).parcel).toBe(warm.cap);
});
it('stops adiabatic drying at the liquid domain floor instead of consuming imaginary latent heat', () => {
  const { v, cap } = fixture(1, 0);
  let next = cap, emitted = 0, energy = 0;
  for (let i = 0; i < 100; i++) {
    const step = exchangeSurfaceDropWater(next, 1, v);
    next = step.parcel; emitted += step.receipt.released_g; energy += step.receipt.releasedEnergy_J;
  }
  expect(next.sample.mass_g).toBeGreaterThan(.00099);
  expect(next.sample.temperature_c).toBeGreaterThanOrEqual(0);
  expect(next.sample.temperature_c).toBeLessThan(1e-7);
  expect(next.surfaceDrop!.waterExchangeLimit).toBe('freezing-unavailable');
  expect(next.sample.mass_g * cp * next.sample.temperature_c + energy).toBeCloseTo(.001 * cp, 12);
  expect(next.sample.mass_g + emitted).toBeCloseTo(.001, 15);
});
it('meters room exchange atomically with the cap, instrument load and inventory display', () => {
  const { v, cap } = setup(), before = readWorkbenchInventory(useAppStore.getState());
  useAppStore.getState().advancePourTransport(1);
  const state = useAppStore.getState(), r = state.surfaceWaterExchange!, next = state.inFlightPours[0];
  expect(r.released_g).toBeGreaterThan(0); expect(next.sample.mass_g).toBeLessThan(cap.sample.mass_g);
  expect(state.vessels[v.id].outerWallCoatingMass_g).toBe(next.sample.mass_g);
  const inventory = readWorkbenchInventory(state);
  expect(inventory.total_g + inventory.escaped_g - inventory.surfaceWaterCollected_g).toBeCloseTo(before.total_g, 12);
  const saved = structuredClone(r);
  state.setSimulationPaused(true); useAppStore.getState().advancePourTransport(100);
  expect(useAppStore.getState().surfaceWaterExchange).toEqual(saved);
  state.removeVessel(v.id);
  expect(useAppStore.getState().surfaceWaterExchange).toEqual(saved);
});
it('preserves receipts with pour checkpoints and undo/redo, and collects only retained water', async () => {
  vi.useFakeTimers();
  const storage = new Map<string, string>();
  vi.stubGlobal('window', {});
  vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value) });
  const { v } = setup(5, .9);
  const snapshot = () => { const s = useAppStore.getState(); return { inFlightPours: s.inFlightPours,
    spills: s.spills, wasteMass_g: s.wasteMass_g, wasteContents: s.wasteContents, surfaceWaterExchange: s.surfaceWaterExchange }; };
  pushHistorySnapshot('RESET', useAppStore.getState().vessels, {}, '', '', snapshot());
  useAppStore.getState().advancePourTransport(1);
  const advanced = useAppStore.getState(), ledger = structuredClone(advanced.surfaceWaterExchange!);
  await storeBridge.completeLivePour('source', null);
  vi.advanceTimersByTime(1001);
  expect(loadPersistedLabState()!.materials!.surfaceWaterExchange).toEqual(ledger);
  expect(loadPersistedLabState()!.materials!.inFlightPours).toEqual(advanced.inFlightPours);
  advanced.undo(); expect(useAppStore.getState().surfaceWaterExchange).toEqual(emptySurfaceWaterExchange());
  useAppStore.getState().redo(); expect(useAppStore.getState().surfaceWaterExchange).toEqual(ledger);
  useAppStore.setState(s => ({ vessels: { [v.id]: { ...s.vessels[v.id], isSealed: false } } }));
  expect(useAppStore.getState().emptyVessel(v.id)).toBe(true);
  const state = useAppStore.getState(), inventory = readWorkbenchInventory(state);
  expect(state.wasteMass_g - ledger.collected_g + ledger.released_g).toBeCloseTo(.001, 12);
  expect(state.surfaceWaterExchange).toEqual(ledger);
  expect(workbenchInventoryCSV(inventory)).toContain(`"surface_water_from_room",${ledger.collected_g},`);
  expect(inventory.surfaceWaterCollected_g).toBe(ledger.collected_g);
  state.resetWorkbench(); expect(useAppStore.getState().surfaceWaterExchange).toEqual(emptySurfaceWaterExchange());
  vi.advanceTimersByTime(1001);
});
