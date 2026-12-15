/**
 * Deterministic Stoichiometric, Multi-Stage Equilibrium, and Instant Rule-Derived Reaction Engine
 * Core scientific simulator strictly decoupled from UI and animation.
 * Achieves full parity with lab-3d's 5-tier reaction resolution architecture.
 */

import { ReactionDefinition, SubstanceQuantity, SimulationResult, ReactionExecutionRecord } from '../../types/chemistry';
import type { FumeType2D } from '../../types/equipment';
import {
  SHARED_FLAME_TEST_SPECTRA,
  SHARED_GAS_PROFILES,
} from '@shared/chemistry/lab-species-visuals.mjs';
import { getReactionCandidates, REACTION_DATABASE } from './reactionDatabase';
import { getCompiledReactionCandidates } from './curriculumAndCatalogCompiler';
import { normalizeFormula, computeMolarMass, parseChemicalFormula } from '../core/formula';
import { calculateSolutionPh, getIndicatorColor } from '../equilibrium/acidBase';
import { calculateReactionDeltaT } from '../thermodynamics/calorimetry';
import { calculateMixtureOptics, computeLiquidOpacity } from '../optics/liquidOptics';
import { computeIndicatorAbsorbanceRGB } from '../optics/indicatorAppearance';
import { calculateMixturePhysicalProperties } from '../physical/substanceProps';
import {
  resolveInstantRulesAndEquilibria,
  resolveExtendedCatalogFamilies,
  buildPhysicalSolidAndPrecipitateStates,
  resolveControllerIdForReaction,
  bariteExtent2D,
} from './instantRuleSolver';
import {
  checkKspPrecipitationThreshold,
  hasOxidizingAcidForH2Guard,
  isMetalPassivatedInColdConcAcid,
} from './reactionIntelligence';

