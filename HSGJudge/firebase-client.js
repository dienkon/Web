// ============================================================================
//  Hybrid Firebase Client Module (Auth + RTDB + Cloud Firestore) for HSG·OJ
//  Zero-Firestore-read architecture for high-traffic views:
//   - Realtime Database (RTDB):
//       * /public/locks            -> live editorial lock flags
//       * /public/leaderboard      -> Top-100 points-accumulated standings
//       * /public/profiles/{uid}   -> public profile, scores & 365-day activity dot map
//       * /public/submissions      -> unified paginated feed (Exams + Roadmap)
//       * /exam_live & /exam_actions -> Real Exam Live Proctoring
//       * /admin_crm                 -> Admin-only student CRM, groups & Firestore mirror
//   - Cloud Firestore (strict RBAC & schema validation):
//       * users/{uid}              -> auth role, editorial unlock, official exam scores
//       * config/locks & secrets   -> teacher-controlled editorial locks
//       * editorials/{probCode}    -> locked official exam solutions
//       * submission_codes/{subId} -> private C++17 source code & 20-test breakdown
// ============================================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getCountFromServer,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  onDisconnect,
  serverTimestamp,
  query as rtdbQuery,
  orderByChild,
  limitToLast,
  endBefore,
  equalTo,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-database.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyDPNcGNj2fMe9qUH_TQKxA11GkCXxo5H5U',
  authDomain: 'hsg-judge-2026-dk.firebaseapp.com',
  databaseURL: 'https://hsg-judge-2026-dk-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'hsg-judge-2026-dk',
  storageBucket: 'hsg-judge-2026-dk.firebasestorage.app',
  messagingSenderId: '286151856293',
  appId: '1:286151856293:web:d41da2e8d8a14099fefd4c',
};

export const ROOT_ADMIN_UID = 'keB3Fu3zTKf7uq0gDdrtDTsv3fS2';

export const OFFICIAL_EXAM_MAX_POINTS = Object.freeze({
  CHIA3: 6, TANSUAT: 7, CAUTHANG: 7,
  MATKHAU: 6, DOANCON: 7, CATGO: 7,
  SONT: 6, HAICON: 7, THUVANG: 7,
  UOCSO: 6, PHONGHOP: 7, BALO: 7,
  XAUDOIXUNG: 6, DEMCAP: 7, DAYTANG: 7,
});

const OFFICIAL_EXAM_CODES = new Set(Object.keys(OFFICIAL_EXAM_MAX_POINTS));
const ROADMAP_CODE_RE = /^B(0[1-9]|[1-9][0-9])_(0[1-9]|[1-9][0-9])$/;
const VALID_VERDICTS = new Set(['AC', 'WA', 'TLE', 'MLE', 'RTE', 'CE', 'NO_OUT', 'PARTIAL']);
const VALID_CRM_STATUSES = new Set(['active', 'excellent', 'watch', 'inactive', 'paused']);

function parseScoreModeMetaLocal(rawMode = 'test') {
  const str = String(rawMode || 'test').toLowerCase();
  let multiplier = 1;
  const mMatch = str.match(/_m(\d+)/);
  if (mMatch) {
    const mv = Number(mMatch[1]);
    if (mv === 10) multiplier = 10;
    else if (mv === 4) multiplier = 4;
    else if (mv === 3) multiplier = 3;
  }
  let solveSec = 0;
  const tMatch = str.match(/_t(\d+)/);
  if (tMatch) solveSec = Math.max(0, Number(tMatch[1]) || 0);
  return { multiplier, solveSec };
}

let communityStatsCache = null; // { ts, problemStats: Map, userBonusMap: Map, totalSubmissions: number }
const TTL_COMMUNITY_STATS_MS = 90 * 1000;

export function getCachedCommunityStats() {
  return communityStatsCache;
}

function buildCommunityStatsFromSubs(subsList = []) {
  const probMap = new Map(); // probCode -> { solvedUids: Set, totalAttempts, acAttempts, solveSecSum, solveSecCnt, bestSolveSec }
  const userProbBonus = new Map(); // uid -> Map<probCode, bestBonusPts>
  const userMeta = new Map(); // uid -> { prevAcProbs, realFirstSessionTs, realAcProbs, realUsedProbs, realUsedExams, strictAcProbs, timedAcProbs, solveSecSum, solveSecCnt }
  const orderedSubs = [...subsList].sort((a, b) => Number(a?.ts || 0) - Number(b?.ts || 0));
  const REAL_EXAM_SESSION_WINDOW_MS = 3.5 * 60 * 60 * 1000; // 3.5 hours for a single first Real Exam session
  const MIN_REAL_EXAM_SOLVE_SEC = 5; // Block impossible instant (<5s) bot submissions while staying fair for fast 1-liners

  for (const s of orderedSubs) {
    if (!s || !s.probCode) continue;
    const pc = String(s.probCode);
    const uid = String(s.uid || '');
    const exId = String(s.examId || '');
    const subTs = Number(s.ts || 0);
    const isAc = s.verdict === 'AC';
    const earned = Math.max(0, Number(s.earnedPoints || 0));
    const { multiplier, solveSec } = parseScoreModeMetaLocal(s.scoreMode);

    let ps = probMap.get(pc);
    if (!ps) {
      ps = { solvedUids: new Set(), totalAttempts: 0, acAttempts: 0, solveSecSum: 0, solveSecCnt: 0, bestSolveSec: 0 };
      probMap.set(pc, ps);
    }
    ps.totalAttempts++;
    if (isAc) {
      ps.acAttempts++;
      if (uid) ps.solvedUids.add(uid);
      if (solveSec > 0 && solveSec <= 28800) {
        ps.solveSecSum += solveSec;
        ps.solveSecCnt++;
        if (ps.bestSolveSec === 0 || solveSec < ps.bestSolveSec) ps.bestSolveSec = solveSec;
      }
    }

    if (uid) {
      let um = userMeta.get(uid);
      if (!um) {
        um = {
          prevAcProbs: new Set(),
          realFirstSessionTs: new Map(),
          realAcProbs: new Set(),
          realUsedProbs: new Set(),
          realUsedExams: new Set(),
          strictAcProbs: new Set(),
          timedAcProbs: new Set(),
          solveSecSum: 0,
          solveSecCnt: 0,
        };
        userMeta.set(uid, um);
      }
      const wasAlreadyAcBefore = um.prevAcProbs.has(pc);
      const firstRealTs = um.realFirstSessionTs.get(pc);
      const isWithinFirstSession = firstRealTs === undefined || (subTs >= firstRealTs && (subTs - firstRealTs) <= REAL_EXAM_SESSION_WINDOW_MS);
      const hasPlausibleTime = (solveSec === 0) || (solveSec >= MIN_REAL_EXAM_SOLVE_SEC);

      if (multiplier >= 10) {
        if (firstRealTs === undefined && !wasAlreadyAcBefore && hasPlausibleTime) {
          um.realFirstSessionTs.set(pc, subTs);
        }
        um.realUsedProbs.add(pc);
        if (/^De_(0[1-9]|[1-9][0-9])$/.test(exId)) um.realUsedExams.add(exId);
      }
      if (isAc && solveSec > 0 && solveSec <= 28800) {
        um.solveSecSum += solveSec;
        um.solveSecCnt++;
      }
      // STRICT & FAIR ANTI-FARMING RULE:
      // - Real Exam ×10 bonus is awarded ONLY during the user's FIRST Real Exam session (<= 3.5h window)
      //   for a problem that was NOT already AC'd before AND has plausible solve time (>= 10s).
      // - Within that same first exam session, improving PARTIAL/TLE -> AC upgrades cleanly to the full ×10 bonus.
      // - Any subsequent Real Exam session or repeat on an already-AC problem earns 0 extra ×10 bonus.
      const allowContestBonus = multiplier > 1 && earned > 0 && !(multiplier >= 10 && (wasAlreadyAcBefore || !isWithinFirstSession || !hasPlausibleTime));
      if (allowContestBonus) {
        const extraBonus = Number(((multiplier - 1) * earned).toFixed(2));
        if (!userProbBonus.has(uid)) userProbBonus.set(uid, new Map());
        const pBonus = userProbBonus.get(uid);
        const prev = pBonus.get(pc) || 0;
        if (extraBonus > prev) pBonus.set(pc, extraBonus);
        if (isAc) {
          if (multiplier >= 10) um.realAcProbs.add(pc);
          else if (multiplier >= 4) um.strictAcProbs.add(pc);
          else if (multiplier >= 3) um.timedAcProbs.add(pc);
        }
      }
      if (isAc) um.prevAcProbs.add(pc);
    }
  }

  const problemStats = new Map();
  for (const [pc, ps] of probMap.entries()) {
    problemStats.set(pc, {
      solvedUsersCount: ps.solvedUids.size,
      totalAttempts: ps.totalAttempts,
      acAttempts: ps.acAttempts,
      acRatePct: ps.totalAttempts > 0 ? Math.round((ps.acAttempts / ps.totalAttempts) * 100) : 0,
      avgSolveSec: ps.solveSecCnt > 0 ? Math.round(ps.solveSecSum / ps.solveSecCnt) : 0,
      bestSolveSec: ps.bestSolveSec,
    });
  }

  const userBonusMap = new Map();
  const allUids = new Set([...userProbBonus.keys(), ...userMeta.keys()]);
  for (const uid of allUids) {
    const pBonus = userProbBonus.get(uid);
    let bonusSum = 0;
    if (pBonus) {
      for (const v of pBonus.values()) bonusSum += v;
    }
    const um = userMeta.get(uid);
    userBonusMap.set(uid, {
      contestBonusPoints: Number(bonusSum.toFixed(2)),
      realExamAcCount: um ? um.realAcProbs.size : 0,
      realExamUsedProbs: um ? Array.from(um.realUsedProbs) : [],
      realExamUsedExams: um ? Array.from(um.realUsedExams) : [],
      strictAcCount: um ? um.strictAcProbs.size : 0,
      timedAcCount: um ? um.timedAcProbs.size : 0,
      avgSolveSec: (um && um.solveSecCnt > 0) ? Math.round(um.solveSecSum / um.solveSecCnt) : 0,
    });
  }

  return {
    ts: Date.now(),
    problemStats,
    userBonusMap,
    totalSubmissions: subsList.length,
  };
}

export async function fetchCommunitySubmissionsStats(forceRefresh = false) {
  if (!forceRefresh && communityStatsCache && Date.now() - communityStatsCache.ts <= TTL_COMMUNITY_STATS_MS) {
    quotaStats.cacheHits++;
    return communityStatsCache;
  }
  try {
    const snap = await get(ref(rtdb, 'public/submissions'));
    quotaStats.rtdbOps++;
    const list = parseSubsSnapshot(snap);
    communityStatsCache = buildCommunityStatsFromSubs(list);
    return communityStatsCache;
  } catch (err) {
    console.warn('Community stats fetch note:', err?.message);
    if (!communityStatsCache) {
      communityStatsCache = buildCommunityStatsFromSubs([]);
    }
    return communityStatsCache;
  }
}

export function invalidateCommunityStatsCache() {
  communityStatsCache = null;
}

export function isOfficialExamCode(code) {
  return OFFICIAL_EXAM_CODES.has(String(code || ''));
}

export function isRoadmapCode(code) {
  return ROADMAP_CODE_RE.test(String(code || ''));
}

export function isAnyValidProblemCode(code) {
  return isOfficialExamCode(code) || isRoadmapCode(code);
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// Sync live Firebase server clock offset (0 quota cost) so anti-backdate rules never trip on PC clock skew
let serverTimeOffsetMs = 0;
try {
  onValue(ref(rtdb, '.info/serverTimeOffset'), (snap) => {
    const off = Number(snap.val());
    if (Number.isFinite(off)) serverTimeOffsetMs = off;
  }, () => {});
} catch (_) {}

export function getServerNowMs() {
  return Date.now() + serverTimeOffsetMs;
}

export async function computeCodeSha256Hex(code) {
  const text = String(code || '');
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
    }
  } catch (_) {}
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export const SUBMISSIONS_PAGE_SIZE = 20;
export const SUBMISSIONS_MAX_LOADED = 200;

// Multi-layer caches (In-memory + sessionStorage TTL + localStorage LRU) & quota telemetry
const userProfileCache = new Map();
const publicProfileCache = new Map(); // uid -> { ts, data }
const editorialMemCache = new Map();
const roadmapSolutionCache = new Map(); // probCode -> codeCpp
const submissionCodeCache = new Map();
const adminUserSubsCache = new Map(); // uid -> { ts, items }

let adminSecretKeyCache = null; // { ts, value }
let adminRosterCache = null;    // { ts, items }
let adminAllProfilesCache = null; // { ts, map }
let adminCrmCache = null;       // { ts, data: { groups, students, meta }, mode: 'rtdb'|'local' }
let adminFsUsersCache = null;   // { ts, items }
let adminAiAuditsCache = null;  // { ts, map: Map<subId, audit>, mode: 'rtdb'|'local' }

const ED_SESSION_PREFIX = 'hsgoj_ed_v2_';
const USER_SESSION_PREFIX = 'hsgoj_uprof_v1_';
const ADMIN_SECRET_SESSION_KEY = 'hsgoj_adm_secret_v1';
const ADMIN_FS_USERS_SESSION_KEY = 'hsgoj_adm_fs_users_v1';
const ADMIN_CRM_LOCAL_KEY = 'hsgoj_adm_crm_local_v1';
const ADMIN_AI_LOCAL_KEY = 'hsgoj_adm_ai_audit_local_v1';
const SUBCODE_LRU_STORAGE_KEY = 'hsgoj_subcode_lru_v1';
const SUBCODE_LRU_MAX = 60;

const TTL_USER_PROFILE_MS = 10 * 60 * 1000;   // 10 min
const TTL_PUBLIC_PROFILE_MS = 3 * 60 * 1000;  // 3 min
const TTL_ADMIN_RTDB_MS = 5 * 60 * 1000;      // 5 min
const TTL_ADMIN_SUBS_MS = 2 * 60 * 1000;      // 2 min
const TTL_ADMIN_FS_MS = 30 * 60 * 1000;       // 30 min

const quotaStats = {
  firestoreReads: 0,
  firestoreWrites: 0,
  rtdbOps: 0,
  cacheHits: 0,
  estimatedReadsSaved: 0,
  readsByCollection: {
    users: 0,
    submission_codes: 0,
    config: 0,
    editorials: 0,
    other: 0,
  },
};

const firestoreAuditLog = []; // newest first, max 60 entries

function pushFsAudit(op, col, count, detail) {
  firestoreAuditLog.unshift({
    ts: Date.now(),
    op,
    col,
    count,
    detail: String(detail || ''),
  });
  if (firestoreAuditLog.length > 60) firestoreAuditLog.length = 60;
}

function trackFsRead(col, count = 1, detail = '') {
  const n = Math.max(0, Number(count) || 0);
  quotaStats.firestoreReads += n;
  const bucket = col in quotaStats.readsByCollection ? col : 'other';
  quotaStats.readsByCollection[bucket] += n;
  if (n > 0) pushFsAudit('read', bucket, n, detail);
}

function trackFsWrite(col, count = 1, detail = '') {
  const n = Math.max(0, Number(count) || 0);
  quotaStats.firestoreWrites += n;
  if (n > 0) pushFsAudit('write', col, n, detail);
}

function trackCacheSave(savedReads = 1) {
  quotaStats.cacheHits++;
  if (savedReads > 0) quotaStats.estimatedReadsSaved += savedReads;
}

export function trackRtdbReadAvoidance(savedReads = 0) {
  if (savedReads > 0) quotaStats.estimatedReadsSaved += savedReads;
}

function readSessionTimed(key, ttlMs) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > ttlMs) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

function writeSessionTimed(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch (_) {}
}

