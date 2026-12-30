import { beforeEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { manualPrograms } from '../src/engine/manualChemistry';
import { bulkMoles } from '../src/science/benchObservation';
import { auditEquation } from '../src/science/balance';
import { alignSelectedVessel, aspiratePipette, dispensePipette } from '../src/handling/instrumentOperations';
import { useInstrumentStore } from '../src/handling/instrumentState';

const get = useAppStore.getState,
  id = 'beaker_1';
const sample = () => get().vessels[id];
const mol = (f: string) => bulkMoles(sample(), f);
function wait(seconds = 18) {
  for (let i = 0; i < 5 * seconds; i++) get().tickSimulation(0.2);
}
async function dose(f: string, n: number, target = id) {
  await get().mixSubstances(target, f, n);
  expect(get().mixError).toBeFalsy();
  wait();
}
function temperature(temperature_c: number) {
  get().setVesselState(id, { temperature_c });
  wait(32);
}
beforeEach(() => {
  get().resetWorkbench();
  get().setSimulationPaused(false);
  get().focusVessel(id, true);
  useAppStore.setState({ moveMode: false });
  useInstrumentStore.getState().clearPipettePresentations();
});
it('balances all additional free reactions', () => {
  for (const p of manualPrograms) {
    const terms = (role: string) =>
      p.chemistry.species
        .filter((t) => t.role === role)
        .map((t) => ({ formula: t.formula, coefficient: t.coeff }));
    const result = auditEquation(terms('reactant'), terms('product'));
    expect(result, p.id).toMatchObject({ valid: true });
  }
});
it.each([
  ['NaF', ''],
  ['NaCl (aq)', 'AgCl'],
  ['NaBr', 'AgBr'],
  ['NaI', 'AgI'],
])('compares %s with silver nitrate', async (f, solid) => {
  await dose(f, 2);
  await dose('AgNO3', 1);
  expect(sample().precipitateSubstance || '').toBe(solid);
  if (solid === 'AgCl') {
    await dose('NH3 (aq)', 10);
    expect(sample().hasPrecipitate).toBe(false);
    expect(mol('[Ag(NH3)2]Cl')).toBeGreaterThan(0.00009);
  }
});
it('delivers a drop through the pipette only after flight', async () => {
  const source = 'beaker_2';
  useAppStore.setState({
    vessels: { ...get().vessels, [source]: { ...sample(), id: source, position: [1, -0.135, 0.3] } },
  });
  await dose('CaCl2 (1 M)', 2);
  await dose('Na2SO4 (1 M)', 1, source);
  expect(aspiratePipette(0.05, source).ok).toBe(true);
  wait(2);
  expect(dispensePipette(0.05, id).ok).toBe(true);
  expect(mol('CaSO4')).toBe(0);
  wait();
  expect(mol('CaSO4')).toBeGreaterThan(0.00004);
  expect(mol('CaSO4')).toBeLessThanOrEqual(0.00005);
});
it('heats glucose after preparing the copper precipitate by hand', async () => {
  await dose('CuSO4', 0.5);
  await dose('NaOH', 2);
  expect(mol('Cu(OH)2')).toBeGreaterThan(0.00024);
  await dose('C6H12O6 (aq)', 3);
  expect(mol('(C6H11O6)2Cu')).toBeGreaterThan(0.00024);
  expect(mol('Cu2O')).toBe(0);
  expect(get().setStudyHeat(id, 85)).toBe(true);
  wait(145);
  expect(mol('Cu2O')).toBeCloseTo(0.000124, 5);
  expect(
    get().reactionHistory.some(
      (e) => e.reactionId === 'glucose_complex_alkaline' && e.status === 'completed',
    ),
  ).toBe(true);
}, 60000);
it.each([
  ['C2H5OH', 'Cu(OH)2'],
  ['C3H5(OH)3', '(C3H7O3)2Cu'],
  ['C12H22O11', '(C12H21O11)2Cu'],
])('compares %s in freshly precipitated alkaline copper', async (f, product) => {
  await dose('NaOH', 2);
  await dose('CuSO4', 0.5);
  await dose(f, 3);
  expect(mol(product)).toBeGreaterThan(0.0002);
  expect(mol('Cu2O')).toBe(0);
});
it('forms and dissolves oxide before silver deposition', async () => {
  await dose('AgNO3', 2);
  await dose('NH3 (aq)', 0.1);
  expect(mol('Ag2O')).toBeCloseTo(0.0001, 6);
  await dose('NH3 (aq)', 1);
  expect(mol('[Ag(NH3)2]NO3')).toBeCloseTo(0.0002, 6);
  await dose('C6H12O6 (aq)', 4);
  expect(mol('Ag')).toBe(0);
  temperature(75);
  expect(mol('Ag')).toBeCloseTo(0.0002, 5);
});
it('distinguishes excess methylamine', async () => {
  await dose('CuSO4 (0.1 M)', 2);
  await dose('CH3NH2 (0.1 M)', 1);
  expect(sample().hasPrecipitate).toBe(true);
  await dose('CH3NH2 (0.1 M)', 14);
  expect(sample().hasPrecipitate).toBe(false);
  expect(mol('[Cu(CH3NH2)4](OH)2')).toBeCloseTo(0.0002, 5);
  expect(sample().ph).toBeGreaterThan(9);
});
it('fades and recovers starch colour', async () => {
  await dose('Starch', 2);
  await dose('I2 (aq)', 0.2);
  const blue = sample().liquidColor;
  expect(blue).toBe('#0f172a');
  temperature(85);
  expect(sample().liquidColor).not.toBe(blue);
  temperature(25);
  expect(sample().liquidColor).toBe(blue);
});
it('consumes the ester layer when heated', async () => {
  await dose('CH3COOC2H5', 0.5);
  await dose('NaOH', 10);
  expect(sample().immiscibleOrganicVolume_ml).toBeCloseTo(0.5);
  temperature(70);
  expect(sample().immiscibleOrganicVolume_ml).toBeCloseTo(0);
  expect(mol('CH3COONa')).toBeGreaterThan(0.005);
});
it('shows a drop beyond acid base equivalence', async () => {
  await dose('HCl (0.1 M)', 10);
  await dose('Phenolphthalein', 0.1);
  await dose('NaOH (0.1 M)', 10);
  expect(sample().ph).toBeCloseTo(7, 1);
  const clear = sample().liquidColor;
  await dose('NaOH (0.1 M)', 0.05);
  expect(sample().ph).toBeGreaterThan(10);
  expect(sample().liquidColor).not.toBe(clear);
});
it('shows a pink excess without neutralizing the sulfuric acid', async () => {
  await dose('FeSO4 (0.1 M)', 5);
  await dose('H2SO4 (dil)', 5);
  await dose('KMnO4 (0.02 M)', 5);
  expect(mol('Fe2(SO4)3')).toBeCloseTo(0.00025, 6);
  expect(sample().ph).toBeLessThan(1);
  const endpoint = sample().liquidColor;
  await dose('KMnO4 (0.02 M)', 0.05);
  expect(sample().liquidColor).not.toBe(endpoint);
  expect(sample().ph).toBeLessThan(1);
});
it('hydrates magnesia slowly and limits alkalinity by solubility', async () => {
  await dose('H2O', 5);
  await dose('MgO', 0.1);
  wait(100);
  await dose('Litmus', 0.1);
  expect(mol('Mg(OH)2')).toBeGreaterThan(0.002);
  expect(sample().ph).toBeGreaterThan(10);
  expect(sample().ph).toBeLessThan(11);
});
it('protonates mixed carbonate before liberating gas', async () => {
  await dose('Na2CO3', 1);
  await dose('HNO3 (dil)', 0.2);
  expect(mol('NaHCO3')).toBeCloseTo(0.0004, 6);
  expect(sample().hasGas).toBe(false);
  await dose('HNO3 (dil)', 1);
  expect(mol('NaNO3')).toBeCloseTo(0.001, 6);
  expect(mol('NaHCO3')).toBeLessThan(1e-8);
});
it('does not form gypsum in dilute solution', async () => {
  await dose('H2O', 80);
  await dose('CaCl2', 0.1);
  await dose('Na2SO4', 0.1);
  expect(mol('CaSO4')).toBe(0);
  expect(sample().hasPrecipitate).toBe(false);
});
it.each([
  ['NaI', 'Cl2'],
  ['NaI', 'Br2'],
  ['KI', 'Cl2'],
])('reveals liberated iodine from %s and %s with starch', async (salt, oxidant) => {
  await dose(salt, 2);
  await dose(oxidant, 1);
  expect(mol('I2')).toBeGreaterThan(0.00004);
  await dose('Starch', 1);
  expect(sample().liquidColor).toBe('#0f172a');
});
it('leaves iron hydroxide in excess methylamine', async () => {
  await dose('FeCl3', 1);
  await dose('CH3NH2', 4);
  expect(sample().precipitateSubstance).toBe('Fe(OH)3');
  expect(sample().ph).toBeGreaterThan(9);
});
it('precipitates sulfur in excess sulfuric acid', async () => {
  await dose('Na2S2O3', 3);
  await dose('H2SO4 (dil)', 3);
  expect(sample().precipitateSubstance).toBe('S');
  expect(sample().ph).toBeLessThan(1);
});
it('reduces alkaline copper with ethanal on heating', async () => {
  await dose('NaOH', 4);
  await dose('CuSO4', 0.5);
  await dose('CH3CHO', 0.5);
  expect(mol('Cu2O')).toBe(0);
  temperature(85);
  expect(mol('Cu2O')).toBeGreaterThan(0.0001);
});
it('deposits silver with ethanal', async () => {
  await dose('AgNO3', 2);
  await dose('NH3 (aq)', 2);
  await dose('CH3CHO', 0.1);
  temperature(75);
  expect(mol('Ag')).toBeCloseTo(0.0002, 5);
});
it('compares acetate indicator in warm and cool samples', async () => {
  await dose('CH3COONa (0.5 M)', 10);
  await dose('Phenolphthalein', 0.1);
  const room = sample().liquidColor;
  temperature(65);
  expect(sample().liquidColor).not.toBe(room);
  temperature(25);
  expect(sample().liquidColor).toBe(room);
});
it.each([
  ['Zn', 'ZnCl2'],
  ['Cu', ''],
])('compares %s in dilute acid', async (metal, product) => {
  await dose(metal, 0.05);
  await dose('HCl (dil)', 3);
  if (product) expect(mol(product)).toBeGreaterThan(0.0006);
  else expect(mol('Cu')).toBeCloseTo(0.05 / 63.546, 5);
});

it('keeps the same sugar chemistry with labelled stock solutions', async () => {
  await dose('CuSO4 (0.1 M)', 2);
  await dose('NaOH (0.5 M)', 2);
  await dose('C6H12O6 (aq)', 3);
  temperature(85);
  expect(mol('Cu2O')).toBeGreaterThan(0.00009);
});
it('delivers permanganate dropwise to the acidified sample', async () => {
  await dose('FeSO4 (0.1 M)', 0.1);
  await dose('H2SO4 (dil)', 2);
  get().updateBurette({ reagentFormula: 'KMnO4', concentration_M: 0.02, currentVolume_ml: 50 });
  useAppStore.setState({ vessels: { [id]: sample() } });
  expect(alignSelectedVessel('burette', id)).toMatchObject({ ok: true });
  function drop() {
    get().dispenseBuretteDrop(id);
    expect(get().buretteFlights).toHaveLength(1);
    get().advanceBuretteFlights(1);
    wait();
  }
  drop();
  drop();
  expect(mol('Fe2(SO4)3')).toBeCloseTo(0.000005, 7);
  const neutral = sample().liquidColor;
  drop();
  expect(sample().liquidColor).not.toBe(neutral);
  expect(sample().ph).toBeLessThan(1);
});
it('recognizes glucose added while the hydroxide is forming', async () => {
  await get().mixSubstances(id, 'CuSO4', 0.5);
  await get().mixSubstances(id, 'NaOH', 2);
  wait(0.4);
  await get().mixSubstances(id, 'C6H12O6 (aq)', 3);
  wait(40);
  expect(mol('(C6H11O6)2Cu')).toBeGreaterThan(0.00023);
  expect(mol('(C6H11O6)2Cu') + mol('Cu(OH)2') + mol('CuSO4')).toBeCloseTo(0.00025, 6);
});
it('keeps the red product absent without excess base', async () => {
  await dose('CuSO4', 1);
  await dose('NaOH', 0.1);
  await dose('C6H12O6 (aq)', 2);
  temperature(85);
  expect(mol('Cu2O')).toBe(0);
});
it.each([
  ['Fe (nail)', 0.2, 'CuSO4', 3, 'Cu'],
  ['BaCl2', 2, 'Na2SO4', 1, 'BaSO4'],
  ['BaCl2', 2, 'CuSO4', 1, 'BaSO4'],
  ['CaCl2', 2, 'CuSO4', 1, 'CaSO4'],
  ['C6H12O6 (aq)', 3, 'Br2', 0.5, 'C6H12O7'],
  ['C6H5OH', 2, 'Br2', 0.5, 'C6H2Br3OH'],
  ['C6H5NH2', 2, 'Br2', 0.5, 'C6H2Br3NH2'],
  ['C6H5OH', 2, 'Na2CO3', 1, 'NaHCO3'],
  ['CH3COOH (dil)', 3, 'Na2CO3', 1, 'CH3COONa'],
  ['NaHCO3', 0.1, 'HCl (dil)', 3, 'NaCl'],
  ['NH4Cl(aq)', 1, 'NaOH', 2, 'NaCl'],
  ['FeCl3', 1, 'NaOH', 2, 'Fe(OH)3'],
  ['P2O5', 0.1, 'H2O', 5, 'H3PO4'],
  ['NaBr', 2, 'Cl2', 1, 'Br2'],
  ['Zn', 0.05, 'H2SO4 (dil)', 3, 'ZnSO4'],
  ['Zn', 0.05, 'CuSO4', 3, 'Cu'],
] as const)('checks %s with the second reagent in the open vessel', async (first, a, second, b, product) => {
  await dose(first, a);
  await dose(second, b);
  wait(20);
  expect(
    sample().contents.some((c) => c.formula === product && c.moles > 1e-7),
    product,
  ).toBe(true);
});
it('increases the pH and changes the indicator in methylamine', async () => {
  await dose('Phenolphthalein', 0.1);
  const clear = sample().liquidColor;
  await dose('CH3NH2 (0.1 M)', 2);
  expect(sample().ph).toBeGreaterThan(10);
  expect(sample().liquidColor).not.toBe(clear);
});
it('converts precipitated copper into ammine in excess ammonia', async () => {
  await dose('CuSO4', 1);
  await dose('NH3 (aq)', 0.4);
  expect(mol('Cu(OH)2')).toBeGreaterThan(0.0001);
  await dose('NH3 (aq)', 10);
  wait(20);
  expect(mol('[Cu(NH3)4]SO4')).toBeGreaterThan(0.00025);
  expect(mol('Cu(OH)2')).toBeLessThan(0.000005);
});
it('keeps sulfate but removes carbonate on acidification', async () => {
  await dose('Na2CO3', 2);
  await dose('CaCl2', 1);
  expect(mol('CaCO3')).toBeGreaterThan(0.0001);
  await dose('HCl (dil)', 3);
  wait(20);
  expect(mol('CaCO3')).toBeLessThan(0.000001);
});
it('keeps barium sulfate after acidification', async () => {
  await dose('Na2SO4', 2);
  await dose('BaCl2', 1);
  const solid = mol('BaSO4');
  expect(solid).toBeGreaterThan(0.0001);
  await dose('HCl (dil)', 3);
  expect(mol('BaSO4')).toBeCloseTo(solid, 6);
});

it.each(['HCHO', 'CH3CHO', 'C6H12O6 (aq)', 'C6H12O6'])('plates silver with %s after warming', async f => {
  await dose('AgNO3', 4);
  await dose('NH3', 3);
  await dose(f, f === 'C6H12O6' ? 0.1 : 2);
  expect(mol('Ag')).toBe(0);
  expect(get().pendingReactions[id]?.minTemp_c).toBe(f === 'HCHO' ? 45 : f === 'CH3CHO' ? 50 : 55);
  temperature(f === 'HCHO' ? 49 : 70);
  expect(mol('Ag')).toBeCloseTo(0.0004, 5);
  expect(sample().lastReactionId).toMatch(/tollens_mirror/);
});
it.each([['Luminol', 'H2O2 (30%)'], ['H2O2 (30%)', 'Luminol']])('shows cold light from %s then %s', async (a,b) => {
  await dose(a, 5);
  expect(get().activeKinetics[id]).toBeFalsy();
  await get().mixSubstances(id,b,5);
  expect(get().activeKinetics[id]?.reactionId).toBe('luminol_chemiluminescence');
  wait(1);
  expect(sample().hasGas).toBeFalsy();
  expect(sample().temperature_c).toBeLessThan(30);
  expect(get().activeKinetics[id]?.progress).toBeGreaterThan(0);
  expect(mol('Luminol')).toBeCloseTo(.00005, 8);
  wait();
  expect(get().activeKinetics[id]).toBeFalsy();
  await get().mixSubstances(id,'H2O',2);
  expect(get().activeKinetics[id]).toBeFalsy();
});
it('plates silver when the glucose solution enters first', async () => {
  await dose('C6H12O6 (aq)', 3);
  await dose('NH3', 3);
  await dose('AgNO3', 4);
  expect(mol('Ag')).toBe(0);
  temperature(70);
  expect(mol('Ag')).toBeCloseTo(0.0004, 5);
});
it('keeps one glow through a continuous peroxide pour and fades after contact', async () => {
  await dose('Luminol', 5);
  for (let i = 0; i < 5; i++) {
    await get().mixSubstances(id, 'H2O2 (30%)', 1, undefined, {
      doseId: 42, isFirstSlice: i === 0, isFinalSlice: i === 4,
    });
    get().tickSimulation(0.2);
    expect(get().activeKinetics[id]?.reactionId).toBe('luminol_chemiluminescence');
  }
  expect(get().activeKinetics[id]?.progress).toBeGreaterThan(0.08);
  wait(12);
  expect(get().activeKinetics[id]).toBeFalsy();
  expect(mol('H2O2 (30%)')).toBeCloseTo(0.049, 6);
});
