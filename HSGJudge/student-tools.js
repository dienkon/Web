// ============================================================================
//  HSG·OJ — Student Study & IDE Superpowers Module
//  - Bookmarks (Lưu bài ôn lại) + Personal Problem Notes (Ghi chú lời giải)
//  - Topic Theory Checklist (Đánh dấu đã học lý thuyết dạng bài)
//  - HSG C++17 Algorithm Snippet Library (whitelisted from Anti-AI paste guard)
//  - Global Command Palette (Ctrl + K) across 1,390+ problems, 19 topics & 63 provinces
//  - Interactive Big-O Complexity & RAM Limit Estimator for HSG contests
//  - Visual Sample Diff Comparator & Problem Practice Stopwatch
// ============================================================================

import {
  SKILL_TOPICS,
  SKILL_TOPICS_MAP,
  VIETNAM_63_PROVINCES,
  normalizeViSearch,
} from './topics-catalog.js?v=20270101b';

const STORAGE_BOOKMARKS_KEY = 'hsgoj_bookmarks_v1';
const STORAGE_NOTES_KEY = 'hsgoj_prob_notes_v1';
const STORAGE_THEORY_CHK_KEY = 'hsgoj_topic_theory_v1';
const STORAGE_DAILY_GOAL_KEY = 'hsgoj_daily_goal_v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (_) {}
}

// --------------------- Bookmarks, Notes & Topic Theory Checks ---------------------
let bookmarksCache = new Set(readJson(STORAGE_BOOKMARKS_KEY, []));
let notesCache = readJson(STORAGE_NOTES_KEY, {});
let theoryCache = readJson(STORAGE_THEORY_CHK_KEY, {});

export function getBookmarksSet() {
  return bookmarksCache;
}

export function isBookmarked(probCode) {
  return bookmarksCache.has(String(probCode || ''));
}

export function toggleBookmark(probCode) {
  const code = String(probCode || '');
  if (!code) return false;
  if (bookmarksCache.has(code)) bookmarksCache.delete(code);
  else bookmarksCache.add(code);
  writeJson(STORAGE_BOOKMARKS_KEY, Array.from(bookmarksCache));
  return bookmarksCache.has(code);
}

export function getProblemNote(probCode) {
  return String(notesCache[String(probCode || '')] || '');
}

export function saveProblemNote(probCode, text) {
  const code = String(probCode || '');
  if (!code) return;
  const trimmed = String(text || '').slice(0, 6000);
  if (trimmed.trim()) notesCache[code] = trimmed;
  else delete notesCache[code];
  writeJson(STORAGE_NOTES_KEY, notesCache);
}

export function hasProblemNote(probCode) {
  return Boolean(notesCache[String(probCode || '')]?.trim());
}

export function getNotedCodesSet() {
  return new Set(Object.keys(notesCache).filter(k => notesCache[k]?.trim()));
}

export function isTopicTheoryChecked(topicId) {
  return Boolean(theoryCache[String(topicId || '')]);
}

export function setTopicTheoryChecked(topicId, checked) {
  const id = String(topicId || '');
  if (!id) return;
  if (checked) theoryCache[id] = true;
  else delete theoryCache[id];
  writeJson(STORAGE_THEORY_CHK_KEY, theoryCache);
}

export function getCheckedTopicsCount() {
  return Object.keys(theoryCache).filter(k => theoryCache[k]).length;
}

export function getDailyGoalTarget() {
  const n = Number(localStorage.getItem(STORAGE_DAILY_GOAL_KEY) || 3);
  return [1, 2, 3, 5, 8].includes(n) ? n : 3;
}

export function setDailyGoalTarget(n) {
  const val = [1, 2, 3, 5, 8].includes(Number(n)) ? Number(n) : 3;
  try { localStorage.setItem(STORAGE_DAILY_GOAL_KEY, String(val)); } catch (_) {}
  return val;
}

// --------------------- Lightweight 60 FPS AC Confetti Burst ---------------------
export function triggerAcConfetti() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'ac-confetti-canvas';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    const colors = ['#16a34a', '#2563eb', '#f59e0b', '#ec4899', '#8b5cf6', '#0ea5e9'];
    const parts = Array.from({ length: 48 }, () => ({
      x: w * (0.25 + Math.random() * 0.5),
      y: h * 0.28 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 10,
      vy: -4 - Math.random() * 7,
      size: 5 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
    }));

    const start = performance.now();
    const tick = (now) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.vx *= 0.99;
        p.rot += p.vrot;
        if (elapsed > 900) p.alpha = Math.max(0, p.alpha - 0.035);
        if (p.alpha > 0.02 && p.y < h + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
          ctx.restore();
        }
      }
      if (alive && elapsed < 1900) requestAnimationFrame(tick);
      else canvas.remove();
    };
    requestAnimationFrame(tick);
  } catch (_) {}
}

