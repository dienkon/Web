import { describe, expect, it } from "vitest";
import {
  getSanitizedVatLyVuNgocAnhCourse,
  getVatLyVuNgocAnhCourseSeed,
  VAT_LY_VU_NGOC_ANH_COURSE_ID,
  VAT_LY_VU_NGOC_ANH_VIDEO_PRICE_VND,
} from "../server/data/vatLyVuNgocAnhCourseSeed";
import { getToanDoVanDucCourseSeed, TOAN_DO_VAN_DUC_COURSE_ID } from "../server/data/toanDoVanDucCourseSeed";
import { LICH_SU_HUONG_SEN_COURSE_ID } from "../server/data/lichSuHuongSenCourseSeed";
import { DGNL_VACT_EMPIRE_COURSE_ID } from "../server/data/dgnlVactEmpireCourseSeed";
import { SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID } from "../server/data/sinhHocTruongCongKienCourseSeed";
import {
  BUILTIN_COURSE_SEED_IDS,
  getBuiltinCourseSeedById,
  getBuiltinLessonById,
} from "../server/services/courseSeedService";
import {
  buildCourseHierarchy,
  buildCourseOutlineAndStats,
  BUILTIN_COURSE_IDS,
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

describe("Vật lý 12 Thầy Vũ Ngọc Anh (MAPSTUDY) built-in seed & Thầy Đức duration backfill (v2.1.7)", () => {
  it("registers all 4 built-in courses consistently on server and client", () => {
    expect(BUILTIN_COURSE_SEED_IDS).toEqual([
      LICH_SU_HUONG_SEN_COURSE_ID,
      TOAN_DO_VAN_DUC_COURSE_ID,
      VAT_LY_VU_NGOC_ANH_COURSE_ID,
      DGNL_VACT_EMPIRE_COURSE_ID,
      SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
    ]);
    expect(BUILTIN_COURSE_IDS).toEqual([
      LICH_SU_HUONG_SEN_COURSE_ID,
      TOAN_DO_VAN_DUC_COURSE_ID,
      VAT_LY_VU_NGOC_ANH_COURSE_ID,
      DGNL_VACT_EMPIRE_COURSE_ID,
      SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
    ]);

    const seed = getBuiltinCourseSeedById(VAT_LY_VU_NGOC_ANH_COURSE_ID);
    expect(seed).not.toBeNull();
    expect(seed!.courseId).toBe(VAT_LY_VU_NGOC_ANH_COURSE_ID);

    const firstLesson = getBuiltinLessonById(VAT_LY_VU_NGOC_ANH_COURSE_ID, seed!.lessons[0].id);
    expect(firstLesson).not.toBeNull();
    expect(firstLesson!.videoUrl).toContain("https://drive.google.com/file/d/");
  });

  it("contains exact verified VNA structure (7 groups, 48 chapters, 676 lessons, 661 videos @ 49đ, 15 doc-only @ 0đ) and strictly excludes LIVE I đợt 2/3 & HSG cấp tỉnh", () => {
    const seed = getVatLyVuNgocAnhCourseSeed();
    expect(seed.stats.groupCount).toBe(7);
    expect(seed.stats.chapterCount).toBe(48);
    expect(seed.stats.lessonCount).toBe(676);
    expect(seed.stats.videoLessonCount).toBe(661);
    expect(seed.stats.docOnlyLessonCount).toBe(15);
    expect(seed.stats.materialsCount).toBe(538);
    expect(seed.stats.totalFullCourseCostVnd).toBe(661 * VAT_LY_VU_NGOC_ANH_VIDEO_PRICE_VND);

    // Real durations captured during scrape + backfill
    const videosWithDur = seed.lessons.filter(
      (l) => Boolean(l.videoUrl) && (l.durationSeconds || 0) > 0
    );
    expect(videosWithDur.length).toBe(411);
    expect(seed.stats.totalDurationSeconds).toBeGreaterThan(700_000);

    // Strictly verify excluded courses are NOT present anywhere in chapter groups
    const groupTitles = Array.from(new Set(seed.course.chapters.map((c) => c.groupTitle || "")));
    expect(groupTitles).toHaveLength(7);
    for (const gt of groupTitles) {
      expect(gt.toLowerCase()).not.toContain("đợt 2");
      expect(gt.toLowerCase()).not.toContain("đợt 3");
      expect(gt.toLowerCase()).not.toContain("hsg");
      expect(gt.toLowerCase()).not.toContain("cấp tỉnh");
    }

    expect(seed.course.accessMode).toBe("per_video");
    expect(seed.course.defaultLessonPriceVnd).toBe(49);
    expect(seed.course.paidVideoPreviewEnabled).toBe(false);
    expect(seed.course.paidVideoPreviewSeconds).toBe(180);

    const cost = computeCourseTotalCostSummary(seed.course, seed.lessons);
    expect(cost.totalFullCourseCostVnd).toBe(661 * 49);

    const docOnly = seed.lessons.filter((l) => !l.videoUrl);
    expect(docOnly).toHaveLength(15);
    for (const d of docOnly) {
      expect(d.priceVnd).toBe(0);
      expect(d.accessType).toBe("free");
      expect(isLessonEffectivelyFree(seed.course, d)).toBe(true);
    }
  });

  it("NEVER leaks videoUrl or Google Drive PDF URLs into the sanitized public VNA Course document", () => {
    const seed = getVatLyVuNgocAnhCourseSeed();
    const publicCourse = getSanitizedVatLyVuNgocAnhCourse();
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
    const seed = getVatLyVuNgocAnhCourseSeed();
    const seedDocBytes = estimateFirestoreDocBytes(seed.course);
    expect(seedDocBytes).toBeLessThan(600_000);

    const rebuilt = buildCourseOutlineAndStats(seed.course, seed.lessons);
    const rebuiltDocBytes = estimateFirestoreDocBytes({
      ...seed.course,
      lessonOutline: rebuilt.lessonOutline,
    });
    expect(rebuiltDocBytes).toBeLessThan(600_000);
    expect(rebuilt.lessonCount).toBe(676);
    expect(rebuilt.totalFullCourseCostVnd).toBe(661 * 49);

    const groups = buildCourseHierarchy(seed.course, null, []);
    expect(groups).toHaveLength(7);
  });

  it("verifies Thầy Đỗ Văn Đức seed has 50 real backfilled durations (16 original + 34 new) and bumped seedVersion 2.1.7", () => {
    const dvd = getToanDoVanDucCourseSeed();
    expect(dvd.seedVersion).toBe("2.1.7");
    const withDur = dvd.lessons.filter((l) => Boolean(l.videoUrl) && (l.durationSeconds || 0) > 0);
    expect(withDur.length).toBe(50);
    expect(dvd.stats.totalDurationSeconds).toBeGreaterThan(180_000);
  });
});
