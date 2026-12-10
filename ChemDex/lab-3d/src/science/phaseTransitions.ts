import type { SubstanceContent, VesselState } from '../types/chemistry';
import { sameMolecularFormula, identifySpecies } from './speciesIdentity';
import { organicContent, phaseVolumes } from './liquidLayers';
import { WATER_CP_J_G_K, ICE_CP_J_G_K, WATER_FUSION_J_G, ICE_DENSITY_G_ML, VESSEL_HEAT_CAPACITY_J_K } from '../engine/waterProperties';

const M_H2O = 18.015;

interface HydratePairSpec {
  hydrateFormula: string;
  hydrateName: string;
  hydrateColor: string;
  anhydrousFormula: string;
  anhydrousName: string;
  anhydrousColor: string;
  anhydrousMolarMass: number;
  waterCount: number;
  dehydrationTemp_c: number;
  rehydrationMaxTemp_c: number;
}

export const HYDRATE_PAIRS: readonly HydratePairSpec[] = [
  {
    hydrateFormula: 'CuSO4·5H2O',
    hydrateName: 'Copper(II) sulfate pentahydrate',
    hydrateColor: '#2589c5',
    anhydrousFormula: 'CuSO4',
    anhydrousName: 'Anhydrous copper(II) sulfate',
    anhydrousColor: '#f1f5f9',
    anhydrousMolarMass: 159.609,
    waterCount: 5,
    dehydrationTemp_c: 105,
    rehydrationMaxTemp_c: 85,
  },
  {
    hydrateFormula: 'CoCl2·6H2O',
    hydrateName: 'Cobalt(II) chloride hexahydrate',
    hydrateColor: '#be6686',
    anhydrousFormula: 'CoCl2',
    anhydrousName: 'Anhydrous cobalt(II) chloride',
    anhydrousColor: '#38bdf8',
    anhydrousMolarMass: 129.839,
    waterCount: 6,
    dehydrationTemp_c: 65,
    rehydrationMaxTemp_c: 50,
  },
  {
    hydrateFormula: 'FeSO4·7H2O',
    hydrateName: 'Iron(II) sulfate heptahydrate',
    hydrateColor: '#a1bd9c',
    anhydrousFormula: 'FeSO4',
    anhydrousName: 'Anhydrous iron(II) sulfate',
    anhydrousColor: '#f1f5f9',
    anhydrousMolarMass: 151.908,
    waterCount: 7,
    dehydrationTemp_c: 95,
    rehydrationMaxTemp_c: 70,
  },
];

function normalizeHydrateKey(formula: string): string {
  return formula.trim().replace(/\./g, '·').replace(/\s+/g, '');
}

function matchesHydrateFormula(candidate: string, canonical: string): boolean {
  return normalizeHydrateKey(candidate).toUpperCase() === normalizeHydrateKey(canonical).toUpperCase();
}

/**
 * Reversible, strictly mass-conserving solid hydrate <-> anhydrous salt + water transition:
 *   CuSO4·5H2O(s, blue) <=> CuSO4(s, white) + 5 H2O
 *   CoCl2·6H2O(s, pink) <=> CoCl2(s, blue)  + 6 H2O
 */
