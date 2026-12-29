// ============================================================================
//  HSG·OJ — Interactive Visual Skill Tree & Chapter Journey Map (#/map)
//  - Mode 1: Interactive 19-Node Algorithm Skill Tree DAG (pan, zoom, Bezier
//            prerequisite paths, hover lineage lighting, radial mastery rings,
//            recommended next-node beacon, rich problem inspector drawer)
//  - Mode 2: Scenic 12-Chapter Winding Roadmap Trail (CH01 -> CH12 milestones)
//  - 100% synced with Unified Problem Catalog, Student AC Progress & Bookmarks
// ============================================================================

import { SKILL_TOPICS, SKILL_TOPICS_MAP } from './topics-catalog.js?v=20261230a';

const MAP_WIDTH = 1220;
const MAP_HEIGHT = 1255;
const NODE_W = 212;
const NODE_H = 112;

const mapUiState = {
  mode: 'tree',          // 'tree' | 'chapters'
  selectedTopicId: null,
  drawerFilter: 'ALL',   // 'ALL' | 'TODO' | 'AC'
  zoom: 0.92,
  panX: 0,
  panY: 0,
  initializedFit: false,
};

function computeTopicProgressMap(catalog, isSolvedFn) {
  const stats = new Map();
  for (const t of SKILL_TOPICS) {
    const list = catalog?.problemsByTopic?.get(t.id) || [];
    let ac = 0;
    for (const p of list) {
      if (isSolvedFn(p.code)) ac++;
    }
    const total = list.length;
    const pct = total > 0 ? Math.round((ac / total) * 100) : 0;
    const mastered = t.ready && total > 0 && pct >= 75;
    const started = t.ready && ac > 0;
    stats.set(t.id, {
      topic: t,
      problems: list,
      ac,
      total,
      pct,
      mastered,
      started,
    });
  }

  // Determine unlocked & recommended next node(s)
  let recommendedId = null;
  for (const t of SKILL_TOPICS) {
    const st = stats.get(t.id);
    if (!t.ready) {
      st.status = 'upcoming';
      continue;
    }
    const prereqs = t.prereqs || [];
    const prereqsMet = prereqs.length === 0 || prereqs.some(pid => {
      const ps = stats.get(pid);
      return ps && (ps.pct >= 20 || ps.ac >= 3);
    });
    st.prereqsMet = prereqsMet;
    if (st.mastered) {
      st.status = 'mastered';
    } else if (st.started) {
      st.status = 'active';
      if (!recommendedId) recommendedId = t.id;
    } else if (prereqsMet) {
      st.status = 'ready';
      if (!recommendedId) recommendedId = t.id;
    } else {
      st.status = 'locked_soft'; // still clickable & solvable, just visually deeper tier
    }
  }
  if (!recommendedId) recommendedId = 'cpp_basics';
  const recSlot = stats.get(recommendedId);
  if (recSlot) recSlot.isRecommended = true;

  return { stats, recommendedId };
}

function getLineageSets(topicId) {
  const ancestors = new Set();
  const descendants = new Set();
  if (!topicId || !SKILL_TOPICS_MAP.has(topicId)) return { ancestors, descendants };

  // Walk up prereqs
  const upStack = [topicId];
  while (upStack.length) {
    const cur = upStack.pop();
    const node = SKILL_TOPICS_MAP.get(cur);
    for (const pre of (node?.prereqs || [])) {
      if (!ancestors.has(pre)) {
        ancestors.add(pre);
        upStack.push(pre);
      }
    }
  }

  // Walk down children
  const downStack = [topicId];
  while (downStack.length) {
    const cur = downStack.pop();
    for (const t of SKILL_TOPICS) {
      if ((t.prereqs || []).includes(cur) && !descendants.has(t.id)) {
        descendants.add(t.id);
        downStack.push(t.id);
      }
    }
  }
  return { ancestors, descendants };
}