// --------------------- Smart Verdict Debug Coach (Non-Spoiler Assistant) ---------------------
export function buildVerdictCoachHtml(rec, codeRaw, prob, nextProb, escapeHtml) {
  if (!rec) return '';
  const v = rec.verdict;
  const code = String(codeRaw || '');

  // AC 100% Celebratory Next-Problem Bar
  if (v === 'AC') {
    return `
      <div class="coach-box coach-ac">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <strong>🎉 Xuất sắc! Bạn đã vượt qua toàn bộ ${rec.acTests}/${rec.totalTests} test (${rec.maxCpuMs}ms)!</strong>
            <div style="font-size:12px;opacity:0.9;margin-top:2px;">
              Mẹo: Ghi lại ý tưởng vào tab <strong>📝 Ghi chú</strong> hoặc đối chiếu với Code mẫu để tối ưu thêm!
            </div>
          </div>
          ${nextProb ? `<a href="#/problem/${nextProb.code}" class="btn btn-sm btn-primary">➡ Bài tiếp theo: ${escapeHtml(nextProb.alias || nextProb.code)}</a>` : ''}
        </div>
      </div>`;
  }

  // Partial-credit celebration + diagnostic tips for remaining subtasks!
  const isPartial = v === 'PARTIAL' || (v !== 'AC' && v !== 'CE' && Number(rec.earnedPoints || 0) > 0);
  const diagV = (v === 'PARTIAL' ? (rec.problem?.failVerdict || 'WA') : v);
  const subs = Array.isArray(rec.problem?.subtasks) ? rec.problem.subtasks : [];
  const fullSubsPassed = subs.filter(sr => sr.totalCount > 0 && sr.acCount === sr.totalCount).length;
  const pctEarned = Number(rec.maxPoints || 0) > 0
    ? Math.round((Number(rec.earnedPoints || 0) / Number(rec.maxPoints)) * 100)
    : 0;

  const tips = [];
  if (diagV === 'CE') {
    const log = String(rec.problem?.compileLog || '');
    if (/expected ['"]?;['"]?/i.test(log)) tips.push('Thiếu dấu chấm phẩy <code>;</code> ở cuối lệnh (kiểm tra cả dòng ngay phía trên dòng báo lỗi).');
    if (/was not declared in this scope/i.test(log)) tips.push('Biến/hàm chưa được khai báo hoặc sai chữ hoa/thường (kiểm tra phạm vi dấu ngoặc <code>{ }</code> và <code>using namespace std;</code>).');
    if (/no matching function|cannot convert/i.test(log)) tips.push('Sai kiểu tham số truyền vào hàm (ví dụ <code>max(int, long long)</code> — hãy ép cùng kiểu <code>long long</code> hoặc dùng <code>max&lt;long long&gt;(...)</code>).');
    if (/expected ['"]?\}['"]?|at end of input/i.test(log)) tips.push('Thiếu dấu đóng ngoặc nhọn <code>}</code> hoặc đóng ngoặc tròn <code>)</code>.');
    if (!tips.length) tips.push('Bấm trực tiếp vào liên kết dòng lỗi màu đỏ trong khung GCC ở trên để nhảy con trỏ thẳng tới vị trí cần sửa.');
  } else if (diagV === 'TLE') {
    if (/\bendl\b/.test(code)) tips.push('Phát hiện dùng <code>endl</code> (gây xả bộ đệm liên tục rất chậm) — đổi toàn bộ sang <code>\'\\n\'</code> để tăng tốc gấp 5–10 lần!');
    if (!/sync_with_stdio\s*\(\s*false\s*\)/.test(code)) tips.push('Chưa bật nhập xuất nhanh: thêm <code>ios::sync_with_stdio(false); cin.tie(nullptr);</code> ở đầu <code>main()</code>.');
    if (/unordered_map|unordered_set/.test(code)) tips.push('<code>unordered_map</code> có thể bị xung đột hash về $O(N^2)$ trên test lớn — thử đổi sang <code>sort</code> + <code>lower_bound</code> hoặc <code>map</code>.');
    tips.push('Kiểm tra độ phức tạp thuật toán với giới hạn N lớn nhất ở Subtask cuối (bấm nút <strong>🧮 Big-O</strong> phía trên để ước lượng nhanh).');
  } else if (diagV === 'WA') {
    const probText = `${prob?.shortLimit || ''} ${JSON.stringify(prob?.subtasksTable || '')}`;
    const hasHugeLimit = /10\^\{?(?:9|1[0-8])\}?|1000000000|MOD|10\^9\+7/i.test(probText);
    if (hasHugeLimit && !/\blong\s+long\b|\bint64_t\b|\b#define\s+int\s+long\s+long\b/.test(code)) {
      tips.push('<strong>Nguy cơ tràn số 32-bit!</strong> Đề có dữ liệu/kết quả lớn nhưng code chưa dùng <code>long long</code> — hãy đổi biến tính tổng, tích và đáp án sang <code>long long</code>.');
    }
    if (/10\^9\s*\+\s*7|1000000007/.test(probText) && !/%/.test(code)) {
      tips.push('Đề yêu cầu lấy dư theo modulo (<code>10^9 + 7</code>) nhưng code chưa thấy phép <code>%</code>.');
    }
    if (/\bfloat\b/.test(code)) tips.push('Tránh dùng <code>float</code> (độ chính xác thấp) — hãy đổi sang <code>double</code> hoặc <code>long double</code>.');
    tips.push('Kiểm tra các test biên: <code>n = 1</code>, <code>k = 0</code>, đáp án bằng <code>0</code> hoặc số âm, và dùng <strong>⚡ Chạy all VD</strong> để xem Diff từng ký tự.');
  } else if (diagV === 'RTE') {
    tips.push('Kiểm tra truy cập ngoài giới hạn mảng/vector (vd khai báo <code>a[n]</code> nhưng truy cập <code>a[n]</code> với chỉ số 1..n — nên cấp phát <code>n + 5</code>).');
    if (/\b(?:top|front|back|pop)\s*\(/.test(code)) tips.push('Kiểm tra <code>!st.empty()</code> / <code>!q.empty()</code> trước khi gọi <code>top()</code>, <code>front()</code>, <code>back()</code> hoặc <code>pop()</code>.');
    tips.push('Kiểm tra phép chia hoặc lấy dư cho <code>0</code>, và nếu khai báo mảng lớn (vd <code>ll a[1000005]</code>) hãy đặt ra ngoài <code>main()</code> (biến toàn cục) để tránh tràn Stack!');
  } else if (diagV === 'MLE') {
    tips.push('Bộ nhớ vượt 256 MB — kiểm tra lại mảng 2 chiều <code>dp[N][N]</code> (bấm <strong>🧮 Big-O</strong> để xem MB) và thử nén xuống mảng 1 chiều hoặc dùng <code>int</code>/<code>bool</code> thay vì <code>long long</code>.');
  }

  const partialBanner = isPartial ? `
    <div class="coach-box coach-partial">
      <div>
        <strong>🎯 Đã ăn ${Number(rec.earnedPoints || 0).toFixed(2)} / ${Number(rec.maxPoints || 0).toFixed(2)} điểm (${pctEarned}%${subs.length ? ` · Pass ${fullSubsPassed}/${subs.length} Subtask` : ''})!</strong>
        <div style="font-size:12px;opacity:0.92;margin-top:2px;">
          Điểm Subtask đã tự động cộng vào tổng điểm Bảng xếp hạng. Cố gắng tối ưu các test còn lại (${escapeHtml(diagV)}) để ăn trọn 100% nhé!
        </div>
      </div>
    </div>` : '';

  if (!tips.length) return partialBanner;
  return partialBanner + `
    <div class="coach-box coach-warn">
      <div class="coach-title">🩺 Gợi ý tối ưu test còn lại (${escapeHtml(diagV)} · ${rec.acTests}/${rec.totalTests} test AC):</div>
      <ul class="coach-list">${tips.map(t => `<li>${t}</li>`).join('')}</ul>
    </div>`;
}

// --------------------- HSG C++17 Technical Reference Handbook Modal ---------------------
let handbookModalEl = null;

export function openHsgHandbookModal(ctx, initialTab = 'cheatsheet') {
  if (ctx.state.realExam?.active) {
    ctx.showToast('🛡 Sổ tay tra cứu bị tắt trong Phòng Thi Thật', 'warn', 1800);
    return;
  }
  if (!handbookModalEl) {
    const el = document.createElement('div');
    el.id = 'handbookBackdrop';
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="modal" style="width:min(780px, 96vw);max-height:88vh;display:flex;flex-direction:column;">
        <div class="modal-hdr">
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">📖 Sổ Tay Tra Cứu C++17 HSG</h3>
          <button type="button" class="btn btn-sm" id="btnCloseHandbook">✕</button>
        </div>
        <div id="handbookBody" style="overflow-y:auto;padding-right:2px;"></div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) el.classList.remove('open'); });
    el.querySelector('#btnCloseHandbook').addEventListener('click', () => el.classList.remove('open'));
    handbookModalEl = el;
  }

  let activeTab = initialTab === 'reference' ? 'reference' : 'cheatsheet';

  const render = () => {
    const body = handbookModalEl.querySelector('#handbookBody');
    body.innerHTML = `
      <div class="sub-tabs" style="margin-top:0;margin-bottom:12px;">
        <button type="button" class="sub-tab ${activeTab === 'cheatsheet' ? 'active' : ''}" data-hb-tab="cheatsheet">📘 Công thức, STL &amp; Bẫy HSG</button>
        <button type="button" class="sub-tab ${activeTab === 'reference' ? 'active' : ''}" data-hb-tab="reference">📊 Bảng ASCII, Phép Bit &amp; GCC Built-in</button>
      </div>

      ${activeTab === 'cheatsheet' ? `
        <div class="hb-grid">
          <div class="hb-card">
            <h4>1. Giới hạn Kiểu Dữ Liệu C++17</h4>
            <table class="oj-table" style="font-size:12px;">
              <thead><tr><th>Kiểu</th><th>Phạm vi xấp xỉ</th><th>Kích thước</th></tr></thead>
              <tbody>
                <tr><td class="mono"><strong>int</strong></td><td class="mono">±2.1 × 10⁹</td><td class="mono">4 B</td></tr>
                <tr><td class="mono"><strong>long long</strong></td><td class="mono">±9.2 × 10¹⁸</td><td class="mono">8 B</td></tr>
                <tr><td class="mono"><strong>unsigned long long</strong></td><td class="mono">0 .. 1.8 × 10¹⁹</td><td class="mono">8 B</td></tr>
                <tr><td class="mono"><strong>double</strong></td><td class="mono">~15 chữ số chính xác</td><td class="mono">8 B</td></tr>
                <tr><td class="mono"><strong>__int128</strong></td><td class="mono">±1.7 × 10³⁸ (tính tích mod)</td><td class="mono">16 B</td></tr>
              </tbody>
            </table>
          </div>
          <div class="hb-card">
            <h4>2. Công thức Vàng hay quên</h4>
            <ul class="hb-list">
              <li><strong>Chia trần (A, B &gt; 0):</strong> <code class="inline">(A + B - 1) / B</code></li>
              <li><strong>Đồng dư số âm:</strong> <code class="inline">((x % M) + M) % M</code></li>
              <li><strong>Số bội của K trong [L, R]:</strong> <code class="inline">R / K - (L - 1) / K</code></li>
              <li><strong>Tổng 1..N (tránh tràn):</strong> <code class="inline">N % 2 == 0 ? (N/2)*(N+1) : N*((N+1)/2)</code></li>
              <li><strong>Xuất 2 chữ số thập phân:</strong> <code class="inline">cout &lt;&lt; fixed &lt;&lt; setprecision(2) &lt;&lt; ans;</code></li>
              <li><strong>Đọc hết đến cuối file (EOF):</strong> <code class="inline">while (cin &gt;&gt; x)</code></li>
            </ul>
          </div>
          <div class="hb-card">
            <h4>3. Độ phức tạp STL C++17</h4>
            <ul class="hb-list">
              <li><code class="inline">vector</code>: push_back O(1), insert/erase giữa O(N)</li>
              <li><code class="inline">sort / lower_bound</code>: O(N log N) / O(log N)</li>
              <li><code class="inline">set / multiset / map</code>: insert, erase, find O(log N)</li>
              <li><code class="inline">priority_queue</code>: push/pop O(log N), top O(1)</li>
              <li><code class="inline">deque / stack / queue</code>: push/pop đầu cuối O(1)</li>
              <li><code class="inline">bitset&lt;N&gt;</code>: phép bit toàn mảng O(N / 64)</li>
            </ul>
          </div>
          <div class="hb-card">
            <h4>4. 6 Bẫy mất điểm kinh điển thi HSG</h4>
            <ul class="hb-list">
              <li>Tràn <code class="inline">int</code> khi nhân <code class="inline">a * b</code> (nhớ viết <code class="inline">1LL * a * b</code>).</li>
              <li>Dùng <code class="inline">endl</code> trong vòng lặp lớn gây TLE → đổi thành <code class="inline">'\\n'</code>.</li>
              <li>Khai báo mảng lớn trong <code class="inline">main()</code> gây tràn Stack (RTE).</li>
              <li>Quên reset mảng/biến toàn cục giữa các test đa truy vấn <code class="inline">T</code>.</li>
              <li>Dùng <code class="inline">getline</code> sau <code class="inline">cin &gt;&gt; n</code> mà quên <code class="inline">cin.ignore()</code>.</li>
              <li>Chặt nhị phân viết <code class="inline">(l + r) / 2</code> tràn số → dùng <code class="inline">l + (r - l) / 2</code>.</li>
            </ul>
          </div>
        </div>
      ` : `
        <div class="hb-grid">
          <div class="hb-card">
            <h4>1. Mã ASCII quan trọng</h4>
            <table class="oj-table" style="font-size:12px;">
              <thead><tr><th>Ký tự</th><th>Mã ASCII</th><th>Ghi chú nhanh</th></tr></thead>
              <tbody>
                <tr><td class="mono">' ' (Space)</td><td class="mono">32</td><td>Khoảng trắng</td></tr>
                <tr><td class="mono">'0' .. '9'</td><td class="mono">48 .. 57</td><td>Số = <code class="inline">c - '0'</code></td></tr>
                <tr><td class="mono">'A' .. 'Z'</td><td class="mono">65 .. 90</td><td>Thứ tự 0..25 = <code class="inline">c - 'A'</code></td></tr>
                <tr><td class="mono">'a' .. 'z'</td><td class="mono">97 .. 122</td><td>Đổi hoa↔thường: <code class="inline">c ^ 32</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="hb-card">
            <h4>2. Mốc lũy thừa 2 hay dùng</h4>
            <table class="oj-table" style="font-size:12px;">
              <thead><tr><th>Lũy thừa</th><th>Giá trị</th><th>Ứng dụng</th></tr></thead>
              <tbody>
                <tr><td class="mono">2¹⁰</td><td class="mono">1,024</td><td>≈ 10³ · 1 KB</td></tr>
                <tr><td class="mono">2²⁰</td><td class="mono">1,048,576</td><td>≈ 10⁶ · DP Bitmask N ≤ 20</td></tr>
                <tr><td class="mono">2³⁰</td><td class="mono">1,073,741,824</td><td>≈ 1.07 × 10⁹ (gần INF int)</td></tr>
                <tr><td class="mono">2³¹ - 1</td><td class="mono">2,147,483,647</td><td><code class="inline">INT_MAX</code></td></tr>
                <tr><td class="mono">2⁶⁰</td><td class="mono">≈ 1.15 × 10¹⁸</td><td>Mốc INF an toàn cho <code class="inline">long long</code></td></tr>
              </tbody>
            </table>
          </div>
          <div class="hb-card">
            <h4>3. Thao tác Bitwise &amp; Hàm GCC Built-in</h4>
            <ul class="hb-list">
              <li><strong>Kiểm tra bit k:</strong> <code class="inline">(x &gt;&gt; k) &amp; 1</code></li>
              <li><strong>Bật / Tắt / Đảo bit k:</strong> <code class="inline">x | (1LL&lt;&lt;k)</code> · <code class="inline">x &amp; ~(1LL&lt;&lt;k)</code> · <code class="inline">x ^ (1LL&lt;&lt;k)</code></li>
              <li><strong>Bit 1 thấp nhất (Fenwick):</strong> <code class="inline">x &amp; -x</code></li>
              <li><strong>Đếm số bit 1:</strong> <code class="inline">__builtin_popcountll(x)</code></li>
              <li><strong>Vị trí bit cao nhất (⌊log₂ x⌋):</strong> <code class="inline">__lg(x)</code> hoặc <code class="inline">63 - __builtin_clzll(x)</code></li>
              <li><strong>Số bit 0 ở cuối:</strong> <code class="inline">__builtin_ctzll(x)</code></li>
            </ul>
          </div>
          <div class="hb-card">
            <h4>4. Mẫu đọc/ghi File phòng thi &amp; Comparator</h4>
            <ul class="hb-list">
              <li><strong>Đọc/ghi file chuẩn:</strong> <code class="inline">freopen("TEN.INP","r",stdin); freopen("TEN.OUT","w",stdout);</code></li>
              <li><strong>Sort giảm dần:</strong> <code class="inline">sort(a.begin(), a.end(), greater&lt;long long&gt;());</code></li>
              <li><strong>Min-Heap PQ:</strong> <code class="inline">priority_queue&lt;ll, vector&lt;ll&gt;, greater&lt;ll&gt;&gt; pq;</code></li>
              <li><strong>Đọc cả dòng:</strong> <code class="inline">string s; getline(cin &gt;&gt; ws, s);</code></li>
              <li><strong>Xóa phần tử trùng:</strong> <code class="inline">sort(all(a)); a.erase(unique(all(a)), a.end());</code></li>
            </ul>
          </div>
        </div>
      `}
    `;

    body.querySelectorAll('[data-hb-tab]').forEach(btn => {
      btn.addEventListener('click', () => { activeTab = btn.dataset.hbTab; render(); });
    });
  };

  render();
  handbookModalEl.classList.add('open');
}

// --------------------- HSG C++17 Algorithm Snippets Library ---------------------
export const HSG_CPP_SNIPPETS = [
  {
    id: 'binpow_mod',
    title: 'Lũy thừa nhị phân & Tổ hợp nCr mod 10^9+7',
    category: 'Số học & Tổ hợp',
    complexity: 'O(log N) / O(N)',
    code: `const long long MOD = 1e9 + 7;
long long binPow(long long a, long long b) {
    long long res = 1;
    a %= MOD;
    while (b > 0) {
        if (b & 1) res = (res * a) % MOD;
        a = (a * a) % MOD;
        b >>= 1;
    }
    return res;
}
long long modInv(long long x) { return binPow(x, MOD - 2); }`,
  },
  {
    id: 'sieve_spf',
    title: 'Sàng Eratosthenes & Sàng ước nguyên tố nhỏ nhất (SPF)',
    category: 'Số học & Sàng',
    complexity: 'O(N log log N)',
    code: `const int MAXV = 1000000;
int spf[MAXV + 5];
void buildSieve() {
    for (int i = 2; i <= MAXV; i++) {
        if (!spf[i]) {
            for (long long j = i; j <= MAXV; j += i)
                if (!spf[j]) spf[j] = i;
        }
    }
}`,
  },
  {
    id: 'bs_answer',
    title: 'Chặt nhị phân trên đáp án (Tìm Min / Max thỏa mãn)',
    category: 'Tìm kiếm nhị phân',
    complexity: 'O(N log(ANS))',
    code: `// Tìm giá trị LỚN NHẤT thỏa check(mid) == true
long long lo = 1, hi = 1e14, ans = 0;
while (lo <= hi) {
    long long mid = lo + (hi - lo) / 2;
    if (check(mid)) {
        ans = mid;
        lo = mid + 1;
    } else {
        hi = mid - 1;
    }
}`,
  },
  {
    id: 'prefix_2d',
    title: 'Mảng cộng dồn 2 chiều (Prefix Sum 2D)',
    category: 'Prefix & Diff',
    complexity: 'Build O(NM) · Query O(1)',
    code: `// Xây dựng (1-indexed)
vector<vector<long long>> pre(n + 1, vector<long long>(m + 1, 0));
for (int i = 1; i <= n; i++)
    for (int j = 1; j <= m; j++)
        pre[i][j] = a[i][j] + pre[i - 1][j] + pre[i][j - 1] - pre[i - 1][j - 1];

auto getSum = [&](int r1, int c1, int r2, int c2) -> long long {
    return pre[r2][c2] - pre[r1 - 1][c2] - pre[r2][c1 - 1] + pre[r1 - 1][c1 - 1];
};`,
  },
  {
    id: 'two_pointers',
    title: 'Hai con trỏ / Cửa sổ trượt độ dài thay đổi',
    category: 'Hai con trỏ',
    complexity: 'O(N)',
    code: `long long cur = 0;
int l = 1, ans = 0;
for (int r = 1; r <= n; r++) {
    cur += a[r];
    while (l <= r && cur > S) {
        cur -= a[l];
        l++;
    }
    ans = max(ans, r - l + 1);
}`,
  },
  {
    id: 'mono_deque',
    title: 'Monotonic Deque (Tìm Min đoạn trượt độ dài K)',
    category: 'Stack · Deque',
    complexity: 'O(N)',
    code: `deque<int> dq;
for (int i = 1; i <= n; i++) {
    while (!dq.empty() && a[dq.back()] >= a[i]) dq.pop_back();
    dq.push_back(i);
    if (dq.front() <= i - k) dq.pop_front();
    if (i >= k) {
        // min đoạn [i-k+1 .. i] là a[dq.front()]
    }
}`,
  },
  {
    id: 'coord_compress',
    title: 'Nén tọa độ (Coordinate Compression)',
    category: 'Sắp xếp & Nén',
    complexity: 'O(N log N)',
    code: `vector<long long> vals = a;
sort(vals.begin(), vals.end());
vals.erase(unique(vals.begin(), vals.end()), vals.end());
auto getId = [&](long long x) {
    return (int)(lower_bound(vals.begin(), vals.end(), x) - vals.begin()) + 1;
};`,
  },
  {
    id: 'lis_nlogn',
    title: 'Dãy con tăng nghiêm ngặt dài nhất (LIS O(N log N))',
    category: 'Quy hoạch động',
    complexity: 'O(N log N)',
    code: `vector<long long> tails;
for (long long x : a) {
    auto it = lower_bound(tails.begin(), tails.end(), x);
    if (it == tails.end()) tails.push_back(x);
    else *it = x;
}
int lisLen = (int)tails.size();`,
  },
  {
    id: 'dsu',
    title: 'Disjoint Set Union (DSU · Path Compression + Size)',
    category: 'Cấu trúc dữ liệu',
    complexity: 'O(α(N))',
    code: `struct DSU {
    vector<int> p, sz;
    DSU(int n) : p(n + 1), sz(n + 1, 1) { iota(p.begin(), p.end(), 0); }
    int find(int u) { return p[u] == u ? u : p[u] = find(p[u]); }
    bool unite(int u, int v) {
        u = find(u); v = find(v);
        if (u == v) return false;
        if (sz[u] < sz[v]) swap(u, v);
        p[v] = u; sz[u] += sz[v];
        return true;
    }
};`,
  },
  {
    id: 'fenwick_bit',
    title: 'Cây Fenwick (Binary Indexed Tree — Cộng điểm & Tổng tiền tố)',
    category: 'Cấu trúc dữ liệu',
    complexity: 'O(log N)',
    code: `struct Fenwick {
    int n;
    vector<long long> bit;
    Fenwick(int n) : n(n), bit(n + 1, 0) {}
    void add(int i, long long v) { for (; i <= n; i += i & -i) bit[i] += v; }
    long long sum(int i) const { long long s = 0; for (; i > 0; i -= i & -i) s += bit[i]; return s; }
    long long rangeSum(int l, int r) const { return sum(r) - sum(l - 1); }
};`,
  },
  {
    id: 'segtree_lazy',
    title: 'Segment Tree + Lazy Propagation (Cộng đoạn & Tổng đoạn)',
    category: 'Cấu trúc dữ liệu',
    complexity: 'O(log N)',
    code: `struct LazySegTree {
    int n;
    vector<long long> st, lz;
    LazySegTree(int n) : n(n), st(4 * n + 5, 0), lz(4 * n + 5, 0) {}
    void push(int id, int l, int r) {
        if (!lz[id]) return;
        int m = (l + r) >> 1;
        st[id << 1] += lz[id] * (m - l + 1); lz[id << 1] += lz[id];
        st[id << 1 | 1] += lz[id] * (r - m); lz[id << 1 | 1] += lz[id];
        lz[id] = 0;
    }
    void update(int id, int l, int r, int u, int v, long long val) {
        if (v < l || r < u) return;
        if (u <= l && r <= v) { st[id] += val * (r - l + 1); lz[id] += val; return; }
        push(id, l, r);
        int m = (l + r) >> 1;
        update(id << 1, l, m, u, v, val);
        update(id << 1 | 1, m + 1, r, u, v, val);
        st[id] = st[id << 1] + st[id << 1 | 1];
    }
    long long query(int id, int l, int r, int u, int v) {
        if (v < l || r < u) return 0;
        if (u <= l && r <= v) return st[id];
        push(id, l, r);
        int m = (l + r) >> 1;
        return query(id << 1, l, m, u, v) + query(id << 1 | 1, m + 1, r, u, v);
    }
};`,
  },
  {
    id: 'kmp_pi',
    title: 'Hàm tiền tố KMP (Prefix Function & Khớp mẫu O(N + M))',
    category: 'Thuật toán Xâu',
    complexity: 'O(N + M)',
    code: `vector<int> prefixFunction(const string &s) {
    int n = (int)s.size();
    vector<int> pi(n, 0);
    for (int i = 1; i < n; ++i) {
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) ++j;
        pi[i] = j;
    }
    return pi;
}`,
  },
  {
    id: 'rolling_hash',
    title: 'Rolling Hash (Băm chuỗi so sánh đoạn con O(1))',
    category: 'Thuật toán Xâu',
    complexity: 'Build O(N) · Query O(1)',
    code: `struct PolyHash {
    static const long long MOD = 1000000007LL, BASE = 311LL;
    vector<long long> h, p;
    PolyHash(const string &s) : h(s.size() + 1, 0), p(s.size() + 1, 1) {
        for (size_t i = 0; i < s.size(); ++i) {
            p[i + 1] = (p[i] * BASE) % MOD;
            h[i + 1] = (h[i] * BASE + (unsigned char)s[i]) % MOD;
        }
    }
    long long get(int l, int r) const { // 1-indexed [l, r]
        return (h[r] - h[l - 1] * p[r - l + 1] % MOD + MOD) % MOD;
    }
};`,
  },
  {
    id: 'matrix_exp',
    title: 'Lũy thừa Ma trận vuông K×K (Matrix Exponentiation)',
    category: 'Đỉnh cao VOI',
    complexity: 'O(K³ log N)',
    code: `const long long MOD = 1000000007LL;
using Mat = vector<vector<long long>>;
Mat mulMat(const Mat &A, const Mat &B) {
    int k = (int)A.size();
    Mat C(k, vector<long long>(k, 0));
    for (int i = 0; i < k; ++i)
        for (int t = 0; t < k; ++t) if (A[i][t])
            for (int j = 0; j < k; ++j)
                C[i][j] = (C[i][j] + A[i][t] * B[t][j]) % MOD;
    return C;
}
Mat powMat(Mat A, long long e) {
    int k = (int)A.size();
    Mat R(k, vector<long long>(k, 0));
    for (int i = 0; i < k; ++i) R[i][i] = 1;
    for (; e > 0; e >>= 1) {
        if (e & 1) R = mulMat(R, A);
        A = mulMat(A, A);
    }
    return R;
}`,
  },
];

// --------------------- Visual Sample Diff Builder ---------------------
export function buildSampleDiffHtml(expectedRaw, actualRaw, escapeHtml) {
  const expTokens = String(expectedRaw || '').trim().split(/\s+/).filter(Boolean);
  const actTokens = String(actualRaw || '').trim().split(/\s+/).filter(Boolean);
  const isMatch = expTokens.length === actTokens.length && expTokens.every((t, i) => t === actTokens[i]);

  if (isMatch) {
    return {
      ok: true,
      html: `<div class="diff-ok-banner">✅ Khớp chính xác 100% đáp án mẫu (${expTokens.length} giá trị)!</div>`,
    };
  }

  let firstDiffIdx = -1;
  const maxLen = Math.max(expTokens.length, actTokens.length);
  for (let i = 0; i < maxLen; i++) {
    if (expTokens[i] !== actTokens[i]) {
      firstDiffIdx = i;
      break;
    }
  }

  const reason = expTokens.length !== actTokens.length
    ? `Lệch số lượng giá trị: kỳ vọng ${expTokens.length}, nhận được ${actTokens.length} (khác đầu tiên ở vị trí #${firstDiffIdx + 1}).`
    : `Sai tại giá trị #${firstDiffIdx + 1}: kỳ vọng "${(expTokens[firstDiffIdx] || '').slice(0, 32)}", nhận "${(actTokens[firstDiffIdx] || '').slice(0, 32)}".`;

  const renderTokLine = (toks, other, clsWrong) => {
    const showMax = Math.min(toks.length, 40);
    const parts = [];
    for (let i = 0; i < showMax; i++) {
      const same = toks[i] === other[i];
      parts.push(`<span class="diff-tok ${same ? 'tok-ok' : clsWrong}">${escapeHtml(toks[i])}</span>`);
    }
    if (toks.length > showMax) parts.push(`<span class="diff-tok tok-more">… (+${toks.length - showMax})</span>`);
    if (!toks.length) parts.push(`<span style="color:var(--text-muted);font-style:italic;">(rỗng)</span>`);
    return parts.join(' ');
  };

  return {
    ok: false,
    html: `
      <div class="diff-fail-box">
        <div class="diff-fail-hdr">❌ Chưa khớp đáp án mẫu — ${escapeHtml(reason)}</div>
        <div class="diff-grid-2">
          <div>
            <div class="diff-col-lbl">Kỳ vọng (Expected)</div>
            <div class="diff-tok-wrap">${renderTokLine(expTokens, actTokens, 'tok-exp')}</div>
          </div>
          <div>
            <div class="diff-col-lbl">Chương trình xuất (Actual)</div>
            <div class="diff-tok-wrap">${renderTokLine(actTokens, expTokens, 'tok-act')}</div>
          </div>
        </div>
      </div>`,
  };
}

// --------------------- Global Command Palette (Ctrl + K) ---------------------
let cmdModalEl = null;

function ensureCommandPaletteDom() {
  if (cmdModalEl) return cmdModalEl;
  const el = document.createElement('div');
  el.id = 'cmdPaletteBackdrop';
  el.className = 'modal-backdrop';
  el.innerHTML = `
    <div class="modal cmd-palette-modal">
      <div class="cmd-input-row">
        <span class="cmd-search-icon">🔍</span>
        <input id="cmdPaletteInput" class="cmd-input" type="text" placeholder="Tìm nhanh 1.390 bài, 19 dạng bài, 63 tỉnh/TP không dấu (vd: ha noi, kmp, bit, dp...)" autocomplete="off" />
        <kbd class="cmd-kbd">ESC</kbd>
      </div>
      <div id="cmdPaletteList" class="cmd-list"></div>
      <div class="cmd-footer">
        <span><kbd class="cmd-kbd">↑↓</kbd> Di chuyển · <kbd class="cmd-kbd">Enter</kbd> Mở · <kbd class="cmd-kbd">Ctrl+K</kbd> Tìm nhanh mọi lúc</span>
        <span id="cmdPaletteCount" class="mono"></span>
      </div>
    </div>`;
  document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    if (e.target === el) closeCommandPalette();
  });
  cmdModalEl = el;
  return el;
}

