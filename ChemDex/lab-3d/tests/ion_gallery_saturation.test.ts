import { expect, describe, it } from 'vitest';
import { AutoExperiment } from '../src/vfx/autoplay/AutoExperiment';
import { ION_GALLERY } from '../src/vfx/programs/library';
import { createStudioSample, planStudioProgram } from '../src/engine/studioProgram';
import { applyProgramToLedger } from '../src/engine/ledger';
import { galleryExtent, gallerySaturation } from '../src/science/gallerySaturation';
import { ReactionProgramSchema } from '../src/shared/programSchema';

function sample(id: string) {
  const e = new AutoExperiment(id, false);
  return { p: e.program, v: createStudioSample(e.program, e.sample) };
}

describe('ion comparison', () => {
  it('keeps the measured stock ratio across the two charges in every comparison', () => {
    for (const p of ION_GALLERY) {
      const e = new AutoExperiment(p.id, false);
      expect(ReactionProgramSchema.parse(p).chemistry.ionPair).toEqual(p.chemistry.ionPair);
      const [small, large] = e.donors.slice(-2);
      expect(small.doseMode, p.id).toBe('dropper');
      expect(large.row.formula, p.id).toBe(small.row.formula);
      expect(small.row.moles / small.solutionVolume_ml).toBeCloseTo(large.row.moles / large.solutionVolume_ml, 10);
      const { v } = sample(p.id);
      expect(e.donors.reduce((sum, d) => sum + d.totalMass_g, 0), p.id).toBeCloseTo(v.mass_g, 10);
      expect(e.donors.flatMap(d => d.components).filter(c => c.formula === 'H2O').reduce((sum,c) => sum + c.mass_g, 0))
        .toBeCloseTo(v.contents.find(c => c.formula === 'H2O')!.mass_g, 10);
    }
  }, 30000);

  it('respects Ksp at the endpoint and keeps model scope explicit', () => {
    const covered = new Set<string>();
    for (const p of ION_GALLERY) {
      const { v } = sample(p.id);
      const state = gallerySaturation(p, v.contents, v.volume_ml);
      expect(state, p.id).not.toBeNull();
      if (!state) throw Error(p.id);
      if (state.ph !== null) {
        expect(Math.abs(state.residual_M!), p.id).toBeLessThan(1e-10);
        expect(state.cation_M, p.id).toBeLessThanOrEqual(state.totalMetal_M);
      }
      covered.add(p.chemistry.species[2].formula);
      const patch = applyProgramToLedger(p, v, 1);
      const end = gallerySaturation(p, patch.contents!, v.volume_ml)!;
      expect(state.q, p.id).toBeGreaterThan(state.ksp);
      if (end.belowResolution) {
        expect(['Ag2S','CuS'], p.id).toContain(p.chemistry.species[2].formula);
        expect(Math.min(end.leftExtent,end.rightExtent)).toBeLessThanOrEqual(1e-12);
      } else expect(end.q / end.ksp, p.id).toBeCloseTo(1, 5);
      expect(patch.precipitateAmount_g, p.id).toBeGreaterThan(0);
      expect(patch.contents!.reduce((sum,c) => sum + c.mass_g, 0), p.id).toBeCloseTo(v.mass_g, 5);
    }
    expect(covered.size).toBe(36);
    const { p, v } = sample('cuso4_naoh');
    expect(galleryExtent(p, v.contents, v.volume_ml)).toBeNull();
  });

  it('counts both chloride ions and all three sulfates per formula unit', () => {
    for (const [id, formula, ions] of [['ion_agno3_cacl2', 'CaCl2', 2], ['ion_bacl2_al2so43', 'Al2(SO4)3', 3]] as const) {
      const { p, v } = sample(id);
      const state = gallerySaturation(p, v.contents, v.volume_ml)!;
      expect(state.anion_M).toBeCloseTo(v.contents.find(c => c.formula === formula)!.moles * ions * 1000 / v.volume_ml, 10);
    }
  });

  it('distinguishes diluted BaF2 from the saturated mixture and ignores filtered material', () => {
    const { p, v } = sample('ion_bacl2_naf');
    const dilute = { ...v, volume_ml: 1000 };
    const point = gallerySaturation(p, dilute.contents, dilute.volume_ml)!;
    expect(point.q).toBeCloseTo(point.cation_M * point.anion_M ** 2, 14);
    expect(point.q).toBeLessThan(point.ksp);
    expect(planStudioProgram(p, dilute, 'vi').kinetics).toBeNull();
    expect(applyProgramToLedger(p, dilute, 1).precipitateAmount_g ?? 0).toBe(0);
    expect(galleryExtent(p, v.contents.map(c => c.formula === 'NaF' ? { ...c, location: 'filter' as const } : c), v.volume_ml)).toBe(0);
  });

  it('preserves spectator tint while the same white solid settles', () => {
    const colors = ['na2so4', 'cuso4', 'feso4', 'niso4', 'mnso4', 'fe2so43'].map(salt => {
      const { p, v } = sample('ion_bano32_' + salt);
      const patch = applyProgramToLedger(p, v, 1);
      expect(patch.precipitateSubstance).toBe('BaSO4');
      return patch.liquidColor;
    });
    expect(new Set(colors).size).toBe(colors.length);
  });

  it('waits for supersaturation, records the first dose and leaves a finite residue', () => {
    const e = new AutoExperiment('ion_srcl2_k2cro4', false);
    let sawFirstDrop = false;
    for (let i = 0; i < 600 && e.phase !== 'complete'; i++) {
      e.tick(.1);
      // At 0.05 mL the preset is undersaturated. Four drops deliver
      // 0.20 mL, which already exceeds the threshold before the bulk pour.
      if (e.donors.at(-2)!.fraction === .25) {
        expect(e.sample.precipitateAmount_g ?? 0).toBe(0);
        sawFirstDrop = true;
      }
    }
    expect(sawFirstDrop).toBe(true);
    expect(e.error).toBeNull();
    expect(e.trace.firstContact!.q).toBeLessThan(e.trace.firstContact!.ksp);
    expect(e.trace.drops.map(d => d.volume_ml.toFixed(2))).toEqual(['0.05','0.10','0.15','0.20']);
    expect(e.trace.drops.map(d => d.ratio! > 1)).toEqual([false, false, true, true]);
    expect(e.trace.drops.map(d => d.solid_g! > 0)).toEqual([false, false, true, true]);
    expect(e.trace.firstDoseMass_g).toEqual(e.trace.drops.at(-1)!.solid_g);
    expect(e.trace.firstDoseMass_g).toBeGreaterThan(0);
    expect(e.sample.precipitateAmount_g).toBeGreaterThan(e.trace.firstDoseMass_g!);
    expect(e.trace.events.find(event => event.text.includes('Xuất hiện SrCrO4'))).toBeDefined();
    expect(e.phase).toBe('complete');
  }, 60000);
});

