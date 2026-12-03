import type { BallisticsResult } from './ballistics';
import type { ContourPoint } from '../../science/vesselContours';
import { descendingFlightTime, SCENE_GRAVITY } from '../../science/sceneUnits';
import { LAB_GEOMETRY } from '../../core/labGeometry';
import type { VesselState } from '../../types/chemistry';
import { getWorldVesselProfile } from './profiles';
import { vesselWorldContours, vesselBodyTransform } from '../../science/vesselScale';
import { vesselLiquidLevel, vesselLiquidUp } from '../../science/vesselLiquidBoundary';

type P3 = [number, number, number];
type P2 = readonly [number, number];
export interface DropCollisionTarget {
  id: string;
  position: P3;
  inner: readonly ContourPoint[];
  outer?: readonly ContourPoint[];
  outerRim: ContourPoint;
  liquidY: number; // scene height relative to position[1]; flat-pool closure
  liquidRadius: number;
  sealed?: boolean;
}
export function vesselDropTarget(vessel: VesselState): DropCollisionTarget | undefined {
  if (vessel.isShattered || (vesselLiquidUp(vessel)?.[1] ?? -1) < 1 - 1e-8) return undefined;
  const type = String(vessel.type), profile = getWorldVesselProfile(type, vessel.capacity_ml);
  if (profile.type !== type || !profile.contour?.length) return undefined;
  const body = vesselBodyTransform(vessel), level = vesselLiquidLevel(vessel, [0, 1, 0]);
  const liquidY = level > -1e9 ? level * body.scale + body.offsetY : profile.baseY;
  // Stock bottles use their own modeled body rather than the fallback lathe.
  const outer = type === 'reagent_bottle' ? undefined : vesselWorldContours(vessel).outer;
  return { id: vessel.id, position: vessel.position, inner: profile.contour, outer,
    outerRim: outer?.at(-1) ?? [profile.rimR ?? profile.mouthR, profile.lipLocal[1]],
    liquidY, liquidRadius: profile.r(liquidY), sealed: vessel.isSealed };
}
const EPS = 1e-8; // world scene length, below the render tessellation scale
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
function nearest(r: number, y: number, a: P2, b: P2) {
  const dr = b[0] - a[0], dy = b[1] - a[1], d2 = dr * dr + dy * dy;
  const t = d2 > 0 ? clamp(((r - a[0]) * dr + (y - a[1]) * dy) / d2, 0, 1) : 0;
  const point: [number, number] = [a[0] + t * dr, a[1] + t * dy];
  return { point, distance: Math.hypot(r - point[0], y - point[1]) };
}
function segmentBoxDistance(a: P2, b: P2, low: P2, high: P2) {
  let enter = 0, leave = 1;
  for (let axis = 0; axis < 2; axis++) {
    const delta = b[axis] - a[axis];
    if (delta === 0) { if (a[axis] < low[axis] || a[axis] > high[axis]) { enter = 2; break; } }
    else {
      const p = (low[axis] - a[axis]) / delta, q = (high[axis] - a[axis]) / delta;
      enter = Math.max(enter, Math.min(p, q)); leave = Math.min(leave, Math.max(p, q));
    }
  }
  if (enter <= leave) return 0;
  const pointBox = (p: P2) => Math.hypot(p[0] - clamp(p[0], low[0], high[0]), p[1] - clamp(p[1], low[1], high[1]));
  return Math.min(pointBox(a), pointBox(b), ...[low[0], high[0]].flatMap(r => [low[1], high[1]].map(y => nearest(r, y, a, b).distance)));
}

/** Sphere CCD against an upright receiving interior/rim, its level pool and
 * the finite bench top/floor. The meridional nearest point is exact for a
 * surface of revolution. Interval bounds include trajectory extrema: a
 * narrow/grazing contact cannot hide between fixed time samples.
 * This locates contact, not impact deformation, rebound or glass wetting. */