export function closeCommandPalette() {
  if (cmdModalEl) cmdModalEl.classList.remove('open');
}

export function isCommandPaletteOpen() {
  return Boolean(cmdModalEl && cmdModalEl.classList.contains('open'));
}

export function openCommandPalette(ctx) {
  if (ctx.state.realExam?.active) {
    ctx.showToast('🛡 Tìm kiếm nhanh bị tắt trong Phòng Thi Thật', 'warn', 1800);
    return;
  }
  const el = ensureCommandPaletteDom();
  const input = el.querySelector('#cmdPaletteInput');
  const listHost = el.querySelector('#cmdPaletteList');
  const countEl = el.querySelector('#cmdPaletteCount');
  const esc = ctx.escapeHtml;
  const catalog = ctx.getProblemCatalog();

  let activeIdx = 0;
  let currentItems = [];

  const quickActions = [
    { kind: 'action', icon: '🗺', title: 'Mở Bản đồ Cây Kỹ Năng HSG (Skill Tree)', sub: '19/19 nhánh thuật toán đã mở hoàn chỉnh', run: () => ctx.navigate('#/map') },
    { kind: 'action', icon: '🏛', title: 'Khám phá Đề HSG 63 Tỉnh/TP Việt Nam', sub: `${catalog.provincialCount || 320} bài trích đề chính thức từ đủ ${catalog.provincesCoveredCount || 63}/63 tỉnh/thành`, run: () => ctx.openProblemsetProvinces?.() },
    { kind: 'action', icon: '📋', title: 'Mở Danh sách 19 Dạng bài & Checklist', sub: `Lọc ${catalog.allProblems.length} bài theo 19 dạng thuật toán`, run: () => ctx.openProblemsetChecklist() },
    { kind: 'action', icon: '🎲', title: 'Chọn ngẫu nhiên 1 bài phù hợp trình độ', sub: 'Chưa AC · Gần mức ELO hiện tại', run: () => ctx.pickRandomUnsolvedProblem() },
    { kind: 'action', icon: '📄', title: 'Cài đặt Code Mẫu Mặc Định (Lưu trên máy)', sub: 'Tùy chỉnh khung C++17 nạp sẵn cho mọi bài tập', run: () => ctx.openCustomTemplateSettings?.() },
    { kind: 'action', icon: '🧮', title: 'Mở Máy tính Độ phức tạp & Bộ nhớ C++', sub: 'Kiểm tra Big-O & MB theo giới hạn N', run: () => openComplexityCalculatorModal(ctx) },
    { kind: 'action', icon: '📖', title: 'Mở Sổ tay Tra cứu C++17 HSG', sub: 'Kiểu dữ liệu, công thức, STL, ASCII & phép Bit', run: () => openHsgHandbookModal(ctx, 'cheatsheet') },
    { kind: 'action', icon: '🎯', title: 'Tự ghép Đề thi thử bấm giờ (Virtual Contest)', sub: `Bốc ngẫu nhiên 3–4 bài theo độ khó từ ${catalog.allProblems.length} bài`, run: () => ctx.navigate('#/contests') },
    { kind: 'action', icon: '⭐', title: 'Xem các bài tập đã lưu (Bookmarks)', sub: `${bookmarksCache.size} bài đã đánh dấu ôn lại`, run: () => ctx.openProblemsetBookmarks() },
    { kind: 'action', icon: '🌗', title: 'Chuyển giao diện Sáng / Tối', sub: 'Đổi nhanh theme Light / Dracula Dark', run: () => document.getElementById('btnThemeToggle')?.click() },
  ];

  const renderList = (queryRaw) => {
    const q = String(queryRaw || '').trim().toLowerCase();
    const qNorm = normalizeViSearch(queryRaw);
    const results = [];

    if (!qNorm) {
      // Show quick actions + top topics + bookmarked problems
      for (const act of quickActions) results.push(act);
      for (const t of SKILL_TOPICS.filter(x => x.ready).slice(0, 6)) {
        const cnt = (catalog.problemsByTopic.get(t.id) || []).length;
        results.push({
          kind: 'topic',
          icon: t.icon,
          title: `Dạng bài: ${t.name}`,
          sub: `${cnt} bài · Rate ${t.eloRange}`,
          run: () => ctx.openProblemsetWithTopic(t.id),
        });
      }
    } else {
      // 1. Matching quick actions (diacritic-insensitive)
      for (const act of quickActions) {
        if (normalizeViSearch(`${act.title} ${act.sub}`).includes(qNorm)) results.push(act);
      }
      // 2. Matching Vietnam 63 Provinces
      for (const prov of VIETNAM_63_PROVINCES) {
        if (normalizeViSearch(prov).includes(qNorm)) {
          const list = catalog.problemsByProvince?.get(prov) || [];
          const acCnt = list.filter(p => ctx.isProblemSolved(p.code)).length;
          results.push({
            kind: 'province',
            icon: '🏛',
            title: `Tỉnh/TP: ${prov}`,
            sub: `${list.length} bài trích đề HSG chính thức · Đã AC ${acCnt}/${list.length}`,
            badge: '63 Tỉnh',
            run: () => ctx.openProblemsetWithProvince?.(prov),
          });
        }
      }
      // 3. Matching topics (diacritic-insensitive)
      for (const t of SKILL_TOPICS) {
        const hay = normalizeViSearch(`${t.name} ${t.shortName} ${t.desc} ${(t.tagKeywords || []).join(' ')}`);
        if (hay.includes(qNorm)) {
          const cnt = (catalog.problemsByTopic.get(t.id) || []).length;
          results.push({
            kind: 'topic',
            icon: t.icon,
            title: `Dạng bài: ${t.name}`,
            sub: `${cnt} bài · Rate ${t.eloRange} · Mở trong Kho bài`,
            run: () => ctx.openProblemsetWithTopic(t.id),
          });
        }
      }
      // 4. Matching problems (alias & code exact/prefix matches ranked first, diacritic-insensitive!)
      const probMatches = [];
      for (const p of catalog.allProblems) {
        const codeL = p.code.toLowerCase();
        const aliasL = (p.alias || p.code).toLowerCase();
        const nameNorm = normalizeViSearch(p.name);
        if (aliasL === q || codeL === q) probMatches.push({ p, rank: 0 });
        else if (aliasL.startsWith(q) || codeL.startsWith(q)) probMatches.push({ p, rank: 1 });
        else if (nameNorm.includes(qNorm)) probMatches.push({ p, rank: 2 });
        else if ((p.searchHayNorm || p.searchHay).includes(qNorm)) probMatches.push({ p, rank: 3 });
      }
      probMatches.sort((a, b) => a.rank - b.rank || a.p.rating - b.p.rating);
      for (const { p } of probMatches.slice(0, 22)) {
        const ac = ctx.isProblemSolved(p.code);
        const dc = p.alias || p.code;
        results.push({
          kind: 'problem',
          icon: ac ? '✅' : (p.sourceExam ? '📜' : (p.kind === 'exam' ? '📝' : '📘')),
          title: `${dc} — ${p.name}`,
          sub: `${p.sourceExam ? `${p.sourceExam} · ` : `${p.sourceLabel} · `}Rate ${p.rating} · ${(p.tags || []).slice(0, 3).join(', ')}`,
          badge: ac ? 'AC' : String(p.rating),
          run: () => ctx.navigate(`#/problem/${p.code}`),
        });
      }
    }

    currentItems = results.slice(0, 30);
    activeIdx = Math.min(activeIdx, Math.max(0, currentItems.length - 1));
    if (countEl) countEl.textContent = `${currentItems.length} kết quả`;

    listHost.innerHTML = currentItems.length
      ? currentItems.map((it, idx) => `
          <button type="button" class="cmd-item ${idx === activeIdx ? 'active' : ''}" data-cmd-idx="${idx}">
            <span class="cmd-item-icon">${it.icon}</span>
            <span class="cmd-item-main">
              <span class="cmd-item-title">${esc(it.title)}</span>
              <span class="cmd-item-sub">${esc(it.sub)}</span>
            </span>
            <span class="cmd-item-tag">${it.kind === 'topic' ? 'Dạng bài' : (it.kind === 'action' ? 'Lệnh' : (it.badge || 'Bài tập'))}</span>
          </button>`).join('')
      : `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:13px;">Không tìm thấy bài tập hay dạng bài nào khớp "<strong>${esc(q)}</strong>".</div>`;

    listHost.querySelectorAll('[data-cmd-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = currentItems[Number(btn.dataset.cmdIdx)];
        closeCommandPalette();
        item?.run();
      });
      btn.addEventListener('mouseenter', () => {
        activeIdx = Number(btn.dataset.cmdIdx);
        listHost.querySelectorAll('[data-cmd-idx]').forEach((b, i) => b.classList.toggle('active', i === activeIdx));
      });
    });
  };

  input.value = '';
  el.classList.add('open');
  renderList('');
  setTimeout(() => input.focus(), 20);

  input.oninput = () => {
    activeIdx = 0;
    renderList(input.value);
  };
  input.onkeydown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentItems.length) {
        activeIdx = (activeIdx + 1) % currentItems.length;
        listHost.querySelectorAll('[data-cmd-idx]').forEach((b, i) => b.classList.toggle('active', i === activeIdx));
        listHost.querySelector('.cmd-item.active')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentItems.length) {
        activeIdx = (activeIdx - 1 + currentItems.length) % currentItems.length;
        listHost.querySelectorAll('[data-cmd-idx]').forEach((b, i) => b.classList.toggle('active', i === activeIdx));
        listHost.querySelector('.cmd-item.active')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = currentItems[activeIdx];
      if (item) {
        closeCommandPalette();
        item.run();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
    }
  };
}

