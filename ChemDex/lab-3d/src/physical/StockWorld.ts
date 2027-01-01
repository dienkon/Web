import { MAX_SIMULATED_FRAME_SECONDS } from '../core/clock';
import RAPIER from '@dimforge/rapier3d-compat';
import { Quaternion, Vector3 } from 'three';
import { CONSTANTS } from '../core/units';
import { LAB_GEOMETRY } from '../core/labGeometry';
import { sceneToMeters } from '../science/sceneUnits';
import { stockFluidAt } from './stockFluidMotion';
import type { ColliderShape, Vec3, Quat } from './types';
import type { StockBoundaryFrame, StockContainerInput, StockGrainPose, StockGroupInput, StockWorldInput, StockWorldSnapshot } from './stockTypes';

const DT = 1 / 120;
const MAX_STEPS = MAX_SIMULATED_FRAME_SECONDS / DT;
// Condition millimetre contacts for Rapier's f32 geometry routines. All public
// inputs, force calculations and snapshots remain SI; only solver lengths use
// centimetres. Mass stays kg, hence solver force/impulse scales with length.
const S = 100;
const vec = (v: readonly number[]) => ({ x: v[0], y: v[1], z: v[2] });
const tuple = (v: { x: number; y: number; z: number }): Vec3 => [v.x, v.y, v.z];
const solver = (v: readonly number[]): Vec3 => [v[0] * S, v[1] * S, v[2] * S];
const si = (v: { x: number; y: number; z: number }): Vec3 => [v.x / S, v.y / S, v.z / S];
const quat = (q: Quat) => ({ x: q[0], y: q[1], z: q[2], w: q[3] });
type GrainShape = { desc: RAPIER.ColliderDesc; weight: number };
const coatedWireRadius = (coreRadius: number, length: number, coatingVolume_m3: number) => {
  if (!(coatingVolume_m3 > 0)) return coreRadius;
  const volume = (radius: number) => Math.PI * radius * radius * length + 4 * Math.PI * radius ** 3 / 3;
  const target = volume(coreRadius) + coatingVolume_m3;
  // The two end caps keep the envelope finite when the consumed core's
  // centerline tends to zero length. The same bare capsule is our baseline.
  let low = coreRadius, high = Math.cbrt(target * 3 / (4 * Math.PI));
  for (let i = 0; i < 32; i++) {
    const middle = (low + high) / 2;
    if (volume(middle) < target) low = middle; else high = middle;
  }
  return (low + high) / 2;
};
// A capsule is a segment swept by a ball. Moving its two endpoints by at
// most d and changing its radius by r bounds every surface change by d+r.
const capsuleChange = (before: RAPIER.ColliderDesc, after: RAPIER.ColliderDesc) => {
  if (!(before.shape instanceof RAPIER.Capsule) || !(after.shape instanceof RAPIER.Capsule)) return Infinity;
  const endpoints = (desc: RAPIER.ColliderDesc, shape: RAPIER.Capsule) => {
    const center = new Vector3(desc.translation.x, desc.translation.y, desc.translation.z);
    const q = desc.rotation, axis = new Vector3(0, shape.halfHeight, 0).applyQuaternion(new Quaternion(q.x, q.y, q.z, q.w));
    return [center.clone().add(axis), center.sub(axis)];
  };
  const a = endpoints(before, before.shape), b = endpoints(after, after.shape);
  return (Math.max(a[0].distanceTo(b[0]), a[1].distanceTo(b[1])) + Math.abs(before.shape.radius - after.shape.radius)) / S;
};
const convexChange = (before: RAPIER.ColliderDesc, after: RAPIER.ColliderDesc) => {
  if (!(before.shape instanceof RAPIER.ConvexPolyhedron) || !(after.shape instanceof RAPIER.ConvexPolyhedron)) return Infinity;
  const a = before.shape.vertices, b = after.shape.vertices;
  if (a.length !== b.length) return Infinity;
  let maximum = 0;
  for (let i = 0; i < a.length; i += 3) maximum = Math.max(maximum,
    Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]));
  return maximum / S;
};
type Grain = { body: RAPIER.RigidBody; colliders: RAPIER.Collider[]; owner: string; pose: StockGrainPose; group: StockGroupInput; escaped: boolean;
  carried: boolean; coating: { mass_g: number; volume_ml: number }; volume_m3: number; hullVolume_m3: number; collisionShapes: GrainShape[] };
let initialized: Promise<void> | undefined;

/** Lowest signed offset (m) of a grain's finite mesh relative to its center along a unit world axis. */
function grainMinExtentAlong(g: Grain, pose: StockGrainPose, worldAxis: Vector3): number {
  const sphereR = Math.cbrt(g.volume_m3 * 3 / (4 * Math.PI));
  if (g.group.powder || !g.group.vertices.length) return -sphereR;
  const localAxis = worldAxis.clone().applyQuaternion(new Quaternion(...pose.rotation).invert());
  const verts = g.group.vertices;
  let minDot = Infinity;
  for (let i = 0; i < verts.length; i += 3) {
    const dot = verts[i] * localAxis.x + verts[i + 1] * localAxis.y + verts[i + 2] * localAxis.z;
    if (dot < minDot) minDot = dot;
  }
  return Number.isFinite(minDot) ? minDot * pose.scale_m : -sphereR;
}

/** Actual SI rigid contacts for finite, mass-bearing stock pieces. Powder
 * bodies are coarse numerical carriers, not resolved primary dust grains. */
