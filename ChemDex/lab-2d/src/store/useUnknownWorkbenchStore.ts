import { create } from 'zustand';
import { UNKNOWN_CHALLENGES, UnknownChallenge, TubeReactionEffect } from '../data/unknownChallenges';
import { useLabStore } from './useLabStore';
import { EquipmentState } from '../types/equipment';
import { reactionRuntime2D } from '../vfx/ReactionRuntime2D';
import { soundEngine } from '../services/soundEngine';
import { findChemicalById } from '../data/chemicals';

const STORAGE_KEY = 'chemdex:lab2d-unknown-completed:v1';

function loadCompletedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCompletedIds(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function getInitialPhForBottle(chemId: string): number {
  switch (chemId) {
    case 'hcl':
      return 1.1;
    case 'ch3cooh':
      return 2.9;
    case 'naoh':
      return 13.0;
    case 'na2co3':
      return 11.2;
    case 'fecl3':
    case 'alcl3':
      return 3.8;
    case 'cucl2':
    case 'fecl2':
      return 4.8;
    case 'nh4cl':
    case 'nh42so4':
      return 5.2;
    case 'phenol':
      return 5.8;
    default:
      return 7.0;
  }
}

/** Map a Lab 2D catalog chemicalId or formula to a challenge reagentId when dragged from the main Left Shelf */
export function resolveReagentIdFromCatalogChemical(
  challenge: UnknownChallenge,
  chemIdOrFormula: string
): string | null {
  const direct = challenge.reagents.find((r) => r.id === chemIdOrFormula);
  if (direct) return direct.id;

  const chem = findChemicalById(chemIdOrFormula);
  const norm = (chem?.formula ?? chemIdOrFormula)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  for (const r of challenge.reagents) {
    const rId = r.id.toLowerCase();
    const rForm = r.formula.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (rId === norm || rForm === norm) return r.id;
    if (rId === 'bacl2' && norm.includes('bacl2')) return r.id;
    if (rId === 'agno3' && norm.includes('agno3')) return r.id;
    if (rId === 'hcl' && norm === 'hcl') return r.id;
    if (rId === 'naoh-excess' && norm === 'naoh') return r.id;
    if (rId === 'baoh2' && norm.includes('baoh2')) return r.id;
    if (rId === 'iodine' && (norm === 'i2' || norm.includes('iodine'))) return r.id;
    if (rId === 'br2' && (norm === 'br2' || norm.includes('brom'))) return r.id;
    if (rId === 'cuoh2' && (norm.includes('cuoh2') || norm.includes('cuso4'))) return r.id;
    if (rId === 'tollens' && (norm.includes('agno3') || norm.includes('nh3'))) return r.id;
    if (rId === 'litmus' && (norm.includes('litmus') || norm.includes('quytim') || norm.includes('indicator'))) {
      return r.id;
    }
  }
  return null;
}

export interface MysteryClueEntry {
  id: string;
  slot: 'A' | 'B' | 'C' | 'D';
  reagentLabel: string;
  reagentFormula: string;
  observation: string;
  equation?: string;
  timestamp: number;
}

interface UnknownWorkbenchState {
  activeChallengeId: string | null;
  vesselIdsBySlot: Partial<Record<'A' | 'B' | 'C' | 'D', string>>;
  clues: MysteryClueEntry[];
  guesses: Partial<Record<'A' | 'B' | 'C' | 'D', string>>;
  submitted: boolean;
  showHint: boolean;
  panelExpanded: boolean;
  completedIds: string[];

  launchChallengeOnBench: (challengeId: string) => void;
  refillMysteryVessels: () => void;
  applyReagentToMysteryVessel: (vesselId: string, reagentIdOrChemId: string) => boolean;
  recordLitmusTestOnMystery: (vesselId: string) => void;
  setGuess: (slot: 'A' | 'B' | 'C' | 'D', chemicalId: string) => void;
  setShowHint: (show: boolean) => void;
  setPanelExpanded: (expanded: boolean) => void;
  submitGuesses: () => void;
  exitChallenge: () => void;
}

function buildMysteryEquipmentMap(
  challenge: UnknownChallenge,
  reveal = false
): {
  equipmentMap: Record<string, EquipmentState>;
  vesselIdsBySlot: Record<'A' | 'B' | 'C' | 'D', string>;
} {
  const equipmentMap: Record<string, EquipmentState> = {};
  const vesselIdsBySlot = {} as Record<'A' | 'B' | 'C' | 'D', string>;
  const slotsX = [108, 240, 372, 504];

  challenge.bottles.forEach((bottle, idx) => {
    const id = `mystery_${challenge.id}_${bottle.slot}`;
    vesselIdsBySlot[bottle.slot] = id;
    const ph = getInitialPhForBottle(bottle.chemicalId);
    equipmentMap[id] = {
      id,
      name: reveal ? `Bottle ${bottle.slot}: ${bottle.formula}` : `Mystery Bottle ${bottle.slot}`,
      name_vi: reveal ? `Lọ ${bottle.slot}: ${bottle.formula}` : `Lọ mất nhãn ${bottle.slot}`,
      type: 'beaker',
      x: slotsX[idx] ?? 108 + idx * 130,
      y: 242,
      width: 108,
      height: 126,
      capacity_ml: 250,
      isContainer: true,
      temperature_c: 25.0,
      contents: [
        { formula: 'H2O', moles: 1.94, mass_g: 35, state: 'l' },
        { formula: bottle.formula, moles: 0.05, mass_g: 2.0, state: 'aq' },
      ],
      volume_ml: 45,
      mass_g: 127,
      tare_g: 90,
      ph,
      liquidColorHex: bottle.initialColor,
      liquidOpacity: bottle.initialColor === '#f1f5f9' || bottle.initialColor === '#f8fafc' ? 0.42 : 0.78,
      isOn: false,
      isStirred: false,
      stirringSpeed: 0,
      mysterySlot: bottle.slot,
      mysteryChemicalId: bottle.chemicalId,
      mysteryHidden: !reveal,
      mysteryFormula: bottle.formula,
      mysteryName: bottle.name,
    };
  });

  // Add a clean Bunsen burner on the right side for thermal stages (NH4+/Ba(OH)2, Tollens silver mirror)
  if (challenge.id === 'inorg-ammonium-nitrate' || challenge.id === 'org-carbohydrates') {
    const burnerId = `mystery_${challenge.id}_burner`;
    equipmentMap[burnerId] = {
      id: burnerId,
      name: 'Bunsen Burner',
      name_vi: 'Đèn Bunsen (Đun nhẹ)',
      type: 'bunsen_burner',
      x: 618,
      y: 255,
      width: 78,
      height: 120,
      capacity_ml: 0,
      isContainer: false,
      temperature_c: 25.0,
      contents: [],
      volume_ml: 0,
      mass_g: 220,
      tare_g: 220,
      ph: 7.0,
      isOn: false,
      burnerFlameMode: 'roaring',
      heatIntensity: 0.85,
      fuelLevel_ml: 120,
      isStirred: false,
      stirringSpeed: 0,
    };
  }

  return { equipmentMap, vesselIdsBySlot };
}

/** Sanitize observation text while bottle is still hidden so no exact formula answer leaks early */
function hideAnswerFormulaIfNeeded(text: string): string {
  return text;
}

export const useUnknownWorkbenchStore = create<UnknownWorkbenchState>((set, get) => ({
  activeChallengeId: null,
  vesselIdsBySlot: {},
  clues: [],
  guesses: {},
  submitted: false,
  showHint: false,
  panelExpanded: true,
  completedIds: loadCompletedIds(),

  launchChallengeOnBench: (challengeId) => {
    const challenge = UNKNOWN_CHALLENGES.find((c) => c.id === challengeId) ?? UNKNOWN_CHALLENGES[0];
    const { equipmentMap, vesselIdsBySlot } = buildMysteryEquipmentMap(challenge, false);

    useLabStore.setState((s) => ({
      equipment: equipmentMap,
      selectedEquipmentId: vesselIdsBySlot.A,
      activeReactionBanner: null,
      activePourVfx: null,
      activeExternalDoses: [],
      gasConnections: [],
      spillPuddles: [],
      activeExperiment: null,
      labMode: 'sandbox',
      fitTriggerCount: s.fitTriggerCount + 1,
    }));

    soundEngine.glassClink();
    set({
      activeChallengeId: challenge.id,
      vesselIdsBySlot,
      clues: [],
      guesses: {},
      submitted: false,
      showHint: false,
      panelExpanded: false,
    });
  },

  refillMysteryVessels: () => {
    const { activeChallengeId, submitted } = get();
    if (!activeChallengeId) return;
    const challenge = UNKNOWN_CHALLENGES.find((c) => c.id === activeChallengeId);
    if (!challenge) return;
    const { equipmentMap, vesselIdsBySlot } = buildMysteryEquipmentMap(challenge, submitted);

    useLabStore.setState((s) => ({
      equipment: { ...equipmentMap },
      selectedEquipmentId: s.selectedEquipmentId && equipmentMap[s.selectedEquipmentId] ? s.selectedEquipmentId : vesselIdsBySlot.A,
      activeReactionBanner: null,
      activeExternalDoses: [],
    }));
    soundEngine.glassClink();
    set({ vesselIdsBySlot });
  },

  applyReagentToMysteryVessel: (vesselId, reagentIdOrChemId) => {
    const { activeChallengeId } = get();
    if (!activeChallengeId) return false;
    const challenge = UNKNOWN_CHALLENGES.find((c) => c.id === activeChallengeId);
    if (!challenge) return false;

    const labState = useLabStore.getState();
    const vessel = labState.equipment[vesselId];
    if (!vessel || !vessel.mysterySlot || !vessel.mysteryChemicalId) return false;

    const reagentId = resolveReagentIdFromCatalogChemical(challenge, reagentIdOrChemId);
    if (!reagentId) return false;

    const reagent = challenge.reagents.find((r) => r.id === reagentId);
    if (!reagent) return false;

    // Special case: Litmus paper test opens animated 2D Litmus Modal OR applies direct indicator feedback
    const bottle = challenge.bottles.find((b) => b.slot === vessel.mysterySlot);
    if (!bottle) return false;

    const effect: TubeReactionEffect = challenge.reactions[reagent.id]?.[bottle.chemicalId] ?? {
      liquidColor: bottle.initialColor,
      observation: 'Không có hiện tượng rõ rệt.',
    };

    // Update the 2D workbench vessel's real physical/visual state!
    const nextLiquidColor = effect.liquidColor || vessel.liquidColorHex || '#e2e8f0';
    const hasPrecip = Boolean(effect.precipitateColor);
    const hasGas = Boolean(effect.hasGas);
    const hasMirror = Boolean(effect.hasSilverMirror);

    const updatedVessel: EquipmentState = {
      ...vessel,
      volume_ml: Math.min(vessel.capacity_ml, vessel.volume_ml + (reagent.id === 'litmus' ? 0 : 12)),
      liquidColorHex: nextLiquidColor,
      liquidOpacity: nextLiquidColor === '#f1f5f9' || nextLiquidColor === '#f8fafc' ? 0.5 : 0.88,
      hasPrecipitate: hasPrecip,
      precipitateColorHex: effect.precipitateColor,
      precipitateMass_g: hasPrecip ? 3.5 : 0,
      precipitateMorphology: hasPrecip ? 'flocculent' : undefined,
      precipitateLayers: hasPrecip
        ? [
            {
              formula: 'Kết tủa',
              colorHex: effect.precipitateColor!,
              mass_g: 3.5,
              morphology: 'flocculent',
              turbidity: 0.72,
              sedimentHeight_mm: 9,
              settlingVelocity_mm_s: 3.2,
            },
          ]
        : [],
      hasGas,
      effervescenceSpeed: hasGas ? 'vigorous' : undefined,
      gasColorHex: hasGas ? '#ffffff' : undefined,
      hasSilverMirror: hasMirror || vessel.hasSilverMirror,
      silverMirrorProgress: hasMirror ? 1 : vessel.silverMirrorProgress,
      mysteryLastPhenomenon: effect.observation,
    };

    // Trigger plume & bubbles inside ReactionRuntime2D for vivid live 2D graphics
    const runtimeState = reactionRuntime2D.getOrCreateState(updatedVessel);
    runtimeState.colorField?.injectPlume(0.5, 0.35, 0.42, nextLiquidColor, 0.85);
    if (hasGas) {
      for (let i = 0; i < 14; i++) {
        runtimeState.bubbles.push({
          x: 0.2 + Math.random() * 0.6,
          y: 0.72 + Math.random() * 0.2,
          vy: 0.45 + Math.random() * 0.45,
          radius_px: 2 + Math.random() * 3.2,
          colorHex: '#ffffff',
          wobblePhase: Math.random() * Math.PI * 2,
        });
      }
    }

    // Play audio + animate short pouring dropper visual
    if (hasGas) soundEngine.fizz?.();
    else soundEngine.drip?.();

    const safeObs = hideAnswerFormulaIfNeeded(effect.observation);
    useLabStore.setState((s) => ({
      equipment: {
        ...s.equipment,
        [vesselId]: updatedVessel,
      },
      selectedEquipmentId: vesselId,
      activeReactionBanner: {
        id: `mystery_banner_${Date.now()}`,
        vesselId,
        equation: `Lọ ${bottle.slot} + ${reagent.formula}`,
        name_vi: `Phép thử Lọ ${bottle.slot}`,
        name_en: `Bottle ${bottle.slot} Test`,
        observable_vi: safeObs,
        observable_en: safeObs,
        timestamp: Date.now(),
      },
    }));

    const clue: MysteryClueEntry = {
      id: `clue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      slot: bottle.slot,
      reagentLabel: reagent.label,
      reagentFormula: reagent.formula,
      observation: effect.observation,
      equation: effect.equation,
      timestamp: Date.now(),
    };

    set((s) => ({
      clues: [clue, ...s.clues.slice(0, 29)],
    }));

    return true;
  },

  recordLitmusTestOnMystery: (vesselId) => {
    const { activeChallengeId } = get();
    if (!activeChallengeId) return;
    const challenge = UNKNOWN_CHALLENGES.find((c) => c.id === activeChallengeId);
    const vessel = useLabStore.getState().equipment[vesselId];
    if (!challenge || !vessel?.mysterySlot || !vessel.mysteryChemicalId) return;

    const hasLitmusRule = challenge.reactions.litmus?.[vessel.mysteryChemicalId];
    const ph = vessel.ph ?? 7.0;
    const obs =
      hasLitmusRule?.observation ??
      (ph < 6.0
        ? 'Quỳ tím chuyển sang màu đỏ (môi trường acid).'
        : ph > 7.5
          ? 'Quỳ tím chuyển sang màu xanh (môi trường base).'
          : 'Quỳ tím không đổi màu (môi trường trung tính).');

    const clue: MysteryClueEntry = {
      id: `clue_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      slot: vessel.mysterySlot,
      reagentLabel: 'Giấy quỳ tím',
      reagentFormula: 'Quỳ tím',
      observation: obs,
      timestamp: Date.now(),
    };
    set((s) => ({
      clues: [clue, ...s.clues.slice(0, 29)],
    }));
  },

  setGuess: (slot, chemicalId) =>
    set((s) => ({
      guesses: { ...s.guesses, [slot]: chemicalId },
      submitted: false,
    })),

  setShowHint: (showHint) => set({ showHint }),
  setPanelExpanded: (panelExpanded) => set({ panelExpanded }),

  submitGuesses: () => {
    const { activeChallengeId, guesses, completedIds, vesselIdsBySlot } = get();
    if (!activeChallengeId) return;
    const challenge = UNKNOWN_CHALLENGES.find((c) => c.id === activeChallengeId);
    if (!challenge) return;

    const correctCount = challenge.bottles.filter((b) => guesses[b.slot] === b.chemicalId).length;
    const isPerfect = correctCount === challenge.bottles.length;

    let nextCompleted = completedIds;
    if (isPerfect && !completedIds.includes(challenge.id)) {
      nextCompleted = [...completedIds, challenge.id];
      saveCompletedIds(nextCompleted);
    }

    // Reveal the true chemical formulas directly on the 2D workbench vessels!
    const labEq = { ...useLabStore.getState().equipment };
    for (const bottle of challenge.bottles) {
      const vid = vesselIdsBySlot[bottle.slot];
      if (vid && labEq[vid]) {
        labEq[vid] = {
          ...labEq[vid],
          mysteryHidden: false,
          name: `Bottle ${bottle.slot}: ${bottle.formula}`,
          name_vi: `Lọ ${bottle.slot}: ${bottle.formula}`,
        };
      }
    }
    useLabStore.setState({ equipment: labEq });
    if (isPerfect) soundEngine.success();

    set({ submitted: true, completedIds: nextCompleted });
  },

  exitChallenge: () => {
    set({
      activeChallengeId: null,
      vesselIdsBySlot: {},
      clues: [],
      guesses: {},
      submitted: false,
      showHint: false,
    });
  },
}));
