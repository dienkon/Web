// ============================================================================
//  HSG·OJ — Problem Statement Scratchpad & Horizontal Cut Engine (Inkulator-lite)
//  - Turn problem statement into a direct drawing & note draft surface
//  - Tools: Pen (smooth Bezier + stylus pressure), Highlighter, Text Note,
//    Stroke/Note Eraser, Scissors Horizontal Cut (split statement + blank paper),
//    Pan/Scroll helper
//  - Undo (Ctrl+Z) / Redo (Ctrl+Y / Ctrl+Shift+Z) without hijacking CodeMirror
//  - Auto-saved per problem code in localStorage + Dark/Light adaptive ink
// ============================================================================

const STORAGE_SCRATCH_PREFIX = 'hsgoj_scratch_v1_';
const STORAGE_SCRATCH_PREFS = 'hsgoj_scratch_prefs_v1';
const MAX_UNDO_STEPS = 60;
const DEFAULT_GAP_HEIGHT = 210;
const MIN_GAP_HEIGHT = 56;
const MAX_GAP_HEIGHT = 1200;

const COLOR_PRESETS = [
  { id: 'auto', label: 'Đen / Trắng tự động', swatchLight: '#0f172a', swatchDark: '#f8fafc' },
  { id: '#ef4444', label: 'Đỏ', swatchLight: '#ef4444', swatchDark: '#f87171' },
  { id: '#2563eb', label: 'Xanh dương', swatchLight: '#2563eb', swatchDark: '#60a5fa' },
  { id: '#16a34a', label: 'Xanh lá', swatchLight: '#16a34a', swatchDark: '#4ade80' },
  { id: '#f59e0b', label: 'Cam / Vàng', swatchLight: '#d97706', swatchDark: '#fbbf24' },
  { id: '#9333ea', label: 'Tím', swatchLight: '#9333ea', swatchDark: '#c084fc' },
];

const SIZE_PRESETS = [
  { id: 'sm', label: 'Nét mảnh', width: 2.0, textSize: 13.5, dotPx: 6 },
  { id: 'md', label: 'Nét vừa', width: 3.4, textSize: 15.5, dotPx: 9 },
  { id: 'lg', label: 'Nét đậm', width: 5.8, textSize: 19, dotPx: 13 },
];

let activeInstance = null;

function uid() {
  return 's' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

function isDarkTheme() {
  return document.body.classList.contains('dark-theme') || document.documentElement.classList.contains('dark-theme');
}

function resolveColor(colorToken, dark = isDarkTheme()) {
  if (!colorToken || colorToken === 'auto') return dark ? '#f8fafc' : '#0f172a';
  if (dark && colorToken === '#2563eb') return '#60a5fa';
  return colorToken;
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_SCRATCH_PREFS);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      color: typeof parsed.color === 'string' ? parsed.color : '#ef4444',
      sizeId: SIZE_PRESETS.some(s => s.id === parsed.sizeId) ? parsed.sizeId : 'md',
    };
  } catch (_) {
    return { color: '#ef4444', sizeId: 'md' };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_SCRATCH_PREFS, JSON.stringify(prefs));
  } catch (_) {}
}

function emptyDoc() {
  return { strokes: [], texts: [], cuts: [], extraPad: 0 };
}

function cloneDoc(doc) {
  return {
    strokes: (doc.strokes || []).map(s => ({
      id: s.id,
      tool: s.tool,
      color: s.color,
      width: s.width,
      points: (s.points || []).map(p => [p[0], p[1], p[2] ?? 0.5]),
    })),
    texts: (doc.texts || []).map(t => ({ ...t })),
    cuts: (doc.cuts || []).map(c => ({ ...c })),
    extraPad: Number(doc.extraPad) || 0,
  };
}

function loadDoc(probCode) {
  try {
    const raw = localStorage.getItem(STORAGE_SCRATCH_PREFIX + probCode);
    if (!raw) return emptyDoc();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyDoc();
    return {
      strokes: Array.isArray(parsed.strokes) ? parsed.strokes.filter(s => s && Array.isArray(s.points) && s.points.length) : [],
      texts: Array.isArray(parsed.texts) ? parsed.texts.filter(t => t && typeof t.text === 'string') : [],
      cuts: Array.isArray(parsed.cuts)
        ? parsed.cuts
            .filter(c => c && Number.isFinite(c.srcY) && Number.isFinite(c.gap))
            .map(c => ({ id: c.id || uid(), srcY: Math.max(8, c.srcY), gap: Math.max(MIN_GAP_HEIGHT, Math.min(MAX_GAP_HEIGHT, c.gap)) }))
            .sort((a, b) => a.srcY - b.srcY)
        : [],
      extraPad: Math.max(0, Math.min(2400, Number(parsed.extraPad) || 0)),
    };
  } catch (_) {
    return emptyDoc();
  }
}

function saveDoc(probCode, doc) {
  const key = STORAGE_SCRATCH_PREFIX + probCode;
  const hasAny = doc.strokes.length > 0 || doc.texts.length > 0 || doc.cuts.length > 0 || doc.extraPad > 0;
  try {
    if (!hasAny) {
      localStorage.removeItem(key);
    } else {
      // Compact rounding to keep storage lean and fast
      const compact = {
        strokes: doc.strokes.map(s => ({
          id: s.id,
          tool: s.tool,
          color: s.color,
          width: Number(s.width.toFixed(2)),
          points: s.points.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10, Math.round((p[2] ?? 0.5) * 100) / 100]),
        })),
        texts: doc.texts.map(t => ({
          id: t.id,
          x: Math.round(t.x * 10) / 10,
          y: Math.round(t.y * 10) / 10,
          text: t.text,
          color: t.color,
          size: t.size,
        })),
        cuts: doc.cuts.map(c => ({
          id: c.id,
          srcY: Math.round(c.srcY),
          gap: Math.round(c.gap),
        })),
        extraPad: Math.round(doc.extraPad || 0),
      };
      localStorage.setItem(key, JSON.stringify(compact));
    }
  } catch (_) {
    // Ignore storage quota errors gracefully
  }
}

function isTypingTarget(el) {
  if (!el || el === document.body || el === document.documentElement) return false;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  if (el.closest && el.closest('.CodeMirror')) return true;
  return false;
}

function pointToSegmentDistSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  const ex = px - cx;
  const ey = py - cy;
  return ex * ex + ey * ey;
}

