// ============================================================================
//  HSG·OJ — Multi-Page Online Judge Application (LQDOJ · MarisaOJ · VNOJ Style)
//  - Multi-page hash routing: #/home, #/problems, #/contests, #/problem/:code,
//    #/submissions, #/standings, #/admin
//  - Hybrid Firebase Architecture:
//      * RTDB (0 Firestore reads): live locks, lazy Top-50 leaderboard,
//        paginated submissions (limitToLast(20) + endBefore cursor)
//      * Firestore (strict RBAC + cache): users, protected editorials,
//        private submission_codes, teacher config/secrets
//  - IDE Power Features:
//      * Global Ctrl+S / Cmd+S interception (saves draft locally + toast)
//      * Fullscreen maximize code IDE (Esc to exit, collapsible console)
//      * Independent zoom controls (A- / % / A+) for Problem & Code Editor
//      * Scrollable CodeMirror Submission Modal (Copy / Load / 20-Test Breakdown)
// ============================================================================

import {
  SUBMISSIONS_PAGE_SIZE,
  SUBMISSIONS_MAX_LOADED,
  registerWithUsername,
  loginWithUsername,
  logoutUser,
  subscribeAuth,
  subscribeLocks,
  subscribeLeaderboard,
  subscribeLatestSubmissions,
  fetchOlderSubmissions,
  fetchProblemSubmissions,
  unlockAccountWithKey,
  fetchProtectedEditorial,
  recordCloudSubmission,
  fetchPrivateSubmissionCode,
  adminFetchSecretKey,
  adminSaveLocks,
  adminSaveSecretKey,
  adminListAllUsers,
  adminSetUserUnlock,
  getQuotaStats,
  clearClientCaches,
} from './firebase-client.js';

const STORAGE_CODE_PREFIX = 'hsgoj_code_v2_';
const STORAGE_SERVER_KEY = 'hsgoj_server_url_v2';
const STORAGE_THEME_KEY = 'hsgoj_theme_v2';
const STORAGE_PROB_FONT_KEY = 'hsgoj_prob_font_v2';
const STORAGE_CODE_FONT_KEY = 'hsgoj_code_font_v2';

const DEFAULT_PROB_FONT = 14;
const DEFAULT_CODE_FONT = 14;

