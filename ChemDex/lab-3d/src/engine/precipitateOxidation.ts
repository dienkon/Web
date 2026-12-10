import type { SubstanceContent, VesselState } from '../types/chemistry';
import { sameMolecularFormula } from '../science/speciesIdentity';

const M_FE_OH_2 = 89.86;
const M_FE_OH_3 = 106.8675; // 89.86 + 0.25*32.00 + 0.5*18.015 = 106.8675 g/mol (exact mass conservation!)
const M_MN_OH_2 = 88.953;
const M_MNO2 = 86.9368;
const M_O2 = 32.0;
const M_H2O = 18.015;

export interface PrecipitateOxidationStepResult {
  contents: SubstanceContent[];
  oxidizedFe_mol: number;
  oxidizedMn_mol: number;
  changed: boolean;
}

/**
 * Stoichiometric, strictly mass-conserving oxidation of oxygen-sensitive divalent
 * hydroxide precipitates (Fe(OH)2, Mn(OH)2) ONLY when real O2 (aq or g) is present
 * in the vessel ledger. Never fabricates or deletes mass via a timer shortcut.
 *
 * Reactions:
 *   4 Fe(OH)2(s) + O2 + 2 H2O(l) -> 4 Fe(OH)3(s)
 *   2 Mn(OH)2(s) + O2 -> 2 MnO2(s) + 2 H2O(l)
 */
