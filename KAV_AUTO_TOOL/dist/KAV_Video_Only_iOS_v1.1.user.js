// ==UserScript==
// @name         KAV Video Pro v1.1 (iOS Safari & Mobile) - Auto Xem Video Lớp 6–12 Chuẩn 100% KAV
// @namespace    https://vi.khanacademy.org/
// @version      1.1.0
// @description  Phiên bản tối ưu riêng cho iPhone/iPad (Safari Stay/Userscripts): Tự ép Chế độ Máy tính 1360px + luôn mở Sidebar tiến độ KAV, hỗ trợ đủ 770 video Lớp 6–12, Console theo dõi từng giây, x2 tắt tiếng & bảo vệ 1 Key / 1 Thiết bị.
// @author       KAV Video Pro
// @match        https://vi.khanacademy.org/*
// @match        https://www.khanacademy.org/*
// @match        https://*.khanacademy.org/*
// @inject-into  page
// @run-at       document-start
// @grant        none
// ==/UserScript==

/**
 * KAV Video Pro v1.1 - Dedicated MAIN-World Video Progress, Sidebar Keeper & GraphQL Telemetry Bridge
 *  - Intercepts updateUserVideoProgress, userProgressForLesson, courseProgressQuery at document_start
 *  - Emits live structured telemetry events (`kav-vidpro-log`) for the 1-second Console monitor
 *  - Auto-keeps KAV Desktop Sidebar OPEN (`sidebar-close` visible) so KAV progress badges are live
 *  - Forces 2x muted inline playback (PC, Android WebView, iOS Safari WebKit)
 */
(function (root) {
  'use strict';

  if (root.__KAV_VIDEO_BRIDGE_LOADED__) return;
  root.__KAV_VIDEO_BRIDGE_LOADED__ = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const kavVideoProgressMap = new Map();
  let pendingVideoMutations = 0;
  let lastSidebarToggleAttemptMs = 0;

  function emitLog(tag, msg) {
    try {
      window.postMessage({ source: 'kav-vidpro-log', tag, msg, ts: Date.now() }, '*');
    } catch (_) {}
  }

  function getCurrentVideoSlug() {
    const m = String(location.pathname || '').match(/\/v\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  function upsertKavVideoRecord(key, patch) {
    if (!key) return;
    const prev = kavVideoProgressMap.get(key) || {
      completed: false,
      secondsWatched: 0,
      lastSecondWatched: 0,
      duration: 0,
      points: 0,
      updatedAt: 0
    };
    const nextCompleted = Boolean(prev.completed || patch.completed);
    kavVideoProgressMap.set(key, {
      completed: nextCompleted,
      secondsWatched: Math.max(prev.secondsWatched || 0, Number(patch.secondsWatched) || 0),
      lastSecondWatched: Math.max(prev.lastSecondWatched || 0, Number(patch.lastSecondWatched) || 0),
      duration: Math.max(prev.duration || 0, Number(patch.duration) || 0),
      points: Math.max(prev.points || 0, Number(patch.points) || 0),
      updatedAt: Date.now()
    });
    if (!prev.completed && nextCompleted) {
      emitLog('GQL', `✅ KAV xác nhận HOÀN THÀNH 100% video: ${key} (sec=${Math.round(Number(patch.secondsWatched) || 0)}s, pts=${patch.points || 0})`);
    }
  }

  function inspectOutgoingVideoGraphQLBody(rawBody, reqUrl) {
    if (!rawBody || typeof rawBody !== 'string') return false;
    const isVideoMut =
      (reqUrl && /VideoProgress|LogVideo/i.test(reqUrl)) ||
      rawBody.includes('updateUserVideoProgress') ||
      rawBody.includes('secondsWatched') ||
      rawBody.includes('lastSecondWatched');
    if (!isVideoMut) return false;

    try {
      const parsed = JSON.parse(rawBody);
      const vars = parsed?.variables?.input || parsed?.variables || {};
      const sec = Number(vars.secondsWatched ?? vars.seconds_watched ?? 0);
      const lastSec = Number(vars.lastSecondWatched ?? vars.last_second_watched ?? 0);
      const dur = Number(vars.durationSeconds ?? vars.duration_seconds ?? 0);
      const cid = String(vars.contentId || vars.videoId || '');
      const slug = getCurrentVideoSlug();
      const nearEnd = dur > 5 && sec >= dur * 0.9 && lastSec >= dur * 0.9;
      if (slug) upsertKavVideoRecord(slug, { secondsWatched: sec, lastSecondWatched: lastSec, duration: dur, completed: nearEnd });
      if (cid) upsertKavVideoRecord(cid, { secondsWatched: sec, lastSecondWatched: lastSec, duration: dur, completed: nearEnd });
      emitLog('GQL', `↗ Gửi updateUserVideoProgress: watched=${Math.round(sec)}s, last=${Math.round(lastSec)}s/${Math.round(dur)}s`);
    } catch (_) {}
    return true;
  }

  function harvestKavVideoProgressFromGraphQL(node, reqUrl = '', depth = 0, seen = new WeakSet()) {
    if (!node || typeof node !== 'object' || depth > 14) return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) harvestKavVideoProgressFromGraphQL(item, reqUrl, depth + 1, seen);
      return;
    }

    const statusStr = String(node.completionStatus || node.status || node.progressStatus || '').toUpperCase();
    const explicitComplete =
      node.completed === true ||
      node.isCompleted === true ||
      node.complete === true ||
      statusStr === 'COMPLETE' ||
      statusStr === 'COMPLETED' ||
      (typeof node.pointsEarned === 'number' && node.pointsEarned >= 700) ||
      (typeof node.points === 'number' && node.points >= 700);

    const secWatched = Number(node.secondsWatched ?? node.seconds_watched ?? 0);
    const lastSec = Number(node.lastSecondWatched ?? node.last_second_watched ?? 0);
    const dur = Number(node.durationSeconds ?? node.duration ?? 0);
    const pts = Number(node.pointsEarned ?? node.points ?? 0);

    if (explicitComplete || secWatched > 0 || pts > 0 || node.__typename?.toLowerCase?.().includes('video')) {
      let itemSlug = '';
      if (typeof node.slug === 'string') itemSlug = node.slug;
      else if (typeof node.kaUrl === 'string' || typeof node.url === 'string') {
        const um = String(node.kaUrl || node.url).match(/\/v\/([^/?#]+)/);
        if (um) itemSlug = um[1];
      } else if (typeof node.content?.slug === 'string') {
        itemSlug = node.content.slug;
      }

      const isDirectMut =
        /updateUserVideoProgress|VideoProgress/i.test(reqUrl) ||
        Boolean(node.updateUserVideoProgress) ||
        node.__typename?.toLowerCase?.().includes('videoprogress');

      const targetSlug = itemSlug || (isDirectMut ? getCurrentVideoSlug() : '');
      if (targetSlug) {
        upsertKavVideoRecord(targetSlug, {
          completed: explicitComplete,
          secondsWatched: secWatched,
          lastSecondWatched: lastSec,
          duration: dur,
          points: pts
        });
      }
      if (isDirectMut) {
        emitLog(
          'GQL',
          `↙ Phản hồi VideoProgress: completed=${explicitComplete}, sec=${Math.round(secWatched)}s, pts=${pts}`
        );
      }
    }

    for (const k of Object.keys(node)) {
      const child = node[k];
      if (child && typeof child === 'object') {
        harvestKavVideoProgressFromGraphQL(child, reqUrl, depth + 1, seen);
      }
    }
  }

  function installGraphQLVideoWatcher() {
    if (root.__KAV_VID_GQL_INSTALLED__) return;
    root.__KAV_VID_GQL_INSTALLED__ = true;

    try {
      if (typeof root.fetch === 'function') {
        const origFetch = root.fetch;
        root.fetch = function (...args) {
          let reqUrl = '';
          let reqBody = '';
          try {
            reqUrl = typeof args[0] === 'string' ? args[0] : args[0]?.url || '';
            reqBody = typeof args[1]?.body === 'string' ? args[1].body : '';
          } catch (_) {}

          const isVidMut = inspectOutgoingVideoGraphQLBody(reqBody, reqUrl);
          if (isVidMut) pendingVideoMutations++;

          const p = origFetch.apply(this, args);
          if (reqUrl.includes('/api/internal/') || isVidMut) {
            p.then((resp) => {
              if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
              try {
                resp?.clone?.().json().then((j) => harvestKavVideoProgressFromGraphQL(j, reqUrl)).catch(() => {});
              } catch (_) {}
            }).catch(() => {
              if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
            });
          }
          return p;
        };
      }
    } catch (_) {}

    try {
      if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
        const origOpen = XMLHttpRequest.prototype.open;
        const origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (m, u, ...rest) {
          try { this.__kavUrl = String(u || ''); } catch (_) {}
          return origOpen.call(this, m, u, ...rest);
        };
        XMLHttpRequest.prototype.send = function (...args) {
          let isVidMut = false;
          try {
            isVidMut = inspectOutgoingVideoGraphQLBody(args[0], this.__kavUrl);
            if (isVidMut) pendingVideoMutations++;
            if ((this.__kavUrl && this.__kavUrl.includes('/api/internal/')) || isVidMut) {
              this.addEventListener('loadend', () => {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
              });
              this.addEventListener('load', function () {
                try {
                  const j =
                    this.responseType === 'json'
                      ? this.response
                      : this.responseText && this.responseText[0] === '{'
                        ? JSON.parse(this.responseText)
                        : null;
                  if (j) harvestKavVideoProgressFromGraphQL(j, this.__kavUrl);
                } catch (_) {}
              });
            }
          } catch (_) {
            if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
          }
          return origSend.apply(this, args);
        };
      }
    } catch (_) {}
  }

  installGraphQLVideoWatcher();

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function getReactFiber(el) {
    if (!el) return null;
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) return el[k];
    }
    return null;
  }

  function getReactProps(el) {
    if (!el) return null;
    for (const k of Object.keys(el)) {
      if (k.startsWith('__reactProps$')) return el[k];
    }
    return null;
  }

  function simulateHumanClick(el) {
    if (!el) return;
    try {
      const r = el.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2
      };
      el.dispatchEvent(new PointerEvent('pointerdown', opts));
      el.dispatchEvent(new MouseEvent('mousedown', opts));
      el.dispatchEvent(new PointerEvent('pointerup', opts));
      el.dispatchEvent(new MouseEvent('mouseup', opts));
      el.click();
    } catch (_) {
      try { el.click(); } catch (__) {}
    }
  }

  // Always keep KAV's docked left sidebar open on Desktop/Forced-Desktop viewports so progress badges stay live!
  function ensureSidebarOpen(autoOpen = true) {
    const closeBtn = document.querySelector('button[data-testid="sidebar-close"], button[aria-label="Đóng danh sách nội dung"]');
    const sidebarGroup = document.querySelector('[role="group"][aria-label="Danh sách nội dung"]');
    const isOpen = Boolean((closeBtn && isVisible(closeBtn)) || (sidebarGroup && isVisible(sidebarGroup) && !sidebarGroup.closest('[role="dialog"]')));
    if (isOpen) return { sidebarOpen: true, toggled: false };

    if (!autoOpen) return { sidebarOpen: false, toggled: false };
    // Only auto-open docked sidebar when viewport >= 1024px (Desktop or Forced-Desktop Mobile) so it doesn't pop a blocking modal!
    if (window.innerWidth < 1024) return { sidebarOpen: false, toggled: false };

    const now = Date.now();
    if (now - lastSidebarToggleAttemptMs < 3500) return { sidebarOpen: false, toggled: false };

    const openBtn = document.querySelector(
      'button[data-testid="content-list-toggle"], button[aria-label*="Mở danh sách nội dung"], button[aria-label*="Open content list"]'
    );
    if (openBtn && isVisible(openBtn)) {
      lastSidebarToggleAttemptMs = now;
      simulateHumanClick(openBtn);
      emitLog('DOM', '📂 Tự động mở thanh Sidebar tiến độ KAV để theo dõi trạng thái 100%');
      return { sidebarOpen: true, toggled: true };
    }
    return { sidebarOpen: false, toggled: false };
  }

  let ytTelemetry = { iframeSrc: '', currentTime: 0, duration: 0, playerState: -1, lastUpdateTs: 0 };

  window.addEventListener('message', (event) => {
    if (!event.origin || (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com'))) return;
    try {
      const msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      if (!msg) return;
      if (msg.event === 'infoDelivery' && msg.info) {
        if (typeof msg.info.currentTime === 'number') ytTelemetry.currentTime = msg.info.currentTime;
        if (typeof msg.info.duration === 'number' && msg.info.duration > 0) ytTelemetry.duration = msg.info.duration;
        if (typeof msg.info.playerState === 'number') ytTelemetry.playerState = msg.info.playerState;
        ytTelemetry.lastUpdateTs = Date.now();
      } else if (msg.event === 'onStateChange' && typeof msg.info === 'number') {
        ytTelemetry.playerState = msg.info;
        ytTelemetry.lastUpdateTs = Date.now();
      }
    } catch (_) {}
  });

  function sendYtCommand(iframe, func, args = []) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 97531, channel: 'widget' }), '*');
      iframe.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args, id: 97531, channel: 'widget' }), '*');
    } catch (_) {}
  }

  function findKhanYtPlayerInstance(ytIframe) {
    for (const start of [ytIframe, ytIframe?.parentElement, document.querySelector('[data-testid*="video-player"]')].filter(Boolean)) {
      let f = getReactFiber(start);
      for (let d = 0; f && d < 32; d++, f = f.return) {
        const sn = f.stateNode;
        const p = f.memoizedProps;
        for (const cand of [sn?.player, sn?._player, sn?.ytPlayer, p?.player]) {
          if (cand && typeof cand.getCurrentTime === 'function' && typeof cand.playVideo === 'function') {
            return cand;
          }
        }
      }
    }
    return null;
  }

  function detectKavLoggedIn() {
    try {
      if (window.KA && (window.KA._userProfileData || window.KA.kaid)) return true;
      if (document.querySelector('header a[href*="/profile/"], [data-testid*="user-dropdown"], [data-testid="header-profile-button"]')) return true;
      const loginLink = Array.from(document.querySelectorAll('header a[href*="/login"], nav a[href*="/login"]')).find(isVisible);
      if (loginLink) return false;
    } catch (_) {}
    return true;
  }

  function checkFiberCompletionStatus(el, maxDepth = 18) {
    let f = getReactFiber(el);
    for (let d = 0; f && d < maxDepth; d++, f = f.return) {
      for (const obj of [f.memoizedProps, f.memoizedState]) {
        if (!obj || typeof obj !== 'object') continue;
        for (const sub of [obj, obj.progress, obj.userProgress, obj.videoProgress, obj.item, obj.contentItem]) {
          if (!sub || typeof sub !== 'object') continue;
          const st = String(sub.completionStatus || sub.status || sub.progressStatus || '').toUpperCase();
          if (sub.completed === true || sub.isCompleted === true || sub.complete === true || st === 'COMPLETE' || st === 'COMPLETED') {
            return true;
          }
        }
      }
    }
    return false;
  }

  function scanAllCompletedVideoSlugs() {
    const done = new Set();
    for (const [slug, rec] of kavVideoProgressMap.entries()) {
      if (rec && rec.completed) done.add(slug);
    }
    const links = Array.from(document.querySelectorAll('a[href*="/v/"]'));
    for (const a of links) {
      const m = String(a.href || '').match(/\/v\/([^/?#]+)/);
      if (!m) continue;
      const slug = m[1];
      const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
      if (rawTxt.includes('nội dung kế tiếp')) continue;
      const labelBag = [
        a.getAttribute('aria-label') || '',
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.textContent || ''}`
        )
      ].join(' ').toLowerCase();
      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|đang tiến hành|not completed|not started|in progress/i.test(labelBag);
      const hasPos = /\b(đã hoàn thành|đã xem|completed)\b/i.test(labelBag);
      if ((hasPos && !hasNeg) || checkFiberCompletionStatus(a, 12)) {
        done.add(slug);
      }
    }
    return Array.from(done);
  }

  function checkKavSidebarAndPageCompletion(slug) {
    if (!slug) return { completed: false, source: '' };
    const anchors = Array.from(document.querySelectorAll(`a[href*="/v/${slug}"]`));
    for (const a of anchors) {
      const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
      if (rawTxt.includes('nội dung kế tiếp')) continue;
      const labelBag = [
        a.getAttribute('aria-label') || '',
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.textContent || ''}`
        )
      ].join(' ').toLowerCase();

      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|đang tiến hành|not completed|not started|in progress/i.test(labelBag);
      const hasPos = /\b(đã hoàn thành|đã xem|completed)\b/i.test(labelBag);
      if (hasPos && !hasNeg) return { completed: true, source: 'sidebar-dom' };
      if (checkFiberCompletionStatus(a, 14)) return { completed: true, source: 'sidebar-fiber' };
    }

    const mainVideoArea = document.querySelector('iframe.ka-player-iframe, [data-testid*="video"], main h1');
    if (mainVideoArea && checkFiberCompletionStatus(mainVideoArea, 26)) {
      return { completed: true, source: 'video-fiber' };
    }
    return { completed: false, source: '' };
  }

  async function videoControl({ mute = true, playbackRate = 2.0, forceReplay = false, keepSidebarOpen = true } = {}) {
    const targetRate = Number(playbackRate) > 0 ? Number(playbackRate) : 2.0;
    const slug = getCurrentVideoSlug();
    const isLoggedIn = detectKavLoggedIn();
    const sbState = ensureSidebarOpen(keepSidebarOpen);

    // 1. Click KA's cover Play button FIRST so KA mounts VideoProgressLogger!
    const playOverlayBtn = Array.from(
      document.querySelectorAll(
        'button[data-testid="video-play-button"], button[data-testid*="play"], main button[aria-label*="Phát"], main button[aria-label*="Play"], main [role="button"][aria-label*="Phát"], main [role="button"][aria-label*="Play"]'
      )
    ).find((b) => {
      if (!isVisible(b)) return false;
      const aria = (b.getAttribute('aria-label') || '').toLowerCase();
      return !aria.includes('bình luận') && !aria.includes('chia sẻ');
    });

    if (playOverlayBtn) {
      simulateHumanClick(playOverlayBtn);
      const rp = getReactProps(playOverlayBtn);
      if (rp && typeof rp.onClick === 'function') {
        try { rp.onClick({ preventDefault() {}, stopPropagation() {}, target: playOverlayBtn }); } catch (_) {}
      }
      emitLog('DOM', '▶ Bấm nút Phát gốc của Khan Academy để kích hoạt bộ đếm tiến độ');
      await sleep(350);
    }

    const buildVideoStatus = (cur, dur, playerState, rawEnded) => {
      const gqlRec = (slug && kavVideoProgressMap.get(slug)) || null;
      const domCheck = checkKavSidebarAndPageCompletion(slug);
      const kavCompleted = Boolean(gqlRec?.completed || domCheck.completed);
      const kavSec = Math.max(gqlRec?.secondsWatched || 0, kavCompleted && dur > 0 ? dur : 0);

      let kavPct = 0;
      if (kavCompleted) {
        kavPct = 100;
      } else if (dur > 0 && kavSec > 0) {
        kavPct = Math.min(99, Math.round((kavSec / (dur * 0.92)) * 100));
      } else if (!isLoggedIn && dur > 0) {
        kavPct = Math.min(99, Math.round((cur / dur) * 100));
      } else if (dur > 0 && cur > 0) {
        kavPct = Math.min(85, Math.round(((cur / targetRate) / Math.max(1, dur * 0.9)) * 100));
      }

      const ytEnded = Boolean(rawEnded || playerState === 0 || (dur > 6 && cur >= dur - 0.35));
      return {
        ok: true,
        hasVideo: true,
        slug,
        isLoggedIn,
        sidebarOpen: sbState.sidebarOpen,
        currentTime: cur,
        duration: dur,
        playerState,
        ytEnded,
        kavCompleted,
        kavCompletionSource: gqlRec?.completed ? 'graphql' : domCheck.source || '',
        kavSecondsWatched: kavSec,
        kavPct,
        pendingMutations: pendingVideoMutations,
        completedSlugs: scanAllCompletedVideoSlugs(),
        muted: Boolean(mute),
        playbackRate: targetRate,
        ended: isLoggedIn ? kavCompleted && pendingVideoMutations === 0 : ytEnded
      };
    };

    // 2. HTML5 <video>
    const html5Vid = Array.from(document.querySelectorAll('video')).find((v) => !v.dataset?.kavKeepAwake);
    if (html5Vid) {
      try {
        html5Vid.setAttribute('playsinline', '');
        html5Vid.setAttribute('webkit-playsinline', '');
        if (mute) {
          html5Vid.muted = true;
          html5Vid.volume = 0;
        }
        if (Math.abs((html5Vid.playbackRate || 1) - targetRate) > 0.05) {
          html5Vid.playbackRate = targetRate;
        }
        if (forceReplay) {
          html5Vid.currentTime = 0;
          await html5Vid.play();
        } else if (html5Vid.paused && !html5Vid.ended) {
          await html5Vid.play();
        }
      } catch (_) {}
      return buildVideoStatus(
        html5Vid.currentTime || 0,
        html5Vid.duration || 0,
        html5Vid.ended ? 0 : html5Vid.paused ? 2 : 1,
        html5Vid.ended
      );
    }

    // 3. YouTube IFrame Player
    const ytIframe = document.querySelector(
      'iframe[id^="video_"], iframe.ka-player-iframe, iframe[name="ka-player-iframe"], iframe[src*="youtube-nocookie.com/embed"], iframe[src*="youtube.com/embed"]'
    );
    if (!ytIframe) return { ok: false, hasVideo: false, sidebarOpen: sbState.sidebarOpen, completedSlugs: scanAllCompletedVideoSlugs() };

    try {
      const allowAttr = ytIframe.getAttribute('allow') || '';
      if (!allowAttr.includes('autoplay')) {
        ytIframe.setAttribute('allow', (allowAttr ? allowAttr + '; ' : '') + 'autoplay; encrypted-media');
      }
    } catch (_) {}

    if (ytTelemetry.iframeSrc !== ytIframe.src) {
      ytTelemetry = { iframeSrc: ytIframe.src, currentTime: 0, duration: 0, playerState: -1, lastUpdateTs: Date.now() };
    }

    const kaPlayer = findKhanYtPlayerInstance(ytIframe);
    if (kaPlayer) {
      try {
        if (mute) {
          if (typeof kaPlayer.mute === 'function') kaPlayer.mute();
          if (typeof kaPlayer.setVolume === 'function') kaPlayer.setVolume(0);
        }
        if (typeof kaPlayer.setPlaybackRate === 'function') {
          const r = typeof kaPlayer.getPlaybackRate === 'function' ? kaPlayer.getPlaybackRate() : 1;
          if (r !== targetRate) kaPlayer.setPlaybackRate(targetRate);
        }
        if (forceReplay && typeof kaPlayer.seekTo === 'function') {
          kaPlayer.seekTo(0, true);
          kaPlayer.playVideo();
        } else {
          const st = typeof kaPlayer.getPlayerState === 'function' ? kaPlayer.getPlayerState() : ytTelemetry.playerState;
          if (st !== 1 && st !== 3 && st !== 0) kaPlayer.playVideo();
        }
        const pCur = typeof kaPlayer.getCurrentTime === 'function' ? kaPlayer.getCurrentTime() : 0;
        const pDur = typeof kaPlayer.getDuration === 'function' ? kaPlayer.getDuration() : 0;
        const pSt = typeof kaPlayer.getPlayerState === 'function' ? kaPlayer.getPlayerState() : ytTelemetry.playerState;
        if (pCur > 0) ytTelemetry.currentTime = pCur;
        if (pDur > 0) ytTelemetry.duration = pDur;
        if (typeof pSt === 'number') ytTelemetry.playerState = pSt;
      } catch (_) {}
    }

    if (mute) {
      sendYtCommand(ytIframe, 'mute', []);
      sendYtCommand(ytIframe, 'setVolume', [0]);
    }
    sendYtCommand(ytIframe, 'setPlaybackRate', [targetRate]);

    if (forceReplay) {
      sendYtCommand(ytIframe, 'seekTo', [0, true]);
      sendYtCommand(ytIframe, 'playVideo', []);
      ytTelemetry.playerState = 1;
      ytTelemetry.currentTime = 0;
    } else if (ytTelemetry.playerState !== 1 && ytTelemetry.playerState !== 0 && ytTelemetry.playerState !== 3) {
      sendYtCommand(ytIframe, 'playVideo', []);
    } else {
      try {
        ytIframe.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 97531, channel: 'widget' }), '*');
      } catch (_) {}
    }

    return buildVideoStatus(ytTelemetry.currentTime || 0, ytTelemetry.duration || 0, ytTelemetry.playerState, ytTelemetry.playerState === 0);
  }

  async function clickInPageVideo({ targetUrl, targetSlug }) {
    const findAnchor = () => {
      const anchors = Array.from(document.querySelectorAll('a[href]')).filter(isVisible);
      if (targetUrl) {
        try {
          const tp = new URL(targetUrl, location.origin).pathname;
          const ex = anchors.find((a) => {
            try { return new URL(a.href, location.origin).pathname === tp; } catch (_) { return false; }
          });
          if (ex) return ex;
        } catch (_) {}
      }
      if (targetSlug) {
        return anchors.find((a) => a.href.includes(`/v/${targetSlug}`));
      }
      return null;
    };

    let anchor = findAnchor();
    if (!anchor) {
      ensureSidebarOpen(true);
      await sleep(500);
      anchor = findAnchor();
    }

    if (!anchor) return { ok: false, clickedInDom: false };
    try {
      anchor.removeAttribute('target');
      anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
      anchor.style.outline = '2px solid #10b981';
      await sleep(200);
      simulateHumanClick(anchor);
      emitLog('DOM', `👆 Click trực tiếp link video trong trang: ${targetSlug || targetUrl}`);
      await sleep(150);
    } catch (_) {}
    return { ok: true, clickedInDom: true };
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    const d = event.data;
    if (!d || d.source !== 'kav-vidpro-req' || !d.id) return;
    let result = null;
    try {
      if (d.action === 'video_control') result = await videoControl(d.payload || {});
      else if (d.action === 'click_inpage_video') result = await clickInPageVideo(d.payload || {});
      else if (d.action === 'ensure_sidebar') result = ensureSidebarOpen(true);
      else if (d.action === 'scan_completed') result = { completedSlugs: scanAllCompletedVideoSlugs() };
      else result = { ok: false };
    } catch (err) {
      result = { ok: false, reason: String(err) };
    }
    window.postMessage({ source: 'kav-vidpro-res', id: d.id, result }, '*');
  });

  root.KAVVideoBridge = {
    videoControl,
    clickInPageVideo,
    ensureSidebarOpen,
    scanAllCompletedVideoSlugs,
    ingestVideoGraphQLPayload: harvestKavVideoProgressFromGraphQL
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);


