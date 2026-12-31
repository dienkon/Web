import { schoolDisplacements } from './schoolDisplacements';
import type { SubstanceContent, VesselState } from '../types/chemistry';
import { isSuspensionRow } from './precipitateInventory';
import { identifySpecies, sameMolecularFormula } from './speciesIdentity';
import { resolveMetalDepositSpec } from './metalDepositMorphology';

const routes: Record<string, { id: string; substrate: string; product: string; color: string }> = {
  zn_agno3: { id: 'zn_agno3', substrate: 'Zn', product: 'Ag', color: '#cbd5e1' },
  cu_agno3: { id: 'cu_agno3', substrate: 'Cu', product: 'Ag', color: '#cbd5e1' },
  fe_agno3: { id: 'fe_agno3', substrate: 'Fe', product: 'Ag', color: '#cbd5e1' },
  al_agno3: { id: 'al_agno3', substrate: 'Al', product: 'Ag', color: '#cbd5e1' },
  mg_agno3: { id: 'mg_agno3', substrate: 'Mg', product: 'Ag', color: '#cbd5e1' },
  fe_cuso4: { id: 'fe_cuso4', substrate: 'Fe', product: 'Cu', color: '#b87346' },
  fe_cucl2: { id: 'fe_cucl2', substrate: 'Fe', product: 'Cu', color: '#b87346' },
  zn_cuso4: { id: 'zn_cuso4', substrate: 'Zn', product: 'Cu', color: '#b87346' },
  zn_cucl2: { id: 'zn_cucl2', substrate: 'Zn', product: 'Cu', color: '#b87346' },
  mg_cuso4: { id: 'mg_cuso4', substrate: 'Mg', product: 'Cu', color: '#b87346' },
  al_cuso4: { id: 'al_cuso4', substrate: 'Al', product: 'Cu', color: '#b87346' },
  al_cucl2: { id: 'al_cucl2', substrate: 'Al', product: 'Cu', color: '#b87346' },
  zn_feso4: { id: 'zn_feso4', substrate: 'Zn', product: 'Fe', color: '#64748b' },
  mg_feso4: { id: 'mg_feso4', substrate: 'Mg', product: 'Fe', color: '#64748b' },
  zn_pbno32: { id: 'zn_pbno32', substrate: 'Zn', product: 'Pb', color: '#676b70' },
  'zn+pb(no3)2': { id: 'zn+pb(no3)2', substrate: 'Zn', product: 'Pb', color: '#676b70' },
};
for (const {id, chemistry} of schoolDisplacements) {
  const [substrate, , , product] = chemistry.species;
  routes[id] = { id, substrate: substrate.formula, product: product.formula, color: product.colorHex! };
}
const aliases: Record<string, string> = { fe_cuso4_displacement: 'fe_cuso4', zn_cuso4_displacement: 'zn_cuso4',
  cu_agno3_displacement: 'cu_agno3', zn_agno3_displacement: 'zn_agno3', mg_cuso4_displacement: 'mg_cuso4',
  fe_agno3_displacement: 'fe_agno3', fe_cucl2_displacement: 'fe_cucl2', al_cuso4_displacement: 'al_cuso4',
  al_cucl2_displacement: 'al_cucl2', al_agno3_displacement: 'al_agno3', zn_cucl2_displacement: 'zn_cucl2',
  zn_feso4_displacement: 'zn_feso4', mg_feso4_displacement: 'mg_feso4', mg_agno3_displacement: 'mg_agno3',
  zn_pbno32_displacement: 'zn_pbno32' };
export const metalDepositionRoute = (id?: string) => id ? routes[aliases[id] ?? id] ?? null : null;
export function supportedMetalDepositProducts(substrate: string): string[] {
  return [...new Set(Object.values(routes).filter(route => sameMolecularFormula(route.substrate, substrate)).map(route => route.product))];
}

/** The reacted surface can itself be a coating. The original mechanical
 * carrier remains the support when that intermediate metal is consumed. */
export const metalDepositCarrierFormula = (row: Pick<SubstanceContent, 'depositCarrierFormula' | 'depositSubstrate'>) =>
  row.depositCarrierFormula ?? row.depositSubstrate;

