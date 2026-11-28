import { describe, expect, it } from 'vitest';
import { paintWallCondensateCoverage, WALL_COVERAGE_HEIGHT as H, WALL_COVERAGE_WIDTH as W } from '../src/vfx/materials/wallCondensateCoverage';
import { vesselInterior } from '../src/science/vesselDimensions';

const wall = vesselInterior('beaker').points;
const bead = { mass_g: 0.001, y: 0.5, theta: 0, sliding: false };

describe('finite wall condensate coverage', () => {
  it('wraps a wet patch across the azimuth seam while leaving the opposite glass dry', () => {
    const pixels = new Uint8Array(W * H);
    const source = structuredClone(bead);
    expect(paintWallCondensateCoverage(pixels, wall, [bead], 0.035)).toBe(true);
    const row = Math.floor((bead.y - wall[0][1]) / (wall.at(-1)![1] - wall[0][1]) * H);
    expect(pixels[row * W]).toBeGreaterThan(0);
    expect(pixels[row * W + W - 1]).toBeGreaterThan(0);
    expect(pixels[row * W + W / 2]).toBe(0);
    expect(bead).toEqual(source);
  });

  it('moves the patch with the finite bead and removes it when the bead dries', () => {
    const pixels = new Uint8Array(W * H);
    paintWallCondensateCoverage(pixels, wall, [bead], 0.035);
    const previous = pixels.slice();
    paintWallCondensateCoverage(pixels, wall, [{ ...bead, theta: Math.PI, y: -0.5 }], 0.035);
    expect(pixels.some((value, i) => value > 0 && previous[i] > 0)).toBe(false);
    expect(paintWallCondensateCoverage(pixels, wall, [{ ...bead, mass_g: 0 }], 0.035)).toBe(false);
    expect(pixels.every(value => value === 0)).toBe(true);
  });

  it('increases optical coverage with water while bounding every texel during overlap', () => {
    const small = new Uint8Array(W * H), large = new Uint8Array(W * H);
    paintWallCondensateCoverage(small, wall, [{ ...bead, mass_g: 1e-6 }], 0.035);
    paintWallCondensateCoverage(large, wall, [bead], 0.035);
    expect(large.reduce((sum, x) => sum + x, 0)).toBeGreaterThan(small.reduce((sum, x) => sum + x, 0));
    paintWallCondensateCoverage(large, wall, Array.from({ length: 48 }, () => bead), 0.035);
    expect(Math.max(...large)).toBeLessThanOrEqual(255);
    expect(large[0]).toBe(0);
  });
});
