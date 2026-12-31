// One navigation for static tools and independently built React applications.
const icons = {
  atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1"/>',
  table: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M3 15h18M9 5v15M15 5v15"/>',
  book: '<path d="M12 5v16M3 4c4-1 6 0 9 2 3-2 5-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2z"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M18 15a5 5 0 0 1 3 6"/>',
  tools: '<path d="M14 6a5 5 0 0 0-6 6L3 17a3 3 0 0 0 4 4l5-5a5 5 0 0 0 6-6l-4 4-4-4z"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/>',
  flask: '<path d="M9 3h6M10 3v7L4 20q-1 2 2 2h12q3 0 2-2l-6-10V3M7 16h10"/>',
  shield: '<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12l3 3 5-6"/>',
  quiz: '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9zM9 11h6M9 16h6"/>',
  trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a5 5 0 0 0 5 5M17 5h4v3a5 5 0 0 1-5 5M12 15v6M8 22h8"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 17h.01"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
};

const MODULES_GUIDE = [
  { href: '/', title: '1. Bảng Tuần Hoàn & Hồ Sơ 118 Nguyên Tố', badge: 'Tra cứu + Heatmap + Audio IUPAC', desc: 'Lọc theo phân nhóm, chu kỳ 1–7, khối s/p/d/f, bản đồ nhiệt quy luật tuần hoàn, phát âm IUPAC và thẻ xem gọn trên điện thoại.', color: '#60a5fa', symbol: 'table' },
  { href: '/trung-tam/tai-lieu-so/', title: '2. Trung Tâm Tài Liệu Số', badge: '3 bộ SGK + Đọc tiếp + Quiz 5 câu', desc: 'Tạp chí hóa học, hồ sơ chất, lọc theo khối lớp & 3 bộ SGK, tự lưu vị trí đọc dở và luyện nhanh 5 câu sau mỗi bài.', color: '#34d399', symbol: 'book' },
  { href: '/trung-tam/cong-dong/', title: '3. Cộng Đồng Chia Sẻ Kiến Thức', badge: 'Upvote + Gọi ChemAI + Vinh danh', desc: 'Đặt câu hỏi bài tập, bình chọn lời giải chuẩn xác nhất và gọi Trợ lý ChemAI gợi ý hướng giải ngay trong thảo luận.', color: '#38bdf8', symbol: 'users' },
  { href: '/tien-ich/', title: '4. Bộ 27+ Tiện Ích & ChemAI', badge: 'OCR Ảnh + Bảo toàn e + Phổ IR/MS', desc: 'Cân bằng PTHH, quét đề từ ảnh, giải chuỗi phản ứng, bảo toàn electron & quy đổi, phân tích phổ IR/MS lớp 11 và bảng tính tan.', color: '#60a5fa', symbol: 'tools' },
  { href: '/tien-ich/cau-truc-3d/', title: '5. Cấu Trúc 3D & Tự Lắp Ghép Phân Tử', badge: 'Tự ghép 3D + Orbital 3D + Đo góc', desc: 'Xoay 498+ mô hình phân tử/tinh thể, tự lắp ghép nguyên tử C/H/O/N kiểm tra hóa trị và quan sát Orbital nguyên tử 3D.', color: '#34d399', symbol: 'cube' },
  { href: '/lab-2d/', title: '6. Phòng Thí Nghiệm Ảo 2D', badge: 'Thử thách Lọ Mất Nhãn + Hữu cơ', desc: 'Pha chế trực quan, nhỏ thuốc thử nhận biết lọ mất nhãn, thí nghiệm hữu cơ (tráng bạc, biure) và chế độ chạm-rót trên di động.', color: '#38bdf8', symbol: 'flask' },
  { href: '/lab-3d/', title: '7. Phòng Thí Nghiệm 3D', badge: 'Chuẩn độ + Mô phỏng vật lý 3D', desc: 'Thao tác dụng cụ 3D thực tế: buret chuẩn độ, đèn cồn, đo pH và quan sát hiện tượng phản ứng trong không gian 3D.', color: '#22d3ee', symbol: 'flask' },
  { href: '/lab-safety/', title: '8. An Toàn Phòng Lab & Giải Cứu', badge: 'Mini-game 8 màn + Hóa chất kỵ nhau', desc: 'Mini-game "Giải cứu phòng thí nghiệm Hóa học" 8 màn mở khóa, bảng tra cứu cặp hóa chất kỵ nhau và biển báo GHS.', color: '#10b981', symbol: 'shield' },
  { href: '/dau-truong/', title: '9. Đấu Trường Hóa Học (Arena)', badge: 'Chơi Khách 1 chạm + Xếp hạng', desc: 'Thi đấu solo hoặc tạo phòng thi cùng cả lớp, thử thách hằng ngày Streak và sổ tay câu sai.', color: '#facc15', symbol: 'trophy' },
];

