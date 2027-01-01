import { beforeEach, expect, it } from 'vitest';
import { useAppStore } from '../src/store/useAppStore';
import { bulkMass, remainingPieces, withSolidPiece } from '../src/engine/solidPieces';
import { createInitialBenchSpecimen, prepPieceDisplayScale } from '../src/engine/benchPrepEngine';
import { stockContainer } from '../src/physical/stockAdapter';
import { findChemical } from '../src/data/chemicals';
import { CENTIMETERS_PER_SCENE_UNIT } from '../src/science/sceneUnits';
import { vesselBodyTransform } from '../src/science/vesselScale';
import { solidSceneVolume } from '../src/science/vesselDimensions';
import { buildSlicedSpecimenGeometry } from '../src/science/specimenSlicer';
import { geometryVolume } from '../src/science/stockSolidGeometry';

const lab = useAppStore.getState;
const vessel = () => lab().vessels.beaker_1;
beforeEach(() => lab().resetWorkbench());

it.each(['Na','K','Li','Cu','Fe','Zn','Mg','Al','Ca','Pb','Ag'])('keeps %s volume from tray to vessel', formula => {
  const piece = createInitialBenchSpecimen(formula);
  const g = piece.polygon && piece.cutEdges && buildSlicedSpecimenGeometry(piece.polygon,piece.cutEdges,piece.thicknessRatio,false);
  const trayVolume = (g ? geometryVolume(g) : 1) * prepPieceDisplayScale(piece) ** 3;
  g?.dispose();
  const ml = piece.mass_g / findChemical(formula)!.density!;
  expect(trayVolume * CENTIMETERS_PER_SCENE_UNIT ** 3).toBeCloseTo(ml, 7);
  expect(trayVolume).toBeCloseTo(solidSceneVolume(vessel(), ml) * vesselBodyTransform(vessel()).scale ** 3, 7);
});

it.each([true,false])('keeps separate Na lifetimes when a second piece lands (tray=%s)', async tray => {
  await lab().mixSubstances('beaker_1','H2O',50);
  async function add() {
    if (!tray) return lab().mixSubstances('beaker_1','Na',.1);
    lab().placeSpecimenOnPrepBench('Na');
    expect(lab().benchPrep?.activeTool).toBe('forceps');
    expect(await lab().dropBenchSpecimenToVessel(lab().benchPrep!.pieces[0].id,'beaker_1')).toBe(true);
  }
  const live = () => remainingPieces(vessel().solidPieces!.Na, bulkMass(vessel(),'Na'));
  await add();
  for(let i=0;i<60;i++) lab().tickSimulation(.05);
  const [old] = live();
  expect(old.mass_g).toBeLessThan(.1);
  await add();
  expect(live()).toHaveLength(2);
  expect(live()[0].id).toBe(old.id);
  expect(live()[0].mass_g).toBeCloseTo(old.mass_g,8);
  expect(live()[1].mass_g).toBeCloseTo(.1,8);
  let sawSingle = false;
  for(let i=0;i<400 && bulkMass(vessel(),'Na')>1e-10;i++) {
    lab().tickSimulation(.05);
    const pieces = live();
    expect(pieces.reduce((s,p)=>s+p.mass_g,0)).toBeCloseTo(bulkMass(vessel(),'Na'),8);
    if (pieces.length === 1) {
      sawSingle = true;
      expect(pieces[0].id).not.toBe(old.id);
    }
  }
  expect(sawSingle).toBe(true);
  expect(live()).toHaveLength(0);
  expect(vessel().isShattered).toBeFalsy();
});

it('gives each copper body its own geometry and clears it on reset', async () => {
  lab().placeSpecimenOnPrepBench('Cu',1.5);
  lab().cutBenchSpecimen(lab().benchPrep!.pieces[0].id,.25);
  const [a,b] = lab().benchPrep!.pieces;
  lab().shapeBenchSpecimen(b.id,'l_bend',.8);
  for (const p of [a,b]) await lab().dropBenchSpecimenToVessel(p.id,'beaker_1');
  const group = stockContainer(vessel(),false)!.groups.find(g=>g.formula==='Cu')!;
  expect(group.seed.map(p=>p.specimenId)).toEqual([a.id,b.id]);
  expect(group.specimenVertices![a.id]).not.toEqual(group.specimenVertices![b.id]);
  lab().placeSpecimenOnPrepBench('Na');
  await lab().dropBenchSpecimenToVessel(lab().benchPrep!.pieces[0].id,'beaker_1',{animated:true});
  const drop = lab().pendingBenchDrops[0];
  lab().setSimulationPaused(true);
  lab().resetWorkbench();
  expect(await lab().commitPendingBenchDrop(drop.id)).toBe(false);
  expect(lab().canUndo).toBe(false);
  expect(lab().isSimulationPaused).toBe(false);
  expect(vessel().solidPieces).toBeUndefined();
  expect(vessel().contents).toEqual([]);
});

it('does not recreate an exhausted wet fragment when adding another metal piece', async () => {
  lab().placeSpecimenOnPrepBench('Cu', 1);
  lab().cutBenchSpecimen(lab().benchPrep!.pieces[0].id, .5);
  const [wet, dry] = lab().benchPrep!.pieces;
  for (const p of [wet, dry]) await lab().dropBenchSpecimenToVessel(p.id, 'beaker_1');
  const v = vessel();
  const next = createInitialBenchSpecimen('Cu');
  const added = withSolidPiece({
    ...v, contents: v.contents.map(c => ({ ...c, mass_g: c.mass_g / 2, moles: c.moles / 2 })),
    stockMotion: { tick: 42, grains: [{
      id: dry.id, formula: 'Cu', mass_g: dry.mass_g, scale_m: .004, sleeping: true, powder: false,
      position_m: [0,0,0], rotation: [0,0,0,1], velocity_m_s: [0,0,0], angularVelocity_rad_s: [0,0,0],
    }] },
  }, 'Cu', next.mass_g, next);
  expect(added.solidPieces!.Cu.map(p => [p.id, p.mass_g])).toEqual([[dry.id, dry.mass_g], [next.id, next.mass_g]]);
});