// --------------------- Interactive Big-O Complexity & Memory Estimator ---------------------
let compModalEl = null;

export function openComplexityCalculatorModal(ctx) {
  if (!compModalEl) {
    const el = document.createElement('div');
    el.id = 'complexityCalcBackdrop';
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="modal" style="width:min(640px, 96vw);">
        <div class="modal-hdr">
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">🧮 Máy tính Độ phức tạp &amp; Bộ nhớ C++17 (Tránh TLE / MLE)</h3>
          <button type="button" class="btn btn-sm" id="btnCloseCompCalc">✕</button>
        </div>
        <div id="compCalcBody"></div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) el.classList.remove('open'); });
    el.querySelector('#btnCloseCompCalc').addEventListener('click', () => el.classList.remove('open'));
    compModalEl = el;
  }

  let curN = 100000;
  let curTl = 1.0;

  const presets = [
    { label: '12', val: 12 },
    { label: '20', val: 20 },
    { label: '500', val: 500 },
    { label: '5000', val: 5000 },
    { label: '10⁵', val: 100000 },
    { label: '10⁶', val: 1000000 },
    { label: '10⁷', val: 10000000 },
    { label: '10⁹', val: 1000000000 },
    { label: '10¹⁸', val: 1e18 },
  ];

  const render = () => {
    const body = compModalEl.querySelector('#compCalcBody');
    const opsBudget = curTl * 1e8; // ~10^8 C++ ops / sec (-O2)
    const log2N = Math.max(1, Math.log2(Math.max(2, curN)));

    const rows = [
      { name: 'O(1) / O(log N)', ops: log2N, algos: 'Công thức toán, Lũy thừa nhị phân, Chặt nhị phân' },
      { name: 'O(√N)', ops: Math.sqrt(curN), algos: 'Duyệt ước số, Kiểm tra nguyên tố, Chia căn' },
      { name: 'O(N)', ops: curN, algos: 'Prefix Sum, Hai con trỏ, Monotonic Stack/Deque, DP 1D' },
      { name: 'O(N log N)', ops: curN * log2N, algos: 'Sort, Binary Search, STL set/map, BIT, SegTree, LIS' },
      { name: 'O(N √N)', ops: curN * Math.sqrt(curN), algos: 'Mo’s Algorithm, Chia khối (Sqrt Decomposition)' },
      { name: 'O(N²)', ops: curN * curN, algos: 'DP 2D, LCS, Edit Distance, Duyệt cặp lồng nhau' },
      { name: 'O(N³)', ops: curN * curN * curN, algos: 'Floyd-Warshall, DP đoạn (Interval DP), Nhân ma trận' },
      { name: 'O(2^N · N)', ops: curN <= 35 ? Math.pow(2, curN) * curN : Infinity, algos: 'DP Bitmask, Sinh tập con (N ≤ 20–22)' },
    ];

    const fmtOps = (v) => {
      if (!Number.isFinite(v) || v > 1e20) return '> 10²⁰';
      if (v < 1000) return String(Math.round(v));
      const exp = Math.floor(Math.log10(v));
      const mant = (v / Math.pow(10, exp)).toFixed(1);
      return `${mant} × 10^${exp}`;
    };

    const memIntMb = (curN * 4) / (1024 * 1024);
    const memLlMb = (curN * 8) / (1024 * 1024);
    const mem2dMb = curN <= 10000 ? (curN * curN * 8) / (1024 * 1024) : Infinity;

    const hint = curN <= 20
      ? 'N ≤ 20: Có thể dùng Đệ quy quay lui, Bitmask O(2^N), hoặc duyệt hoán vị (N ≤ 10).'
      : curN <= 500
        ? 'N ≤ 500: Phù hợp O(N³) (DP đoạn, Floyd, Kadane 2D nén hàng).'
        : curN <= 5000
          ? 'N ≤ 5000: Phù hợp O(N²) (DP 2D, LCS, Edit Distance, duyệt mọi cặp).'
          : curN <= 200000
            ? 'N ≤ 2×10⁵: Chuẩn HSG cấp Tỉnh — cần O(N log N) hoặc O(N) (Sort, BS, Prefix, Two Pointers, STL, DP 1D).'
            : curN <= 2000000
              ? 'N ≤ 2×10⁶: Ưu tiên O(N) hoặc Sàng O(N log log N); hạn chế std::map/set có hệ số hằng lớn.'
              : 'N rất lớn (≥ 10⁷): Bắt buộc dùng công thức O(1), O(log N) hoặc O(√N) — KHÔNG tạo mảng kích thước N!';

    body.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px;">
        <div class="form-group" style="margin:0;flex:1;min-width:170px;">
          <label>Giới hạn N của đề bài</label>
          <input id="ccInputN" class="input mono" type="number" min="1" step="any" value="${curN}" />
        </div>
        <div class="form-group" style="margin:0;width:130px;">
          <label>Giới hạn thời gian</label>
          <select id="ccInputTl" class="select" style="width:100%;">
            <option value="0.5" ${curTl === 0.5 ? 'selected' : ''}>0.5 giây</option>
            <option value="1" ${curTl === 1 ? 'selected' : ''}>1.0 giây</option>
            <option value="2" ${curTl === 2 ? 'selected' : ''}>2.0 giây</option>
            <option value="3" ${curTl === 3 ? 'selected' : ''}>3.0 giây</option>
          </select>
        </div>
      </div>

      <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px;">
        ${presets.map(pr => `<button type="button" class="btn btn-sm ${curN === pr.val ? 'btn-primary' : ''}" data-cc-n="${pr.val}">N = ${pr.label}</button>`).join('')}
      </div>

      <div class="callout" style="margin:0 0 12px 0;">
        <div class="callout-title">💡 Gợi ý chọn thuật toán với N = ${curN.toLocaleString('en-US')}</div>
        <div style="font-size:12.8px;">${hint}</div>
      </div>

      <div class="table-scroll-wrap" style="margin-bottom:12px;">
        <table class="oj-table">
          <thead><tr><th>Độ phức tạp</th><th class="tc">Ước tính phép toán</th><th class="tc">Dự đoán (${curTl}s)</th><th>Thuật toán tiêu biểu</th></tr></thead>
          <tbody>
            ${rows.map(r => {
              const ratio = r.ops / opsBudget;
              const verdictHtml = ratio <= 0.45
                ? '<span class="badge badge-AC">✔ An toàn AC</span>'
                : ratio <= 2.2
                  ? '<span class="badge badge-TLE">⚠ Sát ngưỡng</span>'
                  : '<span class="badge badge-WA">✖ Chắc chắn TLE</span>';
              return `
                <tr>
                  <td class="mono" style="font-weight:700;">${r.name}</td>
                  <td class="tc mono">${fmtOps(r.ops)}</td>
                  <td class="tc">${verdictHtml}</td>
                  <td style="font-size:12px;color:var(--text-muted);">${r.algos}</td>
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:12px;">
        <div class="cc-mem-box">
          <div style="color:var(--text-muted);">Mảng <code class="inline">int a[N]</code></div>
          <strong class="mono" style="color:${memIntMb > 256 ? 'var(--danger)' : 'var(--success)'};">${memIntMb > 1024 ? (memIntMb / 1024).toFixed(1) + ' GB' : memIntMb.toFixed(2) + ' MB'}</strong>
        </div>
        <div class="cc-mem-box">
          <div style="color:var(--text-muted);">Mảng <code class="inline">long long a[N]</code></div>
          <strong class="mono" style="color:${memLlMb > 256 ? 'var(--danger)' : 'var(--success)'};">${memLlMb > 1024 ? (memLlMb / 1024).toFixed(1) + ' GB' : memLlMb.toFixed(2) + ' MB'}</strong>
        </div>
        <div class="cc-mem-box">
          <div style="color:var(--text-muted);">Ma trận <code class="inline">ll dp[N][N]</code></div>
          <strong class="mono" style="color:${mem2dMb > 256 ? 'var(--danger)' : 'var(--success)'};">${!Number.isFinite(mem2dMb) ? '> 760 MB (MLE!)' : mem2dMb.toFixed(2) + ' MB'}</strong>
        </div>
      </div>`;

    body.querySelector('#ccInputN')?.addEventListener('change', (e) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v) && v >= 1) { curN = v; render(); }
    });
    body.querySelector('#ccInputTl')?.addEventListener('change', (e) => {
      curTl = Number(e.target.value) || 1;
      render();
    });
    body.querySelectorAll('[data-cc-n]').forEach(btn => {
      btn.addEventListener('click', () => { curN = Number(btn.dataset.ccN); render(); });
    });
  };

  render();
  compModalEl.classList.add('open');
}

