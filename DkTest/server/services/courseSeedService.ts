import {
  adminDb,
  clearServerRestCache,
  getFirestoreRestDoc,
} from "../firebaseAdmin.js";
import {
  getLichSuHuongSenCourseSeed,
  LICH_SU_HUONG_SEN_COURSE_ID,
  type BuiltinCourseSeedPayload,
} from "../data/lichSuHuongSenCourseSeed.js";
import {
  getToanDoVanDucCourseSeed,
  TOAN_DO_VAN_DUC_COURSE_ID,
} from "../data/toanDoVanDucCourseSeed.js";
import {
  getVatLyVuNgocAnhCourseSeed,
  VAT_LY_VU_NGOC_ANH_COURSE_ID,
} from "../data/vatLyVuNgocAnhCourseSeed.js";
import {
  DGNL_VACT_EMPIRE_COURSE_ID,
  getDgnlVactEmpireCourseSeed,
} from "../data/dgnlVactEmpireCourseSeed.js";
import {
  getSinhHocTruongCongKienCourseSeed,
  SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
} from "../data/sinhHocTruongCongKienCourseSeed.js";
import type { Course, CourseLesson } from "../../src/types/course.js";

export const BUILTIN_COURSE_SEED_IDS = [
  LICH_SU_HUONG_SEN_COURSE_ID,
  TOAN_DO_VAN_DUC_COURSE_ID,
  VAT_LY_VU_NGOC_ANH_COURSE_ID,
  DGNL_VACT_EMPIRE_COURSE_ID,
  SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
] as const;
export const BUILTIN_SEED_SETTINGS_COLLECTION = "system_settings";
export const BUILTIN_SEED_SETTINGS_DOC_ID = "builtin_course_seeds";

const SEED_MARKER_CACHE_TTL_MS = 30 * 1000;
const AUTO_SYNC_ATTEMPT_COOLDOWN_MS = 60 * 1000;
const FIRESTORE_BATCH_CHUNK_SIZE = 400;

let seedMarkersCache: { data: Record<string, any>; ts: number } | null = null;
const inFlightSyncs = new Map<string, Promise<BuiltinCourseSyncResult>>();
const lastAutoSyncAttemptAt = new Map<string, number>();

export interface BuiltinCourseSyncResult {
  courseId: string;
  synced: boolean;
  alreadyExists?: boolean;
  skippedDeleted?: boolean;
  requiresClientSync?: boolean;
  requiresDurationPatch?: boolean;
  durationPatchByLessonId?: Record<string, { durationSeconds: number; durationMinutes: number }>;
  durationPatchedCount?: number;
  mode: "server_admin_sdk" | "client_sync_required" | "skipped";
  lessonCount: number;
  seedVersion?: string;
  seed?: BuiltinCourseSeedPayload;
}

export function invalidateBuiltinCourseSeedCache(): void {
  seedMarkersCache = null;
  lastAutoSyncAttemptAt.clear();
}

export function getBuiltinCourseSeedById(courseId: string): BuiltinCourseSeedPayload | null {
  const cleanId = String(courseId || "").trim();
  if (cleanId === LICH_SU_HUONG_SEN_COURSE_ID) {
    return getLichSuHuongSenCourseSeed();
  }
  if (cleanId === TOAN_DO_VAN_DUC_COURSE_ID) {
    return getToanDoVanDucCourseSeed();
  }
  if (cleanId === VAT_LY_VU_NGOC_ANH_COURSE_ID) {
    return getVatLyVuNgocAnhCourseSeed();
  }
  if (cleanId === DGNL_VACT_EMPIRE_COURSE_ID) {
    return getDgnlVactEmpireCourseSeed();
  }
  if (cleanId === SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID) {
    return getSinhHocTruongCongKienCourseSeed();
  }
  return null;
}

export function getBuiltinLessonById(courseId: string, lessonId: string): CourseLesson | null {
  const seed = getBuiltinCourseSeedById(courseId);
  if (!seed) return null;
  return seed.lessons.find((l) => l.id === lessonId) || null;
}

async function readSeedMarkers(force = false): Promise<Record<string, any>> {
  const now = Date.now();
  if (!force && seedMarkersCache && now - seedMarkersCache.ts < SEED_MARKER_CACHE_TTL_MS) {
    return seedMarkersCache.data;
  }

  let data: Record<string, any> = {};
  try {
    if (adminDb) {
      const snap = await adminDb
        .collection(BUILTIN_SEED_SETTINGS_COLLECTION)
        .doc(BUILTIN_SEED_SETTINGS_DOC_ID)
        .get();
      data = snap.exists ? (snap.data() as Record<string, any>) || {} : {};
    } else {
      const restDoc = await getFirestoreRestDoc(
        BUILTIN_SEED_SETTINGS_COLLECTION,
        BUILTIN_SEED_SETTINGS_DOC_ID,
        false
      );
      data = restDoc && typeof restDoc === "object" ? restDoc : {};
    }
  } catch {
    data = {};
  }

  seedMarkersCache = { data, ts: now };
  return data;
}

