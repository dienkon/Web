import { writeFileSync } from 'node:fs';
import { afterAll, afterEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { clearHistory } from '../src/store/persistence';
import type { SubstanceContent, VesselState } from '../src/types/chemistry';
import { ACID_BASE_TITRATION, acidBaseReportedPh } from '../src/engine/acidBaseTitration';
import { alignSelectedVessel } from '../src/handling/instrumentOperations';
import { useInstrumentStore } from '../src/handling/instrumentState';
import { AGCL_PRACTICE, assessAgClPractice } from '../src/engine/agclPractice';
import { IRON_COPPER_PRACTICE, assessIronCopper } from '../src/engine/ironCopperPractice';
import { scenePointToSI } from '../src/science/sceneUnits';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { partitionLeadIodide } from '../src/engine/leadIodidePhase';
import { landoltInventory } from '../src/science/landoltClock';
import { stepLandoltLedger } from '../src/engine/landoltClockLedger';
import { computeMolarMass } from '../src/engine/ledger';
import { stepHotPlate, hotPlatePosition } from '../src/engine/hotPlateEnergy';

const get = useAppStore.getState;
const original = get();
const observations: Record<string, unknown> = {};
function prepare(id: string) {
  get().resetWorkbench();
  clearHistory();
  useAppStore.setState({ isSimulationPaused: false, timeScale: 1 });
  get().setupExperimentPreset(id);
}
afterEach(() => {
  get().resetWorkbench();
  useAppStore.setState(original, true);
  clearHistory();
});
afterAll(() => {
  const path = process.env.CHEMDEX_CALIBRATION_OUTPUT;
  if (path && Object.keys(observations).length === 6)
    writeFileSync(path, JSON.stringify({ quantitativeCalibration: 'not_validated', observations }, null, 2) + '\n');
});

it('records the acid control, equivalence and overshoot', async () => {
  const { id, vesselId, indicator, indicatorDose_ml } = ACID_BASE_TITRATION;
  prepare(id);
  await get().mixSubstances(vesselId, indicator, indicatorDose_ml);
  expect(alignSelectedVessel('burette').ok).toBe(true);
  const read = (drops: number) => {
    const v = get().vessels[vesselId];
    return { drops, volume_ml: v.volume_ml, temperature_c: v.temperature_c, pH: acidBaseReportedPh(v) };
  };
  const curve = [read(0)];
  for (let i = 1; i <= 401; i++) {
    get().dispenseBuretteDrop(vesselId);
    // Older workbenches apply doses immediately.
    const state = get();
    if ('advanceBuretteFlights' in state && typeof state.advanceBuretteFlights === 'function') {
      state.advanceBuretteFlights(1);
    }
    useInstrumentStore.getState().clearBurettePresentations();
    if (i % 100 === 0 || i >= 399) curve.push(read(i));
  }
  expect(curve[0].pH).toBeCloseTo(1, 1);
  expect(curve.at(-2)!.pH).toBeCloseTo(7, 1);
  expect(curve.at(-1)!.pH).toBeGreaterThan(9);
  observations[id] = curve;
});

it('compares separated and combined solutions', async () => {
  const { id, sourceId, receiverId } = AGCL_PRACTICE;
  async function run(pour: boolean) {
    prepare(id);
    if (pour) await get().pourVessel(sourceId, receiverId);
    for (let i = 0; i < 80; i++) get().tickSimulation(.1);
    const v = get().vessels[receiverId];
    return { pour, temperature_c: v.temperature_c, volume_ml: v.volume_ml,
      solid_g: assessAgClPractice(get().vessels, 'exam').metrics.agclPrecipitate_g };
  }
  const pair = [await run(false), await run(true)];
  expect(pair[0].solid_g).toBe(0);
  expect(pair[1].solid_g).toBeCloseTo(.358, 2);
  observations[id] = pair;
});

it('compares dry and submerged iron', async () => {
  const { id, receiverId, ironStock, ironTarget_g } = IRON_COPPER_PRACTICE;
  const sample = () => get().vessels[receiverId];
  function poseIron(y: number, amount: number = ironTarget_g) {
    get().setVesselState(receiverId, { stockMotion: { tick: 1, grains: [{
      id: 'practice-nail', formula: ironStock, mass_g: amount, scale_m: Math.cbrt(amount / 7.87) * 0.01,
      position_m: scenePointToSI(vesselLocalToWorld(sample(), [0, y, 0])), rotation: [0, 0, 0, 1],
      velocity_m_s: [0, 0, 0], angularVelocity_rad_s: [0, 0, 0], sleeping: true, powder: false,
    }] } });
  }

  async function run(y: number) {
    prepare(id);
    await get().mixSubstances(receiverId, ironStock, ironTarget_g);
    poseIron(y);
    for (let i = 0; i < 64; i++) get().tickSimulation(.125);
    return { y, temperature_c: sample().temperature_c,
      attached_g: assessIronCopper(sample(), 'exam').metrics.ironCopperAttached_g };
  }
  const pair = [await run(.6), await run(-.85)];
  expect(pair[0].attached_g).toBe(0);
  expect(pair[1].attached_g).toBeGreaterThan(0);
  observations[id] = pair;
});

it('compares direct and cooled lead iodide', () => {
  const sample = (temperature_c = 25) => ({ type: 'flask', temperature_c,
    volume_ml: 100, capacity_ml: 250, contents: [{ formula: 'PbI2', phase: 's', mass_g: 0.2, moles: 0.2 / 461.01 },
      { formula: 'H2O', phase: 'l', mass_g: 100, moles: 100 / 18.015 }],
    precipitateAmount_g: 0.2, precipitateSubstance: 'PbI2' } as VesselState);
  const step = (v: VesselState) => ({ ...v, ...partitionLeadIodide(v, 0.1) });

  function run(heat: boolean) {
    let v = sample(heat ? 95 : 20);
    for (let i = 0; i < 600; i++) v = step(v);
    const before_g = v.precipitateAmount_g;
    v = JSON.parse(JSON.stringify(v));
    v.temperature_c = 20;
    for (let i = 0; i < 20; i++) v = step(v);
    expect(v.contents.reduce((n, c) => n + c.mass_g, 0)).toBeCloseTo(100.2, 9);
    return { heat, before_g, after_g: v.precipitateAmount_g, morphology: v.precipitateMorphology };
  }
  const pair = [run(false), run(true)];
  expect(pair[0].morphology).toBe('FINE_POWDER');
  expect(pair[1].morphology).toBe('CRYSTAL_PLATE');
  expect(pair[1].after_g).toBeCloseTo(.05799337300323, 10);
  observations.PbI2 = pair;
});

it('compares the clock threshold with excess reductant', () => {
  const row = (formula: string, moles: number, phase = 'aq'): SubstanceContent => ({ formula, moles, phase, mass_g: moles * computeMolarMass(formula) });
  function sample(sulfite = 0.003, volume_ml = 30, starch = true): VesselState {
    const contents = [row('KIO3', 0.002), row('NaHSO3', sulfite), row('H2O', volume_ml / 18.015, 'l'),
      ...(starch ? [row('Starch', 1e-5)] : [])];
    return { id: 'clock', name: 'Clock', type: 'beaker', position: [0, 0, 0], rotationY: 0, isLocked: false,
      capacity_ml: 250, volume_ml, volume: volume_ml / 250, contents, substances: contents.map(c => c.formula),
      mass_g: contents.reduce((sum, c) => sum + c.mass_g, 0), temperature_c: 25, ph: 7,
      hasGas: false, hasPrecipitate: false, isBoiling: false, liquidColor: '#f8fafc' };
  }
  function run(input: VesselState, dt = 0.05, limit = 180) {
    let v = input, firstColor: number | null = null, time = 0;
    for (; time < limit; time += dt) {
      const step = stepLandoltLedger(v, dt)!;
      v = { ...v, ...step.patch };
      if (firstColor === null && landoltInventory(v.contents, v.volume_ml)!.iodine / (v.volume_ml / 1000) > 2e-5) firstColor = time + dt;
      if (step.terminal) break;
    }
    return { v, time, firstColor };
  }

  const pair = [.009, .003].map(sulfite_mol => ({
    sulfite_mol, firstCrossing_s: run(sample(sulfite_mol)).firstColor,
  }));
  expect(pair[0].firstCrossing_s).toBeNull();
  expect(pair[1].firstCrossing_s).toBeGreaterThan(0);
  observations.iodine_clock = pair;
});

it('compares residual heat with and without contact', () => {
  const shell: VesselState = { id: 'plate', name: 'Plate', type: 'hot_plate', capacity_ml: 0,
    position: [0, -0.135, 0], rotationY: 0, isLocked: false, contents: [], substances: [],
    volume_ml: 0, volume: 0, mass_g: 0, temperature_c: 25, ph: 7,
    hasPrecipitate: false, hasGas: false, isBoiling: false, hotPlate: { isOn: false, setPoint_c: 150 } };
  function sample(patch: Partial<VesselState> = {}): VesselState {
    return { ...shell, id: 'sample', name: 'Water', type: 'beaker', capacity_ml: 100, hotPlate: undefined,
      position: hotPlatePosition(shell, { type: 'beaker', capacity_ml: 100 }), mass_g: 5, volume_ml: 5, volume: 0.05,
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 5, moles: 5 / 18.015 }], substances: ['H2O'], ...patch };
  }
  const pair = [false, true].map(contact => {
    const v = contact ? sample() : sample({ position: [3, 0, 0] });
    const result = stepHotPlate({ ...shell, temperature_c: 150 }, [v], .1);
    expect(result.plate.hotPlate!.electricalEnergy_J).toBe(0);
    return { contact, delivered_J: result.energyByVessel_J.get(v.id) ?? 0,
      plate_c: result.plate.temperature_c };
  });
  expect(pair[0].delivered_J).toBe(0);
  expect(pair[1].delivered_J).toBeGreaterThan(0);
  observations.hot_plate = pair;
});
