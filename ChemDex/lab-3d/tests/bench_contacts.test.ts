import {it,expect} from 'vitest';
import {contactRadius} from '../src/render/BenchContacts';
import type {VesselState} from '../src/types/chemistry';
const base={type:'beaker',capacity_ml:100,position:[0,-.175,0]} as VesselState;
it('contact scales with volume and disappears off the bench, in flight, tipped or broken',()=>{
 const radius=contactRadius(base);
 expect(radius).toBeGreaterThan(0);
 expect(contactRadius({...base,capacity_ml:800})).toBeCloseTo(radius*2);
 expect(contactRadius({...base,position:[17,-.175,0]})).toBe(0);
 expect(contactRadius({...base,position:[0,.5,0]})).toBe(0);
 expect(contactRadius({...base,rotationZ:.3})).toBe(0);
 expect(contactRadius({...base,isShattered:true})).toBe(0);
 expect(contactRadius({...base,type:'test_tube'})).toBe(0);
});