export function stepHydrateTransitions(
  vessel: Pick<VesselState, 'contents' | 'temperature_c' | 'isSealed' | 'volume_ml' | 'capacity_ml'>,
  dt_s: number,
): Partial<VesselState> | null {
  if (!Number.isFinite(dt_s) || dt_s <= 0 || !vessel.contents.length) return null;

  const next = vessel.contents.map(c => ({ ...c }));
  let changed = false;
  let addedLiquidWater_g = 0;
  let removedLiquidWater_g = 0;

  for (const spec of HYDRATE_PAIRS) {
    const hydIdx = next.findIndex(
      c => c.phase === 's' && c.moles > 1e-14 && (!c.location || c.location === 'bulk') && matchesHydrateFormula(c.formula, spec.hydrateFormula),
    );
    const anhIdx = next.findIndex(
      c => c.phase === 's' && c.moles > 1e-14 && (!c.location || c.location === 'bulk') && sameMolecularFormula(c.formula, spec.anhydrousFormula)
        && !matchesHydrateFormula(c.formula, spec.hydrateFormula),
    );
    const h2oLiqIdx = next.findIndex(
      c => c.phase === 'l' && c.moles > 1e-14 && (!c.location || c.location === 'bulk') && sameMolecularFormula(c.formula, 'H2O'),
    );

    // 1. Thermal dehydration above threshold (when dry or nearly dry so water isn't flooding the solid)
    if (hydIdx >= 0 && vessel.temperature_c >= spec.dehydrationTemp_c && (h2oLiqIdx < 0 || next[h2oLiqIdx].mass_g < 0.25)) {
      const hyd = next[hydIdx];
      const overheat = vessel.temperature_c - spec.dehydrationTemp_c;
      const rate_s = 0.06 + Math.min(0.45, overheat * 0.008);
      const dMol = hyd.moles * -Math.expm1(-rate_s * dt_s);
      if (dMol > 1e-14) {
        const removedMass = hyd.moles > 0 ? hyd.mass_g * (dMol / hyd.moles) : 0;
        hyd.moles = Math.max(0, hyd.moles - dMol);
        hyd.mass_g = Math.max(0, hyd.mass_g - removedMass);

        const idealAnh = dMol * spec.anhydrousMolarMass;
        const idealWater = dMol * spec.waterCount * M_H2O;
        const idealSum = idealAnh + idealWater;
        const anhMass = removedMass * (idealAnh / idealSum);
        const waterMass = removedMass - anhMass;

        if (anhIdx >= 0) {
          next[anhIdx].moles += dMol;
          next[anhIdx].mass_g += anhMass;
        } else {
          next.push({
            formula: spec.anhydrousFormula,
            phase: 's',
            moles: dMol,
            mass_g: anhMass,
          });
        }

        const waterPhase: 'l' | 'g' = vessel.temperature_c >= 102 ? 'g' : 'l';
        const targetWaterIdx = next.findIndex(c => c.phase === waterPhase && sameMolecularFormula(c.formula, 'H2O'));
        const waterMoles = dMol * spec.waterCount;
        if (targetWaterIdx >= 0) {
          next[targetWaterIdx].moles += waterMoles;
          next[targetWaterIdx].mass_g += waterMass;
        } else {
          next.push({
            formula: 'H2O',
            phase: waterPhase,
            moles: waterMoles,
            mass_g: waterMass,
          });
        }
        if (waterPhase === 'l') addedLiquidWater_g += waterMass;
        changed = true;
      }
    }

    // 2. Exothermic rehydration when liquid water contacts anhydrous CuSO4(s) or CoCl2(s) below rehydration ceiling
    if (anhIdx >= 0 && h2oLiqIdx >= 0 && vessel.temperature_c <= spec.rehydrationMaxTemp_c && next[h2oLiqIdx].moles > 1e-12) {
      const anh = next[anhIdx];
      const h2o = next[h2oLiqIdx];
      const frac = -Math.expm1(-0.35 * dt_s);
      const dMol = Math.min(anh.moles * frac, (h2o.moles / spec.waterCount) * 0.999999);
      if (dMol > 1e-14) {
        const dWaterMol = dMol * spec.waterCount;
        const mAnh = anh.moles > 0 ? anh.mass_g * (dMol / anh.moles) : dMol * spec.anhydrousMolarMass;
        const mWater = h2o.moles > 0 ? h2o.mass_g * (dWaterMol / h2o.moles) : dWaterMol * M_H2O;
        const hydMass = mAnh + mWater;

        anh.moles = Math.max(0, anh.moles - dMol);
        anh.mass_g = Math.max(0, anh.mass_g - mAnh);
        h2o.moles = Math.max(0, h2o.moles - dWaterMol);
        h2o.mass_g = Math.max(0, h2o.mass_g - mWater);
        removedLiquidWater_g += mWater;

        const targetHydIdx = next.findIndex(c => c.phase === 's' && matchesHydrateFormula(c.formula, spec.hydrateFormula));
        if (targetHydIdx >= 0) {
          next[targetHydIdx].moles += dMol;
          next[targetHydIdx].mass_g += hydMass;
        } else {
          next.push({
            formula: spec.hydrateFormula,
            phase: 's',
            moles: dMol,
            mass_g: hydMass,
          });
        }
        changed = true;
      }
    }
  }

  if (!changed) return null;
  const filtered = next.filter(c => c.moles > 1e-15 && c.mass_g > 1e-15);
  const newVol = Math.max(0, (vessel.volume_ml ?? 0) + addedLiquidWater_g - removedLiquidWater_g);
  const cap = Math.max(1, vessel.capacity_ml || 100);
  return {
    contents: filtered,
    substances: [...new Set(filtered.map(c => c.formula))],
    volume_ml: newVol,
    volume: newVol / cap,
  };
}

