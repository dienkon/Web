import type { MultiStepReactionResult } from './chemistryEngine';
import type { SubstanceContent, VesselState } from '../types/chemistry';
import { isAluminumReaction } from '../science/aluminumHydroxideEquilibrium';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { readComposition } from '../science/balance';
import { precipitateComponents, withLegacyPrecipitateOrigins } from '../science/precipitateInventory';
import { computeMolarMass } from './ledger';
import { applyLedgerWithThermalSinks } from './thermalLedger';
import { projectAqueousSolution } from './aqueousProjection';
import type { ActiveKineticsState } from '../store/useAppStore';
import { isContactSuspensionRow, partitionDryStock } from '../physical/stockLiquidContact';

interface MaterialSpecies { formula: string; coeff: number; phase: string }
/** Serializable finite native steps. Extents/enthalpies come from the actual
 * speciation-limited prediction, never from a VFX recipe's nominal mass. */
export interface AluminumMaterialStage {
  reactionId: string;
  extent_mol: number;
  deltaH_kJ_mol: number;
  weight_molAl: number;
  reactants: MaterialSpecies[];
  products: MaterialSpecies[];
}

export function aluminumMaterialStages(chemistry: MultiStepReactionResult): AluminumMaterialStage[] | null {
  if (!chemistry.reactionsOccurred.length || chemistry.reactionsOccurred.some(r => !isAluminumReaction(r.reactionId))) return null;
  return chemistry.reactionsOccurred.map(r => {
    // These reviewed native routes contain aqueous salts/base and solid
    // Al(OH)3 only. Do not generalize this phase mapping to other reactions.
    const reactants = Object.entries(r.match.stoichiometry).map(([formula, coeff]) => ({ formula, coeff,
      phase: sameMolecularFormula(formula, 'Al(OH)3') ? 's' : 'aq' }));
    return { reactionId: r.reactionId, extent_mol: r.xi, deltaH_kJ_mol: r.deltaH_kJ,
      weight_molAl: r.xi * reactants.reduce((s, c) => s + c.coeff * (readComposition(c.formula).atoms.Al ?? 0), 0),
      reactants, products: Object.entries(r.match.products).map(([formula, p]) => ({ formula, coeff: p.coeff, phase: p.state })) };
  });
}

// Display time for a stirred sample, not an experimentally fitted rate.
// A drop changes only a fraction of the aluminum already in the vessel.
function contactDuration(stages: AluminumMaterialStage[], vessel: VesselState) {
  const total = vessel.contents.reduce((sum, c) => {
    if (c.location && c.location !== 'bulk') return sum;
    const f = identifySpecies(c.formula).formula;
    const count = f === 'Al2(SO4)3' ? 2 : ['AlCl3', 'Al(OH)3', 'Na[Al(OH)4]'].includes(f) ? 1 : 0;
    return sum + count * c.moles;
  }, 0);
  const changing = stages.reduce((sum, stage) => sum + stage.weight_molAl, 0);
  const dissolving = stages.some(s => s.reactants.some(r => r.phase === 's'));
  return 0.32 + (dissolving ? 1.65 : 1.05) * Math.min(1, changing / Math.max(total, 1e-12));
}

/** Both metered samples and direct stock additions start from actual contact
 * inventory. The predicted endpoint is a plan, not already-created products. */
