// ============================================================================
//  HSG·OJ — VIP PRO Brand Identity, Bespoke Animated SVG Emblem & Logo Suite
//  - Razor-sharp scalable crest for Navbar, Hero, Auth, Curtain, Guide & PDF
//  - Unique gradient IDs per instance so multiple SVGs never collide in DOM
// ============================================================================

let _brandUid = 0;

export function renderBrandEmblemSvg(size = 36, extraCls = '') {
  _brandUid = (_brandUid + 1) % 100000;
  const p = `hsgb${_brandUid}`;
  const s = Math.max(16, Number(size) || 36);
  return `
    <svg class="hsg-brand-emblem ${extraCls}" viewBox="0 0 128 128" width="${s}" height="${s}" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="${p}bg" x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#090f24"/>
          <stop offset="48%" stop-color="#172554"/>
          <stop offset="100%" stop-color="#1e1b4b"/>
        </linearGradient>
        <linearGradient id="${p}rim" x1="14" y1="6" x2="114" y2="122" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="32%" stop-color="#f59e0b"/>
          <stop offset="66%" stop-color="#38bdf8"/>
          <stop offset="100%" stop-color="#c084fc"/>
        </linearGradient>
        <linearGradient id="${p}bolt" x1="54" y1="22" x2="74" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fef9c3"/>
          <stop offset="50%" stop-color="#fbbf24"/>
          <stop offset="100%" stop-color="#f97316"/>
        </linearGradient>
        <linearGradient id="${p}cyan" x1="28" y1="46" x2="50" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#67e8f9"/>
          <stop offset="100%" stop-color="#3b82f6"/>
        </linearGradient>
        <linearGradient id="${p}vio" x1="78" y1="46" x2="100" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e879f9"/>
          <stop offset="100%" stop-color="#6366f1"/>
        </linearGradient>
        <filter id="${p}gl" x="-22%" y="-22%" width="144%" height="144%">
          <feGaussianBlur stdDeviation="2.6" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <!-- Outer Shield Crest -->
      <path d="M64 6L114 26V64C114 93.5 92.8 113.2 64 122C35.2 113.2 14 93.5 14 64V26L64 6Z" fill="url(#${p}bg)" stroke="url(#${p}rim)" stroke-width="4.8" stroke-linejoin="round"/>
      <!-- Inner Facet -->
      <path d="M64 15L105 31.5V63C105 87.2 87.6 104 64 111.6C40.4 104 23 87.2 23 63V31.5L64 15Z" fill="#0b1120" fill-opacity="0.58" stroke="url(#${p}rim)" stroke-opacity="0.45" stroke-width="1.6"/>
      <!-- Orbital Energy Ring -->
      <ellipse cx="64" cy="65" rx="37" ry="18" transform="rotate(-24 64 65)" stroke="#38bdf8" stroke-opacity="0.28" stroke-width="1.4" stroke-dasharray="5 4"/>
      <!-- Apex Olympiad Crown Star -->
      <polygon points="64,17 67.2,24 74.8,24.6 69,29.6 70.8,37 64,33 57.2,37 59,29.6 53.2,24.6 60.8,24" fill="url(#${p}bolt)" filter="url(#${p}gl)"/>
      <!-- Cyber C++ Angle Brackets -->
      <path d="M47 48L29 65L47 82" stroke="url(#${p}cyan)" stroke-width="7.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#${p}gl)"/>
      <path d="M81 48L99 65L81 82" stroke="url(#${p}vio)" stroke-width="7.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#${p}gl)"/>
      <!-- Golden Algorithmic Lightning Core -->
      <path d="M71 42L55.5 66.5H67.5L56.5 91L76.5 61.5H64L71 42Z" fill="url(#${p}bolt)" filter="url(#${p}gl)"/>
      <!-- Connected Graph Nodes at Crest Tip -->
      <circle cx="46" cy="96" r="3.1" fill="#38bdf8"/>
      <circle cx="64" cy="102" r="3.8" fill="#fbbf24"/>
      <circle cx="82" cy="96" r="3.1" fill="#c084fc"/>
      <path d="M49.5 97.2L60.2 100.8M67.8 100.8L78.5 97.2" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
    </svg>`;
}

export function renderBrandLockupHtml({ size = 34, showSubtitle = false, vipTag = 'C++17' } = {}) {
  return `
    <span class="hsg-brand-lockup">
      <span class="hsg-brand-emblem-wrap">${renderBrandEmblemSvg(size)}</span>
      <span class="hsg-brand-wordmark">
        <span class="hsg-brand-title-line">
          <span class="hsg-brand-name">HSG<span class="hsg-brand-dot">·</span>OJ</span>
          <span class="hsg-brand-vip-pill">${vipTag}</span>
        </span>
        ${showSubtitle ? '<span class="hsg-brand-sub">OLYMPIAD ARENA · 63 PROVINCES</span>' : ''}
      </span>
    </span>`;
}

// Official Ecosystem & Technology Partner Showcase Strip (VIP Prestige Footer / Home)
export function renderPartnerEcosystemStripHtml() {
  const partners = [
    {
      ico: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#38bdf8" stroke-width="2"/><path d="M8.5 10.5L12 12.5L15.5 10.5M12 12.5V16.5" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/></svg>`,
      name: 'GCC 14.2 · C++17',
      sub: 'Compiler Engine -O2',
      cls: 'pt-gcc',
    },
    {
      ico: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M5 18L8 4L13 13L16 8L19 18L12 22L5 18Z" fill="#f59e0b" fill-opacity="0.25" stroke="#f59e0b" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
      name: 'Firebase Cloud',
      sub: 'RTDB & Firestore RBAC',
      cls: 'pt-fb',
    },
    {
      ico: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="9" stroke="#a855f7" stroke-width="1.8"/><path d="M8 12h8M12 8v8" stroke="#c084fc" stroke-width="2" stroke-linecap="round"/></svg>`,
      name: '63/63 Tỉnh·TP',
      sub: 'Kho Đề HSG Chính Thức',
      cls: 'pt-vn',
    },
    {
      ico: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><path d="M12 3L20 7V12C20 16.8 16.6 20 12 21.5C7.4 20 4 16.8 4 12V7L12 3Z" stroke="#10b981" stroke-width="1.8"/><path d="M9 12L11.2 14.2L15.5 9.8" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      name: 'Anti-Cheat v3',
      sub: 'Proctor & Fair AI Guard',
      cls: 'pt-shield',
    },
    {
      ico: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" stroke="#60a5fa" stroke-width="1.8"/><path d="M7 10L10 12.5L7 15M12 15H17" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      name: 'Multi-IDE Studio',
      sub: 'Web · VS Code · Dev-C++',
      cls: 'pt-ide',
    },
  ];
  return `
    <div class="vip-partner-strip">
      <div class="vip-partner-head">
        ${renderBrandEmblemSvg(22)}
        <span class="vip-partner-kicker">HSG·OJ VIP PRO ECOSYSTEM · NỀN TẢNG CÔNG NGHỆ &amp; ĐỐI TÁC HỌC THUẬT</span>
      </div>
      <div class="vip-partner-grid">
        ${partners.map(pt => `
          <div class="vip-partner-card ${pt.cls}">
            <span class="vip-pt-ico">${pt.ico}</span>
            <div class="vip-pt-txt">
              <strong>${pt.name}</strong>
              <span>${pt.sub}</span>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}
