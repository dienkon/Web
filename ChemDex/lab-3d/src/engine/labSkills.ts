import { create } from 'zustand';
import { uiText } from '../utils/uiText';

export type LabSkillDomain = 'thermal' | 'spectroscopy' | 'combustion' | 'techniques' | 'safety';

export interface FlameAtlasEntry {
  key: string;
  symbol: string;
  name_vi: string;
  name_en: string;
  colorHex: string;
  wavelengthLabel: string;
  sampleFormula: string;
  category: 'emission' | 'pyro' | 'vapor';
}

export const FLAME_ATLAS_ENTRIES: FlameAtlasEntry[] = [
  { key: 'Na', symbol: 'Na⁺', name_vi: uiText('Vàng rực Natri'), name_en: 'Sodium Yellow', colorHex: '#f59e0b', wavelengthLabel: '589 nm', sampleFormula: 'NaCl', category: 'emission' },
  { key: 'K', symbol: 'K⁺', name_vi: uiText('Tím hoa cà Kali'), name_en: 'Potassium Lilac', colorHex: '#c084fc', wavelengthLabel: '404 / 766 nm', sampleFormula: 'KI', category: 'emission' },
  { key: 'Cu', symbol: 'Cu²⁺', name_vi: uiText('Xanh ngọc Đồng'), name_en: 'Copper Emerald', colorHex: '#10b981', wavelengthLabel: '510–538 nm', sampleFormula: 'CuSO4', category: 'emission' },
  { key: 'Ca', symbol: 'Ca²⁺', name_vi: uiText('Đỏ cam Canxi'), name_en: 'Calcium Brick-Red', colorHex: '#ea580c', wavelengthLabel: '622 nm', sampleFormula: 'CaCl2', category: 'emission' },
  { key: 'Ba', symbol: 'Ba²⁺', name_vi: uiText('Xanh táo Bari'), name_en: 'Barium Apple-Green', colorHex: '#84cc16', wavelengthLabel: '524 nm', sampleFormula: 'BaCl2', category: 'emission' },
  { key: 'Mg', symbol: 'Mg', name_vi: uiText('Chớp trắng Magiê'), name_en: 'Magnesium Flash', colorHex: '#f8fafc', wavelengthLabel: '3100 °C UV', sampleFormula: 'Mg (ribbon)', category: 'pyro' },
  { key: 'Fe', symbol: 'Fe', name_vi: uiText('Mưa tia lửa Sắt'), name_en: 'Iron Sparklers', colorHex: '#fbbf24', wavelengthLabel: '1550 °C', sampleFormula: 'Fe (filings)', category: 'pyro' },
  { key: 'S', symbol: 'S', name_vi: uiText('Xanh lam Lưu huỳnh'), name_en: 'Sulfur Sapphire', colorHex: '#3b82f6', wavelengthLabel: '394–445 nm', sampleFormula: 'S', category: 'vapor' },
  { key: 'I2', symbol: 'I₂', name_vi: uiText('Hơi tím Iodine'), name_en: 'Iodine Violet Plume', colorHex: '#a855f7', wavelengthLabel: 'Thăng hoa', sampleFormula: 'I2 (solid)', category: 'vapor' },
  { key: 'Zn', symbol: 'Zn', name_vi: uiText('Xanh trắng Kẽm'), name_en: 'Zinc Blue-White', colorHex: '#67e8f9', wavelengthLabel: '481 nm', sampleFormula: 'Zn', category: 'pyro' },
];

export interface SkillDomainMeta {
  id: LabSkillDomain;
  name_vi: string;
  name_en: string;
  desc_vi: string;
  desc_en: string;
  accent: string;
  maxXp: number;
}

