import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyCourseOperationToState, type MutableCourseState } from "../src/services/courseAgentActions";
import * as courseService from "../src/services/courseService";

function makeBaseCourseState(): MutableCourseState {
  return {
    courseId: "course_1",
    title: "Toán 12 Chuyên Sâu",
    code: "TOAN12",
    description: "",
    thumbnailUrl: "",
    subject: "TOÁN HỌC",
    gradeCategory: "Lớp 12",
    instructorName: "Thầy A",
    status: "draft",
    isFeatured: false,
    accessMode: "per_video",
    priceVnd: 0,
    originalPriceVnd: 0,
    defaultLessonPriceVnd: 25000,
    salesEnabled: true,
    unlockFullPolicy: "unlock_all_videos",
    freePreviewCount: 1,
    allowSingleLessonPurchase: true,
    chapters: [{ id: "ch_1", title: "Chương 1: Hàm số", groupTitle: "TOÁN HỌC", order: 0 }],
    lessons: [
      {
        id: "les_1",
        courseId: "course_1",
        chapterId: "ch_1",
        topicTitle: "Đơn điệu",
        title: "Bài 1: Khái niệm đơn điệu",
        order: 0,
        durationMinutes: 20,
        durationSeconds: 1200,
        videoType: "youtube",
        videoUrl: "https://youtube.com/watch?v=abc123456",
        accessType: "free",
        priceVnd: 0,
        includedInCourseUnlock: true,
        materials: [],
      },
    ],
    deletedLessonIds: [],
    selectedLessonId: "les_1",
  };
}

