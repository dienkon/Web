import type { ActiveKineticsState, Language } from '../store/useAppStore';
import type { MixResult } from '../shared/schemas';
import type { SubstanceContent, VesselState } from '../types/chemistry';
import { executeMultiStepReactions } from './chemistryEngine';
import { aluminumMaterialStages } from './aluminumMaterialProgress';
import { planStudioProgram } from './studioProgram';
import { programMaximumReactionMoles } from './ledger';
import { reactionReplayProgress } from './reactionProgress';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { withLegacyPrecipitateOrigins } from '../science/precipitateInventory';
import { copperAmmoniaInventory } from '../science/copperAmmoniaEquilibrium';
import { landoltInventory } from '../science/landoltClock';
import { availableInBulk } from '../science/reagentAvailability';
import { solutionIndicatorColor } from '../science/indicatorAppearance';

const PASSIVE_ADDITIVES = new Set([
  'H2O',
  'Phenolphthalein',
  'Methyl_Orange',
  'Bromothymol_Blue',
  'Universal_Indicator',
  'Litmus',
  'Starch',
]);

export interface ReactionPlanLike {
  vessel: VesselState;
  kinetics: ActiveKineticsState;
  mixResult: MixResult;
}

function normalizeRxId(id: string | undefined): string {
  return (id ?? '').trim().toLowerCase();
}

