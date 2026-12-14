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
  { href: '/on-tap/', title: '9. Ôn Tập Chuẩn GDPT 2018 & 1v1', badge: 'Đúng/Sai 4 ý + Trả lời ngắn + Điểm yếu', desc: 'Luyện đề 3 phần chuẩn thi Tốt nghiệp THPT mới, tự gom câu sai để ôn điểm yếu và đấu tốc độ 1v1 không cần đăng nhập.', color: '#c084fc', symbol: 'quiz' },
  { href: '/dau-truong/', title: '10. Đấu Trường Hóa Học (Arena)', badge: 'Chơi Khách 1 chạm + Xếp hạng', desc: 'Thi đấu solo hoặc tạo phòng thi cùng cả lớp, thử thách hằng ngày Streak và sổ tay câu sai.', color: '#facc15', symbol: 'trophy' },
];

export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? icons.atom}</svg>`;

function getStoredTheme() {
  try {
    const raw = localStorage.getItem('chemdex:theme');
    if (raw) {
      const parsed = raw.startsWith('"') ? JSON.parse(raw) : raw;
      if (parsed === 'light' || parsed === 'dark') return parsed;
    }
    const docTheme = localStorage.getItem('chemdex_doc_theme');
    if (docTheme === 'light' || docTheme === 'dark') return docTheme;
  } catch {}
  return 'dark';
}

function applyGlobalTheme(nextTheme) {
  const isLight = nextTheme === 'light';
  document.documentElement.dataset.theme = nextTheme;
  document.documentElement.classList.toggle('dark', !isLight);
  document.documentElement.classList.toggle('cd-light-mode', isLight);
  if (document.body) {
    document.body.classList.toggle('light-mode', isLight);
  }
  try {
    localStorage.setItem('chemdex:theme', JSON.stringify(nextTheme));
    localStorage.setItem('chemdex_doc_theme', nextTheme);
    localStorage.setItem('theme', nextTheme);
  } catch {}
  window.dispatchEvent(new CustomEvent('chemdex:theme-change', { detail: { theme: nextTheme } }));
}

function openOnboardingGuide(triggerEl) {
  let dialog = document.getElementById('cd-onboarding-dialog');
  if (!dialog) {
    dialog = document.createElement('dialog');
    dialog.id = 'cd-onboarding-dialog';
    dialog.setAttribute('aria-labelledby', 'cd-guide-title');
    dialog.innerHTML = `
      <div class="cd-guide-head">
        <div>
          <span class="cd-guide-eyebrow">HƯỚNG DẪN NHANH · DÀNH CHO NGƯỜI MỚI</span>
          <h2 id="cd-guide-title">Khám phá toàn bộ hệ sinh thái ChemDex</h2>
          <p class="cd-guide-sub">Mọi công cụ học Hóa THPT GDPT 2018 đều miễn phí ngay trên trình duyệt — dùng tốt trên cả điện thoại và máy tính.</p>
        </div>
        <button type="button" class="cd-guide-close" aria-label="Đóng hướng dẫn">×</button>
      </div>
      <div class="cd-guide-tips">
        <span><strong>⌨️ Ctrl+K</strong> Tìm nhanh toàn web</span>
        <span><strong>🔊 Audio IUPAC</strong> Phát âm 118 nguyên tố</span>
        <span><strong>📱 Di động</strong> Chạm nút Menu hoặc thẻ gọn</span>
        <span><strong>🌙 Ban đêm</strong> Đổi Sáng/Tối ở thanh bên</span>
      </div>
      <div class="cd-guide-grid">
        ${MODULES_GUIDE.map(
          (m) => `<a class="cd-guide-card" href="${m.href}" style="--guide-accent:${m.color}">
            <div class="cd-guide-card-top">
              <span class="cd-guide-icon">${icon(m.symbol)}</span>
              <span class="cd-guide-badge">${m.badge}</span>
            </div>
            <strong>${m.title}</strong>
            <p>${m.desc}</p>
          </a>`,
        ).join('')}
      </div>
      <div class="cd-guide-foot">
        <span class="cd-guide-note">Mẹo: Có thể mở lại hướng dẫn này bất kỳ lúc nào qua nút <strong>?</strong> ở thanh điều hướng.</span>
        <button type="button" class="cd-guide-done">Đã hiểu, bắt đầu học!</button>
      </div>
    `;
    document.body.append(dialog);
    const closeGuide = () => {
      try { localStorage.setItem('chemdex:onboarding-seen', '1'); } catch {}
      document.querySelectorAll('.cd-guide-pulse').forEach((el) => el.classList.remove('cd-guide-pulse'));
      dialog.close();
      triggerEl?.focus?.();
    };
    dialog.querySelector('.cd-guide-close').onclick = closeGuide;
    dialog.querySelector('.cd-guide-done').onclick = closeGuide;
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeGuide();
    });
    dialog.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        try { localStorage.setItem('chemdex:onboarding-seen', '1'); } catch {}
      }),
    );
  }
  try { localStorage.setItem('chemdex:onboarding-seen', '1'); } catch {}
  document.querySelectorAll('.cd-guide-pulse').forEach((el) => el.classList.remove('cd-guide-pulse'));
  if (!dialog.open) dialog.showModal();
}

function registerServiceWorker() {
  if (import.meta.env?.DEV) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!['https:', 'http:'].includes(location.protocol)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, { once: true });
}

export function mountSidebar() {
  if (typeof document === 'undefined') return;
  if (new URLSearchParams(location.search).get('embed') === '1' || document.getElementById('chemdex-sidebar')) return;
  if (!document.documentElement.dataset.theme) {
    const initialTheme = getStoredTheme();
    document.documentElement.dataset.theme = initialTheme;
    document.documentElement.classList.toggle('dark', initialTheme === 'dark');
    document.documentElement.classList.toggle('cd-light-mode', initialTheme === 'light');
  }
  document.documentElement.classList.add('chemdex-shell');
  document.documentElement.classList.add('sidebar-collapsed');
  try { document.documentElement.classList.toggle('sidebar-collapsed', localStorage.getItem('chemdex:sidebar-collapsed') !== 'false'); } catch {}

  let seenOnboarding = false;
  try { seenOnboarding = localStorage.getItem('chemdex:onboarding-seen') === '1'; } catch {}

  const path = location.pathname;
  const active = path.includes('cau-truc-3d') ? 'structures' : path.startsWith('/tien-ich') ? 'tools' : path.includes('tai-lieu-so') ? 'library' : path.includes('cong-dong') ? 'community' : path.includes('lab-safety') ? 'safety' : path.includes('lab-2d') ? 'lab2d' : path.includes('lab-3d') ? 'lab3d' : path.includes('on-tap') ? 'study' : path.includes('dau-truong') ? 'arena' : 'elements';
  const link = (href, label, key, symbol, color) => `<a href="${href}" class="cd-nav-link" ${key === active ? 'aria-current="page"' : ''} title="${label}" style="--nav-color:${color}">${icon(symbol)}<span class="cd-nav-label">${label}</span>${key === active ? '<span class="cd-active-dot"></span>' : ''}</a>`;
  const sidebar = document.createElement('aside');
  sidebar.id = 'chemdex-sidebar';
  sidebar.setAttribute('aria-label', 'Điều hướng ChemDex');
  sidebar.innerHTML = `<button class="cd-menu-close" aria-label="Đóng menu điều hướng">×</button><a class="cd-brand" href="/" aria-label="ChemDex trang chủ"><span class="cd-logo">${icon('atom')}</span><span class="cd-nav-label">Chem<span>Dex</span></span></a><button class="cd-quick-search" id="open-search" aria-label="Tìm kiếm nhanh toàn web" title="Tìm kiếm nhanh (Ctrl+K)">${icon('search')}<span class="cd-nav-label">Tìm nhanh…</span><kbd class="cd-nav-label">Ctrl K</kbd></button><nav aria-label="Điều hướng chính">${link('/', 'Bảng Tuần Hoàn', 'elements', 'table', '#60a5fa')}${link('/trung-tam/tai-lieu-so/', 'Tài Liệu Số', 'library', 'book', '#34d399')}${link('/trung-tam/cong-dong/', 'Cộng đồng', 'community', 'users', '#38bdf8')}${link('/tien-ich/', 'Tiện Ích Học Tập', 'tools', 'tools', '#60a5fa')}${link('/tien-ich/cau-truc-3d/', 'Cấu Trúc 3D', 'structures', 'cube', '#34d399')}<details class="cd-lab-menu" ${['safety', 'lab2d', 'lab3d', 'study'].includes(active) ? 'open' : ''}><summary title="Thí Nghiệm & Ôn Tập" style="--nav-color:#c084fc">${icon('flask')}<span class="cd-nav-label">Thí Nghiệm</span><span class="cd-chevron">${icon('chevron')}</span></summary><div class="cd-submenu">${link('/lab-safety/', 'An Toàn & Giải Cứu Lab', 'safety', 'shield', '#34d399')}${link('/lab-2d/', 'Lab 2D', 'lab2d', 'flask', '#38bdf8')}${link('/lab-3d/', 'Lab 3D', 'lab3d', 'flask', '#22d3ee')}${link('/on-tap/', 'Ôn Tập GDPT 2018', 'study', 'quiz', '#c084fc')}</div></details>${link('/dau-truong/', 'Đấu Trường Hóa Học', 'arena', 'trophy', '#facc15')}</nav><div class="cd-sidebar-bottom"><button id="cd-open-guide" class="cd-utility-btn ${seenOnboarding ? '' : 'cd-guide-pulse'}" aria-label="Hướng dẫn nhanh 8 phân hệ" title="Hướng dẫn nhanh ChemDex">${icon('help')}<span class="cd-nav-label">Hướng dẫn nhanh</span></button><button id="cd-theme-toggle" class="cd-utility-btn" aria-label="Chuyển chế độ Tối / Sáng" title="Đổi giao diện Tối / Sáng">${icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')}<span class="cd-nav-label" data-theme-label>${document.documentElement.dataset.theme === 'light' ? 'Nền tối ban đêm' : 'Nền sáng'}</span></button><button id="cd-collapse" aria-label="Thu gọn menu" aria-expanded="true" title="Thu gọn menu">${icon('chevron')}<span class="cd-nav-label">Thu gọn thanh bên</span></button></div>`;
  document.body.prepend(sidebar);

  const overlay = document.createElement('button');
  overlay.className = 'cd-mobile-overlay';
  overlay.setAttribute('aria-label', 'Đóng menu điều hướng');
  overlay.tabIndex = -1;

  const mobileBar = document.createElement('div');
  mobileBar.className = 'cd-mobile-bar';
  const mobile = document.createElement('button');
  mobile.className = 'cd-mobile-toggle';
  mobile.innerHTML = icon('menu') + '<span>ChemDex</span>';
  mobile.setAttribute('aria-controls', 'chemdex-sidebar');
  mobile.setAttribute('aria-label', 'Mở menu điều hướng');
  mobile.setAttribute('aria-expanded', 'false');

  const mobileActions = document.createElement('div');
  mobileActions.className = 'cd-mobile-actions';
  mobileActions.innerHTML = `
    <button type="button" class="cd-mobile-action" id="cd-mobile-search" aria-label="Tìm kiếm nhanh toàn web" title="Tìm nhanh">${icon('search')}</button>
    <button type="button" class="cd-mobile-action" id="cd-mobile-theme" aria-label="Chuyển chế độ Tối / Sáng" title="Đổi nền Tối / Sáng">${icon(document.documentElement.dataset.theme === 'light' ? 'moon' : 'sun')}</button>
    <button type="button" class="cd-mobile-action ${seenOnboarding ? '' : 'cd-guide-pulse'}" id="cd-mobile-guide" aria-label="Hướng dẫn nhanh" title="Hướng dẫn 8 phân hệ">${icon('help')}</button>
  `;
  mobileBar.append(mobile, mobileActions);
  document.body.append(overlay, mobileBar);

  const syncThemeButtons = () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    const svg = icon(isLight ? 'moon' : 'sun');
    const sideBtn = sidebar.querySelector('#cd-theme-toggle');
    if (sideBtn) {
      sideBtn.innerHTML = `${svg}<span class="cd-nav-label" data-theme-label>${isLight ? 'Nền tối ban đêm' : 'Nền sáng'}</span>`;
    }
    const mobBtn = mobileBar.querySelector('#cd-mobile-theme');
    if (mobBtn) mobBtn.innerHTML = svg;
  };

  const handleToggleTheme = () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyGlobalTheme(next);
    syncThemeButtons();
  };

  sidebar.querySelector('#cd-theme-toggle').onclick = handleToggleTheme;
  mobileBar.querySelector('#cd-mobile-theme').onclick = handleToggleTheme;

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

  const openSearch = async (originEl) => {
    const { openSearch } = await import('./search.js');
    openSearch(originEl || sidebar.querySelector('#open-search'));
  };
  sidebar.querySelector('#open-search').onclick = () => openSearch(sidebar.querySelector('#open-search'));
  mobileBar.querySelector('#cd-mobile-search').onclick = () => openSearch(mobileBar.querySelector('#cd-mobile-search'));

  sidebar.querySelector('#cd-open-guide').onclick = () => {
    if (matchMedia('(max-width: 767px)').matches) toggleMobile(false);
    openOnboardingGuide(sidebar.querySelector('#cd-open-guide'));
  };
  mobileBar.querySelector('#cd-mobile-guide').onclick = () => openOnboardingGuide(mobileBar.querySelector('#cd-mobile-guide'));
  window.addEventListener('chemdex:open-guide', () => openOnboardingGuide());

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
  registerServiceWorker();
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