/**
 * Reversible solid <-> vapor sublimation / deposition in vessel headspace for I2 and NH4Cl.
 * Strictly conserves total mass in `contents`.
 */
export function stepSolidSublimation(
  vessel: Pick<VesselState, 'contents' | 'temperature_c' | 'volume_ml'>,
  dt_s: number,
): Partial<VesselState> | null {
  if (!Number.isFinite(dt_s) || dt_s <= 0 || !vessel.contents.length) return null;
  // Sublimation applies to dry or nearly dry heated solids
  if ((vessel.volume_ml ?? 0) > 1.0) return null;

  const SUBLIMATION_SPECS = [
    { formula: 'I2', name: 'Iodine', subTemp_c: 45, depTemp_c: 35, maxVapor_mol: 0.0025, color: '#7e22ce' },
    { formula: 'NH4Cl', name: 'Ammonium chloride', subTemp_c: 165, depTemp_c: 130, maxVapor_mol: 0.004, color: '#f8fafc' },
  ];

  const next = vessel.contents.map(c => ({ ...c }));
  let changed = false;

  for (const spec of SUBLIMATION_SPECS) {
    const sIdx = next.findIndex(c => c.phase === 's' && c.moles > 1e-14 && sameMolecularFormula(c.formula, spec.formula));
    const gIdx = next.findIndex(c => c.phase === 'g' && c.moles > 1e-14 && sameMolecularFormula(c.formula, spec.formula));

    if (sIdx >= 0 && vessel.temperature_c >= spec.subTemp_c) {
      const solid = next[sIdx];
      const currentGasMol = gIdx >= 0 ? next[gIdx].moles : 0;
      const roomForVapor = Math.max(0, spec.maxVapor_mol - currentGasMol);
      if (roomForVapor > 1e-12) {
        const rate_s = Math.min(0.35, 0.03 + (vessel.temperature_c - spec.subTemp_c) * 0.004);
        const dMol = Math.min(solid.moles * -Math.expm1(-rate_s * dt_s), roomForVapor);
        if (dMol > 1e-14) {
          const dMass = solid.moles > 0 ? solid.mass_g * (dMol / solid.moles) : 0;
          solid.moles = Math.max(0, solid.moles - dMol);
          solid.mass_g = Math.max(0, solid.mass_g - dMass);
          if (gIdx >= 0) {
            next[gIdx].moles += dMol;
            next[gIdx].mass_g += dMass;
          } else {
            next.push({
              formula: spec.formula,
              phase: 'g',
              moles: dMol,
              mass_g: dMass,
            });
          }
          changed = true;
        }
      }
    } else if (gIdx >= 0 && vessel.temperature_c <= spec.depTemp_c) {
      // Cooling resublimates vapor back into crystalline solid!
      const gas = next[gIdx];
      const dMol = gas.moles * -Math.expm1(-0.28 * dt_s);
      if (dMol > 1e-14) {
        const dMass = gas.moles > 0 ? gas.mass_g * (dMol / gas.moles) : 0;
        gas.moles = Math.max(0, gas.moles - dMol);
        gas.mass_g = Math.max(0, gas.mass_g - dMass);
        if (sIdx >= 0) {
          next[sIdx].moles += dMol;
          next[sIdx].mass_g += dMass;
        } else {
          next.push({
            formula: spec.formula,
            phase: 's',
            moles: dMol,
            mass_g: dMass,
          });
        }
        changed = true;
      }
    }
  }

  if (!changed) return null;
  const filtered = next.filter(c => c.moles > 1e-15 && c.mass_g > 1e-15);
  return {
    contents: filtered,
    substances: [...new Set(filtered.map(c => c.formula))],
    hasGas: filtered.some(c => c.phase === 'g' && c.moles > 1e-9),
  };
}

