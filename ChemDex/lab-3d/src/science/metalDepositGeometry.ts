import { Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import { sampleGeometrySurface } from './stockSurfaceSamples';
import { geometryVolume } from './stockSolidGeometry';
import { contourRadius, vesselInterior } from './vesselDimensions';

export const DEPOSIT_AGGREGATES_PER_CARRIER = 8;
const surfaceCache = new WeakMap<BufferGeometry, ReturnType<typeof sampleGeometrySurface>>();
const compactSurfaceCache = new WeakMap<BufferGeometry, ReturnType<typeof sampleGeometrySurface>>();
const depositCache = new WeakMap<BufferGeometry, { volume: number; minY: number; maxRadius: number }>();
export interface MetalDepositAnchor { point: Vector3; normal: Vector3 }

const _up = new Vector3(0, 1, 0);
const _normal = new Vector3();
const _center = new Vector3();
const _scale = new Vector3();
const _rotMat = new Matrix4();
const _qStock = new Quaternion();
const _qAlign = new Quaternion();
const _vertex = new Vector3();
const _testMatrix = new Matrix4();
const _wetPoint = new Vector3();

function dimensions(deposit: BufferGeometry) {
  let result = depositCache.get(deposit);
  if (!result) {
    const p = deposit.getAttribute('position');
    let minY = Infinity, maxRadius = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y < minY) minY = y;
      const r = Math.hypot(x, y, z);
      if (r > maxRadius) maxRadius = r;
    }
    result = { volume: geometryVolume(deposit), minY, maxRadius };
    depositCache.set(deposit, result);
  }
  return result;
}

export function metalDepositPlacementInto(
  target: Matrix4,
  anchor: MetalDepositAnchor,
  stockMatrix: Matrix4,
  deposit: BufferGeometry,
  materialVolume: number,
): Matrix4 {
  const d = dimensions(deposit);
  const scale = Math.cbrt(materialVolume / d.volume);
  _normal.copy(anchor.normal).transformDirection(stockMatrix);
  _center.copy(anchor.point).applyMatrix4(stockMatrix).addScaledVector(_normal, -d.minY * scale);
  _qStock.setFromRotationMatrix(_rotMat.extractRotation(stockMatrix));
  _qAlign.setFromUnitVectors(_up, anchor.normal);
  _qStock.multiply(_qAlign);
  _scale.set(scale, scale, scale);
  return target.compose(_center, _qStock, _scale);
}

export function metalDepositPlacement(anchor: MetalDepositAnchor, stockMatrix: Matrix4, deposit: BufferGeometry, materialVolume: number) {
  return metalDepositPlacementInto(new Matrix4(), anchor, stockMatrix, deposit, materialVolume);
}

/** Finite-volume surface aggregates. The support point stays on a real mesh
 * triangle; an aggregate is never translated away from it to clear the floor.
 * The visible habit and allocation among exposed faces are coarse display
 * approximations, not a dendrite-growth or adhesion model. */
export function metalDepositAnchors(stock: BufferGeometry, stockMatrix: Matrix4, deposit: BufferGeometry,
  materialVolume: number, vesselType: string | undefined, count = DEPOSIT_AGGREGATES_PER_CARRIER,
  inLiquid?: (point: Vector3) => boolean, supportFloorY = 0, compactSampling = false): MetalDepositAnchor[] {
  if (!(materialVolume > 0) || count < 1) return [];
  const cacheMap = compactSampling ? compactSurfaceCache : surfaceCache;
  let samples = cacheMap.get(stock);
  if (!samples) {
    samples = sampleGeometrySurface(stock, compactSampling ? 40 : 128);
    cacheMap.set(stock, samples);
  }
  if (!samples.length) return [];
  if (inLiquid) {
    const wetted: typeof samples = [];
    for (let i = 0; i < samples.length; i++) {
      _wetPoint.copy(samples[i].point).applyMatrix4(stockMatrix);
      if (inLiquid(_wetPoint)) wetted.push(samples[i]);
    }
    if (wetted.length) samples = wetted;
  }
  const d = dimensions(deposit);
  const perAggregateVolume = materialVolume / count;
  const boundRadius = Math.cbrt(perAggregateVolume / d.volume) * d.maxRadius;
  const p = deposit.getAttribute('position');
  const interior = vesselType ? vesselInterior(vesselType) : null;
  const floorY = interior?.floorY ?? supportFloorY;
  const topY = interior?.topY ?? Infinity;
  const candidates: { sample: MetalDepositAnchor; clearance: number }[] = [];
  for (let s = 0; s < samples.length; s++) {
    const sample = samples[s];
    metalDepositPlacementInto(_testMatrix, sample, stockMatrix, deposit, perAggregateVolume);
    // Fast bounding-sphere clearance accept: avoids iterating every vertex for clearly interior samples.
    const cx = _testMatrix.elements[12], cy = _testMatrix.elements[13], cz = _testMatrix.elements[14];
    const quickFloor = cy - boundRadius - floorY;
    const quickTop = topY - (cy + boundRadius);
    const quickWall = interior ? contourRadius(interior.points, cy) - (Math.hypot(cx, cz) + boundRadius) : Infinity;
    const quickMin = Math.min(quickFloor, quickTop, quickWall);
    if (quickMin >= 0) {
      candidates.push({ sample, clearance: quickMin });
      continue;
    }
    let clearance = Infinity;
    for (let i = 0; i < p.count; i++) {
      _vertex.fromBufferAttribute(p, i).applyMatrix4(_testMatrix);
      const c = Math.min(
        _vertex.y - floorY,
        topY - _vertex.y,
        interior ? contourRadius(interior.points, _vertex.y) - Math.hypot(_vertex.x, _vertex.z) : Infinity,
      );
      if (c < clearance) clearance = c;
    }
    candidates.push({ sample, clearance });
  }
  const valid = candidates.filter(candidate => candidate.clearance >= -1e-7);
  // Very large aggregates can outgrow the coarse host/wall envelope. Keep
  // support and material volume in that regime; never create floating pieces.
  const available = valid.length ? valid : candidates.sort((a, b) => b.clearance - a.clearance).slice(0, count);
  const out: MetalDepositAnchor[] = new Array(count);
  for (let i = 0; i < count; i++) out[i] = available[Math.floor((i + 0.5) * available.length / count)].sample;
  return out;
}

export function metalDepositPlacements(stock: BufferGeometry, stockMatrix: Matrix4, deposit: BufferGeometry,
  materialVolume: number, vesselType: string, count = DEPOSIT_AGGREGATES_PER_CARRIER): Matrix4[] {
  return metalDepositAnchors(stock, stockMatrix, deposit, materialVolume, vesselType, count)
    .map(anchor => metalDepositPlacement(anchor, stockMatrix, deposit, materialVolume / count));
}
