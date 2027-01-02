import { beforeEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { readWorkbenchInventory } from '../src/handling/workbenchInventory';
import { collectPulse, prepareGasReceiver } from '../src/engine/gasCollection';
import { quickHeatPatch } from '../src/engine/quickHeat';
import { computeMolarMass } from '../src/engine/ledger';
import { freeGasMoles } from '../src/engine/headspacePressure';
import { gasVisualState } from '../src/vfx/gasVisualState';

const state = useAppStore.getState;
const source = () => state().vessels.beaker_1;
const target = () => state().vessels.flask_1;
const connect = () =>
  state().connectGasTube({
    sourceKind: 'vessel',
    sourceVesselId: 'beaker_1',
    targetVesselId: 'flask_1',
    collect: true,
  });
const step = (n: number) => {
  for (let i = 0; i < n; i++) state().tickSimulation(0.05);
};
const dose = async (stock: string) =>
  state().mixSubstances('beaker_1', stock, stock === 'Cu' ? 0.12 : stock === 'CaCO3' ? 0.08 : 10);
beforeEach(() => {
  state().resetWorkbench();
  state().setTimeScale(0.5);
});
describe('Virtual gas collection', () => {
  it.each([
    ['HNO3 (conc)', 'NO2'],
    ['HNO3 (dil)', 'NO'],
  ])('collects copper reaction gas from %s during dosing', async (stock, gas) => {
    const id = connect()!;
    expect(id).toBeTruthy();
    expect(target().isSealed).toBe(true);
    expect(source().isSealed).toBeFalsy();
    await dose('Cu');
    await dose(stock);
    step(2);
    expect(target().mass_g).toBeGreaterThan(0);
    expect(source().gasFlux?.collectedFraction).toBeCloseTo(1, 8);
    expect(gasVisualState(source()).visible.every((g) => g.rate === 0)).toBe(true);
    const earlyMass = target().mass_g;
    step(998);
    expect(target().mass_g).toBeGreaterThan(earlyMass);
    const packet = target().contents.find((c) => c.phase === 'g' && c.formula === gas);
    expect(packet?.moles).toBeGreaterThan(0);
    expect(packet!.mass_g).toBeCloseTo(source().escapedGas_g![gas], 8);
    expect(packet!.mass_g).toBeCloseTo(source().recoveredGas_g!, 8);
    expect(target().mass_g).toBeCloseTo(packet!.mass_g, 8);
    expect(target().internalPressure_atm).toBeCloseTo(1, 2);
    expect(state().gasTubes[id].delivered_mol).toBeCloseTo(packet!.moles, 9);
    expect(readWorkbenchInventory(state()).contents.find((v) => v.id === 'beaker_1')!.escaped_g).toBeLessThan(
      0.01,
    );
    state().disconnectGasTube(id);
    step(20);
    expect(freeGasMoles(target())).toBeCloseTo(packet!.moles, 9);
    state().sealVessel('flask_1');
    expect(freeGasMoles(target())).toBe(0);
    expect(target().escapedGas_g![gas]).toBeCloseTo(packet!.mass_g, 9);
  });
  it('rejects leaks, double routing and nonempty receivers', async () => {
    await state().mixSubstances('flask_1', 'H2O', 10);
    expect(connect()).toBeNull();
    state().resetWorkbench();
    state().sealVessel('beaker_1');
    expect(connect()).toBeNull();
    state().sealVessel('beaker_1');
    expect(connect()).toBeTruthy();
    expect(
      state().connectGasTube({
        sourceKind: 'vessel',
        sourceVesselId: 'beaker_1',
        targetVesselId: 'test_tube_1',
      }),
    ).toBeNull();
    state().sealVessel('beaker_1');
    expect(source().isSealed).toBeFalsy();
    state().resetWorkbench();
    expect(state().gasTubeIds).toHaveLength(0);
    expect(target().isSealed).toBeFalsy();
  });
  it('does not replay old gas or collect through a closed valve', async () => {
    await dose('CaCO3');
    await dose('HCl');
    step(12);
    const id = connect()!;
    state().toggleGasTubeValve(id);
    step(10);
    const old = source().escapedGas_g!.CO2;
    expect(old).toBeGreaterThan(0);
    expect(freeGasMoles(target())).toBe(0);
    state().toggleGasTubeValve(id);
    step(1000);
    expect(target().mass_g).toBeGreaterThan(0);
    expect(target().mass_g + old).toBeCloseTo(source().escapedGas_g!.CO2, 8);
    const prior = target().mass_g;
    step(100);
    expect(target().mass_g).toBeCloseTo(prior, 9);
  });
  it('limits mixtures to the receiver capacity and excludes water vapor', () => {
    const src = {
      ...source(),
      gasFlux: { generated_mol_s: {}, escaped_mol_s: { O2: 1, CO2: 2, H2O: 2 }, dt_s: 1 },
    };
    const receiver = prepareGasReceiver(target());
    const result = collectPulse(src, receiver)!;
    expect(result.full).toBe(true);
    expect(result.ml).toBeCloseTo(receiver.capacity_ml, 7);
    expect(result.receiver.contents).toHaveLength(2);
    expect(result.receiver.mass_g).toBeCloseTo(
      (result.mol * (computeMolarMass('O2') + 2 * computeMolarMass('CO2'))) / 3,
      8,
    );
    expect(collectPulse(src, result.receiver)).toBeNull();
  });
  it('runs the reaction clock at half speed and honors pause', async () => {
    await dose('Cu');
    await dose('HNO3 (conc)');
    step(20);
    const atHalf = source().escapedGas_g!.NO2;
    expect(atHalf).toBeGreaterThan(0);
    state().setSimulationPaused(true);
    step(20);
    expect(source().escapedGas_g!.NO2).toBe(atHalf);
    state().setSimulationPaused(false);
    step(20);
    const oneSimulatedSecond = source().escapedGas_g!.NO2;
    state().resetWorkbench();
    await dose('Cu');
    await dose('HNO3 (conc)');
    step(20);
    expect(source().escapedGas_g!.NO2).toBeGreaterThan(atHalf);
    expect(source().escapedGas_g!.NO2).toBeCloseTo(oneSimulatedSecond, 6);
  });
  it('accepts adding the solid last and preserves the gas already held after the valve closes', async () => {
    await dose('HNO3 (conc)');
    const id = connect()!;
    await dose('Cu');
    step(20);
    const sample = target().mass_g;
    expect(sample).toBeGreaterThan(0);
    state().toggleGasTubeValve(id);
    step(400);
    expect(target().mass_g).toBeCloseTo(sample, 9);
    expect(source().escapedGas_g!.NO2).toBeGreaterThan(sample);
  });
  it('cools to 10 and 0 degrees without removing liquid, then exchanges heat with the room', async () => {
    await dose('H2O');
    const initial = source().mass_g;
    for (const temp of [10, 0]) {
      state().setVesselState('beaker_1', quickHeatPatch(source(), 'cool', temp)!);
      expect(source().temperature_c).toBeCloseTo(temp, 7);
      expect(source().mass_g).toBeCloseTo(initial, 7);
      expect(source().isBoiling).toBe(false);
    }
    expect(quickHeatPatch(source(), 'cool', -10)).toBeNull();
    step(20);
    expect(source().temperature_c).toBeGreaterThan(0);
  });
});
