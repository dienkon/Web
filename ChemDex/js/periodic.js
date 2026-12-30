import {applicationImageMarkup} from './application-media.js';
import studyReferences from '../shared/study-references.generated.json' with { type: 'json' };
import { linkScientificNames } from './scientist-references.js';
import {
  allElements,
  elementsMap,
  categories,
  escapeHtml,
  formatChemicalFormulaHtml,
  formatIsotopeText,
  buildReactionLatex,
  renderEquationBlock,
  renderDetailMediaBlocks,
  mountDetailVisuals,
  mediaToCards,
  getElectronConfigText,
  inferLatticeTitle,
  inferLatticeKey,
} from "./core.js";
import {
  openChatbot,
  closeChatbot,
  toggleChatbot,
  sendChatMessage,
  setupChatbotContext,
} from "./chatbot.js";
import { mountMediaBlocks } from "./model-media.js";
import {
  mountElementProfileFX,
  destroyElementProfileFX,
  triggerIupacWaveAnimation,
} from "./detail-fx.js";

// Keep Vietnamese search aliases and numeric heatmap properties alongside English display names.
const elementRows = await fetch(new URL('../shared/elements.json', import.meta.url))
  .then(response => response.ok ? response.json() : [])
  .catch(() => []);
const elementSearchNames = new Map(elementRows.map(row => [row.symbol, [row.name_vi, ...(row.aliases ?? [])].join(' ')]));
const elementMetaMap = new Map(elementRows.map(row => [row.symbol, row]));
const elementMnemonicsMap = await fetch(new URL('../shared/element-mnemonics.json', import.meta.url))
  .then(response => response.ok ? response.json() : {})
  .catch(() => ({}));

const HEATMAP_CONFIG = {
  category: {
    label: "Phân nhóm hóa học",
    unit: "",
    gradient: "",
    trend: "",
  },
  electronegativity: {
    label: "Độ âm điện (Pauling)",
    unit: "",
    gradient: "linear-gradient(90deg, #0ea5e9, #22c55e, #facc15, #f97316, #ef4444)",
    trend: "Quy luật: Trong chu kì tăng từ trái sang phải; trong nhóm A giảm từ trên xuống dưới (F lớn nhất: 3.98).",
    minText: "0.70 (Fr)",
    maxText: "3.98 (F)",
  },
  atomicRadius: {
    label: "Bán kính nguyên tử",
    unit: "pm",
    gradient: "linear-gradient(90deg, #38bdf8, #818cf8, #c084fc, #f472b6, #fb7185)",
    trend: "Quy luật: Trong chu kì giảm từ trái sang phải (điện tích hạt nhân hút mạnh hơn); trong nhóm A tăng từ trên xuống dưới.",
    minText: "25 pm",
    maxText: "260+ pm",
  },
  ionizationEnergy: {
    label: "Năng lượng ion hóa thứ nhất",
    unit: "kJ/mol",
    gradient: "linear-gradient(90deg, #14b8a6, #22d3ee, #3b82f6, #8b5cf6, #ec4899)",
    trend: "Quy luật: Trong chu kì tăng dần về phía khí hiếm (He cao nhất: 2372 kJ/mol); kim loại kiềm thấp nhất.",
    minText: "375 kJ/mol",
    maxText: "2372 kJ/mol",
  },
  meltingPoint: {
    label: "Nhiệt độ nóng chảy",
    unit: "°C",
    gradient: "linear-gradient(90deg, #0284c7, #38bdf8, #f59e0b, #ea580c, #dc2626)",
    trend: "Quy luật: Khí hiếm & halogen nhẹ rất thấp; kim loại chuyển tiếp (W: 3422 °C) và Carbon (C) cực cao.",
    minText: "-259 °C",
    maxText: "3550 °C",
  },
};

function speakElementIUPAC(nameEn, symbol = "") {
  const spoken = String(nameEn || elementMnemonicsMap[symbol]?.iupac || elementMetaMap.get(symbol)?.name_en || symbol || "").trim();
  if (!spoken) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    showToast(`Phát âm IUPAC: ${spoken}`);
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = "en-US";
    utter.rate = 0.88;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const enVoice = voices.find((v) => /^en[-_](US|GB)/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));
    if (enVoice) utter.voice = enVoice;
    triggerIupacWaveAnimation(2000);
    const stopWave = () => document.getElementById("detail-iupac-btn")?.classList.remove("is-speaking");
    utter.onend = stopWave;
    utter.onerror = stopWave;
    window.speechSynthesis.speak(utter);
    const ipa = elementMnemonicsMap[symbol]?.ipa || "";
    showToast(`🔊 ${spoken}${ipa ? ` ${ipa}` : ""}`);
  } catch {
    showToast(`Phát âm IUPAC: ${spoken}`);
  }
}

function interpolateHeatmapColor(t, mode) {
  const clamped = Math.max(0, Math.min(1, t));
  const adjustL = (hue, baseL) => {
    // Yellow-green hues have higher perceived luminance; dip slightly so white text stays >= 4.5:1.
    const normalizedHue = ((hue % 360) + 360) % 360;
    const greenDip = Math.max(0, 1 - Math.abs(normalizedHue - 92) / 68) * 10;
    return Math.round(baseL - greenDip);
  };
  if (mode === "atomicRadius") {
    const hue = Math.round(200 + clamped * 145);
    return `hsl(${hue}, 76%, ${adjustL(hue, 43)}%)`;
  }
  if (mode === "ionizationEnergy") {
    const hue = Math.round(175 + clamped * 150);
    return `hsl(${hue}, 74%, ${adjustL(hue, 44)}%)`;
  }
  if (mode === "meltingPoint") {
    const hue = Math.round(205 - clamped * 200);
    return `hsl(${hue}, 80%, ${adjustL(hue, 44)}%)`;
  }
  // Electronegativity: sky -> emerald -> amber -> red
  const hue = Math.round(200 - clamped * 195);
  return `hsl(${hue}, 78%, ${adjustL(hue, 42)}%)`;
}

function formatHeatValue(val, mode) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  const num = Number(val);
  if (mode === "electronegativity") return num.toFixed(2);
  if (mode === "atomicRadius") return `${Math.round(num)}`;
  if (mode === "ionizationEnergy") return `${Math.round(num)}`;
  if (mode === "meltingPoint") return `${Math.round(num)}°`;
  return String(num);
}

function getHeatmapRange(mode) {
  const vals = elementRows
    .map((r) => r[mode])
    .filter((v) => typeof v === "number" && Number.isFinite(v));
  if (!vals.length) return { min: 0, max: 1 };
  return { min: Math.min(...vals), max: Math.max(...vals) };
}

function matchesElementFilter(el, filterVal, searchMatchesSet, hasQuery) {
  const okSearch = !hasQuery || searchMatchesSet.has(el.symbol);
  if (!okSearch) return false;
  if (!filterVal || filterVal === "all") return true;

  const meta = elementMetaMap.get(el.symbol);
  const mnem = elementMnemonicsMap[el.symbol];
  if (filterVal.startsWith("per-")) {
    const p = Number(filterVal.replace("per-", ""));
    return (meta?.period || el.general?.period) == p;
  }
  if (filterVal.startsWith("block-")) {
    const b = filterVal.replace("block-", "");
    return String(meta?.block || "").toLowerCase() === b;
  }
  if (filterVal === "tier-gdpt2018") {
    return mnem?.tier === "gdpt2018";
  }
  const catMap = {
    "cat-kiem": ["kiem"],
    "cat-kiem-tho": ["kiem-tho"],
    "cat-chuyen-tiep": ["chuyen-tiep"],
    "cat-kim-loai-sau-chuyen-tiep": ["kim-loai-sau-chuyen-tiep"],
    "cat-phi-kim": ["phi-kim"],
    "cat-a-kim": ["a-kim"],
    "cat-halogen": ["halogen"],
    "cat-khi-hiem": ["khi-hiem"],
    "cat-lanthanide": ["lanthanide"],
    "cat-actinide": ["actinide"],
  };
  return (catMap[filterVal] || []).includes(el.category);
}

