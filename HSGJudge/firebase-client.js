// ============================================================================
//  Firebase Client Module (Auth + Firestore) for HSG Online Judge
//  - Simple Username + Password UI mapped to <username>@hsgjudge.local
//  - Real-time Lock State (config/locks), Secret Key Unlock via Security Rules
//  - Protected Editorials (editorials/{probCode}), Live Status & Leaderboard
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
  query,
  orderBy,
  limit,
  onSnapshot,
} from 'https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js';

export const firebaseConfig = {
  apiKey: 'AIzaSyDPNcGNj2fMe9qUH_TQKxA11GkCXxo5H5U',
  authDomain: 'hsg-judge-2026-dk.firebaseapp.com',
  projectId: 'hsg-judge-2026-dk',
  storageBucket: 'hsg-judge-2026-dk.firebasestorage.app',
  messagingSenderId: '286151856293',
  appId: '1:286151856293:web:d41da2e8d8a14099fefd4c',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export function normalizeUsername(u) {
  return String(u || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

function toSyntheticEmail(username) {
  return `${normalizeUsername(username)}@hsgjudge.local`;
}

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
  const now = new Date().toISOString();
  const profile = {
    username,
    displayName,
    role: 'student',
    unlockedByKey: false,
    keyAttempt: '',
    acProblems: {},
    bestScores: {},
    createdAt: now,
  };
  await setDoc(doc(db, 'users', cred.user.uid), profile);
  await setDoc(doc(db, 'leaderboard', cred.user.uid), {
    username,
    displayName,
    scores: {},
    totalPoints: 0,
    solvedCount: 0,
    updatedAt: now,
  });
  return { uid: cred.user.uid, ...profile };
}

export async function loginWithUsername(usernameRaw, password) {
  const username = normalizeUsername(usernameRaw);
  if (username.length < 3) throw new Error('Tên đăng nhập không hợp lệ.');
  if (!password) throw new Error('Vui lòng nhập mật khẩu.');
  const cred = await signInWithEmailAndPassword(auth, toSyntheticEmail(username), password);
  return await fetchUserProfile(cred.user.uid);
}

export async function logoutUser() {
  await signOut(auth);
}

export async function fetchUserProfile(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { uid, ...snap.data() };
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback(null);
      return;
    }
    try {
      const prof = await fetchUserProfile(user.uid);
      callback(prof || { uid: user.uid, username: (user.email || '').split('@')[0], displayName: (user.email || '').split('@')[0], role: 'student', unlockedByKey: false, acProblems: {}, bestScores: {} });
    } catch (e) {
      callback({ uid: user.uid, username: (user.email || '').split('@')[0], displayName: (user.email || '').split('@')[0], role: 'student', unlockedByKey: false, acProblems: {}, bestScores: {} });
    }
  });
}

export function subscribeLocks(callback) {
  return onSnapshot(doc(db, 'config', 'locks'), (snap) => {
    if (snap.exists()) callback(snap.data());
    else callback({ globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: {} });
  }, () => {
    callback({ globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: {} });
  });
}

export function subscribeLeaderboard(callback) {
  const q = query(collection(db, 'leaderboard'), orderBy('totalPoints', 'desc'), limit(100));
  return onSnapshot(q, (snap) => {
    const list = [];
    snap.forEach(d => list.push({ uid: d.id, ...d.data() }));
    callback(list);
  }, () => {});
}

export function subscribeSubmissions(callback) {
  const q = query(collection(db, 'submissions'), orderBy('createdAt', 'desc'), limit(120));
  return onSnapshot(q, (snap) => {
    const list = [];
    snap.forEach(d => list.push({ id: d.id, ...d.data() }));
    callback(list);
  }, () => {});
}

export async function unlockAccountWithKey(uid, keyAttempt) {
  const cleanKey = String(keyAttempt || '').trim();
  if (!cleanKey) throw new Error('Vui lòng nhập mã mở khóa.');
  await updateDoc(doc(db, 'users', uid), {
    unlockedByKey: true,
    keyAttempt: cleanKey,
  });
  return await fetchUserProfile(uid);
}

export async function fetchProtectedEditorial(probCode) {
  const snap = await getDoc(doc(db, 'editorials', probCode));
  if (!snap.exists()) throw new Error('Không tìm thấy tài liệu đáp án cho bài ' + probCode);
  return snap.data();
}