function readSubCodeLruMap() {
  try {
    const raw = localStorage.getItem(SUBCODE_LRU_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function writeSubCodeLruEntry(subId, payload) {
  try {
    const map = readSubCodeLruMap();
    map[subId] = { ts: Date.now(), data: payload };
    const entries = Object.entries(map);
    if (entries.length > SUBCODE_LRU_MAX) {
      entries.sort((a, b) => Number(b[1]?.ts || 0) - Number(a[1]?.ts || 0));
      const trimmed = Object.fromEntries(entries.slice(0, SUBCODE_LRU_MAX));
      localStorage.setItem(SUBCODE_LRU_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(SUBCODE_LRU_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {
    // If localStorage quota exceeded, prune half and retry once
    try {
      const map = readSubCodeLruMap();
      const entries = Object.entries(map)
        .sort((a, b) => Number(b[1]?.ts || 0) - Number(a[1]?.ts || 0))
        .slice(0, Math.floor(SUBCODE_LRU_MAX / 2));
      const trimmed = Object.fromEntries(entries);
      trimmed[subId] = { ts: Date.now(), data: payload };
      localStorage.setItem(SUBCODE_LRU_STORAGE_KEY, JSON.stringify(trimmed));
    } catch (__) {}
  }
}

function removeSubCodeLruEntry(subId) {
  try {
    const map = readSubCodeLruMap();
    if (subId in map) {
      delete map[subId];
      localStorage.setItem(SUBCODE_LRU_STORAGE_KEY, JSON.stringify(map));
    }
  } catch (_) {}
}

function saveUserProfileToCache(uid, prof) {
  if (!uid || !prof) return;
  userProfileCache.set(uid, prof);
  writeSessionTimed(USER_SESSION_PREFIX + uid, prof);
}

export function getQuotaStats() {
  return {
    ...quotaStats,
    readsByCollection: { ...quotaStats.readsByCollection },
  };
}

export function getFirestoreAuditLog() {
  return firestoreAuditLog.slice();
}

export function getCacheInventory() {
  const lruMap = readSubCodeLruMap();
  let edSessionCount = 0;
  try {
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(ED_SESSION_PREFIX)) edSessionCount++;
    }
  } catch (_) {}
  const fsUsers = adminFsUsersCache || readSessionTimed(ADMIN_FS_USERS_SESSION_KEY, TTL_ADMIN_FS_MS);
  const secretEntry = adminSecretKeyCache || readSessionTimed(ADMIN_SECRET_SESSION_KEY, TTL_ADMIN_FS_MS);
  return {
    rtdbRoster: {
      count: adminRosterCache?.items?.length || 0,
      ts: adminRosterCache?.ts || 0,
      ttlMs: TTL_ADMIN_RTDB_MS,
    },
    rtdbProfiles: {
      count: adminAllProfilesCache ? adminAllProfilesCache.map.size : publicProfileCache.size,
      fullLoaded: Boolean(adminAllProfilesCache),
      ts: adminAllProfilesCache?.ts || 0,
      ttlMs: TTL_ADMIN_RTDB_MS,
    },
    adminCrm: {
      mode: adminCrmCache?.mode || 'unloaded',
      groupsCount: Object.keys(adminCrmCache?.data?.groups || {}).length,
      studentsCount: Object.keys(adminCrmCache?.data?.students || {}).length,
      ts: adminCrmCache?.ts || 0,
      lastFirestoreSyncAt: adminCrmCache?.data?.meta?.lastFirestoreSyncAt || 0,
    },
    firestoreUsers: {
      count: fsUsers?.items?.length || fsUsers?.data?.length || 0,
      ts: fsUsers?.ts || 0,
      ttlMs: TTL_ADMIN_FS_MS,
    },
    secretKey: {
      cached: Boolean(secretEntry),
      ts: secretEntry?.ts || 0,
      ttlMs: TTL_ADMIN_FS_MS,
    },
    subCodeLru: {
      memCount: submissionCodeCache.size,
      diskCount: Object.keys(lruMap).length,
      maxCount: SUBCODE_LRU_MAX,
    },
    editorials: {
      memCount: editorialMemCache.size,
      sessionCount: edSessionCount,
    },
  };
}

export function clearClientCaches({ includeSubCodeLru = false } = {}) {
  userProfileCache.clear();
  publicProfileCache.clear();
  editorialMemCache.clear();
  submissionCodeCache.clear();
  adminUserSubsCache.clear();
  adminSecretKeyCache = null;
  adminRosterCache = null;
  adminAllProfilesCache = null;
  adminCrmCache = null;
  adminFsUsersCache = null;
  adminAiAuditsCache = null;
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (
        k &&
        (k.startsWith(ED_SESSION_PREFIX) ||
          k.startsWith(USER_SESSION_PREFIX) ||
          k === ADMIN_SECRET_SESSION_KEY ||
          k === ADMIN_FS_USERS_SESSION_KEY)
      ) {
        sessionStorage.removeItem(k);
      }
    }
    if (includeSubCodeLru) localStorage.removeItem(SUBCODE_LRU_STORAGE_KEY);
  } catch (_) {}
}

export function normalizeUsername(u) {
  return String(u || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

function toSyntheticEmail(username) {
  return `${normalizeUsername(username)}@hsgjudge.local`;
}

function sanitizeSubId(rawId) {
  let clean = String(rawId || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_');
  if (!/^SUB_[A-Z0-9_]{6,36}$/.test(clean)) {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    clean = 'SUB_' + Date.now().toString(36).toUpperCase() + '_' + rand;
  }
  return clean;
}

export function toLocalDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeActivityStreaks(activityMap) {
  if (!activityMap || typeof activityMap !== 'object') {
    return { currentStreak: 0, maxStreak: 0, activeDays: 0 };
  }
  const activeDates = Object.entries(activityMap)
    .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && v && Number(v.subs || 0) > 0)
    .map(([k]) => k)
    .sort();

  if (!activeDates.length) return { currentStreak: 0, maxStreak: 0, activeDays: 0 };

  const toDayNum = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  };

  let maxStreak = 1;
  let run = 1;
  for (let i = 1; i < activeDates.length; i++) {
    const diff = toDayNum(activeDates[i]) - toDayNum(activeDates[i - 1]);
    if (diff === 1) {
      run++;
      if (run > maxStreak) maxStreak = run;
    } else if (diff > 1) {
      run = 1;
    }
  }

  const todayKey = toLocalDateKey(new Date());
  const todayNum = toDayNum(todayKey);
  const lastNum = toDayNum(activeDates[activeDates.length - 1]);
  let currentStreak = 0;
  if (todayNum - lastNum <= 1) {
    currentStreak = 1;
    for (let i = activeDates.length - 2; i >= 0; i--) {
      if (toDayNum(activeDates[i + 1]) - toDayNum(activeDates[i]) === 1) currentStreak++;
      else break;
    }
  }

  return { currentStreak, maxStreak, activeDays: activeDates.length };
}

function normalizeLocksPayload(raw) {
  const unlockedProblems = {};
  const src = (raw && raw.unlockedProblems) || {};
  for (const code of OFFICIAL_EXAM_CODES) {
    unlockedProblems[code] = Boolean(src[code]);
  }
  return {
    globalUnlockAll: Boolean(raw && raw.globalUnlockAll),
    autoUnlockOnAC: Boolean(raw && raw.autoUnlockOnAC),
    unlockedProblems,
  };
}

function compactResultJson(problemObj) {
  const full = JSON.stringify(problemObj || {});
  if (full.length <= 65000) return full;
  const slim = {
    code: problemObj?.code || '',
    title: problemObj?.title || '',
    status: problemObj?.status || 'OK',
    earnedPoints: problemObj?.earnedPoints || 0,
    maxPoints: problemObj?.maxPoints || 100,
    compileLog: String(problemObj?.compileLog || '').slice(0, 6000),
    subtasks: (problemObj?.subtasks || []).map(st => ({
      name: st.name,
      maxPoints: st.maxPoints,
      earnedPoints: st.earnedPoints,
      acCount: st.acCount,
      totalCount: st.totalCount,
      tests: (st.tests || []).map(t => ({
        name: t.name,
        verdict: t.verdict,
        cpuMs: t.cpuMs,
        peakMB: t.peakMB || 0,
        detail: String(t.detail || '').slice(0, 120),
      })),
    })),
  };
  return JSON.stringify(slim).slice(0, 65000);
}

// --------------------- Auth & User Profile (Cached) ---------------------
export async function registerWithUsername(usernameRaw, password, displayNameRaw) {
  const username = normalizeUsername(usernameRaw);
  if (username.length < 3 || username.length > 24) {
    throw new Error('Tên đăng nhập phải dài 3–24 ký tự (chỉ gồm chữ thường, số và dấu gạch dưới _).');
  }
  if (!password || password.length < 6) {
    throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
  }
  const displayName = String(displayNameRaw || username).trim().slice(0, 50) || username;
  const cred = await createUserWithEmailAndPassword(auth, toSyntheticEmail(username), password);
  const nowIso = new Date().toISOString();
  const profile = {
    username,
    displayName,
    role: 'student',
    unlockedByKey: false,
    keyAttempt: '',
    acProblems: {},
    bestScores: {},
    createdAt: nowIso,
  };

  await setDoc(doc(db, 'users', cred.user.uid), profile);
  trackFsWrite('users', 1, `register:${username}`);

  const nowTs = getServerNowMs();
  // Write public/profiles FIRST so RTDB leaderboard mirror rule sees the profile immediately!
  await set(ref(rtdb, `public/profiles/${cred.user.uid}`), {
    username,
    displayName,
    bio: '',
    school: '',
    targetGoal: 'Chinh phục Giải HSG Tin học THPT',
    avatarColor: '#2563eb',
    joinedAt: nowIso,
    totalPoints: 0,
    examPoints: 0,
    roadmapPoints: 0,
    contestBonusPoints: 0,
    realExamAcCount: 0,
    solvedCount: 0,
    examSolved: 0,
    roadmapSolved: 0,
    totalSubs: 0,
    acSubs: 0,
    currentStreak: 0,
    maxStreak: 0,
    updatedAt: nowTs,
  });
  await set(ref(rtdb, `public/leaderboard/${cred.user.uid}`), {
    username,
    displayName,
    totalPoints: 0,
    examPoints: 0,
    roadmapPoints: 0,
    contestBonusPoints: 0,
    realExamAcCount: 0,
    solvedCount: 0,
    examSolved: 0,
    roadmapSolved: 0,
    currentStreak: 0,
    maxStreak: 0,
    totalSubs: 0,
    acSubs: 0,
    avatarColor: '#2563eb',
    updatedAt: nowTs,
  });
  quotaStats.rtdbOps += 2;

  const fullProfile = { uid: cred.user.uid, ...profile };
  saveUserProfileToCache(cred.user.uid, fullProfile);
  return fullProfile;
}

export async function loginWithUsername(usernameRaw, password) {
  const username = normalizeUsername(usernameRaw);
  if (username.length < 3) throw new Error('Tên đăng nhập không hợp lệ.');
  if (!password) throw new Error('Vui lòng nhập mật khẩu.');
  const cred = await signInWithEmailAndPassword(auth, toSyntheticEmail(username), password);
  return await fetchUserProfile(cred.user.uid, true);
}

export async function logoutUser() {
  clearClientCaches();
  await signOut(auth);
}

export async function fetchUserProfile(uid, forceRefresh = false) {
  if (!uid) return null;
  if (!forceRefresh && userProfileCache.has(uid)) {
    trackCacheSave(1);
    return userProfileCache.get(uid);
  }
  if (!forceRefresh) {
    const stored = readSessionTimed(USER_SESSION_PREFIX + uid, TTL_USER_PROFILE_MS);
    if (stored && stored.data) {
      userProfileCache.set(uid, stored.data);
      trackCacheSave(1);
      return stored.data;
    }
  }
  const snap = await getDoc(doc(db, 'users', uid));
  trackFsRead('users', 1, `users/${uid.slice(0, 8)}...`);
  if (!snap.exists()) return null;
  const prof = { uid, ...snap.data() };
  saveUserProfileToCache(uid, prof);
  return prof;
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      clearClientCaches();
      callback(null);
      return;
    }
    try {
      const prof = await fetchUserProfile(user.uid, false);
      callback(prof || {
        uid: user.uid,
        username: (user.email || '').split('@')[0],
        displayName: (user.email || '').split('@')[0],
        role: 'student',
        unlockedByKey: false,
        acProblems: {},
        bestScores: {},
      });
    } catch (_) {
      callback({
        uid: user.uid,
        username: (user.email || '').split('@')[0],
        displayName: (user.email || '').split('@')[0],
        role: 'student',
        unlockedByKey: false,
        acProblems: {},
        bestScores: {},
      });
    }
  });
}

// --------------------- RTDB Public Profiles & Activity Heatmap (0 Firestore Reads!) ---------------------
export async function fetchPublicProfileByUid(uid, forceRefresh = false) {
  if (!uid) return null;
  if (!forceRefresh && publicProfileCache.has(uid)) {
    const entry = publicProfileCache.get(uid);
    if (Date.now() - entry.ts <= TTL_PUBLIC_PROFILE_MS) {
      quotaStats.cacheHits++;
      return entry.data;
    }
  }
  const snap = await get(ref(rtdb, `public/profiles/${uid}`));
  quotaStats.rtdbOps++;
  if (!snap.exists()) return null;
  const prof = { uid, ...snap.val() };
  publicProfileCache.set(uid, { ts: Date.now(), data: prof });
  return prof;
}

export async function fetchPublicProfileByUsername(usernameRaw) {
  const username = normalizeUsername(usernameRaw);
  if (!username) return null;
  // 1. Check /public/profiles by username
  const qProf = rtdbQuery(ref(rtdb, 'public/profiles'), orderByChild('username'), equalTo(username), limitToLast(1));
  const snap = await get(qProf);
  quotaStats.rtdbOps++;
  if (snap.exists()) {
    let found = null;
    snap.forEach(c => { found = { uid: c.key, ...c.val() }; });
    if (found) {
      publicProfileCache.set(found.uid, { ts: Date.now(), data: found });
      return found;
    }
  }
  // 2. Fallback to /public/leaderboard for legacy users who haven't submitted since V2
  const qLb = rtdbQuery(ref(rtdb, 'public/leaderboard'), orderByChild('username'), equalTo(username), limitToLast(1));
  const lbSnap = await get(qLb);
  quotaStats.rtdbOps++;
  if (lbSnap.exists()) {
    let lb = null;
    lbSnap.forEach(c => { lb = { uid: c.key, ...c.val() }; });
    if (lb) {
      return {
        uid: lb.uid,
        username: lb.username,
        displayName: lb.displayName || lb.username,
        bio: '',
        school: '',
        targetGoal: '',
        avatarColor: lb.avatarColor || '#2563eb',
        totalPoints: Number(lb.totalPoints || 0),
        examPoints: Number(lb.examPoints ?? lb.totalPoints ?? 0),
        roadmapPoints: Number(lb.roadmapPoints || 0),
        solvedCount: Number(lb.solvedCount || 0),
        examSolved: Number(lb.examSolved ?? lb.solvedCount ?? 0),
        roadmapSolved: Number(lb.roadmapSolved || 0),
        currentStreak: Number(lb.currentStreak || 0),
        maxStreak: Number(lb.maxStreak || 0),
        totalSubs: Number(lb.totalSubs || 0),
        acSubs: Number(lb.acSubs || 0),
        examScores: lb.scores || {},
        roadmapScores: {},
        roadmapDone: {},
        activity: {},
        updatedAt: lb.updatedAt || Date.now(),
      };
    }
  }
  return null;
}

export async function fetchUserRecentSubmissions(uid, maxItems = 30, forceRefresh = false) {
  if (!uid) return [];
  const cacheKey = `${uid}_${maxItems}`;
  if (!forceRefresh && adminUserSubsCache.has(cacheKey)) {
    const entry = adminUserSubsCache.get(cacheKey);
    if (Date.now() - entry.ts <= TTL_ADMIN_SUBS_MS) {
      quotaStats.cacheHits++;
      return entry.items;
    }
  }
  const q = rtdbQuery(ref(rtdb, 'public/submissions'), orderByChild('uid'), equalTo(uid), limitToLast(maxItems));
  const snap = await get(q);
  quotaStats.rtdbOps++;
  const items = parseSubsSnapshot(snap);
  adminUserSubsCache.set(cacheKey, { ts: Date.now(), items });
  return items;
}

function summarizeProfileMetrics(prof) {
  const examScores = {};
  let examPoints = 0;
  let examSolved = 0;
  const rawExam = prof.examScores || {};
  for (const [k, v] of Object.entries(rawExam)) {
    if (OFFICIAL_EXAM_CODES.has(k)) {
      const cap = OFFICIAL_EXAM_MAX_POINTS[k] || 7;
      const n = Math.min(cap, Math.max(0, Number(v) || 0));
      examScores[k] = Number(n.toFixed(2));
      examPoints += n;
    }
  }
  // Exam solved count derived cleanly from acProblems or full max-point scores
  const acMap = prof._examAc || {};
  for (const code of OFFICIAL_EXAM_CODES) {
    const maxP = OFFICIAL_EXAM_MAX_POINTS[code] || 7;
    if (acMap[code] === true || (examScores[code] || 0) >= maxP - 1e-6) {
      examSolved++;
    }
  }
  examPoints = Math.min(100, Number(examPoints.toFixed(2)));

  const roadmapScores = {};
  const roadmapDone = {};
  let roadmapPoints = 0;
  let roadmapSolved = 0;
  const rawRmScores = prof.roadmapScores || {};
  const rawRmDone = prof.roadmapDone || {};
  for (const [k, v] of Object.entries(rawRmScores)) {
    if (ROADMAP_CODE_RE.test(k)) {
      const n = Math.min(100, Math.max(0, Number(v) || 0));
      roadmapScores[k] = Number(n.toFixed(2));
      roadmapPoints += n;
    }
  }
  for (const [k, v] of Object.entries(rawRmDone)) {
    if (ROADMAP_CODE_RE.test(k) && v === true) {
      roadmapDone[k] = true;
      roadmapSolved++;
      if (!(k in roadmapScores)) {
        roadmapScores[k] = 20;
        roadmapPoints += 20;
      }
    }
  }
  roadmapPoints = Math.min(250000, Number(roadmapPoints.toFixed(2)));
  const contestBonusPoints = Math.min(250000, Math.max(0, Number(Number(prof.contestBonusPoints || 0).toFixed(2))));
  const realExamAcCount = Math.min(3015, Math.max(0, Math.round(Number(prof.realExamAcCount || 0))));

  const baseTotalPoints = Math.min(251000, Number((examPoints + roadmapPoints).toFixed(2)));
  const totalPoints = Math.min(501000, Number((baseTotalPoints + contestBonusPoints).toFixed(2)));
  const solvedCount = Math.min(3015, examSolved + roadmapSolved);
  const { currentStreak, maxStreak } = computeActivityStreaks(prof.activity || {});

  return {
    examScores,
    roadmapScores,
    roadmapDone,
    examPoints,
    roadmapPoints,
    contestBonusPoints,
    realExamAcCount,
    baseTotalPoints,
    totalPoints,
    examSolved: Math.min(15, examSolved),
    roadmapSolved: Math.min(3000, roadmapSolved),
    solvedCount,
    currentStreak,
    maxStreak,
  };
}

export async function updateMyPublicProfileMeta(userProfile, metaPatch = {}) {
  if (!userProfile || !userProfile.uid) throw new Error('Bạn cần đăng nhập để cập nhật hồ sơ.');
  const uid = userProfile.uid;
  const existing = (await fetchPublicProfileByUid(uid, true)) || {};
  const username = normalizeUsername(existing.username || userProfile.username) || 'student';
  const displayName = String(metaPatch.displayName || existing.displayName || userProfile.displayName || username).trim().slice(0, 50) || username;
  const bio = String(metaPatch.bio ?? existing.bio ?? '').trim().slice(0, 160);
  const school = String(metaPatch.school ?? existing.school ?? '').trim().slice(0, 80);
  const targetGoal = String(metaPatch.targetGoal ?? existing.targetGoal ?? '').trim().slice(0, 80);
  const avatarColor = String(metaPatch.avatarColor || existing.avatarColor || '#2563eb').trim().slice(0, 24);
  const nowTs = getServerNowMs();

  // Keep existing verified server scores strictly intact during profile metadata edits (never mutate scores without a submission!)
  const existingExamScores = { ...(existing.examScores || {}) };
  const metrics = summarizeProfileMetrics({
    ...existing,
    examScores: existingExamScores,
    _examAc: {},
  });

  const nextProfile = {
    username,
    displayName,
    bio,
    school,
    targetGoal,
    avatarColor,
    joinedAt: existing.joinedAt || userProfile.createdAt || new Date().toISOString(),
    totalPoints: Number(existing.totalPoints ?? metrics.totalPoints),
    examPoints: Number(existing.examPoints ?? metrics.examPoints),
    roadmapPoints: Number(existing.roadmapPoints ?? metrics.roadmapPoints),
    contestBonusPoints: Number(existing.contestBonusPoints ?? metrics.contestBonusPoints ?? 0),
    realExamAcCount: Number(existing.realExamAcCount ?? metrics.realExamAcCount ?? 0),
    solvedCount: Number(existing.solvedCount ?? metrics.solvedCount),
    examSolved: Number(existing.examSolved ?? metrics.examSolved),
    roadmapSolved: Number(existing.roadmapSolved ?? metrics.roadmapSolved),
    totalSubs: Number(existing.totalSubs || 0),
    acSubs: Number(existing.acSubs || 0),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existing.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
  if (existing.lastSubId) nextProfile.lastSubId = existing.lastSubId;
  if (Number(existing.lastSubAt || 0) > 0) nextProfile.lastSubAt = Number(existing.lastSubAt);
  if (Number(existing.lastAcAt || 0) > 0) nextProfile.lastAcAt = Number(existing.lastAcAt);
  if (Object.keys(metrics.examScores).length) nextProfile.examScores = metrics.examScores;
  if (Object.keys(metrics.roadmapScores).length) nextProfile.roadmapScores = metrics.roadmapScores;
  if (Object.keys(metrics.roadmapDone).length) nextProfile.roadmapDone = metrics.roadmapDone;
  if (existing.activity && Object.keys(existing.activity).length) nextProfile.activity = existing.activity;

  const lbPayload = {
    username,
    displayName,
    totalPoints: nextProfile.totalPoints,
    examPoints: nextProfile.examPoints,
    roadmapPoints: nextProfile.roadmapPoints,
    contestBonusPoints: nextProfile.contestBonusPoints,
    realExamAcCount: nextProfile.realExamAcCount,
    solvedCount: nextProfile.solvedCount,
    examSolved: nextProfile.examSolved,
    roadmapSolved: nextProfile.roadmapSolved,
    currentStreak: nextProfile.currentStreak,
    maxStreak: nextProfile.maxStreak,
    totalSubs: nextProfile.totalSubs,
    acSubs: nextProfile.acSubs,
    avatarColor,
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) lbPayload.scores = metrics.examScores;

  // Write profile FIRST, then mirror leaderboard (required by hardened RTDB rules!)
  await set(ref(rtdb, `public/profiles/${uid}`), nextProfile);
  await set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload);
  quotaStats.rtdbOps += 2;
  const full = { uid, ...nextProfile };
  publicProfileCache.set(uid, { ts: Date.now(), data: full });
  return full;
}

// Security Hardening: NEVER push unverified localStorage scores to Cloud RTDB!
// Instead, safely pull the authoritative Cloud RTDB profile down to the client.
export async function syncLocalRoadmapToCloudProfile(userProfile) {
  if (!userProfile || !userProfile.uid) return null;
  const cloudProf = await fetchPublicProfileByUid(userProfile.uid, true);
  return cloudProf;
}

// --------------------- RTDB Public Locks (0 Firestore Reads!) ---------------------
export function subscribeLocks(callback) {
  const locksRef = ref(rtdb, 'public/locks');
  return onValue(locksRef, (snap) => {
    quotaStats.rtdbOps++;
    if (snap.exists()) callback(normalizeLocksPayload(snap.val()));
    else callback(normalizeLocksPayload({}));
  }, () => {
    callback(normalizeLocksPayload({}));
  });
}

// --------------------- RTDB Lazy Leaderboard (Top 100, 0 Firestore Reads!) ---------------------
export function subscribeLeaderboard(callback, maxEntries = 100) {
  const q = rtdbQuery(ref(rtdb, 'public/leaderboard'), orderByChild('totalPoints'), limitToLast(maxEntries));
  return onValue(q, (snap) => {
    quotaStats.rtdbOps++;
    const list = [];
    if (snap.exists()) {
      snap.forEach((child) => {
        list.push({ uid: child.key, ...child.val() });
      });
    }
    list.sort((a, b) =>
      (Number(b.totalPoints || 0) - Number(a.totalPoints || 0)) ||
      (Number(b.solvedCount || 0) - Number(a.solvedCount || 0)) ||
      String(a.username || '').localeCompare(String(b.username || ''))
    );
    callback(list);
  }, () => {
    callback([]);
  });
}

// --------------------- RTDB Paginated & Lazy Submissions (0 Firestore Reads!) ---------------------
function parseSubsSnapshot(snap) {
  const list = [];
  if (snap && snap.exists()) {
    snap.forEach((child) => {
      list.push({ id: child.key, ...child.val() });
    });
  }
  list.sort((a, b) => (Number(b.ts || 0) - Number(a.ts || 0)) || String(b.id).localeCompare(String(a.id)));
  return list;
}

export function subscribeLatestSubmissions(pageSize = SUBMISSIONS_PAGE_SIZE, callback) {
  const q = rtdbQuery(ref(rtdb, 'public/submissions'), orderByChild('ts'), limitToLast(pageSize));
  return onValue(q, (snap) => {
    quotaStats.rtdbOps++;
    callback(parseSubsSnapshot(snap));
  }, () => {
    callback([]);
  });
}

export async function fetchOlderSubmissions(oldestTs, oldestId = null, pageSize = SUBMISSIONS_PAGE_SIZE) {
  if (!Number.isFinite(Number(oldestTs))) return { items: [], hasMore: false };
  const cursor = oldestId ? endBefore(Number(oldestTs), String(oldestId)) : endBefore(Number(oldestTs));
  const q = rtdbQuery(ref(rtdb, 'public/submissions'), orderByChild('ts'), cursor, limitToLast(pageSize));
  const snap = await get(q);
  quotaStats.rtdbOps++;
  const items = parseSubsSnapshot(snap);
  return { items, hasMore: items.length >= pageSize };
}

export async function fetchProblemSubmissions(probCode, maxItems = SUBMISSIONS_PAGE_SIZE) {
  if (!isAnyValidProblemCode(probCode)) return [];
  const q = rtdbQuery(
    ref(rtdb, 'public/submissions'),
    orderByChild('probCode'),
    equalTo(probCode),
    limitToLast(maxItems)
  );
  const snap = await get(q);
  quotaStats.rtdbOps++;
  return parseSubsSnapshot(snap);
}

// --------------------- Protected Editorials (Firestore + sessionStorage Cache) ---------------------
export async function unlockAccountWithKey(uid, keyAttempt) {
  const cleanKey = String(keyAttempt || '').trim();
  if (cleanKey.length < 6) {
    throw new Error('Mã mở khóa không hợp lệ (tối thiểu 6 ký tự).');
  }
  await updateDoc(doc(db, 'users', uid), {
    unlockedByKey: true,
    keyAttempt: cleanKey,
  });
  trackFsWrite('users', 1, `unlockByKey:${uid.slice(0, 8)}`);
  const cached = userProfileCache.get(uid);
  if (cached) {
    const updated = { ...cached, unlockedByKey: true, keyAttempt: cleanKey };
    saveUserProfileToCache(uid, updated);
    return updated;
  }
  return await fetchUserProfile(uid, true);
}

export async function fetchProtectedEditorial(probCode) {
  if (editorialMemCache.has(probCode)) {
    trackCacheSave(1);
    return editorialMemCache.get(probCode);
  }
  try {
    const raw = sessionStorage.getItem(ED_SESSION_PREFIX + probCode);
    if (raw) {
      const parsed = JSON.parse(raw);
      editorialMemCache.set(probCode, parsed);
      trackCacheSave(1);
      return parsed;
    }
  } catch (_) {}

  const snap = await getDoc(doc(db, 'editorials', probCode));
  trackFsRead('editorials', 1, `editorials/${probCode}`);
  if (!snap.exists()) throw new Error('Không tìm thấy tài liệu đáp án cho bài ' + probCode);
  const data = snap.data();
  editorialMemCache.set(probCode, data);
  try {
    sessionStorage.setItem(ED_SESSION_PREFIX + probCode, JSON.stringify(data));
  } catch (_) {}
  return data;
}

// --------------------- Protected Roadmap Solution Fetch (RTDB Rule-Locked to AC/Admin!) ---------------------
export async function fetchRoadmapSolution(probCode) {
  if (!isRoadmapCode(probCode)) return null;
  if (roadmapSolutionCache.has(probCode)) {
    trackCacheSave(1);
    return roadmapSolutionCache.get(probCode);
  }
  const snap = await get(ref(rtdb, `roadmap_solutions/${probCode}`));
  quotaStats.rtdbOps++;
  if (!snap.exists()) return null;
  const code = String(snap.val() || '');
  if (code) roadmapSolutionCache.set(probCode, code);
  return code || null;
}

// --------------------- Unified Record Submission (Official Exams + Roadmap!) ---------------------
export async function recordCloudSubmission(userProfile, record) {
  if (!userProfile || !userProfile.uid) return null;
  const uid = userProfile.uid;
  const ts = getServerNowMs();
  const nowIso = new Date(ts).toISOString();
  const subId = sanitizeSubId(record.id);

  const isRm = isRoadmapCode(record.probCode);
  const probCode = isAnyValidProblemCode(record.probCode) ? record.probCode : 'CHIA3';
  const examId = isRm
    ? (/^CH(0[1-9]|1[0-2])$/.test(String(record.examId || '')) ? record.examId : 'CH01')
    : (/^De_0[1-5]$/.test(String(record.examId || '')) ? record.examId : 'De_01');
  const maxCap = isRm ? 100 : (OFFICIAL_EXAM_MAX_POINTS[probCode] || 7);
  const maxPoints = Math.min(maxCap, Math.max(0, Number(record.maxPoints) || maxCap));
  const totalTests = Math.min(20, Math.max(0, Math.round(Number(record.totalTests) || 20)));
  const acTests = Math.min(totalTests, Math.max(0, Math.round(Number(record.acTests) || 0)));
  const verdict = VALID_VERDICTS.has(record.verdict) ? record.verdict : 'RTE';
  // Snap full-AC score strictly to maxPoints so subtask float rounding never loses 0.01pt
  const rawEarned = verdict === 'AC' ? maxPoints : (Number(record.earnedPoints) || 0);
  const earnedPoints = Math.min(maxPoints, Math.max(0, rawEarned));
  const scoreMode = String(record.scoreMode || 'test').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'test';
  const lessonId = isRm ? `L${probCode.slice(1, 3)}` : '';

  const safeCode = (String(record.code || '// empty').slice(0, 32768)) || '// empty';
  const codeLen = Math.min(32768, Math.max(1, safeCode.trim().length));
  const codeHash = await computeCodeSha256Hex(safeCode);
  const judgeEngine = record.judgeEngine === 'local' ? 'local' : 'cloud';
  const solveDurationSec = Math.min(86400, Math.max(0, Math.round(Number(record.solveDurationSec) || 0)));
  const scoreMultiplier = Number(record.scoreMultiplier || 1);
  const contestMode = String(record.contestMode || 'practice');
  const contestId = String(record.contestId || examId);
  const extraMeta = {
    solveDurationSec,
    scoreMultiplier,
    contestMode,
    contestId,
    multipliedPoints: Number((earnedPoints * scoreMultiplier).toFixed(2)),
  };
  const isAdmUser = userProfile.role === 'admin' || uid === ROOT_ADMIN_UID;
  const effectiveAudit = isAdmUser && record.aiAudit
    ? { ...record.aiAudit, score: 0, staticScore: 0, behaviorScore: 0, riskLevel: 'clean', reviewStatus: 'cleared', topReasons: '👑 Bài nộp của Quản trị viên / Giáo viên (Miễn kiểm AI · 0%)' }
    : record.aiAudit;
  const problemWithAudit = effectiveAudit && typeof effectiveAudit === 'object'
    ? { ...(record.problem || {}), _aiAudit: compactAiAuditForResultJson(effectiveAudit), _meta: extraMeta }
    : { ...(record.problem || {}), _meta: extraMeta };
  const safeResult = compactResultJson(problemWithAudit);

  // 1. Unified public submission metadata -> RTDB (server-validated maxPoints, cooldown, codeLen/codeHash!)
  const rtdbSubPayload = {
    uid,
    username: normalizeUsername(userProfile.username) || 'student',
    displayName: String(userProfile.displayName || userProfile.username || 'Thí sinh').slice(0, 50),
    examId,
    probCode,
    kind: isRm ? 'roadmap' : 'exam',
    verdict,
    earnedPoints: Number(earnedPoints.toFixed(2)),
    maxPoints: Number(maxPoints.toFixed(2)),
    acTests,
    totalTests,
    maxCpuMs: Math.min(120000, Math.max(0, Math.round(Number(record.maxCpuMs) || 0))),
    maxMemMB: Math.min(2048, Math.max(0, Number(record.maxMemMB) || 0)),
    scoreMode,
    codeLen,
    codeHash,
    judgeEngine,
    ts,
    createdAt: nowIso,
  };
  if (lessonId) rtdbSubPayload.lessonId = lessonId;

  await set(ref(rtdb, `public/submissions/${subId}`), rtdbSubPayload);
  quotaStats.rtdbOps++;

  // 1B. Silent Admin-only Anti-AI Audit record -> RTDB /admin_ai_audit/{subId} (NEVER blocks submission!)
  if (effectiveAudit && typeof effectiveAudit === 'object') {
    recordSubmissionAiAudit(userProfile, {
      subId,
      examId,
      probCode,
      verdict,
      earnedPoints: Number(earnedPoints.toFixed(2)),
      maxPoints: Number(maxPoints.toFixed(2)),
      reviewStatus: isAdmUser ? 'cleared' : (effectiveAudit.reviewStatus || 'pending'),
      reviewNote: isAdmUser ? 'Miễn kiểm AI (Quản trị viên)' : (effectiveAudit.reviewNote || ''),
      reviewedAt: isAdmUser ? ts : 0,
      ts,
      createdAt: nowIso,
    }, effectiveAudit).catch(() => {});
  }
  invalidateCommunityStatsCache();

  // 2. Private source code & 20-test breakdown -> Firestore (owner/admin readable)
  const privPayload = {
    uid,
    probCode,
    code: safeCode,
    resultJson: safeResult,
    createdAt: nowIso,
  };
  try {
    await setDoc(doc(db, 'submission_codes', subId), privPayload);
    trackFsWrite('submission_codes', 1, `save:${subId}`);
    submissionCodeCache.set(subId, privPayload);
    writeSubCodeLruEntry(subId, privPayload);
  } catch (codeErr) {
    console.warn('Private code save note:', codeErr.message);
  }

  // 3. Official exam monotonic score update on Firestore users/{uid} (only for the 15 official codes)
  let fresh = userProfileCache.get(uid) || (await fetchUserProfile(uid, false)) || userProfile;
  if (!isRm) {
    const computeMerged = (baseProf) => {
      const bs = { ...(baseProf.bestScores || {}) };
      const ap = { ...(baseProf.acProblems || {}) };
      const prev = Number(bs[probCode] || 0);
      const rounded = Number(earnedPoints.toFixed(2));
      const higher = rounded > prev + 1e-6 || !(probCode in bs);
      const ac = (verdict === 'AC' || rounded >= maxPoints - 1e-6) && ap[probCode] !== true;
      if (higher) bs[probCode] = Math.max(prev, rounded);
      if (ac) ap[probCode] = true;
      return { bestScores: bs, acProblems: ap, changed: higher || ac };
    };

    let merged = computeMerged(fresh);
    if (merged.changed) {
      try {
        await updateDoc(doc(db, 'users', uid), { bestScores: merged.bestScores, acProblems: merged.acProblems });
        trackFsWrite('users', 1, `scores:${probCode}`);
      } catch (_) {
        fresh = (await fetchUserProfile(uid, true)) || fresh;
        merged = computeMerged(fresh);
        if (merged.changed) {
          await updateDoc(doc(db, 'users', uid), { bestScores: merged.bestScores, acProblems: merged.acProblems });
          trackFsWrite('users', 1, `scores-retry:${probCode}`);
        }
      }
    }
    fresh = { ...fresh, bestScores: merged.bestScores, acProblems: merged.acProblems };
    saveUserProfileToCache(uid, fresh);
  }

  // 4. Update unified RTDB public/profiles/{uid} (with 365-day Activity Dot Map & submission proof!) & public/leaderboard/{uid}
  const existingPub = (await fetchPublicProfileByUid(uid, true)) || {};
  const examScores = { ...(existingPub.examScores || {}) };
  const roadmapScores = { ...(existingPub.roadmapScores || {}) };
  const roadmapDone = { ...(existingPub.roadmapDone || {}) };

  const roundedEarned = Number(earnedPoints.toFixed(2));
  let pointGain = 0;
  let newlySolved = false;
  if (isRm) {
    const prev = Number(roadmapScores[probCode] || 0);
    if (roundedEarned > prev) {
      pointGain = Number((roundedEarned - prev).toFixed(2));
      roadmapScores[probCode] = roundedEarned;
    } else if (!(probCode in roadmapScores)) {
      roadmapScores[probCode] = roundedEarned;
      pointGain = roundedEarned;
    }
    if (verdict === 'AC') {
      if (roadmapDone[probCode] !== true) newlySolved = true;
      roadmapDone[probCode] = true;
    }
  } else {
    const prev = Number((existingPub.examScores || {})[probCode] || 0);
    if (roundedEarned > prev) pointGain = Number((roundedEarned - prev).toFixed(2));
    const maxP = OFFICIAL_EXAM_MAX_POINTS[probCode] || 7;
    if (prev < maxP - 1e-6 && (verdict === 'AC' || roundedEarned >= maxP - 1e-6)) newlySolved = true;
    examScores[probCode] = Math.max(prev, roundedEarned);
  }

  // Recompute authoritative contestBonusPoints & realExamAcCount from RTDB submissions (includes this new submission!)
  const prevBonus = Number(existingPub.contestBonusPoints || 0);
  const prevRealAc = Number(existingPub.realExamAcCount || 0);
  let nextBonus = prevBonus;
  let nextRealAc = prevRealAc;
  try {
    const freshComm = await fetchCommunitySubmissionsStats(true);
    const uBonus = freshComm?.userBonusMap?.get(uid);
    if (uBonus) {
      const targetBonus = Number(uBonus.contestBonusPoints || 0);
      const targetRealAc = Number(uBonus.realExamAcCount || 0);
      if (isAdmUser) {
        nextBonus = targetBonus;
        nextRealAc = targetRealAc;
      } else {
        // Respect RTDB per-submission monotonic bonus bound for non-admin writes
        const parsedSm = parseScoreModeMetaLocal(scoreMode);
        const maxBonusStep = parsedSm.multiplier >= 10
          ? roundedEarned * 9
          : (parsedSm.multiplier >= 4 ? roundedEarned * 3 : (parsedSm.multiplier >= 3 ? roundedEarned * 2 : 0));
        nextBonus = Number(Math.min(targetBonus, prevBonus + maxBonusStep).toFixed(2));
        nextBonus = Math.max(prevBonus, nextBonus);
        const maxRealAcStep = (parsedSm.multiplier >= 10 && verdict === 'AC') ? 1 : 0;
        nextRealAc = Math.max(prevRealAc, Math.min(targetRealAc, prevRealAc + maxRealAcStep));
      }
    }
  } catch (_) {}
  const bonusGain = Math.max(0, Number((nextBonus - prevBonus).toFixed(2)));

  // Update daily activity heatmap bucket
  const dayKey = toLocalDateKey(new Date(ts));
  const activity = { ...(existingPub.activity || {}) };
  const curDay = activity[dayKey] || { subs: 0, ac: 0, pts: 0 };
  activity[dayKey] = {
    subs: Math.min(5000, Number(curDay.subs || 0) + 1),
    ac: Math.min(5000, Number(curDay.ac || 0) + (verdict === 'AC' ? 1 : 0)),
    pts: Math.min(50000, Number((Number(curDay.pts || 0) + Math.max(0, pointGain) + bonusGain).toFixed(2))),
  };

  const metrics = summarizeProfileMetrics({
    examScores,
    roadmapScores,
    roadmapDone,
    contestBonusPoints: nextBonus,
    realExamAcCount: nextRealAc,
    activity,
    _examAc: {},
  });

  const username = normalizeUsername(existingPub.username || fresh.username) || 'student';
  const displayName = String(existingPub.displayName || fresh.displayName || username).slice(0, 50);
  const avatarColor = String(existingPub.avatarColor || '#2563eb').slice(0, 24);
  const nowTs = getServerNowMs();
  const prevTotalPts = Number(existingPub.totalPoints || 0);
  const prevSolved = Number(existingPub.solvedCount || 0);
  const gainedScoreOrSolve = (metrics.totalPoints > prevTotalPts + 0.01) || (metrics.solvedCount > prevSolved) || pointGain > 0 || bonusGain > 0 || newlySolved;
  const nextLastAcAt = gainedScoreOrSolve ? ts : Number(existingPub.lastAcAt || 0);

  const nextPubProfile = {
    username,
    displayName,
    bio: String(existingPub.bio || '').slice(0, 160),
    school: String(existingPub.school || '').slice(0, 80),
    targetGoal: String(existingPub.targetGoal || 'Chinh phục Giải HSG Tin học THPT').slice(0, 80),
    avatarColor,
    joinedAt: existingPub.joinedAt || fresh.createdAt || nowIso,
    totalPoints: metrics.totalPoints,
    examPoints: metrics.examPoints,
    roadmapPoints: metrics.roadmapPoints,
    contestBonusPoints: metrics.contestBonusPoints,
    realExamAcCount: metrics.realExamAcCount,
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: Math.min(100000, Number(existingPub.totalSubs || 0) + 1),
    acSubs: Math.min(100000, Number(existingPub.acSubs || 0) + (verdict === 'AC' ? 1 : 0)),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existingPub.maxStreak || 0), metrics.maxStreak),
    lastSubId: subId,
    lastSubAt: ts,
    updatedAt: nowTs,
  };
  if (nextLastAcAt > 0) nextPubProfile.lastAcAt = nextLastAcAt;
  if (Object.keys(metrics.examScores).length) nextPubProfile.examScores = metrics.examScores;
  if (Object.keys(metrics.roadmapScores).length) nextPubProfile.roadmapScores = metrics.roadmapScores;
  if (Object.keys(metrics.roadmapDone).length) nextPubProfile.roadmapDone = metrics.roadmapDone;
  if (Object.keys(activity).length) nextPubProfile.activity = activity;

  const lbPayload = {
    username,
    displayName,
    totalPoints: nextPubProfile.totalPoints,
    examPoints: nextPubProfile.examPoints,
    roadmapPoints: nextPubProfile.roadmapPoints,
    contestBonusPoints: nextPubProfile.contestBonusPoints,
    realExamAcCount: nextPubProfile.realExamAcCount,
    solvedCount: nextPubProfile.solvedCount,
    examSolved: nextPubProfile.examSolved,
    roadmapSolved: nextPubProfile.roadmapSolved,
    currentStreak: nextPubProfile.currentStreak,
    maxStreak: nextPubProfile.maxStreak,
    totalSubs: nextPubProfile.totalSubs,
    acSubs: nextPubProfile.acSubs,
    avatarColor,
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) lbPayload.scores = metrics.examScores;

  // Write profile FIRST, then leaderboard (enforced by RTDB cross-mirror security rule!)
  await set(ref(rtdb, `public/profiles/${uid}`), nextPubProfile);
  await set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload);
  quotaStats.rtdbOps += 2;
  const fullPub = { uid, ...nextPubProfile };
  publicProfileCache.set(uid, { ts: Date.now(), data: fullPub });

  return { subId, updatedProfile: fresh, publicProfile: fullPub };
}

