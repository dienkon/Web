import { dyeRanges } from '../science/indicatorAppearance';
import { galleryExtent } from '../science/gallerySaturation';
import { ironEquilibrium } from '../science/indicatorExperiments';
import { silverAmmoniaExtent } from '../science/silverAmmonia';
import type { ReactionProgram } from '../shared/programSchema';
import type { SubstanceContent, VesselState } from '../types/chemistry';
import type { ActiveKineticsState, Language } from '../store/useAppStore';
import { CHEMICAL_DATABASE } from '../data/chemicals';
import { computeMolarMass, applyProgramToLedger, programMaximumReactionMoles } from './ledger';
import { readComposition } from '../science/balance';
import { identifySpecies, sameMolecularFormula } from '../science/speciesIdentity';
import { bulkInventory } from '../science/reagentAvailability';
import { baritePrecipitationExtent } from '../science/baritePrecipitation';
import { magnesiumHydroxideExtent } from '../science/magnesiumHydroxidePrecipitation';
import { silverHalideProgramExtent } from '../science/silverChloridePrecipitation';
import { copperHydroxideExtent } from '../science/copperHydroxidePrecipitation';
import { ferricHydroxideExtent, ferricHydroxideDissolutionExtent, ferricChlorideAqueousState } from '../science/ferricHydroxidePrecipitation';
import { aluminumReactionExtent, aluminumAqueousState, isAluminumReaction } from '../science/aluminumHydroxideEquilibrium';
import { assessProgramConditions } from '../science/conditions';
import { cachedAqueousEquilibrium, aqueousModelFields } from '../science/aqueousEquilibrium';
import { DETERMINISTIC_PROGRAM_ALIASES } from '../science/reviewCatalog';
import { getProgramById } from '../vfx/programs/library';
import { FOAM_SURFACTANT } from './foamInventory';
import { sodiumReactionDuration } from '../science/sodiumWater';

const EXTRA_ALIASES: Record<string, string> = {
  cacl2_na2co3_precipitate: 'cacl2_na2co3', al_naoh: 'aloh3_naoh',
  burn_magnesium: 'mg_o2_burn', k2cr2o7_naoh_equilibrium: 'k2cr2o7_naoh',
  na2s2o3_hcl_turbidity: 'thiosulfate_acid_clock',
};
export function studioProgramForReaction(id: string) {
  return getProgramById(EXTRA_ALIASES[id] ?? DETERMINISTIC_PROGRAM_ALIASES[id] ?? id);
}

function molarMass(formula: string, declared?: number) {
  try { readComposition(formula); return computeMolarMass(formula); }
  catch {
    const known = CHEMICAL_DATABASE.find(item => sameMolecularFormula(item.formula, formula));
    const result = declared ?? known?.molarMass;
    if (!result || !Number.isFinite(result) || result <= 0) throw new Error(`Chưa có khối lượng mol xác định cho ${formula}.`);
    return result;
  }
}

/** Authored virtual specimen, not an experimentally validated lab procedure.
 * Normal aqueous demos assume 30 mL and density 1 g/mL. Concentrated acid
 * specimens have explicit stock water instead of an arbitrary 30 mL dilution. */
