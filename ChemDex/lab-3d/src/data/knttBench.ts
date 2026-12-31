import {practicals,practicalKeys,type PracticalKey} from './schoolPracticals.ts';
// Printed folios in Hóa học 10–12, Kết nối tri thức. Amounts are scaled for
// the virtual stock and glassware. Each variant gets a separate open beaker.
export type Grade = 10 | 11 | 12;
export type Portion = readonly [formula: string, amount: number];
export interface BenchExperiment {
  grade: Grade;
  page: number;
  title: string;
  equation: string;
  portions: Portion[];
  observe: string;
  practical?: PracticalKey;
  gasMode?: import('../engine/gasEquilibrium').GasMode;
  conductivity?: boolean;
  heat?: number;
  electrolyte?: 'CuSO4' | 'CuCl2';
  activation?: 'kmno4_thermal' | 'fe_s_combination' | 's_oxygen';
}
const plate = (
  grade: Grade,
  page: number,
  title: string,
  equation: string,
  portions: Portion[],
  observe: string,
  heat?: number,
): BenchExperiment => ({ grade, page, title, equation, portions, observe, heat });
const indicator: Portion = ['Phenolphthalein', 0.1];
const copper: Portion[] = [
  ['CuSO4', 0.5],
  ['NaOH', 2],
];
const silver: Portion[] = [
  ['AgNO3', 4],
  ['NH3 (aq)', 3],
];
const nail: Portion[] = [
  ['CuSO4 (0.1 M)', 30],
  ['Fe (nail)', 0.5],
];
const iron = 'Fe(s) + CuSO₄(aq) → FeSO₄(aq) + Cu(s)';
const coating = 'Theo dõi lớp Cu đỏ nâu trên phần đinh ngập trong dung dịch và màu xanh nhạt dần.';
const zinc = 'Zn + H₂SO₄ → ZnSO₄ + H₂↑';
const zincBath: Portion[] = [
  ['H2SO4 (dil)', 5],
  ['Zn', 0.05],
];
const acetate = 'CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻';
const haloform: Portion[] = [
  ['I2 (0.05 M)', 6],
  ['NaOH', 1],
];
const yellow = 'Quan sát màu iodine giảm và kết tủa CHI₃ vàng nhạt.';
const starch = 'Theo dõi màu xanh tím của phức iodine với hồ tinh bột.';
function conductivity(
  grade: Grade,
  page: number,
  title: string,
  equation: string,
  portions: Portion[],
  observe: string,
): BenchExperiment {
  return { ...plate(grade, page, 'Dẫn điện · ' + title, equation, portions, observe), conductivity: true };
}
const drySalt = (grade: Grade, page: number) =>
  conductivity(
    grade,
    page,
    'muối khan',
    'NaCl(s)',
    [['NaCl', 2]],
    'Các ion bị giữ trong mạng tinh thể. Thử đèn rồi thêm nước để kiểm tra lại.',
  );