const GROUP_LABELS = {
  1: "IA",
  2: "IIA",
  3: "IIIB",
  4: "IVB",
  5: "VB",
  6: "VIB",
  7: "VIIB",
  8: "VIIIB",
  9: "VIIIB",
  10: "VIIIB",
  11: "IB",
  12: "IIB",
  13: "IIIA",
  14: "IVA",
  15: "VA",
  16: "VIA",
  17: "VIIA",
  18: "VIIIA",
};

function getGroupLabel(group) {
  return GROUP_LABELS[Number(group)] || group || "?";
}

let currentViewedElement = null;
let detailProgressBound = false;
let detailProgressRaf = 0;

function clearTileTransitionNames() {
  document.querySelectorAll('[style*="cd-element-tile"]').forEach((node) => {
    node.style.viewTransitionName = "";
  });
}

function isRectVisibleInViewport(rect) {
  return (
    rect &&
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  );
}

function findVisibleElementTile(symbol) {
  if (!symbol) return null;
  const gridContainer = document.getElementById("dragContainer");
  if (gridContainer && !gridContainer.classList.contains("hidden")) {
    const cell = document.querySelector(`#periodic-table [data-symbol="${CSS.escape(symbol)}"]`);
    if (cell && !cell.classList.contains("hidden-series")) {
      const rect = cell.getBoundingClientRect();
      if (isRectVisibleInViewport(rect)) return cell;
    }
  }
  const cardTile = document.querySelector(`#periodic-cards-view [data-card-symbol="${CSS.escape(symbol)}"]`);
  if (cardTile && isRectVisibleInViewport(cardTile.getBoundingClientRect())) {
    return cardTile;
  }
  return null;
}

function ensureDetailReadingProgress() {
  const container = document.getElementById("content-container");
  if (!container) return null;
  let bar = document.getElementById("cd-detail-progress");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "cd-detail-progress";
    bar.setAttribute("aria-hidden", "true");
    bar.innerHTML = '<span class="cd-detail-progress-fill"></span>';
    container.prepend(bar);
  }
  if (!detailProgressBound) {
    detailProgressBound = true;
    const update = () => {
      detailProgressRaf = 0;
      const fill = bar.querySelector(".cd-detail-progress-fill");
      if (!fill || !bar.classList.contains("is-active")) return;
      const maxScroll = Math.max(1, container.scrollHeight - container.clientHeight);
      const ratio = Math.max(0, Math.min(1, container.scrollTop / maxScroll));
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    container.addEventListener(
      "scroll",
      () => {
        if (!detailProgressRaf) detailProgressRaf = requestAnimationFrame(update);
      },
      { passive: true },
    );
  }
  return bar;
}

function showDetailReadingProgress(catColor) {
  const bar = ensureDetailReadingProgress();
  if (!bar) return;
  bar.style.setProperty("--progress-color", catColor || "#38bdf8");
  bar.classList.add("is-active");
  const fill = bar.querySelector(".cd-detail-progress-fill");
  if (fill) fill.style.transform = "scaleX(0)";
}

function hideDetailReadingProgress() {
  const bar = document.getElementById("cd-detail-progress");
  if (!bar) return;
  bar.classList.remove("is-active");
  const fill = bar.querySelector(".cd-detail-progress-fill");
  if (fill) fill.style.transform = "scaleX(0)";
}

function applyViewSwitch(viewId) {
  document.querySelectorAll("main > div > div[id^='view-']").forEach((el) => {
    el.classList.add("hidden");
    el.classList.remove("fade-in");
  });
  const target = document.getElementById(viewId);
  if (target) {
    target.classList.remove("hidden");
    void target.offsetWidth;
    target.classList.add("fade-in");
  }
  const container = document.getElementById("content-container");
  if (container) container.scrollTop = 0;
  if (window.innerWidth < 768) toggleSidebar(false);
}

function nav(viewId, { skipTransition = false } = {}) {
  const detailsEl = document.getElementById("view-details");
  const leavingDetails = viewId === "view-periodic" && detailsEl && !detailsEl.classList.contains("hidden");
  const returnSymbol = leavingDetails ? currentViewedElement?.symbol : null;

  if (viewId === "view-periodic") {
    const url = new URL(location.href);
    url.searchParams.delete("element");
    history.replaceState(history.state, "", url);
    currentViewedElement = null;
    hideDetailReadingProgress();
    destroyElementProfileFX();
  }

  if (!skipTransition && leavingDetails && typeof window.__cdTransition === "function") {
    let returnTile = null;
    window.__cdTransition(
      "element-out",
      () => {
        clearTileTransitionNames();
        applyViewSwitch(viewId);
        returnTile = returnSymbol ? findVisibleElementTile(returnSymbol) : null;
        if (returnTile) returnTile.style.viewTransitionName = "cd-element-tile";
      },
      {
        before: () => {
          clearTileTransitionNames();
          const heroTile = document.querySelector("#detail-hero .detail-hero-tile");
          if (heroTile && isRectVisibleInViewport(heroTile.getBoundingClientRect())) {
            heroTile.style.viewTransitionName = "cd-element-tile";
          }
        },
        after: () => {
          clearTileTransitionNames();
          if (returnTile && returnTile.isConnected) {
            returnTile.classList.remove("cd-return-pulse");
            void returnTile.offsetWidth;
            returnTile.classList.add("cd-return-pulse");
            setTimeout(() => returnTile?.classList.remove("cd-return-pulse"), 800);
          }
        },
      },
    );
    return;
  }

  applyViewSwitch(viewId);
}

function toggleSidebar(forceState) {
  const sidebar = document.getElementById("sidebar");
  if (!sidebar) return;
  const overlay = document.getElementById("mobile-overlay");
  if (forceState !== undefined) {
    if (forceState) {
      sidebar.classList.add("sidebar-open");
      overlay.classList.remove("hidden");
    } else {
      sidebar.classList.remove("sidebar-open");
      overlay.classList.add("hidden");
    }
  } else {
    sidebar.classList.toggle("sidebar-open");
    overlay.classList.toggle("hidden");
  }
}

function toggleLabMenu() {
  const submenu = document.getElementById("lab-submenu");
  const chevron = document.getElementById("lab-menu-chevron");
  if (submenu) {
    const isHidden = submenu.classList.contains("hidden");
    submenu.classList.toggle("hidden");
    if (chevron) {
      chevron.style.transform = isHidden ? "rotate(180deg)" : "rotate(0deg)";
    }
  }
}

// --- NO DATA & BÀI BÁO CHI TIẾT ---
function showNoData(el) {
  document.getElementById("nodata-name").innerText =
    el.nameVi + ` (${el.symbol})`;
  nav("view-nodata");
}