/**
 * Liquid–liquid Nernst partition extraction (K_D = [X]_org / [X]_aq) for non-polar solutes
 * (I2: K_D = 85, Br2: K_D = 28) across coexisting aqueous and immiscible organic layers.
 * Strictly conserves moles and mass while updating distinct organic & aqueous layer colors!
 */
export function stepSolventExtraction(
  vessel: Pick<VesselState, 'contents' | 'volume_ml' | 'immiscibleOrganicVolume_ml' | 'immiscibleOrganicColor' | 'liquidColor'>,
  dt_s: number,
  agitation = 0,
): Partial<VesselState> | null {
  if (!Number.isFinite(dt_s) || dt_s <= 0) return null;
  const vols = phaseVolumes(vessel);
  if (vols.organic <= 0.05 || vols.aqueous <= 0.05) return null;

  const EXTRACTABLE: Array<{ formula: string; kd: number; molarMass: number; orgHex: string; aqHex: string; refOrgM: number; refAqM: number }> = [
    { formula: 'I2', kd: 85, molarMass: 253.809, orgHex: '#9333ea', aqHex: '#b45309', refOrgM: 0.004, refAqM: 0.005 },
    { formula: 'Br2', kd: 28, molarMass: 159.808, orgHex: '#c2410c', aqHex: '#d97706', refOrgM: 0.012, refAqM: 0.02 },
  ];

  const next = vessel.contents.map(c => ({ ...c }));
  let massTransferred = false;
  const vOrg_L = vols.organic / 1000;
  const vAq_L = vols.aqueous / 1000;
  // Shaking / stirring accelerates interfacial mass transfer dramatically
  const kTransfer_s = 0.22 + 3.2 * Math.max(0, Math.min(1, agitation));
  const relax = -Math.expm1(-kTransfer_s * dt_s);

  let dominantOrgColor: string | null = null;
  let dominantAqColor: string | null = null;

  for (const spec of EXTRACTABLE) {
    const aqIndices: number[] = [];
    const orgIndices: number[] = [];
    let nAq = 0;
    let mAq = 0;
    let nOrg = 0;
    let mOrg = 0;

    for (let i = 0; i < next.length; i++) {
      const c = next[i];
      if (!sameMolecularFormula(c.formula, spec.formula) || c.moles <= 1e-15) continue;
      if (c.phase === 's' || c.phase === 'g') continue;
      if (organicContent(c)) {
        orgIndices.push(i);
        nOrg += c.moles;
        mOrg += c.mass_g;
      } else {
        aqIndices.push(i);
        nAq += c.moles;
        mAq += c.mass_g;
      }
    }

    const nTotal = nAq + nOrg;
    const mTotal = mAq + mOrg;
    if (nTotal <= 1e-12) continue;

    // Equilibrium fraction in organic phase: f_org = (K_D * V_org) / (V_aq + K_D * V_org)
    const fOrgEq = (spec.kd * vOrg_L) / (vAq_L + spec.kd * vOrg_L);
    const targetOrgMol = nTotal * fOrgEq;
    const newOrgMol = nOrg + (targetOrgMol - nOrg) * relax;
    const newAqMol = Math.max(0, nTotal - newOrgMol);

    if (Math.abs(newOrgMol - nOrg) > 1e-13) {
      const newOrgMass = mTotal * (newOrgMol / nTotal);
      const newAqMass = Math.max(0, mTotal - newOrgMass);

      // Consolidate into one clean aqueous row and one clean organic row for this solute
      for (const idx of [...aqIndices, ...orgIndices]) {
        next[idx].moles = 0;
        next[idx].mass_g = 0;
      }
      if (newAqMol > 1e-14) {
        next.push({
          formula: spec.formula,
          phase: 'aq',
          liquidLayer: 'aqueous',
          moles: newAqMol,
          mass_g: newAqMass,
        });
      }
      if (newOrgMol > 1e-14) {
        next.push({
          formula: spec.formula,
          phase: 'l',
          liquidLayer: 'organic',
          moles: newOrgMol,
          mass_g: newOrgMass,
        });
      }
      massTransferred = true;
    }

    const cOrg = newOrgMol / vOrg_L;
    const cAq = newAqMol / vAq_L;
    if (cOrg > 1e-6) {
      dominantOrgColor = blendClearToTint(spec.orgHex, Math.min(1, cOrg / spec.refOrgM));
    }
    dominantAqColor = blendClearToTint(spec.aqHex, Math.min(1, cAq / spec.refAqM));
  }

  const nextOrgColor = dominantOrgColor ?? vessel.immiscibleOrganicColor ?? '#f8fafc';
  const nextAqColor = dominantAqColor ?? vessel.liquidColor;
  const colorChanged =
    (dominantOrgColor !== null && nextOrgColor !== vessel.immiscibleOrganicColor) ||
    (dominantAqColor !== null && nextAqColor !== vessel.liquidColor);

  if (!massTransferred && !colorChanged) return null;

  const filtered = massTransferred ? next.filter(c => c.moles > 1e-15 && c.mass_g > 1e-15) : vessel.contents;
  return {
    ...(massTransferred ? { contents: filtered } : {}),
    ...(dominantOrgColor !== null ? { immiscibleOrganicColor: nextOrgColor } : {}),
    ...(dominantAqColor !== null ? { liquidColor: nextAqColor } : {}),
  };
}

