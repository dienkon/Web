import type { Course, CourseChapter, CourseLessonOutlineItem } from "../types";

export const COURSE_ANALYTICS_UPDATED_EVENT = "dktest-course-analytics-updated";
const STORAGE_PREFIX = "dktest_course_study_v1_";

export interface TrackedCourseEntry {
  /** Either `courseId` (whole course) or `${courseId}::${groupTitle}` (sub-course / phần) */
  key: string;
  courseId: string;
  groupTitle?: string;
  addedAt: string;
  lastAccessedAt: string;
  lastLessonId?: string;
  lastChapterId?: string | null;
}

export interface PersistedCourseStudyState {
  version: 1;
  tracked: TrackedCourseEntry[];
  /** Local YYYY-MM-DD -> study seconds */
  dailySeconds: Record<string, number>;
  /** courseId -> array of opened material IDs */
  openedMaterialsByCourse: Record<string, string[]>;
  /** trackerKey -> last studied lesson metadata */
  lastResumeByKey: Record<
    string,
    {
      lessonId: string;
      chapterId?: string | null;
      updatedAt: string;
    }
  >;
  bestStreakDays: number;
  migratedLegacy?: boolean;
}

export interface TrackedCourseChapterProgress {
  chapterId: string;
  title: string;
  completedLessons: number;
  totalLessons: number;
  progressPct: number;
  isCompleted: boolean;
  isCurrent: boolean;
  nextLessonId: string | null;
}

export interface TrackedCourseCardViewModel {
  key: string;
  courseId: string;
  groupTitle?: string;
  displayTitle: string;
  subtitle: string;
  completedLessons: number;
  totalLessons: number;
  completedChapters: number;
  totalChapters: number;
  progressPct: number;
  resumeLessonId: string | null;
  resumeLessonNumber: number;
  resumeLessonTitle: string;
  chapters: TrackedCourseChapterProgress[];
  lastAccessedAt: string;
}

export interface CourseStudyRadarAxis {
  key: string;
  label: string;
  sublabel: string;
  score: number; // 0..100
}

export interface CourseStudyHeatmapCell {
  dateKey: string; // YYYY-MM-DD
  dayOfWeekIdx: number; // 0 = Mon (T2) .. 6 = Sun (CN)
  seconds: number;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
  isFuture: boolean;
  isToday: boolean;
}

export interface CourseStudyHeatmapWeek {
  weekIndex: number;
  monthLabel?: string; // e.g. "Th8", "Th9"
  days: CourseStudyHeatmapCell[];
}

export interface CourseStudyWeeklyBar {
  weekKey: string;
  label: string;
  seconds: number;
  minutes: number;
  formattedDuration: string;
  isCurrentWeek: boolean;
}

export interface CourseStudyAnalyticsSnapshot {
  currentStreakDays: number;
  bestStreakDays: number;
  shieldCount: number;
  todaySeconds: number;
  thisWeekSeconds: number;
  totalSeconds: number;
  activeDays17Weeks: number;
  activeDays30: number;
  totalCompletedLessons: number;
  totalCompletedChapters: number;
  totalOpenedMaterials: number;
  trackedCards: TrackedCourseCardViewModel[];
  availablePickerOptions: Array<{
    key: string;
    courseId: string;
    groupTitle?: string;
    displayTitle: string;
    subtitle: string;
    lessonCount: number;
    chapterCount: number;
    isTracked: boolean;
  }>;
  radarAxes: CourseStudyRadarAxis[];
  heatmapWeeks: CourseStudyHeatmapWeek[];
  weeklyBars: CourseStudyWeeklyBar[];
}

function cleanUserKey(uid?: string | null): string {
  return String(uid || "guest").trim() || "guest";
}

function getStorageKey(uid?: string | null): string {
  return `${STORAGE_PREFIX}${cleanUserKey(uid)}`;
}

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function addDays(base: Date, deltaDays: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + deltaDays);
  return next;
}

/** Returns Monday (00:00 local) of the week containing `date` */
function getStartOfIsoWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
  const jsDay = d.getDay(); // 0 = Sun, 1 = Mon .. 6 = Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  d.setDate(d.getDate() + diffToMonday);
  return d;
}

