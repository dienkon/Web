import { uiText } from '../utils/uiText';

export type BurnerReactionKind =
  | 'flame_test'
  | 'combustion_sparks'
  | 'gas_sublimation'
  | 'flammable_surge'
  | 'steam_quench'
  | 'refuel_safe'
  | 'prime_unlit'
  | 'incandescent_glow';

export type BurnerReactionSound = 'flare' | 'crackle' | 'sizzle' | 'pop' | 'whoosh' | 'refuel';

export type CobaltFilterBehavior = 'masked' | 'enhanced' | 'neutral';

export interface BurnerReactionSpec {
  id: string;
  kind: BurnerReactionKind;
  chemical: string;
  /** Optional key matching FLAME_TEST_COLORS ('Li'|'Na'|'K'|'Ca'|'Sr'|'Cu'|'Ba'|'B') */
  flameTestElement?: 'Li' | 'Na' | 'K' | 'Ca' | 'Sr' | 'Cu' | 'Ba' | 'B';
  /** Key used for the Lab Skills flame discovery atlas */
  discoveryKey?: string;
  primaryColor: string;
  secondaryColor: string;
  sparkColor?: string;
  sparkCount: number;
  sparkRate: number;
  smokeColor?: string;
  smokeDensity: number;
  flareBoost: number;
  turbulence: number;
  flashIntensity: number;
  cameraShake: number;
  peakTemp_c: number;
  duration_s: number;
  spectralLines_nm: number[];
  cobaltBehavior: CobaltFilterBehavior;
  soundKind: BurnerReactionSound;
  equation: string;
  name_vi: string;
  name_en: string;
  observation_vi: string;
  observation_en: string;
  safetyNote_vi?: string;
  safetyNote_en?: string;
  isDangerous: boolean;
  /** Optional extra ethanol consumed or refilled (positive = refill, negative = surge burn) */
  fuelDelta_ml?: number;
  /** Optional tendency to dampen/flicker the wick (0..1) */
  dampenFactor?: number;
}

export interface ActiveBurnerReaction extends BurnerReactionSpec {
  startedAt_ms: number;
  elapsed_s: number;
}

export interface FlameCatalogHighlight {
  badgeColor: string;
  label_vi: string;
  label_en: string;
  category: 'emission' | 'sparks' | 'sublimation' | 'flammable';
}

function normalizeFormula(raw: string): string {
  return raw.trim();
}

function baseSymbol(raw: string): string {
  const cleaned = raw.trim();
  const parenIdx = cleaned.indexOf('(');
  const head = parenIdx > 0 ? cleaned.slice(0, parenIdx).trim() : cleaned;
  return head.replace(/\s+/g, '');
}

const ETHANOL_FORMULAS = new Set(['C2H5OH', 'CH3CH2OH', 'Ethanol']);
const FLAMMABLE_SOLVENTS = new Set(['C2H5OH', 'CH3OH', 'CH3COCH3', 'Hexane', 'C6H14', 'CH3COOH (glacial)']);
const WATER_FORMULAS = new Set(['H2O', 'CO2(aq)']);
const ACID_FORMULAS = new Set(['HCl (dil)', 'HCl', 'H2SO4 (dil)', 'H2SO4 (conc)', 'H2SO4', 'HNO3 (conc)', 'HNO3', 'CH3COOH (dil)', 'CH3COOH', 'H2C2O4']);

/**
 * Resolve the scientific flame reaction when a chemical is dropped into an alcohol burner.
 */
