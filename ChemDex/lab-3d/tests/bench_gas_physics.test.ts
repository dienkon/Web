import { afterEach, describe, expect, it } from 'vitest';
import type { VesselState } from '../src/types/chemistry';
import { useAppStore } from '../src/store/useAppStore';
import { aqueousWaterBoundary } from '../src/science/aqueousWaterBoundary';
import { applyThermalEnergy } from '../src/engine/thermalState';
import { computeMolarMass } from '../src/engine/ledger';
import { reactionBubbleRate } from '../src/vfx/gasVisualState';
import { captureHeadspace, sealedGasPressure } from '../src/engine/headspacePressure';
import { reactionGasSources } from '../src/science/reactionGasSources';
import { getProgramById } from '../src/vfx/programs/library';
import { advanceReaction } from '../src/engine/advanceReaction';
import { reactAliquotMixture } from '../src/engine/aliquotReaction';

const g = useAppStore.getState,
  original = g(),
  id = 'beaker_1';
const current = () => g().vessels[id];
afterEach(() => useAppStore.setState(original, true));

function peroxide(percent: number): VesselState {
  const water = 100 - percent;
  return {
    ...original.vessels[id],
    volume_ml: 95,
    mass_g: 100,
    temperature_c: 25,
    contents: [
      { formula: 'H2O2 (30%)', phase: 'aq', mass_g: percent, moles: percent / 34.014 },
      { formula: 'H2O', phase: 'l', mass_g: water, moles: water / 18.015 },
    ],
  };
}

