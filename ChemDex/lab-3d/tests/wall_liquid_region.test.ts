import { describe, expect, it } from 'vitest';
import { wallLiquidRegion } from '../src/science/wallLiquidRegion';
import { contourWallArea } from '../src/science/wallDropletGeometry';
import { wallLiquidContact } from '../src/science/vesselLiquidBoundary';
import { vortexHeight, type VortexSurface } from '../src/science/liquidVortex';
import type { ContourPoint } from '../src/science/vesselContours';
import { transportWallBeads } from '../src/engine/wallDropletTransport';
import { waterSaturationPressurePa } from '../src/science/waterSaturation';
import { waterLatentHeatJ_G } from '../src/engine/waterProperties';
import { stepWallCondensation } from '../src/engine/wallCondensation';
import type { VesselState } from '../src/types/chemistry';
import { DEFAULT_LAB_ENVIRONMENT } from '../src/science/labEnvironment';
import { vesselInterior } from '../src/science/vesselDimensions';
import { vesselLiquidLevel, vesselLiquidUp } from '../src/science/vesselLiquidBoundary';
import { vesselLiquidSurfaceY } from '../src/science/vesselGeometry';
import { vesselVortexSurface } from '../src/science/vesselLiquidMotion';
import { vesselBodyTransform } from '../src/science/vesselScale';
import { waterMassFluxG_M2_S } from '../src/science/waterSurface';
import { vesselContours } from '../src/science/vesselContours';

const cylinder: ContourPoint[] = [[1, -1], [1, 1]], up: [number, number, number] = [.6, .8, 0];
const cap = (mass_g: number, y: number, theta: number) => ({ mass_g, y, theta, sliding: false });
const v: VortexSurface = { amplitude: .5, coreRadius: .28, offset: -.3, radius: 1, meanLevel: 0,
  angularSpeed_rad_s: 20, phase_rad: 0 };

describe('wall regions follow the posed liquid boundary', () => {
  it('recovers exact clipped frustum area for an upright or inverted plane', () => {
    const points: ContourPoint[] = [[0, -1], [1, -1], [2, 0], [2, 1]];
    const above = wallLiquidRegion(points, [0, 1, 0], -.3, 'above');
    expect(above.area).toBeCloseTo(contourWallArea(points, -.3, 1), 12);
    expect(wallLiquidRegion(points, [0, -1, 0], .3, 'below').area).toBeCloseTo(above.area, 12);
    expect(above.sample(0, 0)!.y).toBeGreaterThan(-.3);
    expect(above.sample(1, 1)!.y).toBeLessThan(1);
  });

  it('splits a cylinder through its center into equal areas at every tilt', () => {
    for (const angle of [.01, .65, Math.PI / 2, 2, Math.PI]) {
      const u: [number, number, number] = [Math.sin(angle), Math.cos(angle), 0];
      expect(wallLiquidRegion(cylinder, u, 0, 'above').area).toBeCloseTo(2 * Math.PI, 8);
    }
  });

  it('partitions a sloped wall without losing area and rotates its sites with the vessel', () => {
    const points: ContourPoint[] = [[.7, -1], [1.1, -.3], [.4, .6], [.4, 1.4]];
    const first = wallLiquidRegion(points, up, .15, 'above');
    const below = wallLiquidRegion(points, up, .15, 'below');
    expect(first.area + below.area).toBeCloseTo(contourWallArea(points, -1, 1.4), 8);
    const angle = 1.3, rotated = wallLiquidRegion(points, [up[0] * Math.cos(angle), up[1], up[0] * Math.sin(angle)], .15, 'above');
    expect(rotated.area).toBeCloseTo(first.area, 12);
    for (let i = 0; i < 32; i++) {
      const a = first.sample((i + .5) / 32, (i * .61803398875) % 1)!;
      const b = rotated.sample((i + .5) / 32, (i * .61803398875) % 1)!;
      expect(first.contains(a.y, a.theta)).toBe(true);
      expect(a.y).toBeCloseTo(b.y, 11); expect(b.theta - a.theta).toBeCloseTo(angle, 11);
    }
  });

  it('resolves a very small exposed crescent instead of missing it between samples', () => {
    const region = wallLiquidRegion(cylinder, [1, 0, 0], 1 - 1e-7, 'above');
    expect(region.area).toBeCloseTo(4 * Math.acos(1 - 1e-7), 12);
    for (const u of [0, .2, .5, .9, 1]) {
      const site = region.sample(u, .25)!;
      expect(region.contains(site.y, site.theta)).toBe(true);
    }
  });

  it('uses the raised vortex rim rather than mean fill for both area and sites', () => {
    const height = vortexHeight(1, 0, v);
    const above = wallLiquidRegion(cylinder, [0, 1, 0], 0, 'above', v);
    expect(above.area).toBeCloseTo(2 * Math.PI * (1 - height), 11);
    const below = wallLiquidRegion(cylinder, [0, 1, 0], 0, 'below', v);
    expect(above.area + below.area).toBeCloseTo(4 * Math.PI, 11);
    for (let i = 0; i < 20; i++) expect(above.sample((i + .5) / 20, .3)!.y).toBeGreaterThan(height);
  });

  it('finds multiple vortex intersections on a sloping segment', () => {
    const points: ContourPoint[] = [[0, -.02], [1, .98]];
    const surface = { ...v, coreRadius: .1, amplitude: .8, offset: -.019 };
    const region = wallLiquidRegion(points, [0, 1, 0], 0, 'above', surface);
    // Independent dense midpoint integration of the actual lathed area.
    let reference = 0, transitions = 0, previous = false;
    const count = 200000;
    for (let i = 0; i < count; i++) {
      const y = -.02 + (i + .5) / count, r = y + .02, exposed = y > vortexHeight(r, 0, surface);
      if (exposed !== previous) transitions++; previous = exposed;
      if (exposed) reference += 2 * Math.PI * r * Math.SQRT2 / count;
    }
    expect(transitions).toBe(3);
    expect(region.area).toBeCloseTo(reference, 4);
    for (let i = 0; i < 32; i++) {
      const site = region.sample((i + .5) / 32, .7)!;
      expect(region.contains(site.y, site.theta)).toBe(true);
    }
  });

  it('does not allocate an area or sites to an empty/invalid region', () => {
    for (const region of [wallLiquidRegion(cylinder, up, 10, 'above'), wallLiquidRegion(cylinder, [0, 0, 0], 0, 'above'),
      wallLiquidRegion([], up, 0, 'above'), wallLiquidRegion(cylinder, up, NaN, 'above')]) {
      expect(region.area).toBe(0); expect(region.sample(.5, .5)).toBeUndefined();
    }
  });
});

