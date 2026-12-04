import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearLocalCourseSnapshots,
  cloneCourseEditorSnapshot,
  computeCourseSnapshotFingerprint,
  deleteLocalCourseSnapshot,
  listLocalCourseSnapshots,
  resolveLessonContentMode,
  saveLocalCourseSnapshot,
  type CourseEditorSnapshotData,
} from "../src/services/courseEditorHistoryService";
import {
  computeCourseStudyAnalytics,
  recordCourseWatchActivity,
} from "../src/services/courseAnalyticsService";
import { getSanitizedToanDoVanDucCourse } from "../server/data/toanDoVanDucCourseSeed";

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

function makeSampleSnapshot(
  overrides: Partial<CourseEditorSnapshotData> = {}
): CourseEditorSnapshotData {
  return {
    title: "Toán 12 2K9 — Thầy Đỗ Văn Đức",
    code: "TOAN-DVD-2K9",
    description: "Khóa luyện thi Toán 12",
    thumbnailUrl: "",
    subject: "TOÁN",
    gradeCategory: "THPT QG",
    instructorName: "Thầy Đỗ Văn Đức",
    status: "published",
    isFeatured: true,
    accessMode: "per_video",
    priceVnd: 0,
    originalPriceVnd: 0,
    defaultLessonPriceVnd: 49,
    salesEnabled: true,
    unlockFullPolicy: "unlock_all_videos",
    freePreviewCount: 2,
    allowSingleLessonPurchase: true,
    paidVideoPreviewEnabled: false,
    paidVideoPreviewSeconds: 180,
    unlockResourcesWithVideo: true,
    unlockMaterialsWithVideo: true,
    unlockExamsWithVideo: true,
    resourceUnlockScope: "any_video_in_topic",
    chapters: [{ id: "ch_1", title: "Chương 1", order: 0 }],
    lessons: [
      {
        id: "ls_1",
        courseId: "course_1",
        chapterId: "ch_1",
        title: "Bài 1: Cực trị hàm số",
        order: 0,
        videoUrl: "https://drive.google.com/file/d/abc1234567890/preview",
        videoType: "iframe",
        durationMinutes: 0,
        durationSeconds: 0,
        accessType: "paid",
        priceVnd: 49,
        includedInCourseUnlock: true,
        materials: [
          {
            id: "mat_1",
            label: "Tài liệu PDF",
            type: "link",
            url: "https://drive.google.com/file/d/pdf1234567890/view",
          },
        ],
      },
    ],
    deletedLessonIds: [],
    selectedLessonId: "ls_1",
    lessonModeOverrideMap: {},
    ...overrides,
  };
}