describe('free ions in mixed solution at 25 °C', () => {
  it.each(['ion_cacl2_k2co3', 'ion_cocl2_na2c2o4', 'ion_fecl2_na2s'])('accounts for protonated anions in %s', id => {
    const { p,v } = sample(id);
    const point = gallerySaturation(p,v.contents,v.volume_ml)!;
    expect(point.anion_M).toBeLessThan(point.totalBase_M);
    expect(point.ph).toBeGreaterThan(0);
    expect(point.q).toBeCloseTo(point.cation_M * point.anion_M, 10);
  });
  it('distinguishes bound hydroxide from analytical alkali', () => {
    const { p,v } = sample('ion_fecl3_koh');
    const before = gallerySaturation(p,v.contents.filter(c => c.formula !== 'KOH'),v.volume_ml)!;
    expect(before.ph).toBeLessThan(4);
    expect(before.cation_M).toBeLessThan(before.totalMetal_M);
    expect(before.anion_M).toBeGreaterThan(0);
    expect(galleryExtent(p,v.contents.filter(c => c.formula !== 'KOH'),v.volume_ml)).toBe(0);
    const after = gallerySaturation(p,v.contents,v.volume_ml)!;
    expect(after.ph).toBeGreaterThan(before.ph!);
    expect(after.anion_M).toBeLessThan(after.totalBase_M);
    expect(after.anion_M).toBeCloseTo(10 ** (after.ph! - 14), 10);
  });
});