export async function isBuiltinSeedDeleted(courseId: string, force = false): Promise<boolean> {
  const markers = await readSeedMarkers(force);
  const entry = markers?.[courseId];
  return Boolean(entry && entry.status === "deleted");
}

async function checkCourseExistsInFirestore(courseId: string): Promise<boolean> {
  try {
    if (adminDb) {
      const snap = await adminDb.collection("courses").doc(courseId).get();
      return snap.exists;
    }
    const rest = await getFirestoreRestDoc("courses", courseId, false);
    return Boolean(rest && rest.title);
  } catch {
    return false;
  }
}

/**
 * Returns sanitized public builtin courses (ZERO videoUrl or material URLs)
 * excluding any builtin course explicitly deleted by an admin.
 */
export async function getBuiltinPublicCourses(options?: {
  triggerAutoSync?: boolean;
}): Promise<Course[]> {
  const results: Course[] = [];
  for (const id of BUILTIN_COURSE_SEED_IDS) {
    const seed = getBuiltinCourseSeedById(id);
    if (!seed) continue;
    const deleted = await isBuiltinSeedDeleted(id, false);
    if (deleted) continue;

    if (options?.triggerAutoSync !== false) {
      triggerBackgroundBuiltinSyncIfAdminSdk(id);
    }
    results.push(seed.course);
  }
  return results;
}

/**
 * Non-blocking server-side push to Firestore when Firebase Admin SDK is configured.
 * Safe to invoke on public/student course load — respects existing courses & admin deletion markers.
 */
export function triggerBackgroundBuiltinSyncIfAdminSdk(courseId: string): void {
  if (!adminDb) return;
  const seed = getBuiltinCourseSeedById(courseId);
  if (!seed) return;

  const now = Date.now();
  const prevAttempt = lastAutoSyncAttemptAt.get(courseId) || 0;
  if (now - prevAttempt < AUTO_SYNC_ATTEMPT_COOLDOWN_MS) return;
  lastAutoSyncAttemptAt.set(courseId, now);

  void syncBuiltinCourseToFirestore(courseId, { force: false, actorUid: "system_auto_load", actorName: "Auto Sync" }).catch(
    (err) => {
      console.warn(`[courseSeedService] Background auto-sync skipped for "${courseId}":`, err?.message || err);
    }
  );
}

/**
 * Pushes a built-in course and all of its lessons to Firestore.
 * - Never overwrites an existing Firestore course unless `force: true`.
 * - Respects admin deletion marker (`system_settings/builtin_course_seeds`) unless `force: true`.
 * - Uses chunked Admin SDK writeBatch (400 ops/batch) when `adminDb` is configured.
 * - In REST fallback mode (no service account), returns `requiresClientSync: true` + `seed`
 *   so an authenticated Admin client can push directly via Firestore SDK without weakening rules.
 */
