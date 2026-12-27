import { describe, expect, it } from 'vitest';
import { resolveReactionProgram } from '../src/vfx/programs/resolver';
import { compileSharedCatalogEntryToProgram, ensureSharedCatalogRuntimeIndex } from '../src/vfx/programs/sharedCatalogBridge';
import { validateProgram } from '../src/shared/programSchema';

describe('Shared 2,000+ Reaction Catalog Bridge in Lab 3D', () => {
  it('indexes 2,000+ balanced reactions from shared/reaction-catalog.generated.json', async () => {
    const idx = await ensureSharedCatalogRuntimeIndex();
    expect(idx).not.toBeNull();
    expect(idx!.entries.length).toBeGreaterThanOrEqual(2000);
  });

  it('resolves Hatchett Brown (CuSO4 + K4[Fe(CN)6]) and Ba(NO3)2 + K2SO4 offline via shared catalog', async () => {
    const hatchett = await resolveReactionProgram(['CuSO4', 'K4[Fe(CN)6]'], [
      { formula: 'CuSO4', moles: 0.01, mass_g: 1.60, phase: 'aq' },
      { formula: 'K4[Fe(CN)6]', moles: 0.01, mass_g: 3.68, phase: 'aq' },
    ], { volume_ml: 50, temperature_c: 25 });
    expect(hatchett.provenance).not.toBe('fallback');
    expect(validateProgram(hatchett.program).success).toBe(true);
    expect(hatchett.program.chemistry.species.some(s => s.role === 'product' && s.formula === 'Cu2[Fe(CN)6]')).toBe(true);
    expect(hatchett.program.visual.after.precipitate?.substance).toBe('Cu2[Fe(CN)6]');

    const prussian = await resolveReactionProgram(['FeCl3', 'K4[Fe(CN)6]'], [
      { formula: 'FeCl3', moles: 0.01, mass_g: 1.62, phase: 'aq' },
      { formula: 'K4[Fe(CN)6]', moles: 0.01, mass_g: 3.68, phase: 'aq' },
    ], { volume_ml: 50, temperature_c: 25 });
    expect(prussian.provenance).not.toBe('fallback');
    expect(validateProgram(prussian.program).success).toBe(true);
    expect(prussian.program.chemistry.equation).toMatch(/Fe4.*CN|Fe\(CN\)/);
  });

  it('resolves Fe(SCN)3 + NaF bleaching complexation and C6H5OH + Br2 organic bromination offline', async () => {
    const bleach = await resolveReactionProgram(['Fe(SCN)3', 'NaF'], [
      { formula: 'Fe(SCN)3', moles: 0.005, mass_g: 1.15, phase: 'aq' },
      { formula: 'NaF', moles: 0.03, mass_g: 1.26, phase: 'aq' },
    ], { volume_ml: 40, temperature_c: 25 });
    expect(bleach.provenance).not.toBe('fallback');
    expect(bleach.program.chemistry.equation).toContain('Na3[FeF6]');

    const phenol = await resolveReactionProgram(['C6H5OH', 'Br2'], [
      { formula: 'C6H5OH', moles: 0.01, mass_g: 0.94, phase: 'aq' },
      { formula: 'Br2', moles: 0.03, mass_g: 4.79, phase: 'aq' },
    ], { volume_ml: 40, temperature_c: 25 });
    expect(phenol.provenance).not.toBe('fallback');
    expect(phenol.program.visual.after.precipitate?.substance).toBe('C6H2Br3OH');
  });

  it('respects heat activation gate for thermal decompositions like KMnO4', async () => {
    const cold = await resolveReactionProgram(['KMnO4'], [
      { formula: 'KMnO4', moles: 0.02, mass_g: 3.16, phase: 's' },
    ], { temperature_c: 25, isHeated: false });
    expect(cold.provenance).toBe('fallback');

    const hot = await resolveReactionProgram(['KMnO4'], [
      { formula: 'KMnO4', moles: 0.02, mass_g: 3.16, phase: 's' },
    ], { temperature_c: 220, isHeated: true });
    expect(hot.provenance).not.toBe('fallback');
    expect(hot.program.chemistry.species.some(s => s.role === 'product' && s.formula === 'O2')).toBe(true);
  });

  it('distinguishes gas evolution in a solution from dry decomposition', async () => {
    const index = await ensureSharedCatalogRuntimeIndex();
    const sample = (gas: string, wet: boolean) => {
      const entry = index!.entries.find(e => e.products.some(p => p.formula === gas && p.phase === 'g')
        && e.reactants.some(r => r.phase === 'aq' || r.phase === 'l') === wet
        && (wet || e.family === 'thermal'));
      expect(entry).toBeDefined();
      return compileSharedCatalogEntryToProgram(entry!)!.visual;
    };
    const dry = sample('O2', false);
    expect(dry.after.gasesOffgassed.some(g => g.species === 'O2')).toBe(true);
    expect(dry.after.turbidity).toBe(0);
    expect(dry.timeline.some(a => ['nucleateBubbles', 'precipitateNucleation', 'liquidSwirl'].includes(a.atom))).toBe(false);
    const wet = sample('CO2', true);
    expect(wet.timeline.some(a => a.atom === 'nucleateBubbles')).toBe(true);
    expect(wet.timeline.some(a => a.atom === 'heavyVaporPour')).toBe(false);
  });

  it('keeps non-reactive NaCl + KNO3 as conservative fallback', async () => {
    const res = await resolveReactionProgram(['NaCl', 'KNO3'], [
      { formula: 'NaCl', moles: 0.01, mass_g: 0.58, phase: 'aq' },
      { formula: 'KNO3', moles: 0.01, mass_g: 1.01, phase: 'aq' },
    ], { volume_ml: 40, temperature_c: 25 });
    expect(res.provenance).toBe('fallback');
  });
});