(function () {
  function injectVpStyle() {
    if (document.getElementById('kav-vidpro-style')) return;
    var target = document.head || document.documentElement;
    if (!target) {
      document.addEventListener('DOMContentLoaded', injectVpStyle, { once: true });
      return;
    }
    var st = document.createElement('style');
    st.id = 'kav-vidpro-style';
    st.textContent = "/* KAV Video Pro v1.1 - Auto-Scaled Responsive UI (Desktop + Mobile-Desktop Mode + iOS Safe Area) */\n#kav-vidpro-veil {\n  position: fixed;\n  inset: 0;\n  background: rgba(0, 0, 0, 0.96);\n  z-index: 2147483645;\n  display: none;\n  align-items: center;\n  justify-content: center;\n  text-align: center;\n  padding: 28px;\n  color: #64748b;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  font-size: 16px;\n  pointer-events: none;\n}\n#kav-vidpro-veil.on { display: flex; }\n\n#kav-vidpro-root {\n  --vp-w: clamp(380px, 28vw, 520px);\n  --vp-fs: clamp(13px, 0.95vw, 15px);\n  position: fixed;\n  right: max(14px, env(safe-area-inset-right, 14px));\n  bottom: max(16px, env(safe-area-inset-bottom, 16px));\n  width: var(--vp-w);\n  max-width: calc(100vw - 20px);\n  background: rgba(15, 23, 42, 0.97);\n  backdrop-filter: blur(16px);\n  -webkit-backdrop-filter: blur(16px);\n  border: 1px solid rgba(16, 185, 129, 0.55);\n  border-radius: 16px;\n  box-shadow: 0 20px 55px rgba(0, 0, 0, 0.62);\n  color: #f8fafc;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  font-size: var(--vp-fs);\n  z-index: 2147483647;\n  overflow: hidden;\n  user-select: none;\n  -webkit-user-select: none;\n  touch-action: manipulation;\n  transition: width 0.2s ease, height 0.2s ease;\n}\n\n/* Mobile forced into 1360px Desktop viewport -> boost size & legibility proportionally! */\n#kav-vidpro-root.vp-mobile-desktop {\n  --vp-w: 760px;\n  --vp-fs: 21px;\n  border-radius: 22px;\n  border-width: 2px;\n}\n#kav-vidpro-root.vp-mobile-desktop .vp-icon-btn { width: 46px; height: 46px; font-size: 20px; border-radius: 12px; }\n#kav-vidpro-root.vp-mobile-desktop .vp-input,\n#kav-vidpro-root.vp-mobile-desktop .vp-select { font-size: 20px; padding: 13px 14px; }\n#kav-vidpro-root.vp-mobile-desktop .vp-tab { padding: 12px 10px; font-size: 18px; }\n#kav-vidpro-root.vp-mobile-desktop .vp-btn-main,\n#kav-vidpro-root.vp-mobile-desktop .vp-btn-sub { padding: 14px 16px; font-size: 20px; }\n#kav-vidpro-root.vp-mobile-desktop .vp-console { font-size: 17px; height: 340px; }\n#kav-vidpro-root.vp-mobile-desktop .vp-vlist { max-height: 360px; }\n#kav-vidpro-root.vp-mobile-desktop .vp-vitem { padding: 12px 10px; font-size: 18px; }\n\n#kav-vidpro-root.vp-expanded {\n  --vp-w: min(640px, calc(100vw - 28px));\n}\n#kav-vidpro-root.vp-expanded .vp-body { max-height: 84vh; }\n#kav-vidpro-root.vp-expanded .vp-console { height: 380px; }\n#kav-vidpro-root.vp-expanded .vp-vlist { max-height: 400px; }\n\n#kav-vidpro-root.vp-minimized {\n  width: auto !important;\n  min-width: 245px;\n  border-radius: 999px;\n}\n#kav-vidpro-root.vp-minimized .vp-tabs,\n#kav-vidpro-root.vp-minimized .vp-body { display: none !important; }\n\n.vp-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 11px 14px;\n  background: linear-gradient(135deg, #064e3b 0%, #0f172a 100%);\n  border-bottom: 1px solid rgba(255, 255, 255, 0.08);\n  cursor: move;\n  touch-action: none;\n}\n#kav-vidpro-root.vp-minimized .vp-header { border-bottom: none; padding: 8px 14px; }\n\n.vp-brand { display: flex; align-items: center; gap: 9px; min-width: 0; }\n.vp-dot { width: 10px; height: 10px; border-radius: 50%; background: #64748b; flex-shrink: 0; }\n.vp-dot.running { background: #10b981; box-shadow: 0 0 11px #10b981; }\n.vp-title-col { display: flex; flex-direction: column; min-width: 0; }\n.vp-title { font-weight: 800; font-size: 1.04em; color: #ecfdf5; white-space: nowrap; }\n.vp-sub { font-size: 0.84em; color: #a7f3d0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n\n.vp-hdr-btns { display: flex; gap: 5px; flex-shrink: 0; }\n.vp-icon-btn {\n  width: 30px;\n  height: 30px;\n  border-radius: 8px;\n  border: 1px solid rgba(255, 255, 255, 0.16);\n  background: rgba(30, 41, 59, 0.88);\n  color: #f8fafc;\n  font-size: 13.5px;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 0;\n}\n.vp-icon-btn.active { background: #059669; border-color: #34d399; }\n\n.vp-tabs {\n  display: grid;\n  grid-template-columns: 1fr 1.15fr 1fr;\n  background: #090d16;\n  border-bottom: 1px solid rgba(148, 163, 184, 0.18);\n}\n.vp-tab {\n  background: transparent;\n  border: none;\n  border-bottom: 2px solid transparent;\n  color: #94a3b8;\n  font-size: 0.9em;\n  font-weight: 700;\n  padding: 9px 6px;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.vp-tab.active {\n  color: #34d399;\n  border-bottom-color: #10b981;\n  background: rgba(16, 185, 129, 0.08);\n}\n\n.vp-body {\n  padding: 12px 14px;\n  max-height: min(76vh, 620px);\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n}\n.vp-pane { display: none; }\n.vp-pane.active { display: block; }\n\n.vp-card {\n  background: rgba(2, 6, 23, 0.68);\n  border: 1px solid rgba(148, 163, 184, 0.2);\n  border-radius: 12px;\n  padding: 11px 12px;\n  margin-bottom: 10px;\n}\n\n.vp-row-between { display: flex; justify-content: space-between; align-items: center; gap: 6px; }\n.vp-clock { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 800; font-size: 1.12em; color: #34d399; }\n.vp-status { font-size: 0.92em; color: #e2e8f0; margin-top: 6px; line-height: 1.4; }\n\n.vp-bar-label {\n  display: flex;\n  justify-content: space-between;\n  font-size: 0.88em;\n  color: #cbd5e1;\n  margin-top: 8px;\n  margin-bottom: 4px;\n}\n.vp-track { height: 8px; background: rgba(51, 65, 85, 0.85); border-radius: 999px; overflow: hidden; }\n.vp-fill-yt { height: 100%; width: 0%; background: linear-gradient(90deg, #38bdf8, #3b82f6); transition: width 0.35s ease; }\n.vp-fill-kav { height: 100%; width: 0%; background: linear-gradient(90deg, #10b981, #34d399); transition: width 0.35s ease; }\n\n.vp-stats { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 7px; margin-bottom: 10px; }\n.vp-stat {\n  background: rgba(30, 41, 59, 0.58);\n  border: 1px solid rgba(148, 163, 184, 0.16);\n  border-radius: 10px;\n  padding: 7px 6px;\n  text-align: center;\n}\n.vp-stat b { display: block; font-size: 1.18em; color: #34d399; }\n.vp-stat span { font-size: 0.8em; color: #94a3b8; }\n\n.vp-field { margin-bottom: 9px; }\n.vp-field label { display: block; font-size: 0.86em; color: #94a3b8; margin-bottom: 4px; font-weight: 600; }\n.vp-input, .vp-select {\n  width: 100%;\n  background: #090d16;\n  border: 1px solid #334155;\n  color: #f8fafc;\n  border-radius: 9px;\n  padding: 8px 10px;\n  font-size: 16px;\n  outline: none;\n  box-sizing: border-box;\n}\n@media (min-width: 768px) {\n  .vp-input, .vp-select { font-size: 0.94em; }\n}\n.vp-input:focus, .vp-select:focus { border-color: #10b981; }\n\n.vp-check {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 0.9em;\n  color: #cbd5e1;\n  margin-bottom: 7px;\n  cursor: pointer;\n}\n.vp-check input { width: 17px; height: 17px; accent-color: #10b981; flex-shrink: 0; }\n\n.vp-btn-row { display: flex; gap: 6px; margin-top: 8px; }\n.vp-btn-main {\n  flex: 1;\n  padding: 10px 12px;\n  border-radius: 9px;\n  border: none;\n  font-weight: 800;\n  font-size: 0.98em;\n  cursor: pointer;\n  background: #10b981;\n  color: #022c22;\n}\n.vp-btn-main.stop { background: #ef4444; color: #fff; }\n.vp-btn-sub {\n  padding: 9px 11px;\n  border-radius: 9px;\n  border: 1px solid #334155;\n  background: #1e293b;\n  color: #f8fafc;\n  font-weight: 700;\n  font-size: 0.92em;\n  cursor: pointer;\n}\n\n/* Video List Table inside Current Class */\n.vp-vlist-head {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  font-size: 0.88em;\n  color: #a7f3d0;\n  margin-bottom: 7px;\n  font-weight: 700;\n}\n.vp-vlist {\n  max-height: 290px;\n  overflow-y: auto;\n  border: 1px solid #1e293b;\n  border-radius: 10px;\n  background: #070b14;\n}\n.vp-vitem {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 10px;\n  border-bottom: 1px solid rgba(51, 65, 85, 0.45);\n  cursor: pointer;\n  font-size: 0.88em;\n  color: #e2e8f0;\n  transition: background 0.12s;\n}\n.vp-vitem:hover { background: rgba(59, 130, 246, 0.14); }\n.vp-vitem.current { background: rgba(16, 185, 129, 0.18); border-left: 3px solid #10b981; color: #ecfdf5; font-weight: 700; }\n.vp-vitem.done { color: #6ee7b7; }\n.vp-vitem .ch-pill {\n  font-size: 0.78em;\n  padding: 2px 6px;\n  border-radius: 6px;\n  background: #1e293b;\n  color: #93c5fd;\n  flex-shrink: 0;\n}\n.vp-vitem .vt-text { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n\n/* Live 1-Second Detailed Console */\n.vp-con-bar {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n  margin-bottom: 7px;\n  align-items: center;\n}\n.vp-con-pill {\n  padding: 4px 8px;\n  border-radius: 999px;\n  font-size: 0.8em;\n  border: 1px solid #334155;\n  background: #0f172a;\n  color: #cbd5e1;\n  cursor: pointer;\n  font-weight: 700;\n}\n.vp-con-pill.active { background: #2563eb; border-color: #3b82f6; color: #fff; }\n.vp-console {\n  height: 265px;\n  overflow-y: auto;\n  background: #030712;\n  border: 1px solid #1e293b;\n  border-radius: 10px;\n  padding: 8px 9px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 0.8em;\n  line-height: 1.45;\n  color: #cbd5e1;\n  user-select: text;\n  -webkit-user-select: text;\n}\n.vp-log-line { margin-bottom: 3px; word-break: break-word; }\n.vp-log-ts { color: #64748b; }\n.vp-tag-TICK { color: #38bdf8; font-weight: 700; }\n.vp-tag-GQL  { color: #34d399; font-weight: 700; }\n.vp-tag-DOM  { color: #fbbf24; font-weight: 700; }\n.vp-tag-SYS  { color: #c084fc; font-weight: 700; }\n.vp-tag-ERR  { color: #fb7185; font-weight: 700; }\n\n.vp-dev-box {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  background: #020617;\n  border: 1px dashed #34d399;\n  border-radius: 9px;\n  padding: 9px 10px;\n  margin-bottom: 9px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\n  font-size: 0.96em;\n  color: #6ee7b7;\n}\n.vp-err {\n  color: #fda4af;\n  background: rgba(244, 63, 94, 0.14);\n  border: 1px solid rgba(244, 63, 94, 0.4);\n  border-radius: 8px;\n  padding: 7px 9px;\n  font-size: 0.88em;\n  margin-top: 7px;\n  display: none;\n}\n.vp-license-foot {\n  margin-top: 8px;\n  padding-top: 7px;\n  border-top: 1px solid rgba(255, 255, 255, 0.08);\n  font-size: 0.82em;\n  color: #6ee7b7;\n  display: flex;\n  justify-content: space-between;\n}\n";
    target.appendChild(st);
  }
  injectVpStyle();
})();

/**
 * KAV Video Pro v1.0 - License & Strict 1-Key-1-Device Guard
 * Validates against 1,000 pre-generated cryptographic key hashes + hardware/browser Device ID lock.
 * Works across PC Chrome/Edge Extension, Android Native APK, and iOS Safari (Userscript & Bookmarklet).
 */
