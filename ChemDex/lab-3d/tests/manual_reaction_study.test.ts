import { stepHydrateTransitions } from '../src/science/phaseTransitions';
import { beforeEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { bulkMoles, chlorideHaze, copperBathMask, silverFringe } from '../src/science/benchObservation';
import { silverAmmoniaExtent } from '../src/science/silverAmmonia';
import { createPowderContactGeometry } from '../src/components/three/powderContactGeometry';

const get = useAppStore.getState;
const id = 'beaker_1';
const sample = () => get().vessels[id];
const mol = (formula: string, phase?: string) => bulkMoles(sample(), formula, phase);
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

it('keeps AgCl visible while NH3 dissolves it, reaches a stable partial equilibrium and accepts a second pour', async () => {
  await dose('AgNO3', 10);
  await dose('KCl', 1);
  advance(13);
  const solid = mol('AgCl', 's');
  expect(solid).toBeCloseTo(0.001, 6);
  await dose('NH3 (aq)', 2.5);
  const start = chlorideHaze(sample());
  expect(get().activeKinetics[id]?.reactionId).toBe('agcl_nh3');
  expect(mol('AgCl', 's')).toBeCloseTo(solid, 9);
  advance(1);
  expect(mol('AgCl', 's')).toBeLessThan(solid);
  expect(mol('AgCl', 's')).toBeGreaterThan(0.00076);
  expect(chlorideHaze(sample())).toBeLessThan(start);
  advance(14);
  expect(mol('AgCl', 's')).toBeCloseTo(0.000752, 5);
  expect(mol('NH3 (aq)')).toBeGreaterThan(0.004);
  expect(silverAmmoniaExtent(sample().contents)).toBe(0);
  expect(get().activeKinetics[id]).toBeUndefined();
  const partial = mol('AgCl', 's');
  await dose('NH3 (aq)', 12);
  advance(1);
  expect(mol('AgCl', 's')).toBeGreaterThan(0);
  expect(mol('AgCl', 's')).toBeLessThan(partial);
  advance(12);
  expect(sample().hasPrecipitate).toBe(false);
  expect(chlorideHaze(sample())).toBeCloseTo(0, 8);
  const complex = mol('[Ag(NH3)2]Cl');
  expect(complex + mol('AgCl')).toBeCloseTo(0.001, 8);
  expect(2 * complex + mol('NH3 (aq)')).toBeCloseTo(0.029, 8);
}, 60000);

it('retains the free chloride and existing complex during successive doses', () => {
  const input = [
    { formula: 'AgCl', phase: 's', moles: 0.001, mass_g: 0.14332 },
    { formula: 'NH3', phase: 'aq', moles: 0.005, mass_g: 0.085 },
  ] as const;
  const x = silverAmmoniaExtent(input)!;
  expect(x / (0.005 - 2 * x)).toBeCloseTo(Math.sqrt(10 ** -9.75 * 1.7e7), 7);
  expect(
    silverAmmoniaExtent([...input, { formula: 'NaCl', phase: 'aq', moles: 0.002, mass_g: 0.1169 }])!,
  ).toBeLessThan(x);
  expect(silverAmmoniaExtent([...input, { formula: 'HCl', phase: 'aq', moles: 0.002, mass_g: 0.073 }])).toBeNull();
  expect(silverAmmoniaExtent([{ ...input[0], location: 'filter' }, input[1]])).toBe(0);
});

it.each([
  ['KBr', 'AgBr'],
  ['KI', 'AgI'],
])(
  'keeps comparison sample %s distinct from AgCl',
  async (salt, product) => {
    await dose('AgNO3', 10);
    await dose(salt, 2);
    advance(13);
    await dose('NH3 (aq)', 12);
    advance(12);
    expect(mol(product, 's')).toBeGreaterThan(0.0009);
    expect(mol('[Ag(NH3)2]Cl')).toBe(0);
  },
  60000,
);

it('links the immersed copper mask to unspent CuSO4, and silver brightness to attached mass', async () => {
  await dose('CuSO4', 10);
  const before = copperBathMask(sample());
  await dose('Fe (nail)', 0.5);
  advance(1);
  expect(copperBathMask(sample())).toBeLessThan(before);
  expect(copperBathMask(sample())).toBeGreaterThan(0);
  advance(14);
  expect(mol('Cu', 's')).toBeGreaterThan(0);
  expect(mol('Cu', 's')).toBeLessThan(0.005);
  advance(45);
  expect(mol('Cu', 's')).toBeCloseTo(0.005, 6);
  expect(copperBathMask(sample())).toBeCloseTo(0, 5);
  expect(silverFringe(0.002, 0.3)).toBeLessThan(silverFringe(0.1, 0.3));
  expect(silverFringe(0, 0.3)).toBe(0);
}, 60000);

it('recovers a limited fraction of blue hydrate from a small water addition', async () => {
  await dose('CuSO4·5H2O', 1);
  const n = mol('CuSO4·5H2O', 's');
  get().setVesselState(id, { temperature_c: 136 });
  advance(13);
  const dry = mol('CuSO4', 's');
  expect(dry).toBeGreaterThan(0.95 * n);
  get().setVesselState(id, { temperature_c: 25 });
  await dose('H2O', 0.3);
  const water = mol('H2O', 'l');
  // Isolate the 5:1 stoichiometry, then include competing evaporation on the open bench.
  const closedBalance = { ...sample(), ...stepHydrateTransitions(sample(), 16) };
  expect(bulkMoles(closedBalance, 'CuSO4', 's')).toBeCloseTo(dry - water / 5, 8);
  advance(16);
  const boundWater = 5 * (dry - mol('CuSO4', 's'));
  expect(boundWater).toBeGreaterThan(0.99 * water);
  expect(boundWater).toBeLessThanOrEqual(water);
  expect(mol('CuSO4·5H2O', 's') + mol('CuSO4', 's')).toBeCloseTo(n, 8);
}, 60000);

it('leaves bare glass around a trace of white powder without losing powder volume', () => {
  const geometry = createPowderContactGeometry('beaker', 0.0004, [{ x: 0, y: -0.8, z: 0, radius: 0.02 }])!;
  const position = geometry.getAttribute('position'),
    index = geometry.index!;
  expect(index.count).toBeGreaterThan(0);
  expect(geometry.userData.powder.representedVolume).toBeCloseTo(0.0004, 7);
  for (let i = 0; i < index.count; i += 3) {
    const vertices = [0, 1, 2].map((j) => index.getX(i + j) % (position.count / 2));
    expect(vertices.some((j) => position.getY(j) > position.getY(j + position.count / 2))).toBe(true);
  }
  geometry.dispose();
});
