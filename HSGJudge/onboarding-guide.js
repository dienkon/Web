// ============================================================================
//  HSG·OJ — Detailed Interactive Handbook / Guide Page (#/guide)
//  + First-Visit Interactive Welcome Tour ("Hướng dẫn khi mới vô")
// ============================================================================

import { renderBrandEmblemSvg, renderPartnerEcosystemStripHtml } from './brand-assets.js?v=20270101c';
import { CONTEST_MODES } from './contests-catalog.js?v=20270101c';
import { COMPETITIVE_TIERS, COMPETITIVE_OUTFITS, COMPETITIVE_TITLES, COMPETITIVE_BANNERS, COMPETITIVE_AURAS, renderVipTitlePillHtml } from './rank-showcase.js?v=20270101d';

const ONBOARDING_SEEN_KEY = 'hsgoj_onboarding_seen_v3';

export function hasSeenOnboardingTour() {
  try {
    return localStorage.getItem(ONBOARDING_SEEN_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function markOnboardingTourSeen() {
  try {
    localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
  } catch (_) {}
}

// ============================================================================
//  1. FIRST-VISIT INTERACTIVE WELCOME TOUR MODAL ("HƯỚNG DẪN KHI MỚI VÔ")
// ============================================================================
export function openOnboardingTourModal({
  force = false,
  isLoggedIn = false,
  totalProblems = 2000,
  totalContests = 17,
  onNavigate = null,
  onOpenAuth = null,
  onOpenArmory = null,
} = {}) {
  if (!force && hasSeenOnboardingTour()) return;

  let backdrop = document.getElementById('onboardingTourBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'onboardingTourBackdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        markOnboardingTourSeen();
        backdrop.classList.remove('open');
      }
    });
  }

  let stepIdx = 0;
  const sampleTitle1 = COMPETITIVE_TITLES.find(t => t.id === 'TC') || COMPETITIVE_TITLES[0];
  const sampleTitle2 = COMPETITIVE_TITLES.find(t => t.id === 'TG') || COMPETITIVE_TITLES[4];
  const sampleTitle3 = COMPETITIVE_TITLES.find(t => t.id === 'T7') || COMPETITIVE_TITLES[7];

  const slides = [
    {
      kicker: 'BƯỚC 1 / 6 · CHÀO MỪNG TÂN BINH',
      title: 'Chào mừng đến với Đấu Trường HSG·OJ VIP PRO!',
      visual: `<div class="ob-hero-emblem">${renderBrandEmblemSvg(92)}</div>`,
      body: `
        <p class="ob-lead">Nền tảng luyện thi &amp; chấm bài <strong>HSG Tin Học THPT (C++17 · GCC 14.2)</strong> toàn diện nhất dành cho học sinh đội tuyển &amp; người mới bắt đầu:</p>
        <div class="ob-stat-pills">
          <div class="ob-stat-pill"><strong>${totalProblems.toLocaleString('vi-VN')}</strong><span>Bài tập (20 test/bài)</span></div>
          <div class="ob-stat-pill"><strong>${totalContests} Kỳ thi</strong><span>Cấp Trường → VOI</span></div>
          <div class="ob-stat-pill"><strong>63/63</strong><span>Tỉnh/TP Việt Nam</span></div>
          <div class="ob-stat-pill"><strong>×3 · ×4 · ×10</strong><span>Hệ số điểm BXH</span></div>
        </div>
        <div class="ob-tip-box">💡 <strong>Không cần cài đặt gì!</strong> Bạn có thể gõ C++17 và chấm đủ 20 test thật ngay trên trình duyệt (Cloud GCC) hoặc chạy Local Judge cực nhanh.</div>
      `,
    },
    {
      kicker: 'BƯỚC 2 / 6 · LÀM BÀI & IDE SIÊU CẤP',
      title: '3 Giao Diện IDE · Tự Tính Thời Gian · Chấm 20 Test',
      visual: `<div class="ob-icon-stage">💻</div>`,
      body: `
        <ul class="ob-check-list">
          <li><strong>3 Giao diện quen thuộc:</strong> Chuyển tức thì giữa <strong>Web IDE</strong>, <strong>VS Code Dark+</strong> (có IntelliSense) và <strong>Dev-C++ 5.11</strong> (chuẩn phòng thi không gợi ý).</li>
          <li><strong>Tự đo Thời gian làm bài (⏱):</strong> Khi bạn mở đề, đồng hồ thông minh tự tính thời gian thực tế bạn làm và lưu kèm trên mỗi bài nộp để theo dõi tốc độ tiến bộ!</li>
          <li><strong>Công cụ Debug cực mạnh:</strong> Chạy thử <kbd>Ctrl+Enter</kbd>, Nộp bài <kbd>Ctrl+Shift+Enter</kbd>, Comment <kbd>Ctrl+/</kbd>, <strong>🎲 Sinh test ngẫu nhiên</strong>, <strong>⚔ Stress Test</strong> chấm chéo code trâu, <strong>✏ Vẽ nháp trực tiếp lên đề</strong> và <strong>📌 Lưu Mốc code</strong>.</li>
          <li><strong>Thống kê Cộng đồng từng bài:</strong> Xem ngay <em>Số người đã AC</em>, <em>Số lượt làm</em> và <em>Tỷ lệ AC (%)</em> để chọn bài vừa sức!</li>
        </ul>
      `,
    },
    {
      kicker: 'BƯỚC 3 / 6 · 17 KỲ THI & NHÂN ĐIỂM ×3 · ×4 · ×10',
      title: 'Đột Phá Xếp Hạng Với Hệ Số Điểm Thi Cực Khủng!',
      visual: `<div class="ob-icon-stage">⚔</div>`,
      body: `
        <p class="ob-lead">Trong mục <strong>⚔ Kỳ thi (${totalContests} đề chuẩn &amp; Tự ghép đề)</strong>, bạn có thể chọn 4 chế độ thi đấu với hệ số điểm xếp hạng cực đã:</p>
        <div class="ob-mult-grid">
          <div class="ob-mult-card m1">
            <span class="ob-mult-tag">×1</span>
            <strong>📘 Luyện tập tự do</strong>
            <span>Xem gợi ý thoải mái, tính đúng 100% điểm gốc.</span>
          </div>
          <div class="ob-mult-card m3">
            <span class="ob-mult-tag">×3</span>
            <strong>⏱ Thi thử bấm giờ</strong>
            <span>Đếm ngược chuẩn thời gian · <strong>Nhân ×3 điểm BXH!</strong></span>
          </div>
          <div class="ob-mult-card m4">
            <span class="ob-mult-tag">×4</span>
            <strong>🔥 Thi chặt nghiêm ngặt</strong>
            <span>Khóa đáp án &amp; gợi ý trong giờ thi · <strong>Nhân ×4 điểm!</strong></span>
          </div>
          <div class="ob-mult-card m10">
            <span class="ob-mult-tag">×10</span>
            <strong>🛡 Phòng Thi Thật</strong>
            <span>Khóa toàn màn hình + Chống gian lận · <strong>NHÂN ×10 ĐIỂM!</strong></span>
          </div>
        </div>
      `,
    },
    {
      kicker: 'BƯỚC 4 / 6 · PHÒNG THI THẬT & CÔNG BẰNG HỌC THUẬT',
      title: 'Chống Gian Lận Hợp Lý — Tôn Trọng Người Tự Code',
      visual: `<div class="ob-icon-stage">🛡</div>`,
      body: `
        <ul class="ob-check-list">
          <li><strong>Phòng Thi Thật (×10 điểm):</strong> Bật toàn màn hình, vô hiệu hóa <kbd>F12</kbd>, chuyển tab, chuột phải, dán code ngoài — đảm bảo 100% điểm ×10 hoàn toàn xứng đáng!</li>
          <li><strong>Công bằng với Dev-C++ / VS Code ngoài:</strong> Ở chế độ luyện tập bình thường, bạn hoàn toàn có thể code trên Dev-C++/VS Code máy mình rồi dán nộp — bộ lọc v3 phân biệt công bằng giữa người tự code và copy AI.</li>
          <li><strong>Khóa Đáp án thông minh:</strong> Tự động mở khóa <em>Code mẫu &amp; Lời giải chi tiết</em> ngay khi bạn đạt <strong>AC 100%</strong> để học thêm cách tối ưu!</li>
        </ul>
      `,
    },
    {
      kicker: 'BƯỚC 5 / 6 · DANH HIỆU · BANNER VIP · CHAT THẾ GIỚI',
      title: 'Khẳng Định Đẳng Cấp Trên Chat & Bảng Xếp Hạng!',
      visual: `<div class="ob-icon-stage">👑</div>`,
      body: `
        <p class="ob-lead">Tích lũy điểm để leo <strong>${COMPETITIVE_TIERS.length} Bậc Rank</strong> và mở khóa <strong>12 Chiến Giáp</strong>, <strong>${COMPETITIVE_TITLES.length} Danh Hiệu Chat</strong> &amp; <strong>${COMPETITIVE_BANNERS.length} Banner VIP</strong> hiển thị rực rỡ mỗi khi bạn nhắn tin:</p>
        <div class="ob-cosmetic-demo">
          ${renderVipTitlePillHtml(sampleTitle1, null, { compact: false })}
          ${renderVipTitlePillHtml(sampleTitle2, null, { compact: false })}
          ${renderVipTitlePillHtml(sampleTitle3, null, { compact: false })}
        </div>
        <div class="ob-tip-box">💬 Bấm vào thanh <strong>Online &amp; Chat</strong> góc dưới bên phải để trò chuyện Kênh Thế Giới, nhắn 1-1, chia sẻ thẻ bài tập / thẻ code C++ hoặc dán ảnh trực tiếp (<kbd>Ctrl+V</kbd>)!</div>
      `,
    },
    {
      kicker: 'BƯỚC 6 / 6 · SẴN SÀNG XUẤT TRẬN',
      title: 'Bạn Đã Sẵn Sàng Chinh Phục HSG Tin Học!',
      visual: `<div class="ob-icon-stage">🚀</div>`,
      body: `
        <p class="ob-lead">Chọn ngay điểm xuất phát phù hợp nhất với bạn (bạn có thể xem lại bất cứ lúc nào ở mục <strong>📖 Hướng dẫn</strong> trên thanh menu):</p>
        <div class="ob-cta-grid">
          <button type="button" class="ob-cta-card" data-ob-go="#/roadmap">
            <span>🧭</span><strong>Vào Lộ Trình 12 Chương</strong><small>Đi từ cơ bản C++17 (800 ELO) đến VOI</small>
          </button>
          <button type="button" class="ob-cta-card" data-ob-go="#/contests">
            <span>⚔</span><strong>Thử Sức 17 Kỳ Thi (×3/×10)</strong><small>Bấm giờ thi thử hoặc vào Phòng Thi Thật</small>
          </button>
          <button type="button" class="ob-cta-card" data-ob-go="#/problems/provinces">
            <span>🏛</span><strong>Kho Đề 63 Tỉnh/TP</strong><small>Luyện đề thi HSG chính thức tỉnh bạn</small>
          </button>
          <button type="button" class="ob-cta-card" data-ob-go="#/guide">
            <span>📖</span><strong>Đọc Hướng Dẫn Chi Tiết</strong><small>Cẩm nang đầy đủ phím tắt, luật &amp; mẹo AC</small>
          </button>
        </div>
        ${!isLoggedIn ? `<div style="text-align:center;margin-top:12px;"><button type="button" id="btnObRegisterNow" class="btn btn-primary">🔑 Đăng ký / Đăng nhập ngay để lưu điểm BXH</button></div>` : ''}
      `,
    },
  ];

  const render = () => {
    const s = slides[stepIdx];
    const dotsHtml = slides.map((_, i) => `<button type="button" class="ob-dot ${i === stepIdx ? 'active' : ''}" data-ob-step="${i}" aria-label="Bước ${i + 1}"></button>`).join('');
    backdrop.innerHTML = `
      <div class="modal ob-modal">
        <div class="ob-top-bar">
          <span class="ob-kicker mono">${s.kicker}</span>
          <button type="button" class="btn btn-sm" id="btnObSkip" title="Đóng hướng dẫn">✕ Bỏ qua</button>
        </div>
        <div class="ob-stage">
          ${s.visual}
          <h2 class="ob-title">${s.title}</h2>
          <div class="ob-body">${s.body}</div>
        </div>
        <div class="ob-footer">
          <div class="ob-dots">${dotsHtml}</div>
          <div class="ob-nav-btns">
            ${stepIdx > 0 ? `<button type="button" class="btn btn-sm" id="btnObPrev">← Quay lại</button>` : ''}
            ${stepIdx < slides.length - 1
              ? `<button type="button" class="btn btn-primary btn-sm" id="btnObNext">Tiếp theo →</button>`
              : `<button type="button" class="btn btn-primary btn-sm" id="btnObDone">✨ Bắt đầu ngay!</button>`}
          </div>
        </div>
      </div>`;

    const closeTour = () => {
      markOnboardingTourSeen();
      backdrop.classList.remove('open');
    };
    backdrop.querySelector('#btnObSkip')?.addEventListener('click', closeTour);
    backdrop.querySelector('#btnObDone')?.addEventListener('click', closeTour);
    backdrop.querySelector('#btnObPrev')?.addEventListener('click', () => { stepIdx = Math.max(0, stepIdx - 1); render(); });
    backdrop.querySelector('#btnObNext')?.addEventListener('click', () => { stepIdx = Math.min(slides.length - 1, stepIdx + 1); render(); });
    backdrop.querySelectorAll('[data-ob-step]').forEach(b => {
      b.addEventListener('click', () => { stepIdx = Number(b.dataset.obStep) || 0; render(); });
    });
    backdrop.querySelectorAll('[data-ob-go]').forEach(b => {
      b.addEventListener('click', () => {
        const hash = b.dataset.obGo;
        closeTour();
        if (onNavigate) onNavigate(hash);
        else location.hash = hash;
      });
    });
    backdrop.querySelector('#btnObRegisterNow')?.addEventListener('click', () => {
      closeTour();
      onOpenAuth?.('register');
    });
  };

  render();
  backdrop.classList.add('open');
}

