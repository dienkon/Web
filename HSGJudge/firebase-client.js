// ============================================================================
//  Hybrid Firebase Client Module (Auth + RTDB + Cloud Firestore) for HSG·OJ
//  Zero-Firestore-read architecture for high-traffic views:
//   - Realtime Database (RTDB):
//       * /public/locks            -> live editorial lock flags
//       * /public/leaderboard      -> Top-100 points-accumulated standings
//       * /public/profiles/{uid}   -> public profile, scores & 365-day activity dot map
//       * /public/submissions      -> unified paginated feed (Exams + Roadmap)
//       * /exam_live & /exam_actions -> Real Exam Live Proctoring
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
  collection,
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

const OFFICIAL_EXAM_CODES = new Set([
  'CHIA3', 'TANSUAT', 'CAUTHANG',
  'MATKHAU', 'DOANCON', 'CATGO',
  'SONT', 'HAICON', 'THUVANG',
  'UOCSO', 'PHONGHOP', 'BALO',
  'XAUDOIXUNG', 'DEMCAP', 'DAYTANG',
]);
const ROADMAP_CODE_RE = /^B(0[1-9]|[1-9][0-9])_(0[1-9]|[1-9][0-9])$/;
const VALID_VERDICTS = new Set(['AC', 'WA', 'TLE', 'MLE', 'RTE', 'CE', 'NO_OUT', 'PARTIAL']);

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

export const SUBMISSIONS_PAGE_SIZE = 20;
export const SUBMISSIONS_MAX_LOADED = 200;

// In-memory caches & quota telemetry
const userProfileCache = new Map();
const publicProfileCache = new Map();
const editorialMemCache = new Map();
const submissionCodeCache = new Map();
const ED_SESSION_PREFIX = 'hsgoj_ed_v2_';

const quotaStats = {
  firestoreReads: 0,
  firestoreWrites: 0,
  rtdbOps: 0,
  cacheHits: 0,
};

export function getQuotaStats() {
  return { ...quotaStats };
}

export function clearClientCaches() {
  userProfileCache.clear();
  publicProfileCache.clear();
  editorialMemCache.clear();
  submissionCodeCache.clear();
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(ED_SESSION_PREFIX)) sessionStorage.removeItem(k);
    }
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
  quotaStats.firestoreWrites++;

  const nowTs = Date.now();
  await Promise.all([
    set(ref(rtdb, `public/leaderboard/${cred.user.uid}`), {
      username,
      displayName,
      totalPoints: 0,
      examPoints: 0,
      roadmapPoints: 0,
      solvedCount: 0,
      examSolved: 0,
      roadmapSolved: 0,
      currentStreak: 0,
      maxStreak: 0,
      totalSubs: 0,
      acSubs: 0,
      avatarColor: '#2563eb',
      updatedAt: nowTs,
    }),
    set(ref(rtdb, `public/profiles/${cred.user.uid}`), {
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
      solvedCount: 0,
      examSolved: 0,
      roadmapSolved: 0,
      totalSubs: 0,
      acSubs: 0,
      currentStreak: 0,
      maxStreak: 0,
      updatedAt: nowTs,
    }),
  ]);
  quotaStats.rtdbOps += 2;

  const fullProfile = { uid: cred.user.uid, ...profile };
  userProfileCache.set(cred.user.uid, fullProfile);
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
    quotaStats.cacheHits++;
    return userProfileCache.get(uid);
  }
  const snap = await getDoc(doc(db, 'users', uid));
  quotaStats.firestoreReads++;
  if (!snap.exists()) return null;
  const prof = { uid, ...snap.data() };
  userProfileCache.set(uid, prof);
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
    quotaStats.cacheHits++;
    return publicProfileCache.get(uid);
  }
  const snap = await get(ref(rtdb, `public/profiles/${uid}`));
  quotaStats.rtdbOps++;
  if (!snap.exists()) return null;
  const prof = { uid, ...snap.val() };
  publicProfileCache.set(uid, prof);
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
      publicProfileCache.set(found.uid, found);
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

