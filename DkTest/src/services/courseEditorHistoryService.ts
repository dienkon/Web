import type {
  CourseAccessMode,
  CourseChapter,
  CourseLesson,
  CourseResourceUnlockScope,
  CourseStatus,
  CourseUnlockFullPolicy,
} from "../types";

export type LessonContentModeOverride = "video" | "document_only";

export interface CourseEditorSnapshotData {
  title: string;
  code: string;
  description: string;
  thumbnailUrl: string;
  subject: string;
  gradeCategory: string;
  instructorName: string;
  status: CourseStatus;
  isFeatured: boolean;
  accessMode: CourseAccessMode;
  priceVnd: number;
  originalPriceVnd: number;
  defaultLessonPriceVnd: number;
  salesEnabled: boolean;
  unlockFullPolicy: CourseUnlockFullPolicy;
  freePreviewCount: number;
  allowSingleLessonPurchase: boolean;
  paidVideoPreviewEnabled: boolean;
  paidVideoPreviewSeconds: number;
  unlockResourcesWithVideo: boolean;
  unlockMaterialsWithVideo: boolean;
  unlockExamsWithVideo: boolean;
  resourceUnlockScope: CourseResourceUnlockScope;
  chapters: CourseChapter[];
  lessons: CourseLesson[];
  deletedLessonIds: string[];
  selectedLessonId: string | null;
  lessonModeOverrideMap: Record<string, LessonContentModeOverride>;
}

export interface LocalCourseHistoryEntry {
  id: string;
  courseKey: string;
  savedAt: string;
  reason: "auto_2m" | "manual" | "pre_save" | "pre_ai" | "pre_restore";
  label: string;
  title: string;
  chapterCount: number;
  lessonCount: number;
  fingerprint: string;
  snapshot: CourseEditorSnapshotData;
}

const IDB_NAME = "dktest_course_editor_history_v1";
const IDB_STORE = "snapshots";
const FALLBACK_LS_PREFIX = "dktest_course_editor_history_fb_v1_";
const MAX_LOCAL_SNAPSHOTS_PER_COURSE = 20;

export function cloneCourseEditorSnapshot(
  snap: CourseEditorSnapshotData
): CourseEditorSnapshotData {
  return {
    ...snap,
    chapters: snap.chapters.map((c) => ({ ...c })),
    lessons: snap.lessons.map((l) => ({
      ...l,
      materials: l.materials ? l.materials.map((m) => ({ ...m })) : [],
    })),
    deletedLessonIds: [...snap.deletedLessonIds],
    lessonModeOverrideMap: { ...snap.lessonModeOverrideMap },
  };
}

/**
 * Fast, deterministic FNV-1a fingerprint of editable course content (ignoring transient selection)
 * so the 2-minute auto-backup only writes a new snapshot when content actually changed.
 */
export function computeCourseSnapshotFingerprint(snap: CourseEditorSnapshotData): string {
  const { selectedLessonId: _ignoreSel, ...meaningful } = snap;
  const str = JSON.stringify(meaningful);
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${str.length}_${(hash >>> 0).toString(36)}`;
}

export function resolveLessonContentMode(
  lesson: Pick<CourseLesson, "id" | "videoUrl" | "materials">,
  overrideMap: Record<string, LessonContentModeOverride>
): LessonContentModeOverride {
  const explicit = overrideMap[lesson.id];
  if (explicit === "video" || explicit === "document_only") {
    return explicit;
  }
  return !lesson.videoUrl?.trim() && (lesson.materials?.length || 0) > 0
    ? "document_only"
    : "video";
}

function openHistoryDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          const store = db.createObjectStore(IDB_STORE, { keyPath: "id" });
          store.createIndex("by_courseKey", "courseKey", { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readFallbackLocalList(courseKey: string): LocalCourseHistoryEntry[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(`${FALLBACK_LS_PREFIX}${courseKey}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackLocalList(courseKey: string, list: LocalCourseHistoryEntry[]): void {
  if (typeof localStorage === "undefined") return;
  if (list.length === 0) {
    try {
      localStorage.removeItem(`${FALLBACK_LS_PREFIX}${courseKey}`);
    } catch {}
    return;
  }
  const maxAttempts = Math.min(list.length, 6);
  for (let keep = maxAttempts; keep >= 1; keep--) {
    try {
      localStorage.setItem(`${FALLBACK_LS_PREFIX}${courseKey}`, JSON.stringify(list.slice(0, keep)));
      return;
    } catch {
      // Trim older snapshots if localStorage quota is tight
    }
  }
}

export async function listLocalCourseSnapshots(
  courseKey: string
): Promise<LocalCourseHistoryEntry[]> {
  const cleanKey = String(courseKey || "new").trim() || "new";
  const db = await openHistoryDb();
  if (!db) {
    return readFallbackLocalList(cleanKey).sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const index = store.index("by_courseKey");
      const req = index.getAll(cleanKey);
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as LocalCourseHistoryEntry[]) : [];
        rows.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
        resolve(rows);
      };
      req.onerror = () => resolve(readFallbackLocalList(cleanKey));
    } catch {
      resolve(readFallbackLocalList(cleanKey));
    }
  });
}