function buildEdgePath(fromTopic, toTopic) {
  const x1 = fromTopic.pos.x + NODE_W / 2;
  const y1 = fromTopic.pos.y + NODE_H - 4;
  const x2 = toTopic.pos.x + NODE_W / 2;
  const y2 = toTopic.pos.y + 4;
  const dy = Math.max(44, (y2 - y1) * 0.52);
  return `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
}

export function renderSkillMapPage(root, ctx, routeParam = '') {
  const esc = ctx.escapeHtml;
  const catalog = ctx.getProblemCatalog();
  const { stats, recommendedId } = computeTopicProgressMap(catalog, ctx.isProblemSolved);

  if (routeParam && SKILL_TOPICS_MAP.has(routeParam)) {
    mapUiState.selectedTopicId = routeParam;
    mapUiState.mode = 'tree';
  } else if (routeParam === 'chapters') {
    mapUiState.mode = 'chapters';
  } else if (!mapUiState.selectedTopicId || !SKILL_TOPICS_MAP.has(mapUiState.selectedTopicId)) {
    mapUiState.selectedTopicId = recommendedId;
  }

  // Compute global stats
  const totalProbs = catalog.allProblems.length;
  let totalSolved = 0;
  for (const p of catalog.allProblems) if (ctx.isProblemSolved(p.code)) totalSolved++;
  const liveTopics = SKILL_TOPICS.filter(t => t.ready);
  const masteredTopicsCount = liveTopics.filter(t => stats.get(t.id)?.mastered).length;
  const activeTopicsCount = liveTopics.filter(t => stats.get(t.id)?.started).length;
  const overallPct = totalProbs ? Math.round((totalSolved / totalProbs) * 100) : 0;

  root.innerHTML = `
    <div class="container-wide sm-page">
      <div class="sm-hero">
        <div class="sm-hero-left">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <h1 class="sm-hero-title">🗺 Bản Đồ Cây Kỹ Năng HSG Tin Học</h1>
            <span class="sm-hero-pill">${totalSolved} / ${totalProbs} bài AC (${overallPct}%)</span>
            <span class="sm-hero-pill">🌟 ${masteredTopicsCount}/${liveTopics.length} nhánh thành thạo</span>
            <span class="sm-hero-pill">🔥 ${activeTopicsCount} nhánh đang luyện</span>
          </div>
          <p class="sm-hero-sub">
            Lộ trình trực quan từ <strong>Nhập môn C++17 (800)</strong> tới <strong>5 Đề Thi HSG Tỉnh &amp; Đỉnh cao VOI (2150)</strong>.
            Bấm vào bất kỳ nút kỹ năng nào để xem chuỗi kiến thức tiên quyết, tiến độ AC và chọn bài luyện ngay!
          </p>
        </div>
        <div class="sm-hero-actions">
          <div class="sm-mode-switch" role="tablist">
            <button type="button" class="sm-mode-btn ${mapUiState.mode === 'tree' ? 'active' : ''}" data-sm-mode="tree">🌳 Cây Kỹ Năng (19 nhánh)</button>
            <button type="button" class="sm-mode-btn ${mapUiState.mode === 'chapters' ? 'active' : ''}" data-sm-mode="chapters">🧭 Hành trình 12 Chương</button>
          </div>
          <a href="#/problems" class="btn btn-sm" style="background:rgba(255,255,255,0.18);color:#fff;border-color:rgba(255,255,255,0.36);">📋 Kho bài &amp; Dạng bài →</a>
        </div>
      </div>

      <div id="smBodyHost"></div>
    </div>`;

  root.querySelectorAll('[data-sm-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      mapUiState.mode = btn.dataset.smMode;
      renderSkillMapPage(root, ctx, '');
    });
  });

  const bodyHost = root.querySelector('#smBodyHost');
  if (mapUiState.mode === 'tree') {
    renderInteractiveSkillTree(bodyHost, ctx, catalog, stats, recommendedId);
  } else {
    renderChapterJourneyMap(bodyHost, ctx);
  }
}

// ============================================================================
//  MODE 1: INTERACTIVE PAN/ZOOM SKILL TREE DAG + SIDE INSPECTOR DRAWER
// ============================================================================
function renderInteractiveSkillTree(host, ctx, catalog, stats, recommendedId) {
  const esc = ctx.escapeHtml;

  const tierBands = [
    { tier: 1, label: 'TẦNG 1 · KHỞI NGUYÊN C++17 (800–1150)', y: 42, h: 170 },
    { tier: 2, label: 'TẦNG 2 · NỀN TẢNG DỮ LIỆU & SỐ HỌC (900–1500)', y: 212, h: 178 },
    { tier: 3, label: 'TẦNG 3 · KỸ THUẬT TIỀN XỬ LÝ & TƯ DUY (1150–1700)', y: 390, h: 185 },
    { tier: 4, label: 'TẦNG 4 · CẤU TRÚC DỮ LIỆU & TỐI ƯU CẤP TỈNH (1250–1800)', y: 575, h: 188 },
    { tier: 5, label: 'TẦNG 5 · QUY HOẠCH ĐỘNG — LINH HỒN HSG (1350–1950)', y: 763, h: 185 },
    { tier: 6, label: 'TẦNG 6 · THỰC CHIẾN 5 ĐỀ TỈNH & CHUYÊN SÂU (1500–2000)', y: 948, h: 168 },
    { tier: 7, label: 'TẦNG 7 · ĐỈNH CAO QUỐC GIA (1650–2150)', y: 1116, h: 130 },
  ];

  // Build SVG Bezier edges
  const edgesSvg = [];
  for (const t of SKILL_TOPICS) {
    const toSt = stats.get(t.id);
    for (const preId of (t.prereqs || [])) {
      const fromT = SKILL_TOPICS_MAP.get(preId);
      const fromSt = stats.get(preId);
      if (!fromT) continue;
      const d = buildEdgePath(fromT, t);
      const isLit = fromSt?.mastered || (fromSt?.started && toSt?.started);
      const isUpcoming = !t.ready;
      const edgeCls = `sm-edge${isLit ? ' edge-lit' : ''}${isUpcoming ? ' edge-upcoming' : ''}`;
      edgesSvg.push(`
        <path class="${edgeCls}" data-from="${preId}" data-to="${t.id}" d="${d}"
              style="--edge-color:${fromT.color};" />`);
    }
  }

  // Build interactive HTML skill nodes
  const R = 21;
  const CIRC = (2 * Math.PI * R).toFixed(2);
  const nodesHtml = SKILL_TOPICS.map(t => {
    const st = stats.get(t.id);
    const dashOffset = (CIRC * (1 - (st.pct / 100))).toFixed(2);
    const isSel = mapUiState.selectedTopicId === t.id;
    const isChecked = ctx.isTopicTheoryChecked(t.id);
    const statusBadge = !t.ready
      ? '<span class="sm-node-pill pill-upcoming">⏳ Đợt 2</span>'
      : st.mastered
        ? '<span class="sm-node-pill pill-master">🌟 Thành thạo</span>'
        : st.isRecommended
          ? '<span class="sm-node-pill pill-rec">🎯 Tiếp theo</span>'
          : st.started
            ? `<span class="sm-node-pill pill-active">🔥 ${st.pct}%</span>`
            : (isChecked ? '<span class="sm-node-pill pill-theory">✓ Đã học LT</span>' : `<span class="sm-node-pill pill-idle">${t.eloRange.split('–')[0].trim()}+</span>`);

    return `
      <button type="button"
        class="sm-node status-${st.status}${isSel ? ' selected' : ''}${st.isRecommended ? ' is-recommended' : ''}${t.isExamBoss ? ' is-boss' : ''}"
        data-sm-node="${t.id}"
        style="left:${t.pos.x}px;top:${t.pos.y}px;width:${NODE_W}px;height:${NODE_H}px;--node-c:${t.color};">
        <div class="sm-node-ring-wrap">
          <svg class="sm-ring-svg" viewBox="0 0 52 52" aria-hidden="true">
            <circle class="sm-ring-bg" cx="26" cy="26" r="${R}" />
            <circle class="sm-ring-fg" cx="26" cy="26" r="${R}"
              stroke-dasharray="${CIRC}" stroke-dashoffset="${t.ready ? dashOffset : CIRC}" />
          </svg>
          <span class="sm-node-icon">${t.icon}</span>
        </div>
        <div class="sm-node-info">
          <div class="sm-node-title">${esc(t.shortName)}</div>
          <div class="sm-node-sub">
            ${t.ready ? `<span class="mono">${st.ac}/${st.total} AC</span>` : `<span class="mono">${t.lessonIds.length} mục lục</span>`}
          </div>
          <div class="sm-node-badges">${statusBadge}</div>
        </div>
      </button>`;
  }).join('');

  host.innerHTML = `
    <div class="sm-workspace">
      <!-- LEFT / MAIN: INTERACTIVE PAN-ZOOM CANVAS -->
      <div class="sm-canvas-card">
        <div class="sm-canvas-toolbar">
          <div class="sm-legend-inline">
            <span class="sm-leg-item"><span class="sm-leg-dot" style="background:#16a34a;"></span>Thành thạo (≥75%)</span>
            <span class="sm-leg-item"><span class="sm-leg-dot" style="background:#2563eb;"></span>Đang luyện</span>
            <span class="sm-leg-item"><span class="sm-leg-dot sm-leg-pulse" style="background:#f59e0b;"></span>Gợi ý tiếp theo</span>
            <span class="sm-leg-item"><span class="sm-leg-dot" style="background:#94a3b8;"></span>Sắp mở (Đợt 2)</span>
          </div>
          <div class="sm-zoom-tools">
            <button type="button" id="btnSmFocusRec" class="btn btn-sm btn-soft" title="Tự động cuộn tới kỹ năng gợi ý tiếp theo">🎯 Mục tiêu tiếp</button>
            <button type="button" id="btnSmZoomOut" class="btn btn-sm" title="Thu nhỏ">−</button>
            <span id="smZoomPct" class="mono" style="font-size:12px;font-weight:700;min-width:42px;text-align:center;">${Math.round(mapUiState.zoom * 100)}%</span>
            <button type="button" id="btnSmZoomIn" class="btn btn-sm" title="Phóng to">+</button>
            <button type="button" id="btnSmFit" class="btn btn-sm" title="Vừa khung nhìn">⛶ Vừa khung</button>
          </div>
        </div>

        <div id="smViewport" class="sm-viewport" aria-label="Bản đồ cây kỹ năng tương tác">
          <div id="smStage" class="sm-stage" style="width:${MAP_WIDTH}px;height:${MAP_HEIGHT}px;">
            ${tierBands.map(b => `
              <div class="sm-tier-band" style="top:${b.y}px;height:${b.h}px;">
                <span class="sm-tier-label">${b.label}</span>
              </div>`).join('')}

            <svg class="sm-edges-svg" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" width="${MAP_WIDTH}" height="${MAP_HEIGHT}" aria-hidden="true">
              <defs>
                <marker id="smArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="currentColor" />
                </marker>
              </defs>
              ${edgesSvg.join('')}
            </svg>

            <div class="sm-nodes-layer">${nodesHtml}</div>
          </div>
          <div class="sm-pan-hint">🖱 Kéo để di chuyển bản đồ · Cuộn chuột / Ctrl+Cuộn để thu phóng · Bấm nút để mở bài tập</div>
        </div>
      </div>

      <!-- RIGHT: RICH TOPIC INSPECTOR DRAWER -->
      <aside id="smInspector" class="sm-inspector"></aside>
    </div>`;

  const viewport = host.querySelector('#smViewport');
  const stage = host.querySelector('#smStage');
  const zoomPctEl = host.querySelector('#smZoomPct');

  const applyTransform = () => {
    stage.style.transform = `translate(${mapUiState.panX}px, ${mapUiState.panY}px) scale(${mapUiState.zoom})`;
    if (zoomPctEl) zoomPctEl.textContent = `${Math.round(mapUiState.zoom * 100)}%`;
  };

  const fitToViewport = () => {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width) return;
    const fitZ = Math.min(1.02, Math.max(0.46, (rect.width - 28) / MAP_WIDTH));
    mapUiState.zoom = Number(fitZ.toFixed(2));
    mapUiState.panX = Math.max(12, Math.round((rect.width - MAP_WIDTH * mapUiState.zoom) / 2));
    mapUiState.panY = 12;
    mapUiState.initializedFit = true;
    applyTransform();
  };

  const focusNode = (topicId) => {
    const t = SKILL_TOPICS_MAP.get(topicId);
    if (!t) return;
    const rect = viewport.getBoundingClientRect();
    const targetZ = Math.max(0.76, Math.min(1.05, rect.width / 1020));
    mapUiState.zoom = Number(targetZ.toFixed(2));
    mapUiState.panX = Math.round(rect.width / 2 - (t.pos.x + NODE_W / 2) * mapUiState.zoom);
    mapUiState.panY = Math.round(rect.height / 2 - (t.pos.y + NODE_H / 2) * mapUiState.zoom);
    // Clamp softly
    mapUiState.panY = Math.min(30, mapUiState.panY);
    applyTransform();
  };

  // Highlight prerequisite & descendant lineage
  const applyLineageHighlight = (focusId) => {
    const { ancestors, descendants } = getLineageSets(focusId);
    const hasFocus = Boolean(focusId);
    stage.querySelectorAll('.sm-node').forEach(el => {
      const id = el.dataset.smNode;
      el.classList.toggle('selected', id === mapUiState.selectedTopicId);
      el.classList.toggle('is-ancestor', hasFocus && ancestors.has(id));
      el.classList.toggle('is-descendant', hasFocus && descendants.has(id));
      el.classList.toggle('is-dimmed', hasFocus && id !== focusId && !ancestors.has(id) && !descendants.has(id));
    });
    stage.querySelectorAll('.sm-edge').forEach(path => {
      const from = path.dataset.from;
      const to = path.dataset.to;
      const onUpChain = hasFocus && (to === focusId || ancestors.has(to)) && (ancestors.has(from) || from === focusId);
      const onDownChain = hasFocus && (from === focusId || descendants.has(from)) && descendants.has(to);
      path.classList.toggle('edge-focus-up', onUpChain);
      path.classList.toggle('edge-focus-down', onDownChain);
      path.classList.toggle('edge-dimmed', hasFocus && !onUpChain && !onDownChain);
    });
  };

  const renderDrawer = (topicId) => {
    const inspector = host.querySelector('#smInspector');
    const st = stats.get(topicId);
    if (!inspector || !st) return;
    const t = st.topic;
    const isChecked = ctx.isTopicTheoryChecked(t.id);
    const prereqTopics = (t.prereqs || []).map(id => SKILL_TOPICS_MAP.get(id)).filter(Boolean);
    const unlockTopics = SKILL_TOPICS.filter(x => (x.prereqs || []).includes(t.id));

    const filteredProbs = st.problems.filter(p => {
      const ac = ctx.isProblemSolved(p.code);
      if (mapUiState.drawerFilter === 'TODO') return !ac;
      if (mapUiState.drawerFilter === 'AC') return ac;
      return true;
    });
    const nextUnsolved = st.problems.find(p => !ctx.isProblemSolved(p.code)) || st.problems[0] || null;

    inspector.innerHTML = `
      <div class="sm-insp-hdr" style="border-top:4px solid ${t.color};">
        <div style="display:flex;align-items:flex-start;gap:11px;">
          <div class="sm-insp-icon" style="background:${t.color}1a;color:${t.color};border-color:${t.color}55;">${t.icon}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-size:11px;font-weight:700;color:${t.color};text-transform:uppercase;letter-spacing:0.4px;">${esc(t.tierLabel)}</div>
            <h2 class="sm-insp-title">${esc(t.name)}</h2>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:5px;">
              <span class="tag-chip mono">Rate ${esc(t.eloRange)}</span>
              ${t.ready
                ? `<span class="badge ${st.mastered ? 'badge-AC' : 'badge-med'} mono">${st.ac}/${st.total} AC (${st.pct}%)</span>`
                : `<span class="badge badge-locked">⏳ Sắp mở Đợt 2</span>`}
            </div>
          </div>
        </div>
        <p class="sm-insp-desc">${esc(t.desc)}</p>

        ${t.ready ? `
          <div style="margin-top:10px;">
            <div class="progress-bar" style="height:8px;">
              <div class="progress-fill" style="width:${st.pct}%;background:${t.color};"></div>
            </div>
          </div>
          <label class="sm-theory-check">
            <input type="checkbox" id="smTheoryChk" ${isChecked ? 'checked' : ''} />
            <span>Đã nắm vững lý thuyết &amp; mẫu code dạng <strong>${esc(t.shortName)}</strong></span>
          </label>
          <div class="sm-insp-cta-row">
            ${nextUnsolved ? `<a href="#/problem/${nextUnsolved.code}" class="btn btn-primary btn-sm" style="flex:1;justify-content:center;">🚀 ${st.ac === 0 ? 'Bắt đầu' : 'Làm tiếp'}: ${nextUnsolved.code}</a>` : ''}
            <button type="button" id="btnSmRandomTopicProb" class="btn btn-sm btn-soft" title="Chọn ngẫu nhiên 1 bài chưa AC trong nhánh này">🎲 Ngẫu nhiên</button>
          </div>
          <button type="button" id="btnSmOpenInProblemset" class="btn btn-sm" style="width:100%;margin-top:7px;">
            🔎 Mở toàn bộ ${st.total} bài dạng này trong Kho bài tập →
          </button>
        ` : `
          <div class="callout" style="margin:10px 0 0 0;">
            <div class="callout-title">⏳ Chuyên đề Đợt 2 đang được biên soạn</div>
            <p style="margin:0;font-size:12.5px;">Nhánh này gồm ${t.lessonIds.length} mục lục chuyên sâu (${t.lessonIds.join(', ')}). Hoàn thành các nhánh tiền đề trước để sẵn sàng!</p>
          </div>
        `}
      </div>

      ${(prereqTopics.length || unlockTopics.length) ? `
        <div class="sm-insp-links">
          ${prereqTopics.length ? `
            <div class="sm-link-group">
              <div class="sm-link-lbl">⬅ Kiến thức tiên quyết:</div>
              <div class="sm-link-pills">
                ${prereqTopics.map(pt => `<button type="button" class="sm-jump-pill" data-sm-jump="${pt.id}">${pt.icon} ${esc(pt.shortName)}</button>`).join('')}
              </div>
            </div>` : ''}
          ${unlockTopics.length ? `
            <div class="sm-link-group">
              <div class="sm-link-lbl">➡ Mở khóa tiếp theo:</div>
              <div class="sm-link-pills">
                ${unlockTopics.map(ut => `<button type="button" class="sm-jump-pill" data-sm-jump="${ut.id}">${ut.icon} ${esc(ut.shortName)}</button>`).join('')}
              </div>
            </div>` : ''}
        </div>` : ''}

      ${t.ready ? `
        <div class="sm-insp-probs">
          <div class="sm-insp-probs-hdr">
            <strong>Danh sách bài tập (${filteredProbs.length})</strong>
            <div class="sm-mini-filter">
              <button type="button" class="sm-mf-btn ${mapUiState.drawerFilter === 'ALL' ? 'active' : ''}" data-sm-df="ALL">Tất cả</button>
              <button type="button" class="sm-mf-btn ${mapUiState.drawerFilter === 'TODO' ? 'active' : ''}" data-sm-df="TODO">Chưa AC</button>
              <button type="button" class="sm-mf-btn ${mapUiState.drawerFilter === 'AC' ? 'active' : ''}" data-sm-df="AC">Đã AC</button>
            </div>
          </div>
          <div class="sm-prob-list">
            ${filteredProbs.slice(0, 45).map(p => {
              const ac = ctx.isProblemSolved(p.code);
              const bm = ctx.isBookmarked(p.code);
              return `
                <div class="sm-prob-row ${ac ? 'is-ac' : ''}">
                  <div style="min-width:0;flex:1;">
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                      <a href="#/problem/${p.code}" class="sm-prob-name">${ac ? '✅ ' : ''}${esc(p.name)}</a>
                    </div>
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:3px;">
                      <span class="mono" style="font-size:11px;font-weight:700;color:var(--primary);">${esc(p.code)}</span>
                      <span class="rate-pill ${p.tierClass}" style="padding:1px 6px;font-size:10.5px;"><span class="elo">${p.rating}</span></span>
                      <span style="font-size:11px;color:var(--text-muted);">${esc(p.sourceLabel)}</span>
                      ${bm ? '<span title="Đã lưu">⭐</span>' : ''}
                    </div>
                  </div>
                  <a href="#/problem/${p.code}" class="btn btn-sm ${ac ? '' : 'btn-soft'}" style="padding:3px 8px;font-size:11.5px;">${ac ? 'Xem' : 'Giải →'}</a>
                </div>`;
            }).join('') || `<div style="text-align:center;padding:18px;color:var(--text-muted);font-size:12.5px;">Không có bài nào trong mục lọc này.</div>`}
            ${filteredProbs.length > 45 ? `<div style="text-align:center;padding:8px;font-size:12px;color:var(--text-muted);">Hiển thị 45/${filteredProbs.length} bài đầu tiên — bấm nút trên để xem đủ trong Kho bài tập.</div>` : ''}
          </div>
        </div>` : ''}
    `;

    inspector.querySelector('#smTheoryChk')?.addEventListener('change', (e) => {
      ctx.setTopicTheoryChecked(t.id, e.target.checked);
      ctx.showToast(e.target.checked ? `✅ Đã đánh dấu nắm vững lý thuyết: ${t.shortName}` : `Đã bỏ đánh dấu: ${t.shortName}`, 'ok', 1800);
      // Refresh node badge smoothly
      const nodeEl = stage.querySelector(`[data-sm-node="${t.id}"]`);
      if (nodeEl) renderSkillMapPage(host.closest('.sm-page').parentElement, ctx, t.id);
    });

    inspector.querySelector('#btnSmRandomTopicProb')?.addEventListener('click', () => {
      const pool = st.problems.filter(p => !ctx.isProblemSolved(p.code));
      const src = pool.length ? pool : st.problems;
      if (!src.length) return;
      const pick = src[Math.floor(Math.random() * src.length)];
      ctx.showToast(`🎲 Gợi ý ngẫu nhiên: ${pick.code} — ${pick.name}`, 'info', 2200);
      ctx.navigate(`#/problem/${pick.code}`);
    });

    inspector.querySelector('#btnSmOpenInProblemset')?.addEventListener('click', () => {
      ctx.openProblemsetWithTopic(t.id);
    });

    inspector.querySelectorAll('[data-sm-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        mapUiState.selectedTopicId = btn.dataset.smJump;
        applyLineageHighlight(mapUiState.selectedTopicId);
        renderDrawer(mapUiState.selectedTopicId);
        focusNode(mapUiState.selectedTopicId);
      });
    });

    inspector.querySelectorAll('[data-sm-df]').forEach(btn => {
      btn.addEventListener('click', () => {
        mapUiState.drawerFilter = btn.dataset.smDf;
        renderDrawer(t.id);
      });
    });
  };

  // Node interactions
  stage.querySelectorAll('[data-sm-node]').forEach(el => {
    const id = el.dataset.smNode;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      mapUiState.selectedTopicId = id;
      applyLineageHighlight(id);
      renderDrawer(id);
    });
    el.addEventListener('mouseenter', () => applyLineageHighlight(id));
    el.addEventListener('mouseleave', () => applyLineageHighlight(mapUiState.selectedTopicId));
  });

  // Smooth pan & wheel zoom on viewport
  let isPanning = false;
  let startX = 0;
  let startY = 0;
  let originPanX = 0;
  let originPanY = 0;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.sm-node')) return;
    isPanning = true;
    startX = e.clientX;
    startY = e.clientY;
    originPanX = mapUiState.panX;
    originPanY = mapUiState.panY;
    viewport.classList.add('is-panning');
    viewport.setPointerCapture?.(e.pointerId);
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!isPanning) return;
    mapUiState.panX = originPanX + (e.clientX - startX);
    mapUiState.panY = originPanY + (e.clientY - startY);
    applyTransform();
  });

  const endPan = () => {
    if (!isPanning) return;
    isPanning = false;
    viewport.classList.remove('is-panning');
  };
  viewport.addEventListener('pointerup', endPan);
  viewport.addEventListener('pointercancel', endPan);

  viewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = viewport.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const prevZ = mapUiState.zoom;
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZ = Number(Math.min(1.5, Math.max(0.45, prevZ * factor)).toFixed(2));
    if (nextZ === prevZ) return;
    // Zoom toward cursor
    mapUiState.panX = mx - (mx - mapUiState.panX) * (nextZ / prevZ);
    mapUiState.panY = my - (my - mapUiState.panY) * (nextZ / prevZ);
    mapUiState.zoom = nextZ;
    applyTransform();
  }, { passive: false });

  host.querySelector('#btnSmZoomIn')?.addEventListener('click', () => {
    mapUiState.zoom = Number(Math.min(1.5, mapUiState.zoom + 0.12).toFixed(2));
    applyTransform();
  });
  host.querySelector('#btnSmZoomOut')?.addEventListener('click', () => {
    mapUiState.zoom = Number(Math.max(0.45, mapUiState.zoom - 0.12).toFixed(2));
    applyTransform();
  });
  host.querySelector('#btnSmFit')?.addEventListener('click', fitToViewport);
  host.querySelector('#btnSmFocusRec')?.addEventListener('click', () => {
    mapUiState.selectedTopicId = recommendedId;
    applyLineageHighlight(recommendedId);
    renderDrawer(recommendedId);
    focusNode(recommendedId);
  });

  // Initial layout
  requestAnimationFrame(() => {
    if (!mapUiState.initializedFit) fitToViewport();
    else applyTransform();
    applyLineageHighlight(mapUiState.selectedTopicId);
  });
  renderDrawer(mapUiState.selectedTopicId);
}

