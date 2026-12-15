import { bulkMoles } from '../science/benchObservation';
import { findChemical } from '../data/chemicals';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { pourContactRemaining } from '../science/pourContactActivity';
import type { VesselState } from '../types/chemistry';
import type { VesselVisualChannels } from './visualChannels';
import {
  getEquationVisualProfile,
  type EquationPlumeStyle,
  type EquationEffervescenceStyle,
  type EquationAcousticStyle,
  type EquationGlintHabit,
} from './equationVisualProfiles';

export interface KineticsOpticalInput {
  reactionId?: string;
  progress: number;
  precipitateColor?: string;
}

export type PlumeRibbonStyle = EquationPlumeStyle;

export type EffervescenceStyle = EquationEffervescenceStyle;

export type ReactionAcousticStyle = EquationAcousticStyle;

export type CrystalGlintHabit = EquationGlintHabit;

export interface SubstanceOpticalSignature {
  channels: Partial<VesselVisualChannels>;
  plumeRibbons: {
    active: boolean;
    color: string;
    secondaryColor: string;
    intensity: number;
    swirlSpeed: number;
    style: PlumeRibbonStyle;
  };
  crystalGlint: {
    active: boolean;
    color: string;
    density: number;
    flutterSpeed: number;
    habit: CrystalGlintHabit;
  };
  surfaceEffervescence: {
    active: boolean;
    style: EffervescenceStyle;
    bubbleColor: string;
    intensity: number;
    haloTint: string;
  };
  bottomLeaching: {
    active: boolean;
    color: string;
    secondaryColor: string;
    intensity: number;
    riseSpeed: number;
  };
  phaseInterface: {
    active: boolean;
    mode: 'forming' | 'homogenizing' | 'clearing';
    topTint: string;
    shimmerIntensity: number;
  };
  meniscusOxidation: {
    active: boolean;
    color: string;
    intensity: number;
  };
  thermalMist: {
    mode: 'none' | 'exothermic_haze' | 'endothermic_chill';
    intensity: number;
    dewCoverage: number;
    frostCoverage: number;
  };
}

const AMBER_LIGHT_SENSITIVE_FORMULAS = new Set([
  'AgNO3',
  'HNO3',
  'I2',
  'KMnO4',
  'H2O2',
  'Br2',
  'KI',
  'FeCl3',
  'AgBr',
  'AgI',
]);

const HIGH_SCHLIEREN_SOLUTES = new Set([
  'H2SO4',
  'NaOH',
  'KOH',
  'CaO',
  'NH4NO3',
  'HNO3',
  'HCl',
  'CaCl2',
  'NH3',
]);

const COLORLESS_BRINE_SOLUTES = new Set([
  'NaCl',
  'KCl',
  'Na2CO3',
  'NaHCO3',
  'C6H12O6',
  'C12H22O11',
  'MgSO4',
  'Al2(SO4)3',
  'Pb(NO3)2',
  'AgNO3',
  'BaCl2',
  'NH4Cl',
  'Na2S2O3',
  'KSCN',
]);

const STRONG_BASES = new Set(['NaOH', 'KOH', 'Ba(OH)2', 'Ca(OH)2', 'NH3', 'Na2CO3', 'K2CO3']);
const STRONG_ACIDS = new Set(['HCl', 'H2SO4', 'HNO3', 'HBr', 'HI', 'H3PO4', 'CH3COOH', 'H2C2O4']);
const INDICATORS = new Set([
  'Phenolphthalein',
  'Methyl_Orange',
  'Bromothymol_Blue',
  'Litmus',
  'UniversalIndicator',
]);

/** Light-sensitive stock reagents are stored and dispensed from amber glass bottles in real laboratories. */
export function isAmberReagentBottle(formula: string): boolean {
  const base = identifySpecies(formula).formula;
  return AMBER_LIGHT_SENSITIVE_FORMULAS.has(base) || AMBER_LIGHT_SENSITIVE_FORMULAS.has(formula);
}

function hasFormula(vessel: Pick<VesselState, 'contents' | 'substances'>, formula: string, phase?: string): boolean {
  const target = identifySpecies(formula).formula;
  if (vessel.contents.some(c => {
    if (!(c.moles > 1e-10 || c.mass_g > 1e-7)) return false;
    if (phase && c.phase !== phase) return false;
    return sameMolecularFormula(c.formula, target);
  })) {
    return true;
  }
  if (!phase && vessel.substances.some(s => sameMolecularFormula(s, target))) {
    return true;
  }
  return false;
}

function hasAnyFormula(vessel: Pick<VesselState, 'contents' | 'substances'>, set: ReadonlySet<string>, phase?: string): boolean {
  for (const f of set) {
    if (hasFormula(vessel, f, phase)) return true;
  }
  return false;
}

function solidMassOf(vessel: Pick<VesselState, 'contents'>, formula: string): number {
  const target = identifySpecies(formula).formula;
  let total = 0;
  for (const c of vessel.contents) {
    if (c.phase === 's' && c.location !== 'filter' && c.mass_g > 0 && sameMolecularFormula(c.formula, target)) {
      total += c.mass_g;
    }
  }
  return total;
}

function indicatorColorForPh(indicator: string, ph: number): string {
  if (indicator === 'Phenolphthalein') {
    if (ph >= 9.6) return '#ec4899';
    if (ph >= 8.2) return '#f472b6';
    return '#f8fafc';
  }
  if (indicator === 'Methyl_Orange') {
    if (ph <= 3.1) return '#ef4444';
    if (ph <= 4.4) return '#f97316';
    return '#facc15';
  }
  if (indicator === 'Bromothymol_Blue') {
    if (ph <= 6.0) return '#facc15';
    if (ph <= 7.6) return '#10b981';
    return '#2563eb';
  }
  if (indicator === 'Litmus') {
    if (ph < 5.5) return '#ef4444';
    if (ph > 8.0) return '#2563eb';
    return '#9333ea';
  }
  if (indicator === 'UniversalIndicator') {
    if (ph < 3) return '#dc2626';
    if (ph < 5) return '#f97316';
    if (ph < 6.5) return '#eab308';
    if (ph < 7.8) return '#16a34a';
    if (ph < 9.5) return '#0ea5e9';
    if (ph < 11.5) return '#2563eb';
    return '#7e22ce';
  }
  return '#f8fafc';
}

/**
 * Resolves the instantaneous optical plume color right at the reagent contact jet.
 * Even when a colourless reagent (e.g., KSCN, NaOH, KI, NH3) hits a reactive receiver,
 * real-world chemistry immediately blooms the nascent product color at the entry stream!
 */