export async function fetchUserRecentSubmissions(uid, maxItems = 30) {
  if (!uid) return [];
  const q = rtdbQuery(ref(rtdb, 'public/submissions'), orderByChild('uid'), equalTo(uid), limitToLast(maxItems));
  const snap = await get(q);
  quotaStats.rtdbOps++;
  return parseSubsSnapshot(snap);
}

function summarizeProfileMetrics(prof) {
  const examScores = {};
  let examPoints = 0;
  let examSolved = 0;
  const rawExam = prof.examScores || {};
  for (const [k, v] of Object.entries(rawExam)) {
    if (OFFICIAL_EXAM_CODES.has(k)) {
      const n = Math.min(7, Math.max(0, Number(v) || 0));
      examScores[k] = Number(n.toFixed(2));
      examPoints += n;
    }
  }
  // Exam solved count derived cleanly from acProblems or full scores
  const acMap = prof._examAc || {};
  for (const code of OFFICIAL_EXAM_CODES) {
    if (acMap[code] === true || (examScores[code] || 0) >= 5.999) {
      if (acMap[code] === true) examSolved++;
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
        roadmapScores[k] = 100;
        roadmapPoints += 100;
      }
    }
  }
  roadmapPoints = Math.min(250000, Number(roadmapPoints.toFixed(2)));

  const totalPoints = Math.min(250000, Number((examPoints + roadmapPoints).toFixed(2)));
  const solvedCount = Math.min(2015, examSolved + roadmapSolved);
  const { currentStreak, maxStreak } = computeActivityStreaks(prof.activity || {});

  return {
    examScores,
    roadmapScores,
    roadmapDone,
    examPoints,
    roadmapPoints,
    totalPoints,
    examSolved: Math.min(15, examSolved),
    roadmapSolved: Math.min(2000, roadmapSolved),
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
  const nowTs = Date.now();

  const mergedExamScores = { ...(existing.examScores || {}), ...(userProfile.bestScores || {}) };
  const metrics = summarizeProfileMetrics({
    ...existing,
    examScores: mergedExamScores,
    _examAc: userProfile.acProblems || {},
  });

  const nextProfile = {
    username,
    displayName,
    bio,
    school,
    targetGoal,
    avatarColor,
    joinedAt: existing.joinedAt || userProfile.createdAt || new Date().toISOString(),
    totalPoints: metrics.totalPoints,
    examPoints: metrics.examPoints,
    roadmapPoints: metrics.roadmapPoints,
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: Number(existing.totalSubs || 0),
    acSubs: Number(existing.acSubs || 0),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existing.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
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

  await Promise.all([
    set(ref(rtdb, `public/profiles/${uid}`), nextProfile),
    set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload),
  ]);
  quotaStats.rtdbOps += 2;
  const full = { uid, ...nextProfile };
  publicProfileCache.set(uid, full);
  return full;
}

