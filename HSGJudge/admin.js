// ============================================================================
//  HSG·OJ — Ultra-Detailed Admin Control Center (Zero-Firestore-Read First!)
//  - 6 Tabs: Students Roster + Deep Inspector, Class Overview & Early Warning,
//            Score & Roadmap Matrix, Global Submissions Monitor,
//            Editorial Locks & Class Groups, Firestore Quota & Cache Audit
//  - Optimization Strategy:
//      * Opening #/admin performs 0 Firestore reads (RTDB Roster + Admin CRM)
//      * Lazy-loads full RTDB profiles & per-student submissions on demand
//      * Lazy-loads config/secrets ONLY on Locks tab (cached 30 min)
//      * Never scans Firestore `users` automatically; provides 1-read count
//        check (getCountFromServer) + explicit 1-click Firestore->RTDB mirror
//      * Mutates all caches in-place after every write (0 post-write reads!)
// ============================================================================

import {
  ROOT_ADMIN_UID,
  OFFICIAL_EXAM_MAX_POINTS,
  isRoadmapCode,
  fetchPublicProfileByUid,
  fetchUserRecentSubmissions,
  fetchOlderSubmissions,
  adminFetchSecretKey,
  adminSaveLocks,
  adminSaveSecretKey,
  adminFetchRtdbRoster,
  adminFetchAllPublicProfiles,
  adminFetchCrm,
  adminSaveCrmGroup,
  adminDeleteCrmGroup,
  adminSaveStudentCrm,
  adminBulkUpdateStudentCrm,
  adminExportCrmBackup,
  adminImportCrmBackup,
  adminGetFirestoreUserCount,
  adminFetchFirestoreUser,
  adminGetCachedFirestoreUsers,
  adminSyncFirestoreUsersToCrm,
  adminSetUserUnlock,
  adminBulkSetUserUnlock,
  adminUpdateStudentAccount,
  adminUpdateStudentExamScores,
  adminUpdateStudentRoadmapProblem,
  adminFetchLatestSubmissions,
  adminFetchAllSubmissionsSnapshot,
  adminRevokeSubmissionsAndRecalculate,
  adminRecalculateAllStudentsScores,
  adminDeleteSubmission,
  adminDeleteSubmissionsAndRecalculateMulti,
  adminDeleteStudentData,
  adminFetchAiAudits,
  adminSaveAiAuditRecord,
  adminUpdateAiAuditReview,
  adminZeroAiAudit,
  adminBulkZeroAiAudits,
  sendWorldChatMessage,
  fetchPrivateSubmissionCode,
  computeCodeSha256Hex,
  getQuotaStats,
  getFirestoreAuditLog,
  getCacheInventory,
  clearClientCaches,
  fetchCommunitySubmissionsStats,
  getCachedCommunityStats,
} from './firebase-client.js?v=20270102a';
import {
  analyzeSubmissionForAI,
  estimateMinPlausibleCodingSec,
  formatSecBrief,
  getAiRiskMeta,
} from './ai-detector.js?v=20270101c';
import {
  COMPETITIVE_OUTFITS,
  COMPETITIVE_TITLES,
  COMPETITIVE_BANNERS,
  COMPETITIVE_AURAS,
  parseAvatarColorMeta,
  packAvatarColorMeta,
  renderVipTitlePillHtml,
} from './rank-showcase.js?v=20270101d';
import {
  parseSubmissionScoreMode,
  formatSolveDuration,
} from './contests-catalog.js?v=20270101c';
import { renderBrandEmblemSvg } from './brand-assets.js?v=20270101c';

const CRM_STATUS_META = {
  excellent: { label: '⭐ Xuất sắc', cls: 'adm-st-excellent' },
  active: { label: '✅ Tích cực', cls: 'adm-st-active' },
  watch: { label: '⚠ Cần kèm', cls: 'adm-st-watch' },
  inactive: { label: '💤 Ít hoạt động', cls: 'adm-st-inactive' },
  paused: { label: '⏸ Tạm nghỉ', cls: 'adm-st-paused' },
};

const QUICK_TAGS = [
  'Đội tuyển QG',
  'Đội tuyển Tỉnh',
  'Mạnh DP',
  'Mạnh Đồ thị',
  'Cần ôn Số học',
  'Cần ôn DP',
  'Chăm chỉ',
  'Cần nhắc tiến độ',
];

const GROUP_COLORS = ['#2563eb', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#059669', '#4f46e5', '#dc2626'];

const adminState = {
  lastAuthUid: null,
  activeTab: 'students', // 'students' | 'overview' | 'matrix' | 'submissions' | 'locks' | 'quota'
  initialized: false,
  loadingBase: false,
  rosterRaw: [],
  profilesMap: null,
  crmData: { groups: {}, students: {}, meta: {} },
  crmMode: 'rtdb',
  fsUsersMap: new Map(),
  fsUsersSyncedAt: 0,
  fsExactCount: null,
  secretKey: '',
  secretLoaded: false,
  secretVisible: false,

  // Student roster filters & pagination
  stuSearch: '',
  stuGroup: 'ALL',
  stuStatus: 'ALL',
  stuUnlock: 'ALL',
  stuSort: 'points_desc',
  stuPage: 1,
  stuPageSize: 20,
  selectedUids: new Set(),

  // Student deep inspector modal
  inspectUid: null,
  inspectTab: 'profile', // 'profile' | 'exams' | 'roadmap' | 'subs' | 'security'
  inspectProfile: null,
  inspectSubs: [],
  inspectFsUser: null,
  inspectLoading: false,
  inspectEditScoresMode: false,
  inspectSubVerdict: 'ALL',
  inspectSubKind: 'ALL',
  inspectSubProb: '',
  inspectRmChapter: 'ALL',
  inspectRmStatus: 'ALL',

  // Matrix tab
  matrixMode: 'exams', // 'exams' | 'roadmap'
  matrixExam: 'ALL',
  matrixGroup: 'ALL',
  matrixSearch: '',

  // Global submissions monitor tab
  subsItems: [],
  subsLoaded: false,
  subsHasMore: true,
  subsLoading: false,
  subsFilterUser: '',
  subsFilterGroup: 'ALL',
  subsFilterKind: 'ALL',
  subsFilterProb: '',
  subsFilterVerdict: 'ALL',
  selectedSubIds: new Set(),

  // Group editor state
  editingGroupId: null,

  // Anti-AI Cheat Audit state (0 Firestore reads via RTDB /admin_ai_audit!)
  aiAuditsMap: new Map(),
  aiAuditsMode: 'rtdb',
  aiAuditsLoaded: false,
  aiFilterRisk: 'ALL',     // 'ALL' | 'HIGH70' | 'MED50' | 'CLEAN' | 'PENDING' | 'CONFIRMED' | 'CLEARED'
  aiFilterUser: '',
  aiFilterProb: '',
  aiFilterGroup: 'ALL',
  aiSort: 'score_desc',    // 'score_desc' | 'latest'
  aiThreshold: 60,
  aiBatchScanning: false,
  selectedAiIds: new Set(),
  aiSandboxCode: '',
  aiSandboxScenario: 'static', // 'static' | 'fast_paste_15s' | 'devcpp_300s' | 'manual_typing'
  aiSandboxResult: null,

  // Anti-Hack / Anti-Tampermonkey Forensic Audit state
  forensicReport: null,       // { scannedAt, totalSubs, rows: [...] }
  forensicScanning: false,
  forensicVerifyingUid: null,
  forensicVerifyResults: new Map(), // uid -> { checked, passed, failedSubs: [...], missingCodeSubs: [...], details: [...] }
};

let activeRoot = null;
let activeCtx = null;

// --------------------- Utility Helpers ---------------------
function fmtRelativeTime(tsOrIso) {
  if (!tsOrIso) return 'Chưa có';
  const ts = typeof tsOrIso === 'number' ? tsOrIso : Date.parse(tsOrIso);
  if (!Number.isFinite(ts) || ts <= 0) return 'Chưa có';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days} ngày trước`;
  if (days < 365) return `${Math.floor(days / 30)} tháng trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
}

function fmtDateTime(tsOrIso) {
  if (!tsOrIso) return '—';
  const ts = typeof tsOrIso === 'number' ? tsOrIso : Date.parse(tsOrIso);
  if (!Number.isFinite(ts) || ts <= 0) return '—';
  return new Date(ts).toLocaleString('vi-VN');
}

function fmtCacheAge(ts) {
  if (!ts) return 'Chưa tải';
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 5) return 'Vừa cập nhật';
  if (sec < 60) return `${sec}s trước`;
  return `${Math.floor(sec / 60)} phút trước`;
}

function csvCell(v) {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadFile(filename, content, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}

function getAllExamCodesOrdered(ctx) {
  const out = [];
  for (const ex of ctx.state.exams || []) {
    for (const p of ex.problems || []) {
      out.push({
        examId: ex.id,
        examNum: ex.num,
        code: p.code,
        name: p.name,
        max: OFFICIAL_EXAM_MAX_POINTS[p.code] || parseFloat(String(p.points).replace(',', '.')) || 7,
      });
    }
  }
  return out;
}

function getReadyChapters(ctx) {
  return (ctx.state.roadmapData?.chapters || []).filter(c => c.ready);
}

// --------------------- Merge Zero-Read Roster + CRM + Optional Profiles/FS Cache ---------------------
function buildMergedStudents(ctx) {
  const byUid = new Map();
  const crmStudents = adminState.crmData?.students || {};
  const crmGroups = adminState.crmData?.groups || {};
  const profilesMap = adminState.profilesMap;

  const ensureSlot = (uid) => {
    if (!byUid.has(uid)) byUid.set(uid, { uid });
    return byUid.get(uid);
  };

  for (const row of adminState.rosterRaw || []) {
    if (row && row.uid) Object.assign(ensureSlot(row.uid), { _lb: row });
  }
  if (profilesMap) {
    for (const [uid, prof] of profilesMap.entries()) {
      Object.assign(ensureSlot(uid), { _pub: prof });
    }
  }
  for (const [uid, crm] of Object.entries(crmStudents)) {
    Object.assign(ensureSlot(uid), { _crm: crm });
  }
  for (const [uid, fsU] of adminState.fsUsersMap.entries()) {
    Object.assign(ensureSlot(uid), { _fs: fsU });
  }
  if (ctx.state.user?.uid) {
    const slot = ensureSlot(ctx.state.user.uid);
    if (!slot._fs) slot._fs = ctx.state.user;
  }

  const now = Date.now();
  const totalRmCount = ctx.state.roadmapProblemsMap?.size || 1985;
  const students = [];

  for (const [uid, raw] of byUid.entries()) {
    const lb = raw._lb || {};
    const pub = raw._pub || {};
    const crm = raw._crm || {};
    const fs = raw._fs || {};

    const username = pub.username || lb.username || fs.username || crm.username || uid.slice(0, 10);
    const displayName = pub.displayName || lb.displayName || fs.displayName || crm.displayName || username;
    const role =
      fs.role ||
      (uid === ROOT_ADMIN_UID ? 'admin' : null) ||
      crm.roleMirror ||
      'student';

    let unlockedByKey = null; // null = unknown (not synced from Firestore yet)
    if (typeof fs.unlockedByKey === 'boolean') unlockedByKey = fs.unlockedByKey;
    else if (typeof crm.unlockedMirror === 'boolean') unlockedByKey = crm.unlockedMirror;

    const examScores = {
      ...(lb.scores || {}),
      ...(pub.examScores || {}),
      ...(fs.bestScores || {}),
    };

    let examPoints = 0;
    let examSolved = 0;
    for (const [code, maxP] of Object.entries(OFFICIAL_EXAM_MAX_POINTS)) {
      const sc = Number(examScores[code] || 0);
      examPoints += sc;
      if ((fs.acProblems && fs.acProblems[code] === true) || sc >= maxP - 1e-6) {
        examSolved++;
      }
    }
    examPoints = Number(Math.min(100, examPoints).toFixed(2));
    const roadmapPoints = Number(pub.roadmapPoints ?? lb.roadmapPoints ?? 0);
    const roadmapSolved = Number(pub.roadmapSolved ?? lb.roadmapSolved ?? 0);
    const commBonusInfo = getCachedCommunityStats()?.userBonusMap?.get(uid);
    const storedBonus = Number(pub.contestBonusPoints ?? lb.contestBonusPoints ?? 0);
    const contestBonusPoints = Number(commBonusInfo?.contestBonusPoints ?? storedBonus);
    const realExamAcCount = Number(commBonusInfo?.realExamAcCount ?? pub.realExamAcCount ?? lb.realExamAcCount ?? 0);
    const baseTotalPoints = Number((examPoints + roadmapPoints).toFixed(2));
    const totalPoints = Number((baseTotalPoints + contestBonusPoints).toFixed(2));
    const solvedCount = examSolved + roadmapSolved;

    const totalSubs = Number(pub.totalSubs ?? lb.totalSubs ?? 0);
    const acSubs = Number(pub.acSubs ?? lb.acSubs ?? 0);
    const acRate = totalSubs > 0 ? Math.round((acSubs / totalSubs) * 100) : 0;
    const currentStreak = Number(pub.currentStreak ?? lb.currentStreak ?? 0);
    const maxStreak = Number(pub.maxStreak ?? lb.maxStreak ?? 0);
    const updatedAt = Number(pub.updatedAt || lb.updatedAt || 0);
    const joinedAt = pub.joinedAt || fs.createdAt || crm.joinedAt || '';

    const daysSinceActive = updatedAt > 0 ? Math.floor((now - updatedAt) / 86400000) : Infinity;

    const groupId = crm.classGroup && crmGroups[crm.classGroup] ? crm.classGroup : (crm.classGroup || '');
    const groupObj = groupId && crmGroups[groupId] ? crmGroups[groupId] : null;
    const manualStatus = crm.status && CRM_STATUS_META[crm.status] ? crm.status : '';
    const effectiveStatus = manualStatus || (totalSubs === 0 ? 'inactive' : daysSinceActive > 7 ? 'inactive' : 'active');
    const tags = String(crm.tags || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    // Early-warning attention detector (for non-admin students)
    const attentionReasons = [];
    if (role !== 'admin') {
      if (manualStatus === 'watch') attentionReasons.push('GV đánh dấu cần kèm');
      if (totalSubs === 0 && totalPoints === 0) attentionReasons.push('Chưa nộp bài nào');
      else if (daysSinceActive >= 7 && manualStatus !== 'paused') attentionReasons.push(`Nghỉ ${daysSinceActive} ngày`);
      if (totalSubs >= 5 && acRate < 30) attentionReasons.push(`AC thấp (${acRate}%)`);
    }

    students.push({
      uid,
      username,
      displayName,
      avatarColor: pub.avatarColor || lb.avatarColor || '',
      school: pub.school || '',
      targetGoal: pub.targetGoal || '',
      bio: pub.bio || '',
      role,
      unlockedByKey,
      examScores,
      examPoints,
      examSolved,
      roadmapPoints,
      roadmapSolved,
      roadmapPct: totalRmCount > 0 ? Math.round((roadmapSolved / totalRmCount) * 100) : 0,
      baseTotalPoints,
      contestBonusPoints,
      realExamAcCount,
      totalPoints,
      solvedCount,
      totalSubs,
      acSubs,
      acRate,
      currentStreak,
      maxStreak,
      updatedAt,
      joinedAt,
      daysSinceActive,
      classGroup: groupId,
      classGroupName: groupObj ? groupObj.name : (groupId || ''),
      classGroupColor: groupObj ? groupObj.color : '#64748b',
      manualStatus,
      effectiveStatus,
      tags,
      teacherNote: crm.teacherNote || '',
      hasPublicProfile: Boolean(raw._pub),
      hasRtdbEntry: Boolean(raw._lb || raw._pub),
      hasFsSync: Boolean(raw._fs || crm.lastFirestoreSync),
      needsAttention: attentionReasons.length > 0,
      attentionReasons,
      rankInfo: ctx.getRankTitleInfo(totalPoints, solvedCount),
      _pub: raw._pub || null,
      _fs: raw._fs || null,
    });
  }

  return students;
}

// --------------------- Data Loaders (0 Firestore Reads by Default!) ---------------------
async function ensureBaseDataLoaded(forceRefresh = false) {
  adminState.loadingBase = true;
  try {
    // Hydrate any cached Firestore users from sessionStorage (0 Firestore reads!)
    const cachedFs = adminGetCachedFirestoreUsers();
    if (cachedFs.ts > 0) {
      adminState.fsUsersSyncedAt = cachedFs.ts;
      adminState.fsUsersMap = new Map(cachedFs.items.map(u => [u.uid, u]));
    }

    const [roster, crmRes, aiRes] = await Promise.all([
      adminFetchRtdbRoster(forceRefresh).catch(() => []),
      adminFetchCrm(forceRefresh).catch(() => ({ data: { groups: {}, students: {}, meta: {} }, mode: 'local' })),
      adminFetchAiAudits(250, forceRefresh).catch(() => ({ map: new Map(), mode: 'local' })),
      fetchCommunitySubmissionsStats(forceRefresh).catch(() => null),
    ]);

    adminState.rosterRaw = roster;
    adminState.crmData = crmRes.data;
    adminState.crmMode = crmRes.mode;
    adminState.aiAuditsMap = aiRes.map || new Map();
    adminState.aiAuditsMode = aiRes.mode || 'local';
    adminState.aiAuditsLoaded = true;
    adminState.initialized = true;
  } finally {
    adminState.loadingBase = false;
  }
}

async function ensureAllProfilesLoaded(forceRefresh = false) {
  if (!forceRefresh && adminState.profilesMap) return adminState.profilesMap;
  adminState.profilesMap = await adminFetchAllPublicProfiles(forceRefresh).catch(() => new Map());
  return adminState.profilesMap;
}

async function ensureSecretKeyLoaded(forceRefresh = false) {
  if (!forceRefresh && adminState.secretLoaded) return adminState.secretKey;
  adminState.secretKey = await adminFetchSecretKey(forceRefresh).catch(() => '');
  adminState.secretLoaded = true;
  return adminState.secretKey;
}

async function ensureAdminSubsLoaded(forceRefresh = false) {
  if (!forceRefresh && adminState.subsLoaded) return;
  adminState.subsLoading = true;
  try {
    const res = await adminFetchLatestSubmissions(25);
    adminState.subsItems = res.items;
    adminState.subsHasMore = res.hasMore;
    adminState.subsLoaded = true;
  } finally {
    adminState.subsLoading = false;
  }
}

function resetAdminLocalState() {
  adminState.initialized = false;
  adminState.rosterRaw = [];
  adminState.profilesMap = null;
  adminState.crmData = { groups: {}, students: {}, meta: {} };
  adminState.fsUsersMap = new Map();
  adminState.fsUsersSyncedAt = 0;
  adminState.fsExactCount = null;
  adminState.secretKey = '';
  adminState.secretLoaded = false;
  adminState.selectedUids.clear();
  adminState.inspectUid = null;
  adminState.subsItems = [];
  adminState.subsLoaded = false;
  adminState.aiAuditsMap = new Map();
  adminState.aiAuditsLoaded = false;
}

// --------------------- Main Entry Point ---------------------
export async function renderAdminDashboard(root, ctx, routeParam = '') {
  activeRoot = root;
  activeCtx = ctx;

  if (!ctx.isAdmin()) {
    root.innerHTML = `
      <div class="container">
        <div class="card">
          <h2 class="card-title">Truy cập bị từ chối</h2>
          <p>Chỉ tài khoản <strong>Giáo viên (Admin)</strong> mới có quyền truy cập Trung tâm Quản trị Học sinh &amp; Hệ thống.</p>
        </div>
      </div>`;
    return;
  }

  const curUid = ctx.state.user?.uid || '';
  if (adminState.lastAuthUid && adminState.lastAuthUid !== curUid) {
    resetAdminLocalState();
  }
  adminState.lastAuthUid = curUid;

  if (!adminState.initialized) {
    root.innerHTML = `
      <div class="container-wide">
        <div class="card" style="text-align:center;padding:38px 20px;color:var(--text-muted);">
          ⏳ Đang khởi tạo Trung tâm Quản trị (từ RTDB · 0 Firestore reads)...
        </div>
      </div>`;
    await ensureBaseDataLoaded(false);
  }

  if (ctx.state.route.page !== 'admin') return;

  const validTabs = new Set(['students', 'overview', 'matrix', 'submissions', 'ai_guard', 'locks', 'quota']);
  const cleanParam = String(routeParam || '').trim();
  if (validTabs.has(cleanParam)) {
    adminState.activeTab = cleanParam;
  } else if (cleanParam) {
    adminState.activeTab = 'students';
  }

  renderAdminShell();

  if (cleanParam && !validTabs.has(cleanParam)) {
    const merged = buildMergedStudents(ctx);
    const match = merged.find(s => s.uid === cleanParam || s.username === cleanParam.toLowerCase());
    if (match) {
      openStudentInspector(match.uid);
    }
  }
}

// --------------------- Shell & Top Navigation (Re-renders in-place, 0 FS reads!) ---------------------
function renderAdminShell() {
  if (!activeRoot || !activeCtx) return;
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const students = buildMergedStudents(ctx);
  const nonAdminStudents = students.filter(s => s.role !== 'admin');
  const attentionCount = nonAdminStudents.filter(s => s.needsAttention).length;
  const qStats = getQuotaStats();
  const inv = getCacheInventory();

  const aiFlaggedCount = Array.from(adminState.aiAuditsMap.values())
    .filter(a => Number(a.aiScore || 0) >= 60 && a.reviewStatus !== 'cleared').length;

  const tabs = [
    { id: 'students', icon: '👥', label: `Học sinh`, badge: String(students.length) },
    { id: 'overview', icon: '📊', label: 'Tổng quan lớp', badge: attentionCount > 0 ? `${attentionCount} ⚠` : '' },
    { id: 'matrix', icon: '📈', label: 'Ma trận điểm' },
    { id: 'submissions', icon: '📄', label: 'Bài nộp lớp' },
    { id: 'ai_guard', icon: '🛡', label: 'Chống AI & Hack', badge: aiFlaggedCount > 0 ? `${aiFlaggedCount} ⚠` : '' },
    { id: 'locks', icon: '🔐', label: 'Khóa đáp án & Lớp' },
    { id: 'quota', icon: '⚡', label: 'Quota & Cache', badge: `${qStats.firestoreReads} FS` },
  ];

  const crmBadge =
    adminState.crmMode === 'rtdb'
      ? '<span class="adm-pill-ok" title="Ghi chú, nhóm lớp & mirror đồng bộ tức thì trên RTDB (0 Firestore reads)">☁ CRM RTDB</span>'
      : '<span class="adm-pill-warn" title="Đang lưu CRM cục bộ trên trình duyệt này (Root Admin có thể cấp quyền RTDB /admins)">💾 CRM Local</span>';

  activeRoot.innerHTML = `
    <div class="container-wide adm-root">
      <div class="adm-topbar">
        <div class="adm-topbar-left">
          <div class="adm-title-row">
            ${renderBrandEmblemSvg(30)}
            <h1 class="adm-main-title">Trung Tâm Quản Trị HSG·OJ VIP</h1>
            <span class="quota-pill" title="Tổng số Firestore reads trong phiên hiện tại">🔥 ${qStats.firestoreReads} Firestore reads</span>
            <span class="adm-pill-saved" title="Số Firestore reads ước tính tiết kiệm được nhờ RTDB & Cache">💰 Tiết kiệm ~${qStats.estimatedReadsSaved} reads</span>
            ${crmBadge}
          </div>
          <div class="adm-subtitle">
            Quản lý chi tiết <strong>${nonAdminStudents.length}</strong> học sinh (${students.length - nonAdminStudents.length} admin) ·
            Tùy chỉnh bài &amp; điểm · Xóa HS / bài nộp / bài AI · Cấp Danh hiệu &amp; Banner VIP ·
            Cache: ${fmtCacheAge(inv.rtdbRoster.ts)}
          </div>
        </div>
        <div class="adm-topbar-actions">
          <button type="button" id="btnAdmBroadcast" class="btn btn-sm btn-primary" title="Gửi thông báo chính thức của Giáo viên lên Kênh Chat Thế Giới">📢 Thông báo lớp</button>
          <button type="button" id="btnAdmRefreshRtdb" class="btn btn-sm btn-soft" title="Tải lại toàn bộ dữ liệu học sinh từ RTDB (0 Firestore reads)">
            🔄 Làm mới RTDB <span style="opacity:0.75;">(0 FS)</span>
          </button>
          <a href="#/proctor" class="btn btn-sm btn-danger">👁 Phòng Giám Sát Thi →</a>
        </div>
      </div>

      <div class="adm-nav-tabs" id="admNavTabs">
        ${tabs.map(t => `
          <button type="button" class="adm-nav-tab ${adminState.activeTab === t.id ? 'active' : ''}" data-adm-tab="${t.id}">
            <span>${t.icon}</span>
            <span>${esc(t.label)}</span>
            ${t.badge ? `<span class="adm-tab-badge">${esc(t.badge)}</span>` : ''}
          </button>`).join('')}
      </div>

      <div id="admTabBody"></div>
    </div>

    <!-- ULTRA-DETAILED STUDENT INSPECTOR MODAL -->
    <div id="admStudentModal" class="modal-backdrop ${adminState.inspectUid ? 'open' : ''}">
      <div class="modal adm-inspector-modal" id="admStudentModalContent"></div>
    </div>
  `;

  activeRoot.querySelectorAll('[data-adm-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.activeTab = btn.dataset.admTab;
      renderAdminShell();
    });
  });

  $('btnAdmBroadcast')?.addEventListener('click', async () => {
    const text = prompt('📢 Nhập nội dung Thông báo Giáo viên gửi lên Kênh Chat Thế Giới:', '📢 [THÔNG BÁO GIÁO VIÊN] ');
    if (!text || !text.trim()) return;
    const me = ctx.state.user;
    if (!me) return;
    try {
      const myStats = ctx.getMyTotalStats ? ctx.getMyTotalStats() : { totalPoints: 0, solvedCount: 0, avatarColor: '#2563eb' };
      await sendWorldChatMessage({
        uid: me.uid,
        username: me.username,
        displayName: ctx.state.myPublicProfile?.displayName || me.displayName || me.username,
        avatarColor: myStats.avatarColor || '#2563eb',
        totalPoints: myStats.totalPoints || 0,
        solvedCount: myStats.solvedCount || 0,
        role: 'admin',
      }, { text: text.trim() });
      ctx.showToast('📢 Đã gửi thông báo chính thức lên Kênh Chat Thế Giới!', 'ok', 2500);
    } catch (err) {
      ctx.showToast('⚠ Lỗi gửi thông báo: ' + err.message, 'warn', 3000);
    }
  });

  $('btnAdmRefreshRtdb')?.addEventListener('click', async () => {
    const btn = $('btnAdmRefreshRtdb');
    btn.disabled = true;
    btn.textContent = '⏳ Đang làm mới...';
    try {
      await ensureBaseDataLoaded(true);
      if (adminState.profilesMap) await ensureAllProfilesLoaded(true);
      if (adminState.subsLoaded) await ensureAdminSubsLoaded(true);
      ctx.showToast('🔄 Đã làm mới dữ liệu từ RTDB (0 Firestore reads)!', 'ok', 2200);
    } finally {
      renderAdminShell();
    }
  });

  // Close modal on backdrop click
  $('admStudentModal')?.addEventListener('click', (e) => {
    if (e.target === $('admStudentModal')) closeStudentInspector();
  });

  renderActiveTabContent(students);

  if (adminState.inspectUid) {
    renderStudentInspectorModal(students);
  }
}

function $(id) {
  return document.getElementById(id);
}

async function renderActiveTabContent(students) {
  const host = $('admTabBody');
  if (!host) return;
  const tab = adminState.activeTab;

  if (tab === 'students') {
    renderStudentsTab(host, students);
  } else if (tab === 'overview') {
    renderOverviewTab(host, students);
  } else if (tab === 'matrix') {
    renderMatrixTab(host, students);
  } else if (tab === 'submissions') {
    renderAdminSubmissionsTab(host, students);
  } else if (tab === 'ai_guard') {
    renderAdminAiGuardTab(host, students);
  } else if (tab === 'locks') {
    renderLocksAndGroupsTab(host, students);
  } else if (tab === 'quota') {
    renderQuotaAndCacheTab(host, students);
  }
}