function blendClearToTint(hex: string, strength: number): string {
  const s = Math.max(0, Math.min(1, strength));
  if (s <= 0.01 || !/^#[0-9a-f]{6}$/i.test(hex)) return '#f8fafc';
  const clear = [248, 250, 252];
  const target = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  return (
    '#' +
    clear
      .map((c, i) => Math.round(c + (target[i] - c) * s).toString(16).padStart(2, '0'))
      .join('')
  );
}

const DELIQUESCENT_FORMULAS = new Set(['NaOH', 'KOH', 'CaCl2', 'FeCl3', 'ZnCl2', 'MgCl2', 'LiCl']);

/**
 * Returns surface moisture gloss factor [0..1] for hygroscopic / deliquescent solids
 * exposed to humid ambient air (`!isSealed && relativeHumidity >= 0.35`).
 */
export function deliquescenceGlossFactor(
  formula: string,
  vessel: Pick<VesselState, 'isSealed' | 'volume_ml' | 'environment'>,
): number {
  if (vessel.isSealed || (vessel.volume_ml ?? 0) > 0.05) return 0;
  const canonical = identifySpecies(formula).formula;
  if (!DELIQUESCENT_FORMULAS.has(canonical)) return 0;
  const rh = vessel.environment?.relativeHumidity ?? 0.55;
  if (rh < 0.30) return 0;
  return Math.min(1, (rh - 0.30) / 0.45);
}

const VAN_T_HOFF_FACTORS: Record<string, { i: number; eutectic_c: number }> = {
  NaCl: { i: 1.85, eutectic_c: -21.2 },
  KCl: { i: 1.85, eutectic_c: -10.7 },
  CaCl2: { i: 2.65, eutectic_c: -51.0 },
  MgCl2: { i: 2.70, eutectic_c: -33.6 },
  NaNO3: { i: 1.80, eutectic_c: -17.5 },
  NH4NO3: { i: 1.82, eutectic_c: -16.9 },
  NH4Cl: { i: 1.85, eutectic_c: -15.4 },
  C6H12O6: { i: 1.00, eutectic_c: -10.0 },
  C2H5OH: { i: 1.00, eutectic_c: -40.0 },
};

const KF_WATER = 1.86; // K * kg / mol

/**
 * Computes the cryoscopic freezing point (°C) of an aqueous electrolyte/non-electrolyte solution:
 *   T_f = - K_f * sum(i_j * m_j), bounded by the lowest solute eutectic temperature.
 */
export function cryoscopicFreezingPoint_c(contents: readonly SubstanceContent[]): number {
  let waterKg = 0;
  for (const c of contents) {
    if (c.phase === 'l' && sameMolecularFormula(c.formula, 'H2O') && c.mass_g > 0) {
      waterKg += c.mass_g / 1000;
    }
  }
  if (!(waterKg > 1e-9)) return 0;

  let effectiveOsmolality = 0;
  let minEutectic = 0;

  for (const c of contents) {
    if (c.phase !== 'aq' || !(c.moles > 1e-12)) continue;
    const canonical = identifySpecies(c.formula).formula;
    const spec = VAN_T_HOFF_FACTORS[canonical] ?? { i: 1.0, eutectic_c: -25.0 };
    effectiveOsmolality += spec.i * (c.moles / waterKg);
    if (spec.eutectic_c < minEutectic) minEutectic = spec.eutectic_c;
  }

  if (effectiveOsmolality <= 0) return 0;
  const depressed = -KF_WATER * effectiveOsmolality;
  return Math.max(minEutectic || -21.2, depressed);
}

/**
 * Equilibrates an ice + salt brine bath (e.g. NaCl + ice cooling bath reaching down to -21.2 °C)
 * while conserving water + solute mass and accounting for the endothermic latent heat of ice fusion!
 */
export function equilibrateCryoscopicBrine(
  vessel: Pick<VesselState, 'contents' | 'temperature_c'>,
  heat_J = 0,
  containerHeatCapacity_J_K = VESSEL_HEAT_CAPACITY_J_K,
): { contents: SubstanceContent[]; temperature_c: number; freezingPoint_c: number; volume_ml: number; iceVolume_ml: number } | null {
  let liquid_g = 0;
  let ice_g = 0;
  let hasSolute = false;
  for (const c of vessel.contents) {
    if (sameMolecularFormula(c.formula, 'H2O')) {
      if (c.phase === 'l') liquid_g += Math.max(0, c.mass_g);
      else if (c.phase === 's') ice_g += Math.max(0, c.mass_g);
    } else if (c.phase === 'aq' && c.moles > 1e-9) {
      hasSolute = true;
    }
  }
  const totalWater_g = liquid_g + ice_g;
  if (!hasSolute || totalWater_g <= 1e-9 || ice_g <= 1e-9) return null;

  // Evaluate depressed freezing point against total liquid water once melted or current brine
  const projectedBrineContents = vessel.contents.map(c =>
    sameMolecularFormula(c.formula, 'H2O') && c.phase === 'l'
      ? { ...c, mass_g: Math.max(liquid_g, totalWater_g * 0.5) }
      : c,
  );
  const tf_c = cryoscopicFreezingPoint_c(projectedBrineContents);
  if (vessel.temperature_c <= tf_c && heat_J <= 0) {
    return {
      contents: vessel.contents.map(c => ({ ...c })),
      temperature_c: vessel.temperature_c,
      freezingPoint_c: tf_c,
      volume_ml: liquid_g,
      iceVolume_ml: ice_g / ICE_DENSITY_G_ML,
    };
  }

  // Sensible heat available from cooling container + brine + ice down toward tf_c drives endothermic ice melting!
  const cpTotal = containerHeatCapacity_J_K + liquid_g * WATER_CP_J_G_K + ice_g * ICE_CP_J_G_K;
  const availableSensible_J = Math.max(0, (vessel.temperature_c - tf_c) * cpTotal + heat_J);
  const meltedIce_g = Math.max(0, Math.min(ice_g, availableSensible_J / WATER_FUSION_J_G));
  const latentAbsorbed_J = meltedIce_g * WATER_FUSION_J_G;
  const newTemp_c = vessel.temperature_c + (heat_J - latentAbsorbed_J) / cpTotal;

  const newLiquid_g = liquid_g + meltedIce_g;
  const newIce_g = Math.max(0, ice_g - meltedIce_g);
  const totalWaterMoles = totalWater_g / M_H2O;

  const others = vessel.contents.filter(c => !sameMolecularFormula(c.formula, 'H2O')).map(c => ({ ...c }));
  if (newLiquid_g > 1e-12) {
    others.push({
      formula: 'H2O',
      phase: 'l',
      mass_g: newLiquid_g,
      moles: totalWaterMoles * (newLiquid_g / totalWater_g),
    });
  }
  if (newIce_g > 1e-12) {
    others.push({
      formula: 'H2O',
      phase: 's',
      mass_g: newIce_g,
      moles: totalWaterMoles * (newIce_g / totalWater_g),
    });
  }

  return {
    contents: others,
    temperature_c: newTemp_c,
    freezingPoint_c: cryoscopicFreezingPoint_c(others),
    volume_ml: newLiquid_g,
    iceVolume_ml: newIce_g / ICE_DENSITY_G_ML,
  };
}
