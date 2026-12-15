import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  allMetalDepositSpecs,
  resolveMetalDepositSpec,
  type MetalDepositHabit,
} from '../src/science/metalDepositMorphology';
import { buildMetalDepositHabitGeometry } from '../src/simulation/render/precipitateGeometry';
import { geometryVolume } from '../src/science/stockSolidGeometry';
import { metalSurfaceAppearances } from '../src/science/metalSurfaceAppearance';
import { appendMetalDeposit } from '../src/science/metalDeposition';
import { computeMolarMass } from '../src/engine/ledger';
import { getPrecipitateProfile } from '../src/simulation/core/SimulationConfig';
import { computeSubstanceOpticalSignature } from '../src/vfx/substanceReactionEffects';
import { lookupReactionScienceDetail } from '../src/data/reactionScienceData';
import type { VesselState } from '../src/types/chemistry';

const ALL_10_HABITS: readonly MetalDepositHabit[] = [
  'conformal_satin_film',
  'nodular_crust',
  'globular_rosette',
  'spongy_moss',
  'coral_sponge',
  'dark_sponge_powder',
  'acicular_dendrite',
  'velvet_moss_dendrite',
  'feathery_bush_dendrite',
  'laminar_fern_plate',
];

function makeVessel(overrides: Partial<VesselState> = {}): VesselState {
  return {
    id: 'morph_test',
    name: 'Morphology Test Beaker',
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
    hasPrecipitate: false,
    isBoiling: false,
    substances: ['H2O'],
    contents: [{ formula: 'H2O', phase: 'l', moles: 5.55, mass_g: 100 }],
    ...overrides,
  };
}

