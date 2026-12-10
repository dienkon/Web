import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resolveBurnerChemicalReaction,
  advanceBurnerReaction,
  sampleBurnerReactionEnvelope,
  getFlameCatalogHighlight,
  QUICK_FLAME_SAMPLES,
} from '../src/engine/burnerFlameReactions';
import { useLabSkillsStore, getLabRank, FLAME_ATLAS_ENTRIES } from '../src/engine/labSkills';
import { CHEMICAL_DATABASE } from '../src/data/chemicals';
import { useAppStore } from '../src/store/useAppStore';
import { burnerHeatingWeight } from '../src/engine/burnerEnergy';
import { handleLabKeyDown } from '../src/input/KeyMap';
import { vfxBus } from '../src/vfx/bus';
import type { BurnerState, VesselState } from '../src/types/chemistry';

const makeBurner = (id = 'burner_test', patch: Partial<BurnerState> = {}): BurnerState => ({
  id,
  position: [-5, -1.175, 2.5],
  isOn: true,
  intensity: 3,
  flameState: 'MEDIUM_FLAME',
  fuelLevel_ml: 100,
  maxFuel_ml: 150,
  heatRadius: 1.8,
  tempOutput_c: 455,
  ...patch,
});

const makeVessel = (id = 'beaker_test', patch: Partial<VesselState> = {}): VesselState => ({
  id,
  name: 'Cốc 100 mL',
  type: 'beaker',
  position: [0, -0.45, 0],
  rotationY: 0,
  capacity_ml: 100,
  isLocked: false,
  volume_ml: 30,
  volume: 0.3,
  mass_g: 30,
  contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }],
  substances: ['H2O'],
  temperature_c: 25,
  ph: 7,
  hasPrecipitate: false,
  hasGas: false,
  isBoiling: false,
  ...patch,
});

const originalAppState = useAppStore.getState();