export function resolveBurnerChemicalReaction(
  formula: string,
  isLit: boolean,
  fuelLevel_ml = 120,
  maxFuel_ml = 150,
): BurnerReactionSpec {
  const chem = normalizeFormula(formula);
  const base = baseSymbol(chem);

  // 1. UNLIT BURNER: Ethanol safely refuels; other chemicals prime the wick/gauze for ignition
  if (!isLit) {
    if (ETHANOL_FORMULAS.has(chem) || ETHANOL_FORMULAS.has(base)) {
      const space = Math.max(0, maxFuel_ml - fuelLevel_ml);
      const added = Math.min(space, 45);
      return {
        id: 'refuel_ethanol',
        kind: 'refuel_safe',
        chemical: chem,
        primaryColor: '#38bdf8',
        secondaryColor: '#bae6fd',
        sparkCount: 0,
        sparkRate: 0,
        smokeDensity: 0,
        flareBoost: 1,
        turbulence: 1,
        flashIntensity: 0,
        cameraShake: 0,
        peakTemp_c: 25,
        duration_s: 1.5,
        spectralLines_nm: [],
        cobaltBehavior: 'neutral',
        soundKind: 'refuel',
        equation: 'C2H5OH (bình kho) → Bình chứa đèn cồn (an toàn khi tắt lửa)',
        name_vi: uiText('Châm cồn an toàn vào đèn cồn'),
        name_en: 'Safe Ethanol Refueling',
        observation_vi: added > 0.1
          ? uiText(`Đã nạp thêm ${added.toFixed(1)} mL cồn 96° vào bầu đèn khi đèn đang tắt — đúng quy trình an toàn phòng thí nghiệm!`)
          : uiText('Bầu đèn cồn đã đầy (150 mL). Có thể bật đèn cồn để sử dụng ngay.'),
        observation_en: added > 0.1
          ? `Safely refilled ${added.toFixed(1)} mL of 96% ethanol into the unlit burner reservoir.`
          : 'Alcohol lamp reservoir is already full (150 mL).',
        isDangerous: false,
        fuelDelta_ml: added,
      };
    }

    return {
      id: `prime_${base.toLowerCase()}`,
      kind: 'prime_unlit',
      chemical: chem,
      primaryColor: '#f59e0b',
      secondaryColor: '#fde68a',
      sparkCount: 0,
      sparkRate: 0,
      smokeDensity: 0,
      flareBoost: 1,
      turbulence: 1,
      flashIntensity: 0,
      cameraShake: 0,
      peakTemp_c: 25,
      duration_s: 2.0,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: `${chem} (mẫu đặt sẵn trên đèn cồn chưa châm lửa)`,
      name_vi: uiText(`Đã đặt mẫu ${chem} lên đèn cồn`),
      name_en: `Sample ${chem} Primed on Burner`,
      observation_vi: uiText(`Mẫu ${chem} đang nằm sẵn tại đầu bấc / lưới tản nhiệt. Hãy bật đèn cồn (nhấp vào đèn hoặc phím B) để quan sát phản ứng ngọn lửa ngay lập tức!`),
      observation_en: `Sample ${chem} is primed on the burner. Ignite the lamp (click burner or press B) to trigger the flame reaction immediately!`,
      isDangerous: false,
    };
  }

  // 2. LIT BURNER — FLAMMABLE ORGANIC SOLVENTS (Dangerous flash surge!)
  if (FLAMMABLE_SOLVENTS.has(chem) || FLAMMABLE_SOLVENTS.has(base)) {
    const isHexane = chem === 'Hexane' || base === 'C6H14';
    const isAcetone = chem === 'CH3COCH3';
    const isGlacial = chem === 'CH3COOH (glacial)';
    const eq = isHexane
      ? '2C6H14 + 19O2 → 12CO2↑ + 14H2O↑ (bùng cháy & muội than)'
      : isAcetone
        ? 'CH3COCH3 + 4O2 → 3CO2↑ + 3H2O↑ (bùng lửa tức thời)'
        : isGlacial
          ? 'CH3COOH + 2O2 → 2CO2↑ + 2H2O↑ (hơi axit bốc cháy)'
          : 'C2H5OH + 3O2 → 2CO2↑ + 3H2O↑ (cháy bùng ngược)';
    return {
      id: `flammable_${base.toLowerCase()}`,
      kind: 'flammable_surge',
      chemical: chem,
      discoveryKey: 'flammable_safety',
      primaryColor: isHexane ? '#f97316' : isAcetone ? '#fbbf24' : '#38bdf8',
      secondaryColor: isHexane ? '#fde047' : '#fb923c',
      sparkColor: '#fb923c',
      sparkCount: 28,
      sparkRate: 24,
      smokeColor: isHexane ? '#1e293b' : isAcetone ? '#334155' : '#94a3b8',
      smokeDensity: isHexane ? 0.85 : isAcetone ? 0.55 : 0.25,
      flareBoost: isHexane ? 2.45 : isAcetone ? 2.25 : 2.1,
      turbulence: 2.6,
      flashIntensity: 2.6,
      cameraShake: 0.26,
      peakTemp_c: isHexane ? 1380 : 1260,
      duration_s: 4.5,
      spectralLines_nm: [431, 516],
      cobaltBehavior: 'neutral',
      soundKind: 'whoosh',
      equation: eq,
      name_vi: isHexane
        ? uiText('Bùng lửa dung môi Hexane & khói muội đen!')
        : isAcetone
          ? uiText('Bùng lửa hơi Acetone dễ cháy!')
          : uiText('Cảnh báo: Cháy bùng khi rót cồn vào lửa đang cháy!'),
      name_en: isHexane
        ? 'Hexane Flash Flare & Sooty Flame!'
        : isAcetone
          ? 'Volatile Acetone Flash Flare!'
          : 'Danger: Flash Flare from Pouring Fuel on Open Flame!',
      observation_vi: isHexane
        ? uiText('Hơi Hexane bốc cháy bùng dữ dội tạo ngọn lửa cam cao vút kèm khói muội than đen do cháy không hoàn toàn.')
        : uiText('Hơi dung môi hữu cơ bốc cháy bùng lên dữ dội! Trong phòng thí nghiệm thực tế, tuyệt đối không rót cồn hoặc dung môi dễ cháy vào đèn cồn đang cháy — phải đậy nắp tắt lửa trước.'),
      observation_en: isHexane
        ? 'Hexane vapor ignites into a tall luminous orange fireball with dark carbon soot wisps.'
        : 'Volatile organic vapor flashes upward violently! Never pour ethanol or flammable solvents onto a lit burner—extinguish the lamp first.',
      safetyNote_vi: uiText('NGUY HIỂM CHÁY NỔ: Luôn đậy nắp tắt đèn cồn và chờ nguội trước khi châm thêm cồn hoặc dùng dung môi dễ cháy gần ngọn lửa.'),
      safetyNote_en: 'FIRE HAZARD: Always snuff the alcohol burner and let it cool before refueling or handling volatile flammable solvents.',
      isDangerous: true,
      fuelDelta_ml: -0.35,
    };
  }

  // 3. PYROTECHNIC METALS & COMBUSTION REACTIONS
  if (base === 'Mg') {
    return {
      id: 'combustion_mg',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'Mg',
      primaryColor: '#ffffff',
      secondaryColor: '#e0f2fe',
      sparkColor: '#ffffff',
      sparkCount: 64,
      sparkRate: 48,
      smokeColor: '#f8fafc',
      smokeDensity: 0.95,
      flareBoost: 2.35,
      turbulence: 2.3,
      flashIntensity: 3.9,
      cameraShake: 0.22,
      peakTemp_c: 3100,
      duration_s: 6.5,
      spectralLines_nm: [518, 383],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: '2Mg(s) + O2(g) → 2MgO(s)  (ΔH° = -1203,4 kJ/mol)',
      name_vi: uiText('Đốt cháy Magnesium — Chớp sáng trắng chói lòa!'),
      name_en: 'Magnesium Combustion — Blinding White Flare!',
      observation_vi: uiText('Magnesium cháy bùng cực mạnh (~3100 °C), phát ra ánh sáng trắng chói giàu tia UV, bắn tia lửa sáng rực và tạo đám khói trắng dày đặc của bột MgO.'),
      observation_en: 'Magnesium burns violently (~3100 °C) with dazzling actinic white light, incandescent sparks, and dense white MgO smoke.',
      safetyNote_vi: uiText('CẢNH BÁO TIA UV: Không nhìn trực tiếp bằng mắt trần vào dải Mg đang cháy; không dùng nước hoặc CO₂ để dập lửa Mg.'),
      safetyNote_en: 'UV EYE HAZARD: Do not stare directly at burning magnesium; never extinguish with water or CO₂.',
      isDangerous: true,
    };
  }

  if (base === 'Fe') {
    return {
      id: 'combustion_fe',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'Fe',
      primaryColor: '#fb923c',
      secondaryColor: '#fef08a',
      sparkColor: '#fbbf24',
      sparkCount: 56,
      sparkRate: 52,
      smokeColor: '#cbd5e1',
      smokeDensity: 0.22,
      flareBoost: 1.55,
      turbulence: 1.85,
      flashIntensity: 1.6,
      cameraShake: 0.08,
      peakTemp_c: 1550,
      duration_s: 7.0,
      spectralLines_nm: [527, 438],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: '3Fe(s) + 2O2(g) → Fe3O4(s)  (oxit sắt từ)',
      name_vi: uiText('Đốt mạt Sắt — Mưa tia lửa vàng cam phân nhánh!'),
      name_en: 'Iron Filings Sparkler Shower!',
      observation_vi: uiText('Các hạt sắt nóng đỏ cháy trong oxi không khí tạo thành mưa tia lửa vàng cam lấp lánh dạng pháo bông, phát tiếng lách tách đặc trưng và sinh xỉ oxit sắt từ Fe₃O₄.'),
      observation_en: 'Incandescent iron filings oxidize rapidly into branching golden-orange sparkler trails with crackling embers.',
      isDangerous: false,
    };
  }

  if (base === 'Al') {
    return {
      id: 'combustion_al',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'Al',
      primaryColor: '#e2e8f0',
      secondaryColor: '#f8fafc',
      sparkColor: '#f1f5f9',
      sparkCount: 44,
      sparkRate: 36,
      smokeColor: '#f1f5f9',
      smokeDensity: 0.55,
      flareBoost: 1.85,
      turbulence: 1.9,
      flashIntensity: 2.5,
      cameraShake: 0.12,
      peakTemp_c: 2450,
      duration_s: 6.0,
      spectralLines_nm: [396],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: '4Al(s) + 3O2(g) → 2Al2O3(s)  (ΔH° = -3351,4 kJ/mol)',
      name_vi: uiText('Đốt cháy Nhôm — Tia lửa trắng bạc rực sáng'),
      name_en: 'Aluminium Combustion — Silver-White Sparks',
      observation_vi: uiText('Nhôm cháy sáng rực với chùm tia lửa trắng bạc nóng chảy và màn khói trắng mịn Al₂O₃ bay lên.'),
      observation_en: 'Aluminium burns intensely with shimmering silver-white sparks and fine white Al₂O₃ fume.',
      isDangerous: false,
    };
  }

  if (base === 'Zn') {
    return {
      id: 'combustion_zn',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'Zn',
      primaryColor: '#67e8f9',
      secondaryColor: '#ecfeff',
      sparkColor: '#a5f3fc',
      sparkCount: 32,
      sparkRate: 24,
      smokeColor: '#f8fafc',
      smokeDensity: 0.72,
      flareBoost: 1.55,
      turbulence: 1.65,
      flashIntensity: 1.5,
      cameraShake: 0.06,
      peakTemp_c: 1350,
      duration_s: 6.5,
      spectralLines_nm: [481, 472, 636],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: '2Zn(s) + O2(g) → 2ZnO(s)',
      name_vi: uiText('Đốt Kẽm — Ngọn lửa xanh trắng & khói bông ZnO'),
      name_en: 'Zinc Combustion — Blue-White Flame & ZnO Wool',
      observation_vi: uiText('Kẽm cháy với ngọn lửa xanh lam–trắng sáng kèm tia lửa mảnh và sợi khói trắng bông ZnO bay lơ lửng.'),
      observation_en: 'Zinc burns with a luminous bluish-white flame and delicate rising wisps of white ZnO smoke.',
      isDangerous: false,
    };
  }

  if (base === 'Li') {
    return {
      id: 'combustion_li_metal',
      kind: 'combustion_sparks',
      chemical: chem,
      flameTestElement: 'Li',
      discoveryKey: 'Li',
      primaryColor: '#dc2626',
      secondaryColor: '#fca5a5',
      sparkColor: '#ef4444',
      sparkCount: 42,
      sparkRate: 30,
      smokeColor: '#f8fafc',
      smokeDensity: 0.72,
      flareBoost: 2.0,
      turbulence: 2.0,
      flashIntensity: 2.4,
      cameraShake: 0.14,
      peakTemp_c: 1350,
      duration_s: 6.0,
      spectralLines_nm: [670.8, 610.4],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: '4Li(s) + O2(g) → 2Li2O(s)',
      name_vi: uiText('Đốt kim loại Liti — Ngọn lửa Đỏ son rực rỡ (670.8 nm)!'),
      name_en: 'Lithium Combustion — Vivid Carmine-Red Flame (670.8 nm)!',
      observation_vi: uiText('Liti nóng chảy và cháy sáng chói với ngọn lửa màu đỏ son đặc trưng (vạch phổ 670.8 nm) kèm khói trắng mịn Li₂O.'),
      observation_en: 'Metallic lithium burns intensely with a brilliant carmine-red flame (670.8 nm) and fine white Li₂O smoke.',
      safetyNote_vi: uiText('Kim loại kiềm cháy mạnh; không dập bằng nước, chỉ dùng cát khô hoặc bình chữa cháy loại D.'),
      safetyNote_en: 'Reactive alkali metal fire; never extinguish with water.',
      isDangerous: true,
    };
  }

  if (base === 'Be') {
    return {
      id: 'combustion_be',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'Be',
      primaryColor: '#f8fafc',
      secondaryColor: '#e0f2fe',
      sparkColor: '#ffffff',
      sparkCount: 38,
      sparkRate: 28,
      smokeColor: '#f1f5f9',
      smokeDensity: 0.85,
      flareBoost: 1.95,
      turbulence: 1.85,
      flashIntensity: 2.9,
      cameraShake: 0.1,
      peakTemp_c: 2600,
      duration_s: 5.5,
      spectralLines_nm: [332.1],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: '2Be(s) + O2(g) → 2BeO(s)',
      name_vi: uiText('Đốt Beri ở nhiệt độ cao — Ánh trắng chói & Cảnh báo độc BeO!'),
      name_en: 'Beryllium High-Heat Combustion — White Glare & Toxic BeO Hazard!',
      observation_vi: uiText('Mảnh Beri phát sáng trắng chói ở nhiệt độ rất cao tạo lớp bột trắng BeO; bụi BeO cực độc với phổi (bệnh berylliosis).'),
      observation_en: 'Beryllium burns with an intense white glow forming white BeO fume; BeO dust is acutely toxic if inhaled.',
      safetyNote_vi: uiText('CỰC ĐỘC ĐƯỜNG HÔ HẤP: Tuyệt đối chỉ thao tác trong tủ hút kín với bảo hộ chuyên dụng.'),
      safetyNote_en: 'EXTREME RESPIRATORY HAZARD: Perform strictly inside a sealed fume hood.',
      isDangerous: true,
    };
  }

  if (base === 'B' || base === 'H3BO3' || base === 'Na2B4O7') {
    const isElementalB = base === 'B';
    return {
      id: isElementalB ? 'combustion_boron' : 'flame_boron',
      kind: isElementalB ? 'combustion_sparks' : 'flame_test',
      chemical: chem,
      flameTestElement: 'B',
      discoveryKey: 'B',
      primaryColor: '#22c55e',
      secondaryColor: '#86efac',
      sparkColor: '#4ade80',
      sparkCount: isElementalB ? 36 : 16,
      sparkRate: isElementalB ? 26 : 12,
      smokeColor: '#f1f5f9',
      smokeDensity: isElementalB ? 0.55 : 0.22,
      flareBoost: 1.75,
      turbulence: 1.6,
      flashIntensity: 1.7,
      cameraShake: 0.04,
      peakTemp_c: isElementalB ? 1650 : 950,
      duration_s: 7.5,
      spectralLines_nm: [546, 518, 492],
      cobaltBehavior: 'neutral',
      soundKind: isElementalB ? 'crackle' : 'flare',
      equation: isElementalB
        ? '4B(s) + 3O2(g) → 2B2O3(s)  (ngọn lửa xanh ngọc Bo)'
        : 'H3BO3 + 3CH3OH ⇌ B(OCH3)3↑ + 3H2O  →  lửa xanh ngọc lục bảo (546 nm)',
      name_vi: uiText(isElementalB ? 'Đốt Bo vô định hình — Ngọn lửa Xanh ngọc lục bảo!' : 'Thử lửa Bo (H₃BO₃) — Ngọn lửa Xanh ngọc lục bảo (546 nm)!'),
      name_en: isElementalB ? 'Boron Combustion — Emerald-Green Flame!' : 'Boron Flame Test — Vivid Emerald-Green (546 nm)!',
      observation_vi: uiText('Phát xạ phân tử BO₂* nhuộm toàn bộ ngọn lửa thành màu xanh lục ngọc bích sáng rực cực kỳ đặc trưng không có muội đen.'),
      observation_en: 'Excited BO₂* molecular bands paint the entire flame a luminous, soot-free emerald green (546 nm).',
      isDangerous: false,
    };
  }

  if (base === 'P' || base === 'P4') {
    const isWhiteP = base === 'P4';
    return {
      id: isWhiteP ? 'combustion_p4' : 'combustion_p',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'P',
      primaryColor: '#fef08a',
      secondaryColor: '#ffffff',
      sparkColor: '#fde047',
      sparkCount: isWhiteP ? 68 : 52,
      sparkRate: isWhiteP ? 50 : 38,
      smokeColor: '#ffffff',
      smokeDensity: 1.0,
      flareBoost: isWhiteP ? 2.45 : 2.15,
      turbulence: 2.35,
      flashIntensity: isWhiteP ? 3.8 : 3.2,
      cameraShake: isWhiteP ? 0.2 : 0.14,
      peakTemp_c: isWhiteP ? 2600 : 2100,
      duration_s: 7.5,
      spectralLines_nm: [526, 560],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: isWhiteP
        ? 'P4(s) + 5O2(g) → P4O10(s)  (khói trắng dày đặc như tuyết)'
        : '4P(s) + 5O2(g) → 2P2O5(s)  (ΔH° = -2984 kJ/mol)',
      name_vi: uiText(isWhiteP ? 'Photpho trắng (P₄) — Tự bốc cháy sáng như mặt trời & Khói trắng P₄O₁₀!' : 'Đốt Photpho đỏ (P) — Cháy sáng vàng-trắng & Khói trắng dày P₄O₁₀!'),
      name_en: isWhiteP ? 'White Phosphorus (P₄) — Pyrophoric Sun Flare & Billowing P₄O₁₀ Smoke!' : 'Red Phosphorus Combustion — Brilliant Sun-White Flare & Dense P₄O₁₀ Smoke!',
      observation_vi: uiText('Photpho cháy bùng phát sáng vàng-trắng chói lòa như mặt trời thu nhỏ, bắn tia sáng và cuồn cuộn phun cột khói trắng dày đặc như tuyết của P₄O₁₀ (gặp ẩm hóa axit H₃PO₄).'),
      observation_en: 'Phosphorus erupts in a dazzling yellow-white sun-like flare pouring towering clouds of dense snow-white P₄O₁₀ smoke.',
      safetyNote_vi: uiText('CẢNH BÁO: Khói P₄O₁₀ gây kích ứng mạnh (hóa H₃PO₄ khi gặp ẩm); Photpho trắng P₄ rất độc và tự bốc cháy trong không khí.'),
      safetyNote_en: 'HAZARD: Dense P₄O₁₀ smoke hydrolyzes to corrosive H₃PO₄; white phosphorus is pyrophoric and acutely toxic.',
      isDangerous: true,
    };
  }

  if (base === 'H2' || base === 'CH4' || base === 'C2H2' || base === 'C2H4') {
    const isH2 = base === 'H2';
    const isC2H2 = base === 'C2H2';
    return {
      id: `combustion_gas_${base.toLowerCase()}`,
      kind: 'flammable_surge',
      chemical: chem,
      discoveryKey: base,
      primaryColor: isH2 ? '#60a5fa' : isC2H2 ? '#fef08a' : '#f97316',
      secondaryColor: isH2 ? '#fde68a' : '#fb923c',
      sparkColor: isH2 ? '#fef08a' : '#fbbf24',
      sparkCount: isH2 ? 26 : 30,
      sparkRate: 24,
      smokeColor: isC2H2 ? '#1f2937' : '#f8fafc',
      smokeDensity: isC2H2 ? 0.78 : 0.25,
      flareBoost: isH2 ? 2.2 : 1.95,
      turbulence: 2.4,
      flashIntensity: isH2 ? 2.4 : 1.9,
      cameraShake: isH2 ? 0.18 : 0.1,
      peakTemp_c: isC2H2 ? 2400 : 1950,
      duration_s: isH2 ? 3.2 : 4.8,
      spectralLines_nm: isH2 ? [656, 486] : [516, 431],
      cobaltBehavior: 'neutral',
      soundKind: isH2 ? 'pop' : 'whoosh',
      equation: isH2
        ? '2H2(g) + O2(g) → 2H2O(g)  (tiếng nổ pop test đặc trưng)'
        : isC2H2
          ? '2C2H2(g) + 5O2(g) → 4CO2(g) + 2H2O(g)'
          : `${base}(g) + O2(g) → CO2(g) + H2O(g)`,
      name_vi: uiText(isH2 ? 'Đốt khí H₂ — Tiếng nổ "pốc" & Ngọn lửa xanh mờ–vàng cam!' : isC2H2 ? 'Đốt khí Axetilen C₂H₂ — Lửa chói sáng kèm muội đen!' : `Đốt khí ${base} — Bùng cháy mạnh!`),
      name_en: isH2 ? 'Hydrogen Ignition — Crisp "Pop" Test & Faint Blue-Orange Flash!' : isC2H2 ? 'Acetylene Combustion — Luminous Flame & Carbon Soot!' : `${base} Gas Ignition Flare!`,
      observation_vi: uiText(isH2
        ? 'Khí H₂ gặp lửa bùng cháy cực nhanh với tiếng nổ "pốc" giòn đặc trưng, ánh lửa xanh mờ pha vàng cam sạch không khói muội.'
        : isC2H2
          ? 'Khí C₂H₂ cháy cực sáng vàng-trắng kèm nhiều muội than đen bay lên do hàm lượng cacbon cao.'
          : `Dòng khí ${base} bùng cháy tỏa nhiệt mạnh tạo ngọn lửa cam-xanh bốc cao.`),
      observation_en: isH2
        ? 'Hydrogen ignites rapidly with a sharp characteristic barking pop and clean pale-blue/orange flash.'
        : isC2H2
          ? 'Acetylene burns brilliantly with a luminous yellow-white flame trailing dark carbon soot.'
          : `${base} gas ignites with a sudden energetic combustion flare.`,
      isDangerous: true,
    };
  }

  if (base === 'Ne' || base === 'N2') {
    const isLiquidN2 = chem.toLowerCase().includes('(l)');
    return {
      id: isLiquidN2 ? 'cryo_liquid_n2' : `inert_gas_${base.toLowerCase()}`,
      kind: 'steam_quench',
      chemical: chem,
      primaryColor: '#93c5fd',
      secondaryColor: '#e2e8f0',
      sparkCount: 0,
      sparkRate: 0,
      smokeColor: '#f8fafc',
      smokeDensity: isLiquidN2 ? 1.0 : 0.1,
      flareBoost: isLiquidN2 ? 0.35 : 0.72,
      turbulence: isLiquidN2 ? 2.1 : 1.1,
      flashIntensity: 0,
      cameraShake: 0,
      peakTemp_c: isLiquidN2 ? 120 : 420,
      duration_s: isLiquidN2 ? 5.5 : 3.0,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: isLiquidN2 ? 'sizzle' : 'whoosh',
      equation: isLiquidN2
        ? 'N2(l, -196 °C) → N2(g)↑  (bay hơi siêu lạnh dập lửa & phun thác sương trắng)'
        : `${base}(g) — Khí trơ, không duy trì sự cháy`,
      name_vi: uiText(isLiquidN2 ? 'Nitơ lỏng (-196 °C) — Sôi Leidenfrost & Thác sương trắng lạnh!' : `Khí trơ ${base} — Không cháy, làm dịu ngọn lửa`),
      name_en: isLiquidN2 ? 'Liquid Nitrogen (-196 °C) — Cryogenic Fog Cascade!' : `Inert ${base} Gas — Non-Flammable Flame Dampening`,
      observation_vi: uiText(isLiquidN2
        ? 'Nitơ lỏng ở -196 °C sôi dữ dội tức thời, ngưng tụ ẩm thành thác sương mù trắng dày đổ tràn xuống mặt bàn và làm tắt dịu lửa.'
        : `Khí ${base} hoàn toàn trơ về mặt hóa học, không bắt lửa (khí Neon chỉ phát sáng đỏ cam 640 nm trong ống phóng điện cao áp).`),
      observation_en: isLiquidN2
        ? 'Cryogenic liquid nitrogen (-196 °C) flashes into dense heavy white fog cascading downward and quenching the flame.'
        : `${base} is chemically inert and non-flammable (Neon only glows red-orange at 640 nm under high-voltage discharge).`,
      isDangerous: false,
      dampenFactor: isLiquidN2 ? 0.65 : 0.25,
    };
  }

  if (base === 'CO2' && chem.toLowerCase().includes('(s)')) {
    return {
      id: 'cryo_dry_ice',
      kind: 'steam_quench',
      chemical: chem,
      primaryColor: '#e0f2fe',
      secondaryColor: '#f8fafc',
      sparkCount: 0,
      sparkRate: 0,
      smokeColor: '#f8fafc',
      smokeDensity: 0.96,
      flareBoost: 0.42,
      turbulence: 1.9,
      flashIntensity: 0,
      cameraShake: 0,
      peakTemp_c: 180,
      duration_s: 5.5,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: 'CO2(s, -78.5 °C) → CO2(g)↑  (thăng hoa lạnh dập ngọn lửa cồn)',
      name_vi: uiText('Đá khô CO₂ (-78,5 °C) — Thăng hoa sương trắng nặng & dập lửa'),
      name_en: 'Dry Ice CO₂ (-78.5 °C) — Heavy Cryogenic Fog & Flame Quench',
      observation_vi: uiText('Đá khô thăng hoa mạnh tạo làn khói sương trắng lạnh nặng chìm xuống bàn và đẩy O₂ làm dịu tắt ngọn lửa đèn cồn (trừ đám cháy kim loại Mg!).'),
      observation_en: 'Solid CO₂ sublimes into heavy cascading white fog that displaces oxygen and quenches alcohol flames (but NOT burning Mg!).',
      isDangerous: false,
      dampenFactor: 0.58,
    };
  }

  if (base === 'Na') {
    return {
      id: 'combustion_na_metal',
      kind: 'combustion_sparks',
      chemical: chem,
      flameTestElement: 'Na',
      discoveryKey: 'Na',
      primaryColor: '#f59e0b',
      secondaryColor: '#fef08a',
      sparkColor: '#fbbf24',
      sparkCount: 48,
      sparkRate: 35,
      smokeColor: '#f8fafc',
      smokeDensity: 0.75,
      flareBoost: 2.15,
      turbulence: 2.25,
      flashIntensity: 2.7,
      cameraShake: 0.22,
      peakTemp_c: 1650,
      duration_s: 7.5,
      spectralLines_nm: [589.0, 589.6],
      cobaltBehavior: 'masked',
      soundKind: 'pop',
      equation: '2Na(s) + O2(g) → Na2O2(s) / 4Na + O2 → 2Na2O',
      name_vi: uiText('Đốt kim loại Natri — Ngọn lửa vàng rực chói (589 nm)!'),
      name_en: 'Sodium Metal Combustion — Intense Golden-Yellow Flare!',
      observation_vi: uiText('Natri nóng chảy và bốc cháy mãnh liệt với ngọn lửa vàng rực đặc trưng (vạch kép D 589 nm), bắn tia lửa vàng và tạo khói trắng Na₂O/Na₂O₂.'),
      observation_en: 'Sodium melts and ignites vigorously with blinding 589 nm yellow emission, golden sparks, and white oxide smoke.',
      safetyNote_vi: uiText('NGUY HIỂM KIM LOẠI KIỀM: Kim loại Na cháy rất mạnh, gây bỏng kiềm; không được dùng nước để dập tắt.'),
      safetyNote_en: 'ALKALI METAL HAZARD: Burning sodium produces corrosive fumes and reacts explosively with water.',
      isDangerous: true,
    };
  }

  if (base === 'K') {
    return {
      id: 'combustion_k_metal',
      kind: 'combustion_sparks',
      chemical: chem,
      flameTestElement: 'K',
      discoveryKey: 'K',
      primaryColor: '#c084fc',
      secondaryColor: '#f5d0fe',
      sparkColor: '#d8b4fe',
      sparkCount: 52,
      sparkRate: 38,
      smokeColor: '#f3e8ff',
      smokeDensity: 0.75,
      flareBoost: 2.25,
      turbulence: 2.4,
      flashIntensity: 2.6,
      cameraShake: 0.24,
      peakTemp_c: 1700,
      duration_s: 7.5,
      spectralLines_nm: [404.4, 766.5],
      cobaltBehavior: 'enhanced',
      soundKind: 'pop',
      equation: 'K(s) + O2(g) → KO2(s)  (kali supeoxit)',
      name_vi: uiText('Đốt kim loại Kali — Ngọn lửa tím hoa cà bùng nổ!'),
      name_en: 'Potassium Metal Combustion — Lilac-Violet Flare!',
      observation_vi: uiText('Kali bốc cháy tức thời với ngọn lửa tím hoa cà rực rỡ (404/766 nm), tiếng nổ lách tách mạnh và chùm tia lửa ánh tím.'),
      observation_en: 'Potassium ignites immediately with a vibrant lilac-violet flame (404/766 nm), popping sparks, and pale smoke.',
      safetyNote_vi: uiText('NGUY HIỂM KIM LOẠI KIỀM MẠNH: Kali hoạt động mạnh hơn Natri; đeo kính bảo hộ và giữ khoảng cách an toàn.'),
      safetyNote_en: 'HIGHLY REACTIVE ALKALI METAL: Wear goggles and keep clear of molten sparks.',
      isDangerous: true,
    };
  }

  if (base === 'S') {
    return {
      id: 'combustion_sulfur',
      kind: 'gas_sublimation',
      chemical: chem,
      discoveryKey: 'S',
      primaryColor: '#3b82f6',
      secondaryColor: '#93c5fd',
      sparkColor: '#60a5fa',
      sparkCount: 14,
      sparkRate: 8,
      smokeColor: '#cbd5e1',
      smokeDensity: 0.78,
      flareBoost: 1.45,
      turbulence: 1.5,
      flashIntensity: 0.9,
      cameraShake: 0.04,
      peakTemp_c: 1050,
      duration_s: 7.5,
      spectralLines_nm: [394, 415, 445],
      cobaltBehavior: 'neutral',
      soundKind: 'flare',
      equation: 'S(s) + O2(g) → SO2(g)↑  (ΔH° = -296,8 kJ/mol)',
      name_vi: uiText('Đốt Lưu huỳnh — Ngọn lửa xanh lam huyền ảo & khí SO₂↑'),
      name_en: 'Sulfur Combustion — Electric Blue Flame & SO₂↑',
      observation_vi: uiText('Bột lưu huỳnh nóng chảy rồi cháy tạo ngọn lửa xanh lam đặc trưng (do phát xạ phân tử S₂*) kèm làn khói xám trắng có mùi hắc của khí SO₂.'),
      observation_en: 'Sulfur melts and burns with an eerie electric sapphire-blue flame accompanied by pungent pale SO₂ fumes.',
      safetyNote_vi: uiText('KHÍ ĐỘC HẮC SO₂: Thực hiện trong tủ hút (fume hood), tránh hít phải khí SO₂ gây kích ứng đường hô hấp.'),
      safetyNote_en: 'TOXIC IRRITANT GAS: Sulfur dioxide irritates airways; perform inside a fume hood.',
      isDangerous: true,
    };
  }

  if (base === 'I2') {
    return {
      id: 'sublimation_iodine',
      kind: 'gas_sublimation',
      chemical: chem,
      discoveryKey: 'I2',
      primaryColor: '#a855f7',
      secondaryColor: '#e879f9',
      sparkColor: '#c084fc',
      sparkCount: 6,
      sparkRate: 4,
      smokeColor: '#9333ea',
      smokeDensity: 0.95,
      flareBoost: 1.15,
      turbulence: 1.35,
      flashIntensity: 0.5,
      cameraShake: 0,
      peakTemp_c: 620,
      duration_s: 8.0,
      spectralLines_nm: [546, 589],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: 'I2(s) + nhiệt → I2(g)↑  (thăng hoa hơi tím)',
      name_vi: uiText('Thăng hoa Iodine — Làn khói tím rực bốc lên từ ngọn lửa!'),
      name_en: 'Iodine Sublimation — Vivid Violet Vapor Plume!',
      observation_vi: uiText('Tinh thể I₂ hấp thụ nhiệt và thăng hoa trực tiếp từ rắn sang khí, tạo luồng hơi màu tím hoa cà đậm dày đặc cuộn lên trên ngọn lửa.'),
      observation_en: 'Solid iodine crystals sublime directly into a dramatic dense violet-purple vapor plume rising above the burner.',
      safetyNote_vi: uiText('HƠI IODINE KÍCH ỨNG: Hơi I₂ gây cay mắt và nhuộm nâu da; cần thông gió tốt.'),
      safetyNote_en: 'IRRITANT VAPOR: Iodine vapor irritates eyes and mucosa; ensure good ventilation.',
      isDangerous: true,
    };
  }

  if (base === 'C') {
    return {
      id: 'combustion_carbon',
      kind: 'combustion_sparks',
      chemical: chem,
      discoveryKey: 'C',
      primaryColor: '#ea580c',
      secondaryColor: '#fb923c',
      sparkColor: '#f97316',
      sparkCount: 36,
      sparkRate: 28,
      smokeColor: '#475569',
      smokeDensity: 0.3,
      flareBoost: 1.3,
      turbulence: 1.4,
      flashIntensity: 0.7,
      cameraShake: 0,
      peakTemp_c: 1200,
      duration_s: 7.0,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: 'C(s) + O2(g) → CO2(g)↑  (ΔH° = -393,5 kJ/mol)',
      name_vi: uiText('Đốt bột Than (Carbon) — Tàn lửa đỏ cam bay lơ lửng'),
      name_en: 'Carbon Powder — Glowing Orange Charcoal Embers',
      observation_vi: uiText('Hạt bột than nóng đỏ rực trong ngọn lửa và bắn lên thành từng chấm tàn lửa đỏ cam sáng ấm áp.'),
      observation_en: 'Activated carbon particles incandesce brightly into drifting orange-red embers.',
      isDangerous: false,
    };
  }

  if (base === 'NH4Cl') {
    return {
      id: 'sublimation_nh4cl',
      kind: 'gas_sublimation',
      chemical: chem,
      discoveryKey: 'NH4Cl',
      primaryColor: '#e0f2fe',
      secondaryColor: '#93c5fd',
      sparkCount: 4,
      sparkRate: 3,
      smokeColor: '#f8fafc',
      smokeDensity: 0.92,
      flareBoost: 1.12,
      turbulence: 1.35,
      flashIntensity: 0.3,
      cameraShake: 0,
      peakTemp_c: 540,
      duration_s: 7.0,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: 'NH4Cl(s) ⇌ NH3(g)↑ + HCl(g)↑ (tái hợp thành khói trắng)',
      name_vi: uiText('Nhiệt phân NH₄Cl — Cuộn khói trắng dày đặc'),
      name_en: 'NH₄Cl Thermal Dissociation — Dense White Smoke',
      observation_vi: uiText('Amoni clorua phân hủy nhiệt thành khí NH₃ và HCl rồi tái kết hợp ở vùng không khí mát hơn tạo cột khói trắng dày đặc.'),
      observation_en: 'Ammonium chloride dissociates into NH₃ and HCl gases that recombine into thick swirling white smoke.',
      isDangerous: false,
    };
  }

  if (base === 'NH4NO3') {
    return {
      id: 'decomp_nh4no3',
      kind: 'combustion_sparks',
      chemical: chem,
      primaryColor: '#fde68a',
      secondaryColor: '#fb923c',
      sparkColor: '#fbbf24',
      sparkCount: 34,
      sparkRate: 24,
      smokeColor: '#e2e8f0',
      smokeDensity: 0.65,
      flareBoost: 1.75,
      turbulence: 2.1,
      flashIntensity: 1.7,
      cameraShake: 0.16,
      peakTemp_c: 1150,
      duration_s: 5.5,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'pop',
      equation: 'NH4NO3(s) → N2O(g)↑ + 2H2O(g)↑ (nhiệt phân mạnh)',
      name_vi: uiText('Nhiệt phân NH₄NO₃ — Xèo bùng tia lửa & khói trắng'),
      name_en: 'NH₄NO₃ Oxidizer Decomposition — Crackling Flare',
      observation_vi: uiText('NH₄NO₃ là chất oxy hóa phân hủy mạnh ở nhiệt cao, làm ngọn lửa bùng lên kèm tiếng nổ lách tách và làn hơi trắng.'),
      observation_en: 'Ammonium nitrate decomposes vigorously as an oxidizer with crackling sparks and white vapor.',
      safetyNote_vi: uiText('CHẤT OXY HÓA MẠNH: Không đun nóng lượng lớn NH₄NO₃ trong bình kín vì có nguy cơ nổ nhiệt.'),
      safetyNote_en: 'OXIDIZER HAZARD: Never heat large quantities of NH₄NO₃ in confined spaces.',
      isDangerous: true,
    };
  }

  if (base === 'C6H12O6') {
    return {
      id: 'char_glucose',
      kind: 'gas_sublimation',
      chemical: chem,
      primaryColor: '#f59e0b',
      secondaryColor: '#ea580c',
      sparkColor: '#fb923c',
      sparkCount: 16,
      sparkRate: 12,
      smokeColor: '#475569',
      smokeDensity: 0.58,
      flareBoost: 1.4,
      turbulence: 1.55,
      flashIntensity: 0.6,
      cameraShake: 0,
      peakTemp_c: 880,
      duration_s: 6.5,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: 'C6H12O6 + 6O2 → 6CO2↑ + 6H2O↑ (caramen hóa & cháy than hóa)',
      name_vi: uiText('Đốt Đường Glucose — Cháy vàng cam & khói caramen'),
      name_en: 'Glucose Charring & Caramelization Flame',
      observation_vi: uiText('Tinh thể đường nóng chảy, caramen hóa và cháy xèo xèo với ánh lửa vàng cam ấm cùng làn khói xám nhẹ.'),
      observation_en: 'Glucose crystals melt, caramelize, and char with a warm amber flicker and light soot wisps.',
      isDangerous: false,
    };
  }

  // 4. OXIDIZING POTASSIUM SALTS (KMnO4, K2Cr2O7, KIO3) — Lilac K+ + O2 Spark Surge!
  if (base === 'KMnO4' || base === 'K2Cr2O7' || base === 'KIO3') {
    const isPermanganate = base === 'KMnO4';
    return {
      id: `oxidizer_${base.toLowerCase()}`,
      kind: 'combustion_sparks',
      chemical: chem,
      flameTestElement: 'K',
      discoveryKey: 'K',
      primaryColor: '#c084fc',
      secondaryColor: isPermanganate ? '#f472b6' : '#fb923c',
      sparkColor: '#fde047',
      sparkCount: 42,
      sparkRate: 30,
      smokeColor: isPermanganate ? '#e9d5ff' : '#fed7aa',
      smokeDensity: 0.45,
      flareBoost: 1.78,
      turbulence: 2.0,
      flashIntensity: 1.6,
      cameraShake: 0.1,
      peakTemp_c: 1320,
      duration_s: 7.5,
      spectralLines_nm: [404.4, 766.5],
      cobaltBehavior: 'enhanced',
      soundKind: 'crackle',
      equation: isPermanganate
        ? '2KMnO4(s) → K2MnO4 + MnO2 + O2↑  (O2 kích cháy & phát xạ K⁺ tím)'
        : `${base} (chất oxy hóa giàu K⁺) → kích cháy tia lửa & ánh tím K⁺`,
      name_vi: isPermanganate
        ? uiText('Thuốc tím KMnO₄ trong lửa — Giải phóng O₂ bắn tia lửa & ánh tím K⁺!')
        : uiText(`Thử lửa chất oxy hóa ${base} — Ánh tím K⁺ & tia lửa lách tách`),
      name_en: isPermanganate
        ? 'KMnO₄ in Flame — O₂ Spark Surge & K⁺ Lilac Emission!'
        : `${base} Oxidizer — K⁺ Lilac Glow & Crackling Sparks`,
      observation_vi: uiText('Muối oxy hóa mạnh phân hủy giải phóng O₂ làm ngọn lửa bùng sáng, bắn tia lửa vàng lách tách đồng thời xuất hiện sắc tím hoa cà đặc trưng của ion K⁺ (rõ hơn qua kính lọc Coban).'),
      observation_en: 'Thermal oxygen release intensifies the burner flame with crackling sparks and characteristic lilac K⁺ atomic emission.',
      isDangerous: false,
    };
  }

  // 5. CLASSIC ATOMIC EMISSION FLAME TEST SALTS & SOLUTIONS
  // Copper compounds (CuSO4, CuCl2, Cu(OH)2, CuO, Cu, Cu turnings)
  if (base === 'Cu' || base.startsWith('Cu')) {
    const isChloride = base === 'CuCl2';
    return {
      id: `flame_cu_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      flameTestElement: 'Cu',
      discoveryKey: 'Cu',
      primaryColor: isChloride ? '#06b6d4' : '#10b981',
      secondaryColor: isChloride ? '#34d399' : '#2dd4bf',
      sparkColor: '#34d399',
      sparkCount: 24,
      sparkRate: 14,
      smokeColor: '#d1fae5',
      smokeDensity: 0.25,
      flareBoost: 1.38,
      turbulence: 1.45,
      flashIntensity: 1.0,
      cameraShake: 0,
      peakTemp_c: 980,
      duration_s: 8.0,
      spectralLines_nm: [510, 526, 538],
      cobaltBehavior: 'neutral',
      soundKind: chem.includes('solid') || base === 'Cu' || base === 'CuO' || base === 'Cu(OH)2' || chem.includes('5H2O') ? 'crackle' : 'sizzle',
      equation: isChloride
        ? 'Cu²⁺ + 2Cl⁻ + nhiệt → CuCl* → CuCl + hν (xanh lam–ngọc lục bảo ~510–535 nm)'
        : 'Cu²⁺ + nhiệt → Cu* / CuOH* → phát xạ xanh lục–lam đặc trưng (~510–538 nm)',
      name_vi: isChloride
        ? uiText('Thử màu ngọn lửa CuCl₂ — Xanh lam ngọc lục bảo rực rỡ!')
        : uiText(`Thử màu ngọn lửa Đồng (${chem}) — Xanh lục–lam ngọc`),
      name_en: isChloride
        ? 'CuCl₂ Flame Test — Vivid Turquoise-Emerald Flame!'
        : `Copper Flame Test (${chem}) — Emerald Blue-Green!`,
      observation_vi: uiText('Ion Cu²⁺ và phân tử CuCl*/CuOH* phát xạ mạnh trong vùng 510–538 nm, biến toàn bộ ngọn lửa thành màu xanh lục–lam ngọc rực rỡ kèm các tia sáng xanh.'),
      observation_en: 'Excited copper species emit brilliant emerald/blue-green bands (510–538 nm) across the flame mantle.',
      isDangerous: false,
    };
  }

  // Sodium compounds (NaCl, NaOH, Na2CO3, NaHCO3, Na2SO4, NaNO3, Na2S2O3, NaHSO3, CH3COONa)
  if (base.startsWith('Na') || base === 'CH3COONa') {
    return {
      id: `flame_na_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      flameTestElement: 'Na',
      discoveryKey: 'Na',
      primaryColor: '#f59e0b',
      secondaryColor: '#fde047',
      sparkColor: '#fbbf24',
      sparkCount: 16,
      sparkRate: 10,
      smokeColor: '#fef3c7',
      smokeDensity: 0.18,
      flareBoost: 1.32,
      turbulence: 1.35,
      flashIntensity: 0.9,
      cameraShake: 0,
      peakTemp_c: 920,
      duration_s: 8.0,
      spectralLines_nm: [589.0, 589.6],
      cobaltBehavior: 'masked',
      soundKind: chem.includes('solid') || base === 'NaCl' || base === 'NaHCO3' ? 'crackle' : 'sizzle',
      equation: 'Na⁺ + e⁻ → Na* → Na + hν  (vạch kép D vàng 589,0 & 589,6 nm)',
      name_vi: uiText(`Thử màu ngọn lửa Natri (${chem}) — Vàng rực 589 nm`),
      name_en: `Sodium Flame Test (${chem}) — Intense Yellow 589 nm`,
      observation_vi: uiText('Ion Na⁺ phát xạ vạch kép vàng cực mạnh tại 589 nm, nhuộm sáng rực ngọn lửa. Mẹo: Bật Kính lọc Coban (phím C) để thấy lớp kính hấp thụ ánh vàng 589 nm này!'),
      observation_en: 'Sodium produces an unmistakable intense yellow 589 nm D-line doublet. Tip: Toggle Cobalt Glass (C) to see how it blocks 589 nm sodium glare!',
      isDangerous: false,
    };
  }

  // Potassium compounds (KI, KOH, K2CrO4, KSCN, CH3COOK)
  if (base.startsWith('K') || base === 'CH3COOK') {
    return {
      id: `flame_k_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      flameTestElement: 'K',
      discoveryKey: 'K',
      primaryColor: '#c084fc',
      secondaryColor: '#e9d5ff',
      sparkColor: '#d8b4fe',
      sparkCount: 14,
      sparkRate: 8,
      smokeColor: '#f3e8ff',
      smokeDensity: 0.16,
      flareBoost: 1.25,
      turbulence: 1.3,
      flashIntensity: 0.7,
      cameraShake: 0,
      peakTemp_c: 890,
      duration_s: 8.0,
      spectralLines_nm: [404.4, 766.5],
      cobaltBehavior: 'enhanced',
      soundKind: chem.includes('solid') ? 'crackle' : 'sizzle',
      equation: 'K⁺ + e⁻ → K* → K + hν  (tím hoa cà 404,4 & 766,5 nm)',
      name_vi: uiText(`Thử màu ngọn lửa Kali (${chem}) — Tím hoa cà nhạt`),
      name_en: `Potassium Flame Test (${chem}) — Pale Lilac-Violet`,
      observation_vi: uiText('Ion K⁺ tạo ngọn lửa màu tím hoa cà đặc trưng (404 nm & 766 nm). Hãy bật Kính lọc Coban (phím C) để loại bỏ nhiễu ánh vàng và quan sát sắc tím K⁺ chuẩn xác như phòng lab thật!'),
      observation_en: 'Potassium yields a delicate lilac-violet flame (404/766 nm). Enable Cobalt Glass (C) to block yellow interference and observe K⁺ clearly!',
      isDangerous: false,
    };
  }

  // Calcium compounds (CaCl2, CaCO3, Ca(OH)2, CaO)
  if (base.startsWith('Ca')) {
    return {
      id: `flame_ca_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      flameTestElement: 'Ca',
      discoveryKey: 'Ca',
      primaryColor: '#ea580c',
      secondaryColor: '#fb923c',
      sparkColor: '#f97316',
      sparkCount: 16,
      sparkRate: 10,
      smokeColor: '#ffedd5',
      smokeDensity: 0.2,
      flareBoost: 1.3,
      turbulence: 1.35,
      flashIntensity: 0.8,
      cameraShake: 0,
      peakTemp_c: 940,
      duration_s: 8.0,
      spectralLines_nm: [622, 554],
      cobaltBehavior: 'neutral',
      soundKind: base === 'CaCO3' || base === 'CaO' ? 'crackle' : 'sizzle',
      equation: 'Ca²⁺ + nhiệt → CaOH* / CaCl* → phát xạ đỏ cam gạch (~622 nm)',
      name_vi: uiText(`Thử màu ngọn lửa Canxi (${chem}) — Đỏ cam gạch`),
      name_en: `Calcium Flame Test (${chem}) — Brick Orange-Red`,
      observation_vi: uiText('Muối Canxi nhuộm ngọn lửa thành màu đỏ cam gạch đặc trưng (~622 nm) với ánh sáng rực ấm.'),
      observation_en: 'Calcium species impart a vivid brick orange-red coloration (~622 nm) to the alcohol flame.',
      isDangerous: false,
    };
  }

  // Barium compounds (BaCl2, BaSO4)
  if (base.startsWith('Ba')) {
    return {
      id: `flame_ba_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      flameTestElement: 'Ba',
      discoveryKey: 'Ba',
      primaryColor: '#84cc16',
      secondaryColor: '#bef264',
      sparkColor: '#a3e635',
      sparkCount: 15,
      sparkRate: 9,
      smokeColor: '#ecfccb',
      smokeDensity: 0.2,
      flareBoost: 1.28,
      turbulence: 1.3,
      flashIntensity: 0.75,
      cameraShake: 0,
      peakTemp_c: 930,
      duration_s: 8.0,
      spectralLines_nm: [524, 513],
      cobaltBehavior: 'neutral',
      soundKind: base === 'BaSO4' ? 'crackle' : 'sizzle',
      equation: 'Ba²⁺ + nhiệt → BaCl* / BaOH* → phát xạ xanh lục táo (~524 nm)',
      name_vi: uiText(`Thử màu ngọn lửa Bari (${chem}) — Xanh lục táo`),
      name_en: `Barium Flame Test (${chem}) — Apple Green`,
      observation_vi: uiText('Ion Ba²⁺ tạo ngọn lửa màu xanh lục vàng (xanh táo, ~524 nm) rất đặc trưng để nhận biết muối Bari.'),
      observation_en: 'Barium emits a signature pale apple-green / yellow-green flame (~524 nm).',
      isDangerous: false,
    };
  }

  // Lithium / Strontium if ever passed directly
  if (base.startsWith('Li') || base.startsWith('Sr')) {
    const isLi = base.startsWith('Li');
    return {
      id: `flame_${isLi ? 'li' : 'sr'}`,
      kind: 'flame_test',
      chemical: chem,
      flameTestElement: isLi ? 'Li' : 'Sr',
      discoveryKey: isLi ? 'Li' : 'Sr',
      primaryColor: '#ef4444',
      secondaryColor: '#f43f5e',
      sparkColor: '#fb7185',
      sparkCount: 18,
      sparkRate: 10,
      smokeColor: '#ffe4e6',
      smokeDensity: 0.16,
      flareBoost: 1.32,
      turbulence: 1.35,
      flashIntensity: 0.9,
      cameraShake: 0,
      peakTemp_c: 940,
      duration_s: 8.0,
      spectralLines_nm: [isLi ? 670.8 : 650],
      cobaltBehavior: 'neutral',
      soundKind: 'crackle',
      equation: isLi ? 'Li⁺ + e⁻ → Li* → Li + hν (đỏ son 670,8 nm)' : 'Sr²⁺ → SrOH* + hν (đỏ thẫm ~650 nm)',
      name_vi: uiText(isLi ? 'Thử màu ngọn lửa Liti — Đỏ son rực rỡ!' : 'Thử màu ngọn lửa Stronti — Đỏ thẫm!'),
      name_en: isLi ? 'Lithium Flame Test — Carmine Crimson!' : 'Strontium Flame Test — Deep Crimson!',
      observation_vi: uiText('Ngọn lửa chuyển sang sắc đỏ son thẫm cực kỳ nổi bật trong vùng phổ đỏ (~670 nm).'),
      observation_en: 'Brilliant crimson-red emission illuminates the entire flame.',
      isDangerous: false,
    };
  }

  // Iron salt solutions (FeCl3, FeSO4)
  if (base.startsWith('Fe')) {
    return {
      id: `flame_fe_salt_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      discoveryKey: 'Fe',
      primaryColor: '#f59e0b',
      secondaryColor: '#fb923c',
      sparkColor: '#fbbf24',
      sparkCount: 22,
      sparkRate: 16,
      smokeColor: '#fed7aa',
      smokeDensity: 0.3,
      flareBoost: 1.24,
      turbulence: 1.35,
      flashIntensity: 0.55,
      cameraShake: 0,
      peakTemp_c: 860,
      duration_s: 6.0,
      spectralLines_nm: [527],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: `${chem} + nhiệt → hơi nước + tia sáng vàng cam Fe³⁺/Fe²⁺`,
      name_vi: uiText(`Nhỏ muối Sắt (${chem}) vào lửa — Tia lửa vàng nâu`),
      name_en: `Iron Salt (${chem}) in Flame — Golden-Amber Sparks`,
      observation_vi: uiText('Dung dịch muối sắt bốc hơi xèo nhẹ kèm tia lửa nhỏ màu vàng cam ấm của sắt bị nung nóng.'),
      observation_en: 'Iron salt solution sizzles and throws subtle golden-amber incandescent flecks.',
      isDangerous: false,
    };
  }

  // Lead / Cobalt / Nickel salts (silvery-blue / pale blue-white tint)
  if (base.startsWith('Pb') || base.startsWith('Co') || base.startsWith('Ni')) {
    return {
      id: `flame_heavy_${base.toLowerCase()}`,
      kind: 'flame_test',
      chemical: chem,
      primaryColor: '#93c5fd',
      secondaryColor: '#e0f2fe',
      sparkColor: '#bae6fd',
      sparkCount: 10,
      sparkRate: 6,
      smokeColor: '#cbd5e1',
      smokeDensity: 0.35,
      flareBoost: 1.15,
      turbulence: 1.25,
      flashIntensity: 0.4,
      cameraShake: 0,
      peakTemp_c: 820,
      duration_s: 6.0,
      spectralLines_nm: [405, 456],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: `${chem} + nhiệt → ánh lửa xanh trắng bạc nhạt`,
      name_vi: uiText(`Thử lửa ${chem} — Ánh xanh trắng bạc nhạt`),
      name_en: `${chem} in Flame — Silvery-Blue Tint`,
      observation_vi: uiText('Muối kim loại chuyển tiếp / kim loại nặng cho sắc lửa xanh trắng bạc nhẹ kèm làn hơi nước mỏng.'),
      observation_en: 'Imparts a pale silvery-blue tint to the flame with light vapor.',
      safetyNote_vi: base.startsWith('Pb') ? uiText('KIM LOẠI NẶNG ĐỘC: Tránh hít hơi hợp chất Chì (Pb) khi đun nóng.') : undefined,
      safetyNote_en: base.startsWith('Pb') ? 'HEAVY METAL HAZARD: Avoid inhaling heated lead aerosols.' : undefined,
      isDangerous: base.startsWith('Pb'),
    };
  }

  // 6. HYDROGEN PEROXIDE (O2 boost hiss)
  if (base === 'H2O2') {
    return {
      id: 'h2o2_flame',
      kind: 'combustion_sparks',
      chemical: chem,
      primaryColor: '#fde047',
      secondaryColor: '#ffffff',
      sparkColor: '#fef08a',
      sparkCount: 22,
      sparkRate: 18,
      smokeColor: '#f8fafc',
      smokeDensity: 0.65,
      flareBoost: 1.65,
      turbulence: 1.9,
      flashIntensity: 1.3,
      cameraShake: 0.08,
      peakTemp_c: 1120,
      duration_s: 4.5,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: '2H2O2(aq) → 2H2O(g)↑ + O2(g)↑ (kích sáng ngọn lửa)',
      name_vi: uiText('Oxy già H₂O₂ gặp lửa — Xèo hơi nước & O₂ kích sáng ngọn lửa'),
      name_en: 'H₂O₂ in Flame — Steam Hiss & Oxygen Flare',
      observation_vi: uiText('H₂O₂ phân hủy nhanh trong nhiệt cao sinh khí O₂ làm ngọn lửa lóe sáng và kêu xèo xèo kèm làn hơi nước dày.'),
      observation_en: 'Hydrogen peroxide rapidly decomposes into O₂ and steam, momentarily brightening the flame with a sharp hiss.',
      isDangerous: false,
    };
  }

  // 7. CONCENTRATED / DILUTE ACIDS & AMMONIA (Safety warning + acrid vapor)
  if (ACID_FORMULAS.has(chem) || ACID_FORMULAS.has(base) || base === 'NH3') {
    const isHno3 = base === 'HNO3';
    const isConc = chem.includes('conc');
    return {
      id: `acid_fume_${base.toLowerCase()}`,
      kind: 'steam_quench',
      chemical: chem,
      primaryColor: isHno3 ? '#f97316' : '#fb923c',
      secondaryColor: '#cbd5e1',
      sparkCount: 6,
      sparkRate: 4,
      smokeColor: isHno3 ? '#b45309' : '#f1f5f9',
      smokeDensity: isConc ? 0.85 : 0.55,
      flareBoost: 0.88,
      turbulence: 1.5,
      flashIntensity: 0.25,
      cameraShake: 0.04,
      peakTemp_c: 480,
      duration_s: 5.0,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: isHno3
        ? '4HNO3(đặc) → 4NO2(g)↑ (nâu đỏ) + O2↑ + 2H2O↑'
        : `${chem} + nhiệt → hơi axit / dung dịch bốc khói cay`,
      name_vi: isHno3
        ? uiText('HNO₃ gặp lửa — Bốc khói nâu đỏ NO₂↑ độc hại!')
        : uiText(`Cảnh báo: Không nhỏ ${chem} trực tiếp vào ngọn lửa trần!`),
      name_en: isHno3
        ? 'HNO₃ on Flame — Brown NO₂↑ Fumes!'
        : `Warning: Avoid dropping ${chem} onto an open flame!`,
      observation_vi: isHno3
        ? uiText('Axit nitric đặc phân hủy nhiệt tạo làn khói màu nâu đỏ của khí độc NO₂↑ kèm tiếng xèo mạnh.')
        : uiText('Dung dịch sôi xèo tức thời và phát sinh hơi ăn mòn / mùi hắc khó chịu — chỉ nên đun trong bình thủy tinh chịu nhiệt có kiểm soát.'),
      observation_en: isHno3
        ? 'Concentrated nitric acid thermally decomposes into acrid reddish-brown NO₂ vapor.'
        : 'Liquid vaporizes with a sharp hiss and irritating corrosive mist—heat inside glassware only.',
      safetyNote_vi: uiText('AN TOÀN PHÒNG LAB: Không nhỏ trực tiếp axit hoặc amoniac vào ngọn lửa đèn cồn để tránh hơi độc và bắn giọt ăn mòn.'),
      safetyNote_en: 'LAB SAFETY: Never drop acids or ammonia directly onto an open flame.',
      isDangerous: true,
      dampenFactor: 0.25,
    };
  }

  // 8. WATER & AQUEOUS INDICATORS (Steam sizzle & flame dampening)
  if (WATER_FORMULAS.has(chem) || WATER_FORMULAS.has(base) || ['Phenolphthalein', 'Litmus', 'UniversalIndicator', 'Starch', 'Methyl_Orange', 'Bromothymol_Blue'].includes(chem)) {
    const isAlcoholicIndicator = chem === 'Phenolphthalein';
    if (isAlcoholicIndicator) {
      return {
        id: 'indicator_flash',
        kind: 'flammable_surge',
        chemical: chem,
        primaryColor: '#f472b6',
        secondaryColor: '#fb923c',
        sparkCount: 10,
        sparkRate: 6,
        smokeColor: '#f8fafc',
        smokeDensity: 0.25,
        flareBoost: 1.5,
        turbulence: 1.65,
        flashIntensity: 0.9,
        cameraShake: 0.04,
        peakTemp_c: 860,
        duration_s: 3.5,
        spectralLines_nm: [],
        cobaltBehavior: 'neutral',
        soundKind: 'flare',
        equation: 'Phenolphthalein (dung môi cồn) + O2 → lóe lửa nhẹ',
        name_vi: uiText('Chỉ thị Phenolphthalein (nền cồn) — Lóe sáng nhẹ trong lửa'),
        name_en: 'Alcoholic Indicator — Brief Flame Flare',
        observation_vi: uiText('Dung môi cồn trong chỉ thị phenolphthalein bắt lửa nhanh tạo đợt lóe sáng ngắn.'),
        observation_en: 'The ethanol solvent in phenolphthalein indicator flashes briefly in the flame.',
        isDangerous: false,
      };
    }

    return {
      id: 'water_steam_quench',
      kind: 'steam_quench',
      chemical: chem,
      primaryColor: '#93c5fd',
      secondaryColor: '#e2e8f0',
      sparkCount: 0,
      sparkRate: 0,
      smokeColor: '#f8fafc',
      smokeDensity: 0.85,
      flareBoost: 0.62,
      turbulence: 1.65,
      flashIntensity: 0,
      cameraShake: 0,
      peakTemp_c: 310,
      duration_s: 3.5,
      spectralLines_nm: [],
      cobaltBehavior: 'neutral',
      soundKind: 'sizzle',
      equation: 'H2O(l) + nhiệt → H2O(g)↑  (bay hơi thu nhiệt làm yếu ngọn lửa)',
      name_vi: uiText('Nhỏ nước vào đèn cồn — Xèo hơi nước trắng & làm dịu lửa'),
      name_en: 'Water on Flame — Steam Sizzle & Flame Dip',
      observation_vi: uiText('Giọt nước hóa hơi đột ngột tạo tiếng xèo lớn và làn hơi nước trắng bốc lên; nhiệt bay hơi làm ngọn lửa chập chờn yếu đi.'),
      observation_en: 'Water flashes into a crisp white steam plume with a loud sizzle, momentarily dampening the flame.',
      safetyNote_vi: uiText('LƯU Ý: Không dùng nước để dập đám cháy cồn lớn vì cồn nhẹ hơn và tan trong nước, dễ lan lửa; hãy dùng nắp chụp tắt đèn cồn.'),
      safetyNote_en: 'SAFETY TIP: Extinguish an alcohol lamp with its snuffer cap rather than water.',
      isDangerous: false,
      dampenFactor: 0.38,
    };
  }

  // 9. DEFAULT: Silver / Aluminium / Inert oxides & salts (Incandescent glow & thermal reaction)
  return {
    id: `thermal_${base.toLowerCase()}`,
    kind: 'incandescent_glow',
    chemical: chem,
    primaryColor: '#fb923c',
    secondaryColor: '#fde68a',
    sparkColor: '#fdba74',
    sparkCount: 12,
    sparkRate: 8,
    smokeColor: '#e2e8f0',
    smokeDensity: 0.25,
    flareBoost: 1.15,
    turbulence: 1.25,
    flashIntensity: 0.45,
    cameraShake: 0,
    peakTemp_c: 780,
    duration_s: 5.0,
    spectralLines_nm: [],
    cobaltBehavior: 'neutral',
    soundKind: 'crackle',
    equation: `${chem} + nhiệt → phát sáng nóng đỏ (bức xạ nhiệt)`,
    name_vi: uiText(`Nung nóng ${chem} trong ngọn lửa đèn cồn`),
    name_en: `Heating ${chem} in Alcohol Flame`,
    observation_vi: uiText(`Hạt ${chem} hấp thụ nhiệt từ ngọn lửa đèn cồn, phát ánh cam nóng đỏ nhẹ và tạo vài tia lửa nhỏ do bức xạ nhiệt.`),
    observation_en: `${chem} particles glow incandescent orange-gold in the alcohol flame with mild thermal crackling.`,
    isDangerous: false,
  };
}

