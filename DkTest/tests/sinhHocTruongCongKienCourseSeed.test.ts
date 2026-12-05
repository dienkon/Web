import { describe, expect, it } from "vitest";
import {
  getSanitizedSinhHocTruongCongKienCourse,
  getSinhHocTruongCongKienCourseSeed,
  SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
  SINH_HOC_TRUONG_CONG_KIEN_SEED_VERSION,
  SINH_HOC_TRUONG_CONG_KIEN_VIDEO_PRICE_VND,
} from "../server/data/sinhHocTruongCongKienCourseSeed";
import { DGNL_VACT_EMPIRE_COURSE_ID } from "../server/data/dgnlVactEmpireCourseSeed";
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
  canonicalMaterialUrlKey,
  computeCourseTotalCostSummary,
  isLessonEffectivelyFree,
  normalizeMaterialLabelKey,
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

describe("Sinh học 12 2K9 — Thầy Trương Công Kiên built-in seed & security boundaries (v2.1.13)", () => {
  it("registers all 5 built-in courses consistently on server and client", () => {
    expect(SINH_HOC_TRUONG_CONG_KIEN_SEED_VERSION).toBe("2.1.13");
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

    const seed = getBuiltinCourseSeedById(SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID);
    expect(seed).not.toBeNull();
    expect(seed!.courseId).toBe(SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID);

    const firstLesson = getBuiltinLessonById(SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID, seed!.lessons[0].id);
    expect(firstLesson).not.toBeNull();
    expect(firstLesson!.videoUrl).toContain("https://drive.google.com/file/d/");
  });

  it("contains exact verified Sinh học Thầy Trương Công Kiên structure (3 groups, 12 chapters, 171 lessons: 169 videos @ 49đ + 2 doc-only @ 0đ) and excludes Cô Trà My", () => {
    const seed = getSinhHocTruongCongKienCourseSeed();
    expect(seed.stats.groupCount).toBe(3);
    expect(seed.stats.chapterCount).toBe(12);
    expect(seed.stats.lessonCount).toBe(171);
    expect(seed.stats.videoLessonCount).toBe(169);
    expect(seed.stats.docOnlyLessonCount).toBe(2);
    expect(seed.stats.materialsCount).toBe(101);
    expect(seed.stats.totalFullCourseCostVnd).toBe(169 * SINH_HOC_TRUONG_CONG_KIEN_VIDEO_PRICE_VND);

    const groupTitles = Array.from(new Set(seed.course.chapters.map((c) => c.groupTitle || "")));
    expect(groupTitles).toEqual([
      "1. KHỞI ĐỘNG & LẤY GỐC SINH HỌC 12 (2K9)",
      "2. CHUYÊN ĐỀ DI TRUYỀN HỌC & TIẾN HÓA (XPS2K9)",
      "3. PHÁC ĐỒ SINH, VẬN DỤNG CAO & CHỮA ĐỀ",
    ]);

    for (const lesson of seed.lessons) {
      expect(lesson.title.trim().length).toBeGreaterThan(2);
      expect(lesson.title.toLowerCase()).not.toContain("trà my");
      expect(Boolean(lesson.videoUrl) || (lesson.materials?.length || 0) > 0).toBe(true);
      const seenUrl = new Set<string>();
      const seenLbl = new Set<string>();
      for (const m of lesson.materials || []) {
        const uKey = canonicalMaterialUrlKey(m.url);
        const lKey = normalizeMaterialLabelKey(m.label || m.fileName);
        if (uKey) {
          expect(seenUrl.has(uKey)).toBe(false);
          seenUrl.add(uKey);
        }
        if (lKey) {
          expect(seenLbl.has(`${m.type}::${lKey}`)).toBe(false);
          seenLbl.add(`${m.type}::${lKey}`);
        }
      }
    }

    expect(seed.course.accessMode).toBe("per_video");
    expect(seed.course.defaultLessonPriceVnd).toBe(49);
    expect(seed.course.subject).toBe("SINH HỌC");
    expect(seed.course.thumbnailUrl).toBe("/images/subjects/sinh-hoc.jpg");

    const cost = computeCourseTotalCostSummary(seed.course, seed.lessons);
    expect(cost.totalFullCourseCostVnd).toBe(169 * 49);

    const docOnly = seed.lessons.filter((l) => !l.videoUrl);
    expect(docOnly).toHaveLength(2);
    for (const d of docOnly) {
      expect(d.priceVnd).toBe(0);
      expect(d.accessType).toBe("free");
      expect(isLessonEffectivelyFree(seed.course, d)).toBe(true);
    }
  });

  it("NEVER leaks videoUrl or Google Drive PDF URLs into the sanitized public Course document", () => {
    const seed = getSinhHocTruongCongKienCourseSeed();
    const publicCourse = getSanitizedSinhHocTruongCongKienCourse();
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

  it("stays comfortably under Firestore's 1 MiB ceiling and produces clean deduplicated hierarchy with 0 ghost rows", () => {
    const seed = getSinhHocTruongCongKienCourseSeed();
    const seedDocBytes = estimateFirestoreDocBytes(seed.course);
    expect(seedDocBytes).toBeLessThan(200_000);

    const rebuilt = buildCourseOutlineAndStats(seed.course, seed.lessons);
    expect(rebuilt.lessonCount).toBe(171);
    expect(rebuilt.totalFullCourseCostVnd).toBe(169 * 49);

    const groups = buildCourseHierarchy(seed.course, null, []);
    expect(groups).toHaveLength(3);

    let totalMats = 0;
    for (const g of groups) {
      for (const ch of g.chapters) {
        for (const tp of ch.topics) {
          totalMats += tp.materials.length;
          for (const m of tp.materials) {
            expect(m.label).not.toMatch(/^Tài liệu bài \d+/);
            expect(m.label).not.toMatch(/^Mở file PDF/i);
          }
        }
      }
    }
    expect(totalMats).toBe(82);
  });
});