export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? icons.atom}</svg>`;

function getStoredTheme() {
  try {
    const raw = localStorage.getItem('chemdex:theme');
    if (raw) {
      if (raw === 'light' || raw === '"light"') return 'light';
      if (raw === 'dark' || raw === '"dark"') return 'dark';
    }
    const docTheme = localStorage.getItem('chemdex_doc_theme') || localStorage.getItem('chem_theme');
    if (docTheme === 'light' || docTheme === 'dark') return docTheme;
  } catch {}
  return /^\/dau-truong(?:\/|$)/.test(location.pathname) ? 'light' : 'dark';
}

function applyGlobalTheme(nextTheme, { persist = true, notify = true } = {}) {
  const normalized = nextTheme === 'light' ? 'light' : 'dark';
  const isLight = normalized === 'light';
  document.documentElement.dataset.theme = normalized;
  document.documentElement.classList.toggle('dark', !isLight);
  document.documentElement.classList.toggle('cd-light-mode', isLight);
  document.documentElement.classList.toggle('light-mode', isLight);
  if (document.body) {
    document.body.classList.toggle('light-mode', isLight);
    document.body.classList.toggle('dark', !isLight);
  }
  if (persist) {
    try {
      localStorage.setItem('chemdex:theme', JSON.stringify(normalized));
      localStorage.setItem('chemdex_doc_theme', normalized);
      localStorage.setItem('chem_theme', normalized);
      localStorage.setItem('theme', normalized);
    } catch {}
  }
  if (notify) {
    window.dispatchEvent(new CustomEvent('chemdex:theme-change', { detail: { theme: normalized } }));
  }
}

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function foldGuideSearch(text) {
  return String(text ?? '')
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

async function openOnboardingGuide(triggerEl, options = {}) {
  const { TOOL_GUIDES, findGuideForRoute, normalizeGuideRoute } = await import('./tool-guides.js');
  const currentRoute = normalizeGuideRoute(options.route || location.pathname);
  let activeGuide = findGuideForRoute(currentRoute);
  let activeTab = options.tab || 'current';
  let activeCategory = 'Tất cả';
  let searchQuery = '';

  let dialog = document.getElementById('cd-onboarding-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'cd-onboarding-dialog';
    dialog.setAttribute('aria-labelledby', 'cd-guide-title');
    document.body.append(dialog);
  }

  const closeGuide = () => {
    try { localStorage.setItem('chemdex:onboarding-seen', '1'); } catch {}
    document.querySelectorAll('.cd-guide-pulse').forEach((el) => el.classList.remove('cd-guide-pulse'));
    dialog.close();
    triggerEl?.focus?.();
  };

  const categories = ['Tất cả', ...new Set(TOOL_GUIDES.map((g) => g.category))];

  const renderDetail = (guide) => {
    const isSamePage = normalizeGuideRoute(guide.href) === currentRoute;
    return `
      <article class="cd-guide-detail" style="--guide-accent:${escapeHtml(guide.color)}">
        <div class="cd-guide-detail-head">
          <div>
            <div class="cd-guide-detail-meta">
              <span class="cd-guide-cat-pill">${escapeHtml(guide.category)}</span>
              <span class="cd-guide-badge">${escapeHtml(guide.badge)}</span>
            </div>
            <h3>${escapeHtml(guide.title)}</h3>
            <p class="cd-guide-purpose">${escapeHtml(guide.purpose)}</p>
          </div>
          ${
            !isSamePage
              ? `<a class="cd-guide-open-btn" href="${escapeHtml(guide.href)}">Mở công cụ này ↗</a>`
              : `<span class="cd-guide-here-pill">Đang mở tại trang này</span>`
          }
        </div>

        <section class="cd-guide-section">
          <h4>📋 Các bước sử dụng chi tiết</h4>
          <ol class="cd-guide-steps">
            ${guide.steps
              .map(
                (step, idx) =>
                  `<li><span class="cd-step-num">${idx + 1}</span><span>${escapeHtml(step)}</span></li>`,
              )
              .join('')}
          </ol>
        </section>

        ${
          guide.example
            ? `<section class="cd-guide-example">
                <h4>🧪 Ví dụ thực hành mẫu</h4>
                <div class="cd-example-row"><strong>Nhập / Thao tác:</strong> <span>${escapeHtml(guide.example.input)}</span></div>
                <div class="cd-example-row"><strong>Kết quả thu được:</strong> <span>${escapeHtml(guide.example.output)}</span></div>
              </section>`
            : ''
        }

        ${
          guide.formulas?.length
            ? `<section class="cd-guide-section">
                <h4>📐 Công thức & Nguyên lý cốt lõi</h4>
                <ul class="cd-guide-formulas">
                  ${guide.formulas.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}
                </ul>
              </section>`
            : ''
        }

        ${
          guide.tips?.length
            ? `<section class="cd-guide-tips-box">
                <h4>💡 Mẹo nhanh & Lưu ý tránh lỗi</h4>
                <ul>
                  ${guide.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
                </ul>
              </section>`
            : ''
        }
      </article>
    `;
  };

  const renderToolGridMarkup = () => {
    const q = foldGuideSearch(searchQuery.trim());
    const filtered = TOOL_GUIDES.filter((g) => {
      if (activeCategory !== 'Tất cả' && g.category !== activeCategory) return false;
      if (!q) return true;
      const hay = foldGuideSearch(`${g.title} ${g.category} ${g.badge} ${g.purpose} ${g.steps.join(' ')}`);
      return hay.includes(q);
    });
    return `
      <div class="cd-guide-count">Hiển thị ${filtered.length} / ${TOOL_GUIDES.length} bộ hướng dẫn chi tiết</div>
      <div class="cd-guide-grid">
        ${filtered
          .map((g) => {
            const isCurrent = normalizeGuideRoute(g.href) === currentRoute;
            return `<div class="cd-guide-card ${isCurrent ? 'is-current' : ''}" style="--guide-accent:${escapeHtml(g.color)}">
              <div class="cd-guide-card-top">
                <span class="cd-guide-cat-pill">${escapeHtml(g.category)}</span>
                <span class="cd-guide-badge">${escapeHtml(g.badge)}</span>
              </div>
              <strong>${escapeHtml(g.title)}</strong>
              <p>${escapeHtml(g.purpose)}</p>
              <div class="cd-guide-card-actions">
                <button type="button" class="cd-guide-read-btn" data-guide-id="${escapeHtml(g.id)}">📖 Xem hướng dẫn từng bước</button>
                <a class="cd-guide-go-link" href="${escapeHtml(g.href)}">Mở ↗</a>
              </div>
            </div>`;
          })
          .join('')}
      </div>
    `;
  };

  const renderAllTools = () => `
      <div class="cd-guide-controls">
        <input
          type="search"
          id="cd-guide-search-input"
          class="cd-guide-search"
          placeholder="Tìm hướng dẫn trong 31 công cụ (VD: Lab 3D, pH, Bảo toàn e, Phổ IR, Chuỗi…)"
          value="${escapeHtml(searchQuery)}"
          aria-label="Tìm kiếm hướng dẫn công cụ"
        />
        <div class="cd-guide-cat-bar" role="tablist" aria-label="Lọc nhóm công cụ">
          ${categories
            .map(
              (cat) =>
                `<button type="button" class="cd-guide-cat-btn ${cat === activeCategory ? 'is-active' : ''}" data-guide-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`,
            )
            .join('')}
        </div>
      </div>
      <div id="cd-guide-list-host">${renderToolGridMarkup()}</div>
    `;

  const renderDialog = () => {
    dialog.innerHTML = `
      <div class="cd-guide-head">
        <div>
          <span class="cd-guide-eyebrow">TRUNG TÂM HƯỚNG DẪN CHI TIẾT · ${TOOL_GUIDES.length} CÔNG CỤ CHEMDEX</span>
          <h2 id="cd-guide-title">${activeTab === 'current' ? escapeHtml(activeGuide.title) : 'Bộ hướng dẫn sử dụng chi tiết từng công cụ'}</h2>
          <p class="cd-guide-sub">Hướng dẫn từng bước kèm ví dụ mẫu, công thức và mẹo tránh lỗi cho toàn bộ phân hệ & 22 công cụ Hóa học.</p>
        </div>
        <button type="button" class="cd-guide-close" aria-label="Đóng hướng dẫn">×</button>
      </div>
      <div class="cd-guide-tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${activeTab === 'current'}" class="cd-guide-tab ${activeTab === 'current' ? 'is-active' : ''}" data-guide-tab="current">
          📖 Hướng dẫn công cụ đang xem
        </button>
        <button type="button" role="tab" aria-selected="${activeTab === 'all'}" class="cd-guide-tab ${activeTab === 'all' ? 'is-active' : ''}" data-guide-tab="all">
          🗂️ Tất cả ${TOOL_GUIDES.length} công cụ & phân hệ
        </button>
      </div>
      <div class="cd-guide-body">
        ${activeTab === 'current' ? renderDetail(activeGuide) : renderAllTools()}
      </div>
      <div class="cd-guide-foot">
        <span class="cd-guide-note">Phím tắt: <strong>Ctrl+K</strong> tìm toàn web · Bấm nút <strong>?</strong> ở bất kỳ trang nào để mở đúng hướng dẫn trang đó.</span>
        <div class="cd-guide-foot-actions">
          ${
            activeTab === 'current'
              ? `<button type="button" class="cd-guide-secondary" data-guide-tab="all">Xem đủ ${TOOL_GUIDES.length} hướng dẫn →</button>`
              : `<button type="button" class="cd-guide-secondary" data-guide-tab="current">← Về trang hiện tại</button>`
          }
          <button type="button" class="cd-guide-done">Đã hiểu!</button>
        </div>
      </div>
    `;

    dialog.querySelector('.cd-guide-close').onclick = closeGuide;
    dialog.querySelector('.cd-guide-done').onclick = closeGuide;
    dialog.querySelectorAll('[data-guide-tab]').forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-guide-tab');
        if (activeTab === 'current' && !activeGuide) activeGuide = findGuideForRoute(currentRoute);
        renderDialog();
      };
    });
    dialog.querySelectorAll('[data-guide-cat]').forEach((btn) => {
      btn.onclick = () => {
        activeCategory = btn.getAttribute('data-guide-cat');
        renderDialog();
      };
    });
    const bindListEvents = () => {
      dialog.querySelectorAll('[data-guide-id]').forEach((btn) => {
        btn.onclick = () => {
          const found = TOOL_GUIDES.find((g) => g.id === btn.getAttribute('data-guide-id'));
          if (found) {
            activeGuide = found;
            activeTab = 'current';
            renderDialog();
          }
        };
      });
      dialog.querySelectorAll('a').forEach((a) =>
        a.addEventListener('click', () => {
          try { localStorage.setItem('chemdex:onboarding-seen', '1'); } catch {}
        }),
      );
    };
    bindListEvents();
    const searchEl = dialog.querySelector('#cd-guide-search-input');
    if (searchEl) {
      searchEl.oninput = (e) => {
        searchQuery = e.target.value;
        const host = dialog.querySelector('#cd-guide-list-host');
        if (host) {
          host.innerHTML = renderToolGridMarkup();
          bindListEvents();
        }
      };
    }
  };

  if (!dialog.dataset.backdropBound) {
    dialog.dataset.backdropBound = '1';
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeGuide();
    });
  }

  renderDialog();
  try { localStorage.setItem('chemdex:onboarding-seen', '1'); } catch {}
  document.querySelectorAll('.cd-guide-pulse').forEach((el) => el.classList.remove('cd-guide-pulse'));
  if (!dialog.open) dialog.showModal();
}

function registerServiceWorker() {
  if (import.meta.env?.DEV) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!['https:', 'http:'].includes(location.protocol)) return;
  // Installed apps sync automatically, including after an interrupted first launch.
  const sync = async () => {
    if (!navigator.onLine) return;
    const {active} = await navigator.serviceWorker.ready;
    if (!active) return;
    const channel = new MessageChannel();
    channel.port1.onmessage = ({data}) => {
      channel.port1.close();
      if (!data.ready || data.update) {
        const progress = new MessageChannel();
        progress.port1.onmessage = ({data}) => {
          if (!data.progress) progress.port1.close();
        };
        active.postMessage('tools-download', [progress.port2]);
      }
    };
    active.postMessage('tools-status', [channel.port2]);
  };
  const installed = () => matchMedia('(display-mode: standalone)').matches ||
    navigator.standalone || matchMedia('(display-mode: fullscreen)').matches;
  const refresh = () => { if (installed()) void sync(); };
  window.addEventListener('appinstalled', sync);
  window.addEventListener('online', refresh);
  navigator.serviceWorker.addEventListener('controllerchange', refresh);
  navigator.serviceWorker.register('/sw.js').then(refresh).catch(() => {});
}

export function mountSidebar() {
  if (typeof document === 'undefined') return;
  if (new URLSearchParams(location.search).get('embed') === '1' || document.getElementById('chemdex-sidebar')) return;
  const initialTheme = getStoredTheme();
  applyGlobalTheme(initialTheme, { persist: false, notify: true });
  document.documentElement.classList.add('chemdex-shell');
  document.documentElement.classList.add('sidebar-collapsed');
  try { document.documentElement.classList.toggle('sidebar-collapsed', localStorage.getItem('chemdex:sidebar-collapsed') !== 'false'); } catch {}

  let seenOnboarding = false;
  try { seenOnboarding = localStorage.getItem('chemdex:onboarding-seen') === '1'; } catch {}

  const path = location.pathname;
  const active = path.includes('cau-truc-3d') ? 'structures' : path.startsWith('/tien-ich') ? 'tools' : path.includes('tai-lieu-so') ? 'library' : path.includes('cong-dong') ? 'community' : path.includes('lab-safety') ? 'safety' : path.includes('lab-2d') ? 'lab2d' : path.includes('lab-3d') ? 'lab3d' : path.includes('dau-truong') ? 'arena' : 'elements';
  const link = (href, label, key, symbol, color) => `<a href="${href}" class="cd-nav-link" ${key === active ? 'aria-current="page"' : ''} title="${label}" style="--nav-color:${color}">${icon(symbol)}<span class="cd-nav-label">${label}</span>${key === active ? '<span class="cd-active-dot"></span>' : ''}</a>`;
  const sidebar = document.createElement('aside');
  sidebar.id = 'chemdex-sidebar';
  sidebar.setAttribute('aria-label', 'Điều hướng ChemDex');
  sidebar.innerHTML = `<button class="cd-menu-close" aria-label="Đóng menu điều hướng">×</button><a class="cd-brand" href="/" aria-label="ChemDex trang chủ"><span class="cd-logo"><img src="/assets/icon/chemdex-64.png" width="36" height="36" alt=""></span><span class="cd-nav-label">Chem<span>Dex</span></span></a><button class="cd-quick-search" id="open-search" aria-label="Tìm kiếm nhanh toàn web" title="Tìm kiếm nhanh (Ctrl+K)">${icon('search')}<span class="cd-nav-label">Tìm nhanh…</span><kbd class="cd-nav-label">Ctrl K</kbd></button><nav aria-label="Điều hướng chính">${link('/', 'Bảng Tuần Hoàn', 'elements', 'table', '#60a5fa')}${link('/trung-tam/tai-lieu-so/', 'Tài Liệu Số', 'library', 'book', '#34d399')}${link('/trung-tam/cong-dong/', 'Cộng đồng', 'community', 'users', '#38bdf8')}${link('/tien-ich/', 'Tiện Ích Học Tập', 'tools', 'tools', '#60a5fa')}${link('/tien-ich/cau-truc-3d/', 'Cấu Trúc 3D', 'structures', 'cube', '#34d399')}<details class="cd-lab-menu" ${['safety', 'lab2d', 'lab3d'].includes(active) ? 'open' : ''}><summary title="Thí Nghiệm" style="--nav-color:#c084fc">${icon('flask')}<span class="cd-nav-label">Thí Nghiệm</span><span class="cd-chevron">${icon('chevron')}</span></summary><div class="cd-submenu">${link('/lab-safety/', 'An Toàn & Giải Cứu Lab', 'safety', 'shield', '#34d399')}${link('/lab-2d/', 'Lab 2D', 'lab2d', 'flask', '#38bdf8')}${link('/lab-3d/', 'Lab 3D', 'lab3d', 'flask', '#22d3ee')}</div></details>${link('/dau-truong/', 'Đấu Trường Hóa Học', 'arena', 'trophy', '#facc15')}</nav><div class="cd-sidebar-bottom"><button id="cd-open-guide" class="cd-utility-btn ${seenOnboarding ? '' : 'cd-guide-pulse'}" aria-label="Hướng dẫn nhanh 8 phân hệ" title="Hướng dẫn nhanh ChemDex">${icon('help')}<span class="cd-nav-label">Hướng dẫn nhanh</span></button><button id="cd-theme-toggle" class="cd-utility-btn" aria-label="Chuyển chế độ Tối / Sáng" title="Đổi giao diện Sáng / Tối toàn hệ thống">${icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')}<span class="cd-nav-label" data-theme-label>${document.documentElement.dataset.theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'}</span></button><button id="cd-collapse" aria-label="Thu gọn menu" aria-expanded="true" title="Thu gọn menu">${icon('chevron')}<span class="cd-nav-label">Thu gọn thanh bên</span></button></div>`;
  document.body.prepend(sidebar);

  const overlay = document.createElement('button');
  overlay.className = 'cd-mobile-overlay';
  overlay.setAttribute('aria-label', 'Đóng menu điều hướng');
  overlay.tabIndex = -1;

  const mobileBar = document.createElement('div');
  mobileBar.className = 'cd-mobile-bar';
  const mobile = document.createElement('button');
  mobile.className = 'cd-mobile-toggle';
  mobile.innerHTML = icon('menu') + '<img src="/assets/icon/chemdex-64.png" width="26" height="26" style="border-radius:7px" alt=""><span>ChemDex</span>';
  mobile.setAttribute('aria-controls', 'chemdex-sidebar');
  mobile.setAttribute('aria-label', 'Mở menu điều hướng');
  mobile.setAttribute('aria-expanded', 'false');

  const mobileActions = document.createElement('div');
  mobileActions.className = 'cd-mobile-actions';
  mobileActions.innerHTML = `
    <button type="button" class="cd-mobile-action" id="cd-mobile-theme" aria-label="Chuyển chế độ Tối / Sáng" title="Đổi giao diện Sáng / Tối">${icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')}</button>
    <button type="button" class="cd-mobile-action" id="cd-mobile-search" aria-label="Tìm kiếm nhanh toàn web" title="Tìm nhanh">${icon('search')}</button>
    <button type="button" class="cd-mobile-action ${seenOnboarding ? '' : 'cd-guide-pulse'}" id="cd-mobile-guide" aria-label="Hướng dẫn nhanh" title="Hướng dẫn 8 phân hệ">${icon('help')}</button>
  `;
  mobileBar.append(mobile, mobileActions);
  document.body.append(overlay, mobileBar);

  let activeThemeTransition = null;

  const runViewTransition = (kind, updateFn, { before, onReady, after } = {}) => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof document.startViewTransition !== 'function') {
      before?.();
      updateFn();
      if (kind === 'theme') delete document.documentElement.dataset.themeTransition;
      after?.();
      return null;
    }

    if (activeThemeTransition) {
      try { activeThemeTransition.skipTransition?.(); } catch {}
      activeThemeTransition = null;
    }

    const root = document.documentElement;
    if (kind === 'theme') root.classList.add('cd-theme-switching');
    root.dataset.vtKind = kind;
    before?.();

    let transition;
    try {
      transition = document.startViewTransition(() => updateFn());
    } catch {
      root.classList.remove('cd-theme-switching');
      delete root.dataset.vtKind;
      delete root.dataset.themeTransition;
      updateFn();
      after?.();
      return null;
    }

    activeThemeTransition = transition;
    // Skipping a transition rejects ready even when there is no animation.
    transition.ready.then(() => onReady?.(transition)).catch(() => {});
    transition.finished
      .catch(() => {})
      .finally(() => {
        if (activeThemeTransition !== transition) return;
        activeThemeTransition = null;
        root.classList.remove('cd-theme-switching');
        delete root.dataset.vtKind;
        delete root.dataset.themeTransition;
        after?.();
      });

    return transition;
  };

  window.__cdTransition = runViewTransition;

  const syncThemeButtons = (animateIcon = false) => {
    const isLight = document.documentElement.dataset.theme === 'light';
    const svg = icon(isLight ? 'moon' : 'sun');
    const sideBtn = sidebar.querySelector('#cd-theme-toggle');
    const mobBtn = mobileBar.querySelector('#cd-mobile-theme');
    if (sideBtn) {
      sideBtn.innerHTML = `${svg}<span class="cd-nav-label" data-theme-label>${isLight ? 'Chế độ tối' : 'Chế độ sáng'}</span>`;
      sideBtn.setAttribute('aria-pressed', String(isLight));
      if (animateIcon) {
        sideBtn.classList.remove('cd-theme-pop');
        void sideBtn.offsetWidth;
        sideBtn.classList.add('cd-theme-pop');
      }
    }
    if (mobBtn) {
      mobBtn.innerHTML = svg;
      mobBtn.setAttribute('aria-pressed', String(isLight));
      mobBtn.title = isLight ? 'Chuyển sang chế độ tối' : 'Chuyển sang chế độ sáng';
      if (animateIcon) {
        mobBtn.classList.remove('cd-theme-pop');
        void mobBtn.offsetWidth;
        mobBtn.classList.add('cd-theme-pop');
      }
    }
  };

  const getTransitionOrigin = (event, triggerEl) => {
    if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number' && (event.clientX !== 0 || event.clientY !== 0)) {
      return { x: event.clientX, y: event.clientY };
    }
    const rect = triggerEl?.getBoundingClientRect?.();
    if (rect && rect.width && rect.height) {
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  };

  const runFallbackThemeWave = (next, x, y, endRadius) => {
    const oldVeil = document.getElementById('cd-theme-veil');
    if (oldVeil) oldVeil.remove();

    const veil = document.createElement('div');
    veil.id = 'cd-theme-veil';
    veil.className = next === 'light' ? 'is-to-light' : 'is-to-dark';
    veil.style.setProperty('--cd-tx', `${x}px`);
    veil.style.setProperty('--cd-ty', `${y}px`);
    veil.style.setProperty('--cd-tr', `${endRadius}px`);
    document.body.appendChild(veil);

    const expand = veil.animate(
      [
        { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0.96 },
        { clipPath: `circle(${endRadius}px at ${x}px ${y}px)`, opacity: 0.98 },
      ],
      { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
    );

    expand.finished
      .catch(() => {})
      .then(() => {
        applyGlobalTheme(next);
        syncThemeButtons(true);
        const fade = veil.animate([{ opacity: 0.98 }, { opacity: 0 }], {
          duration: 280,
          easing: 'ease-out',
          fill: 'forwards',
        });
        return fade.finished.catch(() => {});
      })
      .finally(() => {
        veil.remove();
      });
  };

  const handleToggleTheme = (event) => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    const triggerEl = event?.currentTarget || sidebar.querySelector('#cd-theme-toggle');
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      applyGlobalTheme(next);
      syncThemeButtons(false);
      return;
    }

    const { x, y } = getTransitionOrigin(event, triggerEl);
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    ) + 12;

    if (typeof document.startViewTransition !== 'function') {
      runFallbackThemeWave(next, x, y, endRadius);
      return;
    }

    const root = document.documentElement;
    root.dataset.themeTransition = next === 'light' ? 'to-light' : 'to-dark';
    const isToLight = next === 'light';

    runViewTransition(
      'theme',
      () => {
        applyGlobalTheme(next);
        syncThemeButtons(false);
      },
      {
        onReady: () => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
              filter: isToLight
                ? ['brightness(1.1) saturate(1.05)', 'brightness(1) saturate(1)']
                : ['brightness(0.88) saturate(1.08)', 'brightness(1) saturate(1)'],
            },
            {
              duration: 620,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
          root.animate(
            {
              filter: isToLight
                ? ['brightness(1)', 'brightness(0.84)']
                : ['brightness(1)', 'brightness(0.88)'],
            },
            {
              duration: 620,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-old(root)',
            },
          );
        },
        after: () => {
          syncThemeButtons(true);
        },
      },
    );
  };

  sidebar.querySelector('#cd-theme-toggle').onclick = handleToggleTheme;
  mobileBar.querySelector('#cd-mobile-theme').onclick = handleToggleTheme;
  syncThemeButtons();
  window.addEventListener('storage', (event) => {
    if (event.key === null || event.key === 'chemdex:theme' || event.key === 'chemdex_doc_theme' || event.key === 'chem_theme') {
      if (getStoredTheme() === document.documentElement.dataset.theme) return;
      applyGlobalTheme(getStoredTheme(), { persist: false, notify: true });
      syncThemeButtons();
    }
  });

  const toggleMobile = (force) => {
    const open = force ?? !document.documentElement.classList.contains('cd-menu-open');
    document.documentElement.classList.toggle('cd-menu-open', open);
    mobile.setAttribute('aria-expanded', String(open));
    if (open) sidebar.querySelector('a').focus(); else mobile.focus();
  };
  mobile.onclick = () => toggleMobile();
  overlay.onclick = () => toggleMobile(false);
  sidebar.querySelector('.cd-menu-close').onclick = () => toggleMobile(false);
  sidebar.querySelectorAll('a').forEach(linkEl => linkEl.addEventListener('click', () => { if (matchMedia('(max-width: 767px)').matches) toggleMobile(false); }));
  matchMedia('(max-width: 767px)').addEventListener('change', () => { document.documentElement.classList.remove('cd-menu-open'); mobile.setAttribute('aria-expanded', 'false'); });
  window.addEventListener('chemdex:toggle-menu', () => matchMedia('(max-width: 767px)').matches ? toggleMobile() : sidebar.querySelector('#cd-collapse').click());

  const collapse = sidebar.querySelector('#cd-collapse');
  const sync = () => {
    const collapsed = document.documentElement.classList.contains('sidebar-collapsed');
    collapse.setAttribute('aria-expanded', String(!collapsed));
    collapse.setAttribute('aria-label', collapsed ? 'Mở rộng menu' : 'Thu gọn menu');
    collapse.title = collapse.getAttribute('aria-label');
    window.dispatchEvent(new Event('resize'));
  };
  collapse.onclick = () => {
    document.documentElement.classList.toggle('sidebar-collapsed');
    try { localStorage.setItem('chemdex:sidebar-collapsed', String(document.documentElement.classList.contains('sidebar-collapsed'))); } catch {}
    sync();
  };
  sidebar.querySelector('summary').onclick = () => {
    if (document.documentElement.classList.contains('sidebar-collapsed')) {
      collapse.click(); sidebar.querySelector('details').open = false;
    }
  };

  let searchModule = null;
  let searchModulePromise = null;
  const openSearch = (originEl) => {
    const opener = originEl || sidebar.querySelector('#open-search');
    if (searchModule) {
      searchModule.openSearch(opener);
      return;
    }
    searchModulePromise ||= import('./search.js').then(
      (mod) => {
        searchModule = mod;
        return mod;
      },
      (err) => {
        searchModulePromise = null;
        throw err;
      },
    );
    searchModulePromise.then((mod) => mod.openSearch(opener)).catch(() => {});
  };
  sidebar.querySelector('#open-search').onclick = () => openSearch(sidebar.querySelector('#open-search'));
  mobileBar.querySelector('#cd-mobile-search').onclick = () => openSearch(mobileBar.querySelector('#cd-mobile-search'));

  sidebar.querySelector('#cd-open-guide').onclick = () => {
    if (matchMedia('(max-width: 767px)').matches) toggleMobile(false);
    openOnboardingGuide(sidebar.querySelector('#cd-open-guide'));
  };
  mobileBar.querySelector('#cd-mobile-guide').onclick = () => openOnboardingGuide(mobileBar.querySelector('#cd-mobile-guide'));
  window.addEventListener('chemdex:open-guide', (e) => {
    const detail = e && typeof e === 'object' && 'detail' in e ? e.detail : {};
    openOnboardingGuide(null, detail || {});
  });

  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openSearch(); }
    if (event.key === 'Escape' && document.documentElement.classList.contains('cd-menu-open')) toggleMobile(false);
    if (event.key === 'Tab' && document.documentElement.classList.contains('cd-menu-open')) {
      const items = [...sidebar.querySelectorAll('a,button,summary')].filter(el => el.getClientRects().length);
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
    }
  });
  sync();
  syncThemeButtons();
  initInteractiveEffects();
  initRouteProgressBar();
  registerServiceWorker();
}

function initRouteProgressBar() {
  if (typeof document === 'undefined' || document.getElementById('cd-nav-progress')) return;
  const bar = document.createElement('div');
  bar.id = 'cd-nav-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  let clearTimer = 0;
  const reset = () => {
    clearTimeout(clearTimer);
    bar.classList.remove('is-loading', 'is-done');
  };

  window.addEventListener('pageshow', reset);

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;
    let url;
    try { url = new URL(anchor.href, location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;

    clearTimeout(clearTimer);
    bar.classList.remove('is-done');
    void bar.offsetWidth;
    bar.classList.add('is-loading');
    // Safety auto-finish in case navigation is cancelled or stays on page
    clearTimer = setTimeout(() => {
      bar.classList.remove('is-loading');
      bar.classList.add('is-done');
    }, 3500);
  });
}

function initInteractiveEffects() {
  if (typeof window === 'undefined') return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
  if (reduce || !finePointer) return;

  const SPOTLIGHT_SELECTOR =
    '.element, .tool-card, .compound-card, .explore-card, .visual-card, .detail-media-block, .suggestion-card, .cd-nav-link, .doc-card, .reader-rec-card';
  let activeEl = null;
  let pendingX = 0;
  let pendingY = 0;
  let rafId = 0;

  const flush = () => {
    rafId = 0;
    if (!activeEl || !activeEl.isConnected) return;
    const rect = activeEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = (((pendingX - rect.left) / rect.width) * 100).toFixed(1);
    const y = (((pendingY - rect.top) / rect.height) * 100).toFixed(1);
    activeEl.style.setProperty('--cd-mx', `${x}%`);
    activeEl.style.setProperty('--cd-my', `${y}%`);
  };

  document.addEventListener(
    'pointermove',
    (event) => {
      const target = event.target?.closest?.(SPOTLIGHT_SELECTOR);
      if (!target) {
        activeEl = null;
        return;
      }
      activeEl = target;
      pendingX = event.clientX;
      pendingY = event.clientY;
      if (!rafId) rafId = requestAnimationFrame(flush);
    },
    { passive: true },
  );
}
mountSidebar();