export async function syncLocalRoadmapToCloudProfile(userProfile, localProgress = {}, localActivity = {}) {
  if (!userProfile || !userProfile.uid) return null;
  const uid = userProfile.uid;
  const existing = (await fetchPublicProfileByUid(uid, true)) || {};
  const username = normalizeUsername(existing.username || userProfile.username) || 'student';
  const displayName = String(existing.displayName || userProfile.displayName || username).slice(0, 50);

  const roadmapScores = { ...(existing.roadmapScores || {}) };
  const roadmapDone = { ...(existing.roadmapDone || {}) };
  for (const [k, v] of Object.entries(localProgress.scores || {})) {
    if (ROADMAP_CODE_RE.test(k)) {
      roadmapScores[k] = Math.max(Number(roadmapScores[k] || 0), Math.min(100, Math.max(0, Number(v) || 0)));
    }
  }
  for (const [k, v] of Object.entries(localProgress.done || {})) {
    if (ROADMAP_CODE_RE.test(k) && v) {
      roadmapDone[k] = true;
      roadmapScores[k] = Math.max(Number(roadmapScores[k] || 0), 100);
    }
  }

  const activity = { ...(existing.activity || {}) };
  for (const [day, entry] of Object.entries(localActivity || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !entry) continue;
    const prev = activity[day] || { subs: 0, ac: 0, pts: 0 };
    activity[day] = {
      subs: Math.max(Number(prev.subs || 0), Math.min(5000, Math.round(Number(entry.subs || 0)))),
      ac: Math.max(Number(prev.ac || 0), Math.min(5000, Math.round(Number(entry.ac || 0)))),
      pts: Math.max(Number(prev.pts || 0), Math.min(50000, Number(Number(entry.pts || 0).toFixed(2)))),
    };
  }

  const mergedExamScores = { ...(existing.examScores || {}), ...(userProfile.bestScores || {}) };
  const metrics = summarizeProfileMetrics({
    examScores: mergedExamScores,
    roadmapScores,
    roadmapDone,
    activity,
    _examAc: userProfile.acProblems || {},
  });

  const nowTs = Date.now();
  const nextProfile = {
    username,
    displayName,
    bio: String(existing.bio || '').slice(0, 160),
    school: String(existing.school || '').slice(0, 80),
    targetGoal: String(existing.targetGoal || 'Chinh phục Giải HSG Tin học THPT').slice(0, 80),
    avatarColor: String(existing.avatarColor || '#2563eb').slice(0, 24),
    joinedAt: existing.joinedAt || userProfile.createdAt || new Date().toISOString(),
    totalPoints: metrics.totalPoints,
    examPoints: metrics.examPoints,
    roadmapPoints: metrics.roadmapPoints,
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: Math.max(Number(existing.totalSubs || 0), Object.values(activity).reduce((s, a) => s + Number(a.subs || 0), 0)),
    acSubs: Math.max(Number(existing.acSubs || 0), Object.values(activity).reduce((s, a) => s + Number(a.ac || 0), 0)),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existing.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) nextProfile.examScores = metrics.examScores;
  if (Object.keys(metrics.roadmapScores).length) nextProfile.roadmapScores = metrics.roadmapScores;
  if (Object.keys(metrics.roadmapDone).length) nextProfile.roadmapDone = metrics.roadmapDone;
  if (Object.keys(activity).length) nextProfile.activity = activity;

  const lbPayload = {
    username,
    displayName,
    totalPoints: nextProfile.totalPoints,
    examPoints: nextProfile.examPoints,
    roadmapPoints: nextProfile.roadmapPoints,
    solvedCount: nextProfile.solvedCount,
    examSolved: nextProfile.examSolved,
    roadmapSolved: nextProfile.roadmapSolved,
    currentStreak: nextProfile.currentStreak,
    maxStreak: nextProfile.maxStreak,
    totalSubs: nextProfile.totalSubs,
    acSubs: nextProfile.acSubs,
    avatarColor: nextProfile.avatarColor,
    updatedAt: nowTs,
  };
  if (Object.keys(metrics.examScores).length) lbPayload.scores = metrics.examScores;

  await Promise.all([
    set(ref(rtdb, `public/profiles/${uid}`), nextProfile),
    set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload),
  ]);
  quotaStats.rtdbOps += 2;
  const full = { uid, ...nextProfile };
  publicProfileCache.set(uid, full);
  return full;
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
  quotaStats.firestoreWrites++;
  const cached = userProfileCache.get(uid);
  if (cached) {
    const updated = { ...cached, unlockedByKey: true, keyAttempt: cleanKey };
    userProfileCache.set(uid, updated);
    return updated;
  }
  return await fetchUserProfile(uid, true);
}

