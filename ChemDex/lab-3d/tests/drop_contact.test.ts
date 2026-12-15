import { beforeEach, afterEach, expect, it } from 'vitest';
import { LiquidAppearanceField } from '../src/simulation/effects/LiquidAppearanceField';
import { inFlightTint, useInstrumentStore } from '../src/handling/instrumentState';
import { dispensePipette } from '../src/handling/instrumentOperations';
import { useAppStore } from '../src/store/useAppStore';
import { getPrecipitateProfile } from '../src/simulation/core/SimulationConfig';
import { vesselWorldToLocal } from '../src/science/vesselScale';

const water = { color: '#ffffff', turbidity: 0, radius: 1, baseY: -1, fillY: 0 };
const drop = { ...water, contact: [-0.5, 0, 0], contactColor: '#ec4899', contactId: 1 };
const get = useAppStore.getState;
const instruments = useInstrumentStore.getState;
const id = 'beaker_1';
const sample = () => get().vessels[id];

beforeEach(() => {
  get().resetWorkbench();
  get().setSimulationPaused(false);
});
afterEach(() => get().resetWorkbench());

it('keeps the far side and bottom intact during the first surface flash', () => {
  const f = new LiquidAppearanceField();
  f.advance(0, water);
  f.advance(1 / 30, { ...drop, color: '#ec4899' });
  expect(f.sample(0.25, 1, 0.5, 1)).toBeLessThan(0.9);
  expect(f.sample(0.25, 0, 0.5, 1)).toBe(1);
  expect(f.sample(0.95, 1, 0.5, 1)).toBeCloseTo(1, 6);
});

it('restarts a same-colour front at another point, including a field first rendered at impact', () => {
  const f = new LiquidAppearanceField();
  f.advance(0.2, drop);
  expect(f.sample(0.25, 1, 0.5, 1)).toBeLessThan(0.6);
  const second = { ...drop, contact: [0.5, 0, 0], contactId: 2 };
  f.advance(0.2, second);
  expect(f.sample(0.75, 1, 0.5, 1)).toBeLessThan(0.6);
  const rev = f.revision;
  f.advance(0, water);
  expect(f.revision).toBe(rev);
  for (let i = 0; i < 200; i++) f.advance(0.1, water);
  f.advance(0.2, { ...second, contactId: 3 });
  expect(f.sample(0.75, 1, 0.5, 1)).toBeLessThan(0.6);
});

it('publishes once per display update and preserves the same vortex solution when frames are batched', () => {
  const input = {
    ...drop,
    vortex: {
      coreRadius: 0.28,
      amplitude: 0.2,
      offset: 0,
      radius: 1,
      angularSpeed_rad_s: 22,
      phase_rad: 0,
      meanLevel: 0,
    },
    agitation: 0.7,
  };
  function run(hz: number) {
    const f = new LiquidAppearanceField();
    f.advance(0, water);
    for (let i = 0; i < 2 * hz; i++) {
      const before = f.revision;
      f.advance(1 / hz, i < hz ? input : water);
      expect(f.revision - before).toBeLessThanOrEqual(1);
    }
    return f.pixels;
  }
  expect(run(5)).toEqual(run(60));
  expect(run(30)).toEqual(run(120));
});

async function pipetteSample() {
  await get().mixSubstances(id, 'H2O', 20);
  await get().mixSubstances(id, 'Phenolphthalein', 0.1);
  await get().mixSubstances(id, 'HCl', 0.5);
  get().setPipetteSample({
    volume_ml: 0.1,
    mass_g: 0.1,
    temperature_c: 25,
    color: '#f8fafc',
    substances: ['NaOH'],
    contents: [
      { formula: 'NaOH', phase: 'aq', mass_g: 0.0004, moles: 0.00001 },
      { formula: 'H2O', phase: 'l', mass_g: 0.0996, moles: 0.0996 / 18.015 },
    ],
  });
  expect(dispensePipette(0.1, id).ok).toBe(true);
  return instruments().pipettePresentations[0];
}

it('times two pipette flashes at the actual arrivals without double counting the dose', async () => {
  const r = await pipetteSample();
  expect(structuredClone(r)).toEqual(r);
  const volume = sample().volume_ml;
  expect(r.drops.length).toBe(2);
  const arrival = r.position_s + r.drops[0].flight.flightTime;
  useAppStore.getState().advancePipetteFlights(arrival - 0.002);
  instruments().advancePipettePresentation(arrival - 0.002, r.epoch);
  expect(sample().recentPourContact?.impactId).toBeUndefined();
  expect(inFlightTint(id, r.epoch)).toBeDefined();
  useAppStore.getState().advancePipetteFlights(0.004);
  instruments().advancePipettePresentation(0.004, r.epoch);
  const first = sample().recentPourContact!;
  expect(first.color).toBe('#ec4899');
  expect(first.point).toEqual(vesselWorldToLocal(sample(), r.surface));
  expect(inFlightTint(id, r.epoch)).toBeUndefined();
  useAppStore.getState().advancePipetteFlights(0.2);
  instruments().advancePipettePresentation(0.2, r.epoch);
  expect(sample().recentPourContact!.impactId).toBeGreaterThan(first.impactId!);
  expect(sample().volume_ml).toBeCloseTo(volume + .1, 10);
  expect(sample().ph).toBeLessThan(3);
});

it('cancels stale flashes when the receiver is invalidated', async () => {
  const r = await pipetteSample();
  instruments().advancePipettePresentation(2, r.epoch, () => false);
  expect(inFlightTint(id, r.epoch)).toBeUndefined();
  expect(sample().recentPourContact?.impactId).toBeUndefined();
});

it.each(['Be(OH)2', 'H2SiO3', 'CuSiO3', 'CoSiO3', 'C'])('uses a specific dispersed material for %s', (formula) => {
  const p = getPrecipitateProfile(formula);
  expect(p.modelBasis).toBe('uncalibrated_transport');
  expect(p.id).toBe(formula);
  expect(p.color).not.toBe('#f8fafc');
});
