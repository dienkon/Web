import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PrecipitateProfile } from '../core/SimulationTypes';
import { resolvePrecipitateVisualHabit } from '../core/SimulationConfig';
import type { MetalDepositHabit } from '../../science/metalDepositMorphology';
import { createGelGeometry } from './gelGeometry';

function clampToUnitBall(geometry: THREE.BufferGeometry, maxRadius = 0.995): THREE.BufferGeometry {
  const pos = geometry.getAttribute('position');
  if (!pos) return geometry;
  let maxFound = 0;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i));
    if (r > maxFound) maxFound = r;
  }
  if (maxFound > maxRadius) {
    const scale = maxRadius / maxFound;
    geometry.scale(scale, scale, scale);
  }
  return geometry;
}

/**
 * Ensures surface-attached metal crystal/crust geometries sit strictly flush
 * on the substrate tangent plane (minY === 0) and fit inside the unit ball.
 */
function seatOnBaseAndClamp(geometry: THREE.BufferGeometry, maxRadius = 0.995): THREE.BufferGeometry {
  const pos = geometry.getAttribute('position');
  if (pos && pos.count > 0) {
    let minY = Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
    }
    if (Number.isFinite(minY) && Math.abs(minY) > 1e-7) {
      geometry.translate(0, -minY, 0);
    }
  }
  clampToUnitBall(geometry, maxRadius);
  geometry.computeBoundingSphere();
  return geometry;
}

function mergeSafe(pieces: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = pieces.map(g => {
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    if (!nonIdx.getAttribute('normal')) nonIdx.computeVertexNormals();
    // Strip UV to prevent attribute mismatch across primitive types; procedural metal/precipitate materials don't require UVs.
    if (nonIdx.getAttribute('uv')) nonIdx.deleteAttribute('uv');
    return nonIdx;
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach(g => g.dispose());
  if (!merged) throw new Error('Failed to merge precipitate deposit geometries');
  return merged;
}

function makeStrut(a: THREE.Vector3, b: THREE.Vector3, baseW: number, tipW: number, radialSegs = 4): THREE.BufferGeometry | null {
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 1e-5) return null;
  const g = new THREE.CylinderGeometry(tipW, baseW, len, radialSegs, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
  return g;
}

/**
 * Authentic crystallographic metallic micro-needles & thin flat twin branches
 * (Cu + AgNO3 "Silver Tree / Arbor Dianae") growing along <111>/<110>
 * FCC twin axes at ~58°–60° angles — sharp, slender, sparkling silver needles.
 */
function buildDendriteGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const radialSegs = 4;
  const addNeedle = (a: THREE.Vector3, b: THREE.Vector3, baseW: number, tipW: number) => {
    const g = makeStrut(a, b, baseW, tipW, radialSegs);
    if (g) pieces.push(g);
  };

  // Primary slender crystal needle spine seated on y = 0
  addNeedle(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.90, 0), 0.032, 0.005);

  // Twin acicular needles radiating at authentic ~58° crystallographic angles
  const primaryNeedles: Array<[number, number, number, number]> = reduced
    ? [
        [0.0, 0.14, 0.44, 0.44],
        [Math.PI * 0.67, 0.24, 0.42, 0.40],
        [Math.PI * 1.33, 0.34, 0.38, 0.36],
        [Math.PI * 0.33, 0.48, 0.32, 0.30],
      ]
    : [
        [0.0, 0.08, 0.50, 0.46],
        [Math.PI * 0.50, 0.14, 0.48, 0.44],
        [Math.PI * 1.00, 0.20, 0.46, 0.42],
        [Math.PI * 1.50, 0.26, 0.42, 0.38],
        [Math.PI * 0.25, 0.38, 0.36, 0.34],
        [Math.PI * 0.75, 0.44, 0.34, 0.32],
        [Math.PI * 1.25, 0.52, 0.30, 0.28],
        [Math.PI * 1.75, 0.60, 0.25, 0.24],
      ];

  for (let i = 0; i < primaryNeedles.length; i++) {
    const [az, baseY, radial, rise] = primaryNeedles[i];
    const start = new THREE.Vector3(0, baseY, 0);
    const tip = new THREE.Vector3(Math.cos(az) * radial, baseY + rise, Math.sin(az) * radial);
    addNeedle(start, tip, 0.022, 0.004);
    if (!reduced && i < 6) {
      // Fine secondary twin micro-needles at ~60° off each primary crystal spine
      const mid = start.clone().lerp(tip, 0.50);
      const subAz = az + (i % 2 === 0 ? 0.92 : -0.92);
      const subTip = new THREE.Vector3(
        mid.x + Math.cos(subAz) * 0.20,
        mid.y + 0.17,
        mid.z + Math.sin(subAz) * 0.20,
      );
      addNeedle(mid, subTip, 0.013, 0.003);
    }
  }

  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Flush, low-profile sintered metallic micro-crust for conformal displacement plating
 * (e.g. Fe + CuSO4 satin salmon-copper film, Zn + FeSO4 dull matte iron film).
 * Gently organic perimeter avoids stiff cylindrical warts while staying flush (maxY < 0.45*maxR).
 */
export function buildConformalMetalCrustGeometry(reduced: boolean): THREE.BufferGeometry {
  const segs = reduced ? 6 : 10;
  const base = new THREE.CylinderGeometry(0.46, 0.72, 0.15, segs, 1);
  base.translate(0, 0.075, 0);
  const pos = base.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      const organic = 1 + 0.07 * Math.sin(ang * 3 + 0.4) + 0.04 * Math.cos(ang * 5 - 0.7);
      pos.setX(i, x * organic);
      pos.setZ(i, z * organic);
    }
  }
  base.computeVertexNormals();
  if (!reduced) {
    const cap = new THREE.CylinderGeometry(0.22, 0.44, 0.05, segs, 1);
    cap.translate(0, 0.175, 0);
    const merged = mergeSafe([base, cap]);
    base.dispose();
    cap.dispose();
    return seatOnBaseAndClamp(merged);
  }
  return seatOnBaseAndClamp(base);
}

