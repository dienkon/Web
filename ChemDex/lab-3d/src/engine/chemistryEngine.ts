import { residualContact } from './residualContact';
import { ironEquilibrium, ironTint } from '../science/indicatorExperiments';
import { silverAmmoniaExtent } from '../science/silverAmmonia';
import { MixResult } from '../shared/schemas';
import { ChemicalDefinition, VesselState, SubstanceContent } from '../types/chemistry';
import { findChemical } from '../data/chemicals';
import { chemistryCache, getCanonicalReactionKey } from './chemistryCache';
import { identifySpecies, matchesReagent, sameMolecularFormula } from '../science/speciesIdentity';
import { availableInBulk, availableReagent, reagentPhase, bulkInventory } from '../science/reagentAvailability';
import { availableNativeReagent } from '../science/nativeReagentPhases';
import { hasOxidizingAcid } from '../science/conditions';
import { applyCopperAmmoniaLedger, COPPER_AMMONIA_EQUATION, copperAmmoniaColor } from './copperAmmoniaLedger';
import { copperAmmoniaEquilibrium } from '../science/copperAmmoniaEquilibrium';
import { applyThermalEnergy } from './thermalState';
import { computeMolarMass } from './ledger';
import { precipitateComponents, clearedPrecipitateTurbidity, canonicalPrecipitateFormation,
  explicitPrecipitateFormation, withPrecipitateFormationOrigins, withLegacyPrecipitateOrigins } from '../science/precipitateInventory';
import { getPrecipitateProfile } from '../simulation/core/SimulationConfig';
import { solveAqueousEquilibrium, aqueousModelFields } from '../science/aqueousEquilibrium';
import { solutionIndicatorColor } from '../science/indicatorAppearance';
import { aqueousBoilingPoint, relaxGeneratedWater, sampleHeatCapacity } from './thermalState';
import { H2O2_AQ_REACTION_DH_KJ, SODIUM_WATER_DH_KJ } from '../science/thermochemistry';
import { deriveStandardEnthalpy } from '../science/formationEnthalpy';
import { baritePrecipitationExtent } from '../science/baritePrecipitation';
import { silverChlorideExtent } from '../science/silverChloridePrecipitation';
import { copperHydroxideExtent } from '../science/copperHydroxidePrecipitation';
import { ferricHydroxideExtent, ferricChlorideAqueousState, ferricHydroxideDissolutionExtent } from '../science/ferricHydroxidePrecipitation';
import { aluminumReactionExtent, aluminumReactionEnthalpy_J_mol, aluminumAqueousState } from '../science/aluminumHydroxideEquilibrium';
import { partitionDryStock } from '../physical/stockLiquidContact';
import { appendMetalDeposit } from '../science/metalDeposition';
import { releaseUnsupportedMetalDeposits } from '../science/metalSurfaceAppearance';
import { allocateStockConsumption } from '../physical/stockConsumption';

export interface DeterministicReaction {
  equilibriumOnly?: boolean; // Inventory is handled by a finite phase/speciation solver.
  id: string;
  reactants: string[]; // required formulas (or canonical keys)
  optionalAdditions?: string[]; // e.g. Phenolphthalein
  requiresHeating?: boolean;
  minTemp_c?: number;
  
  equation: string;
  ionic_equation?: string;
  reactionType_en: string;
  reactionType_vi: string;
  
  summary_en: string;
  summary_vi: string;
  observable_en: string;
  observable_vi: string;
  
  // Stoichiometry: reactant formula -> coefficient
  stoichiometry: Record<string, number>;
  // Products: formula -> { coeff: number, state: 'aq' | 's' | 'g' | 'l' }
  products: Record<string, { coeff: number; state: 'aq' | 's' | 'g' | 'l' }>;
  
  // Thermal properties: kJ per mol of reaction extent, as written.
  deltaH_kJ: number; 
  
  // Visual outcome
  resultingLiquidColor?: string;
  resultingPh?: number | ((isBasic: boolean, excessRatio: number) => number);
  
  hasPrecipitate?: boolean;
  precipitateColor?: string;
  precipitateFormula?: string;
  
  hasGas?: boolean;
  gasColor?: string;
  gasFormula?: string;
  
  isBoiling?: boolean;
  isDangerous?: boolean;
  safetyNotes_en?: string;
  safetyNotes_vi?: string;
}

// Canonical matching helper with exact token equality to prevent false positives (e.g. NaOH matching Na + H2O)
function normalizeFormulaToken(formula: string): string {
  return identifySpecies(formula).formula.toLowerCase();
}

export function chemicalFormulaMatches(substance: string, required: string): boolean {
  return matchesReagent(substance, required);
}

function matchesReactants(substances: string[], required: string[]): boolean {
  // Special case for solid CuSO4 dehydration: must not have excess bulk water
  if (required.length === 1 && required[0] === 'CuSO4') {
    if (substances.some(s => normalizeFormulaToken(s) === 'h2o')) return false;
  }

  return required.every(req => substances.some(sub => chemicalFormulaMatches(sub, req)));
}

function aluminateNative(sulfate: boolean): DeterministicReaction {
  const id = sulfate ? 'al2so43_naoh_aluminate' : 'alcl3_naoh_aluminate';
  return { id, reactants: [sulfate ? 'Al2(SO4)3' : 'AlCl3', 'NaOH'],
    equation: sulfate ? 'Al₂(SO₄)₃ + 8NaOH → 2Na[Al(OH)₄] + 3Na₂SO₄' : 'AlCl₃ + 4NaOH → Na[Al(OH)₄] + 3NaCl',
    ionic_equation: 'Al³⁺(aq) + 4OH⁻(aq) → [Al(OH)₄]⁻(aq)',
    reactionType_en: 'Aluminate formation in excess base', reactionType_vi: 'Tạo aluminate trong kiềm dư',
    summary_en: 'Sufficient excess hydroxide favors dissolved aluminate; quantity follows aqueous speciation.',
    summary_vi: 'Kiềm đủ dư ưu tiên aluminate hòa tan; lượng tạo thành được giới hạn bởi cân bằng dung dịch.',
    observable_en: 'No new gel or gas is imposed on a sample that is not supersaturated.',
    observable_vi: 'Không tự tạo keo hoặc khí trong mẫu chưa quá bão hòa.',
    stoichiometry: { [sulfate ? 'Al2(SO4)3' : 'AlCl3']: 1, NaOH: sulfate ? 8 : 4 },
    products: { 'Na[Al(OH)4]': { coeff: sulfate ? 2 : 1, state: 'aq' },
      [sulfate ? 'Na2SO4' : 'NaCl']: { coeff: 3, state: 'aq' } },
    deltaH_kJ: aluminumReactionEnthalpy_J_mol(id, 25)! / 1000,
    resultingLiquidColor: '#f8fafc', hasPrecipitate: false, hasGas: false, isDangerous: false };
}