export function isSameReactionId(a: string | undefined, b: string | undefined): boolean {
  const na = normalizeRxId(a);
  const nb = normalizeRxId(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Normalize deterministic rule aliases vs handcrafted program ids (e.g. 'fe_cuso4_displacement' vs 'fe_cuso4')
  return na.startsWith(`${nb}_`) || nb.startsWith(`${na}_`);
}

export function solidReactantTotals(contents: readonly SubstanceContent[], kinetics: ActiveKineticsState): { mass_g: number; moles: number } | null {
  const solidSpecies = kinetics.program?.chemistry.species.find(s => s.role === 'reactant' && s.phase === 's');
  if (!solidSpecies) return null;
  let mass_g = 0;
  let moles = 0;
  for (const item of contents) {
    if (
      item.moles > 0
      && (!item.location || item.location === 'bulk')
      && (!item.phase || item.phase === 's')
      && sameMolecularFormula(item.formula, solidSpecies.formula)
    ) {
      mass_g += Math.max(0, item.mass_g);
      moles += Math.max(0, item.moles);
    }
  }
  return mass_g > 0 ? { mass_g, moles } : null;
}

function hasAllProgramReactants(kinetics: ActiveKineticsState, baseline: VesselState): boolean {
  if (kinetics.program?.id === 'cuso4_nh3') {
    return Boolean(copperAmmoniaInventory(baseline.contents, baseline.volume_ml));
  }
  if (kinetics.program?.id === 'iodine_clock') {
    return Boolean(landoltInventory(baseline.contents, baseline.volume_ml));
  }
  const reactants = kinetics.program?.chemistry.species.filter(s => s.role === 'reactant') ?? [];
  if (reactants.length === 0) return false;
  return reactants.every(spec =>
    baseline.contents.some(c =>
      sameMolecularFormula(c.formula, spec.formula)
      && (!c.phase || c.phase === spec.phase)
      && (!c.location || c.location === 'bulk')
      && c.moles > 1e-12
    )
  );
}

/**
 * Preserves live ongoing reaction appearance flags on the updated vessel so
 * adding an extra slice, spectator, or indicator never flashes gas/boiling/precipitate off.
 */
function preserveLiveVesselFlags(prevVessel: VesselState, nextVessel: VesselState): VesselState {
  return {
    ...nextVessel,
    hasGas: nextVessel.hasGas || prevVessel.hasGas,
    gasColor: nextVessel.gasColor ?? prevVessel.gasColor,
    isBoiling: nextVessel.isBoiling || prevVessel.isBoiling,
    boilingIntensity: nextVessel.boilingIntensity ?? prevVessel.boilingIntensity,
    hasPrecipitate: nextVessel.hasPrecipitate || prevVessel.hasPrecipitate,
    precipitateColor: nextVessel.precipitateColor ?? prevVessel.precipitateColor,
    precipitateSubstance: nextVessel.precipitateSubstance ?? prevVessel.precipitateSubstance,
    precipitateMorphology: nextVessel.precipitateMorphology ?? prevVessel.precipitateMorphology,
    precipitateAmount_g: Math.max(nextVessel.precipitateAmount_g ?? 0, prevVessel.precipitateAmount_g ?? 0),
    turbidity: nextVessel.turbidity !== undefined ? nextVessel.turbidity : prevVessel.turbidity,
    lastReactionId: nextVessel.lastReactionId ?? prevVessel.lastReactionId,
  };
}

/**
 * Seamlessly rebases an ALREADY-RUNNING reaction when new matter enters the same
 * vessel and triggers/continues the SAME reaction (e.g. pour slices 2..N, dropping
 * extra reactant, or adding water/indicator during Na+H2O / Zn+HCl / Fe+CuSO4).
 *
 * Guarantees:
 * - `startTime` stays identical so ReactionSimulationEngine & ProgramPlayer never restart or teleport.
 * - `progress` never jumps back to 0 when previous progress > 0.
 * - `replayProgressBase` anchors `applyProgramWithThermalSinks` cleanly on the new baseline,
 *   preserving exact mass, atom, and heat conservation (`programHeatApplied_J`).
 * - `surfaceReferenceMass_g` / `surfaceReferenceMoles` are retained so molten Na never
 *   re-freezes and metal-acid surface-area kinetics stay smooth.
 */
export function rebaseKineticsForInflow(
  prevKin: ActiveKineticsState | undefined,
  prevVessel: VesselState,
  incoming: ReactionPlanLike,
): ReactionPlanLike {
  if (!prevKin || prevKin.progress >= 1 || !isSameReactionId(prevKin.reactionId, incoming.kinetics.reactionId)) {
    return incoming;
  }
  // Allow an escalated disruptive regime (e.g. bulk >=0.5g Na shatter, duration <= 0.35s) to take over cleanly.
  if (incoming.kinetics.duration <= 0.35 && prevKin.duration > 1.0) {
    return incoming;
  }

  const nextVessel = preserveLiveVesselFlags(prevVessel, incoming.vessel);

  // Progressive program or staged aluminum kinetics with exact ledger replay
  if ((prevKin.program || prevKin.materialStages) && prevKin.initialVesselBaseline && (incoming.kinetics.program || incoming.kinetics.materialStages)) {
    const program = incoming.kinetics.program ?? prevKin.program;
    const rawBaseline = incoming.kinetics.initialVesselBaseline ?? nextVessel;
    const newBaseline: VesselState = {
      ...rawBaseline,
      contents: withLegacyPrecipitateOrigins(rawBaseline),
      programHeatApplied_J: nextVessel.programHeatApplied_J ?? prevVessel.programHeatApplied_J ?? rawBaseline.programHeatApplied_J ?? 0,
    };

    let nextProgress = prevKin.progress;
    let nextDuration = prevKin.duration;

    if (incoming.kinetics.materialStages) {
      // Replan only the unconverted inventory. Do not squeeze a new drop
      // into the final frame of the previous reaction.
      nextProgress = Math.min(0.85, prevKin.progress);
      nextDuration = incoming.kinetics.duration / (1 - nextProgress);
    } else if (program && program.id !== 'iodine_clock' && program.id !== 'cuso4_nh3') {
      const oldReplayBase = prevKin.replayProgressBase ?? 0;
      const oldXi = reactionReplayProgress(prevKin, prevKin.progress);
      const oldSegmentExtent = programMaximumReactionMoles(program, prevKin.initialVesselBaseline);
      const oldRemainingExtent = oldSegmentExtent * Math.max(0, 1 - oldXi);
      // Total cumulative moles reacted across all prior rebase segments:
      // If oldSegmentExtent was (1 - oldReplayBase) of total, then alreadyDone = oldSegmentExtent * (oldReplayBase + (1 - oldReplayBase)*oldXi) / (1 - oldReplayBase)
      const oldCumulativeTotal = oldReplayBase < 1 - 1e-9
        ? oldSegmentExtent / (1 - oldReplayBase)
        : oldSegmentExtent;
      const alreadyDoneExtent = Math.max(0, oldCumulativeTotal - oldRemainingExtent);
      const newRemainingExtent = programMaximumReactionMoles(program, newBaseline);

      if (newRemainingExtent > oldRemainingExtent * (1 + 1e-6)) {
        // Additional limiting reactant entered: adjust progress smoothly to true cumulative completion
        // (never snaps back to 0 once alreadyDoneExtent > 0) and give remaining extent proportionate time.
        const newCumulativeTotal = alreadyDoneExtent + newRemainingExtent;
        const computed = newCumulativeTotal > 1e-15 ? alreadyDoneExtent / newCumulativeTotal : prevKin.progress;
        nextProgress = Math.max(
          prevKin.progress > 1e-6 ? Math.min(prevKin.progress, 0.02) : 0,
          Math.min(prevKin.progress, computed),
        );
        const remainingOldTime = Math.max(0.25, prevKin.duration * Math.max(0, 1 - prevKin.progress));
        const ratio = oldRemainingExtent > 1e-15 ? Math.min(4, newRemainingExtent / oldRemainingExtent) : 1;
        const targetRemainingTime = Math.max(remainingOldTime, Math.min(incoming.kinetics.duration, remainingOldTime * Math.cbrt(ratio)));
        nextDuration = Math.max(prevKin.duration, targetRemainingTime / Math.max(0.08, 1 - nextProgress));
      } else {
        // Pure spectator / excess reagent / indicator added: keep exact progress & duration!
        nextProgress = prevKin.progress;
        nextDuration = prevKin.duration;
      }
    } else if (program?.id === 'iodine_clock') {
      nextProgress = prevKin.progress;
      nextDuration = prevKin.duration;
    }

    // Preserve surface/thermal reference solid mass (increment only by actually newly added solid mass)
    const prevSolidBefore = solidReactantTotals(prevVessel.contents, prevKin);
    const prevSolidAfter = solidReactantTotals(newBaseline.contents, incoming.kinetics);
    const addedSolidMass = Math.max(0, (prevSolidAfter?.mass_g ?? 0) - (prevSolidBefore?.mass_g ?? 0));
    const addedSolidMoles = Math.max(0, (prevSolidAfter?.moles ?? 0) - (prevSolidBefore?.moles ?? 0));
    const origSolid = solidReactantTotals(prevKin.initialVesselBaseline.contents, prevKin);
    const baseRefMass = prevKin.surfaceReferenceMass_g ?? origSolid?.mass_g;
    const baseRefMoles = prevKin.surfaceReferenceMoles ?? origSolid?.moles;

    const mergedKinetics: ActiveKineticsState = {
      ...incoming.kinetics,
      startTime: prevKin.startTime,
      progress: nextProgress,
      replayProgressBase: nextProgress,
      duration: nextDuration,
      initialLiquidColor: prevKin.initialLiquidColor,
      initialVesselBaseline: newBaseline,
      targetPrecipitateMass_g: undefined,
      surfaceReferenceMass_g: baseRefMass !== undefined ? baseRefMass + addedSolidMass : undefined,
      surfaceReferenceMoles: baseRefMoles !== undefined ? baseRefMoles + addedSolidMoles : undefined,
    };
    return { vessel: nextVessel, kinetics: mergedKinetics, mixResult: incoming.mixResult };
  }

  // Non-program instantaneous multi-step visual kinetics: never snap back to 0 or restart startTime
  const mergedKinetics: ActiveKineticsState = {
    ...incoming.kinetics,
    startTime: prevKin.startTime,
    progress: Math.min(0.85, Math.max(0, prevKin.progress)),
    initialLiquidColor: prevKin.initialLiquidColor,
  };
  return { vessel: nextVessel, kinetics: mergedKinetics, mixResult: incoming.mixResult };
}

/**
 * Keeps an already-running reaction alive & smoothly rebased when a non-reacting
 * chemical (e.g. water, NaCl, pH indicator, inert solid) is added to the vessel,
 * instead of deleting `activeKinetics[targetId]` and aborting the reaction mid-way.
 */
export function continueActiveReactionAfterSpectatorInflow(
  prevKin: ActiveKineticsState | undefined,
  prevVessel: VesselState,
  updatedVessel: VesselState,
  language: Language,
): { vessel: VesselState; kinetics: ActiveKineticsState | null } {
  if (!prevKin || prevKin.progress >= 1 || updatedVessel.isShattered) {
    return { vessel: updatedVessel, kinetics: null };
  }

  const preservedVessel = preserveLiveVesselFlags(prevVessel, updatedVessel);

  // Progressive program / staged material reaction: rebase cleanly onto updatedVessel
  if ((prevKin.program || prevKin.materialStages) && prevKin.initialVesselBaseline) {
    const baseline: VesselState = {
      ...preservedVessel,
      contents: withLegacyPrecipitateOrigins(preservedVessel),
      programHeatApplied_J: preservedVessel.programHeatApplied_J ?? prevVessel.programHeatApplied_J ?? 0,
    };

    let materialStages = prevKin.materialStages;
    if (materialStages) {
      materialStages = aluminumMaterialStages(
        executeMultiStepReactions(
          baseline.contents,
          baseline.substances,
          baseline.volume_ml,
          baseline.temperature_c,
          baseline.temperature_c > 25,
          language,
          { preserveQuantities: true, vesselContact: baseline },
        ),
      ) ?? undefined;
      if (!materialStages?.length) return { vessel: updatedVessel, kinetics: null };
    } else if (!hasAllProgramReactants(prevKin, baseline)) {
      return { vessel: updatedVessel, kinetics: null };
    }

    const origSolid = solidReactantTotals(prevKin.initialVesselBaseline.contents, prevKin);
    const rebased: ActiveKineticsState = {
      ...prevKin,
      materialStages,
      initialVesselBaseline: baseline,
      replayProgressBase: prevKin.progress,
      targetPrecipitateMass_g: undefined,
      surfaceReferenceMass_g: prevKin.surfaceReferenceMass_g ?? origSolid?.mass_g,
      surfaceReferenceMoles: prevKin.surfaceReferenceMoles ?? origSolid?.moles,
    };
    return { vessel: preservedVessel, kinetics: rebased };
  }

  // Non-program visual animation still in flight: keep it running and update target color if indicator shifted it
  return {
    vessel: preservedVessel,
    kinetics: {
      ...prevKin,
      targetLiquidColor: updatedVessel.liquidColor ?? prevKin.targetLiquidColor,
    },
  };
}

/**
 * Checks whether an actively running progressive `program` reaction (e.g. Fe+CuSO4,
 * Cu+AgNO3, Cu+HNO3, Na+H2O, Zn+HCl) should be cleanly rebased rather than hijacked
 * by the instantaneous `executeMultiStepReactions` solver when a new chemical enters.
 *
 * Returns `true` when:
 * - `prevKin` is an active progressive `program` (`progress < 1`)
 * - The newly added chemical is either a passive additive (water / indicator), a species
 *   already participating in `prevKin.program` (reactant / product / catalyst), OR does
 *   not introduce any DIFFERENT deterministic reaction with the vessel's current contents.
 */
export function shouldContinueRunningProgramOnInflow(
  prevKin: ActiveKineticsState | undefined,
  addedFormula: string,
  contactVessel: VesselState,
  isHeated: boolean,
  language: Language,
): boolean {
  if (!prevKin?.program || !prevKin.initialVesselBaseline || prevKin.progress >= 1 || contactVessel.isShattered) {
    return false;
  }
  const program = prevKin.program;
  if (!hasAllProgramReactants(prevKin, contactVessel)) return false;

  const normAdded = identifySpecies(addedFormula).formula;
  const programFormulas = new Set(
    program.chemistry.species.map(s => identifySpecies(s.formula).formula.toLowerCase()),
  );
  if (program.chemistry.conditions?.catalyst) {
    programFormulas.add(identifySpecies(program.chemistry.conditions.catalyst).formula.toLowerCase());
  }

  // Water, pH indicators, or more of the running program's own species NEVER require
  // abandoning the running progressive program!
  if (
    PASSIVE_ADDITIVES.has(normAdded)
    || programFormulas.has(normAdded.toLowerCase())
  ) {
    return true;
  }

  // Check if the added chemical alone reacts with anything currently in the vessel
  // via a DIFFERENT reaction (excluding the already-running program's reactant pair).
  const addedReactantChecks = contactVessel.contents.filter(item =>
    availableInBulk(item) && (
      sameMolecularFormula(item.formula, normAdded)
      || program.chemistry.species.some(s => sameMolecularFormula(item.formula, s.formula))
      || !programFormulas.has(identifySpecies(item.formula).formula.toLowerCase())
    )
  );
  const probe = executeMultiStepReactions(
    addedReactantChecks,
    [...new Set(addedReactantChecks.map(c => c.formula))],
    contactVessel.volume_ml,
    contactVessel.temperature_c,
    isHeated,
    language,
    { preserveQuantities: true, vesselContact: contactVessel },
  );

  // If the only reactions detected are the SAME reaction already running (or NO reactions at all),
  // keep the progressive program smoothly running!
  const introducesDifferentReaction = probe.reactionsOccurred.some(rx => {
    if (isSameReactionId(rx.reactionId, program.id)) return false;
    // Check if the added chemical actually participates in this different reaction
    const participates = rx.match.reactants.some(r => sameMolecularFormula(r, normAdded));
    return participates;
  });

  return !introducesDifferentReaction;
}

/**
 * Directly rebases an actively running progressive `program` reaction onto the new
 * `contactVessel` without passing through the instantaneous multi-step solver.
 */
export function rebaseRunningProgramDirectly(
  prevKin: ActiveKineticsState,
  prevVessel: VesselState,
  contactVessel: VesselState,
  language: Language,
): { vessel: VesselState; kinetics: ActiveKineticsState } | null {
  if (!prevKin.program || !prevKin.initialVesselBaseline || prevKin.progress >= 1 || contactVessel.isShattered) {
    return null;
  }
  const indicatorTint = solutionIndicatorColor(contactVessel.contents, contactVessel.ph);
  const tintedVessel: VesselState = indicatorTint
    ? { ...contactVessel, liquidColor: indicatorTint }
    : contactVessel;

  const planned = planStudioProgram(prevKin.program, tintedVessel, language);
  if (!planned.kinetics) {
    const kept = continueActiveReactionAfterSpectatorInflow(prevKin, prevVessel, tintedVessel, language);
    return kept.kinetics ? { vessel: kept.vessel, kinetics: kept.kinetics } : null;
  }
  const rebased = rebaseKineticsForInflow(prevKin, prevVessel, {
    vessel: tintedVessel,
    kinetics: {
      ...planned.kinetics,
      rateModel: prevKin.rateModel,
      reactionName: prevKin.reactionName,
      equation: prevKin.equation,
    },
    mixResult: {
      reaction_id: prevKin.reactionId,
      summary: prevKin.reactionName,
      equation: prevKin.equation,
      reactants: [],
      products: [],
      safety_notes: '',
      observable_changes: prevKin.reactionName,
      effects: [],
      confidence: 1,
      is_dangerous: false,
      new_vessel_state: {
        has_gas: tintedVessel.hasGas,
        is_boiling: tintedVessel.isBoiling,
        is_explosion: false,
        has_precipitate: tintedVessel.hasPrecipitate,
        liquid_level: tintedVessel.volume,
        liquid_color: tintedVessel.liquidColor,
        temperature_c: tintedVessel.temperature_c,
      },
    },
  });
  return { vessel: rebased.vessel, kinetics: rebased.kinetics };
}