export function metalDepositMetadata(reactionId: string, product: string): Pick<SubstanceContent, 'depositSubstrate' | 'depositionReactionId'> {
  const route = metalDepositionRoute(reactionId);
  return route && sameMolecularFormula(route.product, product)
    ? { depositSubstrate: route.substrate, depositionReactionId: route.id } : {};
}

const bulkSolid = (row: SubstanceContent) => (row.phase ?? row.state ?? identifySpecies(row.formula).phase) === 's'
  && (!row.location || row.location === 'bulk') && Number.isFinite(row.mass_g) && row.mass_g > 0;
const substrateMass = (contents: readonly SubstanceContent[], formula: string, legacy?: string) => contents
  .filter(row => bulkSolid(row) && sameMolecularFormula(row.formula, formula) && !row.depositSubstrate
    && !isSuspensionRow(row, contents, legacy)).reduce((sum, row) => sum + row.mass_g, 0);

/** Exact row allocation. Attachment is provenance, never inferred anew from a
 * later reaction. Existing saves retain the narrow known-route fallback. No
 * empirical adhesion or stirring-detachment coefficient is assumed. */
export function attachedMetalMassForRow(vessel: VesselState, row: SubstanceContent): number {
  if (!bulkSolid(row) || row.depositReleased) return 0;
  // The mirror shader owns this film at the wetted glass. Do not also
  // turn that same silver into suspended particles or a dark bottom bed.
  if (sameMolecularFormula(row.formula, 'Ag') && row.solidOrigin === 'precipitate'
    && /tollens|silver_mirror/i.test(vessel.lastReactionId ?? vessel.studioProgramId ?? '')) return row.mass_g;
  if (row.depositSubstrate) {
    const carrierFormula = metalDepositCarrierFormula(row)!;
    if (!(substrateMass(vessel.contents, carrierFormula, vessel.precipitateSubstance) > 1e-12)) return 0;
    if (row.depositCarrierId && !vessel.stockMotion?.grains.some(pose => pose.id === row.depositCarrierId
      && pose.mass_g > 1e-12 && sameMolecularFormula(pose.formula, carrierFormula))) return 0;
    return row.mass_g;
  }
  const route = metalDepositionRoute(vessel.lastReactionId ?? vessel.studioProgramId);
  if (!route || !sameMolecularFormula(row.formula, route.product)
    || !isSuspensionRow(row, vessel.contents, vessel.precipitateSubstance)
    || vessel.contents.some(other => other.depositSubstrate && sameMolecularFormula(other.formula, route.product))) return 0;
  return substrateMass(vessel.contents, route.substrate, vessel.precipitateSubstance) > 1e-12 ? row.mass_g : 0;
}

/** Exact carrier provenance where present; old static/legacy deposits share
 * only the unresolved remainder by surviving core mass. */
export function attachedMetalMassForCarrier(vessel: VesselState, carrierId: string, product?: string): number {
  const pose = vessel.stockMotion?.grains.find(p => p.id === carrierId && p.mass_g > 0);
  if (!pose) return 0;
  const totalCore = substrateMass(vessel.contents, pose.formula, vessel.precipitateSubstance);
  const legacy = metalDepositionRoute(vessel.lastReactionId ?? vessel.studioProgramId);
  return vessel.contents.reduce((sum, row) => {
    if (product && !sameMolecularFormula(row.formula, product)) return sum;
    const mass = attachedMetalMassForRow(vessel, row);
    if (!mass) return sum;
    if (row.depositCarrierId) return sum + (row.depositCarrierId === carrierId ? mass : 0);
    const substrate = metalDepositCarrierFormula(row) ?? legacy?.substrate;
    return sum + (substrate && sameMolecularFormula(substrate, pose.formula) && totalCore > 0 ? mass * pose.mass_g / totalCore : 0);
  }, 0);
}

/** Static stock can share only deposits without a resolved carrier ID. A new
 * unposed nail/filing cannot borrow a coating already owned by another grain. */
