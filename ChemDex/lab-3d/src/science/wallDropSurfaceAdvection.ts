import type { ContourPoint } from './vesselContours';
import type { LiquidUp } from './vesselLiquidBoundary';
import { wallDropMotion, wallSurfaceSection, wallHeightAtMeridian, WALL_DROP_GRAVITY_M_S2, WALL_DROP_MAX_SPEED_M_S } from './wallDropletGeometry';
import { METERS_PER_SCENE_UNIT as defaultScale } from './sceneUnits';

interface Segment { low: number; high: number; y: number; radius: number; slope: number; metric: number }
const contours = new WeakMap<readonly ContourPoint[], readonly Segment[]>();
function segmentsFor(points: readonly ContourPoint[]) {
  const cached = contours.get(points); if (cached) return cached;
  const segments: Segment[] = []; let meridian = 0;
  for (let i = 1; i < points.length; i++) {
    const [r0, y0] = points[i - 1], [r1, y1] = points[i];
    if (!(y1 > y0)) continue;
    const slope = (r1 - r0) / (y1 - y0), metric = Math.hypot(1, slope);
    const high = meridian + (y1 - y0) * metric;
    segments.push({ low: meridian, high, y: y0, radius: r0, slope, metric });
    meridian = high;
  }
  contours.set(points, segments); return segments;
}

/** Quasi-steady cap mobility along both tangents of a lathed glass wall. */
export function wallDropSurfaceMotion(mass_g: number, temperature_c: number,
  section: Pick<ReturnType<typeof wallSurfaceSection>, 'slope' | 'metric'>, theta: number, up: LiquidUp) {
  const length = Math.hypot(...up), nx = up[0] / length, ny = up[1] / length, nz = up[2] / length;
  const meridian = -(ny + section.slope * (nx * Math.cos(theta) + nz * Math.sin(theta))) / section.metric;
  const azimuth = nx * Math.sin(theta) - nz * Math.cos(theta), gravity = Math.hypot(meridian, azimuth);
  const motion = wallDropMotion(mass_g, temperature_c, section.metric, Math.min(1, gravity));
  if (!Number.isFinite(gravity)) return { ...motion, meridian_m_s: 0, azimuth_m_s: 0 };
  const factor = gravity > 0 ? motion.speed_m_s / gravity : 0;
  return { ...motion, meridian_m_s: meridian * factor, azimuth_m_s: azimuth * factor };
}

/** Adaptive midpoint transport on contour meridian/azimuth coordinates.
 * Split at wall knots and stop at first liquid contact. Horizontal rim travel
 * and a cap wider than the local wall curvature remain explicit limits. */