export function createStudioSample(program: ReactionProgram, shell: VesselState, variant?: 'oxygen_foam', automaticStocks = false): VesselState {
  if (program.chemistry.representation === 'emission') throw new Error('Phát xạ ngọn lửa dùng mẫu màu trên đèn.');
  if (variant && program.id !== 'h2o2_mno2') throw new Error('Biến thể bọt chỉ dành cho mẫu O2 đã khai báo.');
  const concentrated = ['cu_hno3_conc', 'cu_conc_h2so4', 'kcl_conc_h2so4', 'water_into_h2so4', 'h2so4_dilution'].includes(program.id);
  const dilution = automaticStocks && (program.id === 'water_into_h2so4' || program.id === 'h2so4_dilution');
  const aluminumSpecimen = isAluminumReaction(program.id);
  // Keep enough solvent for a clear dilute limewater stock and a separate acid.
  const extent = automaticStocks && program.id === 'fecl3_kscn' ? .00005
    : automaticStocks && program.id === 'hcl_caoh2' ? .0002 : program.id === 'cuso4_hydration' ? 0.01 : dilution ? .003 : concentrated ? 0.01 : aluminumSpecimen ? 0.0001 : program.id === 'iodine_clock' ? 0.0005 : 0.001;
  const contents: SubstanceContent[] = [];
  for (const species of program.chemistry.species.filter(item => item.role !== 'product')) {
    if (program.chemistry.representation === 'indicator' && ['In_basic', 'HIn_acidic', 'In_blue'].includes(species.formula)) continue;
    // Water in the clock equation is the solvent pool, not a separate bottle
    // of four moles of water. The automatic director transfers solvent with
    // each finite aqueous stock solution.
    if (program.id === 'iodine_clock' && species.formula === 'H2O') continue;
    const indicator = ['Phenolphthalein', 'Methyl_Orange', 'Bromothymol_Blue'].includes(species.formula);
    // The copper demonstration adds genuinely excess ammonia (2 M in the
    // authored 30 mL specimen), rather than assuming 4 equivalents clears gel.
    // Use finite carrier and catalyst stocks large enough to survive transfer,
    // evaporation and product dilution throughout these virtual demonstrations.
    const moles = program.id === 'cu_hno3_conc' && species.formula.startsWith('HNO3') ? 0.09
      // In a 250 mL beaker the nominal film is shallower than the rigid
      // grains' contact margin. Keep a finite liquid pool through conversion.
      : program.id === 'kcl_conc_h2so4' && species.formula === 'H2SO4' ? 0.08
      : program.id === 'boron_methanol_green_flame' && species.formula === 'CH3OH' ? 0.15
      : program.id === 'elephant_toothpaste_3d' && species.formula === 'SDS' ? .0006
      : program.id === 'elephant_toothpaste_3d' && species.formula === 'H2O2' ? .014
      : program.id === 'carbon_snake_sucrose' && species.role === 'catalyst' ? 0.01
      : program.id === 'al_i2_water_catalyst' && species.role === 'catalyst' ? 0.005
      : program.id === 'iodine_clock' && species.formula === 'KIO3' ? 0.001
      : program.id === 'agcl_nh3' && species.formula === 'NH3' ? 0.024
      : program.id === 'cuso4_nh3' && species.formula === 'NH3' ? 0.06
      : program.id === 'ethanol_na_sandbox' && species.formula === 'C2H5OH' ? 0.25
      : automaticStocks && dyeRanges[program.id]
        ? indicator ? species.formula === 'Phenolphthalein' ? 1e-7 : 1e-8 : 4e-5
      : indicator ? 1e-7 : species.role === 'reactant' || program.chemistry.representation === 'indicator' ? species.coeff * extent : 1e-5;
    if (!Number.isFinite(moles) || moles <= 0) throw new Error('Lượng mẫu không hợp lệ.');
    let formula = program.id === 'fe_cl2_burn' && species.formula === 'Fe' ? 'Fe (wire)'
      : program.id === 'cuso4_hydration' && species.formula === 'CuSO4' ? 'CuSO4 (solid)' : species.formula;
    if (concentrated && ['HNO3', 'H2SO4'].some(acid => sameMolecularFormula(acid, formula))) {
      if (identifySpecies(formula).concentration !== 'concentrated') formula += ' (conc)';
    }
    else if (['cu_hno3_dil', 'cu_hno3_dilute', 'zn_h2so4_dilute'].includes(program.id)
      && ['HNO3', 'H2SO4'].some(acid => sameMolecularFormula(acid, formula))) formula += ' (dil)';
    contents.push({ formula, phase: species.phase, moles, initialMoles: moles,
      mass_g: moles * molarMass(species.formula, species.molarMass_g_mol) });
  }
  const extraBase = program.id === 'aloh3_naoh' ? extent : program.id === 'alcl3_naoh_excess' ? 2 * extent
    : program.id === 'al2so43_naoh_excess' ? 4 * extent : 0;
  if (extraBase > 0) {
    const base = contents.find(c => sameMolecularFormula(c.formula, 'NaOH'))!;
    base.moles += extraBase; base.initialMoles = base.moles; base.mass_g = base.moles * molarMass('NaOH');
  }
  const catalyst = program.chemistry.conditions?.catalyst;
  if (catalyst && !contents.some(item => sameMolecularFormula(item.formula, catalyst))) {
    contents.push({ formula: catalyst, phase: 's', moles: 1e-5, mass_g: 1e-5 * molarMass(catalyst) });
  }
  const addWater = (mass_g: number) => {
    if (mass_g <= 0) return;
    const existing = contents.find(item => sameMolecularFormula(item.formula, 'H2O') && item.phase === 'l');
    if (existing) { existing.mass_g += mass_g; existing.moles += mass_g / molarMass('H2O'); existing.initialMoles = existing.moles; }
    else contents.push({ formula: 'H2O', phase: 'l', mass_g, moles: mass_g / molarMass('H2O') });
  };
  if (variant === 'oxygen_foam') contents.push({ formula: FOAM_SURFACTANT, phase: 'aq',
    mass_g: 0.2, moles: 0.2 / molarMass(FOAM_SURFACTANT) });
  if (concentrated) for (const acid of contents.filter(item => item.formula.includes('(conc)'))) {
    const fraction = sameMolecularFormula(acid.formula, 'HNO3') ? 0.68 : 0.98;
    addWater(acid.mass_g * (1 / fraction - 1));
  }
  else if (contents.some(item => item.phase === 'aq') || program.id.endsWith('_dissolution') || program.id === 'glycerol_cuoh2_complex'
    || program.id === 'na_h2o' || program.id === 'k_h2o' || program.id === 'li_h2o'
    || program.id === 'ca_h2o' || program.id === 'cao_h2o_slaking' || program.id === 'cac2_h2o' || program.id === 'p2o5_water_hiss') {
    const fluidMass = contents.filter(item => item.phase === 'l' || item.phase === 'aq').reduce((sum, item) => sum + item.mass_g, 0);
    if (fluidMass >= 30) throw new Error('Mẫu vượt ngân sách dung môi của ví dụ.');
    addWater((program.id.startsWith('chemical_garden_') ? 110 : 30) - fluidMass);
  }
  // The one H2O on each side of the equation represents solvent. Reserve a
  // bulk water bath separately from the carrier in the concentrated stock.
  if (dilution) addWater(30 - extent * molarMass('H2O'));
  const liquid = contents.filter(item => item.phase === 'l' || item.phase === 'aq');
  const fluidMass = liquid.reduce((sum, item) => sum + item.mass_g, 0);
  const density = concentrated ? contents.some(item => sameMolecularFormula(item.formula, 'HNO3')) ? 1.41 : 1.84 : 1;
  const volume_ml = dilution ? 30 + (fluidMass - 30) / density : fluidMass / density;
  if (volume_ml > shell.capacity_ml) throw new Error('Dụng cụ không đủ sức chứa mẫu.');
  for (const item of contents) if (item.phase === 'aq') item.concentration_M = item.moles / (volume_ml / 1000);
  const equilibrium = cachedAqueousEquilibrium(contents, volume_ml);
  const ferric = program.id === 'feoh3_hcl' ? ferricChlorideAqueousState(contents, volume_ml, 25) : null;
  const aluminum = aluminumSpecimen ? aluminumAqueousState(contents, volume_ml, 25) : null;
  const initialPrecipitate = program.id === 'feoh3_hcl' ? contents.find(c => c.formula === 'Fe(OH)3' && c.phase === 's')
    : program.id === 'aloh3_naoh' ? contents.find(c => c.formula === 'Al(OH)3' && c.phase === 's') : undefined;
  const metalPh = ferric?.ph ?? aluminum?.ph;
  return { ...shell, studioProgramId: program.id, studioSpecimenVariant: variant, contents,
    ignitedProgramId: undefined,
    programHeatApplied_J: 0,
    substances: [...new Set(contents.map(item => item.formula))], mass_g: contents.reduce((sum, item) => sum + item.mass_g, 0),
    volume_ml, volume: volume_ml / shell.capacity_ml, density_g_ml: volume_ml > 0 ? density : undefined,
    temperature_c: 25, ph: equilibrium?.ph ?? 7, ...aqueousModelFields(equilibrium),
    ...(metalPh !== undefined ? { ph: metalPh, phModel: 'ideal_aqueous_25c' as const, phReferenceTemperature_c: 25 } : {}),
    liquidColor: program.chemistry.species.find(item => item.role !== 'product' && item.phase === 'aq' && item.colorHex)?.colorHex ?? '#f8fafc',
    hasGas: false, isBoiling: false, hasPrecipitate: !!initialPrecipitate, precipitateAmount_g: initialPrecipitate?.mass_g ?? 0, foam_ml: 0,
    ...(initialPrecipitate ? { precipitateSubstance: initialPrecipitate.formula, precipitateColor: program.id === 'feoh3_hcl' ? '#9a3412' : '#ffffff',
      precipitateMorphology: program.id === 'feoh3_hcl' ? 'FLOC' as const : 'GEL' as const } : {}),
    isSealed: contents.some(item => item.phase === 'g') || program.chemistry.conditions?.sealed === true,
    escapedGas_g: {}, evaporated_ml: 0,
  };
}

