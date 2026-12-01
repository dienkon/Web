/**
 * KAV Auto Study v6.0 - Ultimate Toán 12 Mastery, Auto Video 100% & In-Page Controller
 * v6.0 fixes:
 *  - Intro splash ("Hãy cùng bắt đầu nào!") is NEVER treated as a summary screen anymore
 *    (findIntroStartButton / findSummaryRedoButton are strictly disjoint, summary requires
 *    questionsCompletedInCurrentSet >= 1 or an explicit summary heading/score badge).
 *  - 100% detection never reads the sidebar "Thành thạo • 100%" text.
 *  - Learned cache moved to kavLearnedCache_v6 (old poisoned v4 cache discarded) + value validation.
 * Features:
 *  - Real In-Page SPA Clicking (clicks sidebar / unit-page links directly, zero tab switching!).
 *  - Full Mastery ("Tinh thông full"): Exercises (/e/) + Quizzes (/quiz/) + Unit Tests (/test/) + Course Challenge.
 *  - Auto Watch Video 100% (/v/): Plays YouTube iframe to 100%, tracks progress, syncs & clicks next video!
 *  - Auto Read Article (/a/): Smoothly scrolls articles for 100% completion checkmark.
 *  - Step-by-Step Hint Learner ("Hiển thị các bước" -> "Xem thêm gợi ý" -> fills answer & retries to 100%).
 *  - Native Android IME/Enter Commit Hook (window.KAVNativeAndroid) so inputs submit reliably every time.
 */
(function () {
  'use strict';

  if (window.__KAV_CONTENT_LOADED__) return;
  window.__KAV_CONTENT_LOADED__ = true;

  const STATE_SCHEMA_VERSION = 14;
  const LEARNED_CACHE_KEY = 'kavLearnedCache_v6';
  const LEGACY_LEARNED_CACHE_KEYS = ['kavLearnedCache', 'kavLearnedCache_v4', 'kavLearnedCache_v5'];
  const PROGRESS_STORE_KEY = 'kavCourseProgress_v7';
  const PROGRESS_BY_ACCOUNT_KEY = 'kavCourseProgressByAccount_v7';
  const ANALYTICS_STORE_KEY = 'kavAnalytics_v7';
  const FAILED_NOTES_STORE_KEY = 'kavFailedNotes_v7';
  const MIN_HASH_SEED_CHARS = 15;
  const TARGET_EXERCISE_URL =
    window.KAVCurriculum?.DEFAULT_INTEGRATION_URL ||
    'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration';

  const DEFAULT_STATE = {
    stateVersion: STATE_SCHEMA_VERSION,
    isRunning: true,
    playlistScope: 'single_current',
    masteryStrategy: 'sequential', // 'sequential' (Mặc định: Từng bài nhỏ -> cuối) | 'leapfrog' (Nhảy cóc: KT nhỏ -> KT lớn)
    loopsPerExercise: 1,
    require100Percent: true,
    neverUseHints: true,
    autoHintSkipAfter5Fails: false,
    stopOnUnknownQuestion: false,
    maxWrongBeforeHintSkip: 5,
    autoLearnFromHintAfter5Fails: true,
    skipMasteredItems: true,
    videoSpeed: 2.0,
    forceDesktopMode: true,
    alwaysOpenSidebar: true,
    expanded: false,
    uiScale: 1.0,
    panelWidth: 405,
    activeTab: 'ctrl',
    currentExLoops: 0,
    mode: 'solve_100_mastery', // 'solve_100_mastery' | 'time_farm_integral' | 'article_auto_100' | 'video_auto_100' | 'skip_only'
    minThinkSec: 5,
    maxThinkSec: 15,
    targetDurationMin: 0,
    stopMode: 'none', // 'none' | 'duration' | 'datetime'
    stopBaseElapsedMs: 0,
    stopAtTimestamp: 0,
    keepAwake: true,
    nightMode: false,
    autoLoginEnabled: false,
    kavAccountUser: '',
    kavAccountPass: '',
    savedKavAccounts: [],
    pendingAutoLogin: false,
    returnUrlAfterLogin: '',
    geminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
    geminiCustomModel: '',
    geminiMode: 'fallback', // 'off' | 'fallback' | 'verify' | 'primary'
    geminiThinkingLevel: 'low',
    lockedUrl: TARGET_EXERCISE_URL,
    minimized: false,
    sessionStartedAt: Date.now(),
    accumulatedMs: 0,
    courseTabPrefs: {
      gradeFilter: 'toan12',
      kindFilter: 'all',
      chapterFilter: 'all',
      statusFilter: 'all',
      searchQuery: '',
      scrollTop: 0
    },
    statsGradeFilter: 0,
    selectedVideoStatsGrade: 0,
    notesStatusFilter: 'all',
    notesGradeFilter: 'all',
    stats: {
      solved: 0,
      firstTrySolved: 0,
      wrongAttempts: 0,
      geminiSolved: 0,
      skipped: 0,
      loops: 0,
      videosWatched: 0,
      articlesRead: 0,
      exercisesVisited: 0,
      streak: 0,
      bestStreak: 0
    }
  };

  let state = structuredClone(DEFAULT_STATE);
  let loginPageAttemptCount = 0;
  let lastLoginAttemptTs = 0;
  let currentOverlayZoom = 1;
  let activeWorkerTask = null; // { sessionId, tabId, slot, role, slug, url, title, kind }
  let lastWorkerHeartbeatMs = 0;
  let cachedParallelSnapshot = null;

  function isLicenseUnlocked() {
    return true;
  }
  let learnedCache = {};
  let courseProgressMap = {}; // slug -> { slug, kind, pct, status, label, completed, source, updatedAt }
  let courseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
  let courseProgressByAccount = {}; // accountKey -> { accountKey, accountLabel, isLoggedIn, items, mastery, updatedAt }
  let activeAccount = { key: '', kaid: '', username: '', nickname: '', label: 'Đang nhận diện...', isLoggedIn: false };
  let dynamicCourseCatalog = []; // dynamically discovered items from ContentRouteCourseData
  let analyticsData = {
    daily: {}, // YYYY-MM-DD -> { solved, firstTry, wrong, gemini, videos, articles, studySec }
    recent: [], // [{ ts, icon, title, pct, kind }]
    errorStats: {
      totalWrong: 0,
      byGrade: { '10': 0, '11': 0, '12': 0 },
      byWidget: {},
      byExercise: {} // slug -> { slug, title, grade, chapter, url, wrongCount, lastAt }
    },
    totalStudySec: 0,
    lastSavedAt: 0
  };
  let failedNotesList = []; // Persistent Wrong-Question Notebook (Sổ tay Ghi chú & Học lại câu sai)
  let questionAttemptState = {
    key: '',
    wrongCount: 0,
    triedAnswers: [],
    attemptsLog: [],
    notedWithoutHint: false
  };
  let skippedWithoutLearnInCurrentSet = false;
  let currentSetMistakes = 0;
  let questionsCompletedInCurrentSet = 0;
  let consecutivePerfectSetsOnSlug = 0;
  let consecutiveSkippedSetsOnSlug = 0;
  let consecutiveProgressSlug = '';
  let setTrackingPath = location.pathname;
  let completedUrlStamp = '';
  let isBusy = false;
  let skipCurrentWaitFlag = false;
  let currentStatus = 'Đang khởi động KAV Pro v8.0...';
  let miniSummaryText = 'Sẵn sàng';
  let currentMathPreview = '👑 KAV Pro v8.0: Toán 12 100% (0 Gợi ý) • Tinh thông Từng bài / Nhảy cóc • Chia màn hình • Key 0-Read';
  let thinkProgressPct = 0;
  let lastTickTs = 0;
  let idleWithoutButtonsCount = 0;
  let reqCounter = 0;
  let clickTokenCounter = 0;
  const pendingBridgeReqs = new Map();

  // Live Console, Course Catalog & Wrong-Question Notebook UI State
  const MAX_CONSOLE_LOGS = 400;
  let consoleLogs = [];
  let consoleFilter = 'ALL';
  let catalogKindFilter = 'all'; // 'all' | 'e' | 'qt' | 'a' | 'v'
  let catalogChapterFilter = 'all'; // 'all' | '1' | '2' | '3' | '4' | '0'
  let catalogStatusFilter = 'all'; // 'all' | 'todo' | 'done'
  let catalogGradeFilter = 'toan12'; // 'toan10' | 'toan11' | 'toan12' | 'videos_lop_11' ... 'videos_all_6_12'
  let statsGradeFilter = 0; // 0 = auto detect from current URL (10, 11, or 12)
  let selectedVideoStatsGrade = 0; // 6..12 expanded grade in 7-grade video duration table (0 = active grade)
  let notesStatusFilter = 'all'; // 'all' | 'todo' | 'reviewed'
  let notesGradeFilter = 'all'; // 'all' | '10' | '11' | '12'
  let vlistSearchQuery = '';
  let vlistScrollSaveTimer = null;
  let lastRenderedVlistSig = '';
  let lastRenderedStatsSig = '';
  let lastRenderedNotesSig = '';
  let isExhaustiveScanning = false;
  const completedVideoSlugSet = new Set();

  function escapeHtmlSafe(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function kavPushLog(tag, msg) {
    const now = new Date();
    const pad = (n, l = 2) => String(n).padStart(l, '0');
    const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${pad(now.getMilliseconds(), 3)}`;
    consoleLogs.push({ ts, tag, msg: String(msg || '') });
    if (consoleLogs.length > MAX_CONSOLE_LOGS) consoleLogs.shift();
    try {
      if (tag === 'ERR') console.error(`[KAV ${ts}] [${tag}] ${msg}`);
      else console.log(`[KAV ${ts}] [${tag}] ${msg}`);
    } catch (_) {}
    renderConsolePaneIfVisible();
  }

  function isMobileHardwareEnv() {
    if (window.KAVNativeAndroid) return true;
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
    // CRITICAL: Never treat touchscreen Windows/Mac/Linux laptops (e.g. 1920x1080 XPS) as mobile!
    if (/Windows NT|Macintosh|Mac OS X|Linux x86_64|Win64|WOW64/i.test(ua)) return false;
    const sw = window.screen?.width || 1920;
    const sh = window.screen?.height || 1080;
    const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    return isCoarse && navigator.maxTouchPoints > 0 && Math.min(sw, sh) <= 600;
  }

  function applyDesktopModeAndResponsiveScale() {
    const mob = isMobileHardwareEnv();
    if (state.forceDesktopMode !== false && mob) {
      try {
        let meta = document.querySelector('meta[name="viewport"]');
        if (!meta) {
          meta = document.createElement('meta');
          meta.name = 'viewport';
          (document.head || document.documentElement).appendChild(meta);
        }
        const sw = Math.min(window.screen?.width || 390, window.screen?.height || 844);
        const initScale = Math.max(0.24, Math.min(0.65, sw / 1360)).toFixed(3);
        const desired = `width=1360, initial-scale=${initScale}, minimum-scale=0.18, maximum-scale=3.0, user-scalable=yes`;
        if (meta.getAttribute('content') !== desired) {
          meta.setAttribute('content', desired);
          kavPushLog('DOM', '🖥️ Đã chuyển Mobile sang Chế độ Máy tính (1360px) để luôn mở Sidebar KAV');
        }
      } catch (_) {}
    }
    const overlayEl = document.getElementById('kav-auto-overlay');
    if (overlayEl && overlayEl.classList) {
      const cssW = Math.max(320, window.innerWidth || document.documentElement?.clientWidth || 1024);
      const cssH = Math.max(480, window.innerHeight || document.documentElement?.clientHeight || 800);
      const useMobileDesktopScale = mob && cssW >= 560;
      const userScale = Math.max(0.75, Math.min(1.45, Number(state.uiScale) || 1.0));
      const userWidth = Math.max(320, Math.min(760, Number(state.panelWidth) || 405));
      overlayEl.classList.toggle('kav-mobile-desktop', useMobileDesktopScale);
      overlayEl.classList.toggle('kav-expanded', Boolean(state.expanded));

      if (useMobileDesktopScale) {
        // Compute large finger-friendly zoom so HUD occupies ~94% of physical mobile viewport width!
        const baseZoom = Math.max(1.45, Math.min(3.15, (cssW - 20) / 415));
        const targetZoom = Math.max(1.1, Math.min(3.4, baseZoom * userScale));
        currentOverlayZoom = targetZoom;
        overlayEl.style.zoom = targetZoom.toFixed(3);
        if (state.minimized) {
          overlayEl.style.width = '';
        } else {
          const scaledW = Math.max(350, Math.round((cssW - 22) / targetZoom));
          overlayEl.style.width = `${scaledW}px`;
        }
        const bodyEl = overlayEl.querySelector('.kav-body');
        if (bodyEl) {
          const maxBodyH = Math.max(240, Math.round((cssH * 0.78) / targetZoom) - 86);
          bodyEl.style.maxHeight = `${maxBodyH}px`;
        }
      } else {
        // Clean PC Desktop Sizing (auto-compacts gently inside split-screen worker windows so video/exercise stays unobstructed!)
        let effectiveScale = userScale;
        if (activeWorkerTask?.isSplitWindow && Math.abs(userScale - 1.0) < 0.01) {
          if (cssH <= 620 || cssW <= 760) effectiveScale = 0.82;
          else if (cssW <= 1020) effectiveScale = 0.9;
        }
        currentOverlayZoom = effectiveScale;
        overlayEl.style.zoom = Math.abs(effectiveScale - 1.0) > 0.01 ? effectiveScale.toFixed(2) : '';
        if (state.minimized) {
          overlayEl.style.width = '';
        } else {
          const desiredW = state.expanded ? Math.max(userWidth, 620) : userWidth;
          const maxW = Math.max(320, Math.floor((cssW - 24) / effectiveScale));
          overlayEl.style.width = `${Math.min(desiredW, maxW)}px`;
        }
        const bodyEl = overlayEl.querySelector('.kav-body');
        if (bodyEl) {
          const maxBodyH = Math.max(180, Math.round((cssH * 0.78) / effectiveScale) - 96);
          bodyEl.style.maxHeight = `${maxBodyH}px`;
        }
      }
    }
  }
  window.addEventListener('resize', applyDesktopModeAndResponsiveScale);

  let wakeLockSentinel = null;
  let keepAliveAudioCtx = null;

  // =========================================================================
  // 1. Cross-World Bridge Helper
  // =========================================================================
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data) return;
    if (data.source === 'kav-bridge-log') {
      kavPushLog(data.tag || 'GQL', data.msg || '');
      return;
    }
    if (data.source === 'kav-account-changed' && data.account) {
      syncActiveAccount(data.account, { triggerScanOnSwitch: true });
      return;
    }
    if (data.source !== 'kav-bridge-res' || !data.id) return;
    const resolver = pendingBridgeReqs.get(data.id);
    if (resolver) {
      pendingBridgeReqs.delete(data.id);
      resolver(data.result);
    }
  });

  function callPageBridge(action, payload = {}, timeoutMs = 8000) {
    return new Promise((resolve) => {
      const id = `kav_${Date.now()}_${++reqCounter}`;
      const timer = setTimeout(() => {
        if (pendingBridgeReqs.has(id)) {
          pendingBridgeReqs.delete(id);
          resolve({ ok: false, reason: 'Bridge timeout' });
        }
      }, timeoutMs);

      pendingBridgeReqs.set(id, (res) => {
        clearTimeout(timer);
        resolve(res);
      });

      window.postMessage({ source: 'kav-content-req', id, action, payload }, '*');
    });
  }

  // =========================================================================
  // 2. WakeLock, Native Android IME/Power Bridge & Silent Keep-Alive
  // =========================================================================
  async function syncWakeLockAndKeepAlive() {
    const shouldKeepAwake = Boolean(state.isRunning && state.keepAwake !== false);

    try {
      if (window.KAVNativeAndroid) {
        if (typeof window.KAVNativeAndroid.setKeepScreenOn === 'function') {
          window.KAVNativeAndroid.setKeepScreenOn(shouldKeepAwake);
        }
        if (typeof window.KAVNativeAndroid.setNightDim === 'function') {
          window.KAVNativeAndroid.setNightDim(Boolean(state.nightMode));
        }
      }
    } catch (_) {}

    if (shouldKeepAwake && 'wakeLock' in navigator) {
      if (!wakeLockSentinel || wakeLockSentinel.released) {
        try {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
          wakeLockSentinel.addEventListener('release', () => {
            wakeLockSentinel = null;
          });
        } catch (_) {}
      }
    } else if (!shouldKeepAwake && wakeLockSentinel) {
      try {
        await wakeLockSentinel.release();
      } catch (_) {}
      wakeLockSentinel = null;
    }

    if (shouldKeepAwake) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && !keepAliveAudioCtx) {
          keepAliveAudioCtx = new AudioCtx();
          const osc = keepAliveAudioCtx.createOscillator();
          const gain = keepAliveAudioCtx.createGain();
          osc.frequency.value = 1;
          gain.gain.value = 0.00001;
          osc.connect(gain);
          gain.connect(keepAliveAudioCtx.destination);
          osc.start();
        }
        if (keepAliveAudioCtx && keepAliveAudioCtx.state === 'suspended') {
          keepAliveAudioCtx.resume().catch(() => {});
        }
      } catch (_) {}
    } else if (keepAliveAudioCtx) {
      try {
        await keepAliveAudioCtx.close();
      } catch (_) {}
      keepAliveAudioCtx = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.isRunning) {
      syncWakeLockAndKeepAlive();
    }
  });

  // =========================================================================
  // 3. Storage & Learned Question Memory Cache
  // =========================================================================
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function randomBetween(min, max) {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return Math.floor(lo + Math.random() * (hi - lo + 1));
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function formatMinSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function getTotalElapsedMs() {
    let total = state.accumulatedMs || 0;
    if (state.isRunning && state.sessionStartedAt) {
      total += Math.max(0, Date.now() - state.sessionStartedAt);
    }
    return total;
  }

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && Boolean(chrome?.storage?.local);
  }

  // -------------------------------------------------------------------------
  // Learned cache validation (v6): never trust/stores step counters ("3/3"),
  // empty strings or hashes computed from too-short seeds.
  // -------------------------------------------------------------------------
  function isValidQuestionHash(h) {
    return typeof h === 'string' && /^q_[0-9a-z]+_\d+$/.test(h) && Number(h.split('_').pop()) >= MIN_HASH_SEED_CHARS;
  }

  function isPoisonedLearnedValue(v) {
    const s = String(v ?? '').trim();
    if (!s) return true;
    if (!/[0-9a-zA-Z]/.test(s)) return true;
    // Hint step counters like "3/3", "2 / 2", "1 / 3" (spaced badge style)
    const frac = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (frac && frac[1] === frac[2]) return true;
    if (/^\d+\s+\/\s+\d+$/.test(s)) return true;
    return false;
  }

  function isPoisonedInputLatex(v) {
    if (isPoisonedLearnedValue(v)) return true;
    const raw = String(v ?? '').trim();
    const s = raw.replace(/\s+/g, '');
    if (/^\\?(?:[fghpqr]|y)(?:\([a-z]\))?$/i.test(s)) return true;
    if (/^y=[fghpqr](?:\([a-z]\))?$/i.test(s)) return true;
    return false;
  }

  function isUsableLearnedEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    if (entry.kind === 'choice_content') return !isPoisonedLearnedValue(entry.content);
    if (entry.kind === 'multi_choice_contents') {
      return Array.isArray(entry.contents) && entry.contents.length > 0 && entry.contents.every((c) => !isPoisonedLearnedValue(c));
    }
    if (entry.kind === 'dropdown') return typeof entry.optionText === 'string' && entry.optionText.trim().length > 0;
    if (entry.kind === 'multi_widget') return Array.isArray(entry.inputs) && entry.inputs.length >= 2;
    if (entry.kind === 'input') return !isPoisonedInputLatex(entry.latex);
    return false;
  }

  function sanitizeLearnedCache(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [k, v] of Object.entries(raw)) {
      if (isValidQuestionHash(k) && isUsableLearnedEntry(v)) out[k] = v;
    }
    return out;
  }

  function persistLearnedCache() {
    if (hasChromeStorage()) {
      chrome.storage.local.set({ [LEARNED_CACHE_KEY]: learnedCache });
    } else {
      try {
        localStorage.setItem(LEARNED_CACHE_KEY, JSON.stringify(learnedCache));
      } catch (_) {}
    }
  }

  function discardLegacyLearnedCaches() {
    try {
      if (hasChromeStorage()) chrome.storage.local.remove(LEGACY_LEARNED_CACHE_KEYS);
    } catch (_) {}
    try {
      for (const k of LEGACY_LEARNED_CACHE_KEYS) localStorage.removeItem(k);
    } catch (_) {}
  }

  function todayDateKey() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function parseNonNegSec(val, fallback) {
    if (val === '' || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.min(120, Math.floor(n)) : fallback;
  }

  /**
   * True Zero-Wait Turbo Mode ("⚡ 0–1s Siêu tốc"):
   * Active whenever Min = 0s and Max <= 1s. Eliminates all thinking pauses,
   * uses rapid widget/button polling (~50ms), and chains questions with ~45ms turnaround!
   */
  function isTurboMode() {
    return parseNonNegSec(state.minThinkSec, 5) === 0 && parseNonNegSec(state.maxThinkSec, 15) <= 1;
  }

  let turboTimerId = null;

  function isTimeFarmMode() {
    return state.mode === 'time_farm_integral' || state.playlistScope === 'time_farm_integral';
  }

  function persistProgressAndAnalytics() {
    const now = Date.now();
    const progPayload = {
      accountKey: activeAccount.key || '',
      accountLabel: activeAccount.label || '',
      isLoggedIn: Boolean(activeAccount.isLoggedIn),
      items: courseProgressMap,
      mastery: courseMasteryInfo,
      updatedAt: now
    };
    if (activeAccount.key) {
      courseProgressByAccount[activeAccount.key] = {
        accountKey: activeAccount.key,
        accountLabel: activeAccount.label || activeAccount.key,
        isLoggedIn: Boolean(activeAccount.isLoggedIn),
        items: { ...courseProgressMap },
        mastery: { ...courseMasteryInfo },
        updatedAt: now
      };
    }
    analyticsData.lastSavedAt = now;
    if (hasChromeStorage()) {
      chrome.storage.local.set({
        [PROGRESS_STORE_KEY]: progPayload,
        [PROGRESS_BY_ACCOUNT_KEY]: courseProgressByAccount,
        [ANALYTICS_STORE_KEY]: analyticsData
      });
    } else {
      try {
        localStorage.setItem(PROGRESS_STORE_KEY, JSON.stringify(progPayload));
        localStorage.setItem(PROGRESS_BY_ACCOUNT_KEY, JSON.stringify(courseProgressByAccount));
        localStorage.setItem(ANALYTICS_STORE_KEY, JSON.stringify(analyticsData));
      } catch (_) {}
    }
  }

  function syncActiveAccount(incomingAccount, { triggerScanOnSwitch = true } = {}) {
    if (!incomingAccount || typeof incomingAccount !== 'object' || !incomingAccount.key) {
      return false;
    }
    const nextKey = String(incomingAccount.key).trim();
    if (!nextKey) return false;

    if (activeAccount.key && activeAccount.key === nextKey) {
      // Refresh richer label/username if discovered later
      const betterLabel = incomingAccount.label && !incomingAccount.label.startsWith('Đang nhận diện')
        ? incomingAccount.label
        : activeAccount.label;
      if (betterLabel !== activeAccount.label) {
        activeAccount = { ...activeAccount, ...incomingAccount, label: betterLabel };
        lastRenderedStatsSig = '';
        renderOverlayStatus();
      }
      return false;
    }

    const prevKey = activeAccount.key;
    // Save outgoing account bucket before switching
    if (prevKey) {
      courseProgressByAccount[prevKey] = {
        accountKey: prevKey,
        accountLabel: activeAccount.label || prevKey,
        isLoggedIn: Boolean(activeAccount.isLoggedIn),
        items: { ...courseProgressMap },
        mastery: { ...courseMasteryInfo },
        updatedAt: Date.now()
      };
    }

    activeAccount = {
      key: nextKey,
      kaid: incomingAccount.kaid || '',
      username: incomingAccount.username || '',
      nickname: incomingAccount.nickname || '',
      label: incomingAccount.label || (incomingAccount.isLoggedIn ? `Acc ${nextKey.slice(-6)}` : 'Khách (Chưa đăng nhập)'),
      isLoggedIn: Boolean(incomingAccount.isLoggedIn)
    };

    // Load this account's OWN isolated progress bucket (or completely empty {} if brand new!)
    // CRITICAL: NEVER carry over a previous account's 100% progress into a newly switched account!
    const bucket = courseProgressByAccount[nextKey];
    courseProgressMap = bucket?.items && typeof bucket.items === 'object' ? { ...bucket.items } : {};
    courseMasteryInfo =
      bucket?.mastery && typeof bucket.mastery === 'object'
        ? { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0, ...bucket.mastery }
        : { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };

    completedVideoSlugSet.clear();
    for (const [sl, r] of Object.entries(courseProgressMap)) {
      if (r?.completed && r?.kind === 'v') completedVideoSlugSet.add(sl);
    }

    completedUrlStamp = '';
    lastRenderedVlistSig = '';
    lastRenderedStatsSig = '';
    resetCurrentSetTracking();
    persistProgressAndAnalytics();

    kavPushLog(
      'GQL',
      `👤 ${prevKey ? `Phát hiện đổi tài khoản KAV (${prevKey} → ${nextKey})` : `Nhận diện tài khoản KAV: ${activeAccount.label} (${nextKey})`} — Đã nạp tiến độ riêng (${Object.keys(courseProgressMap).length} mục)!`
    );
    renderClassVideoListIfVisible(true);
    renderStatsPaneIfVisible(true);
    renderOverlayStatus();

    if (triggerScanOnSwitch && prevKey && !isExhaustiveScanning) {
      setTimeout(() => {
        if (!isExhaustiveScanning) triggerExhaustiveScan(false, { resetBeforeScan: true });
      }, 350);
    }
    return true;
  }

  function recordAnalyticsEvent({ kind = 'e', title = '', pct = 100, icon = '✅', metric = '' } = {}) {
    const day = todayDateKey();
    if (!analyticsData.daily) analyticsData.daily = {};
    if (!analyticsData.daily[day]) {
      analyticsData.daily[day] = { solved: 0, firstTry: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
    }
    const dRec = analyticsData.daily[day];
    if (metric === 'solved') dRec.solved = (dRec.solved || 0) + 1;
    if (metric === 'firstTry') dRec.firstTry = (dRec.firstTry || 0) + 1;
    if (metric === 'gemini') dRec.gemini = (dRec.gemini || 0) + 1;
    if (metric === 'video') dRec.videos = (dRec.videos || 0) + 1;
    if (metric === 'article') dRec.articles = (dRec.articles || 0) + 1;

    if (title) {
      if (!Array.isArray(analyticsData.recent)) analyticsData.recent = [];
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      analyticsData.recent.unshift({ ts, icon, title: String(title).slice(0, 68), pct, kind });
      if (analyticsData.recent.length > 40) analyticsData.recent.length = 40;
    }
    persistProgressAndAnalytics();
  }

  function mergeProgressMap(incoming, masteryUpdate = null, { replaceAll = false, account = null } = {}) {
    if (account && account.key) {
      syncActiveAccount(account, { triggerScanOnSwitch: false });
    }
    let changed = false;
    if (replaceAll && incoming && typeof incoming === 'object') {
      courseProgressMap = {};
      completedVideoSlugSet.clear();
      changed = true;
    }

    if (incoming && typeof incoming === 'object') {
      const rank = { UNSTARTED: 0, ATTEMPTED: 1, FAMILIAR: 2, COMPLETE: 3, PROFICIENT: 4, MASTERED: 5 };
      for (const [slug, rec] of Object.entries(incoming)) {
        if (!slug || !rec) continue;
        const prev = courseProgressMap[slug];
        const isAuthRec =
          replaceAll ||
          rec.source === 'graphql-mastery-map' ||
          (prev?.source === 'summary-100' && ['sidebar-dom', 'sidebar-fiber', 'graphql'].includes(rec.source));
        const rawPct = Math.max(0, Math.min(100, Number(rec.pct) || 0));
        const nextPct = isAuthRec ? rawPct : Math.max(prev?.pct || 0, rawPct);
        const hasExplicitPartialPct =
          typeof rec.pct === 'number' && Number.isFinite(rec.pct) && rec.pct >= 0 && rec.pct < 100;
        const recDone = Boolean((rec.completed && !hasExplicitPartialPct) || nextPct >= 100);
        const nextDone = isAuthRec
          ? recDone
          : Boolean((prev?.completed && (prev?.pct || 0) >= 100) || recDone);
        const nextStatus = isAuthRec
          ? rec.status || (nextDone ? 'COMPLETE' : 'UNSTARTED')
          : (rank[rec.status] ?? 0) >= (rank[prev?.status] ?? 0)
            ? rec.status || prev?.status || 'UNSTARTED'
            : prev?.status || 'UNSTARTED';
        const nextLabel = isAuthRec
          ? rec.label || (nextDone ? 'Đã hoàn thành' : 'Chưa bắt đầu')
          : (rank[rec.status] ?? 0) >= (rank[prev?.status] ?? 0) && rec.label
            ? rec.label
            : prev?.label || (nextDone ? 'Đã hoàn thành' : 'Chưa bắt đầu');

        if (isAuthRec || !prev || prev.pct !== nextPct || prev.completed !== nextDone || prev.status !== nextStatus) {
          courseProgressMap[slug] = {
            slug,
            kind: rec.kind || prev?.kind || '',
            pct: nextDone ? Math.max(100, nextPct) : nextPct,
            status: nextDone && nextStatus === 'UNSTARTED' ? 'COMPLETE' : nextStatus,
            label: nextDone && nextLabel === 'Chưa bắt đầu' ? 'Đã hoàn thành' : nextLabel,
            completed: nextDone,
            source: rec.source || prev?.source || 'kav',
            updatedAt: Date.now()
          };
          changed = true;
        }
        if (nextDone && (rec.kind === 'v' || prev?.kind === 'v')) {
          completedVideoSlugSet.add(slug);
        } else if (isAuthRec && !nextDone) {
          completedVideoSlugSet.delete(slug);
        }
      }
    }
    if (masteryUpdate && typeof masteryUpdate === 'object') {
      if (replaceAll) {
        courseMasteryInfo = {
          pct: typeof masteryUpdate.pct === 'number' ? masteryUpdate.pct : null,
          points: Number(masteryUpdate.points) || 0,
          maxPoints: Number(masteryUpdate.maxPoints) || 0,
          units: { ...(masteryUpdate.units || {}) },
          updatedAt: Date.now()
        };
        changed = true;
      } else if (typeof masteryUpdate.pct === 'number' && masteryUpdate.pct !== courseMasteryInfo.pct) {
        courseMasteryInfo = {
          ...courseMasteryInfo,
          ...masteryUpdate,
          units: { ...(courseMasteryInfo.units || {}), ...(masteryUpdate.units || {}) },
          updatedAt: Date.now()
        };
        changed = true;
      }
    }
    if (changed) {
      persistProgressAndAnalytics();
      lastRenderedVlistSig = '';
      lastRenderedStatsSig = '';
    }
    return changed;
  }

  function getItemProgress(slug) {
    if (!slug) return { pct: 0, completed: false, status: 'UNSTARTED', label: 'Chưa bắt đầu' };
    const rec = courseProgressMap[slug];
    if (rec) return rec;
    if (completedVideoSlugSet.has(slug)) {
      return { slug, kind: 'v', pct: 100, completed: true, status: 'COMPLETE', label: 'Đã xem 100%' };
    }
    return { slug, pct: 0, completed: false, status: 'UNSTARTED', label: 'Chưa bắt đầu' };
  }

  async function triggerExhaustiveScan(manual = false, { resetBeforeScan = false } = {}) {
    if (isExhaustiveScanning) return null;
    isExhaustiveScanning = true;
    const shouldReset = Boolean(resetBeforeScan || manual);
    try {
      if (manual) {
        setStatus('🔍 Đang nhận diện tài khoản & quét cạn toàn khóa Toán 12...', 'Quét cạn...');
      }
      const res = await callPageBridge('exhaustive_scan', { resetBeforeScan: shouldReset }, 12000);
      if (res && res.ok) {
        if (Array.isArray(res.catalogItems) && res.catalogItems.length > 0) {
          dynamicCourseCatalog = res.catalogItems;
        }
        const switched = res.account ? syncActiveAccount(res.account, { triggerScanOnSwitch: false }) : false;
        const doReplace = Boolean(shouldReset || switched || res.authoritative);
        mergeProgressMap(res.progressBySlug, res.courseMastery, { replaceAll: doReplace });
        if (Array.isArray(res.completedSlugs)) {
          res.completedSlugs.forEach((s) => completedVideoSlugSet.add(s));
        }
        const totalKnown = Object.values(courseProgressMap).filter((x) => x.completed || x.pct > 0).length;
        const accTag = activeAccount.label ? ` [${activeAccount.label}]` : '';
        kavPushLog('GQL', `✅ Quét cạn xong${accTag}: đã đồng bộ & tự lưu ${totalKnown} mục tiến độ KAV (${(res.fetchedSources || []).join(', ') || 'DOM'})`);
        if (manual) {
          setStatus(`✅ Đã đồng bộ${accTag}: ${totalKnown} mục tiến độ KAV!`, 'Quét xong');
        }
        renderClassVideoListIfVisible(true);
        renderStatsPaneIfVisible(true);
        renderOverlayStatus();
        return res;
      }
    } catch (err) {
      kavPushLog('ERR', `Lỗi quét cạn: ${err?.message || err}`);
    } finally {
      isExhaustiveScanning = false;
    }
    return null;
  }

  function persistFailedNotes() {
    if (!Array.isArray(failedNotesList)) failedNotesList = [];
    if (failedNotesList.length > 150) failedNotesList.length = 150;
    if (hasChromeStorage()) {
      chrome.storage.local.set({ [FAILED_NOTES_STORE_KEY]: failedNotesList });
    } else {
      try {
        localStorage.setItem(FAILED_NOTES_STORE_KEY, JSON.stringify(failedNotesList));
      } catch (_) {}
    }
    lastRenderedNotesSig = '';
  }

  function cleanQuestionSummaryForNote(info) {
    const raw = String(info?.rawQuestionContent || info?.plainText || '').trim();
    return raw
      .replace(/\[\[☃[^\]]+\]\]/g, '[___]')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '[Hình đồ thị]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 320);
  }

  function formatHintAnswerLabel(hintRes) {
    if (!hintRes || !hintRes.ok) return '';
    if (hintRes.kind === 'choice_content') return String(hintRes.content || '').trim();
    if (hintRes.kind === 'multi_choice_contents') return (hintRes.contents || []).join(' ; ');
    if (hintRes.kind === 'dropdown') return String(hintRes.optionText || '').trim();
    if (hintRes.kind === 'multi_widget') {
      const inp = Array.isArray(hintRes.inputs) ? hintRes.inputs.join(', ') : '';
      return inp ? `[${inp}]${hintRes.choiceIndex >= 0 ? ` + Đáp án #${String.fromCharCode(65 + hintRes.choiceIndex)}` : ''}` : '';
    }
    return String(hintRes.latex || '').trim();
  }

  function ensureErrorStatsShape() {
    if (!analyticsData.errorStats || typeof analyticsData.errorStats !== 'object') {
      analyticsData.errorStats = { totalWrong: 0, byGrade: { '10': 0, '11': 0, '12': 0 }, byWidget: {}, byExercise: {} };
    }
    if (!analyticsData.errorStats.byGrade || typeof analyticsData.errorStats.byGrade !== 'object') {
      analyticsData.errorStats.byGrade = { '10': 0, '11': 0, '12': 0 };
    }
    if (!analyticsData.errorStats.byWidget || typeof analyticsData.errorStats.byWidget !== 'object') {
      analyticsData.errorStats.byWidget = {};
    }
    if (!analyticsData.errorStats.byExercise || typeof analyticsData.errorStats.byExercise !== 'object') {
      analyticsData.errorStats.byExercise = {};
    }
    return analyticsData.errorStats;
  }

  function detectMetaForCurrentUrl(slugHint = '') {
    const grade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href) ||
      (window.KAVSolverToan10?.isToan10Slug?.(slugHint) ? 10 : window.KAVSolverToan11?.isToan11Slug?.(slugHint) ? 11 : 12);
    const scope = grade === 10 ? 'all_items_toan10' : grade === 11 ? 'all_items_toan11' : 'all_items_toan12';
    const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta?.(scope, location.href) ||
      window.KAVCurriculum?.getCurrentExerciseMeta?.('all_items_toan12', location.href) ||
      null;
    const item = exMeta?.item || null;
    const resolvedGrade = item?.grade || grade || 12;
    const title = item?.title || document.title.replace(/\s*\|\s*Khan Academy.*$/i, '').trim() || slugHint || 'Câu hỏi KAV';
    const chapter = item?.chapter || 0;
    return { grade: resolvedGrade, title, chapter, item };
  }

  function recordErrorAnalytic({ slug = '', widgetType = 'unknown', grade = null, title = '', chapter = 0 } = {}) {
    const meta = detectMetaForCurrentUrl(slug);
    const g = String(grade || meta.grade || 12);
    const exSlug = slug || getCurrentExerciseSlug() || 'unknown';
    const exTitle = title || meta.title || exSlug;
    const exChapter = chapter || meta.chapter || 0;
    const wType = String(widgetType || 'unknown');

    state.stats.wrongAttempts = (Number(state.stats.wrongAttempts) || 0) + 1;
    const dKey = todayDateKey();
    if (!analyticsData.daily) analyticsData.daily = {};
    if (!analyticsData.daily[dKey]) {
      analyticsData.daily[dKey] = { solved: 0, firstTry: 0, wrong: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
    }
    analyticsData.daily[dKey].wrong = (Number(analyticsData.daily[dKey].wrong) || 0) + 1;

    const es = ensureErrorStatsShape();
    es.totalWrong = (Number(es.totalWrong) || 0) + 1;
    es.byGrade[g] = (Number(es.byGrade[g]) || 0) + 1;
    es.byWidget[wType] = (Number(es.byWidget[wType]) || 0) + 1;
    const prevEx = es.byExercise[exSlug] || {
      slug: exSlug,
      title: exTitle,
      grade: Number(g),
      chapter: exChapter,
      url: location.href,
      wrongCount: 0,
      lastAt: 0
    };
    es.byExercise[exSlug] = {
      ...prevEx,
      title: exTitle || prevEx.title,
      grade: Number(g) || prevEx.grade,
      chapter: exChapter || prevEx.chapter,
      url: location.href,
      wrongCount: (Number(prevEx.wrongCount) || 0) + 1,
      lastAt: Date.now()
    };
    saveState();
    persistProgressAndAnalytics();
    lastRenderedStatsSig = '';
    lastRenderedNotesSig = '';
  }

  function getErrorStatsSummary() {
    const es = ensureErrorStatsShape();
    const dKey = todayDateKey();
    const todayWrong = Number(analyticsData.daily?.[dKey]?.wrong) || 0;
    const totalSolved = Number(state.stats?.solved) || 0;
    const totalWrong = Math.max(
      Number(es.totalWrong) || 0,
      failedNotesList.reduce((acc, n) => acc + (Number(n.wrongCount) || 0), 0)
    );
    const totalAttempts = totalSolved + totalWrong;
    const wrongRatePct = totalAttempts > 0 ? Math.round((totalWrong / totalAttempts) * 100) : 0;
    const topExercises = Object.values(es.byExercise || {})
      .filter((x) => x && x.wrongCount > 0)
      .sort((a, b) => (b.wrongCount - a.wrongCount) || (b.lastAt - a.lastAt))
      .slice(0, 8);
    return {
      totalWrong,
      sessionWrong: Number(state.stats?.wrongAttempts) || 0,
      todayWrong,
      uniqueWrongQuestions: failedNotesList.length,
      todoNotes: failedNotesList.filter((n) => n.status !== 'reviewed').length,
      resolvedAfterRetry: failedNotesList.filter((n) => n.resolvedAfterRetry).length,
      wrongRatePct,
      byGrade: { '10': Number(es.byGrade?.['10']) || 0, '11': Number(es.byGrade?.['11']) || 0, '12': Number(es.byGrade?.['12']) || 0 },
      byWidget: { ...(es.byWidget || {}) },
      topExercises
    };
  }

  function extractOfficialAnswerFromItemHints(itemHints = []) {
    if (!Array.isArray(itemHints) || itemHints.length === 0) return '';
    const last = String(itemHints[itemHints.length - 1] || '').trim();
    const boldM = last.match(/\*\*([^*]{1,120})\*\*/);
    if (boldM) return boldM[1].trim();
    const eqLines = last.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    return (eqLines[eqLines.length - 1] || last).slice(0, 220);
  }

  function saveFailedQuestionNote({
    info,
    slug = '',
    wrongCount = 0,
    triedAnswers = [],
    attemptsLog = [],
    hintRes = null,
    cacheEntry = null,
    userNote = '',
    manualBookmark = false,
    resolvedAfterRetry = false,
    finalCorrectAnswer = ''
  } = {}) {
    const meta = detectMetaForCurrentUrl(slug);
    const title = meta.title;
    const chapter = meta.chapter;
    const grade = meta.grade;
    const qHash = info?.questionHash || '';
    const qText = cleanQuestionSummaryForNote(info) || `(Câu hỏi tại ${slug || location.pathname})`;
    const questionSnapshot = info ? {
      grade,
      slug: slug || getCurrentExerciseSlug(),
      chapter,
      pageKind: getCurrentPageKind(),
      rawQuestionContent: String(info.rawQuestionContent || info.plainText || ''),
      plainText: String(info.plainText || ''),
      widgetType: info.widgetType,
      inputCount: info.inputCount,
      multipleSelect: Boolean(info.multipleSelect),
      choices: (info.choices || []).map((c, idx) => ({
        letter: String.fromCharCode(65 + idx),
        content: c.content || c.text || c.latex || '',
        text: c.text || '',
        latex: c.latex || '',
        graphieHash: c.graphieHash || '',
        imgSrc: c.imgSrc || '',
        imgAlt: c.imgAlt || '',
        isNoneOfTheAbove: Boolean(c.isNoneOfTheAbove)
      })),
      radioGroups: Array.isArray(info.radioGroups) && info.radioGroups.length >= 2
        ? info.radioGroups.map((grp) => grp.map((c, idx) => ({ letter: String.fromCharCode(65 + idx), content: c.content || c.text || '' })))
        : null,
      categorizer: info.categorizer || null,
      sorter: info.sorter || null,
      matcher: info.matcher || null,
      graphAlts: info.graphAlts || [],
      questionGraphieHashes: info.questionGraphieHashes || [],
      ordererOptions: info.ordererOptions || null,
      grapher: info.grapher || null,
      allDropdownOptions: info.allDropdownOptions || []
    } : null;

    const passiveHints = Array.isArray(info?.itemHints) && info.itemHints.length > 0
      ? info.itemHints.map((h) => String(h || '').trim()).filter(Boolean)
      : [];
    const revealedSteps = Array.isArray(hintRes?.hintSteps) && hintRes.hintSteps.length > 0
      ? hintRes.hintSteps.slice(0, 15)
      : hintRes?.rawHintText
        ? [String(hintRes.rawHintText).slice(0, 600)]
        : [];
    // Prefer clean Perseus Markdown+LaTeX itemHints when available (zero KaTeX mangling!), else revealed DOM steps!
    const steps = passiveHints.length > 0 ? passiveHints : revealedSteps;
    const learnedAns = formatHintAnswerLabel(hintRes) || extractOfficialAnswerFromItemHints(passiveHints);

    // Deduplicate by questionHash (or same slug + exact questionText)
    const existingIdx = failedNotesList.findIndex(
      (n) => (qHash && n.questionHash === qHash) || (n.slug === (slug || getCurrentExerciseSlug()) && n.questionText === qText)
    );

    const now = Date.now();
    const mergeAttempts = (prevArr = [], nextArr = []) => {
      const merged = [...(Array.isArray(prevArr) ? prevArr : [])];
      for (const a of Array.isArray(nextArr) ? nextArr : []) {
        if (!a) continue;
        const dup = merged.some((m) => m.attempt === a.attempt && m.chosen === a.chosen && m.ts === a.ts);
        if (!dup) merged.push(a);
      }
      return merged.slice(-20);
    };

    let savedNote;
    if (existingIdx !== -1) {
      const prev = failedNotesList[existingIdx];
      savedNote = {
        ...prev,
        grade: grade || prev.grade || 12,
        chapter: chapter || prev.chapter || 0,
        exerciseTitle: title || prev.exerciseTitle,
        questionSnapshot: questionSnapshot || prev.questionSnapshot || null,
        url: location.href,
        wrongCount: Math.max(prev.wrongCount || 0, wrongCount),
        triedAnswers: Array.from(new Set([...(prev.triedAnswers || []), ...(triedAnswers || [])])).slice(-12),
        attemptsLog: mergeAttempts(prev.attemptsLog, attemptsLog),
        learnedAnswer: learnedAns || prev.learnedAnswer || '',
        learnedCacheEntry: cacheEntry || prev.learnedCacheEntry || null,
        hintSteps: steps.length > 0 ? steps : prev.hintSteps || [],
        resolvedAfterRetry: Boolean(prev.resolvedAfterRetry || resolvedAfterRetry),
        finalCorrectAnswer: finalCorrectAnswer || prev.finalCorrectAnswer || '',
        userNote: userNote || prev.userNote || '',
        status: prev.status === 'reviewed' && wrongCount <= (prev.wrongCount || 0) ? 'reviewed' : 'todo',
        updatedAt: now
      };
      failedNotesList.splice(existingIdx, 1);
      failedNotesList.unshift(savedNote);
    } else {
      savedNote = {
        id: `note_${now}_${Math.random().toString(36).slice(2, 6)}`,
        questionHash: qHash,
        grade,
        slug: slug || getCurrentExerciseSlug(),
        chapter,
        exerciseTitle: title,
        url: location.href,
        widgetType: info?.widgetType || 'unknown',
        questionText: qText,
        questionSnapshot,
        wrongCount,
        triedAnswers: Array.from(new Set(triedAnswers || [])).slice(-12),
        attemptsLog: mergeAttempts([], attemptsLog),
        learnedAnswer: learnedAns,
        learnedCacheEntry: cacheEntry || null,
        hintSteps: steps,
        resolvedAfterRetry: Boolean(resolvedAfterRetry),
        finalCorrectAnswer: finalCorrectAnswer || '',
        userNote: userNote || (manualBookmark ? 'Đánh dấu thủ công để tự ôn lại.' : ''),
        status: 'todo',
        createdAt: now,
        updatedAt: now
      };
      failedNotesList.unshift(savedNote);
    }

    persistFailedNotes();
    if (manualBookmark || wrongCount === 1) {
      recordAnalyticsEvent({
        kind: getCurrentPageKind() === 'overview' ? 'e' : getCurrentPageKind(),
        title: `Ghi chú sai: ${title}`,
        pct: 0,
        icon: '📝'
      });
    }
    renderNotesPaneIfVisible(true);
    renderStatsPaneIfVisible(true);
    renderOverlayStatus();
    return savedNote;
  }

  function updateFailedNote(noteId, patch = {}) {
    const idx = failedNotesList.findIndex((n) => n.id === noteId);
    if (idx === -1) return null;
    failedNotesList[idx] = { ...failedNotesList[idx], ...patch, updatedAt: Date.now() };
    persistFailedNotes();
    renderNotesPaneIfVisible(true);
    renderOverlayStatus();
    return failedNotesList[idx];
  }

  function deleteFailedNote(noteId) {
    failedNotesList = failedNotesList.filter((n) => n.id !== noteId);
    persistFailedNotes();
    renderNotesPaneIfVisible(true);
    renderStatsPaneIfVisible(true);
    renderOverlayStatus();
  }

  function exportFailedNotesJson() {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        schemaVersion: 'kav-training-notes-v2',
        errorStats: getErrorStatsSummary(),
        totalNotes: failedNotesList.length,
        notes: failedNotesList
      },
      null,
      2
    );
  }

  function exportFailedNotesMarkdown() {
    const errSum = getErrorStatsSummary();
    const lines = [
      `# Sổ tay Câu sai & Dữ liệu Train Model Toán 10–11–12 — KAV Pro (${todayDateKey()})`,
      '',
      '## 📊 Tổng quan Thống kê Số lần sai',
      `- **Tổng số lần làm sai:** ${errSum.totalWrong} (Hôm nay: ${errSum.todayWrong} • Tỷ lệ sai: ${errSum.wrongRatePct}%)`,
      `- **Số câu hỏi khác nhau đã ghi chú:** ${errSum.uniqueWrongQuestions} (🔴 Cần ôn: ${errSum.todoNotes} • ✅ Tự sửa đúng sau khi thử lại: ${errSum.resolvedAfterRetry})`,
      `- **Theo Khối:** Toán 10: ${errSum.byGrade['10']} • Toán 11: ${errSum.byGrade['11']} • Toán 12: ${errSum.byGrade['12']}`,
      `- **Theo dạng Widget:** ${Object.entries(errSum.byWidget).map(([k, v]) => `\`${k}\`: ${v}`).join(' | ') || 'Chưa có'}`,
      ''
    ];
    if (errSum.topExercises.length > 0) {
      lines.push('### 🔥 Top bài tập hay sai nhất');
      errSum.topExercises.forEach((ex, i) => {
        lines.push(`${i + 1}. **Lớp ${ex.grade || '?'} — ${ex.title}** (\`${ex.slug}\`): **${ex.wrongCount} lần sai** — ${ex.url}`);
      });
      lines.push('');
    }
    lines.push('---', '');

    failedNotesList.forEach((n, idx) => {
      const gTag = n.grade ? `Toán ${n.grade}` : 'KAV';
      const statusBadge = n.status === 'reviewed'
        ? '✅ Đã ôn'
        : n.resolvedAfterRetry
          ? '🟡 Sai lần đầu → Đã sửa đúng'
          : '🔴 Cần làm lại';
      lines.push(`## ${idx + 1}. [${gTag}] ${n.exerciseTitle} ${n.chapter ? `(Chương ${n.chapter})` : ''} — ${statusBadge}`);
      lines.push(`- **Slug:** \`${n.slug || ''}\` | **Widget:** \`${n.widgetType || 'unknown'}\` | **Số lần sai:** ${n.wrongCount || 0}`);
      lines.push(`- **Link làm lại:** ${n.url}`);
      lines.push('');
      lines.push('### 📄 Full Đề bài');
      lines.push(String(n.questionSnapshot?.rawQuestionContent || n.questionText || '').trim());
      lines.push('');

      const choices = n.questionSnapshot?.choices || [];
      if (choices.length > 0) {
        lines.push('### 🔘 Danh sách các đáp án của đề');
        choices.forEach((c, ci) => {
          const letter = c.letter || String.fromCharCode(65 + ci);
          const extra = c.graphieHash ? ` _(Graphie: \`${c.graphieHash}\`)_` : c.imgSrc ? ` _(Ảnh: ${c.imgSrc})_` : '';
          lines.push(`- **${letter}.** ${c.content || c.text || ''}${extra}`);
        });
        lines.push('');
      }

      if (Array.isArray(n.attemptsLog) && n.attemptsLog.length > 0) {
        lines.push('### ❌ Chi tiết các đáp án tool đã chọn (từng lần thử)');
        n.attemptsLog.forEach((a) => {
          const src = a.solverSource ? ` [${a.solverSource}]` : '';
          lines.push(`- **Lần ${a.attempt}${src}:** \`${a.chosen || ''}\`${a.ts ? ` (${a.ts})` : ''}`);
          if (Array.isArray(a.solverSteps) && a.solverSteps.length > 0) {
            lines.push(`  - _Lập luận lúc chọn:_ ${a.solverSteps.join(' → ')}`);
          }
        });
        lines.push('');
      } else if (n.triedAnswers?.length) {
        lines.push(`- **Đáp án đã chọn (sai):** \`${n.triedAnswers.join('`, `')}\``);
      }

      if (n.finalCorrectAnswer) {
        lines.push(`- **Đáp án đã sửa đúng ở lần sau:** \`${n.finalCorrectAnswer}\``);
      }
      if (n.learnedAnswer) {
        lines.push(`- **Đáp án chuẩn (từ Gợi ý KAV):** \`${n.learnedAnswer}\``);
      }
      if (n.hintSteps?.length) {
        lines.push('', '### 💡 Lời giải & Gợi ý chi tiết KAV');
        n.hintSteps.forEach((st, i) => lines.push(`${i + 1}. ${st}`));
        lines.push('');
      }
      if (n.userNote) lines.push(`- **Ghi chú cá nhân:** ${n.userNote}`, '');

      if (n.questionSnapshot) {
        lines.push('### 🧩 Full JSON Snapshot (Tái hiện & Train Model)', '```json', JSON.stringify(n.questionSnapshot, null, 2), '```', '');
      }
      lines.push('---', '');
    });
    return lines.join('\n');
  }

  async function loadState() {
    return new Promise((resolve) => {
      const applyLoaded = (saved, savedCache, savedProg, savedProgByAcc, savedAnalytics, savedNotes) => {
        learnedCache = sanitizeLearnedCache(savedCache);
        discardLegacyLearnedCaches();

        if (Array.isArray(savedNotes)) {
          failedNotesList = savedNotes.filter((n) => n && typeof n === 'object' && n.id);
        }

        if (savedProgByAcc && typeof savedProgByAcc === 'object') {
          courseProgressByAccount = { ...savedProgByAcc };
        }

        if (savedProg && typeof savedProg === 'object') {
          if (typeof savedProg.accountKey === 'string' && savedProg.accountKey) {
            activeAccount = {
              ...activeAccount,
              key: savedProg.accountKey,
              label: savedProg.accountLabel || activeAccount.label,
              isLoggedIn: Boolean(savedProg.isLoggedIn)
            };
          }
          if (savedProg.items && typeof savedProg.items === 'object') {
            courseProgressMap = { ...savedProg.items };
            for (const [sl, r] of Object.entries(courseProgressMap)) {
              if (r?.completed && r?.kind === 'v') completedVideoSlugSet.add(sl);
            }
          }
          if (savedProg.mastery && typeof savedProg.mastery === 'object') {
            courseMasteryInfo = { ...courseMasteryInfo, ...savedProg.mastery };
          }
        }
        if (savedAnalytics && typeof savedAnalytics === 'object') {
          analyticsData = {
            daily: savedAnalytics.daily || {},
            recent: Array.isArray(savedAnalytics.recent) ? savedAnalytics.recent : [],
            errorStats: savedAnalytics.errorStats && typeof savedAnalytics.errorStats === 'object'
              ? {
                  totalWrong: Number(savedAnalytics.errorStats.totalWrong) || 0,
                  byGrade: { '10': 0, '11': 0, '12': 0, ...(savedAnalytics.errorStats.byGrade || {}) },
                  byWidget: { ...(savedAnalytics.errorStats.byWidget || {}) },
                  byExercise: { ...(savedAnalytics.errorStats.byExercise || {}) }
                }
              : { totalWrong: 0, byGrade: { '10': 0, '11': 0, '12': 0 }, byWidget: {}, byExercise: {} },
            totalStudySec: Number(savedAnalytics.totalStudySec) || 0,
            lastSavedAt: Number(savedAnalytics.lastSavedAt) || 0
          };
        }

        if (saved) {
          const isPreV72 = !saved.stateVersion || saved.stateVersion < 10;
          const isPreV73 = !saved.stateVersion || saved.stateVersion < 11;
          const isPreV752 = !saved.stateVersion || saved.stateVersion < 13;
          const upgradedVideoSpeed =
            !saved.stateVersion || saved.stateVersion < 7
              ? 2.0
              : Number(saved.videoSpeed) > 0
                ? Number(saved.videoSpeed)
                : 2.0;
          const loadedMin = isPreV73 ? 5 : parseNonNegSec(saved.minThinkSec, 5);
          const loadedMax = isPreV73 ? 15 : Math.max(loadedMin, parseNonNegSec(saved.maxThinkSec, 15));
          state = {
            ...structuredClone(DEFAULT_STATE),
            ...saved,
            videoSpeed: upgradedVideoSpeed,
            minThinkSec: loadedMin,
            maxThinkSec: loadedMax,
            neverUseHints: isPreV72 ? true : saved.neverUseHints !== false,
            autoHintSkipAfter5Fails: isPreV72 ? false : Boolean(saved.autoHintSkipAfter5Fails),
            stopOnUnknownQuestion: saved.stopOnUnknownQuestion === true,
            maxWrongBeforeHintSkip: Math.max(2, Math.min(10, Number(saved.maxWrongBeforeHintSkip) || 5)),
            autoLearnFromHintAfter5Fails: saved.autoLearnFromHintAfter5Fails !== false,
            skipMasteredItems: saved.skipMasteredItems !== false,
            uiScale: Number(saved.uiScale) >= 0.75 && Number(saved.uiScale) <= 1.45 ? Number(saved.uiScale) : 1.0,
            panelWidth: Number(saved.panelWidth) >= 320 && Number(saved.panelWidth) <= 760 ? Number(saved.panelWidth) : 405,
            autoLoginEnabled: Boolean(saved.autoLoginEnabled),
            kavAccountUser: String(saved.kavAccountUser || ''),
            kavAccountPass: String(saved.kavAccountPass || ''),
            savedKavAccounts: Array.isArray(saved.savedKavAccounts) ? saved.savedKavAccounts.slice(0, 12) : [],
            pendingAutoLogin: Boolean(saved.pendingAutoLogin),
            returnUrlAfterLogin: String(saved.returnUrlAfterLogin || ''),
            geminiModel: saved.geminiModel || 'gemini-3.5-flash-lite',
            geminiMode: saved.geminiMode || 'fallback',
            geminiThinkingLevel: saved.geminiThinkingLevel || 'low',
            playlistScope:
              saved.playlistScope === 'mastery_leapfrog_toan12'
                ? 'mastery_full_toan12'
                : saved.playlistScope === 'mastery_leapfrog_toan11'
                  ? 'mastery_full_toan11'
                  : saved.playlistScope === 'mastery_leapfrog_toan10'
                    ? 'mastery_full_toan10'
                    : saved.playlistScope || 'single_current',
            masteryStrategy:
              saved.playlistScope === 'mastery_leapfrog_toan12' ||
              saved.playlistScope === 'mastery_leapfrog_toan11' ||
              saved.playlistScope === 'mastery_leapfrog_toan10' ||
              saved.masteryStrategy === 'leapfrog'
                ? 'leapfrog'
                : 'sequential',
            stopMode:
              saved.stopMode === 'datetime' || saved.stopMode === 'duration' || saved.stopMode === 'none'
                ? saved.stopMode
                : Number(saved.targetDurationMin) > 0
                  ? 'duration'
                  : 'none',
            stopBaseElapsedMs: Math.max(0, Number(saved.stopBaseElapsedMs) || 0),
            stopAtTimestamp: Math.max(0, Number(saved.stopAtTimestamp) || 0),
            loopsPerExercise: Math.max(1, Number(saved.loopsPerExercise) || 1),
            require100Percent: isPreV752 ? true : saved.require100Percent !== false,
            courseTabPrefs: {
              ...DEFAULT_STATE.courseTabPrefs,
              ...(saved.courseTabPrefs && typeof saved.courseTabPrefs === 'object' ? saved.courseTabPrefs : {})
            },
            statsGradeFilter: Number(saved.statsGradeFilter) || 0,
            selectedVideoStatsGrade: Number(saved.selectedVideoStatsGrade) || 0,
            notesStatusFilter: ['all', 'todo', 'reviewed'].includes(saved.notesStatusFilter) ? saved.notesStatusFilter : 'all',
            notesGradeFilter: ['all', '10', '11', '12'].includes(String(saved.notesGradeFilter)) ? String(saved.notesGradeFilter) : 'all',
            stateVersion: STATE_SCHEMA_VERSION,
            stats: {
              ...DEFAULT_STATE.stats,
              ...(saved.stats || {})
            }
          };
          // Restore persisted Tab 2 (Khóa), Tab 3 (TKê), and Tab 4 (Note) filter state across reloads!
          catalogGradeFilter = state.courseTabPrefs.gradeFilter || 'toan12';
          catalogKindFilter = state.courseTabPrefs.kindFilter || 'all';
          catalogChapterFilter = state.courseTabPrefs.chapterFilter || 'all';
          catalogStatusFilter = state.courseTabPrefs.statusFilter || 'all';
          vlistSearchQuery = state.courseTabPrefs.searchQuery || '';
          statsGradeFilter = state.statsGradeFilter || 0;
          selectedVideoStatsGrade = state.selectedVideoStatsGrade || 0;
          notesStatusFilter = state.notesStatusFilter || 'all';
          notesGradeFilter = state.notesGradeFilter || 'all';
          saveState();
        } else {
          state = structuredClone(DEFAULT_STATE);
          const onKhan = location.pathname.includes('toan-lop-') || /\/(e|v|a|quiz|test)\//.test(location.pathname);
          state.isRunning = onKhan;
          state.sessionStartedAt = state.isRunning ? Date.now() : null;
          if (/\/(e|v|a|quiz|test)\//.test(location.pathname)) {
            state.lockedUrl = location.href;
          }
          saveState();
        }
        resolve();
      };

      if (hasChromeStorage()) {
        chrome.storage.local.get(
          ['kavState', LEARNED_CACHE_KEY, PROGRESS_STORE_KEY, PROGRESS_BY_ACCOUNT_KEY, ANALYTICS_STORE_KEY, FAILED_NOTES_STORE_KEY],
          (res) => {
            applyLoaded(
              res?.kavState || null,
              res?.[LEARNED_CACHE_KEY] || {},
              res?.[PROGRESS_STORE_KEY] || null,
              res?.[PROGRESS_BY_ACCOUNT_KEY] || {},
              res?.[ANALYTICS_STORE_KEY] || null,
              res?.[FAILED_NOTES_STORE_KEY] || []
            );
          }
        );
      } else {
        try {
          const raw =
            localStorage.getItem('kavState_v7') ||
            localStorage.getItem('kavState_v6') ||
            localStorage.getItem('kavState_v5') ||
            localStorage.getItem('kavState_v4');
          const rawCache = localStorage.getItem(LEARNED_CACHE_KEY);
          const rawProg = localStorage.getItem(PROGRESS_STORE_KEY);
          const rawProgByAcc = localStorage.getItem(PROGRESS_BY_ACCOUNT_KEY);
          const rawAn = localStorage.getItem(ANALYTICS_STORE_KEY);
          const rawNotes = localStorage.getItem(FAILED_NOTES_STORE_KEY);
          applyLoaded(
            raw ? JSON.parse(raw) : null,
            rawCache ? JSON.parse(rawCache) : {},
            rawProg ? JSON.parse(rawProg) : null,
            rawProgByAcc ? JSON.parse(rawProgByAcc) : {},
            rawAn ? JSON.parse(rawAn) : null,
            rawNotes ? JSON.parse(rawNotes) : []
          );
        } catch (_) {
          applyLoaded(null, {}, null, {}, null, []);
        }
      }
    });
  }

  function saveState() {
    if (hasChromeStorage()) {
      chrome.storage.local.set({ kavState: state });
    } else {
      try {
        localStorage.setItem('kavState_v7', JSON.stringify(state));
        localStorage.setItem('kavState_v6', JSON.stringify(state));
      } catch (_) {}
    }
  }

  function rememberLearnedAnswer(questionHash, entry) {
    if (!isValidQuestionHash(questionHash) || !isUsableLearnedEntry(entry)) return false;
    learnedCache[questionHash] = entry;
    persistLearnedCache();
    return true;
  }

  function forgetLearnedAnswer(questionHash) {
    if (!questionHash || !learnedCache[questionHash]) return;
    delete learnedCache[questionHash];
    persistLearnedCache();
  }

  function getEffectiveGeminiModel() {
    if (state.geminiModel === '__custom__' && state.geminiCustomModel && state.geminiCustomModel.trim()) {
      return state.geminiCustomModel.trim();
    }
    return state.geminiModel || 'gemini-3.5-flash-lite';
  }

  function getMergedCourseCatalog(grade) {
    const g = Number(grade) || (window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12);
    const base =
      g === 10
        ? (Array.isArray(window.KAVCurriculum?.TOAN_10_ALL_ITEMS) ? window.KAVCurriculum.TOAN_10_ALL_ITEMS : [])
        : g === 11
          ? (Array.isArray(window.KAVCurriculum?.TOAN_11_ALL_ITEMS) ? window.KAVCurriculum.TOAN_11_ALL_ITEMS : [])
          : (Array.isArray(window.KAVCurriculum?.ALL_COURSE_ITEMS) ? window.KAVCurriculum.ALL_COURSE_ITEMS : []);
    const byKey = new Map();
    const result = [];
    for (const item of base) {
      const key = `${item.kind}:${item.slug}`;
      if (!byKey.has(key)) {
        byKey.set(key, item);
        result.push(item);
      }
    }
    if (g === 12) {
      for (const dyn of dynamicCourseCatalog) {
        if (!dyn || !dyn.slug || !dyn.kind) continue;
        const key = `${dyn.kind}:${dyn.slug}`;
        if (!byKey.has(key)) {
          byKey.set(key, dyn);
          result.push(dyn);
        }
      }
    }
    return result;
  }

  function getMergedToan12Catalog() {
    return getMergedCourseCatalog(12);
  }

  function computeCourseSummary(targetGrade) {
    const activeGrade = Number(targetGrade) || (window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12);
    const items = getMergedCourseCatalog(activeGrade);
    const byKind = {
      e: { done: 0, total: 0 },
      qt: { done: 0, total: 0 },
      a: { done: 0, total: 0 },
      v: { done: 0, total: 0, doneSec: 0, totalSec: 0 }
    };
    const rawChMeta =
      activeGrade === 10
        ? window.KAVCurriculum?.TOAN_10_CHAPTER_META
        : activeGrade === 11
          ? window.KAVCurriculum?.TOAN_11_CHAPTER_META
          : window.KAVCurriculum?.CHAPTER_META;
    const chMeta = {};
    const chKeys = [];
    if (Array.isArray(rawChMeta)) {
      for (const m of rawChMeta) {
        if (m && typeof m.chapter === 'number' && m.chapter > 0) {
          chMeta[m.chapter] = m.title || `Chương ${m.chapter}`;
          chKeys.push(m.chapter);
        }
      }
    }
    if (chKeys.length === 0) {
      for (const k of [1, 2, 3, 4]) {
        chMeta[k] = `Chương ${k}`;
        chKeys.push(k);
      }
    }
    const chapters = {};
    for (const chKey of chKeys) {
      chapters[chKey] = {
        chapter: chKey,
        title: chMeta[chKey] || `Chương ${chKey}`,
        done: 0,
        total: 0,
        pct: 0,
        eDone: 0,
        eTotal: 0,
        qtDone: 0,
        qtTotal: 0,
        aDone: 0,
        aTotal: 0,
        vDone: 0,
        vTotal: 0,
        vTotalSec: 0,
        vDoneSec: 0
      };
    }

    let doneItems = 0;
    let pctSum = 0;
    for (const it of items) {
      const prog = getItemProgress(it.slug);
      const isDone = Boolean(prog.completed || prog.pct >= 100 || (it.kind === 'v' && completedVideoSlugSet.has(it.slug)));
      const itemPct = isDone ? 100 : Math.max(0, Math.min(99, Number(prog.pct) || 0));
      if (isDone) doneItems++;
      pctSum += itemPct;

      const vDur = it.kind === 'v' ? (Number(it.durationSec) || window.KAVVideoCurriculum?.getVideoDurationSec?.(it.slug) || 0) : 0;
      const kBucket = it.kind === 'quiz' || it.kind === 'test' ? 'qt' : it.kind;
      if (byKind[kBucket]) {
        byKind[kBucket].total++;
        if (isDone) byKind[kBucket].done++;
        if (kBucket === 'v') {
          byKind.v.totalSec += vDur;
          if (isDone) byKind.v.doneSec += vDur;
        }
      }

      const ch = Number(it.chapter) || 0;
      if (chapters[ch]) {
        chapters[ch].total++;
        if (isDone) chapters[ch].done++;
        if (kBucket === 'e') { chapters[ch].eTotal++; if (isDone) chapters[ch].eDone++; }
        if (kBucket === 'qt') { chapters[ch].qtTotal++; if (isDone) chapters[ch].qtDone++; }
        if (kBucket === 'a') { chapters[ch].aTotal++; if (isDone) chapters[ch].aDone++; }
        if (kBucket === 'v') {
          chapters[ch].vTotal++;
          chapters[ch].vTotalSec += vDur;
          if (isDone) {
            chapters[ch].vDone++;
            chapters[ch].vDoneSec += vDur;
          }
        }
      }
    }

    for (const c of Object.values(chapters)) {
      c.pct = c.total > 0 ? Math.round((c.done / c.total) * 100) : 0;
    }

    const totalItems = items.length;
    const itemCompletionPct = totalItems > 0 ? Math.round(pctSum / totalItems) : 0;
    const urlGrade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12;
    const officialMasteryPct =
      activeGrade === urlGrade && typeof courseMasteryInfo.pct === 'number' ? courseMasteryInfo.pct : null;
    const curSlug = getCurrentExerciseSlug();
    const currentItemProgress = curSlug ? getItemProgress(curSlug) : null;

    return {
      grade: activeGrade,
      chKeys,
      totalItems,
      doneItems,
      itemCompletionPct,
      officialMasteryPct,
      displayPct: officialMasteryPct !== null ? officialMasteryPct : itemCompletionPct,
      byKind,
      chapters,
      currentItemProgress
    };
  }

  let manualJumpSlug = '';

  if (typeof chrome !== 'undefined' && chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes[LEARNED_CACHE_KEY]?.newValue) {
          learnedCache = sanitizeLearnedCache(changes[LEARNED_CACHE_KEY].newValue);
        }
        if (changes[PROGRESS_BY_ACCOUNT_KEY]?.newValue && typeof changes[PROGRESS_BY_ACCOUNT_KEY].newValue === 'object') {
          courseProgressByAccount = { ...changes[PROGRESS_BY_ACCOUNT_KEY].newValue };
        }
        if (changes[PROGRESS_STORE_KEY]?.newValue) {
          const nextProg = changes[PROGRESS_STORE_KEY].newValue;
          const nextAccKey = typeof nextProg.accountKey === 'string' ? nextProg.accountKey : '';
          if (nextAccKey && nextAccKey !== activeAccount.key) {
            activeAccount = {
              ...activeAccount,
              key: nextAccKey,
              label: nextProg.accountLabel || nextAccKey,
              isLoggedIn: Boolean(nextProg.isLoggedIn)
            };
            courseProgressMap = nextProg.items && typeof nextProg.items === 'object' ? { ...nextProg.items } : {};
            courseMasteryInfo = nextProg.mastery && typeof nextProg.mastery === 'object'
              ? { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0, ...nextProg.mastery }
              : { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
            completedVideoSlugSet.clear();
            for (const [sl, val] of Object.entries(courseProgressMap)) {
              if (val && val.kind === 'v' && (val.completed || (val.pct || 0) >= 100)) {
                completedVideoSlugSet.add(sl);
              }
            }
          } else if (nextProg.items && typeof nextProg.items === 'object') {
            courseProgressMap = { ...nextProg.items };
            if (nextProg.mastery && typeof nextProg.mastery === 'object') {
              courseMasteryInfo = { ...courseMasteryInfo, ...nextProg.mastery };
            }
          }
          lastRenderedVlistSig = '';
          lastRenderedStatsSig = '';
          renderClassVideoListIfVisible(false);
          renderStatsPaneIfVisible(false);
        }
        if (changes[ANALYTICS_STORE_KEY]?.newValue) {
          analyticsData = { ...analyticsData, ...changes[ANALYTICS_STORE_KEY].newValue };
          lastRenderedStatsSig = '';
          renderStatsPaneIfVisible(false);
        }
        if (Array.isArray(changes[FAILED_NOTES_STORE_KEY]?.newValue)) {
          failedNotesList = changes[FAILED_NOTES_STORE_KEY].newValue;
          lastRenderedNotesSig = '';
          renderNotesPaneIfVisible(false);
          renderOverlayStatus();
        }
        if (changes.kavState?.newValue) {
          const next = changes.kavState.newValue;
          const wasRunning = state.isRunning;
          const wasTurbo = isTurboMode();
          state = {
            ...structuredClone(DEFAULT_STATE),
            ...next,
            stats: {
              ...DEFAULT_STATE.stats,
              ...(next.stats || {})
            }
          };
          syncOverlayInputsFromState();
          renderOverlayStatus();
          syncWakeLockAndKeepAlive();
          const nowTurbo = isTurboMode();
          if (nowTurbo && !wasTurbo) {
            skipCurrentWaitFlag = true;
          }
          if (!wasRunning && state.isRunning) {
            setStatus(
              nowTurbo
                ? '⚡ Đã bật SIÊU TỐC CẤP BÁCH 0–1s (KAV Pro v10.0)!'
                : '🚀 Đã bật tự động học KAV Pro v10.0!',
              nowTurbo ? '⚡ Siêu tốc!' : 'Đang chạy'
            );
          } else if (wasRunning && !state.isRunning) {
            if (turboTimerId) {
              clearTimeout(turboTimerId);
              turboTimerId = null;
            }
            thinkProgressPct = 0;
            setStatus('⏸ Đã tạm dừng.', 'Tạm dừng');
          }
          if (state.isRunning && nowTurbo && !isBusy) {
            setTimeout(() => {
              if (state.isRunning && !isBusy) runSingleCycle();
            }, 25);
          }
        }
      }
    });
  }

  // =========================================================================
  // 3C. Multi-Tab Parallel Worker Protocol (Parallel Exercises + Parallel Videos)
  // =========================================================================
  function canUseExtensionParallelApi() {
    return typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.sendMessage && chrome?.runtime?.id);
  }

  function sendBgMessage(msg) {
    if (!canUseExtensionParallelApi()) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (resp) => {
          if (chrome.runtime.lastError) return resolve(null);
          resolve(resp || null);
        });
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function registerAsParallelWorker() {
    if (!canUseExtensionParallelApi()) return null;
    const res = await sendBgMessage({ type: 'KAV_WORKER_REGISTER' });
    if (res && res.ok && res.assigned && res.task) {
      activeWorkerTask = res.task;
      if (isLicenseUnlocked()) {
        state.isRunning = true;
        if (activeWorkerTask.role === 'video') {
          state.mode = 'video_auto_100';
        } else {
          state.mode = 'solve_100_mastery';
        }
        state.playlistScope = 'single_current';
      }
      kavPushLog(
        'DOM',
        `⚡ Tab này là Luồng Song Song #${activeWorkerTask.slot} (${activeWorkerTask.role === 'video' ? 'Video' : 'Bài tập'}): ${activeWorkerTask.title}`
      );
      renderWorkerBanner();
      return activeWorkerTask;
    }
    activeWorkerTask = null;
    renderWorkerBanner();
    return null;
  }

  function sendWorkerHeartbeat({ pct, status, needsFocus = false } = {}) {
    if (!activeWorkerTask || !canUseExtensionParallelApi()) return;
    const now = Date.now();
    if (!needsFocus && now - lastWorkerHeartbeatMs < 2800) return;
    lastWorkerHeartbeatMs = now;
    sendBgMessage({
      type: 'KAV_WORKER_HEARTBEAT',
      pct: typeof pct === 'number' ? pct : undefined,
      status: status || currentStatus,
      needsFocus: Boolean(needsFocus)
    }).catch(() => {});
  }

  async function notifyWorkerItemCompleted(slug) {
    if (!activeWorkerTask || !canUseExtensionParallelApi()) return false;
    const res = await sendBgMessage({
      type: 'KAV_WORKER_ITEM_DONE',
      slug: slug || activeWorkerTask.slug || getCurrentExerciseSlug()
    });
    if (res && res.ok && res.nextTask) {
      activeWorkerTask = res.nextTask;
      completedUrlStamp = '';
      resetCurrentSetTracking();
      kavPushLog('DOM', `⚡ Luồng #${activeWorkerTask.slot} nhận bài mới: ${activeWorkerTask.title}`);
      setStatus(`⚡ Luồng #${activeWorkerTask.slot} chuyển bài tiếp: ${activeWorkerTask.title}`, `Luồng #${activeWorkerTask.slot}`);
      renderWorkerBanner();
      location.assign(activeWorkerTask.url);
      return true;
    }
    if (res && res.finished) {
      kavPushLog('DOM', `👑 Luồng #${activeWorkerTask.slot} đã hoàn thành toàn bộ hàng đợi!`);
      activeWorkerTask = null;
      toggleRunning(false);
      setStatus('👑 Luồng Song Song này đã hoàn thành 100% hàng đợi!', 'Xong luồng!');
      renderWorkerBanner();
      return true;
    }
    return false;
  }

  function buildParallelQueues(exScope, vidScope) {
    let resolvedExScope = exScope || 'mastery_full_toan12';
    if (resolvedExScope === 'mastery_full_toan12' && state.masteryStrategy === 'leapfrog') {
      resolvedExScope = 'mastery_leapfrog_toan12';
    } else if (resolvedExScope === 'mastery_full_toan11' && state.masteryStrategy === 'leapfrog') {
      resolvedExScope = 'mastery_leapfrog_toan11';
    } else if (resolvedExScope === 'mastery_full_toan10' && state.masteryStrategy === 'leapfrog') {
      resolvedExScope = 'mastery_leapfrog_toan10';
    }
    const exList = window.KAVCurriculum?.getPlaylistForScope(resolvedExScope, location.href, {
      masteryStrategy:
        resolvedExScope === 'mastery_leapfrog_toan12' ||
        resolvedExScope === 'mastery_leapfrog_toan11' ||
        resolvedExScope === 'mastery_leapfrog_toan10'
          ? 'leapfrog'
          : 'sequential'
    }) || [];
    const exerciseQueue = exList
      .filter((it) => it && it.slug && it.url && it.kind !== 'v')
      .map((it) => ({ slug: it.slug, url: it.url, title: it.title, kind: it.kind || 'e' }));

    let videoQueue = [];
    if (vidScope === 'videos_toan12' || vidScope === 'videos_lop_12') {
      videoQueue = (window.KAVCurriculum?.TOAN_12_VIDEOS || []).map((it) => ({
        slug: it.slug,
        url: it.url,
        title: it.title,
        kind: 'v'
      }));
    } else if (window.KAVVideoCurriculum?.getVideoPlaylist) {
      videoQueue = (window.KAVVideoCurriculum.getVideoPlaylist(vidScope || 'videos_lop_12', location.href) || []).map((v) => ({
        slug: v.slug,
        url: v.url,
        title: v.title,
        kind: 'v'
      }));
    }
    return { exerciseQueue, videoQueue };
  }

  async function refreshParallelStatus() {
    if (!canUseExtensionParallelApi()) return null;
    const res = await sendBgMessage({ type: 'KAV_PARALLEL_STATUS' });
    if (res && res.ok && res.session) {
      cachedParallelSnapshot = res.session;
      renderParallelPaneIfVisible();
      return res.session;
    }
    return null;
  }

  function getDesktopScreenBounds() {
    const s = window.screen || {};
    return {
      left: Number.isFinite(s.availLeft) ? s.availLeft : 0,
      top: Number.isFinite(s.availTop) ? s.availTop : 0,
      width: Number(s.availWidth) || Number(s.width) || 1920,
      height: Number(s.availHeight) || Number(s.height) || 1032
    };
  }

  async function startParallelFromUi({
    mode = 'parallel_hybrid',
    windowLayout = 'auto_grid',
    exerciseThreads = 2,
    videoThreads = 2,
    autoFocusVideos = true,
    videoFocusRotateSec = 8,
    exScope = 'mastery_full_toan12',
    vidScope = 'videos_lop_12'
  } = {}) {
    if (!isLicenseUnlocked()) {
      setStatus('🔒 Vui lòng kích hoạt Key bản quyền trước khi bật Đa Luồng Song Song!', 'Cần Key');
      return { ok: false, reason: 'Chưa kích hoạt Key bản quyền!' };
    }
    if (!canUseExtensionParallelApi()) {
      return {
        ok: false,
        reason: '⚠️ Chế độ Tự Chia Màn Hình Song Song cần cài Chrome / Edge Extension PC (v8.0) để mở và sắp xếp các cửa sổ!'
      };
    }
    const { exerciseQueue, videoQueue } = buildParallelQueues(exScope, vidScope);
    const res = await sendBgMessage({
      type: 'KAV_PARALLEL_START',
      config: {
        mode,
        windowLayout,
        screenBounds: getDesktopScreenBounds(),
        exerciseThreads,
        videoThreads,
        autoFocusVideos,
        videoFocusRotateSec,
        skipMastered: state.skipMasteredItems !== false,
        exerciseQueue,
        videoQueue
      }
    });
    if (res && res.ok && res.session) {
      cachedParallelSnapshot = res.session;
      kavPushLog('DOM', `🪟 Đã khởi chạy ${res.spawned} cửa sổ/luồng song song (${mode} • ${windowLayout})!`);
      renderParallelPaneIfVisible();
    }
    return res || { ok: false, reason: 'Không kết nối được với Background Service Worker.' };
  }

  async function retileParallelFromUi(windowLayout = 'auto_grid') {
    if (!canUseExtensionParallelApi()) return { ok: false };
    const res = await sendBgMessage({
      type: 'KAV_PARALLEL_RETILE',
      screenBounds: getDesktopScreenBounds(),
      windowLayout
    });
    if (res && res.session) {
      cachedParallelSnapshot = res.session;
      renderParallelPaneIfVisible();
    }
    return res || { ok: false };
  }

  async function stopParallelFromUi(closeTabs = false) {
    if (!canUseExtensionParallelApi()) return { ok: false };
    const res = await sendBgMessage({ type: 'KAV_PARALLEL_STOP', closeTabs: Boolean(closeTabs) });
    if (res && res.session) {
      cachedParallelSnapshot = res.session;
      renderParallelPaneIfVisible();
    }
    return res || { ok: false };
  }

  function saveAccountToSavedList(username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (!u || !p) return false;
    if (!Array.isArray(state.savedKavAccounts)) state.savedKavAccounts = [];
    const idx = state.savedKavAccounts.findIndex((a) => a && a.user.toLowerCase() === u.toLowerCase());
    const entry = { user: u, pass: p, updatedAt: Date.now() };
    if (idx !== -1) state.savedKavAccounts.splice(idx, 1);
    state.savedKavAccounts.unshift(entry);
    if (state.savedKavAccounts.length > 10) state.savedKavAccounts.length = 10;
    state.kavAccountUser = u;
    state.kavAccountPass = p;
    saveState();
    renderSavedAccountsList();
    renderOverlayStatus();
    return true;
  }

  function removeAccountFromSavedList(username) {
    const u = String(username || '').trim().toLowerCase();
    state.savedKavAccounts = (state.savedKavAccounts || []).filter((a) => a && a.user.toLowerCase() !== u);
    saveState();
    renderSavedAccountsList();
  }

  async function performKavAutoLogin({ username, password, forceNavigate = false } = {}) {
    const u = String(username !== undefined ? username : state.kavAccountUser || '').trim();
    const p = String(password !== undefined ? password : state.kavAccountPass || '');
    if (!u || !p) {
      setStatus('⚠️ Vui lòng nhập đầy đủ Email/Tên đăng nhập và Mật khẩu KAV!', 'Thiếu TK');
      return { ok: false, reason: 'missing_credentials' };
    }
    state.kavAccountUser = u;
    state.kavAccountPass = p;
    saveAccountToSavedList(u, p);

    const onLoginPage = /\/login\b/i.test(location.pathname);
    if (!onLoginPage) {
      state.pendingAutoLogin = true;
      state.returnUrlAfterLogin =
        /\/(logout|login)\b/i.test(location.pathname) ? TARGET_EXERCISE_URL : location.href;
      saveState();
      kavPushLog('DOM', `🔑 Chuyển tới trang đăng nhập KAV để tự đăng nhập tài khoản "${u}"...`);
      setStatus(`🔑 Đang mở trang đăng nhập để tự động vào tài khoản ${u}...`, 'Mở Login...');
      if (forceNavigate || !activeAccount.isLoggedIn) {
        location.assign('https://vi.khanacademy.org/login');
        return { ok: true, navigating: true };
      }
    }

    lastLoginAttemptTs = Date.now();
    loginPageAttemptCount++;
    setStatus(`🔑 Đang tự điền Email/Mật khẩu KAV cho "${u}" (lần ${loginPageAttemptCount})...`, 'Đăng nhập...');
    kavPushLog('DOM', `🔑 Auto-Login KAV: điền tài khoản "${u}" (lần ${loginPageAttemptCount})`);

    const res = await callPageBridge('auto_fill_kav_login', { username: u, password: p }, 6000);
    if (res && res.ok) {
      state.pendingAutoLogin = true;
      saveState();
      setStatus(`✅ Đã gửi đăng nhập "${u}" — đang đợi Khan Academy chuyển trang & nạp tiến độ...`, 'Đã gửi Login');
      kavPushLog('DOM', `✅ Đã điền & bấm Đăng nhập cho "${u}" (${res.submitMethod || 'button'})`);
      return res;
    }
    setStatus(`⚠️ Chưa thấy ô đăng nhập (${res?.reason || 'đang tải trang'}) — sẽ thử lại...`, 'Đợi form');
    return res || { ok: false, reason: 'bridge_failed' };
  }

  async function performKavLogoutAndSwitch({ username, password } = {}) {
    const u = String(username !== undefined ? username : state.kavAccountUser || '').trim();
    const p = String(password !== undefined ? password : state.kavAccountPass || '');
    if (u && p) {
      saveAccountToSavedList(u, p);
      state.pendingAutoLogin = true;
      state.returnUrlAfterLogin =
        /\/(logout|login)\b/i.test(location.pathname) ? TARGET_EXERCISE_URL : location.href;
    } else {
      state.pendingAutoLogin = false;
    }
    saveState();

    // Clear in-memory account progress right away so outgoing account never bleeds into incoming account
    courseProgressMap = {};
    courseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
    completedVideoSlugSet.clear();
    resetCurrentSetTracking();
    lastRenderedVlistSig = '';
    lastRenderedStatsSig = '';

    kavPushLog(
      'DOM',
      u && p
        ? `🚪 Đăng xuất tài khoản cũ & tự chuyển sang "${u}"...`
        : '🚪 Đang đăng xuất tài khoản KAV hiện tại...'
    );
    setStatus(
      u && p ? `🚪 Đang đăng xuất & tự đăng nhập sang "${u}"...` : '🚪 Đang đăng xuất tài khoản KAV...',
      'Đăng xuất...'
    );

    const res = await callPageBridge('trigger_kav_logout', { redirectToLogin: true }, 6000);
    if (!res || !res.ok) {
      location.assign('https://vi.khanacademy.org/logout');
    }
    return res || { ok: true };
  }

  if (typeof chrome !== 'undefined' && chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'KAV_GET_LIVE_STATUS') {
        sendResponse({
          state,
          license: { unlocked: true, managed: true },
          logs: consoleLogs.slice(-100),
          elapsedMs: getTotalElapsedMs(),
          currentStatus,
          currentMathPreview,
          url: location.href,
          account: activeAccount,
          courseMastery: courseMasteryInfo,
          progressSummary: computeCourseSummary(),
          analytics: analyticsData,
          failedNotes: failedNotesList,
          failedNotesCount: failedNotesList.filter((n) => n.status !== 'reviewed').length,
          failedNotesTotal: failedNotesList.length
        });
        return true;
      }
      if (msg?.type === 'KAV_AUTO_LOGIN') {
        performKavAutoLogin({
          username: msg.username,
          password: msg.password,
          forceNavigate: true
        })
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_LOGOUT_SWITCH') {
        performKavLogoutAndSwitch({
          username: msg.username,
          password: msg.password
        })
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_WORKER_STOP') {
        activeWorkerTask = null;
        renderWorkerBanner();
        toggleRunning(false);
        sendResponse({ ok: true });
        return true;
      }
      if (msg?.type === 'KAV_TOGGLE_RUN') {
        toggleRunning(msg.forceState);
        sendResponse({ ok: true, state });
        return true;
      }
      if (msg?.type === 'KAV_SKIP_WAIT') {
        skipCurrentWaitFlag = true;
        sendResponse({ ok: true });
        return true;
      }
      if (msg?.type === 'KAV_NEXT_EXERCISE') {
        hopToNextItemInPlaylist(true);
        sendResponse({ ok: true });
        return true;
      }
      if (msg?.type === 'KAV_RESET_STATS') {
        resetSessionStats();
        sendResponse({ ok: true, state });
        return true;
      }
      if (msg?.type === 'KAV_EXHAUSTIVE_SCAN') {
        triggerExhaustiveScan(true, { resetBeforeScan: true })
          .then((res) =>
            sendResponse({
              ok: Boolean(res?.ok),
              account: activeAccount,
              summary: computeCourseSummary(),
              courseMastery: courseMasteryInfo
            })
          )
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_TEST_GEMINI') {
        const key = msg.apiKey !== undefined ? msg.apiKey : state.geminiApiKey;
        const model = msg.model || getEffectiveGeminiModel();
        if (!window.KAVGeminiSolver) {
          sendResponse({ ok: false, error: 'Chưa nạp module KAVGeminiSolver' });
          return true;
        }
        window.KAVGeminiSolver.testConnectionAndListModels(key, model)
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      return false;
    });
  }

  function isVideoOnlyScope(scope) {
    const s = String(scope || '');
    return s === 'videos_toan12' || s === 'videos_toan11' || s === 'videos_toan10' || s === 'current_grade_videos' || s === 'videos_all_6_12' || /^videos_lop_\d+$/.test(s);
  }

  function isArticleOnlyScope(scope) {
    const s = String(scope || '');
    return s === 'articles_toan12' || s === 'articles_toan11' || s === 'articles_toan10';
  }

  function isLeapfrogScope(scope) {
    const s = String(scope || '');
    return s === 'mastery_leapfrog_toan12' || s === 'mastery_leapfrog_toan11' || s === 'mastery_leapfrog_toan10';
  }

  function isFullMasteryScope(scope) {
    const s = String(scope || '');
    return s === 'mastery_full_toan12' || s === 'mastery_full_toan11' || s === 'mastery_full_toan10';
  }

  function getEffectiveMasteryScope(rawScope) {
    const s = String(rawScope || 'single_current');
    if (s === 'mastery_full_toan12' && state.masteryStrategy === 'leapfrog') {
      return 'mastery_leapfrog_toan12';
    }
    if (s === 'mastery_full_toan11' && state.masteryStrategy === 'leapfrog') {
      return 'mastery_leapfrog_toan11';
    }
    if (s === 'mastery_full_toan10' && state.masteryStrategy === 'leapfrog') {
      return 'mastery_leapfrog_toan10';
    }
    return s;
  }

  function setMasteryStrategy(strategy) {
    const nextStrat = strategy === 'leapfrog' ? 'leapfrog' : 'sequential';
    state.masteryStrategy = nextStrat;
    if (!isFullMasteryScope(state.playlistScope)) {
      const detectedGrade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12;
      state.playlistScope =
        detectedGrade === 10
          ? 'mastery_full_toan10'
          : detectedGrade === 11
            ? 'mastery_full_toan11'
            : 'mastery_full_toan12';
    }
    const gradeTag = state.playlistScope === 'mastery_full_toan10' ? '10' : state.playlistScope === 'mastery_full_toan11' ? '11' : '12';
    if (state.mode === 'video_auto_100' || state.mode === 'article_auto_100' || state.mode === 'time_farm_integral') {
      state.mode = 'solve_100_mastery';
    }
    state.currentExLoops = 0;
    resetCurrentSetTracking();
    kavPushLog(
      'DOM',
      nextStrat === 'leapfrog'
        ? `⚡ Chuyển Tinh thông FULL Toán ${gradeTag} sang kiểu NHẢY CÓC (Kiểm tra nhỏ → Kiểm tra lớn từng chương)!`
        : `🐢 Chuyển Tinh thông FULL Toán ${gradeTag} sang kiểu MẶC ĐỊNH (${gradeTag === '10' ? 'Từng bài nhỏ → KT nhỏ → KT lớn, C1 → C10' : gradeTag === '11' ? 'Từng bài nhỏ → KT nhỏ → KT lớn, C1 → C9' : 'Từng bài nhỏ → KT nhỏ → KT lớn, C1 → C3 → C4'})!`
    );
    saveState();
    syncOverlayInputsFromState();
    renderOverlayStatus();
    renderClassVideoListIfVisible(true);
  }

  window.KAVController = {
    toggleRunning: (v) => toggleRunning(v),
    skipWait: () => {
      if (!state.isRunning) toggleRunning(true);
      skipCurrentWaitFlag = true;
    },
    hopNextExercise: () => hopToNextItemInPlaylist(true),
    setMasteryStrategy: (strat) => setMasteryStrategy(strat),
    getEffectiveMasteryScope: (s) => getEffectiveMasteryScope(s || state.playlistScope),
    pickNextItemInPlaylist: (sc, u, skip) => pickNextItemInPlaylist(sc, u, skip),
    setAutoStopDuration: (minutes) => setAutoStopDuration(minutes),
    setAutoStopDateTime: (tsOrIso) => setAutoStopDateTime(tsOrIso),
    clearAutoStop: () => clearAutoStop(),
    getAutoStopStatus: (nowMs) => getAutoStopStatus(nowMs),
    checkAndHandleTargetDurationReached: () => checkAndHandleTargetDurationReached(),
    auditMasteryGaps: (grade) => auditCourseMasteryGaps(grade),
    repairFirstMasteryGap: (grade, opts) => repairFirstMasteryGap(grade, opts),
    getErrorStats: () => getErrorStatsSummary(),
    exportFailedNotesMarkdown: () => exportFailedNotesMarkdown(),
    exportFailedNotesJson: () => exportFailedNotesJson(),
    getFailedNotes: () => failedNotesList,
    saveFailedQuestionNote: (args) => saveFailedQuestionNote(args),
    recordErrorAnalytic: (args) => recordErrorAnalytic(args),
    mergeProgressMap: (prog, mastery, opts) => mergeProgressMap(prog, mastery, opts),
    getCourseTabPrefs: () => ({ ...(state.courseTabPrefs || DEFAULT_STATE.courseTabPrefs) }),
    setCourseTabPrefs: (patch = {}) => {
      if (patch.gradeFilter !== undefined) catalogGradeFilter = String(patch.gradeFilter);
      if (patch.kindFilter !== undefined) catalogKindFilter = String(patch.kindFilter);
      if (patch.chapterFilter !== undefined) catalogChapterFilter = String(patch.chapterFilter);
      if (patch.statusFilter !== undefined) catalogStatusFilter = String(patch.statusFilter);
      if (patch.searchQuery !== undefined) vlistSearchQuery = String(patch.searchQuery);
      persistCourseTabPrefs({ scrollTop: typeof patch.scrollTop === 'number' ? patch.scrollTop : undefined });
      syncOverlayInputsFromState();
      renderClassVideoListIfVisible(true);
      return { ...(state.courseTabPrefs || DEFAULT_STATE.courseTabPrefs) };
    },
    setScope: (scope) => {
      if (scope === 'mastery_leapfrog_toan12') {
        state.playlistScope = 'mastery_full_toan12';
        state.masteryStrategy = 'leapfrog';
      } else if (scope === 'mastery_sequential_toan12') {
        state.playlistScope = 'mastery_full_toan12';
        state.masteryStrategy = 'sequential';
      } else if (scope === 'mastery_leapfrog_toan11') {
        state.playlistScope = 'mastery_full_toan11';
        state.masteryStrategy = 'leapfrog';
      } else if (scope === 'mastery_sequential_toan11') {
        state.playlistScope = 'mastery_full_toan11';
        state.masteryStrategy = 'sequential';
      } else if (scope === 'mastery_leapfrog_toan10') {
        state.playlistScope = 'mastery_full_toan10';
        state.masteryStrategy = 'leapfrog';
      } else if (scope === 'mastery_sequential_toan10') {
        state.playlistScope = 'mastery_full_toan10';
        state.masteryStrategy = 'sequential';
      } else {
        state.playlistScope = scope;
      }
      if (state.playlistScope === 'time_farm_integral') {
        state.mode = 'time_farm_integral';
      } else if (isVideoOnlyScope(state.playlistScope)) {
        state.mode = 'video_auto_100';
      } else if (isArticleOnlyScope(state.playlistScope)) {
        state.mode = 'article_auto_100';
      } else if (state.mode === 'video_auto_100' || state.mode === 'article_auto_100' || state.mode === 'time_farm_integral') {
        state.mode = 'solve_100_mastery';
      }
      state.currentExLoops = 0;
      resetCurrentSetTracking();
      if (state.playlistScope === 'single_current' && /\/(e|v|a|quiz|test)\//.test(location.pathname)) {
        state.lockedUrl = location.href;
      } else if (state.playlistScope === 'time_farm_integral') {
        state.lockedUrl = TARGET_EXERCISE_URL;
      }
      saveState();
      syncOverlayInputsFromState();
      renderOverlayStatus();
      renderClassVideoListIfVisible(true);
    },
    toggleNightMode: (v) => toggleNightMode(v),
    runSingleCycle: () => runSingleCycle(),
    triggerExhaustiveScan: (manual = true, opts = {}) => triggerExhaustiveScan(manual, opts),
    getActiveAccount: () => ({ ...activeAccount }),
    syncActiveAccount: (acc, opts) => syncActiveAccount(acc, opts),
    getCourseProgressMap: () => courseProgressMap,
    getAnalyticsData: () => analyticsData,
    getCourseSummary: () => computeCourseSummary(),
    getFailedNotes: () => failedNotesList,
    saveFailedQuestionNote: (opts) => saveFailedQuestionNote(opts),
    updateFailedNote: (id, patch) => updateFailedNote(id, patch),
    deleteFailedNote: (id) => deleteFailedNote(id),
    exportFailedNotesMarkdown: () => exportFailedNotesMarkdown(),
    getQuestionAttemptState: () => ({ ...questionAttemptState }),
    bookmarkCurrentQuestion: () => bookmarkCurrentQuestionManually(),
    getState: () => state,
    setStatePatch: (patch) => {
      Object.assign(state, patch || {});
      saveState();
      applyDesktopModeAndResponsiveScale();
      syncOverlayInputsFromState();
      renderOverlayStatus();
    },
    isSummaryScreenVisible: () => isSummaryScreenVisible(),
    didSummaryAchieve100Percent: () => didSummaryAchieve100Percent(),
    findIntroStartButton: () => findIntroStartButton(),
    findSummaryRedoButton: () => findSummaryRedoButton(),
    hasEditableQuestionWidget: () => hasEditableQuestionWidget(),
    isTurboMode: () => isTurboMode(),
    getQuestionsCompletedInCurrentSet: () => questionsCompletedInCurrentSet,
    isUnlocked: () => true,
    autoLogin: (opts) => performKavAutoLogin(opts),
    logoutAndSwitch: (opts) => performKavLogoutAndSwitch(opts),
    applyResponsiveScale: () => applyDesktopModeAndResponsiveScale()
  };

  // =========================================================================
  // 4. Real In-Page SPA Item Clicking (Zero Tab Switching!)
  // =========================================================================
  function getCurrentPageKind() {
    const p = location.pathname;
    if (p.includes('/v/')) return 'v';
    if (p.includes('/a/')) return 'a';
    if (p.includes('/quiz/')) return 'quiz';
    if (p.includes('/test/')) return 'test';
    if (p.includes('/e/')) return 'e';
    return 'overview';
  }

  function getCurrentExerciseSlug() {
    const m = location.pathname.match(/\/(?:e|v|a|quiz|test)\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  // -------------------------------------------------------------------------
  // v6.0+ Per-set & per-question progress tracking
  // -------------------------------------------------------------------------
  function resetQuestionAttemptTracking() {
    questionAttemptState = { key: '', wrongCount: 0, triedAnswers: [], attemptsLog: [], notedWithoutHint: false };
  }

  function resetCurrentSetTracking() {
    questionsCompletedInCurrentSet = 0;
    currentSetMistakes = 0;
    skippedWithoutLearnInCurrentSet = false;
    resetQuestionAttemptTracking();
  }

  function syncSetTrackingWithLocation() {
    if (location.pathname !== setTrackingPath) {
      setTrackingPath = location.pathname;
      resetCurrentSetTracking();
      consecutivePerfectSetsOnSlug = 0;
      consecutiveSkippedSetsOnSlug = 0;
      consecutiveProgressSlug = '';
      if (manualJumpSlug && getCurrentExerciseSlug() !== manualJumpSlug) {
        manualJumpSlug = '';
      }
    }
  }

  async function navigateInPageToItem(targetItem) {
    if (!targetItem || !targetItem.url) return false;
    state.lockedUrl = targetItem.url;
    resetCurrentSetTracking();
    saveState();

    // 1. Try clicking the actual <a> link right inside Khan Academy's DOM (SPA navigation, 0 reload!)
    const clickRes = await callPageBridge('click_inpage_item', {
      targetUrl: targetItem.url,
      targetSlug: targetItem.slug
    });

    if (clickRes && clickRes.clickedInDom) {
      await sleep(isTurboMode() ? 220 : 1200);
      return true;
    }

    // 2. Fallback if target belongs to another chapter not rendered in current sidebar: navigate in SAME window
    location.assign(targetItem.url);
    return true;
  }

  const leapfrogUnitTestPasses = {}; // slug -> count of 100% unit-test passes in this session
  const masteryGapRepairPasses = {}; // unitTestSlug -> count of gap-repair unit-test attempts in this run

  function getChapterMetaForGrade(grade) {
    const g = Number(grade);
    if (g === 10) return window.KAVCurriculum?.TOAN_10_CHAPTER_META || [];
    if (g === 11) return window.KAVCurriculum?.TOAN_11_CHAPTER_META || [];
    return window.KAVCurriculum?.CHAPTER_META || [];
  }

  function isChapterFullyMastered(chapterNum, grade = 12) {
    if (!chapterNum || chapterNum <= 0) return false;
    const metaList = getChapterMetaForGrade(grade);
    const meta = metaList.find((m) => m.chapter === chapterNum);
    const exSlugs = window.KAVCurriculum?.getExercisesInChapter?.(chapterNum, grade) || [];
    // If ANY individual exercise is explicitly recorded as non-MASTERED (UNSTARTED/ATTEMPTED/FAMILIAR/PROFICIENT), it's a gap!
    if (exSlugs.length > 0) {
      const hasKnownUnmasteredSkill = exSlugs.some((s) => {
        const p = getItemProgress(s);
        return p && p.status && p.status !== 'MASTERED';
      });
      if (hasKnownUnmasteredSkill) return false;
    }
    if (meta && meta.unitId && courseMasteryInfo?.units?.[meta.unitId]) {
      const uPct = Number(courseMasteryInfo.units[meta.unitId].pct);
      if (Number.isFinite(uPct)) return uPct >= 100;
    }
    if (exSlugs.length === 0) return false;
    return exSlugs.every((s) => {
      const p = getItemProgress(s);
      return p && p.status === 'MASTERED';
    });
  }

  /**
   * Audits EVERY chapter & EVERY exercise of the given grade (10, 11, or 12) for true 100% Tinh thông (MASTERED).
   * If even 1 single skill in a chapter is NOT MASTERED (a "lủng" / gap), flags that chapter and attaches its
   * exact Unit Test (`Bài kiểm tra lớn`) so the Full Mastery engine automatically navigates there to repair it!
   */
  function auditCourseMasteryGaps(grade = 12) {
    const g = Number(grade) || 12;
    const catalog = getMergedCourseCatalog(g);
    const metaList = getChapterMetaForGrade(g);
    const exercises = catalog.filter((it) => it.kind === 'e');
    const unitTests = catalog.filter((it) => it.kind === 'test' && (it.chapter || 0) > 0);
    const courseChallengeItem = catalog.find((it) => it.kind === 'test' && (it.chapter || 0) === 0) || null;

    const gapSkills = [];
    const byChapter = new Map();

    for (const ex of exercises) {
      const ch = Number(ex.chapter) || 0;
      if (!byChapter.has(ch)) {
        const m = metaList.find((x) => x.chapter === ch) || null;
        const uRec = m && m.unitId ? courseMasteryInfo?.units?.[m.unitId] : null;
        byChapter.set(ch, {
          chapter: ch,
          title: m?.title || `Chương ${ch}`,
          unitId: m?.unitId || '',
          unitPct: uRec && Number.isFinite(Number(uRec.pct)) ? Number(uRec.pct) : null,
          totalSkills: 0,
          masteredSkills: 0,
          missingSkills: [],
          unitTestItem: unitTests.find((t) => Number(t.chapter) === ch) || null,
          courseChallengeItem
        });
      }
      const bucket = byChapter.get(ch);
      bucket.totalSkills++;
      const p = getItemProgress(ex.slug);
      const isMastered = Boolean(p && p.status === 'MASTERED');
      if (isMastered) {
        bucket.masteredSkills++;
      } else {
        const gapRec = {
          slug: ex.slug,
          title: ex.title,
          chapter: ch,
          status: p?.status || 'UNSTARTED',
          pct: Number(p?.pct) || 0,
          url: ex.url
        };
        bucket.missingSkills.push(gapRec);
        gapSkills.push(gapRec);
      }
    }

    const gapChapters = [];
    for (const bucket of Array.from(byChapter.values()).sort((a, b) => a.chapter - b.chapter)) {
      const unitPctGap = bucket.unitPct !== null && bucket.unitPct < 100;
      const skillGap = bucket.missingSkills.length > 0;
      if (unitPctGap || skillGap) {
        gapChapters.push({
          ...bucket,
          repairTarget: bucket.unitTestItem || bucket.missingSkills[0] || courseChallengeItem || null
        });
      }
    }

    const urlGrade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 0;
    const officialCoursePct =
      urlGrade === g && typeof courseMasteryInfo?.pct === 'number' ? courseMasteryInfo.pct : null;
    const isFullyMastered =
      gapChapters.length === 0 && (officialCoursePct === null || officialCoursePct >= 100);

    return {
      grade: g,
      totalSkills: exercises.length,
      masteredSkills: exercises.length - gapSkills.length,
      gapSkills,
      gapChapters,
      officialCoursePct,
      courseChallengeItem,
      isFullyMastered
    };
  }

  async function repairFirstMasteryGap(grade = null, { autoStart = true } = {}) {
    const g = Number(grade) || window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12;
    const audit = auditCourseMasteryGaps(g);
    if (audit.isFullyMastered || audit.gapChapters.length === 0) {
      setStatus(`👑 Toán ${g} đã FULL 100% Tinh thông (${audit.masteredSkills}/${audit.totalSkills} kỹ năng, 0 lủng)!`, 'Full 100%!');
      return { ok: true, alreadyMastered: true, audit };
    }
    const targetCh = audit.gapChapters[0];
    const targetItem = targetCh.unitTestItem || targetCh.missingSkills[0] || audit.courseChallengeItem;
    if (!targetItem) return { ok: false, audit };

    if (autoStart) {
      state.playlistScope = g === 10 ? 'mastery_full_toan10' : g === 11 ? 'mastery_full_toan11' : 'mastery_full_toan12';
      state.mode = 'solve_100_mastery';
      state.require100Percent = true;
      if (!state.isRunning) toggleRunning(true);
    }
    const isUnitTest = targetItem.kind === 'test';
    const msg = isUnitTest
      ? `🛡️ Vá lủng Tinh thông Toán ${g} — Chương ${targetCh.chapter} còn ${targetCh.missingSkills.length} kỹ năng chưa Tinh thông → Vào Bài kiểm tra lớn Chương ${targetCh.chapter}!`
      : `🛡️ Vá lủng Tinh thông Toán ${g} — Chương ${targetCh.chapter} → Vào "${targetItem.title}"!`;
    setStatus(msg, `Vá lủng C${targetCh.chapter}`);
    kavPushLog('DOM', msg);
    await navigateInPageToItem(targetItem);
    return { ok: true, alreadyMastered: false, targetChapter: targetCh.chapter, targetItem, audit };
  }

  function areQuizExercisesAlreadyProficient(quizSlug) {
    const exSlugs = window.KAVCurriculum?.getExercisesCoveredByQuiz?.(quizSlug) || [];
    if (exSlugs.length === 0) return false;
    return exSlugs.every((s) => {
      const p = getItemProgress(s);
      return p && (p.status === 'PROFICIENT' || p.status === 'MASTERED' || (p.pct || 0) >= 100);
    });
  }

  function isItemDoneForScope(candidate, resolvedScope) {
    if (!candidate || !candidate.slug) return false;
    const prog = getItemProgress(candidate.slug);
    const grade = candidate.grade || (window.KAVCurriculum?.detectGradeFromScope?.(resolvedScope) || 12);
    const isFullM = isFullMasteryScope(resolvedScope) || isLeapfrogScope(resolvedScope);
    if (isLeapfrogScope(resolvedScope)) {
      if (candidate.chapter > 0 && isChapterFullyMastered(candidate.chapter, grade)) return true;
      if (candidate.kind === 'quiz') {
        return (prog.pct || 0) >= 100 || areQuizExercisesAlreadyProficient(candidate.slug);
      }
      if (candidate.kind === 'test') {
        if (candidate.chapter > 0 && !isChapterFullyMastered(candidate.chapter, grade)) {
          const passes = (leapfrogUnitTestPasses[candidate.slug] || 0) + (masteryGapRepairPasses[candidate.slug] || 0);
          if (passes < 4) return false;
        }
        return (prog.pct || 0) >= 100;
      }
    }
    if (candidate.kind === 'test' && candidate.chapter > 0) {
      if (isChapterFullyMastered(candidate.chapter, grade)) return true;
      // In Full Mastery mode, NEVER consider a chapter's Unit Test "done" if any skill in that chapter is still NOT MASTERED!
      if (isFullM && (masteryGapRepairPasses[candidate.slug] || 0) < 4) return false;
    }
    return (prog.pct || 0) >= 100;
  }

  function pickNextItemInPlaylist(effectiveScope, currentUrl, skipCompleted = false) {
    if (!window.KAVCurriculum) return null;
    const resolvedScope = getEffectiveMasteryScope(effectiveScope);
    const playlist =
      window.KAVCurriculum.getPlaylistForScope(resolvedScope, currentUrl, {
        masteryStrategy: isLeapfrogScope(resolvedScope) ? 'leapfrog' : state.masteryStrategy
      }) || [];
    if (playlist.length === 0) return null;

    const curIdx = window.KAVCurriculum.findExerciseIndexByUrl(playlist, currentUrl);
    const startIdx = curIdx === -1 ? 0 : (curIdx + 1) % playlist.length;

    if (skipCompleted) {
      const scanOrderStart =
        curIdx === -1 ||
        isFullMasteryScope(resolvedScope) ||
        isLeapfrogScope(resolvedScope)
          ? (curIdx === -1 ? 0 : startIdx)
          : startIdx;

      // In Full Toán 12 (Sequential or Leapfrog): prioritize earliest unfinished item if current item was out-of-order,
      // otherwise continue forward in natural chapter order without EVER jumping to course-challenge!
      if (curIdx === -1) {
        for (let idx = 0; idx < playlist.length; idx++) {
          const candidate = playlist[idx];
          if (!isItemDoneForScope(candidate, resolvedScope)) {
            return { item: candidate, index: idx, total: playlist.length, allCompleted: false, resolvedScope };
          }
        }
        return { item: null, index: -1, total: playlist.length, allCompleted: true, resolvedScope };
      }

      for (let offset = 0; offset < playlist.length; offset++) {
        const idx = (scanOrderStart + offset) % playlist.length;
        const candidate = playlist[idx];
        if (!isItemDoneForScope(candidate, resolvedScope)) {
          return { item: candidate, index: idx, total: playlist.length, allCompleted: false, resolvedScope };
        }
      }
      return { item: null, index: -1, total: playlist.length, allCompleted: true, resolvedScope };
    }

    return { item: playlist[startIdx], index: startIdx, total: playlist.length, allCompleted: false, resolvedScope };
  }

  function getDefaultArticleScope() {
    const grade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href);
    if (grade === 10 || /toan10|t10_/i.test(state.playlistScope || '')) {
      return 'articles_toan10';
    }
    if (grade === 11 || /toan11|t11_/i.test(state.playlistScope || '')) {
      return 'articles_toan11';
    }
    return 'articles_toan12';
  }

  function getDefaultVideoScope() {
    const grade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href);
    if (grade === 10 || /toan10|t10_/i.test(state.playlistScope || '')) {
      return 'videos_toan10';
    }
    if (grade === 11 || /toan11|t11_/i.test(state.playlistScope || '')) {
      return 'videos_toan11';
    }
    return 'videos_toan12';
  }

  async function hopToNextItemInPlaylist(manualTrigger = false) {
    if (state.managerControlled) { toggleRunning(false); return; }
    let effectiveScope = state.playlistScope;
    if (state.mode === 'video_auto_100' && effectiveScope === 'single_current') {
      effectiveScope = getDefaultVideoScope();
    } else if (state.mode === 'article_auto_100' && effectiveScope === 'single_current') {
      effectiveScope = getDefaultArticleScope();
    } else if (effectiveScope === 'single_current' && manualTrigger) {
      const grade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href);
      effectiveScope =
        grade === 10 ? 'mastery_full_toan10' : grade === 11 ? 'mastery_full_toan11' : 'mastery_full_toan12';
    }
    if (effectiveScope === 'single_current') return false;

    const resolvedScope = getEffectiveMasteryScope(effectiveScope);

    const tryClickNextContentCta = async () => {
      const nextCta = Array.from(document.querySelectorAll('a[href]')).find((a) => {
        if (!isVisible(a)) return false;
        const t = normalizeText(a);
        return t.includes('nội dung kế tiếp') || t.includes('next');
      });
      if (nextCta && nextCta.href) {
        nextCta.removeAttribute('target');
        state.currentExLoops = 0;
        resetCurrentSetTracking();
        state.lockedUrl = nextCta.href;
        saveState();
        await smartClick(nextCta, { sendEnter: false });
        return true;
      }
      return false;
    };

    // If sidebar_auto, try clicking "Nội dung kế tiếp..." button directly on page first!
    if (resolvedScope === 'sidebar_auto') {
      if (await tryClickNextContentCta()) return true;
    }

    const shouldSkipDone = !manualTrigger && state.skipMasteredItems !== false;
    const nextInfo = pickNextItemInPlaylist(resolvedScope, location.href, shouldSkipDone);
    if (nextInfo && nextInfo.allCompleted && shouldSkipDone) {
      // TRUE 100% FULL-MASTERY VERIFICATION & GAP-REPAIR LOOP:
      // Never declare 100% Tinh thông while ANY chapter still has even 1 un-mastered skill ("lủng")!
      if (isFullMasteryScope(resolvedScope) || isLeapfrogScope(resolvedScope)) {
        const auditGrade = window.KAVCurriculum?.detectGradeFromScope?.(resolvedScope) ||
          window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12;
        try {
          const sbFresh = await callPageBridge('read_sidebar_progress', {}, 2200);
          if (sbFresh?.progressBySlug || sbFresh?.courseMastery) {
            mergeProgressMap(sbFresh.progressBySlug, sbFresh.courseMastery);
          }
        } catch (_) {}
        const audit = auditCourseMasteryGaps(auditGrade);
        if (!audit.isFullyMastered && audit.gapChapters.length > 0) {
          const repairable = audit.gapChapters.find((gCh) => {
            const target = gCh.unitTestItem || gCh.missingSkills[0] || audit.courseChallengeItem;
            return target && (masteryGapRepairPasses[target.slug] || 0) < 4;
          });
          if (repairable) {
            const target = repairable.unitTestItem || repairable.missingSkills[0] || audit.courseChallengeItem;
            masteryGapRepairPasses[target.slug] = (masteryGapRepairPasses[target.slug] || 0) + 1;
            const passNo = masteryGapRepairPasses[target.slug];
            state.currentExLoops = 0;
            resetCurrentSetTracking();
            saveState();
            const gapMsg = repairable.unitTestItem
              ? `🛡️ Phát hiện lủng Tinh thông Toán ${auditGrade} (Chương ${repairable.chapter} còn ${repairable.missingSkills.length} kỹ năng chưa Tinh thông) → Tự động làm Bài kiểm tra lớn Chương ${repairable.chapter} (lượt vá #${passNo})!`
              : `🛡️ Phát hiện lủng Tinh thông Toán ${auditGrade} (Chương ${repairable.chapter}: "${target.title}") → Tự động vào vá 100%!`;
            setStatus(gapMsg, `Vá lủng C${repairable.chapter} (#${passNo})`);
            kavPushLog('DOM', gapMsg);
            await navigateInPageToItem(target);
            return true;
          }
        }
      }

      const modeTag =
        resolvedScope === 'mastery_leapfrog_toan12'
          ? 'Nhảy cóc FULL Toán 12'
          : resolvedScope === 'mastery_leapfrog_toan11'
            ? 'Nhảy cóc FULL Toán 11'
            : resolvedScope === 'mastery_leapfrog_toan10'
              ? 'Nhảy cóc FULL Toán 10'
              : resolvedScope;
      setStatus(`👑 Toàn bộ ${nextInfo.total} mục trong lộ trình [${modeTag}] đã đạt FULL 100% Tinh thông (0 lủng)!`, 'Full 100% Tinh thông!');
      kavPushLog('DOM', `🎉 Đã xác minh FULL 100% Tinh thông (0 lủng) cho toàn bộ ${nextInfo.total} mục trong lộ trình [${resolvedScope}]!`);
      toggleRunning(false);
      return true;
    }

    if (nextInfo && nextInfo.item) {
      state.currentExLoops = 0;
      resetCurrentSetTracking();
      saveState();
      const prefix = /leapfrog/.test(resolvedScope) ? '⚡ Nhảy cóc' : '📚 Bấm vào mục';
      setStatus(
        `${prefix} (${nextInfo.index + 1}/${nextInfo.total}): ${nextInfo.item.title}`,
        `Mục ${nextInfo.index + 1}/${nextInfo.total}`
      );
      await navigateInPageToItem(nextInfo.item);
      return true;
    }

    // Fallback for articles/videos outside static catalog: click KA's "Nội dung kế tiếp" link
    return await tryClickNextContentCta();
  }

  // =========================================================================
  // 5. DOM Queries & Native Android Commit/Enter Support
  // =========================================================================
  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('#kav-auto-overlay, #kav-night-veil')) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  }

  function isReallyEnabled(el) {
    if (!el || !isVisible(el)) return false;
    const btn = el.closest('button, a, [role="button"]') || el;
    if (btn.disabled || btn.hasAttribute('disabled')) return false;
    if (btn.getAttribute('aria-disabled') === 'true') return false;
    const st = window.getComputedStyle(btn);
    if (st.pointerEvents === 'none' || st.cursor === 'not-allowed') return false;
    return true;
  }

  function normalizeText(el) {
    return (el?.innerText || el?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function resolveClickable(el) {
    if (!el) return null;
    if (el.tagName !== 'BUTTON' && el.tagName !== 'A' && el.getAttribute('role') !== 'button') {
      const innerBtn = el.querySelector('button, a[role="button"], [role="button"]');
      if (innerBtn && isVisible(innerBtn)) return innerBtn;
    }
    return el.closest('button, a, [role="button"]') || el;
  }

  async function smartClick(rawEl, { sendEnter = false, forceBridge = false } = {}) {
    const el = resolveClickable(rawEl);
    if (!el || !isVisible(el)) return false;

    if (el.tagName === 'A') el.removeAttribute('target');
    try {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch (_) {}

    const token = `kav_btn_${Date.now()}_${++clickTokenCounter}`;
    el.setAttribute('data-kav-click-target', token);

    try {
      if (!forceBridge) {
        const rect = el.getBoundingClientRect();
        const clientX = rect.left + rect.width * (0.4 + Math.random() * 0.2);
        const clientY = rect.top + rect.height * (0.4 + Math.random() * 0.2);
        const evOpts = { bubbles: true, cancelable: true, clientX, clientY, view: window };

        if (typeof el.focus === 'function') el.focus();
        el.dispatchEvent(new PointerEvent('pointerover', evOpts));
        el.dispatchEvent(new MouseEvent('mouseover', evOpts));
        el.dispatchEvent(new PointerEvent('pointerdown', evOpts));
        el.dispatchEvent(new MouseEvent('mousedown', evOpts));
        el.dispatchEvent(new PointerEvent('pointerup', evOpts));
        el.dispatchEvent(new MouseEvent('mouseup', evOpts));
        el.click();
        await sleep(isTurboMode() ? 35 : 320);
      }

      if (forceBridge || (el.isConnected && isReallyEnabled(el))) {
        await callPageBridge('trigger_react_click', { token, sendEnter, turbo: isTurboMode() });
      }
      if (sendEnter && window.KAVNativeAndroid && typeof window.KAVNativeAndroid.nativeSendEnter === 'function') {
        try { window.KAVNativeAndroid.nativeSendEnter(); } catch (_) {}
      }
    } finally {
      try {
        el.removeAttribute('data-kav-click-target');
      } catch (_) {}
    }
    return true;
  }

  function performAntiIdleMicroAction(focusInputToo = false) {
    try {
      const target =
        document.querySelector('.perseus-renderer, .framework-perseus, .ka-video-player-container') ||
        document.querySelector('main') ||
        document.body;
      const rect = target.getBoundingClientRect();
      const x = Math.max(
        20,
        Math.min(window.innerWidth - 20, rect.left + Math.random() * Math.max(80, rect.width))
      );
      const y = Math.max(
        20,
        Math.min(window.innerHeight - 20, rect.top + Math.random() * Math.max(80, rect.height))
      );

      const moveOpts = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window };
      target.dispatchEvent(new PointerEvent('pointermove', moveOpts));
      target.dispatchEvent(new MouseEvent('mousemove', moveOpts));
      document.dispatchEvent(new MouseEvent('mousemove', moveOpts));
      window.dispatchEvent(new Event('focus'));

      if (focusInputToo) {
        const mq = document.querySelector('.mq-editable-field');
        if (mq && isVisible(mq)) mq.click();
      }
    } catch (_) {}
  }

  function isExcludedNavArea(el) {
    if (!el) return true;
    if (
      el.closest(
        'header, [data-testid*="sidebar"], [role="group"][aria-label="Danh sách nội dung"], [aria-label*="Menu"], #kav-auto-overlay'
      )
    ) {
      return true;
    }
    const nav = el.closest('nav');
    if (nav) {
      const r = nav.getBoundingClientRect();
      if (r.left < 50 && r.height > 250 && r.width < 420) return true;
      if (r.top < 80 && r.height < 100) return true;
    }
    return false;
  }

  function findButtonsMatching({ testIds = [], exactTexts = [], partialTexts = [], requireEnabled = true }) {
    for (const sel of testIds) {
      const nodes = Array.from(document.querySelectorAll(sel));
      for (const rawNode of nodes) {
        const btn = resolveClickable(rawNode);
        if (!isVisible(btn) || isExcludedNavArea(btn)) continue;
        if (requireEnabled && !isReallyEnabled(btn)) continue;
        return btn;
      }
    }

    const candidates = Array.from(
      document.querySelectorAll('button, a[role="button"], [role="button"], a')
    ).filter((b) => isVisible(b) && !isExcludedNavArea(b) && (!requireEnabled || isReallyEnabled(b)));

    for (const btn of candidates) {
      const txt = normalizeText(btn);
      if (!txt || txt.length > 65) continue;
      if (exactTexts.includes(txt)) return btn;
    }

    for (const btn of candidates) {
      const txt = normalizeText(btn);
      if (!txt || txt.length > 65) continue;
      if (partialTexts.some((p) => txt.includes(p))) return btn;
    }

    return null;
  }

  function findNextOrSummaryButton() {
    return findButtonsMatching({
      requireEnabled: true,
      testIds: [
        '[data-testid="exercise-next-question"]',
        '[data-testid="next-question-button"]',
        '[data-testid*="next-question"]',
        '[data-testid*="show-summary"]',
        '[data-testid*="summary-button"]'
      ],
      exactTexts: [
        'câu hỏi tiếp theo',
        'câu tiếp theo',
        'tiếp theo',
        'next question',
        'hiển thị tóm tắt',
        'hiển thị bản tóm tắt',
        'xem bản tóm tắt',
        'xem bảng tổng kết',
        'hiển thị bảng tổng kết',
        'hiển thị tổng kết',
        'xem tổng kết',
        'xem tóm tắt',
        'xem kết quả',
        'show summary'
      ],
      partialTexts: [
        'câu hỏi tiếp theo',
        'hiển thị tóm tắt',
        'bản tóm tắt',
        'bảng tổng kết',
        'xem tổng kết',
        'show summary',
        'next question'
      ]
    });
  }

  // Text that marks a "start over / retry" button. Used to keep intro-start and
  // summary-redo detection strictly DISJOINT.
  const RETRY_TEXT_MARKERS = [
    'thử lại',
    'làm lại',
    'luyện tập lại',
    'bắt đầu lại',
    'try again',
    'practice again',
    'start over',
    'again'
  ];

  function isRetryLikeButton(btn) {
    if (!btn) return false;
    const tid = (btn.getAttribute('data-testid') || '').toLowerCase();
    if (tid.includes('start-over') || tid.includes('try-again') || tid.includes('again')) return true;
    const txt = normalizeText(btn);
    return RETRY_TEXT_MARKERS.some((m) => txt.includes(m));
  }

  function isCheckLikeButton(btn) {
    if (!btn) return false;
    const tid = (btn.getAttribute('data-testid') || btn.getAttribute('data-test-id') || '').toLowerCase();
    return tid.includes('check-answer');
  }

  /**
   * ONLY intro / splash start buttons ("Hãy cùng bắt đầu nào!", "Bắt đầu bài kiểm tra", "Let's go").
   * Never returns retry / start-over buttons.
   */
  function findIntroStartButton() {
    // CRITICAL GUARD (v8.0): NEVER click "Bắt đầu thử thách / Bắt đầu" buttons on Course/Unit Overview pages!
    // Those overview CTA buttons jump straight into Course Challenge instead of starting from Lesson 1!
    if (getCurrentPageKind() === 'overview') return null;

    const btn = findButtonsMatching({
      requireEnabled: true,
      testIds: [
        '[data-testid="lets-go-button"]',
        '[data-testid*="lets-go"]',
        '[data-testid*="start-button"]:not([data-testid="start-over-button"])'
      ],
      exactTexts: [
        'hãy cùng bắt đầu nào!',
        'hãy cùng bắt đầu nào',
        'cùng bắt đầu nào!',
        'cùng bắt đầu nào',
        'cùng bắt đầu',
        'bắt đầu',
        'bắt đầu luyện tập',
        'bắt đầu bài kiểm tra',
        'bắt đầu thử thách',
        "let's go",
        "let's go!",
        'start'
      ],
      partialTexts: [
        'hãy cùng bắt đầu',
        'cùng bắt đầu',
        'bắt đầu nào',
        'bắt đầu bài kiểm tra',
        'bắt đầu thử thách',
        "let's go"
      ]
    });
    if (!btn) return null;
    if (btn.getAttribute('data-testid') === 'start-over-button') return null;
    if (isRetryLikeButton(btn) || isCheckLikeButton(btn)) return null;
    const btnTxt = normalizeText(btn);
    const btnHref = String(btn.getAttribute('href') || '');
    if (
      !location.pathname.includes('course-challenge') &&
      (btnTxt.includes('thử thách của khóa học') || btnTxt.includes('course challenge') || btnHref.includes('course-challenge'))
    ) {
      return null;
    }
    return btn;
  }

  /**
   * ONLY post-summary retry buttons ("Thử lại", "Làm lại", "Luyện tập lại", "Try again").
   * Never returns intro start buttons or the in-question check button.
   */
  function findSummaryRedoButton() {
    const btn = findButtonsMatching({
      requireEnabled: true,
      testIds: [
        '[data-testid="exercise-try-again"]',
        '[data-testid*="try-again"]',
        '[data-testid*="practice-again"]',
        '[data-testid*="again-button"]'
      ],
      exactTexts: [
        'thử lại',
        'làm lại',
        'luyện tập lại',
        'làm lại bài tập',
        'làm lại bài kiểm tra',
        'try again',
        'practice again'
      ],
      partialTexts: ['thử lại', 'làm lại', 'luyện tập lại', 'làm lại bài tập', 'try again', 'practice again']
    });
    if (!btn) return null;
    if (isCheckLikeButton(btn)) return null;
    const txt = normalizeText(btn);
    if (txt.includes('kiểm tra') && !txt.includes('làm lại')) return null; // "Kiểm tra lại" = check again
    return btn;
  }

  function findCheckButton(requireEnabled = false) {
    return findButtonsMatching({
      requireEnabled,
      testIds: [
        '[data-testid="exercise-check-answer"]',
        '[data-testid*="check-answer"]',
        '[data-test-id*="check-answer"]'
      ],
      exactTexts: ['kiểm tra kết quả', 'kiểm tra lại', 'kiểm tra', 'check', 'check answer', 'check again'],
      partialTexts: ['kiểm tra kết quả', 'kiểm tra lại', 'check answer']
    });
  }

  function findEnabledSkipOrHintButton() {
    return findButtonsMatching({
      requireEnabled: true,
      testIds: ['[data-testid="exercise-skip-button"]', '[data-testid*="skip-button"]'],
      exactTexts: ['gợi ý', 'bỏ qua', 'bỏ qua câu hỏi', 'hint', 'skip', 'skip for now']
    });
  }

  function findShowStepsInWrongDialogButton() {
    // 1. Inside [role="dialog"] ("Chưa chính xác! -> Hiển thị các bước")
    const dialogs = Array.from(
      document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-testid*="modal"]')
    ).filter(isVisible);
    for (const dlg of dialogs) {
      const btns = Array.from(dlg.querySelectorAll('button, [role="button"]')).filter(isReallyEnabled);
      for (const b of btns) {
        const txt = normalizeText(b);
        if (
          txt.includes('hiển thị các bước') ||
          txt.includes('xem hướng dẫn') ||
          txt.includes('sử dụng gợi ý') ||
          txt.includes('nhận gợi ý') ||
          txt.includes('show steps') ||
          txt.includes('get a hint')
        ) {
          return b;
        }
      }
    }
    // 2. Also scan visible non-sidebar buttons outside dialogs (KA inline step/hint prompts!)
    const inlineBtns = Array.from(document.querySelectorAll('main button, [role="main"] button, form button')).filter(
      (b) => isReallyEnabled(b) && !b.closest('#kav-auto-overlay') && !isExcludedNavArea(b)
    );
    for (const b of inlineBtns) {
      const txt = normalizeText(b);
      if (
        txt.includes('hiển thị các bước') ||
        txt.includes('xem hướng dẫn từng bước') ||
        txt.includes('sử dụng gợi ý') ||
        txt.includes('nhận gợi ý') ||
        txt.includes('show steps') ||
        txt.includes('get a hint')
      ) {
        return b;
      }
    }
    return null;
  }

  function findMoreHintsStepButton() {
    return findButtonsMatching({
      requireEnabled: true,
      partialTexts: ['xem thêm gợi ý', 'nhận thêm gợi ý', 'another hint', 'next hint']
    });
  }

  function findDialogConfirmButton() {
    const dialogs = Array.from(
      document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-testid*="modal"]')
    ).filter(isVisible);

    for (const dlg of dialogs) {
      if (dlg.querySelector('[role="group"][aria-label="Danh sách nội dung"]')) continue;
      const btns = Array.from(dlg.querySelectorAll('button, [role="button"]')).filter(isReallyEnabled);

      for (const b of btns) {
        const txt = normalizeText(b);
        if (txt.includes('tiếp tục cố gắng') || txt.includes('keep trying') || txt.includes('continue')) {
          return b;
        }
      }
      for (const b of btns) {
        const txt = normalizeText(b);
        if (
          txt.includes('vẫn bỏ qua') ||
          txt === 'bỏ qua' ||
          txt.includes('xem lời giải') ||
          txt === 'skip' ||
          txt.includes('move on')
        ) {
          return b;
        }
      }
    }
    return null;
  }

  // Explicit summary headings rendered INSIDE the exercise container (never sidebar).
  const SUMMARY_HEADING_PATTERNS = [
    'đã hoàn thành bài luyện tập',
    'đã hoàn thành bài kiểm tra',
    'hoàn thành thử thách',
    'bạn đã hoàn thành bài'
  ];

  function isInsideSidebarOrNav(el) {
    if (!el) return true;
    if (isExcludedNavArea(el)) return true;
    if (el.closest('aside, [data-testid*="sidebar"], [data-testid*="content-list"], [aria-label="Danh sách nội dung"]')) {
      return true;
    }
    // Sidebar items are links to other /e/ /v/ /quiz/ pages; summary headings are not links.
    if (el.closest('a[href]')) return true;
    return false;
  }

  function findSummaryScoreBadge() {
    const badges = Array.from(document.querySelectorAll('[aria-label*="trả lời đúng"], [aria-label*="correct answers"]'));
    for (const b of badges) {
      if (!isVisible(b) || isInsideSidebarOrNav(b)) continue;
      return b;
    }
    return null;
  }

  function findExplicitSummaryHeading() {
    const scope =
      document.querySelector('[data-testid="exercise-problem-area"], #problem-area, main, [role="main"]') ||
      document.body;
    if (!scope) return null;

    const candidates = Array.from(
      scope.querySelectorAll('h1, h2, h3, h4, [role="heading"], [data-testid*="summary"], div, span, p')
    );
    for (const el of candidates) {
      if (!isVisible(el) || isInsideSidebarOrNav(el)) continue;
      // Skip large wrapper divs that contain navigation/sidebars or many child blocks
      if (
        (el.tagName === 'DIV' || el.tagName === 'SECTION') &&
        el.children &&
        el.children.length > 4 &&
        !(el.getAttribute('data-testid') || '').includes('summary')
      ) {
        continue;
      }
      const t = normalizeText(el);
      if (!t || t.length > 220) continue;
      if (SUMMARY_HEADING_PATTERNS.some((p) => t.includes(p))) return el;
    }
    return null;
  }

  /**
   * Summary screen = the set was ACTUALLY played (>= 1 question transitioned) or an explicit
   * summary heading / score badge is visible inside the exercise area. The intro splash
   * ("Bạn đã sẵn sàng luyện tập?" + "Hãy cùng bắt đầu nào!") can NEVER be a summary.
   */
  function isSummaryScreenVisible() {
    syncSetTrackingWithLocation();
    if (hasEditableQuestionWidget()) return false;
    if (findIntroStartButton()) return false;
    if (findSummaryScoreBadge() || findExplicitSummaryHeading()) return true;
    if (questionsCompletedInCurrentSet >= 1 && (findSummaryRedoButton() || findDoneSummaryButton())) {
      return true;
    }
    return false;
  }

  function parseScoreFromText(txt) {
    const s = String(txt || '').replace(/\s+/g, ' ');
    let m = s.match(/(\d+)\s*\/\s*(\d+)\s*câu(?:\s+trả\s+lời)?\s+đúng/i);
    if (m) return { got: Number(m[1]), total: Number(m[2]) };
    m = s.match(/(\d+)\s*trên\s*(\d+)\s*câu(?:\s+trả\s+lời)?\s+đúng/i);
    if (m) return { got: Number(m[1]), total: Number(m[2]) };
    m = s.match(/trả\s+lời\s+đúng\s+(\d+)\s*(?:\/|trên)\s*(\d+)/i);
    if (m) return { got: Number(m[1]), total: Number(m[2]) };
    m = s.match(/độ chính xác\s*:?\s*(\d+(?:[.,]\d+)?)\s*%/i);
    if (m) {
      const pct = Number(m[1].replace(',', '.'));
      return { got: pct, total: 100 };
    }
    return null;
  }

  function getSummaryCardText() {
    const anchor = findSummaryScoreBadge() || findExplicitSummaryHeading() || findSummaryRedoButton();
    if (!anchor) return '';
    let card = anchor;
    for (let i = 0; i < 5 && card.parentElement; i++) {
      const parent = card.parentElement;
      if (parent === document.body || parent.tagName === 'MAIN' || isInsideSidebarOrNav(parent)) break;
      if (
        parent.querySelector &&
        parent.querySelector('aside, nav, [data-testid*="sidebar"], [aria-label="Danh sách nội dung"]')
      ) {
        break;
      }
      card = parent;
    }
    return card.innerText || card.textContent || '';
  }

  /**
   * 100% ONLY when the set was really played (>= 1 question, 0 mistakes) AND an explicit summary
   * score badge (`[aria-label*="trả lời đúng"]` X trên Y -> X === Y) or summary-card score
   * ("X/Y câu đúng" / "Độ chính xác 100%") confirms 100%. NEVER checks `mainTxt.includes('100%')`!
   */
  function didSummaryAchieve100Percent() {
    syncSetTrackingWithLocation();
    if (questionsCompletedInCurrentSet < 1 || currentSetMistakes !== 0) return false;

    const badge = findSummaryScoreBadge();
    if (badge) {
      const aria = badge.getAttribute('aria-label') || '';
      const m = aria.match(/(\d+)\s*trên\s*(\d+)/i) || aria.match(/(\d+)\s*(?:of|\/)\s*(\d+)/i);
      if (m) return Number(m[2]) > 0 && Number(m[1]) === Number(m[2]);
    }

    const cardTxt = getSummaryCardText();
    const score = parseScoreFromText(cardTxt);
    if (score) return score.total > 0 && score.got === score.total;

    // Fallback ONLY if an explicit summary heading is rendered without a numeric score widget
    // (e.g. some special challenge banners), and never if any <100% percentage appears in the card.
    if (findExplicitSummaryHeading()) {
      const anyPct = cardTxt.match(/(\d+(?:[.,]\d+)?)\s*%/);
      if (anyPct) return Number(anyPct[1].replace(',', '.')) === 100;
      return true;
    }
    return false;
  }

  function findDoneSummaryButton() {
    return findButtonsMatching({
      requireEnabled: true,
      testIds: ['[data-testid*="done-button"]'],
      exactTexts: ['xong', 'hoàn thành', 'tiếp tục', 'done', 'keep going'],
      partialTexts: ['nội dung kế tiếp']
    });
  }

  function hasEditableQuestionWidget() {
    const root =
      document.querySelector('.perseus-renderer:not(.perseus-hint-renderer), .framework-perseus') ||
      document.querySelector('main') ||
      document.body;
    const mq = Array.from(root.querySelectorAll('.mq-editable-field')).find(
      (el) => isVisible(el) && !el.closest('.perseus-hint-renderer, [data-testid*="hint"]')
    );
    if (mq) return true;

    const radios = Array.from(
      root.querySelectorAll(
        'button[aria-label*="Đáp án"], button[aria-label*="Choice"], [data-testid*="choice-icon"], button[role="radio"], .perseus-radio-option'
      )
    ).filter(isVisible);
    if (radios.length >= 2) return true;

    const numInput = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input[type="tel"], input[inputmode="decimal"], input[inputmode="numeric"]'
      )
    ).find((el) => isVisible(el) && !el.closest('.mq-textarea') && !el.closest('#kav-auto-overlay'));
    if (numInput) return true;

    const dropdown = Array.from(
      root.querySelectorAll(
        'select.perseus-dropdown, select, button[role="combobox"], button[aria-haspopup="listbox"], [data-testid*="dropdown"] button'
      )
    ).find((el) => isVisible(el) && !el.closest('#kav-auto-overlay') && !el.closest('.perseus-hint-renderer'));
    if (dropdown) return true;

    const orderer = Array.from(
      root.querySelectorAll('.draggy-boxy-thing.orderer, .orderer.perseus-clearfix, .perseus-widget-orderer, .bank .card.stack')
    ).find((el) => isVisible(el) && !el.closest('#kav-auto-overlay') && !el.closest('.perseus-hint-renderer'));
    if (orderer) return true;

    const grapher = Array.from(
      root.querySelectorAll(
        '.mafs-graph-container, .mafs-graph, [data-testid="movable-point__focusable-handle"], [data-testid="movable-asymptote"], .perseus-widget-grapher, .graphie-container svg, .perseus-widget-label-image, .perseus-label-image-widget-instructions, [data-testid*="label-image"]'
      )
    ).find((el) => isVisible(el) && !el.closest('#kav-auto-overlay') && !el.closest('.perseus-hint-renderer'));
    return Boolean(grapher);
  }

  // =========================================================================
  // 6. Auto Video 100% (KAV-Verified + Default x2 Muted) & Auto Article
  // =========================================================================
  let videoWatchTracker = {
    path: '',
    startedAt: 0,
    ytEndedSince: 0,
    replayPasses: 0
  };

  async function handleVideoItemCycle() {
    if (videoWatchTracker.path !== location.pathname) {
      videoWatchTracker = {
        path: location.pathname,
        startedAt: Date.now(),
        ytEndedSince: 0,
        replayPasses: 0
      };
    }

    const speed = Number(state.videoSpeed) > 0 ? Number(state.videoSpeed) : 2.0;
    const vid = await callPageBridge('video_control', {
      mute: true,
      playbackRate: speed,
      forceReplay: false,
      keepSidebarOpen: state.alwaysOpenSidebar !== false
    });

    if (Array.isArray(vid?.completedSlugs)) {
      vid.completedSlugs.forEach((s) => completedVideoSlugSet.add(s));
    }
    if (vid?.progressBySlug || vid?.courseMastery) {
      mergeProgressMap(vid.progressBySlug, vid.courseMastery);
    }

    if (!vid || !vid.hasVideo) {
      setStatus('🎬 Đang đợi trình phát video Khan Academy khởi tạo (x2 • 🔇)...', 'Đợi video...');
      kavPushLog('TICK', `Đợi trình phát Video khởi tạo | Sidebar=${vid?.sidebarOpen ? 'MỞ' : 'ĐÓNG'}`);
      return;
    }

    const dur = vid.duration || 0;
    const cur = vid.currentTime || 0;
    const ytPct = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
    const kavPct = typeof vid.kavPct === 'number' ? vid.kavPct : 0;
    const kavDone = Boolean(vid.kavCompleted) && (vid.pendingMutations || 0) === 0;
    if (kavDone && vid.slug) completedVideoSlugSet.add(vid.slug);
    thinkProgressPct = vid.isLoggedIn ? kavPct : ytPct;

    kavPushLog(
      'TICK',
      `VIDEO YT=${formatMinSec(cur)}/${formatMinSec(dur)} (${ytPct}%) [x${speed} 🔇 st=${vid.playerState}] | KAV=${kavDone ? 100 : kavPct}% (done=${kavDone}, src=${vid.kavCompletionSource || 'pending'}, gql=${vid.pendingMutations || 0}) | Sidebar=${vid.sidebarOpen ? 'MỞ' : 'ĐÓNG'}`
    );

    const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta(
      state.playlistScope === 'single_current' ? 'current_grade_videos' : state.playlistScope,
      location.href
    );
    const badge = exMeta ? `[Video ${exMeta.index + 1}/${exMeta.total}] ` : '';
    const kavStateLabel = kavDone
      ? '✅ KAV Đã tính 100%'
      : !vid.isLoggedIn
        ? '⚠️ Khách (Chưa đăng nhập KAV)'
        : videoWatchTracker.replayPasses > 0
          ? `🔄 Đang chạy bồi lần ${videoWatchTracker.replayPasses} (${kavPct}%)`
          : `⏳ KAV ghi nhận ~${kavPct}%`;

    currentMathPreview =
      `🎬 ${badge}${exMeta?.item?.title || document.title}\n` +
      `▶ YT (x${speed} • 🔇): ${formatMinSec(cur)} / ${formatMinSec(dur)} (${ytPct}%) | ${kavStateLabel}`;

    // 1. Official KAV 100% completion verified (or unauthenticated guest ended)
    const guestReady = !vid.isLoggedIn && vid.ytEnded;
    const maxSafetyExceeded =
      vid.ytEnded &&
      videoWatchTracker.replayPasses >= 2 &&
      dur > 0 &&
      Date.now() - videoWatchTracker.startedAt > Math.max(45000, dur * 1250);

    if ((kavDone || (!state.managerControlled && (guestReady || maxSafetyExceeded))) && completedUrlStamp !== location.pathname) {
      completedUrlStamp = location.pathname;
      thinkProgressPct = 100;
      const vSlug = vid.slug || getCurrentExerciseSlug();
      if (vSlug) {
        completedVideoSlugSet.add(vSlug);
        mergeProgressMap({
          [vSlug]: {
            slug: vSlug,
            kind: 'v',
            pct: 100,
            status: 'COMPLETE',
            label: 'Đã xem 100%',
            completed: true,
            source: kavDone ? 'kav-gql' : 'video-ended'
          }
        });
      }
      setStatus('✅ KAV đã ghi nhận chuẩn 100% video! Đang chuyển sang video mới...', '100% KAV!');
      await sleep(guestReady ? 2600 : 1600);
      state.stats.videosWatched = (state.stats.videosWatched || 0) + 1;
      saveState();
      recordAnalyticsEvent({
        kind: 'v',
        title: exMeta?.item?.title || vSlug || 'Video KAV',
        pct: 100,
        icon: '🎬',
        metric: 'video'
      });

      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(vSlug);
        return;
      }
      if (state.playlistScope !== 'single_current' || state.mode === 'video_auto_100') {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    // Report live heartbeat to Parallel Orchestrator (request foreground focus if paused or >= 85% so KAV credits 100%!)
    if (activeWorkerTask) {
      sendWorkerHeartbeat({
        pct: Math.max(ytPct, kavPct),
        status: `YT ${ytPct}% • KAV ${kavPct}%`,
        needsFocus: Boolean(ytPct >= 85 || (vid.ytEnded && !kavDone) || vid.playerState !== 1)
      });
    }

    // 2. YouTube hit the end, BUT KAV has NOT confirmed 100% completion yet -> NEVER skip early!
    if (vid.isLoggedIn && vid.ytEnded && !kavDone) {
      if (!videoWatchTracker.ytEndedSince) {
        videoWatchTracker.ytEndedSince = Date.now();
      }
      const waitedMs = Date.now() - videoWatchTracker.ytEndedSince;
      if (waitedMs < 6500 || (vid.pendingMutations || 0) > 0) {
        setStatus(
          `⏳ YT đã hết (${ytPct}%) — Đang đợi máy chủ KAV chốt 100% (${Math.ceil((6500 - Math.min(6500, waitedMs)) / 1000)}s)...`,
          `Đợi KAV ${kavPct}%`
        );
        return;
      }

      // KAV still < 100% (e.g. 2x wall-clock delta < 90% duration) -> rewind & top-up at x2 muted!
      videoWatchTracker.replayPasses++;
      videoWatchTracker.ytEndedSince = 0;
      setStatus(
        `🔄 KAV mới tính ${kavPct}% (chưa đủ 100%) — Tự tua phát bồi x${speed} tắt tiếng đến khi KAV chốt 100%!`,
        `Bồi KAV ${kavPct}%`
      );
      await callPageBridge('video_control', {
        mute: true,
        playbackRate: speed,
        forceReplay: true
      });
      return;
    }

    videoWatchTracker.ytEndedSince = 0;
    setStatus(
      `🎬 Xem x${speed} 🔇: YT ${ytPct}% • Tiến độ KAV: ${kavPct}%`,
      `KAV ${kavPct}%`
    );
    performAntiIdleMicroAction(false);
  }

  let articleWatchTracker = {
    path: '',
    startedAt: 0,
    bottomReachedAt: 0,
    steps: 0
  };

  async function handleArticleItemCycle() {
    const slug = getCurrentExerciseSlug();

    if (articleWatchTracker.path !== location.pathname) {
      articleWatchTracker = {
        path: location.pathname,
        startedAt: Date.now(),
        bottomReachedAt: 0,
        steps: 0
      };
    }

    if (completedUrlStamp === location.pathname) {
      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(slug);
        return;
      }
      if (state.playlistScope !== 'single_current' || state.mode === 'article_auto_100') {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    const defaultArtScope = getDefaultArticleScope();
    const artMeta = window.KAVCurriculum?.getCurrentExerciseMeta(
      state.playlistScope === 'single_current' ? defaultArtScope : state.playlistScope,
      location.href
    );
    const title = artMeta?.item?.title || document.title || slug;
    const badge = artMeta ? `[Ôn tập ${artMeta.index + 1}/${artMeta.total}] ` : '[Ôn tập] ';
    const canFastNext = Boolean(
      activeWorkerTask || state.playlistScope !== 'single_current' || state.mode === 'article_auto_100'
    );

    // 0. Instant pre-scroll check: if KAV progress map ALREADY reports 100% for this article, next IMMEDIATELY (0 scrolls)!
    const cachedArtProg = slug ? getItemProgress(slug) : null;
    if (
      cachedArtProg &&
      (cachedArtProg.completed || Number(cachedArtProg.pct) >= 100) &&
      slug !== manualJumpSlug &&
      state.skipMasteredItems !== false
    ) {
      completedUrlStamp = location.pathname;
      thinkProgressPct = 100;
      currentMathPreview = `⚡ ${badge}${title}\n✅ KAV đã ghi nhận 100% bài ôn tập — Next nhanh không cần lướt!`;
      kavPushLog('ART', `⚡ [Fast-Next] Bài ôn tập [${slug}] đã 100% trên KAV (${cachedArtProg.source || 'cache'}) — bỏ qua lướt, next nhanh!`);
      setStatus(`⚡ Bài ôn tập "${title}" đã 100% KAV — Next nhanh!`, '100% • Next!');
      await sleep(160);
      thinkProgressPct = 0;

      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(slug);
        return;
      }
      if (canFastNext) {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    // Smoothly scroll the real KAV article container (`div[data-testid="article-renderer-scroll-container"]`),
    // with instant pre-scroll KAV 100% check inside page_bridge (`fastSkipIfDone: true`).
    const turbo = isTurboMode();
    articleWatchTracker.steps++;
    const art = await callPageBridge('article_control', {
      stepFraction: turbo ? 0.5 : 0.22,
      scrollToBottom: articleWatchTracker.steps >= (turbo ? 3 : 6),
      fastSkipIfDone: state.skipMasteredItems !== false,
      keepSidebarOpen: state.alwaysOpenSidebar !== false,
      turbo
    });

    if (art?.progressBySlug) {
      mergeProgressMap(art.progressBySlug);
    }

    if (!art || !art.hasArticle) {
      setStatus('📖 Đang đợi nội dung bài ôn tập tải xong...', 'Đợi bài đọc...');
      return;
    }

    const kavIs100 = Boolean(art.alreadyCompletedOnKav || art.kavCompleted || art.sidebarCompleted);
    thinkProgressPct = kavIs100 ? 100 : Math.min(100, art.scrollPct || 0);
    currentMathPreview = art.alreadyCompletedOnKav
      ? `⚡ ${badge}${title}\n✅ KAV đã báo 100% ôn tập (${art.completionSource || 'sidebar'}) — Next nhanh không cần lướt!`
      : `📖 ${badge}${title}\n⬇️ Cuộn khung bài đọc: ${art.scrollPct}% (${art.scrollTop}/${art.maxScroll}px) • Ping KAV: ${art.gqlPings || 0} • ${kavIs100 ? '✅ KAV 100%' : '⏳ Đang lên %'}`;

    kavPushLog(
      'ART',
      art.alreadyCompletedOnKav
        ? `⚡ [Fast-Next] Bài ôn tập [${slug}] đã 100% trên KAV (${art.completionSource || 'sidebar'}) — 0 cuộn, chuyển nhanh!`
        : `📖 Bài ôn tập [${slug}] cuộn ${art.scrollPct}% (${art.scrollTop}/${art.maxScroll}px) | GQL=${art.gqlPings || 0} | sidebarDone=${Boolean(art.sidebarCompleted)} | kavDone=${Boolean(art.kavCompleted)}`
    );

    // Fast-Next IMMEDIATELY when KAV reports 100% (either before scrolling OR mid-scroll!),
    // without waiting to reach bottom or waiting 3.8s!
    if (kavIs100 || art.atBottom) {
      if (!kavIs100) {
        if (!articleWatchTracker.bottomReachedAt) {
          articleWatchTracker.bottomReachedAt = Date.now();
        }
        const waitedAtBottom = Date.now() - articleWatchTracker.bottomReachedAt;
        const readyToFinish =
          (art.gqlPings || 0) >= 2 ||
          waitedAtBottom >= (art.isLoggedIn ? 3800 : 1800);

        if (!readyToFinish) {
          setStatus(
            `📖 Đã lướt 100% bài ôn tập — Đang chờ KAV xác nhận dấu tích (${Math.ceil((3800 - Math.min(3800, waitedAtBottom)) / 1000)}s)...`,
            'Chốt KAV...'
          );
          performAntiIdleMicroAction(false);
          return;
        }
      }

      completedUrlStamp = location.pathname;
      thinkProgressPct = 100;
      if (slug) {
        mergeProgressMap({
          [slug]: {
            slug,
            kind: 'a',
            pct: 100,
            status: 'COMPLETE',
            label: 'Đã đọc 100%',
            completed: true,
            source: art.completionSource || (kavIs100 ? 'kav-gql' : 'article-scroll')
          }
        });
      }
      if (!art.alreadyCompletedOnKav) {
        state.stats.articlesRead = (state.stats.articlesRead || 0) + 1;
        saveState();
        recordAnalyticsEvent({
          kind: 'a',
          title,
          pct: 100,
          icon: '📖',
          metric: 'article'
        });
      }

      if (art.alreadyCompletedOnKav) {
        setStatus(`⚡ Bài ôn tập "${title}" đã 100% KAV — Next nhanh!`, '100% • Next!');
      } else if (kavIs100) {
        kavPushLog('ART', `⚡ KAV chốt 100% bài ôn tập "${title}" tại ${art.scrollPct}% — Next nhanh luôn!`);
        setStatus(`✅ KAV chốt 100% bài ôn tập "${title}" — Next nhanh!`, 'Ôn tập 100%!');
      } else {
        kavPushLog('ART', `✅ Hoàn thành 100% bài ôn tập: ${title}`);
        setStatus(`✅ Đã lướt xong 100% bài ôn tập "${title}"!`, 'Ôn tập 100%!');
      }

      await sleep(turbo ? 50 : kavIs100 ? 180 : 800);
      thinkProgressPct = 0;

      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(slug);
        return;
      }
      if (canFastNext) {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    setStatus(`📖 Đang lướt bài ôn tập (${art.scrollPct}%) để lên % KAV...`, `Lướt ${art.scrollPct}%`);
    performAntiIdleMicroAction(false);
    await sleep(turbo ? 100 : 900);
  }

  // =========================================================================
  // 7. Submit, Native Android Enter Commit, & Step-by-Step Hint Self-Learning
  // =========================================================================
  async function waitWithThinkingSimulation(totalMs, labelPrefix, miniPrefix, shouldFocusInputMidway = false) {
    skipCurrentWaitFlag = false;
    if (!totalMs || totalMs <= 0) {
      thinkProgressPct = 0;
      return state.isRunning;
    }
    const start = Date.now();
    let lastMicroAction = start;
    let focusedMidway = false;
    const tickStepMs = totalMs <= 1200 ? 100 : 220;

    while (state.isRunning) {
      if (skipCurrentWaitFlag) {
        skipCurrentWaitFlag = false;
        break;
      }
      const now = Date.now();
      const elapsed = now - start;
      if (elapsed >= totalMs) break;

      const remainSec = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      thinkProgressPct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setStatus(`${labelPrefix} (còn ${remainSec}s)`, `${miniPrefix} ${remainSec}s`);

      if (now - lastMicroAction >= randomBetween(10000, 14000)) {
        lastMicroAction = now;
        performAntiIdleMicroAction(false);
        syncWakeLockAndKeepAlive();
      }
      if (shouldFocusInputMidway && !focusedMidway && elapsed >= totalMs * 0.55) {
        focusedMidway = true;
        performAntiIdleMicroAction(true);
      }
      if (checkAndHandleTargetDurationReached()) return false;
      await sleep(Math.min(tickStepMs, Math.max(20, totalMs - elapsed)));
    }

    thinkProgressPct = 0;
    renderOverlayStatus();
    return state.isRunning;
  }

  function formatClockDateTime(ts) {
    if (!ts || !Number.isFinite(Number(ts))) return '';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
  }

  function toDatetimeLocalValue(ts) {
    if (!ts || !Number.isFinite(Number(ts))) return '';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function getAutoStopStatus(nowMs = Date.now()) {
    const mode = state.stopMode === 'datetime' || state.stopMode === 'duration'
      ? state.stopMode
      : (Number(state.targetDurationMin) > 0 ? 'duration' : 'none');

    if (mode === 'datetime') {
      const targetTs = Number(state.stopAtTimestamp) || 0;
      if (targetTs > 0) {
        const remainingMs = targetTs - nowMs;
        const reached = remainingMs <= 0;
        const remClamped = Math.max(0, remainingMs);
        const targetLabel = formatClockDateTime(targetTs);
        return {
          active: true,
          mode: 'datetime',
          reached,
          remainingMs: remClamped,
          deadlineAt: targetTs,
          shortBadge: reached ? '⏰ Đã tới giờ dừng' : `📅 ${targetLabel} (${formatDuration(remClamped)})`,
          label: reached
            ? `Đã tới mốc dừng ${targetLabel}`
            : `Tự dừng lúc ${targetLabel} • Còn ${formatDuration(remClamped)}`
        };
      }
    }

    if (mode === 'duration') {
      const limitMin = Number(state.targetDurationMin) || 0;
      if (limitMin > 0) {
        const limitMs = limitMin * 60 * 1000;
        const baseMs = Math.max(0, Number(state.stopBaseElapsedMs) || 0);
        const usedMs = Math.max(0, getTotalElapsedMs() - baseMs);
        const remainingMs = limitMs - usedMs;
        const reached = remainingMs <= 0;
        const remClamped = Math.max(0, remainingMs);
        const deadlineAt = nowMs + remClamped;
        const h = Math.floor(limitMin / 60);
        const m = Math.round(limitMin % 60);
        const durTxt = h > 0 ? `${h}g${m > 0 ? String(m).padStart(2, '0') + 'p' : ''}` : `${m}p`;
        return {
          active: true,
          mode: 'duration',
          reached,
          remainingMs: remClamped,
          deadlineAt,
          limitMin,
          shortBadge: reached ? '⏰ Hết giờ' : `⏳ Còn ${formatDuration(remClamped)}`,
          label: reached
            ? `Đã chạy đủ ${durTxt}`
            : `Chạy ${durTxt} • Còn ${formatDuration(remClamped)} (dừng ~${formatClockDateTime(deadlineAt)})`
        };
      }
    }

    return {
      active: false,
      mode: 'none',
      reached: false,
      remainingMs: 0,
      deadlineAt: 0,
      shortBadge: 'Tắt',
      label: 'Không giới hạn — chạy tới khi hoàn thành 100%'
    };
  }

  function setAutoStopDuration(minutes, opts = {}) {
    const mins = Math.max(0, Math.round(Number(minutes) || 0));
    if (mins <= 0) return clearAutoStop();
    state.stopMode = 'duration';
    state.targetDurationMin = mins;
    state.stopAtTimestamp = 0;
    state.stopBaseElapsedMs = opts.fromZero ? 0 : getTotalElapsedMs();
    saveState();
    const st = getAutoStopStatus();
    kavPushLog('DOM', `⏰ Đã đặt hẹn giờ tự dừng: ${st.label}`);
    syncOverlayInputsFromState();
    renderOverlayStatus();
    return st;
  }

  function setAutoStopDateTime(tsOrIso) {
    const ts = typeof tsOrIso === 'number' ? tsOrIso : Date.parse(String(tsOrIso || ''));
    if (!Number.isFinite(ts) || ts <= 0) {
      return { ok: false, error: 'Ngày giờ không hợp lệ' };
    }
    if (ts <= Date.now() + 5000) {
      return { ok: false, error: 'Mốc ngày giờ dừng phải lớn hơn thời điểm hiện tại!' };
    }
    state.stopMode = 'datetime';
    state.stopAtTimestamp = Math.round(ts);
    state.targetDurationMin = 0;
    state.stopBaseElapsedMs = 0;
    saveState();
    const st = getAutoStopStatus();
    kavPushLog('DOM', `📅 Đã đặt mốc dừng tự động: ${st.label}`);
    syncOverlayInputsFromState();
    renderOverlayStatus();
    return { ok: true, status: st };
  }

  function clearAutoStop() {
    state.stopMode = 'none';
    state.targetDurationMin = 0;
    state.stopAtTimestamp = 0;
    state.stopBaseElapsedMs = 0;
    saveState();
    kavPushLog('DOM', '⏰ Đã tắt hẹn giờ tự dừng (chạy liên tục đến 100%).');
    syncOverlayInputsFromState();
    renderOverlayStatus();
    return getAutoStopStatus();
  }

  function checkAndHandleTargetDurationReached() {
    if (!state.isRunning) return true;
    const sched = getAutoStopStatus(Date.now());
    if (!sched.active || !sched.reached) return false;

    const reasonText =
      sched.mode === 'datetime'
        ? `📅 Đã đến mốc hẹn dừng ${formatClockDateTime(sched.deadlineAt)}! Tự động dừng & lưu tiến độ.`
        : `⏰ Đã chạy đủ ${sched.limitMin || state.targetDurationMin} phút! Tự động dừng & lưu tiến độ.`;

    state.stopMode = 'none';
    state.targetDurationMin = 0;
    state.stopAtTimestamp = 0;
    state.stopBaseElapsedMs = 0;
    toggleRunning(false);
    persistProgressAndAnalytics();
    setStatus(`✅ ${reasonText}`, 'Hẹn giờ dừng');
    kavPushLog('DOM', `🛑 ${reasonText}`);
    return true;
  }

  async function clickAndVerifyNextTransition(nextBtn) {
    if (!nextBtn || !state.isRunning) return false;
    const label = nextBtn.innerText.trim() || 'Câu hỏi tiếp theo';
    const turbo = isTurboMode();
    const isFast = parseNonNegSec(state.maxThinkSec, 1) <= 1;

    if (!turbo) {
      const ok = await waitWithThinkingSimulation(
        isFast ? randomBetween(200, 420) : randomBetween(1400, 2500),
        `➡️ Chuẩn bị bấm "${label}"`,
        'Qua câu',
        false
      );
      if (!ok) return false;
    }

    const target = findNextOrSummaryButton() || nextBtn;
    setStatus(turbo ? `⚡ Bấm ngay "${label}"...` : `➡️ Đang bấm "${label}"...`, turbo ? '⚡ Tiếp!' : 'Bấm Tiếp...');
    syncSetTrackingWithLocation();
    await smartClick(target, { sendEnter: true });

    const maxPolls = turbo ? 24 : 6;
    const pollMs = turbo ? 55 : 420;
    const retryAt = turbo ? 6 : 2;
    for (let i = 0; i < maxPolls; i++) {
      await sleep(pollMs);
      const dlg = findDialogConfirmButton();
      if (dlg) {
        await smartClick(dlg, { sendEnter: true });
        await sleep(turbo ? 60 : 450);
      }
      const stillNext = findNextOrSummaryButton();
      if (!stillNext || findSummaryScoreBadge() || findExplicitSummaryHeading()) {
        questionsCompletedInCurrentSet++;
        return true;
      }
      if (i === retryAt) {
        await smartClick(stillNext, { sendEnter: true, forceBridge: true });
      }
    }
    return false;
  }

  /**
   * Commits input on Android APK (using native OS InputConnection + Enter key)
   * AND clicks "Kiểm tra kết quả", polling for "Câu hỏi tiếp theo" or Wrong-Answer dialog.
   */
  async function submitCheckAndAwaitNext(typedPlainText = null) {
    if (!state.isRunning) return null;
    const turbo = isTurboMode();
    // On Android APK: if Check button isn't enabled yet after JS fill, commit via native OS IME + Enter!
    if (window.KAVNativeAndroid) {
      if (!findCheckButton(true) && typedPlainText !== null && typeof window.KAVNativeAndroid.nativeCommitText === 'function') {
        try {
          window.KAVNativeAndroid.nativeCommitText(String(typedPlainText));
          await sleep(turbo ? 50 : 220);
        } catch (_) {}
      }
      if (typeof window.KAVNativeAndroid.nativeSendEnter === 'function') {
        try {
          window.KAVNativeAndroid.nativeSendEnter();
          await sleep(turbo ? 70 : 300);
        } catch (_) {}
      }
    }

    // Check if nativeSendEnter already submitted & revealed Next!
    const fastNext = findNextOrSummaryButton();
    if (fastNext) return fastNext;

    const enabledCheckBtn = findCheckButton(true);
    if (enabledCheckBtn) {
      setStatus(turbo ? '⚡ Kiểm tra ngay!' : '✅ Đang bấm "Kiểm tra kết quả"...', turbo ? '⚡ KT...' : 'Kiểm tra...');
      await smartClick(enabledCheckBtn, { sendEnter: true });
    }

    const maxPolls = turbo ? 85 : 16;
    const pollMs = turbo ? 55 : 420;
    const retryAt = turbo ? 12 : 3;
    for (let poll = 0; poll < maxPolls && state.isRunning; poll++) {
      await sleep(pollMs);

      // If wrong-answer dialog ("Hiển thị các bước") appeared, return null immediately so hint-learner handles it!
      if (findShowStepsInWrongDialogButton()) return null;

      const dlg = findDialogConfirmButton();
      if (dlg) await smartClick(dlg, { sendEnter: true });

      const appearedNext = findNextOrSummaryButton();
      if (appearedNext) return appearedNext;

      if (poll === retryAt) {
        const retryCheck = findCheckButton(true);
        if (retryCheck) {
          await smartClick(retryCheck, { sendEnter: true, forceBridge: true });
        }
      }
    }
    return null;
  }

  function buildAlternateNumericValue(rawVal) {
    const s = String(rawVal || '').trim().replace(/\s+/g, '');
    if (!s) return null;
    const fracM = s.match(/^(-?\d+)\/(\d+)$/);
    if (fracM) {
      const n = Number(fracM[1]);
      const d = Number(fracM[2]);
      if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
      const dec = n / d;
      const exactStr = String(Number(dec.toFixed(6)));
      const round2 = Number(dec.toFixed(2));
      return exactStr.length <= 7 ? exactStr : String(round2);
    }
    const decM = s.match(/^-?\d+\.\d+$/);
    if (decM) {
      const val = Number(s);
      if (!Number.isFinite(val)) return null;
      for (let d = 2; d <= 100; d++) {
        const n = Math.round(val * d);
        if (Math.abs(n / d - val) < 1e-6) {
          const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
          const g = gcd(n, d);
          return `${n / g}/${d / g}`;
        }
      }
    }
    return null;
  }

  async function trySmartRadioChoices(info, alreadyTriedIndex = -1, attemptState = null, maxFails = 5) {
    if (!Array.isArray(info?.choices) || info.choices.length < 2 || info.multipleSelect) {
      return false;
    }

    const triedLabels = new Set(attemptState?.triedAnswers || []);
    const turbo = isTurboMode();
    const isFast = parseNonNegSec(state.maxThinkSec, 1) <= 1;
    for (let idx = 0; idx < info.choices.length && state.isRunning; idx++) {
      if (idx === alreadyTriedIndex) continue;
      if (attemptState && state.autoHintSkipAfter5Fails === true && attemptState.wrongCount >= maxFails) {
        return false;
      }
      const letter = String.fromCharCode(65 + idx);
      const label = `Đáp án ${letter}`;
      if (triedLabels.has(label)) continue;

      if (idx > 0 || alreadyTriedIndex !== -1) currentSetMistakes++;
      setStatus(`🔍 Đang dò đáp án ${letter}...`, `Dò ${letter}...`);
      await callPageBridge('select_radio', { choiceIndex: idx, turbo });
      await sleep(turbo ? 35 : isFast ? 220 : 450);

      const nextBtn = await submitCheckAndAwaitNext();
      if (nextBtn) {
        const winningChoice = info.choices[idx];
        const winText = winningChoice.content || winningChoice.latex || winningChoice.text;
        rememberLearnedAnswer(info.questionHash, {
          kind: 'choice_content',
          content: winText
        });
        if (attemptState && attemptState.wrongCount >= 1) {
          saveFailedQuestionNote({
            info,
            slug: getCurrentExerciseSlug(),
            wrongCount: attemptState.wrongCount,
            triedAnswers: attemptState.triedAnswers,
            attemptsLog: attemptState.attemptsLog || [],
            resolvedAfterRetry: true,
            finalCorrectAnswer: `Đáp án ${letter}: ${winText}`
          });
        }
        resetQuestionAttemptTracking();
        state.stats.solved = (state.stats.solved || 0) + 1;
        saveState();
        currentMathPreview = `✅ Đã tìm ra & ghi nhớ đáp án đúng (${letter}): ${winningChoice.text || winningChoice.latex}`;
        renderOverlayStatus();
        await clickAndVerifyNextTransition(nextBtn);
        return true;
      }

      if (attemptState) {
        attemptState.wrongCount++;
        triedLabels.add(label);
        if (!attemptState.triedAnswers.includes(label)) attemptState.triedAnswers.push(label);
        if (!Array.isArray(attemptState.attemptsLog)) attemptState.attemptsLog = [];
        const chObj = info.choices[idx] || {};
        attemptState.attemptsLog.push({
          attempt: attemptState.wrongCount,
          chosen: `${label}: ${chObj.content || chObj.text || ''}`.trim(),
          chosenRaw: idx,
          action: 'radio',
          solverSource: 'radio_elim',
          solverSteps: [`Thử loại trừ ${label}`],
          ts: new Date().toISOString()
        });
        recordErrorAnalytic({ slug: getCurrentExerciseSlug(), widgetType: info?.widgetType || 'radio' });
        saveFailedQuestionNote({
          info,
          slug: getCurrentExerciseSlug(),
          wrongCount: attemptState.wrongCount,
          triedAnswers: attemptState.triedAnswers,
          attemptsLog: attemptState.attemptsLog
        });
        kavPushLog('SOLVE', `⚠️ Thử ${label} chưa đúng (sai ${attemptState.wrongCount}/${maxFails}) → Đã lưu chi tiết vào Tab 📝 Note`);
      }
    }
    return false;
  }

  /**
   * Universal All-Widget Step-by-Step Hint Learner (v6.2):
   * Works for expression, numeric, single radio, multi-select radio, dropdown, and multi-widget!
   */
  async function applyHintResultToWidgets(hintRes, info) {
    if (!hintRes || !hintRes.ok) return { applied: false, plainText: null, cacheEntry: null };

    if (hintRes.kind === 'choice_content' && typeof hintRes.choiceIndex === 'number' && hintRes.choiceIndex >= 0) {
      kavPushLog('HINT', `☑️ Khớp đáp án trắc nghiệm #${String.fromCharCode(65 + hintRes.choiceIndex)} từ Gợi ý: ${hintRes.content}`);
      await callPageBridge('select_radio', { choiceIndex: hintRes.choiceIndex });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'choice_content', content: hintRes.content }
      };
    }

    if (hintRes.kind === 'multi_choice_contents' && Array.isArray(hintRes.choiceIndices) && hintRes.choiceIndices.length > 0) {
      kavPushLog('HINT', `☑️ Khớp ${hintRes.choiceIndices.length} đáp án chọn nhiều từ Gợi ý`);
      await callPageBridge('select_multiple_radios', { choiceIndices: hintRes.choiceIndices });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'multi_choice_contents', contents: hintRes.contents || [] }
      };
    }

    if (hintRes.kind === 'dropdown' && hintRes.optionText) {
      kavPushLog('HINT', `🔽 Khớp Dropdown từ Gợi ý: ${hintRes.optionText}`);
      await callPageBridge('select_dropdown', { optionIndex: hintRes.optionIndex, optionText: hintRes.optionText });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'dropdown', optionIndex: hintRes.optionIndex, optionText: hintRes.optionText }
      };
    }

    if (hintRes.kind === 'multi_widget' && Array.isArray(hintRes.inputs) && hintRes.inputs.length >= 2) {
      kavPushLog('HINT', `✍️ Khớp Multi-Widget từ Gợi ý: [${hintRes.inputs.join(', ')}] + radio=${hintRes.choiceIndex}`);
      await callPageBridge('fill_multi_widgets', { inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1 });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'multi_widget', inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1 }
      };
    }

    if (hintRes.latex && !isPoisonedLearnedValue(hintRes.latex)) {
      const ks = window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(hintRes.latex) : [];
      const fillVal =
        info?.widgetType === 'numeric'
          ? String(hintRes.latex).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/, '$1/$2')
          : hintRes.latex;
      kavPushLog('HINT', `✍️ Trích xuất công thức từ Gợi ý: ${fillVal} (${ks.length} phím)`);
      await callPageBridge('fill_answer', { latex: fillVal, keystrokes: ks });
      return {
        applied: true,
        plainText: fillVal,
        cacheEntry: { kind: 'input', latex: fillVal, keystrokes: ks }
      };
    }

    return { applied: false, plainText: null, cacheEntry: null };
  }

  async function learnViaHintsAndCompleteQuestion(info) {
    currentSetMistakes++;
    setStatus('💡 Đang mở từng bước Gợi ý để tự học đáp án chuẩn...', 'Học gợi ý...');
    kavPushLog('HINT', `Bắt đầu tự học Gợi ý cho widget=${info?.widgetType || 'unknown'} (multi=${Boolean(info?.multipleSelect)})`);

    // Step A: Probe once if "Hiển thị các bước" / "Gợi ý" isn't visible yet (works for ALL widget types!)
    if (!findShowStepsInWrongDialogButton()) {
      const wt = info?.widgetType || 'none';
      if (wt === 'numeric' || wt === 'expression') {
        await callPageBridge('fill_answer', { latex: '0', keystrokes: ['0'] });
      } else if (wt === 'radio' && Array.isArray(info?.choices) && info.choices.length > 0) {
        await callPageBridge('select_radio', { choiceIndex: 0 });
      } else if (wt === 'dropdown') {
        await callPageBridge('select_dropdown', { optionIndex: 0 });
      } else if (wt === 'multi_widget') {
        const zeros = Array(Math.max(2, Number(info?.inputCount) || 2)).fill('0');
        await callPageBridge('fill_multi_widgets', { inputs: zeros, choiceIndex: 0 });
      }
      await sleep(320);
      const checkBtn = findCheckButton(true);
      if (checkBtn) {
        await smartClick(checkBtn, { sendEnter: true });
        await sleep(950);
      }
      const luckyNext = findNextOrSummaryButton();
      if (luckyNext) {
        currentSetMistakes = Math.max(0, currentSetMistakes - 1);
        if (wt === 'numeric' || wt === 'expression') {
          rememberLearnedAnswer(info?.questionHash, { kind: 'input', latex: '0', keystrokes: ['0'] });
        }
        state.stats.solved = (state.stats.solved || 0) + 1;
        saveState();
        kavPushLog('HINT', '🎯 Đáp án thăm dò trúng ngay!');
        await clickAndVerifyNextTransition(luckyNext);
        return true;
      }
    }

    // Step B: Click "Hiển thị các bước" -> loop "Xem thêm gợi ý (k/n)" -> extract & submit while still editable!
    const showStepsBtn = findShowStepsInWrongDialogButton();
    if (showStepsBtn) {
      kavPushLog('HINT', `👆 Bấm "${showStepsBtn.innerText.trim()}" để mở từng bước gợi ý`);
      await smartClick(showStepsBtn, { sendEnter: false });
      await sleep(750);

      for (let stepGuard = 0; stepGuard < 10 && state.isRunning; stepGuard++) {
        const moreHintBtn = findMoreHintsStepButton();
        if (!moreHintBtn) break;
        const lbl = moreHintBtn.innerText.trim();
        setStatus(`💡 Đang mở ${lbl}...`, 'Đọc gợi ý...');
        kavPushLog('HINT', `👆 Bấm "${lbl}"`);
        await smartClick(moreHintBtn, { sendEnter: false });
        await sleep(600);
      }

      const hintRes = await callPageBridge('extract_hint_conclusion', {
        widgetType: info?.widgetType,
        choices: info?.choices || [],
        multipleSelect: Boolean(info?.multipleSelect),
        dropdownOptions: info?.dropdownOptions || [],
        inputCount: info?.inputCount || 1
      });

      const appliedObj = await applyHintResultToWidgets(hintRes, info);
      if (appliedObj.applied) {
        currentMathPreview = `💡 Đã tự học từ Gợi ý → Điền đáp án & bấm Kiểm tra lại (sẽ làm lại lấy 100%)!`;
        renderOverlayStatus();
        await sleep(550);
        const nextAfterHint = await submitCheckAndAwaitNext(appliedObj.plainText);
        if (nextAfterHint) {
          if (appliedObj.cacheEntry) {
            rememberLearnedAnswer(info?.questionHash, appliedObj.cacheEntry);
            kavPushLog('HINT', '💾 KAV ĐÃ CHẤP NHẬN đáp án học từ Gợi ý! Đã lưu vào bộ nhớ để vòng làm lại đạt 100%.');
          }
          state.stats.skipped = (state.stats.skipped || 0) + 1;
          saveState();
          await clickAndVerifyNextTransition(nextAfterHint);
          return true;
        }
      } else {
        kavPushLog('HINT', `⚠️ Chưa trích xuất được kết luận rõ từ bước gợi ý (${hintRes?.rawHintText?.slice(0, 80) || 'trống'}) -> chuyển sang nút Gợi ý footer`);
      }
    }

    // Step C: Click footer "Gợi ý" / "Bỏ qua" (reveals ALL hints + marks exact correct choices in DOM!)
    const skipOrHintBtn = findEnabledSkipOrHintButton();
    if (skipOrHintBtn) {
      kavPushLog('HINT', `👆 Bấm nút footer "${skipOrHintBtn.innerText.trim()}" để hiển thị toàn bộ lời giải & đáp án chuẩn`);
      await smartClick(skipOrHintBtn, { sendEnter: false });
      for (let m = 0; m < 6 && state.isRunning; m++) {
        await sleep(500);
        const confirmBtn = findDialogConfirmButton();
        if (confirmBtn) await smartClick(confirmBtn, { sendEnter: true });
        if (findNextOrSummaryButton()) break;
      }

      await sleep(650);
      if (info?.questionHash) {
        const hintRes = await callPageBridge('extract_hint_conclusion', {
          widgetType: info?.widgetType,
          choices: info?.choices || [],
          multipleSelect: Boolean(info?.multipleSelect),
          dropdownOptions: info?.dropdownOptions || [],
          inputCount: info?.inputCount || 1
        });
        if (hintRes && hintRes.ok) {
          let entryToSave = null;
          if (hintRes.kind === 'choice_content' && hintRes.content) {
            entryToSave = { kind: 'choice_content', content: hintRes.content, unverified: hintRes.source !== 'dom-marked' };
          } else if (hintRes.kind === 'multi_choice_contents' && Array.isArray(hintRes.contents) && hintRes.contents.length > 0) {
            entryToSave = { kind: 'multi_choice_contents', contents: hintRes.contents, unverified: hintRes.source !== 'dom-marked' };
          } else if (hintRes.kind === 'dropdown' && hintRes.optionText) {
            entryToSave = { kind: 'dropdown', optionIndex: hintRes.optionIndex, optionText: hintRes.optionText, unverified: true };
          } else if (hintRes.kind === 'multi_widget' && Array.isArray(hintRes.inputs)) {
            entryToSave = { kind: 'multi_widget', inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1, unverified: true };
          } else if (hintRes.latex && !isPoisonedLearnedValue(hintRes.latex)) {
            const ks = window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(hintRes.latex) : [];
            entryToSave = { kind: 'input', latex: hintRes.latex, keystrokes: ks, unverified: true };
          }
          if (entryToSave && rememberLearnedAnswer(info.questionHash, entryToSave)) {
            kavPushLog('HINT', `💾 Đã lưu đáp án học được (${entryToSave.kind}) vào bộ nhớ cho vòng làm lại 100%!`);
            currentMathPreview = `💡 Đã học xong đáp án từ Gợi ý (${entryToSave.latex || entryToSave.content || entryToSave.optionText || entryToSave.kind}) → Sẽ làm lại đạt 100%!`;
          }
        }
      }

      state.stats.skipped = (state.stats.skipped || 0) + 1;
      saveState();
      renderOverlayStatus();

      for (let i = 0; i < 14 && state.isRunning; i++) {
        const dlgBtn = findDialogConfirmButton();
        if (dlgBtn) await smartClick(dlgBtn, { sendEnter: true });
        const nextBtn = findNextOrSummaryButton();
        if (nextBtn) {
          await clickAndVerifyNextTransition(nextBtn);
          return true;
        }
        await sleep(450);
      }
    }
    return false;
  }

  async function readLiveKavProgressForSlug(slug) {
    if (!slug) {
      return { sb: null, pct: null, rec: null, isLoggedIn: activeAccount.isLoggedIn !== false };
    }
    let sb = null;
    try {
      sb = await callPageBridge('read_sidebar_progress', {}, 2500);
      if (sb?.account) syncActiveAccount(sb.account, { triggerScanOnSwitch: false });
      if (sb?.progressBySlug || sb?.courseMastery) {
        mergeProgressMap(sb.progressBySlug, sb.courseMastery);
      }
    } catch (_) {}

    const isLoggedIn =
      sb && typeof sb.isLoggedIn === 'boolean'
        ? sb.isLoggedIn
        : activeAccount.isLoggedIn !== false;

    const liveDomRec = sb?.sidebarLiveBySlug?.[slug] || null;
    const curItemRec =
      sb?.currentItemProgress && (!sb.currentItemProgress.slug || sb.currentItemProgress.slug === slug)
        ? sb.currentItemProgress
        : null;
    const mapRec = sb?.progressBySlug?.[slug] || null;
    const storedRec =
      courseProgressMap[slug] && courseProgressMap[slug].source !== 'summary-100'
        ? courseProgressMap[slug]
        : null;

    const liveCandidates = [liveDomRec, curItemRec, mapRec].filter(
      (r) => r && (typeof r.pct === 'number' || typeof r.completed === 'boolean')
    );

    let pct = null;
    let picked = null;
    if (liveCandidates.length > 0) {
      for (const cand of liveCandidates) {
        const cPct =
          typeof cand.pct === 'number' && Number.isFinite(cand.pct)
            ? Math.max(0, Math.min(100, Math.round(cand.pct)))
            : cand.completed
              ? 100
              : 0;
        if (pct === null || cPct > pct) {
          pct = cPct;
          picked = cand;
        }
      }
    } else if (storedRec) {
      picked = storedRec;
      pct =
        typeof storedRec.pct === 'number' && Number.isFinite(storedRec.pct)
          ? Math.max(0, Math.min(100, Math.round(storedRec.pct)))
          : storedRec.completed
            ? 100
            : 0;
    }

    return { sb, pct, rec: picked, isLoggedIn };
  }

  async function handleSummaryOrRedo(redoOrDoneBtn) {
    const got100 = didSummaryAchieve100Percent();
    const playedCount = questionsCompletedInCurrentSet;
    const slug = getCurrentExerciseSlug();
    const pageKind = getCurrentPageKind();
    const turbo = isTurboMode();
    const isFast = parseNonNegSec(state.maxThinkSec, 1) <= 1;
    state.stats.loops = (state.stats.loops || 0) + 1;

    // AUTO TIME-FARM MODE: Loop the original antiderivative exercise (intro-to-integration) forever!
    // NEVER hop to another exercise; ALWAYS click Redo ("Luyện tập lại" / "Thử lại") to farm study time continuously.
    if (isTimeFarmMode()) {
      resetCurrentSetTracking();
      state.currentExLoops = (state.currentExLoops || 0) + 1;
      saveState();
      const redoTarget = findSummaryRedoButton() || redoOrDoneBtn;
      if (redoTarget) {
        if (!turbo) {
          const ok = await waitWithThinkingSimulation(
            isFast ? randomBetween(240, 480) : randomBetween(900, 1600),
            `⏱️ Cày Thời Gian (vòng #${state.stats.loops}) — Tự bấm "${redoTarget.innerText.trim()}" làm tiếp bài Nguyên hàm gốc!`,
            `Cày vòng #${state.stats.loops}`,
            false
          );
          if (!ok) return;
        }
        resetCurrentSetTracking();
        await smartClick(redoTarget, { sendEnter: true });
        await sleep(turbo ? 70 : isFast ? 450 : 1100);
        return;
      }
      await navigateInPageToItem({
        url: TARGET_EXERCISE_URL,
        slug: 'intro-to-integration',
        title: 'Quy tắc tính nguyên hàm của hàm số lũy thừa'
      });
      return;
    }

    // Read REAL KAV sidebar/GraphQL progress BEFORE deciding whether this exercise reached 100% KAV!
    if (slug !== consecutiveProgressSlug) {
      consecutiveProgressSlug = slug;
      consecutivePerfectSetsOnSlug = 0;
      consecutiveSkippedSetsOnSlug = 0;
    }
    if (got100) {
      consecutivePerfectSetsOnSlug++;
      consecutiveSkippedSetsOnSlug = 0;
    } else {
      consecutivePerfectSetsOnSlug = 0;
      if (skippedWithoutLearnInCurrentSet) consecutiveSkippedSetsOnSlug++;
    }

    if (slug && got100) {
      await sleep(turbo ? 100 : isFast ? 220 : 550);
    }
    let liveKav = await readLiveKavProgressForSlug(slug);
    if (slug && got100 && liveKav.isLoggedIn && liveKav.pct !== null && liveKav.pct < 100) {
      // Give KAV's finishAttempt GraphQL mutation one grace moment to sync sidebar/mastery to 100%
      await sleep(turbo ? 180 : isFast ? 380 : 850);
      liveKav = await readLiveKavProgressForSlug(slug);
    }

    const liveKavPct = liveKav.pct;
    const isLoggedInNow = liveKav.isLoggedIn;
    const canConfirm100 = got100 && (!isLoggedInNow || liveKavPct === null || liveKavPct >= 100);

    // Only record optimistic 100% mastery when KAV does NOT explicitly report < 100%
    if (canConfirm100 && slug) {
      const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta('all_items_toan12', location.href);
      const itemTitle = exMeta?.item?.title || document.title || slug;
      const itemChapter = exMeta?.item?.chapter || 0;
      const progressPatch = {
        [slug]: {
          slug,
          kind: pageKind === 'overview' ? 'e' : pageKind,
          pct: 100,
          status: pageKind === 'test' ? 'MASTERED' : 'PROFICIENT',
          label: pageKind === 'test' ? 'Thành thạo • 100%' : 'Đã làm được • 100%',
          completed: true,
          source: 'summary-100'
        }
      };

      // Leapfrog / KAV Mastery Cascade:
      //  - Passing a Unit Quiz at 100% promotes all regular exercises covered by that quiz to PROFICIENT (100%)!
      //  - Passing a Unit Test at 100% promotes chapter exercises that are PROFICIENT (or all chapter exercises on pass >= 2) to MASTERED (100%)!
      if (pageKind === 'quiz') {
        const covered = window.KAVCurriculum?.getExercisesCoveredByQuiz?.(slug) || [];
        for (const exSlug of covered) {
          const prevEx = getItemProgress(exSlug);
          if (!prevEx || prevEx.status !== 'MASTERED') {
            progressPatch[exSlug] = {
              slug: exSlug,
              kind: 'e',
              pct: 100,
              status: 'PROFICIENT',
              label: 'Đã làm được • 100% (từ KT nhỏ)',
              completed: true,
              source: 'quiz-100-cascade'
            };
          }
        }
        if (covered.length > 0) {
          kavPushLog('DOM', `⚡ Đạt 100% Kiểm tra nhỏ [${slug}] → KAV tự nâng ${covered.length} bài thường lên 100% (Đã làm được)!`);
        }
      } else if (pageKind === 'test' && itemChapter > 0) {
        leapfrogUnitTestPasses[slug] = (leapfrogUnitTestPasses[slug] || 0) + 1;
        const chExs = window.KAVCurriculum?.getExercisesInChapter?.(itemChapter) || [];
        for (const exSlug of chExs) {
          const prevEx = getItemProgress(exSlug);
          const alreadyProf = prevEx && (prevEx.status === 'PROFICIENT' || prevEx.status === 'MASTERED' || (prevEx.pct || 0) >= 100);
          if (alreadyProf || leapfrogUnitTestPasses[slug] >= 2) {
            progressPatch[exSlug] = {
              slug: exSlug,
              kind: 'e',
              pct: 100,
              status: 'MASTERED',
              label: 'Thành thạo • 100% (từ KT lớn)',
              completed: true,
              source: 'unit-test-100-cascade'
            };
          }
        }
        kavPushLog('DOM', `👑 Đạt 100% Kiểm tra lớn Chương ${itemChapter} (lượt #${leapfrogUnitTestPasses[slug]}) → Kéo Tinh thông Chương ${itemChapter}!`);
      }

      mergeProgressMap(progressPatch);
      recordAnalyticsEvent({
        kind: pageKind === 'overview' ? 'e' : pageKind,
        title: itemTitle,
        pct: 100,
        icon: pageKind === 'quiz' || pageKind === 'test' ? '🏆' : '👑'
      });

      // Trigger background KAV sync after Quiz / Unit Test 100% so real unit mastery % updates immediately!
      if ((pageKind === 'quiz' || pageKind === 'test') && !isExhaustiveScanning) {
        setTimeout(() => {
          if (!isExhaustiveScanning) triggerExhaustiveScan(false);
        }, 450);
      }
    }

    // STRICT 100% KAV EXERCISE PROGRESS GATE:
    // Never advance to the next item while this set < 100% OR KAV's own progress for this exercise is still < 100%!
    if (state.mode !== 'skip_only' && state.require100Percent) {
      const kavMasteryCapReached =
        got100 &&
        liveKavPct !== null &&
        ((liveKavPct >= 80 && pageKind === 'e' && consecutivePerfectSetsOnSlug >= 2) ||
          (liveKavPct < 80 && consecutivePerfectSetsOnSlug >= 3));
      const kavStillBelow100 =
        isLoggedInNow && liveKavPct !== null && liveKavPct < 100 && !kavMasteryCapReached;
      const setNot100 =
        !got100 && (!skippedWithoutLearnInCurrentSet || consecutiveSkippedSetsOnSlug < 3);

      if (setNot100 || kavStillBelow100) {
        saveState();
        const retryTarget = findSummaryRedoButton() || redoOrDoneBtn;
        const pctNote = liveKavPct !== null ? `${liveKavPct}%` : 'chưa đủ 100%';
        const waitMsg = kavStillBelow100
          ? `🏆 Tiến độ KAV bài này mới đạt ${pctNote} (< 100%) — Bắt buộc đạt 100% KAV mới qua bài mới! Đang bấm "Thử lại"...`
          : playedCount >= 1
            ? `🏆 Lượt vừa rồi chưa đạt 100% (KAV: ${pctNote}) — Tự bấm "Thử lại" để đạt điểm tuyệt đối 100%!`
            : '🔄 Chưa làm câu nào trong lượt này — Bấm "Thử lại" để làm lại bộ câu hỏi';
        kavPushLog('DOM', waitMsg);
        if (retryTarget) {
          if (!turbo) {
            const ok = await waitWithThinkingSimulation(
              isFast ? randomBetween(240, 480) : randomBetween(1100, 2000),
              waitMsg,
              liveKavPct !== null ? `KAV ${liveKavPct}% -> 100%` : 'Lấy 100%...',
              false
            );
            if (!ok) return;
          }
          resetCurrentSetTracking();
          await smartClick(retryTarget, { sendEnter: true });
          await sleep(turbo ? 70 : isFast ? 420 : 1200);
          return;
        }
        // Fallback if summary card has no redo button: re-open CURRENT exercise instead of hopping early!
        resetCurrentSetTracking();
        await navigateInPageToItem({ url: location.href, slug });
        return;
      }

      if (kavMasteryCapReached) {
        kavPushLog(
          'DOM',
          `ℹ️ [${slug}] đã đạt ${consecutivePerfectSetsOnSlug} lượt 100% liên tiếp (KAV báo ${liveKavPct}% — cần Bài kiểm tra/Thử thách để lên 100% Tinh thông). Chuyển bài kế tiếp!`
        );
      }
    }

    resetCurrentSetTracking();
    consecutivePerfectSetsOnSlug = 0;
    consecutiveSkippedSetsOnSlug = 0;
    state.currentExLoops = (state.currentExLoops || 0) + 1;
    saveState();

    if (activeWorkerTask) {
      await notifyWorkerItemCompleted(slug);
      return;
    }

    if (state.playlistScope !== 'single_current') {
      const resolvedScope = getEffectiveMasteryScope(state.playlistScope);
      const exMetaNow = window.KAVCurriculum?.getCurrentExerciseMeta('single_current', location.href);
      const chNow = exMetaNow?.item?.chapter || 0;
      const gradeNow = exMetaNow?.item?.grade || (window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12);
      const unitMetaList = getChapterMetaForGrade(gradeNow);
      const unitMetaNow = unitMetaList.find((m) => m.chapter === chNow);
      const unitRecNow = unitMetaNow && unitMetaNow.unitId ? courseMasteryInfo?.units?.[unitMetaNow.unitId] : null;
      const needsSecondLeapfrogUnitPass =
        isLeapfrogScope(resolvedScope) &&
        pageKind === 'test' &&
        chNow > 0 &&
        unitRecNow &&
        typeof unitRecNow.pct === 'number' &&
        unitRecNow.pct < 100 &&
        (leapfrogUnitTestPasses[slug] || 0) < 2;

      if (needsSecondLeapfrogUnitPass) {
        kavPushLog('DOM', `⚡ Nhảy cóc: Chương ${chNow} hiện đạt ${unitRecNow.pct}% Tinh thông (< 100%) — Làm thêm 1 lượt Kiểm tra lớn để kéo FULL 100% chương!`);
      } else {
        const targetLoops = Math.max(1, Number(state.loopsPerExercise) || 1);
        if (state.currentExLoops >= targetLoops) {
          if (!turbo) {
            const ok = await waitWithThinkingSimulation(
              isFast ? randomBetween(280, 560) : randomBetween(1400, 2400),
              got100
                ? resolvedScope === 'mastery_leapfrog_toan12'
                  ? '⚡ Nhảy cóc đạt 100%! Đang tiến tới bài kiểm tra tiếp theo...'
                  : '👑 Tiến độ KAV đã đạt 100%! Đang bấm vào bài kế tiếp ngay trong trang...'
                : '✅ Đã xong bộ câu hỏi! Đang bấm vào bài kế tiếp ngay trong trang...',
              'Qua bài mới',
              false
            );
            if (!ok) return;
          }
          if (await hopToNextItemInPlaylist(false)) return;
        }
      }
    }

    if (redoOrDoneBtn) {
      if (!turbo) {
        const ok = await waitWithThinkingSimulation(
          isFast ? randomBetween(260, 520) : randomBetween(1300, 2200),
          `🔄 Đang bấm "${redoOrDoneBtn.innerText.trim()}" để làm vòng mới`,
          'Làm lại',
          false
        );
        if (!ok) return;
      }
      resetCurrentSetTracking();
      await smartClick(redoOrDoneBtn, { sendEnter: true });
      await sleep(turbo ? 70 : isFast ? 480 : 1400);
    } else if (state.lockedUrl) {
      await navigateInPageToItem({ url: state.lockedUrl, slug: getCurrentExerciseSlug() });
    }
  }

  let lastSidebarEnsureSentMs = 0;
  let lastSidebarProgressReadMs = 0;

  async function executeSolvePlanOnWidgets(plan, info, { forceDirectLatex = false } = {}) {
    let triedRadioIdx = -1;
    let plainSubmittedText = null;
    let fillRes = null;
    if (!plan || !plan.ok) return { triedRadioIdx, plainSubmittedText, fillRes };
    const turbo = isTurboMode();

    if (plan.action === 'multi_widget') {
      setStatus(turbo ? '⚡ Điền nhanh các ô...' : '✍️ Đang điền đầy đủ các ô & chọn kết luận...', turbo ? '⚡ Điền...' : 'Điền nhiều ô...');
      fillRes = await callPageBridge('fill_multi_widgets', {
        inputs: plan.inputs || [],
        expressions: Array.isArray(plan.expressions) ? plan.expressions : null,
        dropdowns: Array.isArray(plan.dropdowns) ? plan.dropdowns : null,
        choiceIndex: plan.choiceIndex ?? -1,
        choiceIndices: Array.isArray(plan.choiceIndices) ? plan.choiceIndices : null,
        radioGroups: Array.isArray(plan.radioGroups) ? plan.radioGroups : null,
        sorter: plan.sorter || null,
        matcher: plan.matcher || null,
        categorizer: plan.categorizer || null,
        grapher: plan.grapher ? { ...plan.grapher, range: plan.grapher.range || info?.grapher?.range || null } : null,
        turbo
      });
    } else if (plan.action === 'orderer') {
      setStatus(`🧩 Đang sắp xếp thứ tự thẻ: ${(plan.cardLetters || []).join(' → ')}`, 'Sắp xếp thẻ...');
      fillRes = await callPageBridge('fill_orderer', {
        cardTexts: plan.cardTexts || [],
        cardLetters: plan.cardLetters || [],
        turbo
      });
    } else if (plan.action === 'categorizer') {
      setStatus(`🗂️ Đang phân loại ${plan.values?.length || 0} mục vào bảng...`, 'Phân loại...');
      fillRes = await callPageBridge('fill_categorizer', {
        values: plan.values || [],
        turbo
      });
    } else if (plan.action === 'sorter') {
      setStatus(`🔀 Đang sắp xếp thứ tự ${plan.targetOrder?.length || 0} thẻ...`, 'Sắp xếp...');
      fillRes = await callPageBridge('fill_sorter', {
        targetOrder: plan.targetOrder || [],
        turbo
      });
    } else if (plan.action === 'matcher') {
      setStatus(`🔗 Đang ghép đôi ${plan.rightOrder?.length || 0} cặp...`, 'Ghép đôi...');
      fillRes = await callPageBridge('fill_matcher', {
        rightOrder: plan.rightOrder || [],
        leftOrder: plan.leftOrder || null,
        turbo
      });
    } else if (plan.action === 'grapher') {
      setStatus(`📈 Đang vẽ đồ thị ${plan.plotType || ''}...`, 'Vẽ đồ thị...');
      fillRes = await callPageBridge('fill_grapher', {
        plotType: plan.plotType || 'logarithm',
        coords: plan.coords || [],
        asymptote: plan.asymptote || [],
        center: plan.center || null,
        radius: plan.radius ?? null,
        range: plan.range || info?.grapher?.range || null,
        turbo
      });
    } else if (plan.action === 'label_image') {
      setStatus(`📍 Đang gắn nhãn ${plan.selections?.length || 0} điểm trên hình...`, 'Gắn nhãn hình...');
      fillRes = await callPageBridge('fill_label_image', {
        selections: plan.selections || [],
        turbo
      });
    } else if (plan.action === 'multi_radio') {
      setStatus('☑️ Đang chọn tất cả các đáp án đúng...', 'Chọn nhiều...');
      fillRes = await callPageBridge('select_multiple_radios', {
        choiceIndices: plan.choiceIndices || [],
        turbo
      });
    } else if (plan.action === 'dropdown') {
      setStatus(`🔽 Đang chọn Dropdown: ${plan.optionText || ''}`, 'Dropdown...');
      fillRes = await callPageBridge('select_dropdown', {
        optionIndex: plan.optionIndex ?? 0,
        optionText: plan.optionText || '',
        turbo
      });
    } else if (plan.action === 'radio') {
      triedRadioIdx = plan.choiceIndex;
      const letter = String.fromCharCode(65 + plan.choiceIndex);
      setStatus(`☑️ Đang chọn đáp án ${letter}...`, `Chọn ${letter}`);
      fillRes = await callPageBridge('select_radio', { choiceIndex: plan.choiceIndex, turbo });
    } else if (info?.widgetType === 'radio' && Array.isArray(info.choices) && info.choices.length >= 2) {
      // Defense-in-depth: NEVER try to type into a non-existent textbox on a multiple-choice radio question!
      kavPushLog('SOLVE', `🛡️ Chặn lỗi gõ chữ lên câu trắc nghiệm (${plan.latex || plan.plainNumeric || ''}) → chuyển sang chọn radio`);
      fillRes = { ok: false, reason: 'widget_is_radio_not_input' };
    } else {
      const valToFill =
        info?.widgetType === 'numeric' && plan.plainNumeric ? plan.plainNumeric : plan.latex;
      plainSubmittedText = valToFill;
      setStatus(turbo ? `⚡ Gõ nhanh: ${valToFill}` : `✍️ Đang gõ đáp án: ${valToFill}`, turbo ? '⚡ Gõ...' : 'Đang gõ...');
      fillRes = await callPageBridge('fill_answer', {
        latex: valToFill,
        keystrokes: plan.keystrokes,
        forceDirectLatex,
        turbo
      });
      if (fillRes && fillRes.verified === false && fillRes.actualTex) {
        kavPushLog('DOM', `⚠️ Readback MathQuill khác đích ("${fillRes.actualTex}" vs "${valToFill}")`);
      }
    }
    if ((['orderer', 'grapher'].includes(plan.action) || (plan.action === 'multi_widget' && plan.grapher)) && (!fillRes?.ok || fillRes.verified !== true)) {
      // Do not submit a partially dragged answer or loop over the bank again.
      state.isRunning = false;
      const reason = fillRes?.reason || 'widget_readback_failed';
      kavPushLog('DOM', `Dừng thao tác ${plan.action}: ${reason}. Chưa gửi đáp án vì trạng thái trên trang chưa khớp.`);
      setStatus('Chưa điền đúng thẻ/đồ thị. Đã dừng để tránh kéo lặp; xem nhật ký thao tác.', 'Cần kiểm tra thao tác');
      saveFailedQuestionNote({ info, slug: getCurrentExerciseSlug(), userNote: `Lỗi thao tác ${plan.action}: ${reason}. Chưa gửi đáp án.` });
      saveState();
      renderOverlayStatus();
    }
    return { triedRadioIdx, plainSubmittedText, fillRes };
  }

  function describePlanAttempt(plan, info = null) {
    if (!plan || !plan.ok) return '';
    if (plan.action === 'radio') {
      const idx = plan.choiceIndex || 0;
      const letter = String.fromCharCode(65 + idx);
      const chTxt = info?.choices?.[idx]?.content || info?.choices?.[idx]?.text || '';
      return chTxt ? `Đáp án ${letter} (${chTxt.slice(0, 80)})` : `Đáp án ${letter}`;
    }
    if (plan.action === 'multi_radio') {
      const letters = (plan.choiceIndices || []).map((i) => String.fromCharCode(65 + i)).join(',');
      return `Chọn [${letters}]`;
    }
    if (plan.action === 'dropdown') return `Dropdown "${plan.optionText || ''}"`;
    if (plan.action === 'orderer') return `Thứ tự [${(plan.cardLetters || []).join('→')}]`;
    if (plan.action === 'categorizer') return `Phân loại [${(plan.values || []).join(',')}]`;
    if (plan.action === 'sorter') return `Sắp xếp [${(plan.targetOrder || []).join(' → ')}]`;
    if (plan.action === 'matcher') return `Ghép cặp [${(plan.rightOrder || []).join(' | ')}]`;
    if (plan.action === 'grapher') return `Đồ thị ${plan.plotType || ''} (${JSON.stringify(plan.center ? { center: plan.center, radius: plan.radius } : (plan.coords || []))})`;
    if (plan.action === 'label_image') return `Nhãn hình (${(plan.selections || []).map((s) => s.choiceText || s.choiceIndex).join(', ')})`;
    if (plan.action === 'multi_widget') {
      const parts = [];
      if (plan.grapher) parts.push(`Đồ thị ${plan.grapher.plotType || ''} (${JSON.stringify(plan.grapher.coords || [])})`);
      if (plan.inputs?.length) parts.push(`[${plan.inputs.join(', ')}]`);
      if (typeof plan.choiceIndex === 'number' && plan.choiceIndex >= 0) parts.push(`Radio ${String.fromCharCode(65 + plan.choiceIndex)}`);
      if (plan.radioGroups?.length) parts.push(`NhómRadio [${plan.radioGroups.map((i) => String.fromCharCode(65 + i)).join(',')}]`);
      if (plan.matcher?.rightOrder?.length) parts.push(`Ghép cặp [${plan.matcher.rightOrder.length}]`);
      return parts.join(' + ') || 'multi_widget';
    }
    return String(plan.plainNumeric || plan.latex || '').trim();
  }

  function getQuestionAttemptKey(info, slug) {
    if (isValidQuestionHash(info?.questionHash)) return info.questionHash;
    const snippet = String(info?.rawQuestionContent || info?.plainText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
    return `${slug || location.pathname}|${snippet}`;
  }

  function syncQuestionAttemptKey(info, slug) {
    const key = getQuestionAttemptKey(info, slug);
    if (key && questionAttemptState.key !== key) {
      questionAttemptState = { key, wrongCount: 0, triedAnswers: [], notedWithoutHint: false };
    }
    return questionAttemptState;
  }

  function buildCacheEntryFromHintResult(hintRes, info = null) {
    if (!hintRes || !hintRes.ok) return null;
    const isMultiQ =
      info?.widgetType === 'multi_widget' ||
      ((info?.inputCount || 0) >= 2 && Array.isArray(info?.choices) && info.choices.length >= 2);
    if (isMultiQ && hintRes.kind !== 'multi_widget') {
      // NEVER poison a multi_widget (3-4 inputs + radio) question with a radio-only or single-input cache entry!
      return null;
    }
    if (hintRes.kind === 'choice_content' && hintRes.content) {
      return { kind: 'choice_content', content: hintRes.content, unverified: hintRes.source !== 'dom-marked' };
    }
    if (hintRes.kind === 'multi_choice_contents' && Array.isArray(hintRes.contents) && hintRes.contents.length > 0) {
      return { kind: 'multi_choice_contents', contents: hintRes.contents, unverified: hintRes.source !== 'dom-marked' };
    }
    if (hintRes.kind === 'dropdown' && hintRes.optionText) {
      return { kind: 'dropdown', optionIndex: hintRes.optionIndex ?? 0, optionText: hintRes.optionText, unverified: true };
    }
    if (hintRes.kind === 'multi_widget' && Array.isArray(hintRes.inputs) && hintRes.inputs.length >= 2) {
      const choiceContents = Array.isArray(hintRes.choiceIndices) && Array.isArray(info?.choices)
        ? hintRes.choiceIndices.map((idx) => info.choices[idx]?.content || info.choices[idx]?.latex || '').filter(Boolean)
        : hintRes.choiceIndex >= 0 && Array.isArray(info?.choices) && info.choices[hintRes.choiceIndex]
          ? [info.choices[hintRes.choiceIndex].content || info.choices[hintRes.choiceIndex].latex || ''].filter(Boolean)
          : [];
      return {
        kind: 'multi_widget',
        inputs: hintRes.inputs,
        choiceIndex: hintRes.choiceIndex ?? -1,
        choiceIndices: Array.isArray(hintRes.choiceIndices) ? hintRes.choiceIndices : null,
        choiceContents,
        unverified: true
      };
    }
    if (hintRes.latex && !isPoisonedLearnedValue(hintRes.latex)) {
      const ks = window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(hintRes.latex) : [];
      return { kind: 'input', latex: hintRes.latex, keystrokes: ks, unverified: true };
    }
    return null;
  }

  async function bookmarkCurrentQuestionManually() {
    try {
      const info = await callPageBridge('inspect_question', {}, 3500);
      const hintRes = await callPageBridge('extract_hint_conclusion', {
        widgetType: info?.widgetType,
        choices: info?.choices || [],
        multipleSelect: Boolean(info?.multipleSelect),
        dropdownOptions: info?.dropdownOptions || [],
        inputCount: info?.inputCount || 1
      }, 3000);
      const slug = getCurrentExerciseSlug();
      const note = saveFailedQuestionNote({
        info,
        slug,
        wrongCount: questionAttemptState.wrongCount || 0,
        triedAnswers: questionAttemptState.triedAnswers || [],
        hintRes,
        cacheEntry: buildCacheEntryFromHintResult(hintRes),
        manualBookmark: true
      });
      kavPushLog('HINT', `📝 Đã lưu câu hỏi hiện tại vào Sổ tay Ghi chú: ${note.exerciseTitle}`);
      setStatus('📝 Đã lưu câu hiện tại vào Tab Sổ tay (📝 Note) để tự ôn lại!', 'Đã ghi chú');
      return note;
    } catch (err) {
      kavPushLog('ERR', `Không thể ghi chú câu hiện tại: ${err?.message || err}`);
      return null;
    }
  }

  /**
   * 5-Fail Safety Valve:
   * Khi một câu bị làm sai đạt ngưỡng (>= maxWrongBeforeHintSkip, mặc định 5 lần):
   *  1. Tự ấn Gợi ý ("Hiển thị các bước" / "Gợi ý") và mở hết mọi bước hướng dẫn cách làm
   *  2. Trích xuất toàn bộ các bước cách làm + đáp án chuẩn -> Tự lưu vào Sổ tay Câu sai (kavFailedNotes_v7)
   *  3. Nếu bật "Tự học từ gợi ý", nạp đáp án chuẩn vào bộ nhớ cho vòng sau; nếu tắt thì giữ nguyên để người dùng tự làm lại
   *  4. Tự ấn "Bỏ qua" / "Vẫn bỏ qua" -> "Câu hỏi tiếp theo" để tuyệt đối không bao giờ bị kẹt!
   */
  async function triggerAutoHintSaveNoteAndSkip(info, slug, attemptState) {
    const maxFails = Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5));
    currentSetMistakes++;
    setStatus(
      `🚨 Đã sai ${attemptState.wrongCount}/${maxFails} lần → Tự ấn Gợi ý, lưu Sổ tay cách làm & Bỏ qua!`,
      'Sai 5→Gợi ý'
    );
    kavPushLog(
      'HINT',
      `🚨 Chạm ngưỡng ${attemptState.wrongCount}/${maxFails} lần sai ở [${slug || info?.widgetType}] → Tự ấn Gợi ý, lưu Note & Bỏ qua!`
    );

    // Step 1: Open step-by-step hints ("Hiển thị các bước" OR footer "Gợi ý"/"Bỏ qua")
    const showStepsBtn = findShowStepsInWrongDialogButton();
    if (showStepsBtn) {
      kavPushLog('HINT', `👆 Bấm "${showStepsBtn.innerText.trim()}" để mở gợi ý từng bước`);
      await smartClick(showStepsBtn, { sendEnter: false });
      await sleep(700);
    } else {
      const footerSkipOrHint = findEnabledSkipOrHintButton();
      if (footerSkipOrHint) {
        kavPushLog('HINT', `👆 Bấm nút "${footerSkipOrHint.innerText.trim()}" để mở gợi ý / bỏ qua`);
        await smartClick(footerSkipOrHint, { sendEnter: false });
        await sleep(650);
        // Confirm skip/show-solution modal if shown
        for (let m = 0; m < 4 && state.isRunning; m++) {
          const dlg = findDialogConfirmButton();
          if (dlg) {
            await smartClick(dlg, { sendEnter: true });
            await sleep(500);
          } else {
            break;
          }
        }
      }
    }

    // Expand ALL remaining hint steps ("Xem thêm gợi ý (k/n)") so the full solution is captured!
    for (let stepGuard = 0; stepGuard < 10 && state.isRunning; stepGuard++) {
      const moreBtn = findMoreHintsStepButton();
      if (!moreBtn) break;
      kavPushLog('HINT', `👆 Mở bước gợi ý: "${moreBtn.innerText.trim()}"`);
      await smartClick(moreBtn, { sendEnter: false });
      await sleep(550);
    }

    // Step 2: Extract full hint steps + final answer
    const hintRes = await callPageBridge('extract_hint_conclusion', {
      widgetType: info?.widgetType,
      choices: info?.choices || [],
      multipleSelect: Boolean(info?.multipleSelect),
      dropdownOptions: info?.dropdownOptions || [],
      inputCount: info?.inputCount || 1
    });
    const cacheEntry = buildCacheEntryFromHintResult(hintRes, info);

    // Step 3: Save rich Wrong-Question Note so user can review solution steps or write personal notes & redo!
    const savedNote = saveFailedQuestionNote({
      info,
      slug,
      wrongCount: attemptState.wrongCount,
      triedAnswers: attemptState.triedAnswers,
      hintRes,
      cacheEntry
    });

    if (state.autoLearnFromHintAfter5Fails !== false && cacheEntry && info?.questionHash) {
      rememberLearnedAnswer(info.questionHash, cacheEntry);
      kavPushLog('HINT', `🧠 Đã lưu cách làm vào Sổ tay & nạp đáp án chuẩn (${savedNote.learnedAnswer || cacheEntry.kind}) cho vòng làm lại 100%!`);
    } else {
      skippedWithoutLearnInCurrentSet = true;
      kavPushLog('HINT', `📝 Đã ghi chú câu sai + cách làm vào Sổ tay (Tab 📝 Note) để bạn tự mở làm lại!`);
    }

    currentMathPreview =
      `📝 Sai ${attemptState.wrongCount} lần → Đã lưu Sổ tay & Bỏ qua!\n` +
      (savedNote.learnedAnswer ? `• Đáp án chuẩn: ${savedNote.learnedAnswer}\n` : '') +
      `• Mở tab [📝 Note] để xem cách làm & ghi chú làm lại.`;
    renderOverlayStatus();

    // Step 4: Click "Bỏ qua" / "Vẫn bỏ qua" -> "Câu hỏi tiếp theo" so we NEVER get stuck!
    let nextBtn = findNextOrSummaryButton();
    if (!nextBtn) {
      const skipBtn = findEnabledSkipOrHintButton();
      if (skipBtn) {
        await smartClick(skipBtn, { sendEnter: false });
        await sleep(500);
        for (let m = 0; m < 5 && state.isRunning; m++) {
          const dlg = findDialogConfirmButton();
          if (dlg) await smartClick(dlg, { sendEnter: true });
          nextBtn = findNextOrSummaryButton();
          if (nextBtn) break;
          await sleep(450);
        }
      }
    }

    // If KA kept the question editable after expanding hints (no Skip button), submit the extracted hint answer to unlock Next
    if (!nextBtn && hintRes && hintRes.ok) {
      const appliedObj = await applyHintResultToWidgets(hintRes, info);
      if (appliedObj.applied) {
        await sleep(450);
        nextBtn = await submitCheckAndAwaitNext(appliedObj.plainText);
      }
    }

    state.stats.skipped = (state.stats.skipped || 0) + 1;
    saveState();
    resetQuestionAttemptTracking();

    if (nextBtn) {
      await clickAndVerifyNextTransition(nextBtn);
      return true;
    }

    // Final poll for Next/Summary
    for (let i = 0; i < 6 && state.isRunning; i++) {
      const dlg = findDialogConfirmButton();
      if (dlg) await smartClick(dlg, { sendEnter: true });
      const nb = findNextOrSummaryButton();
      if (nb) {
        await clickAndVerifyNextTransition(nb);
        return true;
      }
      await sleep(450);
    }
    return true;
  }

  async function trySolveWithGemini(info, slug, reasonTag = 'fallback') {
    const apiKey = String(state.geminiApiKey || '').trim();
    if (!apiKey || state.geminiMode === 'off' || !window.KAVGeminiSolver) return null;

    const model = getEffectiveGeminiModel();
    setStatus(`🤖 Đang gọi Gemini (${model}) phân tích câu hỏi...`, 'Gemini AI...');
    kavPushLog('AI', `🤖 Gọi Gemini [${model}] (${reasonTag}) cho [${slug || info?.widgetType}]`);

    let imageBase64 = null;
    let imageMimeType = 'image/png';
    const rawStr = `${info?.rawQuestionContent || ''} ${info?.plainText || ''}`;
    const hasVisualMedia =
      (Array.isArray(info?.graphAlts) && info.graphAlts.length > 0) ||
      (Array.isArray(info?.vectorGraphs) && info.vectorGraphs.length > 0) ||
      (info?.questionImageCount || 0) > 0 ||
      Boolean(info?.labelImage) ||
      Boolean(info?.choices?.some((c) => c?.graphieHash || c?.imgSrc)) ||
      /!\[[^\]]*\]\([^)]+\)/i.test(info?.rawQuestionContent || '') ||
      /https?:\/\/[^"')\s]+\.(?:png|jpe?g|webp|svg)/i.test(info?.rawQuestionContent || '') ||
      /đồ thị|hình|đường tròn|biểu đồ|venn|bảng|tiệm cận|đường thẳng|mặt phẳng/i.test(rawStr);
    if (hasVisualMedia) {
      try {
        const snap = await callPageBridge('capture_question_image', {}, 3500);
        if (snap && snap.ok && snap.base64) {
          imageBase64 = snap.base64;
          imageMimeType = snap.mimeType || 'image/png';
          kavPushLog('AI', `🖼️ Đã chụp ${snap.imageCount || 1} đồ thị/hình ảnh gửi kèm cho Gemini Multimodal Vision`);
        }
      } catch (_) {}
    }

    const res = await window.KAVGeminiSolver.solveWithGemini(info, {
      apiKey,
      model,
      thinkingLevel: state.geminiThinkingLevel || 'low',
      slug,
      imageData: imageBase64 ? { base64: imageBase64, mimeType: imageMimeType } : null
    });

    if (res && res.ok) {
      kavPushLog('AI', `✅ Gemini [${model}] giải xong: action=${res.action} -> ${res.latex || res.optionText || (res.choiceIndices ? res.choiceIndices.join(',') : res.choiceIndex ?? '')}`);
      return res;
    }
    kavPushLog('ERR', `❌ Gemini [${model}] thất bại: ${res?.error || 'Không rõ lỗi'}`);
    return null;
  }

  function recordSolvedQuestionSuccess({ plan, pageKind, firstTry = true }) {
    state.stats.solved = (state.stats.solved || 0) + 1;
    if (firstTry) {
      state.stats.firstTrySolved = (state.stats.firstTrySolved || 0) + 1;
      state.stats.streak = (state.stats.streak || 0) + 1;
      if (state.stats.streak > (state.stats.bestStreak || 0)) {
        state.stats.bestStreak = state.stats.streak;
      }
    } else {
      state.stats.streak = 0;
    }
    if (plan?.fromGemini) {
      state.stats.geminiSolved = (state.stats.geminiSolved || 0) + 1;
      recordAnalyticsEvent({ kind: pageKind, metric: 'gemini' });
    }
    recordAnalyticsEvent({ kind: pageKind, metric: 'solved' });
    if (firstTry) recordAnalyticsEvent({ kind: pageKind, metric: 'firstTry' });
    saveState();
  }

  function buildCacheEntryFromPlan(plan, info) {
    if (!plan || !plan.ok) return null;
    if (plan.action === 'radio' && Array.isArray(info?.choices) && info.choices[plan.choiceIndex]) {
      const ch = info.choices[plan.choiceIndex];
      return { kind: 'choice_content', content: ch.content || ch.latex || ch.text };
    }
    if (plan.action === 'multi_radio' && Array.isArray(plan.choiceIndices) && Array.isArray(info?.choices)) {
      const contents = plan.choiceIndices
        .map((i) => info.choices[i]?.content || info.choices[i]?.latex || info.choices[i]?.text)
        .filter(Boolean);
      if (contents.length > 0) return { kind: 'multi_choice_contents', contents };
    }
    if (plan.action === 'dropdown' && plan.optionText) {
      return { kind: 'dropdown', optionIndex: plan.optionIndex ?? 0, optionText: plan.optionText };
    }
    if (plan.action === 'orderer' && (Array.isArray(plan.cardTexts) || Array.isArray(plan.cardLetters))) {
      return { kind: 'orderer', cardTexts: plan.cardTexts || [], cardLetters: plan.cardLetters || [] };
    }
    if (plan.action === 'grapher' && Array.isArray(plan.coords) && plan.coords.length > 0) {
      return {
        kind: 'grapher',
        plotType: plan.plotType || 'logarithm',
        coords: plan.coords,
        asymptote: Array.isArray(plan.asymptote) ? plan.asymptote : []
      };
    }
    if (plan.action === 'multi_widget') {
      const choiceContents = Array.isArray(plan.choiceIndices) && Array.isArray(info?.choices)
        ? plan.choiceIndices.map((i) => info.choices[i]?.content || info.choices[i]?.latex || info.choices[i]?.text).filter(Boolean)
        : plan.choiceIndex >= 0 && Array.isArray(info?.choices) && info.choices[plan.choiceIndex]
          ? [info.choices[plan.choiceIndex].content || info.choices[plan.choiceIndex].latex || info.choices[plan.choiceIndex].text].filter(Boolean)
          : [];
      return {
        kind: 'multi_widget',
        inputs: Array.isArray(plan.inputs) ? plan.inputs : [],
        expressions: Array.isArray(plan.expressions) ? plan.expressions : null,
        dropdowns: Array.isArray(plan.dropdowns) ? plan.dropdowns : null,
        choiceIndex: plan.choiceIndex ?? -1,
        choiceIndices: Array.isArray(plan.choiceIndices) ? plan.choiceIndices : null,
        choiceContents
      };
    }
    if (plan.action === 'input' && plan.latex) {
      return { kind: 'input', latex: plan.latex, keystrokes: plan.keystrokes || [] };
    }
    return null;
  }

  // =========================================================================
  // 8. Main Automation Cycle (Videos + Articles + Exercises + Quizzes + Unit Tests)
  // =========================================================================
  async function runSingleCycle() {
    if (!state.isRunning || isBusy) return;
    isBusy = true;
    let madeForwardProgress = false;

    try {
      applyDesktopModeAndResponsiveScale();
      if (checkAndHandleTargetDurationReached()) return;
      syncSetTrackingWithLocation();

      // A-1. Auto-Login / Switch Account Flow (works across /logout -> /login -> return URL!)
      const onLoginPage = /\/login\b/i.test(location.pathname);
      const hasSavedCreds = Boolean(String(state.kavAccountUser || '').trim() && String(state.kavAccountPass || ''));
      if (onLoginPage) {
        if ((state.pendingAutoLogin || state.autoLoginEnabled) && hasSavedCreds) {
          if (loginPageAttemptCount < 2 && Date.now() - lastLoginAttemptTs >= 4500) {
            await performKavAutoLogin({ forceNavigate: false });
          } else if (loginPageAttemptCount >= 2) {
            setStatus('⚠️ Đã thử tự đăng nhập 2 lần — kiểm tra lại mật khẩu hoặc CAPTCHA rồi bấm 🔑 Đăng nhập.', 'Đợi Login');
          }
        } else {
          setStatus('🔑 Đang ở trang Đăng nhập KAV — nhập tài khoản trong khung KAV hoặc đăng nhập tay.', 'Đăng nhập');
        }
        return;
      }

      if (state.pendingAutoLogin && activeAccount.isLoggedIn) {
        const retUrl = state.returnUrlAfterLogin || TARGET_EXERCISE_URL;
        state.pendingAutoLogin = false;
        state.returnUrlAfterLogin = '';
        loginPageAttemptCount = 0;
        saveState();
        kavPushLog('DOM', `✅ Đăng nhập KAV thành công [${activeAccount.label}] — Quét lại tiến độ riêng của tài khoản mới!`);
        await triggerExhaustiveScan(true, { resetBeforeScan: true });
        if (retUrl && retUrl !== location.href && !/\/(login|logout)\b/i.test(retUrl)) {
          location.assign(retUrl);
          return;
        }
      }

      if (!onLoginPage && activeAccount.key && !activeAccount.isLoggedIn && state.autoLoginEnabled && hasSavedCreds) {
        state.pendingAutoLogin = true;
        state.returnUrlAfterLogin = /\/logout\b/i.test(location.pathname) ? TARGET_EXERCISE_URL : location.href;
        saveState();
        kavPushLog('DOM', `🔑 Phát hiện chưa đăng nhập KAV -> tự chuyển sang trang /login để đăng nhập "${state.kavAccountUser}"!`);
        location.assign('https://vi.khanacademy.org/login');
        return;
      }

      const nowMs = Date.now();
      if (state.alwaysOpenSidebar !== false && nowMs - lastSidebarEnsureSentMs > 4000) {
        lastSidebarEnsureSentMs = nowMs;
        callPageBridge('ensure_sidebar', {}, 2500).catch(() => {});
      }
      if (nowMs - lastSidebarProgressReadMs > 6000) {
        lastSidebarProgressReadMs = nowMs;
        callPageBridge('read_sidebar_progress', {}, 2500)
          .then((sb) => {
            if (sb?.account) {
              syncActiveAccount(sb.account, { triggerScanOnSwitch: true });
            }
            if (sb?.progressBySlug || sb?.courseMastery) {
              mergeProgressMap(sb.progressBySlug, sb.courseMastery);
              renderOverlayStatus();
            }
          })
          .catch(() => {});
      }

      const pageKind = getCurrentPageKind();
      const currentSlug = getCurrentExerciseSlug();

      // A0. Auto Time-Farm Mode: ALWAYS lock & loop the original antiderivative exercise (intro-to-integration)
      if (isTimeFarmMode()) {
        if (pageKind !== 'e' || currentSlug !== 'intro-to-integration') {
          idleWithoutButtonsCount = 0;
          setStatus('⏱️ Chế độ Auto Cày Thời Gian — Đang mở bài Nguyên hàm gốc (intro-to-integration)...', 'Mở Nguyên hàm...');
          kavPushLog('DOM', '⏱️ Auto Cày Thời Gian -> Chuyển về bài Nguyên hàm gốc (intro-to-integration)');
          await navigateInPageToItem({
            url: TARGET_EXERCISE_URL,
            slug: 'intro-to-integration',
            title: 'Quy tắc tính nguyên hàm của hàm số lũy thừa'
          });
          return;
        }
      }

      // A. Video Auto-Watch Mode or currently on a /v/ video page!
      if (state.mode === 'video_auto_100' && pageKind !== 'v') {
        const videoScope =
          state.playlistScope &&
          (state.playlistScope === 'current_grade_videos' ||
            state.playlistScope === 'videos_all_6_12' ||
            state.playlistScope === 'videos_toan12' ||
            state.playlistScope.startsWith('videos_lop_'))
            ? state.playlistScope
            : 'current_grade_videos';
        const picked = pickNextItemInPlaylist(videoScope, '', state.skipMasteredItems !== false);
        if (picked && picked.item) {
          setStatus(`🎬 Đang mở video (${picked.index + 1}/${picked.total}): ${picked.item.title}`, 'Mở video...');
          kavPushLog('DOM', `🎬 Mở video trong lộ trình [${videoScope}]: ${picked.item.title}`);
          await navigateInPageToItem(picked.item);
          return;
        }
      }
      if (pageKind === 'v') {
        idleWithoutButtonsCount = 0;
        await handleVideoItemCycle();
        return;
      }

      // B. Article Auto-Read Mode or currently on an /a/ article page!
      if (state.mode === 'article_auto_100' && pageKind !== 'a') {
        const artScope = getDefaultArticleScope();
        const pickedArt = pickNextItemInPlaylist(artScope, '', state.skipMasteredItems !== false);
        if (pickedArt && pickedArt.item) {
          setStatus(`📖 Đang mở bài ôn tập (${pickedArt.index + 1}/${pickedArt.total}): ${pickedArt.item.title}`, 'Mở ôn tập...');
          kavPushLog('ART', `📖 Mở bài ôn tập trong lộ trình [${artScope}]: ${pickedArt.item.title}`);
          await navigateInPageToItem(pickedArt.item);
          return;
        }
      }
      if (pageKind === 'a') {
        idleWithoutButtonsCount = 0;
        await handleArticleItemCycle();
        madeForwardProgress = true;
        return;
      }

      // C. Overview / Unit page: click directly into first UNFINISHED item in scope!
      if (pageKind === 'overview' && state.playlistScope !== 'single_current') {
        const picked = pickNextItemInPlaylist(state.playlistScope, '', state.skipMasteredItems !== false);
        if (picked && picked.allCompleted) {
          setStatus(`👑 Toàn bộ ${picked.total} mục trong lộ trình đã đạt 100% KAV!`, '100% Xong!');
          toggleRunning(false);
          return;
        }
        if (picked && picked.item) {
          const modeLabel = picked.resolvedScope === 'mastery_leapfrog_toan12' ? '⚡ Nhảy cóc' : '👆 Đang mở bài';
          setStatus(`${modeLabel} (${picked.index + 1}/${picked.total}): ${picked.item.title}`, 'Mở bài...');
          await navigateInPageToItem(picked.item);
          return;
        }
      }

      // C1b. Out-of-Scope Auto-Redirect (v8.0):
      // If user chose Full Toán 12 (Sequential or Leapfrog) / Chapter / 25 Exercises while sitting on an item
      // OUTSIDE that playlist (e.g., stuck on Course Challenge, or on a regular /e/ exercise while in Leapfrog mode!),
      // jump immediately to the FIRST unfinished item in the chosen route!
      const resolvedCurScope = getEffectiveMasteryScope(state.playlistScope);
      const isStructuredRoute =
        [
          'mastery_full_toan12', 'mastery_leapfrog_toan12', 'full_toan12', 'chapter_1', 'chapter_3', 'chapter_4',
          'mastery_full_toan11', 'mastery_leapfrog_toan11', 'full_toan11',
          'mastery_full_toan10', 'mastery_leapfrog_toan10', 'full_toan10'
        ].includes(resolvedCurScope) || /^t1[01]_chapter_\d+$/.test(resolvedCurScope);
      if (
        !isTimeFarmMode() &&
        !activeWorkerTask &&
        isStructuredRoute &&
        (pageKind === 'e' || pageKind === 'quiz' || pageKind === 'test') &&
        questionsCompletedInCurrentSet === 0 &&
        currentSlug &&
        currentSlug !== manualJumpSlug &&
        !isSummaryScreenVisible()
      ) {
        const activeList = window.KAVCurriculum?.getPlaylistForScope(resolvedCurScope, location.href) || [];
        const inPlaylist = window.KAVCurriculum?.findExerciseIndexByUrl(activeList, location.href) !== -1;
        if (!inPlaylist && activeList.length > 0) {
          const picked = pickNextItemInPlaylist(resolvedCurScope, '', state.skipMasteredItems !== false);
          if (picked && picked.allCompleted) {
            setStatus(`👑 Toàn bộ ${picked.total} mục trong lộ trình đã đạt 100% KAV!`, '100% Xong!');
            toggleRunning(false);
            return;
          }
          if (picked && picked.item) {
            const tag = isLeapfrogScope(resolvedCurScope) ? '⚡ Nhảy cóc → Vào thẳng' : '🎯 Về đúng lộ trình → Mở';
            kavPushLog('DOM', `${tag} (${picked.index + 1}/${picked.total}): ${picked.item.title} (rời khỏi [${currentSlug}] ngoài lộ trình)`);
            setStatus(`${tag} (${picked.index + 1}/${picked.total}): ${picked.item.title}`, 'Đúng lộ trình');
            await navigateInPageToItem(picked.item);
            return;
          }
        }
      }

      // C2. Auto-Skip Already-100% Mastered Items in Multi-Item Playlists (reads real KAV sidebar/GQL %)
      // Never skip in Auto Time-Farm mode (loops intro-to-integration forever even at 100%).
      if (
        !isTimeFarmMode() &&
        (pageKind === 'e' || pageKind === 'quiz' || pageKind === 'test') &&
        state.playlistScope !== 'single_current' &&
        state.skipMasteredItems !== false &&
        questionsCompletedInCurrentSet === 0 &&
        currentSlug &&
        currentSlug !== manualJumpSlug &&
        !isSummaryScreenVisible()
      ) {
        const curMeta = window.KAVCurriculum?.getCurrentExerciseMeta(resolvedCurScope, location.href);
        const curCandidate = curMeta?.item || { slug: currentSlug, kind: pageKind, chapter: 0 };
        if (isItemDoneForScope(curCandidate, resolvedCurScope)) {
          const curProg = getItemProgress(currentSlug);
          kavPushLog('DOM', `⏭️ [${currentSlug}] đã đạt ${curProg.pct || 100}% (${curProg.label}) trên KAV -> Tự nhảy sang bài chưa xong!`);
          setStatus(`⏭️ Mục này đã hoàn thành trên KAV — Chuyển mục kế tiếp...`, 'Bỏ qua 100%');
          await sleep(isTurboMode() ? 50 : 700);
          if (await hopToNextItemInPlaylist(false)) return;
        }
      }

      // D. Dialog confirmations ("Vẫn bỏ qua" / "Tiếp tục cố gắng nào")
      const dlgBtn = findDialogConfirmButton();
      if (dlgBtn && !findShowStepsInWrongDialogButton()) {
        idleWithoutButtonsCount = 0;
        await smartClick(dlgBtn, { sendEnter: true });
        await sleep(isTurboMode() ? 70 : 750);
        madeForwardProgress = true;
        return;
      }

      // E. PRIORITY #1: "Câu hỏi tiếp theo" / "Hiển thị tóm tắt"
      const nextBtn = findNextOrSummaryButton();
      if (nextBtn) {
        idleWithoutButtonsCount = 0;
        madeForwardProgress = Boolean(await clickAndVerifyNextTransition(nextBtn));
        return;
      }

      // F. Summary Screen ("Đã hoàn thành...") — ONLY after >= 1 played question or explicit heading/badge
      if (isSummaryScreenVisible() && !findCheckButton(false)) {
        idleWithoutButtonsCount = 0;
        const redoBtn = findSummaryRedoButton() || findDoneSummaryButton();
        const hadPlayed = questionsCompletedInCurrentSet >= 1;
        await handleSummaryOrRedo(redoBtn);
        if (hadPlayed) madeForwardProgress = true;
        return;
      }

      // G. Intro Splash ("Bạn đã sẵn sàng luyện tập?" -> "Hãy cùng bắt đầu nào!" on /e/, /quiz/, /test/)
      const startBtn = findIntroStartButton();
      if (startBtn && !findCheckButton(false) && !hasEditableQuestionWidget()) {
        idleWithoutButtonsCount = 0;
        resetCurrentSetTracking();
        const turboStart = isTurboMode();
        const isFastStart = parseNonNegSec(state.maxThinkSec, 1) <= 1;
        if (!turboStart) {
          const ok = await waitWithThinkingSimulation(
            isFastStart ? randomBetween(200, 420) : randomBetween(800, 1500),
            `🚀 Đang bấm "${startBtn.innerText.trim()}" để bắt đầu làm bài`,
            'Bắt đầu',
            false
          );
          if (!ok) return;
        }

        const freshBtn = findIntroStartButton() || startBtn;
        resetCurrentSetTracking();
        await smartClick(freshBtn, { sendEnter: true });
        await sleep(turboStart ? 70 : isFastStart ? 350 : 800);
        const stillSplash = findIntroStartButton();
        if (stillSplash && !findCheckButton(false)) {
          await smartClick(stillSplash, { sendEnter: true, forceBridge: true });
          await sleep(turboStart ? 70 : isFastStart ? 350 : 700);
        }
        if (!findIntroStartButton()) madeForwardProgress = true;
        return;
      }

      // H. Active Problem (/e/, /quiz/, /test/)
      const anyCheckBtn = findCheckButton(false);
      const enabledSkipBtn = findEnabledSkipOrHintButton();

      if ((anyCheckBtn || enabledSkipBtn) && hasEditableQuestionWidget()) {
        idleWithoutButtonsCount = 0;
        const turbo = isTurboMode();

        let info = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          info = await callPageBridge('inspect_question');
          if (info && (info.rawQuestionContent || (info.candidates && info.candidates.length > 0))) break;
          await sleep(turbo ? 45 : 250);
        }

        const slug = getCurrentExerciseSlug();
        const attemptState = syncQuestionAttemptKey(info, slug);
        const maxFails = Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5));

        // Optional 5-Fail Safety Valve (STRICTLY OPT-IN — OFF by default so Gợi ý is NEVER touched!)
        if (state.autoHintSkipAfter5Fails === true && attemptState.wrongCount >= maxFails) {
          await triggerAutoHintSaveNoteAndSkip(info, slug, attemptState);
          return;
        }

        const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta(getEffectiveMasteryScope(state.playlistScope), location.href);
        const exBadge = isTimeFarmMode()
          ? '[⏱️ Cày TG] '
          : exMeta && state.playlistScope !== 'single_current'
            ? `[${getEffectiveMasteryScope(state.playlistScope) === 'mastery_leapfrog_toan12' ? '⚡ ' : ''}${exMeta.index + 1}/${exMeta.total}] `
            : '';

        if (state.mode === 'skip_only') {
          currentMathPreview = `${exBadge}Chế độ: Chỉ Bỏ qua → Tiếp theo`;
          renderOverlayStatus();
          if (!turbo) {
            const minMs = parseNonNegSec(state.minThinkSec, 5) * 1000;
            const maxMs = Math.max(minMs, parseNonNegSec(state.maxThinkSec, 15) * 1000);
            const ok = await waitWithThinkingSimulation(randomBetween(minMs, maxMs), '⏳ Đang chờ suy nghĩ', 'Chờ', false);
            if (!ok) return;
          }
          await learnViaHintsAndCompleteQuestion(info);
          return;
        }

        // Layer 1: Learned Cache -> Layer 2: 100% Toán 12 Local Solver (+ Optional Gemini API)
        let plan = null;
        const hasValidHash = isValidQuestionHash(info?.questionHash);
        const isMultiWidgetQ =
          info?.widgetType === 'multi_widget' ||
          ((info?.inputCount || 0) >= 2 && Array.isArray(info?.choices) && info.choices.length >= 2);
        const cached = hasValidHash ? learnedCache[info.questionHash] : null;
        if (cached && isUsableLearnedEntry(cached)) {
          if (isMultiWidgetQ && cached.kind !== 'multi_widget') {
            // Auto-purge stale/poisoned radio-only cache entries on multi-widget (inputs + radio) questions!
            forgetLearnedAnswer(info.questionHash);
          } else if (cached.kind === 'choice_content' && Array.isArray(info?.choices)) {
            if (info?.widgetType !== 'radio' && (info?.inputCount || 0) >= 1) {
              forgetLearnedAnswer(info.questionHash);
            } else {
              const cIdx = info.choices.findIndex(
                (c) => c.content === cached.content || c.latex === cached.content || c.text === cached.content
              );
              if (cIdx !== -1) {
                plan = {
                  ok: true,
                  fromLearnedCache: true,
                  action: 'radio',
                  choiceIndex: cIdx,
                  steps: [`Bộ nhớ chuẩn: Chọn ngay đáp án ${String.fromCharCode(65 + cIdx)}`]
                };
              }
            }
          } else if (cached.kind === 'multi_choice_contents' && Array.isArray(info?.choices)) {
            const idxs = [];
            for (const want of cached.contents || []) {
              const ci = info.choices.findIndex((c) => c.content === want || c.latex === want || c.text === want);
              if (ci !== -1 && !idxs.includes(ci)) idxs.push(ci);
            }
            if (idxs.length > 0) {
              plan = {
                ok: true,
                fromLearnedCache: true,
                action: 'multi_radio',
                choiceIndices: idxs,
                steps: [`Bộ nhớ chuẩn: Chọn ngay ${idxs.length} đáp án`]
              };
            }
          } else if (cached.kind === 'dropdown' && cached.optionText) {
            plan = {
              ok: true,
              fromLearnedCache: true,
              action: 'dropdown',
              optionIndex: cached.optionIndex ?? 0,
              optionText: cached.optionText,
              steps: [`Bộ nhớ chuẩn: Chọn dropdown "${cached.optionText}"`]
            };
          } else if (cached.kind === 'orderer' && (Array.isArray(cached.cardTexts) || Array.isArray(cached.cardLetters))) {
            plan = {
              ok: true,
              fromLearnedCache: true,
              action: 'orderer',
              cardTexts: cached.cardTexts || [],
              cardLetters: cached.cardLetters || [],
              steps: [`Bộ nhớ chuẩn: Xếp thẻ [${(cached.cardLetters || []).join(' → ')}]`]
            };
          } else if (cached.kind === 'grapher' && Array.isArray(cached.coords)) {
            plan = {
              ok: true,
              fromLearnedCache: true,
              action: 'grapher',
              plotType: cached.plotType || 'logarithm',
              coords: cached.coords,
              asymptote: cached.asymptote || [],
              steps: [`Bộ nhớ chuẩn: Vẽ đồ thị ${cached.plotType || ''}`]
            };
          } else if (cached.kind === 'multi_widget' && (Array.isArray(cached.inputs) || Array.isArray(cached.dropdowns) || Array.isArray(cached.expressions))) {
            let resolvedIndices = Array.isArray(cached.choiceIndices) ? cached.choiceIndices : null;
            let resolvedIndex = cached.choiceIndex ?? -1;
            if (Array.isArray(cached.choiceContents) && cached.choiceContents.length > 0 && Array.isArray(info?.choices)) {
              const matched = [];
              for (const want of cached.choiceContents) {
                const ci = info.choices.findIndex((c) => c.content === want || c.latex === want || c.text === want);
                if (ci !== -1 && !matched.includes(ci)) matched.push(ci);
              }
              if (matched.length > 0) {
                resolvedIndices = matched;
                resolvedIndex = matched[0];
              }
            }
            const cachedBoxCount = (cached.inputs?.length || 0) + (cached.expressions?.length || 0) + (cached.dropdowns?.length || 0);
            if (!isMultiWidgetQ || cachedBoxCount >= Math.min(2, info?.inputCount || 2)) {
              plan = {
                ok: true,
                fromLearnedCache: true,
                action: 'multi_widget',
                inputs: cached.inputs || [],
                expressions: cached.expressions || null,
                dropdowns: cached.dropdowns || null,
                choiceIndex: resolvedIndex,
                choiceIndices: resolvedIndices,
                steps: [`Bộ nhớ chuẩn: Điền đầy đủ các ô & chọn kết luận`]
              };
            }
          } else if (cached.kind === 'input' && cached.latex) {
            if (info?.widgetType === 'radio' || (info?.inputCount || 0) === 0 || isPoisonedInputLatex(cached.latex)) {
              forgetLearnedAnswer(info.questionHash);
            } else {
              const ks =
                Array.isArray(cached.keystrokes) && cached.keystrokes.length > 0
                  ? cached.keystrokes
                  : window.KAVSolver?.latexToKeystrokes
                    ? window.KAVSolver.latexToKeystrokes(cached.latex)
                    : [];
              plan = {
                ok: true,
                fromLearnedCache: true,
                action: 'input',
                latex: cached.latex,
                plainNumeric: cached.latex,
                keystrokes: ks,
                steps: [`Bộ nhớ chuẩn: Điền ngay đáp án ${cached.latex}`]
              };
            }
          }
        }

        const hasGeminiKey = Boolean(String(state.geminiApiKey || '').trim()) && state.geminiMode !== 'off';
        if (!plan && state.geminiMode === 'primary' && hasGeminiKey) {
          plan = await trySolveWithGemini(info, slug, 'primary');
        }
        if (!plan && window.KAVSolver) {
          plan = window.KAVSolver.solveFullQuestion(info || {}, slug);
        }
        if ((!plan || !plan.ok) && hasGeminiKey && state.geminiMode !== 'primary') {
          plan = await trySolveWithGemini(info, slug, 'fallback');
        }

        const attemptBadge = attemptState.wrongCount > 0 ? `[Thử lại ${attemptState.wrongCount + 1}/${maxFails}] ` : '';
        if (plan && plan.ok) {
          const stepLines = Array.isArray(plan.steps) ? plan.steps.join('\n• ') : plan.latex || '';
          const tagIcon = plan.fromGemini ? '🤖' : '📝';
          currentMathPreview = `${exBadge}${attemptBadge}${tagIcon} Giải trực tiếp (0 Gợi ý):\n• ${stepLines}`;
          kavPushLog(
            plan.fromGemini ? 'AI' : 'SOLVE',
            `✅ Giải trực tiếp [${slug || info?.widgetType}]${attemptState.wrongCount > 0 ? ` (lần ${attemptState.wrongCount + 1}/${maxFails})` : ''}: action=${plan.action} -> ${plan.latex || plan.optionText || (plan.choiceIndices ? plan.choiceIndices.join(',') : plan.choiceIndex ?? '')}`
          );
        } else if (state.neverUseHints !== false) {
          currentMathPreview = `${exBadge}${attemptBadge}🛡️ Chế độ 100% KHÔNG DÙNG GỢI Ý: chưa khớp công thức${state.autoHintSkipAfter5Fails === true ? ` (sai ${attemptState.wrongCount}/${maxFails} sẽ tự Gợi ý, lưu Note & Bỏ qua)` : ' (tuyệt đối không chạm nút Gợi ý)'}`;
          kavPushLog('SOLVE', `🛡️ [${slug}] (${info?.widgetType}) chưa có lời giải trực tiếp (sai ${attemptState.wrongCount}/${maxFails})`);
        } else {
          currentMathPreview = `${exBadge}💡 Tự mở gợi ý từng bước học đáp án & làm lại đạt 100%`;
          kavPushLog('SOLVE', `💡 Câu [${slug}] (${info?.widgetType}) chuyển sang học Gợi ý (do đã tắt bảo vệ Không Gợi Ý)`);
        }
        renderOverlayStatus();

        const minMs = parseNonNegSec(state.minThinkSec, 5) * 1000;
        const maxMs = Math.max(minMs, parseNonNegSec(state.maxThinkSec, 15) * 1000);
        const waitMs = turbo
          ? 0
          : attemptState.wrongCount >= 1
            ? Math.min(maxMs, randomBetween(250, 650))
            : randomBetween(minMs, maxMs);
        if (waitMs > 0) {
          const stillRunning = await waitWithThinkingSimulation(
            waitMs,
            plan?.ok ? '🧠 Đang giải chi tiết (0 Gợi ý)' : '🧠 Đang phân tích câu hỏi',
            'Giải',
            Boolean(plan?.ok && plan.action === 'input')
          );
          if (!stillRunning) return;
        } else if (checkAndHandleTargetDurationReached()) {
          return;
        }

        const manualNext = findNextOrSummaryButton();
        if (manualNext) {
          resetQuestionAttemptTracking();
          await clickAndVerifyNextTransition(manualNext);
          return;
        }

        const recordWrongAttempt = (failedPlan, noteLabel = '') => {
          attemptState.wrongCount++;
          const desc = noteLabel || describePlanAttempt(failedPlan, info);
          if (desc && !attemptState.triedAnswers.includes(desc)) {
            attemptState.triedAnswers.push(desc);
          }
          if (!Array.isArray(attemptState.attemptsLog)) attemptState.attemptsLog = [];
          attemptState.attemptsLog.push({
            attempt: attemptState.wrongCount,
            chosen: desc || '(Không có đáp án)',
            chosenRaw: (failedPlan?.plainNumeric || failedPlan?.latex) ?? failedPlan?.choiceIndex ?? failedPlan?.choiceIndices ?? failedPlan?.inputs ?? null,
            action: failedPlan?.action || 'none',
            solverSource: failedPlan?.fromGemini
              ? 'gemini'
              : failedPlan?.fromLearnedCache
                ? 'cache'
                : failedPlan?.ok
                  ? 'local_solver'
                  : 'unmatched',
            solverSteps: Array.isArray(failedPlan?.steps) ? failedPlan.steps.slice(0, 8) : [],
            ts: new Date().toISOString()
          });
          currentSetMistakes++;
          state.stats.streak = 0;
          recordErrorAnalytic({ slug, widgetType: info?.widgetType || 'unknown' });
          // Save FULL detailed note IMMEDIATELY on the VERY FIRST wrong attempt (and update on every subsequent attempt!)
          attemptState.notedWithoutHint = true;
          saveFailedQuestionNote({
            info,
            slug,
            wrongCount: attemptState.wrongCount,
            triedAnswers: attemptState.triedAnswers,
            attemptsLog: attemptState.attemptsLog,
            hintRes: null
          });
          kavPushLog(
            'SOLVE',
            `⚠️ Sai lần ${attemptState.wrongCount}/${maxFails} ở [${slug || info?.widgetType}]${desc ? ` (đã thử: ${desc})` : ''} → 📝 Đã tự lưu chi tiết vào Tab Note!`
          );
        };

        const markNoteResolvedAfterRetry = (winningPlan) => {
          if (attemptState.wrongCount >= 1) {
            saveFailedQuestionNote({
              info,
              slug,
              wrongCount: attemptState.wrongCount,
              triedAnswers: attemptState.triedAnswers,
              attemptsLog: attemptState.attemptsLog || [],
              resolvedAfterRetry: true,
              finalCorrectAnswer: describePlanAttempt(winningPlan, info)
            });
          }
        };

        // Execute Computed Solution
        let triedRadioIdx = -1;
        if (plan && plan.ok) {
          const execRes = await executeSolvePlanOnWidgets(plan, info, {
            forceDirectLatex: attemptState.wrongCount >= 1
          });
          triedRadioIdx = execRes.triedRadioIdx;

          await sleep(turbo ? 20 : maxMs <= 1500 ? randomBetween(180, 320) : randomBetween(450, 820));
          if (!state.isRunning) return;

          const appearedNext = await submitCheckAndAwaitNext(execRes.plainSubmittedText);
          if (appearedNext) {
            const wasFirstTry = attemptState.wrongCount === 0;
            if (!wasFirstTry) markNoteResolvedAfterRetry(plan);
            resetQuestionAttemptTracking();
            recordSolvedQuestionSuccess({ plan, pageKind, firstTry: wasFirstTry });
            const cEntry = buildCacheEntryFromPlan(plan, info);
            if (cEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, cEntry);
            setStatus(
              wasFirstTry
                ? turbo ? '⚡ Đúng 100%! Sang câu tiếp ngay...' : '🎉 Chính xác 100% ngay lần đầu (0 Gợi ý)! Sang câu tiếp...'
                : '✅ Đã sửa đúng chuẩn (0 Gợi ý)! Sang câu tiếp...',
              turbo ? '⚡ Đúng!' : 'Đúng 100%!'
            );
            renderOverlayStatus();
            madeForwardProgress = Boolean(await clickAndVerifyNextTransition(appearedNext));
            return;
          }

          // Rejected by KAV -> increment per-question wrong counter!
          if (plan.fromLearnedCache && info?.questionHash) {
            forgetLearnedAnswer(info.questionHash);
          }
          recordWrongAttempt(plan);

          // Recovery 1: If cached answer was rejected, purge cache and run fresh local KAVSolver
          if (plan.fromLearnedCache && info?.questionHash && attemptState.wrongCount < maxFails) {
            forgetLearnedAnswer(info.questionHash);
            if (window.KAVSolver) {
              const freshPlan = window.KAVSolver.solveFullQuestion(info || {}, slug);
              if (freshPlan && freshPlan.ok) {
                const retryExec = await executeSolvePlanOnWidgets(freshPlan, info, { forceDirectLatex: true });
                if (!state.isRunning) return;
                await sleep(turbo ? 40 : 450);
                const retryNext = await submitCheckAndAwaitNext(retryExec.plainSubmittedText);
                if (retryNext) {
                  resetQuestionAttemptTracking();
                  recordSolvedQuestionSuccess({ plan: freshPlan, pageKind, firstTry: false });
                  const fEntry = buildCacheEntryFromPlan(freshPlan, info);
                  if (fEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, fEntry);
                  await clickAndVerifyNextTransition(retryNext);
                  return;
                }
                recordWrongAttempt(freshPlan);
              }
            }
          }

          // Recovery 2: If MathQuill readback mismatch happened on expression widget, force direct LaTeX AST injection!
          if (
            plan.action === 'input' &&
            info?.widgetType === 'expression' &&
            execRes.fillRes &&
            execRes.fillRes.verified === false &&
            attemptState.wrongCount < maxFails
          ) {
            kavPushLog('DOM', '🔧 Thử điền lại bằng LaTeX AST trực tiếp (forceDirectLatex) do MathQuill readback lệch...');
            const repairExec = await executeSolvePlanOnWidgets(plan, info, { forceDirectLatex: true });
            await sleep(turbo ? 40 : 450);
            const repairNext = await submitCheckAndAwaitNext(repairExec.plainSubmittedText);
            if (repairNext) {
              resetQuestionAttemptTracking();
              recordSolvedQuestionSuccess({ plan, pageKind, firstTry: false });
              const cEntry = buildCacheEntryFromPlan(plan, info);
              if (cEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, cEntry);
              setStatus('✅ Đã sửa định dạng MathQuill & đúng chuẩn! Sang câu tiếp...', 'Đã sửa chuẩn!');
              renderOverlayStatus();
              await clickAndVerifyNextTransition(repairNext);
              return;
            }
            recordWrongAttempt(plan, `${describePlanAttempt(plan)} [AST]`);
          }

          // Recovery 3: Numeric format alternate (e.g., 1/3 <-> 0.33 or 0.75 <-> 3/4) when KAV expects decimal/fraction
          if (
            plan.action === 'input' &&
            info?.widgetType === 'numeric' &&
            attemptState.wrongCount < maxFails
          ) {
            const altVal = buildAlternateNumericValue(execRes.plainSubmittedText || plan.plainNumeric || plan.latex);
            if (altVal && !attemptState.triedAnswers.includes(altVal)) {
              kavPushLog('SOLVE', `🔄 Thử định dạng số tương đương cho ô số: "${altVal}"`);
              const altPlan = {
                ...plan,
                latex: altVal,
                plainNumeric: altVal,
                keystrokes: window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(altVal) : []
              };
              const altExec = await executeSolvePlanOnWidgets(altPlan, info, { forceDirectLatex: true });
              await sleep(turbo ? 40 : 450);
              const altNext = await submitCheckAndAwaitNext(altExec.plainSubmittedText);
              if (altNext) {
                resetQuestionAttemptTracking();
                recordSolvedQuestionSuccess({ plan: altPlan, pageKind, firstTry: false });
                const aEntry = buildCacheEntryFromPlan(altPlan, info);
                if (aEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, aEntry);
                setStatus(`✅ Khớp định dạng số (${altVal})! Sang câu tiếp...`, 'Đúng chuẩn!');
                renderOverlayStatus();
                await clickAndVerifyNextTransition(altNext);
                return;
              }
              recordWrongAttempt(altPlan, altVal);
            }
          }

          // Recovery 4: If local solver failed KAV check and user configured Gemini API Key, call Gemini!
          if (!plan.fromGemini && hasGeminiKey && attemptState.wrongCount < maxFails) {
            const gemPlan = await trySolveWithGemini(info, slug, 'retry-after-reject');
            if (gemPlan && gemPlan.ok) {
              const gemExec = await executeSolvePlanOnWidgets(gemPlan, info, { forceDirectLatex: true });
              if (!state.isRunning) return;
              await sleep(turbo ? 45 : 480);
              const gemNext = await submitCheckAndAwaitNext(gemExec.plainSubmittedText);
              if (gemNext) {
                resetQuestionAttemptTracking();
                recordSolvedQuestionSuccess({ plan: gemPlan, pageKind, firstTry: false });
                const gEntry = buildCacheEntryFromPlan(gemPlan, info);
                if (gEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, gEntry);
                setStatus('🤖 Gemini đã giải đúng chuẩn! Sang câu tiếp...', 'AI Đúng!');
                renderOverlayStatus();
                await clickAndVerifyNextTransition(gemNext);
                return;
              }
              recordWrongAttempt(gemPlan);
            }
          }
        } else {
          // No direct solver plan matched -> count as failed attempt for 5-fail safety valve
          if (state.stopOnUnknownQuestion === true || info?.widgetType !== 'radio' || info.multipleSelect) {
            recordWrongAttempt(null, state.stopOnUnknownQuestion === true ? '(Câu hỏi lạ / chưa giải được — Tự dừng tool)' : '(Chưa khớp công thức)');
          }
        }

        // OPTIONAL STOP-ON-UNKNOWN GUARD (OFF by default — stops cleanly before guessing or skipping!)
        if (state.stopOnUnknownQuestion === true) {
          if (!attemptState.notedWithoutHint) {
            recordWrongAttempt(plan?.ok ? plan : null, '(Câu hỏi lạ / giải không được — Tự dừng tool)');
          }
          kavPushLog(
            'SOLVE',
            `🛑 [${slug || info?.widgetType}] Gặp câu hỏi lạ / giải không được & đang bật "Dừng khi gặp câu hỏi lạ" → Đã lưu Note & DỪNG tool!`
          );
          setStatus(
            '🛑 Đã dừng: gặp câu hỏi lạ / giải không được (chi tiết đã lưu vào Tab 📝 Note).',
            '🛑 Câu lạ — Đã dừng!'
          );
          renderOverlayStatus();
          toggleRunning(false);
          return;
        }

        // Single-choice radio elimination bounded strictly by maxFails
        if (
          info?.widgetType === 'radio' &&
          !info.multipleSelect &&
          (state.autoHintSkipAfter5Fails !== true || attemptState.wrongCount < maxFails)
        ) {
          const solvedByElim = await trySmartRadioChoices(info, triedRadioIdx, attemptState, maxFails);
          if (solvedByElim) {
            madeForwardProgress = true;
            return;
          }
        }

        // OPTIONAL 5-FAIL SAFETY VALVE (OFF by default — only runs if user explicitly enabled it!)
        if (state.autoHintSkipAfter5Fails === true && attemptState.wrongCount >= maxFails) {
          await triggerAutoHintSaveNoteAndSkip(info, slug, attemptState);
          madeForwardProgress = true;
          return;
        }

        // STRICT 100% NO-HINT GUARD (Default ON): ABSOLUTELY NEVER click "Gợi ý" / "Hiển thị các bước"!
        if (state.neverUseHints !== false) {
          if (state.autoHintSkipAfter5Fails !== true && attemptState.wrongCount >= maxFails && !attemptState.notedWithoutHint) {
            attemptState.notedWithoutHint = true;
            saveFailedQuestionNote({
              info,
              slug,
              wrongCount: attemptState.wrongCount,
              triedAnswers: attemptState.triedAnswers,
              hintRes: null,
              userNote: 'Lưu tự động vào Sổ tay (Chế độ 100% 0 Gợi ý — tuyệt đối chưa chạm nút Gợi ý).'
            });
            kavPushLog('SOLVE', `📝 Đã tự ghi chú câu khó vào Tab 📝 Note (0 Gợi ý — không bấm Gợi ý/Bỏ qua).`);
          }
          setStatus(
            state.autoHintSkipAfter5Fails === true
              ? `🛡️ Sai ${attemptState.wrongCount}/${maxFails} lần (chưa mở Gợi ý — đủ ${maxFails} lần sẽ tự Gợi ý, lưu Note & Bỏ qua)...`
              : '🛡️ Chế độ 100% KHÔNG ĐỤNG GỢI Ý: Đã khóa tuyệt đối nút Gợi ý (câu khó tự lưu vào Tab 📝 Note).',
            `0 Gợi ý (${attemptState.wrongCount})`
          );
          kavPushLog(
            'SOLVE',
            `🛡️ Giữ bảo vệ 100% 0 Gợi ý ở [${slug}] (sai ${attemptState.wrongCount}/${maxFails}).`
          );
          await sleep(turbo ? 220 : maxMs <= 1500 ? 600 : 1200);
          return;
        }

        // Optional immediate hint fallback ONLY when user explicitly unchecked "KHÔNG BAO GIỜ dùng Gợi ý":
        await learnViaHintsAndCompleteQuestion(info);
        return;
      }

      // I. Summary Done / orphan retry fallback (never on intro splash; never claims 100% without played questions)
      if (!hasEditableQuestionWidget() && !findIntroStartButton() && !findCheckButton(false)) {
        const orphanRedo = findSummaryRedoButton();
        if (orphanRedo) {
          idleWithoutButtonsCount = 0;
          await handleSummaryOrRedo(orphanRedo);
          return;
        }
        const doneBtn = questionsCompletedInCurrentSet >= 1 ? findDoneSummaryButton() : null;
        if (doneBtn) {
          idleWithoutButtonsCount = 0;
          await handleSummaryOrRedo(doneBtn);
          return;
        }
      }

      idleWithoutButtonsCount++;
      if (idleWithoutButtonsCount >= 12) {
        idleWithoutButtonsCount = 0;
        if (isTimeFarmMode()) {
          await navigateInPageToItem({
            url: TARGET_EXERCISE_URL,
            slug: 'intro-to-integration',
            title: 'Quy tắc tính nguyên hàm của hàm số lũy thừa'
          });
          return;
        }
        if (state.playlistScope !== 'single_current') {
          if (
            state.require100Percent &&
            (pageKind === 'e' || pageKind === 'quiz' || pageKind === 'test')
          ) {
            const idleSlug = getCurrentExerciseSlug();
            const idleLive = await readLiveKavProgressForSlug(idleSlug);
            const idlePct = idleLive.pct !== null ? idleLive.pct : (idleSlug ? (getItemProgress(idleSlug).pct || 0) : 0);
            if (idlePct < 100) {
              kavPushLog(
                'DOM',
                `🛡️ Đợi lâu ở [${idleSlug || pageKind}] nhưng tiến độ KAV mới ${idlePct}% (< 100%) — Không nhảy bài! Tự tải lại bài hiện tại.`
              );
              setStatus(`🛡️ KAV mới ${idlePct}% (< 100%) — Đang tải lại bài này để hoàn thành 100%...`, 'Tải lại 100%');
              const retryOrStart = findSummaryRedoButton() || findIntroStartButton();
              if (retryOrStart) {
                await smartClick(retryOrStart, { sendEnter: true });
              } else if (typeof location.reload === 'function') {
                location.reload();
              } else {
                location.assign(location.href);
              }
              return;
            }
          }
          await hopToNextItemInPlaylist(false);
          return;
        }
      }

      setStatus('⏳ Đang đợi nội dung tải xong...', 'Đang tải...');
      performAntiIdleMicroAction(false);
    } catch (err) {
      kavPushLog('ERR', `Lỗi chu kỳ: ${err?.message || err}`);
      setStatus(`⚠️ Tự phục hồi: ${err?.message || err}`, 'Thử lại');
    } finally {
      isBusy = false;
      // TRUE ZERO-WAIT TURBO MODE ("⚡ 0–1s Siêu tốc"):
      // Immediately chain the next cycle (~45ms) whenever forward progress occurred,
      // instead of waiting for the 950ms setInterval (and never hot-spinning when blocked/idle!).
      if (madeForwardProgress && state.isRunning && isLicenseUnlocked() && isTurboMode() && getCurrentPageKind() !== 'v') {
        if (turboTimerId) clearTimeout(turboTimerId);
        turboTimerId = setTimeout(() => {
          turboTimerId = null;
          if (state.isRunning && isLicenseUnlocked() && !isBusy) {
            lastTickTs = Date.now();
            runSingleCycle();
          }
        }, 45);
      }
    }
  }

  // =========================================================================
  // 9. State Actions & Modern Compact 5-Tab Glass HUD v7.0
  // =========================================================================
  function toggleRunning(forceValue) {
    const nextRun = typeof forceValue === 'boolean' ? forceValue : !state.isRunning;
    if (nextRun === state.isRunning) return;

    if (nextRun) {
      state.isRunning = true;
      state.sessionStartedAt = Date.now();
      if (state.playlistScope === 'single_current' && /\/(e|v|a|quiz|test)\//.test(location.pathname)) {
        state.lockedUrl = location.href;
      } else if (isTimeFarmMode()) {
        state.lockedUrl = TARGET_EXERCISE_URL;
      }
      const turboNow = isTurboMode();
      setStatus(
        isTimeFarmMode()
          ? '⏱️ Đang chạy Auto Cày Thời Gian (Lặp bài Nguyên hàm gốc • 0 Gợi ý)!'
          : turboNow
            ? '⚡ Đang chạy SIÊU TỐC CẤP BÁCH 0–1s (0ms chờ • KAV Pro v10.0 Toán 10, 11 & 12)!'
            : `🚀 Đang chạy tự động KAV Pro v10.0 (Toán 10, 11 & 12 • ${parseNonNegSec(state.minThinkSec, 5)}–${parseNonNegSec(state.maxThinkSec, 15)}s • 0 Gợi ý)!`,
        isTimeFarmMode() ? 'Cày TG...' : turboNow ? '⚡ Siêu tốc!' : 'Đang chạy'
      );
      if (turboNow && !isBusy) {
        if (turboTimerId) clearTimeout(turboTimerId);
        turboTimerId = setTimeout(() => {
          turboTimerId = null;
          if (state.isRunning && isLicenseUnlocked() && !isBusy) {
            lastTickTs = Date.now();
            runSingleCycle();
          }
        }, 25);
      }
    } else {
      if (turboTimerId) {
        clearTimeout(turboTimerId);
        turboTimerId = null;
      }
      if (state.sessionStartedAt) {
        state.accumulatedMs =
          (state.accumulatedMs || 0) + Math.max(0, Date.now() - state.sessionStartedAt);
      }
      state.isRunning = false;
      state.sessionStartedAt = null;
      thinkProgressPct = 0;
      setStatus('⏸ Đã tạm dừng.', 'Tạm dừng');
    }
    saveState();
    syncWakeLockAndKeepAlive();
    syncOverlayInputsFromState();
    renderOverlayStatus();
  }

  function toggleNightMode(forceVal) {
    state.nightMode = typeof forceVal === 'boolean' ? forceVal : !state.nightMode;
    saveState();
    syncWakeLockAndKeepAlive();
    renderOverlayStatus();
  }

  function resetSessionStats() {
    state.accumulatedMs = 0;
    state.sessionStartedAt = state.isRunning ? Date.now() : null;
    state.currentExLoops = 0;
    resetCurrentSetTracking();
    state.stats = structuredClone(DEFAULT_STATE.stats);
    saveState();
    lastRenderedStatsSig = '';
    renderOverlayStatus();
    renderStatsPaneIfVisible(true);
  }

  function setStatus(msg, shortMsg) {
    currentStatus = msg;
    if (shortMsg) miniSummaryText = shortMsg;
    renderOverlayStatus();
  }

  let els = {};

  function renderConsolePaneIfVisible() {
    if (!els.consoleBox || state.activeTab !== 'console') return;
    const filtered = consoleFilter === 'ALL' ? consoleLogs : consoleLogs.filter((l) => l.tag === consoleFilter);
    els.consoleBox.innerHTML = filtered
      .map((l) => `<div class="kav-log-line"><span class="kav-log-ts">[${l.ts}]</span> <span class="kav-tag-${l.tag}">[${l.tag}]</span> ${escapeHtmlSafe(l.msg)}</div>`)
      .join('');
    els.consoleBox.scrollTop = els.consoleBox.scrollHeight;
  }

  function getCatalogItemsForCurrentFilter() {
    if (catalogGradeFilter === 'toan10') {
      return getMergedCourseCatalog(10).map((it) => ({ ...it, grade: 10 }));
    }
    if (catalogGradeFilter === 'toan11') {
      return getMergedCourseCatalog(11).map((it) => ({ ...it, grade: 11 }));
    }
    if (catalogGradeFilter === 'toan12') {
      return getMergedCourseCatalog(12).map((it) => ({ ...it, grade: 12 }));
    }
    const vids = window.KAVVideoCurriculum?.getVideoPlaylist(catalogGradeFilter, location.href) || [];
    return vids.map((v) => ({ ...v, kind: 'v' }));
  }

  function kindBadgeIcon(kind) {
    if (kind === 'e') return '🧮';
    if (kind === 'quiz' || kind === 'test') return '🏆';
    if (kind === 'a') return '📖';
    if (kind === 'v') return '🎬';
    return '📌';
  }

  function persistCourseTabPrefs({ scrollTop } = {}) {
    state.courseTabPrefs = {
      ...(state.courseTabPrefs || DEFAULT_STATE.courseTabPrefs),
      gradeFilter: catalogGradeFilter,
      kindFilter: catalogKindFilter,
      chapterFilter: catalogChapterFilter,
      statusFilter: catalogStatusFilter,
      searchQuery: vlistSearchQuery,
      scrollTop: typeof scrollTop === 'number'
        ? Math.max(0, Math.round(scrollTop))
        : Math.max(0, Math.round(els.vlistBox?.scrollTop ?? state.courseTabPrefs?.scrollTop ?? 0))
    };
    saveState();
  }

  let vlistScrollRestoredOnce = false;

  function renderClassVideoListIfVisible(force = false) {
    if (!els.vlistBox || state.activeTab !== 'list') return;
    const allItems = getCatalogItemsForCurrentFilter();
    const curSlug = getCurrentExerciseSlug();
    const progCount = Object.keys(courseProgressMap).length;
    const sig = `${catalogGradeFilter}|${catalogKindFilter}|${catalogChapterFilter}|${catalogStatusFilter}|${curSlug}|${progCount}|${completedVideoSlugSet.size}|${vlistSearchQuery}|${allItems.length}`;
    if (!force && sig === lastRenderedVlistSig) return;
    lastRenderedVlistSig = sig;

    const prevScrollTop = vlistScrollRestoredOnce
      ? els.vlistBox.scrollTop
      : Math.max(0, Number(state.courseTabPrefs?.scrollTop) || 0);

    const totalDone = allItems.filter((it) => {
      const p = getItemProgress(it.slug);
      return p.completed || (p.pct || 0) >= 100 || (it.kind === 'v' && completedVideoSlugSet.has(it.slug));
    }).length;
    const overallPct = allItems.length > 0 ? Math.round((totalDone / allItems.length) * 100) : 0;
    const totalVidSec = allItems.reduce((acc, it) => acc + (it.kind === 'v' ? (Number(it.durationSec) || window.KAVVideoCurriculum?.getVideoDurationSec?.(it.slug) || 0) : 0), 0);
    const vidDurSuffix = totalVidSec > 0 && window.KAVVideoCurriculum?.formatDurationHuman
      ? ` • 🎬 ${window.KAVVideoCurriculum.formatDurationHuman(totalVidSec)}`
      : '';

    const isFullCourseCat = catalogGradeFilter === 'toan10' || catalogGradeFilter === 'toan11' || catalogGradeFilter === 'toan12';
    if (els.vlistHeadText) {
      const titleLbl =
        catalogGradeFilter === 'toan10'
          ? 'Toán 10 Toàn khóa'
          : catalogGradeFilter === 'toan11'
            ? 'Toán 11 Toàn khóa'
            : catalogGradeFilter === 'toan12'
              ? 'Toán 12 Toàn khóa'
              : catalogGradeFilter === 'videos_all_6_12'
                ? 'Video Lớp 6 → 12'
                : `Video Lớp ${catalogGradeFilter.replace('videos_lop_', '')}`;
      els.vlistHeadText.textContent = `📚 ${titleLbl}: ✅ ${totalDone}/${allItems.length} (${overallPct}%)${vidDurSuffix}`;
    }

    // Update Mastery Gap Audit Banner inside Tab 2 (Khóa)
    if (els.vlistAuditBar) {
      if (isFullCourseCat) {
        const gNum = catalogGradeFilter === 'toan10' ? 10 : catalogGradeFilter === 'toan11' ? 11 : 12;
        const audit = auditCourseMasteryGaps(gNum);
        els.vlistAuditBar.style.display = 'flex';
        if (els.vlistAuditText) {
          els.vlistAuditText.innerHTML = audit.isFullyMastered
            ? `👑 <b>Toán ${gNum}: FULL 100% Tinh thông</b> (${audit.masteredSkills}/${audit.totalSkills} kỹ năng • 0 lủng!)`
            : `🛡️ <b>Tinh thông T${gNum}: ${audit.masteredSkills}/${audit.totalSkills}</b> • Còn lủng <b>${audit.gapChapters.length} chương</b> (${audit.gapChapters.slice(0, 4).map((c) => `C${c.chapter}`).join(', ')}${audit.gapChapters.length > 4 ? '...' : ''})`;
        }
        if (els.vlistAuditRepairBtn) {
          els.vlistAuditRepairBtn.style.display = audit.isFullyMastered ? 'none' : '';
          els.vlistAuditRepairBtn.dataset.grade = String(gNum);
          const firstGap = audit.gapChapters[0];
          els.vlistAuditRepairBtn.textContent = firstGap?.unitTestItem
            ? `🔧 Vá C${firstGap.chapter} (KT lớn)`
            : '🔧 Vá lủng';
        }
      } else {
        els.vlistAuditBar.style.display = 'none';
      }
    }

    const q = vlistSearchQuery.trim().toLowerCase();
    const filtered = allItems.filter((it, idx) => {
      if (isFullCourseCat) {
        if (catalogKindFilter === 'e' && it.kind !== 'e') return false;
        if (catalogKindFilter === 'qt' && it.kind !== 'quiz' && it.kind !== 'test') return false;
        if (catalogKindFilter === 'a' && it.kind !== 'a') return false;
        if (catalogKindFilter === 'v' && it.kind !== 'v') return false;
      }
      if (catalogChapterFilter !== 'all' && String(it.chapter ?? 0) !== catalogChapterFilter) return false;
      const prog = getItemProgress(it.slug);
      const isDone = Boolean(prog.completed || (prog.pct || 0) >= 100 || (it.kind === 'v' && completedVideoSlugSet.has(it.slug)));
      if (catalogStatusFilter === 'done' && !isDone) return false;
      if (catalogStatusFilter === 'todo' && isDone) return false;
      if (q) {
        const hay = `${idx + 1} c${it.chapter || 0} l${it.grade || 12} ${it.kind} ${it.title} ${it.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      els.vlistBox.innerHTML = `<div style="padding:14px; text-align:center; color:#94a3b8; font-size:11px;">Không tìm thấy mục nào khớp bộ lọc.</div>`;
      return;
    }

    els.vlistBox.innerHTML = filtered
      .map((it, idx) => {
        const isCur = it.slug === curSlug;
        const prog = getItemProgress(it.slug);
        const isDone = Boolean(prog.completed || (prog.pct || 0) >= 100 || (it.kind === 'v' && completedVideoSlugSet.has(it.slug)));
        const pct = isDone ? 100 : Math.max(0, Math.min(99, Number(prog.pct) || 0));
        const statusIcon = isDone ? '✅' : isCur ? '▶️' : pct > 0 ? '🟡' : '⬜';
        const pctClass = isDone ? 'p100' : pct > 0 ? 'pmid' : 'p0';
        const chTag = it.chapter ? `C${it.chapter}` : 'Tổng';
        const pillText = isFullCourseCat ? chTag : `L${it.grade || 12}•${chTag}`;
        const vDur = it.kind === 'v' ? (Number(it.durationSec) || window.KAVVideoCurriculum?.getVideoDurationSec?.(it.slug) || 0) : 0;
        const durBadge = vDur > 0 && window.KAVVideoCurriculum?.formatDurationHMS
          ? `<span class="kav-dur-tag">${window.KAVVideoCurriculum.formatDurationHMS(vDur)}</span>`
          : '';
        return (
          `<div class="kav-vitem${isCur ? ' current' : ''}${isDone ? ' done' : ''}" data-url="${escapeHtmlSafe(it.url)}" data-slug="${escapeHtmlSafe(it.slug)}" data-title="${escapeHtmlSafe(it.title)}" data-kind="${escapeHtmlSafe(it.kind)}">` +
          `<span>${statusIcon}${kindBadgeIcon(it.kind)}</span>` +
          `<span class="kav-ch-pill">${pillText}</span>` +
          `<span class="kav-vt" title="${escapeHtmlSafe(it.title)}">${idx + 1}. ${escapeHtmlSafe(it.title)}</span>` +
          durBadge +
          `<span class="kav-pct-tag ${pctClass}" title="${escapeHtmlSafe(prog.label || '')}">${pct}%</span>` +
          `</div>`
        );
      })
      .join('');

    if (prevScrollTop > 0) {
      try { els.vlistBox.scrollTop = prevScrollTop; } catch (_) {}
    }
    vlistScrollRestoredOnce = true;
  }

  function buildCompletedSlugSetForStats() {
    const doneSet = new Set(completedVideoSlugSet);
    for (const [slug, rec] of Object.entries(courseProgressMap || {})) {
      if (rec && (rec.completed || Number(rec.pct) >= 100)) {
        doneSet.add(slug);
        if (rec.kind) doneSet.add(`${rec.kind}:${slug}`);
      }
    }
    return doneSet;
  }

  function renderStatsPaneIfVisible(force = false) {
    if (!els.statsOverallPct || state.activeTab !== 'stats') return;
    const detectedGrade = window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12;
    const activeStatsGrade = statsGradeFilter || (detectedGrade >= 10 && detectedGrade <= 12 ? detectedGrade : 12);
    const expandedVidGrade = selectedVideoStatsGrade || activeStatsGrade;
    const sum = computeCourseSummary(activeStatsGrade);
    const dayKey = todayDateKey();
    const todayRec = analyticsData.daily?.[dayKey] || { solved: 0, firstTry: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
    const totalStudySec = (Number(analyticsData.totalStudySec) || 0) + Math.floor(getTotalElapsedMs() / 1000);
    const savedAt = analyticsData.lastSavedAt || 0;
    const accSig = `${activeAccount.key || ''}|${activeAccount.label || ''}`;
    const resolvedScope = getEffectiveMasteryScope(state.playlistScope);
    const errSum = getErrorStatsSummary();
    const auditNow = auditCourseMasteryGaps(activeStatsGrade);
    const sig = `${accSig}|${activeStatsGrade}|${expandedVidGrade}|${resolvedScope}|${state.videoSpeed}|${state.minThinkSec}|${state.maxThinkSec}|${sum.doneItems}|${sum.displayPct}|${state.stats.solved}|${state.stats.firstTrySolved}|${state.stats.geminiSolved}|${state.stats.articlesRead}|${state.stats.videosWatched}|${state.stats.bestStreak}|${analyticsData.recent?.length || 0}|${savedAt}|${errSum.totalWrong}|${errSum.uniqueWrongQuestions}|${auditNow.masteredSkills}/${auditNow.totalSkills}`;
    if (!force && sig === lastRenderedStatsSig) return;
    lastRenderedStatsSig = sig;

    const KVC = window.KAVVideoCurriculum;
    const fmtHuman = (sec) => (KVC?.formatDurationHuman ? KVC.formatDurationHuman(sec) : formatDuration((sec || 0) * 1000));
    const fmtHMS = (sec) => (KVC?.formatDurationHMS ? KVC.formatDurationHMS(sec) : formatDuration((sec || 0) * 1000));
    const doneSet = buildCompletedSlugSetForStats();

    const savedStr = savedAt ? new Date(savedAt).toLocaleTimeString('vi-VN') : 'Chưa lưu';
    if (els.statsAccount) {
      els.statsAccount.textContent = `👤 ${activeAccount.label || 'Đang nhận diện tài khoản KAV...'}`;
    }
    if (els.statsSavedAt) els.statsSavedAt.textContent = `💾 Tự lưu: ${savedStr}`;

    if (els.statsGradeTabs) {
      els.statsGradeTabs.querySelectorAll('.kav-grade-tab').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.grade) === activeStatsGrade);
      });
    }
    if (els.statsCourseTitle) {
      els.statsCourseTitle.textContent = `🎓 Tiến độ toàn khóa Toán ${activeStatsGrade}`;
    }

    els.statsOverallPct.textContent = `${sum.displayPct}%`;
    if (els.statsOverallSub) {
      const kLbl = sum.officialMasteryPct !== null ? `KAV Tinh thông: ${sum.officialMasteryPct}% • ` : '';
      const vidSumTxt = sum.byKind.v.totalSec > 0 ? ` • 🎬 ${fmtHuman(sum.byKind.v.totalSec)}` : '';
      els.statsOverallSub.textContent = `${kLbl}Hoàn thành ${sum.doneItems}/${sum.totalItems} mục Toán ${activeStatsGrade}${vidSumTxt}`;
    }
    if (els.statsOverallBar) els.statsOverallBar.style.width = `${sum.displayPct}%`;

    if (els.statsKindEx) els.statsKindEx.textContent = `${sum.byKind.e.done}/${sum.byKind.e.total}`;
    if (els.statsKindQt) els.statsKindQt.textContent = `${sum.byKind.qt.done}/${sum.byKind.qt.total}`;
    if (els.statsKindArt) els.statsKindArt.textContent = `${sum.byKind.a.done}/${sum.byKind.a.total}`;
    if (els.statsKindVid) els.statsKindVid.textContent = `${sum.byKind.v.done}/${sum.byKind.v.total}`;

    // 1. Smart Tool Run-Time ETA Card (for active route OR active grade mastery!)
    if (els.etaVal && window.KAVCurriculum?.estimateScopeEta) {
      const etaScope =
        resolvedScope === 'single_current' || resolvedScope === 'time_farm_integral'
          ? (activeStatsGrade === 10 ? 'all_items_toan10' : activeStatsGrade === 11 ? 'all_items_toan11' : 'all_items_toan12')
          : resolvedScope;
      const avgThinkMs = ((parseNonNegSec(state.minThinkSec, 5) + parseNonNegSec(state.maxThinkSec, 15)) / 2) * 1000;
      const vidSpeed = Number(state.videoSpeed) || 2;
      const eta = window.KAVCurriculum.estimateScopeEta(etaScope, location.href, doneSet, {
        masteryStrategy: isLeapfrogScope(etaScope) ? 'leapfrog' : state.masteryStrategy,
        videoSpeed: vidSpeed,
        thinkDelayMs: avgThinkMs
      });
      els.etaVal.textContent = eta.remainingItems === 0 ? '✅ Đã xong 100%' : `~${fmtHuman(eta.estimatedRemainingSec)}`;
      if (els.etaFinish) {
        els.etaFinish.textContent =
          eta.remainingItems === 0
            ? 'Hoàn tất'
            : `Xong lúc ~${formatClockDateTime(eta.estimatedFinishAt)}`;
      }
      if (els.etaSub) {
        const parts = [];
        if (eta.remainingExercises > 0) parts.push(`🧮 ${eta.remainingExercises} bài tập`);
        if (eta.remainingQuizzes > 0) parts.push(`📝 ${eta.remainingQuizzes} KT nhỏ`);
        if (eta.remainingTests > 0) parts.push(`🏆 ${eta.remainingTests} KT lớn`);
        if (eta.remainingArticles > 0) parts.push(`📖 ${eta.remainingArticles} ôn tập`);
        if (eta.remainingVideos > 0) {
          parts.push(`🎬 ${eta.remainingVideos} video (gốc ${fmtHuman(eta.remainingVideoRawSec)} → x${vidSpeed} còn ~${fmtHuman(eta.remainingVideoEstSec)})`);
        }
        const scopeHint = resolvedScope === 'single_current' ? `Toàn khóa T${activeStatsGrade} A–Z` : etaScope;
        els.etaSub.innerHTML =
          `<b>Lộ trình:</b> ${escapeHtmlSafe(scopeHint)} • Còn <b>${eta.remainingItems}/${eta.totalItems}</b> mục<br/>` +
          (parts.length > 0 ? parts.join(' • ') : '🎉 Không còn mục nào chưa xong!') +
          (eta.remainingVideos > 0 && KVC?.estimateVideoRunTimeSec
            ? `<br/><span style="color:#94a3b8;">So sánh Video: x1.0 ≈ ${fmtHuman(KVC.estimateVideoRunTimeSec(eta.remainingVideoRawSec, eta.remainingVideos, { speed: 1 }))} • x1.5 ≈ ${fmtHuman(KVC.estimateVideoRunTimeSec(eta.remainingVideoRawSec, eta.remainingVideos, { speed: 1.5 }))} • x2.0 ≈ ${fmtHuman(KVC.estimateVideoRunTimeSec(eta.remainingVideoRawSec, eta.remainingVideos, { speed: 2 }))}</span>`
            : '');
      }
    }

    // 2. Full 7-Grade Video Duration Summary Table (Grades 6 -> 12 + Grand Total)
    if (els.vstatsTableWrap && KVC?.getAllGradesVideoStats) {
      const vidSpeed = Number(state.videoSpeed) || 2;
      const allV = KVC.getAllGradesVideoStats(doneSet, { speed: vidSpeed });
      if (els.vstatsTotalBadge) {
        els.vstatsTotalBadge.textContent = `${allV.totalCount} vid • ${fmtHuman(allV.totalDurationSec)}`;
      }
      const rowsHtml = allV.grades
        .map((g) => {
          const isSel = g.grade === expandedVidGrade;
          const pct = g.totalCount > 0 ? Math.round((g.watchedCount / g.totalCount) * 100) : 0;
          return (
            `<tr class="kav-vstats-row${isSel ? ' active' : ''}" data-vgrade="${g.grade}" title="Bấm để xem chi tiết từng chương Lớp ${g.grade}">` +
            `<td><b>Lớp ${g.grade}</b>${isSel ? ' ▾' : ''}</td>` +
            `<td class="num">${g.watchedCount}/${g.totalCount}</td>` +
            `<td class="num" style="color:#bae6fd;">${fmtHMS(g.totalDurationSec)}</td>` +
            `<td class="num" style="color:#34d399;">~${fmtHuman(g.estimatedRunSec)}</td>` +
            `<td class="num">${pct}%</td>` +
            `</tr>`
          );
        })
        .join('');
      const totPct = allV.totalCount > 0 ? Math.round((allV.watchedCount / allV.totalCount) * 100) : 0;
      els.vstatsTableWrap.innerHTML =
        `<table class="kav-vstats-table">` +
        `<thead><tr><th>Khối</th><th class="num">Video</th><th class="num">Tổng gốc</th><th class="num">Chạy x${vidSpeed}</th><th class="num">%</th></tr></thead>` +
        `<tbody>${rowsHtml}` +
        `<tr class="kav-vstats-total">` +
        `<td>TỔNG 6–12</td>` +
        `<td class="num">${allV.watchedCount}/${allV.totalCount}</td>` +
        `<td class="num">${fmtHMS(allV.totalDurationSec)}</td>` +
        `<td class="num">~${fmtHuman(allV.estimatedRunSec)}</td>` +
        `<td class="num">${totPct}%</td>` +
        `</tr></tbody></table>`;

      if (els.vstatsUnitBox) {
        const selG = allV.grades.find((g) => g.grade === expandedVidGrade);
        if (selG && Array.isArray(selG.units)) {
          els.vstatsUnitBox.innerHTML =
            `<div style="font-size:10px; font-weight:800; color:#7dd3fc; margin-bottom:2px;">📂 Chi tiết thời lượng Video Lớp ${selG.grade} (${selG.totalCount} video • Gốc ${fmtHMS(selG.totalDurationSec)} • x${vidSpeed} còn ~${fmtHuman(selG.estimatedRunSec)})</div>` +
            selG.units
              .map(
                (u) =>
                  `<div class="kav-vunit-row">` +
                  `<span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeHtmlSafe(u.title)}">C${u.num}: ${escapeHtmlSafe(String(u.title || '').replace(/^Chương\s+\d+:\s*/i, ''))}</span>` +
                  `<span class="kav-dur-tag">${u.watchedCount}/${u.totalCount}v • ${fmtHMS(u.totalDurationSec)} (x${vidSpeed}: ~${fmtHuman(u.estimatedRunSec)})</span>` +
                  `</div>`
              )
              .join('');
        }
      }
    }

    if (els.statsChapterBars) {
      els.statsChapterBars.innerHTML = (sum.chKeys || [1, 2, 3, 4])
        .map((ch) => {
          const c = sum.chapters[ch];
          if (!c) return '';
          const vMeta = c.vTotal > 0 ? ` • 🎬 ${c.vTotal}v (${fmtHuman(c.vTotalSec)})` : '';
          return (
            `<div class="kav-ch-bar-row">` +
            `<div class="kav-ch-bar-top"><span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:65%;" title="${escapeHtmlSafe(c.title)}">${escapeHtmlSafe(c.title)}</span><strong>${c.done}/${c.total} (${c.pct}%)${vMeta}</strong></div>` +
            `<div class="kav-progress-track"><div class="kav-progress-bar" style="width:${c.pct}%"></div></div>` +
            `</div>`
          );
        })
        .join('');
    }

    const totalSolved = Number(state.stats?.solved) || 0;
    const firstTry = Number(state.stats?.firstTrySolved) || 0;
    const accPct = totalSolved > 0 ? Math.round((firstTry / totalSolved) * 100) : 100;
    if (els.statsAccPct) els.statsAccPct.textContent = `${accPct}%`;
    if (els.statsGeminiCount) els.statsGeminiCount.textContent = String(state.stats?.geminiSolved || 0);
    if (els.statsBestStreak) els.statsBestStreak.textContent = `${state.stats?.bestStreak || 0}🔥`;
    if (els.statsTodayTime) els.statsTodayTime.textContent = formatDuration((todayRec.studySec || 0) * 1000);
    if (els.statsTotalTime) els.statsTotalTime.textContent = formatDuration(totalStudySec * 1000);

    // 3. Mastery Audit 100% Card (Tab 3)
    if (els.statsAuditSummary) {
      if (auditNow.isFullyMastered) {
        els.statsAuditSummary.innerHTML = `<span style="color:#34d399; font-weight:700;">👑 Toán ${activeStatsGrade}: FULL 100% Tinh thông (${auditNow.masteredSkills}/${auditNow.totalSkills} kỹ năng • 0 lủng!)</span>`;
      } else {
        const chHtml = auditNow.gapChapters
          .slice(0, 6)
          .map((c) => `<b>C${c.chapter}</b> (${c.masteredSkills}/${c.totalSkills}${c.unitPct !== null ? ` • KAV ${c.unitPct}%` : ''})`)
          .join(' • ');
        els.statsAuditSummary.innerHTML =
          `<div>🛡️ Đã Tinh thông <b>${auditNow.masteredSkills}/${auditNow.totalSkills}</b> kỹ năng • Còn lủng <b>${auditNow.gapSkills.length} bài</b> ở <b>${auditNow.gapChapters.length} chương</b>:</div>` +
          `<div style="margin-top:3px; color:#fcd34d; font-size:10px;">${chHtml}${auditNow.gapChapters.length > 6 ? ' ...' : ''}</div>`;
      }
      if (els.statsAuditRepairBtn) {
        els.statsAuditRepairBtn.style.display = auditNow.isFullyMastered ? 'none' : '';
        els.statsAuditRepairBtn.dataset.grade = String(activeStatsGrade);
        const fg = auditNow.gapChapters[0];
        els.statsAuditRepairBtn.textContent = fg?.unitTestItem
          ? `🔧 Vá lủng C${fg.chapter} (KT lớn)`
          : '🔧 Vá lủng ngay';
      }
    }

    // 4. Wrong-Attempt Statistics Card (Tab 3)
    if (els.statsWrongTotal) els.statsWrongTotal.textContent = String(errSum.totalWrong);
    if (els.statsWrongToday) els.statsWrongToday.textContent = String(errSum.todayWrong);
    if (els.statsWrongRate) els.statsWrongRate.textContent = `${errSum.wrongRatePct}%`;
    if (els.statsWrongBreakdown) {
      const wEntries = Object.entries(errSum.byWidget || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
      const wTxt = wEntries.length > 0 ? wEntries.map(([k, v]) => `${k}: <b>${v}</b>`).join(' • ') : 'Chưa có dữ liệu';
      els.statsWrongBreakdown.innerHTML =
        `<div>Theo Khối: 📙 T10: <b>${errSum.byGrade['10']}</b> • 📗 T11: <b>${errSum.byGrade['11']}</b> • 📘 T12: <b>${errSum.byGrade['12']}</b></div>` +
        `<div style="margin-top:2px;">Theo Widget: ${wTxt} • Câu đã ghi Note: <b>${errSum.uniqueWrongQuestions}</b> (đã sửa đúng: <b>${errSum.resolvedAfterRetry}</b>)</div>`;
    }
    if (els.statsWrongTopBox) {
      if (errSum.topExercises.length === 0) {
        els.statsWrongTopBox.innerHTML = `<div style="color:#64748b; text-align:center; padding:6px; font-size:10.5px;">🎉 Chưa có câu nào làm sai!</div>`;
      } else {
        els.statsWrongTopBox.innerHTML = errSum.topExercises
          .slice(0, 5)
          .map(
            (ex) =>
              `<div class="kav-hist-row" style="gap:6px;">` +
              `<span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;" title="${escapeHtmlSafe(ex.title)}">L${ex.grade || '?'}•C${ex.chapter || 0} ${escapeHtmlSafe(ex.title)}</span>` +
              `<span style="color:#fda4af; font-weight:700; white-space:nowrap;">${ex.wrongCount}× sai</span>` +
              `<button type="button" class="kav-sub-btn" data-err-retry-url="${escapeHtmlSafe(ex.url)}" data-err-retry-slug="${escapeHtmlSafe(ex.slug)}" data-err-retry-title="${escapeHtmlSafe(ex.title)}" style="padding:1px 5px; font-size:9.5px;">🔁</button>` +
              `</div>`
          )
          .join('');
      }
    }

    if (els.statsHistoryBox) {
      const recents = Array.isArray(analyticsData.recent) ? analyticsData.recent.slice(0, 15) : [];
      if (recents.length === 0) {
        els.statsHistoryBox.innerHTML = `<div style="color:#64748b; text-align:center; padding:8px;">Chưa có lịch sử hoàn thành. Hãy bấm ▶ hoặc 🔄 Quét cạn!</div>`;
      } else {
        els.statsHistoryBox.innerHTML = recents
          .map(
            (r) =>
              `<div class="kav-hist-row"><span>${escapeHtmlSafe(r.icon || '✅')} ${escapeHtmlSafe(r.title)}</span><span class="kav-hist-ts">${r.pct ?? 100}% • ${escapeHtmlSafe(r.ts || '')}</span></div>`
          )
          .join('');
      }
    }
  }

  function renderNotesPaneIfVisible(force = false) {
    if (!els.notesList || state.activeTab !== 'notes') return;
    const total = failedNotesList.length;
    const todoCount = failedNotesList.filter((n) => n.status !== 'reviewed').length;
    const errSum = getErrorStatsSummary();
    const sig = `${notesStatusFilter}|${notesGradeFilter}|${total}|${todoCount}|${errSum.totalWrong}|${failedNotesList.map((n) => `${n.id}:${n.status}:${n.wrongCount}:${n.resolvedAfterRetry ? 1 : 0}:${n.updatedAt}:${n.questionHash && learnedCache[n.questionHash] ? 1 : 0}`).join(',')}`;
    if (!force && sig === lastRenderedNotesSig) return;
    lastRenderedNotesSig = sig;

    if (els.notesHeadText) {
      els.notesHeadText.textContent = `📝 Sổ tay Câu sai: 🔴 ${todoCount} cần ôn / ${total} câu`;
    }
    if (els.notesErrBar) {
      els.notesErrBar.innerHTML =
        `📉 Tổng <b>${errSum.totalWrong}</b> lần sai (Hôm nay: <b>${errSum.todayWrong}</b> • Tỷ lệ: <b>${errSum.wrongRatePct}%</b>) • ` +
        `T10: <b>${errSum.byGrade['10']}</b> | T11: <b>${errSum.byGrade['11']}</b> | T12: <b>${errSum.byGrade['12']}</b> • ` +
        `<span style="color:#7dd3fc;">Tự lưu chi tiết ngay từ lần sai đầu tiên!</span>`;
    }

    const filtered = failedNotesList.filter((n) => {
      if (notesStatusFilter === 'todo' && n.status === 'reviewed') return false;
      if (notesStatusFilter === 'reviewed' && n.status !== 'reviewed') return false;
      if (notesGradeFilter !== 'all' && String(n.grade || 12) !== String(notesGradeFilter)) return false;
      return true;
    });

    if (filtered.length === 0) {
      els.notesList.innerHTML =
        `<div style="padding:14px 10px; text-align:center; color:#94a3b8; font-size:11px; line-height:1.5;">` +
        (total === 0
          ? '🎉 Chưa có câu sai nào!<br/>Cơ chế mới: <b>cứ giải sai ngay lần đầu tiên (1×)</b> là hệ thống tự lưu chi tiết full đề, đáp án đã chọn &amp; lời giải gợi ý KAV vào đây để bạn ôn lại &amp; train model!'
          : 'Không có ghi chú nào khớp bộ lọc khối / trạng thái này.') +
        `</div>`;
      return;
    }

    els.notesList.innerHTML = filtered
      .map((n) => {
        const isDone = n.status === 'reviewed';
        const gTag = n.grade ? `L${n.grade}` : 'KAV';
        const chTag = n.chapter ? `${gTag}•C${n.chapter}` : gTag;
        const badgeText = isDone
          ? '✅ Đã thuộc'
          : n.resolvedAfterRetry
            ? `🟡 Sai ${n.wrongCount}×→Đúng`
            : n.wrongCount > 0
              ? `🔴 Sai ${n.wrongCount}×`
              : '📝 Tự lưu';
        const hasCache = Boolean(n.questionHash && learnedCache[n.questionHash]);
        const canToggleCache = Boolean(n.questionHash && n.learnedCacheEntry);
        const choicesPreviewHtml =
          Array.isArray(n.questionSnapshot?.choices) && n.questionSnapshot.choices.length > 0
            ? `<details class="kav-note-steps"><summary>🔘 Xem full đề &amp; ${n.questionSnapshot.choices.length} lựa chọn A–${String.fromCharCode(64 + n.questionSnapshot.choices.length)}</summary>` +
              `<div style="font-size:10px; color:#cbd5e1; white-space:pre-wrap; margin:4px 0;">${escapeHtmlSafe(String(n.questionSnapshot.rawQuestionContent || n.questionText || '').slice(0, 900))}</div>` +
              `<ul style="margin:3px 0 0 14px; padding:0; font-size:10px; color:#e2e8f0;">${n.questionSnapshot.choices
                .map((c, ci) => `<li><b>${c.letter || String.fromCharCode(65 + ci)}.</b> ${escapeHtmlSafe(c.content || c.text || '')}</li>`)
                .join('')}</ul></details>`
            : '';
        const attemptsHtml =
          Array.isArray(n.attemptsLog) && n.attemptsLog.length > 0
            ? `<details class="kav-note-steps"><summary>❌ Lịch sử chọn sai (${n.attemptsLog.length} lần)</summary><ol>${n.attemptsLog
                .map((a) => `<li><b>Lần ${a.attempt} [${escapeHtmlSafe(a.solverSource || '')}]:</b> ${escapeHtmlSafe(a.chosen || '')}${a.solverSteps?.length ? ` <span style="color:#94a3b8;">(${escapeHtmlSafe(a.solverSteps[0])})</span>` : ''}</li>`)
                .join('')}</ol></details>`
            : Array.isArray(n.triedAnswers) && n.triedAnswers.length > 0
              ? `<div class="kav-note-tried">❌ Đã chọn sai: ${escapeHtmlSafe(n.triedAnswers.join(' • '))}</div>`
              : '';
        const stepsHtml =
          Array.isArray(n.hintSteps) && n.hintSteps.length > 0
            ? `<details class="kav-note-steps"><summary>💡 Gợi ý &amp; Cách làm chi tiết KAV (${n.hintSteps.length} bước)</summary><ol>${n.hintSteps
                .map((st) => `<li>${escapeHtmlSafe(st)}</li>`)
                .join('')}</ol></details>`
            : '';
        const ansHtml = n.learnedAnswer
          ? `<div class="kav-note-ans">✅ Đáp án chuẩn: <b>${escapeHtmlSafe(n.learnedAnswer)}</b></div>`
          : n.finalCorrectAnswer
            ? `<div class="kav-note-ans">✅ Đáp án đã sửa đúng: <b>${escapeHtmlSafe(n.finalCorrectAnswer)}</b></div>`
            : '';
        const cacheBtnHtml = canToggleCache
          ? `<button class="kav-sub-btn" data-note-action="toggle_cache" data-note-id="${escapeHtmlSafe(n.id)}" title="${hasCache ? 'Gỡ khỏi bộ nhớ tự giải để bạn tự làm lại' : 'Nạp vào bộ nhớ để bot tự giải 100% vòng sau'}">${hasCache ? '🧠 Đã nạp' : '🧠 Nạp bot'}</button>`
          : '';
        return (
          `<div class="kav-note-card${isDone ? ' reviewed' : ''}" data-note-id="${escapeHtmlSafe(n.id)}">` +
          `<div class="kav-note-head">` +
          `<span class="kav-ch-pill">${chTag}</span>` +
          `<span class="kav-note-title" title="${escapeHtmlSafe(n.exerciseTitle)}">${escapeHtmlSafe(n.exerciseTitle)}</span>` +
          `<span class="kav-note-meta">${badgeText}</span>` +
          `</div>` +
          `<div class="kav-note-q">${escapeHtmlSafe(n.questionText)}</div>` +
          choicesPreviewHtml +
          attemptsHtml +
          ansHtml +
          stepsHtml +
          `<textarea class="kav-note-textarea" data-note-id="${escapeHtmlSafe(n.id)}" placeholder="✍️ Ghi chú cách làm / công thức cần nhớ để tự làm lại...">${escapeHtmlSafe(n.userNote || '')}</textarea>` +
          `<div class="kav-note-actions">` +
          `<button class="kav-sub-btn accent" data-note-action="retry" data-note-id="${escapeHtmlSafe(n.id)}">🔁 Mở làm lại</button>` +
          cacheBtnHtml +
          `<button class="kav-sub-btn" data-note-action="toggle_status" data-note-id="${escapeHtmlSafe(n.id)}">${isDone ? '↩️ Ôn lại' : '✅ Đã thuộc'}</button>` +
          `<button class="kav-sub-btn" data-note-action="delete" data-note-id="${escapeHtmlSafe(n.id)}" title="Xóa ghi chú">🗑️</button>` +
          `</div>` +
          `</div>`
        );
      })
      .join('');
  }

  function populateGeminiModelOptions(selectEl, extraRemoteModels = []) {
    if (!selectEl) return;
    const curated = window.KAVGeminiSolver?.ALLOWED_MODELS || [
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Mặc định • Nhanh & Rẻ)' },
      { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' },
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
      { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
      { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' }
    ];
    const seen = new Set();
    const opts = [];
    for (const m of curated) {
      seen.add(m.id);
      opts.push(`<option value="${escapeHtmlSafe(m.id)}">${escapeHtmlSafe(m.label || m.id)}</option>`);
    }
    for (const rm of extraRemoteModels || []) {
      if (!rm?.id || seen.has(rm.id)) continue;
      seen.add(rm.id);
      opts.push(`<option value="${escapeHtmlSafe(rm.id)}">☁️ ${escapeHtmlSafe(rm.id)}</option>`);
    }
    opts.push(`<option value="__custom__">✏️ Tự nhập mã model khác...</option>`);
    selectEl.innerHTML = opts.join('');
    if (state.geminiModel && (seen.has(state.geminiModel) || state.geminiModel === '__custom__')) {
      selectEl.value = state.geminiModel;
    } else {
      selectEl.value = 'gemini-3.5-flash-lite';
    }
  }

  function buildOverlay() {
    if (document.getElementById('kav-auto-overlay')) return;

    let veil = document.getElementById('kav-night-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'kav-night-veil';
      veil.innerHTML =
        '<div>🌙 <b>Chế độ Treo Máy Tiết Kiệm Pin đang bật</b><br/>Hệ thống vẫn đang giải 100% Toán 11 &amp; Toán 12 (0 Gợi ý), Auto Ôn tập &amp; Video bên dưới. Bấm nút 🌙 trên thanh KAV để sáng lại.</div>';
      document.body.appendChild(veil);
    }

    const root = document.createElement('div');
    root.id = 'kav-auto-overlay';
    if (state.minimized && root.classList && typeof root.classList.add === 'function') {
      root.classList.add('kav-minimized');
    }

    const curTab = ['ctrl', 'parallel', 'list', 'stats', 'notes', 'ai', 'console'].includes(state.activeTab) ? state.activeTab : 'ctrl';
    root.innerHTML = `
      <div class="kav-header" id="kav-drag-handle">
        <div class="kav-brand">
          <span class="kav-dot" id="kav-status-dot"></span>
          <div class="kav-title-stack">
            <div class="kav-title-row">
              <span class="kav-title-main">👑 KAV Pro v10.0</span>
              <span class="kav-hdr-pct" id="kav-hdr-pct">KAV 0%</span>
            </div>
            <span class="kav-mini-summary" id="kav-mini-summary">00:00:00 • Sẵn sàng</span>
          </div>
        </div>
        <div class="kav-header-btns">
          <button class="kav-icon-btn kav-mini-play" id="kav-mini-play-btn" title="Chạy / Tạm dừng">▶</button>
          <button class="kav-icon-btn" id="kav-skip-wait-btn" title="Làm ngay câu này">⚡</button>
          <button class="kav-icon-btn" id="kav-next-ex-btn" title="Mục kế tiếp">⏭</button>
          <button class="kav-icon-btn" id="kav-zoom-out-btn" title="Thu nhỏ kích thước Popup">A−</button>
          <button class="kav-icon-btn" id="kav-zoom-in-btn" title="Phóng to kích thước Popup">A+</button>
          <button class="kav-icon-btn" id="kav-hdr-note-btn" title="Ghi chú câu hiện tại vào Sổ tay">📝</button>
          <button class="kav-icon-btn" id="kav-hdr-scan-btn" title="Quét cạn tiến độ toàn khóa KAV">🔄</button>
          <button class="kav-icon-btn" id="kav-expand-btn" title="Mở rộng / Thu vừa chiều ngang">⤢</button>
          <button class="kav-icon-btn" id="kav-night-btn" title="Tối màn hình tiết kiệm pin">🌙</button>
          <button class="kav-icon-btn" id="kav-min-btn" title="Thu gọn / Mở rộng">−</button>
        </div>
      </div>

      <div class="kav-worker-banner" id="kav-worker-banner">
        <span id="kav-worker-banner-txt">⚡ Luồng Song Song</span>
        <button type="button" class="kav-sub-btn" id="kav-worker-detach-btn" style="padding:2px 6px; font-size:9.5px;">⏹ Dừng luồng</button>
      </div>

      <div class="kav-tabs-bar" id="kav-tabs-bar">
        <button class="kav-tab-btn ${curTab === 'ctrl' ? 'active' : ''}" data-tab="ctrl">▶ Chạy</button>
        <button class="kav-tab-btn ${curTab === 'parallel' ? 'active' : ''}" data-tab="parallel" id="kav-tab-parallel-btn">⚡ Luồng</button>
        <button class="kav-tab-btn ${curTab === 'list' ? 'active' : ''}" data-tab="list">📚 Khóa</button>
        <button class="kav-tab-btn ${curTab === 'stats' ? 'active' : ''}" data-tab="stats">📊 TKê</button>
        <button class="kav-tab-btn ${curTab === 'notes' ? 'active' : ''}" data-tab="notes" id="kav-tab-notes-btn">📝 Note</button>
        <button class="kav-tab-btn ${curTab === 'ai' ? 'active' : ''}" data-tab="ai">🤖 Cài đặt</button>
        <button class="kav-tab-btn ${curTab === 'console' ? 'active' : ''}" data-tab="console">🖥️ Log</button>
      </div>

      <div class="kav-body">
        <!-- TAB 1: CONTROL -->
        <div class="kav-tab-pane ${curTab === 'ctrl' ? 'active' : ''}" id="kav-pane-ctrl">
          <div class="kav-timer-card">
            <div class="kav-timer-row">
              <span class="kav-timer-label" id="kav-cur-item-lbl">⏱ Đã treo học • Đang đồng bộ KAV</span>
              <span class="kav-timer-val" id="kav-elapsed">00:00:00</span>
            </div>
            <div class="kav-status-text" id="kav-status-msg">${escapeHtmlSafe(currentStatus)}</div>
            <div class="kav-progress-track">
              <div class="kav-progress-bar" id="kav-progress-bar"></div>
            </div>
          </div>

          <div class="kav-pill-strip">
            <span class="kav-badge-pill ok" id="kav-pill-nohint">🛡️ 0 Gợi ý</span>
            <span class="kav-badge-pill" id="kav-pill-kavitem">📌 Mục này: 0%</span>
            <span class="kav-badge-pill ai" id="kav-pill-ai">🤖 AI: Chưa gắn Key</span>
            <span class="kav-badge-pill warn" id="kav-pill-sched" style="display:none;">⏰ Tắt</span>
          </div>

          <div class="kav-math-preview" id="kav-math-preview">${escapeHtmlSafe(currentMathPreview)}</div>

          <div class="kav-stats-grid">
            <div class="kav-stat-box">
              <div class="kav-stat-num accent" id="kav-stat-solved">0</div>
              <div class="kav-stat-lbl">Câu đúng</div>
            </div>
            <div class="kav-stat-box">
              <div class="kav-stat-num sky" id="kav-stat-articles">0</div>
              <div class="kav-stat-lbl">Ôn tập</div>
            </div>
            <div class="kav-stat-box">
              <div class="kav-stat-num" id="kav-stat-videos">0</div>
              <div class="kav-stat-lbl">Video</div>
            </div>
            <div class="kav-stat-box">
              <div class="kav-stat-num violet" id="kav-stat-loops">0</div>
              <div class="kav-stat-lbl">Bộ 100%</div>
            </div>
          </div>

          <div class="kav-controls">
            <div class="kav-route-card">
              <div class="kav-route-head">
                <span>🧭 Lộ trình tự học</span>
                <span class="kav-badge-pill ok" id="kav-route-badge">🔒 Bài đang mở</span>
              </div>
              <div class="kav-route-quick" id="kav-route-quick">
                <button type="button" class="kav-route-chip active" data-scope="single_current" title="Khóa bài / ôn tập / video đang mở">🔒 Bài</button>
                <button type="button" class="kav-route-chip" data-scope="mastery_full_toan10" title="Tinh thông FULL Toán 10 (111 mục hoặc Nhảy cóc 25 mục)">📙 T10</button>
                <button type="button" class="kav-route-chip" data-scope="mastery_full_toan11" title="Tinh thông FULL Toán 11 (124 mục hoặc Nhảy cóc 23 mục)">📗 T11</button>
                <button type="button" class="kav-route-chip" data-scope="mastery_full_toan12" title="Tinh thông FULL Toán 12 (33 mục hoặc Nhảy cóc 8 thi)">👑 T12</button>
                <button type="button" class="kav-route-chip" data-scope="time_farm_integral" title="Auto Cày Thời Gian (Lặp Nguyên hàm gốc)">⏱️ Cày</button>
                <button type="button" class="kav-route-chip" data-scope="current_grade_videos" title="Auto Video Lớp hiện tại (x2 🔇 100% KAV)">🎬 Vid</button>
              </div>
              <div class="kav-mastery-box" id="kav-mastery-box">
                <div class="kav-mastery-opts" id="kav-mastery-opts">
                  <button type="button" class="kav-mastery-opt active" data-strategy="sequential">
                    <span class="kav-mastery-opt-title">1️⃣ Từng bài nhỏ → Cuối</span>
                    <span class="kav-mastery-opt-sub" id="kav-mastery-sub-seq">Mặc định • 33 mục (C1→C3→C4)</span>
                  </button>
                  <button type="button" class="kav-mastery-opt" data-strategy="leapfrog">
                    <span class="kav-mastery-opt-title">2️⃣ Nhảy cóc siêu tốc</span>
                    <span class="kav-mastery-opt-sub" id="kav-mastery-sub-leap">8 bài thi (KT nhỏ → KT lớn)</span>
                  </button>
                </div>
                <div class="kav-mastery-hint" id="kav-mastery-hint">📍 Làm từng bài tập nhỏ → KT nhỏ → KT lớn từ C1 → C3 → C4 (không nhảy sớm vào Thử thách khóa).</div>
              </div>
              <select class="kav-select" id="kav-scope-select" aria-label="Chọn chi tiết lộ trình tự học">
                <optgroup label="🎯 Chính &amp; Cày thời gian">
                  <option value="single_current">🔒 Khóa bài / ôn tập / video đang mở</option>
                  <option value="mastery_full_toan10">📙 Tinh thông FULL Toán 10 (111 mục / Nhảy cóc 25)</option>
                  <option value="mastery_full_toan11">📗 Tinh thông FULL Toán 11 (124 mục / Nhảy cóc 23)</option>
                  <option value="mastery_full_toan12">👑 Tinh thông FULL Toán 12 (33 mục / Nhảy cóc 8)</option>
                  <option value="time_farm_integral">⏱️ Auto Cày Thời Gian (Lặp Nguyên hàm gốc)</option>
                </optgroup>
                <optgroup label="📙 Toán lớp 10 (Việt Nam) — Full 289 mục">
                  <option value="all_items_toan10">🌟 Học trọn gói Toán 10 A–Z (Đủ 289 mục)</option>
                  <option value="full_toan10">🧮 Chỉ 87 Bài luyện tập Toán 10</option>
                  <option value="articles_toan10">📖 Chỉ 19 Bài ôn tập Toán 10 (Auto lướt)</option>
                  <option value="course_challenge_toan10">🏁 Thử thách toàn khóa Toán 10</option>
                  <option value="t10_chapter_1">C1: Mệnh đề và tập hợp (10 mục)</option>
                  <option value="t10_chapter_2">C2: BPT &amp; Hệ BPT bậc nhất 2 ẩn (12 mục)</option>
                  <option value="t10_chapter_3">C3: Hệ thức lượng trong tam giác (7 mục)</option>
                  <option value="t10_chapter_4">C4: Vectơ (14 mục)</option>
                  <option value="t10_chapter_5">C5: Mẫu số liệu không ghép nhóm (16 mục)</option>
                  <option value="t10_chapter_6">C6: Hàm số, đồ thị và ứng dụng (26 mục)</option>
                  <option value="t10_chapter_7">C7: Phương pháp tọa độ mặt phẳng Oxy (12 mục)</option>
                  <option value="t10_chapter_8">C8: Đại số tổ hợp (7 mục)</option>
                  <option value="t10_chapter_9">C9: Xác suất theo định nghĩa cổ điển (6 mục)</option>
                  <option value="t10_chapter_10">C10: Quy nạp &amp; Nhị thức Newton (1 mục)</option>
                </optgroup>
                <optgroup label="📗 Toán lớp 11 (Việt Nam) — Full 330 mục">
                  <option value="all_items_toan11">🌟 Học trọn gói Toán 11 A–Z (Đủ 330 mục)</option>
                  <option value="full_toan11">🧮 Chỉ 103 Bài luyện tập Toán 11</option>
                  <option value="articles_toan11">📖 Chỉ 26 Bài ôn tập Toán 11 (Auto lướt)</option>
                  <option value="course_challenge_toan11">🏁 Thử thách toàn khóa Toán 11</option>
                  <option value="t11_chapter_1">C1: Lượng giác &amp; PT lượng giác (11 mục)</option>
                  <option value="t11_chapter_2">C2: Dãy số, CSC &amp; CSN (19 mục)</option>
                  <option value="t11_chapter_3">C3: Mẫu số liệu ghép nhóm (5 mục)</option>
                  <option value="t11_chapter_4">C4: Quan hệ song song 3D (1 mục)</option>
                  <option value="t11_chapter_5">C5: Giới hạn &amp; Hàm số liên tục (28 mục)</option>
                  <option value="t11_chapter_6">C6: Hàm số mũ &amp; Lôgarit (28 mục)</option>
                  <option value="t11_chapter_7">C7: Quan hệ vuông góc 3D (1 mục)</option>
                  <option value="t11_chapter_8">C8: Các quy tắc tính xác suất (6 mục)</option>
                  <option value="t11_chapter_9">C9: Đạo hàm (25 mục)</option>
                </optgroup>
                <optgroup label="📘 Toán lớp 12 (Việt Nam) — Full 91 mục">
                  <option value="all_items_toan12">🌟 Học trọn gói Toán 12 A–Z (Đủ 91 mục)</option>
                  <option value="chapter_1">📗 Chương 1: Ứng dụng đạo hàm (7 mục)</option>
                  <option value="chapter_3">📘 Chương 3: Nguyên hàm &amp; Tích phân (19 mục)</option>
                  <option value="chapter_4">📙 Chương 4: Xác suất có điều kiện (7 mục)</option>
                  <option value="full_toan12">🧮 Chỉ 25 Bài luyện tập Toán 12</option>
                  <option value="articles_toan12">📖 Chỉ 11 Bài ôn tập Toán 12 (Auto lướt)</option>
                  <option value="course_challenge_toan12">🏁 Chỉ làm Thử thách toàn khóa Toán 12</option>
                  <option value="sidebar_auto">🔀 Chạy tuần tự theo cột Sidebar trái</option>
                </optgroup>
                <optgroup label="🎬 Auto Video Toán 6–12 (x2 🔇 100% KAV)">
                  <option value="current_grade_videos">🎬 Auto Video Lớp hiện tại</option>
                  <option value="videos_lop_12">📘 Video Toán Lớp 12 (46 video)</option>
                  <option value="videos_lop_11">📗 Video Toán Lớp 11 (179 video)</option>
                  <option value="videos_lop_10">📙 Video Toán Lớp 10 (158 video)</option>
                  <option value="videos_lop_9">📕 Video Toán Lớp 9 (100 video)</option>
                  <option value="videos_lop_8">📒 Video Toán Lớp 8 (78 video)</option>
                  <option value="videos_lop_7">📓 Video Toán Lớp 7 (116 video)</option>
                  <option value="videos_lop_6">📔 Video Toán Lớp 6 (93 video)</option>
                  <option value="videos_all_6_12">🌟 Toàn bộ Video Lớp 6 → 12 (770 video)</option>
                </optgroup>
              </select>
            </div>

            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-mode-select">Chế độ xử lý</label>
                <select class="kav-select" id="kav-mode-select">
                  <option value="solve_100_mastery">🏆 Giải 100% (0 Gợi ý)</option>
                  <option value="time_farm_integral">⏱️ Auto Cày Thời Gian (Nguyên hàm gốc)</option>
                  <option value="article_auto_100">📖 Auto lướt Bài ôn tập</option>
                  <option value="video_auto_100">🎬 Auto Video x2 🔇</option>
                  <option value="skip_only">⏭️ Bỏ qua nhanh</option>
                </select>
              </div>
              <div class="kav-field">
                <label>Nghĩ mỗi câu (Min–Max s)</label>
                <div class="kav-inline-inputs">
                  <input type="number" class="kav-input" id="kav-min-sec" min="0" max="115" step="1" value="5" />
                  <input type="number" class="kav-input" id="kav-max-sec" min="0" max="120" step="1" value="15" />
                </div>
              </div>
            </div>

            <div class="kav-presets-row" id="kav-presets-row">
              <button type="button" class="kav-preset-btn" data-min="0" data-max="1" title="Chạy cấp bách siêu tốc 0ms chờ — giải & qua câu tức thì!">⚡ 0–1s Siêu tốc</button>
              <button type="button" class="kav-preset-btn active" data-min="5" data-max="15">🚀 5–15s</button>
              <button type="button" class="kav-preset-btn" data-min="15" data-max="30">⏱ 15–30s</button>
              <button type="button" class="kav-preset-btn" data-min="30" data-max="60">🐢 30–60s</button>
            </div>

            <label class="kav-check-row">
              <input type="checkbox" id="kav-req-100" checked />
              <span>🏆 Bắt buộc tiến độ KAV đạt <b>100%</b> mới qua bài kế tiếp</span>
            </label>

            <details class="kav-sched-details" id="kav-sched-details">
              <summary>
                <span>⏰ Hẹn giờ tự động dừng (Đếm ngược / Ngày giờ)</span>
                <span id="kav-sched-badge" style="color:#94a3b8; font-size:10px; font-weight:700;">Tắt ▾</span>
              </summary>
              <div class="kav-sched-body">
                <div class="kav-sched-modes" id="kav-sched-modes">
                  <button type="button" class="kav-sched-mode-btn active" data-smode="none">⛔ Tắt</button>
                  <button type="button" class="kav-sched-mode-btn" data-smode="duration">⏳ Chạy trong</button>
                  <button type="button" class="kav-sched-mode-btn" data-smode="datetime">📅 Đến ngày/giờ</button>
                </div>

                <div id="kav-sched-dur-panel" style="display:none; flex-direction:column; gap:5px;">
                  <div class="kav-sched-presets" id="kav-sched-dur-presets">
                    <button type="button" class="kav-sched-preset" data-mins="30">30p</button>
                    <button type="button" class="kav-sched-preset" data-mins="60">1 giờ</button>
                    <button type="button" class="kav-sched-preset" data-mins="120">2 giờ</button>
                    <button type="button" class="kav-sched-preset" data-mins="180">3 giờ</button>
                    <button type="button" class="kav-sched-preset" data-mins="360">6 giờ</button>
                  </div>
                  <div class="kav-inline-row">
                    <input type="number" class="kav-input" id="kav-sched-hrs" min="0" max="168" value="1" style="width:54px; text-align:center;" title="Số giờ" />
                    <span style="font-size:10.5px; color:#94a3b8;">giờ</span>
                    <input type="number" class="kav-input" id="kav-sched-mins" min="0" max="59" value="0" style="width:54px; text-align:center;" title="Số phút" />
                    <span style="font-size:10.5px; color:#94a3b8;">phút</span>
                    <button type="button" class="kav-sub-btn accent" id="kav-sched-dur-apply" style="padding:4px 8px; font-size:10.5px; margin-left:auto;">✅ Áp dụng</button>
                  </div>
                </div>

                <div id="kav-sched-dt-panel" style="display:none; flex-direction:column; gap:5px;">
                  <div class="kav-sched-presets" id="kav-sched-dt-presets">
                    <button type="button" class="kav-sched-preset" data-dtpreset="tonight23">🌙 23:00 hôm nay</button>
                    <button type="button" class="kav-sched-preset" data-dtpreset="tomorrow06">🌅 06:00 sáng mai</button>
                    <button type="button" class="kav-sched-preset" data-dtpreset="plus4h">⏱ +4 giờ</button>
                    <button type="button" class="kav-sched-preset" data-dtpreset="plus8h">🛌 +8 giờ</button>
                  </div>
                  <div class="kav-inline-row">
                    <input type="datetime-local" class="kav-input" id="kav-sched-dt-input" style="flex:1; color-scheme:dark;" />
                    <button type="button" class="kav-sub-btn accent" id="kav-sched-dt-apply" style="padding:4px 8px; font-size:10.5px;">✅ Đặt mốc</button>
                  </div>
                </div>

                <div class="kav-sched-live off" id="kav-sched-live">⏰ Chưa hẹn giờ — tool sẽ chạy tới khi xong 100%.</div>
              </div>
            </details>

            <details class="kav-acc-details" id="kav-acc-details">
              <summary>
                <span>🔑 Tài khoản KAV (Auto Đăng nhập / Đổi Acc)</span>
                <span id="kav-acc-badge" style="color:#94a3b8; font-size:10px; font-weight:700;">Mở nhập ▾</span>
              </summary>
              <div class="kav-acc-body">
                <div class="kav-field">
                  <label for="kav-acc-user">Email hoặc Tên đăng nhập KAV</label>
                  <input type="text" class="kav-input" id="kav-acc-user" placeholder="email@example.com hoặc username..." autocomplete="username" />
                </div>
                <div class="kav-field">
                  <label for="kav-acc-pass">Mật khẩu KAV</label>
                  <div class="kav-inline-row">
                    <input type="password" class="kav-input" id="kav-acc-pass" placeholder="Nhập mật khẩu Khan Academy..." autocomplete="current-password" />
                    <button type="button" class="kav-sub-btn" id="kav-acc-pass-eye" title="Hiện / Ẩn mật khẩu">👁</button>
                  </div>
                </div>
                <label class="kav-check-row">
                  <input type="checkbox" id="kav-auto-login-chk" />
                  <span>⚡ Tự động đăng nhập khi phát hiện chưa đăng nhập</span>
                </label>
                <div class="kav-btn-row">
                  <button type="button" class="kav-sub-btn accent" id="kav-acc-login-btn" style="flex:1;">🔑 Đăng nhập</button>
                  <button type="button" class="kav-sub-btn" id="kav-acc-switch-btn" style="flex:1;">🚪 Đăng xuất &amp; Đổi Acc</button>
                  <button type="button" class="kav-sub-btn" id="kav-acc-save-btn" title="Lưu vào danh sách đổi nhanh">💾</button>
                </div>
                <div class="kav-acc-saved-list" id="kav-acc-saved-list"></div>
              </div>
            </details>
          </div>

          <div class="kav-btn-row">
            <button class="kav-main-btn" id="kav-run-btn">▶ Bắt đầu chạy</button>
            <button class="kav-sub-btn" id="kav-fast-btn" title="Giải ngay câu này">⚡ Ngay</button>
            <button class="kav-sub-btn" id="kav-hop-btn" title="Qua mục kế tiếp">⏭ Kế</button>
            <button class="kav-sub-btn" id="kav-reset-btn" title="Đặt lại đồng hồ phiên">↺</button>
          </div>
        </div>

        <!-- TAB 1B: PARALLEL MULTI-THREAD ORCHESTRATOR -->
        <div class="kav-tab-pane ${curTab === 'parallel' ? 'active' : ''}" id="kav-pane-parallel">
          <div class="kav-card">
            <div class="kav-card-title">
              <span>⚡ Song Song Đa Luồng (Tự Chia Màn Hình)</span>
              <span class="kav-badge-pill ai" id="kav-par-badge">Chưa chạy</span>
            </div>
            <div style="font-size:10.5px; color:#94a3b8; line-height:1.35;">
              Tự động mở &amp; <b>chia đều màn hình cửa sổ</b> (2 luồng → chia đôi 50/50 trái–phải, 4 luồng → lưới 2×2, 6 luồng → 3×2) để <b>mọi Video &amp; Bài tập đều hiện trực tiếp trên màn ảnh cùng lúc</b> và tính 100%!
            </div>
            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-par-mode">Chế độ Song Song</label>
                <select class="kav-select" id="kav-par-mode">
                  <option value="parallel_videos">🎬 Video song song (Chia màn hình)</option>
                  <option value="parallel_hybrid">🚀 Hỗn hợp (Bài tập + Video)</option>
                  <option value="parallel_exercises">🧮 Bài tập song song (Toán 12)</option>
                </select>
              </div>
              <div class="kav-field">
                <label for="kav-par-layout">Kiểu chia màn hình</label>
                <select class="kav-select" id="kav-par-layout">
                  <option value="auto_grid">🪟 Tự chia đôi / Lưới 2×2 (Khuyên dùng)</option>
                  <option value="columns">↔️ Chia cột dọc cạnh nhau</option>
                  <option value="tabs_only">📑 Chung 1 cửa sổ (Nhiều tab)</option>
                </select>
              </div>
            </div>
            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-par-ex-n">Số luồng Bài tập (1–6)</label>
                <input type="number" class="kav-input" id="kav-par-ex-n" min="1" max="6" value="2" />
              </div>
              <div class="kav-field">
                <label for="kav-par-vid-n">Số luồng Video (1–6)</label>
                <input type="number" class="kav-input" id="kav-par-vid-n" min="1" max="6" value="2" />
              </div>
            </div>
            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-par-ex-scope">Nguồn Bài tập</label>
                <select class="kav-select" id="kav-par-ex-scope">
                  <option value="mastery_full_toan10">📙 Full T10 (111 bài/thi)</option>
                  <option value="mastery_leapfrog_toan10">⚡ Nhảy cóc Full T10 (25 mục)</option>
                  <option value="full_toan10">🧮 87 Bài luyện tập Toán 10</option>
                  <option value="articles_toan10">📖 19 Bài ôn tập Toán 10</option>
                  <option value="mastery_full_toan11">📗 Full T11 (124 bài/thi)</option>
                  <option value="mastery_leapfrog_toan11">⚡ Nhảy cóc Full T11 (23 mục)</option>
                  <option value="full_toan11">🧮 103 Bài luyện tập Toán 11</option>
                  <option value="articles_toan11">📖 26 Bài ôn tập Toán 11</option>
                  <option value="mastery_full_toan12" selected>👑 Full T12 (33 bài/thi)</option>
                  <option value="mastery_leapfrog_toan12">⚡ Nhảy cóc Full T12 (8 thi)</option>
                  <option value="full_toan12">🧮 25 Bài luyện tập Toán 12</option>
                  <option value="articles_toan12">📖 11 Bài ôn tập Toán 12</option>
                  <option value="chapter_1">📗 T12 Chương 1</option>
                  <option value="chapter_3">📘 T12 Chương 3</option>
                  <option value="chapter_4">📙 T12 Chương 4</option>
                </select>
              </div>
              <div class="kav-field">
                <label for="kav-par-vid-scope">Nguồn Video</label>
                <select class="kav-select" id="kav-par-vid-scope">
                  <option value="videos_lop_12">📘 Video Toán 12 (46)</option>
                  <option value="videos_lop_11">📗 Video Toán 11 (179)</option>
                  <option value="videos_lop_10">📙 Video Toán 10 (158)</option>
                  <option value="videos_lop_9">📕 Video Toán 9 (100)</option>
                  <option value="videos_all_6_12">🌟 Toàn bộ L6–12 (770)</option>
                </select>
              </div>
            </div>
            <div class="kav-inline-row" style="justify-content:space-between;">
              <label class="kav-check-row" style="flex:1;">
                <input type="checkbox" id="kav-par-autofocus" checked />
                <span>👁️ Tự giữ hiển thị / đảo tab Video mỗi</span>
              </label>
              <input type="number" class="kav-input" id="kav-par-rotate-sec" min="4" max="25" value="8" style="width:48px; text-align:center;" />
              <span style="font-size:10.5px; color:#94a3b8;">giây</span>
            </div>
            <div class="kav-btn-row">
              <button type="button" class="kav-main-btn" id="kav-par-start-btn">🪟 Chia đôi 2 cửa sổ &amp; Chạy</button>
              <button type="button" class="kav-sub-btn accent" id="kav-par-retile-btn" title="Sắp xếp chia lại vị trí các cửa sổ song song">📐 Chia lại</button>
              <button type="button" class="kav-sub-btn" id="kav-par-stop-btn" title="Dừng giao bài mới">⏹</button>
              <button type="button" class="kav-sub-btn" id="kav-par-close-btn" title="Đóng toàn bộ cửa sổ/tab luồng">🧹</button>
            </div>
            <div class="kav-ai-status" id="kav-par-status">💡 Mặc định: tự mở &amp; chia đều cửa sổ lên màn hình (tự bỏ qua bài/video đã 100%).</div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span>📋 Các luồng đang chạy</span>
              <span id="kav-par-progress" style="color:#34d399; font-size:10.5px;">0/0 xong</span>
            </div>
            <div class="kav-parallel-list" id="kav-par-workers-list">
              <div style="text-align:center; color:#64748b; font-size:10.5px; padding:8px;">Chưa có luồng song song nào đang chạy.</div>
            </div>
          </div>
        </div>

        <!-- TAB 2: FULL EXHAUSTIVE COURSE CATALOG -->
        <div class="kav-tab-pane ${curTab === 'list' ? 'active' : ''}" id="kav-pane-list">
          <div class="kav-vlist-head">
            <span id="kav-vlist-head-text">📚 Đang quét cạn toàn khóa Toán 12...</span>
            <button class="kav-sub-btn accent" id="kav-scan-btn" style="padding:3px 7px; font-size:10.5px;">🔄 Quét cạn</button>
          </div>

          <div id="kav-vlist-audit-bar" style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:5px 8px; border-radius:8px; background:rgba(15,23,42,0.75); border:1px solid rgba(56,189,248,0.28); font-size:10px; color:#e2e8f0;">
            <span id="kav-vlist-audit-text" style="flex:1; line-height:1.3;">🛡️ Đang kiểm tra độ Tinh thông 100%...</span>
            <button type="button" class="kav-sub-btn accent" id="kav-vlist-audit-repair-btn" style="padding:3px 7px; font-size:10px; white-space:nowrap;">🔧 Vá lủng</button>
          </div>

          <div class="kav-filter-pills" id="kav-kind-pills">
            <button class="kav-pill-btn active" data-kind="all">Tất cả</button>
            <button class="kav-pill-btn" data-kind="e">🧮 Bài tập</button>
            <button class="kav-pill-btn" data-kind="qt">🏆 Quiz/Test</button>
            <button class="kav-pill-btn" data-kind="a">📖 Ôn tập</button>
            <button class="kav-pill-btn" data-kind="v">🎬 Video</button>
          </div>

          <div class="kav-inline-row">
            <select class="kav-select" id="kav-cat-grade" style="flex:1.3;">
              <option value="toan10">Toán 10 Full (289 mục)</option>
              <option value="toan11">Toán 11 Full (330 mục)</option>
              <option value="toan12">Toán 12 Full (91 mục)</option>
              <option value="videos_lop_11">Video Lớp 11 (179 • 18g11p)</option>
              <option value="videos_lop_10">Video Lớp 10 (158 • 15g08p)</option>
              <option value="videos_lop_9">Video Lớp 9 (100 • 9g10p)</option>
              <option value="videos_lop_8">Video Lớp 8 (78 • 6g52p)</option>
              <option value="videos_lop_7">Video Lớp 7 (116 • 8g34p)</option>
              <option value="videos_lop_6">Video Lớp 6 (93 • 6g49p)</option>
              <option value="videos_all_6_12">Tất cả Video L6–12 (770 • 69g30p)</option>
            </select>
            <select class="kav-select" id="kav-cat-chapter" style="flex:0.85;">
              <option value="all">Mọi chương</option>
              <option value="1">Chương 1</option>
              <option value="2">Chương 2</option>
              <option value="3">Chương 3</option>
              <option value="4">Chương 4</option>
              <option value="5">Chương 5</option>
              <option value="6">Chương 6</option>
              <option value="7">Chương 7</option>
              <option value="8">Chương 8</option>
              <option value="9">Chương 9</option>
              <option value="10">Chương 10</option>
            </select>
            <select class="kav-select" id="kav-cat-status" style="flex:0.85;">
              <option value="all">Tất cả</option>
              <option value="todo">Chưa xong</option>
              <option value="done">Đã 100%</option>
            </select>
          </div>

          <input type="text" class="kav-input" id="kav-vlist-search" placeholder="🔍 Tìm bài tập, bài ôn tập, quiz, video (VD: tích phân, bayes, C3)..." />
          <div class="kav-vlist-box" id="kav-vlist-box"></div>
        </div>

        <!-- TAB 3: AUTO-SAVED DETAILED ANALYTICS -->
        <div class="kav-tab-pane ${curTab === 'stats' ? 'active' : ''}" id="kav-pane-stats">
          <div class="kav-inline-row" style="justify-content:space-between;">
            <span style="font-size:10.5px; color:#38bdf8; font-weight:600;" id="kav-stats-account">👤 Đang nhận diện tài khoản...</span>
            <div class="kav-inline-row">
              <button class="kav-sub-btn accent" id="kav-stats-sync-btn" style="padding:3px 7px; font-size:10.5px;">🔄 Đồng bộ</button>
              <button class="kav-sub-btn" id="kav-stats-export-btn" style="padding:3px 7px; font-size:10.5px;">📥 JSON</button>
            </div>
          </div>
          <div style="font-size:10px; color:#94a3b8; margin-top:-2px;" id="kav-stats-saved-at">💾 Tự động lưu tiến độ theo từng tài khoản KAV</div>

          <div class="kav-grade-tabs" id="kav-stats-grade-tabs">
            <button type="button" class="kav-grade-tab" data-grade="10">📙 Toán 10</button>
            <button type="button" class="kav-grade-tab" data-grade="11">📗 Toán 11</button>
            <button type="button" class="kav-grade-tab active" data-grade="12">📘 Toán 12</button>
          </div>

          <div class="kav-eta-box" id="kav-eta-card">
            <div class="kav-card-title">
              <span>⏱️ Ước lượng thời gian chạy tool</span>
              <span class="kav-eta-finish" id="kav-eta-finish">Đang tính...</span>
            </div>
            <div class="kav-eta-main">
              <span class="kav-eta-val" id="kav-eta-val">~0p</span>
            </div>
            <div class="kav-eta-sub" id="kav-eta-sub">Đang tính toán ước lượng theo tốc độ &amp; lộ trình hiện tại...</div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span>🎬 Tổng thời lượng Video các Khối (Lớp 6 → 12)</span>
              <span class="kav-badge-pill ok" id="kav-vstats-total-badge">770 vid • 69g 30p</span>
            </div>
            <div id="kav-vstats-table-wrap"></div>
            <div class="kav-vunit-list" id="kav-vstats-unit-box"></div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span id="kav-stats-course-title">🎓 Tiến độ toàn khóa Toán 12 (Tự nhận biết KAV)</span>
              <strong style="color:#34d399; font-size:14px;" id="kav-stats-overall-pct">0%</strong>
            </div>
            <div style="font-size:10.5px; color:#94a3b8;" id="kav-stats-overall-sub">Đang quét tiến độ...</div>
            <div class="kav-progress-track"><div class="kav-progress-bar" id="kav-stats-overall-bar"></div></div>

            <div class="kav-stats-grid" style="margin-top:4px;">
              <div class="kav-stat-box"><div class="kav-stat-num accent" id="kav-stats-kind-e">0/25</div><div class="kav-stat-lbl">🧮 Bài tập</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num violet" id="kav-stats-kind-qt">0/9</div><div class="kav-stat-lbl">🏆 Quiz/Test</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num sky" id="kav-stats-kind-a">0/11</div><div class="kav-stat-lbl">📖 Ôn tập</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num" id="kav-stats-kind-v">0/46</div><div class="kav-stat-lbl">🎬 Video</div></div>
            </div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title"><span>📂 Chi tiết theo từng Chương</span></div>
            <div id="kav-stats-chapter-bars" style="display:flex; flex-direction:column; gap:6px;"></div>
          </div>

          <div class="kav-card" id="kav-mastery-audit-card">
            <div class="kav-card-title">
              <span>🛡️ Kiểm tra &amp; Vá lủng 100% Tinh thông</span>
              <button type="button" class="kav-sub-btn accent" id="kav-stats-audit-repair-btn" style="padding:2px 7px; font-size:10px;">🔧 Vá lủng (KT lớn)</button>
            </div>
            <div id="kav-stats-audit-summary" style="font-size:10.5px; color:#cbd5e1; line-height:1.35;">Đang kiểm tra từng kỹ năng...</div>
          </div>

          <div class="kav-card" id="kav-err-stats-card">
            <div class="kav-card-title">
              <span>📉 Thống kê số lần sai &amp; Bài hay sai</span>
            </div>
            <div class="kav-stats-grid-3" style="margin-bottom:4px;">
              <div class="kav-stat-box"><div class="kav-stat-num" style="color:#fda4af;" id="kav-stats-wrong-total">0</div><div class="kav-stat-lbl">Tổng lần sai</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num" style="color:#fcd34d;" id="kav-stats-wrong-today">0</div><div class="kav-stat-lbl">Sai hôm nay</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num" style="color:#c4b5fd;" id="kav-stats-wrong-rate">0%</div><div class="kav-stat-lbl">Tỷ lệ sai</div></div>
            </div>
            <div id="kav-stats-wrong-breakdown" style="font-size:10px; color:#94a3b8; line-height:1.4; margin-bottom:4px;"></div>
            <div class="kav-history-box" id="kav-stats-wrong-top" style="max-height:110px;"></div>
          </div>

          <div class="kav-stats-grid-3">
            <div class="kav-stat-box"><div class="kav-stat-num accent" id="kav-stats-acc">100%</div><div class="kav-stat-lbl">Đúng lần đầu</div></div>
            <div class="kav-stat-box"><div class="kav-stat-num violet" id="kav-stats-gemini">0</div><div class="kav-stat-lbl">🤖 Gemini giải</div></div>
            <div class="kav-stat-box"><div class="kav-stat-num sky" id="kav-stats-streak">0🔥</div><div class="kav-stat-lbl">Chuỗi cao nhất</div></div>
          </div>

          <div class="kav-inline-inputs">
            <div class="kav-stat-box"><div class="kav-stat-num" id="kav-stats-today-time">00:00:00</div><div class="kav-stat-lbl">⏱ Hôm nay</div></div>
            <div class="kav-stat-box"><div class="kav-stat-num accent" id="kav-stats-total-time">00:00:00</div><div class="kav-stat-lbl">📅 Tổng tích lũy</div></div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title"><span>🕘 Lịch sử hoàn thành gần đây (Tự lưu)</span></div>
            <div class="kav-history-box" id="kav-stats-history"></div>
          </div>
        </div>

        <!-- TAB 4: WRONG-QUESTION NOTEBOOK & RETRY -->
        <div class="kav-tab-pane ${curTab === 'notes' ? 'active' : ''}" id="kav-pane-notes">
          <div class="kav-vlist-head">
            <span id="kav-notes-head-text">📝 Sổ tay Câu sai: 0 cần ôn / 0 tổng</span>
            <div class="kav-inline-row">
              <button class="kav-sub-btn accent" id="kav-note-add-cur" style="padding:3px 6px; font-size:10px;" title="Lưu câu đang mở vào sổ tay">➕ Ghi</button>
              <button class="kav-sub-btn" id="kav-note-export-md" style="padding:3px 6px; font-size:10px;" title="Xuất sổ tay chi tiết ra file Markdown để ôn & train model">📥 .md</button>
              <button class="kav-sub-btn" id="kav-note-export-json" style="padding:3px 6px; font-size:10px;" title="Xuất dữ liệu câu sai chuẩn JSON để train model">📦 .json</button>
              <button class="kav-sub-btn" id="kav-note-clear-done" style="padding:3px 6px; font-size:10px;" title="Xóa các câu đã đánh dấu thuộc">🧹</button>
            </div>
          </div>

          <div id="kav-notes-err-bar" style="font-size:10px; color:#cbd5e1; background:rgba(15,23,42,0.7); border:1px solid rgba(251,113,133,0.28); border-radius:7px; padding:5px 8px; line-height:1.35;">📉 Chưa có câu sai nào. Cứ sai lần đầu (1×) hệ thống sẽ tự lưu chi tiết!</div>

          <div class="kav-filter-pills" id="kav-notes-filter-pills">
            <button class="kav-pill-btn active" data-nf="all">Tất cả</button>
            <button class="kav-pill-btn" data-nf="todo">🔴 Cần ôn lại</button>
            <button class="kav-pill-btn" data-nf="reviewed">✅ Đã thuộc</button>
          </div>

          <div class="kav-filter-pills" id="kav-notes-grade-pills">
            <button class="kav-pill-btn active" data-ng="all">Mọi khối</button>
            <button class="kav-pill-btn" data-ng="10">📙 T10</button>
            <button class="kav-pill-btn" data-ng="11">📗 T11</button>
            <button class="kav-pill-btn" data-ng="12">📘 T12</button>
          </div>

          <div class="kav-notes-list" id="kav-notes-list"></div>
        </div>

        <!-- TAB 5: GEMINI AI & SETTINGS -->
        <div class="kav-tab-pane ${curTab === 'ai' ? 'active' : ''}" id="kav-pane-ai">
          <div class="kav-card">
            <div class="kav-card-title">
              <span>📐 Kích thước &amp; Tỉ lệ Popup (Kéo góc ↘ hoặc chỉnh nhanh)</span>
              <span class="kav-badge-pill" id="kav-size-lbl">100% • 405px</span>
            </div>
            <div class="kav-size-pills" id="kav-size-pills">
              <button type="button" class="kav-preset-btn" data-scale="0.85">S (85%)</button>
              <button type="button" class="kav-preset-btn active" data-scale="1">M (100%)</button>
              <button type="button" class="kav-preset-btn" data-scale="1.15">L (115%)</button>
              <button type="button" class="kav-preset-btn" data-scale="1.3">XL (130%)</button>
            </div>
            <div class="kav-field">
              <label for="kav-width-slider">Chiều rộng khung Popup (320px – 720px)</label>
              <input type="range" id="kav-width-slider" min="320" max="720" step="10" value="405" style="width:100%; accent-color:#38bdf8;" />
            </div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span>🤖 Cấu hình Gemini API (Người dùng tự gắn)</span>
              <span class="kav-badge-pill ai">Multimodal</span>
            </div>

            <div class="kav-field">
              <label for="kav-gemini-key">Gemini API Key (AIza...)</label>
              <div class="kav-inline-row">
                <input type="password" class="kav-input" id="kav-gemini-key" placeholder="Dán API Key lấy từ aistudio.google.com..." autocomplete="off" />
                <button class="kav-sub-btn" id="kav-gemini-eye" title="Hiện / Ẩn API Key">👁</button>
              </div>
            </div>

            <div class="kav-field">
              <label for="kav-gemini-model">Model Gemini được phép</label>
              <select class="kav-select" id="kav-gemini-model"></select>
            </div>

            <div class="kav-field" id="kav-gemini-custom-wrap" style="display:none;">
              <label for="kav-gemini-custom-model">Mã Model tùy chỉnh</label>
              <input type="text" class="kav-input" id="kav-gemini-custom-model" placeholder="VD: gemini-3.5-flash-lite" />
            </div>

            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-gemini-mode">Chiến lược AI</label>
                <select class="kav-select" id="kav-gemini-mode">
                  <option value="fallback">⚡ Dự phòng (Solver 100% + AI backup)</option>
                  <option value="primary">🤖 Ưu tiên Gemini giải trước</option>
                  <option value="off">⛔ Tắt gọi API</option>
                </select>
              </div>
              <div class="kav-field">
                <label for="kav-gemini-thinking">Mức suy luận</label>
                <select class="kav-select" id="kav-gemini-thinking">
                  <option value="minimal">Minimal (Siêu nhanh)</option>
                  <option value="low">Low (Khuyên dùng)</option>
                  <option value="medium">Medium (Toán dài)</option>
                  <option value="high">High (Tối đa)</option>
                </select>
              </div>
            </div>

            <div class="kav-btn-row">
              <button class="kav-sub-btn accent" id="kav-gemini-test-btn" style="flex:1;">🧪 Test Key & Tải DS Model</button>
              <button class="kav-sub-btn" id="kav-gemini-save-btn">💾 Lưu Key</button>
            </div>
            <div class="kav-ai-status" id="kav-ai-status">💡 Mặc định dùng bộ giải Toán 12 cục bộ 100% không cần Key. Gắn API Key (mặc định <b>gemini-3.5-flash-lite</b>) để hỗ trợ thêm câu lạ/đồ thị!</div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title"><span>⚙️ Bảo vệ & Tự động hóa</span></div>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-never-hints" checked />
              <span>🛡️ <b>KHÔNG BAO GIỜ dùng Gợi ý</b> để giải bài (Giải thẳng 100%)</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-auto-hint-5" />
              <span>🚨 (Tùy chọn • Mặc định TẮT) Sai quá <input type="number" class="kav-input" id="kav-max-wrong-5" min="2" max="10" value="5" style="width:42px; display:inline-block; padding:1px 4px; text-align:center;" /> lần → <b>Tự ấn Gợi ý, lưu Note &amp; Bỏ qua</b></span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-stop-unknown" />
              <span>🛑 (Tùy chọn • Mặc định TẮT) <b>Dừng tool ngay</b> khi gặp câu hỏi lạ, giải không được</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-auto-learn-5" checked />
              <span>🧠 Tự học đáp án từ Gợi ý sau khi bỏ qua để vòng sau đạt 100%</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-skip-mastered" checked />
              <span>⏭️ Tự bỏ qua bài / video / ôn tập đã đạt <b>100%</b> trên KAV</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-desktop-sb" checked />
              <span>🖥️ Ép Chế độ Máy tính & Luôn mở Sidebar tiến độ KAV</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-keep-awake" checked />
              <span>💡 Giữ sáng màn hình chống tắt máy khi treo học</span>
            </label>
            <div class="kav-inline-inputs" style="margin-top:2px;">
              <div class="kav-field">
                <label for="kav-video-speed">Tốc độ Video</label>
                <select class="kav-select" id="kav-video-speed">
                  <option value="2">2.0x (Khuyên dùng)</option>
                  <option value="1.5">1.5x</option>
                  <option value="1">1.0x</option>
                </select>
              </div>
              <div class="kav-field">
                <label>Bộ nhớ cục bộ</label>
                <button class="kav-sub-btn" id="kav-clear-cache-btn">🗑️ Xóa cache câu</button>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 5: CONSOLE 1S -->
        <div class="kav-tab-pane ${curTab === 'console' ? 'active' : ''}" id="kav-pane-console">
          <div class="kav-con-bar" id="kav-con-bar">
            <button class="kav-con-pill active" data-f="ALL">Tất cả</button>
            <button class="kav-con-pill" data-f="TICK">⏱ 1s</button>
            <button class="kav-con-pill" data-f="GQL">🌐 GQL</button>
            <button class="kav-con-pill" data-f="SOLVE">🧮 Giải</button>
            <button class="kav-con-pill" data-f="AI">🤖 AI</button>
            <button class="kav-con-pill" data-f="ART">📖 Ôn</button>
            <button class="kav-con-pill" id="kav-con-copy" style="margin-left:auto;">📋 Copy</button>
            <button class="kav-con-pill" id="kav-con-clear">🗑️</button>
          </div>
          <div class="kav-console-box" id="kav-console-box"></div>
        </div>
      </div>
      <div class="kav-resize-handle" id="kav-resize-handle" title="Kéo để chỉnh kích thước Popup"></div>
    `;

    document.body.appendChild(root);

    els = {
      root,
      veil,
      dot: root.querySelector('#kav-status-dot'),
      hdrPct: root.querySelector('#kav-hdr-pct'),
      miniSummary: root.querySelector('#kav-mini-summary'),
      miniPlayBtn: root.querySelector('#kav-mini-play-btn'),
      skipWaitBtn: root.querySelector('#kav-skip-wait-btn'),
      nextExBtn: root.querySelector('#kav-next-ex-btn'),
      hdrNoteBtn: root.querySelector('#kav-hdr-note-btn'),
      hdrScanBtn: root.querySelector('#kav-hdr-scan-btn'),
      tabNotesBtn: root.querySelector('#kav-tab-notes-btn'),
      expandBtn: root.querySelector('#kav-expand-btn'),
      nightBtn: root.querySelector('#kav-night-btn'),
      minBtn: root.querySelector('#kav-min-btn'),
      curItemLbl: root.querySelector('#kav-cur-item-lbl'),
      elapsed: root.querySelector('#kav-elapsed'),
      statusMsg: root.querySelector('#kav-status-msg'),
      progressBar: root.querySelector('#kav-progress-bar'),
      pillNoHint: root.querySelector('#kav-pill-nohint'),
      pillKavItem: root.querySelector('#kav-pill-kavitem'),
      pillAi: root.querySelector('#kav-pill-ai'),
      pillSched: root.querySelector('#kav-pill-sched'),
      schedDetails: root.querySelector('#kav-sched-details'),
      schedBadge: root.querySelector('#kav-sched-badge'),
      schedModes: root.querySelector('#kav-sched-modes'),
      schedDurPanel: root.querySelector('#kav-sched-dur-panel'),
      schedDurPresets: root.querySelector('#kav-sched-dur-presets'),
      schedHrs: root.querySelector('#kav-sched-hrs'),
      schedMins: root.querySelector('#kav-sched-mins'),
      schedDurApply: root.querySelector('#kav-sched-dur-apply'),
      schedDtPanel: root.querySelector('#kav-sched-dt-panel'),
      schedDtPresets: root.querySelector('#kav-sched-dt-presets'),
      schedDtInput: root.querySelector('#kav-sched-dt-input'),
      schedDtApply: root.querySelector('#kav-sched-dt-apply'),
      schedLive: root.querySelector('#kav-sched-live'),
      mathPreview: root.querySelector('#kav-math-preview'),
      statSolved: root.querySelector('#kav-stat-solved'),
      statArticles: root.querySelector('#kav-stat-articles'),
      statVideos: root.querySelector('#kav-stat-videos'),
      statLoops: root.querySelector('#kav-stat-loops'),
      routeBadge: root.querySelector('#kav-route-badge'),
      routeQuick: root.querySelector('#kav-route-quick'),
      masteryBox: root.querySelector('#kav-mastery-box'),
      masteryOpts: root.querySelector('#kav-mastery-opts'),
      masteryHint: root.querySelector('#kav-mastery-hint'),
      scopeSelect: root.querySelector('#kav-scope-select'),
      modeSelect: root.querySelector('#kav-mode-select'),
      minSec: root.querySelector('#kav-min-sec'),
      maxSec: root.querySelector('#kav-max-sec'),
      req100: root.querySelector('#kav-req-100'),
      neverHints: root.querySelector('#kav-never-hints'),
      autoHint5: root.querySelector('#kav-auto-hint-5'),
      stopUnknown: root.querySelector('#kav-stop-unknown'),
      maxWrong5: root.querySelector('#kav-max-wrong-5'),
      autoLearn5: root.querySelector('#kav-auto-learn-5'),
      skipMastered: root.querySelector('#kav-skip-mastered'),
      desktopSb: root.querySelector('#kav-desktop-sb'),
      keepAwake: root.querySelector('#kav-keep-awake'),
      videoSpeed: root.querySelector('#kav-video-speed'),
      clearCacheBtn: root.querySelector('#kav-clear-cache-btn'),
      runBtn: root.querySelector('#kav-run-btn'),
      fastBtn: root.querySelector('#kav-fast-btn'),
      hopBtn: root.querySelector('#kav-hop-btn'),
      resetBtn: root.querySelector('#kav-reset-btn'),
      dragHandle: root.querySelector('#kav-drag-handle'),
      vlistHeadText: root.querySelector('#kav-vlist-head-text'),
      vlistAuditBar: root.querySelector('#kav-vlist-audit-bar'),
      vlistAuditText: root.querySelector('#kav-vlist-audit-text'),
      vlistAuditRepairBtn: root.querySelector('#kav-vlist-audit-repair-btn'),
      scanBtn: root.querySelector('#kav-scan-btn'),
      catGrade: root.querySelector('#kav-cat-grade'),
      catChapter: root.querySelector('#kav-cat-chapter'),
      catStatus: root.querySelector('#kav-cat-status'),
      vlistSearch: root.querySelector('#kav-vlist-search'),
      vlistBox: root.querySelector('#kav-vlist-box'),
      statsAccount: root.querySelector('#kav-stats-account'),
      statsSavedAt: root.querySelector('#kav-stats-saved-at'),
      statsSyncBtn: root.querySelector('#kav-stats-sync-btn'),
      statsExportBtn: root.querySelector('#kav-stats-export-btn'),
      statsGradeTabs: root.querySelector('#kav-stats-grade-tabs'),
      statsCourseTitle: root.querySelector('#kav-stats-course-title'),
      etaVal: root.querySelector('#kav-eta-val'),
      etaFinish: root.querySelector('#kav-eta-finish'),
      etaSub: root.querySelector('#kav-eta-sub'),
      vstatsTotalBadge: root.querySelector('#kav-vstats-total-badge'),
      vstatsTableWrap: root.querySelector('#kav-vstats-table-wrap'),
      vstatsUnitBox: root.querySelector('#kav-vstats-unit-box'),
      statsOverallPct: root.querySelector('#kav-stats-overall-pct'),
      statsOverallSub: root.querySelector('#kav-stats-overall-sub'),
      statsOverallBar: root.querySelector('#kav-stats-overall-bar'),
      statsKindEx: root.querySelector('#kav-stats-kind-e'),
      statsKindQt: root.querySelector('#kav-stats-kind-qt'),
      statsKindArt: root.querySelector('#kav-stats-kind-a'),
      statsKindVid: root.querySelector('#kav-stats-kind-v'),
      statsChapterBars: root.querySelector('#kav-stats-chapter-bars'),
      statsAuditSummary: root.querySelector('#kav-stats-audit-summary'),
      statsAuditRepairBtn: root.querySelector('#kav-stats-audit-repair-btn'),
      statsWrongTotal: root.querySelector('#kav-stats-wrong-total'),
      statsWrongToday: root.querySelector('#kav-stats-wrong-today'),
      statsWrongRate: root.querySelector('#kav-stats-wrong-rate'),
      statsWrongBreakdown: root.querySelector('#kav-stats-wrong-breakdown'),
      statsWrongTopBox: root.querySelector('#kav-stats-wrong-top'),
      statsAccPct: root.querySelector('#kav-stats-acc'),
      statsGeminiCount: root.querySelector('#kav-stats-gemini'),
      statsBestStreak: root.querySelector('#kav-stats-streak'),
      statsTodayTime: root.querySelector('#kav-stats-today-time'),
      statsTotalTime: root.querySelector('#kav-stats-total-time'),
      statsHistoryBox: root.querySelector('#kav-stats-history'),
      notesHeadText: root.querySelector('#kav-notes-head-text'),
      notesErrBar: root.querySelector('#kav-notes-err-bar'),
      noteAddCurBtn: root.querySelector('#kav-note-add-cur'),
      noteExportMdBtn: root.querySelector('#kav-note-export-md'),
      noteExportJsonBtn: root.querySelector('#kav-note-export-json'),
      noteClearDoneBtn: root.querySelector('#kav-note-clear-done'),
      notesList: root.querySelector('#kav-notes-list'),
      geminiKey: root.querySelector('#kav-gemini-key'),
      geminiEye: root.querySelector('#kav-gemini-eye'),
      geminiModel: root.querySelector('#kav-gemini-model'),
      geminiCustomWrap: root.querySelector('#kav-gemini-custom-wrap'),
      geminiCustomModel: root.querySelector('#kav-gemini-custom-model'),
      geminiMode: root.querySelector('#kav-gemini-mode'),
      geminiThinking: root.querySelector('#kav-gemini-thinking'),
      geminiTestBtn: root.querySelector('#kav-gemini-test-btn'),
      geminiSaveBtn: root.querySelector('#kav-gemini-save-btn'),
      aiStatus: root.querySelector('#kav-ai-status'),
      consoleBox: root.querySelector('#kav-console-box'),
      tabsBar: root.querySelector('#kav-tabs-bar'),
      bodyWrap: root.querySelector('.kav-body'),
      presetsRow: root.querySelector('#kav-presets-row'),
      accBadge: root.querySelector('#kav-acc-badge'),
      accUser: root.querySelector('#kav-acc-user'),
      accPass: root.querySelector('#kav-acc-pass'),
      accPassEye: root.querySelector('#kav-acc-pass-eye'),
      autoLoginChk: root.querySelector('#kav-auto-login-chk'),
      accLoginBtn: root.querySelector('#kav-acc-login-btn'),
      accSwitchBtn: root.querySelector('#kav-acc-switch-btn'),
      accSaveBtn: root.querySelector('#kav-acc-save-btn'),
      accSavedList: root.querySelector('#kav-acc-saved-list'),
      zoomOutBtn: root.querySelector('#kav-zoom-out-btn'),
      zoomInBtn: root.querySelector('#kav-zoom-in-btn'),
      resizeHandle: root.querySelector('#kav-resize-handle'),
      sizeLbl: root.querySelector('#kav-size-lbl'),
      sizePills: root.querySelector('#kav-size-pills'),
      widthSlider: root.querySelector('#kav-width-slider'),
      workerBanner: root.querySelector('#kav-worker-banner'),
      workerBannerTxt: root.querySelector('#kav-worker-banner-txt'),
      workerDetachBtn: root.querySelector('#kav-worker-detach-btn'),
      tabParallelBtn: root.querySelector('#kav-tab-parallel-btn'),
      parBadge: root.querySelector('#kav-par-badge'),
      parMode: root.querySelector('#kav-par-mode'),
      parLayout: root.querySelector('#kav-par-layout'),
      parExN: root.querySelector('#kav-par-ex-n'),
      parVidN: root.querySelector('#kav-par-vid-n'),
      parExScope: root.querySelector('#kav-par-ex-scope'),
      parVidScope: root.querySelector('#kav-par-vid-scope'),
      parAutoFocus: root.querySelector('#kav-par-autofocus'),
      parRotateSec: root.querySelector('#kav-par-rotate-sec'),
      parStartBtn: root.querySelector('#kav-par-start-btn'),
      parRetileBtn: root.querySelector('#kav-par-retile-btn'),
      parStopBtn: root.querySelector('#kav-par-stop-btn'),
      parCloseBtn: root.querySelector('#kav-par-close-btn'),
      parStatus: root.querySelector('#kav-par-status'),
      parProgress: root.querySelector('#kav-par-progress'),
      parWorkersList: root.querySelector('#kav-par-workers-list')
    };

    if (!els.minBtn) {
      els = {};
      return;
    }

    populateGeminiModelOptions(els.geminiModel);

    // Wire 6-tab switching
    const switchOverlayTab = (tabName) => {
      state.activeTab = tabName;
      saveState();
      root.querySelectorAll('.kav-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.activeTab));
      root.querySelectorAll('.kav-tab-pane').forEach((p) => p.classList.toggle('active', p.id === `kav-pane-${state.activeTab}`));
      if (state.activeTab === 'parallel') refreshParallelStatus();
      if (state.activeTab === 'list') renderClassVideoListIfVisible(true);
      if (state.activeTab === 'stats') renderStatsPaneIfVisible(true);
      if (state.activeTab === 'notes') renderNotesPaneIfVisible(true);
      if (state.activeTab === 'console') renderConsolePaneIfVisible();
    };
    root.querySelector('#kav-tabs-bar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-tab-btn');
      if (!btn || !btn.dataset.tab) return;
      switchOverlayTab(btn.dataset.tab);
    });

    // Wire Header Quick-Bookmark & Notes Tab Actions
    const triggerQuickBookmark = async () => {
      await bookmarkCurrentQuestionManually();
      if (state.minimized) {
        state.minimized = false;
        els.root.classList.remove('kav-minimized');
        els.minBtn.textContent = '−';
      }
      switchOverlayTab('notes');
    };
    els.hdrNoteBtn?.addEventListener('click', triggerQuickBookmark);
    els.noteAddCurBtn?.addEventListener('click', triggerQuickBookmark);

    els.noteExportMdBtn?.addEventListener('click', () => {
      const md = exportFailedNotesMarkdown();
      try {
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kav_notes_train_${todayDateKey()}.md`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) {}
    });

    els.noteExportJsonBtn?.addEventListener('click', () => {
      const jsStr = exportFailedNotesJson();
      try {
        const blob = new Blob([jsStr], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kav_notes_train_${todayDateKey()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) {}
    });

    els.noteClearDoneBtn?.addEventListener('click', () => {
      const before = failedNotesList.length;
      failedNotesList = failedNotesList.filter((n) => n.status !== 'reviewed');
      if (failedNotesList.length !== before) {
        persistFailedNotes();
        renderNotesPaneIfVisible(true);
        renderOverlayStatus();
      }
    });

    root.querySelector('#kav-notes-filter-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-pill-btn');
      if (!btn || !btn.dataset.nf) return;
      notesStatusFilter = btn.dataset.nf;
      state.notesStatusFilter = notesStatusFilter;
      saveState();
      root.querySelectorAll('#kav-notes-filter-pills .kav-pill-btn').forEach((b) =>
        b.classList.toggle('active', b.dataset.nf === notesStatusFilter)
      );
      renderNotesPaneIfVisible(true);
    });

    root.querySelector('#kav-notes-grade-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-pill-btn');
      if (!btn || !btn.dataset.ng) return;
      notesGradeFilter = btn.dataset.ng;
      state.notesGradeFilter = notesGradeFilter;
      saveState();
      root.querySelectorAll('#kav-notes-grade-pills .kav-pill-btn').forEach((b) =>
        b.classList.toggle('active', b.dataset.ng === notesGradeFilter)
      );
      renderNotesPaneIfVisible(true);
    });

    els.notesList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-note-action]');
      if (!btn) return;
      const noteId = btn.dataset.noteId;
      const action = btn.dataset.noteAction;
      const note = failedNotesList.find((n) => n.id === noteId);
      if (!note) return;

      if (action === 'retry') {
        if (state.isRunning) toggleRunning(false);
        manualJumpSlug = note.slug || '';
        setStatus(`🔁 Đang mở lại "${note.exerciseTitle}" để bạn tự thực hành lại!`, 'Mở làm lại');
        navigateInPageToItem({ url: note.url, slug: note.slug, title: note.exerciseTitle });
      } else if (action === 'toggle_cache') {
        if (note.questionHash && note.learnedCacheEntry) {
          if (learnedCache[note.questionHash]) {
            forgetLearnedAnswer(note.questionHash);
            kavPushLog('HINT', `🧠 Đã gỡ đáp án [${note.exerciseTitle}] khỏi bộ nhớ tự giải.`);
          } else {
            rememberLearnedAnswer(note.questionHash, note.learnedCacheEntry);
            kavPushLog('HINT', `🧠 Đã nạp đáp án [${note.exerciseTitle}] vào bộ nhớ để vòng sau bot đạt 100%.`);
          }
          renderNotesPaneIfVisible(true);
        }
      } else if (action === 'toggle_status') {
        updateFailedNote(noteId, { status: note.status === 'reviewed' ? 'todo' : 'reviewed' });
      } else if (action === 'delete') {
        deleteFailedNote(noteId);
      }
    });

    const onNoteTextareaSave = (e) => {
      const ta = e.target.closest('.kav-note-textarea');
      if (!ta || !ta.dataset.noteId) return;
      const idx = failedNotesList.findIndex((n) => n.id === ta.dataset.noteId);
      if (idx === -1) return;
      if (failedNotesList[idx].userNote !== ta.value) {
        failedNotesList[idx] = { ...failedNotesList[idx], userNote: ta.value, updatedAt: Date.now() };
        persistFailedNotes();
      }
    };
    els.notesList?.addEventListener('change', onNoteTextareaSave);
    els.notesList?.addEventListener('blur', onNoteTextareaSave, true);

    // Wire Exhaustive Scan buttons
    const doScan = () => triggerExhaustiveScan(true);
    els.hdrScanBtn?.addEventListener('click', doScan);
    els.scanBtn?.addEventListener('click', doScan);
    els.statsSyncBtn?.addEventListener('click', doScan);

    // Wire Stats Grade Tabs (Toán 10 / 11 / 12) & 7-Grade Video Duration Row Expansion
    els.statsGradeTabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-grade-tab');
      if (!btn || !btn.dataset.grade) return;
      statsGradeFilter = Number(btn.dataset.grade) || 12;
      selectedVideoStatsGrade = statsGradeFilter;
      state.statsGradeFilter = statsGradeFilter;
      state.selectedVideoStatsGrade = selectedVideoStatsGrade;
      saveState();
      renderStatsPaneIfVisible(true);
    });
    els.vstatsTableWrap?.addEventListener('click', (e) => {
      const row = e.target.closest('tr.kav-vstats-row');
      if (!row || !row.dataset.vgrade) return;
      selectedVideoStatsGrade = Number(row.dataset.vgrade) || 12;
      state.selectedVideoStatsGrade = selectedVideoStatsGrade;
      saveState();
      renderStatsPaneIfVisible(true);
    });
    // Wire 1-click Mastery Gap Repair (Tab 2 & Tab 3) + Top Failed Exercise Retry (Tab 3)
    const onRepairGapClick = (e) => {
      const g = Number(e.currentTarget?.dataset?.grade) || statsGradeFilter || window.KAVCurriculum?.detectGradeFromUrl?.(location.href) || 12;
      repairFirstMasteryGap(g, { autoStart: true });
    };
    els.vlistAuditRepairBtn?.addEventListener('click', onRepairGapClick);
    els.statsAuditRepairBtn?.addEventListener('click', onRepairGapClick);
    els.statsWrongTopBox?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-err-retry-url]');
      if (!btn) return;
      if (state.isRunning) toggleRunning(false);
      manualJumpSlug = btn.dataset.errRetrySlug || '';
      navigateInPageToItem({ url: btn.dataset.errRetryUrl, slug: btn.dataset.errRetrySlug, title: btn.dataset.errRetryTitle });
    });

    // Wire Auto-Stop Scheduler (Countdown Duration & Exact Date/Time)
    let schedUiMode = state.stopMode === 'datetime' || state.stopMode === 'duration' ? state.stopMode : 'none';
    const renderSchedPanelVisibility = (mode) => {
      schedUiMode = mode;
      els.schedModes?.querySelectorAll('.kav-sched-mode-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.smode === mode);
      });
      if (els.schedDurPanel) els.schedDurPanel.style.display = mode === 'duration' ? 'flex' : 'none';
      if (els.schedDtPanel) els.schedDtPanel.style.display = mode === 'datetime' ? 'flex' : 'none';
      if (mode === 'datetime' && els.schedDtInput && !els.schedDtInput.value) {
        const defTs = state.stopAtTimestamp > Date.now() ? state.stopAtTimestamp : Date.now() + 2 * 3600 * 1000;
        els.schedDtInput.value = toDatetimeLocalValue(defTs);
      }
    };
    els.schedModes?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-sched-mode-btn');
      if (!btn || !btn.dataset.smode) return;
      const m = btn.dataset.smode;
      renderSchedPanelVisibility(m);
      if (m === 'none') {
        clearAutoStop();
      }
    });
    els.schedDurPresets?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-sched-preset');
      if (!btn || !btn.dataset.mins) return;
      const mins = Number(btn.dataset.mins) || 60;
      if (els.schedHrs) els.schedHrs.value = String(Math.floor(mins / 60));
      if (els.schedMins) els.schedMins.value = String(mins % 60);
      renderSchedPanelVisibility('duration');
      setAutoStopDuration(mins);
    });
    els.schedDurApply?.addEventListener('click', () => {
      const h = Math.max(0, parseInt(els.schedHrs?.value, 10) || 0);
      const m = Math.max(0, parseInt(els.schedMins?.value, 10) || 0);
      const totalMin = h * 60 + m;
      if (totalMin <= 0) {
        clearAutoStop();
        renderSchedPanelVisibility('none');
      } else {
        setAutoStopDuration(totalMin);
      }
    });
    els.schedDtPresets?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-sched-preset');
      if (!btn || !btn.dataset.dtpreset) return;
      const p = btn.dataset.dtpreset;
      const now = new Date();
      let target = new Date(now.getTime());
      if (p === 'tonight23') {
        target.setHours(23, 0, 0, 0);
        if (target.getTime() <= now.getTime() + 60000) target.setDate(target.getDate() + 1);
      } else if (p === 'tomorrow06') {
        target.setDate(target.getDate() + 1);
        target.setHours(6, 0, 0, 0);
      } else if (p === 'plus4h') {
        target = new Date(now.getTime() + 4 * 3600 * 1000);
      } else if (p === 'plus8h') {
        target = new Date(now.getTime() + 8 * 3600 * 1000);
      }
      if (els.schedDtInput) els.schedDtInput.value = toDatetimeLocalValue(target.getTime());
      renderSchedPanelVisibility('datetime');
      setAutoStopDateTime(target.getTime());
    });
    els.schedDtApply?.addEventListener('click', () => {
      const val = els.schedDtInput?.value || '';
      const res = setAutoStopDateTime(val);
      if (!res?.ok && els.schedLive) {
        els.schedLive.classList.remove('off');
        els.schedLive.textContent = `⚠️ ${res?.error || 'Mốc ngày giờ không hợp lệ!'}`;
      }
    });
    renderSchedPanelVisibility(schedUiMode);

    // Wire Export Stats JSON
    els.statsExportBtn?.addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        summary: computeCourseSummary(),
        stats: state.stats,
        analytics: analyticsData,
        courseProgress: courseProgressMap
      };
      try {
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kav_toan12_stats_${todayDateKey()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) {}
    });

    // Wire Catalog filters, scroll persistence & click-to-jump (Tab 2 Khóa remembers EVERYTHING across reloads!)
    root.querySelector('#kav-kind-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-pill-btn');
      if (!btn || !btn.dataset.kind) return;
      catalogKindFilter = btn.dataset.kind;
      root.querySelectorAll('#kav-kind-pills .kav-pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.kind === catalogKindFilter));
      persistCourseTabPrefs({ scrollTop: 0 });
      renderClassVideoListIfVisible(true);
    });
    els.catGrade?.addEventListener('change', () => {
      catalogGradeFilter = els.catGrade.value;
      persistCourseTabPrefs({ scrollTop: 0 });
      renderClassVideoListIfVisible(true);
    });
    els.catChapter?.addEventListener('change', () => {
      catalogChapterFilter = els.catChapter.value;
      persistCourseTabPrefs({ scrollTop: 0 });
      renderClassVideoListIfVisible(true);
    });
    els.catStatus?.addEventListener('change', () => {
      catalogStatusFilter = els.catStatus.value;
      persistCourseTabPrefs({ scrollTop: 0 });
      renderClassVideoListIfVisible(true);
    });
    els.vlistSearch?.addEventListener('input', (e) => {
      vlistSearchQuery = e.target.value;
      persistCourseTabPrefs({ scrollTop: 0 });
      renderClassVideoListIfVisible(true);
    });
    els.vlistBox?.addEventListener('scroll', () => {
      if (vlistScrollSaveTimer) clearTimeout(vlistScrollSaveTimer);
      vlistScrollSaveTimer = setTimeout(() => {
        persistCourseTabPrefs({ scrollTop: els.vlistBox?.scrollTop || 0 });
      }, 220);
    });
    els.vlistBox?.addEventListener('click', (e) => {
      const row = e.target.closest('.kav-vitem');
      if (!row) return;
      persistCourseTabPrefs({ scrollTop: els.vlistBox?.scrollTop || 0 });
      completedUrlStamp = '';
      manualJumpSlug = row.dataset.slug || '';
      navigateInPageToItem({ url: row.dataset.url, slug: row.dataset.slug, title: row.dataset.title });
    });

    // Wire Gemini AI Settings
    const saveGeminiInputs = (showToast = false) => {
      state.geminiApiKey = (els.geminiKey?.value || '').trim();
      state.geminiModel = els.geminiModel?.value || 'gemini-3.5-flash-lite';
      state.geminiCustomModel = (els.geminiCustomModel?.value || '').trim();
      state.geminiMode = els.geminiMode?.value || 'fallback';
      state.geminiThinkingLevel = els.geminiThinking?.value || 'low';
      if (els.geminiCustomWrap) {
        els.geminiCustomWrap.style.display = state.geminiModel === '__custom__' ? 'flex' : 'none';
      }
      saveState();
      renderOverlayStatus();
      if (showToast && els.aiStatus) {
        els.aiStatus.className = 'kav-ai-status ok';
        els.aiStatus.textContent = state.geminiApiKey
          ? `✅ Đã lưu API Key & Model: ${getEffectiveGeminiModel()} (${state.geminiMode})`
          : 'ℹ️ Đã xóa API Key. Chỉ sử dụng bộ giải Toán 12 cục bộ 100%.';
      }
    };
    els.geminiKey?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiModel?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiCustomModel?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiMode?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiThinking?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiSaveBtn?.addEventListener('click', () => saveGeminiInputs(true));
    els.geminiEye?.addEventListener('click', () => {
      if (!els.geminiKey) return;
      els.geminiKey.type = els.geminiKey.type === 'password' ? 'text' : 'password';
    });
    els.geminiTestBtn?.addEventListener('click', async () => {
      saveGeminiInputs(false);
      if (!els.aiStatus) return;
      if (!state.geminiApiKey) {
        els.aiStatus.className = 'kav-ai-status err';
        els.aiStatus.textContent = '❌ Vui lòng dán Gemini API Key trước khi test!';
        return;
      }
      els.aiStatus.className = 'kav-ai-status';
      els.aiStatus.textContent = `⏳ Đang kiểm tra kết nối tới ${getEffectiveGeminiModel()}...`;
      const res = window.KAVGeminiSolver
        ? await window.KAVGeminiSolver.testConnectionAndListModels(state.geminiApiKey, getEffectiveGeminiModel())
        : { ok: false, error: 'Thiếu module KAVGeminiSolver' };
      if (res && res.ok) {
        if (Array.isArray(res.models) && res.models.length > 0) {
          populateGeminiModelOptions(els.geminiModel, res.models);
        }
        els.aiStatus.className = 'kav-ai-status ok';
        els.aiStatus.textContent = `✅ Kết nối thành công! Model ${res.modelTested} sẵn sàng (tìm thấy ${res.models?.length || 0} model Gemini).`;
        kavPushLog('AI', `✅ Test Gemini API thành công: ${res.modelTested}`);
      } else {
        els.aiStatus.className = 'kav-ai-status err';
        els.aiStatus.textContent = `❌ Lỗi: ${res?.error || 'Không thể kết nối Gemini API'}`;
        kavPushLog('ERR', `❌ Test Gemini API thất bại: ${res?.error || ''}`);
      }
    });

    // Wire Console filter & copy
    root.querySelector('#kav-con-bar')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('.kav-con-pill');
      if (!btn) return;
      if (btn.id === 'kav-con-copy') {
        const dump = consoleLogs.map((l) => `[${l.ts}] [${l.tag}] ${l.msg}`).join('\n');
        try { await navigator.clipboard.writeText(dump); } catch (_) {}
        btn.textContent = '✅ Copied';
        setTimeout(() => { btn.textContent = '📋 Copy'; }, 1400);
        return;
      }
      if (btn.id === 'kav-con-clear') {
        consoleLogs = [];
        renderConsolePaneIfVisible();
        return;
      }
      if (btn.dataset.f) {
        consoleFilter = btn.dataset.f;
        root.querySelectorAll('#kav-con-bar .kav-con-pill[data-f]').forEach((b) => b.classList.toggle('active', b.dataset.f === consoleFilter));
        renderConsolePaneIfVisible();
      }
    });

    els.expandBtn?.addEventListener('click', () => {
      state.expanded = !state.expanded;
      saveState();
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    });

    const updateUiScale = (nextScale) => {
      state.uiScale = Math.max(0.75, Math.min(1.45, Math.round(nextScale * 100) / 100));
      saveState();
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    };
    els.zoomOutBtn?.addEventListener('click', () => updateUiScale((Number(state.uiScale) || 1.0) - 0.1));
    els.zoomInBtn?.addEventListener('click', () => updateUiScale((Number(state.uiScale) || 1.0) + 0.1));
    els.sizePills?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-preset-btn');
      if (!btn || !btn.dataset.scale) return;
      updateUiScale(Number(btn.dataset.scale) || 1.0);
    });
    els.widthSlider?.addEventListener('input', () => {
      state.panelWidth = Math.max(320, Math.min(760, parseInt(els.widthSlider.value, 10) || 405));
      state.expanded = state.panelWidth >= 600;
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    });
    els.widthSlider?.addEventListener('change', () => saveState());

    // Wire Parallel Multi-Tab & Auto Split-Screen Controls
    const updateParallelStartLabel = () => {
      const m = els.parMode?.value || 'parallel_videos';
      const lay = els.parLayout?.value || 'auto_grid';
      const exN = m === 'parallel_videos' ? 0 : Math.max(1, Math.min(6, parseInt(els.parExN?.value, 10) || 2));
      const vidN = m === 'parallel_exercises' ? 0 : Math.max(1, Math.min(6, parseInt(els.parVidN?.value, 10) || 2));
      if (els.parExN) els.parExN.disabled = m === 'parallel_videos';
      if (els.parVidN) els.parVidN.disabled = m === 'parallel_exercises';
      const total = exN + vidN;
      if (els.parStartBtn) {
        if (lay === 'tabs_only') {
          els.parStartBtn.textContent = `🚀 Mở ${total} tab Song Song`;
        } else if (total === 2) {
          els.parStartBtn.textContent = '🪟 Chia đôi 2 cửa sổ & Chạy';
        } else if (total === 4 && lay === 'auto_grid') {
          els.parStartBtn.textContent = '🪟 Chia 4 ô (2×2) & Chạy';
        } else {
          els.parStartBtn.textContent = `🪟 Chia ${total} cửa sổ & Chạy`;
        }
      }
    };
    els.parMode?.addEventListener('change', updateParallelStartLabel);
    els.parLayout?.addEventListener('change', updateParallelStartLabel);
    els.parExN?.addEventListener('input', updateParallelStartLabel);
    els.parVidN?.addEventListener('input', updateParallelStartLabel);
    updateParallelStartLabel();

    els.workerDetachBtn?.addEventListener('click', () => {
      activeWorkerTask = null;
      renderWorkerBanner();
      toggleRunning(false);
    });
    els.parStartBtn?.addEventListener('click', async () => {
      if (els.parStatus) {
        els.parStatus.className = 'kav-ai-status';
        els.parStatus.textContent = '⏳ Đang tự động mở & chia màn hình các cửa sổ song song...';
      }
      const res = await startParallelFromUi({
        mode: els.parMode?.value || 'parallel_videos',
        windowLayout: els.parLayout?.value || 'auto_grid',
        exerciseThreads: Math.max(1, Math.min(6, parseInt(els.parExN?.value, 10) || 2)),
        videoThreads: Math.max(1, Math.min(6, parseInt(els.parVidN?.value, 10) || 2)),
        exScope: els.parExScope?.value || 'mastery_full_toan12',
        vidScope: els.parVidScope?.value || 'videos_lop_12',
        autoFocusVideos: els.parAutoFocus ? els.parAutoFocus.checked : true,
        videoFocusRotateSec: Math.max(4, Math.min(25, parseInt(els.parRotateSec?.value, 10) || 8))
      });
      if (els.parStatus) {
        if (res && res.ok) {
          els.parStatus.className = 'kav-ai-status ok';
          els.parStatus.textContent = res.splitWindows
            ? `✅ Đã tự chia màn hình ${res.spawned} cửa sổ song song! Mọi video/bài tập đang chạy đồng thời trên màn ảnh.`
            : `✅ Đã mở ${res.spawned} tab chạy song song!`;
        } else {
          els.parStatus.className = 'kav-ai-status err';
          els.parStatus.textContent = res?.reason || '❌ Không khởi chạy được chế độ song song.';
        }
      }
    });
    els.parRetileBtn?.addEventListener('click', async () => {
      const res = await retileParallelFromUi(els.parLayout?.value || 'auto_grid');
      if (els.parStatus) {
        if (res && res.ok) {
          els.parStatus.className = 'kav-ai-status ok';
          els.parStatus.textContent = `📐 Đã căn chia lại ${res.tiled} cửa sổ song song vừa khít màn hình!`;
        } else {
          els.parStatus.className = 'kav-ai-status err';
          els.parStatus.textContent = res?.reason || '⚠️ Không có cửa sổ chia màn hình nào đang mở.';
        }
      }
    });
    els.parStopBtn?.addEventListener('click', async () => {
      await stopParallelFromUi(false);
      if (els.parStatus) {
        els.parStatus.className = 'kav-ai-status';
        els.parStatus.textContent = '⏹ Đã dừng phân phối bài mới cho tất cả các luồng.';
      }
    });
    els.parCloseBtn?.addEventListener('click', async () => {
      await stopParallelFromUi(true);
      if (els.parStatus) {
        els.parStatus.className = 'kav-ai-status';
        els.parStatus.textContent = '🧹 Đã đóng toàn bộ cửa sổ/tab luồng song song.';
      }
    });
    els.parWorkersList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-focus-tab]');
      if (!btn) return;
      const tid = Number(btn.dataset.focusTab);
      if (tid > 0) sendBgMessage({ type: 'KAV_PARALLEL_FOCUS_TAB', tabId: tid });
    });

    els.neverHints?.addEventListener('change', () => {
      state.neverUseHints = els.neverHints.checked;
      saveState();
      renderOverlayStatus();
    });

    els.autoHint5?.addEventListener('change', () => {
      state.autoHintSkipAfter5Fails = els.autoHint5.checked;
      saveState();
      renderOverlayStatus();
    });

    els.stopUnknown?.addEventListener('change', () => {
      state.stopOnUnknownQuestion = els.stopUnknown.checked;
      saveState();
      renderOverlayStatus();
    });

    els.maxWrong5?.addEventListener('change', () => {
      const v = Math.max(2, Math.min(10, parseInt(els.maxWrong5.value, 10) || 5));
      state.maxWrongBeforeHintSkip = v;
      els.maxWrong5.value = String(v);
      saveState();
      renderOverlayStatus();
    });

    els.autoLearn5?.addEventListener('change', () => {
      state.autoLearnFromHintAfter5Fails = els.autoLearn5.checked;
      saveState();
    });

    els.skipMastered?.addEventListener('change', () => {
      state.skipMasteredItems = els.skipMastered.checked;
      saveState();
    });

    if (els.desktopSb) {
      els.desktopSb.checked = state.forceDesktopMode !== false;
      els.desktopSb.addEventListener('change', () => {
        state.forceDesktopMode = els.desktopSb.checked;
        state.alwaysOpenSidebar = els.desktopSb.checked;
        saveState();
        applyDesktopModeAndResponsiveScale();
        if (state.alwaysOpenSidebar) callPageBridge('ensure_sidebar');
      });
    }

    els.videoSpeed?.addEventListener('change', () => {
      state.videoSpeed = Number(els.videoSpeed.value) || 2.0;
      saveState();
    });

    els.clearCacheBtn?.addEventListener('click', () => {
      learnedCache = {};
      persistLearnedCache();
      els.clearCacheBtn.textContent = '✅ Đã xóa!';
      setTimeout(() => { els.clearCacheBtn.textContent = '🗑️ Xóa cache câu'; }, 1400);
    });

    applyDesktopModeAndResponsiveScale();

    els.minBtn.addEventListener('click', () => {
      state.minimized = !state.minimized;
      els.root.classList.toggle('kav-minimized', state.minimized);
      els.minBtn.textContent = state.minimized ? '+' : '−';
      saveState();
      applyDesktopModeAndResponsiveScale();
    });

    els.runBtn.addEventListener('click', () => toggleRunning());
    els.miniPlayBtn.addEventListener('click', () => toggleRunning());

    const triggerInstant = () => {
      if (!state.isRunning) toggleRunning(true);
      skipCurrentWaitFlag = true;
    };
    els.skipWaitBtn.addEventListener('click', triggerInstant);
    els.fastBtn.addEventListener('click', triggerInstant);

    const triggerHop = () => hopToNextItemInPlaylist(true);
    els.nextExBtn.addEventListener('click', triggerHop);
    els.hopBtn.addEventListener('click', triggerHop);

    els.nightBtn.addEventListener('click', () => toggleNightMode());
    els.resetBtn.addEventListener('click', () => resetSessionStats());

    const applyScopeSelection = (nextScope) => {
      if (nextScope === 'mastery_leapfrog_toan12') {
        state.playlistScope = 'mastery_full_toan12';
        state.masteryStrategy = 'leapfrog';
      } else if (nextScope === 'mastery_leapfrog_toan11') {
        state.playlistScope = 'mastery_full_toan11';
        state.masteryStrategy = 'leapfrog';
      } else if (nextScope === 'mastery_leapfrog_toan10') {
        state.playlistScope = 'mastery_full_toan10';
        state.masteryStrategy = 'leapfrog';
      } else {
        state.playlistScope = nextScope || 'single_current';
      }
      if (state.playlistScope === 'time_farm_integral') {
        state.mode = 'time_farm_integral';
        state.lockedUrl = TARGET_EXERCISE_URL;
      } else if (isVideoOnlyScope(state.playlistScope)) {
        state.mode = 'video_auto_100';
      } else if (isArticleOnlyScope(state.playlistScope)) {
        state.mode = 'article_auto_100';
      } else if (
        state.mode === 'video_auto_100' ||
        state.mode === 'article_auto_100' ||
        state.mode === 'time_farm_integral'
      ) {
        state.mode = 'solve_100_mastery';
      }
      state.currentExLoops = 0;
      resetCurrentSetTracking();
      if (state.playlistScope === 'single_current' && /\/(e|v|a|quiz|test)\//.test(location.pathname)) {
        state.lockedUrl = location.href;
      }
      kavPushLog('DOM', `📚 Chuyển lộ trình sang: ${getEffectiveMasteryScope(state.playlistScope)}`);
      saveState();
      syncOverlayInputsFromState();
      renderOverlayStatus();
      renderClassVideoListIfVisible(true);
    };

    els.scopeSelect.addEventListener('change', () => applyScopeSelection(els.scopeSelect.value));

    els.routeQuick?.addEventListener('click', (e) => {
      const chip = e.target.closest('.kav-route-chip');
      if (!chip || !chip.dataset.scope) return;
      applyScopeSelection(chip.dataset.scope);
    });

    els.masteryOpts?.addEventListener('click', (e) => {
      const opt = e.target.closest('.kav-mastery-opt');
      if (!opt || !opt.dataset.strategy) return;
      setMasteryStrategy(opt.dataset.strategy);
    });

    els.modeSelect.addEventListener('change', () => {
      state.mode = els.modeSelect.value;
      if (state.mode === 'time_farm_integral') {
        state.playlistScope = 'time_farm_integral';
        state.lockedUrl = TARGET_EXERCISE_URL;
      } else if (state.mode === 'video_auto_100' && (state.playlistScope === 'single_current' || state.playlistScope === 'time_farm_integral')) {
        state.playlistScope = 'current_grade_videos';
      } else if (state.mode === 'article_auto_100' && (state.playlistScope === 'single_current' || state.playlistScope === 'time_farm_integral')) {
        state.playlistScope = getDefaultArticleScope();
      } else if (state.playlistScope === 'time_farm_integral') {
        state.playlistScope = 'single_current';
      }
      saveState();
      syncOverlayInputsFromState();
      renderOverlayStatus();
      renderClassVideoListIfVisible(true);
    });

    const onTimingChange = () => {
      const mn = Math.max(0, Math.min(115, parseNonNegSec(els.minSec.value, 5)));
      const mx = Math.max(mn, Math.min(120, parseNonNegSec(els.maxSec.value, 15)));
      state.minThinkSec = mn;
      state.maxThinkSec = mx;
      els.minSec.value = String(mn);
      els.maxSec.value = String(mx);
      saveState();
      syncPresetButtonsHighlight();
    };
    els.minSec.addEventListener('change', onTimingChange);
    els.maxSec.addEventListener('change', onTimingChange);

    els.presetsRow?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-preset-btn');
      if (!btn) return;
      const mn = parseNonNegSec(btn.dataset.min, 5);
      const mx = Math.max(mn, parseNonNegSec(btn.dataset.max, 15));
      state.minThinkSec = mn;
      state.maxThinkSec = mx;
      els.minSec.value = String(mn);
      els.maxSec.value = String(mx);
      saveState();
      syncPresetButtonsHighlight();
      if (isTurboMode()) {
        skipCurrentWaitFlag = true;
        kavPushLog('DOM', '⚡ Bật chế độ SIÊU TỐC CẤP BÁCH 0–1s (0ms chờ • giải & next tức thì)!');
        if (state.isRunning && !isBusy) {
          setTimeout(() => {
            if (state.isRunning && !isBusy) runSingleCycle();
          }, 25);
        }
      } else {
        kavPushLog('DOM', `⏱️ Đổi nhanh thời gian nghĩ: ${mn}–${mx}s`);
      }
    });

    // Wire KAV Account Auto-Login / Auto-Logout & Switch
    const syncCredsToState = () => {
      state.kavAccountUser = (els.accUser?.value || '').trim();
      state.kavAccountPass = els.accPass?.value || '';
      saveState();
      renderOverlayStatus();
    };
    els.accUser?.addEventListener('change', syncCredsToState);
    els.accPass?.addEventListener('change', syncCredsToState);
    els.accPassEye?.addEventListener('click', () => {
      if (!els.accPass) return;
      els.accPass.type = els.accPass.type === 'password' ? 'text' : 'password';
    });
    els.autoLoginChk?.addEventListener('change', () => {
      state.autoLoginEnabled = els.autoLoginChk.checked;
      syncCredsToState();
      kavPushLog('DOM', `🔑 Tự động đăng nhập KAV: ${state.autoLoginEnabled ? 'BẬT' : 'TẮT'}`);
    });
    els.accSaveBtn?.addEventListener('click', () => {
      const u = (els.accUser?.value || '').trim();
      const p = els.accPass?.value || '';
      if (!u || !p) {
        setStatus('⚠️ Nhập đủ Email/Username và Mật khẩu trước khi lưu!', 'Thiếu TK');
        return;
      }
      saveAccountToSavedList(u, p);
      els.accSaveBtn.textContent = '✅';
      setTimeout(() => { if (els.accSaveBtn) els.accSaveBtn.textContent = '💾'; }, 1200);
    });
    els.accLoginBtn?.addEventListener('click', () => {
      performKavAutoLogin({
        username: els.accUser?.value,
        password: els.accPass?.value,
        forceNavigate: true
      });
    });
    els.accSwitchBtn?.addEventListener('click', () => {
      performKavLogoutAndSwitch({
        username: els.accUser?.value,
        password: els.accPass?.value
      });
    });
    els.accSavedList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-acc-action]');
      if (!btn) return;
      const action = btn.dataset.accAction;
      const targetUser = btn.dataset.accUser || '';
      const found = (state.savedKavAccounts || []).find((a) => a && a.user === targetUser);
      if (action === 'del') {
        removeAccountFromSavedList(targetUser);
      } else if (action === 'switch' && found) {
        if (els.accUser) els.accUser.value = found.user;
        if (els.accPass) els.accPass.value = found.pass;
        performKavLogoutAndSwitch({ username: found.user, password: found.pass });
      }
    });

    els.req100.addEventListener('change', () => {
      state.require100Percent = els.req100.checked;
      saveState();
    });

    els.keepAwake.addEventListener('change', () => {
      state.keepAwake = els.keepAwake.checked;
      saveState();
      syncWakeLockAndKeepAlive();
    });

    enablePointerAndTouchDragging(els.root, els.dragHandle);
    enableCornerResizing(els.root, els.resizeHandle);
    syncOverlayInputsFromState();
    syncSizeControlsHighlight();
    renderWorkerBanner();
    renderSavedAccountsList();
    renderOverlayStatus();
  }

  function enableCornerResizing(panel, grip) {
    if (!panel || !grip) return;
    let resizing = false;
    let startX = 0;
    let startW = 405;

    grip.addEventListener('pointerdown', (e) => {
      resizing = true;
      startX = e.clientX;
      startW = Math.max(320, Number(state.panelWidth) || panel.offsetWidth || 405);
      try { grip.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
      e.stopPropagation();
    });

    grip.addEventListener('pointermove', (e) => {
      if (!resizing) return;
      const z = Math.max(0.5, Number(currentOverlayZoom) || 1);
      // If anchored right (default), dragging left expands; if anchored left, dragging right expands
      const isRightAnchored = !panel.style.left || panel.style.left === 'auto';
      const dx = (e.clientX - startX) / z;
      const nextW = Math.max(320, Math.min(760, Math.round(startW + (isRightAnchored ? -dx : dx))));
      state.panelWidth = nextW;
      state.expanded = nextW >= 600;
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    });

    const stopResize = () => {
      if (!resizing) return;
      resizing = false;
      saveState();
    };
    grip.addEventListener('pointerup', stopResize);
    grip.addEventListener('pointercancel', stopResize);
  }

  function syncSizeControlsHighlight() {
    const sc = Math.max(0.75, Math.min(1.45, Number(state.uiScale) || 1.0));
    const pw = Math.max(320, Math.min(760, Number(state.panelWidth) || 405));
    if (els.sizeLbl) els.sizeLbl.textContent = `${Math.round(sc * 100)}% • ${pw}px`;
    if (els.widthSlider && document.activeElement !== els.widthSlider) {
      els.widthSlider.value = String(pw);
    }
    if (els.sizePills) {
      els.sizePills.querySelectorAll('.kav-preset-btn').forEach((b) => {
        b.classList.toggle('active', Math.abs(Number(b.dataset.scale) - sc) < 0.03);
      });
    }
  }

  function renderWorkerBanner() {
    if (!els.workerBanner) return;
    if (activeWorkerTask) {
      els.workerBanner.classList.add('active');
      if (els.workerBannerTxt) {
        const icon = activeWorkerTask.role === 'video' ? '🎬' : '🧮';
        els.workerBannerTxt.textContent = `⚡ Luồng #${activeWorkerTask.slot} (${icon}): ${activeWorkerTask.title || activeWorkerTask.slug}`;
      }
    } else {
      els.workerBanner.classList.remove('active');
    }
  }

  function renderParallelPaneIfVisible() {
    if (!els.parWorkersList) return;
    const s = cachedParallelSnapshot;
    const workers = Array.isArray(s?.workers) ? s.workers : [];
    const activeCount = workers.filter((w) => w && w.status !== 'finished').length;
    if (els.tabParallelBtn) {
      els.tabParallelBtn.textContent = s?.active && activeCount > 0 ? `⚡ Luồng(${activeCount})` : '⚡ Luồng';
    }
    if (els.parBadge) {
      els.parBadge.textContent = s?.active ? `Đang chạy ${activeCount} luồng` : 'Chưa chạy';
      els.parBadge.className = `kav-badge-pill ${s?.active ? 'ok' : 'ai'}`;
    }
    if (els.parProgress) {
      els.parProgress.textContent = s ? `${s.completedCount || 0}/${s.totalInitial || 0} xong` : '0/0 xong';
    }
    if (state.activeTab !== 'parallel') return;
    if (workers.length === 0) {
      els.parWorkersList.innerHTML = `<div style="text-align:center; color:#64748b; font-size:10.5px; padding:8px;">Chưa có luồng song song nào đang chạy. Chọn số tab rồi bấm <b>🚀 Bắt đầu Song Song</b>.</div>`;
      return;
    }
    els.parWorkersList.innerHTML = workers
      .map((w) => {
        const icon = w.role === 'video' ? '🎬' : '🧮';
        const foc = w.isFocused ? ' 👁' : '';
        return (
          `<div class="kav-worker-row${w.isFocused ? ' focused' : ''}">` +
          `<div style="min-width:0; flex:1;">` +
          `<div style="font-weight:800; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">#${w.slot} ${icon}${foc} ${escapeHtmlSafe(w.title || w.slug)}</div>` +
          `<div style="font-size:9.5px; color:#94a3b8;">${escapeHtmlSafe(w.status || '')} • ${w.pct || 0}%</div>` +
          `</div>` +
          `<button type="button" class="kav-sub-btn accent" data-focus-tab="${w.tabId}" style="padding:2px 6px; font-size:9.5px;">Xem tab</button>` +
          `</div>`
        );
      })
      .join('');
  }

  function enablePointerAndTouchDragging(panel, handle) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const z = Math.max(0.5, Number(currentOverlayZoom) || 1);
      const rect = panel.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left / z;
      origTop = rect.top / z;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.left = `${origLeft}px`;
      panel.style.top = `${origTop}px`;
      try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const z = Math.max(0.5, Number(currentOverlayZoom) || 1);
      const maxX = Math.max(4, window.innerWidth / z - panel.offsetWidth - 4);
      const maxY = Math.max(4, window.innerHeight / z - panel.offsetHeight - 4);
      const nx = Math.max(4, Math.min(maxX, origLeft + (e.clientX - startX) / z));
      const ny = Math.max(4, Math.min(maxY, origTop + (e.clientY - startY) / z));
      panel.style.left = `${nx}px`;
      panel.style.top = `${ny}px`;
    });

    const stopDrag = () => { dragging = false; };
    handle.addEventListener('pointerup', stopDrag);
    handle.addEventListener('pointercancel', stopDrag);
  }

  function syncPresetButtonsHighlight() {
    if (!els.presetsRow) return;
    const mn = parseNonNegSec(state.minThinkSec, 5);
    const mx = parseNonNegSec(state.maxThinkSec, 15);
    els.presetsRow.querySelectorAll('.kav-preset-btn').forEach((b) => {
      const bMin = Number(b.dataset.min);
      const bMax = Number(b.dataset.max);
      b.classList.toggle('active', bMin === mn && bMax === mx);
    });
  }

  function renderSavedAccountsList() {
    if (!els.accSavedList) return;
    const list = Array.isArray(state.savedKavAccounts) ? state.savedKavAccounts : [];
    if (list.length === 0) {
      els.accSavedList.innerHTML = '';
      return;
    }
    els.accSavedList.innerHTML = list
      .map(
        (acc) =>
          `<div class="kav-acc-chip">` +
          `<span class="kav-acc-chip-name" title="${escapeHtmlSafe(acc.user)}">👤 ${escapeHtmlSafe(acc.user)}</span>` +
          `<button type="button" class="kav-sub-btn accent" data-acc-action="switch" data-acc-user="${escapeHtmlSafe(acc.user)}" style="padding:2px 6px; font-size:10px;">🔄 Đổi</button>` +
          `<button type="button" class="kav-sub-btn" data-acc-action="del" data-acc-user="${escapeHtmlSafe(acc.user)}" style="padding:2px 5px; font-size:10px;" title="Xóa">🗑️</button>` +
          `</div>`
      )
      .join('');
  }

  function renderLicenseGateState() {
    if (!els.root) return;
    if (els.tabsBar) els.tabsBar.style.display = '';
    if (els.bodyWrap) els.bodyWrap.style.display = '';
  }

  function syncRoutePickerUi() {
    const scope = state.playlistScope || 'single_current';
    const strat = state.masteryStrategy === 'leapfrog' ? 'leapfrog' : 'sequential';
    const isT10Full = scope === 'mastery_full_toan10';
    const isT11Full = scope === 'mastery_full_toan11';
    if (els.scopeSelect) els.scopeSelect.value = scope;
    if (els.routeQuick) {
      const quickActiveScope = isVideoOnlyScope(scope) ? 'current_grade_videos' : scope;
      els.routeQuick.querySelectorAll('.kav-route-chip').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.scope === quickActiveScope);
      });
    }
    if (els.masteryBox) {
      els.masteryBox.classList.toggle('show', isFullMasteryScope(scope));
      const seqSub = els.masteryBox.querySelector('#kav-mastery-sub-seq');
      const leapSub = els.masteryBox.querySelector('#kav-mastery-sub-leap');
      if (seqSub) {
        seqSub.textContent = isT10Full
          ? 'Mặc định • 111 mục (C1→C10)'
          : isT11Full
            ? 'Mặc định • 124 mục (C1→C9)'
            : 'Mặc định • 33 mục (C1→C3→C4)';
      }
      if (leapSub) {
        leapSub.textContent = isT10Full
          ? '25 mục (KT nhỏ → KT lớn)'
          : isT11Full
            ? '23 mục (KT nhỏ → KT lớn)'
            : '8 bài thi (KT nhỏ → KT lớn)';
      }
    }
    if (els.masteryOpts) {
      els.masteryOpts.querySelectorAll('.kav-mastery-opt').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.strategy === strat);
      });
    }
    if (els.masteryHint) {
      if (isT10Full) {
        els.masteryHint.textContent =
          strat === 'leapfrog'
            ? '⚡ Nhảy cóc Toán 10: Vào thẳng 15 KT nhỏ → 9 KT lớn + bài C10 kéo full Tinh thông C1 → C10.'
            : '📍 Toán 10 tuần tự: Làm từng bài nhỏ (87 bài) → KT nhỏ → KT lớn từ C1 → C10 (không nhảy sớm Thử thách khóa).';
      } else if (isT11Full) {
        els.masteryHint.textContent =
          strat === 'leapfrog'
            ? '⚡ Nhảy cóc Toán 11: Vào thẳng 14 KT nhỏ → 7 KT lớn + 2 bài đơn C4/C7 kéo full Tinh thông C1 → C9.'
            : '📍 Toán 11 tuần tự: Làm từng bài nhỏ (103 bài) → KT nhỏ → KT lớn từ C1 → C9 (không nhảy sớm Thử thách khóa).';
      } else {
        els.masteryHint.textContent =
          strat === 'leapfrog'
            ? '⚡ Vào thẳng KT nhỏ (100% tự kéo bài thường 100%) → KT lớn kéo full Tinh thông C1 → C3 → C4.'
            : '📍 Làm từng bài nhỏ → KT nhỏ → KT lớn theo thứ tự C1 → C3 → C4 (không nhảy sớm Thử thách khóa).';
      }
    }
    if (els.routeBadge) {
      const labels = {
        single_current: '🔒 Bài đang mở',
        mastery_full_toan10: strat === 'leapfrog' ? '⚡ T10 Nhảy cóc (25)' : '📙 Full T10 (111)',
        all_items_toan10: '🌟 T10 Trọn gói 289',
        full_toan10: '🧮 87 Bài tập T10',
        articles_toan10: '📖 19 Ôn tập T10',
        course_challenge_toan10: '🏁 Thử thách T10',
        mastery_full_toan11: strat === 'leapfrog' ? '⚡ T11 Nhảy cóc (23)' : '📗 Full T11 (124)',
        all_items_toan11: '🌟 T11 Trọn gói 330',
        full_toan11: '🧮 103 Bài tập T11',
        articles_toan11: '📖 26 Ôn tập T11',
        course_challenge_toan11: '🏁 Thử thách T11',
        mastery_full_toan12: strat === 'leapfrog' ? '⚡ Nhảy cóc 8 thi' : '👑 Từng bài (33)',
        time_farm_integral: '⏱️ Cày thời gian',
        all_items_toan12: '🌟 Trọn gói 91',
        full_toan12: '🧮 25 Bài tập',
        articles_toan12: '📖 11 Ôn tập',
        chapter_1: '📗 Chương 1',
        chapter_3: '📘 Chương 3',
        chapter_4: '📙 Chương 4',
        course_challenge_toan12: '🏁 Thử thách khóa',
        sidebar_auto: '🔀 Theo Sidebar'
      };
      const ch10M = scope.match(/^t10_chapter_(\d+)$/);
      const ch11M = scope.match(/^t11_chapter_(\d+)$/);
      els.routeBadge.textContent =
        labels[scope] ||
        (ch10M ? `📙 T10 Chương ${ch10M[1]}` : ch11M ? `📗 T11 Chương ${ch11M[1]}` : isVideoOnlyScope(scope) ? '🎬 Auto Video' : scope);
    }
  }

  function syncOverlayInputsFromState() {
    if (!els.root) return;
    syncRoutePickerUi();
    if (els.modeSelect) els.modeSelect.value = state.mode || 'solve_100_mastery';
    if (els.minSec) els.minSec.value = String(parseNonNegSec(state.minThinkSec, 5));
    if (els.maxSec) els.maxSec.value = String(parseNonNegSec(state.maxThinkSec, 15));
    syncPresetButtonsHighlight();
    syncSizeControlsHighlight();
    applyDesktopModeAndResponsiveScale();
    if (els.req100) els.req100.checked = state.require100Percent !== false;
    if (els.accUser && document.activeElement !== els.accUser) {
      els.accUser.value = state.kavAccountUser || '';
    }
    if (els.accPass && document.activeElement !== els.accPass) {
      els.accPass.value = state.kavAccountPass || '';
    }
    if (els.autoLoginChk) els.autoLoginChk.checked = Boolean(state.autoLoginEnabled);
    if (els.accBadge) {
      els.accBadge.textContent = state.kavAccountUser
        ? `${state.autoLoginEnabled ? '⚡ Auto' : 'Đã lưu'}: ${state.kavAccountUser.slice(0, 14)}`
        : 'Mở nhập ▾';
    }
    if (els.neverHints) els.neverHints.checked = state.neverUseHints !== false;
    if (els.autoHint5) els.autoHint5.checked = state.autoHintSkipAfter5Fails === true;
    if (els.stopUnknown) els.stopUnknown.checked = state.stopOnUnknownQuestion === true;
    if (els.maxWrong5 && document.activeElement !== els.maxWrong5) {
      els.maxWrong5.value = String(Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5)));
    }
    if (els.autoLearn5) els.autoLearn5.checked = state.autoLearnFromHintAfter5Fails !== false;
    if (els.skipMastered) els.skipMastered.checked = state.skipMasteredItems !== false;
    if (els.desktopSb) els.desktopSb.checked = state.forceDesktopMode !== false;
    if (els.keepAwake) els.keepAwake.checked = state.keepAwake !== false;
    if (els.videoSpeed) els.videoSpeed.value = String(state.videoSpeed || 2);
    if (els.schedModes) {
      const sm = state.stopMode === 'datetime' || state.stopMode === 'duration'
        ? state.stopMode
        : Number(state.targetDurationMin) > 0
          ? 'duration'
          : 'none';
      els.schedModes.querySelectorAll('.kav-sched-mode-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.smode === sm);
      });
      if (els.schedDurPanel) els.schedDurPanel.style.display = sm === 'duration' ? 'flex' : 'none';
      if (els.schedDtPanel) els.schedDtPanel.style.display = sm === 'datetime' ? 'flex' : 'none';
      if (sm === 'duration' && Number(state.targetDurationMin) > 0) {
        if (els.schedHrs && document.activeElement !== els.schedHrs) {
          els.schedHrs.value = String(Math.floor(Number(state.targetDurationMin) / 60));
        }
        if (els.schedMins && document.activeElement !== els.schedMins) {
          els.schedMins.value = String(Math.round(Number(state.targetDurationMin) % 60));
        }
      }
      if (sm === 'datetime' && Number(state.stopAtTimestamp) > 0 && els.schedDtInput && document.activeElement !== els.schedDtInput) {
        els.schedDtInput.value = toDatetimeLocalValue(state.stopAtTimestamp);
      }
    }
    if (els.geminiKey && document.activeElement !== els.geminiKey) {
      els.geminiKey.value = state.geminiApiKey || '';
    }
    if (els.geminiModel) {
      const mVal = state.geminiModel || 'gemini-3.5-flash-lite';
      const opts = Array.from(els.geminiModel.options || []);
      if (opts.length === 0 || opts.some((o) => o.value === mVal)) {
        els.geminiModel.value = mVal;
      }
    }
    if (els.geminiCustomModel && document.activeElement !== els.geminiCustomModel) {
      els.geminiCustomModel.value = state.geminiCustomModel || '';
    }
    if (els.geminiCustomWrap) {
      els.geminiCustomWrap.style.display = state.geminiModel === '__custom__' ? 'flex' : 'none';
    }
    if (els.geminiMode) els.geminiMode.value = state.geminiMode || 'fallback';
    if (els.geminiThinking) els.geminiThinking.value = state.geminiThinkingLevel || 'low';
    // Restore persisted Tab 2 (Khóa) & Tab 4 (Note) filter UI states!
    if (els.catGrade) els.catGrade.value = catalogGradeFilter || 'toan12';
    if (els.catChapter) els.catChapter.value = catalogChapterFilter || 'all';
    if (els.catStatus) els.catStatus.value = catalogStatusFilter || 'all';
    if (els.vlistSearch && document.activeElement !== els.vlistSearch) {
      els.vlistSearch.value = vlistSearchQuery || '';
    }
    els.root.querySelectorAll('#kav-kind-pills .kav-pill-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.kind === catalogKindFilter);
    });
    els.root.querySelectorAll('#kav-notes-filter-pills .kav-pill-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.nf === notesStatusFilter);
    });
    els.root.querySelectorAll('#kav-notes-grade-pills .kav-pill-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.ng === notesGradeFilter);
    });
    els.root.classList.toggle('kav-minimized', Boolean(state.minimized));
    els.minBtn.textContent = state.minimized ? '+' : '−';
  }

  function renderOverlayStatus() {
    if (!els.root) return;
    const running = Boolean(state.isRunning);
    const clockStr = formatDuration(getTotalElapsedMs());
    const sum = computeCourseSummary();
    const curSlug = getCurrentExerciseSlug();
    const curProg = curSlug ? getItemProgress(curSlug) : null;

    els.dot.classList.toggle('kav-active', running);
    if (els.hdrPct) els.hdrPct.textContent = `KAV ${sum.displayPct}%`;
    if (els.curItemLbl) {
      const accShort = activeAccount.label ? ` • 👤 ${activeAccount.label}` : '';
      els.curItemLbl.textContent = isTimeFarmMode()
        ? `⏱️ Cày TG (Nguyên hàm gốc)${accShort}`
        : `⏱ Đã treo học${accShort}`;
    }
    els.elapsed.textContent = clockStr;
    els.miniSummary.textContent = `${clockStr} • ${running ? miniSummaryText : 'Tạm dừng'}`;
    els.statusMsg.textContent = currentStatus;
    els.progressBar.style.width = `${thinkProgressPct}%`;
    els.mathPreview.textContent = currentMathPreview;

    if (els.pillNoHint) {
      const noHint = state.neverUseHints !== false;
      const maxF = Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5));
      els.pillNoHint.textContent = noHint
        ? state.autoHintSkipAfter5Fails === true
          ? `🛡️ 0 Gợi ý (${maxF}→Note)`
          : '🛡️ 100% 0 Gợi ý'
        : '⚠️ Cho phép Gợi ý';
      els.pillNoHint.className = `kav-badge-pill ${noHint ? 'ok' : 'warn'}`;
    }
    if (els.tabNotesBtn) {
      const todoNotes = failedNotesList.filter((n) => n.status !== 'reviewed').length;
      els.tabNotesBtn.textContent = todoNotes > 0 ? `📝 Note(${todoNotes})` : '📝 Note';
    }
    if (els.pillKavItem) {
      if (curProg && curSlug) {
        const p = curProg.completed ? 100 : curProg.pct || 0;
        els.pillKavItem.textContent = `📌 Mục này: ${p}%`;
        els.pillKavItem.className = `kav-badge-pill ${p >= 100 ? 'ok' : ''}`;
      } else {
        els.pillKavItem.textContent = `📊 ${sum.doneItems}/${sum.totalItems} mục`;
        els.pillKavItem.className = 'kav-badge-pill';
      }
    }
    if (els.pillAi) {
      const hasKey = Boolean(String(state.geminiApiKey || '').trim()) && state.geminiMode !== 'off';
      els.pillAi.textContent = hasKey ? `🤖 ${getEffectiveGeminiModel()}` : '🤖 AI: Cục bộ 100%';
      els.pillAi.className = `kav-badge-pill ${hasKey ? 'ai' : ''}`;
    }
    const sched = getAutoStopStatus(Date.now());
    if (els.pillSched) {
      els.pillSched.style.display = sched.active ? '' : 'none';
      if (sched.active) els.pillSched.textContent = sched.shortBadge;
    }
    if (els.schedBadge) {
      els.schedBadge.textContent = sched.active ? `${sched.shortBadge} ▾` : 'Tắt ▾';
      els.schedBadge.style.color = sched.active ? '#fde68a' : '#94a3b8';
    }
    if (els.schedLive) {
      els.schedLive.classList.toggle('off', !sched.active);
      els.schedLive.textContent = sched.active ? `⏰ ${sched.label}` : `⏰ ${sched.label}`;
    }

    els.statSolved.textContent = String(state.stats?.solved || 0);
    if (els.statArticles) els.statArticles.textContent = String(state.stats?.articlesRead || 0);
    els.statVideos.textContent = String(state.stats?.videosWatched || 0);
    els.statLoops.textContent = String(state.stats?.loops || 0);

    els.miniPlayBtn.textContent = running ? '⏸' : '▶';
    els.miniPlayBtn.classList.toggle('running', running);

    els.nightBtn.classList.toggle('kav-night-active', Boolean(state.nightMode));
    if (els.veil) {
      els.veil.classList.toggle('kav-veil-on', Boolean(state.nightMode));
    }

    if (running) {
      els.runBtn.textContent = '⏸ Tạm dừng';
      els.runBtn.classList.add('kav-stop');
    } else {
      els.runBtn.textContent = '▶ Bắt đầu chạy';
      els.runBtn.classList.remove('kav-stop');
    }
    renderClassVideoListIfVisible(false);
    renderStatsPaneIfVisible(false);
    renderNotesPaneIfVisible(false);
  }

  // =========================================================================
  // 10. Bootstrap, Exhaustive Scan on Startup & Periodic Study Time Auto-Save
  // =========================================================================
  let lastObservedPath = location.pathname;
  let lastStudySaveMs = Date.now();

  async function init() {
    await loadState();
    while (!document.body) await sleep(80);

    buildOverlay();
    applyDesktopModeAndResponsiveScale();
    syncWakeLockAndKeepAlive();
    kavPushLog('DOM', 'Khởi động KAV Pro v10.0 — Full Toán 10, 11 & 12 (0 Gợi ý • Thống kê Video 7 Khối & Hẹn Giờ Dừng • Lưu Note Ngay Lần Sai 1 • Vá Lủng Tinh Thông 100%)');

    // Check if this tab was spawned as a Multi-Tab Parallel Worker by background.js
    await registerAsParallelWorker();
    if (activeWorkerTask?.isSplitWindow) {
      applyDesktopModeAndResponsiveScale();
    }

    // Immediately detect active KAV account BEFORE first cycle so Account B NEVER inherits Account A's progress!
    try {
      const accRes = await callPageBridge('get_account_identity', {}, 1500);
      if (accRes && accRes.account && accRes.account.key) {
        syncActiveAccount(accRes.account, { triggerScanOnSwitch: false });
      }
    } catch (_) {}

    // Proactively open sidebar + run Exhaustive Full-Course Scan immediately on ANY KAV page!
    setTimeout(async () => {
      try {
        if (state.alwaysOpenSidebar !== false) {
          await callPageBridge('ensure_sidebar', {}, 3500);
        }
        await triggerExhaustiveScan(false);
      } catch (_) {}
    }, 1000);

    // If unlocked & user initiated logout->switch or auto-login on /login, fill right away!
    if (isLicenseUnlocked() && /\/login\b/i.test(location.pathname) && (state.pendingAutoLogin || state.autoLoginEnabled)) {
      if (state.kavAccountUser && state.kavAccountPass) {
        setTimeout(() => {
          if (isLicenseUnlocked() && loginPageAttemptCount === 0) {
            performKavAutoLogin({ forceNavigate: false });
          }
        }, 900);
      }
    }

    if (state.isRunning && isLicenseUnlocked()) {
      if (!state.sessionStartedAt) {
        state.sessionStartedAt = Date.now();
        saveState();
      }
      setStatus(
        activeWorkerTask
          ? `⚡ Luồng Song Song #${activeWorkerTask.slot} đang chạy: ${activeWorkerTask.title || activeWorkerTask.slug}`
          : isTimeFarmMode()
            ? '⏱️ KAV Pro v10.0 sẵn sàng — Auto Cày Thời Gian (Lặp Nguyên hàm gốc • 0 Gợi ý)!'
            : isTurboMode()
              ? '⚡ KAV Pro v10.0 SIÊU TỐC CẤP BÁCH 0–1s sẵn sàng (0ms chờ • Toán 10, 11 & 12)!'
              : `🚀 KAV Pro v10.0 sẵn sàng (Toán 10, 11 & 12 • ${parseNonNegSec(state.minThinkSec, 5)}–${parseNonNegSec(state.maxThinkSec, 15)}s • Tinh thông Từng bài / Nhảy cóc)!`,
        activeWorkerTask ? `Luồng #${activeWorkerTask.slot}` : isTurboMode() ? '⚡ Siêu tốc!' : 'Đang quét...'
      );
      setTimeout(() => {
        if (state.isRunning && isLicenseUnlocked() && !isBusy) runSingleCycle();
      }, isTurboMode() ? 150 : 600);
    } else if (isLicenseUnlocked()) {
      setStatus('⏸ Đang tạm dừng. Bấm ▶ để bắt đầu.', 'Tạm dừng');
    }

    let parallelPollTick = 0;
    setInterval(() => {
      if (!document.getElementById('kav-auto-overlay') && document.body) {
        buildOverlay();
      }
      // Keep parallel worker heartbeat alive + refresh Parallel tab UI every 3s when open
      if (activeWorkerTask && state.isRunning && isLicenseUnlocked()) {
        sendWorkerHeartbeat({ status: miniSummaryText || currentStatus });
      }
      parallelPollTick++;
      if (state.activeTab === 'parallel' && parallelPollTick % 3 === 0) {
        refreshParallelStatus().catch(() => {});
      }
      // Detect SPA route transitions & auto-refresh sidebar % + account identity
      if (location.pathname !== lastObservedPath) {
        lastObservedPath = location.pathname;
        loginPageAttemptCount = 0;
        callPageBridge('read_sidebar_progress', {}, 2500)
          .then((sb) => {
            if (sb?.account) {
              syncActiveAccount(sb.account, { triggerScanOnSwitch: true });
            }
            if (sb?.progressBySlug || sb?.courseMastery) {
              mergeProgressMap(sb.progressBySlug, sb.courseMastery);
            }
          })
          .catch(() => {});
      }
      // Auto-save study time into persistent daily analytics every 15s while running
      const now = Date.now();
      if (state.isRunning && isLicenseUnlocked() && now - lastStudySaveMs >= 15000) {
        const deltaSec = Math.round((now - lastStudySaveMs) / 1000);
        lastStudySaveMs = now;
        const dKey = todayDateKey();
        if (!analyticsData.daily) analyticsData.daily = {};
        if (!analyticsData.daily[dKey]) {
          analyticsData.daily[dKey] = { solved: 0, firstTry: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
        }
        analyticsData.daily[dKey].studySec = (analyticsData.daily[dKey].studySec || 0) + deltaSec;
        analyticsData.totalStudySec = (analyticsData.totalStudySec || 0) + deltaSec;
        persistProgressAndAnalytics();
      } else if (!state.isRunning) {
        lastStudySaveMs = now;
      }

      if (state.isRunning && checkAndHandleTargetDurationReached()) {
        renderOverlayStatus();
        return;
      }

      renderOverlayStatus();
      if (state.isRunning && isLicenseUnlocked() && !isBusy && Date.now() - lastTickTs >= 950) {
        lastTickTs = Date.now();
        runSingleCycle();
      }
    }, 950);
  }

  init();
})();