export function resolveContactPlumeColor(
  incomingFormula: string,
  existingVessel: Pick<VesselState, 'contents' | 'substances' | 'ph' | 'liquidColor'>,
  fallbackIncomingColor?: string,
): string | undefined {
  const incomingBase = identifySpecies(incomingFormula).formula;
  const chemDef = findChemical(incomingFormula);
  const baseFallback = fallbackIncomingColor || chemDef?.color;

  // 1. Iron(III) + Thiocyanate -> immediate blood-red Fe(SCN)2+ plume
  if (
    (incomingBase === 'KSCN' && (hasFormula(existingVessel, 'FeCl3') || hasFormula(existingVessel, 'Fe2(SO4)3') || hasFormula(existingVessel, 'Fe(NO3)3'))) ||
    ((incomingBase === 'FeCl3' || incomingBase === 'Fe2(SO4)3' || incomingBase === 'Fe(NO3)3') && hasFormula(existingVessel, 'KSCN'))
  ) {
    return '#881337';
  }

  // 2. Prussian Blue: Fe(III) + K4[Fe(CN)6] -> deep Berlin blue cloud
  if (
    (incomingBase === 'K4[Fe(CN)6]' && (hasFormula(existingVessel, 'FeCl3') || hasFormula(existingVessel, 'Fe(NO3)3'))) ||
    ((incomingBase === 'FeCl3' || incomingBase === 'Fe(NO3)3') && hasFormula(existingVessel, 'K4[Fe(CN)6]'))
  ) {
    return '#0c4a6e';
  }

  // 3. Copper(II) + K4[Fe(CN)6] -> reddish-brown Cu2[Fe(CN)6] gel cloud
  if (
    (incomingBase === 'K4[Fe(CN)6]' && (hasFormula(existingVessel, 'CuSO4') || hasFormula(existingVessel, 'CuCl2') || hasFormula(existingVessel, 'Cu(NO3)2'))) ||
    ((incomingBase === 'CuSO4' || incomingBase === 'CuCl2') && hasFormula(existingVessel, 'K4[Fe(CN)6]'))
  ) {
    return '#7c2d12';
  }

  // 4. Iodine + Starch -> instant midnight indigo-black amylose complex bloom
  if (
    (incomingBase === 'I2' && hasFormula(existingVessel, 'Starch')) ||
    (incomingBase === 'Starch' && hasFormula(existingVessel, 'I2'))
  ) {
    return '#1e1b4b';
  }

  // 5. Lead(II) + Iodide -> brilliant canary-gold PbI2 cloud right at jet contact
  if (
    (incomingBase === 'KI' && hasFormula(existingVessel, 'Pb(NO3)2')) ||
    (incomingBase === 'Pb(NO3)2' && (hasFormula(existingVessel, 'KI') || hasFormula(existingVessel, 'NaI')))
  ) {
    return '#facc15';
  }

  // 6. Silver(I) + Chromate -> brick-red Ag2CrO4 burst
  if (
    (incomingBase === 'AgNO3' && (hasFormula(existingVessel, 'K2CrO4') || hasFormula(existingVessel, 'Na2CrO4'))) ||
    ((incomingBase === 'K2CrO4' || incomingBase === 'Na2CrO4') && hasFormula(existingVessel, 'AgNO3'))
  ) {
    return '#991b1b';
  }

  // 7. Silver(I) + Iodide -> pale yellow curdy AgI cloud
  if (
    (incomingBase === 'AgNO3' && (hasFormula(existingVessel, 'KI') || hasFormula(existingVessel, 'NaI'))) ||
    ((incomingBase === 'KI' || incomingBase === 'NaI') && hasFormula(existingVessel, 'AgNO3'))
  ) {
    return '#fef08a';
  }

  // 8. Copper(II) + NH3 -> deep royal sapphire [Cu(NH3)4]2+ bloom
  if (
    (incomingBase === 'NH3' && (hasFormula(existingVessel, 'CuSO4') || hasFormula(existingVessel, 'CuCl2') || hasFormula(existingVessel, 'Cu(NO3)2') || hasFormula(existingVessel, 'Cu(OH)2'))) ||
    ((incomingBase === 'CuSO4' || incomingBase === 'CuCl2') && hasFormula(existingVessel, 'NH3'))
  ) {
    return '#1d4ed8';
  }

  // 9. Copper(II) + Strong Alkali -> azure sky-blue Cu(OH)2 gel ribbons
  if (
    (STRONG_BASES.has(incomingBase) && incomingBase !== 'NH3' && (hasFormula(existingVessel, 'CuSO4') || hasFormula(existingVessel, 'CuCl2') || hasFormula(existingVessel, 'Cu(NO3)2'))) ||
    ((incomingBase === 'CuSO4' || incomingBase === 'CuCl2') && hasAnyFormula(existingVessel, STRONG_BASES))
  ) {
    return '#38bdf8';
  }

  // 10. Iron(III) + Alkali -> rust-orange Fe(OH)3 floc plume
  if (
    (STRONG_BASES.has(incomingBase) && (hasFormula(existingVessel, 'FeCl3') || hasFormula(existingVessel, 'Fe2(SO4)3') || hasFormula(existingVessel, 'Fe(NO3)3'))) ||
    ((incomingBase === 'FeCl3' || incomingBase === 'Fe2(SO4)3') && hasAnyFormula(existingVessel, STRONG_BASES))
  ) {
    return '#9a3412';
  }

  // 11. Iron(II) + Alkali -> sage-green Fe(OH)2 floc cloud
  if (
    (STRONG_BASES.has(incomingBase) && (hasFormula(existingVessel, 'FeSO4') || hasFormula(existingVessel, 'FeCl2'))) ||
    ((incomingBase === 'FeSO4' || incomingBase === 'FeCl2') && hasAnyFormula(existingVessel, STRONG_BASES))
  ) {
    return '#65a30d';
  }

  // 12. Nickel(II) + Alkali -> apple-green Ni(OH)2 gel cloud
  if (
    (STRONG_BASES.has(incomingBase) && (hasFormula(existingVessel, 'NiSO4') || hasFormula(existingVessel, 'NiCl2'))) ||
    ((incomingBase === 'NiSO4' || incomingBase === 'NiCl2') && hasAnyFormula(existingVessel, STRONG_BASES))
  ) {
    return '#4ade80';
  }

  // 13. Cobalt(II) + Alkali -> rose-pink Co(OH)2 cloud
  if (
    (STRONG_BASES.has(incomingBase) && hasFormula(existingVessel, 'CoCl2')) ||
    (incomingBase === 'CoCl2' && hasAnyFormula(existingVessel, STRONG_BASES))
  ) {
    return '#f472b6';
  }

  // 14. Dichromate <-> Chromate pH shift
  if (STRONG_BASES.has(incomingBase) && (hasFormula(existingVessel, 'K2Cr2O7') || hasFormula(existingVessel, 'Na2Cr2O7'))) {
    return '#facc15';
  }
  if (STRONG_ACIDS.has(incomingBase) && (hasFormula(existingVessel, 'K2CrO4') || hasFormula(existingVessel, 'Na2CrO4'))) {
    return '#ea580c';
  }

  // 15. Indicators hitting acidic/basic vessels, or acid/base hitting indicator vessels
  if (INDICATORS.has(incomingFormula) || INDICATORS.has(incomingBase)) {
    const key = INDICATORS.has(incomingFormula) ? incomingFormula : incomingBase;
    return indicatorColorForPh(key, existingVessel.ph ?? 7);
  }
  for (const ind of INDICATORS) {
    if (hasFormula(existingVessel, ind)) {
      if (STRONG_BASES.has(incomingBase)) {
        return indicatorColorForPh(ind, 12.5);
      }
      if (STRONG_ACIDS.has(incomingBase)) {
        return indicatorColorForPh(ind, 1.5);
      }
    }
  }

  // 16. Permanganate redox decolorization jet (reducing agent into KMnO4 -> pale rose/clear plume)
  if (
    (incomingBase === 'H2C2O4' || incomingBase === 'FeSO4' || incomingBase === 'H2O2' || incomingBase === 'Na2SO3') &&
    hasFormula(existingVessel, 'KMnO4')
  ) {
    return '#f9a8d4';
  }

  // 17. Sulfide black precipitate cloud (Cu2+ / Pb2+ / Ag+ + Na2S / H2S)
  if (
    (incomingBase === 'Na2S' || incomingBase === 'H2S') &&
    (hasFormula(existingVessel, 'CuSO4') || hasFormula(existingVessel, 'Pb(NO3)2') || hasFormula(existingVessel, 'AgNO3'))
  ) {
    return '#18181b';
  }

  // 18. Turnbull's Blue: Fe(II) + K3[Fe(CN)6] -> deep Berlin blue burst
  if (
    (incomingBase === 'K3[Fe(CN)6]' && (hasFormula(existingVessel, 'FeSO4') || hasFormula(existingVessel, 'FeCl2'))) ||
    ((incomingBase === 'FeSO4' || incomingBase === 'FeCl2') && hasFormula(existingVessel, 'K3[Fe(CN)6]'))
  ) {
    return '#1d4ed8';
  }

  // 19. Cobalt(II) + HCl -> electric cobalt-blue [CoCl4]2- halochromic plume
  if (
    (incomingBase === 'HCl' && hasFormula(existingVessel, 'CoCl2')) ||
    (incomingBase === 'CoCl2' && hasFormula(existingVessel, 'HCl'))
  ) {
    return '#1d4ed8';
  }

  // 20. Nickel(II) + NH3 -> violet-blue [Ni(NH3)6]2+ complex plume
  if (
    (incomingBase === 'NH3' && (hasFormula(existingVessel, 'NiSO4') || hasFormula(existingVessel, 'NiCl2'))) ||
    ((incomingBase === 'NiSO4' || incomingBase === 'NiCl2') && hasFormula(existingVessel, 'NH3'))
  ) {
    return '#4338ca';
  }

  // 21. Chromate + Ba2+/Pb2+ -> vivid chrome-yellow BaCrO4/PbCrO4 pigment bloom
  if (
    ((incomingBase === 'K2CrO4' || incomingBase === 'Na2CrO4') && (hasFormula(existingVessel, 'BaCl2') || hasFormula(existingVessel, 'Pb(NO3)2'))) ||
    ((incomingBase === 'BaCl2' || incomingBase === 'Pb(NO3)2') && (hasFormula(existingVessel, 'K2CrO4') || hasFormula(existingVessel, 'Na2CrO4')))
  ) {
    return '#facc15';
  }

  // 22. Dichromate + FeSO4 / Ethanol -> deep emerald-teal Cr3+ reduction plume
  if (
    ((incomingBase === 'FeSO4' || incomingBase === 'C2H5OH') && hasFormula(existingVessel, 'K2Cr2O7')) ||
    (incomingBase === 'K2Cr2O7' && (hasFormula(existingVessel, 'FeSO4') || hasFormula(existingVessel, 'C2H5OH')))
  ) {
    return '#059669';
  }

  // 23. Copper(II) + KI -> mahogany-amber I2 + cream CuI redox plume
  if (
    (incomingBase === 'KI' && (hasFormula(existingVessel, 'CuSO4') || hasFormula(existingVessel, 'CuCl2'))) ||
    ((incomingBase === 'CuSO4' || incomingBase === 'CuCl2') && hasFormula(existingVessel, 'KI'))
  ) {
    return '#92400e';
  }

  // 24. Bismuth(III) + KI -> dark velvet BiI3 precipitate plume
  if (
    (incomingBase === 'KI' && hasFormula(existingVessel, 'Bi(NO3)3')) ||
    (incomingBase === 'Bi(NO3)3' && hasFormula(existingVessel, 'KI'))
  ) {
    return '#292524';
  }

  // 25. Iodine + Thiosulfate -> snapping clear decolorization jet
  if (
    (incomingBase === 'Na2S2O3' && hasFormula(existingVessel, 'I2')) ||
    (incomingBase === 'I2' && hasFormula(existingVessel, 'Na2S2O3'))
  ) {
    return '#f8fafc';
  }

  // 26. Phenol / Aniline + Bromine -> snowy-white tribromo burst
  if (
    (incomingBase === 'Br2' && (hasFormula(existingVessel, 'C6H5OH') || hasFormula(existingVessel, 'C6H5NH2'))) ||
    ((incomingBase === 'C6H5OH' || incomingBase === 'C6H5NH2') && hasFormula(existingVessel, 'Br2'))
  ) {
    return '#ffffff';
  }

  // 27. Glycerol / Glucose + Cu(OH)2 -> royal sapphire polyol complex
  if (
    ((incomingBase === 'C3H8O3' || incomingBase === 'C6H12O6') && hasFormula(existingVessel, 'Cu(OH)2')) ||
    (incomingBase === 'Cu(OH)2' && (hasFormula(existingVessel, 'C3H8O3') || hasFormula(existingVessel, 'C6H12O6')))
  ) {
    return '#1d4ed8';
  }

  // 28. Silver(I) + Bromide -> pale cream AgBr curdy cloud
  if (
    (incomingBase === 'AgNO3' && (hasFormula(existingVessel, 'KBr') || hasFormula(existingVessel, 'NaBr'))) ||
    ((incomingBase === 'KBr' || incomingBase === 'NaBr') && hasFormula(existingVessel, 'AgNO3'))
  ) {
    return '#fef9c3';
  }

  return baseFallback;
}

