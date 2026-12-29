import { vesselContours } from './vesselContours';
import { contourRadius, liquidLevelForVolume } from './vesselDimensions';

export type GraduatedVessel = 'beaker' | 'flask' | 'test_tube' | 'cylinder';

// The printed scale occupies only the straight or tapered wall, never the foot,
// curved base or rolled lip. Heights refer to the upright simulated reservoir.
export function graduationWall(type: GraduatedVessel) {
  const points = vesselContours(type).outer;
  const [bottom, top] = type === 'test_tube' ? [-.6, 1.16]
    : type === 'cylinder' ? [-.86, 1.65]
    : type === 'flask' ? [-.95, .7] : [-.95, .95];
  return {bottom, top, rBottom: contourRadius(points,bottom)+.004, rTop: contourRadius(points,top)+.004};
}

export function graduationMarks(type: GraduatedVessel, capacity: number) {
  const {bottom,top} = graduationWall(type);
  const divisions = type === 'cylinder' ? 50 : type === 'flask' ? 10 : 20;
  const marks = [];
  for (let i=1;i<divisions;i++) {
    const ml = capacity*i/divisions;
    const y = liquidLevelForVolume(type,ml,capacity);
    const v = (y-bottom)/(top-bottom);
    if (v < .015 || v > .985) continue;
    const major = type === 'cylinder' ? i%5===0 : type === 'flask' ? i%2===0 || i===5 : i%4===0 || i===10;
    marks.push({ml,v,major});
  }
  return marks;
}
