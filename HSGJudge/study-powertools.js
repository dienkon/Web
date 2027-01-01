// ============================================================================
//  HSG·OJ — Practical HSG Training Powertools (100% Deterministic · Zero AI)
//  1. HSG Exam Flip-Clock Countdown Widget (default 12 . 03 . 2027, editable locally)
//  2. Random Test Case Generator (Array, Queries, Matrix, String, Tree, Graph)
//     + Local Saved Custom Test Cases per problem
//  3. Stress Tester (Chấm chéo Code chính vs Code trâu — Auto Counterexample Finder)
//  4. Custom Virtual Contest Builder (Tự ghép đề 3–4 bài bấm giờ từ 2.000 bài)
// ============================================================================

import { SKILL_TOPICS } from './topics-catalog.js?v=20270101b';
import { buildSampleDiffHtml } from './student-tools.js?v=20270101d';

const STORAGE_COUNTDOWN_KEY = 'hsgoj_exam_countdown_v1';
const STORAGE_CUSTOM_TESTS_KEY = 'hsgoj_custom_tests_v1';
const STORAGE_STRESS_BRUTE_KEY = 'hsgoj_stress_brute_v1';
const STORAGE_VCONTEST_KEY = 'hsgoj_virtual_contest_v1';

const DEFAULT_COUNTDOWN = {
  title: 'ĐẾM NGƯỢC ĐẾN NGÀY THI HỌC SINH GIỎI',
  date: '2027-03-12', // YYYY-MM-DD -> displays as 12 . 03 . 2027
  time: '00:00',      // HH:MM local time
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
}

// ============================================================================
//  1. HSG EXAM FLIP-CLOCK COUNTDOWN WIDGET
// ============================================================================
let countdownTimerId = null;

export function getCountdownConfig() {
  const saved = readJson(STORAGE_COUNTDOWN_KEY, null);
  if (saved && /^\d{4}-\d{2}-\d{2}$/.test(String(saved.date || ''))) {
    return {
      title: String(saved.title || DEFAULT_COUNTDOWN.title).trim() || DEFAULT_COUNTDOWN.title,
      date: String(saved.date),
      time: /^\d{2}:\d{2}$/.test(String(saved.time || '')) ? String(saved.time) : '00:00',
    };
  }
  return { ...DEFAULT_COUNTDOWN };
}

export function saveCountdownConfig(cfg) {
  writeJson(STORAGE_COUNTDOWN_KEY, {
    title: String(cfg?.title || DEFAULT_COUNTDOWN.title).trim() || DEFAULT_COUNTDOWN.title,
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(cfg?.date || '')) ? String(cfg.date) : DEFAULT_COUNTDOWN.date,
    time: /^\d{2}:\d{2}$/.test(String(cfg?.time || '')) ? String(cfg.time) : '00:00',
  });
}

export function destroyExamCountdown() {
  if (countdownTimerId) {
    clearInterval(countdownTimerId);
    countdownTimerId = null;
  }
}

function formatSpacedDate(isoDate) {
  const [y, m, d] = String(isoDate || '2027-03-12').split('-');
  return `${d} . ${m} . ${y}`;
}

function computeRemainingParts(isoDate, hhmm) {
  const [y, m, d] = String(isoDate || '2027-03-12').split('-').map(Number);
  const [hh, mm] = String(hhmm || '00:00').split(':').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).getTime();
  const diffMs = Math.max(0, target - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    done: diffMs <= 0,
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
}