export function advanceWallDropSurface(mass_g: number, temperature_c: number, points: readonly ContourPoint[],
  initialY: number, initialTheta: number, dt_s: number, up: LiquidUp, options: {
    metersPerLocalUnit?: number;
    lowerY?: number;
    upperY?: number;
    liquidContact?: (y: number, theta: number, contactRadius_local: number) => boolean;
  } = {}) {
  const scale = options.metersPerLocalUnit ?? defaultScale, segments = segmentsFor(points);
  const base = wallDropMotion(mass_g, temperature_c, 1, 0);
  const result = { ...base, y: initialY, theta: initialTheta, distance_m: 0, movingTime_s: 0,
    remainingTime_s: Number.isFinite(dt_s) ? Math.max(0, dt_s) : 0, boundary: undefined as 'lower' | 'upper' | 'liquid' | undefined };
  const length = Math.hypot(...up);
  if (![initialY, initialTheta, dt_s, scale, length].every(Number.isFinite) || dt_s < 0 || !(scale > 0)
    || !(length > 0) || !segments.length || !points.every(p => p.every(Number.isFinite))) {
    result.motionLimit = 'invalid-surface-advection-input'; return result;
  }
  if (base.motionLimit || dt_s === 0) return result;
  const normal = up.map(value => value / length) as LiquidUp;
  const radius = base.contactRadius_m / scale;
  const low = wallSurfaceSection(points, options.lowerY ?? points[0][1]).meridian + radius;
  const high = wallSurfaceSection(points, options.upperY ?? points.at(-1)![1]).meridian - radius;
  if (!(high > low)) { result.motionLimit = 'wall-span-unavailable'; return result; }
  const tolerance = Math.max(1e-8, base.contactRadius_m * 1e-4);
  const initialMeridian = wallSurfaceSection(points, initialY).meridian;
  let s = initialMeridian, theta = initialTheta, remaining = dt_s;
  let segmentIndex = segments.findIndex(segment => s <= segment.high + 1e-13);
  if (segmentIndex < 0) segmentIndex = segments.length - 1;

  const velocity = (segment: Segment, coordinate: number, angle: number) => {
    const r = segment.radius + (coordinate - segment.low) * segment.slope / segment.metric;
    const gs = -(normal[1] + segment.slope * (normal[0] * Math.cos(angle) + normal[2] * Math.sin(angle))) / segment.metric;
    const ga = normal[0] * Math.sin(angle) - normal[2] * Math.cos(angle), gravity = Math.hypot(gs, ga);
    const drive = mass_g * .001 * WALL_DROP_GRAVITY_M_S2 * Math.min(1, gravity);
    const speed = base.drag_N_s_m > 0 ? Math.min(WALL_DROP_MAX_SPEED_M_S, Math.max(0, drive - base.retention_N) / base.drag_N_s_m) : 0;
    const factor = gravity > 0 ? speed / (gravity * scale) : 0;
    return { ds: gs * factor, da: r > radius ? ga * factor / r : 0, speed, r, drive,
      limit: r > radius ? undefined : 'wall-curvature-unavailable' };
  };
  const pointY = (segment: Segment, coordinate: number) => segment.y + (coordinate - segment.low) / segment.metric;
  const midpoint = (segment: Segment, coordinate: number, angle: number, duration: number) => {
    const start = velocity(segment, coordinate, angle);
    const middle = velocity(segment, coordinate + duration * start.ds / 2, angle + duration * start.da / 2);
    return { s: coordinate + duration * middle.ds, theta: angle + duration * middle.da, speed: middle.speed,
      limit: start.limit ?? middle.limit };
  };
  const refined = (segment: Segment, coordinate: number, angle: number, duration: number) => {
    const half = midpoint(segment, coordinate, angle, duration / 2);
    return midpoint(segment, half.s, half.theta, duration / 2);
  };
  const height = (segment: Segment, coordinate: number, angle: number) => {
    const r = segment.radius + (coordinate - segment.low) * segment.slope / segment.metric;
    return normal[0] * r * Math.cos(angle) + normal[1] * pointY(segment, coordinate) + normal[2] * r * Math.sin(angle);
  };
  const contact = (segment: Segment, coordinate: number, angle: number) =>
    options.liquidContact?.(pointY(segment, coordinate), angle, radius) ?? false;
  const limits = (index: number) => {
    const segment = segments[index], previous = segments[index - 1], next = segments[index + 1];
    const endRadius = segment.radius + (segment.high - segment.low) * segment.slope / segment.metric;
    const gapBelow = !!previous && Math.abs(segment.radius
      - previous.radius - (previous.high - previous.low) * previous.slope / previous.metric) > 1e-10;
    const gapAbove = !!next && Math.abs(next.radius - endRadius) > 1e-10;
    return { lower: segment.low + (gapBelow ? radius : 0), upper: segment.high - (gapAbove ? radius : 0), gapBelow, gapAbove };
  };

  for (let iteration = 0; remaining > 0 && iteration < 512; iteration++) {
    let segment = segments[segmentIndex], motion = velocity(segment, s, theta);
    if (motion.limit) { result.motionLimit = motion.limit; break; }
    if (contact(segment, s, theta)) { result.boundary = 'liquid'; result.speed_m_s = 0; break; }
    if (!(motion.speed > 0)) { result.speed_m_s = 0; remaining = 0; break; }
    result.speed_m_s = motion.speed;
    result.drive_N = motion.drive;
    let edge = limits(segmentIndex);
    if (edge.gapBelow && s <= edge.lower + 1e-13 && motion.ds < 0
      || edge.gapAbove && s >= edge.upper - 1e-13 && motion.ds > 0) {
      result.speed_m_s = 0; result.motionLimit = 'horizontal-wall-transition-unavailable'; break;
    }
    if (s <= low + 1e-13 && motion.ds < 0) { result.boundary = 'lower'; break; }
    if (s >= high - 1e-13 && motion.ds > 0) {
      result.boundary = 'upper'; result.speed_m_s = 0; result.motionLimit = 'upper-wall-boundary-unavailable'; break;
    }
    if ((motion.ds < 0 && s <= segment.low + 1e-13 && segmentIndex > 0)
      || (motion.ds > 0 && s >= segment.high - 1e-13 && segmentIndex < segments.length - 1)) {
      const direction = Math.sign(motion.ds), next = segments[segmentIndex + direction];
      const nextMotion = velocity(next, s, theta);
      if (!nextMotion.limit && !(nextMotion.speed > 0)) { result.speed_m_s = 0; remaining = 0; break; }
      if (nextMotion.ds * direction <= 0 || nextMotion.limit) {
        result.speed_m_s = 0; result.motionLimit = nextMotion.limit ?? 'wall-corner-motion-unavailable'; break;
      }
      segmentIndex += direction; segment = next; motion = nextMotion;
      edge = limits(segmentIndex);
    }
    let duration = Math.min(remaining, Math.max(1e-7, base.contactRadius_m * .25 / motion.speed));
    let accepted: ReturnType<typeof midpoint> | undefined;
    for (let refinement = 0; refinement < 48; refinement++) {
      const full = midpoint(segment, s, theta, duration), half = midpoint(segment, s, theta, duration / 2);
      const end = midpoint(segment, half.s, half.theta, duration / 2);
      const error = Math.hypot(end.s - full.s, motion.r * (end.theta - full.theta)) * scale;
      if (full.limit || half.limit || end.limit || error > tolerance
        || height(segment, end.s, end.theta) > height(segment, s, theta) + tolerance / scale) {
        duration /= 2; continue;
      }
      accepted = end; break;
    }
    if (!accepted || !(duration > 0) || remaining - duration === remaining) {
      result.motionLimit = 'surface-advection-resolution-limit'; break;
    }
    const lower = Math.max(low, edge.lower), upper = Math.min(high, edge.upper);
    const crosses = accepted.s < lower || accepted.s > upper;
    const bound = accepted.s < lower ? lower : upper, downward = accepted.s < lower;
    const hitsLiquid = contact(segment, accepted.s, accepted.theta);
    let crossed = false;
    if (crosses || hitsLiquid) {
      let left = 0, right = duration;
      for (let root = 0; root < 44; root++) {
        const middle = (left + right) / 2, trial = refined(segment, s, theta, middle);
        const beyond = crosses && (downward ? trial.s <= bound : trial.s >= bound);
        if (beyond || contact(segment, trial.s, trial.theta)) right = middle; else left = middle;
      }
      duration = right; accepted = refined(segment, s, theta, duration);
      crossed = crosses && Math.abs(accepted.s - bound) < 1e-10;
      if (crossed) accepted.s = bound;
    }
    const travel = Math.hypot(accepted.s - s, motion.r * (accepted.theta - theta)) * scale;
    s = accepted.s; theta = accepted.theta;
    result.distance_m += travel; result.movingTime_s += duration;
    remaining = Math.max(0, remaining - duration);
    if (contact(segment, s, theta) || hitsLiquid && !crossed) { result.boundary = 'liquid'; result.speed_m_s = 0; break; }
    if (crossed && bound === low) { result.boundary = 'lower'; break; }
    if (crossed && bound === high) {
      result.boundary = 'upper'; result.speed_m_s = 0; result.motionLimit = 'upper-wall-boundary-unavailable'; break;
    }
    if (crossed && (bound === edge.lower && edge.gapBelow || bound === edge.upper && edge.gapAbove)) {
      result.speed_m_s = 0; result.motionLimit = 'horizontal-wall-transition-unavailable'; break;
    }
  }
  if (remaining > 0 && !result.boundary && !result.motionLimit) result.motionLimit = 'surface-advection-step-limit';
  result.y = s === initialMeridian ? initialY : wallHeightAtMeridian(points, s); result.theta = theta;
  result.remainingTime_s = remaining;
  return result;
}
