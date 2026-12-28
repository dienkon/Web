// ============================================================================
//  Hybrid Firebase Client Module (Auth + RTDB + Cloud Firestore) for HSG·OJ
//  Architecture designed to minimize Firestore reads/writes on Spark free tier:
//   - Realtime Database (RTDB, billed by bandwidth -> 0 Firestore doc reads):
//       * /public/locks            -> live editorial lock flags
//       * /public/leaderboard      -> live Top-50 standings (lazy listener)
//       * /public/submissions      -> paginated feed (limitToLast(20) + endBefore)
//   - Cloud Firestore (strict RBAC & schema validation):
//       * users/{uid}              -> profile, role, bestScores, acProblems (cached)
//       * config/locks             -> authoritative lock doc checked by Rules
//       * config/secrets           -> teacher-only secret unlock key
//       * editorials/{probCode}    -> locked solutions (cached in sessionStorage)
//       * submission_codes/{subId} -> private source code & 20-test breakdown (cached)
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
  onValue,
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

const VALID_PROBLEM_CODES = new Set([
  'CHIA3', 'TANSUAT', 'CAUTHANG',
  'MATKHAU', 'DOANCON', 'CATGO',
  'SONT', 'HAICON', 'THUVANG',
  'UOCSO', 'PHONGHOP', 'BALO',
  'XAUDOIXUNG', 'DEMCAP', 'DAYTANG',
]);
const VALID_VERDICTS = new Set(['AC', 'WA', 'TLE', 'MLE', 'RTE', 'CE', 'NO_OUT', 'PARTIAL']);

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

export const SUBMISSIONS_PAGE_SIZE = 20;
export const SUBMISSIONS_MAX_LOADED = 200;

// In-memory caches & lightweight quota telemetry
const userProfileCache = new Map();     // uid -> profile
const editorialMemCache = new Map();    // probCode -> editorial
const submissionCodeCache = new Map();  // subId -> { uid, probCode, code, resultJson, createdAt }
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

