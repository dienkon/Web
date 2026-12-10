import type { VesselState } from '../types/chemistry';
import type { PourParcel } from './pourTransport';
import type { ContourPoint } from '../science/vesselContours';
import type { LiquidAliquot } from '../handling/aliquot';
import { pourTargetPose, scalePourSample } from './pourTransport';
import { vesselContours } from '../science/vesselContours';
import { vesselInterior } from '../science/vesselDimensions';
import { vesselBodyTransform, vesselLocalToWorld, vesselWorldToLocal } from '../science/vesselScale';
import { vesselLiquidUp } from '../science/vesselLiquidBoundary';
import { advanceWallDropSurface, wallDropSurfaceMotion } from '../science/wallDropSurfaceAdvection';
import { wallDropCap, wallDropMotion, wallSurfaceFrame, wallSurfaceSection, wallHeightAtMeridian } from '../science/wallDropletGeometry';
import { createWallDrainageParcels } from './wallDrainage';
import { sameMolecularFormula } from '../science/speciesIdentity';

type Support = Pick<VesselState, 'id' | 'name' | 'type' | 'capacity_ml' | 'position' | 'rotationY' | 'rotationZ' | 'physicalMotion' | 'bodyRevision'>;
export interface SurfaceDropState {
  kind: 'outer' | 'rim' | 'plane';
  planeNormal?: 1 | -1;
  planeRadius?: number;
  y: number;
  theta: number;
  x?: number;
  z?: number;
  support: Support;
  motionLimit?: string;
  waterExchangeModel?: 'adiabatic-cap/pressure-driven';
  waterExchangeLimit?: string;
  thermalStatus?: string;
}
const snapshot = (v: Support): Support => structuredClone({ id: v.id, name: v.name, type: v.type, capacity_ml: v.capacity_ml,
  position: v.position, rotationY: v.rotationY, rotationZ: v.rotationZ, physicalMotion: v.physicalMotion, bodyRevision: v.bodyRevision });
const valid = (s: SurfaceDropState, v?: VesselState | null) => !!v && !v.isShattered && v.type === s.support.type
  && v.capacity_ml === s.support.capacity_ml && (v.bodyRevision ?? 0) === (s.support.bodyRevision ?? 0);
const posed = (v: Support) => v.position.every(Number.isFinite) && !!vesselLiquidUp(v as VesselState);
const supportFor = (s: SurfaceDropState, v?: VesselState | null): Support => valid(s, v) && posed(v!) ? v! : s.support;
const pointsFor = (s: SurfaceDropState): readonly ContourPoint[] => s.kind === 'outer' ? vesselContours(s.support.type).outer
  : [vesselInterior(s.support.type).points.at(-1)!, vesselContours(s.support.type).outer.at(-1)!];

/** A real exterior hit remains one finite owner. It is neither a second
 * ambient condensate source nor an immediate deposit below the glass. */
export function attachSurfaceDrop(air: PourParcel, sample: LiquidAliquot, target: VesselState): PourParcel | null {
  if (!air.pointDrop || air.trajectory.landingKind !== 'rim' || !(sample.mass_g > 0)
    || sample.contents.some(c => !sameMolecularFormula(c.formula, 'H2O') || (c.phase ?? c.state ?? 'l') !== 'l')) return null;
  const local = vesselWorldToLocal(target, air.trajectory.impactPos), theta = Math.atan2(local[2], local[0]);
  const outer = vesselContours(target.type).outer;
  const bottom = air.trajectory.detailKind === 'other_vessel' && Math.abs(local[1] - outer[0][1]) < 1e-7
    && outer[1][1] === outer[0][1] && Math.hypot(local[0], local[2]) <= outer[1][0];
  const kind = bottom || target.isSealed && air.trajectory.detailKind !== 'other_vessel' ? 'plane'
    : air.trajectory.detailKind === 'other_vessel' ? 'outer' : 'rim';
  return { ...air, id: air.id + '_surface', stage: 'surface', targetId: target.id, targetPose: pourTargetPose(target),
    elapsed_s: 0, arrivedFraction: 0, releasedVolume_ml: sample.volume_ml, sample: scalePourSample(sample, 1),
    surfaceDrop: { kind, y: local[1], theta, x: local[0], z: local[2], planeNormal: bottom ? -1 : 1,
      planeRadius: bottom ? outer[1][0] : outer.at(-1)![0], support: snapshot(target) } };
}

