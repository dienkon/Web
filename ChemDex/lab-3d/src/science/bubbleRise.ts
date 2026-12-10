import { particleResponseFactorsInto, type ParticleResponseFactors } from './particleSettling';

const _bubbleResp: ParticleResponseFactors = { relaxation: 0, initialTime_s: 0, targetTime_s: 0 };

export type BubbleInterfaceMobility = 'mobile' | 'immobile';

/** Cd*Re avoids the Re=0 singularity. Mobile: spherical clean-interface Mei
 * et al. correlation; immobile: equivalent rigid-sphere Schiller–Naumann.
 * Neither branch solves surfactant transport, deformation or wall effects. */
export function bubbleDragCdRe(re: number, mobility: BubbleInterfaceMobility = 'immobile'): number {
  if (!Number.isFinite(re) || re < 0) return NaN;
  if (mobility === 'mobile') {
    const root = Math.sqrt(re);
    return 16 * (16 + 3.315 * root + 3 * re) / (16 + 3.315 * root + re);
  }
  return re < 1000 ? 24 * (1 + 0.15 * re ** 0.687) : 0.44 * re;
}

/** SI terminal slip of an isolated spherical bubble. Negligible gas density
 * is the default approximation for dilute gas in water near atmospheric P. */
export function bubbleTerminalSpeed(radius_m: number, liquidDensity_kg_m3: number, viscosity_Pa_s: number,
  mobility: BubbleInterfaceMobility = 'immobile', gasDensity_kg_m3 = 0): number {
  if (!Number.isFinite(radius_m) || !Number.isFinite(liquidDensity_kg_m3)
    || !Number.isFinite(viscosity_Pa_s) || !Number.isFinite(gasDensity_kg_m3)
    || radius_m <= 0 || liquidDensity_kg_m3 <= 0 || viscosity_Pa_s <= 0 || gasDensity_kg_m3 < 0) return 0;
  const delta = liquidDensity_kg_m3 - gasDensity_kg_m3;
  if (delta <= 0) return 0;
  const target = 16 * delta * 9.80665 * radius_m * radius_m / (3 * viscosity_Pa_s);
  let low = 0, high = target / bubbleDragCdRe(0, mobility);
  const rePerSpeed = 2 * radius_m * liquidDensity_kg_m3 / viscosity_Pa_s;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) * 0.5;
    if (middle * bubbleDragCdRe(middle * rePerSpeed, mobility) > target) high = middle; else low = middle;
  }
  return (low + high) * 0.5;
}

/** Local frozen-drag response with spherical added mass C_A=1/2. Gas mass
 * alone would incorrectly give essentially instantaneous bubble acceleration. */
export function bubbleResponseTime(radius_m: number, liquidDensity_kg_m3: number, viscosity_Pa_s: number,
  slip_m_s: number, mobility: BubbleInterfaceMobility = 'immobile', gasDensity_kg_m3 = 0): number {
  if (!Number.isFinite(radius_m) || !Number.isFinite(liquidDensity_kg_m3)
    || !Number.isFinite(viscosity_Pa_s) || !Number.isFinite(slip_m_s) || !Number.isFinite(gasDensity_kg_m3)
    || radius_m <= 0 || liquidDensity_kg_m3 <= 0 || viscosity_Pa_s <= 0 || gasDensity_kg_m3 < 0) return 0;
  const re = 2 * radius_m * liquidDensity_kg_m3 * Math.abs(slip_m_s) / viscosity_Pa_s;
  return (gasDensity_kg_m3 + 0.5 * liquidDensity_kg_m3) * 16 * radius_m * radius_m
    / (3 * viscosity_Pa_s * bubbleDragCdRe(re, mobility));
}

/** Constant carrier velocity/terminal-slip response, with analytic displacement.
 * Nonlinear drag is frozen at at least terminal slip for this small substep. */
export function advanceBubbleMotion(position: [number, number, number], velocity: [number, number, number],
  fluidVelocity: [number, number, number], radius_m: number, density: number, viscosity: number,
  dt: number, mobility: BubbleInterfaceMobility = 'immobile', up: readonly [number, number, number] = [0, 1, 0]) {
  const px = position[0], py = position[1], pz = position[2];
  const vx = velocity[0], vy = velocity[1], vz = velocity[2];
  const fx = fluidVelocity[0], fy = fluidVelocity[1], fz = fluidVelocity[2];
  const ux = up[0], uy = up[1], uz = up[2];
  const length = Math.hypot(ux, uy, uz);
  if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(pz)
    || !Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz)
    || !Number.isFinite(fx) || !Number.isFinite(fy) || !Number.isFinite(fz)
    || !Number.isFinite(ux) || !Number.isFinite(uy) || !Number.isFinite(uz)
    || !Number.isFinite(radius_m) || !Number.isFinite(density) || !Number.isFinite(viscosity) || !Number.isFinite(dt)
    || !(length > 0) || dt <= 0 || radius_m <= 0 || density <= 0 || viscosity <= 0) {
    return { position: [px, py, pz] as [number, number, number], velocity: [vx, vy, vz] as [number, number, number],
      terminal_m_s: 0, responseTime_s: 0 };
  }
  const terminal = bubbleTerminalSpeed(radius_m, density, viscosity, mobility);
  const slip = Math.max(terminal, Math.hypot(vx - fx, vy - fy, vz - fz));
  const tau = bubbleResponseTime(radius_m, density, viscosity, slip, mobility);
  const f = particleResponseFactorsInto(dt, tau, _bubbleResp);
  const scale = terminal / length;
  const tx = fx + ux * scale;
  const ty = fy + uy * scale;
  const tz = fz + uz * scale;
  const initT = f.initialTime_s, targT = f.targetTime_s, rel = f.relaxation;
  return {
    position: [px + vx * initT + tx * targT, py + vy * initT + ty * targT, pz + vz * initT + tz * targT] as [number, number, number],
    velocity: [vx + (tx - vx) * rel, vy + (ty - vy) * rel, vz + (tz - vz) * rel] as [number, number, number],
    terminal_m_s: terminal,
    responseTime_s: tau
  };
}