/**
 * Return highlight badge metadata for chemicals in the left catalog that produce vivid flame effects.
 */
export function getFlameCatalogHighlight(formula: string): FlameCatalogHighlight | null {
  const chem = normalizeFormula(formula);
  const base = baseSymbol(chem);

  if (FLAMMABLE_SOLVENTS.has(chem) || FLAMMABLE_SOLVENTS.has(base)) {
    return { badgeColor: '#f97316', label_vi: uiText('Bùng lửa / Nạp cồn'), label_en: 'Flammable / Refuel', category: 'flammable' };
  }
  if (base === 'Mg') return { badgeColor: '#e2e8f0', label_vi: uiText('Chớp trắng chói'), label_en: 'White Flash', category: 'sparks' };
  if (base === 'P' || base === 'P4') return { badgeColor: '#fef08a', label_vi: uiText('Khói trắng P₄O₁₀'), label_en: 'P₄O₁₀ Sun Smoke', category: 'sparks' };
  if (base === 'B' || base === 'H3BO3' || base === 'Na2B4O7') return { badgeColor: '#22c55e', label_vi: uiText('Lửa xanh ngọc Bo'), label_en: 'Emerald Boron', category: 'emission' };
  if (base === 'Li' || base.startsWith('Li')) return { badgeColor: '#dc2626', label_vi: uiText('Lửa đỏ son Li⁺'), label_en: 'Crimson Li⁺', category: 'emission' };
  if (base === 'H2' || base === 'C2H2' || base === 'CH4') return { badgeColor: '#60a5fa', label_vi: uiText('Khí dễ cháy nổ'), label_en: 'Flammable Gas', category: 'flammable' };
  if (base === 'Fe') return { badgeColor: '#fbbf24', label_vi: uiText('Mưa tia lửa vàng'), label_en: 'Golden Sparks', category: 'sparks' };
  if (base === 'Al') return { badgeColor: '#cbd5e1', label_vi: uiText('Tia lửa bạc'), label_en: 'Silver Sparks', category: 'sparks' };
  if (base === 'Zn') return { badgeColor: '#67e8f9', label_vi: uiText('Lửa xanh trắng'), label_en: 'Blue-White Flame', category: 'sparks' };
  if (base === 'S') return { badgeColor: '#3b82f6', label_vi: uiText('Lửa xanh lam'), label_en: 'Blue Flame', category: 'sublimation' };
  if (base === 'I2') return { badgeColor: '#a855f7', label_vi: uiText('Khói tím I₂'), label_en: 'Violet Vapor', category: 'sublimation' };
  if (base === 'NH4Cl') return { badgeColor: '#94a3b8', label_vi: uiText('Khói trắng dày'), label_en: 'White Smoke', category: 'sublimation' };
  if (base === 'C') return { badgeColor: '#ea580c', label_vi: uiText('Tàn lửa đỏ'), label_en: 'Embers', category: 'sparks' };
  if (base === 'Cu' || base.startsWith('Cu')) return { badgeColor: '#10b981', label_vi: uiText('Lửa xanh ngọc'), label_en: 'Emerald Flame', category: 'emission' };
  if (base === 'Na' || base.startsWith('Na') || base === 'CH3COONa') return { badgeColor: '#f59e0b', label_vi: uiText('Lửa vàng Na⁺'), label_en: 'Yellow Na⁺', category: 'emission' };
  if (base === 'K' || base.startsWith('K') || base === 'CH3COOK') return { badgeColor: '#c084fc', label_vi: uiText('Lửa tím K⁺'), label_en: 'Lilac K⁺', category: 'emission' };
  if (base.startsWith('Ca')) return { badgeColor: '#ea580c', label_vi: uiText('Lửa đỏ cam Ca²⁺'), label_en: 'Orange-Red Ca²⁺', category: 'emission' };
  if (base.startsWith('Ba')) return { badgeColor: '#84cc16', label_vi: uiText('Lửa xanh táo Ba²⁺'), label_en: 'Apple-Green Ba²⁺', category: 'emission' };
  return null;
}