/**
 * Pure read-only optical signature extractor for a live vessel.
 * Drives GPU visual channels (Schlieren, Tyndall, wavefronts, frost/dew, photodarkening)
 * and lightweight 3D micro-VFX overlays without mutating conserved chemistry state.
 */
export function computeSubstanceOpticalSignature(
  vessel: VesselState,
  kinetics?: KineticsOpticalInput,
  dissolvingMap?: Record<string, number>,
): SubstanceOpticalSignature {
  const rxId = (kinetics?.reactionId ?? vessel.lastReactionId ?? vessel.studioProgramId ?? '').toLowerCase();
  const eqProfile = getEquationVisualProfile(kinetics?.reactionId ?? vessel.lastReactionId ?? vessel.studioProgramId);
  const progress = kinetics ? Math.max(0, Math.min(1, kinetics.progress)) : 0;
  const isReacting = Boolean(kinetics && progress > 0 && progress < 0.995);
  const contactRemaining = pourContactRemaining(vessel.recentPourContact);
  const contactFactor = Math.max(0, Math.min(1, contactRemaining / 1.5));
  const hasLiquid = (vessel.volume_ml ?? 0) > 0.4;
  const ambient_c = vessel.environment?.temperature_c ?? 25;
  const temp_c = vessel.temperature_c ?? 25;
  const tempDelta = temp_c - ambient_c;
  const waveBell = isReacting ? Math.sin(Math.min(1, progress) * Math.PI) : 0;
  const eqDrive = Math.max(waveBell, contactFactor * 0.95);

  const channels: Partial<VesselVisualChannels> = {};

  // --- 1. SCHLIEREN DENSITY-GRADIENT SHIMMER ---
  let schlieren = 0;
  if (hasLiquid) {
    if (Math.abs(tempDelta) > 10) {
      schlieren = Math.max(schlieren, Math.min(0.75, (Math.abs(tempDelta) - 10) / 55));
    }
    if (contactFactor > 0.05) {
      if (hasFormula(vessel, 'H2SO4') && vessel.substances.some(s => /conc|đặc/i.test(s))) {
        schlieren = Math.max(schlieren, 0.88 * contactFactor);
      } else if (hasAnyFormula(vessel, HIGH_SCHLIEREN_SOLUTES)) {
        schlieren = Math.max(schlieren, 0.62 * contactFactor);
      } else {
        schlieren = Math.max(schlieren, 0.24 * contactFactor);
      }
    }
    const hasActiveDissolution = dissolvingMap && Object.values(dissolvingMap).some(f => f > 0.01 && f < 0.99);
    const hasSubmergedSolubleSolid = vessel.contents.some(c => {
      if (c.phase !== 's' || c.location === 'filter' || c.mass_g <= 1e-4) return false;
      const base = identifySpecies(c.formula).formula;
      return HIGH_SCHLIEREN_SOLUTES.has(base) || COLORLESS_BRINE_SOLUTES.has(base);
    });
    if (hasActiveDissolution || hasSubmergedSolubleSolid) {
      const strongEnthalpy = solidMassOf(vessel, 'NaOH') > 0 || solidMassOf(vessel, 'KOH') > 0
        || solidMassOf(vessel, 'CaO') > 0 || solidMassOf(vessel, 'NH4NO3') > 0;
      schlieren = Math.max(schlieren, strongEnthalpy ? 0.68 : 0.42);
    }
    if (eqProfile?.schlieren && eqDrive > 0.05) {
      schlieren = Math.max(schlieren, eqProfile.schlieren * Math.max(waveBell, contactFactor));
    }
  }
  channels.schlierenIntensity = schlieren;

  // --- 2. TYNDALL / RAYLEIGH COLLOIDAL OPALESCENCE ---
  let tyndall = 0;
  if (hasLiquid) {
    const precipSub = vessel.precipitateSubstance ? identifySpecies(vessel.precipitateSubstance).formula : '';
    const sulfurMass = solidMassOf(vessel, 'S');
    if (sulfurMass > 1e-6 || precipSub === 'S' || /na2s2o3|thiosulfate|sulfur/i.test(rxId)) {
      tyndall = Math.max(tyndall, 0.88);
    }
    if (solidMassOf(vessel, 'AgCl') > 1e-6 || solidMassOf(vessel, 'AgBr') > 1e-6 || precipSub === 'AgCl' || precipSub === 'AgBr') {
      tyndall = Math.max(tyndall, 0.56);
    }
    if (solidMassOf(vessel, 'BaSO4') > 1e-6 || precipSub === 'BaSO4') {
      tyndall = Math.max(tyndall, 0.48);
    }
    if (solidMassOf(vessel, 'Al(OH)3') > 1e-6 || solidMassOf(vessel, 'Zn(OH)2') > 1e-6 || precipSub === 'Al(OH)3' || precipSub === 'Zn(OH)2') {
      tyndall = Math.max(tyndall, 0.64);
    }
    if (solidMassOf(vessel, 'KFe[Fe(CN)6]') > 1e-6 || precipSub === 'KFe[Fe(CN)6]') {
      tyndall = Math.max(tyndall, 0.68);
    }
    if (solidMassOf(vessel, 'Fe(OH)3') > 1e-6 || solidMassOf(vessel, 'Cu(OH)2') > 1e-6) {
      tyndall = Math.max(tyndall, 0.42);
    }
    if (eqProfile?.tyndall && (isReacting || vessel.hasPrecipitate || contactFactor > 0.08)) {
      const ramp = isReacting ? Math.min(1, 0.25 + progress * 0.95) : 0.85;
      tyndall = Math.max(tyndall, eqProfile.tyndall * ramp);
    }
  }
  channels.tyndallOpalescence = tyndall;

  // --- 3. 3D SPATIAL REACTION WAVEFRONT & SWIRLING PLUME RIBBONS ---
  let waveProgress = 0;
  let waveColor = '#020617';
  let ribbonActive = false;
  let ribbonColor = vessel.recentPourContact?.color || vessel.liquidColor || '#38bdf8';
  let ribbonSecondary = vessel.liquidColor || '#ffffff';
  let ribbonIntensity = 0;
  let ribbonSwirl = 1.2;
  let ribbonStyle: PlumeRibbonStyle = 'none';

  if (hasLiquid && (isReacting || contactFactor > 0.08)) {
    if (/iodine_clock|kio3.*nahso3|landolt/i.test(rxId)) {
      // Sudden dark indigo-black wavefront sweeping through beaker near induction end
      if (progress > 0.55) {
        waveProgress = Math.min(0.98, (progress - 0.55) / 0.38);
        waveColor = '#0f172a';
      }
      if (waveProgress > 0.02 && waveProgress < 0.96) {
        ribbonActive = true;
        ribbonColor = '#1e1b4b';
        ribbonSecondary = '#0f172a';
        ribbonIntensity = 0.85 * Math.sin(waveProgress * Math.PI);
        ribbonSwirl = 2.4;
        ribbonStyle = 'redox_wave';
      }
    } else if (/fecl3.*kscn|kscn|thiocyanate/i.test(rxId) || (hasFormula(vessel, 'KSCN') && hasFormula(vessel, 'FeCl3'))) {
      const drive = Math.max(waveBell, contactFactor);
      waveProgress = isReacting ? Math.min(0.95, progress * 1.45) : Math.min(0.85, (1 - contactFactor) * 0.9);
      waveColor = '#7f1d1d';
      ribbonActive = drive > 0.08;
      ribbonColor = '#991b1b';
      ribbonSecondary = '#450a0a';
      ribbonIntensity = 0.88 * drive;
      ribbonSwirl = 1.85;
      ribbonStyle = 'complex_tendril';
    } else if (/cuso4.*nh3|copper_ammonia|tetraammine/i.test(rxId) || (hasFormula(vessel, 'NH3') && (hasFormula(vessel, 'CuSO4') || hasFormula(vessel, '[Cu(NH3)4]SO4')))) {
      const drive = Math.max(waveBell, contactFactor);
      const deepStage = !isReacting || progress >= 0.35;
      waveProgress = isReacting ? Math.min(0.95, progress * 1.25) : Math.min(0.85, (1 - contactFactor) * 0.85);
      waveColor = deepStage ? '#1d4ed8' : '#38bdf8';
      ribbonActive = drive > 0.08;
      ribbonColor = deepStage ? '#1d4ed8' : '#38bdf8';
      ribbonSecondary = '#60a5fa';
      ribbonIntensity = 0.82 * drive;
      ribbonSwirl = 1.65;
      ribbonStyle = 'complex_tendril';
    } else if (eqProfile && (eqProfile.wave || eqProfile.plume)) {
      // Dedicated per-equation handcrafted wavefront + volumetric swirling plume signature
      const copperOxide = rxId === 'glucose_cuoh2_hot' || rxId === 'glucose_complex_alkaline';
      const drive = copperOxide
        ? waveBell * Math.min(1, bulkMoles(vessel, 'Cu2O', 's') * 1e6 / vessel.volume_ml)
        : Math.max(waveBell, contactFactor);
      if (eqProfile.wave) {
        const onset = eqProfile.wave.onset ?? 0;
        if (isReacting) {
          const span = Math.max(0.08, 1 - onset);
          if (progress > onset) {
            waveProgress = Math.min(0.96, ((progress - onset) / span) * 1.15);
            waveColor = (eqProfile.wave.midColor && progress < onset + span * 0.45)
              ? eqProfile.wave.midColor
              : eqProfile.wave.color;
          }
        } else if (contactFactor > 0.08) {
          waveProgress = Math.min(0.85, (1 - contactFactor) * 0.9);
          waveColor = eqProfile.wave.color;
        }
      }
      if (eqProfile.plume && drive > 0.06) {
        ribbonActive = true;
        ribbonColor = eqProfile.plume.color;
        ribbonSecondary = eqProfile.plume.secondaryColor;
        ribbonIntensity = eqProfile.plume.intensity * drive;
        ribbonSwirl = eqProfile.plume.swirlSpeed;
        ribbonStyle = eqProfile.plume.style;
      }
    } else if (/kmno4|permanganate|oxalic/i.test(rxId)) {
      const drive = Math.max(waveBell, contactFactor);
      waveProgress = isReacting ? Math.min(0.96, progress * 1.15) : 0;
      waveColor = progress < 0.55 ? '#f472b6' : '#f8fafc';
      ribbonActive = drive > 0.1;
      ribbonColor = '#7e22ce';
      ribbonSecondary = '#f472b6';
      ribbonIntensity = 0.72 * drive;
      ribbonSwirl = 1.5;
      ribbonStyle = 'redox_wave';
    } else if (/cr2o7|chromate|dichromate/i.test(rxId)) {
      const drive = Math.max(waveBell, contactFactor);
      waveProgress = isReacting ? Math.min(0.95, progress * 1.35) : Math.min(0.8, (1 - contactFactor) * 0.85);
      waveColor = (vessel.ph ?? 7) > 7 ? '#facc15' : '#ea580c';
      ribbonActive = drive > 0.08;
      ribbonColor = waveColor;
      ribbonSecondary = (vessel.ph ?? 7) > 7 ? '#ea580c' : '#facc15';
      ribbonIntensity = 0.78 * drive;
      ribbonSwirl = 1.6;
      ribbonStyle = 'redox_wave';
    } else if (/pbi2|golden_rain|pbno3.*ki|ki.*pbno3/i.test(rxId) || (solidMassOf(vessel, 'PbI2') > 1e-6 && (isReacting || contactFactor > 0.1))) {
      const drive = Math.max(waveBell, contactFactor);
      waveProgress = isReacting ? Math.min(0.92, progress * 1.2) : Math.min(0.8, (1 - contactFactor) * 0.85);
      waveColor = '#facc15';
      ribbonActive = drive > 0.08;
      ribbonColor = '#facc15';
      ribbonSecondary = '#fef08a';
      ribbonIntensity = 0.84 * drive;
      ribbonSwirl = 1.4;
      ribbonStyle = 'precipitate_cloud';
    } else if (/cuso4.*naoh|fecl3.*naoh|agno3.*nacl|bacl2.*h2so4|al2so4.*naoh|precipitate/i.test(rxId)) {
      const drive = Math.max(waveBell, contactFactor);
      const pCol = vessel.precipitateColor || kinetics?.precipitateColor || '#f8fafc';
      ribbonActive = drive > 0.1;
      ribbonColor = pCol;
      ribbonSecondary = vessel.liquidColor || '#e2e8f0';
      ribbonIntensity = 0.68 * drive;
      ribbonSwirl = 1.3;
      ribbonStyle = 'precipitate_cloud';
    } else if (/cu_hno3|copper.*nitric/i.test(rxId)) {
      const drive = Math.max(waveBell, contactFactor);
      const isConc = /conc/i.test(rxId);
      waveProgress = isReacting ? Math.min(0.95, progress * 1.2) : 0;
      waveColor = isConc ? '#047857' : '#0284c7';
      ribbonActive = drive > 0.08;
      ribbonColor = waveColor;
      ribbonSecondary = isConc ? '#065f46' : '#38bdf8';
      ribbonIntensity = 0.74 * drive;
      ribbonSwirl = 1.5;
      ribbonStyle = 'redox_wave';
    } else if (hasAnyFormula(vessel, INDICATORS) && contactFactor > 0.08) {
      const bloomCol = vessel.recentPourContact?.color || vessel.liquidColor || '#ec4899';
      waveProgress = Math.min(0.9, (1 - contactFactor) * 0.95);
      waveColor = bloomCol;
      ribbonActive = true;
      ribbonColor = bloomCol;
      ribbonSecondary = vessel.liquidColor || '#f8fafc';
      ribbonIntensity = 0.76 * contactFactor;
      ribbonSwirl = 1.9;
      ribbonStyle = 'indicator_bloom';
    } else if (contactFactor > 0.12 && vessel.recentPourContact?.color) {
      // Any colored stock pouring into a different-colored solvent creates organic mixing plumes
      const incomingHex = vessel.recentPourContact.color.toLowerCase();
      const bulkHex = (vessel.liquidColor || '#f8fafc').toLowerCase();
      if (incomingHex !== bulkHex && incomingHex !== '#ffffff' && incomingHex !== '#f8fafc' && incomingHex !== '#e2f1fc') {
        ribbonActive = true;
        ribbonColor = incomingHex;
        ribbonSecondary = bulkHex;
        ribbonIntensity = 0.56 * contactFactor;
        ribbonSwirl = 1.6;
        ribbonStyle = 'indicator_bloom';
      }
    }
  }

  channels.reactionFrontWave = waveProgress;
  channels.reactionFrontColor = waveColor;

  // --- 4. PHOTODARKENING FOR SILVER HALIDES (AgCl, AgBr) ---
  if (solidMassOf(vessel, 'AgCl') > 1e-6 || solidMassOf(vessel, 'AgBr') > 1e-6) {
    channels.photodarkeningBoost = Math.max(0.42, eqProfile?.photodarkeningBoost ?? 0);
  } else if (eqProfile?.photodarkeningBoost && (isReacting || vessel.hasPrecipitate)) {
    channels.photodarkeningBoost = eqProfile.photodarkeningBoost;
  }

  // --- 5. HEADSPACE CONDENSATION FILM, WALL SUBLIMATE, BLACKBODY & SALT CRUST ---
  if (hasLiquid && temp_c >= 48) {
    channels.wallCondensationFilm = Math.min(0.85, (temp_c - 46) / 50);
  }
  if (eqProfile?.wallCondensation && (isReacting || temp_c >= 38)) {
    const condDrive = isReacting ? Math.min(1, 0.25 + progress * 0.85) : Math.min(1, (temp_c - 34) / 40);
    channels.wallCondensationFilm = Math.max(channels.wallCondensationFilm ?? 0, eqProfile.wallCondensation * condDrive);
  }
  if (eqProfile?.wallSublimate && (isReacting || temp_c >= 45)) {
    const subDrive = isReacting ? Math.min(1, 0.2 + progress * 0.9) : 0.65;
    channels.wallSublimateCoverage = eqProfile.wallSublimate.coverage * subDrive;
    channels.wallSublimateColor = eqProfile.wallSublimate.color;
  }
  if (eqProfile?.blackbody && isReacting) {
    channels.blackbodyGlow = eqProfile.blackbody.glow * Math.max(0.25, waveBell);
    channels.blackbodyColor = eqProfile.blackbody.color;
  }
  if (hasFormula(vessel, 'KMnO4') && hasLiquid) {
    channels.wallSaltCrustOpacity = 0.28;
    channels.wallSaltCrustColor = '#581c87';
  } else if (eqProfile?.wallStain && (isReacting || hasLiquid)) {
    const stainDrive = isReacting ? Math.min(1, 0.35 + progress * 0.65) : 0.55;
    channels.wallSaltCrustOpacity = eqProfile.wallStain.opacity * stainDrive;
    channels.wallSaltCrustColor = eqProfile.wallStain.color;
  }

  // --- 6. CRYSTALLINE GOLDEN RAIN, SILVER TREES & SILKY NEEDLE GLINTS ---
  const pbi2Mass = solidMassOf(vessel, 'PbI2');
  const agMass = solidMassOf(vessel, 'Ag');
  const naclPrecip = vessel.precipitateSubstance === 'NaCl' ? solidMassOf(vessel, 'NaCl') : 0;
  let crystalGlint: SubstanceOpticalSignature['crystalGlint'] = {
    active: false,
    color: '#fde047',
    density: 0,
    flutterSpeed: 1.0,
    habit: 'hex_plate',
  };
  if (hasLiquid && pbi2Mass > 1e-5) {
    const isCrystallinePlates = vessel.precipitateMorphology === 'CRYSTAL_PLATE' || temp_c >= 42 || /golden_rain|pbi2/i.test(rxId);
    crystalGlint = {
      active: true,
      color: '#fde047',
      density: Math.min(1, 0.45 + Math.sqrt(pbi2Mass) * 0.55) * (isCrystallinePlates ? 1.0 : 0.65),
      flutterSpeed: isCrystallinePlates ? 1.35 : 0.85,
      habit: 'hex_plate',
    };
  } else if (hasLiquid && agMass > 1e-5) {
    // Only crystalline Silver Trees (Cu+AgNO3, Zn+AgNO3) exhibit sparkling metallic needle glints.
    // Tollens silver mirror deposits a smooth glass film, while Mg/Al/Fe + AgNO3 form matte dark grey/mossy silver.
    const isTollens =
      vessel.precipitateMorphology?.toUpperCase() === 'SILVER_MIRROR' ||
      vessel.precipitateMorphology?.toUpperCase() === 'METALLIC_FILM' ||
      /tollens|silver_mirror|trang_bac/i.test(rxId) ||
      hasFormula(vessel, 'NH3');
    const isMatteHighOverpotentialAg = /mg_agno3|al_agno3|fe_agno3/i.test(rxId)
      || vessel.contents.some(c => c.formula === 'Ag' && /mg_agno3|al_agno3|fe_agno3/i.test(c.depositionReactionId ?? ''));
    if (!isTollens && !isMatteHighOverpotentialAg) {
      crystalGlint = {
        active: true,
        color: '#f8fafc',
        density: Math.min(0.82, 0.32 + Math.sqrt(agMass) * 0.48),
        flutterSpeed: 0.68,
        habit: 'silver_needle',
      };
    }
  } else if (hasLiquid && naclPrecip > 1e-4) {
    crystalGlint = {
      active: true,
      color: '#e0f2fe',
      density: Math.min(0.65, 0.3 + Math.sqrt(naclPrecip) * 0.35),
      flutterSpeed: 0.6,
      habit: 'hex_plate',
    };
  } else if (hasLiquid && eqProfile?.glint && (isReacting || vessel.hasPrecipitate)) {
    const glintRamp = isReacting ? Math.min(1, 0.25 + progress * 0.9) : 0.75;
    crystalGlint = {
      active: true,
      color: eqProfile.glint.color,
      density: eqProfile.glint.density * glintRamp,
      flutterSpeed: eqProfile.glint.flutterSpeed,
      habit: eqProfile.glint.habit,
    };
  }

  // --- 7. SURFACE-ANCHORED SOLID EFFERVESCENCE CURTAINS ---
  let effStyle: EffervescenceStyle = 'none';
  let effColor = '#f8fafc';
  let effIntensity = 0;
  let effHaloTint = '#ffffff';
  const hasGasFlux = Boolean(
    vessel.hasGas ||
    (vessel.gasFlux && Object.values(vessel.gasFlux.generated_mol_s).some(r => r > 1e-9)),
  );
  if (hasLiquid && (hasGasFlux || isReacting)) {
    if (eqProfile?.effervescence && (hasGasFlux || isReacting)) {
      effStyle = eqProfile.effervescence.style;
      effColor = eqProfile.effervescence.bubbleColor;
      effHaloTint = eqProfile.effervescence.haloTint;
      if (eqProfile.effervescence.delayedSurge && isReacting) {
        effIntensity = Math.min(1, eqProfile.effervescence.intensity * (0.25 + progress * 1.1));
      } else {
        effIntensity = Math.max(0.35, eqProfile.effervescence.intensity * (isReacting ? 1.0 - progress * 0.32 : 0.8));
      }
    } else if ((/mg_hcl|mg_h2so4|mg_acid/i.test(rxId) || (solidMassOf(vessel, 'Mg') > 1e-5 && hasAnyFormula(vessel, STRONG_ACIDS))) && (hasGasFlux || isReacting)) {
      effStyle = 'mg_violent';
      effColor = '#ffffff';
      effIntensity = Math.max(0.65, isReacting ? 1.0 - progress * 0.35 : 0.8);
      effHaloTint = '#f1f5f9';
    } else if ((/zn_hcl|zn_h2so4|zn_acid/i.test(rxId) || (solidMassOf(vessel, 'Zn') > 1e-5 && hasAnyFormula(vessel, STRONG_ACIDS))) && (hasGasFlux || isReacting)) {
      effStyle = 'zn_sparkle';
      effColor = '#f8fafc';
      effIntensity = Math.max(0.48, isReacting ? 0.82 - progress * 0.3 : 0.62);
      effHaloTint = '#e2e8f0';
    } else if ((/fe_hcl|fe_h2so4|fe_acid/i.test(rxId) || (solidMassOf(vessel, 'Fe') > 1e-5 && hasAnyFormula(vessel, STRONG_ACIDS))) && (hasGasFlux || isReacting)) {
      effStyle = 'fe_gentle';
      effColor = '#ecfccb';
      effIntensity = Math.max(0.32, isReacting ? 0.55 - progress * 0.2 : 0.42);
      effHaloTint = '#bef264';
    } else if ((/al_hcl|al_naoh|al_acid/i.test(rxId) || (solidMassOf(vessel, 'Al') > 1e-5 && (hasAnyFormula(vessel, STRONG_ACIDS) || hasAnyFormula(vessel, STRONG_BASES)))) && (hasGasFlux || isReacting)) {
      const surge = isReacting ? Math.min(1, 0.25 + progress * 1.15) : 0.72;
      effStyle = 'al_surge';
      effColor = '#ffffff';
      effIntensity = surge;
      effHaloTint = '#f8fafc';
    } else if ((/cu_hno3|cu_conc_h2so4/i.test(rxId) || (solidMassOf(vessel, 'Cu') > 1e-5 && hasFormula(vessel, 'HNO3'))) && (hasGasFlux || isReacting)) {
      const isConc = /conc/i.test(rxId) || vessel.substances.some(s => /hno3.*conc|hno3.*đặc/i.test(s));
      effStyle = 'cu_nitric';
      effColor = isConc ? '#b45309' : '#e0f2fe';
      effIntensity = isConc ? 0.86 : 0.55;
      effHaloTint = isConc ? '#059669' : '#38bdf8';
    } else if ((/caco3|na2co3|nahco3|carbonate/i.test(rxId) || (solidMassOf(vessel, 'CaCO3') > 1e-5 && hasAnyFormula(vessel, STRONG_ACIDS))) && (hasGasFlux || isReacting)) {
      effStyle = 'carbonate_froth';
      effColor = '#ffffff';
      effIntensity = Math.max(0.55, isReacting ? 0.9 - progress * 0.35 : 0.7);
      effHaloTint = '#f8fafc';
    } else if ((/h2o2|mno2|catalytic/i.test(rxId) || (solidMassOf(vessel, 'MnO2') > 1e-5 && hasFormula(vessel, 'H2O2'))) && (hasGasFlux || isReacting)) {
      effStyle = 'catalytic_o2';
      effColor = '#ffffff';
      effIntensity = Math.max(0.65, isReacting ? 0.95 - progress * 0.3 : 0.8);
      effHaloTint = '#e0f2fe';
    }
  }

  // --- 8. BOTTOM SOLID LEACHING PLUME, PHASE INTERFACE & MENISCUS AIR-OXIDATION ---
  const leachCfg = eqProfile?.bottomLeaching;
  const bottomLeaching = {
    active: Boolean(hasLiquid && leachCfg && (isReacting || contactFactor > 0.12)),
    color: leachCfg?.color ?? '#0284c7',
    secondaryColor: leachCfg?.secondaryColor ?? '#38bdf8',
    intensity: leachCfg ? leachCfg.intensity * Math.max(waveBell, contactFactor * 0.85) : 0,
    riseSpeed: leachCfg?.riseSpeed ?? 1.0,
  };

  const phaseCfg = eqProfile?.phaseInterface;
  const phaseDrive = !phaseCfg
    ? 0
    : phaseCfg.mode === 'forming'
      ? (isReacting ? Math.min(1, 0.2 + progress * 0.9) : 0.78)
      : (isReacting ? Math.max(0.08, 1 - progress * 0.92) : 0);
  const phaseInterface = {
    active: Boolean(hasLiquid && phaseCfg && phaseDrive > 0.08),
    mode: phaseCfg?.mode ?? ('forming' as const),
    topTint: phaseCfg?.topTint ?? '#fef9c3',
    shimmerIntensity: phaseCfg ? phaseCfg.shimmerIntensity * phaseDrive : 0,
  };

  const oxCfg = eqProfile?.meniscusOxidation;
  const hasAirSensitiveHydroxide =
    hasLiquid && !vessel.isSealed && (solidMassOf(vessel, 'Fe(OH)2') > 1e-6 || solidMassOf(vessel, 'Mn(OH)2') > 1e-6);
  const meniscusOxidation = {
    active: Boolean(
      hasLiquid &&
      !vessel.isSealed &&
      ((oxCfg && (isReacting || vessel.hasPrecipitate)) || hasAirSensitiveHydroxide),
    ),
    color: oxCfg?.color ?? (solidMassOf(vessel, 'Mn(OH)2') > 1e-6 ? '#78350f' : '#9a3412'),
    intensity: oxCfg
      ? oxCfg.intensity * (isReacting ? Math.min(1, 0.25 + progress * 0.85) : 0.82)
      : hasAirSensitiveHydroxide
        ? 0.68
        : 0,
  };

  // --- 9. EXOTHERMIC HEAT HAZE & ENDOTHERMIC CHILL / DEW / FROST ---
  let thermalMode: 'none' | 'exothermic_haze' | 'endothermic_chill' = 'none';
  let thermalIntensity = 0;
  let dewCoverage = 0;
  let frostCoverage = 0;

  if (temp_c <= 2.5) {
    thermalMode = 'endothermic_chill';
    frostCoverage = Math.max(0.22, Math.min(1.0, (3.0 - temp_c) / 14.0));
    dewCoverage = Math.min(0.85, frostCoverage * 0.9);
    thermalIntensity = Math.max(0.35, Math.min(0.95, (14 - temp_c) / 22));
  } else if (temp_c <= 15.0 && (tempDelta <= -4.5 || hasFormula(vessel, 'NH4NO3') || hasFormula(vessel, 'NH4Cl') || /endotherm/i.test(rxId) || eqProfile?.thermalHint === 'endothermic_chill')) {
    thermalMode = 'endothermic_chill';
    dewCoverage = Math.max(0.18, Math.min(0.82, (16.0 - temp_c) / 14.0));
    thermalIntensity = Math.max(0.2, Math.min(0.65, (16.0 - temp_c) / 18.0));
  } else if (hasLiquid && temp_c >= 52 && tempDelta >= 18) {
    thermalMode = 'exothermic_haze';
    thermalIntensity = Math.min(0.88, (temp_c - 48) / 48);
  } else if (hasLiquid && isReacting && eqProfile?.thermalHint === 'exothermic_haze' && temp_c >= 34) {
    thermalMode = 'exothermic_haze';
    thermalIntensity = Math.min(0.55, ((temp_c - 30) / 36) * Math.max(0.4, waveBell));
  }

  return {
    channels,
    plumeRibbons: {
      active: ribbonActive && ribbonIntensity > 0.04,
      color: ribbonColor,
      secondaryColor: ribbonSecondary,
      intensity: ribbonIntensity,
      swirlSpeed: ribbonSwirl,
      style: ribbonStyle,
    },
    crystalGlint,
    surfaceEffervescence: {
      active: effStyle !== 'none' && effIntensity > 0.05,
      style: effStyle,
      bubbleColor: effColor,
      intensity: effIntensity,
      haloTint: effHaloTint,
    },
    bottomLeaching,
    phaseInterface,
    meniscusOxidation,
    thermalMist: {
      mode: thermalMode,
      intensity: thermalIntensity,
      dewCoverage,
      frostCoverage,
    },
  };
}

