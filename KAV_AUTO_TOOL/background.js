/**
 * KAV Auto Study v7.3 - Background Service Worker (background.js)
 * Handles state migration (default 5-15s), badge status, Gemini API proxy, and DkTEST Firestore Key API proxy.
 */
const STATE_SCHEMA_VERSION = 11;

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

function updateBadge(isRunning) {
  if (isRunning) {
    chrome.action.setBadgeText({ text: 'ON' });
    chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.remove(['kavLearnedCache', 'kavLearnedCache_v4', 'kavLearnedCache_v5']);
  chrome.storage.local.get(['kavState'], (res) => {
    const prev = res?.kavState;
    if (!prev) {
      chrome.storage.local.set({ kavState: DEFAULT_STATE });
      updateBadge(true);
    } else if (!prev.stateVersion || prev.stateVersion < STATE_SCHEMA_VERSION) {
      const upgraded = {
        ...DEFAULT_STATE,
        ...prev,
        videoSpeed: !prev.stateVersion || prev.stateVersion < 7 ? 2.0 : Number(prev.videoSpeed) || 2.0,
        minThinkSec: !prev.stateVersion || prev.stateVersion < 11 ? 5 : (Number.isFinite(Number(prev.minThinkSec)) ? Math.max(0, Number(prev.minThinkSec)) : 5),
        maxThinkSec: !prev.stateVersion || prev.stateVersion < 11 ? 15 : (Number.isFinite(Number(prev.maxThinkSec)) ? Math.max(0, Number(prev.maxThinkSec)) : 15),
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
      updateBadge(Boolean(upgraded.isRunning));
    } else {
      updateBadge(Boolean(prev.isRunning));
    }
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.kavState?.newValue) {
    updateBadge(Boolean(changes.kavState.newValue.isRunning));
  }
});

// CSP-Safe Proxies: Gemini API + DkTEST Firestore License Key API
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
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
        const data = await resp.json().catch(() => ({}));
        sendResponse({
          ok: resp.ok,
          status: resp.status,
          data,
          error: resp.ok ? null : data?.error?.message || `HTTP ${resp.status}`
        });
      })
      .catch((err) => {
        sendResponse({ ok: false, error: err?.message || String(err) });
      });
    return true; // keep message channel open for async response
  }
  return false;
});