// ============================================================================
//  TAB 1 (DEFAULT): ULTRA-DETAILED STUDENT ROSTER + BULK ACTIONS + PAGINATION
// ============================================================================
function filterAndSortStudents(students) {
  const q = adminState.stuSearch.trim().toLowerCase();
  const filtered = students.filter(s => {
    if (q) {
      const hay = `${s.displayName} ${s.username} ${s.school} ${s.classGroupName} ${s.tags.join(' ')} ${s.teacherNote} ${s.uid}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (adminState.stuGroup === 'UNASSIGNED') {
      if (s.classGroup) return false;
    } else if (adminState.stuGroup !== 'ALL') {
      if (s.classGroup !== adminState.stuGroup) return false;
    }
    if (adminState.stuStatus === 'attention') {
      if (!s.needsAttention) return false;
    } else if (adminState.stuStatus === 'stale7d') {
      if (s.role === 'admin' || s.daysSinceActive < 7) return false;
    } else if (adminState.stuStatus === 'nosub') {
      if (s.role === 'admin' || s.totalSubs > 0) return false;
    } else if (adminState.stuStatus !== 'ALL') {
      if (s.effectiveStatus !== adminState.stuStatus) return false;
    }
    if (adminState.stuUnlock === 'UNLOCKED') {
      if (s.unlockedByKey !== true) return false;
    } else if (adminState.stuUnlock === 'LOCKED') {
      if (s.unlockedByKey !== false) return false;
    } else if (adminState.stuUnlock === 'UNKNOWN') {
      if (s.unlockedByKey !== null) return false;
    } else if (adminState.stuUnlock === 'ADMIN') {
      if (s.role !== 'admin') return false;
    }
    return true;
  });

  const sort = adminState.stuSort;
  filtered.sort((a, b) => {
    if (sort === 'exam_desc') return (b.examPoints - a.examPoints) || (b.examSolved - a.examSolved);
    if (sort === 'rm_desc') return (b.roadmapPoints - a.roadmapPoints) || (b.roadmapSolved - a.roadmapSolved);
    if (sort === 'ac_desc') return (b.solvedCount - a.solvedCount) || (b.totalPoints - a.totalPoints);
    if (sort === 'streak_desc') return (b.currentStreak - a.currentStreak) || (b.maxStreak - a.maxStreak);
    if (sort === 'acrate_desc') return (b.acRate - a.acRate) || (b.totalSubs - a.totalSubs);
    if (sort === 'recent_desc') return (b.updatedAt - a.updatedAt);
    if (sort === 'name_asc') return String(a.displayName).localeCompare(String(b.displayName), 'vi');
    return (b.totalPoints - a.totalPoints) || (b.solvedCount - a.solvedCount) || String(a.username).localeCompare(String(b.username));
  });
  return filtered;
}

function exportStudentsCsv(list, filename = 'DanhSachHocSinh_HSGOJ.csv') {
  const hdr = [
    'STT', 'UID', 'Username', 'HoTen', 'VaiTro', 'LopNhom', 'TrangThai', 'Truong',
    'TongDiem', 'DiemDeThi', 'BaiAC_DeThi', 'DiemLoTrinh', 'BaiAC_LoTrinh',
    'TongBaiAC', 'TongLuotNop', 'LuotAC', 'TyLeAC_%', 'Streak', 'MaxStreak',
    'QuyenDapAn', 'Tags', 'GhiChuGV', 'HoatDongGanNhat',
  ];
  const rows = list.map((s, i) => [
    i + 1, s.uid, s.username, s.displayName, s.role, s.classGroupName || '',
    CRM_STATUS_META[s.effectiveStatus]?.label || s.effectiveStatus, s.school || '',
    s.totalPoints.toFixed(2), s.examPoints.toFixed(2), s.examSolved,
    s.roadmapPoints.toFixed(2), s.roadmapSolved, s.solvedCount,
    s.totalSubs, s.acSubs, s.acRate, s.currentStreak, s.maxStreak,
    s.unlockedByKey === true ? 'DaMo' : s.unlockedByKey === false ? 'Khoa' : 'ChuaDongBo',
    s.tags.join('; '), s.teacherNote || '', s.updatedAt ? new Date(s.updatedAt).toISOString() : '',
  ].map(csvCell).join(','));
  downloadFile(filename, '\uFEFF' + [hdr.join(','), ...rows].join('\n'));
}

function renderStudentsTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const groups = Object.values(adminState.crmData?.groups || {}).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const nonAdmins = students.filter(s => s.role !== 'admin');
  const active7d = nonAdmins.filter(s => s.daysSinceActive <= 7).length;
  const attentionCnt = nonAdmins.filter(s => s.needsAttention).length;
  const avgPts = nonAdmins.length ? (nonAdmins.reduce((sum, s) => sum + s.totalPoints, 0) / nonAdmins.length) : 0;
  const totalRm = ctx.state.roadmapProblemsMap?.size || 1985;

  const filtered = filterAndSortStudents(students);
  const totalPages = Math.max(1, Math.ceil(filtered.length / adminState.stuPageSize));
  if (adminState.stuPage > totalPages) adminState.stuPage = totalPages;
  const startIdx = (adminState.stuPage - 1) * adminState.stuPageSize;
  const pageItems = filtered.slice(startIdx, startIdx + adminState.stuPageSize);
  const allPageChecked = pageItems.length > 0 && pageItems.every(s => adminState.selectedUids.has(s.uid));

  const lastSyncTs = adminState.crmData?.meta?.lastFirestoreSyncAt || adminState.fsUsersSyncedAt || 0;
  const unknownUnlockCount = nonAdmins.filter(s => s.unlockedByKey === null).length;

  host.innerHTML = `
    <div class="adm-kpi-strip">
      <button type="button" class="adm-kpi-card ${adminState.stuStatus === 'ALL' && adminState.stuGroup === 'ALL' ? 'active' : ''}" data-quick-filter="all">
        <span class="adm-kpi-lbl">👥 Tổng học sinh</span>
        <span class="adm-kpi-val">${nonAdmins.length}</span>
        <span class="adm-kpi-sub">+ ${students.length - nonAdmins.length} quản trị viên</span>
      </button>
      <button type="button" class="adm-kpi-card" data-quick-filter="active">
        <span class="adm-kpi-lbl">🔥 Học trong 7 ngày</span>
        <span class="adm-kpi-val" style="color:var(--success);">${active7d}</span>
        <span class="adm-kpi-sub">${nonAdmins.length ? Math.round((active7d / nonAdmins.length) * 100) : 0}% sĩ số lớp</span>
      </button>
      <button type="button" class="adm-kpi-card ${adminState.stuStatus === 'attention' ? 'active' : ''}" data-quick-filter="attention">
        <span class="adm-kpi-lbl">⚠ Cần giáo viên quan tâm</span>
        <span class="adm-kpi-val" style="color:${attentionCnt > 0 ? 'var(--danger)' : 'var(--success)'};">${attentionCnt}</span>
        <span class="adm-kpi-sub">Nghỉ &gt;7 ngày · AC thấp · Chưa làm</span>
      </button>
      <div class="adm-kpi-card static">
        <span class="adm-kpi-lbl">🏆 Điểm TB toàn lớp</span>
        <span class="adm-kpi-val" style="color:var(--primary);">${avgPts.toFixed(1)} đ</span>
        <span class="adm-kpi-sub">Đồng bộ quyền FS: ${lastSyncTs ? fmtCacheAge(lastSyncTs) : 'Chưa đồng bộ'}</span>
      </div>
    </div>

    ${unknownUnlockCount > 0 ? `
      <div class="adm-sync-hint">
        <div>
          <strong>💡 Tối ưu Firestore:</strong> Đang dùng dữ liệu <strong>RTDB (0 Firestore reads)</strong>.
          Có <strong>${unknownUnlockCount}</strong> tài khoản chưa có bản sao trạng thái <em>Quyền mở khóa Đáp án</em> từ Firestore.
        </div>
        <button type="button" id="btnInlineSyncFs" class="btn btn-sm btn-primary">
          🔄 Đồng bộ 1 lần từ Firestore → RTDB (~${Math.max(1, students.length)} reads)
        </button>
      </div>` : ''}

    <div class="card" style="padding:16px 18px;">
      <div class="adm-filter-grid">
        <input id="admStuSearch" class="input" placeholder="🔍 Tìm tên, @username, trường, tag, ghi chú..." value="${esc(adminState.stuSearch)}" />
        <select id="admStuGroup" class="select">
          <option value="ALL" ${adminState.stuGroup === 'ALL' ? 'selected' : ''}>Tất cả Lớp / Nhóm</option>
          <option value="UNASSIGNED" ${adminState.stuGroup === 'UNASSIGNED' ? 'selected' : ''}>— Chưa phân lớp —</option>
          ${groups.map(g => `<option value="${esc(g.id)}" ${adminState.stuGroup === g.id ? 'selected' : ''}>🏷 ${esc(g.name)}</option>`).join('')}
        </select>
        <select id="admStuStatus" class="select">
          <option value="ALL" ${adminState.stuStatus === 'ALL' ? 'selected' : ''}>Mọi trạng thái</option>
          <option value="attention" ${adminState.stuStatus === 'attention' ? 'selected' : ''}>⚠ Cần giáo viên quan tâm (${attentionCnt})</option>
          <option value="excellent" ${adminState.stuStatus === 'excellent' ? 'selected' : ''}>⭐ Xuất sắc</option>
          <option value="active" ${adminState.stuStatus === 'active' ? 'selected' : ''}>✅ Đang tích cực</option>
          <option value="watch" ${adminState.stuStatus === 'watch' ? 'selected' : ''}>🔍 Cần kèm thêm</option>
          <option value="stale7d" ${adminState.stuStatus === 'stale7d' ? 'selected' : ''}>💤 Nghỉ luyện &gt;7 ngày</option>
          <option value="nosub" ${adminState.stuStatus === 'nosub' ? 'selected' : ''}>🆕 Chưa nộp bài nào</option>
          <option value="paused" ${adminState.stuStatus === 'paused' ? 'selected' : ''}>⏸ Tạm nghỉ</option>
        </select>
        <select id="admStuUnlock" class="select">
          <option value="ALL" ${adminState.stuUnlock === 'ALL' ? 'selected' : ''}>Mọi quyền đáp án</option>
          <option value="UNLOCKED" ${adminState.stuUnlock === 'UNLOCKED' ? 'selected' : ''}>🔓 Đã mở đáp án</option>
          <option value="LOCKED" ${adminState.stuUnlock === 'LOCKED' ? 'selected' : ''}>🔒 Đang khóa</option>
          <option value="ADMIN" ${adminState.stuUnlock === 'ADMIN' ? 'selected' : ''}>👑 Quản trị viên</option>
        </select>
        <select id="admStuSort" class="select">
          <option value="points_desc" ${adminState.stuSort === 'points_desc' ? 'selected' : ''}>Sắp xếp: Tổng điểm ↓</option>
          <option value="exam_desc" ${adminState.stuSort === 'exam_desc' ? 'selected' : ''}>Điểm 5 Đề ↓</option>
          <option value="rm_desc" ${adminState.stuSort === 'rm_desc' ? 'selected' : ''}>Điểm Lộ trình ↓</option>
          <option value="ac_desc" ${adminState.stuSort === 'ac_desc' ? 'selected' : ''}>Tổng bài AC ↓</option>
          <option value="streak_desc" ${adminState.stuSort === 'streak_desc' ? 'selected' : ''}>Độ chăm chỉ (Streak) ↓</option>
          <option value="acrate_desc" ${adminState.stuSort === 'acrate_desc' ? 'selected' : ''}>Tỷ lệ AC (%) ↓</option>
          <option value="recent_desc" ${adminState.stuSort === 'recent_desc' ? 'selected' : ''}>Hoạt động gần nhất ↓</option>
          <option value="name_asc" ${adminState.stuSort === 'name_asc' ? 'selected' : ''}>Họ tên A → Z</option>
        </select>
        <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
          <button type="button" id="btnAdmRecalcAllScores" class="btn btn-sm btn-primary" title="Tổng hợp lại toàn bộ điểm Đề thi, Lộ trình, Thưởng Thi Thật ×10 và số lượt nộp từ lịch sử bài nộp gốc lên Hồ sơ & BXH">🧮 Tổng hợp điểm toàn lớp</button>
          <button type="button" id="btnAdmExportFiltered" class="btn btn-sm btn-soft" title="Xuất danh sách đang lọc ra tệp Excel CSV">📥 Xuất CSV</button>
          <button type="button" id="btnAdmResetFilters" class="btn btn-sm" title="Xóa toàn bộ bộ lọc">↺</button>
        </div>
      </div>

      ${adminState.selectedUids.size > 0 ? `
        <div class="adm-bulk-bar">
          <div>
            <strong>☑ Đã chọn ${adminState.selectedUids.size} tài khoản</strong>
            <button type="button" id="btnBulkClear" class="btn btn-sm" style="margin-left:8px;padding:2px 8px;">Bỏ chọn</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <select id="bulkGroupSel" class="select" style="padding:4px 8px;font-size:12px;">
              <option value="">-- Gán Lớp/Nhóm --</option>
              <option value="__CLEAR__">(Bỏ phân lớp)</option>
              ${groups.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}
            </select>
            <button type="button" id="btnBulkApplyGroup" class="btn btn-sm btn-soft">Gán lớp</button>
            <select id="bulkStatusSel" class="select" style="padding:4px 8px;font-size:12px;">
              <option value="">-- Đổi trạng thái --</option>
              ${Object.entries(CRM_STATUS_META).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}
            </select>
            <button type="button" id="btnBulkApplyStatus" class="btn btn-sm btn-soft">Áp dụng</button>
            <button type="button" id="btnBulkUnlock" class="btn btn-sm btn-success">🔓 Mở đáp án</button>
            <button type="button" id="btnBulkLock" class="btn btn-sm btn-danger">🔒 Khóa đáp án</button>
            <button type="button" id="btnBulkDeleteStudents" class="btn btn-sm btn-danger" title="Xóa vĩnh viễn các học sinh đã chọn cùng toàn bộ bài nộp">🗑 Xóa HS đã chọn</button>
            <button type="button" id="btnBulkExport" class="btn btn-sm">📥 CSV đã chọn</button>
          </div>
        </div>` : ''}

      <div class="table-scroll-wrap">
        <table class="oj-table adm-stu-table">
          <thead>
            <tr>
              <th class="tc" style="width:36px;"><input type="checkbox" id="admSelectAllPage" ${allPageChecked ? 'checked' : ''} /></th>
              <th>Học sinh</th>
              <th>Lớp &amp; Trạng thái</th>
              <th class="tc">Điểm tích lũy</th>
              <th class="tc">Tiến độ AC</th>
              <th class="tc">Chăm chỉ &amp; AC Rate</th>
              <th class="tc">Đáp án</th>
              <th class="tc" style="min-width:158px;white-space:nowrap;">Quản lý chi tiết</th>
            </tr>
          </thead>
          <tbody>
            ${pageItems.length ? pageItems.map(s => {
              const avBg = ctx.getAvatarBg(s.avatarColor, s.username);
              const initials = (s.username || 'U').slice(0, 2).toUpperCase();
              const checked = adminState.selectedUids.has(s.uid) ? 'checked' : '';
              const stMeta = CRM_STATUS_META[s.effectiveStatus] || CRM_STATUS_META.active;
              const unlockBadge = s.role === 'admin'
                ? '<span class="role-pill">ADMIN</span>'
                : s.unlockedByKey === true
                  ? `<button type="button" class="adm-unlock-pill open" data-quick-unlock="${esc(s.uid)}" data-cur="1" title="Bấm để thu hồi mở khóa (0 FS reads)">🔓 Đã mở</button>`
                  : s.unlockedByKey === false
                    ? `<button type="button" class="adm-unlock-pill locked" data-quick-unlock="${esc(s.uid)}" data-cur="0" title="Bấm để cấp mở khóa đáp án (0 FS reads)">🔒 Đang khóa</button>`
                    : `<button type="button" class="adm-unlock-pill unknown" data-quick-unlock="${esc(s.uid)}" data-cur="0" title="Chưa đồng bộ Firestore — bấm để cấp mở khóa ngay">❓ Mở ngay</button>`;

              const examPct = Math.round((s.examSolved / 15) * 100);
              return `
                <tr class="adm-stu-row ${s.needsAttention ? 'adm-row-warn' : ''}">
                  <td class="tc"><input type="checkbox" class="adm-stu-chk" data-chk-uid="${esc(s.uid)}" ${checked} /></td>
                  <td>
                    <div class="adm-stu-ident" data-inspect-uid="${esc(s.uid)}" title="Bấm để mở Hồ sơ quản lý chi tiết học sinh">
                      <span class="mini-avatar" style="background:${avBg};">${esc(initials)}</span>
                      <div class="adm-stu-ident-text">
                        <div class="adm-stu-name-line">
                          <strong>${esc(s.displayName)}</strong>
                          <span class="mono adm-stu-user">@${esc(s.username)}</span>
                          ${s.role === 'admin' ? '<span class="role-pill">ADMIN</span>' : ''}
                          ${s.teacherNote ? `<span class="adm-note-dot" title="Ghi chú GV: ${esc(s.teacherNote)}">📝</span>` : ''}
                        </div>
                        <div class="adm-stu-meta-line">
                          <span class="rank-title-pill ${s.rankInfo.cls}" style="font-size:10px;padding:1px 6px;">${s.rankInfo.label}</span>
                          ${renderVipTitlePillHtml(s, s.rankInfo, { compact: true, isAdmin: s.role === 'admin' })}
                          ${s.school ? `<span>🏫 ${esc(s.school)}</span>` : ''}
                          ${s.tags.slice(0, 2).map(t => `<span class="adm-mini-tag">${esc(t)}</span>`).join('')}
                          ${s.tags.length > 2 ? `<span class="adm-mini-tag">+${s.tags.length - 2}</span>` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">
                      ${s.classGroupName
                        ? `<span class="adm-group-pill" style="--grp-c:${esc(s.classGroupColor)};">${esc(s.classGroupName)}</span>`
                        : `<span style="font-size:11.5px;color:var(--text-muted);">Chưa phân lớp</span>`}
                      <span class="adm-st-badge ${stMeta.cls}">${stMeta.label}</span>
                      ${s.needsAttention ? `<span class="adm-warn-reason">${esc(s.attentionReasons[0])}</span>` : ''}
                    </div>
                  </td>
                  <td class="tc">
                    <div class="mono" style="font-weight:900;font-size:14.5px;color:var(--primary);">${s.totalPoints.toFixed(1)}đ</div>
                    <div class="mono" style="font-size:11px;color:var(--text-muted);">Đề ${s.examPoints.toFixed(1)} · LT ${s.roadmapPoints.toFixed(0)}${s.contestBonusPoints > 0 ? ` · <strong style="color:#ea580c;">+${s.contestBonusPoints.toFixed(1)} Thi</strong>` : ''}</div>
                  </td>
                  <td class="tc">
                    <div class="mono" style="font-size:12px;">
                      <strong style="color:var(--success);">${s.examSolved}/15</strong> Đề · <strong>${s.roadmapSolved}</strong>/${totalRm} LT
                    </div>
                    <div class="adm-mini-bars" title="Đề thi: ${examPct}% · Lộ trình: ${s.roadmapPct}%">
                      <div class="adm-mini-bar"><span style="width:${examPct}%;background:var(--primary);"></span></div>
                      <div class="adm-mini-bar"><span style="width:${s.roadmapPct}%;background:var(--success);"></span></div>
                    </div>
                  </td>
                  <td class="tc">
                    <div style="display:flex;justify-content:center;gap:6px;align-items:center;flex-wrap:wrap;">
                      ${s.currentStreak > 0 ? `<span class="streak-chip">🔥${s.currentStreak}d</span>` : `<span style="font-size:11.5px;color:var(--text-muted);">0d</span>`}
                      <span class="mono" style="font-size:12px;font-weight:700;color:${s.acRate >= 60 ? 'var(--success)' : (s.totalSubs >= 5 && s.acRate < 30 ? 'var(--danger)' : 'var(--text-strong)')};">${s.acRate}% AC</span>
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">
                      ${s.acSubs}/${s.totalSubs} nộp · ${fmtRelativeTime(s.updatedAt)}
                    </div>
                  </td>
                  <td class="tc">${unlockBadge}</td>
                  <td class="tc">
                    <div style="display:flex;gap:4px;justify-content:center;flex-wrap:nowrap;">
                      <button type="button" class="btn btn-sm btn-primary" data-inspect-uid="${esc(s.uid)}" title="Tùy chỉnh bài tập, điểm số, danh hiệu &amp; chi tiết HS">🔍 Chi tiết</button>
                      <a href="#/profile/${encodeURIComponent(s.username)}" class="btn btn-sm btn-soft" title="Mở trang Hồ sơ công khai">👤</a>
                      ${(s.uid !== ROOT_ADMIN_UID && s.uid !== ctx.state.user?.uid)
                        ? `<button type="button" class="btn btn-sm btn-danger" data-quick-del-stu="${esc(s.uid)}" data-stu-user="${esc(s.username)}" title="Xóa học sinh này &amp; toàn bộ bài nộp">🗑</button>`
                        : ''}
                    </div>
                  </td>
                </tr>`;
            }).join('') : `
              <tr>
                <td colspan="8" class="tc" style="padding:28px;color:var(--text-muted);">
                  Không tìm thấy học sinh nào khớp bộ lọc hiện tại.
                </td>
              </tr>`}
          </tbody>
        </table>
      </div>

      <div class="adm-pagination">
        <div style="font-size:12.5px;color:var(--text-muted);">
          Hiển thị <strong>${filtered.length ? startIdx + 1 : 0}–${Math.min(startIdx + adminState.stuPageSize, filtered.length)}</strong>
          trên tổng <strong>${filtered.length}</strong> học sinh (lọc từ ${students.length})
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
          <select id="admPageSizeSel" class="select" style="padding:4px 8px;font-size:12px;">
            ${[15, 20, 50, 100].map(n => `<option value="${n}" ${adminState.stuPageSize === n ? 'selected' : ''}>${n} / trang</option>`).join('')}
          </select>
          <button type="button" id="admPagePrev" class="btn btn-sm" ${adminState.stuPage <= 1 ? 'disabled' : ''}>← Trước</button>
          <span class="mono" style="font-size:12.5px;padding:0 6px;">Trang ${adminState.stuPage} / ${totalPages}</span>
          <button type="button" id="admPageNext" class="btn btn-sm" ${adminState.stuPage >= totalPages ? 'disabled' : ''}>Sau →</button>
        </div>
      </div>
    </div>
  `;

  // Bind quick KPI filters
  host.querySelectorAll('[data-quick-filter]').forEach(card => {
    card.addEventListener('click', () => {
      const mode = card.dataset.quickFilter;
      if (mode === 'all') {
        adminState.stuStatus = 'ALL';
        adminState.stuGroup = 'ALL';
        adminState.stuUnlock = 'ALL';
      } else if (mode === 'active') {
        adminState.stuStatus = 'active';
      } else if (mode === 'attention') {
        adminState.stuStatus = 'attention';
      }
      adminState.stuPage = 1;
      renderStudentsTab(host, students);
    });
  });

  // Inline Firestore 1-time mirror sync button
  $('btnInlineSyncFs')?.addEventListener('click', async () => {
    const btn = $('btnInlineSyncFs');
    btn.disabled = true;
    btn.textContent = '⏳ Đang đồng bộ Firestore → RTDB...';
    try {
      const { users } = await adminSyncFirestoreUsersToCrm();
      adminState.fsUsersMap = new Map(users.map(u => [u.uid, u]));
      adminState.fsUsersSyncedAt = Date.now();
      ctx.showToast(`✅ Đã đồng bộ ${users.length} tài khoản sang RTDB! Các lần sau tốn 0 Firestore reads.`, 'ok', 3200);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi đồng bộ Firestore: ' + err.message, 'warn', 3200);
      btn.disabled = false;
      btn.textContent = '🔄 Thử lại đồng bộ Firestore';
    }
  });

  // Bind filters
  $('admStuSearch')?.addEventListener('input', (e) => {
    adminState.stuSearch = e.target.value;
    adminState.stuPage = 1;
    renderStudentsTab(host, students);
    // Keep cursor focus cleanly in search box
    const inp = $('admStuSearch');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  });
  $('admStuGroup')?.addEventListener('change', (e) => { adminState.stuGroup = e.target.value; adminState.stuPage = 1; renderStudentsTab(host, students); });
  $('admStuStatus')?.addEventListener('change', (e) => { adminState.stuStatus = e.target.value; adminState.stuPage = 1; renderStudentsTab(host, students); });
  $('admStuUnlock')?.addEventListener('change', (e) => { adminState.stuUnlock = e.target.value; adminState.stuPage = 1; renderStudentsTab(host, students); });
  $('admStuSort')?.addEventListener('change', (e) => { adminState.stuSort = e.target.value; adminState.stuPage = 1; renderStudentsTab(host, students); });
  $('admPageSizeSel')?.addEventListener('change', (e) => { adminState.stuPageSize = Number(e.target.value) || 20; adminState.stuPage = 1; renderStudentsTab(host, students); });
  $('admPagePrev')?.addEventListener('click', () => { if (adminState.stuPage > 1) { adminState.stuPage--; renderStudentsTab(host, students); } });
  $('admPageNext')?.addEventListener('click', () => { if (adminState.stuPage < totalPages) { adminState.stuPage++; renderStudentsTab(host, students); } });

  $('btnAdmResetFilters')?.addEventListener('click', () => {
    adminState.stuSearch = '';
    adminState.stuGroup = 'ALL';
    adminState.stuStatus = 'ALL';
    adminState.stuUnlock = 'ALL';
    adminState.stuSort = 'points_desc';
    adminState.stuPage = 1;
    renderStudentsTab(host, students);
  });

  $('btnAdmExportFiltered')?.addEventListener('click', () => {
    exportStudentsCsv(filtered, `HSGOJ_HocSinh_${new Date().toISOString().slice(0, 10)}.csv`);
    ctx.showToast(`📥 Đã xuất ${filtered.length} học sinh ra tệp CSV!`, 'ok', 2000);
  });

  $('btnAdmRecalcAllScores')?.addEventListener('click', async () => {
    const btn = $('btnAdmRecalcAllScores');
    if (!btn) return;
    if (!confirm('Tổng hợp & đồng bộ lại toàn bộ điểm Đề thi, Lộ trình, điểm thưởng Thi Thật (×10/×4/×3) và số lượt nộp từ lịch sử bài nộp gốc cho tất cả học sinh?')) return;
    btn.disabled = true;
    btn.textContent = '⏳ Đang tổng hợp...';
    try {
      const probMaxMap = buildProbMaxPointsMap(ctx);
      const res = await adminRecalculateAllStudentsScores(probMaxMap);
      await fetchCommunitySubmissionsStats(true).catch(() => {});
      adminState.profilesMap = null;
      await ensureBaseDataLoaded(true);
      ctx.showToast(`✅ Đã tổng hợp & đồng bộ chuẩn điểm cho ${res.updatedUsers}/${res.totalUsers} học sinh từ ${res.totalSubs} lượt nộp!`, 'ok', 4200);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi tổng hợp điểm: ' + (err?.message || err), 'warn', 4000);
      btn.disabled = false;
      btn.textContent = '🧮 Tổng hợp điểm toàn lớp';
    }
  });

  // Selection checkboxes
  $('admSelectAllPage')?.addEventListener('change', (e) => {
    if (e.target.checked) pageItems.forEach(s => adminState.selectedUids.add(s.uid));
    else pageItems.forEach(s => adminState.selectedUids.delete(s.uid));
    renderStudentsTab(host, students);
  });
  host.querySelectorAll('.adm-stu-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      const uid = chk.dataset.chkUid;
      if (chk.checked) adminState.selectedUids.add(uid);
      else adminState.selectedUids.delete(uid);
      renderStudentsTab(host, students);
    });
  });

  // Bulk actions
  $('btnBulkClear')?.addEventListener('click', () => {
    adminState.selectedUids.clear();
    renderStudentsTab(host, students);
  });
  $('btnBulkApplyGroup')?.addEventListener('click', async () => {
    const val = $('bulkGroupSel')?.value;
    if (!val) return;
    const classGroup = val === '__CLEAR__' ? '' : val;
    const uids = Array.from(adminState.selectedUids);
    await adminBulkUpdateStudentCrm(uids, { classGroup });
    adminState.selectedUids.clear();
    ctx.showToast(`🏷 Đã cập nhật Lớp/Nhóm cho ${uids.length} học sinh (0 Firestore reads)!`, 'ok', 2200);
    renderAdminShell();
  });
  $('btnBulkApplyStatus')?.addEventListener('click', async () => {
    const val = $('bulkStatusSel')?.value;
    if (!val) return;
    const uids = Array.from(adminState.selectedUids);
    await adminBulkUpdateStudentCrm(uids, { status: val });
    adminState.selectedUids.clear();
    ctx.showToast(`✅ Đã đổi trạng thái cho ${uids.length} học sinh (0 Firestore reads)!`, 'ok', 2200);
    renderAdminShell();
  });
  $('btnBulkUnlock')?.addEventListener('click', async () => {
    const uids = Array.from(adminState.selectedUids).filter(uid => {
      const s = students.find(x => x.uid === uid);
      return s && s.role !== 'admin';
    });
    if (!uids.length) return;
    const res = await adminBulkSetUserUnlock(uids, true);
    adminState.selectedUids.clear();
    ctx.showToast(`🔓 Đã cấp mở khóa Đáp án cho ${res.okCount} học sinh${res.failCount ? ` (${res.failCount} lỗi)` : ''}!`, 'ok', 2500);
    renderAdminShell();
  });
  $('btnBulkLock')?.addEventListener('click', async () => {
    const uids = Array.from(adminState.selectedUids).filter(uid => {
      const s = students.find(x => x.uid === uid);
      return s && s.role !== 'admin';
    });
    if (!uids.length) return;
    const res = await adminBulkSetUserUnlock(uids, false);
    adminState.selectedUids.clear();
    ctx.showToast(`🔒 Đã thu hồi mở khóa của ${res.okCount} học sinh${res.failCount ? ` (${res.failCount} lỗi)` : ''}!`, 'info', 2500);
    renderAdminShell();
  });
  $('btnBulkExport')?.addEventListener('click', () => {
    const chosen = students.filter(s => adminState.selectedUids.has(s.uid));
    exportStudentsCsv(chosen, `HSGOJ_NhomDaChon_${chosen.length}HS.csv`);
    ctx.showToast(`📥 Đã xuất ${chosen.length} học sinh đã chọn!`, 'ok', 2000);
  });
  $('btnBulkDeleteStudents')?.addEventListener('click', async () => {
    const targets = students.filter(s => adminState.selectedUids.has(s.uid) && s.uid !== ROOT_ADMIN_UID && s.uid !== ctx.state.user?.uid);
    if (!targets.length) {
      ctx.showToast('⚠ Không có học sinh hợp lệ để xóa (không thể xóa Admin gốc / chính bạn).', 'warn', 2600);
      return;
    }
    if (!confirm(`⚠ XÓA VĨNH VIỄN ${targets.length} học sinh (${targets.map(x => '@' + x.username).join(', ')}) cùng toàn bộ điểm BXH & bài nộp của họ?`)) return;
    let ok = 0;
    for (const s of targets) {
      try {
        await adminDeleteStudentData(s.uid, { deleteSubmissions: true });
        adminState.rosterRaw = adminState.rosterRaw.filter(x => x.uid !== s.uid);
        adminState.fsUsersMap.delete(s.uid);
        adminState.profilesMap?.delete(s.uid);
        adminState.subsItems = adminState.subsItems.filter(x => x.uid !== s.uid);
        ok++;
      } catch (_) {}
    }
    adminState.selectedUids.clear();
    ctx.showToast(`🗑 Đã xóa vĩnh viễn ${ok}/${targets.length} học sinh cùng toàn bộ bài nộp!`, 'ok', 2800);
    renderAdminShell();
  });

  host.querySelectorAll('[data-quick-del-stu]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const uid = btn.dataset.quickDelStu;
      const uname = btn.dataset.stuUser || '';
      if (!confirm(`⚠ Xóa vĩnh viễn học sinh @${uname} (hồ sơ, điểm BXH, bài nộp & nhật ký AI)?`)) return;
      btn.disabled = true;
      try {
        const res = await adminDeleteStudentData(uid, { deleteSubmissions: true });
        adminState.rosterRaw = adminState.rosterRaw.filter(x => x.uid !== uid);
        adminState.fsUsersMap.delete(uid);
        adminState.profilesMap?.delete(uid);
        adminState.subsItems = adminState.subsItems.filter(x => x.uid !== uid);
        ctx.showToast(`🗑 Đã xóa học sinh @${uname} (và ${res.deletedSubs || 0} bài nộp)!`, 'info', 2600);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi xóa học sinh: ' + err.message, 'warn', 3000);
        btn.disabled = false;
      }
    });
  });

  // Quick inline unlock toggle (0 Firestore reads!)
  host.querySelectorAll('[data-quick-unlock]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const uid = btn.dataset.quickUnlock;
      const nextVal = btn.dataset.cur !== '1';
      btn.disabled = true;
      try {
        await adminSetUserUnlock(uid, nextVal);
        const existingFs = adminState.fsUsersMap.get(uid);
        if (existingFs) adminState.fsUsersMap.set(uid, { ...existingFs, unlockedByKey: nextVal });
        ctx.showToast(nextVal ? '🔓 Đã cấp mở khóa Đáp án (0 Firestore reads)!' : '🔒 Đã thu hồi mở khóa Đáp án!', 'ok', 1800);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi cập nhật quyền: ' + err.message, 'warn', 2800);
        btn.disabled = false;
      }
    });
  });

  // Open Deep Student Inspector
  host.querySelectorAll('[data-inspect-uid]').forEach(el => {
    el.addEventListener('click', () => openStudentInspector(el.dataset.inspectUid));
  });
}

// ============================================================================
//  ULTRA-DETAILED STUDENT INSPECTOR MODAL (5 DEEP TABS · 0 FIRESTORE READS!)
// ============================================================================
async function openStudentInspector(uid) {
  adminState.inspectUid = uid;
  adminState.inspectTab = 'profile';
  adminState.inspectEditScoresMode = false;
  adminState.inspectProfile = adminState.profilesMap?.get(uid) || null;
  adminState.inspectSubs = [];
  adminState.inspectFsUser = adminState.fsUsersMap.get(uid) || null;
  adminState.inspectLoading = true;
  adminState.inspectSubVerdict = 'ALL';
  adminState.inspectSubKind = 'ALL';
  adminState.inspectSubProb = '';
  adminState.inspectRmChapter = 'ALL';
  adminState.inspectRmStatus = 'ALL';

  const modal = $('admStudentModal');
  if (modal) modal.classList.add('open');
  renderStudentInspectorModal(buildMergedStudents(activeCtx));

  // Lazy load full RTDB profile & 50 recent submissions (0 Firestore reads!)
  try {
    const [pub, subs] = await Promise.all([
      fetchPublicProfileByUid(uid, false).catch(() => null),
      fetchUserRecentSubmissions(uid, 50, false).catch(() => []),
    ]);
    if (adminState.inspectUid !== uid) return;
    adminState.inspectProfile = pub;
    adminState.inspectSubs = subs || [];
    if (pub && adminState.profilesMap) adminState.profilesMap.set(uid, pub);
  } finally {
    if (adminState.inspectUid === uid) {
      adminState.inspectLoading = false;
      renderStudentInspectorModal(buildMergedStudents(activeCtx));
    }
  }
}

function closeStudentInspector() {
  adminState.inspectUid = null;
  adminState.inspectEditScoresMode = false;
  $('admStudentModal')?.classList.remove('open');
}

function printStudentReport(stu, pub, subs, ctx) {
  const esc = ctx.escapeHtml;
  const chapters = getReadyChapters(ctx);
  const rmDone = pub?.roadmapDone || {};
  const rmScores = pub?.roadmapScores || {};
  const examList = getAllExamCodesOrdered(ctx);
  const chRows = chapters.map(ch => {
    let tot = 0, ac = 0, pts = 0;
    for (const l of (ch.lessons || [])) {
      for (const p of (l.problems || [])) {
        tot++;
        if (rmDone[p.code]) ac++;
        pts += Number(rmScores[p.code] || 0);
      }
    }
    return `<tr><td>C${String(ch.num).padStart(2, '0')}: ${esc(ch.shortTitle || ch.title)}</td><td>${ac}/${tot}</td><td>${tot ? Math.round((ac / tot) * 100) : 0}%</td><td>${pts.toFixed(0)}đ</td></tr>`;
  }).join('');

  const exRows = examList.map(p => {
    const sc = Number(stu.examScores?.[p.code] || 0);
    return `<tr><td>Đề ${p.examNum}</td><td><strong>${p.code}</strong> — ${esc(p.name)}</td><td>${sc.toFixed(2)} / ${p.max}</td><td>${sc >= p.max - 1e-6 ? 'AC' : sc > 0 ? 'Một phần' : 'Chưa làm'}</td></tr>`;
  }).join('');

  const w = window.open('', '_blank', 'width=920,height=740');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Phiếu Báo Cáo Học Sinh — ${esc(stu.displayName)}</title>
    <style>
      body{font-family:"Segoe UI",system-ui,sans-serif;padding:26px;color:#0f172a;line-height:1.5;max-width:860px;margin:auto;}
      h1{margin:0 0 4px 0;font-size:21px;color:#1d4ed8;} .meta{color:#475569;font-size:13px;margin-bottom:16px;}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;}
      .kpi{border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;} .kpi b{display:block;font-size:18px;color:#1e293b;}
      .box{border:1px solid #cbd5e1;border-radius:8px;padding:12px 14px;margin-bottom:14px;background:#f8fafc;}
      table{width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:16px;}
      th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;} th{background:#f1f5f9;}
      @media print{button{display:none;}}
    </style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;">
      <div>
        <h1>PHIẾU ĐÁNH GIÁ KẾT QUẢ LUYỆN THI HSG TIN HỌC</h1>
        <div class="meta">
          Học sinh: <strong>${esc(stu.displayName)}</strong> (@${esc(stu.username)})
          ${stu.classGroupName ? ` · Nhóm: <strong>${esc(stu.classGroupName)}</strong>` : ''}
          ${stu.school ? ` · Trường: ${esc(stu.school)}` : ''} · Ngày xuất: ${new Date().toLocaleDateString('vi-VN')}
        </div>
      </div>
      <button onclick="window.print()" style="padding:7px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700;">🖨 In / Lưu PDF</button>
    </div>
    <div class="grid">
      <div class="kpi">Tổng điểm tích lũy<b>${stu.totalPoints.toFixed(2)} đ</b>${stu.contestBonusPoints > 0 ? ` (+${stu.contestBonusPoints.toFixed(1)}đ Thi)` : ''}</div>
      <div class="kpi">Điểm 5 Đề thi<b>${stu.examPoints.toFixed(2)} / 100</b> (${stu.examSolved}/15 AC)</div>
      <div class="kpi">Lộ trình chuyên đề<b>${stu.roadmapSolved} bài AC</b> (${stu.roadmapPoints.toFixed(0)}đ)</div>
      <div class="kpi">Chăm chỉ &amp; Chính xác<b>${stu.acRate}% AC</b> (🔥 ${stu.currentStreak}d)</div>
    </div>
    ${stu.teacherNote || stu.tags.length ? `
      <div class="box">
        <strong>Nhận xét của Giáo viên:</strong><br/>
        ${stu.tags.length ? `<div style="margin:4px 0;font-size:12px;color:#2563eb;">Nhãn: ${esc(stu.tags.join(', '))}</div>` : ''}
        <div>${esc(stu.teacherNote || '—')}</div>
      </div>` : ''}
    <h3>1. Kết quả 5 Đề thi thử HSG (15 bài)</h3>
    <table><thead><tr><th>Đề</th><th>Bài tập</th><th>Điểm</th><th>Trạng thái</th></tr></thead><tbody>${exRows}</tbody></table>
    <h3>2. Tiến độ Lộ trình Chuyên đề (12 Chương)</h3>
    <table><thead><tr><th>Chương</th><th>Bài AC</th><th>Hoàn thành</th><th>Điểm</th></tr></thead><tbody>${chRows}</tbody></table>
    <p style="font-size:11.5px;color:#64748b;">Xuất từ Hệ thống Chấm bài trực tuyến HSG·OJ C++17 · Tổng số lượt nộp ghi nhận: ${stu.totalSubs} (hiển thị gần đây: ${subs.length}).</p>
  </body></html>`);
  w.document.close();
}

function renderStudentInspectorModal(students) {
  const host = $('admStudentModalContent');
  if (!host || !adminState.inspectUid) return;
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const stu = students.find(s => s.uid === adminState.inspectUid);
  if (!stu) {
    closeStudentInspector();
    return;
  }

  const pub = adminState.inspectProfile || stu._pub || {};
  const subs = adminState.inspectSubs || [];
  const avBg = ctx.getAvatarBg(pub.avatarColor || stu.avatarColor, stu.username);
  const initials = (stu.username || 'U').slice(0, 2).toUpperCase();
  const stMeta = CRM_STATUS_META[stu.effectiveStatus] || CRM_STATUS_META.active;
  const rankIdx = [...students].sort((a, b) => b.totalPoints - a.totalPoints).findIndex(x => x.uid === stu.uid);

  const itabs = [
    { id: 'profile', label: '📌 Hồ sơ & Sổ tay GV' },
    { id: 'exams', label: `📝 5 Đề thi (${stu.examSolved}/15)` },
    { id: 'roadmap', label: `🧭 Lộ trình (${stu.roadmapSolved})` },
    { id: 'subs', label: `📄 Bài nộp & Code (${subs.length})` },
    { id: 'security', label: '🛡 Tài khoản & Firestore' },
  ];

  host.innerHTML = `
    <div class="adm-insp-hdr">
      <div class="adm-insp-ident">
        <div class="adm-insp-avatar" style="background:${avBg};">${esc(initials)}</div>
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <h2 style="margin:0;font-size:19px;color:var(--text-strong);">${esc(stu.displayName)}</h2>
            <span class="mono" style="font-size:13px;color:var(--text-muted);">@${esc(stu.username)}</span>
            <span class="rank-title-pill ${stu.rankInfo.cls}">${stu.rankInfo.label}</span>
            ${rankIdx >= 0 ? `<span class="tag-chip mono">Hạng #${rankIdx + 1}</span>` : ''}
            <span class="adm-st-badge ${stMeta.cls}">${stMeta.label}</span>
            ${stu.classGroupName ? `<span class="adm-group-pill" style="--grp-c:${esc(stu.classGroupColor)};">${esc(stu.classGroupName)}</span>` : ''}
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--text-muted);margin-top:4px;">
            <span class="mono" title="Firebase Auth UID">UID: ${esc(stu.uid)}</span>
            <span>📅 Tham gia: ${stu.joinedAt ? new Date(stu.joinedAt).toLocaleDateString('vi-VN') : '—'}</span>
            <span>🕒 Hoạt động: ${fmtRelativeTime(stu.updatedAt)}</span>
            ${pub.school ? `<span>🏫 ${esc(pub.school)}</span>` : ''}
          </div>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <button type="button" id="btnInspPrint" class="btn btn-sm btn-soft" title="Mở phiếu báo cáo để in / xuất PDF">🖨 In phiếu</button>
        <button type="button" id="btnInspExportJson" class="btn btn-sm btn-soft" title="Xuất toàn bộ hồ sơ JSON">📥 JSON</button>
        <a href="#/profile/${encodeURIComponent(stu.username)}" class="btn btn-sm btn-soft" id="btnInspOpenPub">👤 Hồ sơ</a>
        <button type="button" id="btnInspClose" class="btn btn-sm" title="Đóng (Esc)">✕</button>
      </div>
    </div>

    <div class="sub-tabs" style="margin:0 0 14px 0;">
      ${itabs.map(t => `<button type="button" class="sub-tab ${adminState.inspectTab === t.id ? 'active' : ''}" data-insp-tab="${t.id}">${t.label}</button>`).join('')}
    </div>

    <div id="admInspBody" class="adm-insp-body"></div>
  `;

  $('btnInspClose')?.addEventListener('click', closeStudentInspector);
  $('btnInspOpenPub')?.addEventListener('click', closeStudentInspector);
  $('btnInspPrint')?.addEventListener('click', () => printStudentReport(stu, pub, subs, ctx));
  $('btnInspExportJson')?.addEventListener('click', () => {
    downloadFile(
      `HSGOJ_Profile_${stu.username}.json`,
      JSON.stringify({ student: stu, publicProfile: pub, recentSubmissions: subs }, null, 2),
      'application/json;charset=utf-8;'
    );
    ctx.showToast(`📥 Đã xuất JSON hồ sơ @${stu.username}`, 'ok', 1800);
  });

  host.querySelectorAll('[data-insp-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.inspectTab = btn.dataset.inspTab;
      adminState.inspectEditScoresMode = false;
      renderStudentInspectorModal(students);
    });
  });

  const body = $('admInspBody');
  if (adminState.inspectLoading) {
    body.innerHTML = `<div style="text-align:center;padding:34px;color:var(--text-muted);">⏳ Đang tải chi tiết hồ sơ &amp; 50 lượt nộp gần nhất từ RTDB (0 Firestore reads)...</div>`;
    return;
  }

  if (adminState.inspectTab === 'profile') renderInspProfileTab(body, stu, pub, subs);
  else if (adminState.inspectTab === 'exams') renderInspExamsTab(body, stu, pub);
  else if (adminState.inspectTab === 'roadmap') renderInspRoadmapTab(body, stu, pub);
  else if (adminState.inspectTab === 'subs') renderInspSubsTab(body, stu, subs);
  else if (adminState.inspectTab === 'security') renderInspSecurityTab(body, stu, pub);
}

function renderInspProfileTab(body, stu, pub, subs) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const groups = Object.values(adminState.crmData?.groups || {}).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const totalRm = ctx.state.roadmapProblemsMap?.size || 1985;

  // Verdict distribution from recent 50 submissions
  const vCounts = { AC: 0, WA: 0, TLE: 0, RTE: 0, CE: 0, MLE: 0, OTHER: 0 };
  for (const s of subs) {
    if (s.verdict in vCounts) vCounts[s.verdict]++;
    else vCounts.OTHER++;
  }
  const hm = ctx.buildActivityDotHeatmapHtml(pub?.activity || {});

  body.innerHTML = `
    <div class="profile-kpi-grid" style="margin-bottom:14px;">
      <div class="profile-kpi">
        <span class="kpi-lbl">🏆 Tổng điểm tích lũy</span>
        <span class="kpi-val" style="color:var(--primary);">${stu.totalPoints.toFixed(2)} đ</span>
        <span class="kpi-sub">Đề thi: ${stu.examPoints.toFixed(1)}/100 · Lộ trình: ${stu.roadmapPoints.toFixed(0)}đ${stu.contestBonusPoints > 0 ? ` · <strong style="color:#ea580c;">+${stu.contestBonusPoints.toFixed(1)}đ Thi (${stu.realExamAcCount} AC)</strong>` : ''}</span>
      </div>
      <div class="profile-kpi">
        <span class="kpi-lbl">✅ Tổng số bài AC</span>
        <span class="kpi-val" style="color:var(--success);">${stu.solvedCount} bài</span>
        <span class="kpi-sub">${stu.examSolved}/15 Đề · ${stu.roadmapSolved}/${totalRm} Lộ trình</span>
      </div>
      <div class="profile-kpi">
        <span class="kpi-lbl">🔥 Độ chăm chỉ (Streak)</span>
        <span class="kpi-val" style="color:#ea580c;">${Math.max(stu.currentStreak, hm.streaks.currentStreak)} ngày</span>
        <span class="kpi-sub">Kỷ lục: ${Math.max(stu.maxStreak, hm.streaks.maxStreak)}d · ${hm.activeDaysYear} ngày/năm</span>
      </div>
      <div class="profile-kpi">
        <span class="kpi-lbl">⚡ Tỷ lệ AC</span>
        <span class="kpi-val">${stu.acRate}%</span>
        <span class="kpi-sub">${stu.acSubs} AC / ${stu.totalSubs} lượt nộp</span>
      </div>
    </div>

    <div class="adm-insp-grid-2">
      <!-- Teacher Private CRM Note & Classification -->
      <div class="card" style="margin-bottom:0;padding:15px 16px;">
        <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
          <h3 class="card-title" style="font-size:14.5px;">📝 Sổ tay Giáo viên (Chỉ Admin thấy · 0 FS reads)</h3>
        </div>
        <form id="admInspCrmForm" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="form-group" style="margin:0;">
              <label>Lớp / Nhóm học sinh</label>
              <select id="inspCrmGroup" class="select" style="width:100%;">
                <option value="">— Chưa phân lớp —</option>
                ${groups.map(g => `<option value="${esc(g.id)}" ${stu.classGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label>Trạng thái theo dõi</label>
              <select id="inspCrmStatus" class="select" style="width:100%;">
                ${Object.entries(CRM_STATUS_META).map(([k, v]) => `<option value="${k}" ${(stu.manualStatus || stu.effectiveStatus) === k ? 'selected' : ''}>${v.label}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="form-group" style="margin:0;">
            <label>Nhãn phân loại (cách nhau bằng dấu phẩy)</label>
            <input id="inspCrmTags" class="input" maxlength="160" placeholder="vd: Đội tuyển QG, Mạnh DP, Cần ôn Đồ thị" value="${esc(stu.tags.join(', '))}" />
            <div class="adm-quick-tags">
              ${QUICK_TAGS.map(t => `<button type="button" class="adm-qtag-btn" data-add-tag="${esc(t)}">+ ${esc(t)}</button>`).join('')}
            </div>
          </div>

          <div class="form-group" style="margin:0;">
            <label>Nhận xét &amp; Kế hoạch kèm riêng của Giáo viên</label>
            <textarea id="inspCrmNote" class="input" rows="4" maxlength="1000" placeholder="Ghi nhận điểm mạnh, lỗi hay mắc (TLE, tràn số, quên khởi tạo...), kế hoạch giao bài tuần tới...">${esc(stu.teacherNote)}</textarea>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:11.5px;color:var(--text-muted);">Học sinh không thể xem phần ghi chú này.</span>
            <button type="submit" id="btnSaveInspCrm" class="btn btn-primary btn-sm">💾 Lưu đánh giá GV</button>
          </div>
        </form>
      </div>

      <!-- Student Profile Summary & Verdict Breakdown -->
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div class="card" style="margin-bottom:0;padding:15px 16px;">
          <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
            <h3 class="card-title" style="font-size:14.5px;">🎯 Thông tin &amp; Chẩn đoán lỗi gần đây</h3>
          </div>
          <div class="adm-kv-list">
            <div><span>Trường / Lớp tự khai:</span><strong>${esc(pub.school || 'Chưa cập nhật')}</strong></div>
            <div><span>Mục tiêu:</span><strong>${esc(pub.targetGoal || 'Chưa đặt')}</strong></div>
            <div><span>Giới thiệu (Bio):</span><span>${esc(pub.bio || '—')}</span></div>
            <div><span>Quyền xem đáp án:</span><strong>${stu.role === 'admin' ? 'Toàn quyền Admin' : stu.unlockedByKey === true ? '🔓 Đã mở khóa' : stu.unlockedByKey === false ? '🔒 Đang khóa' : '❓ Chưa đồng bộ Firestore'}</strong></div>
          </div>

          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
            <div style="font-size:12px;font-weight:700;color:var(--text-strong);margin-bottom:6px;">
              Phân bố kết quả (${subs.length} lượt nộp gần nhất):
            </div>
            ${subs.length ? `
              <div class="adm-verdict-bar">
                ${['AC', 'WA', 'TLE', 'RTE', 'CE', 'MLE'].map(v => {
                  const pct = Math.round((vCounts[v] / subs.length) * 100);
                  if (!pct) return '';
                  return `<span class="adm-vb-seg vb-${v}" style="width:${pct}%;" title="${v}: ${vCounts[v]} lượt (${pct}%)"></span>`;
                }).join('')}
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:7px;">
                ${['AC', 'WA', 'TLE', 'RTE', 'CE', 'MLE'].filter(v => vCounts[v] > 0).map(v => `
                  <span class="badge badge-${v}">${v}: ${vCounts[v]} (${Math.round((vCounts[v] / subs.length) * 100)}%)</span>
                `).join('')}
              </div>
            ` : `<div style="font-size:12.5px;color:var(--text-muted);">Chưa có lượt nộp nào được ghi nhận.</div>`}
          </div>
        </div>

        ${stu.needsAttention ? `
          <div class="adm-alert-box">
            <strong>⚠ Tín hiệu cần quan tâm:</strong>
            <ul style="margin:6px 0 0 18px;padding:0;font-size:12.8px;">
              ${stu.attentionReasons.map(r => `<li>${esc(r)}</li>`).join('')}
            </ul>
          </div>` : ''}
      </div>
    </div>

    <div style="margin-top:14px;">${hm.html}</div>
  `;

  // Bind heatmap hover
  const inspectBox = body.querySelector('#hmInspectBox');
  body.querySelectorAll('[data-hm-day]').forEach(dot => {
    const show = () => { if (inspectBox) inspectBox.textContent = `📅 ${dot.dataset.hmInfo}`; };
    dot.addEventListener('mouseenter', show);
    dot.addEventListener('click', show);
  });

  // Quick tag buttons
  body.querySelectorAll('[data-add-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = $('inspCrmTags');
      const cur = inp.value.split(',').map(x => x.trim()).filter(Boolean);
      if (!cur.includes(btn.dataset.addTag)) cur.push(btn.dataset.addTag);
      inp.value = cur.join(', ');
    });
  });

  // Save Teacher CRM Note
  $('admInspCrmForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('btnSaveInspCrm');
    btn.disabled = true;
    try {
      await adminSaveStudentCrm(stu.uid, {
        username: stu.username,
        displayName: stu.displayName,
        classGroup: $('inspCrmGroup').value,
        status: $('inspCrmStatus').value,
        tags: $('inspCrmTags').value,
        teacherNote: $('inspCrmNote').value,
      });
      ctx.showToast('💾 Đã lưu sổ tay đánh giá giáo viên (0 Firestore reads)!', 'ok', 2200);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi lưu đánh giá: ' + err.message, 'warn', 2800);
    } finally {
      btn.disabled = false;
    }
  });
}

function renderInspExamsTab(body, stu, pub) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const exams = ctx.state.exams || [];
  const scores = { ...(stu.examScores || {}), ...(pub?.examScores || {}) };
  const editMode = adminState.inspectEditScoresMode;

  const examSummaryCards = exams.map(ex => {
    let sum = 0, ac = 0;
    for (const p of ex.problems) {
      const maxP = OFFICIAL_EXAM_MAX_POINTS[p.code] || 7;
      const v = Number(scores[p.code] || 0);
      sum += v;
      if (v >= maxP - 1e-6) ac++;
    }
    const pct = Math.min(100, Math.round((sum / 20) * 100));
    return `
      <div class="adm-exam-mini">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>Đề ${ex.num}</strong>
          <span class="mono" style="font-weight:800;color:${ac === 3 ? 'var(--success)' : 'var(--primary)'};">${sum.toFixed(1)}/20</span>
        </div>
        <div class="progress-bar" style="height:6px;margin:6px 0 4px 0;"><div class="progress-fill" style="width:${pct}%;"></div></div>
        <div style="font-size:11.5px;color:var(--text-muted);">${ac}/3 bài AC</div>
      </div>`;
  }).join('');

  const rows = [];
  for (const ex of exams) {
    for (const p of ex.problems) {
      const maxP = OFFICIAL_EXAM_MAX_POINTS[p.code] || 7;
      const sc = Number(scores[p.code] || 0);
      const isAc = sc >= maxP - 1e-6;
      rows.push(`
        <tr>
          <td class="mono">Đề ${ex.num}</td>
          <td class="mono"><a href="#/problem/${p.code}" class="adm-prob-jump" style="font-weight:800;">${p.code}</a></td>
          <td>${esc(p.name)}</td>
          <td class="tc mono">
            ${editMode
              ? `<input type="number" class="input mono adm-score-input" data-edit-score="${p.code}" min="0" max="${maxP}" step="0.1" value="${sc.toFixed(2)}" /> / ${maxP}`
              : `<strong style="color:${isAc ? 'var(--success)' : sc > 0 ? 'var(--warn)' : 'var(--text-muted)'};">${sc.toFixed(2)}</strong> / ${maxP}`}
          </td>
          <td class="tc">
            ${isAc ? '<span class="badge badge-AC">✓ AC</span>' : sc > 0 ? '<span class="badge badge-TLE">Một phần</span>' : '<span class="badge badge-locked">Chưa làm</span>'}
          </td>
        </tr>`);
    }
  }

  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
      <div>
        <strong style="color:var(--text-strong);">Tổng điểm 5 Đề thi thử: <span class="mono" style="color:var(--primary);">${stu.examPoints.toFixed(2)} / 100đ</span></strong>
        <span style="font-size:12.5px;color:var(--text-muted);margin-left:8px;">(${stu.examSolved}/15 bài đạt AC tối đa)</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" id="btnToggleEditExamScores" class="btn btn-sm ${editMode ? 'btn-primary' : 'btn-soft'}">
          ${editMode ? '✕ Hủy chỉnh sửa' : '✏ Điều chỉnh điểm 15 bài'}
        </button>
        ${editMode ? `
          <button type="button" id="btnSaveExamScores" class="btn btn-sm btn-success">💾 Lưu điểm (FS + RTDB)</button>
          <button type="button" id="btnZeroExamScores" class="btn btn-sm btn-danger">♻ Đặt lại 0đ tất cả</button>
        ` : ''}
      </div>
    </div>

    <div class="adm-exam-mini-grid">${examSummaryCards}</div>

    <div class="table-scroll-wrap">
      <table class="oj-table">
        <thead><tr><th>Đề</th><th>Mã bài</th><th>Tên bài</th><th class="tc">Điểm</th><th class="tc">Trạng thái</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>
    </div>
  `;

  body.querySelectorAll('.adm-prob-jump').forEach(a => a.addEventListener('click', closeStudentInspector));

  $('btnToggleEditExamScores')?.addEventListener('click', () => {
    adminState.inspectEditScoresMode = !adminState.inspectEditScoresMode;
    renderInspExamsTab(body, stu, pub);
  });

  $('btnZeroExamScores')?.addEventListener('click', () => {
    body.querySelectorAll('[data-edit-score]').forEach(inp => { inp.value = '0'; });
  });

  $('btnSaveExamScores')?.addEventListener('click', async () => {
    const btn = $('btnSaveExamScores');
    btn.disabled = true;
    try {
      const nextScores = {};
      body.querySelectorAll('[data-edit-score]').forEach(inp => {
        const v = Number(inp.value);
        if (Number.isFinite(v) && v > 0) nextScores[inp.dataset.editScore] = v;
      });
      const updatedPub = await adminUpdateStudentExamScores(stu.uid, nextScores);
      adminState.inspectProfile = updatedPub;
      adminState.inspectEditScoresMode = false;
      ctx.showToast('✅ Đã cập nhật điểm 5 Đề thi trên cả Firestore & RTDB!', 'ok', 2400);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi cập nhật điểm: ' + err.message, 'warn', 3200);
      btn.disabled = false;
    }
  });
}

function renderInspRoadmapTab(body, stu, pub) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const chapters = getReadyChapters(ctx);
  const rmDone = pub?.roadmapDone || {};
  const rmScores = pub?.roadmapScores || {};

  const chStats = chapters.map(ch => {
    let tot = 0, ac = 0, partial = 0, pts = 0;
    for (const l of (ch.lessons || [])) {
      for (const p of (l.problems || [])) {
        tot++;
        const sc = Number(rmScores[p.code] || 0);
        const maxP = Number(p.points || 100);
        if (rmDone[p.code] || sc >= maxP - 1e-6) ac++;
        else if (sc > 0) partial++;
        pts += sc;
      }
    }
    const pct = tot ? Math.round((ac / tot) * 100) : 0;
    return { ch, tot, ac, partial, pts, pct };
  });

  const bestCh = [...chStats].filter(x => x.ac > 0).sort((a, b) => b.pct - a.pct)[0];
  const weakCh = [...chStats].sort((a, b) => a.pct - b.pct)[0];

  // Rating tier distribution
  const tierDefs = ctx.state.roadmapData?.ratingLegend || [];
  const tierStats = new Map(tierDefs.map(t => [t.cls, { ...t, total: 0, done: 0 }]));
  for (const [, entry] of (ctx.state.roadmapProblemsMap || new Map()).entries()) {
    const slot = tierStats.get(entry.meta.tierClass);
    if (slot) {
      slot.total++;
      if (rmDone[entry.meta.code]) slot.done++;
    }
  }

  // Attempted roadmap problems list
  const attempted = [];
  for (const [code, entry] of (ctx.state.roadmapProblemsMap || new Map()).entries()) {
    const sc = Number(rmScores[code] || 0);
    const maxP = Number(entry.meta?.points || 100);
    const done = Boolean(rmDone[code] || sc >= maxP - 1e-6);
    if (!done && sc <= 0) continue;
    if (adminState.inspectRmChapter !== 'ALL' && entry.chapter.id !== adminState.inspectRmChapter) continue;
    if (adminState.inspectRmStatus === 'DONE' && !done) continue;
    if (adminState.inspectRmStatus === 'PARTIAL' && done) continue;
    attempted.push({ code, sc, done, chapter: entry.chapter, lesson: entry.lesson, meta: entry.meta });
  }
  attempted.sort((a, b) => a.code.localeCompare(b.code));

  body.innerHTML = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
      <span class="tag-chip">🧭 Đã AC: <strong>${stu.roadmapSolved}</strong> / ${ctx.state.roadmapProblemsMap?.size || 1985} bài (${stu.roadmapPct}%)</span>
      <span class="tag-chip">🏆 Điểm Lộ trình: <strong>${stu.roadmapPoints.toFixed(0)} đ</strong></span>
      ${bestCh ? `<span class="tag-chip" style="border-color:var(--success);color:var(--success);">💪 Mạnh nhất: C${String(bestCh.ch.num).padStart(2, '0')} (${bestCh.pct}%)</span>` : ''}
      ${weakCh ? `<span class="tag-chip" style="border-color:var(--warn);color:var(--warn);">📌 Cần luyện thêm: C${String(weakCh.ch.num).padStart(2, '0')} (${weakCh.pct}%)</span>` : ''}
    </div>

    <div class="adm-insp-grid-2" style="margin-bottom:14px;">
      <div class="card" style="margin:0;padding:14px 16px;">
        <h3 class="card-title" style="font-size:14px;margin:0 0 10px 0;">📊 Thành thạo theo 12 Chương</h3>
        ${chStats.map(s => `
          <div class="chapter-mastery-row">
            <div class="chapter-mastery-top">
              <span style="font-weight:700;font-size:12.8px;">${esc(s.ch.icon || '📘')} C${String(s.ch.num).padStart(2, '0')}: ${esc(s.ch.shortTitle || s.ch.title)}</span>
              <span class="mono" style="font-size:11.8px;color:var(--text-muted);">${s.ac}/${s.tot} (${s.pct}%) · ${s.pts.toFixed(0)}đ</span>
            </div>
            <div class="progress-bar" style="height:6px;margin-top:2px;">
              <div class="progress-fill" style="width:${s.pct}%;background:${s.ch.color || 'var(--primary)'};"></div>
            </div>
          </div>`).join('')}
      </div>

      <div class="card" style="margin:0;padding:14px 16px;">
        <h3 class="card-title" style="font-size:14px;margin:0 0 10px 0;">🎯 Phân bố theo mức độ khó (ELO)</h3>
        ${Array.from(tierStats.values()).map(t => {
          const pct = t.total ? Math.round((t.done / t.total) * 100) : 0;
          return `
            <div class="chapter-mastery-row">
              <div class="chapter-mastery-top">
                <span class="rate-pill ${t.cls}"><span class="elo">${esc(t.range)}</span><span>${esc(t.tier)}</span></span>
                <span class="mono" style="font-size:11.8px;"><strong>${t.done}</strong>/${t.total} (${pct}%)</span>
              </div>
              <div class="progress-bar" style="height:6px;margin-top:2px;">
                <div class="progress-fill" style="width:${pct}%;"></div>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>

    <div class="card" style="margin:0 0 14px 0;padding:14px 16px;border:1.5px solid var(--primary);">
      <h3 class="card-title" style="font-size:14px;margin:0 0 8px 0;">✏ Tùy Chỉnh Bài Tập Lộ Trình Cho Học Sinh (Cộng/Sửa/Gỡ Bài &amp; Tự Tính BXH)</h3>
      <div style="display:grid;grid-template-columns:minmax(160px,1.5fr) 105px 120px auto auto;gap:8px;align-items:end;">
        <div class="form-group" style="margin:0;">
          <label>Mã bài hoặc Alias (vd: B01_01, LATSANHN26)</label>
          <input id="inspRmEditCode" class="input mono" placeholder="B01_01 hoặc CHONCAM..." />
        </div>
        <div class="form-group" style="margin:0;">
          <label>Điểm tùy chỉnh</label>
          <input id="inspRmEditScore" class="input mono" type="number" min="0" max="100" step="1" value="100" />
        </div>
        <div class="form-group" style="margin:0;">
          <label>Trạng thái</label>
          <select id="inspRmEditDone" class="select" style="width:100%;">
            <option value="1">✓ AC 100%</option>
            <option value="0">◐ Điểm một phần</option>
          </select>
        </div>
        <button type="button" id="btnInspRmSaveProb" class="btn btn-sm btn-primary">💾 Lưu bài này</button>
        <button type="button" id="btnInspRmRemoveProb" class="btn btn-sm btn-danger" title="Gỡ điểm &amp; trạng thái AC của mã bài này">🗑 Gỡ bài</button>
      </div>
      <div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">
        Mẹo: Bấm trực tiếp vào dấu <strong>✕</strong> trên bất kỳ thẻ bài nào bên dưới để gỡ nhanh, hoặc nhập mã bài/alias bất kỳ trong kho 1.375 bài Lộ trình để chấm tay cho học sinh.
      </div>
    </div>

    <div class="card" style="margin:0;padding:14px 16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <h3 class="card-title" style="font-size:14px;margin:0;">🏅 Chi tiết bài Lộ trình đã làm (${attempted.length})</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <select id="inspRmChSel" class="select" style="padding:4px 8px;font-size:12px;">
            <option value="ALL">Tất cả 12 Chương</option>
            ${chapters.map(c => `<option value="${c.id}" ${adminState.inspectRmChapter === c.id ? 'selected' : ''}>C${String(c.num).padStart(2, '0')}: ${esc(c.shortTitle || c.title)}</option>`).join('')}
          </select>
          <select id="inspRmStSel" class="select" style="padding:4px 8px;font-size:12px;">
            <option value="ALL" ${adminState.inspectRmStatus === 'ALL' ? 'selected' : ''}>Tất cả đã chấm</option>
            <option value="DONE" ${adminState.inspectRmStatus === 'DONE' ? 'selected' : ''}>✓ Chỉ bài AC</option>
            <option value="PARTIAL" ${adminState.inspectRmStatus === 'PARTIAL' ? 'selected' : ''}>◐ Đang làm dở</option>
          </select>
        </div>
      </div>
      ${attempted.length ? `
        <div class="solved-wall">
          ${attempted.map(a => {
            const maxP = Number(a.meta?.points || 100);
            const dc = a.meta?.alias || a.code;
            return `
            <span class="solved-chip ${a.done ? '' : 'partial'}" style="display:inline-flex;align-items:center;gap:5px;" title="${esc(a.meta.name || dc)} (${a.chapter.id} · ${a.lesson.id}): ${a.sc.toFixed(a.sc % 1 ? 1 : 0)}/${maxP}đ">
              <a href="#/problem/${a.code}" class="adm-prob-jump" style="color:inherit;text-decoration:none;">
                ${a.done ? '✓' : '◐'} ${esc(dc)}${!a.done ? ` (${a.sc.toFixed(0)}/${maxP}đ)` : ''}
              </a>
              <button type="button" class="adm-chip-del" data-insp-rm-del="${esc(a.code)}" title="Gỡ bài ${esc(dc)} khỏi học sinh này">✕</button>
            </span>`;
          }).join('')}
        </div>
      ` : `<p style="color:var(--text-muted);font-size:13px;margin:0;">Chưa có bài Lộ trình nào khớp bộ lọc.</p>`}
    </div>
  `;

  const resolveRmInputCode = (raw) => {
    const clean = String(raw || '').trim().toUpperCase();
    if (!clean) return '';
    if (ctx.state.roadmapProblemsMap?.has(clean)) return clean;
    if (ctx.state.aliasToCodeMap?.has(clean)) return ctx.state.aliasToCodeMap.get(clean);
    return clean;
  };

  $('btnInspRmSaveProb')?.addEventListener('click', async () => {
    const code = resolveRmInputCode($('inspRmEditCode')?.value);
    const entry = ctx.state.roadmapProblemsMap?.get(code);
    if (!entry) {
      ctx.showToast(`⚠ Không tìm thấy bài Lộ trình "${code}". Kiểm tra lại mã B01_01 hoặc Alias!`, 'warn', 2800);
      return;
    }
    const maxP = Number(entry.meta?.points || 100);
    const done = $('inspRmEditDone')?.value === '1';
    const rawSc = Number($('inspRmEditScore')?.value);
    const score = done ? maxP : Math.min(maxP, Math.max(0, Number.isFinite(rawSc) ? rawSc : maxP));
    const btn = $('btnInspRmSaveProb');
    btn.disabled = true;
    try {
      const updated = await adminUpdateStudentRoadmapProblem(stu.uid, code, { score, maxPoints: maxP, done });
      adminState.inspectProfile = updated;
      ctx.showToast(`✅ Đã cập nhật bài ${entry.meta?.alias || code} (${score}/${maxP}đ) cho @${stu.username}!`, 'ok', 2400);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi tùy chỉnh bài: ' + err.message, 'warn', 3000);
      btn.disabled = false;
    }
  });

  $('btnInspRmRemoveProb')?.addEventListener('click', async () => {
    const code = resolveRmInputCode($('inspRmEditCode')?.value);
    if (!code) return;
    if (!confirm(`Gỡ kết quả bài ${code} khỏi hồ sơ @${stu.username} và tính lại BXH?`)) return;
    try {
      const updated = await adminUpdateStudentRoadmapProblem(stu.uid, code, { removeEntry: true });
      adminState.inspectProfile = updated;
      ctx.showToast(`🗑 Đã gỡ bài ${code} khỏi @${stu.username}!`, 'info', 2200);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi gỡ bài: ' + err.message, 'warn', 2800);
    }
  });

  body.querySelectorAll('[data-insp-rm-del]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const code = btn.dataset.inspRmDel;
      if (!confirm(`Gỡ bài ${code} khỏi @${stu.username} và tính lại tổng điểm?`)) return;
      btn.disabled = true;
      try {
        const updated = await adminUpdateStudentRoadmapProblem(stu.uid, code, { removeEntry: true });
        adminState.inspectProfile = updated;
        ctx.showToast(`🗑 Đã gỡ bài ${code} & cập nhật BXH!`, 'info', 2000);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi: ' + err.message, 'warn', 2600);
        btn.disabled = false;
      }
    });
  });

  body.querySelectorAll('.adm-prob-jump').forEach(a => a.addEventListener('click', closeStudentInspector));
  $('inspRmChSel')?.addEventListener('change', (e) => { adminState.inspectRmChapter = e.target.value; renderInspRoadmapTab(body, stu, pub); });
  $('inspRmStSel')?.addEventListener('change', (e) => { adminState.inspectRmStatus = e.target.value; renderInspRoadmapTab(body, stu, pub); });
}

function renderInspSubsTab(body, stu, subs) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const qProb = adminState.inspectSubProb.trim().toLowerCase();

  const filtered = subs.filter(s => {
    const isRm = s.kind === 'roadmap' || isRoadmapCode(s.probCode);
    if (adminState.inspectSubKind === 'exam' && isRm) return false;
    if (adminState.inspectSubKind === 'roadmap' && !isRm) return false;
    if (adminState.inspectSubVerdict !== 'ALL' && s.verdict !== adminState.inspectSubVerdict) return false;
    if (qProb && !`${s.probCode} ${s.examId}`.toLowerCase().includes(qProb)) return false;
    return true;
  });

  body.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <select id="inspSubKind" class="select" style="padding:5px 8px;font-size:12.5px;">
          <option value="ALL" ${adminState.inspectSubKind === 'ALL' ? 'selected' : ''}>Mọi nguồn bài</option>
          <option value="exam" ${adminState.inspectSubKind === 'exam' ? 'selected' : ''}>📝 5 Đề thi</option>
          <option value="roadmap" ${adminState.inspectSubKind === 'roadmap' ? 'selected' : ''}>🧭 Lộ trình</option>
        </select>
        <select id="inspSubVerd" class="select" style="padding:5px 8px;font-size:12.5px;">
          <option value="ALL">Mọi kết quả</option>
          ${['AC', 'WA', 'TLE', 'RTE', 'CE', 'MLE'].map(v => `<option value="${v}" ${adminState.inspectSubVerdict === v ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
        <input id="inspSubProb" class="input mono" style="width:150px;padding:5px 8px;font-size:12.5px;" placeholder="Mã bài..." value="${esc(adminState.inspectSubProb)}" />
      </div>
      <div style="display:flex;gap:6px;align-items:center;">
        <span style="font-size:12px;color:var(--text-muted);">Hiển thị ${filtered.length}/${subs.length} lượt gần nhất · Xem code được cache LRU</span>
        <button type="button" id="btnInspReloadSubs" class="btn btn-sm btn-soft">🔄 Tải mới</button>
      </div>
    </div>

    <div class="table-scroll-wrap">
      <table class="oj-table">
        <thead>
          <tr><th>Mã nộp</th><th>Bài</th><th class="tc">Kết quả</th><th class="tc">Điểm · Hệ số</th><th class="tc">⏱ Làm</th><th class="tc">🤖 AI %</th><th>Thời điểm</th><th class="tc">Thao tác</th></tr>
        </thead>
        <tbody>
          ${filtered.length ? filtered.map(s => {
            const audit = adminState.aiAuditsMap.get(s.id);
            const sm = parseSubmissionScoreMode(s.scoreMode);
            const aiCell = audit
              ? (() => {
                  const rm = getAiRiskMeta(audit.aiScore);
                  return `<span class="ai-score-pill ${rm.cls}" title="${esc(audit.topReasons || '')}">${rm.icon} ${audit.aiScore}%</span>`;
                })()
              : `<button type="button" class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-insp-scan-ai="${esc(s.id)}" title="Quét phân tích AI cho bài nộp này">🔍 Quét</button>`;
            return `
            <tr>
              <td class="mono" style="font-size:11px;color:var(--text-muted);">${esc(s.id)}</td>
              <td class="mono">
                <a href="#/problem/${s.probCode}" class="adm-prob-jump" style="font-weight:800;">${esc(s.probCode)}</a>
                <span style="font-size:11px;color:var(--text-muted);margin-left:4px;">${esc(s.examId)}</span>
              </td>
              <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
              <td class="tc mono">
                <strong>${Number(s.earnedPoints).toFixed(2)}/${Number(s.maxPoints).toFixed(0)}</strong>
                ${sm.multiplier > 1 ? `<span class="cm-mult-pill ${sm.mode.badgeCls}">×${sm.multiplier}</span>` : ''}
              </td>
              <td class="tc mono" style="font-size:11.5px;">${formatSolveDuration(sm.solveSec)}</td>
              <td class="tc">${aiCell}</td>
              <td style="font-size:11.8px;color:var(--text-muted);">${fmtDateTime(s.createdAt)}</td>
              <td class="tc">
                <div style="display:flex;gap:4px;justify-content:center;flex-wrap:nowrap;">
                  <button type="button" class="btn btn-sm btn-soft" data-insp-view-code="${esc(s.id)}">👁 Code</button>
                  ${audit && Number(audit.aiScore || 0) > 0 ? `<button type="button" class="btn btn-sm" style="color:var(--success);" data-insp-zero-ai="${esc(s.id)}" title="Đặt AI = 0% (Duyệt sạch)">0%</button>` : ''}
                  <button type="button" class="btn btn-sm btn-danger" data-insp-del-sub="${esc(s.id)}" title="Xóa bài nộp &amp; tính lại điểm BXH">🗑</button>
                </div>
              </td>
            </tr>`;
          }).join('') : `
            <tr><td colspan="8" class="tc" style="padding:22px;color:var(--text-muted);">Không có lượt nộp nào phù hợp.</td></tr>`}
        </tbody>
      </table>
    </div>
  `;

  body.querySelectorAll('.adm-prob-jump').forEach(a => a.addEventListener('click', closeStudentInspector));
  $('inspSubKind')?.addEventListener('change', (e) => { adminState.inspectSubKind = e.target.value; renderInspSubsTab(body, stu, subs); });
  $('inspSubVerd')?.addEventListener('change', (e) => { adminState.inspectSubVerdict = e.target.value; renderInspSubsTab(body, stu, subs); });
  $('inspSubProb')?.addEventListener('input', (e) => { adminState.inspectSubProb = e.target.value; renderInspSubsTab(body, stu, subs); });

  $('btnInspReloadSubs')?.addEventListener('click', async () => {
    adminState.inspectSubs = await fetchUserRecentSubmissions(stu.uid, 50, true).catch(() => []);
    renderInspSubsTab(body, stu, adminState.inspectSubs);
  });

  body.querySelectorAll('[data-insp-view-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      const subMeta = subs.find(x => x.id === btn.dataset.inspViewCode);
      if (subMeta) ctx.openSubmissionDetailModal(subMeta);
    });
  });

  body.querySelectorAll('[data-insp-scan-ai]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const subMeta = subs.find(x => x.id === btn.dataset.inspScanAi);
      if (!subMeta) return;
      btn.disabled = true;
      btn.textContent = '⏳';
      const saved = await scanSingleSubmissionRetroactively(subMeta, ctx);
      if (saved) renderInspSubsTab(body, stu, subs);
      else { btn.disabled = false; btn.textContent = '🔍 Quét'; }
    });
  });

  body.querySelectorAll('[data-insp-zero-ai]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sid = btn.dataset.inspZeroAi;
      btn.disabled = true;
      await adminZeroAiAudit(sid, 'Giáo viên duyệt sạch từ hồ sơ HS (AI = 0%)');
      const cur = adminState.aiAuditsMap.get(sid);
      if (cur) { cur.aiScore = 0; cur.staticScore = 0; cur.behaviorScore = 0; cur.riskLevel = 'clean'; cur.reviewStatus = 'cleared'; }
      ctx.showToast(`🟢 Đã đặt AI = 0% cho bài ${sid}!`, 'ok', 1800);
      renderInspSubsTab(body, stu, subs);
    });
  });

  body.querySelectorAll('[data-insp-del-sub]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const subId = btn.dataset.inspDelSub;
      if (!confirm(`Xóa vĩnh viễn bài nộp ${subId} và tự động tính lại điểm BXH của @${stu.username}?`)) return;
      btn.disabled = true;
      try {
        const updated = await adminRevokeSubmissionsAndRecalculate(stu.uid, [subId], buildProbMaxPointsMap(ctx));
        adminState.inspectProfile = updated;
        adminState.inspectSubs = adminState.inspectSubs.filter(x => x.id !== subId);
        adminState.subsItems = adminState.subsItems.filter(x => x.id !== subId);
        ctx.showToast(`🗑 Đã xóa bài nộp ${subId} & tính lại điểm (${updated.totalPoints}đ)`, 'info', 2200);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi xóa bài nộp: ' + err.message, 'warn', 2800);
        btn.disabled = false;
      }
    });
  });
}

