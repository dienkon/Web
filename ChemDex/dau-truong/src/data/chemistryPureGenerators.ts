// Qualitative observations from RSC Education, Testing salts for anions and cations.
// Inlined as pure TS so Vercel CommonJS api/dispatch never crashes requiring .mjs.
const precipitates = [
  { formula: 'AgCl', ion: 'Cl⁻', reagent: 'AgNO3', color: 'trắng' },
  { formula: 'AgBr', ion: 'Br⁻', reagent: 'AgNO3', color: 'kem nhạt' },
  { formula: 'AgI', ion: 'I⁻', reagent: 'AgNO3', color: 'vàng tươi' },
  { formula: 'BaSO4', ion: 'SO₄²⁻', reagent: 'BaCl2', color: 'trắng' },
  { formula: 'Cu(OH)2', ion: 'Cu²⁺', reagent: 'NaOH', color: 'xanh lam' },
  { formula: 'Fe(OH)2', ion: 'Fe²⁺', reagent: 'NaOH', color: 'xanh lục nhạt' },
  { formula: 'Fe(OH)3', ion: 'Fe³⁺', reagent: 'NaOH', color: 'nâu đỏ' },
  { formula: 'Zn(OH)2', ion: 'Zn²⁺', reagent: 'NaOH', color: 'trắng' },
  { formula: 'Al(OH)3', ion: 'Al³⁺', reagent: 'NaOH', color: 'trắng' },
] as const;
// src/data/chemistryPureGenerators.ts
// Bộ sinh đề ngẫu nhiên chuyên sâu 100% HÓA HỌC cho ChemDex Arena (THCS & THPT)
// Tuyệt đối không chứa Toán, Lí hay các môn ngoài Hóa học.