function renderMethodCard(item = {}, idx = 0, fallback = "Phương pháp") {
  if (!item) return "";
  if (typeof item === "string") {
    return `<div class="rounded-2xl border border-slate-700 bg-slate-900/70 p-5 text-slate-300 leading-relaxed">${item}</div>`;
  }
  const eq = item.equation || item.eq || item.reaction || "";
  const desc = item.desc || item.description || item.note || "";
  const reagent = item.reagent || item.reagents || item.chemical || "";
  const result = item.result || item.observation || item.signal || "";
  const equations = Array.isArray(item.equations) && item.equations.length ? item.equations : eq ? [{ equation: eq, condition: item.condition }] : [];
  return `
    <div class="rounded-2xl border border-slate-700 bg-slate-900/70 p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h4 class="text-white font-bold text-lg">${escapeHtml(item.title || item.name || `${fallback} ${idx + 1}`)}</h4>
        ${item.condition ? `<span class="visual-badge">${escapeHtml(item.condition)}</span>` : ""}
      </div>
      ${reagent ? `<p class="text-sm text-cyan-300 mb-2"><span class="text-slate-400">Thuốc thử/chất dùng:</span> ${escapeHtml(Array.isArray(reagent) ? reagent.join(", ") : reagent)}</p>` : ""}
      ${equations.map(reaction => `<div class="method-equation"><div class="equation-latex text-xl md:text-2xl font-mono text-emerald-300 mb-3 font-bold bg-slate-900 p-4 rounded-lg overflow-x-auto whitespace-nowrap flex items-center">${buildReactionLatex(reaction)}</div>${reaction.kind === 'nuclear' || reaction.kind === 'formal' ? `<span class="reaction-kind">${reaction.kind === 'nuclear' ? 'Phản ứng hạt nhân' : 'Sơ đồ hình thức / dự đoán'}</span>` : ''}${reaction.condition ? `<p class="reaction-condition"><strong>Điều kiện:</strong> ${escapeHtml(reaction.condition)}</p>` : ''}</div>`).join('')}
      ${result ? `<p class="text-amber-200 mb-2"><span class="text-slate-400">Hiện tượng:</span> ${escapeHtml(result)}</p>` : ""}
      ${desc ? `<p class="text-slate-400 leading-relaxed">${escapeHtml(desc)}</p>` : ""}
    </div>
  `;
}

function renderMethodList(items, fallback) {
  const list = Array.isArray(items) ? items : items ? [items] : [];
  if (!list.length) {
    return '<p class="text-slate-500 italic">Đang cập nhật dữ liệu...</p>';
  }
  return `<div class="grid gap-4">${list.map((item, idx) => renderMethodCard(item, idx, fallback)).join("")}</div>`;
}

function renderPreparation(prepSource) {
  if (!prepSource) {
    return '<p class="text-slate-500 italic">Đang cập nhật dữ liệu điều chế...</p>';
  }
  if (typeof prepSource === "string") {
    return `<div class="grid gap-5">
      <div>
        <h4 class="text-white font-bold mb-3">a. Trong phòng thí nghiệm</h4>
        <div class="text-slate-300 leading-relaxed">${prepSource}</div>
      </div>
      <div>
        <h4 class="text-white font-bold mb-3">b. Trong công nghiệp</h4>
        <p class="text-slate-500 italic">Chưa có thông tin điều chế công nghiệp.</p>
      </div>
    </div>`;
  }
  if (!Array.isArray(prepSource) && typeof prepSource === "object") {
    const lab = prepSource.lab || prepSource.laboratory || prepSource.a || [];
    const industry =
      prepSource.industry ||
      prepSource.industrial ||
      prepSource.factory ||
      prepSource.b ||
      [];
    return `<div class="grid gap-6">
      <div>
        <h4 class="text-white font-bold mb-3">a. Trong phòng thí nghiệm</h4>
        ${renderMethodList(lab, "Cách điều chế")}
      </div>
      <div>
        <h4 class="text-white font-bold mb-3">b. Trong công nghiệp</h4>
        ${renderMethodList(industry, "Quy trình")}
      </div>
    </div>`;
  }
  return renderMethodList(prepSource, "Phương pháp");
}

function renderRecognition(el = {}) {
  const source =
    el.recognition || el.identification || el.tests || el.qualitative || null;
  if (!source) {
    return '<p class="text-slate-500 italic">Đang cập nhật dữ liệu nhận biết. </p>';
  }
  if (typeof source === "string") {
    return `<div class="text-slate-300 leading-relaxed">${source}</div>`;
  }
  const groups =
    !Array.isArray(source) && typeof source === "object"
      ? [
          [
            "a. Thuốc thử / dấu hiệu đặc trưng",
            source.tests || source.reagents || source.signals || source.a,
          ],
          [
            "b. Phân biệt với chất dễ nhầm",
            source.distinguish || source.compare || source.b,
          ],
        ]
      : [["Các cách nhận biết", source]];
  return `<div class="grid gap-6">
    ${groups
      .map(
        ([title, items]) => `
          <div>
            <h4 class="text-white font-bold mb-3">${escapeHtml(title)}</h4>
            ${renderMethodList(items, "Cách nhận biết")}
          </div>
        `,
      )
      .join("")}
  </div>`;
}