function renderInspSecurityTab(body, stu, pub) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const fsUser = adminState.inspectFsUser || stu._fs || null;
  const isRoot = stu.uid === ROOT_ADMIN_UID;
  const isSelf = ctx.state.user?.uid === stu.uid;

  body.innerHTML = `
    <div class="adm-sync-hint" style="margin-bottom:14px;">
      <div>
        <strong>🛡 Trạng thái đọc Firestore cho tài khoản này:</strong>
        ${fsUser
          ? `<span style="color:var(--success);font-weight:700;">Đã có dữ liệu Firestore trong Cache (0 reads)</span>`
          : `<span>Chưa đọc Firestore để tiết kiệm quota. Bấm nút bên phải để tải đúng <strong>1 document</strong>.</span>`}
      </div>
      <button type="button" id="btnLoadSingleFsUser" class="btn btn-sm btn-soft">
        🔍 ${fsUser ? 'Làm mới từ Firestore (1 read)' : 'Tải hồ sơ gốc Firestore (1 read)'}
      </button>
    </div>

    ${fsUser ? `
      <div class="card" style="margin-bottom:14px;padding:13px 16px;background:var(--surface-alt);">
        <div style="font-weight:800;font-size:13px;margin-bottom:6px;">Dữ liệu gốc Firestore <code class="inline">users/${esc(stu.uid)}</code></div>
        <div class="adm-kv-list" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 14px;">
          <div><span>Username (cố định):</span><strong class="mono">${esc(fsUser.username)}</strong></div>
          <div><span>Vai trò gốc:</span><strong>${fsUser.role === 'admin' ? '👑 admin' : 'student'}</strong></div>
          <div><span>unlockedByKey:</span><strong>${fsUser.unlockedByKey ? '🔓 true' : '🔒 false'}</strong></div>
          <div><span>Mã đã nhập (keyAttempt):</span><span class="mono">${esc(fsUser.keyAttempt || '(trống)')}</span></div>
          <div><span>Ngày tạo (createdAt):</span><span>${fmtDateTime(fsUser.createdAt)}</span></div>
          <div><span>Số bài AC trên FS:</span><strong>${Object.values(fsUser.acProblems || {}).filter(Boolean).length} / 15</strong></div>
        </div>
      </div>` : ''}

    <div class="card" style="margin-bottom:14px;padding:15px 16px;">
      <h3 class="card-title" style="font-size:14.5px;margin:0 0 10px 0;">✏ Chỉnh sửa Tài khoản &amp; Quyền hạn</h3>
      <form id="admEditAccountForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
        <div class="form-group" style="margin:0;">
          <label>Họ và tên hiển thị</label>
          <input id="accDisplayName" class="input" maxlength="50" value="${esc(stu.displayName)}" required />
        </div>
        <div class="form-group" style="margin:0;">
          <label>Trường / Lớp</label>
          <input id="accSchool" class="input" maxlength="80" value="${esc(pub.school || '')}" />
        </div>
        <div class="form-group" style="margin:0;">
          <label>Mục tiêu luyện thi</label>
          <input id="accGoal" class="input" maxlength="80" value="${esc(pub.targetGoal || '')}" />
        </div>
        <div class="form-group" style="margin:0;">
          <label>Vai trò hệ thống</label>
          <select id="accRole" class="select" style="width:100%;" ${(isRoot || isSelf) ? 'disabled' : ''}>
            <option value="student" ${stu.role !== 'admin' ? 'selected' : ''}>Học sinh (student)</option>
            <option value="admin" ${stu.role === 'admin' ? 'selected' : ''}>Giáo viên / Admin (admin)</option>
          </select>
        </div>
        <div class="form-group" style="margin:0;">
          <label>Quyền xem Đáp án (unlockedByKey)</label>
          <select id="accUnlock" class="select" style="width:100%;">
            <option value="1" ${stu.unlockedByKey === true ? 'selected' : ''}>🔓 Đã mở khóa toàn bộ Đáp án</option>
            <option value="0" ${stu.unlockedByKey !== true ? 'selected' : ''}>🔒 Theo cấu hình khóa chung</option>
          </select>
        </div>
        ${(() => {
          const avm = parseAvatarColorMeta(pub.avatarColor || stu.avatarColor, stu.username);
          return `
            <div class="form-group" style="margin:0;">
              <label>👑 Cấp Danh Hiệu Chat &amp; BXH</label>
              <select id="accVipTitle" class="select" style="width:100%;">
                <option value="">(Tự động theo bậc Rank)</option>
                ${COMPETITIVE_TITLES.map(t => `<option value="${t.id}" ${avm.titleId === t.id ? 'selected' : ''}>${t.icon} ${esc(t.name)} (${t.rarity})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label>🎨 Cấp Banner VIP</label>
              <select id="accVipBanner" class="select" style="width:100%;">
                <option value="">(Tự động theo bậc Rank)</option>
                ${COMPETITIVE_BANNERS.map(b => `<option value="${b.id}" ${avm.bannerId === b.id ? 'selected' : ''}>${b.icon} ${esc(b.name)} (${b.rarity})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label>🛡 Cấp Chiến Giáp &amp; Nhân Vật</label>
              <select id="accVipOutfit" class="select" style="width:100%;">
                <option value="">(Tự động theo bậc Rank)</option>
                ${COMPETITIVE_OUTFITS.map(o => `<option value="${o.id}" ${avm.outfitId === o.id ? 'selected' : ''}>${o.isIllustrated ? '🎨 ' : ''}${esc(o.name)} (${o.rarity})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label>✨ Cấp Hào Quang VFX</label>
              <select id="accVipAura" class="select" style="width:100%;">
                <option value="">(Tự động theo bậc Rank)</option>
                ${COMPETITIVE_AURAS.map(a => `<option value="${a.id}" ${avm.auraId === a.id ? 'selected' : ''}>${a.icon} ${esc(a.name)} (${a.rarity})</option>`).join('')}
              </select>
            </div>`;
        })()}
        <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;gap:8px;">
          <button type="submit" id="btnSaveAccForm" class="btn btn-primary btn-sm">💾 Lưu Tài khoản &amp; Danh hiệu VIP</button>
        </div>
      </form>
    </div>

    ${(!isRoot && !isSelf) ? `
      <div class="card adm-danger-zone" style="margin:0;padding:15px 16px;">
        <h3 class="card-title" style="font-size:14px;color:var(--danger);margin:0 0 6px 0;">⚠ Vùng Nguy Hiểm — Xóa dữ liệu học sinh khỏi OJ</h3>
        <p style="font-size:12.5px;color:var(--text-muted);margin:0 0 10px 0;">
          Thao tác này xóa hồ sơ học sinh khỏi <strong>BXH RTDB, Hồ sơ công khai, Sổ tay Admin và Firestore <code class="inline">users/${esc(stu.uid)}</code></strong>.
          (Lưu ý: tài khoản Firebase Auth gốc vẫn tồn tại trên Firebase Console nếu học sinh đăng nhập lại sau này.)
        </p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="confirmDelUsername" class="input mono" style="max-width:220px;" placeholder="Gõ chính xác: ${esc(stu.username)}" />
          <button type="button" id="btnDeleteStudentData" class="btn btn-sm btn-danger">🗑 Xóa vĩnh viễn dữ liệu HS này</button>
        </div>
      </div>` : ''}
  `;

  $('btnLoadSingleFsUser')?.addEventListener('click', async () => {
    const btn = $('btnLoadSingleFsUser');
    btn.disabled = true;
    btn.textContent = '⏳ Đang tải 1 doc...';
    try {
      const u = await adminFetchFirestoreUser(stu.uid, true);
      adminState.inspectFsUser = u;
      if (u) adminState.fsUsersMap.set(stu.uid, u);
      ctx.showToast(u ? '✅ Đã tải hồ sơ gốc từ Firestore (1 read)!' : '⚠ Không tìm thấy document trong Firestore users.', u ? 'ok' : 'warn', 2200);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi đọc Firestore: ' + err.message, 'warn', 2800);
      btn.disabled = false;
    }
  });

  $('admEditAccountForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('btnSaveAccForm');
    btn.disabled = true;
    try {
      const curAvm = parseAvatarColorMeta(pub.avatarColor || stu.avatarColor, stu.username);
      const nextOut = $('accVipOutfit')?.value ?? curAvm.outfitId;
      const nextTitle = $('accVipTitle')?.value ?? curAvm.titleId;
      const nextBanner = $('accVipBanner')?.value ?? curAvm.bannerId;
      const nextAura = $('accVipAura')?.value ?? curAvm.auraId;
      const packedAv = packAvatarColorMeta(curAvm.color, nextOut, nextTitle, nextBanner, nextAura);
      const patch = {
        displayName: $('accDisplayName').value,
        school: $('accSchool').value,
        targetGoal: $('accGoal').value,
        unlockedByKey: $('accUnlock').value === '1',
        avatarColor: packedAv,
      };
      if (!isRoot && !isSelf) patch.role = $('accRole').value;
      await adminUpdateStudentAccount(stu.uid, patch);
      const cachedFs = adminState.fsUsersMap.get(stu.uid);
      if (cachedFs) adminState.fsUsersMap.set(stu.uid, { ...cachedFs, ...patch });
      if (adminState.inspectProfile) {
        adminState.inspectProfile = {
          ...adminState.inspectProfile,
          displayName: patch.displayName,
          school: patch.school,
          targetGoal: patch.targetGoal,
          avatarColor: packedAv,
        };
      }
      ctx.showToast('✅ Đã cập nhật thông tin, quyền hạn & Danh hiệu VIP!', 'ok', 2400);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi cập nhật tài khoản: ' + err.message, 'warn', 3200);
    } finally {
      btn.disabled = false;
    }
  });

  $('btnDeleteStudentData')?.addEventListener('click', async () => {
    const typed = ($('confirmDelUsername')?.value || '').trim();
    if (typed !== stu.username) {
      ctx.showToast(`⚠ Vui lòng nhập chính xác "${stu.username}" để xác nhận xóa.`, 'warn', 2600);
      return;
    }
    const btn = $('btnDeleteStudentData');
    btn.disabled = true;
    try {
      const res = await adminDeleteStudentData(stu.uid, { deleteSubmissions: true });
      adminState.rosterRaw = adminState.rosterRaw.filter(x => x.uid !== stu.uid);
      adminState.fsUsersMap.delete(stu.uid);
      adminState.profilesMap?.delete(stu.uid);
      adminState.subsItems = adminState.subsItems.filter(x => x.uid !== stu.uid);
      closeStudentInspector();
      ctx.showToast(`🗑 Đã xóa vĩnh viễn @${stu.username} & ${res.deletedSubs || 0} bài nộp!`, 'info', 2800);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi xóa dữ liệu: ' + err.message, 'warn', 3200);
      btn.disabled = false;
    }
  });
}

// ============================================================================
//  TAB 2: CLASS OVERVIEW, EARLY-WARNING RADAR & 14-DAY ACTIVITY CHART
// ============================================================================
async function renderOverviewTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;

  // Lazy load full RTDB profiles once (0 Firestore reads!) so 14-day class chart & school info work
  if (!adminState.profilesMap) {
    host.innerHTML = `<div class="card" style="text-align:center;padding:30px;color:var(--text-muted);">⏳ Đang tổng hợp dữ liệu hoạt động 14 ngày toàn lớp từ RTDB (0 Firestore reads)...</div>`;
    await ensureAllProfilesLoaded(false);
    if (adminState.activeTab !== 'overview') return;
    students = buildMergedStudents(ctx);
  }

  const nonAdmins = students.filter(s => s.role !== 'admin');
  const active7d = nonAdmins.filter(s => s.daysSinceActive <= 7).length;
  const totalSubsClass = nonAdmins.reduce((sum, s) => sum + s.totalSubs, 0);
  const totalAcSubsClass = nonAdmins.reduce((sum, s) => sum + s.acSubs, 0);
  const classAcRate = totalSubsClass > 0 ? Math.round((totalAcSubsClass / totalSubsClass) * 100) : 0;
  const avgExam = nonAdmins.length ? (nonAdmins.reduce((s, x) => s + x.examPoints, 0) / nonAdmins.length) : 0;
  const avgTotal = nonAdmins.length ? (nonAdmins.reduce((s, x) => s + x.totalPoints, 0) / nonAdmins.length) : 0;

  const topPerformers = [...nonAdmins].sort((a, b) => b.totalPoints - a.totalPoints || b.currentStreak - a.currentStreak).slice(0, 6);
  const needAttention = nonAdmins.filter(s => s.needsAttention).sort((a, b) => b.attentionReasons.length - a.attentionReasons.length || b.daysSinceActive - a.daysSinceActive);

  // 14-day class activity bar chart (aggregated from RTDB public/profiles activity maps)
  const last14 = [];
  const today = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    last14.push({ key, label, subs: 0, ac: 0, activeUsers: 0 });
  }
  const dayLookup = new Map(last14.map(x => [x.key, x]));
  for (const s of nonAdmins) {
    const act = s._pub?.activity || {};
    for (const [dayKey, entry] of Object.entries(act)) {
      const slot = dayLookup.get(dayKey);
      if (slot && entry && Number(entry.subs || 0) > 0) {
        slot.subs += Number(entry.subs || 0);
        slot.ac += Number(entry.ac || 0);
        slot.activeUsers++;
      }
    }
  }
  const maxDaySubs = Math.max(1, ...last14.map(d => d.subs));

  // Rank tier distribution
  const rankBuckets = new Map();
  for (const s of nonAdmins) {
    const k = s.rankInfo.label;
    const prev = rankBuckets.get(k) || { label: k, cls: s.rankInfo.cls, count: 0 };
    prev.count++;
    rankBuckets.set(k, prev);
  }

  // Group breakdown
  const groups = Object.values(adminState.crmData?.groups || {});
  const groupSummaries = [
    ...groups.map(g => {
      const members = nonAdmins.filter(s => s.classGroup === g.id);
      return { id: g.id, name: g.name, color: g.color, members };
    }),
    {
      id: 'UNASSIGNED',
      name: 'Chưa phân lớp',
      color: '#64748b',
      members: nonAdmins.filter(s => !s.classGroup),
    },
  ].filter(g => g.members.length > 0 || g.id !== 'UNASSIGNED');

  host.innerHTML = `
    <div class="adm-kpi-strip" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr));">
      <div class="adm-kpi-card static">
        <span class="adm-kpi-lbl">👥 Sĩ số học sinh</span>
        <span class="adm-kpi-val">${nonAdmins.length}</span>
        <span class="adm-kpi-sub">Hoạt động 7 ngày: ${active7d} (${nonAdmins.length ? Math.round((active7d / nonAdmins.length) * 100) : 0}%)</span>
      </div>
      <div class="adm-kpi-card static">
        <span class="adm-kpi-lbl">🏆 Điểm TB tích lũy</span>
        <span class="adm-kpi-val" style="color:var(--primary);">${avgTotal.toFixed(1)} đ</span>
        <span class="adm-kpi-sub">TB 5 Đề thi: ${avgExam.toFixed(1)} / 100đ</span>
      </div>
      <div class="adm-kpi-card static">
        <span class="adm-kpi-lbl">📨 Tổng bài nộp lớp</span>
        <span class="adm-kpi-val" style="color:var(--success);">${totalSubsClass}</span>
        <span class="adm-kpi-sub">${totalAcSubsClass} AC · Tỷ lệ đúng ${classAcRate}%</span>
      </div>
      <div class="adm-kpi-card static">
        <span class="adm-kpi-lbl">⚠ Cần nhắc nhở</span>
        <span class="adm-kpi-val" style="color:${needAttention.length ? 'var(--danger)' : 'var(--success)'};">${needAttention.length}</span>
        <span class="adm-kpi-sub">Nghỉ &gt;7d / AC thấp / Chưa làm</span>
      </div>
    </div>

    <div class="adm-grid-2">
      <!-- 14-day Class Activity Chart -->
      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">📅 Hoạt động luyện tập 14 ngày gần nhất (Cả lớp)</h2>
          <span class="tag-chip mono">0 Firestore reads</span>
        </div>
        <div class="adm-bar-chart">
          ${last14.map(d => {
            const hPct = Math.round((d.subs / maxDaySubs) * 100);
            const acPct = d.subs > 0 ? Math.round((d.ac / d.subs) * 100) : 0;
            return `
              <div class="adm-bar-col" title="${d.key}: ${d.subs} lượt nộp (${d.ac} AC) · ${d.activeUsers} học sinh học">
                <div class="adm-bar-val">${d.subs || ''}</div>
                <div class="adm-bar-track">
                  <div class="adm-bar-fill" style="height:${Math.max(d.subs ? 8 : 0, hPct)}%;">
                    <div class="adm-bar-ac" style="height:${acPct}%;"></div>
                  </div>
                </div>
                <div class="adm-bar-lbl">${d.label}</div>
              </div>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:14px;font-size:11.5px;color:var(--text-muted);margin-top:8px;">
          <span><span class="adm-legend-sq" style="background:var(--primary-soft);border:1px solid var(--primary);"></span> Tổng lượt nộp</span>
          <span><span class="adm-legend-sq" style="background:var(--success);"></span> Tỷ lệ lượt AC</span>
        </div>
      </div>

      <!-- Rank Distribution & Group Summary -->
      <div class="card">
        <div class="card-hdr"><h2 class="card-title">🏅 Phân bố Học lực &amp; Danh hiệu lớp</h2></div>
        ${rankBuckets.size ? Array.from(rankBuckets.values()).map(b => {
          const pct = nonAdmins.length ? Math.round((b.count / nonAdmins.length) * 100) : 0;
          return `
            <div class="chapter-mastery-row">
              <div class="chapter-mastery-top">
                <span class="rank-title-pill ${b.cls}">${b.label}</span>
                <span class="mono" style="font-size:12px;"><strong>${b.count}</strong> HS (${pct}%)</span>
              </div>
              <div class="progress-bar" style="height:6px;margin-top:3px;"><div class="progress-fill" style="width:${pct}%;"></div></div>
            </div>`;
        }).join('') : `<p style="color:var(--text-muted);font-size:13px;">Chưa có học sinh nào.</p>`}
      </div>
    </div>

    <div class="adm-grid-2">
      <!-- Top Performers -->
      <div class="card">
        <div class="card-hdr"><h2 class="card-title">🏆 Top Học sinh Nổi bật</h2></div>
        ${topPerformers.length ? `
          <div class="adm-mini-list">
            ${topPerformers.map((s, idx) => `
              <div class="adm-mini-list-row" data-ov-inspect="${esc(s.uid)}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="mono" style="font-weight:800;width:24px;">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}</span>
                  <span class="mini-avatar" style="background:${ctx.getAvatarBg(s.avatarColor, s.username)};">${esc((s.username || 'U').slice(0, 2).toUpperCase())}</span>
                  <div>
                    <strong style="color:var(--text-strong);">${esc(s.displayName)}</strong>
                    <div style="font-size:11.5px;color:var(--text-muted);">@${esc(s.username)} · ${s.solvedCount} AC · 🔥 ${s.currentStreak}d</div>
                  </div>
                </div>
                <span class="mono" style="font-weight:800;color:var(--primary);">${s.totalPoints.toFixed(1)}đ</span>
              </div>`).join('')}
          </div>` : `<p style="color:var(--text-muted);font-size:13px;">Chưa có dữ liệu.</p>`}
      </div>

      <!-- Early-Warning Attention Radar -->
      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">⚠ Radar Chăm sóc — Học sinh Cần chú ý (${needAttention.length})</h2>
        </div>
        ${needAttention.length ? `
          <div class="adm-mini-list">
            ${needAttention.slice(0, 8).map(s => `
              <div class="adm-mini-list-row warn" data-ov-inspect="${esc(s.uid)}">
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="mini-avatar" style="background:${ctx.getAvatarBg(s.avatarColor, s.username)};">${esc((s.username || 'U').slice(0, 2).toUpperCase())}</span>
                  <div>
                    <strong style="color:var(--text-strong);">${esc(s.displayName)}</strong>
                    <div style="font-size:11.5px;color:var(--danger);font-weight:600;">${esc(s.attentionReasons.join(' · '))}</div>
                  </div>
                </div>
                <button type="button" class="btn btn-sm btn-soft">Xem chi tiết</button>
              </div>`).join('')}
          </div>
          ${needAttention.length > 8 ? `<div style="margin-top:8px;text-align:right;"><button type="button" id="btnOvSeeAllWarn" class="btn btn-sm btn-soft">Xem toàn bộ ${needAttention.length} học sinh →</button></div>` : ''}
        ` : `<div style="padding:18px;text-align:center;color:var(--success);font-weight:700;">🎉 Tuyệt vời! Không có học sinh nào trong diện cảnh báo.</div>`}
      </div>
    </div>

    <div class="card">
      <div class="card-hdr">
        <h2 class="card-title">🏫 Thống kê theo Lớp / Nhóm học sinh</h2>
        <button type="button" id="btnOvManageGroups" class="btn btn-sm btn-soft">⚙ Quản lý Lớp/Nhóm →</button>
      </div>
      <div class="table-scroll-wrap">
        <table class="oj-table">
          <thead><tr><th>Lớp / Nhóm</th><th class="tc">Sĩ số</th><th class="tc">Hoạt động 7d</th><th class="tc">Điểm TB</th><th class="tc">Đề thi TB</th><th class="tc">Bài AC TB</th><th class="tc">Thao tác</th></tr></thead>
          <tbody>
            ${groupSummaries.map(g => {
              const n = g.members.length;
              const act = g.members.filter(s => s.daysSinceActive <= 7).length;
              const avgP = n ? g.members.reduce((a, b) => a + b.totalPoints, 0) / n : 0;
              const avgE = n ? g.members.reduce((a, b) => a + b.examPoints, 0) / n : 0;
              const avgAc = n ? g.members.reduce((a, b) => a + b.solvedCount, 0) / n : 0;
              return `
                <tr>
                  <td><span class="adm-group-pill" style="--grp-c:${esc(g.color)};">${esc(g.name)}</span></td>
                  <td class="tc mono"><strong>${n}</strong></td>
                  <td class="tc mono">${act}/${n} (${n ? Math.round((act / n) * 100) : 0}%)</td>
                  <td class="tc mono" style="color:var(--primary);font-weight:700;">${avgP.toFixed(1)}đ</td>
                  <td class="tc mono">${avgE.toFixed(1)}/100</td>
                  <td class="tc mono">${avgAc.toFixed(1)}</td>
                  <td class="tc"><button type="button" class="btn btn-sm btn-soft" data-ov-filter-grp="${esc(g.id)}">Lọc lớp này →</button></td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  host.querySelectorAll('[data-ov-inspect]').forEach(el => {
    el.addEventListener('click', () => openStudentInspector(el.dataset.ovInspect));
  });
  $('btnOvSeeAllWarn')?.addEventListener('click', () => {
    adminState.activeTab = 'students';
    adminState.stuStatus = 'attention';
    adminState.stuPage = 1;
    renderAdminShell();
  });
  $('btnOvManageGroups')?.addEventListener('click', () => {
    adminState.activeTab = 'locks';
    renderAdminShell();
  });
  host.querySelectorAll('[data-ov-filter-grp]').forEach(btn => {
    btn.addEventListener('click', () => {
      adminState.activeTab = 'students';
      adminState.stuGroup = btn.dataset.ovFilterGrp;
      adminState.stuStatus = 'ALL';
      adminState.stuPage = 1;
      renderAdminShell();
    });
  });
}

// ============================================================================
//  TAB 3: CLASS SCORE HEATMAP MATRIX (15 EXAM PROBS + 9 ROADMAP CHAPTERS)
// ============================================================================
async function renderMatrixTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const groups = Object.values(adminState.crmData?.groups || {}).sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  if (adminState.matrixMode === 'roadmap' && !adminState.profilesMap) {
    host.innerHTML = `<div class="card" style="text-align:center;padding:30px;color:var(--text-muted);">⏳ Đang tải tiến độ 12 Chương Lộ trình của cả lớp từ RTDB (0 Firestore reads)...</div>`;
    await ensureAllProfilesLoaded(false);
    if (adminState.activeTab !== 'matrix') return;
    students = buildMergedStudents(ctx);
  }

  const q = adminState.matrixSearch.trim().toLowerCase();
  const filtered = students.filter(s => {
    if (s.role === 'admin') return false;
    if (adminState.matrixGroup === 'UNASSIGNED' && s.classGroup) return false;
    if (adminState.matrixGroup !== 'ALL' && adminState.matrixGroup !== 'UNASSIGNED' && s.classGroup !== adminState.matrixGroup) return false;
    if (q && !`${s.displayName} ${s.username}`.toLowerCase().includes(q)) return false;
    return true;
  });

  let matrixHtml = '';
  let difficultyHtml = '';
  let csvExportFn = () => {};

  if (adminState.matrixMode === 'exams') {
    const allProbs = getAllExamCodesOrdered(ctx);
    const cols = adminState.matrixExam === 'ALL' ? allProbs : allProbs.filter(p => p.examId === adminState.matrixExam);
    const maxColSum = cols.reduce((a, b) => a + b.max, 0);
    const ranked = [...filtered].map(s => {
      const subTotal = cols.reduce((sum, p) => sum + Number(s.examScores[p.code] || 0), 0);
      return { ...s, _subTotal: subTotal };
    }).sort((a, b) => b._subTotal - a._subTotal || a.username.localeCompare(b.username));

    const colStats = cols.map(p => {
      let sum = 0, ac = 0, attempted = 0;
      for (const s of ranked) {
        const v = Number(s.examScores[p.code] || 0);
        sum += v;
        if (v > 0) attempted++;
        if (v >= p.max - 1e-6) ac++;
      }
      const n = ranked.length || 1;
      return { ...p, avg: sum / n, ac, attempted, acPct: Math.round((ac / n) * 100) };
    });

    matrixHtml = `
      <div class="table-scroll-wrap">
        <table class="oj-table adm-matrix-table">
          <thead>
            <tr>
              <th class="adm-sticky-col">Học sinh (${ranked.length})</th>
              ${cols.map(p => `<th class="tc mono" title="Đề ${p.examNum}: ${esc(p.name)} (${p.max}đ)"><div>${p.code}</div><div style="font-size:10px;opacity:0.7;">/${p.max}</div></th>`).join('')}
              <th class="tc">Tổng<div style="font-size:10px;opacity:0.7;">/${maxColSum}</div></th>
            </tr>
            <tr class="adm-matrix-summary-row">
              <td class="adm-sticky-col"><strong>📊 Trung bình lớp (% AC)</strong></td>
              ${colStats.map(st => `
                <td class="tc mono" title="TB: ${st.avg.toFixed(2)}/${st.max} · ${st.ac}/${ranked.length} AC">
                  <div style="font-weight:800;">${st.avg.toFixed(1)}</div>
                  <div style="font-size:10px;color:${st.acPct >= 50 ? 'var(--success)' : 'var(--warn)'};">${st.acPct}% AC</div>
                </td>`).join('')}
              <td class="tc mono"><strong>${ranked.length ? (ranked.reduce((a, b) => a + b._subTotal, 0) / ranked.length).toFixed(1) : '0.0'}</strong></td>
            </tr>
          </thead>
          <tbody>
            ${ranked.length ? ranked.map(s => `
              <tr>
                <td class="adm-sticky-col">
                  <button type="button" class="adm-link-btn" data-mx-inspect="${esc(s.uid)}">
                    <strong>${esc(s.displayName)}</strong>
                    <span class="mono" style="font-size:11px;color:var(--text-muted);">@${esc(s.username)}</span>
                  </button>
                </td>
                ${cols.map(p => {
                  const v = Number(s.examScores[p.code] || 0);
                  const cls = v >= p.max - 1e-6 ? 'mx-ac' : v >= p.max * 0.5 ? 'mx-high' : v > 0 ? 'mx-low' : 'mx-zero';
                  return `<td class="tc mono adm-mx-cell ${cls}" title="${esc(s.displayName)} · ${p.code}: ${v.toFixed(2)}/${p.max}">${v > 0 ? v.toFixed(1) : '—'}</td>`;
                }).join('')}
                <td class="tc mono" style="font-weight:900;color:var(--primary);">${s._subTotal.toFixed(1)}</td>
              </tr>`).join('') : `<tr><td colspan="${cols.length + 2}" class="tc" style="padding:22px;color:var(--text-muted);">Chưa có học sinh nào.</td></tr>`}
          </tbody>
        </table>
      </div>`;

    const hardestFirst = [...colStats].sort((a, b) => a.acPct - b.acPct || a.avg - b.avg);
    difficultyHtml = `
      <div class="card" style="margin-top:14px;">
        <div class="card-hdr"><h2 class="card-title">🎯 Độ khó thực tế của các bài trong lớp (Ưu tiên chữa bài từ trên xuống)</h2></div>
        <div class="adm-diff-grid">
          ${hardestFirst.map(st => `
            <div class="adm-diff-item">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <a href="#/problem/${st.code}" class="mono" style="font-weight:800;">Đ${st.examNum} · ${st.code}</a>
                <span class="mono" style="font-size:12px;font-weight:700;color:${st.acPct < 25 ? 'var(--danger)' : st.acPct < 60 ? 'var(--warn)' : 'var(--success)'};">${st.ac}/${ranked.length} AC (${st.acPct}%)</span>
              </div>
              <div style="font-size:12px;color:var(--text-muted);margin:2px 0 4px 0;">${esc(st.name)} · TB ${st.avg.toFixed(2)}/${st.max}đ</div>
              <div class="progress-bar" style="height:6px;"><div class="progress-fill" style="width:${st.acPct}%;background:${st.acPct < 25 ? 'var(--danger)' : st.acPct < 60 ? 'var(--warn)' : 'var(--success)'};"></div></div>
            </div>`).join('')}
        </div>
      </div>`;

    csvExportFn = () => {
      const hdr = ['Username', 'HoTen', 'LopNhom', ...cols.map(c => c.code), 'TongDiem'];
      const rows = ranked.map(s => [
        s.username, s.displayName, s.classGroupName || '',
        ...cols.map(p => Number(s.examScores[p.code] || 0).toFixed(2)),
        s._subTotal.toFixed(2),
      ].map(csvCell).join(','));
      downloadFile(`MaTranDiem_DeThi_${adminState.matrixExam}.csv`, '\uFEFF' + [hdr.join(','), ...rows].join('\n'));
    };
  } else {
    // 9-Chapter Roadmap Matrix
    const chapters = getReadyChapters(ctx);
    const chTotals = chapters.map(ch => {
      const codes = [];
      for (const l of (ch.lessons || [])) for (const p of (l.problems || [])) codes.push(p.code);
      return { ch, codes, total: codes.length };
    });

    const ranked = [...filtered].map(s => {
      const rmDone = s._pub?.roadmapDone || {};
      const perCh = chTotals.map(c => {
        let ac = 0;
        for (const code of c.codes) if (rmDone[code]) ac++;
        return { ac, total: c.total, pct: c.total ? Math.round((ac / c.total) * 100) : 0 };
      });
      return { ...s, _perCh: perCh };
    }).sort((a, b) => b.roadmapSolved - a.roadmapSolved || b.roadmapPoints - a.roadmapPoints);

    matrixHtml = `
      <div class="table-scroll-wrap">
        <table class="oj-table adm-matrix-table">
          <thead>
            <tr>
              <th class="adm-sticky-col">Học sinh (${ranked.length})</th>
              ${chTotals.map(c => `<th class="tc" title="${esc(c.ch.title)}"><div>C${String(c.ch.num).padStart(2, '0')}</div><div style="font-size:10px;opacity:0.7;">${c.total} bài</div></th>`).join('')}
              <th class="tc">Tổng AC</th>
              <th class="tc">Điểm LT</th>
            </tr>
            <tr class="adm-matrix-summary-row">
              <td class="adm-sticky-col"><strong>📊 Trung bình lớp (%)</strong></td>
              ${chTotals.map((c, idx) => {
                const avgPct = ranked.length ? Math.round(ranked.reduce((s, r) => s + r._perCh[idx].pct, 0) / ranked.length) : 0;
                return `<td class="tc mono"><strong>${avgPct}%</strong></td>`;
              }).join('')}
              <td class="tc mono"><strong>${ranked.length ? (ranked.reduce((s, r) => s + r.roadmapSolved, 0) / ranked.length).toFixed(1) : '0'}</strong></td>
              <td class="tc mono"><strong>${ranked.length ? (ranked.reduce((s, r) => s + r.roadmapPoints, 0) / ranked.length).toFixed(0) : '0'}</strong></td>
            </tr>
          </thead>
          <tbody>
            ${ranked.length ? ranked.map(s => `
              <tr>
                <td class="adm-sticky-col">
                  <button type="button" class="adm-link-btn" data-mx-inspect="${esc(s.uid)}">
                    <strong>${esc(s.displayName)}</strong>
                    <span class="mono" style="font-size:11px;color:var(--text-muted);">@${esc(s.username)}</span>
                  </button>
                </td>
                ${s._perCh.map(c => {
                  const cls = c.pct >= 80 ? 'mx-ac' : c.pct >= 30 ? 'mx-high' : c.ac > 0 ? 'mx-low' : 'mx-zero';
                  return `<td class="tc mono adm-mx-cell ${cls}" title="${c.ac}/${c.total} bài AC (${c.pct}%)">${c.ac > 0 ? `${c.pct}%` : '—'}</td>`;
                }).join('')}
                <td class="tc mono"><strong>${s.roadmapSolved}</strong></td>
                <td class="tc mono" style="font-weight:800;color:var(--success);">${s.roadmapPoints.toFixed(0)}</td>
              </tr>`).join('') : `<tr><td colspan="${chTotals.length + 3}" class="tc" style="padding:22px;color:var(--text-muted);">Chưa có học sinh nào.</td></tr>`}
          </tbody>
        </table>
      </div>`;

    csvExportFn = () => {
      const hdr = ['Username', 'HoTen', 'LopNhom', ...chTotals.map(c => `C${String(c.ch.num).padStart(2, '0')}_AC`), 'TongAC_LT', 'DiemLT'];
      const rows = ranked.map(s => [
        s.username, s.displayName, s.classGroupName || '',
        ...s._perCh.map(c => c.ac), s.roadmapSolved, s.roadmapPoints.toFixed(0),
      ].map(csvCell).join(','));
      downloadFile(`MaTranLoTrinh_9Chuong.csv`, '\uFEFF' + [hdr.join(','), ...rows].join('\n'));
    };
  }

  host.innerHTML = `
    <div class="card" style="padding:16px 18px;">
      <div class="card-hdr" style="flex-wrap:wrap;gap:10px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-sm ${adminState.matrixMode === 'exams' ? 'btn-primary' : ''}" data-mx-mode="exams">📝 Ma trận 5 Đề thi (15 bài)</button>
          <button type="button" class="btn btn-sm ${adminState.matrixMode === 'roadmap' ? 'btn-primary' : ''}" data-mx-mode="roadmap">🧭 Ma trận Lộ trình (12 Chương)</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input id="mxSearchInp" class="input" style="width:170px;" placeholder="Tìm học sinh..." value="${esc(adminState.matrixSearch)}" />
          <select id="mxGroupSel" class="select">
            <option value="ALL">Tất cả lớp</option>
            <option value="UNASSIGNED" ${adminState.matrixGroup === 'UNASSIGNED' ? 'selected' : ''}>Chưa phân lớp</option>
            ${groups.map(g => `<option value="${esc(g.id)}" ${adminState.matrixGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
          </select>
          ${adminState.matrixMode === 'exams' ? `
            <select id="mxExamSel" class="select">
              <option value="ALL" ${adminState.matrixExam === 'ALL' ? 'selected' : ''}>Tất cả 5 Đề (15 bài)</option>
              ${(ctx.state.exams || []).map(e => `<option value="${e.id}" ${adminState.matrixExam === e.id ? 'selected' : ''}>Đề ${e.num}</option>`).join('')}
            </select>` : ''}
          <button type="button" id="btnMxExport" class="btn btn-sm btn-soft">📥 Xuất CSV</button>
        </div>
      </div>
      ${matrixHtml}
    </div>
    ${difficultyHtml}
  `;

  host.querySelectorAll('[data-mx-mode]').forEach(b => {
    b.addEventListener('click', () => { adminState.matrixMode = b.dataset.mxMode; renderMatrixTab(host, students); });
  });
  $('mxSearchInp')?.addEventListener('input', (e) => {
    adminState.matrixSearch = e.target.value;
    renderMatrixTab(host, students);
    const el = $('mxSearchInp');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  $('mxGroupSel')?.addEventListener('change', (e) => { adminState.matrixGroup = e.target.value; renderMatrixTab(host, students); });
  $('mxExamSel')?.addEventListener('change', (e) => { adminState.matrixExam = e.target.value; renderMatrixTab(host, students); });
  $('btnMxExport')?.addEventListener('click', () => { csvExportFn(); ctx.showToast('📥 Đã xuất Ma trận điểm CSV!', 'ok', 1800); });
  host.querySelectorAll('[data-mx-inspect]').forEach(b => b.addEventListener('click', () => openStudentInspector(b.dataset.mxInspect)));
}

// ============================================================================
//  TAB 4: ADMIN GLOBAL SUBMISSIONS CONSOLE (RTDB PAGINATED · 0 FS READS!)
// ============================================================================
async function renderAdminSubmissionsTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;

  if (!adminState.subsLoaded) {
    host.innerHTML = `<div class="card" style="text-align:center;padding:30px;color:var(--text-muted);">⏳ Đang tải 25 bài nộp mới nhất từ RTDB (0 Firestore reads)...</div>`;
    await ensureAdminSubsLoaded(false);
    if (adminState.activeTab !== 'submissions') return;
  }

  const stuByUid = new Map(students.map(s => [s.uid, s]));
  const groups = Object.values(adminState.crmData?.groups || {}).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const uq = adminState.subsFilterUser.trim().toLowerCase();
  const pq = adminState.subsFilterProb.trim().toLowerCase();

  const filtered = adminState.subsItems.filter(s => {
    const isRm = s.kind === 'roadmap' || isRoadmapCode(s.probCode);
    if (adminState.subsFilterKind === 'exam' && isRm) return false;
    if (adminState.subsFilterKind === 'roadmap' && !isRm) return false;
    if (adminState.subsFilterVerdict !== 'ALL' && s.verdict !== adminState.subsFilterVerdict) return false;
    if (uq && !`${s.username} ${s.displayName}`.toLowerCase().includes(uq)) return false;
    if (pq && !`${s.probCode} ${s.examId}`.toLowerCase().includes(pq)) return false;
    if (adminState.subsFilterGroup !== 'ALL') {
      const stu = stuByUid.get(s.uid);
      const grp = stu?.classGroup || '';
      if (adminState.subsFilterGroup === 'UNASSIGNED' && grp) return false;
      if (adminState.subsFilterGroup !== 'UNASSIGNED' && grp !== adminState.subsFilterGroup) return false;
    }
    return true;
  });

  const acCnt = filtered.filter(x => x.verdict === 'AC').length;
  const acPct = filtered.length ? Math.round((acCnt / filtered.length) * 100) : 0;
  const avgCpu = filtered.length ? Math.round(filtered.reduce((s, x) => s + Number(x.maxCpuMs || 0), 0) / filtered.length) : 0;

  host.innerHTML = `
    <div class="card" style="padding:16px 18px;">
      <div class="card-hdr" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h2 class="card-title">📄 Giám sát Bài nộp Toàn lớp (RTDB Phân trang · 0 Firestore reads)</h2>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
            Đang lọc: <strong>${filtered.length}</strong>/${adminState.subsItems.length} lượt ·
            AC: <strong style="color:var(--success);">${acCnt} (${acPct}%)</strong> · CPU TB: <strong>${avgCpu}ms</strong> ·
            Xem code dùng Cache LRU (chỉ tốn 1 FS read lần đầu)
          </div>
        </div>
        <button type="button" id="btnAdmSubRefresh" class="btn btn-sm btn-soft">🔄 Tải mới nhất</button>
      </div>

      <div class="adm-filter-grid" style="margin-bottom:12px;">
        <input id="admSubUser" class="input" placeholder="Tìm học sinh..." value="${esc(adminState.subsFilterUser)}" />
        <select id="admSubGroup" class="select">
          <option value="ALL">Tất cả lớp</option>
          <option value="UNASSIGNED" ${adminState.subsFilterGroup === 'UNASSIGNED' ? 'selected' : ''}>Chưa phân lớp</option>
          ${groups.map(g => `<option value="${esc(g.id)}" ${adminState.subsFilterGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
        </select>
        <select id="admSubKind" class="select">
          <option value="ALL" ${adminState.subsFilterKind === 'ALL' ? 'selected' : ''}>Mọi nguồn</option>
          <option value="exam" ${adminState.subsFilterKind === 'exam' ? 'selected' : ''}>📝 5 Đề thi</option>
          <option value="roadmap" ${adminState.subsFilterKind === 'roadmap' ? 'selected' : ''}>🧭 Lộ trình</option>
        </select>
        <input id="admSubProb" class="input mono" placeholder="Mã bài (CHIA3, B01_01)" value="${esc(adminState.subsFilterProb)}" />
        <select id="admSubVerd" class="select">
          <option value="ALL">Mọi kết quả</option>
          ${['AC', 'WA', 'TLE', 'RTE', 'CE', 'MLE'].map(v => `<option value="${v}" ${adminState.subsFilterVerdict === v ? 'selected' : ''}>${v}</option>`).join('')}
        </select>
      </div>

      ${adminState.selectedSubIds.size > 0 ? `
        <div class="adm-bulk-bar" style="margin-bottom:10px;">
          <div>
            <strong>☑ Đã chọn ${adminState.selectedSubIds.size} bài nộp</strong>
            <button type="button" id="btnAdmSubClearSel" class="btn btn-sm" style="margin-left:8px;padding:2px 8px;">Bỏ chọn</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="btnAdmSubBulkZeroAi" class="btn btn-sm btn-success">🟢 Đặt AI = 0% đã chọn</button>
            <button type="button" id="btnAdmSubBulkDel" class="btn btn-sm btn-danger">🗑 Xóa &amp; Tính lại điểm BXH</button>
          </div>
        </div>` : ''}

      <div class="table-scroll-wrap">
        <table class="oj-table">
          <thead>
            <tr>
              <th class="tc" style="width:34px;"><input type="checkbox" id="admSubSelAll" ${filtered.length > 0 && filtered.every(x => adminState.selectedSubIds.has(x.id)) ? 'checked' : ''} /></th>
              <th>Học sinh</th><th>Bài</th><th class="tc">Kết quả</th><th class="tc">Điểm · Hệ số</th><th class="tc">⏱ Làm</th><th class="tc">🤖 AI %</th><th>Thời điểm</th><th class="tc">Quản trị</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length ? filtered.map(s => {
              const stu = stuByUid.get(s.uid);
              const sm = parseSubmissionScoreMode(s.scoreMode);
              const audit = adminState.aiAuditsMap.get(s.id);
              const aiCell = audit
                ? (() => {
                    const rm = getAiRiskMeta(audit.aiScore);
                    const revBadge = audit.reviewStatus === 'confirmed_ai' ? ' ⚠' : (audit.reviewStatus === 'cleared' ? ' ✓' : '');
                    return `<button type="button" class="ai-score-pill ${rm.cls}" data-adm-open-code="${esc(s.id)}" title="${esc(audit.topReasons || '')}">${rm.icon} ${audit.aiScore}%${revBadge}</button>`;
                  })()
                : `<button type="button" class="btn btn-sm" style="padding:1px 7px;font-size:11px;" data-adm-scan-ai="${esc(s.id)}" title="Quét phân tích tỉ lệ AI (từ mã nguồn lưu trữ)">🔍 Quét</button>`;
              return `
                <tr>
                  <td class="tc"><input type="checkbox" class="adm-sub-chk" data-sub-chk="${esc(s.id)}" ${adminState.selectedSubIds.has(s.id) ? 'checked' : ''} /></td>
                  <td>
                    <button type="button" class="adm-link-btn" data-sub-inspect-uid="${esc(s.uid)}">
                      <strong>${esc(s.displayName || s.username)}</strong>
                      <span class="mono" style="font-size:11px;color:var(--text-muted);">@${esc(s.username)}</span>
                    </button>
                    ${stu?.classGroupName ? `<div><span class="adm-group-pill" style="--grp-c:${esc(stu.classGroupColor)};font-size:10px;padding:1px 6px;">${esc(stu.classGroupName)}</span></div>` : ''}
                  </td>
                  <td class="mono">
                    <a href="#/problem/${s.probCode}" style="font-weight:800;">${esc(s.probCode)}</a>
                    <div style="font-size:11px;color:var(--text-muted);">${esc(s.examId)} · ${s.acTests}/${s.totalTests}</div>
                  </td>
                  <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
                  <td class="tc mono">
                    <strong>${Number(s.earnedPoints).toFixed(2)}/${Number(s.maxPoints).toFixed(0)}</strong>
                    ${sm.multiplier > 1 ? `<div><span class="cm-mult-pill ${sm.mode.badgeCls}">×${sm.multiplier}</span></div>` : ''}
                  </td>
                  <td class="tc mono" style="font-size:11.5px;">${formatSolveDuration(sm.solveSec)}</td>
                  <td class="tc">${aiCell}</td>
                  <td style="font-size:11.8px;color:var(--text-muted);">${fmtDateTime(s.createdAt)}</td>
                  <td class="tc">
                    <div style="display:flex;gap:4px;justify-content:center;flex-wrap:nowrap;">
                      <button type="button" class="btn btn-sm btn-soft" data-adm-open-code="${esc(s.id)}">👁 Code</button>
                      ${audit && Number(audit.aiScore || 0) > 0 ? `<button type="button" class="btn btn-sm" style="color:var(--success);" data-adm-zero-ai="${esc(s.id)}" title="Đặt AI = 0% (Duyệt sạch)">0%</button>` : ''}
                      <button type="button" class="btn btn-sm btn-danger" data-adm-del-sub="${esc(s.id)}" data-adm-del-uid="${esc(s.uid)}" title="Xóa bài nộp &amp; tính lại điểm BXH">🗑</button>
                    </div>
                  </td>
                </tr>`;
            }).join('') : `<tr><td colspan="9" class="tc" style="padding:24px;color:var(--text-muted);">Chưa có bài nộp nào phù hợp bộ lọc.</td></tr>`}
          </tbody>
        </table>
      </div>

      <div class="pagination-bar" style="margin-top:12px;">
        <span>Đã tải ${adminState.subsItems.length} lượt nộp từ RTDB (0 Firestore reads)</span>
        <button type="button" id="btnAdmLoadMoreSubs" class="btn btn-sm btn-soft" ${(!adminState.subsHasMore || adminState.subsLoading) ? 'disabled' : ''}>
          ${adminState.subsLoading ? '⏳ Đang tải thêm...' : adminState.subsHasMore ? '⬇ Tải thêm 25 lượt cũ hơn' : 'Đã hết lịch sử'}
        </button>
      </div>
    </div>
  `;

  $('admSubUser')?.addEventListener('input', (e) => {
    adminState.subsFilterUser = e.target.value;
    renderAdminSubmissionsTab(host, students);
    const el = $('admSubUser');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  $('admSubGroup')?.addEventListener('change', (e) => { adminState.subsFilterGroup = e.target.value; renderAdminSubmissionsTab(host, students); });
  $('admSubKind')?.addEventListener('change', (e) => { adminState.subsFilterKind = e.target.value; renderAdminSubmissionsTab(host, students); });
  $('admSubProb')?.addEventListener('input', (e) => {
    adminState.subsFilterProb = e.target.value;
    renderAdminSubmissionsTab(host, students);
    const el = $('admSubProb');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  $('admSubVerd')?.addEventListener('change', (e) => { adminState.subsFilterVerdict = e.target.value; renderAdminSubmissionsTab(host, students); });

  $('btnAdmSubRefresh')?.addEventListener('click', async () => {
    await ensureAdminSubsLoaded(true);
    ctx.showToast('🔄 Đã làm mới bài nộp mới nhất (0 FS reads)!', 'ok', 1800);
    renderAdminSubmissionsTab(host, students);
  });

  $('btnAdmLoadMoreSubs')?.addEventListener('click', async () => {
    if (!adminState.subsItems.length || adminState.subsLoading) return;
    adminState.subsLoading = true;
    renderAdminSubmissionsTab(host, students);
    try {
      const oldest = adminState.subsItems[adminState.subsItems.length - 1];
      const { items, hasMore } = await fetchOlderSubmissions(oldest.ts, oldest.id, 25);
      const seen = new Set(adminState.subsItems.map(x => x.id));
      for (const it of items) if (!seen.has(it.id)) adminState.subsItems.push(it);
      adminState.subsHasMore = hasMore && items.length > 0;
    } finally {
      adminState.subsLoading = false;
      renderAdminSubmissionsTab(host, students);
    }
  });

  host.querySelectorAll('[data-sub-inspect-uid]').forEach(b => b.addEventListener('click', () => openStudentInspector(b.dataset.subInspectUid)));
  host.querySelectorAll('[data-adm-open-code]').forEach(b => {
    b.addEventListener('click', () => {
      const subMeta = adminState.subsItems.find(x => x.id === b.dataset.admOpenCode);
      if (subMeta) ctx.openSubmissionDetailModal(subMeta);
    });
  });
  host.querySelectorAll('[data-adm-scan-ai]').forEach(b => {
    b.addEventListener('click', async () => {
      const subMeta = adminState.subsItems.find(x => x.id === b.dataset.admScanAi);
      if (!subMeta) return;
      b.disabled = true;
      b.textContent = '⏳';
      const saved = await scanSingleSubmissionRetroactively(subMeta, ctx);
      if (saved) renderAdminSubmissionsTab(host, students);
      else { b.disabled = false; b.textContent = '🔍 Quét'; }
    });
  });
  $('admSubSelAll')?.addEventListener('change', (e) => {
    if (e.target.checked) filtered.forEach(s => adminState.selectedSubIds.add(s.id));
    else filtered.forEach(s => adminState.selectedSubIds.delete(s.id));
    renderAdminSubmissionsTab(host, students);
  });
  host.querySelectorAll('.adm-sub-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      if (chk.checked) adminState.selectedSubIds.add(chk.dataset.subChk);
      else adminState.selectedSubIds.delete(chk.dataset.subChk);
      renderAdminSubmissionsTab(host, students);
    });
  });
  $('btnAdmSubClearSel')?.addEventListener('click', () => { adminState.selectedSubIds.clear(); renderAdminSubmissionsTab(host, students); });
  $('btnAdmSubBulkZeroAi')?.addEventListener('click', async () => {
    const ids = Array.from(adminState.selectedSubIds);
    const cnt = await adminBulkZeroAiAudits(ids, 'Giáo viên duyệt sạch hàng loạt (AI = 0%)');
    for (const sid of ids) {
      const a = adminState.aiAuditsMap.get(sid);
      if (a) { a.aiScore = 0; a.staticScore = 0; a.behaviorScore = 0; a.riskLevel = 'clean'; a.reviewStatus = 'cleared'; }
    }
    adminState.selectedSubIds.clear();
    ctx.showToast(`🟢 Đã đặt AI = 0% cho ${cnt} bài nộp!`, 'ok', 2200);
    renderAdminShell();
  });
  $('btnAdmSubBulkDel')?.addEventListener('click', async () => {
    const targets = adminState.subsItems.filter(s => adminState.selectedSubIds.has(s.id));
    if (!targets.length) return;
    if (!confirm(`⚠ Xóa ${targets.length} bài nộp đã chọn và tự động tính lại điểm BXH cho học sinh liên quan?`)) return;
    const res = await adminDeleteSubmissionsAndRecalculateMulti(targets, buildProbMaxPointsMap(ctx));
    const delSet = new Set(targets.map(t => t.id));
    adminState.subsItems = adminState.subsItems.filter(x => !delSet.has(x.id));
    adminState.selectedSubIds.clear();
    ctx.showToast(`🗑 Đã xóa ${res.deletedCount} bài nộp & tính lại BXH cho ${res.affectedUsers} học sinh!`, 'ok', 2800);
    renderAdminShell();
  });
  host.querySelectorAll('[data-adm-zero-ai]').forEach(b => {
    b.addEventListener('click', async () => {
      const sid = b.dataset.admZeroAi;
      await adminZeroAiAudit(sid, 'Giáo viên duyệt sạch (AI = 0%)');
      const a = adminState.aiAuditsMap.get(sid);
      if (a) { a.aiScore = 0; a.staticScore = 0; a.behaviorScore = 0; a.riskLevel = 'clean'; a.reviewStatus = 'cleared'; }
      ctx.showToast(`🟢 Đã đặt AI = 0% cho ${sid}!`, 'ok', 1800);
      renderAdminSubmissionsTab(host, students);
    });
  });
  host.querySelectorAll('[data-adm-del-sub]').forEach(b => {
    b.addEventListener('click', async () => {
      const subId = b.dataset.admDelSub;
      const uid = b.dataset.admDelUid || '';
      if (!confirm(`Xóa bài nộp ${subId} và tự động tính lại điểm BXH của học sinh?`)) return;
      b.disabled = true;
      try {
        if (uid) await adminRevokeSubmissionsAndRecalculate(uid, [subId], buildProbMaxPointsMap(ctx));
        else await adminDeleteSubmission(subId);
        adminState.subsItems = adminState.subsItems.filter(x => x.id !== subId);
        ctx.showToast(`🗑 Đã xóa bài nộp ${subId} & cập nhật BXH!`, 'info', 2000);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi xóa bài nộp: ' + err.message, 'warn', 2600);
        b.disabled = false;
      }
    });
  });
}

// ============================================================================
//  TAB 5: EDITORIAL LOCKS, SECRET KEY (CACHED!) & CLASS/GROUP MANAGER
// ============================================================================
async function renderLocksAndGroupsTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;

  if (!adminState.secretLoaded) {
    host.innerHTML = `<div class="card" style="text-align:center;padding:30px;color:var(--text-muted);">⏳ Đang tải cấu hình khóa bảo mật (tối đa 1 Firestore read · lưu cache 30 phút)...</div>`;
    await ensureSecretKeyLoaded(false);
    if (adminState.activeTab !== 'locks') return;
  }

  const locks = ctx.state.locks || { globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: {} };
  const unlockedMap = { ...(locks.unlockedProblems || {}) };
  const groups = Object.values(adminState.crmData?.groups || {}).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const editGrp = adminState.editingGroupId ? adminState.crmData?.groups?.[adminState.editingGroupId] : null;
  const selectedColor = editGrp?.color || GROUP_COLORS[0];

  host.innerHTML = `
    <div class="adm-grid-2">
      <!-- LEFT: GLOBAL LOCKS & SECRET KEY -->
      <div class="card" style="margin-bottom:0;">
        <div class="card-hdr">
          <h2 class="card-title">🔐 Cấu hình Khóa Đáp án (Cập nhật tức thì · 0 FS reads)</h2>
          <div style="display:flex;gap:6px;">
            <button type="button" id="btnAdminLockAll" class="btn btn-sm btn-danger">🔒 Khóa hết</button>
            <button type="button" id="btnAdminUnlockAll" class="btn btn-sm btn-success">🔓 Mở hết</button>
          </div>
        </div>

        <div class="toggle-row">
          <div>
            <strong>Mở khóa toàn bộ hệ thống (Global Unlock)</strong>
            <div style="font-size:12px;color:var(--text-muted);">Mọi tài khoản đã đăng nhập đều xem được đáp án cả 15 bài.</div>
          </div>
          <button type="button" id="btnToggleGlobal" class="btn btn-sm ${locks.globalUnlockAll ? 'btn-success' : ''}">${locks.globalUnlockAll ? 'ĐANG BẬT' : 'ĐANG TẮT'}</button>
        </div>

        <div class="toggle-row">
          <div>
            <strong>Tự động mở khóa Đáp án khi đạt AC 100%</strong>
            <div style="font-size:12px;color:var(--text-muted);">Học sinh giải đúng 100% bài nào thì tự xem được lời giải bài đó.</div>
          </div>
          <button type="button" id="btnToggleAutoAC" class="btn btn-sm ${locks.autoUnlockOnAC ? 'btn-success' : ''}">${locks.autoUnlockOnAC ? 'ĐANG BẬT' : 'ĐANG TẮT'}</button>
        </div>

        <div class="toggle-row" style="flex-wrap:wrap;gap:10px;border-bottom:none;">
          <div>
            <strong>Mã mở khóa lớp học (<code class="inline">config/secrets</code>)</strong>
            <div style="font-size:12px;color:var(--text-muted);">Tối thiểu 6 ký tự (hoặc để trống để tắt). Đã lưu cache 30 phút.</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <input id="adminSecretKeyInput" class="input mono" type="${adminState.secretVisible ? 'text' : 'password'}" style="width:185px;" value="${esc(adminState.secretKey)}" placeholder="Tối thiểu 6 ký tự" />
            <button type="button" id="btnToggleSecretVis" class="btn btn-sm" title="Hiện / Ẩn mã">${adminState.secretVisible ? '🙈' : '👁'}</button>
            <button type="button" id="btnGenStrongKey" class="btn btn-sm" title="Sinh mã mạnh ngẫu nhiên">🎲</button>
            <button type="button" id="btnSaveSecretKey" class="btn btn-primary btn-sm">Lưu Mã</button>
          </div>
        </div>
        <div id="adminLockMsg"></div>
      </div>

      <!-- RIGHT: CLASS / GROUP MANAGER -->
      <div class="card" style="margin-bottom:0;">
        <div class="card-hdr">
          <h2 class="card-title">🏷 Quản lý Lớp / Nhóm Học sinh (${groups.length})</h2>
        </div>
        <form id="admGroupForm" style="display:flex;flex-direction:column;gap:9px;margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid var(--border);">
          <div style="display:grid;grid-template-columns:1fr auto;gap:8px;">
            <input id="grpNameInp" class="input" maxlength="48" placeholder="Tên lớp/nhóm (vd: Đội tuyển Tin 12)" value="${esc(editGrp?.name || '')}" required />
            <div style="display:flex;gap:5px;align-items:center;">
              ${GROUP_COLORS.map(c => `<button type="button" class="adm-grp-swatch ${selectedColor === c ? 'active' : ''}" data-grp-color="${c}" style="background:${c};"></button>`).join('')}
              <input type="hidden" id="grpColorVal" value="${esc(selectedColor)}" />
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <input id="grpDescInp" class="input" maxlength="160" placeholder="Mô tả mục tiêu lớp (tùy chọn)..." value="${esc(editGrp?.description || '')}" style="flex:1;" />
            <button type="submit" class="btn btn-primary btn-sm">${editGrp ? '💾 Cập nhật' : '+ Tạo lớp'}</button>
            ${editGrp ? `<button type="button" id="btnCancelEditGrp" class="btn btn-sm">Hủy</button>` : ''}
          </div>
        </form>

        <div class="adm-group-list">
          ${groups.length ? groups.map(g => {
            const count = students.filter(s => s.classGroup === g.id).length;
            return `
              <div class="adm-group-item">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span class="adm-group-pill" style="--grp-c:${esc(g.color)};">${esc(g.name)}</span>
                    <span class="mono" style="font-size:12px;color:var(--text-muted);">${count} học sinh</span>
                  </div>
                  ${g.description ? `<div style="font-size:12px;color:var(--text-muted);margin-top:3px;">${esc(g.description)}</div>` : ''}
                </div>
                <div style="display:flex;gap:5px;">
                  <button type="button" class="btn btn-sm btn-soft" data-view-grp="${esc(g.id)}">👥 Xem</button>
                  <button type="button" class="btn btn-sm" data-edit-grp="${esc(g.id)}">✏</button>
                  <button type="button" class="btn btn-sm btn-danger" data-del-grp="${esc(g.id)}">🗑</button>
                </div>
              </div>`;
          }).join('') : `<p style="color:var(--text-muted);font-size:13px;margin:0;">Chưa tạo Lớp/Nhóm nào. Tạo lớp để phân loại và lọc học sinh siêu nhanh!</p>`}
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:16px;">
      <div class="card-hdr">
        <h2 class="card-title">📋 Mở / Khóa Đáp án từng Đề &amp; từng Bài (15 bài Đề thi)</h2>
      </div>
      <div class="adm-exam-lock-grid">
        ${(ctx.state.exams || []).map(ex => {
          const allOpen = ex.problems.every(p => unlockedMap[p.code]);
          return `
            <div class="adm-exam-lock-card">
              <div class="adm-exam-lock-hdr">
                <strong>Đề ${ex.num} · ${esc(ex.title || ex.id)}</strong>
                <button type="button" class="btn btn-sm ${allOpen ? 'btn-danger' : 'btn-success'}" data-toggle-exam-lock="${ex.id}" data-target-open="${allOpen ? '0' : '1'}">
                  ${allOpen ? '🔒 Khóa cả Đề' : '🔓 Mở cả Đề'}
                </button>
              </div>
              <div class="adm-exam-lock-rows">
                ${ex.problems.map(p => {
                  const isOpen = Boolean(unlockedMap[p.code]);
                  return `
                    <div class="adm-exam-lock-row">
                      <div>
                        <span class="mono" style="font-weight:800;">${p.code}</span>
                        <span style="font-size:12.5px;color:var(--text-muted);margin-left:6px;">${esc(p.name)}</span>
                      </div>
                      <button type="button" class="btn btn-sm ${isOpen ? 'btn-success' : ''}" data-toggle-prob-lock="${p.code}">
                        ${isOpen ? '🔓 Đang mở' : '🔒 Đang khóa'}
                      </button>
                    </div>`;
                }).join('')}
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>
  `;

  const saveLocksInPlace = async (nextLocks, msg) => {
    ctx.state.locks = nextLocks;
    await adminSaveLocks(nextLocks);
    ctx.showToast(msg, 'ok', 1800);
    renderLocksAndGroupsTab(host, students);
  };

  $('btnToggleGlobal')?.addEventListener('click', () =>
    saveLocksInPlace({ ...locks, globalUnlockAll: !locks.globalUnlockAll }, '✅ Đã cập nhật Global Unlock (0 FS reads)!')
  );
  $('btnToggleAutoAC')?.addEventListener('click', () =>
    saveLocksInPlace({ ...locks, autoUnlockOnAC: !locks.autoUnlockOnAC }, '✅ Đã cập nhật Tự mở khóa khi AC!')
  );
  $('btnAdminLockAll')?.addEventListener('click', () => {
    const m = {};
    for (const c of Object.keys(OFFICIAL_EXAM_MAX_POINTS)) m[c] = false;
    saveLocksInPlace({ globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: m }, '🔒 Đã KHÓA toàn bộ 15 đáp án!');
  });
  $('btnAdminUnlockAll')?.addEventListener('click', () => {
    const m = {};
    for (const c of Object.keys(OFFICIAL_EXAM_MAX_POINTS)) m[c] = true;
    saveLocksInPlace({ ...locks, globalUnlockAll: true, unlockedProblems: m }, '🔓 Đã MỞ KHÓA toàn bộ 15 đáp án!');
  });

  $('btnToggleSecretVis')?.addEventListener('click', () => {
    adminState.secretVisible = !adminState.secretVisible;
    renderLocksAndGroupsTab(host, students);
  });
  $('btnGenStrongKey')?.addEventListener('click', () => {
    adminState.secretVisible = true;
    const val = ctx.generateStrongSecretKey();
    adminState.secretKey = val;
    renderLocksAndGroupsTab(host, students);
    ctx.showToast('🎲 Đã sinh mã mạnh — bấm "Lưu Mã" để áp dụng!', 'info', 2200);
  });
  $('btnSaveSecretKey')?.addEventListener('click', async () => {
    const val = $('adminSecretKeyInput')?.value || '';
    try {
      await adminSaveSecretKey(val);
      adminState.secretKey = val.trim();
      ctx.showToast('💾 Đã lưu Mã mở khóa bí mật lên Firestore!', 'ok', 2200);
    } catch (err) {
      ctx.showToast('⚠ ' + err.message, 'warn', 3000);
    }
  });

  host.querySelectorAll('[data-toggle-prob-lock]').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.toggleProbLock;
      const m = { ...unlockedMap, [code]: !unlockedMap[code] };
      saveLocksInPlace({ ...locks, unlockedProblems: m }, m[code] ? `🔓 Đã mở đáp án ${code}` : `🔒 Đã khóa đáp án ${code}`);
    });
  });

  host.querySelectorAll('[data-toggle-exam-lock]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = (ctx.state.exams || []).find(e => e.id === btn.dataset.toggleExamLock);
      if (!ex) return;
      const target = btn.dataset.targetOpen === '1';
      const m = { ...unlockedMap };
      for (const p of ex.problems) m[p.code] = target;
      saveLocksInPlace({ ...locks, unlockedProblems: m }, target ? `🔓 Đã mở cả Đề ${ex.num}` : `🔒 Đã khóa cả Đề ${ex.num}`);
    });
  });

  // Group manager handlers
  host.querySelectorAll('[data-grp-color]').forEach(sw => {
    sw.addEventListener('click', () => {
      host.querySelectorAll('[data-grp-color]').forEach(x => x.classList.remove('active'));
      sw.classList.add('active');
      if ($('grpColorVal')) $('grpColorVal').value = sw.dataset.grpColor;
    });
  });
  $('btnCancelEditGrp')?.addEventListener('click', () => {
    adminState.editingGroupId = null;
    renderLocksAndGroupsTab(host, students);
  });
  $('admGroupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await adminSaveCrmGroup({
        id: adminState.editingGroupId || undefined,
        name: $('grpNameInp').value,
        color: $('grpColorVal').value,
        description: $('grpDescInp').value,
      });
      adminState.editingGroupId = null;
      ctx.showToast('✅ Đã lưu Lớp/Nhóm (0 Firestore reads)!', 'ok', 2000);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ ' + err.message, 'warn', 2600);
    }
  });
  host.querySelectorAll('[data-view-grp]').forEach(b => {
    b.addEventListener('click', () => {
      adminState.activeTab = 'students';
      adminState.stuGroup = b.dataset.viewGrp;
      adminState.stuPage = 1;
      renderAdminShell();
    });
  });
  host.querySelectorAll('[data-edit-grp]').forEach(b => {
    b.addEventListener('click', () => {
      adminState.editingGroupId = b.dataset.editGrp;
      renderLocksAndGroupsTab(host, students);
    });
  });
  host.querySelectorAll('[data-del-grp]').forEach(b => {
    b.addEventListener('click', async () => {
      const gid = b.dataset.delGrp;
      const g = adminState.crmData?.groups?.[gid];
      if (!confirm(`Xóa lớp "${g?.name || gid}"? (Học sinh thuộc lớp sẽ chuyển về Chưa phân lớp)`)) return;
      await adminDeleteCrmGroup(gid);
      if (adminState.editingGroupId === gid) adminState.editingGroupId = null;
      ctx.showToast('🗑 Đã xóa lớp/nhóm!', 'info', 1800);
      renderAdminShell();
    });
  });
}

// ============================================================================
//  TAB 6: FIRESTORE QUOTA MONITOR, CACHE AUDIT & 1-CLICK RECONCILIATION
// ============================================================================
function renderQuotaAndCacheTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;
  const q = getQuotaStats();
  const inv = getCacheInventory();
  const audit = getFirestoreAuditLog();
  const pctQuota = Math.min(100, (q.firestoreReads / 50000) * 100);
  const totalPotential = q.firestoreReads + q.estimatedReadsSaved;
  const savingsPct = totalPotential > 0 ? Math.round((q.estimatedReadsSaved / totalPotential) * 100) : 100;

  host.innerHTML = `
    <div class="stat-grid" style="margin-bottom:16px;">
      <div class="stat-card">
        <div class="stat-label">🔥 Firestore Reads phiên này</div>
        <div class="stat-value" style="color:var(--primary);">${q.firestoreReads}</div>
        <div class="progress-bar" style="height:5px;margin:5px 0;"><div class="progress-fill" style="width:${pctQuota}%;"></div></div>
        <div class="stat-sub">Hạn mức Free Spark: 50,000/ngày (${pctQuota.toFixed(3)}%)</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">💰 Ước tính Reads ĐÃ TIẾT KIỆM</div>
        <div class="stat-value" style="color:var(--success);">~${q.estimatedReadsSaved}</div>
        <div class="stat-sub">Tiết kiệm ~${savingsPct}% nhờ RTDB + Cache đa tầng</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">✍ Firestore Writes phiên này</div>
        <div class="stat-value">${q.firestoreWrites}</div>
        <div class="stat-sub">Hạn mức Free Spark: 20,000/ngày</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">⚡ RTDB Ops &amp; Cache Hits</div>
        <div class="stat-value" style="color:var(--warn);">${q.rtdbOps} / ${q.cacheHits}</div>
        <div class="stat-sub">0 Firestore reads cho toàn bộ danh sách</div>
      </div>
    </div>

    <div class="adm-grid-2">
      <!-- Firestore <-> RTDB Sync & Smart Count -->
      <div class="card">
        <div class="card-hdr"><h2 class="card-title">🔄 Đồng bộ Firestore ↔ RTDB (Siêu tiết kiệm Read)</h2></div>
        <p style="font-size:12.8px;color:var(--text-muted);margin-top:0;line-height:1.6;">
          Hệ thống <strong>KHÔNG tự động quét</strong> collection <code class="inline">users</code> trên Firestore khi mở trang Admin.
          Mọi thao tác duyệt danh sách, tìm kiếm, chấm ma trận, bật/tắt khóa đáp án đều tốn <strong>0 Firestore reads</strong>.
        </p>

        <div class="adm-kv-list" style="margin-bottom:12px;">
          <div><span>Số tài khoản đang có trong RTDB/CRM:</span><strong class="mono">${students.length}</strong></div>
          <div>
            <span>Số tài khoản gốc trên Firestore:</span>
            <strong class="mono">${adminState.fsExactCount !== null ? adminState.fsExactCount : (adminState.crmData?.meta?.lastFirestoreUserCount ? `~${adminState.crmData.meta.lastFirestoreUserCount} (lần sync cuối)` : 'Chưa kiểm tra')}</strong>
          </div>
          <div><span>Lần đồng bộ Mirror gần nhất:</span><span>${inv.adminCrm.lastFirestoreSyncAt ? fmtDateTime(inv.adminCrm.lastFirestoreSyncAt) : 'Chưa đồng bộ'}</span></div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button type="button" id="btnCheckFsCount" class="btn btn-sm btn-soft" title="Dùng Aggregation Query getCountFromServer: chỉ tốn 1 read cho mỗi 1,000 user!">
            🔢 Đếm tài khoản Firestore (chỉ 1 read)
          </button>
          <button type="button" id="btnFullFsSync" class="btn btn-sm btn-primary" title="Đọc collection users 1 lần và lưu bản sao sang RTDB /admin_crm để các phiên sau tốn 0 reads">
            🔄 Đồng bộ toàn bộ Firestore → RTDB (~${Math.max(1, adminState.fsExactCount ?? students.length)} reads)
          </button>
        </div>

        <div style="padding-top:10px;border-top:1px solid var(--border);display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" id="btnBackupCrmJson" class="btn btn-sm btn-soft">📥 Sao lưu CRM JSON</button>
          <label class="btn btn-sm" style="cursor:pointer;margin:0;">
            📤 Khôi phục CRM JSON
            <input type="file" id="inpRestoreCrmJson" accept=".json,application/json" style="display:none;" />
          </label>
        </div>
      </div>

      <!-- Cache Inventory -->
      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">🗄 Kiểm kê 7 Tầng Bộ nhớ đệm (Cache)</h2>
          <div style="display:flex;gap:6px;">
            <button type="button" id="btnClearSessionCache" class="btn btn-sm">🧹 Xóa Cache phiên</button>
            <button type="button" id="btnClearAllCache" class="btn btn-sm btn-danger">🗑 Xóa cả LRU Code</button>
          </div>
        </div>

        <div class="table-scroll-wrap">
          <table class="oj-table" style="font-size:12.5px;">
            <thead><tr><th>Tầng Cache</th><th class="tc">Mục lưu</th><th class="tc">Cập nhật</th><th class="tc">Loại</th></tr></thead>
            <tbody>
              <tr><td>Danh sách HS (RTDB Leaderboard)</td><td class="tc mono">${inv.rtdbRoster.count}</td><td class="tc">${fmtCacheAge(inv.rtdbRoster.ts)}</td><td class="tc"><span class="tag-chip">RAM · 5m</span></td></tr>
              <tr><td>Hồ sơ đầy đủ (RTDB Profiles)</td><td class="tc mono">${inv.rtdbProfiles.count}${inv.rtdbProfiles.fullLoaded ? ' (đủ)' : ' (lazy)'}</td><td class="tc">${fmtCacheAge(inv.rtdbProfiles.ts)}</td><td class="tc"><span class="tag-chip">RAM · 5m</span></td></tr>
              <tr><td>Admin CRM (Nhóm + Ghi chú)</td><td class="tc mono">${inv.adminCrm.groupsCount} lớp · ${inv.adminCrm.studentsCount} HS</td><td class="tc">${fmtCacheAge(inv.adminCrm.ts)}</td><td class="tc"><span class="tag-chip">${inv.adminCrm.mode.toUpperCase()}</span></td></tr>
              <tr><td>Đồng bộ Firestore Users</td><td class="tc mono">${inv.firestoreUsers.count}</td><td class="tc">${fmtCacheAge(inv.firestoreUsers.ts)}</td><td class="tc"><span class="tag-chip">Session · 30m</span></td></tr>
              <tr><td>Mã mở khóa bí mật (Secrets)</td><td class="tc mono">${inv.secretKey.cached ? 'Đã cache' : 'Chưa tải'}</td><td class="tc">${fmtCacheAge(inv.secretKey.ts)}</td><td class="tc"><span class="tag-chip">Session · 30m</span></td></tr>
              <tr><td>Mã nguồn bài nộp (Code LRU)</td><td class="tc mono">${inv.subCodeLru.diskCount} / ${inv.subCodeLru.maxCount}</td><td class="tc">Vĩnh viễn</td><td class="tc"><span class="tag-chip">Disk LRU</span></td></tr>
              <tr><td>Đáp án bài tập (Editorials)</td><td class="tc mono">${inv.editorials.sessionCount}</td><td class="tc">Phiên</td><td class="tc"><span class="tag-chip">Session</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="adm-grid-2">
      <!-- Collection Read Breakdown -->
      <div class="card">
        <div class="card-hdr"><h2 class="card-title">📊 Phân bổ Firestore Reads theo Collection</h2></div>
        ${Object.entries(q.readsByCollection).map(([col, cnt]) => {
          const pct = q.firestoreReads > 0 ? Math.round((cnt / q.firestoreReads) * 100) : 0;
          return `
            <div class="chapter-mastery-row">
              <div class="chapter-mastery-top">
                <span class="mono" style="font-weight:700;">${esc(col)}</span>
                <span class="mono">${cnt} reads (${pct}%)</span>
              </div>
              <div class="progress-bar" style="height:6px;margin-top:3px;"><div class="progress-fill" style="width:${pct}%;"></div></div>
            </div>`;
        }).join('')}
      </div>

      <!-- Live Firestore Audit Log -->
      <div class="card">
        <div class="card-hdr"><h2 class="card-title">📜 Nhật ký Truy vấn Firestore phiên này (${audit.length})</h2></div>
        <div class="adm-audit-log">
          ${audit.length ? audit.map(a => `
            <div class="adm-audit-row">
              <span class="badge ${a.op === 'read' ? 'badge-TLE' : 'badge-AC'}" style="min-width:52px;text-align:center;">${a.op === 'read' ? `R:${a.count}` : `W:${a.count}`}</span>
              <span class="mono" style="font-weight:700;">${esc(a.col)}</span>
              <span style="flex:1;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(a.detail)}</span>
              <span class="mono" style="font-size:11px;color:var(--text-muted);">${new Date(a.ts).toLocaleTimeString('vi-VN')}</span>
            </div>`).join('') : `<div style="padding:18px;text-align:center;color:var(--success);font-weight:700;">✨ Chưa phát sinh truy vấn Firestore nào trong phiên này!</div>`}
        </div>
      </div>
    </div>
  `;

  $('btnCheckFsCount')?.addEventListener('click', async () => {
    const btn = $('btnCheckFsCount');
    btn.disabled = true;
    try {
      const cnt = await adminGetFirestoreUserCount();
      adminState.fsExactCount = cnt;
      const diff = cnt - students.length;
      ctx.showToast(
        diff > 0
          ? `🔢 Firestore có ${cnt} tài khoản (chênh +${diff} tài khoản cũ chưa lên RTDB) — chỉ tốn 1 read!`
          : `🔢 Firestore có đúng ${cnt} tài khoản (khớp RTDB) — chỉ tốn 1 read!`,
        'ok',
        3200
      );
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi đếm Firestore: ' + err.message, 'warn', 2800);
      btn.disabled = false;
    }
  });

  $('btnFullFsSync')?.addEventListener('click', async () => {
    const btn = $('btnFullFsSync');
    btn.disabled = true;
    btn.textContent = '⏳ Đang đồng bộ...';
    try {
      const { users } = await adminSyncFirestoreUsersToCrm();
      adminState.fsUsersMap = new Map(users.map(u => [u.uid, u]));
      adminState.fsUsersSyncedAt = Date.now();
      adminState.fsExactCount = users.length;
      ctx.showToast(`✅ Đã đồng bộ ${users.length} tài khoản Firestore → RTDB! Các lần mở sau tốn 0 reads.`, 'ok', 3200);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi đồng bộ: ' + err.message, 'warn', 3000);
      btn.disabled = false;
    }
  });

  $('btnBackupCrmJson')?.addEventListener('click', async () => {
    const data = await adminExportCrmBackup();
    downloadFile(`HSGOJ_AdminCRM_Backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json');
    ctx.showToast('📥 Đã xuất tệp sao lưu Admin CRM!', 'ok', 2000);
  });

  $('inpRestoreCrmJson')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await adminImportCrmBackup(parsed);
      ctx.showToast(`📤 Đã khôi phục ${res.groupsCount} lớp & ${res.studentsCount} ghi chú học sinh!`, 'ok', 2600);
      renderAdminShell();
    } catch (err) {
      ctx.showToast('⚠ Lỗi khôi phục JSON: ' + err.message, 'warn', 3000);
    }
  });

  $('btnClearSessionCache')?.addEventListener('click', async () => {
    clearClientCaches({ includeSubCodeLru: false });
    adminState.initialized = false;
    adminState.profilesMap = null;
    adminState.secretLoaded = false;
    adminState.subsLoaded = false;
    adminState.fsUsersMap.clear();
    await ensureBaseDataLoaded(true);
    ctx.showToast('🧹 Đã làm sạch Cache phiên (vẫn giữ Cache Code LRU trên đĩa)!', 'info', 2200);
    renderAdminShell();
  });

  $('btnClearAllCache')?.addEventListener('click', async () => {
    if (!confirm('Xóa toàn bộ Cache phiên và cả Cache mã nguồn LRU trên trình duyệt này?')) return;
    clearClientCaches({ includeSubCodeLru: true });
    adminState.initialized = false;
    adminState.profilesMap = null;
    adminState.secretLoaded = false;
    adminState.subsLoaded = false;
    adminState.fsUsersMap.clear();
    await ensureBaseDataLoaded(true);
    ctx.showToast('🗑 Đã xóa toàn bộ Cache cục bộ!', 'info', 2200);
    renderAdminShell();
  });
}

