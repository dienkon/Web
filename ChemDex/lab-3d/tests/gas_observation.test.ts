import { afterEach, describe, expect, it } from 'vitest';
import { gasReadings } from '../src/components/GasObservation';
import { useAppStore } from '../src/store/useAppStore';

const original = useAppStore.getState();
afterEach(() => useAppStore.setState(original, true));

describe('Gas and vapor observations', () => {
  it('separates generation, outflow and historical mass in an opened sample', () => {
    const { gases } = gasReadings({
      escapedGas_g: { CO2: 0.44, O2: 0.016, H2O: 1 },
      gasFlux: { dt_s: 0.1, generated_mol_s: { CO2: 0.00025 }, escaped_mol_s: { O2: 0.005 } },
    });
    expect(gases).toEqual([
      { formula: 'CO2', source: 0.25, out: 0, mass: 0.44 },
      { formula: 'O2', source: 0, out: 5, mass: 0.016 },
    ]);
  });

  it('subtracts sensible vapor enthalpy from the heat of vaporization display', () => {
    const reading = gasReadings({
      escapedGas_g: { H2O: 1 }, evaporated_ml: 1, thermalVaporEnthalpy_J: 2675,
      thermalVaporSensibleEnthalpy_J: 418,
    });
    expect(reading).toEqual({ gases: [], water: 1, latent: 2.257 });
  });

  it('expires the last gas flow on the next otherwise idle step', () => {
    const v = original.vessels.beaker_1;
    const gasFlux = { dt_s: 0.05, generated_mol_s: { O2: 0.001 }, escaped_mol_s: { O2: 0.001 } };
    useAppStore.setState({
      vessels: { [v.id]: { ...v, gasFlux, escapedGas_g: { O2: 0.1 } } }, isSimulationPaused: false,
    });
    useAppStore.getState().tickSimulation(0.05);
    expect(gasReadings(useAppStore.getState().vessels[v.id]).gases).toEqual([
      { formula: 'O2', mass: 0.1, source: 0, out: 0 },
    ]);
  });
});