function clampNum(v, min, max, fallback) {
  if (v === null || v === undefined || String(v).trim() === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

const state = {
  exams: [],
  problemsMap: new Map(), // code -> { exam, prob, idx }
  user: null,             // Firebase user profile or null
  locks: { globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: {} },
  leaderboard: [],
  subLiveLatest: [],      // RTDB latest 20 submissions
  subOlderPages: [],      // RTDB paginated older submissions
  subHasMore: true,
  subLoadingMore: false,
  problemSubsCache: new Map(), // probCode -> last 20 RTDB submissions
  unsubLeaderboard: null,
  unsubSubmissions: null,
  apiBase: '',
  engineMode: 'checking', // 'local' | 'cloud'
  route: { page: 'home', param: '' },
  cmEditor: null,
  modalCm: null,
  activeProblemTab: 'statement',
  activeConsoleTab: 'verdict',
  lastVerdict: null,
  ideFullscreen: false,
  consoleCollapsed: false,
  probFontSize: clampNum(localStorage.getItem(STORAGE_PROB_FONT_KEY), 11, 24, DEFAULT_PROB_FONT),
  codeFontSize: clampNum(localStorage.getItem(STORAGE_CODE_FONT_KEY), 10, 26, DEFAULT_CODE_FONT),
  modalCodeFontSize: 13.5,
  contestTimer: null, // { examId, endAt, intervalId }
  filters: {
    search: '',
    exam: 'ALL',
    diff: 'ALL',
    status: 'ALL',
    subUser: '',
    subProb: 'ALL',
    subVerdict: 'ALL',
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
  if (isAdmin()) return true;
  if (!state.user) return false;
  if (state.locks.globalUnlockAll) return true;
  if (state.locks.unlockedProblems && state.locks.unlockedProblems[probCode]) return true;
  if (state.user.unlockedByKey) return true;
  if (state.locks.autoUnlockOnAC && state.user.acProblems && state.user.acProblems[probCode]) return true;
  return false;
}

function getUserProblemScore(probCode) {
  if (!state.user || !state.user.bestScores) return null;
  const v = state.user.bestScores[probCode];
  return typeof v === 'number' ? v : null;
}

function isUserProblemAC(probCode) {
  if (!state.user) return false;
  if (state.user.acProblems && state.user.acProblems[probCode]) return true;
  const info = state.problemsMap.get(probCode);
  if (!info) return false;
  const maxP = parseFloat(info.prob.points.replace(',', '.')) || 7;
  const s = getUserProblemScore(probCode);
  return s !== null && s >= maxP - 1e-6;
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

function starterTemplate(code) {
  return `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Local Judge ho tro ca freopen lan cin/cout; Cloud Judge tu dong doc stdin
    // freopen("${code}.INP", "r", stdin);
    // freopen("${code}.OUT", "w", stdout);

    return 0;
}
`;
}

// --------------------- Zoom & Fullscreen Helpers ---------------------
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

function setIdeFullscreen(enabled) {
  state.ideFullscreen = Boolean(enabled);
  document.body.classList.toggle('ide-fullscreen-active', state.ideFullscreen);
  const col = $('ideColumn');
  if (col) col.classList.toggle('ide-fullscreen', state.ideFullscreen);
  const btn = $('btnToggleFullscreen');
  if (btn) {
    btn.textContent = state.ideFullscreen ? '⤡ Thu gọn (Esc)' : '⛶ Phóng to';
    btn.classList.toggle('btn-fullscreen-active', state.ideFullscreen);
  }
  const collapseBtn = $('btnToggleConsole');
  if (collapseBtn) {
    collapseBtn.style.display = state.ideFullscreen ? 'inline-flex' : 'none';
  }
  if (!state.ideFullscreen) {
    state.consoleCollapsed = false;
    const cCard = $('ideConsoleCard');
    if (cCard) cCard.classList.remove('console-collapsed');
  }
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
  if (btn) btn.textContent = state.consoleCollapsed ? '▴ Hiện bảng kết quả' : '▾ Ẩn bảng kết quả';
  if (state.cmEditor) {
    requestAnimationFrame(() => state.cmEditor?.refresh());
  }
}

function saveActiveCodeShortcut() {
  if (state.route.page === 'problem' && state.cmEditor) {
    const code = state.route.param || 'CHIA3';
    localStorage.setItem(STORAGE_CODE_PREFIX + code, state.cmEditor.getValue());
    showToast(`💾 Đã lưu nháp code bài ${code} vào trình duyệt (Ctrl+S)`, 'ok', 2000);
  } else {
    showToast('🔒 Đã chặn Ctrl+S (tránh mở hộp thoại lưu trang Web)', 'info', 1800);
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
  // 1. Leaderboard RTDB listener: ONLY active on Home & Standings!
  const needLeaderboard = page === 'home' || page === 'standings';
  if (needLeaderboard && !state.unsubLeaderboard) {
    state.unsubLeaderboard = subscribeLeaderboard(lb => {
      state.leaderboard = lb;
      if (state.route.page === 'home' || state.route.page === 'standings') {
        renderCurrentPage();
      }
    }, 50);
  } else if (!needLeaderboard && state.unsubLeaderboard) {
    state.unsubLeaderboard();
    state.unsubLeaderboard = null;
  }

  // 2. Submissions RTDB listener (limitToLast(20)): ONLY active on Submissions page!
  const needSubmissions = page === 'submissions';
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
  if (state.cmEditor) state.cmEditor.setOption('theme', cmTheme);
  if (state.modalCm) state.modalCm.setOption('theme', cmTheme);
  document.querySelectorAll('.cm-readonly-host').forEach(el => {
    if (el._cm) el._cm.setOption('theme', cmTheme);
  });
}

function updateEditorialTabBadge(probCode) {
  const edTabBtn = document.querySelector('[data-ptab="editorial"]');
  if (edTabBtn && probCode) {
    const unlocked = isEditorialUnlockedForUser(probCode);
    edTabBtn.textContent = unlocked ? '🔓 Đáp án & Code Subtask' : '🔒 Đáp án (Đang khóa)';
  }
}

function renderAuthHeader() {
  const area = $('authArea');
  $('adminNavLink').style.display = isAdmin() ? 'inline-flex' : 'none';
  if (!state.user) {
    area.innerHTML = `<button type="button" id="btnOpenAuth" data-action="open-auth" class="btn btn-primary btn-sm">Đăng nhập</button>`;
    return;
  }
  const initials = (state.user.username || 'U').slice(0, 2).toUpperCase();
  area.innerHTML = `
    <div class="user-chip">
      <div class="avatar">${escapeHtml(initials)}</div>
      <span style="font-weight:700;font-size:12.5px;color:var(--text-strong);">${escapeHtml(state.user.username)}</span>
      ${isAdmin() ? '<span class="role-pill">ADMIN</span>' : ''}
      <button type="button" id="btnLogout" data-action="logout" class="btn btn-sm" style="padding:2px 8px;font-size:11.5px;">Thoát</button>
    </div>`;
}

// --------------------- Contest Timer ---------------------
function startContestTimer(examId) {
  if (state.contestTimer?.intervalId) clearInterval(state.contestTimer.intervalId);
  const endAt = Date.now() + 180 * 60 * 1000;
  const tick = () => {
    const rem = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
    const h = String(Math.floor(rem / 3600)).padStart(2, '0');
    const m = String(Math.floor((rem % 3600) / 60)).padStart(2, '0');
    const s = String(rem % 60).padStart(2, '0');
    $('contestTimerLabel').textContent = `${examId.replace('_', ' ')} · ${h}:${m}:${s}`;
    if (rem === 0) clearInterval(state.contestTimer.intervalId);
  };
  state.contestTimer = { examId, endAt, intervalId: setInterval(tick, 1000) };
  $('contestTimerPill').classList.add('visible');
  tick();
}

function stopContestTimer() {
  if (state.contestTimer?.intervalId) clearInterval(state.contestTimer.intervalId);
  state.contestTimer = null;
  $('contestTimerPill').classList.remove('visible');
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
  const { page, param } = state.route;

  document.querySelectorAll('#mainNav .nav-link').forEach(a => {
    const r = a.dataset.route;
    const active = r === page || (r === 'problems' && page === 'problem');
    a.classList.toggle('active', active);
  });

  if (page !== 'problem') {
    state.cmEditor = null;
    if (state.ideFullscreen) setIdeFullscreen(false);
  }

  syncRouteSubscriptions(page);

  if (page === 'home') renderHomePage();
  else if (page === 'problems') renderProblemsPage();
  else if (page === 'contests') renderContestsPage();
  else if (page === 'problem') renderProblemDetailPage(param || 'CHIA3');
  else if (page === 'submissions') renderSubmissionsPage();
  else if (page === 'standings') renderStandingsPage();
  else if (page === 'admin') renderAdminPage();
  else renderHomePage();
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
    return `
      <div class="contest-mini-card">
        <div class="contest-top">
          <div>
            <div class="contest-name">Đề luyện thi HSG cấp Tỉnh — Đề số ${ex.num}</div>
            <div class="contest-theme">${cleanBackticks(ex.theme)}</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <span class="badge badge-med mono">${earned.toFixed(1)} / 20đ</span>
            <a href="#/problem/${ex.problems[0].code}" class="btn btn-primary btn-sm">Luyện ngay</a>
          </div>
        </div>
        <div class="prob-pills-row">${pills}</div>
      </div>`;
  }).join('');

  const top5 = state.leaderboard.slice(0, 5);
  const top5Html = top5.length
    ? `<table class="oj-table">
        <thead><tr><th>#</th><th>Thí sinh</th><th class="tc">AC</th><th class="tc">Điểm</th></tr></thead>
        <tbody>${top5.map((u, i) => `
          <tr>
            <td><strong>${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</strong></td>
            <td><strong>${escapeHtml(u.displayName || u.username)}</strong><div style="font-size:11px;color:var(--text-muted);">@${escapeHtml(u.username)}</div></td>
            <td class="tc mono">${u.solvedCount || 0}/15</td>
            <td class="tc mono" style="font-weight:800;color:var(--primary);">${Number(u.totalPoints || 0).toFixed(2)}</td>
          </tr>`).join('')}
        </tbody>
      </table>`
    : `<p style="color:var(--text-muted);font-size:13px;">Chưa có thí sinh nào nộp bài trên bảng xếp hạng. Hãy đăng nhập và nộp bài đầu tiên!</p>`;

  const root = $('appRoot');
  root.innerHTML = `
    <div class="container">
      <div class="hero">
        <div>
          <h1>Hệ thống Luyện Thi &amp; Chấm Bài HSG Tin Học THPT</h1>
          <p>Bộ <strong>5 Đề thi chuẩn cấp Tỉnh (15 bài · 300 bộ test · 20 test/bài)</strong> chia Subtask rõ ràng, không dùng đồ thị — thiết kế chuẩn phong cách LQDOJ · MarisaOJ · VNOJ cho người mới bắt đầu ôn đội tuyển.</p>
          <div class="hero-actions">
            <a href="#/problems" class="btn" style="background:#fff;color:#1d4ed8;border-color:#fff;">Danh sách 15 bài tập</a>
            <a href="#/contests" class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);">Vào phòng thi 180 phút</a>
            ${!state.user ? `<button id="heroLoginBtn" class="btn" style="background:#f59e0b;color:#fff;border-color:#f59e0b;">Đăng nhập / Đăng ký</button>` : ''}
          </div>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">Bộ đề chuẩn</div>
          <div class="stat-value">05 Đề</div>
          <div class="stat-sub">Mỗi đề 3 bài · 180 phút · 20đ</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Ngân hàng bộ test</div>
          <div class="stat-value">300 Tests</div>
          <div class="stat-sub">Chính xác 20 test / bài chia Subtask</div>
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
            <h2 class="card-title">Bộ 5 Đề Thi Nhập Môn HSG THPT</h2>
            <a href="#/contests" class="btn btn-sm btn-soft">Xem tất cả kỳ thi →</a>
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
              <li style="margin-bottom:6px;"><strong><code class="inline">Ctrl + S</code>:</strong> Lưu nhanh nháp code vào trình duyệt (không bật cửa sổ Save Webpage).</li>
              <li style="margin-bottom:6px;"><strong><code class="inline">⛶ Phóng to</code> / <code class="inline">A- A+</code>:</strong> Phóng tối đa khung code toàn màn hình (<code class="inline">Esc</code> để thoát) và chỉnh cỡ chữ Đề / Code độc lập.</li>
              <li style="margin-bottom:6px;"><strong><code class="inline">Ctrl + Enter</code>:</strong> Chạy thử nhanh với Ví dụ / Custom Input.</li>
              <li><strong>Bảo mật Đáp án:</strong> Lưu trên Cloud Firestore bị khóa mặc định 🔒, chỉ mở qua mã Giáo viên hoặc Admin.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>`;

  renderMath(root);
  const heroBtn = $('heroLoginBtn');
  if (heroBtn) heroBtn.addEventListener('click', () => openAuthModal('register'));
}

// ============================================================================
//  PAGE 2: PROBLEMSET (LQDOJ / VNOJ STYLE — PRESERVES SEARCH INPUT FOCUS)
// ============================================================================
function renderProblemsTableBody() {
  const f = state.filters;
  const rows = [];
  for (const ex of state.exams) {
    ex.problems.forEach((p, idx) => {
      const diffKey = p.diffClass === 'diff-easy' ? 'easy' : (p.diffClass === 'diff-med' ? 'med' : 'hard');
      const ac = isUserProblemAC(p.code);
      const sc = getUserProblemScore(p.code);
      if (f.exam !== 'ALL' && ex.id !== f.exam) return;
      if (f.diff !== 'ALL' && diffKey !== f.diff) return;
      if (f.status === 'AC' && !ac) return;
      if (f.status === 'TODO' && ac) return;
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!`${p.code} ${p.name} ${p.coreTopic}`.toLowerCase().includes(q)) return;
      }
      const unlocked = isEditorialUnlockedForUser(p.code);
      const diffText = diffKey === 'easy' ? 'Dễ' : (diffKey === 'med' ? 'Vừa sức' : 'Hơi khó xíu');
      rows.push(`
        <tr>
          <td class="tc">${ac ? '<span class="badge badge-AC">✓ AC</span>' : (sc !== null ? `<span class="badge badge-PARTIAL mono">${sc.toFixed(1)}đ</span>` : '<span style="color:var(--text-muted);">—</span>')}</td>
          <td class="mono"><a href="#/problem/${p.code}" style="font-weight:800;">${p.code}</a></td>
          <td>
            <a href="#/problem/${p.code}" style="font-weight:700;color:var(--text-strong);">${escapeHtml(p.name)}</a>
            <div style="margin-top:3px;"><span class="tag-chip">${cleanBackticks(p.coreTopic)}</span></div>
          </td>
          <td class="tc mono">Đề ${ex.num} · B${idx + 1}</td>
          <td class="tc"><span class="badge badge-${diffKey}">${diffText}</span></td>
          <td class="tc mono">20 tests</td>
          <td class="tc">${unlocked ? '<span class="badge badge-AC">🔓 Đã mở</span>' : '<span class="badge badge-locked">🔒 Khóa</span>'}</td>
          <td class="tc mono"><strong>${p.points}đ</strong></td>
          <td class="tc"><a href="#/problem/${p.code}" class="btn btn-sm btn-soft">Làm bài →</a></td>
        </tr>`);
    });
  }

  const tbody = $('problemsTbody');
  const countEl = $('problemsCount');
  if (countEl) countEl.textContent = `${rows.length} / 15 bài`;
  if (tbody) {
    tbody.innerHTML = rows.length
      ? rows.join('')
      : '<tr><td colspan="9" class="tc" style="padding:24px;color:var(--text-muted);">Không tìm thấy bài tập nào phù hợp.</td></tr>';
    renderMath(tbody);
  }
}

function renderProblemsPage() {
  const f = state.filters;
  const root = $('appRoot');
  root.innerHTML = `
    <div class="container">
      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">Danh sách Bài tập HSG THPT (<span id="problemsCount">15 / 15 bài</span>)</h2>
          <span style="font-size:12.5px;color:var(--text-muted);">Tất cả đều hỗ trợ chấm 20 test Subtask · C++17</span>
        </div>

        <div class="filter-bar">
          <input id="fSearch" class="input" style="flex:1;min-width:200px;" placeholder="Tìm mã bài, tên bài hoặc dạng thuật toán (DP, chặt nhị phân, sàng...)" value="${escapeHtml(f.search)}" />
          <select id="fExam" class="select">
            <option value="ALL">Tất cả 5 Đề</option>
            ${state.exams.map(e => `<option value="${e.id}" ${f.exam === e.id ? 'selected' : ''}>Đề ${e.num}</option>`).join('')}
          </select>
          <select id="fDiff" class="select">
            <option value="ALL">Mọi độ khó</option>
            <option value="easy" ${f.diff === 'easy' ? 'selected' : ''}>Bài 1 — Dễ</option>
            <option value="med" ${f.diff === 'med' ? 'selected' : ''}>Bài 2 — Vừa sức</option>
            <option value="hard" ${f.diff === 'hard' ? 'selected' : ''}>Bài 3 — Hơi khó xíu</option>
          </select>
          <select id="fStatus" class="select">
            <option value="ALL">Mọi trạng thái</option>
            <option value="AC" ${f.status === 'AC' ? 'selected' : ''}>Đã AC</option>
            <option value="TODO" ${f.status === 'TODO' ? 'selected' : ''}>Chưa AC</option>
          </select>
        </div>

        <div style="overflow-x:auto;">
          <table class="oj-table">
            <thead>
              <tr>
                <th class="tc" style="width:76px;">Trạng thái</th>
                <th style="width:110px;">Mã bài</th>
                <th>Tên bài &amp; Kiến thức</th>
                <th class="tc" style="width:95px;">Thuộc đề</th>
                <th class="tc" style="width:105px;">Độ khó</th>
                <th class="tc" style="width:82px;">Bộ test</th>
                <th class="tc" style="width:95px;">Đáp án</th>
                <th class="tc" style="width:68px;">Điểm</th>
                <th class="tc" style="width:100px;">Thao tác</th>
              </tr>
            </thead>
            <tbody id="problemsTbody"></tbody>
          </table>
        </div>
      </div>
    </div>`;

  renderProblemsTableBody();
  $('fSearch').addEventListener('input', e => { state.filters.search = e.target.value; renderProblemsTableBody(); });
  $('fExam').addEventListener('change', e => { state.filters.exam = e.target.value; renderProblemsTableBody(); });
  $('fDiff').addEventListener('change', e => { state.filters.diff = e.target.value; renderProblemsTableBody(); });
  $('fStatus').addEventListener('change', e => { state.filters.status = e.target.value; renderProblemsTableBody(); });
}

// ============================================================================
//  PAGE 3: CONTESTS (5 EXAMS · 180 MINUTES)
// ============================================================================
function renderContestsPage() {
  const cards = state.exams.map(ex => {
    let earned = 0;
    const rows = ex.problems.map((p, idx) => {
      const sc = getUserProblemScore(p.code);
      const ac = isUserProblemAC(p.code);
      if (sc) earned += sc;
      return `
        <tr>
          <td class="tc mono"><strong>Bài ${idx + 1}</strong></td>
          <td class="mono"><a href="#/problem/${p.code}" style="font-weight:700;">${p.code}</a></td>
          <td><a href="#/problem/${p.code}" style="color:var(--text-strong);font-weight:600;">${escapeHtml(p.name)}</a></td>
          <td>${cleanBackticks(p.coreTopic)}</td>
          <td class="tc mono">${p.points}đ</td>
          <td class="tc">${ac ? '<span class="badge badge-AC">✓ AC</span>' : (sc !== null ? `<span class="badge badge-PARTIAL mono">${sc.toFixed(2)}đ</span>` : '—')}</td>
        </tr>`;
    }).join('');

    const pdfExamBtn = state.engineMode === 'local'
      ? `<a class="btn btn-sm" href="${state.apiBase}/api/pdf/${ex.id}/exam" target="_blank">📄 PDF Đề thi</a>`
      : '';

    return `
      <div class="card">
        <div class="card-hdr">
          <div>
            <h2 class="card-title">${escapeHtml(ex.title)}</h2>
            <div style="font-size:12.8px;color:var(--text-muted);margin-top:3px;">${cleanBackticks(ex.theme)} · 180 phút · 60 bộ test · Thang điểm 20,0</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="badge badge-med mono">Điểm của bạn: ${earned.toFixed(2)} / 20.00</span>
            ${pdfExamBtn}
            <button class="btn btn-primary btn-sm" data-start-contest="${ex.id}">⏱ Thi thử bấm giờ 180 phút</button>
          </div>
        </div>
        <p style="margin:0 0 12px 0;font-size:13.5px;">${cleanBackticks(ex.roadmapIntro)}</p>
        <table class="oj-table">
          <thead><tr><th class="tc" style="width:70px;">STT</th><th style="width:120px;">Mã bài</th><th>Tên bài</th><th>Kiến thức trọng tâm</th><th class="tc" style="width:70px;">Điểm</th><th class="tc" style="width:90px;">Kết quả</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }).join('');

  const root = $('appRoot');
  root.innerHTML = `<div class="container">${cards}</div>`;
  renderMath(root);

  root.querySelectorAll('[data-start-contest]').forEach(btn => {
    btn.addEventListener('click', () => {
      const exId = btn.dataset.startContest;
      const ex = state.exams.find(x => x.id === exId);
      startContestTimer(exId);
      if (ex && ex.problems[0]) navigate(`#/problem/${ex.problems[0].code}`);
    });
  });
}