export async function fetchPrivateSubmissionCode(subId) {
  if (submissionCodeCache.has(subId)) {
    trackCacheSave(1);
    return submissionCodeCache.get(subId);
  }
  const lruMap = readSubCodeLruMap();
  if (lruMap[subId] && lruMap[subId].data) {
    const cached = lruMap[subId].data;
    submissionCodeCache.set(subId, cached);
    trackCacheSave(1);
    return cached;
  }
  const snap = await getDoc(doc(db, 'submission_codes', subId));
  trackFsRead('submission_codes', 1, `submission_codes/${subId}`);
  if (!snap.exists()) return null;
  const data = snap.data();
  submissionCodeCache.set(subId, data);
  writeSubCodeLruEntry(subId, data);
  return data;
}

// --------------------- Admin Only Operations (Zero-Firestore-Read First!) ---------------------
function normalizeCrmData(raw) {
  const groups = {};
  if (raw && raw.groups && typeof raw.groups === 'object') {
    for (const [id, g] of Object.entries(raw.groups)) {
      if (g && g.name) {
        groups[id] = {
          id,
          name: String(g.name).slice(0, 48),
          color: String(g.color || '#2563eb').slice(0, 24),
          description: String(g.description || '').slice(0, 160),
          updatedAt: Number(g.updatedAt || Date.now()),
        };
      }
    }
  }
  const students = {};
  if (raw && raw.students && typeof raw.students === 'object') {
    for (const [uid, s] of Object.entries(raw.students)) {
      if (s && typeof s === 'object') {
        students[uid] = { ...s };
      }
    }
  }
  const meta = {
    lastFirestoreSyncAt: Number(raw?.meta?.lastFirestoreSyncAt || 0),
    lastFirestoreUserCount: Number(raw?.meta?.lastFirestoreUserCount || 0),
  };
  return { groups, students, meta };
}

