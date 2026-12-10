import { shell, escape, normalize, read, write, toast } from "./common.js";
import { tools } from "./catalog.js";
import { balanceEquation } from "../shared/chemistry/formula.mjs";
import { icon } from "./sidebar.js";

shell("tools");

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const categories = [...new Set(tools.map((t) => t.category))];
let category = [
  ...categories,
  ...[
    "Phương trình & Phản ứng",
    "Bảng tra cứu",
    "Tính toán nhanh",
    "Mô hình 3D",
    "Thực hành & Ôn tập",
  ],
].includes(params.get("category"))
  ? params.get("category")
  : "";

let favorites = [...new Set(read("favorite-tools", []))].filter((id) =>
  tools.some((t) => t.id === id),
);

const groups = [
  "Phương trình & Phản ứng",
  "Bảng tra cứu",
  "Tính toán nhanh",
  "Mô hình 3D",
];

const toolGroup = (t) =>
  t.id === "structures" || t.id === "lab3d"
    ? groups[3]
    : t.category === "Phương trình"
      ? groups[0]
      : t.category === "Tra cứu Lý thuyết"
        ? groups[1]
        : t.category === "Khám phá & Thực hành"
          ? "Thực hành & Ôn tập"
          : groups[2];

const priority = [
  "nhan-dien-pthh-thong-minh",
  "bao-toan-electron",
  "pho-ir-ms",
  "tinh-tan",
  "day-dien-hoa",
  "structures",
  "chuyen-doi-luong-chat",
  "mau-sac-nhan-biet",
  "tinh-ph",
];

const QUICK_KEYPAD_TOKENS = [
  { label: "→", insert: " → " },
  { label: "+", insert: " + " },
  { label: "H₂SO₄", insert: "H2SO4" },
  { label: "HNO₃", insert: "HNO3" },
  { label: "Fe₂O₃", insert: "Fe2O3" },
  { label: "CH₃COOH", insert: "CH3COOH" },
  { label: "C₂H₅OH", insert: "C2H5OH" },
  { label: "C₆H₁₂O₆", insert: "C6H12O6" },
];

