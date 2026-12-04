export type CourseStatus = "draft" | "published" | "archived";
export type CourseAccessMode = "free" | "per_video" | "paid";
export type CourseUnlockFullPolicy = "unlock_all_videos" | "unlock_course_only";
export type CourseLessonAccessType = "inherit_first_n" | "free" | "paid";
export type CourseVideoType = "youtube" | "mp4" | "cloudinary" | "iframe";
export type CourseResourceUnlockScope =
  | "any_video_in_topic"
  | "same_lesson"
  | "full_topic"
  | "full_chapter"
  | "full_course";

export interface CourseChapter {
  id: string;
  groupTitle?: string; // Level 1 category header (e.g. "TOÁN HỌC", optional - defaults to course.subject)
  title: string;
  description?: string;
  order: number;
}

export interface CourseLessonMaterial {
  id: string;
  label: string;
  type: "link" | "file";
  url: string;
  fileName?: string;
}

export interface CourseOutlineMaterialItem {
  id: string;
  label: string;
  type: "link" | "file";
}

export interface CourseLesson {
  id: string;
  courseId: string;
  chapterId?: string | null;
  topicTitle?: string; // Level 3 topic grouping inside a chapter (e.g. "Bổ trợ tam thức bậc hai")
  title: string;
  description?: string;
  order: number; // 0-based global index across the course
  durationMinutes?: number;
  durationSeconds?: number;
  videoType: CourseVideoType;
  videoUrl: string;
  thumbnailUrl?: string;
  materials?: CourseLessonMaterial[];
  linkedExamId?: string;
  accessType: CourseLessonAccessType;
  priceVnd?: number; // Individual price if accessMode === 'per_video' or allowSingleLessonPurchase is true
  includedInCourseUnlock: boolean; // Default true: full course unlock grants access
  /** Runtime authorization metadata returned when viewing a locked paid video under Paid Video Preview mode */
  previewOnly?: boolean;
  previewLimitSeconds?: number;
  previewConsumedSeconds?: number;
  previewRemainingSeconds?: number;
  createdAt?: any;
  updatedAt?: any;
}

/**
 * Sanitized public syllabus entry stored on courses/{courseId}
 * NEVER stores videoUrl or private material URLs so paid videos/archive links cannot leak from public reads.
 */
export interface CourseLessonOutlineItem {
  id: string;
  chapterId?: string | null;
  topicTitle?: string;
  title: string;
  description?: string;
  order: number;
  durationMinutes?: number;
  durationSeconds?: number;
  videoType: CourseVideoType;
  videoHostLabel?: string;
  accessType: CourseLessonAccessType;
  isFreeEffective: boolean;
  priceVnd: number;
  includedInCourseUnlock: boolean;
  linkedExamId?: string;
  hasMaterials?: boolean;
  materialsCount?: number;
  materialItems?: CourseOutlineMaterialItem[];
}

export interface Course {
  id: string;
  title: string;
  code?: string;
  description?: string;
  thumbnailUrl?: string;
  subject?: string;
  gradeCategory?: string;
  instructorName?: string;
  status: CourseStatus;
  isFeatured?: boolean;

  // Tuition & Unlock Settings
  accessMode: CourseAccessMode;
  priceVnd: number;
  originalPriceVnd?: number;
  defaultLessonPriceVnd?: number; // Suggested price for paid lessons (especially in per_video mode)
  salesEnabled: boolean;
  unlockFullPolicy: CourseUnlockFullPolicy;
  freePreviewCount: number; // Number of initial videos free for preview (0+)
  allowSingleLessonPurchase: boolean; // Allow buying individual paid video lessons
  /** When true, logged-in users may preview ANY paid video for paidVideoPreviewSeconds (default 180s = 3 min) of actual watched time before paying */
  paidVideoPreviewEnabled?: boolean;
  paidVideoPreviewSeconds?: number;

  // Resource (Materials & Linked Exams) Unlock Policy when student unlocks video(s)
  unlockResourcesWithVideo?: boolean; // Default true (ON)
  unlockMaterialsWithVideo?: boolean; // Default true (when unlockResourcesWithVideo is ON)
  unlockExamsWithVideo?: boolean; // Default true (when unlockResourcesWithVideo is ON)
  resourceUnlockScope?: CourseResourceUnlockScope; // Default "any_video_in_topic"

  // Public Curriculum Metadata (no video URLs)
  chapters: CourseChapter[];
  lessonOutline: CourseLessonOutlineItem[];

  lessonCount: number;
  freeLessonCount: number;
  paidLessonCount: number;
  minPaidLessonPriceVnd?: number;
  totalPaidLessonsPriceVnd?: number;
  totalFullCourseCostVnd?: number;
  totalDurationMinutes?: number;
  totalDurationSeconds?: number;
  enrolledCount?: number;

  createdAt?: any;
  updatedAt?: any;
  createdBy?: string;
  updatedBy?: string;
}

export interface CourseEntitlement {
  id: string; // `${uid}_${courseId}` (course) or `${uid}_${courseId}__${lessonId}` (lesson)
  uid: string;
  courseId: string;
  lessonId?: string | null;
  scope: "course" | "lesson";
  status: "active" | "revoked";
  source: "purchase" | "admin_grant";
  pricePaidVnd?: number;
  transactionId?: string;
  grantedAt: any;
  grantedBy?: string;
  courseTitleSnapshot?: string;
  lessonTitleSnapshot?: string;
  studentNameSnapshot?: string;
  studentClassSnapshot?: string;
  studentEmailSnapshot?: string;
}

export interface CoursePurchaseDetailItem {
  id: string;
  uid: string;
  studentName: string;
  studentClass?: string;
  studentEmail?: string;
  studentUsername?: string;
  courseId: string;
  courseTitle: string;
  scope: "course" | "lesson";
  lessonId?: string | null;
  lessonTitle?: string;
  lessonOrder?: number;
  status: "active" | "revoked";
  source: "purchase" | "admin_grant";
  pricePaidVnd: number;
  transactionId?: string;
  grantedAt: string;
  grantedBy?: string;
}

export interface CoursePurchasesPageResult {
  items: CoursePurchaseDetailItem[];
  nextCursor: string | null;
  hasMore: boolean;
  pageLimit: number;
}

export interface CourseAccessInfo {
  hasCourseAccess: boolean;
  isFreeCourse: boolean;
  unlockedCourse: boolean;
  unlockedLessonIds: string[];
  priceVnd: number;
  accessMode: CourseAccessMode;
  salesEnabled: boolean;
  unlockFullPolicy: CourseUnlockFullPolicy;
  freePreviewCount: number;
  allowSingleLessonPurchase: boolean;
  paidVideoPreviewEnabled?: boolean;
  paidVideoPreviewSeconds?: number;
  userBalance: number;
  missingVnd: number;
  canUnlockCourse: boolean;
  courseTitle: string;
}

export type CourseBundleType = "all_remaining" | "chapter" | "topic" | "selected";

export interface CourseBundleUnlockResponse {
  success: boolean;
  newBalanceVnd: number;
  unlockedLessonIds: string[];
  unlockedCount: number;
  totalChargedVnd: number;
  entitlements: CourseEntitlement[];
  alreadyUnlocked?: boolean;
  message?: string;
}