function readLocalCrmFallback() {
  try {
    const raw = localStorage.getItem(ADMIN_CRM_LOCAL_KEY);
    if (raw) return normalizeCrmData(JSON.parse(raw));
  } catch (_) {}
  return normalizeCrmData({});
}

function writeLocalCrmFallback(crmData) {
  try {
    localStorage.setItem(ADMIN_CRM_LOCAL_KEY, JSON.stringify(crmData));
  } catch (_) {}
}

function sanitizeCrmStudentRecord(uid, raw) {
  const out = { updatedAt: Number(raw.updatedAt || Date.now()) };
  const uname = String(raw.username || '').trim().slice(0, 32);
  if (uname) out.username = uname;
  const dname = String(raw.displayName || '').trim().slice(0, 60);
  if (dname) out.displayName = dname;
  if (typeof raw.classGroup === 'string') out.classGroup = raw.classGroup.trim().slice(0, 48);
  if (VALID_CRM_STATUSES.has(raw.status)) out.status = raw.status;
  if (typeof raw.tags === 'string') out.tags = raw.tags.trim().slice(0, 160);
  if (typeof raw.teacherNote === 'string') out.teacherNote = raw.teacherNote.trim().slice(0, 1000);
  if (raw.roleMirror === 'admin' || raw.roleMirror === 'student') out.roleMirror = raw.roleMirror;
  if (typeof raw.unlockedMirror === 'boolean') out.unlockedMirror = raw.unlockedMirror;
  if (typeof raw.joinedAt === 'string' && raw.joinedAt.length > 0) out.joinedAt = raw.joinedAt.slice(0, 40);
  if (typeof raw.lastFirestoreSync === 'number' && Number.isFinite(raw.lastFirestoreSync)) {
    out.lastFirestoreSync = Math.round(raw.lastFirestoreSync);
  }
  return out;
}

export async function adminFetchSecretKey(forceRefresh = false) {
  if (!forceRefresh && adminSecretKeyCache && Date.now() - adminSecretKeyCache.ts <= TTL_ADMIN_FS_MS) {
    trackCacheSave(1);
    return adminSecretKeyCache.value;
  }
  if (!forceRefresh) {
    const stored = readSessionTimed(ADMIN_SECRET_SESSION_KEY, TTL_ADMIN_FS_MS);
    if (stored && typeof stored.data === 'string') {
      adminSecretKeyCache = { ts: stored.ts, value: stored.data };
      trackCacheSave(1);
      return stored.data;
    }
  }
  const snap = await getDoc(doc(db, 'config', 'secrets'));
  trackFsRead('config', 1, 'config/secrets');
  const val = snap.exists() ? String(snap.data().unlockKey || '') : '';
  adminSecretKeyCache = { ts: Date.now(), value: val };
  writeSessionTimed(ADMIN_SECRET_SESSION_KEY, val);
  return val;
}

export async function adminSaveLocks(locksObj) {
  const clean = normalizeLocksPayload(locksObj);
  const nowIso = new Date().toISOString();

  await Promise.all([
    setDoc(doc(db, 'config', 'locks'), {
      ...clean,
      updatedAt: nowIso,
    }),
    set(ref(rtdb, 'public/locks'), {
      ...clean,
      updatedAt: Date.now(),
    }),
  ]);
  trackFsWrite('config', 1, 'config/locks');
  quotaStats.rtdbOps++;
}

export async function adminSaveSecretKey(newKey) {
  const trimmed = String(newKey || '').trim().slice(0, 128);
  if (trimmed.length > 0 && trimmed.length < 6) {
    throw new Error('Mã mở khóa phải có ít nhất 6 ký tự (hoặc để trống để tắt mở khóa bằng mã).');
  }
  await setDoc(doc(db, 'config', 'secrets'), {
    unlockKey: trimmed,
    updatedAt: new Date().toISOString(),
  });
  trackFsWrite('config', 1, 'config/secrets');
  adminSecretKeyCache = { ts: Date.now(), value: trimmed };
  writeSessionTimed(ADMIN_SECRET_SESSION_KEY, trimmed);
}

// 0-Firestore-Read full RTDB student roster (all entries in /public/leaderboard)
export async function adminFetchRtdbRoster(forceRefresh = false) {
  if (!forceRefresh && adminRosterCache && Date.now() - adminRosterCache.ts <= TTL_ADMIN_RTDB_MS) {
    trackCacheSave(Math.max(1, adminRosterCache.items.length));
    return adminRosterCache.items;
  }
  const snap = await get(ref(rtdb, 'public/leaderboard'));
  quotaStats.rtdbOps++;
  const items = [];
  if (snap.exists()) {
    snap.forEach((child) => {
      items.push({ uid: child.key, ...child.val() });
    });
  }
  adminRosterCache = { ts: Date.now(), items };
  // Loading roster via RTDB instead of Firestore users collection avoids N Firestore reads!
  trackRtdbReadAvoidance(Math.max(1, items.length));
  return items;
}

// 0-Firestore-Read full RTDB profiles snapshot (lazy-loaded for deep class-wide analytics)
export async function adminFetchAllPublicProfiles(forceRefresh = false) {
  if (!forceRefresh && adminAllProfilesCache && Date.now() - adminAllProfilesCache.ts <= TTL_ADMIN_RTDB_MS) {
    trackCacheSave(Math.max(1, adminAllProfilesCache.map.size));
    return adminAllProfilesCache.map;
  }
  const snap = await get(ref(rtdb, 'public/profiles'));
  quotaStats.rtdbOps++;
  const map = new Map();
  const now = Date.now();
  if (snap.exists()) {
    snap.forEach((child) => {
      const prof = { uid: child.key, ...child.val() };
      map.set(child.key, prof);
      publicProfileCache.set(child.key, { ts: now, data: prof });
    });
  }
  adminAllProfilesCache = { ts: now, map };
  trackRtdbReadAvoidance(Math.max(1, map.size));
  return map;
}

// 0-Firestore-Read Admin CRM (groups, teacher notes, tags, status, Firestore mirrors)
export async function adminFetchCrm(forceRefresh = false) {
  if (!forceRefresh && adminCrmCache && Date.now() - adminCrmCache.ts <= TTL_ADMIN_RTDB_MS) {
    quotaStats.cacheHits++;
    return { data: adminCrmCache.data, mode: adminCrmCache.mode };
  }
  try {
    const snap = await get(ref(rtdb, 'admin_crm'));
    quotaStats.rtdbOps++;
    const data = normalizeCrmData(snap.exists() ? snap.val() : {});
    adminCrmCache = { ts: Date.now(), data, mode: 'rtdb' };
    writeLocalCrmFallback(data);
    return { data, mode: 'rtdb' };
  } catch (err) {
    const fallback = readLocalCrmFallback();
    adminCrmCache = { ts: Date.now(), data: fallback, mode: 'local', error: err?.message || 'permission' };
    return { data: fallback, mode: 'local' };
  }
}

export async function adminSaveCrmGroup({ id, name, color = '#2563eb', description = '' }) {
  const cleanName = String(name || '').trim().slice(0, 48);
  if (!cleanName) throw new Error('Tên lớp/nhóm không được để trống.');
  const cleanId =
    String(id || '')
      .replace(/[^A-Za-z0-9_-]/g, '')
      .slice(0, 32) ||
    ('GRP_' + Date.now().toString(36).toUpperCase());
  const payload = {
    name: cleanName,
    color: String(color || '#2563eb').slice(0, 24),
    description: String(description || '').trim().slice(0, 160),
    updatedAt: Date.now(),
  };
  if (!adminCrmCache) await adminFetchCrm(false);
  adminCrmCache.data.groups[cleanId] = { id: cleanId, ...payload };
  writeLocalCrmFallback(adminCrmCache.data);
  if (adminCrmCache.mode === 'rtdb') {
    await set(ref(rtdb, `admin_crm/groups/${cleanId}`), payload);
    quotaStats.rtdbOps++;
  }
  return { id: cleanId, ...payload };
}

export async function adminDeleteCrmGroup(groupId) {
  if (!groupId) return;
  if (!adminCrmCache) await adminFetchCrm(false);
  delete adminCrmCache.data.groups[groupId];
  writeLocalCrmFallback(adminCrmCache.data);
  if (adminCrmCache.mode === 'rtdb') {
    await remove(ref(rtdb, `admin_crm/groups/${groupId}`));
    quotaStats.rtdbOps++;
  }
}

export async function adminSaveStudentCrm(uid, patch = {}) {
  if (!uid) return null;
  if (!adminCrmCache) await adminFetchCrm(false);
  const existing = adminCrmCache.data.students[uid] || {};
  const merged = sanitizeCrmStudentRecord(uid, {
    ...existing,
    ...patch,
    updatedAt: Date.now(),
  });
  adminCrmCache.data.students[uid] = merged;
  writeLocalCrmFallback(adminCrmCache.data);
  if (adminCrmCache.mode === 'rtdb') {
    await set(ref(rtdb, `admin_crm/students/${uid}`), merged);
    quotaStats.rtdbOps++;
  }
  return merged;
}

export async function adminBulkUpdateStudentCrm(uids, patch = {}) {
  const list = Array.from(new Set((uids || []).filter(Boolean)));
  if (!list.length) return 0;
  if (!adminCrmCache) await adminFetchCrm(false);
  const now = Date.now();
  const multiUpdates = {};
  for (const uid of list) {
    const existing = adminCrmCache.data.students[uid] || {};
    const merged = sanitizeCrmStudentRecord(uid, { ...existing, ...patch, updatedAt: now });
    adminCrmCache.data.students[uid] = merged;
    multiUpdates[uid] = merged;
  }
  writeLocalCrmFallback(adminCrmCache.data);
  if (adminCrmCache.mode === 'rtdb') {
    await update(ref(rtdb, 'admin_crm/students'), multiUpdates);
    quotaStats.rtdbOps++;
  }
  return list.length;
}

export async function adminExportCrmBackup() {
  const { data } = await adminFetchCrm(false);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    groups: data.groups || {},
    students: data.students || {},
  };
}

export async function adminImportCrmBackup(backupObj) {
  if (!backupObj || typeof backupObj !== 'object') throw new Error('Tệp sao lưu JSON không hợp lệ.');
  const normalized = normalizeCrmData(backupObj);
  if (!adminCrmCache) await adminFetchCrm(false);
  const now = Date.now();
  for (const [gid, g] of Object.entries(normalized.groups)) {
    if (/^[A-Za-z0-9_-]{1,32}$/.test(gid)) {
      await adminSaveCrmGroup({ id: gid, name: g.name, color: g.color, description: g.description });
    }
  }
  const stuUpdates = {};
  for (const [uid, s] of Object.entries(normalized.students)) {
    const existing = adminCrmCache.data.students[uid] || {};
    const merged = sanitizeCrmStudentRecord(uid, { ...existing, ...s, updatedAt: now });
    adminCrmCache.data.students[uid] = merged;
    stuUpdates[uid] = merged;
  }
  writeLocalCrmFallback(adminCrmCache.data);
  if (adminCrmCache.mode === 'rtdb' && Object.keys(stuUpdates).length) {
    await update(ref(rtdb, 'admin_crm/students'), stuUpdates);
    quotaStats.rtdbOps++;
  }
  return {
    groupsCount: Object.keys(normalized.groups).length,
    studentsCount: Object.keys(stuUpdates).length,
  };
}

// 1-Read Firestore User Count via Aggregation Query (costs 1 read per 1,000 users!)
export async function adminGetFirestoreUserCount() {
  const snap = await getCountFromServer(collection(db, 'users'));
  const total = Number(snap.data().count || 0);
  const billableReads = Math.max(1, Math.ceil(total / 1000));
  trackFsRead('users', billableReads, `count(users) = ${total}`);
  return total;
}

// Lazy single-student Firestore profile inspection (1 read, cached!)
export async function adminFetchFirestoreUser(uid, forceRefresh = false) {
  const prof = await fetchUserProfile(uid, forceRefresh);
  if (prof && adminCrmCache) {
    const cur = adminCrmCache.data.students[uid] || {};
    const needMirror =
      cur.roleMirror !== prof.role ||
      cur.unlockedMirror !== Boolean(prof.unlockedByKey) ||
      cur.username !== prof.username;
    if (needMirror) {
      await adminSaveStudentCrm(uid, {
        username: prof.username,
        displayName: prof.displayName || prof.username,
        roleMirror: prof.role === 'admin' ? 'admin' : 'student',
        unlockedMirror: Boolean(prof.unlockedByKey),
        joinedAt: prof.createdAt || cur.joinedAt || '',
        lastFirestoreSync: Date.now(),
      }).catch(() => {});
    }
  }
  return prof;
}

export function adminGetCachedFirestoreUsers() {
  if (adminFsUsersCache && Date.now() - adminFsUsersCache.ts <= TTL_ADMIN_FS_MS) {
    return { items: adminFsUsersCache.items, ts: adminFsUsersCache.ts };
  }
  const stored = readSessionTimed(ADMIN_FS_USERS_SESSION_KEY, TTL_ADMIN_FS_MS);
  if (stored && Array.isArray(stored.data)) {
    adminFsUsersCache = { ts: stored.ts, items: stored.data };
    return { items: stored.data, ts: stored.ts };
  }
  return { items: [], ts: 0 };
}

// Cached full Firestore users list (NEVER auto-called; triggered explicitly by Admin Sync!)
export async function adminListAllUsers(forceRefresh = false) {
  if (!forceRefresh) {
    const cached = adminGetCachedFirestoreUsers();
    if (cached.ts > 0) {
      trackCacheSave(Math.max(1, cached.items.length));
      return cached.items;
    }
  }
  const snap = await getDocs(collection(db, 'users'));
  trackFsRead('users', Math.max(1, snap.size), `syncAllUsers (${snap.size} docs)`);
  const list = [];
  snap.forEach(d => {
    const u = { uid: d.id, ...d.data() };
    list.push(u);
    saveUserProfileToCache(d.id, u);
  });
  list.sort((a, b) => (a.role === 'admin' ? -1 : b.role === 'admin' ? 1 : String(a.username || '').localeCompare(String(b.username || ''))));
  adminFsUsersCache = { ts: Date.now(), items: list };
  writeSessionTimed(ADMIN_FS_USERS_SESSION_KEY, list);
  return list;
}

// One-click Sync: Reads Firestore `users` ONCE -> Mirrors roles/unlocks/accounts into RTDB `/admin_crm`
// so ALL future Admin visits on ANY device cost 0 Firestore reads!
export async function adminSyncFirestoreUsersToCrm() {
  const users = await adminListAllUsers(true);
  if (!adminCrmCache) await adminFetchCrm(false);
  const now = Date.now();
  const stuUpdates = {};
  for (const u of users) {
    const existing = adminCrmCache.data.students[u.uid] || {};
    const merged = sanitizeCrmStudentRecord(u.uid, {
      ...existing,
      username: u.username || existing.username,
      displayName: u.displayName || u.username || existing.displayName,
      roleMirror: u.role === 'admin' ? 'admin' : 'student',
      unlockedMirror: Boolean(u.unlockedByKey),
      joinedAt: u.createdAt || existing.joinedAt || '',
      lastFirestoreSync: now,
      updatedAt: now,
    });
    adminCrmCache.data.students[u.uid] = merged;
    stuUpdates[u.uid] = merged;
  }
  const metaPayload = {
    lastFirestoreSyncAt: now,
    lastFirestoreUserCount: users.length,
  };
  adminCrmCache.data.meta = metaPayload;
  writeLocalCrmFallback(adminCrmCache.data);
  if (adminCrmCache.mode === 'rtdb') {
    await Promise.all([
      Object.keys(stuUpdates).length ? update(ref(rtdb, 'admin_crm/students'), stuUpdates) : Promise.resolve(),
      set(ref(rtdb, 'admin_crm/meta'), metaPayload),
    ]);
    quotaStats.rtdbOps += 2;
  }
  return { users, syncedAt: now };
}

function updateCachedFsUserInPlace(uid, patch) {
  const cached = userProfileCache.get(uid);
  if (cached) saveUserProfileToCache(uid, { ...cached, ...patch });
  if (adminFsUsersCache && Array.isArray(adminFsUsersCache.items)) {
    const idx = adminFsUsersCache.items.findIndex(x => x.uid === uid);
    if (idx >= 0) {
      adminFsUsersCache.items[idx] = { ...adminFsUsersCache.items[idx], ...patch };
      writeSessionTimed(ADMIN_FS_USERS_SESSION_KEY, adminFsUsersCache.items);
    }
  }
}

export async function adminSetUserUnlock(uid, unlockedBool) {
  const val = !!unlockedBool;
  await updateDoc(doc(db, 'users', uid), { unlockedByKey: val });
  trackFsWrite('users', 1, `setUnlock:${uid.slice(0, 8)}=${val}`);
  updateCachedFsUserInPlace(uid, { unlockedByKey: val });
  await adminSaveStudentCrm(uid, { unlockedMirror: val }).catch(() => {});
}

export async function adminBulkSetUserUnlock(uids, unlockedBool) {
  const list = Array.from(new Set((uids || []).filter(Boolean)));
  const val = !!unlockedBool;
  let okCount = 0;
  let failCount = 0;
  const succeeded = [];
  const CHUNK = 8;
  for (let i = 0; i < list.length; i += CHUNK) {
    const batch = list.slice(i, i + CHUNK);
    await Promise.all(batch.map(async (uid) => {
      try {
        await updateDoc(doc(db, 'users', uid), { unlockedByKey: val });
        trackFsWrite('users', 1, `bulkUnlock:${uid.slice(0, 8)}=${val}`);
        updateCachedFsUserInPlace(uid, { unlockedByKey: val });
        succeeded.push(uid);
        okCount++;
      } catch (_) {
        failCount++;
      }
    }));
  }
  if (succeeded.length) {
    await adminBulkUpdateStudentCrm(succeeded, { unlockedMirror: val }).catch(() => {});
  }
  return { okCount, failCount };
}

export async function adminUpdateStudentAccount(uid, patch = {}) {
  if (!uid) throw new Error('Thiếu UID học sinh.');
  const fsPatch = {};
  if (typeof patch.displayName === 'string') {
    const cleanName = patch.displayName.trim().slice(0, 50);
    if (!cleanName) throw new Error('Tên hiển thị không được để trống.');
    fsPatch.displayName = cleanName;
  }
  if (patch.role === 'student' || patch.role === 'admin') {
    if (uid === ROOT_ADMIN_UID && patch.role !== 'admin') {
      throw new Error('Không thể hạ quyền tài khoản Quản trị gốc (Root Admin).');
    }
    fsPatch.role = patch.role;
  }
  if (typeof patch.unlockedByKey === 'boolean') {
    fsPatch.unlockedByKey = patch.unlockedByKey;
  }

  if (Object.keys(fsPatch).length > 0) {
    await updateDoc(doc(db, 'users', uid), fsPatch);
    trackFsWrite('users', 1, `adminUpdateAccount:${uid.slice(0, 8)}`);
    updateCachedFsUserInPlace(uid, fsPatch);
  }

  // Sync RTDB /admins/{uid} when Root Admin changes role
  if (fsPatch.role && auth.currentUser?.uid === ROOT_ADMIN_UID && uid !== ROOT_ADMIN_UID) {
    try {
      if (fsPatch.role === 'admin') await set(ref(rtdb, `admins/${uid}`), true);
      else await remove(ref(rtdb, `admins/${uid}`));
      quotaStats.rtdbOps++;
    } catch (_) {}
  }

  // Sync RTDB public/profiles & public/leaderboard if displayName/school/targetGoal/bio/avatarColor updated
  const hasPublicPatch =
    fsPatch.displayName !== undefined ||
    patch.school !== undefined ||
    patch.targetGoal !== undefined ||
    patch.bio !== undefined ||
    patch.avatarColor !== undefined;
  if (hasPublicPatch) {
    const existingPub = (await fetchPublicProfileByUid(uid, true)) || {};
    const existingLbSnap = await get(ref(rtdb, `public/leaderboard/${uid}`));
    quotaStats.rtdbOps++;
    const existingLb = existingLbSnap.exists() ? existingLbSnap.val() : null;
    const nowTs = Date.now();
    const cleanAvColor = patch.avatarColor !== undefined ? String(patch.avatarColor || '#2563eb').trim().slice(0, 24) : undefined;
    if (existingPub.username) {
      const pubUpd = { updatedAt: nowTs };
      if (fsPatch.displayName !== undefined) pubUpd.displayName = fsPatch.displayName;
      if (patch.school !== undefined) pubUpd.school = String(patch.school || '').trim().slice(0, 80);
      if (patch.targetGoal !== undefined) pubUpd.targetGoal = String(patch.targetGoal || '').trim().slice(0, 80);
      if (patch.bio !== undefined) pubUpd.bio = String(patch.bio || '').trim().slice(0, 160);
      if (cleanAvColor !== undefined) pubUpd.avatarColor = cleanAvColor;
      await update(ref(rtdb, `public/profiles/${uid}`), pubUpd);
      quotaStats.rtdbOps++;
      const nextPub = { ...existingPub, ...pubUpd };
      publicProfileCache.set(uid, { ts: nowTs, data: nextPub });
      if (adminAllProfilesCache) adminAllProfilesCache.map.set(uid, nextPub);
    }
    if (existingLb && (fsPatch.displayName !== undefined || cleanAvColor !== undefined)) {
      const lbUpd = { updatedAt: nowTs };
      if (fsPatch.displayName !== undefined) lbUpd.displayName = fsPatch.displayName;
      if (cleanAvColor !== undefined) lbUpd.avatarColor = cleanAvColor;
      await update(ref(rtdb, `public/leaderboard/${uid}`), lbUpd);
      quotaStats.rtdbOps++;
      if (adminRosterCache) {
        const row = adminRosterCache.items.find(x => x.uid === uid);
        if (row) {
          if (fsPatch.displayName !== undefined) row.displayName = fsPatch.displayName;
          if (cleanAvColor !== undefined) row.avatarColor = cleanAvColor;
          row.updatedAt = nowTs;
        }
      }
    }
  }

  // Mirror to Admin CRM
  const crmPatch = {};
  if (fsPatch.displayName !== undefined) crmPatch.displayName = fsPatch.displayName;
  if (fsPatch.role !== undefined) crmPatch.roleMirror = fsPatch.role;
  if (fsPatch.unlockedByKey !== undefined) crmPatch.unlockedMirror = fsPatch.unlockedByKey;
  if (Object.keys(crmPatch).length > 0) {
    await adminSaveStudentCrm(uid, crmPatch).catch(() => {});
  }
}

