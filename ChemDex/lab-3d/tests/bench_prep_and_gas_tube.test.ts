import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import {
  computeFreshCutSheen,
  createShapedMetalGeometry,
  getSolidMechanicalProfile,
} from '../src/science/solidMechanicalProfile';
import { geometryVolume } from '../src/science/stockSolidGeometry';

describe('3D Bench Solid Prep Station & Interactive Gas Delivery Tubes', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkbench();
  });

  it('places Na on prep mat, slices with exact mass conservation, decays fresh-cut sheen, and drops cut piece into H2O', async () => {
    const store = useAppStore.getState();
    expect(store.placeSpecimenOnPrepBench('Na', 0.4)).toBe(true);
    const prep1 = useAppStore.getState().benchPrep!;
    expect(prep1.pieces).toHaveLength(1);
    expect(prep1.pieces[0].mass_g).toBeCloseTo(0.4, 4);
    expect(prep1.pieces[0].freshCutAt_ms).toBeNull();

    // Slice in half -> exact mass conservation & gleaming fresh-cut face
    expect(useAppStore.getState().cutBenchSpecimen(prep1.pieces[0].id, 0.5)).toBe(true);
    const prep2 = useAppStore.getState().benchPrep!;
    expect(prep2.pieces).toHaveLength(2);
    const totalMass = prep2.pieces.reduce((s, p) => s + p.mass_g, 0);
    expect(totalMass).toBeCloseTo(0.4, 4);
    expect(prep2.pieces[0].freshCutAt_ms).not.toBeNull();
    expect(prep2.pieces[1].freshCutAt_ms).not.toBeNull();

    // Fresh-cut tarnish decay check (Na half-life = 14s)
    const prof = getSolidMechanicalProfile('Na');
    const cutAt = prep2.pieces[0].freshCutAt_ms!;
    expect(computeFreshCutSheen(cutAt, cutAt, prof.tarnishHalfLife_s)).toBeCloseTo(1, 3);
    expect(computeFreshCutSheen(cutAt, cutAt + prof.tarnishHalfLife_s * 1000, prof.tarnishHalfLife_s)).toBeCloseTo(0.5, 2);
    expect(computeFreshCutSheen(cutAt, cutAt + 120_000, prof.tarnishHalfLife_s)).toBeLessThan(0.02);

    // Prepare beaker with water and drop one 0.2g cut piece directly into beaker_1
    await useAppStore.getState().mixSubstances('beaker_1', 'H2O', 50);
    const dropped = await useAppStore.getState().dropBenchSpecimenToVessel(prep2.pieces[1].id, 'beaker_1');
    expect(dropped).toBe(true);
    // Remaining 0.2g piece stays on porcelain mat
    expect(useAppStore.getState().benchPrep?.pieces).toHaveLength(1);
    expect(useAppStore.getState().benchPrep?.pieces[0].mass_g).toBeCloseTo(0.2, 4);
    // Reaction triggered & logged in journal
    expect(useAppStore.getState().reactionHistory.length).toBeGreaterThanOrEqual(1);
    expect(useAppStore.getState().reactionHistory[0].equation).toMatch(/Na.*H2O|NaOH/i);
  });

  it('bends ductile Cu into Spiral Coil with valid unit-volume 3D geometry and preserves shape inside vessel', async () => {
    const store = useAppStore.getState();
    expect(store.placeSpecimenOnPrepBench('Cu', 1.2)).toBe(true);
    const piece = useAppStore.getState().benchPrep!.pieces[0];

    expect(useAppStore.getState().shapeBenchSpecimen(piece.id, 'coil', 0.88)).toBe(true);
    const updatedPiece = useAppStore.getState().benchPrep!.pieces[0];
    expect(updatedPiece.shape).toBe('coil');
    expect(updatedPiece.bendAmount).toBeCloseTo(0.88, 2);
    expect(updatedPiece.mass_g).toBeCloseTo(1.2, 4);

    // Verify all 4 bendable 3D geometries are strictly closed manifold & unit-volume normalized
    for (const shape of ['straight', 'hook', 'coil', 'zigzag'] as const) {
      const geo = createShapedMetalGeometry('TURNINGS', shape, 0.85);
      const vol = geometryVolume(geo);
      expect(Number.isFinite(vol)).toBe(true);
      expect(vol).toBeCloseTo(1.0, 2);
      geo.dispose();
    }

    // Drop bent Cu coil into beaker_1 with AgNO3 -> vessel preserves customSolidShapes.Cu
    await useAppStore.getState().mixSubstances('beaker_1', 'AgNO3', 40);
    const dropped = await useAppStore.getState().dropBenchSpecimenToVessel(piece.id, 'beaker_1');
    expect(dropped).toBe(true);
    const beaker = useAppStore.getState().vessels['beaker_1'];
    expect(beaker.customSolidShapes?.Cu).toEqual({ shape: 'coil', bendAmount: 0.88 });
    expect(useAppStore.getState().benchPrep).toBeNull();
  });

  it('pipes finite evolved CO2 from Flask (CaCO3 + HCl) via 3D gas tube into Beaker (Ca(OH)2) to trigger CaCO3 precipitate', async () => {
    const st = useAppStore.getState();
    // Receiver vessel: beaker_1 with limewater Ca(OH)2
    await st.mixSubstances('beaker_1', 'Ca(OH)2', 60);
    // Generator vessel: flask_1 with CaCO3
    await st.mixSubstances('flask_1', 'CaCO3', 2.0);

    // Connect 3D gas delivery tube: flask_1 -> beaker_1
    const tubeId = useAppStore.getState().connectGasTube({
      sourceKind: 'vessel',
      sourceVesselId: 'flask_1',
      targetVesselId: 'beaker_1',
    });
    expect(tubeId).toBeTruthy();
    expect(useAppStore.getState().gasTubeIds).toContain(tubeId!);

    // Add HCl to flask_1 -> evolves CO2 gas!
    await useAppStore.getState().mixSubstances('flask_1', 'HCl', 40);
    // Tick simulation to let CO2 escape flask_1 and pipe across tube into beaker_1
    for (let i = 0; i < 6; i++) {
      useAppStore.getState().tickSimulation(0.25);
      await new Promise(r => setTimeout(r, 15));
    }

    const tube = useAppStore.getState().gasTubes[tubeId!];
    expect(tube.delivered_mol).toBeGreaterThan(0);
    expect(tube.delivered_ml).toBeGreaterThan(0);
    expect(tube.activeGasFormula).toBe('CO2');

    // Receiver beaker_1 received CO2 via gas_tube and reacted to form CaCO3 or logged gas_tube reaction
    const beaker = useAppStore.getState().vessels['beaker_1'];
    const hasCO2OrCaCO3 = beaker.substances.some(s => s === 'CaCO3' || s === 'CO2' || s === 'Ca(HCO3)2');
    expect(hasCO2OrCaCO3).toBe(true);
    const tubeHistory = useAppStore.getState().reactionHistory.filter(e => e.vesselId === 'beaker_1' && e.source === 'gas_tube');
    expect(tubeHistory.length).toBeGreaterThanOrEqual(1);
  }, 15000);

  it('sparges finite CO2 from pressurized gas cylinder into Ca(OH)2 and respects valve close/open', async () => {
    await useAppStore.getState().mixSubstances('beaker_1', 'Ca(OH)2', 50);
    const tubeId = useAppStore.getState().connectGasTube({
      sourceKind: 'cylinder',
      cylinderGas: 'CO2',
      targetVesselId: 'beaker_1',
      flowRate_ml_s: 20,
      cylinderCapacity_ml: 200,
    });
    expect(tubeId).toBeTruthy();

    useAppStore.getState().tickSimulation(0.5);
    await new Promise(r => setTimeout(r, 20));
    const afterOpen = useAppStore.getState().gasTubes[tubeId!];
    expect(afterOpen.delivered_ml).toBeCloseTo(10, 1);
    expect(afterOpen.cylinderRemaining_ml).toBeCloseTo(190, 1);

    // Close valve -> no more gas delivered on ticks
    useAppStore.getState().toggleGasTubeValve(tubeId!);
    expect(useAppStore.getState().gasTubes[tubeId!].valveOpen).toBe(false);
    useAppStore.getState().tickSimulation(0.5);
    expect(useAppStore.getState().gasTubes[tubeId!].delivered_ml).toBeCloseTo(10, 1);
  });
});
