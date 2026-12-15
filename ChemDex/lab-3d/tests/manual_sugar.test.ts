import { beforeEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { bulkMoles } from '../src/science/benchObservation';
import { supernatantColor } from '../src/science/supernatantAppearance';

const get = useAppStore.getState;
const id = 'beaker_1';
const sample = () => get().vessels[id];
const mol = (formula: string) => bulkMoles(sample(), formula);
const dose = async (key: string, amount: number) => {
  await get().mixSubstances(id, key, amount);
  expect(get().mixError).toBeFalsy();
};
function advance(seconds: number) {
  for (let i = 0; i < Math.round(seconds * 5); i++) get().tickSimulation(0.2);
}
beforeEach(() => {
  get().resetWorkbench();
  get().setSimulationPaused(false);
});

it('leaves the fluoride comparison clear after AgNO3 and NaF contact', async () => {
  await dose('AgNO3', 10);
  await dose('NaF', 2);
  advance(8);
  expect(sample().hasPrecipitate).toBe(false);
  expect(mol('AgNO3')).toBeCloseTo(0.001, 8);
  expect(mol('NaF')).toBeCloseTo(0.001, 8);
}, 30000);

it.each([true, false])('binds cold Cu(II), then reduces only after warming with base (base first = %s)', async (baseFirst) => {
  await dose('C6H12O6 (aq)', 12);
  advance(10);
  const sugar = mol('C6H12O6 (aq)');
  expect(sugar).toBeCloseTo(0.0024, 9);
  expect(mol('C2H5OH')).toBe(0);
  if (baseFirst) await dose('NaOH', 2);
  await dose('Cu(OH)2', 0.08);
  // The shrinking-sphere law leaves a small unreacted core after 10 s.
  advance(10);
  const intermediate = mol('(C6H11O6)2Cu');
  expect(intermediate).toBeGreaterThan(0);
  expect(intermediate).toBeLessThan(0.00082);
  advance(2);
  const copper = mol('(C6H11O6)2Cu');
  expect(copper).toBeCloseTo(0.00082, 6);
  expect(mol('Cu2O')).toBe(0);
  if (!baseFirst) {
    get().setVesselState(id, { temperature_c: 82 });
    advance(4);
    expect(mol('Cu2O')).toBe(0);
    get().setVesselState(id, { temperature_c: 25 });
    await dose('NaOH', 2);
  }
  advance(6);
  const color = () => supernatantColor(sample().contents, sample().volume_ml);
  const cold = color();
  expect(cold).not.toBeNull();
  expect(mol('Cu2O')).toBe(0);
  get().setVesselState(id, { temperature_c: 85 });
  advance(4);
  const partial = mol('Cu2O');
  expect(partial).toBeGreaterThan(0);
  expect(partial).toBeLessThan(copper / 2);
  expect(color()).not.toEqual(cold);
  get().setVesselState(id, { temperature_c: 25 });
  advance(3);
  expect(mol('Cu2O')).toBeCloseTo(partial, 9);
  get().setVesselState(id, { temperature_c: 85 });
  advance(15);
  expect(sample().precipitateSubstance).toBe('Cu2O');
  expect(mol('Cu2O') * 2).toBeCloseTo(copper, 8);
  expect(mol('C6H11O7Na') + mol('C6H12O6') + mol('C6H12O6 (aq)')).toBeCloseTo(sugar, 8);
  expect(mol('NaOH') + mol('C6H11O7Na')).toBeCloseTo(0.002, 8);
  expect(mol('Cu')).toBe(0);
}, 60000);

