import type { ContourPoint } from './vesselContours';
import type { LiquidUp } from './vesselLiquidBoundary';
import type { VortexSurface } from './liquidVortex';
import { contourRadius } from './vesselDimensions';
import { vortexHeight } from './liquidVortex';

export interface WallLiquidRegion {
  /** Lateral glass area in model-local units squared; excludes floors/rims. */
  area: number;
  contains(y: number, theta: number): boolean;
  sample(areaFraction: number, azimuthFraction: number): { y: number; theta: number } | undefined;
}

const nodes = [.1834346424956498, .525532409916329, .7966664774136267, .9602898564975363];
const weights = [.362683783378362, .3137066458778873, .2223810344533745, .1012285362903763];
const coarseNodes = [.3399810435848563, .8611363115940526], coarseWeights = [.6521451548625461, .3478548451374538];
function integral(f: (y: number) => number, lo: number, hi: number, coarse = false) {
  const n = coarse ? coarseNodes : nodes, w = coarse ? coarseWeights : weights;
  const mid = (lo + hi) / 2, half = (hi - lo) / 2;
  let sum = 0;
  for (let i = 0; i < n.length; i++) sum += w[i] * (f(mid - half * n[i]) + f(mid + half * n[i]));
  return half * sum;
}

/** All crossings of the axisymmetric vortex and a straight wall segment.
 * Multiplying y-h(r) by the positive core denominator gives a cubic. Split
 * at its derivative roots before bisection, including grazing contacts. */
function vortexCuts(y0: number, y1: number, r0: number, r1: number, v: VortexSurface) {
  const h = y1 - y0, d = r1 - r0, a2 = v.coreRadius ** 2, k = y0 - v.offset - v.amplitude;
  const c = [(y0 - v.offset) * a2 + k * r0 * r0,
    h * (a2 + r0 * r0) + 2 * r0 * d * k, 2 * h * r0 * d + d * d * k, h * d * d];
  const value = (t: number) => ((c[3] * t + c[2]) * t + c[1]) * t + c[0];
  const cuts = [0, 1], A = 3 * c[3], B = 2 * c[2], C = c[1];
  if (A === 0) { if (B !== 0) cuts.push(-C / B); }
  else {
    const discriminant = B * B - 4 * A * C;
    if (discriminant >= 0) {
      const q = -.5 * (B + (B < 0 ? -1 : 1) * Math.sqrt(discriminant));
      if (q !== 0) cuts.push(q / A, C / q); else cuts.push(-B / (2 * A));
    }
  }
  const sorted = cuts.filter(t => t >= 0 && t <= 1).sort((a, b) => a - b), roots: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    let lo = sorted[i - 1], hi = sorted[i], left = value(lo);
    const right = value(hi);
    if (left === 0) roots.push(lo);
    if (right === 0) roots.push(hi);
    if (left * right >= 0) continue;
    for (let j = 0; j < 48; j++) {
      const mid = (lo + hi) / 2, f = value(mid);
      if ((f > 0) === (left > 0)) { lo = mid; left = f; } else hi = mid;
    }
    roots.push((lo + hi) / 2);
  }
  return roots.map(t => y0 + h * t);
}

/** Area and representative nucleation sites on either side of the SAME
 * liquid boundary used by wall contact/rendering. Ring azimuth is analytic;
 * adaptive positive Gauss quadrature is split at contour/liquid tangencies.
 * Sites invert its area CDF, then sample the exposed arc of their ring. */
