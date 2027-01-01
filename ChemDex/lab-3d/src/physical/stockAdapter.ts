import { liveSolidPieces } from '../engine/solidPieces';
import { Euler, Quaternion, Vector3, type BufferGeometry } from 'three';
import type { VesselState, PreparedSolidProfile } from '../types/chemistry';
import { findChemical, getSolidMorphology } from '../data/chemicals';
import { vesselDefinition, VESSEL_IDS } from './catalog';
import { createStockSolidGeometry } from '../components/three/stockSolidGeometry';
import { createStockSolidLayout } from '../components/three/stockSolidLayout';
import { createShapedMetalGeometry } from '../science/solidMechanicalProfile';
import { buildSlicedSpecimenGeometry } from '../science/specimenSlicer';
import { solidSceneVolume, vesselInterior } from '../science/vesselDimensions';
import { isContactSuspensionRow } from './stockLiquidContact';
import { METERS_PER_SCENE_UNIT as U, scenePointToSI } from '../science/sceneUnits';
import { vesselBodyTransform, vesselLocalToWorld } from '../science/vesselScale';
import { vesselLiquidSurfaceY } from '../science/vesselGeometry';
import { solveStockLiquidSurface } from '../science/stockLiquidSurface';
import { liquidParticlePlane } from '../simulation/effects/liquidParticleFrame';
import { getVesselProfile } from '../pour/physics/profiles';
import { liquidInventoryMass } from '../handling/solidOccupancy';
import type { StockContainerInput, StockGroupInput } from './stockTypes';
import type { Quat } from './types';
import { attachedMetalForCarrier } from '../science/metalSurfaceAppearance';
import { supportsVesselVortex, vesselVortexSurface } from '../science/vesselLiquidMotion';