/** Read-only cap frame, also used while paused or after support removal. */
export function surfaceDropFrame(parcel: PourParcel, target?: VesselState | null) {
  const s = parcel.surfaceDrop!, support = supportFor(s, target);
  let point: [number, number, number], normal: [number, number, number];
  if (s.kind === 'plane') { point = [s.x!, s.y, s.z!]; normal = [0, s.planeNormal ?? 1, 0]; }
  else {
    const frame = wallSurfaceFrame(pointsFor(s), s.y, s.theta);
    point = frame.position;
    normal = frame.normal.map(n => n * (s.kind === 'rim' ? -1 : 1)) as [number, number, number];
    // Horizontal rim faces are excluded from meridional transport, but still
    // have a well-defined saved contact point and upward optical normal.
    if (s.kind === 'rim' && pointsFor(s)[0][1] === pointsFor(s)[1][1]) {
      point = [s.x!, s.y, s.z!]; normal = [0, 1, 0];
    }
  }
  const world = vesselLocalToWorld(support, point);
  const above = vesselLocalToWorld(support, point.map((p, i) => p + normal[i]) as [number, number, number]);
  const length = Math.hypot(...above.map((p, i) => p - world[i]));
  return { position: world, normal: above.map((p, i) => (p - world[i]) / length) as [number, number, number] };
}

export function detachSurfaceDrop(parcel: PourParcel, target?: VesselState | null, meridian_m_s = 0, azimuth_m_s = 0): PourParcel {
  const s = parcel.surfaceDrop!, support = supportFor(s, target), frame = surfaceDropFrame(parcel, target);
  const localFrame = wallSurfaceFrame(pointsFor(s), s.y, s.theta), meters = vesselBodyTransform(support).metersPerLocalUnit;
  const p = localFrame.position, azimuth = [-Math.sin(s.theta), 0, Math.cos(s.theta)];
  const origin = vesselLocalToWorld(support, p), moving = vesselLocalToWorld(support, p.map((x, i) => x
    + (localFrame.tangent[i] * meridian_m_s + azimuth[i] * azimuth_m_s) / meters) as [number, number, number]);
  const velocity = moving.map((x, i) => x - origin[i]) as [number, number, number];
  const [air] = createWallDrainageParcels([{ position: frame.position, outward: frame.normal, velocity,
    sourceId: support.id, sourceName: parcel.sourceName, sample: parcel.sample }], {}, parcel.duration_s);
  return { ...air, id: parcel.id + '_detached', sessionId: parcel.sessionId,
    allowSourceReentry: s.kind === 'plane' && s.planeNormal !== -1 };
}

/** Same assumed wetting/viscosity closure as engine wall condensate.
 * A lid is a plane; an outer cap follows both lathe tangents. Rim-spanning
 * caps and transfers over a crease stay finite with an explicit model limit. */
export function advanceSurfaceDrop(parcel: PourParcel, dt: number, target?: VesselState | null): PourParcel {
  if (!(dt > 0) || !Number.isFinite(dt)) return parcel;
  const old = parcel.surfaceDrop!;
  if (!valid(old, target)) return detachSurfaceDrop(parcel);
  if (!posed(target!)) return { ...parcel, surfaceDrop: { ...old, motionLimit: 'invalid-wall-orientation' } };
  if (old.kind === 'plane' && old.planeNormal !== -1 && !target!.isSealed) return detachSurfaceDrop(parcel, target);
  const s = { ...old, support: snapshot(target!), motionLimit: undefined }, next = { ...parcel, surfaceDrop: s, elapsed_s: parcel.elapsed_s + dt };
  const up = vesselLiquidUp(target!);
  if (!up) { s.motionLimit = 'invalid-wall-orientation'; return next; }
  const meters = vesselBodyTransform(target!).metersPerLocalUnit;
  const horizontalRim = s.kind === 'rim' && pointsFor(s)[0][1] === pointsFor(s)[1][1];
  if (s.kind === 'plane' || horizontalRim) {
    const g = Math.hypot(up[0], up[2]), mobility = wallDropMotion(parcel.sample.mass_g, parcel.sample.temperature_c, 1, g);
    if (mobility.motionLimit) { s.motionLimit = mobility.motionLimit; return next; }
    if (up[1] * (s.planeNormal ?? 1) < 0) { s.motionLimit = 'overhanging-plane-unavailable'; return next; }
    const maxR = (s.planeRadius ?? vesselContours(target!.type).outer.at(-1)![0]) - mobility.contactRadius_m / meters;
    const minR = horizontalRim ? pointsFor(s)[0][0] + mobility.contactRadius_m / meters : 0;
    const rho = Math.hypot(s.x!, s.z!);
    if (!(maxR > minR) || rho > maxR + 1e-10 || rho < minR - 1e-10) { s.motionLimit = 'plane-edge-transfer-unavailable'; return next; }
    if (!(mobility.speed_m_s > 0) || !(g > 0)) return next;
    const dx = -up[0] / g * mobility.speed_m_s * dt / meters, dz = -up[2] / g * mobility.speed_m_s * dt / meters;
    let fraction = 1;
    if (Math.hypot(s.x! + dx, s.z! + dz) >= maxR) {
      const A = dx * dx + dz * dz, B = 2 * (s.x! * dx + s.z! * dz), C = rho * rho - maxR * maxR;
      fraction = Math.max(0, Math.min(1, (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A)));
      s.motionLimit = 'plane-edge-transfer-unavailable';
    }
    if (minR > 0) {
      const A = dx * dx + dz * dz, B = 2 * (s.x! * dx + s.z! * dz), C = rho * rho - minR * minR;
      const discriminant = B * B - 4 * A * C;
      if (discriminant >= 0) {
        const enter = (-B - Math.sqrt(discriminant)) / (2 * A);
        if (enter >= 0 && enter <= fraction) { fraction = enter; s.motionLimit = 'plane-edge-transfer-unavailable'; }
      }
    }
    s.x! += dx * fraction; s.z! += dz * fraction; s.theta = Math.atan2(s.z!, s.x!);
    return next;
  }
  const points = pointsFor(s);
  const step = advanceWallDropSurface(parcel.sample.mass_g, parcel.sample.temperature_c, points, s.y, s.theta, dt, up,
    { metersPerLocalUnit: meters });
  s.y = step.y; s.theta = step.theta; s.motionLimit = step.motionLimit;
  if (s.kind === 'rim' && step.boundary) { s.motionLimit = 'rim-edge-transfer-unavailable'; return next; }
  if (s.kind === 'outer' && step.boundary === 'lower') {
    const motion = wallDropSurfaceMotion(parcel.sample.mass_g, parcel.sample.temperature_c, wallSurfaceSection(points, s.y), s.theta, up);
    return detachSurfaceDrop(next, target, motion.meridian_m_s, motion.azimuth_m_s);
  }
  return next;
}

