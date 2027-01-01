import { beforeEach, expect, it } from 'vitest';
import { Ray, Vector3 } from 'three';
import { chemicalIndex, searchChemicals } from '../src/handling/inventory';
import { CHEMICALS, useAppStore } from '../src/store/useAppStore';
import { litBurnerAtRay, prepLanding } from '../src/handling/prepDropTarget';
import { MAX_PREP_PIECES, TRIPOD_TOP, metalFootprint } from '../src/engine/benchPrepEngine';
import { vesselInterior } from '../src/science/vesselDimensions';
import { vesselLocalToWorld } from '../src/science/vesselScale';
import { createShapedMetalGeometry } from '../src/science/solidMechanicalProfile';
import { geometryVolume } from '../src/science/stockSolidGeometry';

const get = useAppStore.getState;
const prep = () => get().benchPrep!;
beforeEach(() => { get().resetWorkbench(); get().setScreenLocked(false); });

it('reapplies the same view after manual focus and keeps the locked preset', () => {
  get().setCameraPreset('top');
  const revision = get().cameraPresetRevision;
  get().setCameraFocusPosition([1,2,3]);
  get().setCameraPreset('top');
  expect(get().cameraFocusPosition).toBeNull();
  expect(get().cameraPresetRevision).toBe(revision+1);
  get().toggleScreenLock();
  get().setCameraPreset('side');
  expect(get().cameraPreset).toBe('top');
});

it('keeps separate world positions, stable tools and every piece at the limit', () => {
  get().placeSpecimenOnPrepBench('Na',.4);
  const id = prep().pieces[0].id;
  get().moveBenchSpecimen(id,4,-3);
  get().placeSpecimenOnPrepBench('Cu',1,[7,0,4]);
  expect(prep().pieces[0].localOffset).toEqual([4,-3]);
  expect(prep().pieces[1].localOffset[0]+prep().position[0]).toBe(7);
  get().setBenchPrepTool('forceps');
  get().selectPrepPiece(id);
  expect(prep().activeTool).toBe('forceps');
  get().cutBenchSpecimen(id,.5);
  expect(prep().pieces.filter(p=>p.formula==='Na').every(p=>p.localOffset[0]>3)).toBe(true);
  for(let i=3;i<MAX_PREP_PIECES;i++) expect(get().placeSpecimenOnPrepBench('Cu')).toBe(true);
  expect(get().placeSpecimenOnPrepBench('Na')).toBe(false);
  expect(prep().pieces.some(p=>p.id===id)).toBe(true);
});

it('targets actual posed openings from above and from the side, skipping a sealed receiver', () => {
  const v=get().vessels.beaker_1;
  const mouth=new Vector3(...vesselLocalToWorld(v,[0,vesselInterior(v.type).topY,0]));
  for (const offset of [new Vector3(0,8,0),new Vector3(6,2,3)]) {
    const ray=new Ray(mouth.clone().add(offset),offset.clone().normalize().negate());
    expect(prepLanding(ray,{[v.id]:v},{})).toMatchObject({kind:'vessel',id:v.id});
    expect(prepLanding(ray,{[v.id]:{...v,isSealed:true}},{} )?.kind).toBe('blocked');
  }
  expect(prepLanding(new Ray(new Vector3(7,8,-3),new Vector3(0,-1,0)),{},{} )?.kind).toBe('table');
  expect(prepLanding(new Ray(new Vector3(30,8,-3),new Vector3(0,-1,0)),{},{} )).toBeNull();
});

