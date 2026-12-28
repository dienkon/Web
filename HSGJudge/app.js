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
  startLiveExamSession,
  syncLiveExamState,
  pushExamViolation,
  finishLiveExamSession,
  subscribeExamAdminAction,
  adminSubscribeAllLiveExams,
  adminSendExamAction,
  adminDeleteLiveExamSession,
  getQuotaStats,
  clearClientCaches,
} from './firebase-client.js?v=20261228b';

const STORAGE_CODE_PREFIX = 'hsgoj_code_v2_';
const STORAGE_SERVER_KEY = 'hsgoj_server_url_v2';
const STORAGE_THEME_KEY = 'hsgoj_theme_v2';
const STORAGE_PROB_FONT_KEY = 'hsgoj_prob_font_v2';
const STORAGE_CODE_FONT_KEY = 'hsgoj_code_font_v2';
const STORAGE_SPLIT_RATIO_KEY = 'hsgoj_split_ratio_v2';
const STORAGE_ROADMAP_PROGRESS_KEY = 'hsgoj_roadmap_progress_v1';
const STORAGE_ROADMAP_SUBS_KEY = 'hsgoj_roadmap_subs_v1';

function loadJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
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
  problemsMap: new Map(), // code -> { exam, prob, idx }
  roadmapData: null,
  roadmapChaptersMap: new Map(), // CH01..CH12 -> chapter
  roadmapProblemsMap: new Map(), // code -> { chapter, prob, idx, isRoadmap: true }
  roadmapProgress: loadJsonStorage(STORAGE_ROADMAP_PROGRESS_KEY, { done: {}, scores: {} }),
  roadmapSubs: loadJsonStorage(STORAGE_ROADMAP_SUBS_KEY, {}), // code -> last 12 submissions
  expandedOjIds: new Set(),
  roadmapFilters: {
    chapter: 'ALL',
    search: '',
    kind: 'ALL',
    tier: 'ALL',
    platform: 'ALL',
    status: 'ALL',
  },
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
  unsubProctor: null,
  proctorSessions: [],
  proctorSelectedUid: null,
  proctorViewingProb: null,
  proctorFilter: 'ALL',
  proctorCm: null,
  apiBase: '',
  engineMode: 'checking', // 'local' | 'cloud'
  route: { page: 'home', param: '' },
  cmEditor: null,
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
  modalCodeFontSize: 13.5,
  contestTimer: null, // { examId, endAt, intervalId }
  pendingRealExamId: null,
  realExam: {
    active: false,
    examId: '',
    allowedProbs: [],
    startedAt: 0,
    endAt: 0,
    maxViolations: 5,
    violationsCount: 0,
    violations: [],
    lockedByViolation: false,
    examScores: {},
    timerId: null,
    heartbeatId: null,
    devtoolsId: null,
    codeSyncTimer: null,
    unsubAdminAction: null,
    lastViolationTs: 0,
    lastDevtoolsTs: 0,
    internalClipboard: '',
  },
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
  if (!state.user || !state.user.bestScores) return null;
  const v = state.user.bestScores[probCode];
  return typeof v === 'number' ? v : null;
}

function isUserProblemAC(probCode) {
  if (state.roadmapProblemsMap.has(probCode)) {
    return !!(state.roadmapProgress.done && state.roadmapProgress.done[probCode]);
  }
  if (!state.user) return false;
  if (state.user.acProblems && state.user.acProblems[probCode]) return true;
  const info = state.problemsMap.get(probCode);
  if (!info) return false;
  const maxP = parseFloat(info.prob.points.replace(',', '.')) || 7;
  const s = getUserProblemScore(probCode);
  return s !== null && s >= maxP - 1e-6;
}

function saveRoadmapProgress() {
  try { localStorage.setItem(STORAGE_ROADMAP_PROGRESS_KEY, JSON.stringify(state.roadmapProgress)); } catch (_) {}
}

function saveRoadmapSubs() {
  try { localStorage.setItem(STORAGE_ROADMAP_SUBS_KEY, JSON.stringify(state.roadmapSubs)); } catch (_) {}
}

function isRoadmapItemDone(item) {
  if (!state.roadmapProgress || !state.roadmapProgress.done) return false;
  return !!(state.roadmapProgress.done[item.code] || state.roadmapProgress.done[item.id]);
}

function getRoadmapItemScore(code) {
  const v = state.roadmapProgress?.scores?.[code];
  return typeof v === 'number' ? v : null;
}

function setRoadmapItemDone(item, checked) {
  if (!state.roadmapProgress.done) state.roadmapProgress.done = {};
  if (checked) state.roadmapProgress.done[item.code] = true;
  else {
    delete state.roadmapProgress.done[item.code];
    delete state.roadmapProgress.done[item.id];
  }
  saveRoadmapProgress();
}

function recordRoadmapLocalSubmission(prob, record) {
  if (!state.roadmapProgress.scores) state.roadmapProgress.scores = {};
  if (!state.roadmapProgress.done) state.roadmapProgress.done = {};
  const prev = Number(state.roadmapProgress.scores[prob.code] || 0);
  const earned = Number(record.earnedPoints || 0);
  if (earned >= prev) state.roadmapProgress.scores[prob.code] = earned;
  if (record.verdict === 'AC') state.roadmapProgress.done[prob.code] = true;
  saveRoadmapProgress();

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
  let total = 0, doneTotal = 0, origTotal = 0, origDone = 0, ojTotal = 0, ojDone = 0;
  for (const ch of chapters) {
    for (const p of ch.problems) {
      total++;
      const d = isRoadmapItemDone(p);
      if (d) doneTotal++;
      if (p.kind === 'original') { origTotal++; if (d) origDone++; }
      else { ojTotal++; if (d) ojDone++; }
    }
  }
  return { total, doneTotal, origTotal, origDone, ojTotal, ojDone };
}

