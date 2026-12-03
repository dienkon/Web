import { Router, type Response } from "express";
import type { Query } from "firebase-admin/firestore";
import {
  adminAuth,
  adminDb,
  getFirestoreRestDocs,
  getFirestoreRestDoc,
  setFirestoreRestDoc,
  deleteFirestoreRestDoc,
  clearServerRestCache,
} from "../firebaseAdmin.js";
import { requireAdmin, requireSuperAdmin, type AuthenticatedRequest } from "../middleware/auth.js";
import {
  getWalletOverview,
  getStudentDebtSummaries,
  getStudentWalletDetails,
  getDepositRequests,
  approveDepositRequest,
  rejectDepositRequest,
  recordManualCashCollection,
  adjustStudentDebt,
  grantOrRevokeExamEntitlement,
  syncStudentsToWallets,
  updateStudentWalletProfile,
  adminDirectEditWallet,
  getGlobalSpendingHistory,
} from "../services/walletService.js";
import {
  getAdminCoursePurchases,
  grantOrRevokeCourseEntitlement,
  invalidateCourseServerCache,
  MAX_COURSE_PURCHASES_PAGE_SIZE,
  probeVideoDuration,
} from "../services/courseService.js";
import {
  BUILTIN_COURSE_SEED_IDS,
  syncBuiltinCourseToFirestore,
} from "../services/courseSeedService.js";
import { LICH_SU_HUONG_SEN_COURSE_ID } from "../data/lichSuHuongSenCourseSeed.js";
import {
  getVouchersList,
  createVoucher,
  updateVoucher,
  deleteVoucher,
  getVoucherUsagesList,
} from "../services/voucherService.js";
import { mergeExams } from "../services/examMergeService.js";
import { aiShopAdminRouter } from "./aiShopAdminRoutes.js";
import { minigameAdminRouter } from "./minigameAdminRoutes.js";
import { documentLibraryAdminRouter } from "./documentLibraryAdminRoutes.js";
import {
  broadcastNotificationSchema,
  publishDeviceNotification,
} from "../services/notificationPushService.js";

export const adminRouter = Router();

// In-memory cache for user list to drastically reduce Firestore reads (60s TTL, invalidated on write)
const userListCache = new Map<string, { data: any[]; timestamp: number }>();
export function invalidateUserListCache() {
  userListCache.clear();
}

// Apply requireAdmin to all admin routes
adminRouter.use(requireAdmin);

// Disable HTTP caching for admin responses
adminRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Surrogate-Control", "no-store");
  next();
});

/**
 * Helper to record audit log
 */
async function recordAuditLog(
  actor: AuthenticatedRequest["user"],
  action: string,
  targetUid?: string,
  targetType?: string,
  metadata?: Record<string, any>,
  req?: AuthenticatedRequest
) {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const logData = {
    id: logId,
    actorUid: actor?.uid || "unknown",
    actorRole: actor?.role || "admin",
    actorEmail: actor?.email || "",
    actorName: actor?.displayName || "",
    action,
    targetUid: targetUid || "",
    targetType: targetType || "user",
    metadata: metadata || {},
    timestamp: new Date().toISOString(),
    userAgentSummary: req?.headers["user-agent"]?.slice(0, 150) || "",
  };

  try {
    if (adminDb) {
      const logDoc = adminDb.collection("auditLogs").doc();
      logData.id = logDoc.id;
      await logDoc.set(logData);
    } else {
      await setFirestoreRestDoc("auditLogs", logId, logData);
    }
  } catch (err) {
    console.error("[AuditLog] Failed to record audit log:", err);
  }
}

export function parseTimestampMs(val: any): number {
  if (!val) return 0;
  if (typeof val?.toMillis === "function") return val.toMillis();
  if (typeof val?.toDate === "function") return val.toDate().getTime();
  if (typeof val?.seconds === "number") return val.seconds * 1000;
  if (typeof val?._seconds === "number") return val._seconds * 1000;
  if (val instanceof Date) return val.getTime();
  if (typeof val === "number") {
    return val < 1e11 ? val * 1000 : val;
  }
  const d = new Date(val);
  const ms = d.getTime();
  return isNaN(ms) ? 0 : ms;
}

