import type { VesselState } from '../types/chemistry';
import { precipitateCohorts } from './precipitateInventory';
import { attachedMetalMassForRow } from './metalSurfaceAppearance';

/** Attached metal is inventory on a substrate, not a second mobile cloud.
 * Remove its exact row share before grouping independent formation histories. */
export function freePrecipitateCohorts(vessel: VesselState, legacyFormula = vessel.precipitateSubstance) {
  // These demonstrations keep the product as a connected solid. Its
  // inventory feeds AutoProductEffects, not a second population of grains.
  const connected = vessel.id !== 'auto_receiver' ? undefined :
    vessel.studioProgramId === 'chemical_garden_cuso4' ? 'CuSiO3' :
    vessel.studioProgramId === 'chemical_garden_cocl2' ? 'CoSiO3' :
    vessel.studioProgramId === 'carbon_snake_sucrose' ? 'C' : undefined;
  const contents = vessel.contents.map(row => {
    if (connected && row.phase === 's' && row.formula === connected) return { ...row, mass_g: 0 };
    const attached = attachedMetalMassForRow(vessel, row);
    return attached > 0 ? { ...row, mass_g: Math.max(0, row.mass_g - attached) } : row;
  });
  return precipitateCohorts(contents, legacyFormula, vessel.precipitateMorphology);
}
