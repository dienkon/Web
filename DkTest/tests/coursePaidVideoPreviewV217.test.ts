import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  computePreviewBudgetState,
  DEFAULT_PAID_VIDEO_PREVIEW_SECONDS,
  formatPreviewCountdown,
  formatPreviewDurationLabelVi,
  normalizePaidVideoPreviewSeconds,
  readLocalPreviewConsumedSeconds,
  recordLocalPreviewConsumedSeconds,
  resolvePaidVideoPreviewConfig,
} from "../src/services/coursePreviewService";
import { computeLessonAccessState } from "../src/services/courseService";
import type { Course, CourseLesson } from "../src/types/course";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe("Paid Video 3-Minute Free Preview — Client & Access Rules (v2.1.7)", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  it("normalizes preview config with default 180s (3 min) and safe [30s..1800s] bounds", () => {
    expect(DEFAULT_PAID_VIDEO_PREVIEW_SECONDS).toBe(180);
    expect(normalizePaidVideoPreviewSeconds(undefined)).toBe(180);
    expect(normalizePaidVideoPreviewSeconds(0)).toBe(180);
    expect(normalizePaidVideoPreviewSeconds(10)).toBe(30);
    expect(normalizePaidVideoPreviewSeconds(180)).toBe(180);
    expect(normalizePaidVideoPreviewSeconds(9999)).toBe(1800);

    expect(resolvePaidVideoPreviewConfig({ paidVideoPreviewEnabled: true })).toEqual({
      enabled: true,
      limitSeconds: 180,
    });
    expect(formatPreviewCountdown(180)).toBe("03:00");
    expect(formatPreviewCountdown(65)).toBe("01:05");
    expect(formatPreviewDurationLabelVi(180)).toBe("3 phút");
    expect(formatPreviewDurationLabelVi(90)).toBe("1p 30s");
  });

  it("persists consumed preview watch seconds monotonically per user + course + lesson", () => {
    const uid = "stu_preview_1";
    const courseId = "course_vat_ly_vna";
    const lessonId = "lesson_paid_1";

    expect(readLocalPreviewConsumedSeconds(uid, courseId, lessonId)).toBe(0);
    expect(recordLocalPreviewConsumedSeconds(uid, courseId, lessonId, 45)).toBe(45);
    // Attempting to lower consumed seconds (e.g., clock jitter or reload reset) must NOT decrease it
    expect(recordLocalPreviewConsumedSeconds(uid, courseId, lessonId, 12)).toBe(45);
    expect(readLocalPreviewConsumedSeconds(uid, courseId, lessonId)).toBe(45);

    const mid = computePreviewBudgetState({
      enabled: true,
      limitSeconds: 180,
      consumedSeconds: 45,
    });
    expect(mid.remainingSeconds).toBe(135);
    expect(mid.isExpired).toBe(false);

    expect(recordLocalPreviewConsumedSeconds(uid, courseId, lessonId, 180)).toBe(180);
    const done = computePreviewBudgetState({
      enabled: true,
      limitSeconds: 180,
      consumedSeconds: readLocalPreviewConsumedSeconds(uid, courseId, lessonId),
    });
    expect(done.remainingSeconds).toBe(0);
    expect(done.isExpired).toBe(true);
  });

  it("computeLessonAccessState enables paid preview ONLY on locked paid videos when admin toggle is ON", () => {
    const courseBase = {
      accessMode: "per_video" as const,
      priceVnd: 0,
      freePreviewCount: 0,
      unlockFullPolicy: "unlock_all_videos" as const,
      allowSingleLessonPurchase: true,
      paidVideoPreviewEnabled: true,
      paidVideoPreviewSeconds: 180,
    };
    const paidVideo = {
      id: "ls_paid_vid",
      accessType: "paid" as const,
      order: 2,
      priceVnd: 49,
      includedInCourseUnlock: true,
      videoHostLabel: "Google Drive",
    };
    const docOnly = {
      id: "ls_doc",
      accessType: "paid" as const,
      order: 3,
      priceVnd: 0,
      includedInCourseUnlock: true,
      videoHostLabel: "Tài liệu PDF",
    };

    // Locked paid video with toggle ON -> canPreviewPaidVideo = true
    const lockedState = computeLessonAccessState(courseBase, paidVideo, null);
    expect(lockedState.canWatch).toBe(false);
    expect(lockedState.canPreviewPaidVideo).toBe(true);
    expect(lockedState.previewLimitSeconds).toBe(180);

    // Locked paid video with toggle OFF -> canPreviewPaidVideo = false
    const disabledState = computeLessonAccessState(
      { ...courseBase, paidVideoPreviewEnabled: false },
      paidVideo,
      null
    );
    expect(disabledState.canPreviewPaidVideo).toBe(false);

    // Doc-only lesson -> never enters video preview mode
    const docState = computeLessonAccessState(courseBase, docOnly, null);
    expect(docState.canPreviewPaidVideo).toBe(false);

    // Already unlocked lesson -> full access, no preview cap
    const unlockedState = computeLessonAccessState(courseBase, paidVideo, {
      hasCourseAccess: false,
      unlockedCourse: false,
      unlockedLessonIds: ["ls_paid_vid"],
    });
    expect(unlockedState.canWatch).toBe(true);
    expect(unlockedState.canPreviewPaidVideo).toBe(false);
  });
});

