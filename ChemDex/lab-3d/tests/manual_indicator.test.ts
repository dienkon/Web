import { afterEach, beforeEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { ACID_BASE_TITRATION } from '../src/engine/acidBaseTitration';
import { inFlightTint, useInstrumentStore } from '../src/handling/instrumentState';
import { vesselWorldToLocal } from '../src/science/vesselScale';
import { alignSelectedVessel } from '../src/handling/instrumentOperations';
import { bulkMoles } from '../src/science/benchObservation';
import {
  INDIGO,
  IRON_COMPLEX,
  ironEquilibrium,
  projectIronEquilibrium,
  stepTrafficLight,
  trafficState,
} from '../src/science/indicatorExperiments';
import { solutionIndicatorColor } from '../src/science/indicatorAppearance';
const get = useAppStore.getState;
const id = 'beaker_1';
const sample = () => get().vessels[id];
const mol = (formula: string) => bulkMoles(sample(), formula, 'aq');
const wait = (seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 5); i++) get().tickSimulation(0.2);
};
async function add(key: string, amount: number) {
  await get().mixSubstances(id, key, amount);
  expect(get().mixError).toBeFalsy();
}
beforeEach(() => {
  get().resetWorkbench();
  get().setSimulationPaused(false);
});
afterEach(() => get().resetWorkbench());

it('tracks the traffic light on the bench independently of the guide, mixing only the stirred sample', async () => {
  await add('C6H12O6 (aq)', 15);
  await add('NaOH', 2);
  await add(INDIGO, 1);
  wait(1);
  const initial = trafficState(sample())!;
  expect(initial.fraction).toBeGreaterThan(0.9);
  const green = sample().liquidColor;
  wait(9);
  expect(trafficState(sample())!.fraction).toBeCloseTo(9 / 19, 3);
  const red = sample().liquidColor;
  wait(10);
  const yellow = sample().liquidColor;
  expect(new Set([green, red, yellow]).size).toBe(3);
  expect(trafficState(sample())!.fraction).toBe(0);
  const sealed = { ...sample(), isSealed: true };
  expect(stepTrafficLight(sealed, 1, 1)).toBeNull();
  get().setStirringVesselId(id);
  get().setSimulationPaused(true);
  wait(2);
  expect(trafficState(sample())!.fraction).toBe(0);
  get().setSimulationPaused(false);
  wait(2);
  expect(trafficState(sample())!.fraction).toBe(1);
  get().setStirringVesselId(null);
  wait(20);
  expect(sample().liquidColor).toBe(yellow);
  expect(mol(INDIGO)).toBeCloseTo(0.000004, 9);
  expect(mol('C6H12O6 (aq)')).toBeCloseTo(0.003, 8);
});

it('does not cycle for dye alone or dye and glucose without alkali', async () => {
  await add(INDIGO, 1);
  wait(3);
  await add('C6H12O6 (aq)', 15);
  wait(12);
  expect(trafficState(sample())!.fraction).toBe(1);
  expect(mol('C2H5OH')).toBe(0);
});

it('leaves free thiocyanate and Fe(III), dissociates on dilution, responds to another dose', async () => {
  await add('H2O', 20);
  await add('FeCl3', 0.5);
  await add('KSCN', 0.5);
  wait(9);
  const first = mol(IRON_COMPLEX);
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(0.00005);
  const K = () => (mol(IRON_COMPLEX) * sample().volume_ml) / 1000 / (mol('FeCl3') * mol('KSCN'));
  expect(K()).toBeCloseTo(138, 1);
  const diluted = { ...sample(), volume_ml: 40 };
  const mass = (v: typeof diluted) => v.contents.reduce((s, c) => s + c.mass_g, 0);
  const next = { ...diluted, ...projectIronEquilibrium(diluted) };
  expect(mass(next)).toBeCloseTo(mass(diluted), 11);
  expect(ironEquilibrium(next)?.delta).toBe(0);
  await add('H2O', 20);
  wait(9);
  const second = mol(IRON_COMPLEX);
  expect(second).toBeLessThan(first);
  await add('KSCN', 0.5);
  wait(9);
  expect(mol(IRON_COMPLEX)).toBeGreaterThan(second);
  expect(mol(IRON_COMPLEX) + mol('FeCl3')).toBeCloseTo(0.00005, 9);
  expect(mol(IRON_COMPLEX) + mol('KSCN')).toBeCloseTo(0.0001, 9);
  expect(mol('KCl')).toBeCloseTo(mol(IRON_COMPLEX), 9);
  expect(sample().hasPrecipitate).toBe(false);
  expect(K()).toBeCloseTo(138, 1);
});

