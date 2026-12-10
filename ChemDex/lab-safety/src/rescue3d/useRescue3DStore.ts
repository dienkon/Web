import { create } from 'zustand';
import { soundManager, type SoundEffect } from '../audio/soundManager';
import {
  RESCUE_MISSIONS,
  evaluateWrongTool,
} from './rescue3dMissions';
import {
  RESCUE_TOOLS,
  type RescueCameraMode,
  type RescueFeedbackToast,
  type RescueFocusTarget,
  type RescueHazardRuntime,
  type RescueMistakeEntry,
  type RescuePhase,
  type RescueProgressRecord,
  type RescueToolId,
} from './rescue3dTypes';

const STORAGE_KEY = 'chemdex:lab-rescue-3d:v2';

function playSfx(name: SoundEffect, muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    soundManager.play(name);
  } catch {
    // ignore headless/audio errors
  }
}

/** High-frequency 60Hz mutable player & aim state so Three.js never triggers React re-renders per frame */
export const rescueAvatarRef = {
  x: 0,
  y: 0,
  z: 5.4,
  yaw: 0,
  pitch: -0.04,
  rotY: 0,
  eyeHeight: 1.62,
  isMoving: false,
  isSprinting: false,
  isCrouching: false,
  isSpraying: false,
  pointerLocked: false,
  target: null as { x: number; z: number; autoAction?: { type: 'ppe' | 'tool' | 'hazard'; id: string } } | null,
  joystick: { x: 0, z: 0 },
  dpad: { x: 0, z: 0 },
  lookDelta: { x: 0, y: 0 },
};

function loadProgress(): RescueProgressRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('chemdex:lab-rescue-3d:v1');
    if (!raw) return { completedMissionIds: [], bestScores: {}, bestStars: {} };
    const parsed = JSON.parse(raw);
    return {
      completedMissionIds: Array.isArray(parsed.completedMissionIds) ? parsed.completedMissionIds : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
    };
  } catch {
    return { completedMissionIds: [], bestScores: {}, bestStars: {} };
  }
}