export function formatStudyDurationVi(seconds: number, compact = false): string {
  const safeSec = Math.max(0, Math.round(Number(seconds) || 0));
  if (safeSec <= 0) return compact ? "0p" : "0 phút";
  const totalMinutes = Math.max(1, Math.round(safeSec / 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}g ${mins}p`;
  }
  return compact ? `${mins}p` : `${mins} phút`;
}

export function buildTrackerKey(courseId: string, groupTitle?: string | null): string {
  const cleanCourse = String(courseId || "").trim();
  const cleanGroup = String(groupTitle || "").trim();
  return cleanGroup ? `${cleanCourse}::${cleanGroup}` : cleanCourse;
}

export function parseTrackerKey(key: string): { courseId: string; groupTitle?: string } {
  const idx = key.indexOf("::");
  if (idx === -1) return { courseId: key.trim() };
  return {
    courseId: key.slice(0, idx).trim(),
    groupTitle: key.slice(idx + 2).trim() || undefined,
  };
}

function createEmptyState(): PersistedCourseStudyState {
  return {
    version: 1,
    tracked: [],
    dailySeconds: {},
    openedMaterialsByCourse: {},
    lastResumeByKey: {},
    bestStreakDays: 0,
    migratedLegacy: false,
  };
}

export function readCourseStudyState(uid?: string | null): PersistedCourseStudyState {
  if (typeof localStorage === "undefined") return createEmptyState();
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createEmptyState();
    return {
      version: 1,
      tracked: Array.isArray(parsed.tracked) ? parsed.tracked : [],
      dailySeconds:
        parsed.dailySeconds && typeof parsed.dailySeconds === "object" ? parsed.dailySeconds : {},
      openedMaterialsByCourse:
        parsed.openedMaterialsByCourse && typeof parsed.openedMaterialsByCourse === "object"
          ? parsed.openedMaterialsByCourse
          : {},
      lastResumeByKey:
        parsed.lastResumeByKey && typeof parsed.lastResumeByKey === "object"
          ? parsed.lastResumeByKey
          : {},
      bestStreakDays: Math.max(0, Math.floor(Number(parsed.bestStreakDays) || 0)),
      migratedLegacy: Boolean(parsed.migratedLegacy),
    };
  } catch {
    return createEmptyState();
  }
}

function writeCourseStudyState(uid: string | null | undefined, state: PersistedCourseStudyState): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(COURSE_ANALYTICS_UPDATED_EVENT));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function readWatchedLessonIdsForCourse(uid: string | null | undefined, courseId: string): string[] {
  if (typeof localStorage === "undefined" || !courseId) return [];
  try {
    const userScopedRaw = localStorage.getItem(
      `dktest_course_watched_${cleanUserKey(uid)}_${courseId}`
    );
    const sharedRaw = localStorage.getItem(`dktest_course_watched_${courseId}`);
    const a = userScopedRaw ? JSON.parse(userScopedRaw) : [];
    const b = sharedRaw ? JSON.parse(sharedRaw) : [];
    const merged = new Set<string>();
    if (Array.isArray(a)) a.forEach((id) => merged.add(String(id)));
    if (Array.isArray(b)) b.forEach((id) => merged.add(String(id)));
    return Array.from(merged);
  } catch {
    return [];
  }
}

export function readWatchSecondsMapForCourse(
  uid: string | null | undefined,
  courseId: string
): Record<string, number> {
  if (typeof localStorage === "undefined" || !courseId) return {};
  try {
    const userScopedRaw = localStorage.getItem(
      `dktest_course_watch_seconds_${cleanUserKey(uid)}_${courseId}`
    );
    const sharedRaw = localStorage.getItem(`dktest_course_watch_seconds_${courseId}`);
    const a = userScopedRaw ? JSON.parse(userScopedRaw) : {};
    const b = sharedRaw ? JSON.parse(sharedRaw) : {};
    const merged: Record<string, number> = {};
    if (b && typeof b === "object" && !Array.isArray(b)) {
      Object.entries(b).forEach(([k, v]) => {
        merged[k] = Math.max(0, Number(v) || 0);
      });
    }
    if (a && typeof a === "object" && !Array.isArray(a)) {
      Object.entries(a).forEach(([k, v]) => {
        merged[k] = Math.max(merged[k] || 0, Math.max(0, Number(v) || 0));
      });
    }
    return merged;
  } catch {
    return {};
  }
}

export function resolveCourseGroupForLesson(
  course: Course,
  lesson: Pick<CourseLessonOutlineItem, "chapterId"> | null | undefined
): { groupTitle?: string; hasMultipleGroups: boolean } {
  const chapters = course.chapters || [];
  const distinctGroups = Array.from(
    new Set(chapters.map((c) => (c.groupTitle || "").trim()).filter(Boolean))
  );
  const hasMultipleGroups = distinctGroups.length > 1;
  if (!hasMultipleGroups) {
    return { groupTitle: undefined, hasMultipleGroups: false };
  }
  const matchedChap = lesson?.chapterId
    ? chapters.find((c) => c.id === lesson.chapterId)
    : chapters[0];
  return {
    groupTitle: matchedChap?.groupTitle?.trim() || distinctGroups[0],
    hasMultipleGroups: true,
  };
}

/**
 * Backfills initial tracked courses & watch time once from pre-existing `dktest_course_watched_*`
 * and `dktest_course_watch_seconds_*` keys so returning students see their progress immediately.
 */
export function ensureLegacyCourseProgressMigrated(
  uid: string | null | undefined,
  courses: Course[],
  now: Date = new Date()
): PersistedCourseStudyState {
  const state = readCourseStudyState(uid);
  if (state.migratedLegacy || courses.length === 0) return state;

  let mutated = false;
  const todayKey = toLocalDateKey(now);
  const nowIso = now.toISOString();
  let legacyTotalSec = 0;

  for (const course of courses) {
    const watchedIds = readWatchedLessonIdsForCourse(uid, course.id);
    const secMap = readWatchSecondsMapForCourse(uid, course.id);
    const secSum = Object.values(secMap).reduce((s, v) => s + Math.max(0, Number(v) || 0), 0);
    if (watchedIds.length === 0 && secSum <= 0) continue;

    legacyTotalSec += secSum;
    const outline = [...(course.lessonOutline || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const lastTouchedLesson =
      outline.find((l) => secMap[l.id] > 0 && !watchedIds.includes(l.id)) ||
      outline.filter((l) => watchedIds.includes(l.id)).pop() ||
      outline[0];

    if (lastTouchedLesson) {
      const { groupTitle, hasMultipleGroups } = resolveCourseGroupForLesson(course, lastTouchedLesson);
      const key = buildTrackerKey(course.id, hasMultipleGroups ? groupTitle : undefined);
      if (!state.tracked.some((t) => t.key === key)) {
        state.tracked.push({
          key,
          courseId: course.id,
          ...(hasMultipleGroups && groupTitle ? { groupTitle } : {}),
          addedAt: nowIso,
          lastAccessedAt: nowIso,
          lastLessonId: lastTouchedLesson.id,
          lastChapterId: lastTouchedLesson.chapterId || null,
        });
        mutated = true;
      }
    }
  }

  if (legacyTotalSec > 0 && Object.keys(state.dailySeconds).length === 0) {
    state.dailySeconds[todayKey] = Math.round(legacyTotalSec);
    mutated = true;
  }

  state.migratedLegacy = true;
  if (mutated) {
    writeCourseStudyState(uid, state);
  } else if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(getStorageKey(uid), JSON.stringify(state));
    } catch {}
  }
  return state;
}

export function pinTrackedCourse(params: {
  uid?: string | null;
  courseId: string;
  groupTitle?: string;
  lessonId?: string;
  chapterId?: string | null;
  now?: Date;
}): void {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const key = buildTrackerKey(params.courseId, params.groupTitle);
  const state = readCourseStudyState(params.uid);

  const idx = state.tracked.findIndex((t) => t.key === key);
  if (idx >= 0) {
    state.tracked[idx] = {
      ...state.tracked[idx],
      lastAccessedAt: nowIso,
      ...(params.lessonId ? { lastLessonId: params.lessonId } : {}),
      ...(params.chapterId !== undefined ? { lastChapterId: params.chapterId } : {}),
    };
  } else {
    state.tracked.unshift({
      key,
      courseId: params.courseId,
      ...(params.groupTitle?.trim() ? { groupTitle: params.groupTitle.trim() } : {}),
      addedAt: nowIso,
      lastAccessedAt: nowIso,
      ...(params.lessonId ? { lastLessonId: params.lessonId } : {}),
      ...(params.chapterId !== undefined ? { lastChapterId: params.chapterId } : {}),
    });
  }

  if (params.lessonId) {
    state.lastResumeByKey[key] = {
      lessonId: params.lessonId,
      chapterId: params.chapterId ?? null,
      updatedAt: nowIso,
    };
  }

  writeCourseStudyState(params.uid, state);
}

export function unpinTrackedCourse(uid: string | null | undefined, key: string): void {
  const state = readCourseStudyState(uid);
  const nextTracked = state.tracked.filter((t) => t.key !== key);
  if (nextTracked.length === state.tracked.length) return;
  state.tracked = nextTracked;
  writeCourseStudyState(uid, state);
}

function computeCurrentAndBestStreak(
  dailySeconds: Record<string, number>,
  previousBest: number,
  now: Date
): { currentStreakDays: number; bestStreakDays: number } {
  const activeDates = Object.entries(dailySeconds)
    .filter(([, sec]) => (Number(sec) || 0) >= 15)
    .map(([k]) => k)
    .sort();

  if (activeDates.length === 0) {
    return { currentStreakDays: 0, bestStreakDays: previousBest };
  }

  const activeSet = new Set(activeDates);
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = toLocalDateKey(addDays(now, -1));

  let currentStreak = 0;
  if (activeSet.has(todayKey) || activeSet.has(yesterdayKey)) {
    let cursor = activeSet.has(todayKey) ? now : addDays(now, -1);
    while (activeSet.has(toLocalDateKey(cursor))) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  let bestRun = previousBest;
  let run = 0;
  let prevDate: Date | null = null;
  for (const key of activeDates) {
    const curDate = parseLocalDateKey(key);
    if (!prevDate) {
      run = 1;
    } else {
      const diffDays = Math.round((curDate.getTime() - prevDate.getTime()) / 86400000);
      run = diffDays === 1 ? run + 1 : 1;
    }
    if (run > bestRun) bestRun = run;
    prevDate = curDate;
  }

  if (currentStreak > bestRun) bestRun = currentStreak;
  return { currentStreakDays: currentStreak, bestStreakDays: bestRun };
}

/**
 * Records active video playback or lesson study activity:
 * - Auto-pins the course/sub-course into "Khoá học đang theo học"
 * - Updates the exact resume lesson & chapter
 * - Adds bounded elapsed study seconds (`0..45s` per tick) to today's study log
 */
export function recordCourseWatchActivity(params: {
  uid?: string | null;
  course: Course;
  lesson: Pick<CourseLessonOutlineItem, "id" | "chapterId">;
  deltaSeconds: number;
  now?: Date;
}): void {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const dateKey = toLocalDateKey(now);
  const clampedDelta = Math.max(0, Math.min(45, Math.round(Number(params.deltaSeconds) || 0)));

  const { groupTitle, hasMultipleGroups } = resolveCourseGroupForLesson(params.course, params.lesson);
  const key = buildTrackerKey(params.course.id, hasMultipleGroups ? groupTitle : undefined);

  const state = readCourseStudyState(params.uid);

  const existingIdx = state.tracked.findIndex((t) => t.key === key);
  if (existingIdx >= 0) {
    state.tracked[existingIdx] = {
      ...state.tracked[existingIdx],
      lastAccessedAt: nowIso,
      lastLessonId: params.lesson.id,
      lastChapterId: params.lesson.chapterId || null,
    };
  } else {
    state.tracked.unshift({
      key,
      courseId: params.course.id,
      ...(hasMultipleGroups && groupTitle ? { groupTitle } : {}),
      addedAt: nowIso,
      lastAccessedAt: nowIso,
      lastLessonId: params.lesson.id,
      lastChapterId: params.lesson.chapterId || null,
    });
  }

  state.lastResumeByKey[key] = {
    lessonId: params.lesson.id,
    chapterId: params.lesson.chapterId ?? null,
    updatedAt: nowIso,
  };

  if (clampedDelta > 0) {
    state.dailySeconds[dateKey] = (state.dailySeconds[dateKey] || 0) + clampedDelta;
    const { bestStreakDays } = computeCurrentAndBestStreak(
      state.dailySeconds,
      state.bestStreakDays,
      now
    );
    state.bestStreakDays = bestStreakDays;
  }

  writeCourseStudyState(params.uid, state);
}

export function recordCourseMaterialOpened(params: {
  uid?: string | null;
  course: Course;
  lesson?: Pick<CourseLessonOutlineItem, "id" | "chapterId"> | null;
  materialId: string;
  now?: Date;
}): void {
  const now = params.now || new Date();
  const dateKey = toLocalDateKey(now);
  const nowIso = now.toISOString();
  const state = readCourseStudyState(params.uid);

  const existingMats = state.openedMaterialsByCourse[params.course.id] || [];
  const isNewMat = params.materialId && !existingMats.includes(params.materialId);
  if (isNewMat) {
    state.openedMaterialsByCourse[params.course.id] = [...existingMats, params.materialId];
    // Credit 30s of reading engagement when opening a new PDF document
    state.dailySeconds[dateKey] = (state.dailySeconds[dateKey] || 0) + 30;
  }

  if (params.lesson) {
    const { groupTitle, hasMultipleGroups } = resolveCourseGroupForLesson(
      params.course,
      params.lesson
    );
    const key = buildTrackerKey(params.course.id, hasMultipleGroups ? groupTitle : undefined);
    state.lastResumeByKey[key] = {
      lessonId: params.lesson.id,
      chapterId: params.lesson.chapterId ?? null,
      updatedAt: nowIso,
    };
  }

  const { bestStreakDays } = computeCurrentAndBestStreak(
    state.dailySeconds,
    state.bestStreakDays,
    now
  );
  state.bestStreakDays = bestStreakDays;
  writeCourseStudyState(params.uid, state);
}

function getScopedChaptersAndLessons(
  course: Course,
  groupTitle?: string
): {
  chapters: CourseChapter[];
  lessons: CourseLessonOutlineItem[];
} {
  const sortedChapters = [...(course.chapters || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const sortedLessons = [...(course.lessonOutline || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  if (!groupTitle) {
    return { chapters: sortedChapters, lessons: sortedLessons };
  }

  const scopedChapters = sortedChapters.filter(
    (c) => (c.groupTitle || "").trim().toLowerCase() === groupTitle.trim().toLowerCase()
  );
  if (scopedChapters.length === 0) {
    return { chapters: sortedChapters, lessons: sortedLessons };
  }
  const chapIdSet = new Set(scopedChapters.map((c) => c.id));
  const scopedLessons = sortedLessons.filter((l) => l.chapterId && chapIdSet.has(l.chapterId));
  return { chapters: scopedChapters, lessons: scopedLessons };
}

function intensityLevelForSeconds(seconds: number): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0) return 0;
  const mins = seconds / 60;
  if (mins < 15) return 1;
  if (mins < 45) return 2;
  if (mins < 90) return 3;
  return 4;
}

export function computeCourseStudyAnalytics(
  uid: string | null | undefined,
  courses: Course[],
  now: Date = new Date()
): CourseStudyAnalyticsSnapshot {
  const state = ensureLegacyCourseProgressMigrated(uid, courses, now);
  const courseById = new Map(courses.map((c) => [c.id, c]));

  // Cache watchedIds per course
  const watchedByCourse = new Map<string, Set<string>>();
  const getWatchedSet = (courseId: string): Set<string> => {
    let hit = watchedByCourse.get(courseId);
    if (!hit) {
      hit = new Set(readWatchedLessonIdsForCourse(uid, courseId));
      watchedByCourse.set(courseId, hit);
    }
    return hit;
  };

  // Build available picker options (whole single-group courses + sub-courses for multi-group courses)
  const trackedKeySet = new Set(state.tracked.map((t) => t.key));
  const availablePickerOptions: CourseStudyAnalyticsSnapshot["availablePickerOptions"] = [];

  for (const course of courses) {
    const distinctGroups = Array.from(
      new Set((course.chapters || []).map((c) => (c.groupTitle || "").trim()).filter(Boolean))
    );
    const subtitle = [course.subject, course.instructorName].filter(Boolean).join(" · ");

    if (distinctGroups.length > 1) {
      for (const grp of distinctGroups) {
        const key = buildTrackerKey(course.id, grp);
        const scoped = getScopedChaptersAndLessons(course, grp);
        availablePickerOptions.push({
          key,
          courseId: course.id,
          groupTitle: grp,
          displayTitle: grp,
          subtitle: subtitle || course.title,
          lessonCount: scoped.lessons.length,
          chapterCount: scoped.chapters.length,
          isTracked: trackedKeySet.has(key),
        });
      }
    } else {
      const key = buildTrackerKey(course.id);
      const scoped = getScopedChaptersAndLessons(course);
      availablePickerOptions.push({
        key,
        courseId: course.id,
        displayTitle: course.title,
        subtitle: subtitle || "DkTEST Studio",
        lessonCount: scoped.lessons.length,
        chapterCount: scoped.chapters.length,
        isTracked: trackedKeySet.has(key),
      });
    }
  }

  // Build Tracked Course ViewModels (Screenshot 1)
  const trackedCards: TrackedCourseCardViewModel[] = [];
  const sortedTracked = [...state.tracked].sort(
    (a, b) => new Date(b.lastAccessedAt || 0).getTime() - new Date(a.lastAccessedAt || 0).getTime()
  );

  for (const entry of sortedTracked) {
    const course = courseById.get(entry.courseId);
    if (!course) continue;

    const watchedSet = getWatchedSet(course.id);
    const { chapters, lessons } = getScopedChaptersAndLessons(course, entry.groupTitle);
    if (lessons.length === 0 && chapters.length === 0) continue;

    const completedLessons = lessons.filter((l) => watchedSet.has(l.id)).length;
    const totalLessons = lessons.length;
    const progressPct =
      totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0;

    // Resolve resume lesson ("Học tiếp Bài N")
    const resumeHintId = state.lastResumeByKey[entry.key]?.lessonId || entry.lastLessonId;
    let resumeIdx = -1;
    if (resumeHintId) {
      const lastIdx = lessons.findIndex((l) => l.id === resumeHintId);
      if (lastIdx >= 0) {
        if (!watchedSet.has(lessons[lastIdx].id)) {
          resumeIdx = lastIdx;
        } else {
          // Advance to next unfinished lesson after last watched
          const nextUnfinishedAfter = lessons.findIndex(
            (l, idx) => idx > lastIdx && !watchedSet.has(l.id)
          );
          resumeIdx = nextUnfinishedAfter >= 0 ? nextUnfinishedAfter : lastIdx;
        }
      }
    }
    if (resumeIdx < 0) {
      const firstUnfinished = lessons.findIndex((l) => !watchedSet.has(l.id));
      resumeIdx = firstUnfinished >= 0 ? firstUnfinished : 0;
    }

    const resumeLesson = lessons[resumeIdx] || null;
    const activeChapId =
      resumeLesson?.chapterId ||
      state.lastResumeByKey[entry.key]?.chapterId ||
      chapters[0]?.id ||
      "";

    const chapterRows: TrackedCourseChapterProgress[] =
      chapters.length > 0
        ? chapters.map((ch) => {
            const chLessons = lessons.filter((l) => l.chapterId === ch.id);
            const chDone = chLessons.filter((l) => watchedSet.has(l.id)).length;
            const chTotal = chLessons.length;
            const chPct = chTotal > 0 ? Math.min(100, Math.round((chDone / chTotal) * 100)) : 0;
            const nextInChap = chLessons.find((l) => !watchedSet.has(l.id)) || chLessons[0] || null;
            return {
              chapterId: ch.id,
              title: ch.title,
              completedLessons: chDone,
              totalLessons: chTotal,
              progressPct: chPct,
              isCompleted: chTotal > 0 && chDone >= chTotal,
              isCurrent: ch.id === activeChapId,
              nextLessonId: nextInChap?.id || null,
            };
          })
        : [
            {
              chapterId: "__all__",
              title: "Nội dung bài giảng",
              completedLessons,
              totalLessons,
              progressPct,
              isCompleted: totalLessons > 0 && completedLessons >= totalLessons,
              isCurrent: true,
              nextLessonId: resumeLesson?.id || null,
            },
          ];

    const completedChapters = chapterRows.filter((c) => c.isCompleted).length;
    const subtitle = [course.subject, course.instructorName].filter(Boolean).join(" · ");

    trackedCards.push({
      key: entry.key,
      courseId: course.id,
      groupTitle: entry.groupTitle,
      displayTitle: entry.groupTitle || course.title,
      subtitle: subtitle || course.title,
      completedLessons,
      totalLessons,
      completedChapters,
      totalChapters: chapterRows.length,
      progressPct,
      resumeLessonId: resumeLesson?.id || null,
      resumeLessonNumber: resumeIdx >= 0 ? resumeIdx + 1 : 1,
      resumeLessonTitle: resumeLesson?.title || "Bài 1",
      chapters: chapterRows,
      lastAccessedAt: entry.lastAccessedAt,
    });
  }

  // Compute global KPI totals across all courses
  let totalCompletedLessons = 0;
  let totalCompletedChapters = 0;
  let totalOpenedMaterials = 0;
  for (const course of courses) {
    const wSet = getWatchedSet(course.id);
    const outline = course.lessonOutline || [];
    totalCompletedLessons += outline.filter((l) => wSet.has(l.id)).length;
    for (const ch of course.chapters || []) {
      const chLes = outline.filter((l) => l.chapterId === ch.id);
      if (chLes.length > 0 && chLes.every((l) => wSet.has(l.id))) {
        totalCompletedChapters += 1;
      }
    }
    totalOpenedMaterials += (state.openedMaterialsByCourse[course.id] || []).length;
  }

  // Time KPIs
  const todayKey = toLocalDateKey(now);
  const todaySeconds = Math.max(0, state.dailySeconds[todayKey] || 0);
  const totalSeconds = Object.values(state.dailySeconds).reduce(
    (sum, s) => sum + Math.max(0, Number(s) || 0),
    0
  );

  const currentWeekMonday = getStartOfIsoWeek(now);
  let thisWeekSeconds = 0;
  for (let d = 0; d < 7; d++) {
    const dk = toLocalDateKey(addDays(currentWeekMonday, d));
    thisWeekSeconds += Math.max(0, state.dailySeconds[dk] || 0);
  }

  const { currentStreakDays, bestStreakDays } = computeCurrentAndBestStreak(
    state.dailySeconds,
    state.bestStreakDays,
    now
  );

  // Active days in last 30 days
  let activeDays30 = 0;
  for (let i = 0; i < 30; i++) {
    const dk = toLocalDateKey(addDays(now, -i));
    if ((state.dailySeconds[dk] || 0) >= 15) activeDays30 += 1;
  }

  // 17-Week Heatmap (Screenshot 2: T2..CN x 17 columns)
  const heatmapWeeks: CourseStudyHeatmapWeek[] = [];
  const firstWeekMonday = addDays(currentWeekMonday, -16 * 7);
  let prevLabeledMonth = -1;
  let activeDays17Weeks = 0;

  for (let w = 0; w < 17; w++) {
    const weekStart = addDays(firstWeekMonday, w * 7);
    const days: CourseStudyHeatmapCell[] = [];
    let monthLabel: string | undefined;

    for (let d = 0; d < 7; d++) {
      const cellDate = addDays(weekStart, d);
      const dk = toLocalDateKey(cellDate);
      const isFuture = dk > todayKey;
      const sec = isFuture ? 0 : Math.max(0, state.dailySeconds[dk] || 0);
      if (!isFuture && sec >= 15) activeDays17Weeks += 1;

      if (d === 0 || cellDate.getDate() === 1) {
        const m = cellDate.getMonth() + 1;
        if (m !== prevLabeledMonth && (w === 0 || cellDate.getDate() <= 7)) {
          monthLabel = `Th${m}`;
          prevLabeledMonth = m;
        }
      }

      days.push({
        dateKey: dk,
        dayOfWeekIdx: d,
        seconds: sec,
        minutes: Math.round(sec / 60),
        level: isFuture ? 0 : intensityLevelForSeconds(sec),
        isFuture,
        isToday: dk === todayKey,
      });
    }

    heatmapWeeks.push({
      weekIndex: w,
      monthLabel,
      days,
    });
  }

  // 8-Week Study Time Bar Chart (Screenshot 2 bottom-left)
  const weeklyBars: CourseStudyWeeklyBar[] = [];
  let activeWeeksIn8 = 0;
  for (let w = 7; w >= 0; w--) {
    const wkStart = addDays(currentWeekMonday, -w * 7);
    let wkSec = 0;
    for (let d = 0; d < 7; d++) {
      wkSec += Math.max(0, state.dailySeconds[toLocalDateKey(addDays(wkStart, d))] || 0);
    }
    if (wkSec >= 60) activeWeeksIn8 += 1;
    const dd = String(wkStart.getDate()).padStart(2, "0");
    const mm = String(wkStart.getMonth() + 1).padStart(2, "0");
    weeklyBars.push({
      weekKey: toLocalDateKey(wkStart),
      label: w === 0 ? "Tuần này" : `${dd}/${mm}`,
      seconds: wkSec,
      minutes: Math.round(wkSec / 60),
      formattedDuration: wkSec > 0 ? formatStudyDurationVi(wkSec, true) : "",
      isCurrentWeek: w === 0,
    });
  }

  // 6-Axis Learning Radar ("Hồ sơ học tập")
  const trackedDenominatorLessons =
    trackedCards.reduce((s, c) => s + c.totalLessons, 0) ||
    courses.reduce((s, c) => s + (c.lessonCount || c.lessonOutline?.length || 0), 0);
  const trackedCompletedLessons =
    trackedCards.length > 0
      ? trackedCards.reduce((s, c) => s + c.completedLessons, 0)
      : totalCompletedLessons;

  const trackedDenominatorChapters =
    trackedCards.reduce((s, c) => s + c.totalChapters, 0) ||
    courses.reduce((s, c) => s + (c.chapters?.length || 0), 0);
  const trackedCompletedChapters =
    trackedCards.length > 0
      ? trackedCards.reduce((s, c) => s + c.completedChapters, 0)
      : totalCompletedChapters;

  const trackedCoursesSet =
    trackedCards.length > 0 ? new Set(trackedCards.map((c) => c.courseId)) : null;
  const totalScopeMaterials = courses
    .filter((c) => !trackedCoursesSet || trackedCoursesSet.has(c.id))
    .reduce(
      (sum, c) =>
        sum +
        (c.lessonOutline || []).reduce((ls, l) => ls + Math.max(0, l.materialsCount || 0), 0),
      0
    );

  const thisWeekMinutes = Math.round(thisWeekSeconds / 60);
  const diligenceScore = Math.min(100, Math.round((activeDays30 / 30) * 100));
  const timeScore = Math.min(100, Math.round((thisWeekMinutes / 300) * 100));
  const courseProgressScore =
    trackedDenominatorLessons > 0
      ? Math.min(100, Math.round((trackedCompletedLessons / trackedDenominatorLessons) * 100))
      : 0;
  const chapterCompletionScore =
    trackedDenominatorChapters > 0
      ? Math.min(100, Math.round((trackedCompletedChapters / trackedDenominatorChapters) * 100))
      : 0;
  const materialCoverageScore =
    totalScopeMaterials > 0
      ? Math.min(100, Math.round((totalOpenedMaterials / Math.min(totalScopeMaterials, 60)) * 100))
      : totalOpenedMaterials > 0
      ? 100
      : 0;
  const consistencyScore = Math.min(
    100,
    Math.round((activeWeeksIn8 / 8) * 70 + Math.min(currentStreakDays, 7) * (30 / 7))
  );

  const radarAxes: CourseStudyRadarAxis[] = [
    {
      key: "diligence",
      label: "Chuyên cần",
      sublabel: `${activeDays30}/30 ngày có học`,
      score: diligenceScore,
    },
    {
      key: "time",
      label: "Thời gian",
      sublabel: `${thisWeekMinutes}/300 phút tuần này`,
      score: timeScore,
    },
    {
      key: "progress",
      label: "Tiến độ khoá",
      sublabel: `${trackedCompletedLessons}/${trackedDenominatorLessons || 0} bài`,
      score: courseProgressScore,
    },
    {
      key: "chapters",
      label: "Hoàn thành chương",
      sublabel:
        trackedDenominatorChapters > 0
          ? `${trackedCompletedChapters}/${trackedDenominatorChapters} chương`
          : "Chưa mở chương",
      score: chapterCompletionScore,
    },
    {
      key: "materials",
      label: "Độ phủ tài liệu",
      sublabel:
        totalScopeMaterials > 0
          ? `${totalOpenedMaterials}/${totalScopeMaterials} tài liệu`
          : `${totalOpenedMaterials} tài liệu đã mở`,
      score: materialCoverageScore,
    },
    {
      key: "consistency",
      label: "Độ đều đặn",
      sublabel: `${activeWeeksIn8}/8 tuần duy trì`,
      score: consistencyScore,
    },
  ];

  return {
    currentStreakDays,
    bestStreakDays,
    shieldCount: 1,
    todaySeconds,
    thisWeekSeconds,
    totalSeconds,
    activeDays17Weeks,
    activeDays30,
    totalCompletedLessons,
    totalCompletedChapters,
    totalOpenedMaterials,
    trackedCards,
    availablePickerOptions,
    radarAxes,
    heatmapWeeks,
    weeklyBars,
  };
}