describe('Alcohol burner flame reactions, controls & lab skills', () => {
  beforeEach(() => {
    useLabSkillsStore.getState().resetSkills();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    useAppStore.setState(originalAppState, true);
    useLabSkillsStore.getState().resetSkills();
  });

  it('resolves every chemical in CHEMICAL_DATABASE cleanly for both lit and unlit burners', () => {
    expect(CHEMICAL_DATABASE.length).toBeGreaterThan(80);
    for (const chem of CHEMICAL_DATABASE) {
      const litSpec = resolveBurnerChemicalReaction(chem.formula, true, 100, 150);
      expect(litSpec.primaryColor).toMatch(/^#[0-9a-f]{6}$/i);
      expect(litSpec.secondaryColor).toMatch(/^#[0-9a-f]{6}$/i);
      expect(litSpec.duration_s).toBeGreaterThan(0);
      expect(litSpec.duration_s).toBeLessThanOrEqual(15);
      expect(litSpec.equation.length).toBeGreaterThan(3);
      expect(litSpec.name_vi.length).toBeGreaterThan(3);
      expect(litSpec.name_en.length).toBeGreaterThan(3);

      const unlitSpec = resolveBurnerChemicalReaction(chem.formula, false, 80, 150);
      expect(['refuel_safe', 'prime_unlit']).toContain(unlitSpec.kind);
    }
  });

  it('classifies key flame tests, pyrotechnic metals, sublimation, and dangerous flammable surges accurately', () => {
    const na = resolveBurnerChemicalReaction('NaCl', true);
    expect(na.kind).toBe('flame_test');
    expect(na.flameTestElement).toBe('Na');
    expect(na.cobaltBehavior).toBe('masked');
    expect(na.spectralLines_nm).toContain(589.0);

    const k = resolveBurnerChemicalReaction('KI', true);
    expect(k.kind).toBe('flame_test');
    expect(k.flameTestElement).toBe('K');
    expect(k.cobaltBehavior).toBe('enhanced');

    const cu = resolveBurnerChemicalReaction('CuCl2', true);
    expect(cu.kind).toBe('flame_test');
    expect(cu.flameTestElement).toBe('Cu');

    const ca = resolveBurnerChemicalReaction('CaCl2', true);
    expect(ca.flameTestElement).toBe('Ca');

    const ba = resolveBurnerChemicalReaction('BaCl2', true);
    expect(ba.flameTestElement).toBe('Ba');

    const mg = resolveBurnerChemicalReaction('Mg (ribbon)', true);
    expect(mg.kind).toBe('combustion_sparks');
    expect(mg.peakTemp_c).toBeGreaterThanOrEqual(3000);
    expect(mg.flashIntensity).toBeGreaterThan(3);
    expect(mg.smokeDensity).toBeGreaterThan(0.8);
    expect(mg.isDangerous).toBe(true);

    const fe = resolveBurnerChemicalReaction('Fe (filings)', true);
    expect(fe.kind).toBe('combustion_sparks');
    expect(fe.sparkCount).toBeGreaterThanOrEqual(40);

    const sulfur = resolveBurnerChemicalReaction('S', true);
    expect(sulfur.kind).toBe('gas_sublimation');
    expect(sulfur.primaryColor).toBe('#3b82f6');
    expect(sulfur.isDangerous).toBe(true);

    const iodine = resolveBurnerChemicalReaction('I2 (solid)', true);
    expect(iodine.kind).toBe('gas_sublimation');
    expect(iodine.smokeColor).toBe('#9333ea');

    const ethanolLit = resolveBurnerChemicalReaction('C2H5OH', true);
    expect(ethanolLit.kind).toBe('flammable_surge');
    expect(ethanolLit.isDangerous).toBe(true);
    expect(ethanolLit.flareBoost).toBeGreaterThan(2.0);

    const water = resolveBurnerChemicalReaction('H2O', true);
    expect(water.kind).toBe('steam_quench');
    expect(water.flareBoost).toBeLessThan(1.0);
  });

  it('provides catalog flame highlights and quick flame samples', () => {
    expect(getFlameCatalogHighlight('CuSO4')?.category).toBe('emission');
    expect(getFlameCatalogHighlight('Mg')?.category).toBe('sparks');
    expect(getFlameCatalogHighlight('I2 (solid)')?.category).toBe('sublimation');
    expect(getFlameCatalogHighlight('C2H5OH')?.category).toBe('flammable');
    expect(getFlameCatalogHighlight('H2O')).toBeNull();
    expect(QUICK_FLAME_SAMPLES.length).toBeGreaterThanOrEqual(8);
  });

  it('envelopes and expires active burner reactions deterministically', () => {
    const spec = resolveBurnerChemicalReaction('CuSO4', true);
    const active = { ...spec, startedAt_ms: 0, elapsed_s: 0 };
    expect(sampleBurnerReactionEnvelope(active)).toBe(0);

    const mid = advanceBurnerReaction(active, 1.0)!;
    expect(sampleBurnerReactionEnvelope(mid)).toBe(1);

    const nearEnd = advanceBurnerReaction(mid, spec.duration_s - 1.2)!;
    expect(sampleBurnerReactionEnvelope(nearEnd)).toBeGreaterThan(0);
    expect(sampleBurnerReactionEnvelope(nearEnd)).toBeLessThan(1);

    expect(advanceBurnerReaction(nearEnd, 1.0)).toBeUndefined();
  });

  it('handles dropping chemicals onto unlit burner (safe refuel & priming -> auto-reaction on ignition)', () => {
    useAppStore.setState({
      burners: { b1: makeBurner('b1', { isOn: false, fuelLevel_ml: 40, flameState: 'UNLIT', tempOutput_c: 25 }) },
      burnerIds: ['b1'],
      vessels: {},
      vesselIds: [],
      isSimulationPaused: false,
      timeScale: 1,
    });

    // Dropping ethanol onto unlit burner safely refuels
    const refuelSpec = useAppStore.getState().applyChemicalToBurner('b1', 'C2H5OH');
    expect(refuelSpec?.kind).toBe('refuel_safe');
    expect(useAppStore.getState().burners.b1.fuelLevel_ml).toBeCloseTo(85, 6);
    expect(useAppStore.getState().burners.b1.isOn).toBe(false);
    expect(useLabSkillsStore.getState().unlockedBadges).toContain('safe_refuel');

    // Dropping Mg onto unlit burner primes it
    const primeSpec = useAppStore.getState().applyChemicalToBurner('b1', 'Mg (ribbon)');
    expect(primeSpec?.kind).toBe('prime_unlit');
    expect(useAppStore.getState().burners.b1.primedChemical).toBe('Mg (ribbon)');

    // Igniting the burner immediately triggers the primed Mg combustion reaction
    useAppStore.getState().toggleBurner('b1');
    const lit = useAppStore.getState().burners.b1;
    expect(lit.isOn).toBe(true);
    expect(lit.primedChemical).toBeUndefined();
    expect(lit.activeReaction?.id).toBe('combustion_mg');
    expect(useLabSkillsStore.getState().discoveredFlames).toContain('Mg');
    expect(useLabSkillsStore.getState().unlockedBadges).toContain('pyro_scientist');
  });

  it('blocks refueling while lit and safely refills after snuffing', () => {
    useAppStore.setState({
      burners: { b1: makeBurner('b1', { isOn: true, fuelLevel_ml: 50 }) },
      burnerIds: ['b1'],
      vessels: {},
      vesselIds: [],
    });

    expect(useAppStore.getState().refillBurner('b1', 60)).toBe(false);
    expect(useAppStore.getState().burners.b1.fuelLevel_ml).toBe(50);

    // Snuff the burner, then refuel safely
    useAppStore.getState().toggleBurner('b1');
    expect(useAppStore.getState().burners.b1.isOn).toBe(false);
    expect(useAppStore.getState().refillBurner('b1', 60)).toBe(true);
    expect(useAppStore.getState().burners.b1.fuelLevel_ml).toBe(110);
  });

  it('syncs flame reactions with simulation clock, pause, VFX events, and snuff clearing', () => {
    useAppStore.setState({
      burners: { b1: makeBurner('b1', { isOn: true, fuelLevel_ml: 90 }) },
      burnerIds: ['b1'],
      vessels: {},
      vesselIds: [],
      isSimulationPaused: false,
      timeScale: 2,
    });

    const events: string[] = [];
    const offDrop = vfxBus.on('burner:drop', () => events.push('drop'));
    const offRxn = vfxBus.on('burner:reaction', () => events.push('reaction'));
    const offSnuff = vfxBus.on('burner:snuff', () => events.push('snuff'));

    try {
      const spec = useAppStore.getState().applyChemicalToBurner('b1', 'CuSO4');
      expect(spec?.flameTestElement).toBe('Cu');
      expect(events).toEqual(['drop', 'reaction']);
      expect(useAppStore.getState().burners.b1.flameEmission?.element).toBe('Cu');

      // Advance while paused -> does not age
      useAppStore.setState({ isSimulationPaused: true });
      useAppStore.getState().tickSimulation(0.1);
      expect(useAppStore.getState().burners.b1.activeReaction?.elapsed_s).toBe(0);

      // Resume at 2x speed -> ages by 0.2s per 0.1s tick
      useAppStore.setState({ isSimulationPaused: false });
      useAppStore.getState().tickSimulation(0.1);
      expect(useAppStore.getState().burners.b1.activeReaction?.elapsed_s).toBeCloseTo(0.2, 6);

      // Snuffing clears both activeReaction & flameEmission
      useAppStore.getState().toggleBurner('b1');
      expect(useAppStore.getState().burners.b1.activeReaction).toBeUndefined();
      expect(useAppStore.getState().burners.b1.flameEmission).toBeUndefined();
      expect(events).toContain('snuff');
    } finally {
      offDrop();
      offRxn();
      offSnuff();
    }
  });

  it('supports placing and removing vessels on the alcohol burner tripod in one click', () => {
    const b1 = makeBurner('b1', { position: [-4, -1.175, 2] });
    const v1 = makeVessel('v1');
    const v2 = makeVessel('v2', { position: [2, -0.45, 0] });
    useAppStore.setState({
      burners: { b1 },
      burnerIds: ['b1'],
      vessels: { v1, v2 },
      vesselIds: ['v1', 'v2'],
    });

    expect(useAppStore.getState().placeVesselOnBurner('v1', 'b1')).toBe(true);
    const placedV1 = useAppStore.getState().vessels.v1;
    expect(placedV1.position[0]).toBeCloseTo(-4, 6);
    expect(placedV1.position[2]).toBeCloseTo(2, 6);
    expect(burnerHeatingWeight(b1, placedV1)).toBe(1);

    // Second vessel cannot occupy same tripod simultaneously
    expect(useAppStore.getState().placeVesselOnBurner('v2', 'b1')).toBe(false);

    // Calling again removes v1 safely back to bench
    expect(useAppStore.getState().placeVesselOnBurner('v1', 'b1')).toBe(true);
    expect(burnerHeatingWeight(b1, useAppStore.getState().vessels.v1)).toBeLessThan(1);
  });

  it('wires keyboard shortcuts B, [, ], and C cleanly and unlocks Cobalt Optics + Flame Atlas skills', () => {
    useAppStore.setState({
      burners: { b1: makeBurner('b1', { isOn: false, intensity: 3 }) },
      burnerIds: ['b1'],
      selectedBurnerId: 'b1',
      cobaltGlassActive: false,
      vessels: {},
      vesselIds: [],
    });

    // B ignites burner
    expect(handleLabKeyDown({ key: 'b', target: null } as unknown as KeyboardEvent)).toBe(true);
    expect(useAppStore.getState().burners.b1.isOn).toBe(true);

    // ] raises wick, [ lowers wick
    expect(handleLabKeyDown({ key: ']', target: null } as unknown as KeyboardEvent)).toBe(true);
    expect(useAppStore.getState().burners.b1.intensity).toBe(4);
    expect(handleLabKeyDown({ key: '[', target: null } as unknown as KeyboardEvent)).toBe(true);
    expect(useAppStore.getState().burners.b1.intensity).toBe(3);

    // Trigger K+ flame test, then press C for Cobalt Glass -> unlocks Cobalt Optics badge
    useAppStore.getState().applyChemicalToBurner('b1', 'KI', { source: 'spatula' });
    expect(handleLabKeyDown({ key: 'c', target: null } as unknown as KeyboardEvent)).toBe(true);
    expect(useAppStore.getState().cobaltGlassActive).toBe(true);
    expect(useLabSkillsStore.getState().unlockedBadges).toContain('cobalt_optician');
    expect(useLabSkillsStore.getState().unlockedBadges).toContain('spatula_pro');

    // Discover 4 distinct flame-test ions -> unlocks spectrum_hunter
    for (const chem of ['NaCl', 'CuSO4', 'CaCl2']) {
      useAppStore.getState().applyChemicalToBurner('b1', chem);
    }
    expect(useLabSkillsStore.getState().unlockedBadges).toContain('spectrum_hunter');
    const totalXp = Object.values(useLabSkillsStore.getState().xp).reduce((a, b) => a + b, 0);
    expect(getLabRank(totalXp).level).toBeGreaterThanOrEqual(2);
    expect(FLAME_ATLAS_ENTRIES.length).toBe(10);
  });
});