function normalizeLocksPayload(raw) {
  const unlockedProblems = {};
  const src = (raw && raw.unlockedProblems) || {};
  for (const code of VALID_PROBLEM_CODES) {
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
  // Compact test details if payload exceeds 64 KB Firestore rule cap
  const slim = {
    code: problemObj?.code || '',
    title: problemObj?.title || '',
    status: problemObj?.status || 'OK',
    earnedPoints: problemObj?.earnedPoints || 0,
    maxPoints: problemObj?.maxPoints || 7,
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

  // 1 Firestore write for secure user profile
  await setDoc(doc(db, 'users', cred.user.uid), profile);
  quotaStats.firestoreWrites++;

  // 1 RTDB write for public leaderboard (0 Firestore writes!)
  await set(ref(rtdb, `public/leaderboard/${cred.user.uid}`), {
    username,
    displayName,
    totalPoints: 0,
    solvedCount: 0,
    updatedAt: Date.now(),
  });
  quotaStats.rtdbOps++;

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

// --------------------- RTDB Lazy Leaderboard (Top 50, 0 Firestore Reads!) ---------------------
export function subscribeLeaderboard(callback, maxEntries = 50) {
  const q = rtdbQuery(ref(rtdb, 'public/leaderboard'), orderByChild('totalPoints'), limitToLast(maxEntries));
  return onValue(q, (snap) => {
    quotaStats.rtdbOps++;
    const list = [];
    if (snap.exists()) {
      snap.forEach((child) => {
        list.push({ uid: child.key, ...child.val() });
      });
    }
    list.sort((a, b) => (Number(b.totalPoints || 0) - Number(a.totalPoints || 0)) || String(a.username || '').localeCompare(String(b.username || '')));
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
  if (!VALID_PROBLEM_CODES.has(probCode)) return [];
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

// --------------------- Record Submission (Hybrid RTDB + Firestore) ---------------------
export async function recordCloudSubmission(userProfile, record) {
  if (!userProfile || !userProfile.uid) return null;
  const uid = userProfile.uid;
  const nowIso = record.timestamp || new Date().toISOString();
  const ts = Number.isFinite(Date.parse(nowIso)) ? Date.parse(nowIso) : Date.now();
  const subId = sanitizeSubId(record.id);
  const probCode = VALID_PROBLEM_CODES.has(record.probCode) ? record.probCode : 'CHIA3';
  const examId = /^De_0[1-5]$/.test(String(record.examId || '')) ? record.examId : 'De_01';
  const maxPoints = Math.min(7, Math.max(0, Number(record.maxPoints) || 7));
  const earnedPoints = Math.min(maxPoints, Math.max(0, Number(record.earnedPoints) || 0));
  const totalTests = Math.min(20, Math.max(0, Math.round(Number(record.totalTests) || 20)));
  const acTests = Math.min(totalTests, Math.max(0, Math.round(Number(record.acTests) || 0)));
  const verdict = VALID_VERDICTS.has(record.verdict) ? record.verdict : 'RTE';
  const scoreMode = String(record.scoreMode || 'subtask').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32) || 'subtask';

  const safeCode = (String(record.code || '// empty').slice(0, 32768)) || '// empty';
  const safeResult = compactResultJson(record.problem);

  // 1. Public submission metadata -> RTDB (0 Firestore writes!)
  const rtdbSubPayload = {
    uid,
    username: normalizeUsername(userProfile.username) || 'student',
    displayName: String(userProfile.displayName || userProfile.username || 'Thí sinh').slice(0, 50),
    examId,
    probCode,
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
  await set(ref(rtdb, `public/submissions/${subId}`), rtdbSubPayload);
  quotaStats.rtdbOps++;

  // 2. Private source code & 20-test breakdown -> Firestore (strictly owner/admin readable)
  const privPayload = {
    uid,
    probCode,
    code: safeCode,
    resultJson: safeResult,
    createdAt: nowIso,
  };
  await setDoc(doc(db, 'submission_codes', subId), privPayload);
  quotaStats.firestoreWrites++;
  submissionCodeCache.set(subId, privPayload);

  // 3. Monotonic score update on Firestore users/{uid} (ONLY write if score/AC improved!)
  const fresh = userProfileCache.get(uid) || (await fetchUserProfile(uid, false)) || userProfile;
  const bestScores = { ...(fresh.bestScores || {}) };
  const acProblems = { ...(fresh.acProblems || {}) };
  const prevBest = Number(bestScores[probCode] || 0);
  const roundedScore = Number(earnedPoints.toFixed(2));
  const becameHigher = roundedScore > prevBest + 1e-6 || !(probCode in bestScores);
  const becameAc = (verdict === 'AC' || roundedScore >= maxPoints - 1e-6) && acProblems[probCode] !== true;

  if (becameHigher) bestScores[probCode] = Math.max(prevBest, roundedScore);
  if (becameAc) acProblems[probCode] = true;

  if (becameHigher || becameAc) {
    await updateDoc(doc(db, 'users', uid), { bestScores, acProblems });
    quotaStats.firestoreWrites++;
  }

  const updatedProfile = { ...fresh, bestScores, acProblems };
  userProfileCache.set(uid, updatedProfile);

  // 4. Update public leaderboard in RTDB (0 Firestore writes!)
  let totalPoints = 0;
  let solvedCount = 0;
  const cleanScores = {};
  for (const [k, v] of Object.entries(bestScores)) {
    if (VALID_PROBLEM_CODES.has(k)) {
      const n = Math.min(7, Math.max(0, Number(v) || 0));
      cleanScores[k] = Number(n.toFixed(2));
      totalPoints += n;
    }
  }
  for (const [k, v] of Object.entries(acProblems)) {
    if (VALID_PROBLEM_CODES.has(k) && v === true) solvedCount++;
  }
  totalPoints = Math.min(100, Number(totalPoints.toFixed(2)));

  const lbPayload = {
    username: normalizeUsername(fresh.username) || 'student',
    displayName: String(fresh.displayName || fresh.username || 'Thí sinh').slice(0, 50),
    totalPoints,
    solvedCount: Math.min(15, solvedCount),
    updatedAt: Date.now(),
  };
  if (Object.keys(cleanScores).length > 0) lbPayload.scores = cleanScores;

  await set(ref(rtdb, `public/leaderboard/${uid}`), lbPayload);
  quotaStats.rtdbOps++;

  return { subId, updatedProfile };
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

  // Dual-write: Authoritative Firestore config/locks (for Editorial Rules) + RTDB mirror (for 0-read clients)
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