export async function fetchProtectedEditorial(probCode) {
  if (editorialMemCache.has(probCode)) {
    quotaStats.cacheHits++;
    return editorialMemCache.get(probCode);
  }
  try {
    const raw = sessionStorage.getItem(ED_SESSION_PREFIX + probCode);
    if (raw) {
      const parsed = JSON.parse(raw);
      editorialMemCache.set(probCode, parsed);
      quotaStats.cacheHits++;
      return parsed;
    }
  } catch (_) {}

  const snap = await getDoc(doc(db, 'editorials', probCode));
  quotaStats.firestoreReads++;
  if (!snap.exists()) throw new Error('Không tìm thấy tài liệu đáp án cho bài ' + probCode);
  const data = snap.data();
  editorialMemCache.set(probCode, data);
  try {
    sessionStorage.setItem(ED_SESSION_PREFIX + probCode, JSON.stringify(data));
  } catch (_) {}
  return data;
}

// --------------------- Unified Record Submission (Official Exams + Roadmap!) ---------------------
export async function recordCloudSubmission(userProfile, record) {
  if (!userProfile || !userProfile.uid) return null;
  const uid = userProfile.uid;
  const nowIso = record.timestamp || new Date().toISOString();
  const ts = Number.isFinite(Date.parse(nowIso)) ? Date.parse(nowIso) : Date.now();
  const subId = sanitizeSubId(record.id);

  const isRm = isRoadmapCode(record.probCode);
  const probCode = isAnyValidProblemCode(record.probCode) ? record.probCode : 'CHIA3';
  const examId = isRm
    ? (/^CH(0[1-9]|1[0-2])$/.test(String(record.examId || '')) ? record.examId : 'CH01')
    : (/^De_0[1-5]$/.test(String(record.examId || '')) ? record.examId : 'De_01');
  const maxCap = isRm ? 100 : 7;
  const maxPoints = Math.min(maxCap, Math.max(0, Number(record.maxPoints) || maxCap));
  const earnedPoints = Math.min(maxPoints, Math.max(0, Number(record.earnedPoints) || 0));
  const totalTests = Math.min(20, Math.max(0, Math.round(Number(record.totalTests) || 20)));
  const acTests = Math.min(totalTests, Math.max(0, Math.round(Number(record.acTests) || 0)));
  const verdict = VALID_VERDICTS.has(record.verdict) ? record.verdict : 'RTE';
  const scoreMode = String(record.scoreMode || 'test').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'test';
  const lessonId = isRm ? `L${probCode.slice(1, 3)}` : '';

  const safeCode = (String(record.code || '// empty').slice(0, 32768)) || '// empty';
  const safeResult = compactResultJson(record.problem);

  // 1. Unified public submission metadata -> RTDB (0 Firestore writes!)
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
    ts,
    createdAt: nowIso,
  };
  if (lessonId) rtdbSubPayload.lessonId = lessonId;

  await set(ref(rtdb, `public/submissions/${subId}`), rtdbSubPayload);
  quotaStats.rtdbOps++;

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
    quotaStats.firestoreWrites++;
    submissionCodeCache.set(subId, privPayload);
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
        quotaStats.firestoreWrites++;
      } catch (_) {
        fresh = (await fetchUserProfile(uid, true)) || fresh;
        merged = computeMerged(fresh);
        if (merged.changed) {
          await updateDoc(doc(db, 'users', uid), { bestScores: merged.bestScores, acProblems: merged.acProblems });
          quotaStats.firestoreWrites++;
        }
      }
    }
    fresh = { ...fresh, bestScores: merged.bestScores, acProblems: merged.acProblems };
    userProfileCache.set(uid, fresh);
  }

  // 4. Update unified RTDB public/profiles/{uid} (with 365-day Activity Dot Map!) & public/leaderboard/{uid}
  const existingPub = (await fetchPublicProfileByUid(uid, true)) || {};
  const examScores = { ...(existingPub.examScores || {}), ...(fresh.bestScores || {}) };
  const roadmapScores = { ...(existingPub.roadmapScores || {}) };
  const roadmapDone = { ...(existingPub.roadmapDone || {}) };

  const roundedEarned = Number(earnedPoints.toFixed(2));
  let pointGain = 0;
  if (isRm) {
    const prev = Number(roadmapScores[probCode] || 0);
    if (roundedEarned > prev) {
      pointGain = Number((roundedEarned - prev).toFixed(2));
      roadmapScores[probCode] = roundedEarned;
    } else if (!(probCode in roadmapScores)) {
      roadmapScores[probCode] = roundedEarned;
      pointGain = roundedEarned;
    }
    if (verdict === 'AC' || roundedEarned >= maxPoints - 1e-6) {
      roadmapDone[probCode] = true;
    }
  } else {
    const prev = Number((existingPub.examScores || {})[probCode] || 0);
    if (roundedEarned > prev) pointGain = Number((roundedEarned - prev).toFixed(2));
    examScores[probCode] = Math.max(prev, roundedEarned);
  }

  // Update daily activity heatmap bucket
  const dayKey = toLocalDateKey(new Date(ts));
  const activity = { ...(existingPub.activity || {}) };
  const curDay = activity[dayKey] || { subs: 0, ac: 0, pts: 0 };
  activity[dayKey] = {
    subs: Math.min(5000, Number(curDay.subs || 0) + 1),
    ac: Math.min(5000, Number(curDay.ac || 0) + (verdict === 'AC' ? 1 : 0)),
    pts: Math.min(50000, Number((Number(curDay.pts || 0) + Math.max(0, pointGain)).toFixed(2))),
  };

  const metrics = summarizeProfileMetrics({
    examScores,
    roadmapScores,
    roadmapDone,
    activity,
    _examAc: fresh.acProblems || {},
  });

  const username = normalizeUsername(existingPub.username || fresh.username) || 'student';
  const displayName = String(existingPub.displayName || fresh.displayName || username).slice(0, 50);
  const avatarColor = String(existingPub.avatarColor || '#2563eb').slice(0, 24);
  const nowTs = Date.now();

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
    solvedCount: metrics.solvedCount,
    examSolved: metrics.examSolved,
    roadmapSolved: metrics.roadmapSolved,
    totalSubs: Math.min(100000, Number(existingPub.totalSubs || 0) + 1),
    acSubs: Math.min(100000, Number(existingPub.acSubs || 0) + (verdict === 'AC' ? 1 : 0)),
    currentStreak: metrics.currentStreak,
    maxStreak: Math.max(Number(existingPub.maxStreak || 0), metrics.maxStreak),
    updatedAt: nowTs,
  };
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

  await Promise.all([
    set(ref(rtdb, `public/profiles/${uid}`), nextPubProfile),
    set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload),
  ]);
  quotaStats.rtdbOps += 2;
  const fullPub = { uid, ...nextPubProfile };
  publicProfileCache.set(uid, fullPub);

  return { subId, updatedProfile: fresh, publicProfile: fullPub };
}

