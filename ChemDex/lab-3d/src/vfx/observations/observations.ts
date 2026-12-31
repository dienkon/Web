// Descriptive models. No frame timestamps are used as chemical rate constants.
export const observations = [
  {
    element: 'H',
    id: 'zinc',
    title: 'Kẽm trong axit',
    equation: 'Zn + 2HCl → ZnCl₂ + H₂↑',
    program: 'zn_hcl',
    clips: ['ZSs1Q8AUf'],
    note: 'Bọt H₂ bám lên kẽm rồi tách ra và nổi lên. Lớp bọt dày làm dịch trông trắng đục dù không tạo kết tủa.',
  },
  {
    element: 'H',
    id: 'cathode',
    title: 'Màu hồng ở catot',
    equation: '2H₂O + 2e⁻ → H₂↑ + 2OH⁻',
    clips: ['ZSs1x4H8n'],
    note: 'Trong dung dịch NaCl có phenolphthalein, cột màu hồng đi từ cực âm lên trên rồi loang ngang dưới mặt dịch.',
  },
  {
    element: 'H',
    id: 'flash',
    title: 'Ánh chớp của hiđro',
    equation: '2H₂ + O₂ → 2H₂O',
    program: 'h2_o2_pop_test',
    clips: ['ZSs1xybbS'],
    note: 'Bọt chứa H₂ nổi thành cụm. Video ghi được quầng cam rất ngắn trên mặt bọt. Màu trong phim không đại diện cho màu lửa H₂ tinh khiết.',
  },
  {
    element: 'Li',
    id: 'lithium',
    title: 'Liti cháy trong không khí',
    equation: '4Li + O₂ → 2Li₂O',
    program: 'li_o2_crimson_burn',
    clips: ['ZSs1QU3g6'],
    note: 'Tâm nóng sáng và quầng đỏ bao quanh. Oxit là sản phẩm minh họa chính, trong không khí còn có thể tạo nitrua.',
  },
  {
    element: 'Li',
    id: 'liWater',
    title: 'Liti trên H₂O',
    equation: '2Li + 2H₂O → 2LiOH + H₂↑',
    program: 'li_h2o',
    clips: ['ZSs1QV8HV'],
    note: 'Mẩu liti còn góc cạnh, nổi và sủi bọt tại mặt tiếp xúc. So sánh chuyển động với natri.',
  },
  {
    element: 'Be',
    id: 'beSample',
    title: 'Mẫu Be trong ống kín',
    equation: 'Be · mẫu rắn',
    clips: ['ZSs1QPQCw', 'ZSs1QcVhX'],
    note: 'Các hạt xám có kích thước khác nhau lăn về đầu thấp khi nghiêng ống. Dùng hình ảnh để quan sát vì beri và hợp chất rất độc.',
  },
  {
    element: 'Be',
    id: 'beryllium',
    title: 'Màng oxit trên beri',
    equation: 'Be + 2H⁺ → Be²⁺ + H₂↑',
    program: 'be_hcl_passivated',
    clips: [],
    note: 'Mô hình bổ sung. Màng oxit có thể làm chậm sự xuất hiện của bọt khí. Thời gian trễ phụ thuộc bề mặt. Beri và hợp chất rất độc.',
  },
  {
    element: 'B',
    id: 'borate',
    title: 'Màu lửa của este borat',
    equation: 'B(OC₂H₅)₃ · phát xạ khi cháy',
    clips: ['ZSs1QqpWb'],
    note: 'Miền sáng màu lục chuyển động phía trên nguồn nóng. Đây là triethyl borat, khác với mẫu bo nguyên tố.',
  },
  {
    element: 'B',
    id: 'boron',
    title: 'Mẫu bo',
    equation: 'B · mẫu rắn',
    clips: ['ZSs1CJmLc'],
    note: 'Quan sát hạt sẫm màu, mặt gãy không đều dưới ánh sáng xiên. Chỉ riêng màu không đủ để nhận diện chất.',
  },
  {
    element: 'C',
    id: 'blueBottle',
    title: 'Chai xanh',
    equation: 'Methylene blue ⇌ Leucomethylene blue',
    clips: ['ZSskFAmGR'],
    note: 'Trong môi trường kiềm, glucose khử chất màu về dạng gần như không màu. Khi lắc, O₂ hòa tan đưa chỉ thị trở về dạng màu xanh.',
  },
  {
    element: 'C',
    id: 'carbon',
    title: 'Magie trong CO₂',
    equation: '2Mg + CO₂ → 2MgO + C',
    clips: ['ZSskNENRJ'],
    note: 'Magie tiếp tục cháy sáng. Sau khi ánh sáng tắt, có thể phân biệt hạt cacbon đen và chất rắn MgO trắng.',
  },
  {
    element: 'C',
    id: 'graphite',
    title: 'Graphite trong oxi',
    equation: 'C + O₂ → CO₂',
    program: 'c_o2_ember_burn',
    clips: [],
    note: 'Phim bổ sung số 106. Vùng đỏ cam tập trung trên mẫu graphite. CO₂ không tạo cột khói đen.',
  },
  {
    element: 'O',
    id: 'steam',
    title: 'Sương khi H₂O₂ phân hủy mạnh',
    equation: '2H₂O₂ → 2H₂O + O₂↑',
    clips: [],
    note: 'Phim bổ sung số 13. Màn sương trắng xuất hiện rất nhanh, vọt lên rồi loãng dần. O₂ không màu.',
  },
  {
    element: 'N',
    id: 'cold',
    title: 'Sương lạnh trên nitơ lỏng',
    equation: 'N₂(l) → N₂(g)',
    clips: ['ZSskFPCUj'],
    note: 'Nitơ bay hơi không màu. Sương trắng do hơi ẩm trong không khí ngưng tụ, tràn xuống ngoài miệng bình.',
  },
  {
    element: 'N',
    id: 'nitric',
    title: 'Đồng trong axit nitric đặc',
    equation: 'Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O',
    program: 'cu_hno3_conc',
    clips: ['ZSskFWeac'],
    note: 'Khí NO₂ nâu độc phía trên. Trong phim, dung dịch ban đầu xanh lục, sau khi pha loãng chuyển xanh lam và màu nâu nhạt dần.',
  },
  {
    element: 'O',
    id: 'permanganate',
    title: 'H₂O₂ và KMnO₄',
    equation: '2KMnO₄ + 3H₂O₂ → 2MnO₂ + 2KOH + 3O₂↑ + 2H₂O',
    clips: ['ZSs1CYno5', 'ZSskFEbCF'],
    note: 'Kịch bản môi trường ban đầu gần trung tính. Vùng đáy chuyển sẫm, bình đầy sương rất nhanh. Khí O₂ không màu. Các hạt MnO₂ còn có thể xúc tác phân hủy H₂O₂ dư.',
  },
  {
    element: 'O',
    id: 'peroxide',
    title: 'Khí oxi thoát ra',
    equation: '2H₂O₂ → 2H₂O + O₂↑',
    program: 'h2o2_mno2',
    clips: [],
    note: 'Mô hình xúc tác MnO₂. Bọt O₂ xuất hiện quanh hạt đen rồi thưa dần. Không có lớp bọt xà phòng bền.',
  },
  {
    element: 'O',
    id: 'sulfur',
    title: 'Lưu huỳnh cháy',
    equation: 'S + O₂ → SO₂',
    clips: ['ZSs1CfwkD'],
    note: 'Mẫu màu vàng nóng chảy, lửa xanh lam. SO₂ là khí không màu và độc.',
  },
  {
    element: 'F',
    id: 'fluoride',
    title: 'Ion florua và phức sắt',
    equation: 'Fe³⁺ + SCN⁻ ⇌ [FeSCN]²⁺',
    program: 'fescn3_naf_bleach',
    clips: ['ZSs1X5gTg', 'ZSs1XRAUU'],
    note: 'Mô hình bổ sung về F⁻. Florua tạo phức với Fe³⁺ làm nhạt màu đỏ của phức thiocyanat. Đây không phải khí F₂.',
  },
  {
    element: 'Ne',
    id: 'neon',
    title: 'Phóng điện trong neon',
    equation: 'Ne* → Ne + hν',
    clips: ['ZSskFWH4Q'],
    note: 'Ánh đỏ cam nằm trong ống khí áp suất thấp và tắt khi ngắt điện. Không có ngọn lửa hay sản phẩm mới.',
  },
  {
    element: 'Na',
    id: 'brine',
    title: 'Điện phân dung dịch NaCl',
    equation: 'NaCl + H₂O → NaClO + H₂↑',
    clips: ['ZSskYNSMV'],
    note: 'Điện phân không màng ngăn. H₂ thoát ở catot, clo có thể phản ứng với kiềm. Trong phim giấy thử sẫm rồi nhạt màu. Không suy ra nồng độ từ màu này.',
  },
  {
    element: 'Na',
    id: 'naWater',
    title: 'Natri trên H₂O',
    equation: '2Na + 2H₂O → 2NaOH + H₂↑',
    program: 'na_h2o',
    clips: [],
    note: 'Kịch bản không bắt lửa. Mẩu natri co tròn, đổi hướng sát thành và để lại vệt bọt ngắn. Nước không có chỉ thị vẫn không màu.',
  },
  {
    element: 'Na',
    id: 'naIndicator',
    title: 'Na và phenolphthalein',
    equation: '2Na + 2H₂O → 2NaOH + H₂↑',
    clips: ['ZSskFCuDx'],
    note: 'Màu hồng lan trong đĩa do môi trường kiềm làm đổi màu chỉ thị. So sánh với cảnh Na trên H₂O không có chỉ thị.',
  },
  {
    element: 'Mg',
    id: 'magnesium',
    title: 'Dây magie cháy trong oxi',
    equation: '2Mg + O₂ → 2MgO',
    program: 'mg_o2_burn',
    clips: ['ZSskFEbCF'],
    note: 'Vùng sáng trắng di chuyển dọc dây, dịu đi trước khi khói tan hết. Cặn MgO trắng còn lại.',
  },
  {
    element: 'Mg',
    id: 'mgWater',
    title: 'Mg trong H₂O nóng',
    equation: 'Mg + 2H₂O → Mg(OH)₂ + H₂↑',
    clips: ['ZSskF3VSR'],
    note: 'Ít thay đổi lúc đầu, sau khi gia nhiệt bọt khí tăng và chỉ thị phenolphthalein chuyển hồng tím. Khi bọt lắng, màu còn rõ.',
  },
  {
    element: 'Al',
    id: 'copper',
    title: 'Nhôm và đồng(II) sunfat',
    equation: '2Al + 3CuSO₄ → Al₂(SO₄)₃ + 3Cu',
    program: 'al_cuso4',
    clips: ['ZSskFEmTT'],
    note: 'Lớp đỏ nâu hình thành trên dây, màu xanh nhạt dần. Phim có bước nhảy khoảng 10 phút. Mô hình giả định màng oxit bị phá cục bộ.',
  },
  {
    element: 'Al',
    id: 'aluminate',
    title: 'Nhôm trong kiềm',
    equation: '2Al + 2OH⁻ + 6H₂O → 2[Al(OH)₄]⁻ + 3H₂↑',
    program: 'al_naoh_h2',
    clips: ['ZSskYYbX9'],
    note: 'Sau khi màng oxit tan, bọt H₂ bám dày quanh nhôm và tạo vùng trắng đục tạm thời. Bọt vỡ thì dịch trong hơn.',
  },
  {
    element: 'Si',
    id: 'silicon',
    title: 'Mẫu silic tinh thể',
    equation: 'Si · mẫu rắn',
    clips: ['ZSskYqFRc'],
    note: 'Các mặt gãy xám sáng phản xạ khác nhau khi xoay mẫu. Đây là mẫu vật minh họa.',
  },
  {
    element: 'P',
    id: 'whiteP',
    title: 'Photpho trắng trong không khí',
    equation: 'P₄ + 5O₂ → P₄O₁₀',
    program: 'white_p4_autoignite',
    clips: ['ZSskYvFHT'],
    note: 'Mẫu dạng sáp có thể phát sáng yếu khi phản ứng chậm với O₂. Mô hình tiếp diễn đến giai đoạn cháy và tạo khói trắng. Cực độc.',
  },
  {
    element: 'P',
    id: 'redP',
    title: 'Photpho đỏ trong oxi',
    equation: '4P + 5O₂ → P₄O₁₀',
    program: 'red_p_o2_sun',
    clips: ['ZSskYax78'],
    note: 'Từ bột đỏ nâu đến vùng cháy sáng, sau đó là đám khói trắng dày tồn tại lâu hơn ngọn lửa.',
  },
  {
    id: 'limewater',
    element: 'Ca',
    title: 'CO₂ và Ca(OH)₂',
    equation: 'Ca²⁺ + 2OH⁻ + CO₂ → CaCO₃↓ + H₂O',
    clips: [],
    film: '24._Јаглерод_диоксид_со_варова_вода.ogv',
    program: 'caoh2_co2',
    note: 'CaCO₃ làm đục dung dịch. Khi CO₂ dư, CaCO₃ + CO₂ + H₂O → Ca²⁺ + 2HCO₃⁻, dịch trong dần. Bàn tự động minh họa giai đoạn tạo kết tủa.',
  },
  {
    id: 'ironWool',
    element: 'Fe',
    title: 'Bùi nhùi Fe trong O₂',
    equation: '3Fe + 2O₂ → Fe₃O₄',
    clips: [],
    film: '103._Горење_железна_волна_во_кислород.webm',
    note: 'Các điểm nóng sáng lên, tóe tia rồi tối dần. Hạt oxit rơi xuống, màn khói còn lại. Phương trình minh họa một sản phẩm, thực tế có thể tạo hỗn hợp oxit.',
  },
  {
    id: 'oxide',
    element: 'Cu',
    title: 'CuO và H₂SO₄',
    equation: 'CuO + H₂SO₄ → CuSO₄ + H₂O',
    clips: [],
    film: '30._Реакција_на_Бакар_(II)_оксид_со_сулфурна_киселина.ogv',
    program: 'cuo_h2so4_dissolve',
    note: 'Bột CuO đen tan dần khi đun ấm. Màu xanh lam của Cu²⁺ rõ hơn khi phần rắn lắng xuống. Có thể còn CuO dư ở đáy.',
  },
  {
    id: 'crystal',
    element: 'Na',
    title: 'Kết tinh sodium acetate',
    equation: 'CH₃COONa(aq) + 3H₂O → CH₃COONa·3H₂O(s)',
    clips: [],
    film: '32._Кристализација_на_натриум_ацетат.ogv',
    note: 'Từ một mầm trong dung dịch quá bão hòa, các tinh thể lan ra thành khối trắng. Đây là quá trình kết tinh tỏa nhiệt.',
  },
  {
    id: 'mirror',
    element: 'Ag',
    title: 'Phản ứng tráng gương',
    equation: '[Ag(NH₃)₂]⁺ + e⁻ → Ag + 2NH₃',
    clips: [],
    film: '33._Сребрено_огледало.ogv',
    program: 'glucose_tollens_mirror',
    note: 'Mẫu đục sẫm rồi sáng lại. Sau khi dung dịch tiếp xúc thành ống, Ag tạo màng phản xạ. Hiển thị bán phản ứng khử. Bàn tự động dùng glucose.',
  },
  {
    id: 'traffic',
    element: 'C',
    title: 'Đèn giao thông hóa học',
    equation: 'Glucose · Indigo carmine · OH⁻ · O₂',
    clips: [],
    film: '91._Семафор_од_гликоза_и_индиго_кармин.ogv',
    note: 'Lắc bình đưa O₂ vào, chỉ thị chuyển xanh lục. Để yên, glucose khử chỉ thị qua màu đỏ cam rồi trở lại màu vàng. Màu còn phụ thuộc pH.',
  },
] as const;

