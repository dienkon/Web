import { schoolPrograms } from '../vfx/autoplay/knttPrograms';
import { schoolDisplacements } from '../science/schoolDisplacements';
import { ALL_HANDCRAFTED_PROGRAMS, ION_GALLERY } from '../vfx/programs/library';

import { availableInBulk, availableReagent } from '../science/reagentAvailability';
import { identifySpecies } from '../science/speciesIdentity';
import { assessProgramConditions } from '../science/conditions';
import { programInputs, residualContact } from './residualContact';
import type { ReactionProgram } from '../shared/programSchema';
import type { VesselState } from '../types/chemistry';

// Only use lesson equations with a bench implementation of their conditions.
// Other lessons keep their own controller. No specimen is created here.
const contact = new Set(
  `
  cu_acid_peroxide white_p4_autoignite ethene_bromine ethyne_bromine glycine_naoh glycine_hcl phenol_bromine
  agi_na2s2o3 bino33_ki chemical_garden_cocl2 chemical_garden_cuso4
  fescn3_naf_bleach al_i2_water_catalyst carbon_snake_sucrose glycerol_cuoh2_complex
  ethanol_na_sandbox cl2_naoh h2s_cuso4 h2s_pbno32 h2s_agno3 so2_br2 so2_kmno4
  so2_caoh2 co2_baoh2 f2_water_hypergolic nh3_hcl kcl_conc_h2so4
  nh4no3_dissolution naoh_dissolution cacl2_dissolution feoh3_hcl
`
    .trim()
    .split(/\s+/),
);
for (const program of schoolDisplacements) contact.add(program.id);
const thermal = new Set(
  `
  kmno4_thermal nahco3_heat nano2_nh4cl cu_conc_h2so4 si_naoh_h2 kclo3_decomp nh42cr2o7_volcano
  boron_methanol_green_flame methyl_acetate_saponification sucrose_hydrolysis
  starch_hydrolysis ethyl_acetate_synthesis
`
    .trim()
    .split(/\s+/),
);
const apparatus = new Set(
  `
  na_cl2_synthesis glucose_fermentation ethene_water ethene_hydrogen ethanol_cuo ethanol_dehydration
  ethene_combustion methane_combustion ethyne_combustion ethanol_combustion caco3_heat
`
    .trim()
    .split(/\s+/),
);
// Open vessels vent all free gas at the end of the current step.
// Finish a delivered pulse without replaying the lost gas on later frames.
export function endsWithGasPulse(p: ReactionProgram | undefined) {
  return (
    !!p && contact.has(p.id) && p.chemistry.species.some((s) => s.role === 'reactant' && s.phase === 'g')
  );
}
const thermalAnchors = new Set<string>();
const index = new Map<string, ReactionProgram[]>();
const molecular = (f: string) => identifySpecies(f).formula;
// Net ionic approximation in aqueous acid. Chloride complexation and
// competing peroxide decomposition are not resolved in this branch.
export const acidPeroxideCopper: ReactionProgram = {
  schema:'chemdex.program/1', id:'cu_acid_peroxide', provenance:'handcrafted',
  chemistry:{
    equation:'Cu(s) + 2HCl(aq) + H2O2(aq) -> CuCl2(aq) + 2H2O(l)',
    ionic:'Cu + 2H+ + H2O2 -> Cu2+ + 2H2O',
    species:[
      {formula:'Cu',phase:'s',role:'reactant',coeff:1},
      {formula:'HCl',phase:'aq',role:'reactant',coeff:2},
      {formula:'H2O2',phase:'aq',role:'reactant',coeff:1},
      {formula:'CuCl2',phase:'aq',role:'product',coeff:1,colorHex:'#46a9ba'},
      {formula:'H2O',phase:'l',role:'product',coeff:2}
    ],
    // 2 H2O(l) + Cu2+(aq) - H2O2(aq), kJ per mole of reaction.
    // 2 × (-285.83) + 64.77 - (-191.17), see docs/research/manual-materials.vi.md.
    deltaH_kJ_per_mol: -315.72, deltaHReferenceTemperature_K:298.15,
    kinetics:{model:'surface_limited',halfTime_s:24,stirSensitivity:.25},
    hazards:['GHS05_corrosive'],
    warning_vi:'Chỉ mô phỏng. Hệ acid và peroxide có thể sinh khí nguy hiểm. Không thử ngoài đời.',
    warning_en:'Simulation only. Acidic peroxide can emit hazardous gases. Do not reproduce.'
  },
  visual:{duration_s:48,timeline:[],after:{liquidColor:'#46a9ba',liquidOpacity:.65,turbidity:0,solidsRemaining:[],gasesOffgassed:[]}},
  explain:{
    observation_vi:'Cu tan dần, dung dịch chuyển xanh và nhận nhiệt. Màu phụ thuộc nồng độ chloride.',
    observation_en:'Copper dissolves gradually, producing a blue-green solution and heat.',
    why_vi:'Peroxide oxi hóa Cu thành Cu²⁺ trong môi trường acid. HCl loãng riêng lẻ không cho hiệu ứng này.',
    why_en:'Peroxide oxidises copper in acid. Dilute hydrochloric acid alone does not.'
  },confidence:.7
};
for (const source of [acidPeroxideCopper, ...schoolDisplacements, ...schoolPrograms, ...ALL_HANDCRAFTED_PROGRAMS, ...ION_GALLERY]) {
  const { id, chemistry: c } = source;
  // Keep the existing chloride equilibrium and its calibrated NH3 follow-up.
  if (id === 'ion_agno3_kcl') continue;
  const ignition = c.conditions?.activation === 'ignition' || id.endsWith('_combustion');
  if (!contact.has(id) && !thermal.has(id) && !apparatus.has(id) && !ignition && !c.ionPair) continue;
  if (id === 'glycerol_cuoh2_complex') {
    const aqueous = {
      ...source,
      chemistry: {
        ...c,
        species: c.species.map((s) => (s.formula === 'C3H5(OH)3' ? { ...s, phase: 'aq' as const } : s)),
      },
    };
    index.set('C3H5(OH)3', [aqueous]);
  }
  const program: ReactionProgram = {
    ...source,
    chemistry: {
      ...c,
      conditions: {
        ...c.conditions,
        ...(ignition ? { activation: 'ignition' as const } : {}),
        ...(id === 'ethanol_dehydration' ? { catalyst: 'H2SO4 (conc)' } : {}),
      },
      species: c.species.map((s) =>
        s.formula === 'H2SO4 (conc)' && s.phase === 'l' ? { ...s, phase: 'aq' as const } : s,
      ),
    },
  };
  const anchor = c.species.find((s) => s.role === 'reactant' && s.formula !== 'H2O')!;
  const key = molecular(anchor.formula);
  if (thermal.has(id)) thermalAnchors.add(key);
  const list = index.get(key) ?? [];
  list.push(program);
  index.set(key, list);
}

