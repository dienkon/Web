import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ALL_HANDCRAFTED_PROGRAMS, getProgramById } from '../src/vfx/programs/library/index';
import { DETERMINISTIC_REACTIONS } from '../src/engine/chemistryEngine';
import { getReactionVfxRecipe } from '../src/vfx/recipes/reactionVfx';
import { getEquationVisualProfile } from '../src/vfx/equationVisualProfiles';
import {
  computeSubstanceOpticalSignature,
  resolveContactPlumeColor,
  resolveReactionAcousticStyle,
} from '../src/vfx/substanceReactionEffects';
import { identifySpecies, sameMolecularFormula } from '../src/science/speciesIdentity';
import { computeMolarMass, parseChemicalFormula } from '../src/engine/ledger';
import { compactPrecipitateParcels, parcelNumberWeight } from '../src/science/precipitateParcels';
import { particleResponseFactors, particleResponseFactorsInto } from '../src/science/particleSettling';
import type { VesselState } from '../src/types/chemistry';
import type { PhysicalPrecipitateParticle } from '../src/simulation/core/SimulationTypes';

function makeVessel(overrides: Partial<VesselState> = {}): VesselState {
  return {
    id: 'eq_test_vessel',
    name: 'Test Beaker',
    type: 'beaker',
    position: [0, 0, 0],
    rotationY: 0,
    isLocked: false,
    volume: 0.4,
    volume_ml: 100,
    capacity_ml: 250,
    mass_g: 100,
    temperature_c: 25,
    ph: 7,
    hasPrecipitate: false,
    isBoiling: false,
    hasGas: false,
    isSealed: false,
    substances: ['H2O'],
    contents: [{ formula: 'H2O', moles: 5.55, mass_g: 100, phase: 'l' }],
    ...overrides,
  };
}