export function formatCalendarDateKey(dateOrVal: Date | number | string): string {
  const ms = parseTimestampMs(dateOrVal);
  if (!ms) return "";
  // Strictly compute calendar date in Vietnam Timezone (UTC+7 / ICT)
  const vnTime = new Date(ms + 7 * 60 * 60 * 1000);
  const y = vnTime.getUTCFullYear();
  const m = String(vnTime.getUTCMonth() + 1).padStart(2, "0");
  const d = String(vnTime.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// -------------------------------------------------------------
// 1. DASHBOARD STATS
// -------------------------------------------------------------
async function computeSystemStats() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStartMs = today.getTime();
  const sevenDaysMs = todayStartMs - 6 * 24 * 60 * 60 * 1000;
  const thirtyDaysMs = todayStartMs - 29 * 24 * 60 * 60 * 1000;
  const todayKey = formatCalendarDateKey(today);

  const todayStart = new Date(todayStartMs).toISOString();
  const sevenDaysAgo = new Date(sevenDaysMs).toISOString();
  const thirtyDaysAgo = new Date(thirtyDaysMs).toISOString();

  let usersList: any[] = [];
  let totalExams = 0;
  let totalSubmissions = 0;
  let submissionsToday = 0;
  let submissions7Days = 0;
  let submissions30Days = 0;
  let subList: any[] = [];
  let relList: any[] = [];

  if (adminDb) {
    const usersSnap = await adminDb.collection("users").get();
    console.log(`[Server Firestore READ: ${usersSnap.size} docs] Collection: "users"`);
    usersList = usersSnap.docs.map((doc) => doc.data());

    try {
      const examsSnap = await adminDb.collection("exams").count().get();
      totalExams = examsSnap.data().count;
    } catch (e) {
      const examsSnap = await adminDb.collection("exams").get();
      console.log(`[Server Firestore READ: ${examsSnap.size} docs] Collection: "exams"`);
      totalExams = examsSnap.size;
    }

    const submissionsRef = adminDb.collection("submissions");

    // 1. Calculate true total submissions count using 1-read count() aggregation
    try {
      const countSnap = await submissionsRef.count().get();
      totalSubmissions = countSnap.data().count;
    } catch (cntErr) {
      console.warn("[computeSystemStats] Total submissions count() query failed:", cntErr);
    }

    // 2. Check total attempt counts from system_stats/exams_summary (1 doc read)
    try {
      const exSumSnap = await adminDb.collection("system_stats").doc("exams_summary").get();
      if (exSumSnap.exists) {
        const examsSummaryDoc = exSumSnap.data();
        if (Array.isArray(examsSummaryDoc?.exams)) {
          let attemptsSum = 0;
          examsSummaryDoc.exams.forEach((e: any) => {
            attemptsSum += (e.attemptCount || e.submissionsCount || 0);
          });
          if (attemptsSum > totalSubmissions) {
            totalSubmissions = attemptsSum;
          }
        }
      }
    } catch (_) {}

    // 3. Calculate today, 7-day, and 30-day submission counts using count() queries
    try {
      const todayDate = new Date(todayStartMs);
      const sevenDaysDate = new Date(sevenDaysMs);
      const thirtyDaysDate = new Date(thirtyDaysMs);

      const [todayCountSnap, sevenCountSnap, thirtyCountSnap] = await Promise.all([
        submissionsRef.where("submittedAt", ">=", todayDate).count().get().catch(() => null),
        submissionsRef.where("submittedAt", ">=", sevenDaysDate).count().get().catch(() => null),
        submissionsRef.where("submittedAt", ">=", thirtyDaysDate).count().get().catch(() => null),
      ]);

      if (todayCountSnap) submissionsToday = todayCountSnap.data().count;
      if (sevenCountSnap) submissions7Days = sevenCountSnap.data().count;
      if (thirtyCountSnap) submissions30Days = thirtyCountSnap.data().count;
    } catch (_) {}

    const subSnap = await submissionsRef.orderBy("submittedAt", "desc").limit(200).get();
    console.log(`[Server Firestore READ: ${subSnap.size} docs] Collection: "submissions" (limit: 200)`);
    subList = subSnap.docs.map((doc) => doc.data());

    try {
      const relSnap = await adminDb.collection("relationships").limit(50).get();
      console.log(`[Server Firestore READ: ${relSnap.size} docs] Collection: "relationships" (limit: 50)`);
      relList = relSnap.docs.map((doc) => doc.data());
    } catch (e) {}
  } else {
    usersList = await getFirestoreRestDocs("users", 100);
    const examsList = await getFirestoreRestDocs("exams", 50);
    totalExams = examsList.length;
    subList = await getFirestoreRestDocs("submissions", 100);
    relList = await getFirestoreRestDocs("relationships", 50);
  }

  let totalAccounts = 0;
  let studentAccounts = 0;
  let parentAccounts = 0;
  let teacherAccounts = 0;
  let adminAccounts = 0;
  let activeAccounts = 0;
  let pendingAccounts = 0;
  let suspendedAccounts = 0;
  let disabledAccounts = 0;
  let unverifiedAccounts = 0;

  let studentsToday = 0;
  let students7Days = 0;
  let students30Days = 0;

  const classDistribution: Record<string, number> = {};

  usersList.forEach((data) => {
    totalAccounts++;
    const role = data.role || "student";
    const status = data.accountStatus || "active";

    if (role === "student") studentAccounts++;
    else if (role === "parent") parentAccounts++;
    else if (role === "teacher") teacherAccounts++;
    else if (role === "admin" || role === "super_admin") adminAccounts++;

    if (status === "active") activeAccounts++;
    else if (status === "pending") pendingAccounts++;
    else if (status === "suspended") suspendedAccounts++;
    else if (status === "disabled") disabledAccounts++;

    if (!data.emailVerified) unverifiedAccounts++;

    const createdAt = data.createdAt ? new Date(data.createdAt).toISOString() : "";
    if (role === "student" && createdAt) {
      if (createdAt >= todayStart) studentsToday++;
      if (createdAt >= sevenDaysAgo) students7Days++;
      if (createdAt >= thirtyDaysAgo) students30Days++;
    }

    if (data.studentClass) {
      classDistribution[data.studentClass] = (classDistribution[data.studentClass] || 0) + 1;
    }
  });

  let totalScoreSum = 0;
  let validScoreCount = 0;
  let highestScore = 0;
  let lowestScore = 10;
  const studentTestedSet = new Set<string>();

  const todayMs = new Date(todayStart).getTime();
  const sevenMs = new Date(sevenDaysAgo).getTime();
  const thirtyMs = new Date(thirtyDaysAgo).getTime();

  let subListToday = 0;
  let subList7 = 0;
  let subList30 = 0;

  subList.forEach((sub) => {
    const ts = parseTimestampMs(sub.submittedAt);
    if (ts >= todayMs) subListToday++;
    if (ts >= sevenMs) subList7++;
    if (ts >= thirtyMs) subList30++;

    if (typeof sub.score === "number") {
      totalScoreSum += sub.score;
      validScoreCount++;
      if (sub.score > highestScore) highestScore = sub.score;
      if (sub.score < lowestScore) lowestScore = sub.score;
    }

    if (sub.studentId) studentTestedSet.add(sub.studentId);
  });

  // Use subList counts if count query with date filters was unsupported or empty
  if (submissionsToday === 0 && subListToday > 0) submissionsToday = subListToday;
  if (submissions7Days === 0 && subList7 > 0) submissions7Days = subList7;
  if (submissions30Days === 0 && subList30 > 0) submissions30Days = subList30;

  // Fallback for totalSubmissions if count() failed: sum attemptCount from exams
  if (totalSubmissions === 0) {
    try {
      if (adminDb) {
        const exSnap = await adminDb.collection("exams").get();
        exSnap.docs.forEach((doc) => {
          const e = doc.data();
          totalSubmissions += (e.attemptCount || e.submissionsCount || 0);
        });
      }
    } catch (_) {}
  }
  if (totalSubmissions < subList.length) {
    totalSubmissions = subList.length;
  }

  const averageScore = validScoreCount > 0 ? Number((totalScoreSum / validScoreCount).toFixed(2)) : 0;
  const totalRelationships = relList.length;
  const pendingRelationships = relList.filter((r) => r.status === "pending").length;

  return {
    totalSubmissions,
    submissionsToday,
    submissions7Days,
    submissions30Days,
    averageScore,
    totalExams,
    totalAccounts,
    activeAccounts,
    classDistribution,
    userStats: {
      totalAccounts,
      studentAccounts,
      parentAccounts,
      teacherAccounts,
      adminAccounts,
      activeAccounts,
      pendingAccounts,
      suspendedAccounts,
      disabledAccounts,
      unverifiedAccounts,
    },
    studentStats: {
      totalStudents: studentAccounts,
      newToday: studentsToday,
      new7Days: students7Days,
      new30Days: students30Days,
      testedCount: studentTestedSet.size,
      notTestedCount: Math.max(0, studentAccounts - studentTestedSet.size),
      classDistribution,
    },
    parentStats: {
      totalParents: parentAccounts,
      totalRelationships,
      pendingRelationships,
    },
    examStats: {
      totalExams,
      totalSubmissions,
      submissionsToday,
      submissions7Days,
      submissions30Days,
      averageScore,
      highestScore: validScoreCount > 0 ? highestScore : 0,
      lowestScore: validScoreCount > 0 ? lowestScore : 0,
    },
    recentSubmissions: subList.slice(0, 10).map((s) => ({
      id: s.id || s.attemptId || "",
      examId: s.examId || "",
      examTitleSnapshot: s.examTitleSnapshot || s.examTitle || "",
      studentId: s.studentId || "",
      studentUsername: s.studentUsername || "",
      studentNameSnapshot: s.studentNameSnapshot || s.studentUsername || "Thí sinh",
      score: typeof s.score === "number" ? s.score : 0,
      maxScore: s.maxScore || 10,
      timeSpent: s.timeSpent || 0,
      submittedAt: s.submittedAt?.toDate ? s.submittedAt.toDate().toISOString() : s.submittedAt || "",
    })),
    lastUpdated: new Date().toISOString(),
  };
}

// -------------------------------------------------------------
// 1. DASHBOARD STATS (Optimized: Reads single doc system_stats/overview)
// -------------------------------------------------------------
adminRouter.get("/stats", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const force = req.query.force === "true";

    // Step 1: Attempt to read the dedicated pre-aggregated document (1 doc read!)
    if (!force) {
      let overviewDoc: any = null;
      if (adminDb) {
        const snap = await adminDb.collection("system_stats").doc("overview").get();
        if (snap.exists) {
          overviewDoc = snap.data();
          console.log(`[Server Firestore READ_DOC: 1 doc] system_stats/overview (pre-aggregated metrics)`);
        }
      } else {
        overviewDoc = await getFirestoreRestDoc("system_stats", "overview");
      }

      if (overviewDoc && (overviewDoc.userStats || overviewDoc.totalAccounts !== undefined) && (overviewDoc.examStats || overviewDoc.totalSubmissions !== undefined)) {
        // Ensure submissionsToday strictly matches current Vietnam calendar day
        const todayVnKey = formatCalendarDateKey(Date.now());
        if (overviewDoc.dailySubmissions && typeof overviewDoc.dailySubmissions === "object") {
          const countToday = Number(overviewDoc.dailySubmissions[todayVnKey]) || 0;
          overviewDoc.submissionsToday = countToday;
          if (overviewDoc.examStats) overviewDoc.examStats.submissionsToday = countToday;
        }
        console.log(`[Server Stats] Served from dedicated doc "system_stats/overview" (1 doc read / authoritative)`);
        return res.json(overviewDoc);
      }
    }

    // Step 2: If document does not exist yet (or forced), compute once and save
    console.log(`[Server Stats] Aggregated document not found. Building fresh system_stats/overview...`);
    const freshStats = await computeSystemStats();

    // Persist to system_stats/overview so all future reads are 1 single document read
    try {
      if (adminDb) {
        await adminDb.collection("system_stats").doc("overview").set(freshStats);
      } else {
        await setFirestoreRestDoc("system_stats", "overview", freshStats);
      }
      console.log(`[Server Stats] Saved computed aggregates into "system_stats/overview"`);
    } catch (saveErr) {
      console.warn("[Server Stats] Warning saving system_stats/overview:", saveErr);
    }

    return res.json(freshStats);
  } catch (err: any) {
    console.error("[adminRoutes] /stats error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// Endpoint to rebuild stats on demand
adminRouter.post("/stats/rebuild", async (req: AuthenticatedRequest, res: Response) => {
  try {
    console.log(`[Server Stats] Admin manual rebuild requested...`);
    const freshStats = await computeSystemStats();
    if (adminDb) {
      await adminDb.collection("system_stats").doc("overview").set(freshStats);
    } else {
      await setFirestoreRestDoc("system_stats", "overview", freshStats);
    }
    return res.json({ success: true, message: "Đã tái tổng hợp số liệu và cập nhật system_stats/overview thành công.", data: freshStats });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 2. ANALYTICS CHARTS (Optimized with in-memory cache & newest-first queries)
// -------------------------------------------------------------
const analyticsCache = new Map<string, { data: any; timestamp: number }>();
const ANALYTICS_TTL_MS = 180 * 1000;

export function invalidateAnalyticsCache() {
  analyticsCache.clear();
}

adminRouter.get("/analytics", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const range = (req.query.range as string) || "7d";
    const force = req.query.force === "true";

    // Check memory cache first (0 Firestore reads)
    if (!force && analyticsCache.has(range)) {
      const cached = analyticsCache.get(range)!;
      if (Date.now() - cached.timestamp < ANALYTICS_TTL_MS) {
        return res.json(cached.data);
      }
    }

    let days = 7;
    let queryLimitSubs = 300;
    let queryLimitUsers = 150;
    if (range === "30d") {
      days = 30;
      queryLimitSubs = 600;
      queryLimitUsers = 300;
    } else if (range === "90d") {
      days = 90;
      queryLimitSubs = 1000;
      queryLimitUsers = 500;
    } else if (range === "1y") {
      days = 365;
      queryLimitSubs = 1500;
      queryLimitUsers = 800;
    }

    const nowMs = Date.now();
    // Prepare date buckets strictly based on Vietnam calendar dates (UTC+7)
    const dateBuckets: Record<string, { date: string; label: string; newUsers: number; submissions: number }> = {};
    for (let i = days - 1; i >= 0; i--) {
      const targetMs = nowMs - i * 24 * 60 * 60 * 1000;
      const key = formatCalendarDateKey(targetMs);
      const vnD = new Date(targetMs + 7 * 60 * 60 * 1000);
      const label = `${vnD.getUTCDate()}/${vnD.getUTCMonth() + 1}`;
      dateBuckets[key] = { date: key, label, newUsers: 0, submissions: 0 };
    }

    // Step 1: Read pre-aggregated daily metrics from system_stats/overview (1 doc read!)
    let overviewDoc: any = null;
    try {
      if (adminDb) {
        const snap = await adminDb.collection("system_stats").doc("overview").get();
        if (snap.exists) overviewDoc = snap.data();
      } else {
        overviewDoc = await getFirestoreRestDoc("system_stats", "overview", true, 60000);
      }
    } catch (_) {}

    const hasPreAggregatedDaily = overviewDoc?.dailySubmissions && typeof overviewDoc.dailySubmissions === "object";
    if (hasPreAggregatedDaily) {
      Object.keys(overviewDoc.dailySubmissions).forEach((dKey) => {
        if (dateBuckets[dKey]) {
          dateBuckets[dKey].submissions = Number(overviewDoc.dailySubmissions[dKey]) || 0;
        }
      });
    }

    let usersList: any[] = [];
    let subList: any[] = [];

    if (adminDb) {
      // 1. Fetch recent users ordered by createdAt desc
      try {
        const usersSnap = await adminDb
          .collection("users")
          .orderBy("createdAt", "desc")
          .limit(queryLimitUsers)
          .get();
        usersList = usersSnap.docs.map((doc) => doc.data());
      } catch {
        const usersSnap = await adminDb.collection("users").limit(100).get();
        usersList = usersSnap.docs.map((doc) => doc.data());
      }

      // 2. Fetch submissions only if dailySubmissions is missing, to save heavy reads
      if (!hasPreAggregatedDaily) {
        try {
          const subSnap = await adminDb
            .collection("submissions")
            .orderBy("submittedAt", "desc")
            .limit(queryLimitSubs)
            .get();
          subList = subSnap.docs.map((doc) => doc.data());
        } catch {
          const subSnap = await adminDb.collection("submissions").limit(200).get();
          subList = subSnap.docs.map((doc) => doc.data());
        }
      }
    } else {
      usersList = await getFirestoreRestDocs("users", queryLimitUsers, true, 60000);
      if (!hasPreAggregatedDaily) {
        subList = await getFirestoreRestDocs("submissions", queryLimitSubs, true, 60000);
      }
    }

    // Populate user registrations by local calendar date (Vietnam timezone)
    usersList.forEach((data) => {
      const ts = parseTimestampMs(data.createdAt);
      if (ts) {
        const dKey = formatCalendarDateKey(ts);
        if (dateBuckets[dKey]) {
          dateBuckets[dKey].newUsers++;
        }
      }
    });

    // Populate submissions fallback if not already populated from dailySubmissions
    if (!hasPreAggregatedDaily && subList.length > 0) {
      subList.forEach((data) => {
        const ts = parseTimestampMs(data.submittedAt);
        if (ts) {
          const dKey = formatCalendarDateKey(ts);
          if (dateBuckets[dKey]) {
            dateBuckets[dKey].submissions++;
          }
        }
      });
    }

    const chartData = Object.values(dateBuckets);
    const result = { range, chartData };
    analyticsCache.set(range, { data: result, timestamp: Date.now() });
    return res.json(result);
  } catch (err: any) {
    console.error("[adminRoutes] /analytics error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 3. USER MANAGEMENT (LIST WITH PAGINATION, SEARCH, FILTER, SORT)
// -------------------------------------------------------------
adminRouter.get("/users", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 5));
    const search = ((req.query.search as string) || "").trim().toLowerCase();
    const roleFilter = (req.query.role as string) || "";
    const statusFilter = (req.query.status as string) || "";
    const providerFilter = (req.query.provider as string) || "";
    const verifiedFilter = (req.query.verified as string) || "";
    const classFilter = (req.query.class as string) || "";
    const sortField = (req.query.sort as string) || "createdAt";
    const sortOrder = (req.query.order as string) === "asc" ? "asc" : "desc";

    const isNoCache = req.query.force === "true";

    const cacheKey = `${roleFilter}__${statusFilter}`;
    const cached = userListCache.get(cacheKey);
    let users: any[] = [];

    if (!isNoCache && cached && Date.now() - cached.timestamp < 60000) {
      users = [...cached.data];
    } else {
      if (adminDb) {
        let query: Query = adminDb.collection("users");
        if (roleFilter) {
          query = query.where("role", "==", roleFilter);
        }
        if (statusFilter) {
          query = query.where("accountStatus", "==", statusFilter);
        }
        const snapshot = await query.get();
        users = snapshot.docs.map((doc) => ({
          uid: doc.id,
          ...doc.data(),
        }));
      } else {
        users = await getFirestoreRestDocs("users");
        if (roleFilter) {
          users = users.filter((u) => u.role === roleFilter);
        }
        if (statusFilter) {
          users = users.filter((u) => (u.accountStatus || "active") === statusFilter);
        }
      }
      userListCache.set(cacheKey, { data: users, timestamp: Date.now() });
    }

    // In-memory filtering for compound / optional criteria
    if (search) {
      users = users.filter(
        (u) =>
          u.displayName?.toLowerCase().includes(search) ||
          u.fullName?.toLowerCase().includes(search) ||
          u.username?.toLowerCase().includes(search) ||
          u.usernameNormalized?.includes(search) ||
          u.email?.toLowerCase().includes(search) ||
          u.uid?.toLowerCase().includes(search) ||
          u.studentClass?.toLowerCase().includes(search) ||
          u.phone?.toLowerCase().includes(search)
      );
    }

    if (providerFilter) {
      users = users.filter((u) => u.provider === providerFilter);
    }

    if (verifiedFilter !== "") {
      const isVerified = verifiedFilter === "true";
      users = users.filter((u) => Boolean(u.emailVerified) === isVerified);
    }

    if (classFilter) {
      users = users.filter((u) => u.studentClass === classFilter);
    }

    // Sorting
    users.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (sortField === "createdAt" || sortField === "lastLoginAt") {
        valA = valA ? new Date(valA).getTime() : 0;
        valB = valB ? new Date(valB).getTime() : 0;
      } else if (typeof valA === "string") {
        valA = valA.toLowerCase();
        valB = (valB || "").toLowerCase();
      }

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    const totalCount = users.length;
    const totalPages = Math.ceil(totalCount / limit);
    const paginatedUsers = users.slice((page - 1) * limit, page * limit);

    return res.json({
      items: paginatedUsers,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (err: any) {
    console.error("[adminRoutes] /users error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 4. USER DETAIL (/users/:uid)
// -------------------------------------------------------------
adminRouter.get("/users/:uid", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req.params;
    const subLimit = Math.min(50, Math.max(1, parseInt(req.query.subLimit as string) || 5));
    const logLimit = Math.min(50, Math.max(1, parseInt(req.query.logLimit as string) || 5));

    let userData: any = null;
    let studentProfile: any = null;
    let parentProfile: any = null;
    let relationships: any[] = [];
    let submissions: any[] = [];
    let auditLogs: any[] = [];

    if (adminDb) {
      const userDoc = await adminDb.collection("users").doc(uid).get();
      if (!userDoc.exists) {
        return res.status(404).json({ error: "not_found", message: "Không tìm thấy người dùng." });
      }
      userData = { uid: userDoc.id, ...userDoc.data() };

      const studentDoc = await adminDb.collection("students").doc(uid).get();
      if (studentDoc.exists) studentProfile = { id: studentDoc.id, ...studentDoc.data() };

      const parentDoc = await adminDb.collection("parents").doc(uid).get();
      if (parentDoc.exists) parentProfile = { id: parentDoc.id, ...parentDoc.data() };

      const relStudentSnap = await adminDb.collection("relationships").where("studentUid", "==", uid).get();
      relStudentSnap.forEach((d) => relationships.push({ id: d.id, ...d.data() }));

      const relParentSnap = await adminDb.collection("relationships").where("parentUid", "==", uid).get();
      relParentSnap.forEach((d) => relationships.push({ id: d.id, ...d.data() }));

      const candidateIds = Array.from(
        new Set(
          [
            uid,
            userData.username,
            userData.email,
            userData.displayName,
            studentProfile?.username,
            studentProfile?.studentCode,
          ].filter(Boolean)
        )
      );

      const subMap = new Map<string, any>();
      for (const cid of candidateIds) {
        try {
          const s1 = await adminDb
            .collection("submissions")
            .where("studentId", "==", cid)
            .limit(subLimit * 2)
            .get();
          s1.forEach((d) => subMap.set(d.id, { id: d.id, ...d.data() }));
        } catch (_) {}

        try {
          const s2 = await adminDb
            .collection("submissions")
            .where("studentUsername", "==", cid)
            .limit(subLimit * 2)
            .get();
          s2.forEach((d) => subMap.set(d.id, { id: d.id, ...d.data() }));
        } catch (_) {}
      }

      submissions = Array.from(subMap.values());
      submissions.sort((a, b) => {
        const getMs = (val: any) => {
          if (!val) return 0;
          if (typeof val.toDate === "function") return val.toDate().getTime();
          if (typeof val.toMillis === "function") return val.toMillis();
          if (typeof val.seconds === "number") return val.seconds * 1000;
          if (val instanceof Date) return val.getTime();
          return new Date(val).getTime() || 0;
        };
        return getMs(b.submittedAt) - getMs(a.submittedAt);
      });
      submissions = submissions.slice(0, subLimit);

      const logSnap = await adminDb.collection("auditLogs").where("targetUid", "==", uid).limit(logLimit).get();
      logSnap.forEach((d) => auditLogs.push({ id: d.id, ...d.data() }));
    } else {
      userData = await getFirestoreRestDoc("users", uid);
      if (!userData) {
        return res.status(404).json({ error: "not_found", message: "Không tìm thấy người dùng." });
      }
      studentProfile = await getFirestoreRestDoc("students", uid);
      parentProfile = await getFirestoreRestDoc("parents", uid);

      const allRels = await getFirestoreRestDocs("relationships");
      relationships = allRels.filter((r) => r.studentUid === uid || r.parentUid === uid);

      const candidateIds = Array.from(
        new Set(
          [
            uid,
            userData.username,
            userData.email,
            userData.displayName,
            studentProfile?.username,
            studentProfile?.studentCode,
          ].filter(Boolean)
        )
      );

      const allSubs = await getFirestoreRestDocs("submissions", 100);
      submissions = allSubs.filter((s) =>
        candidateIds.includes(s.studentId) || candidateIds.includes(s.studentUsername)
      );
      submissions.sort((a, b) => {
        const timeA = new Date(a.submittedAt || 0).getTime();
        const timeB = new Date(b.submittedAt || 0).getTime();
        return timeB - timeA;
      });
      submissions = submissions.slice(0, subLimit);

      const allLogs = await getFirestoreRestDocs("auditLogs", logLimit * 5);
      auditLogs = allLogs.filter((l) => l.targetUid === uid).slice(0, logLimit);
    }

    return res.json({
      user: userData,
      studentProfile,
      parentProfile,
      relationships,
      submissions,
      auditLogs,
    });
  } catch (err: any) {
    console.error("[adminRoutes] /users/:uid error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 5. UPDATE USER PROFILE & STATUS
// -------------------------------------------------------------
adminRouter.patch("/users/:uid", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req.params;
    const updates = req.body || {};

    // Prevent modifying protected credentials
    delete updates.password;
    delete updates.passwordHash;
    delete updates.token;

    // Only super_admin can grant admin / super_admin role
    if (updates.role && (updates.role === "admin" || updates.role === "super_admin")) {
      if (req.user?.role !== "super_admin") {
        return res.status(403).json({
          error: "permission_denied",
          message: "Chỉ Super Admin mới có quyền cấp quyền Quản trị viên.",
        });
      }
    }

    updates.updatedAt = new Date().toISOString();

    if (adminDb) {
      const userRef = adminDb.collection("users").doc(uid);
      await userRef.set(updates, { merge: true });
    } else {
      await setFirestoreRestDoc("users", uid, updates);
    }

    // Update Custom Claims if role changed and adminAuth is ready
    if (updates.role && adminAuth) {
      try {
        await adminAuth.setCustomUserClaims(uid, { role: updates.role, accountStatus: updates.accountStatus || "active" });
      } catch (claimErr) {
        console.warn("[adminRoutes] Failed to update custom claims:", claimErr);
      }
    }

    invalidateUserListCache();
    await recordAuditLog(req.user, "PROFILE_UPDATED", uid, "user", updates, req);
    return res.json({ success: true, message: "Đã cập nhật thông tin người dùng thành công." });
  } catch (err: any) {
    console.error("[adminRoutes] PATCH /users/:uid error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 6. APPROVE / SUSPEND / REACTIVATE / DISABLE / DELETE USER
// -------------------------------------------------------------
adminRouter.post("/users/:uid/approve", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req.params;
    const updateData = {
      accountStatus: "active",
      updatedAt: new Date().toISOString(),
      approvedAt: new Date().toISOString(),
      approvedBy: req.user?.uid || "admin",
    };

    if (adminDb) {
      await adminDb.collection("users").doc(uid).update(updateData);
    } else {
      await setFirestoreRestDoc("users", uid, updateData);
    }

    if (adminAuth) {
      try {
        const user = await adminAuth.getUser(uid);
        const existingClaims = user.customClaims || {};
        await adminAuth.setCustomUserClaims(uid, { ...existingClaims, accountStatus: "active" });
      } catch (e) {}
    }

    invalidateUserListCache();
    await recordAuditLog(req.user, "USER_APPROVED", uid, "user", { approvedBy: req.user?.uid }, req);
    return res.json({ success: true, message: "Đã phê duyệt tài khoản thành công." });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

adminRouter.post("/users/:uid/suspend", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req.params;
    const { reason } = req.body || {};
    const updateData = {
      accountStatus: "suspended",
      suspendedReason: reason || "Tạm khoá bởi Quản trị viên",
      updatedAt: new Date().toISOString(),
    };

    if (adminDb) {
      await adminDb.collection("users").doc(uid).update(updateData);
    } else {
      await setFirestoreRestDoc("users", uid, updateData);
    }

    if (adminAuth) {
      try {
        const user = await adminAuth.getUser(uid);
        const existingClaims = user.customClaims || {};
        await adminAuth.setCustomUserClaims(uid, { ...existingClaims, accountStatus: "suspended" });
      } catch (e) {}
    }

    invalidateUserListCache();
    await recordAuditLog(req.user, "USER_SUSPENDED", uid, "user", { reason }, req);
    return res.json({ success: true, message: "Đã tạm khoá tài khoản thành công." });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

adminRouter.post("/users/:uid/reactivate", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req.params;
    const updateData = {
      accountStatus: "active",
      updatedAt: new Date().toISOString(),
    };

    if (adminDb) {
      await adminDb.collection("users").doc(uid).update(updateData);
    } else {
      await setFirestoreRestDoc("users", uid, updateData);
    }

    if (adminAuth) {
      try {
        const user = await adminAuth.getUser(uid);
        const existingClaims = user.customClaims || {};
        await adminAuth.setCustomUserClaims(uid, { ...existingClaims, accountStatus: "active" });
      } catch (e) {}
    }

    invalidateUserListCache();
    await recordAuditLog(req.user, "USER_REACTIVATED", uid, "user", {}, req);
    return res.json({ success: true, message: "Đã kích hoạt lại tài khoản thành công." });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// HELPER: HARD DELETE USER & ALL RELATED DATA
// -------------------------------------------------------------
async function hardDeleteUser(uid: string): Promise<{ success: boolean; reason?: string; username?: string; role?: string }> {
  try {
    let userData: any = null;
    if (adminDb) {
      const docSnap = await adminDb.collection("users").doc(uid).get();
      if (docSnap.exists) userData = docSnap.data();
    } else {
      userData = await getFirestoreRestDoc("users", uid, false);
    }

    const role = userData?.role || "";
    if (role === "super_admin") {
      return { success: false, reason: "Không thể xoá tài khoản Super Admin." };
    }

    const username = (userData?.username || userData?.usernameNormalized || "").toLowerCase();

    // 1. Delete from users collection
    if (adminDb) {
      await adminDb.collection("users").doc(uid).delete().catch(() => {});
    } else {
      await deleteFirestoreRestDoc("users", uid);
    }

    // 2. Delete from usernames registry
    if (username) {
      if (adminDb) {
        await adminDb.collection("usernames").doc(username).delete().catch(() => {});
      } else {
        await deleteFirestoreRestDoc("usernames", username);
      }
    }

    // 3. Delete from students collection (both by username and uid)
    if (adminDb) {
      if (username) await adminDb.collection("students").doc(username).delete().catch(() => {});
      await adminDb.collection("students").doc(uid).delete().catch(() => {});
    } else {
      if (username) await deleteFirestoreRestDoc("students", username);
      await deleteFirestoreRestDoc("students", uid);
    }

    // 4. Delete from parents collection (both by username and uid)
    if (adminDb) {
      if (username) await adminDb.collection("parents").doc(username).delete().catch(() => {});
      await adminDb.collection("parents").doc(uid).delete().catch(() => {});
    } else {
      if (username) await deleteFirestoreRestDoc("parents", username);
      await deleteFirestoreRestDoc("parents", uid);
    }

    // 5. Delete relationships
    if (adminDb) {
      try {
        const rels1 = await adminDb.collection("relationships").where("studentUid", "==", uid).get();
        for (const d of rels1.docs) await d.ref.delete().catch(() => {});
        const rels2 = await adminDb.collection("relationships").where("parentUid", "==", uid).get();
        for (const d of rels2.docs) await d.ref.delete().catch(() => {});
      } catch (e) {}
    } else {
      try {
        const allRels = await getFirestoreRestDocs("relationships", 100, false);
        for (const rel of allRels) {
          if (
            rel.studentUid === uid ||
            rel.parentUid === uid ||
            (username && (rel.studentUsername === username || rel.parentUsername === username))
          ) {
            await deleteFirestoreRestDoc("relationships", rel.id);
          }
        }
      } catch (e) {}
    }

    // 6. Delete parent_link_requests
    if (adminDb) {
      try {
        if (username) {
          const reqs1 = await adminDb.collection("parent_link_requests").where("studentUsername", "==", username).get();
          for (const d of reqs1.docs) await d.ref.delete().catch(() => {});
          const reqs2 = await adminDb.collection("parent_link_requests").where("parentUsername", "==", username).get();
          for (const d of reqs2.docs) await d.ref.delete().catch(() => {});
        }
      } catch (e) {}
    } else {
      try {
        const allReqs = await getFirestoreRestDocs("parent_link_requests", 100, false);
        for (const r of allReqs) {
          if (
            r.studentUid === uid ||
            r.parentUid === uid ||
            (username && (r.studentUsername === username || r.parentUsername === username))
          ) {
            await deleteFirestoreRestDoc("parent_link_requests", r.id);
          }
        }
      } catch (e) {}
    }

    // 7. Delete submissions associated with this student
    if (adminDb) {
      try {
        const subs1 = await adminDb.collection("submissions").where("studentId", "==", uid).get();
        for (const d of subs1.docs) await d.ref.delete().catch(() => {});
        const subs2 = await adminDb.collection("submissions").where("studentUid", "==", uid).get();
        for (const d of subs2.docs) await d.ref.delete().catch(() => {});
        if (username) {
          const subs3 = await adminDb.collection("submissions").where("studentId", "==", username).get();
          for (const d of subs3.docs) await d.ref.delete().catch(() => {});
        }
      } catch (e) {}
    } else {
      try {
        const allSubs = await getFirestoreRestDocs("submissions", 100, false);
        for (const s of allSubs) {
          if (s.studentId === uid || s.studentUid === uid || (username && s.studentId === username)) {
            await deleteFirestoreRestDoc("submissions", s.id);
          }
        }
      } catch (e) {}
    }

    // 8. Delete from Firebase Auth if adminAuth is configured
    if (adminAuth) {
      try {
        await adminAuth.deleteUser(uid);
      } catch (authErr) {
        console.warn(`[hardDeleteUser] Could not delete Firebase Auth user ${uid}:`, authErr);
      }
    }

    return { success: true, username, role };
  } catch (err: any) {
    console.error(`[hardDeleteUser] Error deleting user ${uid}:`, err);
    return { success: false, reason: err.message };
  }
}

adminRouter.delete("/users/:uid", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { uid } = req.params;
    const result = await hardDeleteUser(uid);
    if (!result.success) {
      return res.status(403).json({ error: "forbidden", message: result.reason || "Không thể xoá tài khoản." });
    }

    invalidateUserListCache();
    clearServerRestCache();
    await recordAuditLog(req.user, "USER_DELETED", uid, "user", { username: result.username, hardDelete: true }, req);
    return res.json({ success: true, message: "Đã xoá vĩnh viễn tài khoản và toàn bộ dữ liệu liên quan thành công." });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 7. BULK OPERATIONS
// -------------------------------------------------------------
adminRouter.post("/users/bulk", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { action, uids, payload } = req.body || {};

    if (!Array.isArray(uids) || uids.length === 0) {
      return res.status(400).json({ error: "invalid_input", message: "Danh sách UIDs không hợp lệ." });
    }

    let affectedCount = 0;
    const now = new Date().toISOString();

    if (action === "delete") {
      for (const uid of uids) {
        const delRes = await hardDeleteUser(uid);
        if (delRes.success) {
          affectedCount++;
        }
      }
      invalidateUserListCache();
      clearServerRestCache();
      await recordAuditLog(req.user, "BULK_DELETE", undefined, "system", { count: affectedCount, uids }, req);
      return res.json({
        success: true,
        message: `Đã xoá vĩnh viễn ${affectedCount} tài khoản và các dữ liệu liên quan.`,
        affectedCount,
      });
    }

    if (adminDb) {
      const batch = adminDb.batch();
      for (const uid of uids) {
        const docRef = adminDb.collection("users").doc(uid);
        if (action === "approve") {
          batch.update(docRef, { accountStatus: "active", updatedAt: now, approvedBy: req.user?.uid });
          affectedCount++;
        } else if (action === "suspend") {
          batch.update(docRef, { accountStatus: "suspended", updatedAt: now, suspendedReason: payload?.reason || "Bulk suspend" });
          affectedCount++;
        } else if (action === "reactivate") {
          batch.update(docRef, { accountStatus: "active", updatedAt: now });
          affectedCount++;
        } else if (action === "assignClass" && payload?.className) {
          batch.update(docRef, { studentClass: payload.className, updatedAt: now });
          affectedCount++;
        } else if (action === "markTest") {
          batch.update(docRef, { isTestAccount: true, updatedAt: now });
          affectedCount++;
        }
      }
      await batch.commit();
    } else {
      for (const uid of uids) {
        const patch: Record<string, any> = { updatedAt: now };
        if (action === "approve") {
          patch.accountStatus = "active";
          patch.approvedBy = req.user?.uid;
        } else if (action === "suspend") {
          patch.accountStatus = "suspended";
          patch.suspendedReason = payload?.reason || "Bulk suspend";
        } else if (action === "reactivate") {
          patch.accountStatus = "active";
        } else if (action === "assignClass" && payload?.className) {
          patch.studentClass = payload.className;
        } else if (action === "markTest") {
          patch.isTestAccount = true;
        }
        await setFirestoreRestDoc("users", uid, patch);
        affectedCount++;
      }
    }

    invalidateUserListCache();
    await recordAuditLog(req.user, "BULK_OPERATION", undefined, "system", { action, count: affectedCount, uids }, req);

    return res.json({
      success: true,
      message: `Đã áp dụng thao tác "${action}" thành công cho ${affectedCount} tài khoản.`,
      affectedCount,
    });
  } catch (err: any) {
    console.error("[adminRoutes] /users/bulk error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 8. DATA HEALTH & RECONCILIATION
// -------------------------------------------------------------
adminRouter.get("/data-health", async (req: AuthenticatedRequest, res: Response) => {
  try {
    let healthDocData: any = null;
    if (adminDb) {
      const healthDoc = await adminDb.collection("system").doc("data_health_report").get();
      if (healthDoc.exists) healthDocData = healthDoc.data();
    } else {
      healthDocData = await getFirestoreRestDoc("system", "data_health_report");
    }

    if (healthDocData) {
      return res.json(healthDocData);
    }

    // Default response if never scanned
    return res.json({
      scannedAt: null,
      totalAuthUsers: 0,
      totalProfiles: 0,
      validUsersCount: 0,
      authWithoutProfileCount: 0,
      orphanProfileCount: 0,
      missingRoleCount: 0,
      duplicateEmailCount: 0,
      brokenRelationshipCount: 0,
      issues: [],
    });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

adminRouter.post("/data-health/scan", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const issues: any[] = [];
    let totalAuthUsers = 0;
    const authUsersMap = new Map<string, any>();

    // 1. Fetch Auth users if Admin SDK is connected
    if (adminAuth) {
      try {
        let nextPageToken: string | undefined;
        do {
          const listResult = await adminAuth.listUsers(1000, nextPageToken);
          listResult.users.forEach((u) => {
            totalAuthUsers++;
            authUsersMap.set(u.uid, u);
          });
          nextPageToken = listResult.pageToken;
        } while (nextPageToken);
      } catch (e) {
        console.warn("[dataHealthScan] listUsers failed:", e);
      }
    }

    // 2. Fetch Firestore profiles
    let profilesList: any[] = [];
    if (adminDb) {
      const profilesSnap = await adminDb.collection("users").get();
      profilesList = profilesSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
      profilesList = await getFirestoreRestDocs("users");
    }

    const totalProfiles = profilesList.length;
    const profileMap = new Map<string, any>();
    const emailToUidMap = new Map<string, string[]>();

    profilesList.forEach((data) => {
      const uid = data.id || data.uid;
      profileMap.set(uid, data);

      if (data.email) {
        const cleanEmail = data.email.toLowerCase().trim();
        const existing = emailToUidMap.get(cleanEmail) || [];
        existing.push(uid);
        emailToUidMap.set(cleanEmail, existing);
      }

      // Check missing role
      if (!data.role) {
        issues.push({
          id: `missing_role_${uid}`,
          type: "MISSING_ROLE",
          severity: "warning",
          description: `Tài khoản ${data.displayName || uid} chưa có role.`,
          uid,
          email: data.email,
          displayName: data.displayName,
          source: "firestore",
          safeToAutoRepair: true,
          suggestedAction: "Gán role mặc định 'student'",
        });
      }

      // Check missing createdAt
      if (!data.createdAt) {
        issues.push({
          id: `missing_created_at_${uid}`,
          type: "INVALID_METADATA",
          severity: "info",
          description: `Profile ${uid} thiếu timestamp createdAt.`,
          uid,
          source: "firestore",
          safeToAutoRepair: true,
          suggestedAction: "Bổ sung thời gian tạo hiện tại",
        });
      }
    });

    // Check duplicate emails in Firestore
    for (const [email, uids] of emailToUidMap.entries()) {
      if (uids.length > 1) {
        issues.push({
          id: `duplicate_email_${email}`,
          type: "DATA_CONFLICT",
          severity: "error",
          description: `Email "${email}" bị trùng lặp trên ${uids.length} tài khoản (${uids.join(", ")}).`,
          email,
          source: "firestore",
          safeToAutoRepair: false,
          suggestedAction: "Kiểm tra thủ công và hợp nhất/xoá tài khoản trùng",
          details: { uids },
        });
      }
    }

    // Match Auth vs Firestore if Auth users were loaded
    let validUsersCount = 0;
    let authWithoutProfileCount = 0;
    let orphanProfileCount = 0;

    if (authUsersMap.size > 0) {
      // Check Auth users without profiles
      for (const [authUid, authUser] of authUsersMap.entries()) {
        if (!profileMap.has(authUid)) {
          authWithoutProfileCount++;
          issues.push({
            id: `auth_no_profile_${authUid}`,
            type: "AUTH_WITHOUT_PROFILE",
            severity: "warning",
            description: `Tài khoản Firebase Auth (${authUser.email || authUid}) chưa có profile trong Firestore.`,
            uid: authUid,
            email: authUser.email,
            displayName: authUser.displayName,
            source: "auth",
            safeToAutoRepair: true,
            suggestedAction: "Tạo profile cơ bản từ Auth data",
          });
        } else {
          validUsersCount++;
        }
      }

      // Check Orphan Firestore profiles (profile exists in Firestore, but no Auth record)
      for (const [profUid, profData] of profileMap.entries()) {
        if (!authUsersMap.has(profUid)) {
          orphanProfileCount++;
          issues.push({
            id: `orphan_profile_${profUid}`,
            type: "ORPHAN_PROFILE",
            severity: "warning",
            description: `Profile Firestore ${profUid} (${profData.displayName || profData.email || ""}) không có tài khoản Firebase Auth tương ứng.`,
            uid: profUid,
            email: profData.email,
            displayName: profData.displayName,
            source: "firestore",
            safeToAutoRepair: false,
            suggestedAction: "Xem xét lưu trữ (archive) hoặc xoá nếu là dữ liệu rác cũ",
          });
        }
      }
    } else {
      validUsersCount = totalProfiles;
    }

    // Check broken relationships
    let brokenRelationshipCount = 0;
    try {
      let relList: any[] = [];
      if (adminDb) {
        const relSnap = await adminDb.collection("relationships").get();
        relList = relSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      } else {
        relList = await getFirestoreRestDocs("relationships");
      }

      for (const rData of relList) {
        const studentExists = profileMap.has(rData.studentUid);
        const parentExists = profileMap.has(rData.parentUid);
        if (!studentExists || !parentExists) {
          brokenRelationshipCount++;
          issues.push({
            id: `broken_rel_${rData.id}`,
            type: "BROKEN_RELATIONSHIP",
            severity: "error",
            description: `Mối quan hệ liên kết ${rData.id} trỏ tới học sinh (${rData.studentUid}) hoặc phụ huynh (${rData.parentUid}) không tồn tại.`,
            source: "firestore",
            safeToAutoRepair: true,
            suggestedAction: "Đánh dấu trạng thái 'unlinked'",
            details: { relationshipId: rData.id, studentExists, parentExists },
          });
        }
      }
    } catch (e) {}

    const report = {
      scannedAt: new Date().toISOString(),
      totalAuthUsers,
      totalProfiles,
      validUsersCount,
      authWithoutProfileCount,
      orphanProfileCount,
      missingRoleCount: issues.filter((i) => i.type === "MISSING_ROLE").length,
      duplicateEmailCount: issues.filter((i) => i.type === "DATA_CONFLICT").length,
      brokenRelationshipCount,
      issues,
    };

    // Cache report to system collection
    if (adminDb) {
      await adminDb.collection("system").doc("data_health_report").set(report);
    } else {
      await setFirestoreRestDoc("system", "data_health_report", report);
    }
    await recordAuditLog(req.user, "DATA_REPAIRED", undefined, "system", { scannedIssuesCount: issues.length }, req);

    return res.json(report);
  } catch (err: any) {
    console.error("[adminRoutes] /data-health/scan error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

adminRouter.post("/data-health/repair", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { issueIds, dryRun = true } = req.body || {};

    let report: any = null;
    if (adminDb) {
      const healthDoc = await adminDb.collection("system").doc("data_health_report").get();
      if (healthDoc.exists) report = healthDoc.data();
    } else {
      report = await getFirestoreRestDoc("system", "data_health_report");
    }

    if (!report) {
      return res.status(400).json({ error: "no_scan", message: "Vui lòng thực hiện quét đối soát trước khi sửa lỗi." });
    }

    const allIssues = report.issues || [];
    const targetIssues = Array.isArray(issueIds) && issueIds.length > 0
      ? allIssues.filter((i: any) => issueIds.includes(i.id))
      : allIssues.filter((i: any) => i.safeToAutoRepair);

    const plannedRepairs: any[] = [];
    const now = new Date().toISOString();

    for (const issue of targetIssues) {
      if (issue.type === "MISSING_ROLE" && issue.uid) {
        plannedRepairs.push({ id: issue.id, type: "MISSING_ROLE", action: "Set default role 'student'", uid: issue.uid });
        if (!dryRun) {
          if (adminDb) {
            await adminDb.collection("users").doc(issue.uid).update({ role: "student", updatedAt: now });
          } else {
            await setFirestoreRestDoc("users", issue.uid, { role: "student", updatedAt: now });
          }
        }
      } else if (issue.type === "INVALID_METADATA" && issue.uid) {
        plannedRepairs.push({ id: issue.id, type: "INVALID_METADATA", action: "Add createdAt timestamp", uid: issue.uid });
        if (!dryRun) {
          if (adminDb) {
            await adminDb.collection("users").doc(issue.uid).update({ createdAt: now });
          } else {
            await setFirestoreRestDoc("users", issue.uid, { createdAt: now });
          }
        }
      } else if (issue.type === "AUTH_WITHOUT_PROFILE" && issue.uid) {
        plannedRepairs.push({ id: issue.id, type: "AUTH_WITHOUT_PROFILE", action: "Create skeleton Firestore profile", uid: issue.uid });
        if (!dryRun) {
          const profileData = {
            uid: issue.uid,
            email: issue.email || "",
            displayName: issue.displayName || issue.email?.split("@")[0] || "User",
            role: "student",
            accountStatus: "active",
            provider: "password",
            emailVerified: false,
            createdAt: now,
            updatedAt: now,
          };
          if (adminDb) {
            await adminDb.collection("users").doc(issue.uid).set(profileData, { merge: true });
          } else {
            await setFirestoreRestDoc("users", issue.uid, profileData);
          }
        }
      } else if (issue.type === "BROKEN_RELATIONSHIP" && issue.details?.relationshipId) {
        plannedRepairs.push({ id: issue.id, type: "BROKEN_RELATIONSHIP", action: "Unlink broken relationship", relId: issue.details.relationshipId });
        if (!dryRun) {
          const updateData = {
            status: "unlinked",
            unlinkedReason: "Broken reference detected by Data Health Center",
            updatedAt: now,
          };
          if (adminDb) {
            await adminDb.collection("relationships").doc(issue.details.relationshipId).update(updateData);
          } else {
            await setFirestoreRestDoc("relationships", issue.details.relationshipId, updateData);
          }
        }
      }
    }

    if (!dryRun && plannedRepairs.length > 0) {
      await recordAuditLog(req.user, "DATA_REPAIRED", undefined, "system", { repairsCount: plannedRepairs.length }, req);
    }

    return res.json({
      dryRun,
      plannedRepairsCount: plannedRepairs.length,
      repairs: plannedRepairs,
      message: dryRun
        ? `[Dry Run] Đã phát hiện ${plannedRepairs.length} tác vụ có thể sửa tự động an toàn.`
        : `Đã áp dụng sửa lỗi thành công cho ${plannedRepairs.length} mục.`,
    });
  } catch (err: any) {
    console.error("[adminRoutes] /data-health/repair error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 9. AUDIT LOGS
// -------------------------------------------------------------
adminRouter.get("/audit-logs", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 5));
    const actionFilter = (req.query.action as string) || "";
    const actorFilter = (req.query.actor as string) || "";

    let logs: any[] = [];
    if (adminDb) {
      let q: Query = adminDb.collection("auditLogs");
      if (actionFilter) {
        q = q.where("action", "==", actionFilter);
      }
      if (actorFilter) {
        q = q.where("actorUid", "==", actorFilter);
      }
      const snap = await q.orderBy("timestamp", "desc").limit(limit).get().catch(async () => {
        return await q.limit(limit).get();
      });
      logs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } else {
      logs = await getFirestoreRestDocs("auditLogs", limit * 5);
      if (actionFilter) {
        logs = logs.filter((l) => l.action === actionFilter);
      }
      if (actorFilter) {
        logs = logs.filter((l) => l.actorUid === actorFilter);
      }
      logs.sort((a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime());
      logs = logs.slice(0, limit);
    }

    return res.json({ items: logs, total: logs.length });
  } catch (err: any) {
    console.error("[adminRoutes] /audit-logs error:", err);
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// 10. SYSTEM HEALTH
// -------------------------------------------------------------
adminRouter.get("/system-health", async (req: AuthenticatedRequest, res: Response) => {
  let dbLatency = 0;
  let dbStatus = "ok";

  if (adminDb) {
    try {
      const pingStart = Date.now();
      await adminDb.collection("system").limit(1).get();
      dbLatency = Date.now() - pingStart;
    } catch (e: any) {
      dbStatus = "error";
    }
  } else {
    try {
      const pingStart = Date.now();
      await getFirestoreRestDocs("system", 1);
      dbLatency = Date.now() - pingStart;
      dbStatus = "ok";
    } catch (e: any) {
      dbStatus = "degraded";
    }
  }

  return res.json({
    status: dbStatus === "ok" ? "healthy" : "degraded",
    environment: process.env.NODE_ENV || "development",
    serverTimestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      status: dbStatus,
      latencyMs: dbLatency,
      isFirebaseAdminConfigured: !!adminAuth,
      mode: adminDb ? "admin_sdk" : "rest_fallback",
    },
    version: "3.5.0-v3",
  });
});

// -------------------------------------------------------------
// 11. SYSTEM SETTINGS
// -------------------------------------------------------------
adminRouter.get("/settings", async (req: AuthenticatedRequest, res: Response) => {
  try {
    let settingsData: any = null;
    if (adminDb) {
      const doc = await adminDb.collection("system").doc("settings").get();
      if (doc.exists) settingsData = doc.data();
    } else {
      settingsData = await getFirestoreRestDoc("system", "settings");
    }

    if (settingsData) {
      return res.json(settingsData);
    }

    const defaultSettings = {
      registrationEnabled: true,
      googleLoginEnabled: true,
      passwordLoginEnabled: true,
      requireEmailVerification: false,
      requireAdminApproval: false,
      defaultStudentStatus: "active",
      allowedEmailDomains: [],
      maintenanceMode: false,
      pageSize: 20,
    };
    return res.json(defaultSettings);
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

adminRouter.put("/settings", requireSuperAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const settings = req.body || {};
    settings.updatedAt = new Date().toISOString();
    settings.updatedBy = req.user?.uid || "super_admin";

    if (adminDb) {
      await adminDb.collection("system").doc("settings").set(settings, { merge: true });
    } else {
      await setFirestoreRestDoc("system", "settings", settings);
    }

    await recordAuditLog(req.user, "ADMIN_LOGIN", undefined, "system", { updatedSettings: true }, req);

    return res.json({ success: true, message: "Đã lưu cài đặt hệ thống thành công." });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message });
  }
});

// -------------------------------------------------------------
// WALLET, DEBT & EXAM MERGE MANAGEMENT (PHẦN C & PHẦN F)
// -------------------------------------------------------------

// GET /api/admin/wallet/overview
adminRouter.get("/wallet/overview", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const force = req.query.force === "true";
    const overview = await getWalletOverview(force);
    return res.json({ success: true, overview });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// GET /api/admin/wallet/spending-history (Base = 5, load more 5 per click)
adminRouter.get("/wallet/spending-history", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const limitParam = req.query.limit ? Number(req.query.limit) : 5;
    const cursor = req.query.cursor ? String(req.query.cursor) : undefined;
    const filterType = req.query.type ? String(req.query.type) : undefined;
    const force = req.query.force === "true";

    const result = await getGlobalSpendingHistory({
      limit: limitParam,
      cursor,
      filterType,
      force,
    });
    return res.json({ success: true, ...result });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// POST /api/admin/course-entitlements/grant
adminRouter.post("/course-entitlements/grant", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { studentUid, courseId, lessonId, action, reason } = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";
    const result = await grantOrRevokeCourseEntitlement(
      adminUid,
      adminName,
      studentUid,
      courseId,
      lessonId,
      action || "grant",
      reason
    );
    await recordAuditLog(
      req.user,
      action === "revoke" ? "REVOKE_COURSE_ENTITLEMENT" : "GRANT_COURSE_ENTITLEMENT",
      studentUid,
      "course_entitlement",
      { courseId, lessonId, action, reason },
      req
    );
    return res.json({
      success: true,
      message: action === "revoke" ? "Đã thu hồi quyền truy cập khóa học." : "Đã cấp quyền truy cập khóa học thành công!",
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "course_entitlement_error", message: err.message || String(err) });
  }
});

// GET /api/admin/wallet/students
adminRouter.get("/wallet/students", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { search, filterStatus, className, limit, offset } = req.query;
    const isForce = req.query.force === "true";
    const result = await getStudentDebtSummaries({
      search: search as string,
      filterStatus: filterStatus as any,
      className: className as string,
      limit: limit ? Number(limit) : 50,
      offset: offset ? Number(offset) : 0,
      force: isForce,
    });
    return res.json({ success: true, items: result.items, total: result.total });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// GET /api/admin/wallet/students/:uid/details
adminRouter.get("/wallet/students/:uid/details", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = req.params.uid;
    const force = req.query.force === "true";
    const details = await getStudentWalletDetails(uid, force);
    return res.json({ success: true, ...details });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// POST /api/admin/wallet/sync-students
adminRouter.post("/wallet/sync-students", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await syncStudentsToWallets();
    await recordAuditLog(
      req.user,
      "SYNC_STUDENTS_TO_WALLETS",
      "wallets",
      "wallet_system",
      result,
      req
    );
    return res.json({
      success: true,
      message: `Đồng bộ ví học sinh thành công! Tổng cộng ${result.totalStudents} học sinh (Tạo mới: ${result.createdCount}, Cập nhật: ${result.updatedCount}).`,
      ...result,
    });
  } catch (err: any) {
    return res.status(500).json({ error: "sync_error", message: err.message || String(err) });
  }
});

// PATCH /api/admin/wallet/students/:uid/profile
adminRouter.patch("/wallet/students/:uid/profile", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const studentUid = req.params.uid;
    const { verifiedName, isVerified, fullName, currentClass } = req.body || {};
    const adminUid = req.user?.uid || "admin";

    const updated = await updateStudentWalletProfile(studentUid, {
      verifiedName,
      isVerified,
      fullName,
      currentClass,
      adminUid,
    });

    await recordAuditLog(
      req.user,
      "UPDATE_STUDENT_WALLET_PROFILE",
      studentUid,
      "student_wallet",
      { verifiedName, isVerified, fullName, currentClass },
      req
    );

    return res.json({
      success: true,
      message: "Cập nhật hồ sơ và tên xác thực ví học sinh thành công!",
      wallet: updated,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "profile_update_error", message: err.message || String(err) });
  }
});

// GET /api/admin/wallet/deposit-requests
adminRouter.get("/wallet/deposit-requests", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, search, limit } = req.query;
    const isForce = req.query.force === "true";
    const requests = await getDepositRequests({
      status: status as string,
      search: search as string,
      limit: limit ? Number(limit) : 50,
      force: isForce,
    });
    return res.json({ success: true, items: requests });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// POST /api/admin/wallet/deposit-requests/:id/approve
adminRouter.post("/wallet/deposit-requests/:id/approve", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requestId = req.params.id;
    const { externalCollectionNote } = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";

    const result = await approveDepositRequest(requestId, adminUid, adminName, externalCollectionNote);
    await recordAuditLog(
      req.user,
      "APPROVE_DEPOSIT_REQUEST",
      requestId,
      "deposit_request",
      { newBalanceVnd: result.newBalanceVnd, externalCollectionNote },
      req
    );

    return res.json({
      success: true,
      message: "Đã phê duyệt yêu cầu nạp và cộng tiền vào ví thành công!",
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "approval_error", message: err.message || String(err) });
  }
});

// POST /api/admin/wallet/deposit-requests/:id/reject
adminRouter.post("/wallet/deposit-requests/:id/reject", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requestId = req.params.id;
    const { reason } = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";

    const result = await rejectDepositRequest(requestId, adminUid, adminName, reason);
    await recordAuditLog(
      req.user,
      "REJECT_DEPOSIT_REQUEST",
      requestId,
      "deposit_request",
      { reason },
      req
    );

    return res.json({
      success: true,
      message: "Đã từ chối yêu cầu nạp tiền.",
      request: result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "rejection_error", message: err.message || String(err) });
  }
});

// POST /api/admin/wallet/students/:uid/collections
adminRouter.post("/wallet/students/:uid/collections", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const studentUid = req.params.uid;
    const { amountVnd, collectionDate, paymentMethod, referenceCode, note, creditToWallet } = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";

    const result = await recordManualCashCollection(adminUid, adminName, studentUid, {
      amountVnd: Number(amountVnd),
      collectionDate,
      paymentMethod,
      referenceCode,
      note,
      creditToWallet: Boolean(creditToWallet),
    });

    await recordAuditLog(
      req.user,
      "MANUAL_CASH_COLLECTION",
      studentUid,
      "student_wallet",
      { amountVnd, paymentMethod, creditToWallet, note },
      req
    );

    return res.json({
      success: true,
      message: "Đã ghi nhận khoản thu tiền ngoài hệ thống thành công!",
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "collection_error", message: err.message || String(err) });
  }
});

// POST /api/admin/wallet/students/:uid/debt-adjustments
adminRouter.post("/wallet/students/:uid/debt-adjustments", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const studentUid = req.params.uid;
    const { amountVnd, type, reason } = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";

    const result = await adjustStudentDebt(adminUid, adminName, studentUid, {
      amountVnd: Number(amountVnd),
      type,
      reason,
    });

    await recordAuditLog(
      req.user,
      "ADJUST_STUDENT_DEBT",
      studentUid,
      "student_debt",
      { amountVnd, type, reason },
      req
    );

    return res.json({
      success: true,
      message: "Đã cập nhật điều chỉnh công nợ thành công!",
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "debt_adjustment_error", message: err.message || String(err) });
  }
});

// POST /api/admin/exam-entitlements/grant
adminRouter.post("/exam-entitlements/grant", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { studentUid, examId, action, reason } = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";

    const result = await grantOrRevokeExamEntitlement(
      adminUid,
      adminName,
      studentUid,
      examId,
      action || "grant",
      reason
    );

    await recordAuditLog(
      req.user,
      action === "revoke" ? "REVOKE_EXAM_ENTITLEMENT" : "GRANT_EXAM_ENTITLEMENT",
      studentUid,
      "exam_entitlement",
      { examId, action, reason },
      req
    );

    return res.json({
      success: true,
      message: action === "revoke" ? "Đã thu hồi quyền truy cập bài thi." : "Đã cấp quyền truy cập bài thi thành công!",
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "entitlement_grant_error", message: err.message || String(err) });
  }
});

// POST /api/admin/exams/merge
adminRouter.post("/exams/merge", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const payload = req.body || {};
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";

    const result = await mergeExams({
      ...payload,
      actorUid: adminUid,
      actorName: adminName,
    });

    return res.status(201).json({
      success: true,
      message: `Đã gộp ${payload.sourceExamIds?.length || 0} bài thi thành công!`,
      ...result,
    });
  } catch (err: any) {
    return res.status(400).json({ error: "merge_error", message: err.message || String(err) });
  }
});

// -------------------------------------------------------------
// ADMIN WALLET DIRECT EDIT & VOUCHER MANAGEMENT
// -------------------------------------------------------------

// POST /api/admin/wallets/:uid/direct-edit
adminRouter.post("/wallets/:uid/direct-edit", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const studentUid = req.params.uid;
    const adminUid = req.user?.uid || "admin";
    const adminName = req.user?.displayName || "Quản trị viên";
    const payload = req.body || {};

    const result = await adminDirectEditWallet(adminUid, adminName, studentUid, payload);
    await recordAuditLog(
      req.user,
      "DIRECT_EDIT_WALLET",
      studentUid,
      "student_wallet",
      payload,
      req
    );

    return res.json(result);
  } catch (err: any) {
    return res.status(400).json({ error: "wallet_edit_error", message: err.message || String(err) });
  }
});

// GET /api/admin/vouchers
adminRouter.get("/vouchers", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const force = req.query.force === "true";
    const items = await getVouchersList(force);
    return res.json({ success: true, items });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// GET /api/admin/vouchers/usages
adminRouter.get("/vouchers/usages", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const force = req.query.force === "true";
    const voucherId = (req.query.voucherId as string) || undefined;
    const items = await getVoucherUsagesList(voucherId, force);
    return res.json({ success: true, items, total: items.length });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// GET /api/admin/vouchers/:id/usages
adminRouter.get("/vouchers/:id/usages", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const force = req.query.force === "true";
    const id = req.params.id;
    const items = await getVoucherUsagesList(id, force);
    return res.json({ success: true, items, total: items.length });
  } catch (err: any) {
    return res.status(500).json({ error: "server_error", message: err.message || String(err) });
  }
});

// POST /api/admin/vouchers
adminRouter.post("/vouchers", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const voucher = await createVoucher(req.body || {});
    await recordAuditLog(
      req.user,
      "CREATE_VOUCHER",
      voucher.id,
      "voucher",
      voucher,
      req
    );
    return res.status(201).json({ success: true, voucher, message: "Tạo voucher mới thành công!" });
  } catch (err: any) {
    return res.status(400).json({ error: "create_voucher_error", message: err.message || String(err) });
  }
});

// PATCH /api/admin/vouchers/:id
adminRouter.patch("/vouchers/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id;
    const voucher = await updateVoucher(id, req.body || {});
    await recordAuditLog(
      req.user,
      "UPDATE_VOUCHER",
      id,
      "voucher",
      req.body,
      req
    );
    return res.json({ success: true, voucher, message: "Cập nhật voucher thành công!" });
  } catch (err: any) {
    return res.status(400).json({ error: "update_voucher_error", message: err.message || String(err) });
  }
});

// DELETE /api/admin/vouchers/:id
adminRouter.delete("/vouchers/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id;
    await deleteVoucher(id);
    await recordAuditLog(
      req.user,
      "DELETE_VOUCHER",
      id,
      "voucher",
      { id },
      req
    );
    return res.json({ success: true, message: "Đã xóa voucher thành công!" });
  } catch (err: any) {
    return res.status(400).json({ error: "delete_voucher_error", message: err.message || String(err) });
  }
});

// GET /api/admin/courses/purchases (strictly max 2 records per load)
adminRouter.get("/courses/purchases", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawLimit = req.query.limit ? Number(req.query.limit) : MAX_COURSE_PURCHASES_PAGE_SIZE;
    const limitParam = Math.min(MAX_COURSE_PURCHASES_PAGE_SIZE, Math.max(1, Math.floor(rawLimit || MAX_COURSE_PURCHASES_PAGE_SIZE)));
    const courseId = req.query.courseId ? String(req.query.courseId) : undefined;
    const cursor = req.query.cursor ? String(req.query.cursor) : undefined;
    const scope = req.query.scope === "course" || req.query.scope === "lesson" ? req.query.scope : "all";
    const status = req.query.status === "active" || req.query.status === "revoked" ? req.query.status : "all";
    const force = req.query.force === "true";

    const result = await getAdminCoursePurchases({
      courseId,
      limit: limitParam,
      cursor,
      scope,
      status,
      force,
    });
    return res.json({ success: true, ...result });
  } catch (err: any) {
    return res.status(500).json({ error: "course_purchases_error", message: err.message || String(err) });
  }
});

// GET /api/admin/courses/:courseId/purchases (strictly max 2 records per load)
adminRouter.get("/courses/:courseId/purchases", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawLimit = req.query.limit ? Number(req.query.limit) : MAX_COURSE_PURCHASES_PAGE_SIZE;
    const limitParam = Math.min(MAX_COURSE_PURCHASES_PAGE_SIZE, Math.max(1, Math.floor(rawLimit || MAX_COURSE_PURCHASES_PAGE_SIZE)));
    const courseId = req.params.courseId;
    const cursor = req.query.cursor ? String(req.query.cursor) : undefined;
    const scope = req.query.scope === "course" || req.query.scope === "lesson" ? req.query.scope : "all";
    const status = req.query.status === "active" || req.query.status === "revoked" ? req.query.status : "all";
    const force = req.query.force === "true";

    const result = await getAdminCoursePurchases({
      courseId,
      limit: limitParam,
      cursor,
      scope,
      status,
      force,
    });
    return res.json({ success: true, ...result });
  } catch (err: any) {
    return res.status(500).json({ error: "course_purchases_error", message: err.message || String(err) });
  }
});