/**
 * Rough, pitted nodular/botryoidal copper crust formed in aggressive Cl⁻ media
 * (Fe + CuCl2): visibly bumpier, thicker, darker micro-nodule aggregate than Fe + CuSO4.
 */
function buildNodularCrustGeometry(reduced: boolean): THREE.BufferGeometry {
  const sub = reduced ? 0 : 1;
  const pieces: THREE.BufferGeometry[] = [];
  const base = new THREE.CylinderGeometry(0.42, 0.56, 0.08, reduced ? 6 : 10, 1);
  base.translate(0, 0.04, 0);
  pieces.push(base);
  const nodules: Array<[number, number, number, number, number]> = reduced
    ? [
        [0, 0.19, 0, 0.21, 0.85],
        [0.32, 0.14, 0.14, 0.17, 0.82],
        [-0.28, 0.15, -0.18, 0.18, 0.80],
        [0.06, 0.14, -0.32, 0.15, 0.82],
      ]
    : [
        [0, 0.22, 0, 0.23, 0.88],
        [0.35, 0.16, 0.14, 0.18, 0.86],
        [-0.33, 0.17, 0.18, 0.17, 0.82],
        [-0.25, 0.16, -0.27, 0.19, 0.80],
        [0.24, 0.15, -0.29, 0.16, 0.84],
        [0.05, 0.16, 0.36, 0.16, 0.82],
        [-0.08, 0.33, 0.09, 0.13, 0.94],
        [0.14, 0.30, -0.10, 0.12, 0.90],
      ];
  for (const [x, y, z, r, sy] of nodules) {
    const g = new THREE.DodecahedronGeometry(r, sub);
    g.scale(1.06, sy, 0.96);
    g.translate(x, y, z);
    pieces.push(g);
  }
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Isolated globular crystallite bead rosette (1–4 µm cluster habit for Al + CuSO4)
 * erupting locally at breaches in the passive Al₂O₃ film.
 */
function buildGlobularRosetteGeometry(reduced: boolean): THREE.BufferGeometry {
  const sub = reduced ? 0 : 1;
  const beads: Array<[number, number, number, number]> = reduced
    ? [
        [0, 0.24, 0, 0.24],
        [0.26, 0.16, 0.12, 0.16],
        [-0.24, 0.17, -0.14, 0.17],
        [0.02, 0.15, -0.26, 0.15],
      ]
    : [
        [0, 0.26, 0, 0.26],
        [0.30, 0.17, 0.10, 0.17],
        [-0.28, 0.18, 0.16, 0.18],
        [-0.20, 0.16, -0.26, 0.16],
        [0.22, 0.16, -0.24, 0.16],
        [0.06, 0.15, 0.30, 0.15],
        [0.10, 0.36, -0.06, 0.14],
        [-0.12, 0.34, 0.08, 0.13],
      ];
  const pieces = beads.map(([x, y, z, r]) => {
    const g = new THREE.IcosahedronGeometry(r, sub);
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Porous, gnarled, light-trapping spongy copper moss (Zn + CuSO4, Zn + CuCl2):
 * irregular foam-like dark mossy lobes & stubby micro-branches protruding off etched Zn.
 */
function buildSpongyMossGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const sub = reduced ? 0 : 1;
  const lobes: Array<[number, number, number, number, number]> = reduced
    ? [
        [0, 0.18, 0, 0.22, 1.05],
        [0.24, 0.28, 0.14, 0.18, 1.15],
        [-0.22, 0.32, -0.12, 0.18, 1.2],
        [0.06, 0.46, -0.08, 0.16, 1.1],
        [-0.10, 0.22, 0.26, 0.16, 0.95],
      ]
    : [
        [0, 0.16, 0, 0.24, 1.0],
        [0.28, 0.22, 0.12, 0.19, 1.15],
        [-0.26, 0.26, 0.16, 0.18, 1.10],
        [-0.22, 0.24, -0.24, 0.19, 1.05],
        [0.22, 0.20, -0.24, 0.17, 1.12],
        [0.10, 0.42, 0.10, 0.18, 1.20],
        [-0.14, 0.46, -0.06, 0.17, 1.18],
        [0.02, 0.58, 0.02, 0.15, 1.10],
        [0.32, 0.38, -0.08, 0.13, 1.05],
        [-0.30, 0.40, 0.04, 0.13, 1.05],
      ];
  for (let i = 0; i < lobes.length; i++) {
    const [x, y, z, r, sy] = lobes[i];
    const g = i % 2 === 0 ? new THREE.DodecahedronGeometry(r, sub) : new THREE.OctahedronGeometry(r, sub);
    g.scale(0.95 + (i % 3) * 0.08, sy, 1.04 - (i % 2) * 0.10);
    g.rotateY(i * 1.1);
    g.translate(x, y, z);
    pieces.push(g);
  }
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Voluminous, fluffy coral-like spongy copper bloom (Al + CuCl2):
 * forked dendritic coral stalks crowned with porous knobby sponge tips.
 */
function buildCoralSpongeGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const segs = reduced ? 4 : 6;
  const branches: Array<[THREE.Vector3, THREE.Vector3, number, number]> = reduced
    ? [
        [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.62, 0), 0.064, 0.044],
        [new THREE.Vector3(0, 0.20, 0), new THREE.Vector3(0.42, 0.68, 0.16), 0.048, 0.036],
        [new THREE.Vector3(0, 0.24, 0), new THREE.Vector3(-0.40, 0.72, 0.20), 0.048, 0.036],
        [new THREE.Vector3(0, 0.22, 0), new THREE.Vector3(0.05, 0.66, -0.42), 0.046, 0.034],
      ]
    : [
        [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.70, 0), 0.068, 0.044],
        [new THREE.Vector3(0, 0.18, 0), new THREE.Vector3(0.46, 0.58, 0.18), 0.050, 0.034],
        [new THREE.Vector3(0, 0.22, 0), new THREE.Vector3(-0.42, 0.64, 0.24), 0.050, 0.034],
        [new THREE.Vector3(0, 0.20, 0), new THREE.Vector3(-0.16, 0.60, -0.44), 0.046, 0.032],
        [new THREE.Vector3(0, 0.26, 0), new THREE.Vector3(0.34, 0.56, -0.34), 0.044, 0.032],
        [new THREE.Vector3(0.24, 0.38, 0.09), new THREE.Vector3(0.56, 0.80, -0.06), 0.036, 0.026],
        [new THREE.Vector3(-0.22, 0.42, 0.12), new THREE.Vector3(-0.52, 0.82, -0.08), 0.036, 0.026],
        [new THREE.Vector3(0.02, 0.42, -0.18), new THREE.Vector3(-0.10, 0.80, -0.50), 0.034, 0.025],
      ];
  for (const [a, b, w0, w1] of branches) {
    const strut = makeStrut(a, b, w0, w1, segs);
    if (strut) pieces.push(strut);
    const knob = new THREE.DodecahedronGeometry(w1 * 1.48, reduced ? 0 : 1);
    knob.translate(b.x, b.y, b.z);
    pieces.push(knob);
  }
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Craggy amorphous dark metallic powder/sponge agglomerate
 * (Mg + CuSO4, Mg + AgNO3, Al + AgNO3, Mg + FeSO4) where extreme overpotential
 * and H₂ evolution shatter crystal symmetry into dark matte porous clumps.
 */
function buildDarkSpongePowderGeometry(reduced: boolean): THREE.BufferGeometry {
  const sub = reduced ? 0 : 1;
  const grains: Array<[number, number, number, number]> = reduced
    ? [
        [0, 0.22, 0, 0.24],
        [0.24, 0.16, 0.12, 0.17],
        [-0.24, 0.15, -0.14, 0.17],
        [0.04, 0.34, -0.06, 0.14],
      ]
    : [
        [0, 0.22, 0, 0.25],
        [0.28, 0.16, 0.14, 0.18],
        [-0.26, 0.17, 0.16, 0.17],
        [-0.22, 0.15, -0.24, 0.18],
        [0.22, 0.14, -0.22, 0.16],
        [0.06, 0.36, 0.08, 0.15],
        [-0.10, 0.38, -0.08, 0.14],
        [0.02, 0.14, 0.30, 0.14],
      ];
  const pieces = grains.map(([x, y, z, r], i) => {
    const g = i % 2 === 0 ? new THREE.OctahedronGeometry(r, sub) : new THREE.DodecahedronGeometry(r, sub);
    g.scale(1.12, 0.84, 0.94);
    g.rotateY(i * 0.9);
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Dense, shorter, velvety grey-silver mossy bristle tuft (Fe + AgNO3 "silver fur"):
 * faster kinetics than Cu + AgNO3 yield crowded short fuzzy filaments rather than tall sharp trees.
 */
function buildVelvetMossDendriteGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const base = new THREE.DodecahedronGeometry(0.14, reduced ? 0 : 1);
  base.scale(1.20, 0.52, 1.20);
  base.translate(0, 0.07, 0);
  pieces.push(base);
  const count = reduced ? 10 : 18;
  for (let i = 0; i < count; i++) {
    const az = i * 2.39996;
    const tilt = 0.22 + (i % 4) * 0.24;
    const len = 0.44 + (i % 4) * 0.08;
    const bx = Math.cos(az) * 0.08;
    const bz = Math.sin(az) * 0.08;
    const tx = bx + Math.cos(az) * Math.sin(tilt) * len;
    const ty = 0.08 + Math.cos(tilt) * len;
    const tz = bz + Math.sin(az) * Math.sin(tilt) * len;
    const bristle = makeStrut(new THREE.Vector3(bx, 0.06, bz), new THREE.Vector3(tx, ty, tz), 0.022, 0.006, 4);
    if (bristle) pieces.push(bristle);
  }
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Chaotic, bushy, highly branched feathery silver dendritic thicket (Zn + AgNO3):
 * high overpotential (ΔE° = 1.56 V) drives dense multi-stemmed feathery branching.
 */
function buildFeatheryBushDendriteGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const stems: Array<[number, number, number]> = reduced
    ? [
        [0, 0.15, 0.72],
        [2.09, 0.38, 0.64],
        [4.18, 0.42, 0.62],
      ]
    : [
        [0.0, 0.14, 0.78],
        [1.26, 0.36, 0.72],
        [2.51, 0.42, 0.68],
        [3.77, 0.38, 0.70],
        [5.03, 0.44, 0.66],
      ];
  for (let s = 0; s < stems.length; s++) {
    const [az, spread, height] = stems[s];
    const start = new THREE.Vector3(0, 0, 0);
    const tip = new THREE.Vector3(Math.cos(az) * spread, height, Math.sin(az) * spread);
    const main = makeStrut(start, tip, 0.030, 0.007, 4);
    if (main) pieces.push(main);
    const twigs = reduced ? 2 : 4;
    for (let t = 0; t < twigs; t++) {
      const f = 0.28 + (t / twigs) * 0.52;
      const mid = start.clone().lerp(tip, f);
      const side = t % 2 === 0 ? 1 : -1;
      const twigAz = az + side * 0.85;
      const twigLen = (reduced ? 0.24 : 0.26) * (1 - f * 0.35);
      const twigTip = new THREE.Vector3(
        mid.x + Math.cos(twigAz) * twigLen,
        mid.y + twigLen * 0.65,
        mid.z + Math.sin(twigAz) * twigLen,
      );
      const twig = makeStrut(mid, twigTip, 0.018, 0.004, 4);
      if (twig) pieces.push(twig);
    }
  }
  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Broad, flat, lustrous metallic fern-like leaf plates (Zn + Pb(NO3)2 "Lead Tree / Arbor Saturni"):
 * Pb FCC facet anisotropy grows 2D serrated laminar leaf blades along a central rachis —
 * visually distinct flat fern fronds, NOT thin silver needles.
 */
function buildLaminarFernPlateGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const addFrond = (rotY: number, tiltZ: number, scaleLen: number) => {
    const groupPieces: THREE.BufferGeometry[] = [];
    // Central flattened crystalline rachis
    const rachis = new THREE.BoxGeometry(0.055 * scaleLen, 0.88 * scaleLen, 0.022 * scaleLen);
    rachis.translate(0, 0.44 * scaleLen, 0);
    groupPieces.push(rachis);

    // Paired broad flat hexagonal-faceted laminar pinnae (fern leaflets) angled at ~58°
    const tiers = reduced ? 3 : 5;
    for (let i = 0; i < tiers; i++) {
      const frac = (i + 0.5) / tiers;
      const y = (0.14 + frac * 0.68) * scaleLen;
      const leafLen = (0.38 - frac * 0.19) * scaleLen;
      const leafWidth = (0.15 - frac * 0.05) * scaleLen;
      const thickness = 0.018 * scaleLen;
      for (const side of [-1, 1]) {
        const blade = new THREE.CylinderGeometry(leafWidth * 0.52, leafWidth * 0.72, thickness, 6, 1);
        blade.rotateX(Math.PI / 2); // face broad flat hexagonal plane toward ±Z
        blade.scale(leafLen / (leafWidth * 1.15), 1, 1);
        blade.rotateZ(side * 0.58);
        blade.translate(side * (leafLen * 0.50 + 0.02), y + leafLen * 0.24, 0);
        groupPieces.push(blade);
      }
    }
    // Terminal flat metallic spearhead tip
    const apex = new THREE.CylinderGeometry(0.04 * scaleLen, 0.11 * scaleLen, 0.018 * scaleLen, 6, 1);
    apex.rotateX(Math.PI / 2);
    apex.scale(0.85, 1.35, 1);
    apex.translate(0, 0.90 * scaleLen, 0);
    groupPieces.push(apex);

    const rotMat = new THREE.Matrix4()
      .makeRotationY(rotY)
      .multiply(new THREE.Matrix4().makeRotationZ(tiltZ));
    for (const g of groupPieces) {
      g.applyMatrix4(rotMat);
      pieces.push(g);
    }
  };

  addFrond(0, 0.06, 1.0);
  addFrond(Math.PI / 3, -0.22, 0.78);
  if (!reduced) {
    addFrond((2 * Math.PI) / 3, 0.20, 0.72);
  }

  const merged = mergeSafe(pieces);
  pieces.forEach(g => g.dispose());
  return seatOnBaseAndClamp(merged);
}

/**
 * Returns a closed-manifold, unit-ball-bounded, y>=0 surface-attached 3D geometry
 * tailored to the exact electrochemical crystallization habit of each metal displacement reaction.
 */
export function buildMetalDepositHabitGeometry(
  habit: MetalDepositHabit,
  reduced: boolean,
): THREE.BufferGeometry {
  switch (habit) {
    case 'conformal_satin_film':
      return buildConformalMetalCrustGeometry(reduced);
    case 'nodular_crust':
      return buildNodularCrustGeometry(reduced);
    case 'globular_rosette':
      return buildGlobularRosetteGeometry(reduced);
    case 'spongy_moss':
      return buildSpongyMossGeometry(reduced);
    case 'coral_sponge':
      return buildCoralSpongeGeometry(reduced);
    case 'dark_sponge_powder':
      return buildDarkSpongePowderGeometry(reduced);
    case 'velvet_moss_dendrite':
      return buildVelvetMossDendriteGeometry(reduced);
    case 'feathery_bush_dendrite':
      return buildFeatheryBushDendriteGeometry(reduced);
    case 'laminar_fern_plate':
      return buildLaminarFernPlateGeometry(reduced);
    case 'acicular_dendrite':
    default:
      return buildDendriteGeometry(reduced);
  }
}

function buildCurdGeometry(reduced: boolean): THREE.BufferGeometry {
  // Cohesive lumpy cottage-cheese curds (AgCl, AgBr, AgI): fused eccentric spheroids
  const sub = reduced ? 0 : 1;
  const lobes: Array<[number, number, number, number, number, number, number]> = [
    [0, 0, 0, 0.40, 1.06, 0.84, 1.02],
    [0.26, 0.10, 0.12, 0.27, 1.04, 0.90, 0.96],
    [-0.24, 0.12, -0.15, 0.26, 0.94, 0.92, 1.06],
    [0.10, -0.18, -0.24, 0.25, 1.02, 0.88, 0.98],
    [-0.14, -0.15, 0.25, 0.26, 0.96, 0.90, 1.04],
  ];
  const pieces = lobes.map(([x, y, z, r, sx, sy, sz]) => {
    const g = new THREE.IcosahedronGeometry(r, sub);
    g.scale(sx, sy, sz);
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeGeometries(pieces);
  pieces.forEach(g => g.dispose());
  return merged;
}

function buildFlocGeometry(reduced: boolean): THREE.BufferGeometry {
  // Loose, porous, feathery branched floc (Fe(OH)3, Mn(OH)2, CuI)
  const sub = reduced ? 0 : 1;
  const pieces = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.IcosahedronGeometry(i === 0 ? 0.30 : 0.20, sub);
    if (i > 0) {
      const a = i * 2.39996; // golden angle
      const radial = 0.32 + (i % 3) * 0.06;
      const y = ((i - 4.5) / 4.5) * 0.34;
      g.translate(Math.cos(a) * radial, y, Math.sin(a) * radial);
    }
    return g;
  });
  const merged = mergeGeometries(pieces);
  pieces.forEach(g => g.dispose());
  return merged;
}

function buildCubicCrystalGeometry(): THREE.BufferGeometry {
  // Exact halite cubic habit: equal edges and flat faces at (+/-0.5, +/-0.5, +/-0.5) inside the unit ball
  return new THREE.BoxGeometry(1, 1, 1);
}

function buildNeedleCrystalGeometry(reduced: boolean): THREE.BufferGeometry {
  // Slender faceted acicular prism (recrystallized PbCl2, boric/salicylic needles)
  const main = new THREE.CylinderGeometry(0.036, 0.052, 1.56, reduced ? 4 : 6, 1);
  if (reduced) return main;
  const tipTop = new THREE.ConeGeometry(0.036, 0.16, 6);
  tipTop.translate(0, 0.86, 0);
  const spur = new THREE.CylinderGeometry(0.022, 0.036, 1.04, 4, 1);
  spur.rotateZ(0.34);
  spur.rotateX(-0.20);
  const merged = mergeGeometries([main, tipTop, spur]);
  main.dispose();
  tipTop.dispose();
  spur.dispose();
  return merged;
}

function buildPlateCrystalGeometry(reduced: boolean): THREE.BufferGeometry {
  // Authentic 6-sided hexagonal basal platelet (PbI2 "Golden Rain"):
  // Both reduced and full retain strict 6-fold hexagonal crystal symmetry!
  if (reduced) {
    return new THREE.CylinderGeometry(0.78, 0.78, 0.044, 6, 1);
  }
  const core = new THREE.CylinderGeometry(0.78, 0.78, 0.036, 6, 1);
  const topBevel = new THREE.CylinderGeometry(0.66, 0.78, 0.014, 6, 1);
  topBevel.translate(0, 0.025, 0);
  const bottomBevel = new THREE.CylinderGeometry(0.78, 0.66, 0.014, 6, 1);
  bottomBevel.translate(0, -0.025, 0);
  const merged = mergeGeometries([core, topBevel, bottomBevel]);
  core.dispose();
  topBevel.dispose();
  bottomBevel.dispose();
  return merged;
}

function buildGranularGeometry(reduced: boolean): THREE.BufferGeometry {
  // Rhombohedral / angular mineral grit (CaCO3 calcite)
  const g = new THREE.OctahedronGeometry(0.66, reduced ? 0 : 1);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x + 0.12 * y, y * 0.92, z - 0.08 * y);
  }
  g.computeVertexNormals();
  return g;
}

function buildAmorphousBlackGeometry(reduced: boolean): THREE.BufferGeometry {
  // Craggy matte soot / metal-sulfide micro-agglomerate (CuS, PbS, Ag2S, CuO, MnO2)
  const sub = reduced ? 0 : 1;
  const offsets: Array<[number, number, number, number]> = [
    [0, 0, 0, 0.36],
    [0.22, 0.12, -0.10, 0.24],
    [-0.20, -0.14, 0.14, 0.23],
    [0.06, -0.18, -0.20, 0.21],
  ];
  const pieces = offsets.map(([x, y, z, r], idx) => {
    const g = idx % 2 === 0 ? new THREE.DodecahedronGeometry(r, sub) : new THREE.OctahedronGeometry(r, sub);
    g.translate(x, y, z);
    return g;
  });
  const merged = mergeGeometries(pieces);
  pieces.forEach(g => g.dispose());
  return merged;
}

function buildMetallicFilmFlakeGeometry(reduced: boolean): THREE.BufferGeometry {
  const seg = reduced ? 1 : 3;
  const g = new THREE.BoxGeometry(0.74, 0.028, 0.62, seg, 1, seg);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setY(i, y + 0.09 * x * x);
  }
  g.computeVertexNormals();
  return g;
}

/** Representative aggregates across all 12 canonical habits, not resolved primary particles.
 * All vertices fit inside the unit ball so the transport system's glyph envelope stays valid.
 * Shape never changes a particle's physical radius or represented mass. */
export function createPrecipitateGeometry(profile: PrecipitateProfile, detail: 'full' | 'reduced' = 'full'): THREE.BufferGeometry {
  const reduced = detail === 'reduced';
  const habit = resolvePrecipitateVisualHabit(profile);
  let geometry: THREE.BufferGeometry;

  switch (habit) {
    case 'dendrite':
      geometry = buildDendriteGeometry(reduced);
      break;
    case 'crystal_cubic':
      geometry = buildCubicCrystalGeometry();
      break;
    case 'crystal_needle':
      geometry = buildNeedleCrystalGeometry(reduced);
      break;
    case 'crystal_plate':
      geometry = buildPlateCrystalGeometry(reduced);
      break;
    case 'curd':
      geometry = buildCurdGeometry(reduced);
      break;
    case 'floc':
      geometry = buildFlocGeometry(reduced);
      break;
    case 'gel':
      geometry = createGelGeometry(reduced ? 0 : 2);
      break;
    case 'granular':
      geometry = buildGranularGeometry(reduced);
      break;
    case 'colloid':
      geometry = new THREE.IcosahedronGeometry(0.46, reduced ? 0 : 1);
      break;
    case 'amorphous_black':
      geometry = buildAmorphousBlackGeometry(reduced);
      break;
    case 'metallic_film':
      geometry = buildMetallicFilmFlakeGeometry(reduced);
      break;
    case 'fine_powder':
    default:
      geometry = new THREE.IcosahedronGeometry(0.50, reduced ? 0 : 1);
      break;
  }

  clampToUnitBall(geometry);
  geometry.computeBoundingSphere();
  return geometry;
}
