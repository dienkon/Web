import { detectLiveChainedReactions } from '../src/engine/chainedReactions';
import { dispensePipette } from '../src/handling/instrumentOperations';
import { stockLiquidAliquot } from '../src/engine/stockAddition';
import { findChemical } from '../src/data/chemicals';
import { useInstrumentStore } from '../src/handling/instrumentState';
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
    moveMode: false,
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

const instruments = useInstrumentStore.getState();
afterEach(() => useInstrumentStore.setState(instruments, true));

function advance(ticks: number) {
  for (let i = 0; i < ticks && state().activeKinetics.b1; i++) state().tickSimulation(0.05);
}

function mmol(formula: string) {
  return state().vessels.b1.contents.reduce((sum, c) => sum + (c.formula === formula ? c.moles * 1000 : 0), 0);
}

describe('amphoteric aluminum hydroxide under incremental addition', () => {
  it.each([
    ['AlCl3', 2, 6], ['AlCl3', 2, 40], ['Al2(SO4)3', 5, 40],
  ] as const)('tracks the two limbs of the gel curve with %s, %s mL, %s ticks', async (salt, volume, ticks) => {
    resetBench({ b1: emptyBeaker() });
    await state().mixSubstances('b1', salt, volume);
    let previous = 0;
    for (let i = 1; i <= 17; i++) {
      await state().mixSubstances('b1', 'NaOH', 0.25);
      advance(2);
      const step = detectLiveChainedReactions(state().vessels.b1, state().activeKinetics.b1)
        .find(s => s.id === 'chain_aloh3_amphoteric');
      if (i === 6) expect(step?.equation).toContain('Al³⁺');
      if (i === 14) expect(step?.equation).toContain('[Al(OH)₄]⁻');
      expect(state().lastMixResult?.equation).not.toContain('|');
      if (i === 6) expect(state().reactionHistory[0].deltaH_kJ).toBeLessThan(0);
      if (i === 14) expect(state().reactionHistory[0].deltaH_kJ).toBeGreaterThan(0);
      advance(ticks - 2);
      const solid = mmol('Al(OH)3');
      if (i <= 12) expect(solid).toBeGreaterThan(previous);
      else expect(solid).toBeLessThan(previous);
      if (i === 12) expect(solid).toBeGreaterThan(0.97);
      if (i === 14) expect(Math.abs(solid - 0.5)).toBeLessThan(ticks === 6 ? 0.08 : 0.02);
      expect(solid + mmol('Na[Al(OH)4]') + mmol('AlCl3') + 2 * mmol('Al2(SO4)3')).toBeCloseTo(1, 8);
      expect(mmol('NaOH') + 3 * solid + 4 * mmol('Na[Al(OH)4]')).toBeCloseTo(i / 4, 8);
      previous = solid;
    }
    advance(60);
    expect(mmol('Al(OH)3')).toBeCloseTo(0, 8);
    expect(state().vessels.b1.hasPrecipitate).toBe(false);
    await state().mixSubstances('b1', 'NaOH', 0.05);
    expect(state().activeKinetics.b1).toBeFalsy();
  }, 30000);

  it('dissolves only a small fraction per 0.05 mL pipette drop and preserves gel between drops', async () => {
    resetBench({ b1: emptyBeaker() });
    await state().mixSubstances('b1', 'AlCl3', 2);
    await state().mixSubstances('b1', 'NaOH', 3);
    advance(60);
    state().setPipetteSample(stockLiquidAliquot(findChemical('NaOH'), 'NaOH', 0.2, 25));
    for (let i = 0; i < 4; i++) {
      const before = mmol('Al(OH)3');
      const delivery = dispensePipette(0.05, 'b1');
      expect(delivery.ok, JSON.stringify(delivery)).toBe(true);
      state().advancePipetteFlights(10);
      expect(mmol('Al(OH)3')).toBeCloseTo(before, 8);
      advance(1);
      const during = mmol('Al(OH)3');
      advance(30);
      expect(during).toBeLessThan(before);
      expect(during).toBeGreaterThan(mmol('Al(OH)3'));
      expect(before - mmol('Al(OH)3')).toBeCloseTo(0.05, 2);
    }
  });
});