export const DETERMINISTIC_REACTIONS: DeterministicReaction[] = [
  // 1. HCl + NaOH (Acid-Base Neutralization)
  {
    id: 'hcl_naoh_neutralization',
    reactants: ['HCl', 'NaOH'],
    equation: 'HCl + NaOH → NaCl + H₂O',
    ionic_equation: 'H⁺(aq) + OH⁻(aq) → H₂O(l)',
    reactionType_en: 'Acid-Base Neutralization (Exothermic)',
    reactionType_vi: 'Phản ứng trung hòa Axit - Bazơ (Tỏa nhiệt)',
    summary_en: 'Neutralization of strong acid (HCl) by strong base (NaOH) forming sodium chloride salt and water.',
    summary_vi: 'Phản ứng trung hòa giữa axit mạnh (HCl) và bazơ mạnh (NaOH) tạo muối natri clorua và nước.',
    observable_en: 'The vessel becomes distinctly warm to the touch. If phenolphthalein is present, the pink color discharges immediately to clear.',
    observable_vi: 'Cốc nghiệm ấm lên rõ rệt do tỏa nhiệt. Nếu có phenolphtalein, màu hồng biến mất hoàn toàn trở lại không màu.',
    stoichiometry: { 'HCl': 1, 'NaOH': 1 },
    products: { 'NaCl': { coeff: 1, state: 'aq' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -57.1,
    resultingPh: 7.0,
    resultingLiquidColor: '#f8fafc',
    hasPrecipitate: false,
    hasGas: false,
    isDangerous: false
  },

  // 2. H2SO4 + 2NaOH (Diprotic Neutralization)
  {
    id: 'h2so4_naoh_neutralization',
    reactants: ['H2SO4', 'NaOH'],
    equation: 'H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O',
    ionic_equation: '2H⁺ + 2OH⁻ → 2H₂O',
    reactionType_en: 'Acid-Base Neutralization',
    reactionType_vi: 'Phản ứng trung hòa Axit - Bazơ',
    summary_en: 'Exothermic neutralization of sulfuric acid by sodium hydroxide forming sodium sulfate.',
    summary_vi: 'Phản ứng trung hòa tỏa nhiệt giữa axit sunfuric và natri hiđroxit tạo muối natri sunfat.',
    observable_en: 'Noticeable heat release with solution temperature rising to around 45°C-55°C.',
    observable_vi: 'Tỏa nhiệt mạnh, nhiệt độ dung dịch tăng lên khoảng 45°C - 55°C.',
    stoichiometry: { 'H2SO4': 1, 'NaOH': 2 },
    products: { 'Na2SO4': { coeff: 1, state: 'aq' }, 'H2O': { coeff: 2, state: 'l' } },
    deltaH_kJ: -114.2,
    resultingPh: 7.0,
    resultingLiquidColor: '#f8fafc',
    hasPrecipitate: false,
    hasGas: false,
    isDangerous: false
  },

  // 3. BaCl2 + H2SO4 (White Precipitate)
  {
    id: 'bacl2_h2so4_precipitate',
    reactants: ['BaCl2', 'H2SO4'],
    equation: 'BaCl₂ + H₂SO₄ → BaSO₄↓ + 2HCl',
    ionic_equation: 'Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s)↓',
    reactionType_en: 'Precipitation Reaction',
    reactionType_vi: 'Phản ứng tạo kết tủa',
    summary_en: 'Formation of insoluble heavy white barium sulfate precipitate.',
    summary_vi: 'Tạo thành kết tủa trắng mịn bari sunfat không tan trong axit mạnh.',
    observable_en: 'Instantaneous formation of a dense, milky-white precipitate of BaSO4 that settles slowly.',
    observable_vi: 'Xuất hiện ngay lập tức kết tủa màu trắng đục của BaSO4, lắng dần xuống đáy cốc.',
    stoichiometry: { 'BaCl2': 1, 'H2SO4': 1 },
    products: { 'BaSO4': { coeff: 1, state: 's' }, 'HCl': { coeff: 2, state: 'aq' } },
    deltaH_kJ: -19.0,
    resultingPh: 1.5,
    hasPrecipitate: true,
    precipitateColor: '#ffffff',
    precipitateFormula: 'BaSO4',
    hasGas: false,
    isDangerous: false
  },

  // 3b. BaCl2 + Na2SO4 (Law of Conservation of Mass)
  {
    id: 'bacl2_na2so4_conservation',
    reactants: ['BaCl2', 'Na2SO4'],
    equation: 'BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl',
    ionic_equation: 'Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s)↓',
    reactionType_en: 'Precipitation / Law of Conservation of Mass',
    reactionType_vi: 'Phản ứng tạo kết tủa / Kiểm chứng Định luật Bảo toàn Khối lượng',
    summary_en: 'Double displacement between barium chloride and sodium sulfate creating dense white BaSO4 precipitate while total mass remains strictly invariant.',
    summary_vi: 'Ion Ba²⁺ kết hợp với ion SO₄²⁻ tạo kết tủa trắng BaSO₄.',
    observable_en: 'Instant dense milky-white precipitate of BaSO4 forms. When carried out on the digital balance, the display confirms mass remains strictly constant (m1 = m2).',
    observable_vi: 'Dung dịch vẩn đục. Các hạt BaSO₄ màu trắng lắng dần xuống đáy bình. Nếu không có vật chất thoát ra ngoài, tổng khối lượng được bảo toàn.',
    stoichiometry: { 'BaCl2': 1, 'Na2SO4': 1 },
    products: { 'BaSO4': { coeff: 1, state: 's' }, 'NaCl': { coeff: 2, state: 'aq' } },
    deltaH_kJ: -24.0,
    resultingPh: 7.0,
    hasPrecipitate: true,
    precipitateColor: '#ffffff',
    precipitateFormula: 'BaSO4',
    hasGas: false,
    isDangerous: false
  },

  // 4. AgNO3 + NaCl (Curdy White Precipitate)
  {
    id: 'agno3_nacl_precipitate',
    reactants: ['AgNO3', 'NaCl'],
    equation: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃',
    ionic_equation: 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s)↓',
    reactionType_en: 'Precipitation (Halide Test)',
    reactionType_vi: 'Phản ứng tạo kết tủa (Nhận biết ion Cl-)',
    summary_en: 'Classic analytical test for chloride ion yielding insoluble silver chloride.',
    summary_vi: 'Phản ứng kinh điển nhận biết ion clorua tạo kết tủa trắng bạc clorua.',
    observable_en: 'Instant white curdy precipitate of silver chloride (AgCl) forms upon mixing.',
    observable_vi: 'Xuất hiện kết tủa trắng dạng vón (dạng nhũ tương) của AgCl.',
    stoichiometry: { 'AgNO3': 1, 'NaCl': 1 },
    products: { 'AgCl': { coeff: 1, state: 's' }, 'NaNO3': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -65.5,
    resultingPh: 6.5,
    hasPrecipitate: true,
    precipitateColor: '#f1f5f9',
    precipitateFormula: 'AgCl',
    hasGas: false,
    isDangerous: false
  },

  // 5. 2KI + Pb(NO3)2 -> PbI2 (Golden Rain)
  {
    id: 'golden_rain_pbi2',
    reactants: ['KI', 'Pb(NO3)2'],
    equation: '2KI + Pb(NO₃)₂ → PbI₂↓ + 2KNO₃',
    ionic_equation: 'Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)↓',
    reactionType_en: 'Precipitation ("Golden Rain")',
    reactionType_vi: 'Phản ứng tạo kết tủa ("Mưa Vàng")',
    summary_en: 'Formation of brilliant golden-yellow crystalline lead(II) iodide precipitate.',
    summary_vi: 'Tạo PbI2 vàng; hòa tan đủ trong nước nóng rồi làm nguội để quan sát tinh thể mưa vàng.',
    observable_en: 'Spectacular bright yellow precipitate fills the solution instantly and glistens.',
    observable_vi: 'Trộn lạnh tạo kết tủa vàng mịn. Mưa phiến tinh thể nhỏ xuất hiện khi dung dịch nóng đủ bão hòa nguội dần.',
    stoichiometry: { 'KI': 2, 'Pb(NO3)2': 1 },
    products: { 'PbI2': { coeff: 1, state: 's' }, 'KNO3': { coeff: 2, state: 'aq' } },
    deltaH_kJ: -62.8,
    resultingPh: 6.0,
    hasPrecipitate: true,
    precipitateColor: '#facc15',
    precipitateFormula: 'PbI2',
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: true,
    safetyNotes_en: 'Lead compounds are toxic. Collect waste in heavy metal disposal container.',
    safetyNotes_vi: 'Hợp chất chì độc hại. Thu gom chất thải vào bình chứa kim loại nặng chuyên dụng.'
  },

  // 6. CuSO4 + 2NaOH -> Cu(OH)2 (Gelatinous Blue Precipitate)
  {
    id: 'cuso4_naoh_precipitate',
    reactants: ['CuSO4', 'NaOH'],
    equation: 'CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄',
    ionic_equation: 'Cu²⁺(aq) + 2OH⁻(aq) → Cu(OH)₂(s)↓',
    reactionType_en: 'Precipitation Reaction',
    reactionType_vi: 'Phản ứng tạo kết tủa bazơ không tan',
    summary_en: 'Reaction between copper(II) sulfate and base creating gelatinous sky-blue copper(II) hydroxide.',
    summary_vi: 'Phản ứng tạo kết tủa đồng(II) hiđroxit màu xanh lam dạng keo nhầy.',
    observable_en: 'Vivid royal blue solution immediately transforms into a gelatinous sky-blue precipitate suspended in liquid.',
    observable_vi: 'Dung dịch màu xanh lam chuyển thành kết tủa màu xanh da trời dạng bông keo nhầy.',
    stoichiometry: { 'CuSO4': 1, 'NaOH': 2 },
    products: { 'Cu(OH)2': { coeff: 1, state: 's' }, 'Na2SO4': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -45.0,
    resultingPh: 8.5,
    hasPrecipitate: true,
    precipitateColor: '#38bdf8',
    precipitateFormula: 'Cu(OH)2',
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  // 7. Fe + CuSO4 -> FeSO4 + Cu (Single Displacement)
  {
    id: 'fe_cuso4_displacement',
    reactants: ['Fe', 'CuSO4'],
    equation: 'Fe + CuSO₄ → FeSO₄ + Cu↓',
    ionic_equation: 'Fe(s) + Cu²⁺(aq) → Fe²⁺(aq) + Cu(s)↓',
    reactionType_en: 'Single Displacement (Redox)',
    reactionType_vi: 'Phản ứng thế kim loại (Oxi hóa - Khử)',
    summary_en: 'More reactive iron reduces copper ions, depositing reddish metallic copper on iron while solution turns pale green.',
    summary_vi: 'Sắt đẩy đồng ra khỏi dung dịch muối, kim loại đồng màu đỏ bám ngoài thanh sắt, dung dịch nhạt dần sang xanh lục nhạt.',
    observable_en: 'Reddish-brown copper metal coats the iron filings; the deep blue color of the solution gradually fades to pale light green (FeSO4).',
    observable_vi: 'Lớp kim loại màu đỏ bám quanh bột sắt; màu xanh lam đậm của dung dịch nhạt dần sang màu xanh rêu nhạt của FeSO4.',
    stoichiometry: { 'Fe': 1, 'CuSO4': 1 },
    products: { 'FeSO4': { coeff: 1, state: 'aq' }, 'Cu': { coeff: 1, state: 's' } },
    deltaH_kJ: -152.0,
    resultingPh: 4.8,
    hasPrecipitate: true,
    precipitateColor: '#b45309',
    precipitateFormula: 'Cu',
    resultingLiquidColor: '#bbf7d0',
    hasGas: false,
    isDangerous: false
  },

  // 8. CaCO3 + 2HCl -> CaCl2 + CO2 + H2O (Effervescence)
  {
    id: 'caco3_hcl_gas',
    reactants: ['CaCO3', 'HCl'],
    equation: 'CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O',
    ionic_equation: 'CaCO₃(s) + 2H⁺(aq) → Ca²⁺(aq) + CO₂(g)↑ + H₂O(l)',
    reactionType_en: 'Gas Evolution Reaction',
    reactionType_vi: 'Phản ứng sinh khí (Sủi bọt mạnh)',
    summary_en: 'Reaction of calcium carbonate with hydrochloric acid causing vigorous bubbling of carbon dioxide gas.',
    summary_vi: 'Canxi cacbonat phản ứng với axit clohiđric giải phóng khí cacbonic (CO2) sủi bọt mạnh mẽ.',
    observable_en: 'Rapid effervescence with continuous stream of CO2 bubbles rising through the solution. Solid dissolves.',
    observable_vi: 'Hiện tượng sủi bọt khí mãnh liệt, các bọt khí CO2 không màu bay lên liên tục, đá vôi tan dần.',
    stoichiometry: { 'CaCO3': 1, 'HCl': 2 },
    products: { 'CaCl2': { coeff: 1, state: 'aq' }, 'CO2': { coeff: 1, state: 'g' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -15.0,
    resultingPh: 5.5,
    resultingLiquidColor: '#f8fafc',
    hasGas: true,
    gasColor: '#cbd5e1',
    gasFormula: 'CO2',
    isBoiling: true,
    isDangerous: false
  },

  // 9. Zn + 2HCl -> ZnCl2 + H2 (Hydrogen Gas Evolution)
  {
    id: 'zn_hcl_gas',
    reactants: ['Zn', 'HCl'],
    equation: 'Zn + 2HCl → ZnCl₂ + H₂↑',
    ionic_equation: 'Zn(s) + 2H⁺(aq) → Zn²⁺(aq) + H₂(g)↑',
    reactionType_en: 'Single Displacement / Hydrogen Gas Generation',
    reactionType_vi: 'Phản ứng điều chế khí Hiđro trong phòng thí nghiệm',
    summary_en: 'Zinc reacts with hydrochloric acid displacing hydrogen gas as visible effervescence.',
    summary_vi: 'Kẽm tác dụng với axit clohiđric sinh khí hiđro bay lên với bọt khí sủi nhanh.',
    observable_en: 'Vigorous bubbling and stream of tiny colorless hydrogen gas bubbles; zinc granules dissolve; test tube warms up.',
    observable_vi: 'Bọt khí không màu (H2) thoát ra nhanh quanh bề mặt hạt kẽm, tỏa nhiệt làm ấm bình nghiệm.',
    stoichiometry: { 'Zn': 1, 'HCl': 2 },
    products: { 'ZnCl2': { coeff: 1, state: 'aq' }, 'H2': { coeff: 1, state: 'g' } },
    deltaH_kJ: -153.0,
    resultingPh: 5.0,
    resultingLiquidColor: '#f1f5f9',
    hasGas: true,
    gasColor: '#ffffff',
    gasFormula: 'H2',
    isBoiling: true,
    isDangerous: true,
    safetyNotes_en: 'Hydrogen gas is highly flammable. Keep away from open Bunsen burner flames.',
    safetyNotes_vi: 'Khí hiđro rất dễ cháy nổ khi trộn lẫn với oxy. Tránh xa ngọn lửa đèn cồn.'
  },

  // 10. Mg + 2HCl -> MgCl2 + H2 (Energetic Hydrogen Generation)
  {
    id: 'mg_hcl_gas',
    reactants: ['Mg', 'HCl'],
    equation: 'Mg + 2HCl → MgCl₂ + H₂↑',
    ionic_equation: 'Mg(s) + 2H⁺(aq) → Mg²⁺(aq) + H₂(g)↑',
    reactionType_en: 'Vigorous Displacement',
    reactionType_vi: 'Phản ứng thế tỏa nhiệt mãnh liệt',
    summary_en: 'Extremely fast and exothermic reaction of magnesium ribbon with acid.',
    summary_vi: 'Dải magiê phản ứng cực kỳ nhanh và sủi bọt cuồn cuộn với axit HCl.',
    observable_en: 'Violent fizzing and rapid release of hot H2 gas. Magnesium ribbon darts across liquid surface and dissolves within seconds.',
    observable_vi: 'Sủi bọt khí cực mạnh, tỏa nhiều nhiệt, dải magiê di chuyển nhanh trên mặt nước và tan biến trong vài giây.',
    stoichiometry: { 'Mg': 1, 'HCl': 2 },
    products: { 'MgCl2': { coeff: 1, state: 'aq' }, 'H2': { coeff: 1, state: 'g' } },
    deltaH_kJ: -466.8,
    resultingPh: 6.0,
    resultingLiquidColor: '#f8fafc',
    hasGas: true,
    gasColor: '#ffffff',
    gasFormula: 'H2',
    isBoiling: true,
    isDangerous: true,
    safetyNotes_en: 'Extremely exothermic. Solution can reach near boiling point quickly.',
    safetyNotes_vi: 'Phản ứng tỏa nhiệt rất mạnh. Dung dịch có thể nóng ran gần sôi.'
  },

  // 11. 2H2O2 -> 2H2O + O2 (MnO2 catalyzed)
  {
    id: 'h2o2_mno2_decomposition',
    reactants: ['H2O2', 'MnO2'],
    equation: '2H₂O₂ ⎯⎯MnO₂⎯→ 2H₂O + O₂↑',
    reactionType_en: 'Catalytic Decomposition',
    reactionType_vi: 'Phản ứng phân hủy có xúc tác (Điều chế Oxi)',
    summary_en: 'Manganese dioxide catalytically accelerates the decomposition of hydrogen peroxide into water and hot oxygen gas.',
    summary_vi: 'MnO2 xúc tác phân hủy H2O2 thành nước và O2; tốc độ phụ thuộc điều kiện mẫu.',
    observable_en: 'Colorless oxygen bubbles evolve and the sample warms. Persistent foam requires a stabilizer; boiling is not automatic.',
    observable_vi: 'Sinh bọt khí O2 không màu và tỏa nhiệt. Bọt bền cần chất giữ bọt; mẫu không mặc định sôi hoặc bốc hơi trắng.',
    stoichiometry: { 'H2O2': 2, 'MnO2': 0 },
    products: { 'H2O': { coeff: 2, state: 'l' }, 'O2': { coeff: 1, state: 'g' } },
    deltaH_kJ: H2O2_AQ_REACTION_DH_KJ,
    resultingPh: 7.0,
    hasGas: true,
    gasColor: '#e2e8f0',
    gasFormula: 'O2',
    isBoiling: false,
    hasPrecipitate: false,
    isDangerous: false
  },

  // 12. NH3 + HCl -> NH4Cl (Dense White Smoke)
  {
    id: 'nh3_hcl_fumes',
    reactants: ['NH3(g)', 'HCl(g)'],
    equation: 'NH₃(g) + HCl(g) → NH₄Cl(s)',
    reactionType_en: 'Combination / Gas Fumes',
    reactionType_vi: 'Phản ứng hóa hợp tạo khói trắng',
    summary_en: 'Vapors of ammonia and hydrogen chloride meet to form fine airborne crystals of ammonium chloride (dense white smoke).',
    summary_vi: 'Hơi amoniac gặp hơi axit clohiđric tạo các hạt tinh thể muối amoni clorua lơ lửng như làn khói trắng dày đặc.',
    observable_en: 'A dramatic plume of thick white smoke immediately billows above the container mouth.',
    observable_vi: 'Một luồng khói trắng đục cuồn cuộn bốc lên ngay miệng bình thí nghiệm.',
    stoichiometry: { 'NH3': 1, 'HCl': 1 },
    products: { 'NH4Cl': { coeff: 1, state: 's' } },
    deltaH_kJ: -176.0,
    resultingPh: 5.5,
    hasGas: true,
    gasColor: '#ffffff',
    gasFormula: 'NH4Cl (smoke)',
    hasPrecipitate: true,
    precipitateColor: '#ffffff',
    precipitateFormula: 'NH4Cl',
    isDangerous: false
  },

  // 13. Na2CO3 + 2HCl -> 2NaCl + CO2 + H2O
  {
    id: 'na2co3_hcl_gas',
    reactants: ['Na2CO3', 'HCl'],
    equation: 'Na₂CO₃ + 2HCl → 2NaCl + CO₂↑ + H₂O',
    ionic_equation: 'CO₃²⁻(aq) + 2H⁺(aq) → CO₂(g)↑ + H₂O(l)',
    reactionType_en: 'Carbonate-Acid Reaction',
    reactionType_vi: 'Phản ứng muối cacbonat với axit',
    summary_en: 'Instant fizzing as sodium carbonate reacts with hydrochloric acid generating carbon dioxide.',
    summary_vi: 'Phản ứng sủi bọt khí CO2 không màu diễn ra ngay tức khắc.',
    observable_en: 'Sudden bubbling of gas that dies down once the acid is neutralized.',
    observable_vi: 'Sủi bọt khí mạnh mẽ, dung dịch trong suốt không màu.',
    stoichiometry: { 'Na2CO3': 1, 'HCl': 2 },
    products: { 'NaCl': { coeff: 2, state: 'aq' }, 'CO2': { coeff: 1, state: 'g' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -27.0,
    resultingPh: 7.0,
    hasGas: true,
    gasColor: '#f1f5f9',
    gasFormula: 'CO2',
    isDangerous: false
  },

  // 14. Thermal Decomposition: Cu(OH)2 -> CuO + H2O (Requires Heating)
  {
    id: 'cuoh2_thermal_decomposition',
    reactants: ['Cu(OH)2'],
    requiresHeating: true,
    minTemp_c: 60,
    equation: 'Cu(OH)₂ ⎯⎯t°⎯→ CuO↓ + H₂O',
    reactionType_en: 'Thermal Decomposition',
    reactionType_vi: 'Phản ứng nhiệt phân bazơ không tan',
    summary_en: 'Upon heating with Bunsen burner, blue copper(II) hydroxide decomposes into black copper(II) oxide.',
    summary_vi: 'Khi đun nóng dưới ngọn lửa đèn cồn, kết tủa Cu(OH)2 màu xanh chuyển hóa thành bột CuO màu đen.',
    observable_en: 'The bright blue gelatinous precipitate darkens and converts into a fine black powdery precipitate (CuO).',
    observable_vi: 'Kết tủa màu xanh lam chuyển dần sang màu đen tuyền của đồng(II) oxit.',
    stoichiometry: { 'Cu(OH)2': 1 },
    products: { 'CuO': { coeff: 1, state: 's' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: 42.0,
    hasPrecipitate: true,
    precipitateColor: '#18181b',
    precipitateFormula: 'CuO',
    resultingLiquidColor: '#f8fafc',
    isDangerous: false
  },

  // 15. Iodine Sublimation upon Heating
  {
    id: 'iodine_sublimation',
    reactants: ['I2(s)'],
    requiresHeating: true,
    minTemp_c: 50,
    equation: 'I₂(s) ⎯⎯t°⎯→ I₂(g) (Thăng hoa)',
    reactionType_en: 'Phase Transition (Sublimation)',
    reactionType_vi: 'Hiện tượng vật lý / Thăng hoa Iốt',
    summary_en: 'Solid dark violet iodine crystals sublime directly into rich purple-violet vapor upon heating.',
    summary_vi: 'Tinh thể Iốt màu tím đen thăng hoa trực tiếp thành luồng hơi màu tím hoa cà tuyệt đẹp khi đun nóng.',
    observable_en: 'Stunning deep violet/purple vapor rises from the heated crystals and condenses as shiny crystals on cooler surfaces.',
    observable_vi: 'Hơi màu tím thẫm bốc lên huyền ảo lấp lánh trong bình thí nghiệm.',
    stoichiometry: { 'I2': 1 },
    products: { 'I2': { coeff: 1, state: 'g' } },
    deltaH_kJ: 62.4,
    hasGas: true,
    gasColor: '#9333ea',
    gasFormula: 'I2(vapor)',
    isDangerous: false
  },

  // 15b. Thermal Dehydration: CuSO4·5H2O -> CuSO4 + 5H2O (Requires Heating)
  {
    id: 'cuso4_thermal_dehydration',
    reactants: ['CuSO4·5H2O(s)'],
    requiresHeating: true,
    minTemp_c: 200,
    equation: 'CuSO₄·5H₂O(s) ⎯⎯t°⎯→ CuSO₄(s) + 5H₂O↑',
    reactionType_en: 'Thermal Dehydration',
    reactionType_vi: 'Phản ứng mất nước kết tinh muối ngậm nước',
    summary_en: 'Upon heating in a crucible, deep-blue copper(II) sulfate pentahydrate crystals lose water of crystallization, turning into white anhydrous powder.',
    summary_vi: 'Khi đun nóng trong chén nung sứ, tinh thể CuSO4 màu xanh lam mất nước kết tinh chuyển thành bột CuSO4 khan màu trắng đục.',
    observable_en: 'Vibrant blue crystals lose color and convert into a chalky-white anhydrous powder as steam escapes.',
    observable_vi: 'Màu xanh lam chuyển dần sang màu trắng ngà của muối đồng sunfat khan khi hơi nước bay lên.',
    stoichiometry: { 'CuSO4·5H2O': 1 },
    products: { 'CuSO4': { coeff: 1, state: 's' }, 'H2O': { coeff: 5, state: 'g' } },
    deltaH_kJ: 78.0,
    hasGas: true,
    gasColor: '#f1f5f9',
    gasFormula: 'H2O(steam)',
    hasPrecipitate: true,
    precipitateColor: '#f8fafc',
    precipitateFormula: 'CuSO4',
    resultingLiquidColor: '#f8fafc',
    isDangerous: false
  },

  // 16. WATER ADDED TO CONC H2SO4 (CRITICAL SAFETY HAZARD)
  {
    id: 'water_into_conc_h2so4_explosion',
    reactants: ['H2SO4 (conc)', 'H2O'],
    equation: 'H₂SO₄(conc) + H₂O → H₃O⁺ + HSO₄⁻ + Q (CựC KỲ NGUY HIỂM)',
    reactionType_en: 'Exothermic Dilution / Mixing Hazard',
    reactionType_vi: 'Pha loãng tỏa nhiệt, có nguy cơ nóng cục bộ',
    summary_en: 'Dilution releases heat; local boiling and acid splashes depend on concentration, amounts, mixing and heat transfer.',
    summary_vi: 'Pha loãng H2SO4 tỏa nhiệt; mức tăng nhiệt và nguy cơ bắn axit phụ thuộc điều kiện trộn và tản nhiệt.',
    observable_en: 'Warming; boiling is conditional. Follow the acid-into-water procedure.',
    observable_vi: 'Pha loãng tỏa nhiệt; sôi cục bộ và bắn tóe phụ thuộc lượng, thứ tự thêm và truyền nhiệt, không mặc định xảy ra. NGUYÊN TẮC VÀNG: Tuyệt đối chỉ được rót từ từ axit vào nước, KHÔNG BAO GIỜ làm ngược lại!',
    stoichiometry: { 'H2SO4 (conc)': 1, 'H2O': 1 },
    products: { 'H2SO4 (dil)': { coeff: 1, state: 'aq' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -95.0,
    resultingPh: 0.2,
    hasGas: false,
    gasColor: '#fecaca',
    isBoiling: false,
    isDangerous: true,
    safetyNotes_en: 'SEVERE THERMAL HAZARD: Can cause catastrophic chemical burns and shatter glassware. Rule: "Add Acid to Water" (AAW / Always Add Water is WRONG).',
    safetyNotes_vi: 'NGUY CƠ BỎNG HÓA CHẤT CỰC NẶNG: Luôn nhớ câu thần chú: "Rót từ từ axit vào nước dọc theo đũa thủy tinh, không bao giờ đổ nước vào axit".'
  },

  // 17. Sodium Metal in Water (Fire / Pop Explosion)
  {
    id: 'sodium_water_reaction',
    reactants: ['Na', 'H2O'],
    equation: '2Na + 2H₂O → 2NaOH + H₂↑ + Q',
    ionic_equation: '2Na(s) + 2H₂O(l) → 2Na⁺(aq) + 2OH⁻(aq) + H₂(g)↑',
    reactionType_en: 'Alkali Metal Oxidation (Hazardous)',
    reactionType_vi: 'Kim loại kiềm tác dụng với nước (Tỏa nhiệt mạnh)',
    summary_en: 'Metallic sodium melts into a silvery sphere, skips furiously across the water surface, and releases colorless hydrogen; ignition depends on conditions.',
    summary_vi: 'Mẩu natri nóng chảy vo tròn thành viên bi bạc, chạy lướt nhanh trên mặt nước, giải phóng H2 không màu; cháy và bùng nổ phụ thuộc điều kiện.',
    observable_en: 'Sodium floats, hisses, rounds as it melts and shrinks. The solution is alkaline; pink only with indicator.',
    observable_vi: 'Na nổi, chạy trên mặt nước, nóng chảy vo tròn và nhỏ dần. Dung dịch kiềm chỉ có màu hồng khi có chỉ thị phù hợp.',
    stoichiometry: { 'Na': 2, 'H2O': 2 },
    products: { 'NaOH': { coeff: 2, state: 'aq' }, 'H2': { coeff: 1, state: 'g' } },
    deltaH_kJ: SODIUM_WATER_DH_KJ,
    resultingPh: 14.0,
    hasGas: true,
    gasColor: '#f8fafc',
    gasFormula: 'H2',
    isBoiling: false,
    isDangerous: true,
    safetyNotes_en: 'Violent reaction. Produces caustic NaOH and explosive H2. Handle with tweezers under dry conditions.',
    safetyNotes_vi: 'Phản ứng rất mãnh liệt. Tạo bazơ kiềm mạnh NaOH và khí H2 dễ nổ. Dùng panh gắp cẩn thận.'
  },

  // 18. Cu + 4HNO3 (conc) -> Cu(NO3)2 + 2NO2 + 2H2O (Dense Brown NO2 Gas)
  {
    id: 'cu_hno3_conc',
    reactants: ['Cu', 'HNO3 (conc)'],
    equation: 'Cu + 4HNO₃(đặc) → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O',
    ionic_equation: 'Cu(s) + 4H⁺(aq) + 2NO₃⁻(aq) → Cu²⁺(aq) + 2NO₂(g)↑ + 2H₂O(l)',
    reactionType_en: 'Redox with Oxidizing Acid (Brown NO2 Gas)',
    reactionType_vi: 'Phản ứng oxi hóa khử tạo khí màu nâu đỏ',
    summary_en: 'Copper metal rapidly dissolves in concentrated nitric acid releasing dense brown NO2 gas.',
    summary_vi: 'Đồng tác dụng với axit nitric đặc giải phóng khí nitơ đioxit màu nâu đỏ đậm và dung dịch xanh lục ngọc.',
    observable_en: 'The solution foams vigorously, turning deep green then blue. A dense cloud of pungent reddish-brown NO2 gas billows out and spills over the beaker rim.',
    observable_vi: 'Dung dịch sủi bọt mạnh, chuyển từ xanh ngọc sang xanh lam. Khí NO2 màu nâu đỏ đậm cuộn trào bốc lên, nặng hơn không khí tràn qua miệng cốc rồi chìm xuống mặt bàn.',
    stoichiometry: { 'Cu': 1, 'HNO3 (conc)': 4 },
    products: { 'Cu(NO3)2': { coeff: 1, state: 'aq' }, 'NO2': { coeff: 2, state: 'g' }, 'H2O': { coeff: 2, state: 'l' } },
    deltaH_kJ: -136.0,
    resultingPh: 0.5,
    hasGas: true,
    gasColor: '#78350f', // Dense reddish-brown NO2
    gasFormula: 'NO2',
    resultingLiquidColor: '#0284c7', // Cu(II) solution after the brown gas clears
    isDangerous: true,
    safetyNotes_en: 'TOXIC FUMES: NO2 gas causes respiratory irritation. Operate exclusively under a fume hood.',
    safetyNotes_vi: 'KHÍ ĐỘC NGUY HIỂM: Khí NO2 gây kích ứng đường hô hấp dữ dội. Bắt buộc thực hiện trong tủ hút.'
  },

  // 19. Cu + H2SO4 (conc) (Requires Heating)
  {
    id: 'cu_conc_h2so4_heated',
    reactants: ['Cu', 'H2SO4 (conc)'],
    equation: 'Cu + 2H₂SO₄(đặc) —(t°)→ CuSO₄ + SO₂↑ + 2H₂O',
    ionic_equation: 'Cu(s) + 4H⁺ + 2SO₄²⁻ → Cu²⁺ + SO₂↑ + 2H₂O + SO₄²⁻',
    reactionType_en: 'Redox with Oxidizing Acid',
    reactionType_vi: 'Phản ứng oxi hóa - khử với axit có tính oxi hóa mạnh',
    summary_en: 'Copper reacts with hot concentrated sulfuric acid to yield copper(II) sulfate and pungent sulfur dioxide gas.',
    summary_vi: 'Đồng tác dụng với axit sunfuric đặc khi đun nóng sinh ra dung dịch màu xanh của CuSO4 và khí mùi hắc SO2.',
    observable_en: 'Under heating, solution gradually turns deep blue, effervescing with choking SO2 gas while copper dissolves.',
    observable_vi: 'Khi đun nóng, mẩu đồng tan dần, dung dịch chuyển dần sang màu xanh lam và sủi bọt khí SO2 có mùi hắc đặc trưng.',
    stoichiometry: { 'Cu': 1, 'H2SO4 (conc)': 2 },
    products: { 'CuSO4': { coeff: 1, state: 'aq' }, 'SO2': { coeff: 1, state: 'g' }, 'H2O': { coeff: 2, state: 'l' } },
    deltaH_kJ: -84.0,
    requiresHeating: true,
    minTemp_c: 65,
    resultingPh: 1.0,
    hasGas: true,
    gasColor: '#f1f5f9',
    gasFormula: 'SO2',
    resultingLiquidColor: '#38bdf8',
    isDangerous: true,
    safetyNotes_en: 'Perform strictly under ventilation hood; SO2 gas is toxic and suffocating.',
    safetyNotes_vi: 'Thực hiện cẩn trọng; khí SO2 độc hại và gây ngạt đường hô hấp.'
  },

  // 20. Limewater + CO2 (White Milky Precipitate)
  {
    id: 'limewater_co2_milky',
    reactants: ['Ca(OH)2', 'CO2'],
    equation: 'Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O',
    ionic_equation: 'Ca²⁺(aq) + 2OH⁻(aq) + CO₂(g) → CaCO₃(s)↓ + H₂O(l)',
    reactionType_en: 'Limewater Test for CO2 (Precipitation)',
    reactionType_vi: 'Nhận biết khí CO2 bằng nước vôi trong (Tạo kết tủa)',
    summary_en: 'Carbon dioxide gas turns clear limewater milky due to fine insoluble calcium carbonate precipitate.',
    summary_vi: 'Khí cacbonic làm đục nước vôi trong do tạo kết tủa canxi cacbonat màu trắng.',
    observable_en: 'Clear solution becomes cloudy and milky-white as CaCO3 precipitate forms throughout.',
    observable_vi: 'Dung dịch trong suốt vẩn đục dần rồi chuyển sang màu trắng đục như nước vo gạo.',
    stoichiometry: { 'Ca(OH)2': 1, 'CO2': 1 },
    products: { 'CaCO3': { coeff: 1, state: 's' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -113.0,
    resultingPh: 7.5,
    hasPrecipitate: true,
    precipitateColor: '#ffffff',
    precipitateFormula: 'CaCO3',
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  // 21. Excess CO2 with Milky Limewater (Precipitate Re-dissolution / Clarification)
  {
    id: 'caco3_co2_excess_clearing',
    equilibriumOnly: true,
    reactants: ['CaCO3', 'CO2', 'H2O'],
    equation: 'CaCO₃ + CO₂ + H₂O → Ca(HCO₃)₂ (Tan trong nước)',
    ionic_equation: 'CaCO₃(s) + CO₂(aq) + H₂O(l) → Ca²⁺(aq) + 2HCO₃⁻(aq)',
    reactionType_en: 'Precipitate Dissolution in Excess CO2',
    reactionType_vi: 'Hiện tượng kết tủa tan khi sục khí CO2 dư',
    summary_en: 'Excess carbon dioxide bubbled into milky limewater converts insoluble CaCO3 into soluble calcium bicarbonate, returning the solution to completely clear!',
    summary_vi: 'Sục khí CO2 liên tục đến dư làm kết tủa CaCO3 tan hoàn toàn tạo canxi hiđrocacbonat, dung dịch từ đục hóa trong suốt trở lại!',
    observable_en: 'The milky-white suspension gradually clears up from top to bottom, becoming crystal-clear transparent once again.',
    observable_vi: 'Hiện tượng kỳ thú: Nước vôi đang đục bỗng trong dần từ trên xuống dưới rồi trở lại trong veo hoàn toàn.',
    stoichiometry: { 'CaCO3': 1, 'CO2': 1, 'H2O': 1 },
    products: { 'Ca(HCO3)2': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -32.0,
    resultingPh: 7.2,
    hasPrecipitate: false,
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  {
    id: 'alcl3_naoh_precipitate', reactants: ['AlCl3', 'NaOH'],
    equation: 'AlCl₃ + 3NaOH → Al(OH)₃ + 3NaCl', ionic_equation: 'Al³⁺(aq) + 3OH⁻(aq) → Al(OH)₃(s)',
    reactionType_en: 'Hydroxide precipitation', reactionType_vi: 'Tạo keo nhôm hiđroxit',
    summary_en: 'Supersaturated aluminum chloride/base mixtures form a finite quantity of fresh white hydroxide gel.',
    summary_vi: 'Dung dịch nhôm clorua và kiềm tạo lượng keo Al(OH)₃ hữu hạn khi quá bão hòa.',
    observable_en: 'White gel quantity depends on pH; sufficiently excess base can leave a clear aluminate solution.',
    observable_vi: 'Lượng keo trắng phụ thuộc pH; kiềm đủ dư có thể cho dung dịch aluminate trong.',
    stoichiometry: { AlCl3: 1, NaOH: 3 }, products: { 'Al(OH)3': { coeff: 1, state: 's' }, NaCl: { coeff: 3, state: 'aq' } },
    deltaH_kJ: aluminumReactionEnthalpy_J_mol('alcl3_naoh', 25)! / 1000,
    hasPrecipitate: true, precipitateColor: '#ffffff', precipitateFormula: 'Al(OH)3',
    resultingLiquidColor: '#f8fafc', hasGas: false, isDangerous: false,
  },
  aluminateNative(false), aluminateNative(true),

  // 22. Al2(SO4)3 + NaOH -> Amphoteric Al(OH)3 (Forms then Dissolves in Excess Base)
  {
    id: 'al2so4_naoh_amphoteric',
    reactants: ['Al2(SO4)3', 'NaOH'],
    equation: 'Al₂(SO₄)₃ + 6NaOH → 2Al(OH)₃↓ + 3Na₂SO₄',
    ionic_equation: 'Al³⁺(aq) + 3OH⁻(aq) → Al(OH)₃(s)',
    reactionType_en: 'Hydroxide precipitation', reactionType_vi: 'Tạo keo nhôm hiđroxit',
    summary_en: 'Supersaturation produces a finite quantity of white aluminum hydroxide gel; excess-base pathways are resolved separately.',
    summary_vi: 'Quá bão hòa tạo lượng keo nhôm hiđroxit trắng hữu hạn; nhánh kiềm dư được xét riêng theo dung dịch.',
    observable_en: 'White gel can form; its amount follows actual reagents and pH.',
    observable_vi: 'Có thể xuất hiện keo trắng; lượng keo phụ thuộc lượng chất và pH.',
    stoichiometry: { 'Al2(SO4)3': 1, 'NaOH': 6 },
    products: { 'Al(OH)3': { coeff: 2, state: 's' }, 'Na2SO4': { coeff: 3, state: 'aq' } },
    deltaH_kJ: aluminumReactionEnthalpy_J_mol('al2so43_naoh', 25)! / 1000,
    hasPrecipitate: true,
    precipitateColor: '#f8fafc',
    precipitateFormula: 'Al(OH)3',
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  // 23. CuSO4 + NH3 (Pale Blue Gel -> Vivid Royal Blue Complex)
  {
    id: 'cuso4_nh3_complex',
    reactants: ['CuSO4', 'NH3'],
    equation: 'CuSO₄ + 4NH₃ → [Cu(NH₃)₄]SO₄ (Xanh thẫm)',
    ionic_equation: 'Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺',
    reactionType_en: 'Coordination Complex Formation',
    reactionType_vi: 'Phản ứng tạo phức chất tetraammin đồng(II)',
    summary_en: 'Ammonia first forms light blue precipitate which dissolves into an intensely deep royal blue tetraamminecopper(II) complex.',
    summary_vi: 'Amoniac tác dụng với CuSO4 tạo kết tủa xanh nhạt, sau đó tan trong NH3 dư tạo dung dịch phức màu xanh lam đậm lộng lẫy.',
    observable_en: 'Instant transformation: cloudy pale-blue precipitate dissolves into a breathtaking, crystal-clear midnight royal blue solution.',
    observable_vi: 'Hiện tượng tuyệt đẹp: Dung dịch chuyển sang màu xanh lam đậm huyền ảo rực rỡ đặc trưng của phức đồng.',
    stoichiometry: { 'CuSO4': 1, 'NH3': 4 },
    products: { '[Cu(NH3)4]SO4': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -130.0,
    resultingPh: 10.5,
    hasPrecipitate: false,
    resultingLiquidColor: '#1d4ed8', // Deep royal blue
    hasGas: false,
    isDangerous: false
  },

  // 24. FeCl3 + KSCN -> Blood-Red [Fe(SCN)]2+ Complex
  {
    id: 'fecl3_kscn_complex',
    reactants: ['FeCl3', 'KSCN'],
    equation: 'FeCl₃ + KSCN ⇌ [Fe(SCN)]Cl₂ + KCl',
    ionic_equation: 'Fe³⁺(aq) + SCN⁻(aq) ⇌ [Fe(SCN)]²⁺(aq)',
    reactionType_en: 'Complex Ion Equilibrium (Blood-Red Test)',
    reactionType_vi: 'Phản ứng tạo phức chất màu đỏ máu',
    summary_en: 'Sensitive analytical test for iron(III) generating intense blood-red iron thiocyanate complex.',
    summary_vi: 'Thuốc thử siêu nhạy tạo phức chất sắt(III) thioxianat màu đỏ máu kinh điển trong phân tích hóa học.',
    observable_en: 'A red plume appears on contact. Its intensity depends on complex concentration.',
    observable_vi: 'Vệt đỏ xuất hiện tại điểm tiếp xúc. Độ đậm phụ thuộc nồng độ phức trong dung dịch.',
    stoichiometry: { 'FeCl3': 1, 'KSCN': 1 },
    products: { '[Fe(SCN)]Cl2': { coeff: 1, state: 'aq' }, 'KCl': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -31.0,
    resultingPh: 2.5,
    hasPrecipitate: false,
    resultingLiquidColor: '#881337', // Deep blood-red/burgundy
    hasGas: false,
    isDangerous: false
  },

  // 25. KMnO4 + H2C2O4 + H2SO4 (Autocatalytic Decolorization)
  {
    id: 'kmno4_oxalic_redox',
    reactants: ['KMnO4', 'H2C2O4', 'H2SO4'],
    equation: '2KMnO₄ + 5H₂C₂O₄ + 3H₂SO₄ → K₂SO₄ + 2MnSO₄ + 10CO₂↑ + 8H₂O',
    ionic_equation: '2MnO₄⁻(aq) + 5H₂C₂O₄(aq) + 6H⁺(aq) → 2Mn²⁺(aq) + 10CO₂(g)↑ + 8H₂O(l)',
    reactionType_en: 'Autocatalytic Redox Reaction',
    reactionType_vi: 'Phản ứng oxi hóa khử tự xúc tác',
    summary_en: 'Purple permanganate is reduced by oxalic acid; Mn2+ produced acts as an autocatalyst, accelerating decolorization.',
    summary_vi: 'Kali pemanganat bị axit oxalic khử làm mất màu tím; ion Mn2+ sinh ra tự làm xúc tác thúc đẩy phản ứng tăng tốc.',
    observable_en: 'Deep royal purple solution slowly warms up, then rapidly discharges color to completely clear with gentle CO2 effervescence.',
    observable_vi: 'Màu tím đậm của thuốc tím ban đầu nhạt chậm, sau đó tăng tốc mất màu hoàn toàn trở nên không màu trong suốt.',
    stoichiometry: { 'KMnO4': 2, 'H2C2O4': 5, 'H2SO4': 3 },
    products: { 'K2SO4': { coeff: 1, state: 'aq' }, 'MnSO4': { coeff: 2, state: 'aq' }, 'CO2': { coeff: 10, state: 'g' }, 'H2O': { coeff: 8, state: 'l' } },
    deltaH_kJ: -280.0,
    resultingPh: 2.0,
    hasPrecipitate: false,
    resultingLiquidColor: '#f8fafc',
    hasGas: true,
    gasColor: '#f1f5f9',
    gasFormula: 'CO2',
    isDangerous: false
  },

  // 26. Na2S2O3 + 2HCl -> S (Colloidal Sulfur Disappearing Cross)
  {
    id: 'thiosulfate_acid_clock',
    reactants: ['Na2S2O3', 'HCl'],
    equation: 'Na₂S₂O₃ + 2HCl → 2NaCl + SO₂↑ + S↓ + H₂O',
    ionic_equation: 'S₂O₃²⁻(aq) + 2H⁺(aq) → SO₂(g)↑ + S(s)↓ + H₂O(l)',
    reactionType_en: 'Precipitation Clock (Disappearing Cross)',
    reactionType_vi: 'Phản ứng tạo lưu huỳnh keo (Thí nghiệm dấu nhân biến mất)',
    summary_en: 'Acidification of thiosulfate gradually nucleates colloidal sulfur, progressively increasing opacity.',
    summary_vi: 'Axit phân hủy natri thiosunfat tạo lưu huỳnh keo làm dung dịch đục dần từ từ che khuất dấu thập.',
    observable_en: 'Clear solution stays clear for an induction period, then turns opalescent pale-yellow and increasingly opaque.',
    observable_vi: 'Dung dịch trong suốt vài giây đầu, sau đó chuyển sang màu trắng đục ánh vàng sữa che mờ dần đáy cốc.',
    stoichiometry: { 'Na2S2O3': 1, 'HCl': 2 },
    products: { 'S': { coeff: 1, state: 's' }, 'SO2': { coeff: 1, state: 'g' }, 'NaCl': { coeff: 2, state: 'aq' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -42.0,
    resultingPh: 3.5,
    hasPrecipitate: true,
    precipitateColor: '#fef08a',
    precipitateFormula: 'S',
    hasGas: true,
    gasColor: '#f1f5f9',
    gasFormula: 'SO2',
    isDangerous: true
  },

  // 27. Landolt Iodine Clock (Sudden Blue-Black Color Switch)
  {
    id: 'iodine_clock',
    reactants: ['KIO3', 'NaHSO3'],
    optionalAdditions: ['Starch'],
    equation: 'IO₃⁻ + 3HSO₃⁻ → I⁻ + 3SO₄²⁻ + 3H⁺; IO₃⁻ + 5I⁻ + 6H⁺ → 3I₂ + 3H₂O',
    reactionType_en: 'Landolt Iodine Clock Reaction',
    reactionType_vi: 'Phản ứng đồng hồ Iốt Landolt',
    summary_en: 'Landolt clock: iodine can accumulate after bisulfite consumption if iodate remains; timing depends on concentration and acidity.',
    summary_vi: 'Đồng hồ Landolt: iốt có thể tích tụ khi bisulfite cạn nếu còn iodate; thời điểm phụ thuộc nồng độ và độ axit.',
    observable_en: 'Accumulated iodine is brown without starch and blue-black with starch in the reacting solution.',
    observable_vi: 'Iốt tích tụ có màu nâu khi thiếu tinh bột, xanh đen khi có tinh bột trong dung dịch đang phản ứng.',
    stoichiometry: { 'KIO3': 1, 'NaHSO3': 3 },
    products: { 'KI': { coeff: 1, state: 'aq' }, 'Na2SO4': { coeff: 1, state: 'aq' }, 'NaHSO4': { coeff: 1, state: 'aq' }, 'H2SO4': { coeff: 1, state: 'aq' } },
    deltaH_kJ: 0, // No calibrated calorimetry for this clock system.
    resultingPh: 4.0,
    resultingLiquidColor: '#f8fafc', // Initial reduction produces iodide, not the blue starch response.
    hasPrecipitate: false,
    hasGas: false,
    isDangerous: false
  },

  // 28. Amphoteric Al(OH)3 Dissolution in Excess NaOH
  {
    id: 'aloh3_naoh_dissolution',
    reactants: ['Al(OH)3', 'NaOH'],
    equation: 'Al(OH)₃ + NaOH → Na[Al(OH)₄]',
    ionic_equation: 'Al(OH)₃(s) + OH⁻(aq) → [Al(OH)₄]⁻(aq)',
    reactionType_en: 'Amphoteric Hydroxide Dissolution',
    reactionType_vi: 'Hòa tan kết tủa nhôm hiđroxit bằng kiềm dư',
    summary_en: 'Available base dissolves fresh aluminum hydroxide subject to saturation and actual reagent amounts.',
    summary_vi: 'Kiềm hòa tan keo nhôm hiđroxit mới tạo trong giới hạn bão hòa và lượng thuốc thử có thật.',
    observable_en: 'White gel decreases; residual solid remains unless enough dissolves.',
    observable_vi: 'Keo trắng giảm dần; vẫn còn cặn nếu chưa đủ điều kiện hòa tan hết.',
    stoichiometry: { 'Al(OH)3': 1, 'NaOH': 1 },
    products: { 'Na[Al(OH)4]': { coeff: 1, state: 'aq' } },
    deltaH_kJ: aluminumReactionEnthalpy_J_mol('aloh3_naoh', 25)! / 1000,
    hasPrecipitate: false,
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  // 29. Cu(OH)2 Dissolution in Excess NH3 (Royal Blue Complex)
  {
    id: 'cuoh2_nh3_complex',
    reactants: ['Cu(OH)2', 'NH3'],
    equation: 'Cu(OH)₂ + 4NH₃ → [Cu(NH₃)₄](OH)₂ (Xanh thẫm)',
    ionic_equation: 'Cu(OH)₂(s) + 4NH₃(aq) → [Cu(NH₃)₄]²⁺(aq) + 2OH⁻(aq)',
    reactionType_en: 'Precipitate Dissolution via Complexation',
    reactionType_vi: 'Hòa tan kết tủa đồng hiđroxit tạo phức amoniac',
    summary_en: 'Sky-blue gelatinous copper(II) hydroxide dissolves in excess ammonia forming an intensely vibrant royal-blue solution.',
    summary_vi: 'Kết tủa xanh lam Cu(OH)2 tan trong dung dịch amoniac dư tạo dung dịch phức màu xanh thẫm tuyệt đẹp.',
    observable_en: 'The cloudy blue precipitate dissolves immediately into a luminous, transparent deep midnight-blue solution.',
    observable_vi: 'Kết tủa xanh tan dần tạo thành dung dịch màu xanh lam thẫm trong suốt rực rỡ.',
    stoichiometry: { 'Cu(OH)2': 1, 'NH3': 4 },
    products: { '[Cu(NH3)4](OH)2': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -85.0,
    resultingPh: 11.0,
    hasPrecipitate: false,
    resultingLiquidColor: '#1d4ed8',
    hasGas: false,
    isDangerous: false
  },

  // 30. AgCl Dissolution in Ammonia Complex
  {
    id: 'agcl_nh3_complex',
    reactants: ['AgCl', 'NH3'],
    equation: 'AgCl + 2NH₃ → [Ag(NH₃)₂]Cl (Tan trong suốt)',
    ionic_equation: 'AgCl(s) + 2NH₃(aq) → [Ag(NH₃)₂]⁺(aq) + Cl⁻(aq)',
    reactionType_en: 'Complex Dissolution',
    reactionType_vi: 'Hòa tan kết tủa bạc clorua trong amoniac',
    summary_en: 'Curdy white silver chloride dissolves easily in aqueous ammonia forming diamminesilver(I) complex.',
    summary_vi: 'Kết tủa trắng AgCl tan trong dung dịch amoniac tạo phức bạc amoniac trong suốt.',
    observable_en: 'White curds dissolve as free ammonia becomes available.',
    observable_vi: 'Kết tủa trắng tan dần. Lượng còn lại phụ thuộc vào NH₃ tự do.',
    stoichiometry: { 'AgCl': 1, 'NH3': 2 },
    products: { '[Ag(NH3)2]Cl': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -38.0,
    resultingPh: 9.5,
    hasPrecipitate: false,
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  // 31. HNO3 + NaOH (Nitric Acid Neutralization)
  {
    id: 'hno3_naoh_neutralization',
    reactants: ['HNO3', 'NaOH'],
    equation: 'HNO₃ + NaOH → NaNO₃ + H₂O',
    ionic_equation: 'H⁺(aq) + OH⁻(aq) → H₂O(l)',
    reactionType_en: 'Acid-Base Neutralization',
    reactionType_vi: 'Phản ứng trung hòa Axit - Bazơ',
    summary_en: 'Neutralization of nitric acid by sodium hydroxide forming sodium nitrate and water.',
    summary_vi: 'Phản ứng trung hòa axit nitric và natri hiđroxit tạo muối natri nitrat và nước.',
    observable_en: 'Solution warms up. Neutral pH 7.0 reached.',
    observable_vi: 'Dung dịch ấm lên do tỏa nhiệt, pH trở về trung tính.',
    stoichiometry: { 'HNO3': 1, 'NaOH': 1 },
    products: { 'NaNO3': { coeff: 1, state: 'aq' }, 'H2O': { coeff: 1, state: 'l' } },
    deltaH_kJ: -57.1,
    resultingPh: 7.0,
    resultingLiquidColor: '#f8fafc',
    hasPrecipitate: false,
    hasGas: false,
    isDangerous: false
  },

  // 32. FeCl3 + 3NaOH -> Fe(OH)3 (Reddish-Brown Precipitate)
  {
    id: 'fecl3_naoh_precipitate',
    reactants: ['FeCl3', 'NaOH'],
    equation: 'FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl',
    ionic_equation: 'Fe³⁺(aq) + 3OH⁻(aq) → Fe(OH)₃(s)↓',
    reactionType_en: 'Precipitation Reaction',
    reactionType_vi: 'Phản ứng tạo kết tủa nâu đỏ sắt(III) hiđroxit',
    summary_en: 'Reaction between iron(III) chloride and sodium hydroxide producing characteristic reddish-brown iron(III) hydroxide precipitate.',
    summary_vi: 'Tạo kết tủa màu nâu đỏ của sắt(III) hiđroxit.',
    observable_en: 'Dramatic reddish-brown precipitate forms instantly in solution.',
    observable_vi: 'Xuất hiện ngay lập tức kết tủa màu nâu đỏ đặc trưng của Fe(OH)3.',
    stoichiometry: { 'FeCl3': 1, 'NaOH': 3 },
    products: { 'Fe(OH)3': { coeff: 1, state: 's' }, 'NaCl': { coeff: 3, state: 'aq' } },
    deltaH_kJ: -75.0,
    resultingPh: 8.0,
    hasPrecipitate: true,
    precipitateColor: '#78350f',
    precipitateFormula: 'Fe(OH)3',
    resultingLiquidColor: '#f8fafc',
    hasGas: false,
    isDangerous: false
  },

  {
    id: 'cuoh2_hcl_dissolve',
    reactants: ['Cu(OH)2', 'HCl'],
    equation: 'Cu(OH)₂ + 2HCl → CuCl₂ + 2H₂O',
    ionic_equation: 'Cu(OH)₂(s) + 2H⁺(aq) → Cu²⁺(aq) + 2H₂O(l)',
    reactionType_en: 'Acid dissolution', reactionType_vi: 'Hòa tan kết tủa trong acid',
    summary_en: 'Hydrochloric acid dissolves copper(II) hydroxide after neutralizing excess base.',
    summary_vi: 'Sau khi trung hòa lượng kiềm dư, HCl hòa tan Cu(OH)₂.',
    observable_en: 'The blue solid shrinks. With insufficient acid, some solid remains.',
    observable_vi: 'Kết tủa xanh lam tan dần. Nếu thiếu acid, một phần kết tủa vẫn còn.',
    stoichiometry: { 'Cu(OH)2': 1, HCl: 2 },
    products: { CuCl2: { coeff: 1, state: 'aq' }, H2O: { coeff: 2, state: 'l' } },
    deltaH_kJ: -15.25 * 4.184, // WATEQ4F, see copperHydroxidePrecipitation.ts
    resultingLiquidColor: '#0d9488', hasPrecipitate: false, hasGas: false, isDangerous: false,
  },

  {
    id: 'feoh3_hcl_dissolution',
    reactants: ['Fe(OH)3', 'HCl'],
    equation: 'Fe(OH)₃ + 3HCl → FeCl₃ + 3H₂O',
    ionic_equation: 'Fe(OH)₃(s) + 3H⁺(aq) → Fe³⁺(aq) + 3H₂O(l)',
    reactionType_en: 'Acid dissolution', reactionType_vi: 'Hòa tan kết tủa trong acid',
    summary_en: 'Hydrochloric acid dissolves available fresh ferric hydroxide, subject to saturation.',
    summary_vi: 'HCl hòa tan Fe(OH)₃ mới tạo trong giới hạn lượng acid và độ bão hòa.',
    observable_en: 'Brown floc decreases; insufficient acid leaves solid behind. No gas is formed.',
    observable_vi: 'Bông nâu giảm dần; acid thiếu vẫn còn chất rắn. Không sinh khí.',
    stoichiometry: { 'Fe(OH)3': 1, HCl: 3 },
    products: { FeCl3: { coeff: 1, state: 'aq' }, H2O: { coeff: 3, state: 'l' } },
    deltaH_kJ: 0, // Standard Hess heat is derived below; no calibrated kinetic heat model.
    resultingLiquidColor: '#fef3c7', hasPrecipitate: false, hasGas: false, isDangerous: false,
  },

  // 33. AgNO3 + HCl -> AgCl (Acid-Salt Precipitation)
  {
    id: 'agno3_hcl_precipitate',
    reactants: ['AgNO3', 'HCl'],
    equation: 'AgNO₃ + HCl → AgCl↓ + HNO₃',
    ionic_equation: 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s)↓',
    reactionType_en: 'Precipitation Reaction',
    reactionType_vi: 'Phản ứng tạo kết tủa trắng AgCl',
    summary_en: 'Silver nitrate reacts with hydrochloric acid yielding insoluble silver chloride precipitate.',
    summary_vi: 'Bạc nitrat tác dụng với axit clohiđric tạo kết tủa trắng bạc clorua.',
    observable_en: 'Dense white curdy precipitate forms instantly.',
    observable_vi: 'Xuất hiện kết tủa trắng vón của AgCl.',
    stoichiometry: { 'AgNO3': 1, 'HCl': 1 },
    products: { 'AgCl': { coeff: 1, state: 's' }, 'HNO3': { coeff: 1, state: 'aq' } },
    deltaH_kJ: -65.5,
    resultingPh: 1.0,
    hasPrecipitate: true,
    precipitateColor: '#f1f5f9',
    precipitateFormula: 'AgCl',
    hasGas: false,
    isDangerous: false
  }
];

const copperAmmonia = DETERMINISTIC_REACTIONS.find(reaction => reaction.id === 'cuso4_nh3_complex')!;
DETERMINISTIC_REACTIONS.splice(DETERMINISTIC_REACTIONS.indexOf(copperAmmonia), 0, {
  ...copperAmmonia,
  id: 'cuso4_nh3_hydroxide',
  reactants: ['CuSO4', 'NH3', 'H2O'],
  equation: 'CuSO4 + 2NH3 + 2H2O -> Cu(OH)2 + (NH4)2SO4',
  stoichiometry: { CuSO4: 1, NH3: 2, H2O: 2 },
  products: { 'Cu(OH)2': { coeff: 1, state: 's' }, '(NH4)2SO4': { coeff: 1, state: 'aq' } },
  resultingLiquidColor: '#f8fafc', hasPrecipitate: true,
  precipitateFormula: 'Cu(OH)2', precipitateColor: '#38bdf8',
  summary_vi: 'NH3 chưa dư tạo Cu(OH)2 xanh nhạt trong nước; thêm NH3 dư có thể hòa tan kết tủa.',
  summary_en: 'Substoichiometric aqueous ammonia precipitates pale blue copper hydroxide.',
});

// Separate phases and oxidizing-acid grades are distinct experimental cases.
const nitricConcentrated = DETERMINISTIC_REACTIONS.find(reaction => reaction.id === 'cu_hno3_conc')!;
const ammoniaGas = DETERMINISTIC_REACTIONS.find(reaction => reaction.id === 'nh3_hcl_fumes')!;
DETERMINISTIC_REACTIONS.push({
  ...nitricConcentrated,
  id: 'cu_hno3_dilute',
  reactants: ['Cu', 'HNO3 (dil)'],
  equation: '3Cu + 8HNO3(dil) -> 3Cu(NO3)2 + 2NO + 4H2O',
  stoichiometry: { Cu: 3, 'HNO3 (dil)': 8 },
  products: { 'Cu(NO3)2': { coeff: 3, state: 'aq' }, NO: { coeff: 2, state: 'g' }, H2O: { coeff: 4, state: 'l' } },
  gasFormula: 'NO', gasColor: '#ffffff',
  summary_vi: 'Axit nitric loãng oxi hóa đồng tạo NO ban đầu không màu; NO hóa nâu khi gặp oxi không khí.',
  summary_en: 'Dilute nitric acid produces colorless NO; oxidation in air can subsequently form brown NO2.',
  observable_vi: 'Đồng tan, dung dịch chứa Cu(II); khí tại bề mặt ban đầu không màu.',
  observable_en: 'Copper dissolves; the primary gas at the liquid surface is colorless.',
});
DETERMINISTIC_REACTIONS.push({
  ...ammoniaGas,
  id: 'nh3_hcl_aqueous',
  reactants: ['NH3(aq)', 'HCl(aq)'],
  equation: 'NH3(aq) + HCl(aq) -> NH4Cl(aq)',
  products: { NH4Cl: { coeff: 1, state: 'aq' } },
  hasGas: false, gasFormula: undefined, gasColor: undefined,
  deltaH_kJ: -51.5,
  reactionType_vi: 'Trung hòa trong dung dịch', reactionType_en: 'Aqueous proton transfer',
  observable_vi: 'Dung dịch không màu, không có khói muối hoặc kết tủa.',
  observable_en: 'A colorless solution without salt smoke or precipitate.',
  hasPrecipitate: false, precipitateFormula: undefined, precipitateColor: undefined,
  resultingLiquidColor: '#f8fafc',
  summary_vi: 'Trung hòa NH3 trong nước bằng HCl tạo dung dịch NH4Cl, không tạo khói muối như hai pha khí.',
  summary_en: 'Aqueous ammonia is protonated to dissolved ammonium; no gas-phase smoke is implied.',
});
DETERMINISTIC_REACTIONS.push({
  ...nitricConcentrated,
  id: 'iodate_iodide_acid',
  reactants: ['KIO3', 'KI', 'H2SO4'],
  equation: 'KIO3 + 5KI + 3H2SO4 -> 3I2 + 3K2SO4 + 3H2O',
  stoichiometry: { KIO3: 1, KI: 5, H2SO4: 3 },
  products: { I2: { coeff: 3, state: 'aq' }, K2SO4: { coeff: 3, state: 'aq' }, H2O: { coeff: 3, state: 'l' } },
  hasGas: false, gasFormula: undefined, gasColor: undefined,
  deltaH_kJ: 0, // No calibrated calorimetry for this model; do not reuse nitric-acid heat.
  safetyNotes_vi: 'Iot gây kích ứng; đây là mô hình định tính của hệ đồng hồ iot.',
  safetyNotes_en: 'Iodine is irritating; this is a qualitative clock-system model.',
  observable_vi: 'Iot tích tụ có màu nâu; xanh đen chỉ khi có tinh bột.',
  observable_en: 'Accumulating iodine is brown; blue-black requires starch.',
  resultingLiquidColor: '#99621d',
  summary_vi: 'Iodat dư oxi hóa iodua trong môi trường axit; iot chỉ tạo xanh đen khi có tinh bột.',
  summary_en: 'Excess iodate oxidizes iodide in acid; starch is required for a blue-black response.',
});

// Formula-unit bookkeeping for proton transfers. Dissolved equilibrium is
// solved afterwards, so the product salt is not assigned a constant pH.
const aqueousTransfers: {
  id: string; left: string[]; products: Record<string, number>; ionic: string;
  summary_vi: string; deltaH: number;
}[] = [
  { id: 'ch3cooh_naoh_aqueous', left: ['CH3COOH', 'NaOH'], products: { CH3COONa: 1, H2O: 1 },
    ionic: 'CH3COOH + OH- -> CH3COO- + H2O', deltaH: -55.8,
    summary_vi: 'Axit axetic trung hòa kiềm; vùng đệm và pH điểm tương đương được tính từ cân bằng dung dịch.' },
  { id: 'ch3cooh_koh_aqueous', left: ['CH3COOH', 'KOH'], products: { CH3COOK: 1, H2O: 1 },
    ionic: 'CH3COOH + OH- -> CH3COO- + H2O', deltaH: -55.8,
    summary_vi: 'Axit axetic tạo kali axetat và nước; pH phụ thuộc tỷ lệ axit/kiềm.' },
  { id: 'sodium_acetate_hcl', left: ['CH3COONa', 'HCl'], products: { CH3COOH: 1, NaCl: 1 },
    ionic: 'CH3COO- + H+ -> CH3COOH', deltaH: 0,
    summary_vi: 'Axit mạnh proton hóa axetat; thêm từng phần đi qua vùng đệm, không sinh khí.' },
  { id: 'potassium_acetate_hcl', left: ['CH3COOK', 'HCl'], products: { CH3COOH: 1, KCl: 1 },
    ionic: 'CH3COO- + H+ -> CH3COOH', deltaH: 0,
    summary_vi: 'Kali axetat bị axit hóa tạo axit axetic; các ion K+ và Cl− ở trong dung dịch.' },
  { id: 'nh4cl_naoh_aqueous', left: ['NH4Cl', 'NaOH'], products: { NH3: 1, NaCl: 1, H2O: 1 },
    ionic: 'NH4+ + OH- -> NH3 + H2O', deltaH: 0,
    summary_vi: 'Kiềm chuyển amoni thành NH3 hòa tan. Thoát NH3 sang không khí cần mô hình trao đổi khí riêng.' },
];
for (const transfer of aqueousTransfers) {
  const productNames = Object.keys(transfer.products);
  DETERMINISTIC_REACTIONS.push({
    id: transfer.id, reactants: transfer.left.map(formula => `${formula}(aq)`),
    equation: transfer.left.join(' + ') + ' -> ' + productNames.join(' + '),
    ionic_equation: transfer.ionic,
    reactionType_en: 'Aqueous Proton Transfer', reactionType_vi: 'Chuyển proton trong dung dịch',
    summary_vi: transfer.summary_vi, summary_en: 'Proton transfer with equilibrium-derived solution pH.',
    observable_vi: 'Dung dịch không có màu đặc trưng; chỉ thị đổi màu theo pH và lượng chất dư.',
    observable_en: 'No intrinsic color; an indicator responds to current pH and reagent excess.',
    stoichiometry: Object.fromEntries(transfer.left.map(formula => [formula, 1])),
    products: Object.fromEntries(productNames.map(formula => [formula, { coeff: transfer.products[formula], state: formula === 'H2O' ? 'l' : 'aq' }])),
    deltaH_kJ: transfer.deltaH, resultingLiquidColor: '#f8fafc', hasGas: false,
    hasPrecipitate: false, isDangerous: false,
    // Zero enthalpy marks an unparameterized heat contribution; -55.8 uses
    // the existing illustrative acetate program, not concentration calorimetry.
  });
}

// These reference equations are resolved by a coupled phase/speciation model.
for (const reaction of DETERMINISTIC_REACTIONS) {
  if (['cuso4_nh3_complex', 'cuso4_nh3_hydroxide', 'cuoh2_nh3_complex'].includes(reaction.id)) {
    reaction.equilibriumOnly = true;
    reaction.equation = reaction.equation.replace('→', '⇌');
    reaction.ionic_equation = reaction.ionic_equation?.replace('→', '⇌');
    reaction.reactionType_en = 'Coupled solubility and complexation equilibria';
    reaction.reactionType_vi = 'Cân bằng tạo phức và độ tan';
    reaction.summary_vi = 'Bộ giải đồng–ammonia tính phân bố phức 1–4 phối tử và Cu(OH)2; phương trình riêng là cân bằng tham chiếu.';
    reaction.summary_en = 'The copper-ammonia solver partitions 1–4 ligand ammines and Cu(OH)2; the individual equation is a reference equilibrium.';
    reaction.observable_vi = 'Có thể tạo keo xanh nhạt rồi giảm keo khi thêm NH3; lượng cuối phụ thuộc nồng độ, pH, nhiệt độ và kiềm còn dư.';
    reaction.observable_en = 'Pale blue gel can form and diminish as ammonia is added; the endpoint depends on concentration, pH, temperature and excess base.';
  }
}

export function findPendingReaction(
  substances: string[],
  temperature_c: number,
  isHeated: boolean,
  lang: 'en' | 'vi' = 'vi'
) {
  if (!substances || substances.length === 0) return null;
  // On the bench timescale the heated ester experiment should not be
  // replaced by an unconditional catalog conversion at room temperature.
  if (temperature_c < 55 && matchesReactants(substances,['CH3COOC2H5','NaOH'])
      && substances.every(f=>['ch3cooc2h5','naoh','h2o','ch3coona','c2h5oh'].includes(normalizeFormulaToken(f)))) {
    return {reactionId:'ethyl_acetate_saponification', equation:'CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH',
      requiredCondition:lang==='vi'?'Làm ấm hỗn hợp để quan sát thuỷ phân nhanh hơn.':'Warm the mixture to accelerate hydrolysis.',
      minTemp_c:55,reactants:['CH3COOC2H5','NaOH']};
  }
  const match = DETERMINISTIC_REACTIONS.find(r => {
    if (!matchesReactants(substances, r.reactants)) return false;
    if (r.requiresHeating && temperature_c < (r.minTemp_c || 60)) {
      return true;
    }
    return false;
  });
  if (!match) return null;
  return {
    reactionId: match.id,
    equation: match.equation,
    requiredCondition: lang === 'en'
      ? `Requires heating with Bunsen burner (t° ≥ ${match.minTemp_c || 60}°C)`
      : `Cần đun nóng bằng ngọn lửa đèn cồn (t° ≥ ${match.minTemp_c || 60}°C)`,
    minTemp_c: match.minTemp_c || 60,
    reactants: match.reactants
  };
}

export function getCacheKey(substances: string[], isHeated: boolean, temp_c: number, lang: 'en' | 'vi' = 'vi'): string {
  return getCanonicalReactionKey(substances, isHeated, temp_c, lang);
}

export interface MultiStepReactionResult {
  stockMotion?: VesselState['stockMotion'];
  reactionsOccurred: {
    reactionId: string;
    equation: string;
    summary: string;
    xi: number;
    deltaH_kJ: number;
    match: DeterministicReaction;
  }[];
  updatedContents: SubstanceContent[];
  updatedSubstances: string[];
  finalTemperature_c: number;
  finalVolume_ml: number;
  finalPh: number;
  phModel?: VesselState['phModel'];
  phReferenceTemperature_c?: number;
  finalLiquidColor: string;
  finalTurbidity?: number;
  hasPrecipitate: boolean;
  precipitateColor?: string;
  precipitateSubstance?: string;
  precipitateAmount_g?: number;
  hasGas: boolean;
  gasColor?: string;
  gasFormula?: string;
  isBoiling: boolean;
  isExplosion: boolean;
  combinedMixResult: MixResult | null;
}

/**
 * Executes multi-step stoichiometric reactions:
 * - Calculates exact limiting reagents and reaction extents xi
 * - Deducts consumed reactant moles cleanly down to 0
 * - Synthesizes products with their exact stoichiometric moles and masses
 * - Cascades through multi-stage reactions (e.g. Al(OH)3 formation then excess base dissolution)
 * - Estimates heat and strong-electrolyte pH; weak-electrolyte activities,
 *   equilibrium constants and concentration-dependent calorimetry remain simplified.
 */
export function executeMultiStepReactions(
  initialContents: SubstanceContent[],
  initialSubstances: string[],
  volume_ml: number,
  initialTemperature_c: number,
  isHeated: boolean,
  lang: 'en' | 'vi' = 'vi',
  options: { preserveQuantities?: boolean; vesselContact?: import('../types/chemistry').VesselState } = {}
): MultiStepReactionResult {
  // Metered tools must retain sub-drop quantities. Legacy callers keep their
  // display-oriented rounding until separately migrated and verified.
  const precise = options.preserveQuantities === true || initialContents.length > 0;
  const moleThreshold = precise ? 1e-12 : 1e-6;
  const reactionThreshold = precise ? 1e-12 : 1e-5;
  // 1. Create working copy of contents with reliable moles
  const workingContents: import('../types/chemistry').SubstanceContent[] = [];
  const legacy = options.vesselContact;
  const initialMaterial = legacy ? withLegacyPrecipitateOrigins({ ...legacy, contents: initialContents || [] })
    : withPrecipitateFormationOrigins(initialContents || []);
  
  for (const item of initialMaterial) {
    workingContents.push({ ...item, phase: reagentPhase(item) ?? (findChemical(item.formula).type === 'solid' ? 's' : 'aq') });
  }

  // Ensure any substance in initialSubstances exists in workingContents
  const firstRx = DETERMINISTIC_REACTIONS.find(r => matchesReactants(initialSubstances, r.reactants));
  for (const sub of initialSubstances) {
    if (normalizeFormulaToken(sub) === 'h2o' && initialContents.length > 0) continue;
    const exists = workingContents.some(c => chemicalFormulaMatches(c.formula, sub) && (precise || c.moles > 1e-6));
    if (!exists && initialContents.length === 0 && !precise) {
      const chem = findChemical(sub);
      const isSolid = chem.type === 'solid';
      let moles = isSolid 
        ? (2.0 / (chem.molarMass || 100)) 
        : ((Math.max(10, volume_ml) / 1000.0) * (chem.defaultConcentration || 1.0));
      
      if (firstRx && firstRx.stoichiometry) {
        for (const [rForm, coeff] of Object.entries(firstRx.stoichiometry)) {
          if (chemicalFormulaMatches(sub, rForm)) {
            moles = coeff * 0.05;
            break;
          }
        }
      }

      workingContents.push({
        formula: chem.formula || sub,
        phase: normalizeFormulaToken(sub) === 'h2o' ? 'l' : isSolid ? 's' : 'aq',
        moles,
        mass_g: moles * (chem.molarMass || 100),
        concentration_M: !isSolid && volume_ml > 0 ? moles / (volume_ml / 1000.0) : undefined
      });
    }
  }

  let currentTemp = initialTemperature_c;
  let contactMotion = options.vesselContact?.stockMotion;
  const reactionsOccurred: {
    reactionId: string;
    equation: string;
    summary: string;
    xi: number;
    deltaH_kJ: number;
    match: DeterministicReaction;
  }[] = [];

  let isExplosionOccurred = false;
  let hasGasOccurred = false;
  let gasColorFinal: string | undefined = undefined;
  let gasFormulaFinal: string | undefined = undefined;

  const copperSource: VesselState = { id: 'native_copper_prediction', name: 'Copper', type: 'beaker',
    capacity_ml: Math.max(250, volume_ml), volume_ml, volume: volume_ml / Math.max(250, volume_ml),
    mass_g: workingContents.reduce((sum, c) => sum + c.mass_g, 0), temperature_c: currentTemp, ph: 7,
    position: [0, 0, 0], rotationY: 0, isLocked: false, contents: workingContents,
    substances: initialSubstances, hasGas: false, hasPrecipitate: false, isBoiling: false };
  const copperContact = options.vesselContact ? { ...options.vesselContact, contents: workingContents, volume_ml, temperature_c: currentTemp } : undefined;
  const copperPatch = residualContact(options.vesselContact, ['CuSO4', 'NH3']) ? null : applyCopperAmmoniaLedger(copperContact ?? copperSource, 1);
  if (copperPatch?.contents) {
    const sameAmounts = (a: SubstanceContent[], b: SubstanceContent[]) => {
      const keys = new Set([...a, ...b].map(c => `${c.formula}|${c.phase}|${c.location ?? 'bulk'}`));
      return [...keys].every(key => Math.abs(a.filter(c => `${c.formula}|${c.phase}|${c.location ?? 'bulk'}` === key).reduce((s, c) => s + c.moles, 0)
        - b.filter(c => `${c.formula}|${c.phase}|${c.location ?? 'bulk'}` === key).reduce((s, c) => s + c.moles, 0)) < 1e-12);
    };
    if (!sameAmounts(workingContents, copperPatch.contents)) {
      const model = DETERMINISTIC_REACTIONS.find(r => r.id === 'cuso4_nh3_complex')!;
      const copper = copperAmmoniaEquilibrium(copperContact ? partitionDryStock(copperContact).reactiveContents : workingContents, volume_ml, currentTemp)!;
      const heat = copperPatch.programHeatApplied_J ?? 0;
      reactionsOccurred.push({ reactionId: model.id, equation: COPPER_AMMONIA_EQUATION,
        summary: lang === 'vi' ? 'Cân bằng đồng–ammonia: lượng kết tủa và các phức phụ thuộc nồng độ, pH và nhiệt độ.'
          : 'Coupled copper-ammonia equilibrium: solid and ammine amounts depend on concentration, pH and temperature.',
        xi: copper.inventory.copper_mol, deltaH_kJ: -heat / 1000 / copper.inventory.copper_mol, match: model });
      const thermal = applyThermalEnergy({ ...copperSource, ...copperPatch }, heat);
      currentTemp = thermal.temperature_c ?? currentTemp;
      contactMotion = copperPatch.stockMotion ?? contactMotion;
      workingContents.splice(0, workingContents.length, ...copperPatch.contents);
    }
  }

  // Maximum 10 reaction iterations to allow multi-stage cascades without runaway loops
  for (let step = 0; step < 10; step++) {
    if (copperPatch) break;
    if (!Number.isFinite(currentTemp) || currentTemp <= -273.15 || !Number.isFinite(volume_ml) || volume_ml < 0) break;
    const activeSubstances = workingContents.filter(c => availableInBulk(c, reactionThreshold)).map(c => c.formula);
    if (activeSubstances.length === 0) break;

    const reactionContents = bulkInventory(workingContents);
    const contactView = options.vesselContact ? { ...options.vesselContact, stockMotion: contactMotion,
      contents: workingContents, volume_ml, temperature_c: currentTemp } : undefined;
    const protectedMoles = contactView ? partitionDryStock(contactView).protectedMolesByRow : new Map<SubstanceContent, number>();
    const stepContact = contactView ? { ...contactView, contents: workingContents.map(row => ({ ...row })) } : undefined;
    const requiresLiquidContact = (reaction: DeterministicReaction) => reaction.reactants.some(required => workingContents.some(item =>
      ['aq', 'l'].includes(item.phase ?? '') && availableNativeReagent(item, required, reactionThreshold)));
    const availableForReaction = (item: SubstanceContent, required: string, reaction: DeterministicReaction) =>
      availableNativeReagent(item, required, reactionThreshold)
      && item.moles - (requiresLiquidContact(reaction) ? protectedMoles.get(item) ?? 0 : 0) > reactionThreshold;
    // Find candidate deterministic reaction
    let aluminumLimitForCandidate: number | undefined;
    const candidate = DETERMINISTIC_REACTIONS.find(r => {
      if (r.equilibriumOnly) return false;
      if (r.products.H2 && hasOxidizingAcid(reactionContents)) return false;
      if (!matchesReactants(activeSubstances, r.reactants)) return false;
      if (!r.requiresHeating && residualContact(options.vesselContact, r.reactants, workingContents)) return false;
      if (r.id === 'h2o2_mno2_decomposition' && !workingContents.some(item =>
        availableReagent(item, 'MnO2', 's', reactionThreshold) && item.moles - (protectedMoles.get(item) ?? 0) > reactionThreshold)) return false;
      if (r.id === 'water_into_conc_h2so4_explosion') {
        // Commercial 96–98% H2SO4(conc) carries ~2–4% intrinsic H2O (mole ratio H2O/H2SO4 ~ 0.12–0.23).
        // Do not trigger dilution reaction merely from pouring stock H2SO4(conc) into an empty vessel.
        const h2so4Moles = reactionContents.filter(item => sameMolecularFormula(item.formula, 'H2SO4')).reduce((s, item) => s + item.moles, 0);
        const h2oMoles = reactionContents.filter(item => sameMolecularFormula(item.formula, 'H2O')).reduce((s, item) => s + item.moles, 0);
        if (!(h2so4Moles > 1e-9) || h2oMoles / h2so4Moles < 0.35) return false;
      }

      if (!r.reactants.every(required => workingContents.some(item => availableForReaction(item, required, r)))) return false;
      if (volume_ml <= 0 && r.reactants.some(required => workingContents.some(item =>
        item.phase === 'aq' && availableNativeReagent(item, required, reactionThreshold)))) return false;
      const aluminumLimit = aluminumReactionExtent(r.id, reactionContents, volume_ml, currentTemp);
      if (aluminumLimit !== undefined) {
        if (aluminumLimit === null || aluminumLimit <= moleThreshold) return false;
        aluminumLimitForCandidate = aluminumLimit;
      }
      if (r.requiresHeating && currentTemp < (r.minTemp_c || 50)) return false;
      return true;
    });

    if (!candidate) break;
    const liquidContact = requiresLiquidContact(candidate);

    // Use the same physical reagent for eligibility, limiting extent and
    // consumption, even if a vessel contains both gas and aqueous forms.
    const reagentItem = (formula: string) => {
      const eligible = workingContents.filter(item => {
        const required = candidate.reactants.find(required => sameMolecularFormula(required, formula));
        return availableForReaction(item, required ?? formula, candidate);
      });
      // Neutralize the dissolved carbonate pool before attacking more rock.
      return sameMolecularFormula(formula, 'CaCO3')
        ? eligible.find(item => item.phase === 'aq') ?? eligible[0] : eligible[0];
    };

    // Calculate limiting reagent extent xi based on stoichiometry
    let minXi = Infinity;

    for (const [reactantFormula, coeff] of Object.entries(candidate.stoichiometry)) {
      if (coeff <= 0) continue;
      const found = reagentItem(reactantFormula);
      if (!found) {
        minXi = 0;
        break;
      }
      const rXi = Math.max(0, found.moles - (requiresLiquidContact(candidate) ? protectedMoles.get(found) ?? 0 : 0)) / coeff;
      if (rXi < minXi) {
        minXi = rXi;
      }
    }

    if (candidate.id === 'bacl2_na2so4_conservation') {
      const saturationLimit = baritePrecipitationExtent(reactionContents, volume_ml, currentTemp);
      if (saturationLimit !== null) minXi = Math.min(minXi, saturationLimit);
    }
    if (candidate.id === 'agno3_nacl_precipitate') {
      const limit = silverChlorideExtent(reactionContents, volume_ml, currentTemp);
      if (limit !== null) minXi = Math.min(minXi, limit);
    }
    if (candidate.id === 'cuso4_naoh_precipitate') {
      const limit = copperHydroxideExtent(reactionContents, volume_ml, currentTemp);
      if (limit !== null) minXi = Math.min(minXi, limit);
    }
    if (candidate.id === 'fecl3_naoh_precipitate') {
      const limit = ferricHydroxideExtent(reactionContents, volume_ml, currentTemp);
      if (limit !== null) minXi = Math.min(minXi, limit);
    }
    if (candidate.id === 'fecl3_kscn_complex') {
      const iron = ironEquilibrium({ contents: reactionContents, volume_ml });
      if (iron) minXi = Math.min(minXi, Math.max(0, iron.delta));
    }
    if (candidate.id === 'agcl_nh3_complex') {
      minXi = Math.min(minXi, silverAmmoniaExtent(reactionContents) ?? 0);
    }
    if (candidate.id === 'feoh3_hcl_dissolution') {
      const limit = ferricHydroxideDissolutionExtent(reactionContents, volume_ml, currentTemp);
      minXi = limit === null ? 0 : Math.min(minXi, limit);
    }
    if (aluminumLimitForCandidate !== undefined) minXi = Math.min(minXi, aluminumLimitForCandidate);
    if (minXi <= moleThreshold || minXi === Infinity) {
      break;
    }

    const xi = minXi;
    // Use the actual reagent phase. A solid bicarbonate and a bicarbonate
    // solution do not have the same heat of reaction. Concentrated-acid mixing
    // and separately reviewed references retain their dedicated models.
    const standardHeat = candidate.id === 'sodium_water_reaction'
      || candidate.reactants.some(formula => identifySpecies(formula).concentration === 'concentrated')
      ? null : deriveStandardEnthalpy([
        ...Object.entries(candidate.stoichiometry).map(([formula, coeff]) => ({
          formula, coeff, role: 'reactant' as const,
          phase: (reagentItem(formula)?.phase ?? identifySpecies(formula).phase ?? '') as 's' | 'l' | 'g' | 'aq',
        })),
        ...Object.entries(candidate.products).map(([formula, product]) => ({
          formula, coeff: product.coeff, role: 'product' as const, phase: product.state,
        })),
      ]);
    const aluminumHeat = aluminumReactionEnthalpy_J_mol(candidate.id, currentTemp);
    const reactionEnthalpy_kJ = aluminumHeat !== undefined && aluminumHeat !== null ? aluminumHeat / 1000 : standardHeat?.value ?? candidate.deltaH_kJ;

    // Deduct reactants cleanly
    for (const [reactantFormula, coeff] of Object.entries(candidate.stoichiometry)) {
      if (coeff <= 0) continue;
      const item = reagentItem(reactantFormula);
      if (item) {
        item.moles = Math.max(0, item.moles - xi * coeff);
        const chem = findChemical(item.formula);
        item.mass_g = Math.max(0, item.moles * computeMolarMass(item.formula));
        if (item.moles <= moleThreshold) {
          item.moles = 0;
          item.mass_g = 0;
        }
      }
    }

    // Add produced products
    for (const [productFormula, prodInfo] of Object.entries(candidate.products)) {
      const addedMoles = xi * prodInfo.coeff;
      const chem = findChemical(productFormula);
      if (appendMetalDeposit(workingContents, { formula: productFormula, phase: prodInfo.state,
        moles: addedMoles, mass_g: addedMoles * computeMolarMass(productFormula), solidOrigin: 'precipitate' }, candidate.id,
        { ...(options.vesselContact ?? copperSource), contents: workingContents, volume_ml, temperature_c: currentTemp }, stepContact)) continue;
      const existing = workingContents.find(c => (!c.location || c.location === 'bulk') && matchesReagent(c.formula, productFormula) && c.phase === prodInfo.state
        && (prodInfo.state !== 's' || c.solidOrigin === 'precipitate' && !c.depositSubstrate
          && canonicalPrecipitateFormation(c.formula, c.precipitateFormation) === undefined));
      if (existing) {
        existing.moles += addedMoles;
        existing.mass_g = existing.moles * computeMolarMass(productFormula);
      } else {
        workingContents.push({
          formula: productFormula,
          moles: addedMoles,
          mass_g: addedMoles * computeMolarMass(productFormula),
          phase: prodInfo.state,
          ...(prodInfo.state === 's' ? { solidOrigin: 'precipitate' as const,
            precipitateFormation: explicitPrecipitateFormation(productFormula) } : {}),
          concentration_M: prodInfo.state === 'aq' && volume_ml > 0 ? addedMoles / (volume_ml / 1000.0) : undefined
        });
      }
    }

    if (stepContact) contactMotion = allocateStockConsumption(stepContact, workingContents,
      { requireLiquidContact: liquidContact });

    // Thermal rise from reaction enthalpy
    const solnMass_g = workingContents.filter(item => item.phase !== 'g').reduce((sum, item) => sum + item.mass_g, 0);
    const totalHeatCap = sampleHeatCapacity({ mass_g: solnMass_g, volume_ml, contents: workingContents });
    const heatReleased_J = -reactionEnthalpy_kJ * 1000.0 * xi;
    const deltaT = heatReleased_J / totalHeatCap;
    // Phase/thermal simulation handles boiling and cooling. A hot solid must
    // not jump down to an aqueous boiling cap after an unrelated reaction.
    currentTemp = Math.max(-273.15, currentTemp + deltaT);

    if (candidate.hasGas) {
      hasGasOccurred = true;
      gasColorFinal = candidate.gasColor || '#ffffff';
      gasFormulaFinal = candidate.gasFormula || 'gas';
    }
    // Toxicity or a negative reaction enthalpy does not imply an explosion.

    reactionsOccurred.push({
      reactionId: candidate.id,
      equation: candidate.equation,
      summary: lang === 'en' ? candidate.summary_en : candidate.summary_vi,
      xi,
      deltaH_kJ: reactionEnthalpy_kJ,
      match: candidate
    });
  }

  // 3. Finalize updated contents and concentrations
  let updatedContents: import('../types/chemistry').SubstanceContent[] = releaseUnsupportedMetalDeposits(workingContents, contactMotion)
    .filter(c => c.moles > moleThreshold || normalizeFormulaToken(c.formula) === 'h2o')
    .map(c => {
      const concentration_M = volume_ml > 0 ? (c.moles / (volume_ml / 1000.0)) : c.concentration_M;
      return {
        ...c,
        moles: precise ? c.moles : Math.round(c.moles * 10000) / 10000,
        mass_g: precise ? c.mass_g : Math.round(c.mass_g * 100) / 100,
        concentration_M: precise ? concentration_M : concentration_M ? Math.round(concentration_M * 100) / 100 : undefined
      };
    });

  const initiallyDry = volume_ml <= 1e-9 && !initialContents.some(item => item.moles > 0
    && (sameMolecularFormula(item.formula, 'H2O') || (item as import('../types/chemistry').SubstanceContent).phase === 'aq'));
  if (initiallyDry && reactionsOccurred.length) {
    const phase = relaxGeneratedWater(updatedContents, currentTemp);
    if (phase) {
      updatedContents = phase.contents;
      volume_ml = phase.volume_ml;
      currentTemp = phase.temperature_c;
      if (phase.vaporMass_g > 0) { hasGasOccurred = true; gasFormulaFinal = 'H2O'; gasColorFinal = '#ffffff'; }
    }
  }
  const updatedSubstances = updatedContents
    .filter(c => c.moles > moleThreshold && normalizeFormulaToken(c.formula) !== 'h2o')
    .map(c => c.formula);

  if (updatedSubstances.length === 0 && updatedContents.some(c => normalizeFormulaToken(c.formula) === 'h2o')) {
    updatedSubstances.push('H2O');
  }

  // 4. Calculate accurate pH from remaining strong acids / bases
  let strongAcidH_moles = 0;
  let strongBaseOH_moles = 0;

  for (const item of updatedContents) {
    if (!availableInBulk(item, moleThreshold) || item.phase !== 'aq') continue;
    const f = item.formula.toUpperCase();
    if (f === 'HCL' || f.includes('HNO3')) {
      strongAcidH_moles += item.moles;
    } else if (f.includes('H2SO4')) {
      strongAcidH_moles += item.moles * 2;
    } else if (f === 'NAOH' || f === 'KOH') {
      strongBaseOH_moles += item.moles;
    } else if (f.includes('CA(OH)2') || f.includes('BA(OH)2')) {
      strongBaseOH_moles += item.moles * 2;
    }
  }

  let finalPh = 7.0;
  const volL = Math.max(0.001, volume_ml / 1000.0);

  if (strongAcidH_moles > strongBaseOH_moles + 1e-5) {
    const netH = strongAcidH_moles - strongBaseOH_moles;
    const concH = netH / volL;
    finalPh = Math.max(0.1, Math.min(6.8, -Math.log10(concH)));
  } else if (strongBaseOH_moles > strongAcidH_moles + 1e-5) {
    const netOH = strongBaseOH_moles - strongAcidH_moles;
    const concOH = netOH / volL;
    const pOH = -Math.log10(concOH);
    finalPh = Math.min(14.0, Math.max(7.2, 14.0 - pOH));
  } else if (reactionsOccurred.length > 0) {
    const lastRx = reactionsOccurred[reactionsOccurred.length - 1].match;
    finalPh = typeof lastRx.resultingPh === 'function' ? lastRx.resultingPh(false, 1) : (lastRx.resultingPh ?? 7.0);
  }

  if (precise && (strongAcidH_moles > 0 || strongBaseOH_moles > 0)) {
    const net = (strongAcidH_moles - strongBaseOH_moles) / Math.max(1e-9, volume_ml / 1000);
    const discriminant = Math.sqrt(net * net + 4e-14);
    const hydrogen = net >= 0 ? (net + discriminant) / 2 : 2e-14 / (discriminant - net);
    finalPh = Math.max(0, Math.min(14, -Math.log10(hydrogen)));
  } else if (!precise) finalPh = Math.round(finalPh * 10) / 10;

  const aqueousEquilibrium = solveAqueousEquilibrium(updatedContents, volume_ml, currentTemp);
  if (aqueousEquilibrium) finalPh = aqueousEquilibrium.ph;
  const ferricState = aqueousEquilibrium ? null : ferricChlorideAqueousState(updatedContents, volume_ml, currentTemp);
  if (ferricState) finalPh = ferricState.ph;
  const aluminumState = aqueousEquilibrium || ferricState ? null : aluminumAqueousState(updatedContents, volume_ml, currentTemp);
  if (aluminumState) finalPh = aluminumState.ph;

  const copperProjectionContents = options.vesselContact ? partitionDryStock({ ...options.vesselContact,
    contents: updatedContents, volume_ml, temperature_c: currentTemp }).reactiveContents : updatedContents;
  const copperState = copperAmmoniaEquilibrium(copperProjectionContents, volume_ml, currentTemp, true);
  if (copperState) finalPh = copperState.state.ph;

  const iodinePresent = updatedContents.some(item => availableReagent(item, 'I2', 'aq', moleThreshold));
  if (iodinePresent) {
    // Starch binding is an optical equilibrium, not a fabricated I_starch molecule.
  }
  // Every bulk reaction product participates; added chunks and retained filter
  // cake are not suspended precipitate. Do not gate appearance on a short list
  // of familiar formulas or lose a second solid when the UI label changes.
  const components = precipitateComponents(updatedContents);
  const primary = components.reduce<(typeof components)[number] | undefined>(
    (largest, c) => !largest || c.mass_g > largest.mass_g ? c : largest, undefined);
  const precipitateAmount_g = components.reduce((sum, c) => sum + c.mass_g, 0);
  const hasPrecipitate = precipitateAmount_g > (precise ? 1e-12 : 0.005);
  const precipitateSubstance = primary?.formula;
  const precipitateColor = primary ? getPrecipitateProfile(primary.formula).color : undefined;

  // 6. Liquid color comes from the dissolved bulk inventory only.
  const liquidContents = updatedContents.filter(c => availableInBulk(c, moleThreshold)
    && reagentPhase(c) === 'aq' && c.liquidLayer !== 'organic');
  const hasPhenol = initialContents.length
    ? liquidContents.some(item => item.formula.toLowerCase().includes('phenolphthalein'))
    : initialSubstances.some(s => s.toLowerCase().includes('phenolphthalein'));
  let finalLiquidColor = '#f8fafc';

  if (iodinePresent) {
    const starch = initialContents.length ? updatedContents.some(item => availableInBulk(item, moleThreshold)
      && reagentPhase(item) === 'aq' && /^(starch|tinh bột)$/i.test(item.formula))
      : initialSubstances.some(formula => /^(starch|tinh bột)$/i.test(formula));
    finalLiquidColor = starch ? '#0f172a' : '#99621d';
  } else if (hasPhenol) {
    finalLiquidColor = finalPh >= 8.2 ? '#ec4899' : '#f8fafc';
  } else if (liquidContents.some(c => c.formula.includes('[Cu(NH3)4]') && c.moles > 1e-5)) {
    finalLiquidColor = '#1d4ed8'; // Royal blue
  } else if (liquidContents.some(c => (c.formula.includes('Fe(SCN)3') || c.formula.includes('[Fe(SCN)]Cl2')) && c.moles > 1e-5)) {
    finalLiquidColor = '#881337'; // Blood red
  } else if (liquidContents.some(c => chemicalFormulaMatches(c.formula, 'CuSO4') && c.moles > 1e-5)) {
    finalLiquidColor = '#38bdf8'; // Blue
  } else if (liquidContents.some(c => chemicalFormulaMatches(c.formula, 'KMnO4') && c.moles > 1e-5)) {
    finalLiquidColor = '#7e22ce'; // Purple
  } else if (liquidContents.some(c => chemicalFormulaMatches(c.formula, 'FeCl3') && c.moles > 1e-5)) {
    finalLiquidColor = '#ca8a04'; // Amber
  } else if (liquidContents.some(c => chemicalFormulaMatches(c.formula, 'FeSO4') && c.moles > 1e-5)) {
    finalLiquidColor = '#bbf7d0'; // Pale green
  } else if (reactionsOccurred.length > 0) {
    const lastRx = reactionsOccurred[reactionsOccurred.length - 1].match;
    finalLiquidColor = Object.values(lastRx.products).some(product => product.state === 's')
      ? '#f8fafc' : lastRx.resultingLiquidColor || '#f8fafc';
  }

  const ferricTint = ironTint({ contents: updatedContents, volume_ml });
  if (ferricTint && ironEquilibrium({ contents: updatedContents, volume_ml })) finalLiquidColor = ferricTint;
  const indicatorTint = aqueousEquilibrium ? solutionIndicatorColor(updatedContents, finalPh) : null;
  if (indicatorTint) finalLiquidColor = indicatorTint;
  if (copperState) finalLiquidColor = copperAmmoniaColor(copperProjectionContents, volume_ml);
  const thermallyBoiling = volume_ml > 0.5 && currentTemp >= aqueousBoilingPoint({ contents: updatedContents, volume_ml });

  // Consecutive solver refinements are a single observable step.
  for (let i = reactionsOccurred.length - 1; i > 0; i--) {
    if (reactionsOccurred[i].reactionId === reactionsOccurred[i - 1].reactionId) {
      reactionsOccurred[i - 1].xi += reactionsOccurred[i].xi;
      reactionsOccurred.splice(i, 1);
    }
  }
  // 7. Combined MixResult for UI display and history
  let combinedMixResult: MixResult | null = null;
  if (reactionsOccurred.length > 0) {
    const lastRx = reactionsOccurred[reactionsOccurred.length - 1].match;
    const combinedEquation = reactionsOccurred.map((r, i) => 
      reactionsOccurred.length > 1 ? `${i + 1}) ${r.equation}` : r.equation
    ).join(' | ');

    const combinedSummary = reactionsOccurred.map(r => r.summary).join(' ');

    combinedMixResult = {
      reaction_id: reactionsOccurred.map(r => r.reactionId).join('__'),
      summary: combinedSummary,
      equation: combinedEquation,
      ionic_equation: lastRx.ionic_equation,
      conditions: isHeated ? (lang === 'en' ? 'Under Bunsen Burner heating' : 'Có đun nóng dưới ngọn lửa') : undefined,
      reactants: initialSubstances,
      products: updatedSubstances,
      safety_notes: lang === 'en' ? (lastRx.safetyNotes_en || 'Standard laboratory PPE required.') : (lastRx.safetyNotes_vi || 'Cần tuân thủ quy tắc bảo hộ trong phòng thí nghiệm.'),
      observable_changes: lang === 'en' ? lastRx.observable_en : lastRx.observable_vi,
      new_vessel_state: {
        liquid_color: finalLiquidColor,
        liquid_level: Math.min(1.0, volume_ml / 250),
        temperature_c: Math.round(currentTemp * 10) / 10,
        has_precipitate: hasPrecipitate,
        precipitate_color: precipitateColor,
        precipitate_substance: precipitateSubstance,
        precipitate_amount_g: precipitateAmount_g > 0 ? (precise ? precipitateAmount_g : Math.round(precipitateAmount_g * 100) / 100) : undefined,
        is_boiling: thermallyBoiling,
        has_gas: hasGasOccurred,
        gas_color: gasColorFinal,
        is_explosion: isExplosionOccurred
      },
      effects: [
        ...(hasPrecipitate && reactionsOccurred.some(r => Object.values(r.match.products).some(p => p.state === 's'))
          ? [{ type: 'PRECIPITATE' as const, duration: 3, color: precipitateColor }] : []),
        ...(hasGasOccurred ? [{ type: 'GAS' as const, duration: 4, color: gasColorFinal }] : []),
        ...(thermallyBoiling ? [{ type: 'BOIL' as const, duration: 5 }] : []),
        { type: 'COLOR_CHANGE' as const, duration: 2, color: finalLiquidColor }
      ],
      confidence: 1.0,
      is_dangerous: isExplosionOccurred || reactionsOccurred.some(r => r.match.isDangerous),
      warning_message: lastRx.isDangerous ? (lang === 'en' ? lastRx.safetyNotes_en : lastRx.safetyNotes_vi) : undefined
    };
  }

  return {
    reactionsOccurred,
    stockMotion: contactMotion,
    updatedContents,
    updatedSubstances,
    finalTemperature_c: precise ? currentTemp : Math.round(currentTemp * 10) / 10,
    finalVolume_ml: volume_ml,
    finalPh,
    ...aqueousModelFields(aqueousEquilibrium),
    ...(ferricState ? { phModel: currentTemp === 25 ? 'ideal_aqueous_25c' as const : 'ideal_aqueous_temperature' as const,
      phReferenceTemperature_c: currentTemp } : {}),
    ...(aluminumState ? { phModel: currentTemp === 25 ? 'ideal_aqueous_25c' as const : 'ideal_aqueous_temperature' as const,
      phReferenceTemperature_c: currentTemp } : {}),
    ...(copperState ? { phModel: currentTemp === 25 ? 'ideal_aqueous_25c' as const : 'ideal_aqueous_temperature' as const, phReferenceTemperature_c: currentTemp } : {}),
    finalLiquidColor,
    finalTurbidity: clearedPrecipitateTurbidity({ contents: initialContents }, updatedContents),
    hasPrecipitate,
    precipitateColor,
    precipitateSubstance,
    precipitateAmount_g: precipitateAmount_g > 0 ? (precise ? precipitateAmount_g : Math.round(precipitateAmount_g * 100) / 100) : undefined,
    hasGas: hasGasOccurred,
    gasColor: gasColorFinal,
    gasFormula: gasFormulaFinal,
    isBoiling: thermallyBoiling,
    isExplosion: isExplosionOccurred,
    combinedMixResult
  };
}

export function evaluateLocalChemistry(
  substances: string[], 
  currentVolume_ml: number, 
  temperature_c: number, 
  isHeated: boolean,
  lang: 'en' | 'vi' = 'vi',
  contents?: SubstanceContent[]
): MixResult | null {
  if (!substances || substances.length === 0) return null;

  // Quantity-aware canonical key (P2.10)
  const volBucket = Math.round(currentVolume_ml / 10) * 10;
  const canonicalKey = `${getCanonicalReactionKey(substances, isHeated, temperature_c, lang)}_v${volBucket}`;
  const cached = contents?.length ? undefined : chemistryCache.get(canonicalKey);
  if (cached) {
    return cached;
  }

  const multiStep = executeMultiStepReactions(
    contents || [],
    substances,
    currentVolume_ml,
    temperature_c,
    isHeated,
    lang
  );

  if (multiStep.reactionsOccurred.length > 0 && multiStep.combinedMixResult) {
    if (multiStep.reactionsOccurred.length === 1) {
      multiStep.combinedMixResult.reaction_id = multiStep.reactionsOccurred[0].reactionId;
    }
    if (!contents?.length) chemistryCache.set(canonicalKey, multiStep.combinedMixResult);
    return multiStep.combinedMixResult;
  }

  return null;
}

// Load cached reactions on bootstrap
export function initReactionCache() {
  // chemistryCache automatically hydrates on initialization
}