export async function syncBuiltinCourseToFirestore(
  courseId: string = LICH_SU_HUONG_SEN_COURSE_ID,
  options?: {
    force?: boolean;
    actorUid?: string;
    actorName?: string;
  }
): Promise<BuiltinCourseSyncResult> {
  const seed = getBuiltinCourseSeedById(courseId);
  if (!seed) {
    throw new Error(`Không tìm thấy khóa học mẫu tích hợp với mã "${courseId}".`);
  }

  const force = Boolean(options?.force);
  const lockKey = `${courseId}::${force ? "force" : "auto"}`;
  const existingPromise = inFlightSyncs.get(lockKey);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<BuiltinCourseSyncResult> => {
    const exists = await checkCourseExistsInFirestore(courseId);
    if (exists && !force) {
      const markers = await readSeedMarkers(false);
      const syncedVersion = String(markers?.[courseId]?.seedVersion || "");
      const versionChanged = Boolean(seed.seedVersion && syncedVersion !== seed.seedVersion);

      // Safe structure refresh for V-ACT Empire v2.1.8 -> v2.1.9 ONLY if Admin has NOT manually customized it
      if (versionChanged && courseId === DGNL_VACT_EMPIRE_COURSE_ID) {
        let existingDoc: any = null;
        try {
          if (adminDb) {
            const snap = await adminDb.collection("courses").doc(courseId).get();
            existingDoc = snap.exists ? snap.data() : null;
          } else {
            existingDoc = await getFirestoreRestDoc("courses", courseId, false);
          }
        } catch {
          existingDoc = null;
        }
        const untouchedByAdmin =
          !existingDoc?.updatedBy ||
          existingDoc.updatedBy === "builtin_seed" ||
          existingDoc.updatedBy === "admin_builtin_sync" ||
          existingDoc.updatedBy === "server_builtin_sync";

        if (untouchedByAdmin) {
          if (!adminDb) {
            return {
              courseId,
              synced: false,
              alreadyExists: false,
              requiresClientSync: true,
              mode: "client_sync_required",
              lessonCount: seed.lessons.length,
              seedVersion: seed.seedVersion,
              seed,
            };
          }
          // Fall through to Admin SDK batch write below to replace cleanly with the organized 7-group seed!
        } else {
          return {
            courseId,
            synced: false,
            alreadyExists: true,
            mode: "skipped",
            lessonCount: seed.lessons.length,
            seedVersion: seed.seedVersion,
          };
        }
      } else {
        // Non-destructive 00:00 duration backfill when seedVersion advances (NEVER overwrites Admin edits!)
        const needsDurationBackfill = versionChanged;

        if (needsDurationBackfill) {
          const durationPatchByLessonId: Record<
            string,
            { durationSeconds: number; durationMinutes: number }
          > = {};
          for (const l of seed.lessons) {
            const sec = Math.max(0, Math.round(Number(l.durationSeconds) || 0));
            if (sec > 0) {
              durationPatchByLessonId[l.id] = {
                durationSeconds: sec,
                durationMinutes: Math.max(1, Math.round(sec / 60)),
              };
            }
          }

          if (Object.keys(durationPatchByLessonId).length > 0) {
            if (!adminDb) {
              return {
                courseId,
                synced: false,
                alreadyExists: true,
                requiresDurationPatch: true,
                durationPatchByLessonId,
                mode: "client_sync_required",
                lessonCount: seed.lessons.length,
                seedVersion: seed.seedVersion,
              };
            }

            const courseRef = adminDb.collection("courses").doc(courseId);
            const snap = await courseRef.get();
            const currentCourse = snap.exists ? (snap.data() as Course) : null;
            if (currentCourse && Array.isArray(currentCourse.lessonOutline)) {
              let patchedCount = 0;
              const ops: Array<{ ref: any; data: Record<string, any>; merge: boolean }> = [];
              const nextOutline = currentCourse.lessonOutline.map((item) => {
                const curSec = Number(item.durationSeconds || 0);
                const patch = durationPatchByLessonId[item.id];
                if (curSec <= 0 && patch) {
                  patchedCount++;
                  ops.push({
                    ref: courseRef.collection("lessons").doc(item.id),
                    data: {
                      durationSeconds: patch.durationSeconds,
                      durationMinutes: patch.durationMinutes,
                    },
                    merge: true,
                  });
                  return {
                    ...item,
                    durationSeconds: patch.durationSeconds,
                    durationMinutes: patch.durationMinutes,
                  };
                }
                return item;
              });

              const now = new Date().toISOString();
              if (patchedCount > 0) {
                const totalDurSec = nextOutline.reduce(
                  (acc, it) => acc + (Number(it.durationSeconds || 0) || (Number(it.durationMinutes || 0) * 60)),
                  0
                );
                ops.unshift({
                  ref: courseRef,
                  data: {
                    lessonOutline: nextOutline,
                    totalDurationSeconds: totalDurSec,
                    totalDurationMinutes: totalDurSec > 0 ? Math.max(1, Math.round(totalDurSec / 60)) : 0,
                    updatedAt: now,
                  },
                  merge: true,
                });
              }

              ops.push({
                ref: adminDb
                  .collection(BUILTIN_SEED_SETTINGS_COLLECTION)
                  .doc(BUILTIN_SEED_SETTINGS_DOC_ID),
                data: {
                  [courseId]: {
                    status: "synced",
                    seedVersion: seed.seedVersion,
                    syncedAt: now,
                    syncedBy: options?.actorUid || "system",
                    lessonCount: currentCourse.lessonOutline.length,
                  },
                  updatedAt: now,
                },
                merge: true,
              });

              for (let i = 0; i < ops.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
                const chunk = ops.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
                const batch = adminDb.batch();
                for (const op of chunk) {
                  batch.set(op.ref, op.data, { merge: op.merge });
                }
                await batch.commit();
              }

              clearServerRestCache("courses");
              clearServerRestCache(BUILTIN_SEED_SETTINGS_COLLECTION);
              invalidateBuiltinCourseSeedCache();

              return {
                courseId,
                synced: patchedCount > 0,
                alreadyExists: true,
                durationPatchedCount: patchedCount,
                mode: patchedCount > 0 ? "server_admin_sdk" : "skipped",
                lessonCount: seed.lessons.length,
                seedVersion: seed.seedVersion,
              };
            }
          }
        }

        return {
          courseId,
          synced: false,
          alreadyExists: true,
          mode: "skipped",
          lessonCount: seed.lessons.length,
          seedVersion: seed.seedVersion,
        };
      }
    }

    if (!force) {
      const deleted = await isBuiltinSeedDeleted(courseId, true);
      if (deleted) {
        return {
          courseId,
          synced: false,
          skippedDeleted: true,
          mode: "skipped",
          lessonCount: seed.lessons.length,
          seedVersion: seed.seedVersion,
        };
      }
    }

    if (!adminDb) {
      return {
        courseId,
        synced: false,
        requiresClientSync: true,
        mode: "client_sync_required",
        lessonCount: seed.lessons.length,
        seedVersion: seed.seedVersion,
        seed,
      };
    }

    const now = new Date().toISOString();
    const courseRef = adminDb.collection("courses").doc(courseId);
    const courseDoc: Record<string, any> = {
      ...seed.course,
      id: courseId,
      updatedAt: now,
      createdAt: exists ? seed.course.createdAt || now : now,
      updatedBy: options?.actorName || options?.actorUid || "server_builtin_sync",
      createdBy: exists ? seed.course.createdBy || "server_builtin_sync" : "server_builtin_sync",
    };

    // Strip any undefined fields for Firestore strictness
    Object.keys(courseDoc).forEach((k) => {
      if (courseDoc[k] === undefined) delete courseDoc[k];
    });

    type BatchWriteOp =
      | { kind: "set"; ref: any; data: Record<string, any>; merge: boolean }
      | { kind: "delete"; ref: any };
    const ops: BatchWriteOp[] = [{ kind: "set", ref: courseRef, data: courseDoc, merge: true }];

    const seedLessonIdSet = new Set<string>();
    for (const lesson of seed.lessons) {
      seedLessonIdSet.add(lesson.id);
      const lessonRef = courseRef.collection("lessons").doc(lesson.id);
      const cleanLesson: Record<string, any> = {
        ...lesson,
        courseId,
        updatedAt: now,
        createdAt: lesson.createdAt || now,
      };
      if (!cleanLesson.topicTitle?.trim()) delete cleanLesson.topicTitle;
      Object.keys(cleanLesson).forEach((k) => {
        if (cleanLesson[k] === undefined) delete cleanLesson[k];
      });
      ops.push({ kind: "set", ref: lessonRef, data: cleanLesson, merge: true });
    }

    // Prune stale/orphaned lessons from previous seed versions (e.g. v2.1.8 -> v2.1.9/v2.1.10 deduplication)
    if (exists) {
      try {
        const existingSnap = await courseRef.collection("lessons").select().get();
        for (const docSnap of existingSnap.docs) {
          if (!seedLessonIdSet.has(docSnap.id)) {
            ops.push({ kind: "delete", ref: docSnap.ref });
          }
        }
      } catch (pruneErr: any) {
        console.warn(
          `[courseSeedService] Could not inspect stale lessons for "${courseId}":`,
          pruneErr?.message || pruneErr
        );
      }
    }

    const markerRef = adminDb
      .collection(BUILTIN_SEED_SETTINGS_COLLECTION)
      .doc(BUILTIN_SEED_SETTINGS_DOC_ID);
    ops.push({
      kind: "set",
      ref: markerRef,
      data: {
        [courseId]: {
          status: "synced",
          seedVersion: seed.seedVersion,
          syncedAt: now,
          syncedBy: options?.actorUid || "system",
          lessonCount: seed.lessons.length,
        },
        updatedAt: now,
      },
      merge: true,
    });

    for (let i = 0; i < ops.length; i += FIRESTORE_BATCH_CHUNK_SIZE) {
      const chunk = ops.slice(i, i + FIRESTORE_BATCH_CHUNK_SIZE);
      const batch = adminDb.batch();
      for (const op of chunk) {
        if (op.kind === "delete") {
          batch.delete(op.ref);
        } else {
          batch.set(op.ref, op.data, { merge: op.merge });
        }
      }
      await batch.commit();
    }

    clearServerRestCache("courses");
    clearServerRestCache(BUILTIN_SEED_SETTINGS_COLLECTION);
    invalidateBuiltinCourseSeedCache();

    return {
      courseId,
      synced: true,
      mode: "server_admin_sdk",
      lessonCount: seed.lessons.length,
      seedVersion: seed.seedVersion,
    };
  })();

  inFlightSyncs.set(lockKey, task);
  try {
    return await task;
  } finally {
    inFlightSyncs.delete(lockKey);
  }
}