// POST /api/admin/courses/probe-video
adminRouter.post("/courses/probe-video", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { url } = req.body || {};
    if (!url || typeof url !== "string") {
      return res.status(400).json({ error: "missing_url", message: "Thiếu URL video cần đo thời lượng." });
    }
    const probe = await probeVideoDuration(url);
    return res.json({
      success: true,
      found: Boolean(probe && (probe.durationSeconds > 0 || probe.title)),
      ...(probe || { durationSeconds: 0, durationMinutes: 0 }),
    });
  } catch (err: any) {
    return res.status(400).json({ error: "probe_video_error", message: err.message || String(err) });
  }
});

// POST /api/admin/courses/sync-builtin
// Pushes built-in courses (Lịch sử 12 Cô Nguyễn Hương Sen, Toán 12 Thầy Đỗ Văn Đức, or "all") into Firestore for full Admin editing.
adminRouter.post("/courses/sync-builtin", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawId = typeof req.body?.courseId === "string" ? req.body.courseId.trim() : "";
    const force = Boolean(req.body?.force);

    if (rawId === "all") {
      const results = [];
      for (const cid of BUILTIN_COURSE_SEED_IDS) {
        const itemRes = await syncBuiltinCourseToFirestore(cid, {
          force,
          actorUid: req.user?.uid || "admin",
          actorName: req.user?.displayName || req.user?.email || "Admin",
        });
        if (itemRes.synced) {
          invalidateCourseServerCache(itemRes.courseId);
          await recordAuditLog(
            req.user,
            "sync_builtin_course",
            itemRes.courseId,
            "course",
            {
              courseId: itemRes.courseId,
              lessonCount: itemRes.lessonCount,
              mode: itemRes.mode,
              force,
              seedVersion: itemRes.seedVersion,
            },
            req
          );
        }
        results.push(itemRes);
      }
      return res.json({
        success: true,
        courseId: "all",
        synced: results.some((r) => r.synced),
        results,
      });
    }

    const requestedId = rawId || LICH_SU_HUONG_SEN_COURSE_ID;

    const result = await syncBuiltinCourseToFirestore(requestedId, {
      force,
      actorUid: req.user?.uid || "admin",
      actorName: req.user?.displayName || req.user?.email || "Admin",
    });

    if (result.synced) {
      invalidateCourseServerCache(result.courseId);
      await recordAuditLog(
        req.user,
        "sync_builtin_course",
        result.courseId,
        "course",
        {
          courseId: result.courseId,
          lessonCount: result.lessonCount,
          mode: result.mode,
          force,
          seedVersion: result.seedVersion,
        },
        req
      );
    }

    return res.json({ success: true, ...result });
  } catch (err: any) {
    return res.status(400).json({
      error: "sync_builtin_course_error",
      message: err?.message || "Không thể đồng bộ khóa học mẫu lên Firebase.",
    });
  }
});

// AI Shop & Customer Billing/Debt Management Admin Routes
adminRouter.use("/ai-shop", aiShopAdminRouter);

// Free Welfare Minigame Event Admin Routes
adminRouter.use("/minigames", minigameAdminRouter);

// Document Repository Admin & Moderation Routes
adminRouter.use("/documents", documentLibraryAdminRouter);

// POST /api/admin/notifications/broadcast — Push real Web & Android notification for new events/features
adminRouter.post("/notifications/broadcast", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = broadcastNotificationSchema.parse(req.body || {});
    const item = await publishDeviceNotification({
      recipientUid: parsed.recipientUid || "all",
      type: parsed.type,
      title: parsed.title,
      message: parsed.message,
      route: parsed.route,
      actorName: req.user!.displayName || req.user!.email || "Admin",
    });
    return res.status(201).json({ success: true, notification: item });
  } catch (err: any) {
    return res.status(400).json({
      error: "broadcast_error",
      message: err?.issues?.[0]?.message || err?.message || "Không thể gửi thông báo.",
    });
  }
});

