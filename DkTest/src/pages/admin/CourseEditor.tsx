import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Clock,
  Coins,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  FolderInput,
  FolderPlus,
  History,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  Lock,
  PlayCircle,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  UserCheck,
  Video,
  X,
} from "lucide-react";
import {
  buildCourseOutlineAndStats,
  buildCourseShareUrl,
  cleanDetectedVideoTitle,
  computeCourseTotalCostSummary,
  COURSE_RESOURCE_SCOPE_META,
  deduplicateCourseLessonsMaterials,
  ensureBuiltinCoursesSyncedAsAdmin,
  formatDurationClock,
  getCourse,
  getCourseLessonsForAdmin,
  getVideoHostLabel,
  inferCourseVideoType,
  isBuiltinCourseId,
  isLessonEffectivelyFree,
  isPlaceholderLessonTitle,
  maskVideoUrlDisplay,
  probeClientVideoDuration,
  probeVideoDurationApi,
  resolveCourseAccessMode,
  resolveCourseResourcePolicy,
  saveCourseWithLessons,
} from "../../services/courseService";
import {
  DragHandleButton,
  SortableDndItem,
} from "../../components/admin/CourseEditorDndPrimitives";
import {
  clearLocalCourseSnapshots,
  cloneCourseEditorSnapshot,
  computeCourseSnapshotFingerprint,
  deleteLocalCourseSnapshot,
  listLocalCourseSnapshots,
  resolveLessonContentMode,
  saveLocalCourseSnapshot,
  type CourseEditorSnapshotData,
  type LessonContentModeOverride,
  type LocalCourseHistoryEntry,
} from "../../services/courseEditorHistoryService";
import { safeCopyText } from "../../utils/mobileCompat";
import DkCourseVideoPlayer from "../../components/course/DkCourseVideoPlayer";
import CoursePurchasesPanel from "../../components/admin/CoursePurchasesPanel";
import { uploadFileToCloudinary } from "../../services/cloudinary";
import { grantOrRevokeCourseEntitlementApi } from "../../services/walletClientService";
import {
  registerCourseEditorBridgeHandler,
  setCourseEditorContextSnapshot,
} from "../../utils/courseAiBridge";
import {
  applyCourseOperationToState,
  saveMutableCourseStateToFirestore,
  type MutableCourseState,
} from "../../services/courseAgentActions";
import type {
  Course,
  CourseAccessMode,
  CourseChapter,
  CourseLesson,
  CourseLessonAccessType,
  CourseLessonMaterial,
  CourseResourceUnlockScope,
  CourseStatus,
  CourseUnlockFullPolicy,
  CourseVideoType,
} from "../../types";
import { useToast } from "../../components/ui/ToastNotification";

function generateItemId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

const SUBJECT_PRESETS = [
  "TOÁN HỌC",
  "ĐGNL V-ACT",
  "ĐGTD TSA",
  "VẬT LÝ",
  "HÓA HỌC",
  "SINH HỌC",
  "TIẾNG ANH",
  "NGỮ VĂN",
  "LỊCH SỬ",
  "ĐỊA LÝ",
  "TIN HỌC",
  "TỔNG HỢP",
];

const GRADE_PRESETS = [
  "ĐGNL 2027",
  "THPT Quốc gia",
  "Lớp 12",
  "Lớp 11",
  "Lớp 10",
  "Chuyên đề nâng cao",
];