function showElementDetails(el) {
  applyViewSwitch("view-details");
  currentViewedElement = el;
  const catColor = categories[el.category]?.color || "#475569";
  const viewDetails = document.getElementById("view-details");
  if (viewDetails) viewDetails.style.setProperty("--cat-color", catColor);
  showDetailReadingProgress(catColor);
  const sectionMedia = (key) => renderDetailMediaBlocks(el, key);

  const mnem = elementMnemonicsMap[el.symbol] || {};
  const meta = elementMetaMap.get(el.symbol) || {};
  const iupacName = mnem.iupac || el.general?.englishName || meta.name_en || el.nameVi;
  const tierBadgeHtml = mnem.tier === "gdpt2018"
    ? `<span class="detail-tier-badge is-gdpt px-3 py-1 rounded-full text-xs font-bold border border-emerald-400/50 text-emerald-300 bg-emerald-500/15 inline-flex items-center gap-1.5"><i class="fa-solid fa-graduation-cap"></i> Chuẩn GDPT 2018 (THPT)</span>`
    : `<span class="detail-tier-badge is-extended px-3 py-1 rounded-full text-xs font-bold border border-amber-400/50 text-amber-300 bg-amber-500/15 inline-flex items-center gap-1.5"><i class="fa-solid fa-flask"></i> Mở rộng · HSG / Đại học</span>`;

  const hero = document.getElementById("detail-hero");
  hero.innerHTML = `
          <div class="absolute inset-0 bg-gradient-to-b from-[${catColor}20] to-transparent" style="background: linear-gradient(to bottom, ${catColor}30, transparent);"></div>
          <div class="absolute top-0 right-10 w-96 h-96 rounded-full blur-[120px] opacity-20" style="background-color: ${catColor}"></div>
          <div class="relative z-10 max-w-7xl mx-auto flex flex-col md:flex-row items-center md:items-end gap-6">
            <div class="detail-hero-tile w-32 h-32 md:w-40 md:h-40 rounded-3xl flex flex-col items-center justify-center shadow-2xl border-2 bg-slate-900/90 backdrop-blur" style="border-color: ${catColor}; --cat-color: ${catColor}">
              <span class="text-slate-400 font-bold mb-1">${el.number}</span>
              <span class="text-6xl font-bold font-mono text-white">${el.symbol}</span>
            </div>
            <div class="detail-hero-stagger flex-1 text-center md:text-left">
              <div class="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-3">
                <span class="detail-cat-badge px-3 py-1 rounded-full text-xs font-bold border inline-block" style="--cat-color: ${catColor}; color: ${catColor}; border-color: ${catColor}; background: rgba(0,0,0,0.3)">
                  ${categories[el.category]?.name.toUpperCase() || "CHƯA XÁC ĐỊNH"}
                </span>
                ${tierBadgeHtml}
              </div>
              <div class="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                <h2 class="text-4xl md:text-5xl font-bold text-white">${el.nameVi}</h2>
                <button id="detail-iupac-btn" type="button" onclick="speakElementIUPAC('${escapeHtml(iupacName)}','${escapeHtml(el.symbol)}')" class="detail-iupac-btn inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-sky-200 text-sm font-semibold transition-colors" title="Nghe phát âm tiếng Anh chuẩn IUPAC">
                  <i class="fa-solid fa-volume-high"></i>
                  <span>Phát âm IUPAC</span>
                  <span class="iupac-eq-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
                  ${mnem.ipa ? `<span class="font-mono text-xs text-sky-300/90">${escapeHtml(mnem.ipa)}</span>` : ""}
                </button>
              </div>
              ${mnem.viRef && mnem.viRef.toLowerCase() !== String(iupacName).toLowerCase() ? `<p class="text-sm text-slate-400 mb-1">Tên tiếng Việt truyền thống (đối chiếu): <strong class="text-slate-200">${escapeHtml(mnem.viRef)}</strong></p>` : ""}
              <p class="text-xl text-slate-300">${el.massKind === 'reference-isotope-mass-number' ? `Số khối tham chiếu: [${escapeHtml(el.mass)}]` : `Nguyên tử khối: ${escapeHtml(el.massStandardText ?? el.mass ?? "Chưa có dữ liệu")}`}</p>
              ${el.massKind === 'reference-isotope-mass-number' ? '<p class="element-fact-note">Không có nguyên tử khối chuẩn; số trong ngoặc là số khối một đồng vị tham chiếu.</p>' : ''}
              ${el.massStandardSource ? `<a class="text-sm text-cyan-300" href="${escapeHtml(el.massStandardSource)}" target="_blank" rel="noreferrer">${el.massKind === 'reference-isotope-mass-number' ? 'Nguồn đồng vị tham chiếu' : 'Nguồn: CIAAW 2024'} ↗</a>` : ""}
              ${el.review ? `<p class="element-review-date">Đối chiếu dữ liệu · 11/11/2026</p>` : ""}
            </div>
          </div>
        `;

  const discovererList = Array.isArray(el.history?.discoverers)
    ? el.history.discoverers
    : Array.isArray(el.history?.discoverer)
      ? el.history.discoverer
      : [];
  const discoverer =
    !discovererList.length && typeof el.history?.discoverer === "string"
      ? el.history.discoverer
      : "";
  const discovererUrl =
    el.history?.discovererUrl ||
    el.history?.href ||
    discovererList[0]?.url ||
    "";
  let discovererMarkup = "Khuyết danh";
  if (discovererList.length) {
    discovererMarkup = discovererList
      .map((person) =>
        studyReferences.discoverers[person?.name || person?.label] || person?.url
          ? `<a href="${studyReferences.discoverers[person.name || person.label] ? `/trung-tam/tai-lieu-so/${encodeURIComponent(studyReferences.discoverers[person.name || person.label])}/` : escapeHtml(person.url)}" class="text-blue-400 hover:underline">${escapeHtml(person.name || person.label || "Người phát hiện")}</a>`
          : escapeHtml(person?.name || person?.label || "Người phát hiện"),
      )
      .join(", ");
  } else if (studyReferences.discoverers[discoverer]) {
    discovererMarkup = `<a href="/trung-tam/tai-lieu-so/${encodeURIComponent(studyReferences.discoverers[discoverer])}/" class="text-blue-400 hover:underline">${escapeHtml(discoverer)}</a>`;
  } else if (discovererUrl && discoverer) {
    discovererMarkup = `<a href="${escapeHtml(discovererUrl)}" target="_blank" rel="noopener noreferrer" class="text-blue-400 hover:underline">${escapeHtml(discoverer)} <i class="fa-solid fa-arrow-up-right-from-square text-xs ml-1"></i></a>`;
  } else if (discoverer) {
    discovererMarkup = escapeHtml(discoverer);
  }

  const occurrence = el.occurrence || {};
  const structure = el.structure || {};
  const hasPhoto = el.naturalState?.image && el.naturalState.kind !== "diagram";
  const gallery = (el.images || []).filter(item => !String(item.src || item).includes("/periodic-table/diagrams/") && item.src !== el.naturalState?.image);
  const imageGallery = mediaToCards(gallery, {
    defaultTitle: "Hình ảnh",
    emptyText: "Chưa có hình ảnh minh họa.",
    kindHint: "image",
  });
  const appCards =
    (el.applications && el.applications.length ? el.applications : [])
      .filter(app => String(app.desc || '').trim())
      .map((app) => {
        const mediaData = mediaToCards(app.image || app.images || app.media, {
          defaultTitle: app.title || "Ứng dụng",
          emptyText: "",
          kindHint: "image",
        });
        const applicationPhoto = applicationImageMarkup(app);
        const previewHtml = mediaData.count > 0 ? mediaData.html : "";
        return `
              <div class="application-card glass overflow-hidden rounded-2xl border border-slate-700 group">
                ${applicationPhoto || (previewHtml ? `<div class="application-legacy-media">${previewHtml}</div>` : "")}
                <div class="p-5">
                  <h4 class="font-bold text-white mb-2 text-lg">${escapeHtml(app.title || "")}</h4>
                  <p class="text-slate-400 text-sm leading-relaxed">${escapeHtml(app.desc || "")}</p>
                </div>
              </div>
            `;
      })
      .join("") ||
    '<p class="text-slate-500 italic col-span-2">Đang cập nhật dữ liệu ứng dụng...</p>';

  const prepSource =
    el.preparation || el.preparations || el.manufacture || el.production || [];
  const preparationHtml = renderPreparation(prepSource);
  const recognitionHtml = renderRecognition(el);
  if (false)
    (() => {
      if (!prepSource) {
        return '<p class="text-slate-500 italic">Đang cập nhật dữ liệu điều chế...</p>';
      }
      if (typeof prepSource === "string")
        return `<div class="text-slate-300 leading-relaxed">${prepSource}</div>`;
      const list = Array.isArray(prepSource) ? prepSource : [prepSource];
      return `
            <div class="grid gap-4">
              ${list
                .map((item, idx) => {
                  if (!item) return "";
                  const eq = item.equation || item.eq || "";
                  const desc = item.desc || item.description || "";
                  return `
                    <div class="rounded-2xl border border-slate-700 bg-slate-900/70 p-5">
                      <div class="flex items-center justify-between gap-3 mb-3">
                        <h4 class="text-white font-bold text-lg">${escapeHtml(item.title || item.name || `Phương pháp ${idx + 1}`)}</h4>
                        ${item.condition ? `<span class="visual-badge">${escapeHtml(item.condition)}</span>` : ""}
                      </div>
                      ${eq ? `<div class="equation-latex text-xl md:text-2xl font-mono text-emerald-300 mb-3 font-bold bg-slate-900 p-4 rounded-lg overflow-x-auto">${buildReactionLatex({ equation: eq, condition: item.condition })}</div>` : ""}
                      ${desc ? `<p class="text-slate-400 leading-relaxed">${escapeHtml(desc)}</p>` : ""}
                    </div>
                  `;
                })
                .join("")}
            </div>
          `;
    })();

  const notesHtml =
    el.notes ||
    '<p class="text-slate-500 italic">Chưa có ghi chú tổng quan.</p>';
  const savedNote = localStorage.getItem(`chemdex_note_${el.symbol}`) || "";

  let html = "";

  html += `
          <section id="sec-general" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <span class="w-8 h-8 rounded bg-blue-500/20 text-blue-400 flex items-center justify-center text-sm"><i class="fa-solid fa-info"></i></span>
              1. Thông tin chung
            </h3>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4 animate-stagger detail-card-grid">
              <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50"><p class="text-slate-400 text-sm mb-1">Tên Latin</p><p class="text-lg font-mono text-yellow-300 font-bold">${escapeHtml(el.general?.latinName || "...")}</p></div>
              <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50"><p class="text-slate-400 text-sm mb-1">Tên Tiếng Anh</p><p class="text-lg font-mono text-green-300 font-bold">${escapeHtml(el.general?.englishName || "...")}</p></div>
              <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50"><p class="text-slate-400 text-sm mb-1">Đồng vị</p><p class="text-lg font-mono text-blue-300 font-bold">${formatIsotopeText(el.general?.isotope || "...")}</p></div>
              <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50"><p class="text-slate-400 text-sm mb-1">Vị trí</p><p class="text-lg text-white">${el.general?.group ? `Nhóm ${escapeHtml(el.general.group)}` : `Họ ${escapeHtml(el.general?.series || 'Chưa xác định')}`} · Chu kì ${escapeHtml(el.general?.period || "?")}</p></div>
              <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50"><p class="text-slate-400 text-sm mb-1">Số Oxy hóa</p><p class="text-lg text-white">${escapeHtml(el.general?.oxidation || "...")}</p></div>
              <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50"><p class="text-slate-400 text-sm mb-1">Độ âm điện · Pauling</p><p class="text-lg text-white tabular-nums" ${Number.isFinite(Number(el.general?.electronegativity)) ? `data-count-target="${escapeHtml(String(el.general.electronegativity))}"` : ""}>${escapeHtml(el.general?.electronegativity ?? "Chưa xác định")}</p><p class="element-fact-note">${escapeHtml(el.general?.electronegativityNote || '')}</p></div>
            </div>
            ${el.review ? `<dl class="element-fact-strip">${[['Trạng thái',el.general.state],['Khối lượng riêng',el.general.density],['Nóng chảy',el.general.meltingPoint],['Sôi',el.general.boilingPoint]].map(([label,value])=>`<div><dt>${label}</dt><dd>${escapeHtml(value || 'Chưa xác định')}</dd></div>`).join('')}</dl>` : ''}
            ${(mnem.mnemonic || mnem.everyday) ? `
              <div class="mt-5 grid md:grid-cols-2 gap-4">
                <div class="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-5">
                  <h4 class="text-amber-200 font-bold text-sm uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i class="fa-solid fa-lightbulb"></i> Mẹo ghi nhớ nhanh
                  </h4>
                  <p class="text-slate-200 text-sm leading-relaxed">${escapeHtml(mnem.mnemonic || "")}</p>
                  ${mnem.groupPoem && mnem.groupPoem !== mnem.mnemonic ? `<p class="mt-2 text-xs text-amber-200/90 border-t border-amber-500/20 pt-2"><strong>Câu thơ nhóm:</strong> ${escapeHtml(mnem.groupPoem)}</p>` : ""}
                </div>
                <div class="rounded-2xl border border-sky-500/35 bg-sky-500/10 p-5">
                  <h4 class="text-sky-200 font-bold text-sm uppercase tracking-wider mb-2 flex items-center gap-2">
                    <i class="fa-solid fa-earth-asia"></i> Ứng dụng đời sống nổi bật
                  </h4>
                  <p class="text-slate-200 text-sm leading-relaxed">${escapeHtml(mnem.everyday || "")}</p>
                  <p class="mt-2 text-[11px] text-slate-400">Phân loại mức học: <strong class="text-slate-200">${escapeHtml(mnem.tierLabel || "GDPT 2018")}</strong> (các chỉ số chuyên sâu như 4 số lượng tử thuộc mức mở rộng HSG).</p>
                </div>
              </div>
            ` : ""}
            ${sectionMedia("general")}
          </section>
        `;

  html += `
          <section id="sec-history" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-orange-500/20 text-orange-400 flex items-center justify-center text-sm"><i class="fa-solid fa-landmark"></i></span> 2. Lịch sử khám phá</h3>
            <div class="glass p-6 rounded-2xl border border-slate-700">
              <p class="text-lg text-slate-300 mb-2">Phát hiện bởi: <strong>${discovererMarkup}</strong></p>
              <p class="text-lg text-slate-300 mb-2">Năm công bố: <span class="text-white bg-slate-800 px-2 py-1 rounded">${escapeHtml(el.history?.year || "Cổ đại / Chưa rõ")}</span></p>
              <p class="text-lg text-slate-300 mb-2">Nơi khám phá: <strong>${escapeHtml(el.history?.discoveryLocation || "Chưa rõ")}</strong></p>
              <p class="text-lg text-slate-300 mb-2">Mô tả: <span class="text-white bg-slate-800 px-2 py-1 rounded">${linkScientificNames(el.history?.description || "")}</span></p>
            </div>
            ${sectionMedia("history")}
          </section>
        `;

  html += `
          <section id="sec-structure" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <span class="w-8 h-8 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm"><i class="fa-solid fa-cubes"></i></span>
              3. Cấu tạo
            </h3>

            <div class="flex flex-col gap-6">
              <div class="glass p-5 rounded-2xl border border-slate-700">
                <h4 class="text-white font-semibold mb-4">a. Cấu tạo</h4>

                <div class="structure-visual-grid mb-4 animate-stagger">
                  <div class="visual-card p-4 hover-glow">
                    <div class="flex items-center justify-between mb-3 gap-3">
                      <p class="text-slate-200 font-medium">Cấu hình electron và phân bố theo lớp</p>
                      <span class="visual-badge"><i class="fa-solid fa-bolt text-blue-300"></i> ${getElectronConfigText(el)}</span>
                    </div>
                    <div id="electron-widget" class="electron-canvas-wrap"></div>
                    <p class="element-fact-note mt-3">Sơ đồ lớp electron minh họa số electron từng lớp; không biểu diễn quỹ đạo lượng tử hoặc kích thước nguyên tử theo tỉ lệ.</p>
                  </div>

                  <div class="visual-card p-4 hover-glow">
                    <div class="flex items-center justify-between mb-3 gap-3">
                      <p class="text-slate-200 font-medium">Mô hình mạng tinh thể</p>
                      <span class="visual-badge"><i class="fa-solid fa-cube text-cyan-300"></i> ${escapeHtml(el.structure?.publishedCrystal ? `${el.structure.publishedCrystal.mineralName} · ${el.structure.publishedCrystal.spaceGroup}` : inferLatticeTitle(el, inferLatticeKey(el)))}</span>
                    </div>
                    <div id="crystal-widget" class="crystal-scene-wrap"></div>
                  </div>
                </div>

                <div class="grid md:grid-cols-3 gap-3 text-sm text-slate-200 animate-stagger detail-card-grid">
                  <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50">
                    <p class="text-slate-400 text-sm mb-1">Số hiệu nguyên tử</p>
                    <p class="text-lg font-bold text-white tabular-nums" ${Number.isFinite(Number(el.number)) ? `data-count-target="${el.number}"` : ""}>${el.number ?? "Chưa có dữ liệu"}</p>
                  </div>
                  <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50">
                    <p class="text-slate-400 text-sm mb-1">Nguyên tử khối</p>
                    <p class="text-lg font-bold text-white">${escapeHtml(el.massStandardText ?? el.mass ?? "Chưa có dữ liệu")}</p>
                  </div>
                  <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50">
                    <p class="text-slate-400 text-sm mb-1">Vỏ nguyên tử</p>
                    <p class="text-lg font-bold text-white tabular-nums" ${Number.isFinite(Number(structure.electrons)) ? `data-count-target="${structure.electrons} electron"` : ""}>${structure.electrons ?? "?"} electron</p>
                  </div>
                  <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50">
                    <p class="text-slate-400 text-sm mb-1">Hạt nhân</p>
                    <p class="text-lg font-bold text-white">${structure.protons ?? "?"} proton, ${structure.neutrons ?? "?"} neutron${structure.nucleusIsotope ? ` · ${escapeHtml(structure.nucleusIsotope)}` : ''}</p>
                    ${structure.nucleusNote ? `<p class="element-fact-note">${escapeHtml(structure.nucleusNote)}</p>` : ''}
                  </div>
                  <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50">
                    <p class="text-slate-400 text-sm mb-1">Cấu hình e</p>
                    <p class="text-lg font-mono text-blue-300 font-bold">${getElectronConfigText(el)}</p>
                  </div>
                  <div class="detail-stat-card glass p-4 rounded-xl border border-slate-700/50">
                    <p class="text-slate-400 text-sm mb-1">Loại mạng</p>
                    <p class="text-lg font-bold text-white">${inferLatticeTitle(el, inferLatticeKey(el))}</p>
                  </div>
                </div>
              </div>

              <div class="glass p-5 rounded-2xl border border-slate-700">
                <h4 class="text-white font-semibold mb-4">b. Trạng thái tự nhiên</h4>

                <div class="grid ${hasPhoto ? "md:grid-cols-[180px_1fr]" : ""} gap-4">
                  <div ${hasPhoto ? "" : "hidden"} class="${hasPhoto ? "" : "hidden "}h-44 bg-slate-900/50 rounded-xl flex items-center justify-center overflow-hidden">
                    ${
                      hasPhoto
                        ? `<img src="${escapeHtml(el.naturalState.image)}" class="w-full h-full object-contain" loading="lazy" alt="${escapeHtml(el.naturalState.alt || 'Mẫu tham chiếu')}" onerror="this.classList.add('hidden'); this.nextElementSibling?.classList.remove('hidden');"><i class="fa-solid fa-gem hidden text-4xl text-slate-600"></i>`
                        : `<i class="fa-solid fa-gem text-4xl text-slate-600"></i>`
                    }
                  </div>

                  <div class="space-y-3 text-slate-200">
                    <p>${occurrence.description ?? "Chưa có dữ liệu"}</p>

                    <div>
                      <p class="text-emerald-400 font-medium">Đơn chất</p>
                      <p>${(occurrence.simple || []).join(", ") || "Chưa có dữ liệu"}</p>
                    </div>

                    <div>
                      <p class="text-sky-400 font-medium">Hợp chất</p>
                      <p>${(occurrence.compounds || []).join(", ") || "Chưa có dữ liệu"}</p>
                    </div>
                    ${(occurrence.ores || []).length ? `<div><p class="text-amber-300 font-medium">Nguồn tự nhiên và khoáng vật</p><p>${escapeHtml(occurrence.ores.join('; '))}</p></div>` : ''}
                    ${occurrence.mineral ? `<p class="element-fact-note">${escapeHtml(occurrence.mineral.available ? occurrence.mineral.relation : occurrence.mineral.reason)}</p>` : ''}
                  </div>
                </div>
                ${hasPhoto && el.naturalState?.caption ? `<p class="element-fact-note mt-3">${escapeHtml(el.naturalState.alt || '')}. ${escapeHtml(el.naturalState.caption)}</p>` : ''}
                ${hasPhoto && el.naturalState?.source ? `<p class="element-image-credit"><a href="${escapeHtml(el.naturalState.source)}" target="_blank" rel="noopener noreferrer">Trang ảnh gốc ↗</a>${el.naturalState.author ? ` · ${escapeHtml(el.naturalState.author)}` : ''}${el.naturalState.licenseUrl ? ` · <a href="${escapeHtml(el.naturalState.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(el.naturalState.license)}</a>` : el.naturalState.license ? ` · ${escapeHtml(el.naturalState.license)}` : ''}</p>` : ''}
              </div>

              <div id="sec-structure-isotopes" class="glass p-5 rounded-2xl border border-slate-700 scroll-mt-24">
                <h4 class="text-white font-semibold mb-4">c. Đồng vị</h4>
                ${Array.isArray(el.isotopes) && el.isotopes.length ? `<p class="element-fact-note">${escapeHtml(el.isotopeNote)}</p><div class="isotope-table-wrap"><table class="isotope-table"><thead><tr><th>Đồng vị</th><th>Neutron</th><th>Hàm lượng tự nhiên</th><th>Độ bền / Chu kỳ bán rã</th><th>Nguồn</th></tr></thead><tbody>${el.isotopes.map(row=>`<tr><th scope="row">${escapeHtml(row.isotope)}</th><td>${row.neutrons}</td><td>${escapeHtml(row.abundancePercent ? row.abundancePercent+' %' : '—')}</td><td>${escapeHtml(row.halfLifeDisplay || row.halfLife)}${row.note ? `<small>${escapeHtml(row.note)}</small>` : ''}</td><td><a href="${escapeHtml(row.source)}" target="_blank" rel="noopener noreferrer">↗<span class="sr-only">Nguồn ${escapeHtml(row.isotope)}</span></a></td></tr>`).join('')}</tbody></table></div>` : `<div class="text-slate-300 leading-relaxed">${formatIsotopeText(el.general?.isotope || "Chưa có dữ liệu đồng vị trong phiên bản này.")}</div>`}
              </div>

              ${gallery.length ? `<div class="mt-5 grid md:grid-cols-2 gap-4">${imageGallery.html}</div>` : ""}
            </div>

            ${sectionMedia("structure")}
          </section>
        `;
  html += `
          <section id="sec-properties" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-sm"><i class="fa-solid fa-flask"></i></span> 4. Tính chất</h3>
            <div class="grid lg:grid-cols-2 gap-6">
              <div class="glass p-6 rounded-2xl border border-slate-700">
                <h4 class="text-lg font-bold text-white mb-3 border-l-4 border-cyan-500 pl-3">Tính chất vật lý</h4>
                <div class="text-slate-300 leading-relaxed">${el.physical || '<p class="text-slate-500 italic">Đang cập nhật dữ liệu vật lí...</p>'}</div>
              </div>
              <div class="glass p-6 rounded-2xl border border-slate-700">
                <h4 class="text-lg font-bold text-white mb-3 border-l-4 border-red-500 pl-3">Tính chất hóa học</h4>
                <div class="text-slate-300 leading-relaxed">${el.chemical || '<p class="text-slate-500 italic">Đang cập nhật dữ liệu hoá học...</p>'}</div>
              </div>
            </div>
            ${sectionMedia("properties")}
          </section>
        `;

  html += `
          <section id="sec-preparation" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center text-sm"><i class="fa-solid fa-vial-circle-check"></i></span> 5. Điều chế</h3>
            <div class="glass p-6 rounded-2xl border border-slate-700">
              ${preparationHtml}
            </div>
            ${sectionMedia("preparation")}
          </section>
        `;

  html += `
          <section id="sec-recognition" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-lime-500/20 text-lime-400 flex items-center justify-center text-sm"><i class="fa-solid fa-magnifying-glass-chart"></i></span> 6. Nhận biết</h3>
            <div class="glass p-6 rounded-2xl border border-slate-700">
              ${recognitionHtml}
            </div>
            ${sectionMedia("recognition")}
          </section>
        `;

  const reactHtml =
    el.reactions && el.reactions.length
      ? el.reactions
          .map((r, idx) => renderEquationBlock(r, { el, index: idx }))
          .join("")
      : '<p class="text-slate-400">Không có phương trình hóa học thông thường đủ cơ sở để trình bày trong hồ sơ này.</p>';

  html += `
          <section id="sec-reactions" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-fuchsia-500/20 text-fuchsia-400 flex items-center justify-center text-sm"><i class="fa-solid fa-arrow-right-arrow-left"></i></span> 7. Phương trình</h3>
            <div class="space-y-4">${reactHtml}</div>
            ${sectionMedia("reactions")}
          </section>
        `;

  html += `
          <section id="sec-applications" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-pink-500/20 text-pink-400 flex items-center justify-center text-sm"><i class="fa-solid fa-rocket"></i></span> 8. Ứng dụng thực tế</h3>
            <div class="grid md:grid-cols-2 gap-6">${appCards}</div>
            ${sectionMedia("applications")}
          </section>
        `;

  html += `
          <section id="sec-overview" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
              <span class="w-8 h-8 rounded bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-sm"><i class="fa-solid fa-book"></i></span>
              9. Tổng quan
            </h3>
            <div class="bg-slate-800/70 backdrop-blur border border-slate-700 rounded-2xl p-6 text-slate-300 shadow-lg">
              ${notesHtml}
            </div>
            ${sectionMedia("overview")}
          </section>
        `;

  html += `
          <section id="sec-notes" class="scroll-mt-24 animate-fade-up">
            <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3"><span class="w-8 h-8 rounded bg-yellow-500/20 text-yellow-400 flex items-center justify-center text-sm"><i class="fa-solid fa-pen"></i></span> 10. Ghi chú cá nhân</h3>
            <textarea id="personal-note" onkeyup="saveNote('${escapeHtml(el.symbol)}')" class="w-full h-40 bg-slate-900 border border-slate-700 rounded-2xl p-5 text-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all resize-none" placeholder="Nhập ghi chú của bạn về ${escapeHtml(el.nameVi)} tại đây. Ghi chú được lưu trên thiết bị này.">${escapeHtml(savedNote)}</textarea>
            <p class="text-xs text-slate-500 mt-2 text-right"><i class="fa-solid fa-cloud-arrow-up"></i> Đã đồng bộ</p>
            ${sectionMedia("notes")}
          </section>
        `;

  if (Array.isArray(el.sources) && el.sources.length) {
    html += `<section id="sec-sources" class="element-sources"><h3>Nguồn và phạm vi dữ liệu</h3><p>Hồ sơ được biên tập từ tài liệu nguyên tố, đối chiếu dữ liệu tham chiếu. Phương trình tổng quát và mô hình minh họa không thay thế quy trình thực nghiệm.</p><ul>${el.sources.filter(source=>source.url).map(source=>`<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)} ↗</a></li>`).join('')}</ul></section>`;
  }
  document.getElementById("article-content").innerHTML = html;
  mountDetailVisuals(el);
  mountMediaBlocks(el);
  enhanceDetailPage(el);

  const prevEl = allElements.find((e) => e.number === el.number - 1);
  const nextEl = allElements.find((e) => e.number === el.number + 1);
  let navHtml = "";
  navHtml += prevEl
    ? `<button onclick="interlinkElement('${prevEl.symbol}')" class="px-5 py-3 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-2"><i class="fa-solid fa-arrow-left"></i> ${escapeHtml(prevEl.nameVi)}</button>`
    : `<div></div>`;
  navHtml += nextEl
    ? `<button onclick="interlinkElement('${nextEl.symbol}')" class="px-5 py-3 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-2">${escapeHtml(nextEl.nameVi)} <i class="fa-solid fa-arrow-right"></i></button>`
    : `<div></div>`;
  document.getElementById("nav-buttons-container").innerHTML = navHtml;
  mountElementProfileFX({ el, catColor, iupacName, prevEl, nextEl });
}