// --------------------- HSG Code Snippet Picker Modal ---------------------
let snippetModalEl = null;

export function openSnippetPickerModal(ctx, onInsertSnippet) {
  if (!snippetModalEl) {
    const el = document.createElement('div');
    el.id = 'snippetPickerBackdrop';
    el.className = 'modal-backdrop';
    el.innerHTML = `
      <div class="modal" style="width:min(740px, 96vw);max-height:86vh;display:flex;flex-direction:column;">
        <div class="modal-hdr">
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">📦 Thư viện Mẫu Thuật Toán HSG C++17</h3>
          <button type="button" class="btn btn-sm" id="btnCloseSnippets">✕</button>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">
          Chọn mẫu thuật toán tiêu chuẩn để chèn nhanh tại vị trí con trỏ trong trình soạn thảo (tự động tắt khi vào Phòng Thi Thật).
        </div>
        <input id="snippetSearchInp" class="input" placeholder="Tìm nhanh mẫu: sàng, lũy thừa, chặt nhị phân, DSU, BIT, LIS, deque..." style="margin-bottom:10px;" />
        <div id="snippetListHost" style="overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding-right:4px;"></div>
      </div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { if (e.target === el) el.classList.remove('open'); });
    el.querySelector('#btnCloseSnippets').addEventListener('click', () => el.classList.remove('open'));
    snippetModalEl = el;
  }

  const esc = ctx.escapeHtml;
  const searchInp = snippetModalEl.querySelector('#snippetSearchInp');
  const listHost = snippetModalEl.querySelector('#snippetListHost');

  const renderSnips = (qRaw) => {
    const qNorm = normalizeViSearch(qRaw);
    const filtered = HSG_CPP_SNIPPETS.filter(sn =>
      !qNorm || normalizeViSearch(`${sn.title} ${sn.category} ${sn.complexity} ${sn.code}`).includes(qNorm)
    );
    listHost.innerHTML = filtered.map(sn => `
      <div class="snippet-card">
        <div class="snippet-card-hdr">
          <div>
            <strong style="color:var(--text-strong);font-size:13.5px;">${esc(sn.title)}</strong>
            <div style="display:flex;gap:5px;margin-top:3px;flex-wrap:wrap;">
              <span class="tag-chip">${esc(sn.category)}</span>
              <span class="tag-chip mono">${esc(sn.complexity)}</span>
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-sm" data-copy-snip="${sn.id}">📋 Copy</button>
            <button type="button" class="btn btn-sm btn-primary" data-insert-snip="${sn.id}">＋ Chèn tại con trỏ</button>
          </div>
        </div>
        <pre class="snippet-pre">${esc(sn.code)}</pre>
      </div>`).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);">Không có mẫu nào khớp.</div>`;

    listHost.querySelectorAll('[data-copy-snip]').forEach(b => {
      b.addEventListener('click', () => {
        const sn = HSG_CPP_SNIPPETS.find(x => x.id === b.dataset.copySnip);
        if (sn) {
          navigator.clipboard?.writeText(sn.code);
          ctx.showToast(`📋 Đã sao chép mẫu: ${sn.title}`, 'ok', 1600);
        }
      });
    });
    listHost.querySelectorAll('[data-insert-snip]').forEach(b => {
      b.addEventListener('click', () => {
        const sn = HSG_CPP_SNIPPETS.find(x => x.id === b.dataset.insertSnip);
        if (sn && typeof onInsertSnippet === 'function') {
          onInsertSnippet(sn);
          snippetModalEl.classList.remove('open');
        }
      });
    });
  };

  searchInp.value = '';
  renderSnips('');
  snippetModalEl.classList.add('open');
  searchInp.oninput = () => renderSnips(searchInp.value);
  setTimeout(() => searchInp.focus(), 30);
}
