import * as THREE from 'three';
import { geometryVolume } from './stockSolidGeometry';

export type Vec2 = [number, number];

export interface SlicedPolygonData {
  /** Convex CCW 2D polygon in centered local XZ coordinates (unit-area scale ~ [-0.55..0.55]). */
  polygon: Vec2[];
  /** Parallel to polygon edges: true if edge i -> (i+1)%n was freshly cut/cleaved by a blade. */
  cutEdges: boolean[];
  /** Extrusion thickness relative to polygon scale (e.g. 0.62 for Na cube, 0.42 for crystal slab). */
  thicknessRatio: number;
}

export interface PolygonSliceResult {
  polyA: Vec2[];
  cutEdgesA: boolean[];
  areaFracA: number;
  centroidShiftA: Vec2;
  polyB: Vec2[];
  cutEdgesB: boolean[];
  areaFracB: number;
  centroidShiftB: Vec2;
  cutNormal: Vec2;
  cutAngleRad: number;
}

/** Signed 2D area (positive for CCW polygon). */
export function polygonSignedArea(poly: readonly Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    sum += x0 * z1 - x1 * z0;
  }
  return sum * 0.5;
}

export function polygonCentroid(poly: readonly Vec2[]): Vec2 {
  const area = polygonSignedArea(poly);
  if (Math.abs(area) < 1e-10) {
    let sx = 0, sz = 0;
    for (const [x, z] of poly) { sx += x; sz += z; }
    return [sx / Math.max(1, poly.length), sz / Math.max(1, poly.length)];
  }
  let cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % poly.length];
    const cross = x0 * z1 - x1 * z0;
    cx += (x0 + x1) * cross;
    cz += (z0 + z1) * cross;
  }
  return [cx / (6 * area), cz / (6 * area)];
}

function ensureCCW(poly: Vec2[], cutEdges: boolean[]): { poly: Vec2[]; cutEdges: boolean[] } {
  if (polygonSignedArea(poly) >= 0) return { poly, cutEdges };
  const revPoly = [...poly].reverse();
  // Edge i in original was i -> i+1; after reversing vertices, edge j -> j+1 corresponds to old edge (n-2-j)
  const n = poly.length;
  const revEdges = new Array<boolean>(n);
  for (let j = 0; j < n; j++) {
    const origIdx = (n - 2 - j + n) % n;
    revEdges[j] = cutEdges[origIdx];
  }
  return { poly: revPoly, cutEdges: revEdges };
}

/**
 * Generates an authentic starting 2D cross-section polygon per chemical class:
 * - Soft alkali metals (Na, K, Li, Ca): chamfered rounded-corner cut metal ingot block.
 * - Brittle crystals (CaCO3, CuSO4·5H2O, S, I2): faceted hexagonal/rhombohedral crystal slab.
 */
export function createInitialSpecimenPolygon(formula: string, kind: 'soft_metal' | 'crystal'): SlicedPolygonData {
  if (kind === 'crystal') {
    const isBlueVitriol = formula.includes('CuSO4');
    const isSulfur = formula === 'S';
    const raw: Vec2[] = isBlueVitriol
      ? [[-0.46, -0.24], [0.22, -0.44], [0.54, -0.06], [0.42, 0.34], [-0.26, 0.46], [-0.52, 0.12]]
      : isSulfur
        ? [[-0.42, -0.34], [0.16, -0.48], [0.52, -0.14], [0.38, 0.40], [-0.18, 0.46], [-0.48, 0.08]]
        : [[-0.48, -0.28], [0.18, -0.44], [0.50, -0.04], [0.44, 0.36], [-0.22, 0.44], [-0.52, 0.08]];
    const { poly, cutEdges } = ensureCCW(raw, raw.map(() => false));
    return { polygon: poly, cutEdges, thicknessRatio: 0.52 };
  }

  // Soft metal ingot block (chamfered square octagon -> realistic cast/pressed Na/K/Li cube)
  const h = 0.50;
  const c = 0.37;
  const raw: Vec2[] = [
    [-c, -h], [c, -h],
    [h, -c], [h, c],
    [c, h], [-c, h],
    [-h, c], [-h, -c],
  ];
  const { poly, cutEdges } = ensureCCW(raw, raw.map(() => false));
  return { polygon: poly, cutEdges, thicknessRatio: 0.72 };
}

