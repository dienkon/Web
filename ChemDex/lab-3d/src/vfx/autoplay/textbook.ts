// Pages refer to the printed folios, not the scan index. Each column follows one sample.
export const palette = {
  clear: '#ecfaff',
  white: '#ffffff',
  cream: '#ffedbe',
  yellow: '#ffdc37',
  gold: '#e8ac1c',
  orange: '#ed792a',
  brown: '#923e17',
  brick: '#b03d1d',
  black: '#23252a',
  grey: '#87949d',
  pink: '#f14898',
  blush: '#ffb6d4',
  red: '#d21d3b',
  violet: '#8422ae',
  lilac: '#ba86ff',
  indigo: '#29226c',
  blue: '#58baff',
  deep: '#103bc1',
  green: '#5aa45c',
  mint: '#b0ddbe',
  copper: '#b95c37',
  silver: '#d6e1eb',
  straw: '#fff0ad',
  paleBlue: '#afdcf3',
  azure: '#71bbe7',
  turquoise: '#39adc2',
  blueBlack: '#20194c',
  amber: '#e6a344',
  crimson: '#fe2356',
  sodium: '#ffce28',
  vermilion: '#ff462e',
  apple: '#91e450',
  salmon: '#ff663d',
};
export type Tint = keyof typeof palette;
export interface Sample {
  molecule?: 'CH4' | 'C2H4' | 'C2H2' | 'ethanol' | 'acid';
  diagram?: 'electron' | 'foil' | 'proton' | 'neutron' | 'column' | 'lattice';
  coating?: boolean;
  after?: boolean;
  liquid?: Tint;
  solid?: Tint;
  top?: Tint;
  gas?: Tint;
  paper?: Tint;
  flame?: Tint;
  bubbles?: number;
  light?: boolean;
  metal?: Tint;
  mirror?: boolean;
  thin?: boolean;
  heat?: boolean;
  porousChar?: boolean;
  nail?: boolean;
  zinc?: boolean;
  cross?: boolean;
  deposit?: 'copper' | 'brown';
  suspension?: 'fine' | 'gel' | 'cloud';
  fill?: number;
  compressed?: boolean;
  floating?: boolean;
}
export interface Stage {
  label: string;
  samples: Sample[];
}
export interface Study {
  grade: 10 | 11 | 12;
  page: number;
  title: string;
  columns: string[];
  stages: Stage[];
  note: string;
  related?: string;
  titration?: 'base' | 'iron';
}
const water: Sample = { liquid: 'clear' },
  pink: Sample = { liquid: 'pink' },
  blue: Sample = { liquid: 'blue' },
  deep: Sample = { liquid: 'deep' },
  bromine: Sample = { liquid: 'orange' },
  purple: Sample = { liquid: 'violet' },
  copperOH: Sample = { ...water, solid: 'blue' },
  brick: Sample = { ...water, solid: 'brick', suspension: 'fine' },
  white: Sample = { ...water, solid: 'white' },
  steel: Sample = { ...water, metal: 'grey' };
const gas = (bubbles = 8, sample: Sample = water): Sample => ({ ...sample, bubbles });
const flame = (flame: Tint): Sample => ({ flame });
const step = (label: string, ...samples: Sample[]): Stage => ({ label, samples });
function study(
  grade: Study['grade'],
  page: number,
  title: string,
  columns: string[],
  stages: Stage[],
  note: string,
  related?: string,
): Study {
  return { grade, page, title, columns, stages, note, related };
}
const displacement = [
  step('Đinh sắt sạch trong CuSO₄', { ...blue, nail: true, metal: 'grey' }),
  step('Sau vài phút', { liquid: 'turquoise', nail: true, metal: 'grey', deposit: 'copper' }),
  step('Khi Cu²⁺ gần hết, nếu Fe dư', { liquid: 'mint', nail: true, metal: 'grey', deposit: 'copper' }),
];
const ironNote =
  'Fe + Cu²⁺ → Fe²⁺ + Cu. Đồng đỏ nâu bám trên đinh. Màu xanh lam nhạt dần, có thể còn rõ nếu Cu²⁺ dư.';
const conductivity = [
  step('Nối mạch thử', { solid: 'white' }, water, water),
  step('So sánh đèn', { solid: 'white', light: false }, { ...water, light: false }, { ...water, light: true }),
];
const ions =
  'Trong tinh thể, các ion bị giữ ở nút mạng. Trong nước muối, ion chuyển động và mang điện. Đèn tắt chỉ cho thấy dòng quá nhỏ để thấy bằng mắt.';
const starchTest = [
  step('Mẫu đã thuỷ phân trong acid', water),
  step('Trung hoà acid dư bằng NaHCO₃', gas()),
  step('Thử với Cu(OH)₂ trong kiềm', deep),
  step('Đun nóng', brick),
];
const sugarNote =
  'Sản phẩm thuỷ phân có đường khử. Trong kiềm nóng, Cu(II) bị khử thành Cu₂O đỏ gạch. Bọt khi trung hoà là CO₂.';
const tollens = [
  step('AgNO₃ và ít NH₃', { ...water, solid: 'brown' }),
  step('NH₃ vừa đủ hoà tan Ag₂O', water),
  step('Thêm mẫu và làm ấm cách thuỷ', { ...water, mirror: true }),
];
const silverNote =
  'Ag(I) bị khử thành bạc kim loại. Có thể thấy lớp gương trên thành sạch hoặc bạc xám. Chỉ quan sát mô phỏng.';
const layers: Sample = { ...water, top: 'clear' };
const gasTests = [
  step('Trước khi dẫn khí', purple, bromine, {}),
  step('Thử riêng từng mẫu khí', { ...water, solid: 'brown' }, water, flame('gold')),
];
const gasNote =
  'Liên kết bội phản ứng với Br₂. KMnO₄ loãng trung tính mất màu tím và tạo MnO₂ nâu. Hai phép thử dùng hai mẫu riêng.';
const sulfate = [
  step('Muối tan 1 M', water, water),
  step('Những giọt sulfate đầu', water, white),
  step('Khi cả hai vượt ngưỡng kết tủa', white, white),
];
const sulfateNote =
  'BaSO₄ ít tan hơn CaSO₄. Cả hai đều trắng. Ở nồng độ cao có thể thấy cả hai gần như ngay lập tức, không suy ra số giọt cố định.';