// ============================================================================
//  PAGE 4: PROBLEM DETAIL + FULLSCREEN CODEMIRROR IDE + ZOOM + LOCKED EDITORIAL
// ============================================================================
function renderProblemDetailPage(probCodeRaw) {
  const info = state.problemsMap.get(probCodeRaw) || state.problemsMap.get('CHIA3');
  if (!info) return;
  const { exam, prob, idx } = info;
  const diffKey = prob.diffClass === 'diff-easy' ? 'easy' : (prob.diffClass === 'diff-med' ? 'med' : 'hard');
  const unlocked = isEditorialUnlockedForUser(prob.code);

  const switcher = exam.problems.map((p, i) => `
    <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}">
      Bài ${i + 1}: ${p.code} ${isUserProblemAC(p.code) ? '✓' : ''}
    </a>`).join('');

  const subRows = prob.subtasksTable.map(([s, pct, lim]) =>
    `<tr><td><strong>${s}</strong></td><td>${pct}</td><td>${cleanBackticks(lim)}</td></tr>`
  ).join('');

  const samplesHtml = prob.samples.map((s, si) => `
    <div class="sample-pair">
      <div class="sample-box">
        <div class="sample-box-hdr">
          <span>${prob.code}.INP (VD ${si + 1})</span>
          <span style="display:inline-flex;gap:4px;">
            <button class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-copy-in="${si}">Copy</button>
            <button class="btn btn-sm btn-soft" style="padding:1px 6px;font-size:11px;" data-run-sample="${si}">▶ Chạy thử</button>
          </span>
        </div>
        <pre>${escapeHtml(s.inp)}</pre>
      </div>
      <div class="sample-box">
        <div class="sample-box-hdr">
          <span>${prob.code}.OUT (VD ${si + 1})</span>
          <button class="btn btn-sm" style="padding:1px 6px;font-size:11px;" data-copy-out="${si}">Copy</button>
        </div>
        <pre>${escapeHtml(s.out)}</pre>
      </div>
    </div>`).join('');

  const root = $('appRoot');
  root.innerHTML = `
    <div class="container-wide">
      <div class="prob-nav-strip">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <a href="#/problems" class="btn btn-sm">← Bài tập</a>
          <span style="color:var(--text-muted);font-weight:600;">Đề ${exam.num}</span>
          <div class="prob-switcher">${switcher}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <div class="zoom-ctrl" title="Phóng to / Thu nhỏ chữ đề bài">
            <span class="zoom-ctrl-label">Đề</span>
            <button type="button" id="btnProbZoomOut" class="zoom-btn" title="Thu nhỏ đề bài">A-</button>
            <button type="button" id="btnProbZoomReset" class="zoom-pct" title="Đặt lại cỡ chữ đề 100%">${formatZoomPct(state.probFontSize, DEFAULT_PROB_FONT)}</button>
            <button type="button" id="btnProbZoomIn" class="zoom-btn" title="Phóng to đề bài">A+</button>
          </div>
          ${state.engineMode === 'local' ? `<a class="btn btn-sm" href="${state.apiBase}/api/pdf/${exam.id}/exam" target="_blank">📄 PDF Đề ${exam.num}</a>` : ''}
        </div>
      </div>

      <div class="prob-layout">
        <!-- LEFT COLUMN: PROBLEM / LOCKED EDITORIAL / HISTORY -->
        <section class="problem-card" style="--prob-font-size:${state.probFontSize}px;">
          <h1 style="margin:0 0 8px 0;font-size:20px;color:var(--text-strong);">Bài ${idx + 1}. ${escapeHtml(prob.name)} <span class="mono" style="color:var(--primary);">(${prob.code})</span></h1>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            <span class="badge badge-${diffKey}">${escapeHtml(prob.diffLabel)}</span>
            <span class="tag-chip mono">Điểm: ${prob.points}</span>
            <span class="tag-chip mono">20 tests</span>
            <span class="tag-chip mono">TL: ${prob.timeLimit}</span>
            <span class="tag-chip mono">ML: ${prob.memLimit}</span>
            <span class="tag-chip mono">${prob.code}.INP / .OUT</span>
          </div>

          <div class="sub-tabs">
            <button class="sub-tab ${state.activeProblemTab === 'statement' ? 'active' : ''}" data-ptab="statement">Đề bài</button>
            <button class="sub-tab ${state.activeProblemTab === 'editorial' ? 'active' : ''}" data-ptab="editorial">${unlocked ? '🔓 Đáp án & Code Subtask' : '🔒 Đáp án (Đang khóa)'}</button>
            <button class="sub-tab ${state.activeProblemTab === 'mysubs' ? 'active' : ''}" data-ptab="mysubs">Bài nộp bài này</button>
          </div>

          <div class="problem-zoom-content">
            <div id="ptab-statement" style="display:${state.activeProblemTab === 'statement' ? 'block' : 'none'};">
              ${cleanBackticks(prob.statementHtml)}
              <div class="sec-h">Dữ liệu vào (${prob.code}.INP)</div>
              <ul style="margin:4px 0 8px 0;padding-left:20px;">${cleanBackticks(prob.inputHtml)}</ul>
              <div class="sec-h">Kết quả ra (${prob.code}.OUT)</div>
              <ul style="margin:4px 0 8px 0;padding-left:20px;">${cleanBackticks(prob.outputHtml)}</ul>
              <div class="sec-h">Chia Subtask (Tổng 20 bộ test)</div>
              <table class="oj-table">
                <thead><tr><th style="width:20%;">Subtask</th><th style="width:26%;">Tỷ lệ điểm</th><th>Giới hạn dữ liệu</th></tr></thead>
                <tbody>${subRows}</tbody>
              </table>
              <div class="sec-h">Ví dụ minh họa</div>
              ${samplesHtml}
              ${prob.sampleNoteHtml ? `<div class="callout"><div class="callout-title">Giải thích ví dụ</div>${cleanBackticks(prob.sampleNoteHtml)}</div>` : ''}
            </div>

            <div id="ptab-editorial" style="display:${state.activeProblemTab === 'editorial' ? 'block' : 'none'};"></div>
          </div>

          <div id="ptab-mysubs" style="display:${state.activeProblemTab === 'mysubs' ? 'block' : 'none'};"></div>
        </section>

        <!-- RIGHT COLUMN: CODEMIRROR C++17 EDITOR + JUDGE RESULTS -->
        <section id="ideColumn" class="ide-column${state.ideFullscreen ? ' ide-fullscreen' : ''}">
          <div class="ide-card ide-editor-card">
            <div class="ide-toolbar">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge badge-med mono">C++17 · ${prob.code}</span>
                <select id="scoreModeSel" class="select" style="padding:4px 8px;font-size:12px;">
                  <option value="subtask">Chấm Subtask OI</option>
                  <option value="test">Tỷ lệ từng test</option>
                </select>
                <label style="font-size:12px;color:var(--text-muted);display:inline-flex;align-items:center;gap:4px;cursor:pointer;" title="Bắt buộc đọc ghi file .INP/.OUT khi chấm Local">
                  <input id="strictFileIoChk" type="checkbox" /> Strict File I/O
                </label>
                <div class="zoom-ctrl" title="Phóng to / Thu nhỏ cỡ chữ Code">
                  <span class="zoom-ctrl-label">Code</span>
                  <button type="button" id="btnCodeZoomOut" class="zoom-btn" title="Thu nhỏ cỡ chữ code">A-</button>
                  <button type="button" id="btnCodeZoomReset" class="zoom-pct" title="Đặt lại cỡ chữ code 100%">${formatZoomPct(state.codeFontSize, DEFAULT_CODE_FONT)}</button>
                  <button type="button" id="btnCodeZoomIn" class="zoom-btn" title="Phóng to cỡ chữ code">A+</button>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <button type="button" id="btnToggleFullscreen" class="btn btn-sm ${state.ideFullscreen ? 'btn-fullscreen-active' : ''}" title="Phóng to tối đa màn hình code (Esc để thoát)">
                  ${state.ideFullscreen ? '⤡ Thu gọn (Esc)' : '⛶ Phóng to'}
                </button>
                <button type="button" id="btnInsertTpl" class="btn btn-sm">Khung mẫu</button>
                <label class="btn btn-sm" style="cursor:pointer;">
                  Tải .cpp
                  <input id="uploadCppFile" type="file" accept=".cpp,.cc,.cxx,.txt" hidden />
                </label>
                <button type="button" id="btnRunCode" class="btn btn-sm btn-success">▶ Chạy thử</button>
                <button type="button" id="btnSubmitCode" class="btn btn-sm btn-primary">🚀 Nộp bài (20 tests)</button>
              </div>
            </div>
            <div id="codeEditorHost" style="--code-font-size:${state.codeFontSize}px;"></div>
          </div>

          <div id="ideConsoleCard" class="ide-card ide-console-card${state.consoleCollapsed ? ' console-collapsed' : ''}" style="padding:12px 15px;">
            <div class="console-hdr-row" style="border-bottom:1px solid var(--border);margin-bottom:10px;padding-bottom:8px;">
              <div class="sub-tabs" style="margin:0;padding:0;border:none;">
                <button class="sub-tab ${state.activeConsoleTab === 'verdict' ? 'active' : ''}" data-ctab="verdict">Kết quả chấm 20 Test &amp; Subtask</button>
                <button class="sub-tab ${state.activeConsoleTab === 'custom' ? 'active' : ''}" data-ctab="custom">Chạy thử Ví dụ / Custom Input</button>
              </div>
              <button type="button" id="btnToggleConsole" class="btn btn-sm" style="display:${state.ideFullscreen ? 'inline-flex' : 'none'};">
                ${state.consoleCollapsed ? '▴ Hiện bảng kết quả' : '▾ Ẩn bảng kết quả'}
              </button>
            </div>

            <div class="console-body-wrap">
              <div id="ctab-verdict" style="display:${state.activeConsoleTab === 'verdict' ? 'block' : 'none'};">
                <div style="text-align:center;color:var(--text-muted);padding:16px 8px;">
                  Dán mã nguồn C++17 (tô màu cú pháp tự động · <code class="inline">Ctrl+S</code> lưu nháp cục bộ) rồi bấm <strong>🚀 Nộp bài (20 tests)</strong>!
                </div>
              </div>

              <div id="ctab-custom" style="display:${state.activeConsoleTab === 'custom' ? 'block' : 'none'};">
                <div class="io-grid">
                  <div class="io-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="font-size:12px;color:var(--text-muted);">INPUT CHẠY THỬ</strong>
                      <span style="display:inline-flex;gap:4px;">
                        <button class="btn btn-sm" style="padding:1px 7px;font-size:11px;" id="btnSample0">VD 1</button>
                        ${prob.samples.length > 1 ? `<button class="btn btn-sm" style="padding:1px 7px;font-size:11px;" id="btnSample1">VD 2</button>` : ''}
                      </span>
                    </div>
                    <textarea id="customInTa" spellcheck="false">${escapeHtml(prob.samples[0]?.inp || '')}</textarea>
                  </div>
                  <div class="io-box">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="font-size:12px;color:var(--text-muted);">OUTPUT CHƯƠNG TRÌNH</strong>
                      <span id="runTimeBadge" class="mono" style="font-size:11.5px;color:var(--primary);"></span>
                    </div>
                    <pre id="customOutPre">Nhấn "▶ Chạy thử" (hoặc Ctrl+Enter) để kiểm tra kết quả...</pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>`;

  renderMath($('ptab-statement'));

  // Mount CodeMirror 5 C++17 Editor with Syntax Highlighting & Ctrl+S interception!
  const savedCode = localStorage.getItem(STORAGE_CODE_PREFIX + prob.code);
  const initialCode = savedCode !== null ? savedCode : starterTemplate(prob.code);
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
      'Ctrl-S': () => saveActiveCodeShortcut(),
      'Cmd-S': () => saveActiveCodeShortcut(),
      'Tab': (cm) => cm.replaceSelection('    ', 'end'),
    },
  });
  state.cmEditor.on('change', () => {
    localStorage.setItem(STORAGE_CODE_PREFIX + prob.code, state.cmEditor.getValue());
  });

  // Bind Zoom & Fullscreen Controls
  $('btnProbZoomOut').addEventListener('click', () => applyProblemFontSize(state.probFontSize - 1));
  $('btnProbZoomIn').addEventListener('click', () => applyProblemFontSize(state.probFontSize + 1));
  $('btnProbZoomReset').addEventListener('click', () => applyProblemFontSize(DEFAULT_PROB_FONT));

  $('btnCodeZoomOut').addEventListener('click', () => applyCodeFontSize(state.codeFontSize - 1));
  $('btnCodeZoomIn').addEventListener('click', () => applyCodeFontSize(state.codeFontSize + 1));
  $('btnCodeZoomReset').addEventListener('click', () => applyCodeFontSize(DEFAULT_CODE_FONT));

  $('btnToggleFullscreen').addEventListener('click', () => setIdeFullscreen(!state.ideFullscreen));
  $('btnToggleConsole').addEventListener('click', () => setConsoleCollapsed(!state.consoleCollapsed));

  // Bind problem tabs
  root.querySelectorAll('[data-ptab]').forEach(b => {
    b.addEventListener('click', () => {
      state.activeProblemTab = b.dataset.ptab;
      root.querySelectorAll('[data-ptab]').forEach(x => x.classList.toggle('active', x === b));
      $('ptab-statement').style.display = state.activeProblemTab === 'statement' ? 'block' : 'none';
      $('ptab-editorial').style.display = state.activeProblemTab === 'editorial' ? 'block' : 'none';
      $('ptab-mysubs').style.display = state.activeProblemTab === 'mysubs' ? 'block' : 'none';
      if (state.activeProblemTab === 'editorial') renderEditorialTab(prob);
      if (state.activeProblemTab === 'mysubs') renderProblemSubsTab(prob);
    });
  });

  // Bind console tabs
  root.querySelectorAll('[data-ctab]').forEach(b => {
    b.addEventListener('click', () => {
      if (state.consoleCollapsed) setConsoleCollapsed(false);
      switchConsoleTab(b.dataset.ctab);
    });
  });

  // Bind sample buttons
  root.querySelectorAll('[data-copy-in]').forEach(btn => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(prob.samples[Number(btn.dataset.copyIn)].inp);
      showToast('📋 Đã sao chép Input ví dụ', 'ok', 1500);
    });
  });
  root.querySelectorAll('[data-copy-out]').forEach(btn => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(prob.samples[Number(btn.dataset.copyOut)].out);
      showToast('📋 Đã sao chép Output ví dụ', 'ok', 1500);
    });
  });
  root.querySelectorAll('[data-run-sample]').forEach(btn => {
    btn.addEventListener('click', () => {
      $('customInTa').value = prob.samples[Number(btn.dataset.runSample)].inp;
      if (state.consoleCollapsed) setConsoleCollapsed(false);
      switchConsoleTab('custom');
      handleRunSample(prob);
    });
  });

  $('btnSample0').addEventListener('click', () => { $('customInTa').value = prob.samples[0].inp; });
  if ($('btnSample1')) $('btnSample1').addEventListener('click', () => { $('customInTa').value = prob.samples[1].inp; });

  $('btnInsertTpl').addEventListener('click', () => state.cmEditor.setValue(starterTemplate(prob.code)));
  $('uploadCppFile').addEventListener('change', async e => {
    const f = e.target.files?.[0];
    if (!f) return;
    state.cmEditor.setValue(await f.text());
    e.target.value = '';
  });
  $('btnRunCode').addEventListener('click', () => handleRunSample(prob));
  $('btnSubmitCode').addEventListener('click', () => handleSubmit20Tests(exam, prob));

  if (state.activeProblemTab === 'editorial') renderEditorialTab(prob);
  if (state.activeProblemTab === 'mysubs') renderProblemSubsTab(prob);
  if (state.lastVerdict && state.lastVerdict.probCode === prob.code) renderVerdictUI(state.lastVerdict);
  if (state.ideFullscreen) setIdeFullscreen(true);
}

