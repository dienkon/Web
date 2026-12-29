import {expect,it} from 'vitest';
import {graduationMarks,graduationWall} from '../src/science/graduations';
import {contourVolumeBelow,vesselInterior} from '../src/science/vesselDimensions';

for(const type of ['beaker','flask','test_tube','cylinder'] as const) {
  it(type+' graduation positions enclose the printed volume',()=>{
    const wall=graduationWall(type), interior=vesselInterior(type);
    for(const capacity of [25,50,100,250,500]){
      const marks=graduationMarks(type,capacity);
      expect(marks.some(m=>m.major && m.ml===capacity/2)).toBe(true);
      let prev=0;
      for(const mark of marks){
        expect(mark.v).toBeGreaterThan(prev);
        expect(mark.v).toBeLessThan(1);
        const height=wall.bottom+mark.v*(wall.top-wall.bottom);
        expect(contourVolumeBelow(interior.points,height)*capacity/interior.volume).toBeCloseTo(mark.ml,7);
        prev=mark.v;
      }
    }
  });
}