function dedupePolygon(poly: Vec2[], cutEdges: boolean[], eps = 1e-4): { poly: Vec2[]; cutEdges: boolean[] } {
  const outP: Vec2[] = [];
  const outE: boolean[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const next = poly[(i + 1) % poly.length];
    if (Math.hypot(next[0] - cur[0], next[1] - cur[1]) > eps) {
      outP.push(cur);
      outE.push(cutEdges[i]);
    }
  }
  return { poly: outP, cutEdges: outE };
}

/**
 * Clips a CCW convex polygon to the half-plane `dot(p - lineOrigin, normal) >= 0`,
 * preserving per-edge `cutEdges` flags and tagging the newly generated slice edge as `true`.
 */
function clipHalfPlane(
  poly: readonly Vec2[],
  cutEdges: readonly boolean[],
  lineOrigin: Vec2,
  normal: Vec2,
): { poly: Vec2[]; cutEdges: boolean[] } {
  const outP: Vec2[] = [];
  const outE: boolean[] = [];
  const n = poly.length;
  const dist = (p: Vec2) => (p[0] - lineOrigin[0]) * normal[0] + (p[1] - lineOrigin[1]) * normal[1];

  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = dist(a);
    const db = dist(b);
    const inA = da >= -1e-7;
    const inB = db >= -1e-7;
    const edgeFlag = cutEdges[i] ?? false;

    if (inA && inB) {
      outP.push(a);
      outE.push(edgeFlag);
    } else if (inA && !inB) {
      outP.push(a);
      outE.push(edgeFlag);
      const t = da / (da - db);
      const hit: Vec2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      outP.push(hit);
      // From `hit` to the next re-entry point lies strictly along the new blade cut!
      outE.push(true);
    } else if (!inA && inB) {
      const t = da / (da - db);
      const hit: Vec2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      outP.push(hit);
      outE.push(edgeFlag);
    }
  }
  return dedupePolygon(outP, outE);
}

/**
 * Splits a convex 2D polygon cleanly along a directed line segment `p0 -> p1`
 * expressed in the piece's own local unscaled XZ polygon coordinates.
 * Returns null if the line misses the polygon or creates a sliver < minAreaFrac.
 */
export function slicePolygonByLine(
  polygon: readonly Vec2[],
  cutEdges: readonly boolean[],
  p0: Vec2,
  p1: Vec2,
  minAreaFrac = 0.08,
): PolygonSliceResult | null {
  if (polygon.length < 3) return null;
  const dx = p1[0] - p0[0];
  const dz = p1[1] - p0[1];
  const len = Math.hypot(dx, dz);
  if (len < 1e-5) return null;

  // Unit cut normal pointing to the left of p0 -> p1
  const nx = -dz / len;
  const nz = dx / len;
  const cutAngleRad = Math.atan2(dz, dx);

  const norm = ensureCCW(polygon.map(p => [p[0], p[1]]), [...cutEdges]);
  const totalArea = Math.abs(polygonSignedArea(norm.poly));
  if (totalArea < 1e-8) return null;

  // A short swipe beside the sample must not cut along an infinite extension.
  for(let i=0;i<norm.poly.length;i++) {
    const a=norm.poly[i], b=norm.poly[(i+1)%norm.poly.length];
    const ex=b[0]-a[0], ez=b[1]-a[1];
    if(ex*(p0[1]-a[1])-ez*(p0[0]-a[0]) < -1e-7 &&
       ex*(p1[1]-a[1])-ez*(p1[0]-a[0]) < -1e-7) return null;
  }
  const sideA = clipHalfPlane(norm.poly, norm.cutEdges, p0, [nx, nz]);
  const sideB = clipHalfPlane(norm.poly, norm.cutEdges, p0, [-nx, -nz]);
  if (sideA.poly.length < 3 || sideB.poly.length < 3) return null;

  const areaA = Math.abs(polygonSignedArea(sideA.poly));
  const areaB = Math.abs(polygonSignedArea(sideB.poly));
  const areaFracA = areaA / (areaA + areaB);
  const areaFracB = 1 - areaFracA;
  if (areaFracA < minAreaFrac || areaFracB < minAreaFrac) return null;

  const cA = polygonCentroid(sideA.poly);
  const cB = polygonCentroid(sideB.poly);
  const centeredA: Vec2[] = sideA.poly.map(([x, z]) => [x - cA[0], z - cA[1]]);
  const centeredB: Vec2[] = sideB.poly.map(([x, z]) => [x - cB[0], z - cB[1]]);

  return {
    polyA: centeredA,
    cutEdgesA: sideA.cutEdges,
    areaFracA,
    centroidShiftA: cA,
    polyB: centeredB,
    cutEdgesB: sideB.cutEdges,
    areaFracB,
    centroidShiftB: cB,
    cutNormal: [nx, nz],
    cutAngleRad,
  };
}