export async function saveLocalCourseSnapshot(params: {
  courseKey: string;
  snapshot: CourseEditorSnapshotData;
  reason: LocalCourseHistoryEntry["reason"];
  label?: string;
  force?: boolean;
  now?: Date;
}): Promise<{ saved: boolean; entry?: LocalCourseHistoryEntry; all: LocalCourseHistoryEntry[] }> {
  const cleanKey = String(params.courseKey || "new").trim() || "new";
  const now = params.now || new Date();
  const cloned = cloneCourseEditorSnapshot(params.snapshot);
  const fingerprint = computeCourseSnapshotFingerprint(cloned);

  const existing = await listLocalCourseSnapshots(cleanKey);
  if (!params.force && existing[0] && existing[0].fingerprint === fingerprint) {
    return { saved: false, all: existing };
  }

  const defaultLabels: Record<LocalCourseHistoryEntry["reason"], string> = {
    auto_2m: "Tự động lưu cục bộ (mỗi 2 phút)",
    manual: "Sao lưu thủ công",
    pre_save: "Bản trước khi lưu Firebase",
    pre_ai: "Bản trước khi AI chỉnh sửa",
    pre_restore: "Bản trước khi khôi phục lịch sử",
  };

  const entry: LocalCourseHistoryEntry = {
    id: `snap_${cleanKey}_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    courseKey: cleanKey,
    savedAt: now.toISOString(),
    reason: params.reason,
    label: params.label || defaultLabels[params.reason],
    title: cloned.title || "Khóa học chưa đặt tên",
    chapterCount: cloned.chapters.length,
    lessonCount: cloned.lessons.length,
    fingerprint,
    snapshot: cloned,
  };

  const nextList = [entry, ...existing];
  const overflow = nextList.slice(MAX_LOCAL_SNAPSHOTS_PER_COURSE);
  const trimmed = nextList.slice(0, MAX_LOCAL_SNAPSHOTS_PER_COURSE);

  const db = await openHistoryDb();
  if (!db) {
    writeFallbackLocalList(cleanKey, trimmed);
    return { saved: true, entry, all: trimmed };
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      store.put(entry);
      for (const old of overflow) {
        store.delete(old.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        writeFallbackLocalList(cleanKey, trimmed);
        resolve();
      };
    } catch {
      writeFallbackLocalList(cleanKey, trimmed);
      resolve();
    }
  });

  return { saved: true, entry, all: trimmed };
}

export async function deleteLocalCourseSnapshot(
  courseKey: string,
  snapshotId: string
): Promise<LocalCourseHistoryEntry[]> {
  const cleanKey = String(courseKey || "new").trim() || "new";
  const db = await openHistoryDb();
  if (!db) {
    const next = readFallbackLocalList(cleanKey).filter((item) => item.id !== snapshotId);
    writeFallbackLocalList(cleanKey, next);
    return next;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(snapshotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });

  return listLocalCourseSnapshots(cleanKey);
}

export async function clearLocalCourseSnapshots(courseKey: string): Promise<void> {
  const cleanKey = String(courseKey || "new").trim() || "new";
  const existing = await listLocalCourseSnapshots(cleanKey);
  const db = await openHistoryDb();
  if (!db) {
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.removeItem(`${FALLBACK_LS_PREFIX}${cleanKey}`);
      } catch {}
    }
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      const store = tx.objectStore(IDB_STORE);
      for (const item of existing) {
        store.delete(item.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
