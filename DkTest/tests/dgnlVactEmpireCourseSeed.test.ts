import { describe, expect, it } from "vitest";
import {
  DGNL_VACT_EMPIRE_COURSE_ID,
  DGNL_VACT_EMPIRE_SEED_VERSION,
  DGNL_VACT_EMPIRE_VIDEO_PRICE_VND,
  getDgnlVactEmpireCourseSeed,
  getSanitizedDgnlVactEmpireCourse,
} from "../server/data/dgnlVactEmpireCourseSeed";
import { LICH_SU_HUONG_SEN_COURSE_ID } from "../server/data/lichSuHuongSenCourseSeed";
import { SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID } from "../server/data/sinhHocTruongCongKienCourseSeed";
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

describe("ĐGNL V-ACT 2K9 EMPIRE TEAM built-in seed & security boundaries (v2.1.11)", () => {
  it("registers all 4 built-in courses consistently on server and client", () => {
    expect(DGNL_VACT_EMPIRE_SEED_VERSION).toBe("2.1.11");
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

    const seed = getBuiltinCourseSeedById(DGNL_VACT_EMPIRE_COURSE_ID);
    expect(seed).not.toBeNull();
    expect(seed!.courseId).toBe(DGNL_VACT_EMPIRE_COURSE_ID);

    const firstLesson = getBuiltinLessonById(DGNL_VACT_EMPIRE_COURSE_ID, seed!.lessons[0].id);
    expect(firstLesson).not.toBeNull();
    expect(firstLesson!.videoUrl).toContain("https://drive.google.com/file/d/");
  });

  it("contains exact deduplicated V-ACT Empire v2.1.9 hierarchy (7 groups, 22 chapters, 631 unique lessons: 603 videos @ 49đ + 28 doc-only @ 0đ)", () => {
    const seed = getDgnlVactEmpireCourseSeed();
    expect(seed.stats.groupCount).toBe(7);
    expect(seed.stats.chapterCount).toBe(22);
    expect(seed.stats.lessonCount).toBe(631);
    expect(seed.stats.videoLessonCount).toBe(603);
    expect(seed.stats.docOnlyLessonCount).toBe(28);
    expect(seed.stats.materialsCount).toBe(4122);
    expect(seed.stats.totalFullCourseCostVnd).toBe(603 * DGNL_VACT_EMPIRE_VIDEO_PRICE_VND);

    // Every single lesson must have a non-empty title, either videoUrl or PDF materials,
    // and ZERO duplicate material URLs or duplicate normalized labels within the same lesson!
    for (const lesson of seed.lessons) {
      expect(lesson.title.trim().length).toBeGreaterThan(2);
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

    // Exact 7 clean top-level groups matching the Empire syllabus layout
    const groupTitles = Array.from(new Set(seed.course.chapters.map((c) => c.groupTitle || "")));
    expect(groupTitles).toEqual([
      "TƯ VẤN HỌC VIÊN",
      "1. TIẾNG VIỆT",
      "2. TIẾNG ANH",
      "3. TOÁN HỌC",
      "4. TƯ DUY KHOA HỌC",
      "5. CHỮA ĐỀ ĐÁNH GIÁ NĂNG LỰC CÁC NĂM",
      "6. BỔ TRỢ KIẾN THỨC CHUNG HSA-VACT EMPIRE",
    ]);

    for (const gt of groupTitles) {
      const low = gt.toLowerCase();
      expect(low).not.toContain("thpt quốc gia");
      expect(low).not.toContain("casio");
      expect(low).not.toContain("hsg");
      expect(low).not.toContain("thi thử");
      expect(low).not.toContain("hk2 lớp 11");
    }

    // Verify exact Tiếng Việt topic order
    const tvChapter = seed.course.chapters.find((c) => c.groupTitle === "1. TIẾNG VIỆT");
    expect(tvChapter?.title).toBe("1. CHUYÊN ĐỀ NỀN TẢNG");
    const tvTopics = Array.from(
      new Set(seed.lessons.filter((l) => l.chapterId === tvChapter?.id).map((l) => l.topicTitle || ""))
    );
    expect(tvTopics).toEqual([
      "PHÂN TÍCH CẤU TRÚC ĐỀ THI",
      "CHUYÊN ĐỀ 1 TỪ VÀ CÂU",
      "CHUYÊN ĐỀ 2 TIẾNG VIỆT MỞ RỘNG",
      "CHUYÊN ĐỀ 3 VĂN HỌC DÂN GIAN VÀ SÂN KHẤU DÂN GIAN",
      "CHUYÊN ĐỀ 4 VĂN HỌC TRUNG ĐẠI VIỆT NAM",
      "CHUYÊN ĐỀ 5 VĂN HỌC VIỆT NAM HIỆN ĐẠI",
      "ĐỀ LUYỆN TỔNG HỢP",
    ]);

    // Verify Toán Nền tảng has 20 topics strictly ordered CHỦ ĐỀ 1 .. CHỦ ĐỀ 20
    const toanCh1 = seed.course.chapters.find((c) => c.groupTitle === "3. TOÁN HỌC");
    const toanTopics = Array.from(
      new Set(seed.lessons.filter((l) => l.chapterId === toanCh1?.id).map((l) => l.topicTitle || ""))
    );
    expect(toanTopics).toHaveLength(20);
    expect(toanTopics[0]).toMatch(/^CHỦ ĐỀ 1\b/i);
    expect(toanTopics[19]).toMatch(/^CHỦ ĐỀ 20\b/i);

    // Verify Tư duy Khoa học has exact 8 subject chapters and Hóa học has all 8 video lessons rescued
    const tdkhChapters = seed.course.chapters
      .filter((c) => c.groupTitle === "4. TƯ DUY KHOA HỌC")
      .map((c) => c.title);
    expect(tdkhChapters).toEqual([
      "1. TOÁN LOGIC",
      "2. TOÁN PTSL",
      "3. VẬT LÝ",
      "4. HÓA HỌC",
      "5. SINH HỌC",
      "6. LỊCH SỬ",
      "7. ĐỊA LÝ",
      "8. KINH TẾ PHÁP LUẬT",
    ]);
    const hoaChapter = seed.course.chapters.find(
      (c) => c.groupTitle === "4. TƯ DUY KHOA HỌC" && c.title === "4. HÓA HỌC"
    );
    const hoaLessons = seed.lessons.filter((l) => l.chapterId === hoaChapter?.id);
    expect(hoaLessons).toHaveLength(8);
    expect(hoaLessons.every((l) => Boolean(l.videoUrl))).toBe(true);

    expect(seed.course.accessMode).toBe("per_video");
    expect(seed.course.defaultLessonPriceVnd).toBe(49);
    expect(seed.course.paidVideoPreviewEnabled).toBe(false);
    expect(seed.course.paidVideoPreviewSeconds).toBe(180);

    const cost = computeCourseTotalCostSummary(seed.course, seed.lessons);
    expect(cost.totalFullCourseCostVnd).toBe(603 * 49);

    const docOnly = seed.lessons.filter((l) => !l.videoUrl);
    expect(docOnly).toHaveLength(28);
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
    expect(seedDocBytes).toBeLessThan(600_000);

    const rebuilt = buildCourseOutlineAndStats(seed.course, seed.lessons);
    const rebuiltDocBytes = estimateFirestoreDocBytes({
      ...seed.course,
      lessonOutline: rebuilt.lessonOutline,
    });
    expect(rebuiltDocBytes).toBeLessThan(600_000);
    expect(rebuilt.lessonCount).toBe(631);
    expect(rebuilt.totalFullCourseCostVnd).toBe(603 * 49);

    const groups = buildCourseHierarchy(seed.course, null, []);
    expect(groups).toHaveLength(7);

    // Verify ZERO ghost "Tài liệu bài N (#i)" rows and exact deduplicated topic material count
    let totalHierarchyMaterials = 0;
    for (const g of groups) {
      for (const ch of g.chapters) {
        for (const tp of ch.topics) {
          totalHierarchyMaterials += tp.materials.length;
          for (const mat of tp.materials) {
            expect(mat.label).not.toMatch(/^Tài liệu bài \d+/);
          }
        }
      }
    }
    expect(totalHierarchyMaterials).toBe(602);
  });
});
