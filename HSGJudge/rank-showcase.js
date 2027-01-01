// ============================================================================
//  HSG·OJ — Esports Competitive Ranks, Detailed SVG Crests, Avatar Costumes,
//  Portrait Frames, Honor Badges & Head-to-Head Rival Arena Module
// ============================================================================

let _svgUidCounter = 0;
function nextSvgPrefix(tag = 'rk') {
  _svgUidCounter = (_svgUidCounter + 1) % 1000000;
  return `${tag}${_svgUidCounter}`;
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ----------------------------------------------------------------------------
//  1. 14 HARDCORE COMPETITIVE TIERS (Calibrated for 2,000 Problems · 40k Tests)
// ----------------------------------------------------------------------------
export const COMPETITIVE_TIERS = [
  {
    id: 'iron',
    order: 0,
    name: 'Tân Binh Sắt',
    shortName: 'Tân Binh',
    enName: 'IRON',
    label: 'Tân Binh Sắt',
    cls: 'rt-newbie',
    tierCls: 'es-tier-iron',
    minPts: 0,
    minSolved: 0,
    defaultOutfit: 'hoodie',
    primary: '#64748b',
    secondary: '#94a3b8',
    accent: '#cbd5e1',
    glow: 'rgba(148, 163, 184, 0.42)',
    bgGrad: 'linear-gradient(135deg, #334155 0%, #475569 50%, #64748b 100%)',
    borderColor: '#94a3b8',
    textColor: '#f1f5f9',
    motto: 'Khởi đầu hành trình thuật toán C++17 trên kho 2.000 bài',
  },
  {
    id: 'bronze',
    order: 1,
    name: 'Chiến Binh Đồng',
    shortName: 'Chiến Binh',
    enName: 'BRONZE',
    label: 'Chiến Binh Đồng',
    cls: 'rt-pupil',
    tierCls: 'es-tier-bronze',
    minPts: 120,
    minSolved: 6,
    defaultOutfit: 'cyber',
    primary: '#b45309',
    secondary: '#d97706',
    accent: '#fcd34d',
    glow: 'rgba(217, 119, 6, 0.46)',
    bgGrad: 'linear-gradient(135deg, #78350f 0%, #b45309 50%, #d97706 100%)',
    borderColor: '#f59e0b',
    textColor: '#fef3c7',
    motto: 'Rèn giũa tư duy nền tảng & vượt qua thử thách đầu tay',
  },
  {
    id: 'copper',
    order: 2,
    name: 'Hộ Vệ Đồng Đỏ',
    shortName: 'Đồng Đỏ',
    enName: 'COPPER',
    label: 'Hộ Vệ Đồng Đỏ',
    cls: 'rt-copper',
    tierCls: 'es-tier-copper',
    minPts: 400,
    minSolved: 18,
    defaultOutfit: 'guard',
    primary: '#c2410c',
    secondary: '#ea580c',
    accent: '#fdba74',
    glow: 'rgba(234, 88, 12, 0.52)',
    bgGrad: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 50%, #f97316 100%)',
    borderColor: '#fb923c',
    textColor: '#ffedd5',
    motto: 'Tôi luyện ý chí thép qua những chuyên đề đầu tiên',
  },
  {
    id: 'silver',
    order: 3,
    name: 'Hiệp Sĩ Bạc',
    shortName: 'Hiệp Sĩ',
    enName: 'SILVER',
    label: 'Hiệp Sĩ Bạc',
    cls: 'rt-spec',
    tierCls: 'es-tier-silver',
    minPts: 1000,
    minSolved: 38,
    defaultOutfit: 'blazer',
    primary: '#475569',
    secondary: '#cbd5e1',
    accent: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.45)',
    bgGrad: 'linear-gradient(135deg, #334155 0%, #64748b 45%, #94a3b8 100%)',
    borderColor: '#7dd3fc',
    textColor: '#f8fafc',
    motto: 'Sắc bén cấu trúc dữ liệu & kỷ luật phòng thi nghiêm ngặt',
  },
  {
    id: 'gold',
    order: 4,
    name: 'Tinh Anh Vàng',
    shortName: 'Tinh Anh',
    enName: 'GOLD',
    label: 'Tinh Anh Vàng',
    cls: 'rt-gold',
    tierCls: 'es-tier-gold',
    minPts: 2200,
    minSolved: 72,
    defaultOutfit: 'paladin',
    primary: '#ca8a04',
    secondary: '#f59e0b',
    accent: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.56)',
    bgGrad: 'linear-gradient(135deg, #92400e 0%, #d97706 48%, #facc15 100%)',
    borderColor: '#fde047',
    textColor: '#fffbeb',
    motto: 'Vươn tầm giải thưởng HSG với tốc độ & độ chính xác cao',
  },
  {
    id: 'platinum',
    order: 5,
    name: 'Bạch Kim Thuật Toán',
    shortName: 'Bạch Kim',
    enName: 'PLATINUM',
    label: 'Bạch Kim Thuật Toán',
    cls: 'rt-plat',
    tierCls: 'es-tier-platinum',
    minPts: 4200,
    minSolved: 120,
    defaultOutfit: 'ninja',
    primary: '#0f766e',
    secondary: '#14b8a6',
    accent: '#67e8f9',
    glow: 'rgba(20, 184, 166, 0.56)',
    bgGrad: 'linear-gradient(135deg, #115e59 0%, #0d9488 48%, #06b6d4 100%)',
    borderColor: '#5eead4',
    textColor: '#f0fdfa',
    motto: 'Làm chủ Prefix Sum, Tìm kiếm nhị phân & Tham lam nâng cao',
  },
  {
    id: 'emerald',
    order: 6,
    name: 'Kiếm Sĩ Lục Bảo',
    shortName: 'Lục Bảo',
    enName: 'EMERALD',
    label: 'Kiếm Sĩ Lục Bảo',
    cls: 'rt-emerald',
    tierCls: 'es-tier-emerald',
    minPts: 7200,
    minSolved: 185,
    defaultOutfit: 'emerald',
    primary: '#047857',
    secondary: '#10b981',
    accent: '#6ee7b7',
    glow: 'rgba(16, 185, 129, 0.62)',
    bgGrad: 'linear-gradient(135deg, #064e3b 0%, #047857 48%, #10b981 100%)',
    borderColor: '#34d399',
    textColor: '#ecfdf5',
    motto: 'Chém ngọt mọi bài toán Cấu trúc dữ liệu & Quy hoạch động tỉnh',
  },
  {
    id: 'diamond',
    order: 7,
    name: 'Kim Cương HSG Tỉnh',
    shortName: 'Kim Cương',
    enName: 'DIAMOND',
    label: 'Kim Cương HSG Tỉnh',
    cls: 'rt-expert',
    tierCls: 'es-tier-diamond',
    minPts: 11500,
    minSolved: 270,
    defaultOutfit: 'mage',
    primary: '#1d4ed8',
    secondary: '#6366f1',
    accent: '#38bdf8',
    glow: 'rgba(99, 102, 241, 0.62)',
    bgGrad: 'linear-gradient(135deg, #1e3a8a 0%, #3730a3 45%, #0284c7 100%)',
    borderColor: '#93c5fd',
    textColor: '#eff6ff',
    motto: 'Ứng cử viên sáng giá cho Giải Nhất HSG cấp Tỉnh THPT',
  },
  {
    id: 'master',
    order: 8,
    name: 'Đại Cao Thủ',
    shortName: 'Đại Cao Thủ',
    enName: 'MASTER',
    label: 'Đại Cao Thủ',
    cls: 'rt-master',
    tierCls: 'es-tier-master',
    minPts: 17500,
    minSolved: 380,
    defaultOutfit: 'shogun',
    primary: '#9333ea',
    secondary: '#ec4899',
    accent: '#fda4af',
    glow: 'rgba(236, 72, 153, 0.64)',
    bgGrad: 'linear-gradient(135deg, #581c87 0%, #9d174d 50%, #e11d48 100%)',
    borderColor: '#f472b6',
    textColor: '#fdf2f8',
    motto: 'Đột phá Subtask 100% — trụ cột đội tuyển mũi nhọn của trường',
  },
  {
    id: 'grandmaster',
    order: 9,
    name: 'Tông Sư Quốc Gia',
    shortName: 'Tông Sư',
    enName: 'GRANDMASTER',
    label: 'Tông Sư Quốc Gia',
    cls: 'rt-gm',
    tierCls: 'es-tier-grandmaster',
    minPts: 25500,
    minSolved: 520,
    defaultOutfit: 'warden',
    primary: '#b91c1c',
    secondary: '#f59e0b',
    accent: '#fde047',
    glow: 'rgba(239, 68, 68, 0.68)',
    bgGrad: 'linear-gradient(135deg, #450a0a 0%, #991b1b 45%, #d97706 100%)',
    borderColor: '#fca5a5',
    textColor: '#fef2f2',
    motto: 'Bản lĩnh đội tuyển Quốc Gia VOI · Không khuất phục trước bài khó',
  },
  {
    id: 'challenger',
    order: 10,
    name: 'Thách Đấu Tối Thượng',
    shortName: 'Thách Đấu',
    enName: 'CHALLENGER',
    label: 'Thách Đấu Tối Thượng',
    cls: 'rt-grand',
    tierCls: 'es-tier-challenger',
    minPts: 36000,
    minSolved: 700,
    defaultOutfit: 'emperor',
    primary: '#f59e0b',
    secondary: '#06b6d4',
    accent: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.72)',
    bgGrad: 'linear-gradient(135deg, #7c2d12 0%, #b45309 32%, #0e7490 72%, #4c1d95 100%)',
    borderColor: '#fde047',
    textColor: '#ffffff',
    motto: 'Đỉnh cao tối thượng · Chiến thần bất bại của đấu trường HSG·OJ',
  },
  {
    id: 'mythic',
    order: 11,
    name: 'Thần Thoại Bất Diệt',
    shortName: 'Thần Thoại',
    enName: 'MYTHIC',
    label: 'Thần Thoại Bất Diệt',
    cls: 'rt-mythic',
    tierCls: 'es-tier-mythic',
    minPts: 49000,
    minSolved: 920,
    defaultOutfit: 'mythic',
    primary: '#7c3aed',
    secondary: '#22d3ee',
    accent: '#fef08a',
    glow: 'rgba(168, 85, 247, 0.78)',
    bgGrad: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 30%, #0891b2 65%, #f59e0b 100%)',
    borderColor: '#fde047',
    textColor: '#ffffff',
    motto: 'Ánh sáng tinh vân bất diệt · Chinh phục gần nửa kho 2.000 bài',
  },
  {
    id: 'celestial',
    order: 12,
    name: 'Thánh Đế Ngân Hà',
    shortName: 'Thánh Đế',
    enName: 'CELESTIAL',
    label: 'Thánh Đế Ngân Hà',
    cls: 'rt-celestial',
    tierCls: 'es-tier-celestial',
    minPts: 65000,
    minSolved: 1200,
    defaultOutfit: 'seraph',
    primary: '#ec4899',
    secondary: '#38bdf8',
    accent: '#fef08a',
    glow: 'rgba(236, 72, 153, 0.82)',
    bgGrad: 'linear-gradient(135deg, #09061a 0%, #be185d 32%, #0284c7 68%, #facc15 100%)',
    borderColor: '#fef08a',
    textColor: '#ffffff',
    motto: 'Vượt ngưỡng 1.200 bài AC · Sáu cánh ánh sáng tinh thể chiếu rọi bảng vàng',
  },
  {
    id: 'sovereign',
    order: 13,
    name: 'Độc Cô Chí Tôn',
    shortName: 'Chí Tôn',
    enName: 'SOVEREIGN',
    label: 'Độc Cô Chí Tôn',
    cls: 'rt-sovereign',
    tierCls: 'es-tier-sovereign',
    minPts: 85000,
    minSolved: 1550,
    defaultOutfit: 'apexgm',
    primary: '#f59e0b',
    secondary: '#a855f7',
    accent: '#fef9c3',
    glow: 'rgba(250, 204, 21, 0.9)',
    bgGrad: 'linear-gradient(125deg, #050816 0%, #92400e 24%, #f59e0b 48%, #06b6d4 74%, #9333ea 100%)',
    borderColor: '#fef9c3',
    textColor: '#ffffff',
    motto: 'Cảnh giới Độc Cô Chí Tôn · Huyền thoại tuyệt đối của 2.000 bài toán HSG·OJ',
  },
];

export function getCompetitiveTier(totalPoints, solvedCount = 0) {
  const pts = Number(totalPoints || 0);
  const ac = Number(solvedCount || 0);
  let tier = COMPETITIVE_TIERS[0];
  for (let i = COMPETITIVE_TIERS.length - 1; i >= 0; i--) {
    const t = COMPETITIVE_TIERS[i];
    if (pts >= t.minPts || ac >= t.minSolved) {
      tier = t;
      break;
    }
  }
  const nextTier = COMPETITIVE_TIERS[tier.order + 1] || null;
  let progressPct = 100;
  let ptsToNext = 0;
  let acToNext = 0;
  if (nextTier) {
    const spanPts = Math.max(1, nextTier.minPts - tier.minPts);
    const pctByPts = Math.min(100, Math.max(0, ((pts - tier.minPts) / spanPts) * 100));
    const spanAc = Math.max(1, nextTier.minSolved - tier.minSolved);
    const pctByAc = Math.min(100, Math.max(0, ((ac - tier.minSolved) / spanAc) * 100));
    progressPct = Math.round(Math.max(pctByPts, pctByAc));
    ptsToNext = Math.max(0, Number((nextTier.minPts - pts).toFixed(1)));
    acToNext = Math.max(0, nextTier.minSolved - ac);
  }
  return {
    ...tier,
    nextTier,
    progressPct,
    ptsToNext,
    acToNext,
  };
}

// ----------------------------------------------------------------------------
//  2. 22 ULTRA-CLASSY OUTFITS & EXCLUSIVE ILLUSTRATED CHARACTER PORTRAITS
//     - 13 Handcrafted Upgraded SVG Armors + 9 Custom AI-Illustrated Portraits!
//     - Every outfit id is <= 7 chars so "#rrggbb|outfit7|T2|B2|E2" <= 24 chars!
// ----------------------------------------------------------------------------
export const COMPETITIVE_OUTFITS = [
  {
    id: 'hoodie',
    name: 'Áo Hoodie Coder HSG',
    rarity: 'Phổ thông',
    rarityCls: 'rar-common',
    unlockTierOrder: 0,
    unlockHint: 'Mở sẵn cho mọi thí sinh',
    desc: 'Hoodie eSports đậm chất lập trình viên kèm tai nghe thi đấu & huy hiệu </> phát sáng.',
  },
  {
    id: 'cyber',
    name: 'Chiến Giáp Cyber Visor',
    rarity: 'Phổ thông',
    rarityCls: 'rar-common',
    unlockTierOrder: 1,
    unlockHint: 'Đạt Chiến Binh Đồng (120đ hoặc 6 AC)',
    desc: 'Áo khoác công nghệ cổ đứng neon kết hợp kính HUD quét thuật toán rực sáng.',
  },
  {
    id: 'guard',
    name: 'Giáp Hộ Vệ Đồng Đỏ',
    rarity: 'Hiếm',
    rarityCls: 'rar-rare',
    unlockTierOrder: 2,
    unlockHint: 'Đạt Hộ Vệ Đồng Đỏ (400đ hoặc 18 AC)',
    desc: 'Chiến giáp đồng đỏ rèn lửa, cầu vai gai phòng vệ & mặt nạ hộ vệ rực ánh hổ phách.',
  },
  {
    id: 'blazer',
    name: 'Đồng Phục Đội Tuyển Chuyên',
    rarity: 'Hiếm',
    rarityCls: 'rar-rare',
    unlockTierOrder: 3,
    unlockHint: 'Đạt Hiệp Sĩ Bạc (1.000đ hoặc 38 AC)',
    desc: 'Blazer học viện viền kim tuyến bạc, cà vạt đỏ thẫm, kính tri thức & huân chương sao.',
  },
  {
    id: 'paladin',
    name: 'Thánh Giáp Kỵ Sĩ Vàng',
    rarity: 'Sử thi',
    rarityCls: 'rar-epic',
    unlockTierOrder: 4,
    unlockHint: 'Đạt Tinh Anh Vàng (2.200đ hoặc 72 AC)',
    desc: 'Giáp vai hoàng kim chạm khắc hoa văn, áo choàng hiệp sĩ & vương miện nguyệt quế.',
  },
  {
    id: 'ninja',
    name: 'Ảnh Nhẫn Thuật Toán',
    rarity: 'Sử thi',
    rarityCls: 'rar-epic',
    unlockTierOrder: 5,
    unlockHint: 'Đạt Bạch Kim Thuật Toán (4.200đ hoặc 120 AC)',
    desc: 'Trang phục Ảnh Nhẫn ngọc lam, khăn choàng tung bay, mắt phát sáng & song tiêu năng lượng.',
  },
  {
    id: 'emerald',
    name: 'Kiếm Sĩ Lục Bảo Rừng Sâu',
    rarity: 'Sử thi',
    rarityCls: 'rar-epic',
    unlockTierOrder: 6,
    unlockHint: 'Đạt Kiếm Sĩ Lục Bảo (7.200đ hoặc 185 AC)',
    desc: 'Áo choàng lục bảo viền vàng lá, song kiếm tinh thể sau lưng & vương miện ngọc lục bảo.',
  },
  {
    id: 'mage',
    name: 'Pháp Sư Tinh Thể Kim Cương',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    unlockTierOrder: 7,
    unlockHint: 'Đạt Kim Cương HSG Tỉnh (11.500đ hoặc 270 AC)',
    desc: 'Áo choàng pháp sư sao đêm với cổ giáp pha lê & các viên tinh thể lam ngọc bay lơ lửng.',
  },
  {
    id: 'shogun',
    name: 'Chiến Tướng Phượng Hoàng',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    unlockTierOrder: 8,
    unlockHint: 'Đạt Đại Cao Thủ (17.500đ hoặc 380 AC)',
    desc: 'Chiến giáp Shogun đỏ rực lửa phượng hoàng, mũ sừng nhật nguyệt & hào quang hỏa diệm.',
  },
  {
    id: 'warden',
    name: 'Huyết Long Tông Sư VOI',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    unlockTierOrder: 9,
    unlockHint: 'Đạt Tông Sư Quốc Gia (25.500đ hoặc 520 AC)',
    desc: 'Giáp Hắc Long nạm vàng rực lửa huyết ngọc, sừng rồng uy nghiêm & khí chất đội tuyển Quốc gia.',
  },
  {
    id: 'emperor',
    name: 'Thần Giáp Thách Đấu Tối Thượng',
    rarity: 'Thần thoại',
    rarityCls: 'rar-mythic',
    unlockTierOrder: 10,
    unlockHint: 'Đạt Thách Đấu Tối Thượng (36.000đ hoặc 700 AC)',
    desc: 'Thần giáp bạch kim - hoàng kim kèm đôi cánh ánh sáng thiên thanh & vương miện 5 đỉnh.',
  },
  {
    id: 'mythic',
    name: 'Tinh Vân Thần Thoại Bất Diệt',
    rarity: 'Tối hậu',
    rarityCls: 'rar-apex',
    unlockTierOrder: 11,
    unlockHint: 'Đạt Thần Thoại Bất Diệt (49.000đ hoặc 920 AC)',
    desc: 'Thánh giáp ngân hà đa sắc, cánh tinh vân cầu vồng & vòng hào quang vũ trụ tối thượng!',
  },
  {
    id: 'voidkg',
    name: 'Chúa Tể Hư Không Vô Cực',
    rarity: 'Tối hậu',
    rarityCls: 'rar-apex',
    unlockTierOrder: 0,
    isExclusive: true,
    reqs: [
      { metric: 'solvedCount', min: 400, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'eliteAcCount', min: 15, label: 'Bài AC Đỉnh cao (Rate ≥ 1750)', unit: 'bài' },
      { metric: 'maxStreak', min: 14, label: 'Chuỗi chăm chỉ kỷ lục', unit: 'ngày' },
    ],
    desc: 'Giáp Hư Không nạm tinh tú tím-lam, vòng xoáy hố đen vũ trụ & vương miện tinh cầu vỡ!',
  },
  // ---- 9 EXCLUSIVE AI-ILLUSTRATED CHARACTER SKINS (ẢNH NHÂN VẬT ĐẶC QUYỀN!) ----
  {
    id: 'cyber2',
    name: 'Neon Ronin Zero-Bug',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/cyber2.webp',
    artTheme: 'linear-gradient(135deg,#090d24,#312e81,#06b6d4,#ec4899)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 60, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'maxStreak', min: 5, label: 'Chuỗi ngày chăm chỉ', unit: 'ngày' },
      { metric: 'totalPoints', min: 2500, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    desc: 'Tranh nhân vật độc quyền: Kiếm khách Cyberpunk với kính HUD Hologram & thanh Katana năng lượng xanh-tím!',
  },
  {
    id: 'sakura',
    name: 'Kiếm Thánh Anh Đào',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/sakura.webp',
    artTheme: 'linear-gradient(135deg,#3b0720,#be123c,#f472b6,#fde047)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 100, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'acRatePct', min: 65, minSubs: 25, label: 'Tỉ lệ AC chuẩn xác (≥25 nộp)', unit: '%' },
      { metric: 'chapters35Count', min: 2, label: 'Số chương đạt ≥ 35%', unit: 'chương' },
    ],
    desc: 'Tranh nhân vật độc quyền: Kiếm sĩ chiến bào đỏ-vàng Phượng Hoàng giữa cơn mưa cánh hoa Anh Đào phát sáng!',
  },
  {
    id: 'frostk',
    name: 'Băng Đế Tuyệt Đối',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/frostk.webp',
    artTheme: 'linear-gradient(135deg,#082f49,#0284c7,#38bdf8,#e0f2fe)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 160, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'hardAcCount', min: 20, label: 'Bài AC Khá–Khó (Rate ≥ 1450)', unit: 'bài' },
      { metric: 'totalPoints', min: 6500, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    desc: 'Tranh nhân vật độc quyền: Hoàng đế băng giá với vương miện kim cương băng & cực quang phương Bắc lộng lẫy!',
  },
  {
    id: 'valkyr',
    name: 'Thiên Sứ Lôi Quang',
    rarity: 'Thần thoại',
    rarityCls: 'rar-mythic',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/valkyr.webp',
    artTheme: 'linear-gradient(135deg,#0f172a,#1d4ed8,#38bdf8,#facc15)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 220, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 2, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
      { metric: 'acRatePct', min: 65, minSubs: 30, label: 'Tỉ lệ AC chuẩn xác (≥30 nộp)', unit: '%' },
    ],
    desc: 'Tranh nhân vật độc quyền: Nữ chiến thần Valkyrie đôi cánh sét thiên thanh & chiến giáp hoàng kim rực lửa lôi đình!',
  },
  {
    id: 'chron',
    name: 'Ma Đạo Sư Thời Không',
    rarity: 'Thần thoại',
    rarityCls: 'rar-mythic',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/chron.webp',
    artTheme: 'linear-gradient(135deg,#1e1b4b,#5b21b6,#0ea5e9,#fde047)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 320, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'ch09Ac', min: 35, label: 'AC Chương 09 (Quy hoạch động)', unit: 'bài' },
      { metric: 'maxStreak', min: 14, label: 'Chuỗi chăm chỉ kỷ lục', unit: 'ngày' },
      { metric: 'totalPoints', min: 14000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    desc: 'Tranh nhân vật độc quyền: Đại Pháp Sư Thời Không cùng vòng tinh bàn hoàng kim & pha lê ngân hà xoay chuyển!',
  },
  {
    id: 'mecha',
    name: 'Cơ Giáp Lượng Tử Omega',
    rarity: 'Thần thoại',
    rarityCls: 'rar-mythic',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/mecha.webp',
    artTheme: 'linear-gradient(135deg,#0f172a,#334155,#38bdf8,#a855f7)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 450, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'ch10Ac', min: 25, label: 'AC Chương 10 (Truy vấn nâng cao)', unit: 'bài' },
      { metric: 'strictOrRealAc', min: 4, label: 'AC Thi Chặt ×4 / Thi Thật ×10', unit: 'bài' },
    ],
    desc: 'Tranh nhân vật độc quyền: Chiến giáp cơ khí lượng tử bạch kim-vàng kèm đôi cánh plasma cực đại!',
  },
  {
    id: 'astral',
    name: 'Thánh Sứ Tinh Cầu Astral',
    rarity: 'Tối hậu',
    rarityCls: 'rar-apex',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/astral.webp',
    artTheme: 'linear-gradient(135deg,#1e1b4b,#4f46e5,#22d3ee,#fef08a)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 650, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'provincesCount', min: 25, label: 'Chinh phục đề Tỉnh/TP VN', unit: 'tỉnh' },
      { metric: 'eliteAcCount', min: 20, label: 'Bài AC Đỉnh cao (Rate ≥ 1750)', unit: 'bài' },
      { metric: 'totalPoints', min: 30000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    desc: 'Tranh nhân vật độc quyền: Thiên sứ tinh cầu ánh sáng đa sắc mang vòng sao kim cương trên nền thiên hà!',
  },
  {
    id: 'seraph',
    name: 'Thánh Thần Ngân Hà Seraphim',
    rarity: 'Tối hậu',
    rarityCls: 'rar-apex',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/seraph.webp',
    artTheme: 'linear-gradient(135deg,#09061a,#9333ea,#22d3ee,#facc15)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 900, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 6, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
      { metric: 'acRatePct', min: 72, minSubs: 50, label: 'Tỉ lệ AC chuẩn xác (≥50 nộp)', unit: '%' },
      { metric: 'chapters50Count', min: 6, label: 'Số chương đạt ≥ 50%', unit: 'chương' },
    ],
    desc: 'Tranh nhân vật độc quyền: Thánh Thần sáu cánh ánh sáng cầu vồng với vầng hào quang cổ ngữ hoàng kim!',
  },
  {
    id: 'apexgm',
    name: 'Độc Cô Thần Đế · Legacy',
    rarity: 'Độc quyền',
    rarityCls: 'rar-sovereign',
    isIllustrated: true,
    isExclusive: true,
    artImg: './assets/avatars/apexgm.webp',
    artTheme: 'linear-gradient(135deg,#050816,#b45309,#facc15,#38bdf8,#9333ea)',
    unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 1350, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 10, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
      { metric: 'totalPoints', min: 65000, label: 'Tổng điểm tích lũy', unit: 'đ' },
      { metric: 'topRank', max: 3, label: 'Thứ hạng Bảng Vàng (Top 3)', unit: '' },
    ],
    desc: 'Tranh nhân vật tối thượng Độc Quyền: Chiến thần song long hoàng kim đội vương miện 7 đỉnh cùng hai vòng nhật nguyệt!',
  },
];