Object.assign(window, {
  nav,
  toggleSidebar,
  showNoData,
  showElementDetails,
  interlinkElement,
  saveNote,
  speakElementIUPAC,
  scrollToSection,
  copyElementLink,
  openChatbot,
  closeChatbot,
  toggleChatbot,
  sendChatMessage,
  simDragStart,
  simDragOver,
  simDragLeave,
  simDrop,
});

// --- HTML5 DRAG & DROP CHO THÍ NGHIỆM ---
function simDragStart(ev, id) {
  ev.dataTransfer.setData("text", id);
  ev.dataTransfer.effectAllowed = "copyMove";
}
function simDragOver(ev) {
  ev.preventDefault(); // Cần thiết để cho phép Drop
  ev.currentTarget.classList.add("dragover");
}
function simDragLeave(ev) {
  ev.currentTarget.classList.remove("dragover");
}
function simDrop(ev) {
  ev.preventDefault();
  ev.currentTarget.classList.remove("dragover");
  let id = ev.dataTransfer.getData("text");
  if (id) processSimDrop(id);
}

function processSimDrop(id) {
  if (!window.currentSimData || window.addedReagents.includes(id)) return;

  window.addedReagents.push(id);
  const beakerItems = document.getElementById("sim-items");
  const beakerLiquid = document.getElementById("sim-content");
  const resultBox = document.getElementById("sim-result");
  const simBeaker = document.getElementById("sim-beaker");

  // Thêm Icon vào bình
  const iconClass = window.currentSimData.reagents.find(
    (r) => r.id === id,
  ).icon;
  beakerItems.innerHTML += `<i class="fa-solid ${iconClass} animate-bounce text-white"></i>`;

  // Dâng nước
  beakerLiquid.style.height = window.addedReagents.length * 30 + "%";
  simBeaker.classList.add("border-blue-400");
  setTimeout(() => simBeaker.classList.remove("border-blue-400"), 300);

  // Kiểm tra kết quả
  const expected = window.currentSimData.expected;
  if (expected.every((val) => window.addedReagents.includes(val))) {
    setTimeout(() => {
      beakerLiquid.classList.replace("bg-blue-500/50", "bg-pink-500/60");
      resultBox.classList.remove("hidden");
      resultBox.classList.add("fade-in");
      beakerItems.innerHTML =
        '<i class="fa-solid fa-star text-yellow-400 text-4xl animate-spin"></i>';
    }, 600);
  }
}

