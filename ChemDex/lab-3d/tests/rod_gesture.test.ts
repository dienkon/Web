import {it,expect} from 'vitest';
import {rodStep} from '../src/science/rodGesture';
import {setRodInput,setRodContact,vesselAgitation} from '../src/science/stirring';

it('unwraps both directions at the seam and rejects jumps, pauses and centre crossings',()=>{
  expect(rodStep(-50,-1,Math.PI-.02,20).delta).toBeCloseTo(.04);
  expect(rodStep(-50,1,-Math.PI+.02,20).delta).toBeCloseTo(-.04);
  expect(rodStep(0,50,0,100).drive).toBe(1);
  expect(rodStep(-50,0,0,10).drive).toBe(0);
  expect(rodStep(1,1,0,10).angle).toBeNull();
  expect(rodStep(40,20,0,300).drive).toBe(0);
});

it('requires placement, immersion and live input on exactly one unlocked sample',()=>{
  const state={activeTool:'stirring_rod',manualRodId:'a',selectedVesselId:'b',stirringVesselId:null};
  const v={id:'a',volume_ml:30};
  expect(vesselAgitation(v,{...state,manualRodId:null})).toBe(0);
  setRodInput('a',.72);
  expect(vesselAgitation(v,state)).toBe(0);
  setRodContact('a',true);
  expect(vesselAgitation(v,state)).toBe(.72);
  expect(vesselAgitation({...v,id:'b'},state)).toBe(0);
  expect(vesselAgitation({...v,isSealed:true},state)).toBe(0);
  expect(vesselAgitation(v,{...state,isSimulationPaused:true})).toBe(0);
  setRodInput('a');
  expect(vesselAgitation(v,state)).toBe(0);
  setRodContact('a');
});
