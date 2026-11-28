import type { WallBead } from '../../engine/wallDropletTransport';
import type { ContourPoint } from '../../science/vesselContours';
import { wallDropCap, wallSurfaceSection } from '../../science/wallDropletGeometry';

export const WALL_COVERAGE_WIDTH = 48;
export const WALL_COVERAGE_HEIGHT = 48;
const TURN = 2 * Math.PI;

/** Optical coverage from finite bead footprints, with a soft edge around
 * each patch. The map is anchored to the glass in azimuth and height. */
export function paintWallCondensateCoverage(pixels: Uint8Array, points: readonly ContourPoint[],
  beads: readonly WallBead[] | undefined, metersPerLocalUnit: number): boolean {
  pixels.fill(0);
  const bottom = points[0]?.[1] ?? 0;
  const height = (points.at(-1)?.[1] ?? 0) - bottom;
  if (!(height > 0) || !(metersPerLocalUnit > 0) || !Number.isFinite(metersPerLocalUnit)) return false;
  let hasBeads = false;
  for (const bead of beads ?? []) {
    if (![bead.mass_g, bead.y, bead.theta].every(Number.isFinite) || bead.mass_g <= 1e-12) continue;
    hasBeads = true;
    if (bead.y < bottom || bead.y > bottom + height) continue;
    const section = wallSurfaceSection(points, bead.y);
    const spread = 2.4 * wallDropCap(bead.mass_g).contactRadius_m / metersPerLocalUnit;
    const sigmaX = Math.max(0.95, Math.min(6, spread * WALL_COVERAGE_WIDTH / (TURN * Math.max(0.02, section.radius))));
    const sigmaY = Math.max(0.95, Math.min(6, spread * WALL_COVERAGE_HEIGHT / (height * section.metric)));
    const strength = Math.min(0.78, 0.46 * Math.sqrt(bead.mass_g / 0.001));
    const turn = bead.theta / TURN;
    const x0 = (turn - Math.floor(turn)) * WALL_COVERAGE_WIDTH - 0.5;
    const y0 = (bead.y - bottom) * WALL_COVERAGE_HEIGHT / height - 0.5;
    for (let y = Math.max(0, Math.ceil(y0 - 2.4 * sigmaY)); y <= Math.min(WALL_COVERAGE_HEIGHT - 1, y0 + 2.4 * sigmaY); y++) {
      const dy = (y - y0) / sigmaY;
      for (let x = Math.ceil(x0 - 2.4 * sigmaX); x <= x0 + 2.4 * sigmaX; x++) {
        const dx = (x - x0) / sigmaX;
        const coverage = Math.round(255 * strength * Math.exp(-0.5 * (dx * dx + dy * dy)));
        const column = (x + WALL_COVERAGE_WIDTH) % WALL_COVERAGE_WIDTH;
        const i = y * WALL_COVERAGE_WIDTH + column;
        pixels[i] += Math.round(coverage * (1 - pixels[i] / 255));
      }
    }
  }
  return hasBeads;
}