// --- UTILS & FILTER LOGIC ---
function saveNote(symbol) {
  const val = document.getElementById("personal-note").value;
  localStorage.setItem(`chemdex_note_${symbol}`, val);
}

function setCurrentElementInUrl(symbol) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("element", symbol);
    window.history.replaceState({}, "", url.toString());
  } catch {
    // Bỏ qua nếu môi trường không hỗ trợ history/url
  }
}

function getCurrentElementFromUrl() {
  try {
    const url = new URL(window.location.href);
    return url.searchParams.get("element");
  } catch {
    return null;
  }
}

function updateShareButtonState(symbol) {
  const shareBtn = document.getElementById("share-element-btn");
  const copyBtn = document.getElementById("copy-link-btn");
  if (shareBtn) shareBtn.dataset.symbol = symbol || "";
  if (copyBtn) copyBtn.dataset.symbol = symbol || "";
}

async function copyElementLink(symbol) {
  const url = new URL(window.location.href);
  url.searchParams.set("element", symbol);
  const finalUrl = url.toString();
  try {
    await navigator.clipboard.writeText(finalUrl);
    showToast("Đã sao chép liên kết nguyên tố");
  } catch {
    const temp = document.createElement("input");
    temp.value = finalUrl;
    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
    showToast("Đã sao chép liên kết nguyên tố");
  }
}

