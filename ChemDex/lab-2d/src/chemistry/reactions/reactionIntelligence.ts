/**
 * Smart Chemical Reaction Intelligence & Physical Gating (Lab-3D Parity)
 *
 * Implements authentic laboratory reaction rules:
 *   1. Passive oxide film inhibition (Al, Fe, Cr in cold conc. HNO3 / H2SO4 < 45°C)
 *   2. Oxidizing acid H2-evolution guard (HNO3 / conc. H2SO4 never liberate H2 with metals)
 *   3. Solubility product (Ksp) supersaturation thresholds for key precipitates
 *   4. Smart unmet-condition diagnostics (passivation, dry solids, inert N2, catalyst, acid medium, heat)
 *   5. Energy-conserving calorimetric liquid mixing temperature (T_mix)
 */

import type { SubstanceQuantity } from '../../types/chemistry';
import { normalizeFormula } from '../core/formula';
import { REACTION_DATABASE } from './reactionDatabase';

const PASSIVATED_METALS = new Set(['AL', 'FE', 'CR']);
export const PASSIVATION_BREAK_TEMP_C = 45;

export interface PassivationCheckResult {
  passivated: boolean;
  metal?: string;
  acid?: 'HNO3' | 'H2SO4';
}

export interface SmartConditionDiagnostic {
  code:
    | 'PASSIVATED_METAL'
    | 'DRY_SOLIDS_NEED_WATER'
    | 'INERT_ATMOSPHERE'
    | 'NEEDS_CATALYST'
    | 'NEEDS_ACID_MEDIUM'
    | 'NEEDS_HEAT';
  reactionId?: string;
  equation?: string;
  minTemp_c?: number;
  label_vi: string;
  label_en: string;
}

/** Computes effective acid mass fraction w = m_acid / (m_acid + m_H2O) and molarity M. */
export function computeAcidStrength(
  contents: readonly SubstanceQuantity[],
  volume_ml: number,
  acidFormula: 'HNO3' | 'H2SO4'
): { massFraction: number | null; molarity_M: number; present: boolean } {
  let acidMoles = 0;
  let acidMass = 0;
  let waterMass = 0;
  let explicitConc_M = 0;

  for (const item of contents) {
    if (item.moles <= 1e-7) continue;
    const norm = normalizeFormula(item.formula);
    if (norm === acidFormula && (item.state === 'aq' || item.state === 'l')) {
      acidMoles += item.moles;
      acidMass += Math.max(0, item.mass_g);
      if (typeof item.concentration_M === 'number' && item.concentration_M > explicitConc_M) {
        explicitConc_M = item.concentration_M;
      }
    } else if (norm === 'H2O' && item.state !== 'g') {
      waterMass += Math.max(0, item.mass_g);
    }
  }

  if (acidMoles <= 1e-7) {
    return { massFraction: null, molarity_M: 0, present: false };
  }

  const computedM = volume_ml > 1e-4 ? acidMoles / (volume_ml / 1000) : explicitConc_M || 18;
  const molarity_M = Math.max(computedM, explicitConc_M);
  const totalMass = acidMass + waterMass;
  const massFraction = waterMass > 1e-4 && totalMass > 0 ? acidMass / totalMass : null;

  return { massFraction, molarity_M, present: true };
}

/**
 * Detects passive oxide-film inhibition of solid Al, Fe, or Cr in cold concentrated
 * HNO3 (w >= 0.45 or M >= 8) or H2SO4 (w >= 0.70 or M >= 10) below 45 °C.
 */
export function isMetalPassivatedInColdConcAcid(
  contents: readonly SubstanceQuantity[],
  volume_ml: number,
  temperature_c: number,
  isHeated = false
): PassivationCheckResult {
  if (isHeated || !Number.isFinite(temperature_c) || temperature_c >= PASSIVATION_BREAK_TEMP_C) {
    return { passivated: false };
  }

  const metalItem = contents.find(
    (c) => c.state === 's' && c.moles > 1e-6 && PASSIVATED_METALS.has(normalizeFormula(c.formula))
  );
  if (!metalItem) return { passivated: false };

  const metalNorm = normalizeFormula(metalItem.formula);
  const metalDisplay = metalNorm === 'AL' ? 'Al' : metalNorm === 'FE' ? 'Fe' : 'Cr';

  const hno3 = computeAcidStrength(contents, volume_ml, 'HNO3');
  if (hno3.present && (hno3.molarity_M >= 8.0 || (hno3.massFraction !== null && hno3.massFraction >= 0.45))) {
    return { passivated: true, metal: metalDisplay, acid: 'HNO3' };
  }

  const h2so4 = computeAcidStrength(contents, volume_ml, 'H2SO4');
  if (h2so4.present && (h2so4.molarity_M >= 10.0 || (h2so4.massFraction !== null && h2so4.massFraction >= 0.70))) {
    return { passivated: true, metal: metalDisplay, acid: 'H2SO4' };
  }

  return { passivated: false };
}

