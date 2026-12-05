import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  ClipboardCheck,
  Clock,
  Coins,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Layers,
  ListVideo,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Square,
  Tag,
  Unlock,
  Video,
  Wallet,
  X,
} from "lucide-react";
import {
  buildCourseHierarchy,
  buildCourseShareUrl,
  computeCourseResourceAccess,
  computeLessonAccessState,
  ensureBuiltinCoursesSyncedAsAdmin,
  formatDurationClock,
  getAuthorizedCourseLesson,
  getCourse,
  getCourseGuideStorageKey,
  isBuiltinCourseId,
  isCoursePlayerTheaterUrl,
  resolveCourseAccessMode,
  type CourseHierarchyTopic,
} from "../../services/courseService";
import {
  computeCourseStudyAnalytics,
  COURSE_ANALYTICS_UPDATED_EVENT,
  readWatchedLessonIdsForCourse,
  readWatchSecondsMapForCourse,
  recordCourseMaterialOpened,
  recordCourseWatchActivity,
} from "../../services/courseAnalyticsService";
import {
  formatPreviewCountdown,
  formatPreviewDurationLabelVi,
  readLocalPreviewMapForCourse,
  recordLocalPreviewConsumedSeconds,
  syncLessonPreviewProgressApi,
} from "../../services/coursePreviewService";
import { CourseStudyTrackerAndStats } from "../../components/course/CourseStudyAnalyticsPanel";
import { isPdfDocumentUrl, openDkPdfViewer } from "../../services/pdfService";
import { safeCopyText, safeShare } from "../../utils/mobileCompat";
import DkCourseVideoPlayer from "../../components/course/DkCourseVideoPlayer";
import CourseOnboardingGuideModal from "../../components/course/CourseOnboardingGuideModal";
import { SavedVoucherPicker } from "../../components/wallet/SavedVoucherPicker";
import { markSavedVoucherConsumed } from "../../services/savedVoucherService";
import {
  checkCourseAccessApi,
  getMyWallet,
  getResolvedStudentUid,
  unlockCourseApi,
  unlockCourseBundleApi,
  unlockCourseLessonApi,
  validateVoucherApi,
} from "../../services/walletClientService";
import { auth } from "../../services/firebase/config";
import { useAuth } from "../../context/AuthContext";
import type {
  Course,
  CourseAccessInfo,
  CourseBundleType,
  CourseLesson,
  CourseLessonOutlineItem,
} from "../../types";
import { useToast } from "../../components/ui/ToastNotification";

type UnlockTarget =
  | { kind: "course"; priceVnd: number; title: string }
  | { kind: "lesson"; lesson: CourseLessonOutlineItem; priceVnd: number; title: string }
  | {
      kind: "bundle";
      bundleType: CourseBundleType;
      chapterId?: string | null;
      topicTitle?: string;
      lessons: CourseLessonOutlineItem[];
      priceVnd: number;
      title: string;
      subtitle?: string;
    };

type ContentTabKey = "videos" | "materials" | "exams";

