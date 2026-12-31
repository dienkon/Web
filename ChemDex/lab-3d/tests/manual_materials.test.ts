import {VesselSimulationManager} from '../src/simulation/core/SimulationEngine';
import {schoolDisplacements} from '../src/science/schoolDisplacements';
import {freePrecipitateCohorts} from '../src/science/freePrecipitateCohorts';
import {it,expect,beforeEach} from 'vitest';
import {useAppStore} from '../src/store/useAppStore';
import {carbonColumn} from '../src/science/carbonColumn';
import {findChemical} from '../src/data/chemicals';
import {sameMolecularFormula} from '../src/science/speciesIdentity';
import {planSolidStockDose} from '../src/handling/solidStockDose';
import {stockContainer} from '../src/physical/stockAdapter';
import {benchCandidates} from '../src/engine/benchPrograms';
import {createStockSolidGeometry,geometryVolume} from '../src/science/stockSolidGeometry';
const get=useAppStore.getState;
const sample=()=>get().vessels.beaker_1;
const add=(f:string,m:number)=>get().mixSubstances('beaker_1',f,m);
const tick=(n:number)=>{for(let i=0;i<n;i++)get().tickSimulation(.05);};
const amount=(f:string)=>sample().contents.filter(c=>sameMolecularFormula(c.formula,f)).reduce((n,c)=>n+c.moles,0);
beforeEach(()=>get().resetWorkbench());
it('grows above the rim for larger loads without inventing char',()=>{
  const heights=[0,.1,.3,1,3,5,8].map(m=>carbonColumn(m,100,.6,1.8).height);
  expect(heights[0]).toBe(0);
  expect(heights.every((h,i)=>!i||heights[i-1]<h)).toBe(true);
  expect(heights[5]).toBeGreaterThan(1.8);
});
it('lists gold and other metals while leaving gold unchanged in dilute HCl',async()=>{
  for(const f of ['Au','Ag','Pt','Zn','Mg','Al','Fe','Cu','Sn','Ni','Pb','Cr','Mn']) expect(findChemical(f).category,f).toBe('metal');
  await add('HCl (dil)',20);await add('Au',1);tick(10);
  expect(amount('Au')).toBeCloseTo(1/196.96657,6);
});
it.each([1,2,3,4])('preserves a single %i-turn copper stock across delivery',async n=>{
  const f='Cu (coil '+n+')';
  expect(sameMolecularFormula(f,'Cu')).toBe(true);
  const mesh=createStockSolidGeometry('TURNINGS',f);
  expect(geometryVolume(mesh)).toBeCloseTo(1,5);
  expect(mesh.userData.stockWire.points).toHaveLength(n*24+1);
  mesh.dispose();
  const dose=planSolidStockDose(sample(),f,.3);
  expect(dose?.flights).toHaveLength(1);
  await add(f,.3);
  expect(stockContainer(sample(),false)?.groups.find(g=>g.formula===f)?.seed).toHaveLength(1);
});
it('requires an oxidant, consumes finite copper and releases heat progressively',async()=>{
  await add('Cu (coil 2)',.5);await add('HCl (dil)',30);tick(8);
  expect(amount('CuCl2')).toBe(0);
  await add('H2O2 (30%)',.3);
  const t=sample().temperature_c;
  const baseline=['Cu','HCl','H2O2'].map(amount);
  expect(benchCandidates(sample()).map(p=>p.id)).toContain('cu_acid_peroxide');
  tick(40);
  const extent=amount('CuCl2');
  expect(extent).toBeGreaterThan(0);
  expect(extent).toBeLessThan(baseline[2]);
  expect(sample().temperature_c).toBeGreaterThan(t);
  for(const [i,f] of ['Cu','HCl','H2O2'].entries())expect(baseline[i]-amount(f),f).toBeCloseTo(extent*(i===1?2:1),7);
});
it('does not plate a nail in iron(II) sulfate',async()=>{
  await add('FeSO4',30);await add('Fe (nail)',1);tick(25);
  expect(amount('Cu')).toBe(0);
  expect(amount('Fe')).toBeCloseTo(1/55.845,5);
});

it.each(schoolDisplacements)('attaches a finite metal deposit for $id',async program=>{
  const [metal,salt,dissolved,product] = program.chemistry.species;
  await add(salt.formula,30);
  await add(metal.formula,.4);
  const initial = amount(metal.formula);
  const start = amount(salt.formula);
  tick(30);
  const extent = amount(dissolved.formula);
  expect(extent).toBeGreaterThan(0);
  expect(amount(product.formula)).toBeCloseTo(extent*product.coeff,7);
  expect(initial-amount(metal.formula)).toBeCloseTo(extent,7);
  expect(start-amount(salt.formula)).toBeCloseTo(extent*salt.coeff,7);
  expect(sample().contents.find(c=>c.formula===product.formula)?.depositSubstrate).toBe(metal.formula);
  expect(freePrecipitateCohorts(sample())).toHaveLength(0);
});

it('warmer simulated liquid increases the early copper reaction rate',async()=>{
  async function observe(temperature_c:number) {
    get().resetWorkbench();
    await add('HCl (dil)',30);
    await add('Cu (coil 1)',.3);
    await add('H2O2 (30%)',.3);
    get().setVesselState('beaker_1',{temperature_c});
    tick(8);
    return amount('CuCl2');
  }
  const cool=await observe(20);
  expect(cool).toBeGreaterThan(0);
  expect(await observe(35)).toBeGreaterThan(cool);
});
it('settles lead iodide without losing solid and disables accelerated settling during stirring',()=>{
  const run=(settlingPreview:boolean,agitation=0)=>{
    const v={...sample(),settlingPreview,temperature_c:25,volume_ml:45,mass_g:45.2,
      contents:[{formula:'H2O',phase:'l' as const,mass_g:45,moles:2.5},
        {formula:'PbI2',phase:'s' as const,solidOrigin:'precipitate' as const,mass_g:.2,moles:.2/461}],
      substances:['H2O','PbI2']};
    const manager=new VesselSimulationManager(v.id);
    for(let i=0;i<300;i++)manager.step(v,1/30,{agitation,thermalStateAuthoritative:true});
    const system=manager.precipitationSystems.get('PbI2')!;
    expect(system.representedMass_g).toBeCloseTo(.2,8);
    return system.sedimentBed.amount_g;
  };
  const normal=run(false), preview=run(true);
  expect(preview).toBeGreaterThan(normal);
  expect(run(true,.8)).toBeCloseTo(run(false,.8),9);
});