export async function recordCloudSubmission(userProfile, record) {
  if (!userProfile || !userProfile.uid) return;
  const uid = userProfile.uid;
  const now = record.timestamp || new Date().toISOString();
  const subId = record.id || ('SUB_' + Date.now().toString(36).toUpperCase());

  // 1. Public submission metadata
  await setDoc(doc(db, 'submissions', subId), {
    uid,
    username: userProfile.username,
    displayName: userProfile.displayName || userProfile.username,
    examId: record.examId,
    probCode: record.probCode,
    verdict: record.verdict,
    earnedPoints: Number(record.earnedPoints) || 0,
    maxPoints: Number(record.maxPoints) || 7,
    acTests: Math.min(20, Math.max(0, Math.round(Number(record.acTests) || 0))),
    totalTests: Math.min(20, Math.max(0, Math.round(Number(record.totalTests) || 20))),
    maxCpuMs: Math.min(120000, Math.max(0, Math.round(Number(record.maxCpuMs) || 0))),
    maxMemMB: Math.min(2048, Math.max(0, Number(record.maxMemMB) || 0)),
    scoreMode: String(record.scoreMode || 'subtask').slice(0, 32),
    createdAt: now,
  });

  // 2. Private source code + test breakdown (owner & admin only)
  const safeResult = JSON.stringify(record.problem || {}).slice(0, 125000);
  await setDoc(doc(db, 'submission_codes', subId), {
    uid,
    probCode: record.probCode,
    code: String(record.code || '// empty').slice(0, 65000),
    resultJson: safeResult,
    createdAt: now,
  });

  // 3. Update user bestScores / acProblems & public leaderboard
  const fresh = (await fetchUserProfile(uid)) || userProfile;
  const bestScores = { ...(fresh.bestScores || {}) };
  const acProblems = { ...(fresh.acProblems || {}) };
  const prevBest = Number(bestScores[record.probCode] || 0);
  const newScore = Math.min(7, Math.max(0, Number(record.earnedPoints) || 0));
  if (newScore >= prevBest) bestScores[record.probCode] = Number(newScore.toFixed(2));
  if (record.verdict === 'AC' || newScore >= Number(record.maxPoints) - 1e-6) {
    acProblems[record.probCode] = true;
  }

  await updateDoc(doc(db, 'users', uid), { bestScores, acProblems });

  let totalPoints = 0;
  let solvedCount = 0;
  for (const [k, v] of Object.entries(bestScores)) totalPoints += Number(v) || 0;
  for (const [k, v] of Object.entries(acProblems)) if (v === true) solvedCount++;
  totalPoints = Math.min(100, Number(totalPoints.toFixed(2)));

  await setDoc(doc(db, 'leaderboard', uid), {
    username: fresh.username,
    displayName: fresh.displayName || fresh.username,
    scores: bestScores,
    totalPoints,
    solvedCount: Math.min(15, solvedCount),
    updatedAt: now,
  });
}

export async function fetchPrivateSubmissionCode(subId) {
  const snap = await getDoc(doc(db, 'submission_codes', subId));
  return snap.exists() ? snap.data() : null;
}

// --------------------- Admin Only Operations ---------------------
export async function adminFetchSecretKey() {
  const snap = await getDoc(doc(db, 'config', 'secrets'));
  return snap.exists() ? snap.data().unlockKey : '';
}

export async function adminSaveLocks(locksObj) {
  await setDoc(doc(db, 'config', 'locks'), {
    globalUnlockAll: !!locksObj.globalUnlockAll,
    autoUnlockOnAC: !!locksObj.autoUnlockOnAC,
    unlockedProblems: locksObj.unlockedProblems || {},
    updatedAt: new Date().toISOString(),
  });
}

export async function adminSaveSecretKey(newKey) {
  await setDoc(doc(db, 'config', 'secrets'), {
    unlockKey: String(newKey || '').trim().slice(0, 128),
    updatedAt: new Date().toISOString(),
  });
}

export async function adminListAllUsers() {
  const snap = await getDocs(collection(db, 'users'));
  const list = [];
  snap.forEach(d => list.push({ uid: d.id, ...d.data() }));
  list.sort((a, b) => (a.role === 'admin' ? -1 : b.role === 'admin' ? 1 : a.username.localeCompare(b.username)));
  return list;
}

export async function adminSetUserUnlock(uid, unlockedBool) {
  await updateDoc(doc(db, 'users', uid), { unlockedByKey: !!unlockedBool });
}