it.each(['Litmus', 'Phenolphthalein', 'Methyl_Orange', 'Bromothymol_Blue'])(
  'uses bulk pH after mixing %s',
  async (dye) => {
    await add('H2O', 20);
    await add(dye, 0.1);
    const colors = [];
    for (const [chemical, amount] of [
      ['HCl', 0.5],
      ['NaOH', 0.5],
      ['NaOH', 0.05],
    ] as const) {
      await add(chemical, amount);
      wait(8);
      const v = sample();
      expect(v.liquidColor).toBe(solutionIndicatorColor(v.contents, v.ph));
      colors.push(v.liquidColor);
    }
    expect(colors[0]).not.toEqual(colors[2]);
    if (dye === 'Litmus' || dye === 'Bromothymol_Blue') expect(new Set(colors).size).toBe(3);
  },
);

it('distinguishes pink at the burette contact from the acidic bulk and decays the plume', async () => {
  const setup = ACID_BASE_TITRATION;
  get().setupExperimentPreset(setup.id);
  await get().mixSubstances(setup.vesselId, setup.indicator, setup.indicatorDose_ml);
  expect(alignSelectedVessel('burette').ok).toBe(true);
  const flask = () => get().vessels[setup.vesselId];
  const { burette, pourEpoch } = get();
  const [x, y, z] = burette.position;
  useAppStore.setState({ burette: { ...burette, position: [x + 0.04, y, z] } });
  const original = flask();
  get().dispenseBuretteDrop(setup.vesselId);
  useAppStore.getState().advanceBuretteFlights(1);
  const instruments = useInstrumentStore.getState();
  const drop = instruments.burettePresentations[0];
  expect(inFlightTint(setup.vesselId, pourEpoch)).toBe(original.liquidColor);
  instruments.advanceBurettePresentation(drop.flight.flightTime * 0.9, pourEpoch);
  expect(flask().recentPourContact?.impactId).toBeUndefined();
  instruments.advanceBurettePresentation(drop.flight.flightTime * 0.11, pourEpoch);
  expect(inFlightTint(setup.vesselId, pourEpoch)).toBeUndefined();
  expect(flask().recentPourContact?.point).toEqual(vesselWorldToLocal(original, drop.surface));
  expect(Math.abs(flask().recentPourContact!.point[0])).toBeGreaterThan(0.01);
  expect(flask().recentPourContact?.color).toBe('#ec4899');
  expect(flask().ph).toBeLessThan(3);
  expect(flask().liquidColor).not.toBe('#ec4899');
  wait(2);
  expect(flask().recentPourContact?.remaining_s).toBe(0);
});

it('keeps the burette footprint free for either vessel and rejects partial overlap', () => {
  get().setupExperimentPreset(ACID_BASE_TITRATION.id);
  const flask = get().vessels[ACID_BASE_TITRATION.vesselId];
  const [x, , z] = get().burette.position;
  get().updateVesselPosition(id, [x + 1.4, sample().position[1], z]);
  get().openVesselInfo(flask.id);
  expect(alignSelectedVessel('burette').ok).toBe(false);
  expect(get().vessels[flask.id].position).toEqual(flask.position);
});

it.each([2, 4, 10, 60, 120])('ages an instrument contact in simulation time at %d FPS', async (hz) => {
  const setup = ACID_BASE_TITRATION;
  get().setupExperimentPreset(setup.id);
  await get().mixSubstances(setup.vesselId, setup.indicator, setup.indicatorDose_ml);
  expect(alignSelectedVessel('burette').ok).toBe(true);
  get().setTimeScale(1);
  get().dispenseBuretteDrop(setup.vesselId);
  useAppStore.getState().advanceBuretteFlights(1);
  useInstrumentStore.getState().advanceBurettePresentation(0.3, get().pourEpoch);
  const life = () => get().vessels[setup.vesselId].recentPourContact!.remaining_s!;
  const initial = life();
  for (let i = 0; i < hz / 2; i++) get().tickSimulation(1 / hz, true);
  expect(life()).toBeCloseTo(initial - 0.5, 6);
  get().setSimulationPaused(true);
  get().tickSimulation(0.1, true);
  expect(life()).toBeCloseTo(initial - 0.5, 6);
  get().setSimulationPaused(false);
  for (let i = 0; i < hz; i++) get().tickSimulation(1 / hz, true);
  expect(life()).toBe(0);
});