export const SKILL_DOMAINS: SkillDomainMeta[] = [
  {
    id: 'thermal',
    name_vi: uiText('Làm chủ đèn cồn & nhiệt'),
    name_en: 'Burner & Thermal Control',
    desc_vi: uiText('Châm lửa, chỉnh bấc, đậy nắp tắt đèn và nạp cồn an toàn.'),
    desc_en: 'Ignite, adjust wick, snuff with cap, and refuel safely.',
    accent: '#f59e0b',
    maxXp: 100,
  },
  {
    id: 'spectroscopy',
    name_vi: uiText('Quang phổ màu ngọn lửa'),
    name_en: 'Flame Spectroscopy',
    desc_vi: uiText('Nhận biết ion kim loại qua sắc lửa & kính lọc Coban.'),
    desc_en: 'Identify metal ions via emission spectra & Cobalt Glass.',
    accent: '#a855f7',
    maxXp: 150,
  },
  {
    id: 'combustion',
    name_vi: uiText('Phản ứng cháy & Tia lửa'),
    name_en: 'Combustion & Pyrotechnics',
    desc_vi: uiText('Thực hiện các phản ứng đốt kim loại, phi kim và thăng hoa.'),
    desc_en: 'Run metal combustion, sparklers, and thermal sublimation.',
    accent: '#ef4444',
    maxXp: 120,
  },
  {
    id: 'techniques',
    name_vi: uiText('Kỹ năng thao tác 3D'),
    name_en: '3D Lab Techniques',
    desc_vi: uiText('Pha trộn, khuấy đũa, xúc thìa thử lửa và thao tác dụng cụ.'),
    desc_en: 'Mix reagents, stir, dip spatula in flame, and operate tools.',
    accent: '#06b6d4',
    maxXp: 120,
  },
  {
    id: 'safety',
    name_vi: uiText('An toàn phòng thí nghiệm'),
    name_en: 'Lab Safety Protocol',
    desc_vi: uiText('Xử lý tràn đổ, tuân thủ quy tắc tắt lửa trước khi châm cồn.'),
    desc_en: 'Clean spills and follow open-flame safety procedures.',
    accent: '#10b981',
    maxXp: 100,
  },
];

export interface LabBadgeDef {
  id: string;
  title_vi: string;
  title_en: string;
  desc_vi: string;
  desc_en: string;
  icon: string;
}

export const LAB_BADGES: LabBadgeDef[] = [
  {
    id: 'first_flame',
    title_vi: uiText('Người giữ lửa'),
    title_en: 'Flame Keeper',
    desc_vi: uiText('Bật và tắt đèn cồn thành công'),
    desc_en: 'Ignited and snuffed an alcohol lamp',
    icon: '🔥',
  },
  {
    id: 'safe_refuel',
    title_vi: uiText('Châm cồn chuẩn mực'),
    title_en: 'Safe Refueler',
    desc_vi: uiText('Nạp cồn vào đèn khi đèn đã tắt hoàn toàn'),
    desc_en: 'Refueled an unlit alcohol burner safely',
    icon: '⛽',
  },
  {
    id: 'cobalt_optician',
    title_vi: uiText('Chuyên gia kính Coban'),
    title_en: 'Cobalt Optics Master',
    desc_vi: uiText('Dùng kính lọc Coban quan sát quang phổ Na⁺ / K⁺'),
    desc_en: 'Used Cobalt Glass filter during an active flame test',
    icon: '🔮',
  },
  {
    id: 'spectrum_hunter',
    title_vi: uiText('Săn màu quang phổ'),
    title_en: 'Spectrum Hunter',
    desc_vi: uiText('Khám phá ít nhất 4 màu ngọn lửa ion kim loại'),
    desc_en: 'Discovered at least 4 distinct metal flame colors',
    icon: '🌈',
  },
  {
    id: 'pyro_scientist',
    title_vi: uiText('Nghệ sĩ tia lửa'),
    title_en: 'Pyrotechnic Chemist',
    desc_vi: uiText('Thực hiện phản ứng đốt Mg hoặc mưa tia lửa Fe'),
    desc_en: 'Triggered Magnesium flash or Iron sparkler combustion',
    icon: '✨',
  },
  {
    id: 'spatula_pro',
    title_vi: uiText('Thìa thử lửa điêu luyện'),
    title_en: 'Flame Dip Virtuoso',
    desc_vi: uiText('Dùng thìa xúc hóa chất rắn đưa trực tiếp vào ngọn lửa'),
    desc_en: 'Dipped a loaded spatula directly into the burner flame',
    icon: '🥄',
  },
];