export function unresolvedMetalMassForSubstrate(vessel: VesselState, substrate: string, product?: string): number {
  const legacy = metalDepositionRoute(vessel.lastReactionId ?? vessel.studioProgramId);
  return vessel.contents.reduce((sum, row) => {
    if (row.depositCarrierId || product && !sameMolecularFormula(row.formula, product)) return sum;
    const host = metalDepositCarrierFormula(row) ?? legacy?.substrate;
    return sum + (host && sameMolecularFormula(host, substrate) ? attachedMetalMassForRow(vessel, row) : 0);
  }, 0);
}

/** Reference bulk metal densities in g/mL; the deposited porosity and its
 * hydrodynamic envelope are not resolved by this material-volume budget. */
export const DEPOSIT_DENSITY_G_ML: Readonly<Record<string, number>> = { Cu: 8.96, Ag: 10.5, Pb: 11.34, Fe: 7.87 };
/** Same equivalent-volume envelope used for a plated nail in StockWorld. */
export function platedNailScale(core_g: number, copper_g: number) {
  if (!(core_g > 0 && copper_g > 0)) return 1;
  return Math.cbrt(1 + copper_g / DEPOSIT_DENSITY_G_ML.Cu / (core_g / DEPOSIT_DENSITY_G_ML.Fe));
}
export function attachedMetalForCarrier(vessel: VesselState, carrierId: string): { mass_g: number; volume_ml: number } {
  let mass_g = 0, volume_ml = 0;
  for (const [product, density] of Object.entries(DEPOSIT_DENSITY_G_ML)) {
    const mass = attachedMetalMassForCarrier(vessel, carrierId, product);
    mass_g += mass; volume_ml += mass / density;
  }
  return { mass_g, volume_ml };
}

export function attachedMetalDominantReaction(
  vessel: VesselState,
  carrierId: string,
  product: string,
): { reactionId?: string; chemicalSubstrate?: string } {
  const pose = vessel.stockMotion?.grains.find(p => p.id === carrierId && p.mass_g > 0);
  const legacy = metalDepositionRoute(vessel.lastReactionId ?? vessel.studioProgramId);
  let bestMass = -1;
  let bestReactionId: string | undefined;
  let bestSubstrate: string | undefined;
  for (const row of vessel.contents) {
    if (!sameMolecularFormula(row.formula, product)) continue;
    const mass = attachedMetalMassForRow(vessel, row);
    if (!(mass > 0)) continue;
    if (row.depositCarrierId && row.depositCarrierId !== carrierId) continue;
    if (!row.depositCarrierId && pose) {
      const host = metalDepositCarrierFormula(row) ?? legacy?.substrate;
      if (!host || !sameMolecularFormula(host, pose.formula)) continue;
    }
    if (mass > bestMass) {
      bestMass = mass;
      bestReactionId = row.depositionReactionId ?? legacy?.id;
      bestSubstrate = row.depositSubstrate ?? legacy?.substrate ?? pose?.formula;
    }
  }
  return { reactionId: bestReactionId, chemicalSubstrate: bestSubstrate };
}

export interface MetalSurfaceAppearance {
  /** Root mechanical support used by the renderer; chemical substrate is on each row. */
  substrate: string;
  product: string;
  color: string;
  substrateMass_g: number;
  attachedMass_g: number;
  colorFraction: number;
  /** Dominant deposition reaction ID driving the real crystallographic morphology. */
  reactionId?: string;
  /** Chemical substrate directly consumed to form this coating (differs from root carrier in layered deposition). */
  chemicalSubstrate?: string;
}
export function metalSurfaceAppearances(vessel: VesselState): MetalSurfaceAppearance[] {
  const groups = new Map<string, MetalSurfaceAppearance & { _bestRowMass: number }>();
  const legacy = metalDepositionRoute(vessel.lastReactionId ?? vessel.studioProgramId);
  for (const row of vessel.contents) {
    const attached = attachedMetalMassForRow(vessel, row);
    if (!(attached > 0)) continue;
    const substrate = metalDepositCarrierFormula(row) ?? legacy!.substrate;
    const product = identifySpecies(row.formula).formula;
    const reactionId = row.depositionReactionId ?? legacy?.id;
    const chemicalSubstrate = row.depositSubstrate ?? legacy?.substrate ?? substrate;
    const key = `${substrate}|${product}`;
    const old = groups.get(key);
    if (old) {
      old.attachedMass_g += attached;
      if (attached > old._bestRowMass) {
        old._bestRowMass = attached;
        old.reactionId = reactionId;
        old.chemicalSubstrate = chemicalSubstrate;
        old.color = resolveMetalDepositSpec(product, reactionId, chemicalSubstrate).aggregateColorMature;
      }
    } else {
      const spec = resolveMetalDepositSpec(product, reactionId, chemicalSubstrate);
      groups.set(key, {
        substrate,
        product,
        color: spec.aggregateColorMature,
        substrateMass_g: substrateMass(vessel.contents, substrate, vessel.precipitateSubstance),
        attachedMass_g: attached,
        colorFraction: 0,
        reactionId,
        chemicalSubstrate,
        _bestRowMass: attached,
      });
    }
  }
  return [...groups.values()].map(({ _bestRowMass: _ignored, ...group }) => ({
    ...group,
    colorFraction: group.attachedMass_g / (group.attachedMass_g + group.substrateMass_g),
  }));
}

