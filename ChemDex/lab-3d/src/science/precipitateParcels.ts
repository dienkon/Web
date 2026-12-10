import type { PhysicalPrecipitateParticle } from '../simulation/core/SimulationTypes';

/** Fixed numerical transport resolution. GPU quality must never change it. */
export const PRECIPITATE_TRANSPORT_CAPACITY = 128;

/** Number moment up to the constant material-density sphere factor. For a
 * compact species M/r³ is conserved when grains dissolve by uniform shrinkage. */
export function parcelNumberWeight(particle: PhysicalPrecipitateParticle, fallbackRadius_m: number) {
  return particle.mass_ug / 1e6 / (particle.physicalRadius_m ?? fallbackRadius_m) ** 3;
}

/** Bounded spatial sampling, not physical coagulation. Merge nearby parcels
 * preserving mass, momentum and the compact-grain number moment. The resulting
 * mean radius does not resolve a full size distribution within that parcel. */
export function compactPrecipitateParcels(particles: PhysicalPrecipitateParticle[], capacity: number,
  constrain: (particle: PhysicalPrecipitateParticle) => void) {
  const n0 = particles.length;
  if (n0 <= capacity) return;
  const invLogStep = 1 / 1e-6;
  const cohortMap = new Map<PhysicalPrecipitateParticle, number>();
  for (let i = 0; i < n0; i++) {
    const p = particles[i];
    cohortMap.set(p, Math.round(Math.log(p.physicalRadius_m!) * invLogStep));
  }
  particles.sort((a, b) =>
    (cohortMap.get(a)! - cohortMap.get(b)!) || a.x - b.x || a.y - b.y || a.z - b.z || a.id - b.id);
  const cohorts = new Float64Array(n0);
  for (let i = 0; i < n0; i++) cohorts[i] = cohortMap.get(particles[i])!;
  let len = n0;
  while (len > capacity) {
    let nearest = 0, distance = Infinity, sizeDifference = Infinity;
    // Adjacent sorted candidates bound the work; this is not a claim of an
    // exact nearest-neighbor search or a physical collision criterion.
    for (let i = 0; i < len - 1; i++) {
      const a = particles[i], b = particles[i + 1];
      const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
      const d = dx * dx + dy * dy + dz * dz;
      // Prefer equal grain-size cohorts. Spatial proximity alone would mix
      // old dissolved grains with fresh large grains and bias settling flux.
      const size = Math.abs(cohorts[i] - cohorts[i + 1]);
      if (size < sizeDifference || (size === sizeDifference && d < distance)) {
        sizeDifference = size; distance = d; nearest = i;
      }
    }
    const a = particles[nearest], b = particles[nearest + 1];
    const total = a.mass_ug + b.mass_ug, fraction = b.mass_ug / total;
    const radiusA = a.physicalRadius_m!, radiusB = b.physicalRadius_m!;
    const radius = Math.cbrt(total / (a.mass_ug / (radiusA * radiusA * radiusA) + b.mass_ug / (radiusB * radiusB * radiusB)));
    a.x += (b.x - a.x) * fraction;
    a.y += (b.y - a.y) * fraction;
    a.z += (b.z - a.z) * fraction;
    a.vx += (b.vx - a.vx) * fraction;
    a.vy += (b.vy - a.vy) * fraction;
    a.vz += (b.vz - a.vz) * fraction;
    a.age += (b.age - a.age) * fraction;
    a.density += (b.density - a.density) * fraction;
    a.radius *= radius / radiusA;
    if (a.primaryDisplayRadius_scene !== undefined && b.primaryDisplayRadius_scene !== undefined)
      a.primaryDisplayRadius_scene += (b.primaryDisplayRadius_scene - a.primaryDisplayRadius_scene) * fraction;
    a.physicalRadius_m = radius;
    a.mass_ug = total;
    cohorts[nearest] = Math.round(Math.log(radius) * invLogStep);
    // A centroid can leave a nonconvex wet domain (neck/tilted vortex). Only
    // position is projected back; mass, size moment and momentum remain intact.
    constrain(a);
    particles.splice(nearest + 1, 1);
    cohorts.copyWithin(nearest + 1, nearest + 2, len);
    len--;
  }
}

/** Evenly spaced display selection without modifying the transport population. */
export function precipitateDisplayIndex(index: number, displayCount: number, transportCount: number) {
  return Math.min(transportCount - 1, Math.floor((index + 0.5) * transportCount / displayCount));
}
