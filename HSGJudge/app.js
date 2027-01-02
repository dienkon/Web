// ============================================================================
//  HSG·OJ — Multi-Page Online Judge Application (LQDOJ · MarisaOJ · VNOJ Style)
//  - Multi-page hash routing: #/home, #/problems, #/contests, #/problem/:code,
//    #/submissions, #/standings, #/admin, #/proctor
//  - Hybrid Firebase Architecture:
//      * RTDB (0 Firestore reads): live locks, lazy Top-50 leaderboard,
//        paginated submissions (limitToLast(20) + endBefore), and
//        Real Exam Live Proctoring (/exam_live, /exam_actions)
//      * Firestore (strict RBAC + cache): users, protected editorials,
//        private submission_codes, teacher config/secrets
//  - IDE & Proctoring Features:
//      * Default per-test scoring mode (Chấm tỷ lệ từng test)
//      * 100% VS Code Ctrl+/ (Cmd+/) line comment toggle (min-indent aligned)
//      * Global Ctrl+S / Cmd+S interception (saves draft locally + toast)
//      * Resizable drag splitter between Problem & Code panes
//      * Fullscreen maximize code IDE + independent Problem & Code zoom
//      * Zero-clipping full-height Editorial snippets + Scrollable Submission Modal
//      * Real Exam Anti-Cheat Mode (Fullscreen lock, F12/DevTools/tab/paste guards)
//      * Admin Live Proctoring Monitor streaming students' code & violations live
// ============================================================================

import {
  safeFetch,
  safePerfNow,
  scanUserscriptEnvironment,
  verifyGodboltResponseBrand,
  readVerifiedJson,
  runGodboltCanaryCheck,
  validateCppCodeForVerdict,
  recordSubmitCadenceAndCheckBot,
  startExamTamperWatchdog,
  stopExamTamperWatchdog,
} from './security-guard.js?v=20270102a';
import {
  SUBMISSIONS_PAGE_SIZE,
  SUBMISSIONS_MAX_LOADED,
  getServerNowMs,
  registerWithUsername,
  loginWithUsername,
  logoutUser,
  subscribeAuth,
  subscribeLocks,
  subscribeLeaderboard,
  subscribeLatestSubmissions,
  fetchOlderSubmissions,
  fetchProblemSubmissions,
  fetchPublicProfileByUid,
  fetchPublicProfileByUsername,
  fetchUserRecentSubmissions,
  updateMyPublicProfileMeta,
  syncLocalRoadmapToCloudProfile,
  toLocalDateKey,
  computeActivityStreaks,
  isRoadmapCode,
  unlockAccountWithKey,
  fetchProtectedEditorial,
  fetchRoadmapSolution,
  recordCloudSubmission,
  recordTamperAlert,
  fetchPrivateSubmissionCode,
  startLiveExamSession,
  fetchUserLiveExamRecord,
  syncLiveExamState,
  pushExamViolation,
  finishLiveExamSession,
  subscribeExamAdminAction,
  adminSubscribeAllLiveExams,
  adminSendExamAction,
  adminDeleteLiveExamSession,
  adminUpdateAiAuditReview,
  adminZeroAiAudit,
  fetchCommunitySubmissionsStats,
  getCachedCommunityStats,
  clearClientCaches,
  startUserPresence,
  updateUserPresence,
  stopUserPresence,
  subscribeOnlinePresence,
} from './firebase-client.js?v=20270102a';
import {
  initChatDock,
  syncChatDockVisibility,
  notifyChatDockPresenceChanged,
  notifyChatDockAuthChanged,
  notifyChatDockRouteChanged,
  openChatDockPanel,
  openDirectChatWithUser,
  closeChatDockPanel,
  isChatDockOpen,
} from './chat-dock.js?v=20270102a';
import {
  mountProblemScratchpad,
  destroyProblemScratchpad,
  getActiveScratchpad,
} from './scratchpad.js?v=20261229a';
import {
  createEditorBehaviorTracker,
  analyzeSubmissionForAI,
  createAdminExemptAiAudit,
  formatSecBrief,
  getAiRiskMeta,
} from './ai-detector.js?v=20270101c';
import {
  CONTEST_MODES,
  encodeSubmissionScoreMode,
  parseSubmissionScoreMode,
  formatSolveDuration,
  buildAllContestsList,
} from './contests-catalog.js?v=20270101c';
import {
  renderBrandEmblemSvg,
  renderPartnerEcosystemStripHtml,
} from './brand-assets.js?v=20270101c';
import {
  openOnboardingTourModal,
  renderGuidePage,
  hasSeenOnboardingTour,
} from './onboarding-guide.js?v=20270102a';
import {
  SKILL_TOPICS,
  SKILL_TOPICS_MAP,
  VIETNAM_PROVINCE_REGIONS,
  VIETNAM_63_PROVINCES,
  normalizeViSearch,
  extractProvinceFromSourceExam,
  buildUnifiedProblemCatalog,
  getDailyChallengeProblems,
  getSmartRecommendedProblems,
} from './topics-catalog.js?v=20270101b';
import { renderSkillMapPage } from './skill-map.js?v=20270101b';
import {
  getBookmarksSet,
  isBookmarked,
  toggleBookmark,
  getProblemNote,
  saveProblemNote,
  hasProblemNote,
  getNotedCodesSet,
  isTopicTheoryChecked,
  setTopicTheoryChecked,
  getCheckedTopicsCount,
  getDailyGoalTarget,
  setDailyGoalTarget,
  triggerAcConfetti,
  buildVerdictCoachHtml,
  openHsgHandbookModal,
  buildSampleDiffHtml,
  openCommandPalette,
  closeCommandPalette,
  isCommandPaletteOpen,
  openComplexityCalculatorModal,
  openSnippetPickerModal,
} from './student-tools.js?v=20270102a';
import {
  IDE_ENVIRONMENTS,
  CPP_STANDARDS,
  getSavedIdeEnv,
  saveIdeEnv,
  getSavedCppStd,
  saveCppStd,
  getCppStdMeta,
  applyIdeEnvironmentToEditor,
  updateIdeStatusBar,
  attachEnvironmentAutocomplete,
  hasCustomTemplate,
  getSystemDefaultTemplate,
  resolveStarterTemplate,
  openCustomTemplateModal,
  closeCustomTemplateModal,
  getCodeSnapshots,
  saveCodeSnapshot,
  openSnapshotsModal,
  scanCppStaticPitfalls,
} from './ide-environments.js?v=20270102b';
import {
  mountExamCountdown,
  destroyExamCountdown,
  getSavedCustomTests,
  mountCustomTestTools,
  mountStressTestPanel,
  getActiveVirtualContest,
  clearActiveVirtualContest,
  createVirtualContest,
  pickVirtualContestProblems,
  renderVirtualContestCardHtml,
} from './study-powertools.js?v=20270102a';
import {
  COMPETITIVE_TIERS,
  COMPETITIVE_OUTFITS,
  COMPETITIVE_TITLES,
  COMPETITIVE_BANNERS,
  COMPETITIVE_AURAS,
  getCompetitiveTier,
  parseAvatarColorMeta,
  packAvatarColorMeta,
  saveLocalOutfit,
  saveLocalCosmetics,
  resolveUserOutfitId,
  resolveUserTitle,
  resolveUserBanner,
  resolveUserAura,
  buildBannerStyleAttr,
  renderVipTitlePillHtml,
  renderRankCrestSvg,
  renderCostumedAvatarSvg,
  renderRankTitleBadgeHtml,
  renderHonorBadgesHtml,
  openRankArmoryModal,
  openHeroShowcaseOverlay,
  openRivalDuelModal,
  launchArenaParticlesCanvas,
  triggerRankUpCelebration,
} from './rank-showcase.js?v=20270101d';
import {
  openProblemPdfModal,
} from './problem-pdf.js?v=20261231e';
import {
  openShareProblemModal,
  openShareExamModal,
} from './share-tools.js?v=20261231e';

const STORAGE_CODE_PREFIX = 'hsgoj_code_v2_';
const STORAGE_REAL_EXAM_USED_PREFIX = 'hsgoj_real_exam_used_v1_';
const STORAGE_RECENT_WORK_KEY = 'hsgoj_recent_work_v1';
const STORAGE_RECENT_DISMISSED_KEY = 'hsgoj_recent_dismissed_v1';
const STORAGE_SERVER_KEY = 'hsgoj_server_url_v2';
const STORAGE_THEME_KEY = 'hsgoj_theme_v2';
const STORAGE_PROB_FONT_KEY = 'hsgoj_prob_font_v2';
const STORAGE_CODE_FONT_KEY = 'hsgoj_code_font_v2';
const STORAGE_SPLIT_RATIO_KEY = 'hsgoj_split_ratio_v2';
const STORAGE_CONSOLE_H_KEY = 'hsgoj_console_height_v1';
const STORAGE_ROADMAP_PROGRESS_KEY = 'hsgoj_roadmap_progress_v2';
const STORAGE_ROADMAP_SUBS_KEY = 'hsgoj_roadmap_subs_v2';
const STORAGE_LOCAL_ACTIVITY_KEY = 'hsgoj_local_activity_v1';

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

const DEFAULT_PROB_FONT = 14;
const DEFAULT_CODE_FONT = 14;
const DEFAULT_SPLIT_LEFT = 46;

function clampNum(v, min, max, fallback) {
  if (v === null || v === undefined || String(v).trim() === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

const state = {
  exams: [],
  allContests: [], // All 17 contests (5 official + 12 curated extra!)
  contestFilter: 'ALL',
  problemsMap: new Map(), // code -> { exam, prob, idx }
  communityStats: null,   // { problemStats: Map, userBonusMap: Map, totalSubmissions }
  zenMode: false,         // Focus/Zen Mode in Problem IDE (Alt+Z)
  roadmapData: null,
  roadmapChaptersMap: new Map(), // CH01..CH12 -> chapter index
  roadmapLessonsMap: new Map(),  // L01..L99 -> { chapter, lesson }
  roadmapProblemsMap: new Map(), // B01_01.. -> { chapter, lesson, meta, isRoadmap: true }
  aliasToCodeMap: new Map(),     // THEDUTHIHSG / BIENDOI -> B01_01 / B02_05
  roadmapChapterDetailsCache: new Map(), // CH01 -> { code -> full prob }
  roadmapLessonTestsCache: new Map(),    // L01 -> { code -> 20-test suite }
  problemCatalog: null,                  // Unified problem catalog + topic index
  behaviorTracker: null,                 // Silent Anti-AI editor behavior tracker (active problem)
  practiceWatch: { elapsedSec: 0, running: false, timerId: null, probCode: '' },
  roadmapProgress: loadJsonStorage(STORAGE_ROADMAP_PROGRESS_KEY, { done: {}, scores: {} }),
  roadmapSubs: loadJsonStorage(STORAGE_ROADMAP_SUBS_KEY, {}),
  localActivity: loadJsonStorage(STORAGE_LOCAL_ACTIVITY_KEY, {}),
  expandedLessonIds: new Set(['L01', 'L02']),
  roadmapFilters: {
    chapter: 'CH01',
    search: '',
    tier: 'ALL',
    status: 'ALL',
    source: 'ALL',   // 'ALL' | 'provincial' | 'original'
    province: 'ALL', // 'ALL' | province name from VIETNAM_63_PROVINCES
  },
  user: null,             // Firebase user profile or null
  myPublicProfile: null,  // RTDB public/profiles/{uid}
  locks: { globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: {} },
  leaderboard: [],
  subLiveLatest: [],      // RTDB latest 20 submissions
  subOlderPages: [],      // RTDB paginated older submissions
  subHasMore: true,
  subLoadingMore: false,
  problemSubsCache: new Map(), // probCode -> last 20 RTDB submissions
  unsubLeaderboard: null,
  unsubSubmissions: null,
  unsubProctor: null,
  unsubPresence: null,
  onlineUsers: [],
  presenceMode: 'rtdb',
  onlineDockOpen: false,
  onlineDockFilter: 'all', // 'all' | 'coding'
  standingsAnimKey: 0,
  proctorSessions: [],
  proctorSelectedUid: null,
  proctorViewingProb: null,
  proctorFilter: 'ALL',
  proctorCm: null,
  apiBase: '',
  engineMode: 'checking', // 'local' | 'cloud'
  route: { page: 'home', param: '' },
  cmEditor: null,
  cmAutocomplete: null,
  ideEnv: getSavedIdeEnv(),
  cppStd: getSavedCppStd(),
  activeProblemRef: null,
  staticScanTimer: null,
  staticFindings: [],
  modalCm: null,
  activeProblemTab: 'statement',
  activeConsoleTab: 'verdict',
  mobilePane: 'statement', // 'statement' | 'code' | 'console' (used on <= 960px)
  scoreMode: 'test',      // Default: per-test scoring!
  lastVerdict: null,
  ideFullscreen: false,
  consoleCollapsed: false,
  probFontSize: clampNum(localStorage.getItem(STORAGE_PROB_FONT_KEY), 11, 24, DEFAULT_PROB_FONT),
  codeFontSize: clampNum(localStorage.getItem(STORAGE_CODE_FONT_KEY), 10, 26, DEFAULT_CODE_FONT),
  splitLeftPct: clampNum(localStorage.getItem(STORAGE_SPLIT_RATIO_KEY), 24, 74, DEFAULT_SPLIT_LEFT),
  consoleHeightPx: clampNum(localStorage.getItem(STORAGE_CONSOLE_H_KEY), 145, 520, 225),
  modalCodeFontSize: 13.5,
  contestTimer: null, // { examId, endAt, intervalId }
  pendingRealExamId: null,
  realExam: {
    active: false,
    starting: false,
    enteredFullscreen: false,
    graceUntil: 0,
    baseDw: 0,
    baseDh: 0,
    baseCaptured: false,
    examId: '',
    allowedProbs: [],
    startedAt: 0,
    endAt: 0,
    maxViolations: 5,
    violationsCount: 0,
    violations: [],
    lockedByViolation: false,
    examScores: {},
    sessionCodes: {},
    blankCodes: {},
    submittedCodes: {},
    probScoringRules: {},
    isFirstRealExamForContest: true,
    isGrading: false,
    acLockedProbs: new Set(),
    submittedProbs: new Set(),
    timerId: null,
    heartbeatId: null,
    devtoolsId: null,
    codeSyncTimer: null,
    unsubAdminAction: null,
    lastViolationTs: 0,
    lastDevtoolsTs: 0,
    internalClipboard: '',
  },
  realExamLiveRecord: null,
  filters: {
    search: '',
    exam: 'ALL',
    diff: 'ALL',
    status: 'ALL',
    probTab: 'catalog',       // 'catalog' | 'provinces' | 'topics' | 'saved'
    probKind: 'ALL',          // 'ALL' | 'provincial' | 'exam' | 'roadmap'
    probProvince: 'ALL',      // 'ALL' | province name
    probTopics: [],           // selected SKILL_TOPICS ids (multi-select)
    probTag: '',              // exact raw tag filter
    probTier: 'ALL',          // 'ALL' | 'tier-novice' .. 'tier-expert'
    probSort: 'default',      // 'default' | 'rating_asc' | 'rating_desc' | 'name_asc'
    probPage: 1,
    probTopicDrawerOpen: false,
    provRegion: 'ALL',        // 'ALL' | 'north' | 'central' | 'south'
    provSearch: '',
    provStatus: 'ALL',        // 'ALL' | 'todo' | 'started'
    subUser: '',
    subKind: 'ALL',
    subProb: '',
    subVerdict: 'ALL',
    lbMode: 'TOTAL',
    lbExam: 'ALL',
  },
};

function $(id) { return document.getElementById(id); }

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cleanBackticks(html) {
  return String(html || '').replace(/`([^`\n]+)`/g, '<code class="inline">$1</code>');
}

function renderMath(el) {
  if (!el || typeof window.renderMathInElement !== 'function') return;
  try {
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
      ],
      throwOnError: false,
    });
  } catch (_) {}
}

function showToast(message, kind = 'info', durationMs = 2400) {
  const stack = $('toastStack');
  if (!stack) return;
  while (stack.children.length >= 3) stack.removeChild(stack.firstChild);
  const el = document.createElement('div');
  el.className = 'toast-item' + (kind === 'ok' ? ' toast-ok' : (kind === 'warn' ? ' toast-warn' : ''));
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.2s, transform 0.2s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 220);
  }, durationMs);
}

function isAdmin() {
  return !!(state.user && state.user.role === 'admin');
}

function isEditorialUnlockedForUser(probCode) {
  if (state.realExam.active) return false; // Strictly locked during Real Exam!
  if (isAdmin()) return true;
  if (!state.user) return false;
  if (state.locks.globalUnlockAll) return true;
  if (state.locks.unlockedProblems && state.locks.unlockedProblems[probCode]) return true;
  if (state.user.unlockedByKey) return true;
  if (state.locks.autoUnlockOnAC && state.user.acProblems && state.user.acProblems[probCode]) return true;
  return false;
}

function getUserProblemScore(probCode) {
  if (!state.user) return null;
  const pubV = state.myPublicProfile?.examScores?.[probCode];
  const fsV = state.user.bestScores?.[probCode];
  const hasPub = typeof pubV === 'number';
  const hasFs = typeof fsV === 'number';
  if (hasPub && hasFs) return Math.max(pubV, fsV);
  if (hasPub) return pubV;
  if (hasFs) return fsV;
  return null;
}

function formatScoreSmart(val) {
  const n = Number(val || 0);
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  if (Math.abs(n * 10 - Math.round(n * 10)) < 1e-4) return n.toFixed(1);
  return n.toFixed(2);
}

function isUserProblemAC(probCode) {
  if (state.roadmapProblemsMap.has(probCode)) {
    return isRoadmapCodeDone(probCode);
  }
  if (!state.user) return false;
  if (state.user.acProblems && state.user.acProblems[probCode]) return true;
  const info = state.problemsMap.get(probCode);
  if (!info) return false;
  const maxP = parseFloat(String(info.prob.points).replace(',', '.')) || 7;
  const s = getUserProblemScore(probCode);
  return s !== null && s >= maxP - 1e-6;
}

function getProbDisplayCode(probOrCode) {
  if (!probOrCode) return '';
  if (typeof probOrCode === 'object') {
    if (probOrCode.alias) return probOrCode.alias;
    const c = probOrCode.code || '';
    return state.roadmapProblemsMap.get(c)?.meta?.alias || c;
  }
  const code = String(probOrCode);
  return state.roadmapProblemsMap.get(code)?.meta?.alias || code;
}

function getProbSourceExam(probOrCode) {
  if (!probOrCode) return '';
  if (typeof probOrCode === 'object' && probOrCode.sourceExam) return probOrCode.sourceExam;
  const code = typeof probOrCode === 'object' ? (probOrCode.code || '') : String(probOrCode);
  return state.roadmapProblemsMap.get(code)?.meta?.sourceExam || '';
}

function getRoadmapProblemMaxPoints(probOrCode) {
  if (!probOrCode) return 100;
  if (typeof probOrCode === 'object' && Number(probOrCode.points) > 0) return Number(probOrCode.points);
  const code = typeof probOrCode === 'object' ? (probOrCode.code || '') : String(probOrCode);
  const metaPts = Number(state.roadmapProblemsMap.get(code)?.meta?.points || 0);
  return metaPts > 0 ? metaPts : 100;
}

function resolveProbRouteCode(raw) {
  const s = String(raw || '').trim();
  if (!s) return s;
  if (state.problemsMap.has(s) || state.roadmapProblemsMap.has(s)) return s;
  const up = s.toUpperCase();
  if (state.problemsMap.has(up) || state.roadmapProblemsMap.has(up)) return up;
  if (state.aliasToCodeMap.has(up)) return state.aliasToCodeMap.get(up);
  return s;
}

// --------------------- Recent Unfinished Work Tracker (Home Dashboard) ---------------------
function loadRecentWorkList() {
  const arr = loadJsonStorage(STORAGE_RECENT_WORK_KEY, []);
  return Array.isArray(arr) ? arr : [];
}

function saveRecentWorkList(list) {
  try { localStorage.setItem(STORAGE_RECENT_WORK_KEY, JSON.stringify(list.slice(0, 18))); } catch (_) {}
}

function loadRecentDismissedMap() {
  const obj = loadJsonStorage(STORAGE_RECENT_DISMISSED_KEY, {});
  return (obj && typeof obj === 'object') ? obj : {};
}

function saveRecentDismissedMap(obj) {
  try { localStorage.setItem(STORAGE_RECENT_DISMISSED_KEY, JSON.stringify(obj)); } catch (_) {}
}

function touchRecentWork(code, patch = {}) {
  if (!code || state.realExam.active) return;
  if (isUserProblemAC(code)) {
    removeRecentWork(code);
    return;
  }
  const list = loadRecentWorkList();
  const idx = list.findIndex(x => x && x.code === code);
  const prev = idx >= 0 ? list[idx] : { code, ts: Date.now(), lastVerdict: '', bestPts: null, maxPts: null, acTests: 0, totalTests: 20, edited: false };
  const merged = {
    ...prev,
    ...patch,
    code,
    ts: Date.now(),
    edited: Boolean(prev.edited || patch.edited),
  };
  if (idx >= 0) list.splice(idx, 1);
  list.unshift(merged);
  saveRecentWorkList(list);

  // Clear dismissed flag when user actively re-opens or edits the problem
  const dism = loadRecentDismissedMap();
  if (dism[code]) {
    delete dism[code];
    saveRecentDismissedMap(dism);
  }
}

function removeRecentWork(code) {
  if (!code) return;
  const list = loadRecentWorkList().filter(x => x && x.code !== code);
  saveRecentWorkList(list);
}

function dismissRecentWork(code) {
  if (!code) return;
  removeRecentWork(code);
  const dism = loadRecentDismissedMap();
  dism[code] = Date.now();
  saveRecentDismissedMap(dism);
}

function formatRelativeTimeVi(ts) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts || 0)) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  const days = Math.floor(diffSec / 86400);
  return days === 1 ? 'Hôm qua' : `${days} ngày trước`;
}

function getUnfinishedRecentWork(limit = 6) {
  const dismissed = loadRecentDismissedMap();
  const byCode = new Map();

  // 1. Explicitly tracked recent work (most accurate timestamps + verdicts)
  for (const item of loadRecentWorkList()) {
    if (!item?.code) continue;
    byCode.set(item.code, { ...item });
  }

  // 2. Hydrate from existing local code drafts (hsgoj_code_v2_*) if user hasn't dismissed them
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(STORAGE_CODE_PREFIX)) continue;
      const code = k.slice(STORAGE_CODE_PREFIX.length);
      if (!code || byCode.has(code) || dismissed[code]) continue;
      const raw = localStorage.getItem(k) || '';
      if (raw.trim().length > 40) {
        byCode.set(code, { code, ts: Date.now() - 3600 * 1000, lastVerdict: '', bestPts: null, maxPts: null, edited: true });
      }
    }
  } catch (_) {}

  // 3. Hydrate partial-score problems from Cloud (if logged in) or localStorage (if guest)
  const rmScores = (state.user && state.myPublicProfile)
    ? (state.myPublicProfile.roadmapScores || {})
    : (state.roadmapProgress?.scores || {});
  for (const [code, sc] of Object.entries(rmScores)) {
    if (Number(sc) > 0 && !isUserProblemAC(code) && !dismissed[code]) {
      const cur = byCode.get(code) || { code, ts: Date.now() - 7200 * 1000, edited: true };
      cur.bestPts = Math.max(Number(cur.bestPts || 0), Number(sc));
      cur.maxPts = getRoadmapProblemMaxPoints(code);
      byCode.set(code, cur);
    }
  }

  const out = [];
  for (const [code, item] of byCode.entries()) {
    if (isUserProblemAC(code)) continue;
    const exInfo = state.problemsMap.get(code);
    const rmInfo = state.roadmapProblemsMap.get(code);
    if (!exInfo && !rmInfo) continue;
    const isRm = Boolean(rmInfo);
    const meta = isRm ? rmInfo.meta : exInfo.prob;
    const sc = isRm ? getRoadmapItemScore(code) : getUserProblemScore(code);
    const maxPts = isRm ? getRoadmapProblemMaxPoints(code) : (parseFloat(String(meta.points).replace(',', '.')) || 7);
    const bestPts = sc !== null ? Number(sc) : (typeof item.bestPts === 'number' ? item.bestPts : null);
    out.push({
      code,
      displayCode: getProbDisplayCode(code),
      name: meta.name || code,
      rating: isRm ? Number(meta.rating || 1000) : (meta.diffClass === 'diff-easy' ? 1100 : (meta.diffClass === 'diff-med' ? 1350 : 1600)),
      tierClass: isRm ? (meta.tierClass || 'tier-basic') : (meta.diffClass === 'diff-easy' ? 'tier-basic' : (meta.diffClass === 'diff-med' ? 'tier-medium' : 'tier-hard')),
      sourceExam: getProbSourceExam(code),
      sourceTag: isRm ? `CĐ ${String(rmInfo.lesson.num).padStart(2, '0')}` : `Đề ${exInfo.exam.num}`,
      lastVerdict: item.lastVerdict || '',
      bestPts,
      maxPts,
      edited: Boolean(item.edited || bestPts !== null),
      ts: Number(item.ts || 0),
    });
  }

  out.sort((a, b) => b.ts - a.ts);
  return out.slice(0, limit);
}

// --------------------- Grand Opening Entrance Effect (VIP Particle Stage) ---------------------
function playGrandEntranceCurtain({
  kicker = 'HSG·OJ COMPETITIVE SEASON 2026',
  title = '⚔ ĐẤU TRƯỜNG XẾP HẠNG HSG·OJ',
  subtitle = '2.000 Bài Tập · 14 Bậc Rank · 22 Chiến Giáp · 12 Hào Quang VFX · 32 Danh Hiệu · 20 Banner VIP',
  tier = null,
} = {}) {
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    if (state.realExam.active) return;
    const old = document.getElementById('grandEntranceCurtain');
    if (old) old.remove();
    const crestTier = tier || COMPETITIVE_TIERS[COMPETITIVE_TIERS.length - 1];
    const el = document.createElement('div');
    el.id = 'grandEntranceCurtain';
    el.className = 'grand-entrance-curtain vip-curtain';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="grand-entrance-beam"></div>
      <div class="grand-entrance-core">
        <div class="grand-entrance-ring"></div>
        <div class="grand-entrance-ring ring-2"></div>
        <div class="grand-entrance-crest-duo">
          <span class="ge-brand-crest">${renderBrandEmblemSvg(68)}</span>
          <span class="ge-rank-crest">${renderRankCrestSvg(crestTier, 102)}</span>
        </div>
        <div class="grand-entrance-kicker">${escapeHtml(kicker)}</div>
        <div class="grand-entrance-title">${escapeHtml(title)}</div>
        <div class="grand-entrance-sub">${escapeHtml(subtitle)}</div>
      </div>`;
    document.body.appendChild(el);
    launchArenaParticlesCanvas(el, { count: 66, durationMs: 1350 });
    const cleanup = () => { try { el.remove(); } catch (_) {} };
    el.addEventListener('animationend', (e) => { if (e.target === el) cleanup(); }, { once: true });
    setTimeout(cleanup, 1450);
  } catch (_) {}
}

function saveRoadmapProgress() {
  try { localStorage.setItem(STORAGE_ROADMAP_PROGRESS_KEY, JSON.stringify(state.roadmapProgress)); } catch (_) {}
}

function saveRoadmapSubs() {
  try { localStorage.setItem(STORAGE_ROADMAP_SUBS_KEY, JSON.stringify(state.roadmapSubs)); } catch (_) {}
}

function saveLocalActivity() {
  try { localStorage.setItem(STORAGE_LOCAL_ACTIVITY_KEY, JSON.stringify(state.localActivity)); } catch (_) {}
}

function recordLocalActivityHit(verdict, ptsGain = 0) {
  const dayKey = toLocalDateKey(new Date());
  const cur = state.localActivity[dayKey] || { subs: 0, ac: 0, pts: 0 };
  state.localActivity[dayKey] = {
    subs: Number(cur.subs || 0) + 1,
    ac: Number(cur.ac || 0) + (verdict === 'AC' ? 1 : 0),
    pts: Number((Number(cur.pts || 0) + Math.max(0, Number(ptsGain) || 0)).toFixed(2)),
  };
  saveLocalActivity();
}

function isRoadmapCodeDone(code) {
  // When signed in and Cloud RTDB profile is loaded, treat Cloud as single source of truth (no cross-account localStorage bleed!)
  if (state.user && state.myPublicProfile) {
    return Boolean(state.myPublicProfile.roadmapDone?.[code]);
  }
  return Boolean(state.roadmapProgress?.done?.[code]);
}

function isRoadmapItemDone(item) {
  return isRoadmapCodeDone(typeof item === 'string' ? item : item?.code);
}

function getRoadmapItemScore(code) {
  if (state.user && state.myPublicProfile) {
    const cloudV = state.myPublicProfile.roadmapScores?.[code];
    return typeof cloudV === 'number' ? cloudV : null;
  }
  const localV = state.roadmapProgress?.scores?.[code];
  return typeof localV === 'number' ? localV : null;
}

function getRankTitleInfo(totalPoints, solvedCount = 0) {
  return getCompetitiveTier(totalPoints, solvedCount);
}

function getAvatarBg(colorStr, seedStr = 'U') {
  return parseAvatarColorMeta(colorStr, seedStr).color;
}

function getUserContestBonusInfo(uid) {
  if (!uid) return { contestBonusPoints: 0, realExamAcCount: 0, realExamUsedProbs: [], realExamUsedExams: [], strictAcCount: 0, timedAcCount: 0, avgSolveSec: 0 };
  const stats = state.communityStats || getCachedCommunityStats();
  const info = stats?.userBonusMap?.get(uid);
  return info || { contestBonusPoints: 0, realExamAcCount: 0, realExamUsedProbs: [], realExamUsedExams: [], strictAcCount: 0, timedAcCount: 0, avgSolveSec: 0 };
}

function getProblemCommunityStat(probCode) {
  const stats = state.communityStats || getCachedCommunityStats();
  return stats?.problemStats?.get(probCode) || { solvedUsersCount: 0, totalAttempts: 0, acAttempts: 0, acRatePct: 0, avgSolveSec: 0, bestSolveSec: 0 };
}

async function ensureCommunityStatsLoaded(forceRefresh = false) {
  try {
    const res = await fetchCommunitySubmissionsStats(forceRefresh);
    state.communityStats = res;
    renderAuthHeader();
    notifyChatDockAuthChanged();
    if (state.route.page === 'problems') renderProblemsTableBody();
    else if (state.route.page === 'standings') renderStandingsPage(false, false);
    else if (state.route.page === 'contests') renderContestsPage();
    else if (state.route.page === 'home') renderHomePage();
    else if (state.route.page === 'profile') renderProfilePage(state.route.param || '');
    else if (state.route.page === 'problem' && state.activeProblemRef) {
      const host = $('probCommunityStrip');
      if (host) host.innerHTML = buildProblemCommunityStripHtml(state.activeProblemRef.code);
    }
    return res;
  } catch (_) {
    return state.communityStats;
  }
}

function buildProblemCommunityStripHtml(probCode) {
  const st = getProblemCommunityStat(probCode);
  const rateCls = st.totalAttempts === 0 ? '' : (st.acRatePct >= 60 ? 'is-high' : (st.acRatePct >= 30 ? 'is-mid' : 'is-low'));
  return `
    <span class="tag-chip mono comm-stat-chip" title="Số người đã hoàn thành (AC) bài này">👥 <strong>${st.solvedUsersCount}</strong> người AC</span>
    <span class="tag-chip mono comm-stat-chip" title="Tổng số lượt nộp bài này">📝 <strong>${st.totalAttempts}</strong> lượt làm</span>
    <span class="tag-chip mono comm-stat-chip ${rateCls}" title="Tỷ lệ hoàn thành AC">🎯 <strong>${st.totalAttempts > 0 ? st.acRatePct + '%' : '—'}</strong> AC</span>
    ${st.avgSolveSec > 0 ? `<span class="tag-chip mono comm-stat-chip" title="Thời gian làm trung bình của các lượt AC">⏱ TB ${formatSolveDuration(st.avgSolveSec)}</span>` : ''}`;
}

function getAllContestsSafe() {
  if (!state.allContests.length && state.exams.length) {
    state.allContests = buildAllContestsList(state.exams, state.roadmapProblemsMap);
  }
  return state.allContests;
}

function getActiveContestMultiplierForProblem(probCode) {
  if (state.realExam.active && state.realExam.allowedProbs.includes(probCode)) {
    const rule = state.realExam.probScoringRules?.[probCode];
    if (rule?.tier === 'first_x10') {
      return { mode: 'real', multiplier: 10, contestId: state.realExam.examId || 'REAL_EXAM', label: 'Thi thật Lần đầu · ×10' };
    }
    if (rule?.tier === 'already_ac') {
      return { mode: 'real_repeat_ac', multiplier: 1, contestId: state.realExam.examId || 'REAL_EXAM', label: 'Thi lại · Đã AC (+0đ)' };
    }
    return { mode: 'real_retry', multiplier: 1, contestId: state.realExam.examId || 'REAL_EXAM', label: 'Thi lại · ×1 (Không ×10)' };
  }
  const ct = state.contestTimer;
  if (ct && ct.endAt > Date.now()) {
    const allowed = Array.isArray(ct.allowedProbs) ? ct.allowedProbs : [];
    if (!allowed.length || allowed.includes(probCode)) {
      const mult = Number(ct.multiplier) >= 4 ? 4 : 3;
      const mode = mult >= 4 ? 'strict' : 'timed';
      return {
        mode,
        multiplier: mult,
        contestId: ct.examId || 'CONTEST',
        label: mult >= 4 ? 'Thi chặt ×4' : 'Thi thử ×3',
      };
    }
  }
  return { mode: 'practice', multiplier: 1, contestId: '', label: 'Luyện tập ×1' };
}

function computeEffectiveUserPoints(u, commBonusInfo = null) {
  const hasExamField = typeof u?.examPoints === 'number';
  const hasRmField = typeof u?.roadmapPoints === 'number';
  const scoresMap = u?.examScores || u?.scores || null;
  const rmScoresMap = u?.roadmapScores || null;
  const examPts = hasExamField
    ? Number(u.examPoints)
    : (scoresMap ? Object.values(scoresMap).reduce((s, v) => s + (Number(v) || 0), 0) : 0);
  const rmPts = hasRmField
    ? Number(u.roadmapPoints)
    : (rmScoresMap ? Object.values(rmScoresMap).reduce((s, v) => s + (Number(v) || 0), 0) : 0);
  const storedBonus = Number(u?.contestBonusPoints || 0);
  let basePts = Number((examPts + rmPts).toFixed(2));
  if (!hasExamField && !hasRmField && !scoresMap && !rmScoresMap && typeof u?.totalPoints === 'number') {
    basePts = Math.max(0, Number((Number(u.totalPoints) - storedBonus).toFixed(2)));
  }
  const hasCommLoaded = Boolean(state.communityStats);
  const commBonus = Number(commBonusInfo?.contestBonusPoints || 0);
  const bonusPts = hasCommLoaded
    ? (commBonus > 0 ? commBonus : storedBonus)
    : (commBonus > 0 ? commBonus : storedBonus);
  const totalPts = Number((basePts + bonusPts).toFixed(2));
  const realExamAcCount = hasCommLoaded
    ? Math.max(Number(commBonusInfo?.realExamAcCount || 0), Number(u?.realExamAcCount || 0))
    : Number(u?.realExamAcCount || commBonusInfo?.realExamAcCount || 0);
  return {
    examPts: Number(examPts.toFixed(2)),
    rmPts: Number(rmPts.toFixed(2)),
    basePts,
    bonusPts: Number(bonusPts.toFixed(2)),
    totalPts,
    realExamAcCount,
  };
}

function getMyTotalStats() {
  const pub = state.myPublicProfile;
  const bonusInfo = getUserContestBonusInfo(state.user?.uid);
  if (pub && typeof pub.totalPoints === 'number') {
    const eff = computeEffectiveUserPoints(pub, bonusInfo);
    return {
      basePoints: eff.basePts,
      contestBonusPoints: eff.bonusPts,
      totalPoints: eff.totalPts,
      solvedCount: Number(pub.solvedCount || 0),
      realExamAcCount: eff.realExamAcCount,
      avgSolveSec: Number(bonusInfo.avgSolveSec || 0),
      avatarColor: pub.avatarColor || '#2563eb',
    };
  }
  const bonus = Number(bonusInfo.contestBonusPoints || 0);
  const examPts = Object.values(state.user?.bestScores || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const rmPts = Object.values(state.roadmapProgress?.scores || {}).reduce((s, v) => s + (Number(v) || 0), 0);
  const examAc = Object.values(state.user?.acProblems || {}).filter(Boolean).length;
  const rmAc = Object.values(state.roadmapProgress?.done || {}).filter(Boolean).length;
  const basePts = Number((examPts + rmPts).toFixed(2));
  return {
    basePoints: basePts,
    contestBonusPoints: bonus,
    totalPoints: Number((basePts + bonus).toFixed(2)),
    solvedCount: examAc + rmAc,
    realExamAcCount: Number(bonusInfo.realExamAcCount || 0),
    avgSolveSec: Number(bonusInfo.avgSolveSec || 0),
    avatarColor: pub?.avatarColor || '#2563eb',
  };
}

function getEffectiveOnlineUsers() {
  const byUid = new Map();
  for (const u of (state.onlineUsers || [])) {
    if (u && u.uid) byUid.set(u.uid, { ...u, isRecentFallback: false });
  }
  // If RTDB /public/presence rules aren't deployed yet, enrich with recently active students from leaderboard (<= 15m)
  if (state.presenceMode === 'fallback' && Array.isArray(state.leaderboard)) {
    const cutoff = Date.now() - 15 * 60 * 1000;
    for (const lb of state.leaderboard) {
      if (lb?.uid && !byUid.has(lb.uid) && Number(lb.updatedAt || 0) >= cutoff) {
        byUid.set(lb.uid, {
          uid: lb.uid,
          username: lb.username,
          displayName: lb.displayName || lb.username,
          activity: 'Vừa luyện tập gần đây',
          state: 'browsing',
          probCode: '',
          avatarColor: lb.avatarColor || '#2563eb',
          totalPoints: Number(lb.totalPoints || 0),
          solvedCount: Number(lb.solvedCount || 0),
          lastSeen: Number(lb.updatedAt || Date.now()),
          isRecentFallback: true,
        });
      }
    }
  }
  return Array.from(byUid.values());
}

function getOnlineByUidMap() {
  const map = new Map();
  for (const u of getEffectiveOnlineUsers()) {
    if (u.uid) map.set(u.uid, u);
  }
  return map;
}

function buildRoutePresencePatch(overridePatch = {}) {
  const myStats = getMyTotalStats();
  const base = {
    displayName: state.myPublicProfile?.displayName || state.user?.displayName || state.user?.username || 'Thí sinh',
    avatarColor: myStats.avatarColor,
    totalPoints: myStats.totalPoints,
    solvedCount: myStats.solvedCount,
    probCode: '',
    probName: '',
    state: 'browsing',
    activity: 'Đang trực tuyến',
  };

  if (state.realExam.active) {
    const activeProb = state.route.page === 'problem' ? (state.route.param || state.realExam.allowedProbs[0] || '') : '';
    base.state = 'exam';
    base.probCode = activeProb;
    base.activity = `Đang thi thật ${state.realExam.examId.replace('_', ' ')}${activeProb ? ` · ${activeProb}` : ''}`;
  } else if (state.route.page === 'problem') {
    const code = resolveProbRouteCode(state.route.param || state.activeProblemRef?.code || 'CHIA3');
    const dispCode = getProbDisplayCode(code);
    const info = state.problemsMap.get(code) || state.roadmapProblemsMap.get(code);
    const pName = state.activeProblemRef?.name || info?.prob?.name || info?.meta?.name || '';
    base.state = 'coding';
    base.probCode = code;
    base.probName = pName;
    base.activity = `Đang làm ${dispCode}`;
  } else if (state.route.page === 'standings') {
    base.state = 'standings';
    base.activity = 'Đang xem Bảng xếp hạng';
  } else if (state.route.page === 'map') {
    base.state = 'browsing';
    base.activity = 'Đang xem Bản đồ Kỹ năng';
  } else if (state.route.page === 'roadmap') {
    base.state = 'browsing';
    base.activity = 'Đang xem Lộ trình chuyên đề';
  } else if (state.route.page === 'contests') {
    base.state = 'browsing';
    base.activity = 'Đang chọn Đề thi thử';
  } else if (state.route.page === 'problems') {
    base.state = 'browsing';
    base.activity = 'Đang tìm bài tập';
  } else if (state.route.page === 'profile') {
    base.state = 'browsing';
    base.activity = 'Đang xem Hồ sơ cá nhân';
  }

  return { ...base, ...overridePatch };
}

function syncCurrentUserPresence(overridePatch = {}) {
  if (!state.user || !state.user.uid) return;
  updateUserPresence(state.user, buildRoutePresencePatch(overridePatch));
}

function computeMyCosmeticExtraMetrics() {
  const pub = state.myPublicProfile || {};
  const bonus = state.user?.uid ? getUserContestBonusInfo(state.user.uid) : {};
  const chAcMap = {};
  let hardAcCount = 0;
  let eliteAcCount = 0;
  let chapters35Count = 0;
  let chapters50Count = 0;
  const provSet = new Set();

  const chapters = (state.roadmapData?.chapters || []).filter(c => c.ready);
  for (const ch of chapters) {
    let chTot = 0;
    let chAc = 0;
    for (const l of (ch.lessons || [])) {
      for (const p of (l.problems || [])) {
        chTot++;
        const done = Boolean(pub.roadmapDone?.[p.code] || state.roadmapProgress?.[p.code]?.done);
        if (done) {
          chAc++;
          const r = Number(p.rating || 0);
          if (r >= 1450) hardAcCount++;
          if (r >= 1750) eliteAcCount++;
          if (p.sourceExam) {
            const pr = extractProvinceFromSourceExam(p.sourceExam);
            if (pr) provSet.add(pr);
          }
        }
      }
    }
    chAcMap[ch.id] = chAc;
    if (chTot > 0) {
      const ratio = chAc / chTot;
      if (ratio >= 0.35) chapters35Count++;
      if (ratio >= 0.50) chapters50Count++;
    }
  }

  let examPoints = Number(pub.examPoints || 0);
  let examSolved = Number(pub.examSolved || 0);
  if (!examPoints && state.exams?.length) {
    let ep = 0, es = 0;
    for (const ex of state.exams) {
      for (const p of ex.problems) {
        const sc = getUserProblemScore(p.code) || 0;
        const mp = parseFloat(String(p.points).replace(',', '.')) || 7;
        ep += sc;
        if (sc >= mp - 1e-6) es++;
      }
    }
    examPoints = Number(ep.toFixed(2));
    examSolved = es;
  }

  return {
    examPoints,
    examSolved,
    strictAc: Number(bonus?.strictAcCount || 0),
    totalSubs: Number(pub.totalSubs || 0),
    acSubs: Number(pub.acSubs || 0),
    provincesCount: provSet.size,
    hardAcCount,
    eliteAcCount,
    chapters35Count,
    chapters50Count,
    chAcMap,
  };
}

function openMyArmory(initialTab = 'outfits') {
  const stats = getMyTotalStats();
  const myRankIdx = state.user ? state.leaderboard.findIndex(x => x.uid === state.user.uid) : -1;
  const extraMetrics = computeMyCosmeticExtraMetrics();
  openRankArmoryModal({
    userProfile: state.user,
    myPublicProfile: state.myPublicProfile,
    totalPoints: stats.totalPoints,
    solvedCount: stats.solvedCount,
    realExamAc: stats.realExamAcCount || 0,
    rankIndex: myRankIdx,
    isAdmin: isAdmin(),
    extraMetrics,
    initialTab,
    onOpenAuth: () => openAuthModal('register'),
    onEquipCosmetics: async ({ outfitId, titleId, bannerId, auraId }) => {
      const uname = state.user?.username || 'thi_sinh';
      saveLocalOutfit(uname, outfitId);
      saveLocalCosmetics(uname, { titleId, bannerId, auraId });
      const curHex = getAvatarBg(state.myPublicProfile?.avatarColor, uname);
      const packed = packAvatarColorMeta(curHex, outfitId, titleId, bannerId, auraId);
      if (state.user && state.user.uid) {
        try {
          const updated = await updateMyPublicProfileMeta(state.user, { avatarColor: packed });
          state.myPublicProfile = updated;
          syncCurrentUserPresence({ avatarColor: packed });
          renderAuthHeader();
          renderOnlinePresenceDock();
          notifyChatDockAuthChanged();
          if (state.route.page === 'standings') renderStandingsPage(false, false);
          else if (state.route.page === 'profile') renderProfilePage(state.route.param);
          else if (state.route.page === 'home') renderHomePage();
          showToast('👑 Đã trang bị & đồng bộ Nhân Vật · Hào Quang VFX · Danh Hiệu · Banner VIP lên Chat & BXH!', 'ok', 2600);
        } catch (err) {
          showToast('🎭 Đã lưu trang bị cục bộ (' + (err?.message || 'offline') + ')', 'info', 2200);
        }
      } else {
        showToast('🎭 Đã thử trang bị VIP! Đăng nhập để lưu vĩnh viễn trên Chat & BXH.', 'info', 2400);
      }
    },
  });
}

function getCurrentProblemForChat() {
  if (state.route.page === 'problem') {
    const code = resolveProbRouteCode(state.route.param || state.activeProblemRef?.code || '');
    if (code) {
      const info = state.problemsMap.get(code) || state.roadmapProblemsMap.get(code);
      const isRm = Boolean(state.roadmapProblemsMap.has(code));
      const maxPoints = isRm
        ? getRoadmapProblemMaxPoints(code)
        : (parseFloat(String(info?.prob?.points || 7).replace(',', '.')) || 7);
      const bestScore = isRm ? getRoadmapItemScore(code) : getUserProblemScore(code);
      return {
        code,
        displayCode: getProbDisplayCode(code),
        name: state.activeProblemRef?.name || info?.prob?.name || info?.meta?.name || '',
        subtitle: info?.exam ? `Đề ${info.exam.num}` : (info?.chapter ? `Chương ${info.chapter.num}` : ''),
        maxPoints,
        bestScore,
        isAc: isUserProblemAC(code),
        rating: isRm ? Number(info?.meta?.rating || 0) : 0,
      };
    }
  }
  return null;
}

function getSkillMapSummaryForChat() {
  const catalog = getProblemCatalogSafe();
  const topics = [];
  let totalProblems = 0;
  let totalSolved = 0;
  let masteredTopics = 0;
  let readyTopics = 0;
  let activeTopicTitle = '';
  for (const t of SKILL_TOPICS) {
    const list = catalog?.problemsByTopic?.get(t.id) || [];
    let ac = 0;
    for (const p of list) {
      if (isUserProblemAC(p.code)) ac++;
    }
    const total = list.length;
    const pct = total > 0 ? Math.round((ac / total) * 100) : 0;
    if (t.ready) {
      readyTopics++;
      totalProblems += total;
      totalSolved += ac;
      if (total > 0 && pct >= 75) masteredTopics++;
      else if (ac > 0 && !activeTopicTitle) activeTopicTitle = t.shortTitle || t.title;
    }
    topics.push({
      id: t.id,
      icon: t.icon,
      title: t.title,
      shortTitle: t.shortTitle,
      color: t.color,
      ac,
      total,
      pct,
      ready: Boolean(t.ready),
    });
  }
  return {
    topics,
    totalProblems,
    totalSolved,
    masteredTopics,
    readyTopics,
    activeTopicTitle: activeTopicTitle || topics[0]?.shortTitle || 'Bản đồ Kỹ năng',
  };
}

function renderOnlinePresenceDock() {
  syncChatDockVisibility();
  notifyChatDockPresenceChanged();
}

function animateCountUpNumbers(containerEl) {
  if (!containerEl) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const els = containerEl.querySelectorAll('[data-count-to]');
  els.forEach(el => {
    const target = Number(el.dataset.countTo || 0);
    const decimals = Number(el.dataset.countDec ?? 2);
    const suffix = el.dataset.countSuffix || '';
    if (!Number.isFinite(target) || target <= 0) {
      el.textContent = `${target.toFixed(decimals)}${suffix}`;
      return;
    }
    const dur = 680;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = `${target.toFixed(decimals)}${suffix}`;
    };
    requestAnimationFrame(step);
  });
}

function recordRoadmapLocalSubmission(prob, record) {
  if (!state.roadmapProgress.scores) state.roadmapProgress.scores = {};
  if (!state.roadmapProgress.done) state.roadmapProgress.done = {};
  const prev = Number(state.roadmapProgress.scores[prob.code] || 0);
  const earned = Number(record.earnedPoints || 0);
  const gain = Math.max(0, earned - prev);
  if (earned >= prev) state.roadmapProgress.scores[prob.code] = earned;
  if (record.verdict === 'AC') state.roadmapProgress.done[prob.code] = true;
  saveRoadmapProgress();
  recordLocalActivityHit(record.verdict, gain);

  const arr = Array.isArray(state.roadmapSubs[prob.code]) ? state.roadmapSubs[prob.code] : [];
  arr.unshift({
    id: record.id,
    probCode: prob.code,
    verdict: record.verdict,
    earnedPoints: record.earnedPoints,
    maxPoints: record.maxPoints,
    acTests: record.acTests,
    totalTests: record.totalTests,
    maxCpuMs: record.maxCpuMs,
    createdAt: record.timestamp || new Date().toISOString(),
    code: record.code,
    problem: record.problem,
  });
  if (arr.length > 12) arr.length = 12;
  state.roadmapSubs[prob.code] = arr;
  saveRoadmapSubs();
}

function getRoadmapOverallStats() {
  const chapters = state.roadmapData?.chapters || [];
  let total = 0, doneTotal = 0, pointsTotal = 0, readyLessons = 0, totalLessons = 0;
  for (const ch of chapters) {
    for (const les of (ch.lessons || [])) {
      totalLessons++;
      if (les.ready) readyLessons++;
      for (const p of (les.problems || [])) {
        total++;
        if (isRoadmapCodeDone(p.code)) doneTotal++;
        const sc = getRoadmapItemScore(p.code);
        if (sc !== null) pointsTotal += sc;
      }
    }
  }
  return {
    total,
    doneTotal,
    pointsTotal: Number(pointsTotal.toFixed(2)),
    readyLessons,
    totalLessons,
    totalTests: total * 20,
  };
}

async function ensureRoadmapProblemLoaded(code) {
  const entry = state.roadmapProblemsMap.get(code);
  if (!entry) return null;
  const chId = entry.chapter.id;
  let chMap = state.roadmapChapterDetailsCache.get(chId);
  if (!chMap) {
    const res = await fetch(`./data/roadmap_chapters/${chId}.json?v=20270101b`);
    if (!res.ok) throw new Error(`Không tải được dữ liệu ${chId} (HTTP ${res.status})`);
    const json = await res.json();
    chMap = json.problems || {};
    state.roadmapChapterDetailsCache.set(chId, chMap);
  }
  const full = chMap[code];
  if (!full) return null;
  return {
    isRoadmap: true,
    chapter: entry.chapter,
    lesson: entry.lesson,
    prob: {
      ...full,
      isRoadmap: true,
      alias: full.alias || entry.meta?.alias || full.code,
      sourceExam: full.sourceExam || entry.meta?.sourceExam || '',
      memLimit: full.memoryLimit || full.memLimit || '256 MB',
      lesson: `Chuyên đề ${String(entry.lesson.num).padStart(2, '0')}: ${entry.lesson.title}`,
    },
    idx: (full.order || 1) - 1,
  };
}

async function fetchRoadmapTestSuite(prob) {
  const lessonId = prob.lessonId || `L${String(prob.lessonNum || prob.code.slice(1, 3)).padStart(2, '0')}`;
  let bundle = state.roadmapLessonTestsCache.get(lessonId);
  if (!bundle) {
    const res = await fetch(`./data/roadmap_tests/${lessonId}.json?v=20270101b`);
    if (!res.ok) throw new Error(`Không tải được gói test ${lessonId} (HTTP ${res.status})`);
    bundle = await res.json();
    state.roadmapLessonTestsCache.set(lessonId, bundle);
  }
  const suite = bundle?.problems?.[prob.code];
  if (!suite) throw new Error(`Không tìm thấy bộ test cho bài ${prob.code}`);
  return suite;
}

function generateSubId() {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
  return 'SUB_' + Date.now().toString(36).toUpperCase() + '_' + rand;
}

function generateStrongSecretKey() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let raw = '';
  for (let i = 0; i < bytes.length; i++) raw += alphabet[bytes[i] % alphabet.length];
  return `HSG-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function formatSecHms(sec) {
  const rem = Math.max(0, Math.floor(Number(sec) || 0));
  const h = String(Math.floor(rem / 3600)).padStart(2, '0');
  const m = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
  const s = String(rem % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function starterTemplate(codeOrProb) {
  if (typeof codeOrProb === 'string') {
    return resolveStarterTemplate(getProbDisplayCode(codeOrProb) || codeOrProb);
  }
  return resolveStarterTemplate(codeOrProb ? { ...codeOrProb, displayCode: getProbDisplayCode(codeOrProb) } : codeOrProb);
}

// ============================================================================
//  100% VS CODE LINE COMMENT TOGGLE (Ctrl + / and Cmd + /)
//  - Single line & multi-line selection & multi-cursor support
//  - Excludes trailing col-0 line of selection (exact VS Code rule)
//  - Aligns inserted `// ` at common minimum indentation across non-empty lines
//  - Skips blank lines in multi-line selection; uncomments `// ` or `//`
//  - Wrapped in single CodeMirror undo operation
// ============================================================================
function toggleLineCommentVSCode(cm) {
  if (!cm || cm.getOption('readOnly')) return;
  cm.operation(() => {
    const selections = cm.listSelections();
    const processedLines = new Set();

    for (const sel of selections) {
      const from = sel.from();
      const to = sel.to();
      const startLine = from.line;
      const endLine = (to.line > from.line && to.ch === 0) ? to.line - 1 : to.line;

      const lineNums = [];
      for (let ln = startLine; ln <= endLine; ln++) {
        if (!processedLines.has(ln)) {
          processedLines.add(ln);
          lineNums.push(ln);
        }
      }
      if (!lineNums.length) continue;

      const nonEmpty = lineNums.filter(ln => /\S/.test(cm.getLine(ln) || ''));

      // Single completely blank line: toggle `// ` at indentation
      if (nonEmpty.length === 0) {
        if (lineNums.length === 1) {
          const ln = lineNums[0];
          const text = cm.getLine(ln) || '';
          const mUn = text.match(/^(\s*)\/\/ ?/);
          if (mUn) {
            cm.replaceRange('', { line: ln, ch: mUn[1].length }, { line: ln, ch: mUn[0].length });
          } else {
            const insertCh = from.ch;
            cm.replaceRange('// ', { line: ln, ch: insertCh }, { line: ln, ch: insertCh });
            cm.setCursor({ line: ln, ch: insertCh + 3 });
          }
        }
        continue;
      }

      // Check if EVERY non-empty line is already commented with //
      const allCommented = nonEmpty.every(ln => /^\s*\/\//.test(cm.getLine(ln) || ''));

      if (allCommented) {
        // Uncomment each line (removing `// ` if space follows, else `//`)
        for (const ln of lineNums) {
          const text = cm.getLine(ln) || '';
          const m = text.match(/^(\s*)(\/\/ ?)/);
          if (m) {
            const startCh = m[1].length;
            const endCh = startCh + m[2].length;
            cm.replaceRange('', { line: ln, ch: startCh }, { line: ln, ch: endCh });
          }
        }
      } else {
        // Compute minimum common indentation across all non-empty lines
        let minIndent = Infinity;
        for (const ln of nonEmpty) {
          const text = cm.getLine(ln) || '';
          const lead = text.match(/^(\s*)/)[1].length;
          if (lead < minIndent) minIndent = lead;
        }
        if (!Number.isFinite(minIndent)) minIndent = 0;

        // Insert `// ` at common minIndent on every non-empty line
        for (const ln of nonEmpty) {
          cm.replaceRange('// ', { line: ln, ch: minIndent }, { line: ln, ch: minIndent });
        }
      }
    }
  });
}

// --------------------- Zoom, Resizer & Fullscreen Helpers ---------------------
function formatZoomPct(size, base) {
  return `${Math.round((size / base) * 100)}%`;
}

function applyProblemFontSize(px) {
  state.probFontSize = clampNum(px, 11, 24, DEFAULT_PROB_FONT);
  localStorage.setItem(STORAGE_PROB_FONT_KEY, String(state.probFontSize));
  const card = document.querySelector('.problem-card');
  if (card) card.style.setProperty('--prob-font-size', `${state.probFontSize}px`);
  const pctBtn = $('btnProbZoomReset');
  if (pctBtn) {
    pctBtn.textContent = formatZoomPct(state.probFontSize, DEFAULT_PROB_FONT);
    pctBtn.title = `Cỡ chữ đề: ${state.probFontSize}px (bấm để đặt lại 100%)`;
  }
  document.querySelectorAll('.cm-editorial-snippet .cm-readonly-host').forEach(el => {
    if (el._cm) el._cm.refresh();
  });
  requestAnimationFrame(() => getActiveScratchpad()?.syncLayout());
}

function applyCodeFontSize(px) {
  state.codeFontSize = clampNum(px, 10, 26, DEFAULT_CODE_FONT);
  localStorage.setItem(STORAGE_CODE_FONT_KEY, String(state.codeFontSize));
  const host = $('codeEditorHost');
  if (host) host.style.setProperty('--code-font-size', `${state.codeFontSize}px`);
  const pctBtn = $('btnCodeZoomReset');
  if (pctBtn) {
    pctBtn.textContent = formatZoomPct(state.codeFontSize, DEFAULT_CODE_FONT);
    pctBtn.title = `Cỡ chữ code: ${state.codeFontSize}px (bấm để đặt lại 100%)`;
  }
  if (state.cmEditor) {
    requestAnimationFrame(() => state.cmEditor?.refresh());
  }
}

function bindSplitResizer() {
  const layout = $('probSplitLayout');
  const resizer = $('splitResizer');
  if (!layout || !resizer) return;

  layout.style.setProperty('--split-left', `${state.splitLeftPct}%`);

  const setRatio = (pct, persist = false) => {
    const clean = clampNum(pct, 24, 74, DEFAULT_SPLIT_LEFT);
    state.splitLeftPct = Number(clean.toFixed(2));
    layout.style.setProperty('--split-left', `${state.splitLeftPct}%`);
    if (persist) localStorage.setItem(STORAGE_SPLIT_RATIO_KEY, String(state.splitLeftPct));
    if (state.cmEditor) state.cmEditor.refresh();
  };

  let dragging = false;
  let rect = null;

  resizer.addEventListener('pointerdown', (e) => {
    if (window.innerWidth <= 1040 || state.ideFullscreen) return;
    e.preventDefault();
    dragging = true;
    rect = layout.getBoundingClientRect();
    resizer.classList.add('dragging');
    document.body.classList.add('is-resizing-split');
    resizer.setPointerCapture?.(e.pointerId);
  });

  resizer.addEventListener('pointermove', (e) => {
    if (!dragging || !rect || rect.width <= 0) return;
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setRatio(pct, false);
  });

  const stopDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove('dragging');
    document.body.classList.remove('is-resizing-split');
    try { resizer.releasePointerCapture?.(e.pointerId); } catch (_) {}
    localStorage.setItem(STORAGE_SPLIT_RATIO_KEY, String(state.splitLeftPct));
    requestAnimationFrame(() => {
      state.cmEditor?.refresh();
      document.querySelectorAll('.cm-editorial-snippet .cm-readonly-host').forEach(el => el._cm?.refresh());
    });
  };

  resizer.addEventListener('pointerup', stopDrag);
  resizer.addEventListener('pointercancel', stopDrag);
  resizer.addEventListener('dblclick', () => {
    setRatio(DEFAULT_SPLIT_LEFT, true);
    showToast(`↔ Đã đặt lại tỷ lệ khung Đề / Code (${DEFAULT_SPLIT_LEFT}% / ${100 - DEFAULT_SPLIT_LEFT}%)`, 'info', 1600);
  });
}

function bindConsoleResizer() {
  const col = $('ideColumn');
  const resizer = $('consoleResizer');
  const cCard = $('ideConsoleCard');
  if (!col || !resizer || !cCard) return;

  col.style.setProperty('--console-h', `${state.consoleHeightPx}px`);

  let dragging = false;
  let startY = 0;
  let startH = state.consoleHeightPx;

  resizer.addEventListener('pointerdown', (e) => {
    if (window.innerWidth <= 960) return;
    e.preventDefault();
    if (state.consoleCollapsed) setConsoleCollapsed(false);
    dragging = true;
    startY = e.clientY;
    startH = cCard.getBoundingClientRect().height || state.consoleHeightPx;
    resizer.classList.add('dragging');
    document.body.classList.add('is-resizing-v');
    resizer.setPointerCapture?.(e.pointerId);
  });

  resizer.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const delta = startY - e.clientY;
    const nextH = Math.round(clampNum(startH + delta, 130, Math.min(540, window.innerHeight * 0.62), 225));
    state.consoleHeightPx = nextH;
    col.style.setProperty('--console-h', `${nextH}px`);
    state.cmEditor?.refresh();
  });

  const stop = (e) => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove('dragging');
    document.body.classList.remove('is-resizing-v');
    try { resizer.releasePointerCapture?.(e.pointerId); } catch (_) {}
    localStorage.setItem(STORAGE_CONSOLE_H_KEY, String(state.consoleHeightPx));
    requestAnimationFrame(() => state.cmEditor?.refresh());
  };

  resizer.addEventListener('pointerup', stop);
  resizer.addEventListener('pointercancel', stop);
  resizer.addEventListener('dblclick', () => {
    state.consoleHeightPx = 225;
    col.style.setProperty('--console-h', '225px');
    localStorage.setItem(STORAGE_CONSOLE_H_KEY, '225');
    requestAnimationFrame(() => state.cmEditor?.refresh());
  });
}

function setIdeFullscreen(enabled) {
  state.ideFullscreen = Boolean(enabled);
  document.body.classList.toggle('ide-fullscreen-active', state.ideFullscreen);
  const col = $('ideColumn');
  if (col) col.classList.toggle('ide-fullscreen', state.ideFullscreen);
  const btn = $('btnToggleFullscreen');
  if (btn) {
    btn.textContent = state.ideFullscreen ? '⤡' : '⛶';
    btn.title = state.ideFullscreen ? 'Thu gọn màn hình code (Esc)' : 'Phóng to tối đa màn hình code';
    btn.classList.toggle('btn-fullscreen-active', state.ideFullscreen);
  }
  renderOnlinePresenceDock();
  if (state.cmEditor) {
    requestAnimationFrame(() => state.cmEditor?.refresh());
    setTimeout(() => state.cmEditor?.refresh(), 80);
  }
}

function setConsoleCollapsed(collapsed) {
  state.consoleCollapsed = Boolean(collapsed);
  const cCard = $('ideConsoleCard');
  if (cCard) cCard.classList.toggle('console-collapsed', state.consoleCollapsed);
  const btn = $('btnToggleConsole');
  if (btn) {
    btn.textContent = state.consoleCollapsed ? '▴ Mở rộng' : '▾ Thu gọn';
    btn.title = state.consoleCollapsed ? 'Mở rộng bảng kết quả / Input' : 'Thu gọn bảng kết quả để rộng khung Code';
  }
  if (state.cmEditor) {
    requestAnimationFrame(() => state.cmEditor?.refresh());
    setTimeout(() => state.cmEditor?.refresh(), 60);
  }
}

function switchMobilePane(pane) {
  state.mobilePane = pane;
  const layout = $('probSplitLayout');
  if (layout) layout.dataset.mobilePane = pane;
  document.querySelectorAll('[data-mpane]').forEach(b => b.classList.toggle('active', b.dataset.mpane === pane));
  if (pane === 'code' && state.cmEditor) {
    requestAnimationFrame(() => state.cmEditor?.refresh());
    setTimeout(() => state.cmEditor?.refresh(), 60);
  }
}

function handleMobileSymbolTap(cm, symAction) {
  if (!cm) return;
  if (symAction === 'comment') {
    toggleLineCommentVSCode(cm);
  } else if (symAction === 'tab') {
    cm.replaceSelection('    ', 'end');
  } else if (symAction === 'undo') {
    cm.undo();
  } else if (symAction === 'redo') {
    cm.redo();
  } else if (symAction === 'left') {
    cm.execCommand('goCharLeft');
  } else if (symAction === 'right') {
    cm.execCommand('goCharRight');
  } else if (symAction === 'pair_brace' || symAction === 'pair_paren' || symAction === 'pair_bracket' || symAction === 'pair_quote') {
    const pairs = { pair_brace: ['{', '}'], pair_paren: ['(', ')'], pair_bracket: ['[', ']'], pair_quote: ['"', '"'] };
    const [open, close] = pairs[symAction];
    const sel = cm.getSelection();
    cm.replaceSelection(open + sel + close, 'around');
    if (!sel) {
      const cur = cm.getCursor('to');
      cm.setCursor({ line: cur.line, ch: Math.max(0, cur.ch - close.length) });
    }
  } else {
    cm.replaceSelection(symAction, 'end');
  }
  cm.focus();
}

function saveActiveCodeShortcut() {
  if (state.route.page === 'problem' && state.cmEditor) {
    const code = resolveProbRouteCode(state.route.param || 'CHIA3');
    const disp = getProbDisplayCode(code) || code;
    const val = state.cmEditor.getValue();
    if (state.realExam.active) {
      if (!state.realExam.sessionCodes) state.realExam.sessionCodes = {};
      state.realExam.sessionCodes[code] = val;
      if (state.user) pushLiveExamCodeNow(code, val);
      showToast(`💾 Đã lưu bài thi ${disp} trong phiên Thi Thật (Ctrl+S)`, 'ok', 2000);
    } else {
      localStorage.setItem(STORAGE_CODE_PREFIX + code, val);
      showToast(`💾 Đã lưu nháp code bài ${disp} vào trình duyệt (Ctrl+S)`, 'ok', 2000);
    }
  } else {
    showToast('🔒 Đã chặn Ctrl+S (tránh mở hộp thoại lưu trang Web)', 'info', 1800);
  }
}

// ============================================================================
//  REAL EXAM PROCTORED MODE (ANTI-CHEAT LOCK + RTDB LIVE STREAM TO ADMIN)
// ============================================================================
function findContestById(examId) {
  const all = getAllContestsSafe();
  const found = all.find(x => x.id === examId);
  if (found) return found;
  const activeVc = getActiveVirtualContest();
  if (activeVc && activeVc.id === examId) {
    return {
      id: activeVc.id,
      num: 'Tự ghép',
      title: activeVc.title,
      durationMin: activeVc.durationMin || 180,
      problems: activeVc.problems || [],
    };
  }
  return null;
}

function loadLocalRealExamUsed(uid) {
  if (!uid) return { exams: {}, probs: {} };
  const raw = loadJsonStorage(STORAGE_REAL_EXAM_USED_PREFIX + uid, null);
  return {
    exams: (raw && typeof raw.exams === 'object' && raw.exams) ? raw.exams : {},
    probs: (raw && typeof raw.probs === 'object' && raw.probs) ? raw.probs : {},
  };
}

function markRealExamUsedLocal(examId, probCodes = []) {
  const uid = state.user?.uid;
  if (!uid) return;
  const data = loadLocalRealExamUsed(uid);
  const now = Date.now();
  if (examId) {
    const prev = data.exams[examId] || {};
    const mergedProbs = Array.from(new Set([...(Array.isArray(prev.probs) ? prev.probs : []), ...probCodes]));
    data.exams[examId] = { startedAt: prev.startedAt || now, updatedAt: now, probs: mergedProbs };
  }
  for (const pc of probCodes) {
    if (!pc) continue;
    if (!data.probs[pc]) data.probs[pc] = { examId: examId || '', ts: now };
  }
  saveJsonStorage(STORAGE_REAL_EXAM_USED_PREFIX + uid, data);
}

function getRealExamUsageForCurrentUser() {
  const usedExams = new Set();
  const usedProbs = new Set();
  const uid = state.user?.uid;
  if (!uid) return { usedExams, usedProbs };

  const local = loadLocalRealExamUsed(uid);
  for (const exId of Object.keys(local.exams || {})) usedExams.add(exId);
  for (const pc of Object.keys(local.probs || {})) usedProbs.add(pc);

  const cloudInfo = getUserContestBonusInfo(uid);
  for (const exId of (cloudInfo.realExamUsedExams || [])) usedExams.add(exId);
  for (const pc of (cloudInfo.realExamUsedProbs || [])) usedProbs.add(pc);

  if (
    state.realExamLiveRecord?.examId &&
    state.realExamLiveRecord?.status === 'finished' &&
    state.realExamLiveRecord?.scores &&
    Object.keys(state.realExamLiveRecord.scores).length > 0
  ) {
    usedExams.add(String(state.realExamLiveRecord.examId));
  }
  return { usedExams, usedProbs };
}

function getRealExamEligibility(examId) {
  const ex = findContestById(examId);
  if (!ex || !ex.problems?.length) {
    return {
      canEnter: false,
      alreadyTakenExam: false,
      allAc: false,
      firstX10Probs: [],
      retryX1Probs: [],
      alreadyAcProbs: [],
      probRules: {},
      reason: 'Không tìm thấy đề thi hợp lệ.',
    };
  }
  const { usedExams, usedProbs } = getRealExamUsageForCurrentUser();
  const alreadyTakenExam = usedExams.has(examId) || ex.problems.some(p => usedProbs.has(p.code));
  const firstX10Probs = [];
  const retryX1Probs = [];
  const alreadyAcProbs = [];
  const probRules = {};

  for (const p of ex.problems) {
    const wasAlreadyAcBefore = isUserProblemAC(p.code);
    const wasRealUsedBefore = alreadyTakenExam || usedProbs.has(p.code);
    if (wasAlreadyAcBefore) {
      alreadyAcProbs.push(p);
      probRules[p.code] = { tier: 'already_ac', multiplier: 1, wasAlreadyAcBefore: true, wasRealUsedBefore };
    } else if (!wasRealUsedBefore) {
      firstX10Probs.push(p);
      probRules[p.code] = { tier: 'first_x10', multiplier: 10, wasAlreadyAcBefore: false, wasRealUsedBefore: false };
    } else {
      retryX1Probs.push(p);
      probRules[p.code] = { tier: 'retry_x1', multiplier: 1, wasAlreadyAcBefore: false, wasRealUsedBefore: true };
    }
  }

  return {
    canEnter: true,
    alreadyTakenExam,
    allAc: alreadyAcProbs.length === ex.problems.length,
    firstX10Probs,
    retryX1Probs,
    alreadyAcProbs,
    probRules,
    reason: '',
  };
}

async function openRealExamModal(examId) {
  if (!state.user) {
    showToast('⚠ Vui lòng đăng nhập tài khoản trước khi vào Phòng Thi Thật!', 'warn', 3000);
    openAuthModal('login');
    return;
  }
  const ex = findContestById(examId);
  if (!ex || !ex.problems?.length) return;

  // Refresh cloud Real Exam history before displaying attempt tier (First ×10 vs Retry ×1)
  if (!state.communityStats) {
    await ensureCommunityStatsLoaded(false).catch(() => {});
  }
  if (!state.realExamLiveRecord && state.user.uid) {
    state.realExamLiveRecord = await fetchUserLiveExamRecord(state.user.uid).catch(() => null);
  }

  const elig = getRealExamEligibility(examId);
  if (!elig.canEnter) {
    showToast(`⚠ ${elig.reason}`, 'warn', 3200);
    return;
  }

  state.pendingRealExamId = examId;
  const allNames = ex.problems.map(p => p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code).join(', ');
  $('realExamTargetName').textContent = `${ex.title} (${allNames})`;
  const durSel = $('realExamDurationSel');
  if (durSel && ex.durationMin) {
    const optVal = String(ex.durationMin);
    if (Array.from(durSel.options).some(o => o.value === optVal)) durSel.value = optVal;
  }
  const stdSel = $('realExamCppStdSel');
  if (stdSel) stdSel.value = state.cppStd || 'c++17';

  const fmtList = (arr) => arr.map(p => p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code).join(', ');
  if (elig.firstX10Probs.length > 0 && elig.alreadyAcProbs.length === 0) {
    $('realExamRulesMsg').innerHTML = `
      <div class="callout" style="margin:6px 0 0 0;padding:8px 11px;font-size:12.5px;border-left-color:#16a34a;background:rgba(22,163,74,0.08);">
        <strong>⚡ LẦN ĐẦU THI THẬT — HỆ SỐ ×10 ĐIỂM XẾP HẠNG:</strong> Toàn bộ <strong>${elig.firstX10Probs.length} bài</strong> (<span class="mono">${escapeHtml(fmtList(elig.firstX10Probs))}</span>) sẽ khởi tạo <strong>code trắng</strong>, chỉ chạy thử <strong>Test Ví dụ</strong> trong giờ thi và chấm đồng loạt 20 tests/bài khi bạn bấm <em>Nộp toàn bài &amp; Chấm điểm</em>!
      </div>`;
  } else if (elig.firstX10Probs.length > 0 && elig.alreadyAcProbs.length > 0) {
    $('realExamRulesMsg').innerHTML = `
      <div class="callout warn" style="margin:6px 0 0 0;padding:8px 11px;font-size:12.5px;">
        <strong>⚡ ${elig.firstX10Probs.length} bài chưa AC được ×10 điểm:</strong> <span class="mono">${escapeHtml(fmtList(elig.firstX10Probs))}</span>.<br/>
        <strong>✔ ${elig.alreadyAcProbs.length} bài đã AC trước đó (+0đ):</strong> <span class="mono">${escapeHtml(fmtList(elig.alreadyAcProbs))}</span> — vẫn mở code trắng để làm trọn đề thi nhưng <strong>không nhân ×10 và không cộng thêm điểm</strong>!
      </div>`;
  } else if (elig.retryX1Probs.length > 0) {
    $('realExamRulesMsg').innerHTML = `
      <div class="callout warn" style="margin:6px 0 0 0;padding:8px 11px;font-size:12.5px;">
        <strong>🔁 LẦN THI THẬT LẠI (KHÔNG CÒN ×10):</strong> Bạn đã dùng lượt ×10 cho đề này trước đó.<br/>
        • <strong>${elig.retryX1Probs.length} bài chưa AC</strong> (<span class="mono">${escapeHtml(fmtList(elig.retryX1Probs))}</span>): vẫn được cộng <strong>điểm thường (×1)</strong> nếu cải thiện kỷ lục.<br/>
        ${elig.alreadyAcProbs.length ? `• <strong>${elig.alreadyAcProbs.length} bài đã AC</strong> (<span class="mono">${escapeHtml(fmtList(elig.alreadyAcProbs))}</span>): <strong>+0đ</strong> (chỉ chấm thử cuối giờ để luyện tập).` : '• Toàn bộ bài bắt đầu bằng <strong>code trắng</strong> và chấm cuối giờ giống thi thật!'}
      </div>`;
  } else {
    $('realExamRulesMsg').innerHTML = `
      <div class="callout" style="margin:6px 0 0 0;padding:8px 11px;font-size:12.5px;">
        <strong>✔ TẤT CẢ ${ex.problems.length} BÀI ĐÃ AC TRƯỚC ĐÓ (+0đ BXH):</strong> Bạn vẫn có thể vào Phòng Thi Thật (code trắng, chỉ test Ví dụ, chấm đủ 20 tests cuối giờ) để rèn tâm lý thi thật — <strong>không nhân ×10 và không cộng thêm điểm</strong>.
      </div>`;
  }
  $('realExamRulesModal').classList.add('open');
}

function isRealExamCodeModified(probCode) {
  const re = state.realExam;
  const cur = String(re.sessionCodes?.[probCode] || '').trim();
  const blank = String(re.blankCodes?.[probCode] || '').trim();
  return Boolean(cur && cur !== blank);
}

function updateRealExamBannerUI() {
  const re = state.realExam;
  const banner = $('realExamBanner');
  if (!banner) return;
  if (!re.active) {
    banner.style.display = 'none';
    document.body.classList.remove('real-exam-active');
    return;
  }
  document.body.classList.add('real-exam-active');
  banner.style.display = 'flex';
  const ex = findContestById(re.examId);
  $('realExamTitle').textContent = ex ? (ex.num ? `Đề ${ex.num}` : ex.title) : re.examId;
  const modePill = $('realExamModePill');
  if (modePill) {
    modePill.innerHTML = re.isFirstRealExamForContest
      ? '<span class="pulse-dot"></span> PHÒNG THI THẬT · ×10 LẦN ĐẦU'
      : '<span class="pulse-dot"></span> PHÒNG THI THẬT · THI LẠI (×1)';
  }
  const pktBadge = $('realExamPacketBadge');
  if (pktBadge) {
    const lockedCnt = re.submittedProbs ? re.submittedProbs.size : 0;
    const totalCnt = re.allowedProbs ? re.allowedProbs.length : 0;
    pktBadge.textContent = `📦 Đã chốt: ${lockedCnt}/${totalCnt}`;
    pktBadge.className = 'badge mono ' + (lockedCnt > 0 && lockedCnt === totalCnt ? 'badge-AC' : 'badge-med');
  }
  const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
  $('realExamTimer').textContent = formatSecHms(remSec);
  const vBadge = $('realExamViolBadge');
  vBadge.textContent = `Vi phạm: ${re.violationsCount}/${re.maxViolations}`;
  vBadge.className = 'badge ' + (re.violationsCount === 0 ? 'badge-AC' : (re.violationsCount >= re.maxViolations ? 'badge-WA' : 'badge-TLE'));
  const reFsBtn = $('btnRealExamReFullscreen');
  if (reFsBtn) reFsBtn.style.display = document.fullscreenElement ? 'none' : 'inline-flex';
}

function renderRealExamPacketPanel(currentProbCode = '') {
  const host = $('ctab-verdict');
  if (!host || !state.realExam.active) return;
  const re = state.realExam;
  const ex = findContestById(re.examId);
  const probs = (ex?.problems || []).filter(p => re.allowedProbs.includes(p.code));
  const lockedCnt = re.submittedProbs ? re.submittedProbs.size : 0;

  const cardsHtml = probs.map((p, idx) => {
    const disp = p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code;
    const rule = re.probScoringRules?.[p.code] || { tier: 'retry_x1', multiplier: 1 };
    const isLocked = Boolean(re.submittedProbs?.has(p.code));
    const isMod = isRealExamCodeModified(p.code);
    const codeStr = isLocked ? (re.submittedCodes?.[p.code] || '') : (re.sessionCodes?.[p.code] || '');
    const lineCnt = codeStr ? codeStr.split('\n').length : 0;
    const tierBadge = rule.tier === 'first_x10'
      ? '<span class="re-tier-pill tier-x10">⚡ ×10 Lần đầu</span>'
      : rule.tier === 'retry_x1'
        ? '<span class="re-tier-pill tier-x1">🔁 ×1 Thi lại</span>'
        : '<span class="re-tier-pill tier-ac">✔ Đã AC (+0đ)</span>';
    const statusText = isLocked
      ? `<span style="color:var(--success);font-weight:700;">📦 Đã chốt bài nộp (${lineCnt} dòng)</span>`
      : isMod
        ? `<span style="color:var(--warn);font-weight:700;">✏ Đang viết (${lineCnt} dòng · chưa chốt)</span>`
        : `<span style="color:var(--text-muted);">⬜ Code trắng (chưa làm)</span>`;
    return `
      <a href="#/problem/${p.code}" class="re-packet-card ${p.code === currentProbCode ? 'is-current' : ''} ${isLocked ? 'is-locked-in' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong class="mono" style="font-size:12.5px;">Bài ${idx + 1}: ${escapeHtml(disp)}</strong>
          ${tierBadge}
        </div>
        <div style="font-size:12px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name || disp)}</div>
        <div style="font-size:11.8px;">${statusText}</div>
      </a>`;
  }).join('');

  host.innerHTML = `
    <div class="re-packet-panel">
      <div class="re-packet-notice">
        <strong>🛡 Chế độ Phòng Thi Thật chuẩn HSG (Không chấm 20 test ẩn khi đang thi):</strong>
        Bạn chỉ được chạy thử <strong>Test Ví dụ &amp; Input tự nhập</strong> (tab <em>Chạy thử &amp; Input</em>). Bấm <strong>📥 Chốt bài nộp</strong> cho từng bài, rồi bấm <strong>🏁 Nộp toàn bài &amp; Chấm điểm</strong> trên thanh đỏ khi hoàn tất để Hội đồng chấm đồng loạt 20 tests/bài!
      </div>
      <div class="re-packet-list">${cardsHtml}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding-top:2px;">
        <span style="font-size:12px;color:var(--text-muted);">Đã chốt chính thức: <strong>${lockedCnt}/${probs.length} bài</strong> (code đang viết dở cũng sẽ được tự thu bài khi nộp).</span>
        <button type="button" id="btnRealExamFinishFromConsole" class="btn btn-sm btn-danger">🏁 Nộp toàn bài &amp; Chấm 20 tests</button>
      </div>
    </div>`;

  const tabBtn = document.querySelector('[data-ctab="verdict"]');
  if (tabBtn) tabBtn.textContent = `📦 Bài nộp thi (${lockedCnt}/${probs.length})`;
  host.querySelector('#btnRealExamFinishFromConsole')?.addEventListener('click', () => promptFinishAndGradeRealExam());
}

function saveRealExamSubmissionPacket(prob) {
  const re = state.realExam;
  if (!re.active || !prob) return;
  if (re.lockedByViolation) {
    showToast('🔒 Bài thi đang bị khóa do vượt ngưỡng vi phạm — bấm "🏁 Nộp toàn bài & Chấm điểm" hoặc nhờ Giám thị mở khóa!', 'warn', 3600);
    return;
  }
  const code = state.cmEditor?.getValue() || '';
  if (!code.trim()) {
    showToast('⚠ Mã nguồn đang trống — hãy viết bài trước khi chốt bài nộp!', 'warn', 2400);
    return;
  }
  const disp = getProbDisplayCode(prob) || prob.code;
  if (!re.sessionCodes) re.sessionCodes = {};
  if (!re.submittedCodes) re.submittedCodes = {};
  if (!re.submittedProbs) re.submittedProbs = new Set();

  const blank = String(re.blankCodes?.[prob.code] || '').trim();
  if (code.trim() === blank) {
    showToast(`⚠ Bài ${disp} vẫn đang là khung code trắng mặc định — hãy viết lời giải trước khi chốt bài!`, 'warn', 2800);
    return;
  }

  re.sessionCodes[prob.code] = code;
  re.submittedCodes[prob.code] = code;
  re.submittedProbs.add(prob.code);
  pushLiveExamCodeNow(prob.code, code);
  updateRealExamBannerUI();
  updateSubmitButtonAuthUI();

  const swLink = document.querySelector(`.prob-switcher a[href="#/problem/${prob.code}"]`);
  if (swLink && !swLink.textContent.includes('📦')) {
    swLink.textContent = swLink.textContent.trim() + ' 📦';
  }
  if (state.consoleCollapsed) setConsoleCollapsed(false);
  switchConsoleTab('verdict');
  renderRealExamPacketPanel(prob.code);

  const lines = code.split('\n').length;
  showToast(`📦 Đã chốt bài nộp ${disp} (${lines} dòng)! Bấm "🏁 Nộp toàn bài & Chấm điểm" khi hoàn tất tất cả các bài.`, 'ok', 3400);
}

function showExamLockOverlay({ icon = '⚠', heading, detail, allowResume = true }) {
  const ov = $('examLockOverlay');
  if (!ov) return;
  $('examLockIcon').textContent = icon;
  $('examLockHeading').textContent = heading;
  $('examLockDetail').textContent = detail;
  $('examLockMeta').textContent = `Số lần vi phạm: ${state.realExam.violationsCount} / ${state.realExam.maxViolations} · Đề ${state.realExam.examId.replace('_', ' ')}`;
  const resumeBtn = $('btnOverlayReturnFs');
  if (resumeBtn) {
    resumeBtn.style.display = (allowResume && !state.realExam.lockedByViolation) ? 'inline-flex' : 'none';
  }
  ov.style.display = 'grid';
}

function hideExamLockOverlay() {
  const ov = $('examLockOverlay');
  if (ov) ov.style.display = 'none';
}

function pushLiveExamCodeNow(probCode, codeStr) {
  if (!state.realExam.active || !state.user) return;
  const remSec = Math.max(0, Math.floor((state.realExam.endAt - Date.now()) / 1000));
  syncLiveExamState(state.user.uid, {
    activeProb: probCode,
    activeCode: codeStr,
    probCode,
    probCodeValue: codeStr,
    timeLeftSec: remSec,
    fullscreen: Boolean(document.fullscreenElement),
    tabVisible: !document.hidden,
  }).catch(() => {});
}

function scheduleLiveExamCodeSync(probCode, codeStr) {
  if (!state.realExam.active || !state.user) return;
  if (state.realExam.codeSyncTimer) clearTimeout(state.realExam.codeSyncTimer);
  state.realExam.codeSyncTimer = setTimeout(() => {
    pushLiveExamCodeNow(probCode, codeStr);
  }, 1200);
}

function recordRealExamViolation(type, detail, { showOverlay = false, cooldownMs = 1100 } = {}) {
  const re = state.realExam;
  if (!re.active || !state.user) return;
  const now = Date.now();
  // Startup grace period prevents false violations from fullscreen prompt transitions or initial layout shifts
  if (re.graceUntil && now < re.graceUntil && ['window_blur', 'exit_fullscreen', 'devtools_detected', 'watchdog_fs_exit', 'route_escape'].includes(type)) {
    return;
  }
  if (cooldownMs > 0 && now - re.lastViolationTs < cooldownMs && type !== 'exit_fullscreen') return;
  re.lastViolationTs = now;
  re.violationsCount++;
  re.violations.push({ type, detail, ts: now });

  const reachedLimit = re.violationsCount >= re.maxViolations;
  if (reachedLimit) re.lockedByViolation = true;

  const nextStatus = re.lockedByViolation ? 'locked' : 'warning';
  updateRealExamBannerUI();
  showToast(`🚨 VI PHẠM (${re.violationsCount}/${re.maxViolations}): ${detail}`, 'warn', 4000);

  pushExamViolation(state.user.uid, {
    type,
    detail,
    ts: now,
    violationsCount: re.violationsCount,
    status: nextStatus,
    fullscreen: Boolean(document.fullscreenElement),
    tabVisible: !document.hidden,
  }).catch(() => {});

  if (re.lockedByViolation) {
    showExamLockOverlay({
      icon: '🔒',
      heading: 'BÀI THI ĐÃ BỊ KHÓA DO VƯỢT NGƯỠNG VI PHẠM!',
      detail: `Hệ thống đã ghi nhận ${re.violationsCount}/${re.maxViolations} vi phạm (${detail}). Chờ Giám thị (Admin) mở khóa trực tuyến hoặc bấm Kết thúc thi.`,
      allowResume: false,
    });
  } else if (showOverlay) {
    showExamLockOverlay({
      icon: '⚠',
      heading: 'Cảnh báo vi phạm Quy chế Thi Thật',
      detail,
      allowResume: true,
    });
  }
}

async function tryRequestFullscreenSafe(timeoutMs = 350) {
  try {
    if (document.fullscreenElement) return true;
    if (typeof document.documentElement.requestFullscreen !== 'function') return false;
    const p = document.documentElement.requestFullscreen();
    if (p && typeof p.then === 'function') {
      await Promise.race([
        p.catch(() => {}),
        new Promise(resolve => setTimeout(resolve, timeoutMs)),
      ]);
    }
    return Boolean(document.fullscreenElement);
  } catch (_) {
    return Boolean(document.fullscreenElement);
  }
}

async function startRealExam(examId, durationMin = 180, maxViolations = 5, cppStdChoice = null) {
  const re = state.realExam;
  if (re.starting) return;
  const ex = findContestById(examId);
  if (!ex || !ex.problems?.length || !state.user) return;
  const elig = getRealExamEligibility(examId);
  if (!elig.canEnter) {
    $('realExamRulesModal').classList.remove('open');
    showToast(`⚠ ${elig.reason}`, 'warn', 3200);
    return;
  }
  re.starting = true;
  try {
    stopContestTimer();
    if (cppStdChoice) {
      state.cppStd = saveCppStd(cppStdChoice);
    }

    // Trigger fullscreen synchronously inside click gesture, but NEVER hang or penalize if browser denies it!
    const enteredFs = await tryRequestFullscreenSafe(400);

    const firstProb = ex.problems[0].code;
    // Preload curated roadmap problem chapter data BEFORE activating route lock so entry renders instantly
    if (state.roadmapProblemsMap.has(firstProb)) {
      await ensureRoadmapProblemLoaded(firstProb).catch(() => null);
    }

    const now = Date.now();
    re.active = true;
    re.enteredFullscreen = Boolean(enteredFs || document.fullscreenElement);
    re.graceUntil = now + 3500;
    re.baseCaptured = false;
    re.baseDw = 0;
    re.baseDh = 0;
    re.examId = examId;
    re.allowedProbs = ex.problems.map(p => p.code);
    re.startedAt = now;
    re.endAt = now + durationMin * 60 * 1000;
    re.maxViolations = maxViolations;
    re.violationsCount = 0;
    re.violations = [];
    re.lockedByViolation = false;
    re.examScores = {};
    re.sessionCodes = {};
    re.blankCodes = {};
    re.submittedCodes = {};
    re.probScoringRules = elig.probRules;
    re.isFirstRealExamForContest = elig.firstX10Probs.length > 0;
    re.isGrading = false;
    re.acLockedProbs = new Set();
    re.submittedProbs = new Set();
    re.lastViolationTs = 0;
    re.lastDevtoolsTs = 0;
    re.internalClipboard = '';

    // ALWAYS start EVERY Real Exam problem with a 100% clean blank template (NEVER load saved practice code or custom template!)
    const initialCodes = {};
    for (const p of ex.problems) {
      const disp = p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code;
      const blankTpl = getSystemDefaultTemplate(disp);
      initialCodes[p.code] = blankTpl;
      re.sessionCodes[p.code] = blankTpl;
      re.blankCodes[p.code] = blankTpl;
    }

    state.activeProblemTab = 'statement';
    state.activeConsoleTab = 'custom';
    $('realExamRulesModal').classList.remove('open');
    hideExamLockOverlay();
    updateRealExamBannerUI();

    // Register Live Proctoring session on RTDB (non-blocking)
    startLiveExamSession(state.user, {
      examId,
      activeProb: firstProb,
      timeLeftSec: durationMin * 60,
      maxViolations,
      fullscreen: re.enteredFullscreen,
      activeCode: initialCodes[firstProb],
      codes: initialCodes,
      scores: {},
    }).catch(err => {
      showToast('⚠ Lỗi kết nối Giám sát RTDB: ' + err.message, 'warn', 3500);
    });

    // Listen for live commands from Admin Proctor!
    if (re.unsubAdminAction) re.unsubAdminAction();
    re.unsubAdminAction = subscribeExamAdminAction(state.user.uid, (act) => {
      if (!re.active || !act || !act.ts || act.ts < re.startedAt) return;
      if (act.type === 'warn') {
        showToast(`📢 GIÁM THỊ NHẮC NHỞ: ${act.message || 'Vui lòng tập trung làm bài nghiêm túc!'}`, 'warn', 6000);
      } else if (act.type === 'unlock') {
        re.lockedByViolation = false;
        hideExamLockOverlay();
        updateRealExamBannerUI();
        showToast('🔓 Giám thị đã mở khóa bài thi cho bạn!', 'ok', 4500);
      } else if (act.type === 'force_finish') {
        showToast(`⛔ Giám thị đã thu bài thi: ${act.message || 'Đang thu bài & chấm điểm tự động...'}`, 'warn', 6000);
        executeBatchGradeRealExam({ reason: 'force_finish' });
      }
    });

    // 1s Countdown timer
    if (re.timerId) clearInterval(re.timerId);
    re.timerId = setInterval(() => {
      if (!re.active) return;
      const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
      updateRealExamBannerUI();
      if (remSec <= 0) {
        showToast('⏰ Đã hết giờ làm bài! Hệ thống tự động thu toàn bộ bài & chấm 20 tests/bài.', 'warn', 5000);
        executeBatchGradeRealExam({ reason: 'timeout' });
      }
    }, 1000);

    // 10s Heartbeat to RTDB
    if (re.heartbeatId) clearInterval(re.heartbeatId);
    re.heartbeatId = setInterval(() => {
      if (!re.active || !state.user) return;
      const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
      syncLiveExamState(state.user.uid, {
        timeLeftSec: remSec,
        fullscreen: Boolean(document.fullscreenElement),
        tabVisible: !document.hidden,
        status: re.lockedByViolation ? 'locked' : (re.violationsCount > 0 ? 'warning' : 'active'),
      }).catch(() => {});
    }, 10000);

    // 2s Docked DevTools dimension delta detector (captures baseline first so high-DPI / Edge sidebar NEVER false-fires!)
    if (re.devtoolsId) clearInterval(re.devtoolsId);
    re.devtoolsId = setInterval(() => {
      if (!re.active || !document.fullscreenElement || !document.hasFocus() || isAdmin()) return;
      if (Date.now() < (re.graceUntil || 0)) return;
      const dw = Math.abs(window.outerWidth - window.innerWidth);
      const dh = Math.abs(window.outerHeight - window.innerHeight);
      if (!re.baseCaptured) {
        re.baseDw = dw;
        re.baseDh = dh;
        re.baseCaptured = true;
        return;
      }
      if (((dw - re.baseDw) > 260 || (dh - re.baseDh) > 260) && Date.now() - re.lastDevtoolsTs > 8000) {
        re.lastDevtoolsTs = Date.now();
        recordRealExamViolation('devtools_detected', 'Phát hiện thay đổi kích thước nghi mở DevTools', { showOverlay: true, cooldownMs: 0 });
      }
    }, 2000);

    // Secondary polling watchdog (grace-aware; only watches fullscreen exit if fullscreen was actually entered!)
    startExamTamperWatchdog((vType, vDetail) => {
      if (!re.active) return;
      recordRealExamViolation(vType, vDetail, { showOverlay: true, cooldownMs: 2500 });
    }, { trackFullscreen: re.enteredFullscreen, graceMs: 3500 });

    // Navigate reliably even if location.hash was ALREADY on #/problem/${firstProb}!
    const targetHash = `#/problem/${firstProb}`;
    if (location.hash === targetHash) {
      renderCurrentPage();
    } else {
      navigate(targetHash);
    }
    const stdLbl = getCppStdMeta(state.cppStd).label;
    showToast(`🛡 Đã bật Phòng Thi Thật ${ex.title} (${stdLbl}) — Giám thị đang quan sát trực tuyến`, 'ok', 3400);
  } finally {
    re.starting = false;
  }
}

async function endRealExam(status = 'finished', { silent = false } = {}) {
  const re = state.realExam;
  if (!re.active) return;
  const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
  re.active = false;
  re.lockedByViolation = false;
  re.allowedProbs = [];
  re.sessionCodes = {};
  re.blankCodes = {};
  re.submittedCodes = {};
  re.probScoringRules = {};
  re.acLockedProbs = new Set();
  re.submittedProbs = new Set();

  if (re.timerId) clearInterval(re.timerId);
  if (re.heartbeatId) clearInterval(re.heartbeatId);
  if (re.devtoolsId) clearInterval(re.devtoolsId);
  if (re.codeSyncTimer) clearTimeout(re.codeSyncTimer);
  if (re.unsubAdminAction) re.unsubAdminAction();
  re.timerId = re.heartbeatId = re.devtoolsId = re.codeSyncTimer = re.unsubAdminAction = null;
  stopExamTamperWatchdog();

  hideExamLockOverlay();
  updateRealExamBannerUI();

  if (state.user) {
    finishLiveExamSession(state.user.uid, { timeLeftSec: remSec, status }).catch(() => {});
  }
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      await Promise.race([
        document.exitFullscreen().catch(() => {}),
        new Promise(resolve => setTimeout(resolve, 350)),
      ]);
    }
  } catch (_) {}

  if (!silent) {
    showToast('🏁 Đã kết thúc phiên Thi Thật!', 'ok', 2800);
    renderCurrentPage();
  }
}

function promptFinishAndGradeRealExam() {
  const re = state.realExam;
  if (!re.active || re.isGrading) return;
  // Sync currently open editor buffer before previewing packet
  if (state.route.page === 'problem' && state.cmEditor) {
    const curCode = resolveProbRouteCode(state.route.param || '');
    if (curCode && re.allowedProbs.includes(curCode)) {
      re.sessionCodes[curCode] = state.cmEditor.getValue();
    }
  }
  const ex = findContestById(re.examId);
  const probs = (ex?.problems || []).filter(p => re.allowedProbs.includes(p.code));
  const modal = $('realExamGradingModal');
  const titleEl = $('realExamGradingTitle');
  const bodyEl = $('realExamGradingBody');
  const closeBtn = $('btnCloseRealExamGrading');
  if (!modal || !bodyEl) {
    executeBatchGradeRealExam({ reason: 'manual' });
    return;
  }

  let readyCount = 0;
  const rowsHtml = probs.map((p, idx) => {
    const disp = p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code;
    const rule = re.probScoringRules?.[p.code] || { tier: 'retry_x1', multiplier: 1 };
    const isLocked = Boolean(re.submittedProbs?.has(p.code));
    const isMod = isRealExamCodeModified(p.code);
    const hasCode = isLocked || isMod;
    if (hasCode) readyCount++;
    const codeStr = isLocked ? (re.submittedCodes?.[p.code] || '') : (re.sessionCodes?.[p.code] || '');
    const lines = hasCode ? codeStr.split('\n').length : 0;
    const tierPill = rule.tier === 'first_x10'
      ? '<span class="re-tier-pill tier-x10">⚡ ×10 Lần đầu</span>'
      : rule.tier === 'retry_x1'
        ? '<span class="re-tier-pill tier-x1">🔁 ×1 Thi lại</span>'
        : '<span class="re-tier-pill tier-ac">✔ Đã AC (+0đ)</span>';
    const pktStatus = isLocked
      ? `<span class="badge badge-AC">📦 Đã chốt (${lines} dòng)</span>`
      : isMod
        ? `<span class="badge badge-PARTIAL">✏ Đang viết (${lines} dòng · tự thu)</span>`
        : `<span class="badge" style="opacity:0.7;">⬜ Trống (0đ)</span>`;
    return `
      <tr>
        <td class="tc mono"><strong>Bài ${idx + 1}</strong></td>
        <td class="mono"><strong>${escapeHtml(disp)}</strong></td>
        <td>${escapeHtml(p.name || disp)}</td>
        <td class="tc">${tierPill}</td>
        <td class="tc">${pktStatus}</td>
      </tr>`;
  }).join('');

  if (titleEl) titleEl.textContent = `🏁 Xác nhận Nộp toàn bài — ${ex ? ex.title : re.examId}`;
  if (closeBtn) closeBtn.style.display = 'inline-flex';
  bodyEl.innerHTML = `
    <div style="font-size:13.2px;color:var(--text);line-height:1.55;">
      Sau khi xác nhận, phiên <strong>Phòng Thi Thật</strong> sẽ kết thúc ngay lập tức và Hội đồng chấm sẽ tiến hành biên dịch &amp; chấm <strong>đủ 20 bộ test ẩn</strong> cho toàn bộ <strong>${readyCount}/${probs.length} bài</strong> có mã nguồn:
    </div>
    <div class="table-scroll-wrap">
      <table class="oj-table">
        <thead><tr><th class="tc" style="width:66px;">STT</th><th style="width:110px;">Mã bài</th><th>Tên bài</th><th class="tc" style="width:130px;">Chế độ điểm</th><th class="tc" style="width:165px;">Trạng thái bài nộp</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
    ${readyCount === 0 ? `<div class="callout warn" style="margin:0;padding:8px 12px;font-size:12.6px;">⚠ Bạn chưa viết lời giải cho bài nào (tất cả đang là khung code trắng). Nếu nộp ngay bây giờ điểm bài thi sẽ là <strong>0đ</strong>!</div>` : ''}
    <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding-top:4px;">
      <button type="button" id="btnCancelRealExamGrade" class="btn">← Quay lại làm tiếp</button>
      <button type="button" id="btnConfirmRealExamGrade" class="btn btn-danger">🏁 Xác nhận Nộp toàn bài &amp; Chấm 20 tests/bài</button>
    </div>`;

  modal.classList.add('open');
  bodyEl.querySelector('#btnCancelRealExamGrade')?.addEventListener('click', () => {
    modal.classList.remove('open');
  });
  bodyEl.querySelector('#btnConfirmRealExamGrade')?.addEventListener('click', () => {
    executeBatchGradeRealExam({ reason: 'manual' });
  });
}

async function executeBatchGradeRealExam({ reason = 'manual' } = {}) {
  const re = state.realExam;
  if (!re.active || re.isGrading) return;
  re.isGrading = true;

  // Sync current editor buffer before snapshotting
  if (state.route.page === 'problem' && state.cmEditor) {
    const curCode = resolveProbRouteCode(state.route.param || '');
    if (curCode && re.allowedProbs.includes(curCode)) {
      re.sessionCodes[curCode] = state.cmEditor.getValue();
    }
  }

  const ex = findContestById(re.examId);
  const examId = re.examId;
  const examTitle = ex ? ex.title : examId;
  const examProblemsMeta = (ex?.problems || []).filter(p => re.allowedProbs.includes(p.code));
  const startedAt = re.startedAt || Date.now();
  const totalElapsedSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
  const scoreMode = $('scoreModeSel')?.value || state.scoreMode || 'test';
  const strictFileIO = $('strictFileIoChk')?.checked || false;
  const studentName = state.user?.username || 'student';
  const probScoringRules = { ...(re.probScoringRules || {}) };
  const submittedCodes = { ...(re.submittedCodes || {}) };
  const sessionCodes = { ...(re.sessionCodes || {}) };
  const blankCodes = { ...(re.blankCodes || {}) };
  const submittedProbsSet = new Set(re.submittedProbs || []);
  const prevTierBeforeExam = getCompetitiveTier(getMyTotalStats().totalPoints, getMyTotalStats().solvedCount);
  const activeCppStd = state.cppStd || 'c++17';
  const activeStdLbl = getCppStdMeta(activeCppStd).label;

  const parsePtsNum = (val, fallback = 7) => {
    const n = parseFloat(String(val ?? '').replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };

  // Exit Real Exam lock cleanly BEFORE batch grading begins
  await endRealExam('finished', { silent: true });

  const modal = $('realExamGradingModal');
  const titleEl = $('realExamGradingTitle');
  const bodyEl = $('realExamGradingBody');
  const closeBtn = $('btnCloseRealExamGrading');
  if (titleEl) {
    titleEl.textContent = reason === 'timeout'
      ? `⏰ Hết giờ — Hội Đồng Chấm Thi Thật (${examTitle})`
      : reason === 'force_finish'
        ? `⛔ Giám thị thu bài — Hội Đồng Chấm Thi Thật (${examTitle})`
        : `🏆 Hội Đồng Chấm Thi Thật — ${examTitle} (${activeStdLbl})`;
  }
  if (closeBtn) closeBtn.style.display = 'none';
  if (modal) modal.classList.add('open');

  // Build grading rows state
  const gradeRows = examProblemsMeta.map((p, idx) => {
    const disp = p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code;
    const rule = probScoringRules[p.code] || { tier: 'retry_x1', multiplier: 1 };
    const blankTrim = String(blankCodes[p.code] || '').trim();
    const lockedCode = submittedProbsSet.has(p.code) ? String(submittedCodes[p.code] || '') : '';
    const draftCode = String(sessionCodes[p.code] || '');
    let finalCode = '';
    if (lockedCode.trim() && lockedCode.trim() !== blankTrim) finalCode = lockedCode;
    else if (draftCode.trim() && draftCode.trim() !== blankTrim) finalCode = draftCode;
    const isRmCode = Boolean(p.isRoadmap || isRoadmapCode(p.code));
    const defaultMaxPts = isRmCode ? getRoadmapProblemMaxPoints(p.code) : parsePtsNum(p.points, 7);
    return {
      idx,
      meta: p,
      codeId: p.code,
      disp,
      rule,
      finalCode,
      status: finalCode ? 'pending' : 'skipped',
      statusText: finalCode ? '⏳ Chờ chấm 20 tests...' : '— Không nộp (trống)',
      verdict: finalCode ? '' : 'NONE',
      acTests: 0,
      totalTests: p.testCount || 20,
      earnedPoints: 0,
      maxPoints: isRmCode ? defaultMaxPts : parsePtsNum(p.points, defaultMaxPts),
      baseGain: 0,
      bonusPoints: 0,
      record: null,
      errorMsg: '',
      syncError: '',
      payloadToSync: null,
      cloudSynced: false,
    };
  });

  // Only consume the 1st-attempt ×10 slot if the student actually submitted at least 1 problem!
  const submittedAny = gradeRows.some(r => r.status !== 'skipped');
  if (submittedAny) {
    markRealExamUsedLocal(examId, examProblemsMeta.map(p => p.code));
  }

  const retrySingleRowSync = async (row) => {
    if (!state.user || !row?.payloadToSync || row.cloudSynced) return;
    row.syncError = '';
    renderGradingModal(true);
    try {
      const syncRes = await recordCloudSubmission(state.user, row.payloadToSync);
      row.cloudSynced = true;
      row.syncError = '';
      if (syncRes?.updatedProfile) state.user = syncRes.updatedProfile;
      if (syncRes?.publicProfile) state.myPublicProfile = syncRes.publicProfile;
      state.problemSubsCache.delete(row.codeId);
      await ensureCommunityStatsLoaded(true).catch(() => {});
      renderAuthHeader();
      showToast(`✅ Đã đồng bộ điểm bài ${row.disp} lên Bảng Xếp Hạng!`, 'ok', 2800);
    } catch (err) {
      row.syncError = `Lỗi đồng bộ BXH: ${err?.message || 'Không xác định'}`;
      showToast(`⚠ Đồng bộ lại thất bại: ${err?.message || err}`, 'warn', 3200);
    }
    renderGradingModal(true);
  };

  const renderGradingModal = (finished = false) => {
    if (!bodyEl) return;
    const totalEarnedExam = gradeRows.reduce((s, r) => s + Number(r.earnedPoints || 0), 0);
    const totalMaxExam = gradeRows.reduce((s, r) => s + Number(r.maxPoints || 0), 0);
    const totalAcProbs = gradeRows.filter(r => r.verdict === 'AC').length;
    const totalBaseGain = gradeRows.reduce((s, r) => s + Number(r.baseGain || 0), 0);
    const totalBonusGain = gradeRows.reduce((s, r) => s + Number(r.bonusPoints || 0), 0);
    const totalRankGain = Number((totalBaseGain + totalBonusGain).toFixed(2));
    const hasAnySyncErr = gradeRows.some(r => Boolean(r.syncError));

    const summaryHeroHtml = `
      <div class="re-grade-hero">
        <div>
          <div class="re-grade-stat-lbl">${finished ? 'Tổng điểm bài thi' : 'Đang chấm đồng loạt...'}</div>
          <div class="re-grade-stat-val mono" style="color:#fde047;">${formatScoreSmart(totalEarnedExam)} / ${formatScoreSmart(totalMaxExam)}đ</div>
        </div>
        <div>
          <div class="re-grade-stat-lbl">Số bài AC (20/20)</div>
          <div class="re-grade-stat-val mono" style="color:#4ade80;">${totalAcProbs} / ${gradeRows.length} bài</div>
        </div>
        <div>
          <div class="re-grade-stat-lbl">Điểm cộng vào BXH</div>
          <div class="re-grade-stat-val mono" style="color:${totalRankGain > 0 ? '#38bdf8' : '#94a3b8'};">+${formatScoreSmart(totalRankGain)}đ</div>
          <div style="font-size:11px;color:#cbd5e1;">${totalBonusGain > 0 ? `Gốc +${formatScoreSmart(totalBaseGain)}đ · Thưởng ×10 +${formatScoreSmart(totalBonusGain)}đ` : (totalBaseGain > 0 ? 'Thi lại ×1 · Cộng điểm cải thiện' : 'Không cộng thêm điểm')}</div>
        </div>
        <div>
          <div class="re-grade-stat-lbl">Thời gian làm · Chuẩn</div>
          <div class="re-grade-stat-val mono" style="font-size:16px;">${formatSolveDuration(totalElapsedSec)} · ${activeStdLbl}</div>
        </div>
      </div>`;

    const rowsHtml = gradeRows.map((r) => {
      const tierPill = r.rule.tier === 'first_x10'
        ? '<span class="re-tier-pill tier-x10">⚡ ×10 Lần đầu</span>'
        : r.rule.tier === 'retry_x1'
          ? '<span class="re-tier-pill tier-x1">🔁 ×1 Thi lại</span>'
          : '<span class="re-tier-pill tier-ac">✔ Đã AC (+0đ)</span>';
      let verdictHtml = `<span style="font-size:12px;color:var(--text-muted);">${escapeHtml(r.statusText)}</span>`;
      if (r.status === 'grading') {
        verdictHtml = `<span style="font-size:12px;color:var(--primary);font-weight:700;">⏳ ${escapeHtml(r.statusText)}</span>`;
      } else if (r.status === 'done') {
        const cls = r.verdict === 'AC' ? 'badge-AC' : (r.verdict === 'PARTIAL' ? 'badge-PARTIAL' : `badge-${r.verdict || 'WA'}`);
        verdictHtml = `<span class="badge ${cls} mono">${escapeHtml(r.verdict)} · ${r.acTests}/${r.totalTests}</span>`;
      } else if (r.status === 'error') {
        verdictHtml = `<span class="badge badge-WA">⚠ Lỗi chấm</span>`;
      }
      const rankGainThis = Number((Number(r.baseGain || 0) + Number(r.bonusPoints || 0)).toFixed(2));
      const rankCell = r.status === 'done'
        ? (r.syncError
            ? `<span style="font-size:11.5px;color:var(--danger);font-weight:700;">⚠ Chưa đồng bộ</span>`
            : r.rule.tier === 'already_ac'
              ? `<span style="font-size:11.5px;color:var(--text-muted);">+0đ (Đã AC)</span>`
              : rankGainThis > 0
                ? `<strong class="mono" style="color:var(--success);">+${formatScoreSmart(rankGainThis)}đ</strong>${r.bonusPoints > 0 ? `<div style="font-size:10.5px;color:#f59e0b;">×10 (+${formatScoreSmart(r.bonusPoints)}đ)</div>` : ''}${r.cloudSynced ? `<div style="font-size:10px;color:var(--success);">✔ Đã lên BXH</div>` : ''}`
                : `<span style="font-size:11.5px;color:var(--text-muted);">+0đ</span>`)
        : '—';
      let detailHtml = '';
      if (r.status === 'done' && r.record?.problem) {
        const pr = r.record.problem;
        if (pr.status === 'CE') {
          detailHtml = `<details class="re-grade-row-detail"><summary style="cursor:pointer;font-weight:700;color:var(--danger);">Xem lỗi biên dịch CE (${escapeHtml(r.disp)}.cpp)</summary><pre class="ce-box" style="margin:6px 0 0 0;max-height:180px;overflow:auto;">${formatCompileLogHtml(pr.compileLog || 'Compilation Error', r.codeId)}</pre></details>`;
        } else if (Array.isArray(pr.subtasks) && pr.subtasks.length) {
          detailHtml = `<details class="re-grade-row-detail"><summary style="cursor:pointer;font-weight:600;color:var(--primary);">Chi tiết ${pr.subtasks.length} Subtask (${r.acTests}/${r.totalTests} tests)</summary>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              ${pr.subtasks.map(st => `<span class="tag-chip mono">${escapeHtml(st.name)}: <strong>${st.acCount}/${st.totalCount}</strong> (${formatScoreSmart(st.earnedPoints)}/${formatScoreSmart(st.maxPoints)}đ)</span>`).join('')}
            </div></details>`;
        }
      } else if (r.errorMsg) {
        detailHtml = `<div class="err-text" style="font-size:11.8px;margin-top:4px;">${escapeHtml(r.errorMsg)}</div>`;
      }
      if (r.syncError) {
        detailHtml += `
          <div class="re-sync-err-box">
            <span>⚠ ${escapeHtml(r.syncError)}</span>
            ${finished ? `<button type="button" class="btn btn-sm btn-danger" data-retry-sync-idx="${r.idx}">🔄 Đồng bộ lại BXH</button>` : ''}
          </div>`;
      }
      return `
        <tr>
          <td class="tc mono"><strong>B${r.idx + 1}</strong></td>
          <td>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong class="mono">${escapeHtml(r.disp)}</strong>
              ${tierPill}
            </div>
            <div style="font-size:11.8px;color:var(--text-muted);">${escapeHtml(r.meta.name || r.disp)}</div>
            ${detailHtml}
          </td>
          <td class="tc">${verdictHtml}</td>
          <td class="tc mono"><strong>${formatScoreSmart(r.earnedPoints)}</strong>/${formatScoreSmart(r.maxPoints)}</td>
          <td class="tc">${rankCell}</td>
        </tr>`;
    }).join('');

    bodyEl.innerHTML = `
      ${summaryHeroHtml}
      ${finished && hasAnySyncErr ? `<div class="callout warn" style="margin:0;padding:8px 12px;font-size:12.5px;">⚠ Có bài chưa đồng bộ được điểm lên Firebase BXH — hãy bấm nút <strong>🔄 Đồng bộ lại BXH</strong> ở hàng tương ứng trước khi đóng bảng điểm!</div>` : ''}
      <div class="table-scroll-wrap">
        <table class="oj-table">
          <thead><tr><th class="tc" style="width:46px;">STT</th><th>Bài thi</th><th class="tc" style="width:140px;">Kết quả 20 tests</th><th class="tc" style="width:92px;">Điểm bài</th><th class="tc" style="width:118px;">Cộng BXH</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      ${finished ? `
        <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding-top:4px;">
          <a href="#/standings" id="btnRealExamGoStandings" class="btn btn-soft">🏆 Xem Bảng Xếp Hạng</a>
          <button type="button" id="btnRealExamDoneClose" class="btn btn-primary">✅ Hoàn tất &amp; Đóng bảng điểm</button>
        </div>` : `<div style="text-align:center;font-size:12.5px;color:var(--text-muted);">⏳ Hội đồng đang biên dịch (${activeStdLbl}) &amp; chấm tuần tự từng bài trên 20 bộ test chuẩn. Vui lòng không đóng trình duyệt...</div>`}`;

    if (finished) {
      bodyEl.querySelectorAll('[data-retry-sync-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetRow = gradeRows[Number(btn.dataset.retrySyncIdx)];
          if (targetRow) retrySingleRowSync(targetRow);
        });
      });
      bodyEl.querySelector('#btnRealExamDoneClose')?.addEventListener('click', () => {
        modal.classList.remove('open');
        renderCurrentPage();
      });
      bodyEl.querySelector('#btnRealExamGoStandings')?.addEventListener('click', () => {
        modal.classList.remove('open');
      });
    }
  };

  renderGradingModal(false);

  let lastCloudSyncServerMs = Math.max(
    Number(state.myPublicProfile?.lastSubAt || 0),
    Number(state.myPublicProfile?.lastAcAt || 0)
  );
  const finalExamScoresMap = {};
  const isCloudJudge = state.engineMode !== 'local';

  for (const row of gradeRows) {
    if (row.status === 'skipped') continue;
    row.status = 'grading';
    row.statusText = 'Đang tải đề & bộ test...';
    renderGradingModal(false);

    try {
      let fullProb = null;
      let examForProb = ex;
      if (state.problemsMap.has(row.codeId)) {
        const info = state.problemsMap.get(row.codeId);
        fullProb = info.prob;
        examForProb = info.exam;
      } else if (state.roadmapProblemsMap.has(row.codeId)) {
        const rmInfo = await ensureRoadmapProblemLoaded(row.codeId);
        if (rmInfo?.prob) {
          fullProb = rmInfo.prob;
          examForProb = rmInfo.chapter;
        }
      }
      if (!fullProb) throw new Error(`Không tải được dữ liệu bài ${row.disp}`);
      const isRoadmap = !!fullProb.isRoadmap;
      row.maxPoints = isRoadmap
        ? getRoadmapProblemMaxPoints(row.codeId)
        : parsePtsNum(fullProb.points, row.maxPoints || 7);

      const aiAuditReport = isAdmin()
        ? createAdminExemptAiAudit(row.finalCode, '👑 Bài nộp của Quản trị viên / Giáo viên (Miễn kiểm AI · 0%)')
        : analyzeSubmissionForAI(row.finalCode, null, {
            isAdmin: false,
            referenceCode: fullProb._cloudCodeCpp || fullProb.codeCpp || null,
          });

      const judgeStartMs = safePerfNow();
      const record = await runJudge20TestsCore(examForProb, fullProb, row.finalCode, {
        scoreMode,
        strictFileIO,
        studentName,
        cppStd: activeCppStd,
        aiAuditReport,
        onProgress: (done, total) => {
          row.statusText = `Chấm ${activeStdLbl}: ${done}/${total} tests...`;
          renderGradingModal(false);
        },
      });

      const judgeWallMs = Math.round(safePerfNow() - judgeStartMs);
      const envScanPost = scanUserscriptEnvironment();
      const codeCheck = await validateCppCodeForVerdict(row.finalCode, record.verdict, record.earnedPoints, record.maxPoints, fullProb);
      const hardReasons = [...envScanPost.hardFlags, ...codeCheck.hardFlags];
      if (!hardReasons.length && isCloudJudge && (record.verdict === 'AC' || Number(record.earnedPoints || 0) > 0)) {
        const canary = await runGodboltCanaryCheck();
        if (canary.tamper) hardReasons.push({ id: 'godbolt_canary_fail', label: canary.reason });
      }
      if (hardReasons.length > 0) {
        row.status = 'error';
        row.errorMsg = `🛡 Bị chặn Anti-Tamper: ${hardReasons.map(x => x.label).join(' · ')}`;
        renderGradingModal(false);
        continue;
      }

      row.record = record;
      row.verdict = record.verdict;
      row.acTests = Number(record.acTests || 0);
      row.totalTests = Number(record.totalTests || 20);
      row.earnedPoints = Number(record.earnedPoints || 0);
      row.maxPoints = parsePtsNum(record.maxPoints, row.maxPoints);
      finalExamScoresMap[row.codeId] = row.earnedPoints;

      const prevBest = isRoadmap
        ? Number(state.myPublicProfile?.roadmapScores?.[row.codeId] || 0)
        : Number(state.myPublicProfile?.examScores?.[row.codeId] || state.user?.bestScores?.[row.codeId] || 0);

      // Compute exact scoring strictly according to attempt tier:
      // - first_x10: 1st Real Exam on unsolved problem (>= 5s solve time) -> base gain + 9x earned bonus (= x10 total!)
      // - retry_x1: 2nd+ Real Exam on unsolved problem -> normal base gain (x1), 0 bonus!
      // - already_ac: Already AC'd before -> 0 base gain, 0 bonus, no cloud submission spam!
      const effectiveMult = (row.rule.tier === 'first_x10' && totalElapsedSec >= 5) ? 10 : 1;
      const effectiveContestMode = effectiveMult >= 10 ? 'real' : (row.rule.tier === 'retry_x1' || row.rule.tier === 'first_x10' ? 'real_retry' : 'real_repeat_ac');
      row.baseGain = row.rule.tier === 'already_ac'
        ? 0
        : Math.max(0, Number((row.earnedPoints - prevBest).toFixed(2)));
      row.bonusPoints = (effectiveMult >= 10 && row.earnedPoints > 0)
        ? Number(((effectiveMult - 1) * row.earnedPoints).toFixed(2))
        : 0;

      if (isRoadmap && row.rule.tier !== 'already_ac') {
        recordRoadmapLocalSubmission(fullProb, record);
      }

      // Sync to Firebase RTDB + Firestore ONLY for first_x10 & retry_x1 (respecting RTDB 5s server-clock cooldown!)
      if (state.user && row.rule.tier !== 'already_ac') {
        const waitCooldownMs = 5600 - (getServerNowMs() - lastCloudSyncServerMs);
        if (lastCloudSyncServerMs > 0 && waitCooldownMs > 0) {
          row.statusText = '☁ Đang đồng bộ điểm lên BXH...';
          renderGradingModal(false);
          await new Promise(resolve => setTimeout(resolve, Math.min(6500, waitCooldownMs)));
        }
        const packedScoreMode = encodeSubmissionScoreMode({
          baseMode: scoreMode,
          multiplier: effectiveMult,
          solveSec: totalElapsedSec,
        });
        const payloadToSync = {
          ...record,
          scoreMode: packedScoreMode,
          solveDurationSec: totalElapsedSec,
          scoreMultiplier: effectiveMult,
          contestMode: effectiveContestMode,
          contestId: examId,
          examId: isRoadmap ? (fullProb.chapterId || examForProb.id) : examForProb.id,
          judgeEngine: isCloudJudge ? 'cloud' : 'local',
          cppStd: activeCppStd,
          aiAudit: aiAuditReport,
        };
        row.payloadToSync = payloadToSync;
        let syncedOk = false;
        let lastSyncErr = null;
        for (let attempt = 0; attempt < 2 && !syncedOk; attempt++) {
          try {
            const syncRes = await recordCloudSubmission(state.user, payloadToSync);
            lastCloudSyncServerMs = getServerNowMs();
            row.cloudSynced = true;
            row.syncError = '';
            syncedOk = true;
            if (syncRes?.updatedProfile) state.user = syncRes.updatedProfile;
            if (syncRes?.publicProfile) state.myPublicProfile = syncRes.publicProfile;
            state.problemSubsCache.delete(row.codeId);
          } catch (syncErr) {
            lastSyncErr = syncErr;
            const errStr = String(syncErr?.message || '');
            if (attempt === 0 && /permission_denied|cooldown/i.test(errStr)) {
              row.statusText = '☁ Chờ nhịp đồng bộ 5s và thử lại...';
              renderGradingModal(false);
              await new Promise(resolve => setTimeout(resolve, 5800));
            } else {
              break;
            }
          }
        }
        if (!syncedOk && lastSyncErr) {
          row.syncError = `Đã chấm xong nhưng lỗi đồng bộ Firebase: ${lastSyncErr.message}`;
        }
      }

      row.status = 'done';
      row.statusText = 'Hoàn tất';
      renderGradingModal(false);
    } catch (err) {
      row.status = 'error';
      row.errorMsg = err?.message || 'Lỗi chấm bài';
      renderGradingModal(false);
    }
  }

  // Push final graded official scores onto exam_live record for Proctor visibility
  if (state.user && Object.keys(finalExamScoresMap).length > 0) {
    for (const [pc, sc] of Object.entries(finalExamScoresMap)) {
      syncLiveExamState(state.user.uid, { status: 'finished', scoreProb: pc, scoreValue: sc }).catch(() => {});
    }
  }

  re.isGrading = false;
  await ensureCommunityStatsLoaded(true).catch(() => {});
  renderAuthHeader();
  renderCurrentPage();
  if (closeBtn) closeBtn.style.display = 'inline-flex';
  renderGradingModal(true);

  const totalBonus = gradeRows.reduce((s, r) => s + Number(r.bonusPoints || 0), 0);
  const totalBase = gradeRows.reduce((s, r) => s + Number(r.baseGain || 0), 0);
  const totalGain = Number((totalBonus + totalBase).toFixed(2));
  const nextStats = getMyTotalStats();
  const nextTier = getCompetitiveTier(nextStats.totalPoints, nextStats.solvedCount);
  if (nextTier.order > prevTierBeforeExam.order) {
    triggerRankUpCelebration({
      kicker: '🏆 THĂNG BẬC RANK SAU PHÒNG THI THẬT!',
      title: nextTier.name,
      subtitle: `Hoàn thành ${examTitle} (+${formatScoreSmart(totalGain)}đ BXH) và thăng lên ${nextTier.enName}!`,
      tier: nextTier,
      multiplier: totalBonus > 0 ? 10 : 1,
      username: state.user?.username || '',
      avatarColor: state.myPublicProfile?.avatarColor || '',
    });
  } else if (totalBonus > 0) {
    triggerRankUpCelebration({
      kicker: '🛡 HOÀN THÀNH PHÒNG THI THẬT ×10!',
      title: `+${formatScoreSmart(totalGain)} ĐIỂM XẾP HẠNG`,
      subtitle: `${examTitle}: +${formatScoreSmart(totalBase)}đ gốc + ${formatScoreSmart(totalBonus)}đ thưởng ×10 lần đầu!`,
      tier: nextTier,
      multiplier: 10,
      username: state.user?.username || '',
      avatarColor: state.myPublicProfile?.avatarColor || '',
    });
  } else if (gradeRows.some(r => r.verdict === 'AC')) {
    triggerAcConfetti();
  }
}

// --------------------- Lazy RTDB Route Subscriptions ---------------------
function getMergedSubmissions() {
  const byId = new Map();
  for (const s of state.subOlderPages) byId.set(s.id, s);
  for (const s of state.subLiveLatest) byId.set(s.id, s);
  const merged = Array.from(byId.values());
  merged.sort((a, b) => (Number(b.ts || 0) - Number(a.ts || 0)) || String(b.id).localeCompare(String(a.id)));
  return merged;
}

function syncRouteSubscriptions(page) {
  // 1. Leaderboard RTDB listener: ONLY active on Home, Standings & Profile!
  const needLeaderboard = (page === 'home' || page === 'standings' || page === 'profile') && !state.realExam.active;
  if (needLeaderboard && !state.unsubLeaderboard) {
    state.unsubLeaderboard = subscribeLeaderboard(lb => {
      state.leaderboard = lb;
      if (state.route.page === 'home') {
        renderCurrentPage();
      } else if (state.route.page === 'standings') {
        renderStandingsPage(false);
      }
      renderOnlinePresenceDock();
    }, 100);
  } else if (!needLeaderboard && state.unsubLeaderboard) {
    state.unsubLeaderboard();
    state.unsubLeaderboard = null;
  }

  // 2. Submissions RTDB listener (limitToLast(20)): ONLY active on Submissions page!
  const needSubmissions = page === 'submissions' && !state.realExam.active;
  if (needSubmissions && !state.unsubSubmissions) {
    state.subOlderPages = [];
    state.subHasMore = true;
    state.unsubSubmissions = subscribeLatestSubmissions(SUBMISSIONS_PAGE_SIZE, latest => {
      state.subLiveLatest = latest;
      if (latest.length < SUBMISSIONS_PAGE_SIZE && state.subOlderPages.length === 0) {
        state.subHasMore = false;
      }
      if (state.route.page === 'submissions') {
        renderSubmissionsTable();
      }
    });
  } else if (!needSubmissions && state.unsubSubmissions) {
    state.unsubSubmissions();
    state.unsubSubmissions = null;
    state.subOlderPages = [];
  }

  // 3. Admin Live Proctoring RTDB listener: ONLY active when Admin is on #/proctor!
  const needProctor = page === 'proctor' && isAdmin();
  if (needProctor && !state.unsubProctor) {
    state.unsubProctor = adminSubscribeAllLiveExams(list => {
      state.proctorSessions = list;
      if (state.route.page === 'proctor') {
        updateProctorDashboardInPlace();
      }
    });
  } else if (!needProctor && state.unsubProctor) {
    state.unsubProctor();
    state.unsubProctor = null;
    state.proctorCm = null;
  }
}

// --------------------- Engine Auto-Detection ---------------------
async function detectEngine() {
  const saved = (localStorage.getItem(STORAGE_SERVER_KEY) || '').trim().replace(/\/+$/, '');
  const tryProbe = async (base) => {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1800);
      const res = await fetch(`${base}/api/health`, { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        const d = await res.json();
        if (d && d.ok && d.hasJudge) return { ok: true, base };
      }
    } catch (_) {}
    return { ok: false };
  };

  let p = await tryProbe(saved);
  if (!p.ok && !saved && (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:')) {
    p = await tryProbe('http://localhost:3456');
  }

  const badge = $('engineBadgeBtn');
  const txt = $('engineBadgeText');
  badge.classList.remove('local', 'cloud');
  if (p.ok) {
    state.apiBase = p.base;
    state.engineMode = 'local';
    badge.classList.add('local');
    txt.textContent = 'Local Judge · 20 tests';
  } else {
    state.apiBase = '';
    state.engineMode = 'cloud';
    badge.classList.add('cloud');
    txt.textContent = 'Cloud C++17 · 20 tests';
  }
}

// --------------------- Theme & Auth Header ---------------------
function applyTheme(isDark) {
  document.documentElement.classList.toggle('dark-theme', isDark);
  document.body.classList.toggle('dark-theme', isDark);
  $('btnThemeToggle').textContent = isDark ? '☀ Sáng' : '🌙 Tối';
  localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
  const cmTheme = isDark ? 'dracula' : 'eclipse';
  if (state.cmEditor) {
    applyIdeEnvironmentToEditor(state.cmEditor, state.ideEnv, {
      isSiteDark: isDark,
      editorCard: $('ideEditorCard'),
      statusBarEl: $('ideStatusBar'),
      tabBarEl: $('ideChromeTabBar'),
      probCode: getProbDisplayCode(state.activeProblemRef) || 'main',
    });
  }
  if (state.modalCm) state.modalCm.setOption('theme', cmTheme);
  if (state.proctorCm) state.proctorCm.setOption('theme', cmTheme);
  document.querySelectorAll('.cm-readonly-host').forEach(el => {
    if (el._cm) el._cm.setOption('theme', cmTheme);
  });
}

function isRoadmapCodeUnlocked(probCode) {
  if (state.realExam.active) return false;
  if (isAdmin()) return true;
  return isRoadmapCodeDone(probCode);
}

function updateEditorialTabBadge(probCode) {
  const edTabBtn = document.querySelector('[data-ptab="editorial"]');
  if (!edTabBtn || !probCode) return;
  if (state.roadmapProblemsMap.has(probCode)) {
    const rmOpen = isRoadmapCodeUnlocked(probCode);
    edTabBtn.textContent = rmOpen ? '💡 Gợi ý · 🔓 Code mẫu' : '💡 Gợi ý · 🔒 Code mẫu';
    return;
  }
  const unlocked = isEditorialUnlockedForUser(probCode);
  edTabBtn.textContent = unlocked ? '🔓 Đáp án & Code Subtask' : '🔒 Đáp án (Đang khóa)';
}

function updateSubmitButtonAuthUI() {
  const btn = $('btnSubmitCode');
  const activeCode = state.route.page === 'problem' ? resolveProbRouteCode(state.route.param || '') : '';
  const inActiveReal = Boolean(state.realExam.active && activeCode && state.realExam.allowedProbs.includes(activeCode));
  if (btn && inActiveReal) {
    const alreadyLocked = Boolean(state.realExam.submittedProbs?.has(activeCode));
    btn.disabled = false;
    btn.className = 'btn btn-sm ide-submit-cta btn-re-submit-packet';
    btn.innerHTML = alreadyLocked ? '📦 Cập nhật bài nộp' : '📥 Chốt bài nộp';
    btn.title = 'Lưu mã nguồn chính thức vào gói bài thi (không chấm 20 test ẩn lúc đang thi — chấm toàn bộ khi bấm Nộp toàn bài)';
  } else if (btn && !btn.disabled) {
    const tc = btn.dataset.testCount || '20';
    if (state.user && state.user.uid) {
      btn.className = 'btn btn-sm ide-submit-cta btn-primary';
      btn.innerHTML = `🚀 Nộp bài (${tc})`;
      btn.title = `Nộp mã nguồn chấm đủ ${tc} bộ test và cộng điểm bảng xếp hạng (Ctrl + Shift + Enter)`;
    } else {
      btn.className = 'btn btn-sm ide-submit-cta';
      btn.style.background = '';
      btn.innerHTML = `🔒 Nộp bài`;
      btn.title = 'Bạn cần đăng nhập để nộp bài chấm test, lưu kết quả và lên bảng xếp hạng';
    }
  }
  const hint = $('verdictIdleHint');
  if (hint && !inActiveReal) {
    const tc = hint.dataset.testCount || '20';
    if (state.user && state.user.uid) {
      hint.innerHTML = `Viết mã C++17 (<code class="inline">Ctrl+/</code> comment · <code class="inline">Ctrl+Enter</code> chạy thử · <code class="inline">Ctrl+S</code> lưu) rồi bấm <strong>🚀 Nộp bài (${tc})</strong>!`;
    } else {
      hint.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
          <span>🔒 Bạn chưa đăng nhập — Hãy <strong>đăng nhập</strong> để nộp bài chấm ${tc} tests, lưu tiến độ và ghi danh Bảng xếp hạng (vẫn có thể bấm <strong>▶ Chạy</strong>).</span>
          <button type="button" class="btn btn-sm btn-primary" data-action="open-auth">🔑 Đăng nhập / Đăng ký nhanh</button>
        </div>`;
    }
  }
}

function renderAuthHeader() {
  const area = $('authArea');
  const adminVisible = isAdmin() ? 'inline-flex' : 'none';
  $('adminNavLink').style.display = adminVisible;
  if ($('proctorNavLink')) $('proctorNavLink').style.display = adminVisible;
  if (!state.user) {
    area.innerHTML = `<button type="button" id="btnOpenAuth" data-action="open-auth" class="btn btn-primary btn-sm">Đăng nhập</button>`;
    return;
  }
  const stats = getMyTotalStats();
  const tier = getCompetitiveTier(stats.totalPoints, stats.solvedCount);
  area.innerHTML = `
    <div class="user-chip">
      <a href="#/profile" class="user-chip-link" title="Mở Hồ sơ cá nhân · ${escapeHtml(tier.name)}">
        <span class="nav-costumed-av">${renderCostumedAvatarSvg({
          username: state.user.username,
          avatarColor: stats.avatarColor,
          tier,
          size: 28,
          showRankFrame: false,
        })}</span>
        <span style="font-weight:700;font-size:12.5px;color:var(--text-strong);">${escapeHtml(state.user.username)}</span>
      </a>
      ${isAdmin() ? '<span class="role-pill">ADMIN</span>' : ''}
      <button type="button" id="btnLogout" data-action="logout" class="btn btn-sm" style="padding:2px 8px;font-size:11.5px;">Thoát</button>
    </div>`;
}

// --------------------- Practice / Timed (×3) / Strict (×4) Contest Timer ---------------------
function startContestTimer(examId, durationMin = 180, customLabel = '', { mode = 'timed', multiplier = 3, allowedProbs = [] } = {}) {
  if (state.contestTimer?.intervalId) clearInterval(state.contestTimer.intervalId);
  const endAt = Date.now() + Math.max(1, Number(durationMin) || 180) * 60 * 1000;
  const multTag = multiplier >= 4 ? '🔥 ×4' : '⏱ ×3';
  const prefix = customLabel || examId.replace('_', ' ');
  const tick = () => {
    const rem = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
    $('contestTimerLabel').textContent = `${multTag} · ${prefix} · ${formatSecHms(rem)}`;
    if (rem === 0) {
      clearInterval(state.contestTimer.intervalId);
      showToast(`⏰ Đã hết giờ thi ${prefix}! Hệ số điểm thưởng đã kết thúc.`, 'warn', 4000);
    }
  };
  state.contestTimer = { examId, mode, multiplier, allowedProbs, label: prefix, endAt, intervalId: setInterval(tick, 1000) };
  const pill = $('contestTimerPill');
  if (pill) {
    pill.classList.add('visible');
    pill.classList.toggle('is-strict', multiplier >= 4);
  }
  tick();
}

function stopContestTimer() {
  if (state.contestTimer?.intervalId) clearInterval(state.contestTimer.intervalId);
  state.contestTimer = null;
  const pill = $('contestTimerPill');
  if (pill) {
    pill.classList.remove('visible', 'is-strict');
  }
}

// --------------------- Routing ---------------------
function parseHash() {
  const raw = (location.hash || '#/home').replace(/^#\/?/, '');
  const [pageRaw, paramRaw] = raw.split('/');
  const page = pageRaw || 'home';
  return { page, param: decodeURIComponent(paramRaw || '') };
}

function navigate(hash) {
  location.hash = hash;
}

function renderCurrentPage() {
  state.route = parseHash();
  let { page, param } = state.route;

  // Enforce strict route confinement during Real Exam Mode!
  if (state.realExam.active) {
    const allowed = state.realExam.allowedProbs;
    const resolvedParam = resolveProbRouteCode(param);
    if (page !== 'problem' || !allowed.includes(resolvedParam)) {
      const target = allowed[0] || 'CHIA3';
      if (!state.realExam.starting) {
        recordRealExamViolation('route_escape', `Cố rời khỏi phạm vi đề thi sang #/${page}${param ? '/' + param : ''}`, { showOverlay: false });
      }
      location.hash = `#/problem/${target}`;
      return;
    }
    state.activeProblemTab = 'statement';
  }

  const isRoadmapProbPage = page === 'problem' && state.roadmapProblemsMap.has(param);
  document.body.classList.toggle('is-problem-page', page === 'problem');
  document.querySelectorAll('#mainNav .nav-link').forEach(a => {
    const r = a.dataset.route;
    const active = r === page ||
      (r === 'problems' && page === 'problem' && !isRoadmapProbPage) ||
      (r === 'roadmap' && isRoadmapProbPage);
    a.classList.toggle('active', active);
  });
  document.querySelectorAll('#mobileBottomNav .mnav-item').forEach(a => {
    const r = a.dataset.mnav;
    const active = r === page ||
      (r === 'problems' && page === 'problem' && !isRoadmapProbPage) ||
      (r === 'roadmap' && isRoadmapProbPage);
    a.classList.toggle('active', active);
  });

  if (page !== 'home') {
    destroyExamCountdown();
  }
  if (page !== 'problem') {
    destroyProblemScratchpad();
    stopPracticeStopwatch();
    if (state.cmAutocomplete) { state.cmAutocomplete.destroy(); state.cmAutocomplete = null; }
    if (state.staticScanTimer) { clearTimeout(state.staticScanTimer); state.staticScanTimer = null; }
    state.staticFindings = [];
    state.activeProblemRef = null;
    state.behaviorTracker = null;
    state.cmEditor = null;
    if (state.ideFullscreen) setIdeFullscreen(false);
    if (state.zenMode) { state.zenMode = false; document.body.classList.remove('zen-mode'); }
  }
  if (page !== 'proctor') {
    state.proctorCm = null;
  }

  // Close mobile nav drawer cleanly on route navigation
  $('mainNav')?.classList.remove('mobile-open');
  $('btnMobileMenu')?.setAttribute('aria-expanded', 'false');

  syncRouteSubscriptions(page);
  syncCurrentUserPresence();
  renderOnlinePresenceDock();
  notifyChatDockRouteChanged();

  if (page === 'home') renderHomePage();
  else if (page === 'map') renderSkillMapPage($('appRoot'), getSharedUiCtx(), param);
  else if (page === 'roadmap') renderRoadmapPage(param);
  else if (page === 'problems') renderProblemsPage(param);
  else if (page === 'contests') renderContestsPage();
  else if (page === 'problem') renderProblemDetailPage(param || 'CHIA3');
  else if (page === 'submissions') renderSubmissionsPage();
  else if (page === 'standings') renderStandingsPage(true, true);
  else if (page === 'guide') renderGuidePage($('appRoot'), getSharedUiCtx());
  else if (page === 'profile') renderProfilePage(param);
  else if (page === 'admin') renderAdminPage(param);
  else if (page === 'proctor') renderProctorPage();
  else renderHomePage();
}

function stopPracticeStopwatch() {
  if (state.practiceWatch.timerId) {
    clearInterval(state.practiceWatch.timerId);
    state.practiceWatch.timerId = null;
  }
  state.practiceWatch.running = false;
}

function getProblemCatalogSafe() {
  if (!state.problemCatalog) {
    state.problemCatalog = buildUnifiedProblemCatalog(state.exams, state.roadmapData);
  }
  return state.problemCatalog;
}

function getSharedUiCtx() {
  return {
    state,
    escapeHtml,
    showToast,
    navigate,
    getProblemCatalog: getProblemCatalogSafe,
    getAllContests: getAllContestsSafe,
    openOnboardingTour: (force = true) => openOnboardingTourModal({
      force,
      isLoggedIn: Boolean(state.user),
      totalProblems: getProblemCatalogSafe().allProblems.length,
      totalContests: getAllContestsSafe().length,
      onNavigate: (h) => navigate(h),
      onOpenAuth: (m) => openAuthModal(m || 'register'),
      onOpenArmory: (t) => openMyArmory(t),
    }),
    openHandbook: (tab = 'cheatsheet') => openHsgHandbookModal(getSharedUiCtx(), tab),
    openArmory: (tab = 'outfits') => openMyArmory(tab),
    isProblemSolved: isUserProblemAC,
    isBookmarked,
    toggleBookmark,
    isTopicTheoryChecked,
    setTopicTheoryChecked,
    openProblemsetWithTopic: (topicId) => {
      state.filters.probTab = 'catalog';
      state.filters.probTopics = topicId ? [topicId] : [];
      state.filters.probProvince = 'ALL';
      state.filters.probTag = '';
      state.filters.probPage = 1;
      navigate('#/problems');
    },
    openProblemsetProvinces: () => {
      state.filters.probTab = 'provinces';
      navigate('#/problems');
    },
    openProblemsetWithProvince: (provName) => {
      state.filters.probTab = 'catalog';
      state.filters.probProvince = provName || 'ALL';
      state.filters.probKind = provName ? 'provincial' : 'ALL';
      state.filters.probTopics = [];
      state.filters.probTag = '';
      state.filters.probPage = 1;
      navigate('#/problems');
    },
    openProblemsetChecklist: () => {
      state.filters.probTab = 'topics';
      navigate('#/problems');
    },
    openProblemsetBookmarks: () => {
      state.filters.probTab = 'saved';
      navigate('#/problems');
    },
    openCustomTemplateSettings: () => {
      openCustomTemplateModal(getSharedUiCtx(), {
        prob: state.activeProblemRef,
        cmEditor: state.cmEditor,
        onApplied: () => state.behaviorTracker?.markTemplateReset(),
      });
    },
    pickRandomUnsolvedProblem: () => {
      const cat = getProblemCatalogSafe();
      const pool = cat.allProblems.filter(p => !isUserProblemAC(p.code));
      const src = pool.length ? pool : cat.allProblems;
      if (!src.length) return;
      const pick = src[Math.floor(Math.random() * src.length)];
      showToast(`🎲 Thử sức bài ngẫu nhiên: ${pick.alias || pick.code} — ${pick.name}`, 'info', 2400);
      navigate(`#/problem/${pick.code}`);
    },
  };
}

// ============================================================================
//  PAGE 1: HOME DASHBOARD
// ============================================================================
function renderHomePage() {
  const totalProbs = state.problemsMap.size;
  let solvedCount = 0;
  let totalScore = 0;
  for (const [code] of state.problemsMap.entries()) {
    if (isUserProblemAC(code)) solvedCount++;
    totalScore += getUserProblemScore(code) || 0;
  }

  const contestCards = state.exams.map(ex => {
    let earned = 0;
    const pills = ex.problems.map((p, idx) => {
      const ac = isUserProblemAC(p.code);
      const sc = getUserProblemScore(p.code);
      if (sc) earned += sc;
      return `<a class="prob-pill${ac ? ' ac' : ''}" href="#/problem/${p.code}">
        ${ac ? '✓' : `B${idx + 1}`} <span class="mono">${p.code}</span>
      </a>`;
    }).join('');
    const realElig = state.user
      ? getRealExamEligibility(ex.id)
      : { canEnter: true, alreadyTakenExam: false, allAc: false, firstX10Probs: ex.problems, retryX1Probs: [], alreadyAcProbs: [] };
    const realBtnHtml = realElig.firstX10Probs.length > 0
      ? `<button type="button" class="btn btn-danger btn-sm" data-home-real-exam="${ex.id}" title="Lần đầu Thi thật · Code trắng · Chỉ chạy Test Ví dụ · Chấm 20 test khi nộp toàn bài (×10 điểm BXH)">🛡 Thi thật ×10${realElig.alreadyAcProbs.length ? ` (${realElig.firstX10Probs.length}/${ex.problems.length})` : ''}</button>`
      : realElig.retryX1Probs.length > 0
        ? `<button type="button" class="btn btn-soft btn-sm" data-home-real-exam="${ex.id}" title="Bạn đã dùng lượt ×10 đề này. Thi lại vẫn chấm 20 test cuối giờ — bài chưa AC cộng điểm thường (×1), không ×10">🔁 Thi lại (×1)</button>`
        : `<button type="button" class="btn btn-sm" data-home-real-exam="${ex.id}" title="Tất cả bài đã AC — có thể vào thi thật lại để rèn luyện (code trắng, chấm cuối giờ, +0đ)">🔁 Thi lại (+0đ)</button>`;
    return `
      <div class="contest-mini-card">
        <div class="contest-top">
          <div>
            <div class="contest-name">Đề luyện thi HSG cấp Tỉnh — Đề số ${ex.num}</div>
            <div class="contest-theme">${cleanBackticks(ex.theme)}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-med mono">${earned.toFixed(1)} / 20đ</span>
            <a href="#/problem/${ex.problems[0].code}" class="btn btn-primary btn-sm">Luyện ngay</a>
            ${realBtnHtml}
          </div>
        </div>
        <div class="prob-pills-row">${pills}</div>
      </div>`;
  }).join('');

  const onlineMap = getOnlineByUidMap();
  const top5 = [...state.leaderboard]
    .map(u => {
      const b = getUserContestBonusInfo(u.uid);
      const eff = computeEffectiveUserPoints(u, b);
      return { ...u, _effPts: eff.totalPts, _bonus: eff.bonusPts };
    })
    .sort((a, b) => b._effPts - a._effPts)
    .slice(0, 5);
  const top5Html = top5.length
    ? `<div class="table-scroll-wrap"><table class="oj-table">
        <thead><tr><th>#</th><th>Thí sinh</th><th class="tc">AC</th><th class="tc">Điểm tích lũy</th></tr></thead>
        <tbody>${top5.map((u, i) => {
          const tier = getCompetitiveTier(u._effPts, u.solvedCount);
          const live = onlineMap.get(u.uid);
          return `
          <tr>
            <td><strong>${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</strong></td>
            <td>
              <a href="#/profile/${encodeURIComponent(u.username)}" class="student-link">
                ${renderCostumedAvatarSvg({
                  username: u.username,
                  avatarColor: u.avatarColor,
                  tier,
                  size: 34,
                  showRankFrame: true,
                  isOnline: Boolean(live),
                  rankPos: i + 1,
                })}
                <span>
                  <span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                    <strong>${escapeHtml(u.displayName || u.username)}</strong>
                    ${renderVipTitlePillHtml(u, tier, { compact: true })}
                    ${renderRankTitleBadgeHtml(tier, 0, { compact: true })}
                  </span>
                  <div style="font-size:11px;color:var(--text-muted);">
                    @${escapeHtml(u.username)}${Number(u.currentStreak || 0) > 0 ? ` · 🔥${u.currentStreak}d` : ''}${live?.probCode ? ` · <span style="color:#16a34a;font-weight:700;">● Đang làm ${escapeHtml(getProbDisplayCode(live.probCode))}</span>` : ''}
                  </div>
                </span>
              </a>
            </td>
            <td class="tc mono">${u.solvedCount || 0}</td>
            <td class="tc mono" style="font-weight:800;color:var(--primary);">${u._effPts.toFixed(1)}${u._bonus > 0 ? `<div style="font-size:10px;color:#ea580c;">+${u._bonus.toFixed(0)} Thi</div>` : ''}</td>
          </tr>`;
        }).join('')}
        </tbody>
      </table></div>`
    : `<p style="color:var(--text-muted);font-size:13px;">Chưa có thí sinh nào nộp bài trên bảng xếp hạng. Hãy đăng nhập và nộp bài đầu tiên!</p>`;

  const rm = getRoadmapOverallStats();
  const catalog = getProblemCatalogSafe();
  const dailyPicks = getDailyChallengeProblems(catalog);
  const recPicks = getSmartRecommendedProblems(catalog, isUserProblemAC, getBookmarksSet(), 4);
  const recentUnfinished = getUnfinishedRecentWork(6);
  const bmCount = getBookmarksSet().size;
  const todayKey = toLocalDateKey(new Date());
  const todayCloudAct = state.myPublicProfile?.activity?.[todayKey];
  const todayLocalAct = state.localActivity?.[todayKey];
  const todayAcCount = Math.max(Number(todayCloudAct?.ac || 0), Number(todayLocalAct?.ac || 0));
  const dailyGoalTarget = getDailyGoalTarget();
  const dailyGoalPct = Math.min(100, Math.round((todayAcCount / Math.max(1, dailyGoalTarget)) * 100));

  const recentUnfinishedHtml = recentUnfinished.length
    ? `<div class="card recent-unfinished-card" id="homeRecentUnfinishedCard">
         <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
           <div>
             <h2 class="card-title">⏳ Bài Đang Làm Dở Gần Đây (${recentUnfinished.length})</h2>
             <div style="font-size:12px;color:var(--text-muted);">Các bài bạn vừa mở, đang viết code hoặc chưa đạt AC 100% — tự động ẩn ngay khi bạn AC!</div>
           </div>
           <a href="#/problems" class="btn btn-sm btn-soft">📚 Kho bài tập →</a>
         </div>
         <div class="ru-grid">
           ${recentUnfinished.map(it => {
             const fmtPts = (v) => Number(v).toFixed(Math.abs(Number(v) - Math.round(Number(v))) < 1e-6 ? 0 : 1);
             const statusBadge = it.lastVerdict && it.lastVerdict !== 'RUN'
               ? `<span class="badge badge-${escapeHtml(it.lastVerdict)}" style="font-size:10.5px;">${escapeHtml(it.lastVerdict)}${it.bestPts !== null ? ` · ${fmtPts(it.bestPts)}/${fmtPts(it.maxPts)}đ` : ''}</span>`
               : (it.bestPts !== null
                   ? `<span class="ru-status-pill is-try mono">${fmtPts(it.bestPts)}/${fmtPts(it.maxPts)}đ</span>`
                   : (it.edited
                       ? `<span class="ru-status-pill is-draft">📝 Đang viết code</span>`
                       : `<span class="ru-status-pill is-draft">👁 Đang đọc đề</span>`));
             return `
               <div class="ru-item">
                 <div class="ru-item-top">
                   <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0;">
                     <span class="prob-alias-pill mono" style="font-size:10.8px;">${escapeHtml(it.displayCode)}</span>
                     <span class="rate-pill ${it.tierClass}" style="padding:1px 6px;font-size:10.2px;"><span class="elo">${it.rating}</span></span>
                     ${it.sourceExam ? `<span class="source-exam-mini" title="${escapeHtml(it.sourceExam)}">📜 Đề Tỉnh</span>` : `<span style="font-size:10.8px;color:var(--text-muted);">${escapeHtml(it.sourceTag)}</span>`}
                   </div>
                   <button type="button" class="ru-dismiss-btn" data-dismiss-recent="${escapeHtml(it.code)}" title="Ẩn khỏi danh sách gần đây">✕</button>
                 </div>
                 <a href="#/problem/${encodeURIComponent(it.code)}" class="ru-title">${escapeHtml(it.name)}</a>
                 <div class="ru-foot">
                   <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                     ${statusBadge}
                     <span style="font-size:10.8px;color:var(--text-muted);">${formatRelativeTimeVi(it.ts)}</span>
                   </div>
                   <a href="#/problem/${encodeURIComponent(it.code)}" class="btn btn-sm btn-primary" style="padding:3px 9px;font-size:11.5px;white-space:nowrap;">▶ Làm tiếp</a>
                 </div>
               </div>`;
           }).join('')}
         </div>
       </div>`
    : `<div class="card recent-unfinished-card" id="homeRecentUnfinishedCard" style="padding:11px 16px;">
         <div class="ru-empty-strip">
           <div>
             <strong style="color:var(--text-strong);">⏳ Bài làm gần đây chưa xong:</strong>
             <span> Chưa có bài nào đang làm dở! Khi bạn mở đề, viết code nháp hoặc nộp chưa AC, bài sẽ tự động hiện tại đây để bấm <strong>▶ Làm tiếp</strong> ngay.</span>
           </div>
           <a href="#/roadmap" class="btn btn-sm btn-soft">🧭 Chọn bài Lộ trình →</a>
         </div>
       </div>`;
  const root = $('appRoot');
  root.innerHTML = `
    <div class="container page-fade-in">
      <div class="hero">
        <div>
          <div class="hero-brand-head">
            <div class="hero-brand-crest">${renderBrandEmblemSvg(64)}</div>
            <div>
              <div class="hero-kicker-row">
                <span class="hero-kicker-pill">🇻🇳 Phủ kín ${catalog.provincesCoveredCount || 63}/63 Tỉnh/TP Việt Nam</span>
                <span class="hero-kicker-pill">⚔ ${getAllContestsSafe().length} Kỳ Thi (×3 · ×4 · ×10 Điểm)</span>
                <span class="hero-kicker-pill">⚡ ${((rm.total + totalProbs) * 20).toLocaleString('vi-VN')} GCC Tests</span>
              </div>
              <h1>Hệ thống Luyện Thi &amp; Chấm Bài HSG Tin Học THPT</h1>
            </div>
          </div>
          <p><strong>${(rm.total + totalProbs).toLocaleString('vi-VN')} bài tập C++17 (20 test/bài)</strong> gồm <strong>Bản đồ Cây Kỹ Năng 19/19 nhánh</strong>, <strong>12 Chương / ${rm.totalLessons} Chuyên đề</strong>, <strong>${catalog.provincialCount || 432} bài trích đề HSG chính thức đủ 63/63 Tỉnh/TP</strong> + <strong>${getAllContestsSafe().length} Kỳ thi bấm giờ &amp; Phòng Thi Thật ×10 điểm</strong>!</p>
          <div class="hero-actions">
            <a href="#/contests" class="btn hero-btn-contest">⚔ ${getAllContestsSafe().length} Kỳ Thi (×3 / ×4 / ×10)</a>
            <a href="#/problems/provinces" class="btn hero-btn-prov">🏛 Đề HSG 63 Tỉnh/TP (${catalog.provincialCount || 432})</a>
            <a href="#/problems" class="btn" style="background:#10b981;color:#fff;border-color:#10b981;">🔎 Kho bài &amp; Lọc (${catalog.allProblems.length.toLocaleString('vi-VN')})</a>
            <a href="#/guide" class="btn" style="background:rgba(255,255,255,0.22);color:#fff;border-color:rgba(255,255,255,0.45);">📖 Hướng dẫn chi tiết</a>
            <button type="button" id="heroBtnTour" class="btn" style="background:rgba(250,204,21,0.22);color:#fef08a;border-color:rgba(250,204,21,0.5);">🎬 Tour mới vô</button>
            <button type="button" id="heroBtnHandbook" class="btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.32);">📘 Sổ tay C++17</button>
            <button type="button" id="heroBtnRandomProb" class="btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.32);">🎲 Bốc bài</button>
            ${isAdmin() ? `<a href="#/proctor" class="btn" style="background:#dc2626;color:#fff;border-color:#dc2626;">👁 Phòng Giám Sát</a>` : ''}
            ${!state.user ? `<button id="heroLoginBtn" class="btn" style="background:#f59e0b;color:#fff;border-color:#f59e0b;">Đăng nhập / Đăng ký</button>` : ''}
          </div>
        </div>
      </div>

      <!-- HSG EXAM FLIP-CLOCK COUNTDOWN -->
      <div id="homeCountdownHost"></div>

      <!-- RECENT UNFINISHED WORK (RESUME QUICKLY) -->
      ${recentUnfinishedHtml}

      <!-- DAILY CHALLENGE, DAILY GOAL RING & SMART STUDENT RECOMMENDATIONS -->
      <div class="home-study-grid">
        <div class="card home-daily-card" style="margin:0;">
          <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
            <div>
              <h2 class="card-title">🔥 Thử Thách Hôm Nay (${new Date().toLocaleDateString('vi-VN')})</h2>
              <div style="font-size:12px;color:var(--text-muted);">Đổi mới mỗi ngày — duy trì chuỗi chăm chỉ 365 ngày của bạn!</div>
            </div>
            <div style="display:flex;gap:5px;align-items:center;">
              <button type="button" id="homeOpenHandbook" class="btn btn-sm btn-soft" title="Sổ tay tra cứu C++17 (Kiểu dữ liệu, STL, ASCII, Bit)">📖 Sổ tay</button>
              <button type="button" id="homeOpenCompCalc" class="btn btn-sm btn-soft" title="Máy tính độ phức tạp & bộ nhớ C++">🧮 Big-O</button>
            </div>
          </div>

          <div class="daily-goal-strip">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
              <span class="daily-goal-badge ${todayAcCount >= dailyGoalTarget ? 'done' : ''}">${todayAcCount >= dailyGoalTarget ? '🏆' : '🎯'}</span>
              <div style="min-width:0;flex:1;">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:3px;">
                  <strong style="color:var(--text-strong);">Mục tiêu hôm nay: ${todayAcCount} / ${dailyGoalTarget} lượt AC</strong>
                  <span class="mono" style="font-weight:800;color:${todayAcCount >= dailyGoalTarget ? 'var(--success)' : 'var(--primary)'};">${dailyGoalPct}%</span>
                </div>
                <div class="progress-bar" style="height:6px;">
                  <div class="progress-fill" style="width:${dailyGoalPct}%;background:${todayAcCount >= dailyGoalTarget ? 'var(--success)' : 'var(--primary)'};"></div>
                </div>
              </div>
            </div>
            <select id="homeDailyGoalSel" class="select" style="padding:3px 7px;font-size:11.5px;" title="Đặt mục tiêu AC mỗi ngày">
              ${[1, 2, 3, 5, 8].map(n => `<option value="${n}" ${dailyGoalTarget === n ? 'selected' : ''}>${n} AC/ngày</option>`).join('')}
            </select>
          </div>

          <div class="daily-picks-grid">
            ${dailyPicks.map(p => {
              const ac = isUserProblemAC(p.code);
              const tp = SKILL_TOPICS_MAP.get(p.primaryTopicId);
              return `
                <a href="#/problem/${p.code}" class="daily-pick-item ${ac ? 'is-ac' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <span class="tag-chip" style="font-weight:700;">${p.dailyBadge}</span>
                    ${ac ? '<span class="badge badge-AC">✓ Đã AC</span>' : `<span class="rate-pill ${p.tierClass}" style="padding:1px 6px;font-size:10.5px;"><span class="elo">${p.rating}</span></span>`}
                  </div>
                  <div class="daily-pick-name">${escapeHtml(p.name)}</div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;color:var(--text-muted);">
                    <span class="prob-alias-pill mono" style="font-size:10.5px;padding:1px 6px;">${escapeHtml(p.alias || p.code)}</span>
                    ${tp ? `<span>· ${tp.icon} ${escapeHtml(tp.shortName)}</span>` : ''}
                  </div>
                </a>`;
            }).join('')}
          </div>
        </div>

        <div class="card" style="margin:0;">
          <div class="card-hdr" style="margin-bottom:10px;padding-bottom:8px;">
            <div>
              <h2 class="card-title">🎯 Gợi Ý Bài Tiếp Theo Cho Bạn</h2>
              <div style="font-size:12px;color:var(--text-muted);">Tự động chọn theo tiến độ AC, dạng bài đang luyện &amp; danh sách đã lưu (${bmCount} ⭐)</div>
            </div>
            <a href="#/map" class="btn btn-sm btn-soft">🗺 Cây kỹ năng →</a>
          </div>
          <div class="rec-mini-list">
            ${recPicks.map(p => `
              <a href="#/problem/${p.code}" class="rec-mini-row">
                <div style="min-width:0;flex:1;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="prob-alias-pill mono" style="font-size:10.8px;padding:1px 6px;">${escapeHtml(p.alias || p.code)}</span>
                    <strong style="color:var(--text-strong);font-size:13px;">${escapeHtml(p.name)}</strong>
                  </div>
                  <div style="font-size:11.5px;color:var(--text-muted);margin-top:1px;">${escapeHtml(p.recReason)}</div>
                </div>
                <span class="rate-pill ${p.tierClass}" style="padding:1px 7px;font-size:11px;flex-shrink:0;"><span class="elo">${p.rating}</span></span>
              </a>`).join('')}
          </div>
        </div>
      </div>

      ${rm.total > 0 ? `
        <div class="home-roadmap-banner">
          <div>
            <div style="font-size:15.5px;font-weight:800;color:var(--text-strong);margin-bottom:3px;">
              🧭 Lộ trình 12 Chương · ${rm.readyLessons}/${rm.totalLessons} Chuyên đề · ${rm.total.toLocaleString('vi-VN')} Bài tập HSG (${rm.totalTests.toLocaleString('vi-VN')} Tests)
            </div>
            <div style="font-size:13px;color:var(--text-muted);">
              Kết hợp bài tập chuyên đề chuẩn hóa &amp; <strong>kho đề HSG chính thức các Tỉnh/TP</strong> · Chia 3 Subtask chuẩn <strong>20 tests/bài</strong> · Tự động đồng bộ điểm lên <strong>Bài nộp, BXH 14 bậc Rank · 22 Nhân vật &amp; 12 Hào quang VFX</strong>!
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="badge badge-AC mono" style="padding:5px 11px;font-size:12.5px;">Đã AC: ${rm.doneTotal}/${rm.total}</span>
            <a href="#/problems/provinces" class="btn btn-soft">🏛 63 Tỉnh/TP</a>
            <a href="#/map" class="btn btn-soft">🗺 Bản đồ Cây</a>
            <a href="#/roadmap" class="btn btn-primary">Mở Lộ trình học →</a>
          </div>
        </div>` : ''}

      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">Kỳ thi tuyển chọn</div>
          <div class="stat-value">${getAllContestsSafe().length} Kỳ thi</div>
          <div class="stat-sub">5 Đề chuẩn + 12 Đề mở rộng · ×3/×4/×10đ</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Chấm mặc định</div>
          <div class="stat-value">Per-Test</div>
          <div class="stat-sub">Chính xác 20 test / bài (300 tests)</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Tiến độ cá nhân</div>
          <div class="stat-value" style="color:var(--success);">${solvedCount} / ${totalProbs} AC</div>
          <div class="stat-sub">${state.user ? `Điểm tích lũy: ${totalScore.toFixed(2)} / 100` : 'Đăng nhập để lưu tiến độ'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Bảo vệ Đáp án</div>
          <div class="stat-value" style="color:var(--warn);">${state.locks.globalUnlockAll ? '🔓 Mở' : '🔒 Khóa'}</div>
          <div class="stat-sub">Hybrid RTDB + Firestore Security</div>
        </div>
      </div>

      <div class="home-grid">
          <div class="card">
            <div class="card-hdr">
              <h2 class="card-title">Bộ Đề Thi HSG (${getAllContestsSafe().length} Kỳ Thi · Nhân ×3/×4/×10 Điểm)</h2>
              <a href="#/contests" class="btn btn-sm btn-primary">Mở toàn bộ ${getAllContestsSafe().length} kỳ thi →</a>
            </div>
            ${contestCards}
          </div>

        <div>
          <div class="card">
            <div class="card-hdr">
              <h2 class="card-title">Top Xếp Hạng Lớp</h2>
              <a href="#/standings" class="btn btn-sm btn-soft">Chi tiết →</a>
            </div>
            ${top5Html}
          </div>

          <div class="card">
            <div class="card-hdr"><h2 class="card-title">Phím tắt &amp; Mẹo dùng IDE</h2></div>
            <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text);">
              <li style="margin-bottom:6px;"><strong>3 Giao diện IDE:</strong> Đổi ngay giữa <strong>Web</strong>, <strong>VS Code Dark+</strong> (bật IntelliSense + snippet) và <strong>Dev-C++ 5.11</strong> (màu Classic Plus chuẩn, tắt gợi ý code như phòng thi).</li>
              <li style="margin-bottom:6px;"><strong>Code mẫu mặc định (Local):</strong> Cài sẵn khung <code class="inline">#define</code> / <code class="inline">freopen</code> của riêng bạn trong <code class="inline">⚙ Tùy chọn</code>, lưu ngay trên máy.</li>
              <li style="margin-bottom:6px;"><strong>⚔ Stress Test &amp; 🎲 Sinh test:</strong> Tự sinh test biên hoặc chấm chéo Code chính vs Code trâu để tìm phản ví dụ khi bị WA.</li>
              <li style="margin-bottom:6px;"><strong><code class="inline">Ctrl + /</code> &amp; <code class="inline">Ctrl + S</code>:</strong> Comment dòng chuẩn VS Code, lưu nháp nhanh và tạo <strong>📌 Mốc code</strong> trước khi sửa lớn.</li>
              <li><strong>🛡 Thi thật:</strong> Khóa toàn màn hình, chặn F12/DevTools/gian lận và truyền trực tiếp về Giám thị.</li>
            </ul>
          </div>
        </div>
      </div>

      ${renderPartnerEcosystemStripHtml()}
    </div>`;

  renderMath(root);
  mountExamCountdown($('homeCountdownHost'), getSharedUiCtx());
  const heroBtn = $('heroLoginBtn');
  if (heroBtn) heroBtn.addEventListener('click', () => openAuthModal('register'));
  $('heroBtnTour')?.addEventListener('click', () => getSharedUiCtx().openOnboardingTour(true));
  $('heroBtnRandomProb')?.addEventListener('click', () => getSharedUiCtx().pickRandomUnsolvedProblem());
  $('heroBtnHandbook')?.addEventListener('click', () => openHsgHandbookModal(getSharedUiCtx(), 'cheatsheet'));
  $('homeOpenHandbook')?.addEventListener('click', () => openHsgHandbookModal(getSharedUiCtx(), 'cheatsheet'));
  $('homeOpenCompCalc')?.addEventListener('click', () => openComplexityCalculatorModal(getSharedUiCtx()));
  $('homeDailyGoalSel')?.addEventListener('change', (e) => {
    setDailyGoalTarget(Number(e.target.value));
    showToast(`🎯 Đã đặt mục tiêu ${e.target.value} lượt AC mỗi ngày!`, 'ok', 1800);
    renderHomePage();
  });
  root.querySelectorAll('[data-home-real-exam]').forEach(btn => {
    btn.addEventListener('click', () => openRealExamModal(btn.dataset.homeRealExam));
  });
  root.querySelectorAll('[data-dismiss-recent]').forEach(btn => {
    btn.addEventListener('click', () => {
      dismissRecentWork(btn.dataset.dismissRecent);
      renderHomePage();
    });
  });
}

function buildProvinceOptionsHtml(catalog, selectedProv = 'ALL') {
  const byProv = catalog?.problemsByProvince;
  const groups = VIETNAM_PROVINCE_REGIONS.map(reg => {
    const opts = reg.provinces.map(prov => {
      const cnt = (byProv?.get(prov) || []).length;
      const sel = selectedProv === prov ? ' selected' : '';
      return `<option value="${escapeHtml(prov)}"${sel}>${escapeHtml(prov)} (${cnt} bài)</option>`;
    }).join('');
    return `<optgroup label="${reg.icon} ${escapeHtml(reg.name)} (${reg.provinces.length} tỉnh/TP)">${opts}</optgroup>`;
  }).join('');
  return `<option value="ALL"${selectedProv === 'ALL' ? ' selected' : ''}>🏛 Mọi tỉnh/TP (63/63)</option>${groups}`;
}

const TIER_LABELS_VI = {
  'tier-novice': '★ Nhập môn (800–950)',
  'tier-basic': '★★ Cơ bản (1000–1150)',
  'tier-medium': '★★★ Trung bình (1200–1350)',
  'tier-good': '★★★★ Khá (1400–1550)',
  'tier-hard': '★★★★★ Khó (1600–1750)',
  'tier-expert': '👑 Chuyên sâu (1800+)',
};

// ============================================================================
//  PAGE 1B: 3-LEVEL HIERARCHICAL ROADMAP (12 CHAPTERS · 99 LESSONS · 20 TESTS)
// ============================================================================
function renderRoadmapChaptersContainer() {
  const container = $('roadmapChaptersHost');
  if (!container || !state.roadmapData) return;

  const f = state.roadmapFilters;
  const qNorm = normalizeViSearch(f.search);
  const provFilter = f.province && f.province !== 'ALL' ? f.province : '';
  const hasFilter = Boolean(qNorm || provFilter || f.tier !== 'ALL' || f.status !== 'ALL' || (f.source && f.source !== 'ALL'));
  const chapters = state.roadmapData.chapters || [];
  let visibleProbsCount = 0;
  let visibleLessonsCount = 0;
  const htmlParts = [];

  for (const ch of chapters) {
    if (!qNorm && !provFilter && f.chapter !== 'ALL' && f.source !== 'provincial' && ch.id !== f.chapter) continue;

    let chDone = 0;
    let chTotal = 0;
    const lessonBlocks = [];

    for (const les of (ch.lessons || [])) {
      const probs = les.problems || [];
      chTotal += probs.length;
      const lesDone = probs.filter(p => isRoadmapCodeDone(p.code)).length;
      chDone += lesDone;

      if (!les.ready) {
        if (hasFilter) continue;
        lessonBlocks.push(`
          <div class="lesson-accordion">
            <div class="lesson-acc-hdr upcoming">
              <div class="lesson-acc-left">
                <span class="lesson-num-badge">CĐ ${String(les.num).padStart(2, '0')}</span>
                <div style="min-width:0;">
                  <div class="lesson-acc-title">${escapeHtml(les.title)}</div>
                  <div class="lesson-acc-meta">
                    <span class="tag-chip mono">Dự kiến ${les.plannedCount} bài · Rate ${escapeHtml(les.ratingRange)}</span>
                    ${(les.keySkills || []).map(s => `<span class="tag-chip">${escapeHtml(s)}</span>`).join('')}
                  </div>
                </div>
              </div>
              <span class="badge badge-locked">⏳ Đang cập nhật</span>
            </div>
          </div>`);
        continue;
      }

      const filteredProbs = probs.filter(p => {
        if (f.tier !== 'ALL' && p.tierClass !== f.tier) return false;
        if (f.source === 'provincial' && !p.sourceExam) return false;
        if (f.source === 'original' && p.sourceExam) return false;
        if (provFilter && extractProvinceFromSourceExam(p.sourceExam || '') !== provFilter) return false;
        const done = isRoadmapCodeDone(p.code);
        if (f.status === 'done' && !done) return false;
        if (f.status === 'todo' && done) return false;
        if (qNorm) {
          const prov = extractProvinceFromSourceExam(p.sourceExam || '');
          const hay = normalizeViSearch(`${p.code} ${p.alias || ''} ${p.sourceExam || ''} ${prov} ${p.name} ${p.shortDesc || ''} chuyen de ${les.num} bai ${les.num} ${les.id} ${les.title} ${p.tier} ${p.rating} ${(p.tags || []).join(' ')} ${ch.title}`);
          if (!hay.includes(qNorm)) return false;
        }
        return true;
      });

      if (!filteredProbs.length) continue;
      visibleLessonsCount++;
      visibleProbsCount += filteredProbs.length;

      const isOpen = hasFilter || state.expandedLessonIds.has(les.id);
      const lesPct = probs.length ? Math.round((lesDone / probs.length) * 100) : 0;
      const isComplete = probs.length > 0 && lesDone === probs.length;

      const rowsHtml = isOpen ? filteredProbs.map(p => {
        const done = isRoadmapCodeDone(p.code);
        const bestSc = getRoadmapItemScore(p.code);
        const dispCode = p.alias || p.code;
        const prov = extractProvinceFromSourceExam(p.sourceExam || '');
        const tagsHtml = (p.tags || []).slice(0, 3).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('');
        return `
          <tr class="${done ? 'roadmap-row-done' : ''} roadmap-row-orig">
            <td class="tc mono" style="font-weight:700;color:var(--text-muted);width:42px;">${p.order}</td>
            <td style="width:155px;">
              <span class="rate-pill ${p.tierClass}">
                <span class="elo">${p.rating}</span>
                <span>${escapeHtml(p.tier)}</span>
              </span>
            </td>
            <td>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:2px;">
                <a href="#/problem/${p.code}" style="font-weight:700;color:var(--text-strong);text-decoration:none;">${escapeHtml(p.name)}</a>
                <span class="prob-alias-pill mono">${escapeHtml(dispCode)}</span>
                ${prov ? `<span class="prov-mini-pill">🏛 ${escapeHtml(prov)}</span>` : ''}
                ${done ? '<span class="badge badge-AC" style="font-size:10.5px;">✓ AC</span>' : ''}
              </div>
              ${p.sourceExam ? `<div style="margin:3px 0 4px 0;"><span class="source-exam-badge">📜 ${escapeHtml(p.sourceExam)}</span></div>` : ''}
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;line-height:1.4;">${cleanBackticks(p.shortDesc || '')}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;">${tagsHtml}</div>
            </td>
            <td class="tr" style="min-width:205px;">
              <div style="display:flex;gap:6px;align-items:center;justify-content:flex-end;flex-wrap:wrap;">
                ${bestSc !== null
                  ? `<span class="badge ${done ? 'badge-AC' : 'badge-PARTIAL'} mono">${formatScoreSmart(bestSc)}/${p.points}đ</span>`
                  : `<span class="tag-chip mono" title="Điểm tối đa theo mức Rate ${p.rating}">🏆 ${p.points}đ</span>`}
                <a href="#/problem/${p.code}" class="btn btn-sm btn-primary">🚀 Giải</a>
              </div>
            </td>
          </tr>`;
      }).join('') : '';

      const mobileCardsHtml = isOpen ? filteredProbs.map(p => {
        const done = isRoadmapCodeDone(p.code);
        const bestSc = getRoadmapItemScore(p.code);
        const dispCode = p.alias || p.code;
        const prov = extractProvinceFromSourceExam(p.sourceExam || '');
        return `
          <div class="mprob-card ${done ? 'is-ac' : ''}">
            <div class="mprob-top">
              <div class="mprob-codes">
                <span class="mono" style="font-size:11px;color:var(--text-muted);font-weight:700;">#${p.order}</span>
                <a href="#/problem/${p.code}" class="prob-alias-pill mono">${escapeHtml(dispCode)}</a>
                ${prov ? `<span class="prov-mini-pill">🏛 ${escapeHtml(prov)}</span>` : ''}
                ${done ? '<span class="badge badge-AC" style="font-size:10px;">✓ AC</span>' : ''}
              </div>
              <span class="rate-pill ${p.tierClass}" style="padding:1.5px 7px;font-size:10.5px;"><span class="elo">${p.rating}</span></span>
            </div>
            <a href="#/problem/${p.code}" class="mprob-title">${escapeHtml(p.name)}</a>
            ${p.sourceExam ? `<div class="mprob-source">📜 ${escapeHtml(p.sourceExam)}</div>` : ''}
            <div class="mprob-foot">
              <div class="mprob-meta-left">
                ${bestSc !== null
                  ? `<span class="badge ${done ? 'badge-AC' : 'badge-PARTIAL'} mono" style="font-size:10.5px;">${formatScoreSmart(bestSc)}/${p.points}đ</span>`
                  : `<span class="tag-chip mono">🏆 ${p.points}đ</span>`}
                ${(p.tags || []).slice(0, 2).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
              </div>
              <a href="#/problem/${p.code}" class="btn btn-sm ${done ? '' : 'btn-primary'} mprob-cta">${done ? 'Xem' : 'Giải →'}</a>
            </div>
          </div>`;
      }).join('') : '';

      const provInLes = probs.filter(p => p.sourceExam).length;
      lessonBlocks.push(`
        <div class="lesson-accordion ${isOpen ? 'open' : ''} ${isComplete ? 'lesson-complete' : ''}" data-lesson-card="${les.id}">
          <button type="button" class="lesson-acc-hdr" data-toggle-lesson="${les.id}">
            <div class="lesson-acc-left">
              <span class="lesson-num-badge">CĐ ${String(les.num).padStart(2, '0')}</span>
              <div style="min-width:0;">
                <div class="lesson-acc-title">${escapeHtml(les.title)}</div>
                <div class="lesson-acc-meta">
                  <span class="tag-chip mono">${filteredProbs.length}${hasFilter ? `/${probs.length}` : ''} bài · ${probs.length * 20} tests</span>
                  <span class="tag-chip mono">Rate ${escapeHtml(les.ratingRange)}</span>
                  ${provInLes > 0 ? `<span class="source-exam-mini">📜 ${provInLes} đề Tỉnh</span>` : ''}
                  ${(les.keySkills || []).slice(0, 3).map(s => `<span class="tag-chip">${escapeHtml(s)}</span>`).join('')}
                </div>
              </div>
            </div>
            <div class="lesson-acc-right">
              <div class="lesson-mini-prog">
                <div class="mono" style="font-size:11.5px;font-weight:700;text-align:right;color:${isComplete ? 'var(--success)' : 'var(--text-muted)'};">${lesDone}/${probs.length} AC</div>
                <div class="progress-bar" style="height:5px;margin-top:3px;">
                  <div class="progress-fill" style="width:${lesPct}%;"></div>
                </div>
              </div>
              <span class="lesson-chevron">▼</span>
            </div>
          </button>
          <div class="lesson-acc-body">
            ${isOpen ? `
              <div class="table-scroll-wrap desktop-only-table">
                <table class="oj-table">
                  <thead>
                    <tr>
                      <th class="tc">#</th>
                      <th>Mức Rate</th>
                      <th>Tên bài &amp; Mã Olympiad · Nguồn đề &amp; Kỹ năng</th>
                      <th class="tr">Điểm / Chấm C++17</th>
                    </tr>
                  </thead>
                  <tbody>${rowsHtml}</tbody>
                </table>
              </div>
              <div class="mprob-cards-list mobile-only-cards">${mobileCardsHtml}</div>` : ''}
          </div>
        </div>`);
    }

    if (!lessonBlocks.length) continue;
    const chPct = chTotal ? Math.round((chDone / chTotal) * 100) : 0;

    htmlParts.push(`
      <section class="chapter-card" id="rm_${ch.id}">
        <div class="chapter-card-hdr" style="border-left:4px solid ${ch.color || 'var(--primary)'};">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <h2>${escapeHtml(ch.icon || '📘')} ${escapeHtml(ch.title)}</h2>
              <span class="tag-chip mono">CĐ ${String(ch.lessonStart).padStart(2, '0')}–${String(ch.lessonEnd).padStart(2, '0')}</span>
              <span class="tag-chip mono">Rate ${escapeHtml(ch.ratingRange)}</span>
              <span class="badge badge-AC mono">${ch.problemCount} bài · ${(ch.problemCount * 20).toLocaleString('vi-VN')} tests</span>
            </div>
            <p>${cleanBackticks(ch.summary)}</p>
          </div>
          ${chTotal > 0 ? `
            <div class="chapter-prog-box">
              <div class="mono" style="font-size:13px;font-weight:800;color:${chDone === chTotal ? 'var(--success)' : 'var(--primary)'};">
                ${chDone} / ${chTotal} bài (${chPct}%)
              </div>
              <div class="progress-bar" style="height:7px;margin-top:5px;">
                <div class="progress-fill" style="width:${chPct}%;"></div>
              </div>
            </div>` : ''}
        </div>
        <div>${lessonBlocks.join('')}</div>
      </section>`);
  }

  container.innerHTML = htmlParts.length
    ? htmlParts.join('')
    : `<div class="card empty-filter-card">
         <div style="font-size:28px;margin-bottom:6px;">🔎</div>
         <strong>Không tìm thấy bài tập nào khớp bộ lọc hiện tại</strong>
         <div style="font-size:12.5px;color:var(--text-muted);margin:4px 0 12px 0;">Thử chọn "Tất cả 12 Chương" hoặc xóa bớt điều kiện lọc tỉnh/Rate nhé!</div>
         <button type="button" id="btnRmEmptyReset" class="btn btn-sm btn-primary">↺ Đặt lại bộ lọc Lộ trình</button>
       </div>`;

  if ($('rmCountBadge')) {
    $('rmCountBadge').textContent = `${visibleProbsCount.toLocaleString('vi-VN')} bài · ${visibleLessonsCount} CĐ`;
  }
  const clearBtn = $('rmSearchClear');
  if (clearBtn) clearBtn.style.display = f.search ? 'inline-flex' : 'none';
  const resetBtn = $('btnRmResetFilters');
  if (resetBtn) resetBtn.style.display = hasFilter ? 'inline-flex' : 'none';

  renderMath(container);

  $('btnRmEmptyReset')?.addEventListener('click', () => {
    Object.assign(state.roadmapFilters, { search: '', tier: 'ALL', status: 'ALL', source: 'ALL', province: 'ALL' });
    renderRoadmapPage();
  });

  container.querySelectorAll('[data-toggle-lesson]').forEach(btn => {
    btn.addEventListener('click', () => {
      const lid = btn.dataset.toggleLesson;
      if (state.expandedLessonIds.has(lid)) state.expandedLessonIds.delete(lid);
      else state.expandedLessonIds.add(lid);
      renderRoadmapChaptersContainer();
    });
  });
}

function renderRoadmapPage(paramRaw = '') {
  const root = $('appRoot');
  if (!state.roadmapData) {
    root.innerHTML = `<div class="container"><div class="card" style="text-align:center;padding:30px;">Đang tải lộ trình 12 Chương · 99 Chuyên đề...</div></div>`;
    return;
  }

  const pUp = String(paramRaw || '').toUpperCase();
  if (pUp && state.roadmapChaptersMap.has(pUp)) {
    state.roadmapFilters.chapter = pUp;
    const ch = state.roadmapChaptersMap.get(pUp);
    const firstReady = (ch.lessons || []).find(l => l.ready);
    if (firstReady) state.expandedLessonIds.add(firstReady.id);
  } else if (pUp && state.roadmapLessonsMap.has(pUp)) {
    const { chapter, lesson } = state.roadmapLessonsMap.get(pUp);
    state.roadmapFilters.chapter = chapter.id;
    state.expandedLessonIds.add(lesson.id);
  }

  const rm = getRoadmapOverallStats();
  const catalog = getProblemCatalogSafe();
  const f = state.roadmapFilters;
  const chapters = state.roadmapData.chapters || [];
  let provTotalCount = 0;
  for (const ch of chapters) for (const l of (ch.lessons || [])) for (const p of (l.problems || [])) if (p.sourceExam) provTotalCount++;
  const legendHtml = (state.roadmapData.ratingLegend || []).map(l => `
    <div class="rating-legend-item">
      <span class="rate-pill ${l.cls}"><span class="elo">${escapeHtml(l.range)}</span><span>${escapeHtml(l.tier)}</span></span>
      <div class="desc">${escapeHtml(l.desc)}</div>
    </div>`).join('');

  const chPillsHtml = [
    `<button type="button" class="chapter-pill ${f.chapter === 'ALL' ? 'active' : ''}" data-rm-ch="ALL">Tất cả 12 Chương <span class="ch-cnt">${rm.doneTotal}/${rm.total}</span></button>`,
    ...chapters.map(ch => {
      let d = 0, tot = 0;
      for (const l of (ch.lessons || [])) {
        for (const p of (l.problems || [])) {
          tot++;
          if (isRoadmapCodeDone(p.code)) d++;
        }
      }
      return `<button type="button" class="chapter-pill ${f.chapter === ch.id ? 'active' : ''}" data-rm-ch="${ch.id}" title="${escapeHtml(ch.title)}">
        ${escapeHtml(ch.icon || '')} C${String(ch.num).padStart(2, '0')} · ${escapeHtml(ch.shortTitle || '')}
        <span class="ch-cnt">${d}/${tot}</span>
      </button>`;
    }),
  ].join('');

  root.innerHTML = `
    <div class="container page-fade-in">
      <div class="roadmap-hero">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;">
          <div>
            <h1>🧭 Trọn bộ Lộ trình 12 Chương · 99 Chuyên đề HSG (C++17)</h1>
            <p>Hoàn chỉnh <strong>12/12 Chương · ${rm.total.toLocaleString('vi-VN')} bài tập chuyên đề chuẩn hóa</strong> từ Nhập môn tới BIT/Segment Tree/KMP/VOI, gồm <strong>${provTotalCount} bài trích đề HSG chính thức phủ kín 63/63 Tỉnh/TP Việt Nam</strong> · 20 bộ test kiểm chứng GCC C++17!</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="#/problems/provinces" class="btn btn-sm hero-btn-prov">🏛 Khám phá 63 Tỉnh/TP</a>
            <a href="#/map" class="btn btn-sm" style="background:#f59e0b;color:#fff;border-color:#f59e0b;">🗺 Bản đồ Cây (19/19)</a>
            <a href="#/problems" class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.4);">🔎 Kho bài &amp; Lọc</a>
          </div>
        </div>
        <div class="roadmap-stats-row">
          <div class="roadmap-stat-box">
            <div class="lbl">Chuyên đề đã phát hành</div>
            <div class="val">${rm.readyLessons} / ${rm.totalLessons} chuyên đề</div>
          </div>
          <div class="roadmap-stat-box">
            <div class="lbl">Kho bài &amp; Bộ test GCC</div>
            <div class="val">${rm.total.toLocaleString('vi-VN')} bài (${rm.totalTests.toLocaleString('vi-VN')} tests)</div>
          </div>
          <div class="roadmap-stat-box">
            <div class="lbl">Tiến độ của bạn</div>
            <div class="val">${rm.doneTotal} / ${rm.total} AC (${Math.round((rm.doneTotal / Math.max(1, rm.total)) * 100)}%)</div>
          </div>
          <div class="roadmap-stat-box">
            <div class="lbl">Phủ sóng HSG Việt Nam</div>
            <div class="val">63/63 Tỉnh (${provTotalCount} bài)</div>
          </div>
        </div>
      </div>

      <div class="rating-legend">${legendHtml}</div>

      <div class="chapter-pills" id="rmChapterPills">${chPillsHtml}</div>

      <div class="filter-studio" style="margin-bottom:14px;">
        <div class="filter-studio-top">
          <div class="search-capsule">
            <span class="search-ico" aria-hidden="true">🔍</span>
            <input id="rmSearch" class="search-capsule-input" type="search" placeholder="Tìm không dấu: mã bài (BITTONG, KMP...), tên bài, tỉnh (ha noi, ca mau, dak nong...), kỹ năng..." value="${escapeHtml(f.search)}" autocomplete="off" />
            <button type="button" id="rmSearchClear" class="search-clear-btn" title="Xóa từ khóa" style="display:${f.search ? 'inline-flex' : 'none'};">✕</button>
            <span id="rmCountBadge" class="search-count-pill mono"></span>
          </div>
          <div class="source-seg-group" role="group" aria-label="Nguồn bài lộ trình">
            <button type="button" class="source-seg-btn ${(f.source || 'ALL') === 'ALL' ? 'active' : ''}" data-rm-src="ALL">Tất cả <span class="seg-cnt">${rm.total}</span></button>
            <button type="button" class="source-seg-btn ${f.source === 'provincial' ? 'active' : ''}" data-rm-src="provincial">🏛 63 Tỉnh/TP <span class="seg-cnt">${provTotalCount}</span></button>
            <button type="button" class="source-seg-btn ${f.source === 'original' ? 'active' : ''}" data-rm-src="original">📘 Nền tảng <span class="seg-cnt">${rm.total - provTotalCount}</span></button>
          </div>
        </div>
        <div class="filter-controls-row">
          <select id="rmProvince" class="select filter-sel-prov" aria-label="Lọc theo tỉnh/thành phố">
            ${buildProvinceOptionsHtml(catalog, f.province || 'ALL')}
          </select>
          <select id="rmTier" class="select" aria-label="Lọc theo mức Rate">
            <option value="ALL" ${f.tier === 'ALL' ? 'selected' : ''}>⭐ Mọi mức Rate</option>
            <option value="tier-novice" ${f.tier === 'tier-novice' ? 'selected' : ''}>★ Nhập môn (800–950)</option>
            <option value="tier-basic" ${f.tier === 'tier-basic' ? 'selected' : ''}>★★ Cơ bản (1000–1150)</option>
            <option value="tier-medium" ${f.tier === 'tier-medium' ? 'selected' : ''}>★★★ Trung bình (1200–1350)</option>
            <option value="tier-good" ${f.tier === 'tier-good' ? 'selected' : ''}>★★★★ Khá (1400–1550)</option>
            <option value="tier-hard" ${f.tier === 'tier-hard' ? 'selected' : ''}>★★★★★ Khó (1600–1750)</option>
            <option value="tier-expert" ${f.tier === 'tier-expert' ? 'selected' : ''}>👑 Chuyên sâu (1800–2150)</option>
          </select>
          <select id="rmStatus" class="select" aria-label="Lọc theo trạng thái">
            <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>Mọi trạng thái</option>
            <option value="todo" ${f.status === 'todo' ? 'selected' : ''}>Chưa AC</option>
            <option value="done" ${f.status === 'done' ? 'selected' : ''}>Đã AC</option>
          </select>
          <div style="display:flex;gap:6px;margin-left:auto;flex-wrap:wrap;">
            <button type="button" id="btnRmExpandAll" class="btn btn-sm">▾ Mở hết</button>
            <button type="button" id="btnRmCollapseAll" class="btn btn-sm">▴ Thu gọn</button>
            <button type="button" id="btnRmResetFilters" class="btn btn-sm btn-soft" style="display:none;">↺ Đặt lại</button>
          </div>
        </div>
      </div>

      <div id="roadmapChaptersHost"></div>
    </div>`;

  $('rmSearch').addEventListener('input', e => { state.roadmapFilters.search = e.target.value; renderRoadmapChaptersContainer(); });
  $('rmSearchClear').addEventListener('click', () => {
    state.roadmapFilters.search = '';
    $('rmSearch').value = '';
    $('rmSearch').focus();
    renderRoadmapChaptersContainer();
  });
  $('rmProvince').addEventListener('change', e => {
    state.roadmapFilters.province = e.target.value;
    if (e.target.value !== 'ALL') state.roadmapFilters.source = 'provincial';
    root.querySelectorAll('[data-rm-src]').forEach(b => b.classList.toggle('active', b.dataset.rmSrc === (state.roadmapFilters.source || 'ALL')));
    renderRoadmapChaptersContainer();
  });
  $('rmTier').addEventListener('change', e => { state.roadmapFilters.tier = e.target.value; renderRoadmapChaptersContainer(); });
  $('rmStatus').addEventListener('change', e => { state.roadmapFilters.status = e.target.value; renderRoadmapChaptersContainer(); });
  $('btnRmResetFilters').addEventListener('click', () => {
    Object.assign(state.roadmapFilters, { search: '', tier: 'ALL', status: 'ALL', source: 'ALL', province: 'ALL' });
    renderRoadmapPage();
  });

  root.querySelectorAll('[data-rm-src]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.roadmapFilters.source = btn.dataset.rmSrc;
      if (btn.dataset.rmSrc === 'original') {
        state.roadmapFilters.province = 'ALL';
        if ($('rmProvince')) $('rmProvince').value = 'ALL';
      }
      root.querySelectorAll('[data-rm-src]').forEach(b => b.classList.toggle('active', b === btn));
      renderRoadmapChaptersContainer();
    });
  });

  $('btnRmExpandAll').addEventListener('click', () => {
    const chList = state.roadmapFilters.chapter === 'ALL' ? chapters : chapters.filter(c => c.id === state.roadmapFilters.chapter);
    for (const ch of chList) {
      for (const l of (ch.lessons || [])) {
        if (l.ready) state.expandedLessonIds.add(l.id);
      }
    }
    renderRoadmapChaptersContainer();
  });

  $('btnRmCollapseAll').addEventListener('click', () => {
    state.expandedLessonIds.clear();
    renderRoadmapChaptersContainer();
  });

  root.querySelectorAll('[data-rm-ch]').forEach(btn => {
    btn.addEventListener('click', () => {
      const chId = btn.dataset.rmCh;
      state.roadmapFilters.chapter = chId;
      if (chId !== 'ALL' && state.roadmapChaptersMap.has(chId)) {
        const ch = state.roadmapChaptersMap.get(chId);
        const firstReady = (ch.lessons || []).find(l => l.ready);
        if (firstReady) state.expandedLessonIds.add(firstReady.id);
      }
      root.querySelectorAll('[data-rm-ch]').forEach(b => b.classList.toggle('active', b === btn));
      renderRoadmapChaptersContainer();
    });
  });

  renderRoadmapChaptersContainer();
}

// ============================================================================
//  PAGE 2: UNIFIED PROBLEMSET (1,390 BÀI) · FILTER STUDIO · 63 PROVINCES · 19 TOPICS
// ============================================================================
const PROBLEMS_PER_PAGE = 30;

function getFilteredUnifiedProblems() {
  const catalog = getProblemCatalogSafe();
  const f = state.filters;
  const qNorm = normalizeViSearch(f.search);
  const selTopics = Array.isArray(f.probTopics) ? f.probTopics : [];
  const rawTag = String(f.probTag || '').trim().toLowerCase();
  const provFilter = f.probProvince && f.probProvince !== 'ALL' ? f.probProvince : '';
  const bmSet = getBookmarksSet();
  const noteSet = getNotedCodesSet();

  const out = catalog.allProblems.filter(p => {
    const ac = isUserProblemAC(p.code);
    const sc = p.kind === 'exam' ? getUserProblemScore(p.code) : getRoadmapItemScore(p.code);

    if (f.probTab === 'saved') {
      if (!bmSet.has(p.code) && !noteSet.has(p.code)) return false;
    } else {
      if (f.probKind === 'exam' && p.kind !== 'exam') return false;
      if (f.probKind === 'roadmap' && p.kind !== 'roadmap') return false;
      if (f.probKind === 'provincial' && !p.sourceExam) return false;
    }

    if (provFilter && p.province !== provFilter) return false;
    if (f.exam !== 'ALL' && p.examId !== f.exam) return false;
    if (f.diff !== 'ALL' && p.diffKey !== f.diff) return false;
    if (f.probTier !== 'ALL' && p.tierClass !== f.probTier) return false;

    if (f.status === 'AC' && !ac) return false;
    if (f.status === 'TODO' && ac) return false;
    if (f.status === 'PARTIAL' && !(sc !== null && !ac)) return false;
    if (f.status === 'BOOKMARK' && !bmSet.has(p.code)) return false;

    if (selTopics.length > 0) {
      const hasTopic = selTopics.some(tid => p.topicIds.includes(tid));
      if (!hasTopic) return false;
    }

    if (rawTag) {
      const hasTag = (p.tags || []).some(t => String(t).toLowerCase() === rawTag);
      if (!hasTag) return false;
    }

    if (qNorm && !(p.searchHayNorm || p.searchHay).includes(qNorm)) return false;
    return true;
  });

  if (f.probSort === 'rating_asc') {
    out.sort((a, b) => (a.rating - b.rating) || a.code.localeCompare(b.code));
  } else if (f.probSort === 'rating_desc') {
    out.sort((a, b) => (b.rating - a.rating) || a.code.localeCompare(b.code));
  } else if (f.probSort === 'name_asc') {
    out.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  } else if (f.probSort === 'solved_desc') {
    out.sort((a, b) => {
      const sa = getProblemCommunityStat(a.code);
      const sb = getProblemCommunityStat(b.code);
      return (sb.solvedUsersCount - sa.solvedUsersCount) || (sb.totalAttempts - sa.totalAttempts) || (a.rating - b.rating);
    });
  } else if (f.probSort === 'acrate_asc') {
    out.sort((a, b) => {
      const sa = getProblemCommunityStat(a.code);
      const sb = getProblemCommunityStat(b.code);
      const ra = sa.totalAttempts > 0 ? sa.acRatePct : 999;
      const rb = sb.totalAttempts > 0 ? sb.acRatePct : 999;
      return (ra - rb) || (sb.totalAttempts - sa.totalAttempts);
    });
  }
  return out;
}

function renderActiveFilterChipsBar() {
  const host = $('probActiveFiltersHost');
  if (!host) return;
  const f = state.filters;
  const chips = [];
  if (f.search.trim()) {
    chips.push({ key: 'search', label: `🔍 "${f.search.trim()}"` });
  }
  if (f.probTab === 'catalog' && f.probKind !== 'ALL') {
    const kLbl = f.probKind === 'provincial' ? '🏛 Đề HSG 63 Tỉnh' : (f.probKind === 'exam' ? '📝 5 Đề chuẩn' : '🧭 Lộ trình 12C');
    chips.push({ key: 'kind', label: kLbl });
  }
  if (f.probProvince && f.probProvince !== 'ALL') {
    chips.push({ key: 'province', label: `🏛 ${f.probProvince}` });
  }
  if (f.probTier !== 'ALL') {
    chips.push({ key: 'tier', label: TIER_LABELS_VI[f.probTier] || f.probTier });
  }
  if (f.status !== 'ALL') {
    const stLbl = { TODO: 'Chưa AC', PARTIAL: 'Đang làm dở', AC: 'Đã AC', BOOKMARK: '⭐ Đã lưu' }[f.status] || f.status;
    chips.push({ key: 'status', label: `Trạng thái: ${stLbl}` });
  }
  for (const tid of (f.probTopics || [])) {
    const t = SKILL_TOPICS_MAP.get(tid);
    if (t) chips.push({ key: `topic:${tid}`, label: `${t.icon} ${t.shortName}` });
  }
  if (f.probTag) {
    chips.push({ key: 'tag', label: `#${f.probTag}` });
  }

  if (!chips.length) {
    host.innerHTML = '';
    host.style.display = 'none';
    return;
  }

  host.style.display = 'flex';
  host.innerHTML = `
    <span class="af-lbl">Đang lọc:</span>
    ${chips.map(c => `<button type="button" class="af-chip" data-rm-af="${escapeHtml(c.key)}" title="Bỏ bộ lọc này">${escapeHtml(c.label)} <span class="af-x">✕</span></button>`).join('')}
    <button type="button" class="af-reset-btn" id="btnAfResetAll">↺ Xóa tất cả</button>`;

  host.querySelectorAll('[data-rm-af]').forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.rmAf;
      if (k === 'search') state.filters.search = '';
      else if (k === 'kind') state.filters.probKind = 'ALL';
      else if (k === 'province') state.filters.probProvince = 'ALL';
      else if (k === 'tier') state.filters.probTier = 'ALL';
      else if (k === 'status') state.filters.status = 'ALL';
      else if (k === 'tag') state.filters.probTag = '';
      else if (k.startsWith('topic:')) {
        const tid = k.slice(6);
        state.filters.probTopics = (state.filters.probTopics || []).filter(x => x !== tid);
      }
      state.filters.probPage = 1;
      renderProblemsPage();
    });
  });

  $('btnAfResetAll')?.addEventListener('click', () => {
    Object.assign(state.filters, {
      search: '', exam: 'ALL', diff: 'ALL', status: 'ALL',
      probKind: 'ALL', probProvince: 'ALL', probTopics: [], probTag: '',
      probTier: 'ALL', probSort: 'default', probPage: 1,
    });
    renderProblemsPage();
  });
}

function buildPageNumbersList(cur, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, cur, cur - 1, cur + 1]);
  if (cur <= 3) { pages.add(2); pages.add(3); pages.add(4); }
  if (cur >= total - 2) { pages.add(total - 1); pages.add(total - 2); pages.add(total - 3); }
  const sorted = Array.from(pages).filter(p => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) out.push('…');
    out.push(sorted[i]);
  }
  return out;
}

function renderProblemsTableBody() {
  const f = state.filters;
  const tbody = $('problemsTbody');
  const mobileHost = $('problemsMobileCards');
  const countEl = $('problemsCount');
  const searchCountEl = $('fSearchCount');
  const clearBtn = $('fSearchClear');
  const pagEl = $('problemsPagination');
  if (!tbody) return;

  const catalog = getProblemCatalogSafe();
  const matched = getFilteredUnifiedProblems();
  const totalPages = Math.max(1, Math.ceil(matched.length / PROBLEMS_PER_PAGE));
  if (f.probPage > totalPages) f.probPage = totalPages;
  if (f.probPage < 1) f.probPage = 1;

  const startIdx = (f.probPage - 1) * PROBLEMS_PER_PAGE;
  const slice = matched.slice(startIdx, startIdx + PROBLEMS_PER_PAGE);

  if (countEl) countEl.textContent = `${matched.length.toLocaleString('vi-VN')} / ${catalog.allProblems.length.toLocaleString('vi-VN')} bài`;
  if (searchCountEl) searchCountEl.textContent = `${matched.length.toLocaleString('vi-VN')} bài`;
  if (clearBtn) clearBtn.style.display = f.search ? 'inline-flex' : 'none';
  renderActiveFilterChipsBar();

  const rows = slice.map(p => {
    const ac = isUserProblemAC(p.code);
    const sc = p.kind === 'exam' ? getUserProblemScore(p.code) : getRoadmapItemScore(p.code);
    const bm = isBookmarked(p.code);
    const hasNote = hasProblemNote(p.code);
    const primaryTopic = SKILL_TOPICS_MAP.get(p.primaryTopicId);
    const statusCell = ac
      ? '<span class="badge badge-AC">✓ AC</span>'
      : (sc !== null && Number(sc) > 0 ? `<span class="badge badge-PARTIAL mono">${formatScoreSmart(sc)}/${p.points}đ</span>` : '<span style="color:var(--text-muted);">—</span>');

    const tagChips = (p.tags || []).slice(0, 3).map(tg =>
      `<button type="button" class="tag-chip tag-chip-btn ${String(f.probTag || '').toLowerCase() === tg.toLowerCase() ? 'active' : ''}" data-pick-raw-tag="${escapeHtml(tg)}" title="Lọc theo nhãn: ${escapeHtml(tg)}">${escapeHtml(tg)}</button>`
    ).join('');
    const cStat = getProblemCommunityStat(p.code);
    const rateClr = cStat.totalAttempts === 0 ? 'var(--text-muted)' : (cStat.acRatePct >= 60 ? 'var(--success)' : (cStat.acRatePct >= 30 ? 'var(--warn)' : 'var(--danger)'));

    return `
      <tr class="${ac ? 'roadmap-row-done' : ''}">
        <td class="tc">${statusCell}</td>
        <td class="mono">
          <a href="#/problem/${p.code}" class="prob-alias-pill" style="text-decoration:none;">${escapeHtml(p.alias || p.code)}</a>
          <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">${p.province ? `🏛 ${escapeHtml(p.province)}` : (p.sourceExam ? '📜 Đề HSG Tỉnh' : (p.kind === 'exam' ? '📝 Đề thi' : '🧭 Chuyên đề'))}</div>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <a href="#/problem/${p.code}" style="font-weight:700;color:var(--text-strong);">${escapeHtml(p.name)}</a>
            ${hasNote ? '<span class="tag-chip" style="font-size:10.5px;" title="Bạn có ghi chú cá nhân cho bài này">📝 Ghi chú</span>' : ''}
          </div>
          ${p.sourceExam ? `<div style="margin-top:3px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">${p.province ? `<button type="button" class="prov-mini-pill prov-mini-btn" data-quick-prov="${escapeHtml(p.province)}" title="Lọc tất cả bài của ${escapeHtml(p.province)}">🏛 ${escapeHtml(p.province)}</button>` : ''}<span class="source-exam-badge">📜 ${escapeHtml(p.sourceExam)}</span></div>` : ''}
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;align-items:center;">
            ${primaryTopic ? `<button type="button" class="topic-mini-badge" style="--tp-c:${primaryTopic.color};" data-quick-topic="${primaryTopic.id}">${primaryTopic.icon} ${escapeHtml(primaryTopic.shortName)}</button>` : ''}
            ${tagChips}
          </div>
        </td>
        <td class="tc">
          <div class="prob-comm-cell" title="${cStat.solvedUsersCount} người hoàn thành · ${cStat.totalAttempts} lượt nộp · Tỷ lệ AC ${cStat.acRatePct}%${cStat.avgSolveSec ? ` · TB ${formatSolveDuration(cStat.avgSolveSec)}` : ''}">
            <div class="prob-comm-top mono">
              <span>👥 <strong>${cStat.solvedUsersCount}</strong></span>
              <span style="color:${rateClr};font-weight:800;">${cStat.totalAttempts > 0 ? `${cStat.acRatePct}%` : '—'}</span>
            </div>
            <div class="prob-comm-bar"><span style="width:${cStat.totalAttempts > 0 ? cStat.acRatePct : 0}%;background:${rateClr};"></span></div>
            <div class="prob-comm-sub mono">${cStat.totalAttempts} lượt${cStat.avgSolveSec ? ` · ⏱${formatSolveDuration(cStat.avgSolveSec)}` : ''}</div>
          </div>
        </td>
        <td class="tc">
          <span class="rate-pill ${p.tierClass}" style="font-size:11px;">
            <span class="elo">${p.rating}</span>
            <span>${p.diffKey === 'easy' ? 'Dễ' : (p.diffKey === 'med' ? 'Vừa' : 'Khó')}</span>
          </span>
        </td>
        <td class="tc mono" style="font-size:12px;"><strong>${escapeHtml(p.pointsLabel)}</strong></td>
        <td class="tc">
          <div style="display:flex;gap:5px;justify-content:center;align-items:center;">
            <button type="button" class="btn-bm-star ${bm ? 'active' : ''}" data-toggle-bm="${p.code}" title="${bm ? 'Bỏ lưu bài' : 'Lưu bài để ôn lại sau'}">${bm ? '⭐' : '☆'}</button>
            <a href="#/problem/${p.code}" class="btn btn-sm ${ac ? '' : 'btn-primary'}">${ac ? 'Xem' : 'Giải →'}</a>
          </div>
        </td>
      </tr>`;
  });

  tbody.innerHTML = rows.length
    ? rows.join('')
    : '<tr><td colspan="7" class="tc" style="padding:28px;color:var(--text-muted);">Không tìm thấy bài tập nào phù hợp với bộ lọc hiện tại. Hãy thử bỏ bớt bộ lọc dạng bài, tỉnh hoặc từ khóa!</td></tr>';

  if (mobileHost) {
    mobileHost.innerHTML = slice.length
      ? slice.map(p => {
          const ac = isUserProblemAC(p.code);
          const sc = p.kind === 'exam' ? getUserProblemScore(p.code) : getRoadmapItemScore(p.code);
          const bm = isBookmarked(p.code);
          const primaryTopic = SKILL_TOPICS_MAP.get(p.primaryTopicId);
          return `
            <div class="mprob-card ${ac ? 'is-ac' : ''}">
              <div class="mprob-top">
                <div class="mprob-codes">
                  <a href="#/problem/${p.code}" class="prob-alias-pill mono">${escapeHtml(p.alias || p.code)}</a>
                  ${ac ? '<span class="badge badge-AC" style="font-size:10px;">✓ AC</span>' : (sc !== null && Number(sc) > 0 ? `<span class="badge badge-PARTIAL mono" style="font-size:10px;">${formatScoreSmart(sc)}/${p.points}đ</span>` : '')}
                  ${p.province ? `<button type="button" class="prov-mini-pill prov-mini-btn" data-quick-prov="${escapeHtml(p.province)}">🏛 ${escapeHtml(p.province)}</button>` : `<span class="mprob-src-lbl mono">${escapeHtml(p.sourceLabel)}</span>`}
                </div>
                <span class="rate-pill ${p.tierClass}" style="padding:1.5px 7px;font-size:10.5px;"><span class="elo">${p.rating}</span></span>
              </div>
              <a href="#/problem/${p.code}" class="mprob-title">${escapeHtml(p.name)}</a>
              ${p.sourceExam ? `<div class="mprob-source">📜 ${escapeHtml(p.sourceExam)}</div>` : ''}
              <div class="mprob-foot">
                <div class="mprob-meta-left">
                  ${primaryTopic ? `<button type="button" class="topic-mini-badge" style="--tp-c:${primaryTopic.color};" data-quick-topic="${primaryTopic.id}">${primaryTopic.icon} ${escapeHtml(primaryTopic.shortName)}</button>` : ''}
                  <span class="tag-chip mono">${escapeHtml(p.pointsLabel)}</span>
                  ${(() => {
                    const cs = getProblemCommunityStat(p.code);
                    return `<span class="tag-chip mono" style="font-size:10.5px;">👥 ${cs.solvedUsersCount} AC · ${cs.totalAttempts > 0 ? cs.acRatePct + '%' : '0 lượt'}</span>`;
                  })()}
                </div>
                <div class="mprob-actions">
                  <button type="button" class="btn-bm-star ${bm ? 'active' : ''}" data-toggle-bm="${p.code}" aria-label="Lưu bài">${bm ? '⭐' : '☆'}</button>
                  <a href="#/problem/${p.code}" class="btn btn-sm ${ac ? '' : 'btn-primary'} mprob-cta">${ac ? 'Xem' : 'Giải →'}</a>
                </div>
              </div>
            </div>`;
        }).join('')
      : `<div class="empty-filter-card">
           <div style="font-size:26px;margin-bottom:5px;">🔎</div>
           <strong>Không có bài nào khớp bộ lọc</strong>
           <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">Bấm vào nút ✕ trên các thẻ lọc phía trên để mở rộng kết quả.</div>
         </div>`;
  }

  renderMath(tbody);
  if (mobileHost) renderMath(mobileHost);

  const bindListEvents = (scope) => {
    if (!scope) return;
    scope.querySelectorAll('[data-toggle-bm]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.dataset.toggleBm;
        const nowBm = toggleBookmark(code);
        showToast(nowBm ? `⭐ Đã lưu ${code} vào danh sách ôn lại` : `Đã bỏ lưu ${code}`, 'ok', 1500);
        renderProblemsTableBody();
        const savedBadge = $('probSavedTabCnt');
        if (savedBadge) savedBadge.textContent = String(new Set([...getBookmarksSet(), ...getNotedCodesSet()]).size);
      });
    });

    scope.querySelectorAll('[data-pick-raw-tag]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tg = btn.dataset.pickRawTag;
        state.filters.probTag = state.filters.probTag === tg ? '' : tg;
        state.filters.probPage = 1;
        renderProblemsPage();
      });
    });

    scope.querySelectorAll('[data-quick-topic]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.quickTopic;
        state.filters.probTopics = [tid];
        state.filters.probPage = 1;
        renderProblemsPage();
      });
    });

    scope.querySelectorAll('[data-quick-prov]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prov = btn.dataset.quickProv;
        state.filters.probProvince = state.filters.probProvince === prov ? 'ALL' : prov;
        state.filters.probKind = state.filters.probProvince === 'ALL' ? 'ALL' : 'provincial';
        state.filters.probPage = 1;
        renderProblemsPage();
      });
    });
  };
  bindListEvents(tbody);
  bindListEvents(mobileHost);

  if (pagEl) {
    const pageNums = buildPageNumbersList(f.probPage, totalPages);
    pagEl.innerHTML = `
      <span class="pag-info">Hiển thị <strong>${matched.length ? startIdx + 1 : 0}–${Math.min(startIdx + PROBLEMS_PER_PAGE, matched.length)}</strong> / <strong>${matched.length.toLocaleString('vi-VN')}</strong> bài</span>
      <div class="pag-controls">
        <button type="button" id="btnProbPrevPage" class="btn btn-sm" ${f.probPage <= 1 ? 'disabled' : ''}>← Trước</button>
        <div class="pag-nums">
          ${pageNums.map(p => p === '…'
            ? '<span class="pag-dots">…</span>'
            : `<button type="button" class="pag-num-btn ${p === f.probPage ? 'active' : ''}" data-goto-page="${p}">${p}</button>`
          ).join('')}
        </div>
        <button type="button" id="btnProbNextPage" class="btn btn-sm" ${f.probPage >= totalPages ? 'disabled' : ''}>Sau →</button>
      </div>`;
    const goPage = (p) => {
      state.filters.probPage = p;
      renderProblemsTableBody();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    $('btnProbPrevPage')?.addEventListener('click', () => goPage(f.probPage - 1));
    $('btnProbNextPage')?.addEventListener('click', () => goPage(f.probPage + 1));
    pagEl.querySelectorAll('[data-goto-page]').forEach(btn => {
      btn.addEventListener('click', () => goPage(Number(btn.dataset.gotoPage)));
    });
  }
}

function renderProvincesExplorerSection(host) {
  const catalog = getProblemCatalogSafe();
  const f = state.filters;
  let provincesStarted = 0;
  let provincesMastered = 0;
  let totalProvProbs = 0;
  let totalProvAc = 0;

  for (const prov of VIETNAM_63_PROVINCES) {
    const list = catalog.problemsByProvince.get(prov) || [];
    const ac = list.filter(p => isUserProblemAC(p.code)).length;
    totalProvProbs += list.length;
    totalProvAc += ac;
    if (ac > 0) provincesStarted++;
    if (list.length > 0 && ac === list.length) provincesMastered++;
  }

  const renderGrid = () => {
    const gridHost = $('provRegionsGridHost');
    if (!gridHost) return;
    const qNorm = normalizeViSearch(f.provSearch || '');
    const regFilter = f.provRegion || 'ALL';
    const stFilter = f.provStatus || 'ALL';
    let shownCount = 0;

    const sectionsHtml = VIETNAM_PROVINCE_REGIONS
      .filter(reg => regFilter === 'ALL' || reg.id === regFilter)
      .map(reg => {
        let regProbs = 0;
        let regAc = 0;
        const cards = [];
        for (const prov of reg.provinces) {
          const list = catalog.problemsByProvince.get(prov) || [];
          const ac = list.filter(p => isUserProblemAC(p.code)).length;
          regProbs += list.length;
          regAc += ac;
          if (qNorm && !normalizeViSearch(prov).includes(qNorm)) continue;
          if (stFilter === 'started' && ac === 0) continue;
          if (stFilter === 'todo' && list.length > 0 && ac === list.length) continue;
          shownCount++;
          const pct = list.length ? Math.round((ac / list.length) * 100) : 0;
          const minR = list.length ? list[0].rating : 0;
          const maxR = list.length ? list[list.length - 1].rating : 0;
          const stateCls = list.length > 0 && ac === list.length ? 'is-mastered' : (ac > 0 ? 'is-started' : '');
          cards.push(`
            <button type="button" class="prov-card ${stateCls}" data-open-province="${escapeHtml(prov)}" style="--reg-c:${reg.color};">
              <div class="prov-card-top">
                <strong class="prov-card-name">${escapeHtml(prov)}</strong>
                <span class="prov-card-badge mono">${list.length > 0 && ac === list.length ? '🌟' : (ac > 0 ? '🔥' : '📜')} ${list.length} bài</span>
              </div>
              <div class="prov-card-meta">
                <span>${ac}/${list.length} AC (${pct}%)</span>
                <span class="mono">${minR ? `R ${minR}${maxR !== minR ? `–${maxR}` : ''}` : ''}</span>
              </div>
              <div class="progress-bar" style="height:5px;">
                <div class="progress-fill" style="width:${pct}%;background:${reg.color};"></div>
              </div>
            </button>`);
        }
        if (!cards.length) return '';
        const regPct = regProbs ? Math.round((regAc / regProbs) * 100) : 0;
        return `
          <section class="prov-region-sec">
            <div class="prov-region-hdr">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="prov-region-ico" style="background:${reg.color}1a;color:${reg.color};">${reg.icon}</span>
                <h3>${escapeHtml(reg.name)}</h3>
                <span class="tag-chip mono">${cards.length} tỉnh/TP · ${regProbs} bài</span>
              </div>
              <span class="mono" style="font-size:12px;font-weight:700;color:${reg.color};">AC: ${regAc}/${regProbs} (${regPct}%)</span>
            </div>
            <div class="prov-grid">${cards.join('')}</div>
          </section>`;
      }).join('');

    gridHost.innerHTML = sectionsHtml || `
      <div class="empty-filter-card">
        <div style="font-size:26px;margin-bottom:5px;">🗺</div>
        <strong>Không tìm thấy tỉnh/TP nào khớp "${escapeHtml(f.provSearch || '')}"</strong>
      </div>`;

    const clearEl = $('provSearchClear');
    if (clearEl) clearEl.style.display = f.provSearch ? 'inline-flex' : 'none';
    const cntEl = $('provShownCount');
    if (cntEl) cntEl.textContent = `${shownCount}/63 tỉnh`;

    gridHost.querySelectorAll('[data-open-province]').forEach(btn => {
      btn.addEventListener('click', () => {
        const prov = btn.dataset.openProvince;
        state.filters.probTab = 'catalog';
        state.filters.probProvince = prov;
        state.filters.probKind = 'provincial';
        state.filters.probTopics = [];
        state.filters.probTag = '';
        state.filters.probPage = 1;
        renderProblemsPage();
      });
    });
  };

  host.innerHTML = `
    <div class="prov-hero-strip">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:16px;color:var(--text-strong);">🇻🇳 Kho Đề Thi HSG Tin Học 63/63 Tỉnh Thành Việt Nam</strong>
          <span class="badge badge-AC mono">Phủ kín 63/63 tỉnh</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">
          Tổng hợp <strong>${totalProvProbs} bài trích từ đề thi HSG chính thức</strong> của đầy đủ 63 tỉnh/thành phố (Miền Bắc · Miền Trung - Tây Nguyên · Miền Nam). Bấm vào bất kỳ tỉnh nào để luyện ngay!
        </div>
      </div>
      <div class="prov-hero-kpis">
        <span class="badge badge-med mono">🏛 Đã chạm: ${provincesStarted}/63 tỉnh</span>
        <span class="badge badge-AC mono">🌟 Trọn bộ: ${provincesMastered}/63 tỉnh</span>
        <span class="tag-chip mono">✓ AC: ${totalProvAc}/${totalProvProbs} bài</span>
      </div>
    </div>

    <div class="filter-studio" style="margin-bottom:14px;">
      <div class="filter-studio-top">
        <div class="search-capsule">
          <span class="search-ico" aria-hidden="true">🔍</span>
          <input id="provSearchInp" class="search-capsule-input" type="search" placeholder="Tìm nhanh tỉnh/TP không dấu (vd: ha noi, dak nong, ca mau, hue, quang ngai...)" value="${escapeHtml(f.provSearch || '')}" autocomplete="off" />
          <button type="button" id="provSearchClear" class="search-clear-btn" title="Xóa" style="display:${f.provSearch ? 'inline-flex' : 'none'};">✕</button>
          <span id="provShownCount" class="search-count-pill mono">63/63 tỉnh</span>
        </div>
        <div class="source-seg-group" role="group" aria-label="Lọc theo miền">
          <button type="button" class="source-seg-btn ${(f.provRegion || 'ALL') === 'ALL' ? 'active' : ''}" data-prov-reg="ALL">Cả nước <span class="seg-cnt">63</span></button>
          ${VIETNAM_PROVINCE_REGIONS.map(r => `<button type="button" class="source-seg-btn ${f.provRegion === r.id ? 'active' : ''}" data-prov-reg="${r.id}">${r.icon} ${escapeHtml(r.shortName)} <span class="seg-cnt">${r.provinces.length}</span></button>`).join('')}
        </div>
      </div>
      <div class="filter-controls-row" style="justify-content:space-between;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:12px;color:var(--text-muted);font-weight:600;">Trạng thái tỉnh:</span>
          <button type="button" class="btn btn-sm ${(f.provStatus || 'ALL') === 'ALL' ? 'btn-primary' : ''}" data-prov-st="ALL">Tất cả</button>
          <button type="button" class="btn btn-sm ${f.provStatus === 'todo' ? 'btn-primary' : ''}" data-prov-st="todo">Chưa hoàn thành</button>
          <button type="button" class="btn btn-sm ${f.provStatus === 'started' ? 'btn-primary' : ''}" data-prov-st="started">🔥 Đã có AC</button>
        </div>
        <button type="button" id="btnProvOpenAllCatalog" class="btn btn-sm btn-soft">📜 Xem toàn bộ ${totalProvProbs} bài Đề Tỉnh →</button>
      </div>
    </div>

    <div id="provRegionsGridHost"></div>`;

  $('provSearchInp')?.addEventListener('input', e => {
    state.filters.provSearch = e.target.value;
    renderGrid();
  });
  $('provSearchClear')?.addEventListener('click', () => {
    state.filters.provSearch = '';
    $('provSearchInp').value = '';
    $('provSearchInp').focus();
    renderGrid();
  });
  host.querySelectorAll('[data-prov-reg]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.provRegion = btn.dataset.provReg;
      host.querySelectorAll('[data-prov-reg]').forEach(b => b.classList.toggle('active', b === btn));
      renderGrid();
    });
  });
  host.querySelectorAll('[data-prov-st]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.provStatus = btn.dataset.provSt;
      host.querySelectorAll('[data-prov-st]').forEach(b => b.classList.toggle('btn-primary', b === btn));
      renderGrid();
    });
  });
  $('btnProvOpenAllCatalog')?.addEventListener('click', () => {
    state.filters.probTab = 'catalog';
    state.filters.probKind = 'provincial';
    state.filters.probProvince = 'ALL';
    state.filters.probPage = 1;
    renderProblemsPage();
  });

  renderGrid();
}

function renderTopicsChecklistSection(host) {
  const catalog = getProblemCatalogSafe();
  const liveTopics = SKILL_TOPICS.filter(t => t.ready);
  const upcomingTopics = SKILL_TOPICS.filter(t => !t.ready);
  const totalChecked = getCheckedTopicsCount();
  const masteredCnt = liveTopics.filter(t => {
    const list = catalog.problemsByTopic.get(t.id) || [];
    const ac = list.filter(p => isUserProblemAC(p.code)).length;
    return list.length > 0 && (ac / list.length) >= 0.75;
  }).length;

  const renderCard = (t) => {
    const list = catalog.problemsByTopic.get(t.id) || [];
    const acCount = list.filter(p => isUserProblemAC(p.code)).length;
    const pct = list.length ? Math.round((acCount / list.length) * 100) : 0;
    const checked = isTopicTheoryChecked(t.id);
    const masteryBadge = !t.ready
      ? '<span class="badge badge-locked">⏳ Đang cập nhật</span>'
      : pct >= 75
        ? '<span class="badge badge-AC">🌟 Thành thạo</span>'
        : pct >= 30
          ? '<span class="badge badge-med">🔥 Đang vững</span>'
          : acCount > 0
            ? '<span class="badge badge-PARTIAL">🌱 Đang luyện</span>'
            : '<span class="tag-chip">Chưa bắt đầu</span>';

    const starter = list.find(p => !isUserProblemAC(p.code)) || list[0];
    const samplePills = list.slice(0, 4).map(p => {
      const ac = isUserProblemAC(p.code);
      return `<a href="#/problem/${p.code}" class="prob-pill${ac ? ' ac' : ''}" title="${escapeHtml(p.name)} (Rate ${p.rating})">${ac ? '✓ ' : ''}<span class="mono">${escapeHtml(p.alias || p.code)}</span></a>`;
    }).join('');

    return `
      <div class="topic-dir-card ${checked ? 'is-theory-checked' : ''} ${t.ready ? '' : 'is-upcoming'}" style="border-top:3.5px solid ${t.color};">
        <div class="topic-dir-top">
          <div style="display:flex;gap:10px;align-items:flex-start;min-width:0;">
            <span class="topic-dir-icon" style="background:${t.color}1a;color:${t.color};">${t.icon}</span>
            <div style="min-width:0;">
              <div style="font-size:11px;font-weight:700;color:${t.color};">${escapeHtml(t.tierLabel)} · Rate ${escapeHtml(t.eloRange)}</div>
              <h3 class="topic-dir-title">${escapeHtml(t.name)}</h3>
            </div>
          </div>
          ${masteryBadge}
        </div>
        <p class="topic-dir-desc">${escapeHtml(t.desc)}</p>

        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:4px;">
          <span style="color:var(--text-muted);">Tiến độ giải bài</span>
          <strong class="mono" style="color:${pct >= 75 ? 'var(--success)' : 'var(--text-strong)'};">${acCount} / ${list.length} bài AC (${pct}%)</strong>
        </div>
        <div class="progress-bar" style="height:7px;margin-bottom:10px;">
          <div class="progress-fill" style="width:${pct}%;background:${t.color};"></div>
        </div>

        <label class="topic-theory-toggle">
          <input type="checkbox" data-chk-topic-theory="${t.id}" ${checked ? 'checked' : ''} />
          <span>Đã nắm vững lý thuyết &amp; mẫu cài đặt dạng này</span>
        </label>

        <div class="prob-pills-row" style="margin:8px 0 10px 0;">${samplePills}</div>

        <div class="topic-dir-actions">
          <button type="button" class="btn btn-sm btn-primary" data-dir-filter-topic="${t.id}">🔎 Xem ${list.length} bài</button>
          ${starter ? `<a href="#/problem/${starter.code}" class="btn btn-sm btn-soft">🚀 Làm: ${escapeHtml(starter.alias || starter.code)}</a>` : ''}
          <button type="button" class="btn btn-sm" data-dir-random-topic="${t.id}" title="Bốc ngẫu nhiên 1 bài chưa AC của dạng này">🎲</button>
          <a href="#/map/${t.id}" class="btn btn-sm" title="Xem vị trí trên Bản đồ Cây Kỹ Năng">🗺</a>
        </div>
      </div>`;
  };

  host.innerHTML = `
    <div class="topic-checklist-summary">
      <div>
        <strong>📋 Danh sách Checklist ${liveTopics.length}/${SKILL_TOPICS.length} Dạng bài HSG C++17 (Chuẩn Đề Thi Tỉnh &amp; VOI)</strong>
        <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">
          Đầy đủ cả 19 nhánh kỹ năng từ Nhập môn tới BIT/SegTree/KMP/VOI — tích chọn lý thuyết đã học và bấm <strong>🔎 Xem bài</strong> để luyện tập trung!
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <span class="badge badge-AC mono">☑ Lý thuyết: ${totalChecked}/${liveTopics.length}</span>
        <span class="badge badge-med mono">🌟 Thành thạo: ${masteredCnt}/${liveTopics.length}</span>
        <a href="#/map" class="btn btn-sm btn-primary">🗺 Mở Cây Kỹ Năng →</a>
      </div>
    </div>

    <div class="topic-dir-grid">${liveTopics.map(renderCard).join('')}</div>

    ${upcomingTopics.length ? `
      <h3 style="margin:22px 0 10px 0;font-size:15px;color:var(--text-muted);">⏳ Chuyên đề sắp mở</h3>
      <div class="topic-dir-grid">${upcomingTopics.map(renderCard).join('')}</div>` : ''}`;

  host.querySelectorAll('[data-chk-topic-theory]').forEach(chk => {
    chk.addEventListener('change', () => {
      const tid = chk.dataset.chkTopicTheory;
      setTopicTheoryChecked(tid, chk.checked);
      const t = SKILL_TOPICS_MAP.get(tid);
      showToast(chk.checked ? `☑ Đã tích nắm vững dạng: ${t?.shortName || tid}` : `Đã bỏ tích dạng: ${t?.shortName || tid}`, 'ok', 1600);
      renderTopicsChecklistSection(host);
    });
  });

  host.querySelectorAll('[data-dir-filter-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.probTab = 'catalog';
      state.filters.probTopics = [btn.dataset.dirFilterTopic];
      state.filters.probProvince = 'ALL';
      state.filters.probTag = '';
      state.filters.probPage = 1;
      renderProblemsPage();
    });
  });

  host.querySelectorAll('[data-dir-random-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const list = catalog.problemsByTopic.get(btn.dataset.dirRandomTopic) || [];
      const todo = list.filter(p => !isUserProblemAC(p.code));
      const pool = todo.length ? todo : list;
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      showToast(`🎲 Ngẫu nhiên: ${pick.alias || pick.code} — ${pick.name}`, 'info', 2200);
      navigate(`#/problem/${pick.code}`);
    });
  });
}

function renderProblemsPage(paramRaw = '') {
  const f = state.filters;
  if (paramRaw === 'topics') f.probTab = 'topics';
  else if (paramRaw === 'provinces') f.probTab = 'provinces';
  else if (paramRaw === 'saved') f.probTab = 'saved';
  else if (paramRaw && SKILL_TOPICS_MAP.has(paramRaw)) {
    f.probTab = 'catalog';
    f.probTopics = [paramRaw];
    f.probProvince = 'ALL';
    f.probPage = 1;
  }

  const catalog = getProblemCatalogSafe();
  const liveTopics = SKILL_TOPICS.filter(t => t.ready);
  const selTopics = new Set(f.probTopics || []);
  const savedTotal = new Set([...getBookmarksSet(), ...getNotedCodesSet()]).size;
  const provCount = catalog.provincialCount || catalog.allProblems.filter(x => x.sourceExam).length;

  const root = $('appRoot');
  root.innerHTML = `
    <div class="container-wide page-fade-in">
      <div class="card prob-page-card">
        <div class="card-hdr" style="flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <h2 class="card-title">📚 Kho Bài Tập &amp; Đề HSG 63 Tỉnh/TP (<span id="problemsCount">${catalog.allProblems.length.toLocaleString('vi-VN')} bài</span>)</h2>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">
              Tìm kiếm không dấu siêu nhanh trên <strong>${catalog.allProblems.length.toLocaleString('vi-VN')} bài</strong> · <strong>19 Dạng thuật toán</strong> · <strong>63/63 Tỉnh/TP Việt Nam</strong> · <strong>5 Đề thi chuẩn</strong>!
            </div>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <button type="button" id="btnProbRandom" class="btn btn-sm btn-soft">🎲 Bốc bài ngẫu nhiên</button>
            <a href="#/map" class="btn btn-sm btn-primary">🗺 Cây Kỹ Năng →</a>
          </div>
        </div>

        <div class="sub-tabs prob-main-tabs" style="margin-top:0;margin-bottom:14px;">
          <button type="button" class="sub-tab ${f.probTab === 'catalog' ? 'active' : ''}" data-ptab-view="catalog">🔎 Kho bài &amp; Lọc (${catalog.allProblems.length.toLocaleString('vi-VN')})</button>
          <button type="button" class="sub-tab ${f.probTab === 'provinces' ? 'active' : ''}" data-ptab-view="provinces">🏛 63 Tỉnh/TP (${provCount})</button>
          <button type="button" class="sub-tab ${f.probTab === 'topics' ? 'active' : ''}" data-ptab-view="topics">📋 ${liveTopics.length} Dạng bài</button>
          <button type="button" class="sub-tab ${f.probTab === 'saved' ? 'active' : ''}" data-ptab-view="saved">⭐ Đã lưu (<span id="probSavedTabCnt">${savedTotal}</span>)</button>
        </div>

        <div id="problemsMainBody"></div>
      </div>
    </div>`;

  root.querySelectorAll('[data-ptab-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.probTab = btn.dataset.ptabView;
      state.filters.probPage = 1;
      renderProblemsPage();
    });
  });

  $('btnProbRandom')?.addEventListener('click', () => {
    const matched = f.probTab === 'catalog' ? getFilteredUnifiedProblems() : catalog.allProblems;
    const todo = matched.filter(p => !isUserProblemAC(p.code));
    const pool = todo.length ? todo : matched;
    if (!pool.length) { showToast('Không có bài nào trong bộ lọc hiện tại!', 'warn', 1800); return; }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    showToast(`🎲 Gợi ý bài: ${pick.alias || pick.code} — ${pick.name}`, 'info', 2200);
    navigate(`#/problem/${pick.code}`);
  });

  const body = $('problemsMainBody');
  if (f.probTab === 'provinces') {
    renderProvincesExplorerSection(body);
    return;
  }
  if (f.probTab === 'topics') {
    renderTopicsChecklistSection(body);
    return;
  }

  // Collapsible Topic & Tag Drawer (19 live algorithm topics!)
  const topicChipsHtml = liveTopics.map(t => {
    const list = catalog.problemsByTopic.get(t.id) || [];
    const ac = list.filter(p => isUserProblemAC(p.code)).length;
    const active = selTopics.has(t.id);
    return `
      <button type="button" class="topic-filter-chip ${active ? 'active' : ''}" data-toggle-topic="${t.id}" style="--tp-c:${t.color};" title="${escapeHtml(t.name)} (${ac}/${list.length} AC)">
        <span>${t.icon}</span>
        <span>${escapeHtml(t.shortName)}</span>
        <span class="tp-cnt mono">${ac}/${list.length}</span>
      </button>`;
  }).join('');

  const topRawTagsHtml = catalog.popularTags.slice(0, 18).map(({ tag, count }) => `
    <button type="button" class="tag-chip tag-chip-btn ${String(f.probTag || '').toLowerCase() === tag.toLowerCase() ? 'active' : ''}" data-top-raw-tag="${escapeHtml(tag)}">
      #${escapeHtml(tag)} <span style="opacity:0.65;">(${count})</span>
    </button>`).join('');

  const topicTagActiveCount = selTopics.size + (f.probTag ? 1 : 0);
  const drawerOpen = Boolean(f.probTopicDrawerOpen);

  body.innerHTML = `
    ${f.probTab === 'saved' ? `
      <div class="callout" style="margin:0 0 12px 0;">
        <div class="callout-title">⭐ Danh sách bài bạn đã Đánh dấu (Bookmarks) hoặc có Ghi chú lời giải cá nhân</div>
        <div style="font-size:12.5px;">Bấm vào biểu tượng <strong>☆ / ⭐</strong> trên bất kỳ bài tập nào hoặc ghi chú ý tưởng trong trang làm bài để lưu ôn tập lại!</div>
      </div>` : ''}

    <div class="filter-studio">
      <div class="filter-studio-top">
        <div class="search-capsule">
          <span class="search-ico" aria-hidden="true">🔍</span>
          <input id="fSearch" class="search-capsule-input" type="search" placeholder="Tìm không dấu: mã bài (BITTONG, KMP...), tên bài, tỉnh (ha noi, dak nong...), kỹ thuật..." value="${escapeHtml(f.search)}" autocomplete="off" />
          <button type="button" id="fSearchClear" class="search-clear-btn" title="Xóa từ khóa" style="display:${f.search ? 'inline-flex' : 'none'};">✕</button>
          <span id="fSearchCount" class="search-count-pill mono"></span>
        </div>

        ${f.probTab === 'catalog' ? `
          <div class="source-seg-group" role="group" aria-label="Lọc theo nguồn bài">
            <button type="button" class="source-seg-btn ${f.probKind === 'ALL' ? 'active' : ''}" data-pkind="ALL">Tất cả <span class="seg-cnt">${catalog.allProblems.length}</span></button>
            <button type="button" class="source-seg-btn ${f.probKind === 'provincial' ? 'active' : ''}" data-pkind="provincial">🏛 63 Tỉnh/TP <span class="seg-cnt">${provCount}</span></button>
            <button type="button" class="source-seg-btn ${f.probKind === 'roadmap' ? 'active' : ''}" data-pkind="roadmap">🧭 Lộ trình 12C <span class="seg-cnt">${catalog.allProblems.length - 15}</span></button>
            <button type="button" class="source-seg-btn ${f.probKind === 'exam' ? 'active' : ''}" data-pkind="exam">📝 5 Đề chuẩn <span class="seg-cnt">15</span></button>
          </div>` : ''}
      </div>

      <div class="filter-controls-row">
        ${f.probTab === 'catalog' ? `
          <select id="fProvince" class="select filter-sel-prov" aria-label="Lọc theo Tỉnh/Thành phố">
            ${buildProvinceOptionsHtml(catalog, f.probProvince || 'ALL')}
          </select>` : ''}
        <select id="fTier" class="select" aria-label="Lọc theo mức Rate">
          <option value="ALL" ${f.probTier === 'ALL' ? 'selected' : ''}>⭐ Mọi mức Rate</option>
          <option value="tier-novice" ${f.probTier === 'tier-novice' ? 'selected' : ''}>★ Nhập môn (800–950)</option>
          <option value="tier-basic" ${f.probTier === 'tier-basic' ? 'selected' : ''}>★★ Cơ bản (1000–1150)</option>
          <option value="tier-medium" ${f.probTier === 'tier-medium' ? 'selected' : ''}>★★★ Trung bình (1200–1350)</option>
          <option value="tier-good" ${f.probTier === 'tier-good' ? 'selected' : ''}>★★★★ Khá (1400–1550)</option>
          <option value="tier-hard" ${f.probTier === 'tier-hard' ? 'selected' : ''}>★★★★★ Khó (1600–1750)</option>
          <option value="tier-expert" ${f.probTier === 'tier-expert' ? 'selected' : ''}>👑 Chuyên sâu (1800+)</option>
        </select>
        <select id="fStatus" class="select" aria-label="Lọc theo trạng thái làm bài">
          <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>Mọi trạng thái</option>
          <option value="TODO" ${f.status === 'TODO' ? 'selected' : ''}>Chưa AC</option>
          <option value="PARTIAL" ${f.status === 'PARTIAL' ? 'selected' : ''}>Đang làm dở</option>
          <option value="AC" ${f.status === 'AC' ? 'selected' : ''}>Đã AC</option>
          <option value="BOOKMARK" ${f.status === 'BOOKMARK' ? 'selected' : ''}>⭐ Đã lưu</option>
        </select>
        <select id="fSort" class="select" aria-label="Sắp xếp kết quả">
          <option value="default" ${f.probSort === 'default' ? 'selected' : ''}>Sắp xếp: Mặc định</option>
          <option value="solved_desc" ${f.probSort === 'solved_desc' ? 'selected' : ''}>👥 Nhiều người AC nhất</option>
          <option value="acrate_asc" ${f.probSort === 'acrate_asc' ? 'selected' : ''}>🔥 Tỷ lệ AC thấp (Thử thách)</option>
          <option value="rating_asc" ${f.probSort === 'rating_asc' ? 'selected' : ''}>Rate: Dễ → Khó</option>
          <option value="rating_desc" ${f.probSort === 'rating_desc' ? 'selected' : ''}>Rate: Khó → Dễ</option>
          <option value="name_asc" ${f.probSort === 'name_asc' ? 'selected' : ''}>Tên bài A → Z</option>
        </select>
        ${f.probTab === 'catalog' ? `
          <button type="button" id="btnToggleTopicDrawer" class="btn btn-sm filter-drawer-toggle ${drawerOpen || topicTagActiveCount > 0 ? 'is-active' : ''}" aria-expanded="${drawerOpen ? 'true' : 'false'}">
            <span>🏷 Dạng bài (${liveTopics.length}) &amp; Nhãn</span>
            ${topicTagActiveCount > 0 ? `<span class="drawer-cnt-badge">${topicTagActiveCount}</span>` : ''}
            <span class="drawer-chev">${drawerOpen ? '▴' : '▾'}</span>
          </button>` : ''}
      </div>

      ${f.probTab === 'catalog' ? `
        <div id="probTopicDrawer" class="topic-drawer ${drawerOpen ? 'open' : ''}">
          <div class="topic-drawer-inner">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
              <span style="font-size:12px;font-weight:700;color:var(--text-strong);">Chọn 1 hoặc nhiều dạng bài HSG (19/19 đã mở):</span>
              <div style="display:flex;gap:6px;align-items:center;">
                ${selTopics.size > 0 ? `<button type="button" id="btnClearTopics" class="btn btn-sm" style="padding:2px 8px;font-size:11.5px;">✕ Bỏ ${selTopics.size} dạng</button>` : ''}
                <button type="button" id="btnJumpTopicsChecklist" class="btn btn-sm btn-soft" style="padding:2px 9px;font-size:11.5px;">📋 Mở Checklist chi tiết</button>
              </div>
            </div>
            <div class="topic-chips-wrap">${topicChipsHtml}</div>
            <div class="raw-tags-strip">
              <span style="font-size:11.5px;color:var(--text-muted);font-weight:600;margin-right:4px;">Nhãn nổi bật:</span>
              ${topRawTagsHtml}
              ${f.probTag ? `<button type="button" id="btnClearRawTag" class="btn btn-sm" style="padding:1px 7px;font-size:11px;">✕ Bỏ #${escapeHtml(f.probTag)}</button>` : ''}
            </div>
          </div>
        </div>` : ''}

      <div id="probActiveFiltersHost" class="active-filters-bar" style="display:none;"></div>
    </div>

    <div class="table-scroll-wrap desktop-only-table">
      <table class="oj-table">
        <thead>
          <tr>
            <th class="tc" style="width:78px;">Trạng thái</th>
            <th style="width:120px;">Mã bài</th>
            <th>Tên bài · Dạng thuật toán &amp; Nguồn đề</th>
            <th class="tc" style="width:128px;">Cộng đồng (AC · Lượt)</th>
            <th class="tc" style="width:125px;">Mức Rate</th>
            <th class="tc" style="width:68px;">Điểm</th>
            <th class="tc" style="width:122px;">Thao tác</th>
          </tr>
        </thead>
        <tbody id="problemsTbody"></tbody>
      </table>
    </div>
    <div id="problemsMobileCards" class="mprob-cards-list mobile-only-cards"></div>
    <div id="problemsPagination" class="pagination-bar"></div>`;

  renderProblemsTableBody();

  $('fSearch')?.addEventListener('input', e => {
    state.filters.search = e.target.value;
    state.filters.probPage = 1;
    renderProblemsTableBody();
  });
  $('fSearchClear')?.addEventListener('click', () => {
    state.filters.search = '';
    state.filters.probPage = 1;
    const inp = $('fSearch');
    if (inp) { inp.value = ''; inp.focus(); }
    renderProblemsTableBody();
  });
  body.querySelectorAll('[data-pkind]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.probKind = btn.dataset.pkind;
      if (btn.dataset.pkind === 'exam') {
        state.filters.probProvince = 'ALL';
        if ($('fProvince')) $('fProvince').value = 'ALL';
      }
      state.filters.probPage = 1;
      body.querySelectorAll('[data-pkind]').forEach(b => b.classList.toggle('active', b === btn));
      renderProblemsTableBody();
    });
  });
  $('fProvince')?.addEventListener('change', e => {
    state.filters.probProvince = e.target.value;
    if (e.target.value !== 'ALL') state.filters.probKind = 'provincial';
    body.querySelectorAll('[data-pkind]').forEach(b => b.classList.toggle('active', b.dataset.pkind === state.filters.probKind));
    state.filters.probPage = 1;
    renderProblemsTableBody();
  });
  $('fTier')?.addEventListener('change', e => { state.filters.probTier = e.target.value; state.filters.probPage = 1; renderProblemsTableBody(); });
  $('fStatus')?.addEventListener('change', e => { state.filters.status = e.target.value; state.filters.probPage = 1; renderProblemsTableBody(); });
  $('fSort')?.addEventListener('change', e => { state.filters.probSort = e.target.value; state.filters.probPage = 1; renderProblemsTableBody(); });

  $('btnToggleTopicDrawer')?.addEventListener('click', () => {
    state.filters.probTopicDrawerOpen = !state.filters.probTopicDrawerOpen;
    const dr = $('probTopicDrawer');
    const btn = $('btnToggleTopicDrawer');
    if (dr) dr.classList.toggle('open', state.filters.probTopicDrawerOpen);
    if (btn) {
      btn.setAttribute('aria-expanded', state.filters.probTopicDrawerOpen ? 'true' : 'false');
      const ch = btn.querySelector('.drawer-chev');
      if (ch) ch.textContent = state.filters.probTopicDrawerOpen ? '▴' : '▾';
      btn.classList.toggle('is-active', state.filters.probTopicDrawerOpen || topicTagActiveCount > 0);
    }
  });

  $('btnClearTopics')?.addEventListener('click', () => { state.filters.probTopics = []; state.filters.probPage = 1; renderProblemsPage(); });
  $('btnClearRawTag')?.addEventListener('click', () => { state.filters.probTag = ''; state.filters.probPage = 1; renderProblemsPage(); });
  $('btnJumpTopicsChecklist')?.addEventListener('click', () => { state.filters.probTab = 'topics'; renderProblemsPage(); });

  body.querySelectorAll('[data-toggle-topic]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tid = btn.dataset.toggleTopic;
      const cur = new Set(state.filters.probTopics || []);
      if (cur.has(tid)) cur.delete(tid);
      else cur.add(tid);
      state.filters.probTopics = Array.from(cur);
      state.filters.probPage = 1;
      renderProblemsPage();
    });
  });

  body.querySelectorAll('[data-top-raw-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tg = btn.dataset.topRawTag;
      state.filters.probTag = state.filters.probTag === tg ? '' : tg;
      state.filters.probPage = 1;
      renderProblemsPage();
    });
  });
}

// ============================================================================
//  PAGE 3: 17 CURATED CONTESTS + TIMED (×3) / STRICT (×4) / REAL EXAM (×10)
// ============================================================================
function renderContestsPage() {
  const allContests = getAllContestsSafe();
  const catFilter = state.contestFilter || 'ALL';
  const filteredContests = allContests.filter(ex => catFilter === 'ALL' || ex.category === catFilter);

  const countByCat = (c) => c === 'ALL' ? allContests.length : allContests.filter(x => x.category === c).length;
  const catTabs = [
    { id: 'ALL', label: `⚔ Tất cả (${countByCat('ALL')})` },
    { id: 'official', label: `🏆 5 Đề Chuẩn Tỉnh (${countByCat('official')})` },
    { id: 'school', label: `🌱 Khởi động Trường (${countByCat('school')})` },
    { id: 'topic', label: `🧩 Chuyên đề (${countByCat('topic')})` },
    { id: 'provincial', label: `🏛 Đề 3 Miền (${countByCat('provincial')})` },
    { id: 'voi', label: `🐉 Đội tuyển & VOI (${countByCat('voi')})` },
  ];

  const multiplierHeroHtml = `
    <div class="contest-mult-hero">
      <div class="cmh-head">
        <div style="display:flex;align-items:center;gap:12px;">
          ${renderBrandEmblemSvg(46)}
          <div>
            <div class="cmh-kicker">ĐẤU TRƯỜNG ${allContests.length} KỲ THI HSG THPT · CƠ CHẾ NHÂN ĐIỂM XẾP HẠNG</div>
            <h1 class="cmh-title">Phòng Thi Thử &amp; Phòng Thi Thật HSG·OJ</h1>
          </div>
        </div>
        <a href="#/guide" class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.34);">📖 Luật tính điểm ×3/×4/×10</a>
      </div>
      <div class="cmh-modes-grid">
        <div class="cmh-mode-card m1">
          <span class="cmh-mult">×1</span>
          <div><strong>📘 Luyện tập tự do</strong><div class="cmh-desc">Mở bài làm bình thường, xem gợi ý tự do.</div></div>
        </div>
        <div class="cmh-mode-card m3">
          <span class="cmh-mult">×3</span>
          <div><strong>⏱ Thi thử bấm giờ</strong><div class="cmh-desc">Đếm ngược chuẩn thời gian · <strong>Nhân ×3 điểm BXH!</strong></div></div>
        </div>
        <div class="cmh-mode-card m4">
          <span class="cmh-mult">×4</span>
          <div><strong>🔥 Thi chặt nghiêm ngặt</strong><div class="cmh-desc">Khóa Đáp án, Gợi ý &amp; Snippets · <strong>Nhân ×4 điểm!</strong></div></div>
        </div>
        <div class="cmh-mode-card m10">
          <span class="cmh-mult">×10</span>
          <div><strong>🛡 Phòng Thi Thật</strong><div class="cmh-desc">Toàn màn hình + Chống gian lận · <strong>NHÂN ×10 ĐIỂM BXH!</strong></div></div>
        </div>
      </div>
    </div>`;

  const filterBarHtml = `
    <div class="contest-cat-bar">
      ${catTabs.map(t => `<button type="button" class="contest-cat-pill ${catFilter === t.id ? 'active' : ''}" data-contest-cat="${t.id}">${t.label}</button>`).join('')}
    </div>`;

  const cards = filteredContests.map(ex => {
    let earned = 0;
    let acCnt = 0;
    const maxExamPts = ex.totalPoints || 20;
    const rows = ex.problems.map((p, idx) => {
      const ac = isUserProblemAC(p.code);
      const rawSc = p.isRoadmap ? getRoadmapItemScore(p.code) : getUserProblemScore(p.code);
      const scaledSc = p.isRoadmap
        ? (rawSc !== null ? Number(((rawSc / Math.max(1, p.roadmapMaxPts || 100)) * (p.examPts || 7)).toFixed(2)) : null)
        : rawSc;
      if (scaledSc) earned += scaledSc;
      if (ac) acCnt++;
      const cStat = getProblemCommunityStat(p.code);
      return `
        <tr>
          <td class="tc mono"><strong>Bài ${idx + 1}</strong></td>
          <td class="mono"><a href="#/problem/${p.code}" class="prob-alias-pill" style="text-decoration:none;font-weight:700;">${escapeHtml(p.displayCode || p.code)}</a></td>
          <td>
            <a href="#/problem/${p.code}" style="color:var(--text-strong);font-weight:600;">${escapeHtml(p.name)}</a>
            ${p.sourceExam ? `<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">📜 ${escapeHtml(p.sourceExam)}</div>` : ''}
          </td>
          <td>${cleanBackticks(p.coreTopic)}</td>
          <td class="tc mono" style="font-size:11.5px;color:var(--text-muted);" title="${cStat.solvedUsersCount} người AC · ${cStat.totalAttempts} lượt nộp">👥 ${cStat.solvedUsersCount}${cStat.totalAttempts > 0 ? ` (${cStat.acRatePct}%)` : ''}</td>
          <td class="tc mono">${p.points}đ</td>
          <td class="tc">${ac ? '<span class="badge badge-AC">✓ AC</span>' : (scaledSc !== null && scaledSc > 0 ? `<span class="badge badge-PARTIAL mono">${scaledSc.toFixed(2)}đ</span>` : '—')}</td>
        </tr>`;
    }).join('');

    const pdfExamBtn = ex.isOfficial5
      ? `<button type="button" class="btn btn-sm btn-soft" data-export-exam-pdf="${ex.id}" title="Xuất trọn bộ Đề ${ex.num} ra PDF">📄 PDF</button>`
      : `<button type="button" class="btn btn-sm btn-soft" data-export-curated-pdf="${ex.id}" title="Tổng hợp và xuất PDF Đề ${ex.num}">📄 PDF</button>`;
    const shareExamBtn = `<button type="button" class="btn btn-sm" data-share-exam="${ex.id}" title="Chia sẻ link &amp; mã QR cho Đề ${ex.num}">🔗</button>`;
    const realElig = state.user
      ? getRealExamEligibility(ex.id)
      : { canEnter: true, alreadyTakenExam: false, allAc: false, firstX10Probs: ex.problems, retryX1Probs: [], alreadyAcProbs: [] };
    const realExamBtnHtml = realElig.firstX10Probs.length > 0
      ? `<button class="btn btn-danger btn-sm btn-contest-x10" data-start-real-exam="${ex.id}" title="Phòng Thi Thật chuẩn HSG: code trắng · chỉ chạy Test Ví dụ · chấm đồng loạt 20 test khi nộp toàn bài · LẦN ĐẦU NHÂN ×10 ĐIỂM!">🛡 Thi thật ×10${realElig.alreadyAcProbs.length ? ` (${realElig.firstX10Probs.length}/${ex.problems.length})` : ''}</button>`
      : realElig.retryX1Probs.length > 0
        ? `<button type="button" class="btn btn-sm btn-soft" data-start-real-exam="${ex.id}" title="Đã dùng lượt ×10 cho đề này · Lần thi lại không nhân ×10 (bài chưa AC vẫn cộng điểm thường ×1)">🔁 Thi thật lại (×1)</button>`
        : `<button type="button" class="btn btn-sm" data-start-real-exam="${ex.id}" title="Đã AC toàn bộ đề · Vẫn có thể vào Phòng Thi Thật (code trắng, chấm cuối giờ) để rèn luyện, +0đ BXH">🔁 Thi thật lại (+0đ)</button>`;

    return `
      <div class="card contest-card-vip ${ex.category === 'voi' ? 'is-voi' : ''}">
        <div class="card-hdr" style="gap:10px;">
          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
              <span class="badge ${ex.diffCls || 'badge-med'}">${escapeHtml(ex.diffBadge || `Đề ${ex.num}`)}</span>
              <span class="tag-chip mono">⏱ ${ex.durationMin || 180} phút</span>
              <span class="tag-chip mono">${ex.problems.length} bài · ${ex.problems.length * 20} tests</span>
              <span class="badge ${acCnt === ex.problems.length ? 'badge-AC' : 'badge-med'} mono">${earned.toFixed(1)} / ${maxExamPts.toFixed(0)}đ (${acCnt}/${ex.problems.length} AC)</span>
            </div>
            <h2 class="card-title">${escapeHtml(ex.title)}</h2>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">${cleanBackticks(ex.theme)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${shareExamBtn}
            ${pdfExamBtn}
            <button class="btn btn-sm btn-contest-x3" data-start-contest="${ex.id}" data-cm-mult="3" title="Bấm giờ chuẩn đề thi · Nhân ×3 điểm xếp hạng">⏱ Thi thử ×3</button>
            <button class="btn btn-sm btn-contest-x4" data-start-contest="${ex.id}" data-cm-mult="4" title="Chế độ thi chặt: khóa đáp án &amp; gợi ý trong giờ thi · Nhân ×4 điểm xếp hạng">🔥 Thi chặt ×4</button>
            ${realExamBtnHtml}
          </div>
        </div>
        <p style="margin:0 0 12px 0;font-size:13.3px;">${cleanBackticks(ex.roadmapIntro)}</p>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead><tr><th class="tc" style="width:64px;">STT</th><th style="width:128px;">Mã bài</th><th>Tên bài</th><th>Kiến thức trọng tâm</th><th class="tc" style="width:94px;">Cộng đồng</th><th class="tc" style="width:64px;">Điểm</th><th class="tc" style="width:86px;">Kết quả</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  }).join('');

  const root = $('appRoot');
  const uiCtx = getSharedUiCtx();
  root.innerHTML = `<div class="container">${multiplierHeroHtml}${renderVirtualContestCardHtml(uiCtx)}${filterBarHtml}${cards}</div>`;
  renderMath(root);

  root.querySelectorAll('[data-contest-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.contestFilter = btn.dataset.contestCat;
      renderContestsPage();
    });
  });

  $('btnGenerateVirtualContest')?.addEventListener('click', () => {
    const topicId = $('vcTopicSel')?.value || 'ALL';
    const count = Number($('vcCountSel')?.value) || 3;
    const dur = Number($('vcDurSel')?.value) || 180;
    const cat = getProblemCatalogSafe();
    const picked = pickVirtualContestProblems(cat, isUserProblemAC, { count, topicId, onlyUnsolved: true });
    if (!picked.length) {
      showToast('Không tìm thấy bài tập phù hợp để tạo đề!', 'warn', 2000);
      return;
    }
    const topicObj = SKILL_TOPICS_MAP.get(topicId);
    const title = topicObj ? `Đề ${topicObj.shortName} (${picked.length} bài)` : `Đề tự ghép HSG (${picked.length} bài)`;
    const vc = createVirtualContest({ title, problems: picked, durationMin: dur });
    startContestTimer(vc.id, dur, 'Đề tự ghép', {
      mode: 'timed',
      multiplier: 3,
      allowedProbs: picked.map(x => x.code),
    });
    showToast(`🚀 Đã tạo ${title} · ${dur} phút (Hệ số ×3 điểm xếp hạng)!`, 'ok', 2600);
    navigate(`#/problem/${picked[0].code}`);
  });

  $('btnEndVirtualContest')?.addEventListener('click', () => {
    clearActiveVirtualContest();
    stopContestTimer();
    showToast('Đã kết thúc Đề thi thử tự ghép', 'info', 1800);
    renderContestsPage();
  });

  $('btnExportVcPdf')?.addEventListener('click', async () => {
    const active = getActiveVirtualContest();
    if (!active || !active.problems?.length) return;
    showToast('⏳ Đang tổng hợp trọn bộ đề tự ghép để xuất PDF...', 'info', 1800);
    const fullProbs = [];
    for (const p of active.problems) {
      const exInfo = state.problemsMap.get(p.code);
      if (exInfo?.prob) fullProbs.push(exInfo.prob);
      else if (state.roadmapProblemsMap.has(p.code)) {
        const rmInfo = await ensureRoadmapProblemLoaded(p.code).catch(() => null);
        if (rmInfo?.prob) fullProbs.push(rmInfo.prob);
      }
    }
    if (!fullProbs.length) {
      showToast('⚠ Không tải được nội dung đề để xuất PDF!', 'warn', 2400);
      return;
    }
    openProblemPdfModal({
      mode: 'exam',
      examTitle: active.title.toUpperCase(),
      examSubtitle: `Đề thi thử tự ghép (${fullProbs.length} bài · 20 test/bài)`,
      examDuration: `${active.durationMin || 180} phút`,
      examProblems: fullProbs,
      fileBaseName: 'HSGOJ_DeTuGhep',
      onToast: (m, k, ms) => showToast(m, k, ms),
    });
  });

  root.querySelectorAll('[data-export-exam-pdf]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = state.exams.find(x => x.id === btn.dataset.exportExamPdf);
      if (!ex) return;
      openProblemPdfModal({
        mode: 'exam',
        examTitle: ex.title,
        examSubtitle: ex.theme,
        examDuration: ex.duration || '180 phút',
        examProblems: ex.problems,
        fileBaseName: `HSGOJ_${ex.id}`,
        onToast: (m, k, ms) => showToast(m, k, ms),
      });
    });
  });

  root.querySelectorAll('[data-export-curated-pdf]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const ex = findContestById(btn.dataset.exportCuratedPdf);
      if (!ex) return;
      showToast(`⏳ Đang tổng hợp ${ex.problems.length} bài của Đề ${ex.num} để xuất PDF...`, 'info', 2000);
      const fullProbs = [];
      for (const p of ex.problems) {
        const rmInfo = await ensureRoadmapProblemLoaded(p.code).catch(() => null);
        if (rmInfo?.prob) fullProbs.push({ ...rmInfo.prob, points: p.points });
      }
      if (!fullProbs.length) {
        showToast('⚠ Không tải được nội dung đề để xuất PDF!', 'warn', 2400);
        return;
      }
      openProblemPdfModal({
        mode: 'exam',
        examTitle: ex.title,
        examSubtitle: ex.theme,
        examDuration: ex.duration || `${ex.durationMin || 180} phút`,
        examProblems: fullProbs,
        fileBaseName: `HSGOJ_${ex.id}`,
        onToast: (m, k, ms) => showToast(m, k, ms),
      });
    });
  });

  root.querySelectorAll('[data-share-exam]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ex = findContestById(btn.dataset.shareExam);
      if (ex) openShareExamModal({ exam: ex, onToast: (m, k, ms) => showToast(m, k, ms) });
    });
  });

  root.querySelectorAll('[data-start-contest]').forEach(btn => {
    btn.addEventListener('click', () => {
      const exId = btn.dataset.startContest;
      const mult = Number(btn.dataset.cmMult) === 4 ? 4 : 3;
      const ex = findContestById(exId);
      if (!ex || !ex.problems?.length) return;
      startContestTimer(exId, ex.durationMin || 180, `Đề ${ex.num}`, {
        mode: mult >= 4 ? 'strict' : 'timed',
        multiplier: mult,
        allowedProbs: ex.problems.map(p => p.code),
      });
      showToast(
        mult >= 4
          ? `🔥 Bắt đầu THI CHẶT (×4 ĐIỂM) — Đề ${ex.num} (${ex.durationMin || 180} phút)! Đáp án & Gợi ý tạm khóa.`
          : `⏱ Bắt đầu THI THỬ BẤM GIỜ (×3 ĐIỂM) — Đề ${ex.num} (${ex.durationMin || 180} phút)!`,
        'ok',
        3000
      );
      navigate(`#/problem/${ex.problems[0].code}`);
    });
  });
  root.querySelectorAll('[data-start-real-exam]').forEach(btn => {
    btn.addEventListener('click', () => openRealExamModal(btn.dataset.startRealExam));
  });
}

// ============================================================================
//  PAGE 4: PROBLEM DETAIL + DRAG SPLITTER + VS CODE CTRL+/ + EDITORIAL FIX
// ============================================================================
async function renderProblemDetailPage(probCodeRaw) {
  destroyProblemScratchpad();
  if (state.cmAutocomplete) { state.cmAutocomplete.destroy(); state.cmAutocomplete = null; }
  if (state.staticScanTimer) { clearTimeout(state.staticScanTimer); state.staticScanTimer = null; }
  state.staticFindings = [];
  const root = $('appRoot');
  const resolvedCode = resolveProbRouteCode(probCodeRaw);
  let info = state.problemsMap.get(resolvedCode);
  if (!info && state.roadmapProblemsMap.has(resolvedCode)) {
    root.innerHTML = `<div class="container"><div class="card" style="text-align:center;padding:32px;color:var(--text-muted);">⏳ Đang tải đề bài <strong class="mono">${escapeHtml(getProbDisplayCode(resolvedCode))}</strong>...</div></div>`;
    try {
      info = await ensureRoadmapProblemLoaded(resolvedCode);
    } catch (err) {
      root.innerHTML = `<div class="container"><div class="card"><div class="err-text">Không tải được bài ${escapeHtml(getProbDisplayCode(resolvedCode))}: ${escapeHtml(err.message)}</div><p><a href="#/roadmap" class="btn btn-sm">← Quay lại Lộ trình</a></p></div></div>`;
      return;
    }
    if (state.route.page !== 'problem' || resolveProbRouteCode(state.route.param) !== resolvedCode) return;
  }
  if (!info) info = state.problemsMap.get('CHIA3');
  if (!info) return;

  const isRoadmap = !!info.isRoadmap;
  const exam = isRoadmap ? info.chapter : info.exam;
  const lesson = isRoadmap ? info.lesson : null;
  const prob = info.prob;
  const dispCode = getProbDisplayCode(prob);
  const sourceExam = getProbSourceExam(prob);
  state.activeProblemRef = prob;
  touchRecentWork(prob.code, {});
  syncCurrentUserPresence();
  const idx = info.idx;
  const testCount = prob.testCount || 20;
  const diffKey = prob.diffClass === 'diff-easy' ? 'easy' : (prob.diffClass === 'diff-med' ? 'med' : 'hard');
  const activeContestMeta = getActiveContestMultiplierForProblem(prob.code);
  const inRealExam = state.realExam.active && state.realExam.allowedProbs.includes(prob.code);
  const inStrictContest = !inRealExam && activeContestMeta.mode === 'strict';
  const lockStudyHelpers = inRealExam || inStrictContest;
  const unlocked = isRoadmap ? true : isEditorialUnlockedForUser(prob.code);
  const activeVc = !inRealExam ? getActiveVirtualContest() : null;
  const inActiveVc = Boolean(activeVc && activeVc.problems.some(x => x.code === prob.code));
  const activeContestObj = (inRealExam || (state.contestTimer && state.contestTimer.endAt > Date.now()))
    ? findContestById(inRealExam ? state.realExam.examId : state.contestTimer?.examId)
    : null;
  const inCuratedContest = Boolean(activeContestObj && activeContestObj.problems?.some(x => x.code === prob.code));
  const snapCount = getCodeSnapshots(prob.code).length;
  const customTplActive = hasCustomTemplate();

  const switcher = inRealExam
    ? (activeContestObj?.problems || exam.problems || [])
        .filter(p => state.realExam.allowedProbs.includes(p.code))
        .map((p, i) => `
          <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}" title="${escapeHtml(p.name || p.code)}">
            Bài ${i + 1}: ${escapeHtml(p.displayCode || p.alias || getProbDisplayCode(p.code) || p.code)} ${state.realExam.submittedProbs?.has(p.code) ? '📦' : ''}
          </a>`).join('')
    : inCuratedContest
    ? activeContestObj.problems.map((p, i) => `
        <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}" title="${escapeHtml(p.name)}">
          Bài ${i + 1}: ${escapeHtml(p.displayCode || p.alias || p.code)} ${isUserProblemAC(p.code) ? '✓' : ''}
        </a>`).join('')
    : inActiveVc
    ? activeVc.problems.map((p, i) => `
        <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}" title="${escapeHtml(p.name)}">
          🎯 B${i + 1}: ${escapeHtml(getProbDisplayCode(p))} ${isUserProblemAC(p.code) ? '✓' : ''}
        </a>`).join('')
    : isRoadmap
      ? (lesson?.problems || []).map(p => `
          <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}" title="${escapeHtml(p.name)}${p.sourceExam ? ` · ${escapeHtml(p.sourceExam)}` : ''}">
            ${p.sourceExam ? '📜 ' : ''}${escapeHtml(p.alias || p.code)} ${isRoadmapCodeDone(p.code) ? '✓' : ''}
          </a>`).join('')
      : exam.problems.map((p, i) => `
          <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}">
            Bài ${i + 1}: ${escapeHtml(p.alias || p.code)} ${isUserProblemAC(p.code) ? '✓' : ''}
          </a>`).join('');

  const subRows = (prob.subtasksTable || []).map(row => {
    const [s, pct, lim] = Array.isArray(row) ? row : [row.sub, row.pct, row.limit];
    return `<tr><td><strong>${escapeHtml(s)}</strong></td><td>${escapeHtml(pct)}</td><td>${cleanBackticks(lim)}</td></tr>`;
  }).join('');

  const samplesHtml = (prob.samples || []).map((s, si) => `
    <div class="sample-pair">
      <div class="sample-box">
        <div class="sample-box-hdr">
          <span>${escapeHtml(dispCode)}.INP (VD ${si + 1})</span>
          <span style="display:inline-flex;gap:4px;flex-shrink:0;">
            <button class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-copy-in="${si}">Copy</button>
            <button class="btn btn-sm btn-soft" style="padding:1px 6px;font-size:11px;" data-run-sample="${si}" title="Chạy thử ngay ví dụ này">▶ Thử</button>
          </span>
        </div>
        <pre>${escapeHtml(s.inp)}</pre>
      </div>
      <div class="sample-box">
        <div class="sample-box-hdr">
          <span>${escapeHtml(dispCode)}.OUT (VD ${si + 1})</span>
          <button class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-copy-out="${si}">Copy</button>
        </div>
        <pre>${escapeHtml(s.out)}</pre>
      </div>
    </div>`).join('');

  const inputBodyHtml = String(prob.inputHtml || '').trim().startsWith('<')
    ? cleanBackticks(prob.inputHtml)
    : `<ul style="margin:4px 0 8px 0;padding-left:20px;">${cleanBackticks(prob.inputHtml)}</ul>`;
  const outputBodyHtml = String(prob.outputHtml || '').trim().startsWith('<')
    ? cleanBackticks(prob.outputHtml)
    : `<ul style="margin:4px 0 8px 0;padding-left:20px;">${cleanBackticks(prob.outputHtml)}</ul>`;

  root.innerHTML = `
    <div class="container-wide prob-workspace-shell">
      <div class="prob-nav-strip prob-nav-compact">
        <div class="prob-nav-left">
          ${inRealExam ? '' : (isRoadmap
            ? `<a href="#/roadmap/${lesson ? lesson.id : exam.id}" class="btn btn-sm prob-back-btn" title="Quay lại Lộ trình · ${lesson ? `Chuyên đề ${String(lesson.num).padStart(2, '0')}: ${escapeHtml(lesson.title)}` : `Chương ${String(exam.num).padStart(2, '0')}`}">← ${lesson ? `CĐ ${String(lesson.num).padStart(2, '0')}` : `C${String(exam.num).padStart(2, '0')}`}</a>`
            : `<a href="#/problems" class="btn btn-sm prob-back-btn" title="Quay lại danh sách Bài tập">← Bài tập</a>`)}
          <div class="prob-switcher">${switcher}</div>
        </div>
        <div class="prob-nav-right">
          ${(activeContestMeta.multiplier > 1 || inRealExam) ? `<span class="cm-mult-pill cm-live-mult ${CONTEST_MODES[activeContestMeta.mode]?.badgeCls || (activeContestMeta.mode === 'real_repeat_ac' ? 'cm-badge-x1' : 'cm-badge-x3')}" title="${inRealExam ? 'Chế độ tính điểm của bài này trong Phòng Thi Thật' : 'Điểm bài này đang được nhân hệ số xếp hạng!'}">${CONTEST_MODES[activeContestMeta.mode]?.icon || (activeContestMeta.mode === 'real_repeat_ac' ? '✔' : '🔁')} ${activeContestMeta.label}</span>` : ''}
          <div class="stopwatch-pill" title="Tự động đo Thời gian làm bài (lưu kèm vào lịch sử Bài nộp)">
            <span style="font-size:11px;opacity:0.75;">⏱</span>
            <span id="swTimeLbl" class="mono">00:00</span>
            ${inRealExam ? '' : `
              <button type="button" id="btnSwToggle" class="sw-btn" title="Tạm dừng / Tiếp tục">⏸</button>
              <button type="button" id="btnSwReset" class="sw-btn" title="Đặt lại đồng hồ">↺</button>
            `}
          </div>
          ${inRealExam ? '' : `
            <button type="button" id="btnToggleZenMode" class="btn btn-sm ${state.zenMode ? 'btn-primary' : ''}" title="Chế độ Tập Trung (Zen Mode · Alt+Z): ẩn bớt thành phần gây xao nhãng">🧘</button>
            <button type="button" id="btnProbBookmark" class="btn btn-sm prob-ico-btn ${isBookmarked(prob.code) ? 'btn-bm-active' : ''}" title="${isBookmarked(prob.code) ? 'Bỏ lưu bài này' : 'Lưu bài này để ôn lại sau'}">
              ${isBookmarked(prob.code) ? '⭐' : '☆'}
            </button>
            <button type="button" id="btnShareProblem" class="btn btn-sm" title="Chia sẻ link, mã QR &amp; đề bài cho bạn bè / lớp học">🔗 Chia sẻ</button>
            <button type="button" id="btnExportProblemPdf" class="btn btn-sm btn-soft prob-pdf-btn" title="Xem trước &amp; Xuất đề bài ra file PDF chuẩn A4 (có công thức KaTeX)">📄 Xuất PDF</button>
          `}
          <div class="ide-more-wrap prob-tools-wrap">
            <button type="button" id="btnProbToolsMenu" class="btn btn-sm" aria-expanded="false" title="Cỡ chữ đề bài, Sổ tay C++17 &amp; Máy tính Big-O">🛠 Tiện ích ▾</button>
            <div id="probToolsDropdown" class="ide-more-dropdown ide-dd-right">
              <div class="ide-dd-sec" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <span class="ide-dd-lbl" style="margin:0;">Cỡ chữ Đề bài</span>
                <div class="zoom-ctrl">
                  <button type="button" id="btnProbZoomOut" class="zoom-btn" title="Thu nhỏ đề bài">A-</button>
                  <button type="button" id="btnProbZoomReset" class="zoom-pct" title="Đặt lại cỡ chữ đề 100%">${formatZoomPct(state.probFontSize, DEFAULT_PROB_FONT)}</button>
                  <button type="button" id="btnProbZoomIn" class="zoom-btn" title="Phóng to đề bài">A+</button>
                </div>
              </div>
              ${inRealExam ? '' : `
                <div class="ide-dd-divider"></div>
                <button type="button" id="btnOpenHandbook" class="ide-dd-item">📖 Sổ tay tra cứu C++17 HSG</button>
                <button type="button" id="btnOpenCompCalc" class="ide-dd-item">🧮 Máy tính độ phức tạp Big-O</button>
                ${(!isRoadmap && state.engineMode === 'local') ? `<a class="ide-dd-item" href="${state.apiBase}/api/pdf/${exam.id}/exam" target="_blank" style="text-decoration:none;">📑 PDF gốc từ máy chủ Local</a>` : ''}
              `}
            </div>
          </div>
        </div>
      </div>

      <div class="mobile-pane-switcher" id="mobilePaneSwitcher">
        <button type="button" class="mobile-pane-btn ${state.mobilePane === 'statement' ? 'active' : ''}" data-mpane="statement">📄 Đề bài</button>
        <button type="button" class="mobile-pane-btn ${state.mobilePane === 'code' ? 'active' : ''}" data-mpane="code">💻 Code C++17</button>
        <button type="button" class="mobile-pane-btn ${state.mobilePane === 'console' ? 'active' : ''}" data-mpane="console">📊 Kết quả</button>
      </div>

      <div id="probSplitLayout" class="prob-layout prob-layout-sleek" data-mobile-pane="${state.mobilePane}" style="--split-left:${state.splitLeftPct}%;">
        <!-- LEFT COLUMN: PROBLEM / LOCKED EDITORIAL / HISTORY -->
        <section class="problem-card" style="--prob-font-size:${state.probFontSize}px;">
          <h1 class="prob-h1-compact">${isRoadmap ? '' : `Bài ${idx + 1}. `}${escapeHtml(prob.name)} <span class="prob-alias-pill mono">${escapeHtml(dispCode)}</span></h1>
          <div class="prob-meta-strip">
            ${isRoadmap
              ? `<span class="rate-pill ${prob.tierClass}"><span class="elo">Rate ${prob.rating}</span><span>${escapeHtml(prob.tier)}</span></span>
                 <span class="tag-chip">${escapeHtml(prob.lesson)}</span>`
              : `<span class="badge badge-${diffKey}">${escapeHtml(prob.diffLabel)}</span>`}
            <span class="tag-chip mono">Điểm: ${prob.points}</span>
            <span class="tag-chip mono">${testCount} tests</span>
            <span class="tag-chip mono">TL: ${prob.timeLimit}</span>
            <span class="tag-chip mono">ML: ${prob.memLimit || prob.memoryLimit || '256 MB'}</span>
            <span class="tag-chip mono">${escapeHtml(dispCode)}.INP/.OUT</span>
          </div>
          <div class="prob-meta-strip prob-comm-strip" id="probCommunityStrip">${buildProblemCommunityStripHtml(prob.code)}</div>
          ${(prob.variantType || prob.examFrequency || (Array.isArray(prob.stepGuide) && prob.stepGuide.length > 0)) ? `
            <div class="prob-variant-ribbon">
              ${prob.variantType ? `<span class="pvr-pill pvr-variant">✨ ${escapeHtml(prob.variantType)}</span>` : ''}
              ${prob.examFrequency ? `<span class="pvr-pill pvr-freq">🎯 Tỉ lệ ra thi: ${escapeHtml(prob.examFrequency)}</span>` : ''}
              ${(Array.isArray(prob.stepGuide) && prob.stepGuide.length > 0) ? `<span class="pvr-pill pvr-steps">🧭 Hướng dẫn ${prob.stepGuide.length} bước chi tiết</span>` : ''}
            </div>` : ''}
          ${sourceExam ? `<div class="prob-source-ribbon"><span class="psr-icon">📜</span><span><strong>Trích đề chính thức:</strong> ${escapeHtml(sourceExam)}</span></div>` : ''}

          <div class="sub-tabs prob-sub-tabs">
            <button class="sub-tab ${state.activeProblemTab === 'statement' ? 'active' : ''}" data-ptab="statement">Đề bài</button>
            ${lockStudyHelpers ? '' : `
              <button class="sub-tab ${state.activeProblemTab === 'editorial' ? 'active' : ''}" data-ptab="editorial">${isRoadmap ? (isRoadmapCodeUnlocked(prob.code) ? '💡 Gợi ý · 🔓 Code' : '💡 Gợi ý · 🔒 Code') : (unlocked ? '🔓 Đáp án' : '🔒 Đáp án')}</button>
              <button class="sub-tab ${state.activeProblemTab === 'notes' ? 'active' : ''}" data-ptab="notes" id="probNotesTabBtn">📝 Ghi chú${hasProblemNote(prob.code) ? ' ●' : ''}</button>
              <button class="sub-tab ${state.activeProblemTab === 'mysubs' ? 'active' : ''}" data-ptab="mysubs">Bài nộp</button>
            `}
            <div class="prob-sub-tabs-right">
              <button type="button" id="btnToggleScratchVisible" class="btn-scratch-eye" hidden title="Ẩn / hiện nét nháp"></button>
              <button type="button" id="btnToggleScratchMode" class="btn-scratch-toggle" aria-pressed="false" title="Biến đề bài thành bản nháp: vẽ bút, ghi chữ, tẩy, Ctrl+Z và kéo cắt dòng chừa chỗ nháp">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
                <span class="scratch-toggle-lbl">Nháp</span>
              </button>
            </div>
          </div>

          <div id="probScratchDock" class="prob-scratch-dock" hidden></div>

          <div class="problem-zoom-content">
            <div id="ptab-statement" style="display:${state.activeProblemTab === 'statement' ? 'block' : 'none'};">
              ${cleanBackticks(prob.statementHtml)}
              <div class="sec-h">Dữ liệu vào (${escapeHtml(dispCode)}.INP)</div>
              ${inputBodyHtml}
              <div class="sec-h">Kết quả ra (${escapeHtml(dispCode)}.OUT)</div>
              ${outputBodyHtml}
              <div class="sec-h">Chia Subtask (Tổng ${testCount} bộ test)</div>
              <div class="table-scroll-wrap">
                <table class="oj-table">
                  <thead><tr><th style="width:20%;">Subtask</th><th style="width:26%;">Tỷ lệ điểm</th><th>Giới hạn dữ liệu</th></tr></thead>
                  <tbody>${subRows}</tbody>
                </table>
              </div>
              <div class="sec-h">Ví dụ minh họa</div>
              ${samplesHtml}
              ${prob.sampleNoteHtml ? `<div class="callout"><div class="callout-title">Giải thích ví dụ</div>${cleanBackticks(prob.sampleNoteHtml)}</div>` : ''}
            </div>

            <div id="ptab-editorial" style="display:${(!inRealExam && state.activeProblemTab === 'editorial') ? 'block' : 'none'};"></div>
          </div>

          <div id="ptab-notes" style="display:${(!inRealExam && state.activeProblemTab === 'notes') ? 'block' : 'none'};">
            <div class="notes-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                <strong style="color:var(--text-strong);font-size:13.5px;">📝 Ghi chú cá nhân cho bài ${escapeHtml(dispCode)}</strong>
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm" data-note-tpl="idea">+ Ý tưởng</button>
                  <button type="button" class="btn btn-sm" data-note-tpl="comp">+ Độ phức tạp</button>
                  <button type="button" class="btn btn-sm" data-note-tpl="trap">+ Bẫy / Lỗi</button>
                </div>
              </div>
              <textarea id="probNoteTextarea" class="prob-note-ta" rows="10" placeholder="Ghi lại ý tưởng thuật toán, công thức truy hồi, test biên hoặc lỗi sai bạn rút ra cho bài ${escapeHtml(dispCode)}... (tự động lưu trên máy của bạn)">${escapeHtml(getProblemNote(prob.code))}</textarea>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11.8px;color:var(--text-muted);">
                <span id="probNoteStatus">${hasProblemNote(prob.code) ? '✅ Đã lưu ghi chú cục bộ' : 'Chưa có ghi chú — tự động lưu khi gõ'}</span>
                <button type="button" id="btnClearProbNote" class="btn btn-sm" style="padding:2px 8px;font-size:11.5px;">🗑 Xóa ghi chú</button>
              </div>
            </div>
          </div>

          <div id="ptab-mysubs" style="display:${(!inRealExam && state.activeProblemTab === 'mysubs') ? 'block' : 'none'};"></div>
        </section>

        <!-- DRAGGABLE VERTICAL SPLIT RESIZER -->
        <div id="splitResizer" class="split-resizer" title="Kéo qua lại để đổi độ rộng khung Đề & Code (nháy đúp để đặt lại)"></div>

        <!-- RIGHT COLUMN: SLEEK UNIFIED CODEMIRROR C++17 WORKBENCH + RESIZABLE CONSOLE -->
        <section id="ideColumn" class="ide-column ide-column-sleek${state.ideFullscreen ? ' ide-fullscreen' : ''}" style="--console-h:${state.consoleHeightPx}px;">
          <div id="ideEditorCard" class="ide-card ide-editor-card ide-env-${state.ideEnv}">
            <div class="ide-toolbar ide-toolbar-clean ide-toolbar-sleek">
              <div class="ide-tb-group ide-tb-left">
                <select id="cppStdSel" class="ide-lang-select mono" title="Chọn chuẩn trình biên dịch C++ (C++17 hoặc C++98 chuẩn thi HSG)">
                  ${Object.values(CPP_STANDARDS).map(s => `<option value="${s.id}" ${state.cppStd === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
                </select>
                <div class="ide-env-switcher" role="group" aria-label="Chọn giao diện trình soạn thảo">
                  ${Object.values(IDE_ENVIRONMENTS).map(env => `
                    <button type="button" class="ide-env-btn ${state.ideEnv === env.id ? 'active' : ''}" data-ide-env="${env.id}" title="${escapeHtml(env.desc)}">
                      <span>${env.badgeIcon}</span><span>${escapeHtml(env.shortLabel)}</span>
                    </button>`).join('')}
                </div>
                <div class="ide-compact-tools">
                  ${inRealExam ? '' : `<button type="button" id="btnOpenSnapshots" class="ide-ico-btn" title="Mốc phiên bản code (Snapshots &amp; Diff)">📌${snapCount ? `<span class="ide-ico-cnt">${snapCount}</span>` : ''}</button>`}
                  ${lockStudyHelpers ? '' : `<button type="button" id="btnOpenSnippets" class="ide-ico-btn" title="Thư viện 10 mẫu thuật toán C++17 chuẩn HSG">📦</button>`}
                  <div class="ide-more-wrap">
                    <button type="button" id="btnIdeMoreMenu" class="ide-ico-btn" aria-expanded="false" title="Tùy chọn IDE: chế độ chấm, cỡ chữ, Code mẫu mặc định, căn lề, tải/nạp .cpp">⚙</button>
                    <div id="ideMoreDropdown" class="ide-more-dropdown">
                      <div class="ide-dd-sec">
                        <label class="ide-dd-lbl">Chế độ chấm điểm</label>
                        <select id="scoreModeSel" class="select" style="width:100%;padding:5px 8px;font-size:12px;">
                          <option value="test" ${state.scoreMode === 'test' ? 'selected' : ''}>Tỷ lệ từng test &amp; Subtask (Mặc định)</option>
                          <option value="subtask" ${state.scoreMode === 'subtask' ? 'selected' : ''}>Subtask OI (AC trọn Subtask ăn % điểm)</option>
                        </select>
                      </div>
                      <div class="ide-dd-sec" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <span class="ide-dd-lbl" style="margin:0;">Cỡ chữ Code</span>
                        <div class="zoom-ctrl">
                          <button type="button" id="btnCodeZoomOut" class="zoom-btn" title="Thu nhỏ">A-</button>
                          <button type="button" id="btnCodeZoomReset" class="zoom-pct" title="100%">${formatZoomPct(state.codeFontSize, DEFAULT_CODE_FONT)}</button>
                          <button type="button" id="btnCodeZoomIn" class="zoom-btn" title="Phóng to">A+</button>
                        </div>
                      </div>
                      <label class="ide-dd-check" title="Bắt buộc đọc ghi file .INP/.OUT khi chấm Local">
                        <input id="strictFileIoChk" type="checkbox" />
                        <span>Strict File I/O (.INP/.OUT)</span>
                      </label>
                      <div class="ide-dd-divider"></div>
                      ${inRealExam ? '' : `<button type="button" id="btnCustomTplSettings" class="ide-dd-item">⚙ Cài đặt Code mẫu mặc định${customTplActive ? ' ●' : ''}</button>`}
                      <button type="button" id="btnInsertTpl" class="ide-dd-item">📄 Nạp lại Code mẫu mặc định</button>
                      <button type="button" id="btnFormatCode" class="ide-dd-item">↺ Căn lề gọn mã nguồn C++17</button>
                      <button type="button" id="btnDownloadCpp" class="ide-dd-item">💾 Tải mã nguồn về máy (.cpp)</button>
                      ${inRealExam ? '' : `
                        <label class="ide-dd-item" style="cursor:pointer;">
                          📤 Nạp tệp .cpp từ máy tính
                          <input id="uploadCppFile" type="file" accept=".cpp,.cc,.cxx,.txt" hidden />
                        </label>
                      `}
                    </div>
                  </div>
                  <button type="button" id="btnToggleFullscreen" class="ide-ico-btn ${state.ideFullscreen ? 'btn-fullscreen-active' : ''}" title="${state.ideFullscreen ? 'Thu gọn màn hình code (Esc)' : 'Phóng to tối đa màn hình code'}">
                    ${state.ideFullscreen ? '⤡' : '⛶'}
                  </button>
                </div>
              </div>

              <div class="ide-tb-group ide-tb-actions">
                <div class="ide-run-split">
                  <button type="button" id="btnRunCode" class="ide-run-main" title="Chạy thử với Input tùy chọn (Ctrl + Enter)">▶ Chạy</button>
                  <button type="button" id="btnRunAllSamples" class="ide-run-all" title="Chạy đồng loạt toàn bộ Ví dụ &amp; Test cá nhân + so sánh Diff">⚡ VD</button>
                </div>
                <button type="button" id="btnSubmitCode" data-test-count="${testCount}" class="btn btn-sm ide-submit-cta ${inRealExam ? 'btn-re-submit-packet' : (state.user ? 'btn-primary' : '')}" title="${inRealExam ? 'Chốt mã nguồn chính thức cho bài này (hệ thống chỉ chấm đủ 20 test khi bạn bấm Nộp toàn bài & Kết thúc thi)' : (state.user ? `Nộp mã nguồn chấm đủ ${testCount} bộ test (Ctrl + Shift + Enter)` : 'Bạn cần đăng nhập để nộp bài chấm test và lên bảng xếp hạng')}">${inRealExam ? (state.realExam.submittedProbs?.has(prob.code) ? '📦 Cập nhật bài nộp' : '📥 Chốt bài nộp') : (state.user ? `🚀 Nộp bài (${testCount})` : `🔒 Nộp bài`)}</button>
              </div>
            </div>
            <div id="ideChromeTabBar" class="ide-chrome-tabbar" style="display:none;"></div>
            <div id="codeEditorHost" style="--code-font-size:${state.codeFontSize}px;"></div>
            <div id="staticScannerPopover" class="static-scan-popover" style="display:none;"></div>
            <div id="ideStatusBar" class="ide-statusbar ide-sb-${state.ideEnv}"></div>
            <div id="mobileSymBar" class="mobile-sym-bar" aria-label="Phím tắt ký tự C++17 cho điện thoại">
              <button type="button" class="sym-key sym-action" data-sym="tab">Tab</button>
              <button type="button" class="sym-key sym-action" data-sym="comment">//</button>
              <button type="button" class="sym-key" data-sym="pair_brace">{ }</button>
              <button type="button" class="sym-key" data-sym="pair_paren">( )</button>
              <button type="button" class="sym-key" data-sym="pair_bracket">[ ]</button>
              <button type="button" class="sym-key" data-sym=";">;</button>
              <button type="button" class="sym-key" data-sym=" << ">&lt;&lt;</button>
              <button type="button" class="sym-key" data-sym=" >> ">&gt;&gt;</button>
              <button type="button" class="sym-key" data-sym="<">&lt;</button>
              <button type="button" class="sym-key" data-sym=">">&gt;</button>
              <button type="button" class="sym-key" data-sym="=">=</button>
              <button type="button" class="sym-key" data-sym=" == ">==</button>
              <button type="button" class="sym-key" data-sym=" != ">!=</button>
              <button type="button" class="sym-key" data-sym="&amp;">&amp;</button>
              <button type="button" class="sym-key" data-sym="|">|</button>
              <button type="button" class="sym-key" data-sym="#">#</button>
              <button type="button" class="sym-key" data-sym="pair_quote">""</button>
              <button type="button" class="sym-key" data-sym="++">++</button>
              <button type="button" class="sym-key sym-action" data-sym="left">←</button>
              <button type="button" class="sym-key sym-action" data-sym="right">→</button>
              <button type="button" class="sym-key sym-action" data-sym="undo">↶</button>
              <button type="button" class="sym-key sym-action" data-sym="redo">↷</button>
            </div>
          </div>

          <!-- DRAGGABLE HORIZONTAL CONSOLE RESIZER -->
          <div id="consoleResizer" class="console-resizer" title="Kéo lên/xuống để đổi chiều cao bảng Kết quả (nháy đúp để đặt lại)"></div>

          <div id="ideConsoleCard" class="ide-card ide-console-card ide-console-sleek${state.consoleCollapsed ? ' console-collapsed' : ''}">
            <div class="console-hdr-row console-hdr-sleek">
              <div class="sub-tabs" style="margin:0;padding:0;border:none;">
                <button class="sub-tab ${(inRealExam ? 'custom' : state.activeConsoleTab) === 'verdict' ? 'active' : ''}" data-ctab="verdict">${inRealExam ? `📦 Bài nộp thi (${state.realExam.submittedProbs?.size || 0}/${state.realExam.allowedProbs?.length || 0})` : `Kết quả (${testCount})`}</button>
                <button class="sub-tab ${(inRealExam ? 'custom' : state.activeConsoleTab) === 'custom' ? 'active' : ''}" data-ctab="custom">${inRealExam ? '▶ Test Ví dụ & Input' : 'Chạy thử &amp; Input'}</button>
                ${inRealExam ? '' : `<button class="sub-tab ${state.activeConsoleTab === 'stress' ? 'active' : ''}" data-ctab="stress">⚔ Stress Test</button>`}
              </div>
              <button type="button" id="btnToggleConsole" class="btn btn-sm console-collapse-btn" title="${state.consoleCollapsed ? 'Mở rộng bảng kết quả' : 'Thu gọn bảng kết quả để rộng khung Code'}">
                ${state.consoleCollapsed ? '▴ Mở rộng' : '▾ Thu gọn'}
              </button>
            </div>

            <div class="console-body-wrap">
              <div id="ctab-verdict" style="display:${(inRealExam ? 'custom' : state.activeConsoleTab) === 'verdict' ? 'block' : 'none'};">
                <div id="verdictIdleHint" data-test-count="${testCount}" style="text-align:center;color:var(--text-muted);padding:14px 8px;font-size:13px;">
                  ${state.user
                    ? `Viết mã C++17 (<code class="inline">Ctrl+/</code> comment · <code class="inline">Ctrl+Enter</code> chạy thử · <code class="inline">Ctrl+S</code> lưu) rồi bấm <strong>🚀 Nộp bài (${testCount})</strong>!`
                    : `<div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
                         <span>🔒 Bạn chưa đăng nhập — Hãy <strong>đăng nhập</strong> để nộp bài chấm ${testCount} tests, lưu tiến độ và ghi danh Bảng xếp hạng (vẫn có thể bấm <strong>▶ Chạy</strong>).</span>
                         <button type="button" class="btn btn-sm btn-primary" data-action="open-auth">🔑 Đăng nhập / Đăng ký nhanh</button>
                       </div>`}
                </div>
              </div>

              <div id="ctab-custom" style="display:${(inRealExam ? 'custom' : state.activeConsoleTab) === 'custom' ? 'block' : 'none'};">
                <div id="customTestToolsHost" style="display:none;margin-bottom:8px;"></div>
                <div class="io-grid">
                  <div class="io-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:4px;">
                      <strong style="font-size:11.5px;color:var(--text-muted);">INPUT CHẠY THỬ</strong>
                      <span style="display:inline-flex;gap:4px;flex-wrap:wrap;">
                        <button class="btn btn-sm" style="padding:1px 7px;font-size:11px;" id="btnSample0">VD 1</button>
                        ${prob.samples.length > 1 ? `<button class="btn btn-sm" style="padding:1px 7px;font-size:11px;" id="btnSample1">VD 2</button>` : ''}
                        <button type="button" class="btn btn-sm btn-soft" style="padding:1px 7px;font-size:11px;" id="btnToggleTestGen" title="Sinh test ngẫu nhiên & test biên (mảng, truy vấn, ma trận, xâu, cây, đồ thị)">🎲 Sinh test</button>
                        <button type="button" class="btn btn-sm" style="padding:1px 7px;font-size:11px;" id="btnToggleSaveTest" title="Lưu Input hiện tại (+ đáp án kỳ vọng) thành test cá nhân của bài này">+ Lưu test</button>
                      </span>
                    </div>
                    <div id="customTestPillsHost" class="custom-test-pills"></div>
                    <textarea id="customInTa" spellcheck="false">${escapeHtml(prob.samples[0]?.inp || '')}</textarea>
                  </div>
                  <div class="io-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="font-size:11.5px;color:var(--text-muted);">OUTPUT CHƯƠNG TRÌNH</strong>
                      <span id="runTimeBadge" class="mono" style="font-size:11.5px;color:var(--primary);"></span>
                    </div>
                    <pre id="customOutPre">Nhấn "▶ Chạy" (hoặc Ctrl+Enter) để kiểm tra kết quả...</pre>
                  </div>
                </div>
                <div id="sampleDiffHost" style="margin-top:8px;"></div>
              </div>

              ${inRealExam ? '' : `<div id="ctab-stress" style="display:${state.activeConsoleTab === 'stress' ? 'block' : 'none'};"></div>`}
            </div>
          </div>
        </section>
      </div>
    </div>`;

  renderMath($('ptab-statement'));
  bindSplitResizer();
  bindConsoleResizer();

  // Mount CodeMirror 5 C++17 Editor with Multi-IDE Theme (Web / VS Code / Dev-C++), Context Autocomplete & Static Pitfall Scanner!
  // In Real Exam Mode: ALWAYS isolate code to the current clean exam session (NEVER pull saved practice code from localStorage!)
  let initialCode;
  if (inRealExam) {
    if (!state.realExam.sessionCodes) state.realExam.sessionCodes = {};
    if (typeof state.realExam.sessionCodes[prob.code] !== 'string') {
      state.realExam.sessionCodes[prob.code] = getSystemDefaultTemplate(dispCode);
    }
    initialCode = state.realExam.sessionCodes[prob.code];
  } else {
    const savedCode = localStorage.getItem(STORAGE_CODE_PREFIX + prob.code);
    const freshTpl = starterTemplate(prob);
    const oldFactoryNullptr = getSystemDefaultTemplate(dispCode).replace('cin.tie(NULL);', 'cin.tie(nullptr);');
    const oldCustomNullptr = freshTpl.replace(/\bcin\.tie\s*\(\s*NULL\s*\)/g, 'cin.tie(nullptr)');
    if (savedCode !== null && (savedCode.trim() === oldFactoryNullptr.trim() || savedCode.trim() === oldCustomNullptr.trim())) {
      initialCode = freshTpl;
      try { localStorage.setItem(STORAGE_CODE_PREFIX + prob.code, initialCode); } catch (_) {}
    } else {
      initialCode = savedCode !== null ? savedCode : freshTpl;
    }
  }
  state.behaviorTracker = createEditorBehaviorTracker(prob.code, initialCode);
  const isDark = document.body.classList.contains('dark-theme');
  state.cmEditor = window.CodeMirror($('codeEditorHost'), {
    value: initialCode,
    mode: 'text/x-c++src',
    theme: isDark ? 'dracula' : 'eclipse',
    lineNumbers: true,
    indentUnit: 4,
    tabSize: 4,
    indentWithTabs: false,
    matchBrackets: true,
    autoCloseBrackets: true,
    styleActiveLine: true,
    extraKeys: {
      'Ctrl-Enter': () => handleRunSample(prob),
      'Ctrl-Shift-Enter': () => handleSubmit20Tests(exam, prob),
      'Ctrl-S': () => saveActiveCodeShortcut(),
      'Cmd-S': () => saveActiveCodeShortcut(),
      'Tab': (cm) => cm.replaceSelection('    ', 'end'),
    },
  });

  // Static Pitfall Scanner badge helper + Status Bar updater
  const buildScannerBadgeHtml = () => {
    if (inRealExam) return '';
    const list = state.staticFindings || [];
    if (!list.length) {
      return `<button type="button" id="btnStaticScanPill" class="sb-scan-pill sb-scan-ok" title="Quét lỗi tĩnh C++17 (không dùng AI): không phát hiện bẫy phổ biến">✔ Sạch bẫy tĩnh</button>`;
    }
    const hasErr = list.some(f => f.level === 'err');
    return `<button type="button" id="btnStaticScanPill" class="sb-scan-pill ${hasErr ? 'sb-scan-err' : 'sb-scan-warn'}" title="Bấm để xem ${list.length} cảnh báo tĩnh (freopen, stack, endl, ngoặc...)">${hasErr ? '⛔' : '⚠'} ${list.length} lưu ý tĩnh</button>`;
  };

  const renderStaticScannerPopover = () => {
    const pop = $('staticScannerPopover');
    if (!pop) return;
    const list = state.staticFindings || [];
    if (!list.length) {
      pop.innerHTML = `
        <div class="ssp-hdr">
          <strong>🔍 Quét lỗi tĩnh C++17 (100% quy tắc, không AI)</strong>
          <button type="button" class="btn btn-sm" id="btnCloseStaticPop" style="padding:1px 6px;">✕</button>
        </div>
        <div style="font-size:12.5px;color:var(--success);padding:4px 0;">✅ Không phát hiện lỗi ngoặc, sai tên file freopen, mảng lớn trong main() hay endl trong vòng lặp lớn (≥ 10⁶).</div>`;
    } else {
      pop.innerHTML = `
        <div class="ssp-hdr">
          <strong>🔍 Phát hiện ${list.length} lưu ý tĩnh trong ${escapeHtml(dispCode)}.cpp</strong>
          <button type="button" class="btn btn-sm" id="btnCloseStaticPop" style="padding:1px 6px;">✕</button>
        </div>
        <div class="ssp-list">
          ${list.map(f => `
            <button type="button" class="ssp-item ssp-${f.level}" data-ssp-line="${f.line}">
              <span class="ssp-line-tag mono">Dòng ${f.line}</span>
              <span class="ssp-body">
                <strong>${escapeHtml(f.title)}</strong>
                <span>${escapeHtml(f.detail)}</span>
              </span>
            </button>`).join('')}
        </div>`;
    }
    pop.querySelector('#btnCloseStaticPop')?.addEventListener('click', () => { pop.style.display = 'none'; });
    pop.querySelectorAll('[data-ssp-line]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ln = Math.max(1, Number(btn.dataset.sspLine) || 1);
        state.cmEditor?.setCursor({ line: ln - 1, ch: 0 });
        state.cmEditor?.scrollIntoView({ line: ln - 1, ch: 0 }, 90);
        state.cmEditor?.focus();
        pop.style.display = 'none';
      });
    });
  };

  const refreshIdeStatus = () => {
    const sb = $('ideStatusBar');
    if (!sb || !state.cmEditor) return;
    updateIdeStatusBar(state.cmEditor, state.ideEnv, sb, buildScannerBadgeHtml(), state.cppStd);
    sb.querySelector('#btnStaticScanPill')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = $('staticScannerPopover');
      if (!pop) return;
      const show = pop.style.display === 'none';
      if (show) renderStaticScannerPopover();
      pop.style.display = show ? 'block' : 'none';
    });
  };

  const scheduleStaticScan = (immediate = false) => {
    if (inRealExam || !state.cmEditor) return;
    clearTimeout(state.staticScanTimer);
    const run = () => {
      if (!state.cmEditor) return;
      state.staticFindings = scanCppStaticPitfalls(state.cmEditor.getValue(), { ...prob, displayCode: dispCode }, { cppStd: state.cppStd });
      refreshIdeStatus();
      const pop = $('staticScannerPopover');
      if (pop && pop.style.display !== 'none') renderStaticScannerPopover();
    };
    if (immediate) run();
    else state.staticScanTimer = setTimeout(run, 550);
  };

  const applySelectedIdeEnv = (nextEnv, notify = false) => {
    state.ideEnv = saveIdeEnv(nextEnv);
    root.querySelectorAll('[data-ide-env]').forEach(b => {
      b.classList.toggle('active', b.dataset.ideEnv === state.ideEnv);
    });
    applyIdeEnvironmentToEditor(state.cmEditor, state.ideEnv, {
      isSiteDark: document.body.classList.contains('dark-theme'),
      editorCard: $('ideEditorCard'),
      statusBarEl: $('ideStatusBar'),
      tabBarEl: $('ideChromeTabBar'),
      probCode: dispCode,
      cppStd: state.cppStd,
    });
    refreshIdeStatus();
    state.cmAutocomplete?.hide();
    if (notify) {
      const meta = IDE_ENVIRONMENTS[state.ideEnv];
      showToast(`${meta.badgeIcon} Đã chuyển sang ${meta.label} — ${meta.statusHint}`, 'ok', 2200);
    }
  };

  // Apply initial saved IDE environment (Web / VS Code / Dev-C++) + context-aware autocomplete
  applySelectedIdeEnv(state.ideEnv, false);
  state.cmAutocomplete = attachEnvironmentAutocomplete(state.cmEditor, {
    getEnv: () => state.ideEnv,
    isRealExam: () => state.realExam.active,
    onDevCppHintBlocked: () => showToast('⬜ Chế độ Dev-C++ 5.11: tắt gợi ý code chuẩn phòng thi', 'info', 2000),
  });
  scheduleStaticScan(true);

  root.querySelectorAll('[data-ide-env]').forEach(btn => {
    btn.addEventListener('click', () => applySelectedIdeEnv(btn.dataset.ideEnv, true));
  });
  $('cppStdSel')?.addEventListener('change', (e) => {
    state.cppStd = saveCppStd(e.target.value);
    const meta = getCppStdMeta(state.cppStd);
    applySelectedIdeEnv(state.ideEnv, false);
    scheduleStaticScan(true);
    showToast(`⚙ Đã chọn bộ biên dịch ${meta.label} (${meta.flag})`, 'ok', 2000);
  });

  state.cmEditor.on('cursorActivity', () => refreshIdeStatus());

  // Single authoritative Ctrl+/ (Cmd+/) VS Code line-comment handler (immune to double-fire & IME layouts)
  state.cmEditor.on('keydown', (cmInst, e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === '/' || e.code === 'Slash' || e.code === 'NumpadDivide')) {
      e.codemirrorIgnore = true;
      e.preventDefault();
      e.stopPropagation();
      toggleLineCommentVSCode(cmInst);
    }
  });

  let recentEditTimer = null;
  state.cmEditor.on('change', (cmInst, changeObj) => {
    const val = state.cmEditor.getValue();
    state.behaviorTracker?.onCodeMirrorChange(changeObj, val.length, val);
    if (inRealExam) {
      if (!state.realExam.sessionCodes) state.realExam.sessionCodes = {};
      state.realExam.sessionCodes[prob.code] = val;
      scheduleLiveExamCodeSync(prob.code, val);
    } else {
      localStorage.setItem(STORAGE_CODE_PREFIX + prob.code, val);
      scheduleStaticScan(false);
      clearTimeout(recentEditTimer);
      recentEditTimer = setTimeout(() => touchRecentWork(prob.code, { edited: true }), 900);
    }
  });

  // Anti-cheat external paste blocker inside CodeMirror during Real Exam Mode
  state.cmEditor.on('beforeChange', (cmInst, changeObj) => {
    if (!state.realExam.active) return;
    if (state.realExam.lockedByViolation) {
      changeObj.cancel();
      return;
    }
    if (changeObj.origin === 'paste') {
      const pasted = (changeObj.text || []).join('\n');
      if (pasted.length > 25 && pasted.trim() !== (state.realExam.internalClipboard || '').trim()) {
        changeObj.cancel();
        recordRealExamViolation('external_paste', `Chặn dán đoạn code dài ${pasted.length} ký tự từ bên ngoài`, { showOverlay: false });
      }
    }
  });

  // Push immediate active problem switch to RTDB Live Monitor when in Real Exam!
  if (state.realExam.active) {
    state.activeConsoleTab = 'custom';
    renderRealExamPacketPanel(prob.code);
    pushLiveExamCodeNow(prob.code, initialCode);
  }

  // Bind Zoom, Fullscreen & ScoreMode Controls
  $('scoreModeSel').addEventListener('change', e => { state.scoreMode = e.target.value; });
  $('btnProbZoomOut').addEventListener('click', () => applyProblemFontSize(state.probFontSize - 1));
  $('btnProbZoomIn').addEventListener('click', () => applyProblemFontSize(state.probFontSize + 1));
  $('btnProbZoomReset').addEventListener('click', () => applyProblemFontSize(DEFAULT_PROB_FONT));

  $('btnCodeZoomOut').addEventListener('click', () => applyCodeFontSize(state.codeFontSize - 1));
  $('btnCodeZoomIn').addEventListener('click', () => applyCodeFontSize(state.codeFontSize + 1));
  $('btnCodeZoomReset').addEventListener('click', () => applyCodeFontSize(DEFAULT_CODE_FONT));

  $('btnToggleFullscreen').addEventListener('click', () => setIdeFullscreen(!state.ideFullscreen));
  $('btnToggleConsole').addEventListener('click', () => setConsoleCollapsed(!state.consoleCollapsed));

  // Bind Mobile Segmented Pane Switcher & C++ Touch Symbol Bar
  root.querySelectorAll('[data-mpane]').forEach(btn => {
    btn.addEventListener('click', () => switchMobilePane(btn.dataset.mpane));
  });
  root.querySelectorAll('#mobileSymBar [data-sym]').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => handleMobileSymbolTap(state.cmEditor, btn.dataset.sym));
  });

  // Bind problem tabs
  const switchProblemTab = (nextTab) => {
    state.activeProblemTab = nextTab;
    root.querySelectorAll('[data-ptab]').forEach(x => x.classList.toggle('active', x.dataset.ptab === nextTab));
    $('ptab-statement').style.display = state.activeProblemTab === 'statement' ? 'block' : 'none';
    $('ptab-editorial').style.display = state.activeProblemTab === 'editorial' ? 'block' : 'none';
    if ($('ptab-notes')) $('ptab-notes').style.display = state.activeProblemTab === 'notes' ? 'block' : 'none';
    $('ptab-mysubs').style.display = state.activeProblemTab === 'mysubs' ? 'block' : 'none';
    getActiveScratchpad()?.onProblemTabChanged(nextTab);
    if (state.activeProblemTab === 'statement') {
      requestAnimationFrame(() => getActiveScratchpad()?.syncLayout());
    }
    if (state.activeProblemTab === 'editorial') renderEditorialTab(prob);
    if (state.activeProblemTab === 'mysubs') renderProblemSubsTab(prob);
  };

  // Bind Student Study Tools: Bookmark, PDF Export, Tools Dropdown, Practice Stopwatch, Big-O Calculator & Notes
  $('btnProbBookmark')?.addEventListener('click', () => {
    const nowBm = toggleBookmark(prob.code);
    const btn = $('btnProbBookmark');
    if (btn) {
      btn.classList.toggle('btn-bm-active', nowBm);
      btn.textContent = nowBm ? '⭐' : '☆';
      btn.title = nowBm ? 'Bỏ lưu bài này' : 'Lưu bài này để ôn lại sau';
    }
    showToast(nowBm ? `⭐ Đã lưu ${dispCode} vào danh sách ôn tập` : `Đã bỏ lưu ${dispCode}`, 'ok', 1600);
  });

  $('btnShareProblem')?.addEventListener('click', () => {
    openShareProblemModal({
      prob,
      displayCode: dispCode,
      onToast: (m, k, ms) => showToast(m, k, ms),
    });
  });

  $('btnExportProblemPdf')?.addEventListener('click', () => {
    if (isRoadmap) {
      const chMap = state.roadmapChapterDetailsCache.get(exam.id) || {};
      const lessonProbs = (lesson?.problems || [])
        .map(lp => chMap[lp.code] ? { ...chMap[lp.code], alias: chMap[lp.code].alias || lp.alias || lp.code, sourceExam: chMap[lp.code].sourceExam || lp.sourceExam || '', isRoadmap: true, memLimit: chMap[lp.code].memoryLimit || '256 MB' } : null)
        .filter(Boolean);
      openProblemPdfModal({
        mode: 'single',
        singleProb: prob,
        singleIdx: idx,
        examTitle: `CHUYÊN ĐỀ LỘ TRÌNH HSG · CĐ ${String(lesson?.num || 1).padStart(2, '0')}: ${String(lesson?.title || '').toUpperCase()}`,
        examSubtitle: `Chương ${String(exam.num).padStart(2, '0')}: ${exam.title || ''}`,
        examDuration: '',
        examProblems: lessonProbs.length > 1 ? lessonProbs : [prob],
        fileBaseName: `HSGOJ_${dispCode}`,
        onToast: (m, k, ms) => showToast(m, k, ms),
      });
    } else {
      openProblemPdfModal({
        mode: 'single',
        singleProb: prob,
        singleIdx: idx,
        examTitle: exam.title,
        examSubtitle: exam.theme,
        examDuration: exam.duration || '180 phút',
        examProblems: exam.problems || [prob],
        fileBaseName: `HSGOJ_${exam.id}_${dispCode}`,
        onToast: (m, k, ms) => showToast(m, k, ms),
      });
    }
  });

  const probToolsBtn = $('btnProbToolsMenu');
  const probToolsDd = $('probToolsDropdown');
  if (probToolsBtn && probToolsDd) {
    probToolsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = probToolsDd.classList.toggle('open');
      probToolsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    probToolsDd.addEventListener('click', (e) => {
      if (e.target.closest('.ide-dd-item')) {
        probToolsDd.classList.remove('open');
        probToolsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  $('btnOpenHandbook')?.addEventListener('click', () => openHsgHandbookModal(getSharedUiCtx(), 'cheatsheet'));
  $('btnOpenCompCalc')?.addEventListener('click', () => openComplexityCalculatorModal(getSharedUiCtx()));

  // IDE "⚙ Tùy chọn" clean dropdown toggle
  const moreBtn = $('btnIdeMoreMenu');
  const moreDd = $('ideMoreDropdown');
  if (moreBtn && moreDd) {
    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = moreDd.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    moreDd.addEventListener('click', (e) => {
      if (e.target.closest('.ide-dd-item') && !e.target.closest('label')) {
        moreDd.classList.remove('open');
        moreBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  $('btnToggleZenMode')?.addEventListener('click', () => {
    state.zenMode = !state.zenMode;
    document.body.classList.toggle('zen-mode', state.zenMode);
    $('btnToggleZenMode')?.classList.toggle('btn-primary', state.zenMode);
    syncChatDockVisibility();
    showToast(state.zenMode ? '🧘 Đã bật Chế độ Tập Trung (Zen Mode · Alt+Z để thoát)' : 'Đã thoát Chế độ Tập Trung', 'info', 1800);
    requestAnimationFrame(() => state.cmEditor?.refresh());
  });

  if ($('swTimeLbl')) {
    const SOLVE_TIME_STORAGE_PREFIX = 'hsgoj_solve_sec_';
    const persistSolveSec = (code, sec) => {
      try { sessionStorage.setItem(SOLVE_TIME_STORAGE_PREFIX + code, String(Math.max(0, Math.round(sec)))); } catch (_) {}
    };
    const loadSolveSec = (code) => {
      try { return Math.max(0, Number(sessionStorage.getItem(SOLVE_TIME_STORAGE_PREFIX + code) || 0)); } catch (_) { return 0; }
    };
    if (state.practiceWatch.probCode !== prob.code) {
      stopPracticeStopwatch();
      state.practiceWatch = { elapsedSec: loadSolveSec(prob.code), running: false, timerId: null, probCode: prob.code };
    }
    const updateSwLabel = () => {
      const s = state.practiceWatch.elapsedSec;
      const h = Math.floor(s / 3600);
      const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const sec = String(s % 60).padStart(2, '0');
      if ($('swTimeLbl')) $('swTimeLbl').textContent = h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
      if ($('btnSwToggle')) $('btnSwToggle').textContent = state.practiceWatch.running ? '⏸' : '▶';
    };
    const startSw = () => {
      if (state.practiceWatch.running) return;
      state.practiceWatch.running = true;
      state.practiceWatch.timerId = setInterval(() => {
        if (document.hidden && !state.realExam.active) return; // Pause automatically when tab is hidden
        state.practiceWatch.elapsedSec++;
        persistSolveSec(prob.code, state.practiceWatch.elapsedSec);
        updateSwLabel();
      }, 1000);
      updateSwLabel();
    };
    // Auto-start solve timer as soon as student opens the problem!
    startSw();
    $('btnSwToggle')?.addEventListener('click', () => {
      if (state.practiceWatch.running) stopPracticeStopwatch();
      else startSw();
      updateSwLabel();
    });
    $('btnSwReset')?.addEventListener('click', () => {
      stopPracticeStopwatch();
      state.practiceWatch.elapsedSec = 0;
      persistSolveSec(prob.code, 0);
      updateSwLabel();
    });
  }

  const noteTa = $('probNoteTextarea');
  if (noteTa) {
    let noteTimer = null;
    const syncNote = () => {
      saveProblemNote(prob.code, noteTa.value);
      const hasN = hasProblemNote(prob.code);
      if ($('probNoteStatus')) $('probNoteStatus').textContent = hasN ? '✅ Đã tự động lưu ghi chú' : 'Đã xóa ghi chú';
      if ($('probNotesTabBtn')) $('probNotesTabBtn').textContent = `📝 Ghi chú${hasN ? ' ●' : ''}`;
    };
    noteTa.addEventListener('input', () => {
      if ($('probNoteStatus')) $('probNoteStatus').textContent = '⏳ Đang lưu...';
      clearTimeout(noteTimer);
      noteTimer = setTimeout(syncNote, 320);
    });
    $('btnClearProbNote')?.addEventListener('click', () => {
      noteTa.value = '';
      syncNote();
    });
    root.querySelectorAll('[data-note-tpl]').forEach(b => {
      b.addEventListener('click', () => {
        const k = b.dataset.noteTpl;
        const snip = k === 'idea' ? '\n💡 Ý tưởng chính:\n- ' : (k === 'comp' ? '\n⚡ Độ phức tạp:\n- Thời gian: O(...)\n- Bộ nhớ: O(...)\n' : '\n⚠ Bẫy & Test biên cần nhớ:\n- Tràn số long long / n = 1 / ...');
        noteTa.value = (noteTa.value ? noteTa.value + '\n' : '') + snip.trimStart();
        noteTa.focus();
        syncNote();
      });
    });
  }

  root.querySelectorAll('[data-ptab]').forEach(b => {
    b.addEventListener('click', () => switchProblemTab(b.dataset.ptab));
  });

  // Mount Inkulator-lite Problem Statement Scratchpad (pen, highlighter, text, eraser, horizontal cut, Ctrl+Z)
  mountProblemScratchpad({
    probCode: prob.code,
    problemCard: root.querySelector('.problem-card'),
    statementTab: $('ptab-statement'),
    dockHost: $('probScratchDock'),
    toggleBtn: $('btnToggleScratchMode'),
    eyeBtn: $('btnToggleScratchVisible'),
    ensureStatementTab: () => {
      if (state.activeProblemTab !== 'statement') switchProblemTab('statement');
    },
    onToast: (msg, type, ms) => showToast(msg, type, ms),
  });

  // Bind console tabs
  root.querySelectorAll('[data-ctab]').forEach(b => {
    b.addEventListener('click', () => {
      if (state.consoleCollapsed) setConsoleCollapsed(false);
      switchConsoleTab(b.dataset.ctab);
      if (inRealExam && b.dataset.ctab === 'verdict') {
        renderRealExamPacketPanel(prob.code);
      }
    });
  });

  // Bind sample buttons via event delegation (stays active even after horizontal statement cuts!)
  $('ptab-statement')?.addEventListener('click', e => {
    const copyInBtn = e.target.closest('[data-copy-in]');
    if (copyInBtn) {
      const txt = prob.samples[Number(copyInBtn.dataset.copyIn)]?.inp ?? '';
      state.realExam.internalClipboard = txt;
      navigator.clipboard?.writeText(txt);
      showToast('📋 Đã sao chép Input ví dụ', 'ok', 1500);
      return;
    }
    const copyOutBtn = e.target.closest('[data-copy-out]');
    if (copyOutBtn) {
      const txt = prob.samples[Number(copyOutBtn.dataset.copyOut)]?.out ?? '';
      state.realExam.internalClipboard = txt;
      navigator.clipboard?.writeText(txt);
      showToast('📋 Đã sao chép Output ví dụ', 'ok', 1500);
      return;
    }
    const runBtn = e.target.closest('[data-run-sample]');
    if (runBtn) {
      $('customInTa').value = prob.samples[Number(runBtn.dataset.runSample)]?.inp ?? '';
      if (state.consoleCollapsed) setConsoleCollapsed(false);
      switchConsoleTab('custom');
      handleRunSample(prob);
    }
  });

  $('btnSample0')?.addEventListener('click', () => { if (prob.samples?.[0]) $('customInTa').value = prob.samples[0].inp; });
  if ($('btnSample1')) $('btnSample1').addEventListener('click', () => { if (prob.samples?.[1]) $('customInTa').value = prob.samples[1].inp; });

  // Mount Random Test Generator & Local Saved Custom Test Cases
  const customTestTools = mountCustomTestTools({
    prob,
    ctx: getSharedUiCtx(),
    hostEl: $('customTestToolsHost'),
    pillsHostEl: $('customTestPillsHost'),
    onLoadInput: (inp) => {
      if ($('customInTa')) $('customInTa').value = inp;
    },
    onRunNow: () => handleRunSample(prob),
  });
  $('btnToggleTestGen')?.addEventListener('click', () => customTestTools?.toggleGenerator());
  $('btnToggleSaveTest')?.addEventListener('click', () => customTestTools?.toggleSaveForm());

  // Mount Stress Test (Chấm chéo Code chính vs Code trâu)
  if (!inRealExam && $('ctab-stress')) {
    mountStressTestPanel({
      hostEl: $('ctab-stress'),
      prob,
      ctx: getSharedUiCtx(),
      getMainCode: () => state.cmEditor?.getValue() || '',
      runCppCode: (codeStr, stdinText) => runSingleCppExec(codeStr, stdinText, prob.code),
      compareTokens,
      onLoadCounterexample: (inp) => {
        if ($('customInTa')) $('customInTa').value = inp;
        switchConsoleTab('custom');
        showToast('📥 Đã nạp test phản ví dụ vào Input chạy thử!', 'ok', 1800);
      },
    });
  }

  const refreshSnapBtnCount = () => {
    const b = $('btnOpenSnapshots');
    if (!b) return;
    const c = getCodeSnapshots(prob.code).length;
    b.innerHTML = `📌${c ? `<span class="ide-ico-cnt">${c}</span>` : ''}`;
  };

  $('btnCustomTplSettings')?.addEventListener('click', () => {
    openCustomTemplateModal(getSharedUiCtx(), {
      prob,
      cmEditor: state.cmEditor,
      onApplied: () => {
        state.behaviorTracker?.markTemplateReset();
        refreshSnapBtnCount();
      },
    });
  });

  $('btnOpenSnapshots')?.addEventListener('click', () => {
    openSnapshotsModal(getSharedUiCtx(), {
      prob,
      cmEditor: state.cmEditor,
      getLastVerdict: () => state.lastVerdict,
      onRestored: () => {
        state.behaviorTracker?.markTemplateReset();
        refreshSnapBtnCount();
      },
    });
    // Also update count when modal closes after saving/deleting
    const snapModal = $('snapshotsBackdrop');
    if (snapModal) {
      const obs = new MutationObserver(() => {
        refreshSnapBtnCount();
        if (!snapModal.classList.contains('open')) obs.disconnect();
      });
      obs.observe(snapModal, { attributes: true, attributeFilter: ['class'] });
    }
  });

  $('btnInsertTpl').addEventListener('click', () => {
    const oldCode = state.cmEditor?.getValue() || '';
    if (!inRealExam && oldCode.trim()) {
      saveCodeSnapshot(prob.code, oldCode, { label: 'Tự backup trước khi nạp Code mẫu' });
      refreshSnapBtnCount();
    }
    state.behaviorTracker?.markTemplateReset();
    if (inRealExam) {
      const cleanBlank = getSystemDefaultTemplate(dispCode);
      state.cmEditor.setValue(cleanBlank);
      showToast('📄 Đã khôi phục khung code trắng chuẩn Phòng Thi Thật', 'ok', 1800);
    } else {
      state.cmEditor.setValue(starterTemplate(prob));
      showToast(hasCustomTemplate() ? '📄 Đã nạp Code mẫu cá nhân của bạn!' : '📄 Đã khôi phục khung mẫu cơ bản', 'ok', 1800);
    }
  });
  $('btnOpenSnippets')?.addEventListener('click', () => {
    openSnippetPickerModal(getSharedUiCtx(), (sn) => {
      if (!state.cmEditor) return;
      state.behaviorTracker?.markSnippetInserted(sn.code);
      state.cmEditor.replaceSelection(sn.code + '\n', 'end', 'hsg-snippet');
      state.cmEditor.focus();
      showToast(`📦 Đã chèn mẫu: ${sn.title}`, 'ok', 1800);
    });
  });
  $('btnFormatCode')?.addEventListener('click', () => {
    if (!state.cmEditor) return;
    state.cmEditor.operation(() => {
      const total = state.cmEditor.lineCount();
      for (let i = 0; i < total; i++) state.cmEditor.indentLine(i, 'smart');
    });
    showToast('↺ Đã căn lề tự động toàn bộ mã nguồn C++17', 'ok', 1500);
  });
  $('btnDownloadCpp')?.addEventListener('click', () => {
    const code = state.cmEditor?.getValue() || '';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${dispCode}.cpp`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
    showToast(`💾 Đã tải tệp ${dispCode}.cpp`, 'ok', 1600);
  });
  if ($('uploadCppFile')) {
    $('uploadCppFile').addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      const txt = await f.text();
      state.behaviorTracker?.markFileUploaded(txt);
      state.cmEditor.setValue(txt);
      e.target.value = '';
    });
  }
  $('btnRunAllSamples')?.addEventListener('click', () => handleRunAllSamples(prob));
  $('btnRunCode').addEventListener('click', () => handleRunSample(prob));
  $('btnSubmitCode').addEventListener('click', () => handleSubmit20Tests(exam, prob));

  if (!inRealExam && state.activeProblemTab === 'editorial') renderEditorialTab(prob);
  if (!inRealExam && state.activeProblemTab === 'mysubs') renderProblemSubsTab(prob);
  if (!inRealExam && state.lastVerdict && state.lastVerdict.probCode === prob.code) renderVerdictUI(state.lastVerdict);
  if (state.ideFullscreen) setIdeFullscreen(true);
}

function switchConsoleTab(tab) {
  state.activeConsoleTab = tab;
  document.querySelectorAll('[data-ctab]').forEach(b => b.classList.toggle('active', b.dataset.ctab === tab));
  if ($('ctab-verdict')) $('ctab-verdict').style.display = tab === 'verdict' ? 'block' : 'none';
  if ($('ctab-custom')) $('ctab-custom').style.display = tab === 'custom' ? 'block' : 'none';
  if ($('ctab-stress')) $('ctab-stress').style.display = tab === 'stress' ? 'block' : 'none';
}

// --------------------- Editorial Tab (FIXED FULL-HEIGHT RENDERING — ZERO CLIPPING!) ---------------------
async function renderEditorialTab(prob) {
  const host = $('ptab-editorial');
  if (!host) return;
  if (state.realExam.active) {
    host.innerHTML = `<div class="callout warn"><div class="callout-title">🛡 Đáp án bị khóa hoàn toàn trong Phòng Thi Thật</div></div>`;
    return;
  }

  // Roadmap Original Problem: Hints ALWAYS available (spoiler), Reference Code C++17 100% LOCKED until AC (or Admin)!
  if (prob.isRoadmap) {
    const codeUnlocked = isRoadmapCodeUnlocked(prob.code);
    const bestSc = getRoadmapItemScore(prob.code);
    const hintsHtml = (prob.subtaskHints || []).map((sh, i) => {
      if (typeof sh === 'string') {
        return `
          <div class="spoiler-box">
            <button type="button" class="spoiler-btn" data-rm-spoiler>
              <span>💡 Gợi ý Subtask ${i + 1} (Bấm để mở)</span>
              <span class="spoiler-arrow">▼</span>
            </button>
            <div class="spoiler-body">${cleanBackticks(sh)}</div>
          </div>`;
      }
      return `
        <div class="spoiler-box">
          <button type="button" class="spoiler-btn" data-rm-spoiler>
            <span>💡 Gợi ý ${escapeHtml(sh.label || `Subtask ${i + 1}`)} ${sh.complexity ? `<span class="tag-chip mono" style="margin-left:6px;">${cleanBackticks(sh.complexity)}</span>` : ''}</span>
            <span class="spoiler-arrow">▼</span>
          </button>
          <div class="spoiler-body">${cleanBackticks(sh.hint || '')}</div>
        </div>`;
    }).join('');

    const codeSectionHtml = codeUnlocked
      ? `
        <div class="callout" style="border-left-color:var(--success);background:var(--success-bg);margin-top:10px;">
          <div class="callout-title" style="color:var(--success);margin-bottom:0;">
            🔓 Code mẫu C++17 đã được mở khóa (${isAdmin() && !isRoadmapCodeDone(prob.code) ? 'Quyền Giáo viên Admin' : 'Chúc mừng bạn đã đạt AC 100%!'})
          </div>
        </div>
        <div class="spoiler-box">
          <button type="button" class="spoiler-btn" data-rm-spoiler data-rm-code-spoiler="1">
            <span>💻 Bấm để Hiện / Ẩn Code mẫu C++17 bài ${escapeHtml(getProbDisplayCode(prob))}</span>
            <span class="spoiler-arrow">▼</span>
          </button>
          <div class="spoiler-body" style="padding:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <span class="tag-chip mono">C++17 · ${escapeHtml(getProbDisplayCode(prob))} · Full 100%</span>
              <span style="display:inline-flex;gap:6px;">
                <button type="button" class="btn btn-sm" id="btnCopyRmSol">📋 Copy Code</button>
                <button type="button" class="btn btn-sm btn-soft" id="btnLoadRmSol">↗ Nạp vào Editor</button>
              </span>
            </div>
            <div class="cm-readonly-wrap cm-editorial-snippet">
              <div class="cm-readonly-host" id="rmSolCodeHost"></div>
            </div>
          </div>
        </div>`
      : `
        <div class="lock-panel" style="margin-top:10px;padding:24px 18px;">
          <div class="lock-icon">🔒</div>
          <h3>Code mẫu C++17 bài ${escapeHtml(getProbDisplayCode(prob))} đang bị khóa 100%</h3>
          <p style="font-size:13.2px;color:var(--text-muted);max-width:440px;margin:0 auto;">
            Khi luyện tập, bạn chỉ được xem các <strong>Gợi ý tư duy Subtask &amp; Bẫy thường gặp</strong> ở phía trên. Hãy tự cài đặt và nộp đạt <strong>AC 100% (${prob.testCount || 20}/${prob.testCount || 20} tests)</strong> để tự động mở khóa Code mẫu C++17 chuẩn!
          </p>
          ${bestSc !== null && bestSc > 0 ? `<div style="margin-top:10px;"><span class="badge badge-PARTIAL mono">Điểm cao nhất hiện tại: ${bestSc.toFixed(2)} / ${prob.points}đ — cố gắng đạt trọn ${prob.points}đ (AC 100%) để mở khóa!</span></div>` : ''}
        </div>`;

    const hasSteps = Array.isArray(prob.stepGuide) && prob.stepGuide.length > 0;
    const stepGuideSectionHtml = hasSteps ? `
      <div class="sec-h">🧭 Lộ trình giải chi tiết từng bước (${prob.stepGuide.length} bước)</div>
      <div class="step-guide-list">
        ${prob.stepGuide.map((st, idx) => {
          const stepNo = st.step || (idx + 1);
          const stepTitle = typeof st === 'string' ? `Bước ${stepNo}` : (st.title || `Bước ${stepNo}`);
          const stepDetail = typeof st === 'string' ? st : (st.detail || st.desc || '');
          const stepComp = typeof st === 'object' && st.complexity ? `<span class="tag-chip mono" style="margin-left:6px;">${cleanBackticks(st.complexity)}</span>` : '';
          return `
            <div class="spoiler-box step-guide-box">
              <button type="button" class="spoiler-btn step-guide-btn" data-rm-spoiler>
                <span class="sg-btn-main"><span class="sg-step-badge">Bước ${stepNo}</span> <span>${escapeHtml(stepTitle)}</span> ${stepComp}</span>
                <span class="spoiler-arrow">▼</span>
              </button>
              <div class="spoiler-body step-guide-body">
                ${cleanBackticks(stepDetail)}
                ${typeof st === 'object' && st.formula ? `<div class="sg-formula-box">${cleanBackticks(st.formula)}</div>` : ''}
              </div>
            </div>`;
        }).join('')}
      </div>` : '';

    host.innerHTML = `
      <div class="callout">
        <div class="callout-title">🧭 Tự luyện tư duy trước khi mở gợi ý!</div>
        <p style="margin:0;font-size:13px;">Bạn có thể mở từng ${hasSteps ? '<strong>Bước hướng dẫn chi tiết</strong> &amp; ' : ''}<strong>Gợi ý Subtask</strong> khi cần định hướng. Riêng <strong>Code mẫu C++17</strong> bị khóa 100% và chỉ tự mở khi bạn nộp đạt <strong>AC 100%</strong> bài này!</p>
      </div>
      ${stepGuideSectionHtml}
      <div class="sec-h">Gợi ý tư duy theo từng Subtask</div>
      ${hintsHtml}
      ${prob.trapNote ? `
        <div class="spoiler-box">
          <button type="button" class="spoiler-btn" data-rm-spoiler>
            <span>⚠ Bẫy thường gặp &amp; Trường hợp biên (Bấm để mở)</span>
            <span class="spoiler-arrow">▼</span>
          </button>
          <div class="spoiler-body">${cleanBackticks(prob.trapNote)}</div>
        </div>` : ''}
      <div class="sec-h">Code mẫu C++17 chuẩn (Full 100% · ${prob.testCount || 20}/${prob.testCount || 20} tests)</div>
      ${codeSectionHtml}`;

    renderMath(host);
    const ensureCloudRoadmapCode = async () => {
      if (prob._cloudCodeCpp) return prob._cloudCodeCpp;
      if (prob.codeCpp) {
        prob._cloudCodeCpp = prob.codeCpp;
        return prob.codeCpp;
      }
      if (!state.user) {
        throw new Error('Vui lòng đăng nhập tài khoản đã đạt AC bài này để tải Code mẫu được bảo vệ trên Firebase.');
      }
      const fetched = await fetchRoadmapSolution(prob.code);
      if (!fetched) {
        throw new Error('Chưa tìm thấy code mẫu trên máy chủ hoặc tài khoản chưa đạt AC được xác nhận trên Firebase.');
      }
      prob._cloudCodeCpp = fetched;
      return fetched;
    };

    host.querySelectorAll('[data-rm-spoiler]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const box = btn.closest('.spoiler-box');
        if (!box) return;
        box.classList.toggle('open');
        if (box.classList.contains('open')) {
          renderMath(box);
          if (btn.dataset.rmCodeSpoiler && codeUnlocked) {
            const cmHost = $('rmSolCodeHost');
            if (cmHost && !cmHost._cm) {
              cmHost.innerHTML = `<div style="padding:14px;font-size:12.5px;color:var(--text-muted);">🔐 Đang xác thực quyền AC &amp; tải Code mẫu C++17 được bảo vệ từ Firebase...</div>`;
              try {
                const solCode = await ensureCloudRoadmapCode();
                cmHost.innerHTML = '';
                const isDark = document.body.classList.contains('dark-theme');
                cmHost._cm = window.CodeMirror(cmHost, {
                  value: solCode,
                  mode: 'text/x-c++src',
                  theme: isDark ? 'dracula' : 'eclipse',
                  readOnly: true,
                  lineNumbers: true,
                  viewportMargin: Infinity,
                });
                requestAnimationFrame(() => cmHost._cm.refresh());
              } catch (err) {
                cmHost.innerHTML = `<div class="err-text" style="padding:12px;">🔒 ${escapeHtml(err?.message || 'Không có quyền đọc code mẫu (Firebase Security Rules).')}</div>`;
              }
            } else if (cmHost && cmHost._cm) {
              requestAnimationFrame(() => cmHost._cm.refresh());
            }
          }
        }
      });
    });

    if (codeUnlocked) {
      $('btnCopyRmSol')?.addEventListener('click', async () => {
        try {
          const solCode = await ensureCloudRoadmapCode();
          navigator.clipboard?.writeText(solCode);
          showToast('📋 Đã sao chép code mẫu C++17', 'ok', 1600);
        } catch (err) {
          showToast('🔒 ' + (err?.message || 'Không thể tải code mẫu'), 'warn', 2600);
        }
      });
      $('btnLoadRmSol')?.addEventListener('click', async () => {
        try {
          const solCode = await ensureCloudRoadmapCode();
          state.cmEditor?.setValue(solCode);
          if (window.innerWidth <= 960) switchMobilePane('code');
          showToast('↗ Đã nạp code mẫu vào trình soạn thảo', 'ok', 1600);
        } catch (err) {
          showToast('🔒 ' + (err?.message || 'Không thể tải code mẫu'), 'warn', 2600);
        }
      });
    }
    return;
  }

  if (!isEditorialUnlockedForUser(prob.code)) {
    const autoHint = state.locks.autoUnlockOnAC
      ? 'Hoặc giải đạt <strong>100% AC</strong> bài này để hệ thống tự động mở khóa!'
      : 'Liên hệ Giáo viên để lấy <strong>Mã mở khóa</strong> hoặc chờ Giáo viên mở khóa trên Firebase.';

    host.innerHTML = `
      <div class="lock-panel">
        <div class="lock-icon">🔒</div>
        <h3>Đáp án &amp; Code Subtask bài ${prob.code} đang bị khóa</h3>
        <p style="font-size:13.2px;color:var(--text-muted);max-width:420px;margin:0 auto;">
          Nội dung đáp án được bảo vệ trực tiếp bởi <strong>Firebase Firestore Security Rules</strong> (không lưu trong mã nguồn tĩnh). ${autoHint}
        </p>
        ${!state.user ? `
          <div style="margin-top:16px;">
            <button id="btnLockLogin" class="btn btn-primary">Đăng nhập để mở khóa</button>
          </div>
        ` : `
          <form id="unlockKeyForm" class="unlock-form">
            <input id="unlockKeyInput" class="input" type="password" minlength="6" placeholder="Nhập mã mở khóa từ giáo viên..." required />
            <button type="submit" id="btnUnlockSubmit" class="btn btn-primary">Mở khóa</button>
          </form>
          <div id="unlockMsg"></div>
        `}
      </div>`;

    if ($('btnLockLogin')) $('btnLockLogin').addEventListener('click', () => openAuthModal('login'));
    if ($('unlockKeyForm')) {
      $('unlockKeyForm').addEventListener('submit', async e => {
        e.preventDefault();
        const btn = $('btnUnlockSubmit');
        const msg = $('unlockMsg');
        btn.disabled = true;
        msg.innerHTML = '<div style="font-size:12.5px;color:var(--text-muted);margin-top:6px;">Đang xác thực mã qua Firebase...</div>';
        try {
          const updated = await unlockAccountWithKey(state.user.uid, $('unlockKeyInput').value);
          state.user = updated;
          msg.innerHTML = '<div class="ok-text" style="margin-top:8px;">🔓 Mở khóa thành công! Đang tải đáp án...</div>';
          setTimeout(() => renderProblemDetailPage(prob.code), 400);
        } catch (err) {
          msg.innerHTML = '<div class="err-text" style="margin-top:8px;">❌ Mã mở khóa không chính xác hoặc bị từ chối bởi Firebase Rules!</div>';
          btn.disabled = false;
        }
      });
    }
    return;
  }

  host.innerHTML = `<div style="text-align:center;padding:24px;color:var(--text-muted);">Đang tải đáp án đã mở khóa từ Firebase Firestore...</div>`;
  try {
    const ed = await fetchProtectedEditorial(prob.code);
    const solsHtml = (ed.subtaskSolutions || []).map((s, si) => `
      <div class="sol-block">
        <div class="sol-block-hdr">
          <span>${cleanBackticks(s.title)}</span>
          <span style="display:inline-flex;gap:6px;align-items:center;">
            <span class="tag-chip mono">${cleanBackticks(s.tag)}</span>
            <button type="button" class="btn btn-sm" data-copy-ed-sol="${si}">📋 Copy</button>
            <button type="button" class="btn btn-sm btn-soft" data-load-ed-sol="${si}">↗ Nạp vào Editor</button>
          </span>
        </div>
        <div style="padding:8px 12px;font-size:inherit;border-bottom:1px solid var(--border);">${cleanBackticks(s.explainHtml)}</div>
        <div class="cm-readonly-wrap cm-editorial-snippet"><div class="cm-readonly-host" data-ed-code="${si}"></div></div>
      </div>`).join('');

    host.innerHTML = `
      <div class="callout" style="border-left-color:var(--success);background:var(--success-bg);">
        <div class="callout-title" style="color:var(--success);margin-bottom:0;">🔓 Đáp án đã được mở khóa (${isAdmin() ? 'Quyền Admin' : 'Hợp lệ · Đã cache phiên làm việc'})</div>
      </div>
      <div class="sec-h">Phân tích &amp; Cơ sở toán học</div>
      ${cleanBackticks(ed.analysisHtml)}
      <div class="callout">
        <div class="callout-title">${cleanBackticks(ed.mathBoxTitle)}</div>
        ${cleanBackticks(ed.mathBoxHtml)}
      </div>
      <div class="sec-h">Hướng dẫn &amp; Code C++17 từng Subtask</div>
      ${solsHtml}
      <div class="callout warn">
        <div class="callout-title">⚠ ${cleanBackticks(ed.trapTitle)}</div>
        ${cleanBackticks(ed.trapHtml)}
      </div>`;

    renderMath(host);
    const isDark = document.body.classList.contains('dark-theme');
    host.querySelectorAll('[data-ed-code]').forEach(el => {
      const si = Number(el.dataset.edCode);
      // CRITICAL: viewportMargin: Infinity renders 100% of lines cleanly with height: auto!
      const cm = window.CodeMirror(el, {
        value: ed.subtaskSolutions[si].code,
        mode: 'text/x-c++src',
        theme: isDark ? 'dracula' : 'eclipse',
        readOnly: true,
        lineNumbers: true,
        viewportMargin: Infinity,
      });
      el._cm = cm;
      requestAnimationFrame(() => cm.refresh());
      setTimeout(() => cm.refresh(), 80);
    });
    host.querySelectorAll('[data-copy-ed-sol]').forEach(btn => {
      btn.addEventListener('click', () => {
        const si = Number(btn.dataset.copyEdSol);
        navigator.clipboard?.writeText(ed.subtaskSolutions[si].code || '');
        showToast('📋 Đã sao chép code mẫu Subtask', 'ok', 1600);
      });
    });
    host.querySelectorAll('[data-load-ed-sol]').forEach(btn => {
      btn.addEventListener('click', () => {
        const si = Number(btn.dataset.loadEdSol);
        state.cmEditor?.setValue(ed.subtaskSolutions[si].code);
        if (window.innerWidth <= 960) switchMobilePane('code');
        showToast('↗ Đã nạp code mẫu vào trình soạn thảo', 'ok', 1600);
      });
    });
  } catch (err) {
    host.innerHTML = `<div class="callout warn"><div class="callout-title">Không thể tải đáp án từ Firebase</div><p style="margin:0;">${escapeHtml(err.message)}</p></div>`;
  }
}

async function renderProblemSubsTab(prob, forceRefresh = false) {
  const host = $('ptab-mysubs');
  if (!host) return;
  host.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:18px;">Đang tải lịch sử nộp bài ${prob.code}...</p>`;

  try {
    let list = !forceRefresh ? state.problemSubsCache.get(prob.code) : null;
    if (!list) {
      list = await fetchProblemSubmissions(prob.code, SUBMISSIONS_PAGE_SIZE).catch(() => []);
      state.problemSubsCache.set(prob.code, list);
    }
    const localList = prob.isRoadmap && Array.isArray(state.roadmapSubs[prob.code]) ? state.roadmapSubs[prob.code] : [];
    const cloudIds = new Set(list.map(x => x.id));
    const localOnly = localList.filter(x => !cloudIds.has(x.id));

    if (!list.length && !localOnly.length) {
      host.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:20px;">Chưa có bài nộp nào cho bài ${prob.code}. Hãy viết code và bấm <strong>🚀 Nộp bài (${prob.testCount || 20} tests)</strong>!</p>`;
      return;
    }

    const cloudRows = list.map(s => {
      const canView = isAdmin() || (state.user && s.uid === state.user.uid);
      const sm = parseSubmissionScoreMode(s.scoreMode);
      return `
        <tr>
          <td>
            <a href="#/profile/${encodeURIComponent(s.username)}" style="font-weight:700;color:var(--text-strong);text-decoration:none;">${escapeHtml(s.username)}</a>
            <div style="font-size:11px;color:var(--text-muted);">${new Date(s.createdAt).toLocaleString('vi-VN')}</div>
          </td>
          <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
          <td class="tc mono">
            <strong>${Number(s.earnedPoints).toFixed(2)}/${Number(s.maxPoints).toFixed(2)}</strong>
            ${sm.multiplier > 1 ? `<span class="cm-mult-pill ${sm.mode.badgeCls}">×${sm.multiplier}</span>` : ''}
          </td>
          <td class="tc mono" style="font-size:11.5px;">${formatSolveDuration(sm.solveSec)}</td>
          <td class="tc mono">${s.acTests}/${s.totalTests}</td>
          <td class="tc">${canView ? `<button type="button" class="btn btn-sm btn-soft" data-open-prob-sub="${escapeHtml(s.id)}">Xem</button>` : '—'}</td>
        </tr>`;
    }).join('');

    const localRows = localOnly.map((s, i) => `
      <tr>
        <td><strong>Khách (Cục bộ)</strong><div style="font-size:11px;color:var(--text-muted);">${new Date(s.createdAt).toLocaleString('vi-VN')}</div></td>
        <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
        <td class="tc mono"><strong>${Number(s.earnedPoints).toFixed(2)}/${Number(s.maxPoints).toFixed(2)}</strong></td>
        <td class="tc mono" style="font-size:11.5px;">${formatSolveDuration(s.solveDurationSec || 0)}</td>
        <td class="tc mono">${s.acTests}/${s.totalTests}</td>
        <td class="tc"><button type="button" class="btn btn-sm btn-soft" data-open-rm-sub="${i}">Xem</button></td>
      </tr>`).join('');

    const myViewableSubs = list.filter(s => isAdmin() || (state.user && s.uid === state.user.uid));

    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
        <span style="font-size:12px;color:var(--text-muted);">Hiển thị ${list.length} lượt trực tuyến (RTDB)${localOnly.length ? ` + ${localOnly.length} lượt cục bộ` : ''}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${myViewableSubs.length >= 2 ? `<button type="button" id="btnCompareLastTwoSubs" class="btn btn-sm btn-soft" title="So sánh Diff code giữa 2 lần nộp gần nhất của bạn">🔀 So sánh 2 lần nộp gần nhất</button>` : ''}
          <button type="button" id="btnRefreshProbSubs" class="btn btn-sm">↻ Tải lại</button>
        </div>
      </div>
      <div class="table-scroll-wrap">
        <table class="oj-table">
          <thead><tr><th>Thí sinh</th><th class="tc">Kết quả</th><th class="tc">Điểm · Hệ số</th><th class="tc">⏱ Làm</th><th class="tc">Tests</th><th class="tc">Code</th></tr></thead>
          <tbody>${cloudRows}${localRows}</tbody>
        </table>
      </div>`;

    $('btnCompareLastTwoSubs')?.addEventListener('click', async () => {
      const a = myViewableSubs[1];
      const b = myViewableSubs[0];
      if (!a || !b) return;
      $('subDetailTitle').innerHTML = `🔀 So sánh Diff: <span class="mono">${escapeHtml(a.id)}</span> (${a.verdict}) ↔ <span class="mono">${escapeHtml(b.id)}</span> (${b.verdict})`;
      $('subDetailBody').innerHTML = '<p style="color:var(--text-muted);padding:12px 0;">⏳ Đang tải 2 mã nguồn để so sánh...</p>';
      $('subDetailModal').classList.add('open');
      try {
        const [pA, pB] = await Promise.all([fetchPrivateSubmissionCode(a.id), fetchPrivateSubmissionCode(b.id)]);
        const linesA = String(pA?.code || '').split('\n');
        const linesB = String(pB?.code || '').split('\n');
        const maxLen = Math.max(linesA.length, linesB.length);
        const rowsDiff = [];
        for (let i = 0; i < maxLen; i++) {
          const la = linesA[i] ?? '';
          const lb = linesB[i] ?? '';
          const same = la === lb;
          rowsDiff.push(`
            <tr class="${same ? '' : 'diff-changed-row'}">
              <td class="mono diff-ln">${i + 1}</td>
              <td class="mono diff-code ${same ? '' : 'diff-old'}">${escapeHtml(la)}</td>
              <td class="mono diff-ln">${i + 1}</td>
              <td class="mono diff-code ${same ? '' : 'diff-new'}">${escapeHtml(lb)}</td>
            </tr>`);
        }
        $('subDetailBody').innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;font-size:12.5px;">
            <span><strong>Lần cũ (${a.verdict} · ${Number(a.earnedPoints).toFixed(1)}đ):</strong> ${new Date(a.createdAt).toLocaleString('vi-VN')}</span>
            <span><strong>Lần mới (${b.verdict} · ${Number(b.earnedPoints).toFixed(1)}đ):</strong> ${new Date(b.createdAt).toLocaleString('vi-VN')}</span>
          </div>
          <div class="table-scroll-wrap" style="max-height:62vh;overflow:auto;">
            <table class="oj-table diff-compare-table">
              <thead><tr><th style="width:36px;">#</th><th>Mã nguồn cũ (${escapeHtml(a.verdict)})</th><th style="width:36px;">#</th><th>Mã nguồn mới (${escapeHtml(b.verdict)})</th></tr></thead>
              <tbody>${rowsDiff.join('')}</tbody>
            </table>
          </div>`;
      } catch (e) {
        $('subDetailBody').innerHTML = `<p class="err-text">Không tải được mã nguồn để so sánh: ${escapeHtml(e.message)}</p>`;
      }
    });

    $('btnRefreshProbSubs')?.addEventListener('click', () => renderProblemSubsTab(prob, true));
    host.querySelectorAll('[data-open-prob-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        const subMeta = list.find(x => x.id === btn.dataset.openProbSub);
        if (subMeta) openSubmissionDetailModal(subMeta);
      });
    });
    host.querySelectorAll('[data-open-rm-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = localOnly[Number(btn.dataset.openRmSub)];
        if (!sub) return;
        const modal = $('subDetailModal');
        $('subDetailTitle').textContent = `Bài nộp ${sub.probCode} · ${sub.verdict} (${Number(sub.earnedPoints).toFixed(2)}/${Number(sub.maxPoints).toFixed(2)}đ)`;
        $('subDetailBody').innerHTML = `
          <div class="cm-readonly-wrap cm-modal-scroll" style="margin-bottom:12px;"><div id="modalCmHost"></div></div>
          ${buildVerdictBreakdownHtml(sub.problem, sub)}`;
        modal.classList.add('open');
        const isDark = document.body.classList.contains('dark-theme');
        state.modalCm = window.CodeMirror($('modalCmHost'), {
          value: sub.code || '',
          mode: 'text/x-c++src',
          theme: isDark ? 'dracula' : 'eclipse',
          readOnly: true,
          lineNumbers: true,
        });
        requestAnimationFrame(() => state.modalCm?.refresh());
      });
    });
  } catch (err) {
    host.innerHTML = `<p class="err-text">Không tải được lịch sử nộp bài: ${escapeHtml(err.message)}</p>`;
  }
}

// --------------------- C++17 Execution Engines (Local & Cloud Godbolt) ---------------------
function stripFreopen(code) {
  return String(code).replace(/^\s*freopen\s*\([^;]*\);\s*$/gm, '// [Cloud Mode] freopen disabled');
}

function cleanCompilerLog(raw, probCode = 'main') {
  const disp = probCode ? getProbDisplayCode(probCode) : '';
  const fileLabel = disp ? `${disp}.cpp` : 'main.cpp';
  let out = String(raw || '')
    // Strip all ANSI / VT100 escape sequences (e.g. \x1b[01;31m, \x1b[K, \x1b[m)
    .replace(/\x1B(?:\[[0-?]*[ -/]*[@-~]|\][^\x07\x1B]*(?:\x07|\x1B\\)|[@-Z\\-_])/g, '')
    .replace(/\x1B/g, '')
    .replace(/\r\n?/g, '\n')
    // Replace Godbolt "<source>" and local temp paths with clean Dev-C++ style filename
    .replace(/<source>/g, fileLabel)
    .replace(/[A-Za-z]:\\[^\n:]*?\\([A-Za-z0-9_]+\.cpp)/g, '$1')
    .replace(/\/tmp\/[^\n:]*?\/([A-Za-z0-9_]+\.cpp)/g, '$1')
    .trim();
  if (probCode && disp && disp !== probCode) {
    out = out.split(`${probCode}.cpp`).join(fileLabel);
  }
  return out;
}

function formatCompileLogHtml(raw, probCode = 'main') {
  const clean = cleanCompilerLog(raw, probCode) || 'Compilation Error';
  return clean.split('\n').map(line => {
    const esc = escapeHtml(line);
    // Highlight Dev-C++ / GCC diagnostic parts cleanly
    if (/^\s*\d*\s*\|.*$/.test(line) && /[\^~]/.test(line) && !/[A-Za-z0-9_]\s*\(/.test(line)) {
      return esc.replace(/(\^~*|~+)/g, '<span class="ce-caret">$1</span>');
    }
    let out = esc.replace(
      /^([A-Za-z0-9_.-]+\.(?:cpp|cc|cxx|h)):(\d+):(\d+):/,
      '<button type="button" class="ce-loc" data-jump-line="$2" data-jump-ch="$3" title="Nhảy đến dòng $2">$1:$2:$3:</button>'
    );
    out = out
      .replace(/\b(fatal error|error):/g, '<span class="ce-err">$1:</span>')
      .replace(/\b(warning):/g, '<span class="ce-warn">$1:</span>')
      .replace(/\b(note):/g, '<span class="ce-note">$1:</span>');
    return out;
  }).join('\n');
}

async function runGodboltCpp17(code, stdinText, probCode = 'main', cppStd = null) {
  const stdMeta = getCppStdMeta(cppStd || state.cppStd);
  const t0 = safePerfNow();
  const res = await safeFetch('https://godbolt.org/api/compiler/g142/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      source: stripFreopen(code),
      options: {
        userArguments: `${stdMeta.flag} -O2 -fdiagnostics-color=never`,
        compilerOptions: { executorRequest: true },
        filters: { execute: true },
        executeParameters: { args: '', stdin: stdinText || '' },
      },
    }),
  });
  const wallMs = Math.round(safePerfNow() - t0);
  const brand = verifyGodboltResponseBrand(res);
  if (!brand.ok) {
    const tamperErr = new Error(brand.reason);
    tamperErr.isTamper = true;
    tamperErr.tamperReason = brand.reason;
    throw tamperErr;
  }
  if (!res.ok) throw new Error('Cloud GCC API trả về HTTP ' + res.status);
  const d = await readVerifiedJson(res);
  if (d.buildResult && d.buildResult.code !== 0) {
    const errText = [...(d.buildResult.stderr || []), ...(d.buildResult.stdout || [])].map(x => x.text).join('\n');
    return { status: 'CE', compileLog: cleanCompilerLog(errText, probCode) || 'Compilation Error', output: '', timeMs: 0, wallMs };
  }
  if (d.timedOut) {
    return { status: 'TLE', detail: 'Time Limit Exceeded (Cloud GCC)', output: '', timeMs: d.execTime || 1000, wallMs };
  }
  const stdout = (d.stdout || []).map(x => x.text).join('\n');
  const stderr = cleanCompilerLog((d.stderr || []).map(x => x.text).join('\n'), probCode);
  if (d.code !== 0) {
    return { status: 'RTE', detail: `Runtime Error (exit code ${d.code})`, output: stdout, stderr, timeMs: d.execTime || 0, wallMs };
  }
  return { status: 'OK', detail: '', output: stdout, stderr, timeMs: d.execTime || 0, wallMs };
}

function compareTokens(expected, actual) {
  const e = String(expected || '').trim().split(/\s+/).filter(Boolean);
  const a = String(actual || '').trim().split(/\s+/).filter(Boolean);
  if (e.length !== a.length) return { ok: false, detail: `Lệch số token (kỳ vọng ${e.length}, nhận ${a.length})` };
  for (let i = 0; i < e.length; ++i) {
    if (e[i] !== a[i]) return { ok: false, detail: `Sai token #${i + 1}: kỳ vọng '${e[i].slice(0, 28)}', nhận '${a[i].slice(0, 28)}'` };
  }
  return { ok: true, detail: 'Chính xác' };
}

async function runSingleCppExec(code, customInput, probCode = 'main', cppStd = null) {
  const fileCode = getProbDisplayCode(probCode) || probCode;
  const activeStd = getCppStdMeta(cppStd || state.cppStd).id;
  if (state.engineMode === 'local') {
    const res = await fetch(`${state.apiBase}/api/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ probCode, fileCode, code, customInput, cppStd: activeStd }),
    });
    return await res.json();
  }
  return await runGodboltCpp17(code, customInput, fileCode, activeStd);
}

async function handleRunSample(prob) {
  if (state.realExam.active && state.realExam.lockedByViolation) return;
  const code = state.cmEditor?.getValue() || '';
  const customInput = $('customInTa')?.value || '';
  if (!code.trim()) return;
  state.behaviorTracker?.markRunTest();
  touchRecentWork(prob.code, { edited: true });

  if (state.consoleCollapsed) setConsoleCollapsed(false);
  if (window.innerWidth <= 960 && !state.ideFullscreen) switchMobilePane('console');
  switchConsoleTab('custom');
  const stdLbl = getCppStdMeta(state.cppStd).label;
  $('btnRunCode').disabled = true;
  $('runTimeBadge').textContent = `Đang chạy (${stdLbl})...`;
  $('customOutPre').textContent = `Đang biên dịch & thực thi ${stdLbl}...`;
  if ($('sampleDiffHost')) $('sampleDiffHost').innerHTML = '';

  try {
    const r = await runSingleCppExec(code, customInput, prob.code);

    if (r.status === 'CE') {
      $('runTimeBadge').textContent = 'CE';
      $('customOutPre').textContent = cleanCompilerLog(r.compileLog, prob.code) || 'Compilation Error';
    } else {
      $('runTimeBadge').textContent = `${r.status} · ${r.timeMs} ms`;
      let txt = r.output || '(Không có dữ liệu xuất ra)';
      if (r.detail) txt = `[${r.status}] ${r.detail}\n\n` + txt;
      const cleanErr = cleanCompilerLog(r.stderr, prob.code);
      if (cleanErr) txt += `\n\n--- stderr ---\n${cleanErr}`;
      $('customOutPre').textContent = txt;

      // Auto-compare with official sample OR saved custom test with expected output!
      if (r.status === 'OK' && $('sampleDiffHost')) {
        const matchIdx = (prob.samples || []).findIndex(s => String(s.inp || '').trim() === customInput.trim());
        if (matchIdx >= 0) {
          const diff = buildSampleDiffHtml(prob.samples[matchIdx].out, r.output || '', escapeHtml);
          $('sampleDiffHost').innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);margin-bottom:4px;">Tự động đối chiếu với <strong>Ví dụ ${matchIdx + 1}</strong>:</div>${diff.html}`;
        } else {
          const ctMatch = getSavedCustomTests(prob.code).find(t => t.expected && String(t.inp || '').trim() === customInput.trim());
          if (ctMatch) {
            const diff = buildSampleDiffHtml(ctMatch.expected, r.output || '', escapeHtml);
            $('sampleDiffHost').innerHTML = `<div style="font-size:11.5px;color:var(--text-muted);margin-bottom:4px;">Tự động đối chiếu với test cá nhân <strong>${escapeHtml(ctMatch.name)}</strong>:</div>${diff.html}`;
          }
        }
      }
    }
  } catch (err) {
    $('runTimeBadge').textContent = 'Lỗi';
    $('customOutPre').textContent = err.message;
  } finally {
    $('btnRunCode').disabled = false;
  }
}

async function handleRunAllSamples(prob) {
  if (state.realExam.active && state.realExam.lockedByViolation) return;
  const code = state.cmEditor?.getValue() || '';
  if (!code.trim()) return;
  const officialCases = (prob.samples || []).map((s, i) => ({ label: `Ví dụ ${i + 1}`, inp: s.inp, out: s.out }));
  const customCases = getSavedCustomTests(prob.code)
    .filter(t => t.expected)
    .map(t => ({ label: `Test cá nhân: ${t.name}`, inp: t.inp, out: t.expected }));
  const allCases = [...officialCases, ...customCases];
  if (!allCases.length) {
    showToast('Bài này chưa có ví dụ mẫu để chạy thử.', 'warn', 1800);
    return;
  }
  state.behaviorTracker?.markRunTest();

  if (state.consoleCollapsed) setConsoleCollapsed(false);
  if (window.innerWidth <= 960 && !state.ideFullscreen) switchMobilePane('console');
  switchConsoleTab('custom');

  const btn = $('btnRunAllSamples');
  const diffHost = $('sampleDiffHost');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang chạy...'; }
  if (diffHost) diffHost.innerHTML = `<div style="padding:10px;text-align:center;color:var(--primary);font-weight:600;">⚡ Đang biên dịch &amp; chạy ${allCases.length} bộ test mẫu...</div>`;

  try {
    const results = [];
    for (let i = 0; i < allCases.length; i++) {
      const s = allCases[i];
      const r = await runSingleCppExec(code, s.inp, prob.code);
      results.push({ idx: i, sample: s, res: r });
      if (r.status === 'CE') break;
    }

    if (results[0]?.res?.status === 'CE') {
      $('runTimeBadge').textContent = 'CE';
      $('customOutPre').textContent = cleanCompilerLog(results[0].res.compileLog, prob.code) || 'Compilation Error';
      if (diffHost) diffHost.innerHTML = `<div class="diff-fail-box"><div class="diff-fail-hdr">❌ Lỗi biên dịch (CE) — xem chi tiết ở khung Output phía trên</div></div>`;
      return;
    }

    let passCount = 0;
    const cardsHtml = results.map(({ sample, res }) => {
      if (res.status !== 'OK') {
        return `
          <div class="sample-run-card fail">
            <div class="sample-run-hdr">
              <strong>${escapeHtml(sample.label)}</strong>
              <span class="badge badge-${res.status}">${res.status} · ${res.timeMs || 0}ms</span>
            </div>
            <div style="font-size:12px;color:var(--danger);">${escapeHtml(res.detail || 'Lỗi thực thi')}</div>
          </div>`;
      }
      const diff = buildSampleDiffHtml(sample.out, res.output || '', escapeHtml);
      if (diff.ok) passCount++;
      return `
        <div class="sample-run-card ${diff.ok ? 'pass' : 'fail'}">
          <div class="sample-run-hdr">
            <strong>${escapeHtml(sample.label)}</strong>
            <span class="badge ${diff.ok ? 'badge-AC' : 'badge-WA'}">${diff.ok ? '✓ PASS' : '✖ WA'} · ${res.timeMs || 0}ms</span>
          </div>
          ${diff.html}
        </div>`;
    }).join('');

    $('runTimeBadge').textContent = `${passCount}/${allCases.length} PASS`;
    if (results.length) $('customOutPre').textContent = results[0].res.output || '(rỗng)';
    if (diffHost) {
      diffHost.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:12.5px;color:${passCount === allCases.length ? 'var(--success)' : 'var(--danger)'};">
            ⚡ Kết quả Chạy thử toàn bộ Ví dụ${customCases.length ? ' (+ Test cá nhân)' : ''}: ${passCount}/${allCases.length} khớp đáp án
          </strong>
        </div>
        <div class="sample-run-list">${cardsHtml}</div>`;
    }
  } catch (err) {
    if (diffHost) diffHost.innerHTML = `<div class="err-text">Lỗi chạy ví dụ: ${escapeHtml(err.message)}</div>`;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '⚡ VD'; }
  }
}

async function runJudge20TestsCore(exam, prob, code, { scoreMode = 'test', strictFileIO = false, studentName = 'student', cppStd = null, aiAuditReport = null, onProgress = null } = {}) {
  const isRoadmap = !!prob.isRoadmap;
  const activeStd = getCppStdMeta(cppStd || state.cppStd).id;
  if (state.engineMode === 'local') {
    const endpoint = isRoadmap ? `${state.apiBase}/api/submit-suite` : `${state.apiBase}/api/submit`;
    const res = await safeFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ examId: exam.id, probCode: prob.code, fileCode: getProbDisplayCode(prob), studentName, code, scoreMode, strictFileIO, cppStd: activeStd, aiAudit: aiAuditReport }),
    });
    const record = await readVerifiedJson(res);
    if (!res.ok) throw new Error(record.error || 'Lỗi chấm bài Local');
    return record;
  }

  let suite;
  if (isRoadmap) {
    suite = await fetchRoadmapTestSuite(prob);
  } else {
    const suiteRes = await safeFetch(`./data/cloud_tests/${prob.code}.json`);
    if (!suiteRes.ok) throw new Error(`Không tải được bộ test ${prob.code} (HTTP ${suiteRes.status})`);
    suite = await readVerifiedJson(suiteRes);
  }
  const results = new Array(suite.tests.length);
  let done = 0;
  let ceLog = '';

  const firstRun = await runGodboltCpp17(code, suite.tests[0].inp, prob.code, activeStd);
  if (firstRun.status === 'CE') {
    ceLog = firstRun.compileLog;
  } else {
    const evalOne = (t, r) => {
      let verdict = r.status;
      let detail = r.detail || '';
      if (r.status === 'OK') {
        const cmp = compareTokens(t.out, r.output);
        verdict = cmp.ok ? 'AC' : 'WA';
        detail = cmp.detail;
      }
      return { name: t.name, verdict, cpuMs: r.timeMs || 0, wallMs: r.timeMs || 0, peakMB: 0, detail };
    };
    results[0] = evalOne(suite.tests[0], firstRun);
    done = 1;
    if (typeof onProgress === 'function') onProgress(done, suite.tests.length);

    let nextIdx = 1;
    const worker = async () => {
      while (nextIdx < suite.tests.length) {
        const idx = nextIdx++;
        const t = suite.tests[idx];
        const r = await runGodboltCpp17(code, t.inp, prob.code, activeStd);
        results[idx] = evalOne(t, r);
        done++;
        if (typeof onProgress === 'function') onProgress(done, suite.tests.length);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  }

  let earnedTotal = 0;
  let acTotal = 0;
  let maxCpu = 0;
  const foundNonAc = new Set();
  const subtaskResults = suite.subtasks.map(sd => {
    const stTests = [];
    let stAc = 0;
    suite.tests.forEach((t, ti) => {
      if (t.sub === sd.prefix) {
        const tr = ceLog ? { name: t.name, verdict: 'CE', cpuMs: 0, wallMs: 0, peakMB: 0, detail: 'CE' } : results[ti];
        stTests.push(tr);
        if (tr.verdict === 'AC') { stAc++; acTotal++; }
        else foundNonAc.add(tr.verdict);
        if (tr.cpuMs > maxCpu) maxCpu = tr.cpuMs;
      }
    });
    let stPts = 0;
    if (!ceLog && stTests.length > 0) {
      stPts = scoreMode === 'subtask'
        ? (stAc === stTests.length ? sd.points : 0)
        : Number((sd.points * (stAc / stTests.length)).toFixed(2));
    }
    earnedTotal += stPts;
    return { name: sd.name, maxPoints: sd.points, earnedPoints: stPts, acCount: stAc, totalCount: stTests.length, tests: stTests };
  });

  let overall = ceLog ? 'CE' : 'AC';
  let failVerdict = '';
  if (!ceLog) {
    for (const p of ['RTE', 'MLE', 'TLE', 'WA', 'NO_OUT']) {
      if (foundNonAc.has(p)) { failVerdict = p; break; }
    }
    if (acTotal === suite.tests.length && suite.tests.length > 0) {
      overall = 'AC';
      earnedTotal = Number(suite.maxPoints);
    } else if (earnedTotal > 0) {
      overall = 'PARTIAL';
    } else if (failVerdict) {
      overall = failVerdict;
    }
  }
  const finalEarned = Math.min(Number(suite.maxPoints), Number(earnedTotal.toFixed(2)));

  return {
    id: generateSubId(),
    timestamp: new Date().toISOString(),
    studentName,
    examId: exam.id,
    probCode: prob.code,
    scoreMode,
    earnedPoints: finalEarned,
    maxPoints: suite.maxPoints,
    verdict: overall,
    acTests: acTotal,
    totalTests: suite.tests.length,
    maxCpuMs: maxCpu,
    maxMemMB: 0,
    code,
    problem: {
      code: prob.code,
      title: prob.name,
      status: ceLog ? 'CE' : 'OK',
      failVerdict,
      earnedPoints: finalEarned,
      maxPoints: suite.maxPoints,
      compileLog: ceLog,
      subtasks: subtaskResults,
    },
  };
}

async function handleSubmit20Tests(exam, prob) {
  if (state.realExam.active && state.realExam.lockedByViolation) return;
  // AUTHENTIC OLYMPIAD REAL EXAM RULE: NEVER run the 20 hidden judge tests during Real Exam!
  // Save code into the exam submission packet; ALL 20 tests are graded ONLY when finishing the exam!
  if (state.realExam.active) {
    saveRealExamSubmissionPacket(prob);
    return;
  }
  if (!state.user || !state.user.uid) {
    const tc = prob.testCount || 20;
    showToast(`🔒 Vui lòng đăng nhập để nộp bài chấm ${tc} test, lưu điểm và xếp hạng!`, 'warn', 3200);
    openAuthModal('login');
    const authMsg = $('authMessage');
    if (authMsg) {
      authMsg.innerHTML = `<div class="err-text">🔒 Bạn phải đăng nhập (hoặc đăng ký nhanh) mới được nộp bài chấm ${tc} test để hệ thống tính điểm và xếp hạng!</div>`;
    }
    return;
  }
  const code = state.cmEditor?.getValue() || '';
  if (!code.trim()) return;
  const scoreMode = $('scoreModeSel')?.value || 'test';
  state.scoreMode = scoreMode;
  const strictFileIO = $('strictFileIoChk')?.checked || false;
  const studentName = state.user.username;

  // Silent Non-Blocking Anti-AI Analysis v3 (Admin automatically exempt = 0%!) + Solve Timer & Multiplier!
  const behaviorSnap = state.behaviorTracker ? state.behaviorTracker.getSnapshot(code) : null;
  const aiAuditReport = isAdmin()
    ? createAdminExemptAiAudit(code, '👑 Bài nộp của Quản trị viên / Giáo viên (Miễn kiểm AI · 0%)')
    : analyzeSubmissionForAI(code, behaviorSnap, {
        isAdmin: false,
        referenceCode: prob._cloudCodeCpp || prob.codeCpp || null,
      });
  const activeContestMeta = getActiveContestMultiplierForProblem(prob.code);
  const solveDurationSec = Math.max(
    Number(state.practiceWatch.probCode === prob.code ? state.practiceWatch.elapsedSec : 0),
    Number(behaviorSnap?.totalElapsedSec || 0),
    1
  );
  const packedScoreMode = encodeSubmissionScoreMode({
    baseMode: scoreMode,
    multiplier: activeContestMeta.multiplier,
    solveSec: solveDurationSec,
  });
  const prevTierBeforeSubmit = getCompetitiveTier(getMyTotalStats().totalPoints, getMyTotalStats().solvedCount);
  const envScanPre = scanUserscriptEnvironment();
  const judgeStartMs = safePerfNow();

  const testCount = prob.testCount || 20;
  const isRoadmap = !!prob.isRoadmap;
  if (state.consoleCollapsed) setConsoleCollapsed(false);
  if (window.innerWidth <= 960 && !state.ideFullscreen) switchMobilePane('console');
  switchConsoleTab('verdict');
  const btn = $('btnSubmitCode');
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Đang chấm...`;
  syncCurrentUserPresence({ state: 'submitting', probCode: prob.code, probName: prob.name || '', activity: `Đang nộp ${prob.code}...` });
  const stdLbl = getCppStdMeta(state.cppStd).label;
  $('ctab-verdict').innerHTML = `
    <div style="text-align:center;padding:20px;">
      <div style="font-weight:700;color:var(--primary);margin-bottom:8px;" id="judgeProgressText">
        Đang biên dịch ${stdLbl} và chấm ${testCount} bộ test (${scoreMode === 'test' ? 'Tỷ lệ từng test' : 'Subtask OI'}) cho bài ${prob.code}...
      </div>
      <div class="progress-bar" style="max-width:360px;margin:0 auto;height:8px;">
        <div id="judgeProgressFill" class="progress-fill" style="width:12%;background:var(--primary);"></div>
      </div>
    </div>`;

  const triggerHardTamperBlock = (reasonsList, detailText = '') => {
    const summary = reasonsList.map(r => r.label || String(r)).filter(Boolean).join(' · ') || 'Phát hiện can thiệp trình duyệt / Tampermonkey';
    const signals = reasonsList.map((r, idx) => ({
      id: r.id || `tamper_${idx}`,
      category: 'tamper',
      severity: 'critical',
      weight: 100,
      label: String(r.label || r).slice(0, 120),
      detail: String(r.detail || detailText || 'Hệ thống Anti-Tamper đã từ chối ghi điểm giả mạo.').slice(0, 180),
      evidence: `Engine: ${state.engineMode} · CodeLen: ${code.trim().length}`,
    }));
    recordTamperAlert(state.user, {
      probCode: prob.code,
      examId: isRoadmap ? (prob.chapterId || exam.id) : exam.id,
      verdict: 'WA',
      maxPoints: prob.points || 20,
      codeLines: code.split('\n').filter(l => l.trim()).length,
      summary,
      detail: detailText,
      signals,
      telemetry: { tamperBlocked: true, engine: state.engineMode, codeLen: code.trim().length },
    }).catch(() => {});

    $('ctab-verdict').innerHTML = `
      <div class="callout danger" style="margin:8px 0;">
        <div class="callout-title">🛡 Đã chặn lượt chấm không hợp lệ (Anti-Tamper Shield)</div>
        <div style="font-size:13px;line-height:1.55;">
          Hệ thống phát hiện dấu hiệu can thiệp trình duyệt (Tampermonkey / giả lập <code class="inline">fetch</code> / mã nguồn không hợp lệ):<br/>
          <strong>${escapeHtml(summary)}</strong><br/>
          Lượt chấm này <strong>không được ghi nhận điểm lên BXH</strong> và đã gửi cảnh báo tới Giáo viên. Nếu bạn dùng tiện ích trình duyệt, hãy tắt Tampermonkey cho trang này và tải lại (F5).
        </div>
      </div>`;
    btn.disabled = false;
    updateSubmitButtonAuthUI();
    syncCurrentUserPresence();
  };

  try {
    if (envScanPre.hardTamper) {
      triggerHardTamperBlock(envScanPre.hardFlags, 'Hàm mạng gốc của trình duyệt đã bị ghi đè trước khi nộp bài.');
      return;
    }

    const record = await runJudge20TestsCore(exam, prob, code, {
      scoreMode,
      strictFileIO,
      studentName,
      cppStd: state.cppStd,
      aiAuditReport,
      onProgress: (done, total) => {
        if ($('judgeProgressText')) $('judgeProgressText').textContent = `Đang chấm Cloud ${stdLbl}: ${done} / ${total} tests...`;
        if ($('judgeProgressFill')) $('judgeProgressFill').style.width = `${Math.round((done / total) * 100)}%`;
      },
    });

    // ---- POST-JUDGE INTEGRITY VERIFICATION (Blocks Tampermonkey fake-AC & flags timer bots!) ----
    const judgeWallMs = Math.round(safePerfNow() - judgeStartMs);
    const isCloudJudge = state.engineMode !== 'local';
    const envScanPost = scanUserscriptEnvironment();
    const codeCheck = await validateCppCodeForVerdict(code, record.verdict, record.earnedPoints, record.maxPoints, prob);
    const cadenceCheck = recordSubmitCadenceAndCheckBot(prob.code, record.verdict, judgeWallMs, isCloudJudge);

    const hardReasons = [
      ...envScanPost.hardFlags,
      ...codeCheck.hardFlags,
      ...cadenceCheck.hardFlags,
    ];

    // Run randomized C++17 Compiler Canary on Cloud Judge whenever points are earned!
    if (!hardReasons.length && isCloudJudge && (record.verdict === 'AC' || Number(record.earnedPoints || 0) > 0)) {
      const canary = await runGodboltCanaryCheck();
      if (canary.tamper) {
        hardReasons.push({
          id: 'godbolt_canary_fail',
          label: canary.reason,
          detail: 'Kiểm tra xác thực biên dịch ngẫu nhiên C++17 thất bại.',
        });
      }
    }

    if (hardReasons.length > 0) {
      triggerHardTamperBlock(hardReasons, 'Không vượt qua lớp xác thực Anti-Tamper sau khi chấm.');
      return;
    }

    // Merge soft security flags (Userscript globals, rapid bot cadence, exact ref digest) into Admin-only audit
    const softSecurityFlags = [
      ...envScanPre.softFlags,
      ...envScanPost.softFlags,
      ...codeCheck.softFlags,
      ...cadenceCheck.softFlags,
    ];
    if (softSecurityFlags.length > 0 && aiAuditReport && !isAdmin()) {
      const seenIds = new Set();
      const extraSignals = [];
      let boost = 0;
      for (const sf of softSecurityFlags) {
        if (seenIds.has(sf.id)) continue;
        seenIds.add(sf.id);
        const w = sf.id === 'metronomic_timer_loop' || sf.id === 'rapid_ac_burst_75s' || sf.id === 'exact_ref_solution_digest' ? 45 : 25;
        boost += w;
        extraSignals.push({
          id: sf.id,
          category: 'tamper',
          severity: w >= 40 ? 'critical' : 'high',
          weight: w,
          label: `🛡 ${sf.label}`,
          detail: sf.detail,
          evidence: `Wall: ${judgeWallMs}ms · Engine: ${isCloudJudge ? 'cloud' : 'local'}`,
        });
      }
      aiAuditReport.score = Math.min(100, Number(aiAuditReport.score || 0) + boost);
      if (aiAuditReport.score >= 85) aiAuditReport.riskLevel = 'critical';
      else if (aiAuditReport.score >= 70) aiAuditReport.riskLevel = 'high';
      else if (aiAuditReport.score >= 50) aiAuditReport.riskLevel = 'medium';
      aiAuditReport.signals = [...extraSignals, ...(aiAuditReport.signals || [])].slice(0, 8);
      const secPrefix = extraSignals.map(s => s.label).join(' · ');
      aiAuditReport.topReasons = `${secPrefix}${aiAuditReport.topReasons ? ' | ' + aiAuditReport.topReasons : ''}`.slice(0, 300);
    }

    record.solveDurationSec = solveDurationSec;
    record.scoreMultiplier = activeContestMeta.multiplier;
    record.contestMode = activeContestMeta.mode;
    record.contestId = activeContestMeta.contestId;
    record.packedScoreMode = packedScoreMode;
    state.lastVerdict = record;
    renderVerdictUI(record, prob);
    if (record.verdict === 'AC') {
      removeRecentWork(prob.code);
      try { sessionStorage.removeItem('hsgoj_solve_sec_' + prob.code); } catch (_) {}
      if (state.practiceWatch.probCode === prob.code) state.practiceWatch.elapsedSec = 0;
      if (!state.realExam.active) triggerAcConfetti();
    } else {
      touchRecentWork(prob.code, {
        edited: true,
        lastVerdict: record.verdict,
        bestPts: record.earnedPoints,
        maxPts: record.maxPoints,
        acTests: record.acTests,
        totalTests: record.totalTests,
      });
    }
    if (state.realExam.active && record.verdict === 'AC') {
      if (!state.realExam.acLockedProbs) state.realExam.acLockedProbs = new Set();
      state.realExam.acLockedProbs.add(prob.code);
      const swLink = document.querySelector(`.prob-switcher a[href="#/problem/${prob.code}"]`);
      if (swLink && !swLink.textContent.includes('✅')) swLink.textContent = swLink.textContent.trim() + ' ✅';
      const allDoneInRealExam = state.realExam.allowedProbs.length > 0 && state.realExam.allowedProbs.every(c => state.realExam.acLockedProbs.has(c));
      if (allDoneInRealExam) {
        showToast('🏆 Xuất sắc! Bạn đã AC toàn bộ bài của phiên Thi Thật — bấm "Kết thúc thi" để hoàn tất!', 'ok', 4800);
      }
    }
    btn.disabled = false;
    updateSubmitButtonAuthUI();

    if (isRoadmap) {
      recordRoadmapLocalSubmission(prob, record);
      updateEditorialTabBadge(prob.code);
      if (state.route.page === 'problem' && state.route.param === prob.code && state.activeProblemTab === 'editorial') {
        renderEditorialTab(prob);
      }
    } else {
      const prevExamSc = getUserProblemScore(prob.code) || 0;
      recordLocalActivityHit(record.verdict, Math.max(0, Number(record.earnedPoints || 0) - prevExamSc));
    }

    if (state.user) {
      // Sync BOTH Official Exam & Roadmap submissions into Unified RTDB Submissions, Points Leaderboard & Profile Dot Heatmap!
      if (state.realExam.active) {
        const bestExamScore = Math.max(Number(state.realExam.examScores[prob.code] || 0), Number(record.earnedPoints || 0));
        state.realExam.examScores[prob.code] = bestExamScore;
        syncLiveExamState(state.user.uid, {
          activeProb: prob.code,
          activeCode: code,
          probCode: prob.code,
          probCodeValue: code,
          scoreProb: prob.code,
          scoreValue: bestExamScore,
        }).catch(() => {});
      }

      const prevBestBeforeSub = isRoadmap
        ? Number(state.myPublicProfile?.roadmapScores?.[prob.code] || 0)
        : Number(state.myPublicProfile?.examScores?.[prob.code] || state.user?.bestScores?.[prob.code] || 0);
      const earnedGainBeforeSync = Math.max(0, Number((Number(record.earnedPoints || 0) - prevBestBeforeSub).toFixed(2)));
      const payloadToSync = {
        ...record,
        scoreMode: packedScoreMode,
        solveDurationSec,
        scoreMultiplier: activeContestMeta.multiplier,
        contestMode: activeContestMeta.mode,
        contestId: activeContestMeta.contestId,
        examId: isRoadmap ? (prob.chapterId || exam.id) : exam.id,
        judgeEngine: isCloudJudge ? 'cloud' : 'local',
        aiAudit: aiAuditReport,
      };
      recordCloudSubmission(state.user, payloadToSync)
        .then(async res => {
          if (res?.updatedProfile) {
            state.user = res.updatedProfile;
            if (!isRoadmap) updateEditorialTabBadge(prob.code);
          }
          if (res?.publicProfile) {
            state.myPublicProfile = res.publicProfile;
            renderAuthHeader();
          }
          await ensureCommunityStatsLoaded(true).catch(() => {});
          syncCurrentUserPresence();
          notifyChatDockRouteChanged();
          state.problemSubsCache.delete(prob.code);
          if (state.route.page === 'problem' && state.activeProblemTab === 'mysubs' && !state.realExam.active) {
            renderProblemSubsTab(prob, true);
          }
          const mult = activeContestMeta.multiplier || 1;
          const boostedPts = Number((Number(record.earnedPoints || 0) * mult).toFixed(2));
          const pctNow = Number(record.maxPoints || 0) > 0
            ? Math.round((Number(record.earnedPoints || 0) / Number(record.maxPoints)) * 100)
            : 0;
          const msg = record.verdict === 'AC'
            ? (mult >= 10
                ? `🛡 AC PHÒNG THI THẬT ×10! Đạt ${boostedPts.toFixed(1)}đ Xếp hạng (${formatScoreSmart(record.earnedPoints)} × 10) trong ${formatSolveDuration(solveDurationSec)}!`
                : mult >= 3
                  ? `🔥 AC CHẾ ĐỘ ×${mult}! Đạt ${boostedPts.toFixed(1)}đ Xếp hạng (${formatScoreSmart(record.earnedPoints)} × ${mult}) trong ${formatSolveDuration(solveDurationSec)}!`
                  : (isRoadmap
                      ? `🎉 AC 100% trong ${formatSolveDuration(solveDurationSec)}! Đã mở khóa Code mẫu ${getProbDisplayCode(prob.code)} & cộng điểm BXH`
                      : `🎉 AC 100% trong ${formatSolveDuration(solveDurationSec)}! Đã cộng điểm ${prob.code} lên BXH`))
            : (Number(record.earnedPoints || 0) > 0
                ? (mult > 1
                    ? `🎯 Ăn điểm Subtask ×${mult}! Đạt ${formatScoreSmart(record.earnedPoints)} × ${mult} = ${boostedPts.toFixed(1)}đ Xếp hạng!`
                    : earnedGainBeforeSync > 0
                      ? `🎯 Ăn điểm Subtask! Đạt ${formatScoreSmart(record.earnedPoints)}/${formatScoreSmart(record.maxPoints)}đ (${pctNow}%) · +${formatScoreSmart(earnedGainBeforeSync)}đ lên BXH!`
                      : `◐ Đạt ${formatScoreSmart(record.earnedPoints)}/${formatScoreSmart(record.maxPoints)}đ (${pctNow}%) · giữ nguyên kỷ lục cao nhất`)
                : `☁ Đã lưu bài nộp ${res?.subId || record.id} (${formatSolveDuration(solveDurationSec)})`);
          showToast(msg, 'ok', 3600);

          // Epic VIP Celebration for Rank-Up OR ×3/×4/×10 Contest AC!
          const nextStats = getMyTotalStats();
          const nextTier = getCompetitiveTier(nextStats.totalPoints, nextStats.solvedCount);
          if (nextTier.order > prevTierBeforeSubmit.order) {
            triggerRankUpCelebration({
              kicker: '🏆 CHÚC MỪNG THĂNG BẬC RANK MỚI!',
              title: nextTier.name,
              subtitle: `Bạn đã bứt phá lên bậc ${nextTier.enName} (${nextStats.totalPoints.toFixed(1)}đ) và mở khóa Trang bị VIP mới!`,
              tier: nextTier,
              multiplier: mult,
              username: state.user?.username || '',
              avatarColor: state.myPublicProfile?.avatarColor || '',
            });
          } else if (record.verdict === 'AC' && mult >= 3) {
            triggerRankUpCelebration({
              kicker: mult >= 10 ? '🛡 CHIẾN THẮNG PHÒNG THI THẬT ×10!' : `🔥 AC CHẾ ĐỘ THI ×${mult}!`,
              title: `+${boostedPts.toFixed(1)} ĐIỂM XẾP HẠNG`,
              subtitle: `Hoàn thành xuất sắc bài ${getProbDisplayCode(prob.code)} trong ${formatSolveDuration(solveDurationSec)} (${formatScoreSmart(record.earnedPoints)}đ × ${mult})!`,
              tier: nextTier,
              multiplier: mult,
              username: state.user?.username || '',
              avatarColor: state.myPublicProfile?.avatarColor || '',
            });
          }
        })
        .catch(fbErr => {
          console.warn('Firebase sync note:', fbErr.message);
          const errStr = String(fbErr?.message || '');
          if (errStr.toLowerCase().includes('permission_denied')) {
            showToast('⏳ Nộp bài quá nhanh hoặc không khớp quy tắc máy chủ — vui lòng chờ 10 giây rồi thử lại!', 'warn', 4200);
          } else {
            showToast('⚠ Đã chấm xong nhưng lỗi đồng bộ Firebase: ' + errStr, 'warn', 3500);
          }
        });
    } else if (isRoadmap) {
      if (state.route.page === 'problem' && state.activeProblemTab === 'mysubs') {
        renderProblemSubsTab(prob);
      }
      if (record.verdict === 'AC') {
        showToast(`🎉 AC 100%! Đã mở khóa Code mẫu ${prob.code} — Đăng nhập để ghi điểm BXH`, 'ok', 3200);
      }
    }
  } catch (err) {
    if (err?.isTamper) {
      triggerHardTamperBlock([{ id: 'godbolt_brand_tamper', label: err.tamperReason || err.message, detail: 'Phản hồi từ máy chủ chấm bị giả mạo trên trình duyệt.' }]);
      return;
    }
    $('ctab-verdict').innerHTML = `<div class="ce-box">Lỗi khi chấm bài: ${escapeHtml(err.message)}</div>`;
    btn.disabled = false;
    updateSubmitButtonAuthUI();
    syncCurrentUserPresence();
  }
}

function buildVerdictBreakdownHtml(pr, rec = null) {
  if (!pr || typeof pr !== 'object') {
    return `<p style="color:var(--text-muted);">Không có dữ liệu chi tiết test cho lượt nộp này.</p>`;
  }
  const summary = rec ? `
    <div class="verdict-summary">
      <div>
        <span class="badge badge-${rec.verdict}" style="font-size:13px;padding:4px 12px;">${rec.verdict}</span>
        <strong class="mono" style="margin-left:8px;color:var(--text-strong);">${rec.probCode}</strong>
        <span style="margin-left:8px;font-size:12.5px;color:var(--text-muted);">
          ${rec.acTests}/${rec.totalTests} test AC · Max Time: ${rec.maxCpuMs} ms${rec.maxMemMB ? ` · Peak RAM: ${rec.maxMemMB} MB` : ''}
        </span>
      </div>
      <div class="score-giant" style="color:${(rec.earnedPoints >= rec.maxPoints - 1e-6 && rec.maxPoints > 0) ? 'var(--success)' : (rec.earnedPoints > 0 ? 'var(--warn)' : 'var(--danger)')};">
        ${Number(rec.earnedPoints).toFixed(2)} / ${Number(rec.maxPoints).toFixed(2)} đ
      </div>
    </div>` : '';

  if (pr.status === 'CE') {
    const formatted = formatCompileLogHtml(pr.compileLog || 'Compilation Error', pr.code || rec?.probCode || 'main');
    return summary + `<div style="font-weight:700;color:var(--danger);margin-bottom:6px;">Compilation Error (g++ -std=c++17 -O2) — Bấm vào dòng lỗi để nhảy tới code:</div><pre class="ce-box">${formatted}</pre>`;
  }

  const subtasks = Array.isArray(pr.subtasks) ? pr.subtasks : [];
  if (!subtasks.length) {
    return summary + `<p style="color:var(--text-muted);">Không có bảng chi tiết Subtask.</p>`;
  }

  const totalProbMax = subtasks.reduce((s, x) => s + Number(x.maxPoints || 0), 0) || Number(rec?.maxPoints || 0);
  const cards = subtasks.map(sr => {
    const pass = sr.acCount === sr.totalCount && sr.totalCount > 0;
    const isPartialSub = !pass && Number(sr.earnedPoints || 0) > 0;
    const pct = sr.totalCount ? Math.round((sr.acCount / sr.totalCount) * 100) : 0;
    const weightPct = totalProbMax > 0 ? Math.round((Number(sr.maxPoints || 0) / totalProbMax) * 100) : 0;
    const cls = pass ? 'pass' : (isPartialSub ? 'partial' : 'fail');
    const col = pass ? 'var(--success)' : (isPartialSub ? 'var(--warn)' : 'var(--danger)');
    return `
      <div class="subtask-card ${cls}">
        <div class="subtask-top">
          <span>${escapeHtml(sr.name)}${weightPct ? ` <small style="opacity:0.7;">(${weightPct}%)</small>` : ''}</span>
          <span style="color:${col};">${Number(sr.earnedPoints).toFixed(2)}/${Number(sr.maxPoints).toFixed(2)}</span>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
          ${sr.acCount}/${sr.totalCount} test AC${pass ? ' · ✓ Trọn Subtask' : (isPartialSub ? ' · ◐ Ăn điểm thành phần' : '')}
        </div>
        <div class="progress-bar"><div class="progress-fill ${pass ? '' : 'warn'}" style="width:${pct}%"></div></div>
      </div>`;
  }).join('');

  let rows = '';
  subtasks.forEach((sr, si) => {
    (sr.tests || []).forEach(tr => {
      rows += `
        <tr>
          <td class="mono">Sub ${si + 1} · ${escapeHtml(tr.name)}</td>
          <td class="tc"><span class="badge badge-${tr.verdict}">${tr.verdict}</span></td>
          <td class="tc mono">${tr.cpuMs} ms</td>
          <td class="tc mono">${tr.peakMB ? tr.peakMB + ' MB' : '—'}</td>
          <td style="font-size:12px;color:var(--text-muted);">${escapeHtml(tr.detail)}</td>
        </tr>`;
    });
  });

  return `
    ${summary}
    <div class="subtask-grid">${cards}</div>
    <div style="max-height:300px;overflow-y:auto;border:1px solid var(--border);border-radius:8px;">
      <table class="oj-table">
        <thead><tr><th>Subtask / Test</th><th class="tc">Kết quả</th><th class="tc">Thời gian</th><th class="tc">Bộ nhớ</th><th>Chi tiết</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function findNextProblemFor(probCode) {
  // 1. Official exam next problem
  const exInfo = state.problemsMap.get(probCode);
  if (exInfo) {
    const arr = exInfo.exam.problems || [];
    if (exInfo.idx + 1 < arr.length) return arr[exInfo.idx + 1];
  }
  // 2. Roadmap lesson next problem
  const rmInfo = state.roadmapProblemsMap.get(probCode);
  if (rmInfo) {
    const arr = rmInfo.lesson?.problems || [];
    const pos = arr.findIndex(x => x.code === probCode);
    if (pos >= 0 && pos + 1 < arr.length) return arr[pos + 1];
  }
  // 3. Fallback: next unsolved in same topic
  const cat = getProblemCatalogSafe();
  const cur = cat.byCode.get(probCode);
  if (cur) {
    const list = cat.problemsByTopic.get(cur.primaryTopicId) || [];
    const nextUnsolved = list.find(p => p.code !== probCode && !isUserProblemAC(p.code));
    if (nextUnsolved) return nextUnsolved;
  }
  return null;
}

function renderVerdictUI(rec, prob = null) {
  const host = $('ctab-verdict');
  if (!host) return;
  const activeProb = prob || state.problemsMap.get(rec.probCode)?.prob || state.roadmapProblemsMap.get(rec.probCode)?.meta || null;
  const nextProb = rec.verdict === 'AC' ? findNextProblemFor(rec.probCode) : null;
  const mult = Number(rec.scoreMultiplier || 1);
  const solveSec = Number(rec.solveDurationSec || 0);
  const boostedBanner = (mult > 1 && Number(rec.earnedPoints || 0) > 0)
    ? `<div class="verdict-mult-banner ${mult >= 10 ? 'is-x10' : (mult >= 4 ? 'is-x4' : 'is-x3')}">
         <span>${mult >= 10 ? '🛡' : (mult >= 4 ? '🔥' : '⏱')} <strong>HỆ SỐ ×${mult} XẾP HẠNG:</strong> ${Number(rec.earnedPoints).toFixed(2)}đ × ${mult} = <strong>${(Number(rec.earnedPoints) * mult).toFixed(2)}đ</strong></span>
         ${solveSec > 0 ? `<span class="mono">⏱ Thời gian làm: ${formatSolveDuration(solveSec)}</span>` : ''}
       </div>`
    : (solveSec > 0 ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">⏱ Thời gian làm bài này: <strong class="mono">${formatSolveDuration(solveSec)}</strong></div>` : '');
  const coachHtml = (!state.realExam.active || rec.verdict === 'AC')
    ? buildVerdictCoachHtml(rec, rec.code || state.cmEditor?.getValue() || '', activeProb, nextProb, escapeHtml)
    : '';
  host.innerHTML = boostedBanner + coachHtml + buildVerdictBreakdownHtml(rec.problem, rec);
  renderMath(host);
  host.querySelectorAll('[data-jump-line]').forEach(btn => {
    btn.addEventListener('click', () => {
      const ln = Math.max(0, (Number(btn.dataset.jumpLine) || 1) - 1);
      const ch = Math.max(0, (Number(btn.dataset.jumpCh) || 1) - 1);
      if (state.cmEditor) {
        if (window.innerWidth <= 960) switchMobilePane('code');
        state.cmEditor.focus();
        state.cmEditor.setCursor({ line: ln, ch });
        state.cmEditor.scrollIntoView({ line: ln, ch }, 100);
      }
    });
  });
}

// ============================================================================
//  SCROLLABLE SUBMISSION CODE MODAL (COPY · LOAD · ZOOM · 20-TEST TAB)
// ============================================================================
async function openSubmissionDetailModal(subMeta, preloadedAudit = null) {
  const subId = subMeta.id;
  state.modalCm = null;
  $('subDetailTitle').innerHTML = `Chi tiết bài nộp <span class="mono" style="color:var(--primary);">${escapeHtml(subId)}</span>`;
  $('subDetailBody').innerHTML = '<p style="color:var(--text-muted);padding:12px 0;">Đang tải mã nguồn từ Firebase Firestore...</p>';
  $('subDetailModal').classList.add('open');

  try {
    const priv = await fetchPrivateSubmissionCode(subId);
    if (!priv) {
      $('subDetailBody').innerHTML = '<p class="err-text">Không tìm thấy mã nguồn hoặc bạn không có quyền xem.</p>';
      return;
    }

    let parsedResult = null;
    try {
      if (priv.resultJson) parsedResult = JSON.parse(priv.resultJson);
    } catch (_) {}

    const codeStr = priv.code || '';
    const lineCount = codeStr.split('\n').length;
    const probCode = priv.probCode || subMeta.probCode || 'CHIA3';

    // ADMIN-ONLY Anti-AI Report (completely invisible to students!)
    const showAdminAi = isAdmin();
    let adminAiAudit = null;
    if (showAdminAi) {
      adminAiAudit = preloadedAudit || parsedResult?._aiAudit || analyzeSubmissionForAI(codeStr, null);
    }
    const adminAiScore = adminAiAudit ? Math.round(Number(adminAiAudit.aiScore ?? adminAiAudit.score ?? 0)) : 0;
    const adminAiRisk = adminAiAudit ? getAiRiskMeta(adminAiScore) : null;

    const buildAdminAiReportHtml = () => {
      if (!showAdminAi || !adminAiAudit) return '';
      const staticSc = Math.round(Number(adminAiAudit.staticScore ?? 0));
      const behSc = (adminAiAudit.behaviorScore === null || adminAiAudit.behaviorScore === undefined || Number(adminAiAudit.behaviorScore) < 0)
        ? null
        : Math.round(Number(adminAiAudit.behaviorScore));
      const t = adminAiAudit.telemetrySummary || null;
      const sigs = Array.isArray(adminAiAudit.signals) ? adminAiAudit.signals : [];
      const fp = adminAiAudit.codeFingerprint || '';
      const revSt = adminAiAudit.reviewStatus || 'pending';

      return `
        <div class="ai-modal-report">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="ai-score-giant ${adminAiRisk.cls}">${adminAiRisk.icon} ${adminAiScore}%</span>
              <div>
                <div style="font-weight:800;font-size:14.5px;color:var(--text-strong);">
                  Đánh giá Bộ lọc Chống AI (Chỉ Admin thấy): ${escapeHtml(adminAiRisk.label)}
                </div>
                <div style="font-size:12px;color:var(--text-muted);">
                  Phân tích tĩnh: <strong>${staticSc}%</strong> ·
                  Hành vi gõ: <strong>${behSc !== null ? behSc + '%' : 'Chưa có (bài cũ / tải file)'}</strong> ·
                  Độ tin cậy: <strong>${escapeHtml(String(adminAiAudit.confidence || 'medium').toUpperCase())}</strong>
                  ${fp ? ` · <span class="mono">FP: ${escapeHtml(fp)}</span>` : ''}
                </div>
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" id="btnModalMarkAiConfirmed" class="btn btn-sm ${revSt === 'confirmed_ai' ? 'btn-danger' : ''}">⚠ Xác nhận AI</button>
              <button type="button" id="btnModalMarkAiCleared" class="btn btn-sm ${revSt === 'cleared' ? 'btn-success' : ''}">🟢 Đặt AI = 0% (Sạch)</button>
            </div>
          </div>

          <div class="ai-meter-bar" style="height:10px;margin-bottom:10px;">
            <div class="ai-meter-fill ${adminAiRisk.cls}" style="width:${adminAiScore}%;"></div>
          </div>

          ${adminAiAudit.verificationNote ? `<div class="ai-verify-note">🔎 ${escapeHtml(adminAiAudit.verificationNote)}</div>` : ''}

          ${t ? `
            <div class="ai-tele-grid">
              <div class="ai-tele-box">
                <span>Thoát tab → Dán vs Ngưỡng tự code</span>
                <strong class="mono">${t.lastAwayDurationSec ? formatSecBrief(t.lastAwayDurationSec) : formatSecBrief(t.totalAwaySec || 0)} / ${t.minPlausibleSec ? `≥${formatSecBrief(t.minPlausibleSec)}` : '—'}</strong>
              </div>
              <div class="ai-tele-box">
                <span>Tốc độ dán quy đổi</span>
                <strong class="mono">${t.effectiveCps ? `${t.effectiveCps} ký tự/s` : '—'}${t.externalIdePlausible ? ' (💻 IDE ngoài)' : ''}</strong>
              </div>
              <div class="ai-tele-box">
                <span>Dán ngoài / Gõ tay trực tiếp</span>
                <strong class="mono">${Math.round((t.externalPasteRatio || 0) * 100)}% dán · ${Math.round((t.typedRatio || 0) * 100)}% gõ</strong>
              </div>
              <div class="ai-tele-box">
                <span>Tổng thời gian / Chạy thử</span>
                <strong class="mono">${formatSecBrief(t.totalElapsedSec || 0)} · ${t.runTestCount || 0} lần chạy</strong>
              </div>
            </div>
            ${Array.isArray(t.pasteTimeline) && t.pasteTimeline.length ? `
              <div class="ai-paste-timeline">
                <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">🕒 Nhật ký các lần dán ngoài lớn nhất:</div>
                ${t.pasteTimeline.map((ev, idx) => `
                  <div class="ai-tl-row mono">
                    <span>#${idx + 1}: Dán <strong>${ev.nonWs}</strong> ký tự mã (${ev.lines} dòng)${ev.isFullReplace ? ' [Dán đè]' : ''}</span>
                    <span>Thoát: <strong>${ev.awaySec ? formatSecBrief(ev.awaySec) : 'Trong tab'}</strong> · ${ev.cps} kt/s (Chuẩn ≥${formatSecBrief(ev.minPlausibleSec)})</span>
                  </div>`).join('')}
              </div>` : ''}` : ''}

          <div style="font-weight:700;font-size:13px;color:var(--text-strong);margin:10px 0 6px 0;">
            Chi tiết các tín hiệu phát hiện (${sigs.length}):
          </div>
          <div class="ai-signals-list">
            ${sigs.length ? sigs.map(sg => `
              <div class="ai-signal-item sev-${sg.severity || 'low'}">
                <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
                  <strong>${Number(sg.weight) > 0 ? `+${sg.weight}đ` : `${sg.weight}đ`} · ${escapeHtml(sg.label)}</strong>
                  <span class="tag-chip mono">${escapeHtml(sg.category || '')}</span>
                </div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${escapeHtml(sg.detail || '')}</div>
                ${sg.evidence ? `<div class="ai-sig-evidence mono">${escapeHtml(sg.evidence)}</div>` : ''}
              </div>`).join('') : '<div style="font-size:12.5px;color:var(--success);font-weight:600;">🟢 Không ghi nhận tín hiệu AI đáng ngờ nào.</div>'}
          </div>
        </div>`;
    };

    $('subDetailBody').innerHTML = `
      <div class="sub-modal-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-${subMeta.verdict}">${subMeta.verdict}</span>
          <span class="mono" style="font-weight:800;color:var(--text-strong);">${escapeHtml(probCode)}</span>
          <span class="tag-chip mono">${Number(subMeta.earnedPoints).toFixed(2)}/${Number(subMeta.maxPoints).toFixed(2)}đ</span>
          <span class="tag-chip mono">${subMeta.acTests}/${subMeta.totalTests} AC · ${subMeta.maxCpuMs}ms</span>
          ${(() => {
            const sm = parseSubmissionScoreMode(subMeta.scoreMode);
            const dur = sm.solveSec || Number(parsedResult?._meta?.solveDurationSec || 0);
            const mult = sm.multiplier || Number(parsedResult?._meta?.scoreMultiplier || 1);
            return `${dur > 0 ? `<span class="tag-chip mono">⏱ Làm: ${formatSolveDuration(dur)}</span>` : ''}${mult > 1 ? `<span class="cm-mult-pill ${sm.mode.badgeCls}">${sm.mode.icon} ×${mult}</span>` : ''}`;
          })()}
          <span class="tag-chip mono">${lineCount} dòng</span>
          ${showAdminAi && adminAiRisk ? `<span id="modalAiTopPill" class="ai-score-pill ${adminAiRisk.cls}" title="Chỉ hiển thị cho Quản trị viên (Admin)">🤖 AI: ${adminAiScore}%</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <div class="zoom-ctrl" title="Phóng to / Thu nhỏ code trong cửa sổ xem">
            <button type="button" id="btnModalZoomOut" class="zoom-btn">A-</button>
            <button type="button" id="btnModalZoomReset" class="zoom-pct">${formatZoomPct(state.modalCodeFontSize, 13.5)}</button>
            <button type="button" id="btnModalZoomIn" class="zoom-btn">A+</button>
          </div>
          <button type="button" id="btnModalCopyCode" class="btn btn-sm">📋 Copy code</button>
          <button type="button" id="btnModalLoadEditor" class="btn btn-sm btn-primary">↗ Nạp vào Editor</button>
        </div>
      </div>

      <div class="sub-tabs" style="margin-top:0;margin-bottom:10px;">
        <button type="button" class="sub-tab active" data-mtab="code">📄 Mã nguồn C++17</button>
        <button type="button" class="sub-tab" data-mtab="tests">🧪 Chi tiết 20 Tests &amp; Subtask</button>
        ${showAdminAi ? `<button type="button" class="sub-tab" data-mtab="ai_report">🛡 Báo cáo Chống AI (${adminAiScore}%)</button>` : ''}
      </div>

      <div id="mtab-code">
        <div class="cm-readonly-wrap cm-modal-scroll" id="subCodeCmWrap" style="--modal-code-font-size:${state.modalCodeFontSize}px;">
          <div id="subCodeCmHost"></div>
        </div>
      </div>

      <div id="mtab-tests" style="display:none;overflow-y:auto;">
        ${buildVerdictBreakdownHtml(parsedResult, null)}
      </div>

      ${showAdminAi ? `<div id="mtab-ai_report" style="display:none;overflow-y:auto;">${buildAdminAiReportHtml()}</div>` : ''}
    `;

    const cm = window.CodeMirror($('subCodeCmHost'), {
      value: codeStr,
      mode: 'text/x-c++src',
      theme: document.body.classList.contains('dark-theme') ? 'dracula' : 'eclipse',
      readOnly: true,
      lineNumbers: true,
      viewportMargin: 20,
    });
    state.modalCm = cm;

    requestAnimationFrame(() => cm.refresh());
    setTimeout(() => cm.refresh(), 75);

    const updateModalZoom = (nextSize) => {
      state.modalCodeFontSize = clampNum(nextSize, 10, 24, 13.5);
      const wrap = $('subCodeCmWrap');
      if (wrap) wrap.style.setProperty('--modal-code-font-size', `${state.modalCodeFontSize}px`);
      const pct = $('btnModalZoomReset');
      if (pct) pct.textContent = formatZoomPct(state.modalCodeFontSize, 13.5);
      cm.refresh();
    };
    $('btnModalZoomOut').addEventListener('click', () => updateModalZoom(state.modalCodeFontSize - 1));
    $('btnModalZoomIn').addEventListener('click', () => updateModalZoom(state.modalCodeFontSize + 1));
    $('btnModalZoomReset').addEventListener('click', () => updateModalZoom(13.5));

    $('btnModalCopyCode').addEventListener('click', () => {
      navigator.clipboard?.writeText(codeStr);
      showToast('📋 Đã sao chép mã nguồn ' + subId, 'ok', 1600);
    });

    $('btnModalLoadEditor').addEventListener('click', () => {
      localStorage.setItem(STORAGE_CODE_PREFIX + probCode, codeStr);
      $('subDetailModal').classList.remove('open');
      state.modalCm = null;
      if (state.route.page === 'problem' && state.route.param === probCode && state.cmEditor) {
        state.cmEditor.setValue(codeStr);
      } else {
        navigate(`#/problem/${probCode}`);
      }
      showToast(`↗ Đã nạp mã nguồn ${subId} vào bài ${probCode}`, 'ok', 2000);
    });

    $('subDetailBody').querySelectorAll('[data-mtab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const mode = tabBtn.dataset.mtab;
        $('subDetailBody').querySelectorAll('[data-mtab]').forEach(x => x.classList.toggle('active', x === tabBtn));
        $('mtab-code').style.display = mode === 'code' ? 'block' : 'none';
        $('mtab-tests').style.display = mode === 'tests' ? 'block' : 'none';
        if ($('mtab-ai_report')) $('mtab-ai_report').style.display = mode === 'ai_report' ? 'block' : 'none';
        if (mode === 'code') requestAnimationFrame(() => cm.refresh());
      });
    });

    $('btnModalMarkAiConfirmed')?.addEventListener('click', async () => {
      await adminUpdateAiAuditReview(subId, { reviewStatus: 'confirmed_ai', reviewNote: 'Xác nhận từ cửa sổ xem code' });
      showToast('⚠ Đã đánh dấu Xác nhận AI cho ' + subId, 'warn', 2000);
      $('btnModalMarkAiConfirmed')?.classList.add('btn-danger');
      $('btnModalMarkAiCleared')?.classList.remove('btn-success');
    });
    $('btnModalMarkAiCleared')?.addEventListener('click', async () => {
      await adminZeroAiAudit(subId, 'Giáo viên duyệt sạch từ cửa sổ xem code (AI = 0%)');
      showToast('🟢 Đã đặt AI = 0% (Duyệt sạch) cho ' + subId, 'ok', 2200);
      $('btnModalMarkAiCleared')?.classList.add('btn-success');
      $('btnModalMarkAiConfirmed')?.classList.remove('btn-danger');
      const topPill = $('modalAiTopPill');
      if (topPill) { topPill.className = 'ai-score-pill ai-risk-clean'; topPill.textContent = '🤖 AI: 0%'; }
      const tabBtn = $('subDetailBody')?.querySelector('[data-mtab="ai_report"]');
      if (tabBtn) tabBtn.textContent = '🛡 Báo cáo Chống AI (0%)';
    });
  } catch (e) {
    $('subDetailBody').innerHTML = `<p class="err-text">Không thể xem mã nguồn: ${escapeHtml(e.message)}</p>`;
  }
}

// ============================================================================
//  PAGE 5: UNIFIED SUBMISSIONS (EXAMS + ROADMAP · RTDB PAGINATED FEED)
// ============================================================================
function renderSubmissionsTable() {
  const tbody = $('submissionsTbody');
  if (!tbody) return;
  const f = state.filters;
  const allLoaded = getMergedSubmissions();
  const probQ = String(f.subProb || '').trim().toLowerCase();
  const list = allLoaded.filter(s => {
    const isRm = s.kind === 'roadmap' || isRoadmapCode(s.probCode);
    if (f.subKind === 'exam' && isRm) return false;
    if (f.subKind === 'roadmap' && !isRm) return false;
    if (probQ && probQ !== 'all' && !`${s.probCode} ${getProbDisplayCode(s.probCode)} ${s.examId} ${s.lessonId || ''}`.toLowerCase().includes(probQ)) return false;
    if (f.subVerdict !== 'ALL' && s.verdict !== f.subVerdict) return false;
    if (f.subUser && !`${s.username} ${s.displayName}`.toLowerCase().includes(f.subUser.toLowerCase())) return false;
    return true;
  });

  const rows = list.map(s => {
    const canViewCode = isAdmin() || (state.user && s.uid === state.user.uid);
    const isRm = s.kind === 'roadmap' || isRoadmapCode(s.probCode);
    const sm = parseSubmissionScoreMode(s.scoreMode);
    const scopeChip = isRm
      ? `<span class="tag-chip mono" style="font-size:10.5px;">🧭 ${escapeHtml(s.examId)}${s.lessonId ? `·${escapeHtml(s.lessonId)}` : ''}</span>`
      : `<span class="tag-chip mono" style="font-size:10.5px;">📝 ${escapeHtml(s.examId)}</span>`;
    return `
      <tr>
        <td class="mono" style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(s.id)}</td>
        <td>
          <a href="#/profile/${encodeURIComponent(s.username)}" class="student-link">
            <span class="mini-avatar" style="background:${getAvatarBg(null, s.username)};">${escapeHtml((s.username || 'U').slice(0, 2).toUpperCase())}</span>
            <span>
              <strong>${escapeHtml(s.displayName || s.username)}</strong>
              <span style="font-size:11.5px;color:var(--text-muted);">@${escapeHtml(s.username)}</span>
            </span>
          </a>
        </td>
        <td class="mono">
          <a href="#/problem/${s.probCode}" class="prob-alias-pill" style="text-decoration:none;">${escapeHtml(getProbDisplayCode(s.probCode))}</a>
          <div style="margin-top:2px;">${scopeChip}</div>
        </td>
        <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
        <td class="tc mono">
          <strong>${Number(s.earnedPoints).toFixed(2)} / ${Number(s.maxPoints).toFixed(2)}</strong>
          ${sm.multiplier > 1 ? `<div><span class="cm-mult-pill ${sm.mode.badgeCls}">${sm.mode.icon} ×${sm.multiplier} (${(Number(s.earnedPoints) * sm.multiplier).toFixed(1)}đ)</span></div>` : ''}
        </td>
        <td class="tc mono">${s.acTests}/${s.totalTests}</td>
        <td class="tc mono" style="font-weight:700;color:var(--primary);" title="Thời gian học sinh thực hiện bài làm">${formatSolveDuration(sm.solveSec)}</td>
        <td class="tc mono">${s.maxCpuMs} ms</td>
        <td style="font-size:12px;color:var(--text-muted);">${new Date(s.createdAt).toLocaleString('vi-VN')}</td>
        <td class="tc">${canViewCode ? `<button type="button" class="btn btn-sm btn-soft" data-open-sub="${escapeHtml(s.id)}">Xem code</button>` : '<span style="font-size:11.5px;color:var(--text-muted);">Riêng tư</span>'}</td>
      </tr>`;
  }).join('');

  tbody.innerHTML = rows || '<tr><td colspan="10" class="tc" style="padding:24px;color:var(--text-muted);">Chưa có bài nộp nào phù hợp bộ lọc.</td></tr>';

  const statusEl = $('subPaginationInfo');
  const loadMoreBtn = $('btnLoadMoreSubs');
  if (statusEl) {
    statusEl.textContent = `Hiển thị ${list.length} / ${allLoaded.length} lượt đã tải (${SUBMISSIONS_PAGE_SIZE} lượt/trang · tối đa ${SUBMISSIONS_MAX_LOADED})`;
  }
  if (loadMoreBtn) {
    const atCap = allLoaded.length >= SUBMISSIONS_MAX_LOADED;
    loadMoreBtn.disabled = state.subLoadingMore || !state.subHasMore || atCap || allLoaded.length === 0;
    if (state.subLoadingMore) loadMoreBtn.textContent = 'Đang tải thêm...';
    else if (atCap) loadMoreBtn.textContent = `Đã đạt giới hạn tối đa ${SUBMISSIONS_MAX_LOADED} lượt`;
    else if (!state.subHasMore || allLoaded.length === 0) loadMoreBtn.textContent = 'Đã hiển thị tất cả lượt nộp';
    else loadMoreBtn.textContent = `⬇ Tải thêm ${SUBMISSIONS_PAGE_SIZE} lượt cũ hơn`;
  }

  tbody.querySelectorAll('[data-open-sub]').forEach(btn => {
    btn.addEventListener('click', () => {
      const subMeta = allLoaded.find(x => x.id === btn.dataset.openSub);
      if (subMeta) openSubmissionDetailModal(subMeta);
    });
  });
}

async function handleLoadOlderSubmissions() {
  if (state.subLoadingMore || !state.subHasMore) return;
  const allLoaded = getMergedSubmissions();
  if (!allLoaded.length || allLoaded.length >= SUBMISSIONS_MAX_LOADED) return;
  const oldest = allLoaded[allLoaded.length - 1];

  state.subLoadingMore = true;
  renderSubmissionsTable();
  try {
    const { items, hasMore } = await fetchOlderSubmissions(oldest.ts, oldest.id, SUBMISSIONS_PAGE_SIZE);
    if (items.length > 0) state.subOlderPages = [...state.subOlderPages, ...items];
    state.subHasMore = hasMore && items.length > 0;
  } catch (err) {
    showToast('⚠ Lỗi tải thêm lượt nộp: ' + err.message, 'warn', 2800);
  } finally {
    state.subLoadingMore = false;
    renderSubmissionsTable();
  }
}

function renderSubmissionsPage() {
  const f = state.filters;
  $('appRoot').innerHTML = `
    <div class="container">
      <div class="card">
        <div class="card-hdr">
          <div>
            <h2 class="card-title">Lịch sử Bài nộp Trực tuyến (Đề thi + Lộ trình)</h2>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Đồng bộ thời gian thực cả 5 Đề thi thử lẫn toàn bộ Kho bài Lộ trình &amp; Đề HSG các Tỉnh · Mã nguồn bảo vệ bằng Firestore Rules</div>
          </div>
          <span class="quota-pill">⚡ RTDB · ${SUBMISSIONS_PAGE_SIZE} lượt/trang · 0 Firestore reads</span>
        </div>

        <div class="filter-bar">
          <input id="fSubUser" class="input" placeholder="Lọc theo tên / username..." value="${escapeHtml(f.subUser)}" />
          <select id="fSubKind" class="select">
            <option value="ALL" ${f.subKind === 'ALL' ? 'selected' : ''}>Tất cả nguồn bài</option>
            <option value="roadmap" ${f.subKind === 'roadmap' ? 'selected' : ''}>🧭 Lộ trình chuyên đề</option>
            <option value="exam" ${f.subKind === 'exam' ? 'selected' : ''}>📝 5 Đề thi thử</option>
          </select>
          <input id="fSubProb" class="input mono" style="max-width:190px;" placeholder="Mã bài (vd: B01_01, CHIA3)" value="${escapeHtml(f.subProb === 'ALL' ? '' : f.subProb)}" />
          <select id="fSubVerd" class="select">
            <option value="ALL">Mọi kết quả</option>
            ${['AC','WA','TLE','RTE','CE','MLE'].map(v => `<option value="${v}" ${f.subVerdict === v ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>

        <div style="overflow-x:auto;">
          <table class="oj-table">
            <thead><tr><th>Mã</th><th>Thí sinh</th><th>Bài</th><th class="tc">Kết quả</th><th class="tc">Điểm · Hệ số</th><th class="tc">Test AC</th><th class="tc">⏱ Thời gian làm</th><th class="tc">CPU</th><th>Thời điểm</th><th class="tc">Mã nguồn</th></tr></thead>
            <tbody id="submissionsTbody"></tbody>
          </table>
        </div>

        <div class="pagination-bar">
          <span id="subPaginationInfo">Đang tải lượt nộp mới nhất...</span>
          <button type="button" id="btnLoadMoreSubs" class="btn btn-sm btn-soft">⬇ Tải thêm ${SUBMISSIONS_PAGE_SIZE} lượt cũ hơn</button>
        </div>
      </div>
    </div>`;

  renderSubmissionsTable();
  $('fSubUser').addEventListener('input', e => { state.filters.subUser = e.target.value; renderSubmissionsTable(); });
  $('fSubKind').addEventListener('change', e => { state.filters.subKind = e.target.value; renderSubmissionsTable(); });
  $('fSubProb').addEventListener('input', e => { state.filters.subProb = e.target.value; renderSubmissionsTable(); });
  $('fSubVerd').addEventListener('change', e => { state.filters.subVerdict = e.target.value; renderSubmissionsTable(); });
  $('btnLoadMoreSubs').addEventListener('click', handleLoadOlderSubmissions);
}

// ============================================================================
//  PAGE 6: ESPORTS COMPETITIVE STANDINGS ARENA + PODIUM + RIVAL DUEL (RTDB TOP-100)
// ============================================================================
function renderStandingsPage(animateEntrance = true, playCurtain = false) {
  const mode = state.filters.lbMode || 'TOTAL';
  const examFilter = state.filters.lbExam || 'ALL';
  const onlineList = getEffectiveOnlineUsers();
  const onlineMap = getOnlineByUidMap();

  const enriched = state.leaderboard.map(u => {
    const bonusInfo = getUserContestBonusInfo(u.uid);
    const eff = computeEffectiveUserPoints(u, bonusInfo);
    const examAc = Number(u.examSolved ?? (eff.rmPts > 0 ? 0 : (u.solvedCount || 0)));
    const rmAc = Number(u.roadmapSolved || 0);
    const totalAc = Number(u.solvedCount ?? (examAc + rmAc));
    return {
      ...u,
      _examPts: eff.examPts,
      _rmPts: eff.rmPts,
      _bonusPts: eff.bonusPts,
      _realAc: eff.realExamAcCount,
      _totalPts: eff.totalPts,
      _examAc: examAc,
      _rmAc: rmAc,
      _totalAc: totalAc,
    };
  });

  // Sort according to active mode
  let ranked = [];
  let tableHtml = '';
  let csvBuilder = () => '';

  const renderRankNumCell = (idx) => {
    if (idx === 0) return `<span class="lb-rk-badge rk-1" title="Hạng 1 — Nhà Vô Địch">🥇</span>`;
    if (idx === 1) return `<span class="lb-rk-badge rk-2" title="Hạng 2 — Á Quân">🥈</span>`;
    if (idx === 2) return `<span class="lb-rk-badge rk-3" title="Hạng 3 — Quý Quân">🥉</span>`;
    return `<span class="lb-rk-num mono">#${idx + 1}</span>`;
  };

  const renderLiveStatusChip = (live) => {
    if (!live) return '';
    if (live.probCode && live.state !== 'exam') {
      const ldc = getProbDisplayCode(live.probCode);
      return `<a href="#/problem/${encodeURIComponent(live.probCode)}" class="lb-live-prob-chip" title="Đang trực tuyến — bấm để làm cùng bài ${escapeHtml(ldc)}">
        <span class="od-live-dot"></span><span>Đang làm <strong class="mono">${escapeHtml(ldc)}</strong></span>
      </a>`;
    }
    return `<span class="lb-live-prob-chip is-idle"><span class="od-live-dot"></span><span>${escapeHtml(live.activity || 'Đang online')}</span></span>`;
  };

  if (mode === 'EXAMS') {
    const targetExams = examFilter === 'ALL' ? state.exams : state.exams.filter(e => e.id === examFilter);
    const probs = targetExams.flatMap(e => e.problems.map(p => ({ code: p.code, max: parseFloat(String(p.points).replace(',', '.')) || 7 })));
    ranked = enriched.map(u => {
      const scores = u.scores || {};
      let sum = 0;
      for (const p of probs) sum += Number(scores[p.code] || 0);
      return { ...u, filteredTotal: sum };
    }).sort((a, b) => b.filteredTotal - a.filteredTotal || String(a.username || '').localeCompare(String(b.username || '')));

    const maxTotal = probs.reduce((a, b) => a + b.max, 0);
    const colsHtml = examFilter === 'ALL'
      ? state.exams.map(e => `<th class="tc">Đề ${e.num} (/20)</th>`).join('')
      : probs.map(p => `<th class="tc">${p.code} (/${p.max})</th>`).join('');
    const rowsHtml = ranked.map((u, idx) => {
      const tier = getCompetitiveTier(u._totalPts, u._totalAc);
      const live = onlineMap.get(u.uid);
      const isMe = state.user && u.uid === state.user.uid;
      const cells = examFilter === 'ALL'
        ? state.exams.map(e => {
            const sum = e.problems.reduce((s, p) => s + Number((u.scores || {})[p.code] || 0), 0);
            return `<td class="tc mono" style="font-weight:${sum >= 20 ? '800;color:var(--success)' : '600'};">${sum.toFixed(2)}</td>`;
          }).join('')
        : probs.map(p => {
            const v = Number((u.scores || {})[p.code] || 0);
            const color = v >= p.max - 1e-6 ? 'var(--success)' : (v > 0 ? 'var(--warn)' : 'var(--text-muted)');
            return `<td class="tc mono" style="font-weight:700;color:${color};">${v.toFixed(2)}</td>`;
          }).join('');
      return `
        <tr class="lb-anim-row${idx < 3 ? ` lb-top-row lb-top-${idx + 1}` : ''}${isMe ? ' lb-me-row' : ''}" style="--row-i:${Math.min(idx, 18)};">
          <td class="tc">${renderRankNumCell(idx)}</td>
          <td>
            <div class="lb-student-cell">
              <a href="#/profile/${encodeURIComponent(u.username)}" class="student-link">
                ${renderCostumedAvatarSvg({
                  username: u.username,
                  avatarColor: u.avatarColor,
                  tier,
                  size: 38,
                  showRankFrame: true,
                  isOnline: Boolean(live),
                  rankPos: idx + 1,
                })}
                <span class="lb-student-meta">
                  <span class="lb-student-name-row">
                    <strong>${escapeHtml(u.displayName || u.username)}</strong>
                    ${isMe ? '<span class="od-me-tag">Bạn</span>' : ''}
                    ${renderRankTitleBadgeHtml(tier, 0, { compact: true })}
                  </span>
                  <span class="lb-student-sub-row">
                    <span class="mono" style="font-size:11px;color:var(--text-muted);">@${escapeHtml(u.username)}</span>
                    ${renderLiveStatusChip(live)}
                  </span>
                </span>
              </a>
            </div>
          </td>
          ${cells}
          <td class="tc mono" style="font-weight:900;font-size:15px;color:var(--primary);">${u.filteredTotal.toFixed(2)}<span style="font-size:11px;color:var(--text-muted);">/${maxTotal.toFixed(0)}</span></td>
          <td class="tc">
            ${!isMe ? `<button type="button" class="btn btn-sm lb-duel-btn" data-duel-uid="${escapeHtml(u.uid)}" title="So kè trực tiếp với ${escapeHtml(u.displayName || u.username)}">⚔</button>` : '<span style="font-size:11px;color:var(--text-muted);">—</span>'}
          </td>
        </tr>`;
    }).join('');
    tableHtml = `
      <table class="oj-table lb-arena-table">
        <thead><tr><th class="tc" style="width:62px;">Hạng</th><th>Thí sinh</th>${colsHtml}<th class="tc">Tổng điểm Đề</th><th class="tc" style="width:58px;">So kè</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="9" class="tc" style="padding:28px;color:var(--text-muted);">Chưa có dữ liệu xếp hạng.</td></tr>'}</tbody>
      </table>`;
    csvBuilder = () => {
      const hdr = ['Hang', 'Username', 'HoTen', ...probs.map(p => p.code), 'TongDiemDe'];
      return [hdr.join(','), ...ranked.map((u, i) => [
        i + 1, u.username, `"${(u.displayName || u.username).replace(/"/g, '""')}"`,
        ...probs.map(p => Number((u.scores || {})[p.code] || 0).toFixed(2)), u.filteredTotal.toFixed(2),
      ].join(','))].join('\n');
    };
  } else {
    ranked = [...enriched].sort((a, b) => {
      if (mode === 'ROADMAP') {
        return (b._rmPts - a._rmPts) || (b._rmAc - a._rmAc) || String(a.username || '').localeCompare(String(b.username || ''));
      }
      return (b._totalPts - a._totalPts) || (b._totalAc - a._totalAc) || String(a.username || '').localeCompare(String(b.username || ''));
    });

    const rowsHtml = ranked.map((u, idx) => {
      const tier = getCompetitiveTier(u._totalPts, u._totalAc);
      const live = onlineMap.get(u.uid);
      const streak = Number(u.currentStreak || 0);
      const isMe = state.user && u.uid === state.user.uid;
      const ptsVal = mode === 'ROADMAP' ? u._rmPts : u._totalPts;
      return `
        <tr class="lb-anim-row${idx < 3 ? ` lb-top-row lb-top-${idx + 1}` : ''}${isMe ? ' lb-me-row' : ''}" style="--row-i:${Math.min(idx, 18)};">
          <td class="tc">${renderRankNumCell(idx)}</td>
          <td>
            <div class="lb-student-cell">
              <a href="#/profile/${encodeURIComponent(u.username)}" class="student-link">
                ${renderCostumedAvatarSvg({
                  username: u.username,
                  avatarColor: u.avatarColor,
                  tier,
                  size: 40,
                  showRankFrame: true,
                  isOnline: Boolean(live),
                  rankPos: idx + 1,
                })}
                <span class="lb-student-meta">
                  <span class="lb-student-name-row">
                    <strong>${escapeHtml(u.displayName || u.username)}</strong>
                    ${isMe ? '<span class="od-me-tag">Bạn</span>' : ''}
                    ${renderVipTitlePillHtml(u, tier, { compact: true })}
                    ${renderHonorBadgesHtml(u, idx, 2)}
                  </span>
                  <span class="lb-student-sub-row">
                    <span class="mono" style="font-size:11px;color:var(--text-muted);">@${escapeHtml(u.username)}</span>
                    ${renderLiveStatusChip(live)}
                  </span>
                </span>
              </a>
            </div>
          </td>
          <td class="tc">${renderRankTitleBadgeHtml(tier, 0, { compact: false })}</td>
          <td class="tc">${streak > 0 ? `<span class="streak-chip">🔥 ${streak}d</span>` : '<span style="color:var(--text-muted);">—</span>'}</td>
          <td class="tc mono">${u._examPts.toFixed(1)}<span style="font-size:11px;color:var(--text-muted);">/100</span></td>
          <td class="tc mono" style="font-weight:700;color:var(--success);">${u._rmPts.toFixed(1)}</td>
          <td class="tc mono"><strong>${u._totalAc}</strong> <span style="font-size:11px;color:var(--text-muted);">AC</span></td>
          <td class="tc mono lb-pts-cell">
            <span ${animateEntrance && idx < 10 ? `data-count-to="${ptsVal}" data-count-dec="2" data-count-suffix=" đ"` : ''}>${ptsVal.toFixed(2)} đ</span>
            ${u._bonusPts > 0 && mode === 'TOTAL' ? `<div style="font-size:10.5px;color:#ea580c;font-weight:800;" title="Điểm thưởng từ chế độ Thi thử ×3 / Thi chặt ×4 / Phòng Thi Thật ×10">+${u._bonusPts.toFixed(1)}đ Thi</div>` : ''}
          </td>
          <td class="tc">
            ${!isMe ? `<button type="button" class="btn btn-sm lb-duel-btn" data-duel-uid="${escapeHtml(u.uid)}" title="So kè trực tiếp với ${escapeHtml(u.displayName || u.username)}">⚔ So kè</button>` : '<span class="lb-me-star" title="Vị trí hiện tại của bạn">★</span>'}
          </td>
        </tr>`;
    }).join('');
    tableHtml = `
      <table class="oj-table lb-arena-table">
        <thead>
          <tr>
            <th class="tc" style="width:60px;">Hạng</th>
            <th>Chiến binh (Bấm xem Hồ sơ)</th>
            <th class="tc">Bậc Rank &amp; Danh hiệu</th>
            <th class="tc">Chuỗi</th>
            <th class="tc">Đề thi</th>
            <th class="tc">Lộ trình</th>
            <th class="tc">AC</th>
            <th class="tc">${mode === 'ROADMAP' ? 'Điểm Lộ trình' : 'Tổng điểm'}</th>
            <th class="tc" style="width:82px;">Thách đấu</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="9" class="tc" style="padding:28px;color:var(--text-muted);">Chưa có dữ liệu xếp hạng. Hãy giải bài và nộp để khai mở bảng vàng!</td></tr>'}</tbody>
      </table>`;
    csvBuilder = () => {
      const hdr = ['Hang', 'Username', 'HoTen', 'BacRank', 'DiemDeThi', 'DiemLoTrinh', 'TongDiem', 'SoBaiAC', 'Streak'];
      return [hdr.join(','), ...ranked.map((u, i) => [
        i + 1, u.username, `"${(u.displayName || u.username).replace(/"/g, '""')}"`,
        `"${getCompetitiveTier(u._totalPts, u._totalAc).name}"`,
        u._examPts.toFixed(2), u._rmPts.toFixed(2), u._totalPts.toFixed(2), u._totalAc, Number(u.currentStreak || 0),
      ].join(','))].join('\n');
    };
  }

  // My Competitive Rank Progress & Rival Chase Card ("Đường Đua Thăng Hạng")
  const myIdx = state.user ? ranked.findIndex(u => u.uid === state.user.uid) : -1;
  const myEntry = myIdx >= 0 ? ranked[myIdx] : null;
  const myStats = getMyTotalStats();
  const myTier = getCompetitiveTier(myEntry ? myEntry._totalPts : myStats.totalPoints, myEntry ? myEntry._totalAc : myStats.solvedCount);
  const rivalAbove = myIdx > 0 ? ranked[myIdx - 1] : null;
  const challengerBelow = myIdx === 0 && ranked.length > 1 ? ranked[1] : null;

  let rivalChaseHtml = '';
  if (state.user) {
    const myScoreMode = myEntry ? (mode === 'EXAMS' ? myEntry.filteredTotal : (mode === 'ROADMAP' ? myEntry._rmPts : myEntry._totalPts)) : myStats.totalPoints;
    let chaseRightHtml = '';
    if (rivalAbove) {
      const rvScore = mode === 'EXAMS' ? rivalAbove.filteredTotal : (mode === 'ROADMAP' ? rivalAbove._rmPts : rivalAbove._totalPts);
      const gap = Math.max(0.01, Number((rvScore - myScoreMode).toFixed(2)));
      const rvTier = getCompetitiveTier(rivalAbove._totalPts, rivalAbove._totalAc);
      chaseRightHtml = `
        <div class="rival-chase-box">
          <div class="rival-chase-kicker">🎯 MỤC TIÊU VƯỢT MẶT TIẾP THEO · HẠNG #${myIdx}</div>
          <div class="rival-chase-row">
            ${renderCostumedAvatarSvg({ username: rivalAbove.username, avatarColor: rivalAbove.avatarColor, tier: rvTier, size: 42, showRankFrame: true, isOnline: onlineMap.has(rivalAbove.uid) })}
            <div style="min-width:0;flex:1;">
              <div style="font-weight:800;font-size:13.5px;color:var(--text-strong);">${escapeHtml(rivalAbove.displayName || rivalAbove.username)}</div>
              <div style="font-size:12px;color:var(--text-muted);">Chỉ hơn bạn <strong class="mono" style="color:var(--danger);">${gap.toFixed(2)}đ</strong> — AC thêm ~${Math.max(1, Math.ceil(gap / 50))} bài mức Khá (50đ) để soán ngôi!</div>
            </div>
            <div style="display:flex;gap:5px;flex-shrink:0;">
              <button type="button" class="btn btn-sm lb-duel-btn" data-duel-uid="${escapeHtml(rivalAbove.uid)}">⚔ So kè</button>
              <button type="button" id="btnChaseRaceNow" class="btn btn-sm btn-primary">🚀 Đua ngay</button>
            </div>
          </div>
        </div>`;
    } else if (myIdx === 0) {
      const belowScore = challengerBelow ? (mode === 'EXAMS' ? challengerBelow.filteredTotal : (mode === 'ROADMAP' ? challengerBelow._rmPts : challengerBelow._totalPts)) : 0;
      const lead = challengerBelow ? Math.max(0, Number((myScoreMode - belowScore).toFixed(2))) : myScoreMode;
      chaseRightHtml = `
        <div class="rival-chase-box is-king">
          <div class="rival-chase-kicker">👑 BẠN ĐANG GIỮ NGÔI VƯƠNG #1 ĐẤU TRƯỜNG!</div>
          <div class="rival-chase-row">
            <div style="font-size:12.5px;color:var(--text);">
              ${challengerBelow
                ? `Người bám đuổi sát nhất: <strong>${escapeHtml(challengerBelow.displayName || challengerBelow.username)}</strong> (kém bạn <strong class="mono" style="color:var(--success);">${lead.toFixed(2)}đ</strong>). Tiếp tục nới rộng khoảng cách!`
                : 'Bạn đang dẫn đầu tuyệt đối bảng xếp hạng!'}
            </div>
            <button type="button" id="btnChaseRaceNow" class="btn btn-sm btn-primary">🔥 Giữ vững ngôi đầu</button>
          </div>
        </div>`;
    } else {
      chaseRightHtml = `
        <div class="rival-chase-box">
          <div class="rival-chase-kicker">🚀 KHAI MỞ THỨ HẠNG CỦA BẠN</div>
          <div class="rival-chase-row">
            <div style="font-size:12.5px;color:var(--text-muted);">Hãy nộp bài tập đầu tiên để ghi danh lên Bảng Vàng và bắt đầu leo hạng!</div>
            <button type="button" id="btnChaseRaceNow" class="btn btn-sm btn-primary">⚔ Chiến bài đầu tiên</button>
          </div>
        </div>`;
    }

    rivalChaseHtml = `
      <div class="arena-my-banner">
        <div class="arena-my-left">
          <div class="arena-my-av-wrap">
            ${renderCostumedAvatarSvg({
              username: state.user.username,
              avatarColor: myStats.avatarColor,
              tier: myTier,
              size: 62,
              showRankFrame: true,
              isOnline: true,
              rankPos: myIdx >= 0 ? myIdx + 1 : 0,
            })}
            <span class="arena-my-crest-pin">${renderRankCrestSvg(myTier, 28)}</span>
          </div>
          <div class="arena-my-prog">
            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
              <strong style="font-size:14.5px;color:var(--text-strong);">${escapeHtml(state.myPublicProfile?.displayName || state.user.displayName || state.user.username)}</strong>
              ${myIdx >= 0 ? `<span class="badge badge-AC mono">Hạng #${myIdx + 1}</span>` : ''}
              ${renderRankTitleBadgeHtml(myTier, 0, { compact: false })}
            </div>
            <div class="arena-prog-meta">
              ${myTier.nextTier
                ? `Tiến độ thăng bậc <strong>${escapeHtml(myTier.nextTier.name)}</strong>: còn <strong class="mono" style="color:var(--primary);">${myTier.ptsToNext.toLocaleString('vi-VN')}đ</strong> (hoặc ${myTier.acToNext} AC)`
                : '👑 Đã đạt bậc Rank tối hậu — Thần Thoại Bất Diệt!'}
            </div>
            <div class="arena-xp-bar">
              <div class="arena-xp-fill" style="width:${myTier.progressPct}%;background:${myTier.bgGrad};"></div>
            </div>
          </div>
        </div>
        ${chaseRightHtml}
      </div>`;
  } else {
    rivalChaseHtml = `
      <div class="arena-my-banner is-guest">
        <div style="display:flex;align-items:center;gap:12px;">
          ${renderRankCrestSvg(COMPETITIVE_TIERS[3], 48)}
          <div>
            <strong style="font-size:14.5px;color:var(--text-strong);">⚔ Tham gia Đấu Trường Xếp Hạng HSG·OJ</strong>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">Đăng nhập để nhận Huy Hiệu SVG, chinh phục ${COMPETITIVE_TIERS.length} Bậc Rank khốc liệt, mở khóa ${COMPETITIVE_OUTFITS.length} Trang Phục Chiến Giáp &amp; đua Top cùng cả lớp!</div>
          </div>
        </div>
        <button type="button" id="btnStandingsLogin" class="btn btn-primary btn-sm">🔑 Đăng nhập / Đăng ký ngay</button>
      </div>`;
  }

  // Top-3 Champions Esports Podium
  const top3 = ranked.slice(0, 3);
  const podiumOrder = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
  const podiumRanks = top3.length === 3 ? [2, 1, 3] : top3.map((_, i) => i + 1);
  const podiumHtml = top3.length ? `
    <div class="podium-stage">
      <div class="podium-grid esports-podium-grid">
        ${podiumOrder.map((u, i) => {
          const rk = podiumRanks[i];
          const tier = getCompetitiveTier(u._totalPts, u._totalAc);
          const live = onlineMap.get(u.uid);
          const pts = mode === 'EXAMS' ? u.filteredTotal : (mode === 'ROADMAP' ? u._rmPts : u._totalPts);
          const outfitObj = COMPETITIVE_OUTFITS.find(o => o.id === resolveUserOutfitId(u, tier));
          const rkLabel = rk === 1 ? 'QUÁN QUÂN #1' : rk === 2 ? 'Á QUÂN #2' : 'QUÝ QUÂN #3';
          return `
            <div class="podium-card esports-podium-card rank-${rk} ${tier.tierCls}" style="--pod-delay:${rk === 1 ? 260 : (rk === 2 ? 120 : 190)}ms;">
              <div class="podium-spotlight" aria-hidden="true"></div>
              <div class="podium-sheen" aria-hidden="true"></div>
              ${rk === 1 ? `
                <div class="podium-sparkles" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span><span></span>
                </div>` : ''}
              <div class="podium-top-bar">
                <span class="podium-rk-pill rk-${rk}">${rkLabel}</span>
                ${live ? `<span class="podium-live-badge"><span class="od-live-dot"></span>${live.probCode ? escapeHtml(getProbDisplayCode(live.probCode)) : 'Online'}</span>` : ''}
              </div>

              <a href="#/profile/${encodeURIComponent(u.username)}" class="podium-hero-visual">
                <div class="podium-halo-ring" aria-hidden="true"></div>
                ${renderCostumedAvatarSvg({
                  username: u.username,
                  avatarColor: u.avatarColor,
                  tier,
                  size: rk === 1 ? 104 : 88,
                  showRankFrame: true,
                  isOnline: Boolean(live),
                  rankPos: rk,
                })}
                <div class="podium-crest-float" title="${escapeHtml(tier.name)}">
                  ${renderRankCrestSvg(tier, rk === 1 ? 42 : 36)}
                </div>
              </a>

              <a href="#/profile/${encodeURIComponent(u.username)}" class="podium-name">${escapeHtml(u.displayName || u.username)}</a>
              <div style="margin:3px 0 4px 0;">${renderVipTitlePillHtml(u, tier, { compact: false })}</div>
              <div class="podium-outfit-sub">${escapeHtml(outfitObj?.name || '')}</div>
              ${renderRankTitleBadgeHtml(tier, 0, { compact: false })}
              ${renderHonorBadgesHtml(u, rk - 1, 2)}

              <div class="podium-pts" ${animateEntrance ? `data-count-to="${Number(pts || 0)}" data-count-dec="2" data-count-suffix=" đ"` : ''}>${Number(pts || 0).toFixed(2)} đ</div>
              ${u._bonusPts > 0 ? `<div class="podium-bonus-chip mono">⚡ +${u._bonusPts.toFixed(1)}đ Thưởng Thi</div>` : ''}
              <div class="podium-meta">
                <span>✓ ${u._totalAc} AC</span>
                <span>·</span>
                <span>🔥 ${Number(u.currentStreak || 0)}d</span>
                ${state.user && u.uid !== state.user.uid ? `<span>·</span><button type="button" class="podium-duel-link" data-duel-uid="${escapeHtml(u.uid)}">⚔ So kè</button>` : ''}
              </div>
              <div class="podium-pedestal-base rk-${rk}">
                <span class="pedestal-num">${rk}</span>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>` : '';

  // Ultra-compact Live Online Strip inside the Arena Header (click to expand details & chat)
  const onlineBannerChips = onlineList.slice(0, 3).map(u => {
    const shortName = escapeHtml((u.displayName || u.username).split(/\s+/).slice(-1)[0]);
    return `<a href="#/profile/${encodeURIComponent(u.username)}" class="arena-on-chip"><span class="od-live-dot"></span><span>${shortName}</span></a>`;
  }).join('');

  const rmTotalForArena = getRoadmapOverallStats().total;
  const apexTier = COMPETITIVE_TIERS[COMPETITIVE_TIERS.length - 1];
  $('appRoot').innerHTML = `
    <div class="container standings-arena${animateEntrance ? ' standings-arena-enter' : ''}">
      <div class="arena-masthead">
        <div class="arena-masthead-bg" aria-hidden="true"></div>
        <div class="arena-masthead-main">
          <div style="display:flex;align-items:center;gap:14px;min-width:0;">
            <div class="arena-masthead-crest">${renderRankCrestSvg(apexTier, 62)}</div>
            <div style="min-width:0;">
              <div class="arena-kicker">HSG·OJ COMPETITIVE SEASON 2026 · ${COMPETITIVE_TIERS.length} HARDCORE TIERS</div>
              <h1 class="arena-title">Đấu Trường Xếp Hạng HSG Tin Học</h1>
              <div class="arena-sub">Tích lũy điểm theo độ khó Rate (10–100đ/bài) từ <strong>5 Đề thi cấp Tỉnh</strong> &amp; <strong>${rmTotalForArena.toLocaleString('vi-VN')} bài Lộ trình</strong> · <strong>AC từng Subtask vẫn ăn % điểm</strong> · Chinh phục <strong>${COMPETITIVE_TIERS.length} bậc Rank</strong> · <strong>${COMPETITIVE_OUTFITS.length} Nhân Vật &amp; Giáp</strong> · <strong>${COMPETITIVE_AURAS.length} Hào Quang VFX</strong>!</div>
            </div>
          </div>
          <div class="arena-masthead-actions">
            <button type="button" id="btnOpenArmoryTitles" class="btn btn-sm" style="background:linear-gradient(135deg,#f59e0b,#ec4899);color:#fff;border-color:transparent;">👑 Danh Hiệu &amp; Banner VIP</button>
            <button type="button" id="btnOpenArmory" class="btn btn-sm arena-armory-btn">🎭 ${COMPETITIVE_TIERS.length} Rank &amp; ${COMPETITIVE_OUTFITS.length} Chiến Giáp</button>
            <button type="button" id="btnExportStandingsCsv" class="btn btn-sm arena-ghost-btn">📥 Xuất CSV</button>
          </div>
        </div>
        ${onlineList.length ? `
          <div class="arena-live-strip">
            <span class="arena-live-label"><span class="od-live-dot"></span> <strong>${onlineList.length}</strong> đang online</span>
            <div class="arena-live-chips">${onlineBannerChips}<button type="button" id="btnArenaExpandOnline" class="arena-on-chip">Chi tiết &amp; Chat 💬</button></div>
          </div>` : ''}
      </div>

      ${podiumHtml}

      ${rivalChaseHtml}

      <div class="card lb-table-card">
        <div class="card-hdr" style="margin-bottom:10px;">
          <div class="sub-tabs" style="margin:0;padding:0;border:none;">
            <button type="button" class="sub-tab ${mode === 'TOTAL' ? 'active' : ''}" data-lb-mode="TOTAL">🏆 Tổng điểm tích lũy</button>
            <button type="button" class="sub-tab ${mode === 'ROADMAP' ? 'active' : ''}" data-lb-mode="ROADMAP">🧭 Lộ trình Chuyên đề</button>
            <button type="button" class="sub-tab ${mode === 'EXAMS' ? 'active' : ''}" data-lb-mode="EXAMS">📝 5 Đề thi thử</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${mode === 'EXAMS' ? `
              <select id="lbFilterSel" class="select">
                <option value="ALL" ${examFilter === 'ALL' ? 'selected' : ''}>Tổng hợp 5 Đề (100đ)</option>
                ${state.exams.map(e => `<option value="${e.id}" ${examFilter === e.id ? 'selected' : ''}>Đề ${e.num} (20đ)</option>`).join('')}
              </select>` : ''}
            <span class="mono" style="font-size:12px;color:var(--text-muted);">${ranked.length} thí sinh</span>
          </div>
        </div>

        <div class="table-scroll-wrap">${tableHtml}</div>
      </div>
    </div>`;

  if (animateEntrance) {
    animateCountUpNumbers($('appRoot'));
    const stage = $('appRoot')?.querySelector('.podium-stage');
    if (stage) launchArenaParticlesCanvas(stage, { count: 48, durationMs: 2200 });
  }
  if (playCurtain) {
    playGrandEntranceCurtain({
      kicker: `HSG·OJ COMPETITIVE ARENA · ${COMPETITIVE_TIERS.length} HARDCORE RANKS`,
      title: '⚔ ĐẤU TRƯỜNG XẾP HẠNG HSG·OJ VIP',
      subtitle: `${COMPETITIVE_TIERS.length} Bậc Rank · ${COMPETITIVE_TITLES.length} Danh Hiệu Chat · ${COMPETITIVE_BANNERS.length} Banner VIP · Thưởng ×3 / ×4 / ×10`,
      tier: apexTier,
    });
  }

  $('btnOpenArmory')?.addEventListener('click', () => openMyArmory('outfits'));
  $('btnOpenArmoryTitles')?.addEventListener('click', () => openMyArmory('titles'));
  $('btnStandingsLogin')?.addEventListener('click', () => openAuthModal('register'));
  $('btnChaseRaceNow')?.addEventListener('click', () => getSharedUiCtx().pickRandomUnsolvedProblem());
  $('btnArenaExpandOnline')?.addEventListener('click', () => {
    openChatDockPanel('online');
  });

  document.querySelectorAll('[data-duel-uid]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const targetUid = btn.dataset.duelUid;
      const rvIdx = ranked.findIndex(x => x.uid === targetUid);
      if (rvIdx < 0) return;
      openRivalDuelModal({
        me: myEntry,
        rival: ranked[rvIdx],
        meRank: myIdx >= 0 ? myIdx + 1 : 0,
        rivalRank: rvIdx + 1,
        onPickChallenge: () => getSharedUiCtx().pickRandomUnsolvedProblem(),
      });
    });
  });

  document.querySelectorAll('[data-lb-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filters.lbMode = btn.dataset.lbMode;
      renderStandingsPage(true);
    });
  });
  $('lbFilterSel')?.addEventListener('change', e => { state.filters.lbExam = e.target.value; renderStandingsPage(true); });
  $('btnExportStandingsCsv')?.addEventListener('click', () => {
    const blob = new Blob(['\uFEFF' + csvBuilder()], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `BangXepHang_HSGOJ_${mode}.csv`;
    a.click();
  });
}

// ============================================================================
//  PAGE 6B: PERSONAL PROFILE & 365-DAY ACTIVITY DOT HEATMAP
// ============================================================================
function buildActivityDotHeatmapHtml(activityMap) {
  const act = activityMap || {};
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = toLocalDateKey(today);

  // Build 53 columns ending on current week's Saturday (Sunday = row 0 .. Saturday = row 6)
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - (53 * 7 - 1));

  const weeks = [];
  const monthLabels = [];
  let lastMonth = -1;
  let totalYearSubs = 0;
  let totalYearAc = 0;
  let activeDaysYear = 0;

  const cur = new Date(startDate);
  for (let w = 0; w < 53; w++) {
    const col = [];
    let colMonthLabel = '';
    for (let d = 0; d < 7; d++) {
      const key = toLocalDateKey(cur);
      const isFuture = cur > today;
      const entry = act[key];
      const subs = entry ? Number(entry.subs || 0) : 0;
      const ac = entry ? Number(entry.ac || 0) : 0;
      const pts = entry ? Number(entry.pts || 0) : 0;
      if (!isFuture && subs > 0) {
        totalYearSubs += subs;
        totalYearAc += ac;
        activeDaysYear++;
      }
      if (d === 0 && cur.getMonth() !== lastMonth && !isFuture) {
        lastMonth = cur.getMonth();
        colMonthLabel = `Th${lastMonth + 1}`;
      }
      let lv = 0;
      if (subs >= 10 || ac >= 5) lv = 4;
      else if (subs >= 5 || ac >= 3) lv = 3;
      else if (subs >= 2 || ac >= 1) lv = 2;
      else if (subs >= 1) lv = 1;
      col.push({ key, isFuture, isToday: key === todayKey, subs, ac, pts, lv });
      cur.setDate(cur.getDate() + 1);
    }
    monthLabels.push(colMonthLabel);
    weeks.push(col);
  }

  const streaks = computeActivityStreaks(act);
  const monthsHtml = monthLabels.map(m => `<span>${m}</span>`).join('');
  const colsHtml = weeks.map(col => `
    <div class="heatmap-week-col">
      ${col.map(cell => {
        if (cell.isFuture) return `<span class="hm-dot hm-empty"></span>`;
        const [yy, mm, dd] = cell.key.split('-');
        const label = `${dd}/${mm}/${yy}: ${cell.subs} lượt nộp · ${cell.ac} AC · +${cell.pts.toFixed(1)}đ`;
        return `<button type="button" class="hm-dot lv-${cell.lv}${cell.isToday ? ' hm-today' : ''}" data-hm-day="${cell.key}" data-hm-info="${escapeHtml(label)}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"></button>`;
      }).join('')}
    </div>`).join('');

  return {
    streaks,
    activeDaysYear,
    totalYearSubs,
    totalYearAc,
    html: `
      <div class="heatmap-card">
        <div class="heatmap-hdr">
          <div>
            <h2 class="card-title" style="margin:0;">🟢 Bản đồ chấm hoạt động 365 ngày (Map Dot Chăm Chỉ)</h2>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">
              Mỗi chấm tròn đại diện 1 ngày luyện tập — di chuột hoặc chạm vào từng chấm để xem chi tiết!
            </div>
          </div>
          <div class="heatmap-stats-pills">
            <span class="tag-chip mono">📅 ${activeDaysYear} ngày hoạt động</span>
            <span class="streak-chip">🔥 Chuỗi: ${streaks.currentStreak} ngày</span>
            <span class="tag-chip mono">🏆 Kỷ lục: ${streaks.maxStreak} ngày</span>
          </div>
        </div>
        <div class="heatmap-scroll">
          <div class="heatmap-board">
            <div class="heatmap-months">${monthsHtml}</div>
            <div class="heatmap-main">
              <div class="heatmap-weekdays">
                <span>CN</span><span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span>
              </div>
              <div class="heatmap-weeks">${colsHtml}</div>
            </div>
          </div>
        </div>
        <div class="heatmap-footer">
          <div id="hmInspectBox" class="mono" style="font-weight:700;color:var(--text-strong);">
            📊 Trong 12 tháng qua: ${totalYearSubs} lượt nộp · ${totalYearAc} lần AC · ${activeDaysYear} ngày chăm chỉ
          </div>
          <div class="heatmap-legend">
            <span>Ít</span>
            <span class="hm-dot lv-0" title="0 lượt"></span>
            <span class="hm-dot lv-1" title="1 lượt"></span>
            <span class="hm-dot lv-2" title="2–4 lượt / 1–2 AC"></span>
            <span class="hm-dot lv-3" title="5–9 lượt / 3–4 AC"></span>
            <span class="hm-dot lv-4" title="10+ lượt / 5+ AC"></span>
            <span>Siêu chăm</span>
          </div>
        </div>
      </div>`,
  };
}

async function renderProfilePage(usernameParam = '') {
  const root = $('appRoot');
  const cleanTarget = String(usernameParam || '').trim().toLowerCase();
  const isViewingSelf = !cleanTarget || (state.user && state.user.username === cleanTarget);

  root.innerHTML = `<div class="container"><div class="card" style="text-align:center;padding:34px;color:var(--text-muted);">⏳ Đang tải Hồ sơ &amp; Bản đồ chăm chỉ...</div></div>`;

  let prof = null;
  let recentSubs = [];
  let isGuestPreview = false;

  if (cleanTarget && !isViewingSelf) {
    prof = await fetchPublicProfileByUsername(cleanTarget).catch(() => null);
    if (!prof) {
      root.innerHTML = `<div class="container"><div class="card" style="text-align:center;padding:32px;"><h3>Không tìm thấy thí sinh @${escapeHtml(cleanTarget)}</h3><p style="color:var(--text-muted);">Tài khoản này chưa tồn tại hoặc chưa có dữ liệu trên hệ thống.</p><a href="#/standings" class="btn btn-primary btn-sm">← Quay lại Bảng xếp hạng</a></div></div>`;
      return;
    }
    recentSubs = await fetchUserRecentSubmissions(prof.uid, 20).catch(() => []);
  } else if (state.user) {
    const cloudProf = await fetchPublicProfileByUid(state.user.uid, true).catch(() => null);
    // Cloud RTDB is the single authoritative source of truth (never let stale localStorage overwrite Cloud!)
    const examScores = {};
    for (const [k, v] of Object.entries(cloudProf?.examScores || {})) examScores[k] = Number(v || 0);
    for (const [k, v] of Object.entries(state.user.bestScores || {})) {
      examScores[k] = Math.max(Number(examScores[k] || 0), Number(v || 0));
    }
    const roadmapScores = cloudProf
      ? { ...(cloudProf.roadmapScores || {}) }
      : { ...(state.roadmapProgress?.scores || {}) };
    const roadmapDone = cloudProf
      ? { ...(cloudProf.roadmapDone || {}) }
      : { ...(state.roadmapProgress?.done || {}) };
    const mergedActivity = cloudProf?.activity
      ? { ...cloudProf.activity }
      : { ...(state.localActivity || {}) };
    const examPts = Number(Object.values(examScores).reduce((s, v) => s + (Number(v) || 0), 0).toFixed(2));
    const rmPts = Number(Object.values(roadmapScores).reduce((s, v) => s + (Number(v) || 0), 0).toFixed(2));
    const examSolved = cloudProf
      ? Number(cloudProf.examSolved || 0)
      : Object.values(state.user.acProblems || {}).filter(Boolean).length;
    const rmSolved = Object.values(roadmapDone).filter(Boolean).length;
    const st = computeActivityStreaks(mergedActivity);

    prof = {
      uid: state.user.uid,
      username: state.user.username,
      displayName: cloudProf?.displayName || state.user.displayName || state.user.username,
      bio: cloudProf?.bio || '',
      school: cloudProf?.school || '',
      targetGoal: cloudProf?.targetGoal || 'Chinh phục Giải HSG Tin học THPT',
      avatarColor: cloudProf?.avatarColor || '#2563eb',
      joinedAt: cloudProf?.joinedAt || state.user.createdAt || new Date().toISOString(),
      totalPoints: cloudProf ? Number(cloudProf.totalPoints ?? (examPts + rmPts)) : Number((examPts + rmPts).toFixed(2)),
      examPoints: cloudProf ? Number(cloudProf.examPoints ?? examPts) : examPts,
      roadmapPoints: cloudProf ? Number(cloudProf.roadmapPoints ?? rmPts) : rmPts,
      solvedCount: cloudProf ? Number(cloudProf.solvedCount ?? (examSolved + rmSolved)) : (examSolved + rmSolved),
      examSolved,
      roadmapSolved: rmSolved,
      totalSubs: Number(cloudProf?.totalSubs || Object.values(mergedActivity).reduce((s, a) => s + Number(a.subs || 0), 0)),
      acSubs: Number(cloudProf?.acSubs || Object.values(mergedActivity).reduce((s, a) => s + Number(a.ac || 0), 0)),
      currentStreak: st.currentStreak,
      maxStreak: Math.max(Number(cloudProf?.maxStreak || 0), st.maxStreak),
      examScores,
      roadmapScores,
      roadmapDone,
      activity: mergedActivity,
    };
    state.myPublicProfile = cloudProf || prof;
    recentSubs = await fetchUserRecentSubmissions(state.user.uid, 20).catch(() => []);
  } else {
    // Guest local preview mode (still shows real local heatmap & roadmap progress!)
    isGuestPreview = true;
    const rmScores = state.roadmapProgress?.scores || {};
    const rmDone = state.roadmapProgress?.done || {};
    const rmPts = Object.values(rmScores).reduce((s, v) => s + (Number(v) || 0), 0);
    const rmSolved = Object.values(rmDone).filter(Boolean).length;
    const st = computeActivityStreaks(state.localActivity || {});
    prof = {
      uid: '',
      username: 'khach_luyen_tap',
      displayName: 'Khách Luyện Tập (Chưa đăng nhập)',
      bio: 'Đăng nhập hoặc đăng ký tài khoản để lưu hồ sơ vĩnh viễn trên Cloud và ghi danh Bảng xếp hạng lớp!',
      school: 'HSG·OJ Local Mode',
      targetGoal: 'Giải HSG Tin học THPT',
      avatarColor: '#0d9488',
      joinedAt: new Date().toISOString(),
      totalPoints: Number(rmPts.toFixed(2)),
      examPoints: 0,
      roadmapPoints: Number(rmPts.toFixed(2)),
      solvedCount: rmSolved,
      examSolved: 0,
      roadmapSolved: rmSolved,
      totalSubs: Object.values(state.localActivity || {}).reduce((s, a) => s + Number(a.subs || 0), 0),
      acSubs: Object.values(state.localActivity || {}).reduce((s, a) => s + Number(a.ac || 0), 0),
      currentStreak: st.currentStreak,
      maxStreak: st.maxStreak,
      examScores: {},
      roadmapScores: rmScores,
      roadmapDone: rmDone,
      activity: state.localActivity || {},
    };
    recentSubs = Object.values(state.roadmapSubs || {}).flat().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 15);
  }

  if (state.route.page !== 'profile') return;

  if (!state.communityStats) {
    await ensureCommunityStatsLoaded(false).catch(() => {});
    if (state.route.page !== 'profile') return;
  }

  const profBonusInfo = getUserContestBonusInfo(prof.uid);
  const profEff = computeEffectiveUserPoints(prof, profBonusInfo);
  const profBonus = { ...profBonusInfo, contestBonusPoints: profEff.bonusPts, realExamAcCount: profEff.realExamAcCount };
  const profEffectiveTotal = profEff.totalPts;
  const rt = getCompetitiveTier(profEffectiveTotal, prof.solvedCount);
  const profBanner = resolveUserBanner(prof, rt, { isAdmin: isViewingSelf && isAdmin() });
  const avMeta = parseAvatarColorMeta(prof.avatarColor, prof.username);
  const avBg = avMeta.color;
  const liveProf = prof.uid ? getOnlineByUidMap().get(prof.uid) : null;
  const acRate = prof.totalSubs > 0 ? Math.round((prof.acSubs / prof.totalSubs) * 100) : 0;
  const sortedLb = [...state.leaderboard].sort((a, b) => {
    const ea = computeEffectiveUserPoints(a, getUserContestBonusInfo(a.uid)).totalPts;
    const eb = computeEffectiveUserPoints(b, getUserContestBonusInfo(b.uid)).totalPts;
    return eb - ea || String(a.username || '').localeCompare(String(b.username || ''));
  });
  const lbRankIdx = sortedLb.findIndex(x => x.username === prof.username);
  const rankDisplay = lbRankIdx >= 0 ? `#${lbRankIdx + 1}` : '—';

  const hm = buildActivityDotHeatmapHtml(prof.activity);

  // Chapter mastery breakdown
  const chapters = (state.roadmapData?.chapters || []).filter(c => c.ready);
  const chMasteryHtml = chapters.map(ch => {
    let tot = 0, ac = 0, pts = 0;
    for (const l of (ch.lessons || [])) {
      for (const p of (l.problems || [])) {
        tot++;
        if (prof.roadmapDone?.[p.code]) ac++;
        pts += Number(prof.roadmapScores?.[p.code] || 0);
      }
    }
    const pct = tot ? Math.round((ac / tot) * 100) : 0;
    return `
      <div class="chapter-mastery-row">
        <div class="chapter-mastery-top">
          <a href="#/roadmap/${ch.id}" style="font-weight:700;color:var(--text-strong);text-decoration:none;">
            ${escapeHtml(ch.icon || '📘')} C${String(ch.num).padStart(2, '0')}: ${escapeHtml(ch.shortTitle || ch.title)}
          </a>
          <span class="mono" style="font-size:12px;color:var(--text-muted);">${ac}/${tot} AC · <strong>${pts.toFixed(0)}đ</strong></span>
        </div>
        <div class="progress-bar" style="height:6px;margin-top:2px;">
          <div class="progress-fill" style="width:${pct}%;background:${ch.color || 'var(--primary)'};"></div>
        </div>
      </div>`;
  }).join('');

  // Rating tier breakdown
  const tierDefs = state.roadmapData?.ratingLegend || [];
  const tierStats = new Map(tierDefs.map(t => [t.cls, { ...t, total: 0, done: 0 }]));
  for (const [, entry] of state.roadmapProblemsMap.entries()) {
    const slot = tierStats.get(entry.meta.tierClass);
    if (slot) {
      slot.total++;
      if (prof.roadmapDone?.[entry.meta.code]) slot.done++;
    }
  }
  const tierBarsHtml = Array.from(tierStats.values()).map(t => {
    const pct = t.total ? Math.round((t.done / t.total) * 100) : 0;
    return `
      <div class="chapter-mastery-row">
        <div class="chapter-mastery-top">
          <span class="rate-pill ${t.cls}"><span class="elo">${escapeHtml(t.range)}</span><span>${escapeHtml(t.tier)}</span></span>
          <span class="mono" style="font-size:12px;"><strong>${t.done}</strong> / ${t.total} (${pct}%)</span>
        </div>
        <div class="progress-bar" style="height:6px;margin-top:2px;">
          <div class="progress-fill" style="width:${pct}%;"></div>
        </div>
      </div>`;
  }).join('');

  // Solved badges wall (Official exams + Roadmap)
  const solvedChips = [];
  for (const ex of state.exams) {
    for (const p of ex.problems) {
      const sc = Number(prof.examScores?.[p.code] || 0);
      const maxP = parseFloat(String(p.points).replace(',', '.')) || 7;
      if (sc >= maxP - 1e-6) solvedChips.push(`<a href="#/problem/${p.code}" class="solved-chip" title="Đề ${ex.num}: ${sc}/${maxP}đ">✓ ${p.code}</a>`);
      else if (sc > 0) solvedChips.push(`<a href="#/problem/${p.code}" class="solved-chip partial" title="Đề ${ex.num}: ${sc}/${maxP}đ">${p.code} (${sc.toFixed(1)})</a>`);
    }
  }
  const rmCodes = Object.keys(prof.roadmapScores || {}).sort();
  for (const code of rmCodes) {
    const sc = Number(prof.roadmapScores[code] || 0);
    const maxP = getRoadmapProblemMaxPoints(code);
    const done = Boolean(prof.roadmapDone?.[code] || sc >= maxP - 1e-6);
    const dc = getProbDisplayCode(code);
    const scFmt = sc.toFixed(Math.abs(sc - Math.round(sc)) < 1e-6 ? 0 : 1);
    if (done) solvedChips.push(`<a href="#/problem/${code}" class="solved-chip" title="${escapeHtml(dc)}: ${scFmt}/${maxP}đ">✓ ${escapeHtml(dc)}</a>`);
    else if (sc > 0) solvedChips.push(`<a href="#/problem/${code}" class="solved-chip partial" title="${escapeHtml(dc)}: ${scFmt}/${maxP}đ">${escapeHtml(dc)} (${scFmt}/${maxP}đ)</a>`);
  }

  const recentRowsHtml = recentSubs.map(s => {
    const sm = parseSubmissionScoreMode(s.scoreMode);
    return `
    <tr>
      <td class="mono"><a href="#/problem/${s.probCode}" class="prob-alias-pill" style="text-decoration:none;">${escapeHtml(getProbDisplayCode(s.probCode))}</a></td>
      <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
      <td class="tc mono"><strong>${Number(s.earnedPoints).toFixed(1)}/${Number(s.maxPoints).toFixed(0)}</strong>${sm.multiplier > 1 ? ` <span class="cm-mult-pill ${sm.mode.badgeCls}">×${sm.multiplier}</span>` : ''}</td>
      <td class="tc mono">${formatSolveDuration(sm.solveSec)}</td>
      <td class="tc mono">${s.acTests}/${s.totalTests}</td>
      <td style="font-size:12px;color:var(--text-muted);">${new Date(s.createdAt).toLocaleString('vi-VN')}</td>
    </tr>`;
  }).join('');

  const avatarPalette = ['#2563eb', '#0d9488', '#7c3aed', '#db2777', '#ea580c', '#059669', '#4f46e5', '#dc2626'];

  root.innerHTML = `
    <div class="container">
      <div class="profile-hero vip-profile-banner ${profBanner.cls}" style="${buildBannerStyleAttr(profBanner)}">
        <div class="profile-hero-inner">
          <div class="profile-ident">
            <div class="profile-avatar-stage">
              ${renderCostumedAvatarSvg({
                username: prof.username,
                avatarColor: prof.avatarColor,
                tier: rt,
                size: 92,
                showRankFrame: true,
                isOnline: Boolean(liveProf),
                rankPos: lbRankIdx >= 0 ? lbRankIdx + 1 : 0,
              })}
              <span class="profile-crest-badge" title="${escapeHtml(rt.name)}">${renderRankCrestSvg(rt, 36)}</span>
            </div>
            <div>
              <div class="profile-name-row">
                <h1>${escapeHtml(prof.displayName)}</h1>
                ${renderVipTitlePillHtml(prof, rt, { compact: false, isAdmin: isViewingSelf && isAdmin() })}
                ${renderRankTitleBadgeHtml(rt, 0, { compact: false })}
                ${rankDisplay !== '—' ? `<span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;">Hạng ${rankDisplay}</span>` : ''}
                ${liveProf ? `<span class="podium-live-badge"><span class="od-live-dot"></span>${liveProf.probCode ? `Đang làm ${escapeHtml(liveProf.probCode)}` : 'Đang online'}</span>` : ''}
              </div>
              <div style="margin:4px 0;">${renderHonorBadgesHtml(prof, lbRankIdx, 4)}</div>
              <div class="profile-sub-meta">
                <span class="mono">@${escapeHtml(prof.username)}</span>
                ${prof.school ? `<span>🏫 ${escapeHtml(prof.school)}</span>` : ''}
                ${prof.targetGoal ? `<span>🎯 ${escapeHtml(prof.targetGoal)}</span>` : ''}
              </div>
              ${prof.bio ? `<p class="profile-bio">${escapeHtml(prof.bio)}</p>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" id="btnProfileSpotlight" class="btn btn-sm armory-spotlight-btn" title="Xem nhân vật &amp; hào quang toàn màn hình">🌟 Spotlight</button>
            ${isGuestPreview ? `<button type="button" id="btnProfileLogin" class="btn" style="background:#f59e0b;color:#fff;border-color:#f59e0b;">🔑 Đăng nhập để lưu Cloud</button>` : ''}
            ${(!isGuestPreview && isViewingSelf) ? `
              <button type="button" id="btnProfileArmory" class="btn btn-sm arena-armory-btn">👑 Tủ Đồ VIP · Giáp · VFX</button>
              <button type="button" id="btnToggleEditProfile" class="btn btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;border-color:rgba(255,255,255,0.4);">✏ Chỉnh sửa</button>
              <button type="button" id="btnSyncLocalCloud" class="btn btn-sm" style="background:#10b981;color:#fff;border-color:#10b981;" title="Tải lại điểm số chính thức đã xác thực từ Firebase">☁ Làm mới BXH</button>
            ` : `
              ${prof.uid ? `<button type="button" id="btnProfileDirectChat" class="btn btn-sm" style="background:#2563eb;color:#fff;border-color:#3b82f6;">💬 Nhắn tin</button>` : ''}
              <a href="#/standings" class="btn btn-sm" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.35);">← Bảng xếp hạng</a>`}
            ${(isAdmin() && prof.uid) ? `<a href="#/admin/${encodeURIComponent(prof.uid)}" class="btn btn-sm" style="background:#f59e0b;color:#fff;border-color:#f59e0b;">⚙ Quản lý HS này</a>` : ''}
          </div>
        </div>
      </div>

      ${(!isGuestPreview && isViewingSelf) ? `
        <div id="editProfileCard" class="card" style="display:none;margin-bottom:18px;">
          <div class="card-hdr">
            <h2 class="card-title">✏ Tùy chỉnh Hồ sơ Cá nhân (Lưu tức thì trên RTDB)</h2>
            <button type="button" id="btnCloseEditProfile" class="btn btn-sm">Đóng</button>
          </div>
          <form id="editProfileForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
            <div class="form-group" style="margin:0;">
              <label>Tên hiển thị</label>
              <input id="epDisplayName" class="input" maxlength="50" value="${escapeHtml(prof.displayName)}" required />
            </div>
            <div class="form-group" style="margin:0;">
              <label>Trường / Lớp</label>
              <input id="epSchool" class="input" maxlength="80" placeholder="vd: THPT Chuyên..." value="${escapeHtml(prof.school || '')}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label>Mục tiêu luyện thi</label>
              <input id="epGoal" class="input" maxlength="80" placeholder="vd: Giải Nhất HSG Tỉnh" value="${escapeHtml(prof.targetGoal || '')}" />
            </div>
            <div class="form-group" style="margin:0;">
              <label>Màu đại diện Avatar</label>
              <div class="color-swatch-row" id="epColorRow">
                ${avatarPalette.map(c => `<button type="button" class="color-swatch ${avBg.toLowerCase() === c ? 'active' : ''}" data-pick-color="${c}" style="background:${c};"></button>`).join('')}
              </div>
              <input id="epColorVal" type="hidden" value="${escapeHtml(avBg)}" />
            </div>
            <div class="form-group" style="margin:0;grid-column:1 / -1;">
              <label>Giới thiệu bản thân (Bio)</label>
              <input id="epBio" class="input" maxlength="160" placeholder="Đôi dòng giới thiệu hoặc câu nói yêu thích..." value="${escapeHtml(prof.bio || '')}" />
            </div>
            <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;gap:8px;">
              <button type="submit" id="btnSaveProfileMeta" class="btn btn-primary">💾 Lưu Hồ sơ</button>
            </div>
          </form>
        </div>` : ''}

      <div class="profile-kpi-grid">
        <div class="profile-kpi">
          <span class="kpi-lbl">🏆 Tổng điểm Xếp hạng</span>
          <span class="kpi-val" style="color:var(--primary);">${profEffectiveTotal.toFixed(2)} đ</span>
          <span class="kpi-sub">Gốc: ${Number(prof.totalPoints || 0).toFixed(1)}đ${profBonus.contestBonusPoints > 0 ? ` · <strong style="color:#ea580c;">+${profBonus.contestBonusPoints.toFixed(1)}đ Thi (×3/×4/×10)</strong>` : ''}</span>
        </div>
        <div class="profile-kpi">
          <span class="kpi-lbl">✅ Tổng số bài đạt AC</span>
          <span class="kpi-val" style="color:var(--success);">${prof.solvedCount} bài</span>
          <span class="kpi-sub">${prof.examSolved}/15 Đề · ${prof.roadmapSolved}/${state.roadmapProblemsMap.size} LT${profBonus.realExamAcCount > 0 ? ` · 🛡 ${profBonus.realExamAcCount} AC Thi Thật` : ''}</span>
        </div>
        <div class="profile-kpi">
          <span class="kpi-lbl">🔥 Độ chăm chỉ (Streak)</span>
          <span class="kpi-val" style="color:#ea580c;">${hm.streaks.currentStreak} ngày</span>
          <span class="kpi-sub">Kỷ lục: ${Math.max(Number(prof.maxStreak || 0), hm.streaks.maxStreak)} ngày · ${hm.activeDaysYear} ngày/năm</span>
        </div>
        <div class="profile-kpi">
          <span class="kpi-lbl">⚡ Chính xác &amp; Tốc độ</span>
          <span class="kpi-val">${acRate}%</span>
          <span class="kpi-sub">${prof.acSubs}/${prof.totalSubs} nộp${profBonus.avgSolveSec > 0 ? ` · ⏱ TB ${formatSolveDuration(profBonus.avgSolveSec)}/AC` : ''}</span>
        </div>
      </div>

      ${hm.html}

      <div class="profile-grid-2">
        <div class="card">
          <div class="card-hdr">
            <h2 class="card-title">📊 Độ thành thạo theo Chương Lộ trình</h2>
            <a href="#/roadmap" class="btn btn-sm btn-soft">Luyện tiếp →</a>
          </div>
          ${chMasteryHtml}
        </div>
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="card" style="margin-bottom:0;">
            <div class="card-hdr"><h2 class="card-title">🎯 Phân bố theo mức Rate</h2></div>
            ${tierBarsHtml}
          </div>
          <div class="card" style="margin-bottom:0;">
            <div class="card-hdr"><h2 class="card-title">🏅 Bảng thành tích bài đã giải (${solvedChips.length})</h2></div>
            ${solvedChips.length
              ? `<div class="solved-wall">${solvedChips.join('')}</div>`
              : `<p style="color:var(--text-muted);font-size:13px;margin:0;">Chưa có bài nào được chấm điểm. Hãy bắt đầu từ <a href="#/problem/B01_01">B01_01</a> hoặc <a href="#/problem/CHIA3">CHIA3</a>!</p>`}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">🕒 Lịch sử nộp bài gần đây</h2>
          <a href="#/submissions" class="btn btn-sm btn-soft">Xem toàn hệ thống →</a>
        </div>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead><tr><th>Mã bài</th><th class="tc">Kết quả</th><th class="tc">Điểm · Hệ số</th><th class="tc">⏱ Làm</th><th class="tc">Tests</th><th>Thời điểm</th></tr></thead>
            <tbody>${recentRowsHtml || '<tr><td colspan="6" class="tc" style="padding:20px;color:var(--text-muted);">Chưa có lượt nộp nào gần đây.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    </div>`;

  // Interactive dot hover / click inspection on 365-day Activity Dot Heatmap
  const inspectBox = $('hmInspectBox');
  root.querySelectorAll('[data-hm-day]').forEach(dot => {
    const showInfo = () => {
      if (inspectBox) inspectBox.textContent = `📅 ${dot.dataset.hmInfo}`;
    };
    dot.addEventListener('mouseenter', showInfo);
    dot.addEventListener('click', () => {
      root.querySelectorAll('.hm-dot.hm-active-focus').forEach(x => x.classList.remove('hm-active-focus'));
      dot.classList.add('hm-active-focus');
      showInfo();
    });
  });

  $('btnProfileSpotlight')?.addEventListener('click', () => {
    openHeroShowcaseOverlay({
      displayName: prof.displayName || prof.username,
      username: prof.username,
      avatarColor: prof.avatarColor,
      tier: rt,
      totalPoints: profEffectiveTotal,
      solvedCount: prof.solvedCount,
      isAdmin: (isViewingSelf && isAdmin()) || prof.role === 'admin',
    });
  });
  $('btnProfileLogin')?.addEventListener('click', () => openAuthModal('register'));
  $('btnProfileArmory')?.addEventListener('click', () => openMyArmory());
  $('btnProfileDirectChat')?.addEventListener('click', () => {
    if (!prof.uid) return;
    openDirectChatWithUser({
      uid: prof.uid,
      username: prof.username,
      displayName: prof.displayName,
      avatarColor: prof.avatarColor,
      totalPoints: prof.totalPoints,
      solvedCount: prof.solvedCount,
    });
  });

  $('btnToggleEditProfile')?.addEventListener('click', () => {
    const c = $('editProfileCard');
    if (c) c.style.display = c.style.display === 'none' ? 'block' : 'none';
  });
  $('btnCloseEditProfile')?.addEventListener('click', () => {
    if ($('editProfileCard')) $('editProfileCard').style.display = 'none';
  });
  root.querySelectorAll('[data-pick-color]').forEach(sw => {
    sw.addEventListener('click', () => {
      root.querySelectorAll('[data-pick-color]').forEach(x => x.classList.remove('active'));
      sw.classList.add('active');
      if ($('epColorVal')) $('epColorVal').value = sw.dataset.pickColor;
    });
  });
  $('editProfileForm')?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('btnSaveProfileMeta');
    btn.disabled = true;
    try {
      const curOutfit = avMeta.outfitId || resolveUserOutfitId(prof, rt);
      const updated = await updateMyPublicProfileMeta(state.user, {
        displayName: $('epDisplayName').value,
        school: $('epSchool').value,
        targetGoal: $('epGoal').value,
        bio: $('epBio').value,
        avatarColor: packAvatarColorMeta($('epColorVal').value, curOutfit, avMeta.titleId, avMeta.bannerId, avMeta.auraId),
      });
      state.myPublicProfile = updated;
      syncCurrentUserPresence();
      renderAuthHeader();
      showToast('✅ Đã lưu Hồ sơ cá nhân lên Firebase RTDB!', 'ok', 2200);
      renderProfilePage('');
    } catch (err) {
      showToast('⚠ Lỗi lưu hồ sơ: ' + err.message, 'warn', 3200);
    } finally {
      btn.disabled = false;
    }
  });
  $('btnSyncLocalCloud')?.addEventListener('click', async () => {
    const btn = $('btnSyncLocalCloud');
    btn.disabled = true;
    try {
      const updated = await syncLocalRoadmapToCloudProfile(state.user);
      if (updated) state.myPublicProfile = updated;
      showToast('☁ Đã làm mới điểm số chính thức từ Firebase!', 'ok', 2400);
      renderProfilePage('');
    } catch (err) {
      showToast('⚠ Lỗi làm mới: ' + err.message, 'warn', 3200);
    } finally {
      btn.disabled = false;
    }
  });
}

// ============================================================================
//  PAGE 7: ADMIN TEACHER CONTROL CENTER (LAZY-LOADED MODULE · 0 FS READS FIRST)
// ============================================================================
let adminModulePromise = null;
async function renderAdminPage(routeParam = '') {
  const root = $('appRoot');
  if (!isAdmin()) {
    root.innerHTML = `<div class="container"><div class="card"><h2 class="card-title">Truy cập bị từ chối</h2><p>Chỉ tài khoản <strong>Giáo viên (Admin)</strong> mới có quyền truy cập Trung tâm Quản trị Học sinh &amp; Hệ thống.</p></div></div>`;
    return;
  }

  try {
    if (!adminModulePromise) {
      root.innerHTML = `<div class="container-wide"><div class="card" style="text-align:center;padding:34px;color:var(--text-muted);">⏳ Đang nạp mô-đun Trung tâm Quản trị...</div></div>`;
      adminModulePromise = import('./admin.js?v=20270102a');
    }
    const { renderAdminDashboard } = await adminModulePromise;
    if (state.route.page !== 'admin') return;
    await renderAdminDashboard(root, {
      state,
      isAdmin,
      escapeHtml,
      showToast,
      getRankTitleInfo,
      getAvatarBg,
      getMyTotalStats,
      generateStrongSecretKey,
      buildActivityDotHeatmapHtml,
      openSubmissionDetailModal,
      navigate,
    }, routeParam);
  } catch (err) {
    adminModulePromise = null;
    root.innerHTML = `<div class="container"><div class="card"><h2 class="card-title">Lỗi tải trang Quản trị</h2><p class="err-text">${escapeHtml(err.message)}</p></div></div>`;
  }
}

// ============================================================================
//  PAGE 8: ADMIN LIVE EXAM PROCTORING MONITOR (REALTIME RTDB STREAM)
// ============================================================================
function proctorStatusBadge(status) {
  if (status === 'active') return '<span class="badge badge-AC">● Đang thi</span>';
  if (status === 'warning') return '<span class="badge badge-TLE">⚠ Cảnh báo</span>';
  if (status === 'locked') return '<span class="badge badge-WA">🔒 Khóa vi phạm</span>';
  if (status === 'disconnected') return '<span class="badge badge-RTE">⚫ Mất kết nối</span>';
  return '<span class="badge badge-locked">✓ Đã kết thúc</span>';
}

function renderProctorPage() {
  const root = $('appRoot');
  if (!isAdmin()) {
    root.innerHTML = `<div class="container"><div class="card"><h2 class="card-title">Truy cập bị từ chối</h2><p>Chỉ <strong>Giáo viên (Admin)</strong> mới được phép truy cập Phòng Giám Sát Thi Trực Tuyến.</p></div></div>`;
    return;
  }

  root.innerHTML = `
    <div class="container-wide">
      <div class="card" style="margin-bottom:14px;">
        <div class="card-hdr" style="margin-bottom:0;padding-bottom:0;border:none;">
          <div>
            <h2 class="card-title">👁 Phòng Giám Sát Thi Thật Trực Tuyến (Firebase RTDB Realtime)</h2>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">
              Quan sát trực tiếp mã nguồn C++17 thí sinh đang gõ, trạng thái toàn màn hình &amp; nhật ký vi phạm theo thời gian thực (0 Firestore reads).
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="proctorFilterSel" class="select">
              <option value="ALL" ${state.proctorFilter === 'ALL' ? 'selected' : ''}>Tất cả phiên thi</option>
              <option value="LIVE" ${state.proctorFilter === 'LIVE' ? 'selected' : ''}>Đang thi / Cảnh báo / Khóa</option>
              <option value="FLAGGED" ${state.proctorFilter === 'FLAGGED' ? 'selected' : ''}>Chỉ thí sinh có vi phạm</option>
              <option value="FINISHED" ${state.proctorFilter === 'FINISHED' ? 'selected' : ''}>Đã kết thúc</option>
            </select>
            <span id="proctorLiveCountPill" class="quota-pill">● 0 thí sinh trực tuyến</span>
          </div>
        </div>
      </div>

      <div class="proctor-split">
        <!-- LEFT: LIVE EXAMINEES LIST -->
        <div class="card" style="padding:14px;">
          <div style="font-weight:800;font-size:13.5px;color:var(--text-strong);margin-bottom:10px;">Danh sách Thí sinh (<span id="proctorListCount">0</span>)</div>
          <div id="proctorStudentList" class="proctor-student-list">
            <p style="color:var(--text-muted);font-size:13px;">Đang kết nối luồng giám sát RTDB...</p>
          </div>
        </div>

        <!-- RIGHT: LIVE STREAMING CODE & VIOLATION VIEWER -->
        <div class="card" id="proctorInspectorCard" style="padding:16px 18px;">
          <div id="proctorInspectorEmpty" style="text-align:center;padding:42px 16px;color:var(--text-muted);">
            <div style="font-size:34px;margin-bottom:8px;">👁</div>
            <strong>Chọn một thí sinh bên trái để quan sát màn hình code trực tiếp</strong>
            <p style="font-size:13px;margin:6px 0 0 0;">Khi thí sinh vào <em>Kỳ thi → 🛡 Thi thật</em>, code đang gõ &amp; nhật ký chống gian lận sẽ xuất hiện tự động tại đây.</p>
          </div>

          <div id="proctorInspectorActive" style="display:none;">
            <div id="proctorHeaderMeta" style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--border);margin-bottom:10px;"></div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
              <input id="proctorWarnMsgInput" class="input" style="flex:1;min-width:200px;" placeholder="Nhập lời nhắc gửi trực tiếp tới màn hình thí sinh..." />
              <button type="button" id="btnProctorSendWarn" class="btn btn-sm btn-primary">💬 Gửi cảnh báo</button>
              <button type="button" id="btnProctorUnlock" class="btn btn-sm btn-success">🔓 Gỡ khóa</button>
              <button type="button" id="btnProctorForceFinish" class="btn btn-sm btn-danger">⛔ Thu bài</button>
              <button type="button" id="btnProctorDelete" class="btn btn-sm" title="Xóa bản ghi phiên thi này">🗑 Xóa phiên</button>
            </div>

            <div id="proctorProbTabs" class="sub-tabs" style="margin-top:0;margin-bottom:10px;"></div>

            <div class="cm-readonly-wrap cm-proctor-live" style="margin-bottom:12px;">
              <div id="proctorCodeCmHost"></div>
            </div>

            <div style="font-weight:800;font-size:13px;color:var(--text-strong);margin-bottom:6px;">
              Nhật ký vi phạm chống gian lận (<span id="proctorViolCountLabel">0</span>)
            </div>
            <div id="proctorViolationLog" class="violation-log-box"></div>
          </div>
        </div>
      </div>
    </div>`;

  // Mount persistent read-only CodeMirror instance once (never destroys scroll on live updates!)
  state.proctorCm = window.CodeMirror($('proctorCodeCmHost'), {
    value: '// Đang chờ dữ liệu mã nguồn trực tiếp từ thí sinh...',
    mode: 'text/x-c++src',
    theme: document.body.classList.contains('dark-theme') ? 'dracula' : 'eclipse',
    readOnly: true,
    lineNumbers: true,
    viewportMargin: 20,
  });

  $('proctorFilterSel').addEventListener('change', e => {
    state.proctorFilter = e.target.value;
    updateProctorDashboardInPlace();
  });

  $('btnProctorSendWarn').addEventListener('click', async () => {
    if (!state.proctorSelectedUid) return;
    const msg = $('proctorWarnMsgInput').value.trim() || 'Giám thị nhắc nhở: Vui lòng giữ nguyên màn hình thi và không gian lận!';
    await adminSendExamAction(state.proctorSelectedUid, { type: 'warn', message: msg });
    $('proctorWarnMsgInput').value = '';
    showToast('💬 Đã gửi cảnh báo trực tiếp tới thí sinh!', 'ok', 2000);
  });

  $('btnProctorUnlock').addEventListener('click', async () => {
    if (!state.proctorSelectedUid) return;
    await adminSendExamAction(state.proctorSelectedUid, { type: 'unlock', message: 'Giám thị đã mở khóa bài thi.' });
    showToast('🔓 Đã mở khóa bài thi cho thí sinh!', 'ok', 2000);
  });

  $('btnProctorForceFinish').addEventListener('click', async () => {
    if (!state.proctorSelectedUid) return;
    await adminSendExamAction(state.proctorSelectedUid, { type: 'force_finish', message: 'Giám thị đã đình chỉ và thu bài thi.' });
    showToast('⛔ Đã gửi lệnh thu bài trực tiếp!', 'warn', 2400);
  });

  $('btnProctorDelete').addEventListener('click', async () => {
    if (!state.proctorSelectedUid) return;
    const uid = state.proctorSelectedUid;
    state.proctorSelectedUid = null;
    state.proctorViewingProb = null;
    await adminDeleteLiveExamSession(uid);
    showToast('🗑 Đã xóa phiên thi khỏi bảng giám sát', 'info', 1800);
  });

  updateProctorDashboardInPlace();
}

function updateProctorDashboardInPlace() {
  const listHost = $('proctorStudentList');
  if (!listHost) return;

  const all = state.proctorSessions || [];
  const activeCnt = all.filter(s => ['active', 'warning', 'locked'].includes(s.status)).length;
  if ($('proctorLiveCountPill')) {
    $('proctorLiveCountPill').textContent = `● ${activeCnt} thí sinh đang thi`;
  }

  const filtered = all.filter(s => {
    if (state.proctorFilter === 'LIVE') return ['active', 'warning', 'locked', 'disconnected'].includes(s.status);
    if (state.proctorFilter === 'FLAGGED') return Number(s.violationsCount || 0) > 0 || s.status === 'locked';
    if (state.proctorFilter === 'FINISHED') return s.status === 'finished';
    return true;
  });

  if ($('proctorListCount')) $('proctorListCount').textContent = String(filtered.length);

  // Auto-select first student if none selected
  if (!state.proctorSelectedUid && filtered.length > 0) {
    state.proctorSelectedUid = filtered[0].uid;
    state.proctorViewingProb = filtered[0].activeProb || null;
  }

  if (!filtered.length) {
    listHost.innerHTML = `<p style="color:var(--text-muted);font-size:13px;text-align:center;padding:18px 8px;">Chưa có thí sinh nào trong mục này.</p>`;
  } else {
    listHost.innerHTML = filtered.map(s => {
      const sel = s.uid === state.proctorSelectedUid ? ' selected' : '';
      const stCls = s.status === 'locked' ? ' st-locked' : (s.status === 'warning' ? ' st-warning' : '');
      const agoSec = Math.max(0, Math.floor((Date.now() - Number(s.lastHeartbeat || Date.now())) / 1000));
      const agoStr = agoSec < 5 ? 'vừa xong' : `${agoSec}s trước`;
      const sumScore = Object.values(s.scores || {}).reduce((a, b) => a + (Number(b) || 0), 0);
      return `
        <div class="proctor-student-card${sel}${stCls}" data-proctor-uid="${escapeHtml(s.uid)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <div>
              <strong>${escapeHtml(s.displayName || s.username)}</strong>
              <span style="font-size:11.5px;color:var(--text-muted);">@${escapeHtml(s.username)}</span>
            </div>
            ${proctorStatusBadge(s.status)}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;font-size:11.8px;color:var(--text-muted);">
            <span class="mono" style="font-weight:700;color:var(--primary);">${escapeHtml(s.examId)} · ${escapeHtml(s.activeProb)}</span>
            <span class="mono">⏱ ${formatSecHms(s.timeLeftSec)}</span>
            <span class="mono" style="color:${Number(s.violationsCount || 0) > 0 ? 'var(--danger)' : 'var(--success)'};font-weight:700;">
              VP: ${s.violationsCount || 0}/${s.maxViolations || 5}
            </span>
          </div>
          <div style="display:flex;justify-content:space-between;margin-top:5px;font-size:11.3px;color:var(--text-muted);">
            <span>FS: ${s.fullscreen ? '✔' : '✖'} · Tab: ${s.tabVisible ? '✔' : '✖'} · Điểm: ${sumScore.toFixed(1)}đ</span>
            <span>${agoStr}</span>
          </div>
        </div>`;
    }).join('');

    listHost.querySelectorAll('[data-proctor-uid]').forEach(card => {
      card.addEventListener('click', () => {
        state.proctorSelectedUid = card.dataset.proctorUid;
        const found = all.find(x => x.uid === state.proctorSelectedUid);
        state.proctorViewingProb = found ? found.activeProb : null;
        updateProctorDashboardInPlace();
      });
    });
  }

  // Update Right-Pane Live Inspector smoothly IN PLACE
  const activeSession = all.find(x => x.uid === state.proctorSelectedUid);
  const emptyEl = $('proctorInspectorEmpty');
  const activeEl = $('proctorInspectorActive');
  if (!activeSession) {
    if (emptyEl) emptyEl.style.display = 'block';
    if (activeEl) activeEl.style.display = 'none';
    return;
  }
  if (emptyEl) emptyEl.style.display = 'none';
  if (activeEl) activeEl.style.display = 'block';

  const ex = findContestById(activeSession.examId);
  const examProbs = ex ? ex.problems.map(p => p.code) : [activeSession.activeProb];
  if (!state.proctorViewingProb || !examProbs.includes(state.proctorViewingProb)) {
    state.proctorViewingProb = activeSession.activeProb || examProbs[0];
  }

  const totalExamPts = examProbs.reduce((sum, code) => sum + Number((activeSession.scores || {})[code] || 0), 0);
  const totalExamMax = ex
    ? ex.problems.reduce((s, p) => s + (p.isRoadmap ? getRoadmapProblemMaxPoints(p.code) : (parseFloat(String(p.points || '7').replace(',', '.')) || 7)), 0)
    : 20;
  $('proctorHeaderMeta').innerHTML = `
    <div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <h3 style="margin:0;color:var(--text-strong);font-size:17px;">${escapeHtml(activeSession.displayName || activeSession.username)}</h3>
        <span class="mono" style="font-size:12.5px;color:var(--text-muted);">@${escapeHtml(activeSession.username)}</span>
        ${proctorStatusBadge(activeSession.status)}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
        <span class="tag-chip mono">${escapeHtml(activeSession.examId)}</span>
        <span class="tag-chip mono">Đang mở: ${escapeHtml(getProbDisplayCode(activeSession.activeProb))}</span>
        <span class="tag-chip mono">Còn lại: ${formatSecHms(activeSession.timeLeftSec)}</span>
        <span class="tag-chip mono">Điểm đề: ${totalExamPts.toFixed(2)}/${totalExamMax}</span>
        <span class="tag-chip mono">FullScreen: ${activeSession.fullscreen ? '✔ Bật' : '✖ Tắt'}</span>
        <span class="tag-chip mono">Tab Focus: ${activeSession.tabVisible ? '✔ Đang ở phòng thi' : '✖ Rời tab'}</span>
      </div>
    </div>`;

  $('proctorProbTabs').innerHTML = examProbs.map((code, i) => {
    const isViewing = code === state.proctorViewingProb;
    const isEditingNow = code === activeSession.activeProb;
    const sc = (activeSession.scores || {})[code];
    return `
      <button type="button" class="sub-tab ${isViewing ? 'active' : ''}" data-proctor-prob="${code}">
        Bài ${i + 1}: ${code}${sc !== undefined ? ` (${Number(sc).toFixed(1)}đ)` : ''}${isEditingNow ? ' ●' : ''}
      </button>`;
  }).join('');

  $('proctorProbTabs').querySelectorAll('[data-proctor-prob]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.proctorViewingProb = btn.dataset.proctorProb;
      updateProctorDashboardInPlace();
    });
  });

  // Update CodeMirror content preserving scroll position!
  const codeToDisplay =
    (activeSession.codes && activeSession.codes[state.proctorViewingProb]) ||
    (state.proctorViewingProb === activeSession.activeProb ? activeSession.activeCode : '') ||
    `// Thí sinh chưa nhập mã nguồn cho bài ${state.proctorViewingProb}`;

  if (state.proctorCm) {
    if (state.proctorCm.getValue() !== codeToDisplay) {
      const scroll = state.proctorCm.getScrollInfo();
      state.proctorCm.setValue(codeToDisplay);
      state.proctorCm.scrollTo(scroll.left, scroll.top);
    }
    requestAnimationFrame(() => state.proctorCm?.refresh());
  }

  // Violation Timeline
  const violList = Object.values(activeSession.violations || {}).sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0));
  $('proctorViolCountLabel').textContent = `${activeSession.violationsCount || violList.length} / ${activeSession.maxViolations || 5}`;
  $('proctorViolationLog').innerHTML = violList.length
    ? violList.map(v => `
        <div class="violation-row">
          <div><span class="badge badge-WA" style="margin-right:6px;">${escapeHtml(v.type)}</span>${escapeHtml(v.detail)}</div>
          <span class="mono" style="color:var(--text-muted);white-space:nowrap;">${new Date(v.ts).toLocaleTimeString('vi-VN')}</span>
        </div>`).join('')
    : `<div style="color:var(--success);font-weight:600;text-align:center;padding:10px;">✔ Chưa ghi nhận vi phạm nào</div>`;
}

// ============================================================================
//  AUTH MODAL HANDLERS (SIMPLE USERNAME + PASSWORD)
// ============================================================================
let authMode = 'login';
function openAuthModal(mode = 'login') {
  authMode = mode;
  document.querySelectorAll('[data-auth-mode]').forEach(b => b.classList.toggle('active', b.dataset.authMode === mode));
  $('authModalTitle').textContent = mode === 'login' ? 'Đăng nhập HSG·OJ' : 'Đăng ký tài khoản mới';
  $('authDisplayNameGroup').style.display = mode === 'register' ? 'block' : 'none';
  $('authSubmitBtn').textContent = mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản & Đăng nhập';
  $('authMessage').innerHTML = '';
  $('authModal').classList.add('open');
  setTimeout(() => $('authUsername').focus(), 40);
}

function mapFirebaseAuthError(err) {
  const c = err?.code || '';
  if (c.includes('email-already-in-use')) return 'Tên đăng nhập này đã có người sử dụng.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Sai tên đăng nhập hoặc mật khẩu.';
  if (c.includes('weak-password')) return 'Mật khẩu quá yếu (cần ít nhất 6 ký tự).';
  return err?.message || 'Lỗi xác thực Firebase.';
}

// ============================================================================
//  BOOTSTRAP APPLICATION & GLOBAL ANTI-CHEAT / SHORTCUT HOOKS
// ============================================================================
async function init() {
  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) === 'dark');

  // Global keyboard shortcuts & Real Exam Anti-Cheat Guards
  window.addEventListener('keydown', (e) => {
    const keyLower = String(e.key || '').toLowerCase();

    // 1. Always intercept Ctrl+S / Cmd+S across the whole app
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (keyLower === 's' || e.code === 'KeyS')) {
      e.preventDefault();
      e.stopPropagation();
      saveActiveCodeShortcut();
      return;
    }

    // 1B. Global Ctrl+K / Cmd+K Quick Search Command Palette (disabled in Real Exam)
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (keyLower === 'k' || e.code === 'KeyK')) {
      e.preventDefault();
      e.stopPropagation();
      if (isCommandPaletteOpen()) closeCommandPalette();
      else openCommandPalette(getSharedUiCtx());
      return;
    }

    // 1C. Alt+Z toggles Zen / Focus Mode inside Problem IDE
    if (e.altKey && !e.ctrlKey && !e.metaKey && keyLower === 'z' && state.route.page === 'problem' && !state.realExam.active) {
      e.preventDefault();
      state.zenMode = !state.zenMode;
      document.body.classList.toggle('zen-mode', state.zenMode);
      $('btnToggleZenMode')?.classList.toggle('btn-primary', state.zenMode);
      syncChatDockVisibility();
      showToast(state.zenMode ? '🧘 Đã bật Chế độ Tập Trung (Zen Mode)' : 'Đã thoát Chế độ Tập Trung', 'info', 1600);
      requestAnimationFrame(() => state.cmEditor?.refresh());
      return;
    }

    // 2. Real Exam Anti-Cheat Shortcut Interception (F12, DevTools, View Source, Print — Admin exempt for debugging)
    if (state.realExam.active && !isAdmin()) {
      const isF12 = e.key === 'F12' || e.keyCode === 123;
      const isDevToolsCombo = (e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c', 'k'].includes(keyLower);
      const isAltDevTools = e.metaKey && e.altKey && ['i', 'j', 'c'].includes(keyLower);
      const isViewSourceOrPrint = (e.ctrlKey || e.metaKey) && !e.shiftKey && ['u', 'p'].includes(keyLower);
      if (isF12 || isDevToolsCombo || isAltDevTools || isViewSourceOrPrint) {
        e.preventDefault();
        e.stopPropagation();
        const label = isF12 ? 'F12' : (isViewSourceOrPrint ? `Ctrl+${keyLower.toUpperCase()}` : `Ctrl+Shift+${keyLower.toUpperCase()}`);
        recordRealExamViolation('blocked_shortcut', `Cố sử dụng phím tắt bị cấm (${label})`, { showOverlay: false });
        return;
      }
    }

    // 3. Escape closes open modals or IDE fullscreen (when NOT in Real Exam fullscreen lock)
    if (e.key === 'Escape') {
      if (isCommandPaletteOpen()) {
        closeCommandPalette();
      } else if ($('customTplBackdrop')?.classList.contains('open')) {
        closeCustomTemplateModal();
      } else if ($('snapshotsBackdrop')?.classList.contains('open')) {
        $('snapshotsBackdrop').classList.remove('open');
      } else if ($('handbookBackdrop')?.classList.contains('open')) {
        $('handbookBackdrop').classList.remove('open');
      } else if ($('complexityCalcBackdrop')?.classList.contains('open')) {
        $('complexityCalcBackdrop').classList.remove('open');
      } else if ($('snippetPickerBackdrop')?.classList.contains('open')) {
        $('snippetPickerBackdrop').classList.remove('open');
      } else if ($('staticScannerPopover') && $('staticScannerPopover').style.display !== 'none') {
        $('staticScannerPopover').style.display = 'none';
      } else if ($('problemPdfBackdrop')?.classList.contains('open')) {
        $('problemPdfBackdrop').classList.remove('open');
      } else if ($('onboardingTourBackdrop')?.classList.contains('open')) {
        $('onboardingTourBackdrop').classList.remove('open');
      } else if ($('rankArmoryBackdrop')?.classList.contains('open')) {
        $('rankArmoryBackdrop').classList.remove('open');
      } else if ($('rivalDuelBackdrop')?.classList.contains('open')) {
        $('rivalDuelBackdrop').classList.remove('open');
      } else if (isChatDockOpen()) {
        closeChatDockPanel();
      } else if ($('subDetailModal')?.classList.contains('open')) {
        $('subDetailModal').classList.remove('open');
        state.modalCm = null;
      } else if ($('authModal')?.classList.contains('open')) {
        $('authModal').classList.remove('open');
      } else if ($('serverModal')?.classList.contains('open')) {
        $('serverModal').classList.remove('open');
      } else if ($('realExamRulesModal')?.classList.contains('open')) {
        $('realExamRulesModal').classList.remove('open');
      } else if (state.ideFullscreen && !state.realExam.active) {
        setIdeFullscreen(false);
      }
    }
  }, true);

  // Real Exam Anti-Cheat: Block right-click context menu
  window.addEventListener('contextmenu', (e) => {
    if (!state.realExam.active) return;
    e.preventDefault();
    showToast('🛡 Chuột phải bị vô hiệu hóa trong Phòng Thi Thật', 'warn', 1800);
  }, true);

  // Track internal copies (used BOTH by Real Exam Anti-Cheat AND silent Anti-AI internal-paste whitelist!)
  document.addEventListener('copy', () => {
    const cmSel = state.cmEditor?.getSelection();
    const winSel = window.getSelection?.()?.toString() || '';
    const txt = cmSel || winSel || '';
    state.behaviorTracker?.markInternalCopy(txt);
    if (state.realExam.active) state.realExam.internalClipboard = txt;
  });
  document.addEventListener('cut', () => {
    const txt = state.cmEditor?.getSelection() || '';
    state.behaviorTracker?.markInternalCopy(txt);
    if (state.realExam.active) state.realExam.internalClipboard = txt;
  });

  // Real Exam Anti-Cheat: Block external file/text drop
  window.addEventListener('drop', (e) => {
    if (!state.realExam.active) return;
    e.preventDefault();
    recordRealExamViolation('external_drop', 'Cố kéo thả tệp/văn bản từ bên ngoài vào phòng thi', { showOverlay: false });
  }, true);

  // Real Exam Anti-Cheat: Fullscreen exit detection (only penalizes if fullscreen was actually entered!)
  document.addEventListener('fullscreenchange', () => {
    if (!state.realExam.active) return;
    updateRealExamBannerUI();
    if (document.fullscreenElement) {
      state.realExam.enteredFullscreen = true;
      if (!state.realExam.lockedByViolation) {
        hideExamLockOverlay();
        if (state.user) {
          syncLiveExamState(state.user.uid, { fullscreen: true, tabVisible: !document.hidden }).catch(() => {});
        }
      }
    } else if (state.realExam.enteredFullscreen && Date.now() >= (state.realExam.graceUntil || 0)) {
      recordRealExamViolation('exit_fullscreen', 'Đã thoát khỏi chế độ Toàn màn hình trong khi đang thi!', {
        showOverlay: true,
        cooldownMs: 0,
      });
    }
  });

  // Tab switch / Window blur detection (Real Exam Anti-Cheat + Silent Anti-AI Telemetry)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) state.behaviorTracker?.markBlur();
    else state.behaviorTracker?.markFocus();
    if (!state.realExam.active) return;
    if (document.hidden) {
      if (Date.now() >= (state.realExam.graceUntil || 0)) {
        recordRealExamViolation('tab_switch', 'Chuyển sang tab hoặc ứng dụng khác trong lúc thi', { showOverlay: true });
      }
    } else if (state.user) {
      syncLiveExamState(state.user.uid, { tabVisible: true }).catch(() => {});
    }
  });

  window.addEventListener('blur', () => {
    state.behaviorTracker?.markBlur();
    if (!state.realExam.active) return;
    if (Date.now() < (state.realExam.graceUntil || 0)) return;
    // Slight delay so legitimate fullscreen prompt transitions aren't false-flagged
    setTimeout(() => {
      if (state.realExam.active && !document.hasFocus() && Date.now() >= (state.realExam.graceUntil || 0)) {
        recordRealExamViolation('window_blur', 'Cửa sổ phòng thi bị mất tiêu điểm (chuyển sang cửa sổ khác)', { showOverlay: true });
      }
    }, 350);
  });
  window.addEventListener('focus', () => {
    state.behaviorTracker?.markFocus();
  });

  // Load public problem catalog + V2 12-Chapter / 99-Lesson Roadmap Index in parallel
  const [res, rmRes] = await Promise.all([
    fetch('./data/problems.json?v=20270101b'),
    fetch('./data/roadmap_index.json?v=20270101b').catch(() => null),
  ]);
  state.exams = await res.json();
  for (const ex of state.exams) {
    ex.problems.forEach((p, idx) => state.problemsMap.set(p.code, { exam: ex, prob: p, idx }));
  }
  if (rmRes && rmRes.ok) {
    state.roadmapData = await rmRes.json();
    for (const ch of (state.roadmapData.chapters || [])) {
      state.roadmapChaptersMap.set(ch.id, ch);
      for (const les of (ch.lessons || [])) {
        state.roadmapLessonsMap.set(les.id, { chapter: ch, lesson: les });
        for (const p of (les.problems || [])) {
          state.roadmapProblemsMap.set(p.code, { chapter: ch, lesson: les, meta: p, isRoadmap: true });
          if (p.alias) state.aliasToCodeMap.set(String(p.alias).toUpperCase(), p.code);
        }
      }
    }
  }
  // Build unified 1,390-problem topic catalog & 17-contest arena list!
  state.problemCatalog = buildUnifiedProblemCatalog(state.exams, state.roadmapData);
  state.allContests = buildAllContestsList(state.exams, state.roadmapProblemsMap);
  ensureCommunityStatsLoaded(false);

  // Bind global delegated auth clicks (header + inline login prompts)
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action="open-auth"], [data-action="logout"]');
    if (!btn) return;
    if (btn.dataset.action === 'open-auth') openAuthModal('login');
    else if (btn.dataset.action === 'logout') {
      if (state.realExam.active) await endRealExam('finished');
      await stopUserPresence(state.user?.uid);
      await logoutUser();
      clearClientCaches();
      state.problemSubsCache.clear();
    }
  });

  // Bind Real Exam Modal, Banner, Overlay & Olympiad Batch Grading Modal Controls
  $('btnCloseRealExamRules').addEventListener('click', () => $('realExamRulesModal').classList.remove('open'));
  $('btnCancelRealExam').addEventListener('click', () => $('realExamRulesModal').classList.remove('open'));
  $('btnConfirmStartRealExam').addEventListener('click', () => {
    const dur = Number($('realExamDurationSel').value) || 180;
    const maxV = Number($('realExamMaxViolSel').value) || 5;
    const stdVal = $('realExamCppStdSel')?.value || state.cppStd || 'c++17';
    if (state.pendingRealExamId) startRealExam(state.pendingRealExamId, dur, maxV, stdVal);
  });
  $('btnFinishRealExam').addEventListener('click', () => promptFinishAndGradeRealExam());
  $('btnOverlayFinishExam').addEventListener('click', () => {
    if (state.realExam.lockedByViolation) executeBatchGradeRealExam({ reason: 'manual' });
    else promptFinishAndGradeRealExam();
  });
  $('btnCloseRealExamGrading')?.addEventListener('click', () => {
    if (!state.realExam.isGrading) $('realExamGradingModal')?.classList.remove('open');
  });

  const reEnterFs = async () => {
    await tryRequestFullscreenSafe(350);
    if (!state.realExam.lockedByViolation) hideExamLockOverlay();
    updateRealExamBannerUI();
  };
  $('btnRealExamReFullscreen').addEventListener('click', reEnterFs);
  $('btnOverlayReturnFs').addEventListener('click', reEnterFs);

  // Bind global controls (including Mobile Nav Drawer & IDE Options outside-click closer)
  $('btnMobileMenu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = $('mainNav')?.classList.toggle('mobile-open');
    $('btnMobileMenu')?.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#mainNav') && !e.target.closest('#btnMobileMenu')) {
      $('mainNav')?.classList.remove('mobile-open');
      $('btnMobileMenu')?.setAttribute('aria-expanded', 'false');
    }
    if (!e.target.closest('.ide-more-wrap')) {
      $('ideMoreDropdown')?.classList.remove('open');
      $('btnIdeMoreMenu')?.setAttribute('aria-expanded', 'false');
      $('probToolsDropdown')?.classList.remove('open');
      $('btnProbToolsMenu')?.setAttribute('aria-expanded', 'false');
    }
    if (!e.target.closest('#staticScannerPopover') && !e.target.closest('#btnStaticScanPill')) {
      if ($('staticScannerPopover')) $('staticScannerPopover').style.display = 'none';
    }
  });
  $('btnCmdPalette')?.addEventListener('click', () => openCommandPalette(getSharedUiCtx()));
  $('btnThemeToggle').addEventListener('click', () => applyTheme(!document.body.classList.contains('dark-theme')));
  $('btnStopTimer').addEventListener('click', stopContestTimer);
  $('btnCloseAuth').addEventListener('click', () => $('authModal').classList.remove('open'));
  $('btnCloseServer').addEventListener('click', () => $('serverModal').classList.remove('open'));
  $('btnCloseSubDetail').addEventListener('click', () => {
    $('subDetailModal').classList.remove('open');
    state.modalCm = null;
  });

  ['authModal', 'serverModal', 'subDetailModal', 'realExamRulesModal'].forEach(id => {
    $(id).addEventListener('click', (e) => {
      if (e.target === $(id)) {
        $(id).classList.remove('open');
        if (id === 'subDetailModal') state.modalCm = null;
      }
    });
  });

  $('engineBadgeBtn').addEventListener('click', () => {
    $('serverUrlInput').value = localStorage.getItem(STORAGE_SERVER_KEY) || '';
    $('serverModal').classList.add('open');
  });
  $('btnSaveServer').addEventListener('click', async () => {
    localStorage.setItem(STORAGE_SERVER_KEY, $('serverUrlInput').value.trim());
    $('serverModal').classList.remove('open');
    await detectEngine();
    renderCurrentPage();
  });

  document.querySelectorAll('[data-auth-mode]').forEach(b => {
    b.addEventListener('click', () => openAuthModal(b.dataset.authMode));
  });

  $('authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const u = $('authUsername').value;
    const p = $('authPassword').value;
    const dn = $('authDisplayName').value;
    const btn = $('authSubmitBtn');
    const msg = $('authMessage');
    btn.disabled = true;
    msg.innerHTML = '';
    try {
      if (authMode === 'register') await registerWithUsername(u, p, dn);
      else await loginWithUsername(u, p);
      $('authModal').classList.remove('open');
      $('authForm').reset();
    } catch (err) {
      msg.innerHTML = `<div class="err-text">${escapeHtml(mapFirebaseAuthError(err))}</div>`;
    } finally {
      btn.disabled = false;
    }
  });

  window.addEventListener('hashchange', renderCurrentPage);

  await detectEngine();

  // Mount Compact Online Pill & Messenger/Zalo Realtime Chat Hub (World Chat + 1-on-1 DMs)
  initChatDock({
    getUser: () => state.user,
    getMyPublicProfile: () => state.myPublicProfile,
    getMyStats: () => getMyTotalStats(),
    isAdmin: () => isAdmin(),
    isHidden: () => Boolean(state.realExam.active || state.ideFullscreen || state.zenMode),
    getOnlineUsers: () => getEffectiveOnlineUsers(),
    getOnlineByUidMap: () => getOnlineByUidMap(),
    getProbDisplayCode: (code) => getProbDisplayCode(code),
    getCurrentProblem: () => getCurrentProblemForChat(),
    getCurrentCode: () => (state.cmEditor ? state.cmEditor.getValue() : ''),
    getLastVerdict: () => state.lastVerdict,
    getSkillMapSummary: () => getSkillMapSummaryForChat(),
    getLeaderboard: () => state.leaderboard,
    openArmory: (tab = 'titles') => openMyArmory(tab),
    openAuth: () => openAuthModal('login'),
    showToast: (msg, type, dur) => showToast(msg, type, dur),
  });

  // Subscribe to realtime Online Presence (RTDB + graceful local fallback)
  state.unsubPresence = subscribeOnlinePresence((list, meta) => {
    state.onlineUsers = list;
    state.presenceMode = meta?.mode || 'rtdb';
    renderOnlinePresenceDock();
    if (state.route.page === 'standings') {
      renderStandingsPage(false);
    }
  });

  subscribeAuth(async prof => {
    const prevUid = state.user?.uid;
    state.user = prof;
    if (prof && prof.uid) {
      state.myPublicProfile = await fetchPublicProfileByUid(prof.uid, false).catch(() => null);
      state.realExamLiveRecord = await fetchUserLiveExamRecord(prof.uid).catch(() => null);
      startUserPresence(prof, buildRoutePresencePatch());
    } else {
      if (prevUid) stopUserPresence(prevUid).catch(() => {});
      state.myPublicProfile = null;
      state.realExamLiveRecord = null;
    }
    renderAuthHeader();
    notifyChatDockAuthChanged();
    renderOnlinePresenceDock();
    if (state.route.page !== 'problem') renderCurrentPage();
    else {
      const code = state.route.param || 'CHIA3';
      updateEditorialTabBadge(code);
      updateSubmitButtonAuthUI();
      if (state.activeProblemTab === 'editorial' && !state.realExam.active) {
        const info = state.problemsMap.get(code);
        if (info) renderEditorialTab(info.prob);
        else if (state.roadmapProblemsMap.has(code)) {
          ensureRoadmapProblemLoaded(code).then(rmInfo => {
            if (rmInfo && state.route.page === 'problem' && state.route.param === code && state.activeProblemTab === 'editorial') {
              renderEditorialTab(rmInfo.prob);
            }
          }).catch(() => {});
        }
      }
    }
  });

  subscribeLocks(locks => {
    state.locks = locks;
    if (state.route.page === 'home') renderCurrentPage();
    else if (state.route.page === 'problems') renderProblemsTableBody();
    else if (state.route.page === 'problem') {
      const code = state.route.param || 'CHIA3';
      updateEditorialTabBadge(code);
      if (state.activeProblemTab === 'editorial' && !state.realExam.active) {
        const info = state.problemsMap.get(code);
        if (info) renderEditorialTab(info.prob);
      }
    }
  });

  renderAuthHeader();
  renderCurrentPage();

  // Grand welcoming entrance effect once when first opening HSG·OJ + First-Visit Interactive Tour!
  try {
    const totalAll = state.problemCatalog?.allProblems?.length || 2000;
    const totalContests = state.allContests?.length || 17;
    if (!sessionStorage.getItem('hsgoj_welcomed_v1') && state.route.page !== 'standings' && !state.realExam.active) {
      sessionStorage.setItem('hsgoj_welcomed_v1', '1');
      playGrandEntranceCurtain({
        kicker: 'CHÀO MỪNG ĐẾN VỚI ĐẤU TRƯỜNG HSG TIN HỌC THPT VIP PRO',
        title: '⚡ HSG·OJ C++17 ARENA',
        subtitle: `${totalAll.toLocaleString('vi-VN')} Bài Tập · 40.000 Tests · 14 Bậc Rank · 22 Nhân Vật · 12 Hào Quang VFX · 32 Danh Hiệu`,
        tier: COMPETITIVE_TIERS[COMPETITIVE_TIERS.length - 1],
      });
    }
    if (!hasSeenOnboardingTour() && !state.realExam.active) {
      setTimeout(() => {
        if (!state.realExam.active && !hasSeenOnboardingTour()) {
          openOnboardingTourModal({
            force: false,
            isLoggedIn: Boolean(state.user),
            totalProblems: totalAll,
            totalContests,
            onNavigate: (h) => navigate(h),
            onOpenAuth: (m) => openAuthModal(m || 'register'),
            onOpenArmory: (t) => openMyArmory(t),
          });
        }
      }, 1550);
    }
  } catch (_) {}
}

init();
