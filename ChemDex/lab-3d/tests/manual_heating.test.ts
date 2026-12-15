import { beforeEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { bulkMoles, copperComplexFilter } from '../src/science/benchObservation';
import { receivesBenchHeat, hotPlatePosition, onHotPlate, PLATE_TOP_Y, stepHotPlate } from '../src/engine/hotPlateEnergy';
import { diagnoseWorkbenchGuidance } from '../src/components/ContextualLabGuideHUD';
import { createStockSolidGeometry, geometryVolume } from '../src/science/stockSolidGeometry';
import { restingVesselHeight } from '../src/handling/vesselRest';

const get = useAppStore.getState;
const id = 'beaker_1';
const sample = () => get().vessels[id];
const plate = () => get().vessels['study_plate_' + id];
const mol = (formula: string) => bulkMoles(sample(), formula);
async function dose(formula: string, amount: number) {
  await get().mixSubstances(id, formula, amount);
  expect(get().mixError).toBeFalsy();
}
function advance(seconds: number) {
  for (let i = 0; i < seconds * 5; i++) get().tickSimulation(0.2);
}
beforeEach(() => {
  get().resetWorkbench();
  get().setSimulationPaused(false);
  get().focusVessel(id, true);
});

it('seats the base on the ceramic surface and cuts linked power on loss of contact', () => {
  expect(get().setStudyHeat(id, 85)).toBe(true);
  for (const type of ['beaker', 'flask', 'watch_glass', 'crucible', 'evaporating_dish'] as const) {
    const v = { ...sample(), type, capacity_ml: 250 };
    v.position = hotPlatePosition(plate(), v);
    expect(onHotPlate(plate(), v)).toBe(true);
    expect(v.position[1] - restingVesselHeight(type, 250)).toBeCloseTo(PLATE_TOP_Y, 8);
  }
  expect(stepHotPlate({ ...plate(), hotPlate: undefined }, [], 1, 15).plate.temperature_c).toBeLessThan(25);
  get().setVesselState(id, { position: [4, 0, 1] });
  advance(1);
  expect(plate().hotPlate?.isOn).toBe(false);
  expect(plate().hotPlate?.electricalEnergy_J).toBe(0);
});

it('counts residual contact heat for manual transfers even after power is cut', () => {
  expect(get().setStudyHeat(id, 85)).toBe(true);
  expect(receivesBenchHeat(sample(), get())).toBe(false);
  advance(5);
  get().setHotPlate(plate().id, { isOn: false });
  expect(receivesBenchHeat(sample(), get())).toBe(true);
  const warm = sample().temperature_c;
  advance(1);
  expect(sample().temperature_c).toBeGreaterThan(warm);
  expect(get().setStudyHeat(id, null)).toBe(true);
  expect(receivesBenchHeat(sample(), get())).toBe(false);
});

it.each([{ isLocked: true }, { isSealed: true }, { rotationZ: 0.5 }, { type: 'test_tube' as const }])(
  'rejects an unsupported study setup without adding a plate (%o)', patch => {
    get().setVesselState(id, patch);
    expect(get().setStudyHeat(id, 85)).toBe(false);
    expect(plate()).toBeUndefined();
  },
);

it('heats glucose only through contact, pauses and retains heat after moving back to the bench', async () => {
  await dose('C6H12O6 (aq)', 12);
  await dose('Cu(OH)2', 0.08);
  advance(13);
  await dose('NaOH', 2);
  advance(6);
  const initial = sample().temperature_c;
  expect(get().setStudyHeat(id, 85)).toBe(true);
  expect(get().selectedVesselId).toBe(id);
  expect(sample().temperature_c).toBe(initial);
  advance(15);
  expect(sample().temperature_c).toBeGreaterThan(initial);
  expect(sample().temperature_c).toBeLessThan(plate().temperature_c);
  expect(mol('Cu2O')).toBe(0);
  get().setSimulationPaused(true);
  const paused = sample().temperature_c;
  advance(2);
  expect(sample().temperature_c).toBe(paused);
  get().setSimulationPaused(false);
  let peakFilter = 0;
  for (let i = 0; i < 135; i++) {
    advance(1);
    peakFilter = Math.max(peakFilter, copperComplexFilter(sample()));
    if (mol('Cu2O') > 0.000398) break;
  }
  expect(mol('Cu2O')).toBeGreaterThan(0.000398);
  expect(peakFilter).toBeGreaterThan(0.6);
  expect(copperComplexFilter(sample())).toBeLessThan(0.1);
  const hot = sample().temperature_c;
  expect(get().setStudyHeat(id, null)).toBe(true);
  expect(sample().temperature_c).toBe(hot);
  expect(onHotPlate(plate(), sample())).toBe(false);
  expect(plate().hotPlate?.isOn).toBe(false);
  advance(3);
  expect(sample().temperature_c).toBeLessThan(hot);
  expect(plate().temperature_c).toBeGreaterThan(50);
  expect(get().setStudyHeat(id, 85)).toBe(true);
  expect(Object.values(get().vessels).filter(p => p.type === 'hot_plate')).toHaveLength(1);
}, 90000);

it('preserves closed unit volume and a broad resting face on the faceted copper hydrate', () => {
  const geometry = createStockSolidGeometry('HYDRATE_CRYSTAL', 'CuSO4·5H2O');
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  expect(max.y - min.y).toBeLessThan(max.x - min.x);
  expect(geometryVolume(geometry)).toBeCloseTo(1, 6);
  expect(geometry.attributes.position.count).toBeGreaterThan(24);
  geometry.dispose();
});

it('warms crystals progressively and permits rehydration after passive cooling', async () => {
  await dose('CuSO4·5H2O', 1);
  const n = mol('CuSO4·5H2O');
  const guidance = () => diagnoseWorkbenchGuidance(get().vessels, {}, 'vi').find(h => h.vesselId === id);
  expect(guidance()?.plateTarget_c).toBe(136);
  expect(get().setStudyHeat(id, 136)).toBe(true);
  expect(guidance()).toBeUndefined();
  advance(20);
  expect(mol('CuSO4·5H2O')).toBeCloseTo(n, 7);
  for (let i = 0; i < 18; i++) {
    advance(10);
    if (mol('CuSO4·5H2O') < 0.1 * n) break;
  }
  expect(mol('CuSO4·5H2O')).toBeLessThan(0.1 * n);
  expect(get().setStudyHeat(id, null)).toBe(true);
  for (let i = 0; i < 20 && sample().temperature_c > 35; i++) {
    advance(30);
  }
  expect(sample().temperature_c).toBeLessThanOrEqual(35);
  await dose('H2O', 0.3);
  advance(16);
  expect(mol('CuSO4·5H2O')).toBeGreaterThan(0.8 * n);
}, 120000);