export function wallLiquidRegion(points: readonly ContourPoint[], up: LiquidUp, level: number,
  side: 'above' | 'below', vortex?: VortexSurface): WallLiquidRegion {
  const length = Math.hypot(...up), [nx, ny, nz] = up.map(v => v / length);
  const radial = Math.hypot(nx, nz), origin = Math.atan2(nz, nx), direction = side === 'above' ? 1 : -1;
  const activeVortex = vortex && vortex.amplitude > 1e-7 ? vortex : undefined;
  const panels: { lo: number; hi: number; area: number; end: number; density: (y: number) => number }[] = [];
  let area = 0;
  const clearance = (y: number, theta: number) => {
    const r = contourRadius(points, y);
    return activeVortex ? y - vortexHeight(r, 0, activeVortex)
      : nx * r * Math.cos(theta) + ny * y + nz * r * Math.sin(theta) - level / length;
  };
  const arc = (y: number, r: number) => {
    if (activeVortex) return direction * (y - vortexHeight(r, 0, activeVortex)) > 0 ? Math.PI : 0;
    const width = radial * r, center = ny * y - level / length;
    if (!(width > 0)) return direction * center > 0 ? Math.PI : 0;
    return Math.acos(Math.max(-1, Math.min(1, -direction * center / width)));
  };
  const empty: WallLiquidRegion = { area: 0, contains: () => false, sample: () => undefined };
  if (!(length > 0) || ![length, level].every(Number.isFinite) || points.length < 2
    || !points.every(([r, y]) => Number.isFinite(r) && r >= 0 && Number.isFinite(y))
    || activeVortex && (![activeVortex.amplitude, activeVortex.offset, activeVortex.coreRadius].every(Number.isFinite)
      || !(activeVortex.coreRadius > 0))) return empty;

  for (let i = 1; i < points.length; i++) {
    const [r0, y0] = points[i - 1], [r1, y1] = points[i];
    if (!(y1 > y0)) continue;
    const slope = (r1 - r0) / (y1 - y0), metric = Math.hypot(1, slope), cuts = [y0, y1];
    const radius = (y: number) => r0 + slope * (y - y0);
    if (activeVortex) cuts.push(...vortexCuts(y0, y1, r0, r1, activeVortex));
    else for (const sign of [-1, 1]) {
      const denominator = ny + sign * radial * slope;
      if (denominator !== 0) cuts.push((level / length - sign * radial * (r0 - slope * y0)) / denominator);
    }
    const sorted = cuts.filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
    const density = (y: number) => { const r = radius(y); return 2 * r * metric * arc(y, r); };
    const tolerance = Math.PI * (r0 + r1) * (y1 - y0) * metric * 1e-10;
    const divide = (lo: number, hi: number, tolerance: number, depth: number) => {
      if (!(hi > lo)) return;
      const fine = integral(density, lo, hi), coarse = integral(density, lo, hi, true);
      if (depth < 18 && Math.abs(fine - coarse) > tolerance) {
        const mid = (lo + hi) / 2;
        divide(lo, mid, tolerance / 2, depth + 1); divide(mid, hi, tolerance / 2, depth + 1);
      } else if (fine > 0) {
        area += fine; panels.push({ lo, hi, area: fine, end: area, density });
      }
    };
    for (let j = 1; j < sorted.length; j++) divide(sorted[j - 1], sorted[j], tolerance / sorted.length, 0);
  }
  const bottom = points[0][1], top = points.at(-1)![1];
  return { area, contains: (y, theta) => Number.isFinite(y) && Number.isFinite(theta)
      && y >= bottom && y <= top && direction * clearance(y, theta) > 0,
    sample: (u, v) => {
      if (!(area > 0) || ![u, v].every(Number.isFinite)) return undefined;
      const target = Math.max(1e-9, Math.min(1 - 1e-9, u)) * area;
      const panel = panels.find(p => p.end >= target)!;
      const local = target - (panel.end - panel.area);
      let lo = panel.lo, hi = panel.hi;
      for (let i = 0; i < 32; i++) {
        const mid = (lo + hi) / 2;
        if (integral(panel.density, panel.lo, mid) < local) lo = mid; else hi = mid;
      }
      const y = (lo + hi) / 2, halfArc = arc(y, contourRadius(points, y));
      return { y, theta: origin + (side === 'below' && !activeVortex ? Math.PI : 0)
        + (2 * Math.max(1e-9, Math.min(1 - 1e-9, v)) - 1) * halfArc };
    } };
}