export const OUTFITS_MAP = new Map(COMPETITIVE_OUTFITS.map(o => [o.id, o]));

// ----------------------------------------------------------------------------
//  2B. 32 PRESTIGIOUS ANIMATED CHAT & PROFILE TITLES (RÀNG BUỘC KHÓ & CHI TIẾT)
//      Compact 2-char IDs ('T0'..'TZ', 'U0'..'U9') pack inside 24-char avatarColor!
// ----------------------------------------------------------------------------
export const COMPETITIVE_TITLES = [
  // 14 Rank Tier Titles
  { id: 'T0', name: 'Tân Binh Code', short: 'Tân Binh', icon: '⚡', rarity: 'Phổ thông', rarityCls: 'rar-common', fxCls: '', unlockTierOrder: 0, bg: 'linear-gradient(135deg,#334155,#475569)', border: '#94a3b8', color: '#f1f5f9', desc: 'Khởi đầu hành trình chinh phục C++17 trên kho 2.000 bài.' },
  { id: 'T1', name: 'Chiến Binh C++17', short: 'Chiến Binh', icon: '🛡', rarity: 'Phổ thông', rarityCls: 'rar-common', fxCls: '', unlockTierOrder: 1, bg: 'linear-gradient(135deg,#78350f,#b45309)', border: '#fbbf24', color: '#fef3c7', desc: 'Vượt qua những thử thách nền tảng đầu tiên.' },
  { id: 'T2', name: 'Thợ Săn Subtask', short: 'Săn Subtask', icon: '🎯', rarity: 'Hiếm', rarityCls: 'rar-rare', fxCls: '', unlockTierOrder: 2, bg: 'linear-gradient(135deg,#7c2d12,#ea580c)', border: '#fdba74', color: '#fff7ed', desc: 'Bậc thầy ăn từng điểm Subtask chuẩn phòng thi OI.' },
  { id: 'T3', name: 'Hiệp Sĩ Thuật Toán', short: 'Hiệp Sĩ', icon: '⚔', rarity: 'Hiếm', rarityCls: 'rar-rare', fxCls: 'vt-fx-frost', unlockTierOrder: 3, bg: 'linear-gradient(135deg,#1e293b,#475569,#0284c7)', border: '#7dd3fc', color: '#f0f9ff', desc: 'Tư duy sắc bén về Sắp xếp, Tìm kiếm & Cấu trúc dữ liệu.' },
  { id: 'T4', name: 'Tinh Anh Quy Hoạch Động', short: 'Tinh Anh DP', icon: '🔥', rarity: 'Sử thi', rarityCls: 'rar-epic', fxCls: 'vt-fx-fire', unlockTierOrder: 4, bg: 'linear-gradient(135deg,#92400e,#d97706,#facc15)', border: '#fef08a', color: '#fffbeb', desc: 'Bậc thầy đặt trạng thái & tối ưu công thức truy hồi.' },
  { id: 'T5', name: 'Bạch Kim Tốc Độ', short: 'Bạch Kim', icon: '💎', rarity: 'Sử thi', rarityCls: 'rar-epic', fxCls: 'vt-fx-electric', unlockTierOrder: 5, bg: 'linear-gradient(135deg,#115e59,#0d9488,#06b6d4)', border: '#67e8f9', color: '#ecfeff', desc: 'Code nhanh gọn O(N log N), AC một phát ăn ngay.' },
  { id: 'T6', name: 'Kiếm Sĩ Lục Bảo', short: 'Lục Bảo', icon: '🗡', rarity: 'Sử thi', rarityCls: 'rar-epic', fxCls: 'vt-fx-frost', unlockTierOrder: 6, bg: 'linear-gradient(135deg,#064e3b,#059669,#34d399)', border: '#6ee7b7', color: '#ecfdf5', desc: 'Chém ngọt mọi bài HSG cấp Tỉnh THPT.' },
  { id: 'T7', name: 'Kim Cương Cấp Tỉnh', short: 'Kim Cương', icon: '💠', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-electric', unlockTierOrder: 7, bg: 'linear-gradient(135deg,#1e3a8a,#4f46e5,#0ea5e9)', border: '#93c5fd', color: '#eff6ff', desc: 'Ứng cử viên sáng giá cho Giải Nhất HSG cấp Tỉnh.' },
  { id: 'T8', name: 'Đại Cao Thủ Đội Tuyển', short: 'Đại Cao Thủ', icon: '🦅', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-sakura', unlockTierOrder: 8, bg: 'linear-gradient(135deg,#581c87,#be185d,#f43f5e)', border: '#f9a8d4', color: '#fdf2f8', desc: 'Trụ cột mũi nhọn của đội tuyển Tin học trường.' },
  { id: 'T9', name: 'Tông Sư Quốc Gia VOI', short: 'Tông Sư VOI', icon: '🐉', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-dragon', unlockTierOrder: 9, bg: 'linear-gradient(135deg,#450a0a,#b91c1c,#f59e0b)', border: '#fde047', color: '#fef2f2', desc: 'Khí chất Huyết Long đội tuyển Quốc Gia VOI.' },
  { id: 'TA', name: 'Thách Đấu Bất Bại', short: 'Thách Đấu', icon: '👑', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-imperial', unlockTierOrder: 10, bg: 'linear-gradient(135deg,#7c2d12,#d97706,#0891b2,#6d28d9)', border: '#fde047', color: '#ffffff', desc: 'Chiến thần tối thượng thống trị Bảng Vàng HSG·OJ.' },
  { id: 'TB', name: 'Thần Thoại Bất Diệt', short: 'Thần Thoại', icon: '🌌', rarity: 'Tối hậu', rarityCls: 'rar-apex', fxCls: 'vt-fx-cosmic', unlockTierOrder: 11, bg: 'linear-gradient(135deg,#1e1b4b,#7c3aed,#06b6d4,#f59e0b)', border: '#fef08a', color: '#ffffff', desc: 'Cảnh giới tối hậu — ánh sáng ngân hà bất diệt.' },
  { id: 'U0', name: 'Thánh Đế Ngân Hà', short: 'Thánh Đế', icon: '🌠', rarity: 'Tối hậu', rarityCls: 'rar-apex', fxCls: 'vt-fx-prism', unlockTierOrder: 12, bg: 'linear-gradient(135deg,#09061a,#be185d,#0284c7,#facc15)', border: '#fef08a', color: '#ffffff', desc: 'Đạt bậc Thánh Đế Ngân Hà (65.000đ hoặc 1.200 AC).' },
  { id: 'U1', name: 'Độc Cô Chí Tôn', short: 'Chí Tôn', icon: '⚜', rarity: 'Độc quyền', rarityCls: 'rar-sovereign', fxCls: 'vt-fx-imperial', unlockTierOrder: 13, bg: 'linear-gradient(125deg,#050816,#92400e,#facc15,#38bdf8,#9333ea)', border: '#fef9c3', color: '#ffffff', desc: 'Bậc cao nhất hệ thống — 85.000đ hoặc 1.550 bài AC!' },
  // 18 Hardcore Multi-Condition Prestigious Achievement Titles!
  {
    id: 'TC', name: 'Chiến Thần Thi Thật ×10', short: 'Thi Thật ×10', icon: '🛡', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-fire', unlockTierOrder: 0,
    reqs: [
      { metric: 'realExamAc', min: 3, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
      { metric: 'acRatePct', min: 60, minSubs: 15, label: 'Tỉ lệ AC (≥15 lượt nộp)', unit: '%' },
    ],
    bg: 'linear-gradient(135deg,#7f1d1d,#dc2626,#f59e0b)', border: '#fde047', color: '#fffbeb',
    desc: 'Bản lĩnh thép — AC ít nhất 3 bài dưới giám sát chống gian lận Phòng Thi Thật ×10!'
  },
  {
    id: 'U2', name: 'Bất Bại Thi Thật · Huyền Thoại', short: 'Bất Bại ×10', icon: '🔥', rarity: 'Tối hậu', rarityCls: 'rar-apex', fxCls: 'vt-fx-dragon', unlockTierOrder: 0,
    reqs: [
      { metric: 'realExamAc', min: 10, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
      { metric: 'solvedCount', min: 150, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'totalPoints', min: 15000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    bg: 'linear-gradient(125deg,#2a0404,#b91c1c,#f97316,#facc15)', border: '#fef08a', color: '#ffffff',
    desc: 'Kỳ tích phòng thi: 10+ bài AC ở chế độ Phòng Thi Thật ×10 khốc liệt!'
  },
  {
    id: 'TD', name: 'Ngọn Lửa Bất Diệt', short: 'Lửa Bất Diệt', icon: '🔥', rarity: 'Sử thi', rarityCls: 'rar-epic', fxCls: 'vt-fx-fire', unlockTierOrder: 0,
    reqs: [
      { metric: 'maxStreak', min: 7, label: 'Chuỗi chăm chỉ liên tiếp', unit: 'ngày' },
      { metric: 'solvedCount', min: 35, label: 'Tổng số bài AC', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#9a3412,#ea580c,#fbbf24)', border: '#fde68a', color: '#fff7ed',
    desc: 'Duy trì kỷ luật luyện thuật toán bền bỉ ≥ 7 ngày liên tiếp.'
  },
  {
    id: 'U3', name: 'Thần Lửa Chuỗi 30 Ngày', short: 'Chuỗi 30d', icon: '☄', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-fire', unlockTierOrder: 0,
    reqs: [
      { metric: 'maxStreak', min: 30, label: 'Chuỗi kỷ lục liên tiếp', unit: 'ngày' },
      { metric: 'solvedCount', min: 120, label: 'Tổng số bài AC', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#431407,#dc2626,#f59e0b,#fef08a)', border: '#fef08a', color: '#ffffff',
    desc: 'Ý chí sắt đá — 30 ngày liên tục không bỏ lỡ một ngày code nào!'
  },
  {
    id: 'TE', name: 'Xạ Thủ Bách Phát Bách Trúng', short: 'Xạ Thủ 85%', icon: '🏹', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-electric', unlockTierOrder: 0,
    reqs: [
      { metric: 'acRatePct', min: 85, minSubs: 40, label: 'Tỉ lệ AC (≥40 lượt nộp)', unit: '%' },
      { metric: 'solvedCount', min: 50, label: 'Tổng số bài AC', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#0c4a6e,#0284c7,#22d3ee)', border: '#bae6fd', color: '#f0f9ff',
    desc: 'Độ chuẩn xác kinh ngạc ≥ 85% AC trên ít nhất 40 lượt nộp — viết đâu chuẩn đó!'
  },
  {
    id: 'TH', name: 'Bậc Thầy Số Học & Sàng', short: 'Thần Số Học', icon: '🔢', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-electric', unlockTierOrder: 0,
    reqs: [
      { metric: 'ch03Ac', min: 60, label: 'AC Chương 03 (Toán lập trình)', unit: 'bài' },
      { metric: 'hardAcCount', min: 15, label: 'Bài AC Khá–Khó (Rate ≥ 1450)', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#1e1b4b,#4338ca,#38bdf8)', border: '#93c5fd', color: '#eff6ff',
    desc: 'Chinh phục 60+ bài Số học, Euclid, Sàng SPF, Sàng phân đoạn & Modulo.'
  },
  {
    id: 'TI', name: 'Chúa Tể Quy Hoạch Động', short: 'Chúa Tể DP', icon: '🧠', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-cosmic', unlockTierOrder: 0,
    reqs: [
      { metric: 'ch09Ac', min: 80, label: 'AC Chương 09 (Quy hoạch động)', unit: 'bài' },
      { metric: 'hardAcCount', min: 35, label: 'Bài AC Khá–Khó (Rate ≥ 1450)', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#3b0764,#9333ea,#ec4899,#f59e0b)', border: '#f9a8d4', color: '#ffffff',
    desc: 'Vượt qua 80+ bài Quy hoạch động từ 1D, Ba lô, Bitset, Lưới đến DP Đoạn & Xác suất!'
  },
  {
    id: 'TJ', name: 'Kiến Trúc Sư Cấu Trúc Dữ Liệu', short: 'Kiến Trúc DS', icon: '🏗', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-frost', unlockTierOrder: 0,
    reqs: [
      { metric: 'ch08Ac', min: 55, label: 'AC Chương 08 (STL & Cửa sổ)', unit: 'bài' },
      { metric: 'ch10Ac', min: 35, label: 'AC Chương 10 (BIT/SegTree/DSU)', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#042f2e,#0f766e,#06b6d4,#6366f1)', border: '#5eead4', color: '#ffffff',
    desc: 'Bậc thầy thao túng Fenwick Tree, Segment Tree Lazy, DSU, Sparse Table & Monotonic Deque!'
  },
  {
    id: 'TF', name: 'Lữ Khách 35 Tỉnh Thành VN', short: '35 Tỉnh/TP', icon: '🇻🇳', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-dragon', unlockTierOrder: 0,
    reqs: [
      { metric: 'provincesCount', min: 35, label: 'Số Tỉnh/TP đã AC đề chính thức', unit: 'tỉnh' },
      { metric: 'solvedCount', min: 100, label: 'Tổng số bài AC', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#991b1b,#dc2626,#eab308)', border: '#fef08a', color: '#fefce8',
    desc: 'Du hành giải đề HSG chính thức qua hơn nửa bản đồ Việt Nam (≥ 35 Tỉnh/TP).'
  },
  {
    id: 'TL', name: 'Thống Lĩnh Toàn Quốc 63/63', short: '63/63 Tỉnh', icon: '🗺', rarity: 'Tối hậu', rarityCls: 'rar-apex', fxCls: 'vt-fx-imperial', unlockTierOrder: 0,
    reqs: [
      { metric: 'provincesCount', min: 58, label: 'Số Tỉnh/TP đã AC đề chính thức', unit: 'tỉnh' },
      { metric: 'solvedCount', min: 300, label: 'Tổng số bài AC', unit: 'bài' },
    ],
    bg: 'linear-gradient(125deg,#7f1d1d,#dc2626,#f59e0b,#fef08a)', border: '#fef9c3', color: '#ffffff',
    desc: 'Phủ sóng toàn cõi — chinh phục kho đề HSG chính thức gần trọn 63/63 Tỉnh/Thành phố!'
  },
  {
    id: 'TM', name: 'Thợ Săn Quái Vật VOI', short: 'Săn Boss VOI', icon: '👹', rarity: 'Tối hậu', rarityCls: 'rar-apex', fxCls: 'vt-fx-cosmic', unlockTierOrder: 0,
    reqs: [
      { metric: 'eliteAcCount', min: 30, label: 'Bài AC Đỉnh cao (Rate ≥ 1750)', unit: 'bài' },
      { metric: 'totalPoints', min: 18000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    bg: 'linear-gradient(125deg,#09061a,#581c87,#dc2626,#f59e0b)', border: '#fca5a5', color: '#ffffff',
    desc: 'Hạ gục ≥ 30 bài toán phân loại khắc nghiệt nhất mức Rate ≥ 1750!'
  },
  {
    id: 'TN', name: 'Tốc Biến Thần Sầu', short: 'Tốc Biến', icon: '⚡', rarity: 'Huyền thoại', rarityCls: 'rar-legend', fxCls: 'vt-fx-electric', unlockTierOrder: 0,
    reqs: [
      { metric: 'strictOrRealAc', min: 8, label: 'AC Thi Chặt ×4 / Thi Thật ×10', unit: 'bài' },
      { metric: 'acRatePct', min: 75, minSubs: 30, label: 'Tỉ lệ AC (≥30 lượt nộp)', unit: '%' },
      { metric: 'solvedCount', min: 80, label: 'Tổng số bài AC', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#0f172a,#0284c7,#22d3ee,#facc15)', border: '#fde047', color: '#ffffff',
    desc: 'Lạnh lùng tốc độ cao dưới áp lực đồng hồ đếm ngược Thi Chặt & Thi Thật!'
  },
  {
    id: 'TR', name: 'Kẻ Hủy Diệt 5 Đề Tỉnh', short: 'Hủy Diệt Đề', icon: '🏆', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-imperial', unlockTierOrder: 0,
    reqs: [
      { metric: 'examPoints', min: 90, label: 'Điểm Bộ 5 Đề chuẩn (/100đ)', unit: 'đ' },
      { metric: 'examSolved', min: 13, label: 'Số bài AC Bộ 5 Đề (/15 bài)', unit: 'bài' },
    ],
    bg: 'linear-gradient(135deg,#451a03,#b45309,#facc15,#10b981)', border: '#fef08a', color: '#ffffff',
    desc: 'Gần chạm điểm tuyệt đối (≥ 90/100đ & ≥ 13/15 AC) trên Bộ 5 Đề chuẩn HSG THPT!'
  },
  {
    id: 'TO', name: 'Kỳ Nhân Bách Chiến · 500 AC', short: '500 AC', icon: '🌟', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-prism', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 500, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'chapters50Count', min: 5, label: 'Số chương đạt ≥ 50%', unit: 'chương' },
      { metric: 'maxStreak', min: 10, label: 'Chuỗi chăm chỉ kỷ lục', unit: 'ngày' },
    ],
    bg: 'linear-gradient(135deg,#1e1b4b,#6d28d9,#ec4899,#38bdf8)', border: '#e9d5ff', color: '#ffffff',
    desc: 'Cột mốc huyền thoại 500 bài AC toàn diện trải dài ít nhất 5 chương lộ trình!'
  },
  {
    id: 'TS', name: 'Chinh Phục Thiên Nhân · 1.000 AC', short: '1.000 AC', icon: '💫', rarity: 'Tối hậu', rarityCls: 'rar-apex', fxCls: 'vt-fx-prism', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 1000, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'chapters50Count', min: 8, label: 'Số chương đạt ≥ 50%', unit: 'chương' },
      { metric: 'totalPoints', min: 48000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    bg: 'linear-gradient(125deg,#09061a,#7c3aed,#06b6d4,#ec4899,#facc15)', border: '#fef08a', color: '#ffffff',
    desc: 'Kỳ tích nửa bầu trời — vượt mốc 1.000 bài AC trên kho 2.000 bài HSG·OJ!'
  },
  {
    id: 'TG', name: 'Tam Hùng Bảng Vàng', short: 'TOP 3 BXH', icon: '🥉', rarity: 'Thần thoại', rarityCls: 'rar-mythic', fxCls: 'vt-fx-prism', unlockTierOrder: 0,
    reqs: [
      { metric: 'topRank', max: 3, label: 'Thứ hạng Bảng Xếp Hạng (Top 3)', unit: '' },
      { metric: 'solvedCount', min: 100, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'totalPoints', min: 5000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    bg: 'linear-gradient(135deg,#312e81,#7c3aed,#ec4899,#f59e0b)', border: '#fde047', color: '#ffffff',
    desc: 'Đứng trong hàng ngũ 3 chiến thần mạnh nhất toàn hệ thống HSG·OJ!'
  },
  {
    id: 'TP', name: 'Thiên Hạ Đệ Nhất #1', short: 'ĐỆ NHẤT #1', icon: '👑', rarity: 'Độc quyền', rarityCls: 'rar-sovereign', fxCls: 'vt-fx-imperial', unlockTierOrder: 0,
    reqs: [
      { metric: 'topRank', max: 1, label: 'Giữ vững ngôi Vương #1 BXH', unit: '' },
      { metric: 'solvedCount', min: 200, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 5, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
    ],
    bg: 'linear-gradient(125deg,#451a03,#b45309,#facc15,#fef08a,#ea580c)', border: '#ffffff', color: '#ffffff',
    desc: 'Danh hiệu chí tôn dành riêng cho vị Quân Vương hạng #1 toàn đấu trường!'
  },
  {
    id: 'TZ', name: 'Giáo Viên · Founder VIP', short: 'GV · FOUNDER', icon: '👑', rarity: 'Độc quyền', rarityCls: 'rar-sovereign', fxCls: 'vt-fx-imperial', unlockTierOrder: 0, adminOnly: true,
    unlockHint: 'Độc quyền Giáo viên / Quản trị viên HSG·OJ',
    bg: 'linear-gradient(135deg,#0f172a,#b45309,#f59e0b,#fef08a)', border: '#fef08a', color: '#ffffff',
    desc: 'Biểu tượng quyền năng dành riêng cho Giáo viên & Người kiến tạo HSG·OJ.'
  },
];

export const TITLES_MAP = new Map(COMPETITIVE_TITLES.map(t => [t.id, t]));

// ----------------------------------------------------------------------------
//  2C. 20 VIBRANT VIP PROFILE & CHAT BANNERS (5 CUSTOM ILLUSTRATED + 15 FX!)
//      Compact 2-char IDs ('B0'..'BJ') pack cleanly inside 24-char avatarColor!
// ----------------------------------------------------------------------------
export const COMPETITIVE_BANNERS = [
  { id: 'B0', name: 'Cobalt Classic', rarity: 'Phổ thông', rarityCls: 'rar-common', unlockTierOrder: 0, cls: 'vip-bn-cobalt', grad: 'linear-gradient(125deg,#0f172a 0%,#1d4ed8 55%,#38bdf8 100%)', border: '#60a5fa', glow: 'rgba(56,189,248,0.45)', icon: '💠', desc: 'Banner xanh dương công nghệ chuẩn HSG·OJ.' },
  { id: 'B1', name: 'Cyber Neon Grid', rarity: 'Phổ thông', rarityCls: 'rar-common', unlockTierOrder: 0, cls: 'vip-bn-cyber', grad: 'linear-gradient(125deg,#090d1f 0%,#0e7490 50%,#06b6d4 100%)', border: '#22d3ee', glow: 'rgba(34,211,238,0.48)', icon: '⚡', desc: 'Lưới ánh sáng Cyber Neon sắc nét cho lập trình viên.' },
  { id: 'B2', name: 'Ember Phoenix', rarity: 'Hiếm', rarityCls: 'rar-rare', unlockTierOrder: 1, cls: 'vip-bn-ember', grad: 'linear-gradient(125deg,#431407 0%,#c2410c 52%,#f59e0b 100%)', border: '#fb923c', glow: 'rgba(249,115,22,0.52)', icon: '🔥', desc: 'Ngọn lửa Phượng Hoàng bùng cháy quyết tâm.' },
  { id: 'B3', name: 'Matrix Obsidian', rarity: 'Hiếm', rarityCls: 'rar-rare', unlockTierOrder: 2, cls: 'vip-bn-matrix', grad: 'linear-gradient(125deg,#022c22 0%,#047857 52%,#10b981 100%)', border: '#34d399', glow: 'rgba(16,185,129,0.52)', icon: '💻', desc: 'Dòng mã nhị phân xanh ngọc chuẩn Hacker C++.' },
  { id: 'B4', name: 'Sakura Katana', rarity: 'Sử thi', rarityCls: 'rar-epic', unlockTierOrder: 3, cls: 'vip-bn-sakura', grad: 'linear-gradient(125deg,#4c0519 0%,#be185d 52%,#f472b6 100%)', border: '#f9a8d4', glow: 'rgba(236,72,153,0.52)', icon: '🌸', desc: 'Ánh kiếm hồng anh đào thanh thoát và sắc bén.' },
  { id: 'B5', name: 'Royal Gold Crest', rarity: 'Sử thi', rarityCls: 'rar-epic', unlockTierOrder: 4, cls: 'vip-bn-gold', grad: 'linear-gradient(125deg,#451a03 0%,#b45309 45%,#facc15 100%)', border: '#fde047', glow: 'rgba(250,204,21,0.58)', icon: '👑', desc: 'Hoàng kim vương giả toả sáng trên Chat & Bảng Vàng.' },
  { id: 'B6', name: 'Aurora Prism', rarity: 'Sử thi', rarityCls: 'rar-epic', unlockTierOrder: 5, cls: 'vip-bn-aurora', grad: 'linear-gradient(125deg,#0f172a 0%,#0d9488 38%,#6366f1 74%,#ec4899 100%)', border: '#5eead4', glow: 'rgba(20,184,166,0.56)', icon: '🌈', desc: 'Cực quang đa sắc chuyển động mượt mà.' },
  { id: 'B7', name: 'Diamond Storm', rarity: 'Huyền thoại', rarityCls: 'rar-legend', unlockTierOrder: 6, cls: 'vip-bn-diamond', grad: 'linear-gradient(125deg,#0f172a 0%,#1d4ed8 42%,#38bdf8 75%,#e0f2fe 100%)', border: '#93c5fd', glow: 'rgba(96,165,250,0.62)', icon: '💎', desc: 'Bão tinh thể kim cương lấp lánh đẳng cấp HSG Tỉnh.' },
  { id: 'B8', name: 'Crimson Dragon VOI', rarity: 'Huyền thoại', rarityCls: 'rar-legend', unlockTierOrder: 7, cls: 'vip-bn-dragon', grad: 'linear-gradient(125deg,#2a0404 0%,#991b1b 48%,#ea580c 82%,#facc15 100%)', border: '#fca5a5', glow: 'rgba(239,68,68,0.65)', icon: '🐉', desc: 'Huyết Long uy nghiêm biểu tượng đội tuyển Quốc Gia.' },
  { id: 'B9', name: 'Thunder Sovereign', rarity: 'Huyền thoại', rarityCls: 'rar-legend', unlockTierOrder: 8, cls: 'vip-bn-thunder', grad: 'linear-gradient(125deg,#1e1b4b 0%,#4338ca 48%,#0ea5e9 84%,#fef08a 100%)', border: '#fde047', glow: 'rgba(99,102,241,0.68)', icon: '⚡', desc: 'Lôi Đế thiên thanh xé gió bứt tốc BXH.' },
  { id: 'BA', name: 'Galaxy Mythic Holo', rarity: 'Thần thoại', rarityCls: 'rar-mythic', unlockTierOrder: 9, cls: 'vip-bn-galaxy', grad: 'linear-gradient(125deg,#09061a 0%,#6d28d9 32%,#06b6d4 66%,#f59e0b 100%)', border: '#fde047', glow: 'rgba(168,85,247,0.72)', icon: '🌌', desc: 'Dải ngân hà Holographic tối thượng lung linh.' },
  {
    id: 'BB', name: 'VIP Sovereign Apex', rarity: 'Thần thoại', rarityCls: 'rar-mythic', unlockTierOrder: 0,
    reqs: [
      { metric: 'totalPoints', min: 3000, label: 'Tổng điểm tích lũy', unit: 'đ' },
      { metric: 'realExamAc', min: 1, label: 'AC trong Phòng Thi Thật ×10', unit: 'bài' },
    ],
    cls: 'vip-bn-sovereign', grad: 'linear-gradient(125deg,#0b1120 0%,#7c2d12 28%,#d97706 58%,#38bdf8 85%,#a855f7 100%)', border: '#fef08a', glow: 'rgba(250,204,21,0.76)', icon: '🏆', desc: 'Banner Hoàng Kim – Ngân Hà dành cho chiến binh Phòng Thi Thật!'
  },
  // ---- 3 ANIMATED HOLOGRAPHIC SHADER BANNERS ----
  {
    id: 'BH', name: 'Cyber Neon Overdrive', rarity: 'Huyền thoại', rarityCls: 'rar-legend', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 80, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'maxStreak', min: 7, label: 'Chuỗi chăm chỉ', unit: 'ngày' },
    ],
    cls: 'vip-bn-overdrive', grad: 'linear-gradient(120deg,#050816 0%,#312e81 30%,#ec4899 65%,#06b6d4 100%)', border: '#22d3ee', glow: 'rgba(236,72,153,0.7)', icon: '⚡', desc: 'Hiệu ứng sóng Cyber Neon chuyển sắc tốc độ cao!'
  },
  {
    id: 'BI', name: 'Rainbow Hologram Prism', rarity: 'Thần thoại', rarityCls: 'rar-mythic', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 200, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'acRatePct', min: 70, minSubs: 30, label: 'Tỉ lệ AC chuẩn xác', unit: '%' },
    ],
    cls: 'vip-bn-prism', grad: 'linear-gradient(115deg,#0f172a 0%,#ec4899 25%,#f59e0b 50%,#10b981 75%,#38bdf8 100%)', border: '#fef08a', glow: 'rgba(56,189,248,0.72)', icon: '🌈', desc: 'Lớp phủ Hologram 7 sắc cầu vồng phản chiếu mượt mà như thẻ bài hiếm!'
  },
  {
    id: 'BJ', name: 'Sakura Storm Festival', rarity: 'Huyền thoại', rarityCls: 'rar-legend', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 130, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'chapters35Count', min: 3, label: 'Số chương đạt ≥ 35%', unit: 'chương' },
    ],
    cls: 'vip-bn-sakura-storm', grad: 'linear-gradient(125deg,#2a0414 0%,#9d174d 38%,#f472b6 72%,#fde047 100%)', border: '#fbcfe8', glow: 'rgba(244,114,182,0.72)', icon: '🌸', desc: 'Bão hoa Anh Đào rực rỡ ánh vàng hoàng hôn Nhật Bản!'
  },
  // ---- 5 EXCLUSIVE AI-ILLUSTRATED PANORAMIC VIP BANNERS ----
  {
    id: 'BC', name: 'Hoàng Kim Huyết Long (Tranh)', rarity: 'Thần thoại', rarityCls: 'rar-mythic', isIllustrated: true, bgImg: './assets/banners/dragon.webp', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 180, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 3, label: 'AC Phòng Thi Thật ×10', unit: 'bài' },
    ],
    cls: 'vip-bn-art vip-bn-art-dragon', grad: 'linear-gradient(95deg,rgba(15,6,6,0.88) 0%,rgba(127,29,29,0.55) 55%,rgba(15,6,6,0.28) 100%)', border: '#fb923c', glow: 'rgba(239,68,68,0.78)', icon: '🐉', desc: 'Tranh Panorama Độc Quyền: Huyết Long rực lửa lôi đình cuộn mình giữa bão tối!'
  },
  {
    id: 'BD', name: 'Lôi Long Phá Thiên (Tranh)', rarity: 'Thần thoại', rarityCls: 'rar-mythic', isIllustrated: true, bgImg: './assets/banners/draco2.webp', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 300, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'ch09Ac', min: 45, label: 'AC Chương 09 (DP)', unit: 'bài' },
      { metric: 'strictOrRealAc', min: 5, label: 'AC Thi Chặt ×4 / Thi Thật ×10', unit: 'bài' },
    ],
    cls: 'vip-bn-art vip-bn-art-dragon', grad: 'linear-gradient(95deg,rgba(12,5,5,0.9) 0%,rgba(153,27,27,0.52) 52%,rgba(12,5,5,0.22) 100%)', border: '#fde047', glow: 'rgba(249,115,22,0.8)', icon: '⚡', desc: 'Tranh Panorama Độc Quyền: Thần Long Hoàng Kim giáng sấm sét xé toạc mây đen!'
  },
  {
    id: 'BE', name: 'Thiên Hà Vô Cực Apex (Tranh)', rarity: 'Tối hậu', rarityCls: 'rar-apex', isIllustrated: true, bgImg: './assets/banners/galaxy.webp', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 500, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'eliteAcCount', min: 15, label: 'Bài AC Đỉnh cao (Rate ≥ 1750)', unit: 'bài' },
      { metric: 'totalPoints', min: 25000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    cls: 'vip-bn-art vip-bn-art-galaxy', grad: 'linear-gradient(95deg,rgba(6,5,20,0.86) 0%,rgba(76,29,149,0.46) 54%,rgba(6,5,20,0.26) 100%)', border: '#c084fc', glow: 'rgba(168,85,247,0.82)', icon: '🌌', desc: 'Tranh Panorama Độc Quyền: Đại Tinh Vân Xoáy Hoàng Kim giữa không gian vô tận!'
  },
  {
    id: 'BF', name: 'Thánh Điện Thiên Đỉnh (Tranh)', rarity: 'Tối hậu', rarityCls: 'rar-apex', isIllustrated: true, bgImg: './assets/banners/palace.webp', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 750, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'provincesCount', min: 30, label: 'Chinh phục đề Tỉnh/TP VN', unit: 'tỉnh' },
      { metric: 'chapters50Count', min: 6, label: 'Số chương đạt ≥ 50%', unit: 'chương' },
    ],
    cls: 'vip-bn-art vip-bn-art-palace', grad: 'linear-gradient(95deg,rgba(9,14,32,0.88) 0%,rgba(30,58,138,0.48) 54%,rgba(9,14,32,0.24) 100%)', border: '#67e8f9', glow: 'rgba(56,189,248,0.82)', icon: '🏛', desc: 'Tranh Panorama Độc Quyền: Cung điện hoàng kim trên biển mây ánh sáng cực quang!'
  },
  {
    id: 'BG', name: 'Long Ngai Độc Cô Chí Tôn (Tranh)', rarity: 'Độc quyền', rarityCls: 'rar-sovereign', isIllustrated: true, bgImg: './assets/banners/sovereign.webp', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 1100, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 8, label: 'AC Phòng Thi Thật ×10', unit: 'bài' },
      { metric: 'totalPoints', min: 55000, label: 'Tổng điểm tích lũy', unit: 'đ' },
    ],
    cls: 'vip-bn-art vip-bn-art-sovereign', grad: 'linear-gradient(95deg,rgba(6,10,24,0.86) 0%,rgba(120,53,15,0.42) 52%,rgba(6,10,24,0.2) 100%)', border: '#fef9c3', glow: 'rgba(250,204,21,0.9)', icon: '👑', desc: 'Tranh Panorama Chí Tôn: Ngai vàng lơ lửng giữa bầu trời sao & dải năng lượng thiên thanh!'
  },
];

export const BANNERS_MAP = new Map(COMPETITIVE_BANNERS.map(b => [b.id, b]));

// ----------------------------------------------------------------------------
//  2D. 12 ANIMATED AVATAR AURAS / VISUAL EFFECTS (HIỆU ỨNG HÀO QUANG NHÂN VẬT!)
//      Compact 2-char IDs ('E0'..'EB') pack into 5th slot of 24-char avatarColor!
// ----------------------------------------------------------------------------
export const COMPETITIVE_AURAS = [
  { id: 'E0', name: 'Tinh Khiết (Mặc định)', rarity: 'Phổ thông', rarityCls: 'rar-common', cls: '', icon: '✨', color: '#94a3b8', unlockTierOrder: 0, desc: 'Hiển thị khung bậc Rank thuần khiết không kèm vòng hào quang phụ.' },
  {
    id: 'E1', name: 'Vòng Xung Nhịp Neon', rarity: 'Hiếm', rarityCls: 'rar-rare', cls: 'es-aura-neon', icon: '💠', color: '#22d3ee', unlockTierOrder: 0,
    reqs: [{ metric: 'solvedCount', min: 20, label: 'Tổng số bài AC', unit: 'bài' }],
    desc: 'Hai vòng radar năng lượng xanh lam phát xung nhịp đồng bộ quanh chân dung.'
  },
  {
    id: 'E2', name: 'Ngọn Lửa Phượng Hoàng', rarity: 'Sử thi', rarityCls: 'rar-epic', cls: 'es-aura-flame', icon: '🔥', color: '#f97316', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 50, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'maxStreak', min: 5, label: 'Chuỗi ngày chăm chỉ', unit: 'ngày' },
    ],
    desc: 'Vòng hào quang hỏa diệm xoay tròn với các tia lửa phượng hoàng bùng cháy!'
  },
  {
    id: 'E3', name: 'Bão Sét Lôi Đình', rarity: 'Sử thi', rarityCls: 'rar-epic', cls: 'es-aura-thunder', icon: '⚡', color: '#38bdf8', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 85, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'strictOrRealAc', min: 1, label: 'AC Thi Chặt ×4 / Thi Thật ×10', unit: 'bài' },
    ],
    desc: 'Các tia hồ quang điện tích xanh vàng giật sáng liên hồi xung quanh avatar!'
  },
  {
    id: 'E4', name: 'Cánh Hoa Anh Đào Bay', rarity: 'Huyền thoại', rarityCls: 'rar-legend', cls: 'es-aura-sakura', icon: '🌸', color: '#f472b6', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 120, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'acRatePct', min: 65, minSubs: 25, label: 'Tỉ lệ AC chuẩn xác', unit: '%' },
    ],
    desc: 'Cánh hoa Anh Đào hồng rực xoay quỹ đạo uyển chuyển quanh chân dung.'
  },
  {
    id: 'E5', name: 'Tinh Thể Băng Sương', rarity: 'Huyền thoại', rarityCls: 'rar-legend', cls: 'es-aura-frost', icon: '❄️', color: '#7dd3fc', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 175, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'chapters35Count', min: 3, label: 'Số chương đạt ≥ 35%', unit: 'chương' },
    ],
    desc: 'Bốn mảnh kim cương băng giá quay ngược chiều phát sáng pha lê lạnh lùng!'
  },
  {
    id: 'E6', name: 'Hào Quang Hoàng Kim', rarity: 'Huyền thoại', rarityCls: 'rar-legend', cls: 'es-aura-solar', icon: '☀️', color: '#facc15', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 240, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 3, label: 'AC Phòng Thi Thật ×10', unit: 'bài' },
    ],
    desc: 'Vầng thái dương hoàng kim tỏa hào quang mặt trời rực rỡ vương giả!'
  },
  {
    id: 'E7', name: 'Huyết Long Cuồng Phong', rarity: 'Thần thoại', rarityCls: 'rar-mythic', cls: 'es-aura-dragon', icon: '🐉', color: '#ef4444', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 340, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'ch09Ac', min: 50, label: 'AC Chương 09 (DP)', unit: 'bài' },
    ],
    desc: 'Lốc xoáy năng lượng Huyết Long đỏ-vàng rực cháy khí phách đội tuyển Quốc Gia!'
  },
  {
    id: 'E8', name: 'Cầu Vồng Hologram Prism', rarity: 'Thần thoại', rarityCls: 'rar-mythic', cls: 'es-aura-prism', icon: '🌈', color: '#c084fc', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 480, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'provincesCount', min: 25, label: 'Chinh phục đề Tỉnh/TP VN', unit: 'tỉnh' },
    ],
    desc: 'Vòng lăng kính 7 sắc cầu vồng Holographic xoay liên tục cực kỳ bắt mắt!'
  },
  {
    id: 'E9', name: 'Vòng Xoáy Hư Không', rarity: 'Tối hậu', rarityCls: 'rar-apex', cls: 'es-aura-void', icon: '🌀', color: '#a855f7', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 680, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'eliteAcCount', min: 20, label: 'Bài AC Đỉnh cao (Rate ≥ 1750)', unit: 'bài' },
    ],
    desc: 'Vòng đĩa bồi tụ hố đen tím-lam xoay ngược chiều cùng tinh cầu quỹ đạo!'
  },
  {
    id: 'EA', name: 'Ngân Hà Thiên Thần', rarity: 'Tối hậu', rarityCls: 'rar-apex', cls: 'es-aura-celestial', icon: '🌠', color: '#67e8f9', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 950, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'realExamAc', min: 7, label: 'AC Phòng Thi Thật ×10', unit: 'bài' },
    ],
    desc: 'Hai vòng tinh tú xoay ngược chiều nhau kết hợp các vì sao 4 cánh lấp lánh!'
  },
  {
    id: 'EB', name: 'Thần Lực Tối Thượng · Apex', rarity: 'Độc quyền', rarityCls: 'rar-sovereign', cls: 'es-aura-apex', icon: '👑', color: '#fef08a', unlockTierOrder: 0,
    reqs: [
      { metric: 'solvedCount', min: 1300, label: 'Tổng số bài AC', unit: 'bài' },
      { metric: 'topRank', max: 3, label: 'Thứ hạng Bảng Vàng (Top 3)', unit: '' },
      { metric: 'realExamAc', min: 10, label: 'AC Phòng Thi Thật ×10', unit: 'bài' },
    ],
    desc: 'Siêu tân tinh đa sắc 3 tầng kết hợp tia sét hoàng kim & cổ ngữ xoay quanh nhân vật!'
  },
];