export async function adminUpdateStudentExamScores(uid, examScoresInput = {}) {
  if (!uid) throw new Error('Thiếu UID học sinh.');
  const cleanScores = {};
  const cleanAc = {};
  for (const code of OFFICIAL_EXAM_CODES) {
    if (code in examScoresInput) {
      const cap = OFFICIAL_EXAM_MAX_POINTS[code] || 7;
      const val = Number(examScoresInput[code]);
      if (Number.isFinite(val) && val > 0) {
        const clamped = Number(Math.min(cap, Math.max(0, val)).toFixed(2));
        cleanScores[code] = clamped;
        if (clamped >= cap - 1e-6) cleanAc[code] = true;
      }
    }
  }

  // 1. Update Firestore users/{uid}
  await updateDoc(doc(db, 'users', uid), {
    bestScores: cleanScores,
    acProblems: cleanAc,
  });
  trackFsWrite('users', 1, `adminEditExamScores:${uid.slice(0, 8)}`);
  updateCachedFsUserInPlace(uid, { bestScores: cleanScores, acProblems: cleanAc });

  // 2. Recalculate & update RTDB public/profiles/{uid} & public/leaderboard/{uid}
  const existingPub = (await fetchPublicProfileByUid(uid, true)) || {};
  const fsUser = userProfileCache.get(uid) || {};
  const username = normalizeUsername(existingPub.username || fsUser.username) || 'student';
  const displayName = String(existingPub.displayName || fsUser.displayName || username).slice(0, 50);
  const avatarColor = String(existingPub.avatarColor || '#2563eb').slice(0, 24);
  const metrics = summarizeProfileMetrics({
    examScores: cleanScores,
    roadmapScores: existingPub.roadmapScores || {},
    roadmapDone: existingPub.roadmapDone || {},
    contestBonusPoints: Number(existingPub.contestBonusPoints || 0),
    realExamAcCount: Number(existingPub.realExamAcCount || 0),
    activity: existingPub.activity || {},
    _examAc: cleanAc,
  });
  const nowTs = getServerNowMs();

  const nextPub = {
    username,
    displayName,
    bio: String(existingPub.bio || '').slice(0, 160),
    school: String(existingPub.school || '').slice(0, 80),
    targetGoal: String(existingPub.targetGoal || 'Chinh phục Giải HSG Tin học THPT').slice(0, 80),
    avatarColor,
    joinedAt: existingPub.joinedAt || fsUser.createdAt || new Date().toISOString(),
    totalPoints: metrics.totalPoints,
    examPoints: metrics.examPoints,
    roadmapPoints: metrics.roadmapPoints,
    contestBonusPoints: metrics.contestBonusPoints,
    realExamAcCount: metrics.realExamAcCount,
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: Number(existingPub.totalSubs || 0),
    acSubs: Number(existingPub.acSubs || 0),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existingPub.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
  if (existingPub.lastSubId) nextPub.lastSubId = existingPub.lastSubId;
  if (Number(existingPub.lastSubAt || 0) > 0) nextPub.lastSubAt = Number(existingPub.lastSubAt);
  if (Number(existingPub.lastAcAt || 0) > 0) nextPub.lastAcAt = Number(existingPub.lastAcAt);
  if (Object.keys(metrics.examScores).length) nextPub.examScores = metrics.examScores;
  if (Object.keys(metrics.roadmapScores).length) nextPub.roadmapScores = metrics.roadmapScores;
  if (Object.keys(metrics.roadmapDone).length) nextPub.roadmapDone = metrics.roadmapDone;
  if (existingPub.activity && Object.keys(existingPub.activity).length) nextPub.activity = existingPub.activity;

  const lbPayload = {
    username,
    displayName,
    totalPoints: nextPub.totalPoints,
    examPoints: nextPub.examPoints,
    roadmapPoints: nextPub.roadmapPoints,
    contestBonusPoints: nextPub.contestBonusPoints,
    realExamAcCount: nextPub.realExamAcCount,
    solvedCount: nextPub.solvedCount,
    examSolved: nextPub.examSolved,
    roadmapSolved: nextPub.roadmapSolved,
    currentStreak: nextPub.currentStreak,
    maxStreak: nextPub.maxStreak,
    totalSubs: nextPub.totalSubs,
    acSubs: nextPub.acSubs,
    avatarColor,
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) lbPayload.scores = metrics.examScores;

  await set(ref(rtdb, `public/profiles/${uid}`), nextPub);
  await set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload);
  quotaStats.rtdbOps += 2;

  const fullPub = { uid, ...nextPub };
  publicProfileCache.set(uid, { ts: nowTs, data: fullPub });
  if (adminAllProfilesCache) adminAllProfilesCache.map.set(uid, fullPub);
  if (adminRosterCache) {
    const idx = adminRosterCache.items.findIndex(x => x.uid === uid);
    if (idx >= 0) adminRosterCache.items[idx] = { uid, ...lbPayload };
    else adminRosterCache.items.push({ uid, ...lbPayload });
  }
  return fullPub;
}

// 0-Firestore-Read paginated global submissions fetch for Admin
export async function adminFetchLatestSubmissions(pageSize = 25) {
  const q = rtdbQuery(ref(rtdb, 'public/submissions'), orderByChild('ts'), limitToLast(pageSize));
  const snap = await get(q);
  quotaStats.rtdbOps++;
  const items = parseSubsSnapshot(snap);
  return { items, hasMore: items.length >= pageSize };
}

// 0-Firestore-Read full submissions snapshot for Admin Forensic Anti-Cheat Audit
export async function adminFetchAllSubmissionsSnapshot() {
  const snap = await get(ref(rtdb, 'public/submissions'));
  quotaStats.rtdbOps++;
  return parseSubsSnapshot(snap);
}

// Admin Forensic Tool: Revoke cheated submissions & cleanly recalculate student profile + leaderboard!
export async function adminRevokeSubmissionsAndRecalculate(uid, subIdsToDelete = [], probMaxMap = {}) {
  if (!uid) throw new Error('Thiếu UID học sinh.');
  const delSet = new Set((subIdsToDelete || []).filter(Boolean));
  for (const sid of delSet) {
    await adminDeleteSubmission(sid);
  }

  const existingPub = (await fetchPublicProfileByUid(uid, true)) || {};
  const allSubs = await adminFetchAllSubmissionsSnapshot();
  const remainSubs = allSubs.filter(s => s.uid === uid && !delSet.has(s.id));
  remainSubs.sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0));

  const roadmapScores = {};
  const roadmapDone = {};
  const examScores = {};
  const activity = {};
  let lastSubId = null;
  let lastSubAt = 0;
  let lastAcAt = 0;
  let acSubs = 0;

  for (const s of remainSubs) {
    const pc = String(s.probCode || '');
    const t = Number(s.ts || 0);
    if (t >= lastSubAt) { lastSubAt = t; lastSubId = s.id; }
    if (s.verdict === 'AC') {
      acSubs++;
      if (t >= lastAcAt) lastAcAt = t;
    } else if (Number(s.earnedPoints || 0) > 0 && t >= lastAcAt) {
      lastAcAt = t;
    }
    let gain = 0;
    if (isRoadmapCode(pc)) {
      const cap = Number(probMaxMap[pc] || s.maxPoints || 100);
      const ep = Math.min(cap, Math.max(0, Number(s.earnedPoints || 0)));
      const prev = Number(roadmapScores[pc] || 0);
      if (ep > prev) gain = Number((ep - prev).toFixed(2));
      roadmapScores[pc] = Number(Math.max(prev, ep).toFixed(2));
      if (s.verdict === 'AC' || ep >= cap - 1e-6) {
        roadmapDone[pc] = true;
        if (cap > roadmapScores[pc]) gain = Number((cap - prev).toFixed(2));
        roadmapScores[pc] = Number(cap.toFixed(2));
      }
    } else if (OFFICIAL_EXAM_CODES.has(pc)) {
      const cap = OFFICIAL_EXAM_MAX_POINTS[pc] || 7;
      const ep = Math.min(cap, Math.max(0, Number(s.earnedPoints || 0)));
      const prev = Number(examScores[pc] || 0);
      if (ep > prev) gain = Number((ep - prev).toFixed(2));
      examScores[pc] = Number(Math.max(prev, ep).toFixed(2));
    }
    if (t > 0) {
      const dKey = toLocalDateKey(new Date(t));
      const cur = activity[dKey] || { subs: 0, ac: 0, pts: 0 };
      activity[dKey] = {
        subs: Math.min(5000, cur.subs + 1),
        ac: Math.min(5000, cur.ac + (s.verdict === 'AC' ? 1 : 0)),
        pts: Math.min(50000, Number((cur.pts + Math.max(0, gain)).toFixed(2))),
      };
    }
  }

  const freshComm = buildCommunityStatsFromSubs(allSubs.filter(s => !delSet.has(s.id)));
  const uBonus = freshComm.userBonusMap.get(uid) || { contestBonusPoints: 0, realExamAcCount: 0 };
  const mergedActivity = Object.keys(activity).length ? activity : (existingPub.activity || {});

  const metrics = summarizeProfileMetrics({
    examScores,
    roadmapScores,
    roadmapDone,
    contestBonusPoints: Number(uBonus.contestBonusPoints || 0),
    realExamAcCount: Number(uBonus.realExamAcCount || 0),
    activity: mergedActivity,
    _examAc: {},
  });

  const username = normalizeUsername(existingPub.username) || 'student';
  const displayName = String(existingPub.displayName || username).slice(0, 50);
  const avatarColor = String(existingPub.avatarColor || '#2563eb').slice(0, 24);
  const nowTs = getServerNowMs();

  const nextPub = {
    username,
    displayName,
    bio: String(existingPub.bio || '').slice(0, 160),
    school: String(existingPub.school || '').slice(0, 80),
    targetGoal: String(existingPub.targetGoal || 'Chinh phục Giải HSG Tin học THPT').slice(0, 80),
    avatarColor,
    joinedAt: existingPub.joinedAt || new Date().toISOString(),
    totalPoints: metrics.totalPoints,
    examPoints: metrics.examPoints,
    roadmapPoints: metrics.roadmapPoints,
    contestBonusPoints: metrics.contestBonusPoints,
    realExamAcCount: metrics.realExamAcCount,
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: remainSubs.length,
    acSubs,
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existingPub.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
  if (lastSubId) nextPub.lastSubId = lastSubId;
  if (lastSubAt > 0) nextPub.lastSubAt = lastSubAt;
  if (lastAcAt > 0) nextPub.lastAcAt = lastAcAt;
  if (Object.keys(metrics.examScores).length) nextPub.examScores = metrics.examScores;
  if (Object.keys(metrics.roadmapScores).length) nextPub.roadmapScores = metrics.roadmapScores;
  if (Object.keys(metrics.roadmapDone).length) nextPub.roadmapDone = metrics.roadmapDone;
  if (Object.keys(mergedActivity).length) nextPub.activity = mergedActivity;

  const lbPayload = {
    username,
    displayName,
    totalPoints: nextPub.totalPoints,
    examPoints: nextPub.examPoints,
    roadmapPoints: nextPub.roadmapPoints,
    contestBonusPoints: nextPub.contestBonusPoints,
    realExamAcCount: nextPub.realExamAcCount,
    solvedCount: nextPub.solvedCount,
    examSolved: nextPub.examSolved,
    roadmapSolved: nextPub.roadmapSolved,
    currentStreak: nextPub.currentStreak,
    maxStreak: nextPub.maxStreak,
    totalSubs: nextPub.totalSubs,
    acSubs: nextPub.acSubs,
    avatarColor,
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) lbPayload.scores = metrics.examScores;

  await set(ref(rtdb, `public/profiles/${uid}`), nextPub);
  await set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload);
  quotaStats.rtdbOps += 2;

  const fullPub = { uid, ...nextPub };
  publicProfileCache.set(uid, { ts: Date.now(), data: fullPub });
  if (adminAllProfilesCache) adminAllProfilesCache.map.set(uid, fullPub);
  if (adminRosterCache) {
    const idx = adminRosterCache.items.findIndex(x => x.uid === uid);
    if (idx >= 0) adminRosterCache.items[idx] = { uid, ...lbPayload };
    else adminRosterCache.items.push({ uid, ...lbPayload });
  }
  return fullPub;
}

export async function adminUpdateStudentRoadmapProblem(uid, probCode, { score = 0, maxPoints = 100, done = false, removeEntry = false } = {}) {
  if (!uid) throw new Error('Thiếu UID học sinh.');
  const code = String(probCode || '').trim().toUpperCase();
  if (!ROADMAP_CODE_RE.test(code)) throw new Error(`Mã bài Lộ trình không hợp lệ (${code}). Dùng định dạng B01_01..B99_99.`);

  const existingPub = (await fetchPublicProfileByUid(uid, true)) || {};
  const fsUser = userProfileCache.get(uid) || {};
  const roadmapScores = { ...(existingPub.roadmapScores || {}) };
  const roadmapDone = { ...(existingPub.roadmapDone || {}) };

  if (removeEntry || (Number(score) <= 0 && !done)) {
    delete roadmapScores[code];
    delete roadmapDone[code];
  } else {
    const cap = Math.min(100, Math.max(1, Number(maxPoints) || 100));
    const cleanScore = done ? cap : Number(Math.min(cap, Math.max(0, Number(score) || 0)).toFixed(2));
    roadmapScores[code] = cleanScore;
    if (done || cleanScore >= cap - 1e-6) roadmapDone[code] = true;
    else delete roadmapDone[code];
  }

  const username = normalizeUsername(existingPub.username || fsUser.username) || 'student';
  const displayName = String(existingPub.displayName || fsUser.displayName || username).slice(0, 50);
  const avatarColor = String(existingPub.avatarColor || '#2563eb').slice(0, 24);
  const metrics = summarizeProfileMetrics({
    examScores: existingPub.examScores || {},
    roadmapScores,
    roadmapDone,
    contestBonusPoints: Number(existingPub.contestBonusPoints || 0),
    realExamAcCount: Number(existingPub.realExamAcCount || 0),
    activity: existingPub.activity || {},
    _examAc: {},
  });
  const nowTs = getServerNowMs();

  const nextPub = {
    username,
    displayName,
    bio: String(existingPub.bio || '').slice(0, 160),
    school: String(existingPub.school || '').slice(0, 80),
    targetGoal: String(existingPub.targetGoal || 'Chinh phục Giải HSG Tin học THPT').slice(0, 80),
    avatarColor,
    joinedAt: existingPub.joinedAt || fsUser.createdAt || new Date().toISOString(),
    totalPoints: metrics.totalPoints,
    examPoints: metrics.examPoints,
    roadmapPoints: metrics.roadmapPoints,
    contestBonusPoints: metrics.contestBonusPoints,
    realExamAcCount: metrics.realExamAcCount,
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: Number(existingPub.totalSubs || 0),
    acSubs: Number(existingPub.acSubs || 0),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existingPub.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
  if (existingPub.lastSubId) nextPub.lastSubId = existingPub.lastSubId;
  if (Number(existingPub.lastSubAt || 0) > 0) nextPub.lastSubAt = Number(existingPub.lastSubAt);
  if (Number(existingPub.lastAcAt || 0) > 0) nextPub.lastAcAt = Number(existingPub.lastAcAt);
  if (Object.keys(metrics.examScores).length) nextPub.examScores = metrics.examScores;
  if (Object.keys(metrics.roadmapScores).length) nextPub.roadmapScores = metrics.roadmapScores;
  if (Object.keys(metrics.roadmapDone).length) nextPub.roadmapDone = metrics.roadmapDone;
  if (existingPub.activity && Object.keys(existingPub.activity).length) nextPub.activity = existingPub.activity;

  const lbPayload = {
    username,
    displayName,
    totalPoints: nextPub.totalPoints,
    examPoints: nextPub.examPoints,
    roadmapPoints: nextPub.roadmapPoints,
    contestBonusPoints: nextPub.contestBonusPoints,
    realExamAcCount: nextPub.realExamAcCount,
    solvedCount: nextPub.solvedCount,
    examSolved: nextPub.examSolved,
    roadmapSolved: nextPub.roadmapSolved,
    currentStreak: nextPub.currentStreak,
    maxStreak: nextPub.maxStreak,
    totalSubs: nextPub.totalSubs,
    acSubs: nextPub.acSubs,
    avatarColor,
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) lbPayload.scores = metrics.examScores;

  await set(ref(rtdb, `public/profiles/${uid}`), nextPub);
  await set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload);
  quotaStats.rtdbOps += 2;

  const fullPub = { uid, ...nextPub };
  publicProfileCache.set(uid, { ts: nowTs, data: fullPub });
  if (adminAllProfilesCache) adminAllProfilesCache.map.set(uid, fullPub);
  if (adminRosterCache) {
    const idx = adminRosterCache.items.findIndex(x => x.uid === uid);
    if (idx >= 0) adminRosterCache.items[idx] = { uid, ...lbPayload };
    else adminRosterCache.items.push({ uid, ...lbPayload });
  }
  return fullPub;
}

export async function adminDeleteSubmission(subId) {
  if (!subId) return;
  await Promise.all([
    remove(ref(rtdb, `public/submissions/${subId}`)),
    remove(ref(rtdb, `admin_ai_audit/${subId}`)).catch(() => {}),
  ]);
  quotaStats.rtdbOps += 2;
  if (adminAiAuditsCache?.map) adminAiAuditsCache.map.delete(subId);
  removeLocalAiAuditEntry(subId);
  try {
    await deleteDoc(doc(db, 'submission_codes', subId));
    trackFsWrite('submission_codes', 1, `delete:${subId}`);
  } catch (_) {}
  submissionCodeCache.delete(subId);
  removeSubCodeLruEntry(subId);
  adminUserSubsCache.clear();
  invalidateCommunityStatsCache();
}

export async function adminDeleteSubmissionsAndRecalculateMulti(subsArray = [], probMaxMap = {}) {
  const byUid = new Map();
  const orphanIds = [];
  for (const item of subsArray) {
    const sid = item?.subId || item?.id;
    const uid = item?.uid || '';
    if (!sid) continue;
    if (uid) {
      if (!byUid.has(uid)) byUid.set(uid, []);
      byUid.get(uid).push(sid);
    } else {
      orphanIds.push(sid);
    }
  }
  for (const sid of orphanIds) {
    await adminDeleteSubmission(sid);
  }
  let deletedCount = orphanIds.length;
  const affectedUids = [];
  for (const [uid, sids] of byUid.entries()) {
    await adminRevokeSubmissionsAndRecalculate(uid, sids, probMaxMap);
    deletedCount += sids.length;
    affectedUids.push(uid);
  }
  invalidateCommunityStatsCache();
  return { deletedCount, affectedUsers: affectedUids.length };
}

