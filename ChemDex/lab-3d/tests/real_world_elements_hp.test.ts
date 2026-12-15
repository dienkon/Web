import { describe, expect, it } from 'vitest';
import { resolveBurnerChemicalReaction } from '../src/engine/burnerFlameReactions';
import { FLAME_TEST_COLORS } from '../src/engine/flameEmission';
import { getProgramById } from '../src/vfx/programs/library';
import { CHEMICAL_DATABASE } from '../src/data/chemicals';

describe('Lab 3D Real-World H -> P Elemental Programs & Burner Physics', () => {
  it('registers all missing H -> P elemental reagents without duplicates', () => {
    const required = ['Be', 'BeCl2', 'B', 'H3BO3', 'CH3OH', 'CO2 (s)', 'N2', 'N2 (l)', 'NaNO2', 'F2', 'HF', 'CaF2', 'Ne', 'Al (powder)', 'Si', 'SiO2', 'Na2SiO3', 'P4', 'P2O5'];
    for (const formula of required) {
      expect(CHEMICAL_DATABASE.some(c => c.formula === formula), `Missing Lab 3D reagent ${formula}`).toBe(true);
    }
  });

  it('fixes Phosphorus P/P4 burner bug, adds Boron emerald 546 nm flame, Li crimson combustion, H2 pop, and inert Ne', () => {
    expect(FLAME_TEST_COLORS.B.color).toBe('#22c55e');

    const redP = resolveBurnerChemicalReaction('P', true);
    expect(redP?.id).toBe('combustion_p');
    expect(redP?.kind).toBe('combustion_sparks');
    expect(redP?.smokeDensity).toBeGreaterThanOrEqual(0.95);

    const whiteP = resolveBurnerChemicalReaction('P4', true);
    expect(whiteP?.id).toBe('combustion_p4');
    expect(whiteP?.smokeColor).toBe('#ffffff');

    const boron = resolveBurnerChemicalReaction('H3BO3', true);
    expect(boron?.id).toBe('flame_boron');
    expect(boron?.primaryColor).toBe('#22c55e');

    const lithium = resolveBurnerChemicalReaction('Li', true);
    expect(lithium?.id).toBe('combustion_li_metal');
    expect(lithium?.primaryColor).toBe('#dc2626');

    const h2 = resolveBurnerChemicalReaction('H2', true);
    expect(h2?.id).toBe('combustion_gas_h2');
    expect(h2?.soundKind).toBe('pop');

    const neon = resolveBurnerChemicalReaction('Ne', true);
    expect(neon?.id).toBe('inert_gas_ne');
    expect(neon?.isDangerous).toBe(false);
  });

  it('registers all 24 handcrafted real-world H -> P VFX programs', () => {
    const ids = [
      'h2_o2_pop_test', 'li_o2_crimson_burn', 'be_hcl_passivated', 'be_naoh_amphoteric',
      'becl2_naoh_gel', 'boron_methanol_green_flame', 'carbon_snake_sucrose', 'c_o2_ember_burn',
      'luminol_chemiluminescence', 'elephant_toothpaste_3d', 'f2_water_hypergolic', 'hf_glass_etching',
      'fescn3_naf_bleach', 'na_cl2_synthesis', 'mg_co2_dry_ice_burn', 'al_fe2o3_thermite',
      'al_i2_water_catalyst', 'na2sio3_hcl_silica_gel', 'chemical_garden_cuso4', 'chemical_garden_cocl2',
      'si_naoh_h2', 'red_p_o2_sun', 'white_p4_autoignite', 'p2o5_water_hiss',
    ];
    for (const id of ids) {
      const prog = getProgramById(id);
      expect(prog, `Missing handcrafted Lab 3D program ${id}`).toBeDefined();
      expect(prog?.visual.timeline.length).toBeGreaterThan(0);
    }
  });
});