export interface SkillUnlockNotice {
  id: string;
  title_vi: string;
  title_en: string;
  detail_vi: string;
  detail_en: string;
  icon: string;
  timestamp: number;
}

export interface LabSkillsSnapshot {
  xp: Record<LabSkillDomain, number>;
  discoveredFlames: string[];
  unlockedBadges: string[];
  actionCounts: Record<string, number>;
}

const STORAGE_KEY = 'chemdex_lab_skills_v1';

const EMPTY_XP: Record<LabSkillDomain, number> = {
  thermal: 0,
  spectroscopy: 0,
  combustion: 0,
  techniques: 0,
  safety: 0,
};

function loadPersistedSkills(): LabSkillsSnapshot {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) {
      return { xp: { ...EMPTY_XP }, discoveredFlames: [], unlockedBadges: [], actionCounts: {} };
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { xp: { ...EMPTY_XP }, discoveredFlames: [], unlockedBadges: [], actionCounts: {} };
    const parsed = JSON.parse(raw) as Partial<LabSkillsSnapshot>;
    return {
      xp: { ...EMPTY_XP, ...(parsed.xp || {}) },
      discoveredFlames: Array.isArray(parsed.discoveredFlames) ? parsed.discoveredFlames : [],
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      actionCounts: parsed.actionCounts && typeof parsed.actionCounts === 'object' ? parsed.actionCounts : {},
    };
  } catch {
    return { xp: { ...EMPTY_XP }, discoveredFlames: [], unlockedBadges: [], actionCounts: {} };
  }
}

function savePersistedSkills(snap: LabSkillsSnapshot): void {
  try {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined' || !localStorage) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage quota or headless restrictions
  }
}

export function getLabRank(totalXp: number): { level: number; title_vi: string; title_en: string; nextLevelXp: number; prevLevelXp: number } {
  const tiers = [
    { min: 0, level: 1, title_vi: uiText('Thực tập sinh Lab'), title_en: 'Lab Apprentice' },
    { min: 60, level: 2, title_vi: uiText('Kỹ thuật viên Hóa học'), title_en: 'Lab Technician' },
    { min: 150, level: 3, title_vi: uiText('Chuyên viên Thí nghiệm'), title_en: 'Experimentalist' },
    { min: 280, level: 4, title_vi: uiText('Nhà Quang phổ học'), title_en: 'Spectroscopist' },
    { min: 450, level: 5, title_vi: uiText('Bậc thầy Phòng Lab 3D'), title_en: '3D Lab Master' },
  ];
  let current = tiers[0];
  let nextMin = tiers[1].min;
  for (let i = 0; i < tiers.length; i++) {
    if (totalXp >= tiers[i].min) {
      current = tiers[i];
      nextMin = tiers[i + 1]?.min ?? tiers[i].min + 150;
    }
  }
  return { level: current.level, title_vi: current.title_vi, title_en: current.title_en, nextLevelXp: nextMin, prevLevelXp: current.min };
}

export interface LabSkillsStore extends LabSkillsSnapshot {
  recentUnlock: SkillUnlockNotice | null;
  dismissUnlock: () => void;
  recordAction: (action: string, payload?: { discoveryKey?: string; domain?: LabSkillDomain; xpGain?: number }) => void;
  resetSkills: () => void;
}

const initial = loadPersistedSkills();