describe('Per-Equation Handcrafted Visual Profile 100% Coverage', () => {
  it('provides a handcrafted EquationVisualProfile for every single handcrafted ReactionProgram (all 149)', () => {
    expect(ALL_HANDCRAFTED_PROGRAMS.length).toBeGreaterThanOrEqual(149);
    const missing: string[] = [];
    for (const prog of ALL_HANDCRAFTED_PROGRAMS) {
      const profile = getEquationVisualProfile(prog.id);
      if (!profile) {
        missing.push(prog.id);
        continue;
      }
      const hasAnyVisualChannel = Boolean(
        (profile.schlieren ?? 0) > 0 ||
        (profile.tyndall ?? 0) > 0 ||
        profile.wave ||
        profile.plume ||
        profile.glint ||
        profile.effervescence ||
        profile.bottomLeaching ||
        profile.phaseInterface ||
        profile.meniscusOxidation ||
        (profile.wallCondensation ?? 0) > 0 ||
        profile.wallSublimate ||
        profile.blackbody
      );
      expect(hasAnyVisualChannel, `Program ${prog.id} profile must define at least one optical/visual effect`).toBe(true);
    }
    expect(missing).toEqual([]);
  });

  it('provides a handcrafted EquationVisualProfile for every single deterministic chemistry engine reaction', () => {
    const missing = DETERMINISTIC_REACTIONS
      .filter(r => !getEquationVisualProfile(r.id))
      .map(r => r.id);
    expect(missing).toEqual([]);
  });

  it('drives distinct micro-VFX signatures: bottom leaching, phase interfaces, meniscus oxidation, and crystal habits', () => {
    // 1. Bottom solid leaching plume on CuO + HCl -> turquoise CuCl2
    const cuoSig = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'cuo_hcl' }),
      { reactionId: 'cuo_hcl', progress: 0.45 },
    );
    expect(cuoSig.bottomLeaching.active).toBe(true);
    expect(cuoSig.bottomLeaching.color).toBe('#0d9488');
    expect(cuoSig.plumeRibbons.style).toBe('leaching_rise');

    // 2. Air-interface meniscus oxidation on Fe(OH)2 (active when open, suppressed when sealed)
    const feoh2Open = computeSubstanceOpticalSignature(
      makeVessel({ hasPrecipitate: true, isSealed: false, lastReactionId: 'feso4_naoh' }),
      { reactionId: 'feso4_naoh', progress: 0.7 },
    );
    expect(feoh2Open.meniscusOxidation.active).toBe(true);
    expect(feoh2Open.meniscusOxidation.color).toBe('#9a3412');

    const feoh2Sealed = computeSubstanceOpticalSignature(
      makeVessel({ hasPrecipitate: true, isSealed: true, lastReactionId: 'feso4_naoh' }),
      { reactionId: 'feso4_naoh', progress: 0.7 },
    );
    expect(feoh2Sealed.meniscusOxidation.active).toBe(false);

    // 3. Organic liquid-liquid phase interface (forming on esterification, homogenizing on saponification, clearing on phenol+NaOH)
    const esterSig = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'ethyl_acetate_synthesis' }),
      { reactionId: 'ethyl_acetate_synthesis', progress: 0.65 },
    );
    expect(esterSig.phaseInterface.active).toBe(true);
    expect(esterSig.phaseInterface.mode).toBe('forming');

    const saponSig = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'ethyl_acetate_saponification' }),
      { reactionId: 'ethyl_acetate_saponification', progress: 0.35 },
    );
    expect(saponSig.phaseInterface.active).toBe(true);
    expect(saponSig.phaseInterface.mode).toBe('homogenizing');

    const phenolNaohSig = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'phenol_naoh' }),
      { reactionId: 'phenol_naoh', progress: 0.4 },
    );
    expect(phenolNaohSig.phaseInterface.active).toBe(true);
    expect(phenolNaohSig.phaseInterface.mode).toBe('clearing');

    // 4. Crystal habits: silver needles (Cu+AgNO3), silky flakes (Phenol+Br2), matte oxide particles in the glucose study
    const agTreeSig = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'cu_agno3' }),
      { reactionId: 'cu_agno3', progress: 0.5 },
    );
    expect(agTreeSig.crystalGlint.active).toBe(true);
    expect(agTreeSig.crystalGlint.habit).toBe('silver_needle');
    expect(agTreeSig.bottomLeaching.color).toBe('#0284c7');

    const phenolBrSig = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'phenol_bromine' }),
      { reactionId: 'phenol_bromine', progress: 0.55 },
    );
    expect(phenolBrSig.crystalGlint.active).toBe(true);
    expect(phenolBrSig.crystalGlint.habit).toBe('silky_flake');

    for (const reactionId of ['glucose_cuoh2_hot', 'glucose_complex_alkaline']) {
      const kinetics = { reactionId, progress: 0.45 };
      const v = makeVessel({ lastReactionId: reactionId });
      expect(computeSubstanceOpticalSignature(v, kinetics).plumeRibbons.active).toBe(false);
      v.contents.push({ formula: 'Cu2O', phase: 's', mass_g: 0.0286, moles: 0.0002 });
      const oxide = computeSubstanceOpticalSignature(v, kinetics);
      expect(oxide.channels.reactionFrontWave).toBe(0);
      expect(oxide.crystalGlint.active).toBe(false);
      expect(oxide.plumeRibbons.active).toBe(true);
      expect(oxide.plumeRibbons.color).toBe('#b84326');
    }
  });

  it('enriches key program timelines including thiosulfate disappearing cross and silver halide photodarkening', () => {
    const thio = getProgramById('thiosulfate_acid_clock')!;
    expect(thio.visual.timeline.some(a => a.atom === 'thiosulfateCrossDisappear')).toBe(true);
    expect(thio.visual.timeline.some(a => a.atom === 'colloidalSulfurHaze')).toBe(true);

    const agcl = getProgramById('agno3_nacl')!;
    expect(agcl.visual.timeline.some(a => a.atom === 'curdyClumps')).toBe(true);

    const i2Sub = getProgramById('i2_sublimation')!;
    expect(i2Sub.visual.timeline.some(a => a.atom === 'sublimation')).toBe(true);
  });

  it('resolves expanded nascent contact plume colors and equation acoustics accurately', () => {
    const cocl2Vessel = makeVessel({
      substances: ['CoCl2', 'H2O'],
      contents: [{ formula: 'CoCl2', moles: 0.01, mass_g: 1.3, phase: 'aq' }],
    });
    expect(resolveContactPlumeColor('HCl', cocl2Vessel)).toBe('#1d4ed8');

    const dichromateVessel = makeVessel({
      substances: ['K2Cr2O7', 'H2O'],
      contents: [{ formula: 'K2Cr2O7', moles: 0.01, mass_g: 2.94, phase: 'aq' }],
    });
    expect(resolveContactPlumeColor('FeSO4', dichromateVessel)).toBe('#059669');

    const iodineVessel = makeVessel({
      substances: ['I2', 'H2O'],
      contents: [{ formula: 'I2', moles: 0.005, mass_g: 1.27, phase: 'aq' }],
    });
    expect(resolveContactPlumeColor('Na2S2O3', iodineVessel)).toBe('#f8fafc');

    expect(resolveReactionAcousticStyle(makeVessel(), 'cac2_h2o', true, true)).toBe('vigorous_mg');
    expect(resolveReactionAcousticStyle(makeVessel(), 'cocl2_hcl', false, false)).toBe('complex_swirl');
    expect(resolveReactionAcousticStyle(makeVessel(), 'h2so4_dilution', false, false)).toBe('acid_dilution_hiss');
  });
});