/**
 * True when oxidizing acid (HNO3 or concentrated H2SO4 >= 5 M) is present,
 * forbidding simplified metal + acid -> H2 fallback pathways.
 */
export function hasOxidizingAcidForH2Guard(
  contents: readonly SubstanceQuantity[],
  volume_ml: number
): boolean {
  const hno3 = computeAcidStrength(contents, volume_ml, 'HNO3');
  if (hno3.present) return true;
  const h2so4 = computeAcidStrength(contents, volume_ml, 'H2SO4');
  return h2so4.present && (h2so4.molarity_M >= 5.0 || (h2so4.massFraction !== null && h2so4.massFraction >= 0.55));
}

/** Reference Ksp values at 25°C for key inorganic precipitates. */
const KSP_TABLE_25C: Record<string, { ksp: number; cation: string; anion: string; cationPow: number; anionPow: number }> = {
  AGCL: { ksp: 1.77e-10, cation: 'AG', anion: 'CL', cationPow: 1, anionPow: 1 },
  AGBR: { ksp: 5.35e-13, cation: 'AG', anion: 'BR', cationPow: 1, anionPow: 1 },
  AGI: { ksp: 8.52e-17, cation: 'AG', anion: 'I', cationPow: 1, anionPow: 1 },
  BASO4: { ksp: 1.08e-10, cation: 'BA', anion: 'SO4', cationPow: 1, anionPow: 1 },
  CACO3: { ksp: 3.36e-9, cation: 'CA', anion: 'CO3', cationPow: 1, anionPow: 1 },
  'CU(OH)2': { ksp: 2.2e-20, cation: 'CU', anion: 'OH', cationPow: 1, anionPow: 2 },
  'FE(OH)3': { ksp: 2.79e-39, cation: 'FE', anion: 'OH', cationPow: 1, anionPow: 3 },
  'MG(OH)2': { ksp: 5.61e-12, cation: 'MG', anion: 'OH', cationPow: 1, anionPow: 2 },
  'AL(OH)3': { ksp: 1.3e-33, cation: 'AL', anion: 'OH', cationPow: 1, anionPow: 3 },
  PBI2: { ksp: 9.8e-9, cation: 'PB', anion: 'I', cationPow: 1, anionPow: 2 },
};

function estimateFreeIonMolarities(
  contents: readonly SubstanceQuantity[],
  volume_ml: number
): Record<string, number> {
  const vol_L = Math.max(1e-4, volume_ml / 1000);
  const ions: Record<string, number> = {};
  const add = (ion: string, moles: number) => {
    ions[ion] = (ions[ion] ?? 0) + moles / vol_L;
  };

  for (const c of contents) {
    if (c.state !== 'aq' || c.moles <= 1e-12) continue;
    const f = normalizeFormula(c.formula);
    const m = c.moles;
    if (f === 'AGNO3') add('AG', m);
    else if (f === 'NACL' || f === 'KCL' || f === 'HCL' || f === 'NH4CL') add('CL', m);
    else if (f === 'BACL2') { add('BA', m); add('CL', 2 * m); }
    else if (f === 'CACL2') { add('CA', m); add('CL', 2 * m); }
    else if (f === 'MGCL2') { add('MG', m); add('CL', 2 * m); }
    else if (f === 'CUCL2') { add('CU', m); add('CL', 2 * m); }
    else if (f === 'FECL3') { add('FE', m); add('CL', 3 * m); }
    else if (f === 'ALCL3') { add('AL', m); add('CL', 3 * m); }
    else if (f === 'NABR' || f === 'KBR' || f === 'HBR') add('BR', m);
    else if (f === 'NAI' || f === 'KI' || f === 'HI') add('I', m);
    else if (f === 'NA2SO4' || f === 'K2SO4' || f === 'H2SO4' || f === 'MGSO4' || f === 'CUSO4' || f === 'FESO4') {
      add('SO4', m);
      if (f === 'CUSO4') add('CU', m);
      if (f === 'MGSO4') add('MG', m);
    }
    else if (f === 'FE2(SO4)3') { add('FE', 2 * m); add('SO4', 3 * m); }
    else if (f === 'AL2(SO4)3') { add('AL', 2 * m); add('SO4', 3 * m); }
    else if (f === 'NA2CO3' || f === 'K2CO3') add('CO3', m);
    else if (f === 'NAOH' || f === 'KOH') add('OH', m);
    else if (f === 'BA(OH)2') { add('BA', m); add('OH', 2 * m); }
    else if (f === 'CA(OH)2') { add('CA', m); add('OH', 2 * m); }
    else if (f === 'NH3' || f === 'NH4OH') add('OH', m * 0.05); // weak base partial OH-
    else if (f === 'PB(NO3)2') add('PB', m);
    else if (f === 'CU(NO3)2') add('CU', m);
    else if (f === 'FE(NO3)3') add('FE', m);
    else if (f === 'BA(NO3)2') add('BA', m);
    else if (f === 'CA(NO3)2') add('CA', m);
    else if (f === 'MG(NO3)2') add('MG', m);
  }

  return ions;
}

