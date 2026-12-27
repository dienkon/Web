import { create } from 'zustand';

export type QualityTier = 'potato' | 'low' | 'medium' | 'high' | 'ultra';
export type QualityPreference = 'auto' | QualityTier;

export interface QualitySettings {
  dprMax: number;
  glassTransmission: boolean;
  transmissionResolutionScale: number;
  usePostFX: boolean;
  useN8AO: boolean;
  useBloom: boolean;
  useSMAA: boolean;
  useVignette: boolean;
  particleMultiplier: number;
  maxLiveParticles: number;
  tableReflector: boolean;
  heatHaze: boolean;
  shadowBudget: number; // Add shadow budgeting
}

export const QUALITY_CONFIGS: Record<QualityTier, QualitySettings> = {
  ultra: {
    dprMax: 2.0,
    glassTransmission: true,
    transmissionResolutionScale: 1.0,
    usePostFX: true,
    useN8AO: true,
    useBloom: true,
    useSMAA: true,
    useVignette: true,
    particleMultiplier: 1.25,
    maxLiveParticles: 3000,
    tableReflector: true,
    heatHaze: true,
    shadowBudget: 2048,
  },
  high: {
    dprMax: 1.5,
    glassTransmission: true,
    transmissionResolutionScale: 0.85,
    usePostFX: true,
    useN8AO: false,
    useBloom: true,
    useSMAA: true,
    useVignette: false,
    particleMultiplier: 0.85,
    maxLiveParticles: 1800,
    tableReflector: false,
    heatHaze: true,
    shadowBudget: 2048,
  },
  medium: {
    dprMax: 1.5,
    glassTransmission: false,
    transmissionResolutionScale: 0.65,
    usePostFX: true,
    useN8AO: false,
    useBloom: true,
    useSMAA: true,
    useVignette: false,
    particleMultiplier: 0.55,
    maxLiveParticles: 1000,
    tableReflector: false,
    heatHaze: false,
    shadowBudget: 1024,
  },
  low: {
    dprMax: 1.25,
    glassTransmission: false,
    transmissionResolutionScale: 0.35,
    usePostFX: false,
    useN8AO: false,
    useBloom: false,
    useSMAA: false,
    useVignette: false,
    particleMultiplier: 0.35,
    maxLiveParticles: 550,
    tableReflector: false,
    heatHaze: false,
    shadowBudget: 1024,
  },
  potato: {
    dprMax: 0.75,
    glassTransmission: false,
    transmissionResolutionScale: 0.1,
    usePostFX: false,
    useN8AO: false,
    useBloom: false,
    useSMAA: false,
    useVignette: false,
    particleMultiplier: 0.1,
    maxLiveParticles: 100,
    tableReflector: false,
    heatHaze: false,
    shadowBudget: 0, // No shadows
  }
};

const STORAGE_KEY = 'chemlab_vfx_quality_preference';

function getInitialPreference(): QualityPreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as QualityPreference;
    if (['auto', 'potato', 'low', 'medium', 'high', 'ultra'].includes(saved)) {
      return saved;
    }
  } catch {
    // fallback if localStorage not accessible
  }
  return 'auto';
}

interface QualityStoreState {
  readablePrecipitates: boolean;
  setReadablePrecipitates: (enabled: boolean) => void;
  rendererClass: 'unknown' | 'software' | 'hardware';
  configureRenderer: (renderer: string) => void;
  preference: QualityPreference;
  effectiveTier: QualityTier;
  setPreference: (pref: QualityPreference) => void;
  setEffectiveTier: (tier: QualityTier) => void;
  handlePerformanceDecline: () => void;
  handlePerformanceIncline: () => void;
}

function isMobileOrLowPowerDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

function defaultAutoTier(rendererClass: 'unknown' | 'software' | 'hardware'): QualityTier {
  if (rendererClass === 'software') return 'potato';
  if (isMobileOrLowPowerDevice()) return 'medium';
  return 'high';
}

export const useQualityStore = create<QualityStoreState>((set, get) => ({
  readablePrecipitates: true,
  setReadablePrecipitates: readablePrecipitates => set({ readablePrecipitates }),
  rendererClass: 'unknown',
  configureRenderer: (renderer) => {
    const software = /SwiftShader|llvmpipe|software|Microsoft Basic/i.test(renderer);
    const mobileGpu = /Mali|Adreno|PowerVR|Apple GPU/i.test(renderer) || isMobileOrLowPowerDevice();
    const { preference } = get();
    set({
      rendererClass: software ? 'software' : 'hardware',
      ...(preference === 'auto' && software
        ? { effectiveTier: 'potato' as const }
        : preference === 'auto' && mobileGpu
          ? { effectiveTier: 'low' as const }
          : {}),
    });
  },
  preference: getInitialPreference(),
  effectiveTier: getInitialPreference() === 'auto' ? defaultAutoTier('unknown') : getInitialPreference() as QualityTier,
  setPreference: (preference: QualityPreference) => {
    try {
      localStorage.setItem(STORAGE_KEY, preference);
    } catch {}
    if (preference === 'auto') {
      set({ preference, effectiveTier: defaultAutoTier(get().rendererClass) });
    } else {
      set({ preference, effectiveTier: preference });
    }
  },
  setEffectiveTier: (effectiveTier: QualityTier) => {
    set({ effectiveTier });
  },
  handlePerformanceDecline: () => {
    const { preference, effectiveTier } = get();
    if (preference !== 'auto') return;
    if (effectiveTier === 'ultra') {
      set({ effectiveTier: 'high' });
    } else if (effectiveTier === 'high') {
      set({ effectiveTier: 'medium' });
    } else if (effectiveTier === 'medium') {
      set({ effectiveTier: 'low' });
    } else if (effectiveTier === 'low') {
      set({ effectiveTier: 'potato' });
    }
  },
  handlePerformanceIncline: () => {
    const { preference, effectiveTier, rendererClass } = get();
    if (preference !== 'auto' || rendererClass === 'software') return;
    if (effectiveTier === 'potato') {
      set({ effectiveTier: 'low' });
    } else if (effectiveTier === 'low') {
      set({ effectiveTier: 'medium' });
    } else if (effectiveTier === 'medium') {
      set({ effectiveTier: 'high' });
    } else if (effectiveTier === 'high') {
      set({ effectiveTier: 'ultra' });
    }
  },
}));

export function getQualitySettings(tier: QualityTier): QualitySettings {
  return QUALITY_CONFIGS[tier] || QUALITY_CONFIGS.high;
}