export class StockWorld {
  private world: RAPIER.World;
  private grains = new Map<string, Grain>();
  private containers = new Map<string, { body: RAPIER.RigidBody; input: StockContainerInput; min: number; max: number; radius: number }>();
  private reactions = new Map<string, Vec3>();
  private colliderContainer = new Map<number, string>();
  private sequence = 0;
  private accumulator = 0;
  private tick = 0;
  private appliedContacts: number[] = [];
  private input: StockWorldInput = { containers: [], contacts: [], spills: [] };
  static async create() { await (initialized ??= RAPIER.init()); return new StockWorld(); }
  private constructor() {
    this.world = new RAPIER.World({ x: 0, y: -CONSTANTS.g * S, z: 0 }); this.world.timestep = DT;
    this.world.integrationParameters.numSolverIterations = 10;
    // Rapier uses lengthUnit for broad-phase fat AABBs and resting thresholds,
    // not only for converting tolerances. Stock pieces are millimetres wide:
    // use a centimetre characteristic size in our centimetre solver space.
    // Setting this to S (one metre) makes every nearby wire segment a pair.
    this.world.integrationParameters.lengthUnit = 1;
    // Resolve the thin glass support at tens of micrometres; the default
    // compliant contact frequency permits ~0.3 mm static gravitational sag.
    this.world.integrationParameters.contact_natural_frequency = 240;
    // A ten-micrometre penetration allowance could swallow an entire
    // shrinking crystal. Keep the independent contact error at one micron.
    this.world.integrationParameters.normalizedAllowedLinearError = 0.0001;
    // Hard CCD handles arrival speed; predictive contacts only need to span
    // a small fraction of a millimetre near the glass, not an entire thin
    // wire cross-section.
    this.world.integrationParameters.normalizedPredictionDistance = 0.002;
    this.world.integrationParameters.maxCcdSubsteps = 4;
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(sceneToMeters(LAB_GEOMETRY.tableHalfWidth_scene) * S,
      sceneToMeters(LAB_GEOMETRY.tableThickness_scene / 2) * S, sceneToMeters(LAB_GEOMETRY.tableHalfDepth_scene) * S)
      .setTranslation(0, sceneToMeters(LAB_GEOMETRY.tableTop_scene - LAB_GEOMETRY.tableThickness_scene / 2) * S, 0).setFriction(0.6));
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(10 * S, 0.05 * S, 10 * S)
      .setTranslation(0, (sceneToMeters(LAB_GEOMETRY.floor_scene) - 0.05) * S, 0).setFriction(0.6));
  }
  private shape(shape: ColliderShape) {
    if (shape.kind === 'box') return RAPIER.ColliderDesc.cuboid(...solver(shape.halfExtents_m)).setTranslation(...solver(shape.center_m));
    if (shape.kind === 'ball') return RAPIER.ColliderDesc.ball(shape.radius_m * S).setTranslation(...solver(shape.center_m));
    if (shape.kind === 'cylinder') return RAPIER.ColliderDesc.cylinder(shape.halfHeight_m * S, shape.radius_m * S).setTranslation(...solver(shape.center_m));
    const center: Vec3 = [0, 0, 0];
    for (let axis = 0; axis < 3; axis++) {
      const values = shape.vertices_m.filter((_, i) => i % 3 === axis);
      center[axis] = (Math.min(...values) + Math.max(...values)) / 2;
    }
    const hull = RAPIER.ColliderDesc.convexHull(new Float32Array(shape.vertices_m.map((v, i) => (v - center[i % 3]) * S)));
    if (!hull) throw new Error('Invalid stock container hull'); return hull.setTranslation(...solver(center));
  }
  private supportCap(shape: ColliderShape) {
    if (shape.kind !== 'hull' || shape.vertices_m.length < 72) return null;
    const levels = [...new Set(shape.vertices_m.filter((_, i) => i % 3 === 1))].sort((a, b) => a - b);
    if (levels.length !== 2) return null;
    const [low, high] = levels;
    const ring = (y: number) => shape.vertices_m.flatMap((x, i) => i % 3 === 0 && shape.vertices_m[i + 1] === y
      ? [{ radius: Math.hypot(x, shape.vertices_m[i + 2]), angle: Math.atan2(shape.vertices_m[i + 2], x) }] : []);
    const bottom = ring(low), top = ring(high), n = top.length;
    if (n < 12 || bottom.length !== n) return null;
    const ro = Math.max(...top.map(p => p.radius)), rb = Math.max(...bottom.map(p => p.radius));
    if (top.some(p => Math.abs(p.radius - ro) > ro * 1e-6) || bottom.some(p => Math.abs(p.radius - rb) > rb * 1e-6)) return null;
    const angles = top.map(p => p.angle).sort((a, b) => a - b);
    if (angles.some((a, i) => (angles[(i + 1) % n] + (i + 1 === n ? Math.PI * 2 : 0) - a) > Math.PI * 2 / n + 1e-5)) return null;
    const halfHeight = (high - low) / 2;
    // The analytic support stays wholly inside the existing solid frustum.
    // Span its full depth: a thin cap creates an internal underside that can
    // push a shrinking grain down while the enclosing hull pushes it up,
    // trapping the grain inside the glass and falsely removing wet contact.
    // The original hull retains the chamfer and every external contact.
    const radius = Math.min(ro, rb) * Math.cos(Math.PI / n) - 1e-7;
    return radius > 0 ? RAPIER.ColliderDesc.cylinder(halfHeight * S, radius * S)
      .setTranslation(0, (high - halfHeight) * S, 0) : null;
  }
  /** A tiny shrinking hull can slip into the joint between the base bevel
   * and a wall wedge. Resolve only penetration of a stationary flat inner
   * floor, within its footprint and above the outside of the glass. */
  private supportSmallGrain(g: Grain) {
    if (g.escaped || g.carried || g.body.isKinematic() || g.pose.scale_m > 0.002
      || g.group.wire || g.group.convexParts?.length) return;
    const cup = this.containers.get(g.owner), points = cup?.input.cavity?.points;
    if (!cup || !points || points.length < 2 || points[0][1] !== points[1][1] || !(points[1][0] > 0)) return;
    const q = cup.body.rotation();
    if (Math.abs(q.x) + Math.abs(q.z) > 1e-6) return;
    const origin = cup.body.translation(), center = g.body.translation();
    const height = (center.y - origin.y) / S, floor = points[1][1];
    if (height < cup.min || height > floor + 0.003 ||
        Math.hypot(center.x - origin.x, center.z - origin.z) > points[1][0] * S) return;
    const rotation = g.body.rotation();
    const bottom = height + grainMinExtentAlong(g, { ...g.pose,
      rotation: [rotation.x, rotation.y, rotation.z, rotation.w] }, new Vector3(0, 1, 0));
    const overlap = floor - bottom;
    if (overlap <= 0.00002) return;
    g.body.setTranslation({ x: center.x, y: center.y + overlap * S, z: center.z }, true);
    const velocity = g.body.linvel();
    if (velocity.y < 0) g.body.setLinvel({ x: velocity.x, y: 0, z: velocity.z }, true);
  }
  private wireShapes(group: StockGroupInput, coreScale: number, coatingVolume_m3: number) {
    const wire = group.wire;
    if (!wire || wire.points.length < 2 || !(wire.radius > 0)) return null;
    const points = wire.points.map(point => new Vector3(...point).multiplyScalar(coreScale));
    const segments: { a: Vector3; b: Vector3; direction: Vector3; materialLength: number; deviation: number }[] = [];
    for (let i = 0; i < points.length - 1;) {
      let end = i + 1, deviation = 0;
      if (i + 2 < points.length) {
        const direction = points[i + 2].clone().sub(points[i]), lengthSquared = direction.lengthSq();
        if (lengthSquared > 1e-20) {
          const t = Math.max(0, Math.min(1, points[i + 1].clone().sub(points[i]).dot(direction) / lengthSquared));
          const error = points[i + 1].distanceTo(points[i].clone().addScaledVector(direction, t));
          // Enclose the original two straight stations in one capsule. The
          // radius grows by their measured chord error (at most 50 um and
          // one fifth of the wire radius); larger bends retain both contacts.
          if (error <= Math.min(0.00005, wire.radius * coreScale * 0.2)) { end = i + 2; deviation = error; }
        }
      }
      const a = points[i], b = points[end], direction = b.clone().sub(a);
      let materialLength = 0;
      for (let j = i; j < end; j++) materialLength += points[j].distanceTo(points[j + 1]);
      if (direction.lengthSq() > 1e-20) segments.push({ a, b, direction, materialLength, deviation });
      i = end;
    }
    const length = segments.reduce((sum, segment) => sum + segment.materialLength, 0);
    // Add the equivalent compact coating volume radially around the same wire.
    // Capsule overlap/end caps are a contact-envelope approximation; chemical
    // mass and buoyancy always use the separate material-volume ledger.
    const radius = coatedWireRadius(wire.radius * coreScale, length, coatingVolume_m3);
    if (!segments.length || !(radius > 0)) return null;
    return segments.map(segment => {
      const segmentLength = segment.direction.length();
      const center = segment.a.clone().add(segment.b).multiplyScalar(S / 2);
      const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), segment.direction.normalize());
      // Separate convex contacts preserve the wire's hole and support arcs.
      // Splitting the material mass by arc length keeps body mass/inertia
      // finite; overlapping capsule caps never add chemical material.
      return { desc: RAPIER.ColliderDesc.capsule(segmentLength * S / 2, (radius + segment.deviation) * S)
        .setTranslation(center.x, center.y, center.z).setRotation(rotation), weight: segment.materialLength / length };
    });
  }
  private sheetShapes(group: StockGroupInput, scale: number): GrainShape[] | null {
    if (!group.convexParts?.length) return null;
    const volume = group.convexParts.reduce((sum, part) => sum + part.volume, 0);
    if (!(volume > 0)) return null;
    return group.convexParts.map(part => {
      const desc = RAPIER.ColliderDesc.convexHull(new Float32Array(part.vertices.map(value => value * scale * S)));
      if (!desc) throw new Error(`Degenerate sheet prism ${group.formula}`);
      return { desc, weight: part.volume / volume };
    });
  }
  private create(owner: string, group: StockGroupInput, mass_g: number, position_m: Vec3, rotation: Quat,
    velocity_m_s: Vec3 = [0, 0, 0], angularVelocity_rad_s: Vec3 = [0, 0, 0], restored?: StockGrainPose, specimenId?: string) {
    const id = restored?.id ?? specimenId ?? `stock:${++this.sequence}`;
    if (group.specimenVertices?.[id]) group = { ...group, vertices: group.specimenVertices[id] };
    const scale = Math.cbrt(mass_g / 1000 / group.density_kg_m3 / group.unitVolume);
    const coating = group.carrierCoatings?.[id] ?? { mass_g: 0, volume_ml: 0 };
    const coreVolume = mass_g / 1000 / group.density_kg_m3, volume_m3 = coreVolume + coating.volume_ml * 1e-6;
    // Equivalent-volume collision envelope, not resolved dendrite contacts.
    // The published pose retains CORE scale; the renderer adds its own coating.
    const collisionScale = scale * Math.cbrt(volume_m3 / coreVolume);
    // A fixed 5 mm prediction envelope dwarfs grains near dissolution,
    // creating speculative contacts beyond the actual glass floor.
    const contactPrediction_m = group.wire ? 0 : Math.min(0.005, collisionScale * 0.5);
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...solver(position_m)).setRotation(quat(rotation))
      .setLinvel(...solver(velocity_m_s)).setAngvel(vec(angularVelocity_rad_s)).setCcdEnabled(true)
      .setSoftCcdPrediction(contactPrediction_m * S).setUserData({ stockId: id }));
    const wire = !group.powder ? this.wireShapes(group, scale, coating.volume_ml * 1e-6) : null;
    const descriptors = wire ?? (!group.powder ? this.sheetShapes(group, collisionScale) : null) ?? [{ desc: group.powder ? RAPIER.ColliderDesc.ball(Math.cbrt(volume_m3 * 3 / (4 * Math.PI)) * S)
      : RAPIER.ColliderDesc.convexHull(new Float32Array(group.vertices.map(x => x * collisionScale * S))), weight: 1 }];
    if (descriptors.some(item => !item.desc)) { this.world.removeRigidBody(body); throw new Error(`Degenerate stock grain ${group.formula}`); }
    const totalMass_kg = (mass_g + coating.mass_g) / 1000;
    const colliders = descriptors.map(item => this.world.createCollider(item.desc.setMass(totalMass_kg * item.weight)
      .setFriction(group.powder ? 0.55 : 0.42).setRestitution(group.powder ? 0.06 : 0.22), body));
    const pose: StockGrainPose = { id, formula: group.formula, mass_g, scale_m: scale, position_m, rotation,
      velocity_m_s, angularVelocity_rad_s, sleeping: false, powder: group.powder };
    this.grains.set(id, { body, colliders, owner, group, pose, escaped: false, carried: false, coating, volume_m3, hullVolume_m3: volume_m3, collisionShapes: descriptors });
    const suffix = Number(id.split(':').at(-1)); if (Number.isSafeInteger(suffix)) this.sequence = Math.max(this.sequence, suffix);
  }
  private resize(g: Grain, group: StockGroupInput, mass_g: number) {
    if (group.convexParts?.length && !group.powder && mass_g > 1e-12) {
      const scale = Math.cbrt(mass_g / 1000 / group.density_kg_m3 / group.unitVolume);
      const coating = group.carrierCoatings?.[g.pose.id] ?? { mass_g: 0, volume_ml: 0 };
      const coreVolume = mass_g / 1000 / group.density_kg_m3;
      const volume_m3 = coreVolume + coating.volume_ml * 1e-6;
      const next = this.sheetShapes(group, scale * Math.cbrt(volume_m3 / coreVolume))!;
      if (next.length === g.colliders.length) {
        // Keep the body and its CCD trajectory while material is consumed.
        // Accumulated shape lag is bounded by 5 um, half the solver allowance.
        const rebuild = next.some((shape, i) => convexChange(g.collisionShapes[i].desc, shape.desc) > 0.000005);
        g.colliders.forEach((collider, i) => {
          if (rebuild) collider.setShape(next[i].desc.shape);
          collider.setMass((mass_g + coating.mass_g) / 1000 * next[i].weight);
        });
        if (rebuild) g.collisionShapes = next;
        g.body.recomputeMassPropertiesFromColliders();
        g.pose = { ...g.pose, mass_g, scale_m: scale };
        g.coating = coating; g.group = group; g.volume_m3 = volume_m3;
        return;
      }
    }
    if (group.wire && !group.powder && mass_g > 1e-12) {
      const scale = Math.cbrt(mass_g / 1000 / group.density_kg_m3 / group.unitVolume);
      const coating = group.carrierCoatings?.[g.pose.id] ?? { mass_g: 0, volume_ml: 0 };
      const next = this.wireShapes(group, scale, coating.volume_ml * 1e-6);
      if (next?.length === g.collisionShapes.length
        && next.every((shape, i) => capsuleChange(g.collisionShapes[i].desc, shape.desc) <= 0.000005)) {
        // Preserve contacts until the accumulated surface change reaches
        // 5 um, below the solver's 10 um allowance. The reference descriptors
        // remain the LAST BUILT geometry, so repeated tiny changes cannot
        // accumulate unbounded shape lag. Material and buoyancy stay exact.
        const mass_kg = (mass_g + coating.mass_g) / 1000;
        g.colliders.forEach((collider, i) => collider.setMass(mass_kg * next[i].weight));
        g.body.recomputeMassPropertiesFromColliders();
        g.pose = { ...g.pose, mass_g, scale_m: scale };
        g.coating = coating; g.group = group;
        g.volume_m3 = mass_g / 1000 / group.density_kg_m3 + coating.volume_ml * 1e-6;
        return;
      }
    }
    if (group.powder && mass_g > 1e-12 && g.colliders.length === 1) {
      const scale = Math.cbrt(mass_g / 1000 / group.density_kg_m3 / group.unitVolume);
      const coating = group.carrierCoatings?.[g.pose.id] ?? { mass_g: 0, volume_ml: 0 };
      const coreVolume = mass_g / 1000 / group.density_kg_m3;
      const volume_m3 = coreVolume + coating.volume_ml * 1e-6;
      const newRadius = Math.cbrt(volume_m3 * 3 / (4 * Math.PI));
      // Compare with the collider actually installed. Small ledger changes
      // accumulate even when each frame shrinks the grain by less than 5 µm.
      const oldRadius = Math.cbrt(g.hullVolume_m3 * 3 / (4 * Math.PI));
      const collider = g.colliders[0];
      if (Math.abs(newRadius - oldRadius) > 0.000005) {
        const desc = RAPIER.ColliderDesc.ball(newRadius * S);
        collider.setShape(desc.shape);
        g.collisionShapes = [{ desc, weight: 1 }];
        g.hullVolume_m3 = volume_m3;
        g.body.wakeUp();
      }
      collider.setMass((mass_g + coating.mass_g) / 1000);
      g.body.recomputeMassPropertiesFromColliders();
      g.pose = { ...g.pose, mass_g, scale_m: scale };
      g.coating = coating; g.group = group; g.volume_m3 = volume_m3;
      return;
    }
    if (!group.powder && !group.wire && !group.convexParts?.length && mass_g > 1e-12 && g.colliders.length === 1) {
      const scale = Math.cbrt(mass_g / 1000 / group.density_kg_m3 / group.unitVolume);
      const coating = group.carrierCoatings?.[g.pose.id] ?? { mass_g: 0, volume_ml: 0 };
      const coreVolume = mass_g / 1000 / group.density_kg_m3;
      const volume_m3 = coreVolume + coating.volume_ml * 1e-6;
      // Compare with the last BUILT hull. Comparing consecutive ledger deltas
      // kept the initial collision shape forever at high frame rates.
      const relVolDiff = Math.abs(volume_m3 - g.hullVolume_m3) / Math.max(1e-15, g.hullVolume_m3);
      if (relVolDiff <= (group.formula === 'Fe (nail)' ? .003 : .015)) {
        // Keep Rapier rigid body & resting contacts alive across micro-steps of reaction consumption/plating.
        g.colliders[0].setMass((mass_g + coating.mass_g) / 1000);
        g.body.recomputeMassPropertiesFromColliders();
        g.pose = { ...g.pose, mass_g, scale_m: scale };
        g.coating = coating; g.group = group; g.volume_m3 = volume_m3;
        return;
      }
    }
    const p = this.pose(g);
    this.world.removeRigidBody(g.body); this.grains.delete(p.id);
    if (mass_g > 1e-12) this.create(g.owner, group, mass_g, p.position_m, p.rotation,
      p.velocity_m_s, p.angularVelocity_rad_s, { ...p, mass_g });
  }
  sync(input: StockWorldInput) {
    this.input = input; this.appliedContacts = [];
    // Reserve every restored identity before creating any fresh dose bodies.
    // A new dose in the first vessel must not overwrite a later saved grain.
    for (const p of [...input.containers.flatMap(v => v.saved ?? []), ...input.spills]) {
      const suffix = Number(p.id.split(':').at(-1));
      if (Number.isSafeInteger(suffix)) this.sequence = Math.max(this.sequence, suffix);
    }
    const removeContainer = (id: string, body: RAPIER.RigidBody) => {
      for (let i = 0; i < body.numColliders(); i++) this.colliderContainer.delete(body.collider(i).handle);
      this.world.removeRigidBody(body); this.containers.delete(id);
    };
    const alive = new Set(input.containers.map(v => v.id));
    for (const [id, container] of this.containers) if (!alive.has(id)) removeContainer(id, container.body);
    for (const v of input.containers) {
      let old = this.containers.get(v.id);
      if (old && old.input.shapeKey !== v.shapeKey) { removeContainer(v.id, old.body); old = undefined; }
      if (!old) {
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...solver(v.position_m)).setRotation(quat(v.rotation)));
        for (const s of v.colliders) {
          this.colliderContainer.set(this.world.createCollider(this.shape(s).setFriction(0.45), body).handle, v.id);
          const cap = this.supportCap(s);
          if (cap) this.colliderContainer.set(this.world.createCollider(cap.setFriction(0.45), body).handle, v.id);
        }
        const ys = v.colliders.flatMap(c => c.kind === 'hull' ? c.vertices_m.filter((_, i) => i % 3 === 1)
          : c.kind === 'box' ? [c.center_m[1] - c.halfExtents_m[1], c.center_m[1] + c.halfExtents_m[1]]
            : c.kind === 'cylinder' ? [c.center_m[1] - c.halfHeight_m, c.center_m[1] + c.halfHeight_m] : [c.center_m[1]]);
        const radius = Math.max(0, ...v.colliders.map(c => c.kind === 'hull' ? Math.max(...c.vertices_m.filter((_, i) => i % 3 !== 1).map(Math.abs))
          : c.kind === 'box' ? Math.max(c.halfExtents_m[0], c.halfExtents_m[2]) : c.radius_m));
        old = { body, input: v, min: ys.length ? Math.min(...ys) : 0, max: ys.length ? Math.max(...ys) : 0, radius }; this.containers.set(v.id, old);
      }
      // A changed fluid boundary can remove support from a sleeping floater.
      // Dry, unchanged contacts keep their sleeping bodies and cost no work.
      const beforeFluid = old.input.fluid, afterFluid = v.fluid;
      const fluidChanged = !!beforeFluid !== !!afterFluid || beforeFluid && afterFluid
        && (Math.abs(beforeFluid.offset_m - afterFluid.offset_m) > 1e-6
          || beforeFluid.density_kg_m3 !== afterFluid.density_kg_m3
          || beforeFluid.normal.some((x, i) => Math.abs(x - afterFluid.normal[i]) > 1e-6));
      if (fluidChanged) for (const g of this.grains.values()) if (g.owner === v.id && !g.escaped && !g.carried) g.body.wakeUp();
      old.input = v;
      if (v.restore) {
        old.body.setTranslation(vec(solver(v.position_m)), true); old.body.setRotation(quat(v.rotation), true);
        old.body.setNextKinematicTranslation(vec(solver(v.position_m))); old.body.setNextKinematicRotation(quat(v.rotation));
      }
      for (const p of v.saved ?? []) {
        const g = this.grains.get(p.id);
        if (g?.escaped && v.groups.some(s => s.formula === p.formula)) { g.owner = v.id; g.escaped = false; }
      }
      if (v.restore) for (const [id, g] of this.grains) if (g.owner === v.id && !g.escaped) { this.world.removeRigidBody(g.body); this.grains.delete(id); }
      for (const group of v.groups) {
        let bodies = [...this.grains.values()].filter(g => g.owner === v.id && g.pose.formula === group.formula && !g.escaped);
        const contacts = input.contacts.filter(c => c.vesselId === v.id && c.formula === group.formula);
        if (!bodies.length && v.saved?.some(p => p.formula === group.formula)) {
          const saved = v.saved.filter(p => p.formula === group.formula && p.mass_g > 1e-12), mass = saved.reduce((s, p) => s + p.mass_g, 0);
          for (const p of saved) this.create(v.id, group, p.mass_g * Math.min(1, group.mass_g / mass), p.position_m, p.rotation, p.velocity_m_s, p.angularVelocity_rad_s, p);
          bodies = [...this.grains.values()].filter(g => g.owner === v.id && g.pose.formula === group.formula && !g.escaped);
        }
        // The chemical contact ledger can consume one wet carrier while its
        // dry siblings retain their full mass. Apply those IDs at the worker's
        // current pose, including zero-mass acknowledgements. A legacy snapshot
        // exceeding the actual inventory still uses the aggregate fallback.
        const targets = (v.saved ?? []).filter(p => p.formula === group.formula && Number.isFinite(p.mass_g) && p.mass_g >= 0);
        if (targets.reduce((sum, p) => sum + p.mass_g, 0) <= group.mass_g + Math.max(1e-12, group.mass_g * 1e-9)) {
          const byId = new Map(targets.map(p => [p.id, p.mass_g]));
          for (const g of bodies) {
            const mass = byId.get(g.pose.id);
            if (mass !== undefined && Math.abs(mass - g.pose.mass_g) > Math.max(1e-12, g.pose.mass_g * 1e-9)) this.resize(g, group, mass);
          }
          bodies = [...this.grains.values()].filter(g => g.owner === v.id && g.pose.formula === group.formula && !g.escaped);
        }
        const current = bodies.reduce((s, g) => s + g.pose.mass_g, 0), delta = group.mass_g - current;
        if (delta > Math.max(1e-9, group.mass_g * 1e-7)) {
          if (contacts.some(c => !c.resolved)) continue;
          const births = contacts.flatMap(c => c.pieces).filter(p => !p.specimenId || !this.grains.has(p.specimenId));
          const total = births.reduce((s, p) => s + p.mass_g, 0);
          if (births.length) for (const p of births) this.create(v.id, group, delta * p.mass_g / total, p.position_m, p.rotation, p.velocity_m_s, p.angularVelocity_rad_s, undefined, p.specimenId);
          else {
            const seeds = group.seed.filter(p => !p.specimenId || !this.grains.has(p.specimenId));
            const weight = seeds.reduce((sum, p) => sum + (p.mass_g ?? 1), 0);
            for (const p of seeds) this.create(v.id, group, delta * (p.mass_g ?? 1) / weight, p.position_m, p.rotation,
              undefined, undefined, undefined, p.specimenId);
          }
        } else if (delta < -Math.max(1e-9, group.mass_g * 1e-7)) {
          // Dissolution/reaction changes mass and shape together, retaining pose
          // and momentum per surviving mass, never shifting to a new grid.
          for (const g of bodies) this.resize(g, group, g.pose.mass_g * group.mass_g / current);
        }
        for (const g of [...this.grains.values()]) if (g.owner === v.id && g.pose.formula === group.formula && !g.escaped) {
          const coating = group.carrierCoatings?.[g.pose.id];
          if (g.coating.mass_g !== (coating?.mass_g ?? 0) || g.coating.volume_ml !== (coating?.volume_ml ?? 0)) this.resize(g, group, g.pose.mass_g);
        }
        // A single nail stays in the clamp until release. Keep its carrier
        // identity across changes in core mass and copper coating.
        if (group.formula === 'Fe (nail)') {
          const nails = [...this.grains.values()].filter(g => g.owner === v.id && !g.escaped && g.pose.formula === group.formula);
          for (const g of nails) {
            if (v.heldNail && nails.length === 1) {
              const target = vec(solver(v.heldNail.position_m));
              const rotation = quat(v.heldNail.rotation);
              g.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
              g.body.setTranslation(target, true);
              g.body.setNextKinematicTranslation(target);
              g.body.setRotation(rotation, true);
              g.body.setNextKinematicRotation(rotation);
            } else if (g.body.isKinematic()) {
              g.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
              g.body.setLinvel(vec([0,0,0]), true);
              g.body.setAngvel(vec([0,0,0]), true);
            }
          }
        }
        for (const c of contacts) if (c.resolved) this.appliedContacts.push(c.id);
      }
    }
    for (const c of input.contacts) if (c.resolved && !input.containers.some(v => v.id === c.vesselId && v.groups.some(g => g.formula === c.formula))) this.appliedContacts.push(c.id);
    const spilled = new Set(input.spills.map(p => p.id));
    for (const p of input.spills) {
      let g = this.grains.get(p.id);
      // Chemistry can reduce mass while this Worker advances old boundary
      // samples. Rebuild at the CURRENT pose, unless explicitly restoring a save.
      let current = p;
      const coating = p.group?.carrierCoatings?.[p.id];
      if (g && (p.restore || Math.abs(g.pose.mass_g - p.mass_g) > 1e-10
        || g.coating.mass_g !== (coating?.mass_g ?? 0) || g.coating.volume_ml !== (coating?.volume_ml ?? 0))) {
        if (!p.restore) current = { ...p, ...this.pose(g), mass_g: p.mass_g };
        this.world.removeRigidBody(g.body); this.grains.delete(p.id); g = undefined;
      }
      if (!g && p.group && p.mass_g > 0) { this.create(p.vesselId, p.group, p.mass_g, current.position_m, current.rotation, current.velocity_m_s, current.angularVelocity_rad_s, current); g = this.grains.get(p.id); }
      if (g) g.escaped = true;
    }
    for (const [id, g] of this.grains) {
      const owner = input.containers.find(v => v.id === g.owner), exists = owner?.groups.some(s => s.formula === g.pose.formula && s.mass_g > 0);
      if ((!g.escaped && !exists) || (g.escaped && !spilled.has(id))) { this.world.removeRigidBody(g.body); this.grains.delete(id); }
    }
  }
  private pose(g: Grain): StockGrainPose {
    const q = g.body.rotation();
    let contacting = false;
    for (const collider of g.colliders) {
      if (contacting) break;
      this.world.contactPairsWith(collider, other => {
        if (contacting) return;
        this.world.contactPair(collider, other, m => {
          // Sleeping bodies retain geometric manifolds but need no active
          // solver contacts. Their close support is still a resting contact.
          if (m.numSolverContacts() > 0 || g.body.isSleeping()) for (let i = 0; i < m.numContacts(); i++) {
            if (m.contactDist(i) / S <= 2e-5) contacting = true;
          }
        });
      });
    }
    return { ...g.pose, position_m: si(g.body.translation()), rotation: [q.x, q.y, q.z, q.w],
      velocity_m_s: si(g.body.linvel()), angularVelocity_rad_s: tuple(g.body.angvel()), sleeping: g.body.isSleeping(), contacting };
  }
  advance(seconds: number, paused: boolean) {
    this.reactions.clear();
    if (!paused && Number.isFinite(seconds)) this.accumulator += Math.min(MAX_SIMULATED_FRAME_SECONDS, Math.max(0, seconds));
    const count = Math.min(MAX_STEPS, Math.floor((this.accumulator + 1e-12) / DT));
    const starts = new Map([...this.containers].map(([id, c]) => {
      const q = c.body.rotation();
      return [id, { position: new Vector3(...si(c.body.translation())), rotation: new Quaternion(q.x, q.y, q.z, q.w) }];
    }));
    const _swTargetPos = new Vector3();
    const _swTargetQuat = new Quaternion();
    const _swLerpPos = new Vector3();
    const _swLerpQuat = new Quaternion();
    for (let steps = 0; !paused && this.accumulator + 1e-12 >= DT && steps < MAX_STEPS; steps++) {
      const targets = new Map<string, { position: Vector3; rotation: Quaternion; fromPosition: Vector3; fromRotation: Quaternion }>();
      let sweep = 0;
      for (const [id, c] of this.containers) {
        const start = starts.get(id)!, t = (steps + 1) / count;
        _swTargetPos.set(c.input.position_m[0], c.input.position_m[1], c.input.position_m[2]);
        _swTargetQuat.set(c.input.rotation[0], c.input.rotation[1], c.input.rotation[2], c.input.rotation[3]);
        const p = start.position.clone().lerp(_swTargetPos, t);
        const q = start.rotation.clone().slerp(_swTargetQuat, t);
        const curT = c.body.translation();
        const fromPosition = new Vector3(curT.x / S, curT.y / S, curT.z / S), rotation = c.body.rotation();
        const fromRotation = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
        sweep = Math.max(sweep, fromPosition.distanceTo(p) + fromRotation.angleTo(q) * Math.hypot(c.radius, Math.max(Math.abs(c.min), Math.abs(c.max))));
        if (fromPosition.distanceToSquared(p) > 1e-16 || fromRotation.angleTo(q) > 1e-7) {
          c.body.wakeUp();
          for (const g of this.grains.values()) if (g.owner === id && !g.escaped && !g.carried) g.body.wakeUp();
        }
        targets.set(id, { position: p, rotation: q, fromPosition, fromRotation });
      }
      const momentum = new Map<string, { before: Vec3; mass: number }>();
      for (const g of this.grains.values()) if (!g.escaped && !g.carried && !g.body.isKinematic()) {
        const row = momentum.get(g.owner) ?? { before: [0, 0, 0] as Vec3, mass: 0 }, v = si(g.body.linvel()), mass = g.body.mass();
        row.mass += mass; for (let i = 0; i < 3; i++) row.before[i] += mass * v[i]; momentum.set(g.owner, row);
      }
      for (const g of this.grains.values()) {
        // A free grain can cross an entire moving grain in a single 120 Hz
        // tick. Refine the existing contact step only near a loaded receiver.
        if (g.escaped && momentum.size && !g.body.isSleeping()) {
          const velocity = g.body.linvel();
          const travel = DT * Math.hypot(velocity.x, velocity.y, velocity.z) / S;
          if (travel > Math.max(sweep, 0.001)) {
            const p = g.body.translation();
            for (const id of momentum.keys()) {
              const target = targets.get(id), c = this.containers.get(id);
              if (!target || !c) continue;
              const reach = Math.hypot(c.radius, Math.max(Math.abs(c.min), Math.abs(c.max))) + travel;
              if (Math.hypot(p.x / S - target.position.x, p.y / S - target.position.y,
                p.z / S - target.position.z) <= reach) {
                sweep = travel;
                break;
              }
            }
          }
        }
        if (g.escaped || g.carried || g.body.isKinematic()) continue;
        const fluid = this.containers.get(g.owner)?.input.fluid; g.body.resetForces(false);
        if (fluid) {
          const position = si(g.body.translation()), p = vec(position), radius = g.colliders[0].shape instanceof RAPIER.Ball ? g.colliders[0].shape.radius / S
            : Math.cbrt(g.volume_m3 * 3 / (4 * Math.PI));
          const carrier = stockFluidAt(position, fluid), depth = carrier.depth_m;
          const h = Math.max(0, Math.min(2 * radius, depth + radius)), immersed = Math.PI * h * h * (radius - h / 3);
          const volume = g.volume_m3, mass = g.body.mass(), fraction = Math.min(1, immersed / Math.max(volume, 1e-20));
          const buoyancy = fluid.density_kg_m3 * volume * fraction * CONSTANTS.g;
          // Rapier's sleep threshold can stop a slowly rising, nearly neutral
          // grain. An unresolved upward force or a driven carrier must wake it.
          const driven = fraction > 0 && (Math.abs(carrier.spin_rad_s) > 1e-8 || Math.hypot(...carrier.velocity_m_s) > 1e-6);
          const wake = driven || buoyancy - mass * CONSTANTS.g > mass * 0.01;
          g.body.addForce({ x: 0, y: buoyancy * S, z: 0 }, wake);
          if (g.body.isSleeping()) continue;
          const velocity = si(g.body.linvel()), slip = velocity.map((u, i) => u - carrier.velocity_m_s[i]), speed = Math.hypot(...slip);
          const k = (6 * Math.PI * fluid.viscosity_Pas * radius + 0.5 * fluid.density_kg_m3 * 0.8 * Math.PI * radius ** 2 * speed) * fraction;
          const attenuation = 1 - Math.exp(-k * DT / mass);
          g.body.applyImpulse(vec(solver(slip.map(x => -x * mass * attenuation))), driven);
          if (driven) {
            const inertia = 0.4 * mass * radius * radius;
            const relax = -Math.expm1(-8 * Math.PI * fluid.viscosity_Pas * radius ** 3 * fraction * DT / Math.max(1e-20, inertia));
            g.body.applyTorqueImpulse({ x: 0, y: (carrier.spin_rad_s - g.body.angvel().y) * inertia * relax * S * S, z: 0 }, true);
          }
        }
      }
      // Moving thin glass can otherwise sweep past a nearly stationary grain:
      // dynamic-body CCD alone does not sweep both bodies simultaneously.
      // Bound boundary travel to 1 mm per contact substep (up to 16). The
      // external clock, force accounting and snapshots remain at 120 Hz.
      const contactSteps = Math.max(1, Math.min(16, Math.ceil(sweep / 0.001)));
      this.world.timestep = DT / contactSteps;
      for (let substep = 1; substep <= contactSteps; substep++) {
        for (const [id, target] of targets) {
          const body = this.containers.get(id)!.body, t = substep / contactSteps;
          _swLerpPos.copy(target.fromPosition).lerp(target.position, t).multiplyScalar(S);
          _swLerpQuat.copy(target.fromRotation).slerp(target.rotation, t);
          body.setNextKinematicTranslation(_swLerpPos);
          body.setNextKinematicRotation(_swLerpQuat);
        }
        this.world.step();
      }
      this.world.timestep = DT;
      if (sweep < 1e-7) for (const g of this.grains.values()) this.supportSmallGrain(g);
      // Momentum balance includes friction, pressure/drag and all internal
      // grain contacts. Unlike a last solver-substep manifold impulse, this
      // is the complete reaction impulse over the fixed physical step.
      for (const g of this.grains.values()) if (!g.escaped && !g.carried && !g.body.isKinematic()) {
        const row = momentum.get(g.owner)!, v = si(g.body.linvel()), mass = g.body.mass();
        for (let i = 0; i < 3; i++) row.before[i] -= mass * v[i];
      }
      for (const [owner, row] of momentum) {
        const reaction = this.reactions.get(owner) ?? [0, 0, 0];
        for (let i = 0; i < 3; i++) reaction[i] += row.before[i] - (i === 1 ? row.mass * CONSTANTS.g * DT : 0);
        this.reactions.set(owner, reaction);
      }
      this.accumulator -= DT; this.tick++;
    }
    return this.snapshot();
  }
  snapshot(): StockWorldSnapshot {
    const escapes: StockWorldSnapshot['escapes'] = [], captures: StockWorldSnapshot['captures'] = [], grains: StockWorldSnapshot['grains'] = [];
    for (const g of this.grains.values()) {
      const pose = this.pose(g), container = this.containers.get(g.owner), v = container?.input;
      if (v && container && v.colliders.length && !g.escaped) {
        const q = container.body.rotation();
        const containerQuat = new Quaternion(q.x, q.y, q.z, q.w);
        const local = new Vector3(...pose.position_m).sub(new Vector3(...si(container.body.translation()))).applyQuaternion(containerQuat.clone().invert());
        const containerUp = new Vector3(0, 1, 0).applyQuaternion(containerQuat);
        // For tall solids (e.g. an iron nail whose head protrudes above a 100 mL beaker rim
        // while its lower shaft is submerged inside), only mark mouth escape once the entire
        // solid clears the rim rather than when its center alone crosses max.
        const lowestLocalY = local.y + grainMinExtentAlong(g, pose, containerUp);
        const { min, max, radius } = container;
        if (local.y < min - 0.005 || lowestLocalY > max + 0.001
          || Math.hypot(local.x, local.z) > radius + 0.005 && lowestLocalY < max) escapes.push({ vesselId: g.owner, pose });
      }
      if (g.escaped) for (const target of this.containers.values()) {
        if (target.input.sealed) continue;
        const cavity = target.input.cavity; if (!cavity) continue;
        const q = target.body.rotation();
        const targetQuat = new Quaternion(q.x, q.y, q.z, q.w);
        const local = new Vector3(...pose.position_m).sub(new Vector3(...si(target.body.translation()))).applyQuaternion(targetQuat.clone().invert());
        const targetUp = new Vector3(0, 1, 0).applyQuaternion(targetQuat);
        const lowestLocalY = local.y + grainMinExtentAlong(g, pose, targetUp);
        const points = cavity.points;
        const cavityBottom = points[0][1], cavityTop = points.at(-1)![1];
        if (local.y < cavityBottom || lowestLocalY > cavityTop) continue;
        const queryY = Math.max(cavityBottom, Math.min(cavityTop, local.y));
        let radius = 0;
        for (let i = 1; i < points.length; i++) if (queryY >= points[i - 1][1] && queryY <= points[i][1]) {
          const t = (queryY - points[i - 1][1]) / Math.max(1e-20, points[i][1] - points[i - 1][1]);
          radius = points[i - 1][0] + t * (points[i][0] - points[i - 1][0]); break;
        }
        if (Math.hypot(local.x, local.z) > radius) continue;
        const fluid = target.input.fluid;
        const lowestAlongFluid = fluid
          ? pose.position_m.reduce((s, x, i) => s + x * fluid.normal[i], 0)
            + grainMinExtentAlong(g, pose, new Vector3(...fluid.normal))
          : Infinity;
        let contact = Boolean(fluid && lowestAlongFluid <= fluid.offset_m);
        if (!contact) for (const collider of g.colliders) this.world.contactPairsWith(collider, other => {
          const id = (other.parent()?.userData as { stockId?: string } | undefined)?.stockId;
          const support = id ? this.grains.get(id) : undefined;
          if (this.colliderContainer.get(other.handle) === target.input.id || support?.owner === target.input.id && !support.escaped) {
            this.world.contactPair(collider, other, m => {
              if (m.numSolverContacts() > 0 || g.body.isSleeping()) for (let i = 0; i < m.numContacts(); i++) if (m.contactDist(i) / S <= 2e-5) contact = true;
            });
          }
        });
        if (contact) { captures.push({ vesselId: target.input.id, pose }); break; }
      }
      grains.push({ vesselId: g.owner, pose });
    }
    const containers = [...this.containers].map(([id, container]) => {
      const q = container.body.rotation();
      return { id, position_m: si(container.body.translation()), rotation: [q.x, q.y, q.z, q.w] as Quat,
        carryStock: [...this.grains.values()].some(grain => grain.owner === id && grain.carried) };
    });
    return { containers, tick: this.tick, grains, escapes, captures, appliedContacts: [...new Set(this.appliedContacts)],
      reactions: [...this.reactions].map(([vesselId, impulse_Ns]) => ({ vesselId, impulse_Ns })) };
  }
  private carryContainerStock(id: string, position_m: Vec3, rotation: Quat, carrying: boolean) {
    const container = this.containers.get(id);
    if (!container) return;
    const fromPosition = si(container.body.translation());
    const fromRotation = container.body.rotation(), fromQuaternion = new Quaternion(fromRotation.x, fromRotation.y, fromRotation.z, fromRotation.w);
    const toQuaternion = new Quaternion(...rotation);
    if (carrying) {
      const inverse = fromQuaternion.clone().invert();
      for (const grain of this.grains.values()) {
        if (grain.owner !== id || grain.escaped) continue;
        const localPosition = new Vector3(...si(grain.body.translation())).sub(new Vector3(...fromPosition)).applyQuaternion(inverse);
        const nextPosition = localPosition.applyQuaternion(toQuaternion).add(new Vector3(...position_m)).toArray() as Vec3;
        const bodyRotation = grain.body.rotation();
        const relativeRotation = inverse.clone().multiply(new Quaternion(bodyRotation.x, bodyRotation.y, bodyRotation.z, bodyRotation.w));
        const nextRotation = toQuaternion.clone().multiply(relativeRotation);
        // Relocating the apparatus holds its contents with it. Kinematic grains
        // cannot retain buoyancy forces or be knocked out by another collider.
        if (!grain.carried) grain.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
        grain.body.resetForces(false); grain.body.resetTorques(false);
        grain.body.setTranslation(vec(solver(nextPosition)), true);
        grain.body.setRotation(quat(nextRotation.toArray() as Quat), true);
        grain.body.setNextKinematicTranslation(vec(solver(nextPosition)));
        grain.body.setNextKinematicRotation(quat(nextRotation.toArray() as Quat));
        grain.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        grain.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        grain.carried = true;
      }
      container.body.setTranslation(vec(solver(position_m)), true);
      container.body.setRotation(quat(rotation), true);
      container.body.setNextKinematicTranslation(vec(solver(position_m)));
      container.body.setNextKinematicRotation(quat(rotation));
    } else {
      for (const grain of this.grains.values()) {
        if (grain.owner !== id || grain.escaped || !grain.carried) continue;
        grain.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
        grain.body.resetForces(false); grain.body.resetTorques(false);
        grain.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        grain.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
        grain.carried = false;
      }
    }
  }
  /** Preserve gesture samples collected while the Worker was busy. Collapsing
   * lift-then-tilt to one diagonal pose path can pull the bottom through stock. */
  advanceBoundaryPath(path: StockBoundaryFrame[], paused: boolean) {
    const reactions = new Map<string, Vec3>();
    for (const frame of path) {
      for (const pose of frame.containers) {
        const container = this.containers.get(pose.id); if (!container) continue;
        const old = container.input;
        if (pose.carryStock) this.carryContainerStock(pose.id, pose.position_m, pose.rotation, true);
        else this.carryContainerStock(pose.id, pose.position_m, pose.rotation, false);
        container.input = { ...old, position_m: pose.position_m, rotation: pose.rotation,
          fluid: old.fluid ? { ...old.fluid, offset_m: old.fluid.offset_m + pose.position_m[1] - old.position_m[1] } : undefined };
      }
      const result = this.advance(frame.seconds, paused);
      for (const pose of frame.containers) if (pose.releaseStock)
        this.carryContainerStock(pose.id, pose.position_m, pose.rotation, false);
      for (const force of result.reactions) {
        const sum = reactions.get(force.vesselId) ?? [0, 0, 0];
        for (let i = 0; i < 3; i++) sum[i] += force.impulse_Ns[i];
        reactions.set(force.vesselId, sum);
      }
    }
    this.reactions = reactions;
  }
  markEscaped(ids: string[]) { for (const id of ids) { const g = this.grains.get(id); if (g) g.escaped = true; } }
  free() { this.world.free(); }
}