export function mountExamCountdown(hostEl, ctx) {
  destroyExamCountdown();
  if (!hostEl) return;
  const esc = ctx.escapeHtml;
  let editOpen = false;

  const render = () => {
    destroyExamCountdown();
    const cfg = getCountdownConfig();
    const initParts = computeRemainingParts(cfg.date, cfg.time);

    hostEl.innerHTML = `
      <section class="hsg-countdown-card" aria-label="Đồng hồ đếm ngược đến ngày thi Học sinh giỏi">
        <button type="button" id="btnCountdownEdit" class="cd-edit-btn" title="Tùy chỉnh ngày thi của tỉnh/trường bạn">⚙ Đổi ngày</button>

        <div class="cd-header">
          <div class="cd-kicker">${esc(cfg.title.toUpperCase())}</div>
          <div class="cd-date-display">${esc(formatSpacedDate(cfg.date))}</div>
        </div>

        <div class="cd-tiles-row" id="cdTilesRow">
          <div class="cd-unit">
            <div class="cd-flip-card" data-cd-card="days"><span class="cd-num" id="cdDays">${initParts.days}</span></div>
            <div class="cd-unit-label">NGÀY</div>
          </div>
          <div class="cd-unit">
            <div class="cd-flip-card" data-cd-card="hours"><span class="cd-num" id="cdHours">${initParts.hours}</span></div>
            <div class="cd-unit-label">GIỜ</div>
          </div>
          <div class="cd-unit">
            <div class="cd-flip-card" data-cd-card="mins"><span class="cd-num" id="cdMins">${initParts.mins}</span></div>
            <div class="cd-unit-label">PHÚT</div>
          </div>
          <div class="cd-unit">
            <div class="cd-flip-card" data-cd-card="secs"><span class="cd-num" id="cdSecs">${initParts.secs}</span></div>
            <div class="cd-unit-label">GIÂY</div>
          </div>
        </div>

        ${initParts.done ? `<div class="cd-done-banner">🏆 Đã đến ngày thi Học Sinh Giỏi — Chúc bạn bình tĩnh, tự tin và đạt giải cao nhất!</div>` : ''}

        <div class="cd-editor-panel" id="cdEditorPanel" style="display:${editOpen ? 'flex' : 'none'};">
          <div class="cd-ed-field" style="flex:1.4;min-width:190px;">
            <label>Tên kỳ thi hiển thị</label>
            <input id="cdEditTitle" class="cd-ed-input" type="text" maxlength="60" value="${esc(cfg.title)}" />
          </div>
          <div class="cd-ed-field" style="width:150px;">
            <label>Ngày thi</label>
            <input id="cdEditDate" class="cd-ed-input" type="date" value="${esc(cfg.date)}" />
          </div>
          <div class="cd-ed-field" style="width:110px;">
            <label>Giờ bắt đầu</label>
            <input id="cdEditTime" class="cd-ed-input" type="time" value="${esc(cfg.time)}" />
          </div>
          <div class="cd-ed-actions">
            <button type="button" id="btnCdReset" class="cd-ed-btn cd-ed-ghost">Mặc định</button>
            <button type="button" id="btnCdSave" class="cd-ed-btn cd-ed-primary">Lưu</button>
          </div>
        </div>
      </section>`;

    let prev = { ...initParts };

    const updateTick = () => {
      if (!document.body.contains(hostEl)) {
        destroyExamCountdown();
        return;
      }
      const cur = computeRemainingParts(cfg.date, cfg.time);
      const map = [
        ['days', 'cdDays'],
        ['hours', 'cdHours'],
        ['mins', 'cdMins'],
        ['secs', 'cdSecs'],
      ];
      for (const [k, id] of map) {
        if (cur[k] !== prev[k]) {
          const numEl = hostEl.querySelector(`#${id}`);
          const cardEl = hostEl.querySelector(`[data-cd-card="${k}"]`);
          if (numEl) numEl.textContent = cur[k];
          if (cardEl) {
            cardEl.classList.remove('cd-tick-flip');
            void cardEl.offsetWidth;
            cardEl.classList.add('cd-tick-flip');
          }
        }
      }
      prev = cur;
    };

    countdownTimerId = setInterval(updateTick, 1000);

    hostEl.querySelector('#btnCountdownEdit')?.addEventListener('click', () => {
      editOpen = !editOpen;
      const p = hostEl.querySelector('#cdEditorPanel');
      if (p) p.style.display = editOpen ? 'flex' : 'none';
    });

    hostEl.querySelector('#btnCdReset')?.addEventListener('click', () => {
      try { localStorage.removeItem(STORAGE_COUNTDOWN_KEY); } catch (_) {}
      editOpen = false;
      ctx.showToast('↺ Đã đặt lại mốc thi mặc định 12 . 03 . 2027', 'info', 1800);
      render();
    });

    hostEl.querySelector('#btnCdSave')?.addEventListener('click', () => {
      const title = hostEl.querySelector('#cdEditTitle')?.value || DEFAULT_COUNTDOWN.title;
      const date = hostEl.querySelector('#cdEditDate')?.value || DEFAULT_COUNTDOWN.date;
      const time = hostEl.querySelector('#cdEditTime')?.value || '00:00';
      saveCountdownConfig({ title, date, time });
      editOpen = false;
      ctx.showToast(`🗓 Đã cập nhật đồng hồ đếm ngược tới ${formatSpacedDate(date)}`, 'ok', 2000);
      render();
    });
  };

  render();
}