describe("courseAgentActions mutation engine", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("adds a Google Drive video lesson, auto-creates a missing chapter, and auto-probes duration", async () => {
    const spy = vi
      .spyOn(courseService, "probeVideoDurationApi")
      .mockResolvedValue({ durationSeconds: 1850, durationMinutes: 31, source: "drive_mp4_head" });

    const base = makeBaseCourseState();
    const { nextState, message } = await applyCourseOperationToState(base, "ADD_COURSE_LESSONS", {
      chapterTitle: "Chương 2: Tích phân",
      topicTitle: "Nguyên hàm",
      title: "Bài 2: Nguyên hàm cơ bản",
      videoUrl: "https://drive.google.com/file/d/1DriveTestVideo99/view",
      priceVnd: 35000,
      accessType: "paid",
    });

    expect(spy).toHaveBeenCalledWith("https://drive.google.com/file/d/1DriveTestVideo99/view");
    expect(nextState.chapters).toHaveLength(2);
    expect(nextState.chapters[1].title).toBe("Chương 2: Tích phân");
    expect(nextState.lessons).toHaveLength(2);
    expect(nextState.lessons[1]).toMatchObject({
      title: "Bài 2: Nguyên hàm cơ bản",
      videoType: "iframe",
      durationSeconds: 1850,
      durationMinutes: 31,
      priceVnd: 35000,
      accessType: "paid",
      chapterId: nextState.chapters[1].id,
      topicTitle: "Nguyên hàm",
    });
    expect(message).toContain("Nguyên hàm cơ bản");
  });

  it("updates a lesson by 1-based lessonNumber or selectedLessonId and adds materials", async () => {
    const base = makeBaseCourseState();
    const { nextState } = await applyCourseOperationToState(base, "UPDATE_COURSE_LESSON", {
      lessonNumber: 1,
      updates: {
        title: "Bài 1: Đơn điệu (Cập nhật)",
        durationMinutes: 30,
        addMaterials: [{ label: "Đề luyện tập", type: "link", url: "https://dktest.example/doc.pdf" }],
      },
    });

    expect(nextState.lessons[0].title).toBe("Bài 1: Đơn điệu (Cập nhật)");
    expect(nextState.lessons[0].durationMinutes).toBe(30);
    expect(nextState.lessons[0].durationSeconds).toBe(1800);
    expect(nextState.lessons[0].materials).toHaveLength(1);
    expect(nextState.lessons[0].materials![0].label).toBe("Đề luyện tập");
  });

  it("deletes a lesson cleanly, tracks deletedLessonIds, and re-indexes remaining orders", async () => {
    const base = makeBaseCourseState();
    base.lessons.push({
      ...base.lessons[0],
      id: "les_2",
      title: "Bài 2: Cực trị",
      order: 1,
    });

    const { nextState } = await applyCourseOperationToState(base, "DELETE_COURSE_LESSON", {
      lessonTitle: "Khái niệm đơn điệu",
    });

    expect(nextState.lessons).toHaveLength(1);
    expect(nextState.lessons[0].id).toBe("les_2");
    expect(nextState.lessons[0].order).toBe(0);
    expect(nextState.deletedLessonIds).toContain("les_1");
  });

  it("probes missing durations for all Drive/YouTube videos via PROBE_COURSE_DURATIONS", async () => {
    vi.spyOn(courseService, "probeVideoDurationApi").mockResolvedValue({
      durationSeconds: 2400,
      durationMinutes: 40,
      source: "drive_preview",
    });

    const base = makeBaseCourseState();
    base.lessons.push({
      ...base.lessons[0],
      id: "les_drive",
      title: "Video Drive chưa đo",
      videoType: "iframe",
      videoUrl: "https://drive.google.com/file/d/1DriveMissingDur99/view",
      durationMinutes: 0,
      durationSeconds: 0,
      order: 1,
    });

    const { nextState, data } = await applyCourseOperationToState(base, "PROBE_COURSE_DURATIONS", {
      onlyMissing: true,
    });

    expect(data.updatedCount).toBe(1);
    expect(nextState.lessons[1].durationSeconds).toBe(2400);
    expect(nextState.lessons[1].durationMinutes).toBe(40);
  });

  it("deletes all unassigned/orphan lessons (both chapterId=null and dangling old chapterId) via DELETE_UNASSIGNED_LESSONS", async () => {
    const base = makeBaseCourseState();
    base.lessons.push(
      {
        ...base.lessons[0],
        id: "les_orphan_null",
        chapterId: null,
        title: "Bài cũ không chương",
        order: 1,
      },
      {
        ...base.lessons[0],
        id: "les_orphan_dangling",
        chapterId: "ch_removed_v218",
        title: "Bài cũ v2.1.8 sót lại",
        order: 2,
      }
    );

    const { nextState, data } = await applyCourseOperationToState(base, "DELETE_UNASSIGNED_LESSONS", {});
    expect(data.deletedCount).toBe(2);
    expect(nextState.lessons.map((l) => l.id)).toEqual(["les_1"]);
    expect(nextState.deletedLessonIds).toEqual(
      expect.arrayContaining(["les_orphan_null", "les_orphan_dangling"])
    );
  });

  it("bulk-deletes lessons by filter and gracefully falls back when DELETE_COURSE_LESSON receives unassignedOnly/chapterTitle", async () => {
    const base = makeBaseCourseState();
    base.chapters.push({ id: "ch_2", title: "Chương 2: Hình học", groupTitle: "TOÁN HỌC", order: 1 });
    base.lessons.push(
      {
        ...base.lessons[0],
        id: "les_2",
        chapterId: "ch_2",
        topicTitle: "Oxyz",
        title: "Bài 2: Tọa độ Oxyz",
        order: 1,
      },
      {
        ...base.lessons[0],
        id: "les_3",
        chapterId: null,
        title: "Bài rác chưa gắn chương",
        order: 2,
      }
    );

    // Fallback via DELETE_COURSE_LESSON with unassignedOnly: true
    const step1 = await applyCourseOperationToState(base, "DELETE_COURSE_LESSON", {
      unassignedOnly: true,
    });
    expect(step1.data.deletedCount).toBe(1);
    expect(step1.nextState.lessons.map((l) => l.id)).toEqual(["les_1", "les_2"]);

    // BULK_DELETE_COURSE_LESSONS by chapterTitle
    const step2 = await applyCourseOperationToState(step1.nextState, "BULK_DELETE_COURSE_LESSONS", {
      filter: { chapterTitle: "Hình học" },
    });
    expect(step2.data.deletedCount).toBe(1);
    expect(step2.nextState.lessons.map((l) => l.id)).toEqual(["les_1"]);
    expect(step2.nextState.deletedLessonIds).toEqual(expect.arrayContaining(["les_3", "les_2"]));
  });

  it("manages Level-1 groups (rename, reorder, delete with lessons) and chapter deleteLessons=true", async () => {
    const base = makeBaseCourseState();
    base.chapters.push({ id: "ch_2", title: "1. Ngữ pháp", groupTitle: "TIẾNG ANH", order: 1 });
    base.lessons.push({
      ...base.lessons[0],
      id: "les_en_1",
      chapterId: "ch_2",
      title: "Thì hiện tại đơn",
      order: 1,
    });

    // Rename group
    const renamed = await applyCourseOperationToState(base, "MANAGE_COURSE_GROUP", {
      action: "rename",
      groupTitle: "TIENG ANH",
      newGroupTitle: "2. TIẾNG ANH",
    });
    expect(renamed.nextState.chapters[1].groupTitle).toBe("2. TIẾNG ANH");

    // Reorder group up
    const reordered = await applyCourseOperationToState(renamed.nextState, "MANAGE_COURSE_GROUP", {
      action: "reorder",
      groupTitle: "2. TIẾNG ANH",
      direction: "up",
    });
    expect(reordered.nextState.chapters[0].groupTitle).toBe("2. TIẾNG ANH");

    // Delete chapter WITH its lessons
    const delChap = await applyCourseOperationToState(reordered.nextState, "MANAGE_COURSE_CHAPTER", {
      action: "delete",
      chapterId: "ch_2",
      deleteLessons: true,
    });
    expect(delChap.nextState.chapters.map((c) => c.id)).toEqual(["ch_1"]);
    expect(delChap.nextState.lessons.map((l) => l.id)).toEqual(["les_1"]);
    expect(delChap.nextState.deletedLessonIds).toContain("les_en_1");

    // Delete entire remaining group WITH its lessons
    const delGrp = await applyCourseOperationToState(delChap.nextState, "MANAGE_COURSE_GROUP", {
      action: "delete",
      groupTitle: "TOÁN HỌC",
      deleteLessons: true,
    });
    expect(delGrp.nextState.chapters).toHaveLength(0);
    expect(delGrp.nextState.lessons).toHaveLength(0);
    expect(delGrp.nextState.deletedLessonIds).toEqual(expect.arrayContaining(["les_en_1", "les_1"]));
  });
});