export const useLabSkillsStore = create<LabSkillsStore>((set, get) => ({
  ...initial,
  recentUnlock: null,
  dismissUnlock: () => set({ recentUnlock: null }),
  recordAction: (action, payload) => {
    const state = get();
    const xp = { ...state.xp };
    const discoveredFlames = [...state.discoveredFlames];
    const unlockedBadges = [...state.unlockedBadges];
    const actionCounts = { ...state.actionCounts, [action]: (state.actionCounts[action] ?? 0) + 1 };
    let notice: SkillUnlockNotice | null = state.recentUnlock;

    const addXp = (domain: LabSkillDomain, amount: number) => {
      const meta = SKILL_DOMAINS.find(d => d.id === domain);
      const cap = meta ? meta.maxXp : 150;
      xp[domain] = Math.min(cap, (xp[domain] ?? 0) + amount);
    };

    const unlockBadge = (badgeId: string) => {
      if (unlockedBadges.includes(badgeId)) return;
      unlockedBadges.push(badgeId);
      const def = LAB_BADGES.find(b => b.id === badgeId);
      if (def) {
        notice = {
          id: `badge_${badgeId}_${Date.now()}`,
          title_vi: uiText(`Mở khóa kỹ năng: ${def.title_vi}`),
          title_en: `Skill Unlocked: ${def.title_en}`,
          detail_vi: def.desc_vi,
          detail_en: def.desc_en,
          icon: def.icon,
          timestamp: Date.now(),
        };
      }
    };

    if (payload?.domain && payload.xpGain) {
      addXp(payload.domain, payload.xpGain);
    }

    switch (action) {
      case 'burner_ignite':
        addXp('thermal', actionCounts[action] <= 3 ? 12 : 4);
        break;
      case 'burner_snuff':
        addXp('thermal', actionCounts[action] <= 3 ? 12 : 4);
        addXp('safety', 6);
        if ((actionCounts.burner_ignite ?? 0) >= 1) unlockBadge('first_flame');
        break;
      case 'burner_intensity':
        addXp('thermal', actionCounts[action] <= 4 ? 6 : 2);
        break;
      case 'burner_refuel_safe':
        addXp('thermal', 15);
        addXp('safety', 18);
        unlockBadge('safe_refuel');
        break;
      case 'flame_test_reaction':
        addXp('spectroscopy', 16);
        addXp('techniques', 6);
        break;
      case 'combustion_reaction':
        addXp('combustion', 18);
        addXp('techniques', 6);
        break;
      case 'sublimation_reaction':
        addXp('combustion', 15);
        addXp('spectroscopy', 8);
        break;
      case 'cobalt_glass_flame':
        addXp('spectroscopy', 20);
        unlockBadge('cobalt_optician');
        break;
      case 'spatula_flame_dip':
        addXp('techniques', 20);
        addXp('spectroscopy', 10);
        unlockBadge('spatula_pro');
        break;
      case 'vessel_mix':
        addXp('techniques', actionCounts[action] <= 6 ? 8 : 3);
        break;
      case 'vessel_stir':
        addXp('techniques', actionCounts[action] <= 5 ? 6 : 2);
        break;
      case 'spill_clean':
        addXp('safety', 12);
        break;
      default:
        break;
    }

    if (payload?.discoveryKey) {
      const key = payload.discoveryKey;
      const atlasEntry = FLAME_ATLAS_ENTRIES.find(e => e.key === key);
      if (atlasEntry && !discoveredFlames.includes(key)) {
        discoveredFlames.push(key);
        addXp(atlasEntry.category === 'emission' ? 'spectroscopy' : 'combustion', 20);
        notice = {
          id: `flame_${key}_${Date.now()}`,
          title_vi: uiText(`Khám phá phổ lửa mới: ${atlasEntry.symbol}`),
          title_en: `New Flame Spectrum: ${atlasEntry.symbol}`,
          detail_vi: uiText(`${atlasEntry.name_vi} (${atlasEntry.wavelengthLabel})`),
          detail_en: `${atlasEntry.name_en} (${atlasEntry.wavelengthLabel})`,
          icon: '🌈',
          timestamp: Date.now(),
        };
      }
      if (key === 'Mg' || key === 'Fe') {
        unlockBadge('pyro_scientist');
      }
      const emissionKeys = ['Na', 'K', 'Cu', 'Ca', 'Ba'];
      const emissionCount = emissionKeys.filter(k => discoveredFlames.includes(k)).length;
      if (emissionCount >= 4) {
        unlockBadge('spectrum_hunter');
      }
    }

    const nextSnap: LabSkillsSnapshot = { xp, discoveredFlames, unlockedBadges, actionCounts };
    savePersistedSkills(nextSnap);
    set({ ...nextSnap, recentUnlock: notice });
  },
  resetSkills: () => {
    const empty: LabSkillsSnapshot = { xp: { ...EMPTY_XP }, discoveredFlames: [], unlockedBadges: [], actionCounts: {} };
    savePersistedSkills(empty);
    set({ ...empty, recentUnlock: null });
  },
}));
