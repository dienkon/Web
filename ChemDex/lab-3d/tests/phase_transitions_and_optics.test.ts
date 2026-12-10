import { describe, expect, it } from 'vitest';
import { CylinderGeometry, Euler, Quaternion, Vector3 } from 'three';
import type { SubstanceContent } from '../src/types/chemistry';
import {
  stepHydrateTransitions,
  stepSolidSublimation,
  stepSolventExtraction,
  deliquescenceGlossFactor,
  cryoscopicFreezingPoint_c,
  equilibrateCryoscopicBrine,
} from '../src/science/phaseTransitions';
import { beerLambertBlendHex, multiChromophoreBeerLambertColor } from '../src/science/liquidOptics';
import { submergedSphereVolume, submergedCylinderVolume } from '../src/physical/fluids';
import { compileSolid, clippedSolidVolume } from '../src/science/clippedSolidVolume';
import { evaluateDryWallQuenchShock } from '../src/damage/DamageModel';
import { EFFECT_ATOM_CATALOG, getEffectAtom } from '../src/vfx/catalog';
import { getVesselVisualChannels, clearVesselVisualChannels } from '../src/vfx/visualChannels';
import { METAL_WATER_SPECS } from '../src/components/three/AlkaliWaterPellet';

describe('Phase transitions, solvent extraction, cryoscopy & multi-field optics', () => {
  it('reversibly dehydrates and rehydrates CuSO4·5H2O <=> CuSO4 + 5 H2O with exact mass conservation', () => {
    let contents: SubstanceContent[] = [
      { formula: 'CuSO4·5H2O', phase: 's', moles: 0.01, mass_g: 2.49685 },
    ];
    const initialMass = contents[0].mass_g;

    // Heat dry pentahydrate at 140 °C -> white anhydrous CuSO4 + H2O(g)
    for (let i = 0; i < 30; i++) {
      const patch = stepHydrateTransitions(
        { contents, temperature_c: 140, isSealed: true, volume_ml: 0, capacity_ml: 100 },
        0.5,
      );
      if (patch?.contents) contents = patch.contents as typeof contents;
    }
    expect(contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(initialMass, 12);
    const anhydrous = contents.find(c => c.formula === 'CuSO4' && c.phase === 's');
    expect(anhydrous?.moles ?? 0).toBeGreaterThan(0.008);

    // Cool to 25 °C and condense/add liquid water -> regenerates blue CuSO4·5H2O!
    contents = contents.map(c => (c.formula === 'H2O' ? { ...c, phase: 'l' as const } : c));
    for (let i = 0; i < 30; i++) {
      const patch = stepHydrateTransitions(
        { contents, temperature_c: 25, isSealed: true, volume_ml: 0.9, capacity_ml: 100 },
        0.5,
      );
      if (patch?.contents) contents = patch.contents as typeof contents;
    }
    expect(contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(initialMass, 12);
    const regenerated = contents.find(c => c.formula === 'CuSO4·5H2O' && c.phase === 's');
    expect(regenerated?.moles ?? 0).toBeGreaterThan(0.008);
  });

  it('sublimes I2(s) -> I2(g) above 45 °C and resublimates on cooling while conserving mass', () => {
    let contents: SubstanceContent[] = [{ formula: 'I2', phase: 's', moles: 0.002, mass_g: 0.507618 }];
    const m0 = contents[0].mass_g;

    for (let i = 0; i < 20; i++) {
      const patch = stepSolidSublimation({ contents, temperature_c: 75, volume_ml: 0 }, 0.5);
      if (patch?.contents) contents = patch.contents as typeof contents;
    }
    expect(contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(m0, 12);
    expect(contents.some(c => c.phase === 'g' && c.formula === 'I2' && c.moles > 1e-4)).toBe(true);

    for (let i = 0; i < 25; i++) {
      const patch = stepSolidSublimation({ contents, temperature_c: 20, volume_ml: 0 }, 0.5);
      if (patch?.contents) contents = patch.contents as typeof contents;
    }
    expect(contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(m0, 12);
    expect(contents.find(c => c.phase === 's' && c.formula === 'I2')!.moles).toBeGreaterThan(0.0019);
  });

  it('extracts aqueous I2 into immiscible Hexane following Nernst K_D = 85, coloring organic layer violet', () => {
    let state = {
      volume_ml: 40,
      immiscibleOrganicVolume_ml: 15,
      immiscibleOrganicColor: '#f8fafc',
      liquidColor: '#b45309',
      contents: [
        { formula: 'H2O', phase: 'l' as const, liquidLayer: 'aqueous' as const, moles: 1.388, mass_g: 25 },
        { formula: 'C6H14', phase: 'l' as const, liquidLayer: 'organic' as const, moles: 0.115, mass_g: 9.9 },
        { formula: 'I2', phase: 'aq' as const, liquidLayer: 'aqueous' as const, moles: 0.0001, mass_g: 0.0253809 },
      ],
    };
    const totalMass = state.contents.reduce((s, c) => s + c.mass_g, 0);

    for (let i = 0; i < 15; i++) {
      const patch = stepSolventExtraction(state, 0.4, 0.9);
      if (patch) state = { ...state, ...patch } as typeof state;
    }

    expect(state.contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(totalMass, 12);
    const i2Org = state.contents.find(c => c.formula === 'I2' && c.liquidLayer === 'organic')!;
    const i2Aq = state.contents.find(c => c.formula === 'I2' && c.liquidLayer === 'aqueous')!;
    const concRatio = (i2Org.moles / 0.015) / (i2Aq.moles / 0.025);
    expect(concRatio).toBeCloseTo(85, 0);
    expect(state.immiscibleOrganicColor).not.toBe('#f8fafc');
  });

  it('computes deliquescence sheen, cryoscopic ΔTf, and salt-ice bath cooling below 0 °C', () => {
    expect(deliquescenceGlossFactor('NaOH', { isSealed: false, volume_ml: 0, environment: { relativeHumidity: 0.7 } as any })).toBeGreaterThan(0.8);
    expect(deliquescenceGlossFactor('NaOH', { isSealed: true, volume_ml: 0, environment: { relativeHumidity: 0.7 } as any })).toBe(0);
    expect(deliquescenceGlossFactor('BaSO4', { isSealed: false, volume_ml: 0, environment: { relativeHumidity: 0.7 } as any })).toBe(0);

    const brine = [
      { formula: 'H2O', phase: 'l' as const, moles: 50 / 18.015, mass_g: 50 },
      { formula: 'H2O', phase: 's' as const, moles: 25 / 18.015, mass_g: 25 },
      { formula: 'NaCl', phase: 'aq' as const, moles: 0.15, mass_g: 8.766 },
    ];
    const tf = cryoscopicFreezingPoint_c(brine);
    expect(tf).toBeLessThan(-9.0);
    expect(tf).toBeGreaterThanOrEqual(-21.2);

    const eq = equilibrateCryoscopicBrine({ contents: brine, temperature_c: 0 }, 0)!;
    expect(eq.temperature_c).toBeLessThan(-1.5);
    expect(eq.contents.reduce((s, c) => s + c.mass_g, 0)).toBeCloseTo(83.766, 10);
  });

  it('blends yellow + blue chromophores into emerald green via Beer-Lambert log-transmittance', () => {
    expect(beerLambertBlendHex([{ hex: '#38bdf8', weight: 1 }], 1)).toBe('#38bdf8');
    const green = multiChromophoreBeerLambertColor(
      [
        { formula: 'H2O', phase: 'l', moles: 5.55, mass_g: 100 },
        { formula: 'FeCl3', phase: 'aq', moles: 0.008, mass_g: 1.3 },
        { formula: 'CuSO4', phase: 'aq', moles: 0.01, mass_g: 1.6 },
      ],
      100,
    )!;
    const r = parseInt(green.slice(1, 3), 16);
    const g = parseInt(green.slice(3, 5), 16);
    const b = parseInt(green.slice(5, 7), 16);
    expect(g).toBeGreaterThan(r + 30);
    expect(g).toBeGreaterThan(b + 15);
  });

  it('matches analytical sphere & tilted cylinder submerged volumes against high-res mesh oracle and models dry-wall shock', () => {
    const r = 0.015;
    expect(submergedSphereVolume(r, 0, -r)).toBe(0);
    expect(submergedSphereVolume(r, 0, 0)).toBeCloseTo((2 / 3) * Math.PI * r ** 3, 12);
    expect(submergedSphereVolume(r, 0, r)).toBeCloseTo((4 / 3) * Math.PI * r ** 3, 12);

    const cylGeo = new CylinderGeometry(0.01, 0.01, 0.04, 48);
    const cylSolid = compileSolid(cylGeo);
    cylGeo.dispose();
    const q = new Quaternion().setFromEuler(new Euler(0.45, 0.2, 0.65));
    const n = new Vector3(0, 1, 0).applyQuaternion(q.clone().invert());
    const depth = 0.004;
    const oracle = clippedSolidVolume(cylSolid, [{ normal: n.toArray(), offset: depth }], n.clone().multiplyScalar(depth).toArray());
    const analytic = submergedCylinderVolume(0.01, 0.02, [0, 0, 0], q.toArray() as [number, number, number, number], depth);
    expect(Math.abs(analytic - oracle)).toBeLessThan(Math.PI * 0.01 ** 2 * 0.04 * 0.015);

    const wetSafe = evaluateDryWallQuenchShock(110, 20, 50, 350, 'borosilicate', 42);
    const dryShatter = evaluateDryWallQuenchShock(110, 20, 0, 350, 'borosilicate', 42);
    expect(wetSafe.shattered).toBe(false);
    expect(dryShatter.shattered).toBe(true);
  });

  it('executes live visual channel updates across EffectAtoms, keeps residueStain idempotent, and differentiates Li/K/Ca specs', () => {
    clearVesselVisualChannels();
    const ctx = {
      vesselId: 'v_atom_test',
      position: [0, 0, 0] as [number, number, number],
      dimensions: { radius: 0.04, height: 0.1, liquidY: 0.04, mouthY: 0.1 },
      timeScale: 1,
      seed: 7,
    };
    const ledger = {
      reactionProgress: 0.5,
      time_s: 4,
      temperature_c: 30,
      pressure_atm: 1,
      pH: 7,
      turbidity: 0.6,
      liquidColor: '#f8fafc',
      gasHoldup: 0,
      foam_ml: 0,
      speciesAmounts: {},
      speciesRates: {},
      heatRate_W: 0,
    };

    const crossAtom = getEffectAtom('thiosulfateCrossDisappear')!;
    const hCross = crossAtom.mount(ctx, { disappearanceTime_s: 16, hazeColor: '#fef9c3' });
    crossAtom.update(hCross, 0.2, ledger);
    expect(getVesselVisualChannels('v_atom_test').disappearingCrossActive).toBe(true);
    expect(getVesselVisualChannels('v_atom_test').disappearingCrossContrast).toBeLessThan(0.2);
    crossAtom.dispose(hCross);

    const stainAtom = getEffectAtom('residueStain')!;
    const hStain = stainAtom.mount(ctx, { stainColor: '#451a03', opacity: 0.9, ringThickness_mm: 2 });
    const patch: { residues?: Array<{ where: string; kind: string; color: string; amount: number }> } = {};
    for (let i = 0; i < 10; i++) {
      stainAtom.update(hStain, 0.1, ledger);
      stainAtom.writeBack?.(hStain, patch);
    }
    expect(patch.residues).toHaveLength(1);
    stainAtom.dispose(hStain);

    expect(EFFECT_ATOM_CATALOG.length).toBeGreaterThanOrEqual(170);
    expect(METAL_WATER_SPECS.Li.sinks).toBe(false);
    expect(METAL_WATER_SPECS.Li.autoIgnites).toBe(false);
    expect(METAL_WATER_SPECS.K.autoIgnites).toBe(true);
    expect(METAL_WATER_SPECS.Ca.sinks).toBe(true);
    clearVesselVisualChannels();
  });
});
