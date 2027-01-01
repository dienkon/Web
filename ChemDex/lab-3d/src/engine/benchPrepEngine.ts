import type { BenchPrepState, BenchSpecimenPiece } from '../types/chemistry';
import { LAB_PHYSICS } from './interactionEngine';
import { Euler, type Vector3 } from 'three';
import { findChemical, getSolidMorphology } from '../data/chemicals';
import { createShapedMetalGeometry, getSolidMechanicalProfile, normalizeBendPoints, type SpecimenBendShape } from '../science/solidMechanicalProfile';
import {
  buildSlicedSpecimenGeometry, createInitialSpecimenPolygon,
  slicePolygonByLine,
  slicePolygonByRatio,
  type Vec2,
} from '../science/specimenSlicer';

import { geometryVolume } from '../science/stockSolidGeometry';
import { CENTIMETERS_PER_SCENE_UNIT } from '../science/sceneUnits';

export const PREP_PAD_HALF_X = 0.62;
export const PREP_PAD_HALF_Z = 0.40;
export const MAX_PREP_PIECES = 14;

export function metalTileRotation(shape:SpecimenBendShape):[number,number,number] {
  return shape==='coil'?[.18,.4,0]:[Math.PI/2,0,.12];
}

// Project the same arc-length samples as the extruded mesh onto the cutting tile.
const footprints=new Map<string,Vec2[]>();
export function metalFootprint(piece:BenchSpecimenPiece,meshPath?:Vector3[]) {
  const key=[piece.formula,piece.shape,piece.bendAmount,piece.lengthScale,piece.bendPoints].join('|');
  let points=footprints.get(key);
  if(!points) {
    const mesh=meshPath?null:createShapedMetalGeometry(getSolidMorphology(piece.formula),piece.shape,piece.bendAmount,piece.lengthScale,piece.bendPoints);
    const path:Vector3[]=meshPath??mesh!.userData.specimenPath;
    const rotation=new Euler(...metalTileRotation(piece.shape));
    points=path.map(p=>{
      const q=p.clone().applyEuler(rotation);
      return [q.x,q.z] as Vec2;
    });
    mesh?.dispose();
    if(footprints.size>=48) footprints.delete(footprints.keys().next().value!);
    footprints.set(key,points);
  }
  return points;
}
function metalCut(piece:BenchSpecimenPiece,start:Vec2,dx:number,dz:number,scale:number) {
  const angle=piece.rotationY??0, c=Math.cos(angle)/scale, s=Math.sin(angle)/scale;
  const x=start[0]-piece.localOffset[0], z=start[1]-piece.localOffset[1];
  const ax=x*c-z*s, az=x*s+z*c, bx=dx*c-dz*s, bz=dx*s+dz*c;
  const path=metalFootprint(piece);
  let first=Infinity,ratio=0;
  for(let i=1;i<path.length;i++){
    const [px,pz]=path[i-1], vx=path[i][0]-px,vz=path[i][1]-pz;
    const det=bx*vz-bz*vx;
    if(Math.abs(det)<1e-9) continue;
    const t=((px-ax)*vz-(pz-az)*vx)/det, u=((px-ax)*bz-(pz-az)*bx)/det;
    if(t>=0 && t<=1 && u>=0 && u<=1 && t<first) {
      first=t;
      ratio=(i-1+u)/(path.length-1);
    }
  }
  return Number.isFinite(first)?{ratio,point:[start[0]+first*dx,start[1]+first*dz] as Vec2}:null;
}
// Resample each side of a hand-bent wire independently. Copying all five
// control points to both children would repeat the entire bend twice.
function cutNodes(piece: BenchSpecimenPiece, start: number, end: number) {
  if (piece.shape !== 'free') return undefined;
  const path = metalFootprint(piece);
  const samples = Array.from({length:5}, (_,i) => {
    const u = (start + (end-start)*i/4)*(path.length-1);
    const j = Math.min(path.length-2,Math.floor(u));
    return path[j][1] + (path[j+1][1]-path[j][1])*(u-j);
  });
  const center = (Math.max(...samples)+Math.min(...samples))/2;
  const span = Math.max(...path.map(p=>p[0]))-Math.min(...path.map(p=>p[0]));
  const scale = Math.max(.001, span*(end-start)*.46/1.5, ...samples.map(y=>Math.abs(y-center)));
  return samples.map(y=>(y-center)/scale);
}