export function stepPrecipitateOxidation(
  vessel: Pick<VesselState, 'contents' | 'temperature_c' | 'isSealed'>,
  dt_s: number,
  agitation = 0,
): PrecipitateOxidationStepResult {
  if (!Number.isFinite(dt_s) || dt_s <= 0 || !vessel.contents.length) {
    return { contents: vessel.contents, oxidizedFe_mol: 0, oxidizedMn_mol: 0, changed: false };
  }

  const next = vessel.contents.map(c => ({ ...c }));
  const findIdx = (formula: string, phases: Array<SubstanceContent['phase']>) =>
    next.findIndex(c => c.moles > 1e-15 && (!c.location || c.location === 'bulk') && phases.includes(c.phase) && sameMolecularFormula(c.formula, formula));

  const o2Idx = findIdx('O2', ['aq', 'g']);
  if (o2Idx < 0) {
    return { contents: vessel.contents, oxidizedFe_mol: 0, oxidizedMn_mol: 0, changed: false };
  }

  const tempFactor = Math.exp(0.035 * ((vessel.temperature_c ?? 25) - 25));
  const mixFactor = 1 + 2.4 * Math.max(0, Math.min(1, agitation));
  const rate_s = 0.085 * tempFactor * mixFactor; // pedagogical ~12-18s half-conversion under O2 exposure
  const frac = -Math.expm1(-rate_s * dt_s);

  let oxidizedFe_mol = 0;
  let oxidizedMn_mol = 0;

  // 1. 4 Fe(OH)2(s) + O2 + 2 H2O(l) -> 4 Fe(OH)3(s)
  const fe2Idx = findIdx('Fe(OH)2', ['s']);
  const h2oIdx = findIdx('H2O', ['l']);
  if (fe2Idx >= 0 && h2oIdx >= 0 && next[o2Idx].moles > 1e-15) {
    const fe2 = next[fe2Idx];
    const o2 = next[o2Idx];
    const h2o = next[h2oIdx];
    const maxByFe = fe2.moles * frac;
    const maxByO2 = o2.moles * 4 * 0.999999;
    const maxByH2O = h2o.moles * 2 * 0.999999;
    const dFe = Math.max(0, Math.min(maxByFe, maxByO2, maxByH2O));
    if (dFe > 1e-14) {
      const dO2 = dFe * 0.25;
      const dH2O = dFe * 0.5;
      const mFeRemoved = fe2.moles > 0 ? fe2.mass_g * (dFe / fe2.moles) : dFe * M_FE_OH_2;
      const mO2Removed = o2.moles > 0 ? o2.mass_g * (dO2 / o2.moles) : dO2 * M_O2;
      const mH2ORemoved = h2o.moles > 0 ? h2o.mass_g * (dH2O / h2o.moles) : dH2O * M_H2O;
      const exactProductMass_g = mFeRemoved + mO2Removed + mH2ORemoved;

      fe2.moles = Math.max(0, fe2.moles - dFe);
      fe2.mass_g = Math.max(0, fe2.mass_g - mFeRemoved);
      o2.moles = Math.max(0, o2.moles - dO2);
      o2.mass_g = Math.max(0, o2.mass_g - mO2Removed);
      h2o.moles = Math.max(0, h2o.moles - dH2O);
      h2o.mass_g = Math.max(0, h2o.mass_g - mH2ORemoved);

      const fe3Idx = findIdx('Fe(OH)3', ['s']);
      if (fe3Idx >= 0) {
        next[fe3Idx].moles += dFe;
        next[fe3Idx].mass_g += exactProductMass_g;
      } else {
        next.push({
          formula: 'Fe(OH)3',
          solidOrigin: 'precipitate',
          moles: dFe,
          mass_g: exactProductMass_g || dFe * M_FE_OH_3,
          phase: 's',
        });
      }
      oxidizedFe_mol = dFe;
    }
  }

  // 2. 2 Mn(OH)2(s) + O2 -> 2 MnO2(s) + 2 H2O(l)
  const mn2Idx = findIdx('Mn(OH)2', ['s']);
  if (mn2Idx >= 0 && next[o2Idx].moles > 1e-15) {
    const mn2 = next[mn2Idx];
    const o2 = next[o2Idx];
    const dMn = Math.max(0, Math.min(mn2.moles * frac * 0.7, o2.moles * 2 * 0.999999));
    if (dMn > 1e-14) {
      const dO2 = dMn * 0.5;
      const mMnRemoved = mn2.moles > 0 ? mn2.mass_g * (dMn / mn2.moles) : dMn * M_MN_OH_2;
      const mO2Removed = o2.moles > 0 ? o2.mass_g * (dO2 / o2.moles) : dO2 * M_O2;
      const totalReactantMass = mMnRemoved + mO2Removed;
      const idealMno2 = dMn * M_MNO2;
      const idealH2O = dMn * M_H2O;
      const idealSum = idealMno2 + idealH2O;
      const mMno2Added = totalReactantMass * (idealMno2 / idealSum);
      const mH2OAdded = totalReactantMass - mMno2Added;

      mn2.moles = Math.max(0, mn2.moles - dMn);
      mn2.mass_g = Math.max(0, mn2.mass_g - mMnRemoved);
      o2.moles = Math.max(0, o2.moles - dO2);
      o2.mass_g = Math.max(0, o2.mass_g - mO2Removed);

      const mno2Idx = findIdx('MnO2', ['s']);
      if (mno2Idx >= 0) {
        next[mno2Idx].moles += dMn;
        next[mno2Idx].mass_g += mMno2Added;
      } else {
        next.push({
          formula: 'MnO2',
          solidOrigin: 'precipitate',
          moles: dMn,
          mass_g: mMno2Added,
          phase: 's',
        });
      }

      const waterIdx = findIdx('H2O', ['l']);
      if (waterIdx >= 0) {
        next[waterIdx].moles += dMn;
        next[waterIdx].mass_g += mH2OAdded;
      } else {
        next.push({
          formula: 'H2O',
          moles: dMn,
          mass_g: mH2OAdded,
          phase: 'l',
        });
      }
      oxidizedMn_mol = dMn;
    }
  }

  const changed = oxidizedFe_mol > 0 || oxidizedMn_mol > 0;
  if (!changed) {
    return { contents: vessel.contents, oxidizedFe_mol: 0, oxidizedMn_mol: 0, changed: false };
  }

  return {
    contents: next.filter(c => c.moles > 1e-15 && c.mass_g > 1e-15),
    oxidizedFe_mol,
    oxidizedMn_mol,
    changed: true,
  };
}