export const AURAS_MAP = new Map(COMPETITIVE_AURAS.map(a => [a.id, a]));

const LOCAL_OUTFIT_STORAGE_KEY = 'hsgoj_equipped_outfit_v1';
const LOCAL_COSMETICS_KEY = 'hsgoj_equipped_cosmetics_v2';

// Safely pack/unpack "#rrggbb|outfitId|titleId|bannerId|auraId" inside RTDB's avatarColor (max 24 chars!)
// Max length example: "#2563eb|paladin|U1|BG|EB" = 7+1+7+1+2+1+2+1+2 = 24 chars EXACTLY!
export function parseAvatarColorMeta(rawAvatarColor, seedStr = 'U') {
  const str = String(rawAvatarColor || '').trim();
  const parts = str.split('|');
  const rawColor = parts[0] || '';
  const rawOutfit = parts[1] || '';
  const rawTitle = parts[2] || '';
  const rawBanner = parts[3] || '';
  const rawAura = parts[4] || '';
  const palette = ['#2563eb', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#059669', '#4f46e5', '#0284c7'];
  let color = '';
  if (rawColor && /^#[0-9a-fA-F]{6}$/.test(rawColor)) {
    color = rawColor;
  } else {
    let h = 0;
    for (const ch of String(seedStr || 'U')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    color = palette[h % palette.length];
  }
  const outfitId = rawOutfit && OUTFITS_MAP.has(rawOutfit) ? rawOutfit : '';
  const titleId = rawTitle && TITLES_MAP.has(rawTitle) ? rawTitle : '';
  const bannerId = rawBanner && BANNERS_MAP.has(rawBanner) ? rawBanner : '';
  const auraId = rawAura && AURAS_MAP.has(rawAura) ? rawAura : '';
  return { color, outfitId, titleId, bannerId, auraId };
}

export function packAvatarColorMeta(colorHex, outfitId = '', titleId = '', bannerId = '', auraId = '') {
  const cleanHex = /^#[0-9a-fA-F]{6}$/.test(String(colorHex || '')) ? String(colorHex) : '#2563eb';
  const cleanOut = outfitId && OUTFITS_MAP.has(outfitId) ? outfitId : '';
  const cleanTitle = titleId && TITLES_MAP.has(titleId) ? titleId : '';
  const cleanBanner = bannerId && BANNERS_MAP.has(bannerId) ? bannerId : '';
  const cleanAura = auraId && AURAS_MAP.has(auraId) && auraId !== 'E0' ? auraId : '';
  if (!cleanOut && !cleanTitle && !cleanBanner && !cleanAura) return cleanHex;
  if (!cleanTitle && !cleanBanner && !cleanAura) return `${cleanHex}|${cleanOut}`.slice(0, 24);
  if (!cleanBanner && !cleanAura) return `${cleanHex}|${cleanOut}|${cleanTitle}`.slice(0, 24);
  if (!cleanAura) return `${cleanHex}|${cleanOut}|${cleanTitle}|${cleanBanner}`.slice(0, 24);
  return `${cleanHex}|${cleanOut}|${cleanTitle}|${cleanBanner}|${cleanAura}`.slice(0, 24);
}

export function getSavedLocalOutfit(username = '') {
  try {
    const raw = localStorage.getItem(LOCAL_OUTFIT_STORAGE_KEY);
    if (!raw) return '';
    const map = JSON.parse(raw);
    const id = map?.[username || '_default'] || '';
    return OUTFITS_MAP.has(id) ? id : '';
  } catch (_) {
    return '';
  }
}

export function saveLocalOutfit(username, outfitId) {
  try {
    const raw = localStorage.getItem(LOCAL_OUTFIT_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[username || '_default'] = OUTFITS_MAP.has(outfitId) ? outfitId : '';
    localStorage.setItem(LOCAL_OUTFIT_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {}
}

export function getSavedLocalCosmetics(username = '') {
  try {
    const raw = localStorage.getItem(LOCAL_COSMETICS_KEY);
    if (!raw) return { titleId: '', bannerId: '', auraId: '' };
    const map = JSON.parse(raw);
    const entry = map?.[username || '_default'] || {};
    return {
      titleId: TITLES_MAP.has(entry.titleId) ? entry.titleId : '',
      bannerId: BANNERS_MAP.has(entry.bannerId) ? entry.bannerId : '',
      auraId: AURAS_MAP.has(entry.auraId) ? entry.auraId : '',
    };
  } catch (_) {
    return { titleId: '', bannerId: '', auraId: '' };
  }
}

export function saveLocalCosmetics(username, { titleId, bannerId, auraId } = {}) {
  try {
    const raw = localStorage.getItem(LOCAL_COSMETICS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const prev = map[username || '_default'] || {};
    map[username || '_default'] = {
      titleId: titleId !== undefined ? (TITLES_MAP.has(titleId) ? titleId : '') : (prev.titleId || ''),
      bannerId: bannerId !== undefined ? (BANNERS_MAP.has(bannerId) ? bannerId : '') : (prev.bannerId || ''),
      auraId: auraId !== undefined ? (AURAS_MAP.has(auraId) ? auraId : '') : (prev.auraId || ''),
    };
    localStorage.setItem(LOCAL_COSMETICS_KEY, JSON.stringify(map));
  } catch (_) {}
}

// ----------------------------------------------------------------------------
//  2E. HARDCORE MULTI-CONDITION REQUIREMENT EVALUATOR (CHI TIẾT TỪNG TIÊU CHÍ)
// ----------------------------------------------------------------------------
export function evaluateCosmeticUnlock(item, ctx = {}) {
  if (!item) return { unlocked: false, progressPct: 0, checks: [] };
  const isAdmin = Boolean(ctx.isAdmin);
  if (item.adminOnly) {
    return {
      unlocked: isAdmin,
      progressPct: isAdmin ? 100 : 0,
      checks: [{ label: item.unlockHint || 'Độc quyền Giáo viên / Admin', currentText: isAdmin ? 'Đủ quyền' : 'Học sinh', met: isAdmin }],
    };
  }

  const tierOrder = Number(ctx.tier?.order || 0);
  const solvedCount = Number(ctx.solvedCount || 0);
  const totalPoints = Number(ctx.totalPoints || 0);
  const examPoints = Number(ctx.examPoints || 0);
  const examSolved = Number(ctx.examSolved || 0);
  const realExamAc = Number(ctx.realExamAc || 0);
  const strictOrRealAc = Number(ctx.strictOrRealAc ?? (Number(ctx.strictAc || 0) + realExamAc));
  const streak = Math.max(Number(ctx.streak || 0), Number(ctx.maxStreak || 0));
  const totalSubs = Number(ctx.totalSubs || 0);
  const acRatePct = Number(ctx.acRatePct || 0);
  const rankIndex = Number(ctx.rankIndex ?? -1);
  const rankPos = rankIndex >= 0 ? rankIndex + 1 : 0;
  const chAc = ctx.chAcMap || {};
  const metricValues = {
    solvedCount,
    totalPoints,
    examPoints,
    examSolved,
    realExamAc,
    strictOrRealAc,
    maxStreak: streak,
    acRatePct,
    provincesCount: Number(ctx.provincesCount || 0),
    hardAcCount: Number(ctx.hardAcCount || 0),
    eliteAcCount: Number(ctx.eliteAcCount || 0),
    chapters35Count: Number(ctx.chapters35Count || 0),
    chapters50Count: Number(ctx.chapters50Count || 0),
    ch03Ac: Number(chAc.CH03 || 0),
    ch08Ac: Number(chAc.CH08 || 0),
    ch09Ac: Number(chAc.CH09 || 0),
    ch10Ac: Number(chAc.CH10 || 0),
  };

  if (Array.isArray(item.reqs) && item.reqs.length > 0) {
    const checks = item.reqs.map(r => {
      if (r.metric === 'topRank') {
        const met = rankPos > 0 && rankPos <= r.max;
        return {
          label: r.label,
          currentText: rankPos > 0 ? `#${rankPos} / Top ${r.max}` : `Chưa có / Top ${r.max}`,
          ratio: met ? 1 : (rankPos > 0 ? Math.max(0.08, Math.min(0.92, r.max / rankPos)) : 0),
          met,
        };
      }
      if (r.metric === 'acRatePct') {
        const subsOk = !r.minSubs || totalSubs >= r.minSubs;
        const met = subsOk && acRatePct >= r.min;
        const ratio = subsOk ? Math.min(1, acRatePct / Math.max(1, r.min)) : Math.min(0.65, totalSubs / Math.max(1, r.minSubs));
        return {
          label: r.label,
          currentText: `${acRatePct}% / ${r.min}%${r.minSubs ? ` (${totalSubs}/${r.minSubs} nộp)` : ''}`,
          ratio,
          met,
        };
      }
      const cur = Number(metricValues[r.metric] || 0);
      const met = cur >= r.min;
      const fmtCur = r.min >= 1000 ? cur.toLocaleString('vi-VN') : String(cur);
      const fmtMin = r.min >= 1000 ? r.min.toLocaleString('vi-VN') : String(r.min);
      return {
        label: r.label,
        currentText: `${fmtCur} / ${fmtMin}${r.unit ? ` ${r.unit}` : ''}`,
        ratio: Math.min(1, cur / Math.max(1, r.min)),
        met,
      };
    });
    const allMet = checks.every(c => c.met);
    const avgRatio = checks.reduce((s, c) => s + (c.met ? 1 : (c.ratio || 0)), 0) / checks.length;
    return {
      unlocked: isAdmin || allMet,
      actuallyMet: allMet,
      progressPct: isAdmin ? 100 : Math.round(avgRatio * 100),
      checks,
    };
  }

  const reqOrd = Number(item.unlockTierOrder || 0);
  const reqTier = COMPETITIVE_TIERS[reqOrd];
  const met = tierOrder >= reqOrd;
  if (reqOrd === 0) {
    return { unlocked: true, actuallyMet: true, progressPct: 100, checks: [] };
  }
  const pctPts = Math.min(1, totalPoints / Math.max(1, reqTier?.minPts || 1));
  const pctAc = Math.min(1, solvedCount / Math.max(1, reqTier?.minSolved || 1));
  return {
    unlocked: isAdmin || met,
    actuallyMet: met,
    progressPct: isAdmin || met ? 100 : Math.round(Math.max(pctPts, pctAc) * 100),
    checks: [{
      label: `Đạt bậc ${reqTier?.name || ''}`,
      currentText: `${totalPoints.toLocaleString('vi-VN')}/${(reqTier?.minPts || 0).toLocaleString('vi-VN')}đ hoặc ${solvedCount}/${reqTier?.minSolved || 0} AC`,
      ratio: Math.max(pctPts, pctAc),
      met,
    }],
  };
}

export function isOutfitUnlockedForUser(outfitObj, ctx = {}) {
  return evaluateCosmeticUnlock(outfitObj, ctx).unlocked;
}

export function isTitleUnlockedForUser(titleObj, ctx = {}) {
  return evaluateCosmeticUnlock(titleObj, ctx).unlocked;
}

export function isBannerUnlockedForUser(bannerObj, ctx = {}) {
  return evaluateCosmeticUnlock(bannerObj, ctx).unlocked;
}

export function isAuraUnlockedForUser(auraObj, ctx = {}) {
  return evaluateCosmeticUnlock(auraObj, ctx).unlocked;
}

export function resolveUserTitle(userObj, tier, { isAdmin = false } = {}) {
  const parsed = parseAvatarColorMeta(userObj?.avatarColor, userObj?.username);
  if (parsed.titleId && TITLES_MAP.has(parsed.titleId)) {
    return TITLES_MAP.get(parsed.titleId);
  }
  if (isAdmin || userObj?.role === 'admin') {
    return TITLES_MAP.get('TZ');
  }
  const tierOrder = Math.min(13, Math.max(0, Number(tier?.order || 0)));
  const tierCodeMap = ['T0', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'TA', 'TB', 'U0', 'U1'];
  return TITLES_MAP.get(tierCodeMap[tierOrder] || 'T0') || COMPETITIVE_TITLES[0];
}

export function resolveUserBanner(userObj, tier, { isAdmin = false } = {}) {
  const parsed = parseAvatarColorMeta(userObj?.avatarColor, userObj?.username);
  if (parsed.bannerId && BANNERS_MAP.has(parsed.bannerId)) {
    return BANNERS_MAP.get(parsed.bannerId);
  }
  if (isAdmin || userObj?.role === 'admin') {
    return BANNERS_MAP.get('BG');
  }
  const tierOrder = Math.min(13, Math.max(0, Number(tier?.order || 0)));
  if (tierOrder >= 13) return BANNERS_MAP.get('BG');
  if (tierOrder >= 12) return BANNERS_MAP.get('BF');
  if (tierOrder >= 11) return BANNERS_MAP.get('BE');
  const defaultCode = tierOrder <= 9 ? `B${Math.min(tierOrder, 9)}` : 'BA';
  return BANNERS_MAP.get(defaultCode) || COMPETITIVE_BANNERS[0];
}

export function resolveUserAura(userObj, tier, { isAdmin = false } = {}) {
  const parsed = parseAvatarColorMeta(userObj?.avatarColor, userObj?.username);
  if (parsed.auraId && AURAS_MAP.has(parsed.auraId)) {
    return AURAS_MAP.get(parsed.auraId);
  }
  const localCos = getSavedLocalCosmetics(userObj?.username);
  if (localCos.auraId && AURAS_MAP.has(localCos.auraId)) {
    return AURAS_MAP.get(localCos.auraId);
  }
  if (isAdmin || userObj?.role === 'admin') return AURAS_MAP.get('EB');
  const tierOrder = Number(tier?.order || 0);
  if (tierOrder >= 13) return AURAS_MAP.get('EB');
  if (tierOrder >= 12) return AURAS_MAP.get('EA');
  if (tierOrder >= 11) return AURAS_MAP.get('E9');
  if (tierOrder >= 10) return AURAS_MAP.get('E8');
  if (tierOrder >= 9) return AURAS_MAP.get('E7');
  if (tierOrder >= 7) return AURAS_MAP.get('E5');
  return AURAS_MAP.get('E0');
}

export function buildBannerStyleAttr(bannerObj) {
  if (!bannerObj) return '';
  if (bannerObj.bgImg) {
    return `background:${bannerObj.grad}, url('${bannerObj.bgImg}') center/cover no-repeat;border-color:${bannerObj.border};box-shadow:0 12px 30px -10px ${bannerObj.glow};`;
  }
  return `background:${bannerObj.grad};border-color:${bannerObj.border};box-shadow:0 10px 26px -10px ${bannerObj.glow};`;
}

export function renderVipTitlePillHtml(titleOrUser, tier = null, { compact = false, isAdmin = false } = {}) {
  const t = titleOrUser && titleOrUser.bg
    ? titleOrUser
    : resolveUserTitle(titleOrUser, tier || getCompetitiveTier(titleOrUser?.totalPoints, titleOrUser?.solvedCount), { isAdmin });
  if (!t) return '';
  return `
    <span class="vip-title-pill ${t.rarityCls} ${t.fxCls || ''}${compact ? ' is-compact' : ''}"
      style="--vt-bg:${t.bg};--vt-bd:${t.border};--vt-fg:${t.color};"
      title="${esc(t.name)} (${esc(t.rarity)}) — ${esc(t.desc)}">
      <span class="vip-tp-sheen" aria-hidden="true"></span>
      <span class="vip-tp-ico">${t.icon}</span>
      <span class="vip-tp-txt">${esc(compact ? t.short : t.name)}</span>
    </span>`;
}

export function resolveUserOutfitId(userObj, tier) {
  const parsed = parseAvatarColorMeta(userObj?.avatarColor, userObj?.username);
  if (parsed.outfitId && OUTFITS_MAP.has(parsed.outfitId)) {
    return parsed.outfitId;
  }
  if (userObj?.outfitId && OUTFITS_MAP.has(userObj.outfitId)) {
    return userObj.outfitId;
  }
  const localO = getSavedLocalOutfit(userObj?.username);
  if (localO && OUTFITS_MAP.has(localO)) {
    return localO;
  }
  return tier.defaultOutfit || 'hoodie';
}

// ----------------------------------------------------------------------------
//  3. ULTRA-DETAILED HANDCRAFTED SVG RANK CRESTS (12 TIERS)
// ----------------------------------------------------------------------------
export function renderRankCrestSvg(tierOrId, size = 48, extraCls = '') {
  const tier = typeof tierOrId === 'string'
    ? (COMPETITIVE_TIERS.find(t => t.id === tierOrId) || COMPETITIVE_TIERS[0])
    : (tierOrId || COMPETITIVE_TIERS[0]);
  const p = nextSvgPrefix('cr');

  let inner = '';
  switch (tier.id) {
    case 'iron':
      inner = `
        <defs>
          <linearGradient id="${p}m" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#cbd5e1"/>
            <stop offset="45%" stop-color="#64748b"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
          <linearGradient id="${p}i" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#475569"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="${p}g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e2e8f0"/>
            <stop offset="100%" stop-color="#64748b"/>
          </linearGradient>
        </defs>
        <!-- Outer Iron Rivet Frame -->
        <polygon points="60,12 96,28 96,72 60,108 24,72 24,28" fill="url(#${p}m)" stroke="#e2e8f0" stroke-width="2.2"/>
        <polygon points="60,20 88,33 88,68 60,98 32,68 32,33" fill="url(#${p}i)" stroke="#94a3b8" stroke-width="1.4"/>
        <!-- Forged Bevel Lines -->
        <path d="M60,20 L60,98 M32,50 L88,50" stroke="#94a3b8" stroke-opacity="0.28" stroke-width="1.2"/>
        <!-- Side Metal Brackets -->
        <path d="M18,44 L26,38 L26,64 L18,58 Z M102,44 L94,38 L94,64 L102,58 Z" fill="url(#${p}m)" stroke="#cbd5e1" stroke-width="1.2"/>
        <!-- Central Steel Chevron Emblem -->
        <path d="M43,45 L60,34 L77,45 L77,55 L60,44 L43,55 Z" fill="url(#${p}g)" stroke="#0f172a" stroke-width="1"/>
        <polygon points="60,50 71,62 60,78 49,62" fill="#94a3b8" stroke="#f8fafc" stroke-width="1.5"/>
        <polygon points="60,54 67,62 60,73 53,62" fill="#334155"/>
        <!-- Corner Rivets -->
        <circle cx="60" cy="17" r="2.2" fill="#f1f5f9"/>
        <circle cx="31" cy="31" r="2" fill="#cbd5e1"/>
        <circle cx="89" cy="31" r="2" fill="#cbd5e1"/>
        <circle cx="60" cy="102" r="2.2" fill="#cbd5e1"/>`;
      break;

    case 'bronze':
      inner = `
        <defs>
          <linearGradient id="${p}b" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde68a"/>
            <stop offset="40%" stop-color="#d97706"/>
            <stop offset="85%" stop-color="#92400e"/>
            <stop offset="100%" stop-color="#451a03"/>
          </linearGradient>
          <linearGradient id="${p}c" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#78350f"/>
            <stop offset="100%" stop-color="#271003"/>
          </linearGradient>
          <linearGradient id="${p}gem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
        </defs>
        <!-- Crossed Bronze Blades Behind Shield -->
        <path d="M20,22 L30,18 L98,90 L92,98 L20,22 Z" fill="url(#${p}b)" stroke="#fef3c7" stroke-width="1"/>
        <path d="M100,22 L90,18 L22,90 L28,98 L100,22 Z" fill="url(#${p}b)" stroke="#fef3c7" stroke-width="1"/>
        <!-- Bronze Side Wings -->
        <path d="M14,42 L28,34 L28,68 L17,60 L22,52 Z" fill="url(#${p}b)" stroke="#fde68a" stroke-width="1.2"/>
        <path d="M106,42 L92,34 L92,68 L103,60 L98,52 Z" fill="url(#${p}b)" stroke="#fde68a" stroke-width="1.2"/>
        <!-- Main Kite Shield -->
        <path d="M60,12 L94,25 L90,72 L60,108 L30,72 L26,25 Z" fill="url(#${p}b)" stroke="#fef3c7" stroke-width="2.2"/>
        <path d="M60,20 L86,31 L83,68 L60,97 L37,68 L34,31 Z" fill="url(#${p}c)" stroke="#f59e0b" stroke-width="1.5"/>
        <!-- Engraved Double Chevron -->
        <path d="M41,42 L60,30 L79,42 L79,50 L60,39 L41,50 Z" fill="url(#${p}gem)"/>
        <path d="M44,54 L60,44 L76,54 L76,61 L60,51 L44,61 Z" fill="url(#${p}b)" opacity="0.9"/>
        <!-- Amber Core Crystal -->
        <polygon points="60,58 72,70 60,88 48,70" fill="url(#${p}gem)" stroke="#fffbeb" stroke-width="1.6"/>
        <polygon points="60,58 72,70 60,74" fill="#fef9c3" opacity="0.65"/>
        <polygon points="60,74 48,70 60,88" fill="#92400e" opacity="0.65"/>`;
      break;

    case 'copper':
      inner = `
        <defs>
          <linearGradient id="${p}cp" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fed7aa"/>
            <stop offset="35%" stop-color="#f97316"/>
            <stop offset="75%" stop-color="#c2410c"/>
            <stop offset="100%" stop-color="#431407"/>
          </linearGradient>
          <linearGradient id="${p}in" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7c2d12"/>
            <stop offset="100%" stop-color="#1f0a03"/>
          </linearGradient>
          <linearGradient id="${p}fl" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fff7ed"/>
            <stop offset="40%" stop-color="#fb923c"/>
            <stop offset="100%" stop-color="#dc2626"/>
          </linearGradient>
        </defs>
        <!-- Twin Forge Side Spikes -->
        <path d="M10,36 L30,28 L30,54 L14,49 Z M14,56 L30,52 L31,74 L18,68 Z" fill="url(#${p}cp)" stroke="#ffedd5" stroke-width="1.2"/>
        <path d="M110,36 L90,28 L90,54 L106,49 Z M106,56 L90,52 L89,74 L102,68 Z" fill="url(#${p}cp)" stroke="#ffedd5" stroke-width="1.2"/>
        <!-- Top Anvil Crest -->
        <polygon points="60,6 70,21 50,21" fill="url(#${p}fl)" stroke="#ffedd5" stroke-width="1.2"/>
        <!-- Burnished Copper Shield -->
        <path d="M60,14 L94,27 L89,74 L60,109 L31,74 L26,27 Z" fill="url(#${p}cp)" stroke="#ffedd5" stroke-width="2.2"/>
        <path d="M60,22 L85,32 L81,69 L60,97 L39,69 L35,32 Z" fill="url(#${p}in)" stroke="#fb923c" stroke-width="1.5"/>
        <!-- Forged Flame Ribbons -->
        <path d="M40,42 L60,31 L80,42 L76,49 L60,40 L44,49 Z" fill="url(#${p}fl)"/>
        <!-- Ember Garnet Core -->
        <polygon points="60,44 75,61 60,86 45,61" fill="url(#${p}fl)" stroke="#fff7ed" stroke-width="1.7"/>
        <polygon points="60,44 75,61 60,62" fill="#ffffff" opacity="0.5"/>
        <polygon points="60,54 66,62 60,72 54,62" fill="#fef08a" opacity="0.9"/>`;
      break;

    case 'silver':
      inner = `
        <defs>
          <linearGradient id="${p}s" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="35%" stop-color="#cbd5e1"/>
            <stop offset="75%" stop-color="#64748b"/>
            <stop offset="100%" stop-color="#1e293b"/>
          </linearGradient>
          <linearGradient id="${p}in" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e293b"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="${p}ice" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e0f2fe"/>
            <stop offset="45%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0369a1"/>
          </linearGradient>
        </defs>
        <!-- Twin Swept Silver Wings -->
        <path d="M6,34 L30,26 L30,52 L14,48 Z M10,52 L29,48 L29,72 L16,66 Z" fill="url(#${p}s)" stroke="#f8fafc" stroke-width="1.2"/>
        <path d="M114,34 L90,26 L90,52 L106,48 Z M110,52 L91,48 L91,72 L104,66 Z" fill="url(#${p}s)" stroke="#f8fafc" stroke-width="1.2"/>
        <!-- Top Knight Crown Spike -->
        <polygon points="60,5 68,20 52,20" fill="url(#${p}ice)" stroke="#ffffff" stroke-width="1.2"/>
        <!-- Silver Heater Shield -->
        <path d="M60,15 L93,26 L88,74 L60,109 L32,74 L27,26 Z" fill="url(#${p}s)" stroke="#ffffff" stroke-width="2.2"/>
        <path d="M60,23 L84,32 L80,70 L60,97 L40,70 L36,32 Z" fill="url(#${p}in)" stroke="#38bdf8" stroke-width="1.5"/>
        <!-- Heraldic Filigree -->
        <path d="M39,38 L60,28 L81,38 M42,68 L60,88 L78,68" fill="none" stroke="#94a3b8" stroke-width="1.6"/>
        <!-- Faceted Ice-Sapphire Core -->
        <polygon points="60,36 76,56 60,82 44,56" fill="url(#${p}ice)" stroke="#ffffff" stroke-width="1.8"/>
        <polygon points="60,36 76,56 60,56" fill="#ffffff" opacity="0.5"/>
        <polygon points="60,56 76,56 60,82" fill="#0284c7" opacity="0.65"/>
        <polygon points="60,45 67,56 60,68 53,56" fill="#e0f2fe" opacity="0.85"/>`;
      break;

    case 'gold':
      inner = `
        <defs>
          <linearGradient id="${p}au" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef9c3"/>
            <stop offset="32%" stop-color="#facc15"/>
            <stop offset="70%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#78350f"/>
          </linearGradient>
          <linearGradient id="${p}bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#451a03"/>
            <stop offset="100%" stop-color="#1c0a00"/>
          </linearGradient>
          <linearGradient id="${p}sun" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="35%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#ea580c"/>
          </linearGradient>
        </defs>
        <!-- Layered Imperial Golden Wings -->
        <path d="M4,28 L31,22 L33,44 L12,42 Z M8,45 L32,43 L32,62 L14,58 Z M14,62 L32,61 L34,78 L20,73 Z" fill="url(#${p}au)" stroke="#fef9c3" stroke-width="1.1"/>
        <path d="M116,28 L89,22 L87,44 L108,42 Z M112,45 L88,43 L88,62 L106,58 Z M106,62 L88,61 L86,78 L100,73 Z" fill="url(#${p}au)" stroke="#fef9c3" stroke-width="1.1"/>
        <!-- 3-Point Royal Coronet -->
        <path d="M41,22 L47,8 L55,17 L60,4 L65,17 L73,8 L79,22 Z" fill="url(#${p}au)" stroke="#fef9c3" stroke-width="1.3"/>
        <!-- Main Royal Shield -->
        <path d="M60,18 L92,28 L87,76 L60,111 L33,76 L28,28 Z" fill="url(#${p}au)" stroke="#fef9c3" stroke-width="2.2"/>
        <path d="M60,26 L83,34 L79,72 L60,99 L41,72 L37,34 Z" fill="url(#${p}bg)" stroke="#facc15" stroke-width="1.6"/>
        <!-- Golden Laurel Arcs -->
        <path d="M42,46 Q41,72 56,88 M78,46 Q79,72 64,88" fill="none" stroke="#fde047" stroke-width="2.2" stroke-dasharray="4 3"/>
        <!-- Sun Topaz Core -->
        <polygon points="60,34 77,55 60,84 43,55" fill="url(#${p}sun)" stroke="#ffffff" stroke-width="1.8"/>
        <polygon points="60,34 77,55 60,57" fill="#ffffff" opacity="0.55"/>
        <polygon points="60,57 43,55 60,84" fill="#b45309" opacity="0.5"/>
        <!-- Star Gleam -->
        <path d="M60,45 L63,53 L71,55 L63,58 L60,66 L57,58 L49,55 L57,53 Z" fill="#ffffff"/>`;
      break;

    case 'platinum':
      inner = `
        <defs>
          <linearGradient id="${p}pt" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f0fdfa"/>
            <stop offset="35%" stop-color="#5eead4"/>
            <stop offset="70%" stop-color="#0d9488"/>
            <stop offset="100%" stop-color="#134e4a"/>
          </linearGradient>
          <linearGradient id="${p}dk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#042f2e"/>
            <stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
          <linearGradient id="${p}cy" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ecfeff"/>
            <stop offset="45%" stop-color="#22d3ee"/>
            <stop offset="100%" stop-color="#0e7490"/>
          </linearGradient>
        </defs>
        <!-- Razor Plasma Wing Fins -->
        <path d="M3,24 L32,20 L35,38 L10,38 Z M6,42 L33,40 L34,56 L13,54 Z M12,59 L33,58 L35,75 L20,72 Z" fill="url(#${p}pt)" stroke="#ccfbf1" stroke-width="1.2"/>
        <path d="M117,24 L88,20 L85,38 L110,38 Z M114,42 L87,40 L86,56 L107,54 Z M108,59 L87,58 L85,75 L100,72 Z" fill="url(#${p}pt)" stroke="#ccfbf1" stroke-width="1.2"/>
        <!-- Top Hex Tech Fin -->
        <polygon points="60,3 70,18 60,24 50,18" fill="url(#${p}cy)" stroke="#ffffff" stroke-width="1.4"/>
        <path d="M36,22 L46,11 L52,21 M84,22 L74,11 L68,21" fill="url(#${p}pt)" stroke="#ccfbf1" stroke-width="1.1"/>
        <!-- Angular Hex-Shield -->
        <polygon points="60,16 93,28 89,76 60,113 31,76 27,28" fill="url(#${p}pt)" stroke="#f0fdfa" stroke-width="2.2"/>
        <polygon points="60,24 84,34 81,72 60,100 39,72 36,34" fill="url(#${p}dk)" stroke="#2dd4bf" stroke-width="1.6"/>
        <!-- Circuit Geometry Lines -->
        <path d="M40,42 L49,47 L49,68 L60,76 L71,68 L71,47 L80,42" fill="none" stroke="#5eead4" stroke-width="1.5" opacity="0.7"/>
        <!-- Hexagonal Emerald-Cyan Prism Core -->
        <polygon points="60,34 77,45 77,67 60,82 43,67 43,45" fill="url(#${p}cy)" stroke="#ffffff" stroke-width="1.8"/>
        <polygon points="60,34 77,45 60,56 43,45" fill="#ffffff" opacity="0.45"/>
        <polygon points="60,56 77,45 77,67 60,82" fill="#0891b2" opacity="0.6"/>
        <polygon points="60,46 68,56 60,67 52,56" fill="#f0fdfa"/>`;
      break;

    case 'emerald':
      inner = `
        <defs>
          <linearGradient id="${p}em" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#d1fae5"/>
            <stop offset="32%" stop-color="#10b981"/>
            <stop offset="70%" stop-color="#047857"/>
            <stop offset="100%" stop-color="#022c22"/>
          </linearGradient>
          <linearGradient id="${p}au" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="50%" stop-color="#eab308"/>
            <stop offset="100%" stop-color="#854d0e"/>
          </linearGradient>
          <linearGradient id="${p}gem" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="30%" stop-color="#6ee7b7"/>
            <stop offset="70%" stop-color="#059669"/>
            <stop offset="100%" stop-color="#064e3b"/>
          </linearGradient>
        </defs>
        <!-- Twin Emerald Blade Wings -->
        <path d="M2,20 L33,21 L35,37 L9,34 Z M5,39 L33,39 L35,55 L12,52 Z M11,57 L34,56 L36,72 L18,70 Z" fill="url(#${p}em)" stroke="#a7f3d0" stroke-width="1.2"/>
        <path d="M118,20 L87,21 L85,37 L111,34 Z M115,39 L87,39 L85,55 L108,52 Z M109,57 L86,56 L84,72 L102,70 Z" fill="url(#${p}em)" stroke="#a7f3d0" stroke-width="1.2"/>
        <!-- Leaf-Gold Diadem Crown -->
        <path d="M36,22 L45,7 L54,16 L60,3 L66,16 L75,7 L84,22 Z" fill="url(#${p}au)" stroke="#ecfdf5" stroke-width="1.2"/>
        <!-- Faceted Emerald-Gold Shield -->
        <polygon points="60,16 94,29 88,77 60,113 32,77 26,29" fill="url(#${p}em)" stroke="#d1fae5" stroke-width="2.2"/>
        <polygon points="60,24 85,35 80,73 60,101 40,73 35,35" fill="#022c22" stroke="#34d399" stroke-width="1.6"/>
        <!-- Twin Crossed Gold Filigree -->
        <path d="M40,42 L60,30 L80,42 M42,72 L60,92 L78,72" fill="none" stroke="#fde047" stroke-width="1.8"/>
        <!-- Octagonal Emerald Jewel -->
        <polygon points="52,35 68,35 78,48 78,65 68,81 52,81 42,65 42,48" fill="url(#${p}gem)" stroke="#ffffff" stroke-width="1.8"/>
        <polygon points="55,44 65,44 70,56 65,71 55,71 50,56" fill="#a7f3d0" opacity="0.65"/>
        <path d="M60,46 L63,54 L71,57 L63,60 L60,68 L57,60 L49,57 L57,54 Z" fill="#ffffff"/>`;
      break;

    case 'diamond':
      inner = `
        <defs>
          <linearGradient id="${p}dm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#e0e7ff"/>
            <stop offset="30%" stop-color="#60a5fa"/>
            <stop offset="65%" stop-color="#4f46e5"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </linearGradient>
          <linearGradient id="${p}gl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#172554"/>
            <stop offset="100%" stop-color="#090d24"/>
          </linearGradient>
          <linearGradient id="${p}cr" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="32%" stop-color="#7dd3fc"/>
            <stop offset="68%" stop-color="#818cf8"/>
            <stop offset="100%" stop-color="#312e81"/>
          </linearGradient>
        </defs>
        <!-- Celestial Halo Ring -->
        <circle cx="60" cy="58" r="46" fill="none" stroke="#60a5fa" stroke-opacity="0.35" stroke-width="1.6" stroke-dasharray="6 4"/>
        <!-- Archangel Crystal Wings -->
        <path d="M2,18 L34,20 L36,36 L10,33 Z M5,37 L34,37 L35,53 L12,50 Z M10,55 L34,54 L36,70 L18,68 Z M18,72 L36,71 L40,86 L26,84 Z" fill="url(#${p}dm)" stroke="#dbeafe" stroke-width="1.1"/>
        <path d="M118,18 L86,20 L84,36 L110,33 Z M115,37 L86,37 L85,53 L108,50 Z M110,55 L86,54 L84,70 L102,68 Z M102,72 L84,71 L80,86 L94,84 Z" fill="url(#${p}dm)" stroke="#dbeafe" stroke-width="1.1"/>
        <!-- Star Crystal Crown -->
        <path d="M36,22 L44,7 L53,16 L60,2 L67,16 L76,7 L84,22 Z" fill="url(#${p}cr)" stroke="#ffffff" stroke-width="1.3"/>
        <!-- Faceted Diamond Shield -->
        <polygon points="60,16 94,30 88,78 60,114 32,78 26,30" fill="url(#${p}dm)" stroke="#ffffff" stroke-width="2.2"/>
        <polygon points="60,24 85,35 80,74 60,102 40,74 35,35" fill="url(#${p}gl)" stroke="#93c5fd" stroke-width="1.6"/>
        <!-- Floating Shard Accents -->
        <polygon points="22,12 27,18 22,23 17,18" fill="#bae6fd"/>
        <polygon points="98,12 103,18 98,23 93,18" fill="#bae6fd"/>
        <!-- Giant Multi-Faceted Diamond Core -->
        <polygon points="60,31 80,53 60,88 40,53" fill="url(#${p}cr)" stroke="#ffffff" stroke-width="2"/>
        <polygon points="60,31 80,53 60,55" fill="#ffffff" opacity="0.65"/>
        <polygon points="60,31 40,53 60,55" fill="#bae6fd" opacity="0.5"/>
        <polygon points="60,55 80,53 60,88" fill="#3730a3" opacity="0.55"/>
        <path d="M60,42 L64,52 L74,55 L64,58 L60,69 L56,58 L46,55 L56,52 Z" fill="#ffffff"/>`;
      break;

    case 'master':
      inner = `
        <defs>
          <linearGradient id="${p}ms" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fbcfe8"/>
            <stop offset="28%" stop-color="#ec4899"/>
            <stop offset="65%" stop-color="#9333ea"/>
            <stop offset="100%" stop-color="#3b0764"/>
          </linearGradient>
          <linearGradient id="${p}au" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <linearGradient id="${p}core" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="35%" stop-color="#f472b6"/>
            <stop offset="100%" stop-color="#be123c"/>
          </linearGradient>
        </defs>
        <!-- Blazing Aura Ring -->
        <circle cx="60" cy="58" r="49" fill="none" stroke="#ec4899" stroke-opacity="0.4" stroke-width="2" stroke-dasharray="10 4"/>
        <!-- Phoenix War Wings (Crimson + Gold Tips) -->
        <path d="M1,14 L35,22 L37,37 L8,31 Z M3,34 L35,38 L36,53 L10,49 Z M8,53 L35,55 L36,70 L16,68 Z M16,72 L37,72 L42,88 L26,86 Z" fill="url(#${p}ms)" stroke="#fde047" stroke-width="1.2"/>
        <path d="M119,14 L85,22 L83,37 L112,31 Z M117,34 L85,38 L84,53 L110,49 Z M112,53 L85,55 L84,70 L104,68 Z M104,72 L83,72 L78,88 L94,86 Z" fill="url(#${p}ms)" stroke="#fde047" stroke-width="1.2"/>
        <!-- 5-Spire Imperial Crown -->
        <path d="M31,24 L37,7 L47,16 L54,5 L60,1 L66,5 L73,16 L83,7 L89,24 Z" fill="url(#${p}au)" stroke="#fffbeb" stroke-width="1.3"/>
        <circle cx="60" cy="14" r="3.5" fill="#f43f5e" stroke="#ffffff" stroke-width="1"/>
        <!-- Royal Amethyst-Gold Shield -->
        <path d="M60,18 L95,29 L89,79 L60,115 L31,79 L25,29 Z" fill="url(#${p}au)" stroke="#fef9c3" stroke-width="2.2"/>
        <path d="M60,24 L88,34 L83,76 L60,106 L37,76 L32,34 Z" fill="#2e1065" stroke="#f472b6" stroke-width="1.8"/>
        <!-- Crimson Dragon Filigree -->
        <path d="M36,44 Q60,30 84,44 M38,72 Q60,94 82,72" fill="none" stroke="#facc15" stroke-width="2"/>
        <!-- Glowing Plasma Ruby Core -->
        <polygon points="60,33 80,55 60,89 40,55" fill="url(#${p}core)" stroke="#fef08a" stroke-width="2"/>
        <polygon points="60,33 80,55 60,57" fill="#ffffff" opacity="0.55"/>
        <path d="M60,43 L65,53 L75,56 L65,60 L60,72 L55,60 L45,56 L55,53 Z" fill="#ffffff"/>
        <!-- Orbiting Sparks -->
        <circle cx="16" cy="12" r="2.6" fill="#fde047"/>
        <circle cx="104" cy="12" r="2.6" fill="#fde047"/>
        <circle cx="60" cy="115" r="2.5" fill="#f472b6"/>`;
      break;

    case 'grandmaster':
      inner = `
        <defs>
          <linearGradient id="${p}gm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="28%" stop-color="#ef4444"/>
            <stop offset="68%" stop-color="#991b1b"/>
            <stop offset="100%" stop-color="#450a0a"/>
          </linearGradient>
          <linearGradient id="${p}au" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="35%" stop-color="#fde047"/>
            <stop offset="75%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#78350f"/>
          </linearGradient>
          <linearGradient id="${p}rb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff1f2"/>
            <stop offset="30%" stop-color="#f43f5e"/>
            <stop offset="75%" stop-color="#b91c1c"/>
            <stop offset="100%" stop-color="#450a0a"/>
          </linearGradient>
        </defs>
        <!-- Blazing Dragon Ring -->
        <circle cx="60" cy="58" r="51" fill="none" stroke="#f59e0b" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="11 4"/>
        <!-- Crimson Dragon Wings -->
        <path d="M1,12 L36,21 L38,37 L7,29 Z M2,32 L36,37 L37,52 L9,48 Z M7,52 L36,54 L38,69 L15,67 Z M15,71 L38,71 L43,88 L25,86 Z" fill="url(#${p}gm)" stroke="#fde047" stroke-width="1.3"/>
        <path d="M119,12 L84,21 L82,37 L113,29 Z M118,32 L84,37 L83,52 L111,48 Z M113,52 L84,54 L82,69 L105,67 Z M105,71 L82,71 L77,88 L95,86 Z" fill="url(#${p}gm)" stroke="#fde047" stroke-width="1.3"/>
        <!-- Dragon Horn Grandmaster Crown -->
        <path d="M29,24 L36,4 L47,16 L54,4 L60,0 L66,4 L73,16 L84,4 L91,24 Z" fill="url(#${p}au)" stroke="#ffffff" stroke-width="1.4"/>
        <polygon points="60,5 66,15 60,23 54,15" fill="#ef4444" stroke="#fef08a" stroke-width="1.2"/>
        <!-- Molten Obsidian-Gold Shield -->
        <path d="M60,18 L96,29 L90,80 L60,116 L30,80 L24,29 Z" fill="url(#${p}au)" stroke="#ffffff" stroke-width="2.3"/>
        <path d="M60,25 L88,35 L83,76 L60,106 L37,76 L32,35 Z" fill="#1c0606" stroke="#ef4444" stroke-width="1.9"/>
        <!-- Twin Golden Crossed Blades inside -->
        <path d="M38,40 L82,78 M82,40 L38,78" stroke="#facc15" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>
        <!-- Blood-Ruby Core -->
        <polygon points="60,31 81,55 60,91 39,55" fill="url(#${p}rb)" stroke="#fef08a" stroke-width="2.2"/>
        <polygon points="60,31 81,55 60,57" fill="#ffffff" opacity="0.58"/>
        <path d="M60,41 L65,53 L77,56 L65,60 L60,73 L55,60 L43,56 L55,53 Z" fill="#fef08a"/>
        <circle cx="17" cy="11" r="2.6" fill="#ef4444"/>
        <circle cx="103" cy="11" r="2.6" fill="#ef4444"/>`;
      break;

    case 'mythic':
      inner = `
        <defs>
          <linearGradient id="${p}cos" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="25%" stop-color="#f472b6"/>
            <stop offset="55%" stop-color="#8b5cf6"/>
            <stop offset="82%" stop-color="#22d3ee"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </linearGradient>
          <linearGradient id="${p}au" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="30%" stop-color="#fef08a"/>
            <stop offset="68%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#a855f7"/>
          </linearGradient>
          <radialGradient id="${p}neb" cx="50%" cy="50%" r="52%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
            <stop offset="35%" stop-color="#c084fc" stop-opacity="0.42"/>
            <stop offset="70%" stop-color="#22d3ee" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <!-- Cosmic Nebula Aura & Dual Orbit Rings -->
        <circle cx="60" cy="58" r="57" fill="url(#${p}neb)"/>
        <circle cx="60" cy="58" r="53" fill="none" stroke="url(#${p}au)" stroke-width="1.8" stroke-dasharray="14 4 3 4"/>
        <ellipse cx="60" cy="58" rx="56" ry="18" transform="rotate(-18 60 58)" fill="none" stroke="#67e8f9" stroke-opacity="0.55" stroke-width="1.4"/>
        <ellipse cx="60" cy="58" rx="56" ry="18" transform="rotate(18 60 58)" fill="none" stroke="#f472b6" stroke-opacity="0.55" stroke-width="1.4"/>
        <!-- Six-Plume Astral Seraph Wings -->
        <path d="M1,8 L36,20 L38,35 L6,26 Z M1,28 L36,35 L37,50 L8,45 Z M5,48 L36,52 L38,67 L13,64 Z M13,68 L38,69 L44,87 L24,85 Z" fill="url(#${p}cos)" stroke="#ffffff" stroke-width="1.2"/>
        <path d="M119,8 L84,20 L82,35 L114,26 Z M119,28 L84,35 L83,50 L112,45 Z M115,48 L84,52 L82,67 L107,64 Z M107,68 L82,69 L76,87 L96,85 Z" fill="url(#${p}cos)" stroke="#ffffff" stroke-width="1.2"/>
        <!-- Celestial 7-Spire Infinity Crown -->
        <path d="M25,24 L33,4 L45,15 L52,2 L60,0 L68,2 L75,15 L87,4 L95,24 Z" fill="url(#${p}au)" stroke="#ffffff" stroke-width="1.4"/>
        <polygon points="60,2 67,13 60,23 53,13" fill="url(#${p}cos)" stroke="#ffffff" stroke-width="1.3"/>
        <!-- Mythic Astral Shield -->
        <path d="M60,17 L97,29 L91,81 L60,118 L29,81 L23,29 Z" fill="url(#${p}au)" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M60,24 L89,34 L84,77 L60,108 L36,77 L31,34 Z" fill="#09051a" stroke="#67e8f9" stroke-width="2"/>
        <!-- Infinity Star Runes -->
        <path d="M35,43 L60,29 L85,43 M36,73 L60,99 L84,73" fill="none" stroke="#fef08a" stroke-width="2.1"/>
        <!-- Singularity Star Prism Core -->
        <polygon points="60,29 83,55 60,94 37,55" fill="url(#${p}cos)" stroke="#ffffff" stroke-width="2.3"/>
        <polygon points="60,29 83,55 60,57" fill="#ffffff" opacity="0.72"/>
        <path d="M60,36 L66,51 L81,56 L66,62 L60,78 L54,62 L39,56 L54,51 Z" fill="#ffffff"/>
        <!-- Astral Supernova Sparkles -->
        <path d="M15,6 L17,11 L22,13 L17,15 L15,20 L13,15 L8,13 L13,11 Z" fill="#fef08a"/>
        <path d="M105,6 L107,11 L112,13 L107,15 L105,20 L103,15 L98,13 L103,11 Z" fill="#67e8f9"/>
        <circle cx="60" cy="118" r="3" fill="#f472b6"/>`;
      break;

    case 'celestial':
      inner = `
        <defs>
          <linearGradient id="${p}cel" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="28%" stop-color="#f472b6"/>
            <stop offset="60%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#4f46e5"/>
          </linearGradient>
          <linearGradient id="${p}gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="32%" stop-color="#fef08a"/>
            <stop offset="72%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#ec4899"/>
          </linearGradient>
          <radialGradient id="${p}glow" cx="50%" cy="50%" r="54%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
            <stop offset="40%" stop-color="#f472b6" stop-opacity="0.38"/>
            <stop offset="72%" stop-color="#38bdf8" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#09061a" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="60" cy="58" r="58" fill="url(#${p}glow)"/>
        <circle cx="60" cy="58" r="54" fill="none" stroke="url(#${p}gold)" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <ellipse cx="60" cy="58" rx="57" ry="20" transform="rotate(-24 60 58)" fill="none" stroke="#fef08a" stroke-opacity="0.65" stroke-width="1.5"/>
        <ellipse cx="60" cy="58" rx="57" ry="20" transform="rotate(24 60 58)" fill="none" stroke="#38bdf8" stroke-opacity="0.65" stroke-width="1.5"/>
        <path d="M0,6 L37,20 L39,35 L6,25 Z M0,26 L36,34 L38,49 L8,44 Z M4,46 L36,51 L38,67 L13,63 Z M12,67 L38,69 L44,87 L23,85 Z" fill="url(#${p}cel)" stroke="#ffffff" stroke-width="1.2"/>
        <path d="M120,6 L83,20 L81,35 L114,25 Z M120,26 L84,34 L82,49 L112,44 Z M116,46 L84,51 L82,67 L107,63 Z M108,67 L82,69 L76,87 L97,85 Z" fill="url(#${p}cel)" stroke="#ffffff" stroke-width="1.2"/>
        <path d="M24,24 L32,4 L44,15 L52,2 L60,0 L68,2 L76,15 L88,4 L96,24 Z" fill="url(#${p}gold)" stroke="#ffffff" stroke-width="1.5"/>
        <path d="M60,16 L98,29 L91,82 L60,119 L29,82 L22,29 Z" fill="url(#${p}gold)" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M60,23 L90,34 L84,78 L60,109 L36,78 L30,34 Z" fill="#09061a" stroke="#f472b6" stroke-width="2"/>
        <polygon points="60,28 84,55 60,95 36,55" fill="url(#${p}cel)" stroke="#fef08a" stroke-width="2.4"/>
        <path d="M60,34 L67,50 L83,56 L67,62 L60,80 L53,62 L37,56 L53,50 Z" fill="#ffffff"/>
        <path d="M14,5 L16,10 L21,12 L16,14 L14,19 L12,14 L7,12 L12,10 Z" fill="#fef08a"/>
        <path d="M106,5 L108,10 L113,12 L108,14 L106,19 L104,14 L99,12 L104,10 Z" fill="#67e8f9"/>`;
      break;

    case 'sovereign':
      inner = `
        <defs>
          <linearGradient id="${p}sov" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="20%" stop-color="#fef08a"/>
            <stop offset="48%" stop-color="#f59e0b"/>
            <stop offset="76%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#9333ea"/>
          </linearGradient>
          <linearGradient id="${p}crn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="45%" stop-color="#fde047"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <radialGradient id="${p}sup" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#fef9c3" stop-opacity="0.95"/>
            <stop offset="38%" stop-color="#f59e0b" stop-opacity="0.45"/>
            <stop offset="72%" stop-color="#38bdf8" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#050816" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="60" cy="58" r="59" fill="url(#${p}sup)"/>
        <circle cx="60" cy="58" r="55" fill="none" stroke="url(#${p}crn)" stroke-width="2.2" stroke-dasharray="14 3 3 3"/>
        <ellipse cx="60" cy="58" rx="58" ry="22" transform="rotate(-22 60 58)" fill="none" stroke="#fef08a" stroke-opacity="0.75" stroke-width="1.6"/>
        <ellipse cx="60" cy="58" rx="58" ry="22" transform="rotate(22 60 58)" fill="none" stroke="#38bdf8" stroke-opacity="0.75" stroke-width="1.6"/>
        <path d="M0,4 L38,19 L40,35 L5,23 Z M0,24 L37,33 L39,49 L7,43 Z M3,45 L37,51 L39,67 L12,63 Z M11,67 L39,69 L45,88 L22,86 Z" fill="url(#${p}sov)" stroke="#ffffff" stroke-width="1.3"/>
        <path d="M120,4 L82,19 L80,35 L115,23 Z M120,24 L83,33 L81,49 L113,43 Z M117,45 L83,51 L81,67 L108,63 Z M109,67 L81,69 L75,88 L98,86 Z" fill="url(#${p}sov)" stroke="#ffffff" stroke-width="1.3"/>
        <path d="M21,24 L29,3 L41,15 L50,1 L60,0 L70,1 L79,15 L91,3 L99,24 Z" fill="url(#${p}crn)" stroke="#ffffff" stroke-width="1.6"/>
        <polygon points="60,2 68,14 60,24 52,14" fill="#38bdf8" stroke="#ffffff" stroke-width="1.4"/>
        <path d="M60,16 L99,29 L92,83 L60,119 L28,83 L21,29 Z" fill="url(#${p}crn)" stroke="#ffffff" stroke-width="2.6"/>
        <path d="M60,23 L90,34 L85,79 L60,110 L35,79 L30,34 Z" fill="#050816" stroke="#fde047" stroke-width="2.2"/>
        <path d="M34,42 L60,28 L86,42 M35,74 L60,101 L85,74" fill="none" stroke="#38bdf8" stroke-width="2.2"/>
        <polygon points="60,28 85,55 60,96 35,55" fill="url(#${p}sov)" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M60,33 L68,50 L85,56 L68,62 L60,81 L52,62 L35,56 L52,50 Z" fill="#ffffff"/>
        <path d="M12,4 L15,10 L21,12 L15,14 L12,20 L9,14 L3,12 L9,10 Z" fill="#fef08a"/>
        <path d="M108,4 L111,10 L117,12 L111,14 L108,20 L105,14 L99,12 L105,10 Z" fill="#38bdf8"/>
        <circle cx="60" cy="118" r="3.4" fill="#fef08a"/>`;
      break;

    case 'challenger':
    default:
      inner = `
        <defs>
          <linearGradient id="${p}gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="25%" stop-color="#fef08a"/>
            <stop offset="60%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#b45309"/>
          </linearGradient>
          <linearGradient id="${p}sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ecfeff"/>
            <stop offset="40%" stop-color="#22d3ee"/>
            <stop offset="75%" stop-color="#6366f1"/>
            <stop offset="100%" stop-color="#a855f7"/>
          </linearGradient>
          <radialGradient id="${p}halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fde047" stop-opacity="0.7"/>
            <stop offset="55%" stop-color="#06b6d4" stop-opacity="0.25"/>
            <stop offset="100%" stop-color="#06b6d4" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <!-- Radiant Mythic Solar Halo -->
        <circle cx="60" cy="58" r="56" fill="url(#${p}halo)"/>
        <circle cx="60" cy="58" r="51" fill="none" stroke="url(#${p}gold)" stroke-width="1.6" stroke-dasharray="12 4 3 4"/>
        <!-- Seraphim Dual-Layer Wings (Gold Outer + Celestial Cyan Inner) -->
        <path d="M1,10 L36,21 L38,36 L7,28 Z M2,30 L36,36 L37,51 L9,46 Z M6,49 L36,52 L38,67 L14,64 Z M14,68 L38,69 L43,86 L24,84 Z" fill="url(#${p}gold)" stroke="#ffffff" stroke-width="1.2"/>
        <path d="M119,10 L84,21 L82,36 L113,28 Z M118,30 L84,36 L83,51 L111,46 Z M114,49 L84,52 L82,67 L106,64 Z M106,68 L82,69 L77,86 L96,84 Z" fill="url(#${p}gold)" stroke="#ffffff" stroke-width="1.2"/>
        <path d="M11,22 L35,28 L35,44 L16,39 Z M14,44 L35,46 L36,61 L19,58 Z" fill="url(#${p}sky)" opacity="0.9"/>
        <path d="M109,22 L85,28 L85,44 L104,39 Z M106,44 L85,46 L84,61 L101,58 Z" fill="url(#${p}sky)" opacity="0.9"/>
        <!-- Mythic Dragon-Spire Crown -->
        <path d="M28,24 L35,5 L46,15 L53,3 L60,0 L67,3 L74,15 L85,5 L92,24 Z" fill="url(#${p}gold)" stroke="#ffffff" stroke-width="1.4"/>
        <polygon points="60,4 66,14 60,22 54,14" fill="url(#${p}sky)" stroke="#ffffff" stroke-width="1.2"/>
        <!-- Sovereign Shield -->
        <path d="M60,18 L96,29 L90,80 L60,117 L30,80 L24,29 Z" fill="url(#${p}gold)" stroke="#ffffff" stroke-width="2.4"/>
        <path d="M60,25 L88,34 L83,76 L60,107 L37,76 L32,34 Z" fill="#0f172a" stroke="#22d3ee" stroke-width="1.8"/>
        <!-- Engraved Celestial Runes -->
        <path d="M36,42 L60,29 L84,42 M37,72 L60,98 L83,72" fill="none" stroke="#fde047" stroke-width="2"/>
        <!-- Prismatic Mythic Core -->
        <polygon points="60,30 82,55 60,92 38,55" fill="url(#${p}sky)" stroke="#fef08a" stroke-width="2.2"/>
        <polygon points="60,30 82,55 60,57" fill="#ffffff" opacity="0.7"/>
        <polygon points="60,30 38,55 60,57" fill="#fef08a" opacity="0.45"/>
        <polygon points="60,57 82,55 60,92" fill="#4f46e5" opacity="0.55"/>
        <!-- Radiant Starburst -->
        <path d="M60,39 L65,52 L78,56 L65,61 L60,75 L55,61 L42,56 L55,52 Z" fill="#ffffff"/>
        <!-- Floating Starlight Sparkles -->
        <path d="M18,7 L20,12 L25,14 L20,16 L18,21 L16,16 L11,14 L16,12 Z" fill="#fef08a"/>
        <path d="M102,7 L104,12 L109,14 L104,16 L102,21 L100,16 L95,14 L100,12 Z" fill="#fef08a"/>
        <circle cx="60" cy="117" r="2.8" fill="#67e8f9"/>`;
      break;
  }

  return `<svg class="es-rank-crest ${tier.tierCls} ${extraCls}" viewBox="0 0 120 120" width="${size}" height="${size}" aria-hidden="true" focusable="false">${inner}</svg>`;
}

// ----------------------------------------------------------------------------
//  4. DETAILED SVG + ILLUSTRATED AVATAR PORTRAIT + ANIMATED AURAS & FRAMES
// ----------------------------------------------------------------------------
function renderAvatarAuraSvg(auraId, p) {
  switch (auraId) {
    case 'E1': // Neon Pulse
      return `
        <g class="av-aura-g av-aura-pulse">
          <circle cx="60" cy="60" r="53.5" fill="none" stroke="#22d3ee" stroke-width="2" stroke-dasharray="14 6"/>
          <circle cx="60" cy="60" r="57" fill="none" stroke="#38bdf8" stroke-opacity="0.55" stroke-width="1.3" stroke-dasharray="5 9"/>
        </g>`;
    case 'E2': // Phoenix Flame
      return `
        <g class="av-aura-g av-aura-spin">
          <circle cx="60" cy="60" r="53.5" fill="none" stroke="#f97316" stroke-width="2.6" stroke-dasharray="16 6 5 6"/>
          <circle cx="60" cy="5.5" r="3.2" fill="#fef08a"/><circle cx="114.5" cy="60" r="2.8" fill="#fb923c"/>
          <circle cx="60" cy="114.5" r="3.2" fill="#ef4444"/><circle cx="5.5" cy="60" r="2.8" fill="#fde047"/>
        </g>`;
    case 'E3': // Thunder Storm
      return `
        <g class="av-aura-g av-aura-flicker">
          <circle cx="60" cy="60" r="53.5" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="9 4 2 5"/>
          <path d="M56,2 L62,10 L57,12 L63,20 M116,56 L108,61 L111,64 L102,68 M6,63 L14,58 L11,55 L19,51 M58,118 L63,110 L59,108 L64,101" fill="none" stroke="#fef08a" stroke-width="1.9" stroke-linecap="round"/>
        </g>`;
    case 'E4': // Sakura Petals
      return `
        <g class="av-aura-g av-aura-spin-slow">
          <circle cx="60" cy="60" r="53.5" fill="none" stroke="#f472b6" stroke-opacity="0.7" stroke-width="1.8" stroke-dasharray="8 6"/>
          <ellipse cx="60" cy="6.5" rx="4.2" ry="2.2" transform="rotate(20 60 6.5)" fill="#fbcfe8" stroke="#f472b6" stroke-width="0.8"/>
          <ellipse cx="113" cy="55" rx="4" ry="2.1" transform="rotate(-35 113 55)" fill="#f9a8d4" stroke="#ec4899" stroke-width="0.8"/>
          <ellipse cx="65" cy="113.5" rx="4.2" ry="2.2" transform="rotate(40 65 113.5)" fill="#fbcfe8" stroke="#f472b6" stroke-width="0.8"/>
          <ellipse cx="7" cy="64" rx="4" ry="2.1" transform="rotate(-25 7 64)" fill="#f9a8d4" stroke="#ec4899" stroke-width="0.8"/>
        </g>`;
    case 'E5': // Frost Crystals
      return `
        <g class="av-aura-g av-aura-spin-rev">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#7dd3fc" stroke-width="1.8" stroke-dasharray="10 5"/>
          <polygon points="60,2 64,8 60,14 56,8" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9"/>
          <polygon points="118,60 112,64 106,60 112,56" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9"/>
          <polygon points="60,118 64,112 60,106 56,112" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9"/>
          <polygon points="2,60 8,64 14,60 8,56" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9"/>
        </g>`;
    case 'E6': // Solar Gold
      return `
        <g class="av-aura-g av-aura-spin-slow">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#facc15" stroke-width="2.5" stroke-dasharray="12 5 3 5"/>
          <path d="M60,1 L62,8 L68,10 L62,12 L60,18 L58,12 L52,10 L58,8 Z" fill="#fef08a"/>
          <path d="M110,60 L114,58 L119,60 L114,62 Z M10,60 L6,58 L1,60 L6,62 Z" fill="#fde047"/>
        </g>`;
    case 'E7': // Crimson Dragon Vortex
      return `
        <g class="av-aura-g av-aura-spin">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#ef4444" stroke-width="2.8" stroke-dasharray="22 8"/>
          <circle cx="60" cy="60" r="57.5" fill="none" stroke="#facc15" stroke-width="1.6" stroke-dasharray="10 14"/>
          <circle cx="60" cy="5.5" r="3.4" fill="#fef08a"/><circle cx="60" cy="114.5" r="3.4" fill="#ef4444"/>
        </g>`;
    case 'E8': // Rainbow Prism
      return `
        <defs>
          <linearGradient id="${p}pr" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f43f5e"/><stop offset="25%" stop-color="#facc15"/>
            <stop offset="50%" stop-color="#10b981"/><stop offset="75%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#a855f7"/>
          </linearGradient>
        </defs>
        <g class="av-aura-g av-aura-spin">
          <circle cx="60" cy="60" r="54" fill="none" stroke="url(#${p}pr)" stroke-width="3.2" stroke-dasharray="18 5 6 5"/>
          <circle cx="60" cy="60" r="57.5" fill="none" stroke="url(#${p}pr)" stroke-opacity="0.65" stroke-width="1.4"/>
        </g>`;
    case 'E9': // Void Rift
      return `
        <g class="av-aura-g av-aura-spin">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#a855f7" stroke-width="2.6" stroke-dasharray="20 6 4 6"/>
          <ellipse cx="60" cy="60" rx="57" ry="18" transform="rotate(-24 60 60)" fill="none" stroke="#22d3ee" stroke-opacity="0.72" stroke-width="1.6"/>
          <circle cx="15" cy="36" r="2.8" fill="#67e8f9"/><circle cx="105" cy="84" r="2.8" fill="#f472b6"/>
        </g>`;
    case 'EA': // Celestial Halo
      return `
        <g class="av-aura-g av-aura-spin-slow">
          <circle cx="60" cy="60" r="54" fill="none" stroke="#67e8f9" stroke-width="2.2" stroke-dasharray="14 4 3 4"/>
          <circle cx="60" cy="60" r="57.5" fill="none" stroke="#fef08a" stroke-width="1.4" stroke-dasharray="6 10"/>
          <path d="M60,1 L62,7 L68,9 L62,11 L60,17 L58,11 L52,9 L58,7 Z" fill="#ffffff"/>
          <path d="M60,103 L62,109 L68,111 L62,113 L60,119 L58,113 L52,111 L58,109 Z" fill="#67e8f9"/>
        </g>`;
    case 'EB': // Apex Supernova
      return `
        <defs>
          <linearGradient id="${p}apx" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef9c3"/><stop offset="32%" stop-color="#f59e0b"/>
            <stop offset="68%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#c084fc"/>
          </linearGradient>
        </defs>
        <g class="av-aura-g av-aura-spin">
          <circle cx="60" cy="60" r="53.5" fill="none" stroke="url(#${p}apx)" stroke-width="3.2" stroke-dasharray="16 4 4 4"/>
          <circle cx="60" cy="60" r="57.5" fill="none" stroke="#fef08a" stroke-opacity="0.75" stroke-width="1.5" stroke-dasharray="8 8"/>
          <path d="M60,0 L62.8,7.5 L70,10 L62.8,12.5 L60,20 L57.2,12.5 L50,10 L57.2,7.5 Z" fill="#fef08a"/>
          <path d="M110,60 L114,57 L120,60 L114,63 Z M10,60 L6,57 L0,60 L6,63 Z" fill="#67e8f9"/>
          <circle cx="20" cy="20" r="2.6" fill="#f472b6"/><circle cx="100" cy="100" r="2.6" fill="#38bdf8"/>
        </g>`;
    default:
      return '';
  }
}

export function renderCostumedAvatarSvg({
  username = 'U',
  avatarColor = '#2563eb',
  outfitId = '',
  auraId = '',
  tier = null,
  totalPoints = 0,
  solvedCount = 0,
  size = 56,
  showRankFrame = true,
  isOnline = false,
  rankPos = 0,
} = {}) {
  const rkTier = tier || getCompetitiveTier(totalPoints, solvedCount);
  const parsedMeta = parseAvatarColorMeta(avatarColor, username);
  const { color } = parsedMeta;
  const outfit = outfitId && OUTFITS_MAP.has(outfitId) ? outfitId : resolveUserOutfitId({ username, avatarColor }, rkTier);
  const outfitObj = OUTFITS_MAP.get(outfit);
  const resolvedAuraId = auraId && AURAS_MAP.has(auraId)
    ? auraId
    : (parsedMeta.auraId || (rkTier.order >= 12 ? 'EA' : (rkTier.order >= 10 ? 'E8' : '')));
  const auraObj = AURAS_MAP.get(resolvedAuraId);
  const p = nextSvgPrefix('av');
  const initials = esc(String(username || 'U').slice(0, 2).toUpperCase());

  // Deterministic skin/hair hue nuances from username for SVG outfits
  let seed = 0;
  for (const ch of String(username || 'HSG')) seed = (seed * 33 + ch.charCodeAt(0)) >>> 0;
  const hairPalette = ['#1e293b', '#312e81', '#0f172a', '#451a03', '#3f1d38', '#1e3a5f'];
  const hairCol = hairPalette[seed % hairPalette.length];

  let innerPortraitHtml = '';
  if (outfitObj?.isIllustrated && outfitObj.artImg) {
    // High-Res Exclusive Illustrated Character Artwork inside circular clipped portrait!
    innerPortraitHtml = `
      <defs>
        <radialGradient id="${p}vig" cx="50%" cy="45%" r="55%">
          <stop offset="65%" stop-color="#000000" stop-opacity="0"/>
          <stop offset="100%" stop-color="#020617" stop-opacity="0.34"/>
        </radialGradient>
        <linearGradient id="${p}rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/>
          <stop offset="45%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="100%" stop-color="#fef08a" stop-opacity="0.28"/>
        </linearGradient>
      </defs>
      <image href="${outfitObj.artImg}" x="15" y="15" width="90" height="90" preserveAspectRatio="xMidYMid slice"/>
      <circle cx="60" cy="60" r="44" fill="url(#${p}vig)"/>
      <circle cx="60" cy="60" r="42.5" fill="none" stroke="url(#${p}rim)" stroke-width="2"/>`;
  } else {
    let bgAura = '';
    let outfitBody = '';
    let headAccessory = '';
    let frontOverlay = '';

    switch (outfit) {
      case 'voidkg':
        bgAura = `
          <radialGradient id="${p}bg" cx="50%" cy="35%" r="72%">
            <stop offset="0%" stop-color="#a855f7"/><stop offset="42%" stop-color="#3b0764"/><stop offset="76%" stop-color="#0e172a"/><stop offset="100%" stop-color="#02030a"/>
          </radialGradient>
          <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
          <ellipse cx="60" cy="48" rx="34" ry="12" transform="rotate(-18 60 48)" fill="none" stroke="#22d3ee" stroke-width="2.1" stroke-opacity="0.75"/>
          <ellipse cx="60" cy="48" rx="34" ry="12" transform="rotate(18 60 48)" fill="none" stroke="#f472b6" stroke-width="1.8" stroke-opacity="0.75"/>
          <circle cx="26" cy="30" r="2.2" fill="#67e8f9"/><circle cx="94" cy="30" r="2.2" fill="#f472b6"/>`;
        outfitBody = `
          <path d="M20,104 C23,76 39,69 60,69 C81,69 97,76 100,104 Z" fill="#09051a" stroke="#c084fc" stroke-width="2.1"/>
          <path d="M18,83 Q28,63 46,72 L42,89 Z M102,83 Q92,63 74,72 L78,89 Z" fill="#581c87" stroke="#22d3ee" stroke-width="1.4"/>
          <path d="M44,72 L60,100 L76,72" fill="#1e1b4b" stroke="#f472b6" stroke-width="1.6"/>
          <polygon points="60,75 69,87 60,99 51,87" fill="#a855f7" stroke="#67e8f9" stroke-width="1.5"/>`;
        headAccessory = `
          <path d="M36,39 L42,20 L51,31 L60,13 L69,31 L78,20 L84,39 Q60,41 36,39 Z" fill="#1e1b4b" stroke="#67e8f9" stroke-width="1.4"/>
          <polygon points="60,17 65,28 60,36 55,28" fill="#f472b6" stroke="#ffffff" stroke-width="1.1"/>`;
        break;

      case 'cyber':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#0891b2"/><stop offset="60%" stop-color="#0f172a"/><stop offset="100%" stop-color="#020617"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <path d="M22,42 L35,42 L40,37 M98,42 L85,42 L80,37 M25,75 L34,75" stroke="#22d3ee" stroke-opacity="0.35" stroke-width="1.4" fill="none"/>`;
      outfitBody = `
        <!-- Cyber Popped Collar & Neon Tech Jacket -->
        <path d="M24,104 C26,80 39,71 60,71 C81,71 94,80 96,104 Z" fill="#1e293b" stroke="#22d3ee" stroke-width="1.6"/>
        <path d="M36,75 L46,65 L52,77 L68,77 L74,65 L84,75 L78,104 L42,104 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="1.3"/>
        <path d="M32,86 L44,86 L47,96 M88,86 L76,86 L73,96" stroke="#f59e0b" stroke-width="1.8" fill="none"/>
        <polygon points="60,81 66,87 60,95 54,87" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.1"/>`;
      headAccessory = `
        <!-- Futuristic Glowing HUD Visor -->
        <path d="M40,48 Q60,44 80,48 L78,56 Q60,59 42,56 Z" fill="#06b6d4" fill-opacity="0.88" stroke="#ecfeff" stroke-width="1.4"/>
        <path d="M45,50 L56,50 M65,51 L74,51" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="36" y="45" width="5" height="12" rx="2" fill="#f59e0b"/>
        <rect x="79" y="45" width="5" height="12" rx="2" fill="#f59e0b"/>`;
      break;

    case 'guard':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#ea580c"/><stop offset="58%" stop-color="#431407"/><stop offset="100%" stop-color="#140602"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>`;
      outfitBody = `
        <!-- Burnished Copper Vanguard Plate + Spiked Shoulder Guards -->
        <path d="M23,104 C25,79 39,71 60,71 C81,71 95,79 97,104 Z" fill="#7c2d12" stroke="#fb923c" stroke-width="1.8"/>
        <path d="M18,86 L34,69 L44,79 L25,92 Z M102,86 L86,69 L76,79 L95,92 Z" fill="#c2410c" stroke="#fed7aa" stroke-width="1.3"/>
        <path d="M46,74 L60,94 L74,74" fill="none" stroke="#fdba74" stroke-width="2.2"/>
        <polygon points="60,78 67,87 60,97 53,87" fill="#f97316" stroke="#fff7ed" stroke-width="1.3"/>`;
      headAccessory = `
        <!-- Copper Forge Forehead Guard -->
        <path d="M40,40 Q60,31 80,40 L78,45 Q60,38 42,45 Z" fill="#c2410c" stroke="#fed7aa" stroke-width="1.3"/>
        <polygon points="60,30 65,38 60,44 55,38" fill="#fb923c" stroke="#fff7ed" stroke-width="1.1"/>`;
      break;

    case 'blazer':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#1e40af"/><stop offset="65%" stop-color="#0f172a"/><stop offset="100%" stop-color="#020617"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>`;
      outfitBody = `
        <!-- Olympiad Academy Blazer + Tie + Star Medal -->
        <path d="M23,104 C26,79 39,71 60,71 C81,71 94,79 97,104 Z" fill="#1e293b" stroke="#cbd5e1" stroke-width="1.5"/>
        <!-- White Shirt V & Crimson Tie -->
        <polygon points="49,71 71,71 60,95" fill="#f8fafc"/>
        <polygon points="57,72 63,72 65,86 60,95 55,86" fill="#dc2626"/>
        <!-- Blazer Lapels with Silver Trim -->
        <path d="M47,71 L38,76 L46,85 L43,89 L57,98 L49,71 Z" fill="#0f172a" stroke="#e2e8f0" stroke-width="1"/>
        <path d="M73,71 L82,76 L74,85 L77,89 L63,98 L71,71 Z" fill="#0f172a" stroke="#e2e8f0" stroke-width="1"/>
        <!-- Olympiad Lapel Star Pin -->
        <path d="M77,84 L79,88 L83,88 L80,90 L81,94 L77,92 L73,94 L74,90 L71,88 L75,88 Z" fill="#facc15"/>`;
      headAccessory = `
        <!-- Scholar Glasses -->
        <rect x="44" y="47" width="13" height="8" rx="3" fill="rgba(224,242,254,0.28)" stroke="#e2e8f0" stroke-width="1.5"/>
        <rect x="63" y="47" width="13" height="8" rx="3" fill="rgba(224,242,254,0.28)" stroke="#e2e8f0" stroke-width="1.5"/>
        <line x1="57" y1="51" x2="63" y2="51" stroke="#e2e8f0" stroke-width="1.5"/>`;
      break;

    case 'paladin':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#f59e0b"/><stop offset="55%" stop-color="#78350f"/><stop offset="100%" stop-color="#1c0a00"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <circle cx="60" cy="48" r="24" fill="none" stroke="#fef08a" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="4 3"/>`;
      outfitBody = `
        <!-- Crimson Royal Cape -->
        <path d="M20,104 L28,74 L92,74 L100,104 Z" fill="#991b1b"/>
        <!-- White-Gold Paladin Breastplate & Ornate Pauldrons -->
        <path d="M28,104 C30,80 42,72 60,72 C78,72 90,80 92,104 Z" fill="#f8fafc" stroke="#f59e0b" stroke-width="2"/>
        <path d="M20,86 Q26,68 44,74 L40,88 Z" fill="#facc15" stroke="#fef9c3" stroke-width="1.3"/>
        <path d="M100,86 Q94,68 76,74 L80,88 Z" fill="#facc15" stroke="#fef9c3" stroke-width="1.3"/>
        <!-- Chest Sun Cross Emblem -->
        <path d="M60,77 L64,84 L71,86 L64,89 L60,97 L56,89 L49,86 L56,84 Z" fill="#f59e0b" stroke="#78350f" stroke-width="0.9"/>`;
      headAccessory = `
        <!-- Golden Circlet Crown -->
        <path d="M41,38 L47,29 L54,35 L60,25 L66,35 L73,29 L79,38 Q60,41 41,38 Z" fill="#facc15" stroke="#fef9c3" stroke-width="1.2"/>
        <circle cx="60" cy="34" r="2.6" fill="#ef4444"/>`;
      break;

    case 'ninja':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#0d9488"/><stop offset="60%" stop-color="#042f2e"/><stop offset="100%" stop-color="#020617"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Dual Cyber Kunai Hilts behind shoulders -->
        <path d="M26,28 L44,68 M94,28 L76,68" stroke="#5eead4" stroke-width="3" stroke-linecap="round"/>
        <circle cx="26" cy="28" r="4" fill="none" stroke="#99f6e4" stroke-width="1.6"/>
        <circle cx="94" cy="28" r="4" fill="none" stroke="#99f6e4" stroke-width="1.6"/>`;
      outfitBody = `
        <!-- Shinobi Armor & Flowing Teal Scarf -->
        <path d="M24,104 C26,78 40,71 60,71 C80,71 94,78 96,104 Z" fill="#0f172a" stroke="#14b8a6" stroke-width="1.6"/>
        <path d="M36,75 L60,90 L84,75" fill="none" stroke="#2dd4bf" stroke-width="2.2"/>
        <path d="M38,68 Q60,78 82,68 L85,78 Q60,86 35,78 Z" fill="#0d9488" stroke="#99f6e4" stroke-width="1.2"/>
        <path d="M80,74 Q94,78 98,90 L90,94 Q85,84 75,80 Z" fill="#14b8a6"/>`;
      headAccessory = `
        <!-- Shinobi Headband with Platinum Crest + Face Mask -->
        <path d="M40,39 Q60,34 80,39 L80,45 Q60,41 40,45 Z" fill="#0f172a" stroke="#2dd4bf" stroke-width="1.2"/>
        <rect x="52" y="36" width="16" height="7" rx="2" fill="#cbd5e1" stroke="#0d9488" stroke-width="1"/>
        <path d="M43,55 Q60,60 77,55 L74,66 Q60,71 46,66 Z" fill="#0f172a" stroke="#2dd4bf" stroke-width="1.2"/>
        <!-- Glowing Jade Eyes -->
        <path d="M48,50 L55,51 L49,53 Z" fill="#5eead4"/>
        <path d="M72,50 L65,51 L71,53 Z" fill="#5eead4"/>`;
      break;

    case 'emerald':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="34%" r="68%">
          <stop offset="0%" stop-color="#10b981"/><stop offset="56%" stop-color="#064e3b"/><stop offset="100%" stop-color="#021812"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Twin Crystal Blade Hilts behind shoulders -->
        <path d="M23,24 L45,70 M97,24 L75,70" stroke="#34d399" stroke-width="3.2" stroke-linecap="round"/>
        <polygon points="23,21 28,26 23,31 18,26" fill="#fef08a"/>
        <polygon points="97,21 102,26 97,31 92,26" fill="#fef08a"/>`;
      outfitBody = `
        <!-- Emerald Ranger Cloak & Gold Leaf Mantle -->
        <path d="M21,104 C24,78 39,71 60,71 C81,71 96,78 99,104 Z" fill="#065f46" stroke="#6ee7b7" stroke-width="1.8"/>
        <path d="M22,86 Q31,68 46,74 L41,90 Z M98,86 Q89,68 74,74 L79,90 Z" fill="#047857" stroke="#fde047" stroke-width="1.3"/>
        <path d="M44,72 L60,97 L76,72" fill="#022c22" stroke="#34d399" stroke-width="1.5"/>
        <polygon points="60,77 67,86 60,97 53,86" fill="#34d399" stroke="#ffffff" stroke-width="1.3"/>`;
      headAccessory = `
        <!-- Emerald Leaf Crown Diadem -->
        <path d="M40,39 L48,28 L55,35 L60,23 L65,35 L72,28 L80,39 Q60,41 40,39 Z" fill="#10b981" stroke="#fef08a" stroke-width="1.3"/>
        <polygon points="60,25 64,32 60,38 56,32" fill="#fef08a"/>`;
      break;

    case 'mage':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#4f46e5"/><stop offset="55%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#050816"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Floating Sapphire Crystal Runes -->
        <polygon points="27,44 31,51 27,58 23,51" fill="#7dd3fc" stroke="#ffffff" stroke-width="0.9"/>
        <polygon points="93,44 97,51 93,58 89,51" fill="#7dd3fc" stroke="#ffffff" stroke-width="0.9"/>
        <circle cx="33" cy="30" r="1.5" fill="#e0e7ff"/>
        <circle cx="87" cy="32" r="1.8" fill="#93c5fd"/>`;
      outfitBody = `
        <!-- Arcane Starry Mantle with Crystalline Collar Spikes -->
        <path d="M22,104 C24,78 39,70 60,70 C81,70 96,78 98,104 Z" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.6"/>
        <path d="M31,74 L24,57 L42,68 Z M89,74 L96,57 L78,68 Z" fill="#312e81" stroke="#7dd3fc" stroke-width="1.3"/>
        <path d="M44,72 L60,96 L76,72" fill="none" stroke="#c7d2fe" stroke-width="2"/>
        <polygon points="60,77 67,86 60,96 53,86" fill="#38bdf8" stroke="#ffffff" stroke-width="1.3"/>`;
      headAccessory = `
        <!-- Crystal Star Tiara -->
        <path d="M40,38 L49,28 L55,34 L60,21 L65,34 L71,28 L80,38" fill="none" stroke="#93c5fd" stroke-width="2"/>
        <polygon points="60,20 65,29 60,36 55,29" fill="#7dd3fc" stroke="#ffffff" stroke-width="1.2"/>`;
      break;

    case 'shogun':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#e11d48"/><stop offset="52%" stop-color="#581c87"/><stop offset="100%" stop-color="#0f0518"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Phoenix Flame Aura Arcs -->
        <path d="M20,66 Q16,42 32,26 M100,66 Q104,42 88,26" fill="none" stroke="#fb7185" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`;
      outfitBody = `
        <!-- Crimson-Gold Shogun Layered War Armor -->
        <path d="M21,104 C24,78 39,71 60,71 C81,71 96,78 99,104 Z" fill="#881337" stroke="#facc15" stroke-width="1.8"/>
        <!-- Sode Layered Shoulder Plates -->
        <path d="M18,86 L38,72 L43,82 L22,94 Z M20,94 L40,83 L43,92 L24,102 Z" fill="#be123c" stroke="#fde047" stroke-width="1.2"/>
        <path d="M102,86 L82,72 L77,82 L98,94 Z M100,94 L80,83 L77,92 L96,102 Z" fill="#be123c" stroke="#fde047" stroke-width="1.2"/>
        <!-- Golden Shogun Chest Crest -->
        <circle cx="60" cy="86" r="7.5" fill="#4c0519" stroke="#facc15" stroke-width="1.6"/>
        <path d="M60,80 L63,86 L60,92 L57,86 Z" fill="#fde047"/>`;
      headAccessory = `
        <!-- Kabuto Horned Crescent Helmet Crest -->
        <path d="M39,40 Q60,26 81,40 L79,44 Q60,34 41,44 Z" fill="#9f1239" stroke="#facc15" stroke-width="1.4"/>
        <path d="M60,33 L38,16 Q48,30 57,34 Z M60,33 L82,16 Q72,30 63,34 Z" fill="#facc15" stroke="#fffbeb" stroke-width="1.1"/>
        <circle cx="60" cy="31" r="4" fill="#f43f5e" stroke="#fef08a" stroke-width="1.2"/>`;
      break;

    case 'warden':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="32%" r="68%">
          <stop offset="0%" stop-color="#dc2626"/><stop offset="52%" stop-color="#450a0a"/><stop offset="100%" stop-color="#0d0303"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Dragon Flame Wings Behind -->
        <path d="M16,58 L36,70 L32,86 L12,72 Z M104,58 L84,70 L88,86 L108,72 Z" fill="#ef4444" fill-opacity="0.72" stroke="#fde047" stroke-width="1.1"/>`;
      outfitBody = `
        <!-- Blood-Dragon Obsidian & Gold VOI Armor -->
        <path d="M20,104 C23,77 39,70 60,70 C81,70 97,77 100,104 Z" fill="#1c0606" stroke="#f59e0b" stroke-width="2"/>
        <path d="M17,84 Q27,64 46,72 L42,89 Z M103,84 Q93,64 74,72 L78,89 Z" fill="#991b1b" stroke="#fde047" stroke-width="1.4"/>
        <path d="M44,72 L60,99 L76,72" fill="#450a0a" stroke="#f59e0b" stroke-width="1.6"/>
        <polygon points="60,76 68,87 60,98 52,87" fill="#ef4444" stroke="#fef08a" stroke-width="1.4"/>`;
      headAccessory = `
        <!-- Blood Dragon Horned Crown -->
        <path d="M38,40 L31,20 Q43,29 52,36 L60,21 L68,36 Q77,29 89,20 L82,40 Q60,42 38,40 Z" fill="#b91c1c" stroke="#fde047" stroke-width="1.4"/>
        <polygon points="60,23 64,32 60,38 56,32" fill="#fef08a"/>`;
      break;

    case 'mythic':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#c084fc"/><stop offset="35%" stop-color="#4c1d95"/><stop offset="72%" stop-color="#0e7490"/><stop offset="100%" stop-color="#050314"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Cosmic Starlight Rings & Nebula Seraph Wings -->
        <ellipse cx="60" cy="23" rx="25" ry="6.5" fill="none" stroke="#67e8f9" stroke-width="2.2"/>
        <path d="M15,48 L38,67 L33,83 L11,68 Z M18,32 L40,54 L35,65 L14,46 Z" fill="#f472b6" fill-opacity="0.82" stroke="#fef08a" stroke-width="1.1"/>
        <path d="M105,48 L82,67 L87,83 L109,68 Z M102,32 L80,54 L85,65 L106,46 Z" fill="#67e8f9" fill-opacity="0.82" stroke="#fef08a" stroke-width="1.1"/>
        <circle cx="28" cy="26" r="2" fill="#fef08a"/><circle cx="92" cy="26" r="2" fill="#67e8f9"/>`;
      outfitBody = `
        <!-- Astral Prismatic Deity Armor -->
        <path d="M21,104 C24,76 40,69 60,69 C80,69 96,76 99,104 Z" fill="#1e1b4b" stroke="#fde047" stroke-width="2.2"/>
        <path d="M18,83 Q27,63 46,72 L42,88 Z M102,83 Q93,63 74,72 L78,88 Z" fill="#7c3aed" stroke="#67e8f9" stroke-width="1.5"/>
        <path d="M44,72 L60,100 L76,72" fill="#312e81" stroke="#f472b6" stroke-width="1.6"/>
        <polygon points="60,75 69,87 60,99 51,87" fill="#67e8f9" stroke="#ffffff" stroke-width="1.5"/>
        <path d="M60,79 L63,86 L70,87 L63,89 L60,95 L57,89 L50,87 L57,86 Z" fill="#fef08a"/>`;
      headAccessory = `
        <!-- Cosmic Infinity 7-Spire Crown -->
        <path d="M36,38 L41,20 L51,31 L60,14 L69,31 L79,20 L84,38 Q60,41 36,38 Z" fill="#fde047" stroke="#ffffff" stroke-width="1.4"/>
        <polygon points="60,18 65,28 60,36 55,28" fill="#c084fc" stroke="#ffffff" stroke-width="1.1"/>`;
      break;

    case 'emperor':
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#f59e0b"/><stop offset="42%" stop-color="#0e7490"/><stop offset="80%" stop-color="#312e81"/><stop offset="100%" stop-color="#090d24"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>
        <!-- Floating Luminous Celestial Halo + Seraph Wings Behind Shoulders -->
        <ellipse cx="60" cy="24" rx="22" ry="6" fill="none" stroke="#fef08a" stroke-width="2"/>
        <path d="M18,52 L38,68 L34,82 L14,68 Z M20,36 L40,56 L36,66 L16,49 Z" fill="#fef08a" fill-opacity="0.82" stroke="#ffffff" stroke-width="1"/>
        <path d="M102,52 L82,68 L86,82 L106,68 Z M100,36 L80,56 L84,66 L104,49 Z" fill="#fef08a" fill-opacity="0.82" stroke="#ffffff" stroke-width="1"/>`;
      outfitBody = `
        <!-- Sovereign White-Gold & Celestial Cyan Mythic Armor -->
        <path d="M22,104 C25,77 40,70 60,70 C80,70 95,77 98,104 Z" fill="#f8fafc" stroke="#f59e0b" stroke-width="2"/>
        <path d="M20,84 Q28,64 46,72 L42,88 Z M100,84 Q92,64 74,72 L78,88 Z" fill="#facc15" stroke="#ffffff" stroke-width="1.3"/>
        <path d="M44,72 L60,99 L76,72" fill="#0e7490" stroke="#fde047" stroke-width="1.5"/>
        <polygon points="60,76 68,87 60,98 52,87" fill="#22d3ee" stroke="#ffffff" stroke-width="1.4"/>`;
      headAccessory = `
        <!-- Sovereign 5-Spire Halo Crown -->
        <path d="M38,38 L43,23 L52,32 L60,17 L68,32 L77,23 L82,38 Q60,41 38,38 Z" fill="#facc15" stroke="#ffffff" stroke-width="1.3"/>
        <polygon points="60,22 64,30 60,36 56,30" fill="#22d3ee" stroke="#ffffff" stroke-width="1"/>`;
      break;

    case 'hoodie':
    default:
      bgAura = `
        <radialGradient id="${p}bg" cx="50%" cy="35%" r="68%">
          <stop offset="0%" stop-color="${color}"/><stop offset="72%" stop-color="#0f172a"/><stop offset="100%" stop-color="#020617"/>
        </radialGradient>
        <circle cx="60" cy="60" r="44" fill="url(#${p}bg)"/>`;
      outfitBody = `
        <!-- Esports Coder Hoodie with Drawstrings & </> Chest Logo -->
        <path d="M23,104 C25,79 39,71 60,71 C81,71 95,79 97,104 Z" fill="${color}" stroke="#e2e8f0" stroke-width="1.5"/>
        <path d="M36,74 Q60,84 84,74 L80,104 L40,104 Z" fill="rgba(15,23,42,0.45)"/>
        <path d="M47,73 Q60,84 73,73" fill="none" stroke="#f8fafc" stroke-width="2.2"/>
        <line x1="52" y1="77" x2="52" y2="91" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
        <line x1="68" y1="77" x2="68" y2="91" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>
        <text x="60" y="96" text-anchor="middle" fill="#ffffff" font-family="Consolas,monospace" font-size="11" font-weight="800">&lt;/&gt;</text>`;
      headAccessory = `
        <!-- Esports Pro Headset & Mic -->
        <path d="M39,49 C39,30 81,30 81,49" fill="none" stroke="#e2e8f0" stroke-width="3.2"/>
        <rect x="35" y="45" width="7" height="14" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.4"/>
        <rect x="78" y="45" width="7" height="14" rx="3" fill="#1e293b" stroke="#38bdf8" stroke-width="1.4"/>
        <path d="M80,58 Q75,65 66,64" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="65" cy="64" r="2.2" fill="#38bdf8"/>`;
      break;
  }

    // Stylized Anime/Esports Avatar Head (clean, charming, crisp at both 36px and 110px!)
    const faceAndHair = `
      <!-- Neck -->
      <rect x="54" y="62" width="12" height="12" rx="4" fill="#f3c6a5"/>
      <!-- Head -->
      <circle cx="60" cy="49" r="18" fill="#fde2cc" stroke="rgba(15,23,42,0.16)" stroke-width="1"/>
      <!-- Styled Hair Silhouette -->
      <path d="M41,47 C41,31 53,28 60,28 C68,28 79,32 79,47 C76,41 72,39 67,38 L64,42 L61,37 L53,42 L51,38 C46,39 43,42 41,47 Z" fill="${hairCol}"/>
      ${outfit !== 'ninja' && outfit !== 'cyber' ? `
        <!-- Friendly Focused Eyes & Smile -->
        <circle cx="53" cy="51" r="2" fill="#0f172a"/>
        <circle cx="67" cy="51" r="2" fill="#0f172a"/>
        <circle cx="53.7" cy="50.3" r="0.7" fill="#ffffff"/>
        <circle cx="67.7" cy="50.3" r="0.7" fill="#ffffff"/>
        <path d="M55,58 Q60,61.5 65,58" fill="none" stroke="#9a5b42" stroke-width="1.5" stroke-linecap="round"/>
      ` : ''}`;
    innerPortraitHtml = `${bgAura}${outfitBody}${faceAndHair}${headAccessory}${frontOverlay}`;
  }

  // Ornate Rank Portrait Frame around the Circular Avatar
  let rankFrameSvg = '';
  if (showRankFrame) {
    const fCol1 = rkTier.accent;
    const fCol2 = rkTier.primary;
    const isHigh = rkTier.order >= 4;
    const isApex = rkTier.order >= 9;
    rankFrameSvg = `
      <defs>
        <linearGradient id="${p}fr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${fCol1}"/>
          <stop offset="50%" stop-color="${rkTier.secondary}"/>
          <stop offset="100%" stop-color="${fCol2}"/>
        </linearGradient>
      </defs>
      <!-- Outer Engraved Ring -->
      <circle cx="60" cy="60" r="46.5" fill="none" stroke="url(#${p}fr)" stroke-width="${isHigh ? 4.4 : 3.4}"/>
      <circle cx="60" cy="60" r="43.5" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="1"/>
      ${isHigh ? `
        <!-- Winged Side Brackets on High-Tier Frames -->
        <path d="M4,54 L14,47 L14,73 L4,66 L8,60 Z" fill="url(#${p}fr)" stroke="#ffffff" stroke-width="1"/>
        <path d="M116,54 L106,47 L106,73 L116,66 L112,60 Z" fill="url(#${p}fr)" stroke="#ffffff" stroke-width="1"/>
        <polygon points="60,5 67,15 60,20 53,15" fill="url(#${p}fr)" stroke="#ffffff" stroke-width="1.1"/>
      ` : `
        <circle cx="60" cy="13.5" r="3" fill="${fCol1}" stroke="#ffffff" stroke-width="0.9"/>
      `}
      ${isApex ? `
        <!-- Orbiting Apex Crown Spikes & Bottom Gem -->
        <path d="M45,14 L52,5 L60,12 L68,5 L75,14" fill="none" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
        <polygon points="60,101 66,108 60,115 54,108" fill="${rkTier.accent}" stroke="#ffffff" stroke-width="1.2"/>
      ` : `
        <polygon points="60,102 65,107 60,112 55,107" fill="url(#${p}fr)" stroke="#ffffff" stroke-width="0.9"/>
      `}`;
  } else {
    rankFrameSvg = `<circle cx="60" cy="60" r="45.5" fill="none" stroke="${rkTier.borderColor}" stroke-width="3"/>`;
  }

  // Optional tiny Rank #1/#2/#3 crown badge or Online green dot
  const topCrown = rankPos === 1
    ? `<g transform="translate(45, -2)"><path d="M3,14 L6,3 L12,9 L15,1 L18,9 L24,3 L27,14 Z" fill="#facc15" stroke="#fffbeb" stroke-width="1.2"/></g>`
    : '';
  const onlineDot = isOnline
    ? `<circle cx="96" cy="94" r="9.5" fill="#0f172a"/><circle cx="96" cy="94" r="6.5" fill="#22c55e" stroke="#dcfce7" stroke-width="1.5"/>`
    : '';
  const auraSvg = auraObj && auraObj.id !== 'E0' ? renderAvatarAuraSvg(auraObj.id, p) : '';
  const auraCls = auraObj?.cls || '';

  return `
    <svg class="es-avatar-svg ${rkTier.tierCls} ${auraCls}${outfitObj?.isIllustrated ? ' is-illustrated' : ''}" viewBox="0 0 120 120" width="${size}" height="${size}" aria-label="${initials}" role="img">
      <defs>
        <clipPath id="${p}clip"><circle cx="60" cy="60" r="43.5"/></clipPath>
      </defs>
      ${auraSvg}
      <g clip-path="url(#${p}clip)">
        ${innerPortraitHtml}
      </g>
      ${rankFrameSvg}
      ${topCrown}
      ${onlineDot}
    </svg>`;
}

// ----------------------------------------------------------------------------
//  5. DETAILED SVG-FRAMED COMPETITIVE RANK TITLE BANNER & SPECIAL HONOR BADGES
// ----------------------------------------------------------------------------
export function renderRankTitleBadgeHtml(tierOrPts, solvedCount = 0, { compact = false, showCrest = true } = {}) {
  const tier = typeof tierOrPts === 'object' && tierOrPts?.id
    ? tierOrPts
    : getCompetitiveTier(tierOrPts, solvedCount);
  const iconSize = compact ? 18 : 22;
  const labelText = compact ? tier.shortName : tier.name;
  const filigreeL = `<svg class="es-tb-filigree" viewBox="0 0 16 20" width="10" height="14" aria-hidden="true"><path d="M14,2 L5,10 L14,18 M10,5 L3,10 L10,15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const filigreeR = `<svg class="es-tb-filigree" viewBox="0 0 16 20" width="10" height="14" aria-hidden="true"><path d="M2,2 L11,10 L2,18 M6,5 L13,10 L6,15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return `
    <span class="es-title-badge ${tier.tierCls}${compact ? ' is-compact' : ''}" title="${esc(tier.name)} — ${esc(tier.motto)}">
      <span class="es-tb-sheen" aria-hidden="true"></span>
      ${showCrest ? `<span class="es-tb-crest">${renderRankCrestSvg(tier, iconSize)}</span>` : ''}
      ${!compact ? filigreeL : ''}
      <span class="es-tb-text">${esc(labelText)}</span>
      ${!compact ? filigreeR : ''}
    </span>`;
}

export function getStudentHonorBadges(u, rankIndex = -1) {
  const badges = [];
  const streak = Number(u?.currentStreak || 0);
  const maxStreak = Number(u?.maxStreak || 0);
  const examPts = Number(u?._examPts ?? u?.examPoints ?? 0);
  const totalSubs = Number(u?.totalSubs || 0);
  const acSubs = Number(u?.acSubs || 0);
  const acRate = totalSubs >= 5 ? Math.round((acSubs / totalSubs) * 100) : 0;

  if (rankIndex === 0) {
    badges.push({
      id: 'king',
      label: 'Độc Cô Cầu Bại #1',
      short: '#1 Vương Giả',
      cls: 'es-honor-king',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><path d="M3 18h18l-2-10-4.5 4L12 5l-2.5 7L5 8z" fill="#fde047" stroke="#b45309" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    });
  } else if (rankIndex === 1 || rankIndex === 2) {
    badges.push({
      id: 'podium',
      label: `Top ${rankIndex + 1} Bảng Vàng`,
      short: `Top ${rankIndex + 1}`,
      cls: 'es-honor-podium',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><polygon points="12,2 15,9 22,9.5 16.5,14 18.2,21 12,17.2 5.8,21 7.5,14 2,9.5 9,9" fill="#93c5fd" stroke="#1d4ed8" stroke-width="1.3"/></svg>`,
    });
  }
  if (streak >= 7) {
    badges.push({
      id: 'flame_god',
      label: `Bất Diệt ${streak} ngày liên tiếp`,
      short: `Chuỗi ${streak}d`,
      cls: 'es-honor-flame',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 2c2.5 4 6 6.2 6 11a6 6 0 0 1-12 0c0-2.5 1.3-4.7 3-6.5 0 2 1.2 3 2.2 3 .3-2.5-.2-5 .8-7.5z" fill="#fb923c" stroke="#c2410c" stroke-width="1.3"/></svg>`,
    });
  } else if (streak >= 3) {
    badges.push({
      id: 'flame',
      label: `Đang vào phom · Chuỗi ${streak} ngày`,
      short: `Lửa ${streak}d`,
      cls: 'es-honor-flame',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 3c2 3.5 5 5.5 5 9.5a5 5 0 0 1-10 0c0-2.2 1.1-4 2.5-5.5 0 1.6 1 2.4 1.8 2.4.2-2-.1-4 .7-6.4z" fill="#fdba74" stroke="#ea580c" stroke-width="1.3"/></svg>`,
    });
  }
  if (examPts >= 60) {
    badges.push({
      id: 'olympiad',
      label: `Chinh Phục Đề Tỉnh (${examPts.toFixed(1)}/100đ)`,
      short: 'Chiến Thần Đề Tỉnh',
      cls: 'es-honor-olympiad',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" fill="#34d399" stroke="#065f46" stroke-width="1.4"/><path d="M9 12l2 2 4-4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`,
    });
  }
  if (acRate >= 75 && totalSubs >= 5) {
    badges.push({
      id: 'sniper',
      label: `Xạ Thủ AC (${acRate}% chính xác)`,
      short: `AC ${acRate}%`,
      cls: 'es-honor-sniper',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><circle cx="12" cy="12" r="8" fill="none" stroke="#38bdf8" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="#38bdf8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="#38bdf8" stroke-width="1.6"/></svg>`,
    });
  }
  if (maxStreak >= 14 && streak < 7) {
    badges.push({
      id: 'veteran',
      label: `Kỷ lục chăm chỉ ${maxStreak} ngày`,
      short: `Kỷ lục ${maxStreak}d`,
      cls: 'es-honor-vet',
      svg: `<svg viewBox="0 0 24 24" width="13" height="13"><circle cx="12" cy="10" r="6" fill="#c084fc" stroke="#6b21a8" stroke-width="1.4"/><path d="M9 15l-2 7 5-2.5L17 22l-2-7" fill="#a855f7" stroke="#6b21a8" stroke-width="1.2"/></svg>`,
    });
  }
  return badges;
}

export function renderHonorBadgesHtml(u, rankIndex = -1, maxCount = 2) {
  const list = getStudentHonorBadges(u, rankIndex).slice(0, maxCount);
  if (!list.length) return '';
  return `<span class="es-honor-row">${list.map(b => `<span class="es-honor-chip ${b.cls}" title="${esc(b.label)}">${b.svg}<span>${esc(b.short)}</span></span>`).join('')}</span>`;
}

// ----------------------------------------------------------------------------
//  6. ARMORY / RANK SHOWCASE, COSTUMES, CHAT TITLES & VIP BANNERS MODAL
// ----------------------------------------------------------------------------
function renderRequirementChecklistHtml(evalRes) {
  if (!evalRes || !evalRes.checks || !evalRes.checks.length) return '';
  return `
    <div class="armory-req-box">
      <div class="armory-req-hdr">
        <span>🔒 Điều kiện mở khóa</span>
        <strong class="mono">${evalRes.progressPct}%</strong>
      </div>
      <div class="armory-req-bar"><span style="width:${evalRes.progressPct}%;"></span></div>
      <ul class="armory-req-list">
        ${evalRes.checks.map(c => `
          <li class="${c.met ? 'is-met' : ''}">
            <span class="armory-req-ico">${c.met ? '✅' : '▫️'}</span>
            <span class="armory-req-lbl">${esc(c.label)}</span>
            <span class="armory-req-val mono">${esc(c.currentText)}</span>
          </li>`).join('')}
      </ul>
    </div>`;
}

export function openHeroShowcaseOverlay({
  displayName = 'Chiến Binh HSG·OJ',
  username = 'thi_sinh',
  avatarColor = '#2563eb',
  outfitId = '',
  titleId = '',
  bannerId = '',
  auraId = '',
  tier = null,
  totalPoints = 0,
  solvedCount = 0,
  isAdmin = false,
} = {}) {
  try {
    const old = document.getElementById('vipHeroShowcaseOverlay');
    if (old) old.remove();
    const t = tier || getCompetitiveTier(totalPoints, solvedCount);
    const outObj = OUTFITS_MAP.get(outfitId) || OUTFITS_MAP.get(resolveUserOutfitId({ username, avatarColor }, t)) || COMPETITIVE_OUTFITS[0];
    const titleObj = TITLES_MAP.get(titleId) || resolveUserTitle({ username, avatarColor }, t, { isAdmin });
    const bannerObj = BANNERS_MAP.get(bannerId) || resolveUserBanner({ username, avatarColor }, t, { isAdmin });
    const auraObj = AURAS_MAP.get(auraId) || resolveUserAura({ username, avatarColor }, t, { isAdmin });

    const el = document.createElement('div');
    el.id = 'vipHeroShowcaseOverlay';
    el.className = `vip-rankup-overlay vip-showcase-overlay ${t.tierCls}`;
    el.innerHTML = `
      <div class="vip-showcase-card ${bannerObj.cls}" style="${buildBannerStyleAttr(bannerObj)}">
        <div class="vip-rankup-rays" aria-hidden="true"></div>
        <button type="button" class="btn btn-sm vip-showcase-x" id="btnCloseHeroShowcase">✕</button>
        <div class="vip-showcase-badge-row">
          <span class="armory-rarity-pill ${outObj.rarityCls}">${esc(outObj.rarity)}${outObj.isIllustrated ? ' · ✨ TRANH ĐỘC QUYỀN' : ''}</span>
          ${auraObj && auraObj.id !== 'E0' ? `<span class="armory-rarity-pill ${auraObj.rarityCls}">${auraObj.icon} ${esc(auraObj.name)}</span>` : ''}
        </div>
        <div class="vip-showcase-portrait-wrap">
          ${outObj.isIllustrated && outObj.artImg ? `
            <div class="vip-showcase-art-frame ${auraObj?.cls || ''}">
              <img src="${outObj.artImg}" alt="${esc(outObj.name)}" class="vip-showcase-art-img" />
              <div class="vip-showcase-art-foil" aria-hidden="true"></div>
              <div class="vip-showcase-art-crest">${renderRankCrestSvg(t, 48)}</div>
            </div>` : `
            <div class="vip-showcase-svg-stage">
              ${renderCostumedAvatarSvg({ username, avatarColor, outfitId: outObj.id, auraId: auraObj?.id || '', tier: t, size: 170, showRankFrame: true })}
            </div>`}
        </div>
        <div class="vip-showcase-ident">
          <div class="vip-showcase-name">${esc(displayName)}</div>
          <div class="vip-showcase-pills">
            ${renderVipTitlePillHtml(titleObj, t, { compact: false })}
            ${renderRankTitleBadgeHtml(t, 0, { compact: false })}
          </div>
          <div class="vip-showcase-skin-meta">
            <strong>${esc(outObj.name)}</strong> · ${esc(bannerObj.name)}
          </div>
          <p class="vip-showcase-desc">${esc(outObj.desc)}</p>
        </div>
      </div>`;
    document.body.appendChild(el);
    launchArenaParticlesCanvas(el, { preset: 'galaxy_shower', count: 96, durationMs: 3200 });
    const close = () => { try { el.remove(); } catch (_) {} };
    el.querySelector('#btnCloseHeroShowcase')?.addEventListener('click', close);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
  } catch (_) {}
}

export function openRankArmoryModal({
  userProfile = null,
  myPublicProfile = null,
  totalPoints = 0,
  solvedCount = 0,
  realExamAc = 0,
  rankIndex = -1,
  isAdmin = false,
  extraMetrics = null,
  initialTab = 'outfits',
  onEquipOutfit = null,
  onEquipCosmetics = null,
  onOpenAuth = null,
} = {}) {
  let backdrop = document.getElementById('rankArmoryBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'rankArmoryBackdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
  }

  const myTier = getCompetitiveTier(totalPoints, solvedCount);
  const uname = userProfile?.username || 'thi_sinh';
  const avMeta = parseAvatarColorMeta(myPublicProfile?.avatarColor, uname);
  const localCos = getSavedLocalCosmetics(uname);
  const totalSubs = Number(myPublicProfile?.totalSubs || extraMetrics?.totalSubs || 0);
  const acSubs = Number(myPublicProfile?.acSubs || extraMetrics?.acSubs || 0);
  const acRatePct = totalSubs > 0 ? Math.round((acSubs / totalSubs) * 100) : 0;

  const unlockCtx = {
    tier: myTier,
    solvedCount,
    totalPoints,
    examPoints: Number(extraMetrics?.examPoints ?? myPublicProfile?.examPoints ?? 0),
    examSolved: Number(extraMetrics?.examSolved ?? myPublicProfile?.examSolved ?? 0),
    streak: Number(myPublicProfile?.currentStreak || 0),
    maxStreak: Math.max(Number(myPublicProfile?.currentStreak || 0), Number(myPublicProfile?.maxStreak || 0)),
    realExamAc,
    strictAc: Number(extraMetrics?.strictAc || 0),
    strictOrRealAc: Number(extraMetrics?.strictAc || 0) + Number(realExamAc || 0),
    totalSubs,
    acRatePct,
    provincesCount: Number(extraMetrics?.provincesCount || 0),
    hardAcCount: Number(extraMetrics?.hardAcCount || 0),
    eliteAcCount: Number(extraMetrics?.eliteAcCount || 0),
    chapters35Count: Number(extraMetrics?.chapters35Count || 0),
    chapters50Count: Number(extraMetrics?.chapters50Count || 0),
    chAcMap: extraMetrics?.chAcMap || {},
    isAdmin,
    rankIndex,
  };

  let activeOutfit = resolveUserOutfitId({ username: uname, avatarColor: myPublicProfile?.avatarColor, role: isAdmin ? 'admin' : 'student' }, myTier);
  let activeTitleId = avMeta.titleId || localCos.titleId || resolveUserTitle({ username: uname, avatarColor: myPublicProfile?.avatarColor, role: isAdmin ? 'admin' : 'student' }, myTier, { isAdmin }).id;
  let activeBannerId = avMeta.bannerId || localCos.bannerId || resolveUserBanner({ username: uname, avatarColor: myPublicProfile?.avatarColor, role: isAdmin ? 'admin' : 'student' }, myTier, { isAdmin }).id;
  let activeAuraId = avMeta.auraId || localCos.auraId || resolveUserAura({ username: uname, avatarColor: myPublicProfile?.avatarColor, role: isAdmin ? 'admin' : 'student' }, myTier, { isAdmin }).id;
  let activeTab = initialTab || 'outfits';
  let activeFilter = 'all'; // 'all' | 'unlocked' | 'exclusive' | 'locked'

  const commitCosmetics = async () => {
    saveLocalOutfit(uname, activeOutfit);
    saveLocalCosmetics(uname, { titleId: activeTitleId, bannerId: activeBannerId, auraId: activeAuraId });
    if (onEquipCosmetics) {
      await onEquipCosmetics({ outfitId: activeOutfit, titleId: activeTitleId, bannerId: activeBannerId, auraId: activeAuraId });
    } else if (onEquipOutfit) {
      await onEquipOutfit(activeOutfit);
    }
  };

  const renderModal = (burstPreview = false) => {
    const outfitEvals = COMPETITIVE_OUTFITS.map(o => ({ item: o, ev: evaluateCosmeticUnlock(o, unlockCtx) }));
    const auraEvals = COMPETITIVE_AURAS.map(a => ({ item: a, ev: evaluateCosmeticUnlock(a, unlockCtx) }));
    const titleEvals = COMPETITIVE_TITLES.map(t => ({ item: t, ev: evaluateCosmeticUnlock(t, unlockCtx) }));
    const bannerEvals = COMPETITIVE_BANNERS.map(b => ({ item: b, ev: evaluateCosmeticUnlock(b, unlockCtx) }));

    const unlockedOutfits = outfitEvals.filter(x => x.ev.unlocked).length;
    const unlockedAuras = auraEvals.filter(x => x.ev.unlocked).length;
    const unlockedTitles = titleEvals.filter(x => x.ev.unlocked).length;
    const unlockedBanners = bannerEvals.filter(x => x.ev.unlocked).length;

    const curTitleObj = TITLES_MAP.get(activeTitleId) || COMPETITIVE_TITLES[0];
    const curBannerObj = BANNERS_MAP.get(activeBannerId) || COMPETITIVE_BANNERS[0];
    const curAuraObj = AURAS_MAP.get(activeAuraId) || COMPETITIVE_AURAS[0];

    const filterFn = ({ item, ev }) => {
      if (activeFilter === 'unlocked') return ev.unlocked;
      if (activeFilter === 'locked') return !ev.unlocked;
      if (activeFilter === 'exclusive') return Boolean(item.isIllustrated || item.isExclusive || (item.reqs && item.reqs.length >= 2) || item.adminOnly);
      return true;
    };

    const tiersHtml = COMPETITIVE_TIERS.map(t => {
      const reached = myTier.order >= t.order;
      const isCur = myTier.id === t.id;
      return `
        <div class="armory-tier-card ${t.tierCls} ${isCur ? 'is-current' : ''} ${reached ? 'is-reached' : 'is-locked'}">
          <div class="armory-tier-crest-wrap">${renderRankCrestSvg(t, 68)}</div>
          <div class="armory-tier-info">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;">
              ${renderRankTitleBadgeHtml(t, 0, { compact: false, showCrest: false })}
            </div>
            <div class="armory-tier-req mono">${t.minPts === 0 ? 'Khởi điểm' : `${t.minPts.toLocaleString('vi-VN')}đ hoặc ${t.minSolved.toLocaleString('vi-VN')} AC`}</div>
            <div class="armory-tier-motto">${esc(t.motto)}</div>
            ${isCur
              ? '<span class="armory-status-pill is-now">★ Bậc hiện tại</span>'
              : (reached ? '<span class="armory-status-pill is-ok">✓ Đã chinh phục</span>' : '<span class="armory-status-pill is-lock">🔒 Chưa mở</span>')}
          </div>
        </div>`;
    }).join('');

    const outfitsHtml = outfitEvals.filter(filterFn).map(({ item: o, ev }) => {
      const unlocked = ev.unlocked;
      const equipped = activeOutfit === o.id;
      const previewTier = COMPETITIVE_TIERS[o.unlockTierOrder] || myTier;
      return `
        <div class="armory-outfit-card armory-holo-card ${o.isIllustrated ? 'is-illustrated-card' : ''} ${equipped ? 'is-equipped' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="armory-outfit-top">
            <span class="armory-rarity-pill ${o.rarityCls}">${esc(o.rarity)}</span>
            <div style="display:flex;gap:4px;align-items:center;">
              ${o.isIllustrated ? '<span class="armory-art-tag">🎨 Tranh riêng</span>' : ''}
              ${equipped ? '<span class="armory-eq-tag">✓ Đang mặc</span>' : ''}
            </div>
          </div>
          ${o.isIllustrated && o.artImg ? `
            <div class="armory-art-card-stage" style="background:${o.artTheme || '#0f172a'};" data-preview-outfit="${o.id}" title="Bấm để xem toàn màn hình">
              <img src="${o.artImg}" alt="${esc(o.name)}" class="armory-art-thumb" loading="lazy" />
              <span class="armory-art-sheen" aria-hidden="true"></span>
              <span class="armory-art-zoom">🔍 Xem ảnh</span>
            </div>` : `
            <div class="armory-outfit-preview">
              ${renderCostumedAvatarSvg({
                username: uname,
                avatarColor: avMeta.color,
                outfitId: o.id,
                auraId: activeAuraId,
                tier: unlocked ? myTier : previewTier,
                size: 88,
                showRankFrame: true,
              })}
            </div>`}
          <div class="armory-outfit-name">${esc(o.name)}</div>
          <div class="armory-outfit-desc">${esc(o.desc)}</div>
          ${!unlocked ? renderRequirementChecklistHtml(ev) : ''}
          <div class="armory-outfit-foot">
            ${unlocked
              ? `<button type="button" class="btn btn-sm ${equipped ? 'btn-soft' : 'btn-primary'}" data-equip-outfit="${o.id}" ${equipped ? 'disabled' : ''} style="width:100%;justify-content:center;">
                  ${equipped ? '✓ Đang trang bị' : (o.isIllustrated ? '🌟 Mặc Nhân Vật Độc Quyền' : '✨ Mặc chiến giáp này')}
                 </button>`
              : `<button type="button" class="btn btn-sm armory-preview-locked-btn" data-preview-outfit="${o.id}" style="width:100%;justify-content:center;">👁 Xem trước · Chưa đủ điều kiện</button>`}
          </div>
        </div>`;
    }).join('') || '<div class="armory-empty-note">Không có trang phục nào khớp bộ lọc này.</div>';

    const aurasHtml = auraEvals.filter(filterFn).map(({ item: a, ev }) => {
      const unlocked = ev.unlocked;
      const equipped = activeAuraId === a.id;
      return `
        <div class="armory-outfit-card armory-holo-card ${equipped ? 'is-equipped' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="armory-outfit-top">
            <span class="armory-rarity-pill ${a.rarityCls}">${esc(a.rarity)}</span>
            ${equipped ? '<span class="armory-eq-tag">✓ Đang bật</span>' : ''}
          </div>
          <div class="armory-outfit-preview armory-aura-stage">
            ${renderCostumedAvatarSvg({
              username: uname,
              avatarColor: avMeta.color,
              outfitId: activeOutfit,
              auraId: a.id,
              tier: myTier,
              size: 92,
              showRankFrame: true,
            })}
          </div>
          <div class="armory-outfit-name">${a.icon} ${esc(a.name)}</div>
          <div class="armory-outfit-desc">${esc(a.desc)}</div>
          ${!unlocked ? renderRequirementChecklistHtml(ev) : ''}
          <div class="armory-outfit-foot">
            ${unlocked
              ? `<button type="button" class="btn btn-sm ${equipped ? 'btn-soft' : 'btn-primary'}" data-equip-aura="${a.id}" ${equipped ? 'disabled' : ''} style="width:100%;justify-content:center;">
                  ${equipped ? '✓ Đang phát hào quang này' : '✨ Bật Hào Quang VFX'}
                 </button>`
              : `<div class="armory-lock-hint">🔒 Hoàn thành đủ ${ev.checks.length} tiêu chí trên để mở</div>`}
          </div>
        </div>`;
    }).join('') || '<div class="armory-empty-note">Không có hiệu ứng hào quang nào khớp bộ lọc này.</div>';

    const titlesHtml = titleEvals.filter(filterFn).map(({ item: t, ev }) => {
      const unlocked = ev.unlocked;
      const equipped = activeTitleId === t.id;
      return `
        <div class="armory-outfit-card armory-title-card armory-holo-card ${equipped ? 'is-equipped' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="armory-outfit-top">
            <span class="armory-rarity-pill ${t.rarityCls}">${esc(t.rarity)}</span>
            ${equipped ? '<span class="armory-eq-tag">✓ Đang đeo</span>' : ''}
          </div>
          <div class="armory-title-stage">
            ${renderVipTitlePillHtml(t, myTier, { compact: false })}
          </div>
          <div class="armory-outfit-name">${esc(t.name)}</div>
          <div class="armory-outfit-desc">${esc(t.desc)}</div>
          ${!unlocked ? renderRequirementChecklistHtml(ev) : ''}
          <div class="armory-outfit-foot">
            ${unlocked
              ? `<button type="button" class="btn btn-sm ${equipped ? 'btn-soft' : 'btn-primary'}" data-equip-title="${t.id}" ${equipped ? 'disabled' : ''} style="width:100%;justify-content:center;">
                  ${equipped ? '✓ Đang hiển thị trên Chat & BXH' : '👑 Đeo danh hiệu này'}
                 </button>`
              : `<div class="armory-lock-hint">🔒 Chinh phục đủ ràng buộc để mở khóa</div>`}
          </div>
        </div>`;
    }).join('') || '<div class="armory-empty-note">Không có danh hiệu nào khớp bộ lọc này.</div>';

    const bannersHtml = bannerEvals.filter(filterFn).map(({ item: b, ev }) => {
      const unlocked = ev.unlocked;
      const equipped = activeBannerId === b.id;
      return `
        <div class="armory-outfit-card armory-banner-card armory-holo-card ${b.isIllustrated ? 'is-illustrated-card' : ''} ${equipped ? 'is-equipped' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="armory-outfit-top">
            <span class="armory-rarity-pill ${b.rarityCls}">${esc(b.rarity)}</span>
            <div style="display:flex;gap:4px;align-items:center;">
              ${b.isIllustrated ? '<span class="armory-art-tag">🖼 Tranh VIP</span>' : ''}
              ${equipped ? '<span class="armory-eq-tag">✓ Đang dùng</span>' : ''}
            </div>
          </div>
          <div class="armory-banner-preview ${b.cls}" style="${buildBannerStyleAttr(b)}">
            <span class="vip-bn-sheen" aria-hidden="true"></span>
            <span class="armory-bn-ico">${b.icon}</span>
            <div class="armory-bn-sample">
              <strong>${esc(myPublicProfile?.displayName || userProfile?.displayName || 'Chiến Binh')}</strong>
              ${renderVipTitlePillHtml(curTitleObj, myTier, { compact: true })}
            </div>
          </div>
          <div class="armory-outfit-name">${esc(b.name)}</div>
          <div class="armory-outfit-desc">${esc(b.desc)}</div>
          ${!unlocked ? renderRequirementChecklistHtml(ev) : ''}
          <div class="armory-outfit-foot">
            ${unlocked
              ? `<button type="button" class="btn btn-sm ${equipped ? 'btn-soft' : 'btn-primary'}" data-equip-banner="${b.id}" ${equipped ? 'disabled' : ''} style="width:100%;justify-content:center;">
                  ${equipped ? '✓ Đang dùng Banner này' : '🎨 Trang bị Banner VIP'}
                 </button>`
              : `<div class="armory-lock-hint">🔒 Chinh phục đủ tiêu chí trên để mở khóa</div>`}
          </div>
        </div>`;
    }).join('') || '<div class="armory-empty-note">Không có banner nào khớp bộ lọc này.</div>';

    backdrop.innerHTML = `
      <div class="modal modal-wide armory-modal">
        <div class="modal-hdr">
          <div style="display:flex;align-items:center;gap:10px;">
            ${renderRankCrestSvg(myTier, 40)}
            <div>
              <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">🎭 Tủ Đồ Huyền Thoại · Nhân Vật Độc Quyền · Hào Quang VFX &amp; Danh Hiệu</h3>
              <div style="font-size:12px;color:var(--text-muted);">
                Đồng bộ tức thì lên <strong>Chat Thế Giới, Nhắn tin 1-1, Bảng Xếp Hạng &amp; Hồ Sơ</strong> · 0 Firestore reads · Ràng buộc thành tích đa tầng!
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-sm" id="btnCloseArmory">✕</button>
        </div>

        <!-- LIVE VIP BANNER, ILLUSTRATED AVATAR & AURA PREVIEW STRIP -->
        <div id="armoryLiveBannerStrip" class="armory-me-strip vip-banner-live ${curBannerObj.cls}" style="${buildBannerStyleAttr(curBannerObj)}">
          <span class="vip-bn-sheen" aria-hidden="true"></span>
          <div style="display:flex;align-items:center;gap:13px;position:relative;z-index:2;">
            ${renderCostumedAvatarSvg({
              username: uname,
              avatarColor: avMeta.color,
              outfitId: activeOutfit,
              auraId: activeAuraId,
              tier: myTier,
              size: 72,
              showRankFrame: true,
            })}
            <div>
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                <strong style="font-size:16px;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,0.65);">${esc(myPublicProfile?.displayName || userProfile?.displayName || 'Khách luyện tập')}</strong>
                ${renderVipTitlePillHtml(curTitleObj, myTier, { compact: false })}
                ${renderRankTitleBadgeHtml(myTier, 0, { compact: true })}
              </div>
              <div style="font-size:12px;color:rgba(241,245,249,0.92);margin-top:4px;text-shadow:0 1px 3px rgba(0,0,0,0.6);">
                ${myTier.nextTier
                  ? `Cần thêm <strong class="mono" style="color:#fde047;">${myTier.ptsToNext.toLocaleString('vi-VN')}đ</strong> (hoặc <strong>${myTier.acToNext} AC</strong>) để thăng <strong>${esc(myTier.nextTier.name)}</strong> · Hào quang: <strong>${esc(curAuraObj.name)}</strong>`
                  : '👑 Bạn đã chạm cảnh giới tối thượng <strong>Độc Cô Chí Tôn</strong>!'}
              </div>
              <div class="progress-bar" style="height:6px;margin-top:5px;max-width:380px;background:rgba(15,23,42,0.55);">
                <div class="progress-fill" style="width:${myTier.progressPct}%;background:linear-gradient(90deg,#fde047,#38bdf8,#ec4899,#a855f7);"></div>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;position:relative;z-index:2;">
            <button type="button" id="btnOpenHeroSpotlight" class="btn btn-sm armory-spotlight-btn">🌟 Trình diễn Spotlight</button>
            ${!userProfile ? `<button type="button" id="btnArmoryLogin" class="btn btn-sm" style="background:#f59e0b;color:#fff;border-color:#fbbf24;">🔑 Đăng nhập lưu Cloud</button>` : ''}
          </div>
        </div>

        <div class="armory-tabs-bar">
          <div class="sub-tabs" style="margin:0;">
            <button type="button" class="sub-tab ${activeTab === 'outfits' ? 'active' : ''}" data-armory-tab="outfits">🛡 Nhân Vật &amp; Giáp (${unlockedOutfits}/${COMPETITIVE_OUTFITS.length})</button>
            <button type="button" class="sub-tab ${activeTab === 'auras' ? 'active' : ''}" data-armory-tab="auras">✨ Hào Quang VFX (${unlockedAuras}/${COMPETITIVE_AURAS.length})</button>
            <button type="button" class="sub-tab ${activeTab === 'titles' ? 'active' : ''}" data-armory-tab="titles">👑 Danh Hiệu (${unlockedTitles}/${COMPETITIVE_TITLES.length})</button>
            <button type="button" class="sub-tab ${activeTab === 'banners' ? 'active' : ''}" data-armory-tab="banners">🎨 Banner VIP (${unlockedBanners}/${COMPETITIVE_BANNERS.length})</button>
            <button type="button" class="sub-tab ${activeTab === 'tiers' ? 'active' : ''}" data-armory-tab="tiers">🏆 14 Bậc Rank</button>
          </div>
          ${activeTab !== 'tiers' ? `
            <div class="armory-filter-pills">
              <button type="button" class="armory-fp ${activeFilter === 'all' ? 'active' : ''}" data-armory-filter="all">Tất cả</button>
              <button type="button" class="armory-fp ${activeFilter === 'exclusive' ? 'active' : ''}" data-armory-filter="exclusive">✨ Độc quyền / Khó</button>
              <button type="button" class="armory-fp ${activeFilter === 'unlocked' ? 'active' : ''}" data-armory-filter="unlocked">✅ Đã mở</button>
              <button type="button" class="armory-fp ${activeFilter === 'locked' ? 'active' : ''}" data-armory-filter="locked">🔒 Chưa mở</button>
            </div>` : ''}
        </div>

        <div class="armory-scroll-body">
          ${activeTab === 'outfits'
            ? `<div class="armory-outfits-grid">${outfitsHtml}</div>`
            : activeTab === 'auras'
              ? `<div class="armory-outfits-grid">${aurasHtml}</div>`
              : activeTab === 'titles'
                ? `<div class="armory-outfits-grid">${titlesHtml}</div>`
                : activeTab === 'banners'
                  ? `<div class="armory-outfits-grid">${bannersHtml}</div>`
                  : `<div class="armory-tiers-grid">${tiersHtml}</div>`}
        </div>
      </div>`;

    if (burstPreview) {
      const strip = backdrop.querySelector('#armoryLiveBannerStrip');
      if (strip) launchArenaParticlesCanvas(strip, { preset: 'equip_burst', count: 52, durationMs: 1400 });
    }

    backdrop.querySelector('#btnCloseArmory')?.addEventListener('click', () => backdrop.classList.remove('open'));
    backdrop.querySelector('#btnArmoryLogin')?.addEventListener('click', () => {
      backdrop.classList.remove('open');
      onOpenAuth?.();
    });
    backdrop.querySelector('#btnOpenHeroSpotlight')?.addEventListener('click', () => {
      openHeroShowcaseOverlay({
        displayName: myPublicProfile?.displayName || userProfile?.displayName || 'Chiến Binh HSG·OJ',
        username: uname,
        avatarColor: avMeta.color,
        outfitId: activeOutfit,
        titleId: activeTitleId,
        bannerId: activeBannerId,
        auraId: activeAuraId,
        tier: myTier,
        totalPoints,
        solvedCount,
        isAdmin,
      });
    });
    backdrop.querySelectorAll('[data-preview-outfit]').forEach(el => {
      el.addEventListener('click', () => {
        openHeroShowcaseOverlay({
          displayName: myPublicProfile?.displayName || userProfile?.displayName || 'Chiến Binh HSG·OJ',
          username: uname,
          avatarColor: avMeta.color,
          outfitId: el.dataset.previewOutfit,
          titleId: activeTitleId,
          bannerId: activeBannerId,
          auraId: activeAuraId,
          tier: myTier,
          totalPoints,
          solvedCount,
          isAdmin,
        });
      });
    });
    backdrop.querySelectorAll('[data-armory-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.armoryTab;
        renderModal(false);
      });
    });
    backdrop.querySelectorAll('[data-armory-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.armoryFilter;
        renderModal(false);
      });
    });
    backdrop.querySelectorAll('[data-equip-outfit]').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = '⏳ Đang lưu...';
        activeOutfit = btn.dataset.equipOutfit;
        try { await commitCosmetics(); } catch (_) {}
        renderModal(true);
      });
    });
    backdrop.querySelectorAll('[data-equip-aura]').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = '⏳ Đang lưu...';
        activeAuraId = btn.dataset.equipAura;
        try { await commitCosmetics(); } catch (_) {}
        renderModal(true);
      });
    });
    backdrop.querySelectorAll('[data-equip-title]').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = '⏳ Đang lưu...';
        activeTitleId = btn.dataset.equipTitle;
        try { await commitCosmetics(); } catch (_) {}
        renderModal(true);
      });
    });
    backdrop.querySelectorAll('[data-equip-banner]').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.textContent = '⏳ Đang lưu...';
        activeBannerId = btn.dataset.equipBanner;
        try { await commitCosmetics(); } catch (_) {}
        renderModal(true);
      });
    });
  };

  renderModal(false);
  backdrop.classList.add('open');
}