describe('finite dry condensation on exposed glass', () => {
  const boundary = { gasTemperature_c: 40, waterPressure_Pa: waterSaturationPressurePa(40), airSpeed_m_s: 0,
    dryWallTemperature_c: 10, vaporSpecificEnthalpy_J_g: 4.184 * 40 + waterLatentHeatJ_G(40), availableVapor_g: 1e-5 };
  const region = wallLiquidRegion(cylinder, up, .2, 'above');
  const input = { initialMass_g: 0, deposited_g: 0, evaporated_g: 0, dt: 1 / 120, points: cylinder,
    bottom: .25, top: 1, temperature_c: 10, inner: true, metersPerLocalUnit: .035,
    motionLimit: 'audit-held', nucleationRegion: region, liquidContact: wallLiquidContact(cylinder, up, .2),
    condensationBoundary: { ...boundary, regionArea_m2: region.area * .035 ** 2 } };

  it('nucleates in headspace on BOTH sides of mean y and closes the mass/enthalpy ledger', () => {
    const out = transportWallBeads(input), live = out.beads.filter(b => b.mass_g > 0);
    expect(out.condensed_g).toBeGreaterThan(0); expect(out.drained_g).toBe(0);
    expect(live.length).toBe(48);
    expect(live.some(b => b.y < input.bottom)).toBe(true);
    for (const bead of live) expect(region.contains(bead.y, bead.theta)).toBe(true);
    expect(out.retained_g + out.drained_g + out.evaporated_g).toBeCloseTo(out.condensed_g, 15);
    expect(4.184 * out.retained_g * out.temperature_c + out.drainedSensibleEnergy_J + out.condensationBoundaryHeat_J)
      .toBeCloseTo(out.condensationReceivedEnergy_J, 12);
    expect(out.condensationReceivedEnergy_J).toBeCloseTo(out.condensed_g * boundary.vaporSpecificEnthalpy_J_g, 14);
  });

  it('does not relocate or feed an old submerged bead when the receiver denies its return', () => {
    const old = cap(.001, -.6, Math.PI);
    const out = transportWallBeads({ ...input, previous: [old], initialMass_g: old.mass_g, admitDrain: () => 0 });
    expect(out.beads[0]).toEqual(old);
    expect(out.condensed_g).toBeGreaterThan(0);
    expect(out.retained_g + out.drained_g).toBeCloseTo(old.mass_g + out.condensed_g, 14);
    expect(old).toEqual(cap(.001, -.6, Math.PI));
  });

  it('keeps uncaptured vapor when all representative sites contain denied submerged water', () => {
    const previous = Array.from({ length: 48 }, (_, i) => cap(.001, -.99, i * 2 * Math.PI / 48));
    const out = transportWallBeads({ ...input, previous, initialMass_g: .048, admitDrain: () => 0 });
    expect(out.condensed_g).toBe(0);
    expect(out.condensationReceivedEnergy_J).toBe(0);
    expect(out.retained_g).toBeCloseTo(.048, 14);
    expect(out.beads).toEqual(previous);
    expect(out.condensationThermalLimit).toBe('dry-glass-sites-unavailable');
  });
});

