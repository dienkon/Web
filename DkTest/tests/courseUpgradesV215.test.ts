import { beforeEach, describe, expect, it } from "vitest";
import {
  computeCourseStudyAnalytics,
  formatStudyDurationVi,
  pinTrackedCourse,
  recordCourseMaterialOpened,
  recordCourseWatchActivity,
  unpinTrackedCourse,
} from "../src/services/courseAnalyticsService";
import {
  applyCourseOperationToState,
  normalizeViSearchText,
  scoreFuzzyViMatch,
  type MutableCourseState,
} from "../src/services/courseAgentActions";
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

describe("Course Continue Learning & Detailed Study Analytics (v2.1.5)", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
  });

  it("auto-tracks multi-group sub-course (BOOK 2), computes exact chapter breakdown, streak, 17-week heatmap, 8-week bars & 6-axis radar", () => {
    const course = getSanitizedToanDoVanDucCourse();
    const book2Chapters = (course.chapters || []).filter((c) =>
      (c.groupTitle || "").includes("BOOK 2")
    );
    const book2Chap1Lessons = (course.lessonOutline || []).filter(
      (l) => l.chapterId === book2Chapters[0].id
    );
    const firstLesson = book2Chap1Lessons[0];
    const secondLesson = book2Chap1Lessons[1];

    const day1 = new Date(2026, 11, 2, 10, 0, 0);
    const day2 = new Date(2026, 11, 3, 14, 0, 0);

    // Watch day 1 (clamped to 45s max per tick) & mark lesson 1 completed
    recordCourseWatchActivity({
      uid: "student_1",
      course,
      lesson: firstLesson,
      deltaSeconds: 9999, // must clamp to 45s!
      now: day1,
    });
    localStorage.setItem(
      `dktest_course_watched_student_1_${course.id}`,
      JSON.stringify([firstLesson.id])
    );

    // Watch day 2 & open a PDF material
    recordCourseWatchActivity({
      uid: "student_1",
      course,
      lesson: secondLesson,
      deltaSeconds: 30,
      now: day2,
    });
    recordCourseMaterialOpened({
      uid: "student_1",
      course,
      lesson: secondLesson,
      materialId: `${secondLesson.id}_mat_1`,
      now: day2,
    });

    const snap = computeCourseStudyAnalytics("student_1", [course], day2);

    expect(snap.currentStreakDays).toBe(2);
    expect(snap.bestStreakDays).toBe(2);
    expect(snap.todaySeconds).toBe(60); // 30s watch + 30s PDF open
    expect(snap.totalSeconds).toBe(105); // 45s clamped day1 + 60s day2
    expect(snap.totalOpenedMaterials).toBe(1);
    expect(snap.totalCompletedLessons).toBe(1);

    // Continue learning card matches BOOK 2 (47 lessons, 2 chapters, resume at Bài 2!)
    expect(snap.trackedCards).toHaveLength(1);
    const card = snap.trackedCards[0];
    expect(card.displayTitle).toContain("BOOK 2");
    expect(card.totalLessons).toBe(47);
    expect(card.totalChapters).toBe(2);
    expect(card.completedLessons).toBe(1);
    expect(card.resumeLessonNumber).toBe(2);
    expect(card.resumeLessonId).toBe(secondLesson.id);
    expect(card.chapters[0].completedLessons).toBe(1);
    expect(card.chapters[0].totalLessons).toBe(21);
    expect(card.chapters[1].totalLessons).toBe(26);

    // 6-axis radar, 17-week heatmap, 8-week bars
    expect(snap.radarAxes).toHaveLength(6);
    expect(snap.heatmapWeeks).toHaveLength(17);
    expect(snap.heatmapWeeks[0].days).toHaveLength(7);
    expect(snap.activeDays17Weeks).toBe(2);
    expect(snap.weeklyBars).toHaveLength(8);
    expect(snap.weeklyBars[7].isCurrentWeek).toBe(true);
    expect(formatStudyDurationVi(3600, true)).toBe("1g 0p");

    // Unpinning removes tracked card cleanly
    unpinTrackedCourse("student_1", card.key);
    const afterUnpin = computeCourseStudyAnalytics("student_1", [course], day2);
    expect(afterUnpin.trackedCards).toHaveLength(0);

    // Manual pin works
    pinTrackedCourse({ uid: "student_1", courseId: course.id, groupTitle: card.groupTitle, now: day2 });
    const afterPin = computeCourseStudyAnalytics("student_1", [course], day2);
    expect(afterPin.trackedCards).toHaveLength(1);
  });
});

