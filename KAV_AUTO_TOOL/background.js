/**
 * KAV Auto Study v7.4 - Background Service Worker (background.js)
 * Features:
 *  - State migration (default 5-15s, customizable PC uiScale/panelWidth)
 *  - Multi-Tab Parallel Execution Orchestrator (Parallel Exercises + Parallel Videos + Auto Focus Video Carousel!)
 *  - CSP-safe Gemini API & DkTEST Key API proxies
 */
const STATE_SCHEMA_VERSION = 12;
const PARALLEL_STORE_KEY = 'kavParallelSession_v74';
const PARALLEL_ALARM_NAME = 'kav_parallel_focus_keepalive';

const DEFAULT_STATE = {
  stateVersion: STATE_SCHEMA_VERSION,
  isRunning: true,
  playlistScope: 'single_current',
  loopsPerExercise: 1,
  require100Percent: true,
  neverUseHints: true,
  autoHintSkipAfter5Fails: false,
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
  mode: 'solve_100_mastery',
  minThinkSec: 5,
  maxThinkSec: 15,
  targetDurationMin: 0,
  keepAwake: true,
  nightMode: false,
  autoLoginEnabled: false,
  kavAccountUser: '',
  kavAccountPass: '',
  savedKavAccounts: [],
  pendingAutoLogin: false,
  geminiApiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  geminiMode: 'fallback',
  geminiThinkingLevel: 'low',
  lockedUrl:
    'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration',
  minimized: false,
  sessionStartedAt: Date.now(),
  accumulatedMs: 0,
  stats: {
    solved: 0,
    firstTrySolved: 0,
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

function createEmptyParallelSession() {
  return {
    active: false,
    sessionId: '',
    mode: 'parallel_hybrid', // 'parallel_exercises' | 'parallel_videos' | 'parallel_hybrid'
    exerciseThreads: 2,
    videoThreads: 2,
    autoFocusVideos: true,
    videoFocusRotateSec: 8,
    exerciseQueue: [],
    videoQueue: [],
    completedSlugs: [],
    totalInitial: 0,
    workers: {}, // tabId -> { tabId, windowId, slot, role, slug, url, title, kind, pct, status, needsFocus, startedAt, lastBeatAt }
    activeFocusTabId: null,
    lastFocusRotateAt: 0,
    focusCursor: 0,
    startedAt: 0
  };
}

let parallelSession = createEmptyParallelSession();
let parallelLoaded = false;
let focusTickTimer = null;

async function ensureParallelLoaded() {
  if (parallelLoaded) return parallelSession;
  try {
    const res = await chrome.storage.local.get([PARALLEL_STORE_KEY]);
    if (res && res[PARALLEL_STORE_KEY] && typeof res[PARALLEL_STORE_KEY] === 'object') {
      parallelSession = { ...createEmptyParallelSession(), ...res[PARALLEL_STORE_KEY] };
    }
  } catch (_) {}
  parallelLoaded = true;
  if (parallelSession.active) startFocusTicker();
  return parallelSession;
}

async function saveParallelSession() {
  try {
    await chrome.storage.local.set({ [PARALLEL_STORE_KEY]: parallelSession });
  } catch (_) {}
  updateBadgeFromState();
}

async function updateBadgeFromState(explicitRunning) {
  if (parallelSession.active) {
    const activeCount = Object.values(parallelSession.workers || {}).filter((w) => w && w.status !== 'finished').length;
    chrome.action.setBadgeText({ text: activeCount > 0 ? `x${activeCount}` : 'PAR' });
    chrome.action.setBadgeBackgroundColor({ color: '#0284c7' });
    return;
  }
  if (typeof explicitRunning === 'boolean') {
    chrome.action.setBadgeText({ text: explicitRunning ? 'ON' : '' });
    if (explicitRunning) chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
    return;
  }
  try {
    const res = await chrome.storage.local.get(['kavState']);
    const running = Boolean(res?.kavState?.isRunning);
    chrome.action.setBadgeText({ text: running ? 'ON' : '' });
    if (running) chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
  } catch (_) {}
}

function getActiveAssignedSlugsSet() {
  const s = new Set(parallelSession.completedSlugs || []);
  for (const w of Object.values(parallelSession.workers || {})) {
    if (w && w.slug && w.status !== 'finished') s.add(w.slug);
  }
  return s;
}

function popNextUnclaimedItem(role) {
  const queue = role === 'video' ? parallelSession.videoQueue : parallelSession.exerciseQueue;
  if (!Array.isArray(queue) || queue.length === 0) return null;
  const taken = getActiveAssignedSlugsSet();
  while (queue.length > 0) {
    const candidate = queue.shift();
    if (!candidate || !candidate.slug || !candidate.url) continue;
    if (!taken.has(candidate.slug)) return candidate;
  }
  return null;
}

function startFocusTicker() {
  if (focusTickTimer) clearInterval(focusTickTimer);
  focusTickTimer = setInterval(() => {
    rotateVideoFocusIfDue(false).catch(() => {});
  }, 2000);
  try {
    if (chrome.alarms) {
      chrome.alarms.create(PARALLEL_ALARM_NAME, { periodInMinutes: 0.5 });
    }
  } catch (_) {}
}

function stopFocusTicker() {
  if (focusTickTimer) {
    clearInterval(focusTickTimer);
    focusTickTimer = null;
  }
  try {
    if (chrome.alarms) chrome.alarms.clear(PARALLEL_ALARM_NAME);
  } catch (_) {}
}

/**
 * Smart Foreground Focus Carousel for Parallel Video Watching:
 * Chrome pauses/throttles hidden video tabs & KAV checks tab visibility to award 100% video progress.
 * Rotating foreground focus smoothly across active video tabs (prioritizing videos near 85-100% completion!)
 * guarantees EVERY parallel video tab reliably gets 100% KAV credit!
 */
async function rotateVideoFocusIfDue(force = false) {
  await ensureParallelLoaded();
  if (!parallelSession.active || !parallelSession.autoFocusVideos) return;

  const videoWorkers = Object.values(parallelSession.workers || {})
    .filter((w) => w && w.role === 'video' && w.status !== 'finished' && w.tabId)
    .sort((a, b) => (a.slot || 0) - (b.slot || 0));

  if (videoWorkers.length === 0) return;

  const now = Date.now();
  const rotateMs = Math.max(4, Math.min(25, Number(parallelSession.videoFocusRotateSec) || 8)) * 1000;

  // Priority 1: Any video worker actively requesting foreground focus (e.g. near 85-100% or stalled player)
  const urgentWorker = videoWorkers.find((w) => w.needsFocus && w.tabId !== parallelSession.activeFocusTabId);
  if (!force && !urgentWorker && now - (parallelSession.lastFocusRotateAt || 0) < rotateMs) {
    return;
  }

  let target = urgentWorker || null;
  if (!target) {
    const idx = (parallelSession.focusCursor || 0) % videoWorkers.length;
    target = videoWorkers[idx];
    parallelSession.focusCursor = (idx + 1) % videoWorkers.length;
  }

  if (!target || !target.tabId) return;
  try {
    const tabInfo = await chrome.tabs.get(target.tabId).catch(() => null);
    if (!tabInfo) {
      delete parallelSession.workers[String(target.tabId)];
      await saveParallelSession();
      return;
    }
    await chrome.tabs.update(target.tabId, { active: true });
    parallelSession.activeFocusTabId = target.tabId;
    parallelSession.lastFocusRotateAt = now;
    if (target.needsFocus) target.needsFocus = false;
    await saveParallelSession();
  } catch (_) {}
}

async function startParallelSession(cfg = {}) {
  await ensureParallelLoaded();

  // Enforce license presence when stored key is checked by UI
  const mode = ['parallel_exercises', 'parallel_videos', 'parallel_hybrid'].includes(cfg.mode)
    ? cfg.mode
    : 'parallel_hybrid';
  const exThreads = mode === 'parallel_videos' ? 0 : Math.max(1, Math.min(6, Number(cfg.exerciseThreads) || 2));
  const vidThreads = mode === 'parallel_exercises' ? 0 : Math.max(1, Math.min(6, Number(cfg.videoThreads) || 2));
  const autoFocusVideos = cfg.autoFocusVideos !== false;
  const videoFocusRotateSec = Math.max(4, Math.min(25, Number(cfg.videoFocusRotateSec) || 8));

  // Filter out items already 100% completed in stored KAV progress (if skipMastered !== false)
  let doneSlugSet = new Set();
  if (cfg.skipMastered !== false) {
    try {
      const store = await chrome.storage.local.get(['kavCourseProgress_v7']);
      const items = store?.kavCourseProgress_v7?.items || {};
      for (const [slug, rec] of Object.entries(items)) {
        if (rec && (rec.completed || (Number(rec.pct) || 0) >= 100)) doneSlugSet.add(slug);
      }
    } catch (_) {}
  }

  const dedupQueue = (arr) => {
    const seen = new Set();
    const out = [];
    for (const it of Array.isArray(arr) ? arr : []) {
      if (!it || !it.slug || !it.url || seen.has(it.slug) || doneSlugSet.has(it.slug)) continue;
      seen.add(it.slug);
      out.push({ slug: it.slug, url: it.url, title: it.title || it.slug, kind: it.kind || 'e' });
    }
    return out;
  };

  const exerciseQueue = exThreads > 0 ? dedupQueue(cfg.exerciseQueue) : [];
  const videoQueue = vidThreads > 0 ? dedupQueue(cfg.videoQueue) : [];

  if (exerciseQueue.length === 0 && videoQueue.length === 0) {
    return {
      ok: false,
      reason: '🎉 Toàn bộ các mục trong danh sách đã hoàn thành 100% trên KAV (hoặc danh sách trống)!'
    };
  }

  // Stop any previous session workers cleanly without forcing close unless requested
  parallelSession = {
    active: true,
    sessionId: `par_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    mode,
    exerciseThreads: exThreads,
    videoThreads: vidThreads,
    autoFocusVideos,
    videoFocusRotateSec,
    exerciseQueue,
    videoQueue,
    completedSlugs: [],
    totalInitial: exerciseQueue.length + videoQueue.length,
    workers: {},
    activeFocusTabId: null,
    lastFocusRotateAt: 0,
    focusCursor: 0,
    startedAt: Date.now()
  };

  let slot = 0;
  let spawned = 0;
  let firstVideoTabId = null;

  const spawnWorkerTab = async (role, makeActive) => {
    const item = popNextUnclaimedItem(role);
    if (!item) return null;
    slot++;
    const tab = await chrome.tabs.create({ url: item.url, active: Boolean(makeActive) });
    if (!tab || !tab.id) return null;
    parallelSession.workers[String(tab.id)] = {
      tabId: tab.id,
      windowId: tab.windowId || null,
      slot,
      role,
      slug: item.slug,
      url: item.url,
      title: item.title,
      kind: item.kind,
      pct: 0,
      status: 'Đang mở tab...',
      needsFocus: false,
      startedAt: Date.now(),
      lastBeatAt: Date.now()
    };
    spawned++;
    if (role === 'video' && !firstVideoTabId) firstVideoTabId = tab.id;
    return parallelSession.workers[String(tab.id)];
  };

  // Spawn Video threads first (focus first video tab immediately so playback starts cleanly!)
  for (let i = 0; i < vidThreads; i++) {
    await spawnWorkerTab('video', autoFocusVideos && i === 0);
  }
  // Spawn Exercise threads in parallel
  for (let i = 0; i < exThreads; i++) {
    await spawnWorkerTab('exercise', false);
  }

  if (firstVideoTabId) {
    parallelSession.activeFocusTabId = firstVideoTabId;
    parallelSession.lastFocusRotateAt = Date.now();
  }

  await saveParallelSession();
  startFocusTicker();
  return { ok: true, spawned, session: getPublicParallelSnapshot() };
}

async function stopParallelSession({ closeTabs = false } = {}) {
  await ensureParallelLoaded();
  stopFocusTicker();
  const workerList = Object.values(parallelSession.workers || {});
  parallelSession.active = false;

  if (closeTabs) {
    const ids = workerList.map((w) => w.tabId).filter((id) => typeof id === 'number');
    parallelSession.workers = {};
    if (ids.length > 0) {
      try { await chrome.tabs.remove(ids); } catch (_) {}
    }
  } else {
    for (const w of workerList) {
      if (w && w.tabId) {
        try {
          chrome.tabs.sendMessage(w.tabId, { type: 'KAV_WORKER_STOP' }).catch(() => {});
        } catch (_) {}
      }
    }
  }

  await saveParallelSession();
  return { ok: true, session: getPublicParallelSnapshot() };
}

async function handleWorkerItemDone(tabId, completedSlug) {
  await ensureParallelLoaded();
  const key = String(tabId);
  const w = parallelSession.workers[key];
  if (!w) return { ok: false, reason: 'not_a_worker' };

  const slugToMark = completedSlug || w.slug;
  if (slugToMark && !parallelSession.completedSlugs.includes(slugToMark)) {
    parallelSession.completedSlugs.push(slugToMark);
  }

  if (!parallelSession.active) {
    w.status = 'Đã dừng';
    w.pct = 100;
    await saveParallelSession();
    return { ok: true, finished: true };
  }

  const nextItem = popNextUnclaimedItem(w.role);
  if (nextItem) {
    w.slug = nextItem.slug;
    w.url = nextItem.url;
    w.title = nextItem.title;
    w.kind = nextItem.kind;
    w.pct = 0;
    w.status = 'Đang chuyển bài mới...';
    w.needsFocus = w.role === 'video';
    w.startedAt = Date.now();
    w.lastBeatAt = Date.now();
    await saveParallelSession();
    return { ok: true, nextTask: { ...w, sessionId: parallelSession.sessionId } };
  }

  // No more items for this worker's role
  w.status = 'finished';
  w.pct = 100;
  w.needsFocus = false;

  const anyStillWorking = Object.values(parallelSession.workers).some((x) => x && x.status !== 'finished');
  if (!anyStillWorking) {
    parallelSession.active = false;
    stopFocusTicker();
  } else if (w.role === 'video') {
    rotateVideoFocusIfDue(true).catch(() => {});
  }

  await saveParallelSession();
  return { ok: true, finished: true, allDone: !anyStillWorking };
}

function getPublicParallelSnapshot() {
  const workers = Object.values(parallelSession.workers || {}).sort((a, b) => (a.slot || 0) - (b.slot || 0));
  return {
    active: Boolean(parallelSession.active),
    sessionId: parallelSession.sessionId,
    mode: parallelSession.mode,
    exerciseThreads: parallelSession.exerciseThreads,
    videoThreads: parallelSession.videoThreads,
    autoFocusVideos: Boolean(parallelSession.autoFocusVideos),
    videoFocusRotateSec: parallelSession.videoFocusRotateSec,
    remainingExercises: (parallelSession.exerciseQueue || []).length,
    remainingVideos: (parallelSession.videoQueue || []).length,
    completedCount: (parallelSession.completedSlugs || []).length,
    totalInitial: parallelSession.totalInitial || 0,
    activeFocusTabId: parallelSession.activeFocusTabId,
    startedAt: parallelSession.startedAt || 0,
    workers: workers.map((w) => ({
      ...w,
      isFocused: w.tabId === parallelSession.activeFocusTabId
    }))
  };
}

if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.onRemoved) {
  chrome.tabs.onRemoved.addListener(async (tabId) => {
    await ensureParallelLoaded();
    const key = String(tabId);
    const w = parallelSession.workers[key];
    if (!w) return;
    // Return unfinished item to queue if user closed worker tab manually while session is running
    if (parallelSession.active && w.status !== 'finished' && w.slug && !(parallelSession.completedSlugs || []).includes(w.slug)) {
      const targetQueue = w.role === 'video' ? parallelSession.videoQueue : parallelSession.exerciseQueue;
      targetQueue.unshift({ slug: w.slug, url: w.url, title: w.title, kind: w.kind });
    }
    delete parallelSession.workers[key];
    const anyLeft = Object.values(parallelSession.workers).some((x) => x && x.status !== 'finished');
    if (!anyLeft && parallelSession.active) {
      parallelSession.active = false;
      stopFocusTicker();
    }
    await saveParallelSession();
  });
}

if (typeof chrome !== 'undefined' && chrome.alarms && chrome.alarms.onAlarm) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm?.name === PARALLEL_ALARM_NAME) {
      rotateVideoFocusIfDue(false).catch(() => {});
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.remove(['kavLearnedCache', 'kavLearnedCache_v4', 'kavLearnedCache_v5']);
  chrome.storage.local.get(['kavState'], (res) => {
    const prev = res?.kavState;
    if (!prev) {
      chrome.storage.local.set({ kavState: DEFAULT_STATE });
      updateBadgeFromState(true);
    } else if (!prev.stateVersion || prev.stateVersion < STATE_SCHEMA_VERSION) {
      const upgraded = {
        ...DEFAULT_STATE,
        ...prev,
        videoSpeed: !prev.stateVersion || prev.stateVersion < 7 ? 2.0 : Number(prev.videoSpeed) || 2.0,
        minThinkSec: !prev.stateVersion || prev.stateVersion < 11 ? 5 : (Number.isFinite(Number(prev.minThinkSec)) ? Math.max(0, Number(prev.minThinkSec)) : 5),
        maxThinkSec: !prev.stateVersion || prev.stateVersion < 11 ? 15 : (Number.isFinite(Number(prev.maxThinkSec)) ? Math.max(0, Number(prev.maxThinkSec)) : 15),
        uiScale: Number(prev.uiScale) >= 0.7 && Number(prev.uiScale) <= 1.5 ? Number(prev.uiScale) : 1.0,
        panelWidth: Number(prev.panelWidth) >= 320 && Number(prev.panelWidth) <= 760 ? Number(prev.panelWidth) : 405,
        neverUseHints: true,
        autoHintSkipAfter5Fails: !prev.stateVersion || prev.stateVersion < 10 ? false : Boolean(prev.autoHintSkipAfter5Fails),
        skipMasteredItems: prev.skipMasteredItems !== false,
        geminiModel: prev.geminiModel || 'gemini-3.5-flash-lite',
        geminiMode: prev.geminiMode || 'fallback',
        geminiThinkingLevel: prev.geminiThinkingLevel || 'low',
        playlistScope: prev.playlistScope || 'single_current',
        loopsPerExercise: prev.loopsPerExercise || 1,
        stateVersion: STATE_SCHEMA_VERSION,
        stats: {
          ...DEFAULT_STATE.stats,
          ...(prev.stats || {})
        }
      };
      chrome.storage.local.set({ kavState: upgraded });
      updateBadgeFromState(Boolean(upgraded.isRunning));
    } else {
      updateBadgeFromState(Boolean(prev.isRunning));
    }
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.kavState?.newValue) {
    updateBadgeFromState(Boolean(changes.kavState.newValue.isRunning));
  }
});

// Message Router: Parallel Multi-Tab Orchestrator + CSP-Safe API Proxies
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'KAV_PARALLEL_START') {
    startParallelSession(msg.config || {})
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, reason: err?.message || String(err) }));
    return true;
  }

  if (msg?.type === 'KAV_PARALLEL_STOP') {
    stopParallelSession({ closeTabs: Boolean(msg.closeTabs) })
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, reason: err?.message || String(err) }));
    return true;
  }

  if (msg?.type === 'KAV_PARALLEL_STATUS') {
    ensureParallelLoaded()
      .then(() => sendResponse({ ok: true, session: getPublicParallelSnapshot() }))
      .catch((err) => sendResponse({ ok: false, reason: err?.message || String(err) }));
    return true;
  }

  if (msg?.type === 'KAV_PARALLEL_FOCUS_TAB') {
    const tid = Number(msg.tabId);
    if (tid > 0) {
      chrome.tabs
        .update(tid, { active: true })
        .then(async () => {
          await ensureParallelLoaded();
          parallelSession.activeFocusTabId = tid;
          parallelSession.lastFocusRotateAt = Date.now();
          await saveParallelSession();
          sendResponse({ ok: true });
        })
        .catch(() => sendResponse({ ok: false }));
      return true;
    }
    sendResponse({ ok: false });
    return false;
  }

  if (msg?.type === 'KAV_WORKER_REGISTER') {
    const tid = sender?.tab?.id;
    ensureParallelLoaded().then((ps) => {
      if (!tid || !ps.active) {
        sendResponse({ ok: true, assigned: false });
        return;
      }
      const w = ps.workers[String(tid)];
      if (!w || w.status === 'finished') {
        sendResponse({ ok: true, assigned: false });
        return;
      }
      w.lastBeatAt = Date.now();
      sendResponse({ ok: true, assigned: true, task: { ...w, sessionId: ps.sessionId } });
    });
    return true;
  }

  if (msg?.type === 'KAV_WORKER_HEARTBEAT') {
    const tid = sender?.tab?.id;
    ensureParallelLoaded().then(async (ps) => {
      if (!tid || !ps.workers[String(tid)]) {
        sendResponse({ ok: false });
        return;
      }
      const w = ps.workers[String(tid)];
      if (typeof msg.pct === 'number') w.pct = Math.max(0, Math.min(100, Math.round(msg.pct)));
      if (msg.status) w.status = String(msg.status).slice(0, 60);
      if (typeof msg.needsFocus === 'boolean') w.needsFocus = msg.needsFocus;
      w.lastBeatAt = Date.now();
      await saveParallelSession();
      if (ps.active && ps.autoFocusVideos) {
        try { await rotateVideoFocusIfDue(false); } catch (_) {}
      }
      sendResponse({ ok: true, active: ps.active, isFocused: ps.activeFocusTabId === tid });
    });
    return true;
  }

  if (msg?.type === 'KAV_WORKER_ITEM_DONE') {
    const tid = sender?.tab?.id;
    if (!tid) {
      sendResponse({ ok: false });
      return false;
    }
    handleWorkerItemDone(tid, msg.slug)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, reason: err?.message || String(err) }));
    return true;
  }

  if (msg?.type === 'KAV_DKTEST_FETCH') {
    const url = String(msg.url || '');
    if (!/^https:\/\/dk-test-v3\.vercel\.app\/api\/kav-keys\//.test(url)) {
      sendResponse({ ok: false, status: 400, data: { reason: 'URL máy chủ DkTEST không hợp lệ' } });
      return false;
    }
    const method = (msg.method || 'POST').toUpperCase();
    const init = {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      cache: 'no-store'
    };
    if (msg.body && method === 'POST') {
      init.body = typeof msg.body === 'string' ? msg.body : JSON.stringify(msg.body);
    }
    fetch(url, init)
      .then(async (resp) => {
        const data = await resp.json().catch(() => null);
        sendResponse({ ok: resp.ok, status: resp.status, data });
      })
      .catch(() => {
        sendResponse({ ok: false, status: 0, networkError: true, data: null });
      });
    return true;
  }

  if (msg?.type === 'KAV_GEMINI_HTTP') {
    const url = String(msg.url || '');
    if (!url.startsWith('https://generativelanguage.googleapis.com/')) {
      sendResponse({ ok: false, error: 'URL không hợp lệ' });
      return false;
    }
    const method = (msg.method || 'POST').toUpperCase();
    const init = { method };
    if (msg.body && method === 'POST') {
      init.headers = { 'Content-Type': 'application/json' };
      init.body = JSON.stringify(msg.body);
    }
    fetch(url, init)
      .then(async (resp) => {
        const text = await resp.text();
        let data = null;
        try { data = JSON.parse(text); } catch (_) {}
        sendResponse({ ok: resp.ok, status: resp.status, data, text });
      })
      .catch((err) => {
        sendResponse({ ok: false, status: 0, error: err?.message || String(err) });
      });
    return true;
  }
  return false;
});