function saveProgress(next: RescueProgressRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function buildRuntimeHazards(missionIndex: number): RescueHazardRuntime[] {
  const mission = RESCUE_MISSIONS[missionIndex] ?? RESCUE_MISSIONS[0];
  return mission.hazards.map((h) => ({
    ...h,
    intensity: 1,
    progress: 0,
    solved: false,
    flareUntil: 0,
  }));
}

let toastSeq = 1;
let lastWrongPenaltyAt = 0;

export interface Rescue3DState {
  missionIndex: number;
  phase: RescuePhase;
  cameraMode: RescueCameraMode;
  timeRemaining: number;
  integrity: number; // 0..100 Lab Safety Integrity
  score: number;
  combo: number;
  hasPPE: boolean;
  carriedTool: RescueToolId | null;
  isUsingTool: boolean;
  flashlightOn: boolean;
  fumeHoodClosed: boolean;
  eyewashActive: boolean;
  gasValveClosed: boolean;
  hazards: RescueHazardRuntime[];
  mistakes: RescueMistakeEntry[];
  toast: RescueFeedbackToast | null;
  focusedTarget: RescueFocusTarget | null;
  muted: boolean;
  progress: RescueProgressRecord;
  minimapExpanded: boolean;

  // Actions
  selectMission: (index: number, startImmediately?: boolean) => void;
  startMission: () => void;
  restartMission: () => void;
  nextMission: () => void;
  setCameraMode: (mode: RescueCameraMode) => void;
  setMinimapExpanded: (expanded: boolean) => void;
  toggleFlashlight: () => void;
  setUsingTool: (active: boolean) => void;
  setFocusedTarget: (target: RescueFocusTarget | null) => void;
  toggleMute: () => void;
  dismissToast: () => void;
  pushToast: (tone: RescueFeedbackToast['tone'], title: string, detail: string, equation?: string) => void;
  equipPPE: () => void;
  pickTool: (toolId: RescueToolId) => void;
  dropTool: () => void;
  /** Instant interaction for direct stations (sash, valve, eyewash) & programmatic/quick actions */
  interactWithHazard: (hazardId: string, passBonus?: boolean) => void;
  /** Progressive continuous FPS suppression / neutralization stream (0..1 progress) */
  applyToolStream: (hazardId: string, dt: number, isBaseAim?: boolean) => void;
  tickSimulation: (dt: number) => void;
  computeStars: () => number;
}

export const useRescue3DStore = create<Rescue3DState>((set, get) => ({
  missionIndex: 0,
  phase: 'briefing',
  cameraMode: 'fps',
  timeRemaining: RESCUE_MISSIONS[0].timeLimitSec,
  integrity: 100,
  score: 100,
  combo: 0,
  hasPPE: false,
  carriedTool: null,
  isUsingTool: false,
  flashlightOn: false,
  fumeHoodClosed: false,
  eyewashActive: false,
  gasValveClosed: false,
  hazards: buildRuntimeHazards(0),
  mistakes: [],
  toast: null,
  focusedTarget: null,
  muted: false,
  progress: loadProgress(),
  minimapExpanded: false,

  selectMission: (index, startImmediately = false) => {
    const clamped = Math.max(0, Math.min(RESCUE_MISSIONS.length - 1, index));
    const mission = RESCUE_MISSIONS[clamped];
    rescueAvatarRef.x = mission.spawnPos[0];
    rescueAvatarRef.z = mission.spawnPos[1];
    rescueAvatarRef.yaw = mission.spawnYaw ?? 0;
    rescueAvatarRef.pitch = -0.04;
    rescueAvatarRef.rotY = mission.spawnYaw ?? 0;
    rescueAvatarRef.isMoving = false;
    rescueAvatarRef.isSpraying = false;
    rescueAvatarRef.target = null;
    lastWrongPenaltyAt = 0;

    set({
      missionIndex: clamped,
      phase: startImmediately ? 'playing' : 'briefing',
      cameraMode: 'fps',
      timeRemaining: mission.timeLimitSec,
      integrity: 100,
      score: 100,
      combo: 0,
      hasPPE: false,
      carriedTool: null,
      isUsingTool: false,
      fumeHoodClosed: false,
      eyewashActive: false,
      gasValveClosed: false,
      hazards: buildRuntimeHazards(clamped),
      mistakes: [],
      focusedTarget: null,
      toast: startImmediately
        ? {
            id: ++toastSeq,
            tone: 'info',
            title: `Ca trực ${mission.number}: ${mission.title}`,
            detail: 'Góc nhìn thứ nhất: WASD di chuyển, chuột quan sát, [E] lấy thiết bị/thao tác trạm và Giữ Chuột trái để phun/rắc xử lý sự cố!',
          }
        : null,
    });
  },

  startMission: () => {
    const idx = get().missionIndex;
    playSfx('click', get().muted);
    get().selectMission(idx, true);
  },

  restartMission: () => {
    const idx = get().missionIndex;
    playSfx('click', get().muted);
    get().selectMission(idx, true);
  },

  nextMission: () => {
    const nextIdx = (get().missionIndex + 1) % RESCUE_MISSIONS.length;
    playSfx('click', get().muted);
    get().selectMission(nextIdx, false);
  },

  setCameraMode: (cameraMode) => {
    playSfx('click', get().muted);
    if (cameraMode !== 'fps' && typeof document !== 'undefined' && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
    set({ cameraMode });
  },

  setMinimapExpanded: (minimapExpanded) => {
    if (minimapExpanded && typeof document !== 'undefined' && document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore
      }
    }
    set({ minimapExpanded });
  },

  toggleFlashlight: () => {
    playSfx('click', get().muted);
    set((s) => ({ flashlightOn: !s.flashlightOn }));
  },

  setUsingTool: (isUsingTool) => {
    rescueAvatarRef.isSpraying = isUsingTool;
    if (get().isUsingTool !== isUsingTool) {
      set({ isUsingTool });
    }
  },

  setFocusedTarget: (focusedTarget) => {
    const prev = get().focusedTarget;
    if (!prev && !focusedTarget) return;
    if (
      prev &&
      focusedTarget &&
      prev.kind === focusedTarget.kind &&
      prev.id === focusedTarget.id &&
      prev.actionHint === focusedTarget.actionHint &&
      Math.abs(prev.distance - focusedTarget.distance) < 0.08 &&
      Math.abs((prev.progress ?? 0) - (focusedTarget.progress ?? 0)) < 0.02 &&
      prev.isBaseAim === focusedTarget.isBaseAim
    ) {
      return;
    }
    set({ focusedTarget });
  },

  toggleMute: () => set((s) => ({ muted: !s.muted })),

  dismissToast: () => set({ toast: null }),

  pushToast: (tone, title, detail, equation) =>
    set({
      toast: { id: ++toastSeq, tone, title, detail, equation },
    }),

  equipPPE: () => {
    if (get().phase !== 'playing') return;
    if (get().hasPPE) {
      get().pushToast(
        'info',
        'Đã mặc đầy đủ Bảo hộ PPE',
        'Kính chống bắn, áo blouse, găng nitrile & khẩu trang đã bảo vệ bạn khỏi hơi axit và tia bắn!'
      );
      return;
    }
    playSfx('snap', get().muted);
    set((s) => ({
      hasPPE: true,
      score: s.score + 20,
      toast: {
        id: ++toastSeq,
        tone: 'safe',
        title: 'Đã trang bị trọn bộ Bảo hộ PPE (+20 điểm)',
        detail: 'Đã đeo Kính chống bắn, Găng tay Nitrile & Áo Blouse — giảm 40% sát thương hóa nhiệt!',
      },
    }));
  },

  pickTool: (toolId) => {
    if (get().phase !== 'playing') return;
    const def = RESCUE_TOOLS[toolId];
    playSfx('snap', get().muted);
    set({
      carriedTool: toolId,
      toast: {
        id: ++toastSeq,
        tone: toolId === 'water_bucket' ? 'warning' : 'info',
        title: `Đang cầm trên tay: ${def.name}`,
        detail: def.usageHint,
      },
    });
  },

  dropTool: () => {
    if (!get().carriedTool) return;
    playSfx('click', get().muted);
    rescueAvatarRef.isSpraying = false;
    set({ carriedTool: null, isUsingTool: false });
  },

  interactWithHazard: (hazardId, passBonus = false) => {
    const state = get();
    if (state.phase !== 'playing') return;
    const target = state.hazards.find((h) => h.id === hazardId);
    if (!target || target.solved) return;

    const toolOrDirect: RescueToolId | 'direct' = target.acceptedTools.includes('direct')
      ? 'direct'
      : state.carriedTool ?? 'direct';

    const isCorrect =
      target.acceptedTools.includes('direct') ||
      (state.carriedTool !== null && target.acceptedTools.includes(state.carriedTool));

    if (isCorrect) {
      const nextCombo = state.combo + 1;
      const ppeBonus = state.hasPPE ? 10 : 0;
      const techniqueBonus = passBonus ? 15 : 0;
      const deltaScore = 35 + (nextCombo - 1) * 10 + ppeBonus + techniqueBonus;

      if (target.kind === 'acid_spill') playSfx('fizz', state.muted);
      else if (target.kind === 'eyewash_needed') playSfx('water', state.muted);
      else playSfx('success', state.muted);

      const nextHazards = state.hazards.map((h) =>
        h.id === hazardId ? { ...h, solved: true, progress: 1, intensity: 0 } : h
      );
      const allSolved = nextHazards.every((h) => h.solved);
      const mission = RESCUE_MISSIONS[state.missionIndex];
      const timeBonus = allSolved ? Math.round(state.timeRemaining * 0.5) : 0;
      const finalScore = state.score + deltaScore + timeBonus;

      const nextFume = state.fumeHoodClosed || target.kind === 'chlorine_leak';
      const nextEye = state.eyewashActive || target.kind === 'eyewash_needed';
      const nextGas = state.gasValveClosed || target.kind === 'gas_valve_open';

      let nextProgress = state.progress;
      if (allSolved) {
        rescueAvatarRef.isSpraying = false;
        playSfx('complete', state.muted);
        const stars =
          state.mistakes.length === 0 && state.integrity >= 75
            ? 3
            : state.integrity >= 45
              ? 2
              : 1;
        const completed = Array.from(new Set([...state.progress.completedMissionIds, mission.id]));
        nextProgress = {
          completedMissionIds: completed,
          bestScores: {
            ...state.progress.bestScores,
            [mission.id]: Math.max(state.progress.bestScores[mission.id] ?? 0, finalScore),
          },
          bestStars: {
            ...state.progress.bestStars,
            [mission.id]: Math.max(state.progress.bestStars[mission.id] ?? 0, stars),
          },
        };
        saveProgress(nextProgress);
      }

      set({
        hazards: nextHazards,
        score: finalScore,
        combo: nextCombo,
        isUsingTool: allSolved ? false : state.isUsingTool,
        fumeHoodClosed: nextFume,
        eyewashActive: nextEye,
        gasValveClosed: nextGas,
        phase: allSolved ? 'victory' : 'playing',
        progress: nextProgress,
        toast: {
          id: ++toastSeq,
          tone: 'safe',
          title: allSolved
            ? `GIẢI CỨU THÀNH CÔNG! (+${deltaScore + timeBonus} điểm)`
            : passBonus
              ? `Xử lý chuẩn kỹ thuật P.A.S.S! (+${deltaScore} điểm)`
              : `Xử lý chuẩn xác! (+${deltaScore} điểm)`,
          detail: target.solvedNote,
          equation: target.formulaNote,
        },
      });
      return;
    }

    // Wrong tool or empty hands when tool is required
    if (!state.carriedTool) {
      playSfx('error', state.muted);
      set({
        toast: {
          id: ++toastSeq,
          tone: 'warning',
          title: 'Tay đang trống — cần lấy thiết bị ứng cứu!',
          detail: target.hint,
        },
      });
      return;
    }

    const now = Date.now();
    if (now - lastWrongPenaltyAt < 1300) return;
    lastWrongPenaltyAt = now;

    const outcome = evaluateWrongTool(target.kind, toolOrDirect);
    playSfx(outcome.flare ? 'shatter' : 'error', state.muted);
    const ppeMitigation = state.hasPPE ? 0.65 : 1;
    const integrityLoss = Math.round(outcome.integrityPenalty * ppeMitigation);
    const nextIntegrity = Math.max(0, state.integrity - integrityLoss);
    const nextScore = Math.max(0, state.score - outcome.scorePenalty);

    const nextHazards = state.hazards.map((h) =>
      h.id === hazardId
        ? {
            ...h,
            progress: Math.max(0, h.progress - 0.25),
            intensity: Math.min(1, 1 - Math.max(0, h.progress - 0.25)),
            flareUntil: outcome.flare ? now + 2400 : h.flareUntil,
          }
        : h
    );

    const toolLabel = RESCUE_TOOLS[state.carriedTool]?.name ?? 'Tay không';

    set({
      hazards: nextHazards,
      integrity: nextIntegrity,
      score: nextScore,
      combo: 0,
      isUsingTool: false,
      phase: nextIntegrity <= 0 ? 'failed' : 'playing',
      mistakes: [
        ...state.mistakes,
        {
          hazardTitle: target.title,
          actionLabel: `Dùng ${toolLabel}`,
          consequence: outcome.detail,
          equation: outcome.equation,
          penalty: outcome.scorePenalty,
        },
      ],
      toast: {
        id: ++toastSeq,
        tone: 'danger',
        title: `${outcome.title} (-${outcome.scorePenalty}đ)`,
        detail: outcome.detail,
        equation: outcome.equation,
      },
    });
  },

  applyToolStream: (hazardId, dt, isBaseAim = false) => {
    const state = get();
    if (state.phase !== 'playing' || dt <= 0) return;
    const target = state.hazards.find((h) => h.id === hazardId);
    if (!target || target.solved) return;

    if (target.acceptedTools.includes('direct')) {
      state.interactWithHazard(hazardId, false);
      return;
    }

    if (!state.carriedTool || !target.acceptedTools.includes(state.carriedTool)) {
      state.interactWithHazard(hazardId, false);
      return;
    }

    // Progressive suppression speed: ~1.35s standard, ~0.85s when aiming at the base of the fire (P.A.S.S) or using blanket
    const isFire = target.kind === 'ethanol_fire' || target.kind === 'sodium_fire';
    const rate =
      state.carriedTool === 'blanket'
        ? 1.15
        : isFire && isBaseAim
          ? 1.18
          : 0.76;

    const nextProg = Math.min(1, target.progress + dt * rate);
    if (nextProg >= 0.999) {
      state.interactWithHazard(hazardId, isFire && isBaseAim);
      return;
    }

    set({
      hazards: state.hazards.map((h) =>
        h.id === hazardId
          ? { ...h, progress: nextProg, intensity: Math.max(0.08, 1 - nextProg * 0.92) }
          : h
      ),
    });
  },

  tickSimulation: (dt) => {
    const state = get();
    if (state.phase !== 'playing' || dt <= 0) return;
    const clampedDt = Math.min(dt, 0.25);

    const activeDamage = state.hazards.reduce(
      (sum, h) => sum + (h.solved ? 0 : h.damagePerSec * (0.4 + 0.6 * h.intensity)),
      0
    );
    const ppeFactor = state.hasPPE ? 0.68 : 1;
    const nextTime = Math.max(0, state.timeRemaining - clampedDt);
    const nextIntegrity = Math.max(0, state.integrity - activeDamage * ppeFactor * clampedDt);

    if (nextTime <= 0 || nextIntegrity <= 0) {
      rescueAvatarRef.isSpraying = false;
      playSfx('error', state.muted);
      set({
        timeRemaining: nextTime,
        integrity: nextIntegrity,
        isUsingTool: false,
        phase: 'failed',
        toast: {
          id: ++toastSeq,
          tone: 'danger',
          title: nextTime <= 0 ? 'HẾT THỜI GIAN ỨNG CỨU!' : 'CHỈ SỐ AN TOÀN PHÒNG LAB VỀ 0%!',
          detail: 'Đừng lo! Hãy xem lại nguyên lý Hóa học trong bảng tổng kết và thực hiện lại ca trực.',
        },
      });
      return;
    }

    set({
      timeRemaining: nextTime,
      integrity: nextIntegrity,
    });
  },

  computeStars: () => {
    const s = get();
    if (s.phase !== 'victory') return 0;
    if (s.mistakes.length === 0 && s.integrity >= 75) return 3;
    if (s.integrity >= 45) return 2;
    return 1;
  },
}));