// ----------------------------------------------------------------------------
//  6B. EPIC MULTI-SHAPE CANVAS VFX & HOLOGRAPHIC RANK-UP / VICTORY CEREMONY
// ----------------------------------------------------------------------------
const VFX_PALETTES = {
  default: ['#fde047', '#38bdf8', '#c084fc', '#f59e0b', '#34d399', '#f472b6'],
  equip_burst: ['#fde047', '#22d3ee', '#f472b6', '#a855f7', '#ffffff'],
  galaxy_shower: ['#fef08a', '#38bdf8', '#c084fc', '#ec4899', '#67e8f9', '#fbbf24'],
  phoenix_burst: ['#fef08a', '#f97316', '#ef4444', '#facc15', '#fb7185'],
  x10_victory: ['#fef9c3', '#facc15', '#f97316', '#38bdf8', '#ec4899', '#22c55e'],
};

function drawStar5(g, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.44;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
}

export function launchArenaParticlesCanvas(hostEl, { preset = 'default', colors = null, count = 72, durationMs = 2300 } = {}) {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (!hostEl) return;
    const palette = colors || VFX_PALETTES[preset] || VFX_PALETTES.default;
    const canvas = document.createElement('canvas');
    canvas.className = 'vip-fx-canvas';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = hostEl.clientWidth || window.innerWidth;
    const h = hostEl.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    hostEl.appendChild(canvas);
    const g = canvas.getContext('2d');
    if (!g) { canvas.remove(); return; }
    g.scale(dpr, dpr);

    const cx = w / 2;
    const cy = h * 0.44;
    const parts = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.42;
      const spd = 2.6 + Math.random() * 8.4;
      return {
        x: cx + (Math.random() - 0.5) * 38,
        y: cy + (Math.random() - 0.5) * 28,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.8,
        size: 3 + Math.random() * 5.2,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.26,
        shape: i % 4, // 0=5-star, 1=diamond, 2=petal/ribbon, 3=glowing orb
        twinkle: Math.random() * Math.PI * 2,
      };
    });

    const start = performance.now();
    const tick = (now) => {
      const elapsed = Math.max(0, now - start);
      const p = Math.min(1, elapsed / durationMs);
      g.clearRect(0, 0, w, h);

      // Dual Expanding Chromatic Shockwave Rings
      if (p < 0.52) {
        const rp = Math.max(0, p / 0.52);
        const r = Math.max(1, 20 + rp * Math.min(w, h) * 0.45);
        g.save();
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.strokeStyle = `rgba(253,224,71,${Math.max(0, (1 - rp) * 0.62)})`;
        g.lineWidth = Math.max(1, 5.5 * (1 - rp));
        g.stroke();
        if (rp > 0.14) {
          const rp2 = (rp - 0.14) / 0.86;
          g.beginPath();
          g.arc(cx, cy, Math.max(1, 14 + rp2 * Math.min(w, h) * 0.36), 0, Math.PI * 2);
          g.strokeStyle = `rgba(56,189,248,${Math.max(0, (1 - rp2) * 0.48)})`;
          g.lineWidth = Math.max(1, 3.5 * (1 - rp2));
          g.stroke();
        }
        g.restore();
      }

      const alpha = p < 0.68 ? 1 : (1 - (p - 0.68) / 0.32);
      g.globalCompositeOperation = 'lighter';
      for (const pt of parts) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vx *= 0.98;
        pt.vy = pt.vy * 0.98 + 0.085;
        pt.rot += pt.vrot;
        const tw = 0.65 + 0.35 * Math.sin(elapsed * 0.015 + pt.twinkle);
        g.save();
        g.translate(pt.x, pt.y);
        g.rotate(pt.rot);
        g.globalAlpha = Math.max(0, alpha * tw);
        g.fillStyle = pt.color;
        if (pt.shape === 0) {
          drawStar5(g, pt.size);
        } else if (pt.shape === 1) {
          g.beginPath();
          g.moveTo(0, -pt.size);
          g.lineTo(pt.size * 0.72, 0);
          g.lineTo(0, pt.size);
          g.lineTo(-pt.size * 0.72, 0);
          g.closePath();
          g.fill();
        } else if (pt.shape === 2) {
          g.beginPath();
          g.ellipse(0, 0, pt.size * 0.95, pt.size * 0.42, 0, 0, Math.PI * 2);
          g.fill();
        } else {
          g.beginPath();
          g.arc(0, 0, pt.size * 0.52, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
      }
      g.globalCompositeOperation = 'source-over';
      if (p < 1 && canvas.isConnected) requestAnimationFrame(tick);
      else canvas.remove();
    };
    requestAnimationFrame(tick);
  } catch (_) {}
}

