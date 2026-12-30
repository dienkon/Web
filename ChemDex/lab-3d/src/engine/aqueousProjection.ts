import type { VesselState } from '../types/chemistry';
import { cachedAqueousEquilibrium, aqueousModelFields } from '../science/aqueousEquilibrium';
import { solutionIndicatorColor } from '../science/indicatorAppearance';
import { bruciteKsp, magnesiumMixturePh } from '../science/magnesiumHydroxidePrecipitation';
import { copperSulfateAqueousState } from '../science/copperHydroxidePrecipitation';
import { ferricChlorideAqueousState } from '../science/ferricHydroxidePrecipitation';
import { aluminumAqueousState } from '../science/aluminumHydroxideEquilibrium';
import { identifySpecies } from '../science/speciesIdentity';
import { copperAmmoniaEquilibrium, copperAmmoniaInventory } from '../science/copperAmmoniaEquilibrium';
import { copperAmmoniaColor } from './copperAmmoniaLedger';
import { landoltInventory, landoltSpeciation } from '../science/landoltClock';
import { landoltColor } from './landoltClockLedger';
import { manualTint } from '../science/manualTint';

/** Derived state only; never consume or fabricate inventory to display pH. */
export function projectAqueousSolution(vessel: VesselState): Partial<VesselState> | null {
  if (vessel.id.startsWith('lesson_vessel_')) return null;
  // A partitioned suspension has a measured dissolved inventory. Project it
  // at the vessel temperature instead of imposing the 25 °C endpoint again.
  if (vessel.contents.some(c => c.formula === 'Mg(OH)2' && c.phase === 'aq' && c.moles > 0)) {
    const ph = magnesiumMixturePh(vessel.contents, vessel.volume_ml, vessel.temperature_c);
    if (ph !== null) {
      const phModel = vessel.temperature_c === 25 ? 'ideal_aqueous_25c' : 'ideal_aqueous_temperature';
      if (Math.abs(ph - vessel.ph) < 1e-9 && vessel.phModel === phModel
        && vessel.phReferenceTemperature_c === vessel.temperature_c) return null;
      return { ph, phModel, phReferenceTemperature_c: vessel.temperature_c };
    }
  }
  // In pure water a hydrated MgO suspension supplies dissolved Mg and OH
  // up to Ksp = [Mg][OH]^2. Never assume the entire solid dissolved.
  if (vessel.volume_ml > 0 && vessel.contents.some(c => c.formula === 'Mg(OH)2' && c.phase === 's' && c.moles > 0)
    && vessel.contents.every(c => !c.moles || ['H2O','MgO','Mg(OH)2','Litmus','Phenolphthalein'].includes(c.formula))) {
    const inventory = vessel.contents.reduce((n,c) => n + (c.formula === 'Mg(OH)2' ? c.moles : 0),0);
    const base = 2 * Math.min(inventory * 1000 / vessel.volume_ml, Math.cbrt(bruciteKsp(25)! / 4));
    const ph = 14 + Math.log10((base + Math.sqrt(base*base+4e-14))/2);
    const color = solutionIndicatorColor(vessel.contents,ph);
    if (Math.abs(ph-vessel.ph)<1e-9 && vessel.phModel==='ideal_aqueous_25c' && vessel.phReferenceTemperature_c===25 && (!color || color===vessel.liquidColor)) return null;
    return {ph,phModel:'ideal_aqueous_25c',phReferenceTemperature_c:25,...(color ? {liquidColor:color}:{})};
  }
  const tint = manualTint(vessel);

  const clock = landoltInventory(vessel.contents, vessel.volume_ml);
  if (clock && vessel.temperature_c >= 0 && vessel.temperature_c <= 90) return {
    ph: landoltSpeciation(clock).ph, liquidColor: landoltColor(clock,vessel.temperature_c),
    phModel: 'ideal_aqueous_25c', phReferenceTemperature_c: 25,
  };
  if (copperAmmoniaInventory(vessel.contents, vessel.volume_ml)) {
    const model = copperAmmoniaEquilibrium(vessel.contents, vessel.volume_ml, vessel.temperature_c, true);
    if (model) return { ph: model.state.ph, liquidColor: copperAmmoniaColor(vessel.contents, vessel.volume_ml),
      phModel: vessel.temperature_c === 25 ? 'ideal_aqueous_25c' : 'ideal_aqueous_temperature',
      phReferenceTemperature_c: vessel.temperature_c };
  }
  const equilibrium = cachedAqueousEquilibrium(vessel.contents, vessel.volume_ml, vessel.temperature_c);
  if (!equilibrium) {
    if (tint && tint !== vessel.liquidColor) return { liquidColor:tint, ...aqueousModelFields(null) };
    const copper = vessel.contents.some(c => c.moles > 0 && c.formula === 'CuSO4')
      ? copperSulfateAqueousState(vessel.contents, vessel.volume_ml, vessel.temperature_c) : null;
    const iron = vessel.contents.some(c => c.moles > 0 && c.formula === 'FeCl3')
      ? ferricChlorideAqueousState(vessel.contents, vessel.volume_ml, vessel.temperature_c) : null;
    const aluminum = vessel.contents.some(c => c.moles > 0 && ['AlCl3', 'Al2(SO4)3', 'Al(OH)3', 'Na[Al(OH)4]'].includes(identifySpecies(c.formula).formula))
      ? aluminumAqueousState(vessel.contents, vessel.volume_ml, vessel.temperature_c) : null;
    const ph = copper?.ph ?? iron?.ph ?? aluminum?.ph ?? magnesiumMixturePh(vessel.contents, vessel.volume_ml, vessel.temperature_c);
    if (ph !== null) {
      const phModel = vessel.temperature_c === 25 ? 'ideal_aqueous_25c' as const : 'ideal_aqueous_temperature' as const;
      if (Math.abs(vessel.ph - ph) < 1e-9 && vessel.phModel === phModel
        && vessel.phReferenceTemperature_c === vessel.temperature_c) return null;
      return { ph, phModel, phReferenceTemperature_c: vessel.temperature_c };
    }
    return vessel.phModel || vessel.phReferenceTemperature_c !== undefined ? aqueousModelFields(null) : null;
  }
  const model = aqueousModelFields(equilibrium);
  // SGK 11, fig. 1.3. Illustrate the relative phenolphthalein response
  // only in the acetate comparison. Keep the reported reference pH at 25 C.
  const acetateSample = equilibrium.acetate_M > 0 && vessel.contents.every(c =>
    !(c.moles > 0) || ['H2O','CH3COONa','CH3COOH','Phenolphthalein'].includes(identifySpecies(c.formula).formula));
  const response = acetateSample ? Math.max(-0.85,Math.min(.85,(vessel.temperature_c-25)*.024)) : 0;
  const color = tint ?? solutionIndicatorColor(vessel.contents, equilibrium.ph+response);
  if (Math.abs(vessel.ph - equilibrium.ph) < 1e-9 && vessel.phModel === model.phModel
    && vessel.phReferenceTemperature_c === model.phReferenceTemperature_c
    && (!color || color === vessel.liquidColor)) return null;
  return { ph: equilibrium.ph, ...model, ...(color ? { liquidColor: color } : {}) };
}