export function planStudioProgram(program: ReactionProgram, vessel: VesselState, language: Language) {
  const reactionContents = bulkInventory(vessel.contents);
  if ((program.chemistry.ionPair && galleryExtent(program, reactionContents, vessel.volume_ml) === 0)
    || (['cacl2_na2so4', 'cacl2_cuso4'].includes(program.id)
      && programMaximumReactionMoles(program, vessel, reactionContents) <= 1e-12)) {
    return { unmet: [language === 'vi' ? 'Tích ion chưa vượt Ksp trong mô hình lý tưởng ở 25 °C.'
      : 'The ion product does not exceed Ksp in the ideal 25 °C model.'], kinetics: null };
  }
  if (program.id === 'fecl3_kscn') {
    const iron = ironEquilibrium(vessel);
    if (iron && iron.delta <= 0) return { unmet: [language === 'vi'
      ? 'Pha loãng làm giảm lượng phức ở cân bằng.' : 'Dilution favours dissociation of the complex.'], kinetics: null };
  }
  const aluminumLimit = aluminumReactionExtent(program.id, reactionContents, vessel.volume_ml, vessel.temperature_c);
  if (aluminumLimit !== undefined && !(aluminumLimit !== null && aluminumLimit > 1e-12)) {
    return { unmet: [language === 'vi' ? aluminumLimit === null ? 'Mô hình hiện tại chưa hỗ trợ hỗn hợp nhôm này.'
      : 'Không có lượng phản ứng nhôm mới ở điều kiện hiện tại.'
      : aluminumLimit === null ? 'The current aluminum model does not support this mixture.' : 'No new aluminum reaction extent is available under the current conditions.'], kinetics: null };
  }
  if (program.id === 'agcl_nh3' && !silverAmmoniaExtent(reactionContents)) {
    return { unmet: [language === 'vi' ? 'Không còn AgCl có thể tan thêm ở điều kiện này.'
      : 'No further AgCl dissolution under these conditions.'], kinetics: null };
  }
  if (program.id === 'feoh3_hcl' && !((ferricHydroxideDissolutionExtent(reactionContents, vessel.volume_ml, vessel.temperature_c) ?? 0) > 0)) {
    return { unmet: [language === 'vi' ? 'Mẫu chưa có lượng hòa tan Fe(OH)₃ được hỗ trợ ở điều kiện hiện tại.'
      : 'No supported ferric hydroxide dissolution extent is available under the current conditions.'], kinetics: null };
  }
  if (program.id === 'fecl3_naoh' && ferricHydroxideExtent(reactionContents, vessel.volume_ml, vessel.temperature_c) === 0) {
    return { unmet: [language === 'vi' ? 'Dung dịch chưa quá bão hòa Fe(OH)₃ theo mô hình hiện tại.'
      : 'The solution is not supersaturated with Fe(OH)₃ in the current model.'], kinetics: null };
  }
  if (program.id === 'cuso4_naoh' && copperHydroxideExtent(reactionContents, vessel.volume_ml, vessel.temperature_c) === 0) {
    return { unmet: [language === 'vi' ? 'Dung dịch chưa quá bão hòa Cu(OH)₂ theo mô hình hiện tại.'
      : 'The solution is not supersaturated with Cu(OH)₂ in the current model.'], kinetics: null };
  }
  if (silverHalideProgramExtent(program.id, reactionContents, vessel.volume_ml, vessel.temperature_c) === 0) {
    return { unmet: [language === 'vi' ? 'Dung dịch chưa quá bão hòa bạc halide theo mô hình hiện tại.'
      : 'The solution is not supersaturated with silver halide in the current model.'], kinetics: null };
  }
  if (program.id === 'mgcl2_naoh' && magnesiumHydroxideExtent(reactionContents, vessel.volume_ml, vessel.temperature_c) === 0) {
    return { unmet: [language === 'vi' ? 'Dung dịch chưa quá bão hòa Mg(OH)₂ theo mô hình hiện tại.'
      : 'The solution is not supersaturated with Mg(OH)₂ in the current model.'], kinetics: null };
  }
  if (program.id === 'bacl2_na2so4' && baritePrecipitationExtent(reactionContents, vessel.volume_ml, vessel.temperature_c) === 0) {
    return { unmet: [language === 'vi' ? 'Dung dịch chưa quá bão hòa BaSO₄ ở nhiệt độ hiện tại theo mô hình nồng độ lý tưởng.'
      : 'The solution is not supersaturated with BaSO₄ at its current temperature in the ideal concentration model.'], kinetics: null };
  }
  if (!vessel.contents.some(item => item.moles > 1e-12)) return { unmet: ['Mẫu đã hết lượng chất để phản ứng.'], kinetics: null };
  const assessment = assessProgramConditions(program, vessel.contents, { temperature_c: vessel.temperature_c,
    ignitedProgramId: vessel.ignitedProgramId,
    volume_ml: vessel.volume_ml, pH: vessel.ph, isHeated: vessel.temperature_c > 25, isSealed: vessel.isSealed ?? false, requireInventory: true });
  if (!assessment.ready) return { unmet: assessment.unmet, kinetics: null };
  const end = applyProgramToLedger(program, vessel, 1);
  const kinetics: ActiveKineticsState = {
    vesselId: vessel.id, reactionId: program.id, progress: 0,
    duration: program.id === 'na_h2o' ? sodiumReactionDuration(vessel)
      : program.chemistry.kinetics.model === 'heat_activated' ? 2 * program.chemistry.kinetics.halfTime_s
      : program.visual.duration_s || 5,
    startTime: Date.now(), reactionName: language === 'vi' ? program.explain.observation_vi : program.explain.observation_en,
    equation: program.chemistry.equation, initialLiquidColor: vessel.liquidColor ?? '#f8fafc',
    targetLiquidColor: end.liquidColor ?? vessel.liquidColor ?? '#f8fafc', hasGas: end.hasGas ?? false,
    gasColor: end.gasColor, hasPrecipitate: end.hasPrecipitate ?? false, precipitateColor: end.precipitateColor,
    precipitateSubstance: end.precipitateSubstance, precipitateMorphology: end.precipitateMorphology,
    targetTemp: end.temperature_c ?? vessel.temperature_c, dissolvingReactants: [],
    timeWarp: program.visual.timeWarp, program, initialVesselBaseline: vessel,
  };
  return { unmet: [], kinetics };
}
