import * as THREE from 'three';
import type { ReactionProgram } from '../shared/programSchema';
import type { VesselState } from '../types/chemistry';
import { findChemical, getSolidMorphology } from '../data/chemicals';
import { createStockSolidGeometry } from './stockSolidGeometry';
import { createStockSolidLayout } from './stockSolidLayout';
import { createPowderPileGeometry } from './powderPileGeometry';
import { sameMolecularFormula } from './speciesIdentity';
import { stockLocalMatrix } from '../physical/stockCoordinates';
import { contourRadius, solidSceneVolume, vesselInterior } from './vesselDimensions';
import { vesselLiquidSurfaceY } from './vesselGeometry';
import { pourContactRemaining } from './pourContactActivity';
import { sampleGeometrySurface, type StockSurfaceSample } from './stockSurfaceSamples';
import { pointPlaneDepth, projectToLiquidPlane, type LiquidPlane } from '../simulation/effects/liquidParticleFrame';

export interface ReactionGasSource {
  /** Vessel-local scene coordinates. */
  point: readonly [number, number, number];
  /** Effective reacting patch radius, in vessel-local scene units. */
  radius: number;
  /** Relative wetted-area weight; never an additional gas production rate. */
  weight: number;
  normal?: readonly [number, number, number];
}
type SurfaceSample = StockSurfaceSample;
const meshes = new Map<string, { geometry: THREE.BufferGeometry; samples: SurfaceSample[] }>();
const powderSurfaces = new Map<string, SurfaceSample[]>();
const surfaceSamples = (geometry: THREE.BufferGeometry) => sampleGeometrySurface(geometry, 32);
// Scratch coordinates never escape the synchronous sampling pass.
const point = new THREE.Vector3(), normal = new THREE.Vector3(), outside = new THREE.Vector3();
const normalMatrix = new THREE.Matrix3(), scaleVector = new THREE.Vector3();

function stockMesh(formula: string, morphology: ReturnType<typeof getSolidMorphology>) {
  const key = `${morphology}:${formula}`;
  let mesh = meshes.get(key);
  if (!mesh) {
    const geometry = createStockSolidGeometry(morphology, formula);
    mesh = { geometry, samples: surfaceSamples(geometry) };
    if (meshes.size >= 64) { const oldest = meshes.keys().next().value!; meshes.get(oldest)!.geometry.dispose(); meshes.delete(oldest); }
    meshes.set(key, mesh);
  }
  return mesh;
}

/** Gas evolution is sourced from the wetted reactant/catalyst, or the recent
 * liquid contact plume. Undefined requests distributed aqueous nucleation;
 * [] means a known heterogeneous route has no remaining wetted source.
 * This is illustrative nucleation geography, not a calibrated nucleation law.
 * The chemistry ledger remains the sole authority for gas production. */
