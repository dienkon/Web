import { describe, expect, it } from 'vitest';
import { diagnoseWorkbenchGuidance } from '../src/components/ContextualLabGuideHUD';
import { detectDissolutionPlumeState } from '../src/components/three/DissolutionPlumeLayer';
import {
  detectMouthNo2Oxidation,
  detectPassivationSheenState,
} from '../src/vfx/SharedVesselTransientEffects';
import type { VesselState } from '../src/types/chemistry';

function makeVessel(overrides: Partial<VesselState>): VesselState {
  return {
    id: 'v1',
    name: 'Cốc 100 mL',
    type: 'beaker',
    capacity_ml: 100,
    position: [0, 0, 0],
    rotationY: 0,
    isLocked: false,
    volume_ml: 30,
    volume: 0.3,
    mass_g: 30,
    contents: [],
    substances: [],
    temperature_c: 25,
    ph: 7,
    hasGas: false,
    hasPrecipitate: false,
    isBoiling: false,
    ...overrides,
  };
}

describe('Contextual Workbench Guidance & 3D Chemical VFX State Detectors', () => {
  it('diagnoses cold concentrated acid passivation on Fe/Al and clears once heated', () => {
    const coldPassivated = makeVessel({
      temperature_c: 24,
      substances: ['Fe', 'HNO3 (conc)'],
      contents: [
        { formula: 'Fe', phase: 's', moles: 0.02, mass_g: 1.12 },
        { formula: 'HNO3 (conc)', phase: 'aq', moles: 0.1, mass_g: 6.3 },
      ],
    });
    const coldHints = diagnoseWorkbenchGuidance({ v1: coldPassivated }, {}, 'vi');
    expect(coldHints).toHaveLength(1);
    expect(coldHints[0].kind).toBe('passivation');
    expect(coldHints[0].title).toContain('thụ động hóa');

    const hotActive = makeVessel({ ...coldPassivated, temperature_c: 60 });
    expect(diagnoseWorkbenchGuidance({ v1: hotActive }, {}, 'vi')).toHaveLength(0);
  });

  it('diagnoses heat-gated Cu + conc. H2SO4, H2O2 catalyst hint, and 2-layer extraction hint', () => {
    const cuAcid = makeVessel({
      id: 'cu1',
      temperature_c: 25,
      substances: ['Cu', 'H2SO4 (conc)'],
      contents: [
        { formula: 'Cu', phase: 's', moles: 0.01, mass_g: 0.64 },
        { formula: 'H2SO4 (conc)', phase: 'aq', moles: 0.08, mass_g: 7.84 },
      ],
    });
    const h2o2Alone = makeVessel({
      id: 'h2o2',
      substances: ['H2O2'],
      contents: [{ formula: 'H2O2', phase: 'aq', moles: 0.02, mass_g: 0.68 }],
    });
    const twoLayerIodine = makeVessel({
      id: 'ext',
      immiscibleOrganicVolume_ml: 15,
      substances: ['I2', 'C6H14', 'H2O'],
      contents: [{ formula: 'I2', phase: 'aq', moles: 0.002, mass_g: 0.5 }],
    });

    const hints = diagnoseWorkbenchGuidance(
      { cu1: cuAcid, h2o2: h2o2Alone, ext: twoLayerIodine },
      {},
      'vi'
    );
    expect(hints.map(h => h.kind)).toEqual([
      'heat_required',
      'catalyst_hint',
      'extraction_hint',
    ]);
    expect(hints.find(h => h.vesselId === 'h2o2')?.suggestChemical).toBe('MnO2');
  });

  it('detects Noyes–Whitney dissolution plumes, unsealed NO -> NO2 mouth oxidation, and passivation sheen', () => {
    const wetCrystal = makeVessel({
      volume_ml: 40,
      contents: [{ formula: 'KMnO4', phase: 's', moles: 0.003, mass_g: 0.47 }],
    });
    const dryCrystal = makeVessel({
      volume_ml: 0,
      contents: [{ formula: 'KMnO4', phase: 's', moles: 0.003, mass_g: 0.47 }],
    });
    expect(detectDissolutionPlumeState(wetCrystal).active).toBe(true);
    expect(detectDissolutionPlumeState(wetCrystal).color).toBe('#7e22ce');
    expect(detectDissolutionPlumeState(dryCrystal).active).toBe(false);

    const openNoTube = makeVessel({
      isSealed: false,
      gasFlux: { generated_mol_s: { NO: 2e-4 }, escaped_mol_s: { NO: 2e-4 } } as any,
    });
    const sealedNoTube = makeVessel({ ...openNoTube, isSealed: true });
    expect(detectMouthNo2Oxidation(openNoTube).active).toBe(true);
    expect(detectMouthNo2Oxidation(sealedNoTube).active).toBe(false);

    expect(detectMouthNo2Oxidation(makeVessel({ lastReactionId: 'cu_hno3_dil' })).active).toBe(false);

    const coldAlConcH2so4 = makeVessel({
      temperature_c: 22,
      substances: ['Al', 'H2SO4 (conc)'],
      contents: [
        { formula: 'Al', phase: 's', moles: 0.02, mass_g: 0.54 },
        { formula: 'H2SO4 (conc)', phase: 'aq', moles: 0.1, mass_g: 9.8 },
      ],
    });
    expect(detectPassivationSheenState(coldAlConcH2so4, 0).active).toBe(true);
    expect(detectPassivationSheenState({ ...coldAlConcH2so4, temperature_c: 55 }, 0).active).toBe(false);
  });
});