export const studies: Study[] = [
  ...(['electron', 'foil', 'proton', 'neutron'] as const).map((diagram, i) =>
    study(
      10,
      13,
      ['Thomson và tia cathode', 'Rutherford và lá vàng', 'Phát hiện proton', 'Chadwick và neutron'][i],
      [['Bản dương ở trên'], ['Chùm hạt α và lá vàng'], ['α + ¹⁴N'], ['α + ⁹Be']][i],
      [
        step(['Chưa có điện trường', 'Hạt tới', 'Trước tương tác', 'Trước tương tác'][i], { diagram }),
        step(['Bật điện trường', 'Quan sát tán xạ', 'Sản phẩm', 'Sản phẩm'][i], { diagram, after: true }),
      ],
      [
        'Chùm electron lệch về bản dương của điện trường, cho thấy hạt mang điện âm.',
        'Hầu hết hạt α đi gần như thẳng. Một số lệch hướng, rất ít bật ngược. Sơ đồ phóng đại các đường lệch để dễ thấy.',
        '⁴He + ¹⁴N → ¹⁷O + ¹H. Hạt màu đỏ biểu diễn proton. Các đường chỉ hướng minh hoạ.',
        '⁴He + ⁹Be → ¹²C + n. Hạt màu xám biểu diễn neutron không mang điện. Các đường chỉ hướng minh hoạ.',
      ][i],
    ),
  ),
  study(
    10,
    38,
    'Na và Mg trong nước nguội',
    ['Na', 'Mg'],
    [
      step('Nước có phenolphthalein', water, water),
      step('Tiếp xúc kim loại', gas(14, { ...pink, metal: 'silver', floating: true }), steel),
      step('Khi Na đã phản ứng hết', pink, steel),
    ],
    'Na nổi, chuyển động, giải phóng H₂ và tạo NaOH làm hồng chỉ thị. Mg có màng bảo vệ nên biến đổi rất chậm.',
    'na_h2o',
  ),
  study(
    10,
    38,
    'Nước chlorine và KI',
    ['KI'],
    [step('Ban đầu', water), step('Thêm ít nước chlorine', { liquid: 'brown' })],
    'Cl₂ + 2I⁻ → 2Cl⁻ + I₂. Iodine trong dung dịch có I⁻ dư tạo I₃⁻ màu nâu.',
    'ki_cl2',
  ),
  study(
    10,
    41,
    'Oxide và nước • thử quỳ',
    ['Na₂O', 'MgO', 'P₂O₅'],
    [
      step('Mẫu oxide', { solid: 'white' }, { solid: 'white' }, { solid: 'white' }),
      step(
        'Sau phản ứng, thử quỳ',
        { ...water, paper: 'deep' },
        { ...white, paper: 'blue' },
        { ...water, paper: 'red' },
      ),
    ],
    'NaOH tạo môi trường kiềm. MgO hydrat hoá chậm, Mg(OH)₂ ít tan. Oxide phosphorus tạo acid phosphoric.',
  ),
  study(
    10,
    41,
    'Na₂CO₃ và HNO₃',
    ['HNO₃ loãng'],
    [step('Ban đầu', water), step('Nhỏ carbonate vào acid dư', gas())],
    'CO₃²⁻ + 2H⁺ → CO₂↑ + H₂O. Khí không màu.',
  ),
  study(
    10,
    53,
    'Cấu trúc tinh thể NaCl',
    ['Na⁺ tím và Cl⁻ lục'],
    [
      step('Một phần mạng tinh thể', { diagram: 'lattice' }),
      step('Lân cận gần nhất của Na⁺', { diagram: 'lattice', after: true }),
    ],
    'Mỗi Na⁺ có sáu Cl⁻ gần nhất ở sáu đỉnh của một hình bát diện. Mỗi Cl⁻ cũng có sáu Na⁺ gần nhất.',
  ),
  study(10, 54, 'Tính dẫn điện', ['NaCl rắn', 'Nước đường', 'Nước muối'], conductivity, ions),
  study(
    10,
    58,
    'Mô hình phân tử và bậc liên kết',
    ['C xám · H trắng · O đỏ'],
    [
      step('CH₄', { molecule: 'CH4' }),
      step('C₂H₄', { molecule: 'C2H4' }),
      step('C₂H₂', { molecule: 'C2H2' }),
      step('C₂H₅OH', { molecule: 'ethanol' }),
      step('CH₃COOH', { molecule: 'acid' }),
    ],
    'Methane có 4 liên kết đơn. Ethene có 4 đơn và 1 đôi. Ethyne có 2 đơn và 1 ba. Ethanol có 8 đơn. Ethanoic acid có 6 đơn và 1 đôi. Hình học và độ dài được minh hoạ gần đúng.',
  ),
  study(10, 73, 'Sắt đẩy đồng', ['Fe + CuSO₄'], displacement, ironNote, 'fe_cuso4'),
  study(
    10,
    73,
    'Sắt trong acid loãng',
    ['Fe + H₂SO₄'],
    [step('Ban đầu', steel), step('Sắt tan dần', gas(7, { liquid: 'mint', metal: 'grey' }))],
    'Fe + 2H⁺ → Fe²⁺ + H₂↑. Dung dịch Fe(II) có màu lục nhạt khi đủ đậm đặc.',
    'fe_h2so4_dil',
  ),
  study(
    10,
    81,
    'Nhiệt phân thuốc tím',
    ['KMnO₄'],
    [step('Tinh thể', { solid: 'indigo' }), step('Sau khi nhiệt phân', { solid: 'black' })],
    '2KMnO₄ → K₂MnO₄ + MnO₂ + O₂↑. Hỗn hợp rắn sẫm màu, khí oxygen không màu.',
  ),
  study(
    10,
    82,
    'Nhiệt trung hoà',
    ['HCl + NaOH'],
    [step('50 mL HCl 0,5 M', water), step('Trộn với 50 mL NaOH 0,5 M', { ...water, heat: true })],
    'H⁺ + OH⁻ → H₂O. Nhiệt độ tăng, dung dịch vẫn trong. Ước tính tăng khoảng 3,4 °C nếu hai mẫu cùng nhiệt độ, bỏ qua thất thoát nhiệt và nhiệt dung cốc.',
    'hcl_naoh',
  ),
  study(
    10,
    95,
    'Tốc độ và nồng độ Na₂S₂O₃',
    ['0,05 M', '0,10 M', '0,30 M'],
    [
      step(
        'Cùng thể tích và nhiệt độ',
        { ...water, cross: true },
        { ...water, cross: true },
        { ...water, cross: true },
      ),
      step(
        'Thêm H₂SO₄ 0,5 M, cùng mốc quan sát',
        { ...water, cross: true },
        { liquid: 'cream', cross: true },
        { liquid: 'straw', solid: 'cream', suspension: 'cloud', cross: true },
      ),
      step(
        'Để lâu hơn',
        { liquid: 'cream', cross: true },
        { liquid: 'straw', solid: 'cream', suspension: 'cloud', cross: true },
        { liquid: 'straw', solid: 'cream', suspension: 'cloud', cross: true },
      ),
    ],
    'S₂O₃²⁻ + 2H⁺ → S↓ + SO₂ + H₂O. Lưu huỳnh phân tán làm mờ dấu quan sát nhanh hơn ở nồng độ cao. SO₂ độc.',
    'thiosulfate_acid_clock',
  ),
  study(
    10,
    97,
    'Tốc độ và nhiệt độ • Mg',
    ['Nước nguội', 'Nước nóng'],
    [
      step('Mg sạch, nước và phenolphthalein', steel, steel),
      step('Sau cùng một khoảng thời gian', steel, gas(6, { ...pink, metal: 'grey', solid: 'white' })),
    ],
    'Mg + 2H₂O → Mg(OH)₂ + H₂↑. Khi nóng, màu hồng quanh Mg xuất hiện nhanh hơn.',
  ),
  study(
    10,
    98,
    'Diện tích bề mặt đá vôi',
    ['Viên', 'Đập nhỏ'],
    [step('Cùng khối lượng CaCO₃', white, white), step('Cùng lượng HCl 0,5 M', gas(4, white), gas(16, white))],
    'CaCO₃ + 2H⁺ → Ca²⁺ + CO₂↑ + H₂O. Đá đập nhỏ sủi mạnh hơn lúc đầu. Cùng lượng chất giới hạn thì lượng khí cuối cùng như nhau.',
    'caco3_hcl',
  ),
  study(
    10,
    99,
    'Xúc tác phân huỷ H₂O₂',
    ['Đối chứng', 'Có MnO₂'],
    [step('H₂O₂ 10%', water, water), step('So sánh tốc độ', water, gas(16, { ...water, solid: 'black' }))],
    '2H₂O₂ → 2H₂O + O₂↑. MnO₂ màu đen xúc tác phản ứng. Mẫu đối chứng vẫn tự phân huỷ chậm.',
    'h2o2_mno2',
  ),
  study(
    10,
    102,
    'Tốc độ phản ứng Zn và H₂SO₄',
    ['Hạt, 2 M', 'Bột, 2 M', 'Hạt, 1 M', 'Hạt, 2 M nóng'],
    [
      step('So sánh với cột đầu', steel, steel, steel, steel),
      step('Tốc độ thoát H₂ ban đầu', gas(6, steel), gas(13, steel), gas(3, steel), gas(12, steel)),
    ],
    'So với mẫu đầu, dùng bột có khuấy hoặc tăng nhiệt độ thường làm tăng tốc độ. Giảm nồng độ acid thường làm giảm tốc độ. Số bọt không biểu thị tỉ số tốc độ.',
    'zn_h2so4_dilute',
  ),
  study(
    10,
    107,
    'Sự thăng hoa của iodine',
    ['I₂'],
    [step('Tinh thể', { solid: 'indigo' }), step('Hơi iodine', { solid: 'indigo', gas: 'violet' })],
    'Iodine rắn tím đen có thể thăng hoa thành hơi tím. Đây là sự chuyển pha.',
    'i2_sublimation',
  ),
  study(
    10,
    108,
    'Na và Fe cháy trong chlorine',
    ['Na', 'Fe'],
    [
      step('Khí chlorine', { gas: 'straw', metal: 'grey' }, { gas: 'straw', metal: 'grey' }),
      step('Phản ứng', { flame: 'gold', solid: 'white' }, { flame: 'orange', gas: 'brown' }),
    ],
    '2Na + Cl₂ → 2NaCl. 2Fe + 3Cl₂ → 2FeCl₃. Màu nâu đỏ là khói hạt FeCl₃. Khí chlorine độc, chỉ mô phỏng.',
    'fe_cl2_burn',
  ),
  study(
    10,
    109,
    'Chlorine tẩy màu',
    ['Giấy màu ẩm'],
    [step('Trước tiếp xúc', { paper: 'pink' }), step('Trong khí chlorine', { gas: 'straw', paper: 'white' })],
    'Cl₂ + H₂O ⇌ HCl + HClO. HClO oxi hoá chất màu. Cl₂ độc, chỉ quan sát mô phỏng.',
  ),
  study(
    10,
    110,
    'So sánh tính oxi hoá halogen',
    ['NaBr + Cl₂', 'NaI + Cl₂', 'NaI + Br₂'],
    [
      step('Dung dịch muối', water, water, water),
      step('Thêm ít nước halogen', bromine, { liquid: 'brown' }, { liquid: 'brown' }),
    ],
    'Cl₂ đẩy được Br₂ và I₂. Br₂ đẩy được I₂. Màu phụ thuộc nồng độ và lượng halide dư.',
    'br2_ki',
  ),
  study(
    10,
    113,
    'Zn và Cu trong HCl loãng',
    ['Zn', 'Cu'],
    [
      step('Hai kim loại', steel, { ...water, metal: 'copper' }),
      step('Tiếp xúc HCl', gas(9, steel), { ...water, metal: 'copper' }),
    ],
    'Zn + 2H⁺ → Zn²⁺ + H₂↑. Cu không đẩy được H₂ khỏi HCl loãng.',
    'zn_hcl',
  ),
  study(
    10,
    114,
    'NaHCO₃ và HCl',
    ['NaHCO₃'],
    [
      step('Bột trắng', { solid: 'white' }),
      step('Thêm HCl', gas(12, white)),
      step('Acid đủ, phản ứng xong', water),
    ],
    'HCO₃⁻ + H⁺ → CO₂↑ + H₂O. Bột tan dần và sủi bọt.',
    'nahco3_hcl',
  ),
  study(
    10,
    115,
    'Nhận biết halide bằng AgNO₃',
    ['NaF', 'NaCl', 'NaBr', 'NaI'],
    [
      step('Bốn mẫu riêng', water, water, water, water),
      step('Thêm AgNO₃', water, white, { ...water, solid: 'cream' }, { ...water, solid: 'yellow' }),
    ],
    'AgF tan. AgCl trắng, AgBr vàng kem, AgI vàng. Màu thuộc về kết tủa, dung dịch phía trên vẫn không màu.',
    'agno3_nacl',
  ),

  study(
    11,
    6,
    'Cân bằng H₂ + I₂ ⇌ 2HI',
    ['H₂ và I₂', 'HI'],
    [
      step('Hai bình kín cùng 445 °C', { gas: 'violet' }, { gas: 'clear' }),
      step('Cân bằng với cùng tổng số nguyên tử', { gas: 'lilac' }, { gas: 'lilac' }),
    ],
    'Từ 1 mol H₂ và 1 mol I₂ hoặc từ 2 mol HI trong hai bình 10 L, hệ đạt cùng thành phần cân bằng. I₂ hơi có màu tím.',
  ),
  study(
    11,
    10,
    'Nhiệt độ và cân bằng NO₂',
    ['Đối chứng', 'Lạnh', 'Nóng'],
    [
      step('Ba ống kín giống nhau', { gas: 'orange' }, { gas: 'orange' }, { gas: 'orange' }),
      step('Thay đổi nhiệt độ', { gas: 'orange' }, { gas: 'straw' }, { gas: 'brown' }),
    ],
    '2NO₂ ⇌ N₂O₄. Chiều tạo N₂O₄ không màu toả nhiệt. Khi nóng, tỉ lệ NO₂ nâu đỏ tăng. Khí độc, chỉ mô phỏng.',
  ),
  study(
    11,
    11,
    'Nhiệt độ và thuỷ phân acetate',
    ['Đối chứng', 'Lạnh', 'Nóng'],
    [
      step('CH₃COONa 0,5 M có phenolphthalein', { liquid: 'blush' }, { liquid: 'blush' }, { liquid: 'blush' }),
      step('So sánh như hình 1.3', { liquid: 'blush' }, water, pink),
    ],
    'CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻. Mẫu nóng hồng đậm hơn mẫu lạnh theo hình SGK. Độ đậm còn phụ thuộc chỉ thị và nhiệt độ.',
  ),
  study(
    11,
    12,
    'Nồng độ và thuỷ phân acetate',
    ['Đối chứng', 'Thêm muối', 'Thêm acid'],
    [
      step('Cùng mẫu có phenolphthalein', { liquid: 'blush' }, { liquid: 'blush' }, { liquid: 'blush' }),
      step('Thêm CH₃COONa hoặc CH₃COOH', { liquid: 'blush' }, pink, water),
    ],
    'Thêm acetate làm tăng nồng độ OH⁻. Thêm acetic acid làm giảm nồng độ OH⁻, màu hồng nhạt hoặc mất.',
  ),
  study(
    11,
    13,
    'Nén hỗn hợp NO₂ và N₂O₄',
    ['Hệ kín'],
    [
      step('Ban đầu', { gas: 'orange' }),
      step('Ngay sau nén', { gas: 'brown', compressed: true }),
      step('Tái lập cân bằng ở cùng nhiệt độ', { gas: 'copper', compressed: true }),
    ],
    'Nồng độ NO₂ tăng đột ngột khi thể tích giảm. Sau đó cân bằng chuyển về phía N₂O₄, màu nhạt bớt so với ngay sau nén.',
  ),
  study(11, 16, 'Dẫn điện và điện li', ['NaCl rắn', 'Nước cất', 'NaCl (aq)'], conductivity, ions),
  study(
    11,
    21,
    'pH dịch chiết đất',
    ['Mẫu đất'],
    [step('Phân tán trong nước', { liquid: 'brown', solid: 'brown' }), step('Lọc và đo pH 4,52', water)],
    'Mẫu ví dụ có tính acid. Giá trị 4,52 chỉ áp dụng cho mẫu trong bài tập.',
  ),
  study(
    11,
    23,
    'Chỉ thị bắp cải tím',
    ['Acid', 'Trung tính', 'Kiềm nhẹ'],
    [step('Mẫu không màu', water, water, water), step('Thêm dịch chiết', pink, purple, { liquid: 'blue' })],
    'Giấm thường chuyển hồng, nước muối gần trung tính cho màu tím. Nước C sủi, nước rửa bát và soda cần xét pH thực tế. Hoa đậu biếc có thang màu khác.',
  ),
  {
    ...study(
      11,
      25,
      'Chuẩn độ NaOH bằng mẫu HCl chuẩn',
      ['Bình tam giác'],
      [step('10 mL HCl 0,1 M và phenolphthalein', water), step('NaOH vừa dư', { liquid: 'blush' })],
      'Burette chứa NaOH. Dừng ở màu hồng nhạt bền khoảng 10 giây. SGK yêu cầu ít nhất ba lần đo. Nồng độ mẫu mô phỏng là 0,100 M.',
      'hcl_naoh',
    ),
    titration: 'base',
  },
  study(
    11,
    36,
    'Nhận biết ammonium trong phân bón',
    ['KNO₃', 'NH₄Cl'],
    [
      step('Giấy pH ẩm ở miệng ống', { ...water, paper: 'green' }, { ...water, paper: 'green' }),
      step('NaOH, làm ấm', { ...water, paper: 'green' }, { ...water, paper: 'blue' }),
    ],
    'NH₄⁺ + OH⁻ → NH₃↑ + H₂O. Chỉ mẫu chứa ammonium giải phóng NH₃ làm giấy ẩm chuyển về màu kiềm.',
    'nh4cl_naoh',
  ),
  study(
    11,
    44,
    'Sắt và sulfur',
    ['Fe + S'],
    [
      step('Hỗn hợp bột', { solid: 'yellow', metal: 'grey' }),
      step('Khởi phát phản ứng toả nhiệt', { solid: 'orange', heat: true }),
      step('Để nguội', { solid: 'black' }),
    ],
    'Fe + S → FeS. Hỗn hợp nóng sáng, sản phẩm iron(II) sulfide đen.',
  ),
  study(
    11,
    45,
    'Sulfur cháy trong oxygen',
    ['S'],
    [step('Ban đầu', { solid: 'yellow' }), step('Đang cháy', flame('deep'))],
    'S + O₂ → SO₂. Ngọn lửa xanh lam, sáng hơn trong oxygen. SO₂ không màu và độc.',
  ),
  study(
    11,
    51,
    'Đồng và H₂SO₄ đặc nóng',
    ['Cu'],
    [
      step('Đồng kim loại', { ...water, metal: 'copper' }),
      step('Khi nóng', gas(6, { ...water, metal: 'copper' })),
      step('Cu(II) trong môi trường nhiều nước', blue),
    ],
    'Cu + 2H₂SO₄ → CuSO₄ + SO₂↑ + 2H₂O. Khí SO₂ độc, không màu. Màu xanh do Cu(II) hydrat hoá, phụ thuộc lượng nước.',
    'cu_conc_h2so4',
  ),
  study(
    11,
    51,
    'Tính háo nước của H₂SO₄ đặc',
    ['Saccharose'],
    [
      step('Đường trắng', { solid: 'white' }),
      step('Ngả hổ phách', { solid: 'amber' }),
      step('Sẫm dần', { solid: 'brown' }),
      step('Khối carbon xốp', { solid: 'black', heat: true, porousChar: true }),
    ],
    'Đường bị tách nước, hỗn hợp nóng lên và trương phồng do hơi và khí. Có thể phát sinh SO₂ độc.',
    'carbon_snake_sucrose',
  ),
  study(
    11,
    53,
    'Nhận biết sulfate',
    ['Na₂SO₄'],
    [
      step('Ban đầu', water),
      step('Thêm BaCl₂', { ...white, suspension: 'cloud' }),
      step('Để lắng', { ...white, suspension: 'fine' }),
    ],
    'Ba²⁺ + SO₄²⁻ → BaSO₄↓ trắng. Với mẫu lạ cần loại trừ ion gây nhiễu.',
    'bacl2_na2so4',
  ),
  study(
    11,
    64,
    'Chưng cất ethanol và nước',
    ['Bình đun', 'Bình hứng'],
    [
      step('Ban đầu', water, { ...water, fill: 0 }),
      step('Hơi được ngưng tụ', gas(6, { ...water, fill: 0.74 }), { ...water, fill: 0.32 }),
    ],
    'Với rượu loãng, phần cất đầu giàu ethanol hơn hỗn hợp ban đầu. Nhiệt độ sôi phụ thuộc thành phần và áp suất. Bọt ở bình đun là hơi.',
  ),
  study(
    11,
    66,
    'Chiết β-carotene từ cà rốt',
    ['Pha nước và hexane'],
    [
      step('Hexane ở trên', { liquid: 'orange', top: 'clear' }),
      step('Sau lắc và để phân lớp', { liquid: 'straw', top: 'orange' }),
    ],
    'β-carotene ưu tiên tan trong hexane. Pha hữu cơ nhẹ hơn nổi lên và có màu cam.',
  ),
  study(
    11,
    68,
    'Tinh chế đường bằng kết tinh',
    ['Saccharose'],
    [
      step('Hoà tan đường đỏ', { liquid: 'brown' }),
      step('Khử màu bằng than hoạt tính rồi lọc', water),
      step('Cô bớt nước và làm nguội', white),
    ],
    'Than hoạt tính hấp phụ chất màu. Khi dung dịch quá bão hoà, tinh thể đường tách ra, một phần tạp chất tan còn trong nước cái.',
  ),
  study(
    11,
    68,
    'Sắc kí cột',
    ['Pha tĩnh và các dải chất'],
    [step('Nạp mẫu', { diagram: 'column' }), step('Dung môi đi xuống', { diagram: 'column', after: true })],
    'Chất bị lưu giữ yếu hơn đi nhanh hơn. Hai dải màu minh hoạ hai cấu tử di chuyển với tốc độ khác nhau.',
  ),
  study(
    11,
    86,
    'Hexane và nước bromine',
    ['Hai pha'],
    [
      step('Trước khi lắc', { ...bromine, top: 'clear' }),
      step('Sau lắc, tránh sáng', { ...water, top: 'orange' }),
      step('Khi phản ứng thế xảy ra dưới ánh sáng hoặc gia nhiệt', layers),
    ],
    'Br₂ chuyển vào lớp hexane phía trên trước khi phản ứng. Phân bố lại màu giữa hai lớp chưa chứng minh Br₂ đã phản ứng.',
  ),
  study(
    11,
    88,
    'Hexane và thuốc tím',
    ['Hexane + KMnO₄'],
    [
      step('Ban đầu', { ...purple, top: 'clear' }),
      step('Lắc rồi để yên ở nhiệt độ thường', { ...purple, top: 'clear' }),
    ],
    'Hexane không làm mất màu KMnO₄ loãng ở điều kiện này. Lớp nước màu tím ở dưới.',
  ),
  study(
    11,
    88,
    'Đốt hexane',
    ['C₆H₁₄'],
    [step('Nhiên liệu', water), step('Cháy trong không khí', flame('gold'))],
    '2C₆H₁₄ + 19O₂ → 12CO₂ + 14H₂O khi cháy hoàn toàn. Thiếu oxygen có thể sinh muội và CO.',
  ),
  study(
    11,
    99,
    'Điều chế và thử ethylene',
    ['KMnO₄', 'Br₂', 'Đốt khí'],
    [
      step('Khí từ phản ứng tách nước ethanol, đã rửa', purple, bromine, {}),
      step('Các phép thử riêng', { ...water, solid: 'brown' }, water, flame('gold')),
    ],
    gasNote,
    'ethene_bromine',
  ),
  study(
    11,
    99,
    'Điều chế và thử acetylene',
    ['KMnO₄', 'Br₂', 'Đốt khí'],
    gasTests,
    'CaC₂ + 2H₂O → C₂H₂↑ + Ca(OH)₂. ' + gasNote + ' Cháy trong không khí có thể tạo nhiều muội.',
    'cac2_h2o',
  ),
  study(
    11,
    105,
    'Nitro hoá benzene',
    ['Sau rửa'],
    [step('Ban đầu', water), step('Để phân lớp sau khi rửa bằng nước', { liquid: 'straw', top: 'clear' })],
    'Nitrobenzene thường có màu vàng nhạt, ít tan và nặng hơn nước nên nằm dưới lớp nước rửa. Chỉ quan sát mô phỏng.',
  ),
  study(
    11,
    106,
    'Cộng chlorine vào benzene',
    ['Bình kín'],
    [step('Trước phản ứng', { gas: 'straw' }), step('Phản ứng quang hoá', { gas: 'white', coating: true })],
    'Sách mô tả khói trắng và bột trắng bám thành bình. Sản phẩm cộng có công thức C₆H₆Cl₆. Chỉ quan sát mô phỏng.',
  ),
  study(
    11,
    107,
    'Oxi hoá arene bằng KMnO₄',
    ['Benzene', 'Toluene'],
    [
      step('KMnO₄ trong H₂SO₄', { ...purple, top: 'clear' }, { ...purple, top: 'clear' }),
      step('Đun cách thuỷ', { ...purple, top: 'clear' }, layers),
    ],
    'Mạch nhánh của toluene bị oxi hoá thành nhóm carboxyl. Trong acid, MnO₄⁻ chuyển thành Mn²⁺ gần như không màu. Benzene giữ màu thuốc tím.',
  ),
  study(
    11,
    114,
    'Thuỷ phân bromoethane',
    ['Mẫu thử'],
    [
      step('Nước rửa cuối với AgNO₃', water),
      step('Thuỷ phân bằng NaOH, lấy pha nước và trung hoà kiềm dư bằng HNO₃', water),
      step('Thêm AgNO₃', { ...water, solid: 'cream' }),
    ],
    'C₂H₅Br + OH⁻ → C₂H₅OH + Br⁻. AgBr vàng kem xác nhận Br⁻. OH⁻ dư có thể gây nhiễu do tạo Ag₂O.',
  ),
  study(
    11,
    124,
    'Ethanol cháy',
    ['C₂H₅OH'],
    [step('Cồn', water), step('Cháy', flame('blue'))],
    'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O. Ngọn lửa xanh nhạt có thể khó thấy khi đủ không khí.',
    'ethanol_combustion',
  ),
  study(
    11,
    125,
    'Alcohol và Cu(OH)₂',
    ['Ethanol', 'Glycerol'],
    [step('Kết tủa mới tạo', copperOH, copperOH), step('Thêm alcohol và lắc', copperOH, deep)],
    'Glycerol có các nhóm OH liền kề, tạo phức xanh lam đậm. Ethanol không hoà tan kết tủa ở điều kiện này.',
    'glycerol_cuoh2',
  ),
  study(
    11,
    131,
    'Phenol với NaOH và Na₂CO₃',
    ['NaOH', 'Na₂CO₃'],
    [
      step('Mẫu phenol đục như SGK', { liquid: 'white' }, { liquid: 'white' }),
      step('Thêm dung dịch base 2 M và lắc', water, water),
    ],
    'Phenolate tan trong nước. C₆H₅OH + CO₃²⁻ ⇌ C₆H₅O⁻ + HCO₃⁻. Không dự đoán sủi CO₂ như khi cho acid mạnh.',
    'phenol_naoh',
  ),
  study(
    11,
    131,
    'Phenol và nước bromine',
    ['Phenol'],
    [step('Màu thuốc thử', bromine), step('Phản ứng với phenol dư', white)],
    'Br₂ mất màu, 2,4,6-tribromophenol trắng kết tủa.',
    'phenol_bromine',
  ),
  study(
    11,
    132,
    'Nitro hoá phenol',
    ['Quan sát sản phẩm'],
    [step('Trước kết tinh', water), step('Tinh thể', { ...water, solid: 'yellow' })],
    'Sách mô tả tinh thể vàng của acid picric. Chất nguy hiểm, chỉ minh hoạ hiện tượng.',
  ),
  study(11, 140, 'Ethanal và thuốc thử Tollens', ['CH₃CHO'], tollens, silverNote, 'ch3cho_tollens_mirror'),
  study(
    11,
    141,
    'Ethanal và Cu(OH)₂',
    ['CH₃CHO'],
    [step('Cu(OH)₂ mới tạo', copperOH), step('Thêm ethanal, đun nhẹ trong kiềm', brick)],
    'CH₃CHO bị oxi hoá thành acetate. Cu₂O đỏ gạch xuất hiện khi đun.',
  ),
  study(
    11,
    142,
    'Phản ứng iodoform của acetone',
    ['Acetone'],
    [
      step('Dung dịch iodine', { liquid: 'brown' }),
      step('Trong kiềm, phản ứng hoàn thành', { ...water, solid: 'yellow' }),
    ],
    'Nhóm CH₃CO– cho phản ứng iodoform, tạo kết tủa CHI₃ màu vàng.',
  ),
  study(
    11,
    149,
    'Tính acid của CH₃COOH',
    ['Quỳ', 'Mg', 'Na₂CO₃'],
    [
      step('Ban đầu', { paper: 'violet' }, steel, water),
      step('CH₃COOH 10% đủ dư', { paper: 'red' }, gas(7, steel), gas(10)),
    ],
    'Quỳ hoá đỏ. Mg giải phóng H₂. Carbonate giải phóng CO₂ khi đủ acid. Hai khí đều không màu.',
    'ch3cooh_mg',
  ),
  study(
    11,
    150,
    'Điều chế ethyl acetate',
    ['Hỗn hợp'],
    [step('Ethanol và acetic acid', water), step('Sau ester hoá và tách bằng nước muối bão hoà', layers)],
    'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O. Lớp giàu ester nhẹ hơn ở trên. Phản ứng thuận nghịch có xúc tác acid.',
    'ethyl_acetate_synthesis',
  ),

  study(
    12,
    8,
    'Thuỷ phân ethyl acetate',
    ['H₂SO₄ 20%', 'NaOH 30%'],
    [step('Hai lớp ban đầu', layers, layers), step('Sau cách thuỷ 60–70 °C', { ...layers, thin: true }, water)],
    'Trong acid, phản ứng thuận nghịch nên lớp ester phía trên nhỏ đi. NaOH dư chuyển ester thành acetate và ethanol, tạo một pha.',
    'ethyl_acetate_saponification',
  ),
  study(
    12,
    16,
    'Xà phòng hoá chất béo',
    ['Chất béo'],
    [
      step('Dầu và kiềm', { ...water, top: 'straw' }),
      step('Sau đun và khuấy', { liquid: 'cream' }),
      step('Thêm NaCl bão hoà, để nguội', { ...water, top: 'white' }),
    ],
    'Triglyceride bị thuỷ phân trong kiềm. NaCl làm giảm độ tan của xà phòng, khối xà phòng nổi lên. Glycerol ở pha nước.',
  ),
  study(
    12,
    22,
    'Glucose và Cu(OH)₂',
    ['Glucose'],
    [
      step('CuSO₄ và NaOH dư', copperOH),
      step('Thêm glucose ở nhiệt độ thường', deep),
      step('Đun nóng trong kiềm', brick),
    ],
    'Các nhóm OH liền kề tạo phức xanh lam. Khi đun nóng, glucose khử Cu(II) thành Cu₂O đỏ gạch.',
    'glucose_cuoh2_hot',
  ),
  study(12, 23, 'Glucose và thuốc thử Tollens', ['Glucose'], tollens, silverNote, 'glucose_tollens_mirror'),
  study(
    12,
    23,
    'Glucose và nước bromine',
    ['Nước bromine'],
    [step('Ban đầu', bromine), step('Thêm glucose, lắc đều', water)],
    'Glucose dạng mạch hở bị oxi hoá thành gluconic acid. Br₂ bị khử nên mất màu.',
    'glucose_br2',
  ),
  study(
    12,
    26,
    'Saccharose và Cu(OH)₂',
    ['Saccharose'],
    [step('Cu(OH)₂ mới tạo', copperOH), step('Thêm saccharose và lắc', deep)],
    'Phức tan màu xanh lam. Saccharose chưa thuỷ phân là đường không khử.',
    'saccharose_cuoh2_complex',
  ),
  study(12, 29, 'Thuỷ phân tinh bột', ['Hồ tinh bột'], starchTest, sugarNote, 'starch_hydrolysis'),
  study(
    12,
    29,
    'Hồ tinh bột và iodine',
    ['Tinh bột'],
    [step('Hồ 1%', { liquid: 'white' }), step('Thêm iodine trong KI', { liquid: 'blueBlack' })],
    'Polyiodide trong cấu trúc xoắn amylose tạo màu xanh tím đậm. Đây là màu của hệ phân tán.',
    'i2_starch',
  ),
  study(12, 30, 'Thuỷ phân cellulose', ['Cellulose'], starchTest, sugarNote),
  study(
    12,
    30,
    'Cellulose và nitric acid',
    ['Mẫu minh hoạ'],
    [step('Bông', { solid: 'white' }), step('Quan sát tính cháy của sản phẩm', flame('gold'))],
    'Cellulose nitrate có thể cháy rất nhanh. Chỉ minh hoạ hiện tượng trên màn hình do nguy cơ cháy nổ.',
  ),
  study(
    12,
    31,
    'Cellulose trong nước Schweizer',
    ['Bông'],
    [
      step('Cu(OH)₂', copperOH),
      step('Phức ammine của Cu(II)', deep),
      step('Thêm bông', { ...deep, solid: 'white' }),
      step('Khuấy đến khi tan', deep),
    ],
    'Cellulose tan trong thuốc thử Schweizer tạo dung dịch nhớt màu xanh. Sự hoà tan này khác với thuỷ phân thành glucose.',
  ),
  study(
    12,
    38,
    'Methylamine và chỉ thị',
    ['Giấy quỳ tím', 'Phenolphthalein'],
    [
      step('Trước khi thử', { paper: 'violet' }, water),
      step('CH₃NH₂ 0,1 M', { paper: 'blue' }, pink),
      step('Thêm HCl vừa đủ vào ống thứ hai', { paper: 'blue' }, water),
    ],
    'CH₃NH₂ + H₂O ⇌ CH₃NH₃⁺ + OH⁻. HCl proton hoá amine làm mất màu hồng.',
    'methylamine_hcl',
  ),
  study(
    12,
    38,
    'Methylamine với Fe³⁺ và Cu²⁺',
    ['FeCl₃', 'CuSO₄'],
    [
      step('Ban đầu', { liquid: 'gold' }, blue),
      step('Thêm methylamine', { ...water, solid: 'brown', suspension: 'gel' }, copperOH),
      step('Thêm dư vào ống đồng', { ...water, solid: 'brown' }, deep),
    ],
    'Fe(OH)₃ nâu đỏ. Cu(OH)₂ xanh lam tan trong methylamine dư do tạo phức xanh đậm.',
  ),
  study(
    12,
    39,
    'Aniline và nước bromine',
    ['Aniline'],
    [step('Màu thuốc thử', bromine), step('Phản ứng với aniline dư', white)],
    'Nước bromine mất màu và tạo kết tủa 2,4,6-tribromoaniline màu trắng.',
    'aniline_bromine',
  ),
  study(
    12,
    45,
    'Màu biuret',
    ['Lòng trắng trứng'],
    [step('Cu(OH)₂ trong kiềm', copperOH), step('Thêm dung dịch protein và lắc', purple)],
    'Cu(II) tạo phức tím trong kiềm với các phân tử có ít nhất hai liên kết peptide phù hợp.',
  ),
  study(
    12,
    47,
    'Đông tụ và phản ứng màu protein',
    ['Đun nóng', 'HNO₃ đặc'],
    [
      step('Lòng trắng trứng pha loãng', water, water),
      step('Xử lí hai mẫu riêng', white, { ...water, solid: 'yellow' }),
    ],
    'Nhiệt làm protein biến tính và đông tụ trắng. Phản ứng xanthoprotein trên các gốc amino acid thơm tạo màu vàng.',
  ),
  study(
    12,
    67,
    'Zn tiếp xúc trực tiếp với Cu²⁺',
    ['Zn + CuSO₄'],
    [
      step('Ban đầu', { ...blue, metal: 'grey' }),
      step('Sau phản ứng với Zn dư', { ...water, metal: 'grey', deposit: 'copper' }),
    ],
    'Zn + Cu²⁺ → Zn²⁺ + Cu. Đồng bám trên kẽm. Cả oxi hoá và khử diễn ra trên cùng thanh.',
    'zn_cuso4',
  ),
  study(
    12,
    73,
    'Pin Zn – Cu',
    ['Zn (−)', 'Cu (+)'],
    [
      step('Mạch hở', steel, { ...blue, metal: 'copper' }),
      step('Đóng mạch có cầu muối', { ...steel, light: true }, { ...blue, metal: 'copper' }),
    ],
    'Zn → Zn²⁺ + 2e⁻. Cu²⁺ + 2e⁻ → Cu. Electron đi qua dây từ Zn tới Cu. Đèn biểu thị dòng điện. Suất điện động chuẩn xấp xỉ 1,10 V.',
  ),
  study(
    12,
    74,
    'Thế điện cực chuẩn của đồng',
    ['Điện cực H₂', 'Cu²⁺/Cu'],
    [
      step('Hai bán pin chuẩn', gas(6, steel), { ...blue, metal: 'copper' }),
      step('Đo điện áp hở mạch +0,340 V', gas(6, steel), { ...blue, metal: 'copper' }),
    ],
    'Điện cực hydrogen chuẩn có thế quy ước 0 V. Điện cực đồng là cực dương trong cặp này ở điều kiện chuẩn.',
  ),
  study(
    12,
    75,
    'Pin chanh',
    ['Zn (−)', 'Cu (+)'],
    [
      step('Hai điện cực tách rời', { metal: 'grey' }, { metal: 'copper' }),
      step(
        'Cùng tiếp xúc nước chanh, nối vôn kế',
        { liquid: 'straw', metal: 'grey' },
        { liquid: 'straw', metal: 'copper' },
      ),
    ],
    'Hai vùng trong cùng quả chanh. Kẽm bị oxi hoá khi có dòng điện. Điện áp phụ thuộc mẫu và điện cực. Mắc nối tiếp đúng chiều làm điện áp cộng lại.',
  ),
  ...(['CuCl₂', 'CuSO₄'] as const).map((salt, i) =>
    study(
      12,
      79 + i,
      'Điện phân ' + salt,
      ['Cathode (−)', 'Anode (+)'],
      [
        step('Hai vùng trong cùng bình, điện cực trơ', { ...blue, metal: 'black' }, { ...blue, metal: 'black' }),
        step(
          'Có dòng điện một chiều',
          { liquid: 'paleBlue', metal: 'black', deposit: 'copper' },
          gas(7, { liquid: 'paleBlue', metal: 'black' }),
        ),
      ],
      'Cu²⁺ + 2e⁻ → Cu đỏ bám cathode. ' +
        (i ? 'Anode giải phóng O₂ và tạo H⁺.' : 'Trong điều kiện SGK, Cl⁻ bị oxi hoá tạo Cl₂ độc ở anode.') +
        ' Nồng độ Cu²⁺ giảm dần.',
    ),
  ),
  study(
    12,
    81,
    'Điện phân NaCl và khả năng tẩy màu',
    ['Cathode', 'Anode', 'Cánh hoa'],
    [
      step(
        'Nước muối bão hoà, không màng ngăn',
        { ...water, metal: 'black' },
        { ...water, metal: 'black' },
        { paper: 'pink' },
      ),
      step('Điện phân', gas(9, { ...water, metal: 'black' }), gas(7, { ...water, metal: 'black' }), {
        paper: 'pink',
      }),
      step('Thử dung dịch sau điện phân', water, water, { ...water, paper: 'white' }),
    ],
    'H₂ ở cathode, Cl₂ ở anode. Cl₂ phản ứng với OH⁻ tạo ClO⁻ có khả năng tẩy màu. Khí độc và dễ cháy, chỉ mô phỏng.',
  ),
  study(
    12,
    91,
    'Mg cháy trong không khí',
    ['Mg'],
    [
      step('Dây Mg', { metal: 'silver' }),
      step('Ánh sáng trắng', flame('white')),
      step('Sau khi cháy', { solid: 'white' }),
    ],
    '2Mg + O₂ → 2MgO. Chất rắn trắng chủ yếu là MgO.',
    'mg_o2_burn',
  ),
  study(
    12,
    91,
    'Nhôm và sulfur',
    ['Al + S'],
    [
      step('Hỗn hợp', { metal: 'silver', solid: 'yellow' }),
      step('Phản ứng toả nhiệt', { solid: 'orange', heat: true }),
      step('Sau phản ứng', { solid: 'cream' }),
    ],
    '2Al + 3S → Al₂S₃. Màu khối rắn phụ thuộc độ tinh khiết.',
  ),
  study(
    12,
    92,
    'Kẽm và H₂SO₄ loãng',
    ['Zn'],
    [step('Hạt kẽm', steel), step('H₂SO₄ 10%', gas(10, steel))],
    'Zn + 2H⁺ → Zn²⁺ + H₂↑. Kẽm tan dần, dung dịch không màu.',
    'zn_h2so4_dilute',
  ),
  study(12, 93, 'Đinh sắt và CuSO₄', ['Fe + CuSO₄'], displacement, ironNote, 'fe_cuso4'),
  study(
    12,
    103,
    'Ăn mòn điện hoá sắt',
    ['Đinh sắt'],
    [
      step('Nước tiếp xúc không khí', { ...steel, nail: true }),
      step('Khoảng ba ngày', { ...water, nail: true, metal: 'grey', deposit: 'brown', solid: 'brown' }),
    ],
    'Sắt bị oxi hoá, oxygen hoà tan bị khử. Gỉ nâu đỏ là hỗn hợp sản phẩm ăn mòn, mức gỉ phụ thuộc môi trường.',
  ),
  study(
    12,
    104,
    'Bảo vệ sắt bằng kẽm',
    ['Đinh trần', 'Đinh nối Zn'],
    [
      step('Nước máy', { ...steel, nail: true }, { ...steel, nail: true, zinc: true }),
      step(
        'Sau khoảng ba ngày',
        { ...water, nail: true, metal: 'grey', deposit: 'brown', solid: 'brown' },
        { ...steel, nail: true, zinc: true },
      ),
    ],
    'Zn tiếp xúc điện với Fe trong chất điện li bị oxi hoá ưu tiên. Đinh được bảo vệ gỉ chậm hơn.',
  ),
  study(
    12,
    111,
    'Kim loại kiềm và nước',
    ['Li', 'Na', 'K'],
    [
      step('Trên mặt nước', water, water, water),
      step(
        'Phản ứng',
        gas(4, { ...steel, floating: true }),
        gas(10, { ...steel, floating: true }),
        gas(16, { ...steel, floating: true, flame: 'lilac' }),
      ),
      step('Khi kim loại đã phản ứng hết', water, water, water),
    ],
    '2M + 2H₂O → 2MOH + H₂↑. Li di chuyển chậm, Na thường nóng chảy thành giọt chạy nhanh. K có thể bốc cháy. Không có chỉ thị thì dung dịch vẫn không màu.',
    'li_h2o',
  ),
  ...(['chlorine', 'oxygen'] as const).map((name, i) =>
    study(
      12,
      111,
      'Kim loại kiềm cháy trong ' + name,
      ['Li', 'Na', 'K'],
      [
        step('Kim loại', { metal: 'grey' }, { metal: 'grey' }, { metal: 'grey' }),
        step('Cháy', flame('crimson'), flame('sodium'), flame('lilac')),
        step(
          'Sản phẩm minh hoạ',
          { solid: 'white' },
          { solid: i ? 'straw' : 'white' },
          { solid: i ? 'yellow' : 'white' },
        ),
      ],
      i
        ? 'Trong oxygen dư thường ưu tiên tạo Li₂O, Na₂O₂ và KO₂ tương ứng. Có thể thu được hỗn hợp sản phẩm.'
        : 'Tạo các muối chloride. Mức độ phản ứng tăng từ Li đến K trong mô tả của sách.',
    ),
  ),
  study(
    12,
    112,
    'Thử màu ngọn lửa nhóm IA',
    ['LiCl', 'NaCl', 'KCl'],
    [
      step('Ngọn lửa nền', flame('deep'), flame('deep'), flame('deep')),
      step('Màu đặc trưng', flame('crimson'), flame('sodium'), flame('lilac')),
    ],
    'Li đỏ tía, Na vàng, K tím nhạt. Vết sodium có thể che màu potassium.',
    'flame_k',
  ),
  study(
    12,
    118,
    'Màu ngọn lửa nhóm IIA',
    ['Ca', 'Sr', 'Ba'],
    [
      step('Ngọn lửa nền', flame('deep'), flame('deep'), flame('deep')),
      step('Màu đặc trưng', flame('salmon'), flame('vermilion'), flame('apple')),
    ],
    'Calcium đỏ cam, strontium đỏ son và barium lục.',
    'flame_sr',
  ),
  study(
    12,
    120,
    'Độ tan CaSO₄ và BaSO₄',
    ['CaCl₂', 'BaCl₂'],
    sulfate.map((s) => ({
      ...s,
      samples: s.samples.map((v) => (s === sulfate[0] ? v : { ...v, liquid: 'paleBlue' as const })),
    })),
    sulfateNote + ' Màu xanh của Cu²⁺ từ CuSO₄ có thể rất nhạt.',
    'cuso4_bacl2',
  ),
  study(12, 122, 'Ca²⁺ và Ba²⁺ với Na₂SO₄', ['CaCl₂', 'BaCl₂'], sulfate, sulfateNote, 'bacl2_na2so4'),
  study(
    12,
    122,
    'Phân biệt sulfate và carbonate',
    ['Na₂SO₄', 'Na₂CO₃'],
    [
      step('Ban đầu', water, water),
      step('BaCl₂ cho sulfate, CaCl₂ cho carbonate', white, white),
      step('Thêm HCl vào mẫu carbonate', white, gas()),
      step('Kết thúc', white, water),
    ],
    'BaSO₄ trắng. CaCO₃ trắng tan khi đủ acid, giải phóng CO₂.',
    'cacl2_na2co3',
  ),
  {
    ...study(
      12,
      132,
      'Chuẩn độ Fe²⁺ bằng KMnO₄',
      ['Bình tam giác'],
      [step('5 mL FeSO₄ và H₂SO₄ loãng', { liquid: 'mint' }), step('KMnO₄ vừa dư', { liquid: 'blush' })],
      'MnO₄⁻ + 5Fe²⁺ + 8H⁺ → Mn²⁺ + 5Fe³⁺ + 4H₂O. Điểm cuối hồng nhạt bền khoảng 20 giây. Mẫu 0,100 M, thuốc tím 0,020 M.',
      'feso4_kmno4_h2so4',
    ),
    titration: 'iron',
  },
  study(
    12,
    133,
    'Nhận biết Fe³⁺ và Cu²⁺',
    ['FeCl₃', 'CuSO₄'],
    [
      step('Dung dịch 1 M', { liquid: 'gold' }, blue),
      step('Vài giọt NaOH 1 M', { liquid: 'gold', solid: 'brown' }, { ...blue, solid: 'blue' }),
    ],
    'Fe(OH)₃ nâu đỏ, Cu(OH)₂ xanh lam. Chỉ thêm vài giọt nên ion kim loại còn dư trong dung dịch.',
    'cuso4_naoh',
  ),
  study(
    12,
    138,
    'AlCl₃ với NaOH',
    ['AlCl₃'],
    [
      step('Ban đầu', water),
      step('Thêm ít NaOH', { ...white, suspension: 'gel' }),
      step('Mở rộng khi kiềm dư', water),
    ],
    'Al³⁺ + 3OH⁻ → Al(OH)₃↓ trắng dạng keo. Với kiềm dư, Al(OH)₃ + OH⁻ → [Al(OH)₄]⁻.',
    'alcl3_naoh_excess',
  ),
  study(
    12,
    138,
    'Phức bạc với ammonia',
    ['AgNO₃'],
    [step('Ban đầu', water), step('Thêm NaCl', white), step('NH₃ dư', water)],
    'AgCl trắng tan do tạo phức không màu. AgCl + 2NH₃ ⇌ [Ag(NH₃)₂]⁺ + Cl⁻.',
    'agcl_nh3',
  ),
  study(
    12,
    138,
    'Thêm NH₃ trực tiếp vào CuSO₄',
    ['CuSO₄'],
    [step('Ban đầu', blue), step('NH₃ ít', copperOH), step('NH₃ dư', deep)],
    'NH₃ trong nước tạo OH⁻ khiến Cu(OH)₂ kết tủa xanh nhạt. Khi NH₃ dư, kết tủa tan do tạo phức ammine xanh đậm.',
    'cuso4_nh3',
  ),
  study(
    12,
    139,
    'Phức chất Cu(II)',
    ['NaOH rồi NH₃', 'HCl đặc'],
    [
      step('CuSO₄ 5%', blue, blue),
      step('Thêm NaOH vào mẫu 1, tăng Cl⁻ ở mẫu 2', copperOH, { liquid: 'green' }),
      step('NH₃ dư ở mẫu 1, Cl⁻ cao ở mẫu 2', deep, { liquid: 'yellow' }),
    ],
    'Cu(OH)₂ tan trong NH₃ dư tạo phức ammine xanh đậm. Cl⁻ thế phối tử nước. Sách biểu diễn phức [CuCl₄]²⁻ màu vàng. Hỗn hợp thường có màu lục hoặc vàng lục tuỳ nồng độ.',
    'cuso4_nh3',
  ),
];

export function titrate(kind: NonNullable<Study['titration']>, ml: number) {
  const base = kind === 'base';
  const sampleMl = base ? 10 : 5,
    ratio = base ? 1 : 5,
    titrantM = base ? 0.1 : 0.02;
  const target = (sampleMl * 0.1) / (ratio * titrantM);
  const delta = ml - target;
  const excess = (delta * titrantM) / (ml + 10);
  const h = base
    ? excess < 0
      ? (Math.sqrt(excess ** 2 + 4e-14) - excess) / 2
      : 2e-14 / (Math.sqrt(excess ** 2 + 4e-14) + excess)
    : 0;
  const ph = base ? -Math.log10(h) : undefined;
  const tint: Tint = base
    ? ph! < 8.2
      ? 'clear'
      : ph! < 10
        ? 'blush'
        : 'pink'
    : delta > 0
      ? delta > 0.15
        ? 'violet'
        : 'blush'
      : ml === 0
        ? 'mint'
        : 'straw';
  return { target, ph, tint, concentration: (ml * titrantM * ratio) / sampleMl };
}