/**
 * Helper for button/quick-cut ratio slicing (e.g. 50/50 or 25/75) using binary search
 * along a clean cut normal so quick buttons produce the exact same real polygon geometry
 * as hand-drawn Fruit-Jelly-style drag slices!
 */
export function slicePolygonByRatio(
  polygon: readonly Vec2[],
  cutEdges: readonly boolean[],
  ratio: number,
  angleRad: number,
): PolygonSliceResult | null {
  const clamped = Math.max(0.15, Math.min(0.85, ratio));
  const dir: Vec2 = [Math.cos(angleRad), Math.sin(angleRad)];
  const normal: Vec2 = [-dir[1], dir[0]];

  let minProj = Infinity;
  let maxProj = -Infinity;
  for (const [x, z] of polygon) {
    const p = x * normal[0] + z * normal[1];
    if (p < minProj) minProj = p;
    if (p > maxProj) maxProj = p;
  }
  if (!(maxProj - minProj > 1e-5)) return null;

  // Binary search offset along `normal` to hit desired area fraction within 0.2%
  let lo = minProj + (maxProj - minProj) * 0.05;
  let hi = maxProj - (maxProj - minProj) * 0.05;
  let best: PolygonSliceResult | null = null;
  for (let iter = 0; iter < 18; iter++) {
    const mid = (lo + hi) * 0.5;
    const p0: Vec2 = [normal[0] * mid - dir[0] * 2, normal[1] * mid - dir[1] * 2];
    const p1: Vec2 = [normal[0] * mid + dir[0] * 2, normal[1] * mid + dir[1] * 2];
    const res = slicePolygonByLine(polygon, cutEdges, p0, p1, 0.05);
    if (!res) break;
    best = res;
    if (Math.abs(res.areaFracA - clamped) < 0.002) break;
    // Larger `mid` shrinks the +normal half (sideA)
    if (res.areaFracA > clamped) lo = mid;
    else hi = mid;
  }
  return best;
}

/**
 * Builds a watertight, closed-manifold, beveled 3D extruded slab from a sliced 2D polygon
 * with **2 explicit material groups**:
 *  - Group 0: Oxidized/original outer skin (top, bottom, beveled shoulders, uncut vertical walls)
 *  - Group 1: Freshly exposed mirror-bright metallic/crystalline cut cross-section walls!
 *
 * When `normalizeUnitVolume` is true (used inside vessels for exact material-volume scaling),
 * scales uniformly so `geometryVolume(g) === 1.0`.
 */