function switchConsoleTab(tab) {
  state.activeConsoleTab = tab;
  document.querySelectorAll('[data-ctab]').forEach(b => b.classList.toggle('active', b.dataset.ctab === tab));
  if ($('ctab-verdict')) $('ctab-verdict').style.display = tab === 'verdict' ? 'block' : 'none';
  if ($('ctab-custom')) $('ctab-custom').style.display = tab === 'custom' ? 'block' : 'none';
}

// --------------------- Locked / Unlocked Editorial (Firestore + sessionStorage Cache) ---------------------
async function renderEditorialTab(prob) {
  const host = $('ptab-editorial');
  if (!host) return;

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
    const solsHtml = (ed.subtaskSolutions || []).map((s, si) => {
      const lineCnt = String(s.code || '').split('\n').length;
      const tallCls = lineCnt > 32 ? ' cm-tall' : '';
      return `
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
          <div class="cm-readonly-wrap cm-editorial-snippet${tallCls}"><div class="cm-readonly-host" data-ed-code="${si}"></div></div>
        </div>`;
    }).join('');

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
      const cm = window.CodeMirror(el, {
        value: ed.subtaskSolutions[si].code,
        mode: 'text/x-c++src',
        theme: isDark ? 'dracula' : 'eclipse',
        readOnly: true,
        lineNumbers: true,
      });
      el._cm = cm;
      setTimeout(() => cm.refresh(), 40);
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
  host.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:18px;">Đang tải tối đa 20 bài nộp gần nhất từ Firebase RTDB...</p>`;

  try {
    let list = !forceRefresh ? state.problemSubsCache.get(prob.code) : null;
    if (!list) {
      list = await fetchProblemSubmissions(prob.code, SUBMISSIONS_PAGE_SIZE);
      state.problemSubsCache.set(prob.code, list);
    }
    if (!list.length) {
      host.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:20px;">Chưa có bài nộp nào cho bài ${prob.code}.</p>`;
      return;
    }
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <span style="font-size:12px;color:var(--text-muted);">Hiển thị ${list.length} lượt gần nhất (RTDB · 0 Firestore reads)</span>
        <button type="button" id="btnRefreshProbSubs" class="btn btn-sm">↻ Tải lại</button>
      </div>
      <table class="oj-table">
        <thead><tr><th>Thí sinh</th><th class="tc">Kết quả</th><th class="tc">Điểm</th><th class="tc">Tests</th><th class="tc">Code</th></tr></thead>
        <tbody>${list.map(s => {
          const canView = isAdmin() || (state.user && s.uid === state.user.uid);
          return `
            <tr>
              <td><strong>${escapeHtml(s.username)}</strong><div style="font-size:11px;color:var(--text-muted);">${new Date(s.createdAt).toLocaleString('vi-VN')}</div></td>
              <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
              <td class="tc mono"><strong>${Number(s.earnedPoints).toFixed(2)}/${Number(s.maxPoints).toFixed(2)}</strong></td>
              <td class="tc mono">${s.acTests}/${s.totalTests}</td>
              <td class="tc">${canView ? `<button type="button" class="btn btn-sm btn-soft" data-open-prob-sub="${escapeHtml(s.id)}">Xem</button>` : '—'}</td>
            </tr>`;
        }).join('')}
        </tbody>
      </table>`;

    $('btnRefreshProbSubs')?.addEventListener('click', () => renderProblemSubsTab(prob, true));
    host.querySelectorAll('[data-open-prob-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        const subMeta = list.find(x => x.id === btn.dataset.openProbSub);
        if (subMeta) openSubmissionDetailModal(subMeta);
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

async function runGodboltCpp17(code, stdinText) {
  const res = await fetch('https://godbolt.org/api/compiler/g142/compile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      source: stripFreopen(code),
      options: {
        userArguments: '-std=c++17 -O2',
        compilerOptions: { executorRequest: true },
        filters: { execute: true },
        executeParameters: { args: '', stdin: stdinText || '' },
      },
    }),
  });
  if (!res.ok) throw new Error('Cloud GCC API trả về HTTP ' + res.status);
  const d = await res.json();
  if (d.buildResult && d.buildResult.code !== 0) {
    const errText = [...(d.buildResult.stderr || []), ...(d.buildResult.stdout || [])].map(x => x.text).join('\n');
    return { status: 'CE', compileLog: errText || 'Lỗi biên dịch C++17', output: '', timeMs: 0 };
  }
  if (d.timedOut) {
    return { status: 'TLE', detail: 'Vượt quá giới hạn thời gian Cloud', output: '', timeMs: d.execTime || 1000 };
  }
  const stdout = (d.stdout || []).map(x => x.text).join('\n');
  const stderr = (d.stderr || []).map(x => x.text).join('\n');
  if (d.code !== 0) {
    return { status: 'RTE', detail: `Exit code ${d.code}`, output: stdout, stderr, timeMs: d.execTime || 0 };
  }
  return { status: 'OK', detail: '', output: stdout, stderr, timeMs: d.execTime || 0 };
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

async function handleRunSample(prob) {
  const code = state.cmEditor?.getValue() || '';
  const customInput = $('customInTa')?.value || '';
  if (!code.trim()) return;

  if (state.consoleCollapsed) setConsoleCollapsed(false);
  switchConsoleTab('custom');
  $('btnRunCode').disabled = true;
  $('runTimeBadge').textContent = 'Đang chạy...';
  $('customOutPre').textContent = 'Đang biên dịch & thực thi C++17...';

  try {
    let r;
    if (state.engineMode === 'local') {
      const res = await fetch(`${state.apiBase}/api/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ probCode: prob.code, code, customInput }),
      });
      r = await res.json();
    } else {
      r = await runGodboltCpp17(code, customInput);
    }

    if (r.status === 'CE') {
      $('runTimeBadge').textContent = 'CE';
      $('customOutPre').textContent = r.compileLog || 'Lỗi biên dịch';
    } else {
      $('runTimeBadge').textContent = `${r.status} · ${r.timeMs} ms`;
      let txt = r.output || '(Không có dữ liệu xuất ra)';
      if (r.detail) txt = `[${r.status}] ${r.detail}\n\n` + txt;
      if (r.stderr) txt += `\n\n--- stderr ---\n${r.stderr}`;
      $('customOutPre').textContent = txt;
    }
  } catch (err) {
    $('runTimeBadge').textContent = 'Lỗi';
    $('customOutPre').textContent = err.message;
  } finally {
    $('btnRunCode').disabled = false;
  }
}