/**
 * Evaluates Qsp vs Ksp(T) for a candidate solid precipitate formula.
 * Returns `supersaturated: true` for unrecognized salts or when Qsp > Ksp(T).
 */
export function checkKspPrecipitationThreshold(
  precipFormula: string,
  contents: readonly SubstanceQuantity[],
  volume_ml: number,
  temperature_c = 25
): { supersaturated: boolean; qsp: number; ksp: number } {
  const key = normalizeFormula(precipFormula);
  const entry = KSP_TABLE_25C[key];
  if (!entry || volume_ml <= 0.05) {
    return { supersaturated: true, qsp: 1, ksp: 0 };
  }

  const ions = estimateFreeIonMolarities(contents, volume_ml);
  const cCat = ions[entry.cation] ?? 0;
  const cAn = ions[entry.anion] ?? 0;
  if (cCat <= 0 || cAn <= 0) {
    return { supersaturated: true, qsp: 1, ksp: entry.ksp };
  }

  const qsp = Math.pow(cCat, entry.cationPow) * Math.pow(cAn, entry.anionPow);
  // PbI2 has strong endothermic dissolution so Ksp increases steeply with T
  const ksp =
    key === 'PBI2'
      ? entry.ksp * Math.pow(10, Math.max(-0.5, (temperature_c - 25) * 0.032))
      : entry.ksp;

  return { supersaturated: qsp > ksp, qsp, ksp };
}

/**
 * Smart diagnostics explaining WHY reactants currently sitting in a vessel have not reacted yet
 * (passivation, dry solid salts needing water, inert atmosphere, missing catalyst/medium, or heat).
 */
