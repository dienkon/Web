import { describe, it, expect, beforeEach } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import {
  buildSlicedSpecimenGeometry,
  createInitialSpecimenPolygon,
  polygonSignedArea,
  slicePolygonByLine,
} from '../src/science/specimenSlicer';
import { createShapedMetalGeometry } from '../src/science/solidMechanicalProfile';
import { geometryVolume } from '../src/science/stockSolidGeometry';

describe('Interactive 3D specimen slicer, bend shaping, undo, and parabolic drop-in', () => {
  beforeEach(() => {
    useAppStore.getState().resetWorkbench();
  });

  it('splits a 2D polygon cleanly along an arbitrary diagonal line and builds a dual-material beveled 3D mesh', () => {
    const start = createInitialSpecimenPolygon('Na', 'soft_metal');
    const startArea = Math.abs(polygonSignedArea(start.polygon));

    const split = slicePolygonByLine(start.polygon, start.cutEdges, [-0.8, -0.7], [0.85, 0.72]);
    expect(split).not.toBeNull();
    if (!split) return;

    const areaSum = Math.abs(polygonSignedArea(split.polyA)) + Math.abs(polygonSignedArea(split.polyB));
    expect(areaSum).toBeCloseTo(startArea, 5);
    expect(split.areaFracA + split.areaFracB).toBeCloseTo(1.0, 5);
    expect(split.cutEdgesA.some(Boolean)).toBe(true);
    expect(split.cutEdgesB.some(Boolean)).toBe(true);

    const geom = buildSlicedSpecimenGeometry(split.polyA, split.cutEdgesA, start.thicknessRatio, true);
    expect(geom.groups.length).toBe(2);
    expect(geom.attributes.position.count).toBeGreaterThan(24);
    expect(geometryVolume(geom)).toBeCloseTo(1.0, 1);
    geom.dispose();
  });

  it('supports arbitrary drag-line slicing, piece movement, undo, and animated parabolic drop-in preserving exact cut geometry', async () => {
    const store = useAppStore.getState();
    expect(store.placeSpecimenOnPrepBench('Na', 1.2)).toBe(true);

    const initial = useAppStore.getState().benchPrep;
    expect(initial).not.toBeNull();
    expect(initial!.pieces).toHaveLength(1);
    const origPoly = initial!.pieces[0].polygon;
    expect(origPoly && origPoly.length >= 4).toBe(true);

    // Drag a diagonal knife cut across the center of the tile
    const sliced = useAppStore.getState().sliceBenchSpecimenLine([-0.9, -0.45], [0.9, 0.55]);
    expect(sliced).toBe(true);

    const afterCut = useAppStore.getState().benchPrep!;
    expect(afterCut.pieces).toHaveLength(2);
    const totalMassAfterCut = afterCut.pieces.reduce((s, p) => s + p.mass_g, 0);
    expect(totalMassAfterCut).toBeCloseTo(1.2, 5);
    expect(afterCut.pieces.every(p => p.cutEdges?.some(Boolean))).toBe(true);
    expect(afterCut.pieces.every(p => p.popImpulse && Math.hypot(p.popImpulse[0], p.popImpulse[1]) > 0)).toBe(true);
    expect(afterCut.undoStack?.length).toBe(1);

    // Move first piece on porcelain tile
    const pieceA = afterCut.pieces[0];
    useAppStore.getState().moveBenchSpecimen(pieceA.id, -0.42, 0.18);
    expect(useAppStore.getState().benchPrep!.pieces[0].localOffset[0]).toBeCloseTo(-0.42, 4);
    expect(useAppStore.getState().benchPrep!.pieces[0].localOffset[1]).toBeCloseTo(0.18, 4);

    // Undo restores exact pre-cut single piece
    expect(useAppStore.getState().undoBenchPrep()).toBe(true);
    expect(useAppStore.getState().benchPrep!.pieces).toHaveLength(1);
    expect(useAppStore.getState().benchPrep!.pieces[0].mass_g).toBeCloseTo(1.2, 5);

    // Re-cut diagonally and trigger animated drop-in (no immediate teleport into vessel!)
    expect(useAppStore.getState().sliceBenchSpecimenLine([-0.8, 0.6], [0.85, -0.5])).toBe(true);
    const dropPiece = useAppStore.getState().benchPrep!.pieces[0];
    const beakerBefore = useAppStore.getState().vessels.beaker_1;
    expect(beakerBefore.contents.some(c => c.formula === 'Na')).toBe(false);

    await useAppStore.getState().dropBenchSpecimenToVessel(dropPiece.id, 'beaker_1', {
      animated: true,
      startWorldPos: [-3.9, 0.2, 2.0],
    });

    // While in flight: piece removed from tile, drop queued, vessel NOT yet mutated
    const midFlight = useAppStore.getState();
    expect(midFlight.benchPrep!.pieces).toHaveLength(1);
    expect(midFlight.pendingBenchDrops).toHaveLength(1);
    expect(midFlight.vessels.beaker_1.contents.some(c => c.formula === 'Na')).toBe(false);

    // Commit upon liquid/bottom impact -> exact mass + cut polygon profile preserved in vessel
    await useAppStore.getState().commitPendingBenchDrop(midFlight.pendingBenchDrops[0].id);
    const afterLanding = useAppStore.getState();
    expect(afterLanding.pendingBenchDrops).toHaveLength(0);
    const naInBeaker = afterLanding.vessels.beaker_1.contents.find(c => c.formula === 'Na');
    expect(naInBeaker).toBeDefined();
    expect(naInBeaker!.mass_g).toBeCloseTo(dropPiece.mass_g, 4);

    const profile = afterLanding.vessels.beaker_1.preparedSolidProfiles?.Na;
    expect(profile).toBeDefined();
    expect(profile!.polygon?.length).toBeGreaterThanOrEqual(3);
    expect(profile!.cutEdges?.some(Boolean)).toBe(true);
    expect(profile!.cutCount).toBeGreaterThanOrEqual(1);
  });

  it('supports L-bend shaping and proportional wire length scaling when cutting ductile Cu', async () => {
    const store = useAppStore.getState();
    expect(store.placeSpecimenOnPrepBench('Cu', 2.0)).toBe(true);
    const wire = useAppStore.getState().benchPrep!.pieces[0];

    // Bend into L-bend shape
    useAppStore.getState().shapeBenchSpecimen(wire.id, 'l_bend', 0.85);
    const bentWire = useAppStore.getState().benchPrep!.pieces[0];
    expect(bentWire.shape).toBe('l_bend');
    expect(bentWire.bendAmount).toBeCloseTo(0.85, 3);

    // Cut wire with diagonal blade -> splits into 2 shorter wires conserving mass and lengthScale
    expect(useAppStore.getState().sliceBenchSpecimenLine([0.05, -0.7], [-0.05, 0.7])).toBe(true);
    const parts = useAppStore.getState().benchPrep!.pieces;
    expect(parts).toHaveLength(2);
    expect(parts[0].mass_g + parts[1].mass_g).toBeCloseTo(2.0, 5);
    expect((parts[0].lengthScale ?? 1) + (parts[1].lengthScale ?? 1)).toBeCloseTo(1.0, 2);

    // Geometry generator for L-bend with custom lengthScale stays valid and normalized
    const geom = createShapedMetalGeometry('TURNINGS', 'l_bend', 0.85, parts[0].lengthScale ?? 0.5);
    expect(geom.attributes.position.count).toBeGreaterThan(20);
    expect(geometryVolume(geom)).toBeCloseTo(1.0, 2);
    geom.dispose();

    // Animated drop preserves both customSolidShapes and preparedSolidProfiles.lengthScale
    await useAppStore.getState().dropBenchSpecimenToVessel(parts[0].id, 'beaker_1', { animated: true });
    const drop = useAppStore.getState().pendingBenchDrops[0];
    await useAppStore.getState().commitPendingBenchDrop(drop.id);

    const beaker = useAppStore.getState().vessels.beaker_1;
    expect(beaker.customSolidShapes?.Cu).toEqual({ shape: 'l_bend', bendAmount: 0.85 });
    expect(beaker.preparedSolidProfiles?.Cu?.shape).toBe('l_bend');
    expect(beaker.preparedSolidProfiles?.Cu?.lengthScale).toBeCloseTo(parts[0].lengthScale!, 3);
  });

  it('keeps cut/bent 3D items on the workbench when closing the HUD, reopens cleanly, and clears only on explicit tray clear', () => {
    const store = useAppStore.getState();
    expect(store.placeSpecimenOnPrepBench('Na', 0.8)).toBe(true);
    expect(useAppStore.getState().benchPrepHudOpen).toBe(true);
    expect(useAppStore.getState().benchPrep?.pieces).toHaveLength(1);

    // Slice into 2 pieces
    expect(useAppStore.getState().sliceBenchSpecimenLine([-0.8, -0.3], [0.8, 0.35])).toBe(true);
    expect(useAppStore.getState().benchPrep?.pieces).toHaveLength(2);

    // Closing the HUD must keep both pieces on the bench!
    useAppStore.getState().closeBenchPrep();
    expect(useAppStore.getState().benchPrepHudOpen).toBe(false);
    expect(useAppStore.getState().benchPrep).not.toBeNull();
    expect(useAppStore.getState().benchPrep?.pieces).toHaveLength(2);

    // Reopening HUD restores the exact same pieces
    useAppStore.getState().setBenchPrepHudOpen(true);
    expect(useAppStore.getState().benchPrepHudOpen).toBe(true);
    expect(useAppStore.getState().benchPrep?.pieces).toHaveLength(2);

    // Explicit clear removes tray & closes HUD
    useAppStore.getState().clearBenchPrepTray();
    expect(useAppStore.getState().benchPrep).toBeNull();
    expect(useAppStore.getState().benchPrepHudOpen).toBe(false);
  });
});