export function runSimulationCycle(
  initialContents: SubstanceQuantity[],
  volume_ml: number,
  currentTemp_c = 25.0,
  isHeated = false,
  isOpenVessel = true,
  options?: {
    oxygenFraction?: number;
    initialSolidMassByFormula?: Record<string, number>;
    allowElectrolysis?: boolean;
  }
): SimulationResult {
  // Deep clone initial working contents
  const workingContents: SubstanceQuantity[] = initialContents.map(c => ({
    ...c,
    moles: c.moles,
    mass_g: c.mass_g,
  }));

  const reactionsOccurred: ReactionExecutionRecord[] = [];
  let temp_c = currentTemp_c;
  let isBoiling = false;
  let hasGasOccurred = false;
  let gasInfoFinal = undefined as SimulationResult['gasInfo'];
  const escapedGas_g: Record<string, number> = {};
  const supportsCombustion = (options?.oxygenFraction ?? 0.2095) >= 0.12;

  // Maximum passes to prevent infinite cycles while supporting multi-stage cascades
  // (e.g. CuSO4 + 2NH3 -> Cu(OH)2, then Cu(OH)2 + 4NH3 -> [Cu(NH3)4]2+)
const FORMULA_CANONICAL_ALIAS: Record<string, string> = {
  STARCH: 'TINHBOT',
  C6H10O5: 'TINHBOT',
  'C3H5(OH)3': 'C3H8O3',
  CH3CH2OH: 'C2H5OH',
  '(CU(NH3)4)SO4': 'CU(NH3)4SO4',
  LUMINOL: 'C8H7N3O2',
};

function canonicalFormulaKey(formula: string): string {
  const norm = normalizeFormula(formula).replace(/\[/g, '(').replace(/\]/g, ')');
  return FORMULA_CANONICAL_ALIAS[norm] ?? norm;
}

function getEffectiveAcidMolarity(item: SubstanceQuantity, currentVolume_ml: number): number {
  if (typeof item.concentration_M === 'number' && item.concentration_M > 0) {
    return item.concentration_M;
  }
  if (currentVolume_ml > 1e-4) {
    return item.moles / (currentVolume_ml / 1000);
  }
  return 1.0;
}
  const MAX_CYCLES = 6;

  const tryExecuteReactionPass = (
    fetchCandidates: (formulas: string[]) => ReactionDefinition[],
    ignoreSignatures?: Set<string>
  ) => {
    let cycle = 0;
    while (cycle < MAX_CYCLES) {
      cycle++;
      let matchedReactionThisPass = false;

      const candidateFormulas = workingContents
        .filter(content => content.moles > 1e-12)
        .flatMap(content => {
          const canon = canonicalFormulaKey(content.formula);
          const reverseAliases =
            canon === 'TINHBOT'
              ? ['Starch', 'TinhBot', 'C6H10O5']
              : canon === 'C3H8O3'
                ? ['C3H8O3', 'C3H5(OH)3']
                : canon === 'CU(NH3)4SO4'
                  ? ['Cu(NH3)4SO4', '[Cu(NH3)4]SO4']
                  : [];
          return [content.formula, canon, ...reverseAliases];
        });
      const candidateReactions = fetchCandidates(candidateFormulas);

      for (const rx of candidateReactions) {
        const fromCatalog = rx.provenance === 'catalog';
        if (reactionsOccurred.some(executed => executed.reactionId === rx.id)) {
          continue;
        }
        if (ignoreSignatures) {
          const sig = rx.reactants
            .map(r => canonicalFormulaKey(r.formula))
            .sort()
            .join('+');
          if (ignoreSignatures.has(sig)) continue;
        }
        // Check atmospheric oxygen requirement for open-air combustion
        if (!supportsCombustion && (rx.id.includes('combustion') || rx.id.includes('burn'))) {
          continue;
        }
        // Passive oxide film inhibition: Al, Fe, Cr do not react in cold conc. HNO3 / H2SO4 (< 45°C)
        const passivation = isMetalPassivatedInColdConcAcid(workingContents, volume_ml, temp_c, isHeated);
        if (
          passivation.passivated &&
          passivation.metal &&
          rx.reactants.some(r => canonicalFormulaKey(r.formula) === passivation.metal!.toUpperCase())
        ) {
          continue;
        }
        // Oxidizing acids (HNO3, conc. H2SO4) never liberate H2 gas with metals
        if (
          rx.products.some(p => canonicalFormulaKey(p.formula) === 'H2' && p.state === 'g') &&
          rx.reactants.some(r => ['FE', 'ZN', 'MG', 'AL', 'CU', 'CA', 'CR'].includes(canonicalFormulaKey(r.formula)) && r.state === 's') &&
          hasOxidizingAcidForH2Guard(workingContents, volume_ml)
        ) {
          continue;
        }
        // Ksp precipitation supersaturation check for sparingly soluble ionic precipitates
        if (volume_ml > 0.5 && !rx.requiresHeating && rx.reactants.every(r => r.state === 'aq' || canonicalFormulaKey(r.formula) === 'H2O')) {
          const solidProducts = rx.products.filter(p => p.state === 's');
          if (
            solidProducts.length > 0 &&
            solidProducts.every(p => !checkKspPrecipitationThreshold(p.formula, workingContents, volume_ml, temp_c).supersaturated)
          ) {
            continue;
          }
        }
        // Check temperature / heating prerequisites
        if (rx.requiresHeating && !isHeated && temp_c < (rx.minTemp_c || 60)) {
          continue;
        }
        // Check catalytic / light / electrolysis prerequisites (without consuming catalyst)
        const extRx = rx as {
          requiresCatalyst?: boolean;
          catalystFormula?: string;
          requiresLight?: boolean;
          requiresElectrolysis?: boolean;
        };
        if (extRx.requiresLight) continue;
        if (extRx.requiresElectrolysis && !options?.allowElectrolysis) continue;
        if (extRx.requiresCatalyst && extRx.catalystFormula) {
          const catKey = canonicalFormulaKey(extRx.catalystFormula);
          const hasCat = workingContents.some(c => {
            if (c.moles <= 1e-7) return false;
            const k = canonicalFormulaKey(c.formula);
            if (k === catKey) return true;
            if (!fromCatalog && catKey === 'H2SO4' && k === 'HCL') return true;
            return false;
          });
          if (!hasCat) {
            continue;
          }
        }
        // Realistic concentration partitioning for Cu + HNO3 (conc NO2 vs dil NO) and Cu + conc H2SO4
        if (rx.id === 'rx_cu_hno3_gas' || rx.id === 'cu_hno3_conc') {
          const hno3 = workingContents.find(c => canonicalFormulaKey(c.formula) === 'HNO3' && c.moles > 1e-6);
          const hasDiluteAlt = candidateReactions.some(c => c.id === 'cu_hno3_dil');
          if (hno3 && hasDiluteAlt && getEffectiveAcidMolarity(hno3, volume_ml) < 5.0) {
            continue;
          }
        }
        if (rx.id === 'cu_conc_h2so4' || rx.id === 'rx_carbon_snake_sucrose') {
          const h2so4 = workingContents.find(c => canonicalFormulaKey(c.formula) === 'H2SO4' && c.moles > 1e-6);
          const minConc = rx.id === 'rx_carbon_snake_sucrose' ? 9.0 : 5.0;
          if (!h2so4 || getEffectiveAcidMolarity(h2so4, volume_ml) < minConc) {
            continue;
          }
        }
        if (rx.id === 'rx_cuoh2_thermal_decomposition' || rx.id === 'cuoh2_decomp') {
          const hasReducingSugarOrAldehyde = workingContents.some(c => {
            if (c.moles <= 1e-6) return false;
            const k = canonicalFormulaKey(c.formula);
            return k === 'C6H12O6' || k === 'CH3CHO' || k === 'HCHO' || k === 'HCOOH';
          });
          if (hasReducingSugarOrAldehyde) {
            continue;
          }
        }
        // White phosphorus (P4) is stored safely under water — only auto-ignites when dry/exposed to air or O2 gas
        if (rx.id === 'rx_white_p4_autoignite') {
          const hasFreeO2 = workingContents.some(c => canonicalFormulaKey(c.formula) === 'O2' && c.moles > 1e-5);
          if (volume_ml > 5 && !hasFreeO2) {
            continue;
          }
        }
        // Defer plain catalytic H2O2 decomposition when an acidic/redox/luminol H2O2 reaction partner is present
        if (rx.id === 'rx_h2o2_decomposition' || rx.id === 'rx_h2o2_decomposition_o2') {
          const keys = new Set(
            workingContents.filter(c => c.moles > 1e-6).map(c => canonicalFormulaKey(c.formula))
          );
          const hasAcid = keys.has('H2SO4') || keys.has('HCL') || keys.has('HNO3');
          const hasClockOrRedoxPartner =
            (hasAcid && (keys.has('KI') || keys.has('KMNO4') || keys.has('FESO4') || keys.has('NA2SO3'))) ||
            keys.has('H2SO3') ||
            keys.has('NA2SO3') ||
            keys.has('C8H7N3O2');
          if (hasClockOrRedoxPartner) {
            continue;
          }
        }

        // Check if all reactants are present in sufficient quantities
        const isOpenCombustionOrSynthesis =
          supportsCombustion &&
          isOpenVessel &&
          (rx.id.includes('combustion') || rx.id.includes('burn') || rx.archetype === 'combustion_flash' || Boolean(rx.requiresHeating && (isHeated || temp_c >= (rx.minTemp_c || 60))));
        const producesBarite = rx.products.some(product => product.formula === 'BaSO4' && product.state === 's');
        const bariteLimit = producesBarite ? bariteExtent2D(workingContents, volume_ml, temp_c) : null;
        const minimumExtent = bariteLimit === null ? 1e-6 : 1e-12;
        let minExtent = Infinity;
        let limitingReactantFormula = '';
        const reactantStocks: Array<{ coefficient: number; rows: SubstanceQuantity[] }> = [];

        for (const r of rx.reactants) {
          const key = canonicalFormulaKey(r.formula);
          const rows = workingContents.filter(c => c.moles > 1e-12 && (
            fromCatalog || producesBarite
              ? c.formula === r.formula && c.state === r.state
              : canonicalFormulaKey(c.formula) === key
          ));
          const availableMoles = rows.reduce((sum, row) => sum + row.moles, 0);
          if (availableMoles <= minimumExtent) {
            if (key === 'O2' && r.state === 'g' && isOpenCombustionOrSynthesis) {
              continue; // Atmospheric O2 supplies open-vessel combustion/oxidation
            }
            minExtent = 0;
            break;
          }
          reactantStocks.push({ coefficient: r.coefficient, rows });
          const maxPossibleExtent = availableMoles / r.coefficient;
          if (maxPossibleExtent < minExtent) {
            minExtent = maxPossibleExtent;
            limitingReactantFormula = r.formula;
          }
        }

        if (minExtent <= minimumExtent || minExtent === Infinity) {
          continue;
        }

        // Execute stoichiometric conversion by extent xi = minExtent
        const xi = Math.min(minExtent, bariteLimit ?? Infinity);
        if (xi <= minimumExtent) continue;

        // Deduct reactants from active non-depleted entries matching each formula
        const excessReactants: Record<string, number> = {};
        for (const { coefficient, rows } of reactantStocks) {
          let remainingToConsume = xi * coefficient;
          for (const item of rows) {
            if (remainingToConsume <= 1e-12) break;
            const consumed = Math.min(item.moles, remainingToConsume);
            item.moles = Math.max(0, item.moles - consumed);
            const molarMass = computeMolarMass(item.formula);
            item.mass_g = Math.max(0, item.moles * molarMass);
            remainingToConsume -= consumed;
          }
          excessReactants[rows[0].formula] = rows.reduce((sum, row) => sum + row.moles, 0);
        }

        // Add products (record open-headspace evolved gases without clobbering existing liquid H2O)
        for (const p of rx.products) {
          const molesAdded = xi * p.coefficient;
          const normP = canonicalFormulaKey(p.formula);
          const molarMass = computeMolarMass(p.formula);

          if (p.state === 'g') {
            hasGasOccurred = true;
            const prevMoles = gasInfoFinal?.formula === p.formula ? gasInfoFinal.molesReleased : 0;
            gasInfoFinal = {
              formula: p.formula,
              molesReleased: prevMoles + molesAdded,
              effervescenceSpeed: rx.visual.gas?.effervescenceSpeed || 'vigorous',
              colorHex: rx.visual.gas?.colorHex,
            };
            if (isOpenVessel) {
              const gramsEscaped = molesAdded * molarMass;
              if (gramsEscaped > 1e-8) {
                escapedGas_g[p.formula] = (escapedGas_g[p.formula] ?? 0) + gramsEscaped;
              }
              continue;
            }
          }

          const existing = workingContents.find(
            c => c.state === p.state && (fromCatalog ? c.formula === p.formula : canonicalFormulaKey(c.formula) === normP)
          );

          if (existing) {
            existing.moles += molesAdded;
            existing.mass_g = existing.moles * molarMass;
            existing.state = p.state;
            if (p.state === 'aq' && volume_ml > 0) {
              existing.concentration_M = existing.moles / (volume_ml / 1000.0);
            }
          } else {
            workingContents.push({
              formula: p.formula,
              moles: molesAdded,
              mass_g: molesAdded * molarMass,
              state: p.state,
              concentration_M: p.state === 'aq' && volume_ml > 0 ? molesAdded / (volume_ml / 1000.0) : undefined,
            });
          }
        }

        // Thermal calculations
        const solutionMass = Math.max(10.0, volume_ml);
        const thermalResult = calculateReactionDeltaT(xi, rx.deltaH_kJ_mol, solutionMass, temp_c);
        temp_c = thermalResult.finalTemp_c;
        if (thermalResult.isBoiling) isBoiling = true;

        const controllerId =
          rx.controllerId ||
          resolveControllerIdForReaction(rx.id, rx.visual.gas?.formula, rx.visual.precipitate?.formula);

        reactionsOccurred.push({
          reactionId: rx.id,
          name_en: rx.name_en,
          name_vi: rx.name_vi,
          equation: rx.equation,
          ionic_equation: rx.ionic_equation,
          extent_moles: xi,
          heatReleased_J: thermalResult.heatReleased_J,
          limitingReactant: limitingReactantFormula,
          excessReactants,
          observable_en: rx.observable_en,
          observable_vi: rx.observable_vi,
          tier: fromCatalog ? 'rule-derived' : 'handcrafted',
          provenance: rx.provenance,
          archetype: rx.archetype,
          controllerId,
        });

        matchedReactionThisPass = true;
        break;
      }

      if (!matchedReactionThisPass) break;
    }
  };

  // PASS 1: Authoritative Database (Handcrafted + Non-conflicting Curriculum)
  tryExecuteReactionPass(getReactionCandidates);

  // PASS 2: TIER 1 MULTI-STAGE EQUILIBRIA & HAZARD CHECKS
  const passivatedNow = isMetalPassivatedInColdConcAcid(workingContents, volume_ml, temp_c, isHeated).passivated;
  const ruleOutput = passivatedNow
    ? {
        reactionsOccurred,
        temperature_c: temp_c,
        isBoiling,
        hasGas: hasGasOccurred,
        gasInfo: gasInfoFinal,
        escapedGas_g: {} as Record<string, number>,
        activeControllerIds: reactionsOccurred.map(r => r.controllerId).filter((id): id is string => Boolean(id)),
        precipitateOverride: undefined,
        surfacePlating: undefined,
        hasSublimation: false,
        sublimationColorHex: undefined,
        isExplosion: false,
        isDangerous: false,
        warning_en: undefined,
        warning_vi: undefined,
      }
    : resolveInstantRulesAndEquilibria(
        workingContents,
        reactionsOccurred,
        volume_ml,
        temp_c,
        isHeated,
        isOpenVessel,
        { includeTier2Fallback: false }
      );
  temp_c = ruleOutput.temperature_c;
  if (ruleOutput.isBoiling) isBoiling = true;
  if (ruleOutput.hasGas && ruleOutput.gasInfo) {
    hasGasOccurred = true;
    gasInfoFinal = ruleOutput.gasInfo;
  }
  if (ruleOutput.escapedGas_g) {
    for (const [formula, grams] of Object.entries(ruleOutput.escapedGas_g)) {
      escapedGas_g[formula] = (escapedGas_g[formula] ?? 0) + grams;
    }
  }

  // PASS 3: Full 1,300+ Shared Catalog & Curriculum (before Tier 2 heuristic rules)
  const presentKeys = new Set(workingContents.filter(c => c.moles > 1e-6).map(c => canonicalFormulaKey(c.formula)));
  const hasWaitingHeatedReaction =
    !isHeated &&
    getReactionCandidates(Array.from(presentKeys)).some(
      rx =>
        rx.reactants.length >= 2 &&
        rx.requiresHeating &&
        temp_c < (rx.minTemp_c || 60) &&
        rx.reactants.every(r => presentKeys.has(canonicalFormulaKey(r.formula)))
    );

  if (ruleOutput.reactionsOccurred.length === 0 && !hasWaitingHeatedReaction) {
    const reservedCatalogSignatures = new Set(['H2O+K', 'H2O+NA', 'AGNO3+NH3', 'AGNO3+H2O+NH3']);
    tryExecuteReactionPass(getCompiledReactionCandidates, reservedCatalogSignatures);
    if (reactionsOccurred.length > 0) {
      for (const rx of reactionsOccurred) {
        if (!ruleOutput.reactionsOccurred.includes(rx)) {
          ruleOutput.reactionsOccurred.push(rx);
        }
        if (rx.controllerId && !ruleOutput.activeControllerIds.includes(rx.controllerId)) {
          ruleOutput.activeControllerIds.push(rx.controllerId);
        }
      }
    }
  }

  // PASS 4: Tier 2 rule-derived fallback when neither catalog nor curriculum reactions matched
  if (ruleOutput.reactionsOccurred.length === 0 && !hasWaitingHeatedReaction && !passivatedNow) {
    const tier2Output = resolveInstantRulesAndEquilibria(
      workingContents,
      ruleOutput.reactionsOccurred,
      volume_ml,
      temp_c,
      isHeated,
      isOpenVessel,
      { includeTier2Fallback: true, tier2Only: true }
    );
    temp_c = tier2Output.temperature_c;
    if (tier2Output.isBoiling) isBoiling = true;
    if (tier2Output.hasGas && tier2Output.gasInfo) {
      hasGasOccurred = true;
      gasInfoFinal = tier2Output.gasInfo;
    }
    if (tier2Output.escapedGas_g) {
      for (const [formula, grams] of Object.entries(tier2Output.escapedGas_g)) {
        escapedGas_g[formula] = (escapedGas_g[formula] ?? 0) + grams;
      }
    }
    if (tier2Output.precipitateOverride && !ruleOutput.precipitateOverride) {
      ruleOutput.precipitateOverride = tier2Output.precipitateOverride;
    }
    if (tier2Output.surfacePlating && !ruleOutput.surfacePlating) {
      ruleOutput.surfacePlating = tier2Output.surfacePlating;
    }
    for (const rx of tier2Output.reactionsOccurred) {
      if (!ruleOutput.reactionsOccurred.includes(rx)) {
        ruleOutput.reactionsOccurred.push(rx);
      }
    }
    for (const cid of tier2Output.activeControllerIds) {
      if (!ruleOutput.activeControllerIds.includes(cid)) {
        ruleOutput.activeControllerIds.push(cid);
      }
    }
  }

  // Apply the remaining balanced acid/base families if neither database matched.
  const extendedOutput = hasWaitingHeatedReaction || passivatedNow
    ? { temperature_c: temp_c, isBoiling: false, hasGas: false, gasInfo: undefined, escapedGas_g: {}, activeControllerIds: [] }
    : resolveExtendedCatalogFamilies(
        workingContents,
        ruleOutput.reactionsOccurred,
        volume_ml,
        temp_c,
        isHeated,
        isOpenVessel
      );
  temp_c = extendedOutput.temperature_c;
  if (extendedOutput.isBoiling) isBoiling = true;
  if (extendedOutput.hasGas && extendedOutput.gasInfo) {
    hasGasOccurred = true;
    gasInfoFinal = extendedOutput.gasInfo;
  }
  for (const [formula, grams] of Object.entries(extendedOutput.escapedGas_g)) {
    escapedGas_g[formula] = (escapedGas_g[formula] ?? 0) + grams;
  }
  for (const cid of extendedOutput.activeControllerIds) {
    if (!ruleOutput.activeControllerIds.includes(cid)) {
      ruleOutput.activeControllerIds.push(cid);
    }
  }

  // Filter out completely consumed species (except water solvent) without truncating dilute molar or mass precision
  const updatedContents = workingContents
    .filter(c => c.moles > 1e-12 || normalizeFormula(c.formula) === 'H2O')
    .map(c => {
      const conc = volume_ml > 0 && c.state === 'aq' ? c.moles / (volume_ml / 1000.0) : c.concentration_M;
      return {
        ...c,
        concentration_M: conc,
      };
    });

  // Calculate final solution pH
  const finalPh = calculateSolutionPh(updatedContents, volume_ml);

  // Check precipitate existence among solid products (excluding discrete metal chunks)
  let hasPrecipitate = false;
  let precipitateInfo: SimulationResult['precipitateInfo'] = ruleOutput.precipitateOverride;

  if (!precipitateInfo) {
    for (const item of updatedContents) {
      const norm = normalizeFormula(item.formula);
      if (['FE', 'ZN', 'MG', 'CU', 'AL', 'NA', 'K', 'LI', 'BE', 'CA', 'B', 'C', 'SI', 'P', 'P4', 'CO2'].includes(norm)) continue;
      if (item.state === 's' && item.mass_g > 0.001) {
        hasPrecipitate = true;
        const matchedRx = REACTION_DATABASE.find(r =>
          r.products.some(p => p.state === 's' && normalizeFormula(p.formula) === norm)
        );
        precipitateInfo = {
          formula: item.formula,
          colorHex: matchedRx?.visual.precipitate?.colorHex || '#ffffff',
          mass_g: item.mass_g,
          morphology: matchedRx?.visual.precipitate?.morphology || 'powder',
        };
        break;
      }
    }
  } else {
    hasPrecipitate = true;
  }

  if (precipitateInfo?.formula === 'PbI2') {
    const grown = updatedContents.some(c => c.formula === 'PbI2' && c.state === 's' && c.recrystallized);
    precipitateInfo = { ...precipitateInfo, morphology: grown ? 'plates' : 'powder' };
  }
  const physPropsPre = calculateMixturePhysicalProperties(updatedContents, volume_ml, temp_c);

  // Build physical solid chunks (Fe nail, Zn granule, Mg ribbon, CaCO3 chips, Na/K floating pellets)
  // and Stokes-settling / buoyant precipitate layers
  const { solidChunks, precipitateLayers } = buildPhysicalSolidAndPrecipitateStates(
    updatedContents,
    ruleOutput.surfacePlating,
    precipitateInfo,
    {
      fluidDensity_g_ml: physPropsPre.density_g_ml,
      hasGas: hasGasOccurred,
      viscosity_mPa_s: physPropsPre.viscosity_mPa_s,
      initialSolidMassByFormula: options?.initialSolidMassByFormula,
    }
  );

  // Compute spectral Beer-Lambert optics + continuous Henderson-Hasselbalch indicator equilibria
  const baseOptics = calculateMixtureOptics(updatedContents, volume_ml, [0, 0, 0], 4.5, '#f8fafc');
  const indicatorInfo = computeIndicatorAbsorbanceRGB(initialContents.length > 0 ? initialContents : updatedContents, finalPh);
  let finalLiquidColorHex = baseOptics.colorHex;
  let liquidOpacity = baseOptics.opacity;

  if (indicatorInfo.indicator) {
    if (!baseOptics.hasActiveChromophore) {
      // Pure colorless background electrolytes + indicator -> crisp continuous Henderson-Hasselbalch curve
      finalLiquidColorHex = getIndicatorColor(indicatorInfo.indicator, finalPh);
      liquidOpacity = computeLiquidOpacity(finalLiquidColorHex, baseOptics.turbidityScatter, volume_ml);
    } else {
      // Colored transition metal ions + pH indicator coexist -> true spectral Beer-Lambert additive absorbance
      const combinedOptics = calculateMixtureOptics(updatedContents, volume_ml, indicatorInfo.absorbance_RGB, 4.5, '#f8fafc');
      finalLiquidColorHex = combinedOptics.colorHex;
      liquidOpacity = combinedOptics.opacity;
    }
  }

  // Starch-Iodine complex thermochromism
  const hasStarch = updatedContents.some(c => {
    const low = c.formula.toLowerCase();
    return (low.includes('starch') || low.includes('tinhbot') || canonicalFormulaKey(c.formula) === 'TINHBOT') && c.moles > 1e-5;
  });
  const hasIodine = updatedContents.some(
    c =>
      (c.formula.toUpperCase() === 'I2' ||
        c.formula.toUpperCase() === 'I3-' ||
        c.formula.toUpperCase() === 'TINHBOT-I2') &&
      c.moles > 1e-5
  );
  if (hasStarch && hasIodine) {
    if (temp_c >= 60.0) {
      finalLiquidColorHex = '#fef08a'; // Pale yellow free iodine upon thermal dissociation
    } else {
      finalLiquidColorHex = '#1e1b4b'; // Deep midnight blue-black complex
    }
    liquidOpacity = computeLiquidOpacity(finalLiquidColorHex, baseOptics.turbidityScatter, volume_ml);
  }

  // Iron(III) thiocyanate deep blood red complex [Fe(SCN)]2+ / Fe(SCN)3
  const hasFeSCNComplex = updatedContents.some(
    c => (c.formula.toUpperCase().includes('FE(SCN)') || c.formula.toUpperCase() === 'FE(SCN)3') && c.moles > 1e-5
  );
  if (hasFeSCNComplex) {
    finalLiquidColorHex = '#7f1d1d'; // Blood red
    liquidOpacity = computeLiquidOpacity(finalLiquidColorHex, baseOptics.turbidityScatter, volume_ml);
  }

  // Tetraamminecopper(II) complex [Cu(NH3)4]2+ royal azure blue
  const hasCuAmmonia = updatedContents.some(c => c.formula.toUpperCase().includes('CU(NH3)4') && c.moles > 1e-5);
  if (hasCuAmmonia) {
    const cuConc = updatedContents
      .filter(c => c.formula.toUpperCase().includes('CU(NH3)4'))
      .reduce((s, c) => s + c.moles, 0) / Math.max(0.001, volume_ml / 1000);
    if (cuConc >= 0.015) {
      finalLiquidColorHex = '#1d4ed8'; // Royal azure blue
    }
    liquidOpacity = computeLiquidOpacity(finalLiquidColorHex, baseOptics.turbidityScatter, volume_ml);
  }

  // Copper-glycerol / glucose deep blue chelate complex
  const hasCuGlycerol = updatedContents.some(c => {
    const u = c.formula.toUpperCase();
    return (u.includes('CU(C3H7O3)2') || u.includes('CU(C6H11O6)2') || u.includes('[C6H11O6]2CU')) && c.moles > 1e-5;
  });
  if (hasCuGlycerol) {
    finalLiquidColorHex = '#2563eb'; // Deep blue
    liquidOpacity = computeLiquidOpacity(finalLiquidColorHex, baseOptics.turbidityScatter, volume_ml);
  }

  const physProps = calculateMixturePhysicalProperties(updatedContents, volume_ml, temp_c);

  // Emerald green solution when Cu reacts with conc. HNO3; dilute HNO3 yields sky blue Cu(NO3)2
  if (ruleOutput.reactionsOccurred.some(r => r.reactionId === 'rx_cu_hno3_gas' || r.reactionId === 'cu_hno3_conc')) {
    finalLiquidColorHex = '#059669';
  } else if (ruleOutput.reactionsOccurred.some(r => r.reactionId === 'cu_hno3_dil')) {
    finalLiquidColorHex = '#0284c7';
  }

  // Permanganate deep purple color if KMnO4 remains
  const kmno4Item = updatedContents.find(c => normalizeFormula(c.formula) === 'KMNO4' && c.moles > 1e-5);
  if (kmno4Item) {
    finalLiquidColorHex = '#701a75'; // Royal purple
  }

  // Dichromate / Chromate pH equilibrium color
  const cr2o7Item = updatedContents.find(
    c => normalizeFormula(c.formula) === 'K2CR2O7' || c.formula.includes('Cr2O7')
  );
  const cro4Item = updatedContents.find(
    c => normalizeFormula(c.formula) === 'K2CRO4' || c.formula.includes('CrO4')
  );
  if (cr2o7Item && finalPh < 6.5) {
    finalLiquidColorHex = '#ea580c'; // Orange dichromate
  } else if (cro4Item || (cr2o7Item && finalPh >= 6.5)) {
    finalLiquidColorHex = '#facc15'; // Yellow chromate
  }

  // Characteristic 8-ion flame test emission detection via exact elemental parsing + shared spectroscopy table
  let flameTestColorHex: string | undefined = undefined;
  const presentFlameElements = new Set<string>();
  for (const item of updatedContents) {
    if (item.moles <= 1e-5) continue;
    const norm = normalizeFormula(item.formula);
    if (norm === 'H2O') continue;
    const parsed = parseChemicalFormula(item.formula);
    for (const el of Object.keys(parsed)) {
      presentFlameElements.add(el);
    }
  }
  // Priority order: bright transition/alkaline-earth/crimson lines before ubiquitous Na/K
  const FLAME_ION_PRIORITY: Array<{ el: string; key: keyof typeof SHARED_FLAME_TEST_SPECTRA }> = [
    { el: 'Cu', key: 'Cu' },
    { el: 'Li', key: 'Li' },
    { el: 'Sr', key: 'Sr' },
    { el: 'B', key: 'B' },
    { el: 'Ba', key: 'Ba' },
    { el: 'Ca', key: 'Ca' },
    { el: 'Na', key: 'Na' },
    { el: 'K', key: 'K' },
  ];
  for (const { el, key } of FLAME_ION_PRIORITY) {
    if (presentFlameElements.has(el)) {
      flameTestColorHex = SHARED_FLAME_TEST_SPECTRA[key].colorHex;
      break;
    }
  }

  // Turbidity / milkiness index
  let turbidity = 0;
  if (hasPrecipitate && precipitateInfo) {
    turbidity = precipitateInfo.morphology === 'milky' || precipitateInfo.morphology === 'floc' ? 0.85 : 0.65;
  }
  const hasColloidalSulfur = updatedContents.some(c => normalizeFormula(c.formula) === 'S' && c.state === 's');
  if (hasColloidalSulfur) {
    turbidity = Math.max(turbidity, 0.92);
  }

  // Foam head / froth height (mm) on meniscus — scales physically with finite O2/gas release + surfactant (SDS/soap)
  const hasSurfactant = updatedContents.some(c => {
    const u = c.formula.toUpperCase();
    return (u === 'SDS' || u === 'C17H35COONA') && c.moles > 1e-6;
  });
  let foamHead_mm = 0;
  if (hasGasOccurred) {
    const gasMoles = Math.max(0, gasInfoFinal?.molesReleased ?? 0);
    if (hasSurfactant) {
      foamHead_mm = Math.min(48, Math.max(16, 14 + gasMoles * 340));
      if (!ruleOutput.activeControllerIds.includes('elephant_toothpaste')) {
        ruleOutput.activeControllerIds.push('elephant_toothpaste');
      }
    } else if (gasInfoFinal?.effervescenceSpeed === 'instant' || gasInfoFinal?.effervescenceSpeed === 'vigorous') {
      foamHead_mm = 7.5;
    } else {
      foamHead_mm = 3.0;
    }
  }

  // Showcase optical flags (chemiluminescence & carbon snake)
  const hasChemiluminescence = ruleOutput.reactionsOccurred.some(
    r => r.reactionId === 'rx_luminol_chemiluminescence' || r.controllerId === 'luminol_glow'
  );
  const chemiluminescenceColorHex = hasChemiluminescence ? '#38bdf8' : undefined;
  const hasCarbonSnake = ruleOutput.reactionsOccurred.some(
    r => r.reactionId === 'rx_carbon_snake_sucrose' || r.controllerId === 'carbon_snake'
  );

  // Tollen's test silver mirror coat
  const hasSilverMirror = ruleOutput.reactionsOccurred.some(
    r => r.reactionId.includes('silver_mirror') || r.reactionId.includes('tollens')
  );

  // Check for immiscible phase separation (e.g. ethyl acetate, methyl acetate, hexane, CCl4, benzene, diethyl ether, aniline)
  const immiscibleOrganicItem = updatedContents.find(c => {
    const f = c.formula.toUpperCase();
    return (
      f.includes('CH3COOC2H5') ||
      f.includes('CH3COOCH3') ||
      f.includes('C2H5COOC2H5') ||
      f.includes('HCOOC2H5') ||
      f.includes('HCOOCH3') ||
      f.includes('C6H14') ||
      f.includes('CCL4') ||
      f.includes('CHCL3') ||
      f.includes('C6H6') ||
      f.includes('C2H5OC2H5') ||
      f.includes('C2H4BR2') ||
      f.includes('C2H2BR4') ||
      f.includes('EST')
    );
  });
  const hasPhaseSeparation = Boolean(immiscibleOrganicItem && immiscibleOrganicItem.mass_g > 0.05 && volume_ml > 5);
  const organicLayerVolume_ml = hasPhaseSeparation
    ? Math.max(3, Math.min(volume_ml * 0.45, immiscibleOrganicItem!.mass_g / 0.9))
    : undefined;
  const organicLayerColorHex = hasPhaseSeparation && hasIodine && immiscibleOrganicItem!.formula.toUpperCase().includes('CCL4')
    ? '#9333ea' // Iodine extracts purple into organic CCl4 / hexane phase!
    : hasPhaseSeparation && hasIodine
      ? '#a855f7'
      : '#f8fafc';

  // Check for fumes / smoke effects — full 12-type plume coverage including oxide_smoke & cryo_fog
  let hasFumes = false;
  let fumeType: FumeType2D | undefined = undefined;
  let fumeColorHex = '#cbd5e1';

  const hasDryIceCryo = updatedContents.some(c => normalizeFormula(c.formula) === 'CO2' && c.state === 's' && c.mass_g > 0.005);
  const hasLiquidN2Cryo = updatedContents.some(c => normalizeFormula(c.formula) === 'N2' && c.state === 'l' && c.mass_g > 0.005);
  const hasOxideSmokeRx = ruleOutput.reactionsOccurred.some(r =>
    r.reactionId === 'rx_red_p_o2_sun' ||
    r.reactionId === 'rx_white_p4_autoignite' ||
    r.reactionId === 'rx_mg_combustion' ||
    r.reactionId === 'rx_mg_co2_burn' ||
    r.reactionId === 'rx_na_cl2_synthesis' ||
    r.reactionId === 'rx_li_o2_burn'
  );
  const hasAlI2VioletRx = ruleOutput.reactionsOccurred.some(r => r.reactionId === 'rx_al_i2_water_catalyst');
  const isEtchedGlass = ruleOutput.reactionsOccurred.some(
    r => r.reactionId === 'rx_hf_sio2_etch' || r.reactionId === 'rx_f2_water_hypergolic'
  );
  const gardenRx = ruleOutput.reactionsOccurred.find(r => r.reactionId.startsWith('rx_chemical_garden_'));
  const hasChemicalGarden = Boolean(gardenRx);
  const chemicalGardenColorHex = gardenRx
    ? (gardenRx.reactionId.includes('cuso4') ? '#06b6d4'
      : gardenRx.reactionId.includes('cocl2') ? '#4f46e5'
      : gardenRx.reactionId.includes('niso4') ? '#10b981'
      : '#b45309')
    : undefined;
  const hasElectrolysisPlume = ruleOutput.reactionsOccurred.some(r => r.reactionId === 'rx_nacl_electrolysis_9v');

  const evolvedGasFormula = gasInfoFinal?.formula;
  const evolvedGasNorm = evolvedGasFormula ? normalizeFormula(evolvedGasFormula) : '';
  const sharedGasProf = evolvedGasFormula
    ? (SHARED_GAS_PROFILES[evolvedGasFormula] ??
       Object.entries(SHARED_GAS_PROFILES).find(([k]) => normalizeFormula(k) === evolvedGasNorm)?.[1])
    : undefined;

  if (hasDryIceCryo || hasLiquidN2Cryo) {
    hasFumes = true;
    fumeType = 'cryo_fog';
    fumeColorHex = '#e0f2fe';
  } else if (hasAlI2VioletRx || ruleOutput.hasSublimation || evolvedGasNorm === 'I2') {
    hasFumes = true;
    fumeType = 'iodine';
    fumeColorHex = ruleOutput.sublimationColorHex || SHARED_GAS_PROFILES.I2.colorHex;
  } else if (hasOxideSmokeRx) {
    hasFumes = true;
    fumeType = 'oxide_smoke';
    fumeColorHex = '#ffffff';
  } else if (evolvedGasNorm === 'NO2') {
    hasFumes = true;
    fumeType = 'no2';
    fumeColorHex = SHARED_GAS_PROFILES.NO2.colorHex;
  } else if (evolvedGasNorm === 'NO' && isOpenVessel && supportsCombustion) {
    // Colorless NO rapidly oxidizes with atmospheric O2 at the vessel mouth (2NO + O2 -> 2NO2)
    hasFumes = true;
    fumeType = 'no2';
    fumeColorHex = '#d97706';
  } else if (evolvedGasNorm === 'CL2') {
    hasFumes = true;
    fumeType = 'cl2';
    fumeColorHex = SHARED_GAS_PROFILES.Cl2.colorHex;
  } else if (evolvedGasNorm === 'BR2') {
    hasFumes = true;
    fumeType = 'br2';
    fumeColorHex = SHARED_GAS_PROFILES.Br2.colorHex;
  } else if (evolvedGasNorm === 'SO2') {
    hasFumes = true;
    fumeType = 'so2';
    fumeColorHex = SHARED_GAS_PROFILES.SO2.colorHex;
  } else if (evolvedGasNorm === 'H2S') {
    hasFumes = true;
    fumeType = 'h2s';
    fumeColorHex = SHARED_GAS_PROFILES.H2S.colorHex;
  } else if (evolvedGasNorm === 'HCL' || evolvedGasNorm === 'HBR') {
    hasFumes = true;
    fumeType = 'hcl_mist';
    fumeColorHex = SHARED_GAS_PROFILES.HCl.colorHex;
  } else if (evolvedGasNorm === 'CO2' && (gasInfoFinal?.effervescenceSpeed === 'vigorous' || gasInfoFinal?.effervescenceSpeed === 'instant')) {
    hasFumes = true;
    fumeType = 'co2';
    fumeColorHex = '#f1f5f9';
  } else if (ruleOutput.reactionsOccurred.some(r => r.reactionId === 'rx_nh3_hcl_smoke')) {
    hasFumes = true;
    fumeType = 'nh4cl';
    fumeColorHex = '#ffffff';
  } else if (sharedGasProf?.fumeType) {
    hasFumes = true;
    fumeType = sharedGasProf.fumeType as FumeType2D;
    fumeColorHex = sharedGasProf.colorHex;
  } else if (isBoiling || temp_c >= 75.0 || hasCarbonSnake) {
    hasFumes = true;
    fumeType = 'steam';
    fumeColorHex = '#e2e8f0';
  }

  const isExplosion =
    Boolean(ruleOutput.isExplosion) ||
    ruleOutput.reactionsOccurred.some(
      r =>
        r.reactionId === 'rx_na_water_reaction' ||
        r.reactionId === 'rx_sodium_water_pyrotechnic' ||
        r.reactionId.includes('k_water') ||
        r.controllerId === 'k_water_skitter' ||
        r.controllerId === 'na_water_skitter'
    );
  const isDangerous =
    Boolean(ruleOutput.isDangerous) ||
    isExplosion ||
    ruleOutput.reactionsOccurred.some(
      r => r.reactionId.includes('dangerous') || r.reactionId.includes('na_water') || r.reactionId.includes('k_water')
    );

  return {
    reactionsOccurred: ruleOutput.reactionsOccurred,
    updatedContents,
    finalTemperature_c: temp_c,
    finalPh,
    finalLiquidColorHex,
    liquidOpacity: computeLiquidOpacity(finalLiquidColorHex, turbidity, volume_ml) || liquidOpacity,
    mixtureViscosity_mPa_s: physProps.viscosity_mPa_s,
    surfaceTension_N_m: physProps.surfaceTension_N_m,
    mixtureCp_J_kgK: physProps.cp_J_kgK,
    density_g_ml: physProps.density_g_ml,
    hasPrecipitate,
    precipitateInfo,
    precipitateLayers,
    solidChunks,
    hasGas: hasGasOccurred,
    gasInfo: gasInfoFinal,
    isBoiling,
    isExplosion,
    isDangerous,
    warning_en: ruleOutput.warning_en,
    warning_vi: ruleOutput.warning_vi,
    hasPhaseSeparation,
    organicLayerVolume_ml,
    organicLayerColorHex,
    hasFumes,
    fumeType,
    fumeColorHex,
    hasChemiluminescence: hasChemiluminescence || ruleOutput.reactionsOccurred.some(r => r.reactionId === 'rx_white_p4_autoignite'),
    chemiluminescenceColorHex: ruleOutput.reactionsOccurred.some(r => r.reactionId === 'rx_white_p4_autoignite')
      ? '#86efac'
      : chemiluminescenceColorHex,
    hasCarbonSnake,
    isEtchedGlass,
    hasChemicalGarden,
    chemicalGardenColorHex,
    hasElectrolysisPlume,
    turbidity,
    foamHead_mm,
    flameTestColorHex,
    hasSilverMirror,
    activeControllerIds: ruleOutput.activeControllerIds,
    surfacePlating: ruleOutput.surfacePlating,
    hasSublimation: ruleOutput.hasSublimation,
    sublimationColorHex: ruleOutput.sublimationColorHex,
    escapedGas_g: Object.keys(escapedGas_g).length > 0 ? escapedGas_g : undefined,
  };
}
