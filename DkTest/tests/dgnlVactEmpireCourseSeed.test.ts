import { describe, expect, it } from "vitest";
import {
  DGNL_VACT_EMPIRE_COURSE_ID,
  DGNL_VACT_EMPIRE_VIDEO_PRICE_VND,
  getDgnlVactEmpireCourseSeed,
  getSanitizedDgnlVactEmpireCourse,
} from "../server/data/dgnlVactEmpireCourseSeed";
import { LICH_SU_HUONG_SEN_COURSE_ID } from "../server/data/lichSuHuongSenCourseSeed";
import { TOAN_DO_VAN_DUC_COURSE_ID } from "../server/data/toanDoVanDucCourseSeed";
import { VAT_LY_VU_NGOC_ANH_COURSE_ID } from "../server/data/vatLyVuNgocAnhCourseSeed";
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

describe("ĐGNL V-ACT 2K9 EMPIRE TEAM built-in seed & security boundaries (v2.1.8)", () => {
  it("registers all 4 built-in courses consistently on server and client", () => {
    expect(BUILTIN_COURSE_SEED_IDS).toEqual([
      LICH_SU_HUONG_SEN_COURSE_ID,
      TOAN_DO_VAN_DUC_COURSE_ID,
      VAT_LY_VU_NGOC_ANH_COURSE_ID,
      DGNL_VACT_EMPIRE_COURSE_ID,
    ]);
    expect(BUILTIN_COURSE_IDS).toEqual([
      LICH_SU_HUONG_SEN_COURSE_ID,
      TOAN_DO_VAN_DUC_COURSE_ID,
      VAT_LY_VU_NGOC_ANH_COURSE_ID,
      DGNL_VACT_EMPIRE_COURSE_ID,
    ]);

    const seed = getBuiltinCourseSeedById(DGNL_VACT_EMPIRE_COURSE_ID);
    expect(seed).not.toBeNull();
    expect(seed!.courseId).toBe(DGNL_VACT_EMPIRE_COURSE_ID);

    const firstLesson = getBuiltinLessonById(DGNL_VACT_EMPIRE_COURSE_ID, seed!.lessons[0].id);
    expect(firstLesson).not.toBeNull();
    expect(firstLesson!.videoUrl).toContain("https://drive.google.com/file/d/");
  });

  it("contains exact verified V-ACT Empire structure (17 groups, 93 chapters, 886 lessons: 853 videos @ 49đ + 33 doc-only @ 0đ) and strictly excludes non-requested sections", () => {
    const seed = getDgnlVactEmpireCourseSeed();
    expect(seed.stats.groupCount).toBe(17);
    expect(seed.stats.chapterCount).toBe(93);
    expect(seed.stats.lessonCount).toBe(886);
    expect(seed.stats.videoLessonCount).toBe(853);
    expect(seed.stats.docOnlyLessonCount).toBe(33);
    expect(seed.stats.materialsCount).toBe(7974);
    expect(seed.stats.totalFullCourseCostVnd).toBe(853 * DGNL_VACT_EMPIRE_VIDEO_PRICE_VND);

    // Every single lesson must have a non-empty title and either videoUrl or PDF materials
    for (const lesson of seed.lessons) {
      expect(lesson.title.trim().length).toBeGreaterThan(2);
      expect(Boolean(lesson.videoUrl) || (lesson.materials?.length || 0) > 0).toBe(true);
    }

    // Strictly verify ONLY the 2 requested sections are included (12 under KHÓA 1 + 5 under BỔ TRỢ HSA-VACT)
    const groupTitles = Array.from(new Set(seed.course.chapters.map((c) => c.groupTitle || "")));
    expect(groupTitles).toHaveLength(17);
    const k1Groups = groupTitles.filter((g) => g.startsWith("KHÓA 1 V-ACT 2K9 — "));
    const btGroups = groupTitles.filter((g) => g.startsWith("BỔ TRỢ HSA-VACT — "));
    expect(k1Groups).toHaveLength(12);
    expect(btGroups).toHaveLength(5);

    for (const gt of groupTitles) {
      const low = gt.toLowerCase();
      expect(low).not.toContain("thpt quốc gia");
      expect(low).not.toContain("casio");
      expect(low).not.toContain("hsg");
      expect(low).not.toContain("thi thử");
      expect(low).not.toContain("hk2 lớp 11");
    }

    expect(seed.course.accessMode).toBe("per_video");
    expect(seed.course.defaultLessonPriceVnd).toBe(49);
    expect(seed.course.paidVideoPreviewEnabled).toBe(false);
    expect(seed.course.paidVideoPreviewSeconds).toBe(180);

    const cost = computeCourseTotalCostSummary(seed.course, seed.lessons);
    expect(cost.totalFullCourseCostVnd).toBe(853 * 49);

    const docOnly = seed.lessons.filter((l) => !l.videoUrl);
    expect(docOnly).toHaveLength(33);
    for (const d of docOnly) {
      expect(d.priceVnd).toBe(0);
      expect(d.accessType).toBe("free");
      expect(isLessonEffectivelyFree(seed.course, d)).toBe(true);
    }
  });

  it("NEVER leaks videoUrl or Google Drive PDF URLs into the sanitized public V-ACT Course document", () => {
    const seed = getDgnlVactEmpireCourseSeed();
    const publicCourse = getSanitizedDgnlVactEmpireCourse();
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
    const seed = getDgnlVactEmpireCourseSeed();
    const seedDocBytes = estimateFirestoreDocBytes(seed.course);
    expect(seedDocBytes).toBeLessThan(850_000);

    const rebuilt = buildCourseOutlineAndStats(seed.course, seed.lessons);
    const rebuiltDocBytes = estimateFirestoreDocBytes({
      ...seed.course,
      lessonOutline: rebuilt.lessonOutline,
    });
    expect(rebuiltDocBytes).toBeLessThan(850_000);
    expect(rebuilt.lessonCount).toBe(886);
    expect(rebuilt.totalFullCourseCostVnd).toBe(853 * 49);

    const groups = buildCourseHierarchy(seed.course, null, []);
    expect(groups).toHaveLength(17);
  });
});
