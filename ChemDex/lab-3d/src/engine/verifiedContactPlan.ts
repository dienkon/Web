import { identifySpecies } from '../science/speciesIdentity';
import { availableInBulk, availableReagent } from '../science/reagentAvailability';
import { programInputs, residualContact } from './residualContact';
import { benchCandidates, benchReady } from './benchPrograms';
import { manualCandidate } from './manualChemistry';
import { silverAmmoniaExtent } from '../science/silverAmmonia';
import type { VesselState } from '../types/chemistry';
import type { ActiveKineticsState, Language } from '../store/useAppStore';
import type { MixResult } from '../shared/schemas';
import type { ReactionProgram } from '../shared/programSchema';
import { findHandcraftedProgram } from '../vfx/programs/resolver';
import { planStudioProgram } from './studioProgram';
import { copperAmmoniaInventory } from '../science/copperAmmoniaEquilibrium';
import { getProgramById } from '../vfx/programs/library';
import { COPPER_AMMONIA_EQUATION } from './copperAmmoniaLedger';
import { landoltCapacity, landoltInventory } from '../science/landoltClock';

/** A recognized pH model does not establish that precipitation or other
 * verified multireagent chemistry is absent. Native reactions keep priority;
 * this planner is used only when that solver found no irreversible step. */
export function planVerifiedContact(vessel: VesselState, language: Language, isHeated: boolean, conditionedOnly = false) {
  const copperAmmonia = copperAmmoniaInventory(vessel.contents, vessel.volume_ml);
  const landolt = landoltInventory(vessel.contents, vessel.volume_ml);
  const clock = landolt && (landoltCapacity(landolt) > 1e-12 || Math.min(landolt.iodine, landolt.sulfite) > 1e-12);
  const program = copperAmmonia ? getProgramById('cuso4_nh3') : clock ? getProgramById('iodine_clock') : findHandcraftedProgram(vessel.substances, vessel.contents, {
    temperature_c: vessel.temperature_c, isHeated, isSealed: vessel.isSealed,
    volume_ml: vessel.volume_ml, pH: vessel.ph, ignitedProgramId: vessel.ignitedProgramId,
  });
  if (!program || residualContact(vessel, programInputs(program)) || ['indicator', 'emission', 'dilution'].includes(program.chemistry.representation ?? '')
    || program.chemistry.species.filter(item => item.role === 'reactant').length < (conditionedOnly ? 1 : 2)
    || !program.chemistry.species.some(item => item.role === 'product')) return null;
  if (conditionedOnly && !copperAmmonia && !clock && program.chemistry.kinetics.model !== 'heat_activated'
    && !program.chemistry.species.some(item => item.role === 'catalyst')) return null;
  return planKnownContact(program, vessel, language, copperAmmonia ? COPPER_AMMONIA_EQUATION : undefined);
}

/** Rebase a known reaction on the current material, including product rows. */
export function planKnownContact(program: ReactionProgram, vessel: VesselState, language: Language, equation?: string) {
  const baseline = { ...vessel, contents: vessel.contents.map(item => ({ ...item })) };
  const plan = planStudioProgram(program, baseline, language);
  if (!plan.kinetics) return null;
  const kinetics: ActiveKineticsState = plan.kinetics;
  if (equation) kinetics.equation = equation;
  const mixResult: MixResult = { reaction_id: program.id, summary: kinetics.reactionName, equation: kinetics.equation,
    reactants: program.chemistry.species.filter(item => item.role === 'reactant').map(item => item.formula),
    products: program.chemistry.species.filter(item => item.role === 'product').map(item => item.formula),
    safety_notes: (language === 'vi' ? program.chemistry.warning_vi : program.chemistry.warning_en) ?? '',
    observable_changes: kinetics.reactionName, effects: [], confidence: program.confidence,
    is_dangerous: !!program.chemistry.hazards?.length,
    new_vessel_state: { has_gas: false, is_boiling: vessel.isBoiling, is_explosion: false,
      has_precipitate: vessel.hasPrecipitate, liquid_level: vessel.volume,
      liquid_color: vessel.liquidColor, temperature_c: vessel.temperature_c } };
  return { vessel: { ...baseline, hasGas: false, isExplosion: false }, kinetics, mixResult };
}