/** Bespoke colorful gradient icon badges for all 27 chemistry tools */
const TOOL_VISUALS = {
  "nhan-dien-pthh-thong-minh": {
    bg: "linear-gradient(135deg,#f43f5e,#ec4899)",
    shadow: "rgba(244,63,94,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V6a2 2 0 0 1 2-2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M20 16v2a2 2 0 0 1-2 2h-2"/><path d="M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3.2"/><path d="M18 8l.6 1.4L20 10l-1.4.6L18 12l-.6-1.4L16 10l1.4-.6z" fill="currentColor" stroke="none"/></svg>`,
  },
  "bao-toan-electron": {
    bg: "linear-gradient(135deg,#f59e0b,#ea580c)",
    shadow: "rgba(234,88,12,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11.5 14 10.5 22 20 10 12.5 10 13 2"/></svg>`,
  },
  "pho-ir-ms": {
    bg: "linear-gradient(135deg,#14b8a6,#059669)",
    shadow: "rgba(13,148,136,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h3l2.2-6 3.1 12 2.7-8 2 4h5"/><path d="M3 19h18" opacity=".55"/></svg>`,
  },
  "chuoi-phan-ung": {
    bg: "linear-gradient(135deg,#8b5cf6,#6366f1)",
    shadow: "rgba(139,92,246,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="12" r="2.5"/><circle cx="12" cy="6" r="2.5"/><circle cx="18.5" cy="12" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="M7.6 10.4L10 8"/><path d="M14 8l2.4 2.4"/><path d="M7.6 13.6L10 16"/><path d="M14 16l2.4-2.4"/></svg>`,
  },
  "xac-dinh-so-oxi-hoa": {
    bg: "linear-gradient(135deg,#fb7185,#e11d48)",
    shadow: "rgba(225,29,72,.26)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h6"/><path d="M9 5v6"/><path d="M12 17h6"/><path d="M16.5 6.5l-9 11"/></svg>`,
  },
  "phuong-trinh-ion-rut-gon": {
    bg: "linear-gradient(135deg,#06b6d4,#0284c7)",
    shadow: "rgba(2,132,199,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="12" r="4.5"/><path d="M8 10v4M6 12h4"/><circle cx="17" cy="12" r="3.5"/><path d="M15.5 12h3"/></svg>`,
  },
  "tinh-theo-phuong-trinh": {
    bg: "linear-gradient(135deg,#6366f1,#4f46e5)",
    shadow: "rgba(79,70,229,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18"/><path d="M5 7h14"/><path d="M6 7l-2.5 6h5L6 7z"/><path d="M18 7l-2.5 6h5L18 7z"/><path d="M8 21h8"/></svg>`,
  },
  "chuyen-doi-luong-chat": {
    bg: "linear-gradient(135deg,#0ea5e9,#2563eb)",
    shadow: "rgba(37,99,235,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 4l3 3-3 3"/><path d="M4 7h16"/><path d="M7 20l-3-3 3-3"/><path d="M20 17H4"/></svg>`,
  },
  "tinh-toan-dung-dich": {
    bg: "linear-gradient(135deg,#06b6d4,#0891b2)",
    shadow: "rgba(8,145,178,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10"/><path d="M8.5 4v5.5L5 17.5A2 2 0 0 0 6.8 20h10.4a2 2 0 0 0 1.8-2.5L15.5 9.5V4"/><path d="M7.5 14h9"/></svg>`,
  },
  "hieu-suat-phan-ung": {
    bg: "linear-gradient(135deg,#10b981,#059669)",
    shadow: "rgba(5,150,105,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-9-9v9z"/><path d="M15.5 3.7A9 9 0 0 1 20.3 8.5H15.5z"/></svg>`,
  },
  "tinh-ph": {
    bg: "linear-gradient(135deg,#10b981,#0ea5e9)",
    shadow: "rgba(14,165,233,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8S6 9.8 6 14.2a6 6 0 0 0 12 0C18 9.8 12 2.8 12 2.8z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/></svg>`,
  },
  "can-bang-hoa-hoc": {
    bg: "linear-gradient(135deg,#3b82f6,#4f46e5)",
    shadow: "rgba(59,130,246,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h16l-3.5-3.5"/><path d="M20 15H4l3.5 3.5"/></svg>`,
  },
  "nhiet-dong-luc-hoc": {
    bg: "linear-gradient(135deg,#f97316,#dc2626)",
    shadow: "rgba(239,68,68,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c2.2 3 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.1.9-3.9 2.2-5.4.1 1.6 1.2 2.5 2.1 2.7-.2-2.6.2-5 1.2-7.3z"/></svg>`,
  },
  "dong-hoa-hoc": {
    bg: "linear-gradient(135deg,#f59e0b,#d97706)",
    shadow: "rgba(217,119,6,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7.5"/><path d="M12 13l3.2-3.2"/><path d="M9.5 2.5h5"/><path d="M12 2.5v3"/></svg>`,
  },
  "dien-hoa-hoc": {
    bg: "linear-gradient(135deg,#22c55e,#16a34a)",
    shadow: "rgba(22,163,74,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="12" rx="2.5"/><path d="M7 7V5h2v2M15 7V5h2v2"/><path d="M7.5 13h3M9 11.5v3M14.5 13h3"/></svg>`,
  },
  "quang-pho": {
    bg: "linear-gradient(135deg,#fbbf24,#f97316)",
    shadow: "rgba(249,115,22,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 4 4 19 20 19 12 4"/><path d="M2 13h5M16.5 12l5-2M17.5 15l4.5.5"/></svg>`,
  },
  "tinh-tan": {
    bg: "linear-gradient(135deg,#0ea5e9,#0284c7)",
    shadow: "rgba(2,132,199,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 10h18M9 4v16M15 4v16"/></svg>`,
  },
  "day-dien-hoa": {
    bg: "linear-gradient(135deg,#eab308,#ea580c)",
    shadow: "rgba(234,88,12,.26)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17l4-4 3 3 5-6 4 3"/><path d="M16 10h4v4"/><path d="M4 20h16" opacity=".55"/></svg>`,
  },
  "mau-sac-nhan-biet": {
    bg: "linear-gradient(135deg,#d946ef,#9333ea)",
    shadow: "rgba(147,51,234,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 0 0 0 18h1.5a2.5 2.5 0 0 0 0-5h-.8a1.7 1.7 0 0 1 0-3.4H16a5 5 0 0 0 5-5A9 9 0 0 0 12 3z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10.5" cy="7.5" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/></svg>`,
  },
  "danh-phap-huu-co": {
    bg: "linear-gradient(135deg,#10b981,#0d9488)",
    shadow: "rgba(13,148,136,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 18.5 6.8 18.5 14.2 12 18 5.5 14.2 5.5 6.8 12 3"/><circle cx="12" cy="10.5" r="2.6"/><path d="M12 18v3"/></svg>`,
  },
  "dieu-kien-phan-ung": {
    bg: "linear-gradient(135deg,#ef4444,#f97316)",
    shadow: "rgba(239,68,68,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 11v5"/></svg>`,
  },
  "doc-danh-phap": {
    bg: "linear-gradient(135deg,#a855f7,#6366f1)",
    shadow: "rgba(168,85,247,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`,
  },
  structures: {
    bg: "linear-gradient(135deg,#7c3aed,#2563eb)",
    shadow: "rgba(124,58,237,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8l7.5 4.3v8.8L12 20.2l-7.5-4.3V7.1z"/><path d="M12 2.8v8.8m0 0l7.5-4.5M12 11.6L4.5 7.1M12 11.6v8.6"/></svg>`,
  },
  lab3d: {
    bg: "linear-gradient(135deg,#06b6d4,#3b82f6)",
    shadow: "rgba(14,165,233,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v5.5L4.8 17.6A2 2 0 0 0 6.5 20.5h11a2 2 0 0 0 1.7-2.9L14 8.5V3"/><path d="M7.5 14.5h9"/><circle cx="10.5" cy="17.2" r=".8" fill="currentColor"/><circle cx="14" cy="16.4" r=".8" fill="currentColor"/></svg>`,
  },
  lab2d: {
    bg: "linear-gradient(135deg,#10b981,#06b6d4)",
    shadow: "rgba(16,185,129,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 3.5l6 6"/><path d="M17.5 6.5l-9.2 9.2a3 3 0 0 1-4.2-4.2l9.2-9.2"/><path d="M7 13h5"/></svg>`,
  },
  safety: {
    bg: "linear-gradient(135deg,#f59e0b,#e11d48)",
    shadow: "rgba(225,29,72,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.6-3 8.4-7 9.5-4-1.1-7-4.9-7-9.5V6l7-3z"/><path d="M9 12.2l2 2 4.2-4.2"/></svg>`,
  },
  study: {
    bg: "linear-gradient(135deg,#2563eb,#0ea5e9)",
    shadow: "rgba(37,99,235,.28)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5L12 5l10 4.5L12 14 2 9.5z"/><path d="M6 11.5v4.8c0 1.4 2.7 2.7 6 2.7s6-1.3 6-2.7v-4.8"/><path d="M21 10v5.5"/></svg>`,
  },
};

function getToolVisual(tool) {
  if (TOOL_VISUALS[tool.id]) return TOOL_VISUALS[tool.id];
  return {
    bg: "linear-gradient(135deg,#0ea5e9,#6366f1)",
    shadow: "rgba(14,165,233,.25)",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/></svg>`,
  };
}