export function benchCandidates(v: VesselState, heatOnly = false) {
  if (v.isShattered || v.id === 'auto_receiver' || v.studioProgramId || v.id.startsWith('lesson_vessel_'))
    return [];
  const rows = v.contents.filter((r) => availableInBulk(r, 1e-10));
  const names = new Set(rows.map((r) => molecular(r.formula)));
  const result: ReactionProgram[] = [];
  for (const name of names)
    for (const p of index.get(name) ?? []) {
      if (heatOnly && !thermal.has(p.id)) continue;

      const c = p.chemistry;
      if (p.id === 'ethanol_dehydration' && names.size === 1 && !rows.some((r) => r.formula === 'C2H5OH (l)'))
        continue;
      if (p.id.endsWith('_dissolution') && !names.has('H2O')) continue;
      if (p.id === 'ethanol_na_sandbox' && names.has('H2O')) continue;

      if (
        !c.species.every(
          (s) => s.role === 'product' || rows.some((r) => availableReagent(r, s.formula, s.phase, 1e-10)),
        )
      )
        continue;
      const allowed = new Set(c.species.map((s) => molecular(s.formula)));
      allowed.add('H2O');
      if (c.conditions?.catalyst) allowed.add(molecular(c.conditions.catalyst));
      if (c.conditions?.medium === 'acidic' && !c.conditions.catalyst) {
        allowed.add('HCl');
        allowed.add('H2SO4');
      }
      if ([...names].some((n) => !allowed.has(n)) || residualContact(v, programInputs(p))) continue;
      result.push(p);
    }
  return result;
}
export function needsApparatus(p: ReactionProgram) {
  return apparatus.has(p.id) || p.chemistry.conditions?.activation === 'ignition';
}
export function benchReady(v: VesselState, p: ReactionProgram) {
  return (
    !needsApparatus(p) &&
    assessProgramConditions(p, v.contents, {
      temperature_c: v.temperature_c,
      volume_ml: v.volume_ml,
      pH: v.ph,
      isSealed: !!v.isSealed,
      requireInventory: true,
    }).ready
  );
}
export function heatedBenchReady(v: VesselState) {
  if (!v.contents.some((r) => r.moles > 1e-10 && thermalAnchors.has(molecular(r.formula)))) return false;
  return benchCandidates(v, true).some((p) => benchReady(v, p));
}