function strokeHitByPoint(stroke, px, py, radius) {
  const pts = stroke.points;
  if (!pts || !pts.length) return false;
  const r = radius + (stroke.tool === 'highlighter' ? stroke.width * 2 : stroke.width * 0.6);
  const rSq = r * r;
  if (pts.length === 1) {
    const dx = px - pts[0][0];
    const dy = py - pts[0][1];
    return dx * dx + dy * dy <= rSq;
  }
  // Quick bounding box rejection
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const x = pts[i][0], y = pts[i][1];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  if (px < minX - r || px > maxX + r || py < minY - r || py > maxY + r) return false;
  for (let i = 1; i < pts.length; i++) {
    if (pointToSegmentDistSq(px, py, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= rSq) {
      return true;
    }
  }
  return false;
}

// Split & shift strokes cleanly at a horizontal line `splitY` by `+delta` (positive expands, negative collapses)
function splitAndShiftDocAtY(doc, splitY, delta) {
  if (!delta) return;
  const nextStrokes = [];
  for (const s of doc.strokes) {
    const pts = s.points;
    if (!pts || !pts.length) continue;
    let allAbove = true;
    let allBelow = true;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][1] >= splitY) allAbove = false;
      else allBelow = false;
    }
    if (allAbove) {
      nextStrokes.push(s);
      continue;
    }
    if (allBelow) {
      nextStrokes.push({
        ...s,
        points: pts.map(p => [p[0], Math.max(0, p[1] + delta), p[2] ?? 0.5]),
      });
      continue;
    }
    // Positive split: cleanly cleave straddling strokes along y = splitY (Inkulator-style)
    if (delta > 0) {
      let curPts = [];
      let curSideBelow = pts[0][1] >= splitY;
      curPts.push([pts[0][0], curSideBelow ? pts[0][1] + delta : pts[0][1], pts[0][2] ?? 0.5]);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const aBelow = a[1] >= splitY;
        const bBelow = b[1] >= splitY;
        if (aBelow === bBelow) {
          curPts.push([b[0], bBelow ? b[1] + delta : b[1], b[2] ?? 0.5]);
        } else {
          const denom = b[1] - a[1];
          const t = Math.abs(denom) > 1e-6 ? (splitY - a[1]) / denom : 0.5;
          const mx = a[0] + t * (b[0] - a[0]);
          const mp = (a[2] ?? 0.5) + t * ((b[2] ?? 0.5) - (a[2] ?? 0.5));
          curPts.push([mx, aBelow ? splitY + delta : splitY, mp]);
          if (curPts.length) {
            nextStrokes.push({ ...s, id: uid(), points: curPts });
          }
          curSideBelow = bBelow;
          curPts = [
            [mx, bBelow ? splitY + delta : splitY, mp],
            [b[0], bBelow ? b[1] + delta : b[1], b[2] ?? 0.5],
          ];
        }
      }
      if (curPts.length) {
        nextStrokes.push({ ...s, id: uid(), points: curPts });
      }
    } else {
      // Collapse/shrink: shift points at or below splitY up, clamping at splitY + delta
      const floorY = Math.max(0, splitY + delta);
      nextStrokes.push({
        ...s,
        points: pts.map(p => {
          if (p[1] >= splitY) return [p[0], Math.max(floorY, p[1] + delta), p[2] ?? 0.5];
          if (p[1] > floorY) return [p[0], floorY, p[2] ?? 0.5];
          return [p[0], p[1], p[2] ?? 0.5];
        }),
      });
    }
  }
  doc.strokes = nextStrokes;

  for (const t of doc.texts) {
    if (delta > 0) {
      if (t.y >= splitY) t.y += delta;
    } else {
      const floorY = Math.max(0, splitY + delta);
      if (t.y >= splitY) t.y = Math.max(floorY, t.y + delta);
      else if (t.y > floorY) t.y = floorY;
    }
  }
}

function drawSmoothStroke(ctx, stroke, dark) {
  const pts = stroke.points;
  if (!pts || !pts.length) return;
  const isHi = stroke.tool === 'highlighter';
  const baseWidth = isHi ? Math.max(12, stroke.width * 4.4) : stroke.width;
  const color = resolveColor(stroke.color, dark);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = isHi ? (dark ? 0.32 : 0.28) : 1;

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0][0], pts[0][1], baseWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Smooth quadratic Bezier midpoint curve (Inkulator centerPath)
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 2) {
    ctx.lineTo(pts[1][0], pts[1][1]);
  } else {
    const m0x = (pts[0][0] + pts[1][0]) / 2;
    const m0y = (pts[0][1] + pts[1][1]) / 2;
    ctx.lineTo(m0x, m0y);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }
  ctx.lineWidth = baseWidth;
  ctx.stroke();
  ctx.restore();
}

export function destroyProblemScratchpad() {
  if (activeInstance) {
    activeInstance.destroy();
    activeInstance = null;
  }
}

export function getActiveScratchpad() {
  return activeInstance;
}