export function planAluminumMaterialReaction(vessel: VesselState, chemistry: MultiStepReactionResult, language: 'vi' | 'en' = 'vi') {
  const materialStages = aluminumMaterialStages(chemistry), result = chemistry.combinedMixResult;
  if (!materialStages || !result) return null;
  // The equilibrium solver can alternate between gel formation and
  // dissolution while converging. Preserve every extent in the ledger,
  // but display the net direction for this dose.
  const change = materialStages.reduce((sum, s) => sum + s.weight_molAl * (
    s.products.some(p => p.phase === 's') ? 1 : s.reactants.some(r => r.phase === 's') ? -1 : 0), 0);
  const primary = materialStages.findIndex(s => change > 1e-12 ? s.products.some(p => p.phase === 's')
    : change < -1e-12 ? s.reactants.some(r => r.phase === 's') : s.reactionId.endsWith('_aluminate'));
  const reaction = chemistry.reactionsOccurred[Math.max(0, primary)];
  const mixResult = { ...result, reaction_id: reaction.reactionId, equation: reaction.equation,
    ionic_equation: reaction.match.ionic_equation, summary: reaction.summary,
    observable_changes: (language === 'vi' ? reaction.match.observable_vi : reaction.match.observable_en) ?? reaction.summary };
  const baseline = { ...vessel, contents: withLegacyPrecipitateOrigins(vessel) };
  const kinetics: ActiveKineticsState = {
    vesselId: vessel.id, reactionId: reaction.reactionId, startTime: Date.now(),
    duration: contactDuration(materialStages, baseline), progress: 0,
    reactionName: mixResult.summary, equation: mixResult.equation,
    initialLiquidColor: vessel.liquidColor ?? '#f8fafc', targetLiquidColor: chemistry.finalLiquidColor,
    hasGas: false, hasPrecipitate: chemistry.hasPrecipitate, precipitateColor: chemistry.precipitateColor,
    precipitateSubstance: chemistry.precipitateSubstance, precipitateMorphology: 'GEL',
    dissolvingReactants: [], targetTemp: chemistry.finalTemperature_c,
    materialStages, initialVesselBaseline: baseline,
  };
  return { vessel: { ...baseline, ...projectAqueousSolution(baseline) }, mixResult, kinetics };
}

/** Illustrative normalized first-order progression, NOT measured nucleation or
 * dissolution kinetics. Sequential time shares follow reacted mol Al, so tiny
 * numerical correction steps cannot occupy whole seconds of the animation. */
export function aluminumStageFractions(stages: readonly AluminumMaterialStage[], progress: number): number[] {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const total = stages.reduce((s, stage) => s + stage.weight_molAl, 0);
  let preceding = 0;
  return stages.map(stage => {
    const start = preceding; preceding += stage.weight_molAl;
    const local = stage.weight_molAl > 0 ? Math.max(0, Math.min(1, (p * total - start) / stage.weight_molAl)) : 0;
    return p === 1 ? 1 : local === 1 ? 1 : -Math.expm1(-4 * local) / -Math.expm1(-4);
  });
}

/** Largest cumulative clock position that leaves today's dry carriers intact.
 * Invert the same staged conversion curve used by material replay; clipping
 * only the ledger would otherwise let the clock skip protected inventory. */
export function aluminumStockProgressLimit(stages: readonly AluminumMaterialStage[], baseline: VesselState, current: VesselState): number {
  const inert = partitionDryStock(current).inertContents;
  if (!inert.length) return 1;
  const contents = baseline.contents.map(row => ({ ...row, reserved: 0 }));
  for (const formula of new Set(inert.map(row => row.formula))) {
    let remaining = inert.filter(row => sameMolecularFormula(row.formula, formula)).reduce((sum, row) => sum + row.moles, 0);
    for (const row of contents) if (row.phase === 's' && sameMolecularFormula(row.formula, formula) && !isContactSuspensionRow(baseline, row)) {
      row.reserved = Math.min(row.moles, remaining); remaining -= row.reserved;
    }
  }
  const total = stages.reduce((sum, stage) => sum + stage.weight_molAl, 0);
  if (!(total > 0)) return 1;
  let preceding = 0;
  const matches = (row: SubstanceContent, species: MaterialSpecies) => (!row.location || row.location === 'bulk')
    && sameMolecularFormula(row.formula, species.formula) && (row.phase ?? row.state) === species.phase;
  for (const stage of stages) {
    let extent = stage.extent_mol;
    for (const species of stage.reactants) extent = Math.min(extent,
      contents.filter(row => matches(row, species)).reduce((sum, row) => sum + Math.max(0, row.moles - row.reserved), 0) / species.coeff);
    if (extent < stage.extent_mol - 1e-14) {
      const fraction = Math.max(0, extent / stage.extent_mol);
      const local = -Math.log1p(-fraction * -Math.expm1(-4)) / 4;
      return (preceding + stage.weight_molAl * local) / total;
    }
    for (const species of stage.reactants) {
      let needed = extent * species.coeff;
      for (const row of contents) if (matches(row, species)) {
        const taken = Math.min(needed, Math.max(0, row.moles - row.reserved)); row.moles -= taken; needed -= taken;
      }
    }
    for (const species of stage.products) contents.push({ formula: species.formula, phase: species.phase,
      moles: extent * species.coeff, mass_g: 0, reserved: 0 });
    preceding += stage.weight_molAl;
  }
  return 1;
}