function scrollToSection(sectionId) {
  const container = document.getElementById("content-container");
  const target = document.getElementById(sectionId);
  if (!container || !target) return;
  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const headerOffset = 104;
  const top =
    targetRect.top - containerRect.top + container.scrollTop - headerOffset;
  container.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
}

function buildRelatedSuggestions(el) {
  const symbol = el.symbol;
  const name = el.general.englishName || el.general.latinName || el.symbol;
  const searchUrl = encodeURIComponent(name);
  const wiki = `https://en.wikipedia.org/wiki/${name}`;
  const pubchem = `https://pubchem.ncbi.nlm.nih.gov/#query=${searchUrl}`;
  const brit = `https://www.britannica.com/search?query=${searchUrl}`;

  const quickFacts = [
    { label: `Số hiệu ${el.number}`, value: `Z = ${el.number}` },
    { label: "Nhóm", value: `Nhóm ${el.general?.group || "?"}` },
    { label: "Chu kì", value: `Chu kì ${el.general?.period || "?"}` },
    {
      label: "Cấu hình e",
      value: el.general?.electronConfig || "Đang cập nhật",
    },
  ];

  return `
    <section id="sec-suggestions" class="scroll-mt-24 mt-12 w-full">
      <h3 class="text-2xl font-bold text-white mb-6 flex items-center gap-3">
        <span class="w-8 h-8 rounded bg-sky-500/20 text-sky-400 flex items-center justify-center text-sm">
          <i class="fa-solid fa-link"></i>
        </span>
        Liên kết mở rộng
      </h3>

      <div class="w-full">
        <div class="suggestion-card p-5 w-full">


          <div class="grid md:grid-cols-3 gap-3">
            <a
              href="${wiki}"
              target="_blank"
              rel="noopener noreferrer"
              class="block glass p-4 rounded-xl border border-slate-700/50 hover:border-blue-500/50 transition-colors w-full"
            >
              <div class="font-medium text-white">Wikipedia</div>
              <div class="text-slate-400 text-sm">
                Tra cứu tổng quan về ${escapeHtml(name)}
              </div>
            </a>

            <a
              href="${pubchem}"
              target="_blank"
              rel="noopener noreferrer"
              class="block glass p-4 rounded-xl border border-slate-700/50 hover:border-blue-500/50 transition-colors w-full"
            >
              <div class="font-medium text-white">PubChem</div>
              <div class="text-slate-400 text-sm">
                Tìm kiếm dữ liệu hoá học liên quan
              </div>
            </a>

            <a
              href="${brit}"
              target="_blank"
              rel="noopener noreferrer"
              class="block glass p-4 rounded-xl border border-slate-700/50 hover:border-blue-500/50 transition-colors w-full"
            >
              <div class="font-medium text-white">Britannica</div>
              <div class="text-slate-400 text-sm">Xem mô tả kiến thức nền</div>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function enhanceDetailPage(el) {
  updateShareButtonState(el.symbol);

  const hero = document.getElementById("detail-hero");
  if (hero) {
    const actions = document.createElement("div");
    actions.className =
      "relative z-10 max-w-7xl mx-auto mt-6 flex flex-wrap justify-center md:justify-start gap-3";
    actions.innerHTML = `
            <button id="share-element-btn" data-symbol="${escapeHtml(el.symbol)}" class="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-600 bg-slate-900/70 hover:bg-slate-800 transition-colors">
              <i class="fa-solid fa-share-nodes text-sky-300"></i> Chia sẻ
            </button>

          `;
    if (!hero.querySelector("#share-element-btn")) {
      hero.appendChild(actions);
    }
  }

  const article = document.getElementById("article-content");
  if (article && !document.getElementById("sec-suggestions")) {
    article.insertAdjacentHTML("beforeend", buildRelatedSuggestions(el));
  }

  const toc = document.getElementById("article-toc");
  if (toc && !toc.dataset.bound) {
    toc.dataset.bound = "1";
    toc.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        const target = a.getAttribute("href")?.replace("#", "");
        if (target) scrollToSection(target);
      });
    });
  }

  const shareBtn = document.getElementById("share-element-btn");
  const copyBtn = document.getElementById("copy-link-btn");
  if (shareBtn && !shareBtn.dataset.bound) {
    shareBtn.dataset.bound = "1";
    shareBtn.addEventListener("click", () => copyElementLink(el.symbol));
  }
  if (copyBtn && !copyBtn.dataset.bound) {
    copyBtn.dataset.bound = "1";
    copyBtn.addEventListener("click", () => copyElementLink(el.symbol));
  }

  setupChatbotContext(el);

  // Kích hoạt hiệu ứng cuộn trang (Intersection Observer)
  window.__detailAnimationObserver?.disconnect();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0, rootMargin: "50px 0px" }
  );
  window.__detailAnimationObserver = observer;
  document.querySelectorAll(".animate-fade-up, .animate-zoom-in, .animate-stagger").forEach((el) => {
    observer.observe(el);
  });
}

function interlinkElement(symbol, { immediate = false } = {}) {
  const el = elementsMap.get(symbol);
  if (!el) return;
  setCurrentElementInUrl(symbol);

  const renderTarget = () => {
    if (el && el.hasData) showElementDetails(el);
    else showNoData(el);
  };

  if (immediate || typeof window.__cdTransition !== "function") {
    renderTarget();
    return;
  }

  const detailsEl = document.getElementById("view-details");
  const isInDetails = Boolean(detailsEl && !detailsEl.classList.contains("hidden"));

  if (isInDetails && currentViewedElement && currentViewedElement.symbol !== el.symbol) {
    const kind = el.number >= currentViewedElement.number ? "element-next" : "element-prev";
    window.__cdTransition(kind, renderTarget, {
      before: clearTileTransitionNames,
      after: clearTileTransitionNames,
    });
    return;
  }

  const sourceTile = findVisibleElementTile(el.symbol);
  window.__cdTransition(
    "element-in",
    () => {
      clearTileTransitionNames();
      renderTarget();
      if (sourceTile && el.hasData) {
        const heroTile = document.querySelector("#detail-hero .detail-hero-tile");
        if (heroTile) heroTile.style.viewTransitionName = "cd-element-tile";
      }
    },
    {
      before: () => {
        clearTileTransitionNames();
        if (sourceTile) sourceTile.style.viewTransitionName = "cd-element-tile";
      },
      after: clearTileTransitionNames,
    },
  );
}

function normalizeSearchText(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function getSearchNames(el) {
  return {
    symbol: normalizeSearchText(el.symbol),
    vi: normalizeSearchText(`${el.nameVi || ''} ${elementSearchNames.get(el.symbol) ?? ''}`),
    en: normalizeSearchText(el.general?.englishName || el.nameEn || ""),
    number: String(el.number || ""),
  };
}

function scoreSearchElement(el, rawQuery) {
  const query = normalizeSearchText(rawQuery);
  if (!query) return 0;

  const { symbol, vi, en, number } = getSearchNames(el);
  const isNumberQuery = /^\d+$/.test(query);

  if (isNumberQuery) {
    const qn = parseInt(query, 10);
    if (qn === el.number) return 10000;
    if (String(el.number).startsWith(query)) return 9000;
  }

  if (symbol === query) return 8000;
  if (symbol.startsWith(query)) return 7000;
  if (symbol.includes(query)) return 6000;

  if (vi === query || en === query) return 5000;
  if (vi.startsWith(query) || en.startsWith(query)) return 4000;
  if (vi.includes(query) || en.includes(query)) return 3000;

  if (String(el.number) === query) return 4500;
  if (String(el.number).startsWith(query)) return 3500;

  const compact = `${symbol} ${vi} ${en} ${number}`;
  if (compact.includes(query)) return 2000;

  return 0;
}

function getSearchMatches(rawQuery) {
  const query = normalizeSearchText(rawQuery);
  if (!query) return [];
  return allElements
    .map((el) => ({ el, score: scoreSearchElement(el, query) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.el.number - b.el.number)
    .slice(0, 10)
    .map((item) => item.el);
}

function showToast(message) {
  let toast = document.getElementById("toast-notice");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast-notice";
    toast.className = "toast-notice";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = "block";
  if (window.MathJax && window.MathJax.typesetPromise) {
    window.MathJaxQueue = (window.MathJaxQueue || Promise.resolve())
      .then(() => window.MathJax.typesetPromise([toast]))
      .catch(() => {});
  }
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    toast.style.display = "none";
  }, 1800);
}

export {nav, interlinkElement, getCurrentElementFromUrl, speakElementIUPAC, getSearchMatches, matchesElementFilter, getGroupLabel, elementMetaMap, elementMnemonicsMap, HEATMAP_CONFIG, formatHeatValue, getHeatmapRange, interpolateHeatmapColor};