/** Compatibility for single-coating clients; mass-sensitive callers use the
 * row allocator or complete list, supporting several hosts/products. */
export const metalSurfaceAppearance = (vessel: VesselState) => metalSurfaceAppearances(vessel)[0] ?? null;

/** Keep release history so a newly added substrate cannot reclaim metal
 * already liberated by complete consumption of the original support. */
export function releaseUnsupportedMetalDeposits(contents: readonly SubstanceContent[],
  stockMotion?: VesselState['stockMotion']): SubstanceContent[] {
  return contents.map(row => row.depositSubstrate && !row.depositReleased
    && (!(substrateMass(contents, metalDepositCarrierFormula(row)!) > 1e-12)
      // Omitted motion is an unresolved/static inventory, not evidence of a
      // lost host. An accepted snapshot (including zero-mass tombstones) is
      // authoritative for explicit carrier IDs, even if siblings survive.
      || row.depositCarrierId && stockMotion !== undefined && !stockMotion.grains.some(pose =>
        pose.id === row.depositCarrierId && pose.mass_g > 1e-12 && sameMolecularFormula(pose.formula, metalDepositCarrierFormula(row)!)))
    ? { ...row, depositReleased: true } : row);
}

/** Coating follows its own withdrawn carrier. Unresolved old deposits share
 * by core mass, explicitly without an independent adhesion history. */
export function splitAttachedMetal(vessel: VesselState, substrateFormula: string, transferredSubstrate_g: number, carrierId?: string) {
  const total = substrateMass(vessel.contents, substrateFormula, vessel.precipitateSubstance);
  const core = carrierId ? vessel.stockMotion?.grains.find(p => p.id === carrierId)?.mass_g ?? 0 : total;
  const fraction = core > 0 ? Math.max(0, Math.min(1, transferredSubstrate_g / core)) : 0;
  const sharedFraction = total > 0 ? Math.max(0, Math.min(1, transferredSubstrate_g / total)) : 0;
  const transferredContents: SubstanceContent[] = [];
  const legacy = metalDepositionRoute(vessel.lastReactionId ?? vessel.studioProgramId);
  const remainingContents = vessel.contents.flatMap(row => {
    const attached = attachedMetalMassForRow(vessel, row), substrate = metalDepositCarrierFormula(row) ?? legacy?.substrate;
    if (!(attached > 0) || !substrate || !sameMolecularFormula(substrate, substrateFormula)) return [row];
    const share = attached / row.mass_g * (row.depositCarrierId ? row.depositCarrierId === carrierId ? fraction : 0 : sharedFraction);
    if (!(share > 0)) return [row];
    const metadata = row.depositSubstrate ? {} : metalDepositMetadata(legacy!.id, row.formula);
    transferredContents.push({ ...row, ...metadata, mass_g: row.mass_g * share, moles: row.moles * share });
    return share < 1 ? [{ ...row, ...metadata, mass_g: row.mass_g * (1 - share), moles: row.moles * (1 - share) }] : [];
  });
  return { remainingContents, transferredContents };
}
