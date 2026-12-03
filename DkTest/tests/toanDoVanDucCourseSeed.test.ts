import { describe, expect, it } from "vitest";
import {
  getSanitizedToanDoVanDucCourse,
  getToanDoVanDucCourseSeed,
  TOAN_DO_VAN_DUC_COURSE_ID,
  TOAN_DO_VAN_DUC_VIDEO_PRICE_VND,
} from "../server/data/toanDoVanDucCourseSeed";
import {
  BUILTIN_COURSE_SEED_IDS,
  getBuiltinCourseSeedById,
  getBuiltinLessonById,
} from "../server/services/courseSeedService";
import { LICH_SU_HUONG_SEN_COURSE_ID } from "../server/data/lichSuHuongSenCourseSeed";
import {
  buildCourseHierarchy,
  buildCourseOutlineAndStats,
  computeCourseTotalCostSummary,
  isLessonEffectivelyFree,
} from "../src/services/courseService";

function estimateFirestoreDocBytes(val: any): number {
  if (val === null || val === undefined || typeof val === "boolean") return 1;
  if (typeof val === "number") return 8;
  if (typeof val === "string") return Buffer.byteLength(val, "utf8") + 1;
  if (Array.isArray(val)) return val.reduce((sum, item) => sum + estimateFirestoreDocBytes(item), 0);
  if (typeof val === "object") {
    let bytes = 32;
    for (const [k, v] of Object.entries(val)) {
      if (v === undefined) continue;
      bytes += Buffer.byteLength(k, "utf8") + 1 + estimateFirestoreDocBytes(v);
    }
    return bytes;
  }
  return 8;
}

describe("Toán 12 Thầy Đỗ Văn Đức (TENS) built-in seed & security boundaries", () => {
  it("registers both built-in courses in BUILTIN_COURSE_SEED_IDS and resolves them", () => {
    expect(BUILTIN_COURSE_SEED_IDS).toContain(LICH_SU_HUONG_SEN_COURSE_ID);
    expect(BUILTIN_COURSE_SEED_IDS).toContain(TOAN_DO_VAN_DUC_COURSE_ID);

    const seed = getBuiltinCourseSeedById(TOAN_DO_VAN_DUC_COURSE_ID);
    expect(seed).not.toBeNull();
    expect(seed!.courseId).toBe(TOAN_DO_VAN_DUC_COURSE_ID);

    const firstLesson = getBuiltinLessonById(TOAN_DO_VAN_DUC_COURSE_ID, seed!.lessons[0].id);
    expect(firstLesson).not.toBeNull();
    expect(firstLesson!.videoUrl).toContain("https://drive.google.com/file/d/");
  });

  it("contains exact verified structure: 11 groups, 64 chapters, 522 lessons, 521 videos @ 49đ, 1 doc-only @ 0đ, 1316 doc attachments", () => {
    const seed = getToanDoVanDucCourseSeed();
    expect(seed.stats.groupCount).toBe(11);
    expect(seed.stats.chapterCount).toBe(64);
    expect(seed.stats.lessonCount).toBe(522);
    expect(seed.stats.videoLessonCount).toBe(521);
    expect(seed.stats.docOnlyLessonCount).toBe(1);
    expect(seed.stats.materialsCount).toBe(1316);
    expect(seed.stats.totalFullCourseCostVnd).toBe(521 * TOAN_DO_VAN_DUC_VIDEO_PRICE_VND);

    expect(seed.course.accessMode).toBe("per_video");
    expect(seed.course.defaultLessonPriceVnd).toBe(49);
    expect(seed.course.freePreviewCount).toBe(0);
    expect(seed.course.lessonCount).toBe(522);
    expect(seed.course.paidLessonCount).toBe(521);
    expect(seed.course.freeLessonCount).toBe(1);

    const cost = computeCourseTotalCostSummary(seed.course, seed.lessons);
    expect(cost.totalFullCourseCostVnd).toBe(521 * 49);

    const docOnlyLessons = seed.lessons.filter((l) => !l.videoUrl);
    expect(docOnlyLessons).toHaveLength(1);
    expect(docOnlyLessons[0].priceVnd).toBe(0);
    expect(docOnlyLessons[0].accessType).toBe("free");
    expect(isLessonEffectivelyFree(seed.course, docOnlyLessons[0])).toBe(true);
    expect(docOnlyLessons[0].materials?.length).toBeGreaterThan(0);
  });

  it("NEVER leaks videoUrl or Google Drive PDF URLs into the sanitized public Course document", () => {
    const seed = getToanDoVanDucCourseSeed();
    const publicCourse = getSanitizedToanDoVanDucCourse();
    const serialized = JSON.stringify(publicCourse);

    expect(serialized).not.toContain("drive.google.com");
    expect(serialized).not.toContain("videoUrl");

    for (const lesson of seed.lessons) {
      if (lesson.videoUrl) {
        const vidId = lesson.videoUrl.match(/\/d\/([^/]+)/)?.[1];
        if (vidId) {
          expect(serialized).not.toContain(vidId);
        }
      }
    }
  });

  it("stays comfortably under Firestore's 1 MiB document size ceiling both in seed and after CourseEditor saveCourseWithLessons compaction", () => {
    const seed = getToanDoVanDucCourseSeed();
    const seedDocBytes = estimateFirestoreDocBytes(seed.course);
    expect(seedDocBytes).toBeLessThan(450_000);

    const rebuilt = buildCourseOutlineAndStats(seed.course, seed.lessons);
    const rebuiltDocBytes = estimateFirestoreDocBytes({
      ...seed.course,
      lessonOutline: rebuilt.lessonOutline,
    });
    expect(rebuiltDocBytes).toBeLessThan(450_000);
    expect(rebuilt.lessonCount).toBe(522);
    expect(rebuilt.totalFullCourseCostVnd).toBe(521 * 49);
  });

  it("builds a valid 3-level hierarchy including BOOK 2 (2 chapters, 47 lessons)", () => {
    const publicCourse = getSanitizedToanDoVanDucCourse();
    const groups = buildCourseHierarchy(publicCourse, null, []);
    expect(groups).toHaveLength(11);
    const book2 = groups.find((g) => g.title.includes("BOOK 2"));
    expect(book2).toBeDefined();
    expect(book2!.chapters).toHaveLength(2);
    expect(book2!.totalLessons).toBe(47);
  });
});
