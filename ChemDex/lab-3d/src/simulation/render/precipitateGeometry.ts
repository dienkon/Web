import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PrecipitateProfile } from '../core/SimulationTypes';
import { resolvePrecipitateVisualHabit } from '../core/SimulationConfig';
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

function buildDendriteGeometry(reduced: boolean): THREE.BufferGeometry {
  const pieces: THREE.BufferGeometry[] = [];
  const radialSegs = reduced ? 3 : 5;
  const branch = (a: THREE.Vector3, b: THREE.Vector3, width: number) => {
    const direction = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(width * 0.4, width, direction.length(), radialSegs);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    g.translate(...a.clone().add(b).multiplyScalar(0.5).toArray());
    pieces.push(g);
  };
  branch(new THREE.Vector3(0, -0.64, 0), new THREE.Vector3(0, 0.70, 0), 0.062);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const y = -0.44 + i * 0.13;
    const tip = new THREE.Vector3(Math.cos(a) * 0.46, y + 0.30, Math.sin(a) * 0.46);
    branch(new THREE.Vector3(0, y, 0), tip, 0.044);
    if (!reduced && i % 2 === 1) {
      const mid = new THREE.Vector3(Math.cos(a) * 0.24, y + 0.15, Math.sin(a) * 0.24);
      const subAngle = a + 0.68;
      const subTip = new THREE.Vector3(
        mid.x + Math.cos(subAngle) * 0.22,
        mid.y + 0.16,
        mid.z + Math.sin(subAngle) * 0.22
      );
      branch(mid, subTip, 0.028);
    }
  }
  const merged = mergeGeometries(pieces);
  pieces.forEach(g => g.dispose());
  return merged;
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
  const main = new THREE.CylinderGeometry(0.055, 0.065, 1.54, reduced ? 4 : 6);
  if (reduced) return main;
  const spur = new THREE.CylinderGeometry(0.036, 0.044, 1.06, 5);
  spur.rotateZ(0.36);
  spur.rotateX(-0.22);
  const merged = mergeGeometries([main, spur]);
  main.dispose();
  spur.dispose();
  return merged;
}

function buildPlateCrystalGeometry(reduced: boolean): THREE.BufferGeometry {
  // Thin hexagonal basal platelet (PbI2 "Golden Rain")
  return new THREE.CylinderGeometry(0.76, 0.76, 0.055, reduced ? 6 : 12);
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
