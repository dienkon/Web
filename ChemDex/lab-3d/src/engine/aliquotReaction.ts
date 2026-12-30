import { benchCandidates } from './benchPrograms';
import { afterInflow, recordResidues } from './residualContact';
import type { VesselState } from '../types/chemistry';
import type { ActiveKineticsState, Language } from '../store/useAppStore';
import { executeMultiStepReactions } from './chemistryEngine';
import { getReactionVfxRecipe } from '../vfx/recipes/reactionVfx';
import { planSodiumWater } from './sodiumWaterPlan';
import { planMetalAcid } from './metalAcidPlan';
import { planVerifiedContact, planConditionedContact } from './verifiedContactPlan';
import { withLegacyPrecipitateOrigins, clearedPrecipitateTurbidity } from '../science/precipitateInventory';
import { planAluminumMaterialReaction } from './aluminumMaterialProgress';
import { solutionIndicatorColor } from '../science/indicatorAppearance';
import { isLandoltCandidate } from '../science/landoltClock';

/** One chemistry path for already-metered liquid samples. Reagent molarity is
 * taken from the sample ledger, never reconstructed from a stock bottle. */
export function reactAliquotMixture(vessel: VesselState, language: Language, isHeated: boolean, before?: VesselState) {
  if (before?.residualContacts) vessel = { ...vessel, residualContacts: afterInflow(before, vessel.contents) };
  const sodium = planSodiumWater(vessel, language);
  if (sodium) return sodium;
  const metalAcid = planMetalAcid(vessel, language);
  if (metalAcid) return metalAcid;
  const conditioned = planConditionedContact(vessel, language, isHeated);
  if (conditioned) return conditioned;
  if (benchCandidates(vessel).length || isLandoltCandidate(vessel.contents)) return { vessel, mixResult: null, kinetics: null as ActiveKineticsState | null };
  const chemistry = executeMultiStepReactions(withLegacyPrecipitateOrigins(vessel), vessel.substances,
    vessel.volume_ml, vessel.temperature_c, isHeated, language, { preserveQuantities: true, vesselContact: vessel });
  const reaction = chemistry.reactionsOccurred[0];
  if (!reaction) {
    const verified = planVerifiedContact(vessel, language, isHeated);
    if (verified) return verified;
  }
  if (!reaction || !chemistry.combinedMixResult) return {
    vessel: { ...vessel, phModel: chemistry.phModel, phReferenceTemperature_c: chemistry.phReferenceTemperature_c,
      ...(chemistry.phModel ? { ph: chemistry.finalPh, phModel: chemistry.phModel,
      liquidColor: solutionIndicatorColor(vessel.contents, chemistry.finalPh) ?? vessel.liquidColor } : {}) },
    mixResult: null, kinetics: null as ActiveKineticsState | null,
  };
  const aluminum = planAluminumMaterialReaction(vessel, chemistry, language);
  if (aluminum) return aluminum;
  const recipe = getReactionVfxRecipe(reaction.reactionId);
  const kinetics: ActiveKineticsState = {
    vesselId: vessel.id, reactionId: reaction.reactionId, startTime: Date.now(),
    duration: recipe?.duration ?? 5, progress: 0, reactionName: reaction.summary, equation: reaction.equation,
    initialLiquidColor: vessel.liquidColor ?? '#f8fafc', targetLiquidColor: chemistry.finalLiquidColor,
    hasGas: chemistry.hasGas, gasColor: chemistry.gasColor, hasPrecipitate: chemistry.hasPrecipitate,
    precipitateColor: chemistry.precipitateColor, precipitateSubstance: chemistry.precipitateSubstance,
    dissolvingReactants: [], targetTemp: chemistry.finalTemperature_c,
  };
  return { vessel: { ...vessel, residualContacts: recordResidues(vessel, chemistry.updatedContents,
    chemistry.reactionsOccurred.map(step => step.match.reactants)), contents: chemistry.updatedContents, stockMotion: chemistry.stockMotion ?? vessel.stockMotion,
    volume_ml: chemistry.finalVolume_ml, volume: vessel.capacity_ml > 0 ? chemistry.finalVolume_ml / vessel.capacity_ml : 0,
    substances: chemistry.updatedSubstances, ph: chemistry.finalPh, phModel: chemistry.phModel,
    phReferenceTemperature_c: chemistry.phReferenceTemperature_c,
    liquidColor: chemistry.finalLiquidColor, temperature_c: chemistry.finalTemperature_c,
    turbidity: clearedPrecipitateTurbidity(vessel, chemistry.updatedContents) ?? vessel.turbidity,
    hasGas: chemistry.hasGas, gasColor: chemistry.gasColor, hasPrecipitate: chemistry.hasPrecipitate,
    precipitateColor: chemistry.precipitateColor, precipitateSubstance: chemistry.precipitateSubstance,
    precipitateAmount_g: chemistry.precipitateAmount_g, lastReactionId: reaction.reactionId,
    isBoiling: chemistry.isBoiling, isExplosion: chemistry.isExplosion },
    mixResult: chemistry.combinedMixResult, kinetics };
}