export type BenchOperation =
  | { kind: 'gas'; formula: string; volume_ml: number }
  | { kind: 'activate'; id: string; temperature_c?: number; pressure_bar?: number };

// Furnace / reactor setpoints belong to the explicitly selected virtual
// apparatus, never to the glass wall, ambient pressure or sample thermometer.
export const reactorRanges: Record<string, readonly [number, number]> = {
  kmno4_thermal: [220, 220],
  kclo3_decomp: [180, 180],
  nh42cr2o7_volcano: [180, 180],
  glucose_fermentation: [30, 35],
  na_cl2_synthesis: [95, 150],
  ethene_water: [280, 320],
  ethene_hydrogen: [100, 300],
  ethanol_dehydration: [165, 180],
  ethanol_cuo: [150, 300],
  caco3_heat: [850, 1100],
};
export function activatedBenchProgram(v: VesselState, op: Extract<BenchOperation, { kind: 'activate' }>) {
  const p = benchCandidates(v).find((p) => p.id === op.id && (needsApparatus(p) || reactorRanges[p.id]));
  if (!p) return null;
  const c = p.chemistry,
    range = reactorRanges[p.id];
  const ignition = c.conditions?.activation === 'ignition';
  if (c.species.some((s) => s.phase === 'g' && s.role === 'reactant') && !v.isSealed) return null;
  if (p.id === 'glucose_fermentation' && op.temperature_c === undefined)
    return v.temperature_c >= 30 && v.temperature_c <= 35 ? p : null;
  if (!range) return p;
  const temp = op.temperature_c;
  if (temp === undefined || !Number.isFinite(temp) || temp < range[0] || temp > range[1] || ignition)
    return null;
  if (
    p.id === 'ethene_water' &&
    !(op.pressure_bar !== undefined && op.pressure_bar >= 60 && op.pressure_bar <= 70)
  )
    return null;
  // Check every inventory, phase, catalyst and medium gate in the reactor.
  const check = assessProgramConditions(p, v.contents, {
    temperature_c: temp,
    pressure_bar: op.pressure_bar,
    isSealed: !!v.isSealed,
    volume_ml: v.volume_ml,
    pH: v.ph,
    requireInventory: true,
  });
  if (!check.ready) return null;
  // Fixed-temperature virtual apparatus supplies the heat, so conversion
  // does not charge the corresponding heat packet to the bench glass.
  return {
    ...p,
    chemistry: {
      ...c,
      deltaH_kJ_per_mol: null,
      conditions: {
        ...c.conditions,
        minTemp_c: undefined,
        activationNote_vi:
          'Buồng phản ứng ảo · ' + temp + ' °C' + (op.pressure_bar ? ' · ' + op.pressure_bar + ' bar' : ''),
      },
    },
  };
}