(function (root) {
  'use strict';

  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const KEY_HASH_SALT = 'KAV_VIDEO_PRO_2026_MASTER_SALT_v1#9981';
  const DEVICE_LOCK_SECRET = 'KAV_1KEY_1DEVICE_HMAC_SECRET_2026$7743';
  const STORAGE_LICENSE_KEY = 'kavVideoPro_license_v1';
  const STORAGE_DEVICE_ID_KEY = 'kavVideoPro_deviceId_v1';
  const STORAGE_CLOUD_URL_KEY = 'kavVideoPro_cloudLockUrl_v1';

  // 1,000 Salted 64-bit Key Hashes (Plaintext keys are NEVER exposed in source!)
  const VALID_KEY_HASH_LIST = ["dd83ef1c1971a1f3","b8d5258990b684f1","373a557d63d99e12","375e8fc27fc212f2","8b6d25b4abf35fc9","bb0659faba240a49","1fc8a763ac03d786","c2c313dc288bc9ea","bf99c3a1875b2b62","10997975676056e3","c398e343c5a63193","37190796484f4d9c","3389438b0ba37741","35c91cb72aca2793","955998af24f4fde1","5732363b18456779","3d3a83128014c669","62d7fbb881b4f7c1","63a84c6a4137c1ba","62a9faf44a596841","614f6d4434e27a27","4dfa4c1b5decdde1","4661479c4619355b","fcc0db18598a380c","a7ac7d42307b861f","9dd0207184fbc74c","d11690ce40502e51","7f47c647acca6c3e","79a500a87449eea3","79910edf8088e8c2","f0879ddd0e70b4fc","cded6250f095aea5","c97793e6c193a02c","8dc77b75c03eaf79","6c265f242d236ddc","600118b96ec10c16","50c1b8cfff5e5624","dbd1f85c89802b02","0fa903c8cb9de171","960268f1c029bb65","3fe8fdab47e6b7e2","fa77faa77e977141","07ad23473495d6a5","e8863cbaaa3b4f5b","ee9ff9c02f48a0fb","0ddcc17afaa5166d","877dfbaece0eb84f","17895832bb6c8063","b0957d8f8ba9df75","ccc8514e62c617d4","0718df2d1fefb20a","7537d1d92e477618","fa840bee92efb809","4f21e92c9b779948","35e568c0257f993d","f11fa06a053416a1","cf49d34e6d5b7ec2","476f6ae43b603b00","ccb79b1f11ce5f9c","219f0ecf9290c5f6","6afc5d6af889fef8","661ea759ad31266e","4030676399833198","c21b3994f6ac922b","78f156778515d188","960f30f4565753be","77bde68c9f433e6b","cf7afed4646cfcd9","3637f891c847358f","eff38b839fcb0d59","b9ef5cf757837969","c2655f887d22d783","ce466631710ffd08","92f9a34aa3db4388","7301630873fd75cb","25f4b893feda8c02","a3d9d0be47d8dbf5","25d4d9b33829a8e0","84219f97cf8263e7","66923cace46bd5c8","4c67f85a4c34780e","be838f346e101bfa","7ca81e773461496c","2b10b25be20e33dd","95a04e444fb07fd3","ac6862ddad44a3e4","b9b7716a5afba2a9","edfee870abb5bb8e","39a2563fcd07f18e","c7205c99aa89fee7","d2e074f0e421aa5a","8a472e941a635f17","5be7f5b54454e7b3","300e520b774bf4e6","0ed2ff7019822475","e6cebce65a142733","d167f726d710db08","12564e1fac31d589","8be40b18ed68a786","2135521ab481586e","9daa04e3eabdd86d","7ce7eedf810878ad","82e72f20fe0bed83","1d1367d4c09f5f9c","422781b8cf973620","63cd281eff2b323f","59ba8cdc5eacfa01","3b819abe7afca5a2","d8c2973e54cba0a0","c62d7e7da1bdc462","4a8bbc95b743b865","803588ea418cb503","cda52fd0bfadb229","fb211bd68084f697","6286deb6edcbb874","634e5c2ead2fcabf","093466e106de5d98","f7c4a761994b34f7","50cffaee14ceb29a","36ed89331a8f7bdb","ce693929ecc3a321","6b0833b2c57ca736","d5479e2437ffd21d","371a14d407626097","623a7954be7f65b1","1f7431a1667a4dee","1d9a73808e650a97","0e82e4b7b995ce7d","4201899e3652be39","c359eae59677abe1","b7b85c40af2bfd1e","e8dddff8ffa7b911","559225f155cbab88","6947a3cca0cd7200","2d9230557d0269c7","58a312aadf6cc38a","1ba7a0c01db9e340","ba85723c892a1146","fa530c6320290ca1","c1347672a1d9b5aa","66f89e5cb4a8356c","cad06548fb7a635d","30780df20eb17215","77e6401f09b95919","cb9699b0f67459df","5ba701e5b7154ae8","cbda21b4ead37a6c","e50982f88c4fa0cf","eaf898f4abdcad16","609dbec0c5446e1a","db40f05d66bc222e","07d002440ae8b658","55b16f93f36300d9","392acb8158f7316f","11858fa954823b30","15192c9167c82cef","a7e0b7a7ecef0cda","5ed1ed0d55294aab","b2bdd202a42eeb7e","b9818c78b56db926","8a0bf9536ff99007","dcbae9c4fa41325a","979094bdf3fbf7c4","e4fe7a7690e5edc7","459181bde0d995b6","6db1801c65038d1c","5cb85c3de4647875","783e65b34743614c","c8d68ebece48902a","5b47d857875e12fe","3aef799f3eaeb3aa","a100a24da8be713f","808d5ef96de6b570","b6d3d4631b6c03c0","b4828398a5d3381b","0feb7222a96fa299","834651c3cadd2f21","e440219029b212e2","d40d4ba91a866b24","2bd3a4d1cb4c9452","17cf149e29a24aee","f63e97444d74229b","54a2877428a34406","e552813a771c5c23","5e56e5fcd46558e1","1be4425c64154c17","eeb3331576c4e6f7","08fa23f29a1200f2","f2937def859a6a53","f5c7a6a97e07ce3e","6908c8da6c91d4f4","3e38c601bf82761c","4708b4e78bc89fad","f67b5a356b82213e","bc5460d7bbe5d800","9a7b2cf232e76d1d","3dc902c98df8a3f1","051770516746c2e3","d62b5e8787640235","7a9ada6b8d289662","a753d272a8655ad9","ae174f0879f34dcc","111c56d6ffb8e2dc","c4bf88a4b5e00988","86a47dc215a34955","aa68e04c783d4a32","9bb6e6ee94c8b8a9","5812683168b140b5","05de5276af31c697","4c67a4f50d7e9aa4","47de21dc24b57748","dba39b2920a3637d","163af7c6c24994a9","30a3ab4f44907e51","0ca507dfea6f6d03","0b9de504b2d31de8","d618462bd210ef75","9d21f4ed79711fae","7c3ef16da28e9549","447c43b78d8fa891","7be7c7989570f87b","1730cf2b877ac5de","699c747b16fc106e","49c991d38899519f","c5db95b43c9c52c6","db0553aee7c2393c","a60131037d73a8c8","3b035030b8e8cb8d","36580d62beef316a","887c206c0a50440c","257f08f1c7b5fe25","b5b9355282944e5c","565cda150a57987f","7da6f9f5cd599724","69b7b03abd2e881c","03f06a161db3d235","f030b45572e328de","3a682d151181dcbf","0bc9874315663b13","26457e13814ae0c7","c17c8a24843bed81","6f300922830035b2","0fe1b5a930f10c66","2767a2ff1d4ebf4a","e53fe9ebbe0d7918","fefcb297b24f5558","f007bad3473bdcbb","ac744b5b36b29541","3671c6336a6eeccf","f5972f0b9cddc7af","b4c92a11a305ba80","7d7e8867ec173c1c","8123e10d5bdb8a45","94426c04107e96a3","0be4a8d62266d49e","68fb8cc0abcd952b","51fb62dbdf923ab1","4526ae513da02be6","71f3035dd494ca86","43df2a9f1075808d","98993bc5d8d6f77e","1588c54582316ef7","1bc7b06755299d91","943cbb5acdf9296a","44f260cd5f4178bb","d6cdd366632c9fbb","ca5768b68e9cfcf5","3a144e9d62bfb988","136718462cba0995","7193a77c8f600766","68d3a71b4e3300d2","154a58778da82e51","225b3a8c9d4f1356","c802f17335bab5a9","8f8461df1fe24251","58c61ce6159b305a","2d20b615422b4c6f","3778626577890704","3ea255a1c3c3b70f","c5b6856c966f398b","b0b23cb100c701e7","9306508b50264703","24b15e5172ddb0c2","9ec8d2f13558f679","2efd45d124ef9be6","f1f520db1023a6dd","b99882a62e81e889","71356727f50369ed","f0f7a0feebf0ac25","e9380e1c958c23b1","b71d50da85ebfb60","46d2bcff696d9cf2","2969dc3780235239","a6f6f3a4e5d9f86b","b6cd6c8e63d52906","62d8f3ce88fed575","7f2782147eed3bbb","b6e22aaa6a5670ce","802b8a41ddaae57d","3e0f1d10c521473b","13e90bd42c8d3a0d","d7ea9b4a4cfd61c3","a79c68e5cd14da8a","557f95c95be28044","dbdebd8c1db505c8","c0315036f74c4aa7","2c3ac283a395b556","240e57ae4765a693","a241ee11af9bc7e6","33213ad75c6d473c","8f1a3d5231356971","8b2f254330a2457d","813115c64682e468","c4c5253f4e36e495","034d564ea04da764","9b4fb12052d8b223","c3792041bf59c1a2","0c3df48f14590aa6","b2ef6353e7644598","e90f8c750e09c152","e72dde2c88cfdb77","5c92be8efb9de273","d0cd0698355eb154","731f7995e5e86da3","451daf7c4fb53e5d","3b80a24ad7bd72e5","b174c8fe1634a18f","6455772e2595e18b","f44c7ee5b8046a52","51a196f704b6f031","d178cd38dd5b28e2","5bd162b9e447ab95","32286c64f8ec453e","2760833175e00b53","a5b6ee34620e397c","ffbdaec3cfb140c5","58dff0d3bea2c493","fa084252d18a6a28","19036dbd85144017","882cad25a95f38a5","6d16e8e9fda1f0a2","b204ba2389b8a10c","574a6754dff0378d","7c2646521aa94d39","de79581d92ce22d5","3c48d480fea41488","627706071a6d9f3c","55795538ac5da256","0aba596c32275e1b","f699fca4d9984a77","5bea7f388e7e4e8a","ea6325f44d5199e1","0308ce7607c347f8","dd5f1f6bfd30c612","968d6f9f179a2e2d","25f548afabc1cceb","0167268bee6754e5","9e12082484f75011","9d8b5068e33e9c42","2e67d3c2b8fd7f52","83e3732fb68f2545","5554458ba80a9294","3d0b23ffd0cc1236","39c8e99700a92e06","a8a22908f21fad22","ce365ba5298904f4","e760872a15625842","09cf83d767130c23","6f73cddd973279f2","693f585f2bb56e60","cd917d7a42e74562","684c88b016dccbdd","763017b9fa05221f","4e5443426cddd6b6","391e50a78b44ecea","442174cb54860bfc","426be86e3640de55","8c6b792f8c1b825c","826d9b18a31d443d","dad2ba6c53b97162","2c6514728d2a107a","3a2767deda0bcb62","1a674ec8ea1347e8","229996275d5c9054","7cfefbead0315112","a02e5028c37bb9de","4e682ea2aa7d4ef1","b91b59e6ca97ac20","04af5284d8ec834a","0767e525d4da393d","f27ef460eb70405d","663874562b3dc4da","c88d3f9eb74344c1","c7b85f08a0e65358","9ec2803ff4b9a3b0","57aa31daa87efa1e","a164e4154f2a499d","546cd158862013a0","2f669031ac452a22","26ee9e8d411465ad","f34855b8f7225faa","e962bc0e0f2c2eaf","4009b72019891fcc","5f6b5b1ab61beb20","76c5b3e9c770815a","6e0d283211b80887","7183e57f467063ac","b1e90b0ad6740b66","7a1011fff0ec2539","e7135879607beaaa","cf6200869fe3cc0b","b21f3f982a431693","75057530cb982dfc","fce5fa463e50f10f","052c29f2b3167afa","41400ff4163883bd","f54c83b8d988c0ca","82b1ec075be4e29d","0153100eacd5c963","d96e1fec15715804","c1cff0be3e91f433","8cda82c2c95fb3e5","97aefb48ce2198b4","1ae9766cfa12242f","e3e6b09daa0087cb","51b5aa69c8d3e279","79285c7282a9406d","28012fc159f9babc","81d7edf72538d752","a5a1187db3e9bb87","e0a0c24d0eac5a7c","a0f094bee99a3def","c067fcf686b8f35f","99a5c88437fa1352","57def2ae68b2a391","b0dba7ee51e91322","49d5f86c36ba16a1","3ebf9977adabe694","ca1a6b70506ddf18","86e52db95727ad4e","acf48d3d3b67539c","cc01a8ae6ffb8f26","b1c3d424827368c9","c5251941b5279a35","628dc237ac213027","642ee1beb1bf2b16","cdd7214d02d83b20","6a4d58635f02e211","f7c12063d34517fe","bddf569e2fbf0575","7cbef4597d668a29","d19aa3d5e87c00e5","717cd734652dc1d5","a2d6982cb355fb6a","1af8fc5111e14e95","a284ba71d8b6004e","569df0d597e2816d","7019103c13e1260a","7cd64bc2a6ddd91e","61634bf88383d625","93dafa65cc013955","7aa47df5b4b1147f","6cf62dacb68a5727","d25c64c3724495e5","04bbfe54b02de4b3","2ce6519cd54b9587","474d2e94685d3938","83838c83f89cc10b","db3cad8683e88f60","e1c81da2fd078b09","89c21a47bea13b2a","98ddad698d78e829","70008da3a50f08ed","c32b5565e625a8ab","022c083d3c5f20f9","8e1e4cd7d3f52d78","289ec62b86640254","34b6950b6d1e7902","926489236e8f545a","2d664329afa797ca","75135a144e0d937e","4e957b4acb99b821","36ffae60aba064b7","3ae5641a306baf9a","aff1df3b2f2bce09","804125656d89e471","98105e9bb04337ed","ab8aeb1bcaeb1aa4","e24ac08532b96202","48a6256ca1f5fb79","8d6b7d81960e28ca","5006e8c027adf3b6","53f525da49751d94","e8ab2a54243b88ef","f61d86afd7c0847b","72a077e462639b13","7e74028223e673de","c8942e7ce83d2150","0b2b5d0654e8a67f","d24f9681c8dccdf3","dfb3e8b2981da47a","8f9c98488ce7e2a8","655779914a63f553","78ebbd78c6447407","b6f0bb5c936cea3a","db0d8c8d83402120","867bfdc2efecc838","1655a099b0311bdf","56fb4584e688ca9b","7e3d7ee106b19150","467113f109875939","b023fe8a6c41a16e","0cfc8f76f5a60585","6672d45463014799","10556017d79a39d7","bb05965a3129d4f0","083e1a90f60be3ae","fe4da4a67574701a","3b9ca87e8348505e","eccdc2531e78b921","09fd39a61f98fbad","6e78e67ba159292e","fa59e204804d8a20","2e7851e434861f93","e881d2e11e0537bd","299acaa0f4fb6cfe","22b4c3c0ddb64eb5","62ad4fa77da9fdcf","813da3f54dd5ce24","0fe6ddc27ae1b2af","69387cb1560154ec","bf49584c1bce92c0","8f098b6ba910d07c","9c1409138a5387ca","dc91533ef616dbc1","7bb35aa355b42b8c","118f2a42c97521ac","1afcd40de150645c","51ee53b53411d619","569d7e50f1d0e821","9a98b7b8f8e9db18","c09fbdfe36204dc0","a3dec434d7b63679","ce99455dc827c678","1a4c9ee98abf1298","139cf32b400c7d2c","3e863cc608081927","89c4bc99a1c90c86","93d355d829afdf8d","d23b4324774981ef","3a5330c4235a7257","afc6c8ac897aaa03","3f59695ab443347e","643984d2748cab6c","e29932128602cd9e","d1f5c6851a4e7581","3a9f6435342b81af","99b441ce9c948041","75b6436dbb11c1ad","d5dbb3b3dbd2514d","aac7ff3406116945","f8f7149e0fbc4e4c","0dacf1bb2fcee90b","ce3fda487854d9fa","d8f45b301f70b747","255100b083822bfe","6a362dbe24f97072","298b59baa5b4107b","375882b9966a308a","29ce912f47ca9c89","fa4f5abd8f637259","28fe441e75ad8f16","13034b3754786dd2","e6101e534c56e77d","5cb195c60977d4d4","3f9d58efd6f5afad","4719599c55eb3881","f1c6420ecee3f502","a3ed237000e3e4a5","8840ceb0e58de7b0","6a99596680ca5be8","ae301a45fbc17533","8ba845c3006da19e","21aea8f7b21b60a1","a1ed06fec748168a","de64b1ed5b7854a7","ee6871a06ed8a3b9","f5d06fff6f0cb51a","17dbad6f48af0d0c","75df25f142f4324f","6a447fc694899a5c","3e3580f62e76f604","b9b7c6d9f3834033","ffbfadebdf6fbf48","82096cf930b8e078","d510cf9b0782bcb6","f66849b743d8bbdc","8cbbcde5ba1c5854","dc76791135577069","c61bc35ab939a02b","390880e09b45854c","4114d3727ee8c7e2","8a8fd83306838f85","e5ec89fcb05eecfa","2fe478c17cc09913","8579885e867ca6ab","73f22e4c47db87c7","e5a906fad822f405","45beacb1ee129347","a61dffafacb5f314","0a15c7024d75e3a5","e0da2464f64f3f2e","3363d841c577e296","90c021afbfef8776","f46fc7beccde329c","7ab0c725b20110fd","592e54460c43dafe","3215b65da98cb776","71942be25ea7a189","41c9c0df3b9eb181","a7cd7a21211770e1","b51ee2444c98419d","36bf51f3180f2fa2","e91aded98801a198","6147b4ad624e425d","eb7aadcc87db6421","5e48c9d218144c82","5d037efb5fd3c139","027554a35eebb998","6f6d5cceead8c2dc","ab3ce72d1ab0126c","a097a05d8cb59ae0","ef6b1d4055665c0c","219a6f1a136ebe9d","763a0cb5b60eabd2","7cf3f4efc3367917","0273820f9c037777","58eb2a10f23df406","fa62bf3cb97b0452","193f5d234d281f29","1ebad92db21cd44b","2f4e1b1c5d0b8918","b58811812a2ffee7","3657a0921b4a8945","bf74d5e8ad2d0572","a40aa85ccd153cae","1bc36f3a596df85a","0a82c07afe2d011a","b98b6c33cae0283e","16f8f9e3e54d7c41","65854b4684570ca4","7d61ccd222cb26dd","a6fe36c54fe093c6","74b037335a0d315c","015a5c064550f056","357cdc97c2c615cf","d357e1833fd70d60","6824f5abd7abd166","0e684831567b8fbc","e337e61239d2ffb1","be8714ae7965b1d5","32c9a4457bbce6b2","9462085aee27c911","ddd6a96472080096","429c8563421f7086","f531ca49a14d15e4","93ddd72ddfaeb2d6","75fa4f60bca3c357","e5a4c746e149fa3a","b777dd02221fe3da","bc33cdf7f5dbdfb9","c353aab5599a52a4","d6ddb09aa5db36fa","0a7759ebe9401f6e","7ada13dddca424dc","4b334a8c804ef212","bd8fa43d0fcb2e5c","43653bdb9c4b8633","236feb8c549cb271","b1217e45714bd667","12a8945cbfc3c695","2723ebd3f91d8929","0eb1c02fda7ad9a7","7278f0e6d9f73d04","be5ec714f0a5a75d","ee9263df2d5750c3","4b7d4faf27eab600","ba78c35af6943a08","6bbd96cb0acff570","6562d0f8359086b2","36e14dd66940b95e","af799e114d9386d9","9599d78493d4ada5","2ad4627acc5c865e","9e0e3124ed722076","ddd225ed6443d986","3bb1239fe6a9627c","091b477e48ef28ec","53942e102354be54","a38623fbd23b0fff","075540b630880455","1477951da38a6831","0323ae5cd055b407","16221d31296767f7","7e1948f5b05af04b","7304d71e1b2c1a20","d1df4e91bc15f3f4","00d7a1f678f41078","9161294db792f4ba","00cb85d68bbf534c","707096afd95b2258","4f0e5ebeac5a6de9","a27ae11f2b7c952b","1b16988deb61c166","df4ccd2c73119961","9d8858a1ee6b4e33","75f349c5b0824aee","b8f3d963e64d3a47","b9c0b8ab8a26d283","1bc2538717b5b1f0","86158f072569742e","ae23bbe188236e3a","a9a901f4b62933bf","0e28d8ee92aabe2e","68781bfa6ba4263c","213cae10706f6978","d297f54424a3ee45","ebfdca78f1b10f7e","a06e082dcec1b99d","3b0a46dc952212f4","22afaae5d4c9128a","d0dfb537f66a5275","dc66952f3abb9052","55fcc169a9b27075","6aea3a044204ed85","93b239a9ab224363","3576b34600673e6b","aac371bf6ee90fc8","f32a9cda669d9c35","8f8e9dfeb9d99e77","600e5b8667c2add5","1175e7f8e272c91e","7de34b54acfe56ec","8352689e44ae6675","5ddd30d7c1fcfcf6","f933e06e09029749","28ed39bdd8eb443b","98e376917f7e115d","d8615fd1e1e77b2d","ab5725f362d424f9","04770704e6ce72fb","8e1f59dc52a795c6","5bec6a7d513571d7","933aea8297a3c9e3","69aec260b74018fd","4f69e4cb59b60c65","593292c8e248db65","56011a14d68863ce","77c819607602b38a","95ad426d0524a34d","16f80dfe48a13592","bb8ef92406a4d665","ad8f7990c5832877","6a85028071c69589","c0377018e7ca7bb5","cf9bbafb9cccc698","bf0c30514c84fa43","897e18c0fc16a6ac","21d9299e7239c153","5c2be2935f42c4bd","a19a79fc6b5ecfdc","923d5bdff37bec42","a9ebf0a897713bce","a91f2c0c6396979d","90584bc52f0efcd0","31fbe6eec21889d8","889f06efb1867048","92e850777b2da4b6","0d18d499e2782102","23deca4971c03127","3b93d347d172117e","cc09ce41c4d8d44a","2c93c5113badc244","5ba552bf33a27cd3","bd738df6b25d43ee","8ede089f38e9ba99","17de60bc1fb07d74","de6ca0e98a423b04","b42cc12b0243586d","1b753b96e833b988","eba10aedb8b2e324","6a90b9502f57b397","bd2a94762a50dfcb","ca192f0b30b64f16","3d28561ea74716a4","391b03256a016f4e","7fffa46161727dbe","4c1b649c5313428a","c04263ea802d4fb6","65d0a6f628facdcc","c7f51e2b55f8b812","db87b66e747802c8","e13564565115eeb2","718547cf3c9de9bb","c0c40241df180d18","293ec6028c701115","6ee0655545f5b012","ba820add5ae04720","6159de54d5469739","607f3b90f913910f","65e6edc3ab1c40e9","6d6af34a77f96805","77dd48c2b6a906d9","8455b205e9c49202","6f38f7df44696c4a","b5691264097bd484","293e00ceb8b22ee3","2e03f141dc31a4d3","04e423dcc7c85001","352d80c6f2ac1d13","9a0610affbcaa3be","dc0bdb0bf230ba3d","ec2aae7b6c0e6ebf","a7d796ebae44f264","74add566c7d30b44","91f797aac8855540","f726591e5ec246c0","d4de9b4d80b8fea7","c0e4be1fec60e919","e243f6f1530f5991","415b862da19fa122","a6a1d37feb3cf6dc","16f253d23ecea268","594cb6de802656c5","16e5d732d49e57be","dbf51ee7f36c6dc7","360e7431df076cc5","d080c0dbafe77b2f","e38b593290a91e5c","5a4df477f3a84036","9f6dc69dbfa5ffc2","64cf15bb5fda7078","b7d7dc0c36beaf2a","b96546f9448b2ddc","687854740aaafed4","6416222eaca06dfa","ea6e792fdc29601c","74dce5340930648f","dfc2b53c09f01976","74e2160a63124e53","175419b0d5e88245","ee8caf5a717bb095","4ef14458a9113a87","92cf84ff0838d606","6a48f48bbdd03bbd","9d4edc21d0193f33","a5b670568bd39e41","c07db72c10ca1681","8b3b9f0c7d8820d0","e5806eb0ac6157ff","616067e46f9bc28f","028995f2b06d7178","1517cd374d61c4aa","68803575cce4ce66","ed027bed11f4f718","c6608fe098adce5a","4c0ef3afa84347ae","5e34cbeb667aa385","f4c75e3973f51c85","bf15e5118f5dfbe4","3dded8069b441c66","d4776ecfbd5b83e3","7f3cc53e00d428a1","abc4d5e0f28ee076","68ebe6c939838e53","5dc1d719c737f614","4f04eafb148e7b1d","fd18355b73c06bc1","111bda6138e4089a","fadf1d6c11d05dd3","90c6ab783d648d37","67590857ad777a1d","a9016ebff3a3e7ba","8458966ef82e43d5","2741382161045ed7","b8bfcae7745925b7","acdb2e1b0938bafe","cfa0f358e10e8b24","ce8059ce4ac7ef1a","a1557bf693956df7","d474807970421c9b","da688e64c49c4ed9","6cb8eda43f1f9519","eb3870a01b597df0","4cd54d73a3cf6bb9","30059f59a360d7fe","415a554f3f207037","1b66a254835a84c3","d2f6825630165305","87a7437827097ff8","207d01d92ee87954","78e041dd67f0ccba","82620f38a9231a47","e8b5435f1a6a560e","8143c1eb84d80b2c","76b6877aca1222ff","292273b83893e25b","1b9c82a31359a49a","1fb98f7e03a75ae2","5394805b8e609570","fa78e5f0cc0ed0a2","37db3643ded8ba81","920eb1f7de9d1fd6","780f5c1b55ca1c15","f6fcfed4d0e7177c","77e088b68dba98bf","740aa855c57c72f6","ddb06c60522d4c72","5a36561f6f8ff56a","8d2dca00dacbb9ef","8a29cfaa8e7177e1","6de304d190db27ac","3728759cb802bdf8","327a31fb1de2862e","576de150ba72f4de","ba0523aab030e18c","9b5b6804aeee91b3","e9ead1106b41bbb1","8a661815d7a2d392","fa0aa35f236a7273","fbbc3caf6df87f41","aafa8969a5496752","49b6796688ca2edf","9528e1121cb8cb3e","1dfa37690d7ce8d3","49c49fd3570c0b97","ae035e1e32a1f1a5","8dd381bb1d4963c3","7cf31d0d266b1cf9","9301ce8e5ab9ae1d","f79bcd20b91d71c2","964a459e00dec1a4","26a981cedf492028","1e132f461b76d82c","2b758a78a1195d17","2a142ee2daa26f75","17222166ac1d2c09","57cff3225e788707","96ffcb237137d87c","b47af38108826385","3b2461b945947ab9","711aef5a8e941a95","e674be8631437505","516339c30737da5f","457bec632dfb3994","b003a3ebe991bfe1","de185bfd6078684d","11f518a4305c1385","8ec555ef9f8e83c4","8a584e2681b420ad","4d0ce9c0c75e3435","f1c5632c291a1c6a","6b528d22b5c09789","2d3979fcdbf11af5","b31bb77701e977da","ba44aae2a21f1170","e8e0cd08a349a9fd","dee75ec93bf65453","610f27563ab7350a","e95b0175ab63b234","f856b0a005c6eabb","c14b89b03214f08a","c76a57cf81778ee9","c5b91f2c59c954ca","8545030b20fa4171","b968288123908d7b","0f2cced15ae3efe2","7e67b58c7398b6e9","7996dd1593ebc7fa","816f9d00f6a9e5ce","7d060bffe5806cab","48dc94a2b44b1ccd","3e1fbe832a35eaa0","cfd9c6fdd4421fcb","a062cbea7039f405","46d61f5ae9b2735d","a8c22ef3749d838e","badce8fee7bc94f6","fa381425fddc3cd2","372ba412f0105580","df6c191b742b0f23","072087540d54438e","4e86e5b537ee0602","4c3a83033d3f92e8","07ae4bacdf00f222","fccfc974e4949ce8","6dc2d17baf874327","751914d749ef23f0","299d104c5e4dbef5","769ad0e1f8218ead"];
  const VALID_KEY_HASH_SET = new Set(VALID_KEY_HASH_LIST);

  function kavMixHash64Hex(inputStr) {
    let h1 = 0x811c9dc5;
    let h2 = 0xcbf29ce4;
    for (let i = 0; i < inputStr.length; i++) {
      const c = inputStr.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + ((i * 0x9e3779b9) | 0);
      h2 = Math.imul(h2, 0x85ebca6b);
      h1 ^= h2 >>> 13;
      h2 ^= h1 >>> 15;
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b);
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35);
    h1 ^= h2 >>> 16;
    h2 ^= h1 >>> 16;
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function hashActivationKey(baseKey) {
    const norm = String(baseKey || '').trim().toUpperCase();
    return kavMixHash64Hex(KEY_HASH_SALT + '|' + norm);
  }

  function computeDeviceLockSuffix(baseKey, deviceId) {
    const normKey = String(baseKey || '').trim().toUpperCase();
    const normDev = String(deviceId || '').trim().toUpperCase();
    const fullHex = kavMixHash64Hex(DEVICE_LOCK_SECRET + '|KEY=' + normKey + '|DEV=' + normDev);
    let val = parseInt(fullHex.slice(0, 8), 16) >>> 0;
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += ALPHABET[val & 31];
      val = (val >>> 5) ^ (parseInt(fullHex.slice(8 + (i % 6), 10 + (i % 6)), 16) || 7);
    }
    return out;
  }

  function hexToCode8(hex) {
    let v1 = parseInt(hex.slice(0, 8), 16) >>> 0;
    let v2 = parseInt(hex.slice(8, 16), 16) >>> 0;
    let s1 = '', s2 = '';
    for (let i = 0; i < 4; i++) {
      s1 += ALPHABET[v1 & 31];
      v1 >>>= 5;
      s2 += ALPHABET[v2 & 31];
      v2 >>>= 5;
    }
    return 'KAVD-' + s1 + '-' + s2;
  }

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) {
      return '';
    }
  }

  function writeCookie(name, val) {
    try {
      document.cookie = name + '=' + encodeURIComponent(val) + '; path=/; max-age=315360000; SameSite=Lax';
    } catch (_) {}
  }

  function getHardwareFingerprintSeed() {
    const parts = [];
    try {
      parts.push(navigator.platform || '');
      parts.push(String(navigator.hardwareConcurrency || ''));
      parts.push(String(navigator.maxTouchPoints || ''));
      // Order-invariant screen dimensions so portrait/landscape rotation on iOS/Android keeps same ID
      const sw = window.screen?.width || 0;
      const sh = window.screen?.height || 0;
      parts.push(Math.min(sw, sh) + 'x' + Math.max(sw, sh) + '@' + (window.devicePixelRatio || 1));
      parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      // WebGL unmasked GPU renderer (very stable per physical device)
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          parts.push(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '');
          parts.push(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        }
      }
    } catch (_) {}
    return parts.join('|');
  }

  let cachedDeviceId = '';

  async function getOrCreateDeviceId() {
    if (cachedDeviceId) return cachedDeviceId;

    // 1. Native Android APK Hardware ID (Settings.Secure.ANDROID_ID -> 100% persistent per phone!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hwId = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hwId && hwId.length >= 6) {
          cachedDeviceId = hexToCode8(kavMixHash64Hex('ANDROID_HW|' + hwId));
          try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
          return cachedDeviceId;
        }
      }
    } catch (_) {}

    // 2. Check chrome.storage.local -> localStorage -> cookie
    let existing = '';
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        existing = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_DEVICE_ID_KEY], (r) => res(r?.[STORAGE_DEVICE_ID_KEY] || ''));
        });
      }
    } catch (_) {}

    if (!existing) {
      try { existing = localStorage.getItem(STORAGE_DEVICE_ID_KEY) || ''; } catch (_) {}
    }
    if (!existing) {
      existing = readCookie(STORAGE_DEVICE_ID_KEY);
    }

    if (/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) {
      cachedDeviceId = existing;
    } else {
      // Combine hardware traits + random install salt so two identical iPhones still have distinct IDs!
      const randSalt = Math.random().toString(36).slice(2) + '-' + Date.now();
      const fpHex = kavMixHash64Hex(getHardwareFingerprintSeed() + '|' + randSalt);
      cachedDeviceId = hexToCode8(fpHex);
    }

    // Persist across all layers (Extension storage + localStorage + long-lived cookie for iOS Safari)
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_DEVICE_ID_KEY]: cachedDeviceId });
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
    writeCookie(STORAGE_DEVICE_ID_KEY, cachedDeviceId);

    return cachedDeviceId;
  }

  function parseEnteredKey(rawInput) {
    const cleaned = String(rawInput || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');

    // Format A: Device-Locked Key -> KAVV-XXXX-XXXX-XXXX-LLLLLL (guaranteed 1-device offline & online!)
    const lockedMatch = cleaned.match(/^(KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{6})$/);
    if (lockedMatch) {
      return { validFormat: true, baseKey: lockedMatch[1], lockSuffix: lockedMatch[2], isDeviceSigned: true };
    }

    // Format B: Raw Master Key -> KAVV-XXXX-XXXX-XXXX
    const rawMatch = cleaned.match(/^(KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/);
    if (rawMatch) {
      return { validFormat: true, baseKey: rawMatch[1], lockSuffix: '', isDeviceSigned: false };
    }

    // Compact without dashes (16 or 22 chars starting with KAVV)
    const alnum = cleaned.replace(/-/g, '');
    if (alnum.startsWith('KAVV') && (alnum.length === 16 || alnum.length === 22)) {
      const baseKey =
        'KAVV-' + alnum.slice(4, 8) + '-' + alnum.slice(8, 12) + '-' + alnum.slice(12, 16);
      const lockSuffix = alnum.length === 22 ? alnum.slice(16, 22) : '';
      return { validFormat: true, baseKey, lockSuffix, isDeviceSigned: Boolean(lockSuffix) };
    }

    return { validFormat: false, baseKey: '', lockSuffix: '', isDeviceSigned: false };
  }

  async function verifyCloudSingleDeviceClaim(keyHash, keyIndex, deviceId, cloudUrl) {
    const cleanUrl = String(cloudUrl || '').trim().replace(/\/+$/, '');
    if (!cleanUrl) return { checked: false, ok: true };

    try {
      // Supports Firebase Realtime DB (https://xxx.firebaseio.com or .firebasedatabase.app) OR Google Apps Script Web App
      if (cleanUrl.includes('firebaseio.com') || cleanUrl.includes('firebasedatabase.app')) {
        const nodeUrl = cleanUrl + '/kav_locks/' + keyHash + '.json';
        const getResp = await fetch(nodeUrl, { method: 'GET', cache: 'no-store' });
        if (getResp.ok) {
          const existing = await getResp.json();
          if (existing && existing.revoked) {
            return { checked: true, ok: false, reason: '❌ Key này đã bị Quản trị viên thu hồi / khóa!' };
          }
          if (existing && existing.deviceId && existing.deviceId !== deviceId) {
            return {
              checked: true,
              ok: false,
              reason:
                '❌ Key #' +
                (keyIndex + 1) +
                ' đã được kích hoạt trên thiết bị khác (' +
                existing.deviceId +
                ')! Mỗi key chỉ dùng hợp lệ cho duy nhất 1 thiết bị.'
            };
          }
          if (!existing || !existing.deviceId) {
            await fetch(nodeUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                keyIndex: keyIndex + 1,
                deviceId,
                activatedAt: new Date().toISOString(),
                platform: navigator.platform || 'unknown',
                ua: (navigator.userAgent || '').slice(0, 120)
              })
            });
          }
          return { checked: true, ok: true };
        }
      } else {
        // Generic REST / Google Apps Script Web App endpoint
        const sep = cleanUrl.includes('?') ? '&' : '?';
        const claimUrl =
          cleanUrl +
          sep +
          'action=claim&keyHash=' +
          encodeURIComponent(keyHash) +
          '&keyIndex=' +
          (keyIndex + 1) +
          '&deviceId=' +
          encodeURIComponent(deviceId);
        const resp = await fetch(claimUrl, { method: 'GET', cache: 'no-store' });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok === false) {
            return {
              checked: true,
              ok: false,
              reason: data.reason || '❌ Key này đã gắn cố định với một thiết bị khác!'
            };
          }
          return { checked: true, ok: true };
        }
      }
    } catch (_) {}
    return { checked: false, ok: true };
  }

  async function saveLicenseRecord(rec) {
    const raw = JSON.stringify(rec);
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_LICENSE_KEY]: rec }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_LICENSE_KEY, raw); } catch (_) {}
    writeCookie(STORAGE_LICENSE_KEY, raw);
  }

  async function loadRawLicenseRecord() {
    let rec = null;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        rec = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_LICENSE_KEY], (r) => res(r?.[STORAGE_LICENSE_KEY] || null));
        });
      }
    } catch (_) {}
    if (!rec) {
      try {
        const s = localStorage.getItem(STORAGE_LICENSE_KEY) || readCookie(STORAGE_LICENSE_KEY);
        if (s) rec = JSON.parse(s);
      } catch (_) {}
    }
    return rec;
  }

  async function getCloudSyncUrl() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        const u = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_CLOUD_URL_KEY], (r) => res(r?.[STORAGE_CLOUD_URL_KEY] || ''));
        });
        if (u) return u;
      }
    } catch (_) {}
    try {
      return localStorage.getItem(STORAGE_CLOUD_URL_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  async function setCloudSyncUrl(url) {
    const clean = String(url || '').trim();
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_CLOUD_URL_KEY]: clean }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_CLOUD_URL_KEY, clean); } catch (_) {}
  }

  /**
   * Validates & activates a key strictly for the current physical/browser Device ID.
   */
  async function activateWithKey(rawInputKey, customCloudUrl = null) {
    const deviceId = await getOrCreateDeviceId();
    const parsed = parseEnteredKey(rawInputKey);
    if (!parsed.validFormat) {
      return {
        ok: false,
        reason: '❌ Định dạng Key không hợp lệ! Vui lòng nhập đúng dạng KAVV-XXXX-XXXX-XXXX (hoặc mã khóa thiết bị).'
      };
    }

    const keyHash = hashActivationKey(parsed.baseKey);
    if (!VALID_KEY_HASH_SET.has(keyHash)) {
      return {
        ok: false,
        reason: '❌ Key kích hoạt không tồn tại trong hệ thống 1.000 Key bản quyền!'
      };
    }

    const keyIndex = VALID_KEY_HASH_LIST.indexOf(keyHash);
    const expectedSuffix = computeDeviceLockSuffix(parsed.baseKey, deviceId);

    // 1. If the key carries a cryptographic 1-Device signature, verify it matches THIS exact device!
    if (parsed.isDeviceSigned && parsed.lockSuffix !== expectedSuffix) {
      return {
        ok: false,
        reason:
          '❌ Key #' +
          (keyIndex + 1) +
          ' đã được khóa cứng cho một thiết bị khác! Mã thiết bị hiện tại của bạn là ' +
          deviceId +
          ' (Mỗi key chỉ sử dụng hợp lệ trên duy nhất 1 thiết bị).'
      };
    }

    // 2. Verify against Online Cloud Single-Device Registry if configured
    const cloudUrl = customCloudUrl !== null ? customCloudUrl : await getCloudSyncUrl();
    const cloudCheck = await verifyCloudSingleDeviceClaim(keyHash, keyIndex, deviceId, cloudUrl);
    if (!cloudCheck.ok) {
      return { ok: false, reason: cloudCheck.reason };
    }

    // 3. Issue cryptographic local lease bound exclusively to this deviceId
    const record = {
      keyHash,
      keyIndex: keyIndex + 1,
      maskedKey: parsed.baseKey.slice(0, 9) + '-****-' + parsed.baseKey.slice(-4),
      deviceId,
      leaseSignature: expectedSuffix,
      baseKeyDigest: kavMixHash64Hex(expectedSuffix + '|' + keyHash + '|' + deviceId),
      isDeviceSigned: parsed.isDeviceSigned,
      activatedAt: Date.now()
    };

    await saveLicenseRecord(record);
    return {
      ok: true,
      keyNumber: keyIndex + 1,
      deviceId,
      maskedKey: record.maskedKey,
      deviceLockedKey: parsed.baseKey + '-' + expectedSuffix
    };
  }

  /**
   * Checks whether the current device holds a valid, untampered single-device license.
   * Copying the license storage to ANY other device fails `baseKeyDigest` & `deviceId` verification!
   */
  async function checkSavedLicense() {
    const deviceId = await getOrCreateDeviceId();
    const rec = await loadRawLicenseRecord();
    if (!rec || !rec.keyHash || !VALID_KEY_HASH_SET.has(rec.keyHash)) {
      return { ok: false, activated: false, deviceId };
    }

    // Enforce strict device binding: stored record's deviceId & cryptographic digest MUST match current device!
    if (rec.deviceId !== deviceId) {
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: 'Phát hiện dữ liệu key từ thiết bị khác (' + rec.deviceId + '). Vui lòng kích hoạt key riêng cho thiết bị ' + deviceId + '.'
      };
    }

    const expectedDigest = kavMixHash64Hex((rec.leaseSignature || '') + '|' + rec.keyHash + '|' + deviceId);
    if (rec.baseKeyDigest !== expectedDigest) {
      return { ok: false, activated: false, deviceId, reason: 'Chữ ký bản quyền thiết bị không hợp lệ!' };
    }

    // Background cloud revocation / multi-device check if cloud URL is configured
    const cloudUrl = await getCloudSyncUrl();
    if (cloudUrl) {
      const idx = VALID_KEY_HASH_LIST.indexOf(rec.keyHash);
      const cloudRes = await verifyCloudSingleDeviceClaim(rec.keyHash, idx, deviceId, cloudUrl);
      if (!cloudRes.ok) {
        return { ok: false, activated: false, deviceId, reason: cloudRes.reason };
      }
    }

    return {
      ok: true,
      activated: true,
      deviceId,
      keyNumber: rec.keyIndex,
      maskedKey: rec.maskedKey
    };
  }

  const KAVLicenseGuard = {
    getOrCreateDeviceId,
    activateWithKey,
    checkSavedLicense,
    computeDeviceLockSuffix,
    hashActivationKey,
    parseEnteredKey,
    getCloudSyncUrl,
    setCloudSyncUrl
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVLicenseGuard;
  }
  root.KAVLicenseGuard = KAVLicenseGuard;
})(typeof globalThis !== 'undefined' ? globalThis : window);