export function mountProblemScratchpad({
  probCode,
  problemCard,
  statementTab,
  dockHost,
  toggleBtn,
  eyeBtn,
  ensureStatementTab,
  onToast,
}) {
  destroyProblemScratchpad();
  if (!probCode || !problemCard || !statementTab || !dockHost || !toggleBtn) return null;

  const prefs = loadPrefs();
  let doc = loadDoc(probCode);
  let undoStack = [];
  let redoStack = [];

  let editMode = false;
  let visible = true;
  let tool = 'pen'; // 'pen' | 'highlighter' | 'text' | 'eraser' | 'cut' | 'pan'
  let lastDrawTool = 'pen';
  let color = prefs.color;
  let sizeId = prefs.sizeId;

  let activeStroke = null;
  let activePointerId = null;
  let erasingSnapshot = null;
  let erasingChanged = false;
  let panDrag = null;
  let cutDrag = null;
  let editingTextNoteEl = null;
  let rafDraw = 0;
  let naturalHeight = 0;
  let destroyed = false;

  // Wrap existing statement content inside the scratchpad stage
  const stage = document.createElement('div');
  stage.className = 'prob-scratch-stage';
  stage.id = 'probScratchStage';

  const originWrap = document.createElement('div');
  originWrap.className = 'prob-statement-origin';
  originWrap.id = 'probStatementOrigin';

  const originInner = document.createElement('div');
  originInner.className = 'prob-statement-origin-inner';
  while (statementTab.firstChild) {
    originInner.appendChild(statementTab.firstChild);
  }
  originWrap.appendChild(originInner);

  const slicesHost = document.createElement('div');
  slicesHost.className = 'prob-statement-slices';
  slicesHost.id = 'probStatementSlices';
  slicesHost.hidden = true;

  const extraPadEl = document.createElement('div');
  extraPadEl.className = 'prob-scratch-extra-pad';
  extraPadEl.hidden = true;
  extraPadEl.innerHTML = `<span class="prob-gap-watermark">Giấy nháp mở rộng</span>`;

  const canvas = document.createElement('canvas');
  canvas.className = 'prob-scratch-canvas';
  canvas.id = 'probScratchCanvas';

  const textLayer = document.createElement('div');
  textLayer.className = 'prob-scratch-text-layer';
  textLayer.id = 'probScratchTextLayer';

  const gapControlsLayer = document.createElement('div');
  gapControlsLayer.className = 'prob-gap-controls-layer';
  gapControlsLayer.id = 'probGapControlsLayer';

  const eraserCursor = document.createElement('div');
  eraserCursor.className = 'prob-eraser-cursor';
  eraserCursor.hidden = true;

  const cutOverlay = document.createElement('div');
  cutOverlay.className = 'prob-cut-overlay';
  cutOverlay.id = 'probCutOverlay';
  cutOverlay.hidden = true;
  cutOverlay.innerHTML = `
    <div class="prob-cut-guide" hidden>
      <span class="prob-cut-badge">✂ Kéo ngang 1 đường để cắt &amp; chừa nháp</span>
    </div>
    <div class="prob-cut-line" hidden></div>
  `;
  const cutGuideEl = cutOverlay.querySelector('.prob-cut-guide');
  const cutLineEl = cutOverlay.querySelector('.prob-cut-line');

  stage.append(
    originWrap,
    slicesHost,
    extraPadEl,
    canvas,
    textLayer,
    gapControlsLayer,
    eraserCursor,
    cutOverlay
  );
  statementTab.appendChild(stage);

  const ctx = canvas.getContext('2d');

  // Build compact sticky Inkulator-lite scratchpad toolbar
  dockHost.innerHTML = `
    <div class="prob-scratch-dock-inner">
      <div class="scratch-group" role="group" aria-label="Công cụ nháp">
        <button type="button" class="scratch-tool-btn" data-stool="pen" title="Bút viết trực tiếp (1)">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>
          <span>Bút</span>
        </button>
        <button type="button" class="scratch-tool-btn" data-stool="highlighter" title="Bút dạ quang tô nổi bật (2)">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>
          <span>Tô</span>
        </button>
        <button type="button" class="scratch-tool-btn" data-stool="text" title="Ghi chú văn bản trực tiếp lên đề (3)">
          <span class="scratch-text-glyph">T</span>
          <span>Chữ</span>
        </button>
        <button type="button" class="scratch-tool-btn" data-stool="eraser" title="Tẩy nét / tẩy chữ (4)">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>
          <span>Tẩy</span>
        </button>
        <button type="button" class="scratch-tool-btn scratch-cut-btn" data-stool="cut" title="Kéo kẻ ngang để cắt đề & mở khoảng trắng nháp giống Inkulator (5)">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>
          <span>Cắt dòng</span>
        </button>
        <button type="button" class="scratch-tool-btn" data-stool="pan" title="Kéo cuộn đề (không vẽ)">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>
        </button>
      </div>

      <span class="scratch-sep"></span>

      <div class="scratch-group scratch-colors" role="group" aria-label="Màu bút">
        ${COLOR_PRESETS.map(c => `
          <button type="button" class="scratch-swatch" data-scolor="${c.id}" title="${c.label}" style="--sw-light:${c.swatchLight};--sw-dark:${c.swatchDark};"></button>
        `).join('')}
        <label class="scratch-swatch scratch-swatch-custom" title="Chọn màu tùy ý">
          <input type="color" class="scratch-custom-color" value="${color.startsWith('#') ? color : '#ef4444'}" />
          <span class="scratch-rainbow-ring"></span>
        </label>
      </div>

      <span class="scratch-sep"></span>

      <div class="scratch-group scratch-sizes" role="group" aria-label="Độ dày nét">
        ${SIZE_PRESETS.map(sz => `
          <button type="button" class="scratch-size-btn" data-ssize="${sz.id}" title="${sz.label}">
            <span class="scratch-size-dot" style="width:${sz.dotPx}px;height:${sz.dotPx}px;"></span>
          </button>
        `).join('')}
      </div>

      <span class="scratch-sep"></span>

      <div class="scratch-group scratch-actions" role="group" aria-label="Thao tác">
        <button type="button" class="scratch-icon-btn" data-sact="undo" title="Hoàn tác (Ctrl+Z)">↶</button>
        <button type="button" class="scratch-icon-btn" data-sact="redo" title="Làm lại (Ctrl+Y)">↷</button>
        <button type="button" class="scratch-icon-btn" data-sact="addpad" title="Thêm giấy nháp trống ở cuối đề">+ Nháp</button>
        <button type="button" class="scratch-icon-btn scratch-danger-btn" data-sact="clear" title="Xóa toàn bộ nét vẽ, chữ và vết cắt (Ctrl+Z hoàn tác)">🗑</button>
        <button type="button" class="scratch-done-btn" data-sact="done" title="Thoát chế độ vẽ để chọn chữ / bấm nút bình thường">✓ Xong</button>
      </div>
    </div>
  `;

  function getSizePreset() {
    return SIZE_PRESETS.find(s => s.id === sizeId) || SIZE_PRESETS[1];
  }

  function hasAnnotations() {
    return doc.strokes.length > 0 || doc.texts.length > 0 || doc.cuts.length > 0 || doc.extraPad > 0;
  }

  function pushUndo(snapshot) {
    undoStack.push(snapshot);
    if (undoStack.length > MAX_UNDO_STEPS) undoStack.shift();
    redoStack = [];
    updateToolbarUI();
  }

  function commitChange(prevSnapshot) {
    if (prevSnapshot) pushUndo(prevSnapshot);
    saveDoc(probCode, doc);
    updateToolbarUI();
  }

  function undo() {
    if (!undoStack.length) {
      onToast?.('Không còn bước nào để hoàn tác', 'info', 1300);
      return false;
    }
    finishTextEditor(true);
    redoStack.push(cloneDoc(doc));
    doc = undoStack.pop();
    saveDoc(probCode, doc);
    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
    updateToolbarUI();
    return true;
  }

  function redo() {
    if (!redoStack.length) {
      onToast?.('Không còn bước nào để làm lại', 'info', 1300);
      return false;
    }
    finishTextEditor(true);
    undoStack.push(cloneDoc(doc));
    doc = redoStack.pop();
    saveDoc(probCode, doc);
    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
    updateToolbarUI();
    return true;
  }

  function measureNaturalHeight() {
    const h = originInner.offsetHeight || originInner.scrollHeight || 0;
    if (h > 0) naturalHeight = h;
    return naturalHeight;
  }

  // Compute display layout segments: strips and gaps
  function computeLayoutMetrics() {
    const H = measureNaturalHeight();
    const cuts = [...doc.cuts].sort((a, b) => a.srcY - b.srcY);
    const items = [];
    let cursorSrc = 0;
    let cursorDisp = 0;

    for (const c of cuts) {
      const clampedSrcY = Math.max(cursorSrc, Math.min(H, c.srcY));
      const stripH = Math.max(0, clampedSrcY - cursorSrc);
      items.push({ kind: 'strip', srcY0: cursorSrc, srcY1: clampedSrcY, dispY0: cursorDisp, height: stripH });
      cursorDisp += stripH;
      items.push({ kind: 'gap', cut: c, dispY0: cursorDisp, height: c.gap });
      cursorDisp += c.gap;
      cursorSrc = clampedSrcY;
    }

    const tailH = Math.max(0, H - cursorSrc);
    items.push({ kind: 'strip', srcY0: cursorSrc, srcY1: H, dispY0: cursorDisp, height: tailH });
    cursorDisp += tailH;

    return { naturalH: H, items, contentEndDispY: cursorDisp };
  }

  function renderSlices() {
    const showSlices = visible && doc.cuts.length > 0;
    extraPadEl.hidden = !(visible && doc.extraPad > 0);
    extraPadEl.style.height = doc.extraPad > 0 ? `${doc.extraPad}px` : '0px';

    if (!showSlices) {
      originWrap.classList.remove('is-sliced');
      originWrap.removeAttribute('aria-hidden');
      originWrap.inert = false;
      slicesHost.hidden = true;
      slicesHost.innerHTML = '';
      gapControlsLayer.innerHTML = '';
      renderExtraPadControls();
      return;
    }

    // Measure natural height before hiding origin flow
    const { items } = computeLayoutMetrics();
    const sourceHtml = originInner.innerHTML;
    originWrap.classList.add('is-sliced');
    originWrap.setAttribute('aria-hidden', 'true');
    originWrap.inert = true;
    slicesHost.hidden = false;
    slicesHost.innerHTML = '';
    gapControlsLayer.innerHTML = '';

    for (const item of items) {
      if (item.kind === 'strip') {
        if (item.height <= 0.5) continue;
        const sliceEl = document.createElement('div');
        sliceEl.className = 'prob-slice';
        sliceEl.style.height = `${item.height}px`;

        const inner = document.createElement('div');
        inner.className = 'prob-slice-inner';
        inner.style.transform = `translateY(${-item.srcY0}px)`;
        inner.innerHTML = sourceHtml;
        sliceEl.appendChild(inner);
        slicesHost.appendChild(sliceEl);
      } else if (item.kind === 'gap') {
        const gapEl = document.createElement('div');
        gapEl.className = 'prob-cut-gap';
        gapEl.dataset.cutId = item.cut.id;
        gapEl.style.height = `${item.height}px`;
        gapEl.innerHTML = `<span class="prob-gap-watermark">✂ Khoảng nháp (${Math.round(item.height)}px)</span>`;
        slicesHost.appendChild(gapEl);

        // Floating lightweight controls rendered above canvas for easy stretch/remove
        const ctrlWrap = document.createElement('div');
        ctrlWrap.className = 'prob-gap-ctrl-box';
        ctrlWrap.style.top = `${item.dispY0}px`;
        ctrlWrap.style.height = `${item.height}px`;
        ctrlWrap.innerHTML = `
          <div class="prob-gap-actions">
            <button type="button" class="prob-gap-pill" data-gap-expand="${item.cut.id}" title="Mở rộng thêm +120px">+120</button>
            <button type="button" class="prob-gap-pill prob-gap-pill-close" data-gap-remove="${item.cut.id}" title="Đóng khe cắt & gộp đề lại">× Gộp</button>
          </div>
          <div class="prob-gap-resize-handle" data-gap-resize="${item.cut.id}" title="Kéo lên / xuống để chỉnh độ cao khoảng nháp">
            <span></span>
          </div>
        `;
        gapControlsLayer.appendChild(ctrlWrap);
      }
    }
    renderExtraPadControls();
  }

  function renderExtraPadControls() {
    const existing = gapControlsLayer.querySelector('.prob-extrapad-ctrl');
    if (existing) existing.remove();
    if (!(visible && doc.extraPad > 0)) return;
    const { contentEndDispY } = computeLayoutMetrics();
    const ctrl = document.createElement('div');
    ctrl.className = 'prob-gap-ctrl-box prob-extrapad-ctrl';
    ctrl.style.top = `${contentEndDispY}px`;
    ctrl.style.height = `${doc.extraPad}px`;
    ctrl.innerHTML = `
      <div class="prob-gap-actions">
        <button type="button" class="prob-gap-pill" data-pad-expand="1" title="Thêm +160px giấy nháp">+160</button>
        <button type="button" class="prob-gap-pill prob-gap-pill-close" data-pad-remove="1" title="Thu gọn phần giấy nháp dưới cùng">× Thu</button>
      </div>
    `;
    gapControlsLayer.appendChild(ctrl);
  }

  function syncCanvasSizeAndRedraw() {
    if (destroyed) return;
    const w = Math.max(1, Math.round(stage.clientWidth));
    const h = Math.max(1, Math.round(stage.scrollHeight));
    const maxDim = 12000;
    const dpr = Math.min(window.devicePixelRatio || 1, 2, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * dpr));
    const targetH = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }
    redrawCanvas();
  }

  function redrawCanvas() {
    if (!ctx) return;
    const w = Math.max(1, Math.round(stage.clientWidth));
    const h = Math.max(1, Math.round(stage.scrollHeight));
    const dprX = canvas.width / w;
    const dprY = canvas.height / h;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!visible) return;

    ctx.setTransform(dprX, 0, 0, dprY, 0, 0);
    const dark = isDarkTheme();

    // Pass 1: Highlighters beneath ink strokes so text/ink stays crisp
    for (let i = 0; i < doc.strokes.length; i++) {
      if (doc.strokes[i].tool === 'highlighter') drawSmoothStroke(ctx, doc.strokes[i], dark);
    }
    if (activeStroke && activeStroke.tool === 'highlighter') {
      drawSmoothStroke(ctx, activeStroke, dark);
    }
    // Pass 2: Pen strokes on top
    for (let i = 0; i < doc.strokes.length; i++) {
      if (doc.strokes[i].tool !== 'highlighter') drawSmoothStroke(ctx, doc.strokes[i], dark);
    }
    if (activeStroke && activeStroke.tool !== 'highlighter') {
      drawSmoothStroke(ctx, activeStroke, dark);
    }
  }

  function scheduleRedraw() {
    if (rafDraw) return;
    rafDraw = requestAnimationFrame(() => {
      rafDraw = 0;
      redrawCanvas();
    });
  }

  // ===================== TEXT NOTES =====================
  function renderTextNotes() {
    textLayer.innerHTML = '';
    if (!visible) return;
    const dark = isDarkTheme();

    for (const note of doc.texts) {
      const el = document.createElement('div');
      el.className = 'prob-text-note';
      el.dataset.noteId = note.id;
      el.style.left = `${note.x}px`;
      el.style.top = `${note.y}px`;
      el.style.color = resolveColor(note.color, dark);
      el.style.fontSize = `${note.size || 15}px`;

      const body = document.createElement('div');
      body.className = 'prob-text-note-body';
      body.textContent = note.text;
      el.appendChild(body);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'prob-text-note-del';
      delBtn.title = 'Xóa ghi chú này';
      delBtn.textContent = '×';
      delBtn.addEventListener('pointerdown', e => e.stopPropagation());
      delBtn.addEventListener('click', e => {
        e.stopPropagation();
        const snap = cloneDoc(doc);
        doc.texts = doc.texts.filter(t => t.id !== note.id);
        commitChange(snap);
        renderTextNotes();
      });
      el.appendChild(delBtn);

      // Drag to reposition or double-click to edit when in editMode
      let dragState = null;
      el.addEventListener('pointerdown', e => {
        if (!editMode) return;
        if (tool === 'eraser') {
          e.stopPropagation();
          const snap = cloneDoc(doc);
          doc.texts = doc.texts.filter(t => t.id !== note.id);
          commitChange(snap);
          renderTextNotes();
          return;
        }
        if (tool !== 'text' && tool !== 'pan') return;
        e.stopPropagation();
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
        dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          origX: note.x,
          origY: note.y,
          moved: false,
          snap: cloneDoc(doc),
        };
        el.setPointerCapture?.(e.pointerId);
      });

      el.addEventListener('pointermove', e => {
        if (!dragState || dragState.pointerId !== e.pointerId) return;
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        if (!dragState.moved && Math.hypot(dx, dy) > 4) dragState.moved = true;
        if (!dragState.moved) return;
        note.x = Math.max(2, Math.min(stage.clientWidth - 32, dragState.origX + dx));
        note.y = Math.max(2, dragState.origY + dy);
        el.style.left = `${note.x}px`;
        el.style.top = `${note.y}px`;
      });

      const finishDrag = (e) => {
        if (!dragState || dragState.pointerId !== e.pointerId) return;
        const wasMoved = dragState.moved;
        const snap = dragState.snap;
        dragState = null;
        try { el.releasePointerCapture?.(e.pointerId); } catch (_) {}
        if (wasMoved) {
          commitChange(snap);
        } else if (tool === 'text') {
          openTextEditor(note.x, note.y, note);
        }
      };
      el.addEventListener('pointerup', finishDrag);
      el.addEventListener('pointercancel', finishDrag);

      textLayer.appendChild(el);
    }
  }

  function finishTextEditor(commit = true) {
    if (!editingTextNoteEl) return;
    const { wrap, ta, existingNote, x, y, noteColor, noteSize } = editingTextNoteEl;
    editingTextNoteEl = null;
    const val = ta.value.replace(/\s+$/g, '');
    wrap.remove();

    if (!commit) {
      renderTextNotes();
      return;
    }

    if (existingNote) {
      const snap = cloneDoc(doc);
      if (!val.trim()) {
        doc.texts = doc.texts.filter(t => t.id !== existingNote.id);
      } else if (val !== existingNote.text) {
        const target = doc.texts.find(t => t.id === existingNote.id);
        if (target) target.text = val;
      } else {
        renderTextNotes();
        return;
      }
      commitChange(snap);
      renderTextNotes();
      return;
    }

    if (val.trim()) {
      const snap = cloneDoc(doc);
      doc.texts.push({
        id: uid(),
        x,
        y,
        text: val,
        color: noteColor,
        size: noteSize,
      });
      commitChange(snap);
      renderTextNotes();
    }
  }

  function openTextEditor(x, y, existingNote = null) {
    finishTextEditor(true);
    const dark = isDarkTheme();
    const noteColor = existingNote ? existingNote.color : color;
    const noteSize = existingNote ? (existingNote.size || 15.5) : getSizePreset().textSize;
    const clampedX = Math.max(4, Math.min(Math.max(40, stage.clientWidth - 180), x));
    const clampedY = Math.max(4, y);

    // Hide existing note visually while editing it
    if (existingNote) {
      const existingEl = textLayer.querySelector(`[data-note-id="${existingNote.id}"]`);
      if (existingEl) existingEl.style.display = 'none';
    }

    const wrap = document.createElement('div');
    wrap.className = 'prob-text-editor-wrap';
    wrap.style.left = `${clampedX}px`;
    wrap.style.top = `${clampedY}px`;

    const ta = document.createElement('textarea');
    ta.className = 'prob-text-editor';
    ta.rows = 1;
    ta.placeholder = 'Ghi chú... (Esc / bấm ngoài để lưu)';
    ta.value = existingNote ? existingNote.text : '';
    ta.style.color = resolveColor(noteColor, dark);
    ta.style.fontSize = `${noteSize}px`;

    const autoResize = () => {
      ta.style.height = 'auto';
      ta.style.height = `${Math.max(28, ta.scrollHeight)}px`;
    };
    ta.addEventListener('input', autoResize);
    ta.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finishTextEditor(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        finishTextEditor(true);
      }
    });
    ta.addEventListener('blur', () => {
      setTimeout(() => {
        if (editingTextNoteEl && editingTextNoteEl.ta === ta) {
          finishTextEditor(true);
        }
      }, 40);
    });
    wrap.addEventListener('pointerdown', e => e.stopPropagation());

    wrap.appendChild(ta);
    textLayer.appendChild(wrap);
    editingTextNoteEl = { wrap, ta, existingNote, x: clampedX, y: clampedY, noteColor, noteSize };
    autoResize();
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    });
  }

  // ===================== HORIZONTAL CUT ENGINE (INKULATOR-LITE) =====================
  function performHorizontalCut(dispY) {
    const { naturalH, items } = computeLayoutMetrics();
    const snap = cloneDoc(doc);

    // Determine whether dispY lands inside an existing strip, an existing gap, or extra pad
    let applied = false;
    for (const item of items) {
      if (item.kind === 'strip') {
        if (dispY >= item.dispY0 && dispY <= item.dispY0 + item.height) {
          const srcY = Math.max(12, Math.min(Math.max(20, naturalH - 8), item.srcY0 + (dispY - item.dispY0)));
          // If super close to an existing cut, expand that existing cut instead of creating a 4px strip
          const nearCut = doc.cuts.find(c => Math.abs(c.srcY - srcY) < 10);
          if (nearCut) {
            const add = Math.min(MAX_GAP_HEIGHT - nearCut.gap, 160);
            if (add > 0) {
              nearCut.gap += add;
              splitAndShiftDocAtY(doc, dispY, add);
            }
          } else {
            doc.cuts.push({ id: uid(), srcY, gap: DEFAULT_GAP_HEIGHT });
            doc.cuts.sort((a, b) => a.srcY - b.srcY);
            splitAndShiftDocAtY(doc, dispY, DEFAULT_GAP_HEIGHT);
          }
          applied = true;
          break;
        }
      } else if (item.kind === 'gap') {
        if (dispY >= item.dispY0 && dispY <= item.dispY0 + item.height) {
          const add = Math.min(MAX_GAP_HEIGHT - item.cut.gap, 160);
          if (add > 0) {
            item.cut.gap += add;
            splitAndShiftDocAtY(doc, dispY, add);
            applied = true;
          }
          break;
        }
      }
    }

    if (!applied) {
      // Cut in bottom padding area: expand bottom scratch pad
      const add = 200;
      doc.extraPad = Math.min(2400, (doc.extraPad || 0) + add);
      splitAndShiftDocAtY(doc, dispY, add);
    }

    commitChange(snap);
    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
    setTool(lastDrawTool || 'pen');
    onToast?.('✂ Đã cắt mở khoảng nháp ngay dưới đường kẻ (Ctrl+Z hoàn tác)', 'ok', 2200);
  }

  function removeCutById(cutId) {
    const { items } = computeLayoutMetrics();
    const gapItem = items.find(i => i.kind === 'gap' && i.cut.id === cutId);
    if (!gapItem) return;
    const snap = cloneDoc(doc);
    const gapBottomDispY = gapItem.dispY0 + gapItem.height;
    doc.cuts = doc.cuts.filter(c => c.id !== cutId);
    splitAndShiftDocAtY(doc, gapBottomDispY, -gapItem.height);
    commitChange(snap);
    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
    onToast?.('Đã gộp lại khe cắt (Ctrl+Z hoàn tác)', 'info', 1600);
  }

  function expandCutById(cutId, delta = 120) {
    const { items } = computeLayoutMetrics();
    const gapItem = items.find(i => i.kind === 'gap' && i.cut.id === cutId);
    if (!gapItem) return;
    const target = doc.cuts.find(c => c.id === cutId);
    if (!target) return;
    const newGap = Math.max(MIN_GAP_HEIGHT, Math.min(MAX_GAP_HEIGHT, target.gap + delta));
    const actualDelta = newGap - target.gap;
    if (!actualDelta) return;
    const snap = cloneDoc(doc);
    const gapBottomDispY = gapItem.dispY0 + gapItem.height;
    target.gap = newGap;
    splitAndShiftDocAtY(doc, gapBottomDispY, actualDelta);
    commitChange(snap);
    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
  }

  // Gap controls layer events (+120, × Gộp, bottom drag resize handle)
  gapControlsLayer.addEventListener('click', e => {
    const expBtn = e.target.closest('[data-gap-expand]');
    if (expBtn) {
      e.stopPropagation();
      expandCutById(expBtn.dataset.gapExpand, 120);
      return;
    }
    const remBtn = e.target.closest('[data-gap-remove]');
    if (remBtn) {
      e.stopPropagation();
      removeCutById(remBtn.dataset.gapRemove);
      return;
    }
    if (e.target.closest('[data-pad-expand]')) {
      e.stopPropagation();
      const snap = cloneDoc(doc);
      doc.extraPad = Math.min(2400, (doc.extraPad || 0) + 160);
      commitChange(snap);
      renderSlices();
      syncCanvasSizeAndRedraw();
      return;
    }
    if (e.target.closest('[data-pad-remove]')) {
      e.stopPropagation();
      const snap = cloneDoc(doc);
      doc.extraPad = 0;
      commitChange(snap);
      renderSlices();
      syncCanvasSizeAndRedraw();
    }
  });

  gapControlsLayer.addEventListener('pointerdown', e => {
    const handle = e.target.closest('[data-gap-resize]');
    if (!handle) return;
    e.preventDefault();
    e.stopPropagation();
    const cutId = handle.dataset.gapResize;
    const target = doc.cuts.find(c => c.id === cutId);
    if (!target) return;
    const snap = cloneDoc(doc);
    const initialGap = target.gap;
    const startY = e.clientY;
    let lastGap = target.gap;
    try { gapControlsLayer.setPointerCapture?.(e.pointerId); } catch (_) {}
    stage.classList.add('is-resizing-gap');

    const updateGapInPlace = () => {
      const { items, contentEndDispY } = computeLayoutMetrics();
      const gapEls = slicesHost.querySelectorAll('.prob-cut-gap');
      const ctrlBoxes = gapControlsLayer.querySelectorAll('.prob-gap-ctrl-box:not(.prob-extrapad-ctrl)');
      let gi = 0;
      for (const item of items) {
        if (item.kind !== 'gap') continue;
        const gEl = gapEls[gi];
        const cEl = ctrlBoxes[gi];
        if (gEl) {
          gEl.style.height = `${item.height}px`;
          const wm = gEl.querySelector('.prob-gap-watermark');
          if (wm) wm.textContent = `✂ Khoảng nháp (${Math.round(item.height)}px)`;
        }
        if (cEl) {
          cEl.style.top = `${item.dispY0}px`;
          cEl.style.height = `${item.height}px`;
        }
        gi++;
      }
      const padCtrl = gapControlsLayer.querySelector('.prob-extrapad-ctrl');
      if (padCtrl) padCtrl.style.top = `${contentEndDispY}px`;
    };

    const onMove = (ev) => {
      const nextGap = Math.max(MIN_GAP_HEIGHT, Math.min(MAX_GAP_HEIGHT, initialGap + (ev.clientY - startY)));
      const d = nextGap - lastGap;
      if (Math.abs(d) < 1) return;
      const { items } = computeLayoutMetrics();
      const gapItem = items.find(i => i.kind === 'gap' && i.cut.id === cutId);
      if (!gapItem) return;
      const gapBottom = gapItem.dispY0 + gapItem.height;
      target.gap = nextGap;
      lastGap = nextGap;
      splitAndShiftDocAtY(doc, gapBottom, d);
      updateGapInPlace();
      renderTextNotes();
      syncCanvasSizeAndRedraw();
    };

    const onUp = (ev) => {
      stage.classList.remove('is-resizing-gap');
      try { gapControlsLayer.releasePointerCapture?.(ev.pointerId); } catch (_) {}
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (Math.abs(target.gap - initialGap) >= 1) {
        commitChange(snap);
        renderSlices();
        syncCanvasSizeAndRedraw();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  // ===================== POINTER COORDINATES & ERASER =====================
  function stagePoint(e) {
    const r = stage.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(r.width, e.clientX - r.left)),
      y: Math.max(0, Math.min(r.height, e.clientY - r.top)),
      p: e.pointerType === 'pen' && Number.isFinite(e.pressure) && e.pressure > 0 ? e.pressure : 0.5,
    };
  }

  function eraseAt(x, y) {
    const eraseRadius = 14;
    let changed = false;
    const beforeLen = doc.strokes.length;
    doc.strokes = doc.strokes.filter(s => !strokeHitByPoint(s, x, y, eraseRadius));
    if (doc.strokes.length !== beforeLen) changed = true;

    // Also erase text notes if eraser sweeps over them
    if (doc.texts.length) {
      const stageRect = stage.getBoundingClientRect();
      const hitIds = new Set();
      textLayer.querySelectorAll('.prob-text-note').forEach(el => {
        const nr = el.getBoundingClientRect();
        const nx = nr.left - stageRect.left;
        const ny = nr.top - stageRect.top;
        if (x >= nx - eraseRadius && x <= nx + nr.width + eraseRadius && y >= ny - eraseRadius && y <= ny + nr.height + eraseRadius) {
          hitIds.add(el.dataset.noteId);
        }
      });
      if (hitIds.size) {
        doc.texts = doc.texts.filter(t => !hitIds.has(t.id));
        renderTextNotes();
        changed = true;
      }
    }

    if (changed) {
      erasingChanged = true;
      scheduleRedraw();
    }
  }

  // ===================== CANVAS INTERACTION =====================
  canvas.addEventListener('pointerdown', e => {
    if (!editMode || e.button !== 0) return;

    // Blur CodeMirror / active input so Ctrl+Z immediately targets scratchpad!
    if (document.activeElement && document.activeElement !== document.body && !editingTextNoteEl) {
      document.activeElement.blur();
    }

    const pt = stagePoint(e);

    if (tool === 'text') {
      e.preventDefault();
      openTextEditor(pt.x, pt.y, null);
      return;
    }

    if (tool === 'pan') {
      e.preventDefault();
      panDrag = {
        pointerId: e.pointerId,
        startY: e.clientY,
        startScrollTop: problemCard.scrollTop,
      };
      canvas.setPointerCapture(e.pointerId);
      stage.classList.add('is-panning');
      return;
    }

    if (tool === 'eraser') {
      e.preventDefault();
      finishTextEditor(true);
      activePointerId = e.pointerId;
      erasingSnapshot = cloneDoc(doc);
      erasingChanged = false;
      canvas.setPointerCapture(e.pointerId);
      stage.classList.add('is-drawing-stroke');
      eraserCursor.hidden = false;
      eraserCursor.style.transform = `translate(${pt.x - 14}px, ${pt.y - 14}px)`;
      eraseAt(pt.x, pt.y);
      return;
    }

    if (tool === 'pen' || tool === 'highlighter') {
      e.preventDefault();
      finishTextEditor(true);
      activePointerId = e.pointerId;
      activeStroke = {
        id: uid(),
        tool,
        color,
        width: getSizePreset().width,
        points: [[pt.x, pt.y, pt.p]],
      };
      canvas.setPointerCapture(e.pointerId);
      stage.classList.add('is-drawing-stroke');
      scheduleRedraw();
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (!editMode) return;

    if (tool === 'eraser') {
      const pt = stagePoint(e);
      eraserCursor.hidden = false;
      eraserCursor.style.transform = `translate(${pt.x - 14}px, ${pt.y - 14}px)`;
      if (activePointerId === e.pointerId) {
        const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
        for (const ev of events) {
          const p = stagePoint(ev);
          eraseAt(p.x, p.y);
        }
      }
      return;
    }

    if (panDrag && panDrag.pointerId === e.pointerId) {
      problemCard.scrollTop = panDrag.startScrollTop - (e.clientY - panDrag.startY);
      return;
    }

    if (activeStroke && activePointerId === e.pointerId) {
      const events = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        const p = stagePoint(ev);
        const prev = activeStroke.points[activeStroke.points.length - 1];
        if (!prev || Math.hypot(p.x - prev[0], p.y - prev[1]) >= 1.35) {
          activeStroke.points.push([p.x, p.y, p.p]);
        }
      }
      scheduleRedraw();
    }
  });

  canvas.addEventListener('pointerleave', () => {
    if (tool === 'eraser' && activePointerId === null) {
      eraserCursor.hidden = true;
    }
  });

  function finishCanvasPointer(e) {
    if (panDrag && panDrag.pointerId === e.pointerId) {
      panDrag = null;
      stage.classList.remove('is-panning');
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      return;
    }

    if (activePointerId !== e.pointerId) return;
    activePointerId = null;
    stage.classList.remove('is-drawing-stroke');
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}

    if (tool === 'eraser') {
      if (erasingChanged && erasingSnapshot) {
        commitChange(erasingSnapshot);
      }
      erasingSnapshot = null;
      erasingChanged = false;
      return;
    }

    if (activeStroke) {
      const finished = activeStroke;
      activeStroke = null;
      const snap = cloneDoc(doc);
      doc.strokes.push(finished);
      commitChange(snap);
      redrawCanvas();
    }
  }

  canvas.addEventListener('pointerup', finishCanvasPointer);
  canvas.addEventListener('pointercancel', finishCanvasPointer);

  // ===================== CUT OVERLAY INTERACTION =====================
  cutOverlay.addEventListener('pointermove', e => {
    if (!editMode || tool !== 'cut') return;
    const pt = stagePoint(e);
    const guideY = cutDrag ? cutDrag.startY : pt.y;
    cutGuideEl.hidden = false;
    cutGuideEl.style.transform = `translateY(${guideY}px)`;

    if (cutDrag && cutDrag.pointerId === e.pointerId) {
      cutDrag.endX = pt.x;
      const x0 = Math.min(cutDrag.startX, cutDrag.endX);
      const w = Math.max(2, Math.abs(cutDrag.endX - cutDrag.startX));
      cutLineEl.hidden = false;
      cutLineEl.style.transform = `translate(${x0}px, ${guideY - 1.5}px)`;
      cutLineEl.style.width = `${w}px`;
    }
  });

  cutOverlay.addEventListener('pointerleave', () => {
    if (!cutDrag) {
      cutGuideEl.hidden = true;
    }
  });

  cutOverlay.addEventListener('pointerdown', e => {
    if (!editMode || tool !== 'cut' || e.button !== 0) return;
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) {
      document.activeElement.blur();
    }
    const pt = stagePoint(e);
    cutDrag = {
      pointerId: e.pointerId,
      startX: pt.x,
      startY: pt.y,
      endX: pt.x,
    };
    cutOverlay.setPointerCapture(e.pointerId);
    cutGuideEl.hidden = false;
    cutGuideEl.style.transform = `translateY(${pt.y}px)`;
    cutLineEl.hidden = false;
    cutLineEl.style.transform = `translate(${pt.x}px, ${pt.y - 1.5}px)`;
    cutLineEl.style.width = '2px';
  });

  function finishCutPointer(e, cancelled = false) {
    if (!cutDrag || cutDrag.pointerId !== e.pointerId) return;
    const drag = cutDrag;
    cutDrag = null;
    cutLineEl.hidden = true;
    try { cutOverlay.releasePointerCapture(e.pointerId); } catch (_) {}
    if (cancelled) {
      cutGuideEl.hidden = true;
      return;
    }
    const pt = stagePoint(e);
    const spanX = Math.abs(pt.x - drag.startX);
    if (spanX < 18) {
      onToast?.('✂ Kéo ngang 1 đường trên đề để cắt & mở chỗ nháp', 'info', 2000);
      return;
    }
    cutGuideEl.hidden = true;
    performHorizontalCut(drag.startY);
  }

  cutOverlay.addEventListener('pointerup', e => finishCutPointer(e, false));
  cutOverlay.addEventListener('pointercancel', e => finishCutPointer(e, true));

  // ===================== TOOLBAR & MODE STATE =====================
  function setTool(nextTool) {
    if (nextTool !== 'text') finishTextEditor(true);
    tool = nextTool;
    if (tool === 'pen' || tool === 'highlighter' || tool === 'text') {
      lastDrawTool = tool;
    }
    cutDrag = null;
    cutGuideEl.hidden = true;
    cutLineEl.hidden = true;
    eraserCursor.hidden = true;
    updateToolbarUI();
  }

  function setEditMode(enabled) {
    const next = Boolean(enabled);
    if (next) {
      ensureStatementTab?.();
      visible = true;
    } else {
      finishTextEditor(true);
    }
    editMode = next;
    cutDrag = null;
    cutGuideEl.hidden = true;
    cutLineEl.hidden = true;
    eraserCursor.hidden = true;

    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
    updateToolbarUI();
  }

  function setVisible(nextVis) {
    visible = Boolean(nextVis);
    if (!visible && editMode) {
      editMode = false;
      finishTextEditor(true);
    }
    renderSlices();
    renderTextNotes();
    syncCanvasSizeAndRedraw();
    updateToolbarUI();
  }

  function updateToolbarUI() {
    const anyAnn = hasAnnotations();

    problemCard.classList.toggle('is-scratch-mode', editMode);
    stage.classList.toggle('is-scratch-active', editMode);
    stage.classList.toggle('is-tool-pen', editMode && tool === 'pen');
    stage.classList.toggle('is-tool-highlighter', editMode && tool === 'highlighter');
    stage.classList.toggle('is-tool-text', editMode && tool === 'text');
    stage.classList.toggle('is-tool-eraser', editMode && tool === 'eraser');
    stage.classList.toggle('is-tool-cut', editMode && tool === 'cut');
    stage.classList.toggle('is-tool-pan', editMode && tool === 'pan');
    stage.classList.toggle('has-scratch-hidden', !visible);

    cutOverlay.hidden = !(editMode && tool === 'cut');
    dockHost.hidden = !editMode;

    // Header Pen toggle button
    toggleBtn.classList.toggle('active', editMode);
    toggleBtn.classList.toggle('has-ink', anyAnn);
    toggleBtn.setAttribute('aria-pressed', String(editMode));
    const btnLbl = toggleBtn.querySelector('.scratch-toggle-lbl');
    if (btnLbl) btnLbl.textContent = editMode ? 'Đang nháp' : 'Nháp';

    // Header Eye visibility button (only shown when annotations exist and NOT actively editing)
    if (eyeBtn) {
      eyeBtn.hidden = editMode || !anyAnn;
      eyeBtn.classList.toggle('is-hidden-ink', !visible);
      eyeBtn.title = visible ? 'Ẩn tạm nét nháp để đọc đề gốc' : 'Hiện lại nét nháp đã ghi';
      eyeBtn.textContent = visible ? '👁 Ẩn nháp' : '👁‍🗨 Hiện nháp';
    }

    // Active tool buttons
    dockHost.querySelectorAll('[data-stool]').forEach(b => {
      b.classList.toggle('active', b.dataset.stool === tool);
    });

    // Active color swatches
    let matchedPreset = false;
    dockHost.querySelectorAll('[data-scolor]').forEach(b => {
      const isAct = b.dataset.scolor === color;
      b.classList.toggle('active', isAct);
      if (isAct) matchedPreset = true;
    });
    const customLabel = dockHost.querySelector('.scratch-swatch-custom');
    if (customLabel) {
      customLabel.classList.toggle('active', !matchedPreset);
      if (!matchedPreset) customLabel.style.setProperty('--sw-custom', color);
    }

    // Active size buttons
    dockHost.querySelectorAll('[data-ssize]').forEach(b => {
      b.classList.toggle('active', b.dataset.ssize === sizeId);
    });

    // Undo / Redo / Clear buttons
    const undoBtn = dockHost.querySelector('[data-sact="undo"]');
    const redoBtn = dockHost.querySelector('[data-sact="redo"]');
    const clearBtn = dockHost.querySelector('[data-sact="clear"]');
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
    if (clearBtn) clearBtn.disabled = !anyAnn;
  }

  // Bind dock clicks
  dockHost.addEventListener('click', e => {
    const toolBtn = e.target.closest('[data-stool]');
    if (toolBtn) {
      setTool(toolBtn.dataset.stool);
      return;
    }

    const colBtn = e.target.closest('[data-scolor]');
    if (colBtn) {
      color = colBtn.dataset.scolor;
      savePrefs({ color, sizeId });
      if (tool === 'eraser' || tool === 'cut' || tool === 'pan') setTool(lastDrawTool || 'pen');
      else updateToolbarUI();
      return;
    }

    const szBtn = e.target.closest('[data-ssize]');
    if (szBtn) {
      sizeId = szBtn.dataset.ssize;
      savePrefs({ color, sizeId });
      updateToolbarUI();
      return;
    }

    const actBtn = e.target.closest('[data-sact]');
    if (!actBtn) return;
    const act = actBtn.dataset.sact;
    if (act === 'undo') undo();
    else if (act === 'redo') redo();
    else if (act === 'addpad') {
      const snap = cloneDoc(doc);
      doc.extraPad = Math.min(2400, (doc.extraPad || 0) + 220);
      commitChange(snap);
      renderSlices();
      syncCanvasSizeAndRedraw();
      problemCard.scrollTo({ top: problemCard.scrollHeight, behavior: 'smooth' });
      onToast?.('Đã thêm khoảng giấy nháp trống ở cuối đề', 'ok', 1500);
    } else if (act === 'clear') {
      if (!hasAnnotations()) return;
      finishTextEditor(false);
      const snap = cloneDoc(doc);
      doc = emptyDoc();
      commitChange(snap);
      renderSlices();
      renderTextNotes();
      syncCanvasSizeAndRedraw();
      onToast?.('🗑 Đã xóa toàn bộ nháp bài này (bấm Ctrl+Z để khôi phục)', 'info', 2200);
    } else if (act === 'done') {
      setEditMode(false);
    }
  });

  const customColorInput = dockHost.querySelector('.scratch-custom-color');
  if (customColorInput) {
    customColorInput.addEventListener('input', e => {
      color = e.target.value;
      savePrefs({ color, sizeId });
      if (tool === 'eraser' || tool === 'cut' || tool === 'pan') setTool(lastDrawTool || 'pen');
      else updateToolbarUI();
    });
  }

  const onToggleClick = () => setEditMode(!editMode);
  const onEyeClick = () => setVisible(!visible);
  toggleBtn.addEventListener('click', onToggleClick);
  if (eyeBtn) eyeBtn.addEventListener('click', onEyeClick);

  // ===================== KEYBOARD SHORTCUTS (CTRL+Z / CTRL+Y / ESC) =====================
  const onKeyDown = (e) => {
    if (destroyed || !editMode) return;
    if (isTypingTarget(document.activeElement)) return;

    const key = String(e.key || '').toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;

    if (ctrl && !e.altKey && (key === 'z' || e.code === 'KeyZ')) {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) redo();
      else undo();
      return;
    }

    if (ctrl && !e.altKey && !e.shiftKey && (key === 'y' || e.code === 'KeyY')) {
      e.preventDefault();
      e.stopPropagation();
      redo();
      return;
    }

    if (e.key === 'Escape') {
      if (tool === 'cut') {
        e.preventDefault();
        e.stopPropagation();
        setTool(lastDrawTool || 'pen');
      }
      return;
    }

    if (!ctrl && !e.altKey && !e.shiftKey) {
      if (key === '1' || key === 'p') { e.preventDefault(); setTool('pen'); }
      else if (key === '2' || key === 'h') { e.preventDefault(); setTool('highlighter'); }
      else if (key === '3' || key === 't') { e.preventDefault(); setTool('text'); }
      else if (key === '4' || key === 'e') { e.preventDefault(); setTool('eraser'); }
      else if (key === '5' || key === 'c') { e.preventDefault(); setTool('cut'); }
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  // ===================== OBSERVERS (RESIZE + DARK MODE) =====================
  let resizeTimer = 0;
  const resizeObserver = new ResizeObserver(() => {
    if (destroyed) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (destroyed) return;
      if (visible && doc.cuts.length > 0) {
        renderSlices();
      }
      syncCanvasSizeAndRedraw();
    }, 32);
  });
  resizeObserver.observe(stage);
  resizeObserver.observe(originInner);

  const themeObserver = new MutationObserver(() => {
    if (destroyed) return;
    renderTextNotes();
    redrawCanvas();
  });
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // Initial mount render (show any previously saved strokes/cuts cleanly on top)
  renderSlices();
  renderTextNotes();
  syncCanvasSizeAndRedraw();
  updateToolbarUI();
  // One delayed sync after KaTeX/fonts settle
  setTimeout(() => {
    if (destroyed) return;
    if (visible && doc.cuts.length > 0) renderSlices();
    syncCanvasSizeAndRedraw();
  }, 180);

  const api = {
    isActive: () => editMode,
    setEditMode,
    setVisible,
    setTool,
    undo,
    redo,
    syncLayout: () => {
      if (destroyed) return;
      if (visible && doc.cuts.length > 0) renderSlices();
      renderTextNotes();
      syncCanvasSizeAndRedraw();
    },
    onProblemTabChanged: (tab) => {
      if (tab !== 'statement' && editMode) {
        setEditMode(false);
      }
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      finishTextEditor(true);
      clearTimeout(resizeTimer);
      if (rafDraw) cancelAnimationFrame(rafDraw);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown, true);
      toggleBtn.removeEventListener('click', onToggleClick);
      if (eyeBtn) eyeBtn.removeEventListener('click', onEyeClick);
      problemCard.classList.remove('is-scratch-mode');
    },
  };

  activeInstance = api;
  return api;
}