async function handleSubmit20Tests(exam, prob) {
  const code = state.cmEditor?.getValue() || '';
  if (!code.trim()) return;
  const scoreMode = $('scoreModeSel').value;
  const strictFileIO = $('strictFileIoChk').checked;
  const studentName = state.user ? state.user.username : 'Khach';

  if (state.consoleCollapsed) setConsoleCollapsed(false);
  switchConsoleTab('verdict');
  const btn = $('btnSubmitCode');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Đang chấm 20 tests...';
  $('ctab-verdict').innerHTML = `
    <div style="text-align:center;padding:20px;">
      <div style="font-weight:700;color:var(--primary);margin-bottom:8px;" id="judgeProgressText">
        Đang biên dịch C++17 và chấm 20 bộ test Subtask cho bài ${prob.code}...
      </div>
      <div class="progress-bar" style="max-width:360px;margin:0 auto;height:8px;">
        <div id="judgeProgressFill" class="progress-fill" style="width:12%;background:var(--primary);"></div>
      </div>
    </div>`;

  try {
    let record;
    if (state.engineMode === 'local') {
      const res = await fetch(`${state.apiBase}/api/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: exam.id, probCode: prob.code, studentName, code, scoreMode, strictFileIO }),
      });
      record = await res.json();
      if (!res.ok) throw new Error(record.error || 'Lỗi chấm bài Local');
    } else {
      const suiteRes = await fetch(`./data/cloud_tests/${prob.code}.json`);
      const suite = await suiteRes.json();
      const results = new Array(suite.tests.length);
      let done = 0;
      let ceLog = '';

      const firstRun = await runGodboltCpp17(code, suite.tests[0].inp);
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
        if ($('judgeProgressText')) $('judgeProgressText').textContent = `Đang chấm Cloud C++17: ${done} / ${suite.tests.length} tests...`;
        if ($('judgeProgressFill')) $('judgeProgressFill').style.width = `${Math.round((done / suite.tests.length) * 100)}%`;

        let nextIdx = 1;
        const worker = async () => {
          while (nextIdx < suite.tests.length) {
            const idx = nextIdx++;
            const t = suite.tests[idx];
            const r = await runGodboltCpp17(code, t.inp);
            results[idx] = evalOne(t, r);
            done++;
            if ($('judgeProgressText')) $('judgeProgressText').textContent = `Đang chấm Cloud C++17: ${done} / ${suite.tests.length} tests...`;
            if ($('judgeProgressFill')) $('judgeProgressFill').style.width = `${Math.round((done / suite.tests.length) * 100)}%`;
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
          stPts = scoreMode === 'test'
            ? Number((sd.points * (stAc / stTests.length)).toFixed(2))
            : (stAc === stTests.length ? sd.points : 0);
        }
        earnedTotal += stPts;
        return { name: sd.name, maxPoints: sd.points, earnedPoints: stPts, acCount: stAc, totalCount: stTests.length, tests: stTests };
      });

      let overall = ceLog ? 'CE' : 'AC';
      if (!ceLog) {
        for (const p of ['RTE', 'MLE', 'TLE', 'WA', 'NO_OUT']) {
          if (foundNonAc.has(p)) { overall = p; break; }
        }
      }

      record = {
        id: generateSubId(),
        timestamp: new Date().toISOString(),
        studentName,
        examId: exam.id,
        probCode: prob.code,
        scoreMode,
        earnedPoints: Number(earnedTotal.toFixed(2)),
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
          earnedPoints: Number(earnedTotal.toFixed(2)),
          maxPoints: suite.maxPoints,
          compileLog: ceLog,
          subtasks: subtaskResults,
        },
      };
    }

    state.lastVerdict = record;
    renderVerdictUI(record);
    btn.disabled = false;
    btn.innerHTML = '🚀 Nộp bài (20 tests)';

    // Sync submission + score to Hybrid Firebase (RTDB + Firestore)
    if (state.user) {
      recordCloudSubmission(state.user, record)
        .then(res => {
          if (res && res.updatedProfile) {
            state.user = res.updatedProfile;
            updateEditorialTabBadge(prob.code);
          }
          state.problemSubsCache.delete(prob.code);
          if (state.route.page === 'problem' && state.activeProblemTab === 'mysubs') {
            renderProblemSubsTab(prob, true);
          }
          showToast(`☁ Đã lưu bài nộp ${res?.subId || record.id} lên Firebase`, 'ok', 2200);
        })
        .catch(fbErr => {
          console.warn('Firebase sync note:', fbErr.message);
          showToast('⚠ Đã chấm xong nhưng lỗi đồng bộ Firebase: ' + fbErr.message, 'warn', 3500);
        });
    }
  } catch (err) {
    $('ctab-verdict').innerHTML = `<div class="ce-box">Lỗi khi chấm bài: ${escapeHtml(err.message)}</div>`;
    btn.disabled = false;
    btn.innerHTML = '🚀 Nộp bài (20 tests)';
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
    return summary + `<div style="font-weight:700;color:var(--danger);margin-bottom:6px;">Lỗi biên dịch C++17:</div><pre class="ce-box">${escapeHtml(pr.compileLog || 'Compilation Error')}</pre>`;
  }

  const subtasks = Array.isArray(pr.subtasks) ? pr.subtasks : [];
  if (!subtasks.length) {
    return summary + `<p style="color:var(--text-muted);">Không có bảng chi tiết Subtask.</p>`;
  }

  const cards = subtasks.map(sr => {
    const pass = sr.acCount === sr.totalCount && sr.totalCount > 0;
    const pct = sr.totalCount ? Math.round((sr.acCount / sr.totalCount) * 100) : 0;
    return `
      <div class="subtask-card ${pass ? 'pass' : 'fail'}">
        <div class="subtask-top">
          <span>${escapeHtml(sr.name)}</span>
          <span style="color:${pass ? 'var(--success)' : 'var(--danger)'};">${Number(sr.earnedPoints).toFixed(2)}/${Number(sr.maxPoints).toFixed(2)}</span>
        </div>
        <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${sr.acCount}/${sr.totalCount} test AC</div>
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

function renderVerdictUI(rec) {
  const host = $('ctab-verdict');
  if (!host) return;
  host.innerHTML = buildVerdictBreakdownHtml(rec.problem, rec);
}

// ============================================================================
//  FIXED SCROLLABLE SUBMISSION CODE MODAL (COPY · LOAD · ZOOM · 20-TEST TAB)
// ============================================================================
async function openSubmissionDetailModal(subMeta) {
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

    $('subDetailBody').innerHTML = `
      <div class="sub-modal-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-${subMeta.verdict}">${subMeta.verdict}</span>
          <span class="mono" style="font-weight:800;color:var(--text-strong);">${escapeHtml(probCode)}</span>
          <span class="tag-chip mono">${Number(subMeta.earnedPoints).toFixed(2)}/${Number(subMeta.maxPoints).toFixed(2)}đ</span>
          <span class="tag-chip mono">${subMeta.acTests}/${subMeta.totalTests} AC · ${subMeta.maxCpuMs}ms</span>
          <span class="tag-chip mono">${lineCount} dòng</span>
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
      </div>

      <div id="mtab-code">
        <div class="cm-readonly-wrap cm-modal-scroll" id="subCodeCmWrap" style="--modal-code-font-size:${state.modalCodeFontSize}px;">
          <div id="subCodeCmHost"></div>
        </div>
      </div>

      <div id="mtab-tests" style="display:none;overflow-y:auto;">
        ${buildVerdictBreakdownHtml(parsedResult, null)}
      </div>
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

    // Crucial: force CodeMirror to recalculate scrollbars after modal enters layout!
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
        if (mode === 'code') requestAnimationFrame(() => cm.refresh());
      });
    });
  } catch (e) {
    $('subDetailBody').innerHTML = `<p class="err-text">Không thể xem mã nguồn: ${escapeHtml(e.message)}</p>`;
  }
}

// ============================================================================
//  PAGE 5: SUBMISSIONS (RTDB PAGINATED FEED — limitToLast(20) + Load More)
// ============================================================================
function renderSubmissionsTable() {
  const tbody = $('submissionsTbody');
  if (!tbody) return;
  const f = state.filters;
  const allLoaded = getMergedSubmissions();
  const list = allLoaded.filter(s => {
    if (f.subProb !== 'ALL' && s.probCode !== f.subProb) return false;
    if (f.subVerdict !== 'ALL' && s.verdict !== f.subVerdict) return false;
    if (f.subUser && !`${s.username} ${s.displayName}`.toLowerCase().includes(f.subUser.toLowerCase())) return false;
    return true;
  });

  const rows = list.map(s => {
    const canViewCode = isAdmin() || (state.user && s.uid === state.user.uid);
    return `
      <tr>
        <td class="mono" style="font-size:12px;">${escapeHtml(s.id)}</td>
        <td><strong>${escapeHtml(s.displayName || s.username)}</strong> <span style="font-size:11.5px;color:var(--text-muted);">@${escapeHtml(s.username)}</span></td>
        <td class="mono"><a href="#/problem/${s.probCode}" style="font-weight:700;">${s.probCode}</a> <span style="font-size:11.5px;color:var(--text-muted);">(${s.examId})</span></td>
        <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
        <td class="tc mono"><strong>${Number(s.earnedPoints).toFixed(2)} / ${Number(s.maxPoints).toFixed(2)}</strong></td>
        <td class="tc mono">${s.acTests}/${s.totalTests}</td>
        <td class="tc mono">${s.maxCpuMs} ms</td>
        <td style="font-size:12px;color:var(--text-muted);">${new Date(s.createdAt).toLocaleString('vi-VN')}</td>
        <td class="tc">${canViewCode ? `<button type="button" class="btn btn-sm btn-soft" data-open-sub="${escapeHtml(s.id)}">Xem code</button>` : '<span style="font-size:11.5px;color:var(--text-muted);">Riêng tư</span>'}</td>
      </tr>`;
  }).join('');

  tbody.innerHTML = rows || '<tr><td colspan="9" class="tc" style="padding:24px;color:var(--text-muted);">Chưa có bài nộp nào phù hợp bộ lọc.</td></tr>';

  const statusEl = $('subPaginationInfo');
  const loadMoreBtn = $('btnLoadMoreSubs');
  if (statusEl) {
    statusEl.textContent = `Hiển thị ${list.length} / ${allLoaded.length} lượt đã tải (giới hạn mỗi trang ${SUBMISSIONS_PAGE_SIZE} lượt · tối đa ${SUBMISSIONS_MAX_LOADED})`;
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
    if (items.length > 0) {
      state.subOlderPages = [...state.subOlderPages, ...items];
    }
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
            <h2 class="card-title">Lịch sử Bài nộp Trực tuyến</h2>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Mã nguồn chỉ hiển thị cho chính chủ hoặc Admin (bảo vệ bằng Firestore Rules)</div>
          </div>
          <span class="quota-pill">⚡ RTDB · ${SUBMISSIONS_PAGE_SIZE} lượt/trang · 0 Firestore reads</span>
        </div>

        <div class="filter-bar">
          <input id="fSubUser" class="input" placeholder="Lọc theo tên / username..." value="${escapeHtml(f.subUser)}" />
          <select id="fSubProb" class="select">
            <option value="ALL">Tất cả 15 bài</option>
            ${Array.from(state.problemsMap.keys()).map(c => `<option value="${c}" ${f.subProb === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <select id="fSubVerd" class="select">
            <option value="ALL">Mọi kết quả</option>
            ${['AC','WA','TLE','RTE','CE','MLE'].map(v => `<option value="${v}" ${f.subVerdict === v ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>

        <div style="overflow-x:auto;">
          <table class="oj-table">
            <thead><tr><th>Mã</th><th>Thí sinh</th><th>Bài</th><th class="tc">Kết quả</th><th class="tc">Điểm</th><th class="tc">Test AC</th><th class="tc">CPU</th><th>Thời điểm</th><th class="tc">Mã nguồn</th></tr></thead>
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
  $('fSubProb').addEventListener('change', e => { state.filters.subProb = e.target.value; renderSubmissionsTable(); });
  $('fSubVerd').addEventListener('change', e => { state.filters.subVerdict = e.target.value; renderSubmissionsTable(); });
  $('btnLoadMoreSubs').addEventListener('click', handleLoadOlderSubmissions);
}

// ============================================================================
//  PAGE 6: STANDINGS / LEADERBOARD (LAZY RTDB TOP-50)
// ============================================================================
function renderStandingsPage() {
  const filter = state.filters.lbExam;
  const targetExams = filter === 'ALL' ? state.exams : state.exams.filter(e => e.id === filter);
  const probs = targetExams.flatMap(e => e.problems.map(p => ({ code: p.code, max: parseFloat(p.points.replace(',', '.')) || 7 })));

  const ranked = state.leaderboard.map(u => {
    const scores = u.scores || {};
    let total = 0;
    for (const p of probs) total += Number(scores[p.code] || 0);
    return { ...u, filteredTotal: total };
  }).sort((a, b) => b.filteredTotal - a.filteredTotal || String(a.username || '').localeCompare(String(b.username || '')));

  const maxTotal = probs.reduce((a, b) => a + b.max, 0);
  const colsHtml = filter === 'ALL'
    ? state.exams.map(e => `<th class="tc">Đề ${e.num} (/20)</th>`).join('')
    : probs.map(p => `<th class="tc">${p.code} (/${p.max})</th>`).join('');

  const rowsHtml = ranked.map((u, idx) => {
    const cells = filter === 'ALL'
      ? state.exams.map(e => {
          const sum = e.problems.reduce((s, p) => s + Number((u.scores || {})[p.code] || 0), 0);
          return `<td class="tc mono" style="font-weight:${sum >= 20 ? '800;color:var(--success)' : '600'};">${sum.toFixed(2)}</td>`;
        }).join('')
      : probs.map(p => {
          const v = Number((u.scores || {})[p.code] || 0);
          const color = v >= p.max - 1e-6 ? 'var(--success)' : (v > 0 ? 'var(--warn)' : 'var(--text-muted)');
          return `<td class="tc mono" style="font-weight:700;color:${color};">${v.toFixed(2)}</td>`;
        }).join('');
    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
    return `
      <tr>
        <td class="tc"><strong>${medal}</strong></td>
        <td><strong>${escapeHtml(u.displayName || u.username)}</strong> <span style="font-size:11.5px;color:var(--text-muted);">@${escapeHtml(u.username)}</span></td>
        ${cells}
        <td class="tc mono" style="font-weight:800;font-size:15px;color:var(--primary);">${u.filteredTotal.toFixed(2)} / ${maxTotal.toFixed(0)}</td>
      </tr>`;
  }).join('');

  $('appRoot').innerHTML = `
    <div class="container">
      <div class="card">
        <div class="card-hdr">
          <div>
            <h2 class="card-title">Bảng Xếp Hạng Trực Tuyến (Top 50)</h2>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Đồng bộ thời gian thực qua Firebase RTDB (0 Firestore reads)</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select id="lbFilterSel" class="select">
              <option value="ALL" ${filter === 'ALL' ? 'selected' : ''}>Tổng hợp 5 Đề (100 điểm)</option>
              ${state.exams.map(e => `<option value="${e.id}" ${filter === e.id ? 'selected' : ''}>Đề ${e.num} (20 điểm)</option>`).join('')}
            </select>
            <button id="btnExportStandingsCsv" class="btn btn-sm btn-soft">Xuất Excel (CSV)</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table class="oj-table">
            <thead><tr><th class="tc" style="width:65px;">Hạng</th><th>Thí sinh</th>${colsHtml}<th class="tc">Tổng điểm</th></tr></thead>
            <tbody>${rowsHtml || '<tr><td colspan="8" class="tc" style="padding:24px;color:var(--text-muted);">Chưa có dữ liệu xếp hạng.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    </div>`;

  $('lbFilterSel').addEventListener('change', e => { state.filters.lbExam = e.target.value; renderStandingsPage(); });
  $('btnExportStandingsCsv').addEventListener('click', () => {
    const hdr = ['Hang', 'Username', 'HoTen', ...probs.map(p => p.code), 'TongDiem'];
    const lines = [hdr.join(',')];
    ranked.forEach((u, i) => {
      lines.push([
        i + 1,
        u.username,
        `"${(u.displayName || u.username).replace(/"/g, '""')}"`,
        ...probs.map(p => Number((u.scores || {})[p.code] || 0).toFixed(2)),
        u.filteredTotal.toFixed(2),
      ].join(','));
    });
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `BangXepHang_HSGOJ_${filter}.csv`;
    a.click();
  });
}

// ============================================================================
//  PAGE 7: ADMIN TEACHER CONTROL PANEL (HYBRID FIREBASE LOCKS, QUOTA & SECURITY)
// ============================================================================
async function renderAdminPage() {
  const root = $('appRoot');
  if (!isAdmin()) {
    root.innerHTML = `<div class="container"><div class="card"><h2 class="card-title">Truy cập bị từ chối</h2><p>Chỉ tài khoản <strong>Giáo viên (Admin)</strong> mới có quyền mở/khóa đáp án và quản lý lớp học.</p></div></div>`;
    return;
  }

  root.innerHTML = `<div class="container"><div class="card"><p style="color:var(--text-muted);">Đang tải bảng điều khiển Quản trị Firebase...</p></div></div>`;

  const [secretKey, users] = await Promise.all([
    adminFetchSecretKey().catch(() => ''),
    adminListAllUsers().catch(() => []),
  ]);

  const qStats = getQuotaStats();
  const unlockedMap = { ...(state.locks.unlockedProblems || {}) };
  const probRows = [];
  for (const ex of state.exams) {
    for (const p of ex.problems) {
      const isOpen = !!unlockedMap[p.code];
      probRows.push(`
        <tr>
          <td class="mono">Đề ${ex.num}</td>
          <td class="mono"><strong>${p.code}</strong></td>
          <td>${escapeHtml(p.name)}</td>
          <td class="tc">${isOpen ? '<span class="badge badge-AC">🔓 Đang mở</span>' : '<span class="badge badge-locked">🔒 Đang khóa</span>'}</td>
          <td class="tc"><button class="btn btn-sm ${isOpen ? 'btn-danger' : 'btn-success'}" data-toggle-prob-lock="${p.code}">${isOpen ? 'Khóa lại' : 'Mở khóa'}</button></td>
        </tr>`);
    }
  }

  const userRows = users.map(u => `
    <tr>
      <td class="mono"><strong>${escapeHtml(u.username)}</strong></td>
      <td>${escapeHtml(u.displayName || u.username)}</td>
      <td class="tc">${u.role === 'admin' ? '<span class="role-pill">ADMIN</span>' : 'Học sinh'}</td>
      <td class="tc">${u.unlockedByKey ? '<span class="badge badge-AC">🔓 Đã mở</span>' : '<span class="badge badge-locked">🔒 Khóa</span>'}</td>
      <td class="tc">${u.role !== 'admin' ? `<button class="btn btn-sm" data-toggle-user-unlock="${u.uid}" data-cur="${u.unlockedByKey ? '1' : '0'}">${u.unlockedByKey ? 'Thu hồi mở khóa' : 'Cấp mở khóa'}</button>` : '—'}</td>
    </tr>`).join('');

  root.innerHTML = `
    <div class="container">
      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">⚡ Tối ưu Quota Hybrid Firebase (RTDB + Firestore) &amp; Bảo mật</h2>
          <span class="quota-pill">Tiết kiệm &gt;95% Firestore Reads</span>
        </div>
        <div class="stat-grid" style="margin-bottom:10px;">
          <div class="stat-card">
            <div class="stat-label">Firestore Reads phiên này</div>
            <div class="stat-value" style="color:var(--primary);">${qStats.firestoreReads}</div>
            <div class="stat-sub">Hạn mức miễn phí: 50,000/ngày</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Firestore Writes phiên này</div>
            <div class="stat-value">${qStats.firestoreWrites}</div>
            <div class="stat-sub">Chỉ ghi profile/code khi cần</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">RTDB Ops (0 Firestore read)</div>
            <div class="stat-value" style="color:var(--success);">${qStats.rtdbOps}</div>
            <div class="stat-sub">Locks · Top 50 · 20 lượt/trang</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Cache Hits cục bộ</div>
            <div class="stat-value" style="color:var(--warn);">${qStats.cacheHits}</div>
            <div class="stat-sub">Profile · Đáp án · Code nộp</div>
          </div>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);">
          • <strong>RTDB (asia-southeast1):</strong> Phục vụ trạng thái khóa, bảng xếp hạng Top 50 (lazy), và danh sách bài nộp phân trang <code class="inline">limitToLast(20)</code> — không tốn bất kỳ lượt đọc Firestore nào.<br/>
          • <strong>Firestore Rules nâng cao:</strong> Chặn truy cập ẩn danh, yêu cầu mã mở khóa tối thiểu 6 ký tự, khóa bất biến điểm số đơn điệu tăng, giới hạn dung lượng chống DoS (32KB code / 64KB log).
        </div>
      </div>

      <div class="card">
        <div class="card-hdr">
          <h2 class="card-title">⚙ Bảng Điều Khiển Giáo Viên — Quản Lý Khóa Đáp Án (Firebase)</h2>
          <div style="display:flex;gap:8px;">
            <button id="btnAdminLockAll" class="btn btn-sm btn-danger">🔒 Khóa tất cả 15 bài</button>
            <button id="btnAdminUnlockAll" class="btn btn-sm btn-success">🔓 Mở tất cả 15 bài</button>
          </div>
        </div>

        <div class="toggle-row">
          <div>
            <strong>Mở khóa toàn bộ hệ thống (Global Unlock)</strong>
            <div style="font-size:12.5px;color:var(--text-muted);">Khi bật, mọi tài khoản đã đăng nhập đều xem được đáp án cả 15 bài.</div>
          </div>
          <button id="btnToggleGlobal" class="btn btn-sm ${state.locks.globalUnlockAll ? 'btn-success' : ''}">${state.locks.globalUnlockAll ? 'ĐANG BẬT' : 'ĐANG TẮT'}</button>
        </div>

        <div class="toggle-row">
          <div>
            <strong>Tự động mở khóa Đáp án khi học sinh đạt AC 100% bài đó</strong>
            <div style="font-size:12.5px;color:var(--text-muted);">Học sinh giải đúng 100% bài nào thì tự xem được đáp án tối ưu của bài đó.</div>
          </div>
          <button id="btnToggleAutoAC" class="btn btn-sm ${state.locks.autoUnlockOnAC ? 'btn-success' : ''}">${state.locks.autoUnlockOnAC ? 'ĐANG BẬT' : 'ĐANG TẮT'}</button>
        </div>

        <div class="toggle-row" style="flex-wrap:wrap;gap:10px;">
          <div>
            <strong>Mã mở khóa lớp học (lưu bí mật tại <code class="inline">config/secrets</code>)</strong>
            <div style="font-size:12.5px;color:var(--text-muted);">Tối thiểu 6 ký tự (hoặc để trống để tắt mở khóa bằng mã). Xác thực trực tiếp trên Firestore Rules.</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <input id="adminSecretKeyInput" class="input mono" style="width:210px;" value="${escapeHtml(secretKey)}" placeholder="Tối thiểu 6 ký tự" />
            <button type="button" id="btnGenStrongKey" class="btn btn-sm" title="Sinh mã ngẫu nhiên chống đoán">🎲 Tạo mã mạnh</button>
            <button type="button" id="btnSaveSecretKey" class="btn btn-primary btn-sm">Cập nhật Mã</button>
          </div>
        </div>
        <div id="adminMsg"></div>
      </div>

      <div class="card">
        <div class="card-hdr"><h2 class="card-title">Bật / Tắt khóa đáp án từng bài (15 bài)</h2></div>
        <table class="oj-table">
          <thead><tr><th>Đề</th><th>Mã bài</th><th>Tên bài</th><th class="tc">Trạng thái</th><th class="tc">Thao tác</th></tr></thead>
          <tbody>${probRows.join('')}</tbody>
        </table>
      </div>

      <div class="card">
        <div class="card-hdr"><h2 class="card-title">Quản lý tài khoản học sinh (${users.length})</h2></div>
        <table class="oj-table">
          <thead><tr><th>Username</th><th>Họ tên</th><th class="tc">Vai trò</th><th class="tc">Quyền xem đáp án</th><th class="tc">Thao tác</th></tr></thead>
          <tbody>${userRows}</tbody>
        </table>
      </div>
    </div>`;

  const flash = (text, ok = true) => {
    $('adminMsg').innerHTML = `<div class="${ok ? 'ok-text' : 'err-text'}">${escapeHtml(text)}</div>`;
  };

  $('btnToggleGlobal').addEventListener('click', async () => {
    await adminSaveLocks({ ...state.locks, globalUnlockAll: !state.locks.globalUnlockAll });
    flash('Đã đồng bộ Mở khóa toàn bộ lên Firestore + RTDB!');
    renderAdminPage();
  });

  $('btnToggleAutoAC').addEventListener('click', async () => {
    await adminSaveLocks({ ...state.locks, autoUnlockOnAC: !state.locks.autoUnlockOnAC });
    flash('Đã cập nhật chế độ Tự mở khóa khi AC!');
    renderAdminPage();
  });

  $('btnAdminLockAll').addEventListener('click', async () => {
    const m = {};
    for (const c of state.problemsMap.keys()) m[c] = false;
    await adminSaveLocks({ globalUnlockAll: false, autoUnlockOnAC: false, unlockedProblems: m });
    flash('Đã KHÓA toàn bộ 15 đáp án trên Firestore + RTDB!');
    renderAdminPage();
  });

  $('btnAdminUnlockAll').addEventListener('click', async () => {
    const m = {};
    for (const c of state.problemsMap.keys()) m[c] = true;
    await adminSaveLocks({ ...state.locks, globalUnlockAll: true, unlockedProblems: m });
    flash('Đã MỞ KHÓA toàn bộ 15 đáp án trên Firestore + RTDB!');
    renderAdminPage();
  });

  $('btnGenStrongKey').addEventListener('click', () => {
    $('adminSecretKeyInput').value = generateStrongSecretKey();
    flash('Đã sinh mã ngẫu nhiên mạnh — nhấn "Cập nhật Mã" để áp dụng.', true);
  });

  $('btnSaveSecretKey').addEventListener('click', async () => {
    try {
      await adminSaveSecretKey($('adminSecretKeyInput').value);
      flash('Đã lưu Mã mở khóa bí mật mới lên Firebase Firestore!', true);
    } catch (err) {
      flash(err.message, false);
    }
  });

  root.querySelectorAll('[data-toggle-prob-lock]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const code = btn.dataset.toggleProbLock;
      const m = { ...(state.locks.unlockedProblems || {}) };
      m[code] = !m[code];
      await adminSaveLocks({ ...state.locks, unlockedProblems: m });
      renderAdminPage();
    });
  });

  root.querySelectorAll('[data-toggle-user-unlock]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const uid = btn.dataset.toggleUserUnlock;
      const cur = btn.dataset.cur === '1';
      await adminSetUserUnlock(uid, !cur);
      renderAdminPage();
    });
  });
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
//  BOOTSTRAP APPLICATION
// ============================================================================
async function init() {
  // Restore saved theme (Light default like MarisaOJ / LQDOJ / VNOJ)
  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) === 'dark');

  // Global keyboard shortcuts: block Ctrl+S / Cmd+S everywhere + Esc closes modals/fullscreen
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S' || e.code === 'KeyS')) {
      e.preventDefault();
      e.stopPropagation();
      saveActiveCodeShortcut();
      return;
    }
    if (e.key === 'Escape') {
      if ($('subDetailModal')?.classList.contains('open')) {
        $('subDetailModal').classList.remove('open');
        state.modalCm = null;
      } else if ($('authModal')?.classList.contains('open')) {
        $('authModal').classList.remove('open');
      } else if ($('serverModal')?.classList.contains('open')) {
        $('serverModal').classList.remove('open');
      } else if (state.ideFullscreen) {
        setIdeFullscreen(false);
      }
    }
  }, true);

  // Load public problem catalog (zero editorials exposed here!)
  const res = await fetch('./data/problems.json');
  state.exams = await res.json();
  for (const ex of state.exams) {
    ex.problems.forEach((p, idx) => state.problemsMap.set(p.code, { exam: ex, prob: p, idx }));
  }

  // Bind global delegated auth clicks
  $('authArea').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'open-auth') openAuthModal('login');
    else if (btn.dataset.action === 'logout') {
      await logoutUser();
      clearClientCaches();
      state.problemSubsCache.clear();
    }
  });

  // Bind global controls
  $('btnThemeToggle').addEventListener('click', () => applyTheme(!document.body.classList.contains('dark-theme')));
  $('btnStopTimer').addEventListener('click', stopContestTimer);
  $('btnCloseAuth').addEventListener('click', () => $('authModal').classList.remove('open'));
  $('btnCloseServer').addEventListener('click', () => $('serverModal').classList.remove('open'));
  $('btnCloseSubDetail').addEventListener('click', () => {
    $('subDetailModal').classList.remove('open');
    state.modalCm = null;
  });

  // Click backdrop outside modal to close
  ['authModal', 'serverModal', 'subDetailModal'].forEach(id => {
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

  // Always-on lightweight auth & RTDB locks listener (0 Firestore reads on locks!)
  subscribeAuth(prof => {
    state.user = prof;
    renderAuthHeader();
    if (state.route.page !== 'problem') renderCurrentPage();
    else {
      const code = state.route.param || 'CHIA3';
      updateEditorialTabBadge(code);
      if (state.activeProblemTab === 'editorial') {
        const info = state.problemsMap.get(code);
        if (info) renderEditorialTab(info.prob);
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
      if (state.activeProblemTab === 'editorial') {
        const info = state.problemsMap.get(code);
        if (info) renderEditorialTab(info.prob);
      }
    }
  });

  renderAuthHeader();
  renderCurrentPage();
}

init();
