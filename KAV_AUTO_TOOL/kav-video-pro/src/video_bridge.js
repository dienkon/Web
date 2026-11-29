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