describe('vessel condensation uses its accepted liquid geometry', () => {
  const vessel = (patch: Partial<VesselState> = {}): VesselState => ({ id: 'region', name: 'Region', type: 'beaker',
    capacity_ml: 100, position: [0, 0, 0], rotationY: 0, isLocked: true, isSealed: false,
    mass_g: 30, volume_ml: 30, volume: .3, temperature_c: 40, ph: 7,
    contents: [{ formula: 'H2O', phase: 'l', mass_g: 30, moles: 30 / 18.015 }], substances: ['H2O'],
    isBoiling: false, hasGas: false, hasPrecipitate: false,
    environment: { ...DEFAULT_LAB_ENVIRONMENT, temperature_c: 25, relativeHumidity: 0, airSpeed_m_s: 0 }, ...patch });
  const source = { headspaceWaterPressure_Pa: waterSaturationPressurePa(40),
    vaporSpecificEnthalpy_J_g: 4.184 * 40 + waterLatentHeatJ_G(40), dryWallTemperatures: { innerWall_c: 10 } };

  it.each(['beaker', 'flask', 'cylinder'] as const)('nucleates only above the tilted %s pool with finite incoming vapor', type => {
    const input = vessel({ type, rotationZ: .65 }), before = JSON.stringify(input);
    const out = stepWallCondensation(input, 1 / 120, 1e-7, source);
    const points = vesselInterior(type).points, up = vesselLiquidUp(input)!, level = vesselLiquidLevel(input, up);
    const contact = wallLiquidContact(points, up, level), live = out.wall.innerBeads!.filter(b => b.mass_g > 0);
    expect(live.length).toBeGreaterThan(0);
    for (const bead of live) expect(contact(bead, 0)).toBe(false);
    expect(out.returnedStep_g).toBe(0);
    expect(out.wall.inner_g + out.availableVapor_g).toBeCloseTo(1e-7, 16);
    expect(out.wall.inner_g * 4.184 * out.wall.innerWall_c + out.wall.heatRejected_J)
      .toBeCloseTo((1e-7 - out.availableVapor_g) * source.vaporSpecificEnthalpy_J_g, 12);
    expect(JSON.stringify(input)).toBe(before);
  });

  it('keeps new sites above the accepted vortex rim', () => {
    const input = vessel({ liquidMotion: { angularSpeed_rad_s: 48, phase_rad: 1, remainder_s: 0 } });
    const vortex = vesselVortexSurface(input)!;
    expect(vortex).toBeDefined();
    const out = stepWallCondensation(input, 1 / 120, 1e-7, source);
    const contact = wallLiquidContact(vesselInterior('beaker').points, [0, 1, 0], vesselLiquidLevel(input, [0, 1, 0]), vortex);
    for (const bead of out.wall.innerBeads!.filter(b => b.mass_g > 0)) expect(contact(bead, 0)).toBe(false);
    expect(out.returnedStep_g).toBe(0);
    expect(out.wall.inner_g + out.availableVapor_g).toBeCloseTo(1e-7, 16);
  });

  it('cools and nucleates the exterior patch on both sides of mean fill without drawing sample water', () => {
    const input = vessel({ rotationZ: .65, isSealed: true, temperature_c: 5,
      environment: { ...DEFAULT_LAB_ENVIRONMENT, temperature_c: 25, relativeHumidity: .9, airSpeed_m_s: 0 } });
    const up = vesselLiquidUp(input)!, level = vesselLiquidLevel(input, up), points = vesselContours('beaker').outer;
    const region = wallLiquidRegion(points, up, level, 'below'), out = stepWallCondensation(input, 1 / 120, 0,
      { wallTemperatures: { outerWall_c: 5 }, dryWallTemperatures: { outerWall_c: 5 } });
    const live = out.wall.outerBeads!.filter(b => b.mass_g > 0);
    expect(live.some(b => b.y > vesselLiquidSurfaceY(input))).toBe(true);
    for (const bead of live) expect(region.contains(bead.y, bead.theta)).toBe(true);
    const expectedDry = -waterMassFluxG_M2_S(5, 25, .9, 0) * region.area * vesselBodyTransform(input).metersPerLocalUnit ** 2 / 120;
    expect(out.wall.outerDryCondensed_g).toBeCloseTo(expectedDry, 14);
    expect(out.wall.outer_g + out.wall.drainedOutside_g + out.wall.ambientReleased_g)
      .toBeCloseTo(out.wall.ambientCollected_g, 14);
    expect(out.returnedStep_g).toBe(0);
    expect(input.mass_g).toBe(30);
  });
});
