import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VesselState } from '../../types/chemistry';
import { platedNailScale, attachedMetalMassForCarrier, DEPOSIT_DENSITY_G_ML, metalSurfaceAppearances, unresolvedMetalMassForSubstrate } from '../../science/metalSurfaceAppearance';
import { DEPOSIT_AGGREGATES_PER_CARRIER, metalDepositAnchors, metalDepositPlacementInto, type MetalDepositAnchor } from '../../science/metalDepositGeometry';
import { resolveMetalDepositSpec, type MetalDepositHabit } from '../../science/metalDepositMorphology';
import { copperBathMask, silverFringe } from '../../science/benchObservation';
import { sameMolecularFormula } from '../../science/speciesIdentity';
import { solidSceneVolume, vesselInterior } from '../../science/vesselDimensions';
import { vesselLiquidSurfaceY } from '../../science/vesselGeometry';
import { buildMetalDepositHabitGeometry } from '../../simulation/render/precipitateGeometry';
import { stockPointInAqueousLiquid } from '../../physical/stockLiquidContact';
import { METERS_PER_SCENE_UNIT } from '../../science/sceneUnits';
import { NOOP_RAYCAST } from '../../utils/raycast';

const _depositMatrix = new THREE.Matrix4();
const _sheathPos = new THREE.Vector3();
const _sheathQuat = new THREE.Quaternion();
const _sheathScale = new THREE.Vector3();
const _colorFresh = new THREE.Color();
const _colorMature = new THREE.Color();
const _emissiveScratch = new THREE.Color();
const _sharedDepositGeo = new Map<string, THREE.BufferGeometry>();
const _inflatedSheathCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

interface PlatingTextureSet {
  colorMap: THREE.DataTexture;
  bumpMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}
let _sharedPlatingTextures: PlatingTextureSet | null = null;

function hash2Periodic(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function tileableWorleyGrain(u: number, v: number, cells: number, seed: number): number {
  const gx = u * cells;
  const gy = v * cells;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let minD2 = 9;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const px = cx + 0.15 + 0.70 * hash2Periodic(cx, cy, cells, seed);
      const py = cy + 0.15 + 0.70 * hash2Periodic(cx, cy, cells, seed + 17);
      const ddx = px - gx;
      const ddy = py - gy;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 < minD2) minD2 = d2;
    }
  }
  // Invert so cell centers form raised micro-crystal beads and boundaries form porous micro-pits
  const d = Math.min(1, Math.sqrt(minD2) / 0.85);
  return 1 - d * d * (3 - 2 * d);
}

function tileableValueNoise(u: number, v: number, cells: number, seed: number): number {
  const gx = u * cells;
  const gy = v * cells;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2Periodic(ix, iy, cells, seed);
  const b = hash2Periodic(ix + 1, iy, cells, seed);
  const c = hash2Periodic(ix, iy + 1, cells, seed);
  const d = hash2Periodic(ix + 1, iy + 1, cells, seed);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

/**
 * Generates seamless tileable micro-crystalline metal plating textures (mottled albedo,
 * granular Worley bump heightfield, and matte-pit / metallic-facet roughness) using
 * pure DataTextures so both WebGL and headless Node tests share identical assets.
 */
function getPlatingTextureSet(): PlatingTextureSet {
  if (_sharedPlatingTextures) return _sharedPlatingTextures;
  const size = 128;
  const colorData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Screen-readable multi-scale granular deposit texture (avoids sub-pixel mipmap blurring):
      // broad mottled rust/copper patches + visible cellular micro-beads + fine sandy grit
      const patch = tileableValueNoise(u, v, 5, 3);
      const coarseBead = tileableWorleyGrain(u, v, 9, 11);
      const medBead = tileableWorleyGrain(u, v, 17, 23);
      const fineBead = tileableWorleyGrain(u, v, 31, 41);
      const grit = hash2Periodic(x, y, size, 71);

      const height = Math.max(
        0,
        Math.min(1, 0.18 * patch + 0.34 * coarseBead + 0.28 * medBead + 0.14 * fineBead + 0.06 * grit),
      );
      const idx = (y * size + x) * 4;

      // High-contrast mottled copper grain: dark porous micro-pits vs bright salmon-copper crystal peaks
      const contrast = Math.pow(height, 1.15);
      const tone = 0.38 + 0.70 * contrast;
      const warmSpeck = 0.90 + 0.22 * medBead;
      colorData[idx] = Math.min(255, Math.round(tone * warmSpeck * 255));
      colorData[idx + 1] = Math.min(255, Math.round(tone * (0.76 + 0.18 * patch) * 255));
      colorData[idx + 2] = Math.min(255, Math.round(tone * (0.64 + 0.14 * patch) * 255));
      colorData[idx + 3] = 255;

      // High-contrast micro-crystalline bump heightfield so light catches every tiny copper bead
      const bumpVal = Math.max(0, Math.min(255, Math.round(Math.pow(height, 0.95) * 255)));
      bumpData[idx] = bumpVal;
      bumpData[idx + 1] = bumpVal;
      bumpData[idx + 2] = bumpVal;
      bumpData[idx + 3] = 255;

      // Porous crevices stay matte (~0.96), fresh crystal micro-crests catch subtle metallic glint (~0.34)
      const roughVal = Math.max(0, Math.min(255, Math.round((0.96 - 0.62 * contrast) * 255)));
      roughData[idx] = roughVal;
      roughData[idx + 1] = roughVal;
      roughData[idx + 2] = roughVal;
      roughData[idx + 3] = 255;
    }
  }

  const configure = (data: Uint8Array, isColor: boolean) => {
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  _sharedPlatingTextures = {
    colorMap: configure(colorData, true),
    bumpMap: configure(bumpData, false),
    roughnessMap: configure(roughData, false),
  };
  return _sharedPlatingTextures;
}

/** Deterministic 3D micro-crystalline crust roughness field in [0, 1] for crisp fine surface bumps. */
function platingRelief3D(x: number, y: number, z: number, invSpan: number): number {
  const sx = x * invSpan;
  const sy = y * invSpan;
  const sz = z * invSpan;
  // Uneven natural immersion-plating thickness patches
  const n1 = Math.sin(sx * 6.7 + sy * 5.3 + 0.7) * Math.cos(sz * 6.9 - sy * 4.9 + 1.4);
  // Crisp micro-nodule bumps visible along silhouette (~2-3 px relief at close-up)
  const n2 = Math.sin(sx * 21.4 - sz * 18.7 + sy * 15.9) * Math.sin(sy * 23.3 + sx * 17.1 + 2.3);
  // Sharp grainy crystal ridges (ridged abs-noise creates crisp crusty peaks rather than smooth waves)
  const ridge = 1 - Math.abs(Math.sin(sx * 37.7 + sy * 41.3 - sz * 33.1 + 0.9));
  const raw = 0.42 + 0.22 * n1 + 0.26 * n2 + 0.24 * (ridge - 0.5);
  const clamped = Math.max(0, Math.min(1, raw));
  return clamped * clamped * (3 - 2 * clamped);
}

