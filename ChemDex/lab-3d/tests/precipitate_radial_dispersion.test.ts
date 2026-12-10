import { describe, expect, it } from 'vitest';
import { PrecipitationSystem } from '../src/simulation/effects/PrecipitationSystem';
import { SuspensionDensityField } from '../src/simulation/effects/SuspensionDensityField';
import { LiquidAppearanceField } from '../src/simulation/effects/LiquidAppearanceField';
import { createSpatialLiquidAppearance, shadeSpatialLiquid } from '../src/vfx/materials/spatialLiquidAppearance';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { PRNG } from '../src/core/rng';
import { getVesselProfile } from '../src/pour/physics/profiles';

describe('Precipitate radial dispersion and wall-hugging suspension field', () => {
  it('nucleates bulk precipitate across the full vessel cross-section including the outer annulus', () => {
    const profile = getVesselProfile('beaker', 100);
    const s = new PrecipitationSystem(200, 'PbI2', new PRNG(11));
    s.update(0.1, {
      temp_c: 25, viscosity_mPa_s: 1, density_g_ml: 1,
      radius: profile.r(0), liquidBottomY: profile.baseY, surfaceY: 0.4,
      vesselProfile: profile, volume_ml: 50, precipitateAmount_g: 0.2,
      substance: 'PbI2', agitation: 0,
    });
    const radii = s.particles.map(p => Math.hypot(p.x, p.z) / profile.r(p.y));
    const outerFraction = radii.filter(r => r > 0.65).length / radii.length;
    expect(outerFraction).toBeGreaterThan(0.35);
    expect(Math.max(...radii)).toBeGreaterThan(0.85);
    expect(s.representedMass_g).toBeCloseTo(0.2, 12);
  });

  it('disperses a center-poured precipitate plume outward across the beaker instead of clumping in the middle', () => {
    const profile = getVesselProfile('beaker', 100);
    const r = profile.r(0);
    const s = new PrecipitationSystem(200, 'Cu(OH)2', new PRNG(17));
    const baseParams = {
      temp_c: 25, viscosity_mPa_s: 1, density_g_ml: 1,
      radius: r, liquidBottomY: profile.baseY, surfaceY: 0.4,
      vesselProfile: profile, volume_ml: 50, substance: 'Cu(OH)2', agitation: 0,
    };
    // Simulate a 3 s central pour while precipitate forms
    for (let i = 1; i <= 60; i++) {
      s.update(0.05, {
        ...baseParams,
        precipitateAmount_g: 0.25 * (i / 60),
        entryPoint: [0, 0.4, 0],
      });
    }
    // Follow with 2 s of residual recirculation + gentle stirring
    for (let i = 0; i < 40; i++) {
      s.update(0.05, { ...baseParams, precipitateAmount_g: 0.25, agitation: 0.4 });
    }
    const radii = s.particles.map(p => Math.hypot(p.x, p.z) / profile.r(p.y));
    const outerFraction = radii.filter(val => val > 0.55).length / radii.length;
    expect(outerFraction).toBeGreaterThan(0.30);
    expect(Math.max(...radii)).toBeGreaterThan(0.80);
    expect(s.representedMass_g).toBeCloseTo(0.25, 12);
  });

  it('keeps uniform suspended opacity out to the curved glass wall without edge-bleed attenuation', () => {
    const f = new SuspensionDensityField(12);
    const rng = new PRNG(5);
    const particles = Array.from({ length: 1200 }, () => {
      const a = rng.next() * Math.PI * 2;
      const rad = Math.sqrt(rng.next()) * 0.98;
      return { x: Math.cos(a) * rad, y: rng.next(), z: Math.sin(a) * rad, mass_ug: 1 };
    });
    f.update([{ cloudiness: 0.75, particles }], 1, 0, 1);
    // Compare mid-height center (x=5..6, z=5..6) vs mid-height near-wall wet nodes (x=1, z=5..6)
    const y = 6;
    const center = (f.opacity[y * 144 + 5 * 12 + 5] + f.opacity[y * 144 + 6 * 12 + 6]) * 0.5;
    const nearWall = (f.opacity[y * 144 + 5 * 12 + 1] + f.opacity[y * 144 + 6 * 12 + 10]) * 0.5;
    expect(center).toBeGreaterThan(0.5);
    // Near-wall opacity must stay close to center (no artificial clear outer ring!)
    expect(nearWall).toBeGreaterThan(center * 0.75);
  });

  it('disperses PbI2 and Cu(OH)2 precipitates across the receiver beaker in AutoExperiment', () => {
    for (const id of ['pbno32_ki', 'cuso4_naoh'] as const) {
      const exp = new AutoExperiment(id);
      for (let i = 0; i < 1600 && !['observe', 'complete'].includes(exp.phase); i++) {
        exp.tick(1 / 60);
      }
      expect(exp.error).toBeNull();
      const particles = [...exp.physics.precipitationSystems.values()].flatMap(sys => sys.particles);
      expect(particles.length).toBeGreaterThan(20);
      const profile = getVesselProfile('beaker', exp.sample.capacity_ml);
      const radii = particles.map(p => Math.hypot(p.x, p.z) / profile.r(p.y));
      const outerHalf = radii.filter(r => r > 0.55).length / radii.length;
      expect(outerHalf).toBeGreaterThan(0.28);
      expect(Math.max(...radii)).toBeGreaterThan(0.8);
    }
  }, 20_000);

  it('stratifies hydrophobic precipitates (S, C6H2Br3OH) into surface-floating and sinking fractions while conserving mass', () => {
    for (const formula of ['S', 'C6H2Br3OH'] as const) {
      const s = new PrecipitationSystem(100, formula, new PRNG(23));
      const params = {
        temp_c: 25, viscosity_mPa_s: 1, density_g_ml: 1,
        radius: 0.6, liquidBottomY: 0, surfaceY: 1.0,
        volume_ml: 100, precipitateAmount_g: 0.15, substance: formula, agitation: 0,
      };
      for (let i = 0; i < 60; i++) s.update(0.1, params);
      const floaters = s.particles.filter(p => p.buoyant);
      const sinkers = s.particles.filter(p => !p.buoyant);
      expect(floaters.length).toBeGreaterThan(10);
      expect(sinkers.length).toBeGreaterThan(10);
      const meanFloaterY = floaters.reduce((sum, p) => sum + p.y, 0) / floaters.length;
      const meanSinkerY = sinkers.reduce((sum, p) => sum + p.y, 0) / sinkers.length;
      expect(meanFloaterY).toBeGreaterThan(0.85);
      expect(meanFloaterY).toBeGreaterThan(meanSinkerY + 0.1);
      expect(floaters.every(p => p.y < 1.0)).toBe(true);
      expect(s.representedMass_g).toBeCloseTo(0.15, 12);
    }
  });

  it('wires volumetric interior liquid color bleeding and curl tendrils into the spatial liquid shader', () => {
    const field = new LiquidAppearanceField();
    const spatial = createSpatialLiquidAppearance(field);
    spatial.update('#ffffff', undefined, undefined, 4.25);
    expect(spatial.uniforms.uAppearanceTime.value).toBeCloseTo(4.25, 6);
    const mockShader = {
      uniforms: {} as Record<string, unknown>,
      fragmentShader: '#include <color_fragment>',
    };
    shadeSpatialLiquid(mockShader as never, spatial.uniforms, 'pos', false);
    expect(mockShader.fragmentShader).toContain('integrateLiquidColor');
    expect(mockShader.fragmentShader).toContain('liquidFluidCurl');
    expect(mockShader.fragmentShader).toContain('volumetricLiquidColor(pos)');
    spatial.dispose();
  });
});
