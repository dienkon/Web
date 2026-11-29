/**
 * KAV Auto Study v6.0 - MAIN World Bridge (src/page_bridge.js)
 * Runs at document_start in page MAIN world to:
 *  1. Passively capture read-only Perseus itemDataAnswerless / itemData from Khan Academy GraphQL responses.
 *  2. Decode MathJax v3 CHTML (including nested <mjx-mfrac> -> <mjx-dbox> -> <mjx-den>), KaTeX & React Fiber.
 *  3. Enter expressions into MathQuill (.mq-editable-field) / Perseus React state & extract clean hint conclusions.
 */
(function () {
  'use strict';

  if (window.__KAV_PAGE_BRIDGE_LOADED__) return;
  window.__KAV_PAGE_BRIDGE_LOADED__ = true;

  const MIN_HASH_SEED_CHARS = 15;

  // =========================================================================
  // 0. Passive Read-Only Perseus GraphQL Capture (document_start)
  // =========================================================================
  const capturedPerseusById = new Map();
  const capturedPerseusList = [];
  const MAX_CAPTURED_ITEMS = 250;

  function registerCapturedPerseusItem(itemId, containerObj) {
    if (!containerObj || typeof containerObj !== 'object') return;
    const q = containerObj.question;
    if (!q || typeof q.content !== 'string' || !q.content.trim()) return;

    const cleanId = typeof itemId === 'string' && itemId.trim() ? itemId.trim() : '';
    const entry = {
      itemId: cleanId,
      question: q,
      hints: Array.isArray(containerObj.hints) ? containerObj.hints : [],
      capturedAt: Date.now()
    };

    if (cleanId) {
      capturedPerseusById.set(cleanId, entry);
    }

    const existingIdx = capturedPerseusList.findIndex(
      (x) => (cleanId && x.itemId === cleanId) || x.question.content === q.content
    );
    if (existingIdx !== -1) {
      capturedPerseusList.splice(existingIdx, 1);
    }
    capturedPerseusList.push(entry);
    if (capturedPerseusList.length > MAX_CAPTURED_ITEMS) {
      capturedPerseusList.shift();
    }
  }

  function tryParsePerseusJsonString(rawStr) {
    if (typeof rawStr !== 'string') return null;
    const trimmed = rawStr.trim();
    if (trimmed.length < 10 || trimmed[0] !== '{') return null;
    if (!trimmed.includes('"question"') && !trimmed.includes('"itemData')) return null;
    try {
      return JSON.parse(trimmed);
    } catch (_) {
      return null;
    }
  }

  function harvestPerseusItemsFromGraphQL(node, inheritedId = '', depth = 0, seen = new WeakSet()) {
    if (!node || depth > 14) return;

    if (typeof node === 'string') {
      const parsed = tryParsePerseusJsonString(node);
      if (parsed) harvestPerseusItemsFromGraphQL(parsed, inheritedId, depth + 1, seen);
      return;
    }

    if (typeof node !== 'object') return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) {
        harvestPerseusItemsFromGraphQL(item, inheritedId, depth + 1, seen);
      }
      return;
    }

    const localId =
      (typeof node.id === 'string' && node.id) ||
      (typeof node.itemId === 'string' && node.itemId) ||
      (typeof node.assessmentItem?.id === 'string' && node.assessmentItem.id) ||
      inheritedId;

    if (node.question && typeof node.question.content === 'string' && node.question.content.trim()) {
      registerCapturedPerseusItem(localId, node);
    }

    for (const field of ['itemDataAnswerless', 'itemData', 'data']) {
      const val = node[field];
      if (typeof val === 'string') {
        const parsed = tryParsePerseusJsonString(val);
        if (parsed) harvestPerseusItemsFromGraphQL(parsed, localId, depth + 1, seen);
      } else if (val && typeof val === 'object') {
        harvestPerseusItemsFromGraphQL(val, localId, depth + 1, seen);
      }
    }

    for (const key of Object.keys(node)) {
      if (key === 'itemDataAnswerless' || key === 'itemData' || key === 'data' || key === 'question') continue;
      const child = node[key];
      if (child && (typeof child === 'object' || typeof child === 'string')) {
        harvestPerseusItemsFromGraphQL(child, localId, depth + 1, seen);
      }
    }
  }

  // =========================================================================
  // 0b. Passive KAV Full Progress Tracker (Videos + Articles + Exercises + Mastery %)
  // =========================================================================
  const kavVideoProgressMap = new Map(); // slugOrId -> { completed, secondsWatched, lastSecondWatched, duration, points, updatedAt }
  const kavItemProgressMap = new Map(); // slug -> { slug, kind, completed, pct, status, label, masteryPoints, maxMasteryPoints, source, updatedAt }
  const kavIdToMetaMap = new Map(); // contentId or progressKey -> { slug, kind, title, url, chapter }
  const kavProgressKeyToSlug = new Map(); // progressKey (e.g. "ex0ab01753") -> { slug, kind, title }
  const kavArticleProgressMap = new Map(); // slug -> { pingCount, completed, updatedAt }
  const kavCourseCatalogMap = new Map(); // coursePath -> Array<{ chapter, kind, slug, title, url, contentId }>
  const capturedGqlTemplates = {}; // opName -> { url, headers, body }
  let kavCourseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
  let kavCurrentAccount = {
    key: '',
    kaid: '',
    username: '',
    nickname: '',
    label: '',
    isLoggedIn: false,
    updatedAt: 0
  };
  let pendingVideoMutations = 0;
  let lastSidebarToggleAttemptMs = 0;
  let origFetchRef = null;

  function resetInMemoryProgressForAccountSwitch(reasonLabel = '') {
    kavItemProgressMap.clear();
    kavVideoProgressMap.clear();
    kavArticleProgressMap.clear();
    kavCourseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
    for (const op of ['courseProgressQuery', 'unitProgressForSubject', 'SkillsToProficient_CourseProficiency']) {
      delete capturedGqlTemplates[op];
    }
    if (reasonLabel) {
      emitBridgeLog('GQL', `👤 Đã xóa cache tiến độ RAM khi chuyển tài khoản → ${reasonLabel}`);
    }
  }

  function buildAccountKey({ kaid = '', username = '', nickname = '', isLoggedIn = false } = {}) {
    const cleanKaid = String(kaid || '').trim();
    const cleanUser = String(username || '').trim();
    const cleanNick = String(nickname || '').trim();
    if (!isLoggedIn) {
      return cleanKaid ? `guest:${cleanKaid}` : 'guest';
    }
    if (cleanKaid) return cleanKaid;
    if (cleanUser) return `user:${cleanUser.toLowerCase()}`;
    if (cleanNick) return `name:${cleanNick.toLowerCase()}`;
    return 'logged_in';
  }

  function updateDetectedAccount(patch = {}) {
    const prevKey = kavCurrentAccount.key;
    const isLoggedIn = typeof patch.isLoggedIn === 'boolean' ? patch.isLoggedIn : kavCurrentAccount.isLoggedIn;
    const kaid = String(patch.kaid || '').trim() || (isLoggedIn === kavCurrentAccount.isLoggedIn ? kavCurrentAccount.kaid : '');
    const username = String(patch.username || '').trim() || (kaid && kaid === kavCurrentAccount.kaid ? kavCurrentAccount.username : '');
    const nickname = String(patch.nickname || '').trim() || (kaid && kaid === kavCurrentAccount.kaid ? kavCurrentAccount.nickname : '');

    // Don't overwrite a concrete kaid with an empty key during transient DOM states
    const nextKey = buildAccountKey({ kaid, username, nickname, isLoggedIn });
    if (!nextKey || (nextKey === 'logged_in' && prevKey && prevKey.startsWith('kaid_') && isLoggedIn)) {
      return kavCurrentAccount;
    }

    const label = !isLoggedIn
      ? 'Khách (Chưa đăng nhập)'
      : nickname || username || (kaid ? `Acc ${kaid.slice(-6)}` : 'Tài khoản KAV');

    const changed = Boolean(prevKey && nextKey !== prevKey);
    kavCurrentAccount = {
      key: nextKey,
      kaid,
      username,
      nickname,
      label,
      isLoggedIn,
      updatedAt: Date.now()
    };

    if (changed) {
      resetInMemoryProgressForAccountSwitch(`${label} (${nextKey})`);
      try {
        window.postMessage(
          { source: 'kav-account-changed', prevKey, account: { ...kavCurrentAccount } },
          '*'
        );
      } catch (_) {}
    }
    return kavCurrentAccount;
  }

  function detectCurrentAccountIdentity() {
    let isLoggedIn = detectKavLoggedIn();
    let kaid = '';
    let username = '';
    let nickname = '';

    // 1. Check window.KA profile globals
    try {
      const ka = window.KA;
      if (ka) {
        if (typeof ka.kaid === 'string' && ka.kaid) kaid = ka.kaid;
        const p = ka._userProfileData || ka.userProfileData || ka.user;
        if (p && typeof p === 'object') {
          if (typeof p.kaid === 'string' && p.kaid) kaid = p.kaid;
          if (typeof p.username === 'string' && p.username) username = p.username;
          if (typeof p.nickname === 'string' && p.nickname) nickname = p.nickname;
        }
      }
    } catch (_) {}

    // 2. Check Apollo Client in-memory cache (`User:kaid_...`, `ROOT_QUERY.user`)
    try {
      const apollo = window.__APOLLO_CLIENT__ || window.apolloClient;
      const rawCache = apollo?.cache
        ? (typeof apollo.cache.extract === 'function' ? apollo.cache.extract() : apollo.cache.data?.data)
        : null;
      if (rawCache && typeof rawCache === 'object') {
        const userKeys = Object.keys(rawCache).filter((k) => /^User:kaid_/i.test(k));
        for (const uk of userKeys) {
          const uObj = rawCache[uk];
          if (!uObj || typeof uObj !== 'object') continue;
          if (typeof uObj.kaid === 'string' && uObj.kaid) kaid = uObj.kaid;
          else if (!kaid) kaid = uk.replace(/^User:/i, '');
          if (typeof uObj.username === 'string' && uObj.username) username = uObj.username;
          if (typeof uObj.nickname === 'string' && uObj.nickname) nickname = uObj.nickname;
          if (uObj.isPhantom === true) isLoggedIn = false;
          else if (uObj.isPhantom === false || username || nickname) isLoggedIn = true;
        }
      }
    } catch (_) {}

    // 3. Check Navbar DOM for logged-in username/nickname vs #login-or-signup
    try {
      const loginEl = document.querySelector('#login-or-signup, nav a[href^="/login"], header a[href^="/login"]');
      if (loginEl && isVisible(loginEl)) {
        isLoggedIn = false;
      } else {
        const profBtn = document.querySelector(
          '[data-testid="header-profile-button"], [data-testid*="user-dropdown"], header a[href*="/profile/"], nav[aria-label="tiêu đề trang"] a[href*="/profile/"]'
        );
        if (profBtn && isVisible(profBtn)) {
          isLoggedIn = true;
          const pTxt = (profBtn.innerText || profBtn.textContent || '').replace(/\s+/g, ' ').trim();
          if (pTxt && pTxt.length <= 40 && !/đăng nhập|đăng ký|khám phá|tìm kiếm|quyên góp/i.test(pTxt)) {
            if (!nickname) nickname = pTxt;
          }
          const href = String(profBtn.getAttribute?.('href') || '');
          const um = href.match(/\/profile\/([^/?#]+)/);
          if (um && um[1] && um[1] !== 'me') {
            if (/^kaid_/i.test(um[1]) && !kaid) kaid = um[1];
            else if (!username) username = um[1];
          }
        }
      }
    } catch (_) {}

    return updateDetectedAccount({ kaid, username, nickname, isLoggedIn });
  }

  function emitBridgeLog(tag, msg) {
    try {
      window.postMessage({ source: 'kav-bridge-log', tag, msg: String(msg || ''), ts: Date.now() }, '*');
    } catch (_) {}
  }

  function getCurrentVideoSlug() {
    const m = String(location.pathname || '').match(/\/v\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  function getCurrentArticleSlug() {
    const m = String(location.pathname || '').match(/\/a\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  function getCurrentItemSlugAndKind() {
    const m = String(location.pathname || '').match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
    return m ? { kind: m[1], slug: m[2] } : { kind: 'overview', slug: '' };
  }

  function normalizeMasteryStatus(rawStatus, explicitPct = null, explicitCompleted = false) {
    const st = String(rawStatus || '').toUpperCase().trim();
    let status = 'UNSTARTED';
    let pct = 0;
    let label = 'Chưa bắt đầu';
    let completed = Boolean(explicitCompleted);

    if (
      st === 'UNFAMILIAR' ||
      st === 'UNSTARTED' ||
      st === 'NOT_STARTED' ||
      st.includes('UNFAMILIAR') ||
      st.includes('CHƯA BẮT ĐẦU') ||
      st.includes('CHƯA QUEN THUỘC')
    ) {
      status = 'UNSTARTED';
      pct = 0;
      label = 'Chưa bắt đầu';
      completed = false;
    } else if (st === 'MASTERED' || st.includes('MASTERED') || st.includes('THÀNH THẠO')) {
      status = 'MASTERED';
      pct = 100;
      label = 'Thành thạo';
      completed = true;
    } else if (st === 'PROFICIENT' || st.includes('PROFICIENT') || st.includes('ĐÃ LÀM ĐƯỢC') || st === 'COMPLETE' || st === 'COMPLETED' || st === 'DONE') {
      status = 'PROFICIENT';
      pct = 100;
      label = 'Đã hoàn thành';
      completed = true;
    } else if (st === 'FAMILIAR' || (st.includes('FAMILIAR') && !st.includes('UNFAMILIAR')) || st.includes('QUEN THUỘC')) {
      status = 'FAMILIAR';
      pct = 75;
      label = 'Quen thuộc';
    } else if (st === 'ATTEMPTED' || st.includes('ATTEMPTED') || st.includes('ĐÃ THỬ') || st === 'IN_PROGRESS' || st === 'STARTED') {
      status = 'ATTEMPTED';
      pct = 40;
      label = 'Đã thử';
    } else if (completed) {
      status = 'COMPLETE';
      pct = 100;
      label = 'Đã hoàn thành';
    }

    if (typeof explicitPct === 'number' && Number.isFinite(explicitPct) && explicitPct >= 0) {
      pct = Math.max(0, Math.min(100, Math.round(explicitPct)));
      if (pct >= 100) {
        completed = true;
        if (status === 'UNSTARTED' || status === 'ATTEMPTED') {
          status = 'MASTERED';
          label = 'Thành thạo';
        }
      } else {
        completed = false;
      }
    }
    return { status, pct, label, completed };
  }

  function upsertKavItemProgress(slugOrId, patch, { authoritative = false } = {}) {
    if (!slugOrId) return;
    let slug = String(slugOrId).trim();
    const meta = kavIdToMetaMap.get(slug) || kavProgressKeyToSlug.get(slug);
    if (meta && meta.slug) slug = meta.slug;

    const prev = kavItemProgressMap.get(slug) || {
      slug,
      kind: patch.kind || meta?.kind || '',
      completed: false,
      pct: 0,
      status: 'UNSTARTED',
      label: 'Chưa bắt đầu',
      masteryPoints: 0,
      maxMasteryPoints: 0,
      source: '',
      updatedAt: 0
    };

    const rawPct =
      typeof patch.pct === 'number' && Number.isFinite(patch.pct)
        ? Math.max(0, Math.min(100, Math.round(patch.pct)))
        : null;

    let nextPct;
    let nextCompleted;
    let nextStatus;
    let nextLabel;

    if (authoritative) {
      nextPct = rawPct !== null ? rawPct : (patch.completed ? 100 : 0);
      nextCompleted = Boolean(patch.completed || nextPct >= 100);
      nextStatus = patch.status || (nextCompleted ? 'COMPLETE' : 'UNSTARTED');
      nextLabel = patch.label || (nextCompleted ? 'Đã hoàn thành' : 'Chưa bắt đầu');
    } else {
      nextPct = rawPct !== null ? Math.max(prev.pct || 0, rawPct) : (prev.pct || 0);
      nextCompleted = Boolean(prev.completed || patch.completed || nextPct >= 100);
      const rank = { UNSTARTED: 0, ATTEMPTED: 1, FAMILIAR: 2, COMPLETE: 3, PROFICIENT: 4, MASTERED: 5 };
      nextStatus =
        (rank[patch.status] ?? 0) >= (rank[prev.status] ?? 0)
          ? patch.status || prev.status
          : prev.status;
      nextLabel =
        (rank[patch.status] ?? 0) >= (rank[prev.status] ?? 0) && patch.label
          ? patch.label
          : prev.label;
    }

    const rec = {
      slug,
      kind: patch.kind || prev.kind || meta?.kind || '',
      completed: nextCompleted,
      pct: nextCompleted ? Math.max(nextPct, 100) : nextPct,
      status: nextCompleted && nextStatus === 'UNSTARTED' ? 'COMPLETE' : nextStatus,
      label: nextCompleted && nextLabel === 'Chưa bắt đầu' ? 'Đã hoàn thành' : nextLabel,
      masteryPoints: authoritative ? (Number(patch.masteryPoints) || 0) : Math.max(prev.masteryPoints || 0, Number(patch.masteryPoints) || 0),
      maxMasteryPoints: authoritative ? (Number(patch.maxMasteryPoints) || 0) : Math.max(prev.maxMasteryPoints || 0, Number(patch.maxMasteryPoints) || 0),
      source: patch.source || prev.source,
      updatedAt: Date.now()
    };
    kavItemProgressMap.set(slug, rec);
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
    const next = {
      completed: Boolean(prev.completed || patch.completed),
      secondsWatched: Math.max(prev.secondsWatched || 0, Number(patch.secondsWatched) || 0),
      lastSecondWatched: Math.max(prev.lastSecondWatched || 0, Number(patch.lastSecondWatched) || 0),
      duration: Math.max(prev.duration || 0, Number(patch.duration) || 0),
      points: Math.max(prev.points || 0, Number(patch.points) || 0),
      updatedAt: Date.now()
    };
    kavVideoProgressMap.set(key, next);
    const pct = next.completed ? 100 : (next.duration > 5 ? Math.min(99, Math.round((next.secondsWatched / (next.duration * 0.92)) * 100)) : 0);
    upsertKavItemProgress(key, {
      kind: 'v',
      completed: next.completed,
      pct,
      status: next.completed ? 'COMPLETE' : pct > 0 ? 'ATTEMPTED' : 'UNSTARTED',
      label: next.completed ? 'Đã xem 100%' : pct > 0 ? `Đang xem ${pct}%` : 'Chưa xem',
      source: 'graphql-video'
    });
  }

  function inspectOutgoingArticleGraphQLBody(rawBody, reqUrl) {
    const u = String(reqUrl || '');
    const str = typeof rawBody === 'string' ? rawBody : '';
    const isArtMut =
      /updateUserArticleProgress|ArticleProgress/i.test(u) ||
      str.includes('updateUserArticleProgress') ||
      (u.includes('bigbingo/mark_conversions') && u.includes('activity=READING'));
    if (!isArtMut) return false;
    const slug = getCurrentArticleSlug();
    if (slug) {
      const prev = kavArticleProgressMap.get(slug) || { pingCount: 0, completed: false, updatedAt: 0 };
      const isReadingConv = u.includes('activity=READING');
      const next = {
        pingCount: prev.pingCount + 1,
        completed: Boolean(prev.completed || isReadingConv || prev.pingCount >= 1),
        updatedAt: Date.now()
      };
      kavArticleProgressMap.set(slug, next);
      if (next.completed) {
        upsertKavItemProgress(slug, {
          kind: 'a',
          completed: true,
          pct: 100,
          status: 'COMPLETE',
          label: 'Đã đọc 100%',
          source: isReadingConv ? 'bigbingo-reading' : 'graphql-article'
        });
      }
      emitBridgeLog('GQL', `📖 ${isReadingConv ? 'bigbingo READING' : 'updateUserArticleProgress'} #${next.pingCount} (${slug})`);
    }
    return true;
  }

  function harvestCatalogAndProgressFromGraphQL(node, reqUrl = '', depth = 0, seen = new WeakSet(), ctxChapter = 0) {
    if (!node || typeof node !== 'object' || depth > 16) return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) harvestCatalogAndProgressFromGraphQL(item, reqUrl, depth + 1, seen, ctxChapter);
      return;
    }

    // 0. Detect KAV user identity (`kaid`, `username`, `nickname`) FIRST so account switches clear old RAM progress before writing new progress!
    if (
      (typeof node.kaid === 'string' && /^kaid_/i.test(node.kaid)) ||
      (node.__typename === 'User' && typeof node.id === 'string' && /^kaid_/i.test(node.id))
    ) {
      const detectedKaid = typeof node.kaid === 'string' && node.kaid ? node.kaid : node.id;
      const isLoggedIn =
        node.isPhantom === true
          ? false
          : node.isPhantom === false || Boolean(node.username || node.nickname)
            ? true
            : detectKavLoggedIn();
      updateDetectedAccount({
        kaid: detectedKaid,
        username: typeof node.username === 'string' ? node.username : '',
        nickname: typeof node.nickname === 'string' ? node.nickname : '',
        isLoggedIn
      });
    }

    // 1. Register id & progressKey <-> slug metadata from ContentRouteCourseData / Lesson / Exercise / Video / Article nodes
    const rawUrl = typeof node.urlWithinCurationNode === 'string'
      ? node.urlWithinCurationNode
      : typeof node.relativeUrl === 'string'
        ? node.relativeUrl
        : typeof node.kaUrl === 'string'
          ? node.kaUrl
          : typeof node.url === 'string'
            ? node.url
            : '';
    const urlKindSlug = rawUrl.match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
    const nodeId = typeof node.id === 'string' ? node.id : (typeof node.contentId === 'string' ? node.contentId : '');
    const nodeProgressKey = typeof node.progressKey === 'string' ? node.progressKey : '';
    const nodeSlug = (urlKindSlug && urlKindSlug[2]) || (typeof node.slug === 'string' ? node.slug : '');
    const nodeKind =
      (urlKindSlug && urlKindSlug[1]) ||
      (node.__typename === 'Video' ? 'v' : node.__typename === 'Article' ? 'a' : node.__typename === 'Exercise' ? 'e' : node.__typename === 'TopicQuiz' ? 'quiz' : node.__typename === 'TopicUnitTest' ? 'test' : '') ||
      (nodeProgressKey && /^ex/i.test(nodeProgressKey) ? 'e' : '');

    if (nodeSlug && nodeKind) {
      const metaEntry = {
        slug: nodeSlug,
        kind: nodeKind,
        title: node.translatedTitle || node.title || nodeSlug,
        url: rawUrl.startsWith('http') ? rawUrl : rawUrl ? `${location.origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}` : '',
        chapter: ctxChapter
      };
      if (nodeId) kavIdToMetaMap.set(nodeId, metaEntry);
      if (nodeProgressKey) {
        kavProgressKeyToSlug.set(nodeProgressKey, metaEntry);
        kavIdToMetaMap.set(nodeProgressKey, metaEntry);
      }
    }

    // 2a. Capture courseProgressQuery / SkillsToProficient_CourseProficiency `masteryMap`
    // Supports BOTH array `[{ progressKey, status }]` AND object map `{ ex0ab01753: 'mastered' | { status } }` — AUTHORITATIVE (includes 0% unfamiliar!)
    if (node.masteryMap && typeof node.masteryMap === 'object') {
      const entries = Array.isArray(node.masteryMap)
        ? node.masteryMap
            .filter((mm) => mm && typeof mm === 'object' && mm.progressKey)
            .map((mm) => [mm.progressKey, mm.status || 'UNSTARTED'])
        : Object.entries(node.masteryMap).map(([pk, val]) => [
            pk,
            typeof val === 'string' ? val : val?.status || val?.masteryStatus || 'UNSTARTED'
          ]);
      for (const [pk, rawSt] of entries) {
        if (!pk) continue;
        const norm = normalizeMasteryStatus(rawSt || 'UNSTARTED', null, false);
        const mapped = kavProgressKeyToSlug.get(pk) || kavIdToMetaMap.get(pk);
        const targetSlug = mapped?.slug || pk;
        upsertKavItemProgress(
          targetSlug,
          {
            kind: mapped?.kind || 'e',
            completed: norm.completed,
            pct: norm.pct,
            status: norm.status,
            label: norm.label,
            source: 'graphql-mastery-map'
          },
          { authoritative: true }
        );
      }
    }

    // 2b. Capture course / unit mastery summary (`currentMasteryV2`, `currentMastery`, `masteryPercentage`, `currentMasteryPoints`)
    if (node.currentMasteryV2 && typeof node.currentMasteryV2 === 'object') {
      const m2 = node.currentMasteryV2;
      const pts = Number(m2.pointsEarned || 0);
      const totalSkills = Number(m2.skillsTotal || 0);
      const maxPts = Number(m2.pointsAvailable || m2.pointsPossible || (totalSkills > 0 ? totalSkills * 100 : 0));
      if (maxPts > 0) {
        kavCourseMasteryInfo.pct = Math.max(0, Math.min(100, Math.round((pts / maxPts) * 100)));
        kavCourseMasteryInfo.points = pts;
        kavCourseMasteryInfo.maxPoints = maxPts;
        kavCourseMasteryInfo.updatedAt = Date.now();
      }
    }
    if (node.currentMastery && typeof node.currentMastery === 'object') {
      const cm = node.currentMastery;
      const pts = Number(cm.pointsEarned || 0);
      const maxPts = Number(cm.pointsAvailable || cm.pointsPossible || 0);
      const pct =
        typeof cm.percentage === 'number'
          ? Math.round(cm.percentage <= 1 ? cm.percentage * 100 : cm.percentage)
          : maxPts > 0
            ? Math.round((pts / maxPts) * 100)
            : null;
      const uk = String(node.curationNode?.id || node.unitId || node.id || '');
      const isUnit = Boolean(node.unitId || (node.__typename || '').toLowerCase().includes('unit'));
      if (pct !== null) {
        if (isUnit && uk) {
          kavCourseMasteryInfo.units[uk] = { pct, points: pts, maxPoints: maxPts };
          kavCourseMasteryInfo.updatedAt = Date.now();
        } else {
          kavCourseMasteryInfo.pct = pct;
          kavCourseMasteryInfo.points = pts;
          kavCourseMasteryInfo.maxPoints = maxPts;
          kavCourseMasteryInfo.updatedAt = Date.now();
        }
      }
    }
    if (
      typeof node.masteryPercentage === 'number' ||
      (typeof node.currentMasteryPoints === 'number' && typeof node.possibleMasteryPoints === 'number' && node.possibleMasteryPoints > 0)
    ) {
      const pts = Number(node.currentMasteryPoints ?? node.masteryPoints ?? 0);
      const maxPts = Number(node.possibleMasteryPoints ?? node.maxMasteryPoints ?? 0);
      const pct =
        typeof node.masteryPercentage === 'number'
          ? Math.round(node.masteryPercentage <= 1 ? node.masteryPercentage * 100 : node.masteryPercentage)
          : maxPts > 0
            ? Math.round((pts / maxPts) * 100)
            : null;
      const isUnit = Boolean(node.unitId || (node.__typename || '').toLowerCase().includes('unit'));
      if (isUnit && (node.unitId || node.id || node.slug)) {
        const uk = String(node.unitId || node.slug || node.id);
        kavCourseMasteryInfo.units[uk] = { pct, points: pts, maxPoints: maxPts };
        kavCourseMasteryInfo.updatedAt = Date.now();
      } else if (pct !== null && (maxPts >= 1000 || !kavCourseMasteryInfo.maxPoints || maxPts >= kavCourseMasteryInfo.maxPoints)) {
        kavCourseMasteryInfo.pct = pct;
        kavCourseMasteryInfo.points = pts;
        kavCourseMasteryInfo.maxPoints = maxPts;
        kavCourseMasteryInfo.updatedAt = Date.now();
      }
    }

    // 3. Harvest per-item progress (Exercises, Quizzes, Unit Tests, Articles, Videos!)
    const rawStatus =
      node.masteryStatus ||
      node.proficiency ||
      node.completionStatus ||
      node.progressStatus ||
      node.status ||
      '';
    const hasProgressFields =
      Boolean(rawStatus) ||
      node.completed === true ||
      node.isCompleted === true ||
      node.complete === true ||
      typeof node.bestScore === 'number' ||
      typeof node.percentComplete === 'number' ||
      typeof node.masteryPoints === 'number';

    if (hasProgressFields) {
      const targetKey = nodeSlug || nodeId || (node.content?.slug || node.content?.id || node.exerciseId || node.articleId || node.videoId || '');
      if (targetKey && !/^(?:course|unit|topic)_/i.test(targetKey)) {
        let explicitPct = null;
        if (typeof node.percentComplete === 'number') {
          explicitPct = node.percentComplete <= 1 ? node.percentComplete * 100 : node.percentComplete;
        } else if (typeof node.bestScore === 'number' && typeof node.numQuestions === 'number' && node.numQuestions > 0) {
          explicitPct = (node.bestScore / node.numQuestions) * 100;
        } else if (typeof node.bestScore === 'number' && node.bestScore <= 1 && node.bestScore > 0) {
          explicitPct = node.bestScore * 100;
        } else if (typeof node.masteryPoints === 'number' && typeof node.maxMasteryPoints === 'number' && node.maxMasteryPoints > 0) {
          explicitPct = (node.masteryPoints / node.maxMasteryPoints) * 100;
        }
        const norm = normalizeMasteryStatus(rawStatus, explicitPct, Boolean(node.completed || node.isCompleted || node.complete));
        const inferredKind =
          nodeKind ||
          (node.articleId || /article/i.test(reqUrl) || /article/i.test(node.__typename || '') ? 'a' : '') ||
          (node.videoId || /video/i.test(reqUrl) || /video/i.test(node.__typename || '') ? 'v' : '') ||
          (node.exerciseId || /exercise|practice|proficiency/i.test(node.__typename || '') ? 'e' : '');

        if (norm.completed || norm.pct > 0 || norm.status !== 'UNSTARTED') {
          upsertKavItemProgress(targetKey, {
            kind: inferredKind,
            completed: norm.completed,
            pct: norm.pct,
            status: norm.status,
            label: norm.label,
            masteryPoints: node.masteryPoints || 0,
            maxMasteryPoints: node.maxMasteryPoints || 0,
            source: 'graphql'
          });
        }
      }
    }

    // Special: direct updateUserArticleProgress response
    if (/updateUserArticleProgress/i.test(reqUrl) || node.updateUserArticleProgress) {
      const curArtSlug = getCurrentArticleSlug();
      if (curArtSlug) {
        const rec = kavArticleProgressMap.get(curArtSlug) || { pingCount: 0, completed: false, updatedAt: 0 };
        rec.pingCount = Math.max(1, rec.pingCount);
        if (rec.pingCount >= 2 || node.updateUserArticleProgress?.userArticleProgress?.completed) {
          rec.completed = true;
          upsertKavItemProgress(curArtSlug, {
            kind: 'a',
            completed: true,
            pct: 100,
            status: 'COMPLETE',
            label: 'Đã đọc 100%',
            source: 'graphql-article'
          });
        }
        rec.updatedAt = Date.now();
        kavArticleProgressMap.set(curArtSlug, rec);
      }
    }

    // Track unit index when walking `units` array in ContentRouteCourseData
    if (Array.isArray(node.units)) {
      node.units.forEach((u, idx) => {
        harvestCatalogAndProgressFromGraphQL(u, reqUrl, depth + 1, seen, idx + 1);
      });
    }

    for (const k of Object.keys(node)) {
      if (k === 'units') continue;
      const child = node[k];
      if (child && typeof child === 'object') {
        harvestCatalogAndProgressFromGraphQL(child, reqUrl, depth + 1, seen, ctxChapter);
      }
    }
  }

  function captureReadOnlyGqlTemplate(reqUrl, reqInit) {
    try {
      const u = String(reqUrl || '');
      const opMatch = u.match(/\/api\/internal\/graphql\/([A-Za-z0-9_]+)/);
      if (!opMatch) return;
      const opName = opMatch[1];
      if (
        ['courseProgressQuery', 'unitProgressForSubject', 'SkillsToProficient_CourseProficiency', 'ContentRouteCourseData'].includes(opName)
      ) {
        capturedGqlTemplates[opName] = {
          url: u,
          method: (reqInit?.method || 'GET').toUpperCase(),
          body: typeof reqInit?.body === 'string' ? reqInit.body : null,
          headers: reqInit?.headers && typeof reqInit.headers === 'object' ? { ...reqInit.headers } : null,
          capturedAt: Date.now()
        };
      }
    } catch (_) {}
  }

  function inspectOutgoingVideoGraphQLBody(rawBody, reqUrl) {
    if (!rawBody) return false;
    const str = typeof rawBody === 'string' ? rawBody : '';
    if (!str) return false;
    const isVideoMut =
      (reqUrl && /VideoProgress|LogVideo/i.test(reqUrl)) ||
      str.includes('updateUserVideoProgress') ||
      str.includes('secondsWatched') ||
      str.includes('lastSecondWatched');
    if (!isVideoMut) return false;

    try {
      const parsed = JSON.parse(str);
      const vars = parsed?.variables?.input || parsed?.variables || {};
      const sec = Number(vars.secondsWatched ?? vars.seconds_watched ?? 0);
      const lastSec = Number(vars.lastSecondWatched ?? vars.last_second_watched ?? 0);
      const dur = Number(vars.durationSeconds ?? vars.duration_seconds ?? 0);
      const cid = String(vars.contentId || vars.videoId || '');
      const slug = getCurrentVideoSlug();
      const nearEnd = dur > 5 && sec >= dur * 0.9 && lastSec >= dur * 0.9;
      if (slug) upsertKavVideoRecord(slug, { secondsWatched: sec, lastSecondWatched: lastSec, duration: dur, completed: nearEnd });
      if (cid) upsertKavVideoRecord(cid, { secondsWatched: sec, lastSecondWatched: lastSec, duration: dur, completed: nearEnd });
      emitBridgeLog('GQL', `↗ updateUserVideoProgress: watched=${Math.round(sec)}s, last=${Math.round(lastSec)}s/${Math.round(dur)}s`);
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

    const hasVideoSignals =
      explicitComplete ||
      secWatched > 0 ||
      pts > 0 ||
      node.__typename?.toLowerCase?.().includes('video');

    if (hasVideoSignals) {
      let itemSlug = '';
      if (typeof node.slug === 'string') itemSlug = node.slug;
      else if (typeof node.kaUrl === 'string' || typeof node.url === 'string') {
        const um = String(node.kaUrl || node.url).match(/\/v\/([^/?#]+)/);
        if (um) itemSlug = um[1];
      } else if (typeof node.content?.slug === 'string') {
        itemSlug = node.content.slug;
      }

      const itemId = String(node.contentId || node.videoId || node.id || node.content?.id || '');
      const isDirectVideoMutation =
        /updateUserVideoProgress|VideoProgress/i.test(reqUrl) ||
        Boolean(node.updateUserVideoProgress) ||
        node.__typename?.toLowerCase?.().includes('videoprogress');

      const curSlug = getCurrentVideoSlug();
      const targetSlug = itemSlug || (isDirectVideoMutation ? curSlug : '');

      if (targetSlug) {
        upsertKavVideoRecord(targetSlug, {
          completed: explicitComplete,
          secondsWatched: secWatched,
          lastSecondWatched: lastSec,
          duration: dur,
          points: pts
        });
      }
      if (itemId) {
        upsertKavVideoRecord(itemId, {
          completed: explicitComplete,
          secondsWatched: secWatched,
          lastSecondWatched: lastSec,
          duration: dur,
          points: pts
        });
      }
    }

    for (const k of Object.keys(node)) {
      const child = node[k];
      if (child && typeof child === 'object') {
        harvestKavVideoProgressFromGraphQL(child, reqUrl, depth + 1, seen);
      }
    }
  }

  function isKhanGraphQLUrl(urlStr) {
    if (!urlStr || typeof urlStr !== 'string') return false;
    return (
      urlStr.includes('/api/internal/graphql/') ||
      urlStr.includes('/api/internal/_mt/graphql/') ||
      urlStr.includes('/api/internal/') ||
      urlStr.includes('getAssessmentItem') ||
      urlStr.includes('getOrCreatePracticeTask') ||
      urlStr.includes('getPracticeTask') ||
      urlStr.includes('PracticeTask') ||
      urlStr.includes('VideoProgress') ||
      urlStr.includes('ArticleProgress') ||
      urlStr.includes('courseProgress') ||
      urlStr.includes('unitProgress')
    );
  }

  function installPassiveGraphQLCapture() {
    if (window.__KAV_GRAPHQL_CAPTURE_INSTALLED__) return;
    window.__KAV_GRAPHQL_CAPTURE_INSTALLED__ = true;

    try {
      if (typeof window.fetch === 'function') {
        const origFetch = window.fetch;
        origFetchRef = origFetch;
        window.fetch = function (...args) {
          let reqUrl = '';
          let reqBody = '';
          try {
            const first = args[0];
            reqUrl = typeof first === 'string' ? first : first?.url || '';
            reqBody = typeof args[1]?.body === 'string' ? args[1].body : '';
            captureReadOnlyGqlTemplate(reqUrl, args[1]);
          } catch (_) {}

          const isVidMut = inspectOutgoingVideoGraphQLBody(reqBody, reqUrl);
          const isArtMut = inspectOutgoingArticleGraphQLBody(reqBody, reqUrl);
          if (isVidMut) pendingVideoMutations++;

          const fetchPromise = origFetch.apply(this, args);
          if (isKhanGraphQLUrl(reqUrl) || isVidMut || isArtMut) {
            fetchPromise
              .then((resp) => {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
                try {
                  if (resp && typeof resp.clone === 'function') {
                    resp
                      .clone()
                      .json()
                      .then((json) => {
                        harvestPerseusItemsFromGraphQL(json);
                        harvestKavVideoProgressFromGraphQL(json, reqUrl);
                        harvestCatalogAndProgressFromGraphQL(json, reqUrl);
                      })
                      .catch(() => {});
                  }
                } catch (_) {}
              })
              .catch(() => {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
              });
          }
          return fetchPromise;
        };
      }
    } catch (_) {}

    try {
      if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
        const origOpen = XMLHttpRequest.prototype.open;
        const origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (method, url, ...rest) {
          try {
            this.__kavUrl = typeof url === 'string' ? url : String(url || '');
          } catch (_) {}
          return origOpen.call(this, method, url, ...rest);
        };
        XMLHttpRequest.prototype.send = function (...args) {
          let isVidMut = false;
          let isArtMut = false;
          try {
            isVidMut = inspectOutgoingVideoGraphQLBody(args[0], this.__kavUrl);
            isArtMut = inspectOutgoingArticleGraphQLBody(args[0], this.__kavUrl);
            if (isVidMut) pendingVideoMutations++;
            if (isKhanGraphQLUrl(this.__kavUrl) || isVidMut || isArtMut) {
              this.addEventListener('loadend', function () {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
              });
              this.addEventListener('load', function () {
                try {
                  let parsed = null;
                  if (this.responseType === '' || this.responseType === 'text') {
                    if (this.responseText && this.responseText[0] === '{') {
                      parsed = JSON.parse(this.responseText);
                    }
                  } else if (this.responseType === 'json' && this.response) {
                    parsed = this.response;
                  }
                  if (parsed) {
                    harvestPerseusItemsFromGraphQL(parsed);
                    harvestKavVideoProgressFromGraphQL(parsed, this.__kavUrl);
                    harvestCatalogAndProgressFromGraphQL(parsed, this.__kavUrl);
                  }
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

  installPassiveGraphQLCapture();

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getReactFiber(el) {
    if (!el) return null;
    const keys = Object.keys(el);
    for (const k of keys) {
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
        return el[k];
      }
    }
    return null;
  }

  function isInsideHintArea(el) {
    if (!el) return false;
    return Boolean(
      el.closest(
        '.perseus-hint-renderer, .perseus-hints-renderer, [data-testid*="hint"], [class*="hint-renderer"]'
      )
    );
  }

  function findQuestionRoot() {
    // Prefer Perseus renderer that is NOT a hint renderer
    const renderers = Array.from(document.querySelectorAll('.perseus-renderer, .framework-perseus'));
    for (const r of renderers) {
      if (isVisible(r) && !isInsideHintArea(r)) {
        return r;
      }
    }
    const problemArea = document.querySelector(
      '[data-testid="exercise-problem-area"], #problem-area, [role="main"], main'
    );
    return problemArea || document.body;
  }

  function findCheckAnswerButton() {
    const testIdBtn = document.querySelector(
      '[data-testid="exercise-check-answer"], [data-testid*="check-answer"], [data-test-id*="check-answer"]'
    );
    if (testIdBtn && isVisible(testIdBtn)) return testIdBtn;

    const buttons = Array.from(document.querySelectorAll('button'));
    for (const btn of buttons) {
      if (!isVisible(btn)) continue;
      const txt = (btn.innerText || btn.textContent || '').trim().toLowerCase();
      if (
        txt === 'kiểm tra kết quả' ||
        txt === 'kiểm tra' ||
        txt === 'check' ||
        txt === 'check answer'
      ) {
        return btn;
      }
    }
    return null;
  }

  function isButtonEnabled(btn) {
    if (!btn) return false;
    if (btn.disabled) return false;
    if (btn.getAttribute('aria-disabled') === 'true') return false;
    return true;
  }

  // =========================================================================
  // 1. Inspect Question LaTeX & Widget Type (Supports MathJax v3 CHTML + KaTeX + Fiber)
  // =========================================================================
  function decodeMathJaxGlyph(cp) {
    // Mathematical Italic Small a..z (U+1D44E..U+1D467), h = U+210E
    if (cp === 0x210e) return 'h';
    if (cp >= 0x1d44e && cp <= 0x1d467) return String.fromCharCode(0x61 + (cp - 0x1d44e));
    // Mathematical Italic Capital A..Z (U+1D434..U+1D44D)
    if (cp >= 0x1d434 && cp <= 0x1d44d) return String.fromCharCode(0x41 + (cp - 0x1d434));
    if (cp === 0x222b) return '\\int ';
    if (cp === 0x2212) return '-';
    if (cp === 0x2223 || cp === 0x2758 || cp === 0x007c || cp === 0xff5c) return '|';
    if (cp === 0x00d7 || cp === 0x22c5 || cp === 0x00b7) return '*';
    if (cp === 0x03c0 || cp === 0x1d70b) return '\\pi ';
    if (cp === 0x221e) return '\\infty ';
    if (cp === 0x2264) return '\\le ';
    if (cp === 0x2265) return '\\ge ';
    if (cp === 0x2032) return "'";
    return String.fromCodePoint(cp);
  }

  /**
   * Finds a descendant tag belonging directly to `ownerNode` (e.g. `<mjx-num>` or
   * `<mjx-dbox> -> <mjx-dtable> -> <mjx-dtr> -> <mjx-den>` inside `<mjx-mfrac>`)
   * WITHOUT crossing into nested `<mjx-mfrac>` / `<mjx-msqrt>` / `<mjx-mroot>` subtrees!
   */
  function findOwnMjxPart(ownerNode, targetTag, boundaryTags) {
    if (!ownerNode || !ownerNode.children) return null;
    const queue = Array.from(ownerNode.children);
    while (queue.length > 0) {
      const cur = queue.shift();
      if (!cur) continue;
      const t = (cur.tagName || '').toLowerCase();
      if (t === targetTag) return cur;
      if (boundaryTags.includes(t)) continue;
      if (cur.children && cur.children.length > 0) {
        queue.push(...Array.from(cur.children));
      }
    }
    return null;
  }

  function decodeMathJaxNode(node) {
    if (!node) return '';
    const tag = (node.tagName || '').toLowerCase();

    if (tag === 'mjx-c') {
      const clsStr = typeof node.className === 'string' ? node.className : '';
      const clsList = clsStr
        ? clsStr.split(/\s+/).filter(Boolean)
        : node.classList
          ? Array.from(node.classList)
          : [];
      for (const cls of clsList) {
        const m = cls.match(/^mjx-c([0-9A-Fa-f]+)$/);
        if (m) {
          return decodeMathJaxGlyph(parseInt(m[1], 16));
        }
      }
      return node.textContent || '';
    }
    if (tag === 'mjx-stretchy-v') {
      const cAttr = String(node.getAttribute?.('c') || '').toUpperCase();
      if (cAttr === '7C' || cAttr === '2223' || cAttr === '2758' || cAttr === '23D0') return '|';
    }
    if (tag === 'mjx-utext') {
      return node.textContent || '';
    }
    if (tag === 'mjx-mfrac') {
      // MathJax v3 CHTML nests denominator under <mjx-frac> -> <mjx-dbox> -> <mjx-dtable> -> <mjx-dtr> -> <mjx-den>
      // while numerator is under <mjx-frac> -> <mjx-num>. Never cross into nested inner <mjx-mfrac>!
      const num =
        findOwnMjxPart(node, 'mjx-num', ['mjx-mfrac', 'mjx-den']) ||
        (node.children && node.children.length >= 2 ? node.children[0] : null);
      const den =
        findOwnMjxPart(node, 'mjx-den', ['mjx-mfrac', 'mjx-num']) ||
        (node.children && node.children.length >= 2 ? node.children[1] : null);
      return `\\frac{${decodeMathJaxChildren(num)}}{${decodeMathJaxChildren(den)}}`;
    }
    if (tag === 'mjx-msup') {
      const base = node.children?.[0];
      const sup = node.children?.[1];
      return `${decodeMathJaxNode(base)}^{${decodeMathJaxNode(sup)}}`;
    }
    if (tag === 'mjx-msub') {
      const base = node.children?.[0];
      const sub = node.children?.[1];
      return `${decodeMathJaxNode(base)}_{${decodeMathJaxNode(sub)}}`;
    }
    if (tag === 'mjx-msubsup') {
      const base = node.children?.[0];
      if (node.children && node.children.length === 2 && (node.children[1]?.tagName || '').toLowerCase() === 'mjx-script') {
        const scriptEl = node.children[1];
        const kids = Array.from(scriptEl.children || []);
        const hasSpacer = kids.some((k) => (k.tagName || '').toLowerCase() === 'mjx-spacer');
        const nonSpacer = kids.filter((k) => (k.tagName || '').toLowerCase() !== 'mjx-spacer');
        if (nonSpacer.length >= 2) {
          const sup = hasSpacer ? nonSpacer[0] : nonSpacer[1];
          const sub = hasSpacer ? nonSpacer[1] : nonSpacer[0];
          return `${decodeMathJaxNode(base)}_{${decodeMathJaxNode(sub)}}^{${decodeMathJaxNode(sup)}}`;
        }
      }
      const sub = node.children?.[1];
      const sup = node.children?.[2];
      return `${decodeMathJaxNode(base)}_{${decodeMathJaxNode(sub)}}^{${decodeMathJaxNode(sup)}}`;
    }
    if (tag === 'mjx-msqrt') {
      const box = findOwnMjxPart(node, 'mjx-box', ['mjx-msqrt', 'mjx-mroot']) || node;
      return `\\sqrt{${decodeMathJaxChildren(box)}}`;
    }
    if (tag === 'mjx-mroot') {
      const root = findOwnMjxPart(node, 'mjx-root', ['mjx-msqrt', 'mjx-mroot', 'mjx-box']);
      const box = findOwnMjxPart(node, 'mjx-box', ['mjx-msqrt', 'mjx-mroot', 'mjx-root']);
      return `\\sqrt[${decodeMathJaxChildren(root)}]{${decodeMathJaxChildren(box)}}`;
    }

    const raw = decodeMathJaxChildren(node);
    // Normalize function names rendered as consecutive letters sin / cos / tan / cot / ln
    return raw
      .replace(/(?<!\\)\bsin\b/g, '\\sin ')
      .replace(/(?<!\\)\bcos\b/g, '\\cos ')
      .replace(/(?<!\\)\btan\b/g, '\\tan ')
      .replace(/(?<!\\)\bcot\b/g, '\\cot ')
      .replace(/(?<!\\)\bln\b/g, '\\ln ');
  }

  function decodeMathJaxChildren(parent) {
    if (!parent || !parent.children) return '';
    let out = '';
    for (const child of Array.from(parent.children)) {
      out += decodeMathJaxNode(child);
    }
    return out;
  }

  function extractSingleMathSpanLatex(sp) {
    if (!sp) return '';
    const ann = sp.querySelector('annotation[encoding="application/x-tex"]');
    if (ann && ann.textContent.trim()) return ann.textContent.trim();

    let f = getReactFiber(sp);
    for (let depth = 0; f && depth < 9; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      if (typeof p.children === 'string' && p.children.trim()) return p.children.trim();
      if (typeof p.tex === 'string' && p.tex.trim()) return p.tex.trim();
      if (typeof p.math === 'string' && p.math.trim()) return p.math.trim();
    }

    const mjxMath = sp.tagName?.toLowerCase() === 'mjx-math' ? sp : sp.querySelector('mjx-math');
    if (mjxMath) {
      const decoded = decodeMathJaxNode(mjxMath).trim();
      if (decoded) return decoded;
    }
    return '';
  }

  function extractLatexFromElement(container) {
    const results = [];
    if (!container) return results;

    const mathWrappers = container.querySelectorAll('.mathjax-wrapper, .katex, mjx-container');
    const seen = new Set();
    for (const mw of mathWrappers) {
      if (isInsideHintArea(mw)) continue;
      // Skip inner mjx-container if its parent .mathjax-wrapper was already processed
      if (mw.tagName?.toLowerCase() === 'mjx-container' && mw.closest('.mathjax-wrapper')) continue;
      const tex = extractSingleMathSpanLatex(mw);
      if (tex && !seen.has(tex)) {
        seen.add(tex);
        results.push(tex);
      }
    }

    return results;
  }

  function extractRawPerseusQuestionContent(seedEl) {
    const candidates = [];
    let f = getReactFiber(seedEl);
    const seen = new Set();

    for (let depth = 0; f && depth < 50; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;

      const possibleStrings = [
        p?.item?.question?.content,
        p?.question?.content,
        p?.assessmentItem?.item?.question?.content,
        typeof p?.content === 'string' ? p.content : null
      ];

      for (const s of possibleStrings) {
        if (typeof s === 'string' && s.trim() && !seen.has(s)) {
          seen.add(s);
          candidates.push(s.trim());
        }
      }
    }
    return candidates;
  }

  function extractPerseusQuestionObject(seedEl) {
    let f = getReactFiber(seedEl);
    for (let depth = 0; f && depth < 55; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      const q =
        p?.item?.question ||
        p?.question ||
        p?.assessmentItem?.item?.question ||
        p?.itemData?.question;
      if (q && typeof q.content === 'string' && q.content.trim()) {
        return q;
      }
    }
    return null;
  }

  function extractChoiceFiberContent(choiceDomEl) {
    let f = getReactFiber(choiceDomEl);
    for (let d = 0; f && d < 20; d++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      // Stop before escaping into the parent Radio list container!
      if (Array.isArray(p.choices)) break;
      if (p.isNoneOfTheAbove || p.choice?.isNoneOfTheAbove) {
        return (typeof p.content === 'string' && p.content.trim()) ||
          (typeof p.choice?.content === 'string' && p.choice.content.trim()) ||
          'Không phải các đáp án trên';
      }
      if (typeof p.content === 'string' && p.content.trim()) return p.content.trim();
      if (p.choice && typeof p.choice.content === 'string' && p.choice.content.trim()) return p.choice.content.trim();
    }
    return '';
  }

  function isChoiceFiberNoneOfTheAbove(choiceDomEl) {
    let f = getReactFiber(choiceDomEl);
    for (let d = 0; f && d < 20; d++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      if (Array.isArray(p.choices)) break;
      if (p.isNoneOfTheAbove || p.choice?.isNoneOfTheAbove) return true;
    }
    return false;
  }

  function extractFiberCapturedEntry(seedEl, rootEl) {
    const starts = [seedEl, rootEl].filter(Boolean);
    for (const start of starts) {
      let f = getReactFiber(start);
      for (let depth = 0; f && depth < 65; depth++, f = f.return) {
        const p = f.memoizedProps;
        if (!p || typeof p !== 'object') continue;
        const candidateIds = [
          p.itemId,
          p.assessmentItemId,
          p.id,
          p.item?.id,
          p.assessmentItem?.id,
          p.assessmentItem?.item?.id
        ];
        for (const cid of candidateIds) {
          if (typeof cid === 'string' && capturedPerseusById.has(cid)) {
            return capturedPerseusById.get(cid);
          }
        }
      }
    }
    return null;
  }

  function normalizeForMatch(s) {
    return String(s || '')
      .replace(/\\(?:dfrac|tfrac)/g, '\\frac')
      .replace(/\\(?:,|;|:|!|\s+)/g, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function matchCapturedQuestionToDom({ domLatexList, plainRootText, choices, widgetType }) {
    if (capturedPerseusList.length === 0) return null;

    const normDomMath = domLatexList.map(normalizeForMatch).filter((x) => x.length >= 2);
    const normPlain = String(plainRootText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    let bestEntry = null;
    let bestScore = 0;

    for (let i = capturedPerseusList.length - 1; i >= 0; i--) {
      const entry = capturedPerseusList[i];
      const q = entry.question;
      if (!q || typeof q.content !== 'string') continue;

      let score = 0;
      const wTypes = Object.values(q.widgets || {}).map((w) => w?.type).filter(Boolean);
      if (widgetType === 'radio' && wTypes.includes('radio')) score += 2;
      else if (widgetType === 'expression' && wTypes.includes('expression')) score += 2;
      else if (widgetType === 'numeric' && (wTypes.includes('numeric-input') || wTypes.includes('input-number'))) {
        score += 2;
      } else if (widgetType !== 'none' && wTypes.length > 0) {
        // Slight penalty on mismatched widget family
        score -= 3;
      }

      const contentNormMath = normalizeForMatch(q.content);
      let mathHits = 0;
      for (const dm of normDomMath) {
        const cleanDm = dm.replace(/=+$/, '');
        if (cleanDm.length >= 3 && contentNormMath.includes(cleanDm)) {
          mathHits++;
          score += Math.min(12, 4 + Math.floor(cleanDm.length / 3));
        }
      }

      const proseChunks = q.content
        .replace(/\[\[☃[^\]]+\]\]/g, ' ')
        .replace(/\$[^$]*\$/g, ' ')
        .replace(/[*_#>|\\]/g, ' ')
        .split(/[\n.?!:;]+/)
        .map((s) => s.replace(/\s+/g, ' ').trim().toLowerCase())
        .filter((s) => s.length >= 10);

      for (const chunk of proseChunks) {
        if (normPlain.includes(chunk)) {
          score += Math.min(10, 3 + Math.floor(chunk.length / 12));
        }
      }

      // Match radio choice strings if present
      if (Array.isArray(choices) && choices.length >= 2 && q.widgets) {
        for (const w of Object.values(q.widgets)) {
          if (w?.type === 'radio' && Array.isArray(w.options?.choices)) {
            const capChoices = w.options.choices.map((c) => normalizeForMatch(c?.content || ''));
            let cHits = 0;
            for (const domC of choices) {
              const dc = normalizeForMatch(domC.content || domC.latex || domC.text);
              if (dc.length >= 2 && capChoices.some((cc) => cc && (cc.includes(dc) || dc.includes(cc)))) {
                cHits++;
              }
            }
            if (cHits >= 2) score += cHits * 4;
          }
        }
      }

      if (mathHits === 0 && proseChunks.length > 0 && score < 6) continue;
      if (score > bestScore && score >= 6) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    return bestEntry ? bestEntry.question : null;
  }

  function computeQuestionHash(str) {
    const s = String(str || '').replace(/\s+/g, ' ').trim();
    // Reject broken empty fractions or seeds shorter than 15 meaningful non-whitespace chars!
    if (/\\frac\{\s*\}\{\s*\}/.test(s)) return '';
    const meaningfulLen = s.replace(/\s+/g, '').length;
    if (meaningfulLen < MIN_HASH_SEED_CHARS) return '';

    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'q_' + (h >>> 0).toString(36) + '_' + meaningfulLen;
  }

  function findQuestionRadioButtons(root) {
    const tiers = [
      'button[aria-label*="Đáp án"], button[aria-label*="Lựa chọn"], button[aria-label*="Phương án"], button[aria-label*="Choice"]',
      'button[role="radio"], button[role="checkbox"], [role="radio"]',
      '.perseus-radio-option button, .perseus-widget-radio li button, .perseus-radio-option input[type="radio"], .perseus-widget-radio input[type="radio"]',
      'fieldset button[aria-pressed], ul li button[aria-pressed]',
      '.perseus-radio-option',
      '[data-testid*="choice-icon"]'
    ];
    for (const sel of tiers) {
      const raw = Array.from(root.querySelectorAll(sel)).filter((el) => {
        if (isInsideHintArea(el) || el.closest?.('#kav-auto-overlay')) return false;
        if (isVisible(el)) return true;
        // Support visually-hidden sr-only <input type="radio"> inside a visible <label> or <li>
        if (el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox')) {
          const visWrap = el.closest?.('label, li, [role="listitem"], .perseus-radio-option');
          return Boolean(visWrap && isVisible(visWrap));
        }
        return false;
      });
      if (raw.length < 2) continue;
      // Deduplicate by choice container (<li> / label) so each choice maps 1:1 with zero index shift!
      const seen = new Set();
      const deduped = [];
      for (const el of raw) {
        const container = el.closest?.('li, [role="listitem"], .perseus-radio-option, label') || el;
        if (seen.has(container)) continue;
        seen.add(container);
        deduped.push(el);
      }
      if (deduped.length >= 2) return deduped;
    }
    return [];
  }

  function inspectQuestion() {
    const root = findQuestionRoot();
    const mqFields = Array.from(root.querySelectorAll('.mq-editable-field')).filter(
      (el) => isVisible(el) && !isInsideHintArea(el)
    );
    const mqEl = mqFields[0] || null;

    const textInputs = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input[type="tel"], input[inputmode="decimal"], input[inputmode="numeric"], input:not([type])'
      )
    ).filter(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('.mq-textarea') &&
        !el.closest('#kav-auto-overlay') &&
        !el.closest('header, nav, [role="search"], form[role="search"]') &&
        !/tìm kiếm|search/i.test((el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || ''))
    );
    const numInput = mqEl ? null : textInputs[0] || null;

    const radioButtons = findQuestionRadioButtons(root);

    const dropdownEl = Array.from(
      root.querySelectorAll('select.perseus-dropdown, select, button[role="combobox"], [data-testid*="dropdown"] button')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay'));

    const seedEl =
      mqEl ||
      numInput ||
      radioButtons[0] ||
      dropdownEl ||
      root.querySelector('.mathjax-wrapper, mjx-container, .katex') ||
      root;

    const domLatexList = extractLatexFromElement(root);
    const plainRootText = (root.innerText || root.textContent || '').trim();

    // Extract rendered choices in LIVE SHUFFLED DOM ORDER!
    // CRITICAL: Always prefer <li> / [role="listitem"] / .perseus-radio-option FIRST so an inner
    // [class*="choice"] icon wrapper NEVER cuts off the sibling math formula!
    const choices = radioButtons.map((btn, index) => {
      const container =
        btn.closest('li, [role="listitem"], .perseus-radio-option') ||
        btn.closest('label') ||
        btn.closest('[class*="choice"]') ||
        btn.parentElement ||
        btn;
      const mathChild = container.querySelector?.('.perseus-renderer, .paragraph, .mathjax-wrapper, mjx-container, .katex');
      const isNone =
        isChoiceFiberNoneOfTheAbove(container) ||
        isChoiceFiberNoneOfTheAbove(btn) ||
        (mathChild ? isChoiceFiberNoneOfTheAbove(mathChild) : false);
      const fiberContent =
        (mathChild ? extractChoiceFiberContent(mathChild) : '') ||
        extractChoiceFiberContent(container) ||
        extractChoiceFiberContent(btn);
      const choiceTex = extractLatexFromElement(container);
      const visText = (container.innerText || container.textContent || '')
        .replace(/^\s*\(?[A-F]\)?\s*/i, '')
        .trim();
      const bestLatex = fiberContent || choiceTex.join(' ') || visText;
      return {
        index,
        content: fiberContent || bestLatex,
        latex: bestLatex,
        text: visText,
        isNoneOfTheAbove: isNone
      };
    });

    // Extract dropdown options if present
    let dropdownOptions = [];
    if (dropdownEl) {
      if (dropdownEl.tagName === 'SELECT') {
        dropdownOptions = Array.from(dropdownEl.options || [])
          .map((o) => (o.textContent || '').trim())
          .filter((t) => t && !/chọn|select/i.test(t));
      }
    }

    let widgetType = 'none';
    if (textInputs.length + mqFields.length >= 1 && choices.length >= 2) widgetType = 'multi_widget';
    else if (mqEl) widgetType = 'expression';
    else if (numInput) widgetType = 'numeric';
    else if (choices.length >= 2) widgetType = 'radio';
    else if (dropdownEl) widgetType = 'dropdown';

    // 1. Direct Fiber Perseus question -> 2. Fiber itemId in passive GraphQL cache -> 3. DOM-matched GraphQL item
    const fiberCapturedEntry = extractFiberCapturedEntry(seedEl, root);
    const qObj =
      extractPerseusQuestionObject(seedEl) ||
      fiberCapturedEntry?.question ||
      matchCapturedQuestionToDom({ domLatexList, plainRootText, choices, widgetType });

    // Extract dropdown choices from Perseus widget definition when available
    if (dropdownOptions.length === 0 && qObj?.widgets) {
      for (const w of Object.values(qObj.widgets)) {
        if (w?.type === 'dropdown' && Array.isArray(w.options?.choices)) {
          dropdownOptions = w.options.choices.map((c) => String(c?.content || '').trim()).filter(Boolean);
          if (dropdownOptions.length > 0 && widgetType === 'none') widgetType = 'dropdown';
          break;
        }
      }
    }

    const rawContents = extractRawPerseusQuestionContent(seedEl);
    let rawQuestionContent = qObj?.content || rawContents[0] || '';

    // Append visible HTML <table> as Markdown | col1 | col2 | if not already present (even when question contains P(A | B)!)
    if (!/^\s*\|.+\|\s*$/m.test(rawQuestionContent)) {
      const tbl = Array.from(root.querySelectorAll('table')).find((t) => isVisible(t) && !isInsideHintArea(t));
      if (tbl) {
        const readCellTextOrLatex = (c) => {
          const vis = (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim();
          const cellTex = extractLatexFromElement(c);
          if (cellTex.length > 0) {
            const mathText = Array.from(c.querySelectorAll('mjx-container, .katex, .MathJax, math'))
              .map((n) => (n.innerText || n.textContent || '').replace(/\s+/g, ' ').trim())
              .join(' ')
              .trim();
            const nonMathVis = (mathText ? vis.replace(mathText, '') : vis).replace(/\s+/g, ' ').trim();
            if (!nonMathVis || nonMathVis.length <= 2) {
              return cellTex.map((t) => `$${t}$`).join(' ');
            }
            if (!vis.includes(cellTex[0])) {
              return `${cellTex.map((t) => `$${t}$`).join(' ')} ${nonMathVis}`.trim();
            }
          }
          return vis;
        };
        const mdRows = Array.from(tbl.querySelectorAll('tr')).map((tr) =>
          '| ' + Array.from(tr.querySelectorAll('th, td')).map(readCellTextOrLatex).join(' | ') + ' |'
        );
        if (mdRows.length >= 2) {
          rawQuestionContent = (rawQuestionContent ? rawQuestionContent + '\n' : plainRootText + '\n') + mdRows.join('\n');
        }
      }
    }

    // Enrich shuffled DOM choices with exact Perseus radio choice content when unambiguous
    if (qObj?.widgets && choices.length >= 2) {
      for (const w of Object.values(qObj.widgets)) {
        if (w?.type === 'radio' && Array.isArray(w.options?.choices)) {
          const rawChoices = w.options.choices;
          for (const ch of choices) {
            if (ch.content && ch.content.includes('$')) continue;
            const normCh = normalizeForMatch(ch.latex || ch.text);
            if (!normCh) continue;
            const matches = rawChoices.filter((rc) => {
              const nrc = normalizeForMatch(String(rc?.content || '').replace(/\$/g, ''));
              return nrc && nrc === normCh;
            });
            if (matches.length === 1 && matches[0].content) {
              ch.content = matches[0].content.trim();
            }
          }
        }
      }
    }

    // Detect multipleSelect and numeric answerForms from Perseus widget options OR visible Vietnamese prompt
    let multipleSelect = false;
    let answerForms = null;
    if (qObj?.widgets) {
      for (const wKey of Object.keys(qObj.widgets)) {
        const w = qObj.widgets[wKey];
        if (w?.type === 'radio' && w?.options?.multipleSelect) {
          multipleSelect = true;
        }
        if (
          (w?.type === 'numeric-input' || w?.type === 'input-number') &&
          Array.isArray(w?.options?.answerForms) &&
          w.options.answerForms.length > 0 &&
          !answerForms
        ) {
          answerForms = w.options.answerForms.filter(Boolean);
        }
      }
    }
    if (/chọn tất cả|choose all/i.test(plainRootText)) {
      multipleSelect = true;
    }

    // Collect Graphie / diagram accessibility descriptions from <img alt>, <svg aria-label>, [role="img"], Perseus image widgets, and inline markdown ![alt](...)
    const altSet = new Set();
    const pushAlt = (s) => {
      const t = String(s || '').trim();
      if (t.length > 8) altSet.add(t);
    };
    Array.from(root.querySelectorAll('img[alt]')).forEach((img) => {
      if (!isInsideHintArea(img)) pushAlt(img.alt);
    });
    Array.from(root.querySelectorAll('svg[aria-label], [role="img"][aria-label]')).forEach((el) => {
      if (!isInsideHintArea(el)) pushAlt(el.getAttribute('aria-label'));
    });
    if (qObj?.widgets) {
      for (const w of Object.values(qObj.widgets)) {
        if (w?.options?.alt) pushAlt(w.options.alt);
        if (w?.options?.caption) pushAlt(w.options.caption);
      }
    }
    for (const m of String(rawQuestionContent || '').matchAll(/!\[([^\]]{9,})\]\([^)]+\)/g)) {
      pushAlt(m[1]);
    }
    const graphAlts = Array.from(altSet);

    let combinedBeforeInput = '';
    let combinedAfterInput = '';
    const inputAnchor = mqEl || numInput;

    if (inputAnchor && typeof inputAnchor.compareDocumentPosition === 'function') {
      const mathSpans = Array.from(root.querySelectorAll('.mathjax-wrapper, .katex, mjx-container')).filter(
        (el) =>
          !isInsideHintArea(el) &&
          !(el.tagName?.toLowerCase() === 'mjx-container' && el.closest?.('.mathjax-wrapper'))
      );
      const beforeParts = [];
      const afterParts = [];

      for (const sp of mathSpans) {
        const tex = extractSingleMathSpanLatex(sp);
        if (!tex) continue;
        const rel = inputAnchor.compareDocumentPosition(sp);
        if (rel & 2) beforeParts.push(tex); // Node.DOCUMENT_POSITION_PRECEDING = 2
        else if (rel & 4) afterParts.push(tex); // Node.DOCUMENT_POSITION_FOLLOWING = 4
      }
      combinedBeforeInput = beforeParts.join(' ');
      combinedAfterInput = afterParts.join(' ');
    }

    let hasPlusCOutside = true;
    if (rawQuestionContent && rawQuestionContent.includes('[[☃')) {
      const afterWidget = rawQuestionContent.split('[[☃').slice(1).join(' ');
      hasPlusCOutside = /\+\s*C\b/i.test(afterWidget);
    } else if (inputAnchor) {
      const parentTextAfter = combinedAfterInput || (inputAnchor.parentElement?.innerText || '');
      hasPlusCOutside = /\+\s*C\b/i.test(parentTextAfter);
    }

    const candidates = [];
    if (rawQuestionContent) candidates.push(rawQuestionContent);
    for (const rc of rawContents) if (!candidates.includes(rc)) candidates.push(rc);
    if (combinedBeforeInput) candidates.push(combinedBeforeInput);
    for (const dl of domLatexList) candidates.push(dl);
    if (domLatexList.length > 1) candidates.push(domLatexList.join(' '));

    const checkBtn = findCheckAnswerButton();
    const specificParts = [
      ...domLatexList,
      ...choices.map((c) => c.content || c.latex).filter(Boolean),
      plainRootText.slice(0, 350)
    ].filter(Boolean);
    const hashSeed = rawQuestionContent || specificParts.join('|');
    // Require either raw Perseus content (>= 15 non-ws chars) OR concrete math/long prompt (>= 15 non-ws chars)
    const hasConcreteDistinguisher =
      Boolean(rawQuestionContent && rawQuestionContent.replace(/\s+/g, '').length >= MIN_HASH_SEED_CHARS) ||
      domLatexList.some((t) => t.replace(/\s+/g, '').length >= 3) ||
      plainRootText.replace(/\s+/g, '').length >= 45;

    return {
      questionHash: hasConcreteDistinguisher ? computeQuestionHash(hashSeed) : '',
      rawQuestionContent,
      dropdownOptions,
      widgetType,
      multipleSelect,
      answerForms,
      inputCount: mqFields.length + textInputs.length,
      graphAlts,
      hasPlusCOutside,
      candidates,
      choices,
      plainText: plainRootText.slice(0, 800),
      checkButtonVisible: Boolean(checkBtn),
      checkButtonEnabled: isButtonEnabled(checkBtn)
    };
  }

  // =========================================================================
  // 2. MathQuill & Perseus Input Injection (4-Layer Cascade)
  // =========================================================================
  function isMathFieldObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    // Standard MathQuill MathField OR Khan Academy MathWrapper
    const hasLatex = typeof obj.latex === 'function' || typeof obj.getContent === 'function';
    const hasWrite =
      typeof obj.typedText === 'function' ||
      typeof obj.write === 'function' ||
      typeof obj.pressKey === 'function' ||
      typeof obj.setContent === 'function';
    return hasLatex && hasWrite;
  }

  function unwrapMathField(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (obj.mathField && isMathFieldObject(obj.mathField)) {
      return obj.mathField;
    }
    if (obj._mathField && isMathFieldObject(obj._mathField)) {
      return obj._mathField;
    }
    if (isMathFieldObject(obj)) {
      return obj;
    }
    return null;
  }

  function findMathFieldInstance(mqEl) {
    if (!mqEl) return null;

    // 1. Global MathQuill interface if exposed
    try {
      if (window.MathQuill) {
        if (typeof window.MathQuill.getInterface === 'function') {
          for (const ver of [2, 1, 3]) {
            try {
              const MQ = window.MathQuill.getInterface(ver);
              const mf = MQ && typeof MQ.MathField === 'function' ? MQ.MathField(mqEl) : null;
              const unwrapped = unwrapMathField(mf);
              if (unwrapped) return unwrapped;
            } catch (_) {}
          }
        }
        if (typeof window.MathQuill === 'function') {
          const mf = window.MathQuill(mqEl);
          const unwrapped = unwrapMathField(mf);
          if (unwrapped) return unwrapped;
        }
      }
    } catch (_) {}

    // 2. Walk React Fiber tree & hooks around mqEl
    let f = getReactFiber(mqEl);
    for (let depth = 0; f && depth < 25; depth++, f = f.return) {
      const sn = f.stateNode;
      if (sn && typeof sn === 'object' && !(sn instanceof Element)) {
        const direct = unwrapMathField(sn);
        if (direct && typeof direct.typedText === 'function') return direct;
        for (const key of Object.keys(sn)) {
          try {
            const unwrapped = unwrapMathField(sn[key]);
            if (unwrapped) return unwrapped;
          } catch (_) {}
        }
        if (direct) return direct;
      }

      const mp = f.memoizedProps;
      if (mp && typeof mp === 'object') {
        for (const key of Object.keys(mp)) {
          try {
            const unwrapped = unwrapMathField(mp[key]);
            if (unwrapped) return unwrapped;
          } catch (_) {}
        }
      }

      let hook = f.memoizedState;
      let hGuard = 0;
      while (hook && hGuard++ < 40) {
        try {
          const ms = hook.memoizedState;
          const directHook = unwrapMathField(ms);
          if (directHook) return directHook;
          if (ms && typeof ms === 'object' && 'current' in ms) {
            const cur = ms.current;
            const unwrappedCur = unwrapMathField(cur);
            if (unwrappedCur) return unwrappedCur;
            if (cur && typeof cur === 'object') {
              for (const k of Object.keys(cur)) {
                const sub = unwrapMathField(cur[k]);
                if (sub) return sub;
              }
            }
          }
        } catch (_) {}
        hook = hook.next;
      }
    }

    return null;
  }

  function simulateHumanFocusAndClick(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clientX = rect.left + rect.width / 2;
    const clientY = rect.top + rect.height / 2;
    const opts = { bubbles: true, cancelable: true, clientX, clientY, view: window };

    el.dispatchEvent(new PointerEvent('pointerdown', opts));
    el.dispatchEvent(new MouseEvent('mousedown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', opts));
    el.dispatchEvent(new MouseEvent('mouseup', opts));
    el.dispatchEvent(new MouseEvent('click', opts));
    if (typeof el.focus === 'function') el.focus();
  }

  function setNativeValue(el, value) {
    const proto =
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) {
      desc.set.call(el, value);
    } else {
      el.value = value;
    }
  }

  /**
   * Commits a value into a React 16/17/18 controlled <input> reliably on both Desktop & Android WebView
   * by resetting React's internal _valueTracker before firing native input/change events.
   *
   * CRITICAL SAFETY RULE (v7.5.1):
   *   NEVER invoke `p.onChange({ target: el, ... })` on ancestor composite React components (d >= 1)!
   *   WonderBlocks <TextField> / Perseus <InputWithExamples> / <NumericInput> expect a primitive STRING
   *   or `{ currentValue: string }` in their `onChange`, NOT a DOM SyntheticEvent object — passing
   *   `{ target: HTMLInputElement }` injects the DOM node into React state, rendering `[object Object]`
   *   inside the input box and crashing `JSON.stringify` with a circular `HTMLInputElement -> __reactFiber -> stateNode` error!
   */
  function commitReactInputValue(el, value) {
    if (!el) return;
    const strVal = String(value);

    const dispatchNativeCommit = () => {
      const prevVal = el.value;
      const tracker = el._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') {
        tracker.setValue(prevVal === strVal ? '' : prevVal);
      }
      setNativeValue(el, strVal);
      el.dispatchEvent(new InputEvent('input', { data: strVal, inputType: 'insertText', bubbles: true, cancelable: true }));
      el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    };

    dispatchNativeCommit();

    // Only if React's native event delegation did NOT update value or enable Check Answer (e.g. legacy Android WebView),
    // invoke `onChange` STRICTLY on the native host `<input>` DOM node itself (`__reactProps$` / host fiber d=0)!
    const needsHostFallback = el.value !== strVal || !isButtonEnabled(findCheckAnswerButton());
    if (needsHostFallback) {
      try {
        const hostProps = getReactProps(el);
        const hostFiber = getReactFiber(el);
        const directHostOnChange =
          (hostProps && typeof hostProps.onChange === 'function' && hostProps.onChange) ||
          (hostFiber &&
            typeof hostFiber.type === 'string' &&
            hostFiber.type.toLowerCase() === 'input' &&
            hostFiber.memoizedProps &&
            typeof hostFiber.memoizedProps.onChange === 'function' &&
            hostFiber.memoizedProps.onChange) ||
          null;

        if (directHostOnChange) {
          setNativeValue(el, strVal);
          directHostOnChange({
            target: el,
            currentTarget: el,
            type: 'change',
            bubbles: true,
            preventDefault() {},
            stopPropagation() {},
            persist() {}
          });
        }
      } catch (_) {}
    }

    // Only invoke string-safe `onValueChange(strVal)` on ancestors if still not synced (never pass DOM objects!)
    if (el.value !== strVal || !isButtonEnabled(findCheckAnswerButton())) {
      let f = getReactFiber(el);
      for (let d = 0; f && d < 8; d++, f = f.return) {
        const p = f.memoizedProps;
        if (p && typeof p.onValueChange === 'function') {
          try { p.onValueChange(strVal); } catch (_) {}
          break;
        }
      }
    }

    // Final anti-corruption guard: if anything wrote `[object ...]` or cleared the box, repair cleanly!
    if (/\[object\s/i.test(String(el.value || '')) || el.value !== strVal) {
      dispatchNativeCommit();
    }
  }

  function readMathFieldTex(mf) {
    if (!mf) return '';
    try {
      if (typeof mf.getContent === 'function') return String(mf.getContent() || '');
      if (typeof mf.latex === 'function') return String(mf.latex() || '');
    } catch (_) {}
    return '';
  }

  /**
   * Decodes Khan Academy's rendered MathQuill DOM (`.mq-root-block`) back into LaTeX
   * so we can verify what was ACTUALLY typed even without a direct MathField JS handle!
   */
  function decodeMathQuillDom(mqEl) {
    const rootBlock = mqEl?.querySelector?.('.mq-root-block');
    if (!rootBlock) return '';

    function walkNode(node) {
      if (!node) return '';
      if (node.nodeType === 3) return (node.nodeValue || '').replace(/\u200B/g, '');
      const cls = node.classList;
      if (!cls) return Array.from(node.childNodes || []).map(walkNode).join('');
      if (cls.contains('mq-cursor') || cls.contains('mq-empty') || cls.contains('mq-textarea')) return '';
      if (cls.contains('mq-fraction')) {
        const numEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-numerator'));
        const denEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-denominator'));
        return `\\frac{${walkNode(numEl)}}{${walkNode(denEl)}}`;
      }
      if (cls.contains('mq-supsub')) {
        const supEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-sup'));
        const subEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-sub'));
        let out = '';
        if (subEl) out += `_{${walkNode(subEl)}}`;
        if (supEl) out += `^{${walkNode(supEl)}}`;
        return out;
      }
      if (cls.contains('mq-sqrt-stem')) {
        return `\\sqrt{${Array.from(node.childNodes || []).map(walkNode).join('')}}`;
      }
      if (cls.contains('mq-sqrt-prefix')) return '';
      if (cls.contains('mq-bracket-container')) {
        const inner = Array.from(node.children || []).find((c) => c.classList?.contains('mq-bracket-middle'));
        if (inner) return `(${walkNode(inner)})`;
      }
      return Array.from(node.childNodes || []).map(walkNode).join('');
    }

    return walkNode(rootBlock)
      .replace(/\u2212/g, '-')
      .replace(/\u00B7/g, '*')
      .replace(/\u03C0/g, '\\pi')
      .replace(/\s+/g, '')
      .trim();
  }

  function normalizeMathQuillTex(tex) {
    return String(tex || '')
      .replace(/\\left|\\right|\\displaystyle|\\,/g, '')
      .replace(/\\dfrac|\\tfrac/g, '\\frac')
      .replace(/\u2212/g, '-')
      .replace(/\s+/g, '')
      // Treat x^{(\frac{5}{4})} and x^{\frac{5}{4}} as equivalent valid MathQuill output!
      .replace(/\^\{\(([^()]+)\)\}/g, '^{$1}')
      .replace(/\^([0-9a-zA-Z])/g, '^{$1}')
      .replace(/\\cdot/g, '*')
      .trim();
  }

  /**
   * Verifies that the MathQuill field's actual rendered/internal LaTeX matches our target answer
   * (catches the exact `\frac{\frac{4}{5}x^5}{4}` vs `\frac{4}{5}x^{\frac{5}{4}}` outer-fraction bug!).
   */
  function isMathQuillOutputValid(actualTex, expectedLatex) {
    const act = normalizeMathQuillTex(actualTex);
    const exp = normalizeMathQuillTex(expectedLatex);
    if (!act) return false;
    if (act === exp) return true;
    // Reject empty fraction boxes or broken outer-nested fraction when target didn't have one
    if (/\\frac\{\s*\}|\}\{\s*\}/.test(act)) return false;
    if (act.startsWith('\\frac{\\frac{') && !exp.startsWith('\\frac{\\frac{')) return false;
    if (exp.includes('^{\\frac{') && !act.includes('^{\\frac{')) return false;
    // Allow minor harmless wrapping differences (e.g. \frac{4}{5}x^{\frac{5}{4}} vs \frac{4}{5}x^{(\frac{5}{4})})
    const stripParens = (s) => s.replace(/[()]/g, '');
    return stripParens(act) === stripParens(exp);
  }

  async function typeViaMathFieldInstance(mf, mqEl, latex, keystrokes, forceDirectLatex = false) {
    try {
      const hasComplexConstruct = /[\\^|()]/.test(String(latex || ''));

      // Priority 1: Direct Exact LaTeX AST injection for ANY complex expression (exponents, fractions, sqrt, trig, abs)
      // Completely immune to MathQuill's `/` breakout inside superscript (`((4/5)x^5)/4`)!
      if (forceDirectLatex || hasComplexConstruct) {
        if (typeof mf.setContent === 'function') {
          mf.setContent(latex);
        } else if (typeof mf.latex === 'function') {
          mf.latex(latex);
        }
        await sleep(60);
        try {
          if (mf.__controller && typeof mf.__controller.notify === 'function') {
            mf.__controller.notify('edit');
          }
        } catch (_) {}
        if (mqEl) {
          await syncReactExpressionProps(mqEl, latex);
        }
        await sleep(80);
        const directTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
        if (isMathQuillOutputValid(directTex, latex) && isButtonEnabled(findCheckAnswerButton())) {
          return { ok: true, actualTex: directTex, verified: true, method: 'mathFieldDirect' };
        }
      }

      // Priority 2: Clear & replay fixed Method-D parenthesized keystrokes (keeps '/' safely inside ^(...))
      if (typeof mf.setContent === 'function') {
        mf.setContent('');
      } else if (typeof mf.latex === 'function') {
        mf.latex('');
      }
      await sleep(50);

      if (typeof mf.typedText === 'function' && Array.isArray(keystrokes) && keystrokes.length > 0) {
        for (const tok of keystrokes) {
          if (tok === 'ArrowRight') {
            if (typeof mf.keystroke === 'function') mf.keystroke('Right');
          } else if (tok === 'Backspace') {
            if (typeof mf.keystroke === 'function') mf.keystroke('Backspace');
          } else {
            mf.typedText(tok);
          }
          await sleep(32 + Math.floor(Math.random() * 25));
        }
        await sleep(90);
      } else if (typeof mf.pressKey === 'function' && Array.isArray(keystrokes) && keystrokes.length > 0) {
        const keyMap = {
          '+': 'PLUS',
          '-': 'MINUS',
          '*': 'TIMES',
          '/': 'FRAC',
          '^': 'EXP',
          '(': 'LEFT_PAREN',
          ')': 'RIGHT_PAREN',
          ArrowRight: 'RIGHT',
          Backspace: 'BACKSPACE'
        };
        for (const tok of keystrokes) {
          const mapped = keyMap[tok] || (/^\d$/.test(tok) ? `NUM_${tok}` : tok);
          mf.pressKey(mapped);
          await sleep(38 + Math.floor(Math.random() * 25));
        }
        await sleep(90);
      }

      // Readback Verification! If empty OR mangled (e.g. outer fraction corruption), force exact AST!
      let currentTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
      if (!isMathQuillOutputValid(currentTex, latex)) {
        emitBridgeLog('DOM', `🔧 MathQuill readback mismatch ("${currentTex}" ≠ "${latex}") -> ép lại LaTeX chuẩn!`);
        if (typeof mf.setContent === 'function') mf.setContent(latex);
        else if (typeof mf.latex === 'function') mf.latex(latex);
        await sleep(60);
        try {
          if (mf.__controller && typeof mf.__controller.notify === 'function') {
            mf.__controller.notify('edit');
          }
        } catch (_) {}
        if (mqEl) await syncReactExpressionProps(mqEl, latex);
        await sleep(60);
        currentTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
      }

      return {
        ok: Boolean(currentTex),
        actualTex: currentTex,
        verified: isMathQuillOutputValid(currentTex, latex),
        method: 'mathFieldKeystrokes'
      };
    } catch (_) {
      return { ok: false, actualTex: '', verified: false, method: 'mathFieldError' };
    }
  }

  async function typeViaMathQuillTextarea(mqEl, latex, keystrokes) {
    const textarea =
      mqEl.querySelector('.mq-textarea textarea') || mqEl.querySelector('textarea');
    if (!textarea) return { ok: false, actualTex: '', verified: false };

    simulateHumanFocusAndClick(mqEl);
    textarea.focus();
    await sleep(60);

    const clearTextarea = async () => {
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', keyCode: 65, which: 65, ctrlKey: true, bubbles: true, cancelable: true })
      );
      await sleep(25);
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', keyCode: 8, which: 8, bubbles: true, cancelable: true })
      );
      await sleep(40);
    };

    const hasComplex = /[\\^|]/.test(String(latex || ''));

    // Try exact LaTeX Paste FIRST for complex expressions (MathQuill saneKeyboardEvents parses LaTeX directly!)
    if (hasComplex) {
      await clearTextarea();
      try {
        textarea.focus();
        const dt = new DataTransfer();
        dt.setData('text/plain', latex);
        textarea.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
        setNativeValue(textarea, latex);
        textarea.dispatchEvent(new InputEvent('input', { data: latex, inputType: 'insertFromPaste', bubbles: true }));
        await sleep(120);
        const pastedTex = decodeMathQuillDom(mqEl);
        if (isMathQuillOutputValid(pastedTex, latex) && isButtonEnabled(findCheckAnswerButton())) {
          return { ok: true, actualTex: pastedTex, verified: true, method: 'mqPaste' };
        }
      } catch (_) {}
    }

    // Clear and replay fixed Method-D parenthesized keystrokes
    await clearTextarea();
    if (Array.isArray(keystrokes) && keystrokes.length > 0) {
      for (const tok of keystrokes) {
        textarea.focus();
        if (tok === 'ArrowRight') {
          textarea.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, which: 39, bubbles: true, cancelable: true })
          );
          await sleep(25);
          textarea.dispatchEvent(
            new KeyboardEvent('keyup', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, which: 39, bubbles: true, cancelable: true })
          );
        } else {
          const ch = String(tok);
          const code = ch.charCodeAt(0);
          textarea.dispatchEvent(new KeyboardEvent('keydown', { key: ch, keyCode: code, which: code, bubbles: true, cancelable: true }));
          textarea.dispatchEvent(new KeyboardEvent('keypress', { key: ch, charCode: code, keyCode: code, which: code, bubbles: true, cancelable: true }));
          setNativeValue(textarea, ch);
          textarea.dispatchEvent(new InputEvent('input', { data: ch, inputType: 'insertText', bubbles: true, cancelable: true }));
          await sleep(28 + Math.floor(Math.random() * 24));
          textarea.dispatchEvent(new KeyboardEvent('keyup', { key: ch, keyCode: code, which: code, bubbles: true, cancelable: true }));
        }
        await sleep(20);
      }
    }

    await sleep(100);
    let domTex = decodeMathQuillDom(mqEl);
    if (!isMathQuillOutputValid(domTex, latex)) {
      // Auto-repair via React onChange if DOM readback shows corruption!
      await syncReactExpressionProps(mqEl, latex);
      await sleep(80);
      domTex = decodeMathQuillDom(mqEl);
    }

    return {
      ok: isButtonEnabled(findCheckAnswerButton()),
      actualTex: domTex,
      verified: isMathQuillOutputValid(domTex, latex),
      method: 'mqTextarea'
    };
  }

  async function syncReactExpressionProps(mqEl, latex) {
    let f = getReactFiber(mqEl);
    let invoked = false;

    for (let depth = 0; f && depth < 35; depth++, f = f.return) {
      const p = f.memoizedProps;
      const sn = f.stateNode;

      // Desktop MathInput & Mobile KeypadInput signatures (on Android Mobile, p.value may start undefined!)
      if (
        p &&
        typeof p.onChange === 'function' &&
        (typeof p.value === 'string' ||
          'keypadElement' in p ||
          'buttonSets' in p ||
          'convertDotToTimes' in p ||
          'extraKeys' in p)
      ) {
        try {
          p.onChange(latex, () => {});
          invoked = true;
          await sleep(60);
          if (isButtonEnabled(findCheckAnswerButton())) return true;
        } catch (_) {}
      }

      if (sn && typeof sn === 'object' && !(sn instanceof Element)) {
        if (typeof sn.handleChange === 'function') {
          try {
            sn.handleChange(latex, () => {});
            invoked = true;
            await sleep(50);
          } catch (_) {}
        }
        if (typeof sn.changeAndTrack === 'function') {
          try {
            sn.changeAndTrack({ value: latex });
            invoked = true;
            await sleep(60);
            if (isButtonEnabled(findCheckAnswerButton())) return true;
          } catch (_) {}
        }
        if (typeof sn.insert === 'function' && !isButtonEnabled(findCheckAnswerButton())) {
          try {
            sn.insert(latex);
            invoked = true;
            await sleep(60);
            if (isButtonEnabled(findCheckAnswerButton())) return true;
          } catch (_) {}
        }
      }
    }
    return invoked && isButtonEnabled(findCheckAnswerButton());
  }

  async function fillAnswer({ latex, keystrokes, forceDirectLatex = false }) {
    const root = findQuestionRoot();
    const mqEl = Array.from(root.querySelectorAll('.mq-editable-field')).find(
      (el) => isVisible(el) && !isInsideHintArea(el)
    );

    if (mqEl) {
      simulateHumanFocusAndClick(mqEl);
      await sleep(90);

      // Layer 1: MathField / MathWrapper instance (direct AST + verified readback!)
      const mf = findMathFieldInstance(mqEl);
      let l1 = null;
      if (mf) {
        l1 = await typeViaMathFieldInstance(mf, mqEl, latex, keystrokes, forceDirectLatex);
      }

      if (!isButtonEnabled(findCheckAnswerButton()) || (l1 && !l1.verified)) {
        await syncReactExpressionProps(mqEl, latex);
      }

      const checkAfterL1 = isButtonEnabled(findCheckAnswerButton());
      const texAfterL1 = (mf ? readMathFieldTex(mf) : '') || decodeMathQuillDom(mqEl);
      if (checkAfterL1 && (!texAfterL1 || isMathQuillOutputValid(texAfterL1, latex))) {
        return {
          ok: true,
          method: l1?.method || 'mathField+sync',
          checkEnabled: true,
          actualTex: texAfterL1,
          verified: true
        };
      }

      // Layer 2: MathQuill hidden textarea (exact LaTeX paste + fixed Method-D keystrokes + DOM readback!)
      const l2 = await typeViaMathQuillTextarea(mqEl, latex, keystrokes);
      if (!isButtonEnabled(findCheckAnswerButton()) || !l2.verified) {
        await syncReactExpressionProps(mqEl, latex);
      }

      const enabled = isButtonEnabled(findCheckAnswerButton());
      const finalTex = (mf ? readMathFieldTex(mf) : '') || decodeMathQuillDom(mqEl);
      return {
        ok: enabled,
        method: l2?.method || 'mqFallback',
        checkEnabled: enabled,
        actualTex: finalTex,
        verified: !finalTex || isMathQuillOutputValid(finalTex, latex)
      };
    }

    // Numeric input (supports Perseus input-with-examples, \frac/\dfrac, & Android IME!)
    const numInput = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input:not([type])'
      )
    ).find(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('.mq-textarea') &&
        !el.closest('#kav-auto-overlay') &&
        !el.closest('header, nav, [role="search"], form[role="search"]') &&
        !/tìm kiếm|search/i.test((el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || ''))
    );

    if (numInput) {
      simulateHumanFocusAndClick(numInput);
      const cleanVal = String(latex)
        .replace(/\\(?:d|t)?frac\{(-?\d+)\}\{(\d+)\}/g, '$1/$2')
        .replace(/^\$+|\$+$/g, '')
        .trim();
      commitReactInputValue(numInput, cleanVal);
      await sleep(100);
      if (/\[object\s/i.test(String(numInput.value || ''))) {
        commitReactInputValue(numInput, cleanVal);
        await sleep(80);
      }
      const actualVal = String(numInput.value || '').trim();
      const verified = !/\[object\s/i.test(actualVal) && (!actualVal || actualVal === cleanVal);
      const enabled = isButtonEnabled(findCheckAnswerButton());
      return { ok: enabled && verified, method: 'numericInput', checkEnabled: enabled, actualTex: actualVal || cleanVal, verified };
    }

    return { ok: false, reason: 'Không tìm thấy ô nhập đáp án', checkEnabled: false };
  }

  async function selectRadioChoice({ choiceIndex }) {
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const target = radioButtons[choiceIndex];
    if (!target) return { ok: false };
    const clickEl =
      target.tagName === 'INPUT' && !isVisible(target)
        ? target.closest?.('label, li, .perseus-radio-option') || target
        : target;
    simulateHumanFocusAndClick(clickEl);
    await sleep(120);
    return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  function getReactProps(el) {
    if (!el) return null;
    const keys = Object.keys(el);
    for (const k of keys) {
      if (k.startsWith('__reactProps$')) {
        return el[k];
      }
    }
    return null;
  }

  async function triggerReactClick({ token, sendEnter = false }) {
    const el = token ? document.querySelector(`[data-kav-click-target="${token}"]`) : null;
    if (!el) return { ok: false, reason: 'Target element disappeared (likely already clicked)' };

    try {
      if (typeof el.focus === 'function') el.focus();
      simulateHumanFocusAndClick(el);
    } catch (_) {}

    const fakeEvent = {
      type: 'click',
      bubbles: true,
      cancelable: true,
      button: 0,
      buttons: 1,
      detail: 1,
      isTrusted: true,
      target: el,
      currentTarget: el,
      nativeEvent: new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      preventDefault() {},
      stopPropagation() {},
      isDefaultPrevented: () => false,
      isPropagationStopped: () => false,
      persist() {}
    };

    let invoked = false;

    // 1. Direct __reactProps$ on DOM node
    const directProps = getReactProps(el);
    if (directProps) {
      if (typeof directProps.onClick === 'function') {
        try {
          directProps.onClick(fakeEvent);
          invoked = true;
        } catch (_) {}
      }
      if (!invoked && typeof directProps.onPress === 'function') {
        try {
          directProps.onPress(fakeEvent);
          invoked = true;
        } catch (_) {}
      }
    }

    // 2. Walk up React Fiber up to 6 ancestors for Wonder Blocks Button / Pressable handlers
    if (!invoked) {
      let f = getReactFiber(el);
      for (let d = 0; f && d < 7; d++, f = f.return) {
        const mp = f.memoizedProps;
        if (!mp) continue;
        if (typeof mp.onClick === 'function') {
          try {
            mp.onClick(fakeEvent);
            invoked = true;
            break;
          } catch (_) {}
        }
        if (typeof mp.onPress === 'function') {
          try {
            mp.onPress(fakeEvent);
            invoked = true;
            break;
          } catch (_) {}
        }
      }
    }

    // 3. Optional Enter key backup (Perseus natively binds Enter to Check / Next)
    if (sendEnter) {
      const enterTarget = document.activeElement || el;
      for (const type of ['keydown', 'keypress', 'keyup']) {
        enterTarget.dispatchEvent(
          new KeyboardEvent(type, {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
          })
        );
      }
    }

    await sleep(80);
    return { ok: true, invoked };
  }

  async function selectMultipleRadios({ choiceIndices = [] }) {
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const resolveClickTarget = (btn) =>
      btn.tagName === 'INPUT' && !isVisible(btn)
        ? btn.closest?.('label, li, .perseus-radio-option') || btn
        : btn;
    const isBtnPressed = (btn) =>
      btn.getAttribute('aria-pressed') === 'true' ||
      btn.getAttribute('aria-checked') === 'true' ||
      Boolean(btn.checked);

    const wantSet = new Set(choiceIndices);
    // First uncheck any pressed choice that should NOT be selected, then press desired ones
    for (let i = 0; i < radioButtons.length; i++) {
      const btn = radioButtons[i];
      if (isBtnPressed(btn) && !wantSet.has(i)) {
        simulateHumanFocusAndClick(resolveClickTarget(btn));
        await sleep(120);
      }
    }
    for (const idx of choiceIndices) {
      const btn = radioButtons[idx];
      if (!btn) continue;
      if (!isBtnPressed(btn)) {
        simulateHumanFocusAndClick(resolveClickTarget(btn));
        await sleep(180);
      }
    }
    return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  async function fillMultiWidgets({ inputs = [], choiceIndex = -1, choiceIndices = null }) {
    const root = findQuestionRoot();
    const textInputs = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input[type="tel"], input[inputmode="decimal"], input[inputmode="numeric"], input:not([type])'
      )
    ).filter(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('.mq-textarea') &&
        !el.closest('#kav-auto-overlay') &&
        !el.closest('header, nav, [role="search"], form[role="search"]') &&
        !/tìm kiếm|search/i.test((el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || ''))
    );

    let filledCount = 0;
    for (let i = 0; i < inputs.length && i < textInputs.length; i++) {
      const inp = textInputs[i];
      const val = String(inputs[i]);
      simulateHumanFocusAndClick(inp);
      commitReactInputValue(inp, val);
      await sleep(120);
      if (String(inp.value || '').trim() !== val.trim()) {
        simulateHumanFocusAndClick(inp);
        commitReactInputValue(inp, val);
        await sleep(100);
      }
      if (String(inp.value || '').trim() === val.trim()) filledCount++;
    }

    if (Array.isArray(choiceIndices) && choiceIndices.length > 0) {
      await selectMultipleRadios({ choiceIndices });
    } else if (choiceIndex >= 0) {
      await selectRadioChoice({ choiceIndex });
    }

    await sleep(120);
    return {
      ok: true,
      filledCount,
      expectedInputs: inputs.length,
      checkEnabled: isButtonEnabled(findCheckAnswerButton())
    };
  }

  function isStepCounterString(s) {
    const t = String(s || '').trim();
    if (!t) return true;
    if (/^\(?\s*\d+\s+\/\s+\d+\s*\)?$/.test(t)) return true;
    const m = t.match(/^\(?\s*(\d+)\s*\/\s*(\d+)\s*\)?$/);
    if (m && m[1] === m[2]) return true;
    return false;
  }

  function stripHintStepLabels(text) {
    return String(text || '')
      // Strip leading step indicator like "3 / 3", "3/3", "(3/3)" at start of hint or line
      .replace(/(?:^|\n)\s*\(?\d+\s*\/\s*\d+\)?(?=\s|$)/g, ' ')
      // Strip spaced step indicators like "1 / 3", "2 / 3", "3 / 3" anywhere
      .replace(/\b\d+\s+\/\s+\d+\b/g, ' ')
      .trim();
  }

  function cleanExtractedConclusionLatex(rawRhs) {
    let rhs = String(rawRhs || '')
      .replace(/^\$+|\$+$/g, '')
      .replace(/\\displaystyle\b/g, '')
      .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
      // Strip trailing "+ C" / "+ c" / "+ hằng số"
      .replace(/\+\s*(?:\\text\{\s*C\s*\}|\\mathrm\{\s*C\s*\}|C)\b.*$/i, '')
      .replace(/[.,;!?]+$/g, '')
      .trim();

    // Normalize fractional exponents like x^{5/4} -> x^{\frac{5}{4}} for MathQuill compatibility
    rhs = rhs.replace(/\^\{\s*([+-]?\d+)\s*\/\s*(\d+)\s*\}/g, '^{\\frac{$1}{$2}}');
    rhs = rhs.replace(/\s+/g, ' ').trim();

    // If plain numeric with comma decimal & trailing Vietnamese words (e.g. "0,24 (làm tròn...)"), extract the number
    if (!/[\\xtya-zA-Z^]/.test(rhs.replace(/\([^)]*\)/g, '').trim())) {
      const numOnly = rhs.match(/^([+-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/);
      if (numOnly) {
        rhs = numOnly[1].replace(',', '.').replace(/\s+/g, '');
      }
    }

    if (!rhs || isStepCounterString(rhs) || /\\frac\{\s*\}\{\s*\}/.test(rhs)) return '';
    return rhs;
  }

  async function selectDropdownOption({ optionIndex = 0, optionText = '' } = {}) {
    const root = findQuestionRoot();
    const sel = Array.from(root.querySelectorAll('select.perseus-dropdown, select')).find(
      (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
    );
    if (sel) {
      const opts = Array.from(sel.options || []);
      let targetIdx = -1;
      if (optionText) {
        const want = optionText.trim().toLowerCase();
        targetIdx = opts.findIndex((o) => (o.textContent || '').trim().toLowerCase().includes(want));
      }
      if (targetIdx === -1) {
        const validOpts = opts.map((o, i) => ({ o, i })).filter(({ o }) => o.value && !/chọn|select/i.test(o.textContent || ''));
        targetIdx = validOpts[optionIndex]?.i ?? 1;
      }
      if (targetIdx >= 0 && targetIdx < opts.length) {
        sel.selectedIndex = targetIdx;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(140);
        return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }

    const comboBtn = Array.from(
      root.querySelectorAll('button[role="combobox"], [data-testid*="dropdown"] button')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay'));
    if (comboBtn) {
      simulateHumanFocusAndClick(comboBtn);
      await sleep(260);
      const menuItems = Array.from(
        document.querySelectorAll('[role="option"], [role="menuitem"], [role="listbox"] li, [role="listbox"] button')
      ).filter(isVisible);
      let pick = null;
      if (optionText) {
        const want = optionText.trim().toLowerCase();
        pick = menuItems.find((m) => (m.innerText || m.textContent || '').trim().toLowerCase().includes(want));
      }
      if (!pick) pick = menuItems[optionIndex] || menuItems[0];
      if (pick) {
        simulateHumanFocusAndClick(pick);
        await sleep(180);
        return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }
    return { ok: false };
  }

  function extractHintBlockCleanText(block) {
    if (!block) return '';
    // Read `.perseus-renderer` inside `.perseus-hint-renderer` so `<span class="perseus-hint-label">1 / 3</span>` is NEVER included!
    const inner = block.querySelector?.('.perseus-renderer') || block;
    const raw = inner.innerText || inner.textContent || '';
    return stripHintStepLabels(raw);
  }

  function extractHintBlockMathSpans(block) {
    if (!block) return [];
    const inner = block.querySelector?.('.perseus-renderer') || block;
    const out = [];
    for (const sp of Array.from(inner.querySelectorAll('.mathjax-wrapper, .katex, mjx-container'))) {
      if (sp.closest?.('.perseus-hint-label')) continue;
      if (sp.tagName?.toLowerCase() === 'mjx-container' && sp.closest?.('.mathjax-wrapper')) continue;
      const t = extractSingleMathSpanLatex(sp);
      if (t && !isStepCounterString(t)) out.push(t);
    }
    return out;
  }

  function normalizeTextForHintMatch(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\\displaystyle|\\left|\\right|\\text\{|\}/g, ' ')
      .replace(/\$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractDomMarkedCorrectChoices(choices) {
    if (!Array.isArray(choices) || choices.length < 2) return [];
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const marked = [];
    radioButtons.forEach((btn, idx) => {
      if (idx >= choices.length) return;
      const li = btn.closest('li, [role="listitem"], label, [class*="choice"]') || btn.parentElement || btn;
      const ariaBag = [
        btn.getAttribute('aria-label') || '',
        li.getAttribute('aria-label') || '',
        ...Array.from(li.querySelectorAll('[aria-label], [data-testid], svg title')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('data-testid') || ''} ${n.textContent || ''}`
        )
      ].join(' ').toLowerCase();

      const isExplicitlyCorrect =
        (/(?:đúng|chính xác|\bcorrect\b)/i.test(ariaBag) && !/không đúng|chưa chính xác|incorrect|wrong/i.test(ariaBag)) ||
        Boolean(li.querySelector('[data-testid*="correct-choice"], [class*="correct-choice"]'));
      if (isExplicitlyCorrect) marked.push(idx);
    });
    return marked;
  }

  function collectVisibleHintSteps() {
    let hintBlocks = Array.from(document.querySelectorAll('.perseus-hint-renderer')).filter(isVisible);
    if (hintBlocks.length === 0) {
      hintBlocks = Array.from(
        document.querySelectorAll('.perseus-hints-renderer > div, [data-testid="hint-renderer"], [data-testid*="perseus-hint"]')
      ).filter(isVisible);
    }
    hintBlocks = hintBlocks.filter((el) => {
      if (el.tagName === 'BUTTON' || el.getAttribute?.('role') === 'button') return false;
      const txt = extractHintBlockCleanText(el);
      if (isStepCounterString(txt) && !el.querySelector?.('.mathjax-wrapper, .katex, mjx-container')) return false;
      return Boolean(txt) || Boolean(el.querySelector?.('.mathjax-wrapper, .katex, mjx-container'));
    });

    const hintSteps = hintBlocks.map((blk) => {
      const txt = extractHintBlockCleanText(blk);
      const math = extractHintBlockMathSpans(blk);
      if (txt && math.length > 0 && !math.every((m) => txt.includes(m))) {
        return `${txt} [${math.join(' ; ')}]`;
      }
      return txt || math.join(' ; ');
    }).filter(Boolean);

    return { hintBlocks, hintSteps };
  }

  /**
   * Universal All-Widget Hint Conclusion Extractor (v7.1):
   *  - Explicitly ignores `<span class="perseus-hint-label">1 / 3</span>`
   *  - ALWAYS captures `hintSteps` (all revealed KAV solution steps) for the Wrong-Question Notebook!
   *  - Supports expression/numeric (with OR without `=`), single radio, multi-select radio, dropdown, and multi-widget!
   */
  function extractHintConclusion(payload = {}) {
    const widgetType = payload?.widgetType || 'expression';
    const choices = Array.isArray(payload?.choices) ? payload.choices : [];
    const multipleSelect = Boolean(payload?.multipleSelect || widgetType === 'multi_radio');
    const dropdownOptions = Array.isArray(payload?.dropdownOptions) ? payload.dropdownOptions : [];
    const inputCount = Number(payload?.inputCount) || 1;

    const { hintBlocks, hintSteps } = collectVisibleHintSteps();
    const allHintsText = hintSteps.join('\n');

    // Check if Khan Academy directly highlighted the correct choice(s) in DOM after clicking "Gợi ý"
    if (choices.length >= 2) {
      const domMarked = extractDomMarkedCorrectChoices(choices);
      if (domMarked.length > 0) {
        if (multipleSelect) {
          return {
            ok: true,
            kind: 'multi_choice_contents',
            choiceIndices: domMarked,
            contents: domMarked.map((i) => choices[i].content || choices[i].latex || choices[i].text),
            source: 'dom-marked',
            hintSteps,
            allHintsText
          };
        }
        const ci = domMarked[0];
        return {
          ok: true,
          kind: 'choice_content',
          choiceIndex: ci,
          content: choices[ci].content || choices[ci].latex || choices[ci].text,
          source: 'dom-marked',
          hintSteps,
          allHintsText
        };
      }
    }

    if (hintBlocks.length === 0) return { ok: false, hintSteps: [], allHintsText: '' };

    const lastHint = hintBlocks[hintBlocks.length - 1];
    const rawHintText = extractHintBlockCleanText(lastHint);
    const hintMath = extractHintBlockMathSpans(lastHint);
    const allHintMath = hintBlocks.flatMap(extractHintBlockMathSpans);

    // A. Multi-Widget (multiple numeric inputs + radio conclusion, e.g. 5-part Ch4)
    if (widgetType === 'multi_widget' && inputCount >= 2) {
      const extractedVals = [];
      for (const m of allHintMath) {
        if (!m.includes('=')) continue;
        const parts = m.split('=');
        const rhs = cleanExtractedConclusionLatex(parts[parts.length - 1]);
        if (rhs && /^[+-]?\d+(?:\.\d+)?$|^\\frac\{-?\d+\}\{\d+\}$|^-?\d+\/\d+$/.test(rhs)) {
          const plain = rhs.replace(/\\frac\{(-?\d+)\}\{(\d+)\}/, '$1/$2');
          if (extractedVals[extractedVals.length - 1] !== plain) extractedVals.push(plain);
        }
      }
      let radioIdx = -1;
      if (choices.length >= 2) {
        const lt = rawHintText.toLowerCase();
        const isYes = /(?:đúng|có|độc lập)/i.test(lt) && !/không độc lập|phụ thuộc|sai/i.test(lt);
        const isNo = /không độc lập|phụ thuộc|sai|không/i.test(lt);
        if (isYes) radioIdx = choices.findIndex((c) => /(?:đúng|có|độc lập)/i.test(c.text || c.content || '') && !/không/i.test(c.text || ''));
        else if (isNo) radioIdx = choices.findIndex((c) => /không|sai|phụ thuộc/i.test(c.text || c.content || ''));
      }
      if (extractedVals.length >= Math.min(2, inputCount)) {
        return {
          ok: true,
          kind: 'multi_widget',
          inputs: extractedVals.slice(-inputCount),
          choiceIndex: radioIdx,
          rawHintText,
          hintSteps,
          allHintsText
        };
      }
    }

    // B. Dropdown matching against revealed final hint
    if (widgetType === 'dropdown' && dropdownOptions.length >= 2) {
      const low = rawHintText.toLowerCase();
      let bestOpt = -1, bestLen = 0;
      dropdownOptions.forEach((opt, i) => {
        const oLow = opt.trim().toLowerCase();
        if (oLow.length >= 2 && low.includes(oLow) && oLow.length > bestLen) {
          bestLen = oLow.length;
          bestOpt = i;
        }
      });
      if (bestOpt !== -1) {
        return { ok: true, kind: 'dropdown', optionIndex: bestOpt, optionText: dropdownOptions[bestOpt], rawHintText, hintSteps, allHintsText };
      }
    }

    // C. Radio & Multi-Select Radio matching against final hint conclusion!
    if ((widgetType === 'radio' || choices.length >= 2) && choices.length >= 2) {
      const normLast = normalizeTextForHintMatch(rawHintText + ' ' + hintMath.join(' '));
      const matchedIndices = [];

      const scores = choices.map((ch, idx) => {
        const chTex = normalizeForMatch(ch.latex || ch.content || '');
        const chTxt = normalizeTextForHintMatch(ch.text || ch.content || '');
        let score = 0;

        for (const hm of hintMath) {
          const hmNorm = normalizeForMatch(hm);
          const hmRhs = hm.includes('=') ? normalizeForMatch(hm.split('=').pop()) : hmNorm;
          if (chTex && (hmNorm === chTex || hmRhs === chTex)) score += 20;
          else if (chTex.length >= 3 && (hmNorm.includes(chTex) || chTex.includes(hmRhs) && hmRhs.length >= 3)) score += 10;
        }

        if (chTxt.length >= 3 && normLast.includes(chTxt)) {
          score += 18 + Math.min(10, chTxt.length / 4);
        } else if (chTxt.length >= 6) {
          const words = chTxt.split(/\s+/).filter((w) => w.length >= 2);
          const criticalAntonyms = ['nghịch', 'đồng', 'không', 'sai', 'đúng', 'đại', 'tiểu', 'lớn', 'nhỏ', 'âm', 'dương', 'phụ', 'độc'];
          const missingCritical = words.some((w) => criticalAntonyms.includes(w) && !normLast.includes(w));
          const hits = words.filter((w) => normLast.includes(w)).length;
          if (!missingCritical && words.length > 0 && hits / words.length >= 0.85) {
            score += Math.round((hits / words.length) * 12);
          }
        }
        return { idx, score };
      });

      if (multipleSelect) {
        const hasExact = scores.some((sc) => sc.score >= 16);
        const minThreshold = hasExact ? 16 : 10;
        for (const sc of scores) {
          if (sc.score >= minThreshold) matchedIndices.push(sc.idx);
        }
        if (matchedIndices.length > 0) {
          return {
            ok: true,
            kind: 'multi_choice_contents',
            choiceIndices: matchedIndices,
            contents: matchedIndices.map((i) => choices[i].content || choices[i].latex || choices[i].text),
            rawHintText,
            hintSteps,
            allHintsText
          };
        }
      } else {
        scores.sort((a, b) => b.score - a.score);
        if (scores[0] && scores[0].score >= 8 && (!scores[1] || scores[0].score > scores[1].score)) {
          const ci = scores[0].idx;
          return {
            ok: true,
            kind: 'choice_content',
            choiceIndex: ci,
            content: choices[ci].content || choices[ci].latex || choices[ci].text,
            rawHintText,
            hintSteps,
            allHintsText
          };
        }
      }
    }

    // D. Single Expression / Numeric Input extraction (Priority 1: equation `... = <RHS>`, Priority 2: final math span without `=`)
    for (let i = hintMath.length - 1; i >= 0; i--) {
      const expr = stripHintStepLabels(hintMath[i]);
      if (!expr.includes('=')) continue;
      const parts = expr.split('=');
      const candidateRhs = cleanExtractedConclusionLatex(parts[parts.length - 1]);
      if (candidateRhs && !candidateRhs.includes('\\int')) {
        return { ok: true, kind: 'input', latex: candidateRhs, rawHintText, hintSteps, allHintsText };
      }
      if (i + 1 < hintMath.length) {
        const nextSpanRhs = cleanExtractedConclusionLatex(hintMath[i + 1]);
        if (nextSpanRhs && !nextSpanRhs.includes('\\int')) {
          return { ok: true, kind: 'input', latex: nextSpanRhs, rawHintText, hintSteps, allHintsText };
        }
      }
    }

    if (hintMath.length > 0 && rawHintText.includes('=')) {
      const lastSpanRhs = cleanExtractedConclusionLatex(hintMath[hintMath.length - 1]);
      if (lastSpanRhs && !lastSpanRhs.includes('\\int')) {
        return { ok: true, kind: 'input', latex: lastSpanRhs, rawHintText, hintSteps, allHintsText };
      }
    }

    if (rawHintText.includes('=')) {
      const eqParts = rawHintText.split('=');
      const textRhs = cleanExtractedConclusionLatex(eqParts[eqParts.length - 1]);
      if (textRhs) {
        return { ok: true, kind: 'input', latex: textRhs, rawHintText, hintSteps, allHintsText };
      }
    }

    // Priority 2 (NO `=` sign!): e.g. "Vậy giá trị lớn nhất của hàm số là $5$." or "Kết luận: $-\frac{3}{2}$"
    if (hintMath.length > 0 && /(?:vậy|kết luận|đáp án|kết quả|bằng|là)(?=\s|$|[:.,;])/i.test(rawHintText)) {
      const lastMath = cleanExtractedConclusionLatex(hintMath[hintMath.length - 1]);
      if (lastMath && !lastMath.includes('\\int')) {
        return { ok: true, kind: 'input', latex: lastMath, rawHintText, hintSteps, allHintsText };
      }
    }

    // Priority 3: Standalone conclusion number in Vietnamese prose (e.g. "Vậy kết quả là 0,25.")
    const proseNumM = rawHintText.match(/(?:vậy|kết luận|đáp án|kết quả|giá trị(?: lớn nhất| nhỏ nhất)?|xác suất)[^.\n]*?(?:là|bằng|:)\s*([+-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/i);
    if (proseNumM) {
      const numCleaned = cleanExtractedConclusionLatex(proseNumM[1]);
      if (numCleaned) {
        return { ok: true, kind: 'input', latex: numCleaned, rawHintText, hintSteps, allHintsText };
      }
    }

    return { ok: false, rawHintText, hintSteps, allHintsText };
  }

  // =========================================================================
  // 3. KAV-Verified 100% Video Engine (Default 2x Muted + Real KAV Progress)
  // =========================================================================
  let ytTelemetry = {
    iframeSrc: '',
    currentTime: 0,
    duration: 0,
    playerState: -1, // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering
    lastUpdateTs: 0
  };

  window.addEventListener('message', (event) => {
    if (!event.origin || (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com'))) {
      return;
    }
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

  // Use non-colliding channel ID 97531 so we NEVER overwrite Khan Academy's own YT.Player (id: 1)!
  function sendYtCommand(iframe, func, args = []) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 97531, channel: 'widget' }),
        '*'
      );
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args, id: 97531, channel: 'widget' }),
        '*'
      );
    } catch (_) {}
  }

  function findKhanYtPlayerInstance(ytIframe) {
    const startNodes = [
      ytIframe,
      ytIframe?.parentElement,
      document.querySelector('[data-testid*="video-player"], .ka-video-player')
    ].filter(Boolean);

    for (const start of startNodes) {
      let f = getReactFiber(start);
      for (let depth = 0; f && depth < 32; depth++, f = f.return) {
        const sn = f.stateNode;
        const p = f.memoizedProps;
        for (const cand of [sn?.player, sn?._player, sn?.ytPlayer, p?.player]) {
          if (
            cand &&
            typeof cand === 'object' &&
            typeof cand.getCurrentTime === 'function' &&
            typeof cand.playVideo === 'function'
          ) {
            return cand;
          }
        }
      }
    }
    return null;
  }

  function detectKavLoggedIn() {
    try {
      const loginEl = document.querySelector('#login-or-signup');
      if (loginEl && isVisible(loginEl)) return false;
      const loginLink = Array.from(document.querySelectorAll('header a[href*="/login"], nav a[href*="/login"]')).find(isVisible);
      if (loginLink) return false;
      if (window.KA && (window.KA._userProfileData || window.KA.kaid)) return true;
      if (document.querySelector('header a[href*="/profile/"], [data-testid*="user-dropdown"], [data-testid="header-profile-button"]')) {
        return true;
      }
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
          if (
            sub.completed === true ||
            sub.isCompleted === true ||
            sub.complete === true ||
            st === 'COMPLETE' ||
            st === 'COMPLETED'
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function checkKavSidebarAndPageCompletion(slug) {
    if (!slug) return { completed: false, source: '' };

    // 1. Check active video link in sidebar / lesson list
    const anchors = Array.from(document.querySelectorAll(`a[href*="/v/${slug}"]`));
    for (const a of anchors) {
      // Exclude "Nội dung kế tiếp" or unrelated footer links
      const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
      if (rawTxt.includes('nội dung kế tiếp')) continue;

      // Check aria-labels, SVG titles, and sr-only status spans inside the sidebar link
      const labelBag = [
        a.getAttribute('aria-label') || '',
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.textContent || ''}`
        )
      ]
        .join(' ')
        .toLowerCase();

      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|đang tiến hành|not completed|not started|in progress/i.test(labelBag);
      const hasPos = /(?:đã hoàn thành|đã xem|\bcompleted\b)/i.test(labelBag);
      if (hasPos && !hasNeg) {
        return { completed: true, source: 'sidebar-dom' };
      }

      if (checkFiberCompletionStatus(a, 14)) {
        return { completed: true, source: 'sidebar-fiber' };
      }
    }

    // 2. Check main video container React Fiber props
    const mainVideoArea = document.querySelector('iframe.ka-player-iframe, [data-testid*="video"], main h1');
    if (mainVideoArea && checkFiberCompletionStatus(mainVideoArea, 26)) {
      return { completed: true, source: 'video-fiber' };
    }

    return { completed: false, source: '' };
  }

  async function videoControl({ mute = true, playbackRate = 2.0, forceReplay = false } = {}) {
    const targetRate = Number(playbackRate) > 0 ? Number(playbackRate) : 2.0;
    const slug = getCurrentVideoSlug();
    const isLoggedIn = detectKavLoggedIn();

    // 1. MUST click Khan Academy's cover Play button FIRST (aria-label*="Phát" / Play) so KA mounts VideoProgressLogger!
    const playOverlayBtn = Array.from(
      document.querySelectorAll(
        'button[data-testid="video-play-button"], button[data-testid*="play"], main button[aria-label*="Phát"], main button[aria-label*="Play"], main [role="button"][aria-label*="Phát"], main [role="button"][aria-label*="Play"]'
      )
    ).find((b) => {
      if (!isVisible(b)) return false;
      const aria = (b.getAttribute('aria-label') || '').toLowerCase();
      // Exclude audio/comment buttons
      if (aria.includes('bình luận') || aria.includes('chia sẻ')) return false;
      return true;
    });

    if (playOverlayBtn) {
      simulateHumanFocusAndClick(playOverlayBtn);
      const rp = getReactProps(playOverlayBtn);
      if (rp && typeof rp.onClick === 'function') {
        try { rp.onClick({ preventDefault() {}, stopPropagation() {}, target: playOverlayBtn }); } catch (_) {}
      }
      await sleep(350);
    }

    // Helper to build unified KAV + YT telemetry result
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
        // Before first 10s GraphQL ping fires, show conservative KAV sync progress capped at 85%
        kavPct = Math.min(85, Math.round(((cur / targetRate) / Math.max(1, dur * 0.9)) * 100));
      }

      const ytEnded = Boolean(rawEnded || playerState === 0 || (dur > 6 && cur >= dur - 0.35));

      return {
        ok: true,
        hasVideo: true,
        slug,
        isLoggedIn,
        currentTime: cur,
        duration: dur,
        playerState,
        ytEnded,
        kavCompleted,
        kavCompletionSource: gqlRec?.completed ? 'graphql' : domCheck.source || '',
        kavSecondsWatched: kavSec,
        kavPct,
        pendingMutations: pendingVideoMutations,
        muted: Boolean(mute),
        playbackRate: targetRate,
        // Strictly require KAV 100% when logged in!
        ended: isLoggedIn ? kavCompleted && pendingVideoMutations === 0 : ytEnded
      };
    };

    // 2. Check HTML5 <video> if any (including iOS WebKit native inline video)
    const html5Vid = Array.from(document.querySelectorAll('video')).find(
      (v) => !v.dataset?.kavKeepAwake
    );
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
      const dur = html5Vid.duration || 0;
      const cur = html5Vid.currentTime || 0;
      return buildVideoStatus(
        cur,
        dur,
        html5Vid.ended ? 0 : html5Vid.paused ? 2 : 1,
        html5Vid.ended
      );
    }

    // 3. Khan Academy YouTube IFrame Player (iframe.ka-player-iframe)
    const ytIframe = document.querySelector(
      'iframe[id^="video_"], iframe.ka-player-iframe, iframe[name="ka-player-iframe"], iframe[src*="youtube-nocookie.com/embed"], iframe[src*="youtube.com/embed"]'
    );
    if (!ytIframe) {
      return { ok: false, hasVideo: false };
    }

    // Ensure playsinline + autoplay attributes for iOS Safari & mobile WebViews
    try {
      const allowAttr = ytIframe.getAttribute('allow') || '';
      if (!allowAttr.includes('autoplay')) {
        ytIframe.setAttribute('allow', (allowAttr ? allowAttr + '; ' : '') + 'autoplay; encrypted-media');
      }
    } catch (_) {}

    if (ytTelemetry.iframeSrc !== ytIframe.src) {
      ytTelemetry = {
        iframeSrc: ytIframe.src,
        currentTime: 0,
        duration: 0,
        playerState: -1,
        lastUpdateTs: Date.now()
      };
    }

    // Prefer controlling KA's own YT.Player instance so KA's internal listeners get 100% of events
    const kaPlayer = findKhanYtPlayerInstance(ytIframe);
    if (kaPlayer) {
      try {
        if (mute) {
          if (typeof kaPlayer.mute === 'function') kaPlayer.mute();
          if (typeof kaPlayer.setVolume === 'function') kaPlayer.setVolume(0);
        }
        if (typeof kaPlayer.setPlaybackRate === 'function') {
          const curRate = typeof kaPlayer.getPlaybackRate === 'function' ? kaPlayer.getPlaybackRate() : 1;
          if (curRate !== targetRate) kaPlayer.setPlaybackRate(targetRate);
        }
        if (forceReplay && typeof kaPlayer.seekTo === 'function') {
          kaPlayer.seekTo(0, true);
          kaPlayer.playVideo();
        } else {
          const st = typeof kaPlayer.getPlayerState === 'function' ? kaPlayer.getPlayerState() : ytTelemetry.playerState;
          if (st !== 1 && st !== 3 && st !== 0) {
            kaPlayer.playVideo();
          }
        }
        const pCur = typeof kaPlayer.getCurrentTime === 'function' ? kaPlayer.getCurrentTime() : 0;
        const pDur = typeof kaPlayer.getDuration === 'function' ? kaPlayer.getDuration() : 0;
        const pState = typeof kaPlayer.getPlayerState === 'function' ? kaPlayer.getPlayerState() : ytTelemetry.playerState;
        if (pCur > 0) ytTelemetry.currentTime = pCur;
        if (pDur > 0) ytTelemetry.duration = pDur;
        if (typeof pState === 'number') ytTelemetry.playerState = pState;
      } catch (_) {}
    }

    // Always mirror mute + 2x + play via non-colliding postMessage (channel 97531)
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
        ytIframe.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: 97531, channel: 'widget' }),
          '*'
        );
      } catch (_) {}
    }

    const dur = ytTelemetry.duration || 0;
    const cur = ytTelemetry.currentTime || 0;
    return buildVideoStatus(cur, dur, ytTelemetry.playerState, ytTelemetry.playerState === 0);
  }

  /**
   * Clicks an actual in-page <a> link on Khan Academy (in sidebar or unit page) via React Router
   * so navigation happens smoothly IN-PLACE without switching tabs or full page reloads!
   */
  async function clickInPageItem({ targetUrl, targetSlug }) {
    const findMatchingAnchor = () => {
      const anchors = Array.from(document.querySelectorAll('a[href]')).filter(isVisible);
      // 1. Exact pathname match
      if (targetUrl) {
        try {
          const targetPath = new URL(targetUrl, location.origin).pathname;
          const exact = anchors.find((a) => {
            try { return new URL(a.href, location.origin).pathname === targetPath; } catch (_) { return false; }
          });
          if (exact) return exact;
        } catch (_) {}
      }
      // 2. Slug match
      if (targetSlug) {
        return anchors.find((a) => a.href.includes(`/${targetSlug}`));
      }
      return null;
    };

    let anchor = findMatchingAnchor();

    // If sidebar is collapsed on narrow/mobile viewport, open content-list-toggle first!
    if (!anchor) {
      const toggleBtn = document.querySelector('button[data-testid="content-list-toggle"]');
      if (toggleBtn && isVisible(toggleBtn)) {
        simulateHumanFocusAndClick(toggleBtn);
        await sleep(500);
        anchor = findMatchingAnchor();
      }
    }

    if (!anchor) return { ok: false, clickedInDom: false };

    try {
      anchor.removeAttribute('target'); // Guarantee never opens a new tab!
      anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const prevOutline = anchor.style.outline;
      anchor.style.outline = '2px solid #10b981';
      setTimeout(() => { try { anchor.style.outline = prevOutline; } catch (_) {} }, 1200);
      await sleep(250);
      simulateHumanFocusAndClick(anchor);
      await sleep(150);
    } catch (_) {}

    return { ok: true, clickedInDom: true };
  }

  function ensureSidebarOpen(autoOpen = true) {
    const closeBtn = document.querySelector('button[data-testid="sidebar-close"], button[aria-label="Đóng danh sách nội dung"]');
    const sidebarGroup = document.querySelector('[role="group"][aria-label="Danh sách nội dung"]');
    const isOpen = Boolean(
      (closeBtn && isVisible(closeBtn)) ||
      (sidebarGroup && isVisible(sidebarGroup) && !sidebarGroup.closest('[role="dialog"]'))
    );
    if (isOpen) return { sidebarOpen: true, toggled: false };
    if (!autoOpen || window.innerWidth < 1024) return { sidebarOpen: false, toggled: false };

    const now = Date.now();
    if (now - lastSidebarToggleAttemptMs < 3500) return { sidebarOpen: false, toggled: false };
    const openBtn = document.querySelector(
      'button[data-testid="content-list-toggle"], button[aria-label*="Mở danh sách nội dung"], button[aria-label*="Open content list"]'
    );
    if (openBtn && isVisible(openBtn)) {
      lastSidebarToggleAttemptMs = now;
      simulateHumanFocusAndClick(openBtn);
      emitBridgeLog('DOM', '📂 Tự mở thanh Sidebar tiến độ KAV để theo dõi trạng thái 100%');
      return { sidebarOpen: true, toggled: true };
    }
    return { sidebarOpen: false, toggled: false };
  }

  function extractFiberItemProgress(el, maxDepth = 16) {
    let f = getReactFiber(el);
    for (let d = 0; f && d < maxDepth; d++, f = f.return) {
      for (const obj of [f.memoizedProps, f.memoizedState]) {
        if (!obj || typeof obj !== 'object') continue;
        for (const sub of [obj, obj.progress, obj.userProgress, obj.videoProgress, obj.exerciseProgress, obj.item, obj.contentItem, obj.skill]) {
          if (!sub || typeof sub !== 'object') continue;
          const st = String(sub.masteryStatus || sub.proficiency || sub.completionStatus || sub.status || sub.progressStatus || '').toUpperCase();
          const hasPct = typeof sub.percentComplete === 'number' || typeof sub.masteryPercentage === 'number';
          const explicitDone = sub.completed === true || sub.isCompleted === true || sub.complete === true;
          if (st || hasPct || explicitDone) {
            const rawPct =
              typeof sub.percentComplete === 'number'
                ? (sub.percentComplete <= 1 ? sub.percentComplete * 100 : sub.percentComplete)
                : typeof sub.masteryPercentage === 'number'
                  ? (sub.masteryPercentage <= 1 ? sub.masteryPercentage * 100 : sub.masteryPercentage)
                  : null;
            const norm = normalizeMasteryStatus(st, rawPct, explicitDone);
            if (norm.completed || norm.pct > 0 || norm.status !== 'UNSTARTED') {
              return norm;
            }
          }
        }
      }
    }
    return null;
  }

  /**
   * Reads real KAV progress & mastery % from:
   *  - Sidebar cells (`ul[data-testid="learnable-content-cells"] > li`, `[role="group"][aria-label="Danh sách nội dung"]`)
   *  - Mastery nav (`nav[aria-label*="Tinh thông"]`)
   *  - Top mastery header / banner (course & unit %!)
   *  - Passive GraphQL maps (`kavItemProgressMap`, `kavVideoProgressMap`, `kavArticleProgressMap`)
   */
  function readSidebarAndPageProgress() {
    const sidebarLiveBySlug = {};
    const anchors = Array.from(document.querySelectorAll('a[href]')).filter((a) => {
      if (a.closest('#kav-auto-overlay')) return false;
      return /\/(e|v|a|quiz|test)\/[^/?#]+/.test(String(a.href || ''));
    });

    for (const a of anchors) {
      const m = String(a.href || '').match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
      if (!m) continue;
      const kind = m[1];
      const slug = m[2];
      const rawTxt = (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim();
      if (rawTxt.toLowerCase().includes('nội dung kế tiếp')) continue;

      const labelBag = [
        a.getAttribute('aria-label') || '',
        rawTxt,
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span, div')).slice(0, 30).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''}`
        )
      ].join(' ').replace(/\s+/g, ' ').trim();
      const low = labelBag.toLowerCase();

      // Parse explicit percentage (e.g. "Thành thạo • 100%", "Quen thuộc • 80%", "50%")
      const pctMatch = low.match(/(\d{1,3})\s*%/);
      const explicitPct = pctMatch ? Number(pctMatch[1]) : null;

      let statusStr = '';
      let domDone = false;
      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|chưa đọc|not completed|not started/i.test(low);
      if (/(?:thành thạo|\bmastered\b)/i.test(low) && !/chưa thành thạo/i.test(low)) {
        statusStr = 'MASTERED';
        domDone = true;
      } else if (/(?:đã làm được|\bproficient\b)/i.test(low)) {
        statusStr = 'PROFICIENT';
        domDone = true;
      } else if (/(?:quen thuộc|\bfamiliar\b)/i.test(low)) {
        statusStr = 'FAMILIAR';
      } else if (/(?:đã thử|đang tiến hành|\battempted\b|\bin progress\b)/i.test(low)) {
        statusStr = 'ATTEMPTED';
      } else if (/(?:đã hoàn thành|đã xem|đã đọc|\bcompleted\b)/i.test(low) && !hasNeg) {
        statusStr = 'COMPLETE';
        domDone = true;
      } else if (hasNeg) {
        statusStr = 'UNSTARTED';
      }

      // Check SVG fill / checkmark badge inside sidebar item (Khan Academy paints completed icons blue/green)
      const fiberProg = extractFiberItemProgress(a, 14);
      const domNorm = (statusStr || explicitPct !== null || domDone)
        ? normalizeMasteryStatus(statusStr, explicitPct, domDone)
        : null;

      const best = domNorm && fiberProg
        ? (domNorm.pct >= fiberProg.pct ? domNorm : fiberProg)
        : (domNorm || fiberProg);

      if (best) {
        const prevLive = sidebarLiveBySlug[slug];
        if (!prevLive || best.pct >= prevLive.pct) {
          sidebarLiveBySlug[slug] = {
            slug,
            kind,
            completed: Boolean(best.completed && best.pct >= 100),
            pct: best.pct,
            status: best.status,
            label: best.label,
            source: domNorm ? 'sidebar-dom' : 'sidebar-fiber'
          };
        }
      }

      if (best && (best.completed || best.pct > 0 || best.status !== 'UNSTARTED')) {
        upsertKavItemProgress(slug, {
          kind,
          completed: best.completed,
          pct: best.pct,
          status: best.status,
          label: best.label,
          source: domNorm ? 'sidebar-dom' : 'sidebar-fiber'
        });
      }
    }

    // Read Course / Unit Mastery percentage banner from sidebar / mastery header
    let sidebarHeaderPct = kavCourseMasteryInfo.pct;
    const bannerNodes = Array.from(
      document.querySelectorAll(
        'aside [aria-label*="%"], aside h2, aside h3, nav[aria-label*="Tinh thông"] *, [data-testid*="mastery"], [aria-label*="tinh thông"]'
      )
    ).slice(0, 60);
    for (const el of bannerNodes) {
      if (el.closest('#kav-auto-overlay') || el.closest('a[href*="/e/"]')) continue;
      const t = `${el.getAttribute?.('aria-label') || ''} ${el.textContent || ''}`;
      const pm = t.match(/(\d{1,3})\s*%\s*(?:tinh thông|hoàn thành|mastered|thành thạo)/i) ||
                 t.match(/(?:tinh thông|mastered)[^0-9]{0,20}(\d{1,3})\s*%/i);
      if (pm) {
        sidebarHeaderPct = Math.min(100, Number(pm[1]));
        kavCourseMasteryInfo.pct = sidebarHeaderPct;
        kavCourseMasteryInfo.updatedAt = Date.now();
        break;
      }
    }

    const account = detectCurrentAccountIdentity();
    const cur = getCurrentItemSlugAndKind();
    const curProg = cur.slug ? (kavItemProgressMap.get(cur.slug) || sidebarLiveBySlug[cur.slug] || null) : null;
    const progressBySlug = {};
    for (const [k, v] of kavItemProgressMap.entries()) {
      progressBySlug[k] = v;
    }

    return {
      ok: true,
      isLoggedIn: account.isLoggedIn,
      account,
      currentItem: cur,
      currentItemProgress: curProg,
      sidebarLiveBySlug,
      courseMastery: { ...kavCourseMasteryInfo, pct: sidebarHeaderPct },
      progressBySlug,
      completedSlugs: scanAllCompletedVideoSlugs()
    };
  }

  function extractCourseCatalogFromJson(json) {
    const items = [];
    const seen = new Set();
    const course = json?.data?.contentRoute?.listedPathData?.course;
    const units = Array.isArray(course?.unitChildren)
      ? course.unitChildren
      : Array.isArray(course?.units)
        ? course.units
        : [];
    if (!course || units.length === 0) return items;

    const addNode = (node, ch) => {
      if (!node || typeof node !== 'object') return;
      const rawUrl = node.urlWithinCurationNode || node.relativeUrl || node.url || '';
      const m = String(rawUrl).match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
      if (m) {
        const kind = m[1];
        const slug = m[2];
        const key = `${kind}:${slug}`;
        if (!seen.has(key)) {
          seen.add(key);
          const fullUrl = rawUrl.startsWith('http')
            ? rawUrl
            : `${location.origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
          const entry = {
            chapter: ch,
            kind,
            slug,
            contentId: node.id || '',
            progressKey: node.progressKey || '',
            title: node.translatedTitle || node.title || slug,
            url: fullUrl
          };
          items.push(entry);
          if (node.id) kavIdToMetaMap.set(node.id, entry);
          if (node.progressKey) {
            kavProgressKeyToSlug.set(node.progressKey, entry);
            kavIdToMetaMap.set(node.progressKey, entry);
          }
        }
      }
    };

    units.forEach((unit, uIdx) => {
      const ch = uIdx + 1;
      const walkChildren = (arr) => {
        if (!Array.isArray(arr)) return;
        for (const node of arr) {
          if (!node || typeof node !== 'object') continue;
          addNode(node, ch);
          if (Array.isArray(node.curatedChildren)) walkChildren(node.curatedChildren);
          if (Array.isArray(node.allOrderedChildren)) walkChildren(node.allOrderedChildren);
          if (Array.isArray(node.lessons)) walkChildren(node.lessons);
        }
      };
      walkChildren(unit.allOrderedChildren);
      walkChildren(unit.lessons);
    });

    if (Array.isArray(course.masterableExercises)) {
      for (const ex of course.masterableExercises) {
        if (!ex || typeof ex !== 'object') continue;
        const rawUrl = ex.urlWithinCurationNode || ex.relativeUrl || ex.url || '';
        const m = String(rawUrl).match(/\/(e|quiz|test)\/([^/?#]+)/);
        const slug = (m && m[2]) || ex.slug || '';
        if (!slug) continue;
        const meta = { slug, kind: (m && m[1]) || 'e', title: ex.translatedTitle || ex.title || slug };
        if (ex.id) kavIdToMetaMap.set(ex.id, meta);
        if (ex.progressKey) {
          kavProgressKeyToSlug.set(ex.progressKey, meta);
          kavIdToMetaMap.set(ex.progressKey, meta);
        }
      }
    }

    if (course.courseChallenge) {
      addNode(course.courseChallenge, 0);
    }
    return items;
  }

  function scanApolloCacheProgress() {
    try {
      const apollo = window.__APOLLO_CLIENT__ || window.apolloClient;
      if (!apollo || !apollo.cache) return 0;
      const rawCache = typeof apollo.cache.extract === 'function' ? apollo.cache.extract() : apollo.cache.data?.data;
      if (!rawCache || typeof rawCache !== 'object') return 0;
      harvestCatalogAndProgressFromGraphQL(rawCache, 'apollo-cache');
      return Object.keys(rawCache).length;
    } catch (_) {
      return 0;
    }
  }

  /**
   * Exhaustive Read-Only Full Course Scanner ("Quét cạn toàn khóa"):
   * Fetches ContentRouteCourseData + replays captured courseProgressQuery/unitProgressForSubject
   * + scans Apollo cache + live sidebar/page DOM so ALL chapters & ALL item kinds show real KAV %!
   */
  async function exhaustiveScanCourseProgress({ coursePath = '', resetBeforeScan = false } = {}) {
    const detectedCourseMatch = String(location.pathname || '').match(/^\/(math\/[^/?#]+)/);
    const targetPath = coursePath || (detectedCourseMatch ? detectedCourseMatch[1] : 'math/toan-lop-12-viet-nam');
    const doFetch = origFetchRef || window.fetch.bind(window);
    let catalogItems = kavCourseCatalogMap.get(targetPath) || [];
    let fetchedSources = [];

    // Re-detect account FIRST; if caller asked for authoritative refresh (manual scan / account switch), wipe stale RAM progress!
    detectCurrentAccountIdentity();
    if (resetBeforeScan) {
      kavItemProgressMap.clear();
      kavVideoProgressMap.clear();
      kavArticleProgressMap.clear();
      kavCourseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
    }

    // 1. Fetch complete course tree via public ContentRouteCourseData GET (fastly-cacheable!)
    // Also re-fetch when resetBeforeScan is requested so courseId, progressKey maps & user identity are fresh.
    let detectedCourseId = targetPath === 'math/toan-lop-12-viet-nam' ? 'x25f2cdba93ea2a96' : '';
    if (catalogItems.length === 0 || resetBeforeScan) {
      try {
        const tplUrl = capturedGqlTemplates.ContentRouteCourseData?.url || '';
        const hashM = tplUrl.match(/[?&]hash=(\d+)/);
        const pcvM = tplUrl.match(/[?&]pcv=([^&]+)/);
        const hash = hashM ? hashM[1] : '2095191866';
        const pcvParam = pcvM ? `&pcv=${pcvM[1]}` : '';
        const vars = encodeURIComponent(JSON.stringify({ path: targetPath, countryCode: 'VN' }));
        const gqlUrl = `/api/internal/graphql/ContentRouteCourseData?hash=${hash}&fastly_cacheable=persist_until_publish${pcvParam}&variables=${vars}&lang=vi&app=khanacademy`;
        const resp = await doFetch(gqlUrl, { credentials: 'include' });
        if (resp && resp.ok) {
          const json = await resp.json();
          const cid = json?.data?.contentRoute?.listedPathData?.course?.id;
          if (typeof cid === 'string' && cid) detectedCourseId = cid;
          const extracted = extractCourseCatalogFromJson(json);
          if (extracted.length > 0) {
            catalogItems = extracted;
            kavCourseCatalogMap.set(targetPath, extracted);
            fetchedSources.push(`ContentRouteCourseData(${extracted.length})`);
          }
          harvestCatalogAndProgressFromGraphQL(json, gqlUrl);
        }
      } catch (_) {}
    }

    // 2. Replay captured read-only user progress GraphQL templates (or fallback GET courseProgressQuery if logged in)
    let fetchedCourseProgress = false;
    for (const op of ['courseProgressQuery', 'unitProgressForSubject', 'SkillsToProficient_CourseProficiency']) {
      const tpl = capturedGqlTemplates[op];
      if (!tpl || !tpl.url) continue;
      try {
        const init = {
          method: tpl.method || 'POST',
          credentials: 'include',
          headers: tpl.headers || { 'content-type': 'application/json' }
        };
        if (tpl.body && init.method === 'POST') init.body = tpl.body;
        const resp = await doFetch(tpl.url, init);
        if (resp && resp.ok) {
          const json = await resp.json();
          harvestCatalogAndProgressFromGraphQL(json, tpl.url);
          harvestKavVideoProgressFromGraphQL(json, tpl.url);
          fetchedSources.push(op);
          if (op === 'courseProgressQuery') fetchedCourseProgress = true;
        }
      } catch (_) {}
    }
    if (!fetchedCourseProgress && detectedCourseId && detectKavLoggedIn()) {
      try {
        const vars = encodeURIComponent(JSON.stringify({ courseId: detectedCourseId }));
        const cpUrl = `/api/internal/graphql/courseProgressQuery?variables=${vars}&lang=vi&app=khanacademy`;
        const resp = await doFetch(cpUrl, { credentials: 'include' });
        if (resp && resp.ok) {
          const json = await resp.json();
          harvestCatalogAndProgressFromGraphQL(json, cpUrl);
          harvestKavVideoProgressFromGraphQL(json, cpUrl);
          fetchedSources.push('courseProgressQuery');
        }
      } catch (_) {}
    }

    // 3. Scan Apollo in-memory cache + current DOM / Sidebar / Mastery Nav
    const apolloCount = scanApolloCacheProgress();
    if (apolloCount > 0) fetchedSources.push(`apollo(${apolloCount})`);

    const live = readSidebarAndPageProgress();
    const authoritative = Boolean(
      resetBeforeScan ||
      fetchedSources.some((s) => /courseProgress|unitProgress|SkillsToProficient|apollo/i.test(s))
    );
    emitBridgeLog(
      'GQL',
      `🔍 Quét cạn [${targetPath}] (${live.account?.label || 'KAV'}): ${catalogItems.length} mục, ${Object.keys(live.progressBySlug).length} tiến độ KAV (${fetchedSources.join(', ') || 'DOM'})`
    );

    return {
      ...live,
      authoritative,
      coursePath: targetPath,
      catalogItems,
      fetchedSources,
      scannedAt: Date.now()
    };
  }

  /**
   * KAV-Verified Review Article Auto-Scroll Engine (`/a/`):
   * Scrolls the ACTUAL Khan Academy inner scroll container (`div[data-testid="article-renderer-scroll-container"]`),
   * NOT `window`, so KAV fires `POST /api/internal/graphql/updateUserArticleProgress` & `bigbingo/mark_conversions`!
   */
  async function articleControl({ stepFraction = 0.2, scrollToBottom = false } = {}) {
    const slug = getCurrentArticleSlug();
    const isLoggedIn = detectKavLoggedIn();
    const container =
      document.querySelector('[data-testid="article-renderer-scroll-container"]') ||
      document.querySelector('#content-library-content-panel [tabindex="0"]') ||
      document.querySelector('[data-testid="article-renderer"]') ||
      document.scrollingElement ||
      document.documentElement;

    if (!container) {
      return { ok: false, hasArticle: false, slug };
    }

    const isDocScroller = container === document.scrollingElement || container === document.documentElement || container === document.body;
    const maxScroll = Math.max(0, (container.scrollHeight || 0) - (container.clientHeight || window.innerHeight));
    const curTop = isDocScroller ? window.scrollY : container.scrollTop;

    let nextTop = curTop;
    if (scrollToBottom) {
      nextTop = maxScroll;
    } else if (maxScroll > 10) {
      const stepPx = Math.max(220, Math.round(maxScroll * Math.max(0.1, Math.min(0.4, stepFraction))));
      nextTop = Math.min(maxScroll, curTop + stepPx);
    }

    try {
      if (isDocScroller) {
        window.scrollTo({ top: nextTop, behavior: 'smooth' });
      } else {
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ top: nextTop, behavior: 'smooth' });
        } else {
          container.scrollTop = nextTop;
        }
        // Dispatch scroll + wheel events so KA's reading observer immediately registers the scroll progress
        container.dispatchEvent(new Event('scroll', { bubbles: true }));
        container.dispatchEvent(new WheelEvent('wheel', { deltaY: 280, bubbles: true, cancelable: true }));
      }
    } catch (_) {}

    await sleep(320);
    const afterTop = isDocScroller ? window.scrollY : container.scrollTop;
    const scrollPct = maxScroll <= 10 ? 100 : Math.min(100, Math.round((afterTop / maxScroll) * 100));
    const atBottom = maxScroll <= 10 || afterTop >= maxScroll - 24 || scrollPct >= 97;

    // Check sidebar & GraphQL completion for this article
    const sb = readSidebarAndPageProgress();
    const artGql = (slug && kavArticleProgressMap.get(slug)) || { pingCount: 0, completed: false };
    const itemProg = (slug && kavItemProgressMap.get(slug)) || null;
    const sidebarCompleted = Boolean(itemProg?.completed);
    const kavCompleted = Boolean(artGql.completed || sidebarCompleted || (!isLoggedIn && atBottom));

    return {
      ok: true,
      hasArticle: true,
      slug,
      isLoggedIn,
      scrollTop: Math.round(afterTop),
      maxScroll: Math.round(maxScroll),
      scrollPct,
      atBottom,
      gqlPings: artGql.pingCount || 0,
      sidebarCompleted,
      kavCompleted,
      progressBySlug: sb.progressBySlug
    };
  }

  /**
   * Captures visible Graphie <img> or inline <svg> inside question root as base64 PNG (for multimodal Gemini API).
   */
  async function captureQuestionImage() {
    try {
      const root = findQuestionRoot();
      const img = Array.from(root.querySelectorAll('img')).find((el) => {
        if (!isVisible(el) || isInsideHintArea(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 60 && r.height >= 40;
      });
      if (img && img.src) {
        const w = Math.min(760, Math.max(120, Math.round(img.naturalWidth || img.width || 400)));
        const h = Math.min(540, Math.max(90, Math.round((w * (img.naturalHeight || img.height || 300)) / Math.max(1, img.naturalWidth || img.width || 400))));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        try {
          const tmp = new Image();
          tmp.crossOrigin = 'anonymous';
          await new Promise((res, rej) => {
            tmp.onload = res;
            tmp.onerror = rej;
            tmp.src = img.src;
          });
          ctx.drawImage(tmp, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png');
          return { ok: true, mimeType: 'image/png', base64: dataUrl.split(',')[1], alt: img.alt || '' };
        } catch (_) {
          // Cross-origin fallback: return URL & alt so caller still has metadata
          return { ok: false, imageUrl: img.src, alt: img.alt || '' };
        }
      }
    } catch (_) {}
    return { ok: false };
  }

  function scanAllCompletedVideoSlugs() {
    const done = new Set();
    for (const [slug, rec] of kavVideoProgressMap.entries()) {
      if (rec && rec.completed) done.add(slug);
    }
    for (const [slug, rec] of kavItemProgressMap.entries()) {
      if (rec && rec.kind === 'v' && rec.completed) done.add(slug);
    }
    for (const a of Array.from(document.querySelectorAll('a[href*="/v/"]'))) {
      const m = String(a.href || '').match(/\/v\/([^/?#]+)/);
      if (!m) continue;
      const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
      if (rawTxt.includes('nội dung kế tiếp')) continue;
      const labelBag = [
        a.getAttribute('aria-label') || '',
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.textContent || ''}`
        )
      ].join(' ').toLowerCase();
      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|đang tiến hành|not completed|not started|in progress/i.test(labelBag);
      const hasPos = /(?:đã hoàn thành|đã xem|\bcompleted\b)/i.test(labelBag);
      if ((hasPos && !hasNeg) || checkFiberCompletionStatus(a, 12)) {
        done.add(m[1]);
      }
    }
    return Array.from(done);
  }

  function setControlledReactInputValue(el, value) {
    if (!el) return false;
    try {
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      const tracker = el._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') {
        tracker.setValue('__kav_prev__');
      }
      if (setter) setter.call(el, String(value));
      else el.value = String(value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      try {
        const fiberKey = Object.keys(el).find((k) => k.startsWith('__reactProps$') || k.startsWith('__reactFiber$'));
        if (fiberKey) {
          const props = fiberKey.startsWith('__reactProps$') ? el[fiberKey] : el[fiberKey]?.memoizedProps;
          if (props && typeof props.onChange === 'function') {
            props.onChange({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} });
          }
        }
      } catch (_) {}
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Auto-fills Khan Academy Login Form (Email/Username + Password) and clicks "Đăng nhập".
   */
  async function autoFillKavLogin({ username = '', password = '' } = {}) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (!u || !p) {
      return { ok: false, reason: 'Thiếu Email/Tên đăng nhập hoặc Mật khẩu.' };
    }

    const allInputs = Array.from(document.querySelectorAll('input')).filter(
      (el) => isVisible(el) && !el.closest('#kav-auto-overlay')
    );
    const userInput =
      allInputs.find((el) => /identifier|username|email|login/i.test(`${el.id} ${el.name} ${el.getAttribute('data-testid') || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`)) ||
      allInputs.find((el) => el.type === 'email' || el.type === 'text');
    const passInput =
      allInputs.find((el) => el.type === 'password') ||
      allInputs.find((el) => /password|mật khẩu/i.test(`${el.id} ${el.name} ${el.getAttribute('data-testid') || ''} ${el.getAttribute('aria-label') || ''}`));

    if (!userInput || !passInput) {
      return {
        ok: false,
        needsLoginPage: !location.pathname.includes('/login'),
        reason: 'Chưa thấy ô nhập tài khoản / mật khẩu trên trang.'
      };
    }

    setControlledReactInputValue(userInput, u);
    await sleep(160);
    setControlledReactInputValue(passInput, p);
    await sleep(280);

    const btns = Array.from(document.querySelectorAll('button, [role="button"], input[type="submit"]')).filter(
      (b) => isVisible(b) && !b.closest('#kav-auto-overlay')
    );
    const submitBtn =
      btns.find((b) => /log-in-submit|login-submit/i.test(b.getAttribute('data-testid') || '')) ||
      btns.find((b) => b.type === 'submit' && /đăng nhập|log in|sign in/i.test((b.innerText || b.value || '').trim())) ||
      btns.find((b) => /^(đăng nhập|log in|sign in)$/i.test((b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim()));

    if (!submitBtn) {
      return { ok: false, reason: 'Không tìm thấy nút Đăng nhập.' };
    }
    if (submitBtn.disabled || submitBtn.getAttribute('aria-disabled') === 'true') {
      // Retry firing input events once more
      setControlledReactInputValue(userInput, u);
      setControlledReactInputValue(passInput, p);
      await sleep(250);
    }

    submitBtn.click();
    await sleep(500);

    const errBanner = document.querySelector('[role="alert"], [data-testid*="error"], .error-message');
    const errText = errBanner && isVisible(errBanner) && !errBanner.closest('#kav-auto-overlay')
      ? (errBanner.innerText || errBanner.textContent || '').replace(/\s+/g, ' ').trim()
      : '';

    return { ok: true, submitted: true, errorText: errText };
  }

  /**
   * Cleanly logs out the current Khan Academy account & clears RAM progress cache.
   */
  async function triggerKavLogout() {
    resetInMemoryProgressForAccountSwitch('Đang đăng xuất...');
    try {
      const directLogout = Array.from(document.querySelectorAll('a[href*="/logout"], button')).find((el) => {
        if (!isVisible(el) || el.closest('#kav-auto-overlay')) return false;
        const txt = (el.innerText || el.textContent || '').trim().toLowerCase();
        return txt === 'đăng xuất' || txt === 'log out' || String(el.getAttribute('href') || '').includes('/logout');
      });
      if (directLogout) {
        directLogout.click();
        return { ok: true, method: 'dom-click' };
      }
      // Open profile dropdown to reveal Logout button
      const profBtn = document.querySelector(
        '[data-testid="header-profile-button"], [data-testid*="user-dropdown"], nav[aria-label="tiêu đề trang"] button[aria-haspopup="menu"]'
      );
      if (profBtn && isVisible(profBtn)) {
        profBtn.click();
        await sleep(350);
        const menuLogout = Array.from(document.querySelectorAll('a[href*="/logout"], button, [role="menuitem"]')).find((el) => {
          if (!isVisible(el) || el.closest('#kav-auto-overlay')) return false;
          const txt = (el.innerText || el.textContent || '').trim().toLowerCase();
          return txt === 'đăng xuất' || txt === 'log out' || String(el.getAttribute('href') || '').includes('/logout');
        });
        if (menuLogout) {
          menuLogout.click();
          return { ok: true, method: 'menu-click' };
        }
      }
    } catch (_) {}

    // Reliable fallback: official KA logout route
    try {
      location.assign(`${location.origin}/logout`);
      return { ok: true, method: 'logout-url' };
    } catch (_) {
      return { ok: false, reason: 'Không thể điều hướng tới /logout' };
    }
  }

  // =========================================================================
  // 4. Bridge Message Listener (Cross-World Safe via postMessage)
  // =========================================================================
  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== 'kav-content-req' || !data.id) return;

    const { id, action, payload } = data;
    let result = null;
    try {
      if (action === 'inspect_question') {
        result = inspectQuestion();
      } else if (action === 'fill_answer') {
        result = await fillAnswer(payload || {});
      } else if (action === 'select_radio') {
        result = await selectRadioChoice(payload || {});
      } else if (action === 'select_multiple_radios') {
        result = await selectMultipleRadios(payload || {});
      } else if (action === 'select_dropdown') {
        result = await selectDropdownOption(payload || {});
      } else if (action === 'fill_multi_widgets') {
        result = await fillMultiWidgets(payload || {});
      } else if (action === 'extract_hint_conclusion') {
        result = extractHintConclusion(payload || {});
      } else if (action === 'video_control') {
        const sb = ensureSidebarOpen(payload?.keepSidebarOpen !== false);
        const vRes = await videoControl(payload || {});
        const prog = readSidebarAndPageProgress();
        result = { ...(vRes || {}), sidebarOpen: sb.sidebarOpen, completedSlugs: prog.completedSlugs, progressBySlug: prog.progressBySlug, courseMastery: prog.courseMastery };
      } else if (action === 'article_control') {
        const sb = ensureSidebarOpen(payload?.keepSidebarOpen !== false);
        const aRes = await articleControl(payload || {});
        result = { ...(aRes || {}), sidebarOpen: sb.sidebarOpen };
      } else if (action === 'read_sidebar_progress') {
        result = readSidebarAndPageProgress();
      } else if (action === 'get_account_identity') {
        result = { ok: true, account: detectCurrentAccountIdentity() };
      } else if (action === 'exhaustive_scan') {
        result = await exhaustiveScanCourseProgress(payload || {});
      } else if (action === 'capture_question_image') {
        result = await captureQuestionImage();
      } else if (action === 'ensure_sidebar') {
        result = ensureSidebarOpen(true);
      } else if (action === 'scan_completed') {
        const prog = readSidebarAndPageProgress();
        result = { completedSlugs: prog.completedSlugs, slugs: prog.completedSlugs, progressBySlug: prog.progressBySlug, courseMastery: prog.courseMastery, currentItemProgress: prog.currentItemProgress };
      } else if (action === 'click_inpage_item') {
        result = await clickInPageItem(payload || {});
      } else if (action === 'trigger_react_click') {
        result = await triggerReactClick(payload || {});
      } else if (action === 'auto_fill_kav_login') {
        result = await autoFillKavLogin(payload || {});
      } else if (action === 'trigger_kav_logout') {
        result = await triggerKavLogout();
      } else {
        result = { ok: false, reason: `Unknown action: ${action}` };
      }
    } catch (err) {
      result = { ok: false, reason: err?.message || String(err) };
    }

    window.postMessage(
      {
        source: 'kav-bridge-res',
        id,
        result
      },
      '*'
    );
  });

  window.KAVPageBridge = {
    decodeMathJaxNode,
    extractSingleMathSpanLatex,
    extractLatexFromElement,
    inspectQuestion,
    extractHintConclusion,
    selectDropdownOption,
    ensureSidebarOpen,
    scanAllCompletedVideoSlugs,
    readSidebarAndPageProgress,
    detectCurrentAccountIdentity,
    exhaustiveScanCourseProgress,
    articleControl,
    captureQuestionImage,
    videoControl,
    autoFillKavLogin,
    triggerKavLogout,
    ingestGraphQLPayload: harvestPerseusItemsFromGraphQL,
    ingestVideoGraphQLPayload: harvestKavVideoProgressFromGraphQL,
    ingestProgressGraphQLPayload: harvestCatalogAndProgressFromGraphQL
  };
})();