describe('Per-reaction real electrochemical metal crystallization & deposition morphology', () => {
  it('differentiates all 15 metal displacement reactions scientifically instead of lumping by product metal', () => {
    expect(allMetalDepositSpecs().length).toBe(15);

    // Copper family: Fe+CuSO4 (conformal satin film) != Fe+CuCl2 (nodular crust) != Zn+CuSO4 (dark spongy moss) != Al+CuSO4 (localized globular) != Al+CuCl2 (coral sponge) != Mg+CuSO4 (dark soot powder)
    const feCuSO4 = resolveMetalDepositSpec('Cu', 'fe_cuso4', 'Fe');
    const feCuCl2 = resolveMetalDepositSpec('Cu', 'fe_cucl2', 'Fe');
    const znCuSO4 = resolveMetalDepositSpec('Cu', 'zn_cuso4', 'Zn');
    const alCuSO4 = resolveMetalDepositSpec('Cu', 'al_cuso4', 'Al');
    const alCuCl2 = resolveMetalDepositSpec('Cu', 'al_cucl2', 'Al');
    const mgCuSO4 = resolveMetalDepositSpec('Cu', 'mg_cuso4', 'Mg');

    expect(feCuSO4.habit).toBe('conformal_satin_film');
    expect(feCuSO4.hasConformalSheath).toBe(true);
    expect(feCuCl2.habit).toBe('nodular_crust');
    expect(feCuCl2.aggregateRoughness).toBeGreaterThan(feCuSO4.aggregateRoughness);
    expect(znCuSO4.habit).toBe('spongy_moss');
    expect(new THREE.Color(znCuSO4.aggregateColorFresh).getHSL({ h: 0, s: 0, l: 0 }).l)
      .toBeLessThan(new THREE.Color(feCuSO4.aggregateColorFresh).getHSL({ h: 0, s: 0, l: 0 }).l);
    expect(alCuSO4.habit).toBe('globular_rosette');
    expect(alCuSO4.hasConformalSheath).toBe(false); // Al2O3 prevents continuous uniform film in SO4^2-
    expect(alCuCl2.habit).toBe('coral_sponge');
    expect(mgCuSO4.habit).toBe('dark_sponge_powder');

    // Silver family: Cu+AgNO3 (bright 60° acicular tree) != Fe+AgNO3 (velvet grey moss) != Zn+AgNO3 (feathery bush) != Mg/Al+AgNO3 (dark matte sponge powder)
    const cuAg = resolveMetalDepositSpec('Ag', 'cu_agno3', 'Cu');
    const feAg = resolveMetalDepositSpec('Ag', 'fe_agno3', 'Fe');
    const znAg = resolveMetalDepositSpec('Ag', 'zn_agno3', 'Zn');
    const alAg = resolveMetalDepositSpec('Ag', 'al_agno3', 'Al');
    const mgAg = resolveMetalDepositSpec('Ag', 'mg_agno3', 'Mg');

    expect(cuAg.habit).toBe('acicular_dendrite');
    expect(cuAg.hasConformalSheath).toBe(false);
    expect(feAg.habit).toBe('velvet_moss_dendrite');
    expect(feAg.aggregateRoughness).toBeGreaterThan(cuAg.aggregateRoughness);
    expect(znAg.habit).toBe('feathery_bush_dendrite');
    expect(alAg.habit).toBe('dark_sponge_powder');
    expect(mgAg.habit).toBe('dark_sponge_powder');
    expect(mgAg.aggregateMetalness).toBeLessThan(cuAg.aggregateMetalness);

    // Lead Tree (Arbor Saturni): flat broad laminar metallic fern blades, NOT silver needles!
    const znPb = resolveMetalDepositSpec('Pb', 'zn_pbno32', 'Zn');
    expect(znPb.habit).toBe('laminar_fern_plate');
    expect(znPb.hasConformalSheath).toBe(false);
    expect(resolveMetalDepositSpec('Pb', 'zn+pb(no3)2', 'Zn').habit).toBe('laminar_fern_plate');

    // Iron family: Zn+FeSO4 (slow dull charcoal conformal film) != Mg+FeSO4 (vigorous dark black powder)
    const znFe = resolveMetalDepositSpec('Fe', 'zn_feso4', 'Zn');
    const mgFe = resolveMetalDepositSpec('Fe', 'mg_feso4', 'Mg');
    expect(znFe.habit).toBe('conformal_satin_film');
    expect(mgFe.habit).toBe('dark_sponge_powder');
  });

  it('builds closed-manifold, flush-seated (minY=0), unit-ball-bounded geometries for all 10 habits with reduced < full triangle budgets', () => {
    const triCount = (g: THREE.BufferGeometry) =>
      (g.index?.count ?? g.getAttribute('position').count) / 3;

    for (const habit of ALL_10_HABITS) {
      const full = buildMetalDepositHabitGeometry(habit, false);
      const reduced = buildMetalDepositHabitGeometry(habit, true);

      expect(triCount(reduced), `${habit} reduced < full tris`).toBeLessThan(triCount(full));

      for (const [label, geom] of [['full', full], ['reduced', reduced]] as const) {
        const vol = geometryVolume(geom);
        expect(vol, `${habit} (${label}) closed volume > 0`).toBeGreaterThan(1e-4);

        const pos = geom.getAttribute('position');
        let minY = Infinity;
        let maxR = 0;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          if (y < minY) minY = y;
          const r = Math.hypot(x, y, z);
          if (r > maxR) maxR = r;
        }
        expect(minY, `${habit} (${label}) flush seated at y=0`).toBeCloseTo(0, 5);
        expect(maxR, `${habit} (${label}) fits inside unit ball`).toBeLessThanOrEqual(1.00001);
        geom.dispose();
      }
    }
  });

  it('preserves reaction provenance on metalSurfaceAppearances including layered Fe -> Cu -> Ag deposition', () => {
    const v = makeVessel({
      substances: ['H2O', 'Fe', 'Cu', 'Ag'],
      contents: [
        { formula: 'H2O', phase: 'l', moles: 5.55, mass_g: 100 },
        { formula: 'Fe', phase: 's', moles: 1 / computeMolarMass('Fe'), mass_g: 1 },
      ],
    });
    appendMetalDeposit(
      v.contents,
      { formula: 'Cu', phase: 's', solidOrigin: 'precipitate', mass_g: 0.1, moles: 0.1 / computeMolarMass('Cu') },
      'fe_cucl2',
      v,
    );
    const appearances = metalSurfaceAppearances(v);
    expect(appearances).toHaveLength(1);
    expect(appearances[0].reactionId).toBe('fe_cucl2');
    expect(appearances[0].chemicalSubstrate).toBe('Fe');
    expect(appearances[0].color).toBe(resolveMetalDepositSpec('Cu', 'fe_cucl2', 'Fe').aggregateColorMature);

    // Layered Ag replacing Cu coating on Fe keeps reactionId 'cu_agno3' (bright silver tree), NOT 'fe_agno3'!
    v.contents.push({
      formula: 'Ag',
      phase: 's',
      solidOrigin: 'precipitate',
      mass_g: 0.08,
      moles: 0.08 / computeMolarMass('Ag'),
      depositSubstrate: 'Cu',
      depositCarrierFormula: 'Fe',
      depositionReactionId: 'cu_agno3',
    });
    const layered = metalSurfaceAppearances(v);
    const agLayer = layered.find(a => a.product === 'Ag')!;
    expect(agLayer.reactionId).toBe('cu_agno3');
    expect(agLayer.chemicalSubstrate).toBe('Cu');
    expect(resolveMetalDepositSpec(agLayer.product, agLayer.reactionId, agLayer.chemicalSubstrate).habit).toBe('acicular_dendrite');
  });

  it('provides non-fallback detached precipitate profiles for Fe, Cu, CH3COONa.3H2O, CaSO3, BaCO3, Cr2O3, MgO', () => {
    const fe = getPrecipitateProfile('Fe');
    expect(fe.modelBasis).toBeUndefined();
    expect(fe.metalness).toBe(1);
    expect(fe.color).not.toBe('#f8fafc');
    expect(fe.particleDensity_g_cm3).toBeCloseTo(7.87, 2);

    const cu = getPrecipitateProfile('Cu');
    expect(cu.visualHabit).toBe('granular');
    expect(cu.metalness).toBe(1);

    expect(getPrecipitateProfile('CH3COONa.3H2O').visualHabit).toBe('crystal_needle');
    expect(getPrecipitateProfile('CaSO3').id).toBe('CaSO3');
    expect(getPrecipitateProfile('BaCO3').id).toBe('BaCO3');
    expect(getPrecipitateProfile('Cr2O3').color).toBe('#3f6212');
    expect(getPrecipitateProfile('MgO').id).toBe('MgO');
  });

  it('suppresses unrealistic floating glitter on Fe+CuSO4, Zn+CuSO4, Tollens silver mirror & Mg+AgNO3 while preserving Cu+AgNO3 silver tree sparkle', () => {
    const feCu = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'fe_cuso4' }),
      { reactionId: 'fe_cuso4', progress: 0.5 },
    );
    expect(feCu.crystalGlint.active).toBe(false);
    expect(feCu.bottomLeaching.active).toBe(true);

    const znCu = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'zn_cuso4' }),
      { reactionId: 'zn_cuso4', progress: 0.5 },
    );
    expect(znCu.crystalGlint.active).toBe(false);

    const tollens = computeSubstanceOpticalSignature(
      makeVessel({
        lastReactionId: 'glucose_tollens_mirror',
        substances: ['H2O', 'NH3', 'Ag'],
        contents: [
          { formula: 'H2O', phase: 'l', moles: 5, mass_g: 90 },
          { formula: 'NH3', phase: 'aq', moles: 0.05, mass_g: 0.85 },
          { formula: 'Ag', phase: 's', moles: 0.001, mass_g: 0.108 },
        ],
      }),
      { reactionId: 'glucose_tollens_mirror', progress: 0.5 },
    );
    expect(tollens.crystalGlint.active).toBe(false);
    expect(tollens.channels.tyndallOpalescence).toBeGreaterThan(0.2);

    const mgAg = computeSubstanceOpticalSignature(
      makeVessel({
        lastReactionId: 'mg_agno3',
        substances: ['H2O', 'Mg', 'Ag'],
        contents: [
          { formula: 'H2O', phase: 'l', moles: 5, mass_g: 90 },
          { formula: 'Mg', phase: 's', moles: 0.04, mass_g: 1 },
          { formula: 'Ag', phase: 's', moles: 0.001, mass_g: 0.108, depositionReactionId: 'mg_agno3' },
        ],
      }),
      { reactionId: 'mg_agno3', progress: 0.5 },
    );
    expect(mgAg.crystalGlint.active).toBe(false);

    const cuAg = computeSubstanceOpticalSignature(
      makeVessel({ lastReactionId: 'cu_agno3' }),
      { reactionId: 'cu_agno3', progress: 0.5 },
    );
    expect(cuAg.crystalGlint.active).toBe(true);
    expect(cuAg.crystalGlint.habit).toBe('silver_needle');
  });

  it('exposes rich per-reaction science journal explanations for every displacement & Tollens reaction', () => {
    for (const id of [
      'fe_cuso4', 'fe_cucl2', 'zn_cuso4', 'al_cuso4', 'al_cucl2', 'mg_cuso4',
      'cu_agno3', 'fe_agno3', 'zn_agno3', 'mg_agno3', 'zn_pbno32', 'zn_feso4', 'glucose_tollens_mirror',
    ]) {
      const detail = lookupReactionScienceDetail(id);
      expect(detail, `missing reactionScienceData for ${id}`).not.toBeNull();
      expect(detail!.mechanism_vi.length).toBeGreaterThan(40);
    }
  });
});
