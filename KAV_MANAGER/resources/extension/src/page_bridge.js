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
        const uap = node.updateUserArticleProgress || {};
        const uapDone = Boolean(
          uap.completed ||
          uap.userArticleProgress?.completed ||
          uap.articleProgress?.completed ||
          uap.progress?.completed ||
          uap.content?.progress?.completed ||
          /^(COMPLETE|COMPLETED)$/i.test(String(uap.completionStatus || uap.progress?.completionStatus || ''))
        );
        if (rec.pingCount >= 2 || uapDone) {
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
    if (btn.disabled || (typeof btn.hasAttribute === 'function' && btn.hasAttribute('disabled') && btn.getAttribute('disabled') !== 'false')) return false;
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
    // Mathematical Bold Capital A..Z (U+1D400..U+1D419) & Small a..z (U+1D41A..U+1D433)
    if (cp >= 0x1d400 && cp <= 0x1d419) return String.fromCharCode(0x41 + (cp - 0x1d400));
    if (cp >= 0x1d41a && cp <= 0x1d433) return String.fromCharCode(0x61 + (cp - 0x1d41a));
    // Mathematical Double-Struck A..Z (U+1D538..U+1D551) & Common Blackboard Bold
    if (cp === 0x211d || cp === 0x1d549) return '\\R ';
    if (cp === 0x211a || cp === 0x1d548) return '\\Q ';
    if (cp === 0x2124 || cp === 0x1d551) return '\\Z ';
    if (cp === 0x2115 || cp === 0x1d545) return '\\N ';
    if (cp === 0x2102 || cp === 0x1d53a) return '\\C ';
    if (cp >= 0x1d538 && cp <= 0x1d551) return String.fromCharCode(0x41 + (cp - 0x1d538));
    // Mathematical Bold / Double-Struck / Sans Digits 0..9
    if (cp >= 0x1d7ce && cp <= 0x1d7d7) return String.fromCharCode(0x30 + (cp - 0x1d7ce));
    if (cp >= 0x1d7d8 && cp <= 0x1d7e1) return String.fromCharCode(0x30 + (cp - 0x1d7d8));
    if (cp >= 0x1d7e2 && cp <= 0x1d7eb) return String.fromCharCode(0x30 + (cp - 0x1d7e2));
    if (cp >= 0x1d7ec && cp <= 0x1d7f5) return String.fromCharCode(0x30 + (cp - 0x1d7ec));
    if (cp === 0x222b) return '\\int ';
    if (cp === 0x2212) return '-';
    if (cp === 0x2223 || cp === 0x2758 || cp === 0x007c || cp === 0xff5c) return '|';
    if (cp === 0x00d7 || cp === 0x22c5 || cp === 0x00b7) return '*';
    if (cp === 0x03c0 || cp === 0x1d70b) return '\\pi ';
    if (cp === 0x221e) return '\\infty ';
    if (cp === 0x2264) return '\\le ';
    if (cp === 0x2265) return '\\ge ';
    if (cp === 0x2260) return '\\ne ';
    if (cp === 0x2248) return '\\approx ';
    if (cp === 0x2032) return "'";
    // Set theory & logic operators + braces
    if (cp === 0x2229) return '\\cap ';
    if (cp === 0x222a) return '\\cup ';
    if (cp === 0x2208) return '\\in ';
    if (cp === 0x2209) return '\\notin ';
    if (cp === 0x2282) return '\\subset ';
    if (cp === 0x2283) return '\\supset ';
    if (cp === 0x2286) return '\\subseteq ';
    if (cp === 0x2287) return '\\supseteq ';
    if (cp === 0x2216 || cp === 0x005c) return ' \\setminus ';
    if (cp === 0x2205) return '\\emptyset ';
    if (cp === 0x2200) return '\\forall ';
    if (cp === 0x2203) return '\\exists ';
    if (cp === 0x21d2) return '\\Rightarrow ';
    if (cp === 0x21d4) return '\\Leftrightarrow ';
    if (cp === 0x007b) return '\\{';
    if (cp === 0x007d) return '\\}';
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
      if (cAttr === '7B') return '\\{';
      if (cAttr === '7D') return '\\}';
      if (cAttr === '28') return '(';
      if (cAttr === '29') return ')';
      if (cAttr === '5B') return '[';
      if (cAttr === '5D') return ']';
      if (cAttr === '27E8') return '\\langle ';
      if (cAttr === '27E9') return '\\rangle ';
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

  function decodeSpokenMathAriaLabel(aria) {
    const raw = String(aria || '').trim();
    if (!raw) return '';
    return raw
      .replace(/StartFraction\s+([\s\S]+?)\s+Over\s+([\s\S]+?)\s+EndFraction/gi, '\\frac{$1}{$2}')
      .replace(/\bStartSet\b/gi, '\\{')
      .replace(/\bEndSet\b/gi, '\\}')
      .replace(/\bempty\s+set\b/gi, '\\emptyset')
      .replace(/\bis\s+not\s+an\s+element\s+of\b|\bnot\s+element\s+of\b/gi, ' \\notin ')
      .replace(/\bis\s+an\s+element\s+of\b|\belement\s+of\b/gi, ' \\in ')
      .replace(/\bis\s+a\s+subset\s+of\b|\bsubset\s+of\b/gi, ' \\subset ')
      .replace(/\bintersection\b|\bintersect\b/gi, ' \\cap ')
      .replace(/\bunion\b/gi, ' \\cup ')
      .replace(/\bleft\s+brace\b/gi, '\\{')
      .replace(/\bright\s+brace\b/gi, '\\}')
      .replace(/\bleft\s+parenthesis\b/gi, '(')
      .replace(/\bright\s+parenthesis\b/gi, ')')
      .replace(/\bleft\s+bracket\b/gi, '[')
      .replace(/\bright\s+bracket\b/gi, ']')
      .replace(/\bless\s+than\s+or\s+equal\s+to\b/gi, ' \\le ')
      .replace(/\bgreater\s+than\s+or\s+equal\s+to\b/gi, ' \\ge ')
      .replace(/\bless\s+than\b/gi, ' < ')
      .replace(/\bgreater\s+than\b/gi, ' > ')
      .replace(/\bequals\b/gi, ' = ')
      .replace(/\bnegative\b|\bminus\b|âm/gi, ' - ')
      .replace(/\bplus\b/gi, ' + ')
      .replace(/\bcomma\b/gi, ', ')
      .replace(/\bdegrees?\b|độ/gi, '°')
      .replace(/\binfinity\b/gi, '\\infty')
      .replace(/\bpi\b/gi, '\\pi')
      .replace(/\breal\s+numbers\b/gi, '\\R')
      .replace(/\brational\s+numbers\b/gi, '\\Q')
      .replace(/\bintegers\b/gi, '\\Z')
      .replace(/\bnatural\s+numbers\b/gi, '\\N')
      .replace(/\s+/g, ' ')
      .trim();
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

    const aria = sp.getAttribute?.('aria-label') || sp.querySelector?.('[aria-label]')?.getAttribute?.('aria-label') || '';
    if (aria) {
      const spoken = decodeSpokenMathAriaLabel(aria);
      if (spoken) return spoken;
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

  function extractPerseusItemHints(seedEl, rootEl, capturedEntry) {
    const normalizeHintsArr = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return [];
      return arr
        .map((h) => (typeof h === 'string' ? h : (h && typeof h.content === 'string' ? h.content : '')))
        .map((s) => s.replace(/\r\n/g, '\n').trim())
        .filter(Boolean);
    };
    const fromCaptured = normalizeHintsArr(capturedEntry?.hints);
    if (fromCaptured.length > 0) return fromCaptured;
    const starts = [seedEl, rootEl].filter(Boolean);
    for (const start of starts) {
      let f = getReactFiber(start);
      for (let depth = 0; f && depth < 60; depth++, f = f.return) {
        const p = f.memoizedProps;
        if (!p || typeof p !== 'object') continue;
        const cand =
          p?.item?.hints ||
          p?.hints ||
          p?.assessmentItem?.item?.hints ||
          p?.itemData?.hints;
        const cleaned = normalizeHintsArr(cand);
        if (cleaned.length > 0) return cleaned;
      }
    }
    return [];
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

  function matchCapturedQuestionToDom({ domLatexList, plainRootText, choices, widgetType, domGraphieHashes = [] }) {
    if (capturedPerseusList.length === 0) return null;

    const normDomMath = domLatexList.map(normalizeForMatch).filter((x) => x.length >= 2);
    const normPlain = String(plainRootText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    const domHashSet = new Set((domGraphieHashes || []).filter(Boolean));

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
      } else if (widgetType === 'label_image' && wTypes.includes('label-image')) {
        score += 6;
      } else if (widgetType === 'orderer' && wTypes.includes('orderer')) {
        score += 6;
      } else if (widgetType === 'grapher' && wTypes.includes('grapher')) {
        score += 6;
      } else if (widgetType === 'dropdown' && wTypes.includes('dropdown')) {
        score += 3;
      } else if (widgetType === 'multi_widget' && wTypes.length >= 2) {
        score += 3;
      } else if (widgetType !== 'none' && wTypes.length > 0) {
        // Slight penalty on mismatched widget family
        score -= 3;
      }

      // Strongest possible signal for image/graph/label-image questions: exact Graphie hash match!
      let hashHits = 0;
      if (domHashSet.size > 0) {
        const qJsonStr = JSON.stringify(q).toLowerCase();
        for (const h of domHashSet) {
          if (qJsonStr.includes(h)) {
            hashHits++;
            score += 18;
          }
        }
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

      if (hashHits === 0 && mathHits === 0 && proseChunks.length > 0 && score < 6) continue;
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

  function extractFirstGraphieHash(str) {
    const s = String(str || '');
    const m = s.match(/ka-perseus-graphie\/([a-f0-9]{20,64})/i);
    if (m) return m[1].toLowerCase();
    const mSvg = s.match(/(https?:\/\/[^"')\s]*\/ka-(?:content|perseus)-images\/[^"')\s]+\.svg(?:\?[^"')\s]*)?)/i);
    if (mSvg) return mSvg[1];
    const mRel = s.match(/(?:^|\/)(ka-(?:content|perseus)-images\/[^"')\s]+\.svg(?:\?[^"')\s]*)?)/i);
    return mRel ? `https://cdn.kastatic.org/${mRel[1]}` : '';
  }

  function findModernChoicesList(container) {
    if (!container) return null;
    const lists = Array.from(container.querySelectorAll('ul, [role="list"]')).filter(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('#kav-auto-overlay') &&
        !el.closest('.perseus-widget-matcher') &&
        !el.closest('.perseus-widget-radio, [role="radiogroup"], fieldset')
    );
    return (
      lists.find((ul) => {
        const ariaLbl = (ul.getAttribute('aria-label') || '').trim();
        if (/^(choices|lựa chọn|các lựa chọn)$/i.test(ariaLbl)) return true;
        const lblIds = (ul.getAttribute('aria-labelledby') || '').trim().split(/\s+/).filter(Boolean);
        for (const id of lblIds) {
          const lblEl = document.getElementById(id);
          const txt = (lblEl?.innerText || lblEl?.textContent || '').trim();
          if (/^(choices|lựa chọn|các lựa chọn)$/i.test(txt)) return true;
        }
        return Boolean(ul.querySelector('li button[aria-haspopup="menu"], li button[aria-label*="web+graphie://"]'));
      }) || null
    );
  }

  function findModernSlotOl(container) {
    if (!container) return null;
    const scope = container.closest?.('.perseus-widget-container') || container;
    return (
      Array.from(scope.querySelectorAll('ol')).find(
        (ol) =>
          isVisible(ol) &&
          !isInsideHintArea(ol) &&
          (ol.querySelector('[data-blank]') || ol.closest('.perseus-widget-container')?.querySelector('ul[aria-labelledby], ul[aria-label="Choices"]'))
      ) || null
    );
  }

  function findModernWidgetWrapper(ul, scopeRoot) {
    if (!ul) return null;
    const wc = ul.closest('.perseus-widget-container');
    if (wc && isVisible(wc) && !isInsideHintArea(wc) && wc !== scopeRoot) return wc;
    let cur = ul.parentElement;
    for (let d = 0; cur && cur !== scopeRoot && d < 3; d++, cur = cur.parentElement) {
      if (cur.querySelector('ol') && !cur.querySelector('[role="radio"], [role="radiogroup"]')) {
        return cur;
      }
    }
    return ul;
  }

  function extractDomCardMeta(el) {
    const tex = extractLatexFromElement(el);
    const img = el.querySelector?.('img[src], img[data-src], img[alt]');
    const imgSrc = img?.getAttribute?.('src') || img?.getAttribute?.('data-src') || img?.src || '';
    const fiberContent = extractChoiceFiberContent(el) ||
      (el.firstElementChild ? extractChoiceFiberContent(el.firstElementChild) : '');
    const btnAria = (el.querySelector?.('button[aria-label]')?.getAttribute('aria-label') || el.getAttribute?.('aria-label') || '').trim();
    const mdMatch = (fiberContent || btnAria).match(/!\[([^\]]*)\]\(([^)]+)\)/);
    const h =
      extractFirstGraphieHash(imgSrc) ||
      extractFirstGraphieHash(fiberContent) ||
      extractFirstGraphieHash(mdMatch ? mdMatch[2] : btnAria);
    const alt = (
      (img?.getAttribute?.('alt') || img?.alt || '').trim() ||
      (mdMatch ? mdMatch[1].trim() : '') ||
      (!img && btnAria && !btnAria.includes('![') ? btnAria : '')
    );
    const txt = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    const fallbackMd = h
      ? (h.startsWith('http') ? `![${alt}](${h})` : `![${alt}](web+graphie://cdn.kastatic.org/ka-perseus-graphie/${h})`)
      : '';
    return { text: tex.join(' ') || fiberContent || txt || fallbackMd || alt, alt, hash: h, aria: btnAria };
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

    // Detect Perseus `label-image` FIRST (live KAV uses `.perseus-label-image-widget-instructions` + `0x0` marker `<button role="combobox">`!)
    let labelImageRoot = Array.from(
      root.querySelectorAll('.perseus-widget-label-image, [data-testid*="label-image"], [class*="label-image"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')) || null;
    if (labelImageRoot && labelImageRoot.classList?.contains('perseus-label-image-widget-instructions')) {
      labelImageRoot =
        labelImageRoot.closest?.('.perseus-widget-container, .perseus-renderer, .paragraph') ||
        labelImageRoot.parentElement ||
        labelImageRoot;
    }
    if (!labelImageRoot) {
      const liInstr = Array.from(root.querySelectorAll('.perseus-label-image-widget-instructions')).find(
        (el) => isVisible(el) && !isInsideHintArea(el)
      );
      if (liInstr) {
        labelImageRoot = liInstr.closest?.('.perseus-widget-container, .perseus-renderer, .paragraph') || liInstr.parentElement;
      }
    }

    const dropdownEls = Array.from(
      root.querySelectorAll('select.perseus-dropdown, select, button[role="combobox"], button[aria-haspopup="listbox"], [data-testid*="dropdown"] button')
    ).filter(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('#kav-auto-overlay') &&
        !(labelImageRoot && labelImageRoot.contains(el))
    );
    const dropdownEl = dropdownEls[0] || null;

    const ordererRoot = Array.from(
      root.querySelectorAll('.perseus-widget-orderer, .draggy-boxy-thing.orderer, .orderer.perseus-clearfix, [class*="orderer"], [data-testid*="orderer"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')) || null;

    let sorterRoot = Array.from(
      root.querySelectorAll('.perseus-widget-sorter, .perseus-sortable, [class*="perseus-widget-sorter"], [data-testid*="sorter"], ul[aria-label="Choices"], [role="list"][aria-label="Choices"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay') && !el.closest('.perseus-widget-matcher')) || null;
    if (!sorterRoot && !ordererRoot) {
      const modernChoicesUl = findModernChoicesList(root);
      if (modernChoicesUl) {
        sorterRoot = findModernWidgetWrapper(modernChoicesUl, root);
      }
    }

    const matcherRoot = Array.from(
      root.querySelectorAll('.perseus-widget-matcher, [class*="perseus-widget-matcher"], [data-testid*="matcher"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')) || null;

    const categorizerRoot = Array.from(
      root.querySelectorAll('.perseus-widget-categorizer, .categorizer-container, table.categorizer-table, [class*="categorizer"], [data-testid*="categorizer"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')) || null;

    const grapherRoot = Array.from(
      root.querySelectorAll('.perseus-widget-grapher, .perseus-widget-interactive-graph, [class*="grapher"], [data-testid*="grapher"], .mafs-graph-container, .mafs-graph, [data-testid="movable-asymptote"], [data-testid="movable-point__focusable-handle"], [data-testid="movable-point"], g.movable-circle-focusable-handle')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')) || null;

    const seedEl =
      mqEl ||
      numInput ||
      radioButtons[0] ||
      dropdownEl ||
      ordererRoot ||
      sorterRoot ||
      matcherRoot ||
      categorizerRoot ||
      grapherRoot ||
      labelImageRoot ||
      root.querySelector('.mathjax-wrapper, mjx-container, .katex') ||
      root;

    const domLatexList = extractLatexFromElement(root);
    const plainRootText = (root.innerText || root.textContent || '').trim();

    const radioChoiceContainers = new Set();

    // Extract rendered choices in LIVE SHUFFLED DOM ORDER!
    // CRITICAL: Always prefer <li> / [role="listitem"] / .perseus-radio-option FIRST so an inner
    // [class*="choice"] icon wrapper NEVER cuts off the sibling math formula or choice graph <img>!
    const choices = radioButtons.map((btn, index) => {
      const container =
        btn.closest('li, [role="listitem"], .perseus-radio-option') ||
        btn.closest('label') ||
        btn.closest('[class*="choice"]') ||
        btn.parentElement ||
        btn;
      if (container && container !== root) radioChoiceContainers.add(container);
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
      const choiceImg = container.querySelector?.('img[src], img[alt]') || null;
      const imgSrc = choiceImg?.getAttribute?.('src') || choiceImg?.src || '';
      const imgAlt = (choiceImg?.getAttribute?.('alt') || choiceImg?.alt || '').trim();
      const graphieHash = extractFirstGraphieHash(fiberContent) || extractFirstGraphieHash(imgSrc);
      const imgMarkdown = graphieHash
        ? (graphieHash.startsWith('http')
            ? `![${imgAlt}](${graphieHash})`
            : `![${imgAlt}](web+graphie://cdn.kastatic.org/ka-perseus-graphie/${graphieHash})`)
        : (imgAlt ? `![${imgAlt}](${imgSrc})` : '');
      const bestContent = fiberContent || choiceTex.join(' ') || imgMarkdown || visText;
      const bestLatex = fiberContent || choiceTex.join(' ') || imgAlt || visText;
      return {
        index,
        content: bestContent,
        latex: bestLatex,
        text: visText || imgAlt,
        imgAlt,
        imgSrc,
        graphieHash,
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

    // Group radio buttons into separate radioGroups when a question has 2+ radio widgets (e.g. Grade 10 #49, #71)
    const radioGroups = [];
    if (choices.length >= 2) {
      const grpMap = new Map();
      radioButtons.forEach((btn, idx) => {
        const grpEl =
          btn.closest('.perseus-widget-radio, [role="radiogroup"], fieldset, ul') ||
          root;
        if (!grpMap.has(grpEl)) grpMap.set(grpEl, []);
        grpMap.get(grpEl).push(choices[idx]);
      });
      if (grpMap.size >= 2) {
        for (const arr of grpMap.values()) {
          if (arr.length >= 2) radioGroups.push(arr);
        }
      }
    }

    let widgetType = 'none';
    if (ordererRoot) widgetType = 'orderer';
    else if (grapherRoot && (textInputs.length + mqFields.length >= 1)) widgetType = 'multi_widget';
    else if (grapherRoot) widgetType = 'grapher';
    else if (labelImageRoot) widgetType = 'label_image';
    else if (categorizerRoot && textInputs.length === 0 && mqFields.length === 0) widgetType = 'categorizer';
    else if ((sorterRoot || matcherRoot || categorizerRoot) && (textInputs.length + mqFields.length >= 1)) widgetType = 'multi_widget';
    else if (matcherRoot) widgetType = 'matcher';
    else if (sorterRoot) widgetType = 'sorter';
    else if (radioGroups.length >= 2) widgetType = 'multi_widget';
    else if (textInputs.length + mqFields.length >= 1 && choices.length >= 2) widgetType = 'multi_widget';
    else if (mqFields.length + textInputs.length >= 2) widgetType = 'multi_widget';
    else if (dropdownEls.length >= 1 && (textInputs.length >= 1 || mqFields.length >= 1)) widgetType = 'multi_widget';
    else if (dropdownEls.length >= 2) widgetType = 'multi_widget';
    else if (mqEl) widgetType = 'expression';
    else if (numInput) widgetType = 'numeric';
    else if (choices.length >= 2) widgetType = 'radio';
    else if (dropdownEl) widgetType = 'dropdown';

    const domGraphieHashes = Array.from(
      new Set(
        Array.from(
          root.querySelectorAll('img[src*="ka-perseus-graphie"], img[src*="ka-content-images"][src*=".svg"], img[src*="ka-perseus-images"][src*=".svg"]')
        )
          .filter((img) => !isInsideHintArea(img))
          .map((img) => extractFirstGraphieHash(img.getAttribute('src') || img.src || ''))
          .filter(Boolean)
      )
    );

    // 1. Direct Fiber Perseus question -> 2. Fiber itemId in passive GraphQL cache -> 3. DOM-matched GraphQL item
    const fiberCapturedEntry = extractFiberCapturedEntry(seedEl, root);
    const qObj =
      extractPerseusQuestionObject(seedEl) ||
      fiberCapturedEntry?.question ||
      matchCapturedQuestionToDom({ domLatexList, plainRootText, choices, widgetType, domGraphieHashes });

    // Extract orderer / grapher / label-image / categorizer / sorter / matcher / explanation metadata from Perseus widgets
    let ordererOptions = null;
    let grapherMeta = null;
    let labelImageMeta = null;
    let categorizerMeta = null;
    let sorterMeta = null;
    let matcherMeta = null;
    const explanationTexts = [];
    const allDropdownOptions = [];
    if (qObj?.widgets) {
      const sortedKeys = Object.keys(qObj.widgets).sort((a, b) => {
        const na = parseInt(a.replace(/\D+/g, ''), 10) || 0;
        const nb = parseInt(b.replace(/\D+/g, ''), 10) || 0;
        return na - nb || a.localeCompare(b);
      });
      for (const wKey of sortedKeys) {
        const w = qObj.widgets[wKey];
        if (w?.type === 'explanation' && w.options?.explanation) {
          explanationTexts.push(String(w.options.explanation));
        }
        if (w?.type === 'categorizer' && w.options) {
          categorizerMeta = {
            items: Array.isArray(w.options.items) ? w.options.items.map((x) => String(x || '').trim()) : [],
            categories: Array.isArray(w.options.categories) ? w.options.categories.map((x) => String(x || '').trim()) : []
          };
          if (widgetType === 'none' || widgetType === 'radio') widgetType = 'categorizer';
        }
        if (w?.type === 'sorter' && w.options) {
          const cards = Array.isArray(w.options.correct) ? w.options.correct.map((x) => String(x || '').trim()) : [];
          sorterMeta = {
            layout: w.options.layout || 'horizontal',
            cards,
            cardAlts: cards.map((c) => {
              const m = c.match(/!\[([^\]]*)\]/);
              return m ? m[1] : '';
            }),
            cardHashes: cards.map((c) => extractFirstGraphieHash(c))
          };
          if (widgetType === 'none' || widgetType === 'orderer') widgetType = 'sorter';
        }
        if (w?.type === 'matcher' && w.options) {
          const left = Array.isArray(w.options.left) ? w.options.left.map((x) => String(x || '').trim()) : [];
          const right = Array.isArray(w.options.right) ? w.options.right.map((x) => String(x || '').trim()) : [];
          matcherMeta = {
            left,
            right,
            rightHashes: right.map((c) => extractFirstGraphieHash(c)),
            rightAlts: right.map((c) => {
              const m = c.match(/!\[([^\]]*)\]/);
              return m ? m[1] : '';
            })
          };
          if (widgetType === 'none') widgetType = 'matcher';
        }
        if (w?.type === 'dropdown' && Array.isArray(w.options?.choices)) {
          const opts = w.options.choices.map((c) => String(c?.content || '').trim()).filter(Boolean);
          if (opts.length > 0) {
            allDropdownOptions.push(opts);
            if (dropdownOptions.length === 0) dropdownOptions = opts;
            if (widgetType === 'none') widgetType = 'dropdown';
          }
        }
        if (w?.type === 'orderer' && Array.isArray(w.options?.options)) {
          ordererOptions = w.options.options.map((o) => String(o?.content || '').trim()).filter(Boolean);
          if (widgetType === 'none' || widgetType === 'sorter') widgetType = 'orderer';
        }
        if ((w?.type === 'grapher' || w?.type === 'interactive-graph') && w.options) {
          const bgHash = extractFirstGraphieHash(w.options.backgroundImage?.url || '');
          grapherMeta = {
            widgetKind: w.type,
            availableTypes: w.options.availableTypes || (w.options.graph?.type ? [w.options.graph.type] : []),
            range: w.options.graph?.range || w.options.range || [[-10, 10], [-10, 10]],
            step: w.options.graph?.step || w.options.step || [1, 1],
            graphieHash: bgHash
          };
          if (bgHash && !domGraphieHashes.includes(bgHash)) domGraphieHashes.push(bgHash);
          if (widgetType === 'none') widgetType = 'grapher';
        }
        if (w?.type === 'label-image' && w.options) {
          const imgUrl = String(w.options.imageUrl || '');
          labelImageMeta = {
            imageUrl: imgUrl,
            graphieHash: extractFirstGraphieHash(imgUrl),
            imageAlt: String(w.options.imageAlt || ''),
            choices: Array.isArray(w.options.choices) ? w.options.choices.map((c) => String(c || '').trim()) : [],
            markers: Array.isArray(w.options.markers)
              ? w.options.markers.map((m, idx) => ({
                  index: idx,
                  x: Number(m?.x),
                  y: Number(m?.y),
                  label: String(m?.label || '')
                }))
              : []
          };
          // Label-Image ALWAYS takes priority over accidental dropdown/button detection on marker dots!
          widgetType = 'label_image';
        }
      }
    }
    if (!labelImageMeta && labelImageRoot) {
      const liImg = labelImageRoot.querySelector('img[src*="ka-perseus-graphie"], img[src]');
      // CRITICAL LIVE FIX: Marker `<button role="combobox">` has `0x0` boundingBox; check visibility on its 24x24 child dot!
      let markerBtns = Array.from(
        labelImageRoot.querySelectorAll('button[role="combobox"][aria-haspopup="listbox"], button[role="combobox"]')
      ).filter((b) => !isInsideHintArea(b) && isVisible(b.firstElementChild || b));
      if (markerBtns.length === 0) {
        markerBtns = Array.from(labelImageRoot.querySelectorAll('button')).filter(
          (b) =>
            !isInsideHintArea(b) &&
            isVisible(b.firstElementChild || b) &&
            !/đáp án|kiểm tra|gợi ý|phóng to|zoom/i.test(`${b.innerText || ''} ${b.getAttribute('aria-label') || ''}`)
        );
      }
      const imgRect = liImg?.getBoundingClientRect ? liImg.getBoundingClientRect() : null;
      const domMarkers = markerBtns.map((b, idx) => {
        const dotEl = b.firstElementChild || b;
        const r = dotEl.getBoundingClientRect ? dotEl.getBoundingClientRect() : (b.getBoundingClientRect ? b.getBoundingClientRect() : null);
        const pctX = (imgRect && imgRect.width > 10 && r)
          ? ((r.left + r.width / 2 - imgRect.left) / imgRect.width) * 100
          : parseFloat(b.style?.left || '50');
        const pctY = (imgRect && imgRect.height > 10 && r)
          ? ((r.top + r.height / 2 - imgRect.top) / imgRect.height) * 100
          : parseFloat(b.style?.top || '50');
        return { index: idx, x: Number(pctX.toFixed(2)), y: Number(pctY.toFixed(2)), label: b.getAttribute('aria-label') || '' };
      });
      labelImageMeta = {
        imageUrl: liImg?.src || '',
        graphieHash: extractFirstGraphieHash(liImg?.src || ''),
        imageAlt: liImg?.alt || '',
        choices: [],
        markers: domMarkers
      };
      if (domMarkers.length > 0) widgetType = 'label_image';
    }
    if (!grapherMeta && grapherRoot) {
      let avail = [];
      let rng = [[-10, 10], [-10, 10]];
      let stp = [1, 1];
      let wKind = 'interactive-graph';
      let f = getReactFiber(grapherRoot);
      for (let d = 0; f && d < 30; d++, f = f.return) {
        const p = f.memoizedProps || f.pendingProps;
        const gObj = p?.graph || p?.graphState || p?.state || p?.options?.graph;
        if (Array.isArray(p?.availableTypes) && p.availableTypes.length) avail = p.availableTypes;
        else if (gObj?.type && !avail.length) avail = [gObj.type];
        if (Array.isArray(gObj?.range) && gObj.range.length === 2) rng = gObj.range;
        else if (Array.isArray(p?.range) && p.range.length === 2) rng = p.range;
        if (Array.isArray(gObj?.step) && gObj.step.length === 2) stp = gObj.step;
        else if (Array.isArray(p?.step) && p.step.length === 2) stp = p.step;
        if (avail.length) break;
      }
      if (!avail.length) {
        if (grapherRoot.querySelector?.('g.movable-circle-focusable-handle')) avail = ['circle'];
        else if ((grapherRoot.querySelectorAll?.('[data-testid="movable-point__focusable-handle"], g.movable-point__focusable-handle, [data-testid="movable-point"]') || []).length >= 3) avail = ['polygon'];
        else avail = ['linear'];
      }
      grapherMeta = { widgetKind: wKind, availableTypes: avail, range: rng, step: stp, graphieHash: '' };
    }
    if (!ordererOptions && ordererRoot) {
      const bankCards = Array.from(ordererRoot.querySelectorAll('.bank .card.stack, .bank .card')).map(
        (c) => (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim()
      ).filter(Boolean);
      if (bankCards.length > 0) ordererOptions = bankCards;
      else if (findModernChoicesList(ordererRoot)) {
        const modernBtns = Array.from(findModernChoicesList(ordererRoot).querySelectorAll('li, [role="listitem"]'))
          .filter((el) => isVisible(el))
          .map((el) => extractDomCardMeta(el).text)
          .filter(Boolean);
        if (modernBtns.length > 0) ordererOptions = modernBtns;
      }
    }
    // Extract live DOM cards for Sorter (cards are shuffled at render time! Skip empty drop-slot listitems!)
    if (sorterRoot) {
      const choicesList = findModernChoicesList(sorterRoot) || sorterRoot;
      const slotOl = findModernSlotOl(sorterRoot);
      const collectCardsFromList = (listEl) => {
        if (!listEl) return [];
        const rawCardEls = Array.from(
          listEl.querySelectorAll('li, [role="listitem"], .perseus-sortable-draggable')
        ).filter((el) => isVisible(el));
        return rawCardEls.filter(
          (el) => Boolean(el.querySelector?.('button, img[src], img[alt]')) || (el.innerText || el.textContent || '').trim().length > 0
        );
      };
      const unplacedEls = collectCardsFromList(choicesList);
      const placedEls = slotOl && slotOl !== choicesList ? collectCardsFromList(slotOl) : [];
      const cardEls = unplacedEls.length >= 2 ? unplacedEls : [...placedEls, ...unplacedEls];
      if (cardEls.length >= 2) {
        const domCards = cardEls.map(extractDomCardMeta);
        const keepSchemaCards = Array.isArray(sorterMeta?.cards) && sorterMeta.cards.length > domCards.length;
        sorterMeta = {
          ...(sorterMeta || { layout: slotOl ? 'vertical' : 'horizontal' }),
          ...(slotOl ? { layout: 'vertical' } : {}),
          domCards,
          cards: keepSchemaCards ? sorterMeta.cards : domCards.map((c) => c.text),
          cardAlts: keepSchemaCards ? sorterMeta.cardAlts : domCards.map((c) => c.alt),
          cardHashes: keepSchemaCards ? sorterMeta.cardHashes : domCards.map((c) => c.hash)
        };
      }
    }
    // Extract live DOM left/right columns for Matcher (never clobber valid Graphie hashes from qObj/Fiber with empty DOM strings!)
    if (matcherRoot) {
      // First try reading live shuffled order from Matcher React Fiber
      let fiberLeft = null;
      let fiberRight = null;
      try {
        const mSeeds = [
          matcherRoot.querySelector?.('li, [role="listitem"]'),
          matcherRoot.querySelector?.('ul, [role="list"]'),
          matcherRoot,
          matcherRoot.closest?.('.perseus-widget-container')
        ].filter(Boolean);
        for (const mSeed of mSeeds) {
          let mf = getReactFiber(mSeed);
          for (let depth = 0; mf && depth < 48; depth++, mf = mf.return) {
            const mp = mf.memoizedProps || mf.pendingProps;
            const rPool =
              (Array.isArray(mp?.userInput?.right) && mp.userInput.right.length >= 2 ? mp.userInput.right : null) ||
              (Array.isArray(mp?.options?.right) && mp.options.right.length >= 2 ? mp.options.right : null) ||
              (Array.isArray(mp?.right) && mp.right.length >= 2 ? mp.right : null);
            const lPool =
              (Array.isArray(mp?.userInput?.left) && mp.userInput.left.length >= 2 ? mp.userInput.left : null) ||
              (Array.isArray(mp?.options?.left) && mp.options.left.length >= 2 ? mp.options.left : null) ||
              (Array.isArray(mp?.left) && mp.left.length >= 2 ? mp.left : null);
            if (rPool && rPool.some((x) => extractFirstGraphieHash(String(x || '')) || String(x || '').trim())) {
              fiberRight = rPool.map((x) => String(x || '').trim());
              if (lPool) fiberLeft = lPool.map((x) => String(x || '').trim());
              break;
            }
          }
          if (fiberRight) break;
        }
      } catch (_) {}

      const cols = Array.from(matcherRoot.querySelectorAll('ul, [role="list"]')).filter((el) => isVisible(el));
      let leftDom = [], rightDom = [];
      if (cols.length >= 2) {
        const readList = (ul) =>
          Array.from(ul.querySelectorAll('li, [role="listitem"]')).map(extractDomCardMeta);
        leftDom = readList(cols[0]);
        rightDom = readList(cols[1]);
      }

      const prevRight = Array.isArray(matcherMeta?.right) ? matcherMeta.right : [];
      const prevHashes = Array.isArray(matcherMeta?.rightHashes) ? matcherMeta.rightHashes : [];
      const prevAlts = Array.isArray(matcherMeta?.rightAlts) ? matcherMeta.rightAlts : [];

      const domHasRightInfo = rightDom.length >= 2 && rightDom.some((c) => c.hash || c.text);
      const bestLeft =
        (leftDom.length >= 2 && leftDom.some((c) => c.text) ? leftDom.map((c) => c.text) : null) ||
        fiberLeft ||
        matcherMeta?.left ||
        [];
      const bestRightRaw = domHasRightInfo
        ? rightDom.map((c, i) => c.text || fiberRight?.[i] || prevRight[i] || '')
        : (fiberRight || prevRight);
      const bestRightHashes = domHasRightInfo
        ? rightDom.map((c, i) => c.hash || extractFirstGraphieHash(fiberRight?.[i] || '') || prevHashes[i] || '')
        : (bestRightRaw.map((r, i) => extractFirstGraphieHash(r) || prevHashes[i] || ''));
      const bestRightAlts = domHasRightInfo
        ? rightDom.map((c, i) => c.alt || prevAlts[i] || '')
        : bestRightRaw.map((r, i) => (String(r || '').match(/!\[([^\]]*)\]/) || [])[1] || prevAlts[i] || '');

      if (bestLeft.length >= 2 && bestRightRaw.length >= 2) {
        matcherMeta = {
          ...(matcherMeta || {}),
          left: bestLeft,
          right: bestRightRaw,
          rightHashes: bestRightHashes,
          rightAlts: bestRightAlts
        };
      }
    }
    // Extract live DOM rows/headers for Categorizer
    if (!categorizerMeta && categorizerRoot) {
      const ths = Array.from(categorizerRoot.querySelectorAll('thead th')).slice(1).map((th) => (th.innerText || th.textContent || '').trim()).filter(Boolean);
      const rows = Array.from(categorizerRoot.querySelectorAll('tbody tr')).map((tr) => {
        const td = tr.querySelector('td, th');
        if (!td) return '';
        const tex = extractLatexFromElement(td);
        return tex.join(' ') || (td.innerText || td.textContent || '').trim();
      }).filter(Boolean);
      if (ths.length >= 2 && rows.length >= 1) {
        categorizerMeta = { items: rows, categories: ths };
      }
    }

    const rawContents = extractRawPerseusQuestionContent(seedEl);
    let rawQuestionContent = qObj?.content || rawContents[0] || '';
    if (explanationTexts.length > 0) {
      const extraExp = explanationTexts.filter((et) => et && !rawQuestionContent.includes(et.slice(0, 30)));
      if (extraExp.length > 0) {
        rawQuestionContent = (rawQuestionContent ? rawQuestionContent + '\n\n' : '') + extraExp.join('\n\n');
      }
    }

    // Append visible HTML <table> as Markdown | col1 | col2 | if not already present (even when question contains P(A | B)!)
    const hasMarkdownTable = /^\s*\|.+\|\s*$/m.test(rawQuestionContent) ||
      rawQuestionContent.split(/\r?\n/).some((line) => line.includes('|') && /^[\s|:-]+$/.test(line));
    if (!hasMarkdownTable) {
      const tbl = Array.from(root.querySelectorAll('table')).find((t) => isVisible(t) && !isInsideHintArea(t));
      if (tbl) {
        const readCellTextOrLatex = (c) => {
          const origNodes = Array.from(c.querySelectorAll('.mathjax-wrapper, .katex, mjx-container, .MathJax, math'))
            .filter((n) => !(n.tagName?.toLowerCase() === 'mjx-container' && n.closest('.mathjax-wrapper')));
          if (origNodes.length > 0) {
            try {
              const texList = origNodes.map((n) => extractSingleMathSpanLatex(n));
              const clone = c.cloneNode(true);
              const cloneNodes = Array.from(clone.querySelectorAll('.mathjax-wrapper, .katex, mjx-container, .MathJax, math'))
                .filter((n) => !(n.tagName?.toLowerCase() === 'mjx-container' && n.closest('.mathjax-wrapper')));
              if (cloneNodes.length === origNodes.length) {
                cloneNodes.forEach((cn, i) => {
                  if (texList[i]) cn.replaceWith(document.createTextNode(`$${texList[i]}$`));
                });
                const inlineTxt = (clone.textContent || '').replace(/\s+/g, ' ').trim();
                if (inlineTxt) return inlineTxt;
              }
            } catch (_) {}
          }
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
    let explicitMultipleSelect = null;
    let answerForms = null;
    if (qObj?.widgets) {
      for (const wKey of Object.keys(qObj.widgets)) {
        const w = qObj.widgets[wKey];
        if (w?.type === 'radio' && w?.options?.multipleSelect) {
          multipleSelect = true;
        }
        if (w?.type === 'radio' && typeof w.options?.multipleSelect === 'boolean') explicitMultipleSelect = Boolean(w.options.multipleSelect);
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
    if (
      explicitMultipleSelect !== false &&
      /chọn tất cả|choose all|chọn\s+(?:hai|ba|bốn|[2-9]|\d{2,})\s+đáp án|choose\s+(?:two|three|four|[2-9]|\d{2,})\s+answers/i.test(plainRootText)
    ) {
      multipleSelect = true;
    }
    if (
      !multipleSelect && explicitMultipleSelect !== false &&
      radioButtons.some(
        (b) =>
          b.getAttribute('role') === 'checkbox' ||
          (b.tagName === 'INPUT' && b.type === 'checkbox') ||
          /JsUZt48D/.test(String(b.className || ''))
      )
    ) {
      multipleSelect = true;
    }
    if (
      !multipleSelect && explicitMultipleSelect !== false &&
      choices.length === 4 &&
      choices.some((c) => /^\s*đúng\b/i.test(c.text || c.content || '')) &&
      choices.some((c) => /độc lập/i.test(c.text || c.content || ''))
    ) {
      multipleSelect = true;
    }

    // Helper: check if an element lives inside a radio choice item (so stem graphs & choice graphs never collide!)
    const isInsideChoiceContainer = (el) => {
      if (!el || radioChoiceContainers.size === 0) return false;
      for (const rc of radioChoiceContainers) {
        if (typeof rc?.contains === 'function' && rc.contains(el)) return true;
      }
      return false;
    };

    // Collect Graphie hashes from question stem (strictly excluding choice graphs!)
    const stemHashSet = new Set();
    const choiceHashSet = new Set(choices.map((c) => c.graphieHash).filter(Boolean));
    const pushStemHashes = (str) => {
      const s = String(str || '');
      for (const m of s.matchAll(/ka-perseus-graphie\/([a-f0-9]{20,64})/gi)) {
        const h = m[1].toLowerCase();
        if (!choiceHashSet.has(h)) stemHashSet.add(h);
      }
      for (const m of s.matchAll(/(https?:\/\/[^"')\s]*\/ka-(?:content|perseus)-images\/[^"')\s]+\.svg(?:\?[^"')\s]*)?)/gi)) {
        const url = m[1];
        if (!choiceHashSet.has(url)) stemHashSet.add(url);
      }
    };
    pushStemHashes(rawQuestionContent);
    if (qObj?.widgets) {
      for (const w of Object.values(qObj.widgets)) {
        if (!w || w.type === 'radio') continue;
        if (w.options?.backgroundImage?.url) pushStemHashes(w.options.backgroundImage.url);
        if (w.options?.imageUrl) pushStemHashes(w.options.imageUrl);
        if (w.options?.content) pushStemHashes(w.options.content);
      }
    }
    Array.from(
      root.querySelectorAll('img[src*="ka-perseus-graphie"], img[src*="ka-content-images"][src*=".svg"], img[src*="ka-perseus-images"][src*=".svg"]')
    ).forEach((img) => {
      if (!isInsideHintArea(img) && !isInsideChoiceContainer(img)) {
        pushStemHashes(img.getAttribute('src') || img.src || '');
      }
    });
    const questionGraphieHashes = Array.from(stemHashSet);

    // Collect Graphie / diagram accessibility descriptions from question stem ONLY (choice alts stay on choices[i]!)
    const altSet = new Set();
    const pushAlt = (s) => {
      const t = String(s || '').trim();
      if (t.length > 8) altSet.add(t);
    };
    Array.from(root.querySelectorAll('img[alt]')).forEach((img) => {
      if (!isInsideHintArea(img) && !isInsideChoiceContainer(img)) pushAlt(img.alt);
    });
    Array.from(root.querySelectorAll('svg[aria-label], [role="img"][aria-label]')).forEach((el) => {
      if (!isInsideHintArea(el) && !isInsideChoiceContainer(el)) pushAlt(el.getAttribute('aria-label'));
    });
    if (qObj?.widgets) {
      for (const w of Object.values(qObj.widgets)) {
        if (w?.type === 'radio') continue;
        if (w?.options?.alt) pushAlt(w.options.alt);
        if (w?.options?.imageAlt) pushAlt(w.options.imageAlt);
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
    // Image-only stems reuse the same text and widget placeholders across different items.
    // Include public image/choice identities so an old graph answer cannot poison a new item.
    const hashSeed = JSON.stringify({ version: 2, content: rawQuestionContent || specificParts.join('|'),
      graphs: questionGraphieHashes, graphAlts,
      choices: choices.map((c) => [c.content || c.latex || c.text || '', c.graphieHash || c.imgSrc || '']),
      ordererOptions, range: grapherMeta?.range || null, widgetType, multipleSelect });
    // Require either raw Perseus content (>= 15 non-ws chars) OR concrete math/long prompt (>= 15 non-ws chars)
    const hasConcreteDistinguisher =
      Boolean(rawQuestionContent && rawQuestionContent.replace(/\s+/g, '').length >= MIN_HASH_SEED_CHARS) ||
      domLatexList.some((t) => t.replace(/\s+/g, '').length >= 3) ||
      plainRootText.replace(/\s+/g, '').length >= 45;

    // Extract live Graphie SVG labels & geometry for pure-diagram Toán 11 questions (unit circle, 3D prism, lines)
    let graphieData = null;
    try {
      const svgContainers = Array.from(root.querySelectorAll('.graphie, .svg-image, .fixed-to-responsive')).filter(
        (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
      );
      if (svgContainers.length > 0) {
        const sc = svgContainers[0];
        const scRect = sc.getBoundingClientRect ? sc.getBoundingClientRect() : { left: 0, top: 0, width: 300, height: 300 };
        const labelNodes = Array.from(sc.querySelectorAll('.graphie-label, text, .katex, mjx-container')).filter((el) => !isInsideHintArea(el));
        const numericLabels = [];
        const letterLabels = [];
        const domTextLabels = [];
        for (const ln of labelNodes) {
          let txt = (ln.innerText || ln.textContent || '').replace(/\u200B/g, '').replace(/\s+/g, ' ').trim();
          // Normalize Mathematical Italic ASCII lookalikes (e.g. U+1D434 𝐴 -> A)
          if (txt) {
            let norm = '';
            for (const ch of txt) norm += decodeMathJaxGlyph(ch.codePointAt(0));
            txt = norm.replace(/\s+/g, ' ').trim();
          }
          const formulaAttr = ln.getAttribute?.('data-math-formula') || ln.querySelector?.('[data-math-formula]')?.getAttribute?.('data-math-formula') || '';
          if (formulaAttr) {
            const cleanF = formulaAttr.replace(/^\$+|\$+$/g, '').trim();
            if (cleanF) txt = cleanF;
          } else if (!txt) {
            const spMath = ln.querySelector?.('.mathjax-wrapper, .katex, mjx-container') || (ln.matches?.('.mathjax-wrapper, .katex, mjx-container') ? ln : null);
            if (spMath) txt = extractSingleMathSpanLatex(spMath).replace(/^\$+|\$+$/g, '').replace(/\s+/g, ' ').trim();
          }
          if (!txt) continue;
          const r = ln.getBoundingClientRect ? ln.getBoundingClientRect() : null;
          const cx = r ? (r.left + r.width / 2 - scRect.left) : 0;
          const cy = r ? (r.top + r.height / 2 - scRect.top) : 0;
          const fx = scRect.width > 10 ? cx / scRect.width : 0;
          const fy = scRect.height > 10 ? cy / scRect.height : 0;
          const numCandidate = txt.replace(',', '.');
          if (/^[+-]?\d+(?:\.\d+)?$/.test(numCandidate)) numericLabels.push({ val: Number(numCandidate), x: cx, y: cy });
          else if (/^[A-Z]$/.test(txt)) letterLabels.push({ name: txt, x: cx, y: cy });
          else if (ln.classList?.contains('graphie-label') && !/^[+-]?\d+(?:[.,]\d+)?\s*%?$/.test(txt) && txt.length >= 2) {
            domTextLabels.push({ text: txt, fx, fy });
          }
        }
        // Detect Unit Circle center & labeled points (A, B, P)
        const pointCoords = {};
        const svgEl = sc.querySelector('svg');
        if (svgEl) {
          const circles = Array.from(svgEl.querySelectorAll('circle, ellipse')).map((c) => ({
            cx: parseFloat(c.getAttribute('cx') || '0'),
            cy: parseFloat(c.getAttribute('cy') || '0'),
            r: parseFloat(c.getAttribute('r') || c.getAttribute('rx') || '0')
          })).filter((c) => Number.isFinite(c.r) && c.r > 0);
          const bigCircle = circles.sort((a, b) => b.r - a.r)[0];
          if (bigCircle && bigCircle.r >= 35) {
            const vb = svgEl.viewBox?.baseVal;
            const scaleX = (vb && vb.width > 0 && scRect.width > 0) ? (scRect.width / vb.width) : 1;
            const scaleY = (vb && vb.height > 0 && scRect.height > 0) ? (scRect.height / vb.height) : 1;
            const centerX = bigCircle.cx * scaleX;
            const centerY = bigCircle.cy * scaleY;
            for (const ll of letterLabels) {
              const dx = ll.x - centerX;
              const dy = -(ll.y - centerY);
              if (Math.hypot(dx, dy) > 10) {
                const rawDeg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
                const snapped = Math.round(rawDeg / 15) * 15 % 360;
                pointCoords[ll.name] = { angleDeg: snapped, rawDeg };
              }
            }
          }
        }
        if (numericLabels.length > 0 || Object.keys(pointCoords).length > 0 || letterLabels.length > 0 || domTextLabels.length > 0) {
          graphieData = {
            numericLabels,
            pointCoords,
            domTextLabels,
            linePoints: letterLabels.map((l) => l.name),
            letterPositions: letterLabels.map((l) => ({
              name: l.name,
              fx: scRect.width > 10 ? l.x / scRect.width : 0,
              fy: scRect.height > 10 ? l.y / scRect.height : 0
            }))
          };
        }
      }
    } catch (_) {}

    const itemHints = extractPerseusItemHints(seedEl, root, fiberCapturedEntry);
    const questionImageCount = Array.from(root.querySelectorAll('img[src], .graphie svg, .svg-image svg'))
      .filter((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay') && !el.closest('mjx-container'))
      .length;

    return {
      questionHash: hasConcreteDistinguisher ? computeQuestionHash(hashSeed) : '',
      rawQuestionContent,
      itemHints,
      dropdownOptions,
      allDropdownOptions,
      ordererOptions,
      grapher: grapherMeta,
      labelImage: labelImageMeta,
      categorizer: categorizerMeta,
      sorter: sorterMeta,
      matcher: matcherMeta,
      radioGroups,
      questionGraphieHashes,
      questionImageCount,
      vectorGraphs: [],
      graphieData,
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

  /**
   * Async inspection wrapper (v9.3):
   * Calls synchronous `inspectQuestion()`, then reconstructs EXACT mathematical vector models
   * for ALL Graphie diagrams (stem graphs, multi-graph pairs, choice graphs, and label-image diagrams)
   * directly from Khan Academy's CORS-enabled CDN via `window.KAVGraphieEngine`!
   */
  async function inspectQuestionAsync() {
    let info = inspectQuestion();
    // Auto-expand Perseus `explanation` ("Hiển thị dữ liệu" / "Show data") if no Markdown table yet
    if (typeof document !== 'undefined' && !/\|.+\|/.test(info.rawQuestionContent || '')) {
      const root = findQuestionRoot();
      const expBtn = Array.from(root.querySelectorAll('a, button')).find((b) => {
        if (!isVisible(b) || isInsideHintArea(b) || b.closest('#kav-auto-overlay')) return false;
        return /^(hiển thị dữ liệu|xem dữ liệu|show data|show table)$/i.test((b.innerText || b.textContent || '').trim());
      });
      if (expBtn) {
        try {
          expBtn.click();
          await sleep(160);
          info = inspectQuestion();
        } catch (_) {}
      }
    }
    const ge = window.KAVGraphieEngine;
    if (!ge || typeof ge.fetchAndParseGraphie !== 'function') return info;

    try {
      const uniqueHashes = new Set();
      for (const h of info.questionGraphieHashes || []) if (h) uniqueHashes.add(h);
      for (const ch of info.choices || []) if (ch.graphieHash) uniqueHashes.add(ch.graphieHash);
      if (info.labelImage?.graphieHash) uniqueHashes.add(info.labelImage.graphieHash);
      for (const h of info.sorter?.cardHashes || []) if (h) uniqueHashes.add(h);
      for (const h of info.matcher?.rightHashes || []) if (h) uniqueHashes.add(h);

      if (uniqueHashes.size === 0) return info;

      const entries = await Promise.all(
        Array.from(uniqueHashes).map(async (h) => [h, await ge.fetchAndParseGraphie(h, 3500)])
      );
      const map = new Map(entries.filter(([, vg]) => Boolean(vg)));

      if (info.sorter?.cardHashes?.length) {
        info.sorter.cardVectorGraphs = info.sorter.cardHashes.map((h) => (h ? map.get(h) || null : null));
      }
      if (info.matcher?.rightHashes?.length) {
        info.matcher.rightVectorGraphs = info.matcher.rightHashes.map((h) => (h ? map.get(h) || null : null));
      }

      const stemVgs = (info.questionGraphieHashes || []).map((h) => map.get(h)).filter(Boolean);
      if (stemVgs.length > 0) {
        // Attach live translated Vietnamese DOM labels (from `.graphie-label`) onto Venn circles!
        const domLabels = Array.isArray(info.graphieData?.domTextLabels) ? info.graphieData.domTextLabels : [];
        if (domLabels.length > 0 && stemVgs[0]?.venn?.circles?.length) {
          const circlesCopy = stemVgs[0].venn.circles.map((c) => ({ ...c }));
          const assigned = new Set();
          for (const dl of domLabels) {
            let bestIdx = -1, bestDist = Infinity;
            for (const c of circlesCopy) {
              const dist = Math.hypot((dl.fx - c.fx) / Math.max(0.1, c.frx || 0.25), (dl.fy - c.fy) / Math.max(0.1, c.fry || 0.25));
              if (dist < bestDist) { bestDist = dist; bestIdx = c.index; }
            }
            if (bestIdx !== -1 && (!circlesCopy[bestIdx].domLabel || !assigned.has(bestIdx))) {
              circlesCopy[bestIdx].domLabel = dl.text;
              assigned.add(bestIdx);
            }
          }
          stemVgs[0] = { ...stemVgs[0], venn: { ...stemVgs[0].venn, circles: circlesCopy } };
        }
        info.vectorGraphs = stemVgs;
        info.vectorGraph = stemVgs[0] || null;
        // Merge exact vector graph with any DOM fallback labels so nothing is ever lost
        info.graphieData = {
          ...(info.graphieData || {}),
          ...stemVgs[0]
        };
      }

      for (const ch of info.choices || []) {
        if (ch.graphieHash && map.has(ch.graphieHash)) {
          ch.vectorGraph = map.get(ch.graphieHash);
        }
      }

      if (info.labelImage?.graphieHash && map.has(info.labelImage.graphieHash)) {
        info.labelImage.vectorGraph = map.get(info.labelImage.graphieHash);
        if (!info.graphieData || !info.graphieData.isVectorGraph) {
          info.graphieData = info.labelImage.vectorGraph;
        }
      }
    } catch (_) {}

    return info;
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
  function commitReactInputValue(el, value, { requireCheckEnabled = true } = {}) {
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
    const needsHostFallback = el.value !== strVal || (requireCheckEnabled && !isButtonEnabled(findCheckAnswerButton()));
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
    if (el.value !== strVal || (requireCheckEnabled && !isButtonEnabled(findCheckAnswerButton()))) {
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
      const kids = Array.from(node.childNodes || []);
      if (kids.length > 0) return kids.map(walkNode).join('');
      return (node.textContent || '').replace(/\u200B/g, '');
    }

    return walkNode(rootBlock)
      .replace(/\u2212/g, '-')
      .replace(/\u00B7|\u00D7/g, '*')
      .replace(/\u03C0/g, '\\pi')
      .replace(/\u03B8/g, '\\theta')
      .replace(/\s+/g, '')
      .trim();
  }

  function normalizeMathQuillTex(tex) {
    return String(tex || '')
      .replace(/\\left|\\right|\\displaystyle|\\,/g, '')
      .replace(/\\dfrac|\\tfrac/g, '\\frac')
      .replace(/\u2212/g, '-')
      .replace(/\\leq\b|\\le\b|\u2264/g, '<=')
      .replace(/\\geq\b|\\ge\b|\u2265/g, '>=')
      .replace(/\\neq\b|\\ne\b|\u2260/g, '!=')
      .replace(/\u03C0/g, 'pi')
      .replace(/\\pi\b/g, 'pi')
      .replace(/\u03B8/g, 'theta')
      .replace(/\\theta\b/g, 'theta')
      .replace(/\\(sin|cos|tan|cot|sec|csc|ln|log)\b/g, '$1')
      .replace(/\s+/g, '')
      // Treat x^{(\frac{5}{4})} and x^{\frac{5}{4}} as equivalent valid MathQuill output!
      .replace(/\^\{\(([^()]+)\)\}/g, '^{$1}')
      .replace(/\^([0-9a-zA-Z])/g, '^{$1}')
      .replace(/_([0-9a-zA-Z])/g, '_{$1}')
      .replace(/\\cdot|\\times|\u00B7|\u00D7/g, '*')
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

  async function typeViaMathFieldInstance(
    mf,
    mqEl,
    latex,
    keystrokes,
    forceDirectLatex = false,
    { requireCheckEnabled = true, turbo = false } = {}
  ) {
    try {
      const waitShort = turbo ? 12 : 55;
      const hasComplexConstruct = /[\\^|_()=<>]/.test(String(latex || ''));

      // Priority 1: Direct Exact LaTeX AST injection for ANY complex expression (exponents, fractions, sqrt, pi, trig, log, abs)
      // Completely immune to MathQuill's `/` breakout inside superscript (`((4/5)x^5)/4`)!
      if (forceDirectLatex || hasComplexConstruct || !requireCheckEnabled) {
        if (typeof mf.setContent === 'function') {
          mf.setContent(latex);
        } else if (typeof mf.latex === 'function') {
          mf.latex(latex);
        }
        await sleep(waitShort);
        try {
          if (mf.__controller && typeof mf.__controller.notify === 'function') {
            mf.__controller.notify('edit');
          }
        } catch (_) {}
        if (mqEl) {
          await syncReactExpressionProps(mqEl, latex, { requireCheckEnabled, stopOnFirst: !requireCheckEnabled, turbo });
        }
        await sleep(waitShort);
        const directTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
        if (isMathQuillOutputValid(directTex, latex) && (!requireCheckEnabled || isButtonEnabled(findCheckAnswerButton()))) {
          return { ok: true, actualTex: directTex, verified: true, method: 'mathFieldDirect' };
        }
      }

      // Priority 2: Clear & replay fixed Method-D parenthesized keystrokes (keeps '/' safely inside ^(...))
      if (typeof mf.setContent === 'function') {
        mf.setContent('');
      } else if (typeof mf.latex === 'function') {
        mf.latex('');
      }
      await sleep(turbo ? 10 : 40);

      if (typeof mf.typedText === 'function' && Array.isArray(keystrokes) && keystrokes.length > 0) {
        for (const tok of keystrokes) {
          if (tok === 'ArrowRight') {
            if (typeof mf.keystroke === 'function') mf.keystroke('Right');
          } else if (tok === 'Backspace') {
            if (typeof mf.keystroke === 'function') mf.keystroke('Backspace');
          } else {
            mf.typedText(tok);
          }
          await sleep(turbo ? 6 : 24 + Math.floor(Math.random() * 18));
        }
        await sleep(waitShort);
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
          await sleep(turbo ? 8 : 28 + Math.floor(Math.random() * 18));
        }
        await sleep(waitShort);
      }

      // Readback Verification! If empty OR mangled (e.g. outer fraction corruption), force exact AST!
      let currentTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
      if (!isMathQuillOutputValid(currentTex, latex)) {
        emitBridgeLog('DOM', `🔧 MathQuill readback mismatch ("${currentTex}" ≠ "${latex}") -> ép lại LaTeX chuẩn!`);
        if (typeof mf.setContent === 'function') mf.setContent(latex);
        else if (typeof mf.latex === 'function') mf.latex(latex);
        await sleep(waitShort);
        try {
          if (mf.__controller && typeof mf.__controller.notify === 'function') {
            mf.__controller.notify('edit');
          }
        } catch (_) {}
        if (mqEl) await syncReactExpressionProps(mqEl, latex, { requireCheckEnabled, stopOnFirst: !requireCheckEnabled, turbo });
        await sleep(waitShort);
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

  /**
   * Layer 3 Live-Verified Perseus Math Keypad Clicker (Toán 11 `degrees_to_radians` etc.):
   * Drives Khan Academy's official interactive Math Keypad dialog (`[aria-label="bàn phím ký hiệu toán học"]`)
   * when hidden textarea typing is blocked by modern Perseus MathInput!
   */
  async function typeViaPerseusMathKeypad(mqEl, latex, { requireCheckEnabled = true, turbo = false } = {}) {
    try {
      const waitStep = turbo ? 18 : 55;
      const scopeWrap = mqEl.closest?.('.perseus-math-input, .perseus-widget-expression, [class*="expression"]') || mqEl.parentElement || document;
      const toggleBtn =
        scopeWrap.querySelector?.('button[aria-label*="bắt đầu phím kí hiệu toán học"], button[aria-label*="open math keypad"], button[aria-label*="Open math keypad"]') ||
        document.querySelector('button[aria-label*="bắt đầu phím kí hiệu toán học"], button[aria-label*="open math keypad"]');

      let keypadEl = document.querySelector('[aria-label="bàn phím ký hiệu toán học"], [aria-label="Keypad"], [aria-label="Math keypad"]');
      if (!keypadEl && toggleBtn && isVisible(toggleBtn)) {
        simulateHumanFocusAndClick(toggleBtn);
        await sleep(turbo ? 60 : 180);
        keypadEl = document.querySelector('[aria-label="bàn phím ký hiệu toán học"], [aria-label="Keypad"], [aria-label="Math keypad"]');
      }
      if (!keypadEl) return { ok: false, actualTex: '', verified: false, method: 'noKeypad' };

      const findKeypadBtn = (matchers) => {
        const btns = Array.from(keypadEl.querySelectorAll('button')).filter(isVisible);
        for (const m of matchers) {
          const hit = btns.find((b) => {
            const aria = (b.getAttribute('aria-label') || '').trim().toLowerCase();
            const txt = (b.innerText || b.textContent || '').trim().toLowerCase();
            return typeof m === 'string' ? (aria === m || txt === m) : (m.test(aria) || m.test(txt));
          });
          if (hit) return hit;
        }
        return null;
      };

      const ensureTab = async (tabNameRegex) => {
        const tabs = Array.from(keypadEl.querySelectorAll('[role="tab"], button[role="tab"]')).filter(isVisible);
        const tab = tabs.find((t) => tabNameRegex.test(`${t.getAttribute('aria-label') || ''} ${t.textContent || ''}`));
        if (tab && tab.getAttribute('aria-selected') !== 'true') {
          simulateHumanFocusAndClick(tab);
          await sleep(turbo ? 20 : 60);
        }
      };

      const clickKey = async (matchers, tabRegex = null) => {
        let btn = findKeypadBtn(matchers);
        if (!btn && tabRegex) {
          await ensureTab(tabRegex);
          btn = findKeypadBtn(matchers);
        }
        if (!btn) {
          // Try switching across Numbers -> Operators -> Extras
          for (const tr of [/numbers|số/i, /operators|toán tử/i, /extras|thêm|khác/i]) {
            await ensureTab(tr);
            btn = findKeypadBtn(matchers);
            if (btn) break;
          }
        }
        if (btn) {
          simulateHumanFocusAndClick(btn);
          await sleep(waitStep);
          return true;
        }
        return false;
      };

      // Clear any previous content via Backspace ("Xóa" / "Delete")
      const curDom = decodeMathQuillDom(mqEl);
      if (curDom) {
        const delBtn = findKeypadBtn(['xóa', 'delete', 'backspace', /xóa|delete|backspace/i]);
        if (delBtn) {
          for (let k = 0; k < Math.min(20, curDom.length + 4); k++) {
            if (!decodeMathQuillDom(mqEl)) break;
            simulateHumanFocusAndClick(delBtn);
            await sleep(turbo ? 10 : 25);
          }
        }
      }

      // Walk LaTeX into keypad operations
      const clean = String(latex || '')
        .replace(/\\left|\\right|\\displaystyle|\\,/g, '')
        .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
        .replace(/\u2212/g, '-')
        .replace(/\u03C0/g, '\\pi')
        .replace(/\s+/g, '');

      const readBracedKp = (str, startIdx) => {
        if (str[startIdx] !== '{') return { content: str[startIdx] || '', next: startIdx + 1 };
        let depth = 0;
        for (let j = startIdx; j < str.length; j++) {
          if (str[j] === '{') depth++;
          else if (str[j] === '}') {
            depth--;
            if (depth === 0) return { content: str.slice(startIdx + 1, j), next: j + 1 };
          }
        }
        return { content: str.slice(startIdx + 1), next: str.length };
      };

      const walkKp = async (str) => {
        let idx = 0;
        while (idx < str.length) {
          if (str.startsWith('\\frac', idx)) {
            idx += 5;
            const num = readBracedKp(str, idx);
            const den = readBracedKp(str, num.next);
            idx = den.next;
            // Perseus keypad: "Phân số, loại trừ biểu thức hiện tại" inserts an empty fraction box!
            const clickedEmptyFrac = await clickKey([/phân số.*loại trừ|fraction.*excluding/i, /^phân số$|^fraction$/i], /numbers|số/i);
            if (clickedEmptyFrac) {
              await walkKp(num.content);
              await clickKey([/mũi tên xuống|down arrow|phải|right/i], /numbers|số/i);
              await walkKp(den.content);
              await clickKey([/mũi tên phải|right arrow/i], /numbers|số/i);
            } else {
              await walkKp(num.content);
              await clickKey([/phân số|chia|fraction|divide/i], /numbers|số/i);
              await walkKp(den.content);
            }
            continue;
          }
          if (str.startsWith('\\sqrt', idx)) {
            idx += 5;
            const inner = readBracedKp(str, idx);
            idx = inner.next;
            await clickKey([/căn bậc hai|square root/i], /operators|toán tử/i);
            await walkKp(inner.content);
            await clickKey([/mũi tên phải|right arrow/i], /numbers|số/i);
            continue;
          }
          if (str.startsWith('\\pi', idx)) {
            idx += 3;
            await clickKey(['số pi', 'pi', 'π', /số pi|\bpi\b/i], /extras|numbers/i);
            continue;
          }
          if (str.startsWith('\\leq', idx) || str.startsWith('\\le', idx)) {
            idx += str.startsWith('\\leq', idx) ? 4 : 3;
            await clickKey(['≤', /nhỏ hơn hoặc bằng|bé hơn hoặc bằng|less than or equal/i], /operators|toán tử/i);
            continue;
          }
          if (str.startsWith('\\geq', idx) || str.startsWith('\\ge', idx)) {
            idx += str.startsWith('\\geq', idx) ? 4 : 3;
            await clickKey(['≥', /lớn hơn hoặc bằng|greater than or equal/i], /operators|toán tử/i);
            continue;
          }
          if (str.startsWith('\\neq', idx) || str.startsWith('\\ne', idx)) {
            idx += str.startsWith('\\neq', idx) ? 4 : 3;
            await clickKey(['≠', /khác|không bằng|not equal/i], /operators|toán tử/i);
            continue;
          }
          if (str[idx] === '^') {
            idx++;
            const exp = readBracedKp(str, idx);
            idx = exp.next;
            await clickKey([/lũy thừa|số mũ|exponent|power/i], /operators|toán tử/i);
            await walkKp(exp.content);
            await clickKey([/mũi tên phải|right arrow/i], /numbers|số/i);
            continue;
          }
          const ch = str[idx++];
          if (/^\d$/.test(ch)) {
            await clickKey([ch], /numbers|số/i);
          } else if (ch === '.') {
            await clickKey(['hệ thập phân', 'decimal', '.', ','], /numbers|số/i);
          } else if (ch === '-') {
            await clickKey(['dấu âm', 'trừ', 'minus', 'negative', '-', '−'], /numbers|số/i);
          } else if (ch === '+') {
            await clickKey(['cộng', 'plus', '+'], /numbers|số/i);
          } else if (ch === '*') {
            await clickKey(['nhân', 'times', 'multiply', '×', '·'], /numbers|số/i);
          } else if (ch === '=') {
            await clickKey(['=', /dấu bằng|bằng|equals/i], /operators|toán tử/i);
          } else if (ch === '<') {
            await clickKey(['<', /nhỏ hơn|bé hơn|less than/i], /operators|toán tử/i);
          } else if (ch === '>') {
            await clickKey(['>', /lớn hơn|greater than/i], /operators|toán tử/i);
          } else if (ch === '(') {
            await clickKey(['(', /ngoặc mở|left paren/i], /operators|toán tử/i);
          } else if (ch === ')') {
            await clickKey([')', /ngoặc đóng|right paren/i], /operators|toán tử/i);
          } else if (/^[a-zA-Z]$/.test(ch)) {
            await clickKey([ch.toLowerCase()], /extras|thêm|khác/i);
          }
        }
      };

      await walkKp(clean);
      await sleep(turbo ? 30 : 90);
      const domTex = decodeMathQuillDom(mqEl);
      const checkOk = !requireCheckEnabled || isButtonEnabled(findCheckAnswerButton());
      return {
        ok: checkOk && Boolean(domTex),
        actualTex: domTex,
        verified: isMathQuillOutputValid(domTex, latex),
        method: 'perseusMathKeypad'
      };
    } catch (_) {
      return { ok: false, actualTex: '', verified: false, method: 'keypadError' };
    }
  }

  async function typeViaMathQuillTextarea(mqEl, latex, keystrokes, { requireCheckEnabled = true, turbo = false } = {}) {
    const textarea =
      mqEl.querySelector('.mq-textarea textarea') || mqEl.querySelector('textarea');
    if (!textarea) return { ok: false, actualTex: '', verified: false };

    simulateHumanFocusAndClick(mqEl);
    textarea.focus();
    await sleep(turbo ? 12 : 45);

    const clearTextarea = async () => {
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', keyCode: 65, which: 65, ctrlKey: true, bubbles: true, cancelable: true })
      );
      await sleep(turbo ? 8 : 20);
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', keyCode: 8, which: 8, bubbles: true, cancelable: true })
      );
      await sleep(turbo ? 10 : 30);
    };

    const hasComplex = /[\\^|_]/.test(String(latex || ''));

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
        await sleep(turbo ? 25 : 90);
        const pastedTex = decodeMathQuillDom(mqEl);
        if (isMathQuillOutputValid(pastedTex, latex) && (!requireCheckEnabled || isButtonEnabled(findCheckAnswerButton()))) {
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
          await sleep(turbo ? 6 : 18);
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
          await sleep(turbo ? 6 : 20 + Math.floor(Math.random() * 16));
          textarea.dispatchEvent(new KeyboardEvent('keyup', { key: ch, keyCode: code, which: code, bubbles: true, cancelable: true }));
        }
        await sleep(turbo ? 4 : 14);
      }
    }

    await sleep(turbo ? 20 : 80);
    let domTex = decodeMathQuillDom(mqEl);
    if (!isMathQuillOutputValid(domTex, latex)) {
      // Auto-repair via React onChange if DOM readback shows corruption!
      await syncReactExpressionProps(mqEl, latex, { requireCheckEnabled, stopOnFirst: !requireCheckEnabled, turbo });
      await sleep(turbo ? 18 : 65);
      domTex = decodeMathQuillDom(mqEl);
    }

    return {
      ok: !requireCheckEnabled ? Boolean(domTex) : isButtonEnabled(findCheckAnswerButton()),
      actualTex: domTex,
      verified: isMathQuillOutputValid(domTex, latex),
      method: 'mqTextarea'
    };
  }

  async function syncReactExpressionProps(mqEl, latex, { requireCheckEnabled = true, stopOnFirst = false, turbo = false } = {}) {
    let f = getReactFiber(mqEl);
    let invoked = false;
    const waitMs = turbo ? 12 : 45;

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
          'extraKeys' in p ||
          'onAnalyticsEvent' in p)
      ) {
        try {
          p.onChange(latex, () => {});
          invoked = true;
          await sleep(waitMs);
          if (stopOnFirst || (requireCheckEnabled && isButtonEnabled(findCheckAnswerButton()))) return true;
        } catch (_) {}
      }

      if (p && typeof p.handleUserInput === 'function' && ('functions' in p || 'extraKeys' in p || 'answerForms' in p)) {
        try {
          p.handleUserInput(latex);
          invoked = true;
          await sleep(waitMs);
          if (stopOnFirst || (requireCheckEnabled && isButtonEnabled(findCheckAnswerButton()))) return true;
        } catch (_) {}
      }

      if (sn && typeof sn === 'object' && !(sn instanceof Element)) {
        if (typeof sn.handleChange === 'function') {
          try {
            sn.handleChange(latex, () => {});
            invoked = true;
            await sleep(waitMs);
            if (stopOnFirst) return true;
          } catch (_) {}
        }
        if (typeof sn.changeAndTrack === 'function') {
          try {
            sn.changeAndTrack({ value: latex });
            invoked = true;
            await sleep(waitMs);
            if (stopOnFirst || (requireCheckEnabled && isButtonEnabled(findCheckAnswerButton()))) return true;
          } catch (_) {}
        }
        if (typeof sn.insert === 'function' && (!requireCheckEnabled || !isButtonEnabled(findCheckAnswerButton()))) {
          try {
            sn.insert(latex);
            invoked = true;
            await sleep(waitMs);
            if (stopOnFirst || (requireCheckEnabled && isButtonEnabled(findCheckAnswerButton()))) return true;
          } catch (_) {}
        }
      }
    }
    return invoked && (!requireCheckEnabled || isButtonEnabled(findCheckAnswerButton()));
  }

  async function fillAnswer({ latex, keystrokes, forceDirectLatex = false, turbo = false }) {
    const root = findQuestionRoot();
    const mqEl = Array.from(root.querySelectorAll('.mq-editable-field')).find(
      (el) => isVisible(el) && !isInsideHintArea(el)
    );

    if (mqEl) {
      simulateHumanFocusAndClick(mqEl);
      await sleep(turbo ? 18 : 70);

      // Layer 1: MathField / MathWrapper instance (direct AST + verified readback!)
      const mf = findMathFieldInstance(mqEl);
      let l1 = null;
      if (mf) {
        l1 = await typeViaMathFieldInstance(mf, mqEl, latex, keystrokes, forceDirectLatex, { requireCheckEnabled: true, turbo });
      }

      if (!isButtonEnabled(findCheckAnswerButton()) || (l1 && !l1.verified)) {
        await syncReactExpressionProps(mqEl, latex, { requireCheckEnabled: true, turbo });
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
      const l2 = await typeViaMathQuillTextarea(mqEl, latex, keystrokes, { requireCheckEnabled: true, turbo });
      if (!isButtonEnabled(findCheckAnswerButton()) || !l2.verified) {
        await syncReactExpressionProps(mqEl, latex, { requireCheckEnabled: true, turbo });
      }

      if (isButtonEnabled(findCheckAnswerButton())) {
        const texAfterL2 = (mf ? readMathFieldTex(mf) : '') || decodeMathQuillDom(mqEl);
        if (!texAfterL2 || isMathQuillOutputValid(texAfterL2, latex)) {
          return {
            ok: true,
            method: l2?.method || 'mqTextarea',
            checkEnabled: true,
            actualTex: texAfterL2,
            verified: true
          };
        }
      }

      // Layer 3: Live Perseus Math Keypad clicker (guaranteed fallback when textarea/Fiber are isolated!)
      const l3 = await typeViaPerseusMathKeypad(mqEl, latex, { requireCheckEnabled: true, turbo });
      if (!isButtonEnabled(findCheckAnswerButton())) {
        await syncReactExpressionProps(mqEl, latex, { requireCheckEnabled: true, turbo });
      }

      const enabled = isButtonEnabled(findCheckAnswerButton());
      const finalTex = (mf ? readMathFieldTex(mf) : '') || decodeMathQuillDom(mqEl);
      return {
        ok: enabled,
        method: l3?.ok ? l3.method : (l2?.method || 'mqFallback'),
        checkEnabled: enabled,
        actualTex: finalTex,
        verified: !finalTex || isMathQuillOutputValid(finalTex, latex)
      };
    }

    // Numeric input (supports Perseus input-with-examples, \frac/\dfrac, decimal/tel/numeric & Android IME!)
    const numInput = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input[type="tel"], input[inputmode="decimal"], input[inputmode="numeric"], input:not([type])'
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
        .replace(/\\left|\\right/g, '')
        .replace(/\\(?:d|t)?frac\{([+-]?\d+(?:\.\d+)?)\}\{(\d+(?:\.\d+)?)\}/g, '$1/$2')
        .replace(/^\$+|\$+$/g, '')
        .replace(/\u2212/g, '-')
        .trim();
      commitReactInputValue(numInput, cleanVal, { requireCheckEnabled: true });
      await sleep(turbo ? 20 : 80);
      if (/\[object\s/i.test(String(numInput.value || ''))) {
        commitReactInputValue(numInput, cleanVal, { requireCheckEnabled: true });
        await sleep(turbo ? 18 : 65);
      }
      const actualVal = String(numInput.value || '').trim();
      const verified = !/\[object\s/i.test(actualVal) && (!actualVal || actualVal === cleanVal);
      const enabled = isButtonEnabled(findCheckAnswerButton());
      return { ok: enabled && verified, method: 'numericInput', checkEnabled: enabled, actualTex: actualVal || cleanVal, verified };
    }

    return { ok: false, reason: 'Không tìm thấy ô nhập đáp án', checkEnabled: false };
  }

  function isRadioBtnPressed(btn) {
    if (!btn) return false;
    if (btn.getAttribute('aria-pressed') === 'true' || btn.getAttribute('aria-checked') === 'true' || Boolean(btn.checked)) {
      return true;
    }
    const inner = btn.querySelector?.('input[type="radio"], input[type="checkbox"], button[aria-pressed], [aria-checked="true"]');
    if (inner && (inner.checked || inner.getAttribute('aria-pressed') === 'true' || inner.getAttribute('aria-checked') === 'true')) {
      return true;
    }
    return false;
  }

  function resolveRadioClickTarget(btn) {
    if (!btn) return btn;
    if (btn.tagName === 'INPUT' && !isVisible(btn)) {
      return btn.closest?.('label, li, .perseus-radio-option') || btn;
    }
    return btn;
  }

  async function selectRadioChoice({ choiceIndex, turbo = false }) {
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const target = radioButtons[choiceIndex];
    if (!target) return { ok: false, reason: 'choice_not_found' };
    const clickEl = resolveRadioClickTarget(target);
    try { clickEl.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
    if (!isRadioBtnPressed(target)) {
      simulateHumanFocusAndClick(clickEl);
      await sleep(turbo ? 24 : 110);
      // Verify selection took effect (important on tall image-choice Perseus cards!); fallback to native .click() / container click
      if (!isRadioBtnPressed(target) && !isButtonEnabled(findCheckAnswerButton())) {
        try { clickEl.click?.(); } catch (_) {}
        await sleep(turbo ? 20 : 80);
      }
      if (!isRadioBtnPressed(target) && !isButtonEnabled(findCheckAnswerButton())) {
        const wrap = target.closest?.('li, [role="listitem"], .perseus-radio-option, label');
        if (wrap && wrap !== clickEl) {
          simulateHumanFocusAndClick(wrap);
          await sleep(turbo ? 20 : 80);
        }
      }
    }
    return { ok: true, pressed: isRadioBtnPressed(target), checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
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

  async function triggerReactClick({ token, sendEnter = false, turbo = false }) {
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

    await sleep(turbo ? 15 : 80);
    return { ok: true, invoked };
  }

  async function selectMultipleRadios({ choiceIndices = [], turbo = false }) {
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const wantSet = new Set(choiceIndices);
    // First uncheck any pressed choice that should NOT be selected, then press desired ones
    for (let i = 0; i < radioButtons.length; i++) {
      const btn = radioButtons[i];
      if (isRadioBtnPressed(btn) && !wantSet.has(i)) {
        const tgt = resolveRadioClickTarget(btn);
        try { tgt.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
        simulateHumanFocusAndClick(tgt);
        await sleep(turbo ? 22 : 95);
        if (isRadioBtnPressed(btn)) {
          try { tgt.click?.(); } catch (_) {}
          await sleep(turbo ? 18 : 70);
        }
      }
    }
    for (const idx of choiceIndices) {
      const btn = radioButtons[idx];
      if (!btn) continue;
      if (!isRadioBtnPressed(btn)) {
        const tgt = resolveRadioClickTarget(btn);
        try { tgt.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
        simulateHumanFocusAndClick(tgt);
        await sleep(turbo ? 24 : 120);
        if (!isRadioBtnPressed(btn)) {
          try { tgt.click?.(); } catch (_) {}
          await sleep(turbo ? 20 : 80);
        }
        if (!isRadioBtnPressed(btn)) {
          const wrap = btn.closest?.('li, [role="listitem"], .perseus-radio-option, label');
          if (wrap && wrap !== tgt) {
            simulateHumanFocusAndClick(wrap);
            await sleep(turbo ? 20 : 80);
          }
        }
      }
    }
    const pressedIndices = [];
    radioButtons.forEach((b, i) => { if (isRadioBtnPressed(b)) pressedIndices.push(i); });
    return { ok: true, pressedIndices, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  async function fillMultiWidgets({ inputs = [], expressions = null, dropdowns = null, choiceIndex = -1, choiceIndices = null, radioGroups = null, sorter = null, matcher = null, categorizer = null, grapher = null, turbo = false }) {
    const root = findQuestionRoot();
    const mqFields = Array.from(root.querySelectorAll('.mq-editable-field')).filter(
      (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
    );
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

    // Combine MathQuill expression fields and plain numeric inputs in exact DOM document order!
    const orderedFields = [
      ...mqFields.map((el) => ({ kind: 'mq', el })),
      ...textInputs.map((el) => ({ kind: 'text', el }))
    ].sort((a, b) => {
      if (a.el === b.el || typeof a.el.compareDocumentPosition !== 'function') return 0;
      const rel = a.el.compareDocumentPosition(b.el);
      return (rel & 4) ? -1 : 1;
    });

    let filledCount = 0;
    let exprIdx = 0;
    for (let i = 0; i < inputs.length && i < orderedFields.length; i++) {
      const f = orderedFields[i];
      const rawVal = String(inputs[i]);
      const isLastField = i === inputs.length - 1 && (!Array.isArray(dropdowns) || dropdowns.length === 0) && choiceIndex < 0 && (!Array.isArray(choiceIndices) || choiceIndices.length === 0);
      if (f.kind === 'mq') {
        const expObj = Array.isArray(expressions) ? expressions[exprIdx++] : null;
        const latex = expObj?.latex || rawVal;
        const ks = expObj?.keystrokes || null;
        const mf = findMathFieldInstance(f.el);
        let filled = false;
        if (mf) {
          const r1 = await typeViaMathFieldInstance(mf, f.el, latex, ks, true, { requireCheckEnabled: false, turbo });
          filled = Boolean(r1?.ok);
        }
        if (!filled) {
          const r2 = await typeViaMathQuillTextarea(f.el, latex, ks, { requireCheckEnabled: false, turbo });
          filled = Boolean(r2?.ok);
        }
        if (!filled) {
          const r3 = await typeViaPerseusMathKeypad(f.el, latex, { requireCheckEnabled: false, turbo });
          filled = Boolean(r3?.ok);
        }
        await syncReactExpressionProps(f.el, latex, { requireCheckEnabled: isLastField, stopOnFirst: !isLastField, turbo });
        await sleep(turbo ? 18 : 90);
        filledCount++;
      } else {
        const inp = f.el;
        const cleanVal = rawVal
          .replace(/\\left|\\right/g, '')
          .replace(/\\(?:d|t)?frac\{([+-]?\d+(?:\.\d+)?)\}\{(\d+(?:\.\d+)?)\}/g, '$1/$2')
          .replace(/^\$+|\$+$/g, '')
          .replace(/\u2212/g, '-')
          .trim();
        simulateHumanFocusAndClick(inp);
        commitReactInputValue(inp, cleanVal, { requireCheckEnabled: isLastField });
        await sleep(turbo ? 18 : 80);
        if (String(inp.value || '').trim() !== cleanVal) {
          simulateHumanFocusAndClick(inp);
          commitReactInputValue(inp, cleanVal, { requireCheckEnabled: isLastField });
          await sleep(turbo ? 18 : 70);
        }
        if (String(inp.value || '').trim() === cleanVal) filledCount++;
      }
    }

    let dropdownOk = true;
    if (Array.isArray(dropdowns) && dropdowns.length > 0) {
      for (let d = 0; d < dropdowns.length; d++) {
        const dd = dropdowns[d];
        const dr = await selectDropdownOption({
          dropdownIndex: dd.dropdownIndex ?? d,
          optionIndex: dd.optionIndex ?? 0,
          optionText: dd.optionText || '',
          turbo
        });
        if (!dr?.ok) dropdownOk = false;
      }
    }

    let radioOk = true;
    if (Array.isArray(radioGroups) && radioGroups.length > 0) {
      const allBtns = findQuestionRadioButtons(root);
      const grpMap = new Map();
      allBtns.forEach((btn) => {
        const grpEl = btn.closest('.perseus-widget-radio, [role="radiogroup"], fieldset, ul') || root;
        if (!grpMap.has(grpEl)) grpMap.set(grpEl, []);
        grpMap.get(grpEl).push(btn);
      });
      const groups = Array.from(grpMap.values()).filter((g) => g.length >= 2);
      for (let gi = 0; gi < radioGroups.length && gi < groups.length; gi++) {
        const pickIdx = Number(radioGroups[gi]);
        if (pickIdx >= 0 && pickIdx < groups[gi].length) {
          const btn = groups[gi][pickIdx];
          const clickEl = resolveRadioClickTarget(btn);
          try { clickEl.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
          if (!isRadioBtnPressed(btn)) {
            simulateHumanFocusAndClick(clickEl);
            await sleep(turbo ? 24 : 95);
            if (!isRadioBtnPressed(btn)) {
              try { clickEl.click?.(); } catch (_) {}
              await sleep(turbo ? 20 : 80);
            }
            if (!isRadioBtnPressed(btn)) {
              const wrap = btn.closest?.('li, [role="listitem"], .perseus-radio-option, label');
              if (wrap && wrap !== clickEl) {
                simulateHumanFocusAndClick(wrap);
                await sleep(turbo ? 20 : 80);
              }
            }
          }
          if (!isRadioBtnPressed(btn)) radioOk = false;
        } else {
          radioOk = false;
        }
      }
    } else if (Array.isArray(choiceIndices) && choiceIndices.length > 0) {
      const rr = await selectMultipleRadios({ choiceIndices, turbo });
      if (!rr?.ok) radioOk = false;
    } else if (choiceIndex >= 0) {
      const rr = await selectRadioChoice({ choiceIndex, turbo });
      if (!rr?.ok) radioOk = false;
    }

    let extraOk = true;
    let grapherVerified = true;
    if (grapher && typeof grapher === 'object') {
      const gr = await fillGrapherWidget({ ...grapher, turbo });
      if (!gr?.ok || gr.verified !== true) {
        extraOk = false;
        grapherVerified = false;
      }
    }
    if (sorter && (Array.isArray(sorter.targetOrder) || Array.isArray(sorter))) {
      const sr = await fillSorterWidget({ targetOrder: Array.isArray(sorter) ? sorter : sorter.targetOrder, turbo });
      if (!sr?.ok) extraOk = false;
    }
    if (matcher && (Array.isArray(matcher.rightOrder) || Array.isArray(matcher))) {
      const mr = await fillMatcherWidget({
        rightOrder: Array.isArray(matcher) ? matcher : matcher.rightOrder,
        leftOrder: matcher.leftOrder || null,
        turbo
      });
      if (!mr?.ok) extraOk = false;
    }
    if (categorizer && (Array.isArray(categorizer.values) || Array.isArray(categorizer))) {
      const cr = await fillCategorizerWidget({ values: Array.isArray(categorizer) ? categorizer : categorizer.values, turbo });
      if (!cr?.ok) extraOk = false;
    }

    await sleep(turbo ? 45 : 110);
    let checkEnabled = isButtonEnabled(findCheckAnswerButton());
    if (!checkEnabled) {
      await sleep(turbo ? 65 : 140);
      checkEnabled = isButtonEnabled(findCheckAnswerButton());
    }
    const inputsOk = inputs.length === 0 || filledCount >= inputs.length;
    return {
      ok: inputsOk && dropdownOk && radioOk && extraOk,
      verified: grapherVerified,
      filledCount,
      expectedInputs: inputs.length,
      checkEnabled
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

  async function selectDropdownOption({ dropdownIndex = 0, optionIndex = 0, optionText = '', turbo = false } = {}) {
    const root = findQuestionRoot();
    const normOpt = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const want = normOpt(optionText);

    const sels = Array.from(root.querySelectorAll('select.perseus-dropdown, select')).filter(
      (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
    );
    const sel = sels[dropdownIndex] || sels[0];
    if (sel) {
      const validOpts = Array.from(sel.options || [])
        .map((o, i) => ({ o, i, txt: normOpt(o.textContent) }))
        .filter(({ o, txt }) => !o.disabled && o.value && txt && !/^(chọn|select)/i.test(txt));
      let targetIdx = -1;
      if (want) {
        const exact = validOpts.find((x) => x.txt === want);
        const partial = validOpts.find((x) => x.txt.includes(want) || want.includes(x.txt));
        targetIdx = (exact || partial)?.i ?? -1;
      }
      if (targetIdx === -1) {
        targetIdx = validOpts[optionIndex]?.i ?? validOpts[0]?.i ?? 1;
      }
      if (targetIdx >= 0 && targetIdx < (sel.options?.length || 0)) {
        sel.selectedIndex = targetIdx;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(turbo ? 20 : 110);
        return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }

    const comboBtns = Array.from(
      root.querySelectorAll('button[role="combobox"], button[aria-haspopup="listbox"], [data-testid*="dropdown"] button')
    ).filter((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay'));
    const comboBtn = comboBtns[dropdownIndex] || comboBtns[0];
    if (comboBtn) {
      simulateHumanFocusAndClick(comboBtn);
      await sleep(turbo ? 45 : 180);
      // CRITICAL FIX (live KAV): WonderBlocks renders a disabled placeholder at index 0 with aria-disabled="true"
      // (e.g. "hàm số bậc nhất/hàm số mũ"). MUST exclude aria-disabled="true" and match exact option first!
      const rawItems = Array.from(
        document.querySelectorAll('[role="listbox"] [role="option"], [role="option"], [role="menuitem"], [role="listbox"] li, [role="listbox"] button')
      ).filter(
        (el) =>
          isVisible(el) &&
          !el.closest('#kav-auto-overlay') &&
          el.getAttribute('aria-disabled') !== 'true' &&
          !el.disabled &&
          !el.hasAttribute('disabled') &&
          !/^\s*(chọn một đáp án|select an answer)\s*$/i.test((el.innerText || el.textContent || '').trim())
      );
      const seenItems = new Set();
      const menuItems = rawItems.filter((el) => {
        if (seenItems.has(el)) return false;
        seenItems.add(el);
        return true;
      });

      let pick = null;
      if (want) {
        pick =
          menuItems.find((m) => normOpt(m.innerText || m.textContent) === want) ||
          menuItems.find((m) => normOpt(m.innerText || m.textContent).includes(want)) ||
          menuItems.find((m) => want.includes(normOpt(m.innerText || m.textContent)));
      }
      if (!pick) pick = menuItems[optionIndex] || menuItems[0];
      if (pick) {
        simulateHumanFocusAndClick(pick);
        await sleep(turbo ? 30 : 140);
        return { ok: true, selectedText: (pick.innerText || pick.textContent || '').trim(), checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }
    return { ok: false };
  }

  async function dispatchPointerDrag(startEl, sx, sy, tx, ty, { steps = 6, turbo = false } = {}) {
    const downOpts = { bubbles: true, cancelable: true, clientX: sx, clientY: sy, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window };
    startEl.dispatchEvent(new PointerEvent('pointerdown', downOpts));
    startEl.dispatchEvent(new MouseEvent('mousedown', downOpts));
    await sleep(turbo ? 12 : 35);
    for (let s = 1; s <= steps; s++) {
      const cx = sx + ((tx - sx) * s) / steps;
      const cy = sy + ((ty - sy) * s) / steps;
      const moveOpts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window };
      const eventTarget = startEl.isConnected === false ? document : startEl;
      eventTarget.dispatchEvent(new PointerEvent('pointermove', moveOpts));
      eventTarget.dispatchEvent(new MouseEvent('mousemove', moveOpts));
      await sleep(turbo ? 8 : 22);
    }
    const upOpts = { bubbles: true, cancelable: true, clientX: tx, clientY: ty, button: 0, buttons: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window };
    const eventTarget = startEl.isConnected === false ? document : startEl;
    eventTarget.dispatchEvent(new PointerEvent('pointerup', upOpts));
    eventTarget.dispatchEvent(new MouseEvent('mouseup', upOpts));
    await sleep(turbo ? 20 : 75);
  }

  /**
   * Fills a Perseus Orderer widget (e.g. Ch5 `selecting-procedures-for-calculating-limits-3`):
   * Layer 1: React Fiber `onChange({ current })`
   * Layer 2: Live DOM pointer drag from `.bank .card.stack` into `.draggable-box` / `.card.drag-hint`!
   */
  async function fillOrdererWidget({ cardTexts = [], cardLetters = [], turbo = false } = {}) {
    const root = findQuestionRoot();
    const orderEl = Array.from(
      root.querySelectorAll('.perseus-widget-orderer, .draggy-boxy-thing.orderer, .orderer.perseus-clearfix, [class*="orderer"], [data-testid*="orderer"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el)) || root;

    const rawTargets = cardTexts.length > 0 ? cardTexts : cardLetters;
    if (!rawTargets.length) return { ok: false, reason: 'orderer_empty_plan', verified: false };
    const cleanCard = (s) => String(s || '').replace(/[*_$`]/g, '').replace(/\s+/g, ' ').trim();
    const extractLeadingLetter = (s) => cleanCard(s).match(/^([A-Z])(?:\s*[.):\-]|\s|$)/i)?.[1]?.toUpperCase() || '';
    const targetSpecs = rawTargets.map((t, i) => ({
      text: cleanCard(cardTexts[i] || (cardTexts.length > 0 ? t : '')),
      letter: (cardLetters[i] && /^[A-Z]$/i.test(String(cardLetters[i]).trim()))
        ? String(cardLetters[i]).trim().toUpperCase()
        : extractLeadingLetter(t)
    }));
    const matchCardSpec = (cardStr, spec) => {
      const text = cleanCard(cardStr);
      if (!text || !spec) return false;
      if (spec.text && text.toLowerCase() === spec.text.toLowerCase()) return true;
      // Match strictly by leading card label (A., B., ...) — never substring!
      if (spec.letter) {
        const cardLetter = extractLeadingLetter(text);
        if (cardLetter && cardLetter === spec.letter) return true;
      }
      return false;
    };
    const readCurrent = () => Array.from(orderEl.querySelectorAll('.draggable-box .card'))
      .filter((el) => isVisible(el) && !el.matches?.('.drag-hint, .placeholder, .dragging'))
      .map((el) => cleanCard(el.innerText || el.textContent));
    const matches = (current, expected = targetSpecs) => Array.isArray(current) && current.length === expected.length &&
      current.every((s, i) => matchCardSpec(typeof s === 'string' ? s : s?.content, expected[i]));
    const waitForSequence = async (expected) => {
      for (let i = 0; i < 24; i++) {
        if (matches(readCurrent(), expected)) return true;
        await sleep(25);
      }
      return false;
    };
    if (matches(readCurrent())) return { ok: true, method: 'ordererAlreadyFilled', verified: true };

    // Layer 1: React Fiber `handleUserInput` / `onChange`
    const fiberSeeds = [orderEl, orderEl.querySelector?.('.draggable-box'), orderEl.querySelector?.('.bank')].filter(Boolean);
    for (const seed of fiberSeeds) {
      let fiber = getReactFiber(seed);
      for (let depth = 0; fiber && depth < 35; depth++, fiber = fiber.return) {
        const props = fiber.memoizedProps || fiber.pendingProps;
        const options = Array.isArray(props?.options) ? props.options : props?.options?.options;
        const change = typeof props?.handleUserInput === 'function' ? props.handleUserInput : props?.onChange;
        if (typeof change === 'function' && Array.isArray(options)) {
          const opts = options.map((o) => (typeof o === 'string' ? o : String(o?.content || '')));
          const picked = [];
          for (const spec of targetSpecs) {
            // Exact text match first, then strict leading-letter label match
            const exact = spec.text ? opts.find((o) => cleanCard(o).toLowerCase() === spec.text.toLowerCase()) : null;
            const byLabel = !exact && spec.letter ? opts.find((o) => extractLeadingLetter(o) === spec.letter) : null;
            const match = exact || byLabel;
            if (match) picked.push(match);
          }
          if (picked.length === targetSpecs.length) {
            change({ current: picked });
            await sleep(turbo ? 25 : 130);
            // Read the rendered cards, not the old Fiber props or Check button state.
            if (await waitForSequence(targetSpecs)) {
              return { ok: true, method: 'ordererFiber', current: picked, verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
            }
          }
        }
      }
    }

    // Layer 2: Live DOM Pointer Drag (`.bank .card.stack` -> `.draggable-box` / `.card.drag-hint`)
    const dropBox = orderEl.querySelector?.('.draggable-box, .card.drag-hint');
    if (dropBox && targetSpecs.length > 0) {
      let current = readCurrent();
      // Repeated calls resume a correct prefix. Never append another A to an incorrect list.
      if (!current.every((s, i) => i < targetSpecs.length && matchCardSpec(s, targetSpecs[i]))) {
        return { ok: false, verified: false, reason: 'orderer_existing_sequence_mismatch', current };
      }
      let placed = current.length;
      for (const spec of targetSpecs.slice(placed)) {
        const bankCards = Array.from(orderEl.querySelectorAll('.bank .card.stack, .bank .card')).filter(isVisible);
        const card = bankCards.find((c) => matchCardSpec((c.innerText || c.textContent || '').trim(), spec));
        if (!card) return { ok: false, verified: false, reason: 'orderer_card_missing', target: spec.text || spec.letter, placed };
        try { dropBox.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
        const sr = card.getBoundingClientRect();
        const dr = (orderEl.querySelector?.('.draggable-box .card.drag-hint') || dropBox).getBoundingClientRect();
        await dispatchPointerDrag(
          card,
          sr.left + sr.width / 2,
          sr.top + sr.height / 2,
          dr.right - 5,
          dr.bottom - 5,
          { steps: turbo ? 4 : 7, turbo }
        );
        const applied = await waitForSequence(targetSpecs.slice(0, placed + 1));
        current = readCurrent();
        if (!applied) {
          return { ok: false, verified: false, reason: 'orderer_drag_not_applied', placed, current };
        }
        placed = current.length;
      }
      if (placed > 0) {
        return { ok: matches(readCurrent()), verified: matches(readCurrent()), method: 'ordererPointerDrag', placed, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }

    // Layer 3: Modern Wonder Blocks orderer (<ol> [data-blank] + Choices <ul>)
    if (!orderEl.querySelector?.('.bank, .draggable-box') && findModernSlotOl(root) && findModernChoicesList(root)) {
      const modernTargets = cardTexts.length > 0 ? cardTexts : cardLetters;
      return fillSorterWidget({ targetOrder: modernTargets, turbo });
    }

    return { ok: false, reason: 'orderer_not_filled' };
  }

  function parseMafsCoordFromAria(aria) {
    const s = String(aria || '')
      .replace(/[\u2212\u2013\u2014]/g, '-')
      .replace(/âm\s+/gi, '-')
      .replace(/chấm phẩy|;/g, '|')
      .replace(/\s*phẩy\s*/gi, '.');
    const localized = s.includes('|') ? s.replace(/(\d),(\d)/g, '$1.$2') : s;
    const pair = localized.match(/(-?\d+(?:\.\d+)?)\s*\|\s*(-?\d+(?:\.\d+)?)/) || s.match(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
    if (pair) return [Number(pair[1]), Number(pair[2])];
    const eqX = s.match(/x\s*(?:=|bằng|equals)\s*(-?\d+(?:\.\d+)?)/i);
    if (eqX) return [Number(eqX[1]), 0];
    const eqY = s.match(/y\s*(?:=|bằng|equals)\s*(-?\d+(?:\.\d+)?)/i);
    if (eqY) return [0, Number(eqY[1])];
    return null;
  }

  function parseCircleRadiusFromAria(aria) {
    const s = String(aria || '')
      .replace(/[\u2212\u2013\u2014]/g, '-')
      .replace(/\s*phẩy\s*/gi, '.')
      .replace(/(\d),(\d)/g, '$1.$2');
    const m = s.match(/(?:bán kính(?: đường tròn)?|radius(?: of(?: the)? circle)?)\s*(?:là|bằng|is|of|=)?\s*(\d+(?:\.\d+)?)/i);
    return m ? Number(m[1]) : NaN;
  }

  async function nudgeMafsHandleByKeyboard(handleEl, targetX, targetY, { axis = 'both', turbo = false } = {}) {
    if (!handleEl) return false;
    try { handleEl.focus?.(); } catch (_) {}
    const sendArrow = async (key) => {
      const codes = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const kc = codes[key] || 39;
      const opts = { key, code: key, keyCode: kc, which: kc, bubbles: true, cancelable: true };
      handleEl.dispatchEvent(new KeyboardEvent('keydown', opts));
      handleEl.dispatchEvent(new KeyboardEvent('keyup', opts));
      await sleep(turbo ? 28 : 48);
    };
    let prevKeyStr = '';
    let stagnant = 0;
    for (let step = 0; step < 84; step++) {
      const cur = parseMafsCoordFromAria(handleEl.getAttribute('aria-label'));
      if (!cur) break;
      const dx = axis === 'y' ? 0 : (targetX - cur[0]);
      const dy = axis === 'x' ? 0 : (targetY - cur[1]);
      if (Math.abs(dx) < 1e-4 && Math.abs(dy) < 1e-4) return true;
      const sig = `${cur[0]},${cur[1]}`;
      if (sig === prevKeyStr) {
        if (++stagnant >= 3) break;
      } else {
        stagnant = 0;
        prevKeyStr = sig;
      }
      if (Math.abs(dx) >= 1e-4) {
        await sendArrow(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      } else if (Math.abs(dy) >= 1e-4) {
        await sendArrow(dy > 0 ? 'ArrowUp' : 'ArrowDown');
      }
    }
    const finalP = parseMafsCoordFromAria(handleEl.getAttribute('aria-label'));
    if (!finalP) return false;
    const okX = axis === 'y' || Math.abs(finalP[0] - targetX) < 1e-4;
    const okY = axis === 'x' || Math.abs(finalP[1] - targetY) < 1e-4;
    return okX && okY;
  }

  async function nudgeMafsCircleRadiusByKeyboard(rHandle, readRadius, targetRadius, { turbo = false } = {}) {
    if (!rHandle) return false;
    try { rHandle.focus?.(); } catch (_) {}
    const sendArrow = async (key) => {
      const codes = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const kc = codes[key] || 39;
      const opts = { key, code: key, keyCode: kc, which: kc, bubbles: true, cancelable: true };
      rHandle.dispatchEvent(new KeyboardEvent('keydown', opts));
      rHandle.dispatchEvent(new KeyboardEvent('keyup', opts));
      await sleep(turbo ? 28 : 48);
    };
    let curR = readRadius();
    if (!Number.isFinite(curR)) return false;
    if (Math.abs(curR - targetRadius) < 1e-3) return true;
    // Probe ArrowRight once to determine sign (right handle increases radius, left handle decreases radius)
    let incKey = 'ArrowRight', decKey = 'ArrowLeft';
    await sendArrow('ArrowRight');
    const afterProbe = readRadius();
    if (Number.isFinite(afterProbe) && afterProbe < curR - 1e-4) {
      incKey = 'ArrowLeft';
      decKey = 'ArrowRight';
    }
    let prevR = NaN, stagnant = 0;
    for (let step = 0; step < 48; step++) {
      curR = readRadius();
      if (!Number.isFinite(curR)) break;
      if (Math.abs(curR - targetRadius) < 1e-3) return true;
      if (Number.isFinite(prevR) && Math.abs(curR - prevR) < 1e-5) {
        if (++stagnant >= 3) break;
      } else {
        stagnant = 0;
        prevR = curR;
      }
      await sendArrow(curR < targetRadius ? incKey : decKey);
    }
    const finalR = readRadius();
    return Number.isFinite(finalR) && Math.abs(finalR - targetRadius) < 1e-3;
  }

  /**
   * Fills a Perseus Grapher / Mafs widget (`circle`, `linear`, `polygon`, `point`, `quadratic`, `logarithm`, `exponential`):
   * Layer 1a: Atomic MafsGraph Reducer Dispatch (scans BOTH Fiber `memoizedProps` AND `useReducer` hooks!)
   * Layer 1b: React Fiber `handleUserInput` / `onChange`
   * Layer 2: Live Mafs pixel-accurate pointer drag on visible `.MafsView svg` (calibrated from actual handle rects!)
   * Layer 3: Closed-loop Keyboard Arrow stepping with live `aria-label` coordinate & circle-radius verification!
   */
  async function fillGrapherWidget({ plotType = 'logarithm', coords = [], asymptote = [], center = null, radius = null, range = null, turbo = false } = {}) {
    const validPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
    const pickInRangeRadiusPt = (c, r, rng) => {
      const rx = Array.isArray(rng?.[0]) ? rng[0] : [-10, 10];
      const ry = Array.isArray(rng?.[1]) ? rng[1] : [-10, 10];
      const cands = [
        [c[0] + r, c[1]],
        [c[0] - r, c[1]],
        [c[0], c[1] + r],
        [c[0], c[1] - r]
      ];
      return cands.find(([x, y]) => x >= rx[0] && x <= rx[1] && y >= ry[0] && y <= ry[1]) || cands[0];
    };
    let circleCenter = validPoint(center) ? center : null;
    let circleRadius = Number.isFinite(Number(radius)) && Number(radius) > 0 ? Number(radius) : null;
    if (plotType === 'circle') {
      if (!circleCenter && Array.isArray(coords) && validPoint(coords[0])) circleCenter = coords[0];
      if (!circleRadius && circleCenter && Array.isArray(coords) && validPoint(coords[1])) {
        const d = Math.hypot(coords[1][0] - circleCenter[0], coords[1][1] - circleCenter[1]);
        if (d > 0) circleRadius = d;
      }
      if (!circleCenter || !circleRadius) {
        return { ok: false, verified: false, reason: 'circle_invalid_plan' };
      }
      coords = [circleCenter, pickInRangeRadiusPt(circleCenter, circleRadius, range)];
    }
    if (!Array.isArray(coords) || !coords.length || !coords.every(validPoint) ||
        !Array.isArray(asymptote) || !asymptote.every(validPoint) ||
        (['logarithm', 'exponential'].includes(plotType) && (coords.length !== 2 || asymptote.length !== 2 ||
          coords[0][0] === coords[1][0] || coords[0][1] === coords[1][1])) ||
        (range && (!Array.isArray(range) || range.length !== 2 || !range.every((p) => validPoint(p) && p[0] < p[1])))) {
      return { ok: false, verified: false, reason: 'grapher_invalid_plan' };
    }
    const root = findQuestionRoot();
    const graphEl = Array.from(
      root.querySelectorAll('.perseus-widget-grapher, .perseus-widget-interactive-graph, [class*="grapher"], [data-testid*="grapher"], .mafs-graph-container, .mafs-graph, [data-testid="movable-asymptote"], [data-testid="movable-point__focusable-handle"], [data-testid="movable-point"], g.movable-circle-focusable-handle')
    ).find((el) => isVisible(el) && !isInsideHintArea(el))?.closest?.('.perseus-widget-grapher, .perseus-widget-interactive-graph, .mafs-graph-container, .perseus-widget-container') ||
      Array.from(
        root.querySelectorAll('.perseus-widget-grapher, .perseus-widget-interactive-graph, [class*="grapher"], [data-testid*="grapher"], .mafs-graph-container, .mafs-graph')
      ).find((el) => isVisible(el) && !isInsideHintArea(el)) || root;

    const isVertAsym = Array.isArray(asymptote) && asymptote.length >= 2 && Math.abs(asymptote[0][0] - asymptote[1][0]) < 1e-6;
    const asymTargetX = Array.isArray(asymptote) && asymptote.length >= 2 ? (isVertAsym ? asymptote[0][0] : 0) : 0;
    const asymTargetY = Array.isArray(asymptote) && asymptote.length >= 2 ? (isVertAsym ? 0 : asymptote[0][1]) : 0;

    const getVisibleMafsScope = () => {
      const views = Array.from(graphEl.querySelectorAll?.('.MafsView') || []);
      const visibleView = views.find((el) => {
        const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        return r && r.width >= 100 && r.height >= 100;
      });
      return visibleView || graphEl;
    };

    const getVisiblePointHandles = () => {
      const scope = getVisibleMafsScope();
      const sel = '[data-testid="movable-point__focusable-handle"], g.movable-point__focusable-handle';
      const scoped = Array.from(scope.querySelectorAll?.(sel) || []);
      if (scoped.length > 0) return scoped;
      const fallback = Array.from(graphEl.querySelectorAll?.(sel) || []);
      if (fallback.length > 0) return fallback;
      const direct = Array.from(scope.querySelectorAll?.('[data-testid="movable-point"]') || []);
      return direct.length > 0 ? direct : Array.from(graphEl.querySelectorAll?.('[data-testid="movable-point"]') || []);
    };

    const getVisiblePointHitboxes = () => {
      const scope = getVisibleMafsScope();
      const scoped = Array.from(scope.querySelectorAll?.('[data-testid="movable-point__hitbox"]') || []);
      return scoped.length > 0 ? scoped : Array.from(graphEl.querySelectorAll?.('[data-testid="movable-point__hitbox"]') || []);
    };

    const findCircleCenterHandle = () => {
      const scope = getVisibleMafsScope();
      const isCenterAria = (el) => /tâm (?:hình|đường) tròn|circle.*center|center of.*circle/i.test(el.getAttribute?.('aria-label') || '');
      const circleNodes = Array.from(scope.querySelectorAll?.('g.movable-circle-focusable-handle') || []);
      return (
        circleNodes.find(isCenterAria) ||
        circleNodes[0] ||
        Array.from(scope.querySelectorAll?.('[role="button"][aria-label], [tabindex="0"][aria-label], g[aria-label]') || []).find(isCenterAria) ||
        graphEl.querySelector?.('g.movable-circle-focusable-handle') ||
        Array.from(graphEl.querySelectorAll?.('[role="button"][aria-label], [tabindex="0"][aria-label], g[aria-label]') || []).find(isCenterAria) ||
        null
      );
    };

    const findCircleRadiusHandle = () => {
      const scope = getVisibleMafsScope();
      const cHandle = findCircleCenterHandle();
      const ptH = Array.from(
        scope.querySelectorAll?.('g.movable-point__focusable-handle, [data-testid="movable-point__focusable-handle"], g.movable-circle-focusable-handle, [role="button"][aria-label], [tabindex="0"][aria-label], g[aria-label]') || []
      ).find((el) =>
        el !== cHandle &&
        (/movable-point/i.test(`${el.className?.baseVal || el.className || ''} ${el.getAttribute?.('data-testid') || ''}`) ||
          /bán kính|radius/i.test(el.getAttribute?.('aria-label') || ''))
      );
      return (
        ptH ||
        scope.querySelector?.('g.movable-point__focusable-handle, [data-testid="movable-point__focusable-handle"]') ||
        graphEl.querySelector?.('g.movable-point__focusable-handle, [data-testid="movable-point__focusable-handle"]') ||
        null
      );
    };

    const readCircleCenterAndRadius = () => {
      const cHandle = findCircleCenterHandle();
      const rHandle = findCircleRadiusHandle();
      const cAria = cHandle?.getAttribute?.('aria-label') || '';
      const rAria = rHandle?.getAttribute?.('aria-label') || '';
      const cPos = parseMafsCoordFromAria(cAria);
      const rPos = parseMafsCoordFromAria(rAria);
      let actualR = NaN;
      if (cPos && rPos) actualR = Math.hypot(rPos[0] - cPos[0], rPos[1] - cPos[1]);
      if (!Number.isFinite(actualR)) actualR = parseCircleRadiusFromAria(rAria);
      if (!Number.isFinite(actualR)) actualR = parseCircleRadiusFromAria(cAria);
      if (!Number.isFinite(actualR)) actualR = parseCircleRadiusFromAria(graphEl.innerText || graphEl.textContent || '');
      return { cHandle, rHandle, cPos, rPos, actualR };
    };

    const isLegacyRaphaelGrapher = () =>
      Boolean(graphEl.querySelector?.('.graphie, .grapher-container')) &&
      !graphEl.querySelector?.('.mafs-graph, .MafsView, [data-testid="movable-point__focusable-handle"], g.movable-circle-focusable-handle');

    const verifyMafsPositions = () => {
      if (plotType === 'circle' && circleCenter && circleRadius) {
        const { cPos, actualR } = readCircleCenterAndRadius();
        if (!cPos || !Number.isFinite(actualR)) return false;
        const okC = Math.abs(cPos[0] - circleCenter[0]) < 1e-3 && Math.abs(cPos[1] - circleCenter[1]) < 1e-3;
        const okR = Math.abs(actualR - circleRadius) < 1e-3;
        return okC && okR;
      }
      const scope = getVisibleMafsScope();
      const ah = scope.querySelector?.('[data-testid="movable-asymptote"]') || graphEl.querySelector?.('[data-testid="movable-asymptote"]');
      if (ah && Array.isArray(asymptote) && asymptote.length >= 2) {
        const aria = ah.getAttribute('aria-label') || '';
        if (isVertAsym && /ngang|horizontal|y\s*(?:=|bằng|equals)/i.test(aria)) return false;
        if (!isVertAsym && /đứng|vertical|x\s*(?:=|bằng|equals)/i.test(aria)) return false;
        const ca = parseMafsCoordFromAria(aria);
        if (ca) {
          const okA = isVertAsym ? Math.abs(ca[0] - asymTargetX) < 1e-4 : Math.abs(ca[1] - asymTargetY) < 1e-4;
          if (!okA) return false;
        } else return false;
      }
      if (asymptote.length >= 2 && !ah) return false;
      const phs = getVisiblePointHandles();
      if (phs.length !== coords.length) return false;
      const parsedPts = phs.map((h) => parseMafsCoordFromAria(h.getAttribute('aria-label')));
      if (parsedPts.some((cp) => !cp)) return false;
      if (plotType === 'point' || plotType === 'polygon') {
        const used = new Set();
        for (const target of coords) {
          const hit = parsedPts.findIndex((cp, idx) => !used.has(idx) && Math.abs(cp[0] - target[0]) < 1e-3 && Math.abs(cp[1] - target[1]) < 1e-3);
          if (hit === -1) return false;
          used.add(hit);
        }
        return true;
      }
      if (plotType === 'linear' && coords.length === 2 && parsedPts.length === 2) {
        const [x1, y1] = coords[0], [x2, y2] = coords[1];
        const dx = x2 - x1, dy = y2 - y1;
        const [px1, py1] = parsedPts[0], [px2, py2] = parsedPts[1];
        if (Math.hypot(px2 - px1, py2 - py1) < 1e-4) return false;
        const err1 = Math.abs((px1 - x1) * dy - (py1 - y1) * dx);
        const err2 = Math.abs((px2 - x1) * dy - (py2 - y1) * dx);
        return err1 < 1e-3 && err2 < 1e-3;
      }
      for (let i = 0; i < coords.length; i++) {
        const cp = parsedPts[i];
        if (Math.abs(cp[0] - coords[i][0]) >= 1e-3 || Math.abs(cp[1] - coords[i][1]) >= 1e-3) return false;
      }
      return true;
    };

    const getNonCollidingMoveOrder = (curPts, tgtPts) => {
      const n = Math.min(curPts.length, tgtPts.length);
      const pending = Array.from({ length: n }, (_, i) => i);
      const pos = curPts.map((p) => (p ? [p[0], p[1]] : [NaN, NaN]));
      const order = [];
      while (pending.length > 0) {
        let pickedIdx = -1;
        for (let k = 0; k < pending.length; k++) {
          const i = pending[k];
          const [tx, ty] = tgtPts[i];
          const collides = pos.some((p, j) => j !== i && Number.isFinite(p[0]) && Math.abs(p[0] - tx) < 1e-3 && Math.abs(p[1] - ty) < 1e-3);
          if (!collides) { pickedIdx = k; break; }
        }
        if (pickedIdx === -1) pickedIdx = 0;
        const idx = pending.splice(pickedIdx, 1)[0];
        order.push(idx);
        pos[idx] = [tgtPts[idx][0], tgtPts[idx][1]];
      }
      return order;
    };

    // Layer 1a: Atomic MafsGraph Reducer Dispatch — scans BOTH Fiber `memoizedProps` (`state`/`graphState`) AND `useReducer` hooks (`fiber.memoizedState`)!
    const fiberSeeds = [
      getVisibleMafsScope(),
      graphEl.querySelector?.('.mafs-graph'),
      findCircleCenterHandle(),
      graphEl.querySelector?.('[data-testid="movable-asymptote"]'),
      findCircleRadiusHandle(),
      ...getVisiblePointHandles().slice(0, 2),
      graphEl.querySelector?.('[data-testid="unlimited-point-graph-add-target"]'),
      graphEl.querySelector?.('.graphie'),
      graphEl
    ].filter(Boolean);

    const findMafsReducers = () => {
      const found = [];
      const seenDispatch = new Set();
      for (const seed of fiberSeeds) {
        let fiber = getReactFiber(seed);
        for (let depth = 0; fiber && depth < 42; depth++, fiber = fiber.return) {
          const props = fiber.memoizedProps || fiber.pendingProps;
          const propState = props?.state || props?.graphState || null;
          if (typeof props?.dispatch === 'function' && propState && typeof propState === 'object' && propState.type && !seenDispatch.has(props.dispatch)) {
            seenDispatch.add(props.dispatch);
            found.push({ dispatch: props.dispatch, st: propState });
          }
          // Also walk React `useReducer` hook list on `fiber.memoizedState`!
          let hook = fiber.memoizedState;
          for (let h = 0; hook && typeof hook === 'object' && h < 20; h++, hook = hook.next) {
            const ms = hook.memoizedState;
            const dFn = hook.queue?.dispatch;
            if (typeof dFn === 'function' && ms && typeof ms === 'object' && typeof ms.type === 'string' &&
                (Array.isArray(ms.range) || Array.isArray(ms.coords) || Array.isArray(ms.center)) && !seenDispatch.has(dFn)) {
              seenDispatch.add(dFn);
              found.push({ dispatch: dFn, st: ms });
            }
          }
        }
      }
      return found;
    };

    for (const { dispatch, st } of findMafsReducers()) {
      const stRange = Array.isArray(st.range) ? st.range : (range || [[-10, 10], [-10, 10]]);
      const stSnap = Array.isArray(st.snapStep) ? st.snapStep : (plotType === 'point' || plotType === 'circle' || plotType === 'polygon' ? [1, 1] : [0.5, 0.5]);
      try {
        if (plotType === 'circle' && st.type === 'circle' && circleCenter && circleRadius) {
          const targetRadPt = pickInRangeRadiusPt(circleCenter, circleRadius, stRange);
          // 1) Direct live moves (sets hasBeenInteractedWith=true immediately!)
          dispatch({ type: 'move-center', destination: circleCenter });
          await sleep(turbo ? 20 : 50);
          dispatch({ type: 'move-radius-point', destination: targetRadPt });
          await sleep(turbo ? 45 : 130);
          if (verifyMafsPositions()) {
            return { ok: true, verified: true, method: 'mafsDispatchCircleDirect', center: circleCenter, radius: circleRadius, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
          // 2) Reinitialize + live moves fallback
          dispatch({
            type: 'reinitialize',
            params: {
              type: 'circle',
              range: stRange,
              snapStep: stSnap,
              graph: { type: 'circle', center: circleCenter, radius: circleRadius }
            }
          });
          await sleep(turbo ? 25 : 70);
          dispatch({ type: 'move-center', destination: circleCenter });
          dispatch({ type: 'move-radius-point', destination: targetRadPt });
          await sleep(turbo ? 45 : 130);
          if (verifyMafsPositions()) {
            return { ok: true, verified: true, method: 'mafsDispatchCircle', center: circleCenter, radius: circleRadius, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        } else if (plotType === 'point' && st.type === 'point') {
          const numPoints = st.numPoints ?? coords.length;
          if (numPoints !== 'unlimited' && Array.isArray(st.coords) && st.coords.length === coords.length) {
            const ord = getNonCollidingMoveOrder(st.coords, coords);
            for (const i of ord) {
              dispatch({ type: 'move-point', index: i, destination: [coords[i][0], coords[i][1]] });
            }
            await sleep(turbo ? 45 : 130);
            if (verifyMafsPositions()) {
              return { ok: true, verified: true, method: 'mafsDispatchPointDirect', coords, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
            }
          }
          dispatch({
            type: 'reinitialize',
            params: {
              type: 'point',
              range: stRange,
              snapStep: stSnap,
              numPoints,
              graph: { type: 'point', numPoints, coords: numPoints === 'unlimited' ? [] : coords }
            }
          });
          await sleep(turbo ? 25 : 70);
          if (numPoints === 'unlimited') {
            for (const pt of coords) {
              dispatch({ type: 'add-point', location: [pt[0], pt[1]] });
            }
          } else {
            dispatch({ type: 'move-point', index: 0, destination: [coords[0][0], coords[0][1]] });
          }
          await sleep(turbo ? 45 : 130);
          if (verifyMafsPositions()) {
            return { ok: true, verified: true, method: 'mafsDispatchPoint', coords, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        } else if (['logarithm', 'exponential', 'linear', 'quadratic', 'sinusoid', 'segment', 'ray', 'polygon'].includes(plotType)) {
          // 1) For linear / polygon / segment / ray / quadratic / sinusoid without asymptotes, direct non-colliding `move-point` works cleanly without clobbering extra reducer params!
          if (!asymptote.length && Array.isArray(st.coords) && st.coords.length === coords.length) {
            const ord = getNonCollidingMoveOrder(st.coords, coords);
            for (const i of ord) {
              dispatch({ type: 'move-point', index: i, destination: [coords[i][0], coords[i][1]] });
              await sleep(turbo ? 15 : 35);
            }
            await sleep(turbo ? 45 : 120);
            if (verifyMafsPositions()) {
              return { ok: true, verified: true, method: 'mafsDispatchMovePoints', plot: { type: plotType, coords }, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
            }
          }
          // 2) Reinitialize + touch point 0 fallback (also required for log/exp asymptotes!)
          const graphPayload = { type: plotType, coords };
          if (asymptote.length === 2) graphPayload.asymptote = isVertAsym ? asymTargetX : asymTargetY;
          const reinitParams = {
            type: plotType,
            range: stRange,
            snapStep: stSnap,
            graph: graphPayload
          };
          if (plotType === 'polygon') {
            reinitParams.numSides = st.numSides ?? coords.length;
            if (st.snapTo) reinitParams.snapTo = st.snapTo;
            if (typeof st.showAngles === 'boolean') reinitParams.showAngles = st.showAngles;
            if (typeof st.showSideLengths === 'boolean') reinitParams.showSideLengths = st.showSideLengths;
          }
          dispatch({ type: 'reinitialize', params: reinitParams });
          await sleep(turbo ? 25 : 70);
          dispatch({ type: 'move-point', index: 0, destination: [coords[0][0], coords[0][1]] });
          await sleep(turbo ? 45 : 130);
          if (verifyMafsPositions()) {
            return { ok: true, verified: true, method: 'mafsDispatchGraph', plot: { type: plotType, coords, asymptote }, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        }
      } catch (_) {}
    }

    // Layer 1b: React Fiber `handleUserInput` / `onChange` (legacy Perseus Raphael `grapher` & modern wrapper)
    const legacyMode = isLegacyRaphaelGrapher();
    for (const seed of fiberSeeds) {
      let fiber = getReactFiber(seed);
      for (let depth = 0; fiber && depth < 48; depth++, fiber = fiber.return) {
        const props = fiber.memoizedProps || fiber.pendingProps;
        const options = props?.options;
        if (typeof props?.handleUserInput === 'function' &&
            (options?.availableTypes?.includes(plotType) || options?.graph?.type === plotType)) {
          const next =
            plotType === 'circle' && circleCenter && circleRadius
              ? { ...(props.userInput || {}), type: 'circle', center: circleCenter, radius: circleRadius }
              : { ...(props.userInput || {}), type: plotType, coords };
          if (asymptote.length === 2) next.asymptote = Array.isArray(options?.availableTypes)
            ? asymptote : (isVertAsym ? asymTargetX : asymTargetY);
          try { props.handleUserInput(next); } catch (_) {}
          await sleep(turbo ? 35 : 150);
          if (verifyMafsPositions() || (legacyMode && isButtonEnabled(findCheckAnswerButton()))) {
            return { ok: true, verified: true, method: legacyMode ? 'legacyGrapherUserInput' : 'grapherUserInput', checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        }
        if (props && typeof props.onChange === 'function' && plotType === 'circle' && props.graph?.type === 'circle' && circleCenter && circleRadius) {
          const nextGraph = { ...props.graph, type: 'circle', center: circleCenter, radius: circleRadius };
          try { props.onChange({ graph: nextGraph }); } catch (_) {}
          await sleep(turbo ? 35 : 140);
          if (verifyMafsPositions()) {
            return { ok: true, method: 'interactiveCircleFiber', graph: nextGraph, verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        }
        if (props && typeof props.onChange === 'function' && (plotType === 'point' || plotType === 'polygon' || plotType === 'linear') && props.graph?.type === plotType) {
          const nextGraph = { ...props.graph, type: plotType, coords };
          try { props.onChange({ graph: nextGraph }); } catch (_) {}
          await sleep(turbo ? 35 : 140);
          if (verifyMafsPositions()) {
            return { ok: true, method: 'interactiveGraphFiber', graph: nextGraph, verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        }
        if (props && typeof props.onChange === 'function' && (Array.isArray(props.availableTypes) || props.plot)) {
          const nextPlot = asymptote.length === 2 ? { type: plotType, coords, asymptote } : { type: plotType, coords };
          try { props.onChange({ plot: nextPlot }); } catch (_) {}
          await sleep(turbo ? 35 : 150);
          if (verifyMafsPositions() || (legacyMode && isButtonEnabled(findCheckAnswerButton()))) {
            return { ok: true, method: legacyMode ? 'legacyGrapherFiber' : 'grapherFiber', plot: nextPlot, verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
          }
        }
      }
    }

    // Layer 2 & 3: Live Mafs Coordinate Drag on VISIBLE `.MafsView svg` + Closed-Loop Keyboard Arrow Stepping!
    // NEVER pick `.interactive-graph-hitbox-layer` (its <g> bbox only covers the handles, NOT the full graph range!).
    const visScope = getVisibleMafsScope();
    const visMafsBox = Array.from(
      visScope.querySelectorAll?.('svg') || []
    ).find((el) => {
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      return r && r.width >= 160 && r.height >= 160;
    }) || (visScope.getBoundingClientRect && visScope.getBoundingClientRect().width >= 160 ? visScope : null) ||
      Array.from(graphEl.querySelectorAll?.('.MafsView svg, .MafsView, svg, .mafs-graph') || []).find((el) => {
        const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        return r && r.width >= 160 && r.height >= 160;
      }) || null;

    if (visMafsBox && typeof visMafsBox.getBoundingClientRect === 'function') {
      try { visMafsBox.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
      const rect = visMafsBox.getBoundingClientRect();
      const rx = range?.[0] || [-10, 10], ry = range?.[1] || [-10, 10];
      let scaleX = rect.width / (rx[1] - rx[0]);
      let scaleY = rect.height / (ry[1] - ry[0]);

      // Prefer exact CSS `--mafs-view-transform` scale when Mafs sets it (accounts for graph padding!)
      try {
        const cs = window.getComputedStyle(visMafsBox);
        const tf = cs.getPropertyValue('--mafs-view-transform') || '';
        const m = tf.match(/matrix\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*0\s*,\s*0\s*,\s*([+-]?\d+(?:\.\d+)?)/);
        if (m) {
          const sxCss = Math.abs(Number(m[1]));
          const syCss = Math.abs(Number(m[2]));
          if (sxCss > 2 && syCss > 2) { scaleX = sxCss; scaleY = syCss; }
        }
      } catch (_) {}

      // Self-calibrate scale directly from two visible point handles if their math coords differ!
      const calHandles = getVisiblePointHandles();
      if (calHandles.length >= 2) {
        const calData = calHandles.map((h) => {
          const p = parseMafsCoordFromAria(h.getAttribute('aria-label'));
          const r = h.getBoundingClientRect ? h.getBoundingClientRect() : null;
          return p && r && r.width > 0 ? { p, cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null;
        }).filter(Boolean);
        for (let i = 0; i < calData.length; i++) {
          for (let j = i + 1; j < calData.length; j++) {
            const dmx = Math.abs(calData[j].p[0] - calData[i].p[0]);
            const dmy = Math.abs(calData[j].p[1] - calData[i].p[1]);
            if (dmx >= 1) {
              const s = Math.abs(calData[j].cx - calData[i].cx) / dmx;
              if (s > 2 && s < 200) scaleX = s;
            }
            if (dmy >= 1) {
              const s = Math.abs(calData[j].cy - calData[i].cy) / dmy;
              if (s > 2 && s < 200) scaleY = s;
            }
          }
        }
      }

      const centerX = rect.left - rx[0] * scaleX;
      const centerY = rect.top + ry[1] * scaleY;
      const mathToClient = (mx, my) => [centerX + mx * scaleX, centerY - my * scaleY];
      const dragHandleByDelta = async (dragEl, curP, tgtP) => {
        const hr = dragEl?.getBoundingClientRect ? dragEl.getBoundingClientRect() : null;
        const [sx, sy] = (hr && hr.width > 0 && hr.height > 0)
          ? [hr.left + hr.width / 2, hr.top + hr.height / 2]
          : mathToClient(curP[0], curP[1]);
        const tx = sx + (tgtP[0] - curP[0]) * scaleX;
        const ty = sy - (tgtP[1] - curP[1]) * scaleY;
        if (Math.hypot(tx - sx, ty - sy) > 2) {
          await dispatchPointerDrag(dragEl, sx, sy, tx, ty, { steps: turbo ? 5 : 8, turbo });
        }
      };

      // 2p. Interactive-Graph point-plotting mode (`plotType === 'point'` when 0 initial handles)
      if (plotType === 'point' && Array.isArray(coords) && coords.length > 0 && getVisiblePointHandles().length === 0) {
        const spanX = (rx[1] - rx[0]) || 20;
        const spanY = (ry[1] - ry[0]) || 20;
        for (const pt of coords) {
          const cx = rect.left + ((pt[0] - rx[0]) / spanX) * rect.width;
          const cy = rect.top + ((ry[1] - pt[1]) / spanY) * rect.height;
          try {
            visMafsBox.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 1, button: 0 }));
            visMafsBox.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
            visMafsBox.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 1, button: 0 }));
            visMafsBox.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
            visMafsBox.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: cx, clientY: cy, button: 0 }));
          } catch (_) {}
          await sleep(turbo ? 25 : 90);
        }
        const verified = verifyMafsPositions();
        return { ok: verified, verified, reason: verified ? undefined : 'grapher_position_mismatch', method: 'interactiveGraphPointClick', coords, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }

      // 2c. Circle Mafs keyboard + pointer drag (`plotType === 'circle'`)
      if (plotType === 'circle' && circleCenter && circleRadius) {
        const targetRadPt = pickInRangeRadiusPt(circleCenter, circleRadius, range);
        const { cHandle, rHandle } = readCircleCenterAndRadius();
        if (cHandle) {
          // Try closed-loop keyboard stepping FIRST (100% immune to pointer-capture/scale drift!), then drag fallback + keyboard polish
          await nudgeMafsHandleByKeyboard(cHandle, circleCenter[0], circleCenter[1], { axis: 'both', turbo });
          const curC = parseMafsCoordFromAria(cHandle.getAttribute('aria-label'));
          if (!curC || Math.abs(curC[0] - circleCenter[0]) > 1e-3 || Math.abs(curC[1] - circleCenter[1]) > 1e-3) {
            await dragHandleByDelta(cHandle, curC || [0, 0], circleCenter);
            await nudgeMafsHandleByKeyboard(cHandle, circleCenter[0], circleCenter[1], { axis: 'both', turbo });
          }
        }
        if (rHandle) {
          const curRPos = parseMafsCoordFromAria(rHandle.getAttribute('aria-label'));
          if (curRPos) {
            await nudgeMafsHandleByKeyboard(rHandle, targetRadPt[0], targetRadPt[1], { axis: 'both', turbo });
            const afterRPos = parseMafsCoordFromAria(rHandle.getAttribute('aria-label'));
            if (!afterRPos || Math.abs(afterRPos[0] - targetRadPt[0]) > 1e-3 || Math.abs(afterRPos[1] - targetRadPt[1]) > 1e-3) {
              await dragHandleByDelta(rHandle, afterRPos || curRPos, targetRadPt);
              await nudgeMafsHandleByKeyboard(rHandle, targetRadPt[0], targetRadPt[1], { axis: 'both', turbo });
            }
          } else {
            await nudgeMafsCircleRadiusByKeyboard(rHandle, () => readCircleCenterAndRadius().actualR, circleRadius, { turbo });
          }
        }
        const verified = verifyMafsPositions();
        return {
          ok: verified,
          verified,
          reason: verified ? undefined : 'circle_position_mismatch',
          method: verified ? 'mafsCircleKey+Drag' : 'mafsCircleFailed',
          center: circleCenter,
          radius: circleRadius,
          checkEnabled: isButtonEnabled(findCheckAnswerButton())
        };
      }

      // 2d. Legacy Raphael/Graphie 2-point drag fallback
      if (legacyMode && coords.length >= 2) {
        const initPts = plotType === 'quadratic' ? [[0, 0], [5, 5]] : [[-5, 5], [5, 5]];
        const dragTarget = graphEl.querySelector?.('.graphie svg') || visMafsBox;
        for (let i = 0; i < 2; i++) {
          const [sx, sy] = mathToClient(initPts[i][0], initPts[i][1]);
          const [tx, ty] = mathToClient(coords[i][0], coords[i][1]);
          if (Math.hypot(tx - sx, ty - sy) > 2) {
            await dispatchPointerDrag(dragTarget, sx, sy, tx, ty, { steps: turbo ? 6 : 10, turbo });
          }
        }
        const checkEnabled = isButtonEnabled(findCheckAnswerButton());
        return { ok: checkEnabled, verified: checkEnabled, method: 'legacyGraphieDrag', plot: { type: plotType, coords }, checkEnabled };
      }

      // 2a. Move asymptote FIRST (so domain moves before points!)
      const asymHandle = visScope.querySelector?.('[data-testid="movable-asymptote"]') || graphEl.querySelector?.('[data-testid="movable-asymptote"]');
      const asymHitbox = visScope.querySelector?.('[data-testid="movable-asymptote__hitbox"]') || graphEl.querySelector?.('[data-testid="movable-asymptote__hitbox"]') || asymHandle;
      if (asymHandle && Array.isArray(asymptote) && asymptote.length >= 2) {
        const curA = parseMafsCoordFromAria(asymHandle.getAttribute('aria-label')) || [0, 0];
        await dragHandleByDelta(asymHitbox, curA, [asymTargetX, asymTargetY]);
        await nudgeMafsHandleByKeyboard(asymHandle, asymTargetX, asymTargetY, { axis: isVertAsym ? 'x' : 'y', turbo });
      }

      // 2b. Move visible point handles in non-colliding order (keyboard FIRST for exact snapping, drag fallback + keyboard polish!)
      const ptHandles = getVisiblePointHandles();
      const ptHitboxes = getVisiblePointHitboxes();
      const curPts = ptHandles.map((h) => parseMafsCoordFromAria(h.getAttribute('aria-label')));
      const moveOrder = getNonCollidingMoveOrder(curPts, coords);
      for (const i of moveOrder) {
        if (i >= ptHandles.length || i >= coords.length) continue;
        const h = ptHandles[i];
        const hb = ptHitboxes[i] || h;
        const okKey = await nudgeMafsHandleByKeyboard(h, coords[i][0], coords[i][1], { axis: 'both', turbo });
        if (!okKey) {
          const curP = parseMafsCoordFromAria(h.getAttribute('aria-label'));
          if (curP) {
            await dragHandleByDelta(hb, curP, coords[i]);
            await nudgeMafsHandleByKeyboard(h, coords[i][0], coords[i][1], { axis: 'both', turbo });
          }
        }
      }

      const verified = verifyMafsPositions();
      return {
        ok: verified,
        method: verified ? 'mafsVerifiedKey+Drag' : 'mafsPointerDrag',
        verified,
        reason: verified ? undefined : 'grapher_position_mismatch',
        plot: { type: plotType, coords, asymptote },
        checkEnabled: isButtonEnabled(findCheckAnswerButton())
      };
    }

    return { ok: false, reason: 'grapher_not_found' };
  }

  /**
   * Parses MathJax speech aria-label strings on Perseus `label-image` dropdown options
   * (where `button.innerText === ""`!), e.g.:
   *   - "60 degrees" -> "60°"
   *   - "StartFraction 4 pi Over 3 EndFraction" -> "\frac{4\pi}{3}"
   *   - "negative StartFraction pi Over 6 EndFraction" -> "-\frac{\pi}{6}"
   */
  function parseMathJaxAriaLabelToLatex(aria) {
    let s = String(aria || '').trim();
    if (!s) return '';
    s = s
      .replace(/\bnegative\b|\bminus\b|âm/gi, '-')
      .replace(/StartFraction\s+([\s\S]+?)\s+Over\s+([\s\S]+?)\s+EndFraction/gi, '\\frac{$1}{$2}')
      .replace(/\bdegrees?\b|độ/gi, '°')
      .replace(/\bpi\b/gi, '\\pi')
      .replace(/\s+/g, '')
      .trim();
    return s;
  }

  function evalSimpleAngleRad(expr) {
    let s = String(expr || '')
      .replace(/\$|\\(?:displaystyle|left|right|,)\b/g, '')
      .replace(/\\(?:d|t)?frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '(($1)/($2))')
      .replace(/\\degree|\^\s*\{\s*\\circ\s*\}|\^\s*\\circ/g, '°')
      .replace(/\\pi/g, 'pi')
      .replace(/\s+/g, '');
    if (!s) return NaN;
    const isDeg = s.includes('°');
    s = s.replace(/°/g, '');
    // CSP-safe arithmetic evaluator for angle fractions like `4*pi/3`, `-pi/6`, `165`, `0`
    s = s
      .replace(/(\d)(pi)/gi, '$1*$2')
      .replace(/pi/gi, String(Math.PI));
    if (!/^[0-9+\-*/.()]+$/.test(s)) return NaN;
    try {
      let pos = 0;
      const parseExpr = () => {
        let v = parseTerm();
        while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
          const op = s[pos++];
          const r = parseTerm();
          v = op === '+' ? v + r : v - r;
        }
        return v;
      };
      const parseTerm = () => {
        let v = parseFactor();
        while (pos < s.length && (s[pos] === '*' || s[pos] === '/')) {
          const op = s[pos++];
          const r = parseFactor();
          v = op === '*' ? v * r : v / r;
        }
        return v;
      };
      const parseFactor = () => {
        if (s[pos] === '+') { pos++; return parseFactor(); }
        if (s[pos] === '-') { pos++; return -parseFactor(); }
        if (s[pos] === '(') {
          pos++;
          const v = parseExpr();
          if (s[pos] === ')') pos++;
          return v;
        }
        const m = s.slice(pos).match(/^(?:\d+\.?\d*|\.\d+)/);
        if (!m) return NaN;
        pos += m[0].length;
        return parseFloat(m[0]);
      };
      const val = parseExpr();
      if (pos !== s.length || !Number.isFinite(val)) return NaN;
      return isDeg ? (val * Math.PI) / 180 : val;
    } catch (_) {
      return NaN;
    }
  }

  /**
   * Fills a Perseus `label-image` widget (e.g., Toán 11 Unit Circle angle markers, Note #41):
   * Layer 1: React Fiber `onChange({ markers })`
   * Layer 2: Live-verified DOM marker combobox click (`0x0` button -> visible 24x24 child dot) ->
   *          matches `<button role="option">` inside `[data-testid="dropdown-core-container"]` via
   *          MathJax CHTML LaTeX, `.mathjax-wrapper[aria-label]` speech parser, AND exact angle `targetAngleRad`!
   */
  async function fillLabelImageWidget({ selections = [], turbo = false } = {}) {
    if (!Array.isArray(selections) || selections.length === 0) {
      return { ok: false, reason: 'no_label_image_selections' };
    }
    const root = findQuestionRoot();
    let liRoot = Array.from(
      root.querySelectorAll('.perseus-widget-label-image, [data-testid*="label-image"], [class*="label-image"]')
    ).find((el) => isVisible(el) && !isInsideHintArea(el)) || null;
    if (liRoot && liRoot.classList?.contains('perseus-label-image-widget-instructions')) {
      liRoot = liRoot.closest?.('.perseus-widget-container, .perseus-renderer, .paragraph') || liRoot.parentElement || liRoot;
    }
    if (!liRoot) {
      const liInstr = Array.from(root.querySelectorAll('.perseus-label-image-widget-instructions')).find((el) => isVisible(el) && !isInsideHintArea(el));
      liRoot = liInstr ? (liInstr.closest?.('.perseus-widget-container, .perseus-renderer, .paragraph') || liInstr.parentElement) : root;
    }

    const normChoice = (s) =>
      String(s || '')
        .replace(/\$|\\(?:circ|degree|displaystyle|left|right|text|mathrm|,)\b|°|\s+/g, '')
        .replace(/\\dfrac|\\tfrac/g, '\\frac')
        .toLowerCase()
        .trim();

    // Layer 1: React Fiber `onChange` on LabelImage widget
    const firstCombo = liRoot.querySelector?.('button[role="combobox"], button');
    const fiberSeeds = [liRoot, firstCombo].filter(Boolean);
    for (const seed of fiberSeeds) {
      let fiber = getReactFiber(seed);
      for (let depth = 0; fiber && depth < 40; depth++, fiber = fiber.return) {
        const props = fiber.memoizedProps || fiber.pendingProps;
        if (props && typeof props.onChange === 'function' && Array.isArray(props.markers) && Array.isArray(props.choices)) {
          const nextMarkers = props.markers.map((m, idx) => {
            const sel = selections.find((s) => Number(s.markerIndex) === idx);
            if (!sel) return m;
            let picked = '';
            if (typeof sel.choiceIndex === 'number' && sel.choiceIndex >= 0 && props.choices[sel.choiceIndex] !== undefined) {
              picked = props.choices[sel.choiceIndex];
            } else if (sel.choiceText) {
              const want = normChoice(sel.choiceText);
              picked = props.choices.find((c) => normChoice(c) === want) || '';
            }
            if (!picked && Number.isFinite(sel.targetAngleRad)) {
              let bestC = '', bestD = Infinity;
              for (const c of props.choices) {
                const rad = evalSimpleAngleRad(c);
                if (Number.isFinite(rad)) {
                  const diff = Math.abs(Math.sin((rad - sel.targetAngleRad) / 2));
                  if (diff < bestD && diff < 0.08) { bestD = diff; bestC = c; }
                }
              }
              picked = bestC;
            }
            return picked ? { ...m, answers: [picked] } : m;
          });
          try {
            props.onChange({ markers: nextMarkers });
            await sleep(turbo ? 30 : 140);
            if (isButtonEnabled(findCheckAnswerButton())) {
              return { ok: true, method: 'labelImageFiber', filledCount: selections.length, checkEnabled: true };
            }
          } catch (_) {}
        }
      }
    }

    // Layer 2: Live DOM Marker Combobox Click (handles 0x0 `<button role="combobox">` + MathJax empty-innerText options!)
    let markerBtns = Array.from(
      liRoot.querySelectorAll('button[role="combobox"][aria-haspopup="listbox"], button[role="combobox"]')
    ).filter((b) => !isInsideHintArea(b) && isVisible(b.firstElementChild || b));
    if (markerBtns.length === 0) {
      markerBtns = Array.from(liRoot.querySelectorAll('button')).filter(
        (b) =>
          !isInsideHintArea(b) &&
          isVisible(b.firstElementChild || b) &&
          !/đáp án|kiểm tra|gợi ý|phóng to|zoom/i.test(`${b.innerText || ''} ${b.getAttribute('aria-label') || ''}`)
      );
    }

    let filledCount = 0;
    for (const sel of selections) {
      const mBtn = markerBtns[sel.markerIndex];
      if (!mBtn) continue;
      const dotTarget = mBtn.firstElementChild || mBtn;
      try { dotTarget.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
      const queryOpenPopItems = () => Array.from(
        document.querySelectorAll(
          '[data-testid="dropdown-core-container"] [role="option"], [role="listbox"] [role="option"], [role="option"], [role="menu"] [role="menuitem"]'
        )
      ).filter((el) => isVisible(el) && !el.closest('#kav-auto-overlay') && el.getAttribute('aria-disabled') !== 'true');

      simulateHumanFocusAndClick(dotTarget);
      await sleep(turbo ? 50 : 160);
      let popItems = queryOpenPopItems();
      if (popItems.length === 0 && mBtn.getAttribute('aria-expanded') !== 'true') {
        try { mBtn.click(); } catch (_) {}
        await sleep(turbo ? 45 : 140);
        popItems = queryOpenPopItems();
      }

      const readOptionLatex = (el) => {
        const domTex = extractLatexFromElement(el).join(' ').trim();
        if (domTex) return domTex;
        const mjxWrap = el.querySelector?.('.mathjax-wrapper[aria-label], mjx-container[aria-label]');
        const ariaTex = parseMathJaxAriaLabelToLatex(mjxWrap?.getAttribute('aria-label') || el.getAttribute('aria-label') || '');
        if (ariaTex) return ariaTex;
        return (el.innerText || el.textContent || '').trim();
      };

      let pick = null;
      // 1. Exact numerical angle match (most reliable across ° vs radians & empty innerText!)
      if (Number.isFinite(sel.targetAngleRad)) {
        let bestEl = null, bestDiff = Infinity;
        for (const el of popItems) {
          const rad = evalSimpleAngleRad(readOptionLatex(el));
          if (Number.isFinite(rad)) {
            const diff = Math.abs(Math.sin((rad - sel.targetAngleRad) / 2));
            if (diff < bestDiff && diff < 0.08) { bestDiff = diff; bestEl = el; }
          }
        }
        if (bestEl) pick = bestEl;
      }
      // 2. Normalized text/LaTeX match
      if (!pick && sel.choiceText) {
        const want = normChoice(sel.choiceText);
        pick =
          popItems.find((el) => normChoice(readOptionLatex(el)) === want) ||
          popItems.find((el) => {
            const nt = normChoice(readOptionLatex(el));
            return nt && want && (nt.includes(want) || want.includes(nt));
          });
      }
      // 3. Index fallback
      if (!pick && typeof sel.choiceIndex === 'number' && sel.choiceIndex >= 0 && popItems[sel.choiceIndex]) {
        pick = popItems[sel.choiceIndex];
      }

      if (pick) {
        simulateHumanFocusAndClick(pick);
        await sleep(turbo ? 35 : 120);
        if (mBtn.getAttribute('aria-expanded') === 'true') {
          try { pick.click(); } catch (_) {}
          await sleep(turbo ? 30 : 100);
        }
        filledCount++;
      }
    }

    return {
      ok: filledCount > 0,
      method: 'labelImageDom',
      filledCount,
      checkEnabled: isButtonEnabled(findCheckAnswerButton())
    };
  }

  /**
   * Fills a Perseus `categorizer` widget (e.g. Grade 10 `values-in-domain`):
   * Layer 1: React Fiber `handleUserInput({ values })` / `onChange({ values })`
   * Layer 2: Clicks each row's category radio/button in DOM!
   */
  async function fillCategorizerWidget({ values = [], turbo = false } = {}) {
    if (!Array.isArray(values) || values.length === 0) {
      return { ok: false, reason: 'categorizer_empty_values' };
    }
    const root = findQuestionRoot();
    const catEl =
      Array.from(root.querySelectorAll('.perseus-widget-categorizer, .categorizer-container, table.categorizer-table, [class*="categorizer"], [data-testid*="categorizer"]')).find(
        (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
      ) || root;

    // Layer 1: React Fiber
    let fiber = getReactFiber(catEl.querySelector?.('td.category [role="button"], table, tbody, input, button') || catEl);
    for (let depth = 0; fiber && depth < 40; depth++, fiber = fiber.return) {
      const props = fiber.memoizedProps || fiber.pendingProps;
      if (typeof props?.handleUserInput === 'function' && (Array.isArray(props.options?.categories) || Array.isArray(props.categories))) {
        try {
          props.handleUserInput({ values: [...values] });
          await sleep(turbo ? 30 : 120);
          if (isButtonEnabled(findCheckAnswerButton())) {
            return { ok: true, method: 'categorizerUserInput', values, checkEnabled: true };
          }
        } catch (_) {}
      }
      if (typeof props?.onChange === 'function' && (Array.isArray(props.categories) || Array.isArray(props.items))) {
        try {
          props.onChange({ values: [...values] });
          await sleep(turbo ? 30 : 120);
          if (isButtonEnabled(findCheckAnswerButton())) {
            return { ok: true, method: 'categorizerFiber', values, checkEnabled: true };
          }
        } catch (_) {}
      }
    }

    // Layer 2: DOM table row clicks (live Perseus renders `td.category > div[role="button"][aria-label="<category>"]`)
    const rows = Array.from(catEl.querySelectorAll('tbody tr')).filter((tr) => isVisible(tr));
    let clicked = 0;
    for (let r = 0; r < values.length && r < rows.length; r++) {
      const colIdx = Number(values[r]);
      if (!Number.isInteger(colIdx) || colIdx < 0) continue;
      const explicitCatCells = Array.from(rows[r].querySelectorAll('td.category'));
      const cells = explicitCatCells.length > 0 ? explicitCatCells : Array.from(rows[r].querySelectorAll('td')).slice(1);
      const targets = cells.length > 0
        ? cells.map((td) => td.querySelector('[role="button"], input[type="radio"], button, [role="radio"], label') || td)
        : Array.from(rows[r].querySelectorAll('[role="button"], input[type="radio"], button, [role="radio"]'));
      const btn = targets[colIdx];
      if (btn) {
        simulateHumanFocusAndClick(btn);
        await sleep(turbo ? 18 : 75);
        clicked++;
      }
    }
    await sleep(turbo ? 30 : 100);
    return {
      ok: clicked >= values.length,
      method: 'categorizerDom',
      clicked,
      checkEnabled: isButtonEnabled(findCheckAnswerButton())
    };
  }

  /**
   * Fills a Perseus `sorter` widget (e.g. Grade 10 `calculating-the-median`, `calculating-the-interquartile-range--iqr-`, `visual-standard-deviation`):
   * Layer 1: React Fiber `handleUserInput({ options, changed: true })` / `onChange({ options, changed: true })`
   * Layer 2: Live DOM pointer drag reorder into slots 0..N-1
   */
  async function fillSorterWidget({ targetOrder = [], turbo = false } = {}) {
    if (!Array.isArray(targetOrder) || targetOrder.length === 0) {
      return { ok: false, reason: 'sorter_empty_order' };
    }
    const root = findQuestionRoot();
    let sorterEl =
      Array.from(root.querySelectorAll('.perseus-widget-sorter, .perseus-sortable, [class*="perseus-widget-sorter"], ul[aria-label="Choices"], [role="list"][aria-label="Choices"]')).find(
        (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay') && !el.closest('.perseus-widget-matcher')
      ) || null;
    const modernChoicesUl = findModernChoicesList(root);
    if (!sorterEl && modernChoicesUl) {
      sorterEl = findModernWidgetWrapper(modernChoicesUl, root);
    }
    if (!sorterEl) sorterEl = root;
    const sorterChoicesList =
      findModernChoicesList(sorterEl) ||
      (sorterEl.matches?.('ul[aria-label="Choices"], [role="list"][aria-label="Choices"]')
        ? sorterEl
        : sorterEl.querySelector?.('ul[aria-label="Choices"], [role="list"][aria-label="Choices"]')) ||
      sorterEl;
    const modernSlotOl = findModernSlotOl(sorterEl);

    const normCard = (s) =>
      String(s || '')
        .replace(/\$|\\(?:displaystyle|left|right|,)\b/g, '')
        .replace(/\{,\}/g, ',')
        .replace(/\s+/g, '')
        .toLowerCase();

    const extractWantHash = (wStr) =>
      extractFirstGraphieHash(wStr) || (wStr.match(/^([a-f0-9]{20,64})$/i) || [])[1]?.toLowerCase() || '';

    const cardMatchesWant = (el, want) => {
      if (!el) return false;
      const wStr = String(want || '');
      const wNorm = normCard(wStr);
      const wHash = extractWantHash(wStr);
      const meta = extractDomCardMeta(el);
      if (wHash && meta.hash && meta.hash.toLowerCase() === wHash.toLowerCase()) return true;
      if (wHash && `${meta.aria} ${meta.text}`.toLowerCase().includes(wHash.toLowerCase())) return true;
      const candidate = normCard(meta.text || meta.alt);
      if (!candidate || !wNorm) return false;
      return candidate === wNorm || (wNorm.length >= 2 && (candidate.includes(wNorm) || wNorm.includes(candidate)));
    };

    const mapTargetToPool = (pool) => {
      if (!Array.isArray(pool) || pool.length !== targetOrder.length) return null;
      const used = new Set();
      const out = [];
      for (const want of targetOrder) {
        const wStr = String(want || '');
        const wNorm = normCard(wStr);
        const wHash = extractWantHash(wStr);
        let hit = -1;
        if (wHash) {
          hit = pool.findIndex((p, i) => !used.has(i) && String(p).toLowerCase().includes(wHash.toLowerCase()));
        }
        if (hit === -1) {
          hit = pool.findIndex((p, i) => !used.has(i) && normCard(p) === wNorm);
        }
        if (hit === -1) {
          hit = pool.findIndex((p, i) => !used.has(i) && (normCard(p).includes(wNorm) || wNorm.includes(normCard(p))));
        }
        if (hit === -1) return null;
        used.add(hit);
        out.push(pool[hit]);
      }
      return out;
    };

    const getModernSlotItems = () =>
      modernSlotOl
        ? Array.from(modernSlotOl.children).filter((el) => el.matches?.('li, [role="listitem"]') && isVisible(el))
        : [];
    const isBlankSlotEl = (slotEl) => {
      if (!slotEl) return true;
      if (slotEl.querySelector?.('button, img[src], img[alt]')) return false;
      const blank = slotEl.querySelector?.('[data-blank]');
      if (blank && blank.getAttribute('data-blank') === 'true') return true;
      return (slotEl.innerText || slotEl.textContent || '').trim().length === 0;
    };
    const isModernApplied = () => {
      if (!modernSlotOl) return true;
      const slots = getModernSlotItems();
      return slots.length >= targetOrder.length && slots.slice(0, targetOrder.length).every((sl, i) => !isBlankSlotEl(sl) && cardMatchesWant(sl, targetOrder[i]));
    };

    if (modernSlotOl && isModernApplied()) {
      return { ok: true, method: 'sorterAlreadyFilled', verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
    }

    // Layer 1: React Fiber
    const fiberSeeds = [
      sorterChoicesList.querySelector?.('li button, li, [role="listitem"]'),
      sorterChoicesList,
      modernSlotOl,
      sorterEl.closest?.('.perseus-widget-container'),
      sorterEl
    ].filter(Boolean);
    for (const seed of fiberSeeds) {
      let fiber = getReactFiber(seed);
      for (let depth = 0; fiber && depth < 50; depth++, fiber = fiber.return) {
        const props = fiber.memoizedProps || fiber.pendingProps;
        const pool =
          (Array.isArray(props?.userInput?.options) && props.userInput.options.length === targetOrder.length ? props.userInput.options : null) ||
          (Array.isArray(props?.options?.correct) && props.options.correct.length === targetOrder.length ? props.options.correct : null) ||
          (Array.isArray(props?.correct) && props.correct.length === targetOrder.length ? props.correct : null);
        if (pool) {
          const mapped = mapTargetToPool(pool);
          if (mapped) {
            if (typeof props.handleUserInput === 'function') {
              try {
                props.handleUserInput({ options: mapped, changed: true });
                await sleep(turbo ? 40 : 140);
                if (isModernApplied()) {
                  return { ok: true, method: 'sorterUserInput', options: mapped, verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
                }
              } catch (_) {}
            }
            if (typeof props.onChange === 'function') {
              try {
                props.onChange({ options: mapped, changed: true });
                await sleep(turbo ? 40 : 140);
                if (isModernApplied()) {
                  return { ok: true, method: 'sorterFiber', options: mapped, verified: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
                }
              } catch (_) {}
            }
          }
        }
      }
    }

    // Layer 2A: Modern Wonder Blocks (<ol> [data-blank="true"] + Choices <ul> + button[aria-haspopup="menu"])
    if (modernSlotOl) {
      const dispatchHtml5Drop = (src, dst) => {
        try {
          const dt = typeof DataTransfer !== 'undefined' ? new DataTransfer() : undefined;
          src.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
          dst.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
          dst.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt }));
          dst.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
          src.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
        } catch (_) {}
      };
      let usedMenu = false;
      for (let slot = 0; slot < targetOrder.length; slot++) {
        const slotItems = getModernSlotItems();
        if (slot >= slotItems.length) break;
        const want = targetOrder[slot];
        if (!isBlankSlotEl(slotItems[slot]) && cardMatchesWant(slotItems[slot], want)) continue;

        const choiceCards = Array.from(sorterChoicesList.querySelectorAll('li, [role="listitem"]')).filter((el) => isVisible(el));
        const misplacedSlotCards = slotItems.filter((_, i) => i > slot && !isBlankSlotEl(slotItems[i]));
        const cardEl = [...choiceCards, ...misplacedSlotCards].find((el) => cardMatchesWant(el, want));
        if (!cardEl) continue;

        const cardBtn = cardEl.matches?.('button[aria-haspopup="menu"]') ? cardEl : cardEl.querySelector?.('button[aria-haspopup="menu"]');
        let placedThisSlot = false;
        if (cardBtn) {
          try {
            cardBtn.scrollIntoView?.({ block: 'center', behavior: 'instant' });
            cardBtn.focus?.();
            cardBtn.click();
            await sleep(turbo ? 45 : 100);
            const ctrlId = cardBtn.getAttribute('aria-controls');
            const menuEl =
              (ctrlId && document.getElementById(ctrlId)) ||
              Array.from(document.querySelectorAll('[role="menu"], [role="listbox"]')).find((m) => isVisible(m));
            if (menuEl && isVisible(menuEl)) {
              const menuItems = Array.from(
                menuEl.querySelectorAll('[role="menuitem"], [role="menuitemradio"], [role="option"], li button, button')
              ).filter((m) => isVisible(m) && (m.innerText || m.textContent || m.getAttribute('aria-label') || '').trim().length > 0);
              const pos = slot + 1;
              const reSlotNum = new RegExp(`(?:blank|slot|ô|vị trí|thứ tự|position|place|move to|chuyển|đặt)[^0-9]*\\b${pos}\\b|^\\s*${pos}(?:\\s|$|\\.)`, 'i');
              const targetMenuItem =
                menuItems.find((mi) => reSlotNum.test((mi.innerText || mi.textContent || mi.getAttribute('aria-label') || '').trim())) ||
                (slot === 0 ? menuItems.find((mi) => /\b(top|first)\b|trên cùng|đầu tiên/i.test((mi.innerText || mi.textContent || '').trim())) : null) ||
                (menuItems.length === targetOrder.length ? menuItems[slot] : null);
              if (targetMenuItem) {
                targetMenuItem.click();
                usedMenu = true;
                await sleep(turbo ? 45 : 110);
                const freshSlot = getModernSlotItems()[slot];
                placedThisSlot = Boolean(freshSlot && !isBlankSlotEl(freshSlot) && cardMatchesWant(freshSlot, want));
              }
              if (!placedThisSlot && isVisible(menuEl)) {
                cardBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                await sleep(30);
              }
            }
          } catch (_) {}
        }

        if (!placedThisSlot) {
          const freshSlots = getModernSlotItems();
          const dstEl = freshSlots[slot]?.querySelector?.('[data-blank]') || freshSlots[slot];
          const dragSrc = cardBtn || cardEl;
          if (dragSrc && dstEl) {
            try { dstEl.scrollIntoView?.({ block: 'center', behavior: 'instant' }); } catch (_) {}
            const sr = dragSrc.getBoundingClientRect();
            const dr = dstEl.getBoundingClientRect();
            await dispatchPointerDrag(
              dragSrc,
              sr.left + sr.width / 2,
              sr.top + sr.height / 2,
              dr.left + dr.width / 2,
              dr.top + dr.height / 2,
              { steps: turbo ? 5 : 8, turbo }
            );
            await sleep(turbo ? 40 : 100);
            let checkSlot = getModernSlotItems()[slot];
            if (!checkSlot || isBlankSlotEl(checkSlot)) {
              dispatchHtml5Drop(dragSrc, dstEl);
              await sleep(turbo ? 40 : 100);
            }
          }
        }
      }
      const finalSlots = getModernSlotItems();
      const placedCount = finalSlots.filter((sl) => !isBlankSlotEl(sl)).length;
      if (placedCount === 0) {
        return { ok: false, verified: false, reason: 'sorter_modern_not_applied', checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
      return {
        ok: true,
        verified: isModernApplied(),
        method: usedMenu ? 'sorterMenu' : 'sorterModernDrag',
        placedCount,
        checkEnabled: isButtonEnabled(findCheckAnswerButton())
      };
    }

    // Layer 2B: Classic single-list DOM pointer drag reorder (scope to `Choices` list and skip empty drop-slots!)
    const getItems = () => {
      const raw = Array.from(sorterChoicesList.querySelectorAll('li, [role="listitem"], .perseus-sortable-draggable')).filter((el) => isVisible(el));
      const nonEmpty = raw.filter((el) => Boolean(el.querySelector?.('button, img[src], img[alt]')) || (el.innerText || el.textContent || '').trim().length > 0);
      return nonEmpty.length >= 2 ? nonEmpty : raw;
    };
    for (let slot = 0; slot < targetOrder.length; slot++) {
      const items = getItems();
      if (slot >= items.length) break;
      const want = String(targetOrder[slot] || '');
      const curIdx = items.findIndex((el, i) => i >= slot && cardMatchesWant(el, want));
      if (curIdx > slot) {
        const srcRect = items[curIdx].getBoundingClientRect();
        const dstRect = items[slot].getBoundingClientRect();
        await dispatchPointerDrag(
          items[curIdx],
          srcRect.left + srcRect.width / 2,
          srcRect.top + srcRect.height / 2,
          dstRect.left + dstRect.width / 2,
          dstRect.top + dstRect.height / 2,
          { steps: turbo ? 5 : 8, turbo }
        );
      }
    }
    return { ok: true, method: 'sorterDomDrag', checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  /**
   * Fills a Perseus `matcher` widget (e.g. Grade 10 `understanding-scalar-multiplication`):
   * Layer 1: React Fiber `handleUserInput({ left, right })` / `onChange({ left, right })`
   * Layer 2: Live DOM right-column drag reorder
   */
  async function fillMatcherWidget({ rightOrder = [], leftOrder = null, turbo = false } = {}) {
    if (!Array.isArray(rightOrder) || rightOrder.length === 0) {
      return { ok: false, reason: 'matcher_empty_order' };
    }
    const root = findQuestionRoot();
    const matchEl =
      Array.from(root.querySelectorAll('.perseus-widget-matcher, [class*="perseus-widget-matcher"]')).find(
        (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
      ) || root;

    const mapPool = (pool, wants) => {
      if (!Array.isArray(pool) || pool.length !== wants.length) return null;
      const used = new Set();
      const out = [];
      for (const w of wants) {
        const wStr = String(w || '').toLowerCase();
        const wHash = (wStr.match(/([a-f0-9]{40})/) || [])[1] || '';
        let hit = -1;
        if (wHash) hit = pool.findIndex((p, i) => !used.has(i) && String(p).toLowerCase().includes(wHash));
        if (hit === -1) hit = pool.findIndex((p, i) => !used.has(i) && String(p).toLowerCase().includes(wStr));
        if (hit === -1) return null;
        used.add(hit);
        out.push(pool[hit]);
      }
      return out;
    };

    // Layer 1: React Fiber (try multiple seeds + up to 50 ancestors)
    const fiberSeeds = [
      matchEl.querySelector?.('li, [role="listitem"]'),
      matchEl.querySelector?.('ul, [role="list"]'),
      matchEl.closest?.('.perseus-widget-container'),
      matchEl
    ].filter(Boolean);
    for (const seed of fiberSeeds) {
      let fiber = getReactFiber(seed);
      for (let depth = 0; fiber && depth < 50; depth++, fiber = fiber.return) {
        const props = fiber.memoizedProps || fiber.pendingProps;
        const rPool =
          (Array.isArray(props?.userInput?.right) && props.userInput.right.length === rightOrder.length ? props.userInput.right : null) ||
          (Array.isArray(props?.options?.right) && props.options.right.length === rightOrder.length ? props.options.right : null) ||
          (Array.isArray(props?.right) && props.right.length === rightOrder.length ? props.right : null);
        const lPool =
          (Array.isArray(props?.userInput?.left) && props.userInput.left.length ? props.userInput.left : null) ||
          (Array.isArray(props?.options?.left) && props.options.left.length ? props.options.left : null) ||
          (Array.isArray(props?.left) && props.left.length ? props.left : null) ||
          [];
        if (rPool) {
          const mappedRight = mapPool(rPool, rightOrder);
          const mappedLeft = Array.isArray(leftOrder) ? (mapPool(lPool, leftOrder) || lPool) : lPool;
          if (mappedRight) {
            if (typeof props.handleUserInput === 'function') {
              try {
                props.handleUserInput({ left: [...mappedLeft], right: mappedRight });
                await sleep(turbo ? 35 : 130);
                return { ok: true, method: 'matcherUserInput', right: mappedRight, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
              } catch (_) {}
            }
            if (typeof props.onChange === 'function') {
              try {
                props.onChange({ left: [...mappedLeft], right: mappedRight });
                await sleep(turbo ? 35 : 130);
                return { ok: true, method: 'matcherFiber', right: mappedRight, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
              } catch (_) {}
            }
          }
        }
      }
    }

    // Layer 2: DOM drag reorder on right column
    const cols = Array.from(matchEl.querySelectorAll('ul, [role="list"]')).filter((el) => isVisible(el));
    const rightCol = cols[1] || cols[0];
    if (rightCol) {
      for (let slot = 0; slot < rightOrder.length; slot++) {
        const items = Array.from(rightCol.querySelectorAll('li, [role="listitem"]')).filter((el) => isVisible(el));
        if (slot >= items.length) break;
        const want = String(rightOrder[slot] || '').toLowerCase();
        const wHash = (want.match(/([a-f0-9]{40})/) || [])[1] || '';
        const curIdx = items.findIndex((el, i) => {
          if (i < slot) return false;
          const meta = extractDomCardMeta(el);
          if (wHash && meta.hash && meta.hash.toLowerCase() === wHash) return true;
          const imgSrc = (el.querySelector?.('img')?.getAttribute('src') || el.querySelector?.('img')?.getAttribute('data-src') || '').toLowerCase();
          if (wHash && imgSrc.includes(wHash)) return true;
          return `${meta.text} ${meta.alt}`.toLowerCase().includes(want);
        });
        if (curIdx > slot) {
          const sr = items[curIdx].getBoundingClientRect();
          const dr = items[slot].getBoundingClientRect();
          await dispatchPointerDrag(items[curIdx], sr.left + sr.width / 2, sr.top + sr.height / 2, dr.left + dr.width / 2, dr.top + dr.height / 2, { steps: turbo ? 5 : 8, turbo });
        }
      }
    }
    return { ok: true, method: 'matcherDomDrag', checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  function extractHintBlockCleanText(block) {
    if (!block) return '';
    // Read `.perseus-renderer` inside `.perseus-hint-renderer` so `<span class="perseus-hint-label">1 / 3</span>` is NEVER included!
    // Replace KaTeX / MathJax subtrees with clean inline `$LaTeX$` so exported Notes never have vertical single-char KaTeX garbage!
    const inner = block.querySelector?.('.perseus-renderer') || block;
    try {
      if (typeof inner.cloneNode === 'function') {
        const clone = inner.cloneNode(true);
        for (const lbl of Array.from(clone.querySelectorAll('.perseus-hint-label, .katex-mathml'))) {
          lbl.remove();
        }
        const mathNodes = Array.from(clone.querySelectorAll('.mathjax-wrapper, .katex, mjx-container'));
        for (const sp of mathNodes) {
          if (!sp.isConnected) continue;
          if (sp.tagName?.toLowerCase() === 'mjx-container' && sp.closest?.('.mathjax-wrapper')) continue;
          const tex = extractSingleMathSpanLatex(sp);
          if (tex && !isStepCounterString(tex)) {
            sp.replaceWith(document.createTextNode(` $${tex}$ `));
          }
        }
        const clean = (clone.innerText || clone.textContent || '')
          .replace(/\u200d|\u00a0/g, ' ')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .replace(/[ \t]{2,}/g, ' ')
          .trim();
        return stripHintStepLabels(clean);
      }
    } catch (_) {}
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
        for (const sub of [
          obj,
          obj.progress,
          obj.userProgress,
          obj.videoProgress,
          obj.articleProgress,
          obj.userArticleProgress,
          obj.item,
          obj.contentItem,
          obj.content,
          obj.node,
          obj.lessonItem
        ]) {
          if (!sub || typeof sub !== 'object') continue;
          const st = String(sub.completionStatus || sub.status || sub.progressStatus || '').toUpperCase();
          const pctNum = typeof sub.percentComplete === 'number'
            ? (sub.percentComplete <= 1 ? sub.percentComplete * 100 : sub.percentComplete)
            : (typeof sub.pct === 'number' ? sub.pct : null);
          if (
            sub.completed === true ||
            sub.isCompleted === true ||
            sub.complete === true ||
            st === 'COMPLETE' ||
            st === 'COMPLETED' ||
            (pctNum !== null && pctNum >= 100)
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
        ...Array.from(a.querySelectorAll('[aria-label], svg title, title, img[alt], [data-testid], span, div')).slice(0, 36).map(
          (n) =>
            `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.getAttribute?.('data-testid') || ''} ${
              String(n.tagName || '').toLowerCase() === 'title' ? (n.textContent || '') : ''
            }`
        )
      ].join(' ').replace(/\s+/g, ' ').trim();
      const low = labelBag.toLowerCase();

      // Parse explicit percentage (e.g. "Thành thạo • 100%", "Quen thuộc • 80%", "50%")
      const pctMatch = low.match(/(\d{1,3})\s*%/);
      const explicitPct = pctMatch ? Number(pctMatch[1]) : null;

      let statusStr = '';
      let domDone = false;
      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|chưa đọc|not completed|not started|incomplete|unstarted/i.test(low);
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
      } else if (
        (/(?:đã hoàn thành|đã xem|đã đọc|\bcompleted\b|checkmark)/i.test(low) || (explicitPct !== null && explicitPct >= 100)) &&
        !hasNeg
      ) {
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
   * Fast live check whether the current `/a/<slug>` review article is ALREADY 100% completed on KAV
   * (via GraphQL map, Apollo cache, sidebar checkmark/aria-label/SVG title, or React Fiber props).
   */
  function checkArticleCompletedOnKav(slug) {
    try { scanApolloCacheProgress(); } catch (_) {}
    const sb = readSidebarAndPageProgress();
    const artGql = (slug && kavArticleProgressMap.get(slug)) || { pingCount: 0, completed: false };
    const itemProg = (slug && kavItemProgressMap.get(slug)) || null;
    const liveProg = (slug && sb.sidebarLiveBySlug?.[slug]) || null;

    let completed = false;
    let source = '';

    if (artGql.completed) {
      completed = true;
      source = 'graphql-article';
    } else if (itemProg && (itemProg.completed || Number(itemProg.pct) >= 100)) {
      completed = true;
      source = itemProg.source || 'item-progress-map';
    } else if (liveProg && (liveProg.completed || Number(liveProg.pct) >= 100)) {
      completed = true;
      source = liveProg.source || 'sidebar-live';
    }

    if (!completed && slug) {
      const anchors = Array.from(document.querySelectorAll(`a[href*="/a/${slug}"]`)).filter(
        (a) => !a.closest('#kav-auto-overlay')
      );
      for (const a of anchors) {
        const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
        if (rawTxt.includes('nội dung kế tiếp')) continue;

        const labelBag = [
          a.getAttribute('aria-label') || '',
          ...Array.from(a.querySelectorAll('[aria-label], svg title, title, img[alt], [data-testid], span')).slice(0, 40).map(
            (n) =>
              `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.getAttribute?.('data-testid') || ''} ${
                String(n.tagName || '').toLowerCase() === 'title' ? (n.textContent || '') : ''
              }`
          )
        ]
          .join(' ')
          .toLowerCase();

        const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa đọc|đang tiến hành|not completed|not started|in progress|incomplete|unstarted/i.test(labelBag);
        const hasPos = /(?:đã hoàn thành|đã đọc|100%|\bcompleted\b|\bcomplete\b|checkmark)/i.test(labelBag);
        if (hasPos && !hasNeg) {
          completed = true;
          source = 'sidebar-article-dom';
          break;
        }
        if (checkFiberCompletionStatus(a, 16)) {
          completed = true;
          source = 'sidebar-article-fiber';
          break;
        }
      }
    }

    if (!completed && slug) {
      const artArea = document.querySelector(
        '[data-testid="article-renderer-scroll-container"], [data-testid="article-renderer"], main h1'
      );
      if (artArea && checkFiberCompletionStatus(artArea, 22)) {
        completed = true;
        source = 'article-fiber';
      }
    }

    if (completed && slug) {
      upsertKavItemProgress(slug, {
        kind: 'a',
        completed: true,
        pct: 100,
        status: 'COMPLETE',
        label: 'Đã đọc 100%',
        source: source || 'sidebar-article-dom'
      });
      sb.progressBySlug[slug] = kavItemProgressMap.get(slug);
    }

    return {
      completed,
      source,
      gqlPings: artGql.pingCount || 0,
      progressBySlug: sb.progressBySlug
    };
  }

  /**
   * KAV-Verified Review Article Auto-Scroll Engine (`/a/`):
   * - If KAV ALREADY reports this review article as 100% completed, returns IMMEDIATELY with 0 scrolling!
   * - Otherwise scrolls the ACTUAL Khan Academy inner scroll container (`div[data-testid="article-renderer-scroll-container"]`),
   *   NOT `window`, so KAV fires `POST /api/internal/graphql/updateUserArticleProgress` & `bigbingo/mark_conversions`!
   */
  async function articleControl({ stepFraction = 0.2, scrollToBottom = false, fastSkipIfDone = true, turbo = false } = {}) {
    const slug = getCurrentArticleSlug();
    const isLoggedIn = detectKavLoggedIn();

    // Instant pre-scroll check: if KAV already marks this review article 100%, skip scrolling & fast-next!
    if (fastSkipIfDone !== false && slug) {
      const preCheck = checkArticleCompletedOnKav(slug);
      if (preCheck.completed) {
        emitBridgeLog('ART', `⚡ Ôn tập [${slug}] đã 100% trên KAV (${preCheck.source}) — bỏ qua lướt, next nhanh!`);
        return {
          ok: true,
          hasArticle: true,
          slug,
          isLoggedIn,
          scrollTop: 0,
          maxScroll: 0,
          scrollPct: 100,
          atBottom: true,
          gqlPings: preCheck.gqlPings,
          sidebarCompleted: true,
          kavCompleted: true,
          alreadyCompletedOnKav: true,
          completionSource: preCheck.source,
          progressBySlug: preCheck.progressBySlug
        };
      }
    }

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

    const effStep = turbo ? Math.max(stepFraction, 0.48) : stepFraction;
    let nextTop = curTop;
    if (scrollToBottom) {
      nextTop = maxScroll;
    } else if (maxScroll > 10) {
      const stepPx = Math.max(220, Math.round(maxScroll * Math.max(0.1, Math.min(0.6, effStep))));
      nextTop = Math.min(maxScroll, curTop + stepPx);
    }

    try {
      if (isDocScroller) {
        window.scrollTo({ top: nextTop, behavior: turbo ? 'auto' : 'smooth' });
      } else {
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ top: nextTop, behavior: turbo ? 'auto' : 'smooth' });
        } else {
          container.scrollTop = nextTop;
        }
        // Dispatch scroll + wheel events so KA's reading observer immediately registers the scroll progress
        container.dispatchEvent(new Event('scroll', { bubbles: true }));
        container.dispatchEvent(new WheelEvent('wheel', { deltaY: 280, bubbles: true, cancelable: true }));
      }
    } catch (_) {}

    await sleep(turbo ? 80 : 320);
    const afterTop = isDocScroller ? window.scrollY : container.scrollTop;
    const scrollPct = maxScroll <= 10 ? 100 : Math.min(100, Math.round((afterTop / maxScroll) * 100));
    const atBottom = maxScroll <= 10 || afterTop >= maxScroll - 24 || scrollPct >= 97;

    // Check sidebar, Fiber & GraphQL completion immediately after scroll
    const postCheck = checkArticleCompletedOnKav(slug);
    const sidebarCompleted = Boolean(postCheck.completed);
    const kavCompleted = Boolean(postCheck.completed || (!isLoggedIn && atBottom));

    return {
      ok: true,
      hasArticle: true,
      slug,
      isLoggedIn,
      scrollTop: Math.round(afterTop),
      maxScroll: Math.round(maxScroll),
      scrollPct,
      atBottom,
      gqlPings: postCheck.gqlPings || 0,
      sidebarCompleted,
      kavCompleted,
      alreadyCompletedOnKav: false,
      completionSource: postCheck.source || '',
      progressBySlug: postCheck.progressBySlug
    };
  }

  /**
   * Captures ALL visible Graphie/content <img> & inline <svg> inside question root (both stem AND choices A/B/C/D!)
   * composited vertically onto a clean labeled high-resolution PNG for multimodal Gemini Vision API (v9.3).
   */
  async function captureQuestionImage() {
    try {
      const root = findQuestionRoot();
      const radioButtons = findQuestionRadioButtons(root);
      const choiceContainers = radioButtons.map(
        (btn) => btn.closest('li, [role="listitem"], .perseus-radio-option, label') || btn.parentElement || btn
      );

      const getChoiceLabel = (el) => {
        for (let i = 0; i < choiceContainers.length; i++) {
          if (choiceContainers[i] && choiceContainers[i].contains(el)) {
            return `Đáp án ${String.fromCharCode(65 + i)}`;
          }
        }
        return '';
      };

      const imgs = Array.from(root.querySelectorAll('img')).filter((el) => {
        if (!isVisible(el) || isInsideHintArea(el) || el.closest('#kav-auto-overlay')) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 55 && r.height >= 40 && Boolean(el.src);
      });

      const loadImage = (src) =>
        new Promise((res, rej) => {
          const tmp = new Image();
          tmp.crossOrigin = 'anonymous';
          tmp.onload = () => res(tmp);
          tmp.onerror = async () => {
            try {
              const resp = await fetch(src, { mode: 'cors' });
              if (!resp.ok) return rej(new Error('HTTP ' + resp.status));
              const blob = await resp.blob();
              const objUrl = URL.createObjectURL(blob);
              const tmp2 = new Image();
              tmp2.onload = () => { try { URL.revokeObjectURL(objUrl); } catch (_) {} res(tmp2); };
              tmp2.onerror = (e) => { try { URL.revokeObjectURL(objUrl); } catch (_) {} rej(e); };
              tmp2.src = objUrl;
            } catch (e) {
              rej(e);
            }
          };
          tmp.src = src;
        });

      const items = [];
      let stemIdx = 0;
      for (const img of imgs.slice(0, 6)) {
        const choiceLbl = getChoiceLabel(img);
        const label = choiceLbl || `Đồ thị đề bài${imgs.length > 1 ? ` #${++stemIdx}` : ''}`;
        try {
          const loaded = await loadImage(img.src);
          items.push({
            label,
            alt: img.alt || '',
            img: loaded,
            natW: loaded.naturalWidth || img.width || 360,
            natH: loaded.naturalHeight || img.height || 300
          });
        } catch (_) {}
      }

      // Fallback: rasterize inline Mafs/Graphie <svg> if no <img> was found
      if (items.length === 0) {
        const svgs = Array.from(root.querySelectorAll('.mafs-graph svg, .graphie svg, svg')).filter((el) => {
          if (!isVisible(el) || isInsideHintArea(el) || el.closest('#kav-auto-overlay')) return false;
          const r = el.getBoundingClientRect();
          return r.width >= 100 && r.height >= 80 && el.querySelectorAll('path, circle, line, ellipse').length >= 2;
        });
        for (const svgEl of svgs.slice(0, 3)) {
          try {
            const xml = new XMLSerializer().serializeToString(svgEl);
            const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
            const loaded = await loadImage(url);
            const r = svgEl.getBoundingClientRect();
            items.push({
              label: `Đồ thị SVG${svgs.length > 1 ? ` #${items.length + 1}` : ''}`,
              alt: svgEl.getAttribute('aria-label') || '',
              img: loaded,
              natW: Math.round(r.width) || 360,
              natH: Math.round(r.height) || 300
            });
          } catch (_) {}
        }
      }

      if (items.length > 0) {
        const targetW = items.length === 1 ? Math.min(760, Math.max(240, items[0].natW)) : 680;
        const headerH = items.length === 1 ? 0 : 28;
        const pad = 12;
        const scaled = items.map((it) => {
          const drawW = Math.min(targetW - pad * 2, Math.max(200, it.natW));
          const drawH = Math.min(420, Math.max(90, Math.round((drawW * it.natH) / Math.max(1, it.natW))));
          return { ...it, drawW, drawH };
        });
        const totalH = Math.min(
          1650,
          scaled.reduce((acc, s) => acc + headerH + s.drawH + pad * 2, 0)
        );
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = totalH;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, totalH);

        let curY = pad;
        for (const s of scaled) {
          if (curY + headerH + s.drawH > totalH) break;
          if (headerH > 0) {
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 16px sans-serif';
            ctx.fillText(`[${s.label}]`, pad, curY + 18);
            curY += headerH;
          }
          const xOff = Math.round((targetW - s.drawW) / 2);
          ctx.drawImage(s.img, xOff, curY, s.drawW, s.drawH);
          curY += s.drawH + pad * 2;
        }
        const dataUrl = canvas.toDataURL('image/png');
        return {
          ok: true,
          mimeType: 'image/png',
          base64: dataUrl.split(',')[1],
          imageCount: scaled.length,
          labels: scaled.map((s) => s.label),
          alt: scaled.map((s) => s.alt).filter(Boolean).join(' | ')
        };
      }

      if (imgs[0]) {
        return { ok: false, imageUrl: imgs[0].src, alt: imgs[0].alt || '' };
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
        result = await inspectQuestionAsync();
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
      } else if (action === 'fill_orderer') {
        result = await fillOrdererWidget(payload || {});
      } else if (action === 'fill_grapher') {
        result = await fillGrapherWidget(payload || {});
      } else if (action === 'fill_label_image') {
        result = await fillLabelImageWidget(payload || {});
      } else if (action === 'fill_categorizer') {
        result = await fillCategorizerWidget(payload || {});
      } else if (action === 'fill_sorter') {
        result = await fillSorterWidget(payload || {});
      } else if (action === 'fill_matcher') {
        result = await fillMatcherWidget(payload || {});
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
    decodeMathQuillDom,
    isMathQuillOutputValid,
    inspectQuestion,
    inspectQuestionAsync,
    fillAnswer,
    fillMultiWidgets,
    typeViaPerseusMathKeypad,
    fillOrdererWidget,
    fillGrapherWidget,
    fillLabelImageWidget,
    fillCategorizerWidget,
    fillSorterWidget,
    fillMatcherWidget,
    selectRadioChoice,
    selectMultipleRadios,
    extractHintConclusion,
    selectDropdownOption,
    ensureSidebarOpen,
    scanAllCompletedVideoSlugs,
    readSidebarAndPageProgress,
    checkArticleCompletedOnKav,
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
