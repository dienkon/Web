import { api } from "./apiClient";

export const DEFAULT_PAID_VIDEO_PREVIEW_SECONDS = 180; // 3 minutes
export const MIN_PAID_VIDEO_PREVIEW_SECONDS = 30;
export const MAX_PAID_VIDEO_PREVIEW_SECONDS = 1800; // 30 minutes

const PREVIEW_STORAGE_PREFIX = "dktest_course_paid_preview_v1_";

export function normalizePaidVideoPreviewSeconds(raw?: number | null): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_PAID_VIDEO_PREVIEW_SECONDS;
  return Math.max(MIN_PAID_VIDEO_PREVIEW_SECONDS, Math.min(MAX_PAID_VIDEO_PREVIEW_SECONDS, n));
}

export function resolvePaidVideoPreviewConfig(
  course?: { paidVideoPreviewEnabled?: boolean; paidVideoPreviewSeconds?: number } | null
): { enabled: boolean; limitSeconds: number } {
  const enabled = Boolean(course?.paidVideoPreviewEnabled);
  const limitSeconds = normalizePaidVideoPreviewSeconds(course?.paidVideoPreviewSeconds);
  return { enabled, limitSeconds };
}

function getPreviewStorageKey(uid: string | null | undefined, courseId: string): string {
  const cleanUid = String(uid || "guest").trim() || "guest";
  const cleanCourse = String(courseId || "").trim();
  return `${PREVIEW_STORAGE_PREFIX}${cleanUid}_${cleanCourse}`;
}

export function readLocalPreviewMapForCourse(
  uid: string | null | undefined,
  courseId: string
): Record<string, number> {
  if (typeof localStorage === "undefined" || !courseId) return {};
  try {
    const raw = localStorage.getItem(getPreviewStorageKey(uid, courseId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      const sec = Math.max(0, Math.floor(Number(v) || 0));
      if (k && sec > 0) out[k] = sec;
    }
    return out;
  } catch {
    return {};
  }
}

export function readLocalPreviewConsumedSeconds(
  uid: string | null | undefined,
  courseId: string,
  lessonId: string
): number {
  if (!courseId || !lessonId) return 0;
  const map = readLocalPreviewMapForCourse(uid, courseId);
  return map[lessonId] || 0;
}

/**
 * Monotonically advances locally persisted preview watch seconds for (uid, courseId, lessonId).
 * Never allows lowering consumed seconds so reload/seek cannot reset the 3-minute trial.
 */
export function recordLocalPreviewConsumedSeconds(
  uid: string | null | undefined,
  courseId: string,
  lessonId: string,
  consumedSeconds: number
): number {
  const clean = Math.max(0, Math.floor(Number(consumedSeconds) || 0));
  if (!courseId || !lessonId) return clean;
  const map = readLocalPreviewMapForCourse(uid, courseId);
  const nextVal = Math.max(map[lessonId] || 0, clean);
  if (nextVal !== (map[lessonId] || 0) && typeof localStorage !== "undefined") {
    map[lessonId] = nextVal;
    try {
      localStorage.setItem(getPreviewStorageKey(uid, courseId), JSON.stringify(map));
    } catch {
      // Ignore storage quota errors
    }
  }
  return nextVal;
}

export interface PreviewBudgetState {
  enabled: boolean;
  limitSeconds: number;
  consumedSeconds: number;
  remainingSeconds: number;
  isExpired: boolean;
}

export function computePreviewBudgetState(params: {
  enabled: boolean;
  limitSeconds?: number;
  consumedSeconds?: number;
}): PreviewBudgetState {
  const limitSeconds = normalizePaidVideoPreviewSeconds(params.limitSeconds);
  const consumedSeconds = Math.max(0, Math.floor(Number(params.consumedSeconds) || 0));
  const remainingSeconds = Math.max(0, limitSeconds - consumedSeconds);
  return {
    enabled: Boolean(params.enabled),
    limitSeconds,
    consumedSeconds: Math.min(limitSeconds, consumedSeconds),
    remainingSeconds,
    isExpired: Boolean(params.enabled) && remainingSeconds <= 0,
  };
}

export function formatPreviewCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatPreviewDurationLabelVi(limitSeconds: number): string {
  const safe = normalizePaidVideoPreviewSeconds(limitSeconds);
  if (safe % 60 === 0) {
    return `${safe / 60} phút`;
  }
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return m > 0 ? `${m}p ${s}s` : `${s} giây`;
}

export async function syncLessonPreviewProgressApi(
  courseId: string,
  lessonId: string,
  consumedSeconds: number
): Promise<{
  consumedSeconds: number;
  remainingSeconds: number;
  limitSeconds: number;
  expired: boolean;
} | null> {
  if (!courseId || !lessonId) return null;
  try {
    const res = await api.post<{
      success: boolean;
      consumedSeconds: number;
      remainingSeconds: number;
      limitSeconds: number;
      expired: boolean;
    }>(
      `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/preview-progress`,
      { consumedSeconds: Math.max(0, Math.floor(consumedSeconds)) }
    );
    if (res && typeof res.consumedSeconds === "number") {
      return {
        consumedSeconds: res.consumedSeconds,
        remainingSeconds: res.remainingSeconds,
        limitSeconds: res.limitSeconds,
        expired: Boolean(res.expired),
      };
    }
    return null;
  } catch {
    return null;
  }
}