export async function fetchPrivateSubmissionCode(subId) {
  if (submissionCodeCache.has(subId)) {
    quotaStats.cacheHits++;
    return submissionCodeCache.get(subId);
  }
  const snap = await getDoc(doc(db, 'submission_codes', subId));
  quotaStats.firestoreReads++;
  if (!snap.exists()) return null;
  const data = snap.data();
  submissionCodeCache.set(subId, data);
  return data;
}

// --------------------- Admin Only Operations ---------------------
export async function adminFetchSecretKey() {
  const snap = await getDoc(doc(db, 'config', 'secrets'));
  quotaStats.firestoreReads++;
  return snap.exists() ? snap.data().unlockKey : '';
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
  quotaStats.firestoreWrites++;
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
  quotaStats.firestoreWrites++;
}

export async function adminListAllUsers() {
  const snap = await getDocs(collection(db, 'users'));
  quotaStats.firestoreReads += Math.max(1, snap.size);
  const list = [];
  snap.forEach(d => list.push({ uid: d.id, ...d.data() }));
  list.sort((a, b) => (a.role === 'admin' ? -1 : b.role === 'admin' ? 1 : String(a.username || '').localeCompare(String(b.username || ''))));
  return list;
}

export async function adminSetUserUnlock(uid, unlockedBool) {
  await updateDoc(doc(db, 'users', uid), { unlockedByKey: !!unlockedBool });
  quotaStats.firestoreWrites++;
  const cached = userProfileCache.get(uid);
  if (cached) userProfileCache.set(uid, { ...cached, unlockedByKey: !!unlockedBool });
}