// ============================================================================
//  2. RANDOM TEST CASE GENERATOR + LOCAL SAVED CUSTOM TEST CASES
// ============================================================================
function randInt(lo, hi) {
  const a = Math.min(lo, hi);
  const b = Math.max(lo, hi);
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

export function generateRandomTest(opts = {}) {
  const kind = opts.kind || 'array';
  const n = Math.max(1, Math.min(2000, Math.floor(Number(opts.n) || 10)));
  const m = Math.max(1, Math.min(2000, Math.floor(Number(opts.m) || 5)));
  const minV = Number.isFinite(Number(opts.minV)) ? Math.floor(Number(opts.minV)) : 1;
  const maxV = Number.isFinite(Number(opts.maxV)) ? Math.floor(Number(opts.maxV)) : 20;
  const pattern = opts.pattern || 'random';

  const genArrayValues = (len) => {
    const arr = [];
    if (pattern === 'equal') {
      const v = randInt(minV, maxV);
      for (let i = 0; i < len; i++) arr.push(v);
      return arr;
    }
    if (pattern === 'edge_big') {
      const big = 1000000000;
      for (let i = 0; i < len; i++) arr.push(big - randInt(0, 5));
      return arr;
    }
    if (pattern === 'neg_pos') {
      const span = Math.max(10, Math.abs(maxV));
      for (let i = 0; i < len; i++) arr.push(randInt(-span, span));
      return arr;
    }
    for (let i = 0; i < len; i++) arr.push(randInt(minV, maxV));
    if (pattern === 'asc') arr.sort((a, b) => a - b);
    else if (pattern === 'desc') arr.sort((a, b) => b - a);
    return arr;
  };

  if (kind === 'array') {
    const arr = genArrayValues(n);
    return `${n}\n${arr.join(' ')}`;
  }

  if (kind === 'array_k') {
    const k = randInt(Math.min(minV, maxV), Math.max(minV, maxV) * 2);
    const arr = genArrayValues(n);
    return `${n} ${k}\n${arr.join(' ')}`;
  }

  if (kind === 'array_queries') {
    const q = Math.max(1, Math.min(200, m));
    const arr = genArrayValues(n);
    const lines = [`${n} ${q}`, arr.join(' ')];
    for (let i = 0; i < q; i++) {
      const a = randInt(1, n);
      const b = randInt(1, n);
      lines.push(`${Math.min(a, b)} ${Math.max(a, b)}`);
    }
    return lines.join('\n');
  }

  if (kind === 'matrix') {
    const r = Math.max(1, Math.min(50, n));
    const c = Math.max(1, Math.min(50, m));
    const lines = [`${r} ${c}`];
    for (let i = 0; i < r; i++) {
      const row = [];
      for (let j = 0; j < c; j++) {
        row.push(pattern === 'binary' ? randInt(0, 1) : randInt(minV, maxV));
      }
      lines.push(row.join(' '));
    }
    return lines.join('\n');
  }

  if (kind === 'string') {
    const alphabet = pattern === 'small_abc'
      ? 'abc'
      : pattern === 'digits'
        ? '0123456789'
        : 'abcdefghijklmnopqrstuvwxyz';
    let s = '';
    if (pattern === 'palindrome') {
      const half = Math.ceil(n / 2);
      let left = '';
      for (let i = 0; i < half; i++) left += alphabet[randInt(0, alphabet.length - 1)];
      const right = left.slice(0, Math.floor(n / 2)).split('').reverse().join('');
      s = left + right;
    } else {
      for (let i = 0; i < n; i++) s += alphabet[randInt(0, alphabet.length - 1)];
    }
    return s;
  }

  if (kind === 'tree') {
    const nodes = Math.max(2, Math.min(200, n));
    const weighted = pattern === 'weighted';
    const lines = [`${nodes}`];
    for (let v = 2; v <= nodes; v++) {
      const u = randInt(1, v - 1);
      if (weighted) lines.push(`${u} ${v} ${randInt(Math.max(1, minV), Math.max(1, maxV))}`);
      else lines.push(`${u} ${v}`);
    }
    return lines.join('\n');
  }

  if (kind === 'graph') {
    const nodes = Math.max(2, Math.min(100, n));
    const maxEdges = Math.floor((nodes * (nodes - 1)) / 2);
    const edgesTarget = Math.max(nodes - 1, Math.min(maxEdges, Math.min(300, m)));
    const weighted = pattern === 'weighted';
    const edgeSet = new Set();
    const edges = [];
    // Ensure connectivity via random spanning tree first
    for (let v = 2; v <= nodes; v++) {
      const u = randInt(1, v - 1);
      edgeSet.add(`${u}-${v}`);
      edges.push([u, v]);
    }
    let guard = 0;
    while (edges.length < edgesTarget && guard < 2000) {
      guard++;
      let u = randInt(1, nodes);
      let v = randInt(1, nodes);
      if (u === v) continue;
      if (u > v) [u, v] = [v, u];
      const key = `${u}-${v}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([u, v]);
      }
    }
    const lines = [`${nodes} ${edges.length}`];
    for (const [u, v] of edges) {
      lines.push(weighted ? `${u} ${v} ${randInt(Math.max(1, minV), Math.max(1, maxV))}` : `${u} ${v}`);
    }
    return lines.join('\n');
  }

  return `${n}`;
}

export function getSavedCustomTests(probCode) {
  const all = readJson(STORAGE_CUSTOM_TESTS_KEY, {});
  return Array.isArray(all[probCode]) ? all[probCode] : [];
}

export function saveCustomTest(probCode, { name = '', inp = '', expected = '' }) {
  if (!probCode || !String(inp || '').trim()) return null;
  const all = readJson(STORAGE_CUSTOM_TESTS_KEY, {});
  const list = Array.isArray(all[probCode]) ? all[probCode] : [];
  const item = {
    id: 'CT_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 4),
    name: String(name || '').trim() || `Test #${list.length + 1}`,
    inp: String(inp),
    expected: String(expected || '').trim(),
  };
  list.push(item);
  if (list.length > 8) list.shift();
  all[probCode] = list;
  writeJson(STORAGE_CUSTOM_TESTS_KEY, all);
  return item;
}

export function deleteCustomTest(probCode, id) {
  const all = readJson(STORAGE_CUSTOM_TESTS_KEY, {});
  const list = Array.isArray(all[probCode]) ? all[probCode].filter(x => x.id !== id) : [];
  if (list.length) all[probCode] = list;
  else delete all[probCode];
  writeJson(STORAGE_CUSTOM_TESTS_KEY, all);
}

export function mountCustomTestTools({ prob, ctx, onLoadInput, onRunNow, hostEl, pillsHostEl }) {
  if (!hostEl || !prob) return;
  const esc = ctx.escapeHtml;
  let openMode = ''; // '' | 'gen' | 'save'

  const renderPills = () => {
    if (!pillsHostEl) return;
    const tests = getSavedCustomTests(prob.code);
    pillsHostEl.innerHTML = tests.map(t => `
      <span class="custom-test-pill" data-ct-load="${t.id}" title="${t.expected ? 'Có đáp án kỳ vọng (tự đối chiếu Diff)' : 'Test cá nhân đã lưu'}">
        <span>${esc(t.name)}${t.expected ? '✓' : ''}</span>
        <button type="button" class="ct-del" data-ct-del="${t.id}" title="Xóa test này">×</button>
      </span>`).join('');

    pillsHostEl.querySelectorAll('[data-ct-load]').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-ct-del]')) return;
        const found = getSavedCustomTests(prob.code).find(x => x.id === el.dataset.ctLoad);
        if (found) {
          onLoadInput(found.inp, found.expected);
          ctx.showToast(`📥 Đã nạp ${found.name}`, 'info', 1400);
        }
      });
    });
    pillsHostEl.querySelectorAll('[data-ct-del]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteCustomTest(prob.code, btn.dataset.ctDel);
        renderPills();
      });
    });
  };

  const renderPanel = () => {
    if (!openMode) {
      hostEl.innerHTML = '';
      hostEl.style.display = 'none';
      return;
    }
    hostEl.style.display = 'block';
    if (openMode === 'gen') {
      hostEl.innerHTML = `
        <div class="tgen-panel">
          <div class="tgen-hdr">
            <strong>🎲 Bộ Sinh Test Ngẫu Nhiên &amp; Test Biên (C++ HSG)</strong>
            <button type="button" class="btn btn-sm" id="btnCloseTgen" style="padding:1px 7px;">✕</button>
          </div>
          <div class="tgen-controls">
            <label class="tgen-field">
              <span>Dạng dữ liệu</span>
              <select id="tgenKind" class="select">
                <option value="array">Mảng 1D (N + a[1..N])</option>
                <option value="array_k">Mảng + tham số (N, K + a[])</option>
                <option value="array_queries">Mảng + Q truy vấn [L, R]</option>
                <option value="matrix">Ma trận 2D (R × C)</option>
                <option value="string">Xâu ký tự (String)</option>
                <option value="tree">Cây liên thông (N đỉnh)</option>
                <option value="graph">Đồ thị vô hướng (N, M)</option>
              </select>
            </label>
            <label class="tgen-field" style="width:76px;">
              <span>N / R</span>
              <input id="tgenN" class="input mono" type="number" min="1" max="2000" value="10" />
            </label>
            <label class="tgen-field" style="width:76px;">
              <span>Q / C / M</span>
              <input id="tgenM" class="input mono" type="number" min="1" max="2000" value="5" />
            </label>
            <label class="tgen-field" style="width:86px;">
              <span>Min giá trị</span>
              <input id="tgenMin" class="input mono" type="number" value="1" />
            </label>
            <label class="tgen-field" style="width:86px;">
              <span>Max giá trị</span>
              <input id="tgenMax" class="input mono" type="number" value="20" />
            </label>
            <label class="tgen-field">
              <span>Kiểu phân bố</span>
              <select id="tgenPattern" class="select">
                <option value="random">Ngẫu nhiên đều</option>
                <option value="asc">Tăng dần (Sorted)</option>
                <option value="desc">Giảm dần (Reverse)</option>
                <option value="equal">Toàn phần tử bằng nhau</option>
                <option value="neg_pos">Có cả số âm &amp; dương</option>
                <option value="edge_big">Biên lớn (~10⁹ tràn int)</option>
                <option value="binary">Nhị phân 0 / 1 (Ma trận)</option>
                <option value="small_abc">Bảng chữ nhỏ a..c (Xâu)</option>
                <option value="palindrome">Xâu đối xứng</option>
                <option value="digits">Chỉ chữ số 0..9</option>
                <option value="weighted">Có trọng số (Cây/Đồ thị)</option>
              </select>
            </label>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">
            <button type="button" id="btnDoGenOnly" class="btn btn-sm btn-soft">🎲 Sinh vào Input</button>
            <button type="button" id="btnDoGenAndRun" class="btn btn-sm btn-success">▶ Sinh &amp; Chạy thử ngay</button>
          </div>
        </div>`;

      const readOpts = () => ({
        kind: hostEl.querySelector('#tgenKind')?.value || 'array',
        n: hostEl.querySelector('#tgenN')?.value || 10,
        m: hostEl.querySelector('#tgenM')?.value || 5,
        minV: hostEl.querySelector('#tgenMin')?.value ?? 1,
        maxV: hostEl.querySelector('#tgenMax')?.value ?? 20,
        pattern: hostEl.querySelector('#tgenPattern')?.value || 'random',
      });
      hostEl.querySelector('#btnCloseTgen')?.addEventListener('click', () => { openMode = ''; renderPanel(); });
      hostEl.querySelector('#btnDoGenOnly')?.addEventListener('click', () => {
        onLoadInput(generateRandomTest(readOpts()), '');
        ctx.showToast('🎲 Đã sinh bộ test ngẫu nhiên vào Input!', 'ok', 1400);
      });
      hostEl.querySelector('#btnDoGenAndRun')?.addEventListener('click', () => {
        onLoadInput(generateRandomTest(readOpts()), '');
        onRunNow();
      });
    } else if (openMode === 'save') {
      hostEl.innerHTML = `
        <div class="tgen-panel">
          <div class="tgen-hdr">
            <strong>💾 Lưu Test Biên Cá Nhân cho ${esc(prob.code)}</strong>
            <button type="button" class="btn btn-sm" id="btnCloseTsave" style="padding:1px 7px;">✕</button>
          </div>
          <div style="display:grid;grid-template-columns:160px 1fr;gap:8px;align-items:start;">
            <label class="tgen-field">
              <span>Tên test (vd: n=1, số âm)</span>
              <input id="tsaveName" class="input" type="text" placeholder="Test biên #1" maxlength="24" />
            </label>
            <label class="tgen-field">
              <span>Đáp án kỳ vọng (tuỳ chọn — để tự đối chiếu Diff)</span>
              <textarea id="tsaveExp" class="input mono" rows="2" placeholder="Để trống nếu chỉ cần lưu Input..."></textarea>
            </label>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px;">
            <button type="button" id="btnDoSaveCustomTest" class="btn btn-sm btn-primary">💾 Lưu vào danh sách test bài này</button>
          </div>
        </div>`;
      hostEl.querySelector('#btnCloseTsave')?.addEventListener('click', () => { openMode = ''; renderPanel(); });
      hostEl.querySelector('#btnDoSaveCustomTest')?.addEventListener('click', () => {
        const curInp = document.getElementById('customInTa')?.value || '';
        if (!curInp.trim()) {
          ctx.showToast('Input đang trống — hãy nhập hoặc sinh Input trước!', 'warn', 1800);
          return;
        }
        const saved = saveCustomTest(prob.code, {
          name: hostEl.querySelector('#tsaveName')?.value || '',
          inp: curInp,
          expected: hostEl.querySelector('#tsaveExp')?.value || '',
        });
        if (saved) {
          ctx.showToast(`💾 Đã lưu "${saved.name}" cho bài ${prob.code}`, 'ok', 1600);
          openMode = '';
          renderPanel();
          renderPills();
        }
      });
    }
  };

  renderPills();
  return {
    toggleGenerator() {
      openMode = openMode === 'gen' ? '' : 'gen';
      renderPanel();
    },
    toggleSaveForm() {
      openMode = openMode === 'save' ? '' : 'save';
      renderPanel();
    },
    refreshPills: renderPills,
  };
}