function formatFormulaRichHtml(formula) {
  return escape(formula)
    .replace(/([A-Za-z)\]])(\d+)/g, "$1<sub>$2</sub>")
    .replace(/\^(\d*[+-])/g, "<sup>$1</sup>");
}

const BALANCE_PRESETS = [
  { label: "Fe + HNO₃", eq: "Fe + HNO3 → Fe(NO3)3 + NO + H2O" },
  { label: "KMnO₄ + HCl", eq: "KMnO4 + HCl → KCl + MnCl2 + Cl2 + H2O" },
  { label: "Al + H₂SO₄ đặc", eq: "Al + H2SO4 → Al2(SO4)3 + SO2 + H2O" },
  { label: "Đốt cháy C₂H₅OH", eq: "C2H6O + O2 → CO2 + H2O" },
];

const CHAIN_PRESETS = [
  { label: "Chuỗi Sắt (Fe)", chain: "Fe → FeCl3 → Fe(OH)3 → Fe2O3" },
  { label: "Chuỗi Lưu huỳnh (S)", chain: "S → SO2 → SO3 → H2SO4 → CuSO4" },
  { label: "Chuỗi Hữu cơ C₂", chain: "C2H4 → C2H5OH → CH3CHO → CH3COOH" },
];

const GROUP_DOT = {
  "Phương trình & Phản ứng": "#ec4899",
  "Bảng tra cứu": "#f59e0b",
  "Tính toán nhanh": "#10b981",
  "Mô hình 3D": "#7c3aed",
  "Thực hành & Ôn tập": "#0ea5e9",
};