export async function adminDeleteStudentData(uid, { deleteSubmissions = true } = {}) {
  if (!uid) throw new Error('Thiếu UID.');
  if (uid === ROOT_ADMIN_UID) throw new Error('Không thể xóa tài khoản Quản trị gốc.');
  if (uid === auth.currentUser?.uid) throw new Error('Không thể tự xóa tài khoản đang đăng nhập.');

  let deletedSubs = 0;
  if (deleteSubmissions) {
    try {
      const allSubs = await adminFetchAllSubmissionsSnapshot();
      const userSubs = allSubs.filter(s => s.uid === uid);
      for (const s of userSubs) {
        await adminDeleteSubmission(s.id).catch(() => {});
        deletedSubs++;
      }
      // Also purge any orphan AI audit entries for this UID
      if (adminAiAuditsCache?.map) {
        for (const [sid, aud] of Array.from(adminAiAuditsCache.map.entries())) {
          if (aud?.uid === uid) {
            await remove(ref(rtdb, `admin_ai_audit/${sid}`)).catch(() => {});
            adminAiAuditsCache.map.delete(sid);
            removeLocalAiAuditEntry(sid);
          }
        }
      }
    } catch (_) {}
  }

  await Promise.all([
    remove(ref(rtdb, `public/leaderboard/${uid}`)).catch(() => {}),
    remove(ref(rtdb, `public/profiles/${uid}`)).catch(() => {}),
    remove(ref(rtdb, `public/presence/${uid}`)).catch(() => {}),
    remove(ref(rtdb, `admin_crm/students/${uid}`)).catch(() => {}),
    remove(ref(rtdb, `exam_live/${uid}`)).catch(() => {}),
    remove(ref(rtdb, `exam_actions/${uid}`)).catch(() => {}),
  ]);
  quotaStats.rtdbOps += 6;
  try {
    await deleteDoc(doc(db, 'users', uid));
    trackFsWrite('users', 1, `deleteUser:${uid.slice(0, 8)}`);
  } catch (_) {}

  userProfileCache.delete(uid);
  publicProfileCache.delete(uid);
  if (adminAllProfilesCache) adminAllProfilesCache.map.delete(uid);
  if (adminRosterCache) adminRosterCache.items = adminRosterCache.items.filter(x => x.uid !== uid);
  if (adminCrmCache) {
    delete adminCrmCache.data.students[uid];
    writeLocalCrmFallback(adminCrmCache.data);
  }
  if (adminFsUsersCache) {
    adminFsUsersCache.items = adminFsUsersCache.items.filter(x => x.uid !== uid);
    writeSessionTimed(ADMIN_FS_USERS_SESSION_KEY, adminFsUsersCache.items);
  }
  invalidateCommunityStatsCache();
  return { deletedSubs };
}

// Admin One-Click Full Class Score Recalculation (from authoritative RTDB public/submissions!)
export async function adminRecalculateAllStudentsScores(probMaxMap = {}) {
  const [profilesMap, roster, allSubs] = await Promise.all([
    adminFetchAllPublicProfiles(true),
    adminFetchRtdbRoster(true),
    adminFetchAllSubmissionsSnapshot(),
  ]);
  const allUids = Array.from(new Set([
    ...profilesMap.keys(),
    ...roster.map(r => r.uid),
    ...allSubs.map(s => s.uid).filter(Boolean),
  ]));
  const results = [];
  for (const uid of allUids) {
    const updated = await adminRevokeSubmissionsAndRecalculate(uid, [], probMaxMap);
    results.push({
      uid,
      username: updated.username,
      totalPoints: updated.totalPoints,
      contestBonusPoints: updated.contestBonusPoints || 0,
      solvedCount: updated.solvedCount,
    });
  }
  invalidateCommunityStatsCache();
  await fetchCommunitySubmissionsStats(true).catch(() => null);
  return {
    updatedUsers: results.length,
    totalUsers: allUids.length,
    totalSubs: allSubs.length,
    results,
  };
}

// --------------------- RTDB Real Exam Live Proctoring (0 Firestore Reads!) ---------------------
const VALID_EXAM_STATUSES = new Set(['active', 'warning', 'locked', 'disconnected', 'finished']);

function cleanExamCodesMap(codesObj) {
  const out = {};
  if (!codesObj || typeof codesObj !== 'object') return out;
  for (const [k, v] of Object.entries(codesObj)) {
    if (isAnyValidProblemCode(k)) {
      out[k] = String(v || '').slice(0, 32768);
    }
  }
  return out;
}

function cleanExamScoresMap(scoresObj) {
  const out = {};
  if (!scoresObj || typeof scoresObj !== 'object') return out;
  for (const [k, v] of Object.entries(scoresObj)) {
    if (isAnyValidProblemCode(k)) {
      const cap = isRoadmapCode(k) ? 100 : 7;
      out[k] = Math.min(cap, Math.max(0, Number(v) || 0));
    }
  }
  return out;
}

export async function fetchUserLiveExamRecord(uid) {
  if (!uid) return null;
  try {
    const snap = await get(ref(rtdb, `exam_live/${uid}`));
    quotaStats.rtdbOps++;
    return snap.exists() ? snap.val() : null;
  } catch (_) {
    return null;
  }
}

export async function startLiveExamSession(userProfile, info) {
  if (!userProfile || !userProfile.uid) return;
  const uid = userProfile.uid;
  const rawEx = String(info.examId || '');
  const examId = /^(De_(0[1-9]|[1-9][0-9])|VC_[A-Za-z0-9_-]{1,24})$/.test(rawEx) ? rawEx : 'De_01';
  const activeProb = isAnyValidProblemCode(info.activeProb) ? info.activeProb : 'CHIA3';
  const now = getServerNowMs();
  const payload = {
    uid,
    username: normalizeUsername(userProfile.username) || 'student',
    displayName: String(userProfile.displayName || userProfile.username || 'Thí sinh').slice(0, 50),
    examId,
    activeProb,
    status: 'active',
    startedAt: now,
    lastHeartbeat: now,
    timeLeftSec: Math.min(14400, Math.max(0, Math.round(Number(info.timeLeftSec) || 10800))),
    fullscreen: Boolean(info.fullscreen),
    tabVisible: true,
    violationsCount: 0,
    maxViolations: Math.min(50, Math.max(1, Math.round(Number(info.maxViolations) || 5))),
    activeCode: String(info.activeCode || '').slice(0, 32768),
  };
  const codes = cleanExamCodesMap(info.codes);
  if (Object.keys(codes).length > 0) payload.codes = codes;
  const scores = cleanExamScoresMap(info.scores);
  if (Object.keys(scores).length > 0) payload.scores = scores;

  const sessionRef = ref(rtdb, `exam_live/${uid}`);
  await set(sessionRef, payload);
  quotaStats.rtdbOps++;

  try {
    await onDisconnect(sessionRef).update({
      status: 'disconnected',
      fullscreen: false,
      tabVisible: false,
      lastHeartbeat: serverTimestamp(),
    });
  } catch (_) {}
}

export async function syncLiveExamState(uid, patch) {
  if (!uid) return;
  const updates = { lastHeartbeat: getServerNowMs() };
  if (patch.activeProb && isAnyValidProblemCode(patch.activeProb)) updates.activeProb = patch.activeProb;
  if (patch.status && VALID_EXAM_STATUSES.has(patch.status)) updates.status = patch.status;
  if (typeof patch.timeLeftSec === 'number') {
    updates.timeLeftSec = Math.min(14400, Math.max(0, Math.round(patch.timeLeftSec)));
  }
  if (typeof patch.fullscreen === 'boolean') updates.fullscreen = patch.fullscreen;
  if (typeof patch.tabVisible === 'boolean') updates.tabVisible = patch.tabVisible;
  if (typeof patch.activeCode === 'string') updates.activeCode = patch.activeCode.slice(0, 32768);
  if (patch.probCode && isAnyValidProblemCode(patch.probCode) && typeof patch.probCodeValue === 'string') {
    updates[`codes/${patch.probCode}`] = patch.probCodeValue.slice(0, 32768);
  }
  if (patch.scoreProb && isAnyValidProblemCode(patch.scoreProb) && typeof patch.scoreValue === 'number') {
    const cap = isRoadmapCode(patch.scoreProb) ? 100 : 7;
    updates[`scores/${patch.scoreProb}`] = Math.min(cap, Math.max(0, Number(patch.scoreValue.toFixed(2))));
  }
  await update(ref(rtdb, `exam_live/${uid}`), updates);
  quotaStats.rtdbOps++;
}

export async function pushExamViolation(uid, { type, detail, ts, violationsCount, status, fullscreen, tabVisible }) {
  if (!uid) return;
  const nowSrv = getServerNowMs();
  const stamp = Number(ts) || nowSrv;
  const key = `v_${stamp}_${Math.random().toString(36).slice(2, 5)}`;
  const updates = {
    lastHeartbeat: nowSrv,
    violationsCount: Math.min(999, Math.max(0, Math.round(Number(violationsCount) || 1))),
    status: VALID_EXAM_STATUSES.has(status) ? status : 'warning',
    [`violations/${key}`]: {
      type: String(type || 'violation').slice(0, 40),
      detail: String(detail || '').slice(0, 200),
      ts: stamp,
    },
  };
  if (typeof fullscreen === 'boolean') updates.fullscreen = fullscreen;
  if (typeof tabVisible === 'boolean') updates.tabVisible = tabVisible;
  await update(ref(rtdb, `exam_live/${uid}`), updates);
  quotaStats.rtdbOps++;
}

export async function finishLiveExamSession(uid, { timeLeftSec = 0, status = 'finished' } = {}) {
  if (!uid) return;
  const sessionRef = ref(rtdb, `exam_live/${uid}`);
  try { await onDisconnect(sessionRef).cancel(); } catch (_) {}
  await update(sessionRef, {
    status: VALID_EXAM_STATUSES.has(status) ? status : 'finished',
    fullscreen: false,
    timeLeftSec: Math.min(14400, Math.max(0, Math.round(Number(timeLeftSec) || 0))),
    lastHeartbeat: getServerNowMs(),
  });
  quotaStats.rtdbOps++;
}

export function subscribeExamAdminAction(uid, callback) {
  if (!uid) return () => {};
  const actionRef = ref(rtdb, `exam_actions/${uid}`);
  return onValue(actionRef, (snap) => {
    quotaStats.rtdbOps++;
    if (snap.exists()) callback(snap.val());
  }, () => {});
}

export function adminSubscribeAllLiveExams(callback) {
  const liveRef = ref(rtdb, 'exam_live');
  return onValue(liveRef, (snap) => {
    quotaStats.rtdbOps++;
    const list = [];
    if (snap.exists()) {
      snap.forEach((child) => {
        list.push({ uid: child.key, ...child.val() });
      });
    }
    const order = { locked: 0, warning: 1, active: 2, disconnected: 3, finished: 4 };
    list.sort((a, b) => {
      const oa = order[a.status] ?? 9;
      const ob = order[b.status] ?? 9;
      if (oa !== ob) return oa - ob;
      return Number(b.lastHeartbeat || 0) - Number(a.lastHeartbeat || 0);
    });
    callback(list);
  }, () => {
    callback([]);
  });
}

export async function adminSendExamAction(targetUid, { type, message = '' }) {
  if (!targetUid) return;
  const cleanType = ['warn', 'unlock', 'force_finish'].includes(type) ? type : 'warn';
  await set(ref(rtdb, `exam_actions/${targetUid}`), {
    type: cleanType,
    message: String(message || '').slice(0, 300),
    ts: Date.now(),
  });
  if (cleanType === 'unlock') {
    await update(ref(rtdb, `exam_live/${targetUid}`), { status: 'active', lastHeartbeat: Date.now() });
  } else if (cleanType === 'force_finish') {
    await update(ref(rtdb, `exam_live/${targetUid}`), { status: 'finished', fullscreen: false, lastHeartbeat: Date.now() });
  }
  quotaStats.rtdbOps++;
}

export async function adminDeleteLiveExamSession(targetUid) {
  if (!targetUid) return;
  await Promise.all([
    remove(ref(rtdb, `exam_live/${targetUid}`)),
    remove(ref(rtdb, `exam_actions/${targetUid}`)),
  ]);
  quotaStats.rtdbOps++;
}

// --------------------- RTDB Admin-Only Anti-AI Cheat Audit (0 Firestore Reads!) ---------------------
const VALID_AI_RISK_LEVELS = new Set(['clean', 'low', 'medium', 'high', 'critical']);
const VALID_AI_REVIEW_STATUSES = new Set(['pending', 'confirmed_ai', 'cleared', 'noted']);

function compactAiAuditForResultJson(audit) {
  if (!audit || typeof audit !== 'object') return null;
  return {
    score: Math.round(Math.min(100, Math.max(0, Number(audit.score) || 0))),
    staticScore: Math.round(Math.min(100, Math.max(0, Number(audit.staticScore) || 0))),
    behaviorScore: audit.behaviorScore === null || audit.behaviorScore === undefined
      ? null
      : Math.round(Math.min(100, Math.max(0, Number(audit.behaviorScore) || 0))),
    riskLevel: VALID_AI_RISK_LEVELS.has(audit.riskLevel) ? audit.riskLevel : 'clean',
    confidence: ['low', 'medium', 'high'].includes(audit.confidence) ? audit.confidence : 'medium',
    source: audit.source === 'hybrid' ? 'hybrid' : 'static_only',
    verificationNote: String(audit.verificationNote || '').slice(0, 220),
    topReasons: String(audit.topReasons || '').slice(0, 260),
    signals: Array.isArray(audit.signals) ? audit.signals.slice(0, 8) : [],
    telemetrySummary: audit.telemetrySummary || null,
    codeFingerprint: String(audit.codeFingerprint || '').slice(0, 32),
  };
}