// ============================================================================
//  FORENSIC ANTI-HACK & REAL C++17 RE-JUDGE AUDITOR (Tampermonkey / Ghost Scores / Bots)
// ============================================================================
function buildProbMaxPointsMap(ctx) {
  const map = { ...OFFICIAL_EXAM_MAX_POINTS };
  const chapters = ctx?.state?.roadmapData?.chapters || ctx?.state?.roadmapIndex?.chapters || [];
  for (const ch of chapters) {
    for (const les of ch.lessons || []) {
      for (const p of les.problems || []) {
        if (p?.code) map[p.code] = Number(p.points || 20);
      }
    }
  }
  return map;
}

async function runFullForensicIntegrityScan(students, ctx) {
  const [profilesMap, allSubs, auditRes] = await Promise.all([
    adminFetchAllPublicProfiles(true),
    adminFetchAllSubmissionsSnapshot(),
    adminFetchAiAudits(400, true).catch(() => ({ map: adminState.aiAuditsMap, mode: adminState.aiAuditsMode })),
  ]);
  adminState.profilesMap = profilesMap;
  adminState.aiAuditsMap = auditRes.map;
  adminState.aiAuditsMode = auditRes.mode;

  const probMaxMap = buildProbMaxPointsMap(ctx);
  const subsByUid = new Map();
  for (const s of allSubs) {
    if (!subsByUid.has(s.uid)) subsByUid.set(s.uid, []);
    subsByUid.get(s.uid).push(s);
  }

  const tamperAlertsByUid = new Map();
  for (const a of adminState.aiAuditsMap.values()) {
    const isTamper = String(a.subId || '').startsWith('TMP_') ||
      String(a.topReasons || '').includes('[ANTI-TAMPER]') ||
      (Array.isArray(a.signals) && a.signals.some(sg => sg.category === 'tamper'));
    if (isTamper) {
      if (!tamperAlertsByUid.has(a.uid)) tamperAlertsByUid.set(a.uid, []);
      tamperAlertsByUid.get(a.uid).push(a);
    }
  }

  const lbByUid = new Map(adminState.rosterRaw.map(r => [r.uid, r]));
  const allUids = Array.from(new Set([...profilesMap.keys(), ...lbByUid.keys(), ...students.map(s => s.uid)]));
  const rows = [];

  for (const uid of allUids) {
    const prof = profilesMap.get(uid) || {};
    const lb = lbByUid.get(uid) || {};
    const usubs = (subsByUid.get(uid) || []).slice().sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0));
    const subProbBest = new Map();
    const tinyAcSubs = [];

    for (const s of usubs) {
      const pc = String(s.probCode || '');
      const ep = Number(s.earnedPoints || 0);
      subProbBest.set(pc, Math.max(subProbBest.get(pc) || 0, ep));
      if (s.verdict === 'AC' && Number(s.codeLen || 0) > 0 && Number(s.codeLen) < 35) {
        tinyAcSubs.push(s);
      }
    }

    const flags = [];
    let severity = 0; // 0 clean, 1 warn, 2 critical

    // 1. Tampermonkey / Anti-Tamper critical alerts
    const tAlerts = tamperAlertsByUid.get(uid) || [];
    if (tAlerts.length > 0) {
      severity = 2;
      flags.push(`🚨 ${tAlerts.length} cảnh báo Anti-Tamper/Tampermonkey (${tAlerts[0].probCode}: ${String(tAlerts[0].topReasons || '').slice(0, 70)})`);
    }

    // 2. Ghost scores ("Ko mã nguồn luôn" / direct profile score writes without matching submissions!)
    const ghostProbs = [];
    const overCapProbs = [];
    for (const [pc, sc] of Object.entries(prof.roadmapScores || {})) {
      const val = Number(sc || 0);
      const trueCap = Number(probMaxMap[pc] || 100);
      if (val > trueCap + 0.05) overCapProbs.push(`${pc}(${val}>${trueCap})`);
      if (val > 0 && (!subProbBest.has(pc) || val > (subProbBest.get(pc) || 0) + 0.2)) {
        ghostProbs.push(`${pc}(${val}đ)`);
      }
    }
    for (const [pc, done] of Object.entries(prof.roadmapDone || {})) {
      if (done === true && !subProbBest.has(pc) && !ghostProbs.some(x => x.startsWith(pc + '('))) {
        ghostProbs.push(`${pc}(AC ảo)`);
      }
    }
    if (ghostProbs.length > 0) {
      severity = 2;
      flags.push(`👻 Điểm ảo không có bài nộp: ${ghostProbs.slice(0, 5).join(', ')}${ghostProbs.length > 5 ? ` (+${ghostProbs.length - 5})` : ''}`);
    }
    if (overCapProbs.length > 0) {
      severity = 2;
      flags.push(`📈 Điểm vượt trần Rate bài: ${overCapProbs.slice(0, 5).join(', ')}`);
    }

    // 3. Profile vs Leaderboard mismatch
    const profPts = Number(prof.totalPoints || 0);
    const lbPts = Number(lb.totalPoints || 0);
    if (Math.abs(profPts - lbPts) > 0.2) {
      severity = Math.max(severity, 2);
      flags.push(`⚖ Lệch điểm Profile (${profPts}đ) ≠ BXH (${lbPts}đ)`);
    }

    // 4. Tiny/empty source AC
    if (tinyAcSubs.length > 0) {
      severity = 2;
      flags.push(`📄 ${tinyAcSubs.length} bài AC có codeLen < 35 ký tự`);
    }

    // 5. Automated timer-scanner / rapid burst detector ("Cho thời gian nó quét qua")
    const acDistinctSubs = [];
    const seenAcProb = new Set();
    for (const s of usubs) {
      if (s.verdict === 'AC' && !seenAcProb.has(s.probCode)) {
        seenAcProb.add(s.probCode);
        acDistinctSubs.push(s);
      }
    }
    let fastBurstMax = 0;
    for (let i = 0; i < acDistinctSubs.length; i++) {
      let j = i;
      while (j < acDistinctSubs.length && Number(acDistinctSubs[j].ts || 0) - Number(acDistinctSubs[i].ts || 0) <= 120000) j++;
      if (j - i > fastBurstMax) fastBurstMax = j - i;
    }
    if (fastBurstMax >= 4) {
      severity = 2;
      flags.push(`⏱ Bot quét bài tốc độ cao: ${fastBurstMax} bài AC khác nhau trong 2 phút`);
    } else if (fastBurstMax >= 3) {
      severity = Math.max(severity, 1);
      flags.push(`⚡ Nộp AC dồn dập: ${fastBurstMax} bài AC khác nhau trong 2 phút`);
    }

    // Metronomic interval regularity check across recent >=5 submissions
    if (usubs.length >= 5) {
      const gaps = [];
      for (let i = 1; i < usubs.length; i++) {
        const g = (Number(usubs[i].ts || 0) - Number(usubs[i - 1].ts || 0)) / 1000;
        if (g >= 2 && g <= 180) gaps.push(g);
      }
      if (gaps.length >= 4) {
        const tail = gaps.slice(-6);
        const mean = tail.reduce((a, b) => a + b, 0) / tail.length;
        const std = Math.sqrt(tail.reduce((a, b) => a + (b - mean) * (b - mean), 0) / tail.length);
        const cv = mean > 0 ? std / mean : 1;
        if (cv < 0.08 && mean <= 90) {
          severity = 2;
          flags.push(`🤖 Nghi ngờ vòng lặp hẹn giờ (setInterval ~${mean.toFixed(1)}s, lệch ${Math.round(cv * 100)}%)`);
        }
      }
    }

    rows.push({
      uid,
      username: prof.username || lb.username || '?',
      displayName: prof.displayName || lb.displayName || prof.username || '?',
      totalPoints: profPts,
      solvedCount: Number(prof.solvedCount || 0),
      subCount: usubs.length,
      acSubCount: usubs.filter(s => s.verdict === 'AC').length,
      acSubs: usubs.filter(s => s.verdict === 'AC').reverse(),
      tamperAlerts: tAlerts,
      ghostProbs,
      flags,
      severity,
    });
  }

  rows.sort((a, b) => (b.severity - a.severity) || (b.flags.length - a.flags.length) || (b.totalPoints - a.totalPoints));
  adminState.forensicReport = {
    scannedAt: Date.now(),
    totalSubs: allSubs.length,
    rows,
  };
  return adminState.forensicReport;
}