let _sharedMicroGrainGeo: THREE.BufferGeometry | null = null;
function getMicroGrainGeometry(): THREE.BufferGeometry {
  if (_sharedMicroGrainGeo) return _sharedMicroGrainGeo;
  const g = new THREE.IcosahedronGeometry(1, 0);
  // Slightly irregular flattened crystalline micro-bead so it hugs the substrate flush
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const jitter = 0.84 + 0.30 * Math.abs(Math.sin(x * 13.7 + y * 29.3 + z * 41.1));
    p.setXYZ(i, x * 1.08 * jitter, y * 0.56 * jitter, z * 0.94 * jitter);
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
  _sharedMicroGrainGeo = g;
  return g;
}

const MICRO_GRAIN_COUNT = 180;
const _grainUp = new THREE.Vector3(0, 1, 0);
const _grainPos = new THREE.Vector3();
const _grainNorm = new THREE.Vector3();
const _grainQuat = new THREE.Quaternion();
const _grainSpin = new THREE.Quaternion();
const _grainScale = new THREE.Vector3();
const _grainMat = new THREE.Matrix4();
const _grainColor = new THREE.Color();
const _grainDark = new THREE.Color();
const _grainBright = new THREE.Color();

function populateSubmergedMicroGrains(
  clippedGeo: THREE.BufferGeometry,
  target: THREE.InstancedMesh,
  baseColor: THREE.Color,
  waterline: number,
  coverage: number,
  maxGrains: number,
): number {
  const posAttr = clippedGeo.getAttribute('position');
  const normAttr = clippedGeo.getAttribute('normal');
  if (!posAttr || !normAttr || posAttr.count < 3) {
    target.count = 0;
    return 0;
  }
  const triCount = Math.floor(posAttr.count / 3);
  const bb = clippedGeo.boundingBox ?? (clippedGeo.computeBoundingBox(), clippedGeo.boundingBox!);
  const spanX = bb.max.x - bb.min.x;
  const spanY = bb.max.y - bb.min.y;
  const spanZ = bb.max.z - bb.min.z;
  const shaftRadiusEst = Math.max(0.015, Math.min(spanX, spanZ) * 0.5);
  // Compute cumulative triangle area weights so micro-grains coat uniformly across shaft & tip
  const areas = new Float32Array(triCount);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), cross = new THREE.Vector3();
  let totalArea = 0;
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    a.fromBufferAttribute(posAttr, i0);
    b.fromBufferAttribute(posAttr, i0 + 1);
    c.fromBufferAttribute(posAttr, i0 + 2);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    cross.crossVectors(ab, ac);
    totalArea += 0.5 * cross.length();
    areas[t] = totalArea;
  }
  if (!(totalArea > 1e-10)) {
    target.count = 0;
    return 0;
  }

  // Deterministic Halton-like seeding so grains never jitter across reaction ticks
  const desired = Math.min(maxGrains, Math.max(24, Math.round(maxGrains * (0.35 + 0.65 * coverage))));
  _grainDark.copy(baseColor).multiplyScalar(0.58);
  _grainBright.copy(baseColor).offsetHSL(0.01, 0.08, 0.14);

  let placed = 0;
  let rng = 0x9e3779b9;
  const nextRand = () => {
    rng = (Math.imul(rng ^ (rng >>> 15), 2246822519) + 3266489917) >>> 0;
    return rng / 4294967295;
  };

  for (let g = 0; g < desired * 2 && placed < desired; g++) {
    const targetArea = nextRand() * totalArea;
    let lo = 0, hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (areas[mid] < targetArea) lo = mid + 1; else hi = mid;
    }
    const i0 = lo * 3;
    let r1 = Math.sqrt(nextRand());
    let r2 = nextRand();
    const w0 = 1 - r1, w1 = r1 * (1 - r2), w2 = r1 * r2;

    const px = posAttr.getX(i0) * w0 + posAttr.getX(i0 + 1) * w1 + posAttr.getX(i0 + 2) * w2;
    const py = posAttr.getY(i0) * w0 + posAttr.getY(i0 + 1) * w1 + posAttr.getY(i0 + 2) * w2;
    const pz = posAttr.getZ(i0) * w0 + posAttr.getZ(i0 + 1) * w1 + posAttr.getZ(i0 + 2) * w2;

    // Keep every micro-grain strictly below the meniscus so zero copper specks poke above water
    const maxAllowedY = waterline - shaftRadiusEst * 0.14;
    if (py > maxAllowedY) continue;

    _grainNorm.set(
      normAttr.getX(i0) * w0 + normAttr.getX(i0 + 1) * w1 + normAttr.getX(i0 + 2) * w2,
      normAttr.getY(i0) * w0 + normAttr.getY(i0 + 1) * w1 + normAttr.getY(i0 + 2) * w2,
      normAttr.getZ(i0) * w0 + normAttr.getZ(i0 + 1) * w1 + normAttr.getZ(i0 + 2) * w2,
    );
    if (_grainNorm.lengthSq() < 1e-8) continue;
    _grainNorm.normalize();

    // Subtle organic sizing: slightly grittier near tip & meniscus, always thin (~0.14..0.28 of shaft radius)
    const sizeVar = 0.55 + 0.90 * nextRand();
    const tipBoost = spanY > 1e-4 && py < bb.min.y + spanY * 0.25 ? 1.18 : 1.0;
    const grainR = shaftRadiusEst * (0.12 + 0.11 * coverage) * sizeVar * tipBoost;

    // Embed 45% inside the conformal sheath so grains form a gritty fused crust, NOT floating balls
    _grainPos.set(px, py, pz).addScaledVector(_grainNorm, grainR * 0.18);
    _grainQuat.setFromUnitVectors(_grainUp, _grainNorm);
    _grainSpin.setFromAxisAngle(_grainUp, nextRand() * Math.PI * 2);
    _grainQuat.multiply(_grainSpin);
    _grainScale.set(grainR * (0.85 + 0.45 * nextRand()), grainR * (0.75 + 0.50 * nextRand()), grainR * (0.85 + 0.45 * nextRand()));
    _grainMat.compose(_grainPos, _grainQuat, _grainScale);
    target.setMatrixAt(placed, _grainMat);

    // Per-grain organic copper coloration (dark porous terracotta specks + fresh salmon-copper micro-crystals)
    const tint = nextRand();
    _grainColor.copy(_grainDark).lerp(_grainBright, tint);
    target.setColorAt(placed, _grainColor);
    placed++;
  }

  target.count = placed;
  target.instanceMatrix.needsUpdate = placed > 0;
  if (target.instanceColor) target.instanceColor.needsUpdate = placed > 0;
  return placed;
}

