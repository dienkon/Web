import type { EquipmentState } from '../types/equipment';
import { buildPhysicalSolidAndPrecipitateStates } from '../chemistry/reactions/instantRuleSolver';

// Thermal changes in realtime mode bypass the synchronous reaction solver.
// Refresh only the affected phase so other layers retain their settling state.
export function leadIodideLayers(vessel: Pick<EquipmentState, 'contents' | 'precipitateLayers' | 'precipitateSubstance'>): Partial<EquipmentState> {
  const other = (vessel.precipitateLayers ?? []).filter(layer => layer.formula !== 'PbI2');
  const lead = buildPhysicalSolidAndPrecipitateStates(
    vessel.contents.filter(item => item.formula === 'PbI2' && item.state === 's')
  ).precipitateLayers;
  const precipitateLayers = [...other, ...lead];
  const primary = precipitateLayers.find(layer => layer.formula === vessel.precipitateSubstance)
    ?? precipitateLayers[0];
  return {
    precipitateLayers,
    hasPrecipitate: Boolean(primary),
    precipitateSubstance: primary?.formula,
    precipitateMorphology: primary?.morphology,
    precipitateColorHex: primary?.colorHex,
    precipitateMass_g: primary?.mass_g,
  };
}
