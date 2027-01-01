import { Ray, Vector3 } from 'three';
import { TRIPOD_TOP } from '../engine/benchPrepEngine';
import { burnerIsBurning } from '../engine/burnerEnergy';
import { LAB_PHYSICS } from '../engine/interactionEngine';
import { vesselInterior } from '../science/vesselDimensions';
import { vesselBodyTransform, vesselLocalToWorld } from '../science/vesselScale';
import type { BurnerState, VesselState } from '../types/chemistry';
import { stockReceiverProblem } from './stockDoseTarget';

type Point = [number, number, number];

/** Only a stock drop may target the flame. A prepared physical piece
 * still needs a load-bearing surface on the gauze. */
export function litBurnerAtRay(ray: Ray, burners: Record<string, BurnerState>): string | null {
  const base = new Vector3(), wick = new Vector3(), tip = new Vector3();
  let best: string | null = null, nearest = Infinity;
  for (const burner of Object.values(burners)) {
    if (!burnerIsBurning(burner)) continue;
    const [x, y, z] = burner.position;
    base.set(x, y + 0.35, z);
    wick.set(x, y + 0.65, z);
    tip.set(x, y + 1.25, z);
    // Match the visible glass body and the much narrower shaft/flame.
    if (ray.distanceSqToPoint(base) > 0.52 ** 2 && ray.distanceSqToSegment(wick, tip) > 0.19 ** 2) continue;
    const distance = ray.origin.distanceToSquared(wick);
    if (distance < nearest) { best = burner.id; nearest = distance; }
  }
  return best;
}
export type PrepLanding =
  | { kind: 'vessel'; id: string; position: Point; radius: number }
  | { kind: 'blocked'; id: string; position: Point; radius: number }
  | { kind: 'tripod'; id: string; position: Point; radius: number }
  | { kind: 'table'; position: Point; radius: number };

// Pick using the visible mouth and body at the current scale. A fixed plane
// misses tall glassware at shallow camera angles and captures empty table space.
export function prepLanding(ray: Ray, vessels: Record<string, VesselState>,
  burners: Record<string, BurnerState>, rinseId?: string): PrepLanding | null {
  const top = new Vector3(), bottom = new Vector3(), nearest = new Vector3();
  let best: PrepLanding | null = null;
  let score = Infinity;
  for (const vessel of Object.values(vessels)) {
    const problem = stockReceiverProblem(vessel,'solid');
    if (problem && !vessel.isSealed && !vessel.isShattered) continue;
    const interior = vesselInterior(vessel.type);
    const scale = vesselBodyTransform(vessel).scale;
    const position = vesselLocalToWorld(vessel, [0, interior.topY, 0]);
    top.set(...position);
    bottom.set(...vesselLocalToWorld(vessel, [0, interior.floorY, 0]));
    const radius = Math.max(.09, interior.points.at(-1)![0] * scale);
    const mouth = ray.distanceToPoint(top) / (radius + .09);
    const body = Math.sqrt(ray.distanceSqToSegment(bottom, top, nearest)) / (interior.maximumRadius * scale + .04);
    if (mouth > 1 && body > 1) continue;
    const rank = (mouth <= 1 ? mouth : 2 + body) + nearest.distanceTo(ray.origin) * .001;
    if (rank < score) {
      best = { kind: problem || vessel.id===rinseId ? 'blocked' : 'vessel', id: vessel.id, position, radius };
      score = rank;
    }
  }
  if (best) return best;
  for (const burner of Object.values(burners)) {
    const [x,y,z] = burner.position;
    top.set(x, y + TRIPOD_TOP, z);
    const distance = ray.distanceToPoint(top);
    if (distance < .64 && distance < score) {
      best = { kind: 'tripod', id: burner.id, position: [top.x,top.y,top.z], radius: .52 };
      score = distance;
    }
  }
  if (best) return best;
  if (ray.direction.y >= -1e-6) return null;
  const t = (LAB_PHYSICS.TABLE_SURFACE_Y - ray.origin.y) / ray.direction.y;
  if (t < 0) return null;
  const hit = ray.at(t, nearest);
  const { minX, maxX, minZ, maxZ } = LAB_PHYSICS.TABLE_BOUNDS;
  if (hit.x < minX || hit.x > maxX || hit.z < minZ || hit.z > maxZ) return null;
  return { kind: 'table', position: [hit.x,hit.y,hit.z], radius: .18 };
}