describe('Open aqueous peroxide', () => {
  it('tracks composition, excludes unsupported pressure and mixed solutes, and retains sealed inventory', () => {
    for (const [fraction, expected] of [
      [0, 100],
      [15, 103],
      [30, 106],
      [35, 108],
    ]) {
      expect(aqueousWaterBoundary(peroxide(fraction)).boiling_c).toBeCloseTo(expected, 1);
    }
    const v = peroxide(30);
    expect(aqueousWaterBoundary(peroxide(36)).boiling_c).toBeNaN();
    expect(aqueousWaterBoundary({ ...v, effectsEnvironment: { pressure_atm: 0.7 } }).boiling_c).toBeNaN();
    expect(
      aqueousWaterBoundary({
        ...v,
        contents: [...v.contents, { formula: 'NaCl', phase: 'aq', mass_g: 1, moles: 1 / 58.44 }],
      }).boiling_c,
    ).toBeNaN();
    expect(applyThermalEnergy({ ...v, isSealed: true }, 100000, 1).evaporatedStep_g).toBe(0);
  });

  it('closes the energy balance across 30% and meters heat outside the 35% boundary', () => {
    const before = peroxide(29.9);
    before.temperature_c = aqueousWaterBoundary(before).boiling_c;
    const heat = 5200,
      packet = applyThermalEnergy(before, heat, 1);
    expect(packet.evaporatedStep_g).toBeGreaterThan(2);
    expect(packet.temperature_c).toBeCloseTo(packet.boilingPoint_c, 8);
    expect(packet.contents![0].mass_g).toBe(29.9);
    expect(packet.storedSensibleEnergyChange_J + packet.thermalVaporEnthalpy_J!).toBeCloseTo(heat, 6);
    let steps = before;
    for (let i = 0; i < 10; i++) steps = { ...steps, ...applyThermalEnergy(steps, heat / 10, 0.1) };
    expect(steps.evaporated_ml).toBeCloseTo(packet.evaporated_ml!, 8);
    const limit = applyThermalEnergy(before, 100000, 1);
    expect(limit.thermalModelLimit).toContain('35%');
    expect(limit.thermalEnergyOutsideModel_J).toBeGreaterThan(0);
    expect(limit.mass_g).toBeCloseTo(29.9 / 0.35, 8);
    expect(
      limit.storedSensibleEnergyChange_J + limit.thermalVaporEnthalpy_J! + limit.thermalEnergyOutsideModel_J!,
    ).toBeCloseTo(100000, 5);
  });

  it('spends heat on steam during decomposition, retains MnO2 and releases finite O2', async () => {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    await g().mixSubstances(id, 'H2O2 (30%)', 20);
    await g().mixSubstances(id, 'MnO2', 0.05);
    const start = current(),
      moles = start.contents.find((c) => c.formula.startsWith('H2O2'))!.moles;
    let peak = 25,
      previousVolume = start.volume_ml;
    for (let i = 0; i < 160 && g().activeKinetics[id]; i++) {
      g().tickSimulation(0.2);
      peak = Math.max(peak, current().temperature_c);
      // Net volume before evaporation changes continuously with oxygen loss.
      const volume =
        current().volume_ml + (current().evaporated_ml ?? 0) - (current().wallCondensation?.returned_g ?? 0);
      expect(Math.abs(volume - previousVolume)).toBeLessThan(0.25);
      previousVolume = volume;
    }
    const end = current();
    expect(g().activeKinetics[id]).toBeUndefined();
    expect(peak).toBeGreaterThan(99);
    expect(peak).toBeLessThan(106.1);
    expect(end.evaporated_ml).toBeGreaterThan(1);
    expect(end.thermalModelLimit).toBeUndefined();
    expect(end.contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(end.mass_g, 7);
    expect(end.contents.find((c) => c.formula === 'MnO2')!.mass_g).toBeCloseTo(0.05, 9);
    expect(end.escapedGas_g!.O2).toBeCloseTo((moles * computeMolarMass('O2')) / 2, 8);
    expect(
      end.mass_g + end.escapedGas_g!.O2 + end.evaporated_ml! - (end.wallCondensation?.returned_g ?? 0),
    ).toBeCloseTo(start.mass_g, 6);
  });
});

describe('Finite solid and gas contact', () => {
  it.each([
    ['CaCO3', 0.08, 25],
    ['CaCO3 (chips)', 0.5, 3],
  ] as const)('erodes %s and respects either limiting reagent', async (stock, mass, ml) => {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    await g().mixSubstances(id, stock, mass);
    await g().mixSubstances(id, 'HCl (dil)', ml);
    const initial = current(),
      k = g().activeKinetics[id];
    expect(k.program?.id).toBe('caco3_hcl');
    expect(k.contactGas_mol).toBeUndefined();
    expect(initial.escapedGas_g?.CO2 ?? 0).toBe(0);
    const n = mass / computeMolarMass('CaCO3'),
      extent = Math.min(n, ml / 2000);
    expect(reactAliquotMixture(initial, 'vi', false).kinetics?.program?.id).toBe('caco3_hcl');
    expect(advanceReaction({ ...k }, initial, 0.2, true)).toBeGreaterThan(
      advanceReaction({ ...k }, initial, 0.2),
    );
    g().tickSimulation(0.2);
    const step = current(),
      converted = step.escapedGas_g!.CO2 / computeMolarMass('CO2');
    expect(converted).toBeGreaterThan(0);
    expect(converted).toBeLessThan(extent);
    expect(step.contents.find((c) => c.formula === stock)!.moles).toBeCloseTo(n - converted, 9);
    expect(step.contents.find((c) => c.formula.startsWith('HCl'))!.moles).toBeCloseTo(
      ml / 1000 - 2 * converted,
      9,
    );
    for (let i = 0; i < 180 && g().activeKinetics[id]; i++) g().tickSimulation(0.25);
    expect(g().activeKinetics[id]).toBeUndefined();
    const end = current();
    expect(end.escapedGas_g!.CO2 / computeMolarMass('CO2')).toBeCloseTo(extent, 9);
    expect(end.mass_g + end.escapedGas_g!.CO2 + (end.evaporated_ml ?? 0)).toBeCloseTo(initial.mass_g, 6);
    g().tickSimulation(0.1);
    expect(current().escapedGas_g!.CO2).toBe(end.escapedGas_g!.CO2);
    expect(reactionBubbleRate(current())).toBe(0);
  });
  it('counts CO2 only once when adding a second acid dose during erosion', async () => {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    await g().mixSubstances(id, 'CaCO3', 1.5);
    await g().mixSubstances(id, 'HCl (dil)', 10);
    g().tickSimulation(0.2);
    const released = current().escapedGas_g!.CO2;
    expect(released).toBeGreaterThan(0);
    await g().mixSubstances(id, 'HCl (dil)', 10);
    expect(current().escapedGas_g!.CO2).toBeCloseTo(released, 10);
    for (let i = 0; i < 240 && g().activeKinetics[id]; i++) g().tickSimulation(0.25);
    expect(g().activeKinetics[id]).toBeUndefined();
    expect(current().escapedGas_g!.CO2).toBeCloseTo(0.01 * computeMolarMass('CO2'), 8);
    const residue = current().contents.filter(c => c.formula === 'CaCO3').reduce((n, c) => n + c.moles, 0);
    expect(residue).toBeCloseTo(1.5 / computeMolarMass('CaCO3') - 0.01, 9);
  });
  it('exposes more reactive area after crushing the same mass of chips', async () => {
    g().resetWorkbench();
    g().setSimulationPaused(false);
    await g().mixSubstances(id, 'HCl (dil)', 55);
    await g().mixSubstances(id, 'CaCO3 (chips)', 0.5);
    const k = g().activeKinetics[id],
      chips = current();
    const powder = {
      ...chips,
      contents: chips.contents.map((c) => (c.formula === 'CaCO3 (chips)' ? { ...c, formula: 'CaCO3' } : c)),
    };
    const ordinary = advanceReaction({ ...k }, powder, 0.2);
    expect(advanceReaction({ ...k }, chips, 0.2)).toBeLessThan(ordinary);
    expect(advanceReaction({ ...k }, { ...chips, isPulverized: true }, 0.2)).toBeGreaterThan(ordinary);
  });
  it('uses the actual nail geometry even when the equation says Fe', () => {
    const v = peroxide(0);
    v.contents.push({ formula: 'Fe (nail)', phase: 's', mass_g: 1, moles: 1 / 55.845 });
    const program = getProgramById('fe_hcl')!;
    const sites = reactionGasSources(v, program)!;
    expect(sites.length).toBeGreaterThan(0);
    const powder = reactionGasSources({ ...v, isPulverized: true }, program)!;
    expect(sites).not.toEqual(powder);
    expect(sites).toEqual(reactionGasSources(v, program));
  });
  it('scales bubble packets by the live headspace pressure and stops on zero generation', () => {
    const v = peroxide(0);
    v.gasFlux = { dt_s: 0.1, generated_mol_s: { O2: 0.00001 }, escaped_mol_s: {} };
    const open = reactionBubbleRate(v);
    v.isSealed = true;
    v.sealedHeadspace = captureHeadspace(v);
    v.contents.push({ formula: 'O2', phase: 'g', mass_g: 0.032, moles: 0.001 });
    expect(reactionBubbleRate(v)).toBeCloseTo(open / sealedGasPressure(v), 10);
    expect(reactionBubbleRate(v)).toBeLessThan(open);
    v.gasFlux.generated_mol_s.O2 = 0;
    expect(reactionBubbleRate(v)).toBe(0);
  });
});