export default function CourseEditor() {
  const { courseId } = useParams<{ courseId?: string }>();
  const isEditMode = Boolean(courseId);
  const navigate = useNavigate();
  const { success: showSuccessToast, error: showErrorToast } = useToast();

  const [loading, setLoading] = useState(isEditMode);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"info" | "curriculum" | "entitlements">("info");

  // Course core metadata & tuition settings
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [subject, setSubject] = useState("TOÁN HỌC");
  const [gradeCategory, setGradeCategory] = useState("Lớp 12");
  const [instructorName, setInstructorName] = useState("DkTEST Studio");
  const [status, setStatus] = useState<CourseStatus>("draft");
  const [isFeatured, setIsFeatured] = useState(false);

  const [accessMode, setAccessMode] = useState<CourseAccessMode>("per_video");
  const [priceVnd, setPriceVnd] = useState<number>(299000);
  const [originalPriceVnd, setOriginalPriceVnd] = useState<number>(499000);
  const [defaultLessonPriceVnd, setDefaultLessonPriceVnd] = useState<number>(25000);
  const [salesEnabled, setSalesEnabled] = useState(true);
  const [unlockFullPolicy, setUnlockFullPolicy] = useState<CourseUnlockFullPolicy>("unlock_all_videos");
  const [freePreviewCount, setFreePreviewCount] = useState<number>(1);
  const [allowSingleLessonPurchase, setAllowSingleLessonPurchase] = useState<boolean>(true);
  const [paidVideoPreviewEnabled, setPaidVideoPreviewEnabled] = useState<boolean>(false);
  const [paidVideoPreviewSeconds, setPaidVideoPreviewSeconds] = useState<number>(180);
  const [unlockResourcesWithVideo, setUnlockResourcesWithVideo] = useState<boolean>(true);
  const [unlockMaterialsWithVideo, setUnlockMaterialsWithVideo] = useState<boolean>(true);
  const [unlockExamsWithVideo, setUnlockExamsWithVideo] = useState<boolean>(true);
  const [resourceUnlockScope, setResourceUnlockScope] =
    useState<CourseResourceUnlockScope>("any_video_in_topic");

  // Chapters & Lessons
  const [chapters, setChapters] = useState<CourseChapter[]>([]);
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  const [deletedLessonIds, setDeletedLessonIds] = useState<string[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [revealVideoUrlMap, setRevealVideoUrlMap] = useState<Record<string, boolean>>({});

  // Upload states
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);

  // New chapter inline state
  const [newChapterGroup, setNewChapterGroup] = useState("");
  const [newChapterTitle, setNewChapterTitle] = useState("");

  // Hierarchy expand/collapse (ALL COLLAPSED by default for fast editing of 100-500+ lesson courses)
  const [expandedAdminGroups, setExpandedAdminGroups] = useState<Record<string, boolean>>({});
  const [expandedAdminChapters, setExpandedAdminChapters] = useState<Record<string, boolean>>({});
  const [expandedAdminTopics, setExpandedAdminTopics] = useState<Record<string, boolean>>({});
  const [curriculumSearch, setCurriculumSearch] = useState("");
  const [bulkSelectMode, setBulkSelectMode] = useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [bulkTargetChapterId, setBulkTargetChapterId] = useState<string>("");
  const [bulkPriceInput, setBulkPriceInput] = useState<string>("");
  const [batchMaterialLinksText, setBatchMaterialLinksText] = useState("");
  // Ergonomic hierarchy editing & 1-click inline delete states
  const [editingGroupKey, setEditingGroupKey] = useState<string | null>(null);
  const [editingGroupDraft, setEditingGroupDraft] = useState("");
  const [confirmDeleteGroupKey, setConfirmDeleteGroupKey] = useState<string | null>(null);
  const [confirmDeleteChapterId, setConfirmDeleteChapterId] = useState<string | null>(null);
  const [editingTopicKey, setEditingTopicKey] = useState<string | null>(null);
  const [editingTopicDraft, setEditingTopicDraft] = useState("");
  const [confirmDeleteTopicKey, setConfirmDeleteTopicKey] = useState<string | null>(null);
  const [orphanSectionExpanded, setOrphanSectionExpanded] = useState(false);
  const [confirmDeleteAllOrphans, setConfirmDeleteAllOrphans] = useState(false);
  const [orphanMoveTargetChapterId, setOrphanMoveTargetChapterId] = useState("");
  const [lessonModeOverrideMap, setLessonModeOverrideMap] = useState<
    Record<string, LessonContentModeOverride>
  >({});
  const stashedVideoByLessonRef = useRef<
    Record<
      string,
      {
        videoUrl: string;
        videoType: CourseVideoType;
        durationMinutes: number;
        durationSeconds: number;
        accessType: CourseLessonAccessType;
        priceVnd: number;
      }
    >
  >({});

  // Full Undo/Redo (Ctrl+Z / Ctrl+Y) stack + 2-minute Local Backup History (IndexedDB)
  const historyCourseKey = courseId || "new_course";
  const undoStackRef = useRef<CourseEditorSnapshotData[]>([]);
  const redoStackRef = useRef<CourseEditorSnapshotData[]>([]);
  const lastCommittedSnapRef = useRef<CourseEditorSnapshotData | null>(null);
  const lastCommittedFpRef = useRef<string>("");
  const isApplyingHistoryRef = useRef(false);
  const historyDebounceTimerRef = useRef<number | null>(null);
  const loadedFromServerAtRef = useRef<string>("");

  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);
  const [localHistoryList, setLocalHistoryList] = useState<LocalCourseHistoryEntry[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [lastLocalSavedAt, setLastLocalSavedAt] = useState<string | null>(null);
  const [savingLocalNow, setSavingLocalNow] = useState(false);
  const [dismissedRecoveryBanner, setDismissedRecoveryBanner] = useState(false);

  const [probingLessonMap, setProbingLessonMap] = useState<Record<string, boolean>>({});
  const [suggestedTitleMap, setSuggestedTitleMap] = useState<Record<string, string>>({});
  const autoDetectedTitleMapRef = useRef<Record<string, string>>({});

  // Smooth DnD sensors (distance 6px prevents accidental drags when clicking inputs or buttons)
  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const lessonsRef = useRef<CourseLesson[]>([]);
  lessonsRef.current = lessons;
  const [bulkProbing, setBulkProbing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const autoProbeTimerRef = useRef<number | null>(null);

  // Admin quick entitlement grant/revoke form
  const [grantStudentUid, setGrantStudentUid] = useState("");
  const [grantLessonId, setGrantLessonId] = useState<string>("");
  const [grantReason, setGrantReason] = useState("Admin mở khóa hỗ trợ học viên");
  const [grantBusy, setGrantBusy] = useState(false);
  const [purchasesRefreshSignal, setPurchasesRefreshSignal] = useState(0);

  const liveMutableStateRef = useRef<MutableCourseState | null>(null);

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        let [courseDoc, lessonDocs] = await Promise.all([
          getCourse(courseId, true),
          getCourseLessonsForAdmin(courseId),
        ]);
        if (
          active &&
          isBuiltinCourseId(courseId) &&
          (!courseDoc || courseDoc.createdBy === "builtin_seed" || lessonDocs.length === 0)
        ) {
          try {
            const syncRes = await ensureBuiltinCoursesSyncedAsAdmin({
              courseId,
              force: false,
            });
            if (syncRes.synced) {
              [courseDoc, lessonDocs] = await Promise.all([
                getCourse(courseId, true),
                getCourseLessonsForAdmin(courseId),
              ]);
            }
          } catch {}
        }
        if (!active) return;
        if (!courseDoc) {
          showErrorToast("Không tìm thấy khóa học này.");
          navigate("/admin/courses");
          return;
        }
        setTitle(courseDoc.title || "");
        setCode(courseDoc.code || "");
        setDescription(courseDoc.description || "");
        setThumbnailUrl(courseDoc.thumbnailUrl || "");
        setSubject(courseDoc.subject || "TOÁN HỌC");
        setGradeCategory(courseDoc.gradeCategory || "Lớp 12");
        setInstructorName(courseDoc.instructorName || "DkTEST Studio");
        setStatus(courseDoc.status || "draft");
        setIsFeatured(Boolean(courseDoc.isFeatured));
        setAccessMode(resolveCourseAccessMode(courseDoc));
        setPriceVnd(courseDoc.priceVnd || 0);
        setOriginalPriceVnd(courseDoc.originalPriceVnd || 0);
        setDefaultLessonPriceVnd(courseDoc.defaultLessonPriceVnd || 25000);
        setSalesEnabled(courseDoc.salesEnabled !== false);
        setUnlockFullPolicy(courseDoc.unlockFullPolicy || "unlock_all_videos");
        setFreePreviewCount(Math.max(0, Number(courseDoc.freePreviewCount) || 0));
        setAllowSingleLessonPurchase(
          courseDoc.accessMode === "per_video" ? true : Boolean(courseDoc.allowSingleLessonPurchase)
        );
        setPaidVideoPreviewEnabled(Boolean(courseDoc.paidVideoPreviewEnabled));
        setPaidVideoPreviewSeconds(
          courseDoc.paidVideoPreviewSeconds && courseDoc.paidVideoPreviewSeconds > 0
            ? Math.max(30, Math.min(1800, Math.floor(courseDoc.paidVideoPreviewSeconds)))
            : 180
        );
        const resPolicy = resolveCourseResourcePolicy(courseDoc);
        setUnlockResourcesWithVideo(resPolicy.enabled);
        setUnlockMaterialsWithVideo(courseDoc.unlockMaterialsWithVideo !== false);
        setUnlockExamsWithVideo(courseDoc.unlockExamsWithVideo !== false);
        setResourceUnlockScope(resPolicy.scope);
        setChapters([...(courseDoc.chapters || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        setLessons(lessonDocs);
        if (lessonDocs.length > 0) setSelectedLessonId(lessonDocs[0].id);
        loadedFromServerAtRef.current = courseDoc.updatedAt || "";
        // Reset Undo/Redo stacks on initial load so Ctrl+Z never reverts to empty loading state
        undoStackRef.current = [];
        redoStackRef.current = [];
        lastCommittedSnapRef.current = null;
        lastCommittedFpRef.current = "";
        setUndoCount(0);
        setRedoCount(0);
      } catch (err: any) {
        console.error("Load course editor error:", err);
        showErrorToast(err.message || "Không thể tải thông tin khóa học.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [courseId, navigate, showErrorToast]);

  const outlineStats = useMemo(() => {
    return buildCourseOutlineAndStats(
      { accessMode, priceVnd: accessMode === "paid" ? priceVnd : 0, freePreviewCount, unlockFullPolicy },
      lessons
    );
  }, [accessMode, priceVnd, freePreviewCount, unlockFullPolicy, lessons]);

  const costSummary = useMemo(() => {
    return computeCourseTotalCostSummary(
      {
        accessMode,
        priceVnd: accessMode === "paid" ? priceVnd : 0,
        freePreviewCount,
        unlockFullPolicy,
        lessonOutline: outlineStats.lessonOutline,
      },
      outlineStats.orderedLessons
    );
  }, [accessMode, priceVnd, freePreviewCount, unlockFullPolicy, outlineStats]);

  const selectedLesson = useMemo(() => {
    return outlineStats.orderedLessons.find((l) => l.id === selectedLessonId) || null;
  }, [outlineStats.orderedLessons, selectedLessonId]);

  const existingTopicPresets = useMemo(() => {
    const s = new Set<string>();
    lessons.forEach((l) => {
      if (l.topicTitle?.trim()) s.add(l.topicTitle.trim());
    });
    return Array.from(s);
  }, [lessons]);

  const applyDetectedLessonDuration = useCallback(
    (targetLessonId: string, durationSeconds: number, silent = false) => {
      if (!targetLessonId || !Number.isFinite(durationSeconds) || durationSeconds <= 0) return;
      const cleanSec = Math.round(durationSeconds);
      const cleanMin = Math.max(1, Math.round(cleanSec / 60));
      setLessons((prev) =>
        prev.map((l) =>
          l.id === targetLessonId
            ? { ...l, durationSeconds: cleanSec, durationMinutes: cleanMin }
            : l
        )
      );
      if (!silent) {
        showSuccessToast(`Đã tự động đo thời lượng: ${formatDurationClock(cleanSec, cleanMin)}`);
      }
    },
    [showSuccessToast]
  );

  const applyDetectedLessonTitle = useCallback(
    (targetLessonId: string, rawDetectedTitle?: string | null): { applied: boolean; title: string } => {
      const cleaned = cleanDetectedVideoTitle(rawDetectedTitle);
      if (!targetLessonId || !cleaned) return { applied: false, title: "" };

      const currentLesson = lessonsRef.current.find((l) => l.id === targetLessonId);
      const currentTitle = String(currentLesson?.title || "").trim();
      const prevAutoTitle = autoDetectedTitleMapRef.current[targetLessonId];
      const shouldAutoFill =
        !currentTitle ||
        isPlaceholderLessonTitle(currentTitle) ||
        (Boolean(prevAutoTitle) && currentTitle === prevAutoTitle);

      if (shouldAutoFill) {
        autoDetectedTitleMapRef.current[targetLessonId] = cleaned;
        setSuggestedTitleMap((prev) => {
          if (!prev[targetLessonId]) return prev;
          const next = { ...prev };
          delete next[targetLessonId];
          return next;
        });
        setLessons((prev) =>
          prev.map((l) => (l.id === targetLessonId ? { ...l, title: cleaned } : l))
        );
        return { applied: true, title: cleaned };
      }

      if (currentTitle !== cleaned) {
        setSuggestedTitleMap((prev) => ({ ...prev, [targetLessonId]: cleaned }));
      }
      return { applied: false, title: cleaned };
    },
    []
  );

  const probeDurationForLesson = useCallback(
    async (
      targetLessonId: string,
      rawUrl: string,
      videoType?: CourseVideoType,
      showFeedback = true
    ): Promise<boolean> => {
      const url = rawUrl.trim();
      if (!url || (!url.startsWith("http://") && !url.startsWith("https://"))) {
        if (showFeedback) {
          showErrorToast("Vui lòng nhập URL video hợp lệ (http/https) trước khi nhận diện.");
        }
        return false;
      }

      setProbingLessonMap((prev) => ({ ...prev, [targetLessonId]: true }));
      try {
        const lower = url.toLowerCase();
        const isDirectMedia =
          videoType === "mp4" ||
          videoType === "cloudinary" ||
          /\.(mp4|webm|m4v|mov)(\?|#|$)/.test(lower);

        let detectedSec = 0;
        if (isDirectMedia) {
          const clientRes = await probeClientVideoDuration(url);
          if (clientRes && clientRes.durationSeconds > 0) {
            detectedSec = clientRes.durationSeconds;
            applyDetectedLessonDuration(targetLessonId, clientRes.durationSeconds, true);
          }
        }

        const serverRes = await probeVideoDurationApi(url);
        if (serverRes) {
          if (serverRes.durationSeconds > 0 && detectedSec <= 0) {
            detectedSec = serverRes.durationSeconds;
            applyDetectedLessonDuration(targetLessonId, serverRes.durationSeconds, true);
          }
          const titleOutcome = applyDetectedLessonTitle(targetLessonId, serverRes.title);

          if (detectedSec > 0 || titleOutcome.title) {
            if (showFeedback) {
              const durLabel =
                detectedSec > 0
                  ? formatDurationClock(detectedSec, Math.max(1, Math.round(detectedSec / 60)))
                  : "";
              if (titleOutcome.applied && durLabel) {
                showSuccessToast(`Đã tự nhận diện tiêu đề "${titleOutcome.title}" (${durLabel})`);
              } else if (titleOutcome.applied) {
                showSuccessToast(`Đã tự nhận diện tiêu đề bài giảng: "${titleOutcome.title}"`);
              } else if (durLabel && titleOutcome.title) {
                showSuccessToast(`Đã đo thời lượng ${durLabel} và tìm thấy gợi ý tiêu đề từ link!`);
              } else if (durLabel) {
                showSuccessToast(`Đã tự động đo thời lượng: ${durLabel}`);
              } else if (titleOutcome.title) {
                showSuccessToast(`Đã tìm thấy gợi ý tiêu đề từ link: "${titleOutcome.title}"`);
              }
            }
            return true;
          }
        }

        if (detectedSec > 0) {
          if (showFeedback) {
            showSuccessToast(
              `Đã tự động đo thời lượng: ${formatDurationClock(detectedSec, Math.max(1, Math.round(detectedSec / 60)))}`
            );
          }
          return true;
        }

        if (showFeedback) {
          showErrorToast("Không tự đọc được tiêu đề/thời lượng từ URL này (hãy nhập tay hoặc bật Xem thử player).");
        }
        return false;
      } catch {
        if (showFeedback) {
          showErrorToast("Không thể nhận diện thông tin tự động từ URL này.");
        }
        return false;
      } finally {
        setProbingLessonMap((prev) => ({ ...prev, [targetLessonId]: false }));
      }
    },
    [applyDetectedLessonDuration, applyDetectedLessonTitle, showErrorToast, showSuccessToast]
  );

  const handleBulkProbeAllLessons = async () => {
    const candidates = outlineStats.orderedLessons.filter(
      (l) => l.videoUrl?.trim() && (!l.durationSeconds || l.durationSeconds <= 0)
    );
    const listToProbe =
      candidates.length > 0
        ? candidates
        : outlineStats.orderedLessons.filter((l) => Boolean(l.videoUrl?.trim()));
    if (listToProbe.length === 0) {
      showErrorToast("Chưa có bài giảng nào gắn URL video.");
      return;
    }

    setBulkProbing(true);
    let updatedCount = 0;
    try {
      for (const lesson of listToProbe) {
        const ok = await probeDurationForLesson(lesson.id, lesson.videoUrl, lesson.videoType, false);
        if (ok) updatedCount += 1;
      }
      if (updatedCount > 0) {
        showSuccessToast(`Đã tự động cập nhật thời lượng chuẩn cho ${updatedCount}/${listToProbe.length} video!`);
      } else {
        showErrorToast("Không tìm thấy video nào có metadata thời lượng khả dụng từ URL.");
      }
    } finally {
      setBulkProbing(false);
    }
  };

  useEffect(() => {
    return () => {
      if (autoProbeTimerRef.current) window.clearTimeout(autoProbeTimerRef.current);
    };
  }, []);

  // Keep live CourseEditor state & AI mutation bridge synchronized for Admin AI Agent
  liveMutableStateRef.current = {
    courseId,
    title,
    code,
    description,
    thumbnailUrl,
    subject,
    gradeCategory,
    instructorName,
    status,
    isFeatured,
    accessMode,
    priceVnd,
    originalPriceVnd,
    defaultLessonPriceVnd,
    salesEnabled,
    unlockFullPolicy,
    freePreviewCount,
    allowSingleLessonPurchase,
    paidVideoPreviewEnabled,
    paidVideoPreviewSeconds,
    chapters,
    lessons: outlineStats.orderedLessons,
    deletedLessonIds,
    selectedLessonId,
  };

  useEffect(() => {
    const validChapIds = new Set(chapters.map((c) => c.id));
    const lessonCountByChap = new Map<string, number>();
    let unassignedLessonCount = 0;
    for (const l of outlineStats.orderedLessons) {
      if (l.chapterId && validChapIds.has(l.chapterId)) {
        lessonCountByChap.set(l.chapterId, (lessonCountByChap.get(l.chapterId) || 0) + 1);
      } else {
        unassignedLessonCount += 1;
      }
    }
    const fallbackGrp = subject.trim() || "NỘI DUNG KHÓA HỌC";
    const groupSummaryMap = new Map<string, { chapterCount: number; lessonCount: number }>();
    for (const c of chapters) {
      const g = c.groupTitle?.trim() || fallbackGrp;
      const prev = groupSummaryMap.get(g) || { chapterCount: 0, lessonCount: 0 };
      prev.chapterCount += 1;
      prev.lessonCount += lessonCountByChap.get(c.id) || 0;
      groupSummaryMap.set(g, prev);
    }

    setCourseEditorContextSnapshot({
      isNewCourse: !courseId,
      courseId: courseId || null,
      title,
      code,
      subject,
      gradeCategory,
      instructorName,
      status,
      accessMode,
      priceVnd,
      defaultLessonPriceVnd,
      freePreviewCount,
      unlockFullPolicy,
      allowSingleLessonPurchase,
      salesEnabled,
      selectedLessonId,
      chapters: chapters.map((c, idx) => ({
        id: c.id,
        title: c.title,
        groupTitle: c.groupTitle,
        order: idx,
        lessonCount: lessonCountByChap.get(c.id) || 0,
      })),
      groupSummaries: Array.from(groupSummaryMap.entries()).map(([groupTitle, stats]) => ({
        groupTitle,
        chapterCount: stats.chapterCount,
        lessonCount: stats.lessonCount,
      })),
      unassignedLessonCount,
      lessons: outlineStats.orderedLessons.map((l, idx) => ({
        id: l.id,
        order: idx,
        lessonNumber: idx + 1,
        title: l.title,
        chapterId: l.chapterId || null,
        topicTitle: l.topicTitle,
        videoType: l.videoType,
        hasVideoUrl: Boolean(l.videoUrl?.trim()),
        videoHostLabel: l.videoUrl?.trim() ? getVideoHostLabel(l.videoUrl, l.videoType) : undefined,
        durationMinutes: l.durationMinutes || 0,
        durationSeconds: l.durationSeconds || 0,
        accessType: l.accessType,
        priceVnd: l.priceVnd || 0,
        includedInCourseUnlock: l.includedInCourseUnlock !== false,
        linkedExamId: l.linkedExamId,
        materialsCount: l.materials?.length || 0,
      })),
    });
  }, [
    courseId,
    title,
    code,
    subject,
    gradeCategory,
    instructorName,
    status,
    accessMode,
    priceVnd,
    defaultLessonPriceVnd,
    freePreviewCount,
    unlockFullPolicy,
    allowSingleLessonPurchase,
    salesEnabled,
    selectedLessonId,
    chapters,
    outlineStats.orderedLessons,
  ]);

  const liveEditorSnapshotRef = useRef<CourseEditorSnapshotData | null>(null);
  liveEditorSnapshotRef.current = {
    title,
    code,
    description,
    thumbnailUrl,
    subject,
    gradeCategory,
    instructorName,
    status,
    isFeatured,
    accessMode,
    priceVnd,
    originalPriceVnd,
    defaultLessonPriceVnd,
    salesEnabled,
    unlockFullPolicy,
    freePreviewCount,
    allowSingleLessonPurchase,
    paidVideoPreviewEnabled,
    paidVideoPreviewSeconds,
    unlockResourcesWithVideo,
    unlockMaterialsWithVideo,
    unlockExamsWithVideo,
    resourceUnlockScope,
    chapters,
    lessons,
    deletedLessonIds,
    selectedLessonId,
    lessonModeOverrideMap,
  };

  const applyEditorSnapshot = useCallback((snap: CourseEditorSnapshotData) => {
    const cloned = cloneCourseEditorSnapshot(snap);
    isApplyingHistoryRef.current = true;
    if (historyDebounceTimerRef.current) {
      window.clearTimeout(historyDebounceTimerRef.current);
      historyDebounceTimerRef.current = null;
    }
    setTitle(cloned.title);
    setCode(cloned.code);
    setDescription(cloned.description);
    setThumbnailUrl(cloned.thumbnailUrl);
    setSubject(cloned.subject);
    setGradeCategory(cloned.gradeCategory);
    setInstructorName(cloned.instructorName);
    setStatus(cloned.status);
    setIsFeatured(cloned.isFeatured);
    setAccessMode(cloned.accessMode);
    setPriceVnd(cloned.priceVnd);
    setOriginalPriceVnd(cloned.originalPriceVnd);
    setDefaultLessonPriceVnd(cloned.defaultLessonPriceVnd);
    setSalesEnabled(cloned.salesEnabled);
    setUnlockFullPolicy(cloned.unlockFullPolicy);
    setFreePreviewCount(cloned.freePreviewCount);
    setAllowSingleLessonPurchase(cloned.allowSingleLessonPurchase);
    setPaidVideoPreviewEnabled(Boolean(cloned.paidVideoPreviewEnabled));
    setPaidVideoPreviewSeconds(
      cloned.paidVideoPreviewSeconds && cloned.paidVideoPreviewSeconds > 0
        ? Math.max(30, Math.min(1800, Math.floor(cloned.paidVideoPreviewSeconds)))
        : 180
    );
    setUnlockResourcesWithVideo(cloned.unlockResourcesWithVideo);
    setUnlockMaterialsWithVideo(cloned.unlockMaterialsWithVideo);
    setUnlockExamsWithVideo(cloned.unlockExamsWithVideo);
    setResourceUnlockScope(cloned.resourceUnlockScope);
    setChapters(cloned.chapters);
    setLessons(cloned.lessons);
    setDeletedLessonIds(cloned.deletedLessonIds);
    setSelectedLessonId(cloned.selectedLessonId);
    setLessonModeOverrideMap(cloned.lessonModeOverrideMap);
    lastCommittedSnapRef.current = cloned;
    lastCommittedFpRef.current = computeCourseSnapshotFingerprint(cloned);
    window.setTimeout(() => {
      isApplyingHistoryRef.current = false;
    }, 0);
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prevSnap = undoStackRef.current.pop()!;
    if (liveEditorSnapshotRef.current) {
      redoStackRef.current.push(cloneCourseEditorSnapshot(liveEditorSnapshotRef.current));
      if (redoStackRef.current.length > 60) redoStackRef.current.shift();
    }
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
    applyEditorSnapshot(prevSnap);
    showSuccessToast(
      `Đã hoàn tác (Ctrl+Z)${undoStackRef.current.length > 0 ? ` • còn ${undoStackRef.current.length} bước` : ""}`
    );
  }, [applyEditorSnapshot, showSuccessToast]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const nextSnap = redoStackRef.current.pop()!;
    if (liveEditorSnapshotRef.current) {
      undoStackRef.current.push(cloneCourseEditorSnapshot(liveEditorSnapshotRef.current));
      if (undoStackRef.current.length > 60) undoStackRef.current.shift();
    }
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
    applyEditorSnapshot(nextSnap);
    showSuccessToast("Đã làm lại thao tác (Ctrl+Y)");
  }, [applyEditorSnapshot, showSuccessToast]);

  // Automatic debounced Undo stack recording whenever editable course data changes
  useEffect(() => {
    if (loading || isApplyingHistoryRef.current) return;
    const currentSnap = liveEditorSnapshotRef.current;
    if (!currentSnap) return;
    const nextFp = computeCourseSnapshotFingerprint(currentSnap);

    if (!lastCommittedSnapRef.current) {
      lastCommittedSnapRef.current = cloneCourseEditorSnapshot(currentSnap);
      lastCommittedFpRef.current = nextFp;
      return;
    }

    if (nextFp === lastCommittedFpRef.current) return;

    if (historyDebounceTimerRef.current) {
      window.clearTimeout(historyDebounceTimerRef.current);
    }
    historyDebounceTimerRef.current = window.setTimeout(() => {
      historyDebounceTimerRef.current = null;
      const latestSnap = liveEditorSnapshotRef.current;
      if (!latestSnap || isApplyingHistoryRef.current) return;
      const latestFp = computeCourseSnapshotFingerprint(latestSnap);
      if (latestFp === lastCommittedFpRef.current) return;
      if (lastCommittedSnapRef.current) {
        undoStackRef.current.push(lastCommittedSnapRef.current);
        if (undoStackRef.current.length > 60) undoStackRef.current.shift();
        redoStackRef.current = [];
        setUndoCount(undoStackRef.current.length);
        setRedoCount(0);
      }
      lastCommittedSnapRef.current = cloneCourseEditorSnapshot(latestSnap);
      lastCommittedFpRef.current = latestFp;
    }, 450);

    return () => {
      if (historyDebounceTimerRef.current) {
        window.clearTimeout(historyDebounceTimerRef.current);
        historyDebounceTimerRef.current = null;
      }
    };
  }, [
    loading,
    title,
    code,
    description,
    thumbnailUrl,
    subject,
    gradeCategory,
    instructorName,
    status,
    isFeatured,
    accessMode,
    priceVnd,
    originalPriceVnd,
    defaultLessonPriceVnd,
    salesEnabled,
    unlockFullPolicy,
    freePreviewCount,
    allowSingleLessonPurchase,
    paidVideoPreviewEnabled,
    paidVideoPreviewSeconds,
    unlockResourcesWithVideo,
    unlockMaterialsWithVideo,
    unlockExamsWithVideo,
    resourceUnlockScope,
    chapters,
    lessons,
    deletedLessonIds,
    lessonModeOverrideMap,
  ]);

  // Global Ctrl+Z / Cmd+Z (Undo) & Ctrl+Y / Cmd+Shift+Z (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key !== "z" && key !== "y") return;

      // While user is actively mid-typing (<450ms debounce) inside a text input/textarea, let native browser undo handle characters
      const activeTag = (document.activeElement?.tagName || "").toLowerCase();
      const isTextControl = activeTag === "input" || activeTag === "textarea";
      if (isTextControl && historyDebounceTimerRef.current !== null) {
        return;
      }

      if (key === "z" && !e.shiftKey) {
        if (undoStackRef.current.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        if (redoStackRef.current.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  // Load recent local backups (IndexedDB) + automatic 2-minute local sync interval (0 Firestore reads)
  useEffect(() => {
    let active = true;
    setDismissedRecoveryBanner(false);
    void listLocalCourseSnapshots(historyCourseKey).then((list) => {
      if (!active) return;
      setLocalHistoryList(list);
      if (list[0]) setLastLocalSavedAt(list[0].savedAt);
    });
    return () => {
      active = false;
    };
  }, [historyCourseKey]);

  useEffect(() => {
    if (loading) return;
    const TWO_MINUTES_MS = 2 * 60 * 1000;
    const iv = window.setInterval(() => {
      const snap = liveEditorSnapshotRef.current;
      if (!snap || (!snap.title.trim() && snap.lessons.length === 0)) return;
      void saveLocalCourseSnapshot({
        courseKey: historyCourseKey,
        snapshot: snap,
        reason: "auto_2m",
      }).then((res) => {
        setLocalHistoryList(res.all);
        if (res.saved && res.entry) {
          setLastLocalSavedAt(res.entry.savedAt);
        }
      });
    }, TWO_MINUTES_MS);
    return () => window.clearInterval(iv);
  }, [loading, historyCourseKey]);

  const handleManualLocalBackup = async () => {
    const snap = liveEditorSnapshotRef.current;
    if (!snap) return;
    try {
      setSavingLocalNow(true);
      const res = await saveLocalCourseSnapshot({
        courseKey: historyCourseKey,
        snapshot: snap,
        reason: "manual",
        force: true,
      });
      setLocalHistoryList(res.all);
      if (res.entry) setLastLocalSavedAt(res.entry.savedAt);
      showSuccessToast("Đã lưu bản sao cục bộ vào Lịch sử gần đây!");
    } finally {
      setSavingLocalNow(false);
    }
  };

  const handleRestoreLocalSnapshot = async (entry: LocalCourseHistoryEntry) => {
    const currentSnap = liveEditorSnapshotRef.current;
    if (currentSnap) {
      // Save current state to both Undo stack & local history before restoring so restoration is 100% reversible
      undoStackRef.current.push(cloneCourseEditorSnapshot(currentSnap));
      if (undoStackRef.current.length > 60) undoStackRef.current.shift();
      redoStackRef.current = [];
      setUndoCount(undoStackRef.current.length);
      setRedoCount(0);
      const preRes = await saveLocalCourseSnapshot({
        courseKey: historyCourseKey,
        snapshot: currentSnap,
        reason: "pre_restore",
      });
      setLocalHistoryList(preRes.all);
    }
    applyEditorSnapshot(entry.snapshot);
    setShowHistoryModal(false);
    setDismissedRecoveryBanner(true);
    showSuccessToast(
      `Đã khôi phục bản lưu lúc ${new Date(entry.savedAt).toLocaleTimeString("vi-VN")} (bấm Ctrl+Z nếu muốn quay lại)!`
    );
  };

  const handleDeleteLocalSnapshotItem = async (snapshotId: string) => {
    const updated = await deleteLocalCourseSnapshot(historyCourseKey, snapshotId);
    setLocalHistoryList(updated);
  };

  useEffect(() => {
    registerCourseEditorBridgeHandler({
      courseId: courseId || null,
      isNewCourse: !courseId,
      apply: async (actionType, params) => {
        const current = liveMutableStateRef.current;
        if (!current) {
          throw new Error("Trình chỉnh sửa khóa học chưa sẵn sàng.");
        }
        if (liveEditorSnapshotRef.current) {
          void saveLocalCourseSnapshot({
            courseKey: historyCourseKey,
            snapshot: liveEditorSnapshotRef.current,
            reason: "pre_ai",
          }).then((r) => setLocalHistoryList(r.all));
        }
        const { nextState, message, data } = await applyCourseOperationToState(
          current,
          actionType,
          params
        );
        const savedId = await saveMutableCourseStateToFirestore(nextState);

        setTitle(nextState.title);
        setCode(nextState.code);
        setDescription(nextState.description);
        setThumbnailUrl(nextState.thumbnailUrl);
        setSubject(nextState.subject);
        setGradeCategory(nextState.gradeCategory);
        setInstructorName(nextState.instructorName);
        setStatus(nextState.status);
        setIsFeatured(nextState.isFeatured);
        setAccessMode(nextState.accessMode);
        setPriceVnd(nextState.priceVnd);
        setOriginalPriceVnd(nextState.originalPriceVnd);
        setDefaultLessonPriceVnd(nextState.defaultLessonPriceVnd);
        setSalesEnabled(nextState.salesEnabled);
        setUnlockFullPolicy(nextState.unlockFullPolicy);
        setFreePreviewCount(nextState.freePreviewCount);
        setAllowSingleLessonPurchase(nextState.allowSingleLessonPurchase);
        if (nextState.paidVideoPreviewEnabled !== undefined) {
          setPaidVideoPreviewEnabled(Boolean(nextState.paidVideoPreviewEnabled));
        }
        if (nextState.paidVideoPreviewSeconds !== undefined) {
          setPaidVideoPreviewSeconds(
            nextState.paidVideoPreviewSeconds > 0
              ? Math.max(30, Math.min(1800, Math.floor(nextState.paidVideoPreviewSeconds)))
              : 180
          );
        }
        setChapters(nextState.chapters);
        setLessons(nextState.lessons);
        setDeletedLessonIds([]);
        if (nextState.selectedLessonId !== undefined) {
          setSelectedLessonId(nextState.selectedLessonId);
        }
        if (
          actionType !== "UPDATE_COURSE" &&
          (nextState.lessons.length > 0 || nextState.chapters.length > 0)
        ) {
          setActiveTab("curriculum");
        }
        showSuccessToast(message);
        if (!courseId && savedId) {
          navigate(`/admin/courses/${savedId}/edit`, { replace: true });
        }
        return {
          success: true,
          message,
          data: {
            ...data,
            courseId: savedId,
            editUrl: `/admin/courses/${savedId}/edit`,
            viewUrl: `/student/courses/${savedId}`,
          },
        };
      },
    });
    return () => {
      registerCourseEditorBridgeHandler(null);
      setCourseEditorContextSnapshot(null);
    };
  }, [courseId, navigate, showSuccessToast]);

  // Build 3-level Admin Hierarchy Tree preserving empty groups/chapters & all lessons
  const adminHierarchy = useMemo(() => {
    const fallbackGroupTitle = subject.trim() || "NỘI DUNG KHÓA HỌC";
    const sortedChapters = [...chapters].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const orderedLessons = outlineStats.orderedLessons;
    const chapterIdsSet = new Set(sortedChapters.map((c) => c.id));

    type TopicBucket = {
      id: string;
      title: string;
      lessons: Array<{ lesson: CourseLesson; globalIdx: number }>;
    };
    type ChapterNode = {
      chapter: CourseChapter;
      chapterIdx: number;
      groupTitle: string;
      lessonCount: number;
      chapterCostVnd: number;
      paidCount: number;
      topics: TopicBucket[];
    };

    const buildTopicsForChapter = (chapId: string | null): TopicBucket[] => {
      const chapLessons: Array<{ lesson: CourseLesson; globalIdx: number }> = [];
      orderedLessons.forEach((l, globalIdx) => {
        const mappedId = l.chapterId && chapterIdsSet.has(l.chapterId) ? l.chapterId : null;
        if (mappedId === chapId) chapLessons.push({ lesson: l, globalIdx });
      });

      const topicMap = new Map<string, TopicBucket>();
      for (const entry of chapLessons) {
        const rawTopic = entry.lesson.topicTitle?.trim() || "";
        const key = rawTopic ? `topic:${rawTopic.toLowerCase()}` : "__default_topic__";
        const label = rawTopic || "Chưa chia chuyên đề (Bài giảng chung)";
        const bucket = topicMap.get(key) || {
          id: `${chapId || "none"}__${key}`,
          title: label,
          lessons: [],
        };
        bucket.lessons.push(entry);
        topicMap.set(key, bucket);
      }
      return Array.from(topicMap.values());
    };

    const chapterNodes: ChapterNode[] = sortedChapters.map((ch, idx) => {
      const topics = buildTopicsForChapter(ch.id);
      let chapterCostVnd = 0;
      let paidCount = 0;
      topics.forEach((t) =>
        t.lessons.forEach(({ lesson }) => {
          const isFree = isLessonEffectivelyFree(
            { accessMode, priceVnd: accessMode === "paid" ? priceVnd : 0, freePreviewCount },
            lesson
          );
          if (!isFree) {
            paidCount++;
            chapterCostVnd += Math.max(0, Math.floor(Number(lesson.priceVnd) || 0));
          }
        })
      );
      return {
        chapter: ch,
        chapterIdx: idx,
        groupTitle: ch.groupTitle?.trim() || fallbackGroupTitle,
        lessonCount: topics.reduce((sum, t) => sum + t.lessons.length, 0),
        chapterCostVnd,
        paidCount,
        topics,
      };
    });

    const orphanTopics = buildTopicsForChapter(null);
    const groupMap = new Map<string, ChapterNode[]>();
    for (const node of chapterNodes) {
      const arr = groupMap.get(node.groupTitle) || [];
      arr.push(node);
      groupMap.set(node.groupTitle, arr);
    }

    const groups = Array.from(groupMap.entries()).map(([groupTitle, nodes], gIdx) => ({
      id: `admin_grp_${gIdx}_${groupTitle}`,
      title: groupTitle,
      chapters: nodes,
      totalLessons: nodes.reduce((sum, n) => sum + n.lessonCount, 0),
    }));

    const orphanLessonCount = orphanTopics.reduce((sum, t) => sum + t.lessons.length, 0);
    return { groups, orphanTopics, orphanLessonCount };
  }, [chapters, outlineStats.orderedLessons, subject, accessMode, priceVnd, freePreviewCount]);

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCover(true);
      const url = await uploadFileToCloudinary(file);
      setThumbnailUrl(url);
      showSuccessToast("Đã tải ảnh bìa khóa học lên Cloudinary.");
    } catch (err: any) {
      showErrorToast(err.message || "Tải ảnh bìa thất bại.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleAddChapter = () => {
    const clean = newChapterTitle.trim();
    if (!clean) return;
    const ch: CourseChapter = {
      id: generateItemId("ch"),
      ...(newChapterGroup.trim() ? { groupTitle: newChapterGroup.trim() } : {}),
      title: clean,
      order: chapters.length,
    };
    setChapters((prev) => [...prev, ch]);
    setNewChapterTitle("");
  };

  const handleMoveChapter = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= chapters.length) return;
    const next = [...chapters];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setChapters(next.map((c, i) => ({ ...c, order: i })));
  };

  const handleDeleteChapter = (chapterId: string, deleteLessons = false) => {
    const chap = chapters.find((c) => c.id === chapterId);
    setChapters((prev) =>
      prev.filter((c) => c.id !== chapterId).map((c, i) => ({ ...c, order: i }))
    );
    if (deleteLessons) {
      const removedIds = lessons.filter((l) => l.chapterId === chapterId).map((l) => l.id);
      const removedSet = new Set(removedIds);
      setLessons((prev) =>
        prev
          .filter((l) => !removedSet.has(l.id))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((l, i) => ({ ...l, order: i }))
      );
      if (removedIds.length > 0) {
        setDeletedLessonIds((prev) => Array.from(new Set([...prev, ...removedIds])));
      }
      if (selectedLessonId && removedSet.has(selectedLessonId)) {
        setSelectedLessonId(null);
      }
      showSuccessToast(
        `Đã xóa chương "${chap?.title || ""}" và ${removedIds.length} bài giảng bên trong (Ctrl+Z để hoàn tác).`
      );
    } else {
      setLessons((prev) =>
        prev.map((l) => (l.chapterId === chapterId ? { ...l, chapterId: null } : l))
      );
      showSuccessToast(
        `Đã xóa vỏ chương "${chap?.title || ""}" (các bài giảng được giữ ở mục Chưa gắn Chương).`
      );
    }
    setConfirmDeleteChapterId(null);
  };

  const handleRenameGroup = (oldGroupTitle: string, nextTitleRaw: string) => {
    const nextTitle = nextTitleRaw.trim();
    setEditingGroupKey(null);
    if (!nextTitle || nextTitle === oldGroupTitle) return;
    const fallbackGroup = subject.trim() || "NỘI DUNG KHÓA HỌC";
    setChapters((prev) =>
      prev.map((c) =>
        (c.groupTitle?.trim() || fallbackGroup) === oldGroupTitle
          ? { ...c, groupTitle: nextTitle }
          : c
      )
    );
    showSuccessToast(`Đã đổi tên nhóm thành "${nextTitle}".`);
  };

  const handleMoveGroup = (groupTitle: string, dir: -1 | 1) => {
    const fallbackGroup = subject.trim() || "NỘI DUNG KHÓA HỌC";
    const sorted = [...chapters].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const buckets: Array<{ title: string; items: CourseChapter[] }> = [];
    const map = new Map<string, CourseChapter[]>();
    for (const c of sorted) {
      const g = c.groupTitle?.trim() || fallbackGroup;
      if (!map.has(g)) {
        const arr: CourseChapter[] = [];
        map.set(g, arr);
        buckets.push({ title: g, items: arr });
      }
      map.get(g)!.push(c);
    }
    const idx = buckets.findIndex((b) => b.title === groupTitle);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= buckets.length) return;
    const [moved] = buckets.splice(idx, 1);
    buckets.splice(target, 0, moved);
    setChapters(buckets.flatMap((b) => b.items).map((c, i) => ({ ...c, order: i })));
  };

  const handleQuickAddChapterInGroup = (groupTitle: string, grpId: string) => {
    const existingCount = chapters.filter(
      (c) => (c.groupTitle?.trim() || subject.trim() || "NỘI DUNG KHÓA HỌC") === groupTitle
    ).length;
    const newCh: CourseChapter = {
      id: generateItemId("ch"),
      groupTitle,
      title: `${existingCount + 1}. CHƯƠNG MỚI`,
      order: chapters.length,
    };
    setChapters((prev) => [...prev, newCh]);
    setExpandedAdminGroups((prev) => ({ ...prev, [grpId]: true }));
    setExpandedAdminChapters((prev) => ({ ...prev, [newCh.id]: true }));
    showSuccessToast(`Đã thêm chương mới vào nhóm "${groupTitle}".`);
  };

  const handleDeleteGroup = (groupTitle: string, deleteLessons: boolean) => {
    const fallbackGroup = subject.trim() || "NỘI DUNG KHÓA HỌC";
    const targetChapIds = new Set(
      chapters
        .filter((c) => (c.groupTitle?.trim() || fallbackGroup) === groupTitle)
        .map((c) => c.id)
    );
    setChapters((prev) =>
      prev.filter((c) => !targetChapIds.has(c.id)).map((c, i) => ({ ...c, order: i }))
    );
    if (deleteLessons) {
      const removedIds = lessons
        .filter((l) => l.chapterId && targetChapIds.has(l.chapterId))
        .map((l) => l.id);
      const removedSet = new Set(removedIds);
      setLessons((prev) =>
        prev
          .filter((l) => !removedSet.has(l.id))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((l, i) => ({ ...l, order: i }))
      );
      if (removedIds.length > 0) {
        setDeletedLessonIds((prev) => Array.from(new Set([...prev, ...removedIds])));
      }
      if (selectedLessonId && removedSet.has(selectedLessonId)) {
        setSelectedLessonId(null);
      }
      showSuccessToast(
        `Đã xóa nhóm "${groupTitle}" (${targetChapIds.size} chương & ${removedIds.length} bài, Ctrl+Z để hoàn tác).`
      );
    } else {
      setLessons((prev) =>
        prev.map((l) => (l.chapterId && targetChapIds.has(l.chapterId) ? { ...l, chapterId: null } : l))
      );
      showSuccessToast(`Đã xóa vỏ nhóm "${groupTitle}" (${targetChapIds.size} chương).`);
    }
    setConfirmDeleteGroupKey(null);
  };

  const handleRenameTopic = (chapterId: string, lessonIds: string[], nextTopicRaw: string) => {
    const nextTopic = nextTopicRaw.trim();
    setEditingTopicKey(null);
    if (!nextTopic || lessonIds.length === 0) return;
    const idSet = new Set(lessonIds);
    setLessons((prev) =>
      prev.map((l) => (l.chapterId === chapterId && idSet.has(l.id) ? { ...l, topicTitle: nextTopic } : l))
    );
    showSuccessToast(`Đã đổi tên chuyên đề thành "${nextTopic}" (${lessonIds.length} bài).`);
  };

  const handleDeleteTopic = (lessonIds: string[], topicLabel: string) => {
    if (lessonIds.length === 0) return;
    const idSet = new Set(lessonIds);
    setLessons((prev) =>
      prev
        .filter((l) => !idSet.has(l.id))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((l, i) => ({ ...l, order: i }))
    );
    setDeletedLessonIds((prev) => Array.from(new Set([...prev, ...lessonIds])));
    if (selectedLessonId && idSet.has(selectedLessonId)) {
      setSelectedLessonId(null);
    }
    setConfirmDeleteTopicKey(null);
    showSuccessToast(`Đã xóa chuyên đề "${topicLabel}" (${lessonIds.length} bài, Ctrl+Z để hoàn tác).`);
  };

  const handleDeleteAllOrphanLessons = () => {
    const validChapIds = new Set(chapters.map((c) => c.id));
    const orphanIds = lessons
      .filter((l) => !l.chapterId || !validChapIds.has(l.chapterId))
      .map((l) => l.id);
    if (orphanIds.length === 0) return;
    const delSet = new Set(orphanIds);
    setLessons((prev) =>
      prev
        .filter((l) => !delSet.has(l.id))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((l, i) => ({ ...l, order: i }))
    );
    setDeletedLessonIds((prev) => Array.from(new Set([...prev, ...orphanIds])));
    if (selectedLessonId && delSet.has(selectedLessonId)) {
      setSelectedLessonId(null);
    }
    setConfirmDeleteAllOrphans(false);
    setOrphanSectionExpanded(false);
    showSuccessToast(
      `Đã xóa sạch ${orphanIds.length} bài giảng chưa phân chương! Bấm "Lưu khóa học" để cập nhật lên Firebase (hoặc Ctrl+Z để hoàn tác).`
    );
  };

  const handleMoveAllOrphanLessons = (targetChapterId: string) => {
    if (!targetChapterId) return;
    const targetChap = chapters.find((c) => c.id === targetChapterId);
    const validChapIds = new Set(chapters.map((c) => c.id));
    let movedCount = 0;
    setLessons((prev) =>
      prev.map((l) => {
        if (!l.chapterId || !validChapIds.has(l.chapterId)) {
          movedCount += 1;
          return { ...l, chapterId: targetChapterId };
        }
        return l;
      })
    );
    setOrphanMoveTargetChapterId("");
    setOrphanSectionExpanded(false);
    setExpandedAdminChapters((prev) => ({ ...prev, [targetChapterId]: true }));
    showSuccessToast(
      `Đã chuyển toàn bộ ${movedCount} bài chưa phân chương vào "${targetChap?.title || "chương đích"}".`
    );
  };

  const handleAddLesson = (
    targetChapterId?: string | null,
    targetTopicTitle?: string,
    contentMode: "video" | "document_only" = "video"
  ) => {
    const isDocOnly = contentMode === "document_only";
    const newId = generateItemId("les");
    const nextOrder = lessons.length;
    const resolvedChapId = targetChapterId !== undefined ? targetChapterId : (chapters[0]?.id || null);
    const newLesson: CourseLesson = {
      id: newId,
      courseId: courseId || "",
      chapterId: resolvedChapId,
      topicTitle: targetTopicTitle || "",
      title: isDocOnly
        ? `Tài liệu ${nextOrder + 1}: Bộ tài liệu / Đề luyện PDF`
        : `Bài ${nextOrder + 1}: Video bài giảng mới`,
      description: isDocOnly ? "Tài liệu PDF đính kèm (không cần video)" : "",
      order: nextOrder,
      durationMinutes: 0,
      durationSeconds: 0,
      videoType: isDocOnly ? "iframe" : "youtube",
      videoUrl: "",
      accessType: isDocOnly ? "free" : "inherit_first_n",
      priceVnd: isDocOnly
        ? 0
        : Math.max(0, Math.floor(Number(defaultLessonPriceVnd) || 0)) || 25000,
      includedInCourseUnlock: true,
      materials: [],
    };
    setLessons((prev) => [...prev, newLesson]);
    setSelectedLessonId(newId);
    setLessonModeOverrideMap((prev) => ({ ...prev, [newId]: isDocOnly ? "document_only" : "video" }));
    if (!isDocOnly) {
      setRevealVideoUrlMap((prev) => ({ ...prev, [newId]: true }));
    }
    if (resolvedChapId) {
      const chap = chapters.find((c) => c.id === resolvedChapId);
      const grpName = chap?.groupTitle?.trim() || subject.trim() || "NỘI DUNG KHÓA HỌC";
      const grpMatch = adminHierarchy.groups.find((g) => g.title === grpName);
      if (grpMatch) setExpandedAdminGroups((prev) => ({ ...prev, [grpMatch.id]: true }));
      setExpandedAdminChapters((prev) => ({ ...prev, [resolvedChapId]: true }));
    }
    setShowVideoPreview(false);
    setActiveTab("curriculum");
  };

  const handleCurriculumDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const activeStr = String(active.id);
    const overStr = String(over.id);

    // 1. Reorder Chapters (and inherit target group if dragged into another group's chapter)
    if (activeStr.startsWith("chapter:") && overStr.startsWith("chapter:")) {
      const fromId = activeStr.slice("chapter:".length);
      const toId = overStr.slice("chapter:".length);
      setChapters((prev) => {
        const sorted = [...prev].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        const oldIdx = sorted.findIndex((c) => c.id === fromId);
        const newIdx = sorted.findIndex((c) => c.id === toId);
        if (oldIdx < 0 || newIdx < 0 || oldIdx === newIdx) return prev;
        const targetGroup = sorted[newIdx].groupTitle;
        const moved = arrayMove(sorted, oldIdx, newIdx).map((c, idx) =>
          c.id === fromId && targetGroup !== undefined
            ? { ...c, groupTitle: targetGroup, order: idx }
            : { ...c, order: idx }
        );
        return moved;
      });
      showSuccessToast("Đã kéo thả sắp xếp lại vị trí Chương!");
      return;
    }

    // 2. Reorder or Cross-Chapter Move Lessons
    if (activeStr.startsWith("lesson:")) {
      const fromLessonId = activeStr.slice("lesson:".length);

      if (overStr.startsWith("lesson:")) {
        const toLessonId = overStr.slice("lesson:".length);
        const ordered = [...outlineStats.orderedLessons];
        const oldIdx = ordered.findIndex((l) => l.id === fromLessonId);
        const newIdx = ordered.findIndex((l) => l.id === toLessonId);
        if (oldIdx < 0 || newIdx < 0 || oldIdx === newIdx) return;
        const targetLesson = ordered[newIdx];
        const reordered = arrayMove(ordered, oldIdx, newIdx).map((l, idx) =>
          l.id === fromLessonId
            ? {
                ...l,
                chapterId: targetLesson.chapterId ?? null,
                topicTitle: targetLesson.topicTitle || "",
                order: idx,
              }
            : { ...l, order: idx }
        );
        setLessons(reordered);
        showSuccessToast("Đã di chuyển bài học bằng kéo thả!");
        return;
      }

      if (overStr.startsWith("chapter:")) {
        const toChapterId = overStr.slice("chapter:".length);
        const targetChap = chapters.find((c) => c.id === toChapterId);
        setLessons((prev) =>
          prev
            .map((l) => (l.id === fromLessonId ? { ...l, chapterId: toChapterId } : l))
            .map((l, idx) => ({ ...l, order: idx }))
        );
        setExpandedAdminChapters((prev) => ({ ...prev, [toChapterId]: true }));
        showSuccessToast(`Đã chuyển bài sang chương "${targetChap?.title || "đích"}"!`);
      }
    }
  };

  const handleMaterialDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !selectedLesson?.materials?.length) return;
    const oldIdx = selectedLesson.materials.findIndex((m) => `mat:${m.id}` === String(active.id));
    const newIdx = selectedLesson.materials.findIndex((m) => `mat:${m.id}` === String(over.id));
    if (oldIdx < 0 || newIdx < 0 || oldIdx === newIdx) return;
    updateSelectedLesson({
      materials: arrayMove(selectedLesson.materials, oldIdx, newIdx),
    });
  };

  const handleBatchAddMaterialsFromText = () => {
    if (!selectedLesson || !batchMaterialLinksText.trim()) return;
    const lines = batchMaterialLinksText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const created: CourseLessonMaterial[] = [];
    for (const line of lines) {
      let label = "";
      let url = "";
      if (line.includes("|")) {
        const [left, ...rest] = line.split("|");
        label = left.trim();
        url = rest.join("|").trim();
      } else {
        url = line;
        const m = line.match(/\/([^/?#]+?)(?:\?|$)/);
        label = m?.[1] && m[1].length > 3 && m[1] !== "view" ? decodeURIComponent(m[1]) : `Tài liệu PDF #${(selectedLesson.materials?.length || 0) + created.length + 1}`;
      }
      if (!/^https?:\/\//i.test(url)) continue;
      created.push({
        id: generateItemId("mat"),
        label: label || `Tài liệu #${created.length + 1}`,
        type: /drive\.google\.com|\.pdf(\?|$)/i.test(url) ? "file" : "link",
        url,
      });
    }
    if (created.length === 0) {
      showErrorToast("Không tìm thấy đường dẫn https:// hợp lệ. Định dạng: Tên tài liệu | https://...");
      return;
    }
    updateSelectedLesson({
      materials: [...(selectedLesson.materials || []), ...created],
    });
    setBatchMaterialLinksText("");
    showSuccessToast(`Đã thêm nhanh ${created.length} tài liệu vào bài học!`);
  };

  const toggleBulkLessonId = (lessonId: string) => {
    setSelectedBulkIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const handleBulkMoveToChapter = () => {
    if (selectedBulkIds.length === 0) return;
    const targetId = bulkTargetChapterId || null;
    const idSet = new Set(selectedBulkIds);
    setLessons((prev) =>
      prev.map((l) => (idSet.has(l.id) ? { ...l, chapterId: targetId } : l))
    );
    showSuccessToast(`Đã chuyển ${selectedBulkIds.length} bài sang chương đã chọn.`);
    setSelectedBulkIds([]);
  };

  const handleBulkSetPrice = () => {
    if (selectedBulkIds.length === 0 || bulkPriceInput.trim() === "") return;
    const nextPrice = Math.max(0, Math.floor(Number(bulkPriceInput) || 0));
    const idSet = new Set(selectedBulkIds);
    setLessons((prev) =>
      prev.map((l) =>
        idSet.has(l.id)
          ? { ...l, priceVnd: nextPrice, accessType: nextPrice === 0 ? "free" : "inherit_first_n" }
          : l
      )
    );
    showSuccessToast(`Đã cập nhật giá ${nextPrice.toLocaleString("vi-VN")}đ cho ${selectedBulkIds.length} bài.`);
    setSelectedBulkIds([]);
    setBulkPriceInput("");
  };

  const handleBulkDeleteSelected = () => {
    if (selectedBulkIds.length === 0) return;
    const idSet = new Set(selectedBulkIds);
    setLessons((prev) =>
      prev
        .filter((l) => !idSet.has(l.id))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((l, idx) => ({ ...l, order: idx }))
    );
    setDeletedLessonIds((prev) => Array.from(new Set([...prev, ...selectedBulkIds])));
    if (selectedLessonId && idSet.has(selectedLessonId)) {
      setSelectedLessonId(null);
    }
    showSuccessToast(`Đã xóa ${selectedBulkIds.length} bài học đã chọn.`);
    setSelectedBulkIds([]);
  };

  const anyAdminTreeExpanded = useMemo(
    () =>
      Object.values(expandedAdminGroups).some(Boolean) ||
      Object.values(expandedAdminChapters).some(Boolean) ||
      Object.values(expandedAdminTopics).some(Boolean),
    [expandedAdminGroups, expandedAdminChapters, expandedAdminTopics]
  );

  const handleToggleExpandAllAdminTree = () => {
    if (anyAdminTreeExpanded) {
      setExpandedAdminGroups({});
      setExpandedAdminChapters({});
      setExpandedAdminTopics({});
      return;
    }
    const nextG: Record<string, boolean> = {};
    const nextC: Record<string, boolean> = {};
    adminHierarchy.groups.forEach((g) => {
      nextG[g.id] = true;
      g.chapters.forEach((c) => {
        nextC[c.chapter.id] = true;
      });
    });
    setExpandedAdminGroups(nextG);
    setExpandedAdminChapters(nextC);
  };

  const handleApplyDefaultPriceToPaidLessons = () => {
    const targetPrice = Math.max(0, Math.floor(Number(defaultLessonPriceVnd) || 0));
    setLessons((prev) =>
      prev.map((l, idx) => {
        const isFree = isLessonEffectivelyFree(
          { accessMode, priceVnd: accessMode === "paid" ? priceVnd : 0, freePreviewCount },
          { accessType: l.accessType, order: idx }
        );
        return isFree ? l : { ...l, priceVnd: targetPrice };
      })
    );
    showSuccessToast(`Đã cập nhật giá ${targetPrice.toLocaleString("vi-VN")}đ cho các video trả phí.`);
  };

  const updateSelectedLesson = (patch: Partial<CourseLesson>) => {
    if (!selectedLessonId) return;
    setLessons((prev) =>
      prev.map((l) => (l.id === selectedLessonId ? { ...l, ...patch } : l))
    );
  };

  const handleMoveLesson = (lessonId: string, dir: -1 | 1) => {
    const ordered = outlineStats.orderedLessons;
    const idx = ordered.findIndex((l) => l.id === lessonId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= ordered.length) return;
    const next = [...ordered];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setLessons(next.map((l, i) => ({ ...l, order: i })));
  };

  const handleDeleteLesson = (lessonId: string) => {
    setLessons((prev) =>
      prev
        .filter((l) => l.id !== lessonId)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((l, i) => ({ ...l, order: i }))
    );
    setDeletedLessonIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
    if (selectedLessonId === lessonId) {
      const remaining = lessons.filter((l) => l.id !== lessonId);
      setSelectedLessonId(remaining[0]?.id || null);
    }
  };

  const handleUploadLessonVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedLesson) return;
    const targetLessonId = selectedLesson.id;
    try {
      setUploadingVideo(true);
      const [localMeta, url] = await Promise.all([
        probeClientVideoDuration(file),
        uploadFileToCloudinary(file),
      ]);
      const patch: Partial<CourseLesson> = {
        videoUrl: url,
        videoType: "cloudinary",
      };
      if (localMeta && localMeta.durationSeconds > 0) {
        patch.durationSeconds = localMeta.durationSeconds;
        patch.durationMinutes = localMeta.durationMinutes;
      }
      setLessons((prev) =>
        prev.map((l) => (l.id === targetLessonId ? { ...l, ...patch } : l))
      );
      applyDetectedLessonTitle(targetLessonId, file.name);
      setRevealVideoUrlMap((prev) => ({ ...prev, [targetLessonId]: false }));
      if (!localMeta) {
        void probeDurationForLesson(targetLessonId, url, "cloudinary", false);
      }
      showSuccessToast(
        localMeta
          ? `Đã upload video (${formatDurationClock(localMeta.durationSeconds, localMeta.durationMinutes)}) và tự động ẩn URL gốc.`
          : "Đã upload video lên Cloudinary và tự động ẩn URL gốc."
      );
    } catch (err: any) {
      showErrorToast(err.message || "Upload video thất bại. Hãy dùng link kho lưu/YouTube/Drive nếu vượt giới hạn.");
    } finally {
      setUploadingVideo(false);
      e.target.value = "";
    }
  };

  const handleUploadMaterialFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedLesson) return;
    try {
      setUploadingMaterial(true);
      const url = await uploadFileToCloudinary(file);
      const mat: CourseLessonMaterial = {
        id: generateItemId("mat"),
        label: file.name.replace(/\.[^/.]+$/, ""),
        type: "file",
        url,
        fileName: file.name,
      };
      updateSelectedLesson({
        materials: [...(selectedLesson.materials || []), mat],
      });
      showSuccessToast("Đã đính kèm tài liệu.");
    } catch (err: any) {
      showErrorToast(err.message || "Tải tài liệu thất bại.");
    } finally {
      setUploadingMaterial(false);
      e.target.value = "";
    }
  };

  const handleAddLinkMaterial = () => {
    if (!selectedLesson) return;
    const mat: CourseLessonMaterial = {
      id: generateItemId("mat"),
      label: "Tài liệu tham khảo",
      type: "link",
      url: "https://",
    };
    updateSelectedLesson({
      materials: [...(selectedLesson.materials || []), mat],
    });
  };

  const handleSave = async (overrideStatus?: CourseStatus) => {
    if (!title.trim()) {
      showErrorToast("Vui lòng nhập tên khóa học.");
      setActiveTab("info");
      return;
    }

    const cleanPrice = accessMode === "paid" ? Math.max(0, Math.floor(Number(priceVnd) || 0)) : 0;
    if (accessMode === "paid" && cleanPrice <= 0) {
      showErrorToast(
        "Chế độ 'Thu phí trọn khóa' yêu cầu Học phí > 0đ. Nếu bạn muốn vào khóa Free và trả phí từng video, hãy chọn chế độ 'Khóa Free • Tính tiền theo video'."
      );
      setActiveTab("info");
      return;
    }

    const emptyTitleLesson = lessons.find((l) => !l.title.trim());
    if (emptyTitleLesson) {
      showErrorToast("Có bài giảng chưa có tiêu đề. Vui lòng kiểm tra lại.");
      setSelectedLessonId(emptyTitleLesson.id);
      setActiveTab("curriculum");
      return;
    }

    try {
      setSaving(true);
      if (liveEditorSnapshotRef.current) {
        const preSaveRes = await saveLocalCourseSnapshot({
          courseKey: historyCourseKey,
          snapshot: liveEditorSnapshotRef.current,
          reason: "pre_save",
        });
        setLocalHistoryList(preSaveRes.all);
        if (preSaveRes.entry) setLastLocalSavedAt(preSaveRes.entry.savedAt);
      }
      const savedId = await saveCourseWithLessons({
        courseId,
        courseData: {
          title: title.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          thumbnailUrl: thumbnailUrl.trim(),
          subject: subject.trim(),
          gradeCategory: gradeCategory.trim(),
          instructorName: instructorName.trim() || "DkTEST Studio",
          status: overrideStatus || status,
          isFeatured,
          accessMode,
          priceVnd: cleanPrice,
          defaultLessonPriceVnd: Math.max(0, Math.floor(Number(defaultLessonPriceVnd) || 0)),
          originalPriceVnd:
            accessMode === "paid" && originalPriceVnd > cleanPrice
              ? Math.floor(originalPriceVnd)
              : undefined,
          salesEnabled,
          unlockFullPolicy,
          freePreviewCount: Math.max(0, Math.floor(Number(freePreviewCount) || 0)),
          allowSingleLessonPurchase:
            accessMode === "per_video" ? true : allowSingleLessonPurchase,
          paidVideoPreviewEnabled,
          paidVideoPreviewSeconds: Math.max(
            30,
            Math.min(1800, Math.floor(Number(paidVideoPreviewSeconds) || 180))
          ),
          unlockResourcesWithVideo,
          unlockMaterialsWithVideo,
          unlockExamsWithVideo,
          resourceUnlockScope,
          chapters: chapters.map((c, idx) => ({
            ...c,
            ...(c.groupTitle?.trim() ? { groupTitle: c.groupTitle.trim() } : {}),
            order: idx,
          })),
        } as Omit<
          Course,
          "id" | "lessonOutline" | "lessonCount" | "freeLessonCount" | "paidLessonCount" | "totalDurationMinutes"
        >,
        lessons: outlineStats.orderedLessons,
        deletedLessonIds,
      });

      setDeletedLessonIds([]);
      if (overrideStatus) setStatus(overrideStatus);
      showSuccessToast("Đã lưu khóa học và chương trình bài giảng thành công!");
      if (!courseId) {
        navigate(`/admin/courses/${savedId}/edit`, { replace: true });
      }
    } catch (err: any) {
      console.error("Save course error:", err);
      showErrorToast(err.message || "Không thể lưu khóa học.");
    } finally {
      setSaving(false);
    }
  };

  const handleGrantOrRevoke = async (action: "grant" | "revoke") => {
    if (!courseId) return;
    if (!grantStudentUid.trim()) {
      showErrorToast("Vui lòng nhập Student UID (từ trang Quản lý Học sinh / Ví).");
      return;
    }
    try {
      setGrantBusy(true);
      const res = await grantOrRevokeCourseEntitlementApi(
        grantStudentUid.trim(),
        courseId,
        grantLessonId || null,
        action,
        grantReason.trim() || `Admin ${action} course entitlement`
      );
      showSuccessToast(
        res.message ||
          (action === "grant" ? "Đã cấp quyền truy cập cho học sinh." : "Đã thu hồi quyền truy cập.")
      );
      setPurchasesRefreshSignal((s) => s + 1);
    } catch (err: any) {
      showErrorToast(err.message || "Thao tác cấp/thu hồi quyền thất bại.");
    } finally {
      setGrantBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center space-y-3">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-bold text-slate-500">Đang tải dữ liệu khóa học...</p>
      </div>
    );
  }

  const isSelectedUrlRevealed = selectedLesson ? Boolean(revealVideoUrlMap[selectedLesson.id]) : false;
  const hasSelectedVideoUrl = Boolean(selectedLesson?.videoUrl?.trim());
  const isProbingSelected = selectedLesson ? Boolean(probingLessonMap[selectedLesson.id]) : false;

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-24">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/admin/courses"
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            title="Quay lại danh sách khóa học"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white truncate">
                {isEditMode ? title || "Chỉnh sửa khóa học" : "Tạo khóa học mới"}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  status === "published"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                }`}
              >
                {status === "published" ? "Đang mở" : status === "archived" ? "Lưu trữ" : "Bản nháp"}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
              <span>
                {outlineStats.lessonCount} video ({outlineStats.freeLessonCount} miễn phí /{" "}
                {outlineStats.paidLessonCount} trả phí) •{" "}
                {formatDurationClock(outlineStats.totalDurationSeconds, outlineStats.totalDurationMinutes)} •{" "}
                {accessMode === "paid"
                  ? `Trọn khóa ${(Number(priceVnd) || 0).toLocaleString("vi-VN")}đ`
                  : accessMode === "per_video"
                  ? `Vào khóa Free • Thu phí theo video`
                  : "Miễn phí toàn bộ"}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 font-black text-[11px]">
                <Coins className="w-3 h-3 text-amber-600" />
                <span>
                  Tổng chi cả khóa: {costSummary.totalFullCourseCostVnd.toLocaleString("vi-VN")}đ
                </span>
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Undo (Ctrl+Z) / Redo (Ctrl+Y) + 2-Min Local Backup History */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              disabled={undoCount === 0}
              onClick={handleUndo}
              title="Hoàn tác thao tác trước (Ctrl+Z)"
              className="px-2.5 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Hoàn tác</span>
              {undoCount > 0 && (
                <span className="px-1 py-0.2 rounded bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-black">
                  {undoCount}
                </span>
              )}
            </button>
            <button
              type="button"
              disabled={redoCount === 0}
              onClick={handleRedo}
              title="Làm lại thao tác (Ctrl+Y)"
              className="px-2 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowHistoryModal(true)}
            title="Lịch sử sao lưu cục bộ gần đây (tự động lưu mỗi 2 phút)"
            className="px-3 py-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <History className="w-4 h-4" />
            <span>Lịch sử ({localHistoryList.length})</span>
          </button>

          {isEditMode && courseId && (
            <>
              <button
                type="button"
                onClick={async () => {
                  const ok = await safeCopyText(buildCourseShareUrl(courseId));
                  if (ok) {
                    setCopiedKey("course");
                    setTimeout(() => setCopiedKey(null), 2000);
                    showSuccessToast("Đã sao chép link chia sẻ khóa học (kèm ảnh preview)!");
                  }
                }}
                className="px-3.5 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1.5 hover:bg-blue-100 cursor-pointer"
              >
                {copiedKey === "course" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
                <span>Chia sẻ khóa</span>
              </button>
              <Link
                to={`/student/courses/${courseId}`}
                target="_blank"
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100"
              >
                <Eye className="w-4 h-4" />
                <span>Xem trang học sinh</span>
              </Link>
            </>
          )}
          {status !== "published" && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave("published")}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Lưu &amp; Xuất bản</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Đang lưu..." : "Lưu khóa học"}</span>
          </button>
        </div>
      </div>

      {/* Local Auto-Backup Recovery Banner if a newer local snapshot exists after page reload */}
      {!dismissedRecoveryBanner &&
        localHistoryList[0] &&
        (!loadedFromServerAtRef.current ||
          new Date(localHistoryList[0].savedAt).getTime() >
            new Date(loadedFromServerAtRef.current).getTime() + 15000) &&
        liveEditorSnapshotRef.current &&
        localHistoryList[0].fingerprint !==
          computeCourseSnapshotFingerprint(liveEditorSnapshotRef.current) && (
          <div className="px-4 py-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-semibold">
              <History className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Phát hiện bản sao lưu cục bộ gần đây lúc{" "}
                <strong>
                  {new Date(localHistoryList[0].savedAt).toLocaleTimeString("vi-VN")} (
                  {localHistoryList[0].lessonCount} bài)
                </strong>{" "}
                khác với dữ liệu vừa tải.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleRestoreLocalSnapshot(localHistoryList[0])}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold cursor-pointer"
              >
                Khôi phục ngay
              </button>
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 text-amber-800 dark:text-amber-200 font-bold cursor-pointer"
              >
                Xem lịch sử
              </button>
              <button
                type="button"
                onClick={() => setDismissedRecoveryBanner(true)}
                className="p-1 text-amber-600 hover:text-amber-900 cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("info")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "info"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>1. Thông tin, Học phí &amp; Cơ chế thu tiền</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("curriculum")}
          className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
            activeTab === "curriculum"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
          }`}
        >
          <Video className="w-4 h-4" />
          <span>2. Phân cấp Chương, Chuyên đề &amp; Video ({lessons.length})</span>
        </button>

        {isEditMode && (
          <button
            type="button"
            onClick={() => setActiveTab("entitlements")}
            className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
              activeTab === "entitlements"
                ? "bg-blue-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>3. Cấp / Thu hồi quyền học viên</span>
          </button>
        )}
      </div>

      {/* TAB 1: METADATA & TUITION CONFIG */}
      {activeTab === "info" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Basic Info */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <BookOpen className="w-5 h-5 text-blue-600" />
              <h2 className="font-black text-slate-900 dark:text-white">Thông tin cơ bản khóa học</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tên khóa học <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Bổ trợ Kiến thức Toán 12 &amp; Casio Giải Nhanh"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Mã khóa học
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="VD: VACT-2027"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Môn học (Nhóm tầng 1)
                  </label>
                  <input
                    list="course-subject-presets"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                  <datalist id="course-subject-presets">
                    {SUBJECT_PRESETS.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Đối tượng
                  </label>
                  <input
                    list="course-grade-presets"
                    value={gradeCategory}
                    onChange={(e) => setGradeCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium"
                  />
                  <datalist id="course-grade-presets">
                    {GRADE_PRESETS.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Giảng viên / Biên soạn
                  </label>
                  <input
                    type="text"
                    value={instructorName}
                    onChange={(e) => setInstructorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Trạng thái xuất bản
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as CourseStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="draft">Bản nháp (Chỉ Admin thấy)</option>
                    <option value="published">Đang mở (Công khai Học sinh)</option>
                    <option value="archived">Lưu trữ (Ẩn khỏi danh sách)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Mô tả khóa học &amp; Mục tiêu đầu ra
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Giới thiệu nội dung trọng tâm, lộ trình video, tài liệu &amp; đề luyện tập..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Ảnh bìa khóa học
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="https://... hoặc upload ảnh"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                  <label className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 shrink-0">
                    <ImageIcon className="w-4 h-4" />
                    <span>{uploadingCover ? "Đang tải..." : "Upload ảnh"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadCover}
                      disabled={uploadingCover}
                      className="hidden"
                    />
                  </label>
                </div>
                {thumbnailUrl && (
                  <img
                    src={thumbnailUrl}
                    alt="Thumbnail preview"
                    className="mt-2.5 h-32 w-full max-w-xs object-cover rounded-2xl border border-slate-200 dark:border-slate-700"
                  />
                )}
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded accent-blue-600"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Đánh dấu Khóa học Nổi bật (hiển thị đầu danh sách)
                </span>
              </label>
            </div>
          </div>

          {/* Right: 3-Mode Monetization Settings */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
              <h2 className="font-black text-slate-900 dark:text-white">Cơ chế thu phí &amp; Mở khóa khóa học</h2>
            </div>

            {/* 3 Modes Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAccessMode("free")}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  accessMode === "free"
                    ? "border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30 shadow-xs"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Miễn phí toàn bộ</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">Vào khóa &amp; xem mọi video đều 0đ.</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAccessMode("per_video");
                  setAllowSingleLessonPurchase(true);
                }}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  accessMode === "per_video"
                    ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30 shadow-xs"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-indigo-700 dark:text-indigo-300">
                  <Coins className="w-3.5 h-3.5" />
                  <span>Khóa Free • Trả theo video</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Vào khóa 0đ, học thử N bài đầu, xem video trả phí phải trả tiền từng bài.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAccessMode("paid")}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  accessMode === "paid"
                    ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 shadow-xs"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black text-blue-700 dark:text-blue-300">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Thu phí trọn khóa</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Mua gói cả khóa (vẫn có N bài đầu free &amp; tùy chọn mua lẻ).
                </p>
              </button>
            </div>

            {accessMode === "free" ? (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1.5">
                <p className="font-black">Chế độ MIỄN PHÍ 100%</p>
                <p className="leading-relaxed">
                  Mọi học sinh đã đăng nhập đều xem được toàn bộ video và tài liệu trong khóa này mà không cần thanh toán.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {accessMode === "paid" ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Học phí trọn khóa (VNĐ) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        min={1000}
                        step={1000}
                        value={priceVnd}
                        onChange={(e) => setPriceVnd(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full px-3.5 py-2 rounded-xl border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/30 text-sm font-black text-blue-700 dark:text-blue-300"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Giá gốc gạch ngang (tuỳ chọn)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={originalPriceVnd}
                        onChange={(e) => setOriginalPriceVnd(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-3">
                    <div>
                      <div className="text-xs font-black text-indigo-900 dark:text-indigo-200">
                        Chế độ Khóa học Miễn phí • Tính tiền theo từng Video
                      </div>
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-0.5">
                        Trang khóa học sẽ <strong>KHÔNG</strong> hiện nút &ldquo;Mở khóa khóa học • 0đ&rdquo;. Học sinh vào xem danh sách bài học tự do, mở xem bài Free và thanh toán riêng từng bài giảng trả phí.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-end gap-2">
                      <div className="flex-1">
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          Giá mặc định gợi ý mỗi video (VNĐ)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={defaultLessonPriceVnd}
                          onChange={(e) => setDefaultLessonPriceVnd(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-3 py-2 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-xs font-black"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyDefaultPriceToPaidLessons}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0"
                      >
                        Áp dụng cho bài trả phí
                      </button>
                    </div>
                  </div>
                )}

                {/* Free preview initial N videos */}
                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>Số video đầu tiên học thử MIỄN PHÍ</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={freePreviewCount}
                      onChange={(e) => setFreePreviewCount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                      className="w-20 px-2.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-sm font-black text-center"
                    />
                  </div>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90 leading-relaxed">
                    Đặt <strong>0</strong> nếu muốn thu phí ngay từ video đầu tiên. Ở Tab 2, bạn vẫn có thể ép riêng từng video luôn Free hoặc luôn Trả phí.
                  </p>
                </div>

                {/* Paid Video Timed Preview Toggle (e.g., 3 minutes free watch on ALL paid videos) */}
                <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Xem trước video trả phí (giới hạn thời gian)</span>
                      </div>
                      <p className="text-[11px] text-amber-900/80 dark:text-amber-300/90 leading-relaxed">
                        Khi bật, mọi video thu phí đều cho phép học sinh đã đăng nhập xem trước đúng theo{" "}
                        <strong>thời gian thực xem</strong> của video đó (mặc định <strong>3 phút</strong>), hết giờ tự khóa và yêu cầu thanh toán. Tài liệu PDF đính kèm vẫn bị khóa đến khi mua.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={paidVideoPreviewEnabled}
                      onClick={() => setPaidVideoPreviewEnabled((prev) => !prev)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-black transition-all cursor-pointer border ${
                        paidVideoPreviewEnabled
                          ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      {paidVideoPreviewEnabled ? "ĐANG BẬT (ON)" : "ĐANG TẮT (OFF)"}
                    </button>
                  </div>

                  {paidVideoPreviewEnabled && (
                    <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/50 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                          Thời lượng xem trước mỗi video trả phí:
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={30}
                            max={1800}
                            step={30}
                            value={paidVideoPreviewSeconds}
                            onChange={(e) =>
                              setPaidVideoPreviewSeconds(
                                Math.max(30, Math.min(1800, Math.floor(Number(e.target.value) || 180)))
                              )
                            }
                            className="w-20 px-2 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs font-black text-center"
                          />
                          <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                            giây ({Math.floor(paidVideoPreviewSeconds / 60)}p
                            {paidVideoPreviewSeconds % 60 > 0 ? ` ${paidVideoPreviewSeconds % 60}s` : ""})
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { sec: 60, label: "1 phút" },
                          { sec: 180, label: "3 phút (Mặc định)" },
                          { sec: 300, label: "5 phút" },
                          { sec: 600, label: "10 phút" },
                        ].map((preset) => (
                          <button
                            key={preset.sec}
                            type="button"
                            onClick={() => setPaidVideoPreviewSeconds(preset.sec)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              paidVideoPreviewSeconds === preset.sec
                                ? "bg-amber-600 text-white border-amber-600"
                                : "bg-white dark:bg-slate-900 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800 hover:bg-amber-100/70"
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Unlock policy when mode === "paid" */}
                {accessMode === "paid" && (
                  <div className="space-y-2">
                    <label className="block text-xs font-black text-slate-800 dark:text-slate-200">
                      Khi học sinh thanh toán Unlock cả khóa:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label
                        className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                          unlockFullPolicy === "unlock_all_videos"
                            ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30"
                            : "border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        <input
                          type="radio"
                          name="unlockFullPolicy"
                          checked={unlockFullPolicy === "unlock_all_videos"}
                          onChange={() => setUnlockFullPolicy("unlock_all_videos")}
                          className="mt-0.5 accent-indigo-600"
                        />
                        <div className="text-xs">
                          <div className="font-black text-slate-900 dark:text-white">Mở FULL toàn bộ video</div>
                          <p className="text-[10px] text-slate-500 mt-0.5">Xem hết tất cả bài hiện có &amp; tương lai.</p>
                        </div>
                      </label>

                      <label
                        className={`flex items-start gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                          unlockFullPolicy === "unlock_course_only"
                            ? "border-indigo-500 bg-indigo-50/60 dark:bg-indigo-950/30"
                            : "border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        <input
                          type="radio"
                          name="unlockFullPolicy"
                          checked={unlockFullPolicy === "unlock_course_only"}
                          onChange={() => setUnlockFullPolicy("unlock_course_only")}
                          className="mt-0.5 accent-indigo-600"
                        />
                        <div className="text-xs">
                          <div className="font-black text-slate-900 dark:text-white">Theo cờ từng video</div>
                          <p className="text-[10px] text-slate-500 mt-0.5">Video VIP ngoài gói vẫn mua lẻ riêng.</p>
                        </div>
                      </label>
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {accessMode === "paid" && (
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allowSingleLessonPurchase}
                        onChange={(e) => setAllowSingleLessonPurchase(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded accent-indigo-600"
                      />
                      <span className="text-xs text-slate-700 dark:text-slate-300">
                        <strong>Cho phép mua lẻ từng video trả phí</strong> ngay cả khi chưa mua cả khóa
                      </span>
                    </label>
                  )}

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={salesEnabled}
                      onChange={(e) => setSalesEnabled(e.target.checked)}
                      className="w-4 h-4 mt-0.5 rounded accent-emerald-600"
                    />
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      <strong>Mở cổng thanh toán Ví DkTEST &amp; Voucher</strong>
                    </span>
                  </label>
                </div>

                {/* Resource (Materials / Linked Exams) Unlock Rules when student unlocks video(s) */}
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/80 dark:border-indigo-800/70 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                        <Unlock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Quy tắc mở khóa Tài liệu &amp; Bài thi theo Video</span>
                      </div>
                      <p className="text-[11px] text-indigo-800/80 dark:text-indigo-300/80 mt-0.5">
                        Bật/tắt việc tự động mở tài liệu PDF và bài thi luyện tập khi học sinh đã mở khóa video.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={unlockResourcesWithVideo}
                      onClick={() => setUnlockResourcesWithVideo((prev) => !prev)}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                        unlockResourcesWithVideo
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {unlockResourcesWithVideo ? "ĐANG BẬT (ON)" : "ĐANG TẮT (OFF)"}
                    </button>
                  </div>

                  {unlockResourcesWithVideo ? (
                    <div className="space-y-2.5 pt-2 border-t border-indigo-200/60 dark:border-indigo-800/60">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                          <input
                            type="checkbox"
                            checked={unlockMaterialsWithVideo}
                            onChange={(e) => setUnlockMaterialsWithVideo(e.target.checked)}
                            className="w-4 h-4 rounded accent-indigo-600"
                          />
                          <span>Mở khóa Tài liệu (PDF / Link)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200">
                          <input
                            type="checkbox"
                            checked={unlockExamsWithVideo}
                            onChange={(e) => setUnlockExamsWithVideo(e.target.checked)}
                            className="w-4 h-4 rounded accent-indigo-600"
                          />
                          <span>Mở khóa Bài thi đính kèm</span>
                        </label>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-black text-slate-700 dark:text-slate-300">
                          Điều kiện mở khóa tài liệu / bài thi:
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {(
                            [
                              "any_video_in_topic",
                              "same_lesson",
                              "full_topic",
                              "full_chapter",
                              "full_course",
                            ] as CourseResourceUnlockScope[]
                          ).map((scopeKey) => {
                            const meta = COURSE_RESOURCE_SCOPE_META[scopeKey];
                            const selected = resourceUnlockScope === scopeKey;
                            return (
                              <label
                                key={scopeKey}
                                className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all ${
                                  selected
                                    ? "border-indigo-500 bg-white dark:bg-slate-900 shadow-2xs"
                                    : "border-indigo-200/60 dark:border-indigo-900/60 bg-white/50 dark:bg-slate-900/40 hover:bg-white dark:hover:bg-slate-900"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="resourceUnlockScope"
                                  checked={selected}
                                  onChange={() => setResourceUnlockScope(scopeKey)}
                                  className="mt-0.5 accent-indigo-600"
                                />
                                <div className="text-xs leading-snug">
                                  <div className="font-black text-slate-900 dark:text-white">
                                    {meta.label}
                                  </div>
                                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    {meta.description}
                                  </p>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                      Khi tắt (OFF), học sinh mở khóa video lẻ sẽ <strong>không</strong> tự động mở tài liệu hoặc bài thi đính kèm (chỉ mở khi sở hữu trọn khóa học hoặc khóa học miễn phí).
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Total Course Cost Breakdown Box */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 via-blue-50/60 to-indigo-50/70 dark:from-slate-800/80 dark:to-blue-950/30 border border-blue-200/80 dark:border-blue-800/70 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>Tổng tiền học sinh phải chi cho toàn bộ khóa</span>
                </div>
                <span className="text-lg font-black text-blue-700 dark:text-blue-300">
                  {costSummary.totalFullCourseCostVnd.toLocaleString("vi-VN")}đ
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-slate-500 font-semibold">Số video trả phí</div>
                  <div className="font-black text-slate-900 dark:text-white mt-0.5">
                    {costSummary.paidLessonsCount} trả phí / {costSummary.freeLessonsCount} free
                  </div>
                </div>
                <div className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-slate-500 font-semibold">Tổng nếu mua lẻ từng bài</div>
                  <div className="font-black text-indigo-700 dark:text-indigo-300 mt-0.5">
                    {costSummary.paidLessonsSumVnd.toLocaleString("vi-VN")}đ
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700">
                  <div className="text-slate-500 font-semibold">
                    {accessMode === "paid"
                      ? costSummary.excludedVipLessonsCount > 0
                        ? "Gồm bài VIP ngoài gói"
                        : "Tiết kiệm mua trọn khóa"
                      : "Hình thức tính tổng"}
                  </div>
                  <div className="font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {accessMode === "free"
                      ? "Miễn phí 0đ"
                      : accessMode === "per_video"
                      ? "Cộng dồn các bài trả phí"
                      : costSummary.excludedVipLessonsCount > 0
                      ? `+${costSummary.excludedVipLessonsSumVnd.toLocaleString("vi-VN")}đ (${costSummary.excludedVipLessonsCount} bài)`
                      : costSummary.comboSavingsVnd > 0
                      ? `Giảm ${costSummary.comboSavingsVnd.toLocaleString("vi-VN")}đ`
                      : "Trọn gói 1 lần"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HIERARCHICAL CURRICULUM, CHAPTERS & LESSONS */}
      {activeTab === "curriculum" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Visual 3-Level Hierarchy Tree matching Student Syllabus */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 text-sm">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Cây phân cấp &amp; Video ({outlineStats.orderedLessons.length})</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tầng 1 (Nhóm) → Tầng 2 (Chương) → Tầng 3 (Chuyên đề) • Tổng{" "}
                  <strong className="text-blue-600 dark:text-blue-400">
                    {formatDurationClock(
                      outlineStats.totalDurationSeconds,
                      outlineStats.totalDurationMinutes
                    )}
                  </strong>{" "}
                  •{" "}
                  <strong className="text-amber-700 dark:text-amber-300">
                    Tổng chi: {costSummary.totalFullCourseCostVnd.toLocaleString("vi-VN")}đ
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {outlineStats.orderedLessons.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const res = deduplicateCourseLessonsMaterials(lessons, {
                          dedupeAcrossTopic: false,
                        });
                        if (res.removedCount === 0) {
                          showSuccessToast(
                            "Không còn tài liệu trùng link hoặc trùng tên trên từng bài học!"
                          );
                          return;
                        }
                        setLessons(res.lessons);
                        showSuccessToast(
                          `Đã dọn sạch ${res.removedCount} tài liệu trùng link/tên trên ${res.affectedLessonCount} bài (Ctrl+Z để hoàn tác, nhớ bấm Lưu khóa học)!`
                        );
                      }}
                      title="Tự động nhận diện chung link Drive/URL hoặc trùng tên tài liệu trên mỗi bài để loại bỏ"
                      className="px-2.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Dọn trùng TL</span>
                    </button>
                    <button
                      type="button"
                      disabled={bulkProbing}
                      onClick={() => void handleBulkProbeAllLessons()}
                      title="Tự động đo chuẩn thời lượng từ URL video cho các bài chưa đo"
                      className="px-2.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 hover:bg-blue-100 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      {bulkProbing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>Đo thời lượng</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleAddLesson(undefined, undefined, "document_only")}
                  title="Tạo mục chỉ chứa Tài liệu PDF / Đề luyện (không cần gắn Video)"
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>+ Tài liệu</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddLesson(undefined, undefined, "video")}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 shadow-sm shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Video</span>
                </button>
              </div>
            </div>

            {/* Chapter Quick Creator */}
            <div className="space-y-2 p-3 rounded-2xl bg-blue-50/50 dark:bg-slate-800/50 border border-blue-200/70 dark:border-slate-700">
              <div className="text-[10px] font-black uppercase text-blue-700 dark:text-blue-300">
                Tạo Chương (Tầng 2) • Hỗ trợ kéo-thả biểu tượng ⋮⋮ để đổi vị trí
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  list="course-editor-group-suggestions"
                  value={newChapterGroup}
                  onChange={(e) => setNewChapterGroup(e.target.value)}
                  placeholder={`Nhóm tầng 1 (VD: ${subject || "TOÁN HỌC"})`}
                  className="sm:col-span-5 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                />
                <datalist id="course-editor-group-suggestions">
                  {adminHierarchy.groups.map((g) => (
                    <option key={g.id} value={g.title} />
                  ))}
                </datalist>
                <input
                  type="text"
                  value={newChapterTitle}
                  onChange={(e) => setNewChapterTitle(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddChapter()}
                  placeholder="Tên Chương (VD: 1. CHUYÊN ĐỀ NỀN TẢNG)"
                  className="sm:col-span-7 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleAddChapter}
                className="w-full py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Thêm chương vào khóa</span>
              </button>
            </div>

            {/* Search + Expand/Collapse All + Bulk Select Toolbar */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={curriculumSearch}
                    onChange={(e) => setCurriculumSearch(e.target.value)}
                    placeholder="Tìm nhanh chương, chuyên đề, bài học..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                  />
                  {curriculumSearch && (
                    <button
                      type="button"
                      onClick={() => setCurriculumSearch("")}
                      className="p-0.5 text-slate-400 hover:text-slate-600 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleToggleExpandAllAdminTree}
                  title={anyAdminTreeExpanded ? "Thu gọn tất cả" : "Mở rộng tất cả"}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <ChevronsUpDown className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {anyAdminTreeExpanded ? "Thu gọn" : "Mở rộng"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkSelectMode((v) => {
                      if (v) setSelectedBulkIds([]);
                      return !v;
                    });
                  }}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer ${
                    bulkSelectMode
                      ? "bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-800 dark:text-amber-200"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Chọn nhiều</span>
                </button>
              </div>

              {bulkSelectMode && selectedBulkIds.length > 0 && (
                <div className="p-2.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-black text-amber-900 dark:text-amber-200">
                    <span>Đang chọn {selectedBulkIds.length} bài học</span>
                    <button
                      type="button"
                      onClick={() => setSelectedBulkIds([])}
                      className="underline cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={bulkTargetChapterId}
                      onChange={(e) => setBulkTargetChapterId(e.target.value)}
                      className="flex-1 min-w-[140px] px-2 py-1.5 rounded-lg border border-amber-300 bg-white dark:bg-slate-900 text-[11px] font-bold"
                    >
                      <option value="">Chuyển về: Chưa gắn chương</option>
                      {chapters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleBulkMoveToChapter}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Chuyển chương
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={bulkPriceInput}
                      onChange={(e) => setBulkPriceInput(e.target.value)}
                      placeholder="Đặt giá mới (VD: 49 hoặc 0)"
                      className="flex-1 min-w-[120px] px-2 py-1.5 rounded-lg border border-amber-300 bg-white dark:bg-slate-900 text-[11px] font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleBulkSetPrice}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Đổi giá
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkDeleteSelected}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Xóa ({selectedBulkIds.length})
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3-Level Visual Tree with Drag-and-Drop (Default Collapsed) */}
            <DndContext
              sensors={dndSensors}
              collisionDetection={closestCenter}
              onDragEnd={handleCurriculumDragEnd}
            >
              <SortableContext
                items={[
                  ...chapters.map((c) => `chapter:${c.id}`),
                  ...outlineStats.orderedLessons.map((l) => `lesson:${l.id}`),
                ]}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                  {adminHierarchy.groups.length === 0 && adminHierarchy.orphanLessonCount === 0 ? (
                    <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 space-y-2">
                      <PlayCircle className="w-9 h-9 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-slate-500">
                        Chưa có Chương hoặc Bài học nào. Hãy tạo Chương, bấm &ldquo;+ Video&rdquo; hoặc &ldquo;+ Tài liệu&rdquo;.
                      </p>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddLesson(undefined, undefined, "video")}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          + Tạo video đầu tiên
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddLesson(undefined, undefined, "document_only")}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          + Tạo mục tài liệu
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Prominent Quick-Cleanup Banner for Unassigned / Orphan Lessons */}
                      {adminHierarchy.orphanLessonCount > 0 && (
                        <div className="rounded-2xl border border-rose-300 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/35 p-3 space-y-2.5 shadow-xs">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setOrphanSectionExpanded((v) => !v)}
                              className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                            >
                              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                              <div className="min-w-0">
                                <div className="text-xs font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5 flex-wrap">
                                  <span>Bài giảng chưa phân chương ({adminHierarchy.orphanLessonCount})</span>
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-200/80 dark:bg-rose-900/70 text-rose-800 dark:text-rose-200">
                                    {orphanSectionExpanded ? "Thu gọn" : "Xem danh sách"}
                                  </span>
                                </div>
                                <p className="text-[10px] text-rose-700/90 dark:text-rose-300/85 mt-0.5">
                                  Các bài cũ hoặc bài chưa gắn chương. Có thể xóa sạch 1 chạm hoặc chuyển nhanh vào chương (luôn Ctrl+Z được).
                                </p>
                              </div>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              {confirmDeleteAllOrphans ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={handleDeleteAllOrphanLessons}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black shadow-xs cursor-pointer whitespace-nowrap"
                                  >
                                    Xác nhận xóa {adminHierarchy.orphanLessonCount} bài
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteAllOrphans(false)}
                                    className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteAllOrphans(true)}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black flex items-center gap-1 shadow-xs cursor-pointer whitespace-nowrap"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Xóa sạch ({adminHierarchy.orphanLessonCount})</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {chapters.length > 0 && (
                            <div className="flex items-center gap-1.5 pt-1 border-t border-rose-200/70 dark:border-rose-900/60">
                              <FolderInput className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                              <select
                                value={orphanMoveTargetChapterId}
                                onChange={(e) => setOrphanMoveTargetChapterId(e.target.value)}
                                className="flex-1 min-w-0 px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-800 dark:text-slate-100"
                              >
                                <option value="">Chuyển tất cả vào chương...</option>
                                {chapters.map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.groupTitle ? `[${c.groupTitle}] ` : ""}
                                    {c.title}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                disabled={!orphanMoveTargetChapterId}
                                onClick={() => handleMoveAllOrphanLessons(orphanMoveTargetChapterId)}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                Chuyển tất cả
                              </button>
                            </div>
                          )}

                          {orphanSectionExpanded && (
                            <div className="space-y-1.5 pt-1.5 max-h-[300px] overflow-y-auto pr-0.5">
                              {bulkSelectMode && (
                                <div className="flex items-center justify-between px-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const orphanIds = adminHierarchy.orphanTopics.flatMap((t) =>
                                        t.lessons.map((e) => e.lesson.id)
                                      );
                                      setSelectedBulkIds((prev) =>
                                        Array.from(new Set([...prev, ...orphanIds]))
                                      );
                                    }}
                                    className="text-[10px] font-black text-amber-700 dark:text-amber-300 underline cursor-pointer"
                                  >
                                    Chọn toàn bộ {adminHierarchy.orphanLessonCount} bài chưa phân chương
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAddLesson(null)}
                                    className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    + Video
                                  </button>
                                </div>
                              )}
                              {adminHierarchy.orphanTopics.map((topic) => (
                                <div
                                  key={topic.id}
                                  className="rounded-xl border border-rose-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800"
                                >
                                  {topic.lessons.map(({ lesson, globalIdx }) => {
                                    const isSelected = lesson.id === selectedLessonId;
                                    const isFreeEff = isLessonEffectivelyFree(
                                      {
                                        accessMode,
                                        priceVnd: accessMode === "paid" ? priceVnd : 0,
                                        freePreviewCount,
                                      },
                                      lesson
                                    );
                                    return (
                                      <div
                                        key={lesson.id}
                                        onClick={() => {
                                          if (bulkSelectMode) {
                                            toggleBulkLessonId(lesson.id);
                                            return;
                                          }
                                          setSelectedLessonId(lesson.id);
                                          setShowVideoPreview(false);
                                        }}
                                        className={`p-2 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                                          isSelected
                                            ? "bg-blue-50/80 dark:bg-blue-950/30"
                                            : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                                        }`}
                                      >
                                        <div className="flex items-start gap-1.5 min-w-0 flex-1">
                                          {bulkSelectMode && (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                toggleBulkLessonId(lesson.id);
                                              }}
                                              className="mt-0.5 text-amber-600 shrink-0 cursor-pointer"
                                            >
                                              {selectedBulkIds.includes(lesson.id) ? (
                                                <CheckSquare className="w-4 h-4" />
                                              ) : (
                                                <Square className="w-4 h-4 text-slate-400" />
                                              )}
                                            </button>
                                          )}
                                          <div className="min-w-0 flex-1 space-y-0.5">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-black">
                                                #{globalIdx + 1}
                                              </span>
                                              <span
                                                className={`px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                                  isFreeEff
                                                    ? "bg-emerald-100 text-emerald-700"
                                                    : "bg-indigo-100 text-indigo-800"
                                                }`}
                                              >
                                                {isFreeEff
                                                  ? "Miễn phí"
                                                  : `${(lesson.priceVnd || 0).toLocaleString("vi-VN")}đ`}
                                              </span>
                                              <span className="text-[10px] text-slate-500">
                                                ⏱ {formatDurationClock(lesson.durationSeconds, lesson.durationMinutes || 0)}
                                              </span>
                                            </div>
                                            <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                                              {lesson.title}
                                            </div>
                                          </div>
                                        </div>
                                        <div
                                          className="flex items-center gap-1 shrink-0"
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteLesson(lesson.id)}
                                            title="Xóa bài giảng này (Ctrl+Z hoàn tác)"
                                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 cursor-pointer"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {adminHierarchy.groups.map((grp, grpIdx) => {
                        const q = curriculumSearch.trim().toLowerCase();
                        const grpChaptersFiltered = q
                          ? grp.chapters.filter(
                              (chNode) =>
                                grp.title.toLowerCase().includes(q) ||
                                chNode.chapter.title.toLowerCase().includes(q) ||
                                chNode.topics.some(
                                  (tp) =>
                                    tp.title.toLowerCase().includes(q) ||
                                    tp.lessons.some(({ lesson }) =>
                                      lesson.title.toLowerCase().includes(q)
                                    )
                                )
                            )
                          : grp.chapters;
                        if (q && grpChaptersFiltered.length === 0) return null;

                        const isGrpExpanded = Boolean(q) || Boolean(expandedAdminGroups[grp.id]);
                        const isEditingThisGroup = editingGroupKey === grp.id;
                        const isConfirmingDeleteGrp = confirmDeleteGroupKey === grp.id;

                        return (
                          <div key={grp.id} className="space-y-2">
                            {/* Level 1 Group Header (Rename, Reorder Group, Quick +Chapter, Delete Group) */}
                            <div className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-2.5 py-2 shadow-xs space-y-1.5">
                              <div className="flex items-center justify-between gap-1.5">
                                {isEditingThisGroup ? (
                                  <div className="flex items-center gap-1 flex-1 min-w-0">
                                    <input
                                      type="text"
                                      autoFocus
                                      value={editingGroupDraft}
                                      onChange={(e) => setEditingGroupDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") handleRenameGroup(grp.title, editingGroupDraft);
                                        if (e.key === "Escape") setEditingGroupKey(null);
                                      }}
                                      className="flex-1 min-w-0 px-2 py-0.5 rounded bg-white text-slate-900 text-xs font-black"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleRenameGroup(grp.title, editingGroupDraft)}
                                      className="p-1 rounded bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer"
                                      title="Lưu tên nhóm"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingGroupKey(null)}
                                      className="p-1 rounded bg-white/20 hover:bg-white/30 text-white cursor-pointer"
                                      title="Hủy"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedAdminGroups((prev) => ({
                                        ...prev,
                                        [grp.id]: !isGrpExpanded,
                                      }))
                                    }
                                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                                  >
                                    {isGrpExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                    <span className="text-[11px] font-black uppercase tracking-wide truncate">
                                      {grp.title}
                                    </span>
                                    <span className="text-[10px] font-bold bg-white/20 px-1.5 py-0.5 rounded-full shrink-0">
                                      {grpChaptersFiltered.length}c • {grp.totalLessons}b
                                    </span>
                                  </button>
                                )}

                                {!isEditingThisGroup && (
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleQuickAddChapterInGroup(grp.title, grp.id)}
                                      title="Thêm chương mới trực tiếp vào nhóm này"
                                      className="px-1.5 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                      <span className="hidden sm:inline">Chương</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingGroupKey(grp.id);
                                        setEditingGroupDraft(grp.title);
                                      }}
                                      title="Đổi tên nhóm tầng 1"
                                      className="p-1 rounded-lg hover:bg-white/20 text-white/90 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={grpIdx === 0}
                                      onClick={() => handleMoveGroup(grp.title, -1)}
                                      title="Đưa cả nhóm lên trên"
                                      className="p-1 rounded-lg hover:bg-white/20 text-white/90 disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={grpIdx === adminHierarchy.groups.length - 1}
                                      onClick={() => handleMoveGroup(grp.title, 1)}
                                      title="Đưa cả nhóm xuống dưới"
                                      className="p-1 rounded-lg hover:bg-white/20 text-white/90 disabled:opacity-30 cursor-pointer"
                                    >
                                      <ArrowDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDeleteGroupKey(isConfirmingDeleteGrp ? null : grp.id)
                                      }
                                      title="Xóa nhóm này"
                                      className="p-1 rounded-lg hover:bg-rose-500/80 text-white/90 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {isConfirmingDeleteGrp && (
                                <div className="pt-1.5 border-t border-white/20 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                                  <span className="font-bold text-white/95">
                                    Xóa nhóm ({grp.chapters.length} chương, {grp.totalLessons} bài)?
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteGroup(grp.title, true)}
                                      className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer"
                                    >
                                      Xóa nhóm + {grp.totalLessons} bài
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteGroup(grp.title, false)}
                                      className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer"
                                    >
                                      Chỉ xóa vỏ
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteGroupKey(null)}
                                      className="px-2 py-1 rounded bg-white/20 hover:bg-white/30 text-white font-bold cursor-pointer"
                                    >
                                      Hủy
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>

                            {isGrpExpanded && (
                              <div className="space-y-2.5 pl-1.5 sm:pl-2">
                                {grpChaptersFiltered.map((chNode) => {
                                  const { chapter, chapterIdx, topics, lessonCount } = chNode;
                                  const isChapExpanded =
                                    Boolean(q) || Boolean(expandedAdminChapters[chapter.id]);
                                  const isConfirmingDeleteChap = confirmDeleteChapterId === chapter.id;
                                  return (
                                    <SortableDndItem
                                      key={chapter.id}
                                      id={`chapter:${chapter.id}`}
                                      data={{ type: "chapter", chapterId: chapter.id }}
                                    >
                                      {({ attributes, listeners, isDragging, isOver }) => (
                                        <div
                                          className={`rounded-2xl border overflow-hidden transition-all ${
                                            isDragging
                                              ? "border-blue-500 shadow-lg ring-2 ring-blue-400/50 bg-blue-50"
                                              : isOver
                                              ? "border-amber-400 ring-2 ring-amber-300/60 bg-amber-50/40"
                                              : "border-blue-200 dark:border-blue-800/60 bg-blue-50/40 dark:bg-slate-900"
                                          }`}
                                        >
                                          {/* Level 2 Chapter Bar */}
                                          <div className="px-2.5 py-2 bg-blue-50 dark:bg-blue-950/50 border-b border-blue-100 dark:border-blue-900/50 space-y-1.5">
                                            <div className="flex items-center justify-between gap-1">
                                              <DragHandleButton
                                                attributes={attributes}
                                                listeners={listeners}
                                                title="Kéo để sắp xếp lại vị trí Chương"
                                              />
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setExpandedAdminChapters((prev) => ({
                                                    ...prev,
                                                    [chapter.id]: !isChapExpanded,
                                                  }))
                                                }
                                                className="p-1 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg cursor-pointer shrink-0"
                                                title={isChapExpanded ? "Thu gọn chương" : "Mở rộng chương"}
                                              >
                                                {isChapExpanded ? (
                                                  <ChevronUp className="w-3.5 h-3.5" />
                                                ) : (
                                                  <ChevronDown className="w-3.5 h-3.5" />
                                                )}
                                              </button>
                                              <input
                                                type="text"
                                                value={chapter.title}
                                                onChange={(e) =>
                                                  setChapters((prev) =>
                                                    prev.map((item) =>
                                                      item.id === chapter.id
                                                        ? { ...item, title: e.target.value }
                                                        : item
                                                    )
                                                  )
                                                }
                                                className="flex-1 min-w-0 bg-transparent text-xs font-black uppercase text-blue-950 dark:text-blue-100 focus:outline-none focus:bg-white/80 dark:focus:bg-slate-800 px-1 py-0.5 rounded"
                                              />
                                              <div className="flex items-center gap-0.5 shrink-0">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleAddLesson(chapter.id, undefined, "document_only")
                                                  }
                                                  title="Thêm mục chỉ Tài liệu PDF vào chương này"
                                                  className="px-1.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                                >
                                                  <FileText className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleAddLesson(chapter.id, undefined, "video")
                                                  }
                                                  title="Thêm video vào chương này"
                                                  className="px-1.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                                                >
                                                  <Plus className="w-3 h-3" />
                                                  <span className="hidden sm:inline">Video</span>
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleMoveChapter(chapterIdx, -1)}
                                                  disabled={chapterIdx === 0}
                                                  className="p-1 text-slate-500 disabled:opacity-30 cursor-pointer"
                                                >
                                                  <ArrowUp className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleMoveChapter(chapterIdx, 1)}
                                                  disabled={chapterIdx === chapters.length - 1}
                                                  className="p-1 text-slate-500 disabled:opacity-30 cursor-pointer"
                                                >
                                                  <ArrowDown className="w-3 h-3" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    if (lessonCount === 0) {
                                                      handleDeleteChapter(chapter.id, true);
                                                    } else {
                                                      setConfirmDeleteChapterId(
                                                        isConfirmingDeleteChap ? null : chapter.id
                                                      );
                                                    }
                                                  }}
                                                  className="p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                                                  title="Xóa chương (tùy chọn xóa luôn bài giảng bên trong)"
                                                >
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            </div>

                                            {/* Quick Group Switcher + Stats */}
                                            <div className="flex items-center gap-1.5 pl-7">
                                              <select
                                                value={chapter.groupTitle?.trim() || grp.title}
                                                onChange={(e) => {
                                                  const chosen = e.target.value;
                                                  setChapters((prev) =>
                                                    prev.map((item) =>
                                                      item.id === chapter.id
                                                        ? { ...item, groupTitle: chosen }
                                                        : item
                                                    )
                                                  );
                                                }}
                                                title="Chuyển nhanh chương này sang Nhóm tầng 1 khác"
                                                className="flex-1 min-w-0 bg-white/90 dark:bg-slate-900 px-2 py-0.5 rounded border border-blue-200/80 dark:border-slate-700 text-[10px] font-bold text-blue-700 dark:text-blue-300"
                                              >
                                                {adminHierarchy.groups.map((gOpt) => (
                                                  <option key={gOpt.id} value={gOpt.title}>
                                                    Nhóm: {gOpt.title}
                                                  </option>
                                                ))}
                                              </select>
                                              <span className="text-[10px] font-bold text-slate-500 shrink-0">
                                                {lessonCount} bài
                                                {chNode.chapterCostVnd > 0
                                                  ? ` • ${chNode.chapterCostVnd.toLocaleString("vi-VN")}đ`
                                                  : ""}
                                              </span>
                                            </div>

                                            {/* Inline 2-option Chapter Delete Bar (no surprise orphan dumping!) */}
                                            {isConfirmingDeleteChap && (
                                              <div className="ml-7 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                                                <span className="font-bold text-rose-800 dark:text-rose-200">
                                                  Xóa chương này ({lessonCount} bài)?
                                                </span>
                                                <div className="flex items-center gap-1">
                                                  <button
                                                    type="button"
                                                    onClick={() => handleDeleteChapter(chapter.id, true)}
                                                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer"
                                                  >
                                                    Xóa chương + {lessonCount} bài
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleDeleteChapter(chapter.id, false)}
                                                    className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-600 text-white font-bold cursor-pointer"
                                                  >
                                                    Chỉ xóa vỏ
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteChapterId(null)}
                                                    className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold cursor-pointer"
                                                  >
                                                    Hủy
                                                  </button>
                                                </div>
                                              </div>
                                            )}
                                          </div>

                                          {/* Level 3 Topics inside Chapter */}
                                          {isChapExpanded && (
                                            <div className="p-2 space-y-2 bg-white/90 dark:bg-slate-900/90">
                                              {topics.length === 0 ? (
                                                <div className="flex gap-1.5">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleAddLesson(chapter.id, undefined, "video")
                                                    }
                                                    className="flex-1 py-2 rounded-xl border border-dashed border-blue-300 dark:border-blue-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50/70 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                                  >
                                                    <Plus className="w-3.5 h-3.5" />
                                                    <span>+ Video</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleAddLesson(
                                                        chapter.id,
                                                        undefined,
                                                        "document_only"
                                                      )
                                                    }
                                                    className="flex-1 py-2 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50/70 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                                                  >
                                                    <FileText className="w-3.5 h-3.5" />
                                                    <span>+ Chỉ Tài liệu</span>
                                                  </button>
                                                </div>
                                              ) : (
                                                topics.map((topic) => {
                                                  const topicLessonsFiltered = q
                                                    ? topic.lessons.filter(
                                                        ({ lesson }) =>
                                                          topic.title.toLowerCase().includes(q) ||
                                                          chapter.title.toLowerCase().includes(q) ||
                                                          grp.title.toLowerCase().includes(q) ||
                                                          lesson.title.toLowerCase().includes(q)
                                                      )
                                                    : topic.lessons;
                                                  if (q && topicLessonsFiltered.length === 0)
                                                    return null;

                                                  const isTopicExpanded =
                                                    Boolean(q) ||
                                                    Boolean(expandedAdminTopics[topic.id]);
                                                  const defaultTopicName =
                                                    topic.lessons[0]?.lesson.topicTitle?.trim() || "";
                                                  const topicLessonIds = topic.lessons.map((e) => e.lesson.id);
                                                  const isEditingThisTopic = editingTopicKey === topic.id;
                                                  const isConfirmingDeleteTopic =
                                                    confirmDeleteTopicKey === topic.id;
                                                  const allTopicSelected =
                                                    topicLessonIds.length > 0 &&
                                                    topicLessonIds.every((id) =>
                                                      selectedBulkIds.includes(id)
                                                    );

                                                  return (
                                                    <div
                                                      key={topic.id}
                                                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
                                                    >
                                                      <div className="px-2.5 py-2 bg-slate-50/80 dark:bg-slate-800/50 space-y-1.5">
                                                        <div className="flex items-center justify-between gap-1">
                                                          {isEditingThisTopic ? (
                                                            <div className="flex items-center gap-1 flex-1 min-w-0">
                                                              <input
                                                                type="text"
                                                                autoFocus
                                                                value={editingTopicDraft}
                                                                onChange={(e) =>
                                                                  setEditingTopicDraft(e.target.value)
                                                                }
                                                                onKeyDown={(e) => {
                                                                  if (e.key === "Enter") {
                                                                    handleRenameTopic(
                                                                      chapter.id,
                                                                      topicLessonIds,
                                                                      editingTopicDraft
                                                                    );
                                                                  }
                                                                  if (e.key === "Escape") {
                                                                    setEditingTopicKey(null);
                                                                  }
                                                                }}
                                                                className="flex-1 min-w-0 px-2 py-0.5 rounded border border-blue-400 bg-white dark:bg-slate-900 text-[11px] font-bold"
                                                              />
                                                              <button
                                                                type="button"
                                                                onClick={() =>
                                                                  handleRenameTopic(
                                                                    chapter.id,
                                                                    topicLessonIds,
                                                                    editingTopicDraft
                                                                  )
                                                                }
                                                                className="p-1 rounded bg-emerald-600 text-white cursor-pointer"
                                                              >
                                                                <Check className="w-3 h-3" />
                                                              </button>
                                                              <button
                                                                type="button"
                                                                onClick={() => setEditingTopicKey(null)}
                                                                className="p-1 rounded bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-200 cursor-pointer"
                                                              >
                                                                <X className="w-3 h-3" />
                                                              </button>
                                                            </div>
                                                          ) : (
                                                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                                              {bulkSelectMode && (
                                                                <button
                                                                  type="button"
                                                                  title="Chọn/Bỏ chọn cả chuyên đề này"
                                                                  onClick={() => {
                                                                    setSelectedBulkIds((prev) =>
                                                                      allTopicSelected
                                                                        ? prev.filter(
                                                                            (id) =>
                                                                              !topicLessonIds.includes(id)
                                                                          )
                                                                        : Array.from(
                                                                            new Set([
                                                                              ...prev,
                                                                              ...topicLessonIds,
                                                                            ])
                                                                          )
                                                                    );
                                                                  }}
                                                                  className="text-amber-600 shrink-0 cursor-pointer"
                                                                >
                                                                  {allTopicSelected ? (
                                                                    <CheckSquare className="w-3.5 h-3.5" />
                                                                  ) : (
                                                                    <Square className="w-3.5 h-3.5 text-slate-400" />
                                                                  )}
                                                                </button>
                                                              )}
                                                              <button
                                                                type="button"
                                                                onClick={() =>
                                                                  setExpandedAdminTopics((prev) => ({
                                                                    ...prev,
                                                                    [topic.id]: !isTopicExpanded,
                                                                  }))
                                                                }
                                                                className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                                                              >
                                                                {isTopicExpanded ? (
                                                                  <ChevronUp className="w-3 h-3 text-slate-400 shrink-0" />
                                                                ) : (
                                                                  <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                                                                )}
                                                                <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                                                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">
                                                                  {topic.title}
                                                                </span>
                                                                <span className="text-[10px] font-bold text-slate-400 shrink-0">
                                                                  ({topicLessonsFiltered.length})
                                                                </span>
                                                              </button>
                                                            </div>
                                                          )}

                                                          {!isEditingThisTopic && (
                                                            <div className="flex items-center gap-0.5 shrink-0">
                                                              <button
                                                                type="button"
                                                                onClick={() => {
                                                                  setEditingTopicKey(topic.id);
                                                                  setEditingTopicDraft(defaultTopicName || topic.title);
                                                                }}
                                                                title="Đổi tên chuyên đề cho cả nhóm bài"
                                                                className="p-1 rounded-lg hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                                                              >
                                                                <Edit3 className="w-3 h-3" />
                                                              </button>
                                                              <button
                                                                type="button"
                                                                onClick={() =>
                                                                  handleAddLesson(
                                                                    chapter.id,
                                                                    defaultTopicName,
                                                                    "document_only"
                                                                  )
                                                                }
                                                                title="Thêm mục chỉ Tài liệu vào chuyên đề này"
                                                                className="px-1.5 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold cursor-pointer"
                                                              >
                                                                + TL
                                                              </button>
                                                              <button
                                                                type="button"
                                                                onClick={() =>
                                                                  handleAddLesson(
                                                                    chapter.id,
                                                                    defaultTopicName,
                                                                    "video"
                                                                  )
                                                                }
                                                                title="Thêm video cùng chuyên đề"
                                                                className="px-1.5 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[10px] font-bold cursor-pointer"
                                                              >
                                                                + Video
                                                              </button>
                                                              <button
                                                                type="button"
                                                                onClick={() =>
                                                                  setConfirmDeleteTopicKey(
                                                                    isConfirmingDeleteTopic ? null : topic.id
                                                                  )
                                                                }
                                                                title="Xóa toàn bộ bài trong chuyên đề này"
                                                                className="p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-500 cursor-pointer"
                                                              >
                                                                <Trash2 className="w-3 h-3" />
                                                              </button>
                                                            </div>
                                                          )}
                                                        </div>

                                                        {isConfirmingDeleteTopic && (
                                                          <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-2 text-[10px]">
                                                            <span className="font-bold text-rose-800 dark:text-rose-200">
                                                              Xóa chuyên đề ({topicLessonIds.length} bài)?
                                                            </span>
                                                            <div className="flex items-center gap-1">
                                                              <button
                                                                type="button"
                                                                onClick={() =>
                                                                  handleDeleteTopic(topicLessonIds, topic.title)
                                                                }
                                                                className="px-2 py-0.5 rounded bg-rose-600 text-white font-black cursor-pointer"
                                                              >
                                                                Xóa {topicLessonIds.length} bài
                                                              </button>
                                                              <button
                                                                type="button"
                                                                onClick={() => setConfirmDeleteTopicKey(null)}
                                                                className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold cursor-pointer"
                                                              >
                                                                Hủy
                                                              </button>
                                                            </div>
                                                          </div>
                                                        )}
                                                      </div>

                                                      {isTopicExpanded && (
                                                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                                          {topicLessonsFiltered.map(
                                                            ({ lesson, globalIdx }) => {
                                                              const isFreeEff =
                                                                isLessonEffectivelyFree(
                                                                  {
                                                                    accessMode,
                                                                    priceVnd:
                                                                      accessMode === "paid"
                                                                        ? priceVnd
                                                                        : 0,
                                                                    freePreviewCount,
                                                                  },
                                                                  lesson
                                                                );
                                                              const isSelected =
                                                                lesson.id === selectedLessonId;
                                                              const isDocOnly =
                                                                resolveLessonContentMode(
                                                                  lesson,
                                                                  lessonModeOverrideMap
                                                                ) === "document_only";
                                                              return (
                                                                <SortableDndItem
                                                                  key={lesson.id}
                                                                  id={`lesson:${lesson.id}`}
                                                                  data={{
                                                                    type: "lesson",
                                                                    lessonId: lesson.id,
                                                                  }}
                                                                >
                                                                  {({
                                                                    attributes: lesAttr,
                                                                    listeners: lesListeners,
                                                                    isDragging: lesDragging,
                                                                  }) => (
                                                                    <div
                                                                      onClick={() => {
                                                                        if (bulkSelectMode) {
                                                                          toggleBulkLessonId(
                                                                            lesson.id
                                                                          );
                                                                          return;
                                                                        }
                                                                        setSelectedLessonId(
                                                                          lesson.id
                                                                        );
                                                                        setShowVideoPreview(false);
                                                                      }}
                                                                      className={`p-2 flex items-start justify-between gap-1.5 cursor-pointer transition-colors ${
                                                                        lesDragging
                                                                          ? "bg-blue-100/80 shadow-md"
                                                                          : isSelected
                                                                          ? "bg-blue-50/90 dark:bg-blue-950/40 ring-1 ring-inset ring-blue-400"
                                                                          : "hover:bg-slate-50 dark:hover:bg-slate-800/30"
                                                                      }`}
                                                                    >
                                                                      <div className="flex items-start gap-1.5 min-w-0 flex-1">
                                                                        {bulkSelectMode ? (
                                                                          <button
                                                                            type="button"
                                                                            onClick={(e) => {
                                                                              e.stopPropagation();
                                                                              toggleBulkLessonId(
                                                                                lesson.id
                                                                              );
                                                                            }}
                                                                            className="mt-0.5 text-amber-600 shrink-0 cursor-pointer"
                                                                          >
                                                                            {selectedBulkIds.includes(
                                                                              lesson.id
                                                                            ) ? (
                                                                              <CheckSquare className="w-4 h-4" />
                                                                            ) : (
                                                                              <Square className="w-4 h-4 text-slate-400" />
                                                                            )}
                                                                          </button>
                                                                        ) : (
                                                                          <DragHandleButton
                                                                            attributes={lesAttr}
                                                                            listeners={lesListeners}
                                                                            title="Kéo để sắp xếp hoặc chuyển bài sang chương khác"
                                                                            className="mt-0.5"
                                                                          />
                                                                        )}

                                                                        <div className="min-w-0 flex-1 space-y-1">
                                                                          <div className="flex items-center gap-1 flex-wrap">
                                                                            <span className="px-1.5 py-0.5 rounded bg-slate-900 dark:bg-slate-700 text-white text-[10px] font-black">
                                                                              #{globalIdx + 1}
                                                                            </span>
                                                                            <span
                                                                              className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                                                                                isFreeEff
                                                                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                                                                  : "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                                                                              }`}
                                                                            >
                                                                              {isFreeEff
                                                                                ? "Miễn phí"
                                                                                : `Trả phí ${(lesson.priceVnd || 0).toLocaleString("vi-VN")}đ`}
                                                                            </span>
                                                                            {isDocOnly ? (
                                                                              <span className="px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[9px] font-black">
                                                                                📄 Tài liệu (
                                                                                {lesson.materials
                                                                                  ?.length || 0}
                                                                                )
                                                                              </span>
                                                                            ) : probingLessonMap[
                                                                                lesson.id
                                                                              ] ? (
                                                                              <span className="text-[10px] text-blue-600 font-bold flex items-center gap-0.5">
                                                                                <Loader2 className="w-3 h-3 animate-spin" />
                                                                                Đang đo...
                                                                              </span>
                                                                            ) : (
                                                                              <span className="text-[10px] text-slate-500 font-semibold">
                                                                                ⏱{" "}
                                                                                {formatDurationClock(
                                                                                  lesson.durationSeconds,
                                                                                  lesson.durationMinutes ||
                                                                                    0
                                                                                )}
                                                                              </span>
                                                                            )}
                                                                          </div>
                                                                          <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                                                                            {lesson.title ||
                                                                              "(Chưa đặt tiêu đề)"}
                                                                          </div>
                                                                          {!lesson.videoUrl &&
                                                                            !isDocOnly && (
                                                                              <div className="text-[10px] text-rose-500 font-bold">
                                                                                ⚠ Chưa gắn video
                                                                                hoặc tài liệu
                                                                              </div>
                                                                            )}
                                                                        </div>
                                                                      </div>

                                                                      <div
                                                                        className="flex flex-col gap-1 shrink-0"
                                                                        onClick={(e) =>
                                                                          e.stopPropagation()
                                                                        }
                                                                      >
                                                                        <div className="flex items-center gap-0.5">
                                                                          <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                              handleMoveLesson(
                                                                                lesson.id,
                                                                                -1
                                                                              )
                                                                            }
                                                                            disabled={globalIdx === 0}
                                                                            className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                                                                            title="Đưa lên"
                                                                          >
                                                                            <ArrowUp className="w-3 h-3" />
                                                                          </button>
                                                                          <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                              handleMoveLesson(
                                                                                lesson.id,
                                                                                1
                                                                              )
                                                                            }
                                                                            disabled={
                                                                              globalIdx ===
                                                                              outlineStats
                                                                                .orderedLessons
                                                                                .length -
                                                                                1
                                                                            }
                                                                            className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                                                                            title="Đưa xuống"
                                                                          >
                                                                            <ArrowDown className="w-3 h-3" />
                                                                          </button>
                                                                          <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                              handleDeleteLesson(
                                                                                lesson.id
                                                                              )
                                                                            }
                                                                            className="p-1 rounded bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800 text-rose-600 dark:text-rose-400 cursor-pointer"
                                                                            title="Xóa nhanh bài này (Ctrl+Z hoàn tác)"
                                                                          >
                                                                            <Trash2 className="w-3 h-3" />
                                                                          </button>
                                                                        </div>
                                                                      </div>
                                                                    </div>
                                                                  )}
                                                                </SortableDndItem>
                                                              );
                                                            }
                                                          )}
                                                        </div>
                                                      )}
                                                    </div>
                                                  );
                                                })
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </SortableDndItem>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </>
              )}
            </div>
              </SortableContext>
            </DndContext>
          </div>

          {/* Right Panel: Selected Lesson Detailed Settings */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
            {!selectedLesson ? (
              <div className="py-16 text-center space-y-3 text-slate-500">
                <Video className="w-12 h-12 mx-auto text-slate-300" />
                <p className="text-sm font-bold">Chọn một bài giảng ở cột trái hoặc bấm &ldquo;Thêm video&rdquo;.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
                  <div>
                    <span className="text-[11px] font-black uppercase text-blue-600">
                      Đang sửa Bài #{selectedLesson.order + 1}
                    </span>
                    <h3 className="font-black text-base text-slate-900 dark:text-white">
                      {selectedLesson.title || "Bài giảng chưa đặt tên"}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {isEditMode && courseId && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await safeCopyText(buildCourseShareUrl(courseId, selectedLesson.id));
                          if (ok) {
                            setCopiedKey(`lesson_${selectedLesson.id}`);
                            setTimeout(() => setCopiedKey(null), 2000);
                            showSuccessToast("Đã sao chép link chia sẻ video này (kèm ảnh preview)!");
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1 hover:bg-blue-100 cursor-pointer"
                      >
                        {copiedKey === `lesson_${selectedLesson.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        <span>Chia sẻ video</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteLesson(selectedLesson.id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa bài</span>
                    </button>
                  </div>
                </div>

                {/* Title, Chapter, Topic, Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                  <div className="sm:col-span-12">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tiêu đề video bài giảng <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={selectedLesson.title}
                      onChange={(e) => updateSelectedLesson({ title: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"
                    />
                    {suggestedTitleMap[selectedLesson.id] &&
                      suggestedTitleMap[selectedLesson.id] !== selectedLesson.title.trim() && (
                        <div className="mt-1.5 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px]">
                          <span className="text-blue-800 dark:text-blue-200 font-semibold truncate flex items-center gap-1.5 min-w-0">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate">
                              Gợi ý từ link: <strong>{suggestedTitleMap[selectedLesson.id]}</strong>
                            </span>
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const picked = suggestedTitleMap[selectedLesson.id];
                                if (!picked) return;
                                autoDetectedTitleMapRef.current[selectedLesson.id] = picked;
                                updateSelectedLesson({ title: picked });
                                setSuggestedTitleMap((prev) => {
                                  const next = { ...prev };
                                  delete next[selectedLesson.id];
                                  return next;
                                });
                                showSuccessToast(`Đã áp dụng tiêu đề: "${picked}"`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                            >
                              Áp dụng
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSuggestedTitleMap((prev) => {
                                  const next = { ...prev };
                                  delete next[selectedLesson.id];
                                  return next;
                                })
                              }
                              className="px-1.5 py-1 rounded-lg text-slate-400 hover:text-slate-700 font-bold cursor-pointer"
                              title="Bỏ qua gợi ý"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      )}
                  </div>

                  <div className="sm:col-span-5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Thuộc Chương (Tầng 2)
                    </label>
                    <select
                      value={selectedLesson.chapterId || ""}
                      onChange={(e) => updateSelectedLesson({ chapterId: e.target.value || null })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                    >
                      <option value="">(Không phân chương)</option>
                      {chapters.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Chuyên đề (Tầng 3 - Gom nhóm)
                    </label>
                    <input
                      list="course-topic-presets"
                      value={selectedLesson.topicTitle || ""}
                      onChange={(e) => updateSelectedLesson({ topicTitle: e.target.value })}
                      placeholder="VD: Bổ trợ tam thức bậc hai"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <datalist id="course-topic-presets">
                      {existingTopicPresets.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </div>

                  <div className="sm:col-span-3">
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Thời lượng (phút)
                      </label>
                      {selectedLesson.durationSeconds && selectedLesson.durationSeconds > 0 && (
                        <span className="text-[10px] font-mono font-bold text-blue-600 dark:text-blue-400">
                          {formatDurationClock(
                            selectedLesson.durationSeconds,
                            selectedLesson.durationMinutes
                          )}
                        </span>
                      )}
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={selectedLesson.durationMinutes || 0}
                      onChange={(e) => {
                        const mins = Math.max(0, Number(e.target.value) || 0);
                        updateSelectedLesson({
                          durationMinutes: mins,
                          durationSeconds: mins * 60,
                        });
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Lesson Content Mode Switcher: Video Bài giảng vs Chỉ Tài liệu / Bộ đề */}
                {(() => {
                  const isDocOnlySelected =
                    resolveLessonContentMode(selectedLesson, lessonModeOverrideMap) ===
                    "document_only";
                  return (
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => {
                          setLessonModeOverrideMap((prev) => ({
                            ...prev,
                            [selectedLesson.id]: "video",
                          }));
                          const stashed = stashedVideoByLessonRef.current[selectedLesson.id];
                          if (!selectedLesson.videoUrl?.trim() && stashed?.videoUrl) {
                            updateSelectedLesson({
                              videoUrl: stashed.videoUrl,
                              videoType: stashed.videoType,
                              durationMinutes: stashed.durationMinutes,
                              durationSeconds: stashed.durationSeconds,
                              accessType: stashed.accessType,
                              priceVnd: stashed.priceVnd,
                            });
                            setRevealVideoUrlMap((prev) => ({
                              ...prev,
                              [selectedLesson.id]: false,
                            }));
                          } else {
                            setRevealVideoUrlMap((prev) => ({
                              ...prev,
                              [selectedLesson.id]: true,
                            }));
                          }
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          !isDocOnlySelected
                            ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <PlayCircle className="w-4 h-4" />
                        <span>Bài giảng Video</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedLesson.videoUrl?.trim()) {
                            stashedVideoByLessonRef.current[selectedLesson.id] = {
                              videoUrl: selectedLesson.videoUrl,
                              videoType: selectedLesson.videoType,
                              durationMinutes: selectedLesson.durationMinutes || 0,
                              durationSeconds: selectedLesson.durationSeconds || 0,
                              accessType: selectedLesson.accessType,
                              priceVnd: selectedLesson.priceVnd || 0,
                            };
                          }
                          setLessonModeOverrideMap((prev) => ({
                            ...prev,
                            [selectedLesson.id]: "document_only",
                          }));
                          updateSelectedLesson({
                            videoUrl: "",
                            durationMinutes: 0,
                            durationSeconds: 0,
                            accessType: "free",
                            priceVnd: 0,
                          });
                        }}
                        className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isDocOnlySelected
                            ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs"
                            : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                        <span>Chỉ Tài liệu (Không Video)</span>
                      </button>
                    </div>
                  );
                })()}

                {/* Video Source with Auto-Duration Detection & Auto-Hide Archive URL (hidden in Document-Only mode) */}
                {resolveLessonContentMode(selectedLesson, lessonModeOverrideMap) ===
                "document_only" ? (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/70 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span>Chế độ Chỉ Tài liệu / Bộ đề (Không cần Video)</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                        {selectedLesson.materials?.length || 0} tài liệu
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800/90 dark:text-emerald-300/90 leading-relaxed">
                      Học sinh sẽ mở trực tiếp trình đọc PDF mà không hiển thị khung video trống. Dán nhanh nhiều link Drive/PDF bên dưới (mỗi dòng: <code>Tên tài liệu | https://...</code> hoặc chỉ link):
                    </p>
                    <textarea
                      rows={3}
                      value={batchMaterialLinksText}
                      onChange={(e) => setBatchMaterialLinksText(e.target.value)}
                      placeholder={"Đề ôn tập số 1 | https://drive.google.com/file/d/.../view\nĐáp án chi tiết | https://drive.google.com/file/d/.../view"}
                      className="w-full px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleBatchAddMaterialsFromText}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm hàng loạt tài liệu từ danh sách link</span>
                    </button>
                  </div>
                ) : (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                      <PlayCircle className="w-4 h-4 text-blue-600" />
                      <span>Nguồn Video (tự nhận diện tiêu đề YT/Drive, đo phút &amp; ẩn link)</span>
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={selectedLesson.videoType}
                        onChange={(e) => updateSelectedLesson({ videoType: e.target.value as CourseVideoType })}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                      >
                        <option value="youtube">YouTube Link</option>
                        <option value="iframe">Google Drive / Kho lưu</option>
                        <option value="cloudinary">Upload / Cloudinary</option>
                        <option value="mp4">Link MP4 / Stream</option>
                      </select>
                      {hasSelectedVideoUrl && (
                        <>
                          <button
                            type="button"
                            disabled={isProbingSelected}
                            onClick={() =>
                              void probeDurationForLesson(
                                selectedLesson.id,
                                selectedLesson.videoUrl,
                                selectedLesson.videoType,
                                true
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Tự động nhận diện tiêu đề bài giảng & thời lượng từ link YouTube / Google Drive"
                          >
                            {isProbingSelected ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <RotateCw className="w-3.5 h-3.5" />
                            )}
                            <span>{isProbingSelected ? "Đang nhận diện..." : "Nhận diện"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowVideoPreview((v) => !v)}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{showVideoPreview ? "Ẩn preview" : "Xem thử"}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Auto-masked URL bar when link exists and not manually revealed */}
                  {hasSelectedVideoUrl && !isSelectedUrlRevealed ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200 min-w-0">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          {maskVideoUrlDisplay(selectedLesson.videoUrl, selectedLesson.videoType)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealVideoUrlMap((prev) => ({ ...prev, [selectedLesson.id]: true }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Sửa link gốc</span>
                        </button>
                        <label className="px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-bold cursor-pointer flex items-center gap-1">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingVideo ? "Đang tải..." : "Đổi file"}</span>
                          <input
                            type="file"
                            accept="video/*"
                            onChange={handleUploadLessonVideo}
                            disabled={uploadingVideo}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <input
                          type="url"
                          value={selectedLesson.videoUrl}
                          onPaste={(e) => {
                            const pasted = e.clipboardData?.getData("text")?.trim() || "";
                            if (/^https?:\/\/.{6,}/i.test(pasted)) {
                              const nextType = inferCourseVideoType(pasted, selectedLesson.videoType);
                              const targetId = selectedLesson.id;
                              if (autoProbeTimerRef.current) window.clearTimeout(autoProbeTimerRef.current);
                              autoProbeTimerRef.current = window.setTimeout(() => {
                                void probeDurationForLesson(targetId, pasted, nextType, true);
                              }, 150);
                            }
                          }}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nextType = inferCourseVideoType(val, selectedLesson.videoType);
                            updateSelectedLesson({ videoUrl: val, videoType: nextType });

                            if (autoProbeTimerRef.current) window.clearTimeout(autoProbeTimerRef.current);
                            const targetId = selectedLesson.id;
                            if (/^https?:\/\/.{6,}/i.test(val.trim())) {
                              autoProbeTimerRef.current = window.setTimeout(() => {
                                void probeDurationForLesson(targetId, val, nextType, true);
                              }, 650);
                            }
                          }}
                          placeholder="Dán link YouTube, Google Drive hoặc MP4 (tự nhận diện tiêu đề & thời lượng)..."
                          className="w-full px-3.5 py-2.5 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                        />
                        {hasSelectedVideoUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealVideoUrlMap((prev) => ({ ...prev, [selectedLesson.id]: false }))
                            }
                            title="Ẩn URL gốc"
                            className="p-1.5 text-slate-400 hover:text-slate-700 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                          >
                            <EyeOff className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <label className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingVideo ? "Đang upload..." : "Upload Video"}</span>
                        <input
                          type="file"
                          accept="video/*"
                          onChange={handleUploadLessonVideo}
                          disabled={uploadingVideo}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {showVideoPreview && selectedLesson.videoUrl?.trim() && (
                    <div
                      className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-700"
                      onContextMenu={(e) => e.preventDefault()}
                    >
                      <DkCourseVideoPlayer
                        key={selectedLesson.id}
                        lessonId={selectedLesson.id}
                        title={selectedLesson.title}
                        videoUrl={selectedLesson.videoUrl}
                        videoType={selectedLesson.videoType}
                        knownDurationSeconds={
                          selectedLesson.durationSeconds ||
                          (selectedLesson.durationMinutes ? selectedLesson.durationMinutes * 60 : undefined)
                        }
                        onDetectedDuration={(sec) =>
                          applyDetectedLessonDuration(selectedLesson.id, sec, true)
                        }
                      />
                    </div>
                  )}
                </div>
                )}

                {/* Per-lesson Access & Pricing Override */}
                <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/60 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-black text-blue-950 dark:text-blue-200 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-blue-600" />
                      <span>Phân quyền bài giảng này (Free / Trả phí)</span>
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        isLessonEffectivelyFree(
                          { accessMode, priceVnd: accessMode === "paid" ? priceVnd : 0, freePreviewCount },
                          selectedLesson
                        )
                          ? "bg-emerald-500 text-white"
                          : "bg-indigo-600 text-white"
                      }`}
                    >
                      Kết quả hiện tại:{" "}
                      {isLessonEffectivelyFree(
                        { accessMode, priceVnd: accessMode === "paid" ? priceVnd : 0, freePreviewCount },
                        selectedLesson
                      )
                        ? "MIỄN PHÍ"
                        : "TRẢ PHÍ"}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      {
                        value: "inherit_first_n" as CourseLessonAccessType,
                        title: `Theo ${freePreviewCount} video đầu`,
                        desc:
                          accessMode === "free"
                            ? "Khóa miễn phí => Free"
                            : selectedLesson.order < freePreviewCount
                            ? `Bài #${selectedLesson.order + 1} <= ${freePreviewCount} => Free`
                            : `Bài #${selectedLesson.order + 1} > ${freePreviewCount} => Thu phí`,
                      },
                      {
                        value: "free" as CourseLessonAccessType,
                        title: "Luôn Miễn phí",
                        desc: "Mở công khai học thử",
                      },
                      {
                        value: "paid" as CourseLessonAccessType,
                        title: "Luôn Trả phí",
                        desc: "Khóa dù nằm trong N bài đầu",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateSelectedLesson({ accessType: opt.value })}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          selectedLesson.accessType === opt.value
                            ? "border-blue-600 bg-white dark:bg-slate-900 shadow-sm"
                            : "border-transparent bg-white/50 dark:bg-slate-900/40 opacity-75"
                        }`}
                      >
                        <div className="text-xs font-black text-slate-900 dark:text-white">{opt.title}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</div>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Giá tiền video này (VNĐ)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={selectedLesson.priceVnd || 0}
                        onChange={(e) =>
                          updateSelectedLesson({ priceVnd: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                      />
                    </div>

                    {accessMode === "paid" && (
                      <label className="flex items-start gap-2 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedLesson.includedInCourseUnlock !== false}
                          onChange={(e) => updateSelectedLesson({ includedInCourseUnlock: e.target.checked })}
                          className="w-4 h-4 mt-0.5 rounded accent-indigo-600"
                        />
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          Bao gồm khi Unlock cả khóa học
                        </span>
                      </label>
                    )}
                  </div>
                </div>

                {/* Description + Linked Exam + Materials */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tóm tắt kiến thức bài học
                  </label>
                  <textarea
                    rows={2}
                    value={selectedLesson.description || ""}
                    onChange={(e) => updateSelectedLesson({ description: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Mã Đề thi thực hành đính kèm
                    </label>
                    <input
                      type="text"
                      value={selectedLesson.linkedExamId || ""}
                      onChange={(e) => updateSelectedLesson({ linkedExamId: e.target.value.trim() })}
                      placeholder="VD: EXAM_VACT_01"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Tài liệu PDF / Link ({selectedLesson.materials?.length || 0})
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{uploadingMaterial ? "Đang tải..." : "Upload File"}</span>
                        <input
                          type="file"
                          onChange={handleUploadMaterialFile}
                          disabled={uploadingMaterial}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleAddLinkMaterial}
                        className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold flex items-center gap-1"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>+ Link</span>
                      </button>
                    </div>
                  </div>
                </div>

                {selectedLesson.materials && selectedLesson.materials.length > 0 && (
                  <DndContext
                    sensors={dndSensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleMaterialDragEnd}
                  >
                    <SortableContext
                      items={selectedLesson.materials.map((m) => `mat:${m.id}`)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {selectedLesson.materials.map((m) => (
                          <SortableDndItem key={m.id} id={`mat:${m.id}`}>
                            {({ attributes, listeners, isDragging }) => (
                              <div
                                className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2.5 rounded-xl border transition-all ${
                                  isDragging
                                    ? "bg-blue-50 border-blue-400 shadow-md"
                                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                <DragHandleButton
                                  attributes={attributes}
                                  listeners={listeners}
                                  title="Kéo để đổi thứ tự tài liệu"
                                />
                                <input
                                  type="text"
                                  value={m.label}
                                  onChange={(e) =>
                                    updateSelectedLesson({
                                      materials: selectedLesson.materials?.map((item) =>
                                        item.id === m.id ? { ...item, label: e.target.value } : item
                                      ),
                                    })
                                  }
                                  placeholder="Tên tài liệu..."
                                  className="sm:w-1/3 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                                />
                                <input
                                  type="url"
                                  value={m.url}
                                  onChange={(e) =>
                                    updateSelectedLesson({
                                      materials: selectedLesson.materials?.map((item) =>
                                        item.id === m.id ? { ...item, url: e.target.value } : item
                                      ),
                                    })
                                  }
                                  placeholder="https://..."
                                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateSelectedLesson({
                                      materials: selectedLesson.materials?.filter(
                                        (item) => item.id !== m.id
                                      ),
                                    })
                                  }
                                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg self-end sm:self-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </SortableDndItem>
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DIRECT STUDENT ENTITLEMENT GRANT / REVOKE + PURCHASE DETAILS */}
      {activeTab === "entitlements" && isEditMode && courseId && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <UserCheck className="w-5 h-5 text-indigo-500" />
              <h2 className="font-black text-slate-900 dark:text-white">
                Cấp / Thu hồi quyền khóa học thủ công cho học sinh
              </h2>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dùng khi Admin muốn mở khóa miễn phí cho một học sinh cụ thể mà không trừ Ví DkTEST. Copy UID học sinh từ bảng bên phải hoặc từ trang <strong>Học sinh</strong> / <strong>Ví &amp; Công nợ</strong>.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  UID Học sinh <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={grantStudentUid}
                  onChange={(e) => setGrantStudentUid(e.target.value)}
                  placeholder="Nhập Student UID..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Phạm vi cấp quyền
                </label>
                <select
                  value={grantLessonId}
                  onChange={(e) => setGrantLessonId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="">Mở khóa TOÀN BỘ khóa học</option>
                  {outlineStats.orderedLessons.map((l, idx) => (
                    <option key={l.id} value={l.id}>
                      Chỉ mở lẻ Bài #{idx + 1}: {l.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Ghi chú / Lý do
                </label>
                <input
                  type="text"
                  value={grantReason}
                  onChange={(e) => setGrantReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={grantBusy}
                  onClick={() => void handleGrantOrRevoke("grant")}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                  <span>Cấp quyền học</span>
                </button>
                <button
                  type="button"
                  disabled={grantBusy}
                  onClick={() => void handleGrantOrRevoke("revoke")}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Thu hồi quyền</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
            <CoursePurchasesPanel
              courseId={courseId}
              courseTitle={title}
              lessonsOutline={outlineStats.lessonOutline}
              refreshSignal={purchasesRefreshSignal}
            />
          </div>
        </div>
      )}

      {/* Local Recent History & 2-Minute Auto-Backup Modal */}
      {showHistoryModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setShowHistoryModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Lịch sử chỉnh sửa gần đây"
            className="w-full max-w-2xl max-h-[86vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-amber-600" />
                  <span>Lịch sử chỉnh sửa gần đây (Lưu cục bộ)</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Tự động đồng bộ bản sao cục bộ mỗi <strong>2 phút</strong> (IndexedDB • 0 lượt đọc Firebase) để tải lại nếu lỡ tay chỉnh nhầm hoặc rớt mạng.
                  {lastLocalSavedAt && (
                    <>
                      {" "}
                      Lần lưu gần nhất:{" "}
                      <strong>{new Date(lastLocalSavedAt).toLocaleTimeString("vi-VN")}</strong>.
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingLocalNow}
                  onClick={() => void handleManualLocalBackup()}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingLocalNow ? "Đang sao lưu..." : "Lưu bản sao ngay"}</span>
                </button>
                <button
                  type="button"
                  disabled={undoCount === 0}
                  onClick={() => {
                    handleUndo();
                    setShowHistoryModal(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Hoàn tác nhanh (Ctrl+Z)</span>
                </button>
              </div>

              {localHistoryList.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await clearLocalCourseSnapshots(historyCourseKey);
                    setLocalHistoryList([]);
                    setLastLocalSavedAt(null);
                    showSuccessToast("Đã xóa toàn bộ lịch sử sao lưu cục bộ của khóa này.");
                  }}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Xóa hết lịch sử
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {localHistoryList.length === 0 ? (
                <div className="py-10 text-center space-y-2 text-slate-400">
                  <History className="w-8 h-8 mx-auto opacity-50" />
                  <div className="text-xs font-bold">
                    Chưa có bản sao lưu cục bộ nào cho khóa học này.
                  </div>
                  <p className="text-[11px]">
                    Hệ thống sẽ tự động lưu bản sao sau mỗi 2 phút có chỉnh sửa, hoặc bạn có thể bấm &ldquo;Lưu bản sao ngay&rdquo;.
                  </p>
                </div>
              ) : (
                localHistoryList.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-slate-900 dark:text-white">
                          {new Date(entry.savedAt).toLocaleTimeString("vi-VN")} •{" "}
                          {new Date(entry.savedAt).toLocaleDateString("vi-VN")}
                        </span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
                            Mới nhất
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                          {entry.label}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                        {entry.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {entry.chapterCount} chương • {entry.lessonCount} bài học
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRestoreLocalSnapshot(entry)}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Khôi phục</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteLocalSnapshotItem(entry.id)}
                        title="Xóa bản lưu này"
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