// ============================================================================
//  2. DEDICATED FULL-PAGE DETAILED GUIDE (#/guide)
// ============================================================================
export function renderGuidePage(root, ctx) {
  const totalProbs = ctx.getProblemCatalogSafe?.()?.allProblems?.length || 2000;
  const totalContests = ctx.getAllContests?.()?.length || 17;

  const sections = [
    { id: 'sec-start', icon: '🚀', label: 'Bắt đầu nhanh' },
    { id: 'sec-ide', icon: '💻', label: 'IDE & Phím tắt' },
    { id: 'sec-contests', icon: '⚔', label: '17 Kỳ thi & ×3/×4/×10' },
    { id: 'sec-anticheat', icon: '🛡', label: 'Thi Thật & Công bằng' },
    { id: 'sec-ranks', icon: '👑', label: 'Rank · Danh hiệu · Banner' },
    { id: 'sec-roadmap', icon: '🧭', label: 'Lộ trình & 63 Tỉnh/TP' },
    { id: 'sec-verdicts', icon: '📊', label: 'Bảng Verdict & FAQ' },
  ];

  root.innerHTML = `
    <div class="container page-fade-in guide-page">
      <!-- HERO BANNER -->
      <div class="guide-hero">
        <div class="guide-hero-left">
          <div class="guide-hero-logo">${renderBrandEmblemSvg(68)}</div>
          <div>
            <div class="guide-kicker">CẨM NANG TOÀN TẬP · HSG·OJ VIP PRO</div>
            <h1 class="guide-h1">Hướng Dẫn Sử Dụng Chi Tiết Hệ Thống HSG·OJ</h1>
            <p class="guide-sub">Tất tần tật cách làm bài C++17, chấm 20 test Subtask, cơ chế nhân điểm <strong>×3 / ×4 / ×10</strong>, quy chế Phòng Thi Thật, Danh hiệu Chat &amp; lộ trình chinh phục giải HSG THPT.</p>
          </div>
        </div>
        <div class="guide-hero-actions">
          <button type="button" id="btnReplayTour" class="btn btn-primary">🎬 Xem lại Tour Chào Mừng</button>
          <button type="button" id="btnGuideOpenHandbook" class="btn" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.35);">📘 Sổ tay C++17 STL</button>
          <button type="button" id="btnGuideOpenArmory" class="btn" style="background:rgba(250,204,21,0.22);color:#fef08a;border-color:rgba(250,204,21,0.5);">👑 Kho Danh Hiệu &amp; Banner</button>
        </div>
      </div>

      <!-- STICKY QUICK JUMP NAV -->
      <div class="guide-jump-bar">
        ${sections.map((s, idx) => `<button type="button" class="guide-jump-pill ${idx === 0 ? 'active' : ''}" data-guide-jump="${s.id}">${s.icon} ${s.label}</button>`).join('')}
      </div>

      <!-- SECTION 1: QUICK START -->
      <section id="sec-start" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">1. 🚀 Bắt Đầu Nhanh Trong 60 Giây (4 Bước Từ 0 → AC Đầu Tiên)</h2>
          <a href="#/problems" class="btn btn-sm btn-primary">Mở Kho Bài Tập →</a>
        </div>
        <div class="guide-steps-grid">
          <div class="guide-step-card">
            <span class="guide-step-num">01</span>
            <h3>Đăng ký / Đăng nhập nhanh</h3>
            <p>Bấm <strong>Đăng nhập</strong> ở góc trên phải → chọn tab <strong>Đăng ký nhanh</strong>. Chỉ cần nhập <em>Username</em> (chữ thường/số/<code class="inline">_</code>), <em>Họ tên hiển thị</em> và <em>Mật khẩu ≥ 6 ký tự</em>. Không cần xác minh email phức tạp!</p>
          </div>
          <div class="guide-step-card">
            <span class="guide-step-num">02</span>
            <h3>Chọn bài đúng trình độ</h3>
            <p>Mới học C++17? Vào <strong>🧭 Lộ trình</strong> bắt đầu từ <em>Chương 01 (ELO 800–1000)</em>. Đã có nền tảng? Vào <strong>📚 Bài tập</strong> lọc theo 19 dạng bài hoặc <strong>🏛 63 Tỉnh/TP</strong>. Xem cột <em>Cộng đồng (Người AC &amp; Tỷ lệ %)</em> để ước lượng độ khó thực tế!</p>
          </div>
          <div class="guide-step-card">
            <span class="guide-step-num">03</span>
            <h3>Viết code &amp; Chạy thử Ví dụ</h3>
            <p>Gõ code C++17 trong khung IDE (hoặc nạp file <code class="inline">.cpp</code>). Bấm <strong>▶ Chạy</strong> (<kbd>Ctrl+Enter</kbd>) hay <strong>⚡ VD</strong> để chạy đồng loạt mọi ví dụ &amp; so sánh Diff từng dòng output.</p>
          </div>
          <div class="guide-step-card">
            <span class="guide-step-num">04</span>
            <h3>Nộp chấm 20 test &amp; Ghi điểm</h3>
            <p>Bấm <strong>🚀 Nộp bài (20)</strong> (<kbd>Ctrl+Shift+Enter</kbd>). Hệ thống biên dịch GCC 14.2 C++17 (<code class="inline">-O2</code>), chấm đủ 20 bộ test theo Subtask, ghi nhận <strong>⏱ Thời gian làm bài</strong>, mở khóa Code mẫu khi AC và cập nhật <strong>🏆 Bảng Xếp Hạng</strong> tức thì!</p>
          </div>
        </div>
        <div class="callout" style="margin:14px 0 0 0;">
          <div class="callout-title">⚡ Cloud GCC Judge vs Local C++17 Judge</div>
          <p style="margin:0;font-size:13px;">
            • <strong>Cloud Judge (Mặc định trên Web):</strong> Chạy hoàn toàn tự động qua máy chủ GCC 14.2 C++17, chấm trực tiếp 20 bộ test trên mọi máy tính, tablet, điện thoại.<br/>
            • <strong>Local Judge (<code class="inline">Start_HSGJudge.bat</code>):</strong> Khi giáo viên/học sinh chạy máy chủ nội bộ tại <code class="inline">localhost:3456</code>, tốc độ biên dịch &amp; chấm cực nhanh dưới 1 giây, hỗ trợ cả test kích thước siêu lớn và Strict File I/O <code class="inline">.INP/.OUT</code>!
          </p>
        </div>
      </section>

      <!-- SECTION 2: IDE & POWER TOOLS -->
      <section id="sec-ide" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">2. 💻 Làm Chủ 3 Giao Diện IDE &amp; Bộ Công Cụ Học Tập Siêu Cấp</h2>
          <span class="tag-chip mono">C++17 (-std=c++17 -O2)</span>
        </div>
        <div class="guide-two-col">
          <div>
            <h3 class="guide-h3">🎨 3 Môi trường Soạn thảo Tích hợp</h3>
            <ul class="guide-list">
              <li><strong>🌐 Web IDE (Mặc định):</strong> Sáng/Tối đồng bộ giao diện trang, có gợi ý cơ bản &amp; bộ quét lỗi tĩnh C++ (phát hiện quên <code class="inline">long long</code>, mảng lớn trong <code class="inline">main()</code>, dùng <code class="inline">endl</code> trong vòng lặp, sai tên <code class="inline">freopen</code>).</li>
              <li><strong>💙 VS Code Dark+:</strong> Giao diện tối chuẩn Visual Studio Code kèm IntelliSense thông minh và 10 mẫu thuật toán C++17 (📦 Snippets).</li>
              <li><strong>⬜ Dev-C++ 5.11 (Chuẩn Phòng Thi):</strong> Tái hiện giao diện Dev-C++ Classic Plus và <strong>tắt gợi ý code</strong> giúp bạn rèn phản xạ tự gõ 100% như khi đi thi HSG thật!</li>
            </ul>

            <h3 class="guide-h3" style="margin-top:14px;">🛠 Công cụ Độc quyền cho Học sinh</h3>
            <ul class="guide-list">
              <li><strong>✏ Bảng Nháp trực tiếp lên Đề (Inkulator-lite):</strong> Bấm nút <em>Nháp</em> trên thanh tab Đề bài để vẽ bút, highlight, ghi chú, thậm chí <strong>kéo cắt ngang đề</strong> để chừa khoảng trống viết công thức truy hồi!</li>
              <li><strong>🎲 Sinh test &amp; ⚔ Stress Test:</strong> Sinh mảng/xâu/cây ngẫu nhiên hoặc viết code trâu <code class="inline">O(N²)</code> chấm chéo tự động với code chính để tìm ngay test khiến bạn bị WA!</li>
              <li><strong>📌 Mốc Code (Snapshots) &amp; So sánh Diff:</strong> Lưu nhiều phiên bản bài làm, so sánh sự khác biệt giữa lượt nộp WA và lượt nộp AC ngay trong tab <em>Bài nộp</em>.</li>
              <li><strong>🧘 Chế độ Tập Trung (Zen Mode · <kbd>Alt+Z</kbd>):</strong> Ẩn toàn bộ thanh điều hướng &amp; chat phụ để tập trung tuyệt đối 100% vào bài toán.</li>
            </ul>
          </div>

          <div>
            <h3 class="guide-h3">⌨ Bảng Phím Tắt Chuẩn Pro Coder</h3>
            <div class="table-scroll-wrap">
              <table class="oj-table">
                <thead><tr><th>Phím tắt</th><th>Tác dụng</th></tr></thead>
                <tbody>
                  <tr><td><kbd>Ctrl + K</kbd></td><td>Mở bảng Tìm nhanh toàn hệ thống (${totalProbs.toLocaleString('vi-VN')} bài, 63 Tỉnh/TP, 19 dạng bài)</td></tr>
                  <tr><td><kbd>Ctrl + Enter</kbd></td><td>Chạy thử code với Input tùy chọn hiện tại</td></tr>
                  <tr><td><kbd>Ctrl + Shift + Enter</kbd></td><td>Nộp code chấm đủ 20 bộ test chính thức</td></tr>
                  <tr><td><kbd>Ctrl + /</kbd></td><td>Bật/tắt comment dòng <code class="inline">//</code> chuẩn VS Code (hỗ trợ bôi đen nhiều dòng)</td></tr>
                  <tr><td><kbd>Ctrl + S</kbd></td><td>Lưu nháp mã nguồn hiện tại ngay lập tức</td></tr>
                  <tr><td><kbd>Alt + Z</kbd></td><td>Bật/tắt Chế độ Tập Trung (Zen Mode) trong trang làm bài</td></tr>
                  <tr><td><kbd>Esc</kbd></td><td>Đóng cửa sổ phụ / thoát phóng to IDE</td></tr>
                </tbody>
              </table>
            </div>
            <div class="callout" style="margin-top:12px;border-left-color:var(--success);">
              <div class="callout-title">⏱ Cơ chế Tự tính Thời Gian Làm Bài</div>
              <p style="margin:0;font-size:12.8px;">Đồng hồ ở thanh trên của trang làm bài sẽ <strong>tự động chạy</strong> khi bạn bắt đầu đọc/gõ bài, tạm dừng nếu bạn rời đi lâu, và ghi chính xác <strong>Thời gian làm (mm:ss)</strong> vào lịch sử <em>Bài nộp</em>. Sau khi bạn đạt AC, bộ đếm tự đặt lại cho lần tối ưu tiếp theo!</p>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 3: 17 CONTESTS & MULTIPLIERS -->
      <section id="sec-contests" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">3. ⚔ Hệ Thống ${totalContests} Kỳ Thi &amp; Cơ Chế Nhân Điểm Xếp Hạng (×3 · ×4 · ×10)</h2>
          <a href="#/contests" class="btn btn-sm btn-danger">Vào Phòng Thi Ngay →</a>
        </div>
        <p style="margin:0 0 12px 0;font-size:13.5px;">
          Ngoài <strong>5 Đề thi chuẩn cấp Tỉnh (Đề 01–05)</strong>, HSG·OJ bổ sung thêm <strong>12 Kỳ thi tự tạo chọn lọc (Đề 06–17)</strong> phủ kín từ <em>Khởi động Cấp Trường</em>, <em>Chuyên đề Số học / Prefix Sum / Nhị phân / DP / SegTree / Xâu</em>, <em>Đề Tổng hợp Hà Nội · TP.HCM · Miền Trung</em> tới <em>Chọn ĐTQG &amp; Mô phỏng VOI</em> — cộng thêm công cụ <strong>Tự ghép đề ngẫu nhiên</strong> không giới hạn!
        </p>

        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead>
              <tr>
                <th>Chế độ thi</th>
                <th class="tc">Hệ số điểm</th>
                <th>Quy tắc áp dụng</th>
                <th>Ví dụ khi AC bài 7đ / bài 50đ</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>${CONTEST_MODES.practice.icon} ${CONTEST_MODES.practice.label}</strong></td>
                <td class="tc"><span class="cm-mult-pill cm-badge-x1">×1</span></td>
                <td>Làm tự do, được xem gợi ý / mở đáp án, không giới hạn thời gian.</td>
                <td class="mono"><strong>+7,0đ</strong> / <strong>+50,0đ</strong></td>
              </tr>
              <tr>
                <td><strong>${CONTEST_MODES.timed.icon} ${CONTEST_MODES.timed.label}</strong></td>
                <td class="tc"><span class="cm-mult-pill cm-badge-x3">×3</span></td>
                <td>Bấm giờ đếm ngược chuẩn kỳ thi (90–180 phút), rèn áp lực thời gian.</td>
                <td class="mono" style="color:#0284c7;"><strong>+21,0đ</strong> / <strong>+150,0đ</strong></td>
              </tr>
              <tr>
                <td><strong>${CONTEST_MODES.strict.icon} ${CONTEST_MODES.strict.label}</strong></td>
                <td class="tc"><span class="cm-mult-pill cm-badge-x4">×4</span></td>
                <td>Bấm giờ nghiêm ngặt + <strong>ẩn hoàn toàn Đáp án, Gợi ý &amp; Snippets</strong> trong lúc thi.</td>
                <td class="mono" style="color:#ea580c;"><strong>+28,0đ</strong> / <strong>+200,0đ</strong></td>
              </tr>
              <tr style="background:rgba(220,38,38,0.06);">
                <td><strong>${CONTEST_MODES.real.icon} ${CONTEST_MODES.real.label}</strong></td>
                <td class="tc"><span class="cm-mult-pill cm-badge-x10">×10</span></td>
                <td><strong>Khóa toàn màn hình + Chặn gian lận + Giám thị quan sát trực tiếp RTDB.</strong> Mở khóa Danh hiệu <em>⚔ Chiến Thần Thi Thật ×10</em>!</td>
                <td class="mono" style="color:#dc2626;font-weight:900;"><strong>+70,0đ</strong> / <strong>+500,0đ</strong> 🔥</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);margin-top:10px;">
          📌 <strong>Quy tắc chống cày điểm ảo công bằng:</strong> Với mỗi mã bài, hệ thống lấy <strong>mức điểm thưởng cao nhất</strong> bạn đạt được (không cộng dồn khi nộp lặp lại cùng một bài), đảm bảo bảng xếp hạng công bằng tuyệt đối!
        </div>
      </section>

      <!-- SECTION 4: REAL EXAM & FAIR ANTI-CHEAT -->
      <section id="sec-anticheat" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">4. 🛡 Quy Chế Phòng Thi Thật &amp; Nguyên Tắc Chống Gian Lận Công Bằng</h2>
          <span class="badge badge-AC">Fair-Play v3</span>
        </div>
        <div class="guide-two-col">
          <div class="callout" style="margin:0;border-left-color:var(--danger);">
            <div class="callout-title">🚨 Khi bước vào Phòng Thi Thật (×10 điểm)</div>
            <ul class="guide-list" style="margin-bottom:0;">
              <li>Bắt buộc duy trì <strong>Toàn màn hình (Fullscreen)</strong> trong suốt thời gian làm bài.</li>
              <li>Vô hiệu hóa <strong>F12, DevTools, chuột phải, chuyển tab/cửa sổ, dán code từ bên ngoài</strong> và chặn truy cập ra ngoài phạm vi đề thi.</li>
              <li>Mọi vi phạm đều được ghi nhật ký trực tiếp về màn hình Giám thị. Vượt quá ngưỡng (3/5/8 lần) sẽ tạm khóa bài thi cho đến khi Giám thị mở khóa.</li>
              <li><strong>Mẹo hợp lệ:</strong> Bạn vẫn có thể sao chép (Ctrl+C / Ctrl+V) <em>nội bộ bên trong khung code của chính mình</em> và copy ví dụ Input/Output!</li>
            </ul>
          </div>
          <div class="callout" style="margin:0;border-left-color:var(--success);">
            <div class="callout-title">💚 Cam Kết Chống Gian Lận Hợp Lý &amp; Công Bằng</div>
            <ul class="guide-list" style="margin-bottom:0;">
              <li><strong>Tự code trên Dev-C++ / VS Code máy bạn?</strong> Ở chế độ luyện tập tự do, bộ lọc <strong>Anti-AI v3</strong> tính tổng thời gian bạn code ở ngoài và đối chiếu văn phong C++ tự nhiên — học sinh tự làm sẽ được bảo vệ sạch sẽ, không báo oan!</li>
              <li><strong>Không chặn bài nộp luyện tập:</strong> Hệ thống luôn chấm bài bình thường để không làm gián đoạn quá trình học.</li>
              <li><strong>Nói KHÔNG với Tampermonkey / Can thiệp trình duyệt:</strong> Lớp <em>Anti-Tamper Shield</em> xác thực phản hồi biên dịch thật bằng GCC C++17 nên mọi công cụ gian lận giả AC sẽ bị chặn và báo cáo ngay.</li>
            </ul>
          </div>
        </div>
      </section>

      <!-- SECTION 5: RANKS, TITLES & BANNERS -->
      <section id="sec-ranks" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">5. 👑 ${COMPETITIVE_TIERS.length} Bậc Rank · ${COMPETITIVE_OUTFITS.length} Chiến Giáp &amp; Nhân Vật · ${COMPETITIVE_AURAS.length} Hào Quang VFX · ${COMPETITIVE_TITLES.length} Danh Hiệu &amp; ${COMPETITIVE_BANNERS.length} Banner VIP</h2>
          <button type="button" id="btnGuideArmory2" class="btn btn-sm btn-primary">🎭 Mở Tủ Đồ Huyền Thoại →</button>
        </div>
        <p style="margin:0 0 12px 0;font-size:13.5px;">
          Mỗi khi bạn tích lũy điểm (từ kho <strong>2.000 bài tập</strong>, Kỳ thi và Điểm thưởng ×3/×4/×10) và chinh phục các ràng buộc thành tích đa tầng, bạn sẽ thăng hạng qua <strong>${COMPETITIVE_TIERS.length} bậc Rank</strong> từ <em>Tân Binh Sắt</em> đến <em>Độc Cô Chí Tôn</em>, đồng thời mở khóa:
        </p>
        <div class="guide-cosmetic-cols">
          <div class="guide-mini-box">
            <strong>🛡 ${COMPETITIVE_OUTFITS.length} Chiến Giáp &amp; Tranh Nhân Vật Độc Quyền</strong>
            <p>Gồm 13 chiến giáp SVG &amp; 9 tranh nhân vật nghệ thuật độc quyền kèm chế độ trình diễn Spotlight toàn màn hình!</p>
          </div>
          <div class="guide-mini-box">
            <strong>✨ ${COMPETITIVE_AURAS.length} Hiệu Ứng Hào Quang VFX &amp; ${COMPETITIVE_TITLES.length} Danh Hiệu</strong>
            <p>Vòng hào quang hoạt họa (Phượng Hoàng, Bão Sét, Anh Đào, Cầu Vồng, Siêu Tân Tinh) &amp; danh hiệu đa tầng ràng buộc hiển thị trực tiếp trên Chat &amp; BXH!</p>
          </div>
          <div class="guide-mini-box">
            <strong>🎨 ${COMPETITIVE_BANNERS.length} Banner VIP Panorama &amp; Nameplate</strong>
            <p>Bao gồm 5 tranh Panorama Độc Quyền (Huyết Long, Lôi Long, Thiên Hà, Thánh Điện, Long Ngai Chí Tôn) &amp; hiệu ứng Hologram!</p>
          </div>
        </div>
      </section>

      <!-- SECTION 6: ROADMAP & 63 PROVINCES -->
      <section id="sec-roadmap" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">6. 🧭 Lộ Trình Chinh Phục HSG 12 Chương / 99 Chuyên Đề &amp; 63 Tỉnh/TP</h2>
          <a href="#/roadmap" class="btn btn-sm btn-soft">Mở Lộ Trình →</a>
        </div>
        <div class="table-scroll-wrap">
          <table class="oj-table">
            <thead><tr><th>Giai đoạn</th><th>ELO khuyến nghị</th><th>Chương mục trọng tâm</th><th>Mục tiêu đạt được</th></tr></thead>
            <tbody>
              <tr><td><strong>Giai đoạn 1 · Nhập môn</strong></td><td class="mono">800 – 1.050</td><td>CH01–CH02 (Nhập xuất, Mảng, Xâu, Vector)</td><td>Nắm chắc cú pháp C++17, không sai lỗi biên, giải tốt Câu 1 Cấp Trường.</td></tr>
              <tr><td><strong>Giai đoạn 2 · Nền tảng HSG</strong></td><td class="mono">1.050 – 1.350</td><td>CH03–CH06 (Số học, Tổ hợp, Quay lui, Prefix Sum)</td><td>Làm chủ Sàng nguyên tố, Mảng cộng dồn, Đề 01–08 &amp; đạt Giải Khuyến Khích / Ba Tỉnh.</td></tr>
              <tr><td><strong>Giai đoạn 3 · Tăng tốc Cấp Tỉnh</strong></td><td class="mono">1.350 – 1.650</td><td>CH07–CH09 (Chặt nhị phân, STL, Hai con trỏ, Quy hoạch động)</td><td>Xử lý gọn <em>n</em> = 10<sup>5</sup>, giải tốt Đề 09–13 (Hà Nội, TP.HCM, Miền Trung) → Giải Nhì / Nhất Tỉnh.</td></tr>
              <tr><td><strong>Giai đoạn 4 · Đỉnh cao Đội tuyển</strong></td><td class="mono">1.650 – 2.200+</td><td>CH10–CH12 (BIT, Segment Tree + Lazy, KMP, Hash, Trie, DP Bitmask, Digit DP)</td><td>Chinh phục Đề 14–17 (Chọn ĐTQG &amp; Mô phỏng VOI) và vươn lên Thách Đấu / Thần Thoại!</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- SECTION 7: VERDICTS & FAQ -->
      <section id="sec-verdicts" class="card guide-sec">
        <div class="card-hdr">
          <h2 class="card-title">7. 📊 Giải Mã Kết Quả Chấm &amp; Mẹo Tránh Lỗi Kinh Điển</h2>
        </div>
        <div class="guide-verdict-grid">
          <div class="gv-item"><span class="badge badge-AC">AC</span><div><strong>Accepted (Đạt 100%):</strong> Code chạy đúng toàn bộ 20/20 bộ test trong giới hạn thời gian &amp; bộ nhớ.</div></div>
          <div class="gv-item"><span class="badge badge-PARTIAL">PARTIAL</span><div><strong>Đạt một phần:</strong> Đúng một số test/Subtask — vẫn được ăn % điểm tương ứng trên BXH!</div></div>
          <div class="gv-item"><span class="badge badge-WA">WA</span><div><strong>Wrong Answer:</strong> Sai kết quả. Hãy kiểm tra tràn số <code class="inline">long long</code>, trường hợp biên (<em>n</em> = 1, số âm, modulo âm) hoặc dùng <em>⚔ Stress Test</em>!</div></div>
          <div class="gv-item"><span class="badge badge-TLE">TLE</span><div><strong>Time Limit Exceeded:</strong> Quá thời gian. Thêm <code class="inline">ios::sync_with_stdio(false); cin.tie(nullptr);</code>, thay <code class="inline">endl</code> bằng <code class="inline">'\\n'</code> và tối ưu độ phức tạp bằng <em>🧮 Máy tính Big-O</em>.</div></div>
          <div class="gv-item"><span class="badge badge-RTE">RTE</span><div><strong>Runtime Error:</strong> Tràn mảng, chia cho 0 hoặc đệ quy quá sâu. Khai báo mảng lớn toàn cục (ngoài <code class="inline">main()</code>) và dư thêm vài phần tử (<code class="inline">MAXN = 1e5 + 5</code>).</div></div>
          <div class="gv-item"><span class="badge badge-CE">CE</span><div><strong>Compile Error:</strong> Lỗi cú pháp C++17. Đọc thông báo lỗi đỏ ngay trong bảng Kết quả để nhảy tới đúng dòng sai.</div></div>
        </div>
      </section>

      ${renderPartnerEcosystemStripHtml()}
    </div>`;

  root.querySelectorAll('[data-guide-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('[data-guide-jump]').forEach(b => b.classList.toggle('active', b === btn));
      const target = document.getElementById(btn.dataset.guideJump);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  root.querySelector('#btnReplayTour')?.addEventListener('click', () => {
    ctx.openOnboardingTour?.(true);
  });
  root.querySelector('#btnGuideOpenHandbook')?.addEventListener('click', () => {
    ctx.openHandbook?.('cheatsheet');
  });
  root.querySelector('#btnGuideOpenArmory')?.addEventListener('click', () => {
    ctx.openArmory?.('titles');
  });
  root.querySelector('#btnGuideArmory2')?.addEventListener('click', () => {
    ctx.openArmory?.('titles');
  });
}