async function runRealCppVerificationForStudent(row, ctx) {
  const acSubsToCheck = (row.acSubs || []).slice(0, 6); // Verify up to 6 latest distinct AC submissions
  const seenProb = new Set();
  const targets = [];
  for (const s of acSubsToCheck) {
    if (!seenProb.has(s.probCode)) {
      seenProb.add(s.probCode);
      targets.push(s);
    }
  }
  const details = [];
  const failedSubs = [];
  const missingCodeSubs = [];

  const normTokens = (str) => String(str || '').trim().split(/\s+/).filter(Boolean);
  const tokensMatch = (exp, act) => {
    const e = normTokens(exp);
    const a = normTokens(act);
    if (e.length !== a.length) return false;
    for (let i = 0; i < e.length; i++) if (e[i] !== a[i]) return false;
    return true;
  };

  for (const sub of targets) {
    const priv = await fetchPrivateSubmissionCode(sub.id).catch(() => null);
    if (!priv || !priv.code || String(priv.code).trim().length < 20) {
      missingCodeSubs.push(sub.id);
      failedSubs.push(sub.id);
      details.push({ subId: sub.id, probCode: sub.probCode, ok: false, reason: '🚨 KHÔNG CÓ MÃ NGUỒN trong Firestore submission_codes!' });
      continue;
    }

    // Verify SHA-256 hash integrity if recorded
    if (sub.codeHash) {
      const actualHash = await computeCodeSha256Hex(priv.code);
      if (actualHash && actualHash !== sub.codeHash) {
        failedSubs.push(sub.id);
        details.push({ subId: sub.id, probCode: sub.probCode, ok: false, reason: '🚨 Mã nguồn không khớp codeHash đã nộp!' });
        continue;
      }
    }

    // Re-compile & re-run real C++17 on Teacher's clean browser/server!
    try {
      if (ctx.state.engineMode === 'local') {
        const isRm = isRoadmapCode(sub.probCode);
        const endpoint = isRm ? `${ctx.state.apiBase}/api/submit-suite` : `${ctx.state.apiBase}/api/submit`;
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ examId: sub.examId || 'CH01', probCode: sub.probCode, studentName: row.username, code: priv.code, scoreMode: 'test' }),
        });
        const r = await res.json();
        if (r.verdict === 'AC') {
          details.push({ subId: sub.id, probCode: sub.probCode, ok: true, reason: `✅ Local g++ xác thực AC ${r.acTests}/${r.totalTests} tests` });
        } else {
          failedSubs.push(sub.id);
          details.push({ subId: sub.id, probCode: sub.probCode, ok: false, reason: `🚨 CHẤM LẠI THẤT BẠI: Local g++ trả ${r.verdict} (${r.acTests}/${r.totalTests} tests) trong khi HS báo AC!` });
        }
      } else {
        // Teacher clean Cloud GCC spot-check on 3 tests (first, middle, last)
        let suite = null;
        if (isRoadmapCode(sub.probCode)) {
          const lesId = `L${sub.probCode.slice(1, 3)}`;
          const r = await fetch(`./data/roadmap_tests/${lesId}.json`);
          if (r.ok) {
            const pack = await r.json();
            suite = pack?.problems?.[sub.probCode] || null;
          }
        } else {
          const r = await fetch(`./data/cloud_tests/${sub.probCode}.json`);
          if (r.ok) suite = await r.json();
        }
        if (!suite || !Array.isArray(suite.tests) || !suite.tests.length) {
          details.push({ subId: sub.id, probCode: sub.probCode, ok: true, reason: 'ℹ Có mã nguồn thật trong Firestore (bỏ qua chạy test do thiếu tệp test)' });
          continue;
        }
        const idxs = Array.from(new Set([0, Math.floor(suite.tests.length / 2), suite.tests.length - 1]));
        const stripped = String(priv.code).replace(/^\s*freopen\s*\([^;]*\);\s*$/gm, '// cloud');
        let allPassed = true;
        let failReason = '';
        for (const ti of idxs) {
          const t = suite.tests[ti];
          const gRes = await fetch('https://godbolt.org/api/compiler/g142/compile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
              source: stripped,
              options: {
                userArguments: '-std=c++17 -O2 -fdiagnostics-color=never',
                compilerOptions: { executorRequest: true },
                filters: { execute: true },
                executeParameters: { args: '', stdin: t.inp || '' },
              },
            }),
          });
          const d = await gRes.json();
          if (d.buildResult && d.buildResult.code !== 0) {
            allPassed = false;
            failReason = 'Lỗi biên dịch (CE) khi chấm lại!';
            break;
          }
          if (d.timedOut || d.code !== 0) {
            allPassed = false;
            failReason = d.timedOut ? `TLE ở test #${ti + 1}` : `RTE (exit ${d.code}) ở test #${ti + 1}`;
            break;
          }
          const out = (d.stdout || []).map(x => x.text).join('\n');
          if (!tokensMatch(t.out, out)) {
            allPassed = false;
            failReason = `WA ở test #${ti + 1} (${t.name})`;
            break;
          }
        }
        if (allPassed) {
          details.push({ subId: sub.id, probCode: sub.probCode, ok: true, reason: `✅ Chấm lại GCC 14.2 khớp ${idxs.length}/${idxs.length} test mẫu/biên` });
        } else {
          failedSubs.push(sub.id);
          details.push({ subId: sub.id, probCode: sub.probCode, ok: false, reason: `🚨 CHẤM LẠI THẤT BẠI: ${failReason} (HS báo AC!)` });
        }
      }
    } catch (err) {
      details.push({ subId: sub.id, probCode: sub.probCode, ok: true, reason: `⚠ Lỗi mạng khi chấm lại: ${err.message}` });
    }
  }

  const resObj = {
    checked: targets.length,
    passed: details.filter(d => d.ok).length,
    failedSubs,
    missingCodeSubs,
    details,
  };
  adminState.forensicVerifyResults.set(row.uid, resObj);
  return resObj;
}