/**
 * Selects the physically authentic sound texture for a reaction event.
 */
export function resolveReactionAcousticStyle(
  vessel: Pick<VesselState, 'contents' | 'substances'>,
  reactionId?: string,
  hasGas?: boolean,
  hasPrecipitate?: boolean,
): ReactionAcousticStyle {
  const eqProfile = getEquationVisualProfile(reactionId);
  if (eqProfile && eqProfile.acoustic !== 'none') {
    return eqProfile.acoustic;
  }
  const rx = (reactionId ?? '').toLowerCase();
  if (/mg_hcl|mg_h2so4|mg_acid/i.test(rx) || (hasGas && solidMassOf(vessel, 'Mg') > 1e-5)) {
    return 'vigorous_mg';
  }
  if (/h2o2|mno2|elephant/i.test(rx)) {
    return 'o2_catalytic';
  }
  if (/caco3|na2co3|nahco3|carbonate/i.test(rx)) {
    return 'co2_foam';
  }
  if (/h2so4.*water|water_into_conc|dilution/i.test(rx)) {
    return 'acid_dilution_hiss';
  }
  if (hasGas || /zn_hcl|fe_hcl|al_hcl|cu_hno3/i.test(rx)) {
    return 'fine_h2';
  }
  if (/fecl3.*kscn|cuso4.*nh3|iodine_clock|cr2o7|kmno4/i.test(rx)) {
    return 'complex_swirl';
  }
  if (hasPrecipitate || /precipitate|pbi2|agcl|baso4|cuoh2|feoh3/i.test(rx)) {
    return 'precipitate_bloom';
  }
  return 'none';
}
