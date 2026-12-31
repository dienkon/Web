import { afterEach, describe, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { readComposition } from '../src/science/balance';
import { computeMolarMass } from '../src/engine/ledger';
import { getProgramById } from '../src/vfx/programs/library';
import { planStudioProgram } from '../src/engine/studioProgram';
import { sodiumMetalMass } from '../src/science/sodiumWater';
import type { VesselState } from '../src/types/chemistry';

const original = useAppStore.getState();
afterEach(() => useAppStore.setState(original, true));

function emptyBeaker(id = 'b1', capacity_ml = 250): VesselState {
  return {
    id,
    name: `Beaker ${id}`,
    type: 'beaker',
    capacity_ml,
    position: [0, -0.135, 0],
    rotationY: 0,
    isLocked: false,
    contents: [],
    substances: [],
    volume_ml: 0,
    volume: 0,
    mass_g: 0,
    temperature_c: 25,
    ph: 7,
    hasGas: false,
    hasPrecipitate: false,
    isBoiling: false,
  };
}

function resetBench(vessels: Record<string, VesselState>) {
  useAppStore.setState({
    vessels,
    vesselIds: Object.keys(vessels),
    burners: {},
    activeKinetics: {},
    pendingReactions: {},
    dissolvingSubstances: {},
    inFlightPours: [],
    spills: {},
    pouringChemical: null,
    lastMixResult: null,
    isSimulationPaused: false,
    timeScale: 1,
  });
}

function totalElementMoles(v: VesselState, element: string): number {
  let sum = 0;
  for (const c of v.contents) {
    if (c.formula === 'Phenolphthalein') continue;
    const atoms = readComposition(c.formula).atoms;
    if (atoms[element]) sum += atoms[element] * c.moles;
  }
  for (const [formula, g] of Object.entries(v.escapedGas_g ?? {})) {
    const atoms = readComposition(formula).atoms;
    if (atoms[element]) sum += atoms[element] * (g / computeMolarMass(formula));
  }
  return sum;
}

describe('Adding new substances never resets an ongoing reaction', () => {
  it('Na + H2O at mid-progress + Phenolphthalein preserves startTime, progress, molten thermal reference, and turns pink', async () => {
    resetBench({ b1: emptyBeaker('b1') });
    const store = useAppStore.getState();
    await store.mixSubstances('b1', 'H2O', 60);
    await store.mixSubstances('b1', 'Na', 0.1);

    const started = useAppStore.getState().activeKinetics.b1;
    expect(started?.reactionId).toBe('na_h2o');
    const startTime = started.startTime;

    // Advance 3 seconds (~43% reacted)
    for (let i = 0; i < 60; i++) useAppStore.getState().tickSimulation(0.05);
    const mid = useAppStore.getState();
    const midProgress = mid.activeKinetics.b1.progress;
    const midNaMass = sodiumMetalMass(mid.vessels.b1);
    expect(midProgress).toBeGreaterThan(0.35);
    expect(midProgress).toBeLessThan(0.7);
    expect(midNaMass).toBeLessThan(0.07);

    // Drop Phenolphthalein while Na is skating & reacting
    await mid.mixSubstances('b1', 'Phenolphthalein', 0.2);

    const afterDrop = useAppStore.getState();
    const kinAfter = afterDrop.activeKinetics.b1;
    expect(kinAfter).toBeDefined();
    expect(kinAfter.reactionId).toBe('na_h2o');
    // Must NEVER reset startTime (no controller teleport!) or jump progress back to 0!
    expect(kinAfter.startTime).toBe(startTime);
    expect(kinAfter.progress).toBeCloseTo(midProgress, 8);
    expect(kinAfter.replayProgressBase).toBeCloseTo(midProgress, 8);
    // Thermal reference keeps original 0.1g Na so molten sphere never re-freezes!
    expect(kinAfter.surfaceReferenceMass_g).toBeCloseTo(0.1, 6);
    expect(afterDrop.vessels.b1.substances).toContain('Phenolphthalein');

    // Run to completion and verify exact Na conservation (0.1g total reacted -> NaOH)
    for (let i = 0; i < 160; i++) useAppStore.getState().tickSimulation(0.05);
    const done = useAppStore.getState();
    expect(done.activeKinetics.b1).toBeUndefined();
    expect(sodiumMetalMass(done.vessels.b1)).toBeCloseTo(0, 8);
    expect(totalElementMoles(done.vessels.b1, 'Na')).toBeCloseTo(0.1 / 22.99, 6);
  });

  it('Na + H2O at mid-progress + second Na piece smoothly adjusts progress without resetting to 0 or restoring old Na', async () => {
    resetBench({ b1: emptyBeaker('b1') });
    const store = useAppStore.getState();
    await store.mixSubstances('b1', 'H2O', 80);
    await store.mixSubstances('b1', 'Na', 0.1);
    const startTime = useAppStore.getState().activeKinetics.b1.startTime;

    for (let i = 0; i < 70; i++) useAppStore.getState().tickSimulation(0.05);
    const midProgress = useAppStore.getState().activeKinetics.b1.progress;
    expect(midProgress).toBeGreaterThan(0.4);

    // Drop a second 0.1g Na piece mid-reaction
    await useAppStore.getState().mixSubstances('b1', 'Na', 0.1);
    const after = useAppStore.getState().activeKinetics.b1;
    expect(after.startTime).toBe(startTime);
    // True cumulative progress ~ (0.05g done) / (0.20g total) = 0.25, strictly > 0!
    expect(after.progress).toBeGreaterThan(0.15);
    expect(after.progress).toBeLessThanOrEqual(midProgress + 1e-9);
    expect(after.replayProgressBase).toBeCloseTo(after.progress, 8);

    // Run to completion and verify exact conservation of both 0.1g pieces = 0.2g Na
    for (let i = 0; i < 300; i++) useAppStore.getState().tickSimulation(0.05);
    const done = useAppStore.getState();
    expect(done.activeKinetics.b1).toBeUndefined();
    expect(sodiumMetalMass(done.vessels.b1)).toBeCloseTo(0, 8);
    expect(totalElementMoles(done.vessels.b1, 'Na')).toBeCloseTo(0.2 / 22.99, 5);
  });

  it('progressive Fe + CuSO4 keeps running smoothly when H2O, NaCl, or extra CuSO4 is added (never hijacked or reset)', async () => {
    const base: VesselState = {
      ...emptyBeaker('b1'),
      volume_ml: 40,
      volume: 40 / 250,
      mass_g: 42,
      liquidColor: '#2563eb',
      substances: ['H2O', 'CuSO4', 'Fe (nail)'],
      contents: [
        { formula: 'H2O', phase: 'l', mass_g: 38.4, moles: 38.4 / 18.015 },
        { formula: 'CuSO4', phase: 'aq', mass_g: 2.6, moles: 2.6 / 159.609 },
        { formula: 'Fe (nail)', phase: 's', mass_g: 1.0, moles: 1.0 / 55.845 },
      ],
    };
    const program = getProgramById('fe_cuso4')!;
    const plan = planStudioProgram(program, base, 'vi');
    expect(plan.kinetics).toBeDefined();
    resetBench({ b1: base });
    useAppStore.setState({ activeKinetics: { b1: plan.kinetics! } });
    const startTime = plan.kinetics!.startTime;

    for (let i = 0; i < 160; i++) useAppStore.getState().tickSimulation(0.05);
    const midKin = useAppStore.getState().activeKinetics.b1;
    expect(midKin.progress).toBeGreaterThan(0.15);
    const midProgress = midKin.progress;

    // Adding H2O or NaCl (spectator) must NOT delete activeKinetics or reset progress!
    await useAppStore.getState().mixSubstances('b1', 'H2O', 10);
    const afterWater = useAppStore.getState().activeKinetics.b1;
    expect(afterWater).toBeDefined();
    expect(afterWater.program?.id).toBe('fe_cuso4');
    expect(afterWater.startTime).toBe(startTime);
    expect(afterWater.progress).toBeCloseTo(midProgress, 8);

    await useAppStore.getState().mixSubstances('b1', 'NaCl', 1);
    const afterSalt = useAppStore.getState().activeKinetics.b1;
    expect(afterSalt).toBeDefined();
    expect(afterSalt.program?.id).toBe('fe_cuso4');
    expect(afterSalt.startTime).toBe(startTime);
    expect(afterSalt.progress).toBeCloseTo(midProgress, 8);

    // Adding extra CuSO4 must keep progressive program (NOT get hijacked by instantaneous solver!)
    await useAppStore.getState().mixSubstances('b1', 'CuSO4', 10);
    const afterMoreCu = useAppStore.getState().activeKinetics.b1;
    expect(afterMoreCu).toBeDefined();
    expect(afterMoreCu.program?.id).toBe('fe_cuso4');
    expect(afterMoreCu.startTime).toBe(startTime);
    expect(afterMoreCu.progress).toBeGreaterThan(0.1);
  });

  it('Zn + HCl animated multi-slice pour never resets progress to 0 or cuts off gas between slices', async () => {
    resetBench({ b1: emptyBeaker('b1') });
    await useAppStore.getState().mixSubstances('b1', 'Zn', 0.2);

    // Simulate multi-slice animated pour of HCl onto Zn with simulation ticks between slices
    useAppStore.getState().triggerPour('HCl', 'b1', 20);
    const doseId = useAppStore.getState().pouringChemical!.id;
    await useAppStore.getState().advancePourContact(doseId, 0.25);
    const firstKin = useAppStore.getState().activeKinetics.b1;
    expect(firstKin?.reactionId).toBe('zn_hcl');
    const startTime = firstKin.startTime;

    for (let i = 0; i < 20; i++) useAppStore.getState().tickSimulation(0.05);
    expect(useAppStore.getState().vessels.b1.hasGas).toBe(true);
    const progBeforeSlice2 = useAppStore.getState().activeKinetics.b1.progress;
    expect(progBeforeSlice2).toBeGreaterThan(0);

    await useAppStore.getState().advancePourContact(doseId, 0.5);
    const afterSlice2 = useAppStore.getState();
    expect(afterSlice2.activeKinetics.b1.startTime).toBe(startTime);
    expect(afterSlice2.activeKinetics.b1.progress).toBeGreaterThan(0);
    expect(afterSlice2.vessels.b1.hasGas).toBe(true);

    await useAppStore.getState().advancePourContact(doseId, 1.0);
    useAppStore.getState().clearPour(doseId);
    expect(useAppStore.getState().activeKinetics.b1.startTime).toBe(startTime);
    expect(useAppStore.getState().activeKinetics.b1.progress).toBeGreaterThan(0);
  });

  it('non-program reaction (FeSO4 + NaOH) stays alive when H2O is added mid-animation and preserves precipitate after completion', async () => {
    resetBench({ b1: emptyBeaker('b1') });
    await useAppStore.getState().mixSubstances('b1', 'FeSO4', 20);
    await useAppStore.getState().mixSubstances('b1', 'NaOH', 20);

    const started = useAppStore.getState().activeKinetics.b1;
    expect(started).toBeDefined();
    const startTime = started.startTime;

    for (let i = 0; i < 20; i++) useAppStore.getState().tickSimulation(0.05);
    const midProg = useAppStore.getState().activeKinetics.b1.progress;
    expect(midProg).toBeGreaterThan(0.1);

    // Add H2O while precipitate animation is still running
    await useAppStore.getState().mixSubstances('b1', 'H2O', 15);
    const after = useAppStore.getState();
    expect(after.activeKinetics.b1).toBeDefined();
    expect(after.activeKinetics.b1.startTime).toBe(startTime);
    expect(after.activeKinetics.b1.progress).toBeCloseTo(midProg, 8);
    expect(after.lastMixResult).not.toBeNull();
    expect(after.vessels.b1.hasPrecipitate).toBe(true);

    // Let reaction finish, then add H2O: must NOT re-trigger completed reaction or wipe precipitate
    for (let i = 0; i < 120; i++) useAppStore.getState().tickSimulation(0.05);
    expect(useAppStore.getState().activeKinetics.b1).toBeUndefined();
    await useAppStore.getState().mixSubstances('b1', 'H2O', 10);
    expect(useAppStore.getState().activeKinetics.b1).toBeUndefined();
    expect(useAppStore.getState().vessels.b1.hasPrecipitate).toBe(true);
  });

  it('pouring water from a second beaker into a reacting beaker preserves the ongoing reaction', async () => {
    const waterBeaker: VesselState = {
      ...emptyBeaker('b2'),
      volume_ml: 40,
      volume: 40 / 250,
      mass_g: 40,
      liquidColor: '#e0f2fe',
      substances: ['H2O'],
      contents: [{ formula: 'H2O', phase: 'l', mass_g: 40, moles: 40 / 18.015 }],
    };
    resetBench({ b1: emptyBeaker('b1'), b2: waterBeaker });
    await useAppStore.getState().mixSubstances('b1', 'H2O', 40);
    await useAppStore.getState().mixSubstances('b1', 'Na', 0.1);
    const startTime = useAppStore.getState().activeKinetics.b1.startTime;

    for (let i = 0; i < 40; i++) useAppStore.getState().tickSimulation(0.05);
    const midProg = useAppStore.getState().activeKinetics.b1.progress;
    expect(midProg).toBeGreaterThan(0.2);

    // Pour 10 mL of water from b2 into reacting b1
    useAppStore.getState().transferLiquidContinuous('b2', 'b1', 10);
    const after = useAppStore.getState();
    expect(after.activeKinetics.b1).toBeDefined();
    expect(after.activeKinetics.b1.startTime).toBe(startTime);
    expect(after.activeKinetics.b1.progress).toBeCloseTo(midProg, 8);
  });
});