// ============================================================================
//  TAB 4B: ADMIN ANTI-AI CHEAT DETECTION AUDIT CENTER (ADMIN-ONLY · NON-BLOCKING)
// ============================================================================
async function scanSingleSubmissionRetroactively(subMeta, ctx) {
  try {
    const priv = await fetchPrivateSubmissionCode(subMeta.id);
    if (!priv || !priv.code) {
      ctx.showToast(`⚠ Không có mã nguồn cho ${subMeta.id}`, 'warn', 2200);
      return null;
    }
    let embeddedAudit = null;
    try {
      const parsed = priv.resultJson ? JSON.parse(priv.resultJson) : null;
      if (parsed && parsed._aiAudit) embeddedAudit = parsed._aiAudit;
    } catch (_) {}

    const computed = embeddedAudit || analyzeSubmissionForAI(priv.code, null);
    const saved = await adminSaveAiAuditRecord(subMeta, computed);
    if (saved) {
      adminState.aiAuditsMap.set(subMeta.id, saved);
      ctx.showToast(`🛡 Quét xong ${subMeta.id}: ${saved.aiScore}% AI (${getAiRiskMeta(saved.aiScore).label})`, 'ok', 2200);
    }
    return saved;
  } catch (err) {
    ctx.showToast('⚠ Lỗi quét AI: ' + err.message, 'warn', 2600);
    return null;
  }
}