describe("Upgraded Admin Course AI Agent Actions (v2.1.5)", () => {
  const baseState = (): MutableCourseState => ({
    courseId: "course_test_1",
    title: "TOÁN 12 2K9 — THẦY ĐỖ VĂN ĐỨC (TENS)",
    code: "TOAN-12-DVD",
    description: "",
    thumbnailUrl: "",
    subject: "TOÁN HỌC",
    gradeCategory: "Lớp 12",
    instructorName: "Thầy Đỗ Văn Đức",
    status: "published",
    isFeatured: false,
    accessMode: "per_video",
    priceVnd: 0,
    originalPriceVnd: 0,
    defaultLessonPriceVnd: 49,
    salesEnabled: true,
    unlockFullPolicy: "unlock_all_videos",
    freePreviewCount: 0,
    allowSingleLessonPurchase: true,
    chapters: [
      { id: "ch_1", title: "Chương 1 - Hàm số", groupTitle: "BOOK 1", order: 0 },
      { id: "ch_2", title: "Chương 2 - Tọa độ OXYZ", groupTitle: "BOOK 2", order: 1 },
    ],
    lessons: [
      {
        id: "les_1",
        courseId: "course_test_1",
        chapterId: "ch_1",
        topicTitle: "Đơn điệu",
        title: "Bài 1: Lý thuyết đơn điệu",
        order: 0,
        durationMinutes: 30,
        durationSeconds: 1800,
        videoType: "iframe",
        videoUrl: "https://drive.google.com/file/d/abc123456789012345/view",
        accessType: "inherit_first_n",
        priceVnd: 49,
        includedInCourseUnlock: true,
        materials: [],
      },
      {
        id: "les_2",
        courseId: "course_test_1",
        chapterId: "ch_1",
        topicTitle: "Cực trị",
        title: "Bài 2: Bài tập cực trị",
        order: 1,
        durationMinutes: 40,
        durationSeconds: 2400,
        videoType: "iframe",
        videoUrl: "https://drive.google.com/file/d/def123456789012345/view",
        accessType: "inherit_first_n",
        priceVnd: 49,
        includedInCourseUnlock: true,
        materials: [],
      },
    ],
    deletedLessonIds: [],
    selectedLessonId: "les_1",
  });

  it("performs accent-insensitive Vietnamese fuzzy matching accurately", () => {
    expect(normalizeViSearchText("Thầy Đỗ Văn Đức — Chương 1: Hàm Số")).toBe(
      "thay do van duc chuong 1 ham so"
    );
    expect(scoreFuzzyViMatch("Chương 1 - Hàm số", "chuong 1 ham so")).toBe(100);
    expect(scoreFuzzyViMatch("TOÁN 12 2K9 — THẦY ĐỖ VĂN ĐỨC", "thay do van duc")).toBeGreaterThanOrEqual(80);
  });

  it("creates document-only lessons (0đ, free, empty videoUrl) via ADD_COURSE_DOCUMENT_LESSON with fuzzy chapter resolution", async () => {
    const res = await applyCourseOperationToState(baseState(), "ADD_COURSE_DOCUMENT_LESSON", {
      chapterTitle: "chuong 2 toa do oxyz",
      topicTitle: "Bộ đề tự luyện",
      title: "Tuyển tập 10 đề OXYZ có đáp án",
      materials: [
        { label: "Đề OXYZ số 1", type: "file", url: "https://drive.google.com/file/d/pdf123456789012345/view" },
      ],
    });
    expect(res.nextState.chapters).toHaveLength(2); // matched existing ch_2 without duplicating!
    const added = res.nextState.lessons[2];
    expect(added.chapterId).toBe("ch_2");
    expect(added.videoUrl).toBe("");
    expect(added.priceVnd).toBe(0);
    expect(added.accessType).toBe("free");
    expect(added.materials).toHaveLength(1);
  });

  it("reorders chapters and moves lessons across chapters cleanly", async () => {
    const reorderedCh = await applyCourseOperationToState(baseState(), "REORDER_COURSE_CHAPTERS", {
      chapterTitle: "chuong 2 oxyz",
      targetOrder: 0,
    });
    expect(reorderedCh.nextState.chapters[0].id).toBe("ch_2");
    expect(reorderedCh.nextState.chapters[0].order).toBe(0);

    const movedLes = await applyCourseOperationToState(reorderedCh.nextState, "MOVE_COURSE_LESSONS", {
      lessonNumbers: [2],
      targetChapterTitle: "toa do oxyz",
      targetTopicTitle: "Chuyên đề mới",
      targetOrder: 0,
    });
    expect(movedLes.nextState.lessons[0].id).toBe("les_2");
    expect(movedLes.nextState.lessons[0].chapterId).toBe("ch_2");
    expect(movedLes.nextState.lessons[0].topicTitle).toBe("Chuyên đề mới");
  });

  it("bulk updates lesson pricing & access with chapter/video filters", async () => {
    const withDoc = await applyCourseOperationToState(baseState(), "ADD_COURSE_DOCUMENT_LESSON", {
      chapterId: "ch_1",
      title: "File PDF tóm tắt",
      materials: [{ label: "PDF", type: "file", url: "https://example.com/a.pdf" }],
    });

    const bulk = await applyCourseOperationToState(withDoc.nextState, "BULK_UPDATE_COURSE_LESSONS", {
      filter: { chapterTitle: "ham so", onlyVideo: true },
      updates: { priceVnd: 99, accessType: "paid" },
    });
    expect(bulk.data.updatedCount).toBe(2);
    expect(bulk.nextState.lessons.find((l) => l.id === "les_1")?.priceVnd).toBe(99);
    expect(bulk.nextState.lessons.find((l) => l.id === "les_2")?.priceVnd).toBe(99);
    // Document-only lesson was untouched by onlyVideo filter!
    const docLes = bulk.nextState.lessons.find((l) => !l.videoUrl);
    expect(docLes?.priceVnd).toBe(0);
    expect(docLes?.accessType).toBe("free");
  });
});