// ============================================================================
//  3. STRESS TESTER (CHẤM CHÉO CODE CHÍNH vs CODE TRÂU)
// ============================================================================
function getSavedBruteCode(probCode) {
  const all = readJson(STORAGE_STRESS_BRUTE_KEY, {});
  return String(all[probCode] || '');
}

function saveBruteCode(probCode, code) {
  const all = readJson(STORAGE_STRESS_BRUTE_KEY, {});
  if (String(code || '').trim()) all[probCode] = String(code);
  else delete all[probCode];
  // Cap to 25 problems
  const keys = Object.keys(all);
  if (keys.length > 25) delete all[keys[0]];
  writeJson(STORAGE_STRESS_BRUTE_KEY, all);
}

const DEFAULT_BRUTE_SKELETON = `#include <bits/stdc++.h>
using namespace std;

// Viết nhanh Code Trâu (duyệt O(N^2) / O(2^N) chắc chắn đúng với N nhỏ)
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    return 0;
}`;

export function mountStressTestPanel({ hostEl, prob, ctx, getMainCode, runCppCode, compareTokens, onLoadCounterexample }) {
  if (!hostEl || !prob) return;
  const esc = ctx.escapeHtml;
  const savedBrute = getSavedBruteCode(prob.code) || DEFAULT_BRUTE_SKELETON;
  let aborted = false;
  let running = false;

  hostEl.innerHTML = `
    <div class="stress-wrap">
      <div class="stress-intro">
        <strong>⚔️ Chấm Chéo (Stress Test) — Tự động tìm test phản ví dụ</strong>
        <span>So sánh <strong>Code chính (đang viết)</strong> với <strong>Code trâu (O(N²) đơn giản)</strong> trên nhiều bộ test nhỏ ngẫu nhiên. Dừng ngay lập tức khi phát hiện test có kết quả lệch nhau!</span>
      </div>

      <div class="stress-grid">
        <div class="stress-col">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;white-space:nowrap;">
            <strong style="font-size:11.8px;color:var(--text-strong);">CODE TRÂU (BRUTE-FORCE)</strong>
            <span style="font-size:11px;color:var(--text-muted);">Tự lưu cục bộ</span>
          </div>
          <textarea id="stressBruteTa" class="stress-code-ta mono" spellcheck="false">${esc(savedBrute)}</textarea>
        </div>

        <div class="stress-col">
          <strong style="font-size:12px;color:var(--text-strong);display:block;margin-bottom:6px;">CẤU HÌNH SINH TEST CHẤM CHÉO</strong>
          <div class="stress-form-grid">
            <label class="tgen-field">
              <span>Dạng Input</span>
              <select id="stKind" class="select">
                <option value="array">Mảng 1D (N + a[])</option>
                <option value="array_k">Mảng + K (N K + a[])</option>
                <option value="array_queries">Mảng + Q truy vấn [L, R]</option>
                <option value="matrix">Ma trận 2D (R × C)</option>
                <option value="string">Xâu ký tự</option>
                <option value="tree">Cây N đỉnh</option>
                <option value="graph">Đồ thị (N, M)</option>
              </select>
            </label>
            <label class="tgen-field">
              <span>Số vòng test</span>
              <select id="stRounds" class="select">
                <option value="5" selected>5 tests (Nhanh)</option>
                <option value="10">10 tests</option>
                <option value="20">20 tests</option>
              </select>
            </label>
            <label class="tgen-field">
              <span>N tối đa</span>
              <input id="stN" class="input mono" type="number" min="1" max="50" value="8" />
            </label>
            <label class="tgen-field">
              <span>Q / C / M</span>
              <input id="stM" class="input mono" type="number" min="1" max="50" value="5" />
            </label>
            <label class="tgen-field">
              <span>Min</span>
              <input id="stMin" class="input mono" type="number" value="-5" />
            </label>
            <label class="tgen-field">
              <span>Max</span>
              <input id="stMax" class="input mono" type="number" value="15" />
            </label>
          </div>
          <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
            <button type="button" id="btnStartStress" class="btn btn-sm btn-primary">⚔️ Bắt đầu Stress Test</button>
            <button type="button" id="btnStopStress" class="btn btn-sm btn-danger" style="display:none;">⏹ Dừng</button>
          </div>
        </div>
      </div>

      <div id="stressResultHost" style="margin-top:10px;"></div>
    </div>`;

  const bruteTa = hostEl.querySelector('#stressBruteTa');
  const startBtn = hostEl.querySelector('#btnStartStress');
  const stopBtn = hostEl.querySelector('#btnStopStress');
  const resHost = hostEl.querySelector('#stressResultHost');

  bruteTa?.addEventListener('input', () => {
    saveBruteCode(prob.code, bruteTa.value);
  });

  stopBtn?.addEventListener('click', () => {
    aborted = true;
    stopBtn.disabled = true;
    stopBtn.textContent = 'Đang dừng...';
  });

  startBtn?.addEventListener('click', async () => {
    if (running) return;
    const mainCode = getMainCode();
    const bruteCode = bruteTa?.value || '';
    if (!mainCode.trim() || !bruteCode.trim()) {
      ctx.showToast('Cần có cả Code chính và Code trâu để chấm chéo!', 'warn', 2000);
      return;
    }

    running = true;
    aborted = false;
    startBtn.disabled = true;
    stopBtn.style.display = 'inline-flex';
    stopBtn.disabled = false;
    stopBtn.textContent = '⏹ Dừng';

    const rounds = Math.max(1, Math.min(25, Number(hostEl.querySelector('#stRounds')?.value) || 5));
    const maxN = Math.max(1, Math.min(50, Number(hostEl.querySelector('#stN')?.value) || 8));
    const mVal = Math.max(1, Math.min(50, Number(hostEl.querySelector('#stM')?.value) || 5));
    const minV = Number(hostEl.querySelector('#stMin')?.value ?? -5);
    const maxV = Number(hostEl.querySelector('#stMax')?.value ?? 15);
    const kind = hostEl.querySelector('#stKind')?.value || 'array';

    const logRows = [];
    const renderProgress = (bannerHtml) => {
      resHost.innerHTML = `${bannerHtml}${logRows.length ? `<div class="stress-log mono">${logRows.join('')}</div>` : ''}`;
    };

    try {
      let failed = false;
      for (let t = 1; t <= rounds; t++) {
        if (aborted) {
          renderProgress(`<div class="callout"><div class="callout-title">⏹ Đã dừng Stress Test tại test #${t - 1}/${rounds}.</div></div>`);
          break;
        }
        const curN = t === 1 ? Math.min(maxN, 3) : randInt(1, maxN);
        const pattern = t === 2 ? 'equal' : (t === 3 ? 'asc' : 'random');
        const testInp = generateRandomTest({ kind, n: curN, m: mVal, minV, maxV, pattern });

        renderProgress(`<div class="stress-running">⏳ Đang chấm chéo Test #${t} / ${rounds} (N = ${curN})...</div>`);

        const [rMain, rBrute] = await Promise.all([
          runCppCode(mainCode, testInp),
          runCppCode(bruteCode, testInp),
        ]);

        if (rMain.status === 'CE' || rBrute.status === 'CE') {
          const who = rMain.status === 'CE' ? 'Code chính' : 'Code trâu';
          const log = rMain.status === 'CE' ? rMain.compileLog : rBrute.compileLog;
          resHost.innerHTML = `
            <div class="diff-fail-box">
              <div class="diff-fail-hdr">❌ Lỗi biên dịch (CE) ở ${who}</div>
              <pre class="snippet-pre" style="margin-top:6px;">${esc(log || 'Compilation Error')}</pre>
            </div>`;
          failed = true;
          break;
        }

        if (rMain.status !== 'OK' || rBrute.status !== 'OK') {
          resHost.innerHTML = `
            <div class="diff-fail-box">
              <div class="diff-fail-hdr">⚠ Lỗi thực thi tại Test #${t}: Code chính [${esc(rMain.status)}] · Code trâu [${esc(rBrute.status)}]</div>
              <div style="margin-top:6px;"><strong>Input gây lỗi:</strong></div>
              <pre class="snippet-pre">${esc(testInp)}</pre>
              <button type="button" id="btnLoadStressFail" class="btn btn-sm btn-primary" style="margin-top:6px;">📥 Nạp test này vào Chạy thử</button>
            </div>`;
          resHost.querySelector('#btnLoadStressFail')?.addEventListener('click', () => onLoadCounterexample(testInp));
          failed = true;
          break;
        }

        const cmp = compareTokens(rBrute.output || '', rMain.output || '');
        if (!cmp.ok) {
          const diff = buildSampleDiffHtml(rBrute.output || '', rMain.output || '', esc);
          resHost.innerHTML = `
            <div class="stress-found-box">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                <strong style="color:var(--danger);font-size:13.5px;">🎯 ĐÃ TÌM RA PHẢN VÍ DỤ TẠI TEST #${t}!</strong>
                <div style="display:flex;gap:6px;">
                  <button type="button" id="btnCopyStressInp" class="btn btn-sm">📋 Copy Input</button>
                  <button type="button" id="btnLoadStressFail" class="btn btn-sm btn-primary">📥 Nạp vào Chạy thử</button>
                </div>
              </div>
              <div style="font-size:11.5px;font-weight:700;color:var(--text-muted);margin-bottom:3px;">INPUT PHẢN VÍ DỤ:</div>
              <pre class="snippet-pre" style="margin-bottom:8px;max-height:140px;overflow:auto;">${esc(testInp)}</pre>
              <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:4px;">Đối chiếu: <strong>Expected = Code trâu</strong> · <strong>Actual = Code chính</strong></div>
              ${diff.html}
            </div>`;
          resHost.querySelector('#btnCopyStressInp')?.addEventListener('click', () => {
            navigator.clipboard?.writeText(testInp);
            ctx.showToast('📋 Đã copy Input phản ví dụ!', 'ok', 1500);
          });
          resHost.querySelector('#btnLoadStressFail')?.addEventListener('click', () => onLoadCounterexample(testInp));
          failed = true;
          break;
        }

        logRows.push(`<div class="st-pass-row">✔ Test #${String(t).padStart(2, '0')}: Khớp hoàn toàn (Chính ${rMain.timeMs}ms · Trâu ${rBrute.timeMs}ms)</div>`);
      }

      if (!failed && !aborted) {
        renderProgress(`<div class="diff-ok-banner">🎉 Xuất sắc! Code chính khớp 100% với Code trâu qua cả ${rounds}/${rounds} test ngẫu nhiên!</div>`);
      }
    } catch (err) {
      resHost.innerHTML = `<div class="err-text">Lỗi khi chạy Stress Test: ${esc(err.message)}</div>`;
    } finally {
      running = false;
      startBtn.disabled = false;
      stopBtn.style.display = 'none';
    }
  });
}