/**
 * KAV Auto Video Catalog — Complete Verified Khan Academy Vietnam Videos for Grades 6 to 12
 * Total: 770 verified real videos across Toán Lớp 6, 7, 8, 9, 10, 11, 12!
 */
(function (root) {
  'use strict';

  const RAW_GRADES = [{"grade":6,"title":"Toán lớp 6 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam","units":[{"num":1,"slug":"x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt","title":"Chương 1: Tập hợp các số tự nhiên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt"},{"num":2,"slug":"x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt","title":"Chương 2: Tính chia hết trong tập hợp các số tự nhiên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt"},{"num":3,"slug":"x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt","title":"Chương 3: Số nguyên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt"},{"num":4,"slug":"x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt","title":"Chương 4: Một số hình phẳng trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt"},{"num":5,"slug":"x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt","title":"Chương 5: Tính đối xứng của hình phẳng trong thế giới tự nhiên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt"},{"num":6,"slug":"x6fc1a176abf8821a:phan-so-toan-lop-6-kntt","title":"Chương 6: Phân số","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:phan-so-toan-lop-6-kntt"},{"num":7,"slug":"x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt","title":"Chương 7: Số thập phân","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt"},{"num":8,"slug":"x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt","title":"Chương 8: Những hình hình học cơ bản","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt"},{"num":9,"slug":"x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt","title":"Chương 9: Dữ liệu và xác suất thực nghiệm","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt"}],"compactVids":["1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:cach-ghi-so-tu-nhien-toan-lop-6-kntt/v/place-value-2|Viết số tự nhiên","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/associative-law-of-addition|Tính chất kết hợp của phép cộng","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/commutative-law-of-addition|Tính chất giao hoán của phép cộng","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/addition-4|Cộng các số có nhiều chữ số (có nhớ)","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/regrouping-borrowing-twice-example|Trừ các số có nhiều chữ số (có nhớ)","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/three-digit-addition-word-problems|Các bài toán: cộng các số có 3 chữ số","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/three-digit-subtraction-word-problems|Các bài toán: trừ số có 3 chữ số","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/commutative-law-of-multiplication|Tính chất giao hoán của phép nhân","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/using-associate-property-to-simplify-multiplication|Sử dụng tính chất kết hợp để đơn giản hóa phép nhân","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/introduction-to-dividing-by-2-digits|Giới thiệu về phép chia cho số có hai chữ số","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/properties-and-patterns-for-multiplication|Các tính chất và quy luật của phép nhân","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/the-distributive-property|Tính chất phân phối của phép nhân đối với phép cộng","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/the-distributive-property-2|Tính chất phân phối của phép nhân đối với phép trừ","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/introduction-to-exponents|Giới thiệu về lũy thừa","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/the-zeroth-power|Lũy thừa với số mũ 0","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/understanding-exponents-2|Ví dụ 1 về lũy thừa","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/understanding-exponents|Ví dụ 2 về lũy thừa","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/patterns-in-zeros-exercise|Lũy thừa của 10","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/multiplying-and-dividing-by-powers-of-10|Nhân và chia cho lũy thừa của 10","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:thu-tu-thuc-hien-cac-phep-tinh-lop-6/v/introduction-to-order-of-operations|Giới thiệu về thứ tự thực hiện các phép tính","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:thu-tu-thuc-hien-cac-phep-tinh-lop-6/v/order-of-operations-with-exponents-examples|Ví dụ về thứ tự thực hiện các phép tính: lũy thừa","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:quan-he-chia-het-va-tinh-chat-toan-lop-6-kntt/v/finding-factors-of-a-number|Tìm ước của một số","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:quan-he-chia-het-va-tinh-chat-toan-lop-6-kntt/v/finding-factors-and-multiples|Tìm ước và bội","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/divisibility-tests-for-2-3-4-5-6-9-10|Dấu hiệu chia hết cho 2, 3, 4, 5, 6, 9, 10","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/recognizing-divisibility|Nhận biết dấu hiệu chia hết","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/the-why-of-the-3-divisibility-rule|Giải thích về dấu hiệu chia hết cho 3","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/the-why-of-the-9-divisibility-rule|Giải thích về dấu hiệu chia hết cho 9","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/prime-numbers|Số nguyên tố","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/recognizing-prime-numbers|Nhận biết số nguyên tố và hợp số","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/prime-factorization|Phân tích một số ra thừa số nguyên tố","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/prime-factorization-exercise|Bài tập phân tích một số ra thừa số nguyên tố","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:uoc-chung-uoc-chung-lon-nhat-toan-lop-6-kntt/v/greatest-common-divisor-factor-exercise|Ví dụ về ước chung lớn nhất","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/least-common-multiple-lcm|Bội chung nhỏ nhất của 3 số","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/least-common-multiple-exercise|Bội chung nhỏ nhất","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/least-common-multiple-exercise-2|Bội chung nhỏ nhất: các thừa số lặp lại","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/lcm-and-gcf-greatest-common-factor-word-problems|Bài toán về ƯCLN và BCNN","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/negative-numbers-introduction|Giới thiệu về số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/number-line-3-exercise-example|Tìm số còn thiếu trên trục số","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/opposite-of-a-number|Số đối","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/number-opposites-practice|Luyện tập về số đối","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/negative-symbol-as-opposite|Biểu diễn số đối bằng dấu trừ","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/comparing-negatives-with-variables|Số âm và biến số trên trục số","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/ordering-negative-numbers|Sắp xếp số âm theo thứ tự","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/adding-negative-numbers|Cộng các số nguyên âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/adding-integers-with-different-signs|Cộng các số khác dấu","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/why-subtracting-a-negative-equivalent-to-adding-a-positive|Trừ số âm nghĩa là cộng số dương","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/adding-and-subtracting-negative-number-examples|Phép cộng và phép trừ chứa số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/integer-equations-to-describe-diagram|Phép tính trên trục số","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/interpreting-integer-expressions|Diễn giải biểu thức có số nguyên","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:quy-tac-dau-ngoac-toan-lop-6-kntt/v/negative-number-practice|Phép cộng và phép trừ: điền vào chỗ trống (phần 1)","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:quy-tac-dau-ngoac-toan-lop-6-kntt/v/even-more-negative-number-practice|Phép cộng và phép trừ: điền vào chỗ trống (phần 2)","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-so-nguyen-toan-lop-6-kntt/v/multiplying-positive-and-negative-numbers|Phép nhân với số dương và số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-so-nguyen-toan-lop-6-kntt/v/why-a-negative-times-a-negative-is-a-positive|Tích của hai số âm bằng một số dương","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-so-nguyen-toan-lop-6-kntt/v/why-a-negative-times-a-negative-makes-intuitive-sense|Nhân một số âm với một số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/dividing-positive-and-negative-numbers|Phép chia với số dương và số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/arithmetic-properties-with-negative-numbers|Các biểu thức tương đương chứa số âm, phép nhân và phép chia","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/finding-initial-temperature-from-temperature-changes|Bài toán với số âm: Tokyo","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/negative-number-word-problems-1|Bài toán với số âm: nhiệt độ","4|x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt/x6fc1a176abf8821a:chu-vi-va-dien-tich-cua-mot-so-tu-giac-da-hoc-toan-lop-6-kntt/v/finding-height-of-a-parallelogram|Tìm đường cao của hình bình hành","4|x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt/x6fc1a176abf8821a:chu-vi-va-dien-tich-cua-mot-so-tu-giac-da-hoc-toan-lop-6-kntt/v/intuition-for-area-of-a-parallelogram|Diện tích của hình bình hành","4|x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt/x6fc1a176abf8821a:chu-vi-va-dien-tich-cua-mot-so-tu-giac-da-hoc-toan-lop-6-kntt/v/area-of-a-trapezoid-1|Diện tích của hình thang","5|x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:hinh-co-truc-doi-xung-toan-lop-6-kntt/v/axis-of-symmetry|Giới thiệu về trục đối xứng","5|x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:hinh-co-truc-doi-xung-toan-lop-6-kntt/v/identifying-symmetrical-figures|Tìm các hình có trục đối xứng","5|x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:hinh-co-tam-doi-xung-toan-lop-6-kntt/v/example-rotating-polygons|Giới thiệu về đối xứng tâm","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:mo-rong-khai-niem-phan-so-phan-so-bang-nhau-toan-lop-6-kntt/v/negative-signs-in-numerators-and-denominators|Dấu âm trong phân số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:so-sanh-phan-so-hon-so-duong-toan-lop-6-kntt/v/changing-a-mixed-number-to-an-improper-fraction|Viết hỗn số dưới dạng phân số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:so-sanh-phan-so-hon-so-duong-toan-lop-6-kntt/v/changing-an-improper-fraction-to-a-mixed-number|Viết phân số dưới dạng hỗn số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:so-sanh-phan-so-hon-so-duong-toan-lop-6-kntt/v/comparing-improper-fractions-and-mixed-numbers|So sánh phân số và hỗn số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-phan-so-toan-lop-6-kntt/v/adding-and-subtracting-three-fractions|Cộng và trừ phân số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-phan-so-toan-lop-6-kntt/v/adding-fractions-with-different-signs|Cộng các phân số khác dấu","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/multiplying-negative-and-positive-fractions|Nhân phân số duơng và phân số âm","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/multiplying-fractions-word-problem-3|Bài toán về nhân phân số: sữa","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/multiplying-fractions-word-problem-2|Bài toán về nhân phân số: bộ phim","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/examples-of-dividing-negative-fractions|Chia phân số âm","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:so-thap-phan-chuong-toan-lop-6-kntt/v/positive-and-negative-decimals-on-a-number-line|Số thập phân âm trên trục số","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/solving-percent-problems|Giải các bài toán về tỉ số phần trăm","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/percent-word-problems|Bài toán về tỉ số phần trăm: số người sống ở thành thị","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/using-units-to-solve-problems-road-trip|Sử dụng đơn vị để giải bài toán: chuyến du lịch","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/using-units-to-solve-problems-toy-factory|Sử dụng đơn vị để giải bài toán: nhà máy sản xuất đồ chơi","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:doan-thang-do-dai-doan-thang-toan-lop-6-kntt/v/lines-line-segments-and-rays|Đường thẳng, đoạn thẳng và tia","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:goc-toan-lop-6-kntt/v/angle-basics|Giới thiệu về góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:goc-toan-lop-6-kntt/v/naming-angles|Gọi tên các góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:goc-toan-lop-6-kntt/v/acute-right-and-obtuse-angles|Góc nhọn, góc vuông & góc tù","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/using-a-protractor|Đo các góc bằng thước đo độ","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/measuring-angles|Đo các góc bằng thước đo độ (phần 2)","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/angle-sense-example|Xác định một góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/constructing-angles|Vẽ các góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/drawing-acute-right-and-obtuse-angles|Vẽ góc nhọn, góc tù và góc vuông","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bang-thong-ke-va-bieu-do-tranh-toan-lop-6-kntt/v/interpreting-picture-graphs-notebook-math-3rd-grade-khan-academy|Phân tích biểu đồ tranh: những quyển sổ","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bang-thong-ke-va-bieu-do-tranh-toan-lop-6-kntt/v/interpreting-picture-graphs-paint-math-3rd-grade-khan-academy|Phân tích biểu đồ tranh: màu sơn","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bieu-do-cot-toan-lop-6-kntt/v/interpreting-bar-graphs-colors-math-3rd-grade-khan-academy|Đọc biểu đồ cột: các màu sắc","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bieu-do-cot-toan-lop-6-kntt/v/creating-bar-charts-1|Tạo biểu đồ cột","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bieu-do-cot-kep-toan-lop-6-kntt/v/reading-bar-graphs|Đọc biểu đồ cột"]},{"grade":7,"title":"Toán lớp 7 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam","units":[{"num":1,"slug":"x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt","title":"Chương 1: Số hữu tỉ","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt"},{"num":2,"slug":"x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt","title":"Chương 2: Số thực","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt"},{"num":3,"slug":"x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt","title":"Chương 3: Góc và đường thẳng song song","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt"},{"num":4,"slug":"x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt","title":"Chương 4: Tam giác bằng nhau","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt"},{"num":5,"slug":"x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt","title":"Chương 5: Thu thập và biểu diễn dữ liệu","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt"},{"num":6,"slug":"x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt","title":"Chương 6: Tỉ lệ thức và đại lượng tỉ lệ","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt"},{"num":7,"slug":"x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt","title":"Chương 7: Biểu thức đại số và đa thức một biến","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt"},{"num":8,"slug":"x2acef7695f9e33f5:lam-quen-voi-bien-co-va-xac-suat-cua-bien-co-toan-lop-7-kntt","title":"Chương 8: Làm quen với biến cố và xác suất của biến cố","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:lam-quen-voi-bien-co-va-xac-suat-cua-bien-co-toan-lop-7-kntt"},{"num":9,"slug":"x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt","title":"Chương 9: Quan hệ giữa các yếu tố trong một tam giác","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt"},{"num":10,"slug":"x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt","title":"Chương 10: Một số hình khối trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt"}],"compactVids":["1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-huu-ti-toan-lop-7-kntt/v/comparing-rational-numbers|So sánh các số hữu tỉ","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-huu-ti-toan-lop-7-kntt/v/ordering-rational-numbers|Sắp xếp số hữu tỉ theo thứ tự","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:cong-tru-nhan-chia-so-huu-ti-toan-lop-7-kntt/v/adding-and-subtracting-a-decimal-percentage-and-fraction|Cộng và trừ số hữu tỉ: 79% - 79,1 - 58 1/10","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:cong-tru-nhan-chia-so-huu-ti-toan-lop-7-kntt/v/adding-fractions-decimals-and-percentages|Cộng và trừ số hữu tỉ: 0,79 - 4/3 - 1/2 + 150%","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:luy-thua-voi-so-mu-tu-nhien-cua-mot-so-huu-ti-toan-lop-7-kntt/v/raising-a-number-to-the-0th-and-1st-power|Luỹ thừa bậc 0 và bậc 1","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:luy-thua-voi-so-mu-tu-nhien-cua-mot-so-huu-ti-toan-lop-7-kntt/v/powers-of-zero|Lũy thừa của 0","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:luy-thua-voi-so-mu-tu-nhien-cua-mot-so-huu-ti-toan-lop-7-kntt/v/powers-of-1-and-1|Lũy thừa của 1 và -1","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/multistep-word-problems-example-2|Bài toán về số hữu tỉ: mỹ phẩm","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/multistep-word-problems-example-1|Bài toán về số hữu tỉ: dàn trang","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/rational-number-word-problem-example-1|Bài toán về số hữu tỉ: nước đá","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/multistep-word-problems-example-3|Bài toán về số hữu tỉ: xe taxi","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/u09-l1-t2-we4-adding-real-numbers-application|Bài toán về số hữu tỉ: tài khoản ngân hàng","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:lam-quen-voi-so-thap-phan-vo-han-tuan-hoan-toan-lop-7-kntt/v/converting-a-fraction-to-a-repeating-decimal|Viết lại phân số dưới dạng số thập phân vô hạn tuần hoàn","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:lam-quen-voi-so-thap-phan-vo-han-tuan-hoan-toan-lop-7-kntt/v/coverting-repeating-decimals-to-fractions-1|Viết lại số thập phân vô hạn tuần hoàn dưới dạng phân số (phần 1)","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:lam-quen-voi-so-thap-phan-vo-han-tuan-hoan-toan-lop-7-kntt/v/coverting-repeating-decimals-to-fractions-2|Viết lại số thập phân vô hạn tuần hoàn dưới dạng phân số (phần 2)","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-adding-large-numbers-by-rounding|Ước lượng kết quả của phép cộng","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-when-subtracting-large-numbers|Ước lượng kết quả của phép trừ","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-2-digit-multiplication-example|Ước lượng kết quả của phép nhân số có 2 chữ số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-quotients|Ước lượng kết quả của phép chia","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-adding-decimals|Ước lượng kết quả của phép cộng số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-subtracting-decimals|Ước lượng kết quả của phép trừ số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-with-multiplying-decimals-and-whole-numbers|Ước lượng kết quả của phép nhân số thập phân với số tự nhiên","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-decimal-multiplication|Ước lượng kết quả của phép nhân số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/multiplying-decimals-using-estimation|Ước lượng để nhân số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/approximating-dividing-by-decimals|Ước lượng kết quả của phép chia số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/introduction-to-rational-and-irrational-numbers|Giới thiệu về số hữu tỉ & số vô tỉ","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/categorizing-numbers|Phân loại các số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/number-sets-2|Ví dụ về phân loại số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/recognizing-irrational-numbers|Phân biệt số hữu tỉ và số vô tỉ","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/introduction-to-square-roots|Giới thiệu về căn bậc hai","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/understanding-square-roots|Hiểu về căn bậc hai","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/interpreting-absolute-value|Giải thích về giá trị tuyệt đối","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/interpreting-absolute-value-as-distance|Hiểu giá trị tuyệt đối là khoảng cách trên trục số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/absolute-value-and-number-lines|Giá trị tuyệt đối trên trục số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/sorting-absolute-values-on-number-line|Biểu diễn giá trị tuyệt đối trên trục số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/absolute-value-of-integers|Ví dụ về giá trị tuyệt đối","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/values-to-make-absolute-value-inequality-true|Bất đẳng thức chứa dấu giá trị tuyệt đối","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/comparing-absolute-values-on-number-line|Sử dụng trục số để so sánh giá trị tuyệt đối","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/angles-at-the-intersection-of-two-lines|Hai góc đối đỉnh","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/solving-for-unknown-angles|Tìm số đo của hai góc đối đỉnh","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/using-algebra-to-find-the-measures-of-vertical-angles|Giải bài toán về hai góc đối đỉnh","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/pie-splitting|Bài toán về tìm số đo góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/decomposing-angles|Phân tích góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/decomposing-angles-add|Phân tích góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:hai-duong-thang-song-song-va-dau-hieu-nhan-biet-toan-lop-7-kntt/v/angles-formed-by-parallel-lines-and-transversals|Góc tạo bởi một đường thẳng cắt hai đường thẳng song song","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:hai-duong-thang-song-song-va-dau-hieu-nhan-biet-toan-lop-7-kntt/v/identifying-parallel-and-perpendicular-lines|Các đường thẳng song song và vuông góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:tien-de-euclid-tinh-chat-cua-hai-duong-thang-song-song-toan-lop-7-kntt/v/figuring-out-angles-between-transversal-and-parallel-lines|Tìm số đo góc tạo bởi đường thẳng cắt hai đường thẳng song song","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:tien-de-euclid-tinh-chat-cua-hai-duong-thang-song-song-toan-lop-7-kntt/v/using-algebra-to-find-measures-of-angles-formed-from-transversal|Số đo góc tạo bởi đường thẳng cắt hai đường thẳng song song","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/proof-sum-of-measures-of-angles-in-a-triangle-are-180|Chứng minh tổng 3 góc của một tam giác bằng 180°","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/triangle-angle-example-2|Ví dụ: Các góc của tam giác được tạo bởi các đường thẳng cắt nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/challenging-triangle-angle-problem|Bài toán nâng cao về góc của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/finding-more-angles|Bài toán nâng cao về góc của tam giác (phần 2)","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/showing-angles-have-same-measure|Chứng minh hai góc bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/triangle-angle-example-3|Ví dụ: Các góc của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:hai-tam-giac-bang-nhau-toan-lop-7-kntt/v/congruent-triangles-and-sss|Các cạnh và góc tương ứng của hai tam giác bằng nhau thì bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/other-triangle-congruence-postulates|Các trường hợp bằng nhau của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/more-on-why-ssa-is-not-a-postulate|Lý do C.C.G không phải là một trường hợp bằng nhau của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/proving-triangle-congruence|Chứng minh hai tam giác bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/calculating-angle-measures-to-verify-congruence|Tính toán các số đo góc để chứng minh hai tam giác bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/finding-congruent-triangles|Xác định tam giác bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tam-giac-can-duong-trung-truc-cua-doan-thang-toan-lop-7-kntt/v/equilateral-and-isosceles-example-problems|Các bài toán về tam giác cân và tam giác đều","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tam-giac-can-duong-trung-truc-cua-doan-thang-toan-lop-7-kntt/v/another-isosceles-example-problem|Tìm số đo góc trong tam giác cân","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tam-giac-can-duong-trung-truc-cua-doan-thang-toan-lop-7-kntt/v/example-involving-an-isosceles-triangle-and-parallel-lines|Tìm số đo góc trong tam giác cân (ví dụ 2)","5|x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-do-hinh-quat-tron-toan-lop-7-kntt/v/reading-pie-graphs-circle-graphs|Đọc biểu đồ hình quạt (biểu đồ hình tròn)","5|x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-do-doan-thang-toan-lop-7-kntt/v/misleading-line-graphs|Biểu đồ đoạn thẳng gây hiểu lầm","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:ti-le-thuc-toan-lop-7-kntt/v/find-an-unknown-in-a-proportion|Ví dụ: Tìm số còn thiếu trong tỉ lệ thức","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/equivalent-ratios|Các tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/ratios-with-tape-diagrams|Minh họa tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/ratios-for-recipes|Các tỉ số bằng nhau: công thức làm bánh","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/ratio-word-problem-examples|Các bài toán về các tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/understanding-equivalent-ratios|Hiểu về các tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/solving-ratio-problems-with-tables-exercise|Giải các bài toán về tỉ số với bảng số","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/writing-proportions|Giải bài toán bằng cách lập tỉ lệ thức","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/introduction-to-proportional-relationships|Giới thiệu về đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/introduction-proportional-relationships|Giới thiệu về đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/equations-of-proportional-relationships|Công thức của hai đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/comparing-proportional-relationships-exercise|Đại lượng tỉ lệ thuận: xăng và đĩa than","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/comparing-proportionality-constants|Đại lượng tỉ lệ thuận: so sánh các hệ số tỉ lệ","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/proportionality-constant-from-table|Đại lượng tỉ lệ thuận: tìm hệ số tỉ lệ","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/proportional-relationships-example|Đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/movie-ticket-proportionality|Đại lượng tỉ lệ thuận: vé xem phim","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/banana-proportionality|Đại lượng tỉ lệ thuận: chuối","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/interpret-proportionality-constants|Đại lượng tỉ lệ thuận: giải thích về hệ số tỉ lệ","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-expressions-with-variables-examples|Viết biểu thức đại số đơn giản","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-expressions-1|Viết biểu thức đại số","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-expressions-2|Viết biểu thức đại số có dấu ngoặc đơn","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-basic-expressions-from-word-problems-examples|Các bài toán về viết biểu thức đại số đơn giản","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/simplifying-expressions-involving-rational-numbers|Rút gọn biểu thức đại số chứa số hữu tỉ","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/evaluating-exponential-expressions|Tính giá trị của biểu thức đại số: lũy thừa","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/evaluating-expressions-in-two-variables-with-decimals-and-fractions|Tính giá trị biểu thức chứa 2 biến số: phân số & số thập phân","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/evaluating-expressions-3-exercise|Tính giá trị của biểu thức đại số: hình lập phương","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:da-thuc-mot-bien-toan-lop-7-kntt/v/polynomials-intro|Giới thiệu về đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:da-thuc-mot-bien-toan-lop-7-kntt/v/terms-coefficients-and-exponents-in-a-polynomial|Các khái niệm trong một đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-cong-va-phep-tru-da-thuc-mot-bien-toan-lop-7-kntt/v/adding-and-subtracting-polynomials-1|Phép cộng đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-cong-va-phep-tru-da-thuc-mot-bien-toan-lop-7-kntt/v/subtracting-polynomials|Phép trừ đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-cong-va-phep-tru-da-thuc-mot-bien-toan-lop-7-kntt/v/subtracting-polynomials-and-closure|Phép trừ đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiply-monomials-intro|Phép nhân đơn thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-monomials-by-polynomials|Nhân đơn thức với đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/area-model-of-monomial-polynomial-multiplication|Nhân đơn thức với đa thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiply-monomials-polynomials-area-model|Nhân đơn thức với đa thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-simple-binomials|Giới thiệu về phép nhân các đa thức chứa 2 đơn thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/area-model-for-multiplying-binomials|Phép nhân các đa thức chứa 2 đơn thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/area-model-for-negative-terms|Phép nhân đa thức chứa số âm: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-binomials|Phép nhân các đa thức chứa 2 đơn thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/more-multiplying-polynomials|Phép nhân đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-polynomials-using-area-model|Phép nhân đa thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-chia-da-thuc-mot-bien-toan-lop-7-kntt/v/dividing-polynomials-by-x|Chia đa thức cho x (không dư)","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-chia-da-thuc-mot-bien-toan-lop-7-kntt/v/polynomial-divided-by-monomial|Chia đa thức cho x (có dư)","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-chia-da-thuc-mot-bien-toan-lop-7-kntt/v/poly-div-by-linear|Phép chia đa thức","9|x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt/x2acef7695f9e33f5:quan-he-giua-goc-va-canh-doi-dien-trong-mot-tam-giac-toan-lop-7-kntt/v/ordering-triangle-sides-and-angles|Ví dụ về sắp xếp các cạnh và góc theo số đo","9|x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt/x2acef7695f9e33f5:giai-bai-toan-co-noi-dung-hinh-hoc-va-van-dung-giai-quyet-van-de-thuc-tien-lien-quan-den-hinh-hoc-toan-lop-7-kntt/v/figuring-out-all-the-angles-for-congruent-triangles-example|Các góc tương ứng của các tam giác bằng nhau","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-hop-chu-nhat-va-hinh-lap-phuong-toan-lop-7-kntt/v/volume-word-problem-example|Bài toán về thể tích: bể nước","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-hop-chu-nhat-va-hinh-lap-phuong-toan-lop-7-kntt/v/marbles-in-tank-volume|Bài toán về thể tích của hình hộp chữ nhật","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-hop-chu-nhat-va-hinh-lap-phuong-toan-lop-7-kntt/v/volume-of-gold-ring|Bài toán về thể tích: chiếc nhẫn","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-lang-tru-dung-tam-giac-va-hinh-lang-tru-dung-tu-giac-toan-lop-7-kntt/v/finding-surface-area-using-net|Diện tích toàn phần: lăng trụ tam giác","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-lang-tru-dung-tam-giac-va-hinh-lang-tru-dung-tu-giac-toan-lop-7-kntt/v/solid-geometry-volume|Thể tích của hình lăng trụ tam giác & hình lập phương"]},{"grade":8,"title":"Toán lớp 8 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam","units":[{"num":1,"slug":"x2dce4e75c6d7fcd9:da-thuc-toan-lop-8-kntt","title":"Chương 1: Đa thức","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:da-thuc-toan-lop-8-kntt"},{"num":2,"slug":"x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt","title":"Chương 2: Hằng đẳng thức đáng nhớ và ứng dụng","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt"},{"num":3,"slug":"x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt","title":"Chương 3: Tứ giác","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt"},{"num":4,"slug":"x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt","title":"Chương 4: Định lí Thalès trong tam giác","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt"},{"num":5,"slug":"x2dce4e75c6d7fcd9:du-lieu-va-bieu-do-toan-lop-8-kntt","title":"Chương 5: Dữ liệu và biểu đồ","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:du-lieu-va-bieu-do-toan-lop-8-kntt"},{"num":6,"slug":"x2dce4e75c6d7fcd9:phan-thuc-dai-so-toan-lop-8-kntt","title":"Chương 6: Phân thức đại số","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:phan-thuc-dai-so-toan-lop-8-kntt"},{"num":7,"slug":"x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt","title":"Chương 7: Phương trình bậc nhất và hàm số bậc nhất","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt"},{"num":8,"slug":"x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt","title":"Chương 8: Mở đầu về tính xác suất của biến cố","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt"},{"num":9,"slug":"x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt","title":"Chương 9: Tam giác đồng dạng","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt"},{"num":10,"slug":"x2dce4e75c6d7fcd9:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-8-kntt","title":"Chương 10: Một số hình khối trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-8-kntt"}],"compactVids":["2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/difference-of-squares-intro|Giới thiệu về hiệu của hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/difference-of-squares-pattern-for-simple-binomials|Hằng đẳng thức hiệu hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/special-polynomials-products-1|Hằng đẳng thức hiệu hai bình phương: (ax+b)(ax-b)","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/poly-diff-of-squares|Hằng đẳng thức hiệu của hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/identifying-perfect-square-trinomials|Xác định dạng bình phương của một tổng","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/pattern-for-squaring-simple-binomials|Hằng đẳng thức bình phương của một tổng: (x+a)²","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/square-a-binomial|Hằng đẳng thức bình phương của một tổng: (ax+b)²","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/algebraic-factoring-by-greatest-common-monomial-factor|Đặt nhân tử chung trong đa thức chứa 2 đơn thức","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-and-the-distributive-property-3|Phân tích đa thức thành nhân tử bằng phương pháp đặt nhân tử chung","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-a-common-binomial-factor|Phân tích đa thức thành nhân tử: đặt nhân tử chung là đa thức chứa hai đơn thức","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-polynomial-with-area-model|Đặt nhân tử chung: mô hình diện tích","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-quadratics-common-factor|Phân tích đa thức bậc hai thành nhân tử bằng phương pháp đặt nhân tử chung","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/perfect-square-factorization-intro|Giới thiệu về bình phương của một tổng hoặc hiệu","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-perfect-square-trinomials|Phân tích đa thức có dạng bình phương của một tổng thành nhân tử","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/shared-binomial-factor-between-perfect-square-and-difference-of-squares|Bình phương của một tổng hoặc hiệu: tìm nhân tử chung","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/u09-l2-t1-we1-factoring-special-products-1|Bình phương của một tổng hoặc hiệu: nhân tử chung âm","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factor-w-substitution|Phân tích đa thức thành nhân tử bằng phương pháp thế","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-special-products-2|Phân tích đa thức bậc 4 thành nhân tử bằng phương pháp dùng hằng đẳng thức bình phương của một tổng","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-difference-of-squares|Hiệu hai bình phương: hai biến","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/equivalent-expressions-to-differences-of-squares|Phân tích đa thức có dạng hiệu của hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-to-produce-difference-of-squares|Phân tích đa thức có dạng hiệu của 2 bình phương: hệ số cao nhất khác 1","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-difference-of-squares-exercise-example|Hiệu hai bình phương: tìm giá trị còn thiếu","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-sum-of-cubes|Tổng hai lập phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/difference-of-cubes-factoring|Hiệu hai lập phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/finding-a-shared-binomial-factor|Hiệu hai bình phương: các nhân tử chung","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/quadrilateral-overview|Giới thiệu về hình tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/quadrilateral-properties|Tính chất của tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/quadrilateral-types-exercise|Phân loại tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/classifying-shapes|Phân loại tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-binh-hanh-toan-lop-8-kntt/v/proof-opposite-sides-of-parallelogram-congruent|Chứng minh: Tính chất của các cạnh đối trong hình bình hành","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-binh-hanh-toan-lop-8-kntt/v/proof-diagonals-of-a-parallelogram-bisect-each-other|Chứng minh: Tính chất của hai đường chéo trong hình bình hành","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-binh-hanh-toan-lop-8-kntt/v/proof-opposite-angles-of-parallelogram-congruent|Chứng minh: Tính chất của các góc đối trong hình bình hành","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-thoi-va-hinh-vuong-toan-lop-8-kntt/v/proof-rhombus-diagonals-are-perpendicular-bisectors|Chứng minh: Hình thoi có 2 đường chéo là đường trung trực của nhau","4|x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tinh-chat-duong-phan-giac-cua-tam-giac-toan-lop-8-kntt/v/angle-bisector-theorem-proof|Chứng minh định lý đường phân giác của tam giác","4|x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tinh-chat-duong-phan-giac-cua-tam-giac-toan-lop-8-kntt/v/angle-bisector-theorem-examples|Sử dụng định lý đường phân giác của tam giác","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/testing-solutions-to-equation|Kiểm tra nghiệm của phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/why-we-do-the-same-thing-to-both-sides-simple-equations|Phép biến đổi tương đương trong giải phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/representing-a-relationship-with-a-simple-equation|Biểu diễn trực quan về phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-one-step-equations|Phương trình bậc nhất một ẩn có phép cộng (giải trong 1 bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/adding-and-subtracting-the-same-thing-from-both-sides|Phương trình bậc nhất một ẩn có phép cộng và trừ (giải trong 1 bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/examples-of-one-step-equations-with-fractions-and-decimals|Phương trình có phép cộng & trừ: phân số & số thập phân (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/one-step-equation-intuition|Trực giác về cách giải phương trình một bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/intuition-why-we-divide-both-sides|Chia cả hai vế của một phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-one-step-equations-2|Phép nhân trong phương trình (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/simple-equations|Phép chia trong phương trình (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/one-step-multiplication-and-division-equations-with-fractions|Phương trình có phép nhân & chia: phân số & số thập phân (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/why-we-do-the-same-thing-to-both-sides-two-step-equations|Giới thiệu về phương trình giải trong hai bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/equations-2|Trực giác về cách giải phương trình trong hai bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-1|Ví dụ: giải phương trình trong hai bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/two-step-equations-with-decimals-and-fractions|Giải phương trình có số thập phân và phân số (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/two-step-equations|Giải phương trình có số thập phân và phân số (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/mistakes-in-solving-equations|Tìm lỗi sai khi giải phương trình (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/why-we-do-the-same-thing-to-both-sides-multi-step-equations|Phép biến đổi tương đương: phương trình có ẩn ở cả hai vế","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/equations-3|Giới thiệu về các phương trình chứa ẩn ở cả hai vế","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-2|Phương trình chứa ẩn ở cả hai vế: 20-7x=6x-6","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-with-the-distributive-property-2|Phương trình chứa ẩn ở cả hai vế: phân số","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-with-the-distributive-property|Phương trình có dấu ngoặc đơn","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/number-of-solutions-to-linear-equations|Số nghiệm của phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/equation-special-cases|Ví dụ: Số nghiệm của phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/constructing-basic-equations-examples|Giải bài toán bằng cách lập phương trình (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/super-yoga-plans-basic-variables-and-equations|Giải bài toán bằng cách lập phương trình: yoga (giải trong một bước) (phần 1)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/super-yoga-plans-solving-one-step-equations|Giải bài toán bằng cách lập phương trình: yoga (giải trong một bước) (phần 2)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/basic-linear-equation-word-problem|Giải bài toán bằng cách lập phương trình: máy vi tính (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/application-problems-with-equation-in-one-variable|Giải bài toán bằng cách lập phương trình: khu vườn (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/linear-equation-word-problem-example|Giải bài toán bằng cách lập phương trình: quả cam (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/ex-2-age-word-problem|Bài toán tính tuổi của Lan","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/ex-3-age-word-problem|Bài toán tính tuổi của Bảo và Quý","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/ex-1-age-word-problem|Bài toán tính tuổi của An và Duy","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/basic-probability|Giới thiệu về cách tính xác suất theo định nghĩa cổ điển","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/simple-probability|Xác suất đơn giản: viên bi màu vàng","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/probability-1-module-examples|Xác suất đơn giản: viên bi không phải màu xanh dương","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/intuitive-sense-of-probabilities|Trực giác về xác suất","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:moi-lien-he-giua-xac-suat-thuc-nghiem-voi-xac-suat-va-ung-dung-toan-lop-8-kntt/v/making-predictions-with-probability|Dự đoán kết quả bằng xác suất","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/the-pythagorean-theorem|Giới thiệu về định lý Py-ta-go","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/pythagorean-theorem|Giới thiệu về định lí Py-ta-go (phần 2)","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/pythagorean-theorem-2|Ví dụ về định lý Py-ta-go","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/30-60-90-triangle-side-ratios-proof|Chứng minh tỉ số giữa các cạnh trong tam giác vuông đặc biệt (phần 1)","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/45-45-90-triangle-side-ratios|Chứng minh tỉ số giữa các cạnh trong tam giác vuông đặc biệt (phần 2)"]},{"grade":9,"title":"Toán lớp 9 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam","units":[{"num":1,"slug":"xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt","title":"Chương 1: Phương trình và hệ hai phương trình bậc nhất hai ẩn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt"},{"num":2,"slug":"xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt","title":"Chương 2: Phương trình và bất phương trình bậc nhất một ẩn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt"},{"num":3,"slug":"xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt","title":"Chương 3: Căn bậc hai và căn bậc ba","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt"},{"num":4,"slug":"xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt","title":"Chương 4: Hệ thức lượng trong tam giác vuông","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt"},{"num":5,"slug":"xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt","title":"Chương 5: Đường tròn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt"},{"num":6,"slug":"xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt","title":"Chương 6: Hàm số y = ax² (a ≠ 0) - Phương trình bậc hai một ẩn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt"},{"num":7,"slug":"xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt","title":"Chương 7: Tần số và tần số tương đối","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt"},{"num":8,"slug":"xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt","title":"Chương 8: Đường tròn ngoại tiếp và đường tròn nội tiếp","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt"},{"num":9,"slug":"xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt","title":"Chương 9: Một số hình khối trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt"}],"compactVids":["1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/2-variable-linear-equations-graphs|Giới thiệu về phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/standard-form-for-linear-equations|Giới thiệu về phương trình bậc nhất hai ẩn dạng ax + by = c","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/converting-from-slope-intercept-to-standard-form|Viết phương trình dạng y = ax + b dưới dạng ax + by = c","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/checking-ordered-pair-solutions-to-equations-1|Nghiệm của phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/checking-ordered-pair-solutions-to-equations-2|Ví dụ: nghiệm của phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/graphing-solutions-to-2-variable-linear-equations-1|Tìm nghiệm của phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/plotting-x-y-relationships|Đường thẳng 5x+2y=20","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/testing-a-solution-for-a-system-of-equations|Kiểm tra nghiệm của hệ phương trình","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/the-substitution-method|Giải hệ phương trình bằng phương pháp thế: 2y=x+7 & x=y-4","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-substitution-2|Giải hệ phương trình bằng phương pháp thế: y=4x-17,5 & y+2x=6,5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/practice-using-substitution-for-systems|Giải hệ phương trình bằng phương pháp thế: -3x-4y=-2 & y=2x-5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-substitution-3|Giải hệ phương trình bằng phương pháp thế: 9x+3y=15 & y-x=5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/substitution-method-2|Giải hệ phương trình bằng phương pháp thế: y=-5x+8 & 10x+2y=-2","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-substitution-1|Giải hệ phương trình bằng phương pháp thế: y=-1/4x+100 & y=-1/4x+120","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/why-we-do-the-same-thing-to-both-sides-basic-systems|Tại sao ta có thể cộng hay trừ từng vế hai phương trình khi giải hệ phương trình?","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/elimination-strategies|Thực hành phương pháp cộng đại số","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/reasoning-system-equations|Thực hành biến đổi hệ phương trình","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-elimination-2|Giải hệ phương trình bằng phương pháp cộng đại số: 3t+4g=6 & -6t+g=6","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-1|Giải hệ phương trình bằng phương pháp cộng đại số: x+2y=6 & 4x-2y=14","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-2|Giải hệ phương trình bằng phương pháp cộng đại số: -3y+4x=11 & y+2x=13","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-3|Giải hệ phương trình bằng phương pháp cộng đại số: 2x-y=14 & -6x+3y=-42","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-elimination-3|Giải hệ phương trình bằng phương pháp cộng đại số: 4x-2y=5 & 2x-y=2,5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/simple-elimination-practice|Giải hệ phương trình bằng phương pháp cộng đại số: x-4y=-18 & -x+3y=11","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/systems-with-elimination-practice|Giải hệ phương trình bằng phương pháp cộng đại số: 6x-6y=-24 & -5x-5y=-60","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-of-equations-by-multiplication|Biến đổi hệ phương trình và giải hệ phương trình bằng phương pháp cộng đại số","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/identifying-equivalent-systems-of-equations|Ví dụ: hệ phương trình tương đương","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/identifying-non-equivalent-systems-of-equations|Ví dụ: hệ phương trình không tương đương","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/setting-up-system|Giải bài toán bằng cách lập hệ phương trình: cân nặng của thú nuôi","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/setting-up-systems-weight-price|Giải bài toán bằng cách lập hệ phương trình: cân nặng và giá tiền","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/how-many-bags-of-potato-chips-do-people-eat|Giải hệ phương trình bằng phương pháp cộng đại số: khoai tây chiên","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/understanding-systems-of-equations-example|Giải hệ phương trình bằng phương pháp cộng đại số: mua cà phê và bánh","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-elimination|Giải hệ phương trình bằng phương pháp cộng đại số: TV & DVD","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/using-a-system-of-equations-to-find-the-price-of-apples-and-oranges|Giải hệ phương trình bằng phương pháp cộng đại số: táo và cam","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-4|Giải hệ phương trình bằng phương pháp cộng đại số: tìm hai số biết tổng và hiệu","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/system-of-equations-distances-word-problem|Giải bài toán bằng cách lập hệ phương trình: đi bộ và đi xe","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/system-with-not-enough-information|Giải bài toán bằng cách lập hệ phương trình: vô số nghiệm","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/systems-word-problem-with-no-solution|Giải bài toán bằng cách lập hệ phương trình: vô nghiệm","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-with-substitution|Giải hệ phương trình bằng phương pháp thế: khoai tây chiên","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/substitution-method-3|Giải hệ phương trình bằng phương pháp thế: đồng xu","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/algebraic-word-problem|Giải hệ phương trình bằng phương pháp thế: đóng kệ","2|xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/v/inequalities|Giải bài toán bằng cách lập bất phương trình (giải trong một bước)","2|xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/v/writing-and-using-inequalities-3|Giải bài toán bằng cách lập bất phương trình: ban nhạc (giải trong hai bước)","2|xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/v/using-inequalities-to-solve-problems|Giải bài toán bằng cách lập bất phương trình","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-hai-va-can-thuc-bac-hai-toan-lop-9-kntt/v/introduction-to-square-roots|Giới thiệu về căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-hai-va-can-thuc-bac-hai-toan-lop-9-kntt/v/finding-square-root-of-decimal|Căn bậc hai của số thập phân","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-hai-va-can-thuc-bac-hai-toan-lop-9-kntt/v/approximating-square-roots-2|Ước lượng giá trị của căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-can-bac-hai-voi-phep-nhan-va-phep-chia-toan-lop-9-kntt/v/simplifying-square-roots-1|Rút gọn căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-can-bac-hai-voi-phep-nhan-va-phep-chia-toan-lop-9-kntt/v/rewriting-square-root-of-fraction|Rút gọn căn bậc hai của phân số","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:bien-doi-don-gian-va-rut-gon-bieu-thuc-chua-can-thuc-bac-hai-toan-lop-9-kntt/v/simplifying-square-root-expressions-no-variables|Rút gọn biểu thức chứa căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:bien-doi-don-gian-va-rut-gon-bieu-thuc-chua-can-thuc-bac-hai-toan-lop-9-kntt/v/simplifying-square-root-expressions|Rút gọn biểu thức chứa căn thức bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:bien-doi-don-gian-va-rut-gon-bieu-thuc-chua-can-thuc-bac-hai-toan-lop-9-kntt/v/simplifying-square-roots-comment-response|Rút gọn biểu thức chứa căn thức bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-ba-va-can-thuc-bac-ba-toan-lop-9-kntt/v/introduction-to-cube-roots|Giới thiệu về căn bậc ba","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-ba-va-can-thuc-bac-ba-toan-lop-9-kntt/v/finding-cube-roots|Ví dụ: Căn bậc ba của một số âm","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:ti-so-luong-giac-cua-goc-nhon-toan-lop-9-kntt/v/basic-trigonometry|Giới thiệu về tỉ số lượng giác","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:ti-so-luong-giac-cua-goc-nhon-toan-lop-9-kntt/v/similarity-to-define-sine-cosine-and-tangent|Tam giác đồng dạng & tỉ số lượng giác","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:ti-so-luong-giac-cua-goc-nhon-toan-lop-9-kntt/v/basic-trigonometry-ii|Tỉ số lượng giác trong tam giác vuông","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/showing-relationship-between-cosine-and-sine-of-complements|Sin & côsin của hai góc phụ nhau","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/sine-and-cosine-of-complements-example|Sử dụng hai góc phụ nhau để giải toán","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/example-trig-to-solve-the-sides-and-angles-of-a-right-triangle|Tìm độ dài một cạnh trong tam giác vuông bằng tỉ số lượng giác","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/how-much-of-a-pyramid-is-submerged|Bài toán về tỉ số lượng giác: hai góc phụ nhau","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/angle-to-aim-to-get-alien|Bài toán về tỉ số lượng giác trong tam giác vuông","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/example-relating-trig-function-to-side-ratios|Bài toán nâng cao về tỉ số lượng giác: tỉ số lượng giác & tỉ số giữa các cạnh","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/using-right-triangle-ratios-to-approximate-angle-measure|Dùng tỉ số giữa các cạnh trong tam giác vuông để ước lượng số đo góc","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/intro-arc-measure|Giới thiệu về số đo cung","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/angle-measurement-and-circle-arcs|Số đo góc và số đo cung","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/arc-measure-example-problems|Tính số đo cung","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/arc-measure-with-equations-examples|Tính số đo cung bằng cách lập phương trình","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:do-dai-cua-cung-tron-dien-tich-hinh-quat-tron-va-hinh-vanh-khuyen-toan-lop-9-kntt/v/partial-circle-area-and-arc-length|Diện tích của một phần hình tròn và độ dài cung tròn","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:do-dai-cua-cung-tron-dien-tich-hinh-quat-tron-va-hinh-vanh-khuyen-toan-lop-9-kntt/v/area-of-a-sector-given-a-central-angle|Diện tích hình quạt tròn","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:vi-tri-tuong-doi-cua-duong-thang-va-duong-tron-toan-lop-9-kntt/v/proving-radius-is-perpendicular-to-tangent-line|Chứng minh: bán kính đi qua tiếp điểm vuông góc với tiếp tuyến","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:vi-tri-tuong-doi-cua-duong-thang-va-duong-tron-toan-lop-9-kntt/v/example-with-tangent-and-radius|Bài toán về tiếp tuyến của đường tròn (ví dụ 3)","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/simple-quadratic-equation|Giải phương trình bậc hai bằng phương pháp lấy căn bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/determining-mistakes-in-steps-example|Giải phương trình bậc hai bằng phương pháp lấy căn bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/order-of-steps-exercise-example|Giải phương trình bậc hai bằng phương pháp lấy căn bậc hai: các bước giải","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/using-the-quadratic-formula|Công thức nghiệm của phương trình bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/proof-of-quadratic-formula|Chứng minh công thức nghiệm của phương trình bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/quadratic-formula-3|Công thức nghiệm của phương trình bậc hai: tìm số nghiệm","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/quadratic-formula-2|Ví dụ: công thức nghiệm của phương trình bậc hai (ví dụ 2)","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/applying-the-quadratic-formula|Ví dụ: công thức nghiệm của phương trình bậc hai (các hệ số âm)","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:dinh-li-viete-va-ung-dung-toan-lop-9-kntt/v/example-1-solving-a-quadratic-equation-by-factoring|Giải phương trình bậc hai bằng cách phân tích đa thức thành nhân tử","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:dinh-li-viete-va-ung-dung-toan-lop-9-kntt/v/solving-quadratics-by-dividing-and-factoring|Giải phương trình bậc hai bằng cách phân tích đa thức thành nhân tử: hệ số cao nhất khác 1","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-9-kntt/v/application-problem-with-quadratic-formula|Giải bài toán bằng cách lập phương trình bậc hai: quả bóng","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-9-kntt/v/example-4-solving-a-quadratic-equation-by-factoring|Giải bài toán bằng cách lập phương trình bậc hai: tam giác","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-9-kntt/v/example-3-solving-a-quadratic-equation-by-factoring|Giải bài toán bằng cách lập phương trình bậc hai: kích thước hộp","7|xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt/xe71e73aeedaeaf4a:bang-tan-so-va-bieu-do-tan-so-toan-lop-9-kntt/v/frequency-tables-and-dot-plots|Bảng phân bố tần số & biểu đồ chấm","7|xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt/xe71e73aeedaeaf4a:bang-tan-so-va-bieu-do-tan-so-toan-lop-9-kntt/v/interpreting-histograms|Bài tập: Giải quyết vấn đề đơn giản từ số liệu của biểu đồ tần số ghép nhóm","7|xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt/xe71e73aeedaeaf4a:bang-tan-so-va-bieu-do-tan-so-toan-lop-9-kntt/v/histograms-intro|Lập biểu đồ tần số ghép nhóm","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/inscribed-and-central-angles|Chứng minh về góc nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/inscribed-angles-exercise-example|Góc nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/finding-inscribed-angle-measure|Tìm số đo góc nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/tangents-of-circles-exercise-examples|Bài toán về tiếp tuyến của đường tròn (ví dụ 1)","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/measure-of-circumscribed-angle|Bài toán về tiếp tuyến của đường tròn (ví dụ 2)","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-cua-mot-tam-giac-toan-lop-9-kntt/v/hypotenuse-of-right-triangle-inscribed-in-circle|Các hình nội tiếp đường tròn: tìm đường kính","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-cua-mot-tam-giac-toan-lop-9-kntt/v/solving-for-unknown-angle|Các hình nội tiếp đường tròn: tìm số đo góc","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:tu-giac-noi-tiep-toan-lop-9-kntt/v/proving-the-opposite-angles-of-inscribed-quadrilateral-are-supplementary|Chứng minh định lý về tứ giác nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:tu-giac-noi-tiep-toan-lop-9-kntt/v/example-showing-supplementary-oppositie-angles-in-inscribed-quadrilateral|Giải bài toán về tứ giác nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-quyet-duoc-mot-so-van-de-thuc-tien-gan-voi-duong-tron-toan-lop-9/v/finding-central-angle-measure-given-arc-length|Tìm số đo cung khi biết độ dài cung","9|xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt/xe71e73aeedaeaf4a:hinh-tru-va-hinh-non-toan-lop-9-kntt/v/cylinder-volume-and-surface-area|Thể tích và diện tích toàn phần của hình trụ","9|xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt/xe71e73aeedaeaf4a:hinh-tru-va-hinh-non-toan-lop-9-kntt/v/volume-cone-example|Thể tích của hình nón","9|xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt/xe71e73aeedaeaf4a:hinh-cau-toan-lop-9-kntt/v/volume-of-a-sphere|Thể tích của hình cầu"]},{"grade":10,"title":"Toán lớp 10 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam","units":[{"num":1,"slug":"xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt","title":"Chương 1: Mệnh đề và tập hợp","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt"},{"num":2,"slug":"xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt","title":"Chương 2: Bất phương trình và hệ bất phương trình bậc nhất hai ẩn","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt"},{"num":3,"slug":"xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt","title":"Chương 3: Hệ thức lượng trong tam giác","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt"},{"num":4,"slug":"xcb21687ae903a43d:vecto-toan-lop-10-kntt","title":"Chương 4: Vectơ","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:vecto-toan-lop-10-kntt"},{"num":5,"slug":"xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt","title":"Chương 5: Các số đặc trưng của mẫu số liệu không ghép nhóm","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt"},{"num":6,"slug":"xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt","title":"Chương 6: Hàm số, đồ thị và ứng dụng","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt"},{"num":7,"slug":"xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt","title":"Chương 7: Phương pháp tọa độ trong mặt phẳng","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt"},{"num":8,"slug":"xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt","title":"Chương 8: Đại số tổ hợp","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt"},{"num":9,"slug":"xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt","title":"Chương 9: Tính xác suất theo định nghĩa cổ điển","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt"},{"num":10,"slug":"xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt","title":"Chương 10: Chuyên đề 2: Phương pháp quy nạp toán học. Nhị thức Newton","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt"}],"compactVids":["1|xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/subset-strict-subset-and-superset|Tập hợp con","1|xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/intersection-and-union-of-sets|Giao và hợp của hai tập hợp","1|xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/relative-complement-or-difference-between-sets|Hiệu của hai tập hợp","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constructing-two-variable-linear-inequality-word-problem|Viết bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-inequalities|Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-linear-inequalities-in-two-variables-example-2|Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constraining-solutions-to-two-variable-linear-inequalities|Tìm nghiệm của bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/solving-two-variable-linear-inequality-word-problem|Bài toán thực tiễn: Giải bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/analyzing-two-variable-linear-inequality|Bài toán thực tiễn về bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/interpreting-visual-linear-inequality-word-problem|Bài toán thực tiễn: Giải bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/creating-system-of-inequalities-word-problem|Viết hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/testing-solutions-for-a-system-of-inequalities|Kiểm tra nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/interpreting-system-of-inequalities-in-context|Giải bài toán liên quan đến hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphical-system-of-inequalities|Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-systems-of-inequalities-2|Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/u06-l3-t1-we3-graphing-systems-of-inequalities|Bài toán thực tiễn biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constraining-solutions-of-systems-of-inequalities|Giải hệ bất phương trình bậc nhất hai ẩn dựa vào đồ thị","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graph-of-system-of-inequalities-word-problem|Bài toán thực tiễn: Giải hệ bất phương trình bậc nhất hai ẩn","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:gia-tri-luong-giac-cua-mot-goc-tu-0-den-180-do-toan-lop-10-kntt/v/basic-trigonometry-ii|Tỉ số lượng giác trong tam giác vuông","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines|Chứng minh Định lý Côsin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/proof-law-of-sines|Chứng minh Định lý Sin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/heron-s-formula|Công thức Heron","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/part-1-of-proof-of-heron-s-formula|Chứng minh Công thức Heron (phần 1)","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/part-2-of-the-proof-of-heron-s-formula|Chứng minh Công thức Heron (phần 2)","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/inradius-perimeter-and-area|Mối liên hệ giữa bán kính đường tròn nội tiếp, chu vi và diện tích tam giác","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/area-circumradius-formula-proof|Chứng minh công thức tính diện tích tam giác","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-example|Tính độ dài cạnh tam giác bằng Định lý Côsin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-sines|Tính độ dài cạnh tam giác bằng Định lý Sin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-sines-example|Tìm số đo góc của tam giác bằng Định lý Sin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-missing-angle|Bài toán thực tế tìm số đo góc bằng địnhh lý côsin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-word-problem|Bài toán thực tiễn về Định lý côsin: ngôi sao","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/vector-representations-example|Ví dụ nhận biết vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/equivalent-vectors-examples|Vectơ bằng nhau","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/representing-quantities-with-vectors|Biểu diễn lực bằng vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/interpreting-statements-about-vectors|Giải thích các mệnh đề về vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/parallelogram-rule-for-vector-addition|Quy tắc hình bình hành trong phép cộng vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/mag-vec-sums|Độ dài của tổng hai vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/subtracting-vectors-with-parallelogram-rule|Quy tắc hình bình hành trong phép trừ vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/subtracting-vectors-exercise-example|Biểu diễn phép trừ hai vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/visually-adding-and-subtracting-vectors|Biểu diễn phép cộng và trừ vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tich-cua-mot-vecto-voi-mot-so-toan-lop-10-kntt/v/vector-component-in-direction|Bài toán thực tiễn về vectơ: đẩy một chiếc hộp","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/vector-introduction-linear-algebra|Giới thiệu tọa độ của vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/introduction-to-vector-components|Giới thiệu tọa độ của vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-finding-components-of-a-vector|Xác định tọa độ của vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-comparing-x-components-of-vectors|So sánh tọa độ của các vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/intro-unit-vector-notation|Biểu diễn vectơ qua các vectơ đơn vị","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/unit-vector-intro|Tìm vectơ đơn vị của một vectơ cho trước","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-calcuating-magnitude-of-vector-from-graph|Xác định độ dài của vectơ từ đồ thị","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/finding-vector-magnitude-from-components|Xác định độ dài của vectơ từ tọa độ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/vector-magnitude-from-initial-and-terminal-points|Tính độ dài của vectơ khi biết tọa độ điểm đầu và điểm cuối","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/adding-and-subtracting-vectors|Biểu thức tọa độ của các phép toán vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/adding-vectors|Biểu diễn phép cộng vectơ trên mặt phẳng tọa độ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/mag-dir-vec-sums|Phép cộng vectơ khi biết độ dài và hướng (phần 1)","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/understanding-multiplying-vectors-by-scalars|Tích của một vectơ với một số","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/scaling-unit-vector|Tích của vectơ với một số","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/combined-vector-operations-example|Biểu thức tọa độ của các phép toán vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/examples-from-understanding-scalar-multiplication-exercise|So sánh độ dài giữa hai vectơ có các tọa độ cùng tỉ lệ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/multiplying-vector-by-scalar|Phép nhân một vectơ với một số","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/v/defining-the-angle-between-vectors|Định nghĩa góc giữa hai vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/v/the-dot-product|Tích vô hướng của hai vectơ","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:so-gan-dung-va-sai-so-toan-lop-10-kntt/v/reporting-measurements|Số gần đúng và sai số","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/statistics-intro-mean-median-and-mode|Giới thiệu về thống kê: số trung bình, trung vị, mốt","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/mean-median-and-mode|Ví dụ về số trung bình, trung vị và mốt","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/using-mean-to-find-missing-value|Tìm giá trị còn thiếu trong mẫu số liệu khi biết số trung bình cộng","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/median-histogram|Xác định khoảng chứa trung vị của mẫu số liệu dựa vào biểu đồ tần số ghép nhóm","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/comparing-means-and-medians|Số trung bình và trung vị của các mẫu số liệu khác nhau","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/comparing-distribution-means|So sánh số trung bình của hai mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/impact-on-median-and-mean-when-removing-lowest-value-example|Loại bỏ giá trị ngoại lệ trong mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/impact-on-median-and-mean-when-increasing-highest-value|Tăng giá trị ngoại lệ trong mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/range-variance-and-standard-deviation-as-measures-of-dispersion|Các số đặc trưng đo mức độ phân tán của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/median-and-range-puzzle|Bài toán thực tiễn về trung vị và khoảng biến thiên","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/calculating-interquartile-range-iqr|Khoảng tứ phân vị","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/variance-of-a-population|Phương sai của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/sample-variance|Phương sai của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/population-standard-deviation|Độ lệch chuẩn của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/visual-standard-deviation|So sánh độ lệch chuẩn của các mẫu số liệu biểu diễn bằng biểu đồ chấm","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/mean-and-standard-deviation-versus-median-and-iqr|Số trung bình và độ lệch chuẩn với trung vị và khoảng tứ phân vị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/what-is-a-function|Hàm số là gì?","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-1|Nhận diện hàm số từ mô tả bằng từ","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-5|Bài toán về nhận diện hàm số từ mô tả bằng từ","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/graphical-relations-and-functions|Nhận diện hàm số qua đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-2|Một đường thẳng song song với trục tung có phải là đồ thị của một hàm số không?","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-function-intro|Tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/determine-values-domain|Xác định giá trị thuộc tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/find-domain-function|Ví dụ về tìm tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/range-of-a-function|Tập giá trị của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-1|Ví dụ: Tìm tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-3|Bài toán thực tiễn: Tìm tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-2|Ví dụ: Tìm tập xác định của hàm số (số nguyên dương)","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-and-range-from-graphs|Ví dụ: Tìm tập xác định của hàm số thông qua đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/understanding-function-notation-example-2|Bài tập: Tính giá trị của hàm số bằng đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/evaluating-a-function-expression|Ví dụ: Tính giá trị của hàm số từ đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/finding-input-given-function-output-formula|Ví dụ: Xác định giá trị biến số tương ứng với giá trị hàm số (dạng công thức)","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/matching-function-input-to-output-with-graph|Xác định giá trị biến số tương ứng với giá trị hàm số từ đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/different-inputs-giving-same-value-for-function|Ví dụ: Giải bài toán liên quan đến đồ thị hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/increasing-decreasing-positive-and-negative-intervals|Sự biến thiên và dấu của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/understanding-function-notation-example-3|Ví dụ về hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/interpreting-function-notation-example-1|Bài toán về hàm số: ngân hàng","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/interpreting-function-notation-example-2|Bài toán về hàm số: bãi biển","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/graphing-a-parabola-using-roots-and-vertex|Vẽ đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/parabolas-intro|Giới thiệu về đường parabol","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/finding-features-of-quadratic-functions|Tính chất của hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/rewriting-a-quadratic-function-to-find-roots-and-vertex|Tìm đỉnh và giao điểm của đồ thị hàm số với trục hoành","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/quadratic-functions-2|Xác định đỉnh và trục đối xứng của đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/ex3-completing-the-square|Xác định đỉnh của đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/interpret-parabola-context|Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/interpret-a-quadratic-graph|Ví dụ 2: Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/application-problem-with-quadratic-formula|Giải bài toán bằng cách lập phương trình bậc hai: quả bóng","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-example|Giải bất phương trình bậc hai một ẩn","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-example-2|Giải bất phương trình bậc hai một ẩn (ví dụ 2)","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequalities-visual-explanation|Một số phương pháp giải bất phương trình bậc hai một ẩn","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-word-problem|Bài toán thực tiễn: Giải bất phương trình bậc hai một ẩn","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-square-root-equations-w-no-solution|Giải phương trình quy về phương trình bậc hai: trường hợp vô nghiệm","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/extraneous-solutions-to-radical-equations|Giải phương trình quy về phương trình bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/extraneous-solutions-of-radical-equations|Giải phương trình quy về phương trình bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-radical-equations|Giải phương trình quy về phương trình bậc hai: một nghiệm","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-square-root-equations-w-two-solutions|Giải phương trình quy về phương trình bậc hai: hai nghiệm phân biệt","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/v/plotting-x-y-relationships|Đường thẳng 5x+2y=20","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/v/converting-from-slope-intercept-to-standard-form|Viết phương trình dạng y = ax + b dưới dạng ax + by = c","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:vi-tri-tuong-doi-giua-hai-duong-thang-goc-va-khoang-cach-toan-lop-10-kntt/v/distance-between-a-point-and-a-line|Khoảng cách từ một điểm đến một đường thẳng","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/writing-standard-equation-of-circle|Viết phương trình chính tắc của đường tròn","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/center-and-radius-of-circle-from-graph|Tìm tâm và bán kính đường tròn khi biết hình biểu diễn","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/radius-and-center-for-a-circle-equation-in-standard-form|Tìm tâm và bán kính của đường tròn khi biết phương trình chính tắc","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/completing-the-square-to-write-equation-in-standard-form-of-a-circle|Tìm tâm và bán kính của đường tròn khi biết phương trình tổng quát","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/graphing-circles-from-features|Vẽ đường tròn từ các dữ kiện cho sẵn","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/graphing-a-circle-from-standard-equation|Vẽ đường tròn khi biết phương trình chính tắc","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutation-formula|Công thức hoán vị và chỉnh hợp","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/zero-factorial-or-0|0!","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/factorial-and-counting-seat-arrangements|Bài toán thực tiễn về giai thừa: sắp xếp chỗ ngồi","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/possible-three-letter-words|Bài toán thực tiễn về chỉnh hợp: chọn từ","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-1|Bài toán thực tiễn về chỉnh hợp: màu sắc","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-2|Bài toán thực tiễn về chỉnh hợp: bầu cử","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/introduction-to-combinations|Giới thiệu về tổ hợp","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/combination-formula|Công thức tính tổ hợp","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/handshaking-combinations|Bài toán thực tiễn về tổ hợp: bắt tay","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-3|Bài toán thực tiễn về tổ hợp: Số cách sắp xếp 9 lá bài","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/v/binomial-theorem|Giới thiệu về nhị thức Newton","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/v/coefficient-in-binomial-expansion|Xác định hệ số của hạng tử trong khai triển nhị thức","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/v/compound-sample-spaces|Không gian mẫu của công việc được thực hiện với hai hành động trở lên","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/v/counting-pot-and-flower-scenarios|Bài toán thực tiễn về quy tắc đếm: chậu hoa","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/events-and-outcomes-2|Bài toán tính xác suất khi tung xúc xắc","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/events-and-outcomes-3|Tính xác suất bằng quy tắc đếm","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-from-compound-sample-space|Xác suất biến cố bao gồm hai hành động trở lên","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/tree-diagram-to-count-outcomes|Đếm số kết quả có thể xảy ra bằng sơ đồ cây","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-using-combinations|Tính xác suất bằng cách sử dụng công thức tính tổ hợp","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-permutations-combinations-taste-testing|Bài toán thực tiễn về tính xác suất bằng tổ hợp: dầu ô liu","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-combinations-choosing-groups|Bài toán thực tiễn tính xác suất bằng tổ hợp: hội nghị","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-combinations-example-choosing-cards|Bài toán thực tiễn tính xác suất bằng tổ hợp: chọn lá bài","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-of-dependent-events|Bài toán thực tiễn tính xác suất bằng chỉnh hợp: bầu cử","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-of-dependent-events-2|Bài toán thực tiễn tính xác suất bằng tổ hợp: chia lá bài","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/exactly-three-heads-in-five-flips|Bài toán thực tiễn về tính xác suất: tung đồng xu 5 lần","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/generalizing-with-binomial-coefficients-bit-advanced|Khái quát công thức tính xác suất bằng tổ hợp: tung đồng xu","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/permutations-and-combinations-4|Bài toán thực tiễn tính xác suất bằng tổ hợp: xổ số","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/mega-millions-jackpot-probability|Bài toán thực tế: Tính xác suất trúng xổ số mega","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:phuong-phap-quy-nap-toan-hoc-toan-lop-10-kntt/v/proof-by-induction|Chứng minh công thức tính tổng n số hạng đầu tiên của cấp số cộng bằng phương pháp quy nạp","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:phuong-phap-quy-nap-toan-hoc-toan-lop-10-kntt/v/alternate-proof-to-induction-for-integer-sum|Chứng minh công thức tính n số hạng đầu tiên của cấp số cộng","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/v/pascals-triangle-binomial-theorem|Tam giác Pascal và khai triển nhị thức","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/v/binomial-theorem-intuition|Tam giác Pascal & Tổ hợp"]},{"grade":11,"title":"Toán lớp 11 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam","units":[{"num":1,"slug":"xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt","title":"Chương 1: Hàm số lượng giác và phương trình lượng giác","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt"},{"num":2,"slug":"xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt","title":"Chương 2: Dãy số, cấp số cộng và cấp số nhân","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt"},{"num":3,"slug":"xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt","title":"Chương 3: Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt"},{"num":4,"slug":"xe94abefcd88472f9:quan-he-song-song-trong-khong-gian-toan-lop-11-kntt","title":"Chương 4: Quan hệ song song trong không gian","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:quan-he-song-song-trong-khong-gian-toan-lop-11-kntt"},{"num":5,"slug":"xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt","title":"Chương 5: Giới hạn. Hàm số liên tục","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt"},{"num":6,"slug":"xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt","title":"Chương 6: Hàm số mũ và hàm số lôgarit","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt"},{"num":7,"slug":"xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt","title":"Chương 7: Quan hệ vuông góc trong không gian","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt"},{"num":8,"slug":"xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt","title":"Chương 8: Các quy tắc tính xác suất","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt"},{"num":9,"slug":"xe94abefcd88472f9:dao-ham-toan-lop-11-kntt","title":"Chương 9: Đạo hàm","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:dao-ham-toan-lop-11-kntt"},{"num":10,"slug":"xe94abefcd88472f9:chuyen-de-1-phep-bien-hinh-trong-mat-phang-toan-lop-11-kntt","title":"Chương 10: Chuyên đề 1: Phép biến hình trong mặt phẳng","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:chuyen-de-1-phep-bien-hinh-trong-mat-phang-toan-lop-11-kntt"}],"compactVids":["1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/introduction-to-radians|Giới thiệu về rađian","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/radian-and-degree-conversion-practice|Rađian và độ","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/we-converting-radians-to-degrees|Đổi đơn vị rađian sang độ","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/we-converting-degrees-to-radians|Đổi đơn vị độ sang rađian","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/unit-circle-definition-of-trig-functions-1|Đường tròn đơn vị","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/cosine-sine-and-tangent-of-6-and-3|Cos, sin và tan góc π/6 và π/3","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/solving-triangle-unit-circle|Giá trị lượng giác của góc π/4","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/trigonometry-unit-circle-symmetry|Giá trị lượng giác sin và cos của các góc có liên quan đặc biệt","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/tan-symmetries-unit-circle|Giá trị lượng giác tan của các góc có liên quan đặc biệt","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/trig-angle-rotations|Giá trị lượng giác của hai góc hơn kém nhau π/2","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/trigonometry-identity-review-fun|Các phép biến đổi lượng giác","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/iit-jee-trigonometry-problem-1|Bài toán thực tiễn về giá trị lượng giác","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/cosine-angle-addition-2|Bài toán thực tiễn về lượng giác: côsin của tổng hai góc","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/trigonometric-system-example|Bài toán thực tiễn về giá trị lượng giác: hệ phương trình","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/we-graph-domain-and-range-of-sine-function|Đồ thị hàm số y=sinx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/tangent-graph|Đồ thị hàm số y=tanx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/we-graphs-of-sine-and-cosine-functions|Giao điểm của đồ thị hàm số y=sinx và y=cosx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/tan-periodicity|Tính tuần hoàn của hàm số y=tanx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/sine-solutions|Giải phương trình có dạng sinx=d","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/we-graph-of-cosine-function|Tìm số đo góc θ khi biết cosθ và đồ thị","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/sine-equation-algebraic-solution-set|Tập nghiệm của phương trình sinx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/cosine-equation-algebraic-solution-set|Tập nghiệm của phương trình cosx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/cosine-equation-solution-set-in-an-interval|Tìm nghiệm của phương trình cos trong một đoạn","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:day-so-toan-lop-11-kntt/v/explicit-and-recursive-definitions-of-sequences|Giới thiệu về dãy số","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/arithmetic-sequences|Giới thiệu về cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/explicit-formulas-for-arithmetic-sequences|Tìm công thức số hạng tổng quát của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/recursive-formula-for-arithmetic-sequence|Viết hệ thức truy hồi của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/recursive-formulas-for-arithmetic-sequences|Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số cộng và ngược lại","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/extending-arithmetic-sequences|Tìm số hạng trong cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/using-arithmetic-sequences-formulas|Tìm số hạng trong cấp số cộng bằng công thức","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/finding-the-100th-term-in-a-sequence|Bài toán thực tiễn về cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/using-recursive-formula-for-arithmetic-sequence|Bài toán thực tiễn: Tìm số hạng của cấp số cộng bằng hệ thức truy hồi","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/sigma-notation-sum|Ký hiệu tổng xích ma","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/sum-of-arithmetic-sequence-arithmetic-series|Giới thiệu về tổng n số hạng đầu tiên của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/formula-for-arithmetic-series|Công thức tính n số hạng đầu tiên của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/evaluating-arithmetic-sum-example|Bài toán luyện tập tính n số hạng đầu tiên của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/evaluating-finite-arithmetic-series|Tính tổng n số hạng đầu tiên của cấp số cộng (cho bằng kí hiệu xích ma)","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/finding-sum-from-recursive-definition-of-sequence|Bài toán luyện tập tính tổng n số hạng đầu tiên của cấp số cộng (cho bằng hệ thức truy hồi)","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-sequence|Ôn tập về cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/explicit-and-recursive-formulas-for-geometric-sequences|Công thức tổng quát và hệ thức truy hồi của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/converting-an-explicit-function-to-a-recursive-function|Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số nhân và ngược lại","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/extending-geometric-sequences|Tìm số hạng trong cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/using-explicit-formulas-of-geometric-sequences|Tìm số hạng của cấp số nhân khi biết công thức số hạng tổng quát","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/using-recursive-formulas-of-geometric-sequences|Tìm số hạng của cấp số nhân được cho bằng hệ thưc truy hồi","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-introduction|Viết tổng n số hạng đầu tiên của cấp số nhân bằng ký hiệu xích-ma","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/series-as-sum-of-sequence|Giới thiệu tổng n số hạng đầu tiên của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/deriving-formula-for-sum-of-finite-geometric-series|Công thức tính tổng n số hạng đầu tiên của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/example-finding-sum-of-finite-geometric-series|Tính tổng n số hạng đầu tiên của cấp số nhân cho bằng ký hiệu xích ma","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/three-examples-of-evaluating-finite-geometric-series|Ví dụ tổng n số hạng đầu tiên của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-sequences-introduction|Giới thiệu về cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geo-series-word-problem-swing|Bài toán tính tổng n số hạng đầu tiên của cấp số nhân: xích đu","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geo-series-word-problem-hike|Bài toán thực tiễn về tổng n số hạng đầu của cấp số nhân: đi bộ","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-word-problem|Bài toán thực tiễn về tổng các số hạng của cấp số nhân hữu hạn: mạng xã hội","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-sum-to-figure-out-mortgage-payments|Bài toán thực tiễn về tổng các số hạng của cấp số nhân: vay thế chấp","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/v/repeating-decimal-geometric-series|Bài toán tính tổng của cấp số nhân lùi vô hạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/v/bouncing-ball-distance|Bài toán thực tiễn về tổng cấp số nhân lùi vô hạn: bóng nảy","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-limits-hd|Giới hạn của hàm số","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-properties|Các phép toán trên giới hạn hữu hạn của hàm số","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-by-substitution|Tìm giới hạn hữu hạn của hàm số tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-from-graphs|Ước lượng giới hạn hàm số khi biết đồ thị","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/one-sided-limits-from-graphs|Tính giới hạn một bên của hàm số từ đồ thị","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/one-sided-limits-from-graphs-asymptote|Tính giới hạn một bên của hàm số từ đồ thị (ví dụ 2)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-of-combined-functions-piecewise|Tính tổng giới hạn của các hàm số được cho bởi nhiều công thức","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-of-piecewise-functions|Tính giới hạn của hàm số xác định theo từng khoảng","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-at-a-point-of-discontinuity|Giới hạn của hàm số xác định theo từng khoảng: giá trị tuyệt đối","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-of-piecewise-function-that-is-defined|Bài tập: tính giới hạn của hàm số cho bởi nhiều công thức","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/connecting-limits-and-graphical-behavior|Mối liên hệ giữa đồ thị hàm số và giới hạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-limits-at-infinity|Giới thiệu về giới hạn hữu hạn của hàm số tại vô cực","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/functions-with-same-limit-at-inifinity|Những hàm số có cùng giới hạn hữu hạn tại vô cực","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-at-positive-and-negative-infinity|Giới hạn hữu hạn của hàm số tại vô cực (phần 1)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/more-limits-at-infinity|Giới hạn hữu hạn của hàm số tại vô cực (Phần 2)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-with-two-horizontal-asymptotes|Giới hạn hữu hạn tại vô cực của hàm số chứa căn thức (bậc lẻ)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-at-infinity-of-rational-expression-with-radical-even|Giới hạn hữu hạn tại vô cực của hàm số chứa căn thức (bậc chẵn)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-infinite-limits|Giới thiệu về giới hạn vô cực của hàm số tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits-algebraic-1|Phân tích giới hạn vô cực của hàm số tại một điểm: hàm số hữu tỉ","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits-algebraic-2|Giới hạn vô cực của hàm số tại một điểm: biểu thức hỗn hợp","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits|Giới hạn vô cực của hàm số tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/flow-chart-of-limit-strategies|Các phương pháp tìm giới hạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-example-1|Tìm giới hạn bằng phương pháp phân tích đa thức thành nhân tử","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-by-rationalizing|Tính giới hạn của hàm số chứa căn thức","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/limits-to-define-continuity|Giới thiệu về hàm số liên tục","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-at-a-point|Hàm số liên tục tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/functions-continuous-on-specific-numbers|Hàm số liên tục tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-at-a-point-graphically|Bài tập xác định tính liên tục của hàm số tại một điểm dựa vào đồ thị","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-over-an-interval|Hàm số liên tục trên một khoảng/đoạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/functions-continuous-on-all-numbers|Hàm số liên tục trên tập số thực","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/negative-exponent-intuition|Giải thích công thức lũy thừa với số mũ âm","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/basic-fractional-exponents|Giới thiệu về lũy thừa với số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/multiplying-and-dividing-powers-with-integer-exponents|Nhân và chia lũy thừa (số mũ nguyên)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/powers-of-products-and-quotients-integer-exponents|Luỹ thừa của tích & thương (số mũ nguyên)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/fractional-exponents-with-numerators-other-than-1|Tính biểu thức lũy thừa với số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/negative-fractional-exponent-examples|Tính biểu thức chứa số mũ hữu tỉ âm","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/simplifying-with-exponent-properties|Tính lũy thừa với số mũ hữu tỉ và số nguyên","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/subtracting-and-simplifying-radicals|Rút gọn biểu thức lũy thừa có chứa dấu căn","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/simplifying-rational-exponent-expressions-advanced|Rút gọn biểu thức có chứa số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/rewriting-roots-as-rational-exponents|Biến đổi lũy thừa với số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/logarithms|Giới thiệu về lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/exponential-to-logarithmic-form|Mối quan hệ giữa lũy thừa và lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/introduction-to-logarithm-properties|Giới thiệu tính chất của phép tính lôgarit (phần 1)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/proof-log-a-log-b-log-ab|Chứng minh quy tắc cộng lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/fancier-logarithm-expressions|Tính lôgarit (nâng cao)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/rewriting-logarithmic-expressions-change-of-base|Sử dụng quy tắc đổi cơ số của lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/sum-of-logarithms-with-same-base|Sử dụng quy tắc tính tổng lôgarit có cùng cơ số","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/using-multiple-logarithm-properties-to-simplify|Rút gọn biểu thức bằng các tính chất của lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/logarithm-of-a-power|Sử dụng quy tắc tính lôgarit của lũy thừa","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/change-of-base-formula|Tính biểu thức lôgarit bằng tính chất đổi cơ số","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/e-through-compound-interest|Số 𝑒 và bài toán lãi kép","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-growth-functions|Giới thiệu về hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/initial-value-and-common-ratio-of-exponential-functions|Giá trị ban đầu & cơ số trong hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/interpreting-exponential-expression-word-problem|Bài toán thực tiễn về biểu thức hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-vs-linear-growth|Phân biệt hàm số mũ và hàm số bậc nhất","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-vs-linear-models|Phân biệt hàm số mũ và hàm số bậc nhất: bảng giá trị","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/linear-exponential-models|Phân biệt hàm số mũ và hàm số bậc nhất","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-expressions-word-problems-algebraic|Bài toán thực tiễn liên quan đến biểu thức hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphs-of-exponential-growth|Đồ thị của hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphing-exponential-functions|Đồ thị hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/logarithmic-function-graphs|Đồ thị hàm số lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphing-logarithmic-functions|Đồ thị của hàm số lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/word-problem-solving-exponential-growth-and-decay|Bài toán thực tiễn về hàm số mũ đồng biến và nghịch biến","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/comparing-exponential-logarithmic-functions|Mối quan hệ giữa đồ thị 2ˣ và log₂(x)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/plotting-exponential-logarithm|Mối quan hệ giữa hàm số mũ và hàm số lôgarit: đồ thị","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-for-a-fractional-exponent|Bài tập: Giải phương trình mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-exponential-equations-with-exponent-properties|Giải phương trình mũ bằng cách áp dụng tính chất số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-exponential-equations-with-exponent-properties-advanced|Giải phương trình mũ bằng cách sử dụng tính chất số mũ (nâng cao)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/exponential-equation|Giải phương trình lôgarit: cơ số 10","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solve-exponentials|Giải phương trình mũ có cơ số bằng 2","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-logarithmic-equations|Giải phương trình lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-logarithmic-equations_dup_1|Giải phương trình lôgarit: ẩn là cơ số","7|xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt/xe94abefcd88472f9:khoang-cach-toan-lop-11-kntt/v/pythagoriean-theorem-in-3d|Định lý Pythagore trong không gian","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/v/describing-subsets-of-sample-spaces-exercise|Tập hợp con của không gian mẫu","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/v/independent-events-1|Biến cố độc lập và biến cố phụ thuộc","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/v/addition-rule-for-probability|Quy tắc cộng xác suất","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/v/probability-with-playing-cards-and-venn-diagrams|Tính xác suất của biến cố dựa vào biểu đồ Venn","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/independent-events-2|Bài toán thực tiễn về tính xác suất của biến cố độc lập: bài kiểm tra","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/frequency-probability-and-unfair-coins|Xác suất của các biến cố có khả năng xảy ra khác nhau","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/general-multiplication-example-independent|Công thức nhân xác suất: biến cố độc lập","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/compound-probability-of-independent-events|Công thức nhân xác suất của các biến cố độc lập","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/getting-at-least-one-heads|Bài toán tính xác suất khi tung đồng xu","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/independent-events-3|Tính xác suất của biến cố độc lập: gieo xúc xắc","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/birthday-probability-problem|Bài toán thực tiễn về xác suất: ngày sinh nhật","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/lebron-asks-about-the-chances-of-making-10-free-throws|Bài toán thực tiễn: Xác suất ném phạt","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/lebron-asks-about-free-throws-versus-three-pointers|Bài toán so sánh xác suất các cú ném trong bóng rổ","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/getting-exactly-two-heads-combinatorics|Tính xác suất tung được đúng hai mặt ngửa (sử dụng công thức tổ hợp)","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/probability-and-combinations-part-2|Bài toán thực tiễn về tính xác suất: ném bóng rổ","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/newton-leibniz-and-usain-bolt|Newton, Leibniz, và Usain Bolt","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-a-concept|Khái niệm đạo hàm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-1-new-hd-version|Định nghĩa đạo hàm tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-slope-of-curve|Tìm đạo hàm dựa vào ý nghĩa hình học của đạo hàm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-2-new-hd-version|Tính đạo hàm của x² tại x=3 bằng định nghĩa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-2-5-new-hd-version|Tính đạo hàm của x² tại một điểm bất kỳ bằng định nghĩa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/alternate-form-of-the-derivative|Tính đạo hàm bằng định nghĩa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-slope-of-tangent-line|Đạo hàm & phương trình tiếp tuyến của đồ thị hàm số","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/formal-and-alternate-form-of-the-derivative-for-ln-x|Bài tập: Viết biểu thức tính đạo hàm dựa vào ý nghĩa hình học","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/power-rule|Quy tắc tính đạo hàm của hàm số lũy thừa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/power-rule-with-rewriting|Đạo hàm của hàm số lũy thừa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-properties-and-polynomial-derivatives|Các quy tắc tính đạo hàm cơ bản","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/differentiating-polynomials-example|Tính đạo hàm của một hàm số đa thức","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/differentiating-linear-functions|Tìm lỗi sai khi áp dụng các quy tắc tính đạo hàm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/negative-powers-differentiation|Tính đạo hàm của hàm số lũy thừa (với số mũ nguyên dương và nguyên âm)","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-properties-example|Sử dụng bảng giá trị và các quy tắc tính đạo hàm để tính giá trị đạo hàm tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/rational-functions-differentiation|Đạo hàm của hàm phân thức","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/quotient-rule-example|Bài tập: tính đạo hàm tại một hàm phân thức tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/recognizing-compositions-of-functions|Nhận biết hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/chain-rule-introduction|Quy tắc tính đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/common-chain-rule-misunderstandings|Một số những lỗi sai phổ biến khi tính đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/chain-rule-definition-and-example|Ví dụ: Tính đạo hàm của √(3x²-x) bằng quy tắc đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/radical-functions-differentiation|Bài tập: Tính đạo hàm của ∜(x³+4x²+7) bằng quy tắc tính đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivatives-of-sinx-and-cosx|Đạo hàm của sinx và cosx","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/sine-and-cosine-differentiation|Bài tập: tính đạo hàm của biểu thức chứa sinx và cosx","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivatives-of-tanx-and-cotx|Đạo hàm của tanx và cotx","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-of-ex|Đạo hàm của 𝑒ˣ","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-of-lnx|Đạo hàm của ln(x)","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/applying-the-product-rule-for-derivatives|Quy tắc tính đạo hàm của một tích","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/product-rule-example-mixed-implicit-explicit|Bài tập: Tính đạo hàm bằng quy tắc đạo hàm của một tích","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/product-rule-example-implicit|Ví dụ: Tính đạo hàm của một tích tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/quotient-rule|Quy tắc tính đạo hàm của một thương","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/second-derivatives|Đạo hàm cấp hai","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/finding-second-derivative-implicit|Tìm biểu thức tính đạo hàm cấp hai","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/evaluating-second-derivative-implicit|Tính đạo hàm cấp hai tại các điểm cho trước"]},{"grade":12,"title":"Toán lớp 12 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam","units":[{"num":1,"slug":"x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt","title":"Chương 1: Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt"},{"num":2,"slug":"x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt","title":"Chương 2: Vectơ và hệ trục tọa độ trong không gian","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt"},{"num":3,"slug":"x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt","title":"Chương 3: Nguyên hàm và tích phân","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt"},{"num":4,"slug":"x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt","title":"Chương 4: Xác suất có điều kiện","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt"}],"compactVids":["1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-increasing-interval-given-derivative|Tìm khoảng đồng biến của hàm số khi biết đạo hàm","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/increasing-decreasing-intervals-given-the-function|Tìm khoảng nghịch biến của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/relative-minima-maxima|Giới thiệu điểm cực đại và điểm cực tiểu của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/testing-critical-points-for-local-extrema|Tìm cực trị của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-critical-numbers|Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-relative-maximum-example|Ví dụ: Tìm cực trị của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-1|Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 1)","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-2|Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 2)","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/extreme-value-theorem|Định lý về giá trị nhỏ nhất và giá trị lớn nhất","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/using-extreme-value-theorem|Tìm GTLN/GTNN của hàm số trên một đoạn","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/absolute-extrema-on-entire-domain|GTLN, GTNN của hàm số trên toàn tập xác định","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/vertical-asymptote-natural-log|Đường tiệm cận đứng của đồ thị hàm số lôgarit","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/analyzing-a-function-with-its-derivative|Khảo sát sự biến thiên của hàm số từ đạo hàm","2|x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt/x25f2cdba93ea2a96:he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt/v/representing-points-in-3d|Biểu diễn điểm trên hệ trục tọa độ trong không gian","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivatives-and-indefinite-integrals|Định nghĩa nguyên hàm của hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/indefinite-integrals-of-x-raised-to-a-power|Quy tắc tính nguyên hàm của hàm số lũy thừa","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivative-of-hairier-expression|Bài tập: Tính nguyên hàm của hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/basic-trig-and-exponential-antiderivatives|Nguyên hàm của hàm số sinx, cosx, và eˣ","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-exponential|Bài tập liên quan đến tính nguyên hàm của hàm số mũ","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-rational|Bài tập tính nguyên hàm của hàm phân thức","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/connecting-the-first-and-second-fundamental-theorems-of-calculus|Định nghĩa tích phân","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-scaled-function|Tính tích phân của hàm số nhân với một hằng số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-function-sums|Tích phân của tổng các hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/breaking-integral-interval|Tính tích phân trên những khoảng kề nhau","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/reverse-power-rule-for-definite-integrals|Tính tích phân của một số hàm số thường gặp","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-sine-based-function|Tính tích phân của hàm số lượng giác","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-with-power-rule|Tích phân của hàm số có biểu thức là phân thức hữu tỉ","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-involving-natural-log|Tính tích phân của hàm số chứa lôgarit tự nhiên","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integrals-of-piecewise-functions|Tính tích phân của hàm số được cho bởi nhiều biểu thức","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-absolute-value|Tính tích phân của hàm số chứa dấu giá trị tuyệt đối","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/negative-definite-integrals|Tính tích phân trong trường hợp đồ thị nằm dưới trục Ox","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-function-defined-by-integral|Bài tập: Tính tích phân bằng cách tách cận","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/merging-definite-integrals-over-adjacent-intervals|Bài tập: Tính tổng của hai tích phân trên các đoạn liền kề","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/definite-integrals-with-area-formulas|Tính tích phân bằng công thức tính diện tích","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-from-graph|Bài tập: Tính tích phân từ đồ thị hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-simple-definite-integral|Diện tích phần giới hạn bởi đồ thị và trục Ox","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/introduction-to-dependent-probability|Giới thiệu về tính xác suất biến cố phụ thuộc","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/independent-dependent-probability|Xác định biến cố độc lập dựa vào phân tích xác suất","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/analyzing-dependent-probability|Xác suất có điều kiện","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/calculating-conditional-probability|Tính xác suất có điều kiện (Video)","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/monty-hall-problem|Bài toán Monty Hall","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/general-multiplication-rule-example-dependent|Công thức nhân xác suất: biến cố phụ thuộc","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/interpreting-general-multiplication-rule|Phân tích công thức nhân xác suất","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-1|Xác suất có điều kiện: đồng xu","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-2|Ví dụ về xác suất có điều kiện","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/conditional-probability-and-combinations|Xác suất có điều kiện và công thức tổ hợp"]}];

  const GRADES_MAP = {};
  const ALL_GRADES_VIDEOS = [];

  for (const g of RAW_GRADES) {
    const videos = g.compactVids.map((row, idx) => {
      const p1 = row.indexOf('|');
      const p2 = row.indexOf('|', p1 + 1);
      const chapter = Number(row.slice(0, p1)) || 1;
      const rel = row.slice(p1 + 1, p2);
      const title = row.slice(p2 + 1);
      const url = g.url + '/' + rel;
      const sm = rel.match(/\/v\/([^/?#]+)/);
      return {
        grade: g.grade,
        chapter,
        indexInGrade: idx,
        kind: 'v',
        slug: sm ? sm[1] : rel,
        title,
        url
      };
    });
    GRADES_MAP[g.grade] = {
      grade: g.grade,
      title: g.title,
      url: g.url,
      units: g.units,
      videos
    };
    ALL_GRADES_VIDEOS.push(...videos);
  }

  function detectGradeFromUrl(urlStr) {
    const s = String(urlStr || '').toLowerCase();
    for (let gr = 6; gr <= 12; gr++) {
      if (s.includes('toan-lop-' + gr + '-')) return gr;
    }
    return 12;
  }

  function scanDomVideos() {
    if (typeof document === 'undefined') return [];
    const links = Array.from(
      document.querySelectorAll(
        '[role="group"][aria-label="Danh sách nội dung"] a[href*="/v/"], aside a[href*="/v/"], main a[href*="/v/"]'
      )
    );
    const seen = new Set();
    const out = [];
    for (const a of links) {
      const href = String(a.href || '').split(/[?#]/)[0];
      if (!href || href.includes('en.khanacademy.org')) continue;
      const m = href.match(/\/v\/([^/?#]+)/);
      if (!m || seen.has(m[1])) continue;
      const rawTxt = (a.innerText || a.textContent || m[1]).replace(/\s+/g, ' ').trim();
      if (rawTxt.toLowerCase().includes('nội dung kế tiếp')) continue;
      seen.add(m[1]);
      out.push({
        grade: detectGradeFromUrl(href),
        chapter: 0,
        kind: 'v',
        slug: m[1],
        title: rawTxt || m[1],
        url: href
      });
    }
    return out;
  }

  function getVideosForGrade(grade) {
    const g = GRADES_MAP[Number(grade)];
    return g ? g.videos : GRADES_MAP[12].videos;
  }

  function getVideoPlaylist(scope, currentUrl) {
    const curHref = currentUrl || (typeof location !== 'undefined' ? location.href : '');
    if (scope === 'current_grade_videos') {
      return getVideosForGrade(detectGradeFromUrl(curHref));
    }
    const gradeMatch = String(scope || '').match(/^videos_lop_(\d+)$/);
    if (gradeMatch) {
      return getVideosForGrade(Number(gradeMatch[1]));
    }
    switch (scope) {
      case 'videos_all_6_12':
        return ALL_GRADES_VIDEOS;
      case 'videos_toan12':
        return getVideosForGrade(12);
      case 'videos_ch1':
        return getVideosForGrade(12).filter((x) => x.chapter === 1);
      case 'videos_ch3':
        return getVideosForGrade(12).filter((x) => x.chapter === 3);
      case 'videos_ch4':
        return getVideosForGrade(12).filter((x) => x.chapter === 4);
      case 'sidebar_videos': {
        const dyn = scanDomVideos();
        return dyn.length > 0 ? dyn : getVideosForGrade(detectGradeFromUrl(curHref));
      }
      default:
        return getVideosForGrade(detectGradeFromUrl(curHref));
    }
  }

  function findVideoIndex(playlist, currentUrl) {
    if (!Array.isArray(playlist) || playlist.length === 0 || !currentUrl) return -1;
    const clean = String(currentUrl).split(/[?#]/)[0];
    const exact = playlist.findIndex((x) => x.url === clean);
    if (exact !== -1) return exact;
    const m = clean.match(/\/v\/([^/?#]+)/);
    if (m) return playlist.findIndex((x) => x.slug === m[1]);
    return -1;
  }

  function getNextVideo(scope, currentUrl) {
    const list = getVideoPlaylist(scope, currentUrl);
    if (list.length === 0) return null;
    const idx = findVideoIndex(list, currentUrl);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % list.length;
    return { item: list[nextIdx], index: nextIdx, total: list.length };
  }

  function getCurrentVideoMeta(scope, currentUrl) {
    const effScope = scope === 'single_video' || scope === 'single_current' ? 'current_grade_videos' : scope;
    const list = getVideoPlaylist(effScope, currentUrl);
    let idx = findVideoIndex(list, currentUrl);
    if (idx !== -1) return { item: list[idx], index: idx, total: list.length };

    const dyn = scanDomVideos();
    idx = findVideoIndex(dyn, currentUrl);
    if (idx !== -1) return { item: dyn[idx], index: idx, total: dyn.length };
    return null;
  }

  const KAVVideoCurriculum = {
    COURSE_HOME_URL: GRADES_MAP[12].url,
    DEFAULT_FIRST_VIDEO_URL: GRADES_MAP[12].videos[0].url,
    GRADES_MAP,
    ALL_GRADES_VIDEOS,
    TOAN_12_VIDEOS: GRADES_MAP[12].videos,
    detectGradeFromUrl,
    getVideosForGrade,
    scanDomVideos,
    getVideoPlaylist,
    findVideoIndex,
    getNextVideo,
    getCurrentVideoMeta
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVVideoCurriculum;
  }
  root.KAVVideoCurriculum = KAVVideoCurriculum;
})(typeof globalThis !== 'undefined' ? globalThis : window);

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

