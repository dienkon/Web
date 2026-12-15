import { CatmullRomCurve3, Vector3 } from 'three';

// The first three quarters of a turn form a flat foot on the glass.
// The mesh, receding hot end and smoke source share arc length coordinates.
export const coilSegments = 192;
export const ironCoilPath = new CatmullRomCurve3(Array.from({length:129}, (_,i) => {
  const t = i / 128, angle = t * Math.PI * 9;
  const radius = .21 + .055 * Math.exp(-t * 12);
  const y = .013 + .78 * Math.max(0, (t - .17) / .83);
  return new Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle));
}));

export function ironTip(progress: number, floor = 0) {
  const remaining = Math.min(1, Math.max(0, 1-progress));
  const point = ironCoilPath.getPointAt(Math.round(remaining*coilSegments)/coilSegments);
  point.y += floor;
  return point;
}