// ============================================================================
//  4. CUSTOM VIRTUAL CONTEST BUILDER (TỰ GHÉP ĐỀ THI THỬ TỪ 2.000 BÀI)
// ============================================================================
export function getActiveVirtualContest() {
  const vc = readJson(STORAGE_VCONTEST_KEY, null);
  if (!vc || !Array.isArray(vc.problems) || !vc.problems.length) return null;
  if (vc.endAt && Date.now() > vc.endAt + 3600000) return null; // expired > 1h ago
  return vc;
}

export function clearActiveVirtualContest() {
  try { localStorage.removeItem(STORAGE_VCONTEST_KEY); } catch (_) {}
}

export function createVirtualContest({ title, problems, durationMin }) {
  const vc = {
    id: 'VC_' + Date.now().toString(36),
    title: title || 'Đề thi thử tự ghép',
    problems: problems.map(p => ({ code: p.code, name: p.name, rating: p.rating })),
    startedAt: Date.now(),
    endAt: Date.now() + Math.max(15, Number(durationMin) || 120) * 60 * 1000,
    durationMin: Math.max(15, Number(durationMin) || 120),
  };
  writeJson(STORAGE_VCONTEST_KEY, vc);
  return vc;
}

export function pickVirtualContestProblems(catalog, isSolvedFn, { count = 3, topicId = 'ALL', onlyUnsolved = true } = {}) {
  let pool = (catalog?.allProblems || []).slice();
  if (topicId && topicId !== 'ALL') {
    pool = (catalog?.problemsByTopic?.get(topicId) || []).slice();
  }
  if (onlyUnsolved) {
    const unsolved = pool.filter(p => !isSolvedFn(p.code));
    if (unsolved.length >= count) pool = unsolved;
  }
  if (pool.length <= count) return pool.sort((a, b) => a.rating - b.rating);

  // Sort by rating and pick 1 from each bucket (Easy -> Medium -> Hard!)
  pool.sort((a, b) => a.rating - b.rating);
  const picked = [];
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const lo = Math.floor((i * pool.length) / count);
    const hi = Math.max(lo + 1, Math.floor(((i + 1) * pool.length) / count));
    const slice = pool.slice(lo, hi).filter(p => !used.has(p.code));
    if (slice.length) {
      const ch = slice[Math.floor(Math.random() * slice.length)];
      used.add(ch.code);
      picked.push(ch);
    }
  }
  return picked.sort((a, b) => a.rating - b.rating);
}

