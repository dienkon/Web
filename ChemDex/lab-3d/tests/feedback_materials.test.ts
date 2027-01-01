import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { hasGlassContact, etchGlass } from '../src/engine/glassEtch';
import { manualCandidate } from '../src/engine/manualChemistry';
import { dissolvePermanganateExcess } from '../src/engine/permanganateExcess';
import { sameMolecularFormula } from '../src/science/speciesIdentity';

const s = useAppStore.getState;
const v = () => s().vessels.beaker_1;
const run = (seconds = 12) => {
  for (let i = 0; i < seconds * 10; i++) s().tickSimulation(0.1);
};
const add = async (f: string, id = 'beaker_1') => s().mixSubstances(id, f, f.includes('solid') ? 0.02 : 5);
const mol = (f: string, sample = v()) =>
  sample.contents.reduce((n, r) => n + (sameMolecularFormula(r.formula, f) ? r.moles : 0), 0);
beforeEach(() => {
  s().resetWorkbench();
  useAppStore.setState({ moveMode: false, isSimulationPaused: false, timeScale: 1 });
});

describe('Permanganate state and reagent order', () => {
  for (const perm of ['KMnO4', 'KMnO4 (solid)']) {
    it.each([
      [perm, 'HCl (conc)'],
      ['HCl (conc)', perm],
    ])('%s then %s consumes the actual stock phase', async (a, b) => {
      await add(a);
      await add(b);
      const start = mol('KMnO4');
      expect(s().activeKinetics.beaker_1?.reactionId).toBe('kmno4_hcl');
      run();
      expect(mol('MnCl2')).toBeCloseTo(start, 8);
      expect(mol('KMnO4')).toBeCloseTo(0, 9);
      expect(v().escapedGas_g?.Cl2).toBeGreaterThan(0);
    });
    for (const sequence of [
      [perm, 'FeSO4', 'H2SO4 (dil)'],
      ['H2SO4 (dil)', 'FeSO4', perm],
      ['FeSO4', perm, 'H2SO4 (dil)'],
    ]) {
      it(sequence.join(' → '), async () => {
        for (const f of sequence) await add(f);
        const start = mol('KMnO4'),
          iron = mol('FeSO4');
        run();
        expect(mol('MnSO4')).toBeGreaterThan(0);
        expect(mol('MnSO4') + mol('KMnO4')).toBeCloseTo(start, 9);
        expect(mol('FeSO4') + 2 * mol('Fe2(SO4)3')).toBeCloseTo(iron, 9);
        expect(mol('Fe2(SO4)3')).toBeCloseTo(2.5 * mol('MnSO4'), 8);
      });
    }
    it('does not use the concentrated acid route for dilute acid ' + perm, async () => {
      await add(perm);
      await add('HCl (dil)');
      run(2);
      expect(mol('MnCl2')).toBe(0);
    });
  }
  it('colors the liquid with excess wet crystals when ferrous ions run out', async () => {
    await s().mixSubstances('beaker_1', 'KMnO4 (solid)', 0.1);
    await add('FeSO4');
    await add('H2SO4 (dil)');
    const initial = mol('KMnO4');
    run();
    const excess = v().contents.find((c) => c.formula === 'KMnO4' && c.phase === 'aq');
    expect(excess?.moles).toBeGreaterThan(0);
    expect(excess!.moles + mol('MnSO4')).toBeCloseTo(initial, 10);
    expect(v().liquidColor).not.toBe('#fef9c3');
  });
  it('leaves crystals beyond the estimated solubility and preserves mass', async () => {
    await s().mixSubstances('beaker_1', 'KMnO4 (solid)', 1);
    await add('H2O');
    const sample = v();
    const after = dissolvePermanganateExcess(sample);
    expect(after.contents.find((c) => c.formula === 'KMnO4' && c.phase === 'aq')?.mass_g).toBeCloseTo(
      0.064 * sample.contents.find((c) => c.formula === 'H2O')!.mass_g,
      8,
    );
    expect(after.contents.some((c) => c.phase === 's' && c.mass_g > 0)).toBe(true);
    expect(after.contents.reduce((n, c) => n + c.mass_g, 0)).toBeCloseTo(
      sample.contents.reduce((n, c) => n + c.mass_g, 0),
      9,
    );
    expect(mol('KMnO4', after)).toBeCloseTo(mol('KMnO4', sample), 10);
  });
  it('does not spend filtered permanganate', async () => {
    await add('KMnO4 (solid)');
    const dry = v().contents[0];
    s().resetWorkbench();
    await add('HCl (conc)');
    expect(
      manualCandidate({ ...v(), contents: [...v().contents, { ...dry, location: 'filter' }] }),
    ).toBeUndefined();
  });
});