// Immutable prep profiles survive mass and motion ticks. CPU-only meshes are
// released with the profile instead of rebuilding bevels on every worker sync.
const preparedGeometry=new WeakMap<object,{geometry:BufferGeometry;points:number[]}>();
const geometries = new Map<string, BufferGeometry>();
const vertices = new Map<string, number[]>();
const definitions = new Map<string, ReturnType<typeof vesselDefinition>>();
export function stockCarrierCoatings(vessel: VesselState, formula: string) {
  return Object.fromEntries((vessel.stockMotion?.grains ?? []).filter(p => p.formula === formula && p.mass_g > 0)
    .map(pose => [pose.id, attachedMetalForCarrier(vessel, pose.id)]));
}
export function stockGeometry(formula: string) {
  let g = geometries.get(formula); if (!g) { g = createStockSolidGeometry(getSolidMorphology(formula), formula); geometries.set(formula, g); }
  return g;
}
export function stockGroup(formula: string, mass_g: number): StockGroupInput | null {
  if (!(mass_g > 1e-12)) return null;
  const known = findChemical(formula), chemical = known?.type === 'solid' ? known : findChemical(`${formula} (s)`);
  if (!chemical?.density || !(chemical.density > 0) || chemical.type !== 'solid' || ['H2O', 'Na', 'K'].includes(formula)) return null;
  const geometry = stockGeometry(formula);
  let points = vertices.get(formula);
  if (!points) { points = Array.from(geometry.getAttribute('position').array); vertices.set(formula, points); }
  return { formula, mass_g, density_kg_m3: chemical.density * 1000, powder: getSolidMorphology(formula) === 'POWDER',
    vertices: points, unitVolume: 1, seed: [], wire: geometry.userData.stockWire, convexParts: geometry.userData.stockConvexParts };
}
export function stockContainer(v: VesselState, restore: boolean, vortex?: import('../science/liquidVortex').VortexSurface, includeGroups = true): StockContainerInput | null {
  if (v.isShattered || v.id.startsWith('lesson_vessel_') || !VESSEL_IDS.includes(v.type)) return null;
  const key = `${v.type}:${v.capacity_ml}:${!!v.isSealed}`;
  let definition = definitions.get(key); if (!definition) {
    definition = vesselDefinition(v.type, v.capacity_ml);
    if (v.isSealed) { const mouth = definition.ports[0]; definition = { ...definition, colliders: [...definition.colliders,
      { kind: 'cylinder', halfHeight_m: 0.001, radius_m: mouth.radius_m + 0.002, center_m: mouth.position_m }] }; }
    definitions.set(key, definition);
  }
  const rotation = v.physicalMotion?.rotation ?? new Quaternion().setFromEuler(new Euler(0, v.rotationY ?? 0, v.rotationZ ?? 0, 'YXZ')).toArray() as Quat;
  const groups: StockGroupInput[] = [];
  const rows = includeGroups ? v.contents.filter(c => c.phase === 's' && c.mass_g > 1e-10 && c.location !== 'filter' && c.location !== 'foam'
    && !isContactSuspensionRow(v, c)) : [];
  for (const formula of new Set(rows.map(r => r.formula))) {
    const group = stockGroup(formula, rows.filter(r => r.formula === formula).reduce((m, r) => m + r.mass_g, 0)); if (!group) continue;
    group.carrierCoatings = stockCarrierCoatings(v, formula);
    const prepared = v.preparedSolidProfiles?.[formula];
    const customShape = v.customSolidShapes?.[formula];
    let geometry = stockGeometry(formula);
    const preparedMesh = (prepared?: PreparedSolidProfile) => {
      const profile = prepared ?? customShape;
      if (!profile) return;
      let built = preparedGeometry.get(profile);
      if (!built) {
        const mesh = prepared?.polygon && prepared.cutEdges && prepared.polygon.length >= 3
          ? buildSlicedSpecimenGeometry(prepared.polygon, prepared.cutEdges, prepared.thicknessRatio ?? .68, true)
          : profile.shape !== 'block' && (prepared || profile.shape !== 'straight')
            ? createShapedMetalGeometry(getSolidMorphology(formula), profile.shape, profile.bendAmount, prepared?.lengthScale ?? 1, prepared?.bendPoints)
            : null;
        if (mesh) {
          // Rapier constructs a convex hull from positions only. Triangle soup
          // repeats each vertex up to six times on every worker message.
          const xyz = mesh.getAttribute('position');
          const seen = new Set<string>(), points: number[] = [];
          for (let i = 0; i < xyz.count; i++) {
            const x = xyz.getX(i), y = xyz.getY(i), z = xyz.getZ(i);
            const key = [x,y,z].join(',');
            if (!seen.has(key)) { seen.add(key); points.push(x,y,z); }
          }
          built = { geometry: mesh, points };
          preparedGeometry.set(profile, built);
        }
      }
      return built;
    };
    const built = preparedMesh(prepared);
    if (built) {
      geometry = built.geometry;
      group.vertices = built.points;
      group.powder = false;
      group.wire = undefined;
      group.convexParts = undefined;
    }
    const specimens = v.solidPieces?.[formula] && liveSolidPieces(v, formula, group.mass_g);
    if (specimens?.length && specimens.every(p => p.profile)) {
      group.specimenVertices = Object.fromEntries(specimens.map(p => [p.id, preparedMesh(p.profile)?.points ?? group.vertices]));
    }
    const q = new Quaternion(), p = new Vector3(), scale = new Vector3();
    const isPreparedSingle = Boolean(
      prepared || (customShape && customShape.shape !== 'block' && customShape.shape !== 'straight'),
    );
    const layout = createStockSolidLayout(
      v.type,
      isPreparedSingle ? 'NAIL' : getSolidMorphology(formula),
      geometry,
      solidSceneVolume(v, group.mass_g / (group.density_kg_m3 / 1000)),
      undefined,
      vesselInterior(v.type).floorY,
      !v.isSealed,
    );
    const bodyQ = new Quaternion(...rotation);
    const seedPieces = isPreparedSingle ? layout.pieces.slice(0, 1) : layout.pieces;
    group.seed = seedPieces.map(piece => {
      piece.matrix.decompose(p, q, scale);
      const position_m = scenePointToSI(vesselLocalToWorld(v, p.toArray()));
      return { position_m, rotation: bodyQ.clone().multiply(q).toArray() as Quat };
    });
    if (group.specimenVertices && specimens && group.seed.length) {
      const first = group.seed[0];
      group.seed = specimens.map((piece, i) => ({
        ...first, specimenId: piece.id, mass_g: piece.mass_g,
        position_m: i === 0 ? first.position_m : [first.position_m[0] + .003 * Math.sin(i * 2.4), first.position_m[1], first.position_m[2] + .003 * Math.cos(i * 2.4)],
      }));
    }
    groups.push(group);
  }
  let fluid: StockContainerInput['fluid'];
  if (v.volume_ml > 0.05) {
    const n = new Vector3(0, 1, 0).applyQuaternion(new Quaternion(...rotation).invert());
    const density = liquidInventoryMass(v) / v.volume_ml;
    const surface = solveStockLiquidSurface(v, n.toArray(), density)
      ?? liquidParticlePlane(getVesselProfile(v.type, v.capacity_ml), v.volume_ml, n.toArray());
    const offset = surface && ('c' in surface ? surface.c : surface.offset);
    const level = scenePointToSI(vesselLocalToWorld(v, offset !== null && offset !== undefined ? n.clone().multiplyScalar(offset).toArray() : [0, vesselLiquidSurfaceY(v), 0]));
    fluid = { normal: [0, 1, 0], offset_m: level[1], density_kg_m3: density * 1000, viscosity_Pas: (v.viscosity_mPa_s ?? 1) / 1000 };
    vortex = v.liquidMotion ? vesselVortexSurface(v) : supportsVesselVortex(v) ? vortex : undefined;
    if (vortex) {
      const origin = scenePointToSI(vesselLocalToWorld(v, [0, 0, 0]));
      const scale = getVesselProfile(v.type, v.capacity_ml).sceneScale / 100;
      fluid.vortex = { axis_m: origin, coreRadius_m: vortex.coreRadius * scale, angularSpeed_rad_s: vortex.angularSpeed_rad_s,
        radius_m: vortex.radius * scale, centerHeight_m: origin[1] + vortex.offset * scale,
        amplitude_m: vortex.amplitude * scale, floorY_m: origin[1] + getVesselProfile(v.type, v.capacity_ml).baseY * scale };
    }
  }
  const transform = vesselBodyTransform(v);
  let heldNail: StockContainerInput['heldNail'];
  const nail = groups.find(group => group.formula === 'Fe (nail)');
  if (nail && v.nailTravel !== undefined && Number.isFinite(v.nailTravel) && !v.isSealed && v.type === 'beaker') {
    const geometry = stockGeometry(nail.formula);
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const scale = Math.cbrt(solidSceneVolume(v, nail.mass_g * 1000 / nail.density_kg_m3));
    const {floorY, topY} = vesselInterior(v.type);
    const start = Math.min(topY - 0.015, vesselLiquidSurfaceY(v) + 0.06);
    const tip = start + (floorY + 0.004 - start) * Math.min(1, Math.max(0, v.nailTravel));
    const center = tip - geometry.boundingBox!.min.y * scale;
    heldNail = { position_m: scenePointToSI(vesselLocalToWorld(v, [0, center, 0])), rotation };
    nail.seed = [heldNail];
  }
  return { heldNail, id: v.id, shapeKey: key, sealed: v.isSealed, colliders: definition.colliders, position_m: scenePointToSI(v.position), rotation, groups,
    cavity: { points: vesselInterior(v.type).points.map(([r, y]) => [r * transform.scale * U, (y * transform.scale + transform.offsetY) * U]) },
    saved: v.stockMotion?.grains, restore,
    fluid };
}