export function triggerRankUpCelebration({
  kicker = 'THĂNG HẠNG ĐẤU TRƯỜNG HSG·OJ!',
  title = '',
  subtitle = '',
  tier = null,
  multiplier = 1,
  username = '',
  avatarColor = '',
} = {}) {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const old = document.getElementById('vipRankUpOverlay');
    if (old) old.remove();
    const t = tier || COMPETITIVE_TIERS[COMPETITIVE_TIERS.length - 1];
    const el = document.createElement('div');
    el.id = 'vipRankUpOverlay';
    el.className = `vip-rankup-overlay ${t.tierCls}`;
    el.innerHTML = `
      <div class="vip-rankup-card">
        <div class="vip-rankup-rays" aria-hidden="true"></div>
        <div class="vip-rankup-emblem-row">
          ${username ? renderCostumedAvatarSvg({ username, avatarColor, tier: t, size: 96, showRankFrame: true }) : ''}
          <div class="vip-rankup-crest">${renderRankCrestSvg(t, 108)}</div>
        </div>
        ${multiplier >= 3 ? `<div class="vip-rankup-mult">⚡ HỆ SỐ ×${multiplier} ĐIỂM XẾP HẠNG!</div>` : ''}
        <div class="vip-rankup-kicker">${esc(kicker)}</div>
        <div class="vip-rankup-title">${esc(title || t.name)}</div>
        <div class="vip-rankup-sub">${esc(subtitle || t.motto)}</div>
        <button type="button" class="btn btn-primary btn-sm vip-rankup-close">✨ Tiếp tục chinh phục</button>
      </div>`;
    document.body.appendChild(el);
    launchArenaParticlesCanvas(el, { preset: multiplier >= 10 ? 'x10_victory' : 'galaxy_shower', count: 96, durationMs: 2800 });
    const close = () => { try { el.remove(); } catch (_) {} };
    el.querySelector('.vip-rankup-close')?.addEventListener('click', close);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    setTimeout(close, 5600);
  } catch (_) {}
}