const MAX_UNDO_STEPS = 12;

export function clampPadOffset(x: number, z: number): [number, number] {
  return [
    Math.max(-PREP_PAD_HALF_X, Math.min(PREP_PAD_HALF_X, x)),
    Math.max(-PREP_PAD_HALF_Z, Math.min(PREP_PAD_HALF_Z, z)),
  ];
}

// Unit-volume wire meshes and original, unnormalised cutting coordinates for slabs.
const slabVolumes = new WeakMap<object, number>();
export function prepPieceDisplayScale(piece: BenchSpecimenPiece): number {
  const density = findChemical(piece.formula)?.density || 1;
  let volume = 1;
  if (piece.polygon && piece.cutEdges) {
    const cached = slabVolumes.get(piece.polygon);
    if (cached) volume = cached;
    else {
      const slab = buildSlicedSpecimenGeometry(piece.polygon, piece.cutEdges, piece.thicknessRatio ?? .68, false);
      volume = geometryVolume(slab) || 1;
      slab.dispose();
      slabVolumes.set(piece.polygon, volume);
    }
  }
  return Math.cbrt(piece.mass_g / (density * volume)) / CENTIMETERS_PER_SCENE_UNIT;
}

function usesPolygonSlicing(formula: string, shape: SpecimenBendShape): boolean {
  const profile = getSolidMechanicalProfile(formula);
  return (!profile.canBend && shape === 'block') || (!profile.canBend && profile.canCleave);
}

function pushUndoSnapshot(prep: BenchPrepState): BenchSpecimenPiece[][] {
  const prev = prep.undoStack ?? [];
  const snap = prep.pieces.map(p => ({
    ...p,
    localOffset: [...p.localOffset] as [number, number],
    polygon: p.polygon ? p.polygon.map(pt => [...pt] as [number, number]) : undefined,
    cutEdges: p.cutEdges ? [...p.cutEdges] : undefined,
  }));
  return [...prev.slice(-(MAX_UNDO_STEPS - 1)), snap];
}