// ============================================================================
//  MODE 2: SCENIC 12-CHAPTER WINDING JOURNEY TRAIL (CH01 -> CH12)
// ============================================================================
function renderChapterJourneyMap(host, ctx) {
  const esc = ctx.escapeHtml;
  const chapters = ctx.state.roadmapData?.chapters || [];

  const cardsHtml = chapters.map((ch, idx) => {
    let done = 0;
    let total = 0;
    const lessonChips = (ch.lessons || []).map(l => {
      const probs = l.problems || [];
      total += probs.length;
      const lDone = probs.filter(p => ctx.isProblemSolved(p.code)).length;
      done += lDone;
      const lComplete = l.ready && probs.length > 0 && lDone === probs.length;
      return `
        <a href="#/roadmap/${l.id}" class="sm-trail-lesson ${l.ready ? (lComplete ? 'done' : (lDone > 0 ? 'prog' : '')) : 'upcoming'}" title="Bài ${String(l.num).padStart(2, '0')}: ${esc(l.title)}">
          <span class="mono">B${String(l.num).padStart(2, '0')}</span>
          <span>${esc(l.title.length > 34 ? l.title.slice(0, 32) + '…' : l.title)}</span>
          ${l.ready ? `<span class="mono" style="margin-left:auto;font-weight:700;">${lDone}/${probs.length}</span>` : `<span style="margin-left:auto;">⏳</span>`}
        </a>`;
    }).join('');

    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const side = idx % 2 === 0 ? 'left' : 'right';

    return `
      <div class="sm-trail-step ${side} ${ch.ready ? '' : 'is-upcoming'}">
        <div class="sm-trail-milestone" style="--ch-c:${ch.color || '#2563eb'};">
          <span class="sm-trail-icon">${esc(ch.icon || '📘')}</span>
          <span class="sm-trail-num mono">C${String(ch.num).padStart(2, '0')}</span>
        </div>
        <div class="sm-trail-card" style="border-top:3px solid ${ch.color || '#2563eb'};">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <h3 style="margin:0;font-size:16px;color:var(--text-strong);">${esc(ch.title)}</h3>
              <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
                Bài ${String(ch.lessonStart).padStart(2, '0')}–${String(ch.lessonEnd).padStart(2, '0')} · Rate ${esc(ch.ratingRange)}
              </div>
            </div>
            ${ch.ready
              ? `<a href="#/roadmap/${ch.id}" class="btn btn-sm btn-primary">${done}/${total} AC (${pct}%) →</a>`
              : `<span class="badge badge-locked">⏳ Đợt 2 (${ch.plannedProblems} bài)</span>`}
          </div>
          <p style="font-size:12.8px;color:var(--text);margin:8px 0 10px 0;">${esc(ch.summary)}</p>
          ${ch.ready ? `
            <div class="progress-bar" style="height:6px;margin-bottom:10px;">
              <div class="progress-fill" style="width:${pct}%;background:${ch.color || 'var(--primary)'};"></div>
            </div>` : ''}
          <div class="sm-trail-lessons-grid">${lessonChips}</div>
        </div>
      </div>`;
  }).join('');

  host.innerHTML = `
    <div class="sm-trail-wrap">
      <div class="sm-trail-spine" aria-hidden="true"></div>
      ${cardsHtml}
    </div>`;
}
