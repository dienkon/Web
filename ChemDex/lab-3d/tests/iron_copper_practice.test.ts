import { afterEach, beforeEach, expect, it } from 'vitest';
import { IRON_COPPER_PRACTICE, assessIronCopper } from '../src/engine/ironCopperPractice';
import { computeMolarMass } from '../src/engine/ledger';
import { stockGrainContacts } from '../src/physical/stockLiquidContact';
import { scenePointToSI } from '../src/science/sceneUnits';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { useAppStore } from '../src/store/useAppStore';
import { clearHistory } from '../src/store/persistence';

const { id, receiverId, ironStock, ironTarget_g } = IRON_COPPER_PRACTICE;
const get = useAppStore.getState;
const initial = get();
const sample = () => get().vessels[receiverId];
const assess = () => assessIronCopper(sample(), 'exam');
const steps = () => assess().steps.map(step => step.isValid);
const advance = (seconds: number) => { for (let i = 0; i < seconds * 8; i++) get().tickSimulation(1 / 8); };

function poseIron(y: number, amount: number = ironTarget_g) {
  get().setVesselState(receiverId, { stockMotion: { tick: 1, grains: [{
    id: 'practice-nail', formula: ironStock, mass_g: amount, scale_m: Math.cbrt(amount / 7.87) * 0.01,
    position_m: scenePointToSI(vesselLocalToWorld(sample(), [0, y, 0])), rotation: [0, 0, 0, 1],
    velocity_m_s: [0, 0, 0], angularVelocity_rad_s: [0, 0, 0], sleeping: true, powder: false,
  }] } });
}

beforeEach(() => {
  get().resetWorkbench(); clearHistory();
  useAppStore.setState({ isSimulationPaused: false, timeScale: 1 });
  get().setupExperimentPreset(id);
});

afterEach(() => {
  get().resetWorkbench(); useAppStore.setState(initial, true); clearHistory();
});

it('meters the stock but waits for its wet physical carrier before generating attached copper', async () => {
  expect(sample().volume_ml).toBe(30);
  expect(sample().contents.find(row => row.formula === 'CuSO4')?.moles).toBeCloseTo(0.003, 12);
  expect(steps()).toEqual([true, false, false]);
  await get().mixSubstances(receiverId, ironStock, ironTarget_g);
  expect(get().activeKinetics[receiverId]?.program?.id).toBe('fe_cuso4');
  expect(steps()).toEqual([true, true, false]);
  advance(2);
  expect(assess().metrics.ironCopperAttached_g).toBe(0);
  poseIron(0.6);
  advance(2);
  expect(assess().metrics.ironCopperAttached_g).toBe(0);
  poseIron(-0.85);
  expect(stockGrainContacts(sample(), 'Fe')).toEqual(stockGrainContacts(sample(), ironStock));
  advance(8);
  const partial_g = assess().metrics.ironCopperAttached_g;
  expect(partial_g).toBeGreaterThan(0);
  expect(steps()).toEqual([true, true, false]);
  const remainingIron_g = sample().stockMotion!.grains[0].mass_g;
  poseIron(0.6, remainingIron_g);
  advance(1);
  expect(assess().metrics.ironCopperAttached_g).toBe(partial_g);
  // Saved workbenches retain material and grain IDs, while the live clock is rebuilt on entry.
  const previousExtent = get().activeKinetics[receiverId].progress;
  const saved = JSON.parse(JSON.stringify(sample()));
  useAppStore.setState({ vessels: { [receiverId]: saved }, activeKinetics: {}, activeExperimentId: null });
  get().setActiveExperimentId(id);
  expect(get().activeKinetics[receiverId]?.progress).toBeCloseTo(previousExtent, 7);
  expect(get().activeKinetics[receiverId]?.program?.id).toBe('fe_cuso4');
  expect(assess().metrics.ironCopperAttached_g).toBe(partial_g);
  poseIron(-0.85, remainingIron_g);
  advance(16);
  const result = assess().metrics;
  expect(steps(), JSON.stringify({ result, progress: get().activeKinetics[receiverId]?.progress,
    contacts: stockGrainContacts(sample(), 'Fe'), contents: sample().contents })).toEqual([true, true, true]);
  expect(result.ironCopperAttached_g).toBeCloseTo(0.003 * computeMolarMass('Cu'), 5);
  expect(result.ironCopperReleased_g).toBe(0);
  expect(result.ironCopperRemainingCu_mmol).toBe(0);
  expect(sample().contents.find(row => row.formula === 'Cu')?.depositCarrierId).toBe('practice-nail');
}, 15000);

it('rejects extraneous copper and resets evidence when a new sample replaces the lesson', async () => {
  await get().mixSubstances(receiverId, 'Cu', 0.2);
  expect(steps()).toEqual([false, false, false]);
  await get().mixSubstances(receiverId, ironStock, ironTarget_g);
  expect(assess().metrics.ironCopperDose_g).toBe(0);
  get().setupExperimentPreset(id, 'observation');
  expect(steps()).toEqual([false, false, false]);
  get().setupExperimentPreset(id);
  expect(steps()).toEqual([true, false, false]);
});
