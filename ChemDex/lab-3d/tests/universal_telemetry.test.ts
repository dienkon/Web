import { describe, it, expect } from 'vitest';
import { computeUniversalVesselTelemetry } from '../src/science/universalTelemetry';
import type { VesselState } from '../src/types/chemistry';

function makeVessel(contents: VesselState['contents'], volume_ml = 100, temperature_c = 25): VesselState {
  return {
    id: 'v-test',
    name: 'Flask 1',
    type: 'flask',
    capacity_ml: 250,
    position: [0, 0, 0],
    volume_ml,
    temperature_c,
    ph: 7,
    liquidColor: '#7c3aed',
    contents,
    isHeating: false,
    isBoiling: false,
    hasGas: false,
    hasPrecipitate: false,
    isLocked: false,
    isSealed: false,
    internalPressure_atm: 1.0,
    isShattered: false,
    rotationY: 0,
    substances: [],
    volume: volume_ml,
    mass_g: contents.reduce((sum, item) => sum + item.mass_g, 0),
  } as unknown as VesselState;
}

describe('Universal Physical-Chemistry & Thermodynamic Solver (Lab 3D)', () => {
  it('solves ALL parameters for KMnO4 + H2O2 (30%) + Indigo Carmine + H2O (no unsupported-solute / missing pH)', () => {
    const vessel = makeVessel([
      { formula: 'H2O', mass_g: 9.2, moles: 9.2 / 18.015, phase: 'l' },
      { formula: 'KMnO4', mass_g: 0.04, moles: 0.00025, phase: 'aq' },
      { formula: 'H2O2', mass_g: 1.67, moles: 0.049, phase: 'aq' },
      { formula: 'C16H8N2Na2O8S2', mass_g: 0.01, moles: 0.000021, phase: 'aq' },
    ], 11.0, 25.0);

    const t = computeUniversalVesselTelemetry(vessel);
    expect(t.hasAqueous).toBe(true);
    expect(t.ph).not.toBeNull();
    expect(t.ph!).toBeGreaterThan(4.5);
    expect(t.ph!).toBeLessThan(7.2);
    expect(t.poh).not.toBeNull();
    expect(t.ionicStrength_M).toBeGreaterThan(0.01);
    expect(t.waterActivity).not.toBeNull();
    expect(t.waterActivity!).toBeGreaterThan(0.6);
    expect(t.waterActivity!).toBeLessThan(1.0);
    expect(t.boilingPoint_c).toBeGreaterThan(100);
    expect(t.freezingPoint_c).toBeLessThan(0);
    expect(t.vaporPressure_kPa).toBeGreaterThan(1.5);
    expect(t.osmoticPressure_atm).toBeGreaterThan(1);
    expect(t.conductivity_mS_cm).toBeGreaterThan(0.5);
    expect(t.redoxPotential_V).not.toBeNull();
    expect(t.redoxPotential_V!).toBeGreaterThan(0.5);
    expect(t.density_g_ml).toBeGreaterThan(0.9);
    expect(t.viscosity_mPa_s).toBeGreaterThan(0.5);
    expect(t.specificHeat_J_gK).toBeGreaterThan(2.5);
  });

  it('captures acidic hydrolysis of transition-metal & Al3+ salts', () => {
    const fecl3 = makeVessel([
      { formula: 'H2O', mass_g: 100, moles: 5.55, phase: 'l' },
      { formula: 'FeCl3', mass_g: 1.622, moles: 0.01, phase: 'aq' },
    ], 100, 25);
    const tFe = computeUniversalVesselTelemetry(fecl3);
    expect(tFe.ph!).toBeLessThan(2.5);
    expect(tFe.acidityState).toBe('acidic');
    expect(tFe.ionicStrength_M).toBeGreaterThan(0.5);
    expect(tFe.conductivity_mS_cm).toBeGreaterThan(10);

    const alcl3 = makeVessel([
      { formula: 'H2O', mass_g: 100, moles: 5.55, phase: 'l' },
      { formula: 'AlCl3', mass_g: 1.333, moles: 0.01, phase: 'aq' },
    ], 100, 25);
    const tAl = computeUniversalVesselTelemetry(alcl3);
    expect(tAl.ph!).toBeGreaterThan(2.5);
    expect(tAl.ph!).toBeLessThan(4.5);
  });

  it('computes phosphate buffer pH near pKa2 (~7.2) and lowers boiling point for aqueous ethanol', () => {
    const buffer = makeVessel([
      { formula: 'H2O', mass_g: 100, moles: 5.55, phase: 'l' },
      { formula: 'NaH2PO4', mass_g: 1.2, moles: 0.01, phase: 'aq' },
      { formula: 'Na2HPO4', mass_g: 1.42, moles: 0.01, phase: 'aq' },
    ], 100, 25);
    const tBuf = computeUniversalVesselTelemetry(buffer);
    expect(tBuf.ph!).toBeGreaterThan(7.0);
    expect(tBuf.ph!).toBeLessThan(7.4);

    const etoh = makeVessel([
      { formula: 'H2O', mass_g: 60, moles: 3.33, phase: 'l' },
      { formula: 'C2H5OH', mass_g: 40, moles: 0.868, phase: 'aq' },
    ], 105, 25);
    const tEt = computeUniversalVesselTelemetry(etoh);
    expect(tEt.boilingPoint_c).toBeLessThan(99.5);
    expect(tEt.vaporPressure_kPa).toBeGreaterThan(3.2);
  });

  it('automatically infers ions for arbitrary expanded-catalog salts like La(NO3)3', () => {
    const la = makeVessel([
      { formula: 'H2O', mass_g: 100, moles: 5.55, phase: 'l' },
      { formula: 'La(NO3)3', mass_g: 3.25, moles: 0.01, phase: 'aq' },
    ], 100, 25);
    const t = computeUniversalVesselTelemetry(la);
    expect(t.ionicStrength_M).toBeGreaterThan(0.5);
    expect(t.conductivity_mS_cm).toBeGreaterThan(10);
    expect(t.boilingPoint_c).toBeGreaterThan(100.1);
  });
});

it('does not infer neutrality for nonaqueous or unmodelled samples', () => {
  const neat = computeUniversalVesselTelemetry(makeVessel([{formula:'C2H5OH',phase:'l',mass_g:78.9,moles:1.71}]));
  expect(neat).toMatchObject({hasAqueous:false, ph:null, phBasis:'none'});
  const unknown = computeUniversalVesselTelemetry(makeVessel([
    {formula:'H2O',phase:'l',mass_g:99,moles:5.49},
    {formula:'X_unknown',phase:'aq',mass_g:1,moles:0.01}
  ]));
  expect(unknown).toMatchObject({ph:null, phBasis:'none', acidityState:null});
});
