function dragMultiplier(re: number): number {
  return re < 1000 ? 1 + 0.15 * re ** 0.687 : 0.44 * re / 24;
}

/** Isolated rigid-sphere terminal slip, Schiller–Naumann drag. Positive is
 * downward. This is an equivalent-sphere approximation for flakes and gels.
 * https://cpp.openfoam.org/v12/SchillerNaumann_8C_source.html
 */
export function sphereSettlingSpeed(radius_m: number, particleDensity_kg_m3: number,
  fluidDensity_kg_m3: number, viscosity_Pa_s: number): number {
  if (!Number.isFinite(radius_m) || !Number.isFinite(particleDensity_kg_m3)
    || !Number.isFinite(fluidDensity_kg_m3) || !Number.isFinite(viscosity_Pa_s)
    || radius_m <= 0 || particleDensity_kg_m3 <= 0 || fluidDensity_kg_m3 <= 0 || viscosity_Pa_s <= 0) return 0;
  const delta = particleDensity_kg_m3 - fluidDensity_kg_m3;
  if (delta === 0) return 0;
  const stokes = 2 * Math.abs(delta) * 9.80665 * radius_m * radius_m / (9 * viscosity_Pa_s);
  const rePerSpeed = 2 * radius_m * fluidDensity_kg_m3 / viscosity_Pa_s;
  let lo = 0, hi = stokes;
  for (let i = 0; i < 40; i++) {
    const speed = (lo + hi) * 0.5, re = speed * rePerSpeed;
    const correction = dragMultiplier(re);
    if (speed * correction > stokes) hi = speed; else lo = speed;
  }
  return Math.sign(delta) * (lo + hi) * 0.5;
}

/** Stokes response time divided by the drag multiplier at a frozen slip.
 * Exact linear-drag timescale at Re -> 0; local approximation at finite Re.
 * Uses physical sphere mass, never a representative glyph's inventory mass. */
export function sphereDragResponseTime(radius_m: number, particleDensity_kg_m3: number,
  fluidDensity_kg_m3: number, viscosity_Pa_s: number, slip_m_s: number): number {
  if (!Number.isFinite(radius_m) || !Number.isFinite(particleDensity_kg_m3)
    || !Number.isFinite(fluidDensity_kg_m3) || !Number.isFinite(viscosity_Pa_s) || !Number.isFinite(slip_m_s)
    || radius_m <= 0 || particleDensity_kg_m3 <= 0 || fluidDensity_kg_m3 <= 0 || viscosity_Pa_s <= 0) return 0;
  const re = 2 * radius_m * fluidDensity_kg_m3 * Math.abs(slip_m_s) / viscosity_Pa_s;
  return 2 * particleDensity_kg_m3 * radius_m * radius_m / (9 * viscosity_Pa_s * dragMultiplier(re));
}

export interface ParticleResponseFactors {
  relaxation: number;
  initialTime_s: number;
  targetTime_s: number;
}

/** Zero-allocation version of particleResponseFactors for hot substep loops. */
export function particleResponseFactorsInto(dt_s: number, responseTime_s: number, out: ParticleResponseFactors): ParticleResponseFactors {
  if (!(dt_s > 0) || !Number.isFinite(dt_s)) {
    out.relaxation = 0; out.initialTime_s = 0; out.targetTime_s = 0;
    return out;
  }
  if (!(responseTime_s > 0) || !Number.isFinite(responseTime_s)) {
    out.relaxation = 1; out.initialTime_s = 0; out.targetTime_s = dt_s;
    return out;
  }
  const x = dt_s / responseTime_s;
  const relaxation = -Math.expm1(-x);
  // dt - tau*(1-exp(-dt/tau)) loses precision for very short steps.
  const targetTime_s = x < 1e-3
    ? dt_s * x * (0.5 - x / 6 + x * x / 24 - x * x * x / 120)
    : dt_s - responseTime_s * relaxation;
  out.relaxation = relaxation;
  out.initialTime_s = dt_s - targetTime_s;
  out.targetTime_s = targetTime_s;
  return out;
}

/** Analytic constant-target, frozen-drag response over one step. Position uses
 * the integrated velocity, avoiding Euler drift when dt is larger than tau. */
export function particleResponseFactors(dt_s: number, responseTime_s: number) {
  return particleResponseFactorsInto(dt_s, responseTime_s, { relaxation: 0, initialTime_s: 0, targetTime_s: 0 });
}