export function diagnoseSmartUnmetReactionConditions(
  contents: readonly SubstanceQuantity[],
  volume_ml: number,
  temperature_c: number,
  isHeated = false,
  oxygenFraction = 0.2095
): SmartConditionDiagnostic | undefined {
  const active = contents.filter((c) => c.moles > 1e-6);
  if (active.length === 0) return undefined;

  // 1. Cold concentrated acid passivation (Al, Fe, Cr)
  const pass = isMetalPassivatedInColdConcAcid(active, volume_ml, temperature_c, isHeated);
  if (pass.passivated && pass.metal && pass.acid) {
    return {
      code: 'PASSIVATED_METAL',
      minTemp_c: PASSIVATION_BREAK_TEMP_C,
      label_vi: `🛡️ ${pass.metal} bị thụ động hóa trong ${pass.acid} đặc nguội — đun ≥ ${PASSIVATION_BREAK_TEMP_C}°C để phản ứng`,
      label_en: `🛡️ ${pass.metal} is passivated in cold conc. ${pass.acid} — heat ≥ ${PASSIVATION_BREAK_TEMP_C}°C to react`,
    };
  }

  const keys = new Set(active.map((c) => normalizeFormula(c.formula)));

  // 2. Inert N2 atmosphere blocking combustion when burning solid/flammable is heated
  if (oxygenFraction < 0.12 && (isHeated || temperature_c >= 60)) {
    const combustible = ['MG', 'C', 'S', 'P', 'FE', 'C2H5OH', 'H2'].find((f) => keys.has(f));
    if (combustible) {
      return {
        code: 'INERT_ATMOSPHERE',
        label_vi: `🚫 Khí trơ N₂ (0% O₂): ${combustible} không thể cháy — chuyển môi trường sang Không khí`,
        label_en: `🚫 Inert N₂ (0% O₂): ${combustible} cannot burn — switch atmosphere to Air`,
      };
    }
  }

  // 3. Dry ionic solids mixed without water solvent
  const solidOnly = active.filter((c) => c.state === 's' && normalizeFormula(c.formula) !== 'H2O');
  const hasWater = volume_ml >= 0.5 || active.some((c) => normalizeFormula(c.formula) === 'H2O' && c.state !== 'g');
  if (!hasWater && solidOnly.length >= 2) {
    const solidPairNeedsWater = REACTION_DATABASE.some(
      (rx) =>
        !rx.requiresHeating &&
        rx.reactants.length >= 2 &&
        rx.reactants.some((r) => r.state === 'aq') &&
        rx.reactants.every((r) => normalizeFormula(r.formula) === 'H2O' || keys.has(normalizeFormula(r.formula)))
    );
    if (solidPairNeedsWater) {
      return {
        code: 'DRY_SOLIDS_NEED_WATER',
        label_vi: '💧 Hai chất rắn khan chưa phân li ion — thêm H₂O để xảy ra phản ứng',
        label_en: '💧 Dry ionic solids need water — add H₂O to dissociate ions and react',
      };
    }
  }

  // 4. Esterification missing H2SO4 catalyst
  if (keys.has('CH3COOH') && keys.has('C2H5OH') && !keys.has('H2SO4')) {
    return {
      code: 'NEEDS_CATALYST',
      equation: 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O',
      label_vi: '⚗️ Phản ứng este hóa cần thêm xúc tác H₂SO₄ đặc và đun nóng ≥ 70°C',
      label_en: '⚗️ Esterification requires conc. H₂SO₄ catalyst and heating ≥ 70°C',
    };
  }

  // 5. KMnO4 + FeSO4 / H2C2O4 missing acidic medium
  if (keys.has('KMNO4') && (keys.has('FESO4') || keys.has('H2C2O4')) && !keys.has('H2SO4') && !keys.has('HCL')) {
    return {
      code: 'NEEDS_ACID_MEDIUM',
      label_vi: '🧪 Phản ứng oxi hóa–khử với KMnO₄ cần thêm môi trường axit H₂SO₄ loãng',
      label_en: '🧪 KMnO₄ redox reaction requires dilute H₂SO₄ acidic medium',
    };
  }

  // 6. Unmet thermal activation threshold from REACTION_DATABASE
  const presentMap = new Map<string, number>();
  for (const item of active) {
    const norm = normalizeFormula(item.formula);
    presentMap.set(norm, (presentMap.get(norm) ?? 0) + item.moles);
  }

  for (const rx of REACTION_DATABASE) {
    const reqTemp = rx.minTemp_c ?? (rx.requiresHeating ? 60 : undefined);
    if (!reqTemp || temperature_c >= reqTemp) continue;

    let allPresent = true;
    for (const r of rx.reactants) {
      const norm = normalizeFormula(r.formula);
      if (norm === 'H2O' || (norm === 'O2' && oxygenFraction >= 0.12)) continue;
      if ((presentMap.get(norm) ?? 0) < 1e-5) {
        allPresent = false;
        break;
      }
    }

    if (allPresent) {
      return {
        code: 'NEEDS_HEAT',
        reactionId: rx.id,
        equation: rx.equation,
        minTemp_c: reqTemp,
        label_vi: `⏳ Cần đun ≥ ${reqTemp}°C (hiện ${temperature_c.toFixed(0)}°C) · ${rx.equation}`,
        label_en: `⏳ Heat to ≥ ${reqTemp}°C (now ${temperature_c.toFixed(0)}°C) · ${rx.equation}`,
      };
    }
  }

  return undefined;
}

/**
 * Energy-conserving calorimetric mixing temperature when combining two substance parcels:
 *   T_mix = (m1*cp1*T1 + m2*cp2*T2) / (m1*cp1 + m2*cp2)
 */
export function computeCalorimetricMixTemp(
  mass1_g: number,
  temp1_c: number,
  cp1_J_kgK = 4184,
  mass2_g = 0,
  temp2_c = 25,
  cp2_J_kgK = 4184
): number {
  const m1 = Math.max(0, mass1_g);
  const m2 = Math.max(0, mass2_g);
  if (m1 <= 1e-6 && m2 <= 1e-6) return temp1_c;
  if (m1 <= 1e-6) return temp2_c;
  if (m2 <= 1e-6) return temp1_c;
  const c1 = m1 * Math.max(250, cp1_J_kgK);
  const c2 = m2 * Math.max(250, cp2_J_kgK);
  return Math.round(((c1 * temp1_c + c2 * temp2_c) / (c1 + c2)) * 100) / 100;
}
