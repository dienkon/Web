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
//  1. 12 HARDCORE COMPETITIVE TIERS (Steeper Gaps · Calibrated for 850+ Probs)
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
    motto: 'Khởi đầu hành trình thuật toán C++17',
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
    minPts: 100,
    minSolved: 5,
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
    minPts: 350,
    minSolved: 14,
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
    minPts: 850,
    minSolved: 30,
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
    minPts: 1800,
    minSolved: 55,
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
    minPts: 3400,
    minSolved: 90,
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
    minPts: 5800,
    minSolved: 140,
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
    minPts: 9200,
    minSolved: 205,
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
    minPts: 14000,
    minSolved: 290,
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
    minPts: 20500,
    minSolved: 400,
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
    minPts: 29000,
    minSolved: 540,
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
    minPts: 39000,
    minSolved: 720,
    defaultOutfit: 'mythic',
    primary: '#7c3aed',
    secondary: '#22d3ee',
    accent: '#fef08a',
    glow: 'rgba(168, 85, 247, 0.78)',
    bgGrad: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 30%, #0891b2 65%, #f59e0b 100%)',
    borderColor: '#fde047',
    textColor: '#ffffff',
    motto: 'Cảnh giới tối hậu · Chinh phục gần trọn vẹn kho báu thuật toán HSG·OJ',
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
//  2. 12 HANDCRAFTED SVG COMPETITIVE OUTFITS / COSTUMES (TRANG PHỤC THI ĐẤU)
//     Note: Every outfit id is <= 7 chars to stay strictly within RTDB 24-char
//     avatarColor limit ("#rrggbb|outfitId").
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
    unlockHint: 'Đạt Chiến Binh Đồng (100đ hoặc 5 AC)',
    desc: 'Áo khoác công nghệ cổ đứng neon kết hợp kính HUD quét thuật toán rực sáng.',
  },
  {
    id: 'guard',
    name: 'Giáp Hộ Vệ Đồng Đỏ',
    rarity: 'Hiếm',
    rarityCls: 'rar-rare',
    unlockTierOrder: 2,
    unlockHint: 'Đạt Hộ Vệ Đồng Đỏ (350đ hoặc 14 AC)',
    desc: 'Chiến giáp đồng đỏ rèn lửa, cầu vai gai phòng vệ & mặt nạ hộ vệ rực ánh hổ phách.',
  },
  {
    id: 'blazer',
    name: 'Đồng Phục Đội Tuyển Chuyên',
    rarity: 'Hiếm',
    rarityCls: 'rar-rare',
    unlockTierOrder: 3,
    unlockHint: 'Đạt Hiệp Sĩ Bạc (850đ hoặc 30 AC)',
    desc: 'Blazer học viện viền kim tuyến bạc, cà vạt đỏ thẫm, kính tri thức & huân chương sao.',
  },
  {
    id: 'paladin',
    name: 'Thánh Giáp Kỵ Sĩ Vàng',
    rarity: 'Sử thi',
    rarityCls: 'rar-epic',
    unlockTierOrder: 4,
    unlockHint: 'Đạt Tinh Anh Vàng (1.800đ hoặc 55 AC)',
    desc: 'Giáp vai hoàng kim chạm khắc hoa văn, áo choàng hiệp sĩ & vương miện nguyệt quế.',
  },
  {
    id: 'ninja',
    name: 'Ảnh Nhẫn Thuật Toán',
    rarity: 'Sử thi',
    rarityCls: 'rar-epic',
    unlockTierOrder: 5,
    unlockHint: 'Đạt Bạch Kim Thuật Toán (3.400đ hoặc 90 AC)',
    desc: 'Trang phục Ảnh Nhẫn ngọc lam, khăn choàng tung bay, mắt phát sáng & song tiêu năng lượng.',
  },
  {
    id: 'emerald',
    name: 'Kiếm Sĩ Lục Bảo Rừng Sâu',
    rarity: 'Sử thi',
    rarityCls: 'rar-epic',
    unlockTierOrder: 6,
    unlockHint: 'Đạt Kiếm Sĩ Lục Bảo (5.800đ hoặc 140 AC)',
    desc: 'Áo choàng lục bảo viền vàng lá, song kiếm tinh thể sau lưng & vương miện ngọc lục bảo.',
  },
  {
    id: 'mage',
    name: 'Pháp Sư Tinh Thể Kim Cương',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    unlockTierOrder: 7,
    unlockHint: 'Đạt Kim Cương HSG Tỉnh (9.200đ hoặc 205 AC)',
    desc: 'Áo choàng pháp sư sao đêm với cổ giáp pha lê & các viên tinh thể lam ngọc bay lơ lửng.',
  },
  {
    id: 'shogun',
    name: 'Chiến Tướng Phượng Hoàng',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    unlockTierOrder: 8,
    unlockHint: 'Đạt Đại Cao Thủ (14.000đ hoặc 290 AC)',
    desc: 'Chiến giáp Shogun đỏ rực lửa phượng hoàng, mũ sừng nhật nguyệt & hào quang hỏa diệm.',
  },
  {
    id: 'warden',
    name: 'Huyết Long Tông Sư VOI',
    rarity: 'Huyền thoại',
    rarityCls: 'rar-legend',
    unlockTierOrder: 9,
    unlockHint: 'Đạt Tông Sư Quốc Gia (20.500đ hoặc 400 AC)',
    desc: 'Giáp Hắc Long nạm vàng rực lửa huyết ngọc, sừng rồng uy nghiêm & khí chất đội tuyển Quốc gia.',
  },
  {
    id: 'emperor',
    name: 'Thần Giáp Thách Đấu Tối Thượng',
    rarity: 'Thần thoại',
    rarityCls: 'rar-mythic',
    unlockTierOrder: 10,
    unlockHint: 'Đạt Thách Đấu Tối Thượng (29.000đ hoặc 540 AC)',
    desc: 'Thần giáp bạch kim - hoàng kim kèm đôi cánh ánh sáng thiên thanh & vương miện 5 đỉnh.',
  },
  {
    id: 'mythic',
    name: 'Tinh Vân Thần Thoại Bất Diệt',
    rarity: 'Tối hậu',
    rarityCls: 'rar-apex',
    unlockTierOrder: 11,
    unlockHint: 'Đạt Thần Thoại Bất Diệt (39.000đ hoặc 720 AC)',
    desc: 'Thánh giáp ngân hà đa sắc, cánh tinh vân cầu vồng & vòng hào quang vũ trụ tối thượng!',
  },
];