$("app").innerHTML = `
  <section class="tools-heading">
    <div class="tools-heading-main">
      <span class="eyebrow">KHÁM PHÁ · TÍNH TOÁN · MÔ PHỎNG 3D · THỰC HÀNH</span>
      <h1>Tổ Hợp Tiện Ích Học Tập Hóa Học</h1>
      <p>Hệ sinh thái ${tools.length} công cụ chuyên sâu theo chương trình GDPT 2018: quét ảnh nhận diện PTHH bằng AI, giải bảo toàn electron, phân tích phổ IR/MS và mô phỏng 3D trực quan.</p>
    </div>
    <div class="tools-hero-stats">
      <div class="tools-stat-pill stat-sky">
        <strong>${tools.length}</strong>
        <span>CÔNG CỤ CHUYÊN SÂU</span>
      </div>
      <div class="tools-stat-pill stat-violet">
        <strong>498</strong>
        <span>CẤU TRÚC 3D</span>
      </div>
      <div class="tools-stat-pill stat-emerald">
        <strong>2.100+</strong>
        <span>PHẢN ỨNG HÓA HỌC</span>
      </div>
    </div>
  </section>

  <section class="panel ocr-spotlight" aria-label="Quét ảnh phương trình bằng AI">
    <div class="ocr-spotlight-left">
      <span class="ocr-spotlight-badge-icon" aria-hidden="true">${TOOL_VISUALS["nhan-dien-pthh-thong-minh"].svg}</span>
      <div class="ocr-spotlight-body">
        <span class="quick-tool-badge">OCR + CHEMAI · CHỤP ẢNH GIẢI NHANH</span>
        <h2>Quét ảnh phương trình &amp; bài tập Hóa học thông minh</h2>
        <p class="muted">Chụp ảnh vở ghi hoặc tải đề bài lên: ChemAI tự nhận diện công thức vô cơ &amp; hữu cơ, cân bằng phương trình và chỉ rõ chất khử – chất oxi hóa.</p>
      </div>
    </div>
    <div class="ocr-spotlight-actions">
      <a class="button primary" href="/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/">Mở máy quét ảnh PTHH ↗</a>
      <a class="button chip-amber" href="/tien-ich/phuong-trinh/bao-toan-electron/">⚡ Bảo toàn e &amp; Quy đổi</a>
      <a class="button chip-teal" href="/tien-ich/hoa-ly/pho-ir-ms/">📈 Phổ IR &amp; MS (Hóa 11)</a>
    </div>
  </section>

  <section class="quick-tools" aria-label="Công cụ nhanh">
    <form class="panel quick-tool quick-tool-balance" id="balance-form">
      <div class="quick-tool-head">
        <div>
          <span class="quick-tool-badge">CÔNG CỤ TỨC THÌ · ĐẠI SỐ TUYẾN TÍNH</span>
          <h2>Cân Bằng Phương Trình Hóa Học</h2>
        </div>
        <div class="quick-tool-icon">${TOOL_VISUALS["tinh-theo-phuong-trinh"].svg}</div>
      </div>
      <label>
        <span class="sr-only">Phương trình cần cân bằng</span>
        <input id="balance-input" placeholder="Fe + HNO3 → Fe(NO3)3 + NO + H2O" value="Fe + HNO3 → Fe(NO3)3 + NO + H2O" maxlength="300" required>
      </label>
      <div class="quick-presets" aria-label="Bàn phím công thức nhanh">
        <span>Chèn nhanh:</span>
        ${QUICK_KEYPAD_TOKENS.map(
          (k) =>
            `<button type="button" class="preset-chip" data-insert-token="${escape(k.insert)}">${k.label}</button>`,
        ).join("")}
      </div>
      <div class="quick-presets" aria-label="Phương trình mẫu">
        <span>Mẫu thử:</span>
        ${BALANCE_PRESETS.map(
          (p) =>
            `<button type="button" class="preset-chip" data-balance-preset="${escape(p.eq)}">${escape(p.label)}</button>`,
        ).join("")}
      </div>
      <div class="quick-tool-actions">
        <button class="button primary" type="submit">Cân bằng ngay</button>
        <div class="quick-tool-links">
          <a href="/tien-ich/phuong-trinh/can-bang-pthh/">Bản đầy đủ →</a>
          <a href="/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/">Quét từ ảnh ↗</a>
        </div>
      </div>
      <output id="balance-result" aria-live="polite"></output>
    </form>

    <form class="panel quick-tool quick-tool-chain" id="chain-form">
      <div class="quick-tool-head">
        <div>
          <span class="quick-tool-badge">SUY LUẬN CHUYỂN HÓA · TỪNG BƯỚC</span>
          <h2>Giải Chuỗi Phản Ứng Thông Minh</h2>
        </div>
        <div class="quick-tool-icon">${TOOL_VISUALS["chuoi-phan-ung"].svg}</div>
      </div>
      <label>
        <span class="sr-only">Chuỗi phản ứng</span>
        <input id="chain-input" placeholder="Fe → FeCl3 → Fe(OH)3 → Fe2O3" value="Fe → FeCl3 → Fe(OH)3 → Fe2O3" maxlength="300" required>
      </label>
      <div class="quick-presets" aria-label="Chuỗi phản ứng mẫu">
        <span>Chuỗi mẫu:</span>
        ${CHAIN_PRESETS.map(
          (p) =>
            `<button type="button" class="preset-chip" data-chain-preset="${escape(p.chain)}">${escape(p.label)}</button>`,
        ).join("")}
      </div>
      <div class="quick-tool-actions">
        <span>Tự động lập PTHH &amp; điều kiện cho từng mũi tên</span>
        <button class="button primary chain-submit-btn" type="submit">Giải ngay →</button>
      </div>
    </form>
  </section>

  <div class="tools-filter-bar">
    <div class="toolbar panel tools-toolbar">
      <label class="search">
        ${icon("search")}
        <span class="sr-only">Tìm tiện ích</span>
        <input id="tool-search" type="search" maxlength="100" placeholder="Tìm nhanh công cụ: Cân bằng PTHH, Bảng tính tan, Dãy điện hóa, Cấu trúc 3D, Tính mol, pH…" autocomplete="off">
      </label>
    </div>

    <div class="tool-categories" aria-label="Lọc nhóm tiện ích">
      <button class="button" data-tool-category="" aria-pressed="true" type="button">Tất cả (${tools.length})</button>
      <label class="button favorite-filter"><input type="checkbox" id="tool-favorites"> ★ Đã ghim <span id="tool-favorite-count"></span></label>
      ${[...groups, "Thực hành & Ôn tập"]
        .map(
          (c) =>
            `<button class="button" data-tool-category="${escape(c)}" aria-pressed="false" type="button"><span class="cat-dot" style="background:${GROUP_DOT[c] ?? "#0ea5e9"}"></span>${c}</button>`,
        )
        .join("")}
    </div>
  </div>

  <div class="results-meta">
    <span id="tool-count" role="status"></span>
    <button class="text-button" id="tool-reset" type="button">Xóa bộ lọc</button>
  </div>

  <section class="tools-grid" id="tool-cards" aria-label="Danh sách tiện ích"></section>