describe('Halogen observations', () => {
  it.each([
    ['Cl2', 'FeCl2', 'FeCl3'],
    ['Cl2', 'Na2SO3', 'Na2SO4'],
    ['Cl2', 'KOH', 'KClO'],
    ['Br2', 'NaOH', 'NaBrO'],
    ['Br2', 'KOH', 'KBrO'],
    ['Cl2', 'KBr', 'Br2'],
    ['Cl2', 'KI', 'I2'],
    ['Br2', 'KI', 'I2'],
    ['Cl2', 'NaBr', 'Br2'],
    ['Cl2', 'NaI', 'I2'],
    ['Br2', 'NaI', 'I2'],
  ])('%s + %s yields %s', async (a, b, p) => {
    await add(a);
    await add(b);
    run(9);
    expect(mol(p)).toBeGreaterThan(0);
    expect(mol(a)).toBeLessThan(1e-8);
  });
  it.each([
    ['Br2', 'NaCl (aq)'],
    ['I2 (aq)', 'KBr'],
    ['Cl2', 'NaCl (aq)'],
    ['I2 (aq)', 'NaBr'],
  ])('%s and %s do not displace', async (a, b) => {
    await add(a);
    const before = mol(a);
    await add(b);
    run(2);
    expect(mol(a)).toBeCloseTo(before, 9);
  });
});

describe('Wetted glass and torch energy', () => {
  it('transfers a finite silica equivalent only below the fill line and preserves damage after emptying', async () => {
    await add('HF');
    const before = v();
    run(4);
    const etched = v(),
      loss = etched.glassEtch!.silica_g;
    expect(loss).toBeGreaterThan(0);
    expect(etched.mass_g + (etched.evaporated_ml ?? 0) - before.mass_g).toBeCloseTo(loss, 7);
    expect(mol('HF') + 6 * mol('H2SiF6')).toBeCloseTo(mol('HF', before), 10);
    expect(etched.glassEtch!.bands[0]).toBeGreaterThan(0);
    expect(etched.glassEtch!.bands.at(-1)).toBe(0);
    expect(s().emptyVessel(etched.id)).toBe(true);
    expect(v().glassEtch).toEqual(etched.glassEtch);
    expect(mol('HF')).toBe(0);
    expect(etchGlass(v(), 10)).toBe(v());
  });
  it('does not project a glass film onto ceramic or a tilted pour', async () => {
    await add('HF');
    expect(hasGlassContact({ ...v(), type: 'crucible' })).toBe(false);
    const tilted = { ...v(), rotationZ: 0.6 };
    expect(etchGlass(tilted, 1)).toBe(tilted);
  });
  it('treats the torch as a single source with a finite heat input and stops it on removal', async () => {
    s().addVessel('crucible');
    const id = s().selectedVesselId!;
    await s().mixSubstances(id, 'SiO2', 1);
    s().setTorch(id, 3);
    run(6);
    expect(s().torch?.delivered_J).toBeCloseTo(5400, 4);
    expect(s().vessels[id].temperature_c).toBeGreaterThan(100);
    expect(s().vessels[id].isBoiling).toBe(false);
    const prior = s().torch;
    s().setSimulationPaused(true);
    run(3);
    expect(s().torch).toEqual(prior);
    s().setSimulationPaused(false);
    s().removeVessel(id);
    expect(s().torch).toBeNull();
  });
  it('spends torch energy vaporizing water and rejects unsuitable vessels', async () => {
    await add('H2O');
    s().setTorch(v().id, 3);
    expect(s().torch).toBeNull();
    s().addVessel('evaporating_dish');
    const id = s().selectedVesselId!;
    await s().mixSubstances(id, 'H2O', 10);
    s().setTorch(id, 3);
    run(10);
    const hot = s().vessels[id];
    expect(hot.temperature_c).toBeCloseTo(100, 0);
    expect(hot.evaporated_ml).toBeGreaterThan(0.1);
    s().setVesselState(id, { isSealed: true });
    run(0.1);
    expect(s().torch).toBeNull();
  });
});