export function reactionGasSources(vessel: VesselState, program?: ReactionProgram,
  frame: { surfaceY?: number; surfacePlane?: LiquidPlane; bodyMatrixWorld?: THREE.Matrix4 } = {}): ReactionGasSource[] | undefined {
  if (vessel.isShattered || !(vessel.volume_ml > 0.05)) return [];
  const surfaceY = frame.surfaceY ?? vesselLiquidSurfaceY(vessel), interior = vesselInterior(vessel.type);
  const surfaceFormulas = program?.chemistry.species.filter(item => (item.role === 'reactant' || item.role === 'catalyst')
    && item.phase === 's').map(item => item.formula) ?? [];
  if (!surfaceFormulas.length) {
    const contact = vessel.recentPourContact;
    if (contact && pourContactRemaining(contact) > 0 && contact.point.every(Number.isFinite)) {
      const point = new THREE.Vector3(...contact.point);
      if (pointPlaneDepth(point, surfaceY, frame.surfacePlane) < 0.02) projectToLiquidPlane(point, surfaceY, frame.surfacePlane, 0.02);
      return [{ point: point.toArray() as [number, number, number], radius: interior.maximumRadius * 0.1, weight: 1 }];
    }
    return undefined;
  }
  const sources: ReactionGasSource[] = [];
  const append = (samples: SurfaceSample[], matrix: THREE.Matrix4) => {
    normalMatrix.getNormalMatrix(matrix);
    const scale = scaleVector.setFromMatrixScale(matrix).x;
    for (const sample of samples) {
      point.copy(sample.point).applyMatrix4(matrix);
      if (!Number.isFinite(point.lengthSq()) || point.y <= interior.floorY + 1e-5
        || point.y >= interior.topY || Math.hypot(point.x, point.z) >= contourRadius(interior.points, point.y) - 1e-5
        || pointPlaneDepth(point, surfaceY, frame.surfacePlane) <= 0.002) continue;
      // A face pressed into the supporting glass is not a wetted interface.
      normal.copy(sample.normal).applyMatrix3(normalMatrix).normalize();
      outside.copy(point).addScaledVector(normal, 0.002);
      if (outside.y <= interior.floorY || Math.hypot(outside.x, outside.z) >= contourRadius(interior.points, outside.y)) continue;
      sources.push({ point: point.toArray() as [number, number, number], radius: 0,
        weight: sample.area * scale * scale, normal: normal.toArray() as [number, number, number] });
    }
  };
  for (const formula of new Set(surfaceFormulas)) {
    let rows = vessel.contents.filter(row => sameMolecularFormula(row.formula, formula) && ['s', 'solid'].includes(row.phase ?? row.state ?? '')
      && row.mass_g > 0 && row.location !== 'filter' && row.location !== 'foam');
    // A positive receipt refers to the just-finished chemistry interval. Even
    // the first interval may consume the entire tiny solid dose; its observed
    // pre-step surface remains the source for that one pulse, never inventory.
    const receipt = vessel.gasFlux && Object.values(vessel.gasFlux.generated_mol_s).some(rate => rate > 0)
      ? vessel.gasFlux.sourceSolids : undefined;
    const sourceVessel = !rows.length && receipt ? { ...vessel, contents: receipt.contents, stockMotion: receipt.stockMotion } : vessel;
    if (!rows.length && receipt) rows = receipt.contents.filter(row => sameMolecularFormula(row.formula, formula));
    const mass = rows.reduce((sum, row) => sum + row.mass_g, 0);
    if (!(mass > 0)) continue;
    // Chemical identity drops the stock label. Geometry must retain it:
    // an iron nail and a pile of iron filings share the same equation.
    const stockFormula = rows[0].formula;
    const stock = findChemical(stockFormula), chemical = stock?.type === 'solid' ? stock : findChemical(`${formula} (s)`);
    const declared = program?.chemistry.species.find(item => sameMolecularFormula(item.formula, formula));
    const density = chemical?.type === 'solid' ? chemical.density : declared?.density_g_ml;
    if (!(density! > 0)) continue;
    const morphology = vessel.isPulverized ? 'POWDER' : getSolidMorphology(stockFormula);
    const poses = sourceVessel.stockMotion?.grains.filter(p => p.mass_g > 0 && sameMolecularFormula(p.formula, formula)) ?? [];
    const represented = poses.reduce((sum, p) => sum + p.mass_g, 0);
    if (represented > 0) {
      for (const pose of poses) {
        const shape = pose.powder || vessel.isPulverized ? 'POWDER' : getSolidMorphology(pose.formula);
        const mesh = stockMesh(pose.formula, shape === 'POWDER' ? 'PELLET' : shape);
        const ratio = Math.min(1, mass / represented);
        const matrix = stockLocalMatrix(vessel, { ...pose, scale_m: pose.scale_m * Math.cbrt(ratio) }, frame.bodyMatrixWorld);
        // Powder is a coarse contact carrier; this emission envelope follows
        // its measured location, without claiming resolved microscopic sites.
        if (shape === 'POWDER') {
          const position = new THREE.Vector3().setFromMatrixPosition(matrix);
          const factor = Math.cbrt(solidSceneVolume(vessel, pose.mass_g * ratio / density!));
          matrix.makeScale(factor, factor, factor).setPosition(position);
        }
        append(mesh.samples, matrix);
      }
    }
    // An added dose awaiting worker poses has a separate spawn envelope, just
    // as in the chemical contact query; it cannot enlarge older dry surfaces.
    const unposedMass = Math.max(0, mass - represented);
    if (!(unposedMass > 1e-12)) continue;
    if (morphology === 'POWDER') {
      const volume = solidSceneVolume(vessel, unposedMass / density!) / 0.55, key = `${vessel.type}:${volume}`;
      let samples = powderSurfaces.get(key);
      if (!samples) {
        const geometry = createPowderPileGeometry(vessel.type, volume, interior.maximumRadius * 0.85);
        samples = surfaceSamples(geometry).filter(sample => sample.normal.y > 0); geometry.dispose();
        if (powderSurfaces.size >= 64) powderSurfaces.delete(powderSurfaces.keys().next().value!);
        powderSurfaces.set(key, samples);
      }
      append(samples, new THREE.Matrix4());
    } else {
      const mesh = stockMesh(stockFormula, morphology);
      const initial = represented > 0 ? unposedMass : rows.reduce((sum, row) => sum + Math.max(row.mass_g, row.initialMass_g
        ?? (row.initialMoles !== undefined && chemical ? row.initialMoles * chemical.molarMass : row.mass_g)), 0);
      const layout = createStockSolidLayout(vessel.type, morphology, mesh.geometry, solidSceneVolume(vessel, unposedMass / density!),
        solidSceneVolume(vessel, initial / density!), interior.floorY, !vessel.isSealed);
      for (const piece of layout.pieces) append(mesh.samples, piece.matrix);
    }
  }
  if (sources.length <= 128) return sources;
  // Keep a whole-vessel budget as well as the per-mesh quadrature. Cumulative
  // area strata preserve total source weight without bias toward tiny pieces.
  const total = sources.reduce((sum, source) => sum + source.weight, 0), selected: ReactionGasSource[] = [];
  let index = 0, area = sources[0].weight;
  for (let i = 0; i < 128; i++) {
    const target = total * (i + 0.5) / 128;
    while (area < target && index < sources.length - 1) area += sources[++index].weight;
    selected.push({ ...sources[index], weight: total / 128 });
  }
  return selected;
}