function platformChipClass(plat) {
  const s = String(plat || '').toLowerCase();
  if (s.includes('tự sáng tác')) return 'plat-orig';
  if (s.includes('cses')) return 'plat-cses';
  if (s.includes('vnoi') || s.includes('vnoj')) return 'plat-vnoi';
  if (s.includes('lqdoj') || s.includes('ntucoder')) return 'plat-lqdoj';
  if (s.includes('leetcode')) return 'plat-lc';
  return 'plat-28tech';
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

function setIdeFullscreen(enabled) {
  state.ideFullscreen = Boolean(enabled);
  document.body.classList.toggle('ide-fullscreen-active', state.ideFullscreen);
  const col = $('ideColumn');
  if (col) col.classList.toggle('ide-fullscreen', state.ideFullscreen);
  const btn = $('btnToggleFullscreen');
  if (btn) {
    btn.textContent = state.ideFullscreen ? '⤡ Thu gọn' : '⛶ Phóng to';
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
    const code = state.route.param || 'CHIA3';
    localStorage.setItem(STORAGE_CODE_PREFIX + code, state.cmEditor.getValue());
    if (state.realExam.active && state.user) {
      pushLiveExamCodeNow(code, state.cmEditor.getValue());
    }
    showToast(`💾 Đã lưu nháp code bài ${code} vào trình duyệt (Ctrl+S)`, 'ok', 2000);
  } else {
    showToast('🔒 Đã chặn Ctrl+S (tránh mở hộp thoại lưu trang Web)', 'info', 1800);
  }
}

// ============================================================================
//  REAL EXAM PROCTORED MODE (ANTI-CHEAT LOCK + RTDB LIVE STREAM TO ADMIN)
// ============================================================================
function openRealExamModal(examId) {
  if (!state.user) {
    showToast('⚠ Vui lòng đăng nhập tài khoản trước khi vào Phòng Thi Thật!', 'warn', 3000);
    openAuthModal('login');
    return;
  }
  const ex = state.exams.find(x => x.id === examId);
  if (!ex) return;
  state.pendingRealExamId = examId;
  $('realExamTargetName').textContent = `${ex.title} (${ex.problems.map(p => p.code).join(', ')})`;
  $('realExamRulesMsg').innerHTML = '';
  $('realExamRulesModal').classList.add('open');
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
  const ex = state.exams.find(x => x.id === re.examId);
  $('realExamTitle').textContent = ex ? `Đề ${ex.num}` : re.examId;
  const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
  $('realExamTimer').textContent = formatSecHms(remSec);
  const vBadge = $('realExamViolBadge');
  vBadge.textContent = `Vi phạm: ${re.violationsCount}/${re.maxViolations}`;
  vBadge.className = 'badge ' + (re.violationsCount === 0 ? 'badge-AC' : (re.violationsCount >= re.maxViolations ? 'badge-WA' : 'badge-TLE'));
  const reFsBtn = $('btnRealExamReFullscreen');
  if (reFsBtn) reFsBtn.style.display = document.fullscreenElement ? 'none' : 'inline-flex';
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

async function startRealExam(examId, durationMin = 180, maxViolations = 5) {
  const ex = state.exams.find(x => x.id === examId);
  if (!ex || !state.user) return;
  stopContestTimer();

  // Trigger fullscreen synchronously inside click gesture, but NEVER hang if browser/iOS/webview ignores it!
  const enteredFs = await tryRequestFullscreenSafe(350);

  const now = Date.now();
  const re = state.realExam;
  re.active = true;
  re.examId = examId;
  re.allowedProbs = ex.problems.map(p => p.code);
  re.startedAt = now;
  re.endAt = now + durationMin * 60 * 1000;
  re.maxViolations = maxViolations;
  re.violationsCount = 0;
  re.violations = [];
  re.lockedByViolation = false;
  re.examScores = {};
  re.lastViolationTs = 0;
  re.lastDevtoolsTs = 0;
  re.internalClipboard = '';

  const firstProb = re.allowedProbs[0];
  const initialCodes = {};
  for (const code of re.allowedProbs) {
    const saved = localStorage.getItem(STORAGE_CODE_PREFIX + code);
    initialCodes[code] = saved !== null ? saved : starterTemplate(code);
  }

  state.activeProblemTab = 'statement';
  $('realExamRulesModal').classList.remove('open');
  hideExamLockOverlay();
  updateRealExamBannerUI();

  // Register Live Proctoring session on RTDB
  startLiveExamSession(state.user, {
    examId,
    activeProb: firstProb,
    timeLeftSec: durationMin * 60,
    maxViolations,
    fullscreen: enteredFs,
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
      showToast('🔓 Giám thị đã mở khóa bài thi cho bạn! Hãy bật lại Toàn màn hình.', 'ok', 4500);
    } else if (act.type === 'force_finish') {
      showToast(`⛔ Giám thị đã thu bài thi: ${act.message || 'Kết thúc phiên thi'}`, 'warn', 6000);
      endRealExam('finished');
    }
  });

  // 1s Countdown timer
  re.timerId = setInterval(() => {
    if (!re.active) return;
    const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
    updateRealExamBannerUI();
    if (remSec <= 0) {
      showToast('⏰ Đã hết giờ làm bài! Hệ thống tự động kết thúc Phòng Thi Thật.', 'warn', 5000);
      endRealExam('finished');
    }
  }, 1000);

  // 10s Heartbeat to RTDB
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

  // 1.5s Docked DevTools dimension detector
  re.devtoolsId = setInterval(() => {
    if (!re.active || !document.fullscreenElement) return;
    const dw = Math.abs(window.outerWidth - window.innerWidth);
    const dh = Math.abs(window.outerHeight - window.innerHeight);
    if ((dw > 180 || dh > 180) && Date.now() - re.lastDevtoolsTs > 6000) {
      re.lastDevtoolsTs = Date.now();
      recordRealExamViolation('devtools_detected', 'Phát hiện kích thước cửa sổ nghi mở DevTools', { showOverlay: true, cooldownMs: 0 });
    }
  }, 1500);

  navigate(`#/problem/${firstProb}`);
  showToast(`🛡 Đã bật Phòng Thi Thật ${ex.title} — Giám thị đang quan sát trực tuyến`, 'ok', 3200);
}

async function endRealExam(status = 'finished') {
  const re = state.realExam;
  if (!re.active) return;
  const remSec = Math.max(0, Math.floor((re.endAt - Date.now()) / 1000));
  re.active = false;
  re.lockedByViolation = false;

  if (re.timerId) clearInterval(re.timerId);
  if (re.heartbeatId) clearInterval(re.heartbeatId);
  if (re.devtoolsId) clearInterval(re.devtoolsId);
  if (re.codeSyncTimer) clearTimeout(re.codeSyncTimer);
  if (re.unsubAdminAction) re.unsubAdminAction();
  re.timerId = re.heartbeatId = re.devtoolsId = re.codeSyncTimer = re.unsubAdminAction = null;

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

  showToast('🏁 Đã kết thúc phiên Thi Thật và ghi nhận bài làm!', 'ok', 3000);
  renderCurrentPage();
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
  const needLeaderboard = (page === 'home' || page === 'standings') && !state.realExam.active;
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
  if (state.cmEditor) state.cmEditor.setOption('theme', cmTheme);
  if (state.modalCm) state.modalCm.setOption('theme', cmTheme);
  if (state.proctorCm) state.proctorCm.setOption('theme', cmTheme);
  document.querySelectorAll('.cm-readonly-host').forEach(el => {
    if (el._cm) el._cm.setOption('theme', cmTheme);
  });
}

function updateEditorialTabBadge(probCode) {
  if (state.roadmapProblemsMap.has(probCode)) return;
  const edTabBtn = document.querySelector('[data-ptab="editorial"]');
  if (edTabBtn && probCode) {
    const unlocked = isEditorialUnlockedForUser(probCode);
    edTabBtn.textContent = unlocked ? '🔓 Đáp án & Code Subtask' : '🔒 Đáp án (Đang khóa)';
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
  const initials = (state.user.username || 'U').slice(0, 2).toUpperCase();
  area.innerHTML = `
    <div class="user-chip">
      <div class="avatar">${escapeHtml(initials)}</div>
      <span style="font-weight:700;font-size:12.5px;color:var(--text-strong);">${escapeHtml(state.user.username)}</span>
      ${isAdmin() ? '<span class="role-pill">ADMIN</span>' : ''}
      <button type="button" id="btnLogout" data-action="logout" class="btn btn-sm" style="padding:2px 8px;font-size:11.5px;">Thoát</button>
    </div>`;
}

// --------------------- Practice Contest Timer ---------------------
function startContestTimer(examId) {
  if (state.contestTimer?.intervalId) clearInterval(state.contestTimer.intervalId);
  const endAt = Date.now() + 180 * 60 * 1000;
  const tick = () => {
    const rem = Math.max(0, Math.floor((endAt - Date.now()) / 1000));
    $('contestTimerLabel').textContent = `${examId.replace('_', ' ')} · ${formatSecHms(rem)}`;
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
  let { page, param } = state.route;

  // Enforce strict route confinement during Real Exam Mode!
  if (state.realExam.active) {
    const allowed = state.realExam.allowedProbs;
    if (page !== 'problem' || !allowed.includes(param)) {
      const target = allowed[0] || 'CHIA3';
      recordRealExamViolation('route_escape', `Cố rời khỏi phạm vi đề thi sang #/${page}${param ? '/' + param : ''}`, { showOverlay: false });
      location.hash = `#/problem/${target}`;
      return;
    }
    state.activeProblemTab = 'statement';
  }

  const isRoadmapProbPage = page === 'problem' && state.roadmapProblemsMap.has(param);
  document.querySelectorAll('#mainNav .nav-link').forEach(a => {
    const r = a.dataset.route;
    const active = r === page ||
      (r === 'problems' && page === 'problem' && !isRoadmapProbPage) ||
      (r === 'roadmap' && isRoadmapProbPage);
    a.classList.toggle('active', active);
  });

  if (page !== 'problem') {
    state.cmEditor = null;
    if (state.ideFullscreen) setIdeFullscreen(false);
  }
  if (page !== 'proctor') {
    state.proctorCm = null;
  }

  syncRouteSubscriptions(page);

  if (page === 'home') renderHomePage();
  else if (page === 'roadmap') renderRoadmapPage(param);
  else if (page === 'problems') renderProblemsPage();
  else if (page === 'contests') renderContestsPage();
  else if (page === 'problem') renderProblemDetailPage(param || 'CHIA3');
  else if (page === 'submissions') renderSubmissionsPage();
  else if (page === 'standings') renderStandingsPage();
  else if (page === 'admin') renderAdminPage();
  else if (page === 'proctor') renderProctorPage();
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
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge-med mono">${earned.toFixed(1)} / 20đ</span>
            <a href="#/problem/${ex.problems[0].code}" class="btn btn-primary btn-sm">Luyện ngay</a>
            <button type="button" class="btn btn-danger btn-sm" data-home-real-exam="${ex.id}">🛡 Thi thật</button>
          </div>
        </div>
        <div class="prob-pills-row">${pills}</div>
      </div>`;
  }).join('');

  const top5 = state.leaderboard.slice(0, 5);
  const top5Html = top5.length
    ? `<div class="table-scroll-wrap"><table class="oj-table">
        <thead><tr><th>#</th><th>Thí sinh</th><th class="tc">AC</th><th class="tc">Điểm</th></tr></thead>
        <tbody>${top5.map((u, i) => `
          <tr>
            <td><strong>${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</strong></td>
            <td><strong>${escapeHtml(u.displayName || u.username)}</strong><div style="font-size:11px;color:var(--text-muted);">@${escapeHtml(u.username)}</div></td>
            <td class="tc mono">${u.solvedCount || 0}/15</td>
            <td class="tc mono" style="font-weight:800;color:var(--primary);">${Number(u.totalPoints || 0).toFixed(2)}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>`
    : `<p style="color:var(--text-muted);font-size:13px;">Chưa có thí sinh nào nộp bài trên bảng xếp hạng. Hãy đăng nhập và nộp bài đầu tiên!</p>`;

  const root = $('appRoot');
  root.innerHTML = `
    <div class="container">
      <div class="hero">
        <div>
          <h1>Hệ thống Luyện Thi &amp; Chấm Bài HSG Tin Học THPT</h1>
          <p>Bộ <strong>5 Đề thi chuẩn cấp Tỉnh (15 bài · 300 bộ test · 20 test/bài)</strong> chấm mặc định theo tỷ lệ từng test, hỗ trợ <strong>Phòng Thi Thật chống gian lận</strong> &amp; <strong>Giám sát trực tuyến RTDB</strong>.</p>
          <div class="hero-actions">
            <a href="#/roadmap" class="btn" style="background:#10b981;color:#fff;border-color:#10b981;">🧭 Lộ trình 12 Chương (120 bài)</a>
            <a href="#/problems" class="btn" style="background:#fff;color:#1d4ed8;border-color:#fff;">Danh sách 15 bài thi</a>
            <a href="#/contests" class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);">🛡 Vào Phòng Thi Thật</a>
            ${isAdmin() ? `<a href="#/proctor" class="btn" style="background:#dc2626;color:#fff;border-color:#dc2626;">👁 Mở Phòng Giám Sát</a>` : ''}
            ${!state.user ? `<button id="heroLoginBtn" class="btn" style="background:#f59e0b;color:#fff;border-color:#f59e0b;">Đăng nhập / Đăng ký</button>` : ''}
          </div>
        </div>
      </div>

      ${(() => {
        const rm = getRoadmapOverallStats();
        return rm.total > 0 ? `
          <div class="home-roadmap-banner">
            <div>
              <div style="font-size:15.5px;font-weight:800;color:var(--text-strong);margin-bottom:3px;">
                🧭 Lộ trình 12 Chuyên đề C++17 · ${rm.total} Bài tập phân cấp Rate (800 → 2050)
              </div>
              <div style="font-size:13px;color:var(--text-muted);">
                Bám sát giáo trình <strong>HSG Tin THPT C++17 (99 bài học)</strong> · <strong>${rm.origTotal} đề tự sáng tác cốt truyện thực tế chấm trực tuyến (720 tests)</strong> + <strong>${rm.ojTotal} bài chuẩn 6 OJ</strong> (28Tech · NTUCoder · LQDOJ · CSES · VNOJ · LeetCode) kèm gợi ý Subtask &amp; Code mẫu ẩn/hiện.
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span class="badge badge-AC mono" style="padding:5px 11px;font-size:12.5px;">Tiến độ: ${rm.doneTotal}/${rm.total}</span>
              <a href="#/roadmap" class="btn btn-primary">Mở Lộ trình học →</a>
            </div>
          </div>` : '';
      })()}

      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-label">Bộ đề chuẩn</div>
          <div class="stat-value">05 Đề</div>
          <div class="stat-sub">Mỗi đề 3 bài · 180 phút · 20đ</div>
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
              <li style="margin-bottom:6px;"><strong><code class="inline">Ctrl + /</code>:</strong> Comment / Uncomment nhanh 1 hoặc nhiều dòng chuẩn 100% VS Code.</li>
              <li style="margin-bottom:6px;"><strong><code class="inline">Ctrl + S</code>:</strong> Lưu nhanh nháp code vào trình duyệt (không bật hộp thoại lưu trang).</li>
              <li style="margin-bottom:6px;"><strong>Thanh kéo ở giữa:</strong> Kéo qua lại tự do giữa khung Đề và khung Code (nháy đúp để đặt lại).</li>
              <li style="margin-bottom:6px;"><strong><code class="inline">⛶ Phóng to</code> / <code class="inline">A- A+</code>:</strong> Phóng tối đa màn hình code và zoom độc lập Đề / Code.</li>
              <li><strong>🛡 Thi thật:</strong> Khóa toàn màn hình, chặn F12/DevTools/gian lận và truyền trực tiếp về Giám thị.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>`;

  renderMath(root);
  const heroBtn = $('heroLoginBtn');
  if (heroBtn) heroBtn.addEventListener('click', () => openAuthModal('register'));
  root.querySelectorAll('[data-home-real-exam]').forEach(btn => {
    btn.addEventListener('click', () => openRealExamModal(btn.dataset.homeRealExam));
  });
}

// ============================================================================
//  PAGE 1B: 12-CHAPTER · 120-PROBLEM ROADMAP (ELO RATINGS + SPOILERS + JUDGE)
// ============================================================================
function buildOjDrawerHtml(prob) {
  const hintsHtml = (prob.hints || []).map((h, i) => `
    <li style="margin-bottom:5px;">${cleanBackticks(h)}</li>
  `).join('');

  return `
    <tr class="oj-drawer-row" data-drawer-for="${escapeHtml(prob.id)}">
      <td colspan="5">
        <div class="oj-drawer-grid">
          <div style="font-size:13.3px;line-height:1.6;">
            <strong style="color:var(--text-strong);">📝 Tóm tắt yêu cầu &amp; Trọng tâm:</strong>
            <span>${cleanBackticks(prob.summary)}</span>
          </div>

          <div class="spoiler-box" data-spoiler-box="hint_${escapeHtml(prob.id)}">
            <button type="button" class="spoiler-btn" data-toggle-spoiler>
              <span>💡 Gợi ý tư duy Subtask &amp; Bẫy thường gặp (Bấm để mở)</span>
              <span class="spoiler-arrow">▼</span>
            </button>
            <div class="spoiler-body">
              <ul style="margin:0;padding-left:18px;">${hintsHtml}</ul>
            </div>
          </div>

          <div class="spoiler-box" data-spoiler-box="code_${escapeHtml(prob.id)}">
            <button type="button" class="spoiler-btn" data-toggle-spoiler data-lazy-oj-code="${escapeHtml(prob.id)}">
              <span>💻 Code mẫu C++17 tham khảo (Ẩn mặc định — Tự làm trước rồi hãy mở!)</span>
              <span class="spoiler-arrow">▼</span>
            </button>
            <div class="spoiler-body" style="padding:8px 10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
                <span class="tag-chip mono">C++17 · ${escapeHtml(prob.code)}</span>
                <button type="button" class="btn btn-sm" data-copy-oj-code="${escapeHtml(prob.id)}">📋 Copy Code</button>
              </div>
              <div class="cm-readonly-wrap cm-editorial-snippet">
                <div class="cm-readonly-host" data-oj-cm-host="${escapeHtml(prob.id)}"></div>
              </div>
            </div>
          </div>
        </div>
      </td>
    </tr>`;
}

function renderRoadmapChaptersContainer() {
  const container = $('roadmapChaptersHost');
  if (!container || !state.roadmapData) return;

  const f = state.roadmapFilters;
  const q = f.search.trim().toLowerCase();
  const chapters = state.roadmapData.chapters || [];
  let visibleProbsCount = 0;
  const htmlParts = [];

  for (const ch of chapters) {
    if (f.chapter !== 'ALL' && ch.id !== f.chapter) continue;

    const filtered = ch.problems.filter(p => {
      if (f.kind !== 'ALL' && p.kind !== f.kind) return false;
      if (f.tier !== 'ALL' && p.tierClass !== f.tier) return false;
      if (f.platform !== 'ALL') {
        if (f.platform === 'LQDOJ' && !p.platform.includes('LQDOJ')) return false;
        else if (f.platform !== 'LQDOJ' && p.platform !== f.platform) return false;
      }
      const done = isRoadmapItemDone(p);
      if (f.status === 'done' && !done) return false;
      if (f.status === 'todo' && done) return false;
      if (q) {
        const hay = `${p.code} ${p.name} ${p.lesson} ${p.platform} ${p.tier} ${p.rating} ${(p.tags || []).join(' ')} ${ch.title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) continue;
    visibleProbsCount += filtered.length;

    const chDone = ch.problems.filter(isRoadmapItemDone).length;
    const chPct = Math.round((chDone / ch.problems.length) * 100);

    const rowsHtml = filtered.map(p => {
      const done = isRoadmapItemDone(p);
      const bestSc = p.kind === 'original' ? getRoadmapItemScore(p.code) : null;
      const tagsHtml = (p.tags || []).slice(0, 3).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('');
      const isExpanded = p.kind === 'oj' && state.expandedOjIds.has(p.id);

      const actionHtml = p.kind === 'original'
        ? `<div style="display:flex;gap:5px;align-items:center;justify-content:flex-end;flex-wrap:wrap;">
             ${bestSc !== null ? `<span class="badge ${done ? 'badge-AC' : 'badge-PARTIAL'} mono">${bestSc.toFixed(1)}/${p.points.replace(',', '.')}đ</span>` : ''}
             <a href="#/problem/${p.code}" class="btn btn-sm btn-primary">🚀 Giải &amp; Chấm (${p.testCount} tests)</a>
           </div>`
        : `<div style="display:flex;gap:5px;align-items:center;justify-content:flex-end;flex-wrap:wrap;">
             <button type="button" class="btn btn-sm ${isExpanded ? 'btn-soft' : ''}" data-toggle-oj="${escapeHtml(p.id)}">
               ${isExpanded ? '▴ Ẩn gợi ý' : '💡 Gợi ý &amp; Code'}
             </button>
             <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">🔗 Mở OJ ↗</a>
           </div>`;

      const row = `
        <tr class="${done ? 'roadmap-row-done' : ''} ${p.kind === 'original' ? 'roadmap-row-orig' : ''}">
          <td class="tc mono" style="font-weight:700;color:var(--text-muted);width:38px;">${p.order}</td>
          <td style="width:165px;">
            <span class="rate-pill ${p.tierClass}">
              <span class="elo">${p.rating}</span>
              <span>${escapeHtml(p.tier)}</span>
            </span>
            <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">${escapeHtml(p.lesson)}</div>
          </td>
          <td>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
              <span class="plat-chip ${platformChipClass(p.platform)}">${p.kind === 'original' ? '🏆 ' : ''}${escapeHtml(p.platform)}</span>
              ${p.kind === 'original'
                ? `<a href="#/problem/${p.code}" style="font-weight:700;color:var(--text-strong);text-decoration:none;">${escapeHtml(p.name)}</a>`
                : `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;color:var(--text-strong);text-decoration:none;">${escapeHtml(p.name)}</a>`}
              <span class="mono" style="font-size:11.5px;color:var(--primary);font-weight:700;">[${escapeHtml(p.code)}]</span>
            </div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">${tagsHtml}</div>
          </td>
          <td class="tr" style="min-width:210px;">${actionHtml}</td>
          <td class="tc" style="width:52px;">
            <input type="checkbox" class="rm-check" data-rm-check="${escapeHtml(p.id)}" ${done ? 'checked' : ''} title="${done ? 'Đã hoàn thành' : 'Đánh dấu đã hoàn thành'}" />
          </td>
        </tr>`;

      return row + (isExpanded ? buildOjDrawerHtml(p) : '');
    }).join('');

    htmlParts.push(`
      <section class="chapter-card" id="rm_${ch.id}">
        <div class="chapter-card-hdr">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
              <h2>${escapeHtml(ch.title)}</h2>
              <span class="tag-chip mono">${escapeHtml(ch.lessonsRange)}</span>
              <span class="tag-chip mono">Rate ${escapeHtml(ch.ratingRange)}</span>
            </div>
            <p>${cleanBackticks(ch.summary)}</p>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;">
              ${(ch.keyTopics || []).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
          <div class="chapter-prog-box">
            <div class="mono" style="font-size:13px;font-weight:800;color:${chDone === ch.problems.length ? 'var(--success)' : 'var(--primary)'};">
              ${chDone} / ${ch.problems.length} bài (${chPct}%)
            </div>
            <div class="progress-bar" style="height:7px;margin-top:5px;">
              <div class="progress-fill" style="width:${chPct}%;"></div>
            </div>
          </div>
        </div>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead>
              <tr>
                <th class="tc">#</th>
                <th>Mức Rate &amp; Bài học</th>
                <th>Tên bài tập · Nguồn · Kỹ năng</th>
                <th class="tr">Thực hành / Chấm bài</th>
                <th class="tc">Xong</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </section>`);
  }

  container.innerHTML = htmlParts.length
    ? htmlParts.join('')
    : `<div class="card" style="text-align:center;padding:28px;color:var(--text-muted);">Không tìm thấy bài tập nào khớp bộ lọc hiện tại.</div>`;

  if ($('rmCountBadge')) $('rmCountBadge').textContent = `Hiển thị ${visibleProbsCount} / ${state.roadmapData.stats.totalProblems} bài`;

  renderMath(container);

  // Lookup helper for OJ problem by id
  const findItemById = (id) => {
    for (const ch of chapters) {
      const hit = ch.problems.find(p => p.id === id);
      if (hit) return hit;
    }
    return null;
  };

  // Bind expand/collapse OJ drawer
  container.querySelectorAll('[data-toggle-oj]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleOj;
      if (state.expandedOjIds.has(id)) state.expandedOjIds.delete(id);
      else state.expandedOjIds.add(id);
      renderRoadmapChaptersContainer();
    });
  });

  // Bind spoiler toggles inside OJ drawers (with lazy CodeMirror mount!)
  container.querySelectorAll('[data-toggle-spoiler]').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = btn.closest('.spoiler-box');
      if (!box) return;
      box.classList.toggle('open');
      if (box.classList.contains('open')) {
        renderMath(box);
        const ojId = btn.dataset.lazyOjCode;
        if (ojId) {
          const host = box.querySelector(`[data-oj-cm-host="${ojId}"]`);
          const item = findItemById(ojId);
          if (host && item && !host._cm) {
            const isDark = document.body.classList.contains('dark-theme');
            host._cm = window.CodeMirror(host, {
              value: item.codeCpp || '',
              mode: 'text/x-c++src',
              theme: isDark ? 'dracula' : 'eclipse',
              readOnly: true,
              lineNumbers: true,
              viewportMargin: Infinity,
            });
            requestAnimationFrame(() => host._cm.refresh());
          } else if (host && host._cm) {
            requestAnimationFrame(() => host._cm.refresh());
          }
        }
      }
    });
  });

  // Bind Copy Code inside OJ drawers
  container.querySelectorAll('[data-copy-oj-code]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = findItemById(btn.dataset.copyOjCode);
      if (!item) return;
      navigator.clipboard?.writeText(item.codeCpp || '');
      showToast(`📋 Đã sao chép code C++17 (${item.code})`, 'ok', 1700);
    });
  });

  // Bind progress checkboxes
  container.querySelectorAll('[data-rm-check]').forEach(chk => {
    chk.addEventListener('change', () => {
      const item = findItemById(chk.dataset.rmCheck);
      if (!item) return;
      setRoadmapItemDone(item, chk.checked);
      renderRoadmapPage(state.roadmapFilters.chapter === 'ALL' ? '' : state.roadmapFilters.chapter);
    });
  });
}

function renderRoadmapPage(chParam = '') {
  const root = $('appRoot');
  if (!state.roadmapData) {
    root.innerHTML = `<div class="container"><div class="card" style="text-align:center;padding:30px;">Đang tải lộ trình 12 chuyên đề...</div></div>`;
    return;
  }
  if (chParam && state.roadmapChaptersMap.has(chParam.toUpperCase())) {
    state.roadmapFilters.chapter = chParam.toUpperCase();
  }

  const rm = getRoadmapOverallStats();
  const f = state.roadmapFilters;
  const chapters = state.roadmapData.chapters || [];
  const legendHtml = (state.roadmapData.ratingLegend || []).map(l => `
    <div class="rating-legend-item">
      <span class="rate-pill ${l.cls}"><span class="elo">${escapeHtml(l.range)}</span><span>${escapeHtml(l.tier)}</span></span>
      <div class="desc">${escapeHtml(l.desc)}</div>
    </div>`).join('');

  const chPillsHtml = [
    `<button type="button" class="chapter-pill ${f.chapter === 'ALL' ? 'active' : ''}" data-rm-ch="ALL">Tất cả 12 Chương <span class="ch-cnt">${rm.doneTotal}/${rm.total}</span></button>`,
    ...chapters.map(ch => {
      const d = ch.problems.filter(isRoadmapItemDone).length;
      const shortTitle = ch.title.replace(/^Chương \d+:\s*/, '').split('(')[0].trim();
      return `<button type="button" class="chapter-pill ${f.chapter === ch.id ? 'active' : ''}" data-rm-ch="${ch.id}" title="${escapeHtml(ch.title)}">
        C${String(ch.num).padStart(2, '0')} · ${escapeHtml(shortTitle.slice(0, 18))}${shortTitle.length > 18 ? '…' : ''}
        <span class="ch-cnt">${d}/10</span>
      </button>`;
    }),
  ].join('');

  root.innerHTML = `
    <div class="container">
      <div class="roadmap-hero">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;">
          <div>
            <h1>🧭 Lộ trình 12 Chuyên đề · 120 Bài tập HSG Tin học THPT (C++17)</h1>
            <p>Tuân thủ trọn vẹn 12 Chương (99 bài học) từ giáo trình <strong>HSG-Tin-THPT-Cpp17-99</strong>. Mỗi chuyên đề gồm đúng <strong>10 bài tập phân cấp Rate tăng dần</strong>: <strong>4 đề tự sáng tác cốt truyện thực tế chấm tự động (15 tests/bài)</strong> + <strong>6 bài tuyển chọn chuẩn từ 6 OJ</strong> (28Tech · NTUCoder · LQDOJ · CSES · VNOJ · LeetCode).</p>
          </div>
          <a href="#/problems" class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);">← Kho 5 Đề thi thử</a>
        </div>
        <div class="roadmap-stats-row">
          <div class="roadmap-stat-box">
            <div class="lbl">Tổng tiến độ lộ trình</div>
            <div class="val">${rm.doneTotal} / ${rm.total} (${Math.round((rm.doneTotal / Math.max(1, rm.total)) * 100)}%)</div>
          </div>
          <div class="roadmap-stat-box">
            <div class="lbl">🏆 Tự sáng tác · Chấm Online</div>
            <div class="val">${rm.origDone} / ${rm.origTotal} AC (720 tests)</div>
          </div>
          <div class="roadmap-stat-box">
            <div class="lbl">🌐 Tuyển chọn 6 OJ</div>
            <div class="val">${rm.ojDone} / ${rm.ojTotal} bài</div>
          </div>
          <div class="roadmap-stat-box">
            <div class="lbl">Thang phân cấp học sinh</div>
            <div class="val">Rate 800 → 2050</div>
          </div>
        </div>
      </div>

      <div class="rating-legend">${legendHtml}</div>

      <div class="chapter-pills" id="rmChapterPills">${chPillsHtml}</div>

      <div class="card" style="padding:12px 14px;margin-bottom:14px;">
        <div class="filter-bar" style="margin-bottom:0;">
          <input id="rmSearch" class="input" style="flex:1;min-width:210px;" placeholder="Tìm tên bài, mã bài, Bài 01..99, thẻ thuật toán..." value="${escapeHtml(f.search)}" />
          <select id="rmKind" class="select">
            <option value="ALL" ${f.kind === 'ALL' ? 'selected' : ''}>Mọi loại bài (120)</option>
            <option value="original" ${f.kind === 'original' ? 'selected' : ''}>🏆 Tự sáng tác · Chấm Online (48)</option>
            <option value="oj" ${f.kind === 'oj' ? 'selected' : ''}>🌐 Tuyển chọn 6 OJ (72)</option>
          </select>
          <select id="rmTier" class="select">
            <option value="ALL" ${f.tier === 'ALL' ? 'selected' : ''}>Mọi mức Rate</option>
            <option value="tier-novice" ${f.tier === 'tier-novice' ? 'selected' : ''}>★ Nhập môn (800–950)</option>
            <option value="tier-basic" ${f.tier === 'tier-basic' ? 'selected' : ''}>★★ Cơ bản (1000–1150)</option>
            <option value="tier-medium" ${f.tier === 'tier-medium' ? 'selected' : ''}>★★★ Trung bình (1200–1350)</option>
            <option value="tier-good" ${f.tier === 'tier-good' ? 'selected' : ''}>★★★★ Khá (1400–1550)</option>
            <option value="tier-hard" ${f.tier === 'tier-hard' ? 'selected' : ''}>★★★★★ Khó (1600–1750)</option>
            <option value="tier-expert" ${f.tier === 'tier-expert' ? 'selected' : ''}>👑 Chuyên sâu (1800–2050)</option>
          </select>
          <select id="rmPlatform" class="select">
            <option value="ALL" ${f.platform === 'ALL' ? 'selected' : ''}>Mọi nền tảng</option>
            <option value="HSG·OJ Tự sáng tác" ${f.platform === 'HSG·OJ Tự sáng tác' ? 'selected' : ''}>🏆 HSG·OJ Tự sáng tác</option>
            <option value="CSES" ${f.platform === 'CSES' ? 'selected' : ''}>CSES</option>
            <option value="VNOJ" ${f.platform === 'VNOJ' ? 'selected' : ''}>VNOJ</option>
            <option value="LQDOJ" ${f.platform === 'LQDOJ' ? 'selected' : ''}>LQDOJ / NTUCoder</option>
            <option value="LeetCode" ${f.platform === 'LeetCode' ? 'selected' : ''}>LeetCode</option>
            <option value="28Tech" ${f.platform === '28Tech' ? 'selected' : ''}>28Tech</option>
          </select>
          <select id="rmStatus" class="select">
            <option value="ALL" ${f.status === 'ALL' ? 'selected' : ''}>Mọi trạng thái</option>
            <option value="todo" ${f.status === 'todo' ? 'selected' : ''}>Chưa hoàn thành</option>
            <option value="done" ${f.status === 'done' ? 'selected' : ''}>Đã hoàn thành</option>
          </select>
          <span id="rmCountBadge" class="tag-chip mono" style="align-self:center;"></span>
        </div>
      </div>

      <div id="roadmapChaptersHost"></div>
    </div>`;

  $('rmSearch').addEventListener('input', e => { state.roadmapFilters.search = e.target.value; renderRoadmapChaptersContainer(); });
  $('rmKind').addEventListener('change', e => { state.roadmapFilters.kind = e.target.value; renderRoadmapChaptersContainer(); });
  $('rmTier').addEventListener('change', e => { state.roadmapFilters.tier = e.target.value; renderRoadmapChaptersContainer(); });
  $('rmPlatform').addEventListener('change', e => { state.roadmapFilters.platform = e.target.value; renderRoadmapChaptersContainer(); });
  $('rmStatus').addEventListener('change', e => { state.roadmapFilters.status = e.target.value; renderRoadmapChaptersContainer(); });

  root.querySelectorAll('[data-rm-ch]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.roadmapFilters.chapter = btn.dataset.rmCh;
      root.querySelectorAll('[data-rm-ch]').forEach(b => b.classList.toggle('active', b === btn));
      renderRoadmapChaptersContainer();
    });
  });

  renderRoadmapChaptersContainer();
}

// ============================================================================
//  PAGE 2: PROBLEMSET (PRESERVES SEARCH INPUT FOCUS)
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
          <span style="font-size:12.5px;color:var(--text-muted);">Mặc định chấm tỷ lệ từng test · 20 test/bài · C++17</span>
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
//  PAGE 3: CONTESTS (PRACTICE TIMER + REAL PROCTORED EXAM MODE)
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
            <button class="btn btn-primary btn-sm" data-start-contest="${ex.id}">⏱ Luyện bấm giờ</button>
            <button class="btn btn-danger btn-sm" data-start-real-exam="${ex.id}">🛡 Thi thật (Chống gian lận)</button>
          </div>
        </div>
        <p style="margin:0 0 12px 0;font-size:13.5px;">${cleanBackticks(ex.roadmapIntro)}</p>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead><tr><th class="tc" style="width:70px;">STT</th><th style="width:120px;">Mã bài</th><th>Tên bài</th><th>Kiến thức trọng tâm</th><th class="tc" style="width:70px;">Điểm</th><th class="tc" style="width:90px;">Kết quả</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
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
  root.querySelectorAll('[data-start-real-exam]').forEach(btn => {
    btn.addEventListener('click', () => openRealExamModal(btn.dataset.startRealExam));
  });
}

// ============================================================================
//  PAGE 4: PROBLEM DETAIL + DRAG SPLITTER + VS CODE CTRL+/ + EDITORIAL FIX
// ============================================================================
function renderProblemDetailPage(probCodeRaw) {
  const info = state.problemsMap.get(probCodeRaw) || state.roadmapProblemsMap.get(probCodeRaw) || state.problemsMap.get('CHIA3');
  if (!info) return;
  const isRoadmap = !!info.isRoadmap;
  const exam = isRoadmap ? info.chapter : info.exam;
  const prob = info.prob;
  const idx = info.idx;
  const testCount = prob.testCount || 20;
  const diffKey = prob.diffClass === 'diff-easy' ? 'easy' : (prob.diffClass === 'diff-med' ? 'med' : 'hard');
  const inRealExam = state.realExam.active && !isRoadmap;
  const unlocked = isRoadmap ? true : isEditorialUnlockedForUser(prob.code);

  const switcher = isRoadmap
    ? info.chapter.problems.filter(p => p.kind === 'original').map((p, i) => `
        <a class="btn btn-sm ${p.code === prob.code ? 'btn-primary' : ''}" href="#/problem/${p.code}">
          #${i + 1} ${p.code} (${p.rating}) ${isRoadmapItemDone(p) ? '✓' : ''}
        </a>`).join('')
    : exam.problems.map((p, i) => `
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
          ${inRealExam ? '' : (isRoadmap
            ? `<a href="#/roadmap/${exam.id}" class="btn btn-sm">← Lộ trình Chương ${String(exam.num).padStart(2, '0')}</a>`
            : `<a href="#/problems" class="btn btn-sm">← Bài tập</a>`)}
          <span style="color:var(--text-muted);font-weight:600;">${isRoadmap ? `Chương ${String(exam.num).padStart(2, '0')}` : `Đề ${exam.num}`}</span>
          <div class="prob-switcher">${switcher}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <div class="zoom-ctrl" title="Phóng to / Thu nhỏ chữ đề bài">
            <span class="zoom-ctrl-label">Đề</span>
            <button type="button" id="btnProbZoomOut" class="zoom-btn" title="Thu nhỏ đề bài">A-</button>
            <button type="button" id="btnProbZoomReset" class="zoom-pct" title="Đặt lại cỡ chữ đề 100%">${formatZoomPct(state.probFontSize, DEFAULT_PROB_FONT)}</button>
            <button type="button" id="btnProbZoomIn" class="zoom-btn" title="Phóng to đề bài">A+</button>
          </div>
          ${(!inRealExam && !isRoadmap && state.engineMode === 'local') ? `<a class="btn btn-sm" href="${state.apiBase}/api/pdf/${exam.id}/exam" target="_blank">📄 PDF Đề ${exam.num}</a>` : ''}
        </div>
      </div>

      <div class="mobile-pane-switcher" id="mobilePaneSwitcher">
        <button type="button" class="mobile-pane-btn ${state.mobilePane === 'statement' ? 'active' : ''}" data-mpane="statement">📄 Đề bài</button>
        <button type="button" class="mobile-pane-btn ${state.mobilePane === 'code' ? 'active' : ''}" data-mpane="code">💻 Code C++17</button>
        <button type="button" class="mobile-pane-btn ${state.mobilePane === 'console' ? 'active' : ''}" data-mpane="console">📊 Kết quả</button>
      </div>

      <div id="probSplitLayout" class="prob-layout" data-mobile-pane="${state.mobilePane}" style="--split-left:${state.splitLeftPct}%;">
        <!-- LEFT COLUMN: PROBLEM / LOCKED EDITORIAL / HISTORY -->
        <section class="problem-card" style="--prob-font-size:${state.probFontSize}px;">
          <h1 style="margin:0 0 8px 0;font-size:20px;color:var(--text-strong);">${isRoadmap ? `Chuyên đề ${String(exam.num).padStart(2, '0')} · ` : `Bài ${idx + 1}. `}${escapeHtml(prob.name)} <span class="mono" style="color:var(--primary);">(${prob.code})</span></h1>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            ${isRoadmap
              ? `<span class="rate-pill ${prob.tierClass}"><span class="elo">Rate ${prob.rating}</span><span>${escapeHtml(prob.tier)}</span></span>
                 <span class="tag-chip mono">${escapeHtml(prob.lesson)}</span>`
              : `<span class="badge badge-${diffKey}">${escapeHtml(prob.diffLabel)}</span>`}
            <span class="tag-chip mono">Điểm: ${prob.points}</span>
            <span class="tag-chip mono">${testCount} tests</span>
            <span class="tag-chip mono">TL: ${prob.timeLimit}</span>
            <span class="tag-chip mono">ML: ${prob.memLimit}</span>
            <span class="tag-chip mono">${prob.code}.INP / .OUT</span>
          </div>

          <div class="sub-tabs">
            <button class="sub-tab ${state.activeProblemTab === 'statement' ? 'active' : ''}" data-ptab="statement">Đề bài</button>
            ${inRealExam ? '' : `
              <button class="sub-tab ${state.activeProblemTab === 'editorial' ? 'active' : ''}" data-ptab="editorial">${isRoadmap ? '💡 Gợi ý &amp; Code mẫu (Ẩn/Hiện)' : (unlocked ? '🔓 Đáp án &amp; Code Subtask' : '🔒 Đáp án (Đang khóa)')}</button>
              <button class="sub-tab ${state.activeProblemTab === 'mysubs' ? 'active' : ''}" data-ptab="mysubs">Bài nộp bài này</button>
            `}
          </div>

          <div class="problem-zoom-content">
            <div id="ptab-statement" style="display:${state.activeProblemTab === 'statement' ? 'block' : 'none'};">
              ${cleanBackticks(prob.statementHtml)}
              <div class="sec-h">Dữ liệu vào (${prob.code}.INP)</div>
              <ul style="margin:4px 0 8px 0;padding-left:20px;">${cleanBackticks(prob.inputHtml)}</ul>
              <div class="sec-h">Kết quả ra (${prob.code}.OUT)</div>
              <ul style="margin:4px 0 8px 0;padding-left:20px;">${cleanBackticks(prob.outputHtml)}</ul>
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

          <div id="ptab-mysubs" style="display:${(!inRealExam && state.activeProblemTab === 'mysubs') ? 'block' : 'none'};"></div>
        </section>

        <!-- DRAGGABLE VERTICAL SPLIT RESIZER -->
        <div id="splitResizer" class="split-resizer" title="Kéo qua lại để đổi độ rộng khung Đề & Code (nháy đúp để đặt lại)"></div>

        <!-- RIGHT COLUMN: CODEMIRROR C++17 EDITOR + JUDGE RESULTS -->
        <section id="ideColumn" class="ide-column${state.ideFullscreen ? ' ide-fullscreen' : ''}">
          <div class="ide-card ide-editor-card">
            <div class="ide-toolbar">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge badge-med mono">C++17 · ${prob.code}</span>
                <select id="scoreModeSel" class="select" style="padding:4px 8px;font-size:12px;">
                  <option value="test" ${state.scoreMode === 'test' ? 'selected' : ''}>Chấm tỷ lệ từng test (Mặc định)</option>
                  <option value="subtask" ${state.scoreMode === 'subtask' ? 'selected' : ''}>Chấm Subtask OI (All-or-Nothing)</option>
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
                <button type="button" id="btnToggleFullscreen" class="btn btn-sm ${state.ideFullscreen ? 'btn-fullscreen-active' : ''}" title="Phóng to tối đa màn hình code">
                  ${state.ideFullscreen ? '⤡ Thu gọn' : '⛶ Phóng to'}
                </button>
                <button type="button" id="btnInsertTpl" class="btn btn-sm">Khung mẫu</button>
                ${inRealExam ? '' : `
                  <label class="btn btn-sm" style="cursor:pointer;">
                    Tải .cpp
                    <input id="uploadCppFile" type="file" accept=".cpp,.cc,.cxx,.txt" hidden />
                  </label>
                `}
                <button type="button" id="btnRunCode" class="btn btn-sm btn-success">▶ Chạy thử</button>
                <button type="button" id="btnSubmitCode" class="btn btn-sm btn-primary">🚀 Nộp bài (${testCount} tests)</button>
              </div>
            </div>
            <div id="codeEditorHost" style="--code-font-size:${state.codeFontSize}px;"></div>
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

          <div id="ideConsoleCard" class="ide-card ide-console-card${state.consoleCollapsed ? ' console-collapsed' : ''}" style="padding:12px 15px;">
            <div class="console-hdr-row" style="border-bottom:1px solid var(--border);margin-bottom:10px;padding-bottom:8px;">
              <div class="sub-tabs" style="margin:0;padding:0;border:none;">
                <button class="sub-tab ${state.activeConsoleTab === 'verdict' ? 'active' : ''}" data-ctab="verdict">Kết quả chấm ${testCount} Test &amp; Subtask</button>
                <button class="sub-tab ${state.activeConsoleTab === 'custom' ? 'active' : ''}" data-ctab="custom">Chạy thử Ví dụ / Custom Input</button>
              </div>
              <button type="button" id="btnToggleConsole" class="btn btn-sm" style="display:${state.ideFullscreen ? 'inline-flex' : 'none'};">
                ${state.consoleCollapsed ? '▴ Hiện bảng kết quả' : '▾ Ẩn bảng kết quả'}
              </button>
            </div>

            <div class="console-body-wrap">
              <div id="ctab-verdict" style="display:${state.activeConsoleTab === 'verdict' ? 'block' : 'none'};">
                <div style="text-align:center;color:var(--text-muted);padding:16px 8px;">
                  Dán hoặc viết mã C++17 (<code class="inline">Ctrl+/</code> comment nhanh chuẩn VS Code · <code class="inline">Ctrl+S</code> lưu nháp) rồi bấm <strong>🚀 Nộp bài (${testCount} tests)</strong>!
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
  bindSplitResizer();

  // Mount CodeMirror 5 C++17 Editor with Syntax Highlighting, VS Code Ctrl+/ & Ctrl+S!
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

  // Single authoritative Ctrl+/ (Cmd+/) VS Code line-comment handler (immune to double-fire & IME layouts)
  state.cmEditor.on('keydown', (cmInst, e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === '/' || e.code === 'Slash' || e.code === 'NumpadDivide')) {
      e.codemirrorIgnore = true;
      e.preventDefault();
      e.stopPropagation();
      toggleLineCommentVSCode(cmInst);
    }
  });

  state.cmEditor.on('change', () => {
    const val = state.cmEditor.getValue();
    localStorage.setItem(STORAGE_CODE_PREFIX + prob.code, val);
    if (state.realExam.active) {
      scheduleLiveExamCodeSync(prob.code, val);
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
      const txt = prob.samples[Number(btn.dataset.copyIn)].inp;
      state.realExam.internalClipboard = txt;
      navigator.clipboard?.writeText(txt);
      showToast('📋 Đã sao chép Input ví dụ', 'ok', 1500);
    });
  });
  root.querySelectorAll('[data-copy-out]').forEach(btn => {
    btn.addEventListener('click', () => {
      const txt = prob.samples[Number(btn.dataset.copyOut)].out;
      state.realExam.internalClipboard = txt;
      navigator.clipboard?.writeText(txt);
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
  if ($('uploadCppFile')) {
    $('uploadCppFile').addEventListener('change', async e => {
      const f = e.target.files?.[0];
      if (!f) return;
      state.cmEditor.setValue(await f.text());
      e.target.value = '';
    });
  }
  $('btnRunCode').addEventListener('click', () => handleRunSample(prob));
  $('btnSubmitCode').addEventListener('click', () => handleSubmit20Tests(exam, prob));

  if (!inRealExam && state.activeProblemTab === 'editorial') renderEditorialTab(prob);
  if (!inRealExam && state.activeProblemTab === 'mysubs') renderProblemSubsTab(prob);
  if (state.lastVerdict && state.lastVerdict.probCode === prob.code) renderVerdictUI(state.lastVerdict);
  if (state.ideFullscreen) setIdeFullscreen(true);
}

function switchConsoleTab(tab) {
  state.activeConsoleTab = tab;
  document.querySelectorAll('[data-ctab]').forEach(b => b.classList.toggle('active', b.dataset.ctab === tab));
  if ($('ctab-verdict')) $('ctab-verdict').style.display = tab === 'verdict' ? 'block' : 'none';
  if ($('ctab-custom')) $('ctab-custom').style.display = tab === 'custom' ? 'block' : 'none';
}

// --------------------- Editorial Tab (FIXED FULL-HEIGHT RENDERING — ZERO CLIPPING!) ---------------------
async function renderEditorialTab(prob) {
  const host = $('ptab-editorial');
  if (!host) return;
  if (state.realExam.active) {
    host.innerHTML = `<div class="callout warn"><div class="callout-title">🛡 Đáp án bị khóa hoàn toàn trong Phòng Thi Thật</div></div>`;
    return;
  }

  // Roadmap Original Problem: Interactive Hidden-by-Default Subtask Hints + C++17 Reference Code Spoilers!
  if (prob.isRoadmap) {
    const hintsHtml = (prob.subtaskHints || []).map((sh, i) => `
      <div class="spoiler-box">
        <button type="button" class="spoiler-btn" data-rm-spoiler>
          <span>💡 Gợi ý ${escapeHtml(sh.label)} <span class="tag-chip mono" style="margin-left:6px;">${cleanBackticks(sh.complexity)}</span></span>
          <span class="spoiler-arrow">▼</span>
        </button>
        <div class="spoiler-body">${cleanBackticks(sh.hint)}</div>
      </div>`).join('');

    host.innerHTML = `
      <div class="callout">
        <div class="callout-title">🧭 Tự luyện tư duy trước khi mở gợi ý!</div>
        <p style="margin:0;font-size:13px;">Mọi gợi ý Subtask và Code mẫu C++17 bên dưới đều được <strong>ẩn mặc định</strong>. Hãy thử tự suy nghĩ và nộp bài trước, chỉ bấm mở từng mức gợi ý khi thật sự bí hướng!</p>
      </div>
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
      <div class="sec-h">Code mẫu C++17 chuẩn (Full 100% · Đã kiểm chứng 15/15 tests)</div>
      <div class="spoiler-box">
        <button type="button" class="spoiler-btn" data-rm-spoiler data-rm-code-spoiler="1">
          <span>💻 Bấm để Hiện / Ẩn Code mẫu C++17 bài ${escapeHtml(prob.code)}</span>
          <span class="spoiler-arrow">▼</span>
        </button>
        <div class="spoiler-body" style="padding:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="tag-chip mono">C++17 · ${escapeHtml(prob.code)} · Full 100%</span>
            <span style="display:inline-flex;gap:6px;">
              <button type="button" class="btn btn-sm" id="btnCopyRmSol">📋 Copy Code</button>
              <button type="button" class="btn btn-sm btn-soft" id="btnLoadRmSol">↗ Nạp vào Editor</button>
            </span>
          </div>
          <div class="cm-readonly-wrap cm-editorial-snippet">
            <div class="cm-readonly-host" id="rmSolCodeHost"></div>
          </div>
        </div>
      </div>`;

    renderMath(host);
    host.querySelectorAll('[data-rm-spoiler]').forEach(btn => {
      btn.addEventListener('click', () => {
        const box = btn.closest('.spoiler-box');
        if (!box) return;
        box.classList.toggle('open');
        if (box.classList.contains('open')) {
          renderMath(box);
          if (btn.dataset.rmCodeSpoiler) {
            const cmHost = $('rmSolCodeHost');
            if (cmHost && !cmHost._cm) {
              const isDark = document.body.classList.contains('dark-theme');
              cmHost._cm = window.CodeMirror(cmHost, {
                value: prob.codeCpp || '',
                mode: 'text/x-c++src',
                theme: isDark ? 'dracula' : 'eclipse',
                readOnly: true,
                lineNumbers: true,
                viewportMargin: Infinity,
              });
              requestAnimationFrame(() => cmHost._cm.refresh());
            } else if (cmHost && cmHost._cm) {
              requestAnimationFrame(() => cmHost._cm.refresh());
            }
          }
        }
      });
    });

    $('btnCopyRmSol')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(prob.codeCpp || '');
      showToast('📋 Đã sao chép code mẫu C++17', 'ok', 1600);
    });
    $('btnLoadRmSol')?.addEventListener('click', () => {
      state.cmEditor?.setValue(prob.codeCpp || '');
      if (window.innerWidth <= 960) switchMobilePane('code');
      showToast('↗ Đã nạp code mẫu vào trình soạn thảo', 'ok', 1600);
    });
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
  if (prob.isRoadmap) {
    const list = Array.isArray(state.roadmapSubs[prob.code]) ? state.roadmapSubs[prob.code] : [];
    if (!list.length) {
      host.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:20px;">Bạn chưa nộp bài ${prob.code} trên trình duyệt này. Hãy code và bấm Nộp bài để chấm ${prob.testCount || 15} bộ test!</p>`;
      return;
    }
    host.innerHTML = `
      <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Lưu tối đa 12 lượt nộp gần nhất của bài luyện tập ${prob.code} trên thiết bị này (0 Firestore reads).</div>
      <div class="table-scroll-wrap">
        <table class="oj-table">
          <thead><tr><th>Thời gian</th><th class="tc">Kết quả</th><th class="tc">Điểm</th><th class="tc">Tests</th><th class="tc">Code</th></tr></thead>
          <tbody>${list.map((s, i) => `
            <tr>
              <td style="font-size:12px;">${new Date(s.createdAt).toLocaleString('vi-VN')}</td>
              <td class="tc"><span class="badge badge-${s.verdict}">${s.verdict}</span></td>
              <td class="tc mono"><strong>${Number(s.earnedPoints).toFixed(2)}/${Number(s.maxPoints).toFixed(2)}</strong></td>
              <td class="tc mono">${s.acTests}/${s.totalTests}</td>
              <td class="tc"><button type="button" class="btn btn-sm btn-soft" data-open-rm-sub="${i}">Xem</button></td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
    host.querySelectorAll('[data-open-rm-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sub = list[Number(btn.dataset.openRmSub)];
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
    return;
  }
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
      <div class="table-scroll-wrap">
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
        </table>
      </div>`;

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
  if (state.realExam.active && state.realExam.lockedByViolation) return;
  const code = state.cmEditor?.getValue() || '';
  const customInput = $('customInTa')?.value || '';
  if (!code.trim()) return;

  if (state.consoleCollapsed) setConsoleCollapsed(false);
  if (window.innerWidth <= 960 && !state.ideFullscreen) switchMobilePane('console');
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
  if (state.realExam.active && state.realExam.lockedByViolation) return;
  const code = state.cmEditor?.getValue() || '';
  if (!code.trim()) return;
  const scoreMode = $('scoreModeSel')?.value || 'test';
  state.scoreMode = scoreMode;
  const strictFileIO = $('strictFileIoChk')?.checked || false;
  const studentName = state.user ? state.user.username : 'Khach';

  const testCount = prob.testCount || 20;
  const isRoadmap = !!prob.isRoadmap;
  if (state.consoleCollapsed) setConsoleCollapsed(false);
  if (window.innerWidth <= 960 && !state.ideFullscreen) switchMobilePane('console');
  switchConsoleTab('verdict');
  const btn = $('btnSubmitCode');
  btn.disabled = true;
  btn.innerHTML = `<span class="spinner"></span> Đang chấm ${testCount} tests...`;
  $('ctab-verdict').innerHTML = `
    <div style="text-align:center;padding:20px;">
      <div style="font-weight:700;color:var(--primary);margin-bottom:8px;" id="judgeProgressText">
        Đang biên dịch C++17 và chấm ${testCount} bộ test (${scoreMode === 'test' ? 'Tỷ lệ từng test' : 'Subtask OI'}) cho bài ${prob.code}...
      </div>
      <div class="progress-bar" style="max-width:360px;margin:0 auto;height:8px;">
        <div id="judgeProgressFill" class="progress-fill" style="width:12%;background:var(--primary);"></div>
      </div>
    </div>`;

  try {
    let record;
    if (state.engineMode === 'local') {
      const endpoint = isRoadmap ? `${state.apiBase}/api/submit-suite` : `${state.apiBase}/api/submit`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: exam.id, probCode: prob.code, studentName, code, scoreMode, strictFileIO }),
      });
      record = await res.json();
      if (!res.ok) throw new Error(record.error || 'Lỗi chấm bài Local');
    } else {
      const suiteUrl = isRoadmap ? `./data/roadmap_tests/${prob.code}.json` : `./data/cloud_tests/${prob.code}.json`;
      const suiteRes = await fetch(suiteUrl);
      if (!suiteRes.ok) throw new Error(`Không tải được bộ test ${prob.code} (HTTP ${suiteRes.status})`);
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
          stPts = scoreMode === 'subtask'
            ? (stAc === stTests.length ? sd.points : 0)
            : Number((sd.points * (stAc / stTests.length)).toFixed(2));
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
    btn.innerHTML = `🚀 Nộp bài (${testCount} tests)`;

    if (isRoadmap) {
      recordRoadmapLocalSubmission(prob, record);
      if (state.route.page === 'problem' && state.activeProblemTab === 'mysubs') {
        renderProblemSubsTab(prob);
      }
      if (record.verdict === 'AC') {
        showToast(`🎉 AC 100%! Đã đánh dấu hoàn thành ${prob.code} trong Lộ trình`, 'ok', 2800);
      }
    } else if (state.user) {
      // Sync official exam submission + score to Hybrid Firebase (and Live Proctor if in Real Exam!)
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

      recordCloudSubmission(state.user, record)
        .then(res => {
          if (res && res.updatedProfile) {
            state.user = res.updatedProfile;
            updateEditorialTabBadge(prob.code);
          }
          state.problemSubsCache.delete(prob.code);
          if (state.route.page === 'problem' && state.activeProblemTab === 'mysubs' && !state.realExam.active) {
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
    btn.innerHTML = `🚀 Nộp bài (${testCount} tests)`;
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
//  SCROLLABLE SUBMISSION CODE MODAL (COPY · LOAD · ZOOM · 20-TEST TAB)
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
//  PAGE 7: ADMIN TEACHER CONTROL PANEL (LOCKS, QUOTA & SECURITY)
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
          <h2 class="card-title">⚡ Tối ưu Quota Hybrid Firebase (RTDB + Firestore) &amp; Giám sát thi</h2>
          <div style="display:flex;gap:8px;align-items:center;">
            <span class="quota-pill">Tiết kiệm &gt;95% Firestore Reads</span>
            <a href="#/proctor" class="btn btn-sm btn-danger">👁 Mở Phòng Giám Sát Trực Tiếp →</a>
          </div>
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
            <div class="stat-sub">Locks · Top 50 · Subs · Giám sát</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Cache Hits cục bộ</div>
            <div class="stat-value" style="color:var(--warn);">${qStats.cacheHits}</div>
            <div class="stat-sub">Profile · Đáp án · Code nộp</div>
          </div>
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
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead><tr><th>Đề</th><th>Mã bài</th><th>Tên bài</th><th class="tc">Trạng thái</th><th class="tc">Thao tác</th></tr></thead>
            <tbody>${probRows.join('')}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-hdr"><h2 class="card-title">Quản lý tài khoản học sinh (${users.length})</h2></div>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead><tr><th>Username</th><th>Họ tên</th><th class="tc">Vai trò</th><th class="tc">Quyền xem đáp án</th><th class="tc">Thao tác</th></tr></thead>
            <tbody>${userRows}</tbody>
          </table>
        </div>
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

  const ex = state.exams.find(x => x.id === activeSession.examId);
  const examProbs = ex ? ex.problems.map(p => p.code) : [activeSession.activeProb];
  if (!state.proctorViewingProb || !examProbs.includes(state.proctorViewingProb)) {
    state.proctorViewingProb = activeSession.activeProb || examProbs[0];
  }

  const totalExamPts = examProbs.reduce((sum, code) => sum + Number((activeSession.scores || {})[code] || 0), 0);
  $('proctorHeaderMeta').innerHTML = `
    <div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <h3 style="margin:0;color:var(--text-strong);font-size:17px;">${escapeHtml(activeSession.displayName || activeSession.username)}</h3>
        <span class="mono" style="font-size:12.5px;color:var(--text-muted);">@${escapeHtml(activeSession.username)}</span>
        ${proctorStatusBadge(activeSession.status)}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
        <span class="tag-chip mono">${escapeHtml(activeSession.examId)}</span>
        <span class="tag-chip mono">Đang mở: ${escapeHtml(activeSession.activeProb)}</span>
        <span class="tag-chip mono">Còn lại: ${formatSecHms(activeSession.timeLeftSec)}</span>
        <span class="tag-chip mono">Điểm đề: ${totalExamPts.toFixed(2)}/20</span>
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

    // 2. Real Exam Anti-Cheat Shortcut Interception (F12, DevTools, View Source, Print)
    if (state.realExam.active) {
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
      if ($('subDetailModal')?.classList.contains('open')) {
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

  // Real Exam Anti-Cheat: Track internal copies so internal paste works while external paste is blocked
  document.addEventListener('copy', () => {
    if (!state.realExam.active) return;
    const cmSel = state.cmEditor?.getSelection();
    const winSel = window.getSelection?.()?.toString() || '';
    state.realExam.internalClipboard = cmSel || winSel || '';
  });
  document.addEventListener('cut', () => {
    if (!state.realExam.active) return;
    state.realExam.internalClipboard = state.cmEditor?.getSelection() || '';
  });

  // Real Exam Anti-Cheat: Block external file/text drop
  window.addEventListener('drop', (e) => {
    if (!state.realExam.active) return;
    e.preventDefault();
    recordRealExamViolation('external_drop', 'Cố kéo thả tệp/văn bản từ bên ngoài vào phòng thi', { showOverlay: false });
  }, true);

  // Real Exam Anti-Cheat: Fullscreen exit detection
  document.addEventListener('fullscreenchange', () => {
    if (!state.realExam.active) return;
    updateRealExamBannerUI();
    if (!document.fullscreenElement) {
      recordRealExamViolation('exit_fullscreen', 'Đã thoát khỏi chế độ Toàn màn hình trong khi đang thi!', {
        showOverlay: true,
        cooldownMs: 0,
      });
    } else if (!state.realExam.lockedByViolation) {
      hideExamLockOverlay();
      if (state.user) {
        syncLiveExamState(state.user.uid, { fullscreen: true, tabVisible: !document.hidden }).catch(() => {});
      }
    }
  });

  // Real Exam Anti-Cheat: Tab switch / Window blur detection
  document.addEventListener('visibilitychange', () => {
    if (!state.realExam.active) return;
    if (document.hidden) {
      recordRealExamViolation('tab_switch', 'Chuyển sang tab hoặc ứng dụng khác trong lúc thi', { showOverlay: true });
    } else if (state.user) {
      syncLiveExamState(state.user.uid, { tabVisible: true }).catch(() => {});
    }
  });

  window.addEventListener('blur', () => {
    if (!state.realExam.active) return;
    // Slight delay so legitimate fullscreen prompt transitions aren't false-flagged
    setTimeout(() => {
      if (state.realExam.active && !document.hasFocus()) {
        recordRealExamViolation('window_blur', 'Cửa sổ phòng thi bị mất tiêu điểm (chuyển sang cửa sổ khác)', { showOverlay: true });
      }
    }, 250);
  });

  // Load public problem catalog + 12-Chapter 120-Problem Roadmap in parallel
  const [res, rmRes] = await Promise.all([
    fetch('./data/problems.json'),
    fetch('./data/roadmap.json').catch(() => null),
  ]);
  state.exams = await res.json();
  for (const ex of state.exams) {
    ex.problems.forEach((p, idx) => state.problemsMap.set(p.code, { exam: ex, prob: p, idx }));
  }
  if (rmRes && rmRes.ok) {
    state.roadmapData = await rmRes.json();
    for (const ch of (state.roadmapData.chapters || [])) {
      state.roadmapChaptersMap.set(ch.id, ch);
      let origIdx = 0;
      for (const p of ch.problems) {
        if (p.kind === 'original') {
          p.isRoadmap = true;
          state.roadmapProblemsMap.set(p.code, { chapter: ch, prob: p, idx: origIdx++, isRoadmap: true });
        }
      }
    }
  }

  // Bind global delegated auth clicks
  $('authArea').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'open-auth') openAuthModal('login');
    else if (btn.dataset.action === 'logout') {
      if (state.realExam.active) await endRealExam('finished');
      await logoutUser();
      clearClientCaches();
      state.problemSubsCache.clear();
    }
  });

  // Bind Real Exam Modal, Banner & Overlay Controls
  $('btnCloseRealExamRules').addEventListener('click', () => $('realExamRulesModal').classList.remove('open'));
  $('btnCancelRealExam').addEventListener('click', () => $('realExamRulesModal').classList.remove('open'));
  $('btnConfirmStartRealExam').addEventListener('click', () => {
    const dur = Number($('realExamDurationSel').value) || 180;
    const maxV = Number($('realExamMaxViolSel').value) || 5;
    if (state.pendingRealExamId) startRealExam(state.pendingRealExamId, dur, maxV);
  });
  $('btnFinishRealExam').addEventListener('click', () => endRealExam('finished'));
  $('btnOverlayFinishExam').addEventListener('click', () => endRealExam('finished'));

  const reEnterFs = async () => {
    await tryRequestFullscreenSafe(350);
    if (!state.realExam.lockedByViolation) hideExamLockOverlay();
    updateRealExamBannerUI();
  };
  $('btnRealExamReFullscreen').addEventListener('click', reEnterFs);
  $('btnOverlayReturnFs').addEventListener('click', reEnterFs);

  // Bind global controls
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

  subscribeAuth(prof => {
    state.user = prof;
    renderAuthHeader();
    if (state.route.page !== 'problem') renderCurrentPage();
    else {
      const code = state.route.param || 'CHIA3';
      updateEditorialTabBadge(code);
      if (state.activeProblemTab === 'editorial' && !state.realExam.active) {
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
      if (state.activeProblemTab === 'editorial' && !state.realExam.active) {
        const info = state.problemsMap.get(code);
        if (info) renderEditorialTab(info.prob);
      }
    }
  });

  renderAuthHeader();
  renderCurrentPage();
}

init();
