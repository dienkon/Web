import { describe, expect, it } from 'vitest';
import type { ContourPoint } from '../src/science/vesselContours';
import type { LiquidUp } from '../src/science/vesselLiquidBoundary';
import { advanceWallDropSurface, wallDropSurfaceMotion } from '../src/science/wallDropSurfaceAdvection';
import { wallDropMotion, wallDropCap, wallSurfaceSection } from '../src/science/wallDropletGeometry';
import { transportWallBeads } from '../src/engine/wallDropletTransport';

const cylinder: ContourPoint[] = [[1, 0], [1, 2]], scale = .035, mass = .1, temperature = 25;
const up: LiquidUp = [Math.sin(.65), Math.cos(.65), 0];

describe('gravity-projected wall cap advection', () => {
  it('recovers the original upright mobility and projects both tangents on a tilted cylinder', () => {
    const section = wallSurfaceSection(cylinder, 1), original = wallDropMotion(mass, temperature, 1);
    const vertical = wallDropSurfaceMotion(mass, temperature, section, 0, [0, 1, 0]);
    expect(vertical.meridian_m_s).toBe(-original.speed_m_s);
    expect(vertical.azimuth_m_s).toBe(0);
    const tilted = wallDropSurfaceMotion(mass, temperature, section, Math.PI / 2, up);
    expect(tilted.meridian_m_s).toBeCloseTo(-original.speed_m_s * up[1], 14);
    expect(tilted.azimuth_m_s).toBeCloseTo(original.speed_m_s * up[0], 14);
    expect(tilted.drive_N).toBeCloseTo(mass * .001 * 9.80665, 14);
  });

  it('moves around a horizontal cylinder without inventing local vertical motion', () => {
    const step = advanceWallDropSurface(mass, temperature, cylinder, 1, Math.PI / 2, .02, [1, 0, 0]);
    expect(step.y).toBe(1);
    expect(step.theta).toBeGreaterThan(Math.PI / 2);
    expect(Math.cos(step.theta)).toBeLessThan(0);
    expect(step.motionLimit).toBeUndefined();
    expect(step.movingTime_s).toBeCloseTo(.02, 12);
  });

  it('follows the same physical path when the azimuth origin is rotated', () => {
    const angle = 1.2, rotated: LiquidUp = [up[0] * Math.cos(angle), up[1], up[0] * Math.sin(angle)];
    const first = advanceWallDropSurface(mass, temperature, cylinder, 1, .7, .03, up);
    const second = advanceWallDropSurface(mass, temperature, cylinder, 1, .7 + angle, .03, rotated);
    expect(second.y).toBeCloseTo(first.y, 11);
    expect(second.theta - angle).toBeCloseTo(first.theta, 11);
  });

  it('converges across time subdivisions while lowering gravitational height', () => {
    const one = advanceWallDropSurface(mass, temperature, cylinder, 1, Math.PI / 2, .05, up);
    for (const count of [5, 25]) {
      let y = 1, theta = Math.PI / 2;
      for (let i = 0; i < count; i++) {
        const step = advanceWallDropSurface(mass, temperature, cylinder, y, theta, .05 / count, up);
        expect(up[0] * Math.cos(step.theta) + up[1] * step.y)
          .toBeLessThanOrEqual(up[0] * Math.cos(theta) + up[1] * y + 1e-9);
        expect(step.motionLimit).toBeUndefined(); y = step.y; theta = step.theta;
      }
      expect(Math.hypot(y - one.y, theta - one.theta) * scale).toBeLessThan(2e-6);
    }
    expect(one.distance_m).toBeCloseTo(.15 * .05, 5);
  });

  it('keeps physical meridian travel when capacity changes the model scale', () => {
    for (const metersPerLocalUnit of [.015, .035, .07]) {
      const step = advanceWallDropSurface(mass, temperature, cylinder, 1, 0, .01, up, { metersPerLocalUnit });
      const speed = wallDropSurfaceMotion(mass, temperature, wallSurfaceSection(cylinder, 1), 0, up).speed_m_s;
      expect((1 - step.y) * metersPerLocalUnit).toBeCloseTo(speed * .01, 12);
      expect(step.theta).toBe(0);
    }
  });

  it('splits a real wall corner without dropping accepted time', () => {
    const bent: ContourPoint[] = [[1, 0], [1, 1], [2, 2]];
    const one = advanceWallDropSurface(mass, temperature, bent, 1.005, Math.PI / 2, .03, up);
    let y = 1.005, theta = Math.PI / 2;
    for (let i = 0; i < 30; i++) {
      const step = advanceWallDropSurface(mass, temperature, bent, y, theta, .001, up);
      expect(step.motionLimit).toBeUndefined(); y = step.y; theta = step.theta;
    }
    expect(one.y).toBeLessThan(1);
    expect(one.remainingTime_s).toBe(0);
    expect(Math.hypot(one.y - y, one.theta - theta) * scale).toBeLessThan(3e-6);
  });

  it('stops at first liquid contact along the curved path', () => {
    const contact = (y: number, theta: number) => up[0] * Math.cos(theta) + up[1] * y <= .6;
    const step = advanceWallDropSurface(mass, temperature, cylinder, 1, Math.PI / 2, 1, up, { liquidContact: contact });
    expect(step.boundary).toBe('liquid');
    expect(up[0] * Math.cos(step.theta) + up[1] * step.y).toBeCloseTo(.6, 11);
    expect(step.movingTime_s).toBeLessThan(1);
    expect(step.motionLimit).toBeUndefined();
    expect(advanceWallDropSurface(mass, temperature, cylinder, step.y, step.theta, 1, up,
      { liquidContact: contact }).distance_m).toBe(0);
  });

  it('stops a finite cap at the lower edge and holds an unsupported upper rim', () => {
    const radius = wallDropCap(mass).contactRadius_m / scale;
    const lower = advanceWallDropSurface(mass, temperature, cylinder, 1, 0, 10, up);
    expect(lower.boundary).toBe('lower');
    expect(lower.y).toBeCloseTo(radius, 11);
    const upper = advanceWallDropSurface(mass, temperature, cylinder, 1, 0, 10, [0, -1, 0]);
    expect(upper.y).toBeCloseTo(2 - radius, 11);
    expect(upper.motionLimit).toBe('upper-wall-boundary-unavailable');
    expect(upper.speed_m_s).toBe(0);
  });

  it('does not jump across a horizontal ledge excluded from wall advection', () => {
    const ledge: ContourPoint[] = [[1, 0], [1, 1], [1.2, 1], [1.2, 2]];
    const step = advanceWallDropSurface(mass, temperature, ledge, 1.4, Math.PI / 2, 1, up);
    expect(step.motionLimit).toBe('horizontal-wall-transition-unavailable');
    expect(step.y).toBeCloseTo(1 + wallDropCap(mass).contactRadius_m / scale, 10);
    expect(wallSurfaceSection(ledge, step.y).radius).toBe(1.2);
  });

  it('holds pinned caps, invalid inputs and a critical viscosity limit', () => {
    const pinned = advanceWallDropSurface(1e-6, temperature, cylinder, 1, .4, 1, up);
    expect(pinned.y).toBe(1); expect(pinned.theta).toBe(.4); expect(pinned.distance_m).toBe(0);
    for (const dt of [-1, NaN, Infinity]) {
      const step = advanceWallDropSurface(mass, temperature, cylinder, 1, .4, dt, up);
      expect(step.y).toBe(1); expect(step.theta).toBe(.4); expect(step.motionLimit).toBe('invalid-surface-advection-input');
    }
    expect(advanceWallDropSurface(mass, 373.9, cylinder, 1, .4, 1, up).motionLimit).toBe('critical-enhancement-unavailable');
    expect(advanceWallDropSurface(mass, temperature, cylinder, 1, .4, 1, [0, 0, 0]).motionLimit).toBe('invalid-surface-advection-input');
  });

  it('retains exterior mass while its bead travels and drains it only on reaching the actual lower edge', () => {
    const initial = [{ mass_g: mass, y: 1, theta: Math.PI / 2, sliding: false }];
    const options = { initialMass_g: mass, deposited_g: 0, evaporated_g: 0, points: cylinder,
      bottom: 0, top: 2, temperature_c: temperature, inner: false, gravityUp: up };
    const first = transportWallBeads({ ...options, previous: initial, dt: 1 / 120 });
    expect(first.retained_g).toBeCloseTo(mass, 13); expect(first.drained_g).toBe(0);
    expect(first.beads[0].y).toBeLessThan(1); expect(first.beads[0].theta).toBeGreaterThan(Math.PI / 2);
    expect(first.motionModelLimit).toBeUndefined();
    const end = transportWallBeads({ ...options, previous: first.beads, dt: 1 });
    expect(end.retained_g + end.drained_g).toBeCloseTo(mass, 13);
    expect(end.drained_g).toBeCloseTo(mass, 13);
    expect(initial[0]).toEqual({ mass_g: mass, y: 1, theta: Math.PI / 2, sliding: false });
  });

  it('holds inner film at an edge with no receiving liquid or supporting floor', () => {
    const points: ContourPoint[] = [[1, 0], [3, 2]];
    const result = transportWallBeads({ previous: [{ mass_g: 1, y: .5, theta: 0, sliding: false }],
      initialMass_g: 1, deposited_g: 0, evaporated_g: 0, dt: 1, points, bottom: 0, top: 2,
      temperature_c: temperature, inner: true, gravityUp: [.8, -.6, 0], liquidContact: () => false,
      wallBounds: { lowerY: 0, upperY: 2 }, floorReceivesLiquid: false });
    expect(result.drained_g).toBe(0);
    expect(result.retained_g).toBeCloseTo(1, 13);
    expect(result.motionModelLimit).toBe('lower-wall-boundary-unavailable');
  });
});