// --------------------- RTDB Real Exam Live Proctoring (0 Firestore Reads!) ---------------------
const VALID_EXAM_STATUSES = new Set(['active', 'warning', 'locked', 'disconnected', 'finished']);

function cleanExamCodesMap(codesObj) {
  const out = {};
  if (!codesObj || typeof codesObj !== 'object') return out;
  for (const [k, v] of Object.entries(codesObj)) {
    if (OFFICIAL_EXAM_CODES.has(k)) {
      out[k] = String(v || '').slice(0, 32768);
    }
  }
  return out;
}

function cleanExamScoresMap(scoresObj) {
  const out = {};
  if (!scoresObj || typeof scoresObj !== 'object') return out;
  for (const [k, v] of Object.entries(scoresObj)) {
    if (OFFICIAL_EXAM_CODES.has(k)) {
      out[k] = Math.min(7, Math.max(0, Number(v) || 0));
    }
  }
  return out;
}

export async function startLiveExamSession(userProfile, info) {
  if (!userProfile || !userProfile.uid) return;
  const uid = userProfile.uid;
  const examId = /^De_0[1-5]$/.test(String(info.examId || '')) ? info.examId : 'De_01';
  const activeProb = OFFICIAL_EXAM_CODES.has(info.activeProb) ? info.activeProb : 'CHIA3';
  const now = Date.now();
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
  const updates = { lastHeartbeat: Date.now() };
  if (patch.activeProb && OFFICIAL_EXAM_CODES.has(patch.activeProb)) updates.activeProb = patch.activeProb;
  if (patch.status && VALID_EXAM_STATUSES.has(patch.status)) updates.status = patch.status;
  if (typeof patch.timeLeftSec === 'number') {
    updates.timeLeftSec = Math.min(14400, Math.max(0, Math.round(patch.timeLeftSec)));
  }
  if (typeof patch.fullscreen === 'boolean') updates.fullscreen = patch.fullscreen;
  if (typeof patch.tabVisible === 'boolean') updates.tabVisible = patch.tabVisible;
  if (typeof patch.activeCode === 'string') updates.activeCode = patch.activeCode.slice(0, 32768);
  if (patch.probCode && OFFICIAL_EXAM_CODES.has(patch.probCode) && typeof patch.probCodeValue === 'string') {
    updates[`codes/${patch.probCode}`] = patch.probCodeValue.slice(0, 32768);
  }
  if (patch.scoreProb && OFFICIAL_EXAM_CODES.has(patch.scoreProb) && typeof patch.scoreValue === 'number') {
    updates[`scores/${patch.scoreProb}`] = Math.min(7, Math.max(0, Number(patch.scoreValue.toFixed(2))));
  }
  await update(ref(rtdb, `exam_live/${uid}`), updates);
  quotaStats.rtdbOps++;
}

export async function pushExamViolation(uid, { type, detail, ts, violationsCount, status, fullscreen, tabVisible }) {
  if (!uid) return;
  const stamp = Number(ts) || Date.now();
  const key = `v_${stamp}_${Math.random().toString(36).slice(2, 5)}`;
  const updates = {
    lastHeartbeat: Date.now(),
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
    lastHeartbeat: Date.now(),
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
