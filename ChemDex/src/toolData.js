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

export {
  groups,
  toolGroup,
  priority,
  QUICK_KEYPAD_TOKENS,
  getToolVisual,
  BALANCE_PRESETS,
  CHAIN_PRESETS,
  GROUP_DOT,
};
