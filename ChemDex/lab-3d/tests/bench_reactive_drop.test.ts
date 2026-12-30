import {metalFootprint,prepPieceDisplayScale} from '../src/engine/benchPrepEngine';
import {slicePolygonByLine} from '../src/science/specimenSlicer';
import {it,expect,beforeEach} from 'vitest';
import {useAppStore} from '../src/store/useAppStore';
import {pendingStockContacts,acknowledgeStockContacts} from '../src/physical/stockContacts';
import {stockContainer} from '../src/physical/stockAdapter';
const state=useAppStore.getState;
const vessel=()=>state().vessels.beaker_1;
const mass=(formula:string)=>vessel().contents.reduce((sum,c)=>sum+(c.formula===formula && c.phase==='s'?c.mass_g:0),0);
const impact={position_m:[0,.04,0],velocity_m_s:[0,-.4,0],rotation:[0,0,0,1],angularVelocity_rad_s:[0,0,0]} as const;
beforeEach(()=>state().resetWorkbench());

it('ignores a short swipe whose extension alone crosses a slab',()=>{
  expect(slicePolygonByLine([[-1,-1],[1,-1],[1,1],[-1,1]],[false,false,false,false],[1.1,0],[1.2,0])).toBeNull();
});
it('cuts at the visible quarter point along a wire, not the center of its bounding disc',()=>{
  state().placeSpecimenOnPrepBench('Fe',2);
  const p=state().benchPrep!.pieces[0], line=metalFootprint(p);
  const q=line[Math.round((line.length-1)/4)],scale=prepPieceDisplayScale(p);
  expect(state().sliceBenchSpecimenLine([-.1,.22],[.1,.22])).toBe(false);
  expect(state().sliceBenchSpecimenLine([q[0]*scale,q[1]*scale-.15],[q[0]*scale,q[1]*scale+.15])).toBe(true);
  const parts=state().benchPrep!.pieces;
  expect(parts[0].mass_g).toBeCloseTo(2*Math.round((line.length-1)/4)/(line.length-1),3);
  expect(parts[0].mass_g+parts[1].mass_g).toBeCloseTo(2,5);
});

async function toss(formula:string){
  expect(state().placeSpecimenOnPrepBench(formula,.5)).toBe(true);
  expect(state().cutBenchSpecimen(state().benchPrep!.pieces[0].id)).toBe(true);
  const p=state().benchPrep!.pieces[0];
  expect(await state().dropBenchSpecimenToVessel(p.id,'beaker_1',{animated:true})).toBe(true);
  expect(state().undoBenchPrep()).toBe(false);
  return state().pendingBenchDrops[0];
}
it.each([['Na','H2O'],['K','H2O'],['Li','H2O'],['Mg','HCl'],['Zn','HCl'],['Fe','CuSO4'],['Cu','AgNO3']])(
  'keeps the cut %s body at first contact with %s then consumes only the reacting fraction',async(formula,reagent)=>{
    await state().mixSubstances('beaker_1',reagent,50);
    const d=await toss(formula);
    expect(mass(formula)).toBe(0);
    const contact={mass_g:d.piece.mass_g,position_m:[...impact.position_m] as [number,number,number],
      velocity_m_s:[...impact.velocity_m_s] as [number,number,number],rotation:[...impact.rotation] as [number,number,number,number],
      angularVelocity_rad_s:[...impact.angularVelocity_rad_s] as [number,number,number]};
    const first=state().commitPendingBenchDrop(d.id,[contact]);
    expect(await state().commitPendingBenchDrop(d.id,[contact])).toBe(false);
    expect(await first).toBe(true);
    expect(pendingStockContacts().filter(r=>r.resolved && r.formula===formula)).toHaveLength(1);
    acknowledgeStockContacts(pendingStockContacts().map(r=>r.id));
    expect(mass(formula)).toBeCloseTo(d.piece.mass_g,6);
    expect(vessel().preparedSolidProfiles?.[formula].cutCount).toBe(d.piece.cutCount);
    const body=stockContainer(vessel(),false)?.groups.find(g=>g.formula===formula);
    if(formula==='Fe') {
      expect(body?.powder).toBe(false);
      expect(body?.seed).toHaveLength(1);
      expect(stockContainer(vessel(),false)?.groups[0].vertices).toBe(body?.vertices);
    }
    for(let i=0;i<5;i++)state().tickSimulation(.05);
    expect(mass(formula)).toBeGreaterThan(0);
    expect(mass(formula)).toBeLessThan(d.piece.mass_g);
    expect(vessel().substances).toContain(formula);
    expect(vessel().preparedSolidProfiles?.[formula]).toBeDefined();
  },60000);

it('returns a cut piece if a stopper is placed during flight',async()=>{
  const d=await toss('Fe');
  useAppStore.setState(s=>({vessels:{...s.vessels,beaker_1:{...vessel(),isSealed:true}}}));
  expect(await state().commitPendingBenchDrop(d.id)).toBe(false);
  expect(state().benchPrep?.pieces).toContainEqual(d.piece);
  expect(state().pendingBenchDrops).toHaveLength(0);
  expect(vessel().preparedSolidProfiles?.Fe).toBeUndefined();
  expect(mass('Fe')).toBe(0);
});

it('serializes two quick arrivals into one receiver and keeps both masses',async()=>{
  const d=await toss('Cu');
  await state().dropBenchSpecimenToVessel(state().benchPrep!.pieces[0].id,'beaker_1',{animated:true});
  const other=state().pendingBenchDrops[1];
  const result=await Promise.all([state().commitPendingBenchDrop(d.id),state().commitPendingBenchDrop(other.id)]);
  expect(result).toEqual([true,true]);
  expect(mass('Cu')).toBeCloseTo(.5,6);
  expect(state().pendingBenchDrops).toHaveLength(0);
});
