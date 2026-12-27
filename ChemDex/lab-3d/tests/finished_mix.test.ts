import { afterEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import type { VesselState } from '../src/types/chemistry';

const original = useAppStore.getState();
afterEach(() => useAppStore.setState(original, true));

function emptyBeaker(id = 'b1', capacity_ml = 250): VesselState {
  return {
    id,
    name: `Beaker ${id}`,
    type: 'beaker',
    capacity_ml,
    position: [0, -0.135, 0],
    rotationY: 0,
    isLocked: false,
    contents: [],
    substances: [],
    volume_ml: 0,
    volume: 0,
    mass_g: 0,
    temperature_c: 25,
    ph: 7,
    hasGas: false,
    hasPrecipitate: false,
    isBoiling: false,
  };
}

function resetBench(vessels: Record<string, VesselState>) {
  useAppStore.setState({
    vessels,
    vesselIds: Object.keys(vessels),
    burners: {},
    reactionHistory: [],
    activeKinetics: {},
    pendingReactions: {},
    dissolvingSubstances: {},
    inFlightPours: [],
    spills: {},
    pouringChemical: null,
    lastMixResult: null,
    isSimulationPaused: false,
    timeScale: 1,
  });
}


const state = useAppStore.getState;

async function finish(a: string, b: string) {
  resetBench({ b1: emptyBeaker() });
  await state().mixSubstances('b1', a, 20);
  await state().mixSubstances('b1', b, ['Na', 'Zn', 'Fe'].includes(b) ? 0.05 : 20);
  expect(state().activeKinetics.b1).toBeTruthy();
  for (let i = 0; i < 900 && state().activeKinetics.b1; i++) state().tickSimulation(0.05);
  expect(state().activeKinetics.b1).toBeFalsy();
  return state();
}

describe('a completed contact stays in the journal', () => {
  it.each([
    ['AgNO3', 'KI'], ['BaCl2', 'Na2SO4'], ['CuSO4', 'NaOH'], ['FeCl3', 'NaOH'],
    ['FeSO4', 'NaOH'], ['MgCl2', 'NaOH'], ['NaOH', 'HCl'], ['HCl', 'Na2CO3'],
    ['HCl', 'NaHCO3'], ['H2O', 'Na'], ['HCl', 'Zn'], ['CuSO4', 'Fe'],
    ['CuSO4', 'Zn'], ['CuSO4', 'NH3'], ['FeCl3', 'KSCN'],
  ])('%s + %s does not restart on spectator additions', async (a, b) => {
    const done = await finish(a, b);
    for (const spectator of ['H2O', 'KNO3', 'Phenolphthalein']) {
      await state().mixSubstances('b1', spectator, spectator === 'Phenolphthalein' ? 0.2 : 5);
      expect(state().activeKinetics.b1).toBeFalsy();
      expect(state().lastMixResult).toBeNull();
      expect(state().reactionHistory).toEqual(done.reactionHistory);
    }
  }, 20000);

  it('does not replay a completed reaction when water is decanted from another vessel', async () => {
    const done = await finish('BaCl2', 'Na2SO4');
    useAppStore.setState({ vessels: { ...done.vessels, b2: emptyBeaker('b2') }, vesselIds: ['b1', 'b2'] });
    await state().mixSubstances('b2', 'H2O', 20);
    state().transferLiquidContinuous('b2', 'b1', 5);
    expect(state().vessels.b1.volume_ml).toBeGreaterThan(done.vessels.b1.volume_ml + 4);
    expect(state().activeKinetics.b1).toBeFalsy();
    expect(state().reactionHistory).toEqual(done.reactionHistory);
  });

  it('lets a new reagent react with the precipitate without repeating its formation', async () => {
    const done = await finish('CuSO4', 'NaOH');
    const moles = (formula: string) => state().vessels.b1.contents.reduce((sum, row) =>
      sum + (row.formula === formula ? row.moles : 0), 0);
    const initial = moles('Cu(OH)2');
    await done.mixSubstances('b1', 'HCl', 5);
    expect(state().lastMixResult?.reaction_id).toContain('cuoh2_hcl_dissolve');
    expect(moles('Cu(OH)2')).toBeGreaterThan(0);
    expect(moles('CuCl2')).toBeGreaterThan(0);
    expect(moles('Cu(OH)2') + moles('CuCl2')).toBeCloseTo(initial, 9);
    await state().mixSubstances('b1', 'HCl', 30);
    expect(moles('Cu(OH)2')).toBeCloseTo(0, 9);
    expect(moles('CuCl2')).toBeCloseTo(initial, 9);
  });

  it('allows fresh reactants after dilution and retains the old solid', async () => {
    const done = await finish('BaCl2', 'Na2SO4');
    const solid = () => state().vessels.b1.contents.reduce((n, row) =>
      n + (row.formula === 'BaSO4' ? row.moles : 0), 0);
    const before = solid();
    expect(before).toBeGreaterThan(0);
    await done.mixSubstances('b1', 'H2O', 5);
    expect(solid()).toBeCloseTo(before, 10);
    await state().mixSubstances('b1', 'BaCl2', 5);
    await state().mixSubstances('b1', 'Na2SO4', 5);
    expect(state().activeKinetics.b1?.reactionId).toContain('bacl2_na2so4');
    expect(solid()).toBeGreaterThan(before);
  });
});
