import type { VesselState } from '../types/chemistry';
import { projectAqueousSolution } from '../engine/aqueousProjection';
import { identifySpecies, sameMolecularFormula } from './speciesIdentity';
import { vesselLiquidSurfaceY } from './vesselGeometry';
import { contourRadius, liquidGeometry, vesselInnerRadius, vesselInterior } from './vesselDimensions';
import { vesselBodyTransform, vesselLocalToWorld, vesselWorldToLocal } from './vesselScale';
import { vesselVortexSurface } from './vesselLiquidMotion';
import { getVesselProfile } from '../pour/physics/profiles';
import { solveLevel } from '../pour/physics/retained';
import { liquidSurfaceVolume } from '../engine/waterPhase';
import { solveStockLiquidSurface } from './stockLiquidSurface';
import { liquidInventoryMass } from '../handling/solidOccupancy';

export function probePoint(vessel: VesselState | null | undefined, radius_scene: number): [number, number, number] | null {
  if (!vessel || vessel.isShattered || vessel.isSealed || !(vessel.capacity_ml > 0) || !(vessel.volume_ml > 0.05)
    || !Number.isFinite(vessel.volume_ml) || !Number.isFinite(vessel.capacity_ml) || !(radius_scene > 0)
    || !vessel.contents.some(c => c.mass_g > 0 && (['l', 'liquid', 'aq'].includes(c.phase ?? c.state ?? identifySpecies(c.formula).phase ?? '')
      || sameMolecularFormula(c.formula, 'H2O') && !c.phase && !c.state))) return null;
  const { scale } = vesselBodyTransform(vessel), radius = radius_scene / scale;
  const floor = liquidGeometry(vessel.type).floorY;
  const vortex = vesselVortexSurface(vessel);
  const surface = vortex?.offset ?? vesselLiquidSurfaceY(vessel);
  const origin = vesselWorldToLocal(vessel, vessel.position);
  const above = vesselWorldToLocal(vessel, [vessel.position[0], vessel.position[1] + 1, vessel.position[2]]);
  const up = above.map((value, i) => value - origin[i]);
  const length = Math.hypot(...up);
  const normal = up.map(value => value / length) as [number, number, number];
  if (!normal.every(Number.isFinite) || normal[1] <= 1e-8) return null;
  if (normal[1] < 1 - 1e-8) {
    const interior = vesselInterior(vessel.type), horizontal = Math.hypot(normal[0], normal[2]);
    const start = radius / normal[1], end = (interior.topY - floor - radius) / normal[1];
    const clearance = (distance: number) => {
      const y = interior.topY - normal[1] * distance;
      let available = Math.min(contourRadius(interior.points, y - radius), contourRadius(interior.points, y + radius));
      for (const [r, knot] of interior.points) if (knot > y - radius && knot < y + radius) available = Math.min(available, r);
      return available - horizontal * distance - radius;
    };
    if (end <= start || clearance(start) < 0) return null;
    const cuts = interior.points.flatMap(([, y]) => [(interior.topY - y - radius) / normal[1],
      (interior.topY - y + radius) / normal[1]]).filter(d => d > start && d < end);
    let reachable = end, previous = start;
    // Between contour knots every clearance constraint is linear along this
    // vertical insertion path. Endpoints bound the whole shaft envelope.
    for (const distance of [...cuts, end].sort((a, b) => a - b)) {
      if (clearance(distance) < 0) {
        let low = previous, high = distance;
        for (let i = 0; i < 40; i++) {
          const mid = (low + high) / 2;
          if (clearance(mid) >= 0) low = mid; else high = mid;
        }
        reachable = low;
        break;
      }
      previous = distance;
    }
    const density = liquidInventoryMass(vessel) / vessel.volume_ml;
    const level = solveStockLiquidSurface(vessel, normal, density)?.c
      ?? solveLevel(getVesselProfile(vessel.type, vessel.capacity_ml), Math.acos(normal[1]), liquidSurfaceVolume(vessel)).c;
    const submerged = Math.max(start, normal[1] * interior.topY - level + radius);
    if (submerged >= reachable - 1e-8) return null;
    const distance = (submerged + reachable) / 2;
    return vesselLocalToWorld(vessel, [-normal[0] * distance, interior.topY - normal[1] * distance, -normal[2] * distance]);
  }
  if (![floor, surface, radius].every(Number.isFinite) || surface - floor < 2 * radius) return null;
  const y = (surface + floor) / 2;
  if ([-radius, 0, radius].some(dy => vesselInnerRadius(vessel.type, y + dy - floor) < radius)) return null;
  return vesselLocalToWorld(vessel, [0, y, 0]);
}

export function sampleMeasurement(vessel: VesselState | null | undefined, scenarioPh?: number) {
  const temperature_c = vessel && !vessel.isShattered && vessel.capacity_ml > 0 && Number.isFinite(vessel.temperature_c)
    && vessel.temperature_c > -273.15 ? vessel.temperature_c : null;
  const thermometerPoint = probePoint(vessel, 0.09), phPoint = probePoint(vessel, 0.065);
  let ph: number | null = null, referenceTemperature_c: number | null = null;
  let basis: 'scenario' | 'ideal_aqueous_25c' | 'ideal_aqueous_temperature' | null = null;
  let reason = !vessel ? 'Chọn bình cần đo' : vessel.isShattered ? 'Bình đã vỡ' : vessel.isSealed ? 'Mở nút bình trước khi đo'
    : !phPoint ? 'Chưa có đủ dung dịch để ngập đầu đo' : 'Chưa có mô hình pH cho thành phần hoặc nhiệt độ này';
  if (vessel && phPoint) {
    if (scenarioPh !== undefined && Number.isFinite(scenarioPh)) { ph = scenarioPh; basis = 'scenario'; }
    else {
      // Recompute from the current inventory without waiting for a simulation
      // tick or trusting a stale/default pH left by another specimen.
      const current = { ...vessel, ...projectAqueousSolution(vessel) };
      if (current.phModel && Number.isFinite(current.ph)) {
        ph = current.ph; basis = current.phModel;
        referenceTemperature_c = current.phReferenceTemperature_c ?? current.temperature_c;
      }
    }
    if (ph !== null) reason = '';
  }
  return { temperature_c, thermometerPoint, phPoint, ph, basis, referenceTemperature_c, reason };
}
