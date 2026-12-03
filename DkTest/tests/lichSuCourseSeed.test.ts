import { describe, expect, it } from "vitest";
import {
  getLichSuHuongSenCourseSeed,
  getSanitizedLichSuHuongSenCourse,
  LICH_SU_HUONG_SEN_COURSE_ID,
  LICH_SU_HUONG_SEN_VIDEO_PRICE_VND,
} from "../server/data/lichSuHuongSenCourseSeed";
import {
  buildCourseHierarchy,
  buildCourseOutlineAndStats,
  computeCourseTotalCostSummary,
  computeLessonAccessState,
  extractGoogleDriveFileId,
} from "../src/services/courseService";

describe("Lịch sử 12 Cô Nguyễn Hương Sen (SANGSANG) course seed", () => {
  const seed = getLichSuHuongSenCourseSeed();
  const publicCourse = getSanitizedLichSuHuongSenCourse();

  it("matches exact scraped structural counts across all 5 unlocked sections", () => {
    expect(seed.courseId).toBe(LICH_SU_HUONG_SEN_COURSE_ID);
    expect(seed.stats.groupCount).toBe(5);
    expect(seed.stats.chapterCount).toBe(23);
    expect(seed.stats.lessonCount).toBe(134);
    expect(seed.stats.videoLessonCount).toBe(120);
    expect(seed.stats.docOnlyLessonCount).toBe(14);
    expect(seed.stats.materialsCount).toBe(139);
    expect(seed.lessons).toHaveLength(134);
    expect(seed.course.chapters).toHaveLength(23);
    expect(seed.course.lessonOutline).toHaveLength(134);
  });

  it("enforces per-video pricing at 49đ per video and 0đ for document-only lessons", () => {
    expect(seed.course.accessMode).toBe("per_video");
    expect(seed.course.priceVnd).toBe(0);
    expect(seed.course.defaultLessonPriceVnd).toBe(LICH_SU_HUONG_SEN_VIDEO_PRICE_VND);
    expect(seed.course.freePreviewCount).toBe(0);
    expect(seed.course.allowSingleLessonPurchase).toBe(true);
    expect(seed.course.status).toBe("published");
    expect(seed.course.subject).toBe("LỊCH SỬ");

    const videoLessons = seed.lessons.filter((l) => Boolean(l.videoUrl));
    const docOnlyLessons = seed.lessons.filter((l) => !l.videoUrl);
    expect(videoLessons).toHaveLength(120);
    expect(docOnlyLessons).toHaveLength(14);

    for (const v of videoLessons) {
      expect(v.priceVnd).toBe(49);
      expect(v.accessType).toBe("inherit_first_n");
      expect(extractGoogleDriveFileId(v.videoUrl)).toBeTruthy();
      expect(v.durationSeconds || 0).toBeGreaterThan(0);
    }

    for (const d of docOnlyLessons) {
      expect(d.priceVnd).toBe(0);
      expect(d.accessType).toBe("free");
      expect((d.materials || []).length).toBeGreaterThan(0);
    }

    const totalCost = computeCourseTotalCostSummary(seed.course, seed.lessons);
    expect(totalCost.mode).toBe("per_video");
    expect(totalCost.paidLessonsCount).toBe(120);
    expect(totalCost.freeLessonsCount).toBe(14);
    expect(totalCost.totalFullCourseCostVnd).toBe(120 * 49);
    expect(totalCost.paidLessonsSumVnd).toBe(5880);

    const rebuilt = buildCourseOutlineAndStats(seed.course, seed.lessons);
    expect(rebuilt.lessonCount).toBe(134);
    expect(rebuilt.paidLessonCount).toBe(120);
    expect(rebuilt.freeLessonCount).toBe(14);
    expect(rebuilt.minPaidLessonPriceVnd).toBe(49);
    expect(rebuilt.totalFullCourseCostVnd).toBe(5880);
    expect(rebuilt.totalDurationSeconds).toBe(seed.stats.totalDurationSeconds);
  });

  it("validates every single attached document URL is a valid Google Drive link", () => {
    let checked = 0;
    for (const lesson of seed.lessons) {
      for (const mat of lesson.materials || []) {
        expect(extractGoogleDriveFileId(mat.url)).toBeTruthy();
        expect(mat.label.trim().length).toBeGreaterThan(0);
        checked++;
      }
    }
    expect(checked).toBe(139);
  });

  it("never leaks private videoUrl or material URLs in sanitized public course metadata", () => {
    const serialized = JSON.stringify(publicCourse);
    expect(serialized).not.toContain("drive.google.com");
    expect(serialized).not.toContain("videoUrl");
    for (const item of publicCourse.lessonOutline) {
      expect((item as any).videoUrl).toBeUndefined();
      for (const m of item.materialItems || []) {
        expect((m as any).url).toBeUndefined();
      }
    }
  });

  it("builds 5 hierarchical groups, deduplicates shared topic PDFs, and enforces 49đ paywall", () => {
    const lockedAccess = {
      hasCourseAccess: false,
      isFreeCourse: false,
      unlockedCourse: false,
      unlockedLessonIds: [],
      priceVnd: 0,
      accessMode: "per_video" as const,
      salesEnabled: true,
      unlockFullPolicy: "unlock_all_videos" as const,
      freePreviewCount: 0,
      allowSingleLessonPurchase: true,
      userBalance: 1000,
      missingVnd: 0,
      canUnlockCourse: false,
      courseTitle: publicCourse.title,
    };

    const groups = buildCourseHierarchy(publicCourse, lockedAccess, []);
    expect(groups).toHaveLength(5);
    expect(groups.reduce((sum, g) => sum + g.chapters.length, 0)).toBe(23);
    expect(groups.reduce((sum, g) => sum + g.totalLessons, 0)).toBe(134);

    // LIVE C Bài 6 has 4 videos referencing the same 3 shared PDFs -> deduplicated to 3 in topic materials tab
    const liveCGroup = groups.find((g) => g.title.includes("LIVE C"));
    expect(liveCGroup).toBeTruthy();
    const bai6Topic = liveCGroup!.chapters[0].topics.find((t) => t.title.includes("Bài 6"));
    expect(bai6Topic).toBeTruthy();
    expect(bai6Topic!.lessons).toHaveLength(4);
    expect(bai6Topic!.materials).toHaveLength(3);

    // Free doc-only lesson (#1 ĐÁP ÁN SÁCH LTNT) is immediately accessible
    const firstDocOnly = publicCourse.lessonOutline[0];
    const docState = computeLessonAccessState(publicCourse, firstDocOnly, lockedAccess);
    expect(docState.isFree).toBe(true);
    expect(docState.canWatch).toBe(true);

    // Paid video lesson (#3 Bài 1 Liên hợp quốc) requires 49đ unlock
    const firstVideo = publicCourse.lessonOutline[2];
    const lockedState = computeLessonAccessState(publicCourse, firstVideo, lockedAccess);
    expect(lockedState.isFree).toBe(false);
    expect(lockedState.canWatch).toBe(false);
    expect(lockedState.canBuySingle).toBe(true);
    expect(lockedState.effectiveSinglePriceVnd).toBe(49);

    const unlockedState = computeLessonAccessState(publicCourse, firstVideo, {
      ...lockedAccess,
      unlockedLessonIds: [firstVideo.id],
    });
    expect(unlockedState.canWatch).toBe(true);
    expect(unlockedState.unlockedByLesson).toBe(true);
  });
});