export function buildSlicedSpecimenGeometry(
  polygon: readonly Vec2[],
  cutEdges: readonly boolean[],
  thicknessRatio = 0.68,
  normalizeUnitVolume = false,
): THREE.BufferGeometry {
  const norm = ensureCCW(polygon.map(p => [p[0], p[1]]), [...cutEdges]);
  const poly = norm.poly;
  const edges = norm.cutEdges;
  const n = poly.length;

  const halfH = Math.max(0.14, Math.min(0.60, thicknessRatio * 0.5));
  const bevelY = Math.min(halfH * 0.16, 0.045);
  const insetFrac = 0.06; // subtle chamfer bevel on top & bottom rims

  const outerPos: number[] = [];
  const freshPos: number[] = [];

  const pushTri = (arr: number[], a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  // Centroid for fan triangulation & inward bevel
  const [cx, cz] = polygonCentroid(poly);
  const topInner: Vec2[] = poly.map(([x, z]) => [x + (cx - x) * insetFrac, z + (cz - z) * insetFrac]);

  // 1. Top flat cap (y = +halfH, CCW when viewed from +Y => normal +Y)
  // Note: in XZ plane where +X is right and +Z is toward viewer, CCW in (x,z) has cross (x1-x0,z1-z0) > 0,
  // whose 3D cross (a-c) x (b-c) points -Y! So for +Y normal we wind (center, next, cur).
  const topCenter: [number, number, number] = [cx, halfH, cz];
  const botCenter: [number, number, number] = [cx, -halfH, cz];
  for (let i = 0; i < n; i++) {
    const p0 = topInner[i];
    const p1 = topInner[(i + 1) % n];
    // Top cap (+Y)
    pushTri(outerPos, topCenter, [p1[0], halfH, p1[1]], [p0[0], halfH, p0[1]]);
    // Bottom cap (-Y)
    pushTri(outerPos, botCenter, [p0[0], -halfH, p0[1]], [p1[0], -halfH, p1[1]]);
  }

  // 2. Top & bottom chamfer bevels + vertical perimeter walls (split into Group 0 vs Group 1!)
  const yTopShoulder = halfH - bevelY;
  const yBotShoulder = -halfH + bevelY;
  for (let i = 0; i < n; i++) {
    const o0 = poly[i];
    const o1 = poly[(i + 1) % n];
    const in0 = topInner[i];
    const in1 = topInner[(i + 1) % n];
    const isFresh = Boolean(edges[i]);
    const wallTarget = isFresh ? freshPos : outerPos;

    // Top bevel strip (always subtle gleam on fresh edge, oxidized on uncut edge)
    const t0: [number, number, number] = [in0[0], halfH, in0[1]];
    const t1: [number, number, number] = [in1[0], halfH, in1[1]];
    const s0: [number, number, number] = [o0[0], yTopShoulder, o0[1]];
    const s1: [number, number, number] = [o1[0], yTopShoulder, o1[1]];
    pushTri(wallTarget, t0, t1, s1);
    pushTri(wallTarget, t0, s1, s0);

    // Vertical main wall (outward normal)
    const b0: [number, number, number] = [o0[0], yBotShoulder, o0[1]];
    const b1: [number, number, number] = [o1[0], yBotShoulder, o1[1]];
    pushTri(wallTarget, s0, s1, b1);
    pushTri(wallTarget, s0, b1, b0);

    // Bottom bevel strip
    const c0: [number, number, number] = [in0[0], -halfH, in0[1]];
    const c1: [number, number, number] = [in1[0], -halfH, in1[1]];
    pushTri(wallTarget, b0, b1, c1);
    pushTri(wallTarget, b0, c1, c0);
  }

  const totalFloats = outerPos.length + freshPos.length;
  const positions = new Float32Array(totalFloats);
  positions.set(outerPos, 0);
  positions.set(freshPos, outerPos.length);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const outerVertCount = outerPos.length / 3;
  const freshVertCount = freshPos.length / 3;
  geo.clearGroups();
  geo.addGroup(0, outerVertCount, 0);
  if (freshVertCount > 0) {
    geo.addGroup(outerVertCount, freshVertCount, 1);
  }

  if (normalizeUnitVolume) {
    const vol = geometryVolume(geo);
    if (vol > 1e-12) {
      const s = Math.cbrt(1 / vol);
      geo.scale(s, s, s);
    }
  }

  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