describe('CPU Memoization & Parcel Compaction Invariants', () => {
  it('memoizes identifySpecies, parseChemicalFormula, and computeMolarMass safely without cache mutation', () => {
    const a = identifySpecies('CuSO4·5H2O(s)');
    const b = identifySpecies('CuSO4·5H2O(s)');
    expect(a).toBe(b);
    expect(a.formula).toBe('CuSO4·5H2O');
    expect(a.phase).toBe('s');
    expect(sameMolecularFormula('Cu(NO₃)₂(aq)', 'Cu(NO3)2')).toBe(true);

    const atoms1 = parseChemicalFormula('CuSO4·5H2O');
    atoms1.Cu = 999; // Mutating caller's copy must NOT poison internal cache
    const atoms2 = parseChemicalFormula('CuSO4·5H2O');
    expect(atoms2.Cu).toBe(1);
    expect(atoms2.O).toBe(9);
    expect(atoms2.H).toBe(10);

    expect(computeMolarMass('H2O')).toBeCloseTo(18.015, 2);
    expect(computeMolarMass('BaSO4')).toBeCloseTo(233.38, 1);
  });

  it('compactPrecipitateParcels preserves total mass, momentum, and compact number weight exactly', () => {
    const particles: PhysicalPrecipitateParticle[] = Array.from({ length: 200 }, (_, i) => ({
      id: i + 1,
      x: ((i * 37) % 100) / 500 - 0.1,
      y: 0.1 + ((i * 53) % 100) / 500,
      z: ((i * 71) % 100) / 500 - 0.1,
      radius: 0.005,
      primaryDisplayRadius_scene: 0.005,
      mass_ug: 10 + (i % 7),
      density: 4500,
      vx: 0.01 * ((i % 5) - 2),
      vy: -0.02,
      vz: 0.01 * ((i % 3) - 1),
      sedimentationSpeed: 0.02,
      physicalRadius_m: (i % 2 === 0 ? 1.5 : 2.5) * 1e-6,
      aggregationLevel: 1,
      brownianSeed: i,
      opacity: 0.9,
      age: 0.1 * i,
      tumblePhase: 0,
      settled: false,
    }));

    const massBefore = particles.reduce((s, p) => s + p.mass_ug, 0);
    const momXBefore = particles.reduce((s, p) => s + p.mass_ug * p.vx, 0);
    const numBefore = particles.reduce((s, p) => s + parcelNumberWeight(p, 1.5e-6), 0);

    compactPrecipitateParcels(particles, 128, () => {});

    expect(particles.length).toBe(128);
    const massAfter = particles.reduce((s, p) => s + p.mass_ug, 0);
    const momXAfter = particles.reduce((s, p) => s + p.mass_ug * p.vx, 0);
    const numAfter = particles.reduce((s, p) => s + parcelNumberWeight(p, 1.5e-6), 0);

    expect(massAfter).toBeCloseTo(massBefore, 8);
    expect(momXAfter).toBeCloseTo(momXBefore, 8);
    expect(numAfter).toBeCloseTo(numBefore, 4);
  });

  it('provides non-null VFX recipes for all deterministic reactions except explicitly null nh3_hcl_aqueous', () => {
    const nullIds = DETERMINISTIC_REACTIONS
      .filter(r => getReactionVfxRecipe(r.id) === null)
      .map(r => r.id);
    expect(nullIds).toEqual(['nh3_hcl_aqueous']);
  });

  it('gives rich multi-stage timelines (>= 2 atoms) to virtually all 149 programs while respecting minimal scientific exceptions', () => {
    const singleAtom = ALL_HANDCRAFTED_PROGRAMS
      .filter(p => p.visual.timeline.length < 2)
      .map(p => p.id);
    // Only na_h2o (conditional ignition) and iodine_clock (no unconditional beerLambertFade) stay single-atom
    expect(singleAtom.sort()).toEqual(['iodine_clock', 'na_h2o']);
  });

  it('keeps zero NOISE_GLSL / snoise(vec3) imports in runtime 3D shaders to prevent ANGLE/D3D11 frame hitches', () => {
    const shaderFiles = [
      'src/vfx/SharedVesselTransientEffects.tsx',
      'src/components/three/DissolutionPlumeLayer.tsx',
      'src/components/three/SilverMirrorLayer.tsx',
      'src/components/three/Vessels.tsx',
      'src/vfx/materials/liquid.tsx',
      'src/vfx/materials/liquidSurfaceShader.ts',
      'src/vfx/materials/flame.tsx',
      'src/vfx/materials/flameShader.ts',
      'src/vfx/materials/iceAppearance.ts',
    ];
    for (const rel of shaderFiles) {
      const content = readFileSync(rel, 'utf8');
      expect(/\bNOISE_GLSL\b/.test(content), `${rel} must not import/inject NOISE_GLSL`).toBe(false);
      expect(/\bsnoise\s*\(/.test(content), `${rel} must not call snoise()`).toBe(false);
    }
  });

  it('particleResponseFactorsInto matches particleResponseFactors bit-for-bit across all drag regimes', () => {
    const out = { relaxation: 0, initialTime_s: 0, targetTime_s: 0 };
    const cases: Array<[number, number]> = [
      [1 / 120, 1e-6],
      [1 / 120, 1e-3],
      [1 / 120, 0.02],
      [1 / 120, 100],
      [0, 0.01],
      [1 / 120, 0],
    ];
    for (const [dt, tau] of cases) {
      const ref = particleResponseFactors(dt, tau);
      particleResponseFactorsInto(dt, tau, out);
      expect(out.relaxation).toBe(ref.relaxation);
      expect(out.initialTime_s).toBe(ref.initialTime_s);
      expect(out.targetTime_s).toBe(ref.targetTime_s);
    }
  });
});