export function renderVirtualContestCardHtml(ctx) {
  const esc = ctx.escapeHtml;
  const active = getActiveVirtualContest();
  const readyTopics = SKILL_TOPICS.filter(t => t.ready);

  const activeHtml = active ? `
    <div class="vc-active-banner">
      <div>
        <strong style="color:var(--primary);">⏱ Đang làm Đề Tự Ghép: ${esc(active.title)}</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          ${active.problems.map((p, idx) => {
            const ac = ctx.isProblemSolved(p.code);
            return `<a href="#/problem/${p.code}" class="prob-pill${ac ? ' ac' : ''}">${ac ? '✓' : `B${idx + 1}`} <span class="mono">${esc(p.code)}</span></a>`;
          }).join('')}
        </div>
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        <button type="button" id="btnExportVcPdf" class="btn btn-sm btn-soft" title="Xuất toàn bộ Đề Tự Ghép ra file PDF A4">📄 Xuất PDF</button>
        <a href="#/problem/${active.problems[0].code}" class="btn btn-sm btn-primary">Tiếp tục làm →</a>
        <button type="button" id="btnEndVirtualContest" class="btn btn-sm">Kết thúc đề</button>
      </div>
    </div>` : '';

  return `
    <div class="card vc-builder-card">
      <div class="card-hdr">
        <div>
          <h2 class="card-title">🎯 Tự Ghép Đề Thi Thử Ngẫu Nhiên (Virtual Contest)</h2>
          <div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">
            Hệ thống tự bốc 3 hoặc 4 bài chưa AC theo thang độ khó tăng dần (Dễ → Trung bình → Khó) từ kho ${(ctx.getProblemCatalog?.()?.allProblems?.length || 2000).toLocaleString('vi-VN')} bài để bạn luyện thi bấm giờ!
          </div>
        </div>
      </div>
      ${activeHtml}
      <div class="vc-controls-row">
        <label class="tgen-field" style="flex:1.4;min-width:180px;">
          <span>Chủ đề luyện tập</span>
          <select id="vcTopicSel" class="select">
            <option value="ALL">Tổng hợp mọi dạng bài HSG (Chuẩn đề tỉnh)</option>
            ${readyTopics.map(t => `<option value="${t.id}">${t.icon} ${esc(t.name)}</option>`).join('')}
          </select>
        </label>
        <label class="tgen-field" style="width:120px;">
          <span>Số lượng bài</span>
          <select id="vcCountSel" class="select">
            <option value="3" selected>3 bài (Chuẩn)</option>
            <option value="4">4 bài</option>
          </select>
        </label>
        <label class="tgen-field" style="width:130px;">
          <span>Thời gian</span>
          <select id="vcDurSel" class="select">
            <option value="90">90 phút</option>
            <option value="120">120 phút</option>
            <option value="180" selected>180 phút</option>
          </select>
        </label>
        <button type="button" id="btnGenerateVirtualContest" class="btn btn-primary" style="align-self:flex-end;">🚀 Tạo đề &amp; Bấm giờ ngay</button>
      </div>
    </div>`;
}