`;

document.querySelectorAll("[data-insert-token]").forEach((btn) => {
  btn.onclick = () => {
    const inp = $("balance-input");
    const token = btn.dataset.insertToken;
    const start = inp.selectionStart ?? inp.value.length;
    const end = inp.selectionEnd ?? inp.value.length;
    inp.value = inp.value.slice(0, start) + token + inp.value.slice(end);
    inp.focus();
    const pos = start + token.length;
    inp.setSelectionRange?.(pos, pos);
  };
});

document.querySelectorAll("[data-balance-preset]").forEach((btn) => {
  btn.onclick = () => {
    $("balance-input").value = btn.dataset.balancePreset;
    $("balance-form").requestSubmit();
  };
});

document.querySelectorAll("[data-chain-preset]").forEach((btn) => {
  btn.onclick = () => {
    $("chain-input").value = btn.dataset.chainPreset;
  };
});

$("balance-form").onsubmit = (event) => {
  event.preventDefault();
  try {
    const sides = $("balance-input")
      .value.trim()
      .split(/→|->|=|⇌/);
    if (sides.length !== 2) throw new Error("Nhập hai vế, ngăn bằng → hoặc =.");
    const parse = (side) =>
      side.split("+").map((v) => v.trim().replace(/^\d+\s*/, ""));
    const result = balanceEquation(parse(sides[0]), parse(sides[1]));
    const showHtml = (rows) =>
      rows
        .map(
          (r) =>
            (r.coefficient === 1 ? "" : `<strong class="eq-coeff">${r.coefficient}</strong>`) +
            formatFormulaRichHtml(r.formula),
        )
        .join(" + ");
    $("balance-result").innerHTML =
      `<span class="eq-balanced-rich">${showHtml(result.reactants)} → ${showHtml(result.products)}</span>`;
  } catch {
    $("balance-result").textContent =
      "Chưa cân bằng được. Gợi ý: viết công thức liền nhau như H2SO4, Fe(NO3)3 hoặc C2H5OH (không cần gõ chỉ số nhỏ), ngăn hai vế bằng dấu → hoặc =.";
  }
};

$("chain-form").onsubmit = (event) => {
  event.preventDefault();
  location.href =
    "/tien-ich/phuong-trinh/chuoi-phan-ung/?q=" +
    encodeURIComponent($("chain-input").value);
};

$("tool-search").value = (params.get("q") ?? "").slice(0, 100);
$("tool-favorites").checked = params.get("favorites") === "1";

function render() {
  const query = normalize($("tool-search").value),
    onlyFavorites = $("tool-favorites").checked;
  const filtered = tools
    .filter(
      (t) =>
        (!category ||
          t.category === category ||
          toolGroup(t) === category) &&
        (!onlyFavorites || favorites.includes(t.id)) &&
        query
          .split(/\s+/)
          .every((word) =>
            normalize([t.title, t.description, ...t.keywords].join(" ")).includes(
              word,
            ),
          ),
    )
    .sort(
      (a, b) =>
        Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)) ||
        (priority.includes(a.id) ? priority.indexOf(a.id) : 99) -
          (priority.includes(b.id) ? priority.indexOf(b.id) : 99),
    );

  $("tool-count").textContent = `${filtered.length} / ${tools.length} công cụ sẵn sàng`;
  $("tool-favorite-count").textContent = `(${favorites.length})`;
  $("tool-reset").hidden = !query && !category && !onlyFavorites;

  document
    .querySelectorAll("[data-tool-category]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(category === b.dataset.toolCategory)),
    );

  $("tool-cards").innerHTML = filtered.length
    ? filtered
        .map((t) => {
          const grp = toolGroup(t);
          const isFav = favorites.includes(t.id);
          const vis = getToolVisual(t);
          return `<article class="panel tool-card ${isFav ? "is-pinned" : ""}" data-tool-group="${escape(grp)}">
            <div class="tool-card-side">
              <span class="tool-mark tool-mark-svg" aria-hidden="true" style="background:${vis.bg};box-shadow:0 8px 18px -6px ${vis.shadow}">${vis.svg}</span>
            </div>
            <button class="tool-star icon-button" type="button" data-favorite-tool="${t.id}" aria-label="${isFav ? "Bỏ yêu thích" : "Yêu thích"} ${escape(t.title)}" aria-pressed="${isFav}">${isFav ? "★" : "☆"}</button>
            <a class="tool-main-link" href="${t.href}">
              <span class="tool-group-pill">${escape(grp)}</span>
              <h2>${escape(t.title)}</h2>
              <p>${escape(t.description)}</p>
              <span class="tool-open">Mở công cụ <span aria-hidden="true">→</span></span>
            </a>
          </article>`;
        })
        .join("")
    : '<div class="panel empty"><h2>Chưa có công cụ phù hợp</h2><p>Thử từ khóa khác hoặc bỏ bớt bộ lọc. Bấm ☆ trên công cụ để lưu vào yêu thích.</p><button class="button" id="tool-empty-reset" type="button">Xóa bộ lọc</button></div>';

  $("tool-cards")
    .querySelectorAll("[data-favorite-tool]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.favoriteTool,
            wasFavorite = favorites.includes(id);
          favorites = wasFavorite
            ? favorites.filter((v) => v !== id)
            : [...favorites, id];
          if (!write("favorite-tools", favorites))
            toast("Không thể lưu yêu thích trên trình duyệt này.");
          render();
          const next = $("tool-cards").querySelector(
            `[data-favorite-tool="${id}"]`,
          );
          (next ?? $("tool-favorites")).focus({ preventScroll: true });
        }),
    );
  if ($("tool-empty-reset")) $("tool-empty-reset").onclick = reset;
}

function update() {
  render();
  const url = new URL(location.href);
  for (const key of ["q", "category", "favorites"]) url.searchParams.delete(key);
  if ($("tool-search").value) url.searchParams.set("q", $("tool-search").value);
  if (category) url.searchParams.set("category", category);
  if ($("tool-favorites").checked) url.searchParams.set("favorites", "1");
  history.replaceState(null, "", url);
}

function reset() {
  category = "";
  $("tool-search").value = "";
  $("tool-favorites").checked = false;
  update();
}

$("tool-search").oninput = update;
$("tool-favorites").onchange = update;
$("tool-reset").onclick = reset;
document
  .querySelectorAll("[data-tool-category]")
  .forEach(
    (b) =>
      (b.onclick = () => {
        category = b.dataset.toolCategory;
        update();
      }),
  );

render();
