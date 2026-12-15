/**
 * equationVisualProfiles.ts — Handcrafted Per-Equation Optical, Micro-VFX & Acoustic Signatures
 *
 * Covers 100% of the 149 handcrafted ReactionPrograms plus all deterministic reaction aliases
 * with chemically authentic, real-world visual signatures (Schlieren thermal streaks, Tyndall
 * colloidal opalescence, spatial reaction wavefronts, crystalline glints, surface-anchored
 * effervescence curtains, bottom solid leaching plumes, liquid-liquid phase interfaces,
 * meniscus air-oxidation rings, cold-wall sublimate/condensation films, and acoustics).
 *
 * Strictly read-only optical layer: never fabricates or modifies conserved mass, moles,
 * enthalpy, or gas inventory, and never attaches colored gas plumes to invisible gases.
 */

export type EquationPlumeStyle =
  | 'none'
  | 'complex_tendril'
  | 'indicator_bloom'
  | 'precipitate_cloud'
  | 'redox_wave'
  | 'leaching_rise'
  | 'emulsion_clear';

export type EquationGlintHabit =
  | 'hex_plate'
  | 'silver_needle'
  | 'silky_flake'
  | 'copper_spangle';

export type EquationEffervescenceStyle =
  | 'none'
  | 'mg_violent'
  | 'zn_sparkle'
  | 'fe_gentle'
  | 'al_surge'
  | 'cu_nitric'
  | 'carbonate_froth'
  | 'catalytic_o2'
  | 'alkali_sizzle'
  | 'so2_simmer'
  | 'cl2_heavy'
  | 'acetylene_fierce'
  | 'fermentation_fine';

export type EquationAcousticStyle =
  | 'none'
  | 'fine_h2'
  | 'vigorous_mg'
  | 'co2_foam'
  | 'o2_catalytic'
  | 'precipitate_bloom'
  | 'complex_swirl'
  | 'acid_dilution_hiss';

export interface EquationVisualProfile {
  /** Family classification for auditing and clarity. */
  family:
    | 'acid_base'
    | 'indicator'
    | 'precipitation'
    | 'coordination'
    | 'gas_evolution'
    | 'redox_displacement'
    | 'redox_titration'
    | 'clock_colloid'
    | 'combustion_flame'
    | 'thermal_safety'
    | 'dissolution'
    | 'organic_lesson';
  /** Refractive density-gradient Schlieren intensity (0..1). */
  schlieren?: number;
  /** Rayleigh/Tyndall colloidal opalescence (0..1). */
  tyndall?: number;
  /** Advancing 3D spatial wavefront color and strength (0..1). */
  wave?: {
    color: string;
    strength: number;
    /** Optional onset progress (e.g. 0.55 for Landolt iodine clock induction period). */
    onset?: number;
    /** Optional midpoint color for multi-stage color cascades (e.g. Fehling blue->yellow->brick-red). */
    midColor?: string;
  };
  /** Swirling volumetric chemical plume ribbons inside liquid. */
  plume?: {
    style: EquationPlumeStyle;
    color: string;
    secondaryColor: string;
    intensity: number;
    swirlSpeed: number;
  };
  /** Specular crystalline/metallic spangle glints drifting in solution. */
  glint?: {
    color: string;
    density: number;
    flutterSpeed: number;
    habit: EquationGlintHabit;
  };
  /** Surface-anchored solid/bulk effervescence micro-bubble curtain. */
  effervescence?: {
    style: EquationEffervescenceStyle;
    bubbleColor: string;
    intensity: number;
    haloTint: string;
    /** Delayed breakthrough surge (e.g. Al2O3 passivation breach in HCl/NaOH). */
    delayedSurge?: boolean;
  };
  /** Colored ionic plume rising from a reacting solid oxide/hydroxide/metal bed on the vessel floor. */
  bottomLeaching?: {
    color: string;
    secondaryColor: string;
    intensity: number;
    riseSpeed: number;
  };
  /** Immiscible liquid-liquid phase interface shimmer or emulsion clearing layer. */
  phaseInterface?: {
    mode: 'forming' | 'homogenizing' | 'clearing';
    topTint: string;
    shimmerIntensity: number;
  };
  /** Air-liquid meniscus oxidation ring (e.g. Fe(OH)2 -> Fe(OH)3 rust rim, Mn(OH)2 -> MnO(OH)2 sepia rim). */
  meniscusOxidation?: {
    color: string;
    intensity: number;
  };
  /** Optical wall & thermal channels. */
  photodarkeningBoost?: number;
  wallCondensation?: number;
  wallSublimate?: { coverage: number; color: string };
  wallStain?: { opacity: number; color: string };
  blackbody?: { glow: number; color: string };
  thermalHint?: 'exothermic_haze' | 'endothermic_chill';
  /** Authentic acoustic reaction texture. */
  acoustic: EquationAcousticStyle;
}