export function glucoseCopperProgram(vessel: VesselState) {
  if (vessel.volume_ml <= 0 || vessel.isShattered || vessel.isSealed) return null;
  let sugar = false, complex = false, base = false, hydroxide = false;
  for (const item of vessel.contents) {
    if (item.moles <= 1e-10 || (item.location && item.location !== 'bulk')) continue;
    const formula = identifySpecies(item.formula).formula;
    const phase = item.phase ?? item.state;
    if (phase === 'aq' && formula === 'C6H12O6') sugar = true;
    else if (phase === 'aq' && formula === '(C6H11O6)2Cu') complex = true;
    else if (phase === 'aq' && formula === 'NaOH') base = true;
    else if (phase === 's' && formula === 'Cu(OH)2') hydroxide = true;
    else if (!['H2O', 'Cu2O', 'C6H11O7Na', 'Na2SO4', 'CuSO4'].includes(formula)) return null;
  }
  if (sugar && hydroxide && vessel.temperature_c <= 40) return 'glucose_cuoh2_complex';
  if (!base || vessel.temperature_c < 65 || vessel.temperature_c > 98) return null;
  return complex ? 'glucose_complex_alkaline' : sugar && hydroxide ? 'glucose_cuoh2_hot' : null;
}

/** Heat/catalyst-driven chemistry must enter a progressive ledger before the
 * instantaneous native solver consumes all reagents at once. */
export function planConditionedContact(vessel: VesselState, language: Language, isHeated: boolean) {
  // The native solver emits the entire gas inventory at first contact. Use
  // the surface ledger so each pulse corresponds to copper actually consumed.
  // The shared program checks the acid grade against the initial mixture.
  if (vessel.volume_ml > 0 && !vessel.isShattered &&
    vessel.contents.some(c => availableReagent(c, 'Cu', 's')) &&
    vessel.contents.some(c => availableReagent(c, 'HNO3', 'aq')) &&
    vessel.contents.every(c => !availableInBulk(c) ||
      ['Cu','HNO3','H2O','Cu(NO3)2','NO2','NO'].includes(identifySpecies(c.formula).formula))) {
    for (const id of ['cu_hno3_conc', 'cu_hno3_dilute']) {
      const program = getProgramById(id);
      if (!program || residualContact(vessel,programInputs(program))) continue;
      const plan = planKnownContact(program, vessel, language);
      if (plan) return plan;
    }
  }
  // Keep the native multi-reaction solver for dissolved carbonate and
  // competing reagents. A finite chalk dose erodes at its wetted surface.
  if (vessel.volume_ml > 0 && !vessel.isShattered &&
    vessel.contents.some(c => availableReagent(c, 'CaCO3', 's')) &&
    vessel.contents.some(c => availableReagent(c, 'HCl', 'aq')) &&
    vessel.contents.every(c => !availableInBulk(c) || availableReagent(c, 'CaCO3', 's')
      || ['HCl', 'H2O', 'CaCl2', 'NaCl', 'KCl', 'CO2'].includes(identifySpecies(c.formula).formula))) {
    const program = getProgramById('caco3_hcl');
    const plan = program && planKnownContact(program, vessel, language);
    if (plan) {
      // Preserve the manual journal/controller id while using the shared ledger.
      plan.mixResult.reaction_id = plan.kinetics.reactionId = 'caco3_hcl_gas';
      return plan;
    }
  }
  const manual = manualCandidate(vessel);
  if (manual) {
    const plan = planKnownContact(manual,vessel,language);
    if (plan) return plan;
  }
  const glucose = glucoseCopperProgram(vessel);
  if (glucose) {
    const program = getProgramById(glucose);
    if (program) return planKnownContact(program, vessel, language);
  }
  if (vessel.volume_ml > 0 && (silverAmmoniaExtent(vessel.contents) ?? 0) > 0) {
    const program = getProgramById('agcl_nh3');
    if (program) return planKnownContact(program, vessel, language);
  }
  for (const p of benchCandidates(vessel)) {
    if (benchReady(vessel,p)) return planKnownContact(p,vessel,language);
  }
  return planVerifiedContact(vessel, language, isHeated, true);
}
