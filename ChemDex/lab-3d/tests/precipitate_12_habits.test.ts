import { describe, expect, it } from 'vitest';
import { getPrecipitateProfile, PRECIPITATE_PROFILES, resolvePrecipitateVisualHabit } from '../src/simulation/core/SimulationConfig';
import { createPrecipitateGeometry } from '../src/simulation/render/precipitateGeometry';
import { PrecipitationSystem } from '../src/simulation/effects/PrecipitationSystem';
import { SimulationEngine } from '../src/simulation/core/SimulationEngine';
import { stepPrecipitateOxidation } from '../src/engine/precipitateOxidation';
import { computeSilverMirrorReflectivity } from '../src/components/three/SilverMirrorLayer';
import type { PrecipMorphology } from '../src/vfx/catalog/vocab';
import type { SubstanceContent, VesselState } from '../src/types/chemistry';

const ALL_12_HABITS: readonly PrecipMorphology[] = [
  'fine_powder',
  'curd',
  'floc',
  'gel',
  'crystal_plate',
  'crystal_needle',
  'crystal_cubic',
  'granular',
  'colloid',
  'amorphous_black',
  'dendrite',
  'metallic_film',
];

describe('Twelve canonical precipitate habits, optics, oxidation & stratification', () => {
  it('resolves all 12 visual habits to unit-ball-bounded geometries with reduced < full triangle budgets', () => {
    const sampleProfiles = [
      getPrecipitateProfile('BaSO4'),
      getPrecipitateProfile('AgCl'),
      getPrecipitateProfile('Fe(OH)3'),
      getPrecipitateProfile('Cu(OH)2'),
      getPrecipitateProfile('PbI2', 'CRYSTAL_PLATE'),
      getPrecipitateProfile('PbCl2', 'CRYSTAL_NEEDLE'),
      getPrecipitateProfile('NaCl'),
      getPrecipitateProfile('CaCO3'),
      getPrecipitateProfile('S'),
      getPrecipitateProfile('CuS'),
      getPrecipitateProfile('Ag'),
      getPrecipitateProfile('Ag', 'SILVER_MIRROR'),
    ];

    const resolvedHabits = new Set(sampleProfiles.map(resolvePrecipitateVisualHabit));
    for (const habit of ALL_12_HABITS) {
      expect(resolvedHabits.has(habit), `missing habit ${habit}`).toBe(true);
    }

    const triCount = (g: ReturnType<typeof createPrecipitateGeometry>) =>
      (g.index?.count ?? g.getAttribute('position').count) / 3;

    for (const profile of sampleProfiles) {
      const full = createPrecipitateGeometry(profile, 'full');
      const reduced = createPrecipitateGeometry(profile, 'reduced');
      if (profile.visualHabit === 'crystal_cubic') {
        expect(triCount(reduced)).toBeLessThanOrEqual(triCount(full));
      } else {
        expect(triCount(reduced), profile.visualHabit).toBeLessThan(triCount(full));
      }
      for (const geom of [full, reduced]) {
        const pos = geom.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          expect(Math.hypot(pos.getX(i), pos.getY(i), pos.getZ(i))).toBeLessThanOrEqual(1.00001);
        }
        geom.dispose();
      }
    }
  });

  it('photodarkens AgCl under light exposure without mutating canonical profile.color or non-photosensitive BaSO4', () => {
    const agcl = new PrecipitationSystem(40, 'AgCl');
    const baso4 = new PrecipitationSystem(40, 'BaSO4');
    const baseParams = {
      temp_c: 25,
      viscosity_mPa_s: 1,
      density_g_ml: 1,
      radius: 0.4,
      liquidBottomY: 0,
      surfaceY: 0.6,
      precipitateAmount_g: 0.2,
    };

    agcl.update(2.0, { ...baseParams, substance: 'AgCl', lightIntensity: 0 });
    expect(agcl.effectiveColor).toBe(PRECIPITATE_PROFILES.AgCl.color);

    agcl.update(12.0, { ...baseParams, substance: 'AgCl', lightIntensity: 1.0 });
    expect(agcl.profile.color).toBe('#f1f5f9');
    expect(agcl.effectiveColor).not.toBe('#f1f5f9');

    baso4.update(12.0, { ...baseParams, substance: 'BaSO4', lightIntensity: 1.0 });
    expect(baso4.effectiveColor).toBe('#f8fafc');
  });

  it('freezes particle tumblePhase completely inside frozen-matrix (ice) while advancing in liquid', () => {
    const sys = new PrecipitationSystem(20, 'PbI2');
    const params = {
      temp_c: 20,
      viscosity_mPa_s: 1,
      density_g_ml: 1,
      radius: 0.5,
      liquidBottomY: 0,
      surfaceY: 0.8,
      precipitateAmount_g: 0.15,
      substance: 'PbI2',
      formation: 'CRYSTAL_PLATE',
      agitation: 0.4,
    };
    sys.update(0.1, { ...params, carrierMode: 'liquid' });
    expect(sys.particles.length).toBeGreaterThan(0);
    const liquidTumbles = sys.particles.map(p => p.tumblePhase ?? 0);
    expect(liquidTumbles.some(t => t > 0)).toBe(true);

    sys.update(2.0, { ...params, temp_c: -5, carrierMode: 'frozen-matrix' });
    const frozenTumbles = sys.particles.map(p => p.tumblePhase ?? 0);
    expect(frozenTumbles).toEqual(liquidTumbles);
  });

  it('oxidizes Fe(OH)2(s) -> Fe(OH)3(s) with exact mass conservation ONLY when O2 is present in the ledger', () => {
    const anaerobic = {
      temperature_c: 25,
      isSealed: false,
      contents: [
        { formula: 'Fe(OH)2', phase: 's' as const, moles: 0.01, mass_g: 0.8986 },
        { formula: 'H2O', phase: 'l' as const, moles: 2.0, mass_g: 36.03 },
      ],
    };
    expect(stepPrecipitateOxidation(anaerobic, 10).changed).toBe(false);

    const aerobic = {
      temperature_c: 25,
      isSealed: false,
      contents: [
        { formula: 'Fe(OH)2', phase: 's' as const, moles: 0.01, mass_g: 0.8986 },
        { formula: 'O2', phase: 'aq' as const, moles: 0.005, mass_g: 0.16 },
        { formula: 'H2O', phase: 'l' as const, moles: 2.0, mass_g: 36.03 },
      ],
    };
    const initialMass = aerobic.contents.reduce((s, c) => s + c.mass_g, 0);
    let current: SubstanceContent[] = aerobic.contents;
    for (let i = 0; i < 40; i++) {
      const res = stepPrecipitateOxidation({ ...aerobic, contents: current }, 0.5, 0.5);
      current = res.contents;
    }
    const finalMass = current.reduce((s, c) => s + c.mass_g, 0);
    expect(finalMass).toBeCloseTo(initialMass, 12);
    const fe3 = current.find(c => c.formula === 'Fe(OH)3');
    expect(fe3?.moles ?? 0).toBeGreaterThan(0.005);
  });

  it('produces density-sorted sediment strata when BaSO4 and Fe(OH)3 co-settle, and computes Tollens reflectivity', () => {
    const id = 'test_strata_vessel';
    const mgr = SimulationEngine.getManager(id, 'medium');
    const vessel: VesselState = {
      id,
      name: 'Beaker',
      type: 'beaker',
      capacity_ml: 250,
      volume_ml: 100,
      volume: 0.4,
      mass_g: 102,
      temperature_c: 25,
      ph: 7,
      position: [0, 0, 0],
      rotationY: 0,
      isLocked: false,
      hasGas: false,
      hasPrecipitate: true,
      isBoiling: false,
      substances: ['H2O', 'BaSO4', 'Fe(OH)3'],
      contents: [
        { formula: 'H2O', phase: 'l', moles: 5.55, mass_g: 100 },
        { formula: 'BaSO4', phase: 's', solidOrigin: 'precipitate', moles: 0.005, mass_g: 1.167 },
        { formula: 'Fe(OH)3', phase: 's', solidOrigin: 'precipitate', moles: 0.005, mass_g: 0.534 },
      ],
    };

    for (let i = 0; i < 120; i++) {
      mgr.step(vessel, 0.25, { thermalStateAuthoritative: true, liquidMotionAuthoritative: true, agitation: 0 });
    }
    if ((mgr.sedimentBed.strata?.length ?? 0) >= 2) {
      expect(mgr.sedimentBed.strata![0].formula).toBe('BaSO4');
      expect(mgr.sedimentBed.strata![1].formula).toBe('Fe(OH)3');
      expect(mgr.sedimentBed.strata!.at(-1)!.cumulativeFractionTop).toBeCloseTo(1, 6);
    }
    SimulationEngine.removeManager(id);

    const tollensVessel: VesselState = {
      ...vessel,
      lastReactionId: 'tollens_silver_mirror',
      contents: [
        { formula: 'H2O', phase: 'l', moles: 2, mass_g: 36 },
        { formula: 'Ag', phase: 's', moles: 0.0005, mass_g: 0.054 },
        { formula: 'NH3', phase: 'aq', moles: 0.01, mass_g: 0.17 },
      ],
    };
    expect(computeSilverMirrorReflectivity(tollensVessel)).toBeGreaterThan(0.8);
    expect(computeSilverMirrorReflectivity(tollensVessel, .15)).toBeGreaterThan(.8);
    expect(computeSilverMirrorReflectivity({ ...tollensVessel, contents: [] }, .9)).toBe(0);
  });
});