describe("Paid Video 3-Minute Preview — Server Authorization & Material Isolation (v2.1.7)", () => {
  it("strips locked PDFs during active preview and rejects with PREVIEW_LIMIT_REACHED once 180s elapsed", async () => {
    const mockCourse: Course = {
      id: "course_preview_srv_test",
      title: "Khóa test xem trước",
      status: "published",
      accessMode: "per_video",
      priceVnd: 0,
      salesEnabled: true,
      unlockFullPolicy: "unlock_all_videos",
      freePreviewCount: 0,
      allowSingleLessonPurchase: true,
      paidVideoPreviewEnabled: true,
      paidVideoPreviewSeconds: 180,
      unlockResourcesWithVideo: true,
      unlockMaterialsWithVideo: true,
      unlockExamsWithVideo: true,
      resourceUnlockScope: "same_lesson",
      chapters: [{ id: "ch_1", title: "Chương 1", order: 0 }],
      lessonOutline: [
        {
          id: "ls_secret_1",
          chapterId: "ch_1",
          title: "Bài 1 (Trả phí 49đ)",
          order: 0,
          videoType: "iframe",
          accessType: "paid",
          isFreeEffective: false,
          priceVnd: 49,
          includedInCourseUnlock: true,
          hasMaterials: true,
          materialsCount: 1,
        },
      ],
      lessonCount: 1,
      freeLessonCount: 0,
      paidLessonCount: 1,
    };

    const mockLesson: CourseLesson = {
      id: "ls_secret_1",
      courseId: "course_preview_srv_test",
      chapterId: "ch_1",
      title: "Bài 1 (Trả phí 49đ)",
      order: 0,
      videoType: "iframe",
      videoUrl: "https://drive.google.com/file/d/TESTVIDEO123456789/preview",
      accessType: "paid",
      priceVnd: 49,
      includedInCourseUnlock: true,
      materials: [
        {
          id: "mat_secret_1",
          label: "Đề bài PDF bảo mật",
          type: "link",
          url: "https://drive.google.com/file/d/SECRETPDF123456789/view",
        },
      ],
      linkedExamId: "exam_secret_1",
    };

    vi.resetModules();
    vi.doMock("../server/firebaseAdmin.js", () => ({
      adminDb: null,
      getAdminRtdb: () => null,
      getFirestoreRestDoc: vi.fn(async (collection: string, id: string) => {
        if (collection === "courses" && id === "course_preview_srv_test") return mockCourse;
        if (collection === "courses/course_preview_srv_test/lessons" && id === "ls_secret_1") {
          return mockLesson;
        }
        return null;
      }),
      queryFirestoreRestDocs: vi.fn(async () => []),
      queryOrderedFirestoreRestDocs: vi.fn(async () => ({ docs: [], usedFallbackScan: false })),
      setFirestoreRestDoc: vi.fn(async () => true),
      clearServerRestCache: vi.fn(),
    }));

    const courseSvc = await import("../server/services/courseService.js");
    courseSvc.clearServerPreviewCacheForTests();
    courseSvc.invalidateCourseServerCache("course_preview_srv_test", "stu_preview_srv");

    // 1. Fresh student gets timed video preview (180s), while locked materials & exam are STRIPPED!
    const previewRes = await courseSvc.getAuthorizedLessonContent(
      "stu_preview_srv",
      "course_preview_srv_test",
      "ls_secret_1",
      "student"
    );
    expect(previewRes.previewOnly).toBe(true);
    expect(previewRes.previewLimitSeconds).toBe(180);
    expect(previewRes.previewConsumedSeconds).toBe(0);
    expect(previewRes.previewRemainingSeconds).toBe(180);
    expect(previewRes.videoUrl).toBe(mockLesson.videoUrl);
    expect(previewRes.materials).toEqual([]); // Secret PDF MUST NOT leak during preview!
    expect(previewRes.linkedExamId).toBeUndefined();

    // 2. Advance watched preview time to 90s; attempting to rewind/lower to 15s is ignored
    const p1 = await courseSvc.recordServerPreviewProgress(
      "stu_preview_srv",
      "course_preview_srv_test",
      "ls_secret_1",
      90
    );
    expect(p1).toEqual({
      consumedSeconds: 90,
      remainingSeconds: 90,
      limitSeconds: 180,
      expired: false,
    });
    const pTamper = await courseSvc.recordServerPreviewProgress(
      "stu_preview_srv",
      "course_preview_srv_test",
      "ls_secret_1",
      15
    );
    expect(pTamper.consumedSeconds).toBe(90);

    // 3. Exhaust 180s -> server MUST block further video access with PREVIEW_LIMIT_REACHED
    const pEnd = await courseSvc.recordServerPreviewProgress(
      "stu_preview_srv",
      "course_preview_srv_test",
      "ls_secret_1",
      180
    );
    expect(pEnd.expired).toBe(true);
    expect(pEnd.remainingSeconds).toBe(0);

    await expect(
      courseSvc.getAuthorizedLessonContent(
        "stu_preview_srv",
        "course_preview_srv_test",
        "ls_secret_1",
        "student"
      )
    ).rejects.toThrow(/PREVIEW_LIMIT_REACHED/);
  });
});