export function applyAluminumMaterialProgress(stages: readonly AluminumMaterialStage[], baseline: VesselState,
  current: VesselState, progress: number, elapsed_s = 0): Partial<VesselState> {
  const legacyStock = baseline.precipitateSubstance && baseline.stockMotion?.grains.some(pose => sameMolecularFormula(pose.formula, baseline.precipitateSubstance!));
  const contents = withLegacyPrecipitateOrigins(legacyStock ? { ...baseline, precipitateSubstance: undefined } : baseline);
  const dry = partitionDryStock(current).inertContents, minimumMoles = new Map<SubstanceContent, number>();
  for (const formula of new Set(dry.map(row => row.formula))) {
    let remaining = dry.filter(row => sameMolecularFormula(row.formula, formula)).reduce((sum, row) => sum + row.moles, 0);
    for (const row of contents) if (row.phase === 's' && sameMolecularFormula(row.formula, formula) && !isContactSuspensionRow(baseline, row)) {
      const reserved = Math.min(row.moles, remaining); minimumMoles.set(row, reserved); remaining -= reserved;
    }
  }
  const fractions = aluminumStageFractions(stages, progress);
  let heat_J = baseline.programHeatApplied_J ?? 0;
  const matching = (c: SubstanceContent, s: MaterialSpecies) => (!c.location || c.location === 'bulk')
    && sameMolecularFormula(c.formula, s.formula) && (c.phase ?? c.state ?? identifySpecies(c.formula).phase) === s.phase;
  for (const [index, stage] of stages.entries()) {
    let extent = stage.extent_mol * fractions[index];
    for (const s of stage.reactants) {
      const available = contents.filter(c => matching(c, s)).reduce((sum, c) => sum + Math.max(0, c.moles - (minimumMoles.get(c) ?? 0)), 0);
      extent = Math.min(extent, available / s.coeff);
    }
    if (!(extent > 0)) continue;
    for (const s of stage.reactants) {
      let needed = extent * s.coeff;
      for (const c of contents) {
        if (!matching(c, s) || !(c.moles > 0) || !(needed > 0)) continue;
        const removed = Math.min(needed, Math.max(0, c.moles - (minimumMoles.get(c) ?? 0))), keep = (c.moles - removed) / c.moles;
        c.moles *= keep; c.mass_g *= keep; needed = Math.max(0, needed - removed);
      }
    }
    for (const s of stage.products) {
      const amount = extent * s.coeff;
      const existing = contents.find(c => matching(c, s) && (s.phase !== 's' || c.solidOrigin === 'precipitate'));
      if (existing) { existing.moles += amount; existing.mass_g += amount * computeMolarMass(s.formula); }
      else contents.push({ formula: s.formula, phase: s.phase, moles: amount, mass_g: amount * computeMolarMass(s.formula),
        ...(s.phase === 's' ? { solidOrigin: 'precipitate', precipitateFormation: 'GEL' } : {}) });
    }
    heat_J -= extent * stage.deltaH_kJ_mol * 1000;
  }
  const components = precipitateComponents(contents, baseline.hasPrecipitate ? baseline.precipitateSubstance : undefined);
  const precipitateAmount_g = components.reduce((s, c) => s + c.mass_g, 0);
  const hasPrecipitate = precipitateAmount_g > 1e-12;
  return applyLedgerWithThermalSinks({ contents, mass_g: contents.reduce((s, c) => s + c.mass_g, 0),
    substances: [...new Set(contents.filter(c => c.moles > 1e-12).map(c => c.formula))],
    programHeatApplied_J: heat_J, escapedGas_g: baseline.escapedGas_g, hasGas: false, liquidColor: '#f8fafc',
    hasPrecipitate, precipitateAmount_g, precipitateSubstance: components[0]?.formula,
    precipitateColor: hasPrecipitate ? '#ffffff' : undefined, precipitateMorphology: hasPrecipitate ? 'GEL' : undefined,
    // Optical intensity comes from the physical suspension, not elapsed time.
    turbidity: 0 }, baseline, current, elapsed_s);
}