// ----------------------------------------------------------------------------
//  7. HEAD-TO-HEAD RIVAL DUEL MODAL ("⚔ SO KÈ TRỰC TIẾP")
// ----------------------------------------------------------------------------
export function openRivalDuelModal({ me, rival, meRank, rivalRank, onPickChallenge } = {}) {
  if (!rival) return;
  let backdrop = document.getElementById('rivalDuelBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'rivalDuelBackdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
  }

  const meObj = me || {
    username: 'ban',
    displayName: 'Bạn (Chưa đăng nhập)',
    _totalPts: 0,
    _examPts: 0,
    _rmPts: 0,
    _totalAc: 0,
    currentStreak: 0,
    avatarColor: '#2563eb',
  };

  const meTier = getCompetitiveTier(meObj._totalPts, meObj._totalAc);
  const rvTier = getCompetitiveTier(rival._totalPts, rival._totalAc);

  const metrics = [
    { label: 'Tổng điểm tích lũy', a: Number(meObj._totalPts || 0), b: Number(rival._totalPts || 0), fmt: v => `${v.toFixed(1)}đ` },
    { label: 'Điểm 5 Đề thi thử', a: Number(meObj._examPts || 0), b: Number(rival._examPts || 0), fmt: v => `${v.toFixed(1)}đ` },
    { label: 'Điểm Lộ trình', a: Number(meObj._rmPts || 0), b: Number(rival._rmPts || 0), fmt: v => `${v.toFixed(1)}đ` },
    { label: 'Số bài đạt AC', a: Number(meObj._totalAc || 0), b: Number(rival._totalAc || 0), fmt: v => `${v} bài` },
    { label: 'Chuỗi chăm chỉ', a: Number(meObj.currentStreak || 0), b: Number(rival.currentStreak || 0), fmt: v => `${v} ngày` },
  ];

  const diffPts = Number((Number(rival._totalPts || 0) - Number(meObj._totalPts || 0)).toFixed(2));
  const barsHtml = metrics.map(m => {
    const maxV = Math.max(1, m.a, m.b);
    const pctA = Math.round((m.a / maxV) * 100);
    const pctB = Math.round((m.b / maxV) * 100);
    const winA = m.a > m.b;
    const winB = m.b > m.a;
    return `
      <div class="duel-metric-row">
        <div class="duel-metric-vals">
          <span class="mono ${winA ? 'duel-win' : ''}">${m.fmt(m.a)}</span>
          <span class="duel-metric-lbl">${esc(m.label)}</span>
          <span class="mono ${winB ? 'duel-win' : ''}">${m.fmt(m.b)}</span>
        </div>
        <div class="duel-dual-bar">
          <div class="duel-bar-left"><span style="width:${pctA}%;" class="${winA ? 'is-lead' : ''}"></span></div>
          <div class="duel-bar-right"><span style="width:${pctB}%;" class="${winB ? 'is-lead' : ''}"></span></div>
        </div>
      </div>`;
  }).join('');

  backdrop.innerHTML = `
    <div class="modal duel-modal" style="width:min(640px, 96vw);">
      <div class="modal-hdr">
        <h3 style="margin:0;color:var(--text-strong);font-size:16px;">⚔ Đấu Trường So Kè Trực Tiếp</h3>
        <button type="button" class="btn btn-sm" id="btnCloseDuel">✕</button>
      </div>

      <div class="duel-vs-stage">
        <div class="duel-fighter">
          ${renderCostumedAvatarSvg({ username: meObj.username, avatarColor: meObj.avatarColor, tier: meTier, size: 78, showRankFrame: true })}
          <strong class="duel-fname">${esc(meObj.displayName || meObj.username)}</strong>
          <span class="mono" style="font-size:11.5px;color:var(--text-muted);">${meRank > 0 ? `Hạng #${meRank}` : 'Chưa xếp hạng'}</span>
          ${renderRankTitleBadgeHtml(meTier, 0, { compact: true })}
        </div>

        <div class="duel-vs-emblem">
          <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
            <defs>
              <linearGradient id="vsG1" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#facc15"/><stop offset="50%" stop-color="#ef4444"/><stop offset="100%" stop-color="#9333ea"/>
              </linearGradient>
            </defs>
            <polygon points="32,4 58,20 52,52 32,62 12,52 6,20" fill="url(#vsG1)" stroke="#fef08a" stroke-width="2"/>
            <text x="32" y="39" text-anchor="middle" fill="#ffffff" font-family="Segoe UI,sans-serif" font-size="20" font-weight="900">VS</text>
          </svg>
        </div>

        <div class="duel-fighter">
          ${renderCostumedAvatarSvg({ username: rival.username, avatarColor: rival.avatarColor, tier: rvTier, size: 78, showRankFrame: true, rankPos: rivalRank })}
          <strong class="duel-fname">${esc(rival.displayName || rival.username)}</strong>
          <span class="mono" style="font-size:11.5px;color:var(--text-muted);">Hạng #${rivalRank}</span>
          ${renderRankTitleBadgeHtml(rvTier, 0, { compact: true })}
        </div>
      </div>

      <div class="duel-verdict-banner ${diffPts > 0 ? 'is-chase' : 'is-ahead'}">
        ${diffPts > 0
          ? `🔥 <strong>${esc(rival.displayName || rival.username)}</strong> đang dẫn trước bạn <strong class="mono">${diffPts}đ</strong> — Chỉ cần AC thêm khoảng <strong>${Math.max(1, Math.ceil(diffPts / 50))} bài mức Khá (50đ)</strong> để vượt mặt!`
          : (diffPts < 0
            ? `👑 Bạn đang dẫn trước <strong>${esc(rival.displayName || rival.username)}</strong> tới <strong class="mono">${Math.abs(diffPts)}đ</strong>! Tiếp tục giữ vững phong độ nhé!`
            : `⚡ Hai bạn đang ngang tài ngang sức (<strong class="mono">${Number(meObj._totalPts || 0).toFixed(1)}đ</strong>)! Ai AC bài tiếp theo sẽ vượt lên!`)}
      </div>

      <div class="duel-metrics-list">${barsHtml}</div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px;">
        <a href="#/profile/${encodeURIComponent(rival.username)}" class="btn btn-sm" id="btnDuelViewProfile">👤 Xem Hồ sơ đối thủ</a>
        <div style="display:flex;gap:8px;">
          <button type="button" id="btnDuelRaceNow" class="btn btn-sm btn-primary">⚔ Bốc bài luyện vượt mặt ngay!</button>
        </div>
      </div>
    </div>`;

  backdrop.querySelector('#btnCloseDuel')?.addEventListener('click', () => backdrop.classList.remove('open'));
  backdrop.querySelector('#btnDuelViewProfile')?.addEventListener('click', () => backdrop.classList.remove('open'));
  backdrop.querySelector('#btnDuelRaceNow')?.addEventListener('click', () => {
    backdrop.classList.remove('open');
    onPickChallenge?.();
  });
  backdrop.classList.add('open');
}