export const benchExperiments: BenchExperiment[] = [
  ...practicalKeys.map(practical=>({...practicals[practical],practical,portions:[]})),
  plate(
    10,
    38,
    'Nước chlorine và KI',
    'Cl₂ + 2KI → 2KCl + I₂',
    [
      ['KI', 5],
      ['Cl2', 2],
    ],
    'Iodine làm dung dịch ngả nâu.',
  ),
  plate(
    10,
    38,
    'Na trong nước · so với Mg',
    '2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)↑',
    [['H2O', 30], indicator, ['Na', 0.05]],
    'Quan sát chuyển động trên mặt nước, bọt khí và vệt hồng. Chỉ dùng trong mô phỏng.',
  ),
  plate(
    10,
    38,
    'Mg trong nước nguội · đối chứng',
    'Mg + H₂O · rất chậm ở nhiệt độ thường',
    [['H2O', 20], indicator, ['Mg', 0.05]],
    'So với Na trong nước. Trong khoảng quan sát ngắn, Mg hầu như không sủi bọt.',
  ),
  plate(
    10,
    41,
    'MgO trong nước',
    'MgO + H₂O → Mg(OH)₂',
    [
      ['H2O', 10],
      ['MgO', 0.1],
      ['Litmus', 0.1],
    ],
    'Huyền phù trắng, quỳ chuyển xanh chậm.',
  ),
  plate(
    10,
    41,
    'P₂O₅ trong nước',
    'P₂O₅ + 3H₂O → 2H₃PO₄',
    [
      ['H2O', 10],
      ['P2O5', 0.1],
      ['Litmus', 0.1],
    ],
    'Quỳ chuyển đỏ trong môi trường acid.',
  ),
  plate(
    10,
    41,
    'Carbonate và nitric acid',
    'Na₂CO₃ + 2HNO₃ → 2NaNO₃ + CO₂↑ + H₂O',
    [
      ['Na2CO3', 1],
      ['HNO3 (dil)', 0.2],
      ['HNO3 (dil)', 1],
    ],
    'Thêm acid từng phần. Khi carbonate còn dư có thể tạo bicarbonate trước khi thấy bọt.',
  ),
  conductivity(
    10,
    54,
    'nước đường',
    'C₁₂H₂₂O₁₁(aq)',
    [['C12H22O11', 20]],
    'Saccharose tan ở dạng phân tử. Đèn tắt.',
  ),
  drySalt(10, 54),
  conductivity(
    10,
    54,
    'nước muối bão hòa',
    'NaCl(s) ⇌ Na⁺(aq) + Cl⁻(aq)',
    [
      ['H2O', 10],
      ['NaCl', 4],
    ],
    'Chờ hòa tan, có thể khuấy. Ion trong dung dịch dẫn điện dù còn muối dưới đáy.',
  ),
  plate(10, 73, 'Fe đẩy Cu khỏi dung dịch CuSO₄', iron, nail, coating),
  plate(
    10,
    73,
    'Đinh Fe trong acid loãng',
    'Fe(s) + H₂SO₄(aq) → FeSO₄(aq) + H₂(g)↑',
    [
      ['H2SO4 (dil)', 6],
      ['Fe (nail)', 0.5],
    ],
    'Quan sát bọt khí quanh sắt.',
  ),
  {
    ...plate(
      10,
      81,
      'Nhiệt phân thuốc tím',
      '2KMnO₄ → K₂MnO₄ + MnO₂ + O₂↑',
      [['KMnO4 (solid)', 0.5]],
      'Chạy lò ảo, theo dõi phần rắn sẫm màu và lượng O₂ tạo thành.',
    ),
    activation: 'kmno4_thermal',
  },
  plate(
    10,
    82,
    'Nhiệt trung hoà',
    'HCl + NaOH → NaCl + H₂O',
    [
      ['HCl (0.5 M)', 10],
      ['NaOH (0.5 M)', 10],
    ],
    'So nhiệt độ trước và sau khi trộn. Dung dịch vẫn trong.',
  ),
  ...['0.05', '0.3'].map((c) =>
    plate(
      10,
      95,
      'Tốc độ · Na₂S₂O₃ ' + c + ' M',
      'Na₂S₂O₃ + H₂SO₄ → Na₂SO₄ + S↓ + SO₂↑ + H₂O',
      [
        ['Na2S2O3 (' + c + ' M)', 5],
        ['H2SO4 (0.5 M)', 5],
      ],
      'So độ đục do lưu huỳnh ở hai nồng độ trong hai cốc riêng.',
    ),
  ),
  plate(
    10,
    97,
    'Mg trong nước nguội và nóng',
    'Mg + 2H₂O → Mg(OH)₂ + H₂↑',
    [['H2O', 10], indicator, ['Mg', 0.05]],
    'Quan sát ở nhiệt độ phòng trước khi bật bếp. Khi nóng, chú ý bọt khí và màu chỉ thị.',
    85,
  ),
  ...['CaCO3 (chips)', 'CaCO3'].map((stock, i) =>
    plate(
      10,
      98,
      i ? 'Đá vôi dạng bột' : 'Đá vôi dạng viên',
      'CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O',
      [
        ['HCl (0.5 M)', 10],
        [stock, 0.1],
      ],
      'So tốc độ sủi bọt với cùng khối lượng đá vôi trong cốc khác.',
    ),
  ),
  plate(
    10,
    99,
    'H₂O₂ · đối chứng không xúc tác',
    '2H₂O₂ → 2H₂O + O₂↑ (rất chậm)',
    [
      ['H2O', 15],
      ['H2O2 (30%)', 0.5],
    ],
    'Trong thời gian quan sát ngắn, so lượng bọt với cốc có MnO₂.',
  ),
  plate(
    10,
    99,
    'Phân huỷ H₂O₂ với MnO₂',
    '2H₂O₂ → 2H₂O + O₂↑',
    [
      ['H2O', 15],
      ['H2O2 (30%)', 0.5],
      ['MnO2', 0.1],
    ],
    'So lượng bọt trước và sau khi thêm xúc tác đen.',
  ),
  plate(10, 102, 'Kẽm trong sulfuric acid', zinc, zincBath, 'Quan sát H₂ thoát ra trên bề mặt kẽm.'),
  plate(
    10,
    107,
    'Sự thăng hoa của iodine',
    'I₂(s) ⇌ I₂(g)',
    [['I2 (solid)', 0.1]],
    'Quan sát sự chuyển pha khi làm ấm. Tắt bếp để mẫu nguội.',
    70,
  ),
  plate(
    10,
    110,
    'Chlorine đẩy bromine',
    'Cl₂ + 2NaBr → 2NaCl + Br₂',
    [
      ['NaBr', 5],
      ['Cl2', 2],
    ],
    'Bromine làm dung dịch vàng cam.',
  ),
  plate(
    10,
    110,
    'Bromine đẩy iodine',
    'Br₂ + 2NaI → 2NaBr + I₂',
    [
      ['NaI', 5],
      ['Br2', 2],
    ],
    'Theo dõi màu nâu của iodine.',
  ),
  plate(
    10,
    113,
    'Zn trong HCl',
    'Zn + 2HCl → ZnCl₂ + H₂↑',
    [
      ['HCl (dil)', 5],
      ['Zn', 0.05],
    ],
    'So bọt khí với mẫu Cu.',
  ),
  plate(
    10,
    113,
    'Cu trong HCl · đối chứng',
    'Cu + HCl loãng · không giải phóng H₂',
    [
      ['HCl (dil)', 5],
      ['Cu', 0.05],
    ],
    'Mẫu đồng vẫn còn, không có bọt hydrogen.',
  ),
  plate(
    10,
    114,
    'Bicarbonate và HCl',
    'NaHCO₃ + HCl → NaCl + H₂O + CO₂↑',
    [
      ['NaHCO3', 0.1],
      ['HCl (dil)', 5],
    ],
    'Bột trắng tan, có bọt khí.',
  ),
  ...['F', 'Cl', 'Br', 'I'].map((x, i) =>
    plate(
      10,
      115,
      'Nhận biết Na' + x + ' bằng AgNO₃',
      i ? 'Ag⁺ + ' + x + '⁻ → Ag' + x + '↓' : 'Ag⁺ + F⁻ · AgF tan',
      [
        [i === 1 ? 'NaCl (aq)' : 'Na' + x, 2],
        ['AgNO3', 5],
      ],
      ['Dung dịch vẫn trong.', 'AgCl trắng.', 'AgBr vàng kem.', 'AgI vàng.'][i],
    ),
  ),
  {
    ...plate(11, 6, 'Cân bằng hydrogen và iodine', 'H₂(g) + I₂(g) ⇌ 2HI(g)', [],
      'Ban đầu A (trái) chứa H₂ và I₂, B (phải) chứa HI. So màu tím của I₂ ở cùng nhiệt độ.'),
    gasMode: 'iodine',
  },
  {
    ...plate(11, 10, 'Nhiệt độ và cân bằng NO₂', '2NO₂(g) ⇌ N₂O₄(g)', [],
      'Ống giữa ở 25 °C. Thay đổi nhiệt độ hai ống bên và so màu nâu đỏ của NO₂.'),
    gasMode: 'thermal',
  },
  {
    ...plate(11, 13, 'Nén hỗn hợp NO₂ và N₂O₄', '2NO₂(g) ⇌ N₂O₄(g)', [],
      'Nén nhanh ở 25 °C. So màu ngay lúc nén với khi cân bằng trở lại.'),
    gasMode: 'compression',
  },
  plate(
    11,
    11,
    'Thuỷ phân acetate · nhiệt độ',
    acetate,
    [['CH3COONa (0.5 M)', 10], indicator],
    'So màu chỉ thị trước và sau khi làm ấm.',
    70,
  ),
  plate(
    11,
    12,
    'Thuỷ phân acetate · thêm acid',
    acetate,
    [['CH3COONa (0.5 M)', 10], indicator, ['CH3COOH (dil)', 1]],
    'Theo dõi màu hồng khi thêm acid.',
  ),
  conductivity(11, 16, 'nước tinh khiết', 'H₂O(l)', [['H2O', 20]], 'Lượng ion rất nhỏ, đèn không sáng rõ.'),
  drySalt(11, 16),
  conductivity(
    11,
    16,
    'nước muối',
    'NaCl(aq) → Na⁺(aq) + Cl⁻(aq)',
    [['NaCl (aq)', 20]],
    'Ion chuyển động trong dung dịch làm đèn sáng.',
  ),
  plate(
    11,
    25,
    'Chuẩn độ HCl bằng NaOH',
    'H⁺ + OH⁻ → H₂O',
    [['HCl (0.1 M)', 10], indicator, ['NaOH (0.1 M)', 10], ['NaOH (0.1 M)', 0.05]],
    'So điểm tương đương với một giọt kiềm dư. Có thể dùng burette trên bàn.',
  ),
  plate(
    11,
    36,
    'Nhận biết ammonium',
    'NH₄⁺ + OH⁻ → NH₃ + H₂O',
    [
      ['NH4Cl(aq)', 2],
      ['NaOH', 4],
    ],
    'Theo dõi NH₃ tạo thành trong mô phỏng.',
  ),
  {
    ...plate(
      11,
      44,
      'Sắt và sulfur',
      'Fe + S → FeS',
      [
        ['Fe', 0.1],
        ['S', 0.06],
      ],
      'Kích hoạt mẫu khô và theo dõi FeS màu đen.',
    ),
    activation: 'fe_s_combination',
  },
  {
    ...plate(
      11,
      45,
      'Sulfur cháy trong oxygen',
      'S + O₂ → SO₂',
      [['S', 0.05]],
      'Cấp O₂ vào buồng khí ảo trước khi kích hoạt. SO₂ không màu.',
    ),
    activation: 's_oxygen',
  },
  plate(
    11,
    53,
    'Nhận biết sulfate',
    'Ba²⁺ + SO₄²⁻ → BaSO₄↓',
    [
      ['Na2SO4', 5],
      ['BaCl2', 3],
    ],
    'Kết tủa trắng xuất hiện ở vùng tiếp xúc.',
  ),
  plate(
    11,
    86,
    'Hexane và nước bromine · giai đoạn phân lớp',
    'Br₂(aq) ⇌ Br₂ (trong hexane)',
    [
      ['Hexane', 5],
      ['Br2', 5],
    ],
    'Quan sát hai lớp và sự phân bố bromine khi khuấy ở nhiệt độ phòng, trong tối. Phần này chỉ mô phỏng sự chiết.',
  ),
  plate(
    11,
    88,
    'Hexane và thuốc tím',
    'C₆H₁₄ + KMnO₄ (aq) · ở nhiệt độ phòng',
    [
      ['Hexane', 5],
      ['KMnO4', 3],
    ],
    'Sau khi để yên, lớp hexane không màu ở trên. Lớp nước phía dưới giữ màu tím.',
  ),
  plate(
    11,
    125,
    'Glycerol và Cu(OH)₂',
    '2C₃H₈O₃ + Cu(OH)₂ → (C₃H₇O₃)₂Cu + 2H₂O',
    [...copper, ['C3H5(OH)3 (aq)', 5]],
    'Chờ tạo kết tủa trước khi thêm glycerol. Quan sát màu xanh đậm.',
  ),
  plate(
    11,
    125,
    'Ethanol · đối chứng',
    'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓',
    [...copper, ['C2H5OH', 2]],
    'Kết tủa xanh vẫn còn khi thêm ethanol.',
  ),
  plate(
    11,
    131,
    'Phenol và carbonate',
    'C₆H₅OH + CO₃²⁻ ⇌ C₆H₅O⁻ + HCO₃⁻',
    [
      ['C6H5OH', 2],
      ['Na2CO3', 1],
    ],
    'Quan sát hiện tượng khi thêm carbonate, không giải phóng CO₂.',
  ),
  plate(
    11,
    131,
    'Phenol và nước bromine',
    'C₆H₅OH + 3Br₂ → C₆H₂Br₃OH↓ + 3HBr',
    [
      ['C6H5OH', 5],
      ['Br2', 1],
    ],
    'Nước bromine mất màu, tủa trắng.',
  ),
  plate(
    11,
    140,
    'Tráng bạc với ethanal',
    'CH₃CHO + 2[Ag(NH₃)₂]⁺ + 3OH⁻ → CH₃COO⁻ + 2Ag + 4NH₃ + 2H₂O',
    [...silver, ['CH3CHO', 1]],
    'Làm ấm mẫu và quan sát bạc bám thành cốc.',
    70,
  ),
  plate(
    11,
    141,
    'Ethanal và Cu(OH)₂',
    'CH₃CHO + 2Cu(OH)₂ + NaOH → CH₃COONa + Cu₂O↓ + 3H₂O',
    [...copper, ['CH3CHO', 0.5]],
    'Khi đun trong kiềm, Cu₂O đỏ gạch xuất hiện.',
    85,
  ),
  plate(
    11,
    142,
    'Iodoform từ acetone',
    'CH₃COCH₃ + 3I₂ + 4NaOH → CHI₃↓ + CH₃COONa + 3NaI + 3H₂O',
    [...haloform, ['CH3COCH3', 0.5]],
    yellow,
  ),
  plate(
    11,
    142,
    'Iodoform từ ethanal',
    'CH₃CHO + 3I₂ + 4NaOH → CHI₃↓ + HCOONa + 3NaI + 3H₂O',
    [...haloform, ['CH3CHO', 0.5]],
    yellow,
  ),
  plate(
    11,
    149,
    'Acetic acid và quỳ tím',
    'CH₃COOH + H₂O ⇌ CH₃COO⁻ + H₃O⁺',
    [
      ['CH3COOH (dil)', 4],
      ['Litmus', 0.1],
    ],
    'Dung dịch quỳ chuyển đỏ. Dùng quỳ dạng dung dịch trên bàn.',
  ),
  plate(
    11,
    149,
    'Acetic acid và magnesium',
    '2CH₃COOH + Mg → (CH₃COO)₂Mg + H₂↑',
    [
      ['CH3COOH (dil)', 6],
      ['Mg', 0.025],
    ],
    'Magnesium tan dần, giải phóng khí hydrogen.',
  ),
  plate(
    11,
    149,
    'Acetic acid và carbonate',
    '2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂↑',
    [
      ['CH3COOH (dil)', 5],
      ['Na2CO3', 1],
    ],
    'Quan sát bọt khí khi hai dung dịch tiếp xúc.',
  ),
  plate(
    12,
    22,
    'Glucose và Cu(OH)₂',
    'C₆H₁₂O₆ + 2Cu(OH)₂ + NaOH → C₆H₁₁O₇Na + Cu₂O↓ + 3H₂O',
    [...copper, ['C6H12O6 (aq)', 3]],
    'Chờ tủa xanh, thêm glucose để tạo phức xanh đậm rồi đun trong kiềm để thấy Cu₂O đỏ gạch.',
    85,
  ),
  plate(
    12,
    23,
    'Tráng bạc với glucose',
    'C₆H₁₂O₆ + 2[Ag(NH₃)₂]⁺ + 3OH⁻ → C₆H₁₁O₇⁻ + 2Ag + 4NH₃ + 2H₂O',
    [...silver, ['C6H12O6 (aq)', 3]],
    'Theo dõi thành cốc sau khi làm ấm.',
    70,
  ),
  plate(
    12,
    23,
    'Glucose và nước bromine',
    'C₆H₁₂O₆ + Br₂ + H₂O → C₆H₁₂O₇ + 2HBr',
    [
      ['C6H12O6 (aq)', 5],
      ['Br2', 1],
    ],
    'Nước bromine mất màu.',
  ),
  plate(
    12,
    26,
    'Saccharose và Cu(OH)₂',
    '2C₁₂H₂₂O₁₁ + Cu(OH)₂ → (C₁₂H₂₁O₁₁)₂Cu + 2H₂O',
    [...copper, ['C12H22O11', 4]],
    'Quan sát phức xanh lam ở nhiệt độ thường.',
  ),
  plate(
    12,
    29,
    'Hồ tinh bột và iodine',
    'Hồ tinh bột + I₂ ⇌ phức xanh tím',
    [
      ['Starch', 5],
      ['I2 (aq)', 2],
    ],
    starch,
  ),
  plate(
    12,
    38,
    'Methylamine và chỉ thị',
    'CH₃NH₂ + H₂O ⇌ CH₃NH₃⁺ + OH⁻',
    [['CH3NH2 (0.1 M)', 5], indicator],
    'Chỉ thị chuyển hồng.',
  ),
  plate(
    12,
    38,
    'Methylamine và Fe³⁺',
    'Fe³⁺ + 3CH₃NH₂ + 3H₂O → Fe(OH)₃↓ + 3CH₃NH₃⁺',
    [
      ['FeCl3', 1],
      ['CH3NH2', 4],
    ],
    'Tủa nâu đỏ vẫn còn khi methylamine dư.',
  ),
  plate(
    12,
    38,
    'Methylamine và Cu²⁺',
    'Cu²⁺ + 2CH₃NH₂ + 2H₂O → Cu(OH)₂↓ + 2CH₃NH₃⁺',
    [
      ['CuSO4', 1],
      ['CH3NH2', 0.4],
      ['CH3NH2', 8],
    ],
    'Quan sát tủa xanh rồi thêm dư methylamine để tạo phức xanh đậm.',
  ),
  plate(
    12,
    39,
    'Aniline và nước bromine',
    'C₆H₅NH₂ + 3Br₂ → C₆H₂Br₃NH₂↓ + 3HBr',
    [
      ['C6H5NH2', 2],
      ['Br2', 1],
    ],
    'Quan sát tủa trắng và màu bromine.',
  ),
  plate(
    12,
    67,
    'Kẽm đẩy đồng',
    'Zn + CuSO₄ → ZnSO₄ + Cu',
    [
      ['CuSO4', 5],
      ['Zn', 0.05],
    ],
    'Đồng bám lên kẽm, dung dịch xanh nhạt dần.',
  ),
  {
    ...plate(
      12,
      79,
      'Điện phân CuCl₂ · điện cực trơ',
      'CuCl₂(aq) → Cu(s) + Cl₂(g)',
      [['CuCl2', 30]],
      'Tại cực dương, 2Cl⁻ → Cl₂ + 2e⁻. Đồng bám cực âm, chlorine thoát ở cực dương. Chỉ mô phỏng.',
    ),
    electrolyte: 'CuCl2',
  },
  {
    ...plate(
      12,
      80,
      'Điện phân CuSO₄ · điện cực trơ',
      '2CuSO₄(aq) + 2H₂O(l) → 2Cu(s) + O₂(g) + 2H₂SO₄(aq)',
      [['CuSO4', 30]],
      'Cực âm bám đồng, cực dương có bọt oxygen. Cốc chung thay cho ống chữ U, điện cực trơ lý tưởng.',
    ),
    electrolyte: 'CuSO4',
  },
  plate(12, 92, 'Kẽm và acid loãng', zinc, zincBath, 'Theo dõi bọt H₂ trên bề mặt kim loại.'),
  plate(
    12,
    93,
    'Đinh Fe và CuSO₄',
    iron,
    [
      ['Fe (nail)', 0.5],
      ['CuSO4 (1 M)', 3],
    ],
    coating,
  ),
  ...['Ca', 'Ba'].flatMap((x) =>
    ['Cu', 'Na2'].map((salt, i) =>
      plate(
        12,
        i ? 122 : 120,
        x + 'Cl₂ và ' + (i ? 'Na₂' : 'Cu') + 'SO₄',
        x + '²⁺ + SO₄²⁻ → ' + x + 'SO₄↓',
        [
          [x + 'Cl2 (1 M)', 3],
          [salt + 'SO4 (1 M)', 3],
        ],
        'So độ đục hai mẫu. CaSO₄ tan nhiều hơn BaSO₄.',
      ),
    ),
  ),
  plate(
    12,
    122,
    'Carbonate và acid',
    'CaCO₃ + 2H⁺ → Ca²⁺ + CO₂↑ + H₂O',
    [
      ['Na2CO3', 2],
      ['CaCl2', 1],
      ['HCl (dil)', 4],
    ],
    'Chờ tủa trắng rồi thêm acid để quan sát tủa tan và bọt khí.',
  ),
  plate(
    12,
    132,
    'Chuẩn độ Fe²⁺ bằng KMnO₄',
    'MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O',
    [
      ['FeSO4 (0.1 M)', 5],
      ['H2SO4 (dil)', 5],
      ['KMnO4 (0.02 M)', 5],
      ['KMnO4 (0.02 M)', 0.05],
    ],
    'So màu sau phản ứng với màu khi dư một giọt thuốc tím.',
  ),
  plate(
    12,
    133,
    'Nhận biết Fe³⁺',
    'Fe³⁺ + 3OH⁻ → Fe(OH)₃↓',
    [
      ['FeCl3', 3],
      ['NaOH', 2],
    ],
    'Kết tủa nâu đỏ.',
  ),
  plate(
    12,
    133,
    'Nhận biết Cu²⁺',
    'Cu²⁺ + 2OH⁻ → Cu(OH)₂↓',
    [
      ['CuSO4', 3],
      ['NaOH', 2],
    ],
    'Kết tủa xanh lam.',
  ),
  plate(
    12,
    138,
    'AlCl₃ và NaOH dư',
    'Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻',
    [
      ['AlCl3', 1],
      ['NaOH', 0.5],
      ['NaOH', 5],
    ],
    'Thêm ít kiềm để tạo tủa keo trắng rồi cho dư để thấy tủa tan.',
  ),
  plate(
    12,
    138,
    'Phức bạc với ammonia',
    'AgCl + 2NH₃ ⇌ [Ag(NH₃)₂]⁺ + Cl⁻',
    [
      ['NaCl (aq)', 2],
      ['AgNO3', 2],
      ['NH3 (aq)', 10],
    ],
    'Chờ AgCl trắng xuất hiện rồi cho NH₃ dư.',
  ),
  plate(
    12,
    138,
    'Phức đồng với ammonia',
    'Cu²⁺ + 4NH₃ ⇌ [Cu(NH₃)₄]²⁺',
    [
      ['CuSO4', 1],
      ['NH3 (aq)', 0.4],
      ['NH3 (aq)', 10],
    ],
    'Quan sát tủa xanh nhạt trước khi thêm dư NH₃ để tạo phức xanh đậm.',
  ),
  plate(
    12,
    139,
    'Phức chloro của đồng',
    '[Cu(H₂O)₆]²⁺ + 4Cl⁻ ⇌ [CuCl₄]²⁻ + 6H₂O',
    [
      ['CuSO4', 1],
      ['HCl (conc)', 6],
    ],
    'Quan sát màu dung dịch khi nồng độ chloride tăng.',
  ),
];