/** Coalescence changes only touching caps on the same surface. The cap ledger
 * conserves water/moles and sensible enthalpy; no representative site budget. */
export function coalesceSurfaceDrops(parcels: readonly PourParcel[]): PourParcel[] {
  const result = [...parcels];
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < result.length; i++) for (let j = i + 1; j < result.length; j++) {
      const a = result[i], b = result[j], sa = a.surfaceDrop, sb = b.surfaceDrop;
      if (a.stage !== 'surface' || b.stage !== 'surface' || a.targetId !== b.targetId || sa?.kind !== sb?.kind || !sa || !sb) continue;
      const scale = vesselBodyTransform(sa.support).metersPerLocalUnit, A = a.sample.mass_g, B = b.sample.mass_g;
      if (sa.support.type !== sb.support.type || sa.support.capacity_ml !== sb.support.capacity_ml
        || sa.planeNormal !== sb.planeNormal || (sa.support.bodyRevision ?? 0) !== (sb.support.bodyRevision ?? 0)) continue;
      const radius = wallDropCap(A).contactRadius_m + wallDropCap(B).contactRadius_m;
      const planar = sa.kind === 'plane' || sa.kind === 'rim' && pointsFor(sa)[0][1] === pointsFor(sa)[1][1];
      let angle = (sb.theta - sa.theta) % (2 * Math.PI);
      if (angle > Math.PI) angle -= 2 * Math.PI; if (angle < -Math.PI) angle += 2 * Math.PI;
      const points = pointsFor(sa), u = wallSurfaceSection(points, sa.y).meridian, v = wallSurfaceSection(points, sb.y).meridian;
      const distance = planar ? Math.hypot(sb.x! - sa.x!, sb.z! - sa.z!)
        : Math.hypot(v - u, angle * wallSurfaceSection(points, (sa.y + sb.y) / 2).radius);
      if (distance * scale > radius) continue;
      const fraction = B / (A + B), state = { ...sa };
      if (planar) {
        state.x = sa.x! + (sb.x! - sa.x!) * fraction; state.z = sa.z! + (sb.z! - sa.z!) * fraction;
        state.theta = Math.atan2(state.z, state.x);
      } else {
        state.y = wallHeightAtMeridian(points, u + (v - u) * fraction); state.theta += angle * fraction;
      }
      const sample = { ...a.sample, mass_g: A + B, volume_ml: a.sample.volume_ml + b.sample.volume_ml,
        temperature_c: a.sample.temperature_c + (b.sample.temperature_c - a.sample.temperature_c) * fraction,
        contents: [{ formula: 'H2O', phase: 'l', mass_g: A + B,
          moles: [...a.sample.contents, ...b.sample.contents].reduce((sum, c) => sum + c.moles, 0) }] };
      result[i] = { ...a, sample, surfaceDrop: state }; result.splice(j--, 1);
      merged = true;
    }
  }
  return result;
}