function readLocalAiAuditsMap() {
  try {
    const raw = localStorage.getItem(ADMIN_AI_LOCAL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function writeLocalAiAuditEntry(subId, payload) {
  try {
    const map = readLocalAiAuditsMap();
    map[subId] = payload;
    const entries = Object.entries(map);
    if (entries.length > 250) {
      entries.sort((a, b) => Number(b[1]?.ts || 0) - Number(a[1]?.ts || 0));
      localStorage.setItem(ADMIN_AI_LOCAL_KEY, JSON.stringify(Object.fromEntries(entries.slice(0, 250))));
    } else {
      localStorage.setItem(ADMIN_AI_LOCAL_KEY, JSON.stringify(map));
    }
  } catch (_) {}
}

function removeLocalAiAuditEntry(subId) {
  try {
    const map = readLocalAiAuditsMap();
    if (subId in map) {
      delete map[subId];
      localStorage.setItem(ADMIN_AI_LOCAL_KEY, JSON.stringify(map));
    }
  } catch (_) {}
}

function sanitizeAiAuditRtdbPayload(meta, aiAudit) {
  const aiScore = Math.round(Math.min(100, Math.max(0, Number(aiAudit?.score) || 0)));
  const staticScore = Math.round(Math.min(100, Math.max(0, Number(aiAudit?.staticScore) || 0)));
  const behaviorScore = (aiAudit?.behaviorScore === null || aiAudit?.behaviorScore === undefined)
    ? -1
    : Math.round(Math.min(100, Math.max(0, Number(aiAudit.behaviorScore) || 0)));
  const riskLevel = VALID_AI_RISK_LEVELS.has(aiAudit?.riskLevel) ? aiAudit.riskLevel : 'clean';
  const confidence = ['low', 'medium', 'high'].includes(aiAudit?.confidence) ? aiAudit.confidence : 'medium';
  const source = aiAudit?.source === 'hybrid' ? 'hybrid' : 'static_only';

  const compactSignals = (Array.isArray(aiAudit?.signals) ? aiAudit.signals : []).slice(0, 8).map(sg => ({
    id: String(sg.id || '').slice(0, 40),
    category: String(sg.category || '').slice(0, 16),
    severity: String(sg.severity || 'low').slice(0, 12),
    weight: Math.round(Number(sg.weight) || 0),
    label: String(sg.label || '').slice(0, 120),
    detail: String(sg.detail || '').slice(0, 180),
    evidence: String(sg.evidence || '').slice(0, 110),
  }));
  let signalsJson = JSON.stringify(compactSignals);
  if (signalsJson.length > 3400) {
    signalsJson = JSON.stringify(compactSignals.slice(0, 4)).slice(0, 3400);
  }
  const telemetryJson = aiAudit?.telemetrySummary
    ? JSON.stringify(aiAudit.telemetrySummary).slice(0, 880)
    : '{}';

  const nowIso = meta.createdAt || new Date().toISOString();
  const ts = Number.isFinite(Number(meta.ts)) ? Number(meta.ts) : Date.now();
  const probCode = isAnyValidProblemCode(meta.probCode) ? meta.probCode : 'CHIA3';
  const examId = /^(De_0[1-5]|CH(0[1-9]|1[0-2]))$/.test(String(meta.examId || '')) ? meta.examId : 'De_01';

  return {
    uid: String(meta.uid || '').slice(0, 128),
    username: normalizeUsername(meta.username) || 'student',
    displayName: String(meta.displayName || meta.username || 'Thí sinh').slice(0, 60),
    probCode,
    examId,
    verdict: VALID_VERDICTS.has(meta.verdict) ? meta.verdict : 'AC',
    earnedPoints: Number(Math.min(100, Math.max(0, Number(meta.earnedPoints) || 0)).toFixed(2)),
    maxPoints: Number(Math.min(100, Math.max(0, Number(meta.maxPoints) || 100)).toFixed(2)),
    aiScore,
    staticScore,
    behaviorScore,
    riskLevel,
    confidence,
    source,
    topReasons: String(aiAudit?.topReasons || '').slice(0, 300),
    signalsJson,
    telemetryJson,
    codeFingerprint: String(aiAudit?.codeFingerprint || '').slice(0, 32),
    codeLines: Math.min(5000, Math.max(0, Math.round(Number(aiAudit?.metrics?.nonEmptyLines || meta.codeLines || 0)))),
    reviewStatus: VALID_AI_REVIEW_STATUSES.has(meta.reviewStatus) ? meta.reviewStatus : 'pending',
    reviewNote: String(meta.reviewNote || '').slice(0, 500),
    reviewedAt: Number(meta.reviewedAt || 0),
    ts,
    createdAt: nowIso.slice(0, 40),
  };
}

function hydrateAiAuditEntry(subId, raw) {
  if (!raw || typeof raw !== 'object') return null;
  let signals = [];
  let telemetrySummary = null;
  try { signals = raw.signalsJson ? JSON.parse(raw.signalsJson) : (Array.isArray(raw.signals) ? raw.signals : []); } catch (_) {}
  try {
    const t = raw.telemetryJson ? JSON.parse(raw.telemetryJson) : raw.telemetrySummary;
    if (t && typeof t === 'object' && Object.keys(t).length > 0) telemetrySummary = t;
  } catch (_) {}
  return {
    ...raw,
    subId,
    id: subId,
    behaviorScore: Number(raw.behaviorScore) < 0 ? null : Number(raw.behaviorScore),
    signals,
    telemetrySummary,
  };
}

export async function recordSubmissionAiAudit(userProfile, subMeta, aiAudit) {
  if (!userProfile || !userProfile.uid || !subMeta?.subId || !aiAudit) return null;
  const subId = sanitizeSubId(subMeta.subId);
  const payload = sanitizeAiAuditRtdbPayload({
    ...subMeta,
    uid: userProfile.uid,
    username: userProfile.username,
    displayName: userProfile.displayName || userProfile.username,
  }, aiAudit);

  writeLocalAiAuditEntry(subId, payload);
  if (adminAiAuditsCache?.map) {
    adminAiAuditsCache.map.set(subId, hydrateAiAuditEntry(subId, payload));
  }
  try {
    await set(ref(rtdb, `admin_ai_audit/${subId}`), payload);
    quotaStats.rtdbOps++;
  } catch (err) {
    console.warn('AI audit RTDB note:', err.message);
  }
  return hydrateAiAuditEntry(subId, payload);
}

// Silent Critical Anti-Tamper / Tampermonkey Alert -> RTDB /admin_ai_audit/TMP_...
export async function recordTamperAlert(userProfile, info = {}) {
  if (!userProfile || !userProfile.uid) return null;
  const ts = getServerNowMs();
  const nowIso = new Date(ts).toISOString();
  const tmpId = `TMP_${ts.toString(36).toUpperCase()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const probCode = isAnyValidProblemCode(info.probCode) ? info.probCode : 'B01_01';
  const examId = /^(De_0[1-5]|CH(0[1-9]|1[0-2]))$/.test(String(info.examId || ''))
    ? info.examId
    : (isRoadmapCode(probCode) ? 'CH01' : 'De_01');
  const summary = String(info.summary || 'Phát hiện can thiệp trình duyệt / Tampermonkey').slice(0, 275);
  const signals = Array.isArray(info.signals) && info.signals.length
    ? info.signals.slice(0, 8)
    : [{
        id: 'tamper_shield',
        category: 'tamper',
        severity: 'critical',
        weight: 100,
        label: summary.slice(0, 120),
        detail: String(info.detail || 'Hệ thống Anti-Tamper đã chặn và ghi nhận dấu hiệu giả mạo.').slice(0, 180),
        evidence: String(info.evidence || '').slice(0, 110),
      }];

  const payload = sanitizeAiAuditRtdbPayload({
    uid: userProfile.uid,
    username: userProfile.username,
    displayName: userProfile.displayName || userProfile.username,
    probCode,
    examId,
    verdict: VALID_VERDICTS.has(info.verdict) ? info.verdict : 'WA',
    earnedPoints: 0,
    maxPoints: Number(info.maxPoints || 10),
    codeLines: Number(info.codeLines || 0),
    ts,
    createdAt: nowIso,
  }, {
    score: 100,
    staticScore: 100,
    behaviorScore: 100,
    riskLevel: 'critical',
    confidence: 'high',
    source: 'hybrid',
    topReasons: `🛡 [ANTI-TAMPER] ${summary}`.slice(0, 300),
    signals,
    telemetrySummary: info.telemetry || { tamper: true },
    codeFingerprint: String(info.codeHash || 'TAMPER').slice(0, 32),
  });

  writeLocalAiAuditEntry(tmpId, payload);
  if (adminAiAuditsCache?.map) {
    adminAiAuditsCache.map.set(tmpId, hydrateAiAuditEntry(tmpId, payload));
  }
  try {
    await set(ref(rtdb, `admin_ai_audit/${tmpId}`), payload);
    quotaStats.rtdbOps++;
    return tmpId;
  } catch (_) {
    return null;
  }
}

export async function adminFetchAiAudits(maxItems = 250, forceRefresh = false) {
  if (!forceRefresh && adminAiAuditsCache && Date.now() - adminAiAuditsCache.ts <= TTL_ADMIN_SUBS_MS) {
    quotaStats.cacheHits++;
    return { map: adminAiAuditsCache.map, mode: adminAiAuditsCache.mode };
  }
  const map = new Map();
  let mode = 'rtdb';
  try {
    const q = rtdbQuery(ref(rtdb, 'admin_ai_audit'), orderByChild('ts'), limitToLast(maxItems));
    const snap = await get(q);
    quotaStats.rtdbOps++;
    if (snap.exists()) {
      snap.forEach((child) => {
        const entry = hydrateAiAuditEntry(child.key, child.val());
        if (entry) map.set(child.key, entry);
      });
    }
  } catch (err) {
    mode = 'local';
    console.warn('Admin AI audit fallback local:', err?.message);
  }
  // Merge local fallback entries not already in RTDB
  const localMap = readLocalAiAuditsMap();
  for (const [sid, raw] of Object.entries(localMap)) {
    if (!map.has(sid)) {
      const entry = hydrateAiAuditEntry(sid, raw);
      if (entry) map.set(sid, entry);
    }
  }
  adminAiAuditsCache = { ts: Date.now(), map, mode };
  return { map, mode };
}

export async function adminSaveAiAuditRecord(subMeta, aiAudit) {
  if (!subMeta?.id || !aiAudit) return null;
  const subId = sanitizeSubId(subMeta.id);
  const payload = sanitizeAiAuditRtdbPayload(subMeta, aiAudit);
  writeLocalAiAuditEntry(subId, payload);
  const hydrated = hydrateAiAuditEntry(subId, payload);
  if (adminAiAuditsCache?.map) adminAiAuditsCache.map.set(subId, hydrated);
  try {
    await set(ref(rtdb, `admin_ai_audit/${subId}`), payload);
    quotaStats.rtdbOps++;
  } catch (_) {}
  return hydrated;
}

export async function adminUpdateAiAuditReview(subId, { reviewStatus, reviewNote = '', forceZeroAi = false }) {
  if (!subId) return null;
  const status = VALID_AI_REVIEW_STATUSES.has(reviewStatus) ? reviewStatus : 'pending';
  const note = String(reviewNote || '').trim().slice(0, 500);
  const reviewedAt = Date.now();
  const patch = { reviewStatus: status, reviewNote: note, reviewedAt };
  if (forceZeroAi || status === 'cleared') {
    patch.aiScore = 0;
    patch.staticScore = 0;
    patch.behaviorScore = 0;
    patch.riskLevel = 'clean';
    patch.topReasons = note ? `✅ Đã đặt AI = 0% · ${note}`.slice(0, 300) : '✅ Giáo viên đã xác nhận sạch (AI = 0%)';
  }

  const localMap = readLocalAiAuditsMap();
  if (localMap[subId]) {
    writeLocalAiAuditEntry(subId, { ...localMap[subId], ...patch });
  }
  if (adminAiAuditsCache?.map && adminAiAuditsCache.map.has(subId)) {
    const prev = adminAiAuditsCache.map.get(subId);
    adminAiAuditsCache.map.set(subId, { ...prev, ...patch });
  }
  try {
    await update(ref(rtdb, `admin_ai_audit/${subId}`), patch);
    quotaStats.rtdbOps++;
  } catch (_) {}
  return patch;
}

export async function adminZeroAiAudit(subId, note = 'Giáo viên duyệt sạch (AI = 0%)') {
  return adminUpdateAiAuditReview(subId, { reviewStatus: 'cleared', reviewNote: note, forceZeroAi: true });
}

export async function adminBulkZeroAiAudits(subIds = [], note = 'Giáo viên duyệt sạch hàng loạt (AI = 0%)') {
  let ok = 0;
  for (const sid of subIds) {
    if (!sid) continue;
    await adminZeroAiAudit(sid, note);
    ok++;
  }
  return ok;
}

// --------------------- RTDB Realtime Online Presence (0 Firestore Reads!) ---------------------
const VALID_PRESENCE_STATES = new Set(['coding', 'submitting', 'exam', 'standings', 'browsing', 'idle']);
const PRESENCE_STALE_MS = 3 * 60 * 1000; // 3 minutes TTL
const PRESENCE_LOCAL_KEY = 'hsgoj_presence_local_v1';

let presenceRtdbAllowed = true;
let presenceConnUnsub = null;
let presenceHeartbeatId = null;
let presenceLastPayload = null;
let presenceActiveUid = null;
let presenceBc = null;
const presenceLocalListeners = new Set();

function ensurePresenceChannel() {
  if (presenceBc || typeof BroadcastChannel === 'undefined') return presenceBc;
  try {
    presenceBc = new BroadcastChannel('hsgoj_presence_v1');
    presenceBc.onmessage = () => {
      for (const fn of presenceLocalListeners) {
        try { fn(); } catch (_) {}
      }
    };
  } catch (_) {}
  return presenceBc;
}

function readLocalPresenceMap() {
  try {
    const raw = localStorage.getItem(PRESENCE_LOCAL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const now = Date.now();
    const clean = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && Number(v.lastSeen || 0) > now - PRESENCE_STALE_MS) {
        clean[k] = v;
      }
    }
    return clean;
  } catch (_) {
    return {};
  }
}

function writeLocalPresenceEntry(uid, payload) {
  try {
    const map = readLocalPresenceMap();
    if (payload) map[uid] = payload;
    else delete map[uid];
    localStorage.setItem(PRESENCE_LOCAL_KEY, JSON.stringify(map));
    ensurePresenceChannel()?.postMessage({ t: Date.now() });
    for (const fn of presenceLocalListeners) {
      try { fn(); } catch (_) {}
    }
  } catch (_) {}
}

function sanitizePresencePayload(userProfile, patch = {}) {
  const username = normalizeUsername(userProfile?.username) || 'student';
  const displayName = String(patch.displayName || userProfile?.displayName || username).trim().slice(0, 50) || username;
  const st = VALID_PRESENCE_STATES.has(patch.state) ? patch.state : 'browsing';
  const probCode = String(patch.probCode || '').trim().slice(0, 24);
  const probName = String(patch.probName || '').trim().slice(0, 80);
  const activity = String(
    patch.activity ||
    (probCode ? `Đang làm ${probCode}` : 'Đang trực tuyến')
  ).trim().slice(0, 80) || 'Đang trực tuyến';
  const avatarColor = String(patch.avatarColor || '#2563eb').trim().slice(0, 24);
  const totalPoints = Math.min(501000, Math.max(0, Number(Number(patch.totalPoints || 0).toFixed(2))));
  const solvedCount = Math.min(3015, Math.max(0, Math.round(Number(patch.solvedCount || 0))));

  const out = {
    username,
    displayName,
    activity,
    state: st,
    avatarColor,
    totalPoints,
    solvedCount,
    lastSeen: Date.now(),
  };
  if (probCode) out.probCode = probCode;
  if (probName) out.probName = probName;
  return out;
}

async function writePresenceToRtdb(uid, payload) {
  if (!uid || !payload || !presenceRtdbAllowed) return false;
  try {
    const pRef = ref(rtdb, `public/presence/${uid}`);
    await set(pRef, payload);
    quotaStats.rtdbOps++;
    return true;
  } catch (err) {
    if (String(err?.code || err?.message || '').toLowerCase().includes('permission')) {
      presenceRtdbAllowed = false;
    }
    return false;
  }
}

export function startUserPresence(userProfile, initialPatch = {}) {
  if (!userProfile || !userProfile.uid) return;
  const uid = userProfile.uid;
  presenceActiveUid = uid;
  presenceLastPayload = sanitizePresencePayload(userProfile, initialPatch);
  writeLocalPresenceEntry(uid, { uid, ...presenceLastPayload });

  if (presenceConnUnsub) {
    try { presenceConnUnsub(); } catch (_) {}
    presenceConnUnsub = null;
  }
  if (presenceHeartbeatId) {
    clearInterval(presenceHeartbeatId);
    presenceHeartbeatId = null;
  }

  // Attach Firebase RTDB .info/connected + onDisconnect auto-cleanup
  const connectedRef = ref(rtdb, '.info/connected');
  presenceConnUnsub = onValue(connectedRef, async (snap) => {
    if (snap.val() !== true || !presenceActiveUid || !presenceLastPayload) return;
    if (!presenceRtdbAllowed) return;
    const pRef = ref(rtdb, `public/presence/${presenceActiveUid}`);
    try {
      await onDisconnect(pRef).remove();
      await writePresenceToRtdb(presenceActiveUid, { ...presenceLastPayload, lastSeen: Date.now() });
    } catch (_) {}
  }, () => {});

  // Lightweight heartbeat every 50s while tab is active
  presenceHeartbeatId = setInterval(() => {
    if (!presenceActiveUid || !presenceLastPayload) return;
    const refreshed = { ...presenceLastPayload, lastSeen: Date.now() };
    presenceLastPayload = refreshed;
    writeLocalPresenceEntry(presenceActiveUid, { uid: presenceActiveUid, ...refreshed });
    if (presenceRtdbAllowed) {
      writePresenceToRtdb(presenceActiveUid, refreshed).catch(() => {});
    }
  }, 50000);
}

export function updateUserPresence(userProfile, patch = {}) {
  if (!userProfile || !userProfile.uid) return;
  const uid = userProfile.uid;
  const payload = sanitizePresencePayload(userProfile, {
    ...(presenceLastPayload || {}),
    ...patch,
  });
  presenceActiveUid = uid;
  presenceLastPayload = payload;
  writeLocalPresenceEntry(uid, { uid, ...payload });
  if (presenceRtdbAllowed) {
    writePresenceToRtdb(uid, payload).catch(() => {});
  }
}

export async function stopUserPresence(uid) {
  const targetUid = uid || presenceActiveUid;
  if (presenceConnUnsub) {
    try { presenceConnUnsub(); } catch (_) {}
    presenceConnUnsub = null;
  }
  if (presenceHeartbeatId) {
    clearInterval(presenceHeartbeatId);
    presenceHeartbeatId = null;
  }
  presenceActiveUid = null;
  presenceLastPayload = null;
  if (targetUid) {
    writeLocalPresenceEntry(targetUid, null);
    if (presenceRtdbAllowed) {
      try {
        const pRef = ref(rtdb, `public/presence/${targetUid}`);
        await onDisconnect(pRef).cancel().catch(() => {});
        await remove(pRef);
        quotaStats.rtdbOps++;
      } catch (_) {}
    }
  }
}

export function subscribeOnlinePresence(callback) {
  let rtdbItems = [];
  let rtdbMode = 'rtdb';
  const emitMerged = () => {
    const now = Date.now();
    const byUid = new Map();
    for (const item of rtdbItems) {
      if (item && item.uid && Number(item.lastSeen || 0) > now - PRESENCE_STALE_MS) {
        byUid.set(item.uid, item);
      }
    }
    const localMap = readLocalPresenceMap();
    for (const [uid, item] of Object.entries(localMap)) {
      const existing = byUid.get(uid);
      if (!existing || Number(item.lastSeen || 0) > Number(existing.lastSeen || 0)) {
        byUid.set(uid, { ...item, uid });
      }
    }
    const list = Array.from(byUid.values());
    const stateOrder = { exam: 0, submitting: 1, coding: 2, standings: 3, browsing: 4, idle: 5 };
    list.sort((a, b) => {
      const sa = stateOrder[a.state] ?? 9;
      const sb = stateOrder[b.state] ?? 9;
      if (sa !== sb) return sa - sb;
      return Number(b.lastSeen || 0) - Number(a.lastSeen || 0);
    });
    callback(list, { mode: rtdbMode });
  };

  presenceLocalListeners.add(emitMerged);
  ensurePresenceChannel();
  const onStorage = (e) => {
    if (e.key === PRESENCE_LOCAL_KEY) emitMerged();
  };
  window.addEventListener('storage', onStorage);

  // Prune stale users every 30s
  const pruneTimer = setInterval(emitMerged, 30000);

  let unsubRtdb = () => {};
  try {
    const presRef = ref(rtdb, 'public/presence');
    unsubRtdb = onValue(presRef, (snap) => {
      quotaStats.rtdbOps++;
      rtdbMode = 'rtdb';
      const arr = [];
      if (snap.exists()) {
        snap.forEach((child) => {
          arr.push({ uid: child.key, ...child.val() });
        });
      }
      rtdbItems = arr;
      emitMerged();
    }, () => {
      rtdbMode = 'fallback';
      rtdbItems = [];
      emitMerged();
    });
  } catch (_) {
    rtdbMode = 'fallback';
    emitMerged();
  }

  emitMerged();
  return () => {
    try { unsubRtdb(); } catch (_) {}
    presenceLocalListeners.delete(emitMerged);
    window.removeEventListener('storage', onStorage);
    clearInterval(pruneTimer);
  };
}

// ============================================================================
//  RTDB Realtime World Chat, 1-on-1 Private DM & IndexedDB Media Cache
//  (0 Firestore Reads — 100% Realtime Database + Permanent Local Image Cache)
// ============================================================================

const VALID_CHAT_REACTIONS = new Set(['like', 'heart', 'haha', 'fire', 'wow']);
const VALID_CHAT_ATTACH_TYPES = new Set(['problem', 'map', 'code']);
const CHAT_MEDIA_IDB_NAME = 'hsgoj_chat_media_v1';
const CHAT_MEDIA_IDB_STORE = 'media';
const CHAT_MEDIA_MAX_CACHE = 180;

const chatMediaMemCache = new Map();
const chatMediaInFlight = new Map();
let chatMediaDbPromise = null;
let chatDirectoryCache = null; // { ts, items }

function openChatMediaDb() {
  if (chatMediaDbPromise) return chatMediaDbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  chatMediaDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(CHAT_MEDIA_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const idb = req.result;
        if (!idb.objectStoreNames.contains(CHAT_MEDIA_IDB_STORE)) {
          const store = idb.createObjectStore(CHAT_MEDIA_IDB_STORE, { keyPath: 'key' });
          store.createIndex('savedAt', 'savedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
  return chatMediaDbPromise;
}

async function idbGetChatMedia(cacheKey) {
  try {
    const idb = await openChatMediaDb();
    if (!idb) return null;
    return await new Promise((resolve) => {
      const tx = idb.transaction(CHAT_MEDIA_IDB_STORE, 'readonly');
      const req = tx.objectStore(CHAT_MEDIA_IDB_STORE).get(cacheKey);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch (_) {
    return null;
  }
}

async function idbPutChatMedia(cacheKey, entry) {
  try {
    const idb = await openChatMediaDb();
    if (!idb) return;
    await new Promise((resolve) => {
      const tx = idb.transaction(CHAT_MEDIA_IDB_STORE, 'readwrite');
      const store = tx.objectStore(CHAT_MEDIA_IDB_STORE);
      store.put({
        key: cacheKey,
        dataUrl: entry.dataUrl,
        w: Number(entry.w || 0),
        h: Number(entry.h || 0),
        savedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    // Opportunistic prune when cache grows large
    const count = await new Promise((resolve) => {
      const tx = idb.transaction(CHAT_MEDIA_IDB_STORE, 'readonly');
      const req = tx.objectStore(CHAT_MEDIA_IDB_STORE).count();
      req.onsuccess = () => resolve(Number(req.result || 0));
      req.onerror = () => resolve(0);
    });
    if (count > CHAT_MEDIA_MAX_CACHE) {
      const toDrop = count - Math.floor(CHAT_MEDIA_MAX_CACHE * 0.8);
      await new Promise((resolve) => {
        const tx = idb.transaction(CHAT_MEDIA_IDB_STORE, 'readwrite');
        const idx = tx.objectStore(CHAT_MEDIA_IDB_STORE).index('savedAt');
        let dropped = 0;
        const curReq = idx.openCursor();
        curReq.onsuccess = () => {
          const cursor = curReq.result;
          if (cursor && dropped < toDrop) {
            cursor.delete();
            dropped++;
            cursor.continue();
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    }
  } catch (_) {}
}

function cacheChatMediaEntry(cacheKey, entry) {
  if (!cacheKey || !entry?.dataUrl) return;
  chatMediaMemCache.set(cacheKey, entry);
  idbPutChatMedia(cacheKey, entry).catch(() => {});
}

export function getCachedChatMediaSync(scope, mediaId) {
  if (!mediaId) return null;
  return chatMediaMemCache.get(`${scope}:${mediaId}`) || null;
}

export async function fetchChatMedia(scope, mediaId, dmRoomId = '') {
  if (!mediaId) return null;
  const cacheKey = `${scope}:${mediaId}`;
  if (chatMediaMemCache.has(cacheKey)) {
    quotaStats.cacheHits++;
    return chatMediaMemCache.get(cacheKey);
  }
  if (chatMediaInFlight.has(cacheKey)) {
    return chatMediaInFlight.get(cacheKey);
  }

  const job = (async () => {
    const idbHit = await idbGetChatMedia(cacheKey);
    if (idbHit && idbHit.dataUrl) {
      const entry = { dataUrl: idbHit.dataUrl, w: idbHit.w || 0, h: idbHit.h || 0 };
      chatMediaMemCache.set(cacheKey, entry);
      quotaStats.cacheHits++;
      return entry;
    }
    const path = scope === 'world'
      ? `public/chat_media/${mediaId}`
      : `dm_media/${dmRoomId}/${mediaId}`;
    const snap = await get(ref(rtdb, path));
    quotaStats.rtdbOps++;
    if (!snap.exists()) return null;
    const v = snap.val();
    if (!v || typeof v.dataUrl !== 'string') return null;
    const entry = { dataUrl: v.dataUrl, w: Number(v.w || 0), h: Number(v.h || 0) };
    cacheChatMediaEntry(cacheKey, entry);
    return entry;
  })();

  chatMediaInFlight.set(cacheKey, job);
  try {
    return await job;
  } finally {
    chatMediaInFlight.delete(cacheKey);
  }
}

function generateChatId(prefix) {
  const tsPart = Math.max(1, Math.floor(getServerNowMs())).toString(36).toUpperCase();
  const randPart = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, 'X');
  return `${prefix}_${tsPart}_${randPart}`.replace(/[^A-Za-z0-9_]/g, '').slice(0, 38);
}

function safeChatUsername(raw) {
  let u = normalizeUsername(raw);
  if (u.length < 3) u = (u + 'student').slice(0, 12);
  return u.slice(0, 24);
}

export function makeDmRoomId(uidA, uidB) {
  const a = String(uidA || '').trim();
  const b = String(uidB || '').trim();
  if (!a || !b || a === b) throw new Error('Không thể tạo phòng chat với chính mình.');
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

function parseChatSnapshot(snap) {
  const list = [];
  if (snap && snap.exists()) {
    snap.forEach((child) => {
      const val = child.val();
      if (val && typeof val === 'object') {
        list.push({ id: child.key, ...val });
      }
    });
  }
  list.sort((a, b) => (Number(a.ts || 0) - Number(b.ts || 0)) || String(a.id).localeCompare(String(b.id)));
  return list;
}

function buildChatMessagePayload(senderInfo, payload, uploadedMedia, nowTs) {
  const uid = String(senderInfo?.uid || '').trim();
  if (!uid) throw new Error('Bạn cần đăng nhập để gửi tin nhắn.');
  const username = safeChatUsername(senderInfo.username);
  const displayName = String(senderInfo.displayName || username).trim().slice(0, 50) || username;
  const avatarColor = String(senderInfo.avatarColor || '#2563eb').trim().slice(0, 24);
  const totalPoints = Math.min(501000, Math.max(0, Number(Number(senderInfo.totalPoints || 0).toFixed(2))));
  const solvedCount = Math.min(3015, Math.max(0, Math.round(Number(senderInfo.solvedCount || 0))));
  const role = senderInfo.role === 'admin' || uid === ROOT_ADMIN_UID ? 'admin' : 'student';

  const text = String(payload?.text || '').replace(/\r\n/g, '\n').trim().slice(0, 1500);
  const rec = {
    uid,
    username,
    displayName,
    avatarColor,
    totalPoints,
    solvedCount,
    role,
    ts: nowTs,
  };
  if (text) rec.text = text;

  if (uploadedMedia.length > 0) {
    const imageUrls = {};
    const mediaIds = {};
    const meta = [];
    let hasUrl = false;
    let hasId = false;
    uploadedMedia.slice(0, 4).forEach((m, idx) => {
      if (m.url && m.url.startsWith('https://res.cloudinary.com/')) {
        imageUrls[String(idx)] = m.url;
        hasUrl = true;
        meta.push({ url: m.url, w: Math.round(m.w || 0), h: Math.round(m.h || 0) });
      } else if (m.id) {
        mediaIds[String(idx)] = m.id;
        hasId = true;
        meta.push({ id: m.id, w: Math.round(m.w || 0), h: Math.round(m.h || 0) });
      }
    });
    if (hasUrl) rec.imageUrls = imageUrls;
    if (hasId) rec.mediaIds = mediaIds;
    if (meta.length) rec.mediaMeta = JSON.stringify(meta).slice(0, 2400);
  }

  if (payload?.attach && VALID_CHAT_ATTACH_TYPES.has(payload.attach.type)) {
    rec.attachType = payload.attach.type;
    rec.attachJson = JSON.stringify(payload.attach.data || {}).slice(0, 4000);
  }

  if (payload?.replyTo && payload.replyTo.msgId) {
    rec.replyTo = {
      msgId: String(payload.replyTo.msgId).slice(0, 48),
      displayName: String(payload.replyTo.displayName || '').trim().slice(0, 50) || 'Thí sinh',
      preview: String(payload.replyTo.preview || '').trim().slice(0, 140) || 'Tin nhắn',
    };
  }

  if (!rec.text && !rec.imageUrls && !rec.mediaIds && !rec.attachType) {
    throw new Error('Vui lòng nhập nội dung hoặc đính kèm ảnh.');
  }
  return rec;
}

function summarizeChatPreview(rec) {
  const imgCount = Object.keys(rec.imageUrls || {}).length + Object.keys(rec.mediaIds || {}).length;
  if (rec.text) {
    return {
      lastText: rec.text.replace(/\s+/g, ' ').slice(0, 150),
      lastKind: imgCount > 0 ? 'image' : (rec.attachType || 'text'),
    };
  }
  if (rec.attachType === 'code') {
    let label = '💻 Đã gửi đoạn code C++';
    try {
      const d = JSON.parse(rec.attachJson || '{}');
      if (d.probCode || d.title) label = `💻 Code ${d.probCode || d.title}`;
    } catch (_) {}
    return { lastText: label.slice(0, 150), lastKind: 'code' };
  }
  if (rec.attachType === 'problem') {
    let label = '🧩 Đã chia sẻ bài tập';
    try {
      const d = JSON.parse(rec.attachJson || '{}');
      if (d.displayCode || d.code) label = `🧩 Chia sẻ bài ${d.displayCode || d.code}`;
    } catch (_) {}
    return { lastText: label.slice(0, 150), lastKind: 'problem' };
  }
  if (rec.attachType === 'map') {
    let label = '🗺 Chia sẻ Bản đồ Kỹ năng';
    try {
      const d = JSON.parse(rec.attachJson || '{}');
      if (d.topicTitle) label = `🗺 Bản đồ: ${d.topicTitle}`;
    } catch (_) {}
    return { lastText: label.slice(0, 150), lastKind: 'map' };
  }
  if (imgCount > 0) {
    return {
      lastText: imgCount > 1 ? `📷 Đã gửi ${imgCount} ảnh` : '📷 Đã gửi một ảnh',
      lastKind: 'image',
    };
  }
  return { lastText: 'Tin nhắn mới', lastKind: 'text' };
}

// --------------------- Cloudinary Direct Upload (Zero Firestore/RTDB Image Bloat!) ---------------------
const DEFAULT_CLOUDINARY_CONFIG = {
  cloudName: 'wmhlc35i',
  uploadPreset: 'hsgjudge_chat_preset',
  folder: 'hsgjudge_chat',
};

let cloudinaryConfigCache = null; // { ts, cfg }

export async function getCloudinaryChatConfig(forceRefresh = false) {
  if (!forceRefresh && cloudinaryConfigCache && Date.now() - cloudinaryConfigCache.ts <= 5 * 60 * 1000) {
    return cloudinaryConfigCache.cfg;
  }
  try {
    const snap = await get(ref(rtdb, 'public/chat_config/cloudinary'));
    quotaStats.rtdbOps++;
    if (snap.exists()) {
      const v = snap.val() || {};
      if (v.cloudName && v.uploadPreset) {
        const cfg = {
          cloudName: String(v.cloudName).trim(),
          uploadPreset: String(v.uploadPreset).trim(),
          folder: String(v.folder || 'hsgjudge_chat').trim(),
        };
        cloudinaryConfigCache = { ts: Date.now(), cfg };
        return cfg;
      }
    }
  } catch (_) {}
  cloudinaryConfigCache = { ts: Date.now(), cfg: { ...DEFAULT_CLOUDINARY_CONFIG } };
  return cloudinaryConfigCache.cfg;
}

export async function adminSaveCloudinaryChatConfig({ cloudName, uploadPreset, folder = 'hsgjudge_chat' }) {
  const cleanCloud = String(cloudName || '').trim();
  const cleanPreset = String(uploadPreset || '').trim();
  const cleanFolder = String(folder || 'hsgjudge_chat').trim().slice(0, 64);
  if (!cleanCloud || !cleanPreset) throw new Error('Thiếu Cloud Name hoặc Upload Preset Cloudinary.');
  const payload = {
    cloudName: cleanCloud,
    uploadPreset: cleanPreset,
    folder: cleanFolder,
    updatedAt: getServerNowMs(),
  };
  await set(ref(rtdb, 'public/chat_config/cloudinary'), payload);
  quotaStats.rtdbOps++;
  cloudinaryConfigCache = { ts: Date.now(), cfg: { cloudName: cleanCloud, uploadPreset: cleanPreset, folder: cleanFolder } };
  return payload;
}

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
  const bin = atob(parts[1] || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function uploadImageToCloudinary(imgInput, scopeFolder = 'hsgjudge_chat') {
  const cfg = await getCloudinaryChatConfig(false);
  if (!cfg?.cloudName || !cfg?.uploadPreset) {
    throw new Error('Cloudinary chưa được cấu hình.');
  }
  const fileBlob = imgInput instanceof Blob ? imgInput : dataUrlToBlob(imgInput.dataUrl);
  const ext = (fileBlob.type || '').includes('png') ? 'png'
    : ((fileBlob.type || '').includes('gif') ? 'gif' : ((fileBlob.type || '').includes('webp') ? 'webp' : 'jpg'));

  const attemptUpload = async (includeFolder) => {
    const fd = new FormData();
    fd.append('file', fileBlob, `hsgoj_${Date.now()}.${ext}`);
    fd.append('upload_preset', cfg.uploadPreset);
    if (includeFolder && (cfg.folder || scopeFolder)) {
      fd.append('folder', cfg.folder || scopeFolder);
    }
    const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`, {
      method: 'POST',
      body: fd,
    });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      const err = new Error(`Cloudinary HTTP ${res.status}: ${errTxt.slice(0, 120)}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    if (!data?.secure_url || !String(data.secure_url).startsWith('https://res.cloudinary.com/')) {
      throw new Error('Cloudinary không trả về secure_url hợp lệ.');
    }
    return {
      url: String(data.secure_url),
      w: Number(data.width || imgInput.w || 800),
      h: Number(data.height || imgInput.h || 600),
    };
  };

  try {
    return await attemptUpload(true);
  } catch (err) {
    // If unsigned preset locks its own asset folder, retry cleanly without explicit folder param
    if (err?.status === 400) {
      return await attemptUpload(false);
    }
    throw err;
  }
}

async function uploadChatImages(scope, uid, images, nowTs, dmRoomId = '') {
  const validImgs = (Array.isArray(images) ? images : []).filter(
    img => img && typeof img.dataUrl === 'string' && img.dataUrl.startsWith('data:image/')
  ).slice(0, 4);
  if (!validImgs.length) return [];

  const folder = scope === 'world' ? 'hsgjudge_chat/world' : 'hsgjudge_chat/dm';

  return await Promise.all(validImgs.map(async (img) => {
    const w = Math.max(1, Math.min(4096, Math.round(Number(img.w || 800))));
    const h = Math.max(1, Math.min(4096, Math.round(Number(img.h || 600))));
    // 1. Primary: Upload straight to Cloudinary CDN (0 KB Firestore, 0 KB RTDB base64!)
    try {
      const uploaded = await uploadImageToCloudinary(img, folder);
      return { url: uploaded.url, w: uploaded.w || w, h: uploaded.h || h };
    } catch (cloudErr) {
      console.warn('Cloudinary upload fallback -> RTDB:', cloudErr?.message || cloudErr);
    }
    // 2. Resilient Fallback: RTDB media node + local IndexedDB cache if Cloudinary is unreachable
    const mediaId = generateChatId('MED');
    const path = scope === 'world'
      ? `public/chat_media/${mediaId}`
      : `dm_media/${dmRoomId}/${mediaId}`;
    await set(ref(rtdb, path), {
      uid,
      dataUrl: img.dataUrl,
      w,
      h,
      ts: nowTs,
    });
    quotaStats.rtdbOps++;
    cacheChatMediaEntry(`${scope}:${mediaId}`, { dataUrl: img.dataUrl, w, h });
    return { id: mediaId, w, h };
  }));
}

// --- World Chat (Persistent on RTDB /public/world_chat) ---
export function subscribeWorldChat(limit = 45, callback) {
  const q = rtdbQuery(ref(rtdb, 'public/world_chat'), orderByChild('ts'), limitToLast(limit));
  return onValue(q, (snap) => {
    quotaStats.rtdbOps++;
    callback(parseChatSnapshot(snap), { ok: true });
  }, (err) => {
    callback([], { ok: false, error: err?.code || err?.message || 'permission_denied' });
  });
}

export async function fetchOlderWorldChat(beforeTs, limit = 30) {
  const q = rtdbQuery(
    ref(rtdb, 'public/world_chat'),
    orderByChild('ts'),
    endBefore(Number(beforeTs)),
    limitToLast(limit)
  );
  const snap = await get(q);
  quotaStats.rtdbOps++;
  return parseChatSnapshot(snap);
}

export async function sendWorldChatMessage(senderInfo, payload) {
  const nowTs = getServerNowMs();
  const uid = String(senderInfo?.uid || '').trim();
  if (!uid) throw new Error('Bạn cần đăng nhập để nhắn tin.');
  const uploaded = await uploadChatImages('world', uid, payload?.images, nowTs);
  const rec = buildChatMessagePayload(senderInfo, payload, uploaded, nowTs);
  const msgId = generateChatId('MSG');
  await set(ref(rtdb, `public/world_chat/${msgId}`), rec);
  quotaStats.rtdbOps++;
  return { id: msgId, ...rec };
}

export async function deleteWorldChatMessage(msgId, mediaIds = []) {
  if (!msgId) return;
  await remove(ref(rtdb, `public/world_chat/${msgId}`));
  quotaStats.rtdbOps++;
  for (const mid of (mediaIds || [])) {
    if (mid) remove(ref(rtdb, `public/chat_media/${mid}`)).catch(() => {});
  }
}

export async function toggleWorldChatReaction(msgId, uid, emojiKey, currentlyActive) {
  if (!msgId || !uid || !VALID_CHAT_REACTIONS.has(emojiKey)) return;
  const rRef = ref(rtdb, `public/world_chat/${msgId}/reactions/${emojiKey}/${uid}`);
  if (currentlyActive) await remove(rRef);
  else await set(rRef, true);
  quotaStats.rtdbOps++;
}

// --- Private 1-on-1 DM Chat (Persistent on RTDB /dm_chats & /user_dm_inbox) ---
export function subscribeUserDmInbox(myUid, callback) {
  if (!myUid) {
    callback([], { ok: true });
    return () => {};
  }
  const inboxRef = ref(rtdb, `user_dm_inbox/${myUid}`);
  return onValue(inboxRef, (snap) => {
    quotaStats.rtdbOps++;
    const threads = [];
    if (snap.exists()) {
      snap.forEach((child) => {
        const partnerUid = child.key;
        const val = child.val() || {};
        const t = val.thread;
        if (!t || !t.roomId) return;
        const lastReadAt = Number(val.lastReadAt || 0);
        const lastTs = Number(t.lastTs || 0);
        threads.push({
          partnerUid,
          roomId: t.roomId,
          partnerUsername: t.partnerUsername || 'student',
          partnerDisplayName: t.partnerDisplayName || t.partnerUsername || 'Thí sinh',
          partnerAvatarColor: t.partnerAvatarColor || '#2563eb',
          partnerTotalPoints: Number(t.partnerTotalPoints || 0),
          partnerSolvedCount: Number(t.partnerSolvedCount || 0),
          lastText: t.lastText || '',
          lastKind: t.lastKind || 'text',
          lastSenderUid: t.lastSenderUid || '',
          lastTs,
          lastReadAt,
          unread: Boolean(t.lastSenderUid && t.lastSenderUid !== myUid && lastTs > lastReadAt),
        });
      });
    }
    threads.sort((a, b) => b.lastTs - a.lastTs);
    callback(threads, { ok: true });
  }, (err) => {
    callback([], { ok: false, error: err?.code || err?.message || 'permission_denied' });
  });
}

export function subscribeDmRoom(myUid, partnerUid, limit = 45, callback) {
  if (!myUid || !partnerUid || myUid === partnerUid) {
    callback([], { ok: true });
    return () => {};
  }
  const roomId = makeDmRoomId(myUid, partnerUid);
  const q = rtdbQuery(ref(rtdb, `dm_chats/${roomId}`), orderByChild('ts'), limitToLast(limit));
  return onValue(q, (snap) => {
    quotaStats.rtdbOps++;
    callback(parseChatSnapshot(snap), { ok: true, roomId });
  }, (err) => {
    callback([], { ok: false, roomId, error: err?.code || err?.message || 'permission_denied' });
  });
}

export async function fetchOlderDmMessages(myUid, partnerUid, beforeTs, limit = 30) {
  const roomId = makeDmRoomId(myUid, partnerUid);
  const q = rtdbQuery(
    ref(rtdb, `dm_chats/${roomId}`),
    orderByChild('ts'),
    endBefore(Number(beforeTs)),
    limitToLast(limit)
  );
  const snap = await get(q);
  quotaStats.rtdbOps++;
  return parseChatSnapshot(snap);
}

export async function markDmRoomRead(myUid, partnerUid, ts = null) {
  if (!myUid || !partnerUid || myUid === partnerUid) return;
  const readTs = Math.min(getServerNowMs() + 5000, Number(ts || getServerNowMs()));
  try {
    await set(ref(rtdb, `user_dm_inbox/${myUid}/${partnerUid}/lastReadAt`), readTs);
    quotaStats.rtdbOps++;
  } catch (_) {}
}

export async function sendDmMessage(senderInfo, partnerInfo, payload) {
  const myUid = String(senderInfo?.uid || '').trim();
  const partnerUid = String(partnerInfo?.uid || '').trim();
  if (!myUid) throw new Error('Bạn cần đăng nhập để gửi tin nhắn.');
  if (!partnerUid || partnerUid === myUid) throw new Error('Người nhận không hợp lệ.');

  const roomId = makeDmRoomId(myUid, partnerUid);
  const nowTs = getServerNowMs();
  const uploaded = await uploadChatImages(`dm:${roomId}`, myUid, payload?.images, nowTs, roomId);
  const rec = buildChatMessagePayload(senderInfo, payload, uploaded, nowTs);
  const msgId = generateChatId('MSG');

  await set(ref(rtdb, `dm_chats/${roomId}/${msgId}`), rec);
  quotaStats.rtdbOps++;

  const { lastText, lastKind } = summarizeChatPreview(rec);
  const partnerThreadForMe = {
    roomId,
    partnerUid,
    partnerUsername: safeChatUsername(partnerInfo.username),
    partnerDisplayName: String(partnerInfo.displayName || partnerInfo.username || 'Thí sinh').trim().slice(0, 50) || 'Thí sinh',
    partnerAvatarColor: String(partnerInfo.avatarColor || '#2563eb').trim().slice(0, 24),
    partnerTotalPoints: Math.min(501000, Math.max(0, Number(Number(partnerInfo.totalPoints || 0).toFixed(2)))),
    partnerSolvedCount: Math.min(3015, Math.max(0, Math.round(Number(partnerInfo.solvedCount || 0)))),
    lastText,
    lastKind,
    lastSenderUid: myUid,
    lastTs: nowTs,
  };
  const myThreadForPartner = {
    roomId,
    partnerUid: myUid,
    partnerUsername: rec.username,
    partnerDisplayName: rec.displayName,
    partnerAvatarColor: rec.avatarColor,
    partnerTotalPoints: rec.totalPoints,
    partnerSolvedCount: rec.solvedCount,
    lastText,
    lastKind,
    lastSenderUid: myUid,
    lastTs: nowTs,
  };

  await Promise.all([
    set(ref(rtdb, `user_dm_inbox/${myUid}/${partnerUid}/thread`), partnerThreadForMe),
    set(ref(rtdb, `user_dm_inbox/${myUid}/${partnerUid}/lastReadAt`), nowTs),
    set(ref(rtdb, `user_dm_inbox/${partnerUid}/${myUid}/thread`), myThreadForPartner),
  ]);
  quotaStats.rtdbOps += 3;

  return { id: msgId, roomId, ...rec };
}

export async function deleteDmMessage(myUid, partnerUid, msgId, mediaIds = []) {
  if (!myUid || !partnerUid || !msgId) return;
  const roomId = makeDmRoomId(myUid, partnerUid);
  await remove(ref(rtdb, `dm_chats/${roomId}/${msgId}`));
  quotaStats.rtdbOps++;
  for (const mid of (mediaIds || [])) {
    if (mid) remove(ref(rtdb, `dm_media/${roomId}/${mid}`)).catch(() => {});
  }
}

export async function toggleDmReaction(myUid, partnerUid, msgId, uid, emojiKey, currentlyActive) {
  if (!myUid || !partnerUid || !msgId || !uid || !VALID_CHAT_REACTIONS.has(emojiKey)) return;
  const roomId = makeDmRoomId(myUid, partnerUid);
  const rRef = ref(rtdb, `dm_chats/${roomId}/${msgId}/reactions/${emojiKey}/${uid}`);
  if (currentlyActive) await remove(rRef);
  else await set(rRef, true);
  quotaStats.rtdbOps++;
}

export async function fetchChatDirectoryUsers(forceRefresh = false) {
  if (!forceRefresh && chatDirectoryCache && Date.now() - chatDirectoryCache.ts <= 5 * 60 * 1000) {
    quotaStats.cacheHits++;
    return chatDirectoryCache.items;
  }
  const snap = await get(ref(rtdb, 'public/leaderboard'));
  quotaStats.rtdbOps++;
  const items = [];
  if (snap.exists()) {
    snap.forEach((child) => {
      const v = child.val();
      if (v && v.username) {
        items.push({
          uid: child.key,
          username: v.username,
          displayName: v.displayName || v.username,
          avatarColor: v.avatarColor || '#2563eb',
          totalPoints: Number(v.totalPoints || 0),
          solvedCount: Number(v.solvedCount || 0),
        });
      }
    });
  }
  items.sort((a, b) => b.totalPoints - a.totalPoints);
  chatDirectoryCache = { ts: Date.now(), items };
  return items;
}