export type Observation = (typeof observations)[number];
export type SceneId = Observation['id'];

export function ramp(t: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

// Normalized visual envelopes, sampled from reaction progress on the live bench.
export const burnProfiles = {
  blueFlame: ['#439cff', 0.02, 0.96, 0],
  luminousFlame: ['#ffb933', 0.02, 0.96, 0.2],
  graphite: ['#ff5821', 0.27, 0.99, 0],
  magnesium: ['#ffffff', 0.54, 0.78, 0.68],
  carbon: ['#fffcf2', 0.13, 0.91, 0.43],
  lithium: ['#ff304a', 0.54, 0.95, 0.22],
  borate: ['#35ff81', 0.41, 1, 0],
  sulfur: ['#357aff', 0.16, 1, 0],
  redP: ['#fff2b5', 0.2, 0.48, 1],
  whiteP: ['#ffefbe', 0.62, 0.94, 0.45],
  flash: ['#ff9a32', 0.65, 0.69, 0],
} as const;

export type Burn = keyof typeof burnProfiles;
export const liveBurns = new Map<string, Burn>([
  ['ethene_combustion', 'luminousFlame'],
  ['ethyne_combustion', 'luminousFlame'],
  ['methane_combustion', 'blueFlame'],
  ['ethanol_combustion', 'blueFlame'],
  ['c_o2_ember_burn', 'graphite'],
  ['fe_s_combination', 'graphite'],
  ['s_oxygen', 'sulfur'],
  ['h2_o2_pop_test', 'flash'],
  ['mg_o2_burn', 'magnesium'],
  ['mg_co2_dry_ice_burn', 'carbon'],
  ['li_o2_crimson_burn', 'lithium'],
  ['boron_methanol_green_flame', 'borate'],
  ['red_p_o2_sun', 'redP'],
  ['white_p4_autoignite', 'whiteP'],
]);

export function burnState(id: Burn, t: number) {
  const [color, start, end, density] = burnProfiles[id];
  const q = (t - start) / (end - start);
  const active = ramp(q, 0, 0.09) * (1 - ramp(q, 0.78, 1));
  const boost =
    id === 'carbon'
      ? 1 - 0.94 * ramp(t, 0.32, 0.39) * (1 - ramp(t, 0.42, 0.49))
      : id === 'sulfur'
        ? 0.25 + 0.75 * ramp(t, 0.61, 0.7)
        : id === 'borate'
          ? 1 - 0.8 * ramp(t, 0.73, 0.81) * (1 - ramp(t, 0.81, 0.89))
          : 1;
  const power = id === 'magnesium' ? 0.64 + 0.36 * Math.cos(7 * q) ** 4 : 0.93 + 0.07 * Math.sin(53 * q);
  const smoke = density * ramp(q, 0, 0.28) * (1 - ramp(t, end - 0.04, 0.99));
  const earlyGlow = id === 'whiteP' ? ramp(t, 0.32, 0.43) * (1 - ramp(t, 0.55, 0.64)) * 0.16 : 0;
  return {
    color: earlyGlow > active ? '#a4efbb' : color,
    light: Math.max(active * power * boost, earlyGlow),
    smoke,
    spent: ramp(q, 0, 1),
    active,
  };
}

export function metalPosition(na: boolean, t: number) {
  const travel = (na ? 10.8 : 4.2) * t;
  const r = 0.77 * Math.sin(travel * 1.17);
  return { x: r * Math.cos(travel), z: r * Math.sin(travel), radius: 0.112 * Math.cbrt(1 - ramp(t, 0.04, 0.92)) };
}

export function solutionSignals(t: number) {
  // Blue-bottle film 19.9/22.7/30.8/33.6/36.3 s. The stop and shake
  // are separate events. The liquid can be clear again before re-aeration.
  const blue = ramp(t, 0.49, 0.59) * (1 - ramp(t, 0.72, 0.88)) + ramp(t, 0.89, 0.96);
  const shake = ramp(t, 0.86, 0.89) * (1 - ramp(t, 0.95, 1));
  const diluted = ramp(t, 0.73, 0.86);
  const hot = ramp(t, 0.37, 0.54) * (1 - ramp(t, 0.73, 0.81));
  const pink = ramp(t, 0.55, 0.83);
  const foam = ramp(t, 0.31, 0.42) * (1 - ramp(t, 0.54, 0.89));
  const neon = ramp(t, 0.17, 0.24) * (0.36 + 0.64 * ramp(t, 0.54, 0.62)) * (1 - ramp(t, 0.88, 0.98));
  return { blue, shake, diluted, hot, pink, foam, neon };
}

// On the bench, kinetics already accounts for preparation and induction.
// Map conversion onto the burning interval only, excluding video lead-in.
export function liveBurnState(id: Burn, progress: number) {
  const [, start, end] = burnProfiles[id];
  const q = id === 'flash' ? Math.min(1, progress * 6) : progress;
  const state = burnState(id, start + (end - start) * q);
  return id === 'flash' ? { ...state, color: '#a8dbff' } : state;
}

// Positions on the illustration, not measured time or a promise of 1:1 playback.
export const cues: Record<SceneId, [number, string][]> = {
  limewater: [
    [0.11, 'Trong'],
    [0.24, 'Bắt đầu đục'],
    [0.36, 'Trắng đục'],
    [0.9, 'CO₂ dư'],
  ],
  ironWool: [
    [0.11, 'Đỏ nóng'],
    [0.2, 'Tóe tia'],
    [0.26, 'Chói sáng'],
    [0.45, 'Khói còn lại'],
    [0.85, 'Cặn tối'],
  ],
  oxide: [
    [0.14, 'Bột đen'],
    [0.56, 'Đun ấm'],
    [0.85, 'Dịch sẫm'],
    [0.96, 'Xanh lam'],
  ],
  crystal: [
    [0.14, 'Quá bão hòa'],
    [0.22, 'Mầm tinh thể'],
    [0.29, 'Lan rộng'],
    [0.46, 'Đông đặc'],
  ],
  mirror: [
    [0.14, 'Dung dịch'],
    [0.31, 'Vẩn sẫm'],
    [0.67, 'Trong lại'],
    [0.89, 'Phủ thành'],
    [0.99, 'Mặt gương'],
  ],
  traffic: [
    [0.01, 'Màu vàng'],
    [0.14, 'Xanh lục'],
    [0.53, 'Đỏ cam'],
    [0.98, 'Lại màu vàng'],
  ],
  liWater: [
    [0.01, 'Mẩu nổi'],
    [0.45, 'Sủi bọt'],
    [0.87, 'Gần hết'],
  ],
  beSample: [
    [0.003, 'Ống nằm ngang'],
    [0.14, 'Nghiêng trái'],
    [0.43, 'Nghiêng phải'],
  ],
  beryllium: [
    [0.17, 'Chưa sủi'],
    [0.46, 'Bọt xuất hiện'],
    [0.86, 'Bọt thưa'],
  ],
  borate: [
    [0.56, 'Lửa lục'],
    [0.81, 'Lửa co lại'],
    [0.9, 'Sáng trở lại'],
  ],
  boron: [
    [0.01, 'Mặt trước'],
    [0.25, 'Mặt bên'],
    [0.5, 'Mặt sau'],
  ],
  graphite: [
    [0.14, 'Mẫu tối'],
    [0.48, 'Đỏ nóng'],
    [0.92, 'Tàn dần'],
  ],
  steam: [
    [0.05, 'Ban đầu'],
    [0.21, 'Sương vọt lên'],
    [0.56, 'Sương loãng'],
  ],
  cold: [
    [0.01, 'Ban đầu'],
    [0.45, 'Sương tràn'],
    [0.94, 'Sương tan'],
  ],
  peroxide: [
    [0.02, 'Hạt đen'],
    [0.4, 'Nhiều bọt'],
    [0.92, 'Ít bọt'],
  ],
  fluoride: [
    [0.05, 'Đỏ đậm'],
    [0.53, 'Nhạt màu'],
    [0.92, 'Gần mất màu'],
  ],
  brine: [
    [0.3, 'Thoát khí'],
    [0.71, 'Giấy sẫm'],
    [0.89, 'Giấy nhạt'],
  ],
  naWater: [
    [0.01, 'Còn góc cạnh'],
    [0.31, 'Giọt tròn'],
    [0.78, 'Giọt nhỏ dần'],
  ],
  naIndicator: [
    [0.01, 'Ban đầu'],
    [0.38, 'Hồng nhạt'],
    [0.86, 'Hồng đậm'],
  ],
  silicon: [
    [0.01, 'Mặt trước'],
    [0.25, 'Mặt bên'],
    [0.5, 'Mặt sau'],
  ],
  zinc: [
    [0.24, 'Tiếp xúc'],
    [0.49, 'Bọt khí'],
    [0.9, 'Màn bọt dày'],
  ],
  cathode: [
    [0.61, 'Cực âm'],
    [0.73, 'Cột hồng'],
    [0.97, 'Loang ngang'],
  ],
  flash: [
    [0.59, 'Cụm bọt'],
    [0.67, 'Ánh chớp'],
    [0.76, 'Sau chớp'],
  ],
  lithium: [
    [0.25, 'Mẫu ban đầu'],
    [0.6, 'Đỏ nóng'],
    [0.79, 'Sáng mạnh'],
    [0.99, 'Cặn trắng'],
  ],
  blueBottle: [
    [0.64, 'Xanh lam'],
    [0.88, 'Mất màu'],
    [0.95, 'Lắc bình'],
  ],
  carbon: [
    [0.23, 'Cháy ngoài khí'],
    [0.42, 'Cắt cảnh'],
    [0.74, 'Trong CO₂'],
    [0.99, 'Cặn rắn'],
  ],
  nitric: [
    [0.2, 'Xanh lục'],
    [0.53, 'NO₂ nâu'],
    [0.91, 'Pha loãng'],
  ],
  permanganate: [
    [0.47, 'Dịch trong'],
    [0.59, 'Đáy sẫm'],
    [0.68, 'Sương dày'],
  ],
  sulfur: [
    [0.08, 'Rắn'],
    [0.37, 'Nóng chảy'],
    [0.84, 'Trong O₂'],
  ],
  neon: [
    [0.09, 'Chưa sáng'],
    [0.39, 'Đỏ nhạt'],
    [0.72, 'Sáng mạnh'],
  ],
  magnesium: [
    [0.54, 'Mồi sáng'],
    [0.66, 'Cháy trắng'],
    [0.85, 'Khói còn lại'],
  ],
  mgWater: [
    [0.21, 'Ban đầu'],
    [0.5, 'Nhiều bọt'],
    [0.93, 'Hồng tím'],
  ],
  copper: [
    [0.09, 'Dây nhôm'],
    [0.43, 'Đồng bám'],
    [0.94, 'Lớp phủ'],
  ],
  aluminate: [
    [0.2, 'Mảnh nhôm'],
    [0.49, 'Lớp bọt'],
    [0.92, 'Bọt xẹp'],
  ],
  redP: [
    [0.1, 'Bột đỏ'],
    [0.33, 'Cháy sáng'],
    [0.56, 'Khói trắng'],
  ],
  whiteP: [
    [0.1, 'Dạng sáp'],
    [0.48, 'Phát sáng yếu'],
    [0.78, 'Bắt cháy'],
  ],
};

export function studySignals(t: number) {
  return {
    milk: ramp(t, 0.158, 0.266) * (1 - ramp(t, 0.42, 0.73)),
    iron: ramp(t, 0.12, 0.184) * (1 - ramp(t, 0.275, 0.53)) * (0.48 + 0.52 * Math.exp(-(((t - 0.263) / 0.036) ** 2))),
    haze: ramp(t, 0.24, 0.37) * (1 - ramp(t, 0.46, 0.77)),
    blueCopper: ramp(t, 0.32, 0.89),
    black: ramp(t, 0.12, 0.21) * (1 - 0.88 * ramp(t, 0.77, 0.91)),
    needles: ramp(t, 0.18, 0.39),
    soot: ramp(t, 0.2, 0.29) * (1 - ramp(t, 0.48, 0.61)),
    mirror: ramp(t, 0.748, 0.973),
    green: ramp(t, 0.04, 0.103),
    red: ramp(t, 0.31, 0.51),
    yellow: ramp(t, 0.68, 0.99),
  };
}