export const OUTFITS_MAP = new Map(COMPETITIVE_OUTFITS.map(o => [o.id, o]));

const LOCAL_OUTFIT_STORAGE_KEY = 'hsgoj_equipped_outfit_v1';

// Safely pack/unpack "#rrggbb|outfitId" inside RTDB's avatarColor (max 24 chars!)
export function parseAvatarColorMeta(rawAvatarColor, seedStr = 'U') {
  const str = String(rawAvatarColor || '').trim();
  const [rawColor, rawOutfit] = str.split('|');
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
  return { color, outfitId };
}

export function packAvatarColorMeta(colorHex, outfitId = '') {
  const cleanHex = /^#[0-9a-fA-F]{6}$/.test(String(colorHex || '')) ? String(colorHex) : '#2563eb';
  const cleanOut = outfitId && OUTFITS_MAP.has(outfitId) ? outfitId : '';
  return cleanOut ? `${cleanHex}|${cleanOut}`.slice(0, 24) : cleanHex;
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

export function resolveUserOutfitId(userObj, tier) {
  const parsed = parseAvatarColorMeta(userObj?.avatarColor, userObj?.username);
  if (parsed.outfitId && OUTFITS_MAP.has(parsed.outfitId)) {
    const o = OUTFITS_MAP.get(parsed.outfitId);
    if (tier.order >= o.unlockTierOrder) return o.id;
  }
  if (userObj?.outfitId && OUTFITS_MAP.has(userObj.outfitId)) {
    const o = OUTFITS_MAP.get(userObj.outfitId);
    if (tier.order >= o.unlockTierOrder) return o.id;
  }
  const localO = getSavedLocalOutfit(userObj?.username);
  if (localO && OUTFITS_MAP.has(localO)) {
    const o = OUTFITS_MAP.get(localO);
    if (tier.order >= o.unlockTierOrder) return o.id;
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
//  4. DETAILED SVG COSTUMED AVATAR PORTRAIT + TIER-MATCHED ORNATE FRAME
// ----------------------------------------------------------------------------
export function renderCostumedAvatarSvg({
  username = 'U',
  avatarColor = '#2563eb',
  outfitId = '',
  tier = null,
  totalPoints = 0,
  solvedCount = 0,
  size = 56,
  showRankFrame = true,
  isOnline = false,
  rankPos = 0,
} = {}) {
  const rkTier = tier || getCompetitiveTier(totalPoints, solvedCount);
  const { color } = parseAvatarColorMeta(avatarColor, username);
  const outfit = outfitId && OUTFITS_MAP.has(outfitId) ? outfitId : resolveUserOutfitId({ username, avatarColor }, rkTier);
  const p = nextSvgPrefix('av');
  const initials = esc(String(username || 'U').slice(0, 2).toUpperCase());

  // Deterministic skin/hair hue nuances from username for personality
  let seed = 0;
  for (const ch of String(username || 'HSG')) seed = (seed * 33 + ch.charCodeAt(0)) >>> 0;
  const hairPalette = ['#1e293b', '#312e81', '#0f172a', '#451a03', '#3f1d38', '#1e3a5f'];
  const hairCol = hairPalette[seed % hairPalette.length];

  let bgAura = '';
  let outfitBody = '';
  let headAccessory = '';
  let frontOverlay = '';

  switch (outfit) {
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

  return `
    <svg class="es-avatar-svg ${rkTier.tierCls}" viewBox="0 0 120 120" width="${size}" height="${size}" aria-label="${initials}" role="img">
      <defs>
        <clipPath id="${p}clip"><circle cx="60" cy="60" r="43.5"/></clipPath>
      </defs>
      <g clip-path="url(#${p}clip)">
        ${bgAura}
        ${outfitBody}
        ${faceAndHair}
        ${headAccessory}
        ${frontOverlay}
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
//  6. ARMORY / RANK SHOWCASE & COSTUME WARDROBE MODAL
// ----------------------------------------------------------------------------
export function openRankArmoryModal({
  userProfile = null,
  myPublicProfile = null,
  totalPoints = 0,
  solvedCount = 0,
  onEquipOutfit = null,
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
  let activeOutfit = resolveUserOutfitId({ username: uname, avatarColor: myPublicProfile?.avatarColor }, myTier);
  let activeTab = 'outfits';

  const renderModal = () => {
    const unlockedCount = COMPETITIVE_OUTFITS.filter(o => myTier.order >= o.unlockTierOrder).length;
    const tiersHtml = COMPETITIVE_TIERS.map(t => {
      const reached = myTier.order >= t.order;
      const isCur = myTier.id === t.id;
      return `
        <div class="armory-tier-card ${t.tierCls} ${isCur ? 'is-current' : ''} ${reached ? 'is-reached' : 'is-locked'}">
          <div class="armory-tier-crest-wrap">${renderRankCrestSvg(t, 66)}</div>
          <div class="armory-tier-info">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;">
              ${renderRankTitleBadgeHtml(t, 0, { compact: false, showCrest: false })}
            </div>
            <div class="armory-tier-req mono">${t.minPts === 0 ? 'Khởi điểm' : `${t.minPts.toLocaleString('vi-VN')}đ hoặc ${t.minSolved} AC`}</div>
            <div class="armory-tier-motto">${esc(t.motto)}</div>
            ${isCur
              ? '<span class="armory-status-pill is-now">★ Bậc hiện tại</span>'
              : (reached ? '<span class="armory-status-pill is-ok">✓ Đã chinh phục</span>' : '<span class="armory-status-pill is-lock">🔒 Chưa mở</span>')}
          </div>
        </div>`;
    }).join('');

    const outfitsHtml = COMPETITIVE_OUTFITS.map(o => {
      const unlocked = myTier.order >= o.unlockTierOrder;
      const equipped = activeOutfit === o.id;
      const previewTier = COMPETITIVE_TIERS[o.unlockTierOrder] || myTier;
      return `
        <div class="armory-outfit-card ${equipped ? 'is-equipped' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}">
          <div class="armory-outfit-top">
            <span class="armory-rarity-pill ${o.rarityCls}">${esc(o.rarity)}</span>
            ${equipped ? '<span class="armory-eq-tag">✓ Đang mặc</span>' : ''}
          </div>
          <div class="armory-outfit-preview">
            ${renderCostumedAvatarSvg({
              username: uname,
              avatarColor: avMeta.color,
              outfitId: o.id,
              tier: unlocked ? myTier : previewTier,
              size: 86,
              showRankFrame: true,
            })}
          </div>
          <div class="armory-outfit-name">${esc(o.name)}</div>
          <div class="armory-outfit-desc">${esc(o.desc)}</div>
          <div class="armory-outfit-foot">
            ${unlocked
              ? `<button type="button" class="btn btn-sm ${equipped ? 'btn-soft' : 'btn-primary'}" data-equip-outfit="${o.id}" ${equipped ? 'disabled' : ''} style="width:100%;justify-content:center;">
                  ${equipped ? '✓ Đang trang bị' : '✨ Mặc trang phục này'}
                 </button>`
              : `<div class="armory-lock-hint">🔒 ${esc(o.unlockHint)}</div>`}
          </div>
        </div>`;
    }).join('');

    backdrop.innerHTML = `
      <div class="modal modal-wide armory-modal">
        <div class="modal-hdr">
          <div style="display:flex;align-items:center;gap:10px;">
            ${renderRankCrestSvg(myTier, 38)}
            <div>
              <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">🎭 Đấu Trường Danh Hiệu &amp; Tủ Trang Phục HSG·OJ</h3>
              <div style="font-size:12px;color:var(--text-muted);">
                Tích lũy điểm từ Đề thi &amp; Lộ trình để thăng ${COMPETITIVE_TIERS.length} bậc Rank và mở khóa trọn bộ <strong>${unlockedCount}/${COMPETITIVE_OUTFITS.length}</strong> Trang phục thi đấu!
              </div>
            </div>
          </div>
          <button type="button" class="btn btn-sm" id="btnCloseArmory">✕</button>
        </div>

        <div class="armory-me-strip">
          <div style="display:flex;align-items:center;gap:12px;">
            ${renderCostumedAvatarSvg({
              username: uname,
              avatarColor: avMeta.color,
              outfitId: activeOutfit,
              tier: myTier,
              size: 62,
              showRankFrame: true,
            })}
            <div>
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                <strong style="font-size:15px;color:var(--text-strong);">${esc(myPublicProfile?.displayName || userProfile?.displayName || 'Khách luyện tập')}</strong>
                ${renderRankTitleBadgeHtml(myTier, 0, { compact: false })}
              </div>
              <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">
                ${myTier.nextTier
                  ? `Cần thêm <strong class="mono" style="color:var(--primary);">${myTier.ptsToNext.toLocaleString('vi-VN')}đ</strong> (hoặc <strong>${myTier.acToNext} AC</strong>) để thăng hạng <strong>${esc(myTier.nextTier.name)}</strong>`
                  : '👑 Bạn đã chạm đỉnh tối hậu <strong>Thần Thoại Bất Diệt</strong>!'}
              </div>
              <div class="progress-bar" style="height:6px;margin-top:5px;max-width:340px;">
                <div class="progress-fill" style="width:${myTier.progressPct}%;background:${myTier.bgGrad};"></div>
              </div>
            </div>
          </div>
          ${!userProfile ? `<button type="button" id="btnArmoryLogin" class="btn btn-sm btn-primary">🔑 Đăng nhập để lưu Cloud</button>` : ''}
        </div>

        <div class="sub-tabs" style="margin:10px 0 12px 0;">
          <button type="button" class="sub-tab ${activeTab === 'outfits' ? 'active' : ''}" data-armory-tab="outfits">🛡 Tủ Trang Phục (${unlockedCount}/${COMPETITIVE_OUTFITS.length})</button>
          <button type="button" class="sub-tab ${activeTab === 'tiers' ? 'active' : ''}" data-armory-tab="tiers">🏆 Hệ Thống ${COMPETITIVE_TIERS.length} Bậc Rank &amp; Huy Hiệu</button>
        </div>

        <div class="armory-scroll-body">
          ${activeTab === 'outfits'
            ? `<div class="armory-outfits-grid">${outfitsHtml}</div>`
            : `<div class="armory-tiers-grid">${tiersHtml}</div>`}
        </div>
      </div>`;

    backdrop.querySelector('#btnCloseArmory')?.addEventListener('click', () => backdrop.classList.remove('open'));
    backdrop.querySelector('#btnArmoryLogin')?.addEventListener('click', () => {
      backdrop.classList.remove('open');
      onOpenAuth?.();
    });
    backdrop.querySelectorAll('[data-armory-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.armoryTab;
        renderModal();
      });
    });
    backdrop.querySelectorAll('[data-equip-outfit]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const nextId = btn.dataset.equipOutfit;
        btn.disabled = true;
        btn.textContent = '⏳ Đang mặc...';
        activeOutfit = nextId;
        saveLocalOutfit(uname, nextId);
        if (onEquipOutfit) {
          try { await onEquipOutfit(nextId); } catch (_) {}
        }
        renderModal();
      });
    });
  };

  renderModal();
  backdrop.classList.add('open');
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
