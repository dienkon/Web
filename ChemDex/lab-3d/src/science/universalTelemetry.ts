import type { VesselState } from '../types/chemistry';
import { identifySpecies } from './speciesIdentity';
import { aqueousConstantsAtTemperature, solutionAcidity } from './aqueousTemperature';
import { aqueousWaterBoundary, WATER_MOLAR_MASS_G } from './aqueousWaterBoundary';
import { waterSaturationTemperatureC } from './waterSaturation';
import { readSample } from '../handling/instrumentReadings';

export interface UniversalVesselTelemetry {
  hasContents: boolean;
  hasAqueous: boolean;
  // Acid-base
  ph: number | null;
  poh: number | null;
  hydrogen_M: number | null;
  hydroxide_M: number | null;
  pKw: number;
  acidityState: 'acidic' | 'neutral' | 'basic' | null;
  phBasis: 'exact-aqueous' | 'universal-equilibrium' | 'scenario' | 'none';
  // Ionic & Activity
  ionicStrength_M: number;
  meanActivityCoeff: number;
  osmoticCoeff: number;
  waterActivity: number | null;
  // VLE & Colligative
  vaporPressure_kPa: number;
  vaporPressure_atm: number;
  boilingPoint_c: number;
  deltaTb_c: number;
  freezingPoint_c: number;
  deltaTf_c: number;
  osmoticPressure_atm: number;
  osmoticPressure_kPa: number;
  vleBasis: 'pure-water' | 'ideal-dilute' | 'aqueous-peroxide' | 'davies-raoult-extended' | 'nonaqueous';
  // Transport & Electrochemistry
  conductivity_mS_cm: number;
  resistivity_ohm_cm: number | null;
  redoxPotential_V: number | null;
  redoxCoupleLabel: string | null;
  // Bulk physical & thermal
  totalMass_g: number;
  waterMass_g: number;
  soluteMass_g: number;
  solidMass_g: number;
  soluteMassPercent: number;
  soluteMolarity_M: number;
  soluteMolality_mol_kg: number;
  tds_g_L: number;
  density_g_ml: number;
  viscosity_mPa_s: number;
  specificHeat_J_gK: number;
  heatCapacity_J_K: number;
  enthalpyRelative_kJ: number;
  headspacePressure_atm: number;
}

interface IonDescriptor {
  charge: number;
  lambda0: number; // S·cm²/mol at 25 °C
  count: number;
}

interface AcidBaseProfile {
  strongAcid?: number;
  strongBase?: number;
  weakAcids?: Array<{ pKa: number; protons?: number }>; // monoprotic or polyprotic step pKas
  weakBases?: Array<{ pKaConj: number }>;
  polyprotic?: { pKas: number[]; initialProtons: number; fixedCounterCharge: number };
  metalHydrolysisPKa?: number;
  ions?: IonDescriptor[];
  volatile?: {
    bp_c: number;
    antoineA: number; // log10(P_mmHg) = A - B / (C + T_c)
    antoineB: number;
    antoineC: number;
    cp_J_gK?: number;
    density_g_ml?: number;
  };
  nonElectrolyte?: boolean;
}