it('accepts side-view stock drops on the lit lamp without attaching prepared pieces to the wick', () => {
  get().addBurner();
  const id = get().burnerIds.at(-1)!;
  const lamp = { ...get().burners[id], isOn: true, intensity: 1 };
  const [x,y,z] = lamp.position;
  const aim = (height: number, offset=0) => new Ray(new Vector3(x+offset,y+height,z+5),new Vector3(0,0,-1));
  expect(litBurnerAtRay(aim(.55),{[id]:lamp})).toBe(id);
  expect(litBurnerAtRay(aim(1.12),{[id]:lamp})).toBe(id);
  expect(litBurnerAtRay(aim(.55,.6),{[id]:lamp})).toBeNull();
  expect(litBurnerAtRay(aim(.55),{[id]:{...lamp,isOn:false}})).toBeNull();
  expect(prepLanding(aim(.55),{},{[id]:lamp})).toBeNull();
});
it('supports one piece on a tripod and releases it when returning to the tray', () => {
  get().addBurner();
  const id=get().burnerIds.at(-1)!;
  const [x,y,z]=get().burners[id].position;
  const ray=new Ray(new Vector3(x,y+6,z),new Vector3(0,-1,0));
  expect(prepLanding(ray,{},get().burners)).toMatchObject({kind:'tripod',id,position:[x,y+TRIPOD_TOP,z]});
  get().placeSpecimenOnPrepBench('Cu');
  get().placeSpecimenOnPrepBench('Fe');
  for(const p of prep().pieces) get().moveBenchSpecimen(p.id,0,0,id);
  expect(prep().pieces.filter(p=>p.tripodId===id)).toHaveLength(1);
  get().moveBenchSpecimen(prep().pieces[0].id,0,0);
  expect(prep().pieces[0].tripodId).toBeUndefined();
});

it('keeps edited nodes, geometry and mass through undo and delivery', async () => {
  get().placeSpecimenOnPrepBench('Cu',1.2);
  const id=prep().pieces[0].id;
  const pts=[-.3,.5,.1,-.7,.2];
  get().shapeBenchSpecimen(id,'free',1,true,pts);
  const footprint=metalFootprint(prep().pieces[0]);
  const mesh=createShapedMetalGeometry('TURNINGS','free',1,1,pts);
  expect(geometryVolume(mesh)).toBeCloseTo(1,4);
  mesh.dispose();
  get().shapeBenchSpecimen(id,'free',1,true,[0,1,0,0,0]);
  expect(metalFootprint(prep().pieces[0])).not.toEqual(footprint);
  get().undoBenchPrep();
  expect(prep().pieces[0]).toMatchObject({mass_g:1.2,bendPoints:pts});
  expect(get().cutBenchSpecimen(id,.5)).toBe(true);
  const [a,b]=prep().pieces;
  expect(a.bendPoints).not.toEqual(b.bendPoints);
  expect(a.mass_g+b.mass_g).toBeCloseTo(1.2);
  get().undoBenchPrep();
  expect(await get().dropBenchSpecimenToVessel(id,'beaker_1')).toBe(true);
  expect(get().vessels.beaker_1.preparedSolidProfiles?.Cu.bendPoints).toEqual(pts);
});

it('resolves Vietnamese names, formula subscripts and only supported glass capacities', () => {
  const index=chemicalIndex(CHEMICALS);
  expect(searchChemicals(index,'thuoc tim').some(c=>c.formula==='KMnO4')).toBe(true);
  expect(searchChemicals(index,'H₂O')[0].formula).toBe('H2O');
  get().addVessel('beaker','250 mL',undefined,250);
  expect(get().vessels[get().selectedVesselId!].capacity_ml).toBe(250);
  get().addVessel('beaker','default',undefined,37);
  expect(get().vessels[get().selectedVesselId!].capacity_ml).toBe(100);
});

it('distributes new samples on the tray without reusing occupied centres', () => {
  for (let i=0;i<MAX_PREP_PIECES;i++) get().placeSpecimenOnPrepBench(i%2 ? 'Cu' : 'Na');
  const offsets = prep().pieces.map(p => p.localOffset);
  expect(new Set(offsets.map(p=>p.join(','))).size).toBe(MAX_PREP_PIECES);
  expect(offsets[0]).toEqual([0,0]);
  expect(Math.abs(offsets[1][1])).toBeGreaterThan(.3);
});
