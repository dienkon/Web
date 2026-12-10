import { afterEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { clearHistory, getHistoryList, pushHistorySnapshot } from '../src/store/persistence';
import { computeMolarMass } from '../src/engine/ledger';
import {
  computeSubstanceOpticalSignature,
  isAmberReagentBottle,
  resolveContactPlumeColor,
  resolveReactionAcousticStyle,
} from '../src/vfx/substanceReactionEffects';
import { detectDissolutionPlumeState } from '../src/components/three/DissolutionPlumeLayer';
import type { ActiveKineticsState } from '../src/store/useAppStore';
import type { VesselState } from '../src/types/chemistry';

const initialStore = useAppStore.getState();

afterEach(() => {
  useAppStore.setState(initialStore, true);
  clearHistory();
});

const row = (formula: string, mass_g: number, phase: string) => ({
  formula,
  mass_g,
  phase,
  moles: mass_g / computeMolarMass(formula),
});

function makeVessel(patch: Partial<VesselState> = {}): VesselState {
  return {
    id: 'beaker_test',
    name: 'Test Beaker',
    type: 'beaker',
    capacity_ml: 250,
    position: [0, -0.135, 0],
    rotationY: 0,
    isLocked: false,
    contents: [row('H2O', 50, 'l')],
    substances: ['H2O'],
    volume_ml: 50,
    volume: 0.2,
    mass_g: 50,
    ph: 7,
    temperature_c: 25,
    hasGas: false,
    hasPrecipitate: false,
    isBoiling: false,
    ...patch,
  };
}

describe('Dosing smoothness, history coalescing & contact plume targeting', () => {
  it('coalesces a multi-slice animated stock pour into a single undo entry while keeping exact volume & moles', async () => {
    clearHistory();
    const v = makeVessel({ volume_ml: 0, volume: 0, mass_g: 0, contents: [], substances: [] });
    useAppStore.setState({
      vessels: { [v.id]: v },
      vesselIds: [v.id],
      burners: {},
      burnerIds: [],
      activeKinetics: {},
      pendingReactions: {},
      pouringChemical: null,
      isSimulationPaused: false,
      timeScale: 1,
      spills: {},
    });
    pushHistorySnapshot('RESET', useAppStore.getState().vessels, {}, 'Before pour', 'Trước khi rót');
    const historyCountBefore = getHistoryList().length;

    useAppStore.getState().triggerPour('NaOH', v.id, 20);
    const doseId = useAppStore.getState().pouringChemical!.id;
    for (let i = 1; i <= 25; i++) {
      await useAppStore.getState().advancePourContact(doseId, i / 25);
    }
    useAppStore.getState().clearPour(doseId);

    const afterVessel = useAppStore.getState().vessels[v.id];
    expect(afterVessel.volume_ml).toBeCloseTo(20, 9);
    const naohMoles = afterVessel.contents.filter(c => c.formula === 'NaOH').reduce((s, c) => s + c.moles, 0);
    expect(naohMoles).toBeCloseTo(0.02, 10);

    // Entire 25-slice stream must coalesce to exactly ONE new undo entry!
    expect(getHistoryList().length).toBe(historyCountBefore + 1);

    // Pressing Undo cleanly restores the empty vessel before the pour
    useAppStore.getState().undo();
    expect(useAppStore.getState().vessels[v.id].volume_ml).toBeCloseTo(0, 9);
  });

  it('places recentPourContact at the actual liquid surface Y with nascent reaction color', async () => {
    const v = makeVessel({
      contents: [row('H2O', 50, 'l'), row('FeCl3', 0.8, 'aq')],
      substances: ['H2O', 'FeCl3'],
      liquidColor: '#f59e0b',
    });
    useAppStore.setState({
      vessels: { [v.id]: v },
      vesselIds: [v.id],
      burners: {},
      activeKinetics: {},
      pendingReactions: {},
      pouringChemical: null,
      isSimulationPaused: false,
      timeScale: 1,
      spills: {},
    });
    await useAppStore.getState().mixSubstances(v.id, 'KSCN', 10);
    const updated = useAppStore.getState().vessels[v.id];
    expect(updated.recentPourContact).toBeDefined();
    expect(updated.recentPourContact!.color).toBe('#881337');
    expect(updated.recentPourContact!.remaining_s).toBeGreaterThan(1.0);
  });
});

describe('Per-substance reaction contact plume colors & amber reagent bottles', () => {
  it('resolves realistic nascent plume colors even when colourless reagents meet reactive vessels', () => {
    const fecl3Vessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('FeCl3', 0.5, 'aq')], substances: ['H2O', 'FeCl3'] });
    expect(resolveContactPlumeColor('KSCN', fecl3Vessel, '#ffffff')).toBe('#881337');

    const phenVessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('Phenolphthalein', 0.01, 'aq')], substances: ['H2O', 'Phenolphthalein'], ph: 7 });
    expect(resolveContactPlumeColor('NaOH', phenVessel, '#ffffff')).toBe('#ec4899');

    const basicVessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('NaOH', 0.5, 'aq')], substances: ['H2O', 'NaOH'], ph: 13 });
    expect(resolveContactPlumeColor('Phenolphthalein', basicVessel, '#f8fafc')).toBe('#ec4899');

    const pbVessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('Pb(NO3)2', 0.5, 'aq')], substances: ['H2O', 'Pb(NO3)2'] });
    expect(resolveContactPlumeColor('KI', pbVessel, '#ffffff')).toBe('#facc15');

    const cuVessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('CuSO4', 0.5, 'aq')], substances: ['H2O', 'CuSO4'] });
    expect(resolveContactPlumeColor('NH3', cuVessel, '#ffffff')).toBe('#1d4ed8');
    expect(resolveContactPlumeColor('NaOH', cuVessel, '#ffffff')).toBe('#38bdf8');

    const starchVessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('Starch', 0.1, 'aq')], substances: ['H2O', 'Starch'] });
    expect(resolveContactPlumeColor('I2', starchVessel, '#b45309')).toBe('#1e1b4b');

    const dichromateVessel = makeVessel({ contents: [row('H2O', 40, 'l'), row('K2Cr2O7', 0.3, 'aq')], substances: ['H2O', 'K2Cr2O7'] });
    expect(resolveContactPlumeColor('NaOH', dichromateVessel, '#ffffff')).toBe('#facc15');
  });

  it('identifies UV-sensitive stock reagents for amber reagent bottles', () => {
    expect(isAmberReagentBottle('AgNO3')).toBe(true);
    expect(isAmberReagentBottle('HNO3 (conc)')).toBe(true);
    expect(isAmberReagentBottle('KMnO4')).toBe(true);
    expect(isAmberReagentBottle('H2O2 (30%)')).toBe(true);
    expect(isAmberReagentBottle('H2O')).toBe(false);
    expect(isAmberReagentBottle('NaOH')).toBe(false);
  });
});