/**
 * Sample smooth 0..1 envelope for an active burner flame reaction (independent of framerate).
 */
export function sampleBurnerReactionEnvelope(reaction: ActiveBurnerReaction | undefined): number {
  if (!reaction || !Number.isFinite(reaction.duration_s) || reaction.duration_s <= 0) return 0;
  const age = reaction.elapsed_s;
  if (!Number.isFinite(age) || age < 0 || age >= reaction.duration_s) return 0;
  const fadeIn = Math.min(0.18, reaction.duration_s * 0.12);
  const fadeOut = Math.min(1.1, reaction.duration_s * 0.28);
  const rise = fadeIn > 0 ? Math.min(1, age / fadeIn) : 1;
  const fall = fadeOut > 0 ? Math.min(1, (reaction.duration_s - age) / fadeOut) : 1;
  return Math.max(0, Math.min(1, rise, fall));
}

/**
 * Advance an active burner reaction by simulation dt; returns undefined when expired.
 */
export function advanceBurnerReaction(
  reaction: ActiveBurnerReaction | undefined,
  dt: number,
): ActiveBurnerReaction | undefined {
  if (!reaction) return undefined;
  if (!Number.isFinite(dt) || dt <= 0) return reaction;
  const nextElapsed = reaction.elapsed_s + dt;
  if (!Number.isFinite(nextElapsed) || nextElapsed >= reaction.duration_s) return undefined;
  return { ...reaction, elapsed_s: nextElapsed };
}