export function createInitialBenchSpecimen(
  formula: string,
  mass_g?: number,
  localOffset: [number, number] = [0, 0],
): BenchSpecimenPiece {
  const profile = getSolidMechanicalProfile(formula);
  const resolvedMass = Number.isFinite(mass_g) && (mass_g as number) > 0
    ? Math.max(profile.minPieceMass_g, Math.round((mass_g as number) * 1000) / 1000)
    : profile.defaultPrepMass_g;

  const polyData = usesPolygonSlicing(formula, profile.defaultShape)
    ? createInitialSpecimenPolygon(formula, profile.canCleave ? 'crystal' : 'soft_metal')
    : null;

  return {
    id: `spec_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    formula,
    mass_g: resolvedMass,
    localOffset: clampPadOffset(localOffset[0], localOffset[1]),
    shape: profile.defaultShape,
    bendAmount: 0,
    cutCount: 0,
    freshCutAt_ms: null,
    cutAxis: 'x',
    ...(polyData ? {
      polygon: polyData.polygon,
      cutEdges: polyData.cutEdges,
      thicknessRatio: polyData.thicknessRatio,
    } : {}),
    lengthScale: 1.0,
    rotationY: 0,
  };
}

function shavingsKindFor(formula: string): 'metal_snip' | 'crystal_chips' | 'soft_slice' {
  const prof = getSolidMechanicalProfile(formula);
  if (prof.canCleave) return 'crystal_chips';
  if (prof.canBend) return 'metal_snip';
  return 'soft_slice';
}

/**
 * Exact mass-conserving mechanical cut / cleave of a specimen on the prep tile
 * (used by quick-slice buttons, double-click, and programmatic calls).
 */
export function cutSpecimenOnBench(
  prep: BenchPrepState,
  pieceId: string,
  ratio = 0.5,
  now_ms = Date.now(),
  angleRad?: number,
): { nextPrep: BenchPrepState; pieceA: BenchSpecimenPiece; pieceB: BenchSpecimenPiece; kind: 'cut' | 'cleave' } | null {
  if (prep.pieces.length >= MAX_PREP_PIECES) return null;
  const idx = prep.pieces.findIndex(p => p.id === pieceId);
  if (idx < 0) return null;
  const source = prep.pieces[idx];
  const profile = getSolidMechanicalProfile(source.formula);
  if (source.tripodId || (!profile.canCut && !profile.canCleave)) return null;

  const clampedRatio = Math.max(0.2, Math.min(0.8, ratio));
  const rawMassA = Math.round(source.mass_g * clampedRatio * 10000) / 10000;
  const rawMassB = Math.round((source.mass_g - rawMassA) * 10000) / 10000;
  if (rawMassA < profile.minPieceMass_g - 1e-9 || rawMassB < profile.minPieceMass_g - 1e-9) {
    return null;
  }

  const nextAxis: 'x' | 'z' = source.cutAxis === 'x' ? 'z' : 'x';
  const defaultAngle = source.cutAxis === 'x' ? Math.PI / 2 : 0;
  const cutAngle = angleRad ?? defaultAngle;
  const scale = prepPieceDisplayScale(source);

  let pieceA: BenchSpecimenPiece;
  let pieceB: BenchSpecimenPiece;

  if (source.polygon && source.cutEdges && source.polygon.length >= 3) {
    const sliced = slicePolygonByRatio(source.polygon, source.cutEdges, clampedRatio, cutAngle);
    if (sliced) {
      const mA = Math.max(profile.minPieceMass_g, Math.round(source.mass_g * sliced.areaFracA * 10000) / 10000);
      const mB = Math.round((source.mass_g - mA) * 10000) / 10000;
      if (mB < profile.minPieceMass_g - 1e-9) return null;

      const kerf = 0.055;
      const rot = source.rotationY ?? 0;
      const cosR = Math.cos(rot), sinR = Math.sin(rot);
      const toTile = (v: Vec2): Vec2 => [v[0] * cosR - v[1] * sinR, v[0] * sinR + v[1] * cosR];
      const shiftA = toTile([sliced.centroidShiftA[0] * scale, sliced.centroidShiftA[1] * scale]);
      const shiftB = toTile([sliced.centroidShiftB[0] * scale, sliced.centroidShiftB[1] * scale]);
      const normTile = toTile(sliced.cutNormal);

      pieceA = {
        ...source,
        mass_g: mA,
        localOffset: cutOffset(prep, source, source.localOffset[0] + shiftA[0] + normTile[0] * kerf, source.localOffset[1] + shiftA[1] + normTile[1] * kerf),
        polygon: sliced.polyA,
        cutEdges: sliced.cutEdgesA,
        cutCount: source.cutCount + 1,
        freshCutAt_ms: now_ms,
        cutAxis: nextAxis,
        popImpulse: [normTile[0] * 0.055, normTile[1] * 0.055],
        popAt_ms: now_ms,
      };
      pieceB = {
        ...source,
        id: `spec_${now_ms}_${Math.random().toString(36).slice(2, 7)}`,
        mass_g: mB,
        localOffset: cutOffset(prep, source, source.localOffset[0] + shiftB[0] - normTile[0] * kerf, source.localOffset[1] + shiftB[1] - normTile[1] * kerf),
        polygon: sliced.polyB,
        cutEdges: sliced.cutEdgesB,
        cutCount: source.cutCount + 1,
        freshCutAt_ms: now_ms,
        cutAxis: nextAxis,
        popImpulse: [-normTile[0] * 0.055, -normTile[1] * 0.055],
        popAt_ms: now_ms,
      };
    } else {
      return null;
    }
  } else {
    // Ductile metal bar/wire/ribbon: split proportionally in lengthScale + kerf separation
    const sep = Math.max(0.14, Math.min(0.24, 0.16 + Math.cbrt(source.mass_g) * 0.05));
    const nx = Math.cos(cutAngle - Math.PI / 2);
    const nz = Math.sin(cutAngle - Math.PI / 2);
    const curLen = source.lengthScale ?? 1.0;

    pieceA = {
      ...source,
      mass_g: rawMassA,
      lengthScale: curLen * rawMassA / source.mass_g,
      bendPoints: cutNodes(source, 0, rawMassA / source.mass_g),
      localOffset: cutOffset(prep, source, source.localOffset[0] - nx * sep * 0.55, source.localOffset[1] - nz * sep * 0.55),
      cutCount: source.cutCount + 1,
      freshCutAt_ms: now_ms,
      cutAxis: nextAxis,
      popImpulse: [-nx * 0.05, -nz * 0.05],
      popAt_ms: now_ms,
    };
    pieceB = {
      ...source,
      id: `spec_${now_ms}_${Math.random().toString(36).slice(2, 7)}`,
      mass_g: rawMassB,
      lengthScale: curLen * rawMassB / source.mass_g,
      bendPoints: cutNodes(source, rawMassA / source.mass_g, 1),
      localOffset: cutOffset(prep, source, source.localOffset[0] + nx * sep * 0.65, source.localOffset[1] + nz * sep * 0.65),
      cutCount: source.cutCount + 1,
      freshCutAt_ms: now_ms,
      cutAxis: nextAxis,
      popImpulse: [nx * 0.05, nz * 0.05],
      popAt_ms: now_ms,
    };
  }

  const pieces = prep.pieces.slice();
  pieces.splice(idx, 1, pieceA, pieceB);
  const kind: 'cut' | 'cleave' = profile.canCut ? 'cut' : 'cleave';
  return {
    nextPrep: {
      ...prep,
      pieces,
      selectedPieceId: pieceB.id,
      undoStack: pushUndoSnapshot(prep),
      lastCutAnim: {
        pieceId: source.id,
        at_ms: now_ms,
        position: [...source.localOffset],
        kind,
        cutAngleRad: cutAngle,
        shavingsColor: profile.freshCutColor,
        shavingsKind: shavingsKindFor(source.formula),
      },
    },
    pieceA,
    pieceB,
    kind,
  };
}

/**
 * Interactive Fruit-Jelly-Studio-style planar drag-line slice directly on the 3D porcelain tile!
 * Slices EVERY piece intersected by the user's drawn cut line `lineStart -> lineEnd` (in tile-local XZ),
 * preserving exact total mass, freshly exposed cross-section edges, and cut-normal separation pop.
 */
export function sliceBenchAlongLine(
  prep: BenchPrepState,
  lineStart: Vec2,
  lineEnd: Vec2,
  now_ms = Date.now(),
): { nextPrep: BenchPrepState; cutCount: number; kind: 'cut' | 'cleave' } | null {
  const segDx = lineEnd[0] - lineStart[0];
  const segDz = lineEnd[1] - lineStart[1];
  const segLen = Math.hypot(segDx, segDz);
  if (segLen < 0.06) return null;

  const cutAngleRad = Math.atan2(segDz, segDx);
  const nextPieces: BenchSpecimenPiece[] = [];
  let cutsMade = 0;
  let lastKind: 'cut' | 'cleave' = 'cut';
  let lastPieceId = prep.selectedPieceId ?? '';
  let lastHitPos: [number, number] = [(lineStart[0] + lineEnd[0]) * 0.5, (lineStart[1] + lineEnd[1]) * 0.5];
  let lastShavingsColor = '#f1f5f9';
  let lastShavingsKind: 'metal_snip' | 'crystal_chips' | 'soft_slice' = 'soft_slice';

  for (const source of prep.pieces) {
    if (source.tripodId || prep.pieces.length + cutsMade >= MAX_PREP_PIECES) {
      nextPieces.push(source);
      continue;
    }
    const profile = getSolidMechanicalProfile(source.formula);
    if (!profile.canCut && !profile.canCleave) {
      nextPieces.push(source);
      continue;
    }

    const scale = prepPieceDisplayScale(source);
    // Quick segment-to-piece bounding check so far-away pieces aren't sliced by infinite line extension
    const tClosest = Math.max(0, Math.min(1,
      ((source.localOffset[0] - lineStart[0]) * segDx + (source.localOffset[1] - lineStart[1]) * segDz) / (segLen * segLen),
    ));
    const nearX = lineStart[0] + segDx * tClosest;
    const nearZ = lineStart[1] + segDz * tClosest;
    const distToSeg = Math.hypot(nearX - source.localOffset[0], nearZ - source.localOffset[1]);

    if (source.polygon && source.cutEdges && source.polygon.length >= 3) {
      if (distToSeg > scale * 0.72) {
        nextPieces.push(source);
        continue;
      }
      const rot = source.rotationY ?? 0;
      const cosR = Math.cos(-rot), sinR = Math.sin(-rot);
      const toLocal = (pt: Vec2): Vec2 => {
        const rx = (pt[0] - source.localOffset[0]) / scale;
        const rz = (pt[1] - source.localOffset[1]) / scale;
        return [rx * cosR - rz * sinR, rx * sinR + rz * cosR];
      };
      const sliced = slicePolygonByLine(source.polygon, source.cutEdges, toLocal(lineStart), toLocal(lineEnd), 0.12);
      if (!sliced) {
        nextPieces.push(source);
        continue;
      }
      const massA = Math.round(source.mass_g * sliced.areaFracA * 10000) / 10000;
      const massB = Math.round((source.mass_g - massA) * 10000) / 10000;
      if (massA < profile.minPieceMass_g - 1e-9 || massB < profile.minPieceMass_g - 1e-9) {
        nextPieces.push(source);
        continue;
      }

      const cosF = Math.cos(rot), sinF = Math.sin(rot);
      const toTile = (v: Vec2): Vec2 => [v[0] * cosF - v[1] * sinF, v[0] * sinF + v[1] * cosF];
      const shiftA = toTile([sliced.centroidShiftA[0] * scale, sliced.centroidShiftA[1] * scale]);
      const shiftB = toTile([sliced.centroidShiftB[0] * scale, sliced.centroidShiftB[1] * scale]);
      const normTile = toTile(sliced.cutNormal);
      const kerf = 0.052;
      const nextAxis: 'x' | 'z' = source.cutAxis === 'x' ? 'z' : 'x';

      const pieceA: BenchSpecimenPiece = {
        ...source,
        mass_g: massA,
        localOffset: cutOffset(prep, source, source.localOffset[0] + shiftA[0] + normTile[0] * kerf, source.localOffset[1] + shiftA[1] + normTile[1] * kerf),
        polygon: sliced.polyA,
        cutEdges: sliced.cutEdgesA,
        cutCount: source.cutCount + 1,
        freshCutAt_ms: now_ms,
        cutAxis: nextAxis,
        popImpulse: [normTile[0] * 0.06, normTile[1] * 0.06],
        popAt_ms: now_ms,
      };
      const pieceB: BenchSpecimenPiece = {
        ...source,
        id: `spec_${now_ms}_${cutsMade}_${Math.random().toString(36).slice(2, 6)}`,
        mass_g: massB,
        localOffset: cutOffset(prep, source, source.localOffset[0] + shiftB[0] - normTile[0] * kerf, source.localOffset[1] + shiftB[1] - normTile[1] * kerf),
        polygon: sliced.polyB,
        cutEdges: sliced.cutEdgesB,
        cutCount: source.cutCount + 1,
        freshCutAt_ms: now_ms,
        cutAxis: nextAxis,
        popImpulse: [-normTile[0] * 0.06, -normTile[1] * 0.06],
        popAt_ms: now_ms,
      };
      nextPieces.push(pieceA, pieceB);
      cutsMade++;
      lastKind = profile.canCut ? 'cut' : 'cleave';
      lastPieceId = pieceB.id;
      lastHitPos = [source.localOffset[0], source.localOffset[1]];
      lastShavingsColor = profile.freshCutColor;
      lastShavingsKind = shavingsKindFor(source.formula);
    } else {
      const hit=metalCut(source,lineStart,segDx,segDz,scale);
      if(!hit) {
        nextPieces.push(source);
        continue;
      }
      const ratio=hit.ratio;
      const massA = Math.round(source.mass_g * ratio * 10000) / 10000;
      const massB = Math.round((source.mass_g - massA) * 10000) / 10000;
      if (massA < profile.minPieceMass_g - 1e-9 || massB < profile.minPieceMass_g - 1e-9) {
        nextPieces.push(source);
        continue;
      }
      const nx = -segDz / segLen;
      const nz = segDx / segLen;
      const sep = Math.max(0.11, Math.min(0.20, scale * 0.52));
      const curLen = source.lengthScale ?? 1.0;

      const pieceA: BenchSpecimenPiece = {
        ...source,
        mass_g: massA,
        lengthScale: curLen * massA / source.mass_g,
        bendPoints: cutNodes(source, 0, ratio),
        localOffset: cutOffset(prep, source, source.localOffset[0] + nx * sep * 0.55, source.localOffset[1] + nz * sep * 0.55),
        cutCount: source.cutCount + 1,
        freshCutAt_ms: now_ms,
        popImpulse: [nx * 0.055, nz * 0.055],
        popAt_ms: now_ms,
      };
      const pieceB: BenchSpecimenPiece = {
        ...source,
        id: `spec_${now_ms}_${cutsMade}_${Math.random().toString(36).slice(2, 6)}`,
        mass_g: massB,
        lengthScale: curLen * massB / source.mass_g,
        bendPoints: cutNodes(source, ratio, 1),
        localOffset: cutOffset(prep, source, source.localOffset[0] - nx * sep * 0.55, source.localOffset[1] - nz * sep * 0.55),
        cutCount: source.cutCount + 1,
        freshCutAt_ms: now_ms,
        popImpulse: [-nx * 0.055, -nz * 0.055],
        popAt_ms: now_ms,
      };
      nextPieces.push(pieceA, pieceB);
      cutsMade++;
      lastKind = 'cut';
      lastPieceId = pieceB.id;
      lastHitPos = hit.point;
      lastShavingsColor = profile.freshCutColor;
      lastShavingsKind = shavingsKindFor(source.formula);
    }
  }

  if (cutsMade === 0) return null;
  return {
    nextPrep: {
      ...prep,
      pieces: nextPieces,
      selectedPieceId: lastPieceId,
      undoStack: pushUndoSnapshot(prep),
      lastCutAnim: {
        pieceId: lastPieceId,
        at_ms: now_ms,
        position: lastHitPos,
        kind: lastKind,
        cutAngleRad,
        lineStart: [...lineStart],
        lineEnd: [...lineEnd],
        shavingsColor: lastShavingsColor,
        shavingsKind: lastShavingsKind,
      },
    },
    cutCount: cutsMade,
    kind: lastKind,
  };
}

/**
 * Bend / reshape a ductile metal specimen on the prep bench without altering its mass.
 */
export function shapeSpecimenOnBench(
  prep: BenchPrepState,
  pieceId: string,
  shape: SpecimenBendShape,
  bendAmount: number,
  now_ms = Date.now(),
  recordUndo = true,
  bendPoints?: readonly number[],
): BenchPrepState | null {
  const idx = prep.pieces.findIndex(p => p.id === pieceId);
  if (idx < 0) return null;
  const source = prep.pieces[idx];
  const profile = getSolidMechanicalProfile(source.formula);
  if (source.tripodId || !profile.canBend || !profile.availableShapes.includes(shape)) return null;

  const clampedBend = Math.max(0, Math.min(1, Number.isFinite(bendAmount) ? bendAmount : 0.75));
  const updated: BenchSpecimenPiece = {
    ...source,
    shape,
    bendPoints: shape === 'free' ? normalizeBendPoints(bendPoints ?? source.bendPoints) : undefined,
    bendAmount: shape === 'straight' ? 0 : Math.max(0.15, clampedBend),
  };
  const pieces = prep.pieces.slice();
  pieces[idx] = updated;
  return {
    ...prep,
    pieces,
    selectedPieceId: updated.id,
    ...(recordUndo ? { undoStack: pushUndoSnapshot(prep) } : {}),
    lastCutAnim: {
      pieceId: updated.id,
      at_ms: now_ms,
      position: [...updated.localOffset],
      kind: 'bend',
    },
  };
}

export function onPrepTile([x,z]: [number, number]) {
  return Math.abs(x) <= .83 && Math.abs(z) <= .57;
}

// Pick the least crowded point on the tray. Wires lie primarily along X,
// so leave more room in that direction. Explicit drops retain their coordinates.
export function freeTrayOffset(pieces: BenchSpecimenPiece[], ignoreId?: string): [number, number] {
  const occupied = pieces.filter(p => p.id !== ignoreId && !p.tripodId && onPrepTile(p.localOffset));
  let best: [number, number] = [0, 0];
  let clearance = 0;
  for (const x of [0, -0.31, 0.31, -PREP_PAD_HALF_X, PREP_PAD_HALF_X]) {
    for (const z of [0, -0.2, 0.2, -PREP_PAD_HALF_Z, PREP_PAD_HALF_Z]) {
      const distance = Math.min(...occupied.map(p => {
        const [px, pz] = p.localOffset;
        return Math.hypot((x-px) / (p.shape === 'block' ? 1 : 2), z-pz);
      }));
      if (distance > clearance) {
        best = [x, z];
        clearance = distance;
      }
    }
  }
  return best;
}

export function benchOffset(prep: Pick<BenchPrepState, 'position'>, x: number, z: number): [number,number] {
  const bounds = LAB_PHYSICS.TABLE_BOUNDS;
  const [px,,pz] = prep.position;
  return [Math.max(bounds.minX - px, Math.min(bounds.maxX - px, x)),
    Math.max(bounds.minZ - pz, Math.min(bounds.maxZ - pz, z))];
}

function cutOffset(prep: BenchPrepState, source: BenchSpecimenPiece, x: number, z: number) {
  return onPrepTile(source.localOffset) ? clampPadOffset(x,z) : benchOffset(prep,x,z);
}

export const TRIPOD_TOP = 1.49;

export function moveSpecimenOnBench(
  prep: BenchPrepState,
  pieceId: string,
  x: number,
  z: number,
  tripodId?: string,
): BenchPrepState {
  const idx = prep.pieces.findIndex(p => p.id === pieceId);
  if (idx < 0) return prep;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return prep;
  const clamped = benchOffset(prep,x,z);
  const pieces = prep.pieces.slice();
  pieces[idx] = { ...pieces[idx], localOffset: clamped, tripodId, popAt_ms: undefined };
  return { ...prep, pieces, selectedPieceId: pieceId };
}

/** Step back one cut/shape action on the prep tile (like Fruit Jelly Studio's Hoàn tác). */
export function undoBenchPrepAction(prep: BenchPrepState): BenchPrepState | null {
  const stack = prep.undoStack;
  if (!stack || stack.length === 0) return null;
  const previousPieces = stack[stack.length - 1];
  return {
    ...prep,
    pieces: previousPieces,
    selectedPieceId: previousPieces[0]?.id ?? null,
    undoStack: stack.slice(0, -1),
    lastCutAnim: null,
  };
}