export default function CourseDetail() {
  const { courseId = "" } = useParams<{ courseId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isTheaterMode = isCoursePlayerTheaterUrl(location.pathname, location.search);
  const { success: showSuccessToast, error: showErrorToast } = useToast();
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const playerStageRef = useRef<HTMLDivElement | null>(null);
  const lastSavedSecondsRef = useRef<Record<string, number>>({});
  const lastWatchTickRef = useRef<{ lessonId: string; ts: number }>({ lessonId: "", ts: 0 });
  const deepLinkAppliedRef = useRef(false);
  const authorizedLessonsCacheRef = useRef<Record<string, CourseLesson>>({});

  const [course, setCourse] = useState<Course | null>(null);
  const [access, setAccess] = useState<CourseAccessInfo | null>(null);
  const [liveBalanceVnd, setLiveBalanceVnd] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [selectedOutlineItem, setSelectedOutlineItem] = useState<CourseLessonOutlineItem | null>(null);
  const [activeLesson, setActiveLesson] = useState<CourseLesson | null>(null);
  const [authorizedLessonsCache, setAuthorizedLessonsCache] = useState<Record<string, CourseLesson>>({});
  authorizedLessonsCacheRef.current = authorizedLessonsCache;
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [openingMaterialId, setOpeningMaterialId] = useState<string | null>(null);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [autoPlayLessonId, setAutoPlayLessonId] = useState<string | null>(null);
  const [liveActiveWatchTimer, setLiveActiveWatchTimer] = useState<{
    lessonId: string;
    seconds: number;
  } | null>(null);
  const [previewConsumedMap, setPreviewConsumedMap] = useState<Record<string, number>>({});
  const [previewExpiredIds, setPreviewExpiredIds] = useState<Record<string, boolean>>({});
  const lastPreviewSyncAtRef = useRef<Record<string, number>>({});

  // Theater layout & overview accordion states
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [activeContentTab, setActiveContentTab] = useState<ContentTabKey>("videos");
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Watched progress & exact seconds in localStorage
  const [watchedIds, setWatchedIds] = useState<string[]>([]);
  const [watchedSecondsMap, setWatchedSecondsMap] = useState<Record<string, number>>({});
  const [detectedDurationMap, setDetectedDurationMap] = useState<Record<string, number>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Hierarchical accordion expanded states (ALL COLLAPSED by default for fast mobile & desktop scanning)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [topicTabs, setTopicTabs] = useState<Record<string, ContentTabKey>>({});
  const [syllabusViewMode, setSyllabusViewMode] = useState<"lessons" | "documents_only">("lessons");
  const [syllabusSearch, setSyllabusSearch] = useState("");
  const [showAllChapterBundles, setShowAllChapterBundles] = useState(false);
  const [analyticsTick, setAnalyticsTick] = useState(0);

  // Unlock modal state
  const [unlockTarget, setUnlockTarget] = useState<UnlockTarget | null>(null);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherResult, setVoucherResult] = useState<{
    valid: boolean;
    code?: string;
    discountVnd?: number;
    finalPriceVnd?: number;
    message?: string;
  } | null>(null);
  const [checkingVoucher, setCheckingVoucher] = useState(false);
  const [unlockBusy, setUnlockBusy] = useState(false);

  // Multi-select purchase mode for picking custom combination of locked videos
  const [isSelectPurchaseMode, setIsSelectPurchaseMode] = useState(false);
  const [selectedBundleLessonIds, setSelectedBundleLessonIds] = useState<string[]>([]);

  const { user: authUser, userProfile } = useAuth();
  const isAdminUser = userProfile?.role === "admin" || userProfile?.role === "super_admin";
  const autoBuiltinSyncRef = useRef(false);
  const uid = authUser?.uid || auth.currentUser?.uid || getResolvedStudentUid();
  const playerGuideKey = useMemo(() => getCourseGuideStorageKey(uid, "course_player"), [uid]);
  const tabGuideKey = useMemo(() => getCourseGuideStorageKey(uid, "courses_tab"), [uid]);

  useEffect(() => {
    if (!isTheaterMode) return;
    try {
      if (!localStorage.getItem(playerGuideKey) && !localStorage.getItem(tabGuideKey)) {
        setShowGuideModal(true);
      }
    } catch {}
  }, [isTheaterMode, playerGuideKey, tabGuideKey]);

  const handleCloseGuide = () => {
    setShowGuideModal(false);
    try {
      localStorage.setItem(isTheaterMode ? playerGuideKey : tabGuideKey, "seen");
    } catch {}
  };

  useEffect(() => {
    const onAnalyticsChanged = () => setAnalyticsTick((t) => t + 1);
    window.addEventListener(COURSE_ANALYTICS_UPDATED_EVENT, onAnalyticsChanged);
    return () => window.removeEventListener(COURSE_ANALYTICS_UPDATED_EVENT, onAnalyticsChanged);
  }, []);

  useEffect(() => {
    deepLinkAppliedRef.current = false;
    lastWatchTickRef.current = { lessonId: "", ts: 0 };
    setLiveActiveWatchTimer(null);
    setSelectedTopicId(null);
    setSelectedOutlineItem(null);
    setActiveLesson(null);
    setAuthorizedLessonsCache({});
    setExpandedGroups({});
    setExpandedChapters({});
    setExpandedTopics({});
    setTopicTabs({});
    setSyllabusSearch("");
    setShowAllChapterBundles(false);
    setActiveContentTab("videos");
    setIsSelectPurchaseMode(false);
    setSelectedBundleLessonIds([]);
    if (!courseId) return;
    setWatchedIds(readWatchedLessonIdsForCourse(uid, courseId));
    setWatchedSecondsMap(readWatchSecondsMapForCourse(uid, courseId));
    setPreviewConsumedMap(readLocalPreviewMapForCourse(uid, courseId));
    setPreviewExpiredIds({});
    lastPreviewSyncAtRef.current = {};
    try {
      const rawDet = localStorage.getItem(`dktest_course_detected_dur_v1_${courseId}`);
      const parsedDet = rawDet ? JSON.parse(rawDet) : {};
      setDetectedDurationMap(parsedDet && typeof parsedDet === "object" ? parsedDet : {});
    } catch {
      setDetectedDurationMap({});
    }
  }, [courseId, uid]);

  const persistWatchedIds = useCallback(
    (nextIds: string[]) => {
      if (!courseId) return;
      try {
        const serialized = JSON.stringify(nextIds);
        localStorage.setItem(`dktest_course_watched_${courseId}`, serialized);
        const cleanUid = String(uid || "guest").trim() || "guest";
        localStorage.setItem(`dktest_course_watched_${cleanUid}_${courseId}`, serialized);
        window.dispatchEvent(new CustomEvent(COURSE_ANALYTICS_UPDATED_EVENT));
      } catch {}
    },
    [courseId, uid]
  );

  const toggleWatched = (lessonId: string) => {
    const lessonObj = (course?.lessonOutline || []).find((l) => l.id === lessonId);
    setWatchedIds((prev) => {
      const wasDone = prev.includes(lessonId);
      const next = wasDone ? prev.filter((id) => id !== lessonId) : [...prev, lessonId];
      persistWatchedIds(next);
      if (!wasDone && course && lessonObj) {
        recordCourseWatchActivity({
          uid,
          course,
          lesson: lessonObj,
          deltaSeconds: 30,
        });
      }
      return next;
    });
  };

  const handleDetectedDuration = useCallback(
    (durationSeconds: number) => {
      const targetId = activeLesson?.id || selectedOutlineItem?.id;
      if (!targetId || durationSeconds <= 0) return;
      setDetectedDurationMap((prev) => {
        if (prev[targetId] === durationSeconds) return prev;
        const next = { ...prev, [targetId]: durationSeconds };
        if (courseId) {
          try {
            localStorage.setItem(`dktest_course_detected_dur_v1_${courseId}`, JSON.stringify(next));
          } catch {}
        }
        return next;
      });
    },
    [activeLesson?.id, selectedOutlineItem?.id, courseId]
  );

  const handleWatchProgress = useCallback(
    (currentSeconds: number, _totalSeconds: number, completed: boolean) => {
      const targetId = activeLesson?.id || selectedOutlineItem?.id;
      if (!targetId || !courseId) return;
      const floored = Math.max(0, Math.floor(currentSeconds));
      setLiveActiveWatchTimer((prev) => {
        if (prev && prev.lessonId === targetId && prev.seconds >= floored) return prev;
        return { lessonId: targetId, seconds: floored };
      });
      const prevSaved = lastSavedSecondsRef.current[targetId] ?? -99;

      if (Math.abs(floored - prevSaved) >= 3 || completed) {
        lastSavedSecondsRef.current[targetId] = floored;
        setWatchedSecondsMap((prev) => {
          const updated = { ...prev, [targetId]: Math.max(prev[targetId] || 0, floored) };
          try {
            const serialized = JSON.stringify(updated);
            localStorage.setItem(`dktest_course_watch_seconds_${courseId}`, serialized);
            const cleanUid = String(uid || "guest").trim() || "guest";
            localStorage.setItem(`dktest_course_watch_seconds_${cleanUid}_${courseId}`, serialized);
          } catch {}
          return updated;
        });

        // Credit bounded real elapsed wall-clock study time into course analytics & auto-pin tracker
        if (course) {
          const nowMs = Date.now();
          const prevTick = lastWatchTickRef.current;
          let wallDeltaSec = 3;
          if (prevTick.lessonId === targetId && prevTick.ts > 0) {
            const elapsedSec = Math.round((nowMs - prevTick.ts) / 1000);
            wallDeltaSec = elapsedSec > 45 ? 3 : Math.max(1, Math.min(30, elapsedSec));
          }
          lastWatchTickRef.current = { lessonId: targetId, ts: nowMs };
          const targetOutline =
            selectedOutlineItem?.id === targetId
              ? selectedOutlineItem
              : (course.lessonOutline || []).find((l) => l.id === targetId);
          if (targetOutline) {
            recordCourseWatchActivity({
              uid,
              course,
              lesson: targetOutline,
              deltaSeconds: wallDeltaSec > 0 ? wallDeltaSec : completed ? 15 : 0,
            });
          }
        }
      }

      if (completed) {
        setWatchedIds((prev) => {
          if (prev.includes(targetId)) return prev;
          const next = [...prev, targetId];
          persistWatchedIds(next);
          return next;
        });
      }
    },
    [activeLesson?.id, selectedOutlineItem, course, courseId, uid, persistWatchedIds]
  );

  const handleShareLink = useCallback(
    async (lesson?: CourseLessonOutlineItem | null) => {
      if (!course) return;
      const shareUrl = buildCourseShareUrl(course.id, lesson?.id);
      const shareTitle = lesson ? `${lesson.title} — ${course.title}` : course.title;
      const shareText = lesson
        ? `Học ngay video "${lesson.title}" trong khóa "${course.title}" trên DkTEST`
        : `Tham gia khóa học "${course.title}" trên DkTEST`;

      const shared = await safeShare({ title: shareTitle, text: shareText, url: shareUrl });
      const key = lesson ? `lesson_${lesson.id}` : "course";
      if (shared) {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2200);
        return;
      }
      const copied = await safeCopyText(shareUrl);
      if (copied) {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 2200);
        showSuccessToast(
          lesson
            ? "Đã sao chép link chia sẻ video bài giảng (kèm ảnh preview)!"
            : "Đã sao chép link chia sẻ khóa học (kèm ảnh preview)!"
        );
      } else {
        showErrorToast("Không thể sao chép tự động. Vui lòng copy URL trên thanh địa chỉ.");
      }
    },
    [course, showErrorToast, showSuccessToast]
  );

  const refreshCourseAndAccess = useCallback(
    async (forceCourse = false, silent = false) => {
      if (!courseId) return;
      try {
        if (!silent) setLoading(true);
        setError(null);
        const c = await getCourse(courseId, forceCourse);
        if (!c) {
          setError("Không tìm thấy khóa học hoặc khóa học đã bị xóa.");
          setCourse(null);
          return;
        }
        setCourse(c);

        const mode = resolveCourseAccessMode(c);
        // Zero backend reads for free courses!
        if (mode === "free") {
          setAccess({
            hasCourseAccess: true,
            isFreeCourse: true,
            unlockedCourse: false,
            unlockedLessonIds: [],
            priceVnd: 0,
            accessMode: "free",
            salesEnabled: true,
            unlockFullPolicy: "unlock_all_videos",
            freePreviewCount: 0,
            allowSingleLessonPurchase: false,
            userBalance: 0,
            missingVnd: 0,
            canUnlockCourse: false,
            courseTitle: c.title,
          });
          return;
        }

        if (uid) {
          try {
            const acc = await checkCourseAccessApi(courseId);
            setAccess(acc);
            setLiveBalanceVnd(acc.userBalance ?? 0);
          } catch (accErr) {
            console.warn("[CourseDetail] Failed loading course access:", accErr);
          }
        }
      } catch (err: any) {
        if (!silent) setError(err?.message || "Không thể tải chi tiết khóa học.");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [courseId, uid]
  );

  useEffect(() => {
    void refreshCourseAndAccess(false);
  }, [refreshCourseAndAccess]);

  // Auto-push any built-in course (Sử Cô Hương Sen / Toán Thầy Đức) to Firebase when an Admin opens it directly
  useEffect(() => {
    if (
      !course ||
      !isAdminUser ||
      autoBuiltinSyncRef.current ||
      !isBuiltinCourseId(course.id) ||
      course.createdBy !== "builtin_seed"
    ) {
      return;
    }
    autoBuiltinSyncRef.current = true;
    void ensureBuiltinCoursesSyncedAsAdmin({
      courseId: course.id,
      force: false,
    })
      .then((res) => {
        if (res.synced) {
          showSuccessToast(
            `Đã tự động đẩy khóa "${course.title}" (${res.lessonCount || course.lessonCount || 0} bài) lên Firebase!`
          );
          void refreshCourseAndAccess(true, true);
        }
      })
      .catch(() => {});
  }, [course, isAdminUser, refreshCourseAndAccess, showSuccessToast]);

  // Build 3-level hierarchy with exact watched-seconds calculation
  const effectiveCourseForHierarchy = useMemo(() => {
    if (!course) return null;
    if (Object.keys(detectedDurationMap).length === 0) return course;
    return {
      ...course,
      lessonOutline: (course.lessonOutline || []).map((item) =>
        detectedDurationMap[item.id]
          ? {
              ...item,
              durationSeconds: detectedDurationMap[item.id],
              durationMinutes: Math.max(1, Math.round(detectedDurationMap[item.id] / 60)),
            }
          : item
      ),
    };
  }, [course, detectedDurationMap]);

  const hierarchyGroups = useMemo(() => {
    if (!effectiveCourseForHierarchy) return [];
    return buildCourseHierarchy(effectiveCourseForHierarchy, access, watchedIds, watchedSecondsMap);
  }, [effectiveCourseForHierarchy, access, watchedIds, watchedSecondsMap]);

  const allTopics = useMemo(() => {
    const list: CourseHierarchyTopic[] = [];
    hierarchyGroups.forEach((g) => g.chapters.forEach((ch) => list.push(...ch.topics)));
    return list;
  }, [hierarchyGroups]);

  // Auto-select deep-linked lesson or first accessible lesson once course & access are loaded
  useEffect(() => {
    if (!course) return;
    const outline = course.lessonOutline || [];
    if (outline.length === 0) return;

    const requestedLessonId = searchParams.get("lesson") || searchParams.get("video");
    if (requestedLessonId) {
      const requested = outline.find((item) => item.id === requestedLessonId);
      if (requested && selectedOutlineItem?.id !== requested.id) {
        setSelectedOutlineItem(requested);
        return;
      }
    }

    if (selectedOutlineItem) return;
    const firstPlayable =
      outline.find((item) => computeLessonAccessState(course, item, access).canWatch) || outline[0];
    setSelectedOutlineItem(firstPlayable);
  }, [course, access, selectedOutlineItem, searchParams]);

  // Sync selected topic; keep ALL overview groups/chapters/topics COLLAPSED by default,
  // and ONLY expand the active branch when deep-linked into Theater mode (?lesson=...&watch=1).
  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (requestedTab === "materials" || requestedTab === "exams" || requestedTab === "videos") {
      setActiveContentTab(requestedTab);
    }

    if (hierarchyGroups.length === 0) return;
    const requestedLessonId = searchParams.get("lesson") || searchParams.get("video");
    const targetLessonId = requestedLessonId || selectedOutlineItem?.id;

    if (targetLessonId && !deepLinkAppliedRef.current) {
      for (const g of hierarchyGroups) {
        for (const ch of g.chapters) {
          for (const tp of ch.topics) {
            if (tp.lessons.some((l) => l.id === targetLessonId)) {
              setSelectedTopicId(tp.id);
              if (isTheaterMode || Boolean(requestedLessonId)) {
                setExpandedGroups((prev) => ({ ...prev, [g.id]: true }));
                setExpandedChapters((prev) => ({ ...prev, [ch.id]: true }));
                setExpandedTopics((prev) => ({ ...prev, [tp.id]: true }));
              }
              deepLinkAppliedRef.current = true;
              return;
            }
          }
        }
      }
    }

    if (!selectedTopicId && allTopics.length > 0) {
      setSelectedTopicId(allTopics[0].id);
    }
  }, [hierarchyGroups, allTopics, searchParams, selectedOutlineItem?.id, selectedTopicId, isTheaterMode]);

  const courseStudyAnalytics = useMemo(
    () => (course ? computeCourseStudyAnalytics(uid, [course]) : null),
    [uid, course, analyticsTick, watchedIds.length]
  );

  // Filtered hierarchy groups & dedicated Document-Only catalog
  const normalizedSyllabusSearch = syllabusSearch.trim().toLowerCase();

  const filteredHierarchyGroups = useMemo(() => {
    if (!normalizedSyllabusSearch) return hierarchyGroups;
    const q = normalizedSyllabusSearch;
    return hierarchyGroups
      .map((g) => {
        const groupMatch = g.title.toLowerCase().includes(q);
        const filteredChapters = g.chapters
          .map((ch) => {
            const chapMatch = groupMatch || ch.title.toLowerCase().includes(q);
            const filteredTopics = ch.topics
              .map((tp) => {
                const topicMatch = chapMatch || tp.title.toLowerCase().includes(q);
                const matchedLessons = topicMatch
                  ? tp.lessons
                  : tp.lessons.filter((l) => l.title.toLowerCase().includes(q));
                const matchedMaterials = topicMatch
                  ? tp.materials
                  : tp.materials.filter(
                      (m) =>
                        m.label.toLowerCase().includes(q) ||
                        m.lessonTitle.toLowerCase().includes(q)
                    );
                if (matchedLessons.length === 0 && matchedMaterials.length === 0) return null;
                return {
                  ...tp,
                  lessons: matchedLessons.length > 0 ? matchedLessons : tp.lessons,
                  materials: matchedMaterials,
                };
              })
              .filter((t): t is CourseHierarchyTopic => t !== null);
            if (filteredTopics.length === 0) return null;
            return {
              ...ch,
              topics: filteredTopics,
              lessonCount: filteredTopics.reduce((s, t) => s + t.lessons.length, 0),
            };
          })
          .filter((c): c is (typeof g.chapters)[number] => c !== null);
        if (filteredChapters.length === 0) return null;
        return {
          ...g,
          chapters: filteredChapters,
          totalLessons: filteredChapters.reduce((s, c) => s + c.lessonCount, 0),
        };
      })
      .filter((g): g is (typeof hierarchyGroups)[number] => g !== null);
  }, [hierarchyGroups, normalizedSyllabusSearch]);

  const courseDocumentGroups = useMemo(() => {
    const q = normalizedSyllabusSearch;
    return hierarchyGroups
      .map((g) => {
        const chaptersWithDocs = g.chapters
          .map((ch) => {
            const seen = new Set<string>();
            const docs = ch.topics.flatMap((tp) =>
              tp.materials.map((m) => ({ ...m, topicTitle: tp.title }))
            ).filter((m) => {
              const dedupKey = `${m.lessonId}::${m.label}`;
              if (seen.has(dedupKey)) return false;
              seen.add(dedupKey);
              if (!q) return true;
              return (
                m.label.toLowerCase().includes(q) ||
                m.lessonTitle.toLowerCase().includes(q) ||
                m.topicTitle.toLowerCase().includes(q) ||
                ch.title.toLowerCase().includes(q) ||
                g.title.toLowerCase().includes(q)
              );
            });
            if (docs.length === 0) return null;
            return {
              id: ch.id,
              title: ch.title,
              docs,
            };
          })
          .filter((c): c is NonNullable<typeof c> => c !== null);

        if (chaptersWithDocs.length === 0) return null;
        return {
          id: g.id,
          title: g.title,
          chapters: chaptersWithDocs,
          totalDocs: chaptersWithDocs.reduce((s, c) => s + c.docs.length, 0),
        };
      })
      .filter((g): g is NonNullable<typeof g> => g !== null);
  }, [hierarchyGroups, normalizedSyllabusSearch]);

  const totalCourseMaterialsCount = useMemo(
    () =>
      hierarchyGroups.reduce(
        (gSum, g) =>
          gSum +
          g.chapters.reduce(
            (cSum, ch) => cSum + ch.topics.reduce((tSum, tp) => tSum + tp.materialsCount, 0),
            0
          ),
        0
      ),
    [hierarchyGroups]
  );

  const anySyllabusExpanded = useMemo(
    () =>
      Object.values(expandedGroups).some(Boolean) ||
      Object.values(expandedChapters).some(Boolean) ||
      Object.values(expandedTopics).some(Boolean),
    [expandedGroups, expandedChapters, expandedTopics]
  );

  const handleToggleExpandAllSyllabus = () => {
    if (anySyllabusExpanded) {
      setExpandedGroups({});
      setExpandedChapters({});
      setExpandedTopics({});
      return;
    }
    const nextGroups: Record<string, boolean> = {};
    const nextChapters: Record<string, boolean> = {};
    for (const g of hierarchyGroups) {
      nextGroups[g.id] = true;
      for (const ch of g.chapters) {
        nextChapters[ch.id] = true;
      }
    }
    setExpandedGroups(nextGroups);
    setExpandedChapters(nextChapters);
  };

  const activeTopic = useMemo(() => {
    if (allTopics.length === 0) return null;
    if (selectedTopicId) {
      const matched = allTopics.find((t) => t.id === selectedTopicId);
      if (matched) return matched;
    }
    if (selectedOutlineItem) {
      const byLesson = allTopics.find((t) => t.lessons.some((l) => l.id === selectedOutlineItem.id));
      if (byLesson) return byLesson;
    }
    return allTopics[0];
  }, [allTopics, selectedTopicId, selectedOutlineItem]);

  // Load authorized video content whenever selectedOutlineItem, watch permission, or paid preview eligibility changes
  const selectedAccessMemo = useMemo(
    () =>
      course && selectedOutlineItem
        ? computeLessonAccessState(course, selectedOutlineItem, access)
        : null,
    [course, selectedOutlineItem, access]
  );
  const canWatchSelected = Boolean(selectedAccessMemo?.canWatch);
  const canPreviewSelected = Boolean(selectedAccessMemo?.canPreviewPaidVideo);
  const selectedPreviewLimit = selectedAccessMemo?.previewLimitSeconds || 180;
  const selectedPreviewConsumed = selectedOutlineItem
    ? Math.max(
        previewConsumedMap[selectedOutlineItem.id] || 0,
        activeLesson?.id === selectedOutlineItem.id ? activeLesson.previewConsumedSeconds || 0 : 0
      )
    : 0;
  const selectedPreviewExpired = Boolean(
    selectedOutlineItem &&
      canPreviewSelected &&
      (previewExpiredIds[selectedOutlineItem.id] ||
        selectedPreviewConsumed >= selectedPreviewLimit)
  );
  const isWatchingSelectedInPreview = Boolean(
    !canWatchSelected &&
      canPreviewSelected &&
      !selectedPreviewExpired &&
      uid &&
      activeLesson?.id === selectedOutlineItem?.id &&
      activeLesson?.videoUrl
  );

  const handlePreviewTick = useCallback(
    (consumedSeconds: number, remainingSeconds: number) => {
      const targetId = activeLesson?.id || selectedOutlineItem?.id;
      if (!targetId || !courseId || !uid) return;
      const clean = Math.max(0, Math.floor(consumedSeconds));
      setPreviewConsumedMap((prev) =>
        (prev[targetId] || 0) >= clean ? prev : { ...prev, [targetId]: clean }
      );
      if (clean % 3 === 0 || remainingSeconds <= 5) {
        recordLocalPreviewConsumedSeconds(uid, courseId, targetId, clean);
      }
      const nowMs = Date.now();
      const lastSync = lastPreviewSyncAtRef.current[targetId] || 0;
      if (nowMs - lastSync >= 15000 || remainingSeconds <= 0) {
        lastPreviewSyncAtRef.current[targetId] = nowMs;
        void syncLessonPreviewProgressApi(courseId, targetId, clean);
      }
    },
    [activeLesson?.id, selectedOutlineItem?.id, courseId, uid]
  );

  const handlePreviewLimitReached = useCallback(
    (consumedSeconds: number) => {
      const targetId = activeLesson?.id || selectedOutlineItem?.id;
      if (!targetId || !courseId) return;
      const finalSec = Math.max(selectedPreviewLimit, Math.floor(consumedSeconds || 0));
      recordLocalPreviewConsumedSeconds(uid, courseId, targetId, finalSec);
      setPreviewConsumedMap((prev) => ({ ...prev, [targetId]: finalSec }));
      setPreviewExpiredIds((prev) => ({ ...prev, [targetId]: true }));
      // Immediately clear activeLesson so any embedded video/Drive iframe unmounts from DOM
      setActiveLesson((prev) => (prev?.id === targetId ? null : prev));
      if (uid) {
        lastPreviewSyncAtRef.current[targetId] = Date.now();
        void syncLessonPreviewProgressApi(courseId, targetId, finalSec);
      }
      showErrorToast(
        `Đã hết ${formatPreviewDurationLabelVi(selectedPreviewLimit)} xem thử miễn phí. Mở khóa video để tiếp tục xem!`
      );
    },
    [activeLesson?.id, selectedOutlineItem?.id, courseId, uid, selectedPreviewLimit, showErrorToast]
  );

  useEffect(() => {
    if (!course || !selectedOutlineItem) {
      setActiveLesson(null);
      setLoadingLesson(false);
      return;
    }

    const eligibleForPreview = canPreviewSelected && !selectedPreviewExpired;
    if (!canWatchSelected && !eligibleForPreview) {
      setActiveLesson(null);
      setLessonError(null);
      setLoadingLesson(false);
      return;
    }

    if (!uid) {
      setActiveLesson(null);
      setLessonError(
        eligibleForPreview
          ? null
          : "Vui lòng đăng nhập tài khoản học sinh để phát video bài giảng."
      );
      setLoadingLesson(false);
      return;
    }

    const lessonId = selectedOutlineItem.id;
    const cached = authorizedLessonsCacheRef.current[lessonId];
    if (cached && (!cached.previewOnly || !canWatchSelected) && !eligibleForPreview) {
      setActiveLesson(cached);
      setLessonError(null);
      setLoadingLesson(false);
      return;
    }

    let cancelled = false;
    setLoadingLesson(true);
    setLessonError(null);
    const guardTimer = window.setTimeout(() => {
      if (cancelled) return;
      cancelled = true;
      setLoadingLesson(false);
      setLessonError("Tải bài giảng quá thời gian chờ. Vui lòng thử lại.");
    }, 12000);

    (async () => {
      try {
        const content = await getAuthorizedCourseLesson(
          course.id,
          lessonId,
          Boolean(cached?.previewOnly && canWatchSelected)
        );
        if (cancelled) return;
        window.clearTimeout(guardTimer);
        if (content?.previewOnly) {
          const serverConsumed = Math.max(0, Math.floor(Number(content.previewConsumedSeconds) || 0));
          const mergedConsumed = recordLocalPreviewConsumedSeconds(
            uid,
            course.id,
            lessonId,
            serverConsumed
          );
          setPreviewConsumedMap((prev) => ({
            ...prev,
            [lessonId]: Math.max(prev[lessonId] || 0, mergedConsumed),
          }));
          const effectiveLimit = content.previewLimitSeconds || selectedPreviewLimit;
          if (mergedConsumed >= effectiveLimit || (content.previewRemainingSeconds ?? 1) <= 0) {
            setPreviewExpiredIds((prev) => ({ ...prev, [lessonId]: true }));
            setActiveLesson(null);
            return;
          }
          setActiveLesson(content);
          return;
        }
        setActiveLesson(content);
        if (content) {
          authorizedLessonsCacheRef.current[lessonId] = content;
          setAuthorizedLessonsCache((prev) => ({ ...prev, [lessonId]: content }));
        }
      } catch (err: any) {
        if (cancelled) return;
        window.clearTimeout(guardTimer);
        setActiveLesson(null);
        const errMsg = String(err?.message || "");
        if (
          err?.code === "preview_limit_reached" ||
          errMsg.toLowerCase().includes("xem hết") ||
          errMsg.includes("PREVIEW_LIMIT_REACHED")
        ) {
          recordLocalPreviewConsumedSeconds(uid, course.id, lessonId, selectedPreviewLimit);
          setPreviewConsumedMap((prev) => ({ ...prev, [lessonId]: selectedPreviewLimit }));
          setPreviewExpiredIds((prev) => ({ ...prev, [lessonId]: true }));
          setLessonError(null);
        } else {
          setLessonError(errMsg || "Bạn chưa có quyền xem nội dung video này.");
        }
      } finally {
        if (!cancelled) setLoadingLesson(false);
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(guardTimer);
    };
  }, [
    course?.id,
    selectedOutlineItem?.id,
    canWatchSelected,
    canPreviewSelected,
    selectedPreviewExpired,
    selectedPreviewLimit,
    uid,
  ]);

  // Prefetch authorized material links for unlocked lessons in activeTopic when opening the "Tài liệu" tab
  // so mobile WebViews render direct <a> links without async popup-blocker issues.
  useEffect(() => {
    if (activeContentTab !== "materials" || !course || !uid || !activeTopic) return;
    const neededLessonIds = Array.from(
      new Set(
        activeTopic.materials
          .filter((m) => m.canAccess)
          .map((m) => m.lessonId)
          .filter((id) => !authorizedLessonsCacheRef.current[id] && activeLesson?.id !== id)
      )
    );
    if (neededLessonIds.length === 0) return;

    let cancelled = false;
    (async () => {
      const results = await Promise.all(
        neededLessonIds.slice(0, 10).map(async (lid) => {
          try {
            const lessonData = await getAuthorizedCourseLesson(course.id, lid);
            return lessonData ? ([lid, lessonData] as const) : null;
          } catch {
            return null;
          }
        })
      );
      if (cancelled) return;
      const entries = results.filter((r): r is readonly [string, CourseLesson] => r !== null);
      if (entries.length > 0) {
        setAuthorizedLessonsCache((prev) => {
          const next = { ...prev };
          for (const [lid, data] of entries) {
            next[lid] = data;
          }
          return next;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeContentTab, course?.id, uid, activeTopic?.id, activeLesson?.id]);

  const openUnlockModal = async (target: UnlockTarget) => {
    if (!uid) {
      showErrorToast("Vui lòng đăng nhập để mở khóa bài giảng bằng Ví DkTEST.");
      navigate("/login");
      return;
    }
    setUnlockTarget(target);
    setVoucherInput("");
    setVoucherResult(null);
    try {
      const w = await getMyWallet();
      if (w && typeof w.balanceVnd === "number") {
        setLiveBalanceVnd(w.balanceVnd);
      }
    } catch {}
  };

  const expandHierarchyForLesson = useCallback(
    (targetLessonId: string) => {
      for (const g of hierarchyGroups) {
        for (const ch of g.chapters) {
          for (const tp of ch.topics) {
            if (tp.lessons.some((l) => l.id === targetLessonId)) {
              setExpandedGroups((prev) => ({ ...prev, [g.id]: true }));
              setExpandedChapters((prev) => ({ ...prev, [ch.id]: true }));
              setExpandedTopics((prev) => ({ ...prev, [tp.id]: true }));
              setSelectedTopicId(tp.id);
              return;
            }
          }
        }
      }
    },
    [hierarchyGroups]
  );

  const scrollStageToTop = () => {
    setTimeout(() => {
      if (mainScrollRef.current) {
        mainScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        playerStageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 50);
  };

  const handleSelectLessonAndPlay = (
    lesson: CourseLessonOutlineItem,
    topicId?: string,
    initialTab?: ContentTabKey
  ) => {
    const isDocOnly = lesson.videoHostLabel === "Tài liệu PDF";
    const resolvedTab: ContentTabKey = initialTab || (isDocOnly ? "materials" : "videos");
    setSelectedOutlineItem(lesson);
    setAutoPlayLessonId(lesson.id);
    setActiveContentTab(resolvedTab);
    if (course) {
      recordCourseWatchActivity({
        uid,
        course,
        lesson,
        deltaSeconds: 0,
      });
    }
    const nextParams: Record<string, string> = { lesson: lesson.id, watch: "1" };
    if (resolvedTab !== "videos") {
      nextParams.tab = resolvedTab;
    }
    setSearchParams(nextParams, { replace: isTheaterMode });
    if (topicId) {
      setSelectedTopicId(topicId);
      setExpandedTopics((prev) => ({ ...prev, [topicId]: true }));
      expandHierarchyForLesson(lesson.id);
    } else {
      expandHierarchyForLesson(lesson.id);
    }
    setIsMobileDrawerOpen(false);
    scrollStageToTop();
  };

  const handleExitTheater = () => {
    setAutoPlayLessonId(null);
    setIsMobileDrawerOpen(false);
    setActiveContentTab("videos");
    setSearchParams({}, { replace: true });
  };

  const handleSelectTopicFromSidebar = (topic: CourseHierarchyTopic) => {
    setSelectedTopicId(topic.id);
    setExpandedTopics((prev) => ({ ...prev, [topic.id]: true }));
    setActiveContentTab("videos");
    setIsMobileDrawerOpen(false);
    if (course && topic.lessons.length > 0) {
      const currentlyInTopic = selectedOutlineItem
        ? topic.lessons.find((l) => l.id === selectedOutlineItem.id)
        : undefined;
      if (!currentlyInTopic) {
        const nextLesson =
          topic.lessons.find((l) => computeLessonAccessState(course, l, access).canWatch) ||
          topic.lessons[0];
        setSelectedOutlineItem(nextLesson);
        setAutoPlayLessonId(nextLesson.id);
        recordCourseWatchActivity({ uid, course, lesson: nextLesson, deltaSeconds: 0 });
        setSearchParams({ lesson: nextLesson.id, watch: "1" }, { replace: true });
      }
    }
    scrollStageToTop();
  };

  const handleOpenMaterial = async (materialId: string, lessonId: string, materialLabel: string) => {
    if (!course) return;
    if (!uid) {
      showErrorToast("Vui lòng đăng nhập tài khoản học sinh để xem tài liệu.");
      navigate("/login");
      return;
    }

    const resolveUrlFromLesson = (lessonObj: CourseLesson | null | undefined): string | null => {
      if (!lessonObj?.materials?.length) return null;
      const byCompoundId = lessonObj.materials.find((m) => `${lessonObj.id}_${m.id}` === materialId);
      const byLabel = lessonObj.materials.find((m) => (m.label || m.fileName) === materialLabel);
      const target = byCompoundId || byLabel || lessonObj.materials[0];
      return target?.url || null;
    };

    const openResolvedMaterialUrl = (targetUrl: string, targetFileName?: string) => {
      const parentOutline = (course.lessonOutline || []).find((l) => l.id === lessonId);
      recordCourseMaterialOpened({
        uid,
        course,
        lesson: parentOutline || null,
        materialId,
      });
      if (isPdfDocumentUrl(targetUrl, targetFileName)) {
        openDkPdfViewer({
          url: targetUrl,
          title: materialLabel || targetFileName || course.title,
          fileName: targetFileName || materialLabel,
        });
        return;
      }
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    };

    const existingLesson =
      (activeLesson?.id === lessonId ? activeLesson : undefined) || authorizedLessonsCache[lessonId];
    const directUrl = resolveUrlFromLesson(existingLesson);
    if (directUrl) {
      openResolvedMaterialUrl(directUrl, materialLabel);
      return;
    }

    try {
      setOpeningMaterialId(materialId);
      const fetched = await getAuthorizedCourseLesson(course.id, lessonId);
      if (fetched) {
        setAuthorizedLessonsCache((prev) => ({ ...prev, [lessonId]: fetched }));
      }
      const fetchedUrl = resolveUrlFromLesson(fetched);
      if (fetchedUrl) {
        openResolvedMaterialUrl(fetchedUrl, materialLabel);
      } else {
        showErrorToast("Tài liệu này chưa có liên kết đính kèm.");
      }
    } catch (err: any) {
      showErrorToast(err?.message || "Bạn chưa có quyền mở tài liệu này.");
    } finally {
      setOpeningMaterialId(null);
    }
  };

  const handleCheckVoucher = async (codeOverride?: string) => {
    if (!unlockTarget || !course) return;
    const cleanCode = String(codeOverride ?? voucherInput).trim().toUpperCase();
    if (!cleanCode) return;

    try {
      setCheckingVoucher(true);
      const res = await validateVoucherApi({
        code: cleanCode,
        context: "course_unlock",
        amountVnd: unlockTarget.priceVnd,
        courseId: course.id,
      });
      if (!res.valid) {
        setVoucherResult({
          valid: false,
          message: res.message || "Voucher không hợp lệ hoặc không áp dụng cho khóa học này.",
        });
      } else {
        setVoucherResult({
          valid: true,
          code: res.code || cleanCode,
          discountVnd: res.discountVnd || 0,
          finalPriceVnd:
            res.finalPriceVnd !== undefined
              ? res.finalPriceVnd
              : Math.max(0, unlockTarget.priceVnd - (res.discountVnd || 0)),
          message: `Giảm ${(res.discountVnd || 0).toLocaleString("vi-VN")}đ thành công!`,
        });
      }
    } catch (err: any) {
      setVoucherResult({
        valid: false,
        message: err?.message || "Không thể kiểm tra mã giảm giá.",
      });
    } finally {
      setCheckingVoucher(false);
    }
  };

  const handleConfirmUnlock = async () => {
    if (!unlockTarget || !course) return;
    const idempotencyKey = `${unlockTarget.kind}_${course.id}_${
      unlockTarget.kind === "lesson"
        ? unlockTarget.lesson.id
        : unlockTarget.kind === "bundle"
        ? `${unlockTarget.bundleType}_${unlockTarget.chapterId || unlockTarget.lessons.length}`
        : "full"
    }_${Date.now()}`;
    const appliedCode = voucherResult?.valid ? voucherResult.code : undefined;

    try {
      setUnlockBusy(true);
      let unlockedTargetLesson: CourseLessonOutlineItem | null = null;
      if (unlockTarget.kind === "course") {
        const res = await unlockCourseApi(course.id, idempotencyKey, appliedCode);
        setLiveBalanceVnd(res.newBalanceVnd);
        unlockedTargetLesson = selectedOutlineItem || course.lessonOutline?.[0] || null;
        setAccess((prev) =>
          prev
            ? {
                ...prev,
                hasCourseAccess: true,
                unlockedCourse: true,
                userBalance: res.newBalanceVnd,
              }
            : {
                hasCourseAccess: true,
                isFreeCourse: false,
                unlockedCourse: true,
                unlockedLessonIds: [],
                priceVnd: course.priceVnd || 0,
                accessMode: resolveCourseAccessMode(course),
                salesEnabled: course.salesEnabled !== false,
                unlockFullPolicy: course.unlockFullPolicy || "unlock_all_videos",
                freePreviewCount: course.freePreviewCount || 0,
                allowSingleLessonPurchase: Boolean(course.allowSingleLessonPurchase),
                userBalance: res.newBalanceVnd,
                missingVnd: 0,
                canUnlockCourse: false,
                courseTitle: course.title,
              }
        );
        showSuccessToast(res.message || "Mở khóa trọn khóa học thành công! Đang phát bài giảng...");
      } else if (unlockTarget.kind === "bundle") {
        const res = await unlockCourseBundleApi(course.id, {
          bundleType: unlockTarget.bundleType,
          chapterId: unlockTarget.chapterId,
          topicTitle: unlockTarget.topicTitle,
          lessonIds: unlockTarget.lessons.map((l) => l.id),
          idempotencyKey,
          voucherCode: appliedCode,
        });
        setLiveBalanceVnd(res.newBalanceVnd);
        const newlyUnlockedIds =
          res.unlockedLessonIds && res.unlockedLessonIds.length > 0
            ? res.unlockedLessonIds
            : unlockTarget.lessons.map((l) => l.id);
        unlockedTargetLesson =
          unlockTarget.lessons.find((l) => l.id === selectedOutlineItem?.id) ||
          unlockTarget.lessons[0] ||
          null;
        setAccess((prev) =>
          prev
            ? {
                ...prev,
                unlockedLessonIds: Array.from(
                  new Set([...(prev.unlockedLessonIds || []), ...newlyUnlockedIds])
                ),
                userBalance: res.newBalanceVnd,
              }
            : {
                hasCourseAccess: false,
                isFreeCourse: false,
                unlockedCourse: false,
                unlockedLessonIds: newlyUnlockedIds,
                priceVnd: course.priceVnd || 0,
                accessMode: resolveCourseAccessMode(course),
                salesEnabled: course.salesEnabled !== false,
                unlockFullPolicy: course.unlockFullPolicy || "unlock_all_videos",
                freePreviewCount: course.freePreviewCount || 0,
                allowSingleLessonPurchase: true,
                userBalance: res.newBalanceVnd,
                missingVnd: 0,
                canUnlockCourse: false,
                courseTitle: course.title,
              }
        );
        setSelectedBundleLessonIds([]);
        setIsSelectPurchaseMode(false);
        showSuccessToast(
          res.message ||
            `Mở khóa thành công ${res.unlockedCount || unlockTarget.lessons.length} video bài giảng!`
        );
      } else {
        const res = await unlockCourseLessonApi(
          course.id,
          unlockTarget.lesson.id,
          idempotencyKey,
          appliedCode
        );
        setLiveBalanceVnd(res.newBalanceVnd);
        unlockedTargetLesson = unlockTarget.lesson;
        setAccess((prev) =>
          prev
            ? {
                ...prev,
                unlockedLessonIds: Array.from(
                  new Set([...(prev.unlockedLessonIds || []), unlockTarget.lesson.id])
                ),
                userBalance: res.newBalanceVnd,
              }
            : {
                hasCourseAccess: false,
                isFreeCourse: false,
                unlockedCourse: false,
                unlockedLessonIds: [unlockTarget.lesson.id],
                priceVnd: course.priceVnd || 0,
                accessMode: resolveCourseAccessMode(course),
                salesEnabled: course.salesEnabled !== false,
                unlockFullPolicy: course.unlockFullPolicy || "unlock_all_videos",
                freePreviewCount: course.freePreviewCount || 0,
                allowSingleLessonPurchase: true,
                userBalance: res.newBalanceVnd,
                missingVnd: 0,
                canUnlockCourse: false,
                courseTitle: course.title,
              }
        );
        showSuccessToast(res.message || "Mở khóa video thành công! Đang phát ngay...");
      }

      if (appliedCode) {
        markSavedVoucherConsumed(appliedCode, uid);
      }

      setUnlockTarget(null);
      setLessonError(null);
      if (unlockedTargetLesson) {
        setSelectedOutlineItem(unlockedTargetLesson);
        setAutoPlayLessonId(unlockedTargetLesson.id);
        expandHierarchyForLesson(unlockedTargetLesson.id);
        if (unlockTarget.kind === "lesson" || isTheaterMode) {
          setSearchParams(
            { lesson: unlockedTargetLesson.id, watch: "1" },
            { replace: isTheaterMode }
          );
        }
      }
      scrollStageToTop();

      void refreshCourseAndAccess(false, true);
    } catch (err: any) {
      showErrorToast(err?.message || "Thanh toán mở khóa thất bại.");
    } finally {
      setUnlockBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 p-10 text-center">
        <div className="space-y-3">
          <div className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-bold text-slate-600">Đang tải thông tin khóa học...</p>
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-xl w-full p-8 bg-white rounded-3xl border border-slate-200 text-center space-y-4 shadow-sm">
          <BookOpen className="w-12 h-12 text-blue-600 mx-auto" />
          <h2 className="text-lg font-black text-slate-900">Không thể tải khóa học</h2>
          <p className="text-xs text-slate-500">{error || "Khóa học không tồn tại."}</p>
          <Link
            to="/student/courses"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại Danh sách Khóa học</span>
          </Link>
        </div>
      </div>
    );
  }

  const mode = resolveCourseAccessMode(course);
  const coursePrice = mode === "paid" ? Math.max(0, course.priceVnd || 0) : 0;
  const userBalance = liveBalanceVnd ?? access?.userBalance ?? 0;
  const selectedAccessState = selectedOutlineItem
    ? computeLessonAccessState(course, selectedOutlineItem, access)
    : null;
  const finalModalPrice = unlockTarget
    ? voucherResult?.valid && voucherResult.finalPriceVnd !== undefined
      ? voucherResult.finalPriceVnd
      : unlockTarget.priceVnd
    : 0;
  const activeDurationSec =
    (selectedOutlineItem ? detectedDurationMap[selectedOutlineItem.id] : 0) ||
    activeLesson?.durationSeconds ||
    selectedOutlineItem?.durationSeconds ||
    ((activeLesson?.durationMinutes || selectedOutlineItem?.durationMinutes || 0) * 60);
  const totalDetectedCourseSec = (course.lessonOutline || []).reduce((acc, item) => {
    const s = detectedDurationMap[item.id] || item.durationSeconds || (item.durationMinutes || 0) * 60;
    return acc + s;
  }, 0);

  const totalLessonCount = course.lessonCount || (course.lessonOutline || []).length;
  const overallProgressPct =
    totalLessonCount > 0 ? Math.min(100, Math.round((watchedIds.length / totalLessonCount) * 100)) : 0;

  const activeTopicLessons = activeTopic?.lessons || (course.lessonOutline || []);
  const activeTopicMaterials = activeTopic?.materials || [];
  const activeTopicExams = activeTopic?.exams || [];

  // Multi-option bundle purchase helpers (Chapter / Topic / Selected / All Remaining)
  const lockedBuyableLessons = (course.lessonOutline || []).filter((item) => {
    const st = computeLessonAccessState(course, item, access);
    return !st.canWatch && st.canBuySingle;
  });
  const lockedBuyableTotalVnd = lockedBuyableLessons.reduce(
    (sum, item) => sum + computeLessonAccessState(course, item, access).effectiveSinglePriceVnd,
    0
  );
  const canUseBundlePurchase = Boolean(
    course.salesEnabled &&
      lockedBuyableLessons.length > 0 &&
      (mode === "per_video" ||
        course.allowSingleLessonPurchase ||
        course.unlockFullPolicy === "unlock_course_only")
  );

  const getChapterLockedStats = (chapter: { id: string; title: string; topics: CourseHierarchyTopic[] }) => {
    const lessonsInChapter = chapter.topics.flatMap((t) => t.lessons);
    const locked = lessonsInChapter.filter((l) => {
      const st = computeLessonAccessState(course, l, access);
      return !st.canWatch && st.canBuySingle;
    });
    const totalVnd = locked.reduce(
      (sum, l) => sum + computeLessonAccessState(course, l, access).effectiveSinglePriceVnd,
      0
    );
    return { locked, totalVnd };
  };

  const getTopicLockedStats = (topic: CourseHierarchyTopic) => {
    const locked = topic.lessons.filter((l) => {
      const st = computeLessonAccessState(course, l, access);
      return !st.canWatch && st.canBuySingle;
    });
    const totalVnd = locked.reduce(
      (sum, l) => sum + computeLessonAccessState(course, l, access).effectiveSinglePriceVnd,
      0
    );
    return { locked, totalVnd };
  };

  const chapterLockedBundles = hierarchyGroups
    .flatMap((g) => g.chapters)
    .map((ch) => ({
      chapter: ch,
      ...getChapterLockedStats(ch),
    }))
    .filter((entry) => entry.locked.length > 0);

  const selectedLessonChapterBundle = selectedOutlineItem
    ? chapterLockedBundles.find((entry) =>
        entry.locked.some((l) => l.id === selectedOutlineItem.id)
      ) || null
    : null;

  const lockedBuyableIdSet = new Set(lockedBuyableLessons.map((l) => l.id));
  const selectedCustomLessons = lockedBuyableLessons.filter((l) =>
    selectedBundleLessonIds.includes(l.id) && lockedBuyableIdSet.has(l.id)
  );
  const selectedCustomTotalVnd = selectedCustomLessons.reduce(
    (sum, l) => sum + computeLessonAccessState(course, l, access).effectiveSinglePriceVnd,
    0
  );

  const toggleSelectLessonForBundle = (lessonId: string) => {
    setSelectedBundleLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const openChapterBundleModal = (
    chapter: { id: string; title: string },
    locked: CourseLessonOutlineItem[],
    totalVnd: number
  ) => {
    if (locked.length === 0) return;
    void openUnlockModal({
      kind: "bundle",
      bundleType: "chapter",
      chapterId: chapter.id,
      lessons: locked,
      priceVnd: totalVnd,
      title: `Trọn chương: ${chapter.title}`,
      subtitle: `Mở khóa ${locked.length} video chưa sở hữu trong chương này`,
    });
  };

  const openTopicBundleModal = (
    chapterId: string,
    topic: CourseHierarchyTopic,
    locked: CourseLessonOutlineItem[],
    totalVnd: number
  ) => {
    if (locked.length === 0) return;
    void openUnlockModal({
      kind: "bundle",
      bundleType: "topic",
      chapterId,
      topicTitle: topic.title,
      lessons: locked,
      priceVnd: totalVnd,
      title: `Chuyên đề: ${topic.title}`,
      subtitle: `Mở khóa ${locked.length} video chưa sở hữu trong chuyên đề này`,
    });
  };

  const openAllRemainingBundleModal = () => {
    if (lockedBuyableLessons.length === 0) return;
    void openUnlockModal({
      kind: "bundle",
      bundleType: "all_remaining",
      lessons: lockedBuyableLessons,
      priceVnd: lockedBuyableTotalVnd,
      title: `Toàn bộ ${lockedBuyableLessons.length} video còn lại`,
      subtitle: `Khóa học: ${course.title} (chỉ tính tiền các video chưa mở)`,
    });
  };

  const renderCurriculumTree = () => {
    const hasSearch = Boolean(normalizedSyllabusSearch);
    const groupsToRender = filteredHierarchyGroups;

    return (
      <div className="space-y-2.5">
        {/* Compact search & expand/collapse controls inside Theater sidebar/drawer */}
        <div className="flex items-center gap-1.5 sticky top-0 z-10 bg-white pb-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={syllabusSearch}
              onChange={(e) => setSyllabusSearch(e.target.value)}
              placeholder="Tìm bài, chương, tài liệu..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={handleToggleExpandAllSyllabus}
            title={anySyllabusExpanded ? "Thu gọn tất cả" : "Mở rộng tất cả"}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 shrink-0 cursor-pointer"
          >
            <ChevronsUpDown className="w-3.5 h-3.5" />
          </button>
        </div>

        {groupsToRender.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 font-semibold">
            Không tìm thấy bài học phù hợp.
          </div>
        ) : (
          groupsToRender.map((group) => {
            const isGroupExpanded = hasSearch || Boolean(expandedGroups[group.id]);
            return (
              <div key={group.id} className="space-y-2">
                {/* Level 1: Subject / Group */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGroups((prev) => ({ ...prev, [group.id]: !isGroupExpanded }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/90 hover:bg-slate-200/70 border border-slate-200 text-slate-900 font-extrabold text-xs uppercase tracking-wide flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                >
                  <span className="truncate">{group.title}</span>
                  <span className="flex items-center gap-1.5 shrink-0 text-slate-500">
                    <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full border border-slate-200">
                      {group.totalLessons}
                    </span>
                    {isGroupExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {isGroupExpanded && (
                  <div className="space-y-2 pl-1">
                    {group.chapters.map((chapter) => {
                      const isChapExpanded = hasSearch || Boolean(expandedChapters[chapter.id]);
                      return (
                        <div
                          key={chapter.id}
                          className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs"
                        >
                          {/* Level 2: Chapter Header */}
                          {(() => {
                            const chLocked = canUseBundlePurchase
                              ? getChapterLockedStats(chapter)
                              : { locked: [], totalVnd: 0 };
                            return (
                              <div className="bg-blue-50/70 border-b border-blue-100">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedChapters((prev) => ({
                                      ...prev,
                                      [chapter.id]: !isChapExpanded,
                                    }))
                                  }
                                  className="w-full px-3 py-2.5 hover:bg-blue-100/70 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="font-extrabold text-[11px] uppercase text-blue-950 truncate">
                                      {chapter.title}
                                    </div>
                                    <div className="text-[10px] font-semibold text-blue-700">
                                      ({chapter.lessonCount} bài học)
                                    </div>
                                  </div>
                                  {isChapExpanded ? (
                                    <ChevronUp className="w-4 h-4 text-blue-700 shrink-0" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-blue-700 shrink-0" />
                                  )}
                                </button>
                                {chLocked.locked.length > 0 && isChapExpanded && (
                                  <div className="px-2.5 pb-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsMobileDrawerOpen(false);
                                        openChapterBundleModal(
                                          chapter,
                                          chLocked.locked,
                                          chLocked.totalVnd
                                        );
                                      }}
                                      className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-extrabold flex items-center justify-center gap-1 shadow-2xs cursor-pointer transition-colors"
                                    >
                                      <ShoppingBag className="w-3 h-3" />
                                      <span>
                                        Mua chương ({chLocked.locked.length} bài •{" "}
                                        {chLocked.totalVnd.toLocaleString("vi-VN")}đ)
                                      </span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })()}

                          {/* Level 3: Topic Selection Rows */}
                          {isChapExpanded && (
                            <div className="p-1.5 space-y-1 bg-slate-50/50">
                              {chapter.topics.map((topic) => {
                                const isSelected = activeTopic?.id === topic.id;
                                const isAllDone =
                                  topic.videoCount > 0 && topic.completedCount >= topic.videoCount;
                                const hasAnyPlayable = topic.lessons.some(
                                  (l) => computeLessonAccessState(course, l, access).canWatch
                                );
                                const isDocOnlyTopic =
                                  topic.lessons.length > 0 &&
                                  topic.lessons.every((l) => l.videoHostLabel === "Tài liệu PDF");

                                return (
                                  <button
                                    key={topic.id}
                                    type="button"
                                    onClick={() => handleSelectTopicFromSidebar(topic)}
                                    className={`w-full px-3 py-2.5 rounded-xl text-left transition-all flex items-center justify-between gap-2 cursor-pointer border ${
                                      isSelected
                                        ? "bg-blue-600 text-white border-blue-600 shadow-xs font-extrabold"
                                        : "bg-white hover:bg-blue-50 text-slate-700 border-slate-200/80 font-bold"
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <span className="shrink-0">
                                        {!hasAnyPlayable ? (
                                          <Lock
                                            className={`w-3.5 h-3.5 ${
                                              isSelected ? "text-blue-100" : "text-slate-400"
                                            }`}
                                          />
                                        ) : isAllDone ? (
                                          <CheckCircle2
                                            className={`w-3.5 h-3.5 ${
                                              isSelected ? "text-emerald-200" : "text-emerald-600"
                                            }`}
                                          />
                                        ) : isDocOnlyTopic ? (
                                          <FileText
                                            className={`w-3.5 h-3.5 ${
                                              isSelected ? "text-white" : "text-emerald-600"
                                            }`}
                                          />
                                        ) : (
                                          <Play
                                            className={`w-3.5 h-3.5 ${
                                              isSelected ? "text-white fill-current" : "text-blue-600"
                                            }`}
                                          />
                                        )}
                                      </span>
                                      <span className="text-xs truncate">{topic.title}</span>
                                    </div>

                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                                        isSelected
                                          ? "bg-white/20 text-white"
                                          : "bg-slate-100 text-slate-500"
                                      }`}
                                    >
                                      {isDocOnlyTopic
                                        ? `${topic.materialsCount} PDF`
                                        : topic.videoCount > 1
                                        ? `${topic.completedCount}/${topic.videoCount}`
                                        : (() => {
                                            const firstLesson = topic.lessons[0];
                                            const dur =
                                              (firstLesson
                                                ? detectedDurationMap[firstLesson.id] ||
                                                  firstLesson.durationSeconds
                                                : 0) || 0;
                                            const mins = firstLesson?.durationMinutes || 0;
                                            if (dur > 0 || mins > 0) {
                                              return formatDurationClock(dur, mins);
                                            }
                                            const watchedSec = firstLesson
                                              ? watchedSecondsMap[firstLesson.id] || 0
                                              : 0;
                                            return watchedSec > 0
                                              ? formatDurationClock(watchedSec, 0)
                                              : "Video";
                                          })()}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    );
  };

  const renderVideoPlayerStage = (variant: "dark" | "light") => {
    const isDark = variant === "dark";
    return (
      <div
        id="course-player-stage"
        ref={playerStageRef}
        className={
          isDark
            ? "relative w-full max-w-full rounded-2xl sm:rounded-3xl overflow-hidden bg-black border border-slate-800 shadow-lg select-none"
            : "scroll-mt-4 relative w-full rounded-2xl overflow-hidden bg-black border border-slate-200 shadow-md select-none"
        }
        onContextMenu={(e) => e.preventDefault()}
      >
        {loadingLesson ? (
          <div
            className={`aspect-video flex flex-col items-center justify-center gap-3 ${
              isDark ? "text-white/70" : "bg-slate-900 text-white/80"
            }`}
          >
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-bold">Đang xác thực quyền &amp; tải bài giảng...</p>
          </div>
        ) : selectedOutlineItem &&
          selectedAccessState &&
          !selectedAccessState.canWatch &&
          !isWatchingSelectedInPreview ? (
          <div
            className={`aspect-video flex flex-col items-center justify-center p-4 sm:p-8 text-center space-y-3 sm:space-y-4 ${
              isDark
                ? "bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950/70"
                : "bg-white"
            }`}
          >
            <div
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border flex items-center justify-center ${
                selectedAccessState.canPreviewPaidVideo && selectedPreviewExpired
                  ? isDark
                    ? "bg-rose-500/15 border-rose-400/35 text-rose-300"
                    : "bg-rose-50 border-rose-200 text-rose-600"
                  : selectedAccessState.canPreviewPaidVideo && !uid
                  ? isDark
                    ? "bg-amber-500/15 border-amber-400/35 text-amber-300"
                    : "bg-amber-50 border-amber-200 text-amber-600"
                  : isDark
                  ? "bg-blue-500/15 border-blue-400/30 text-blue-300"
                  : "bg-blue-50 border-blue-200 text-blue-600"
              }`}
            >
              {selectedAccessState.canPreviewPaidVideo && !selectedPreviewExpired && !uid ? (
                <Clock className="w-6 h-6 sm:w-7 sm:h-7" />
              ) : (
                <Lock className="w-6 h-6 sm:w-7 sm:h-7" />
              )}
            </div>
            <div className="max-w-md space-y-1">
              <span
                className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider ${
                  selectedAccessState.canPreviewPaidVideo && selectedPreviewExpired
                    ? isDark
                      ? "text-rose-400"
                      : "text-rose-600"
                    : selectedAccessState.canPreviewPaidVideo && !uid
                    ? isDark
                      ? "text-amber-400"
                      : "text-amber-600"
                    : isDark
                    ? "text-blue-400"
                    : "text-blue-600"
                }`}
              >
                {selectedAccessState.canPreviewPaidVideo && selectedPreviewExpired
                  ? `Đã hết ${formatPreviewDurationLabelVi(selectedPreviewLimit)} xem trước miễn phí`
                  : selectedAccessState.canPreviewPaidVideo && !uid
                  ? `Hỗ trợ xem trước miễn phí ${formatPreviewDurationLabelVi(selectedPreviewLimit)}`
                  : "Video bài giảng trả phí"}
              </span>
              <h3
                className={`text-sm sm:text-lg font-black line-clamp-2 ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                {selectedOutlineItem.title}
              </h3>
              <p
                className={`text-[11px] sm:text-xs leading-relaxed ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {selectedAccessState.canPreviewPaidVideo && selectedPreviewExpired
                  ? `Bạn đã xem hết ${formatPreviewDurationLabelVi(selectedPreviewLimit)} xem thử của video này. Vui lòng mở khóa bài giảng để xem trọn vẹn video và tài liệu đính kèm.`
                  : selectedAccessState.canPreviewPaidVideo && !uid
                  ? `Đăng nhập tài khoản DkTEST để xem thử miễn phí ${formatPreviewDurationLabelVi(selectedPreviewLimit)} bài giảng này (tính theo thời gian thực xem), hoặc mở khóa trọn vẹn bằng Ví DkTEST.`
                  : mode === "per_video"
                  ? "Mở khóa riêng video này bằng Ví DkTEST để xem ngay bài giảng và tài liệu đính kèm."
                  : selectedOutlineItem.includedInCourseUnlock === false &&
                    course.unlockFullPolicy === "unlock_course_only"
                  ? "Chuyên đề VIP này được mở khóa riêng từng bài."
                  : `Mở khóa khóa học${selectedAccessState.canBuySingle ? " hoặc mua lẻ video này" : ""} để xem nội dung.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {selectedAccessState.canPreviewPaidVideo && !selectedPreviewExpired && !uid && (
                <Link
                  to="/login"
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black shadow-lg flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    Đăng nhập để xem thử {formatPreviewDurationLabelVi(selectedPreviewLimit)}
                  </span>
                </Link>
              )}
              {selectedAccessState.canBuySingle && course.salesEnabled && (
                <button
                  type="button"
                  onClick={() =>
                    void openUnlockModal({
                      kind: "lesson",
                      lesson: selectedOutlineItem,
                      priceVnd: selectedAccessState.effectiveSinglePriceVnd,
                      title: selectedOutlineItem.title,
                    })
                  }
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>
                    Mở khóa video •{" "}
                    {selectedAccessState.effectiveSinglePriceVnd.toLocaleString("vi-VN")}đ
                  </span>
                </button>
              )}

              {canUseBundlePurchase &&
                selectedLessonChapterBundle &&
                selectedLessonChapterBundle.locked.length >= 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      openChapterBundleModal(
                        selectedLessonChapterBundle.chapter,
                        selectedLessonChapterBundle.locked,
                        selectedLessonChapterBundle.totalVnd
                      )
                    }
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      isDark
                        ? "bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-100 border border-indigo-400/40"
                        : "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200"
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>
                      Mua cả chương ({selectedLessonChapterBundle.locked.length} bài •{" "}
                      {selectedLessonChapterBundle.totalVnd.toLocaleString("vi-VN")}đ)
                    </span>
                  </button>
                )}

              {canUseBundlePurchase &&
                lockedBuyableLessons.length >= 2 &&
                !(mode === "paid" && coursePrice > 0 && course.unlockFullPolicy === "unlock_all_videos") && (
                  <button
                    type="button"
                    onClick={openAllRemainingBundleModal}
                    className={`px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      isDark
                        ? "bg-white hover:bg-blue-50 text-blue-950"
                        : "bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      Mua hết {lockedBuyableLessons.length} video •{" "}
                      {lockedBuyableTotalVnd.toLocaleString("vi-VN")}đ
                    </span>
                  </button>
                )}

              {mode === "paid" &&
                coursePrice > 0 &&
                selectedOutlineItem.includedInCourseUnlock !== false &&
                course.salesEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      void openUnlockModal({
                        kind: "course",
                        priceVnd: coursePrice,
                        title: course.title,
                      })
                    }
                    className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      isDark
                        ? "bg-white hover:bg-blue-50 text-blue-950"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200"
                    }`}
                  >
                    <Unlock className={`w-3.5 h-3.5 ${isDark ? "" : "text-blue-600"}`} />
                    <span>Mở trọn khóa ({coursePrice.toLocaleString("vi-VN")}đ)</span>
                  </button>
                )}
            </div>
          </div>
        ) : lessonError ? (
          <div
            className={`aspect-video flex flex-col items-center justify-center p-5 text-center space-y-3 ${
              isDark ? "text-white" : "bg-white text-slate-800"
            }`}
          >
            <Lock className={`w-9 h-9 ${isDark ? "text-blue-400" : "text-blue-600"}`} />
            <p className="text-xs sm:text-sm font-bold max-w-md">{lessonError}</p>
            {!uid && (
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Đăng nhập ngay
              </Link>
            )}
          </div>
        ) : activeLesson?.videoUrl ? (
          <DkCourseVideoPlayer
            courseId={course.id}
            lessonId={activeLesson.id}
            title={activeLesson.title}
            videoUrl={activeLesson.videoUrl}
            videoType={activeLesson.videoType}
            initialSeconds={watchedSecondsMap[activeLesson.id] || 0}
            knownDurationSeconds={activeDurationSec > 0 ? activeDurationSec : undefined}
            autoPlay={activeLesson.id === autoPlayLessonId}
            onDetectedDuration={handleDetectedDuration}
            onWatchProgress={handleWatchProgress}
            previewLimitSeconds={
              isWatchingSelectedInPreview
                ? activeLesson.previewLimitSeconds || selectedPreviewLimit
                : undefined
            }
            previewInitialConsumedSeconds={
              isWatchingSelectedInPreview ? selectedPreviewConsumed : 0
            }
            onPreviewTick={isWatchingSelectedInPreview ? handlePreviewTick : undefined}
            onPreviewLimitReached={
              isWatchingSelectedInPreview ? handlePreviewLimitReached : undefined
            }
          />
        ) : activeLesson?.materials && activeLesson.materials.length > 0 ? (
          <div
            className={`min-h-[280px] sm:aspect-video flex flex-col p-4 sm:p-6 overflow-y-auto ${
              isDark
                ? "bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white"
                : "bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/60 text-slate-900"
            }`}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200/20">
              <div className="min-w-0 space-y-1">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                    isDark
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                      : "bg-emerald-100 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Bài học Tài liệu PDF • {activeLesson.materials.length} tệp</span>
                </span>
                <h3 className="text-sm sm:text-lg font-black leading-snug break-words">
                  {activeLesson.title}
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4 flex-1 content-start">
              {activeLesson.materials.map((m, idx) => (
                <a
                  key={m.id || idx}
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    recordCourseMaterialOpened({
                      uid,
                      course,
                      lesson: selectedOutlineItem || activeLesson,
                      materialId: `${activeLesson.id}_${m.id || idx}`,
                    });
                    if (m.url && isPdfDocumentUrl(m.url, m.fileName || m.label)) {
                      e.preventDefault();
                      openDkPdfViewer({
                        url: m.url,
                        title: m.label || m.fileName || activeLesson.title,
                        fileName: m.fileName || m.label,
                      });
                    }
                  }}
                  className={`group px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                    isDark
                      ? "bg-white/10 hover:bg-white/15 border-white/15 text-white"
                      : "bg-white hover:bg-blue-50 border-slate-200 text-slate-800 shadow-2xs"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${
                        isDark ? "bg-blue-500/30 text-blue-200" : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="truncate">{m.label || m.fileName || `Tài liệu #${idx + 1}`}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-70 group-hover:opacity-100 shrink-0" />
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`aspect-video flex flex-col items-center justify-center gap-2 ${
              isDark ? "text-slate-400" : "bg-white text-slate-500"
            }`}
          >
            <Video className={`w-10 h-10 ${isDark ? "opacity-40" : "text-slate-300"}`} />
            <p className="text-xs font-bold px-4 text-center">
              {selectedOutlineItem
                ? "Video bài giảng chưa được cập nhật."
                : "Chọn một bài giảng bên dưới để học."}
            </p>
          </div>
        )}
      </div>
    );
  };

  const renderCourseOverview = () => (
    <div className="w-full max-w-6xl mx-auto overflow-x-hidden px-3 py-3 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 pb-24">
      {/* Compact Course Header (1.9.5 Classic Overview) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-3.5 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Link
            to="/student/courses"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tất cả khóa học</span>
          </Link>

          <div className="flex items-center gap-1.5 flex-wrap">
            {course.subject && (
              <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] sm:text-[11px] font-bold">
                {course.subject}
              </span>
            )}
            {course.gradeCategory && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] sm:text-[11px] font-bold">
                {course.gradeCategory}
              </span>
            )}
            {mode === "per_video" && (
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[10px] sm:text-[11px] font-black flex items-center gap-1">
                <Coins className="w-3 h-3" />
                <span>Khóa miễn phí • Trả phí từng video</span>
              </span>
            )}
            {Boolean(course.paidVideoPreviewEnabled) && mode !== "free" && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] sm:text-[11px] font-black flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>
                  Xem thử {formatPreviewDurationLabelVi(course.paidVideoPreviewSeconds || 180)} mọi video trả phí
                </span>
              </span>
            )}
            {mode === "free" && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] sm:text-[11px] font-black">
                Miễn phí 100%
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="text-base sm:text-2xl font-black text-slate-900 dark:text-white leading-snug break-words">
              {course.title}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              GV: <strong>{course.instructorName || "DkTEST Studio"}</strong> •{" "}
              {course.lessonCount || 0} video ({course.freeLessonCount || 0} Free) • Tổng{" "}
              <strong>
                {formatDurationClock(
                  totalDetectedCourseSec || course.totalDurationSeconds,
                  course.totalDurationMinutes
                )}
              </strong>{" "}
              • Hoàn thành{" "}
              <strong>
                {watchedIds.length}/{course.lessonCount || 0}
              </strong>{" "}
              bài
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-blue-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-blue-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>Hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareLink(null)}
              className="px-3.5 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/70 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              {copiedKey === "course" ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>{copiedKey === "course" ? "Đã sao chép" : "Chia sẻ khóa học"}</span>
            </button>

            {mode === "paid" && coursePrice > 0 && (
              <div>
                {access?.unlockedCourse ? (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã mở khóa trọn khóa</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!course.salesEnabled}
                    onClick={() =>
                      void openUnlockModal({
                        kind: "course",
                        priceVnd: coursePrice,
                        title: course.title,
                      })
                    }
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white text-xs font-black shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <Unlock className="w-4 h-4" />
                    <span>
                      {course.salesEnabled
                        ? `Mở khóa ${course.unlockFullPolicy === "unlock_all_videos" ? "FULL khóa" : "khóa học"} • ${coursePrice.toLocaleString("vi-VN")}đ`
                        : "Liên hệ Admin mở khóa"}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* In-Course Continue Learning Tracker & Detailed Study Analytics */}
      {courseStudyAnalytics && (
        <CourseStudyTrackerAndStats uid={uid} analytics={courseStudyAnalytics} />
      )}

      {/* Video Player Preview Stage & Active Lesson Summary (1.9.5 Classic Overview) */}
      <div className="scroll-mt-16 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        <div className="lg:col-span-8 min-w-0 w-full space-y-3 sm:space-y-4">
          {renderVideoPlayerStage("dark")}
        </div>

        <div className="lg:col-span-4 min-w-0 w-full space-y-3 sm:space-y-4">
          {selectedOutlineItem && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 flex-wrap">
                    <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                      Bài #{selectedOutlineItem.order + 1}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-blue-600" />
                      {formatDurationClock(
                        activeDurationSec,
                        selectedOutlineItem.durationMinutes || 0
                      )}
                    </span>
                    {selectedOutlineItem.videoHostLabel && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{selectedOutlineItem.videoHostLabel}</span>
                      </span>
                    )}
                  </div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                    {selectedOutlineItem.title}
                  </h2>
                </div>
              </div>

              {(activeLesson?.description || selectedOutlineItem.description) && (
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {activeLesson?.description || selectedOutlineItem.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectLessonAndPlay(selectedOutlineItem)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <ListVideo className="w-4 h-4" />
                  <span>Mở tab chi tiết</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleWatched(selectedOutlineItem.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    watchedIds.includes(selectedOutlineItem.id)
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {watchedIds.includes(selectedOutlineItem.id) ? "Đã hoàn thành" : "Đánh dấu đã học"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleShareLink(selectedOutlineItem)}
                  className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === `lesson_${selectedOutlineItem.id}` ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedKey === `lesson_${selectedOutlineItem.id}` ? "Đã chép link" : "Chia sẻ video"}
                  </span>
                </button>

                {selectedOutlineItem.linkedExamId &&
                  (() => {
                    const inlineExamAccess = computeCourseResourceAccess(
                      course,
                      selectedOutlineItem,
                      access,
                      "exam"
                    );
                    return inlineExamAccess.canAccess ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/exam/${selectedOutlineItem.linkedExamId}`)}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Làm đề luyện tập</span>
                      </button>
                    ) : (
                      <span
                        title={inlineExamAccess.lockReason}
                        className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold flex items-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{inlineExamAccess.lockReason || "Chưa mở bài thi"}</span>
                      </span>
                    );
                  })()}
              </div>

              {activeLesson?.materials && activeLesson.materials.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-black uppercase text-slate-400">
                    Tài liệu bài đang xem
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {activeLesson.materials.map((m) => (
                      <a
                        key={m.id}
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          if (m.url && isPdfDocumentUrl(m.url, m.fileName || m.label)) {
                            e.preventDefault();
                            openDkPdfViewer({
                              url: m.url,
                              title: m.label || m.fileName || activeLesson.title,
                              fileName: m.fileName || m.label,
                            });
                          }
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200/70 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-between gap-2"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span className="truncate">{m.label || m.fileName || "Tài liệu đính kèm"}</span>
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {mode !== "free" && uid && (
            <div className="bg-blue-50/70 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-800/60 p-3.5 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
                <Wallet className="w-4 h-4 text-blue-600" />
                <span>
                  Số dư Ví: <strong>{userBalance.toLocaleString("vi-VN")}đ</strong>
                </span>
              </div>
              <Link
                to="/student/wallet"
                className="font-black text-blue-700 dark:text-blue-400 hover:underline"
              >
                Nạp Ví →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Multi-Option Fast Purchase Optimization Bar (Full / All Videos / By Chapter / Custom Multi-Select) */}
      {course.salesEnabled &&
        (canUseBundlePurchase || (mode === "paid" && coursePrice > 0 && !access?.unlockedCourse)) && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-blue-200/80 dark:border-blue-800/70 p-3.5 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  <ShoppingBag className="w-4 h-4 text-blue-600" />
                  <span>Tùy chọn mở khóa nhanh cho học sinh</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lockedBuyableLessons.length > 0 ? (
                    <>
                      Còn <strong>{lockedBuyableLessons.length} video trả phí</strong> chưa mở • Tổng mua hết:{" "}
                      <strong className="text-blue-700 dark:text-blue-300">
                        {lockedBuyableTotalVnd.toLocaleString("vi-VN")}đ
                      </strong>{" "}
                      (tự động trừ các bài bạn đã mở hoặc miễn phí).
                    </>
                  ) : (
                    "Chọn gói mở khóa trọn khóa học để xem đầy đủ toàn bộ bài giảng và tài liệu."
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {mode === "paid" && coursePrice > 0 && !access?.unlockedCourse && (
                  <button
                    type="button"
                    onClick={() =>
                      void openUnlockModal({
                        kind: "course",
                        priceVnd: coursePrice,
                        title: course.title,
                      })
                    }
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>
                      Mua trọn khóa • {coursePrice.toLocaleString("vi-VN")}đ
                    </span>
                    {lockedBuyableTotalVnd > coursePrice && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white/20 text-[10px]">
                        Tiết kiệm {(lockedBuyableTotalVnd - coursePrice).toLocaleString("vi-VN")}đ
                      </span>
                    )}
                  </button>
                )}

                {canUseBundlePurchase && lockedBuyableLessons.length >= 1 && (
                  <button
                    type="button"
                    onClick={openAllRemainingBundleModal}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      Mua hết {lockedBuyableLessons.length} video •{" "}
                      {lockedBuyableTotalVnd.toLocaleString("vi-VN")}đ
                    </span>
                  </button>
                )}

                {canUseBundlePurchase && lockedBuyableLessons.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSelectPurchaseMode((prev) => {
                        if (prev) setSelectedBundleLessonIds([]);
                        return !prev;
                      });
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      isSelectPurchaseMode
                        ? "bg-amber-50 border-amber-400 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                        : "bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>
                      {isSelectPurchaseMode ? "Đang chọn nhiều video" : "Chọn nhiều video"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick Buy by Chapter Pills (compact on mobile: show 6 by default with expand toggle) */}
            {canUseBundlePurchase && chapterLockedBundles.length > 0 && (
              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11px] font-black uppercase tracking-wide text-slate-400">
                    Hoặc mua nhanh theo từng chương ({chapterLockedBundles.length}):
                  </div>
                  {chapterLockedBundles.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllChapterBundles((v) => !v)}
                      className="text-[11px] font-extrabold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      {showAllChapterBundles
                        ? "Thu gọn bớt"
                        : `Xem thêm ${chapterLockedBundles.length - 6} chương`}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  {(showAllChapterBundles
                    ? chapterLockedBundles
                    : chapterLockedBundles.slice(0, 6)
                  ).map(({ chapter, locked, totalVnd }) => (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => openChapterBundleModal(chapter, locked, totalVnd)}
                      className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-950 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200 text-[11px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer max-w-full"
                    >
                      <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <span className="max-w-[160px] sm:max-w-[200px] truncate">{chapter.title}</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 font-black shrink-0">
                        {locked.length} bài • {totalVnd.toLocaleString("vi-VN")}đ
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

      {/* Hierarchical Syllabus & Dedicated Document-Only Hub */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              {syllabusViewMode === "documents_only" ? (
                <FolderOpen className="w-5 h-5 text-emerald-600" />
              ) : (
                <Layers className="w-5 h-5 text-blue-600" />
              )}
              <span>
                {syllabusViewMode === "documents_only"
                  ? "Kho Tài liệu Khóa học"
                  : "Danh sách bài học"}
              </span>
            </h2>
            <span className="text-[11px] sm:text-xs font-bold text-slate-500">
              {course.lessonCount || 0} bài • {totalCourseMaterialsCount} tài liệu
            </span>
          </div>

          {/* Segmented View Switcher: Lộ trình Bài học | Chỉ xem Tài liệu (Không Video) */}
          <div className="inline-flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSyllabusViewMode("lessons")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                syllabusViewMode === "lessons"
                  ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              <ListVideo className="w-3.5 h-3.5" />
              <span>Bài giảng ({course.lessonCount || 0})</span>
            </button>
            <button
              type="button"
              onClick={() => setSyllabusViewMode("documents_only")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                syllabusViewMode === "documents_only"
                  ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-2xs"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Chỉ Tài liệu ({totalCourseMaterialsCount})</span>
            </button>
          </div>
        </div>

        {/* Mobile-Friendly Search + 1-Tap Expand/Collapse All Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={syllabusSearch}
              onChange={(e) => setSyllabusSearch(e.target.value)}
              placeholder={
                syllabusViewMode === "documents_only"
                  ? "Tìm nhanh tên tài liệu PDF, đề luyện, handover..."
                  : "Tìm nhanh phần, chương, chuyên đề hoặc tên bài..."
              }
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {syllabusSearch && (
              <button
                type="button"
                onClick={() => setSyllabusSearch("")}
                className="p-1 text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleToggleExpandAllSyllabus}
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-blue-600" />
            <span>{anySyllabusExpanded ? "Thu gọn tất cả" : "Mở rộng tất cả"}</span>
          </button>
        </div>

        {syllabusViewMode === "documents_only" ? (
          <div className="space-y-3">
            {courseDocumentGroups.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-2">
                <FileText className="w-9 h-9 text-slate-300 mx-auto" />
                <div className="text-sm font-extrabold text-slate-700 dark:text-slate-200">
                  {syllabusSearch
                    ? "Không tìm thấy tài liệu phù hợp với từ khóa."
                    : "Khóa học này chưa có tài liệu PDF đính kèm."}
                </div>
              </div>
            ) : (
              courseDocumentGroups.map((group) => {
                const isGroupExpanded =
                  Boolean(normalizedSyllabusSearch) || Boolean(expandedGroups[group.id]);
                return (
                  <div key={group.id} className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGroups((prev) => ({ ...prev, [group.id]: !isGroupExpanded }))
                      }
                      className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-between gap-2 shadow-xs transition-all cursor-pointer text-left"
                    >
                      <span className="line-clamp-2">{group.title}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded-full">
                          {group.totalDocs} tài liệu
                        </span>
                        {isGroupExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    </button>

                    {isGroupExpanded && (
                      <div className="space-y-2.5 pl-0 sm:pl-3">
                        {group.chapters.map((ch) => {
                          const isChapExpanded =
                            Boolean(normalizedSyllabusSearch) || Boolean(expandedChapters[ch.id]);
                          return (
                            <div
                              key={ch.id}
                              className="rounded-xl sm:rounded-2xl border border-emerald-200/80 dark:border-emerald-800/60 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedChapters((prev) => ({
                                    ...prev,
                                    [ch.id]: !isChapExpanded,
                                  }))
                                }
                                className="w-full px-3.5 sm:px-4 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/35 hover:bg-emerald-100/70 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
                              >
                                <span className="font-black text-xs sm:text-sm uppercase text-emerald-950 dark:text-emerald-100 line-clamp-2">
                                  {ch.title}
                                </span>
                                <span className="flex items-center gap-1.5 shrink-0 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                  <span>{ch.docs.length} tệp</span>
                                  {isChapExpanded ? (
                                    <ChevronUp className="w-4 h-4" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4" />
                                  )}
                                </span>
                              </button>

                              {isChapExpanded && (
                                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                  {ch.docs.map((docItem) => {
                                    const isOpening = openingMaterialId === docItem.id;
                                    const parentOutline = (course.lessonOutline || []).find(
                                      (l) => l.id === docItem.lessonId
                                    );
                                    return (
                                      <div
                                        key={`${docItem.id}_${docItem.label}`}
                                        className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                                      >
                                        <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                                          <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                                            <FileText className="w-3.5 h-3.5" />
                                          </div>
                                          <div className="min-w-0 flex-1">
                                            <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white break-words">
                                              {docItem.label}
                                            </div>
                                            <div className="text-[10px] sm:text-[11px] text-slate-400 truncate mt-0.5">
                                              {docItem.topicTitle}
                                            </div>
                                          </div>
                                        </div>

                                        {docItem.canAccess ? (
                                          <button
                                            type="button"
                                            disabled={isOpening}
                                            onClick={() =>
                                              void handleOpenMaterial(
                                                docItem.id,
                                                docItem.lessonId,
                                                docItem.label
                                              )
                                            }
                                            className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer shadow-2xs"
                                          >
                                            <ExternalLink className="w-3 h-3" />
                                            <span>{isOpening ? "Đang mở..." : "Xem PDF"}</span>
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (parentOutline) {
                                                const st = computeLessonAccessState(
                                                  course,
                                                  parentOutline,
                                                  access
                                                );
                                                if (st.canBuySingle && course.salesEnabled) {
                                                  void openUnlockModal({
                                                    kind: "lesson",
                                                    lesson: parentOutline,
                                                    priceVnd: st.effectiveSinglePriceVnd,
                                                    title: parentOutline.title,
                                                  });
                                                  return;
                                                }
                                              }
                                              if (
                                                mode === "paid" &&
                                                coursePrice > 0 &&
                                                course.salesEnabled
                                              ) {
                                                void openUnlockModal({
                                                  kind: "course",
                                                  priceVnd: coursePrice,
                                                  title: course.title,
                                                });
                                              }
                                            }}
                                            className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                                          >
                                            <Lock className="w-3 h-3" />
                                            <span>{docItem.lockReason || "Mở khóa"}</span>
                                          </button>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
        <div className="space-y-3">
          {filteredHierarchyGroups.length === 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs font-bold text-slate-400">
              Không tìm thấy bài học hoặc chương nào phù hợp với &ldquo;{syllabusSearch}&rdquo;.
            </div>
          )}
          {filteredHierarchyGroups.map((group) => {
            const isGroupExpanded =
              Boolean(normalizedSyllabusSearch) || Boolean(expandedGroups[group.id]);
            return (
              <div key={group.id} className="space-y-2">
                {/* Level 1: Bold Full-Width Section/Subject Header Bar */}
                <button
                  type="button"
                  onClick={() =>
                    setExpandedGroups((prev) => ({ ...prev, [group.id]: !isGroupExpanded }))
                  }
                  className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 active:scale-[0.995] text-white font-black text-xs sm:text-sm uppercase tracking-wide flex items-center justify-between gap-3 shadow-xs transition-all cursor-pointer text-left"
                >
                  <span className="line-clamp-2 leading-snug">{group.title}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline-flex text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
                      {group.chapters.length} mục
                    </span>
                    <span className="text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                      {group.totalLessons} bài
                    </span>
                    {isGroupExpanded ? (
                      <ChevronUp className="w-4 h-4 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0" />
                    )}
                  </div>
                </button>

                {isGroupExpanded && (
                  <div className="space-y-2 pl-2 sm:pl-4">
                    {group.chapters.map((chapter) => {
                      const isChapExpanded =
                        Boolean(normalizedSyllabusSearch) || Boolean(expandedChapters[chapter.id]);
                      const chapterLocked = canUseBundlePurchase
                        ? getChapterLockedStats(chapter)
                        : { locked: [], totalVnd: 0 };
                      const isSingleTopicChapter = chapter.topics.length === 1;
                      return (
                        <div
                          key={chapter.id}
                          className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-2xs"
                        >
                          {/* Level 2: Clean Soft-Tinted Chapter Bar */}
                          <div className="px-3.5 sm:px-4 py-2.5 bg-blue-50/85 dark:bg-blue-950/40 hover:bg-blue-100/75 dark:hover:bg-blue-950/60 flex items-center justify-between gap-2 transition-colors">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedChapters((prev) => ({
                                  ...prev,
                                  [chapter.id]: !isChapExpanded,
                                }))
                              }
                              className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer py-0.5"
                            >
                              <span className="font-extrabold text-xs sm:text-[13px] uppercase text-slate-900 dark:text-blue-100 leading-snug">
                                {chapter.title}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0 text-[11px] font-bold text-blue-700 dark:text-blue-300">
                                <span className="whitespace-nowrap">
                                  ({chapter.topics.length > 1 ? `${chapter.topics.length} chủ đề • ` : ""}
                                  {chapter.lessonCount} bài)
                                </span>
                                {isChapExpanded ? (
                                  <ChevronUp className="w-4 h-4 shrink-0" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 shrink-0" />
                                )}
                              </div>
                            </button>
                            {chapterLocked.locked.length > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openChapterBundleModal(
                                    chapter,
                                    chapterLocked.locked,
                                    chapterLocked.totalVnd
                                  );
                                }}
                                title={`Mua trọn chương (${chapterLocked.locked.length} video • ${chapterLocked.totalVnd.toLocaleString("vi-VN")}đ)`}
                                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] sm:text-[11px] font-black flex items-center gap-1 shadow-2xs shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                              >
                                <ShoppingBag className="w-3 h-3 shrink-0" />
                                <span className="hidden sm:inline">Mua chương •</span>
                                <span>{chapterLocked.totalVnd.toLocaleString("vi-VN")}đ</span>
                              </button>
                            )}
                          </div>

                          {/* Level 3: Clean Flat Divided Topic Rows (zero clunky nested boxes) */}
                          {isChapExpanded && (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                              {chapter.topics.map((topic) => {
                                const isTopicExpanded =
                                  Boolean(normalizedSyllabusSearch) ||
                                  isSingleTopicChapter ||
                                  Boolean(expandedTopics[topic.id]);
                                const activeTopicTab = topicTabs[topic.id] || "videos";
                                const topicLocked = canUseBundlePurchase
                                  ? getTopicLockedStats(topic)
                                  : { locked: [], totalVnd: 0 };

                                return (
                                  <div key={topic.id}>
                                    {!isSingleTopicChapter && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedTopics((prev) => ({
                                            ...prev,
                                            [topic.id]: !isTopicExpanded,
                                          }))
                                        }
                                        className={`w-full px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                                          isTopicExpanded
                                            ? "bg-blue-50/45 dark:bg-blue-950/20"
                                            : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                        }`}
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                          <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                          <span className="font-bold text-xs sm:text-[13px] text-slate-800 dark:text-slate-100 line-clamp-2 sm:truncate">
                                            {topic.title}
                                          </span>
                                        </div>

                                        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
                                          <div className="flex items-center gap-2 text-[11px] font-bold text-blue-600 dark:text-blue-400">
                                            <span className="flex items-center gap-0.5" title="Số video">
                                              <span>{topic.videoCount}</span>
                                              <Video className="w-3.5 h-3.5" />
                                            </span>
                                            {topic.materialsCount > 0 && (
                                              <span className="flex items-center gap-0.5" title="Số tài liệu">
                                                <span>{topic.materialsCount}</span>
                                                <FileText className="w-3.5 h-3.5" />
                                              </span>
                                            )}
                                            {topic.examsCount > 0 && (
                                              <span className="flex items-center gap-0.5" title="Số bài kiểm tra">
                                                <span>{topic.examsCount}</span>
                                                <ClipboardCheck className="w-3.5 h-3.5" />
                                              </span>
                                            )}
                                          </div>

                                          <div className="hidden sm:flex items-center gap-1.5 w-24">
                                            <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                              <div
                                                className="h-full rounded-full bg-blue-600 transition-all"
                                                style={{ width: `${topic.progressPct}%` }}
                                              />
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-500 w-7 text-right">
                                              {topic.progressPct}%
                                            </span>
                                          </div>

                                          {isTopicExpanded ? (
                                            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                                          ) : (
                                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                                          )}
                                        </div>
                                      </button>
                                    )}

                                    {isTopicExpanded && (
                                      <div className="border-t border-slate-100 dark:border-slate-800 px-3 sm:px-4 py-2.5 sm:py-3 bg-slate-50/70 dark:bg-slate-950/35 space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex flex-wrap items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setTopicTabs((prev) => ({ ...prev, [topic.id]: "videos" }))
                                              }
                                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                                activeTopicTab === "videos"
                                                  ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs border border-blue-200 dark:border-blue-800"
                                                  : "text-slate-500 hover:text-slate-800"
                                              }`}
                                            >
                                              <Video className="w-3.5 h-3.5 text-blue-600" />
                                              <span>Videos ({topic.videoCount})</span>
                                            </button>

                                            <button
                                              type="button"
                                              onClick={() =>
                                                setTopicTabs((prev) => ({ ...prev, [topic.id]: "materials" }))
                                              }
                                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                                activeTopicTab === "materials"
                                                  ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs border border-blue-200 dark:border-blue-800"
                                                  : "text-slate-500 hover:text-slate-800"
                                              }`}
                                            >
                                              <FileText className="w-3.5 h-3.5 text-blue-600" />
                                              <span>Tài liệu ({topic.materialsCount})</span>
                                            </button>

                                            {topic.examsCount > 0 && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setTopicTabs((prev) => ({ ...prev, [topic.id]: "exams" }))
                                                }
                                                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                                  activeTopicTab === "exams"
                                                    ? "bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 shadow-xs border border-blue-200 dark:border-blue-800"
                                                    : "text-slate-500 hover:text-slate-800"
                                                }`}
                                              >
                                                <ClipboardCheck className="w-3.5 h-3.5 text-blue-600" />
                                                <span>Bài kiểm tra ({topic.examsCount})</span>
                                              </button>
                                            )}
                                          </div>

                                          {topicLocked.locked.length >= 2 && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                openTopicBundleModal(
                                                  chapter.id,
                                                  topic,
                                                  topicLocked.locked,
                                                  topicLocked.totalVnd
                                                );
                                              }}
                                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-black flex items-center gap-1 shrink-0 cursor-pointer"
                                            >
                                              <ShoppingBag className="w-3 h-3" />
                                              <span>
                                                Mua chuyên đề ({topicLocked.locked.length} bài •{" "}
                                                {topicLocked.totalVnd.toLocaleString("vi-VN")}đ)
                                              </span>
                                            </button>
                                          )}
                                        </div>

                                        {activeTopicTab === "videos" && (
                                          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                                            {topic.lessons.map((lesson) => {
                                              const st = computeLessonAccessState(course, lesson, access);
                                              const isPlaying = selectedOutlineItem?.id === lesson.id;
                                              const isDone = watchedIds.includes(lesson.id);
                                              const isDocOnlyLesson = lesson.videoHostLabel === "Tài liệu PDF";
                                              const lessonDur = detectedDurationMap[lesson.id] || lesson.durationSeconds;

                                              return (
                                                <div
                                                  key={lesson.id}
                                                  className={`p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                                                    isPlaying ? "bg-blue-50/70 dark:bg-blue-950/30" : ""
                                                  }`}
                                                >
                                                  <div
                                                    onClick={() => {
                                                      if (isSelectPurchaseMode && !st.canWatch && st.canBuySingle && course.salesEnabled) {
                                                        toggleSelectLessonForBundle(lesson.id);
                                                        return;
                                                      }
                                                      if (st.canWatch || !(st.canBuySingle && course.salesEnabled)) {
                                                        handleSelectLessonAndPlay(lesson, topic.id);
                                                      }
                                                    }}
                                                    className={`flex items-start sm:items-center gap-2 min-w-0 flex-1 ${
                                                      (isSelectPurchaseMode && !st.canWatch && st.canBuySingle && course.salesEnabled) ||
                                                      st.canWatch ||
                                                      !(st.canBuySingle && course.salesEnabled)
                                                        ? "cursor-pointer"
                                                        : ""
                                                    }`}
                                                  >
                                                    {isSelectPurchaseMode && !st.canWatch && st.canBuySingle && course.salesEnabled ? (
                                                      <div className="shrink-0 mt-0.5 sm:mt-0 text-blue-600">
                                                        {selectedBundleLessonIds.includes(lesson.id) ? (
                                                          <CheckSquare className="w-5 h-5 text-blue-600" />
                                                        ) : (
                                                          <Square className="w-5 h-5 text-slate-400" />
                                                        )}
                                                      </div>
                                                    ) : (
                                                      <div
                                                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${
                                                          st.canWatch
                                                            ? isDone
                                                              ? "bg-emerald-500 text-white"
                                                              : isDocOnlyLesson
                                                              ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                                                              : "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
                                                            : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                                                        }`}
                                                      >
                                                        {st.canWatch ? (
                                                          isDone ? (
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                          ) : isDocOnlyLesson ? (
                                                            <FileText className="w-3.5 h-3.5" />
                                                          ) : (
                                                            <Video className="w-3.5 h-3.5" />
                                                          )
                                                        ) : (
                                                          <Lock className="w-3.5 h-3.5" />
                                                        )}
                                                      </div>
                                                    )}

                                                    <div className="min-w-0 flex-1">
                                                      <div className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white break-words">
                                                        {lesson.title}
                                                      </div>
                                                      <div className="flex items-center gap-2 flex-wrap text-[10px] text-slate-500 mt-0.5">
                                                        <span>
                                                          {isDocOnlyLesson
                                                            ? `Tài liệu PDF (${lesson.materialsCount || 1} tệp)`
                                                            : lessonDur > 0 || (lesson.durationMinutes || 0) > 0
                                                            ? formatDurationClock(lessonDur, lesson.durationMinutes || 0)
                                                            : (watchedSecondsMap[lesson.id] || 0) > 0
                                                            ? `Đã học ${formatDurationClock(watchedSecondsMap[lesson.id], 0)}`
                                                            : "Video bài giảng"}
                                                        </span>
                                                        {st.isFree && (
                                                          <span className="text-emerald-600 dark:text-emerald-400 font-black">
                                                            • {isDocOnlyLesson ? "Tài liệu miễn phí" : "Học thử miễn phí"}
                                                          </span>
                                                        )}
                                                        {!st.isFree && (st.unlockedByCourse || st.unlockedByLesson) && (
                                                          <span className="text-blue-600 dark:text-blue-400 font-black">
                                                            • Đã mở khóa
                                                          </span>
                                                        )}
                                                        {!st.canWatch && (
                                                          <span className="text-indigo-600 dark:text-indigo-400 font-black">
                                                            • Video trả phí
                                                            {st.canBuySingle && st.effectiveSinglePriceVnd > 0
                                                              ? `: ${st.effectiveSinglePriceVnd.toLocaleString("vi-VN")}đ`
                                                              : ""}
                                                          </span>
                                                        )}
                                                      </div>
                                                    </div>
                                                  </div>

                                                  <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                                                    <button
                                                      type="button"
                                                      onClick={() => void handleShareLink(lesson)}
                                                      title="Chia sẻ link video này"
                                                      className="p-1.5 rounded-full text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
                                                    >
                                                      {copiedKey === `lesson_${lesson.id}` ? (
                                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                      ) : (
                                                        <Share2 className="w-3.5 h-3.5" />
                                                      )}
                                                    </button>

                                                    {st.canWatch ? (
                                                      <button
                                                        type="button"
                                                        onClick={() => handleSelectLessonAndPlay(lesson, topic.id)}
                                                        className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                                          isPlaying
                                                            ? "bg-blue-600 text-white shadow-xs"
                                                            : "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                                        }`}
                                                      >
                                                        {isDocOnlyLesson ? (
                                                          <FileText className="w-3 h-3" />
                                                        ) : (
                                                          <Play className="w-3 h-3 fill-current" />
                                                        )}
                                                        <span>{isDocOnlyLesson ? "Xem Tài liệu" : "Xem Video"}</span>
                                                      </button>
                                                    ) : st.canBuySingle && course.salesEnabled ? (
                                                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                        {st.canPreviewPaidVideo &&
                                                          !previewExpiredIds[lesson.id] &&
                                                          (previewConsumedMap[lesson.id] || 0) <
                                                            st.previewLimitSeconds && (
                                                            <button
                                                              type="button"
                                                              onClick={() =>
                                                                handleSelectLessonAndPlay(lesson, topic.id)
                                                              }
                                                              className="px-2.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                                                              title={`Xem thử miễn phí ${formatPreviewDurationLabelVi(st.previewLimitSeconds)}`}
                                                            >
                                                              <Play className="w-3 h-3 fill-current" />
                                                              <span>
                                                                {(previewConsumedMap[lesson.id] || 0) > 0
                                                                  ? `Thử (${formatPreviewCountdown(
                                                                      st.previewLimitSeconds -
                                                                        (previewConsumedMap[lesson.id] || 0)
                                                                    )})`
                                                                  : `Xem thử ${formatPreviewDurationLabelVi(
                                                                      st.previewLimitSeconds
                                                                    )}`}
                                                              </span>
                                                            </button>
                                                          )}
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            void openUnlockModal({
                                                              kind: "lesson",
                                                              lesson,
                                                              priceVnd: st.effectiveSinglePriceVnd,
                                                              title: lesson.title,
                                                            })
                                                          }
                                                          className="px-3 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                        >
                                                          <Lock className="w-3 h-3" />
                                                          <span>
                                                            Mở khóa{" "}
                                                            {st.effectiveSinglePriceVnd > 0
                                                              ? `${st.effectiveSinglePriceVnd.toLocaleString("vi-VN")}đ`
                                                              : ""}
                                                          </span>
                                                        </button>
                                                      </div>
                                                    ) : (
                                                      <button
                                                        type="button"
                                                        onClick={() => handleSelectLessonAndPlay(lesson, topic.id)}
                                                        className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer border ${
                                                          st.canPreviewPaidVideo &&
                                                          !previewExpiredIds[lesson.id] &&
                                                          (previewConsumedMap[lesson.id] || 0) <
                                                            st.previewLimitSeconds
                                                            ? "bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700"
                                                            : "bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800"
                                                        }`}
                                                      >
                                                        {st.canPreviewPaidVideo &&
                                                        !previewExpiredIds[lesson.id] &&
                                                        (previewConsumedMap[lesson.id] || 0) <
                                                          st.previewLimitSeconds ? (
                                                          <>
                                                            <Play className="w-3 h-3 fill-current" />
                                                            <span>
                                                              Xem thử{" "}
                                                              {formatPreviewDurationLabelVi(
                                                                st.previewLimitSeconds
                                                              )}
                                                            </span>
                                                          </>
                                                        ) : (
                                                          <>
                                                            <Lock className="w-3 h-3" />
                                                            <span>Chưa mở</span>
                                                          </>
                                                        )}
                                                      </button>
                                                    )}
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}

                                        {activeTopicTab === "materials" && (
                                          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                                            {topic.materials.length === 0 ? (
                                              <div className="p-4 text-center text-xs text-slate-400">
                                                Chưa có tài liệu đính kèm trong chuyên đề này.
                                              </div>
                                            ) : (
                                              topic.materials.map((mat) => {
                                                const parentLesson = topic.lessons.find(
                                                  (l) => l.id === mat.lessonId
                                                );
                                                return (
                                                  <div
                                                    key={mat.id}
                                                    className="p-2.5 sm:px-3.5 flex items-center justify-between gap-2"
                                                  >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                                                      <div className="min-w-0">
                                                        <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                                          {mat.label}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 truncate">
                                                          Thuộc: {mat.lessonTitle}
                                                        </div>
                                                      </div>
                                                    </div>

                                                    {mat.canAccess ? (
                                                      <button
                                                        type="button"
                                                        disabled={openingMaterialId === mat.id}
                                                        onClick={() =>
                                                          void handleOpenMaterial(
                                                            mat.id,
                                                            mat.lessonId,
                                                            mat.label
                                                          )
                                                        }
                                                        className="px-3 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
                                                      >
                                                        {openingMaterialId === mat.id
                                                          ? "Đang mở..."
                                                          : "Mở tài liệu"}
                                                      </button>
                                                    ) : (
                                                      <span
                                                        title={mat.lockReason}
                                                        className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold flex items-center gap-1 shrink-0"
                                                      >
                                                        <Lock className="w-3 h-3" />
                                                        <span>{mat.lockReason || "Mở video để tải"}</span>
                                                      </span>
                                                    )}
                                                  </div>
                                                );
                                              })
                                            )}
                                          </div>
                                        )}

                                        {activeTopicTab === "exams" && (
                                          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
                                            {topic.exams.map((ex) => (
                                              <div
                                                key={ex.id}
                                                className="p-2.5 sm:px-3.5 flex items-center justify-between gap-2"
                                              >
                                                <div className="flex items-center gap-2 min-w-0">
                                                  <ClipboardCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                                                  <div className="min-w-0">
                                                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                                      {ex.title}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 truncate">
                                                      Gắn với: {ex.lessonTitle}
                                                    </div>
                                                  </div>
                                                </div>

                                                {ex.canAccess ? (
                                                  <button
                                                    type="button"
                                                    onClick={() => navigate(`/exam/${ex.linkedExamId}`)}
                                                    className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold shrink-0 cursor-pointer"
                                                  >
                                                    Làm đề →
                                                  </button>
                                                ) : (
                                                  <span
                                                    title={ex.lockReason}
                                                    className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold flex items-center gap-1 shrink-0"
                                                  >
                                                    <Lock className="w-3 h-3" />
                                                    <span>{ex.lockReason || "Mở khóa bài học"}</span>
                                                  </span>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>

      {course.description && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-2 shadow-xs">
          <h3 className="text-sm font-black text-slate-900 dark:text-white">Giới thiệu khóa học</h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {course.description}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      {!isTheaterMode ? (
        renderCourseOverview()
      ) : (
        <div className="flex-1 flex flex-col min-h-0 h-full bg-slate-50 text-slate-900">
          {/* Top Course Theater Header Bar (Bright White DKTEST Theme) */}
          <header className="h-14 sm:h-16 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0 z-30 shadow-2xs">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {/* Mobile Curriculum Button ("Bài học") */}
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            className="lg:hidden px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer active:scale-95 transition-all"
          >
            <ListVideo className="w-4 h-4" />
            <span>Bài học</span>
          </button>

          {/* Desktop Expand Sidebar Button when collapsed */}
          {isSidebarCollapsed && (
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(false)}
              className="hidden lg:inline-flex px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-extrabold items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
              title="Mở danh sách bài học"
            >
              <PanelLeftOpen className="w-4 h-4" />
              <span>Bài học</span>
            </button>
          )}

          <div className="min-w-0 flex items-center gap-2">
            <h1 className="text-xs sm:text-sm md:text-base font-black text-slate-900 uppercase tracking-tight truncate">
              {course.title}
            </h1>
            {course.subject && (
              <span className="hidden md:inline-flex px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-bold shrink-0">
                {course.subject}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Quick Wallet / Course Unlock CTA for paid courses */}
          {mode !== "free" && uid && (
            <Link
              to="/student/wallet"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700"
              title="Số dư Ví DkTEST"
            >
              <Wallet className="w-3.5 h-3.5 text-blue-600" />
              <span>{userBalance.toLocaleString("vi-VN")}đ</span>
            </Link>
          )}

          {mode === "paid" && coursePrice > 0 && !access?.unlockedCourse && course.salesEnabled && (
            <button
              type="button"
              onClick={() =>
                void openUnlockModal({
                  kind: "course",
                  priceVnd: coursePrice,
                  title: course.title,
                })
              }
              className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Mở trọn khóa • {coursePrice.toLocaleString("vi-VN")}đ</span>
            </button>
          )}

          {canUseBundlePurchase &&
            lockedBuyableLessons.length >= 1 &&
            !(mode === "paid" && coursePrice > 0 && !access?.unlockedCourse) && (
              <button
                type="button"
                onClick={openAllRemainingBundleModal}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  Mua hết {lockedBuyableLessons.length} video •{" "}
                  {lockedBuyableTotalVnd.toLocaleString("vi-VN")}đ
                </span>
              </button>
            )}

          <button
            type="button"
            onClick={() => setShowGuideModal(true)}
            aria-label="Hướng dẫn học khóa học"
            title="Hướng dẫn thao tác"
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Hướng dẫn</span>
          </button>

          <button
            type="button"
            onClick={handleExitTheater}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Đóng</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace: Collapsible Left Curriculum Sidebar + Right Video & Tabs Stage */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop Left Sidebar ("Danh sách bài học" + "Thu gọn") */}
        {!isSidebarCollapsed && (
          <aside className="hidden lg:flex w-80 xl:w-[340px] bg-white border-r border-slate-200 flex-col shrink-0 min-h-0">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
              <span className="text-sm font-black text-slate-900">Danh sách bài học</span>
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(true)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
                <span>Thu gọn</span>
              </button>
            </div>

            {/* Progress Summary Strip */}
            <div className="px-4 py-2.5 bg-slate-50/70 border-b border-slate-100 space-y-1.5 shrink-0">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span>
                  Hoàn thành{" "}
                  <strong className="text-blue-700">
                    {watchedIds.length}/{totalLessonCount}
                  </strong>{" "}
                  bài
                </span>
                <span className="text-slate-500">
                  {formatDurationClock(
                    totalDetectedCourseSec || course.totalDurationSeconds,
                    course.totalDurationMinutes
                  )}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${overallProgressPct}%` }}
                />
              </div>
            </div>

            {/* Scrollable Curriculum Tree */}
            <div className="flex-1 overflow-y-auto p-3">{renderCurriculumTree()}</div>
          </aside>
        )}

        {/* Mobile Curriculum Slide-Over Drawer */}
        {isMobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex animate-in fade-in duration-150">
            <div
              className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
              onClick={() => setIsMobileDrawerOpen(false)}
            />
            <aside className="relative z-10 w-[88vw] max-w-sm bg-white h-full border-r border-slate-200 shadow-2xl flex flex-col">
              <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
                <div>
                  <div className="text-sm font-black text-slate-900">Danh sách bài học</div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    Hoàn thành {watchedIds.length}/{totalLessonCount} bài ({overallProgressPct}%)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  aria-label="Đóng danh sách bài học"
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {mode === "paid" && coursePrice > 0 && !access?.unlockedCourse && course.salesEnabled && (
                <div className="p-3 border-b border-slate-100 bg-blue-50/50">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      void openUnlockModal({
                        kind: "course",
                        priceVnd: coursePrice,
                        title: course.title,
                      });
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Mở trọn khóa • {coursePrice.toLocaleString("vi-VN")}đ</span>
                  </button>
                </div>
              )}

              {canUseBundlePurchase &&
                lockedBuyableLessons.length >= 1 &&
                !(mode === "paid" && coursePrice > 0 && !access?.unlockedCourse) && (
                  <div className="p-3 border-b border-slate-100 bg-indigo-50/60">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileDrawerOpen(false);
                        openAllRemainingBundleModal();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        Mua hết {lockedBuyableLessons.length} video •{" "}
                        {lockedBuyableTotalVnd.toLocaleString("vi-VN")}đ
                      </span>
                    </button>
                  </div>
                )}

              <div className="flex-1 overflow-y-auto p-3">{renderCurriculumTree()}</div>
            </aside>
          </div>
        )}

        {/* Right Main Content Pane */}
        <div ref={mainScrollRef} className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-50/70">
          <div className="max-w-5xl mx-auto p-3 sm:p-5 lg:p-6 space-y-4 pb-12">
            {/* Active Topic Title & Playing Lesson Subtitle */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
              <div className="min-w-0 space-y-1">
                <h2 className="text-base sm:text-xl font-black text-slate-900 uppercase tracking-tight leading-snug break-words">
                  {activeTopic?.title || selectedOutlineItem?.title || course.title}
                </h2>
                {selectedOutlineItem && (() => {
                  const liveWatchedSec = Math.max(
                    watchedSecondsMap[selectedOutlineItem.id] || 0,
                    liveActiveWatchTimer?.lessonId === selectedOutlineItem.id
                      ? liveActiveWatchTimer.seconds
                      : 0
                  );
                  return (
                  <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 font-medium">
                    <span className="text-slate-700 font-semibold">{selectedOutlineItem.title}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      {activeDurationSec > 0
                        ? formatDurationClock(
                            activeDurationSec,
                            selectedOutlineItem.durationMinutes || 0
                          )
                        : liveWatchedSec > 0
                        ? `Đã học ${formatDurationClock(liveWatchedSec, 0)}`
                        : "Bài giảng Video"}
                    </span>
                    {activeDurationSec > 0 && liveWatchedSec > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold tabular-nums">
                        <span>
                          Đã học {formatDurationClock(liveWatchedSec, 0)}
                        </span>
                      </span>
                    )}
                    {selectedOutlineItem.videoHostLabel && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        <ShieldCheck className="w-3 h-3" />
                        <span>{selectedOutlineItem.videoHostLabel}</span>
                      </span>
                    )}
                  </div>
                  );
                })()}
              </div>

              {selectedOutlineItem && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleWatched(selectedOutlineItem.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      watchedIds.includes(selectedOutlineItem.id)
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-2xs"
                        : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {watchedIds.includes(selectedOutlineItem.id)
                        ? "Đã hoàn thành"
                        : "Đánh dấu đã học"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleShareLink(selectedOutlineItem)}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 hover:border-blue-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Chia sẻ video bài giảng"
                  >
                    {copiedKey === `lesson_${selectedOutlineItem.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {copiedKey === `lesson_${selectedOutlineItem.id}` ? "Đã chép" : "Chia sẻ"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Video Player Stage */}
            {renderVideoPlayerStage("light")}

            {/* Active Paid-Video Preview Upgrade Banner */}
            {isWatchingSelectedInPreview && selectedOutlineItem && selectedAccessState && (
              <div className="rounded-2xl border border-amber-300 bg-gradient-to-r from-amber-50 via-orange-50/70 to-amber-50 px-3.5 sm:px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 text-xs">
                    <div className="font-black text-amber-950 flex items-center gap-1.5 flex-wrap">
                      <span>Chế độ Xem thử miễn phí</span>
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-200/80 text-amber-950 font-mono text-[11px] tabular-nums">
                        Còn {formatPreviewCountdown(Math.max(0, selectedPreviewLimit - selectedPreviewConsumed))} /{" "}
                        {formatPreviewCountdown(selectedPreviewLimit)}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900/80">
                      Hết thời gian xem thử hệ thống sẽ tự khóa video. Mở khóa ngay để xem trọn vẹn bài giảng &amp; tải tài liệu PDF.
                    </p>
                  </div>
                </div>
                {selectedAccessState.canBuySingle && course.salesEnabled ? (
                  <button
                    type="button"
                    onClick={() =>
                      void openUnlockModal({
                        kind: "lesson",
                        lesson: selectedOutlineItem,
                        priceVnd: selectedAccessState.effectiveSinglePriceVnd,
                        title: selectedOutlineItem.title,
                      })
                    }
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>
                      Mở khóa video •{" "}
                      {selectedAccessState.effectiveSinglePriceVnd.toLocaleString("vi-VN")}đ
                    </span>
                  </button>
                ) : mode === "paid" && coursePrice > 0 && course.salesEnabled ? (
                  <button
                    type="button"
                    onClick={() =>
                      void openUnlockModal({
                        kind: "course",
                        priceVnd: coursePrice,
                        title: course.title,
                      })
                    }
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Mở trọn khóa ({coursePrice.toLocaleString("vi-VN")}đ)</span>
                  </button>
                ) : null}
              </div>
            )}

            {/* 3 Segmented Tabs Below Video Player: Video (N) | Tài liệu (M) | Bài kiểm tra (K) */}
            <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setActiveContentTab("videos")}
                className={`py-2.5 px-2 sm:px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeContentTab === "videos"
                    ? "bg-blue-600 text-white font-extrabold shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-bold"
                }`}
              >
                <Video className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                <span>Video</span>
                <span
                  className={`text-[11px] font-black px-1.5 py-0.2 rounded-full ${
                    activeContentTab === "videos"
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-blue-700"
                  }`}
                >
                  ({activeTopicLessons.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveContentTab("materials")}
                className={`py-2.5 px-2 sm:px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeContentTab === "materials"
                    ? "bg-blue-600 text-white font-extrabold shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-bold"
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                <span>Tài liệu</span>
                <span
                  className={`text-[11px] font-black px-1.5 py-0.2 rounded-full ${
                    activeContentTab === "materials"
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-blue-700"
                  }`}
                >
                  ({activeTopicMaterials.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveContentTab("exams")}
                className={`py-2.5 px-2 sm:px-4 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeContentTab === "exams"
                    ? "bg-blue-600 text-white font-extrabold shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-bold"
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                <span className="truncate">Bài kiểm tra</span>
                <span
                  className={`text-[11px] font-black px-1.5 py-0.2 rounded-full ${
                    activeContentTab === "exams"
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-blue-700"
                  }`}
                >
                  ({activeTopicExams.length})
                </span>
              </button>
            </div>

            {/* Active Tab List */}
            <div className="space-y-2.5">
              {activeContentTab === "videos" && (
                <>
                  {activeTopicLessons.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500 font-semibold">
                      Chủ đề này chưa có video bài giảng.
                    </div>
                  ) : (
                    activeTopicLessons.map((lesson) => {
                      const st = computeLessonAccessState(course, lesson, access);
                      const isPlaying = selectedOutlineItem?.id === lesson.id;
                      const isDone = watchedIds.includes(lesson.id);
                      const lessonDur = detectedDurationMap[lesson.id] || lesson.durationSeconds;

                      return (
                        <div
                          key={lesson.id}
                          className={`rounded-2xl border px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 transition-all ${
                            isPlaying
                              ? "bg-blue-50/70 border-blue-500 ring-1 ring-blue-500/20 shadow-xs"
                              : "bg-white border-slate-200 hover:border-blue-300"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                st.canWatch
                                  ? isPlaying
                                    ? "bg-blue-600 text-white"
                                    : isDone
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-blue-50 text-blue-600"
                                  : "bg-slate-100 text-slate-400"
                              }`}
                            >
                              {st.canWatch ? (
                                isDone && !isPlaying ? (
                                  <CheckCircle2 className="w-4 h-4" />
                                ) : (
                                  <Video className="w-4 h-4" />
                                )
                              ) : (
                                <Lock className="w-4 h-4" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 sm:truncate">
                                {lesson.title}
                              </div>
                              <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500 mt-0.5">
                                <span>
                                  {lessonDur > 0 || (lesson.durationMinutes || 0) > 0
                                    ? formatDurationClock(lessonDur, lesson.durationMinutes || 0)
                                    : (watchedSecondsMap[lesson.id] || 0) > 0
                                    ? `Đã học ${formatDurationClock(watchedSecondsMap[lesson.id], 0)}`
                                    : "Video bài giảng"}
                                </span>
                                {st.isFree && (
                                  <span className="text-emerald-600 font-bold">• Học thử miễn phí</span>
                                )}
                                {!st.isFree && (st.unlockedByCourse || st.unlockedByLesson) && (
                                  <span className="text-blue-600 font-bold">• Đã mở khóa</span>
                                )}
                                {!st.canWatch && (
                                  <span className="text-indigo-600 font-bold">
                                    • Trả phí
                                    {st.canBuySingle && st.effectiveSinglePriceVnd > 0
                                      ? `: ${st.effectiveSinglePriceVnd.toLocaleString("vi-VN")}đ`
                                      : ""}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleShareLink(lesson)}
                              title="Chia sẻ link video này"
                              className="hidden sm:inline-flex p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              {copiedKey === `lesson_${lesson.id}` ? (
                                <Check className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Share2 className="w-4 h-4" />
                              )}
                            </button>

                            {st.canWatch ? (
                              <button
                                type="button"
                                onClick={() => handleSelectLessonAndPlay(lesson, activeTopic?.id)}
                                className={`px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                                  isPlaying
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : isDone
                                    ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                                    : "bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200"
                                }`}
                              >
                                {isPlaying ? (
                                  <>
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>Đang phát</span>
                                  </>
                                ) : isDone ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Đã xem</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>Xem video</span>
                                  </>
                                )}
                              </button>
                            ) : st.canBuySingle && course.salesEnabled ? (
                              <div className="flex items-center gap-1.5 shrink-0">
                                {st.canPreviewPaidVideo &&
                                  !previewExpiredIds[lesson.id] &&
                                  (previewConsumedMap[lesson.id] || 0) < st.previewLimitSeconds && (
                                    <button
                                      type="button"
                                      onClick={() => handleSelectLessonAndPlay(lesson, activeTopic?.id)}
                                      className="px-3 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                                    >
                                      <Play className="w-3 h-3 fill-current" />
                                      <span>
                                        {(previewConsumedMap[lesson.id] || 0) > 0
                                          ? formatPreviewCountdown(
                                              st.previewLimitSeconds -
                                                (previewConsumedMap[lesson.id] || 0)
                                            )
                                          : `Thử ${formatPreviewDurationLabelVi(
                                              st.previewLimitSeconds
                                            )}`}
                                      </span>
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    void openUnlockModal({
                                      kind: "lesson",
                                      lesson,
                                      priceVnd: st.effectiveSinglePriceVnd,
                                      title: lesson.title,
                                    })
                                  }
                                  className="px-3.5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>
                                    Mở khóa
                                    {st.effectiveSinglePriceVnd > 0
                                      ? ` • ${st.effectiveSinglePriceVnd.toLocaleString("vi-VN")}đ`
                                      : ""}
                                  </span>
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectLessonAndPlay(lesson, activeTopic?.id)}
                                className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                                  st.canPreviewPaidVideo &&
                                  !previewExpiredIds[lesson.id] &&
                                  (previewConsumedMap[lesson.id] || 0) < st.previewLimitSeconds
                                    ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300"
                                    : "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200"
                                }`}
                              >
                                {st.canPreviewPaidVideo &&
                                !previewExpiredIds[lesson.id] &&
                                (previewConsumedMap[lesson.id] || 0) < st.previewLimitSeconds ? (
                                  <>
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>
                                      Xem thử {formatPreviewDurationLabelVi(st.previewLimitSeconds)}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    <span>Chưa mở</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {activeContentTab === "materials" && (
                <>
                  {activeTopicMaterials.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500 font-semibold">
                      Chưa có tài liệu đính kèm trong chủ đề này.
                    </div>
                  ) : (
                    activeTopicMaterials.map((mat) => {
                      const parentLesson = activeTopicLessons.find((l) => l.id === mat.lessonId);
                      const isOpening = openingMaterialId === mat.id;
                      const cachedLesson =
                        (activeLesson?.id === mat.lessonId ? activeLesson : undefined) ||
                        authorizedLessonsCache[mat.lessonId];
                      const directMaterialUrl =
                        cachedLesson?.materials?.find(
                          (m) =>
                            `${cachedLesson.id}_${m.id}` === mat.id ||
                            (m.label || m.fileName) === mat.label
                        )?.url || cachedLesson?.materials?.[0]?.url;

                      return (
                        <div
                          key={mat.id}
                          className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {mat.label}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                Thuộc: {mat.lessonTitle}
                              </div>
                            </div>
                          </div>

                          {mat.canAccess ? (
                            directMaterialUrl ? (
                              <a
                                href={directMaterialUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => {
                                  const parentOut = (course.lessonOutline || []).find(
                                    (l) => l.id === mat.lessonId
                                  );
                                  recordCourseMaterialOpened({
                                    uid,
                                    course,
                                    lesson: parentOut || null,
                                    materialId: mat.id,
                                  });
                                  if (isPdfDocumentUrl(directMaterialUrl, mat.label)) {
                                    e.preventDefault();
                                    openDkPdfViewer({
                                      url: directMaterialUrl,
                                      title: mat.label || mat.lessonTitle,
                                      fileName: mat.label,
                                    });
                                  }
                                }}
                                className="px-3.5 py-2 rounded-full bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Mở tài liệu</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                disabled={isOpening}
                                onClick={() =>
                                  void handleOpenMaterial(mat.id, mat.lessonId, mat.label)
                                }
                                className="px-3.5 py-2 rounded-full bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>{isOpening ? "Đang mở..." : "Mở tài liệu"}</span>
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (parentLesson) {
                                  const st = computeLessonAccessState(course, parentLesson, access);
                                  if (st.canBuySingle && course.salesEnabled) {
                                    void openUnlockModal({
                                      kind: "lesson",
                                      lesson: parentLesson,
                                      priceVnd: st.effectiveSinglePriceVnd,
                                      title: parentLesson.title,
                                    });
                                    return;
                                  }
                                }
                                if (mode === "paid" && coursePrice > 0 && course.salesEnabled) {
                                  void openUnlockModal({
                                    kind: "course",
                                    priceVnd: coursePrice,
                                    title: course.title,
                                  });
                                }
                              }}
                              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" />
                              <span>{mat.lockReason || "Mở khóa video để tải"}</span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </>
              )}

              {activeContentTab === "exams" && (
                <>
                  {activeTopicExams.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs text-slate-500 font-semibold">
                      Chủ đề này chưa có bài kiểm tra luyện tập đính kèm.
                    </div>
                  ) : (
                    activeTopicExams.map((ex) => {
                      const parentLesson = activeTopicLessons.find((l) => l.id === ex.lessonId);
                      return (
                        <div
                          key={ex.id}
                          className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                              <ClipboardCheck className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                                {ex.title}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                Gắn với: {ex.lessonTitle}
                              </div>
                            </div>
                          </div>

                          {ex.canAccess ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/exam/${ex.linkedExamId}`)}
                              className="px-3.5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Làm bài kiểm tra</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (parentLesson) {
                                  const st = computeLessonAccessState(course, parentLesson, access);
                                  if (st.canBuySingle && course.salesEnabled) {
                                    void openUnlockModal({
                                      kind: "lesson",
                                      lesson: parentLesson,
                                      priceVnd: st.effectiveSinglePriceVnd,
                                      title: parentLesson.title,
                                    });
                                    return;
                                  }
                                }
                                if (mode === "paid" && coursePrice > 0 && course.salesEnabled) {
                                  void openUnlockModal({
                                    kind: "course",
                                    priceVnd: coursePrice,
                                    title: course.title,
                                  });
                                }
                              }}
                              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              <Lock className="w-3 h-3" />
                              <span>{ex.lockReason || "Mở khóa bài học"}</span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </>
              )}
            </div>

            {/* Active Lesson & Course Description Card */}
            {(activeLesson?.description ||
              selectedOutlineItem?.description ||
              course.description) && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3 shadow-2xs">
                {(activeLesson?.description || selectedOutlineItem?.description) && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Nội dung bài đang xem
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {activeLesson?.description || selectedOutlineItem?.description}
                    </p>
                  </div>
                )}
                {course.description && (
                  <div className="space-y-1 pt-2 border-t border-slate-100 first:border-t-0 first:pt-0">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Giới thiệu khóa học • GV: {course.instructorName || "DkTEST Studio"}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {course.description}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
        </div>
      )}

      {/* Course Onboarding Guide Modal ("? Hướng dẫn") */}
      <CourseOnboardingGuideModal
        isOpen={showGuideModal}
        scope={isTheaterMode ? "course_player" : "courses_tab"}
        onClose={handleCloseGuide}
        onComplete={handleCloseGuide}
      />

      {/* Floating Multi-Select Purchase Checkout Bar */}
      {isSelectPurchaseMode && canUseBundlePurchase && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-2xl bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 animate-in fade-in slide-in-from-bottom-3">
          <div className="min-w-0">
            <div className="text-xs font-black flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-blue-400" />
              <span>
                Đã chọn {selectedCustomLessons.length}/{lockedBuyableLessons.length} video
              </span>
            </div>
            <div className="text-[11px] text-slate-300 font-semibold">
              Tổng thanh toán:{" "}
              <strong className="text-amber-300">
                {selectedCustomTotalVnd.toLocaleString("vi-VN")}đ
              </strong>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() =>
                setSelectedBundleLessonIds(
                  selectedCustomLessons.length === lockedBuyableLessons.length
                    ? []
                    : lockedBuyableLessons.map((l) => l.id)
                )
              }
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
            >
              {selectedCustomLessons.length === lockedBuyableLessons.length
                ? "Bỏ chọn hết"
                : "Chọn tất cả"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSelectPurchaseMode(false);
                setSelectedBundleLessonIds([]);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={selectedCustomLessons.length === 0}
              onClick={() =>
                void openUnlockModal({
                  kind: "bundle",
                  bundleType: "selected",
                  lessons: selectedCustomLessons,
                  priceVnd: selectedCustomTotalVnd,
                  title: `Mở khóa ${selectedCustomLessons.length} video đã chọn`,
                  subtitle: `Khóa học: ${course.title}`,
                })
              }
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Mua ngay</span>
            </button>
          </div>
        </div>
      )}

      {/* Unlock / Purchase Confirmation Modal */}
      {unlockTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-black uppercase text-blue-600">
                  {unlockTarget.kind === "course"
                    ? "Mở khóa trọn Khóa học"
                    : unlockTarget.kind === "bundle"
                    ? unlockTarget.bundleType === "chapter"
                      ? "Mở khóa theo Chương"
                      : unlockTarget.bundleType === "topic"
                      ? "Mở khóa theo Chuyên đề"
                      : unlockTarget.bundleType === "all_remaining"
                      ? "Mở khóa tất cả video còn lại"
                      : "Mở khóa gói video đã chọn"
                    : "Mở khóa Video bài giảng"}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-0.5">
                  {unlockTarget.title}
                </h3>
                {unlockTarget.kind === "bundle" && unlockTarget.subtitle && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{unlockTarget.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setUnlockTarget(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {unlockTarget.kind === "bundle" && unlockTarget.lessons.length > 0 && (
              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3 space-y-1.5">
                <div className="text-[11px] font-black text-blue-900 flex items-center justify-between">
                  <span>Danh sách video mở khóa ({unlockTarget.lessons.length} bài)</span>
                  <span className="text-[10px] font-bold text-blue-600">Không tính trùng bài đã có</span>
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {unlockTarget.lessons.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-slate-100"
                    >
                      <span className="truncate font-semibold text-slate-700">
                        {idx + 1}. {item.title}
                      </span>
                      <span className="font-black text-indigo-700 shrink-0">
                        {Math.max(0, Number(item.priceVnd) || 0).toLocaleString("vi-VN")}đ
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-emerald-500" />
                  <span>Số dư Ví DkTEST:</span>
                </span>
                <strong className="text-emerald-600">
                  {userBalance.toLocaleString("vi-VN")}đ
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Giá mở khóa:</span>
                <strong className="text-slate-900">
                  {unlockTarget.priceVnd.toLocaleString("vi-VN")}đ
                </strong>
              </div>
              {voucherResult?.valid && (voucherResult.discountVnd || 0) > 0 && (
                <div className="flex items-center justify-between text-emerald-600">
                  <span>Giảm Voucher ({voucherResult.code}):</span>
                  <strong>-{(voucherResult.discountVnd || 0).toLocaleString("vi-VN")}đ</strong>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
                <span className="font-black text-slate-900">Thanh toán:</span>
                <strong className="font-black text-blue-600">
                  {finalModalPrice.toLocaleString("vi-VN")}đ
                </strong>
              </div>
            </div>

            {/* Voucher Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-blue-600" />
                <span>Mã giảm giá / Voucher (tùy chọn)</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã Voucher..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono uppercase text-slate-900"
                />
                <button
                  type="button"
                  disabled={checkingVoucher || !voucherInput.trim()}
                  onClick={() => void handleCheckVoucher()}
                  className="px-4 py-2 rounded-xl bg-slate-900 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {checkingVoucher ? "Đang kiểm tra..." : "Áp dụng"}
                </button>
              </div>
              {voucherResult && (
                <p
                  className={`text-[11px] font-bold ${
                    voucherResult.valid ? "text-emerald-600" : "text-rose-500"
                  }`}
                >
                  {voucherResult.message}
                </p>
              )}
              <SavedVoucherPicker
                uid={uid}
                context="course_unlock"
                amountVnd={unlockTarget.priceVnd}
                appliedCode={voucherResult?.valid ? voucherResult.code : undefined}
                onSelectVoucher={(selectedCode) => {
                  setVoucherInput(selectedCode);
                  void handleCheckVoucher(selectedCode);
                }}
                className="mt-2"
              />
            </div>

            {userBalance < finalModalPrice ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-bold">
                  Số dư Ví chưa đủ (thiếu {(finalModalPrice - userBalance).toLocaleString("vi-VN")}đ). Vui lòng nạp thêm vào Ví DkTEST.
                </div>
                <Link
                  to="/student/wallet"
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-2"
                >
                  <Wallet className="w-4 h-4" />
                  <span>Đi tới Ví DkTEST để nạp tiền →</span>
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setUnlockTarget(null)}
                  className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={unlockBusy}
                  onClick={() => void handleConfirmUnlock()}
                  className="flex-[2] py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-black shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  <span>
                    {unlockBusy
                      ? "Đang xử lý..."
                      : `Thanh toán ${finalModalPrice.toLocaleString("vi-VN")}đ`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