/** Curated quick-test samples for the Burner Control Dock */
export const QUICK_FLAME_SAMPLES: Array<{
  formula: string;
  label_vi: string;
  label_en: string;
  swatch: string;
  category: 'emission' | 'pyro' | 'vapor';
}> = [
  { formula: 'NaCl', label_vi: uiText('NaCl · Vàng'), label_en: 'NaCl · Yellow', swatch: '#f59e0b', category: 'emission' },
  { formula: 'LiCl', label_vi: uiText('LiCl · Đỏ son'), label_en: 'LiCl · Crimson', swatch: '#dc2626', category: 'emission' },
  { formula: 'H3BO3', label_vi: uiText('H₃BO₃ · Xanh ngọc Bo'), label_en: 'H₃BO₃ · Emerald B', swatch: '#22c55e', category: 'emission' },
  { formula: 'CuSO4', label_vi: uiText('CuSO₄ · Xanh ngọc'), label_en: 'CuSO₄ · Emerald', swatch: '#10b981', category: 'emission' },
  { formula: 'KI', label_vi: uiText('KI · Tím K⁺'), label_en: 'KI · Lilac K⁺', swatch: '#c084fc', category: 'emission' },
  { formula: 'CaCl2', label_vi: uiText('CaCl₂ · Đỏ cam'), label_en: 'CaCl₂ · Brick Red', swatch: '#ea580c', category: 'emission' },
  { formula: 'BaCl2', label_vi: uiText('BaCl₂ · Xanh táo'), label_en: 'BaCl₂ · Apple Green', swatch: '#84cc16', category: 'emission' },
  { formula: 'Mg (ribbon)', label_vi: uiText('Mg · Chớp trắng'), label_en: 'Mg · White Flash', swatch: '#ffffff', category: 'pyro' },
  { formula: 'P', label_vi: uiText('P · Khói trắng P₄O₁₀'), label_en: 'P · White P₄O₁₀ Smoke', swatch: '#fef08a', category: 'pyro' },
  { formula: 'Fe (filings)', label_vi: uiText('Fe · Mưa tia lửa'), label_en: 'Fe · Golden Sparks', swatch: '#fbbf24', category: 'pyro' },
  { formula: 'S', label_vi: uiText('S · Lửa xanh lam'), label_en: 'S · Blue Flame', swatch: '#3b82f6', category: 'vapor' },
  { formula: 'I2 (solid)', label_vi: uiText('I₂ · Khói tím'), label_en: 'I₂ · Violet Vapor', swatch: '#a855f7', category: 'vapor' },
  { formula: 'KMnO4 (solid)', label_vi: uiText('KMnO₄ · Bùng O₂'), label_en: 'KMnO₄ · O₂ Surge', swatch: '#9333ea', category: 'pyro' },
];