const PROFILES: Record<string, EquationVisualProfile> = {
  // Qualitative views for element demonstrations. Chemical inventories and
  // activation conditions remain the responsibility of the reaction program.
  h2_o2_pop_test: {
    family: 'combustion_flame', schlieren: 0.78, wallCondensation: 0.44, acoustic: 'none',
  },
  li_o2_crimson_burn: {
    family: 'combustion_flame', blackbody: { glow: 0.62, color: '#fc5269' }, schlieren: 0.56, acoustic: 'none',
  },
  be_hcl_passivated: {
    family: 'gas_evolution', schlieren: 0.12, acoustic: 'fine_h2',
    effervescence: { style: 'fe_gentle', intensity: 0.2, bubbleColor: '#f9fafb', haloTint: '#dce4ef', delayedSurge: true },
  },
  be_naoh_amphoteric: {
    family: 'gas_evolution', schlieren: 0.18, acoustic: 'fine_h2',
    effervescence: { style: 'alkali_sizzle', intensity: 0.27, bubbleColor: '#f8fafc', haloTint: '#dbeafe', delayedSurge: true },
  },
  becl2_naoh_gel: {
    family: 'precipitation', tyndall: 0.72, acoustic: 'precipitate_bloom',
    plume: { style: 'precipitate_cloud', color: '#f1f5f9', secondaryColor: '#dce6ec', intensity: 0.7, swirlSpeed: 0.56 },
  },
  boron_methanol_green_flame: {
    family: 'combustion_flame', schlieren: 0.44, blackbody: { glow: 0.45, color: '#80f885' }, acoustic: 'none',
  },
  carbon_snake_sucrose: {
    family: 'thermal_safety', wave: { color: '#18181b', midColor: '#895327', strength: 0.9 },
    wallCondensation: 0.57, schlieren: 0.71, acoustic: 'none',
  },
  c_o2_ember_burn: {
    family: 'combustion_flame', blackbody: { glow: 0.62, color: '#f37237' }, schlieren: 0.42, acoustic: 'none',
  },
  luminol_chemiluminescence: {
    family: 'organic_lesson', wave: { color: '#39adff', strength: 0.65 }, acoustic: 'none',
    plume: { style: 'complex_tendril', color: '#209dff', secondaryColor: '#83e0ff', intensity: 0.67, swirlSpeed: 1.28 },
  },
  elephant_toothpaste_3d: {
    family: 'gas_evolution', schlieren: 0.65, wallCondensation: 0.45, acoustic: 'o2_catalytic',
    effervescence: { style: 'catalytic_o2', bubbleColor: '#ffffff', haloTint: '#fff5dd', intensity: 0.95 },
  },
  f2_water_hypergolic: {
    family: 'thermal_safety', schlieren: 0.9, wallCondensation: 0.54, acoustic: 'none',
  },
  hf_glass_etching: {
    family: 'thermal_safety', schlieren: 0.09, wallStain: { opacity: 0.52, color: '#dae4ea' }, acoustic: 'none',
  },
  fescn3_naf_bleach: {
    family: 'coordination', wave: { color: '#f8fafc', midColor: '#e7b9a0', strength: 0.85 }, acoustic: 'complex_swirl',
  },
  na_cl2_synthesis: {
    family: 'combustion_flame', blackbody: { glow: 0.88, color: '#ffbd29' }, wallSublimate: { coverage: 0.4, color: '#f8fafc' }, acoustic: 'none',
  },
  mg_co2_dry_ice_burn: {
    family: 'combustion_flame', blackbody: { glow: 0.95, color: '#fcfdff' }, wallStain: { opacity: 0.45, color: '#36353b' }, acoustic: 'none',
  },
  al_fe2o3_thermite: {
    family: 'thermal_safety', blackbody: { glow: 0.96, color: '#fff4cf' }, schlieren: 0.93, acoustic: 'none',
  },
  al_i2_water_catalyst: {
    family: 'redox_displacement', wallSublimate: { coverage: 0.44, color: '#53346e' }, schlieren: 0.7, acoustic: 'none',
  },
  na2sio3_hcl_silica_gel: {
    family: 'precipitation', tyndall: 0.74, wave: { color: '#e2e8f0', strength: 0.34 }, acoustic: 'precipitate_bloom',
  },
  chemical_garden_cuso4: {
    family: 'precipitation', tyndall: 0.29, acoustic: 'precipitate_bloom',
    bottomLeaching: { color: '#0891b2', secondaryColor: '#7dd3fc', intensity: 0.68, riseSpeed: 0.48 },
  },
  chemical_garden_cocl2: {
    family: 'precipitation', tyndall: 0.32, acoustic: 'precipitate_bloom',
    bottomLeaching: { color: '#5758ac', secondaryColor: '#b69ad6', intensity: 0.62, riseSpeed: 0.41 },
  },
  si_naoh_h2: {
    family: 'gas_evolution', schlieren: 0.42, acoustic: 'fine_h2',
    effervescence: { style: 'zn_sparkle', bubbleColor: '#edf6ff', haloTint: '#e3e9ec', intensity: 0.47 },
  },
  red_p_o2_sun: {
    family: 'combustion_flame', blackbody: { glow: 0.76, color: '#ffda9b' }, wallSublimate: { coverage: 0.55, color: '#f5f7fd' }, acoustic: 'none',
  },
  white_p4_autoignite: {
    family: 'combustion_flame', blackbody: { glow: 0.82, color: '#fff7d1' }, schlieren: 0.64, acoustic: 'none',
  },
  p2o5_water_hiss: {
    family: 'thermal_safety', schlieren: 0.82, wallCondensation: 0.66, acoustic: 'none',
  },
  // =========================================================================
  // 1. ACID-BASE NEUTRALIZATIONS & INDICATORS (13 handcrafted + aliases)
  // =========================================================================
  hcl_naoh: {
    family: 'acid_base',
    schlieren: 0.44,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.34, swirlSpeed: 1.5 },
    acoustic: 'none',
  },
  h2so4_naoh: {
    family: 'acid_base',
    schlieren: 0.72,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#fff7ed', intensity: 0.44, swirlSpeed: 1.85 },
    thermalHint: 'exothermic_haze',
    acoustic: 'acid_dilution_hiss',
  },
  hno3_koh: {
    family: 'acid_base',
    schlieren: 0.46,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.32, swirlSpeed: 1.45 },
    acoustic: 'none',
  },
  hno3_naoh: {
    family: 'acid_base',
    schlieren: 0.45,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.32, swirlSpeed: 1.45 },
    acoustic: 'none',
  },
  ch3cooh_naoh: {
    family: 'acid_base',
    schlieren: 0.36,
    plume: { style: 'emulsion_clear', color: '#f0f9ff', secondaryColor: '#f8fafc', intensity: 0.28, swirlSpeed: 1.25 },
    acoustic: 'none',
  },
  nh3_hcl: {
    family: 'acid_base',
    schlieren: 0.38,
    tyndall: 0.55,
    wallSublimate: { coverage: 0.52, color: '#f8fafc' },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.56, swirlSpeed: 1.4 },
    acoustic: 'none',
  },
  nh3_hcl_aqueous: {
    family: 'acid_base',
    schlieren: 0.40,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.30, swirlSpeed: 1.4 },
    acoustic: 'none',
  },
  h2so4_nh3: {
    family: 'acid_base',
    schlieren: 0.62,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.38, swirlSpeed: 1.65 },
    thermalHint: 'exothermic_haze',
    acoustic: 'none',
  },
  h3po4_naoh: {
    family: 'acid_base',
    schlieren: 0.66,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#fefce8', intensity: 0.40, swirlSpeed: 1.55 },
    thermalHint: 'exothermic_haze',
    acoustic: 'none',
  },
  hcl_caoh2: {
    family: 'acid_base',
    schlieren: 0.48,
    plume: { style: 'emulsion_clear', color: '#f0f9ff', secondaryColor: '#ffffff', intensity: 0.36, swirlSpeed: 1.4 },
    acoustic: 'none',
  },
  h2so4_baoh2: {
    family: 'precipitation',
    schlieren: 0.64,
    tyndall: 0.72,
    wave: { color: '#ffffff', strength: 0.75 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.78, swirlSpeed: 1.45 },
    thermalHint: 'exothermic_haze',
    acoustic: 'precipitate_bloom',
  },
  phenolphthalein_naoh: {
    family: 'indicator',
    schlieren: 0.25,
    wave: { color: '#ec4899', strength: 0.92 },
    plume: { style: 'indicator_bloom', color: '#ec4899', secondaryColor: '#f472b6', intensity: 0.88, swirlSpeed: 1.95 },
    acoustic: 'complex_swirl',
  },
  methyl_orange_hcl: {
    family: 'indicator',
    schlieren: 0.22,
    wave: { color: '#ef4444', midColor: '#f97316', strength: 0.88 },
    plume: { style: 'indicator_bloom', color: '#ef4444', secondaryColor: '#fb923c', intensity: 0.82, swirlSpeed: 1.85 },
    acoustic: 'complex_swirl',
  },
  bromothymol_blue_base: {
    family: 'indicator',
    schlieren: 0.22,
    wave: { color: '#2563eb', midColor: '#10b981', strength: 0.88 },
    plume: { style: 'indicator_bloom', color: '#2563eb', secondaryColor: '#38bdf8', intensity: 0.84, swirlSpeed: 1.85 },
    acoustic: 'complex_swirl',
  },

  // =========================================================================
  // 2. PRECIPITATIONS & INORGANIC QUALITATIVE ANALYSIS (31 handcrafted)
  // =========================================================================
  bacl2_na2so4: {
    family: 'precipitation',
    schlieren: 0.22,
    tyndall: 0.72,
    wave: { color: '#f8fafc', strength: 0.78 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.76, swirlSpeed: 1.25 },
    acoustic: 'precipitate_bloom',
  },
  bacl2_h2so4: {
    family: 'precipitation',
    schlieren: 0.34,
    tyndall: 0.76,
    wave: { color: '#ffffff', strength: 0.82 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#f1f5f9', intensity: 0.80, swirlSpeed: 1.35 },
    acoustic: 'precipitate_bloom',
  },
  agno3_nacl: {
    family: 'precipitation',
    schlieren: 0.20,
    tyndall: 0.68,
    photodarkeningBoost: 0.52,
    wave: { color: '#f8fafc', strength: 0.76 },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.76, swirlSpeed: 1.3 },
    glint: { color: '#f8fafc', density: 0.24, flutterSpeed: 0.55, habit: 'silky_flake' },
    acoustic: 'precipitate_bloom',
  },
  agno3_kbr: {
    family: 'precipitation',
    schlieren: 0.20,
    tyndall: 0.64,
    photodarkeningBoost: 0.48,
    wave: { color: '#fef9c3', strength: 0.74 },
    plume: { style: 'precipitate_cloud', color: '#fef3c7', secondaryColor: '#fde68a', intensity: 0.74, swirlSpeed: 1.28 },
    acoustic: 'precipitate_bloom',
  },
  agno3_ki: {
    family: 'precipitation',
    schlieren: 0.22,
    tyndall: 0.62,
    wave: { color: '#fef08a', strength: 0.78 },
    plume: { style: 'precipitate_cloud', color: '#fef08a', secondaryColor: '#fde047', intensity: 0.78, swirlSpeed: 1.3 },
    acoustic: 'precipitate_bloom',
  },
  pbno32_ki: {
    family: 'precipitation',
    schlieren: 0.28,
    tyndall: 0.52,
    wave: { color: '#facc15', strength: 0.88 },
    plume: { style: 'precipitate_cloud', color: '#facc15', secondaryColor: '#fef08a', intensity: 0.86, swirlSpeed: 1.45 },
    glint: { color: '#fde047', density: 0.92, flutterSpeed: 1.35, habit: 'hex_plate' },
    acoustic: 'precipitate_bloom',
  },
  cacl2_na2co3: {
    family: 'precipitation',
    schlieren: 0.20,
    tyndall: 0.66,
    wave: { color: '#f1f5f9', strength: 0.72 },
    plume: { style: 'precipitate_cloud', color: '#f1f5f9', secondaryColor: '#cbd5e1', intensity: 0.72, swirlSpeed: 1.25 },
    acoustic: 'precipitate_bloom',
  },
  caoh2_co2: {
    family: 'precipitation',
    tyndall: 0.74,
    wave: { color: '#f1f5f9', strength: 0.68 },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.68, swirlSpeed: 1.2 },
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.52, haloTint: '#f1f5f9' },
    acoustic: 'co2_foam',
  },
  caco3_co2_excess_clearing: {
    family: 'precipitation',
    schlieren: 0.35,
    plume: { style: 'emulsion_clear', color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.45, swirlSpeed: 1.25 },
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.42, haloTint: '#f8fafc' },
    acoustic: 'co2_foam',
  },
  cuso4_naoh: {
    family: 'precipitation',
    schlieren: 0.26,
    tyndall: 0.54,
    wave: { color: '#38bdf8', strength: 0.82 },
    plume: { style: 'precipitate_cloud', color: '#0284c7', secondaryColor: '#7dd3fc', intensity: 0.84, swirlSpeed: 1.15 },
    acoustic: 'precipitate_bloom',
  },
  fecl3_naoh: {
    family: 'precipitation',
    schlieren: 0.28,
    tyndall: 0.56,
    wave: { color: '#9a3412', strength: 0.84 },
    plume: { style: 'precipitate_cloud', color: '#9a3412', secondaryColor: '#d97706', intensity: 0.86, swirlSpeed: 1.22 },
    wallStain: { opacity: 0.24, color: '#9a3412' },
    acoustic: 'precipitate_bloom',
  },
  feso4_naoh: {
    family: 'precipitation',
    schlieren: 0.24,
    tyndall: 0.52,
    wave: { color: '#65a30d', strength: 0.76 },
    plume: { style: 'precipitate_cloud', color: '#65a30d', secondaryColor: '#84cc16', intensity: 0.78, swirlSpeed: 1.15 },
    // Classic air-interface oxidation: pale green Fe(OH)2 browns into rust Fe(OH)3 at meniscus!
    meniscusOxidation: { color: '#9a3412', intensity: 0.72 },
    acoustic: 'precipitate_bloom',
  },
  alcl3_naoh: {
    family: 'precipitation',
    schlieren: 0.30,
    tyndall: 0.74,
    wave: { color: '#f1f5f9', strength: 0.72 },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.74, swirlSpeed: 1.15 },
    acoustic: 'precipitate_bloom',
  },
  al2so43_naoh: {
    family: 'precipitation',
    schlieren: 0.32,
    tyndall: 0.76,
    wave: { color: '#f1f5f9', strength: 0.74 },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.76, swirlSpeed: 1.15 },
    acoustic: 'precipitate_bloom',
  },
  alcl3_naoh_excess: {
    family: 'coordination',
    schlieren: 0.52,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.56, swirlSpeed: 1.55 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.55, riseSpeed: 1.1 },
    acoustic: 'complex_swirl',
  },
  al2so43_naoh_excess: {
    family: 'coordination',
    schlieren: 0.54,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.58, swirlSpeed: 1.55 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.58, riseSpeed: 1.1 },
    acoustic: 'complex_swirl',
  },
  na2s_cuso4: {
    family: 'precipitation',
    tyndall: 0.62,
    wave: { color: '#18181b', strength: 0.90 },
    plume: { style: 'precipitate_cloud', color: '#18181b', secondaryColor: '#3f3f46', intensity: 0.88, swirlSpeed: 1.35 },
    acoustic: 'precipitate_bloom',
  },
  na2s_pbno32: {
    family: 'precipitation',
    tyndall: 0.64,
    wave: { color: '#09090b', strength: 0.92 },
    plume: { style: 'precipitate_cloud', color: '#09090b', secondaryColor: '#27272a', intensity: 0.90, swirlSpeed: 1.35 },
    glint: { color: '#52525b', density: 0.25, flutterSpeed: 0.45, habit: 'silky_flake' },
    acoustic: 'precipitate_bloom',
  },
  k2cro4_bacl2: {
    family: 'precipitation',
    tyndall: 0.60,
    wave: { color: '#eab308', strength: 0.84 },
    plume: { style: 'precipitate_cloud', color: '#facc15', secondaryColor: '#fef08a', intensity: 0.84, swirlSpeed: 1.3 },
    acoustic: 'precipitate_bloom',
  },
  bacl2_k2cro4: {
    family: 'precipitation',
    tyndall: 0.60,
    wave: { color: '#eab308', strength: 0.84 },
    plume: { style: 'precipitate_cloud', color: '#facc15', secondaryColor: '#fef08a', intensity: 0.84, swirlSpeed: 1.3 },
    acoustic: 'precipitate_bloom',
  },
  k2cro4_agno3: {
    family: 'precipitation',
    tyndall: 0.56,
    wave: { color: '#991b1b', strength: 0.90 },
    plume: { style: 'precipitate_cloud', color: '#991b1b', secondaryColor: '#dc2626', intensity: 0.88, swirlSpeed: 1.4 },
    acoustic: 'precipitate_bloom',
  },
  agno3_k2cro4: {
    family: 'precipitation',
    tyndall: 0.56,
    wave: { color: '#991b1b', strength: 0.90 },
    plume: { style: 'precipitate_cloud', color: '#991b1b', secondaryColor: '#dc2626', intensity: 0.88, swirlSpeed: 1.4 },
    acoustic: 'precipitate_bloom',
  },
  pbno32_k2cro4: {
    family: 'precipitation',
    tyndall: 0.62,
    wave: { color: '#f59e0b', strength: 0.88 },
    plume: { style: 'precipitate_cloud', color: '#f59e0b', secondaryColor: '#fde047', intensity: 0.86, swirlSpeed: 1.32 },
    acoustic: 'precipitate_bloom',
  },
  pbno32_na2so4: {
    family: 'precipitation',
    tyndall: 0.68,
    wave: { color: '#f8fafc', strength: 0.78 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.78, swirlSpeed: 1.25 },
    acoustic: 'precipitate_bloom',
  },
  niso4_naoh: {
    family: 'precipitation',
    tyndall: 0.56,
    wave: { color: '#4ade80', strength: 0.80 },
    plume: { style: 'precipitate_cloud', color: '#22c55e', secondaryColor: '#86efac', intensity: 0.82, swirlSpeed: 1.18 },
    acoustic: 'precipitate_bloom',
  },
  cocl2_naoh: {
    family: 'precipitation',
    tyndall: 0.52,
    // Dual-stage classic cobalt(II) hydroxide: royal blue basic salt rapidly shifts to rose-pink Co(OH)2
    wave: { color: '#ec4899', midColor: '#2563eb', strength: 0.86 },
    plume: { style: 'precipitate_cloud', color: '#f472b6', secondaryColor: '#3b82f6', intensity: 0.84, swirlSpeed: 1.28 },
    acoustic: 'precipitate_bloom',
  },
  znso4_naoh: {
    family: 'precipitation',
    schlieren: 0.28,
    tyndall: 0.70,
    wave: { color: '#f8fafc', strength: 0.72 },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.72, swirlSpeed: 1.18 },
    acoustic: 'precipitate_bloom',
  },
  mgcl2_naoh: {
    family: 'precipitation',
    schlieren: 0.24,
    tyndall: 0.68,
    wave: { color: '#f8fafc', strength: 0.74 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.74, swirlSpeed: 1.16 },
    acoustic: 'precipitate_bloom',
  },
  mnso4_naoh: {
    family: 'precipitation',
    tyndall: 0.54,
    wave: { color: '#fed7aa', strength: 0.74 },
    plume: { style: 'precipitate_cloud', color: '#fde68a', secondaryColor: '#fef3c7', intensity: 0.74, swirlSpeed: 1.18 },
    // Pale peach Mn(OH)2 rapidly darkens at air meniscus into warm sepia MnO(OH)2
    meniscusOxidation: { color: '#78350f', intensity: 0.78 },
    acoustic: 'precipitate_bloom',
  },
  bino33_ki: {
    family: 'precipitation',
    tyndall: 0.58,
    wave: { color: '#292524', midColor: '#d97706', strength: 0.88 },
    plume: { style: 'precipitate_cloud', color: '#1c1917', secondaryColor: '#b45309', intensity: 0.86, swirlSpeed: 1.38 },
    acoustic: 'precipitate_bloom',
  },
  znso4_na2s: {
    family: 'precipitation',
    tyndall: 0.74,
    wave: { color: '#f8fafc', strength: 0.78 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.78, swirlSpeed: 1.25 },
    acoustic: 'precipitate_bloom',
  },
  cuso4_ki: {
    family: 'precipitation',
    tyndall: 0.60,
    // Creamy off-white CuI suspension swirled inside deep mahogany-amber I2 redox plume!
    wave: { color: '#92400e', midColor: '#fef3c7', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#92400e', secondaryColor: '#fef3c7', intensity: 0.86, swirlSpeed: 1.55 },
    wallStain: { opacity: 0.22, color: '#78350f' },
    acoustic: 'precipitate_bloom',
  },

  // =========================================================================
  // 3. COORDINATION COMPLEXES & CHEMICAL EQUILIBRIA (14 handcrafted)
  // =========================================================================
  fecl3_kscn: {
    family: 'coordination',
    schlieren: 0.34,
    wave: { color: '#7f1d1d', strength: 0.92 },
    plume: { style: 'complex_tendril', color: '#991b1b', secondaryColor: '#450a0a', intensity: 0.92, swirlSpeed: 1.9 },
    acoustic: 'complex_swirl',
  },
  fecl3_3kscn: {
    family: 'coordination',
    schlieren: 0.38,
    wave: { color: '#7f1d1d', strength: 0.94 },
    plume: { style: 'complex_tendril', color: '#991b1b', secondaryColor: '#450a0a', intensity: 0.94, swirlSpeed: 1.95 },
    acoustic: 'complex_swirl',
  },
  fecl3_k4fecn6: {
    family: 'coordination',
    tyndall: 0.74,
    wave: { color: '#0c4a6e', strength: 0.94 },
    plume: { style: 'complex_tendril', color: '#075985', secondaryColor: '#1e3a8a', intensity: 0.92, swirlSpeed: 1.65 },
    wallStain: { opacity: 0.25, color: '#1e3a8a' },
    acoustic: 'precipitate_bloom',
  },
  feso4_k3fecn6: {
    family: 'coordination',
    tyndall: 0.74,
    wave: { color: '#1e3a8a', strength: 0.94 },
    plume: { style: 'complex_tendril', color: '#1d4ed8', secondaryColor: '#0c4a6e', intensity: 0.92, swirlSpeed: 1.65 },
    wallStain: { opacity: 0.24, color: '#1e3a8a' },
    acoustic: 'precipitate_bloom',
  },
  cuso4_k4fecn6: {
    family: 'coordination',
    tyndall: 0.62,
    wave: { color: '#7c2d12', strength: 0.88 },
    plume: { style: 'complex_tendril', color: '#7c2d12', secondaryColor: '#9a3412', intensity: 0.88, swirlSpeed: 1.48 },
    acoustic: 'precipitate_bloom',
  },
  cuso4_nh3: {
    family: 'coordination',
    schlieren: 0.32,
    tyndall: 0.36,
    wave: { color: '#1d4ed8', midColor: '#38bdf8', strength: 0.90 },
    plume: { style: 'complex_tendril', color: '#1d4ed8', secondaryColor: '#60a5fa', intensity: 0.88, swirlSpeed: 1.72 },
    acoustic: 'complex_swirl',
  },
  niso4_nh3: {
    family: 'coordination',
    schlieren: 0.28,
    wave: { color: '#4f46e5', midColor: '#3b82f6', strength: 0.86 },
    plume: { style: 'complex_tendril', color: '#4338ca', secondaryColor: '#6366f1', intensity: 0.84, swirlSpeed: 1.65 },
    acoustic: 'complex_swirl',
  },
  cocl2_hcl: {
    family: 'coordination',
    schlieren: 0.56,
    // Iconic Le Chatelier rose-pink [Co(H2O)6]2+ -> electric cobalt-blue [CoCl4]2-
    wave: { color: '#1d4ed8', midColor: '#7c3aed', strength: 0.92 },
    plume: { style: 'complex_tendril', color: '#2563eb', secondaryColor: '#a855f7', intensity: 0.88, swirlSpeed: 1.8 },
    acoustic: 'complex_swirl',
  },
  k2cr2o7_naoh: {
    family: 'coordination',
    schlieren: 0.32,
    wave: { color: '#facc15', midColor: '#f59e0b', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#facc15', secondaryColor: '#ea580c', intensity: 0.84, swirlSpeed: 1.65 },
    acoustic: 'complex_swirl',
  },
  k2cro4_h2so4: {
    family: 'coordination',
    schlieren: 0.36,
    wave: { color: '#ea580c', midColor: '#f59e0b', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#ea580c', secondaryColor: '#facc15', intensity: 0.84, swirlSpeed: 1.65 },
    acoustic: 'complex_swirl',
  },
  aloh3_naoh: {
    family: 'coordination',
    schlieren: 0.48,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.56, swirlSpeed: 1.45 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.62, riseSpeed: 1.05 },
    acoustic: 'complex_swirl',
  },
  agcl_nh3: {
    family: 'coordination',
    schlieren: 0.44,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.58, swirlSpeed: 1.5 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.64, riseSpeed: 1.15 },
    acoustic: 'complex_swirl',
  },
  agi_na2s2o3: {
    family: 'coordination',
    schlieren: 0.42,
    plume: { style: 'emulsion_clear', color: '#fefce8', secondaryColor: '#f8fafc', intensity: 0.56, swirlSpeed: 1.45 },
    bottomLeaching: { color: '#fef08a', secondaryColor: '#f8fafc', intensity: 0.60, riseSpeed: 1.05 },
    acoustic: 'complex_swirl',
  },
  feoh3_hcl: {
    family: 'coordination',
    schlieren: 0.46,
    wave: { color: '#d97706', strength: 0.78 },
    plume: { style: 'leaching_rise', color: '#d97706', secondaryColor: '#f59e0b', intensity: 0.74, swirlSpeed: 1.35 },
    bottomLeaching: { color: '#b45309', secondaryColor: '#f59e0b', intensity: 0.82, riseSpeed: 1.15 },
    wallStain: { opacity: 0.22, color: '#b45309' },
    acoustic: 'complex_swirl',
  },

  // =========================================================================
  // 4. GAS EVOLUTION & GAS GENERATION (22 handcrafted)
  // =========================================================================
  caco3_hcl: {
    family: 'gas_evolution',
    schlieren: 0.26,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.88, haloTint: '#f8fafc' },
    acoustic: 'co2_foam',
  },
  caco3_hno3: {
    family: 'gas_evolution',
    schlieren: 0.28,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.86, haloTint: '#f8fafc' },
    acoustic: 'co2_foam',
  },
  na2co3_hcl: {
    family: 'gas_evolution',
    schlieren: 0.30,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.84, haloTint: '#f8fafc' },
    acoustic: 'co2_foam',
  },
  nahco3_hcl: {
    family: 'gas_evolution',
    schlieren: 0.28,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.82, haloTint: '#f8fafc' },
    thermalHint: 'endothermic_chill',
    acoustic: 'co2_foam',
  },
  zn_hcl: {
    family: 'gas_evolution',
    schlieren: 0.32,
    effervescence: { style: 'zn_sparkle', bubbleColor: '#f8fafc', intensity: 0.78, haloTint: '#e2e8f0' },
    acoustic: 'fine_h2',
  },
  zn_h2so4_dilute: {
    family: 'gas_evolution',
    schlieren: 0.34,
    effervescence: { style: 'zn_sparkle', bubbleColor: '#f8fafc', intensity: 0.76, haloTint: '#e2e8f0' },
    acoustic: 'fine_h2',
  },
  mg_hcl: {
    family: 'gas_evolution',
    schlieren: 0.58,
    effervescence: { style: 'mg_violent', bubbleColor: '#ffffff', intensity: 0.96, haloTint: '#f1f5f9' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.45,
    acoustic: 'vigorous_mg',
  },
  fe_hcl: {
    family: 'gas_evolution',
    schlieren: 0.24,
    wave: { color: '#bbf7d0', strength: 0.56 },
    effervescence: { style: 'fe_gentle', bubbleColor: '#ecfccb', intensity: 0.54, haloTint: '#bef264' },
    bottomLeaching: { color: '#86efac', secondaryColor: '#dcfce7', intensity: 0.62, riseSpeed: 0.72 },
    acoustic: 'fine_h2',
  },
  al_hcl: {
    family: 'gas_evolution',
    schlieren: 0.62,
    effervescence: { style: 'al_surge', bubbleColor: '#ffffff', intensity: 0.92, haloTint: '#f8fafc', delayedSurge: true },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.52,
    acoustic: 'vigorous_mg',
  },
  al_naoh_h2: {
    family: 'gas_evolution',
    schlieren: 0.64,
    effervescence: { style: 'al_surge', bubbleColor: '#ffffff', intensity: 0.94, haloTint: '#f1f5f9', delayedSurge: true },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.55,
    acoustic: 'vigorous_mg',
  },
  na2so3_hcl: {
    family: 'gas_evolution',
    schlieren: 0.32,
    effervescence: { style: 'so2_simmer', bubbleColor: '#f8fafc', intensity: 0.74, haloTint: '#f1f5f9' },
    acoustic: 'co2_foam',
  },
  fes_hcl: {
    family: 'gas_evolution',
    schlieren: 0.28,
    effervescence: { style: 'fe_gentle', bubbleColor: '#fef9c3', intensity: 0.64, haloTint: '#bef264' },
    bottomLeaching: { color: '#86efac', secondaryColor: '#a3e635', intensity: 0.58, riseSpeed: 0.8 },
    acoustic: 'fine_h2',
  },
  nh4cl_naoh: {
    family: 'gas_evolution',
    schlieren: 0.34,
    effervescence: { style: 'so2_simmer', bubbleColor: '#f8fafc', intensity: 0.58, haloTint: '#e0f2fe' },
    wallCondensation: 0.32,
    acoustic: 'fine_h2',
  },
  nh42so4_naoh: {
    family: 'gas_evolution',
    schlieren: 0.36,
    effervescence: { style: 'so2_simmer', bubbleColor: '#f8fafc', intensity: 0.60, haloTint: '#e0f2fe' },
    wallCondensation: 0.34,
    acoustic: 'fine_h2',
  },
  h2o2_mno2: {
    family: 'gas_evolution',
    schlieren: 0.52,
    effervescence: { style: 'catalytic_o2', bubbleColor: '#ffffff', intensity: 0.96, haloTint: '#e0f2fe' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.58,
    acoustic: 'o2_catalytic',
  },
  h2o2_kmno4: {
    family: 'gas_evolution',
    schlieren: 0.48,
    wave: { color: '#f8fafc', midColor: '#c084fc', strength: 0.84 },
    plume: { style: 'redox_wave', color: '#7e22ce', secondaryColor: '#78350f', intensity: 0.78, swirlSpeed: 1.75 },
    effervescence: { style: 'catalytic_o2', bubbleColor: '#ffffff', intensity: 0.92, haloTint: '#f5d0fe' },
    wallStain: { opacity: 0.26, color: '#581c87' },
    acoustic: 'o2_catalytic',
  },
  cu_hno3_conc: {
    family: 'gas_evolution',
    schlieren: 0.54,
    wave: { color: '#047857', strength: 0.88 },
    plume: { style: 'leaching_rise', color: '#059669', secondaryColor: '#065f46', intensity: 0.84, swirlSpeed: 1.65 },
    bottomLeaching: { color: '#047857', secondaryColor: '#10b981', intensity: 0.90, riseSpeed: 1.35 },
    effervescence: { style: 'cu_nitric', bubbleColor: '#b45309', intensity: 0.90, haloTint: '#059669' },
    thermalHint: 'exothermic_haze',
    acoustic: 'vigorous_mg',
  },
  cu_hno3_dil: {
    family: 'gas_evolution',
    schlieren: 0.36,
    wave: { color: '#0284c7', strength: 0.78 },
    plume: { style: 'leaching_rise', color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.72, swirlSpeed: 1.35 },
    bottomLeaching: { color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.80, riseSpeed: 1.05 },
    effervescence: { style: 'cu_nitric', bubbleColor: '#e0f2fe', intensity: 0.58, haloTint: '#38bdf8' },
    acoustic: 'fine_h2',
  },
  cu_hno3_dilute: {
    family: 'gas_evolution',
    schlieren: 0.36,
    wave: { color: '#0284c7', strength: 0.78 },
    plume: { style: 'leaching_rise', color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.72, swirlSpeed: 1.35 },
    bottomLeaching: { color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.80, riseSpeed: 1.05 },
    effervescence: { style: 'cu_nitric', bubbleColor: '#e0f2fe', intensity: 0.58, haloTint: '#38bdf8' },
    acoustic: 'fine_h2',
  },
  cu_conc_h2so4: {
    family: 'gas_evolution',
    schlieren: 0.64,
    wave: { color: '#0284c7', midColor: '#334155', strength: 0.80 },
    bottomLeaching: { color: '#0284c7', secondaryColor: '#1e293b', intensity: 0.82, riseSpeed: 1.0 },
    effervescence: { style: 'so2_simmer', bubbleColor: '#f8fafc', intensity: 0.72, haloTint: '#38bdf8' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.62,
    acoustic: 'acid_dilution_hiss',
  },
  cac2_h2o: {
    family: 'gas_evolution',
    schlieren: 0.58,
    tyndall: 0.68,
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.72, swirlSpeed: 1.6 },
    effervescence: { style: 'acetylene_fierce', bubbleColor: '#ffffff', intensity: 0.94, haloTint: '#f1f5f9' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.54,
    acoustic: 'vigorous_mg',
  },
  kcl_conc_h2so4: {
    family: 'gas_evolution',
    schlieren: 0.62,
    effervescence: { style: 'so2_simmer', bubbleColor: '#f8fafc', intensity: 0.68, haloTint: '#e2e8f0' },
    wallCondensation: 0.44,
    acoustic: 'acid_dilution_hiss',
  },
  nano2_nh4cl: {
    family: 'gas_evolution',
    schlieren: 0.34,
    effervescence: { style: 'so2_simmer', bubbleColor: '#ffffff', intensity: 0.72, haloTint: '#e0f2fe' },
    wallCondensation: 0.38,
    acoustic: 'fine_h2',
  },
  kmno4_hcl: {
    family: 'gas_evolution',
    schlieren: 0.44,
    wave: { color: '#f8fafc', midColor: '#c084fc', strength: 0.86 },
    plume: { style: 'redox_wave', color: '#7e22ce', secondaryColor: '#d9f99d', intensity: 0.80, swirlSpeed: 1.65 },
    effervescence: { style: 'cl2_heavy', bubbleColor: '#d9f99d', intensity: 0.82, haloTint: '#bef264' },
    wallStain: { opacity: 0.28, color: '#581c87' },
    acoustic: 'co2_foam',
  },
  naclo_hcl_chlorine: {
    family: 'gas_evolution',
    schlieren: 0.38,
    plume: { style: 'redox_wave', color: '#d9f99d', secondaryColor: '#ecfccb', intensity: 0.64, swirlSpeed: 1.55 },
    effervescence: { style: 'cl2_heavy', bubbleColor: '#d9f99d', intensity: 0.84, haloTint: '#bef264' },
    acoustic: 'co2_foam',
  },

  // =========================================================================
  // 5. REDOX DISPLACEMENTS, TITRATIONS, HALOGENS & CLOCKS (21 handcrafted)
  // =========================================================================
  fe_cuso4: {
    family: 'redox_displacement',
    schlieren: 0.24,
    // Conformal satin salmon-copper plating directly on Fe nail; clear liquid fades blue -> pale green (no floating glitter)
    wave: { color: '#86efac', midColor: '#38bdf8', strength: 0.74 },
    bottomLeaching: { color: '#86efac', secondaryColor: '#b45309', intensity: 0.72, riseSpeed: 0.75 },
    acoustic: 'complex_swirl',
  },
  zn_cuso4: {
    family: 'redox_displacement',
    schlieren: 0.30,
    // Rapid spongy dark blackish-brown copper moss on Zn granules; solution decolorizes cleanly
    wave: { color: '#f8fafc', midColor: '#7dd3fc', strength: 0.78 },
    bottomLeaching: { color: '#e0f2fe', secondaryColor: '#5c2c1b', intensity: 0.74, riseSpeed: 0.88 },
    acoustic: 'complex_swirl',
  },
  mg_cuso4: {
    family: 'redox_displacement',
    schlieren: 0.56,
    // Extreme driving force (2.71 V) + exothermic H2 co-evolution + dark brown-black powdery copper sponge
    wave: { color: '#f8fafc', midColor: '#38bdf8', strength: 0.84 },
    bottomLeaching: { color: '#5c2c1b', secondaryColor: '#f8fafc', intensity: 0.78, riseSpeed: 1.25 },
    effervescence: { style: 'zn_sparkle', bubbleColor: '#ffffff', intensity: 0.62, haloTint: '#e0f2fe' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.46,
    acoustic: 'vigorous_mg',
  },
  cu_agno3: {
    family: 'redox_displacement',
    schlieren: 0.26,
    // Iconic Silver Tree (Arbor Dianae): mirror-bright 60° FCC needles + azure blue Cu(NO3)2 radiating off Cu!
    wave: { color: '#0284c7', strength: 0.82 },
    bottomLeaching: { color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.86, riseSpeed: 0.82 },
    glint: { color: '#f8fafc', density: 0.82, flutterSpeed: 0.68, habit: 'silver_needle' },
    acoustic: 'complex_swirl',
  },
  zn_agno3: {
    family: 'redox_displacement',
    schlieren: 0.28,
    // Bushy feathery silver-grey dendritic whiskers on Zn
    bottomLeaching: { color: '#e2e8f0', secondaryColor: '#f8fafc', intensity: 0.64, riseSpeed: 0.82 },
    glint: { color: '#e2e8f0', density: 0.68, flutterSpeed: 0.72, habit: 'silver_needle' },
    acoustic: 'complex_swirl',
  },
  kmno4_oxalic: {
    family: 'redox_titration',
    schlieren: 0.34,
    wave: { color: '#f8fafc', midColor: '#f472b6', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#7e22ce', secondaryColor: '#f472b6', intensity: 0.78, swirlSpeed: 1.55 },
    effervescence: { style: 'fermentation_fine', bubbleColor: '#fdf2f8', intensity: 0.48, haloTint: '#f5d0fe' },
    wallStain: { opacity: 0.26, color: '#581c87' },
    acoustic: 'co2_foam',
  },
  kmno4_na2c2o4_titration: {
    family: 'redox_titration',
    schlieren: 0.34,
    wave: { color: '#fdf2f8', midColor: '#f472b6', strength: 0.90 },
    plume: { style: 'redox_wave', color: '#701a75', secondaryColor: '#f9a8d4', intensity: 0.80, swirlSpeed: 1.6 },
    effervescence: { style: 'fermentation_fine', bubbleColor: '#fdf2f8', intensity: 0.50, haloTint: '#f5d0fe' },
    wallStain: { opacity: 0.24, color: '#581c87' },
    acoustic: 'co2_foam',
  },
  feso4_kmno4_h2so4: {
    family: 'redox_titration',
    schlieren: 0.32,
    wave: { color: '#fef3c7', midColor: '#f472b6', strength: 0.90 },
    plume: { style: 'redox_wave', color: '#7e22ce', secondaryColor: '#fbbf24', intensity: 0.82, swirlSpeed: 1.7 },
    wallStain: { opacity: 0.22, color: '#581c87' },
    acoustic: 'complex_swirl',
  },
  k2cr2o7_feso4: {
    family: 'redox_titration',
    schlieren: 0.34,
    // Luminous orange Cr2O7^2- -> deep emerald Cr3+ redox wavefront
    wave: { color: '#059669', midColor: '#d97706', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#059669', secondaryColor: '#ea580c', intensity: 0.84, swirlSpeed: 1.65 },
    wallStain: { opacity: 0.18, color: '#ea580c' },
    acoustic: 'complex_swirl',
  },
  k2cr2o7_c2h5oh_h2so4: {
    family: 'redox_titration',
    schlieren: 0.48,
    // Breathalyzer chemistry: orange Cr2O7^2- -> rich blue-emerald Cr3+
    wave: { color: '#0d9488', midColor: '#ca8a04', strength: 0.90 },
    plume: { style: 'redox_wave', color: '#0d9488', secondaryColor: '#ea580c', intensity: 0.86, swirlSpeed: 1.72 },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.36,
    acoustic: 'complex_swirl',
  },
  fecl3_ki: {
    family: 'redox_titration',
    schlieren: 0.28,
    wave: { color: '#78350f', midColor: '#d97706', strength: 0.86 },
    plume: { style: 'redox_wave', color: '#92400e', secondaryColor: '#f59e0b', intensity: 0.82, swirlSpeed: 1.55 },
    wallStain: { opacity: 0.20, color: '#78350f' },
    acoustic: 'complex_swirl',
  },
  h2o2_ki_h2so4: {
    family: 'redox_titration',
    schlieren: 0.32,
    wave: { color: '#78350f', midColor: '#d97706', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#92400e', secondaryColor: '#b45309', intensity: 0.84, swirlSpeed: 1.65 },
    wallStain: { opacity: 0.20, color: '#78350f' },
    acoustic: 'complex_swirl',
  },
  ki_cl2: {
    family: 'redox_titration',
    schlieren: 0.28,
    wave: { color: '#78350f', midColor: '#b45309', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#78350f', secondaryColor: '#d97706', intensity: 0.84, swirlSpeed: 1.65 },
    wallStain: { opacity: 0.22, color: '#78350f' },
    acoustic: 'complex_swirl',
  },
  cl2_kbr: {
    family: 'redox_titration',
    schlieren: 0.28,
    wave: { color: '#c2410c', midColor: '#f59e0b', strength: 0.86 },
    plume: { style: 'redox_wave', color: '#c2410c', secondaryColor: '#fb923c', intensity: 0.84, swirlSpeed: 1.65 },
    acoustic: 'complex_swirl',
  },
  kbr_cl2: {
    family: 'redox_titration',
    schlieren: 0.28,
    wave: { color: '#c2410c', midColor: '#f59e0b', strength: 0.86 },
    plume: { style: 'redox_wave', color: '#c2410c', secondaryColor: '#fb923c', intensity: 0.84, swirlSpeed: 1.65 },
    acoustic: 'complex_swirl',
  },
  na2s2o3_i2: {
    family: 'redox_titration',
    schlieren: 0.32,
    // Crisp iodometric endpoint: amber-brown snaps crystal clear!
    wave: { color: '#f8fafc', midColor: '#fde68a', strength: 0.92 },
    plume: { style: 'emulsion_clear', color: '#f8fafc', secondaryColor: '#d97706', intensity: 0.78, swirlSpeed: 1.9 },
    acoustic: 'complex_swirl',
  },
  iodate_iodide_acid: {
    family: 'redox_titration',
    schlieren: 0.30,
    wave: { color: '#92400e', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#78350f', secondaryColor: '#d97706', intensity: 0.85, swirlSpeed: 1.75 },
    acoustic: 'complex_swirl',
  },
  iodine_clock: {
    family: 'clock_colloid',
    schlieren: 0.24,
    // Clear induction -> abrupt midnight-indigo wavefront switch!
    wave: { color: '#0f172a', strength: 0.98, onset: 0.55 },
    plume: { style: 'redox_wave', color: '#1e1b4b', secondaryColor: '#0f172a', intensity: 0.90, swirlSpeed: 2.4 },
    acoustic: 'complex_swirl',
  },
  thiosulfate_acid_clock: {
    family: 'clock_colloid',
    schlieren: 0.22,
    tyndall: 0.92,
    wave: { color: '#fef9c3', strength: 0.78, onset: 0.15 },
    plume: { style: 'precipitate_cloud', color: '#fef9c3', secondaryColor: '#e0f2fe', intensity: 0.72, swirlSpeed: 1.05 },
    acoustic: 'precipitate_bloom',
  },

  // =========================================================================
  // 6. COMBUSTION, ALKALI METALS, FLAME TESTS & THERMAL SAFETY (16 handcrafted)
  // =========================================================================
  fe_cl2_burn: {
    family: 'combustion_flame', acoustic: 'none',
    blackbody: { glow: 1.5, color: '#ff9b39' },
    wallSublimate: { coverage: 0.35, color: '#703920' },
  },
  mg_o2_burn: {
    family: 'combustion_flame',
    blackbody: { glow: 2.2, color: '#fffbeb' },
    wallSublimate: { coverage: 0.36, color: '#f8fafc' },
    acoustic: 'vigorous_mg',
  },
  na_h2o: {
    family: 'combustion_flame',
    schlieren: 0.56,
    effervescence: { style: 'alkali_sizzle', bubbleColor: '#ffffff', intensity: 0.85, haloTint: '#f8fafc' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.42,
    acoustic: 'vigorous_mg',
  },
  k_h2o: {
    family: 'combustion_flame',
    schlieren: 0.66,
    blackbody: { glow: 1.4, color: '#e879f9' },
    effervescence: { style: 'alkali_sizzle', bubbleColor: '#fae8ff', intensity: 0.96, haloTint: '#e879f9' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.52,
    acoustic: 'vigorous_mg',
  },
  flame_cu: {
    family: 'combustion_flame',
    blackbody: { glow: 1.25, color: '#10b981' },
    acoustic: 'none',
  },
  flame_na: {
    family: 'combustion_flame',
    blackbody: { glow: 1.35, color: '#f59e0b' },
    acoustic: 'none',
  },
  flame_k: {
    family: 'combustion_flame',
    blackbody: { glow: 1.2, color: '#c084fc' },
    acoustic: 'none',
  },
  cuoh2_decomp: {
    family: 'thermal_safety',
    schlieren: 0.42,
    wave: { color: '#18181b', midColor: '#0f766e', strength: 0.86 },
    bottomLeaching: { color: '#18181b', secondaryColor: '#0284c7', intensity: 0.78, riseSpeed: 0.85 },
    wallCondensation: 0.68,
    thermalHint: 'exothermic_haze',
    acoustic: 'precipitate_bloom',
  },
  nahco3_heat: {
    family: 'thermal_safety',
    wallCondensation: 0.74,
    acoustic: 'co2_foam',
  },
  caco3_heat: {
    family: 'thermal_safety',
    blackbody: { glow: 0.85, color: '#fb923c' },
    acoustic: 'none',
  },
  cuso4_thermal_dehydration: {
    family: 'thermal_safety',
    wallCondensation: 0.84,
    wallStain: { opacity: 0.18, color: '#bae6fd' },
    acoustic: 'acid_dilution_hiss',
  },
  i2_sublimation: {
    family: 'thermal_safety',
    // Iridescent dark-violet needle crystals resublimating on cooler upper glass
    wallSublimate: { coverage: 0.88, color: '#581c87' },
    wallStain: { opacity: 0.34, color: '#4c1d95' },
    acoustic: 'none',
  },
  water_into_h2so4: {
    family: 'thermal_safety',
    schlieren: 0.96,
    plume: { style: 'emulsion_clear', color: '#fff7ed', secondaryColor: '#e0f2fe', intensity: 0.62, swirlSpeed: 2.1 },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.72,
    acoustic: 'acid_dilution_hiss',
  },
  ethene_combustion: {
    family: 'combustion_flame',
    blackbody: { glow: 1.35, color: '#fbbf24' },
    wallCondensation: 0.62,
    acoustic: 'none',
  },
  methane_combustion: {
    family: 'combustion_flame',
    blackbody: { glow: 1.15, color: '#38bdf8' },
    wallCondensation: 0.68,
    acoustic: 'none',
  },
  ethyne_combustion: {
    family: 'combustion_flame',
    blackbody: { glow: 1.65, color: '#fde047' },
    wallCondensation: 0.56,
    wallStain: { opacity: 0.32, color: '#18181b' },
    acoustic: 'none',
  },
  ethanol_combustion: {
    family: 'combustion_flame',
    blackbody: { glow: 1.1, color: '#60a5fa' },
    wallCondensation: 0.66,
    acoustic: 'none',
  },

  // =========================================================================
  // 7. PHYSICAL DISSOLUTIONS & THERMAL HYDRATION (5 handcrafted)
  // =========================================================================
  nh4no3_dissolution: {
    family: 'dissolution',
    schlieren: 0.72,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#bae6fd', intensity: 0.48, swirlSpeed: 1.15 },
    thermalHint: 'endothermic_chill',
    acoustic: 'none',
  },
  naoh_dissolution: {
    family: 'dissolution',
    schlieren: 0.78,
    plume: { style: 'emulsion_clear', color: '#fff7ed', secondaryColor: '#e0f2fe', intensity: 0.52, swirlSpeed: 1.65 },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.48,
    acoustic: 'acid_dilution_hiss',
  },
  cacl2_dissolution: {
    family: 'dissolution',
    schlieren: 0.74,
    plume: { style: 'emulsion_clear', color: '#fff7ed', secondaryColor: '#f0f9ff', intensity: 0.48, swirlSpeed: 1.55 },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.44,
    acoustic: 'acid_dilution_hiss',
  },
  h2so4_dilution: {
    family: 'dissolution',
    schlieren: 0.94,
    plume: { style: 'emulsion_clear', color: '#fff7ed', secondaryColor: '#e0f2fe', intensity: 0.58, swirlSpeed: 1.95 },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.66,
    acoustic: 'acid_dilution_hiss',
  },
  cao_water: {
    family: 'dissolution',
    schlieren: 0.84,
    tyndall: 0.72,
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.76, swirlSpeed: 1.7 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#cbd5e1', intensity: 0.84, riseSpeed: 1.35 },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.78,
    acoustic: 'acid_dilution_hiss',
  },

  // =========================================================================
  // 8. ORGANIC & INORGANIC LESSON EQUATIONS (30 handcrafted)
  // =========================================================================
  ethene_bromine: {
    family: 'organic_lesson',
    schlieren: 0.30,
    wave: { color: '#f8fafc', midColor: '#fdba74', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#ea580c', secondaryColor: '#f8fafc', intensity: 0.76, swirlSpeed: 1.55 },
    phaseInterface: { mode: 'forming', topTint: '#fef9c3', shimmerIntensity: 0.42 },
    acoustic: 'complex_swirl',
  },
  ethyne_bromine: {
    family: 'organic_lesson',
    schlieren: 0.32,
    wave: { color: '#f8fafc', midColor: '#fdba74', strength: 0.90 },
    plume: { style: 'redox_wave', color: '#ea580c', secondaryColor: '#f8fafc', intensity: 0.80, swirlSpeed: 1.65 },
    phaseInterface: { mode: 'forming', topTint: '#fef9c3', shimmerIntensity: 0.48 },
    acoustic: 'complex_swirl',
  },
  ethene_hydrogen: {
    family: 'organic_lesson',
    schlieren: 0.24,
    acoustic: 'none',
  },
  ethene_water: {
    family: 'organic_lesson',
    schlieren: 0.34,
    wallCondensation: 0.48,
    plume: { style: 'emulsion_clear', color: '#f0f9ff', secondaryColor: '#ffffff', intensity: 0.34, swirlSpeed: 1.2 },
    acoustic: 'none',
  },
  ethanol_sodium: {
    family: 'organic_lesson',
    schlieren: 0.34,
    effervescence: { style: 'zn_sparkle', bubbleColor: '#ffffff', intensity: 0.72, haloTint: '#f8fafc' },
    acoustic: 'fine_h2',
  },
  ethanol_cuo: {
    family: 'organic_lesson',
    blackbody: { glow: 0.92, color: '#f97316' },
    glint: { color: '#d97706', density: 0.62, flutterSpeed: 0.55, habit: 'copper_spangle' },
    wallCondensation: 0.56,
    meniscusOxidation: { color: '#b45309', intensity: 0.68 },
    acoustic: 'acid_dilution_hiss',
  },
  ethanol_dehydration: {
    family: 'organic_lesson',
    schlieren: 0.56,
    effervescence: { style: 'so2_simmer', bubbleColor: '#ffffff', intensity: 0.66, haloTint: '#f8fafc' },
    wallCondensation: 0.68,
    thermalHint: 'exothermic_haze',
    acoustic: 'fine_h2',
  },
  glycerol_cuoh2: {
    family: 'organic_lesson',
    schlieren: 0.36,
    // Sky-blue Cu(OH)2 gel dissolves into breathtaking royal sapphire-blue copper-polyol complex!
    wave: { color: '#1e40af', midColor: '#0284c7', strength: 0.92 },
    plume: { style: 'complex_tendril', color: '#1d4ed8', secondaryColor: '#38bdf8', intensity: 0.88, swirlSpeed: 1.55 },
    bottomLeaching: { color: '#1d4ed8', secondaryColor: '#60a5fa', intensity: 0.84, riseSpeed: 1.05 },
    acoustic: 'complex_swirl',
  },
  glucose_cuoh2_cold: {
    family: 'organic_lesson',
    schlieren: 0.36,
    wave: { color: '#1e40af', midColor: '#0284c7', strength: 0.92 },
    plume: { style: 'complex_tendril', color: '#1d4ed8', secondaryColor: '#38bdf8', intensity: 0.88, swirlSpeed: 1.52 },
    bottomLeaching: { color: '#1d4ed8', secondaryColor: '#60a5fa', intensity: 0.84, riseSpeed: 1.02 },
    acoustic: 'complex_swirl',
  },
  glucose_cuoh2_hot: {
    family: 'organic_lesson',
    // A matte oxide cloud in a fading blue solution. The particle field owns its color.
    schlieren: 0.25,
    tyndall: 0.18,
    plume: { style: 'precipitate_cloud', color: '#b84326', secondaryColor: '#c46334', intensity: 0.38, swirlSpeed: 0.82 },
    wallCondensation: 0.58,
    acoustic: 'precipitate_bloom',
  },
  phenol_naoh: {
    family: 'organic_lesson',
    schlieren: 0.42,
    // Cloudy milky phenol emulsion snaps crystal clear into soluble sodium phenoxide!
    wave: { color: '#f8fafc', strength: 0.72 },
    plume: { style: 'emulsion_clear', color: '#f8fafc', secondaryColor: '#fce7f3', intensity: 0.62, swirlSpeed: 1.5 },
    phaseInterface: { mode: 'clearing', topTint: '#fce7f3', shimmerIntensity: 0.56 },
    acoustic: 'complex_swirl',
  },
  phenol_bromine: {
    family: 'organic_lesson',
    tyndall: 0.78,
    wave: { color: '#f8fafc', midColor: '#fdba74', strength: 0.88 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#fed7aa', intensity: 0.84, swirlSpeed: 1.5 },
    // Snowy silky needles of 2,4,6-tribromophenol!
    glint: { color: '#ffffff', density: 0.78, flutterSpeed: 0.95, habit: 'silky_flake' },
    acoustic: 'precipitate_bloom',
  },
  aniline_bromine: {
    family: 'organic_lesson',
    tyndall: 0.78,
    wave: { color: '#f8fafc', midColor: '#fdba74', strength: 0.88 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#fed7aa', intensity: 0.84, swirlSpeed: 1.5 },
    glint: { color: '#ffffff', density: 0.76, flutterSpeed: 0.92, habit: 'silky_flake' },
    acoustic: 'precipitate_bloom',
  },
  acetic_carbonate: {
    family: 'organic_lesson',
    schlieren: 0.24,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.72, haloTint: '#f8fafc' },
    acoustic: 'co2_foam',
  },
  acetic_bicarbonate: {
    family: 'organic_lesson',
    schlieren: 0.24,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.76, haloTint: '#f8fafc' },
    thermalHint: 'endothermic_chill',
    acoustic: 'co2_foam',
  },
  ethyl_acetate_synthesis: {
    family: 'organic_lesson',
    schlieren: 0.50,
    // Immiscible aromatic ester forms a crisp glossy floating phase layer on top!
    phaseInterface: { mode: 'forming', topTint: '#fef9c3', shimmerIntensity: 0.74 },
    wallCondensation: 0.56,
    acoustic: 'complex_swirl',
  },
  ethyl_acetate_saponification: {
    family: 'organic_lesson',
    schlieren: 0.46,
    // Two-phase ester oil layer progressively dissolves into homogeneous clear soap solution
    phaseInterface: { mode: 'homogenizing', topTint: '#fef3c7', shimmerIntensity: 0.68 },
    plume: { style: 'emulsion_clear', color: '#fef9c3', secondaryColor: '#f8fafc', intensity: 0.44, swirlSpeed: 1.35 },
    wallCondensation: 0.52,
    acoustic: 'complex_swirl',
  },
  methyl_acetate_saponification: {
    family: 'organic_lesson',
    schlieren: 0.44,
    phaseInterface: { mode: 'homogenizing', topTint: '#fef3c7', shimmerIntensity: 0.64 },
    plume: { style: 'emulsion_clear', color: '#fef9c3', secondaryColor: '#f8fafc', intensity: 0.42, swirlSpeed: 1.35 },
    wallCondensation: 0.48,
    acoustic: 'complex_swirl',
  },
  sucrose_hydrolysis: {
    family: 'organic_lesson',
    schlieren: 0.36,
    plume: { style: 'emulsion_clear', color: '#fefce8', secondaryColor: '#f8fafc', intensity: 0.34, swirlSpeed: 1.15 },
    wallCondensation: 0.42,
    acoustic: 'none',
  },
  starch_hydrolysis: {
    family: 'organic_lesson',
    schlieren: 0.34,
    tyndall: 0.45,
    // Opalescent translucent starch colloid clears into transparent glucose solution
    plume: { style: 'emulsion_clear', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.46, swirlSpeed: 1.15 },
    phaseInterface: { mode: 'clearing', topTint: '#f1f5f9', shimmerIntensity: 0.38 },
    wallCondensation: 0.44,
    acoustic: 'none',
  },
  glucose_fermentation: {
    family: 'organic_lesson',
    tyndall: 0.34,
    effervescence: { style: 'fermentation_fine', bubbleColor: '#fefce8', intensity: 0.56, haloTint: '#fef9c3' },
    acoustic: 'co2_foam',
  },
  methylamine_hcl: {
    family: 'organic_lesson',
    schlieren: 0.42,
    tyndall: 0.28,
    plume: { style: 'emulsion_clear', color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.40, swirlSpeed: 1.5 },
    acoustic: 'none',
  },
  glycine_hcl: {
    family: 'organic_lesson',
    schlieren: 0.32,
    plume: { style: 'emulsion_clear', color: '#f0f9ff', secondaryColor: '#f8fafc', intensity: 0.30, swirlSpeed: 1.25 },
    acoustic: 'none',
  },
  glycine_naoh: {
    family: 'organic_lesson',
    schlieren: 0.32,
    plume: { style: 'emulsion_clear', color: '#f0f9ff', secondaryColor: '#f8fafc', intensity: 0.30, swirlSpeed: 1.25 },
    acoustic: 'none',
  },
  cuo_hcl: {
    family: 'organic_lesson',
    schlieren: 0.38,
    // Jet-black CuO leaches vibrant turquoise-emerald CuCl2 plumes upward!
    wave: { color: '#0d9488', strength: 0.84 },
    plume: { style: 'leaching_rise', color: '#0d9488', secondaryColor: '#2dd4bf', intensity: 0.80, swirlSpeed: 1.32 },
    bottomLeaching: { color: '#0d9488', secondaryColor: '#14b8a6', intensity: 0.88, riseSpeed: 1.05 },
    acoustic: 'complex_swirl',
  },
  fe2o3_hcl: {
    family: 'organic_lesson',
    schlieren: 0.38,
    // Rust-red Fe2O3 leaches warm amber-gold FeCl3 plumes upward!
    wave: { color: '#d97706', strength: 0.84 },
    plume: { style: 'leaching_rise', color: '#d97706', secondaryColor: '#fbbf24', intensity: 0.80, swirlSpeed: 1.30 },
    bottomLeaching: { color: '#b45309', secondaryColor: '#f59e0b', intensity: 0.88, riseSpeed: 1.02 },
    wallStain: { opacity: 0.22, color: '#b45309' },
    acoustic: 'complex_swirl',
  },
  cuoh2_hcl: {
    family: 'organic_lesson',
    schlieren: 0.36,
    wave: { color: '#0891b2', strength: 0.80 },
    plume: { style: 'leaching_rise', color: '#0891b2', secondaryColor: '#38bdf8', intensity: 0.78, swirlSpeed: 1.38 },
    bottomLeaching: { color: '#0284c7', secondaryColor: '#22d3ee', intensity: 0.84, riseSpeed: 1.15 },
    acoustic: 'complex_swirl',
  },
  aloh3_hcl: {
    family: 'organic_lesson',
    schlieren: 0.42,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.54, swirlSpeed: 1.42 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.62, riseSpeed: 1.12 },
    acoustic: 'complex_swirl',
  },

  // =========================================================================
  // EXPANDED CURRICULUM-WIDE OPTICAL, MICRO-VFX & ACOUSTIC PROFILES (55)
  // =========================================================================
  fe_agno3: {
    family: 'redox_displacement',
    schlieren: 0.34,
    // Dense velvety grey-silver moss on iron (matte/fuzzy, much less specular than Cu+AgNO3)
    bottomLeaching: { color: '#a7f3d0', secondaryColor: '#94a3b8', intensity: 0.68, riseSpeed: 0.88 },
    plume: { style: 'leaching_rise', color: '#a7f3d0', secondaryColor: '#cbd5e1', intensity: 0.52, swirlSpeed: 0.95 },
    acoustic: 'complex_swirl',
  },
  fe_cucl2: {
    family: 'redox_displacement',
    schlieren: 0.44,
    // Aggressive Cl⁻ depassivation & pitting -> rough dark brick-brown nodular copper crust
    bottomLeaching: { color: '#6ee7b7', secondaryColor: '#8c3b22', intensity: 0.74, riseSpeed: 1.05 },
    plume: { style: 'leaching_rise', color: '#14b8a6', secondaryColor: '#d1fae5', intensity: 0.58, swirlSpeed: 1.1 },
    acoustic: 'complex_swirl',
  },
  al_cuso4: {
    family: 'redox_displacement',
    schlieren: 0.46,
    // Al₂O₃ passivation restricts reaction to localized globular copper rosettes at defects
    bottomLeaching: { color: '#38bdf8', secondaryColor: '#a84a2a', intensity: 0.58, riseSpeed: 0.95 },
    plume: { style: 'leaching_rise', color: '#0284c7', secondaryColor: '#e0f2fe', intensity: 0.48, swirlSpeed: 0.95 },
    acoustic: 'complex_swirl',
  },
  al_cucl2: {
    family: 'redox_displacement',
    schlieren: 0.82,
    // Exothermic Cl⁻ breakdown of Al₂O₃ -> voluminous coral-like brick-red spongy copper + H₂ bubbles
    bottomLeaching: { color: '#14b8a6', secondaryColor: '#9c3b1e', intensity: 0.85, riseSpeed: 1.48 },
    plume: { style: 'redox_wave', color: '#0d9488', secondaryColor: '#f8fafc', intensity: 0.74, swirlSpeed: 1.55 },
    effervescence: { style: 'zn_sparkle', bubbleColor: '#ffffff', intensity: 0.66, haloTint: '#ccfbf1' },
    thermalHint: 'exothermic_haze',
    wallCondensation: 0.52,
    acoustic: 'vigorous_mg',
  },
  al_agno3: {
    family: 'redox_displacement',
    schlieren: 0.48,
    // Localized dark grey-silver spongy clumps at oxide breaches with micro-H₂ fizz
    bottomLeaching: { color: '#94a3b8', secondaryColor: '#f8fafc', intensity: 0.54, riseSpeed: 0.95 },
    plume: { style: 'leaching_rise', color: '#cbd5e1', secondaryColor: '#f8fafc', intensity: 0.44, swirlSpeed: 0.95 },
    effervescence: { style: 'fe_gentle', bubbleColor: '#f8fafc', intensity: 0.34, haloTint: '#e2e8f0' },
    acoustic: 'complex_swirl',
  },
  zn_cucl2: {
    family: 'redox_displacement',
    schlieren: 0.54,
    // Fast dark reddish-brown spongy mossy copper tufts on etched Zn
    bottomLeaching: { color: '#0d9488', secondaryColor: '#6b331e', intensity: 0.72, riseSpeed: 1.2 },
    plume: { style: 'leaching_rise', color: '#14b8a6', secondaryColor: '#ffffff', intensity: 0.56, swirlSpeed: 1.25 },
    acoustic: 'complex_swirl',
  },
  zn_feso4: {
    family: 'redox_displacement',
    schlieren: 0.28,
    // Slow thin dull matte charcoal-grey Fe film darkening Zn (no sparkle!)
    bottomLeaching: { color: '#a7f3d0', secondaryColor: '#64748b', intensity: 0.46, riseSpeed: 0.75 },
    acoustic: 'none',
  },
  mg_feso4: {
    family: 'redox_displacement',
    schlieren: 0.48,
    // Vigorous Mg reduction + H₂ hydrolysis -> dark charcoal-black powdery Fe crust
    bottomLeaching: { color: '#6ee7b7', secondaryColor: '#3f444c', intensity: 0.60, riseSpeed: 1.1 },
    effervescence: { style: 'fe_gentle', bubbleColor: '#f8fafc', intensity: 0.42, haloTint: '#ecfdf5' },
    acoustic: 'fine_h2',
  },
  mg_agno3: {
    family: 'redox_displacement',
    schlieren: 0.62,
    // Extreme ΔE° (3.17 V) + vigorous H₂ turbulence -> matte charcoal-grey powdery/spongy Ag
    bottomLeaching: { color: '#64748b', secondaryColor: '#e2e8f0', intensity: 0.66, riseSpeed: 1.3 },
    plume: { style: 'leaching_rise', color: '#94a3b8', secondaryColor: '#f8fafc', intensity: 0.52, swirlSpeed: 1.25 },
    effervescence: { style: 'zn_sparkle', bubbleColor: '#ffffff', intensity: 0.58, haloTint: '#f1f5f9' },
    thermalHint: 'exothermic_haze',
    acoustic: 'vigorous_mg',
  },
  zn_pbno32: {
    family: 'redox_displacement',
    schlieren: 0.32,
    // Lead Tree (Arbor Saturni): broad, flat lustrous blue-grey metallic fern blades catching soft metallic glints
    glint: { color: '#94a3b8', density: 0.72, flutterSpeed: 0.52, habit: 'silky_flake' },
    plume: { style: 'leaching_rise', color: '#cbd5e1', secondaryColor: '#f8fafc', intensity: 0.44, swirlSpeed: 0.85 },
    acoustic: 'complex_swirl',
  },
  fe_fecl3: {
    family: 'redox_displacement',
    schlieren: 0.46,
    wave: { color: '#d1fae5', strength: 0.72 },
    bottomLeaching: { color: '#6ee7b7', secondaryColor: '#d97706', intensity: 0.76, riseSpeed: 1.05 },
    plume: { style: 'redox_wave', color: '#6ee7b7', secondaryColor: '#f59e0b', intensity: 0.68, swirlSpeed: 1.15 },
    acoustic: 'complex_swirl',
  },
  cu_fecl3: {
    family: 'redox_displacement',
    schlieren: 0.52,
    wave: { color: '#0d9488', strength: 0.78 },
    bottomLeaching: { color: '#14b8a6', secondaryColor: '#d97706', intensity: 0.84, riseSpeed: 1.12 },
    plume: { style: 'redox_wave', color: '#0d9488', secondaryColor: '#f59e0b', intensity: 0.72, swirlSpeed: 1.2 },
    acoustic: 'complex_swirl',
  },
  li_h2o: {
    family: 'combustion_flame',
    schlieren: 0.72,
    effervescence: { style: 'alkali_sizzle', bubbleColor: '#f8fafc', intensity: 0.88, haloTint: '#fca5a5' },
    plume: { style: 'indicator_bloom', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.48, swirlSpeed: 1.65 },
    acoustic: 'vigorous_mg',
  },
  ca_h2o: {
    family: 'gas_evolution',
    schlieren: 0.68,
    tyndall: 0.68,
    effervescence: { style: 'mg_violent', bubbleColor: '#ffffff', intensity: 0.92, haloTint: '#f1f5f9' },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.78, swirlSpeed: 1.45 },
    acoustic: 'vigorous_mg',
  },
  cao_h2o_slaking: {
    family: 'dissolution',
    schlieren: 0.88,
    tyndall: 0.72,
    bottomLeaching: { color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.82, riseSpeed: 1.35 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#f1f5f9', intensity: 0.75, swirlSpeed: 1.3 },
    acoustic: 'acid_dilution_hiss',
  },
  cuo_hcl_dissolve: {
    family: 'acid_base',
    schlieren: 0.46,
    bottomLeaching: { color: '#0d9488', secondaryColor: '#38bdf8', intensity: 0.88, riseSpeed: 1.15 },
    plume: { style: 'leaching_rise', color: '#14b8a6', secondaryColor: '#0284c7', intensity: 0.72, swirlSpeed: 1.18 },
    acoustic: 'complex_swirl',
  },
  cuo_h2so4_dissolve: {
    family: 'acid_base',
    schlieren: 0.46,
    bottomLeaching: { color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.88, riseSpeed: 1.15 },
    plume: { style: 'leaching_rise', color: '#0284c7', secondaryColor: '#7dd3fc', intensity: 0.72, swirlSpeed: 1.18 },
    acoustic: 'complex_swirl',
  },
  fe2o3_hcl_dissolve: {
    family: 'acid_base',
    schlieren: 0.44,
    bottomLeaching: { color: '#d97706', secondaryColor: '#f59e0b', intensity: 0.86, riseSpeed: 1.05 },
    plume: { style: 'leaching_rise', color: '#d97706', secondaryColor: '#fde68a', intensity: 0.7, swirlSpeed: 1.12 },
    acoustic: 'complex_swirl',
  },
  fe2o3_h2so4_dissolve: {
    family: 'acid_base',
    schlieren: 0.42,
    bottomLeaching: { color: '#f59e0b', secondaryColor: '#fef3c7', intensity: 0.78, riseSpeed: 1.02 },
    plume: { style: 'leaching_rise', color: '#fbbf24', secondaryColor: '#fef3c7', intensity: 0.64, swirlSpeed: 1.08 },
    acoustic: 'complex_swirl',
  },
  mgo_hcl: {
    family: 'acid_base',
    schlieren: 0.56,
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.58, riseSpeed: 1.12 },
    plume: { style: 'emulsion_clear', color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.5, swirlSpeed: 1.2 },
    acoustic: 'complex_swirl',
  },
  cuoh2_hcl_dissolve: {
    family: 'acid_base',
    schlieren: 0.44,
    bottomLeaching: { color: '#0d9488', secondaryColor: '#38bdf8', intensity: 0.84, riseSpeed: 1.2 },
    plume: { style: 'emulsion_clear', color: '#0d9488', secondaryColor: '#7dd3fc', intensity: 0.68, swirlSpeed: 1.35 },
    acoustic: 'complex_swirl',
  },
  cuoh2_h2so4_dissolve: {
    family: 'acid_base',
    schlieren: 0.44,
    bottomLeaching: { color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.84, riseSpeed: 1.2 },
    plume: { style: 'emulsion_clear', color: '#0284c7', secondaryColor: '#7dd3fc', intensity: 0.68, swirlSpeed: 1.35 },
    acoustic: 'complex_swirl',
  },
  aloh3_hcl_dissolve: {
    family: 'acid_base',
    schlieren: 0.45,
    plume: { style: 'emulsion_clear', color: '#e0f2fe', secondaryColor: '#f8fafc', intensity: 0.56, swirlSpeed: 1.38 },
    bottomLeaching: { color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.62, riseSpeed: 1.15 },
    acoustic: 'complex_swirl',
  },
  fe_h2so4_dil: {
    family: 'gas_evolution',
    schlieren: 0.36,
    effervescence: { style: 'fe_gentle', bubbleColor: '#f8fafc', intensity: 0.72, haloTint: '#d1fae5' },
    bottomLeaching: { color: '#a7f3d0', secondaryColor: '#d1fae5', intensity: 0.58, riseSpeed: 0.95 },
    acoustic: 'fine_h2',
  },
  mg_h2so4_dil: {
    family: 'gas_evolution',
    schlieren: 0.74,
    effervescence: { style: 'mg_violent', bubbleColor: '#ffffff', intensity: 0.96, haloTint: '#e0f2fe' },
    acoustic: 'vigorous_mg',
  },
  al_h2so4_dil: {
    family: 'gas_evolution',
    schlieren: 0.68,
    effervescence: { style: 'al_surge', bubbleColor: '#ffffff', intensity: 0.92, haloTint: '#f1f5f9', delayedSurge: true },
    acoustic: 'vigorous_mg',
  },
  fe_hno3_dil: {
    family: 'gas_evolution',
    schlieren: 0.58,
    effervescence: { style: 'cu_nitric', bubbleColor: '#fef3c7', intensity: 0.84, haloTint: '#f59e0b' },
    bottomLeaching: { color: '#d97706', secondaryColor: '#fbbf24', intensity: 0.8, riseSpeed: 1.15 },
    meniscusOxidation: { color: '#b45309', intensity: 0.62 },
    acoustic: 'fine_h2',
  },
  zn_naoh_h2: {
    family: 'gas_evolution',
    schlieren: 0.42,
    effervescence: { style: 'zn_sparkle', bubbleColor: '#f8fafc', intensity: 0.68, haloTint: '#e2e8f0' },
    acoustic: 'fine_h2',
  },
  ch3cooh_mg: {
    family: 'gas_evolution',
    schlieren: 0.38,
    effervescence: { style: 'zn_sparkle', bubbleColor: '#ffffff', intensity: 0.78, haloTint: '#f8fafc' },
    acoustic: 'fine_h2',
  },
  ch3cooh_zn: {
    family: 'gas_evolution',
    schlieren: 0.28,
    effervescence: { style: 'fe_gentle', bubbleColor: '#f8fafc', intensity: 0.62, haloTint: '#f8fafc' },
    acoustic: 'fine_h2',
  },
  ch3cooh_cuoh2: {
    family: 'acid_base',
    schlieren: 0.38,
    bottomLeaching: { color: '#0284c7', secondaryColor: '#38bdf8', intensity: 0.78, riseSpeed: 1.05 },
    plume: { style: 'emulsion_clear', color: '#0284c7', secondaryColor: '#7dd3fc', intensity: 0.64, swirlSpeed: 1.2 },
    acoustic: 'complex_swirl',
  },
  ch3cooh_koh: {
    family: 'acid_base',
    schlieren: 0.54,
    acoustic: 'complex_swirl',
  },
  cuso4_bacl2: {
    family: 'precipitation',
    tyndall: 0.78,
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#38bdf8', intensity: 0.88, swirlSpeed: 1.35 },
    acoustic: 'precipitate_bloom',
  },
  agno3_hcl: {
    family: 'precipitation',
    tyndall: 0.82,
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#e2e8f0', intensity: 0.9, swirlSpeed: 1.4 },
    acoustic: 'precipitate_bloom',
  },
  agno3_fecl3: {
    family: 'precipitation',
    tyndall: 0.76,
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#fde68a', intensity: 0.86, swirlSpeed: 1.35 },
    acoustic: 'precipitate_bloom',
  },
  fecl3_nh3: {
    family: 'precipitation',
    tyndall: 0.68,
    plume: { style: 'precipitate_cloud', color: '#92400e', secondaryColor: '#b45309', intensity: 0.9, swirlSpeed: 1.3 },
    acoustic: 'precipitate_bloom',
  },
  alcl3_nh3: {
    family: 'precipitation',
    tyndall: 0.86,
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e0f2fe', intensity: 0.84, swirlSpeed: 1.25 },
    acoustic: 'precipitate_bloom',
  },
  i2_starch: {
    family: 'indicator',
    wave: { color: '#1e1b4b', strength: 0.95 },
    plume: { style: 'complex_tendril', color: '#1e1b4b', secondaryColor: '#312e81', intensity: 0.94, swirlSpeed: 1.55 },
    acoustic: 'complex_swirl',
  },
  kclo3_decomp: {
    family: 'thermal_safety',
    schlieren: 0.65,
    effervescence: { style: 'catalytic_o2', bubbleColor: '#ffffff', intensity: 0.88, haloTint: '#e0f2fe' },
    acoustic: 'o2_catalytic',
  },
  nh42cr2o7_volcano: {
    family: 'combustion_flame',
    schlieren: 0.92,
    glint: { color: '#fb923c', density: 0.95, flutterSpeed: 1.45, habit: 'copper_spangle' },
    acoustic: 'vigorous_mg',
  },
  kmno4_na2so3_h2so4: {
    family: 'redox_titration',
    schlieren: 0.56,
    wave: { color: '#fdf2f8', strength: 0.92 },
    plume: { style: 'redox_wave', color: '#fdf2f8', secondaryColor: '#7e22ce', intensity: 0.85, swirlSpeed: 1.55 },
    acoustic: 'complex_swirl',
  },
  na2co3_caoh2: {
    family: 'precipitation',
    tyndall: 0.78,
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#f1f5f9', intensity: 0.84, swirlSpeed: 1.25 },
    acoustic: 'precipitate_bloom',
  },
  na2co3_h2so4: {
    family: 'gas_evolution',
    schlieren: 0.45,
    effervescence: { style: 'carbonate_froth', bubbleColor: '#ffffff', intensity: 0.94, haloTint: '#f8fafc' },
    acoustic: 'co2_foam',
  },
  glucose_tollens_mirror: {
    family: 'organic_lesson',
    schlieren: 0.42,
    // Authentic Tollens progression: transient warm smoky-brown colloidal Ag haze -> smooth inner-wall chrome mirror
    tyndall: 0.36,
    plume: { style: 'precipitate_cloud', color: '#78716c', secondaryColor: '#cbd5e1', intensity: 0.52, swirlSpeed: 0.9 },
    acoustic: 'complex_swirl',
  },
  ch3cho_tollens_mirror: {
    family: 'organic_lesson',
    schlieren: 0.44,
    tyndall: 0.38,
    plume: { style: 'precipitate_cloud', color: '#78716c', secondaryColor: '#d6d3d1', intensity: 0.56, swirlSpeed: 0.95 },
    acoustic: 'complex_swirl',
  },
  hcho_tollens_mirror: {
    family: 'organic_lesson',
    schlieren: 0.48,
    tyndall: 0.42,
    plume: { style: 'precipitate_cloud', color: '#6b6560', secondaryColor: '#e2e8f0', intensity: 0.60, swirlSpeed: 1.05 },
    acoustic: 'complex_swirl',
  },
  glucose_cuoh2_complex: {
    family: 'coordination',
    schlieren: 0.46,
    bottomLeaching: { color: '#1d4ed8', secondaryColor: '#3b82f6', intensity: 0.92, riseSpeed: 1.22 },
    plume: { style: 'complex_tendril', color: '#1d4ed8', secondaryColor: '#2563eb', intensity: 0.88, swirlSpeed: 1.38 },
    acoustic: 'complex_swirl',
  },
  glycerol_cuoh2_complex: {
    family: 'coordination',
    schlieren: 0.48,
    bottomLeaching: { color: '#1e3a8a', secondaryColor: '#2563eb', intensity: 0.94, riseSpeed: 1.24 },
    plume: { style: 'complex_tendril', color: '#1e3a8a', secondaryColor: '#1d4ed8', intensity: 0.9, swirlSpeed: 1.42 },
    acoustic: 'complex_swirl',
  },
  saccharose_cuoh2_complex: {
    family: 'coordination',
    schlieren: 0.44,
    bottomLeaching: { color: '#1d4ed8', secondaryColor: '#3b82f6', intensity: 0.9, riseSpeed: 1.18 },
    plume: { style: 'complex_tendril', color: '#1d4ed8', secondaryColor: '#2563eb', intensity: 0.86, swirlSpeed: 1.35 },
    acoustic: 'complex_swirl',
  },
  ethanol_na_sandbox: {
    family: 'organic_lesson',
    schlieren: 0.4,
    effervescence: { style: 'fe_gentle', bubbleColor: '#ffffff', intensity: 0.72, haloTint: '#f8fafc' },
    acoustic: 'fine_h2',
  },
  esterification_ethyl_acetate_sandbox: {
    family: 'organic_lesson',
    schlieren: 0.68,
    phaseInterface: { mode: 'forming', topTint: '#fef9c3', shimmerIntensity: 0.88 },
    plume: { style: 'complex_tendril', color: '#fef9c3', secondaryColor: '#f8fafc', intensity: 0.52, swirlSpeed: 1.05 },
    acoustic: 'complex_swirl',
  },
  phenol_br2_sandbox: {
    family: 'organic_lesson',
    tyndall: 0.84,
    wave: { color: '#f8fafc', strength: 0.85 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#fb923c', intensity: 0.9, swirlSpeed: 1.45 },
    acoustic: 'precipitate_bloom',
  },
  br2_ki: {
    family: 'redox_titration',
    schlieren: 0.42,
    wave: { color: '#92400e', strength: 0.85 },
    plume: { style: 'redox_wave', color: '#92400e', secondaryColor: '#ea580c', intensity: 0.84, swirlSpeed: 1.38 },
    acoustic: 'complex_swirl',
  },
  br2_na2so3: {
    family: 'redox_titration',
    schlieren: 0.46,
    wave: { color: '#f8fafc', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#f8fafc', secondaryColor: '#ea580c', intensity: 0.8, swirlSpeed: 1.4 },
    acoustic: 'complex_swirl',
  },
  glucose_br2: {
    family: 'organic_lesson',
    schlieren: 0.36,
    wave: { color: '#f8fafc', strength: 0.8 },
    plume: { style: 'redox_wave', color: '#f8fafc', secondaryColor: '#fb923c', intensity: 0.72, swirlSpeed: 1.18 },
    acoustic: 'complex_swirl',
  },
  cl2_naoh: {
    family: 'redox_titration',
    schlieren: 0.42,
    wave: { color: '#fef9c3', strength: 0.76 },
    plume: { style: 'redox_wave', color: '#fef9c3', secondaryColor: '#bef264', intensity: 0.72, swirlSpeed: 1.3 },
    acoustic: 'complex_swirl',
  },
  h2s_cuso4: {
    family: 'precipitation',
    tyndall: 0.88,
    wave: { color: '#18181b', strength: 0.92 },
    plume: { style: 'precipitate_cloud', color: '#18181b', secondaryColor: '#27272a', intensity: 0.92, swirlSpeed: 1.35 },
    acoustic: 'precipitate_bloom',
  },
  h2s_pbno32: {
    family: 'precipitation',
    tyndall: 0.9,
    wave: { color: '#18181b', strength: 0.94 },
    plume: { style: 'precipitate_cloud', color: '#18181b', secondaryColor: '#3f3f46', intensity: 0.94, swirlSpeed: 1.4 },
    acoustic: 'precipitate_bloom',
  },
  h2s_agno3: {
    family: 'precipitation',
    tyndall: 0.86,
    wave: { color: '#27272a', strength: 0.9 },
    plume: { style: 'precipitate_cloud', color: '#27272a', secondaryColor: '#18181b', intensity: 0.9, swirlSpeed: 1.35 },
    acoustic: 'precipitate_bloom',
  },
  so2_br2: {
    family: 'redox_titration',
    schlieren: 0.48,
    wave: { color: '#f8fafc', strength: 0.88 },
    plume: { style: 'redox_wave', color: '#f8fafc', secondaryColor: '#ea580c', intensity: 0.82, swirlSpeed: 1.4 },
    acoustic: 'complex_swirl',
  },
  so2_kmno4: {
    family: 'redox_titration',
    schlieren: 0.48,
    wave: { color: '#fdf2f8', strength: 0.92 },
    plume: { style: 'redox_wave', color: '#fdf2f8', secondaryColor: '#9333ea', intensity: 0.86, swirlSpeed: 1.45 },
    acoustic: 'complex_swirl',
  },
  so2_caoh2: {
    family: 'precipitation',
    tyndall: 0.82,
    wave: { color: '#f8fafc', strength: 0.82 },
    plume: { style: 'precipitate_cloud', color: '#f8fafc', secondaryColor: '#e2e8f0', intensity: 0.82, swirlSpeed: 1.3 },
    acoustic: 'precipitate_bloom',
  },
  co2_baoh2: {
    family: 'precipitation',
    tyndall: 0.84,
    wave: { color: '#ffffff', strength: 0.84 },
    plume: { style: 'precipitate_cloud', color: '#ffffff', secondaryColor: '#f1f5f9', intensity: 0.84, swirlSpeed: 1.3 },
    acoustic: 'precipitate_bloom',
  },
};

/**
 * Alias map bridging DETERMINISTIC_REACTIONS IDs, recipe IDs, and curriculum keys
 * to their canonical handcrafted EquationVisualProfile.
 */
const ALIASES: Record<string, string> = {
  hcl_naoh_neutralization: 'hcl_naoh',
  h2so4_naoh_neutralization: 'h2so4_naoh',
  hno3_naoh_neutralization: 'hno3_naoh',
  ch3cooh_naoh_aqueous: 'ch3cooh_naoh',
  ch3cooh_koh_aqueous: 'ch3cooh_naoh',
  sodium_acetate_hcl: 'ch3cooh_naoh',
  potassium_acetate_hcl: 'ch3cooh_naoh',
  bacl2_h2so4_precipitate: 'bacl2_h2so4',
  bacl2_na2so4_conservation: 'bacl2_na2so4',
  bacl2_na2so4_precip: 'bacl2_na2so4',
  agno3_nacl_precipitate: 'agno3_nacl',
  agno3_hcl_precipitate: 'agno3_nacl',
  agno3_ki_precipitate: 'agno3_ki',
  golden_rain_pbi2: 'pbno32_ki',
  golden_rain: 'pbno32_ki',
  cuso4_naoh_precipitate: 'cuso4_naoh',
  fecl3_naoh_precipitate: 'fecl3_naoh',
  feoh3_hcl_dissolution: 'feoh3_hcl',
  cacl2_na2co3_precipitate: 'cacl2_na2co3',
  limewater_co2_milky: 'caoh2_co2',
  alcl3_naoh_precipitate: 'alcl3_naoh',
  alcl3_naoh_aluminate: 'alcl3_naoh_excess',
  al2so43_naoh_aluminate: 'al2so43_naoh_excess',
  al2so4_naoh_amphoteric: 'al2so43_naoh',
  aloh3_naoh_dissolution: 'aloh3_naoh',
  cuso4_nh3_hydroxide: 'cuso4_naoh',
  cuso4_nh3_complex: 'cuso4_nh3',
  cuoh2_nh3_complex: 'cuso4_nh3',
  agcl_nh3_complex: 'agcl_nh3',
  fecl3_kscn_complex: 'fecl3_kscn',
  fe_cuso4_displacement: 'fe_cuso4',
  zn_cuso4_displacement: 'zn_cuso4',
  caco3_hcl_gas: 'caco3_hcl',
  na2co3_hcl_gas: 'na2co3_hcl',
  nahco3_hcl_gas: 'nahco3_hcl',
  zn_hcl_gas: 'zn_hcl',
  mg_hcl_gas: 'mg_hcl',
  fe_hcl_gas: 'fe_hcl',
  h2o2_mno2_decomposition: 'h2o2_mno2',
  h2o2_mno2_gas: 'h2o2_mno2',
  nh3_hcl_fumes: 'nh3_hcl',
  nh4cl_naoh_aqueous: 'nh4cl_naoh',
  cuoh2_thermal_decomposition: 'cuoh2_decomp',
  iodine_sublimation: 'i2_sublimation',
  water_into_conc_h2so4_explosion: 'water_into_h2so4',
  sodium_water_reaction: 'na_h2o',
  potassium_water_reaction: 'k_h2o',
  cu_conc_h2so4_heated: 'cu_conc_h2so4',
  kmno4_oxalic_redox: 'kmno4_oxalic',
  k2cr2o7_naoh_equilibrium: 'k2cr2o7_naoh',
  na2s2o3_hcl_turbidity: 'thiosulfate_acid_clock',
  glucose_complex_alkaline: 'glucose_cuoh2_hot',
  burn_magnesium: 'mg_o2_burn',
  flame_test_copper: 'flame_cu',
  flame_test_sodium: 'flame_na',
  flame_test_potassium: 'flame_k',
};

/**
 * Looks up the handcrafted optical/micro-VFX/acoustic profile for any reaction program ID
 * or deterministic reaction ID (case-insensitive, alias-normalized).
 */
export function getEquationVisualProfile(reactionId?: string | null): EquationVisualProfile | null {
  if (!reactionId) return null;
  const raw = reactionId.toLowerCase().trim();
  if (PROFILES[raw]) return PROFILES[raw];
  const aliased = ALIASES[raw];
  if (aliased && PROFILES[aliased]) return PROFILES[aliased];

  const normalized = raw.replace(/[\s()]/g, '').replace(/\+/g, '_');
  if (PROFILES[normalized]) return PROFILES[normalized];
  const normAliased = ALIASES[normalized];
  if (normAliased && PROFILES[normAliased]) return PROFILES[normAliased];

  return null;
}

export function getAllEquationVisualProfileIds(): string[] {
  return Object.keys(PROFILES);
}