describe("CourseEditor Doc-Only <-> Video Toggle & Local History (v2.1.6)", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
    // Ensure Node fallback path exercises localStorage cleanly
    Object.defineProperty(globalThis, "indexedDB", {
      value: undefined,
      configurable: true,
      writable: true,
    });
  });

  it("allows switching from Document-Only back to Video even when videoUrl is empty and materials exist", () => {
    const lessonWithPdfNoVideo = {
      id: "ls_pdf_1",
      videoUrl: "",
      materials: [{ id: "m1", label: "Đề PDF", type: "link" as const, url: "https://example.com/a.pdf" }],
    };

    // Default inference without override -> document_only
    expect(resolveLessonContentMode(lessonWithPdfNoVideo, {})).toBe("document_only");

    // Explicit switch back to "video" -> MUST return "video" even while videoUrl is still empty!
    expect(resolveLessonContentMode(lessonWithPdfNoVideo, { ls_pdf_1: "video" })).toBe("video");

    // Explicit switch to "document_only" -> returns "document_only"
    const lessonWithVideo = {
      id: "ls_vid_1",
      videoUrl: "https://youtu.be/dQw4w9WgXcQ",
      materials: [],
    };
    expect(resolveLessonContentMode(lessonWithVideo, {})).toBe("video");
    expect(resolveLessonContentMode(lessonWithVideo, { ls_vid_1: "document_only" })).toBe(
      "document_only"
    );
  });

  it("computes deterministic fingerprints ignoring selectedLessonId and deep-clones snapshots", () => {
    const snapA = makeSampleSnapshot({ selectedLessonId: "ls_1" });
    const snapB = makeSampleSnapshot({ selectedLessonId: null });
    expect(computeCourseSnapshotFingerprint(snapA)).toBe(computeCourseSnapshotFingerprint(snapB));

    const cloned = cloneCourseEditorSnapshot(snapA);
    cloned.lessons[0].title = "Bài 1 (đã sửa)";
    cloned.lessons[0].materials![0].label = "PDF mới";
    expect(snapA.lessons[0].title).toBe("Bài 1: Cực trị hàm số");
    expect(snapA.lessons[0].materials![0].label).toBe("Tài liệu PDF");
    expect(computeCourseSnapshotFingerprint(cloned)).not.toBe(
      computeCourseSnapshotFingerprint(snapA)
    );
  });

  it("saves, deduplicates, lists newest-first, deletes last entry cleanly, and clears local snapshots", async () => {
    const courseKey = "course_toan_do_van_duc_2k9";
    const snap1 = makeSampleSnapshot();
    const t1 = new Date("2026-12-03T10:00:00.000Z");
    const t2 = new Date("2026-12-03T10:02:00.000Z");
    const t3 = new Date("2026-12-03T10:04:00.000Z");

    const r1 = await saveLocalCourseSnapshot({
      courseKey,
      snapshot: snap1,
      reason: "auto_2m",
      now: t1,
    });
    expect(r1.saved).toBe(true);
    expect(r1.all).toHaveLength(1);

    // Same content 2 minutes later -> deduped (not saved unless force: true)
    const rDup = await saveLocalCourseSnapshot({
      courseKey,
      snapshot: makeSampleSnapshot({ selectedLessonId: null }),
      reason: "auto_2m",
      now: t2,
    });
    expect(rDup.saved).toBe(false);
    expect(rDup.all).toHaveLength(1);

    // Force manual save even with identical content
    const rManual = await saveLocalCourseSnapshot({
      courseKey,
      snapshot: snap1,
      reason: "manual",
      force: true,
      now: t2,
    });
    expect(rManual.saved).toBe(true);
    expect(rManual.all).toHaveLength(2);

    // Edited snapshot -> saved as newest first
    const snap2 = makeSampleSnapshot({ title: "Toán 12 2K9 — Đã chỉnh sửa" });
    const r3 = await saveLocalCourseSnapshot({
      courseKey,
      snapshot: snap2,
      reason: "auto_2m",
      now: t3,
    });
    expect(r3.saved).toBe(true);
    expect(r3.all).toHaveLength(3);
    expect(r3.all[0].title).toBe("Toán 12 2K9 — Đã chỉnh sửa");

    const listed = await listLocalCourseSnapshots(courseKey);
    expect(listed.map((e) => e.savedAt)).toEqual([
      t3.toISOString(),
      t2.toISOString(),
      t1.toISOString(),
    ]);

    // Delete items one by one including the final item
    let remaining = await deleteLocalCourseSnapshot(courseKey, listed[0].id);
    expect(remaining).toHaveLength(2);
    remaining = await deleteLocalCourseSnapshot(courseKey, listed[1].id);
    expect(remaining).toHaveLength(1);
    remaining = await deleteLocalCourseSnapshot(courseKey, listed[2].id);
    expect(remaining).toHaveLength(0);
    expect(await listLocalCourseSnapshots(courseKey)).toHaveLength(0);

    // Clear after saving again
    await saveLocalCourseSnapshot({ courseKey, snapshot: snap2, reason: "pre_save", now: t3 });
    expect(await listLocalCourseSnapshots(courseKey)).toHaveLength(1);
    await clearLocalCourseSnapshots(courseKey);
    expect(await listLocalCourseSnapshots(courseKey)).toHaveLength(0);
  });
});

describe("Video Study Timer on 0-duration Drive Videos (v2.1.6)", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  it("counts study time accurately for 0-duration videos in Thầy Đỗ Văn Đức's course", () => {
    const course = getSanitizedToanDoVanDucCourse();
    const zeroDurVideos = (course.lessonOutline || []).filter(
      (l) => l.videoHostLabel !== "Tài liệu PDF" && (!l.durationSeconds || l.durationSeconds <= 0)
    );
    expect(zeroDurVideos.length).toBeGreaterThan(400);

    const targetLesson = zeroDurVideos[0];
    const now = new Date(2026, 11, 3, 19, 30, 0);

    // Simulate 10 watch ticks (3s each = 30s) reported by DkCourseVideoPlayer on a 0-duration Drive video
    for (let i = 0; i < 10; i++) {
      recordCourseWatchActivity({
        uid: "student_dvd",
        course,
        lesson: targetLesson,
        deltaSeconds: 3,
        now,
      });
    }

    const snap = computeCourseStudyAnalytics("student_dvd", [course], now);
    expect(snap.todaySeconds).toBe(30);
    expect(snap.thisWeekSeconds).toBe(30);
    expect(snap.totalSeconds).toBe(30);
    expect(snap.currentStreakDays).toBe(1);
    expect(snap.activeDays17Weeks).toBe(1);
    expect(snap.trackedCards.length).toBe(1);
  });

  it("does not gate Drive/iframe watch progress behind `if (total > 0)` in DkCourseVideoPlayer", () => {
    const playerSource = fs.readFileSync(
      path.resolve(__dirname, "../src/components/course/DkCourseVideoPlayer.tsx"),
      "utf8"
    );
    // Regression guard: Drive/iframe timer must ALWAYS report watch progress when knownDurationSeconds === 0
    expect(playerSource).toContain("driveTimerRef.current += 1;");
    expect(playerSource).not.toMatch(/if\s*\(\s*total\s*>\s*0\s*\)\s*\{\s*onWatchProgressRef/);
  });
});