export function traceFiniteDrop(exit: P3, velocity: P3, radius: number, target?: DropCollisionTarget): BallisticsResult {
  const at = (t: number): P3 => [exit[0] + velocity[0] * t,
    exit[1] + velocity[1] * t - SCENE_GRAVITY * t * t / 2, exit[2] + velocity[2] * t];
  const result = (time: number, impactPos: P3, kind: BallisticsResult['landingKind'],
    detailKind?: BallisticsResult['detailKind']): BallisticsResult => ({ exitPos: [...exit], exitVel: [...velocity],
    impactPos, impactCenter: at(time), timeOfFlight: time, landingKind: kind,
    targetVesselId: kind === 'table' ? null : target!.id, detailKind });
  const floor = LAB_GEOMETRY.floor_scene, floorTime = descendingFlightTime(exit[1], velocity[1], floor + radius) ?? 0;
  let hit = result(floorTime, [at(floorTime)[0], floor, at(floorTime)[2]], 'table');
  const ranges = (a: number, b: number) => {
    const p = at(a), q = at(b), low = p.map((v, i) => Math.min(v, q[i])) as P3, high = p.map((v, i) => Math.max(v, q[i])) as P3;
    const apex = velocity[1] / SCENE_GRAVITY;
    if (apex > a && apex < b) high[1] = at(apex)[1];
    return { low, high };
  };
  const first = (distance: (t: number) => number, bound: (a: number, b: number) => number, end: number) => {
    const stack: [number, number][] = [[0, end]];
    while (stack.length) {
      const [a, b] = stack.pop()!;
      if (bound(a, b) > radius + EPS) continue;
      if (distance(a) <= radius + EPS) return a;
      const mid = (a + b) / 2;
      const speed = Math.max(Math.hypot(velocity[0], velocity[1] - SCENE_GRAVITY * a, velocity[2]),
        Math.hypot(velocity[0], velocity[1] - SCENE_GRAVITY * b, velocity[2]));
      if ((b - a) * Math.max(1, speed) <= EPS || mid === a || mid === b) return mid;
      stack.push([mid, b], [a, mid]);
    }
    return null;
  };
  const gap = (lo: number, hi: number, min: number, max: number) => Math.max(0, min - hi, lo - max);
  if (exit[1] >= LAB_GEOMETRY.tableTop_scene - EPS) {
    const W = LAB_GEOMETRY.tableHalfWidth_scene, D = LAB_GEOMETRY.tableHalfDepth_scene, Y = LAB_GEOMETRY.tableTop_scene;
    const point = (t: number): P3 => { const p = at(t); return [clamp(p[0], -W, W), Y, clamp(p[2], -D, D)]; };
    const t = first(t => { const p = at(t), q = point(t); return Math.hypot(...p.map((v, i) => v - q[i])); }, (a, b) => {
      const { low, high } = ranges(a, b);
      return Math.hypot(gap(low[0], high[0], -W, W), gap(low[1], high[1], Y, Y), gap(low[2], high[2], -D, D));
    }, floorTime);
    if (t !== null) hit = result(t, point(t), 'table');
  }
  if (!target) return hit;
  const radialAt = (t: number) => { const p = at(t); return Math.hypot(p[0] - target.position[0], p[2] - target.position[2]); };
  const radialRange = (a: number, b: number): [number, number] => {
    const [x, , z] = exit, [vx, , vz] = velocity, speed2 = vx * vx + vz * vz;
    const closest = speed2 > 0 ? clamp(-((x - target.position[0]) * vx + (z - target.position[2]) * vz) / speed2, a, b) : a;
    return [Math.min(radialAt(a), radialAt(b), radialAt(closest)), Math.max(radialAt(a), radialAt(b))];
  };
  const segment = (a: P2, b: P2, kind: BallisticsResult['landingKind'], detail?: BallisticsResult['detailKind']) => {
    const distance = (t: number) => nearest(radialAt(t), at(t)[1] - target.position[1], a, b);
    const t = first(t => distance(t).distance, (start, end) => {
      const r = radialRange(start, end), box = ranges(start, end);
      return segmentBoxDistance(a, b, [r[0], box.low[1] - target.position[1]], [r[1], box.high[1] - target.position[1]]);
    }, hit.timeOfFlight);
    if (t === null || t >= hit.timeOfFlight - 1e-12) return;
    const p = at(t), rho = radialAt(t), q = distance(t).point;
    if (detail === 'wall_inner' && (rho - q[0]) * (b[1] - a[1]) - (p[1] - target.position[1] - q[1]) * (b[0] - a[0])
      > EPS * Math.hypot(b[0] - a[0], b[1] - a[1])) {
      kind = 'rim'; detail = 'other_vessel';
    }
    hit = result(t, [target.position[0] + (rho > 0 ? (p[0] - target.position[0]) / rho : 1) * q[0],
      target.position[1] + q[1], target.position[2] + (rho > 0 ? (p[2] - target.position[2]) / rho : 0) * q[0]], kind, detail);
  };
  const mouth = target.inner.at(-1)!;
  if (target.sealed) segment([0, target.outerRim[1]], target.outerRim, 'rim');
  else segment([0, target.liquidY], [target.liquidRadius, target.liquidY], 'inside', 'liquid');
  segment(mouth, target.outerRim, 'rim');
  for (let i = 1; i < (target.outer?.length ?? 0); i++) segment(target.outer![i - 1], target.outer![i], 'rim', 'other_vessel');
  for (let i = 1; i < target.inner.length; i++) segment(target.inner[i - 1], target.inner[i], 'inside', 'wall_inner');
  return hit;
}