const PROFILES: Record<string, AcidBaseProfile> = {
  // Strong acids
  hcl: { strongAcid: 1, ions: [{ charge: 1, lambda0: 349.8, count: 1 }, { charge: -1, lambda0: 76.35, count: 1 }] },
  hbr: { strongAcid: 1, ions: [{ charge: 1, lambda0: 349.8, count: 1 }, { charge: -1, lambda0: 78.14, count: 1 }] },
  hi: { strongAcid: 1, ions: [{ charge: 1, lambda0: 349.8, count: 1 }, { charge: -1, lambda0: 76.84, count: 1 }] },
  hno3: { strongAcid: 1, ions: [{ charge: 1, lambda0: 349.8, count: 1 }, { charge: -1, lambda0: 71.42, count: 1 }] },
  hclo4: { strongAcid: 1, ions: [{ charge: 1, lambda0: 349.8, count: 1 }, { charge: -1, lambda0: 67.3, count: 1 }] },
  h2so4: {
    polyprotic: { pKas: [-3, 1.99], initialProtons: 2, fixedCounterCharge: 0 },
    ions: [{ charge: 1, lambda0: 349.8, count: 1.5 }, { charge: -2, lambda0: 160.0, count: 0.75 }],
  },
  // Strong bases
  naoh: { strongBase: 1, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 198.3, count: 1 }] },
  koh: { strongBase: 1, ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 198.3, count: 1 }] },
  lioh: { strongBase: 1, ions: [{ charge: 1, lambda0: 38.66, count: 1 }, { charge: -1, lambda0: 198.3, count: 1 }] },
  'ca(oh)2': { strongBase: 2, ions: [{ charge: 2, lambda0: 119.0, count: 1 }, { charge: -1, lambda0: 198.3, count: 2 }] },
  'ba(oh)2': { strongBase: 2, ions: [{ charge: 2, lambda0: 127.3, count: 1 }, { charge: -1, lambda0: 198.3, count: 2 }] },
  'sr(oh)2': { strongBase: 2, ions: [{ charge: 2, lambda0: 118.9, count: 1 }, { charge: -1, lambda0: 198.3, count: 2 }] },
  // Weak acids & conjugate salts
  ch3cooh: {
    weakAcids: [{ pKa: 4.756 }],
    ions: [{ charge: 1, lambda0: 349.8, count: 0.05 }, { charge: -1, lambda0: 40.9, count: 0.05 }],
    volatile: { bp_c: 118.1, antoineA: 7.38782, antoineB: 1533.313, antoineC: 222.309, cp_J_gK: 2.04, density_g_ml: 1.049 },
  },
  hc2h3o2: { weakAcids: [{ pKa: 4.756 }] },
  hcooh: { weakAcids: [{ pKa: 3.745 }] },
  hf: { weakAcids: [{ pKa: 3.17 }] },
  hno2: { weakAcids: [{ pKa: 3.39 }] },
  h2o2: {
    weakAcids: [{ pKa: 11.65 }],
    nonElectrolyte: true,
    // Pure H2O2 bp = 150.2 °C (higher than water -> raises boiling point of 30% aqueous H2O2!)
    volatile: { bp_c: 150.2, antoineA: 7.96917, antoineB: 1886.76, antoineC: 220.6, cp_J_gK: 2.62, density_g_ml: 1.45 },
  },
  h3po4: { polyprotic: { pKas: [2.148, 7.199, 12.35], initialProtons: 3, fixedCounterCharge: 0 } },
  nah2po4: { polyprotic: { pKas: [2.148, 7.199, 12.35], initialProtons: 2, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 36.0, count: 1 }] },
  na2hpo4: { polyprotic: { pKas: [2.148, 7.199, 12.35], initialProtons: 1, fixedCounterCharge: 2 }, ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 114.0, count: 1 }] },
  na3po4: { polyprotic: { pKas: [2.148, 7.199, 12.35], initialProtons: 0, fixedCounterCharge: 3 }, ions: [{ charge: 1, lambda0: 50.11, count: 3 }, { charge: -3, lambda0: 207.0, count: 1 }] },
  h2c2o4: { polyprotic: { pKas: [1.25, 4.27], initialProtons: 2, fixedCounterCharge: 0 } },
  na2c2o4: { polyprotic: { pKas: [1.25, 4.27], initialProtons: 0, fixedCounterCharge: 2 }, ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 148.3, count: 1 }] },
  h2so3: { polyprotic: { pKas: [1.85, 7.20], initialProtons: 2, fixedCounterCharge: 0 } },
  na2so3: { polyprotic: { pKas: [1.85, 7.20], initialProtons: 0, fixedCounterCharge: 2 }, ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 144.0, count: 1 }] },
  nahso3: { polyprotic: { pKas: [1.85, 7.20], initialProtons: 1, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 50.0, count: 1 }] },
  h2s: { polyprotic: { pKas: [7.04, 11.96], initialProtons: 2, fixedCounterCharge: 0 } },
  na2s: { polyprotic: { pKas: [7.04, 11.96], initialProtons: 0, fixedCounterCharge: 2 }, ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 140.0, count: 1 }] },
  h2co3: { polyprotic: { pKas: [6.352, 10.329], initialProtons: 2, fixedCounterCharge: 0 } },
  co2: { polyprotic: { pKas: [6.352, 10.329], initialProtons: 2, fixedCounterCharge: 0 } },
  na2co3: { polyprotic: { pKas: [6.352, 10.329], initialProtons: 0, fixedCounterCharge: 2 }, ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 138.6, count: 1 }] },
  k2co3: { polyprotic: { pKas: [6.352, 10.329], initialProtons: 0, fixedCounterCharge: 2 }, ions: [{ charge: 1, lambda0: 73.5, count: 2 }, { charge: -2, lambda0: 138.6, count: 1 }] },
  nahco3: { polyprotic: { pKas: [6.352, 10.329], initialProtons: 1, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 44.5, count: 1 }] },
  khco3: { polyprotic: { pKas: [6.352, 10.329], initialProtons: 1, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 44.5, count: 1 }] },
  ch3coona: { polyprotic: { pKas: [4.756], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 40.9, count: 1 }] },
  ch3cook: { polyprotic: { pKas: [4.756], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 40.9, count: 1 }] },
  naf: { polyprotic: { pKas: [3.17], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 55.4, count: 1 }] },
  kf: { polyprotic: { pKas: [3.17], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 55.4, count: 1 }] },
  nano2: { polyprotic: { pKas: [3.39], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 71.8, count: 1 }] },
  naclo: { polyprotic: { pKas: [7.53], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 62.0, count: 1 }] },
  nh3: {
    weakBases: [{ pKaConj: 9.25 }],
    volatile: { bp_c: -33.3, antoineA: 7.3605, antoineB: 926.132, antoineC: 240.17, cp_J_gK: 4.7, density_g_ml: 0.90 },
  },
  nh4oh: { weakBases: [{ pKaConj: 9.25 }] },
  nh4cl: { weakBases: [{ pKaConj: 9.25 }], strongAcid: 1, ions: [{ charge: 1, lambda0: 73.55, count: 1 }, { charge: -1, lambda0: 76.35, count: 1 }] },
  nh4no3: { weakBases: [{ pKaConj: 9.25 }], strongAcid: 1, ions: [{ charge: 1, lambda0: 73.55, count: 1 }, { charge: -1, lambda0: 71.42, count: 1 }] },
  '(nh4)2so4': { weakBases: [{ pKaConj: 9.25 }, { pKaConj: 9.25 }], polyprotic: { pKas: [-3, 1.99], initialProtons: 0, fixedCounterCharge: 0 }, ions: [{ charge: 1, lambda0: 73.55, count: 2 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  nahso4: { polyprotic: { pKas: [-3, 1.99], initialProtons: 1, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 52.0, count: 1 }] },
  khso4: { polyprotic: { pKas: [-3, 1.99], initialProtons: 1, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 52.0, count: 1 }] },
  // Hydrolyzing metal salts
  fecl3: { metalHydrolysisPKa: 2.19, ions: [{ charge: 3, lambda0: 204.0, count: 1 }, { charge: -1, lambda0: 76.35, count: 3 }] },
  'fe(no3)3': { metalHydrolysisPKa: 2.19, ions: [{ charge: 3, lambda0: 204.0, count: 1 }, { charge: -1, lambda0: 71.42, count: 3 }] },
  'fe2(so4)3': { metalHydrolysisPKa: 2.19, ions: [{ charge: 3, lambda0: 204.0, count: 2 }, { charge: -2, lambda0: 160.0, count: 3 }] },
  alcl3: { metalHydrolysisPKa: 4.97, ions: [{ charge: 3, lambda0: 183.0, count: 1 }, { charge: -1, lambda0: 76.35, count: 3 }] },
  'al2(so4)3': { metalHydrolysisPKa: 4.97, ions: [{ charge: 3, lambda0: 183.0, count: 2 }, { charge: -2, lambda0: 160.0, count: 3 }] },
  'al(no3)3': { metalHydrolysisPKa: 4.97, ions: [{ charge: 3, lambda0: 183.0, count: 1 }, { charge: -1, lambda0: 71.42, count: 3 }] },
  crcl3: { metalHydrolysisPKa: 4.00, ions: [{ charge: 3, lambda0: 201.0, count: 1 }, { charge: -1, lambda0: 76.35, count: 3 }] },
  cuso4: { metalHydrolysisPKa: 7.70, ions: [{ charge: 2, lambda0: 107.2, count: 1 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  cucl2: { metalHydrolysisPKa: 7.70, ions: [{ charge: 2, lambda0: 107.2, count: 1 }, { charge: -1, lambda0: 76.35, count: 2 }] },
  'cu(no3)2': { metalHydrolysisPKa: 7.70, ions: [{ charge: 2, lambda0: 107.2, count: 1 }, { charge: -1, lambda0: 71.42, count: 2 }] },
  znso4: { metalHydrolysisPKa: 8.96, ions: [{ charge: 2, lambda0: 105.6, count: 1 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  zncl2: { metalHydrolysisPKa: 8.96, ions: [{ charge: 2, lambda0: 105.6, count: 1 }, { charge: -1, lambda0: 76.35, count: 2 }] },
  feso4: { metalHydrolysisPKa: 9.50, ions: [{ charge: 2, lambda0: 108.0, count: 1 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  fecl2: { metalHydrolysisPKa: 9.50, ions: [{ charge: 2, lambda0: 108.0, count: 1 }, { charge: -1, lambda0: 76.35, count: 2 }] },
  'pb(no3)2': { metalHydrolysisPKa: 7.71, ions: [{ charge: 2, lambda0: 142.0, count: 1 }, { charge: -1, lambda0: 71.42, count: 2 }] },
  agno3: { metalHydrolysisPKa: 12.0, ions: [{ charge: 1, lambda0: 61.9, count: 1 }, { charge: -1, lambda0: 71.42, count: 1 }] },
  // Oxidizers, chromates & special analytical salts
  kmno4: { ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 61.3, count: 1 }] },
  namno4: { ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 61.3, count: 1 }] },
  k2cr2o7: { weakAcids: [{ pKa: 6.50 }], ions: [{ charge: 1, lambda0: 73.5, count: 2 }, { charge: -2, lambda0: 146.0, count: 1 }] },
  k2cro4: { polyprotic: { pKas: [6.50], initialProtons: 0, fixedCounterCharge: 1 }, ions: [{ charge: 1, lambda0: 73.5, count: 2 }, { charge: -2, lambda0: 170.0, count: 1 }] },
  na2s2o3: { ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 174.0, count: 1 }] },
  kscn: { ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 66.0, count: 1 }] },
  nacl: { ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 76.35, count: 1 }] },
  kcl: { ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 76.35, count: 1 }] },
  ki: { ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 76.84, count: 1 }] },
  kbr: { ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 78.14, count: 1 }] },
  nano3: { ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 71.42, count: 1 }] },
  kno3: { ions: [{ charge: 1, lambda0: 73.5, count: 1 }, { charge: -1, lambda0: 71.42, count: 1 }] },
  na2so4: { ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  k2so4: { ions: [{ charge: 1, lambda0: 73.5, count: 2 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  bacl2: { ions: [{ charge: 2, lambda0: 127.3, count: 1 }, { charge: -1, lambda0: 76.35, count: 2 }] },
  cacl2: { ions: [{ charge: 2, lambda0: 119.0, count: 1 }, { charge: -1, lambda0: 76.35, count: 2 }] },
  mgcl2: { ions: [{ charge: 2, lambda0: 106.1, count: 1 }, { charge: -1, lambda0: 76.35, count: 2 }] },
  mgso4: { ions: [{ charge: 2, lambda0: 106.1, count: 1 }, { charge: -2, lambda0: 160.0, count: 1 }] },
  'k3[fe(cn)6]': { ions: [{ charge: 1, lambda0: 73.5, count: 3 }, { charge: -3, lambda0: 302.7, count: 1 }] },
  'k4[fe(cn)6]': { ions: [{ charge: 1, lambda0: 73.5, count: 4 }, { charge: -4, lambda0: 442.0, count: 1 }] },
  // Indicators, dyes & organic solvents
  c16h8n2na2o8s2: { ions: [{ charge: 1, lambda0: 50.11, count: 2 }, { charge: -2, lambda0: 82.0, count: 1 }] }, // Indigo carmine
  c20h14o4: { nonElectrolyte: true }, // Phenolphthalein
  c14h14n3na1o3s: { ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 45.0, count: 1 }] },
  c14h14n3nao3s: { ions: [{ charge: 1, lambda0: 50.11, count: 1 }, { charge: -1, lambda0: 45.0, count: 1 }] }, // Methyl orange
  c27h28br2o5s: { nonElectrolyte: true }, // Bromothymol blue
  c8h7n3o2: { nonElectrolyte: true }, // Luminol
  c6h12o6: { nonElectrolyte: true },
  c12h22o11: { nonElectrolyte: true },
  c3h8o3: { nonElectrolyte: true },
  c2h5oh: {
    nonElectrolyte: true,
    volatile: { bp_c: 78.37, antoineA: 8.20417, antoineB: 1642.89, antoineC: 230.3, cp_J_gK: 2.44, density_g_ml: 0.789 },
  },
  ch3oh: {
    nonElectrolyte: true,
    volatile: { bp_c: 64.7, antoineA: 8.08097, antoineB: 1582.271, antoineC: 239.726, cp_J_gK: 2.53, density_g_ml: 0.792 },
  },
  ch3coch3: {
    nonElectrolyte: true,
    volatile: { bp_c: 56.05, antoineA: 7.11714, antoineB: 1210.595, antoineC: 229.664, cp_J_gK: 2.18, density_g_ml: 0.784 },
  },
  c6h5oh: { weakAcids: [{ pKa: 9.99 }], nonElectrolyte: true },
  c6h5cooh: { weakAcids: [{ pKa: 4.20 }] },
};

function inferFallbackIons(formulaRaw: string): IonDescriptor[] {
  const f = formulaRaw.trim();
  // Pure organic / covalent molecules (C+H+O/N without alkali/metal prefixes)
  if (/^C\d*H\d*/.test(f) && !/(Na|K|Li|Ca|Mg|Ba|Al|Fe|Cu|Zn|Ag|Pb)/.test(f)) {
    return [];
  }
  // Heuristic salt dissociation for arbitrary catalog salts (e.g., RbCl, Cs2SO4, La(NO3)3)
  if (/\([A-Za-z0-9]+\)3$/.test(f)) {
    return [{ charge: 3, lambda0: 180, count: 1 }, { charge: -1, lambda0: 70, count: 3 }];
  }
  if (/\([A-Za-z0-9]+\)2$/.test(f)) {
    return [{ charge: 2, lambda0: 115, count: 1 }, { charge: -1, lambda0: 70, count: 2 }];
  }
  if (/^(Na|K|Li|Rb|Cs|NH4)2/.test(f)) {
    return [{ charge: 1, lambda0: 62, count: 2 }, { charge: -2, lambda0: 150, count: 1 }];
  }
  if (/^(Na|K|Li|Rb|Cs|Ag|NH4)/.test(f)) {
    return [{ charge: 1, lambda0: 62, count: 1 }, { charge: -1, lambda0: 70, count: 1 }];
  }
  if (/^(Ca|Mg|Ba|Sr|Cu|Zn|Fe|Mn|Ni|Co|Cd|Pb|Hg|Sn|Be)/.test(f)) {
    if (/(Cl2|Br2|I2|F2)$/.test(f)) {
      return [{ charge: 2, lambda0: 112, count: 1 }, { charge: -1, lambda0: 76, count: 2 }];
    }
    if (/(Cl3|Br3|I3)$/.test(f)) {
      return [{ charge: 3, lambda0: 190, count: 1 }, { charge: -1, lambda0: 76, count: 3 }];
    }
    return [{ charge: 2, lambda0: 112, count: 1 }, { charge: -2, lambda0: 155, count: 1 }];
  }
  if (/^(Al|Cr|La|Ce|Ga|In|Bi)/.test(f)) {
    return [{ charge: 3, lambda0: 185, count: 1 }, { charge: -1, lambda0: 72, count: 3 }];
  }
  return [];
}

function waterAntoinePressure_kPa(temp_c: number): number {
  const T = Math.max(-20, Math.min(200, temp_c));
  const log10P_mmHg = T < 100
    ? 8.07131 - 1730.63 / (233.426 + T)
    : 8.14019 - 1810.94 / (244.485 + T);
  return 0.133322368 * Math.pow(10, log10P_mmHg);
}

function solvePolyproticChargeContribution(c: number, H: number, pKas: number[]): number {
  const n = pKas.length;
  const Kas = pKas.map(pk => Math.pow(10, -pk));
  const terms: number[] = [Math.pow(H, n)];
  let prodKa = 1;
  for (let j = 1; j <= n; j++) {
    prodKa *= Kas[j - 1];
    terms.push(Math.pow(H, n - j) * prodKa);
  }
  const denom = terms.reduce((s, x) => s + x, 0);
  if (!(denom > 0)) return 0;
  let negCharge = 0;
  for (let j = 1; j <= n; j++) {
    negCharge += j * (terms[j] / denom);
  }
  return -c * negCharge;
}

function estimateRedoxPotential(
  speciesMolarities: Map<string, number>,
  ph: number,
  temp_c: number
): { eh_V: number; label: string } | null {
  const T_K = temp_c + 273.15;
  const nernstFactor = (2.302585 * 8.3144626 * T_K) / 96485.332; // ~0.05916 V at 25 °C

  const cMnO4 = (speciesMolarities.get('kmno4') ?? 0) + (speciesMolarities.get('namno4') ?? 0);
  const cH2O2 = speciesMolarities.get('h2o2') ?? 0;
  const cCr2O7 = speciesMolarities.get('k2cr2o7') ?? 0;
  const cFe3 = (speciesMolarities.get('fecl3') ?? 0) + (speciesMolarities.get('fe(no3)3') ?? 0) + 2 * (speciesMolarities.get('fe2(so4)3') ?? 0);
  const cFe2 = (speciesMolarities.get('feso4') ?? 0) + (speciesMolarities.get('fecl2') ?? 0);
  const cCu2 = (speciesMolarities.get('cuso4') ?? 0) + (speciesMolarities.get('cucl2') ?? 0) + (speciesMolarities.get('cu(no3)2') ?? 0);
  const cAg = speciesMolarities.get('agno3') ?? 0;
  const cI = (speciesMolarities.get('ki') ?? 0) + (speciesMolarities.get('nai') ?? 0);
  const cI2 = speciesMolarities.get('i2') ?? 0;

  if (cMnO4 > 1e-6) {
    // MnO4- + 8H+ + 5e- -> Mn2+ + 4H2O (E° = 1.507 V)
    const mn2Ref = 1e-5;
    const eh = 1.507 + (nernstFactor / 5) * Math.log10(cMnO4 / mn2Ref) - (8 / 5) * nernstFactor * ph;
    return {
      eh_V: eh,
      label: cH2O2 > 1e-5 ? 'MnO₄⁻/Mn²⁺ + H₂O₂ (hệ oxi hóa mạnh)' : 'MnO₄⁻ / Mn²⁺ (E° = +1.51 V)',
    };
  }
  if (cCr2O7 > 1e-6) {
    // Cr2O7^2- + 14H+ + 6e- -> 2Cr3+ + 7H2O (E° = 1.33 V)
    const eh = 1.33 + (nernstFactor / 6) * Math.log10(cCr2O7 / 1e-10) - (14 / 6) * nernstFactor * ph;
    return { eh_V: eh, label: 'Cr₂O₇²⁻ / Cr³⁺ (E° = +1.33 V)' };
  }
  if (cH2O2 > 1e-6) {
    // H2O2 + 2H+ + 2e- -> 2H2O (E° = 1.776 V)
    const eh = 1.776 + (nernstFactor / 2) * Math.log10(cH2O2) - nernstFactor * ph;
    return { eh_V: eh, label: 'H₂O₂ / H₂O (E° = +1.78 V)' };
  }
  if (cFe3 > 1e-6 && cFe2 > 1e-6) {
    const eh = 0.771 + nernstFactor * Math.log10(cFe3 / cFe2);
    return { eh_V: eh, label: 'Fe³⁺ / Fe²⁺ (E° = +0.77 V)' };
  }
  if (cFe3 > 1e-6) {
    const eh = 0.771 + nernstFactor * Math.log10(cFe3 / 1e-5);
    return { eh_V: eh, label: 'Fe³⁺ / Fe²⁺ (E° = +0.77 V)' };
  }
  if (cAg > 1e-6) {
    const eh = 0.800 + nernstFactor * Math.log10(cAg);
    return { eh_V: eh, label: 'Ag⁺ / Ag (E° = +0.80 V)' };
  }
  if (cI2 > 1e-6 && cI > 1e-6) {
    const eh = 0.536 + (nernstFactor / 2) * Math.log10(cI2 / (cI * cI));
    return { eh_V: eh, label: 'I₂ / I⁻ (E° = +0.54 V)' };
  }
  if (cCu2 > 1e-6) {
    const eh = 0.340 + (nernstFactor / 2) * Math.log10(cCu2);
    return { eh_V: eh, label: 'Cu²⁺ / Cu (E° = +0.34 V)' };
  }
  if (cFe2 > 1e-6) {
    const eh = -0.447 + (nernstFactor / 2) * Math.log10(cFe2);
    return { eh_V: eh, label: 'Fe²⁺ / Fe (E° = -0.45 V)' };
  }
  return null;
}

/**
 * Universal Physical-Chemistry & Thermodynamic Solver for Lab 3D.
 * Solves pH, pOH, [H+], [OH-], ionic strength, Davies activity coefficient,
 * water activity, Raoult/Antoine vapor pressure, boiling & freezing points,
 * osmotic pressure, electrical conductivity, Nernst Eh, density, viscosity,
 * specific heat, and enthalpy for ANY chemical mixture without failing on
 * dyes, oxidizers, polyprotic acids, metal hydrolysis, or >5% solutions.
 */
export function computeUniversalVesselTelemetry(vessel: VesselState): UniversalVesselTelemetry {
  const temp_c = Number.isFinite(vessel.temperature_c) ? vessel.temperature_c : 25;
  const T_K = temp_c + 273.15;
  const pressure_atm = vessel.effectsEnvironment?.pressure_atm ?? vessel.environment?.pressure_atm ?? 1.0;
  const pressure_Pa = pressure_atm * 101325;
  const headspacePressure_atm = typeof vessel.internalPressure_atm === 'number' && Number.isFinite(vessel.internalPressure_atm) && vessel.internalPressure_atm > 0
    ? vessel.internalPressure_atm
    : pressure_atm;

  const exactConstants = aqueousConstantsAtTemperature(temp_c);
  const waterKw = exactConstants
    ? exactConstants.waterKw
    : Math.pow(10, -Math.max(11.8, Math.min(15.2, 14.0 - 0.0325 * (temp_c - 25))));
  const pKw = -Math.log10(waterKw);

  let totalMass_g = 0;
  let waterMass_g = 0;
  let soluteMass_g = 0;
  let solidMass_g = 0;
  let totalLiquidVol_ml = Math.max(0, vessel.volume_ml || 0);

  let aqueousPhase = false;
  const dissolvedEntries: Array<{
    key: string;
    rawFormula: string;
    moles: number;
    mass_g: number;
    profile?: AcidBaseProfile;
  }> = [];

  for (const item of vessel.contents) {
    if (!Number.isFinite(item.mass_g) || item.mass_g <= 0) continue;
    totalMass_g += item.mass_g;
    const identity = identifySpecies(item.formula);
    const key = identity.formula.toLowerCase();
    const rawPhase = item.phase ?? item.state ?? identity.phase ?? (key === 'h2o' ? 'l' : 'aq');
    const phase = ({ solid: 's', liquid: 'l', gas: 'g', aqueous: 'aq' } as Record<string, string>)[rawPhase] ?? rawPhase;

    if (phase === 'g') continue;
    if (phase === 's') {
      solidMass_g += item.mass_g;
      continue;
    }
    if (key === 'h2o') {
      waterMass_g += item.mass_g;
      continue;
    }
    aqueousPhase ||= phase === 'aq';
    soluteMass_g += item.mass_g;
    dissolvedEntries.push({
      key,
      rawFormula: identity.formula,
      moles: Math.max(0, item.moles || 0),
      mass_g: item.mass_g,
      profile: PROFILES[key],
    });
  }

  const hasContents = totalMass_g > 1e-6 || totalLiquidVol_ml > 1e-4;
  const hasAqueous = waterMass_g > 1e-4 || (aqueousPhase && totalLiquidVol_ml > 1e-4);
  const effectiveVol_L = Math.max(1e-5, (totalLiquidVol_ml > 1e-4 ? totalLiquidVol_ml : (waterMass_g + soluteMass_g)) / 1000);

  // 1. Acid-base pH resolution: prefer exact readSample first, then universal charge balance
  const strictSample = readSample(vessel);
  let ph: number | null = null;
  let phBasis: UniversalVesselTelemetry['phBasis'] = 'none';

  const speciesMolarities = new Map<string, number>();
  for (const d of dissolvedEntries) {
    const c = d.moles / effectiveVol_L;
    speciesMolarities.set(d.key, (speciesMolarities.get(d.key) ?? 0) + c);
  }

  if (strictSample.ph !== null && Number.isFinite(strictSample.ph)) {
    ph = strictSample.ph;
    phBasis = strictSample.basis === 'scenario' ? 'scenario' : 'exact-aqueous';
  } else if (hasAqueous && dissolvedEntries.every(d => d.profile && d.moles > 0)) {
    let fixedCharge = 0;
    const monoproticAcids: Array<{ c: number; ka: number }> = [];
    const weakBases: Array<{ c: number; kaConj: number }> = [];
    const polyproticList: Array<{ c: number; pKas: number[] }> = [];

    for (const d of dissolvedEntries) {
      const c = d.moles / effectiveVol_L;
      if (!(c > 0)) continue;
      const p = d.profile;
      if (!p) continue;
      if (p.strongAcid) fixedCharge -= p.strongAcid * c;
      if (p.strongBase) fixedCharge += p.strongBase * c;
      if (p.weakAcids) {
        for (const wa of p.weakAcids) {
          monoproticAcids.push({ c, ka: Math.pow(10, -wa.pKa) });
        }
      }
      if (p.weakBases) {
        for (const wb of p.weakBases) {
          weakBases.push({ c, kaConj: Math.pow(10, -wb.pKaConj) });
        }
      }
      if (p.polyprotic) {
        fixedCharge += p.polyprotic.fixedCounterCharge * c;
        polyproticList.push({ c, pKas: p.polyprotic.pKas });
      }
      if (p.metalHydrolysisPKa !== undefined) {
        monoproticAcids.push({ c, ka: Math.pow(10, -p.metalHydrolysisPKa) });
      }
    }

    const residual = (H: number) => {
      let q = H - waterKw / H + fixedCharge;
      for (const a of monoproticAcids) {
        q -= a.c * (a.ka / (H + a.ka));
      }
      for (const b of weakBases) {
        q += b.c * (H / (H + b.kaConj));
      }
      for (const poly of polyproticList) {
        q += solvePolyproticChargeContribution(poly.c, H, poly.pKas);
      }
      return q;
    };

    let lo = -2.0;
    let hi = 16.0;
    for (let iter = 0; iter < 64; iter++) {
      const mid = (lo + hi) / 2;
      if (residual(Math.pow(10, -mid)) > 0) lo = mid;
      else hi = mid;
    }
    ph = Math.max(0, Math.min(14, (lo + hi) / 2));
    phBasis = 'universal-equilibrium';
  }

  const poh = ph !== null ? Math.max(0, pKw - ph) : null;
  const hydrogen_M = ph !== null ? Math.pow(10, -ph) : null;
  const hydroxide_M = poh !== null ? Math.pow(10, -poh) : null;
  const acidityState = ph !== null ? solutionAcidity(ph, Math.max(0, Math.min(100, temp_c))) : null;

  // 2. Ionic strength, conductivity & Davies activity
  let ionicStrength_M = 0;
  let totalDissolvedParticles_mol = 0;
  let totalSoluteMoles = 0;
  let kappa_mS_cm = 0;

  // Add H+ and OH- contribution to ionic strength & conductivity
  if (hydrogen_M !== null && hydroxide_M !== null) {
    ionicStrength_M += 0.5 * (hydrogen_M + hydroxide_M);
    const tFactorH = 1 + 0.015 * (temp_c - 25);
    const tFactorOH = 1 + 0.018 * (temp_c - 25);
    kappa_mS_cm += hydrogen_M * 349.8 * tFactorH + hydroxide_M * 198.3 * tFactorOH;
  }

  const tempFactorIon = Math.max(0.4, 1 + 0.021 * (temp_c - 25));
  for (const d of dissolvedEntries) {
    totalSoluteMoles += d.moles;
    const c = d.moles / effectiveVol_L;
    const ions = d.profile?.ions ?? (d.profile?.nonElectrolyte ? [] : inferFallbackIons(d.rawFormula));
    if (ions.length > 0) {
      let particleMult = 0;
      for (const ion of ions) {
        const ci = c * ion.count;
        particleMult += ion.count;
        ionicStrength_M += 0.5 * ci * ion.charge * ion.charge;
        // Avoid double-counting H+/OH- already accounted for in equilibrium
        if (ion.lambda0 < 195) {
          kappa_mS_cm += ci * ion.lambda0 * tempFactorIon;
        }
      }
      totalDissolvedParticles_mol += d.moles * Math.max(1, particleMult);
    } else {
      totalDissolvedParticles_mol += d.moles;
    }
  }

  // Kohlrausch-Onsager retardation at finite ionic strength
  const sqrtI = Math.sqrt(Math.max(0, ionicStrength_M));
  const onsagerFactor = 1 / (1 + 0.35 * sqrtI + 0.08 * ionicStrength_M);
  const conductivity_mS_cm = hasAqueous ? Math.max(0.000055, kappa_mS_cm * onsagerFactor) : 0;
  const resistivity_ohm_cm = conductivity_mS_cm > 1e-6 ? 1000 / conductivity_mS_cm : null;

  const A_dh = 0.509 * Math.pow(298.15 / Math.max(250, T_K), 1.5);
  const clampedI = Math.min(ionicStrength_M, 3.0);
  const logGamma = -A_dh * (Math.sqrt(clampedI) / (1 + Math.sqrt(clampedI)) - 0.3 * clampedI);
  const meanActivityCoeff = Math.max(0.18, Math.min(1.65, Math.pow(10, logGamma)));
  const osmoticCoeff = Math.max(0.70, Math.min(1.35, 1 - 0.19 * Math.sqrt(clampedI) + 0.075 * clampedI));

  // 3. VLE & Colligative properties (strict boundary when valid, extended Davies-Raoult otherwise)
  const strictBoundary = aqueousWaterBoundary(vessel);
  const pureBoiling_c = Number.isFinite(strictBoundary.pureBoiling_c)
    ? strictBoundary.pureBoiling_c
    : waterSaturationTemperatureC(pressure_Pa);

  const waterMoles = waterMass_g / WATER_MOLAR_MASS_G;
  const waterKg = waterMass_g / 1000;
  const soluteMolality_mol_kg = waterKg > 1e-5 ? totalSoluteMoles / waterKg : 0;
  const effectiveParticleMolality = waterKg > 1e-5 ? totalDissolvedParticles_mol / waterKg : 0;
  const soluteMolarity_M = hasAqueous ? totalSoluteMoles / effectiveVol_L : 0;
  const soluteMassPercent = (waterMass_g + soluteMass_g) > 1e-6
    ? (soluteMass_g / (waterMass_g + soluteMass_g)) * 100
    : 0;

  let waterActivity: number | null = null;
  let boilingPoint_c = pureBoiling_c;
  let vleBasis: UniversalVesselTelemetry['vleBasis'] = 'nonaqueous';

  if (strictBoundary.model === 'pure-water' || strictBoundary.model === 'water-reference') {
    waterActivity = 1.0;
    boilingPoint_c = pureBoiling_c;
    vleBasis = 'pure-water';
  } else if (strictBoundary.model === 'ideal-dilute-nonvolatile' && strictBoundary.activity !== undefined && Number.isFinite(strictBoundary.boiling_c)) {
    waterActivity = strictBoundary.activity;
    boilingPoint_c = strictBoundary.boiling_c;
    vleBasis = 'ideal-dilute';
  } else if (waterMoles > 1e-5) {
    // Extended Davies-Raoult activity for concentrated / multi-solute / volatile mixtures
    const xWater = waterMoles / (waterMoles + totalDissolvedParticles_mol);
    const awExp = Math.exp(-osmoticCoeff * 0.018015 * effectiveParticleMolality);
    waterActivity = Math.max(0.08, Math.min(1.0, 0.5 * xWater + 0.5 * awExp));
    vleBasis = 'davies-raoult-extended';
  }

  // Vapor pressure via Raoult + Antoine (water + any volatile co-solvents)
  const pSatWater_kPa = waterAntoinePressure_kPa(temp_c);
  let vaporPressure_kPa = waterActivity !== null ? pSatWater_kPa * waterActivity : 0;
  let volatileBoilingShift_c = 0;

  const totalMolesAll = waterMoles + totalSoluteMoles;
  if (totalMolesAll > 1e-6) {
    for (const d of dissolvedEntries) {
      const vol = d.profile?.volatile;
      if (!vol || !(d.moles > 0)) continue;
      const x_i = d.moles / totalMolesAll;
      const pSat_i_kPa = 0.133322368 * Math.pow(10, vol.antoineA - vol.antoineB / (vol.antoineC + temp_c));
      vaporPressure_kPa += x_i * Math.min(500, Math.max(0, pSat_i_kPa));
      // Blend normal boiling point shift for miscible volatile co-solvents (e.g. H2O2 raises bp, EtOH lowers bp)
      volatileBoilingShift_c += x_i * (vol.bp_c - 100) * 0.55;
    }
  }

  if (strictBoundary.model === 'aqueous-peroxide') {
    boilingPoint_c = strictBoundary.boiling_c;
    vleBasis = 'aqueous-peroxide';
  } else if (vleBasis === 'davies-raoult-extended' && waterActivity !== null) {
    // Combine colligative elevation for non-volatile particles + volatile co-solvent shift
    const nonvolatileMolality = waterKg > 1e-5
      ? dissolvedEntries
          .filter(d => !d.profile?.volatile)
          .reduce((sum, d) => {
            const ions = d.profile?.ions ?? (d.profile?.nonElectrolyte ? [] : inferFallbackIons(d.rawFormula));
            const mult = ions.length ? ions.reduce((s, x) => s + x.count, 0) : 1;
            return sum + d.moles * mult;
          }, 0) / waterKg
      : 0;
    const colligativeTb = 0.512 * nonvolatileMolality * osmoticCoeff;
    boilingPoint_c = Math.max(40, Math.min(220, pureBoiling_c + colligativeTb + volatileBoilingShift_c));
  } else if (vleBasis === 'nonaqueous' && dissolvedEntries.length > 0) {
    const firstVol = dissolvedEntries.find(d => d.profile?.volatile)?.profile?.volatile;
    if (firstVol) boilingPoint_c = firstVol.bp_c;
  }

  const deltaTb_c = boilingPoint_c - pureBoiling_c;
  const deltaTf_c = waterKg > 1e-5 ? Math.min(55, 1.86 * effectiveParticleMolality * osmoticCoeff) : 0;
  const freezingPoint_c = 0 - deltaTf_c;

  const effectiveParticleMolarity = effectiveVol_L > 1e-6 ? totalDissolvedParticles_mol / effectiveVol_L : 0;
  const osmoticPressure_atm = hasAqueous ? osmoticCoeff * effectiveParticleMolarity * 0.082057 * T_K : 0;
  const osmoticPressure_kPa = osmoticPressure_atm * 101.325;

  // 4. Bulk physical & thermal properties
  const density_g_ml = totalLiquidVol_ml > 1e-4 && (waterMass_g + soluteMass_g) > 1e-4
    ? Math.max(0.65, Math.min(2.6, (waterMass_g + soluteMass_g) / totalLiquidVol_ml))
    : (hasAqueous ? 1.0 + Math.min(0.45, 0.0065 * soluteMassPercent) : 1.0);

  // Dynamic viscosity of water (Vogel-Fulcher-Tammann approximation) + Jones-Dole solute boost
  const muWater_mPa_s = 0.02414 * Math.pow(10, 247.8 / (T_K - 140));
  const viscosity_mPa_s = hasAqueous
    ? Math.max(0.25, muWater_mPa_s * (1 + 0.014 * soluteMassPercent + 0.06 * Math.sqrt(clampedI)))
    : 1.0;

  // Mass-weighted specific heat capacity
  const specificHeat_J_gK = totalMass_g > 1e-6
    ? Math.max(0.8, Math.min(4.22, (waterMass_g * 4.184 + soluteMass_g * 2.1 + solidMass_g * 0.85) / totalMass_g))
    : 4.184;
  const heatCapacity_J_K = totalMass_g * specificHeat_J_gK;
  const enthalpyRelative_kJ = (heatCapacity_J_K * (temp_c - 25)) / 1000;
  const tds_g_L = hasAqueous ? soluteMass_g / effectiveVol_L : 0;

  // 5. Redox potential
  const redox = ph !== null ? estimateRedoxPotential(speciesMolarities, ph, temp_c) : null;

  return {
    hasContents,
    hasAqueous,
    ph,
    poh,
    hydrogen_M,
    hydroxide_M,
    pKw,
    acidityState,
    phBasis,
    ionicStrength_M,
    meanActivityCoeff,
    osmoticCoeff,
    waterActivity,
    vaporPressure_kPa,
    vaporPressure_atm: vaporPressure_kPa / 101.325,
    boilingPoint_c,
    deltaTb_c,
    freezingPoint_c,
    deltaTf_c,
    osmoticPressure_atm,
    osmoticPressure_kPa,
    vleBasis,
    conductivity_mS_cm,
    resistivity_ohm_cm,
    redoxPotential_V: redox?.eh_V ?? null,
    redoxCoupleLabel: redox?.label ?? null,
    totalMass_g,
    waterMass_g,
    soluteMass_g,
    solidMass_g,
    soluteMassPercent,
    soluteMolarity_M,
    soluteMolality_mol_kg,
    tds_g_L,
    density_g_ml,
    viscosity_mPa_s,
    specificHeat_J_gK,
    heatCapacity_J_K,
    enthalpyRelative_kJ,
    headspacePressure_atm,
  };
}