describe('Per-substance optical signatures, Schlieren/Tyndall channels, glints, effervescence & thermal sheaths', () => {
  it('activates Tyndall opalescence for colloidal sulfur and photodarkening boost for AgCl', () => {
    const sulfurVessel = makeVessel({
      contents: [row('H2O', 50, 'l'), row('S', 0.2, 's')],
      substances: ['H2O', 'S'],
      hasPrecipitate: true,
      precipitateSubstance: 'S',
    });
    const sulfurSig = computeSubstanceOpticalSignature(sulfurVessel);
    expect(sulfurSig.channels.tyndallOpalescence).toBeGreaterThan(0.8);

    const agclVessel = makeVessel({
      contents: [row('H2O', 50, 'l'), row('AgCl', 0.3, 's')],
      substances: ['H2O', 'AgCl'],
      hasPrecipitate: true,
      precipitateSubstance: 'AgCl',
    });
    const agclSig = computeSubstanceOpticalSignature(agclVessel);
    expect(agclSig.channels.photodarkeningBoost).toBeGreaterThan(0.3);
    expect(agclSig.channels.tyndallOpalescence).toBeGreaterThan(0.4);
  });

  it('activates golden crystal glints and swirling plumes for PbI2 Golden Rain', () => {
    const pbi2Vessel = makeVessel({
      contents: [row('H2O', 60, 'l'), row('PbI2', 0.5, 's')],
      substances: ['H2O', 'PbI2'],
      hasPrecipitate: true,
      precipitateSubstance: 'PbI2',
      recentPourContact: { point: [0, 0, 0], remaining_s: 1.2, expiresAt_ms: Date.now() + 1200, color: '#facc15' },
    });
    const sig = computeSubstanceOpticalSignature(pbi2Vessel);
    expect(sig.crystalGlint.active).toBe(true);
    expect(sig.crystalGlint.color).toBe('#fde047');
    expect(sig.plumeRibbons.active).toBe(true);
    expect(sig.plumeRibbons.style).toBe('precipitate_cloud');
  });

  it('distinguishes surface-anchored effervescence styles per metal/solid reactant', () => {
    const mkKinetics = (reactionId: string): ActiveKineticsState => ({
      vesselId: 'beaker_test',
      reactionId,
      startTime: 1,
      duration: 5,
      progress: 0.35,
      reactionName: reactionId,
      equation: '',
      initialLiquidColor: '#ffffff',
      targetLiquidColor: '#ffffff',
      hasGas: true,
      hasPrecipitate: false,
      dissolvingReactants: [],
      targetTemp: 30,
    });

    const mgSig = computeSubstanceOpticalSignature(
      makeVessel({ contents: [row('H2O', 40, 'l'), row('HCl', 2, 'aq'), row('Mg', 0.5, 's')], substances: ['H2O', 'HCl', 'Mg'], hasGas: true }),
      mkKinetics('mg_hcl_gas'),
    );
    expect(mgSig.surfaceEffervescence.style).toBe('mg_violent');

    const znSig = computeSubstanceOpticalSignature(
      makeVessel({ contents: [row('H2O', 40, 'l'), row('HCl', 2, 'aq'), row('Zn', 1, 's')], substances: ['H2O', 'HCl', 'Zn'], hasGas: true }),
      mkKinetics('zn_hcl_gas'),
    );
    expect(znSig.surfaceEffervescence.style).toBe('zn_sparkle');

    const cuConcSig = computeSubstanceOpticalSignature(
      makeVessel({ contents: [row('H2O', 40, 'l'), row('HNO3 (conc)', 5, 'aq'), row('Cu', 1, 's')], substances: ['H2O', 'HNO3 (conc)', 'Cu'], hasGas: true }),
      mkKinetics('cu_hno3_conc'),
    );
    expect(cuConcSig.surfaceEffervescence.style).toBe('cu_nitric');
    expect(cuConcSig.surfaceEffervescence.haloTint).toBe('#059669');

    const h2o2Sig = computeSubstanceOpticalSignature(
      makeVessel({ contents: [row('H2O', 40, 'l'), row('H2O2', 5, 'aq'), row('MnO2', 0.3, 's')], substances: ['H2O', 'H2O2', 'MnO2'], hasGas: true }),
      mkKinetics('h2o2_mno2_decomposition'),
    );
    expect(h2o2Sig.surfaceEffervescence.style).toBe('catalytic_o2');
  });

  it('activates chilled dew sheath for NH4NO3 cooling, rime frost below 2 C, and exothermic haze above 52 C', () => {
    const chilled = makeVessel({
      contents: [row('H2O', 50, 'l'), row('NH4NO3', 5, 'aq')],
      substances: ['H2O', 'NH4NO3'],
      temperature_c: 8,
    });
    const chilledSig = computeSubstanceOpticalSignature(chilled);
    expect(chilledSig.thermalMist.mode).toBe('endothermic_chill');
    expect(chilledSig.thermalMist.dewCoverage).toBeGreaterThan(0.3);
    expect(chilledSig.thermalMist.frostCoverage).toBe(0);

    const freezing = makeVessel({ temperature_c: -4 });
    const frostSig = computeSubstanceOpticalSignature(freezing);
    expect(frostSig.thermalMist.mode).toBe('endothermic_chill');
    expect(frostSig.thermalMist.frostCoverage).toBeGreaterThan(0.3);

    const hotExothermic = makeVessel({ temperature_c: 76 });
    const hotSig = computeSubstanceOpticalSignature(hotExothermic);
    expect(hotSig.thermalMist.mode).toBe('exothermic_haze');
    expect(hotSig.channels.wallCondensationFilm).toBeGreaterThan(0.4);
  });

  it('detects Noyes-Whitney plumes for both chromophoric crystals and colorless Schlieren solutes', () => {
    const kmno4 = detectDissolutionPlumeState(
      makeVessel({ contents: [row('H2O', 50, 'l'), row('KMnO4 (solid)', 1.2, 's')], substances: ['H2O', 'KMnO4 (solid)'] }),
    );
    expect(kmno4.active).toBe(true);
    expect(kmno4.color).toBe('#7e22ce');
    expect(kmno4.schlierenOnly).toBeFalsy();

    const nh4no3 = detectDissolutionPlumeState(
      makeVessel({ contents: [row('H2O', 50, 'l'), row('NH4NO3', 2.0, 's')], substances: ['H2O', 'NH4NO3'] }),
    );
    expect(nh4no3.active).toBe(true);
    expect(nh4no3.schlierenOnly).toBe(true);
  });

  it('selects distinct per-substance reaction acoustic styles', () => {
    const emptyV = makeVessel();
    expect(resolveReactionAcousticStyle(emptyV, 'mg_hcl_gas', true, false)).toBe('vigorous_mg');
    expect(resolveReactionAcousticStyle(emptyV, 'h2o2_mno2_decomposition', true, false)).toBe('o2_catalytic');
    expect(resolveReactionAcousticStyle(emptyV, 'caco3_hcl_gas', true, false)).toBe('co2_foam');
    expect(resolveReactionAcousticStyle(emptyV, 'zn_hcl_gas', true, false)).toBe('fine_h2');
    expect(resolveReactionAcousticStyle(emptyV, 'fecl3_kscn_complex', false, false)).toBe('complex_swirl');
    expect(resolveReactionAcousticStyle(emptyV, 'golden_rain_pbi2', false, true)).toBe('precipitate_bloom');
  });
});
