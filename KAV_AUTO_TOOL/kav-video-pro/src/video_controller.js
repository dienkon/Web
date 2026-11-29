/**
 * KAV Video Pro v1.1 — Standalone 100% KAV-Verified Auto Video (Lớp 6 → Lớp 12)
 * Upgrades:
 *  - Auto-scales panel to screen + Forces Desktop Mode (1360px) on Mobile/iOS/Android so KAV Sidebar stays open!
 *  - Interactive Live Video List of Current Class (Lớp 6–12: 770 videos) with live ✅ 100% KAV status & 1-click jump
 *  - Second-by-Second Detailed Console Monitor (Tick 1s, GraphQL, DOM, Errors) + Copy Log
 *  - Default 2x Muted + Strict KAV 100% Completion Gate + 1-Key = 1-Device Guard
 */
(function () {
  'use strict';

  if (window.__KAV_VIDPRO_CONTROLLER_LOADED__) return;
  window.__KAV_VIDPRO_CONTROLLER_LOADED__ = true;

  const STORAGE_STATE_KEY = 'kavVideoPro_state_v11';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const DEFAULT_STATE = {
    isRunning: true,
    scope: 'current_grade_videos', // Auto-follows current grade (6..12) OR explicit videos_lop_6..videos_lop_12
    videoSpeed: 2.0,               // Default x2
    muteAudio: true,               // Default muted
    forceDesktopMode: true,        // Always force Desktop layout on Mobile so KAV sidebar stays open!
    alwaysOpenSidebar: true,
    keepAwake: true,
    nightMode: false,
    minimized: false,
    expanded: false,
    activeTab: 'ctrl',             // 'ctrl' | 'list' | 'console'
    sessionStartedAt: Date.now(),
    accumulatedMs: 0,
    videosCompleted: 0
  };

  let state = { ...DEFAULT_STATE };
  let licenseInfo = { activated: false, deviceId: 'Đang tải...', keyNumber: 0, maskedKey: '' };
  let isBusy = false;
  let completedPathStamp = '';
  let reqIdCounter = 0;
  const pendingReqs = new Map();
  let completedSlugSet = new Set();

  // Live 1-Second Detailed Console Buffer
  const MAX_LOGS = 400;
  let consoleLogs = [];
  let consoleFilter = 'ALL';
  let consolePauseScroll = false;
  let listSearchQuery = '';
  let lastRenderedListSig = '';

  function pushLog(tag, msg) {
    const now = new Date();
    const pad = (n, l = 2) => String(n).padStart(l, '0');
    const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${pad(now.getMilliseconds(), 3)}`;
    consoleLogs.push({ ts, tag, msg: String(msg || '') });
    if (consoleLogs.length > MAX_LOGS) consoleLogs.shift();
    try {
      if (tag === 'ERR') console.error(`[KAV-VP ${ts}] [${tag}] ${msg}`);
      else console.log(`[KAV-VP ${ts}] [${tag}] ${msg}`);
    } catch (_) {}
    renderConsoleIfVisible();
  }

  let tracker = {
    path: '',
    startedAt: 0,
    ytEndedSince: 0,
    replayPasses: 0,
    ytPct: 0,
    kavPct: 0,
    kavSec: 0,
    curSec: 0,
    durSec: 0,
    playerState: -1,
    sidebarOpen: false,
    pendingGql: 0,
    isLoggedIn: true,
    title: ''
  };

  let statusText = 'Sẵn sàng xem tự động chuẩn 100% KAV (x2 • 🔇)';
  let shortStatus = 'Sẵn sàng';
  let wakeSentinel = null;
  let audioKeepAlive = null;
  let iosNoSleepVideo = null;

  // Listen to bridge responses AND live bridge GraphQL/DOM logs
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data) return;
    if (e.data.source === 'kav-vidpro-res') {
      const fn = pendingReqs.get(e.data.id);
      if (fn) {
        pendingReqs.delete(e.data.id);
        fn(e.data.result);
      }
    } else if (e.data.source === 'kav-vidpro-log') {
      pushLog(e.data.tag || 'SYS', e.data.msg || '');
    }
  });

  window.addEventListener('error', (ev) => {
    pushLog('ERR', `WindowError: ${ev.message || 'Unknown'}`);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    pushLog('ERR', `PromiseRejection: ${ev.reason?.message || ev.reason || 'Unknown'}`);
  });

  function callBridge(action, payload = {}) {
    if (window.KAVVideoBridge) {
      if (action === 'video_control') return window.KAVVideoBridge.videoControl(payload);
      if (action === 'click_inpage_video') return window.KAVVideoBridge.clickInPageVideo(payload);
      if (action === 'ensure_sidebar') return Promise.resolve(window.KAVVideoBridge.ensureSidebarOpen(true));
      if (action === 'scan_completed') return Promise.resolve({ completedSlugs: window.KAVVideoBridge.scanAllCompletedVideoSlugs() });
    }
    return new Promise((resolve) => {
      const id = 'vp_' + (++reqIdCounter) + '_' + Date.now();
      const timer = setTimeout(() => {
        pendingReqs.delete(id);
        resolve(null);
      }, 4000);
      pendingReqs.set(id, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
      window.postMessage({ source: 'kav-vidpro-req', id, action, payload }, '*');
    });
  }

  // =========================================================================
  // Force Desktop Viewport on Mobile + Adaptive Screen-Scaled Panel Sizing
  // =========================================================================
  function isMobileHardware() {
    const uaMob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
    const smallPhysical = Math.min(window.screen?.width || 1920, window.screen?.height || 1080) < 850;
    return uaMob || (navigator.maxTouchPoints > 0 && smallPhysical);
  }

  function applyDesktopModeAndResponsiveScale() {
    const mob = isMobileHardware();
    if (state.forceDesktopMode && mob) {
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
          pushLog('SYS', `🖥️ Đã ép chế độ Máy Tính (1360px) trên Mobile để luôn mở Sidebar tiến độ KAV`);
        }
      } catch (_) {}
    }

    const rootEl = document.getElementById('kav-vidpro-root');
    if (rootEl) {
      const scaledMobDesktop = mob && window.innerWidth >= 1024;
      rootEl.classList.toggle('vp-mobile-desktop', scaledMobDesktop);
      rootEl.classList.toggle('vp-expanded', Boolean(state.expanded));
    }
  }

  window.addEventListener('resize', applyDesktopModeAndResponsiveScale);

  function formatClock(ms) {
    const t = Math.max(0, Math.floor((ms || 0) / 1000));
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(Math.floor(t / 3600))}:${pad(Math.floor((t % 3600) / 60))}:${pad(t % 60)}`;
  }

  function formatMinSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function playerStateName(st) {
    return ({ '-1': 'CHƯA PHÁT', 0: 'HẾT YT', 1: 'ĐANG PHÁT', 2: 'TẠM DỪNG', 3: 'ĐANG TẢI', 5: 'SẴN SÀNG' })[String(st)] || String(st);
  }

  function getElapsedMs() {
    let total = state.accumulatedMs || 0;
    if (state.isRunning && licenseInfo.activated && state.sessionStartedAt) {
      total += Math.max(0, Date.now() - state.sessionStartedAt);
    }
    return total;
  }

  async function loadState() {
    let saved = null;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        saved = await new Promise((r) => chrome.storage.local.get([STORAGE_STATE_KEY], (res) => r(res?.[STORAGE_STATE_KEY] || null)));
      }
    } catch (_) {}
    if (!saved) {
      try {
        const raw = localStorage.getItem(STORAGE_STATE_KEY) || localStorage.getItem('kavVideoPro_state_v1');
        if (raw) saved = JSON.parse(raw);
      } catch (_) {}
    }
    if (saved) {
      state = {
        ...DEFAULT_STATE,
        ...saved,
        videoSpeed: Number(saved.videoSpeed) > 0 ? Number(saved.videoSpeed) : 2.0,
        muteAudio: saved.muteAudio !== false,
        forceDesktopMode: saved.forceDesktopMode !== false,
        alwaysOpenSidebar: saved.alwaysOpenSidebar !== false
      };
    }
  }

  function saveState() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_STATE_KEY]: state });
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  // Keep-Awake (PC + Android APK + iOS Safari)
  async function syncKeepAwakeAndDimmer() {
    try {
      if (window.KAVNativeAndroid) {
        if (typeof window.KAVNativeAndroid.setKeepAwake === 'function') {
          window.KAVNativeAndroid.setKeepAwake(Boolean(state.isRunning && state.keepAwake && licenseInfo.activated));
        }
        if (typeof window.KAVNativeAndroid.setNightDim === 'function') {
          window.KAVNativeAndroid.setNightDim(Boolean(state.nightMode));
        }
      }
    } catch (_) {}

    const active = Boolean(state.isRunning && state.keepAwake && licenseInfo.activated);
    if (active) {
      try {
        if ('wakeLock' in navigator && !wakeSentinel) {
          wakeSentinel = await navigator.wakeLock.request('screen');
          wakeSentinel.addEventListener('release', () => { wakeSentinel = null; });
        }
      } catch (_) {}
      try {
        if (!audioKeepAlive) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (Ctx) {
            audioKeepAlive = new Ctx();
            const osc = audioKeepAlive.createOscillator();
            const gain = audioKeepAlive.createGain();
            gain.gain.value = 0.00001;
            osc.connect(gain);
            gain.connect(audioKeepAlive.destination);
            osc.start();
          }
        } else if (audioKeepAlive.state === 'suspended') {
          audioKeepAlive.resume().catch(() => {});
        }
      } catch (_) {}
      try {
        if (!iosNoSleepVideo && isMobileHardware()) {
          const canvas = document.createElement('canvas');
          canvas.width = 2; canvas.height = 2;
          canvas.getContext('2d').fillRect(0, 0, 2, 2);
          if (typeof canvas.captureStream === 'function') {
            const v = document.createElement('video');
            v.dataset.kavKeepAwake = '1';
            v.setAttribute('playsinline', '');
            v.setAttribute('webkit-playsinline', '');
            v.muted = true; v.loop = true;
            v.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0.01;pointer-events:none;bottom:0;right:0;';
            v.srcObject = canvas.captureStream(1);
            document.body.appendChild(v);
            v.play().catch(() => {});
            iosNoSleepVideo = v;
          }
        }
      } catch (_) {}
    } else if (wakeSentinel) {
      try { await wakeSentinel.release(); } catch (_) {}
      wakeSentinel = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncKeepAwakeAndDimmer();
  });

  async function navigateToVideoItem(item) {
    if (!item || !item.url) return;
    pushLog('DOM', `🚀 Chuyển tới Video Lớp ${item.grade || '?'}: ${item.title} (${item.slug})`);
    const clicked = await callBridge('click_inpage_video', {
      targetUrl: item.url,
      targetSlug: item.slug
    });
    if (clicked && clicked.clickedInDom) {
      await sleep(1400);
      if (location.pathname.includes(`/v/${item.slug}`)) return;
    }
    location.assign(item.url);
  }

  async function hopToNextVideo() {
    if (state.scope === 'single_video') {
      statusText = '✅ Video này đã đạt 100% KAV! (Chế độ khóa 1 video)';
      shortStatus = '100% Xong';
      renderUI();
      return;
    }
    const nextInfo = window.KAVVideoCurriculum?.getNextVideo(state.scope, location.href);
    if (!nextInfo || !nextInfo.item) {
      pushLog('ERR', 'Không tìm thấy video kế tiếp trong lộ trình!');
      return;
    }
    statusText = `⏭ Đang chuyển sang Video [${nextInfo.index + 1}/${nextInfo.total}]: ${nextInfo.item.title}...`;
    shortStatus = `Qua ${nextInfo.index + 1}/${nextInfo.total}`;
    renderUI();
    await navigateToVideoItem(nextInfo.item);
  }

  // =========================================================================
  // Main 1-Second Video Watch Cycle + Detailed Tick Telemetry
  // =========================================================================
  async function runVideoCycle() {
    if (isBusy || !state.isRunning || !licenseInfo.activated) return;
    isBusy = true;
    try {
      applyDesktopModeAndResponsiveScale();
      const isOnVideoPage = /\/v\/[^/?#]+/.test(location.pathname);

      if (!isOnVideoPage) {
        if (state.alwaysOpenSidebar) await callBridge('ensure_sidebar');
        const scanned = await callBridge('scan_completed');
        if (Array.isArray(scanned?.completedSlugs)) {
          scanned.completedSlugs.forEach((s) => completedSlugSet.add(s));
        }

        if (state.scope !== 'single_video') {
          statusText = '📂 Đang mở Video đầu tiên trong lộ trình đã chọn...';
          shortStatus = 'Mở video...';
          pushLog('TICK', `Trang hiện tại không phải /v/ (${location.pathname}) -> Tự động mở video đầu tiên lộ trình [${state.scope}]`);
          renderUI();
          await hopToNextVideo();
        } else {
          statusText = '🎬 Hãy chọn 1 video trong tab "📋 DS Video Lớp" hoặc mở 1 bài /v/ để bắt đầu!';
          shortStatus = 'Đợi mở /v/...';
          renderUI();
        }
        return;
      }

      if (tracker.path !== location.pathname) {
        tracker = {
          path: location.pathname,
          startedAt: Date.now(),
          ytEndedSince: 0,
          replayPasses: 0,
          ytPct: 0,
          kavPct: 0,
          kavSec: 0,
          curSec: 0,
          durSec: 0,
          playerState: -1,
          sidebarOpen: false,
          pendingGql: 0,
          isLoggedIn: true,
          title: document.title
        };
        pushLog('SYS', `🎬 Đã vào trang Video mới: ${location.pathname}`);
      }

      const speed = Number(state.videoSpeed) > 0 ? Number(state.videoSpeed) : 2.0;
      const mute = state.muteAudio !== false;

      const vid = await callBridge('video_control', {
        mute,
        playbackRate: speed,
        forceReplay: false,
        keepSidebarOpen: state.alwaysOpenSidebar !== false
      });

      if (Array.isArray(vid?.completedSlugs)) {
        vid.completedSlugs.forEach((s) => completedSlugSet.add(s));
      }

      if (!vid || !vid.hasVideo) {
        statusText = `🎬 Đang khởi tạo trình phát Video KAV (x${speed} • ${mute ? '🔇' : '🔊'})...`;
        shortStatus = 'Đợi player...';
        pushLog('TICK', `Đợi trình phát YouTube/HTML5 khởi tạo | Sidebar=${vid?.sidebarOpen ? 'MỞ' : 'ĐÓNG'}`);
        renderUI();
        return;
      }

      const dur = vid.duration || 0;
      const cur = vid.currentTime || 0;
      const ytPct = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
      const kavPct = typeof vid.kavPct === 'number' ? vid.kavPct : 0;
      const kavDone = Boolean(vid.kavCompleted) && (vid.pendingMutations || 0) === 0;
      const curGrade = window.KAVVideoCurriculum?.detectGradeFromUrl(location.href) || 12;

      const meta = window.KAVVideoCurriculum?.getCurrentVideoMeta(state.scope, location.href);
      tracker.curSec = cur;
      tracker.durSec = dur;
      tracker.ytPct = ytPct;
      tracker.kavPct = kavDone ? 100 : kavPct;
      tracker.kavSec = vid.kavSecondsWatched || 0;
      tracker.playerState = vid.playerState;
      tracker.sidebarOpen = Boolean(vid.sidebarOpen);
      tracker.pendingGql = vid.pendingMutations || 0;
      tracker.isLoggedIn = Boolean(vid.isLoggedIn);
      tracker.title =
        `[Lớp ${curGrade}${meta ? ` • ${meta.index + 1}/${meta.total}` : ''}] ` +
        (meta?.item?.title || document.title.replace(/\s*\|.*$/, ''));

      if (kavDone && vid.slug) completedSlugSet.add(vid.slug);

      // Detailed 1-Second Telemetry Console Tick!
      pushLog(
        'TICK',
        `YT ${formatMinSec(cur)}/${formatMinSec(dur)} (${ytPct}%) [${playerStateName(vid.playerState)} x${speed} ${mute ? '🔇' : '🔊'}] | ` +
        `KAV=${tracker.kavPct}% (done=${kavDone ? 'YES' : 'NO'}, src=${vid.kavCompletionSource || 'pending'}, watched=${Math.round(tracker.kavSec)}s, gql=${tracker.pendingGql}) | ` +
        `Sidebar=${tracker.sidebarOpen ? 'MỞ' : 'ĐÓNG'}`
      );

      const guestDone = !vid.isLoggedIn && vid.ytEnded;
      const safetyCapReached =
        vid.ytEnded &&
        tracker.replayPasses >= 2 &&
        dur > 0 &&
        Date.now() - tracker.startedAt > Math.max(45000, dur * 1250);

      if ((kavDone || guestDone || safetyCapReached) && completedPathStamp !== location.pathname) {
        completedPathStamp = location.pathname;
        tracker.kavPct = 100;
        if (vid.slug) completedSlugSet.add(vid.slug);
        statusText = vid.isLoggedIn
          ? `✅ KAV đã chốt chuẩn 100% (${vid.kavCompletionSource || 'verified'})! Chuyển video kế tiếp...`
          : '✅ Đã phát hết 100% video (Khách chưa đăng nhập)! Đang chuyển bài...';
        shortStatus = '✅ 100% KAV!';
        pushLog('SYS', `🏆 HOÀN THÀNH 100% VIDEO: ${vid.slug} -> Chuẩn bị chuyển video tiếp theo!`);
        renderUI();
        renderVideoListIfVisible(true);

        await sleep(guestDone ? 2800 : 1600);
        state.videosCompleted = (state.videosCompleted || 0) + 1;
        saveState();
        await hopToNextVideo();
        return;
      }

      if (vid.isLoggedIn && vid.ytEnded && !kavDone) {
        if (!tracker.ytEndedSince) tracker.ytEndedSince = Date.now();
        const waited = Date.now() - tracker.ytEndedSince;
        if (waited < 6500 || (vid.pendingMutations || 0) > 0) {
          const left = Math.ceil((6500 - Math.min(6500, waited)) / 1000);
          statusText = `⏳ YT hết (${ytPct}%) — Đang đợi máy chủ KAV xác nhận 100% (${left}s)...`;
          shortStatus = `Đợi KAV ${kavPct}%`;
          renderUI();
          return;
        }
        tracker.replayPasses++;
        tracker.ytEndedSince = 0;
        statusText = `🔄 KAV mới tính ${kavPct}% (chưa đủ 100%) — Tua phát bồi lần ${tracker.replayPasses} (x${speed} 🔇)!`;
        shortStatus = `Bồi ${kavPct}%`;
        pushLog('SYS', `🔄 YT đã hết nhưng KAV=${kavPct}% < 100% -> Tự động seekTo(0) phát bồi lần ${tracker.replayPasses}`);
        renderUI();
        await callBridge('video_control', { mute, playbackRate: speed, forceReplay: true, keepSidebarOpen: true });
        return;
      }

      tracker.ytEndedSince = 0;
      statusText = vid.isLoggedIn
        ? `🎬 Xem x${speed} ${mute ? '🔇' : '🔊'} • Sidebar: ${tracker.sidebarOpen ? '🟢 MỞ' : '🟡 ĐÓNG'} • Chờ KAV lên 100%`
        : '⚠️ Bạn chưa đăng nhập tài khoản KAV! Hãy đăng nhập để KAV lưu dấu tích 100%.';
      shortStatus = `KAV ${tracker.kavPct}% • x${speed}`;
      renderUI();
    } finally {
      isBusy = false;
    }
  }

  // =========================================================================
  // UI Construction (Activation Gate + 3-Tab Auto-Scaled Dashboard)
  // =========================================================================
  let ui = {};

  function enableDrag(rootEl, handleEl) {
    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;
    const onStart = (cx, cy, target) => {
      if (target.closest('button, input, select')) return;
      dragging = true;
      const r = rootEl.getBoundingClientRect();
      startX = cx; startY = cy; origLeft = r.left; origTop = r.top;
      rootEl.style.right = 'auto'; rootEl.style.bottom = 'auto';
      rootEl.style.left = origLeft + 'px'; rootEl.style.top = origTop + 'px';
    };
    const onMove = (cx, cy) => {
      if (!dragging) return;
      const nx = Math.max(4, Math.min(window.innerWidth - 120, origLeft + (cx - startX)));
      const ny = Math.max(4, Math.min(window.innerHeight - 60, origTop + (cy - startY)));
      rootEl.style.left = nx + 'px'; rootEl.style.top = ny + 'px';
    };
    handleEl.addEventListener('mousedown', (e) => onStart(e.clientX, e.clientY, e.target));
    window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', () => { dragging = false; });
    handleEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (dragging && e.touches.length === 1) {
        e.preventDefault();
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
    window.addEventListener('touchend', () => { dragging = false; });
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderConsoleIfVisible() {
    if (!ui.consoleBox || state.activeTab !== 'console') return;
    const filtered = consoleFilter === 'ALL' ? consoleLogs : consoleLogs.filter((l) => l.tag === consoleFilter);
    ui.consoleBox.innerHTML = filtered
      .map((l) => `<div class="vp-log-line"><span class="vp-log-ts">[${l.ts}]</span> <span class="vp-tag-${l.tag}">[${l.tag}]</span> ${escapeHtml(l.msg)}</div>`)
      .join('');
    if (!consolePauseScroll) {
      ui.consoleBox.scrollTop = ui.consoleBox.scrollHeight;
    }
  }

  function renderVideoListIfVisible(force = false) {
    if (!ui.vlistBox || state.activeTab !== 'list') return;
    const playlist = window.KAVVideoCurriculum?.getVideoPlaylist(state.scope, location.href) || [];
    const curSlug = (location.pathname.match(/\/v\/([^/?#]+)/) || [])[1] || '';
    const sig = `${state.scope}|${curSlug}|${completedSlugSet.size}|${listSearchQuery}|${playlist.length}`;
    if (!force && sig === lastRenderedListSig) return;
    lastRenderedListSig = sig;

    const doneCount = playlist.filter((v) => completedSlugSet.has(v.slug)).length;
    const curGrade = window.KAVVideoCurriculum?.detectGradeFromUrl(location.href) || 12;
    const scopeTitle =
      state.scope === 'current_grade_videos'
        ? `Lớp ${curGrade} hiện tại`
        : state.scope === 'videos_all_6_12'
          ? 'Toàn bộ Lớp 6 → 12'
          : state.scope.startsWith('videos_lop_')
            ? `Toán Lớp ${state.scope.replace('videos_lop_', '')}`
            : 'Danh sách đang chọn';

    ui.vlistHead.textContent = `📚 ${scopeTitle}: ✅ ${doneCount} / ${playlist.length} video đã xong 100%`;

    const q = listSearchQuery.trim().toLowerCase();
    const filtered = q
      ? playlist.filter((v, i) => (`${i + 1} c${v.chapter} ${v.title} ${v.slug}`).toLowerCase().includes(q))
      : playlist;

    ui.vlistBox.innerHTML = filtered
      .map((v, idx) => {
        const isCur = v.slug === curSlug;
        const isDone = completedSlugSet.has(v.slug);
        const icon = isDone ? '✅' : isCur ? '▶️' : '⬜';
        const cls = `vp-vitem${isCur ? ' current' : ''}${isDone ? ' done' : ''}`;
        return `<div class="${cls}" data-url="${escapeHtml(v.url)}" data-slug="${escapeHtml(v.slug)}" data-title="${escapeHtml(v.title)}" data-grade="${v.grade || curGrade}">` +
          `<span>${icon}</span>` +
          `<span class="ch-pill">L${v.grade || curGrade}•C${v.chapter || 1}</span>` +
          `<span class="vt-text" title="${escapeHtml(v.title)}">${idx + 1}. ${escapeHtml(v.title)}</span>` +
        `</div>`;
      })
      .join('');
  }

  function buildOverlay() {
    const existing = document.getElementById('kav-vidpro-root');
    if (existing) existing.remove();

    let veil = document.getElementById('kav-vidpro-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'kav-vidpro-veil';
      veil.innerHTML = '<div>🌙 <b>Chế độ Màn Đêm OLED đang bật</b><br/>KAV Video Pro vẫn đang xem x2 tắt tiếng & kiểm tra đủ 100% KAV bên dưới.<br/>Chạm nút 🌙 trên thanh KAV để sáng lại.</div>';
      document.body.appendChild(veil);
    }

    const root = document.createElement('div');
    root.id = 'kav-vidpro-root';
    if (state.minimized) root.classList.add('vp-minimized');

    if (!licenseInfo.activated) {
      root.innerHTML = `
        <div class="vp-header" id="vp-drag">
          <div class="vp-brand">
            <span class="vp-dot"></span>
            <div class="vp-title-col">
              <span class="vp-title">🔒 KAV Video Pro v1.1 (Lớp 6–12)</span>
              <span class="vp-sub">Yêu cầu kích hoạt Key (1 Key / 1 Thiết bị)</span>
            </div>
          </div>
          <div class="vp-hdr-btns">
            <button class="vp-icon-btn" id="vp-min-btn" title="Thu gọn">${state.minimized ? '+' : '−'}</button>
          </div>
        </div>
        <div class="vp-body">
          <div class="vp-card">
            <div style="font-size:0.92em; color:#cbd5e1; margin-bottom:7px;">
              Mỗi Key chỉ dùng hợp lệ cho <b>duy nhất 1 thiết bị</b>. Gửi <b>Mã Thiết Bị</b> dưới đây cho Quản trị viên để nhận Key:
            </div>
            <div class="vp-dev-box">
              <span id="vp-dev-id">${licenseInfo.deviceId}</span>
              <button class="vp-btn-sub" id="vp-copy-dev" style="padding:5px 9px;">📋 Copy Mã</button>
            </div>
            <div class="vp-field">
              <label>🔑 Nhập Key Kích Hoạt Bản Quyền</label>
              <input type="text" class="vp-input" id="vp-key-input" placeholder="KAVV-XXXX-XXXX-XXXX..." autocomplete="off" spellcheck="false" />
            </div>
            <details style="margin-bottom:8px;">
              <summary style="font-size:0.85em; color:#94a3b8; cursor:pointer;">☁️ Máy chủ Cloud Lock (Tùy chọn)</summary>
              <input type="text" class="vp-input" id="vp-cloud-input" placeholder="https://...firebasedatabase.app" style="margin-top:5px;" />
            </details>
            <button class="vp-btn-main" id="vp-activate-btn" style="width:100%;">🔓 Kích Hoạt Trên Thiết Bị Này</button>
            <div class="vp-err" id="vp-err-box">${licenseInfo.reason || ''}</div>
          </div>
        </div>
      `;
      document.body.appendChild(root);
      enableDrag(root, root.querySelector('#vp-drag'));
      applyDesktopModeAndResponsiveScale();

      if (licenseInfo.reason) root.querySelector('#vp-err-box').style.display = 'block';
      root.querySelector('#vp-min-btn').addEventListener('click', () => {
        state.minimized = !state.minimized;
        root.classList.toggle('vp-minimized', state.minimized);
        root.querySelector('#vp-min-btn').textContent = state.minimized ? '+' : '−';
        saveState();
      });
      root.querySelector('#vp-copy-dev').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(licenseInfo.deviceId); } catch (_) {}
        root.querySelector('#vp-copy-dev').textContent = '✅ Đã Copy!';
        setTimeout(() => { const b = root.querySelector('#vp-copy-dev'); if (b) b.textContent = '📋 Copy Mã'; }, 1800);
      });
      const cloudInp = root.querySelector('#vp-cloud-input');
      window.KAVLicenseGuard?.getCloudSyncUrl().then((u) => { if (cloudInp && u) cloudInp.value = u; });
      root.querySelector('#vp-activate-btn').addEventListener('click', async () => {
        const rawKey = root.querySelector('#vp-key-input').value.trim();
        const cloudUrl = cloudInp ? cloudInp.value.trim() : '';
        if (cloudUrl) await window.KAVLicenseGuard.setCloudSyncUrl(cloudUrl);
        const btn = root.querySelector('#vp-activate-btn');
        const errBox = root.querySelector('#vp-err-box');
        btn.textContent = '⏳ Đang xác thực thiết bị...';
        btn.disabled = true;
        const res = await window.KAVLicenseGuard.activateWithKey(rawKey, cloudUrl || null);
        btn.disabled = false;
        btn.textContent = '🔓 Kích Hoạt Trên Thiết Bị Này';
        if (!res.ok) { errBox.textContent = res.reason; errBox.style.display = 'block'; return; }
        licenseInfo = { activated: true, deviceId: res.deviceId, keyNumber: res.keyNumber, maskedKey: res.maskedKey };
        state.isRunning = true;
        state.sessionStartedAt = Date.now();
        saveState();
        pushLog('SYS', `🔑 Kích hoạt thành công Key #${res.keyNumber} cho thiết bị ${res.deviceId}`);
        buildOverlay();
        syncKeepAwakeAndDimmer();
        runVideoCycle();
      });

      ui = { root, veil, locked: true };
      return;
    }

    // Unlocked 3-Tab Pro Dashboard
    root.innerHTML = `
      <div class="vp-header" id="vp-drag">
        <div class="vp-brand">
          <span class="vp-dot" id="vp-dot"></span>
          <div class="vp-title-col">
            <span class="vp-title">🎬 KAV Video Pro v1.1 • Lớp 6–12</span>
            <span class="vp-sub" id="vp-mini-sub">00:00:00 • Sẵn sàng</span>
          </div>
        </div>
        <div class="vp-hdr-btns">
          <button class="vp-icon-btn" id="vp-mini-play" title="Chạy / Dừng">⏸</button>
          <button class="vp-icon-btn" id="vp-mini-next" title="Video kế tiếp">⏭</button>
          <button class="vp-icon-btn" id="vp-expand-btn" title="Phóng to / Thu vừa bảng">⤢</button>
          <button class="vp-icon-btn" id="vp-night-btn" title="Tối màn hình OLED">🌙</button>
          <button class="vp-icon-btn" id="vp-min-btn" title="Thu gọn / Mở rộng">${state.minimized ? '+' : '−'}</button>
        </div>
      </div>

      <div class="vp-tabs" id="vp-tabs">
        <button class="vp-tab ${state.activeTab === 'ctrl' ? 'active' : ''}" data-tab="ctrl">▶ Điều khiển</button>
        <button class="vp-tab ${state.activeTab === 'list' ? 'active' : ''}" data-tab="list">📋 DS Video Lớp</button>
        <button class="vp-tab ${state.activeTab === 'console' ? 'active' : ''}" data-tab="console">🖥️ Console 1s</button>
      </div>

      <div class="vp-body">
        <!-- TAB 1: CONTROLS -->
        <div class="vp-pane ${state.activeTab === 'ctrl' ? 'active' : ''}" id="vp-pane-ctrl">
          <div class="vp-card">
            <div class="vp-row-between">
              <span style="font-size:0.88em; color:#94a3b8; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" id="vp-vid-title">🎬 Chưa mở video</span>
              <span class="vp-clock" id="vp-clock">00:00:00</span>
            </div>
            <div class="vp-status" id="vp-status">${statusText}</div>

            <div class="vp-bar-label">
              <span>▶ Thời lượng phát YouTube</span>
              <b id="vp-yt-lbl">00:00 / 00:00 (0%)</b>
            </div>
            <div class="vp-track"><div class="vp-fill-yt" id="vp-yt-bar"></div></div>

            <div class="vp-bar-label">
              <span>🎯 Tiến độ KAV tính (Đủ 100% mới qua)</span>
              <b id="vp-kav-lbl" style="color:#34d399;">0%</b>
            </div>
            <div class="vp-track"><div class="vp-fill-kav" id="vp-kav-bar"></div></div>
          </div>

          <div class="vp-stats">
            <div class="vp-stat"><b id="vp-st-done">0</b><span>Video 100%</span></div>
            <div class="vp-stat"><b id="vp-st-speed">x2.0 🔇</b><span>Phát mặc định</span></div>
            <div class="vp-stat"><b id="vp-st-sb">🟢 MỞ</b><span>Sidebar KAV</span></div>
          </div>

          <div class="vp-field">
            <label>🎓 Chọn Lớp / Khóa học Auto Xem Video (Lớp 6 → Lớp 12)</label>
            <select class="vp-select" id="vp-scope">
              <option value="current_grade_videos">🎯 Tự nhận diện Lớp hiện tại đang mở</option>
              <option value="videos_lop_12">📘 Toán Lớp 12 (46 video chuẩn KNTT)</option>
              <option value="videos_lop_11">📗 Toán Lớp 11 (179 video chuẩn KNTT)</option>
              <option value="videos_lop_10">📙 Toán Lớp 10 (158 video chuẩn KNTT)</option>
              <option value="videos_lop_9">📕 Toán Lớp 9 (100 video chuẩn KNTT)</option>
              <option value="videos_lop_8">📒 Toán Lớp 8 (78 video chuẩn KNTT)</option>
              <option value="videos_lop_7">📓 Toán Lớp 7 (116 video chuẩn KNTT)</option>
              <option value="videos_lop_6">📔 Toán Lớp 6 (93 video chuẩn KNTT)</option>
              <option value="videos_all_6_12">🌟 Toàn bộ Toán Lớp 6 → Lớp 12 (770 video)</option>
              <option value="sidebar_videos">📂 Quét động mọi video trên cột Sidebar trái</option>
              <option value="single_video">🔒 Chỉ cày 100% Video đang mở hiện tại</option>
            </select>
          </div>

          <div class="vp-field">
            <label>⚡ Tốc độ xem mặc định</label>
            <select class="vp-select" id="vp-speed">
              <option value="2">🚀 x2.0 — Nhanh gấp đôi (Mặc định)</option>
              <option value="1.75">⚡ x1.75</option>
              <option value="1.5">▶️ x1.5</option>
              <option value="1.25">🐢 x1.25</option>
              <option value="1">⏱ x1.0 (Gốc)</option>
            </select>
          </div>

          <label class="vp-check"><input type="checkbox" id="vp-mute" /><span>🔇 Luôn tắt âm thanh Video (0% âm lượng)</span></label>
          <label class="vp-check"><input type="checkbox" id="vp-desktop" /><span>🖥️ Ép Chế độ Máy tính & Luôn mở Sidebar tiến độ KAV</span></label>
          <label class="vp-check"><input type="checkbox" id="vp-awake" /><span>💡 Chống tắt màn hình treo máy (PC / Android / iOS)</span></label>

          <div class="vp-btn-row">
            <button class="vp-btn-main" id="vp-run-btn">⏸ Tạm dừng</button>
            <button class="vp-btn-sub" id="vp-next-btn">⏭ Video kế</button>
            <button class="vp-btn-sub" id="vp-reset-btn" title="Đặt lại">↺</button>
          </div>

          <div class="vp-license-foot">
            <span>🔑 Key #${licenseInfo.keyNumber} (${licenseInfo.maskedKey})</span>
            <span>📱 ${licenseInfo.deviceId}</span>
          </div>
        </div>

        <!-- TAB 2: LIVE CLASS VIDEO LIST -->
        <div class="vp-pane ${state.activeTab === 'list' ? 'active' : ''}" id="vp-pane-list">
          <div class="vp-vlist-head" id="vp-vlist-head">📚 Đang tải danh sách video...</div>
          <input type="text" class="vp-input" id="vp-vlist-search" placeholder="🔍 Lọc tên video, chương (VD: C3, nguyên hàm)..." style="margin-bottom:8px;" />
          <div class="vp-vlist" id="vp-vlist-box"></div>
          <div style="font-size:0.8em; color:#94a3b8; margin-top:6px;">💡 Bấm vào bất kỳ video nào để chuyển tới và cày 100% ngay trong trang.</div>
        </div>

        <!-- TAB 3: LIVE 1-SECOND CONSOLE -->
        <div class="vp-pane ${state.activeTab === 'console' ? 'active' : ''}" id="vp-pane-console">
          <div class="vp-con-bar" id="vp-con-filters">
            <button class="vp-con-pill active" data-f="ALL">Tất cả</button>
            <button class="vp-con-pill" data-f="TICK">⏱ Tick 1s</button>
            <button class="vp-con-pill" data-f="GQL">🌐 GraphQL</button>
            <button class="vp-con-pill" data-f="DOM">👆 DOM</button>
            <button class="vp-con-pill" data-f="ERR">⚠️ Lỗi</button>
            <button class="vp-con-pill" id="vp-con-copy" style="margin-left:auto;">📋 Copy</button>
            <button class="vp-con-pill" id="vp-con-clear">🗑️</button>
          </div>
          <div class="vp-console" id="vp-console-box"></div>
        </div>
      </div>
    `;

    document.body.appendChild(root);
    enableDrag(root, root.querySelector('#vp-drag'));

    ui = {
      root, veil, locked: false,
      dot: root.querySelector('#vp-dot'),
      miniSub: root.querySelector('#vp-mini-sub'),
      miniPlay: root.querySelector('#vp-mini-play'),
      miniNext: root.querySelector('#vp-mini-next'),
      expandBtn: root.querySelector('#vp-expand-btn'),
      nightBtn: root.querySelector('#vp-night-btn'),
      minBtn: root.querySelector('#vp-min-btn'),
      vidTitle: root.querySelector('#vp-vid-title'),
      clock: root.querySelector('#vp-clock'),
      status: root.querySelector('#vp-status'),
      ytLbl: root.querySelector('#vp-yt-lbl'),
      ytBar: root.querySelector('#vp-yt-bar'),
      kavLbl: root.querySelector('#vp-kav-lbl'),
      kavBar: root.querySelector('#vp-kav-bar'),
      stDone: root.querySelector('#vp-st-done'),
      stSpeed: root.querySelector('#vp-st-speed'),
      stSb: root.querySelector('#vp-st-sb'),
      scope: root.querySelector('#vp-scope'),
      speed: root.querySelector('#vp-speed'),
      mute: root.querySelector('#vp-mute'),
      desktop: root.querySelector('#vp-desktop'),
      awake: root.querySelector('#vp-awake'),
      runBtn: root.querySelector('#vp-run-btn'),
      nextBtn: root.querySelector('#vp-next-btn'),
      resetBtn: root.querySelector('#vp-reset-btn'),
      vlistHead: root.querySelector('#vp-vlist-head'),
      vlistSearch: root.querySelector('#vp-vlist-search'),
      vlistBox: root.querySelector('#vp-vlist-box'),
      consoleBox: root.querySelector('#vp-console-box')
    };

    ui.scope.value = state.scope;
    ui.speed.value = String(state.videoSpeed || 2);
    ui.mute.checked = state.muteAudio !== false;
    ui.desktop.checked = state.forceDesktopMode !== false;
    ui.awake.checked = state.keepAwake !== false;

    // Tab switching
    root.querySelector('#vp-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.vp-tab');
      if (!btn) return;
      state.activeTab = btn.dataset.tab;
      saveState();
      root.querySelectorAll('.vp-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.activeTab));
      root.querySelectorAll('.vp-pane').forEach((p) => p.classList.toggle('active', p.id === `vp-pane-${state.activeTab}`));
      if (state.activeTab === 'list') renderVideoListIfVisible(true);
      if (state.activeTab === 'console') renderConsoleIfVisible();
    });

    // Video list search & click-to-play
    ui.vlistSearch.addEventListener('input', (e) => {
      listSearchQuery = e.target.value;
      renderVideoListIfVisible(true);
    });
    ui.vlistBox.addEventListener('click', (e) => {
      const row = e.target.closest('.vp-vitem');
      if (!row) return;
      completedPathStamp = '';
      navigateToVideoItem({
        url: row.dataset.url,
        slug: row.dataset.slug,
        title: row.dataset.title,
        grade: Number(row.dataset.grade) || 12
      });
    });

    // Console filters & actions
    root.querySelector('#vp-con-filters').addEventListener('click', async (e) => {
      const btn = e.target.closest('.vp-con-pill');
      if (!btn) return;
      if (btn.id === 'vp-con-copy') {
        const dump = consoleLogs.map((l) => `[${l.ts}] [${l.tag}] ${l.msg}`).join('\n');
        try { await navigator.clipboard.writeText(dump); } catch (_) {}
        btn.textContent = '✅ Copied';
        setTimeout(() => { btn.textContent = '📋 Copy'; }, 1500);
        return;
      }
      if (btn.id === 'vp-con-clear') {
        consoleLogs = [];
        renderConsoleIfVisible();
        return;
      }
      if (btn.dataset.f) {
        consoleFilter = btn.dataset.f;
        root.querySelectorAll('#vp-con-filters .vp-con-pill[data-f]').forEach((b) => b.classList.toggle('active', b.dataset.f === consoleFilter));
        renderConsoleIfVisible();
      }
    });

    const toggleRun = () => {
      if (state.isRunning) {
        state.accumulatedMs = getElapsedMs();
        state.sessionStartedAt = null;
        state.isRunning = false;
        pushLog('SYS', '⏸ Người dùng đã TẠM DỪNG Auto Video');
      } else {
        state.isRunning = true;
        state.sessionStartedAt = Date.now();
        pushLog('SYS', '▶ Người dùng đã BẬT CHẠY Auto Video');
      }
      saveState();
      syncKeepAwakeAndDimmer();
      renderUI();
      if (state.isRunning) runVideoCycle();
    };

    ui.runBtn.addEventListener('click', toggleRun);
    ui.miniPlay.addEventListener('click', toggleRun);
    ui.nextBtn.addEventListener('click', () => hopToNextVideo());
    ui.miniNext.addEventListener('click', () => hopToNextVideo());
    ui.expandBtn.addEventListener('click', () => {
      state.expanded = !state.expanded;
      saveState();
      applyDesktopModeAndResponsiveScale();
      ui.expandBtn.classList.toggle('active', state.expanded);
    });
    ui.nightBtn.addEventListener('click', () => {
      state.nightMode = !state.nightMode;
      saveState();
      syncKeepAwakeAndDimmer();
      renderUI();
    });
    ui.minBtn.addEventListener('click', () => {
      state.minimized = !state.minimized;
      root.classList.toggle('vp-minimized', state.minimized);
      ui.minBtn.textContent = state.minimized ? '+' : '−';
      saveState();
    });

    ui.scope.addEventListener('change', () => {
      state.scope = ui.scope.value;
      completedPathStamp = '';
      saveState();
      pushLog('SYS', `🎓 Đổi lộ trình video sang: ${state.scope}`);
      renderVideoListIfVisible(true);
      if (state.isRunning) runVideoCycle();
    });
    ui.speed.addEventListener('change', () => {
      state.videoSpeed = Number(ui.speed.value) || 2.0;
      saveState();
      renderUI();
      if (state.isRunning) runVideoCycle();
    });
    ui.mute.addEventListener('change', () => {
      state.muteAudio = ui.mute.checked;
      saveState();
      renderUI();
      if (state.isRunning) runVideoCycle();
    });
    ui.desktop.addEventListener('change', () => {
      state.forceDesktopMode = ui.desktop.checked;
      state.alwaysOpenSidebar = ui.desktop.checked;
      saveState();
      applyDesktopModeAndResponsiveScale();
      if (state.alwaysOpenSidebar) callBridge('ensure_sidebar');
    });
    ui.awake.addEventListener('change', () => {
      state.keepAwake = ui.awake.checked;
      saveState();
      syncKeepAwakeAndDimmer();
    });
    ui.resetBtn.addEventListener('click', () => {
      state.accumulatedMs = 0;
      state.sessionStartedAt = state.isRunning ? Date.now() : null;
      state.videosCompleted = 0;
      saveState();
      renderUI();
    });

    applyDesktopModeAndResponsiveScale();
    renderUI();
    if (state.activeTab === 'list') renderVideoListIfVisible(true);
    if (state.activeTab === 'console') renderConsoleIfVisible();
  }

  function renderUI() {
    if (!ui.root || ui.locked) return;
    const clk = formatClock(getElapsedMs());
    ui.clock.textContent = clk;
    ui.miniSub.textContent = `${clk} • ${state.isRunning ? shortStatus : 'Tạm dừng'}`;
    ui.dot.classList.toggle('running', Boolean(state.isRunning));
    ui.status.textContent = statusText;
    ui.vidTitle.textContent = '🎬 ' + (tracker.title || 'Đang chờ video...');

    ui.ytLbl.textContent = `${formatMinSec(tracker.curSec)} / ${formatMinSec(tracker.durSec)} (${tracker.ytPct}%)`;
    ui.ytBar.style.width = `${tracker.ytPct}%`;
    ui.kavLbl.textContent = tracker.kavPct >= 100 ? '✅ 100% Đã chốt' : `${tracker.kavPct}%`;
    ui.kavBar.style.width = `${tracker.kavPct}%`;

    ui.stDone.textContent = String(state.videosCompleted || 0);
    ui.stSpeed.textContent = `x${state.videoSpeed || 2} ${state.muteAudio !== false ? '🔇' : '🔊'}`;
    ui.stSb.textContent = tracker.sidebarOpen ? '🟢 MỞ' : '🟡 ĐÓNG';

    ui.miniPlay.textContent = state.isRunning ? '⏸' : '▶';
    ui.expandBtn.classList.toggle('active', Boolean(state.expanded));
    ui.nightBtn.classList.toggle('active', Boolean(state.nightMode));
    if (ui.veil) ui.veil.classList.toggle('on', Boolean(state.nightMode));

    if (state.isRunning) {
      ui.runBtn.textContent = '⏸ Tạm dừng';
      ui.runBtn.classList.add('stop');
    } else {
      ui.runBtn.textContent = '▶ Bắt đầu xem Auto';
      ui.runBtn.classList.remove('stop');
    }
    renderVideoListIfVisible(false);
  }

  async function init() {
    await loadState();
    while (!document.body) await sleep(80);
    applyDesktopModeAndResponsiveScale();

    if (window.KAVLicenseGuard) {
      licenseInfo = await window.KAVLicenseGuard.checkSavedLicense();
    }

    pushLog('SYS', `Khởi động KAV Video Pro v1.1 (Lớp 6–12) | Thiết bị: ${licenseInfo.deviceId} | Màn hình: ${window.innerWidth}x${window.innerHeight}`);
    buildOverlay();
    await syncKeepAwakeAndDimmer();

    if (licenseInfo.activated && state.isRunning) {
      if (!state.sessionStartedAt) state.sessionStartedAt = Date.now();
      setTimeout(() => runVideoCycle(), 450);
    }

    setInterval(() => {
      if (!document.getElementById('kav-vidpro-root') && document.body) {
        buildOverlay();
      }
      if (licenseInfo.activated) {
        renderUI();
        if (state.isRunning && !isBusy) {
          runVideoCycle();
        }
      }
    }, 1000);
  }

  init();
})();