/**
 * Exact Sutherland-Hodgman geometric clip of an inflated stock sheath against
 * the vessel-local horizontal waterline plane `vesselY <= waterlineLocalY`.
 * Produces a clean vessel-local BufferGeometry with ZERO triangles above the
 * liquid meniscus so the dry upper nail shaft/head stays 100% bare steel on
 * every GPU, Three.js shader cache, and PostFX pipeline.
 */
export function clipSheathGeometryBelowWaterline(
  source: THREE.BufferGeometry,
  carrierMatrices: readonly THREE.Matrix4[],
  waterlineLocalY: number,
): THREE.BufferGeometry {
  const posAttr = source.getAttribute('position');
  const normAttr = source.getAttribute('normal');
  const uvAttr = source.getAttribute('uv');
  const index = source.getIndex();
  const outPos: number[] = [];
  const outNorm: number[] = [];
  const outUv: number[] = [];
  if (!posAttr || carrierMatrices.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
    empty.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
    empty.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
    return empty;
  }

  const triCount = index ? Math.floor(index.count / 3) : Math.floor(posAttr.count / 3);
  const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
  const nA = new THREE.Vector3(), nB = new THREE.Vector3(), nC = new THREE.Vector3();
  const uA = new THREE.Vector2(), uB = new THREE.Vector2(), uC = new THREE.Vector2();
  const normalMatrix = new THREE.Matrix3();

  const pushTri = (
    p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3,
    na: THREE.Vector3, nb: THREE.Vector3, nc: THREE.Vector3,
    ua: THREE.Vector2, ub: THREE.Vector2, uc: THREE.Vector2,
  ) => {
    outPos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
    outNorm.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
    outUv.push(ua.x, ua.y, ub.x, ub.y, uc.x, uc.y);
  };

  for (let mIdx = 0; mIdx < carrierMatrices.length; mIdx++) {
    const mat = carrierMatrices[mIdx];
    normalMatrix.getNormalMatrix(mat);
    for (let t = 0; t < triCount; t++) {
      const i0 = index ? index.getX(t * 3) : t * 3;
      const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;

      vA.fromBufferAttribute(posAttr, i0).applyMatrix4(mat);
      vB.fromBufferAttribute(posAttr, i1).applyMatrix4(mat);
      vC.fromBufferAttribute(posAttr, i2).applyMatrix4(mat);

      const d0 = waterlineLocalY - vA.y;
      const d1 = waterlineLocalY - vB.y;
      const d2 = waterlineLocalY - vC.y;

      // Entire triangle above waterline -> discard completely
      if (d0 < 0 && d1 < 0 && d2 < 0) continue;

      if (normAttr) {
        nA.fromBufferAttribute(normAttr, i0).applyMatrix3(normalMatrix).normalize();
        nB.fromBufferAttribute(normAttr, i1).applyMatrix3(normalMatrix).normalize();
        nC.fromBufferAttribute(normAttr, i2).applyMatrix3(normalMatrix).normalize();
      } else {
        nA.set(0, 1, 0); nB.set(0, 1, 0); nC.set(0, 1, 0);
      }

      if (uvAttr) {
        uA.set(uvAttr.getX(i0), uvAttr.getY(i0));
        uB.set(uvAttr.getX(i1), uvAttr.getY(i1));
        uC.set(uvAttr.getX(i2), uvAttr.getY(i2));
      } else {
        uA.set(vA.x * 2, vA.y * 2);
        uB.set(vB.x * 2, vB.y * 2);
        uC.set(vC.x * 2, vC.y * 2);
      }

      // Entire triangle below waterline -> keep untouched
      if (d0 >= 0 && d1 >= 0 && d2 >= 0) {
        pushTri(vA, vB, vC, nA, nB, nC, uA, uB, uC);
        continue;
      }

      // Sutherland-Hodgman polygon clip against plane y <= waterlineLocalY
      const polyV = [vA.clone(), vB.clone(), vC.clone()];
      const polyN = [nA.clone(), nB.clone(), nC.clone()];
      const polyU = [uA.clone(), uB.clone(), uC.clone()];
      const polyD = [d0, d1, d2];
      const clippedV: THREE.Vector3[] = [];
      const clippedN: THREE.Vector3[] = [];
      const clippedU: THREE.Vector2[] = [];

      for (let e = 0; e < 3; e++) {
        const next = (e + 1) % 3;
        const currIn = polyD[e] >= 0;
        const nextIn = polyD[next] >= 0;
        if (currIn) {
          clippedV.push(polyV[e]);
          clippedN.push(polyN[e]);
          clippedU.push(polyU[e]);
        }
        if (currIn !== nextIn) {
          const denom = polyD[e] - polyD[next];
          const frac = Math.abs(denom) > 1e-9 ? Math.max(0, Math.min(1, polyD[e] / denom)) : 0.5;
          const hitV = polyV[e].clone().lerp(polyV[next], frac);
          hitV.y = waterlineLocalY;
          const hitN = polyN[e].clone().lerp(polyN[next], frac).normalize();
          const hitU = polyU[e].clone().lerp(polyU[next], frac);
          clippedV.push(hitV);
          clippedN.push(hitN);
          clippedU.push(hitU);
        }
      }

      if (clippedV.length === 3) {
        pushTri(clippedV[0], clippedV[1], clippedV[2], clippedN[0], clippedN[1], clippedN[2], clippedU[0], clippedU[1], clippedU[2]);
      } else if (clippedV.length === 4) {
        pushTri(clippedV[0], clippedV[1], clippedV[2], clippedN[0], clippedN[1], clippedN[2], clippedU[0], clippedU[1], clippedU[2]);
        pushTri(clippedV[0], clippedV[2], clippedV[3], clippedN[0], clippedN[2], clippedN[3], clippedU[0], clippedU[2], clippedU[3]);
      }
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/**
 * Builds a watertight thin conformal plating shell with real micro-granular 3D relief
 * and seam-free triplanar UVs so electroplated/immersion-plated copper reads thin yet
 * genuinely textured ("sần sùi mịn") rather than a smooth plastic tube.
 */
function getInflatedSheathGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const cached = _inflatedSheathCache.get(source);
  if (cached) return cached;

  const base = source.clone();
  if (!base.getAttribute('normal')) base.computeVertexNormals();
  base.computeBoundingBox();
  base.computeBoundingSphere();
  const radius = base.boundingSphere?.radius ?? 1;
  const bb = base.boundingBox;
  const minSpan = bb
    ? Math.max(1e-3, Math.min(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z))
    : radius;

  // Build non-indexed triangles and weld outward normals at shared positions first
  const srcPos = base.getAttribute('position');
  const srcNorm = base.getAttribute('normal');
  const srcIdx = base.getIndex();
  const normBuckets = new Map<string, [number, number, number]>();
  const keyOf = (x: number, y: number, z: number) =>
    `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`;

  if (srcPos && srcNorm) {
    for (let i = 0; i < srcPos.count; i++) {
      const k = keyOf(srcPos.getX(i), srcPos.getY(i), srcPos.getZ(i));
      let acc = normBuckets.get(k);
      if (!acc) { acc = [0, 0, 0]; normBuckets.set(k, acc); }
      acc[0] += srcNorm.getX(i);
      acc[1] += srcNorm.getY(i);
      acc[2] += srcNorm.getZ(i);
    }
  }
  const smoothNormal = (v: THREE.Vector3): THREE.Vector3 => {
    const acc = normBuckets.get(keyOf(v.x, v.y, v.z));
    if (!acc) return new THREE.Vector3(0, 1, 0);
    const len = Math.hypot(acc[0], acc[1], acc[2]);
    return len > 1e-6 ? new THREE.Vector3(acc[0] / len, acc[1] / len, acc[2] / len) : new THREE.Vector3(0, 1, 0);
  };

  type Tri = { p: [THREE.Vector3, THREE.Vector3, THREE.Vector3]; n: [THREE.Vector3, THREE.Vector3, THREE.Vector3] };
  let tris: Tri[] = [];
  if (srcPos) {
    const count = srcIdx ? Math.floor(srcIdx.count / 3) : Math.floor(srcPos.count / 3);
    for (let t = 0; t < count; t++) {
      const i0 = srcIdx ? srcIdx.getX(t * 3) : t * 3;
      const i1 = srcIdx ? srcIdx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = srcIdx ? srcIdx.getX(t * 3 + 2) : t * 3 + 2;
      const p0 = new THREE.Vector3().fromBufferAttribute(srcPos, i0);
      const p1 = new THREE.Vector3().fromBufferAttribute(srcPos, i1);
      const p2 = new THREE.Vector3().fromBufferAttribute(srcPos, i2);
      tris.push({ p: [p0, p1, p2], n: [smoothNormal(p0), smoothNormal(p1), smoothNormal(p2)] });
    }
  }
  base.dispose();

  // Subdivide elongated triangles (like the single-segment nail shaft) so the 3D silhouette
  // and surface normals carry authentic fine micro-roughness instead of a laser-straight cylinder.
  const maxEdge = Math.max(0.06, Math.min(radius * 0.055, minSpan * 0.16));
  const maxEdgeSq = maxEdge * maxEdge;
  const MAX_TRIS = 2600;
  for (let pass = 0; pass < 7 && tris.length > 0 && tris.length < MAX_TRIS; pass++) {
    let anySplit = false;
    const next: Tri[] = [];
    for (let i = 0; i < tris.length; i++) {
      const tri = tris[i];
      if (next.length + (tris.length - i) >= MAX_TRIS) {
        next.push(tri);
        continue;
      }
      const [a, b, c] = tri.p;
      const [na, nb, nc] = tri.n;
      const dAB = a.distanceToSquared(b);
      const dBC = b.distanceToSquared(c);
      const dCA = c.distanceToSquared(a);
      const longest = Math.max(dAB, dBC, dCA);
      if (longest <= maxEdgeSq) {
        next.push(tri);
        continue;
      }
      anySplit = true;
      if (dAB >= dBC && dAB >= dCA) {
        const m = a.clone().add(b).multiplyScalar(0.5);
        const nm = na.clone().add(nb).normalize();
        next.push({ p: [a, m, c], n: [na, nm, nc] }, { p: [m.clone(), b, c.clone()], n: [nm.clone(), nb, nc.clone()] });
      } else if (dBC >= dCA) {
        const m = b.clone().add(c).multiplyScalar(0.5);
        const nm = nb.clone().add(nc).normalize();
        next.push({ p: [a, b, m], n: [na, nb, nm] }, { p: [a.clone(), m.clone(), c], n: [na.clone(), nm.clone(), nc] });
      } else {
        const m = c.clone().add(a).multiplyScalar(0.5);
        const nm = nc.clone().add(na).normalize();
        next.push({ p: [a, b, m], n: [na, nb, nm] }, { p: [m.clone(), b.clone(), c], n: [nm.clone(), nb.clone(), nc] });
      }
    }
    tris = next;
    if (!anySplit) break;
  }

  // Thin base clearance + crisp organic micro-granular 3D relief (~3%..16% of nail shaft radius)
  const baseOffset = Math.max(1e-4, Math.min(radius * 0.0018, minSpan * 0.006));
  const reliefAmp = Math.max(4e-4, Math.min(radius * 0.0092, minSpan * 0.032));
  const invSpan = 1 / Math.max(0.25, minSpan);
  const uvScale = 1.45 * invSpan;

  const outPos: number[] = [];
  const outUv: number[] = [];
  const faceNormals: THREE.Vector3[] = [];
  const smoothAcc = new Map<string, [number, number, number]>();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();

  for (let i = 0; i < tris.length; i++) {
    const tri = tris[i];
    const dp: THREE.Vector3[] = [];
    for (let k = 0; k < 3; k++) {
      const v = tri.p[k];
      const n = tri.n[k];
      const relief = platingRelief3D(v.x, v.y, v.z, invSpan);
      const disp = baseOffset + reliefAmp * relief;
      dp.push(new THREE.Vector3(v.x + n.x * disp, v.y + n.y * disp, v.z + n.z * disp));
    }
    e1.subVectors(dp[1], dp[0]);
    e2.subVectors(dp[2], dp[0]);
    fn.crossVectors(e1, e2);
    if (fn.lengthSq() > 1e-12) fn.normalize(); else fn.copy(tri.n[0]);
    faceNormals.push(fn.clone());

    // Seamless triplanar projection per triangle (zero cylindrical seam artifacts)
    const ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z);
    for (let k = 0; k < 3; k++) {
      const p = dp[k];
      outPos.push(p.x, p.y, p.z);
      if (ax >= ay && ax >= az) outUv.push(p.z * uvScale, p.y * uvScale);
      else if (az >= ay) outUv.push(p.x * uvScale, p.y * uvScale);
      else outUv.push(p.x * uvScale, p.z * uvScale);

      const wk = keyOf(p.x, p.y, p.z);
      let acc = smoothAcc.get(wk);
      if (!acc) { acc = [0, 0, 0]; smoothAcc.set(wk, acc); }
      acc[0] += fn.x; acc[1] += fn.y; acc[2] += fn.z;
    }
  }

  // Blend 75% per-face micro-facet normal + 25% smooth welded normal so tiny rough copper bumps
  // catch directional lab lighting sharply even through tinted CuSO4/FeSO4 solution.
  const outNorm: number[] = [];
  const tmpN = new THREE.Vector3();
  for (let i = 0; i < tris.length; i++) {
    const f = faceNormals[i];
    for (let k = 0; k < 3; k++) {
      const pIdx = (i * 3 + k) * 3;
      const acc = smoothAcc.get(keyOf(outPos[pIdx], outPos[pIdx + 1], outPos[pIdx + 2]));
      if (acc) {
        const len = Math.hypot(acc[0], acc[1], acc[2]);
        if (len > 1e-6) {
          tmpN.set(f.x * 0.75 + (acc[0] / len) * 0.25, f.y * 0.75 + (acc[1] / len) * 0.25, f.z * 0.75 + (acc[2] / len) * 0.25).normalize();
          outNorm.push(tmpN.x, tmpN.y, tmpN.z);
          continue;
        }
      }
      outNorm.push(f.x, f.y, f.z);
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  _inflatedSheathCache.set(source, out);
  return out;
}

function getSharedMetalDepositHabitGeometry(habit: MetalDepositHabit, reduced: boolean): THREE.BufferGeometry {
  const key = `${habit}:${reduced ? 'r' : 'f'}`;
  let geo = _sharedDepositGeo.get(key);
  if (!geo) {
    geo = buildMetalDepositHabitGeometry(habit, reduced);
    _sharedDepositGeo.set(key, geo);
  }
  return geo;
}

export interface DepositCarrier {
  id?: string;
  matrix: THREE.Matrix4;
  /** Fraction of all surviving substrate mass, including other stock forms. */
  share: number;
}
export interface MetalDepositFrame {
  vessel: VesselState;
  geometry: THREE.BufferGeometry;
  carriers: DepositCarrier[];
  /** Bench spill matrices already use global scene units, outside a vessel. */
  worldSpace?: boolean;
  supportFloorY?: number;
}

/** Shared manual/automatic rendering. Each supported metal owns independent
 * instances, so a later deposit cannot recolor or erase an older metal. */
export function MetalDepositLayers({ substrate, readFrame, capacity }: {
  substrate: string; readFrame: () => MetalDepositFrame | null; capacity: number;
}) {
  const [products, setProducts] = useState<string[]>([]), productKey = useRef('');
  useFrame(() => {
    const frame = readFrame();
    const next = frame ? [...new Set(metalSurfaceAppearances(frame.vessel).filter(group =>
      sameMolecularFormula(group.substrate, substrate) && DEPOSIT_DENSITY_G_ML[group.product] > 0)
      .map(group => group.product))].sort() : [];
    const key = next.join('|');
    if (key !== productKey.current) { productKey.current = key; setProducts(next); }
  });
  // Register only metals that actually exist on this mechanical host. Silver
  // grown by consuming its copper coat therefore renders on an iron carrier,
  // without allocating every possible metal palette for each uncoated grain.
  return <>{products.map(product => <MetalDepositLayer key={product}
    substrate={substrate} product={product} readFrame={readFrame} capacity={capacity} />)}</>;
}

function MetalDepositLayer({ substrate, product, readFrame, capacity }: {
  substrate: string; product: string; readFrame: () => MetalDepositFrame | null; capacity: number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  // Use reduced faceted crystal geometry when hosting many grains (e.g. Fe filings, Cu turnings)
  // to prevent 200k-500k triangle explosions while preserving crisp metallic crystal silhouettes.
  const reducedDetail = capacity > 4;
  const initialSpec = useMemo(() => {
    const frame = readFrame();
    const coating = frame
      ? metalSurfaceAppearances(frame.vessel).find(group => group.product === product && sameMolecularFormula(group.substrate, substrate))
      : undefined;
    return resolveMetalDepositSpec(product, coating?.reactionId, coating?.chemicalSubstrate ?? substrate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [substrate, product]);
  const initialGeometry = useMemo(
    () => getSharedMetalDepositHabitGeometry(initialSpec.habit, reducedDetail),
    [initialSpec.habit, reducedDetail],
  );
  const activeHabitRef = useRef<MetalDepositHabit>(initialSpec.habit);
  const cache = useRef(new Map<string, { source: THREE.BufferGeometry; wetSig: string; anchors: MetalDepositAnchor[] }>());
  const uploadSig = useRef('');
  useEffect(() => {
    if (mesh.current) {
      mesh.current.count = 0;
      uploadSig.current = '';
    }
  }, [initialGeometry, capacity]);

  useFrame(() => {
    const target = mesh.current, frame = readFrame();
    if (!target) return;
    if (!frame) {
      if (target.count !== 0) { target.count = 0; uploadSig.current = ''; }
      return;
    }
    const { vessel, carriers } = frame;
    const coating = metalSurfaceAppearances(vessel).find(group => group.product === product && sameMolecularFormula(group.substrate, substrate));
    if (!coating) {
      if (target.count !== 0) target.count = 0;
      cache.current.clear();
      uploadSig.current = '';
      return;
    }

    const spec = resolveMetalDepositSpec(product, coating.reactionId, coating.chemicalSubstrate ?? substrate);
    // Smooth conformal plating reactions (e.g. Fe+CuSO4, Zn+FeSO4) are rendered visually by
    // the razor-thin waterline-clipped ConformalPlatingSheath rather than bulky surface blobs,
    // while retaining exact finite-volume instance accounting here.
    target.visible = spec.habit !== 'conformal_satin_film';
    const liveGeometry = getSharedMetalDepositHabitGeometry(spec.habit, reducedDetail);
    if (activeHabitRef.current !== spec.habit || target.geometry !== liveGeometry) {
      target.geometry = liveGeometry;
      activeHabitRef.current = spec.habit;
      cache.current.clear();
      uploadSig.current = '';
    }

    const unresolvedMass = unresolvedMetalMassForSubstrate(vessel, substrate, product);
    const masses = carriers.map(carrier => carrier.id ? attachedMetalMassForCarrier(vessel, carrier.id, product)
      : unresolvedMass * carrier.share);
    const totalMass = masses.reduce((sum, mass) => sum + mass, 0);

    // Update material reflectance & fresh->mature color per reaction morphology
    const mat = matRef.current;
    if (mat) {
      const coverage = 1-Math.exp(-totalMass/Math.max(.018,coating.substrateMass_g*.028));
      _colorFresh.set(spec.aggregateColorFresh);
      _colorMature.set(spec.aggregateColorMature);
      mat.color.copy(_colorFresh).lerp(_colorMature, coverage * 0.78);
      mat.metalness = spec.aggregateMetalness;
      mat.roughness = spec.aggregateRoughness;
      mat.envMapIntensity = spec.aggregateEnvMapIntensity;
      if (spec.habit === 'acicular_dendrite') {
        const fringe = silverFringe(totalMass, coating.substrateMass_g);
        mat.color.lerp(_colorFresh.set('#777f88'), 1 - fringe);
        mat.roughness = 0.44 - 0.18 * fringe;
        mat.envMapIntensity *= 0.58 + 0.42 * fringe;
      }
    }

    // Re-evaluate wet surface anchors if liquid volume or carrier orientation shifts meaningfully
    const volQuant = frame.worldSpace ? 'spill' : `${Math.round((vessel.volume_ml ?? 0) * 4)}:${Math.round((vessel.rotationZ ?? 0) * 20)}`;
    const frameSigParts: string[] = [product, spec.id, spec.habit, volQuant, totalMass.toExponential(4)];
    for (let i = 0; i < carriers.length; i++) {
      if (!(masses[i] > 0)) continue;
      const e = carriers[i].matrix.elements;
      frameSigParts.push(`${carriers[i].id ?? i}:${masses[i].toExponential(4)}:${Math.round(e[12] * 400)}:${Math.round(e[13] * 400)}:${Math.round(e[14] * 400)}:${Math.round(e[0] * 120)}:${Math.round(e[5] * 120)}`);
    }
    const nextUploadSig = frameSigParts.join('|');
    if (nextUploadSig === uploadSig.current && target.userData.metalDeposit && (totalMass <= 0 || target.count > 0)) return;

    // Adaptive aggregate density per carrier conserves exact total deposited volume
    // while keeping total draw triangles & CPU anchor computation silky-smooth at 60 FPS.
    const preferred = Math.min(DEPOSIT_AGGREGATES_PER_CARRIER, Math.max(1, spec.preferredAggregatesPerCarrier));
    const perCarrierAggregates = carriers.length > 24 ? 2 : carriers.length > 8 ? Math.min(4, preferred) : preferred;
    const compactSampling = carriers.length > 6;
    const alive = new Set<string>();
    let inLiquid: ReturnType<typeof stockPointInAqueousLiquid> | undefined;
    let instanceIndex = 0;
    let rebuiltThisFrame = 0;
    let pendingRebuilds = false;
    const maxRebuildsPerFrame = carriers.length > 12 ? 8 : carriers.length;
    const maxInstances = capacity * DEPOSIT_AGGREGATES_PER_CARRIER;
    for (let index = 0; index < carriers.length; index++) {
      const carrier = carriers[index];
      // Ag nucleates across wet copper. Only the late fringe projects
      // from the granular deposit, never a full deposit in each long branch.
      const fringe = spec.id === 'cu_agno3' ? silverFringe(totalMass, coating.substrateMass_g) : 1;
      const fraction = spec.id === 'cu_agno3' ? .003 * Math.max(0, fringe - .3) ** 2 : 1;
      const ml = fraction * masses[index] / DEPOSIT_DENSITY_G_ML[product];
      const volume = frame.worldSpace ? ml * 1e-6 / METERS_PER_SCENE_UNIT ** 3 : solidSceneVolume(vessel, ml);
      if (!(volume > 0)) continue;
      const key = carrier.id ?? `static:${index}`;
      alive.add(key);
      const ce = carrier.matrix.elements;
      const wetSig = `${spec.habit}:${volQuant}:${Math.round(ce[13] * 60)}:${Math.round(ce[4] * 24)}:${Math.round(ce[5] * 24)}`;
      let entry = cache.current.get(key);
      if (!entry || entry.source !== frame.geometry || (entry.wetSig !== wetSig && rebuiltThisFrame < maxRebuildsPerFrame)) {
        if (!frame.worldSpace) inLiquid ??= stockPointInAqueousLiquid(vessel);
        entry = {
          source: frame.geometry,
          wetSig,
          anchors: metalDepositAnchors(
            frame.geometry,
            carrier.matrix,
            liveGeometry,
            volume,
            frame.worldSpace ? undefined : vessel.type,
            perCarrierAggregates,
            inLiquid,
            frame.supportFloorY,
            compactSampling,
          ),
        };
        cache.current.set(key, entry);
        rebuiltThisFrame++;
      } else if (entry.wetSig !== wetSig) {
        pendingRebuilds = true;
      }
      const anchorShare = entry.anchors.length > 0 ? volume / entry.anchors.length : 0;
      for (let a = 0; a < entry.anchors.length && instanceIndex < maxInstances; a++) {
        target.setMatrixAt(instanceIndex++, metalDepositPlacementInto(_depositMatrix, entry.anchors[a], carrier.matrix, liveGeometry, anchorShare));
      }
    }
    for (const key of cache.current.keys()) if (!alive.has(key)) cache.current.delete(key);
    target.count = instanceIndex;
    target.instanceMatrix.needsUpdate = target.count > 0;
    target.userData.metalDeposit = {
      product,
      reactionId: spec.id,
      habit: spec.habit,
      mass_g: totalMass,
      carrierIds: carriers.filter((_, i) => masses[i] > 0).map(carrier => carrier.id),
      support: 'stock-mesh-surface',
    };
    uploadSig.current = pendingRebuilds ? '' : nextUploadSig;
  });

  return <instancedMesh ref={mesh} name={`stock_coating_${substrate}_${product}`} args={[initialGeometry, undefined, capacity * DEPOSIT_AGGREGATES_PER_CARRIER]}
    visible={initialSpec.habit !== 'conformal_satin_film'} raycast={NOOP_RAYCAST} frustumCulled={false} renderOrder={3}>
    <meshStandardMaterial
      ref={matRef}
      color={initialSpec.aggregateColorMature}
      metalness={initialSpec.aggregateMetalness}
      roughness={initialSpec.aggregateRoughness}
      envMapIntensity={initialSpec.aggregateEnvMapIntensity}
    />
  </instancedMesh>;
}

/**
 * Seamless conformal electroplated/etched metal sheath rendered directly over the
 * submerged portion of solid metal stock ONLY for reactions whose real electrochemistry
 * forms a continuous surface film or matte base skin (e.g. Fe+CuSO4 satin salmon-copper,
 * Fe+CuCl2 rough terracotta crust, Zn+CuSO4 dark blackish-brown base, Zn+FeSO4 dull grey iron).
 * Geometrically clipped right at the vessel-local liquid waterline so ZERO copper triangles
 * exist above the meniscus and the dry upper nail stays 100% clean bare metallic steel.
 */
export function ConformalPlatingSheath({ substrate, readFrame, capacity }: {
  substrate: string; readFrame: () => MetalDepositFrame | null; capacity: number;
}) {
  const [sheathKey, setSheathKey] = useState<string | null>(null);
  const sheathKeyRef = useRef<string | null>(null);
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const clippedMeshRef = useRef<THREE.Mesh>(null);
  const microGrainRef = useRef<THREE.InstancedMesh>(null);
  const instMeshRef = useRef<THREE.InstancedMesh>(null);
  const clippedGeoRef = useRef<THREE.BufferGeometry | null>(null);
  const emptyGeometry = useMemo(() => new THREE.BufferGeometry(), []);
  const microGrainGeo = useMemo(() => getMicroGrainGeometry(), []);
  const waterlineUniform = useMemo(() => ({value: -1e6}), []);
  const silver = sheathKey?.startsWith('Ag:') ?? false;
  const sheathMaterial = useMemo(() => {
    const tex = getPlatingTextureSet();
    const material = new THREE.MeshStandardMaterial({
      color: '#d65a31',
      transparent: true,
      depthWrite: false,
      map: silver ? null : tex.colorMap,
      bumpMap: tex.bumpMap,
      bumpScale: 0.14,
      roughnessMap: tex.roughnessMap,
      emissive: '#2c0f06',
      emissiveIntensity: 0.16,
      metalness: 0.54,
      roughness: 0.78,
      envMapIntensity: 1.35,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    // Clip silver in vessel coordinates on the GPU. No triangle rebuild
    // or resampling the texture every time a thin wire rolls on the floor.
    if (silver) {
      material.onBeforeCompile = shader => {
        shader.uniforms.bathY = waterlineUniform;
        shader.vertexShader = 'varying float carrierY;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\ncarrierY = (instanceMatrix * vec4(position, 1.)).y;');
        shader.fragmentShader = 'varying float carrierY; uniform float bathY;\n' + shader.fragmentShader.replace(
          '#include <color_fragment>', '#include <color_fragment>\nif (carrierY > bathY) discard;');
      };
    }
    return material;
  }, [silver, waterlineUniform]);
  const microGrainMaterial = useMemo(() => {
    const tex = getPlatingTextureSet();
    return new THREE.MeshStandardMaterial({
      color: '#ffffff',
      bumpMap: tex.bumpMap,
      bumpScale: 0.08,
      roughnessMap: tex.roughnessMap,
      emissive: '#2a0d05',
      emissiveIntensity: 0.18,
      metalness: 0.48,
      roughness: 0.82,
      flatShading: true,
      envMapIntensity: 1.25,
    });
  }, []);
  useEffect(() => () => {
    sheathMaterial.dispose();
    microGrainMaterial.dispose();
    emptyGeometry.dispose();
    clippedGeoRef.current?.dispose();
    clippedGeoRef.current = null;
  }, [sheathMaterial, microGrainMaterial, emptyGeometry]);
  const platedHeight = useRef({carrier: "", localY: -Infinity});
  const highWaterRef = useRef<{ rev: number; maxLocalY: number }>({ rev: -1, maxLocalY: -Infinity });
  const uploadSig = useRef('');
  const useClippedMesh = !silver && capacity <= 6;
  useEffect(() => {
    if (instMeshRef.current) {
      instMeshRef.current.count = 0;
    }
    if (microGrainRef.current) {
      microGrainRef.current.count = 0;
    }
    if (clippedMeshRef.current) {
      clippedMeshRef.current.geometry = emptyGeometry;
      clippedMeshRef.current.visible = false;
    }
    uploadSig.current = '';
  }, [sheathKey, geometry, capacity, emptyGeometry]);

  useFrame(() => {
    const frame = readFrame();
    const match = frame
      ? metalSurfaceAppearances(frame.vessel)
          .filter(group => sameMolecularFormula(group.substrate, substrate))
          .map(group => ({
            group,
            spec: resolveMetalDepositSpec(group.product, group.reactionId, group.chemicalSubstrate ?? substrate),
          }))
          .find(item => item.spec.hasConformalSheath)
      : undefined;
    const nextKey = match ? `${match.group.product}:${match.spec.id}` : null;
    if (nextKey !== sheathKeyRef.current) {
      sheathKeyRef.current = nextKey;
      setSheathKey(nextKey);
      uploadSig.current = '';
    }
    const nextGeo = match && frame?.geometry ? getInflatedSheathGeometry(frame.geometry) : null;
    if (nextGeo !== geometryRef.current) {
      geometryRef.current = nextGeo;
      setGeometry(nextGeo);
      uploadSig.current = '';
    }
    const clippedMesh = clippedMeshRef.current;
    const microGrains = microGrainRef.current;
    const instMesh = instMeshRef.current;
    if ((!clippedMesh && !instMesh) || !frame || !match || !nextGeo) {
      if (instMesh && instMesh.count !== 0) instMesh.count = 0;
      if (microGrains && microGrains.count !== 0) microGrains.count = 0;
      if (clippedMesh && clippedMesh.visible) clippedMesh.visible = false;
      uploadSig.current = '';
      return;
    }

    const { group: conformal, spec } = match;
    const { vessel, carriers } = frame;
    const rev = vessel.effectSampleRevision ?? 0;
    if (highWaterRef.current.rev !== rev) {
      highWaterRef.current = { rev, maxLocalY: -Infinity };
    }
    const hasLiquid = !frame.worldSpace && vessel.volume_ml > 0.1;
    const liquidLocalY = hasLiquid ? vesselLiquidSurfaceY(vessel) : highWaterRef.current.maxLocalY;
    if (hasLiquid && liquidLocalY > highWaterRef.current.maxLocalY) {
      highWaterRef.current.maxLocalY = liquidLocalY;
    }

    const unresolvedMass = unresolvedMetalMassForSubstrate(vessel, substrate, conformal.product);
    const masses = carriers.map(carrier =>
      carrier.id ? attachedMetalMassForCarrier(vessel, carrier.id, conformal.product) : unresolvedMass * carrier.share
    );
    const totalPlated = masses.reduce((s, m) => s + m, 0);
    if (totalPlated <= 1e-10) {
      if (instMesh && instMesh.count !== 0) instMesh.count = 0;
      if (microGrains && microGrains.count !== 0) microGrains.count = 0;
      if (clippedMesh && clippedMesh.visible) clippedMesh.visible = false;
      uploadSig.current = '';
      return;
    }

    // A trace deposit must not instantly repaint the entire wet portion.
    const coverage = silver
      ? 1 - Math.exp(-totalPlated / Math.max(.0005, conformal.substrateMass_g * .012))
      : 1 - Math.exp(-totalPlated / Math.max(.018, conformal.substrateMass_g * .028));
    sheathMaterial.opacity = coverage;
    _colorFresh.set(spec.sheathColorFresh);
    _colorMature.set(spec.sheathColorMature);
    sheathMaterial.color.copy(_colorFresh).lerp(_colorMature, coverage * 0.75);
    if (!frame.worldSpace && conformal.product === 'Cu' && sameMolecularFormula(substrate, 'Fe')) {
      const mask = copperBathMask(vessel);
      sheathMaterial.color.lerp(_colorFresh.set('#191d22'), mask);
      microGrainMaterial.color.setScalar(1 - mask);
    } else microGrainMaterial.color.setScalar(1);
    _emissiveScratch.copy(sheathMaterial.color).multiplyScalar(0.14 * coverage);
    sheathMaterial.emissive.copy(_emissiveScratch);
    sheathMaterial.emissiveIntensity = 1.0;
    sheathMaterial.metalness = spec.sheathMetalness;
    // roughnessMap modulates local roughness (0.34..0.96), so keep tactile velvety-rough finish
    sheathMaterial.roughness = Math.min(1, Math.max(0.62, spec.sheathRoughness * 1.25));
    if (silver) {
      sheathMaterial.color.multiplyScalar(.72);
      sheathMaterial.metalness = .8;
      sheathMaterial.roughness = .75;
      sheathMaterial.emissive.copy(sheathMaterial.color).multiplyScalar(.10);
    }
    sheathMaterial.bumpScale = silver ? .024 + .045 * coverage : .065 + .115 * coverage;
    sheathMaterial.envMapIntensity = silver ? 1.2 : spec.aggregateEnvMapIntensity;
    microGrainMaterial.emissive.copy(_emissiveScratch);
    microGrainMaterial.metalness = Math.max(0.25, spec.sheathMetalness * 0.88);
    microGrainMaterial.roughness = Math.min(1, spec.sheathRoughness * 1.32);

    const maxVesselTopY = vesselInterior(vessel.type).topY - 0.02;
    let waterline = frame.worldSpace
      ? 1e6
      : (Number.isFinite(liquidLocalY) ? Math.min(liquidLocalY - 0.003, maxVesselTopY) : -1e6);

    if (silver && instMesh) {
      waterlineUniform.value = waterline;
      let n = 0;
      for (let i = 0; i < carriers.length && n < capacity; i++) {
        if (masses[i] > 1e-10) instMesh.setMatrixAt(n++, carriers[i].matrix);
      }
      instMesh.count = n;
      instMesh.instanceMatrix.needsUpdate = n > 0;
      return;
    }

    // Store the plating front in shaft coordinates so lifting a nail
    // exposes the copper already attached to it.
    if (substrate === 'Fe (nail)' && carriers.length === 1 && !frame.worldSpace) {
      const carrier = carriers[0];
      const key = rev + ':' + carrier.id;
      if (platedHeight.current.carrier !== key) platedHeight.current = {carrier:key,localY:-Infinity};
      const m = carrier.matrix.elements;
      if (vessel.nailTravel !== undefined && m[5] > 0) {
        const front = (waterline - m[13]) / m[5];
        platedHeight.current.localY = Math.max(platedHeight.current.localY, front);
        waterline = m[13] + m[5] * platedHeight.current.localY;
      }
    }
    const sigParts = [
      useClippedMesh ? 'clip' : 'inst',
      spec.id,
      conformal.product,
      Math.round(coverage * 24),
      Math.round(waterline * 100),
    ];
    const platedNail = substrate === 'Fe (nail)' && conformal.product === 'Cu';
    const activeIndices: number[] = [];
    for (let i = 0; i < carriers.length && activeIndices.length < capacity; i++) {
      if (!(masses[i] > 1e-10)) continue;
      const e = carriers[i].matrix.elements;
      sigParts.push(`${i}:${Math.round(e[12] * 200)}:${Math.round(e[13] * 200)}:${Math.round(e[14] * 200)}:${Math.round(e[5] * 80)}`);
      if (platedNail) sigParts.push(String(Math.round(masses[i] * 1000)));
      activeIndices.push(i);
    }

    const nextSig = sigParts.join('|');
    if (nextSig === uploadSig.current) {
      if (useClippedMesh && clippedMesh) {
        if (clippedGeoRef.current && clippedMesh.geometry !== clippedGeoRef.current) {
          clippedMesh.geometry = clippedGeoRef.current;
        }
        clippedMesh.visible = (clippedGeoRef.current?.getAttribute('position')?.count ?? 0) > 0;
      }
      return;
    }
    uploadSig.current = nextSig;

    const growScale = 1 + (spec.sheathAxialBoostGrow ?? 0.003) * coverage * 0.45;
    const activeMatrices: THREE.Matrix4[] = [];
    for (let k = 0; k < activeIndices.length; k++) {
      const idx = activeIndices[k];
      carriers[idx].matrix.decompose(_sheathPos, _sheathQuat, _sheathScale);
      const grain = platedNail && carriers[idx].id
        ? vessel.stockMotion?.grains.find(p => p.id === carriers[idx].id) : undefined;
      _sheathScale.multiplyScalar(grain ? platedNailScale(grain.mass_g, masses[idx]) : growScale);
      activeMatrices.push(new THREE.Matrix4().compose(_sheathPos, _sheathQuat, _sheathScale));
    }

    if (useClippedMesh && clippedMesh) {
      const nextClipped = clipSheathGeometryBelowWaterline(nextGeo, activeMatrices, waterline);
      const hasVerts = (nextClipped.getAttribute('position')?.count ?? 0) > 0;
      clippedGeoRef.current?.dispose();
      clippedGeoRef.current = nextClipped;
      clippedMesh.geometry = nextClipped;
      clippedMesh.visible = hasVerts;
      if (microGrains) {
        if (hasVerts) {
          populateSubmergedMicroGrains(nextClipped, microGrains, sheathMaterial.color, waterline, coverage, MICRO_GRAIN_COUNT);
        } else {
          microGrains.count = 0;
        }
      }
    } else if (instMesh) {
      for (let i = 0; i < activeMatrices.length; i++) {
        instMesh.setMatrixAt(i, activeMatrices[i]);
      }
      instMesh.count = activeMatrices.length;
      instMesh.instanceMatrix.needsUpdate = activeMatrices.length > 0;
    }
  });

  if (!sheathKey || !geometry) return null;
  const [product] = sheathKey.split(':');
  if (useClippedMesh) {
    return (
      <>
        <mesh
          ref={clippedMeshRef}
          name={`stock_conformal_sheath_clipped_${substrate}_${product}`}
          material={sheathMaterial}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
          renderOrder={3}
        />
        <instancedMesh
          ref={microGrainRef}
          name={`stock_conformal_micrograins_${substrate}_${product}`}
          args={[microGrainGeo, microGrainMaterial, MICRO_GRAIN_COUNT]}
          raycast={NOOP_RAYCAST}
          frustumCulled={false}
          renderOrder={3}
        />
      </>
    );
  }
  return (
    <instancedMesh
      ref={instMeshRef}
      name={`stock_conformal_sheath_${substrate}_${product}`}
      args={[geometry, sheathMaterial, capacity]}
      raycast={NOOP_RAYCAST}
      frustumCulled={false}
      renderOrder={3}
    />
  );
}