async function renderAdminAiGuardTab(host, students) {
  const ctx = activeCtx;
  const esc = ctx.escapeHtml;

  if (!adminState.subsLoaded) {
    await ensureAdminSubsLoaded(false).catch(() => {});
  }

  const stuByUid = new Map(students.map(s => [s.uid, s]));
  const groups = Object.values(adminState.crmData?.groups || {}).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const allAudits = Array.from(adminState.aiAuditsMap.values());
  const unscannedSubs = adminState.subsItems.filter(s => !adminState.aiAuditsMap.has(s.id));

  // KPI calculations
  const totalAudits = allAudits.length;
  const highCount = allAudits.filter(a => Number(a.aiScore || 0) >= 70 && a.reviewStatus !== 'cleared').length;
  const medCount = allAudits.filter(a => Number(a.aiScore || 0) >= 50 && Number(a.aiScore || 0) < 70 && a.reviewStatus !== 'cleared').length;
  const cleanCount = allAudits.filter(a => Number(a.aiScore || 0) < 50 || a.reviewStatus === 'cleared').length;
  const confirmedCount = allAudits.filter(a => a.reviewStatus === 'confirmed_ai').length;
  const clearedCount = allAudits.filter(a => a.reviewStatus === 'cleared').length;

  // Clone / Identical Structure Fingerprint Groups (same probCode + same fingerprint across >=2 distinct students)
  const fpMap = new Map();
  for (const a of allAudits) {
    if (!a.codeFingerprint) continue;
    const key = `${a.probCode}::${a.codeFingerprint}`;
    if (!fpMap.has(key)) fpMap.set(key, { probCode: a.probCode, fp: a.codeFingerprint, items: [], users: new Set() });
    const slot = fpMap.get(key);
    slot.items.push(a);
    slot.users.add(a.username);
  }
  const cloneClusters = Array.from(fpMap.values()).filter(c => c.users.size >= 2);

  // Student Watchlist (students with >= 1 audit >= 50% not cleared)
  const userRiskMap = new Map();
  for (const a of allAudits) {
    if (a.reviewStatus === 'cleared') continue;
    const sc = Number(a.aiScore || 0);
    if (!userRiskMap.has(a.uid)) {
      userRiskMap.set(a.uid, {
        uid: a.uid,
        username: a.username,
        displayName: a.displayName || a.username,
        maxScore: 0,
        sumScore: 0,
        total: 0,
        flagged: 0,
        confirmed: 0,
        latestTs: 0,
      });
    }
    const r = userRiskMap.get(a.uid);
    r.total++;
    r.sumScore += sc;
    if (sc > r.maxScore) r.maxScore = sc;
    if (sc >= 50) r.flagged++;
    if (a.reviewStatus === 'confirmed_ai') r.confirmed++;
    if (Number(a.ts || 0) > r.latestTs) r.latestTs = Number(a.ts || 0);
  }
  const watchlist = Array.from(userRiskMap.values())
    .filter(r => r.flagged > 0 || r.confirmed > 0)
    .sort((a, b) => (b.confirmed - a.confirmed) || (b.maxScore - a.maxScore) || (b.flagged - a.flagged))
    .slice(0, 8);

  // Apply filters to audit list
  const uq = adminState.aiFilterUser.trim().toLowerCase();
  const pq = adminState.aiFilterProb.trim().toLowerCase();
  const filtered = allAudits.filter(a => {
    const sc = Number(a.aiScore || 0);
    const rf = adminState.aiFilterRisk;
    if (rf === 'HIGH70' && !(sc >= 70 && a.reviewStatus !== 'cleared')) return false;
    if (rf === 'MED50' && !(sc >= 50 && a.reviewStatus !== 'cleared')) return false;
    if (rf === 'CLEAN' && !(sc < 50 || a.reviewStatus === 'cleared')) return false;
    if (rf === 'PENDING' && !(sc >= 50 && (!a.reviewStatus || a.reviewStatus === 'pending'))) return false;
    if (rf === 'CONFIRMED' && a.reviewStatus !== 'confirmed_ai') return false;
    if (rf === 'CLEARED' && a.reviewStatus !== 'cleared') return false;
    if (uq && !`${a.username} ${a.displayName}`.toLowerCase().includes(uq)) return false;
    if (pq && !`${a.probCode} ${a.examId}`.toLowerCase().includes(pq)) return false;
    if (adminState.aiFilterGroup !== 'ALL') {
      const stu = stuByUid.get(a.uid);
      const grp = stu?.classGroup || '';
      if (adminState.aiFilterGroup === 'UNASSIGNED' && grp) return false;
      if (adminState.aiFilterGroup !== 'UNASSIGNED' && grp !== adminState.aiFilterGroup) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (adminState.aiSort === 'score_desc') {
      return (Number(b.aiScore || 0) - Number(a.aiScore || 0)) || (Number(b.ts || 0) - Number(a.ts || 0));
    }
    return Number(b.ts || 0) - Number(a.ts || 0);
  });

  const reviewLabel = (st) => {
    if (st === 'confirmed_ai') return '<span class="badge badge-WA">⚠ Xác nhận AI</span>';
    if (st === 'cleared') return '<span class="badge badge-AC">✅ Đã minh oan</span>';
    if (st === 'noted') return '<span class="badge badge-TLE">📝 Đã ghi chú</span>';
    return '<span class="tag-chip">Chưa duyệt</span>';
  };

  const sandboxRes = adminState.aiSandboxResult;
  const sandboxResultHtml = sandboxRes ? (() => {
    const rm = getAiRiskMeta(sandboxRes.score);
    return `
      <div class="ai-sandbox-result">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="ai-score-giant ${rm.cls}">${rm.icon} ${sandboxRes.score}%</span>
            <div>
              <strong style="color:var(--text-strong);font-size:14.5px;">${esc(rm.label)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">
                Phân tích tĩnh (Static): <strong>${sandboxRes.staticScore}%</strong> ·
                Độ tin cậy: <strong>${sandboxRes.confidence.toUpperCase()}</strong> ·
                ${sandboxRes.metrics.activeCodeLines} dòng lệnh · ${sandboxRes.metrics.commentLines} dòng chú thích
              </div>
            </div>
          </div>
          <span class="tag-chip mono">FP: ${esc(sandboxRes.codeFingerprint || 'N/A')}</span>
        </div>
        <div class="ai-meter-bar" style="height:10px;margin-bottom:10px;">
          <div class="ai-meter-fill ${rm.cls}" style="width:${sandboxRes.score}%;"></div>
        </div>
        ${sandboxRes.verificationNote ? `<div class="ai-verify-note">🔎 ${esc(sandboxRes.verificationNote)}</div>` : ''}
        <div class="ai-signals-list">
          ${sandboxRes.signals.length ? sandboxRes.signals.map(sg => `
            <div class="ai-signal-item sev-${sg.severity}">
              <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                <strong>${sg.weight > 0 ? `+${sg.weight}đ` : `${sg.weight}đ`} · ${esc(sg.label)}</strong>
                <span class="tag-chip mono">${esc(sg.category)}</span>
              </div>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${esc(sg.detail)}</div>
              ${sg.evidence ? `<div class="ai-sig-evidence mono">${esc(sg.evidence)}</div>` : ''}
            </div>`).join('') : '<div style="font-size:12.5px;color:var(--success);font-weight:600;">🟢 Không phát hiện tín hiệu AI nào — code có phong cách tự nhiên!</div>'}
        </div>
      </div>`;
  })() : '';

  const fRep = adminState.forensicReport;
  const fSuspectCount = fRep ? fRep.rows.filter(r => r.severity > 0).length : 0;
  const forensicPanelHtml = `
    <div class="card" style="padding:16px 18px;margin-bottom:14px;border:1.5px solid ${fSuspectCount > 0 ? 'var(--danger)' : 'var(--border)'};">
      <div class="card-hdr" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h2 class="card-title">🛡 Kiểm Toán Anti-Hack (Chống Tampermonkey · Điểm Ảo · Ko Mã Nguồn · Bot Hẹn Giờ)</h2>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
            Đối chiếu chéo toàn bộ <code class="inline">profiles ↔ leaderboard ↔ submissions</code> (0 Firestore reads) &amp; hỗ trợ <strong>chấm lại bằng trình biên dịch C++17 thật</strong> để bắt sống học sinh giả lập kết quả AC!
          </div>
        </div>
        <button type="button" id="btnRunForensicScan" class="btn btn-sm btn-danger" ${adminState.forensicScanning ? 'disabled' : ''}>
          ${adminState.forensicScanning ? '⏳ Đang kiểm toán toàn hệ thống...' : (fRep ? '🔄 Quét lại toàn hệ thống (0 FS)' : '🔍 Quét gian lận & Điểm ảo ngay (0 FS)')}
        </button>
      </div>
      ${fRep ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:12px;">
          <span class="tag-chip mono">Đã đối chiếu ${fRep.rows.length} tài khoản · ${fRep.totalSubs} bài nộp</span>
          <span class="badge ${fSuspectCount > 0 ? 'badge-WA' : 'badge-AC'}">${fSuspectCount > 0 ? `🚨 ${fSuspectCount} tài khoản có dấu hiệu bất thường` : '✅ 100% tài khoản khớp dữ liệu bài nộp'}</span>
          <span class="tag-chip">Cập nhật: ${fmtRelativeTime(fRep.scannedAt)}</span>
        </div>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th class="tr">Điểm · AC</th>
                <th>Trạng thái Kiểm toán Tự động</th>
                <th class="tc">Xác minh C++ Thật &amp; Xử lý</th>
              </tr>
            </thead>
            <tbody>
              ${fRep.rows.map(r => {
                const vr = adminState.forensicVerifyResults.get(r.uid);
                const isVerifying = adminState.forensicVerifyingUid === r.uid;
                const badgeCls = r.severity === 2 ? 'badge-WA' : (r.severity === 1 ? 'badge-TLE' : 'badge-AC');
                const badgeTxt = r.severity === 2 ? '🚨 Nghi hack' : (r.severity === 1 ? '⚠ Lưu ý' : '✅ Sạch');
                const verifyHtml = vr ? `
                  <div style="margin-top:6px;padding:6px 8px;border-radius:6px;background:var(--surface-2);font-size:11.5px;text-align:left;">
                    <strong>${vr.failedSubs.length > 0 ? `🚨 PHÁT HIỆN ${vr.failedSubs.length}/${vr.checked} BÀI AC GIẢ!` : `✅ Đã chấm lại ${vr.passed}/${vr.checked} bài AC — Code thật hợp lệ`}</strong>
                    ${vr.details.map(d => `<div class="mono" style="margin-top:2px;color:${d.ok ? 'var(--success)' : 'var(--danger)'};">${esc(d.probCode)}: ${esc(d.reason)}</div>`).join('')}
                  </div>` : '';
                return `
                  <tr class="${r.severity === 2 || (vr && vr.failedSubs.length > 0) ? 'ai-row-flagged' : ''}">
                    <td>
                      <button type="button" class="adm-link-btn" data-ai-inspect-uid="${esc(r.uid)}">
                        <strong>${esc(r.displayName)}</strong>
                        <span class="mono" style="font-size:11px;color:var(--text-muted);">@${esc(r.username)}</span>
                      </button>
                    </td>
                    <td class="tr mono">
                      <strong>${Number(r.totalPoints || 0).toFixed(1)}đ</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${r.solvedCount} AC · ${r.subCount} nộp</div>
                    </td>
                    <td>
                      <span class="badge ${badgeCls}" style="margin-bottom:4px;">${badgeTxt}</span>
                      ${r.flags.length
                        ? r.flags.map(fl => `<div style="font-size:12px;color:var(--text-strong);margin-top:2px;">• ${esc(fl)}</div>`).join('')
                        : '<div style="font-size:12px;color:var(--text-muted);">Khớp 100% bài nộp, không có điểm ảo hay cảnh báo Tampermonkey.</div>'}
                      ${verifyHtml}
                    </td>
                    <td class="tc">
                      <div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;">
                        ${r.acSubCount > 0 ? `
                          <button type="button" class="btn btn-sm btn-soft" data-forensic-verify="${esc(r.uid)}" ${isVerifying ? 'disabled' : ''} title="Tải code từ Firestore và chấm lại bằng C++17 thật (${Math.min(6, r.acSubCount)} bài AC gần nhất)">
                            ${isVerifying ? '⏳ Đang chấm lại...' : '⚙ Chấm lại C++ thật'}
                          </button>` : ''}
                        ${(r.ghostProbs.length > 0 || (vr && vr.failedSubs.length > 0)) ? `
                          <button type="button" class="btn btn-sm btn-danger" data-forensic-revoke="${esc(r.uid)}" title="Xóa bài AC giả mạo và tính lại điểm chuẩn xác cho học sinh này">
                            🧹 Thu hồi điểm gian lận
                          </button>` : ''}
                      </div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>` : `<div style="font-size:12.5px;color:var(--text-muted);">Bấm <strong>🔍 Quét gian lận &amp; Điểm ảo ngay</strong> để kiểm tra toàn bộ học sinh (phát hiện điểm không có mã nguồn, vượt trần Rate, lệch BXH, bot hẹn giờ quét bài, và cảnh báo Tampermonkey).</div>`}
    </div>`;

  host.innerHTML = `
    ${forensicPanelHtml}
    <div class="callout" style="margin:0 0 14px 0;border-left-color:var(--primary);">
      <div class="callout-title" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span>🛡 Bộ Lọc Giám Sát Chống AI Gian Lận (Chế độ Báo Cáo Admin · KHÔNG Chặn Bài Nộp)</span>
        <span class="tag-chip mono">${adminState.aiAuditsMode === 'rtdb' ? '☁ RTDB /admin_ai_audit (0 FS reads)' : '💾 Mirror Cục bộ'}</span>
      </div>
      <div style="font-size:12.8px;">
        Mỗi lượt nộp C++17 được âm thầm chấm <strong>Tỉ lệ nghi ngờ AI (0% – 100%)</strong> bằng thuật toán lai kiểm duyệt chéo 2 tầng:
        <strong>(1) Đối chiếu thời gian thoát tab ↔ độ dài đáp án dán vào</strong> (phân biệt công bằng giữa học sinh tự code trên Dev-C++/VS Code ngoài nhiều phút rồi dán vs copy AI siêu tốc trong 10–35 giây!) +
        <strong>(2) Phân tích tĩnh văn phong C++17</strong> (chú thích kiểu AI Anh/Việt, tên biến dài, <code class="inline">std::</code> &amp; idioms LLM, điểm cộng tự code HSG VN).
        Học sinh <strong>vẫn nộp &amp; chấm điểm bình thường</strong> và hoàn toàn không thấy chỉ số này.
      </div>
    </div>

    <div class="adm-kpi-strip" style="margin-bottom:14px;">
      <div class="adm-kpi-card">
        <div class="adm-kpi-lbl">Tổng lượt đã quét AI</div>
        <div class="adm-kpi-val">${totalAudits}</div>
        <div class="adm-kpi-sub">${unscannedSubs.length} bài cũ chưa quét</div>
      </div>
      <div class="adm-kpi-card">
        <div class="adm-kpi-lbl">🔴 Cảnh báo cao (≥ 70%)</div>
        <div class="adm-kpi-val" style="color:var(--danger);">${highCount}</div>
        <div class="adm-kpi-sub">Nên kiểm tra code ngay</div>
      </div>
      <div class="adm-kpi-card">
        <div class="adm-kpi-lbl">🟡 Nghi ngờ TB (50–69%)</div>
        <div class="adm-kpi-val" style="color:var(--warn);">${medCount}</div>
        <div class="adm-kpi-sub">Cần xem kèm ngữ cảnh</div>
      </div>
      <div class="adm-kpi-card">
        <div class="adm-kpi-lbl">🟢 An toàn (&lt; 50%)</div>
        <div class="adm-kpi-val" style="color:var(--success);">${cleanCount}</div>
        <div class="adm-kpi-sub">Xác nhận AI: ${confirmedCount} · Minh oan: ${clearedCount}</div>
      </div>
    </div>

    <div class="adm-grid-2" style="margin-bottom:14px;">
      <div class="card" style="margin:0;padding:14px 16px;">
        <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
          <h3 class="card-title" style="font-size:14.5px;">🎯 Học sinh có cảnh báo AI (Watchlist)</h3>
          <span class="tag-chip mono">${watchlist.length} HS</span>
        </div>
        ${watchlist.length ? `
          <div class="adm-mini-list">
            ${watchlist.map(w => {
              const rm = getAiRiskMeta(w.maxScore);
              const avg = Math.round(w.sumScore / Math.max(1, w.total));
              return `
                <div class="adm-mini-list-row ${w.maxScore >= 70 ? 'warn' : ''}" data-ai-watch-uid="${esc(w.uid)}">
                  <div>
                    <strong>${esc(w.displayName)}</strong>
                    <span class="mono" style="font-size:11px;color:var(--text-muted);">@${esc(w.username)}</span>
                    <div style="font-size:11.5px;color:var(--text-muted);">
                      ${w.flagged}/${w.total} bài nghi ngờ · TB ${avg}%${w.confirmed ? ` · <strong style="color:var(--danger);">${w.confirmed} xác nhận AI</strong>` : ''}
                    </div>
                  </div>
                  <span class="ai-score-pill ${rm.cls}">Max ${w.maxScore}%</span>
                </div>`;
            }).join('')}
          </div>` : `<div style="color:var(--success);font-size:13px;padding:14px 4px;text-align:center;">🟢 Chưa ghi nhận học sinh nào vượt ngưỡng nghi ngờ AI (≥ 50%)!</div>`}
      </div>

      <div class="card" style="margin:0;padding:14px 16px;">
        <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
          <h3 class="card-title" style="font-size:14.5px;">👯 Phát hiện Code Trùng Cấu Trúc (Clone / Chung AI)</h3>
          <span class="tag-chip mono">${cloneClusters.length} cụm</span>
        </div>
        ${cloneClusters.length ? `
          <div class="adm-mini-list">
            ${cloneClusters.slice(0, 6).map(c => `
              <div class="adm-mini-list-row warn" style="cursor:default;">
                <div>
                  <strong class="mono" style="color:var(--primary);">${esc(c.probCode)}</strong>
                  <span class="tag-chip mono" style="margin-left:6px;font-size:10.5px;">${esc(c.fp)}</span>
                  <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
                    ${c.users.size} học sinh cùng cấu trúc lệnh: <strong>${Array.from(c.users).map(u => '@' + esc(u)).join(', ')}</strong>
                  </div>
                </div>
                <span class="badge badge-WA">${c.items.length} bài</span>
              </div>`).join('')}
          </div>` : `<div style="color:var(--text-muted);font-size:13px;padding:14px 4px;text-align:center;">Chưa phát hiện cụm bài nộp trùng dấu vân tay cấu trúc giữa nhiều học sinh.</div>`}
      </div>
    </div>

    <div class="card" style="padding:16px 18px;margin-bottom:14px;">
      <div class="card-hdr" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h2 class="card-title">📋 Nhật Ký Phân Tích Tỉ Lệ AI Từng Bài Nộp (${filtered.length}/${totalAudits})</h2>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
            Bấm <strong>👁 Báo cáo &amp; Code</strong> để xem đầy đủ các tín hiệu chi tiết, thống kê dán/gõ và mã nguồn C++17.
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${highCount > 0 ? `<button type="button" id="btnAiPurgeHigh" class="btn btn-sm btn-danger" title="Xóa toàn bộ bài bị đánh dấu AI ≥ 70% (chưa minh oan) &amp; tính lại điểm BXH">🧹 Xóa hết bài AI ≥70% (${highCount})</button>` : ''}
          <button type="button" id="btnAiZeroAdminAll" class="btn btn-sm btn-success" title="Đặt AI = 0% cho tất cả bài nộp của tài khoản Admin / Giáo viên">👑 Đặt AI=0% bài Admin</button>
          ${unscannedSubs.length > 0 ? `
            <button type="button" id="btnAiBatchScan" class="btn btn-sm btn-primary" ${adminState.aiBatchScanning ? 'disabled' : ''}>
              ${adminState.aiBatchScanning ? '⏳ Đang quét...' : `🔍 Quét nhanh ${Math.min(15, unscannedSubs.length)} bài cũ`}
            </button>` : ''}
          <button type="button" id="btnAiReload" class="btn btn-sm btn-soft">🔄 Làm mới</button>
        </div>
      </div>

      ${adminState.selectedAiIds.size > 0 ? `
        <div class="adm-bulk-bar" style="margin-bottom:10px;">
          <div>
            <strong>☑ Đã chọn ${adminState.selectedAiIds.size} bản ghi AI</strong>
            <button type="button" id="btnAiClearSel" class="btn btn-sm" style="margin-left:8px;padding:2px 8px;">Bỏ chọn</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" id="btnAiBulkZero" class="btn btn-sm btn-success">🟢 Đặt AI = 0% đã chọn</button>
            <button type="button" id="btnAiBulkDel" class="btn btn-sm btn-danger">🗑 Xóa bài nộp &amp; Tính lại BXH</button>
          </div>
        </div>` : ''}

      <div class="adm-filter-grid" style="margin-bottom:12px;">
        <select id="aiFilterRisk" class="select">
          <option value="ALL" ${adminState.aiFilterRisk === 'ALL' ? 'selected' : ''}>Tất cả mức AI (${totalAudits})</option>
          <option value="HIGH70" ${adminState.aiFilterRisk === 'HIGH70' ? 'selected' : ''}>🔴 Nghi ngờ cao ≥ 70% (${highCount})</option>
          <option value="MED50" ${adminState.aiFilterRisk === 'MED50' ? 'selected' : ''}>🟡 Có nghi ngờ ≥ 50% (${highCount + medCount})</option>
          <option value="PENDING" ${adminState.aiFilterRisk === 'PENDING' ? 'selected' : ''}>⏳ ≥ 50% Chưa duyệt</option>
          <option value="CONFIRMED" ${adminState.aiFilterRisk === 'CONFIRMED' ? 'selected' : ''}>⚠ Đã xác nhận AI (${confirmedCount})</option>
          <option value="CLEARED" ${adminState.aiFilterRisk === 'CLEARED' ? 'selected' : ''}>✅ Đã minh oan (${clearedCount})</option>
          <option value="CLEAN" ${adminState.aiFilterRisk === 'CLEAN' ? 'selected' : ''}>🟢 An toàn &lt; 50% (${cleanCount})</option>
        </select>
        <input id="aiFilterUser" class="input" placeholder="Tìm học sinh..." value="${esc(adminState.aiFilterUser)}" />
        <input id="aiFilterProb" class="input mono" placeholder="Mã bài (CHIA3, B01_01)..." value="${esc(adminState.aiFilterProb)}" />
        <select id="aiFilterGroup" class="select">
          <option value="ALL">Tất cả lớp</option>
          <option value="UNASSIGNED" ${adminState.aiFilterGroup === 'UNASSIGNED' ? 'selected' : ''}>Chưa phân lớp</option>
          ${groups.map(g => `<option value="${esc(g.id)}" ${adminState.aiFilterGroup === g.id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}
        </select>
        <select id="aiSortSel" class="select">
          <option value="score_desc" ${adminState.aiSort === 'score_desc' ? 'selected' : ''}>Sắp xếp: Tỉ lệ AI cao nhất</option>
          <option value="latest" ${adminState.aiSort === 'latest' ? 'selected' : ''}>Sắp xếp: Mới nộp nhất</option>
        </select>
      </div>

      <div class="table-scroll-wrap">
        <table class="oj-table">
          <thead>
            <tr>
              <th class="tc" style="width:34px;"><input type="checkbox" id="aiSelAllChk" ${filtered.length > 0 && filtered.every(a => adminState.selectedAiIds.has(a.subId)) ? 'checked' : ''} /></th>
              <th>Học sinh</th>
              <th>Bài · KQ</th>
              <th style="min-width:155px;">Tỉ lệ nghi ngờ AI (%)</th>
              <th>Dấu hiệu chính &amp; Hành vi gõ</th>
              <th class="tc">Trạng thái GV</th>
              <th class="tc">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length ? filtered.map(a => {
              const rm = getAiRiskMeta(a.aiScore);
              const t = a.telemetrySummary || null;
              const behChips = t ? [
                t.externalIdePlausible
                  ? `💻 IDE ngoài (${formatSecBrief(t.lastAwayDurationSec || t.totalAwaySec)} · ${t.effectiveCps || 0} kt/s)`
                  : (t.externalPasteRatio >= 0.2
                      ? `📋 Dán ${Math.round(t.externalPasteRatio * 100)}%${t.lastAwayDurationSec ? ` · Thoát ${formatSecBrief(t.lastAwayDurationSec)} (${t.effectiveCps || 0} kt/s)` : ''}`
                      : `⌨ Gõ tay ${Math.round((t.typedRatio || 0) * 100)}%`),
                t.minPlausibleSec && t.externalPasteRatio >= 0.35 ? `⏳ Chuẩn ≥${formatSecBrief(t.minPlausibleSec)}` : null,
                t.fastFullReplaceCount > 0 ? `🔁 Dán đè nhanh (${t.fastFullReplaceCount})` : null,
                t.uploadedFile ? `📁 File .cpp` : null,
              ].filter(Boolean).map(c => `<span class="tag-chip mono" style="font-size:10.5px;">${esc(c)}</span>`).join('') : '<span class="tag-chip" style="font-size:10.5px;">Phân tích tĩnh</span>';

              return `
                <tr class="${a.aiScore >= 70 && a.reviewStatus !== 'cleared' ? 'ai-row-flagged' : ''}">
                  <td class="tc"><input type="checkbox" class="adm-ai-chk" data-ai-chk="${esc(a.subId)}" ${adminState.selectedAiIds.has(a.subId) ? 'checked' : ''} /></td>
                  <td>
                    <button type="button" class="adm-link-btn" data-ai-inspect-uid="${esc(a.uid)}">
                      <strong>${esc(a.displayName || a.username)}</strong>
                      <span class="mono" style="font-size:11px;color:var(--text-muted);">@${esc(a.username)}</span>
                    </button>
                    <div style="font-size:11px;color:var(--text-muted);">${fmtRelativeTime(a.ts || a.createdAt)}</div>
                  </td>
                  <td class="mono">
                    <a href="#/problem/${a.probCode}" style="font-weight:800;">${esc(a.probCode)}</a>
                    <div style="margin-top:2px;"><span class="badge badge-${a.verdict}" style="font-size:10.5px;">${a.verdict}</span> <span style="font-size:11px;color:var(--text-muted);">${Number(a.earnedPoints || 0).toFixed(1)}đ</span></div>
                  </td>
                  <td>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                      <span class="ai-score-pill ${rm.cls}">${rm.icon} ${a.aiScore}%</span>
                      <span class="mono" style="font-size:11px;color:var(--text-muted);">
                        Tĩnh:${a.staticScore}%${a.behaviorScore !== null ? ` · HV:${a.behaviorScore}%` : ''}
                      </span>
                    </div>
                    <div class="ai-meter-bar">
                      <div class="ai-meter-fill ${rm.cls}" style="width:${a.aiScore}%;"></div>
                    </div>
                  </td>
                  <td>
                    <div style="font-size:12.2px;color:var(--text-strong);line-height:1.4;margin-bottom:4px;">${esc(a.topReasons || '—')}</div>
                    <div style="display:flex;gap:4px;flex-wrap:wrap;">${behChips}</div>
                    ${a.reviewNote ? `<div style="font-size:11.5px;color:var(--primary);margin-top:3px;">💬 GV: ${esc(a.reviewNote)}</div>` : ''}
                  </td>
                  <td class="tc">${reviewLabel(a.reviewStatus)}</td>
                  <td class="tc">
                    <div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;">
                      <button type="button" class="btn btn-sm btn-soft" data-ai-open-sub="${esc(a.subId)}" title="Xem code & báo cáo AI chi tiết">👁 Xem</button>
                      <button type="button" class="btn btn-sm" style="color:var(--success);font-weight:800;" data-ai-mark="${esc(a.subId)}" data-ai-status="cleared" title="Đặt AI = 0% (Duyệt sạch / Minh oan)">🟢 0%</button>
                      <button type="button" class="btn btn-sm" style="color:var(--danger);" data-ai-mark="${esc(a.subId)}" data-ai-status="confirmed_ai" title="Xác nhận nghi vấn AI">⚠</button>
                      <button type="button" class="btn btn-sm btn-danger" data-ai-del-sub="${esc(a.subId)}" data-ai-del-uid="${esc(a.uid)}" title="Xóa bài nộp bị AI này &amp; tính lại điểm BXH">🗑</button>
                    </div>
                  </td>
                </tr>`;
            }).join('') : `
              <tr><td colspan="7" class="tc" style="padding:26px;color:var(--text-muted);">
                ${totalAudits === 0
                  ? 'Chưa có bài nộp nào được ghi nhận sau khi bật Bộ lọc AI. Khi học sinh nộp bài (hoặc bấm "Quét nhanh bài cũ" ở góc trên), tỉ lệ AI % sẽ hiển thị tại đây!'
                  : 'Không có bản ghi nào khớp bộ lọc hiện tại.'}
              </td></tr>`}
          </tbody>
        </table>
      </div>
    </div>

    <!-- LIVE AI DETECTION ALGORITHM SANDBOX FOR TEACHERS -->
    <div class="card" style="padding:16px 18px;">
      <div class="card-hdr" style="flex-wrap:wrap;gap:8px;">
        <div>
          <h2 class="card-title">🧪 Thử Nghiệm Thuật Toán Phát Hiện Code AI (Admin Sandbox)</h2>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
            Dán mã C++17 và chọn kịch bản thời gian thoát tab ↔ dán code để kiểm chứng thuật toán chấm % AI công bằng thế nào!
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <select id="aiSandboxScenarioSel" class="select" style="font-size:12px;padding:4px 8px;">
            <option value="static" ${adminState.aiSandboxScenario === 'static' ? 'selected' : ''}>Kịch bản: Chỉ phân tích tĩnh (Static)</option>
            <option value="fast_paste_15s" ${adminState.aiSandboxScenario === 'fast_paste_15s' ? 'selected' : ''}>⚡ Thoát tab 15s → Dán toàn bài</option>
            <option value="devcpp_300s" ${adminState.aiSandboxScenario === 'devcpp_300s' ? 'selected' : ''}>💻 Thoát tab 5 phút (Dev-C++) → Dán toàn bài</option>
            <option value="manual_typing" ${adminState.aiSandboxScenario === 'manual_typing' ? 'selected' : ''}>⌨ Tự gõ tay trực tiếp 3 phút trên web</option>
          </select>
          <button type="button" id="btnAiSampleAi" class="btn btn-sm">🤖 Mẫu ChatGPT</button>
          <button type="button" id="btnAiSampleHuman" class="btn btn-sm">👨‍🎓 Mẫu Học sinh</button>
          <button type="button" id="btnAiRunSandbox" class="btn btn-sm btn-primary">🔍 Phân tích % AI</button>
        </div>
      </div>
      <textarea id="aiSandboxTa" class="ai-sandbox-ta mono" rows="7" placeholder="// Dán mã nguồn C++17 cần kiểm tra vào đây...">${esc(adminState.aiSandboxCode)}</textarea>
      ${sandboxResultHtml}
    </div>
  `;

  $('btnRunForensicScan')?.addEventListener('click', async () => {
    if (adminState.forensicScanning) return;
    adminState.forensicScanning = true;
    renderAdminAiGuardTab(host, students);
    try {
      const rep = await runFullForensicIntegrityScan(students, ctx);
      const bad = rep.rows.filter(r => r.severity > 0).length;
      ctx.showToast(
        bad > 0
          ? `🚨 Quét xong ${rep.rows.length} tài khoản: phát hiện ${bad} tài khoản có dấu hiệu bất thường!`
          : `✅ Quét xong ${rep.rows.length} tài khoản (${rep.totalSubs} bài nộp) — 100% khớp & sạch!`,
        bad > 0 ? 'warn' : 'ok',
        3200
      );
    } catch (err) {
      ctx.showToast('⚠ Lỗi kiểm toán: ' + err.message, 'warn', 3200);
    } finally {
      adminState.forensicScanning = false;
      renderAdminShell();
    }
  });

  host.querySelectorAll('[data-forensic-verify]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const uid = btn.dataset.forensicVerify;
      const row = adminState.forensicReport?.rows?.find(x => x.uid === uid);
      if (!row || adminState.forensicVerifyingUid) return;
      adminState.forensicVerifyingUid = uid;
      renderAdminAiGuardTab(host, students);
      try {
        const res = await runRealCppVerificationForStudent(row, ctx);
        ctx.showToast(
          res.failedSubs.length > 0
            ? `🚨 PHÁT HIỆN ${res.failedSubs.length}/${res.checked} bài AC của @${row.username} KHÔNG QUA C++ THẬT!`
            : `✅ Đã chấm lại ${res.passed}/${res.checked} bài AC của @${row.username} — Hợp lệ!`,
          res.failedSubs.length > 0 ? 'warn' : 'ok',
          3600
        );
      } finally {
        adminState.forensicVerifyingUid = null;
        renderAdminAiGuardTab(host, students);
      }
    });
  });

  host.querySelectorAll('[data-forensic-revoke]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const uid = btn.dataset.forensicRevoke;
      const row = adminState.forensicReport?.rows?.find(x => x.uid === uid);
      if (!row) return;
      const vr = adminState.forensicVerifyResults.get(uid);
      const badIds = vr?.failedSubs || [];
      if (!confirm(`Thu hồi ${badIds.length} bài nộp gian lận và tính lại toàn bộ điểm chuẩn (loại bỏ mọi điểm ảo) cho @${row.username}?`)) return;
      try {
        const probMaxMap = buildProbMaxPointsMap(ctx);
        const updated = await adminRevokeSubmissionsAndRecalculate(uid, badIds, probMaxMap);
        adminState.forensicVerifyResults.delete(uid);
        await runFullForensicIntegrityScan(students, ctx);
        ctx.showToast(`🧹 Đã thu hồi điểm gian lận của @${row.username} → còn ${updated.totalPoints}đ (${updated.solvedCount} AC)!`, 'ok', 3400);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi thu hồi điểm: ' + err.message, 'warn', 3200);
      }
    });
  });

  $('aiFilterRisk')?.addEventListener('change', (e) => { adminState.aiFilterRisk = e.target.value; renderAdminAiGuardTab(host, students); });
  $('aiFilterGroup')?.addEventListener('change', (e) => { adminState.aiFilterGroup = e.target.value; renderAdminAiGuardTab(host, students); });
  $('aiSortSel')?.addEventListener('change', (e) => { adminState.aiSort = e.target.value; renderAdminAiGuardTab(host, students); });
  $('aiFilterUser')?.addEventListener('input', (e) => {
    adminState.aiFilterUser = e.target.value;
    renderAdminAiGuardTab(host, students);
    const el = $('aiFilterUser');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  $('aiFilterProb')?.addEventListener('input', (e) => {
    adminState.aiFilterProb = e.target.value;
    renderAdminAiGuardTab(host, students);
    const el = $('aiFilterProb');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });

  $('btnAiReload')?.addEventListener('click', async () => {
    const res = await adminFetchAiAudits(250, true).catch(() => ({ map: new Map(), mode: 'local' }));
    adminState.aiAuditsMap = res.map;
    adminState.aiAuditsMode = res.mode;
    ctx.showToast('🔄 Đã làm mới dữ liệu Chống AI từ RTDB!', 'ok', 1800);
    renderAdminShell();
  });

  $('btnAiBatchScan')?.addEventListener('click', async () => {
    if (adminState.aiBatchScanning) return;
    adminState.aiBatchScanning = true;
    renderAdminAiGuardTab(host, students);
    let ok = 0;
    try {
      const batch = unscannedSubs.slice(0, 15);
      for (const subMeta of batch) {
        const res = await scanSingleSubmissionRetroactively(subMeta, ctx);
        if (res) ok++;
      }
      ctx.showToast(`🛡 Đã quét xong ${ok}/${batch.length} bài nộp cũ!`, 'ok', 2600);
    } finally {
      adminState.aiBatchScanning = false;
      renderAdminShell();
    }
  });

  host.querySelectorAll('[data-ai-watch-uid], [data-ai-inspect-uid]').forEach(el => {
    el.addEventListener('click', () => openStudentInspector(el.dataset.aiWatchUid || el.dataset.aiInspectUid));
  });

  host.querySelectorAll('[data-ai-open-sub]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sid = btn.dataset.aiOpenSub;
      const audit = adminState.aiAuditsMap.get(sid);
      const subMeta = adminState.subsItems.find(x => x.id === sid) || (audit ? {
        id: sid,
        uid: audit.uid,
        username: audit.username,
        displayName: audit.displayName,
        probCode: audit.probCode,
        examId: audit.examId,
        verdict: audit.verdict || 'AC',
        earnedPoints: audit.earnedPoints || 0,
        maxPoints: audit.maxPoints || 100,
        acTests: 0,
        totalTests: 20,
        maxCpuMs: 0,
        createdAt: audit.createdAt,
      } : null);
      if (subMeta) ctx.openSubmissionDetailModal(subMeta, audit);
    });
  });

  host.querySelectorAll('[data-ai-mark]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sid = btn.dataset.aiMark;
      const st = btn.dataset.aiStatus;
      const note = st === 'confirmed_ai'
        ? (prompt('Ghi chú của giáo viên (không bắt buộc):', 'Đã kiểm tra: có dấu hiệu dùng AI') ?? '')
        : 'Giáo viên duyệt sạch (AI = 0%)';
      await adminUpdateAiAuditReview(sid, { reviewStatus: st, reviewNote: note, forceZeroAi: st === 'cleared' });
      const cur = adminState.aiAuditsMap.get(sid);
      if (cur) {
        cur.reviewStatus = st;
        cur.reviewNote = note;
        if (st === 'cleared') {
          cur.aiScore = 0; cur.staticScore = 0; cur.behaviorScore = 0; cur.riskLevel = 'clean';
          cur.topReasons = '✅ Giáo viên đã xác nhận sạch (AI = 0%)';
        }
      }
      ctx.showToast(st === 'confirmed_ai' ? '⚠ Đã đánh dấu Xác nhận AI' : '🟢 Đã đặt AI = 0% (Duyệt sạch)!', 'ok', 1800);
      renderAdminShell();
    });
  });

  $('aiSelAllChk')?.addEventListener('change', (e) => {
    if (e.target.checked) filtered.forEach(a => adminState.selectedAiIds.add(a.subId));
    else filtered.forEach(a => adminState.selectedAiIds.delete(a.subId));
    renderAdminAiGuardTab(host, students);
  });
  host.querySelectorAll('.adm-ai-chk').forEach(chk => {
    chk.addEventListener('change', () => {
      if (chk.checked) adminState.selectedAiIds.add(chk.dataset.aiChk);
      else adminState.selectedAiIds.delete(chk.dataset.aiChk);
      renderAdminAiGuardTab(host, students);
    });
  });
  $('btnAiClearSel')?.addEventListener('click', () => { adminState.selectedAiIds.clear(); renderAdminAiGuardTab(host, students); });

  $('btnAiBulkZero')?.addEventListener('click', async () => {
    const ids = Array.from(adminState.selectedAiIds);
    const cnt = await adminBulkZeroAiAudits(ids, 'Giáo viên duyệt sạch hàng loạt (AI = 0%)');
    for (const sid of ids) {
      const a = adminState.aiAuditsMap.get(sid);
      if (a) { a.aiScore = 0; a.staticScore = 0; a.behaviorScore = 0; a.riskLevel = 'clean'; a.reviewStatus = 'cleared'; a.topReasons = '✅ Giáo viên đã xác nhận sạch (AI = 0%)'; }
    }
    adminState.selectedAiIds.clear();
    ctx.showToast(`🟢 Đã đặt AI = 0% cho ${cnt} bài nộp!`, 'ok', 2200);
    renderAdminShell();
  });

  $('btnAiZeroAdminAll')?.addEventListener('click', async () => {
    const adminUids = new Set(students.filter(s => s.role === 'admin' || s.uid === ROOT_ADMIN_UID).map(s => s.uid));
    if (ctx.state.user?.uid) adminUids.add(ctx.state.user.uid);
    const targets = allAudits.filter(a => adminUids.has(a.uid) && (Number(a.aiScore || 0) > 0 || a.reviewStatus !== 'cleared'));
    if (!targets.length) {
      ctx.showToast('✅ Tất cả bài nộp của Admin đã ở mức AI = 0%!', 'ok', 2000);
      return;
    }
    const cnt = await adminBulkZeroAiAudits(targets.map(a => a.subId), 'Miễn kiểm AI — Bài nộp Quản trị viên (0%)');
    for (const a of targets) {
      a.aiScore = 0; a.staticScore = 0; a.behaviorScore = 0; a.riskLevel = 'clean'; a.reviewStatus = 'cleared';
      a.topReasons = '👑 Miễn kiểm AI — Bài nộp Quản trị viên (0%)';
    }
    ctx.showToast(`👑 Đã đặt AI = 0% cho toàn bộ ${cnt} bài nộp của Admin!`, 'ok', 2400);
    renderAdminShell();
  });

  $('btnAiBulkDel')?.addEventListener('click', async () => {
    const targets = Array.from(adminState.selectedAiIds).map(sid => adminState.aiAuditsMap.get(sid)).filter(Boolean);
    if (!targets.length) return;
    if (!confirm(`⚠ Xóa vĩnh viễn ${targets.length} bài nộp bị AI đã chọn & tự động tính lại điểm BXH cho học sinh?`)) return;
    const res = await adminDeleteSubmissionsAndRecalculateMulti(targets, buildProbMaxPointsMap(ctx));
    for (const t of targets) {
      adminState.aiAuditsMap.delete(t.subId);
      adminState.subsItems = adminState.subsItems.filter(x => x.id !== t.subId);
    }
    adminState.selectedAiIds.clear();
    ctx.showToast(`🗑 Đã xóa ${res.deletedCount} bài bị AI & tính lại BXH cho ${res.affectedUsers} học sinh!`, 'ok', 2800);
    renderAdminShell();
  });

  $('btnAiPurgeHigh')?.addEventListener('click', async () => {
    const targets = allAudits.filter(a => Number(a.aiScore || 0) >= 70 && a.reviewStatus !== 'cleared');
    if (!targets.length) return;
    if (!confirm(`🧹 XÓA TOÀN BỘ ${targets.length} bài nộp bị cảnh báo AI ≥ 70% (chưa minh oan) & tự động tính lại điểm BXH cho các học sinh liên quan?`)) return;
    const res = await adminDeleteSubmissionsAndRecalculateMulti(targets, buildProbMaxPointsMap(ctx));
    for (const t of targets) {
      adminState.aiAuditsMap.delete(t.subId);
      adminState.subsItems = adminState.subsItems.filter(x => x.id !== t.subId);
    }
    adminState.selectedAiIds.clear();
    ctx.showToast(`🧹 Đã dọn sạch ${res.deletedCount} bài bị AI ≥ 70% & tính lại điểm cho ${res.affectedUsers} học sinh!`, 'ok', 3200);
    renderAdminShell();
  });

  host.querySelectorAll('[data-ai-del-sub]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sid = btn.dataset.aiDelSub;
      const uid = btn.dataset.aiDelUid || '';
      if (!confirm(`Xóa vĩnh viễn bài bị AI (${sid}) và tính lại điểm BXH của học sinh?`)) return;
      btn.disabled = true;
      try {
        if (uid) await adminRevokeSubmissionsAndRecalculate(uid, [sid], buildProbMaxPointsMap(ctx));
        else await adminDeleteSubmission(sid);
        adminState.aiAuditsMap.delete(sid);
        adminState.subsItems = adminState.subsItems.filter(x => x.id !== sid);
        ctx.showToast(`🗑 Đã xóa bài bị AI (${sid}) & tính lại BXH!`, 'info', 2200);
        renderAdminShell();
      } catch (err) {
        ctx.showToast('⚠ Lỗi xóa bài: ' + err.message, 'warn', 2800);
        btn.disabled = false;
      }
    });
  });

  // Live AI Sandbox handlers (supports away-time vs code-length simulation!)
  const buildSandboxTelemetry = (code, scenario) => {
    if (!code || scenario === 'static') return null;
    const nonWs = code.replace(/\/\/.*/g, '').replace(/\s+/g, '').length;
    const lines = code.split('\n').filter(l => l.trim()).length;
    const minP = estimateMinPlausibleCodingSec(nonWs, lines);
    if (scenario === 'manual_typing') {
      return {
        hasTrackedSession: true, totalElapsedSec: 185, activeEditSec: 160, totalAwaySec: 0, lastAwayDurationSec: 0,
        typedRatio: 0.94, externalPasteRatio: 0, largestExternalPaste: 0, externalPasteCount: 0,
        blurThenPasteCount: 0, fastFullReplaceCount: 0, tabBlurCount: 0, editRatio: 0.16,
        backspaceEvents: 28, keystrokeEvents: 380, runTestCount: 3, uploadedFile: false,
        typedChars: code.length, externalPasteChars: 0,
      };
    }
    const awaySec = scenario === 'devcpp_300s' ? 300 : 15;
    return {
      hasTrackedSession: true, totalElapsedSec: awaySec + 8, activeEditSec: 4, totalAwaySec: awaySec,
      lastAwayDurationSec: awaySec, typedRatio: 0.02, externalPasteRatio: 0.96,
      largestExternalPaste: code.length, externalPasteCount: 1, blurThenPasteCount: 1,
      fastFullReplaceCount: awaySec < 40 ? 1 : 0, tabBlurCount: 1, editRatio: 0,
      runTestCount: scenario === 'devcpp_300s' ? 1 : 0, uploadedFile: false,
      typedChars: 10, externalPasteChars: code.length,
      dominantPaste: {
        len: code.length, nonWs, lines, awaySec, sinceOpenSec: awaySec + 8, minPlausibleSec: minP,
        cps: Number((nonWs / Math.max(1, awaySec)).toFixed(1)), isFullReplace: true,
      },
    };
  };

  const runSandboxEval = () => {
    const code = adminState.aiSandboxCode || '';
    if (!code.trim()) return;
    adminState.aiSandboxResult = analyzeSubmissionForAI(code, buildSandboxTelemetry(code, adminState.aiSandboxScenario));
    renderAdminAiGuardTab(host, students);
  };

  $('aiSandboxTa')?.addEventListener('input', (e) => { adminState.aiSandboxCode = e.target.value; });
  $('aiSandboxScenarioSel')?.addEventListener('change', (e) => {
    adminState.aiSandboxScenario = e.target.value;
    if (adminState.aiSandboxCode.trim()) runSandboxEval();
  });
  $('btnAiRunSandbox')?.addEventListener('click', () => {
    const code = $('aiSandboxTa')?.value || '';
    adminState.aiSandboxCode = code;
    if (!code.trim()) {
      ctx.showToast('Vui lòng dán mã C++17 vào ô thử nghiệm trước!', 'warn', 1800);
      return;
    }
    runSandboxEval();
  });
  $('btnAiSampleAi')?.addEventListener('click', () => {
    adminState.aiSandboxCode = `#include <iostream>
#include <vector>
#include <algorithm>

// Time complexity: O(N)
// Space complexity: O(N)
int main() {
    // Fast I/O
    std::ios_base::sync_with_stdio(false);
    std::cin.tie(NULL);

    // Bước 1: Đọc dữ liệu đầu vào
    int numberOfElements, brokenStepsCount;
    if (!(std::cin >> numberOfElements >> brokenStepsCount)) return 0;

    std::vector<bool> isBrokenStep(numberOfElements + 1, false);
    for (int i = 0; i < brokenStepsCount; ++i) {
        int stepIndex;
        std::cin >> stepIndex;
        isBrokenStep[stepIndex] = true;
    }

    // Bước 2: Khởi tạo mảng quy hoạch động và trường hợp cơ sở
    constexpr long long MODULO_VALUE = 1000000007;
    std::vector<long long> waysToReachStep(numberOfElements + 1, 0);
    waysToReachStep[0] = 1;

    // Bước 3: Duyệt qua các phần tử để tính số cách
    for (int currentStep = 1; currentStep <= numberOfElements; ++currentStep) {
      if (isBrokenStep[currentStep]) continue;
      waysToReachStep[currentStep] = waysToReachStep[currentStep - 1];
      if (currentStep >= 2) waysToReachStep[currentStep] = (waysToReachStep[currentStep] + waysToReachStep[currentStep - 2]) % MODULO_VALUE;
      if (currentStep >= 3) waysToReachStep[currentStep] = (waysToReachStep[currentStep] + waysToReachStep[currentStep - 3]) % MODULO_VALUE;
    }

    // In kết quả cuối cùng
    std::cout << waysToReachStep[numberOfElements] << std::endl;
    return 0;
}`;
    runSandboxEval();
  });
  $('btnAiSampleHuman')?.addEventListener('click', () => {
    adminState.aiSandboxCode = `#include <bits/stdc++.h>
using namespace std;
#define ll long long
const int maxn = 1e5 + 5;
const ll MOD = 1e9 + 7;
ll dp[maxn];
int hong[maxn];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(NULL);
    // freopen("CAUTHANG.INP", "r", stdin);
    int n, k;
    cin >> n >> k;
    for(int i=1;i<=k;i++){
        int x; cin>>x;
        hong[x]=1;
    }
    dp[0]=1;
    for(int i=1;i<=n;i++){
        if(hong[i]) continue;
        dp[i]=dp[i-1];
        if(i>=2) dp[i]=(dp[i]+dp[i-2])%MOD;
        if(i>=3) dp[i]=(dp[i]+dp[i-3])%MOD;
    }
    cout << dp[n];
    return 0;
}`;
    runSandboxEval();
  });
}

// Close student inspector on Escape key (only if subDetailModal is not open on top!)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && adminState.inspectUid) {
    const subModalOpen = $('subDetailModal')?.classList.contains('open');
    if (!subModalOpen) closeStudentInspector();
  }
});