export interface ChemistryGeneratedQuestion {
  id: string;
  mode: string;
  difficulty: 'easy' | 'medium' | 'hard';
  grade: number;
  chapter: string;
  equation: string;          // Nội dung câu hỏi
  correctValue: number | string;
  acceptedAnswers: string[];  // Danh sách đáp án chấp nhận
  unit?: string;             // Đơn vị nếu có (VD: g/mol, mol, L, %, M, pH...)
  explanation: string;       // Lời giải từng bước chi tiết
  timeLimitSec: number;
  options?: string[];        // Dành cho trắc nghiệm 4 lựa chọn (ChoiceGame)
  correctIndex?: number;     // Vị trí đáp án đúng (0, 1, 2, 3)
  tolerance?: number;        // Sai số nếu là bài tính toán
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function roundDecimal(num: number, digits: number = 2): number {
  const p = Math.pow(10, digits);
  return Math.round(num * p) / p;
}

/**
 * 1. TÍNH TOÁN HÓA HỌC (mol_calc):
 * Số mol, khối lượng mol, nồng độ C%, CM, thể tích khí, tính theo PTHH.
 */
export function generateMolCalcQuestion(difficulty: 'easy' | 'medium' | 'hard'): ChemistryGeneratedQuestion {
  const id = `mol_${difficulty}_${Date.now()}_${randInt(100, 999)}`;

  if (difficulty === 'easy') {
    const types = ['molar_mass', 'mass_to_mol', 'mol_to_volume'];
    const chosenType = pickRandom(types);

    if (chosenType === 'molar_mass') {
      const items = [
        { formula: 'NaCl', M: 58.5, exp: 'M_NaCl = 23 (Na) + 35.5 (Cl) = 58.5 g/mol' },
        { formula: 'CaCO3', M: 100, exp: 'M_CaCO3 = 40 (Ca) + 12 (C) + 16×3 (O) = 100 g/mol' },
        { formula: 'H2SO4', M: 98, exp: 'M_H2SO4 = 1×2 (H) + 32 (S) + 16×4 (O) = 98 g/mol' },
        { formula: 'NaOH', M: 40, exp: 'M_NaOH = 23 (Na) + 16 (O) + 1 (H) = 40 g/mol' },
        { formula: 'Fe2O3', M: 160, exp: 'M_Fe2O3 = 56×2 (Fe) + 16×3 (O) = 160 g/mol' },
        { formula: 'CuSO4', M: 160, exp: 'M_CuSO4 = 64 (Cu) + 32 (S) + 16×4 (O) = 160 g/mol' },
        { formula: 'Al2O3', M: 102, exp: 'M_Al2O3 = 27×2 (Al) + 16×3 (O) = 102 g/mol' },
        { formula: 'KMnO4', M: 158, exp: 'M_KMnO4 = 39 (K) + 55 (Mn) + 16×4 (O) = 158 g/mol' },
        { formula: 'BaSO4', M: 233, exp: 'M_BaSO4 = 137 (Ba) + 32 (S) + 16×4 (O) = 233 g/mol' },
      ];
      const item = pickRandom(items);
      return {
        id,
        mode: 'mol_calc',
        difficulty,
        grade: 8,
        chapter: 'Mol và Tính toán Hóa học',
        equation: `Tính khối lượng mol của hợp chất ${item.formula} (đơn vị: g/mol).`,
        correctValue: item.M,
        acceptedAnswers: [String(item.M), String(item.M).replace('.', ',')],
        unit: 'g/mol',
        explanation: item.exp,
        timeLimitSec: 45,
      };
    }

    if (chosenType === 'mass_to_mol') {
      const items = [
        { name: 'sắt (Fe)', m: 11.2, M: 56, n: 0.2 },
        { name: 'nhôm (Al)', m: 5.4, M: 27, n: 0.2 },
        { name: 'magie (Mg)', m: 4.8, M: 24, n: 0.2 },
        { name: 'đồng (Cu)', m: 12.8, M: 64, n: 0.2 },
        { name: 'kẽm (Zn)', m: 13, M: 65, n: 0.2 },
        { name: 'canxi cacbonat (CaCO3)', m: 20, M: 100, n: 0.2 },
        { name: 'natri hidroxit (NaOH)', m: 8, M: 40, n: 0.2 },
      ];
      const item = pickRandom(items);
      return {
        id,
        mode: 'mol_calc',
        difficulty,
        grade: 8,
        chapter: 'Mol và Tính toán Hóa học',
        equation: `Tính số mol của ${item.m} gam ${item.name} (biết M = ${item.M} g/mol).`,
        correctValue: item.n,
        acceptedAnswers: [String(item.n), String(item.n).replace('.', ',')],
        unit: 'mol',
        explanation: `Áp dụng công thức số mol: n = m / M = ${item.m} / ${item.M} = ${item.n} mol.`,
        timeLimitSec: 45,
      };
    }

    // mol_to_volume
    const n = pickRandom([0.1, 0.2, 0.25, 0.5, 1, 1.5, 2]);
    const V = roundDecimal(n * 22.4, 2);
    return {
      id,
      mode: 'mol_calc',
      difficulty,
      grade: 8,
      chapter: 'Chất khí và Thể tích mol',
      equation: `Tính thể tích của ${n} mol khí oxi (O2) ở 0 °C và 1 atm (lít, lấy Vₘ = 22,4 L/mol).`,
      correctValue: V,
      acceptedAnswers: [String(V), String(V).replace('.', ',')],
      unit: 'lít',
      explanation: `Ở đktc (0°C, 1 atm), thể tích mol chất khí: V = n × 22.4 = ${n} × 22.4 = ${V} lít.`,
      timeLimitSec: 45,
    };
  }

  if (difficulty === 'medium') {
    const types = ['c_percent', 'cm_calc', 'element_percent'];
    const chosenType = pickRandom(types);

    if (chosenType === 'c_percent') {
      const mct = pickRandom([10, 15, 20, 25, 30, 40, 50]);
      const mnc = pickRandom([90, 100, 150, 160, 175, 200]);
      const mdd = mct + mnc;
      const cPercent = roundDecimal((mct / mdd) * 100, 1);
      return {
        id,
        mode: 'mol_calc',
        difficulty,
        grade: 8,
        chapter: 'Dung dịch - Nồng độ phần trăm C%',
        equation: `Hòa tan ${mct} g muối ăn NaCl vào ${mnc} g nước tinh khiết. Tính nồng độ phần trăm (C%) của dung dịch thu được (làm tròn 1 chữ số thập phân).`,
        correctValue: cPercent,
        acceptedAnswers: [String(cPercent), String(cPercent).replace('.', ','), `${cPercent}%`],
        unit: '%',
        tolerance: 0.2,
        explanation: `Khối lượng dung dịch thu được: m_dd = m_ct + m_H2O = ${mct} + ${mnc} = ${mdd} g.\nNồng độ phần trăm: C% = (m_ct / m_dd) × 100% = (${mct} / ${mdd}) × 100% ≈ ${cPercent}%.`,
        timeLimitSec: 60,
      };
    }

    if (chosenType === 'cm_calc') {
      const n = pickRandom([0.1, 0.2, 0.4, 0.5, 0.75, 1, 1.5]);
      const V_ml = pickRandom([200, 250, 400, 500, 800, 1000]);
      const V_lit = V_ml / 1000;
      const CM = roundDecimal(n / V_lit, 2);
      return {
        id,
        mode: 'mol_calc',
        difficulty,
        grade: 8,
        chapter: 'Dung dịch - Nồng độ mol CM',
        equation: `Hòa tan ${n} mol NaOH vào nước thu được ${V_ml} mL dung dịch. Tính nồng độ mol (CM) của dung dịch (M).`,
        correctValue: CM,
        acceptedAnswers: [String(CM), String(CM).replace('.', ',')],
        unit: 'M',
        explanation: `Đổi thể tích ra lít: V = ${V_ml} mL = ${V_lit} L.\nNồng độ mol: C_M = n / V = ${n} / ${V_lit} = ${CM} M.`,
        timeLimitSec: 60,
      };
    }

    // % khối lượng nguyên tố
    const compounds = [
      { name: 'Fe2O3', elem: 'Fe', mass: 112, M: 160, val: 70 },
      { name: 'CaCO3', elem: 'Ca', mass: 40, M: 100, val: 40 },
      { name: 'SO2', elem: 'S', mass: 32, M: 64, val: 50 },
      { name: 'CH4', elem: 'C', mass: 12, M: 16, val: 75 },
      { name: 'CO2', elem: 'C', mass: 12, M: 44, val: 27.3 },
    ];
    const c = pickRandom(compounds);
    return {
      id,
      mode: 'mol_calc',
      difficulty,
      grade: 8,
      chapter: 'Công thức hóa học & Thành phần %',
      equation: `Tính phần trăm khối lượng (%m) của nguyên tố ${c.elem} trong hợp chất ${c.name} (làm tròn 1 chữ số thập phân).`,
      correctValue: c.val,
      acceptedAnswers: [String(c.val), String(c.val).replace('.', ','), `${c.val}%`],
      unit: '%',
      tolerance: 0.2,
      explanation: `Khối lượng mol của ${c.name} là ${c.M} g/mol.\n%m_${c.elem} = (${c.mass} / ${c.M}) × 100% ≈ ${c.val}%.`,
      timeLimitSec: 60,
    };
  }

  // hard: Tính toán theo PTHH
  const reactions = [
    {
      metal: 'Mg',
      M: 24,
      n: pickRandom([0.1, 0.2, 0.25, 0.3, 0.5]),
      pt: 'Mg + 2HCl -> MgCl2 + H2',
      ask: 'H2 (0 °C, 1 atm, lấy Vₘ = 22,4 L/mol)',
      calcV: (nVal: number) => roundDecimal(nVal * 22.4, 2),
    },
    {
      metal: 'Fe',
      M: 56,
      n: pickRandom([0.1, 0.2, 0.3, 0.5]),
      pt: 'Fe + 2HCl -> FeCl2 + H2',
      ask: 'H2 (0 °C, 1 atm, lấy Vₘ = 22,4 L/mol)',
      calcV: (nVal: number) => roundDecimal(nVal * 22.4, 2),
    },
    {
      metal: 'Zn',
      M: 65,
      n: pickRandom([0.1, 0.2, 0.4]),
      pt: 'Zn + H2SO4 -> ZnSO4 + H2',
      ask: 'H2 (0 °C, 1 atm, lấy Vₘ = 22,4 L/mol)',
      calcV: (nVal: number) => roundDecimal(nVal * 22.4, 2),
    },
  ];
  const r = pickRandom(reactions);
  const m = roundDecimal(r.n * r.M, 2);
  const vGas = r.calcV(r.n);

  return {
    id,
    mode: 'mol_calc',
    difficulty,
    grade: 9,
    chapter: 'Tính toán theo Phương trình Hóa học',
    equation: `Cho ${m} gam ${r.metal} phản ứng hoàn toàn với dung dịch axit loãng dư theo sơ đồ:\n${r.pt}\nTính thể tích khí ${r.ask} thoát ra (lít).`,
    correctValue: vGas,
    acceptedAnswers: [String(vGas), String(vGas).replace('.', ',')],
    unit: 'lít',
    tolerance: 0.1,
    explanation: `Số mol kim loại: n_${r.metal} = ${m} / ${r.M} = ${r.n} mol.\nTheo phương trình phản ứng: n_H2 = n_${r.metal} = ${r.n} mol.\nThể tích khí H2 sinh ra ở đktc: V = ${r.n} × 22.4 = ${vGas} lít.`,
    timeLimitSec: 90,
  };
}

/**
 * 2. NHẬN BIẾT & ỨNG DỤNG HÓA CHẤT (substance_match)
 */
export const CHEMISTRY_RECOGNITION_DATA = [
  {
    target: 'Khí SO2 (Lưu huỳnh đioxit)',
    feature: 'Làm mất màu dung dịch nước brom (Br2) và dung dịch thuốc tím (KMnO4)',
    options: [
      'Làm mất màu dung dịch nước brom (Br2) và dung dịch thuốc tím (KMnO4)',
      'Làm que đốm bùng cháy mãnh liệt',
      'Tạo kết tủa đen với dung dịch chì axetat',
      'Làm quỳ tím hóa xanh ngay lập tức'
    ],
    explanation: 'Khí SO2 có tính khử mạnh, phản ứng làm mất màu nâu đỏ của dung dịch brom: SO2 + Br2 + 2H2O -> 2HBr + H2SO4.'
  },
  {
    target: 'Ion SO₄²⁻ (Gốc sunfat trong H2SO4, Na2SO4)',
    feature: 'Tạo kết tủa trắng BaSO4 không tan đáng kể trong HCl loãng',
    options: [
      'Tạo kết tủa trắng BaSO4 không tan đáng kể trong HCl loãng',
      'Tạo kết tủa vàng tươi AgI',
      'Sủi bọt khí không màu có mùi trứng thối',
      'Làm phenolphtalein chuyển sang màu hồng đậm'
    ],
    explanation: 'Dung dịch chứa muối bari (BaCl2, Ba(OH)2) là thuốc thử đặc trưng nhất để nhận biết ion sunfat SO₄²⁻ do tạo kết tủa trắng BaSO4 không tan đáng kể trong HCl loãng.'
  },
  {
    target: 'Ion Cl- (Gốc clorua trong HCl, NaCl)',
    feature: 'Tác dụng với dung dịch AgNO3 tạo kết tủa trắng AgCl',
    options: [
      'Tác dụng với dung dịch AgNO3 tạo kết tủa trắng AgCl',
      'Tạo kết tủa keo trắng tan trong kiềm dư',
      'Làm quỳ tím chuyển màu đỏ rực',
      'Tác dụng với dung dịch BaCl2 tạo kết tủa vàng'
    ],
    explanation: 'Thuốc thử đặc trưng nhận biết ion Cl- là dung dịch bạc nitrat AgNO3: Ag+ + Cl- -> AgCl (kết tủa trắng vón, hoá đen ngoài ánh sáng).'
  },
  {
    target: 'Hồ tinh bột',
    feature: 'Tạo phức màu xanh tím đặc trưng khi tiếp xúc với dung dịch Iot (I2)',
    options: [
      'Tạo phức màu xanh tím đặc trưng khi tiếp xúc với dung dịch Iot (I2)',
      'Làm quỳ tím chuyển sang màu xanh lục',
      'Tạo kết tủa đỏ gạch Cu2O khi đun nóng với Cu(OH)2',
      'Tác dụng với Na giải phóng khí hiđro'
    ],
    explanation: 'Phản ứng màu của hồ tinh bột với dung dịch iot là phản ứng đặc trưng: phân tử iot chui vào các xoắn của amilozơ tạo phức chất màu xanh tím.'
  },
  {
    target: 'Glucozơ (C6H12O6)',
    feature: 'Phản ứng tráng bạc với AgNO3 trong NH3 tạo lớp bạc sáng bóng',
    options: [
      'Phản ứng tráng bạc với AgNO3 trong NH3 tạo lớp bạc sáng bóng',
      'Làm mất màu dung dịch nước vôi trong',
      'Tác dụng với dung dịch FeCl3 tạo dung dịch màu tím',
      'Làm giấy quỳ tím hóa đỏ tươi'
    ],
    explanation: 'Do chứa nhóm anđehit (-CHO) trong cấu tạo dạng mạch hở, glucozơ có tính khử mạnh và tham gia phản ứng tráng bạc tạo Ag kim loại.'
  },
  {
    target: 'Khí CO2 (Cacbon đioxit)',
    feature: 'Làm vẩn đục dung dịch nước vôi trong Ca(OH)2 do tạo kết tủa trắng CaCO3',
    options: [
      'Làm vẩn đục dung dịch nước vôi trong Ca(OH)2 do tạo kết tủa trắng CaCO3',
      'Làm dung dịch phenolphtalein hóa hồng rực rỡ',
      'Cháy với ngọn lửa màu xanh nhạt tỏa nhiều nhiệt',
      'Tạo kết tủa màu nâu đỏ với dung dịch NaOH'
    ],
    explanation: 'CO2 là oxit axit tác dụng với dung dịch nước vôi trong tạo canxi cacbonat không tan: CO2 + Ca(OH)2 -> CaCO3↓ + H2O.'
  },
  {
    target: 'Etilen (C2H4)',
    feature: 'Làm mất màu dung dịch nước brom (Br2) ngay ở điều kiện thường',
    options: [
      'Làm mất màu dung dịch nước brom (Br2) ngay ở điều kiện thường',
      'Tác dụng với kim loại Na giải phóng khí H2',
      'Tạo kết tủa vàng nhạt với dung dịch Ba(OH)2',
      'Làm dung dịch chuyển sang màu xanh lam đậm'
    ],
    explanation: 'Etilen có liên kết đôi C=C kém bền nên dễ tham gia phản ứng cộng làm mất màu dung dịch nước brom: C2H4 + Br2 -> C2H4Br2.'
  },
  {
    target: 'Vôi sống (Canxi oxit - CaO)',
    feature: 'Hút ẩm, tỏa nhiệt dữ dội khi tôi vôi và dùng để khử chua đất nông nghiệp',
    options: [
      'Hút ẩm, tỏa nhiệt dữ dội khi tôi vôi và dùng để khử chua đất nông nghiệp',
      'Làm gia vị thực phẩm và chất bảo quản hải sản',
      'Làm thuốc nhuộm tóc và tẩy trắng bột giấy',
      'Làm chất bôi trơn trong các động cơ đốt trong'
    ],
    explanation: 'CaO tác dụng mãnh liệt với nước sinh Ca(OH)2 tỏa nhiều nhiệt. Ca(OH)2 có tính bazơ giúp trung hòa axit trong đất phèn, khử chua hiệu quả.'
  },
  {
    target: 'Baking soda (Natri hiđrocacbonat - NaHCO3)',
    feature: 'Giải phóng CO2 khi gặp axit, giúp bột bánh nở',
    options: [
      'Giải phóng CO2 khi gặp axit, giúp bột bánh nở',
      'Sản xuất phân đạm bón cho cây lúa nước',
      'Chất diệt khuẩn sát trùng dụng cụ phẫu thuật y tế',
      'Chất xúc tác trong phản ứng luyện gang thép'
    ],
    explanation: 'NaHCO3 bị nhiệt phân sinh khí CO2 làm xốp bánh. NaHCO3 cũng giải phóng CO2 khi gặp axit, ví dụ: NaHCO3 + HCl -> NaCl + CO2 + H2O.'
  },
  {
    target: 'Khí NH3 (Amoniac)',
    feature: 'Có mùi khai đặc trưng và làm giấy quỳ tím ẩm chuyển sang màu xanh',
    options: [
      'Có mùi khai đặc trưng và làm giấy quỳ tím ẩm chuyển sang màu xanh',
      'Làm đục nước vôi trong ngay lập tức',
      'Làm mất màu dung dịch nước brom trong bóng tối',
      'Cháy với ngọn lửa màu vàng rực và tạo kết tủa trắng'
    ],
    explanation: 'NH3 tan nhiều trong nước tạo môi trường bazơ yếu (NH3 + H2O <=> NH4+ + OH-) nên làm quỳ tím ẩm hóa xanh.'
  },
  {
    target: 'Ion Fe³⁺ (trong dung dịch FeCl3)',
    feature: 'Tác dụng với dung dịch NaOH tạo kết tủa màu nâu đỏ Fe(OH)3',
    options: [
      'Tác dụng với dung dịch NaOH tạo kết tủa màu nâu đỏ Fe(OH)3',
      'Tác dụng với dung dịch NaOH tạo kết tủa xanh lam',
      'Tác dụng với dung dịch BaCl2 tạo kết tủa trắng',
      'Làm mất màu dung dịch phenolphtalein màu hồng'
    ],
    explanation: 'Ion Fe³⁺ phản ứng với OH⁻ tạo kết tủa hiđroxit màu nâu đỏ đặc trưng: Fe³⁺ + 3OH⁻ -> Fe(OH)3↓.'
  },
  {
    target: 'Ion Cu²⁺ (trong dung dịch CuSO4)',
    feature: 'Tác dụng với dung dịch kiềm tạo kết tủa màu xanh lam Cu(OH)2',
    options: [
      'Tác dụng với dung dịch kiềm tạo kết tủa màu xanh lam Cu(OH)2',
      'Tác dụng với dung dịch kiềm tạo kết tủa trắng xanh hóa nâu',
      'Tác dụng với dung dịch AgNO3 tạo kết tủa màu vàng tươi',
      'Tạo khí không màu hóa nâu ngoài không khí'
    ],
    explanation: 'Cu²⁺ + 2OH⁻ -> Cu(OH)2↓ (màu xanh lam). Kết tủa này tan được trong dung dịch NH3 dư tạo phức xanh thẫm.'
  },
  {
    target: 'Ion CO₃²⁻ (Muối cacbonat tan như Na2CO3)',
    feature: 'Tác dụng với dung dịch HCl loãng tạo bọt khí CO2 làm đục nước vôi trong',
    options: [
      'Tác dụng với dung dịch HCl loãng tạo bọt khí CO2 làm đục nước vôi trong',
      'Tác dụng với dung dịch HCl tạo kết tủa trắng không tan',
      'Tác dụng với dung dịch NaOH giải phóng khí có mùi khai',
      'Làm quỳ tím chuyển sang màu đỏ tươi'
    ],
    explanation: 'CO₃²⁻ + 2H⁺ -> CO2↑ + H2O. Khí CO2 sinh ra không màu, không mùi và làm đục dung dịch Ca(OH)2.'
  },
  {
    target: 'Khí O2 (Oxi)',
    feature: 'Làm tàn đóm đỏ bùng cháy sáng trở lại',
    options: [
      'Làm tàn đóm đỏ bùng cháy sáng trở lại',
      'Làm tắt ngay que đóm đang cháy',
      'Làm mất màu dung dịch thuốc tím KMnO4 ở nhiệt độ thường',
      'Tạo khói trắng đặc khi tiếp xúc với hơi HCl'
    ],
    explanation: 'O2 duy trì mạnh sự cháy, do đó que đóm còn tàn đỏ khi đưa vào bình chứa khí O2 sẽ bùng cháy rực rỡ.'
  },
  {
    target: 'Ion NH₄⁺ (Muối amoni như NH4Cl)',
    feature: 'Đun nhẹ với dung dịch NaOH sinh khí có mùi khai làm xanh quỳ tím ẩm',
    options: [
      'Đun nhẹ với dung dịch NaOH sinh khí có mùi khai làm xanh quỳ tím ẩm',
      'Tác dụng với dung dịch HCl loãng sinh khí làm đục nước vôi trong',
      'Tác dụng với dung dịch NaOH tạo kết tủa màu nâu đỏ',
      'Tác dụng với dung dịch BaCl2 tạo kết tủa màu trắng'
    ],
    explanation: 'Ion NH₄⁺ tác dụng với ion OH⁻ khi đun nóng giải phóng khí amoniac: NH₄⁺ + OH⁻ -> NH3↑ + H2O.'
  },
];

export function generateSubstanceMatchQuestion(difficulty: 'easy' | 'medium' | 'hard'): ChemistryGeneratedQuestion {
  const id = `recog_${difficulty}_${Date.now()}_${randInt(100, 999)}`;
  const item = pickRandom(CHEMISTRY_RECOGNITION_DATA);
  const shuffledOptions = [...item.options].sort(() => Math.random() - 0.5);
  let correctIdx = shuffledOptions.indexOf(item.feature);
  if (correctIdx === -1) {
    shuffledOptions[0] = item.feature;
    correctIdx = 0;
  }
  const letterMap = ['A', 'B', 'C', 'D'];
  const correctLetter = letterMap[correctIdx] || 'A';

  return {
    id,
    mode: 'substance_match',
    difficulty,
    grade: 9,
    chapter: 'Nhận biết & Ứng dụng Hóa chất',
    equation: `Hiện tượng hoặc ứng dụng đặc trưng nhất dùng để nhận biết [${item.target}] là gì?`,
    correctValue: item.feature,
    correctIndex: correctIdx,
    options: shuffledOptions,
    acceptedAnswers: [
      item.feature.toLowerCase(),
      correctLetter.toLowerCase(),
      String(correctIdx + 1),
    ],
    explanation: item.explanation,
    timeLimitSec: difficulty === 'easy' ? 45 : difficulty === 'medium' ? 65 : 90,
  };
}

/**
 * 3. DUNG DỊCH, AXIT - BAZƠ & ĐỘ pH (solution_ph)
 */
export const PH_QUESTIONS_DATA = [
  {
    equation: 'Dung dịch axit clohiđric (HCl 0.1M) làm đổi màu quỳ tím và có giá trị pH khoảng bao nhiêu?',
    options: ['Làm quỳ tím hóa đỏ, pH ≈ 1', 'Làm quỳ tím hóa xanh, pH ≈ 13', 'Không đổi màu quỳ tím, pH = 7', 'Làm phenolphtalein hóa hồng, pH ≈ 11'],
    answer: 'Làm quỳ tím hóa đỏ, pH ≈ 1',
    explanation: 'HCl là axit mạnh phân li hoàn toàn: [H+] = 0.1M => pH = -log(0.1) = 1. Môi trường axit làm quỳ tím hóa đỏ.'
  },
  {
    equation: 'Dung dịch natri hiđroxit (NaOH 0.01M) làm đổi màu các chất chỉ thị như thế nào?',
    options: ['Làm quỳ tím hóa xanh, phenolphtalein hóa hồng', 'Làm quỳ tím hóa đỏ, phenolphtalein không màu', 'Không làm đổi màu cả hai chất chỉ thị', 'Làm quỳ tím hóa xanh, phenolphtalein mất màu'],
    answer: 'Làm quỳ tím hóa xanh, phenolphtalein hóa hồng',
    explanation: 'NaOH là bazơ kiềm mạnh, pH > 7 làm quỳ tím chuyển màu xanh và làm dung dịch phenolphtalein không màu chuyển sang màu hồng đậm.'
  },
  {
    equation: 'Nước cất tinh khiết ở 25°C có giá trị pH bằng bao nhiêu và thuộc môi trường gì?',
    options: ['pH = 7 (môi trường trung tính)', 'pH < 7 (môi trường axit nhẹ)', 'pH > 7 (môi trường bazơ)', 'pH = 0 (môi trường không ion)'],
    answer: 'pH = 7 (môi trường trung tính)',
    explanation: 'Ở 25°C, nước tinh khiết có [H+] = [OH-] = 10^-7 M, do đó pH = 7 là môi trường trung tính hoàn hảo.'
  },
  {
    equation: 'Trộn 100 mL dung dịch HCl 0.1M với 100 mL dung dịch NaOH 0.1M thu được dung dịch có pH bằng bao nhiêu?',
    options: ['pH = 7', 'pH = 1', 'pH = 13', 'pH = 3'],
    answer: 'pH = 7',
    explanation: 'Số mol HCl = 0.1 × 0.1 = 0.01 mol. Số mol NaOH = 0.1 × 0.1 = 0.01 mol. Hai chất phản ứng vừa đủ theo tỉ lệ 1:1 tạo NaCl trung tính, pH = 7.'
  },
  {
    equation: 'Mưa axit là hiện tượng nước mưa có độ pH dưới bao nhiêu, gây hại cho mùa màng và công trình kiến trúc?',
    options: ['pH < 5.6', 'pH < 7.0', 'pH < 2.0', 'pH > 8.5'],
    answer: 'pH < 5.6',
    explanation: 'Nước mưa bình thường hòa tan CO2 có pH ≈ 5.6. Khi nhiễm khí SO2, NOx từ khí thải nhà máy, nước mưa có pH < 5.6 được gọi là mưa axit.'
  },
  {
    equation: 'Để hạ độ chua của đất trồng có pH = 4.5 về mức thích hợp cho cây trồng, người nông dân thường bón chất nào?',
    options: ['Vôi bột (CaO hoặc Ca(OH)2)', 'Phân đạm ure ((NH2)2CO)', 'Muối ăn (NaCl)', 'Dung dịch axit sunfuric loãng'],
    answer: 'Vôi bột (CaO hoặc Ca(OH)2)',
    explanation: 'Đất chua có pH < 7 chứa nhiều ion H+. Vôi tôi Ca(OH)2 có tính bazơ giúp trung hòa ion H+, nâng pH của đất lên mức màu mỡ.'
  },
  {
    equation: 'Dung dịch axit nitric (HNO3) có nồng độ 0.001M (phân li hoàn toàn) có giá trị pH bằng bao nhiêu?',
    options: ['pH = 3', 'pH = 1', 'pH = 11', 'pH = 4'],
    answer: 'pH = 3',
    explanation: 'HNO3 là axit mạnh: [H+] = 0.001M = 10^-3 M => pH = -log(10^-3) = 3.'
  },
  {
    equation: 'Dung dịch KOH 0.001M ở 25°C có giá trị pH bằng bao nhiêu?',
    options: ['pH = 11', 'pH = 3', 'pH = 12', 'pH = 10'],
    answer: 'pH = 11',
    explanation: 'KOH phân li hoàn toàn cho [OH-] = 10^-3 M => pOH = 3 => pH = 14 - 3 = 11.'
  },
  {
    equation: 'Dung dịch H2SO4 0.005M (giả thiết phân li hoàn toàn cả 2 nấc) có giá trị pH bằng bao nhiêu?',
    options: ['pH = 2', 'pH = 2.3', 'pH = 3', 'pH = 12'],
    answer: 'pH = 2',
    explanation: 'Mỗi phân tử H2SO4 phân li hoàn toàn tạo 2 H+: [H+] = 2 × 0.005 = 0.01M = 10^-2 M => pH = 2.'
  },
  {
    equation: 'Dung dịch nào sau đây có giá trị pH > 7 do phản ứng thủy phân của ion muối trong nước?',
    options: ['Dung dịch Na2CO3', 'Dung dịch NaCl', 'Dung dịch NH4Cl', 'Dung dịch KNO3'],
    answer: 'Dung dịch Na2CO3',
    explanation: 'Ion CO3^2- thủy phân trong nước tạo ion OH-: CO3^2- + H2O <=> HCO3^- + OH^-, nên dung dịch Na2CO3 có môi trường kiềm (pH > 7).'
  },
  {
    equation: 'Dung dịch muối NH4Cl 0.1M có môi trường và khoảng giá trị pH như thế nào?',
    options: ['Môi trường axit (pH < 7)', 'Môi trường bazơ (pH > 7)', 'Môi trường trung tính (pH = 7)', 'Không xác định được pH'],
    answer: 'Môi trường axit (pH < 7)',
    explanation: 'Ion NH4+ bị thủy phân trong nước: NH4+ + H2O <=> NH3 + H3O+, tạo môi trường axit nhẹ có pH < 7.'
  },
  {
    equation: 'Khi pha loãng 10 lần một dung dịch axit mạnh HCl có pH = 2 bằng nước cất, giá trị pH mới bằng bao nhiêu?',
    options: ['pH = 3', 'pH = 1', 'pH = 20', 'pH = 2.5'],
    answer: 'pH = 3',
    explanation: 'Pha loãng 10 lần làm [H+] giảm 10 lần từ 10^-2 M xuống 10^-3 M, nên pH tăng thêm 1 đơn vị thành pH = 3.'
  },
  {
    equation: 'Trong phép chuẩn độ dung dịch NaOH chưa biết nồng độ bằng dung dịch chuẩn HCl 0.1M với chất chỉ thị phenolphtalein, điểm tương đương xuất hiện khi nào?',
    options: ['Dung dịch vừa mất màu hồng sang không màu', 'Dung dịch chuyển từ không màu sang màu đỏ thẫm', 'Xuất hiện kết tủa trắng không tan', 'Dung dịch chuyển sang màu xanh lam'],
    answer: 'Dung dịch vừa mất màu hồng sang không màu',
    explanation: 'Ban đầu dung dịch NaOH có phenolphtalein màu hồng. Khi nhỏ HCl tới điểm tương đương (pH ≈ 7), phenolphtalein chuyển về trạng thái không màu.'
  },
  {
    equation: 'Theo thuyết Bronsted - Lowry, vai trò của phân tử NH3 trong cân bằng NH3 + H2O <=> NH4+ + OH- là gì?',
    options: ['Bazơ (nhận proton H+)', 'Axit (nhường proton H+)', 'Chất lưỡng tính', 'Chất oxi hóa mạnh'],
    answer: 'Bazơ (nhận proton H+)',
    explanation: 'Trong cân bằng trên, NH3 nhận 1 proton H+ từ H2O để tạo thành NH4+, do đó NH3 đóng vai trò là bazơ theo Bronsted - Lowry.'
  },
  {
    equation: 'Khi trộn 100 mL dung dịch Ba(OH)2 0.05M với 100 mL dung dịch HCl 0.1M thu được dung dịch có pH bằng bao nhiêu?',
    options: ['pH = 7', 'pH = 1', 'pH = 12', 'pH = 13'],
    answer: 'pH = 7',
    explanation: 'n(OH-) = 2 × 0.05 × 0.1 = 0.01 mol; n(H+) = 0.1 × 0.1 = 0.01 mol. Phản ứng trung hòa vừa đủ tạo muối trung tính BaCl2 => pH = 7.'
  },
];

export function generateSolutionPhQuestion(difficulty: 'easy' | 'medium' | 'hard'): ChemistryGeneratedQuestion {
  const id = `ph_${difficulty}_${Date.now()}_${randInt(100, 999)}`;
  const item = pickRandom(PH_QUESTIONS_DATA);
  const shuffledOptions = [...item.options].sort(() => Math.random() - 0.5);
  let correctIdx = shuffledOptions.indexOf(item.answer);
  if (correctIdx === -1) {
    shuffledOptions[0] = item.answer;
    correctIdx = 0;
  }
  const letterMap = ['A', 'B', 'C', 'D'];
  const correctLetter = letterMap[correctIdx] || 'A';

  return {
    id,
    mode: 'solution_ph',
    difficulty,
    grade: 11,
    chapter: 'Cân bằng ion trong dung dịch & Độ pH',
    equation: item.equation,
    correctValue: item.answer,
    correctIndex: correctIdx,
    options: shuffledOptions,
    acceptedAnswers: [
      item.answer.toLowerCase(),
      correctLetter.toLowerCase(),
      String(correctIdx + 1),
    ],
    explanation: item.explanation,
    timeLimitSec: difficulty === 'easy' ? 45 : difficulty === 'medium' ? 60 : 85,
  };
}

/**
 * 4. HÓA HỌC HỮU CƠ (organic_reactions):
 * Hiđrocacbon, Ancol, Este, Cacbohiđrat, Amino axit, Polime.
 */
export const ORGANIC_QUESTIONS_DATA = [
  {
    equation: 'Phản ứng đặc trưng giữa axit axetic (CH3COOH) và ancol etylic (C2H5OH) có mặt H2SO4 đặc làm xúc tác là phản ứng gì?',
    options: ['Phản ứng este hóa tạo etyl axetat', 'Phản ứng trùng ngưng tạo tơ nilon', 'Phản ứng xà phòng hóa tạo xà phòng', 'Phản ứng cộng hợp làm mất màu brom'],
    answer: 'Phản ứng este hóa tạo etyl axetat',
    explanation: 'CH3COOH + C2H5OH <->[H2SO4 d, t°] CH3COOC2H5 (etyl axetat có mùi thơm quả chín) + H2O. Đây là phản ứng este hóa thuận nghịch.'
  },
  {
    equation: 'Khi đun nóng chất béo (trieste của glixerol và axit béo) với dung dịch kiềm NaOH, sản phẩm thu được gồm những chất nào?',
    options: ['Xà phòng (muối natri của axit béo) và glixerol', 'Axit béo tự do và khí metan', 'Etyl axetat và nước', 'Rượu etylic và natri cacbonat'],
    answer: 'Xà phòng (muối natri của axit béo) và glixerol',
    explanation: 'Thủy phân chất béo trong môi trường kiềm gọi là phản ứng xà phòng hóa: (RCOO)3C3H5 + 3NaOH -> 3RCOONa (xà phòng) + C3H5(OH)3 (glixerol).'
  },
  {
    equation: 'Hợp chất hữu cơ nào sau đây tham gia phản ứng cộng brom (Br2) và phản ứng trùng hợp tạo nhựa PE?',
    options: ['Etilen (CH2=CH2)', 'Metan (CH4)', 'Benzen (C6H6)', 'Axit axetic (CH3COOH)'],
    answer: 'Etilen (CH2=CH2)',
    explanation: 'Etilen có liên kết đôi C=C, tham gia phản ứng trùng hợp ở nhiệt độ và áp suất cao: n CH2=CH2 -> (-CH2-CH2-)n (nhựa polietilen - PE).'
  },
  {
    equation: 'Polime nào sau đây được tổng hợp từ phản ứng trùng hợp vinyl clorua (CH2=CHCl)?',
    options: ['Poli(vinyl clorua) - nhựa PVC', 'Tơ nitron (olon)', 'Poli(etylen terephtalat) - PET', 'Cao su buna-S'],
    answer: 'Poli(vinyl clorua) - nhựa PVC',
    explanation: 'Trùng hợp vinyl clorua: n CH2=CHCl -> (-CH2-CH(Cl)-)n tạo thành nhựa PVC dùng làm ống dẫn nước, vỏ bọc dây điện.'
  },
  {
    equation: 'Khi nhỏ vài giọt dung dịch Iot (I2) vào lát cắt củ khoai lang hoặc cơm nguội, ta quan sát được hiện tượng gì?',
    options: ['Xuất hiện màu xanh tím đặc trưng', 'Xuất hiện kết tủa trắng', 'Có sủi bọt khí không màu', 'Chuyển sang màu đỏ rực'],
    answer: 'Xuất hiện màu xanh tím đặc trưng',
    explanation: 'Khoai lang và cơm nguội chứa nhiều tinh bột. Tinh bột tạo phức chất màu xanh tím đặc trưng với phân tử iot.'
  },
  {
    equation: 'Để làm sạch dầu mỡ dính trên chảo rán bát đĩa, ta dùng nước rửa chén. Cơ chế làm sạch dựa trên tính chất gì?',
    options: ['Chất hoạt động bề mặt tạo nhũ tương phân tán dầu mỡ vào nước', 'Axit mạnh hòa tan hoàn toàn chất béo', 'Phản ứng đốt cháy chất béo thành CO2 và H2O', 'Khí clo tẩy trắng hòa tan lipit'],
    answer: 'Chất hoạt động bề mặt tạo nhũ tương phân tán dầu mỡ vào nước',
    explanation: 'Nước rửa chén chứa phân tử chất hoạt động bề mặt có 1 đầu ưa nước và 1 đuôi kỵ nước (ưa dầu), giúp bọc các giọt chất béo và phân tán vào nước.'
  },
  {
    equation: 'Hiđrocacbon nào sau đây thuộc dãy đồng đẳng ankin, có một liên kết ba C≡C và phản ứng tạo kết tủa với AgNO3 trong NH3?',
    options: ['Axetilen (CH≡CH)', 'Etilen (CH2=CH2)', 'Etan (CH3-CH3)', 'Benzen (C6H6)'],
    answer: 'Axetilen (CH≡CH)',
    explanation: 'Axetilen (ethyne, HC≡CH) là alk-1-yne có nguyên tử H linh động gắn vào cacbon mang nối ba nên tạo kết tủa vàng nhạt Ag2C2 với AgNO3/NH3.'
  },
  {
    equation: 'Phản ứng đặc trưng của ankan (như metan CH4) với khí clo (Cl2) khi có chiếu sáng là phản ứng gì?',
    options: ['Phản ứng thế nguyên tử hiđro bằng nguyên tử clo', 'Phản ứng cộng mở vòng', 'Phản ứng trùng hợp tạo polime', 'Phản ứng tráng bạc'],
    answer: 'Phản ứng thế nguyên tử hiđro bằng nguyên tử clo',
    explanation: 'Ankan chỉ có liên kết đơn C-C và C-H bền vững nên phản ứng đặc trưng là phản ứng thế halogen khi có ánh sáng hoặc đun nóng: CH4 + Cl2 ->[as] CH3Cl + HCl.'
  },
  {
    equation: 'Thuốc thử nào dùng để phân biệt nhanh anđehit axetic (CH3CHO) với ancol etylic (C2H5OH)?',
    options: ['Dung dịch AgNO3 trong NH3 (đun nóng)', 'Quỳ tím ẩm', 'Dung dịch NaCl bão hòa', 'Nước cất ở nhiệt độ phòng'],
    answer: 'Dung dịch AgNO3 trong NH3 (đun nóng)',
    explanation: 'CH3CHO có nhóm chức -CHO nên tham gia phản ứng tráng bạc tạo lớp Ag sáng bóng, còn C2H5OH không phản ứng.'
  },
  {
    equation: 'Oxi hóa không hoàn toàn ancol bậc một (R-CH2OH) bằng CuO đun nóng thu được sản phẩm hữu cơ chính thuộc loại hợp chất nào?',
    options: ['Anđehit (R-CHO)', 'Xeton (R-CO-R)', 'Este (R-COO-R)', 'Anken'],
    answer: 'Anđehit (R-CHO)',
    explanation: 'Ancol bậc một tác dụng với CuO đun nóng bị oxi hóa thành anđehit: R-CH2OH + CuO ->[t°] R-CHO + Cu + H2O.'
  },
  {
    equation: 'Hợp chất hữu cơ X vừa tác dụng với dung dịch HCl, vừa tác dụng với dung dịch NaOH (tính lưỡng tính). X có thể là chất nào?',
    options: ['Glyxin (H2N-CH2-COOH)', 'Etyl axetat (CH3COOC2H5)', 'Ancol etylic (C2H5OH)', 'Saccarozơ (C12H22O11)'],
    answer: 'Glyxin (H2N-CH2-COOH)',
    explanation: 'Glyxin là amino axit chứa đồng thời nhóm bazơ (-NH2) và nhóm axit (-COOH) nên có tính chất lưỡng tính.'
  },
  {
    equation: 'Hợp chất cacbohiđrat nào sau đây thuộc loại đisaccarit và bị thủy phân trong môi trường axit tạo ra glucozơ và fructozơ?',
    options: ['Saccarozơ (C12H22O11)', 'Glucozơ (C6H12O6)', 'Tinh bột ((C6H10O5)n)', 'Xenlulozơ ((C6H10O5)n)'],
    answer: 'Saccarozơ (C12H22O11)',
    explanation: 'Saccarozơ (đường mía) là đisaccarit cấu tạo từ 1 gốc α-glucozơ và 1 gốc β-fructozơ: C12H22O11 + H2O ->[H+, t°] C6H12O6 (glucozơ) + C6H12O6 (fructozơ).'
  },
  {
    equation: 'Dung dịch metylamin (CH3NH2) trong nước làm giấy quỳ tím chuyển sang màu gì?',
    options: ['Màu xanh', 'Màu đỏ', 'Không đổi màu', 'Mất màu hoàn toàn'],
    answer: 'Màu xanh',
    explanation: 'Metylamin là amin béo có tính bazơ mạnh hơn NH3, tan trong nước tạo OH- nên làm quỳ tím hóa xanh.'
  },
  {
    equation: 'Phản ứng đặc trưng dùng để nhận biết peptit từ tripeptit trở lên (có từ 2 liên kết peptit trở lên) là phản ứng màu biure với thuốc thử nào?',
    options: ['Cu(OH)2 trong môi trường kiềm (tạo màu tím)', 'Dung dịch nước brom (tạo kết tủa trắng)', 'Dung dịch I2 (tạo màu xanh tím)', 'Quỳ tím ẩm (chuyển màu đỏ)'],
    answer: 'Cu(OH)2 trong môi trường kiềm (tạo màu tím)',
    explanation: 'Các peptit có từ hai liên kết peptit (-CO-NH-) trở lên phản ứng với Cu(OH)2 trong môi trường kiềm tạo phức chất màu tím đặc trưng (phản ứng màu biure).'
  },
  {
    equation: 'Etyl fomat (HCOOC2H5) có công thức phân tử nào và có khả năng tham gia phản ứng tráng bạc không?',
    options: ['C3H6O2 và có tham gia phản ứng tráng bạc', 'C3H6O2 và không tham gia phản ứng tráng bạc', 'C4H8O2 và có tham gia phản ứng tráng bạc', 'C2H4O2 và không tham gia phản ứng tráng bạc'],
    answer: 'C3H6O2 và có tham gia phản ứng tráng bạc',
    explanation: 'Este của axit fomic (HCOOR) có nhóm H-COO- mang đặc điểm cấu trúc tương tự nhóm -CHO nên tham gia được phản ứng tráng bạc với AgNO3/NH3.'
  },
];

export function generateOrganicQuestion(difficulty: 'easy' | 'medium' | 'hard'): ChemistryGeneratedQuestion {
  const id = `org_${difficulty}_${Date.now()}_${randInt(100, 999)}`;
  const item = pickRandom(ORGANIC_QUESTIONS_DATA);
  const shuffledOptions = [...item.options].sort(() => Math.random() - 0.5);
  let correctIdx = shuffledOptions.indexOf(item.answer);
  if (correctIdx === -1) {
    shuffledOptions[0] = item.answer;
    correctIdx = 0;
  }
  const letterMap = ['A', 'B', 'C', 'D'];
  const correctLetter = letterMap[correctIdx] || 'A';

  return {
    id,
    mode: 'organic_reactions',
    difficulty,
    grade: 12,
    chapter: 'Hóa học Hữu cơ & Polime',
    equation: item.equation,
    correctValue: item.answer,
    correctIndex: correctIdx,
    options: shuffledOptions,
    acceptedAnswers: [
      item.answer.toLowerCase(),
      correctLetter.toLowerCase(),
      String(correctIdx + 1),
    ],
    explanation: item.explanation,
    timeLimitSec: difficulty === 'easy' ? 45 : difficulty === 'medium' ? 70 : 100,
  };
}

/**
 * 5. THÍ NGHIỆM & AN TOÀN PHÒNG HÓA HỌC (experiment_lab)
 */
// NHS, Acid and chemical burns — https://www.nhs.uk/conditions/acid-and-chemical-burns/
const safetyQuestions = [
  {
    equation: 'Khi pha loãng axit sunfuric đặc (H2SO4 đặc), thao tác an toàn bắt buộc phải thực hiện là gì?',
    options: [
      'Rót từ từ axit đặc vào nước và khuấy nhẹ bằng đũa thủy tinh',
      'Rót nhanh nước vào axit đặc',
      'Đổ đồng thời cả axit và nước vào cốc thủy tinh',
      'Đun sôi nước trước rồi mới đổ axit vào'
    ],
    answer: 'Rót từ từ axit đặc vào nước và khuấy nhẹ bằng đũa thủy tinh',
    explanation: 'Axit sunfuric đặc tan trong nước tỏa lượng nhiệt rất lớn. Nếu rót nước vào axit, nước sôi đột ngột làm bắn axit ra ngoài gây bỏng cực kỳ nguy hiểm. Bắt buộc rót từ từ axit vào nước.'
  },
  {
    equation: 'Khí mới sinh ra chưa được xác định. Em nên làm gì?',
    options: ['Tránh hít khí và báo giáo viên', 'Ngửi trực tiếp', 'Phẩy khí về phía mũi', 'Tự đốt thử'],
    answer: 'Tránh hít khí và báo giáo viên',
    explanation: 'Không dùng mùi để nhận biết khí chưa rõ danh tính. Khí có thể độc hoặc gây kích ứng.'
  },
  {
    equation: 'Vì sao không được tự châm lửa vào dòng khí H2 có thể lẫn không khí?',
    options: ['Hỗn hợp có thể gây nổ', 'H2 là chất oxi hóa mạnh', 'H2 không cháy', 'H2 tạo kết tủa với O2'],
    answer: 'Hỗn hợp có thể gây nổ',
    explanation: 'Hiđro dễ cháy. Khi lẫn không khí và gặp nguồn lửa, hỗn hợp có thể nổ.'
  },
  {
    equation: 'Nếu không may bị dung dịch axit đặc bắn vào da tay trong phòng thí nghiệm, bước sơ cứu đầu tiên cần làm là gì?',
    options: [
      'Xả ngay bằng nhiều nước sạch, báo giáo viên và gọi cấp cứu',
      'Bôi ngay dung dịch NaOH đặc để trung hòa',
      'Lấy khăn khô chà xát thật mạnh lên vết thương',
      'Bôi dầu ăn hoặc mỡ động vật lên vết bỏng'
    ],
    answer: 'Xả ngay bằng nhiều nước sạch, báo giáo viên và gọi cấp cứu',
    explanation: 'Rửa dưới dòng nước chảy liên tục giúp làm loãng nhanh và cuốn trôi axit, giảm thiểu tổn thương ăn mòn mô da. Không tự trung hòa trên da hay bôi thêm hóa chất. Cần được cấp cứu y tế.'
  },
  {
    equation: 'Dụng cụ nào sau đây được dùng để đo chính xác thể tích chất lỏng trong phép chuẩn độ dung dịch?',
    options: ['Buret (Burette)', 'Ống nghiệm (Test tube)', 'Cốc thủy tinh chịu nhiệt (Beaker)', 'Bình cầu đáy tròn (Round flask)'],
    answer: 'Buret (Burette)',
    explanation: 'Buret có chia vạch thể tích chính xác đến 0.05 - 0.1 mL và có khóa điều chỉnh tốc độ nhỏ giọt, là dụng cụ đo chuẩn độ chính xác nhất trong phòng thí nghiệm.'
  },
];

const colors = [...new Set(precipitates.map(p => p.color))];
export const EXPERIMENT_LAB_DATA = [
  ...safetyQuestions.map(q => ({ ...q, difficulty: 'easy' })),
  ...precipitates.flatMap(({formula, ion, reagent, color}, i) => {
    const explanation = `Khi thêm vừa đủ ${reagent}, ion ${ion} tạo kết tủa ${formula} màu ${color}. Xét mẫu đơn, không có ion cản trở và tích hoạt độ ion vượt Ksp.`;
    const alternatives = precipitates.filter(p => p.formula !== formula);
    return [
      {
        difficulty: 'medium',
        equation: `Cho vừa đủ ${reagent} vào dung dịch chứa ${ion}. Kết tủa mới tạo có màu gì? (Không có ion cản trở.)`,
        options: [color, ...colors.filter(c => c !== color).slice(0, 3)],
        answer: color, explanation,
      },
      {
        difficulty: 'hard',
        equation: `Mẫu chỉ chứa một muối tan. Thêm vừa đủ ${reagent} thấy kết tủa ${color}. Nếu ion cần nhận biết là ${ion}, công thức kết tủa là gì?`,
        options: [formula, ...[0, 1, 2].map(j => alternatives[(i+j)%alternatives.length].formula)],
        answer: formula, explanation,
      },
    ];
  }),
];

export function generateExperimentLabQuestion(difficulty: 'easy' | 'medium' | 'hard', seen?: ReadonlySet<string>): ChemistryGeneratedQuestion {
  const id = `lab_${difficulty}_${Date.now()}_${randInt(100, 999)}`;
  const pool = EXPERIMENT_LAB_DATA.filter(q => q.difficulty === difficulty);
  const remaining = pool.filter(q => !seen?.has(q.equation));
  const item = pickRandom(remaining.length ? remaining : pool);
  const shuffledOptions = [...item.options].sort(() => Math.random() - 0.5);
  let correctIdx = shuffledOptions.indexOf(item.answer);
  if (correctIdx === -1) {
    shuffledOptions[0] = item.answer;
    correctIdx = 0;
  }
  const letterMap = ['A', 'B', 'C', 'D'];
  const correctLetter = letterMap[correctIdx] || 'A';

  return {
    id,
    mode: 'experiment_lab',
    difficulty,
    grade: 10,
    chapter: 'Kỹ năng Thí nghiệm & An toàn Hóa học',
    equation: item.equation,
    correctValue: item.answer,
    correctIndex: correctIdx,
    options: shuffledOptions,
    acceptedAnswers: [
      item.answer.toLowerCase(),
      correctLetter.toLowerCase(),
      String(correctIdx + 1),
    ],
    explanation: item.explanation,
    timeLimitSec: difficulty === 'easy' ? 45 : difficulty === 'medium' ? 60 : 85,
  };
}

/**
 * Bộ điều phối tổng quát sinh câu hỏi Hóa học theo chế độ
 */
export function generateChemistryQuestion(mode: string, difficulty: 'easy' | 'medium' | 'hard'): ChemistryGeneratedQuestion {
  switch (mode) {
    case 'mol_calc':
      return generateMolCalcQuestion(difficulty);
    case 'substance_match':
      return generateSubstanceMatchQuestion(difficulty);
    case 'solution_ph':
      return generateSolutionPhQuestion(difficulty);
    case 'organic_reactions':
      return generateOrganicQuestion(difficulty);
    case 'experiment_lab':
      return generateExperimentLabQuestion(difficulty);
    default:
      return generateMolCalcQuestion(difficulty);
  }
}
