// ==UserScript==
// @name         KAV Pro v7.5 - Toán 12 100% (Tự Chia Màn Hình Đa Luồng • Key Tĩnh 0-Read)
// @namespace    https://vi.khanacademy.org/
// @version      7.5.0
// @description  Giải 100% 25/25 bài tập Toán 12 cục bộ (0 Gợi ý), tự chia màn hình 50/50 / 2×2 / 3×2 cho chế độ Song Song Đa Luồng (Video + Bài tập chạy đồng thời trên màn ảnh tính đủ 100%), tùy chỉnh kích thước popup mượt trên PC & Mobile, Key Tĩnh 0-Read gắn cứng 1 thiết bị từ DkTEST.
// @author       KAV Auto Tool
// @match        https://vi.khanacademy.org/*
// @match        https://www.khanacademy.org/*
// @match        https://*.khanacademy.org/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @connect      generativelanguage.googleapis.com
// @connect      dk-test-v3.vercel.app
// ==/UserScript==

(function () {
  'use strict';
  function injectStyles() {
    if (document.getElementById('kav-userscript-style')) return;
    const target = document.head || document.documentElement;
    if (!target) {
      document.addEventListener('DOMContentLoaded', injectStyles, { once: true });
      return;
    }
    const style = document.createElement('style');
    style.id = 'kav-userscript-style';
    style.textContent = "/* KAV Auto Study v7.0 - Modern Compact 5-Tab Glass HUD, Full Catalog \u0026 Analytics */\n#kav-night-veil {\n  position: fixed;\n  inset: 0;\n  background: rgba(2, 6, 23, 0.92);\n  z-index: 2147483630;\n  pointer-events: none;\n  display: none;\n  align-items: center;\n  justify-content: center;\n  color: rgba(148, 163, 184, 0.72);\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  font-size: 14px;\n  text-align: center;\n  padding: 24px;\n}\n\n#kav-night-veil.kav-veil-on {\n  display: flex;\n}\n\n#kav-auto-overlay {\n  position: fixed;\n  bottom: max(16px, env(safe-area-inset-bottom, 16px));\n  right: max(16px, env(safe-area-inset-right, 16px));\n  width: 405px;\n  max-width: calc(100vw - 20px);\n  z-index: 2147483645;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif;\n  font-size: 12.5px;\n  color: #e2e8f0;\n  background: rgba(11, 17, 32, 0.97);\n  border: 1px solid rgba(56, 189, 248, 0.42);\n  border-radius: 15px;\n  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.62), 0 0 0 1px rgba(255, 255, 255, 0.06);\n  backdrop-filter: blur(14px);\n  -webkit-backdrop-filter: blur(14px);\n  overflow: hidden;\n  user-select: none;\n  transition: width 0.15s ease;\n}\n\n/* Draggable Resize Corner Grip */\n.kav-resize-handle {\n  position: absolute;\n  right: 2px;\n  bottom: 2px;\n  width: 16px;\n  height: 16px;\n  cursor: nwse-resize;\n  z-index: 10;\n  opacity: 0.6;\n  background: linear-gradient(135deg, transparent 50%, #38bdf8 50%, #38bdf8 64%, transparent 64%, transparent 78%, #10b981 78%);\n  border-bottom-right-radius: 10px;\n}\n.kav-resize-handle:hover {\n  opacity: 1;\n}\n\n/* Parallel Multi-Thread Worker Styles */\n.kav-worker-banner {\n  display: none;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  padding: 5px 10px;\n  background: linear-gradient(90deg, rgba(2, 132, 199, 0.34), rgba(16, 185, 129, 0.28));\n  border-bottom: 1px solid rgba(56, 189, 248, 0.35);\n  font-size: 10.5px;\n  font-weight: 800;\n  color: #e0f2fe;\n}\n.kav-worker-banner.active {\n  display: flex;\n}\n.kav-parallel-list {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  max-height: 185px;\n  overflow-y: auto;\n}\n.kav-worker-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  padding: 6px 8px;\n  border-radius: 8px;\n  background: rgba(7, 11, 20, 0.9);\n  border: 1px solid rgba(148, 163, 184, 0.2);\n  font-size: 10.5px;\n}\n.kav-worker-row.focused {\n  border-color: rgba(16, 185, 129, 0.65);\n  background: rgba(16, 185, 129, 0.14);\n}\n.kav-size-pills {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 4px;\n}\n\n#kav-auto-overlay * {\n  box-sizing: border-box;\n}\n\n#kav-auto-overlay.kav-expanded {\n  width: min(720px, calc(100vw - 28px));\n}\n#kav-auto-overlay.kav-expanded .kav-body {\n  max-height: 84vh;\n}\n#kav-auto-overlay.kav-expanded .kav-console-box {\n  height: 390px;\n}\n#kav-auto-overlay.kav-expanded .kav-vlist-box {\n  max-height: 410px;\n}\n\n/* Forced Desktop Mode (980px-1360px) on Mobile / Android APK: scaled via dynamic zoom in JS */\n#kav-auto-overlay.kav-mobile-desktop {\n  bottom: 8px;\n  right: 8px;\n  left: 8px;\n  max-width: none;\n  border-radius: 16px;\n  border-width: 1.5px;\n}\n#kav-auto-overlay.kav-mobile-desktop.kav-minimized {\n  left: auto;\n  right: 8px;\n  min-width: 290px;\n}\n#kav-auto-overlay.kav-mobile-desktop .kav-icon-btn {\n  width: 28px;\n  height: 28px;\n  font-size: 13px;\n}\n#kav-auto-overlay.kav-mobile-desktop .kav-main-btn,\n#kav-auto-overlay.kav-mobile-desktop .kav-sub-btn {\n  padding: 9px 10px;\n  font-size: 12.5px;\n}\n#kav-auto-overlay.kav-mobile-desktop .kav-select,\n#kav-auto-overlay.kav-mobile-desktop .kav-input {\n  padding: 7px 9px;\n  font-size: 12.5px;\n}\n#kav-auto-overlay.kav-mobile-desktop .kav-tab-btn {\n  padding: 9px 2px;\n  font-size: 11px;\n}\n\n/* Quick Time Presets Row (in-HUD) */\n.kav-presets-row {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 4px;\n}\n.kav-preset-btn {\n  border: 1px solid rgba(148, 163, 184, 0.25);\n  background: rgba(15, 23, 42, 0.9);\n  color: #cbd5e1;\n  border-radius: 7px;\n  padding: 4px 3px;\n  font-size: 10px;\n  font-weight: 700;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: all 0.15s ease;\n}\n.kav-preset-btn:hover {\n  border-color: #38bdf8;\n  color: #f8fafc;\n}\n.kav-preset-btn.active {\n  background: rgba(16, 185, 129, 0.24);\n  border-color: #10b981;\n  color: #6ee7b7;\n}\n\n/* Auto-Login Account Switcher Collapsible Card */\n.kav-acc-details {\n  background: rgba(15, 23, 42, 0.78);\n  border: 1px solid rgba(56, 189, 248, 0.28);\n  border-radius: 9px;\n  padding: 6px 8px;\n}\n.kav-acc-details summary {\n  cursor: pointer;\n  font-size: 11px;\n  font-weight: 800;\n  color: #7dd3fc;\n  list-style: none;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n.kav-acc-details summary::-webkit-details-marker { display: none; }\n.kav-acc-body {\n  margin-top: 7px;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n.kav-acc-saved-list {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  max-height: 92px;\n  overflow-y: auto;\n}\n.kav-acc-chip {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 5px;\n  background: rgba(7, 11, 20, 0.85);\n  border: 1px solid rgba(148, 163, 184, 0.2);\n  border-radius: 7px;\n  padding: 4px 6px;\n  font-size: 10.5px;\n}\n.kav-acc-chip-name {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: #e2e8f0;\n  font-weight: 700;\n  flex: 1;\n}\n\n/* Firestore 1-Key-1-Device License Gate */\n.kav-license-gate {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 11px;\n}\n.kav-license-card {\n  background: rgba(15, 23, 42, 0.88);\n  border: 1px solid rgba(16, 185, 129, 0.4);\n  border-radius: 10px;\n  padding: 9px 10px;\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n}\n.kav-device-badge {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n  font-weight: 800;\n  color: #38bdf8;\n  background: rgba(14, 165, 233, 0.14);\n  border: 1px solid rgba(56, 189, 248, 0.35);\n  border-radius: 7px;\n  padding: 5px 8px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n.kav-buy-link-btn {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  width: 100%;\n  text-decoration: none;\n  border-radius: 8px;\n  padding: 8px 10px;\n  font-size: 11.5px;\n  font-weight: 800;\n  color: #fef3c7;\n  background: linear-gradient(135deg, rgba(245, 158, 11, 0.28), rgba(234, 88, 12, 0.34));\n  border: 1px solid rgba(251, 191, 36, 0.5);\n  cursor: pointer;\n}\n.kav-buy-link-btn:hover {\n  background: linear-gradient(135deg, rgba(245, 158, 11, 0.42), rgba(234, 88, 12, 0.48));\n}\n\n#kav-auto-overlay.kav-minimized {\n  width: auto;\n  min-width: 265px;\n  max-width: calc(100vw - 16px);\n}\n#kav-auto-overlay.kav-minimized .kav-tabs-bar,\n#kav-auto-overlay.kav-minimized .kav-body,\n#kav-auto-overlay.kav-minimized .kav-license-gate,\n#kav-auto-overlay.kav-minimized .kav-resize-handle {\n  display: none !important;\n}\n#kav-auto-overlay.kav-minimized .kav-header {\n  border-bottom: none;\n}\n\n@media (max-width: 700px) {\n  #kav-auto-overlay:not(.kav-mobile-desktop) {\n    bottom: 8px;\n    right: 8px;\n    width: calc(100vw - 16px);\n    font-size: 12.5px;\n  }\n}\n\n/* Header */\n.kav-header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 8px 10px;\n  background: linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(14, 165, 233, 0.24));\n  border-bottom: 1px solid rgba(148, 163, 184, 0.16);\n  cursor: move;\n  touch-action: none;\n}\n\n.kav-brand {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  min-width: 0;\n  flex: 1;\n}\n\n.kav-dot {\n  width: 9px;\n  height: 9px;\n  border-radius: 50%;\n  background: #64748b;\n  box-shadow: 0 0 0 2px rgba(100, 116, 139, 0.28);\n  flex-shrink: 0;\n}\n.kav-dot.kav-active {\n  background: #10b981;\n  box-shadow: 0 0 10px rgba(16, 185, 129, 0.85);\n  animation: kav-pulse 1.5s infinite;\n}\n@keyframes kav-pulse {\n  0%, 100% { transform: scale(1); opacity: 1; }\n  50% { transform: scale(1.24); opacity: 0.72; }\n}\n\n.kav-title-stack {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n}\n.kav-title-row {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n.kav-title-main {\n  font-weight: 800;\n  font-size: 12.5px;\n  color: #f8fafc;\n  white-space: nowrap;\n}\n.kav-hdr-pct {\n  font-size: 10px;\n  font-weight: 800;\n  padding: 1px 6px;\n  border-radius: 999px;\n  background: rgba(16, 185, 129, 0.2);\n  color: #6ee7b7;\n  border: 1px solid rgba(16, 185, 129, 0.45);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n.kav-mini-summary {\n  font-size: 10.5px;\n  color: #7dd3fc;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  font-variant-numeric: tabular-nums;\n}\n\n.kav-header-btns {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  flex-shrink: 0;\n}\n\n.kav-icon-btn {\n  background: rgba(255, 255, 255, 0.09);\n  border: 1px solid rgba(255, 255, 255, 0.09);\n  color: #e2e8f0;\n  width: 25px;\n  height: 25px;\n  border-radius: 7px;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 11.5px;\n  line-height: 1;\n  padding: 0;\n  transition: background 0.15s, color 0.15s, border-color 0.15s;\n}\n.kav-icon-btn:hover { background: rgba(255, 255, 255, 0.2); color: #fff; }\n.kav-icon-btn.kav-mini-play.running {\n  background: rgba(239, 68, 68, 0.28);\n  border-color: rgba(239, 68, 68, 0.5);\n  color: #fca5a5;\n}\n.kav-icon-btn.kav-mini-play:not(.running) {\n  background: rgba(16, 185, 129, 0.28);\n  border-color: rgba(16, 185, 129, 0.5);\n  color: #6ee7b7;\n}\n.kav-icon-btn.kav-night-active {\n  background: rgba(250, 204, 21, 0.25);\n  border-color: rgba(250, 204, 21, 0.55);\n  color: #fde047;\n}\n\n/* 7-Tab Bar */\n.kav-tabs-bar {\n  display: grid;\n  grid-template-columns: repeat(7, 1fr);\n  background: #070b14;\n  border-bottom: 1px solid rgba(148, 163, 184, 0.16);\n}\n.kav-tab-btn {\n  background: transparent;\n  border: none;\n  border-bottom: 2px solid transparent;\n  color: #94a3b8;\n  font-size: 10px;\n  font-weight: 700;\n  padding: 7px 1px;\n  cursor: pointer;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  transition: color 0.15s, background 0.15s;\n}\n.kav-tab-btn:hover { color: #e2e8f0; background: rgba(148, 163, 184, 0.06); }\n.kav-tab-btn.active {\n  color: #38bdf8;\n  border-bottom-color: #38bdf8;\n  background: rgba(56, 189, 248, 0.1);\n}\n\n.kav-body {\n  padding: 10px 11px;\n  max-height: calc(100vh - 130px);\n  overflow-y: auto;\n}\n.kav-body::-webkit-scrollbar,\n.kav-vlist-box::-webkit-scrollbar,\n.kav-console-box::-webkit-scrollbar {\n  width: 5px;\n}\n.kav-body::-webkit-scrollbar-thumb,\n.kav-vlist-box::-webkit-scrollbar-thumb,\n.kav-console-box::-webkit-scrollbar-thumb {\n  background: rgba(148, 163, 184, 0.28);\n  border-radius: 99px;\n}\n\n.kav-tab-pane { display: none; flex-direction: column; gap: 8px; }\n.kav-tab-pane.active { display: flex; }\n\n/* Cards \u0026 Telemetry */\n.kav-timer-card {\n  background: rgba(30, 41, 59, 0.78);\n  border: 1px solid rgba(148, 163, 184, 0.16);\n  border-radius: 10px;\n  padding: 8px 10px;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.kav-timer-row {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 8px;\n}\n.kav-timer-label {\n  font-size: 10.5px;\n  color: #94a3b8;\n  font-weight: 600;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.kav-timer-val {\n  font-size: 15.5px;\n  font-weight: 800;\n  font-variant-numeric: tabular-nums;\n  color: #34d399;\n  flex-shrink: 0;\n}\n.kav-status-text {\n  font-size: 11.5px;\n  color: #bae6fd;\n  line-height: 1.35;\n  word-break: break-word;\n}\n.kav-progress-track {\n  width: 100%;\n  height: 5px;\n  background: rgba(15, 23, 42, 0.92);\n  border-radius: 999px;\n  overflow: hidden;\n  margin-top: 2px;\n}\n.kav-progress-bar {\n  height: 100%;\n  width: 0%;\n  background: linear-gradient(90deg, #10b981, #38bdf8);\n  transition: width 0.28s ease;\n}\n\n.kav-pill-strip {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n  align-items: center;\n}\n.kav-badge-pill {\n  font-size: 10px;\n  font-weight: 700;\n  padding: 2px 7px;\n  border-radius: 999px;\n  background: rgba(30, 41, 59, 0.9);\n  border: 1px solid rgba(148, 163, 184, 0.22);\n  color: #cbd5e1;\n  white-space: nowrap;\n}\n.kav-badge-pill.ok {\n  background: rgba(16, 185, 129, 0.16);\n  border-color: rgba(16, 185, 129, 0.45);\n  color: #6ee7b7;\n}\n.kav-badge-pill.ai {\n  background: rgba(139, 92, 246, 0.18);\n  border-color: rgba(167, 139, 250, 0.45);\n  color: #c4b5fd;\n}\n.kav-badge-pill.warn {\n  background: rgba(245, 158, 11, 0.18);\n  border-color: rgba(245, 158, 11, 0.45);\n  color: #fcd34d;\n}\n\n.kav-math-preview {\n  font-size: 11px;\n  background: rgba(7, 11, 20, 0.85);\n  border: 1px dashed rgba(56, 189, 248, 0.3);\n  border-radius: 8px;\n  padding: 6px 8px;\n  color: #e2e8f0;\n  font-family: \"Cambria Math\", ui-monospace, Consolas, monospace;\n  line-height: 1.4;\n  max-height: 74px;\n  overflow-y: auto;\n  white-space: pre-wrap;\n  word-break: break-word;\n}\n\n/* KPI Grids */\n.kav-stats-grid {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 5px;\n}\n.kav-stats-grid-3 {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 6px;\n}\n.kav-stat-box {\n  background: rgba(30, 41, 59, 0.65);\n  border-radius: 8px;\n  padding: 6px 4px;\n  text-align: center;\n  border: 1px solid rgba(148, 163, 184, 0.12);\n}\n.kav-stat-num {\n  font-size: 13.5px;\n  font-weight: 800;\n  color: #f8fafc;\n  font-variant-numeric: tabular-nums;\n}\n.kav-stat-num.accent { color: #34d399; }\n.kav-stat-num.sky { color: #38bdf8; }\n.kav-stat-num.violet { color: #c4b5fd; }\n.kav-stat-lbl {\n  font-size: 9.5px;\n  color: #94a3b8;\n  margin-top: 1px;\n}\n\n/* Form Controls */\n.kav-controls {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n}\n.kav-card {\n  background: rgba(15, 23, 42, 0.72);\n  border: 1px solid rgba(148, 163, 184, 0.16);\n  border-radius: 10px;\n  padding: 8px 9px;\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n}\n.kav-card-title {\n  font-size: 11px;\n  font-weight: 800;\n  color: #7dd3fc;\n  letter-spacing: 0.2px;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.kav-field {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.kav-field label {\n  font-size: 10.5px;\n  color: #cbd5e1;\n  font-weight: 600;\n}\n.kav-select,\n.kav-input {\n  width: 100%;\n  background: rgba(7, 11, 20, 0.95);\n  color: #f1f5f9;\n  border: 1px solid rgba(148, 163, 184, 0.28);\n  border-radius: 7px;\n  padding: 5px 8px;\n  font-size: 11.5px;\n  outline: none;\n}\n.kav-select:focus,\n.kav-input:focus {\n  border-color: #38bdf8;\n}\n.kav-inline-inputs {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 6px;\n}\n.kav-inline-row {\n  display: flex;\n  gap: 5px;\n  align-items: center;\n}\n.kav-check-row {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11px;\n  color: #cbd5e1;\n  cursor: pointer;\n  line-height: 1.3;\n}\n.kav-check-row input {\n  accent-color: #10b981;\n  cursor: pointer;\n  flex-shrink: 0;\n}\n\n/* Buttons */\n.kav-btn-row {\n  display: flex;\n  gap: 5px;\n}\n.kav-main-btn {\n  flex: 1;\n  border: none;\n  border-radius: 8px;\n  padding: 8px 10px;\n  font-weight: 800;\n  font-size: 12px;\n  cursor: pointer;\n  color: #ffffff;\n  background: linear-gradient(135deg, #10b981, #0ea5e9);\n  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.28);\n}\n.kav-main-btn.kav-stop {\n  background: linear-gradient(135deg, #ef4444, #f97316);\n  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.28);\n}\n.kav-sub-btn {\n  border: 1px solid rgba(148, 163, 184, 0.26);\n  background: rgba(30, 41, 59, 0.9);\n  color: #cbd5e1;\n  border-radius: 8px;\n  padding: 7px 9px;\n  font-size: 11.5px;\n  font-weight: 700;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.kav-sub-btn:hover { background: rgba(51, 65, 85, 0.95); color: #fff; }\n.kav-sub-btn.accent {\n  background: rgba(14, 165, 233, 0.2);\n  border-color: rgba(56, 189, 248, 0.45);\n  color: #7dd3fc;\n}\n\n/* Catalog Tab (Full Course List: Exercises + Articles + Videos + Quizzes/Tests) */\n.kav-filter-pills {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n.kav-pill-btn {\n  padding: 3px 7px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 700;\n  border: 1px solid #334155;\n  background: #0f172a;\n  color: #94a3b8;\n  cursor: pointer;\n}\n.kav-pill-btn.active {\n  background: #0284c7;\n  border-color: #38bdf8;\n  color: #ffffff;\n}\n.kav-vlist-head {\n  font-size: 11px;\n  font-weight: 700;\n  color: #6ee7b7;\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 6px;\n}\n.kav-vlist-box {\n  max-height: 270px;\n  overflow-y: auto;\n  border: 1px solid rgba(148, 163, 184, 0.2);\n  border-radius: 9px;\n  background: #060a13;\n}\n.kav-vitem {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 6px 8px;\n  border-bottom: 1px solid rgba(51, 65, 85, 0.4);\n  cursor: pointer;\n  font-size: 11px;\n  color: #e2e8f0;\n}\n.kav-vitem:hover { background: rgba(56, 189, 248, 0.13); }\n.kav-vitem.current {\n  background: rgba(16, 185, 129, 0.16);\n  border-left: 3px solid #10b981;\n  font-weight: 700;\n}\n.kav-vitem.done { color: #a7f3d0; }\n.kav-vitem .kav-ch-pill {\n  font-size: 9.5px;\n  padding: 1px 5px;\n  border-radius: 5px;\n  background: #1e293b;\n  color: #93c5fd;\n  flex-shrink: 0;\n  font-weight: 700;\n}\n.kav-vitem .kav-vt {\n  flex: 1;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.kav-pct-tag {\n  font-size: 9.5px;\n  font-weight: 800;\n  padding: 1px 6px;\n  border-radius: 999px;\n  flex-shrink: 0;\n  font-variant-numeric: tabular-nums;\n}\n.kav-pct-tag.p100 { background: rgba(16, 185, 129, 0.22); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.45); }\n.kav-pct-tag.pmid { background: rgba(245, 158, 11, 0.22); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.45); }\n.kav-pct-tag.p0   { background: rgba(51, 65, 85, 0.55); color: #94a3b8; border: 1px solid rgba(100, 116, 139, 0.3); }\n\n/* Detailed Analytics Tab */\n.kav-ch-bar-row {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.kav-ch-bar-top {\n  display: flex;\n  justify-content: space-between;\n  font-size: 10.5px;\n  color: #cbd5e1;\n}\n.kav-ch-bar-top strong { color: #34d399; font-variant-numeric: tabular-nums; }\n.kav-history-box {\n  max-height: 120px;\n  overflow-y: auto;\n  background: #060a13;\n  border: 1px solid rgba(148, 163, 184, 0.16);\n  border-radius: 8px;\n  padding: 5px 7px;\n  font-size: 10.5px;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n.kav-hist-row {\n  display: flex;\n  justify-content: space-between;\n  gap: 6px;\n  color: #cbd5e1;\n  border-bottom: 1px dashed rgba(51, 65, 85, 0.4);\n  padding-bottom: 2px;\n}\n.kav-hist-ts { color: #64748b; font-variant-numeric: tabular-nums; flex-shrink: 0; }\n\n/* Console Tab */\n.kav-con-bar {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n  align-items: center;\n}\n.kav-con-pill {\n  padding: 3px 7px;\n  border-radius: 999px;\n  font-size: 10px;\n  border: 1px solid #334155;\n  background: #0f172a;\n  color: #cbd5e1;\n  cursor: pointer;\n  font-weight: 700;\n}\n.kav-con-pill.active { background: #2563eb; border-color: #3b82f6; color: #fff; }\n.kav-console-box {\n  height: 275px;\n  overflow-y: auto;\n  background: #030712;\n  border: 1px solid #1e293b;\n  border-radius: 9px;\n  padding: 7px 8px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 10.5px;\n  line-height: 1.45;\n  color: #cbd5e1;\n  user-select: text;\n  -webkit-user-select: text;\n}\n.kav-log-line { margin-bottom: 3px; word-break: break-word; }\n.kav-log-ts { color: #64748b; }\n.kav-tag-TICK  { color: #38bdf8; font-weight: 700; }\n.kav-tag-GQL   { color: #34d399; font-weight: 700; }\n.kav-tag-SOLVE { color: #a78bfa; font-weight: 700; }\n.kav-tag-AI    { color: #f472b6; font-weight: 700; }\n.kav-tag-ART   { color: #2dd4bf; font-weight: 700; }\n.kav-tag-HINT  { color: #f59e0b; font-weight: 700; }\n.kav-tag-DOM   { color: #fbbf24; font-weight: 700; }\n.kav-tag-ERR   { color: #fb7185; font-weight: 700; }\n\n.kav-ai-status {\n  font-size: 10.5px;\n  padding: 5px 7px;\n  border-radius: 7px;\n  background: rgba(15, 23, 42, 0.9);\n  border: 1px solid rgba(148, 163, 184, 0.2);\n  color: #cbd5e1;\n  line-height: 1.35;\n}\n.kav-ai-status.ok { border-color: rgba(16, 185, 129, 0.5); color: #6ee7b7; }\n.kav-ai-status.err { border-color: rgba(244, 63, 94, 0.5); color: #fda4af; }\n\n/* Wrong-Question Notebook Tab (Sổ tay Ghi chú \u0026 Học lại câu sai) */\n.kav-notes-list {\n  max-height: 310px;\n  overflow-y: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  padding-right: 2px;\n}\n.kav-notes-list::-webkit-scrollbar { width: 5px; }\n.kav-notes-list::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.28); border-radius: 99px; }\n#kav-auto-overlay.kav-expanded .kav-notes-list { max-height: 440px; }\n\n.kav-note-card {\n  background: rgba(15, 23, 42, 0.88);\n  border: 1px solid rgba(245, 158, 11, 0.34);\n  border-radius: 9px;\n  padding: 8px 9px;\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n}\n.kav-note-card.reviewed {\n  border-color: rgba(16, 185, 129, 0.38);\n  opacity: 0.86;\n}\n.kav-note-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n.kav-note-title {\n  font-size: 11px;\n  font-weight: 800;\n  color: #f8fafc;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  flex: 1;\n}\n.kav-note-meta {\n  font-size: 9.5px;\n  font-weight: 700;\n  padding: 1px 6px;\n  border-radius: 999px;\n  background: rgba(244, 63, 94, 0.2);\n  color: #fda4af;\n  border: 1px solid rgba(244, 63, 94, 0.4);\n  flex-shrink: 0;\n}\n.kav-note-card.reviewed .kav-note-meta {\n  background: rgba(16, 185, 129, 0.18);\n  color: #6ee7b7;\n  border-color: rgba(16, 185, 129, 0.4);\n}\n.kav-note-q {\n  font-size: 10.5px;\n  color: #cbd5e1;\n  background: #060a13;\n  border: 1px solid rgba(51, 65, 85, 0.6);\n  border-radius: 6px;\n  padding: 5px 7px;\n  line-height: 1.4;\n  font-family: \"Cambria Math\", ui-monospace, Consolas, monospace;\n  word-break: break-word;\n  max-height: 68px;\n  overflow-y: auto;\n  user-select: text;\n  -webkit-user-select: text;\n}\n.kav-note-ans {\n  font-size: 10.5px;\n  color: #6ee7b7;\n  background: rgba(16, 185, 129, 0.1);\n  border: 1px solid rgba(16, 185, 129, 0.32);\n  border-radius: 6px;\n  padding: 4px 7px;\n  word-break: break-word;\n  user-select: text;\n  -webkit-user-select: text;\n}\n.kav-note-tried {\n  font-size: 10px;\n  color: #fca5a5;\n  line-height: 1.3;\n  word-break: break-word;\n}\n.kav-note-steps {\n  font-size: 10.5px;\n  color: #bae6fd;\n  background: rgba(14, 165, 233, 0.09);\n  border: 1px solid rgba(56, 189, 248, 0.25);\n  border-radius: 6px;\n  padding: 4px 7px;\n}\n.kav-note-steps summary {\n  cursor: pointer;\n  font-weight: 700;\n  color: #7dd3fc;\n  user-select: none;\n}\n.kav-note-steps ol {\n  margin: 5px 0 2px 16px;\n  padding: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  user-select: text;\n  -webkit-user-select: text;\n}\n.kav-note-textarea {\n  width: 100%;\n  min-height: 40px;\n  max-height: 100px;\n  resize: vertical;\n  background: #070b14;\n  color: #f1f5f9;\n  border: 1px solid rgba(148, 163, 184, 0.28);\n  border-radius: 6px;\n  padding: 5px 7px;\n  font-size: 11px;\n  font-family: inherit;\n  outline: none;\n  user-select: text;\n  -webkit-user-select: text;\n}\n.kav-note-textarea:focus { border-color: #38bdf8; }\n.kav-note-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n.kav-note-actions .kav-sub-btn {\n  padding: 4px 7px;\n  font-size: 10px;\n}\n";
    target.appendChild(style);
  }
  injectStyles();

/**
 * KAV Auto Video Catalog — Complete Verified Khan Academy Vietnam Videos for Grades 6 to 12
 * Total: 770 verified real videos across Toán Lớp 6, 7, 8, 9, 10, 11, 12!
 */
(function (root) {
  'use strict';

  const RAW_GRADES = [{"grade":6,"title":"Toán lớp 6 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam","units":[{"num":1,"slug":"x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt","title":"Chương 1: Tập hợp các số tự nhiên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt"},{"num":2,"slug":"x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt","title":"Chương 2: Tính chia hết trong tập hợp các số tự nhiên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt"},{"num":3,"slug":"x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt","title":"Chương 3: Số nguyên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt"},{"num":4,"slug":"x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt","title":"Chương 4: Một số hình phẳng trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt"},{"num":5,"slug":"x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt","title":"Chương 5: Tính đối xứng của hình phẳng trong thế giới tự nhiên","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt"},{"num":6,"slug":"x6fc1a176abf8821a:phan-so-toan-lop-6-kntt","title":"Chương 6: Phân số","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:phan-so-toan-lop-6-kntt"},{"num":7,"slug":"x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt","title":"Chương 7: Số thập phân","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt"},{"num":8,"slug":"x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt","title":"Chương 8: Những hình hình học cơ bản","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt"},{"num":9,"slug":"x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt","title":"Chương 9: Dữ liệu và xác suất thực nghiệm","url":"https://vi.khanacademy.org/math/toan-lop-6-viet-nam/x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt"}],"compactVids":["1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:cach-ghi-so-tu-nhien-toan-lop-6-kntt/v/place-value-2|Viết số tự nhiên","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/associative-law-of-addition|Tính chất kết hợp của phép cộng","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/commutative-law-of-addition|Tính chất giao hoán của phép cộng","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/addition-4|Cộng các số có nhiều chữ số (có nhớ)","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/regrouping-borrowing-twice-example|Trừ các số có nhiều chữ số (có nhớ)","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/three-digit-addition-word-problems|Các bài toán: cộng các số có 3 chữ số","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-tu-nhien-toan-lop-6-kntt/v/three-digit-subtraction-word-problems|Các bài toán: trừ số có 3 chữ số","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/commutative-law-of-multiplication|Tính chất giao hoán của phép nhân","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/using-associate-property-to-simplify-multiplication|Sử dụng tính chất kết hợp để đơn giản hóa phép nhân","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/introduction-to-dividing-by-2-digits|Giới thiệu về phép chia cho số có hai chữ số","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/properties-and-patterns-for-multiplication|Các tính chất và quy luật của phép nhân","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/the-distributive-property|Tính chất phân phối của phép nhân đối với phép cộng","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-so-tu-nhien-toan-lop-6-kntt/v/the-distributive-property-2|Tính chất phân phối của phép nhân đối với phép trừ","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/introduction-to-exponents|Giới thiệu về lũy thừa","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/the-zeroth-power|Lũy thừa với số mũ 0","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/understanding-exponents-2|Ví dụ 1 về lũy thừa","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/understanding-exponents|Ví dụ 2 về lũy thừa","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/patterns-in-zeros-exercise|Lũy thừa của 10","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:luy-thua-voi-so-mu-tu-nhien-toan-lop-6-kntt/v/multiplying-and-dividing-by-powers-of-10|Nhân và chia cho lũy thừa của 10","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:thu-tu-thuc-hien-cac-phep-tinh-lop-6/v/introduction-to-order-of-operations|Giới thiệu về thứ tự thực hiện các phép tính","1|x6fc1a176abf8821a:tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:thu-tu-thuc-hien-cac-phep-tinh-lop-6/v/order-of-operations-with-exponents-examples|Ví dụ về thứ tự thực hiện các phép tính: lũy thừa","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:quan-he-chia-het-va-tinh-chat-toan-lop-6-kntt/v/finding-factors-of-a-number|Tìm ước của một số","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:quan-he-chia-het-va-tinh-chat-toan-lop-6-kntt/v/finding-factors-and-multiples|Tìm ước và bội","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/divisibility-tests-for-2-3-4-5-6-9-10|Dấu hiệu chia hết cho 2, 3, 4, 5, 6, 9, 10","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/recognizing-divisibility|Nhận biết dấu hiệu chia hết","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/the-why-of-the-3-divisibility-rule|Giải thích về dấu hiệu chia hết cho 3","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:dau-hieu-chia-het-toan-lop-6-kntt/v/the-why-of-the-9-divisibility-rule|Giải thích về dấu hiệu chia hết cho 9","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/prime-numbers|Số nguyên tố","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/recognizing-prime-numbers|Nhận biết số nguyên tố và hợp số","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/prime-factorization|Phân tích một số ra thừa số nguyên tố","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:so-nguyen-to-lop-6-toan-lop-6-kntt/v/prime-factorization-exercise|Bài tập phân tích một số ra thừa số nguyên tố","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:uoc-chung-uoc-chung-lon-nhat-toan-lop-6-kntt/v/greatest-common-divisor-factor-exercise|Ví dụ về ước chung lớn nhất","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/least-common-multiple-lcm|Bội chung nhỏ nhất của 3 số","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/least-common-multiple-exercise|Bội chung nhỏ nhất","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/least-common-multiple-exercise-2|Bội chung nhỏ nhất: các thừa số lặp lại","2|x6fc1a176abf8821a:tinh-chia-het-trong-tap-hop-cac-so-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:boi-chung-boi-chung-nho-nhat-toan-lop-6-kntt/v/lcm-and-gcf-greatest-common-factor-word-problems|Bài toán về ƯCLN và BCNN","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/negative-numbers-introduction|Giới thiệu về số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/number-line-3-exercise-example|Tìm số còn thiếu trên trục số","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/opposite-of-a-number|Số đối","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/number-opposites-practice|Luyện tập về số đối","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/negative-symbol-as-opposite|Biểu diễn số đối bằng dấu trừ","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/comparing-negatives-with-variables|Số âm và biến số trên trục số","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:tap-hop-cac-so-nguyen-toan-lop-6-kntt/v/ordering-negative-numbers|Sắp xếp số âm theo thứ tự","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/adding-negative-numbers|Cộng các số nguyên âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/adding-integers-with-different-signs|Cộng các số khác dấu","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/why-subtracting-a-negative-equivalent-to-adding-a-positive|Trừ số âm nghĩa là cộng số dương","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/adding-and-subtracting-negative-number-examples|Phép cộng và phép trừ chứa số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/integer-equations-to-describe-diagram|Phép tính trên trục số","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-so-nguyen-toan-lop-6-kntt/v/interpreting-integer-expressions|Diễn giải biểu thức có số nguyên","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:quy-tac-dau-ngoac-toan-lop-6-kntt/v/negative-number-practice|Phép cộng và phép trừ: điền vào chỗ trống (phần 1)","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:quy-tac-dau-ngoac-toan-lop-6-kntt/v/even-more-negative-number-practice|Phép cộng và phép trừ: điền vào chỗ trống (phần 2)","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-so-nguyen-toan-lop-6-kntt/v/multiplying-positive-and-negative-numbers|Phép nhân với số dương và số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-so-nguyen-toan-lop-6-kntt/v/why-a-negative-times-a-negative-is-a-positive|Tích của hai số âm bằng một số dương","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-so-nguyen-toan-lop-6-kntt/v/why-a-negative-times-a-negative-makes-intuitive-sense|Nhân một số âm với một số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/dividing-positive-and-negative-numbers|Phép chia với số dương và số âm","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/arithmetic-properties-with-negative-numbers|Các biểu thức tương đương chứa số âm, phép nhân và phép chia","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/finding-initial-temperature-from-temperature-changes|Bài toán với số âm: Tokyo","3|x6fc1a176abf8821a:so-nguyen-toan-lop-6-kntt/x6fc1a176abf8821a:phep-chia-het-uoc-va-boi-cua-mot-so-nguyen-toan-lop-6-kntt/v/negative-number-word-problems-1|Bài toán với số âm: nhiệt độ","4|x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt/x6fc1a176abf8821a:chu-vi-va-dien-tich-cua-mot-so-tu-giac-da-hoc-toan-lop-6-kntt/v/finding-height-of-a-parallelogram|Tìm đường cao của hình bình hành","4|x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt/x6fc1a176abf8821a:chu-vi-va-dien-tich-cua-mot-so-tu-giac-da-hoc-toan-lop-6-kntt/v/intuition-for-area-of-a-parallelogram|Diện tích của hình bình hành","4|x6fc1a176abf8821a:mot-so-hinh-phang-trong-thuc-tien-toan-lop-6-kntt/x6fc1a176abf8821a:chu-vi-va-dien-tich-cua-mot-so-tu-giac-da-hoc-toan-lop-6-kntt/v/area-of-a-trapezoid-1|Diện tích của hình thang","5|x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:hinh-co-truc-doi-xung-toan-lop-6-kntt/v/axis-of-symmetry|Giới thiệu về trục đối xứng","5|x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:hinh-co-truc-doi-xung-toan-lop-6-kntt/v/identifying-symmetrical-figures|Tìm các hình có trục đối xứng","5|x6fc1a176abf8821a:tinh-doi-xung-cua-hinh-phang-trong-the-gioi-tu-nhien-toan-lop-6-kntt/x6fc1a176abf8821a:hinh-co-tam-doi-xung-toan-lop-6-kntt/v/example-rotating-polygons|Giới thiệu về đối xứng tâm","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:mo-rong-khai-niem-phan-so-phan-so-bang-nhau-toan-lop-6-kntt/v/negative-signs-in-numerators-and-denominators|Dấu âm trong phân số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:so-sanh-phan-so-hon-so-duong-toan-lop-6-kntt/v/changing-a-mixed-number-to-an-improper-fraction|Viết hỗn số dưới dạng phân số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:so-sanh-phan-so-hon-so-duong-toan-lop-6-kntt/v/changing-an-improper-fraction-to-a-mixed-number|Viết phân số dưới dạng hỗn số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:so-sanh-phan-so-hon-so-duong-toan-lop-6-kntt/v/comparing-improper-fractions-and-mixed-numbers|So sánh phân số và hỗn số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-phan-so-toan-lop-6-kntt/v/adding-and-subtracting-three-fractions|Cộng và trừ phân số","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-cong-va-phep-tru-phan-so-toan-lop-6-kntt/v/adding-fractions-with-different-signs|Cộng các phân số khác dấu","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/multiplying-negative-and-positive-fractions|Nhân phân số duơng và phân số âm","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/multiplying-fractions-word-problem-3|Bài toán về nhân phân số: sữa","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/multiplying-fractions-word-problem-2|Bài toán về nhân phân số: bộ phim","6|x6fc1a176abf8821a:phan-so-toan-lop-6-kntt/x6fc1a176abf8821a:phep-nhan-va-phep-chia-phan-so-toan-lop-6-kntt/v/examples-of-dividing-negative-fractions|Chia phân số âm","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:so-thap-phan-chuong-toan-lop-6-kntt/v/positive-and-negative-decimals-on-a-number-line|Số thập phân âm trên trục số","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/solving-percent-problems|Giải các bài toán về tỉ số phần trăm","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/percent-word-problems|Bài toán về tỉ số phần trăm: số người sống ở thành thị","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/using-units-to-solve-problems-road-trip|Sử dụng đơn vị để giải bài toán: chuyến du lịch","7|x6fc1a176abf8821a:so-thap-phan-toan-lop-6-kntt/x6fc1a176abf8821a:mot-so-bai-toan-ve-ti-so-va-ti-so-phan-tram-toan-lop-6-kntt/v/using-units-to-solve-problems-toy-factory|Sử dụng đơn vị để giải bài toán: nhà máy sản xuất đồ chơi","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:doan-thang-do-dai-doan-thang-toan-lop-6-kntt/v/lines-line-segments-and-rays|Đường thẳng, đoạn thẳng và tia","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:goc-toan-lop-6-kntt/v/angle-basics|Giới thiệu về góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:goc-toan-lop-6-kntt/v/naming-angles|Gọi tên các góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:goc-toan-lop-6-kntt/v/acute-right-and-obtuse-angles|Góc nhọn, góc vuông & góc tù","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/using-a-protractor|Đo các góc bằng thước đo độ","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/measuring-angles|Đo các góc bằng thước đo độ (phần 2)","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/angle-sense-example|Xác định một góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/constructing-angles|Vẽ các góc","8|x6fc1a176abf8821a:nhung-hinh-hinh-hoc-co-ban-toan-lop-6-kntt/x6fc1a176abf8821a:so-do-goc-toan-lop-6-kntt/v/drawing-acute-right-and-obtuse-angles|Vẽ góc nhọn, góc tù và góc vuông","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bang-thong-ke-va-bieu-do-tranh-toan-lop-6-kntt/v/interpreting-picture-graphs-notebook-math-3rd-grade-khan-academy|Phân tích biểu đồ tranh: những quyển sổ","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bang-thong-ke-va-bieu-do-tranh-toan-lop-6-kntt/v/interpreting-picture-graphs-paint-math-3rd-grade-khan-academy|Phân tích biểu đồ tranh: màu sơn","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bieu-do-cot-toan-lop-6-kntt/v/interpreting-bar-graphs-colors-math-3rd-grade-khan-academy|Đọc biểu đồ cột: các màu sắc","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bieu-do-cot-toan-lop-6-kntt/v/creating-bar-charts-1|Tạo biểu đồ cột","9|x6fc1a176abf8821a:du-lieu-va-xac-suat-thuc-nghiem-toan-lop-6-kntt/x6fc1a176abf8821a:bieu-do-cot-kep-toan-lop-6-kntt/v/reading-bar-graphs|Đọc biểu đồ cột"]},{"grade":7,"title":"Toán lớp 7 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam","units":[{"num":1,"slug":"x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt","title":"Chương 1: Số hữu tỉ","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt"},{"num":2,"slug":"x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt","title":"Chương 2: Số thực","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt"},{"num":3,"slug":"x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt","title":"Chương 3: Góc và đường thẳng song song","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt"},{"num":4,"slug":"x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt","title":"Chương 4: Tam giác bằng nhau","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt"},{"num":5,"slug":"x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt","title":"Chương 5: Thu thập và biểu diễn dữ liệu","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt"},{"num":6,"slug":"x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt","title":"Chương 6: Tỉ lệ thức và đại lượng tỉ lệ","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt"},{"num":7,"slug":"x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt","title":"Chương 7: Biểu thức đại số và đa thức một biến","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt"},{"num":8,"slug":"x2acef7695f9e33f5:lam-quen-voi-bien-co-va-xac-suat-cua-bien-co-toan-lop-7-kntt","title":"Chương 8: Làm quen với biến cố và xác suất của biến cố","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:lam-quen-voi-bien-co-va-xac-suat-cua-bien-co-toan-lop-7-kntt"},{"num":9,"slug":"x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt","title":"Chương 9: Quan hệ giữa các yếu tố trong một tam giác","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt"},{"num":10,"slug":"x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt","title":"Chương 10: Một số hình khối trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-7-viet-nam/x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt"}],"compactVids":["1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-huu-ti-toan-lop-7-kntt/v/comparing-rational-numbers|So sánh các số hữu tỉ","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-huu-ti-toan-lop-7-kntt/v/ordering-rational-numbers|Sắp xếp số hữu tỉ theo thứ tự","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:cong-tru-nhan-chia-so-huu-ti-toan-lop-7-kntt/v/adding-and-subtracting-a-decimal-percentage-and-fraction|Cộng và trừ số hữu tỉ: 79% - 79,1 - 58 1/10","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:cong-tru-nhan-chia-so-huu-ti-toan-lop-7-kntt/v/adding-fractions-decimals-and-percentages|Cộng và trừ số hữu tỉ: 0,79 - 4/3 - 1/2 + 150%","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:luy-thua-voi-so-mu-tu-nhien-cua-mot-so-huu-ti-toan-lop-7-kntt/v/raising-a-number-to-the-0th-and-1st-power|Luỹ thừa bậc 0 và bậc 1","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:luy-thua-voi-so-mu-tu-nhien-cua-mot-so-huu-ti-toan-lop-7-kntt/v/powers-of-zero|Lũy thừa của 0","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:luy-thua-voi-so-mu-tu-nhien-cua-mot-so-huu-ti-toan-lop-7-kntt/v/powers-of-1-and-1|Lũy thừa của 1 và -1","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/multistep-word-problems-example-2|Bài toán về số hữu tỉ: mỹ phẩm","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/multistep-word-problems-example-1|Bài toán về số hữu tỉ: dàn trang","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/rational-number-word-problem-example-1|Bài toán về số hữu tỉ: nước đá","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/multistep-word-problems-example-3|Bài toán về số hữu tỉ: xe taxi","1|x2acef7695f9e33f5:so-huu-ti-toan-lop-7-kntt/x2acef7695f9e33f5:thu-tu-thuc-hien-cac-phep-tinh-quy-tac-chuyen-ve-toan-lop-7-kntt/v/u09-l1-t2-we4-adding-real-numbers-application|Bài toán về số hữu tỉ: tài khoản ngân hàng","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:lam-quen-voi-so-thap-phan-vo-han-tuan-hoan-toan-lop-7-kntt/v/converting-a-fraction-to-a-repeating-decimal|Viết lại phân số dưới dạng số thập phân vô hạn tuần hoàn","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:lam-quen-voi-so-thap-phan-vo-han-tuan-hoan-toan-lop-7-kntt/v/coverting-repeating-decimals-to-fractions-1|Viết lại số thập phân vô hạn tuần hoàn dưới dạng phân số (phần 1)","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:lam-quen-voi-so-thap-phan-vo-han-tuan-hoan-toan-lop-7-kntt/v/coverting-repeating-decimals-to-fractions-2|Viết lại số thập phân vô hạn tuần hoàn dưới dạng phân số (phần 2)","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-adding-large-numbers-by-rounding|Ước lượng kết quả của phép cộng","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-when-subtracting-large-numbers|Ước lượng kết quả của phép trừ","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-2-digit-multiplication-example|Ước lượng kết quả của phép nhân số có 2 chữ số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-quotients|Ước lượng kết quả của phép chia","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-adding-decimals|Ước lượng kết quả của phép cộng số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-subtracting-decimals|Ước lượng kết quả của phép trừ số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-with-multiplying-decimals-and-whole-numbers|Ước lượng kết quả của phép nhân số thập phân với số tự nhiên","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/estimating-decimal-multiplication|Ước lượng kết quả của phép nhân số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/multiplying-decimals-using-estimation|Ước lượng để nhân số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:uoc-luong-va-lam-tron-so-toan-lop-7-kntt/v/approximating-dividing-by-decimals|Ước lượng kết quả của phép chia số thập phân","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/introduction-to-rational-and-irrational-numbers|Giới thiệu về số hữu tỉ & số vô tỉ","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/categorizing-numbers|Phân loại các số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/number-sets-2|Ví dụ về phân loại số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/recognizing-irrational-numbers|Phân biệt số hữu tỉ và số vô tỉ","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/introduction-to-square-roots|Giới thiệu về căn bậc hai","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:so-vo-ti-can-bac-hai-so-hoc-toan-lop-7-kntt/v/understanding-square-roots|Hiểu về căn bậc hai","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/interpreting-absolute-value|Giải thích về giá trị tuyệt đối","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/interpreting-absolute-value-as-distance|Hiểu giá trị tuyệt đối là khoảng cách trên trục số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/absolute-value-and-number-lines|Giá trị tuyệt đối trên trục số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/sorting-absolute-values-on-number-line|Biểu diễn giá trị tuyệt đối trên trục số","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/absolute-value-of-integers|Ví dụ về giá trị tuyệt đối","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/values-to-make-absolute-value-inequality-true|Bất đẳng thức chứa dấu giá trị tuyệt đối","2|x2acef7695f9e33f5:so-thuc-toan-lop-7-kntt/x2acef7695f9e33f5:tap-hop-cac-so-thuc-toan-lop-7-kntt/v/comparing-absolute-values-on-number-line|Sử dụng trục số để so sánh giá trị tuyệt đối","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/angles-at-the-intersection-of-two-lines|Hai góc đối đỉnh","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/solving-for-unknown-angles|Tìm số đo của hai góc đối đỉnh","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/using-algebra-to-find-the-measures-of-vertical-angles|Giải bài toán về hai góc đối đỉnh","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/pie-splitting|Bài toán về tìm số đo góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/decomposing-angles|Phân tích góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:goc-o-vi-tri-dac-biet-tia-phan-giac-cua-mot-goc-toan-lop-7-kntt/v/decomposing-angles-add|Phân tích góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:hai-duong-thang-song-song-va-dau-hieu-nhan-biet-toan-lop-7-kntt/v/angles-formed-by-parallel-lines-and-transversals|Góc tạo bởi một đường thẳng cắt hai đường thẳng song song","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:hai-duong-thang-song-song-va-dau-hieu-nhan-biet-toan-lop-7-kntt/v/identifying-parallel-and-perpendicular-lines|Các đường thẳng song song và vuông góc","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:tien-de-euclid-tinh-chat-cua-hai-duong-thang-song-song-toan-lop-7-kntt/v/figuring-out-angles-between-transversal-and-parallel-lines|Tìm số đo góc tạo bởi đường thẳng cắt hai đường thẳng song song","3|x2acef7695f9e33f5:goc-va-duong-thang-song-song-toan-lop-7-kntt/x2acef7695f9e33f5:tien-de-euclid-tinh-chat-cua-hai-duong-thang-song-song-toan-lop-7-kntt/v/using-algebra-to-find-measures-of-angles-formed-from-transversal|Số đo góc tạo bởi đường thẳng cắt hai đường thẳng song song","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/proof-sum-of-measures-of-angles-in-a-triangle-are-180|Chứng minh tổng 3 góc của một tam giác bằng 180°","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/triangle-angle-example-2|Ví dụ: Các góc của tam giác được tạo bởi các đường thẳng cắt nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/challenging-triangle-angle-problem|Bài toán nâng cao về góc của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/finding-more-angles|Bài toán nâng cao về góc của tam giác (phần 2)","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/showing-angles-have-same-measure|Chứng minh hai góc bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tong-cac-goc-trong-mot-tam-giac-toan-lop-7-kntt/v/triangle-angle-example-3|Ví dụ: Các góc của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:hai-tam-giac-bang-nhau-toan-lop-7-kntt/v/congruent-triangles-and-sss|Các cạnh và góc tương ứng của hai tam giác bằng nhau thì bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/other-triangle-congruence-postulates|Các trường hợp bằng nhau của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/more-on-why-ssa-is-not-a-postulate|Lý do C.C.G không phải là một trường hợp bằng nhau của tam giác","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/proving-triangle-congruence|Chứng minh hai tam giác bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/calculating-angle-measures-to-verify-congruence|Tính toán các số đo góc để chứng minh hai tam giác bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:cac-truong-hop-bang-nhau-cua-tam-giac-toan-lop-7-kntt/v/finding-congruent-triangles|Xác định tam giác bằng nhau","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tam-giac-can-duong-trung-truc-cua-doan-thang-toan-lop-7-kntt/v/equilateral-and-isosceles-example-problems|Các bài toán về tam giác cân và tam giác đều","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tam-giac-can-duong-trung-truc-cua-doan-thang-toan-lop-7-kntt/v/another-isosceles-example-problem|Tìm số đo góc trong tam giác cân","4|x2acef7695f9e33f5:tam-giac-bang-nhau-toan-lop-7-kntt/x2acef7695f9e33f5:tam-giac-can-duong-trung-truc-cua-doan-thang-toan-lop-7-kntt/v/example-involving-an-isosceles-triangle-and-parallel-lines|Tìm số đo góc trong tam giác cân (ví dụ 2)","5|x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-do-hinh-quat-tron-toan-lop-7-kntt/v/reading-pie-graphs-circle-graphs|Đọc biểu đồ hình quạt (biểu đồ hình tròn)","5|x2acef7695f9e33f5:thu-thap-va-bieu-dien-du-lieu-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-do-doan-thang-toan-lop-7-kntt/v/misleading-line-graphs|Biểu đồ đoạn thẳng gây hiểu lầm","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:ti-le-thuc-toan-lop-7-kntt/v/find-an-unknown-in-a-proportion|Ví dụ: Tìm số còn thiếu trong tỉ lệ thức","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/equivalent-ratios|Các tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/ratios-with-tape-diagrams|Minh họa tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/ratios-for-recipes|Các tỉ số bằng nhau: công thức làm bánh","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/ratio-word-problem-examples|Các bài toán về các tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/understanding-equivalent-ratios|Hiểu về các tỉ số bằng nhau","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/solving-ratio-problems-with-tables-exercise|Giải các bài toán về tỉ số với bảng số","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:tinh-chat-cua-day-ti-so-bang-nhau-toan-lop-7-kntt/v/writing-proportions|Giải bài toán bằng cách lập tỉ lệ thức","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/introduction-to-proportional-relationships|Giới thiệu về đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/introduction-proportional-relationships|Giới thiệu về đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/equations-of-proportional-relationships|Công thức của hai đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/comparing-proportional-relationships-exercise|Đại lượng tỉ lệ thuận: xăng và đĩa than","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/comparing-proportionality-constants|Đại lượng tỉ lệ thuận: so sánh các hệ số tỉ lệ","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/proportionality-constant-from-table|Đại lượng tỉ lệ thuận: tìm hệ số tỉ lệ","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/proportional-relationships-example|Đại lượng tỉ lệ thuận","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/movie-ticket-proportionality|Đại lượng tỉ lệ thuận: vé xem phim","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/banana-proportionality|Đại lượng tỉ lệ thuận: chuối","6|x2acef7695f9e33f5:ti-le-thuc-va-dai-luong-ti-le-toan-lop-7-kntt/x2acef7695f9e33f5:dai-luong-ti-le-thuan-toan-lop-7-kntt/v/interpret-proportionality-constants|Đại lượng tỉ lệ thuận: giải thích về hệ số tỉ lệ","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-expressions-with-variables-examples|Viết biểu thức đại số đơn giản","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-expressions-1|Viết biểu thức đại số","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-expressions-2|Viết biểu thức đại số có dấu ngoặc đơn","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/writing-basic-expressions-from-word-problems-examples|Các bài toán về viết biểu thức đại số đơn giản","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/simplifying-expressions-involving-rational-numbers|Rút gọn biểu thức đại số chứa số hữu tỉ","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/evaluating-exponential-expressions|Tính giá trị của biểu thức đại số: lũy thừa","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/evaluating-expressions-in-two-variables-with-decimals-and-fractions|Tính giá trị biểu thức chứa 2 biến số: phân số & số thập phân","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:bieu-thuc-dai-so-toan-lop-7-kntt/v/evaluating-expressions-3-exercise|Tính giá trị của biểu thức đại số: hình lập phương","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:da-thuc-mot-bien-toan-lop-7-kntt/v/polynomials-intro|Giới thiệu về đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:da-thuc-mot-bien-toan-lop-7-kntt/v/terms-coefficients-and-exponents-in-a-polynomial|Các khái niệm trong một đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-cong-va-phep-tru-da-thuc-mot-bien-toan-lop-7-kntt/v/adding-and-subtracting-polynomials-1|Phép cộng đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-cong-va-phep-tru-da-thuc-mot-bien-toan-lop-7-kntt/v/subtracting-polynomials|Phép trừ đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-cong-va-phep-tru-da-thuc-mot-bien-toan-lop-7-kntt/v/subtracting-polynomials-and-closure|Phép trừ đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiply-monomials-intro|Phép nhân đơn thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-monomials-by-polynomials|Nhân đơn thức với đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/area-model-of-monomial-polynomial-multiplication|Nhân đơn thức với đa thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiply-monomials-polynomials-area-model|Nhân đơn thức với đa thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-simple-binomials|Giới thiệu về phép nhân các đa thức chứa 2 đơn thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/area-model-for-multiplying-binomials|Phép nhân các đa thức chứa 2 đơn thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/area-model-for-negative-terms|Phép nhân đa thức chứa số âm: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-binomials|Phép nhân các đa thức chứa 2 đơn thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/more-multiplying-polynomials|Phép nhân đa thức","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-nhan-da-thuc-mot-bien-toan-lop-7-kntt/v/multiplying-polynomials-using-area-model|Phép nhân đa thức: mô hình diện tích","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-chia-da-thuc-mot-bien-toan-lop-7-kntt/v/dividing-polynomials-by-x|Chia đa thức cho x (không dư)","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-chia-da-thuc-mot-bien-toan-lop-7-kntt/v/polynomial-divided-by-monomial|Chia đa thức cho x (có dư)","7|x2acef7695f9e33f5:bieu-thuc-dai-so-va-da-thuc-mot-bien-toan-lop-7-kntt/x2acef7695f9e33f5:phep-chia-da-thuc-mot-bien-toan-lop-7-kntt/v/poly-div-by-linear|Phép chia đa thức","9|x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt/x2acef7695f9e33f5:quan-he-giua-goc-va-canh-doi-dien-trong-mot-tam-giac-toan-lop-7-kntt/v/ordering-triangle-sides-and-angles|Ví dụ về sắp xếp các cạnh và góc theo số đo","9|x2acef7695f9e33f5:quan-he-giua-cac-yeu-to-trong-mot-tam-giac-toan-lop-7-kntt/x2acef7695f9e33f5:giai-bai-toan-co-noi-dung-hinh-hoc-va-van-dung-giai-quyet-van-de-thuc-tien-lien-quan-den-hinh-hoc-toan-lop-7-kntt/v/figuring-out-all-the-angles-for-congruent-triangles-example|Các góc tương ứng của các tam giác bằng nhau","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-hop-chu-nhat-va-hinh-lap-phuong-toan-lop-7-kntt/v/volume-word-problem-example|Bài toán về thể tích: bể nước","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-hop-chu-nhat-va-hinh-lap-phuong-toan-lop-7-kntt/v/marbles-in-tank-volume|Bài toán về thể tích của hình hộp chữ nhật","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-hop-chu-nhat-va-hinh-lap-phuong-toan-lop-7-kntt/v/volume-of-gold-ring|Bài toán về thể tích: chiếc nhẫn","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-lang-tru-dung-tam-giac-va-hinh-lang-tru-dung-tu-giac-toan-lop-7-kntt/v/finding-surface-area-using-net|Diện tích toàn phần: lăng trụ tam giác","10|x2acef7695f9e33f5:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-7-kntt/x2acef7695f9e33f5:hinh-lang-tru-dung-tam-giac-va-hinh-lang-tru-dung-tu-giac-toan-lop-7-kntt/v/solid-geometry-volume|Thể tích của hình lăng trụ tam giác & hình lập phương"]},{"grade":8,"title":"Toán lớp 8 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam","units":[{"num":1,"slug":"x2dce4e75c6d7fcd9:da-thuc-toan-lop-8-kntt","title":"Chương 1: Đa thức","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:da-thuc-toan-lop-8-kntt"},{"num":2,"slug":"x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt","title":"Chương 2: Hằng đẳng thức đáng nhớ và ứng dụng","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt"},{"num":3,"slug":"x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt","title":"Chương 3: Tứ giác","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt"},{"num":4,"slug":"x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt","title":"Chương 4: Định lí Thalès trong tam giác","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt"},{"num":5,"slug":"x2dce4e75c6d7fcd9:du-lieu-va-bieu-do-toan-lop-8-kntt","title":"Chương 5: Dữ liệu và biểu đồ","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:du-lieu-va-bieu-do-toan-lop-8-kntt"},{"num":6,"slug":"x2dce4e75c6d7fcd9:phan-thuc-dai-so-toan-lop-8-kntt","title":"Chương 6: Phân thức đại số","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:phan-thuc-dai-so-toan-lop-8-kntt"},{"num":7,"slug":"x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt","title":"Chương 7: Phương trình bậc nhất và hàm số bậc nhất","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt"},{"num":8,"slug":"x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt","title":"Chương 8: Mở đầu về tính xác suất của biến cố","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt"},{"num":9,"slug":"x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt","title":"Chương 9: Tam giác đồng dạng","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt"},{"num":10,"slug":"x2dce4e75c6d7fcd9:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-8-kntt","title":"Chương 10: Một số hình khối trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-8-viet-nam/x2dce4e75c6d7fcd9:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-8-kntt"}],"compactVids":["2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/difference-of-squares-intro|Giới thiệu về hiệu của hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/difference-of-squares-pattern-for-simple-binomials|Hằng đẳng thức hiệu hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/special-polynomials-products-1|Hằng đẳng thức hiệu hai bình phương: (ax+b)(ax-b)","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/poly-diff-of-squares|Hằng đẳng thức hiệu của hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/identifying-perfect-square-trinomials|Xác định dạng bình phương của một tổng","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/pattern-for-squaring-simple-binomials|Hằng đẳng thức bình phương của một tổng: (x+a)²","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hieu-hai-binh-phuong-binh-phuong-cua-mot-tong-hay-mot-hieu-toan-lop-8-kntt/v/square-a-binomial|Hằng đẳng thức bình phương của một tổng: (ax+b)²","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/algebraic-factoring-by-greatest-common-monomial-factor|Đặt nhân tử chung trong đa thức chứa 2 đơn thức","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-and-the-distributive-property-3|Phân tích đa thức thành nhân tử bằng phương pháp đặt nhân tử chung","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-a-common-binomial-factor|Phân tích đa thức thành nhân tử: đặt nhân tử chung là đa thức chứa hai đơn thức","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-polynomial-with-area-model|Đặt nhân tử chung: mô hình diện tích","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-quadratics-common-factor|Phân tích đa thức bậc hai thành nhân tử bằng phương pháp đặt nhân tử chung","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/perfect-square-factorization-intro|Giới thiệu về bình phương của một tổng hoặc hiệu","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-perfect-square-trinomials|Phân tích đa thức có dạng bình phương của một tổng thành nhân tử","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/shared-binomial-factor-between-perfect-square-and-difference-of-squares|Bình phương của một tổng hoặc hiệu: tìm nhân tử chung","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/u09-l2-t1-we1-factoring-special-products-1|Bình phương của một tổng hoặc hiệu: nhân tử chung âm","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factor-w-substitution|Phân tích đa thức thành nhân tử bằng phương pháp thế","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-special-products-2|Phân tích đa thức bậc 4 thành nhân tử bằng phương pháp dùng hằng đẳng thức bình phương của một tổng","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-difference-of-squares|Hiệu hai bình phương: hai biến","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/equivalent-expressions-to-differences-of-squares|Phân tích đa thức có dạng hiệu của hai bình phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-to-produce-difference-of-squares|Phân tích đa thức có dạng hiệu của 2 bình phương: hệ số cao nhất khác 1","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-difference-of-squares-exercise-example|Hiệu hai bình phương: tìm giá trị còn thiếu","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/factoring-sum-of-cubes|Tổng hai lập phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/difference-of-cubes-factoring|Hiệu hai lập phương","2|x2dce4e75c6d7fcd9:hang-dang-thuc-dang-nho-va-ung-dung-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phan-tich-da-thuc-thanh-nhan-tu-toan-lop-8-kntt/v/finding-a-shared-binomial-factor|Hiệu hai bình phương: các nhân tử chung","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/quadrilateral-overview|Giới thiệu về hình tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/quadrilateral-properties|Tính chất của tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/quadrilateral-types-exercise|Phân loại tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tu-giac-chuong-toan-lop-8-kntt/v/classifying-shapes|Phân loại tứ giác","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-binh-hanh-toan-lop-8-kntt/v/proof-opposite-sides-of-parallelogram-congruent|Chứng minh: Tính chất của các cạnh đối trong hình bình hành","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-binh-hanh-toan-lop-8-kntt/v/proof-diagonals-of-a-parallelogram-bisect-each-other|Chứng minh: Tính chất của hai đường chéo trong hình bình hành","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-binh-hanh-toan-lop-8-kntt/v/proof-opposite-angles-of-parallelogram-congruent|Chứng minh: Tính chất của các góc đối trong hình bình hành","3|x2dce4e75c6d7fcd9:tu-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:hinh-thoi-va-hinh-vuong-toan-lop-8-kntt/v/proof-rhombus-diagonals-are-perpendicular-bisectors|Chứng minh: Hình thoi có 2 đường chéo là đường trung trực của nhau","4|x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tinh-chat-duong-phan-giac-cua-tam-giac-toan-lop-8-kntt/v/angle-bisector-theorem-proof|Chứng minh định lý đường phân giác của tam giác","4|x2dce4e75c6d7fcd9:dinh-li-thales-trong-tam-giac-toan-lop-8-kntt/x2dce4e75c6d7fcd9:tinh-chat-duong-phan-giac-cua-tam-giac-toan-lop-8-kntt/v/angle-bisector-theorem-examples|Sử dụng định lý đường phân giác của tam giác","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/testing-solutions-to-equation|Kiểm tra nghiệm của phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/why-we-do-the-same-thing-to-both-sides-simple-equations|Phép biến đổi tương đương trong giải phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/representing-a-relationship-with-a-simple-equation|Biểu diễn trực quan về phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-one-step-equations|Phương trình bậc nhất một ẩn có phép cộng (giải trong 1 bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/adding-and-subtracting-the-same-thing-from-both-sides|Phương trình bậc nhất một ẩn có phép cộng và trừ (giải trong 1 bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/examples-of-one-step-equations-with-fractions-and-decimals|Phương trình có phép cộng & trừ: phân số & số thập phân (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/one-step-equation-intuition|Trực giác về cách giải phương trình một bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/intuition-why-we-divide-both-sides|Chia cả hai vế của một phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-one-step-equations-2|Phép nhân trong phương trình (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/simple-equations|Phép chia trong phương trình (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/one-step-multiplication-and-division-equations-with-fractions|Phương trình có phép nhân & chia: phân số & số thập phân (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/why-we-do-the-same-thing-to-both-sides-two-step-equations|Giới thiệu về phương trình giải trong hai bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/equations-2|Trực giác về cách giải phương trình trong hai bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-1|Ví dụ: giải phương trình trong hai bước","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/two-step-equations-with-decimals-and-fractions|Giải phương trình có số thập phân và phân số (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/two-step-equations|Giải phương trình có số thập phân và phân số (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/mistakes-in-solving-equations|Tìm lỗi sai khi giải phương trình (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/why-we-do-the-same-thing-to-both-sides-multi-step-equations|Phép biến đổi tương đương: phương trình có ẩn ở cả hai vế","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/equations-3|Giới thiệu về các phương trình chứa ẩn ở cả hai vế","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-2|Phương trình chứa ẩn ở cả hai vế: 20-7x=6x-6","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-with-the-distributive-property-2|Phương trình chứa ẩn ở cả hai vế: phân số","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/solving-equations-with-the-distributive-property|Phương trình có dấu ngoặc đơn","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/number-of-solutions-to-linear-equations|Số nghiệm của phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-mot-an-toan-lop-8-kntt/v/equation-special-cases|Ví dụ: Số nghiệm của phương trình","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/constructing-basic-equations-examples|Giải bài toán bằng cách lập phương trình (giải trong một bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/super-yoga-plans-basic-variables-and-equations|Giải bài toán bằng cách lập phương trình: yoga (giải trong một bước) (phần 1)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/super-yoga-plans-solving-one-step-equations|Giải bài toán bằng cách lập phương trình: yoga (giải trong một bước) (phần 2)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/basic-linear-equation-word-problem|Giải bài toán bằng cách lập phương trình: máy vi tính (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/application-problems-with-equation-in-one-variable|Giải bài toán bằng cách lập phương trình: khu vườn (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/linear-equation-word-problem-example|Giải bài toán bằng cách lập phương trình: quả cam (giải trong hai bước)","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/ex-2-age-word-problem|Bài toán tính tuổi của Lan","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/ex-3-age-word-problem|Bài toán tính tuổi của Bảo và Quý","7|x2dce4e75c6d7fcd9:phuong-trinh-bac-nhat-va-ham-so-bac-nhat-toan-lop-8-kntt/x2dce4e75c6d7fcd9:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-8-kntt/v/ex-1-age-word-problem|Bài toán tính tuổi của An và Duy","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/basic-probability|Giới thiệu về cách tính xác suất theo định nghĩa cổ điển","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/simple-probability|Xác suất đơn giản: viên bi màu vàng","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/probability-1-module-examples|Xác suất đơn giản: viên bi không phải màu xanh dương","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:cach-tinh-xac-suat-cua-bien-co-bang-ti-so-toan-lop-8-kntt/v/intuitive-sense-of-probabilities|Trực giác về xác suất","8|x2dce4e75c6d7fcd9:mo-dau-ve-tinh-xac-suat-cua-bien-co-toan-lop-8-kntt/x2dce4e75c6d7fcd9:moi-lien-he-giua-xac-suat-thuc-nghiem-voi-xac-suat-va-ung-dung-toan-lop-8-kntt/v/making-predictions-with-probability|Dự đoán kết quả bằng xác suất","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/the-pythagorean-theorem|Giới thiệu về định lý Py-ta-go","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/pythagorean-theorem|Giới thiệu về định lí Py-ta-go (phần 2)","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/pythagorean-theorem-2|Ví dụ về định lý Py-ta-go","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/30-60-90-triangle-side-ratios-proof|Chứng minh tỉ số giữa các cạnh trong tam giác vuông đặc biệt (phần 1)","9|x2dce4e75c6d7fcd9:tam-giac-dong-dang-toan-lop-8-kntt/x2dce4e75c6d7fcd9:dinh-ly-pythagore-va-ung-dung-toan-lop-8-kntt/v/45-45-90-triangle-side-ratios|Chứng minh tỉ số giữa các cạnh trong tam giác vuông đặc biệt (phần 2)"]},{"grade":9,"title":"Toán lớp 9 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam","units":[{"num":1,"slug":"xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt","title":"Chương 1: Phương trình và hệ hai phương trình bậc nhất hai ẩn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt"},{"num":2,"slug":"xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt","title":"Chương 2: Phương trình và bất phương trình bậc nhất một ẩn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt"},{"num":3,"slug":"xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt","title":"Chương 3: Căn bậc hai và căn bậc ba","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt"},{"num":4,"slug":"xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt","title":"Chương 4: Hệ thức lượng trong tam giác vuông","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt"},{"num":5,"slug":"xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt","title":"Chương 5: Đường tròn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt"},{"num":6,"slug":"xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt","title":"Chương 6: Hàm số y = ax² (a ≠ 0) - Phương trình bậc hai một ẩn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt"},{"num":7,"slug":"xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt","title":"Chương 7: Tần số và tần số tương đối","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt"},{"num":8,"slug":"xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt","title":"Chương 8: Đường tròn ngoại tiếp và đường tròn nội tiếp","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt"},{"num":9,"slug":"xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt","title":"Chương 9: Một số hình khối trong thực tiễn","url":"https://vi.khanacademy.org/math/toan-lop-9-viet-nam/xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt"}],"compactVids":["1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/2-variable-linear-equations-graphs|Giới thiệu về phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/standard-form-for-linear-equations|Giới thiệu về phương trình bậc nhất hai ẩn dạng ax + by = c","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/converting-from-slope-intercept-to-standard-form|Viết phương trình dạng y = ax + b dưới dạng ax + by = c","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/checking-ordered-pair-solutions-to-equations-1|Nghiệm của phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/checking-ordered-pair-solutions-to-equations-2|Ví dụ: nghiệm của phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/graphing-solutions-to-2-variable-linear-equations-1|Tìm nghiệm của phương trình bậc nhất hai ẩn","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/plotting-x-y-relationships|Đường thẳng 5x+2y=20","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-niem-phuong-trinh-va-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/testing-a-solution-for-a-system-of-equations|Kiểm tra nghiệm của hệ phương trình","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/the-substitution-method|Giải hệ phương trình bằng phương pháp thế: 2y=x+7 & x=y-4","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-substitution-2|Giải hệ phương trình bằng phương pháp thế: y=4x-17,5 & y+2x=6,5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/practice-using-substitution-for-systems|Giải hệ phương trình bằng phương pháp thế: -3x-4y=-2 & y=2x-5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-substitution-3|Giải hệ phương trình bằng phương pháp thế: 9x+3y=15 & y-x=5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/substitution-method-2|Giải hệ phương trình bằng phương pháp thế: y=-5x+8 & 10x+2y=-2","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-substitution-1|Giải hệ phương trình bằng phương pháp thế: y=-1/4x+100 & y=-1/4x+120","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/why-we-do-the-same-thing-to-both-sides-basic-systems|Tại sao ta có thể cộng hay trừ từng vế hai phương trình khi giải hệ phương trình?","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/elimination-strategies|Thực hành phương pháp cộng đại số","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/reasoning-system-equations|Thực hành biến đổi hệ phương trình","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-elimination-2|Giải hệ phương trình bằng phương pháp cộng đại số: 3t+4g=6 & -6t+g=6","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-1|Giải hệ phương trình bằng phương pháp cộng đại số: x+2y=6 & 4x-2y=14","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-2|Giải hệ phương trình bằng phương pháp cộng đại số: -3y+4x=11 & y+2x=13","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-3|Giải hệ phương trình bằng phương pháp cộng đại số: 2x-y=14 & -6x+3y=-42","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-elimination-3|Giải hệ phương trình bằng phương pháp cộng đại số: 4x-2y=5 & 2x-y=2,5","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/simple-elimination-practice|Giải hệ phương trình bằng phương pháp cộng đại số: x-4y=-18 & -x+3y=11","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/systems-with-elimination-practice|Giải hệ phương trình bằng phương pháp cộng đại số: 6x-6y=-24 & -5x-5y=-60","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-of-equations-by-multiplication|Biến đổi hệ phương trình và giải hệ phương trình bằng phương pháp cộng đại số","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/identifying-equivalent-systems-of-equations|Ví dụ: hệ phương trình tương đương","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/identifying-non-equivalent-systems-of-equations|Ví dụ: hệ phương trình không tương đương","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/setting-up-system|Giải bài toán bằng cách lập hệ phương trình: cân nặng của thú nuôi","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/setting-up-systems-weight-price|Giải bài toán bằng cách lập hệ phương trình: cân nặng và giá tiền","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/how-many-bags-of-potato-chips-do-people-eat|Giải hệ phương trình bằng phương pháp cộng đại số: khoai tây chiên","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/understanding-systems-of-equations-example|Giải hệ phương trình bằng phương pháp cộng đại số: mua cà phê và bánh","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-by-elimination|Giải hệ phương trình bằng phương pháp cộng đại số: TV & DVD","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/using-a-system-of-equations-to-find-the-price-of-apples-and-oranges|Giải hệ phương trình bằng phương pháp cộng đại số: táo và cam","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/addition-elimination-method-4|Giải hệ phương trình bằng phương pháp cộng đại số: tìm hai số biết tổng và hiệu","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/system-of-equations-distances-word-problem|Giải bài toán bằng cách lập hệ phương trình: đi bộ và đi xe","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/system-with-not-enough-information|Giải bài toán bằng cách lập hệ phương trình: vô số nghiệm","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/systems-word-problem-with-no-solution|Giải bài toán bằng cách lập hệ phương trình: vô nghiệm","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/solving-systems-with-substitution|Giải hệ phương trình bằng phương pháp thế: khoai tây chiên","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/substitution-method-3|Giải hệ phương trình bằng phương pháp thế: đồng xu","1|xe71e73aeedaeaf4a:phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-he-phuong-trinh-bac-nhat-hai-an-toan-lop-9-kntt/v/algebraic-word-problem|Giải hệ phương trình bằng phương pháp thế: đóng kệ","2|xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/v/inequalities|Giải bài toán bằng cách lập bất phương trình (giải trong một bước)","2|xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/v/writing-and-using-inequalities-3|Giải bài toán bằng cách lập bất phương trình: ban nhạc (giải trong hai bước)","2|xe71e73aeedaeaf4a:phuong-trinh-va-bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:bat-phuong-trinh-bac-nhat-mot-an-toan-lop-9-kntt/v/using-inequalities-to-solve-problems|Giải bài toán bằng cách lập bất phương trình","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-hai-va-can-thuc-bac-hai-toan-lop-9-kntt/v/introduction-to-square-roots|Giới thiệu về căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-hai-va-can-thuc-bac-hai-toan-lop-9-kntt/v/finding-square-root-of-decimal|Căn bậc hai của số thập phân","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-hai-va-can-thuc-bac-hai-toan-lop-9-kntt/v/approximating-square-roots-2|Ước lượng giá trị của căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-can-bac-hai-voi-phep-nhan-va-phep-chia-toan-lop-9-kntt/v/simplifying-square-roots-1|Rút gọn căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:khai-can-bac-hai-voi-phep-nhan-va-phep-chia-toan-lop-9-kntt/v/rewriting-square-root-of-fraction|Rút gọn căn bậc hai của phân số","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:bien-doi-don-gian-va-rut-gon-bieu-thuc-chua-can-thuc-bac-hai-toan-lop-9-kntt/v/simplifying-square-root-expressions-no-variables|Rút gọn biểu thức chứa căn bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:bien-doi-don-gian-va-rut-gon-bieu-thuc-chua-can-thuc-bac-hai-toan-lop-9-kntt/v/simplifying-square-root-expressions|Rút gọn biểu thức chứa căn thức bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:bien-doi-don-gian-va-rut-gon-bieu-thuc-chua-can-thuc-bac-hai-toan-lop-9-kntt/v/simplifying-square-roots-comment-response|Rút gọn biểu thức chứa căn thức bậc hai","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-ba-va-can-thuc-bac-ba-toan-lop-9-kntt/v/introduction-to-cube-roots|Giới thiệu về căn bậc ba","3|xe71e73aeedaeaf4a:can-bac-hai-va-can-bac-ba-toan-lop-9-kntt/xe71e73aeedaeaf4a:can-bac-ba-va-can-thuc-bac-ba-toan-lop-9-kntt/v/finding-cube-roots|Ví dụ: Căn bậc ba của một số âm","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:ti-so-luong-giac-cua-goc-nhon-toan-lop-9-kntt/v/basic-trigonometry|Giới thiệu về tỉ số lượng giác","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:ti-so-luong-giac-cua-goc-nhon-toan-lop-9-kntt/v/similarity-to-define-sine-cosine-and-tangent|Tam giác đồng dạng & tỉ số lượng giác","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:ti-so-luong-giac-cua-goc-nhon-toan-lop-9-kntt/v/basic-trigonometry-ii|Tỉ số lượng giác trong tam giác vuông","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/showing-relationship-between-cosine-and-sine-of-complements|Sin & côsin của hai góc phụ nhau","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/sine-and-cosine-of-complements-example|Sử dụng hai góc phụ nhau để giải toán","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/example-trig-to-solve-the-sides-and-angles-of-a-right-triangle|Tìm độ dài một cạnh trong tam giác vuông bằng tỉ số lượng giác","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/how-much-of-a-pyramid-is-submerged|Bài toán về tỉ số lượng giác: hai góc phụ nhau","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/angle-to-aim-to-get-alien|Bài toán về tỉ số lượng giác trong tam giác vuông","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/example-relating-trig-function-to-side-ratios|Bài toán nâng cao về tỉ số lượng giác: tỉ số lượng giác & tỉ số giữa các cạnh","4|xe71e73aeedaeaf4a:he-thuc-luong-trong-tam-giac-vuong-toan-lop-9-kntt/xe71e73aeedaeaf4a:mot-so-he-thuc-giua-canh-goc-trong-tam-giac-vuong-va-ung-dung-toan-lop-9-kntt/v/using-right-triangle-ratios-to-approximate-angle-measure|Dùng tỉ số giữa các cạnh trong tam giác vuông để ước lượng số đo góc","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/intro-arc-measure|Giới thiệu về số đo cung","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/angle-measurement-and-circle-arcs|Số đo góc và số đo cung","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/arc-measure-example-problems|Tính số đo cung","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:cung-va-day-cua-mot-duong-tron-toan-lop-9-kntt/v/arc-measure-with-equations-examples|Tính số đo cung bằng cách lập phương trình","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:do-dai-cua-cung-tron-dien-tich-hinh-quat-tron-va-hinh-vanh-khuyen-toan-lop-9-kntt/v/partial-circle-area-and-arc-length|Diện tích của một phần hình tròn và độ dài cung tròn","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:do-dai-cua-cung-tron-dien-tich-hinh-quat-tron-va-hinh-vanh-khuyen-toan-lop-9-kntt/v/area-of-a-sector-given-a-central-angle|Diện tích hình quạt tròn","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:vi-tri-tuong-doi-cua-duong-thang-va-duong-tron-toan-lop-9-kntt/v/proving-radius-is-perpendicular-to-tangent-line|Chứng minh: bán kính đi qua tiếp điểm vuông góc với tiếp tuyến","5|xe71e73aeedaeaf4a:duong-tron-toan-lop-9-kntt/xe71e73aeedaeaf4a:vi-tri-tuong-doi-cua-duong-thang-va-duong-tron-toan-lop-9-kntt/v/example-with-tangent-and-radius|Bài toán về tiếp tuyến của đường tròn (ví dụ 3)","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/simple-quadratic-equation|Giải phương trình bậc hai bằng phương pháp lấy căn bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/determining-mistakes-in-steps-example|Giải phương trình bậc hai bằng phương pháp lấy căn bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/order-of-steps-exercise-example|Giải phương trình bậc hai bằng phương pháp lấy căn bậc hai: các bước giải","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/using-the-quadratic-formula|Công thức nghiệm của phương trình bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/proof-of-quadratic-formula|Chứng minh công thức nghiệm của phương trình bậc hai","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/quadratic-formula-3|Công thức nghiệm của phương trình bậc hai: tìm số nghiệm","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/quadratic-formula-2|Ví dụ: công thức nghiệm của phương trình bậc hai (ví dụ 2)","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/v/applying-the-quadratic-formula|Ví dụ: công thức nghiệm của phương trình bậc hai (các hệ số âm)","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:dinh-li-viete-va-ung-dung-toan-lop-9-kntt/v/example-1-solving-a-quadratic-equation-by-factoring|Giải phương trình bậc hai bằng cách phân tích đa thức thành nhân tử","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:dinh-li-viete-va-ung-dung-toan-lop-9-kntt/v/solving-quadratics-by-dividing-and-factoring|Giải phương trình bậc hai bằng cách phân tích đa thức thành nhân tử: hệ số cao nhất khác 1","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-9-kntt/v/application-problem-with-quadratic-formula|Giải bài toán bằng cách lập phương trình bậc hai: quả bóng","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-9-kntt/v/example-4-solving-a-quadratic-equation-by-factoring|Giải bài toán bằng cách lập phương trình bậc hai: tam giác","6|xe71e73aeedaeaf4a:ham-so-y-ax2-a-0-phuong-trinh-bac-hai-mot-an-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-bai-toan-bang-cach-lap-phuong-trinh-toan-lop-9-kntt/v/example-3-solving-a-quadratic-equation-by-factoring|Giải bài toán bằng cách lập phương trình bậc hai: kích thước hộp","7|xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt/xe71e73aeedaeaf4a:bang-tan-so-va-bieu-do-tan-so-toan-lop-9-kntt/v/frequency-tables-and-dot-plots|Bảng phân bố tần số & biểu đồ chấm","7|xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt/xe71e73aeedaeaf4a:bang-tan-so-va-bieu-do-tan-so-toan-lop-9-kntt/v/interpreting-histograms|Bài tập: Giải quyết vấn đề đơn giản từ số liệu của biểu đồ tần số ghép nhóm","7|xe71e73aeedaeaf4a:tan-so-va-tan-so-tuong-doi-toan-lop-9-kntt/xe71e73aeedaeaf4a:bang-tan-so-va-bieu-do-tan-so-toan-lop-9-kntt/v/histograms-intro|Lập biểu đồ tần số ghép nhóm","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/inscribed-and-central-angles|Chứng minh về góc nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/inscribed-angles-exercise-example|Góc nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/finding-inscribed-angle-measure|Tìm số đo góc nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/tangents-of-circles-exercise-examples|Bài toán về tiếp tuyến của đường tròn (ví dụ 1)","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:goc-noi-tiep-toan-lop-9-kntt/v/measure-of-circumscribed-angle|Bài toán về tiếp tuyến của đường tròn (ví dụ 2)","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-cua-mot-tam-giac-toan-lop-9-kntt/v/hypotenuse-of-right-triangle-inscribed-in-circle|Các hình nội tiếp đường tròn: tìm đường kính","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-cua-mot-tam-giac-toan-lop-9-kntt/v/solving-for-unknown-angle|Các hình nội tiếp đường tròn: tìm số đo góc","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:tu-giac-noi-tiep-toan-lop-9-kntt/v/proving-the-opposite-angles-of-inscribed-quadrilateral-are-supplementary|Chứng minh định lý về tứ giác nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:tu-giac-noi-tiep-toan-lop-9-kntt/v/example-showing-supplementary-oppositie-angles-in-inscribed-quadrilateral|Giải bài toán về tứ giác nội tiếp","8|xe71e73aeedaeaf4a:duong-tron-ngoai-tiep-va-duong-tron-noi-tiep-toan-lop-9-kntt/xe71e73aeedaeaf4a:giai-quyet-duoc-mot-so-van-de-thuc-tien-gan-voi-duong-tron-toan-lop-9/v/finding-central-angle-measure-given-arc-length|Tìm số đo cung khi biết độ dài cung","9|xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt/xe71e73aeedaeaf4a:hinh-tru-va-hinh-non-toan-lop-9-kntt/v/cylinder-volume-and-surface-area|Thể tích và diện tích toàn phần của hình trụ","9|xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt/xe71e73aeedaeaf4a:hinh-tru-va-hinh-non-toan-lop-9-kntt/v/volume-cone-example|Thể tích của hình nón","9|xe71e73aeedaeaf4a:mot-so-hinh-khoi-trong-thuc-tien-toan-lop-9-kntt/xe71e73aeedaeaf4a:hinh-cau-toan-lop-9-kntt/v/volume-of-a-sphere|Thể tích của hình cầu"]},{"grade":10,"title":"Toán lớp 10 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam","units":[{"num":1,"slug":"xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt","title":"Chương 1: Mệnh đề và tập hợp","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt"},{"num":2,"slug":"xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt","title":"Chương 2: Bất phương trình và hệ bất phương trình bậc nhất hai ẩn","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt"},{"num":3,"slug":"xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt","title":"Chương 3: Hệ thức lượng trong tam giác","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt"},{"num":4,"slug":"xcb21687ae903a43d:vecto-toan-lop-10-kntt","title":"Chương 4: Vectơ","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:vecto-toan-lop-10-kntt"},{"num":5,"slug":"xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt","title":"Chương 5: Các số đặc trưng của mẫu số liệu không ghép nhóm","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt"},{"num":6,"slug":"xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt","title":"Chương 6: Hàm số, đồ thị và ứng dụng","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt"},{"num":7,"slug":"xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt","title":"Chương 7: Phương pháp tọa độ trong mặt phẳng","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt"},{"num":8,"slug":"xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt","title":"Chương 8: Đại số tổ hợp","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt"},{"num":9,"slug":"xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt","title":"Chương 9: Tính xác suất theo định nghĩa cổ điển","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt"},{"num":10,"slug":"xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt","title":"Chương 10: Chuyên đề 2: Phương pháp quy nạp toán học. Nhị thức Newton","url":"https://vi.khanacademy.org/math/toan-lop-10-vietnam/xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt"}],"compactVids":["1|xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/subset-strict-subset-and-superset|Tập hợp con","1|xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/intersection-and-union-of-sets|Giao và hợp của hai tập hợp","1|xcb21687ae903a43d:menh-de-va-tap-hop-toan-lop-10-kntt/xcb21687ae903a43d:tap-hop-va-cac-phep-toan-tren-tap-hop-toan-lop-10-kntt/v/relative-complement-or-difference-between-sets|Hiệu của hai tập hợp","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constructing-two-variable-linear-inequality-word-problem|Viết bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-inequalities|Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-linear-inequalities-in-two-variables-example-2|Biểu diễn miền nghiệm của bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constraining-solutions-to-two-variable-linear-inequalities|Tìm nghiệm của bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/solving-two-variable-linear-inequality-word-problem|Bài toán thực tiễn: Giải bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/analyzing-two-variable-linear-inequality|Bài toán thực tiễn về bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/interpreting-visual-linear-inequality-word-problem|Bài toán thực tiễn: Giải bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/creating-system-of-inequalities-word-problem|Viết hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/testing-solutions-for-a-system-of-inequalities|Kiểm tra nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/interpreting-system-of-inequalities-in-context|Giải bài toán liên quan đến hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphical-system-of-inequalities|Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graphing-systems-of-inequalities-2|Biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/u06-l3-t1-we3-graphing-systems-of-inequalities|Bài toán thực tiễn biểu diễn miền nghiệm của hệ bất phương trình bậc nhất hai ẩn","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/constraining-solutions-of-systems-of-inequalities|Giải hệ bất phương trình bậc nhất hai ẩn dựa vào đồ thị","2|xcb21687ae903a43d:bat-phuong-trinh-va-he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/xcb21687ae903a43d:he-bat-phuong-trinh-bac-nhat-hai-an-toan-lop-10-kntt/v/graph-of-system-of-inequalities-word-problem|Bài toán thực tiễn: Giải hệ bất phương trình bậc nhất hai ẩn","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:gia-tri-luong-giac-cua-mot-goc-tu-0-den-180-do-toan-lop-10-kntt/v/basic-trigonometry-ii|Tỉ số lượng giác trong tam giác vuông","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines|Chứng minh Định lý Côsin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/proof-law-of-sines|Chứng minh Định lý Sin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/heron-s-formula|Công thức Heron","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/part-1-of-proof-of-heron-s-formula|Chứng minh Công thức Heron (phần 1)","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/part-2-of-the-proof-of-heron-s-formula|Chứng minh Công thức Heron (phần 2)","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/inradius-perimeter-and-area|Mối liên hệ giữa bán kính đường tròn nội tiếp, chu vi và diện tích tam giác","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/area-circumradius-formula-proof|Chứng minh công thức tính diện tích tam giác","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-example|Tính độ dài cạnh tam giác bằng Định lý Côsin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-sines|Tính độ dài cạnh tam giác bằng Định lý Sin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-sines-example|Tìm số đo góc của tam giác bằng Định lý Sin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-missing-angle|Bài toán thực tế tìm số đo góc bằng địnhh lý côsin","3|xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-toan-lop-10-kntt/xcb21687ae903a43d:he-thuc-luong-trong-tam-giac-chuong-toan-lop-10-kntt/v/law-of-cosines-word-problem|Bài toán thực tiễn về Định lý côsin: ngôi sao","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/vector-representations-example|Ví dụ nhận biết vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/equivalent-vectors-examples|Vectơ bằng nhau","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/representing-quantities-with-vectors|Biểu diễn lực bằng vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:cac-khai-niem-mo-dau-toan-lop-10-kntt/v/interpreting-statements-about-vectors|Giải thích các mệnh đề về vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/parallelogram-rule-for-vector-addition|Quy tắc hình bình hành trong phép cộng vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/mag-vec-sums|Độ dài của tổng hai vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/subtracting-vectors-with-parallelogram-rule|Quy tắc hình bình hành trong phép trừ vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/subtracting-vectors-exercise-example|Biểu diễn phép trừ hai vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tong-va-hieu-cua-hai-vecto-toan-lop-10-kntt/v/visually-adding-and-subtracting-vectors|Biểu diễn phép cộng và trừ vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tich-cua-mot-vecto-voi-mot-so-toan-lop-10-kntt/v/vector-component-in-direction|Bài toán thực tiễn về vectơ: đẩy một chiếc hộp","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/vector-introduction-linear-algebra|Giới thiệu tọa độ của vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/introduction-to-vector-components|Giới thiệu tọa độ của vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-finding-components-of-a-vector|Xác định tọa độ của vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-comparing-x-components-of-vectors|So sánh tọa độ của các vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/intro-unit-vector-notation|Biểu diễn vectơ qua các vectơ đơn vị","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/unit-vector-intro|Tìm vectơ đơn vị của một vectơ cho trước","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/example-calcuating-magnitude-of-vector-from-graph|Xác định độ dài của vectơ từ đồ thị","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/finding-vector-magnitude-from-components|Xác định độ dài của vectơ từ tọa độ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/vector-magnitude-from-initial-and-terminal-points|Tính độ dài của vectơ khi biết tọa độ điểm đầu và điểm cuối","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/adding-and-subtracting-vectors|Biểu thức tọa độ của các phép toán vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/adding-vectors|Biểu diễn phép cộng vectơ trên mặt phẳng tọa độ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/mag-dir-vec-sums|Phép cộng vectơ khi biết độ dài và hướng (phần 1)","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/understanding-multiplying-vectors-by-scalars|Tích của một vectơ với một số","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/scaling-unit-vector|Tích của vectơ với một số","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/combined-vector-operations-example|Biểu thức tọa độ của các phép toán vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/examples-from-understanding-scalar-multiplication-exercise|So sánh độ dài giữa hai vectơ có các tọa độ cùng tỉ lệ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:vecto-trong-mat-phang-toa-do-toan-lop-10-kntt/v/multiplying-vector-by-scalar|Phép nhân một vectơ với một số","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/v/defining-the-angle-between-vectors|Định nghĩa góc giữa hai vectơ","4|xcb21687ae903a43d:vecto-toan-lop-10-kntt/xcb21687ae903a43d:tich-vo-huong-cua-hai-vecto-toan-lop-10-kntt/v/the-dot-product|Tích vô hướng của hai vectơ","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:so-gan-dung-va-sai-so-toan-lop-10-kntt/v/reporting-measurements|Số gần đúng và sai số","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/statistics-intro-mean-median-and-mode|Giới thiệu về thống kê: số trung bình, trung vị, mốt","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/mean-median-and-mode|Ví dụ về số trung bình, trung vị và mốt","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/using-mean-to-find-missing-value|Tìm giá trị còn thiếu trong mẫu số liệu khi biết số trung bình cộng","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/median-histogram|Xác định khoảng chứa trung vị của mẫu số liệu dựa vào biểu đồ tần số ghép nhóm","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/comparing-means-and-medians|Số trung bình và trung vị của các mẫu số liệu khác nhau","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/comparing-distribution-means|So sánh số trung bình của hai mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/impact-on-median-and-mean-when-removing-lowest-value-example|Loại bỏ giá trị ngoại lệ trong mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-xu-the-trung-tam-toan-lop-10-kntt/v/impact-on-median-and-mean-when-increasing-highest-value|Tăng giá trị ngoại lệ trong mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/range-variance-and-standard-deviation-as-measures-of-dispersion|Các số đặc trưng đo mức độ phân tán của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/median-and-range-puzzle|Bài toán thực tiễn về trung vị và khoảng biến thiên","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/calculating-interquartile-range-iqr|Khoảng tứ phân vị","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/variance-of-a-population|Phương sai của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/sample-variance|Phương sai của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/population-standard-deviation|Độ lệch chuẩn của mẫu số liệu","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/visual-standard-deviation|So sánh độ lệch chuẩn của các mẫu số liệu biểu diễn bằng biểu đồ chấm","5|xcb21687ae903a43d:cac-so-dac-trung-cua-mau-so-lieu-khong-ghep-nhom-toan-lop-10-kntt/xcb21687ae903a43d:cac-so-dac-trung-do-do-phan-tan-toan-lop-10-kntt/v/mean-and-standard-deviation-versus-median-and-iqr|Số trung bình và độ lệch chuẩn với trung vị và khoảng tứ phân vị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/what-is-a-function|Hàm số là gì?","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-1|Nhận diện hàm số từ mô tả bằng từ","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-5|Bài toán về nhận diện hàm số từ mô tả bằng từ","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/graphical-relations-and-functions|Nhận diện hàm số qua đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/recognizing-functions-example-2|Một đường thẳng song song với trục tung có phải là đồ thị của một hàm số không?","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-function-intro|Tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/determine-values-domain|Xác định giá trị thuộc tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/find-domain-function|Ví dụ về tìm tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/range-of-a-function|Tập giá trị của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-1|Ví dụ: Tìm tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-3|Bài toán thực tiễn: Tìm tập xác định của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-of-a-modeling-function-example-2|Ví dụ: Tìm tập xác định của hàm số (số nguyên dương)","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/domain-and-range-from-graphs|Ví dụ: Tìm tập xác định của hàm số thông qua đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/understanding-function-notation-example-2|Bài tập: Tính giá trị của hàm số bằng đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/evaluating-a-function-expression|Ví dụ: Tính giá trị của hàm số từ đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/finding-input-given-function-output-formula|Ví dụ: Xác định giá trị biến số tương ứng với giá trị hàm số (dạng công thức)","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/matching-function-input-to-output-with-graph|Xác định giá trị biến số tương ứng với giá trị hàm số từ đồ thị","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/different-inputs-giving-same-value-for-function|Ví dụ: Giải bài toán liên quan đến đồ thị hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/increasing-decreasing-positive-and-negative-intervals|Sự biến thiên và dấu của hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/understanding-function-notation-example-3|Ví dụ về hàm số","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/interpreting-function-notation-example-1|Bài toán về hàm số: ngân hàng","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-toan-lop-10-kntt/v/interpreting-function-notation-example-2|Bài toán về hàm số: bãi biển","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/graphing-a-parabola-using-roots-and-vertex|Vẽ đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/parabolas-intro|Giới thiệu về đường parabol","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/finding-features-of-quadratic-functions|Tính chất của hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/rewriting-a-quadratic-function-to-find-roots-and-vertex|Tìm đỉnh và giao điểm của đồ thị hàm số với trục hoành","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/quadratic-functions-2|Xác định đỉnh và trục đối xứng của đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/ex3-completing-the-square|Xác định đỉnh của đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/interpret-parabola-context|Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/interpret-a-quadratic-graph|Ví dụ 2: Giải bài toán bằng cách ứng dụng đồ thị hàm số bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:ham-so-bac-hai-toan-lop-10-kntt/v/application-problem-with-quadratic-formula|Giải bài toán bằng cách lập phương trình bậc hai: quả bóng","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-example|Giải bất phương trình bậc hai một ẩn","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-example-2|Giải bất phương trình bậc hai một ẩn (ví dụ 2)","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequalities-visual-explanation|Một số phương pháp giải bất phương trình bậc hai một ẩn","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:dau-cua-tam-thuc-bac-hai-toan-lop-10-kntt/v/quadratic-inequality-word-problem|Bài toán thực tiễn: Giải bất phương trình bậc hai một ẩn","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-square-root-equations-w-no-solution|Giải phương trình quy về phương trình bậc hai: trường hợp vô nghiệm","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/extraneous-solutions-to-radical-equations|Giải phương trình quy về phương trình bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/extraneous-solutions-of-radical-equations|Giải phương trình quy về phương trình bậc hai","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-radical-equations|Giải phương trình quy về phương trình bậc hai: một nghiệm","6|xcb21687ae903a43d:ham-so-do-thi-va-ung-dung-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-quy-ve-phuong-trinh-bac-hai-toan-lop-10-kntt/v/solving-square-root-equations-w-two-solutions|Giải phương trình quy về phương trình bậc hai: hai nghiệm phân biệt","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/v/plotting-x-y-relationships|Đường thẳng 5x+2y=20","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:phuong-trinh-duong-thang-toan-lop-10-kntt/v/converting-from-slope-intercept-to-standard-form|Viết phương trình dạng y = ax + b dưới dạng ax + by = c","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:vi-tri-tuong-doi-giua-hai-duong-thang-goc-va-khoang-cach-toan-lop-10-kntt/v/distance-between-a-point-and-a-line|Khoảng cách từ một điểm đến một đường thẳng","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/writing-standard-equation-of-circle|Viết phương trình chính tắc của đường tròn","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/center-and-radius-of-circle-from-graph|Tìm tâm và bán kính đường tròn khi biết hình biểu diễn","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/radius-and-center-for-a-circle-equation-in-standard-form|Tìm tâm và bán kính của đường tròn khi biết phương trình chính tắc","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/completing-the-square-to-write-equation-in-standard-form-of-a-circle|Tìm tâm và bán kính của đường tròn khi biết phương trình tổng quát","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/graphing-circles-from-features|Vẽ đường tròn từ các dữ kiện cho sẵn","7|xcb21687ae903a43d:phuong-phap-toa-do-trong-mat-phang-toan-lop-10-kntt/xcb21687ae903a43d:duong-tron-trong-mat-phang-toa-do-toan-lop-10-kntt/v/graphing-a-circle-from-standard-equation|Vẽ đường tròn khi biết phương trình chính tắc","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutation-formula|Công thức hoán vị và chỉnh hợp","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/zero-factorial-or-0|0!","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/factorial-and-counting-seat-arrangements|Bài toán thực tiễn về giai thừa: sắp xếp chỗ ngồi","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/possible-three-letter-words|Bài toán thực tiễn về chỉnh hợp: chọn từ","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-1|Bài toán thực tiễn về chỉnh hợp: màu sắc","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-2|Bài toán thực tiễn về chỉnh hợp: bầu cử","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/introduction-to-combinations|Giới thiệu về tổ hợp","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/combination-formula|Công thức tính tổ hợp","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/handshaking-combinations|Bài toán thực tiễn về tổ hợp: bắt tay","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:hoan-vi-chinh-hop-va-to-hop-toan-lop-10-kntt/v/permutations-and-combinations-3|Bài toán thực tiễn về tổ hợp: Số cách sắp xếp 9 lá bài","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/v/binomial-theorem|Giới thiệu về nhị thức Newton","8|xcb21687ae903a43d:dai-so-to-hop-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-toan-lop-10-kntt/v/coefficient-in-binomial-expansion|Xác định hệ số của hạng tử trong khai triển nhị thức","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/v/compound-sample-spaces|Không gian mẫu của công việc được thực hiện với hai hành động trở lên","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:bien-co-va-dinh-nghia-co-dien-cua-xac-suat-lop-10/v/counting-pot-and-flower-scenarios|Bài toán thực tiễn về quy tắc đếm: chậu hoa","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/events-and-outcomes-2|Bài toán tính xác suất khi tung xúc xắc","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/events-and-outcomes-3|Tính xác suất bằng quy tắc đếm","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-from-compound-sample-space|Xác suất biến cố bao gồm hai hành động trở lên","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/tree-diagram-to-count-outcomes|Đếm số kết quả có thể xảy ra bằng sơ đồ cây","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-using-combinations|Tính xác suất bằng cách sử dụng công thức tính tổ hợp","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-permutations-combinations-taste-testing|Bài toán thực tiễn về tính xác suất bằng tổ hợp: dầu ô liu","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-combinations-choosing-groups|Bài toán thực tiễn tính xác suất bằng tổ hợp: hội nghị","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-combinations-example-choosing-cards|Bài toán thực tiễn tính xác suất bằng tổ hợp: chọn lá bài","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-of-dependent-events|Bài toán thực tiễn tính xác suất bằng chỉnh hợp: bầu cử","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/probability-of-dependent-events-2|Bài toán thực tiễn tính xác suất bằng tổ hợp: chia lá bài","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/exactly-three-heads-in-five-flips|Bài toán thực tiễn về tính xác suất: tung đồng xu 5 lần","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/generalizing-with-binomial-coefficients-bit-advanced|Khái quát công thức tính xác suất bằng tổ hợp: tung đồng xu","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/permutations-and-combinations-4|Bài toán thực tiễn tính xác suất bằng tổ hợp: xổ số","9|xcb21687ae903a43d:tinh-xac-suat-theo-dinh-nghia-co-dien-toan-lop-10-kntt/xcb21687ae903a43d:thuc-hanh-tinh-xac-suat-theo-dinh-nghia-co-dien-lop-10/v/mega-millions-jackpot-probability|Bài toán thực tế: Tính xác suất trúng xổ số mega","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:phuong-phap-quy-nap-toan-hoc-toan-lop-10-kntt/v/proof-by-induction|Chứng minh công thức tính tổng n số hạng đầu tiên của cấp số cộng bằng phương pháp quy nạp","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:phuong-phap-quy-nap-toan-hoc-toan-lop-10-kntt/v/alternate-proof-to-induction-for-integer-sum|Chứng minh công thức tính n số hạng đầu tiên của cấp số cộng","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/v/pascals-triangle-binomial-theorem|Tam giác Pascal và khai triển nhị thức","10|xcb21687ae903a43d:chuyen-de-2-phuong-phap-quy-nap-toan-hoc-nhi-thuc-newton-toan-lop-10-kntt/xcb21687ae903a43d:nhi-thuc-newton-chuyen-de-toan-lop-10-kntt/v/binomial-theorem-intuition|Tam giác Pascal & Tổ hợp"]},{"grade":11,"title":"Toán lớp 11 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam","units":[{"num":1,"slug":"xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt","title":"Chương 1: Hàm số lượng giác và phương trình lượng giác","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt"},{"num":2,"slug":"xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt","title":"Chương 2: Dãy số, cấp số cộng và cấp số nhân","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt"},{"num":3,"slug":"xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt","title":"Chương 3: Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:cac-so-dac-trung-do-xu-the-trung-tam-cua-mau-so-lieu-ghep-nhom-toan-lop-11-kntt"},{"num":4,"slug":"xe94abefcd88472f9:quan-he-song-song-trong-khong-gian-toan-lop-11-kntt","title":"Chương 4: Quan hệ song song trong không gian","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:quan-he-song-song-trong-khong-gian-toan-lop-11-kntt"},{"num":5,"slug":"xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt","title":"Chương 5: Giới hạn. Hàm số liên tục","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt"},{"num":6,"slug":"xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt","title":"Chương 6: Hàm số mũ và hàm số lôgarit","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt"},{"num":7,"slug":"xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt","title":"Chương 7: Quan hệ vuông góc trong không gian","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt"},{"num":8,"slug":"xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt","title":"Chương 8: Các quy tắc tính xác suất","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt"},{"num":9,"slug":"xe94abefcd88472f9:dao-ham-toan-lop-11-kntt","title":"Chương 9: Đạo hàm","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:dao-ham-toan-lop-11-kntt"},{"num":10,"slug":"xe94abefcd88472f9:chuyen-de-1-phep-bien-hinh-trong-mat-phang-toan-lop-11-kntt","title":"Chương 10: Chuyên đề 1: Phép biến hình trong mặt phẳng","url":"https://vi.khanacademy.org/math/toan-lop-11-viet-nam/xe94abefcd88472f9:chuyen-de-1-phep-bien-hinh-trong-mat-phang-toan-lop-11-kntt"}],"compactVids":["1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/introduction-to-radians|Giới thiệu về rađian","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/radian-and-degree-conversion-practice|Rađian và độ","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/we-converting-radians-to-degrees|Đổi đơn vị rađian sang độ","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/we-converting-degrees-to-radians|Đổi đơn vị độ sang rađian","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/unit-circle-definition-of-trig-functions-1|Đường tròn đơn vị","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/cosine-sine-and-tangent-of-6-and-3|Cos, sin và tan góc π/6 và π/3","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/solving-triangle-unit-circle|Giá trị lượng giác của góc π/4","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/trigonometry-unit-circle-symmetry|Giá trị lượng giác sin và cos của các góc có liên quan đặc biệt","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/tan-symmetries-unit-circle|Giá trị lượng giác tan của các góc có liên quan đặc biệt","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:gia-tri-luong-giac-cua-goc-toan-lop-11-kntt/v/trig-angle-rotations|Giá trị lượng giác của hai góc hơn kém nhau π/2","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/trigonometry-identity-review-fun|Các phép biến đổi lượng giác","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/iit-jee-trigonometry-problem-1|Bài toán thực tiễn về giá trị lượng giác","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/cosine-angle-addition-2|Bài toán thực tiễn về lượng giác: côsin của tổng hai góc","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-luong-giac-toan-lop-11-kntt/v/trigonometric-system-example|Bài toán thực tiễn về giá trị lượng giác: hệ phương trình","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/we-graph-domain-and-range-of-sine-function|Đồ thị hàm số y=sinx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/tangent-graph|Đồ thị hàm số y=tanx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/we-graphs-of-sine-and-cosine-functions|Giao điểm của đồ thị hàm số y=sinx và y=cosx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-luong-giac-toan-lop-11-kntt/v/tan-periodicity|Tính tuần hoàn của hàm số y=tanx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/sine-solutions|Giải phương trình có dạng sinx=d","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/we-graph-of-cosine-function|Tìm số đo góc θ khi biết cosθ và đồ thị","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/sine-equation-algebraic-solution-set|Tập nghiệm của phương trình sinx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/cosine-equation-algebraic-solution-set|Tập nghiệm của phương trình cosx","1|xe94abefcd88472f9:ham-so-luong-giac-va-phuong-trinh-luong-giac-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-luong-giac-toan-lop-11-kntt/v/cosine-equation-solution-set-in-an-interval|Tìm nghiệm của phương trình cos trong một đoạn","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:day-so-toan-lop-11-kntt/v/explicit-and-recursive-definitions-of-sequences|Giới thiệu về dãy số","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/arithmetic-sequences|Giới thiệu về cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/explicit-formulas-for-arithmetic-sequences|Tìm công thức số hạng tổng quát của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/recursive-formula-for-arithmetic-sequence|Viết hệ thức truy hồi của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/recursive-formulas-for-arithmetic-sequences|Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số cộng và ngược lại","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/extending-arithmetic-sequences|Tìm số hạng trong cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/using-arithmetic-sequences-formulas|Tìm số hạng trong cấp số cộng bằng công thức","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/finding-the-100th-term-in-a-sequence|Bài toán thực tiễn về cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/using-recursive-formula-for-arithmetic-sequence|Bài toán thực tiễn: Tìm số hạng của cấp số cộng bằng hệ thức truy hồi","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/sigma-notation-sum|Ký hiệu tổng xích ma","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/sum-of-arithmetic-sequence-arithmetic-series|Giới thiệu về tổng n số hạng đầu tiên của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/formula-for-arithmetic-series|Công thức tính n số hạng đầu tiên của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/evaluating-arithmetic-sum-example|Bài toán luyện tập tính n số hạng đầu tiên của cấp số cộng","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/evaluating-finite-arithmetic-series|Tính tổng n số hạng đầu tiên của cấp số cộng (cho bằng kí hiệu xích ma)","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-cong-toan-lop-11-kntt/v/finding-sum-from-recursive-definition-of-sequence|Bài toán luyện tập tính tổng n số hạng đầu tiên của cấp số cộng (cho bằng hệ thức truy hồi)","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-sequence|Ôn tập về cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/explicit-and-recursive-formulas-for-geometric-sequences|Công thức tổng quát và hệ thức truy hồi của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/converting-an-explicit-function-to-a-recursive-function|Tìm công thức truy hồi dựa vào công thức số hạng tổng quát của cấp số nhân và ngược lại","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/extending-geometric-sequences|Tìm số hạng trong cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/using-explicit-formulas-of-geometric-sequences|Tìm số hạng của cấp số nhân khi biết công thức số hạng tổng quát","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/using-recursive-formulas-of-geometric-sequences|Tìm số hạng của cấp số nhân được cho bằng hệ thưc truy hồi","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-introduction|Viết tổng n số hạng đầu tiên của cấp số nhân bằng ký hiệu xích-ma","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/series-as-sum-of-sequence|Giới thiệu tổng n số hạng đầu tiên của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/deriving-formula-for-sum-of-finite-geometric-series|Công thức tính tổng n số hạng đầu tiên của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/example-finding-sum-of-finite-geometric-series|Tính tổng n số hạng đầu tiên của cấp số nhân cho bằng ký hiệu xích ma","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/three-examples-of-evaluating-finite-geometric-series|Ví dụ tổng n số hạng đầu tiên của cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-sequences-introduction|Giới thiệu về cấp số nhân","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geo-series-word-problem-swing|Bài toán tính tổng n số hạng đầu tiên của cấp số nhân: xích đu","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geo-series-word-problem-hike|Bài toán thực tiễn về tổng n số hạng đầu của cấp số nhân: đi bộ","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-word-problem|Bài toán thực tiễn về tổng các số hạng của cấp số nhân hữu hạn: mạng xã hội","2|xe94abefcd88472f9:day-so-cap-so-cong-va-cap-so-nhan-toan-lop-11-kntt/xe94abefcd88472f9:cap-so-nhan-toan-lop-11-kntt/v/geometric-series-sum-to-figure-out-mortgage-payments|Bài toán thực tiễn về tổng các số hạng của cấp số nhân: vay thế chấp","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/v/repeating-decimal-geometric-series|Bài toán tính tổng của cấp số nhân lùi vô hạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-day-so-toan-lop-11-kntt/v/bouncing-ball-distance|Bài toán thực tiễn về tổng cấp số nhân lùi vô hạn: bóng nảy","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-limits-hd|Giới hạn của hàm số","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-properties|Các phép toán trên giới hạn hữu hạn của hàm số","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-by-substitution|Tìm giới hạn hữu hạn của hàm số tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-from-graphs|Ước lượng giới hạn hàm số khi biết đồ thị","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/one-sided-limits-from-graphs|Tính giới hạn một bên của hàm số từ đồ thị","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/one-sided-limits-from-graphs-asymptote|Tính giới hạn một bên của hàm số từ đồ thị (ví dụ 2)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-of-combined-functions-piecewise|Tính tổng giới hạn của các hàm số được cho bởi nhiều công thức","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-of-piecewise-functions|Tính giới hạn của hàm số xác định theo từng khoảng","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-at-a-point-of-discontinuity|Giới hạn của hàm số xác định theo từng khoảng: giá trị tuyệt đối","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-of-piecewise-function-that-is-defined|Bài tập: tính giới hạn của hàm số cho bởi nhiều công thức","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/connecting-limits-and-graphical-behavior|Mối liên hệ giữa đồ thị hàm số và giới hạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-limits-at-infinity|Giới thiệu về giới hạn hữu hạn của hàm số tại vô cực","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/functions-with-same-limit-at-inifinity|Những hàm số có cùng giới hạn hữu hạn tại vô cực","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-at-positive-and-negative-infinity|Giới hạn hữu hạn của hàm số tại vô cực (phần 1)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/more-limits-at-infinity|Giới hạn hữu hạn của hàm số tại vô cực (Phần 2)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-with-two-horizontal-asymptotes|Giới hạn hữu hạn tại vô cực của hàm số chứa căn thức (bậc lẻ)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-at-infinity-of-rational-expression-with-radical-even|Giới hạn hữu hạn tại vô cực của hàm số chứa căn thức (bậc chẵn)","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/introduction-to-infinite-limits|Giới thiệu về giới hạn vô cực của hàm số tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits-algebraic-1|Phân tích giới hạn vô cực của hàm số tại một điểm: hàm số hữu tỉ","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits-algebraic-2|Giới hạn vô cực của hàm số tại một điểm: biểu thức hỗn hợp","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/unbounded-limits|Giới hạn vô cực của hàm số tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/flow-chart-of-limit-strategies|Các phương pháp tìm giới hạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limit-example-1|Tìm giới hạn bằng phương pháp phân tích đa thức thành nhân tử","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:gioi-han-cua-ham-so-toan-lop-11-kntt/v/limits-by-rationalizing|Tính giới hạn của hàm số chứa căn thức","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/limits-to-define-continuity|Giới thiệu về hàm số liên tục","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-at-a-point|Hàm số liên tục tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/functions-continuous-on-specific-numbers|Hàm số liên tục tại một điểm","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-at-a-point-graphically|Bài tập xác định tính liên tục của hàm số tại một điểm dựa vào đồ thị","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/continuity-over-an-interval|Hàm số liên tục trên một khoảng/đoạn","5|xe94abefcd88472f9:gioi-han-ham-so-lien-tuc-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-lien-tuc-toan-lop-11-kntt/v/functions-continuous-on-all-numbers|Hàm số liên tục trên tập số thực","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/negative-exponent-intuition|Giải thích công thức lũy thừa với số mũ âm","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/basic-fractional-exponents|Giới thiệu về lũy thừa với số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/multiplying-and-dividing-powers-with-integer-exponents|Nhân và chia lũy thừa (số mũ nguyên)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/powers-of-products-and-quotients-integer-exponents|Luỹ thừa của tích & thương (số mũ nguyên)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/fractional-exponents-with-numerators-other-than-1|Tính biểu thức lũy thừa với số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/negative-fractional-exponent-examples|Tính biểu thức chứa số mũ hữu tỉ âm","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/simplifying-with-exponent-properties|Tính lũy thừa với số mũ hữu tỉ và số nguyên","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/subtracting-and-simplifying-radicals|Rút gọn biểu thức lũy thừa có chứa dấu căn","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/simplifying-rational-exponent-expressions-advanced|Rút gọn biểu thức có chứa số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:luy-thua-voi-so-mu-thuc-toan-lop-11-kntt/v/rewriting-roots-as-rational-exponents|Biến đổi lũy thừa với số mũ hữu tỉ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/logarithms|Giới thiệu về lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/exponential-to-logarithmic-form|Mối quan hệ giữa lũy thừa và lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/introduction-to-logarithm-properties|Giới thiệu tính chất của phép tính lôgarit (phần 1)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/proof-log-a-log-b-log-ab|Chứng minh quy tắc cộng lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/fancier-logarithm-expressions|Tính lôgarit (nâng cao)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/rewriting-logarithmic-expressions-change-of-base|Sử dụng quy tắc đổi cơ số của lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/sum-of-logarithms-with-same-base|Sử dụng quy tắc tính tổng lôgarit có cùng cơ số","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/using-multiple-logarithm-properties-to-simplify|Rút gọn biểu thức bằng các tính chất của lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/logarithm-of-a-power|Sử dụng quy tắc tính lôgarit của lũy thừa","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/change-of-base-formula|Tính biểu thức lôgarit bằng tính chất đổi cơ số","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:logarit-toan-lop-11-kntt/v/e-through-compound-interest|Số 𝑒 và bài toán lãi kép","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-growth-functions|Giới thiệu về hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/initial-value-and-common-ratio-of-exponential-functions|Giá trị ban đầu & cơ số trong hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/interpreting-exponential-expression-word-problem|Bài toán thực tiễn về biểu thức hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-vs-linear-growth|Phân biệt hàm số mũ và hàm số bậc nhất","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-vs-linear-models|Phân biệt hàm số mũ và hàm số bậc nhất: bảng giá trị","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/linear-exponential-models|Phân biệt hàm số mũ và hàm số bậc nhất","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/exponential-expressions-word-problems-algebraic|Bài toán thực tiễn liên quan đến biểu thức hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphs-of-exponential-growth|Đồ thị của hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphing-exponential-functions|Đồ thị hàm số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/logarithmic-function-graphs|Đồ thị hàm số lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/graphing-logarithmic-functions|Đồ thị của hàm số lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/word-problem-solving-exponential-growth-and-decay|Bài toán thực tiễn về hàm số mũ đồng biến và nghịch biến","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/comparing-exponential-logarithmic-functions|Mối quan hệ giữa đồ thị 2ˣ và log₂(x)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-chuong-toan-lop-11-kntt/v/plotting-exponential-logarithm|Mối quan hệ giữa hàm số mũ và hàm số lôgarit: đồ thị","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-for-a-fractional-exponent|Bài tập: Giải phương trình mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-exponential-equations-with-exponent-properties|Giải phương trình mũ bằng cách áp dụng tính chất số mũ","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-exponential-equations-with-exponent-properties-advanced|Giải phương trình mũ bằng cách sử dụng tính chất số mũ (nâng cao)","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/exponential-equation|Giải phương trình lôgarit: cơ số 10","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solve-exponentials|Giải phương trình mũ có cơ số bằng 2","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-logarithmic-equations|Giải phương trình lôgarit","6|xe94abefcd88472f9:ham-so-mu-va-ham-so-logarit-toan-lop-11-kntt/xe94abefcd88472f9:phuong-trinh-bat-phuong-trinh-mu-va-logarit-toan-lop-11-kntt/v/solving-logarithmic-equations_dup_1|Giải phương trình lôgarit: ẩn là cơ số","7|xe94abefcd88472f9:quan-he-vuong-goc-trong-khong-gian-toan-lop-11-kntt/xe94abefcd88472f9:khoang-cach-toan-lop-11-kntt/v/pythagoriean-theorem-in-3d|Định lý Pythagore trong không gian","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/v/describing-subsets-of-sample-spaces-exercise|Tập hợp con của không gian mẫu","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:bien-co-hop-bien-co-giao-bien-co-doc-lap-toan-lop-11-kntt/v/independent-events-1|Biến cố độc lập và biến cố phụ thuộc","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/v/addition-rule-for-probability|Quy tắc cộng xác suất","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-cong-xac-suat-toan-lop-11-kntt/v/probability-with-playing-cards-and-venn-diagrams|Tính xác suất của biến cố dựa vào biểu đồ Venn","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/independent-events-2|Bài toán thực tiễn về tính xác suất của biến cố độc lập: bài kiểm tra","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/frequency-probability-and-unfair-coins|Xác suất của các biến cố có khả năng xảy ra khác nhau","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/general-multiplication-example-independent|Công thức nhân xác suất: biến cố độc lập","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/compound-probability-of-independent-events|Công thức nhân xác suất của các biến cố độc lập","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/getting-at-least-one-heads|Bài toán tính xác suất khi tung đồng xu","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/independent-events-3|Tính xác suất của biến cố độc lập: gieo xúc xắc","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/birthday-probability-problem|Bài toán thực tiễn về xác suất: ngày sinh nhật","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/lebron-asks-about-the-chances-of-making-10-free-throws|Bài toán thực tiễn: Xác suất ném phạt","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/lebron-asks-about-free-throws-versus-three-pointers|Bài toán so sánh xác suất các cú ném trong bóng rổ","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/getting-exactly-two-heads-combinatorics|Tính xác suất tung được đúng hai mặt ngửa (sử dụng công thức tổ hợp)","8|xe94abefcd88472f9:cac-quy-tac-tinh-xac-suat-toan-lop-11-kntt/xe94abefcd88472f9:cong-thuc-nhan-xac-suat-toan-lop-11-kntt/v/probability-and-combinations-part-2|Bài toán thực tiễn về tính xác suất: ném bóng rổ","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/newton-leibniz-and-usain-bolt|Newton, Leibniz, và Usain Bolt","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-a-concept|Khái niệm đạo hàm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-1-new-hd-version|Định nghĩa đạo hàm tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-slope-of-curve|Tìm đạo hàm dựa vào ý nghĩa hình học của đạo hàm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-2-new-hd-version|Tính đạo hàm của x² tại x=3 bằng định nghĩa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/calculus-derivatives-2-5-new-hd-version|Tính đạo hàm của x² tại một điểm bất kỳ bằng định nghĩa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/alternate-form-of-the-derivative|Tính đạo hàm bằng định nghĩa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/derivative-as-slope-of-tangent-line|Đạo hàm & phương trình tiếp tuyến của đồ thị hàm số","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dinh-nghia-va-y-nghia-cua-dao-ham-toan-lop-11-kntt/v/formal-and-alternate-form-of-the-derivative-for-ln-x|Bài tập: Viết biểu thức tính đạo hàm dựa vào ý nghĩa hình học","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/power-rule|Quy tắc tính đạo hàm của hàm số lũy thừa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/power-rule-with-rewriting|Đạo hàm của hàm số lũy thừa","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-properties-and-polynomial-derivatives|Các quy tắc tính đạo hàm cơ bản","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/differentiating-polynomials-example|Tính đạo hàm của một hàm số đa thức","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/differentiating-linear-functions|Tìm lỗi sai khi áp dụng các quy tắc tính đạo hàm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/negative-powers-differentiation|Tính đạo hàm của hàm số lũy thừa (với số mũ nguyên dương và nguyên âm)","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-properties-example|Sử dụng bảng giá trị và các quy tắc tính đạo hàm để tính giá trị đạo hàm tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/rational-functions-differentiation|Đạo hàm của hàm phân thức","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/quotient-rule-example|Bài tập: tính đạo hàm tại một hàm phân thức tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/recognizing-compositions-of-functions|Nhận biết hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/chain-rule-introduction|Quy tắc tính đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/common-chain-rule-misunderstandings|Một số những lỗi sai phổ biến khi tính đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/chain-rule-definition-and-example|Ví dụ: Tính đạo hàm của √(3x²-x) bằng quy tắc đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/radical-functions-differentiation|Bài tập: Tính đạo hàm của ∜(x³+4x²+7) bằng quy tắc tính đạo hàm của hàm hợp","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivatives-of-sinx-and-cosx|Đạo hàm của sinx và cosx","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/sine-and-cosine-differentiation|Bài tập: tính đạo hàm của biểu thức chứa sinx và cosx","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivatives-of-tanx-and-cotx|Đạo hàm của tanx và cotx","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-of-ex|Đạo hàm của 𝑒ˣ","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/derivative-of-lnx|Đạo hàm của ln(x)","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/applying-the-product-rule-for-derivatives|Quy tắc tính đạo hàm của một tích","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/product-rule-example-mixed-implicit-explicit|Bài tập: Tính đạo hàm bằng quy tắc đạo hàm của một tích","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/product-rule-example-implicit|Ví dụ: Tính đạo hàm của một tích tại một điểm","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:cac-quy-tac-tinh-dao-ham-toan-lop-11-kntt/v/quotient-rule|Quy tắc tính đạo hàm của một thương","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/second-derivatives|Đạo hàm cấp hai","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/finding-second-derivative-implicit|Tìm biểu thức tính đạo hàm cấp hai","9|xe94abefcd88472f9:dao-ham-toan-lop-11-kntt/xe94abefcd88472f9:dao-ham-cap-hai-toan-lop-11-kntt/v/evaluating-second-derivative-implicit|Tính đạo hàm cấp hai tại các điểm cho trước"]},{"grade":12,"title":"Toán lớp 12 (Việt Nam)","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam","units":[{"num":1,"slug":"x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt","title":"Chương 1: Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt"},{"num":2,"slug":"x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt","title":"Chương 2: Vectơ và hệ trục tọa độ trong không gian","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt"},{"num":3,"slug":"x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt","title":"Chương 3: Nguyên hàm và tích phân","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt"},{"num":4,"slug":"x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt","title":"Chương 4: Xác suất có điều kiện","url":"https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt"}],"compactVids":["1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-increasing-interval-given-derivative|Tìm khoảng đồng biến của hàm số khi biết đạo hàm","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/increasing-decreasing-intervals-given-the-function|Tìm khoảng nghịch biến của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/relative-minima-maxima|Giới thiệu điểm cực đại và điểm cực tiểu của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/testing-critical-points-for-local-extrema|Tìm cực trị của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-critical-numbers|Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-relative-maximum-example|Ví dụ: Tìm cực trị của hàm số","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-1|Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 1)","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-2|Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 2)","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/extreme-value-theorem|Định lý về giá trị nhỏ nhất và giá trị lớn nhất","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/using-extreme-value-theorem|Tìm GTLN/GTNN của hàm số trên một đoạn","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/absolute-extrema-on-entire-domain|GTLN, GTNN của hàm số trên toàn tập xác định","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/vertical-asymptote-natural-log|Đường tiệm cận đứng của đồ thị hàm số lôgarit","1|x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/analyzing-a-function-with-its-derivative|Khảo sát sự biến thiên của hàm số từ đạo hàm","2|x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt/x25f2cdba93ea2a96:he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt/v/representing-points-in-3d|Biểu diễn điểm trên hệ trục tọa độ trong không gian","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivatives-and-indefinite-integrals|Định nghĩa nguyên hàm của hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/indefinite-integrals-of-x-raised-to-a-power|Quy tắc tính nguyên hàm của hàm số lũy thừa","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivative-of-hairier-expression|Bài tập: Tính nguyên hàm của hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/basic-trig-and-exponential-antiderivatives|Nguyên hàm của hàm số sinx, cosx, và eˣ","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-exponential|Bài tập liên quan đến tính nguyên hàm của hàm số mũ","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-rational|Bài tập tính nguyên hàm của hàm phân thức","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/connecting-the-first-and-second-fundamental-theorems-of-calculus|Định nghĩa tích phân","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-scaled-function|Tính tích phân của hàm số nhân với một hằng số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-function-sums|Tích phân của tổng các hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/breaking-integral-interval|Tính tích phân trên những khoảng kề nhau","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/reverse-power-rule-for-definite-integrals|Tính tích phân của một số hàm số thường gặp","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-sine-based-function|Tính tích phân của hàm số lượng giác","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-with-power-rule|Tích phân của hàm số có biểu thức là phân thức hữu tỉ","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-involving-natural-log|Tính tích phân của hàm số chứa lôgarit tự nhiên","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integrals-of-piecewise-functions|Tính tích phân của hàm số được cho bởi nhiều biểu thức","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-absolute-value|Tính tích phân của hàm số chứa dấu giá trị tuyệt đối","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/negative-definite-integrals|Tính tích phân trong trường hợp đồ thị nằm dưới trục Ox","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-function-defined-by-integral|Bài tập: Tính tích phân bằng cách tách cận","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/merging-definite-integrals-over-adjacent-intervals|Bài tập: Tính tổng của hai tích phân trên các đoạn liền kề","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/definite-integrals-with-area-formulas|Tính tích phân bằng công thức tính diện tích","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-from-graph|Bài tập: Tính tích phân từ đồ thị hàm số","3|x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-simple-definite-integral|Diện tích phần giới hạn bởi đồ thị và trục Ox","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/introduction-to-dependent-probability|Giới thiệu về tính xác suất biến cố phụ thuộc","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/independent-dependent-probability|Xác định biến cố độc lập dựa vào phân tích xác suất","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/analyzing-dependent-probability|Xác suất có điều kiện","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/calculating-conditional-probability|Tính xác suất có điều kiện (Video)","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/monty-hall-problem|Bài toán Monty Hall","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/general-multiplication-rule-example-dependent|Công thức nhân xác suất: biến cố phụ thuộc","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/interpreting-general-multiplication-rule|Phân tích công thức nhân xác suất","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-1|Xác suất có điều kiện: đồng xu","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-2|Ví dụ về xác suất có điều kiện","4|x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/conditional-probability-and-combinations|Xác suất có điều kiện và công thức tổ hợp"]}];

  const GRADES_MAP = {};
  const ALL_GRADES_VIDEOS = [];

  for (const g of RAW_GRADES) {
    const videos = g.compactVids.map((row, idx) => {
      const p1 = row.indexOf('|');
      const p2 = row.indexOf('|', p1 + 1);
      const chapter = Number(row.slice(0, p1)) || 1;
      const rel = row.slice(p1 + 1, p2);
      const title = row.slice(p2 + 1);
      const url = g.url + '/' + rel;
      const sm = rel.match(/\/v\/([^/?#]+)/);
      return {
        grade: g.grade,
        chapter,
        indexInGrade: idx,
        kind: 'v',
        slug: sm ? sm[1] : rel,
        title,
        url
      };
    });
    GRADES_MAP[g.grade] = {
      grade: g.grade,
      title: g.title,
      url: g.url,
      units: g.units,
      videos
    };
    ALL_GRADES_VIDEOS.push(...videos);
  }

  function detectGradeFromUrl(urlStr) {
    const s = String(urlStr || '').toLowerCase();
    for (let gr = 6; gr <= 12; gr++) {
      if (s.includes('toan-lop-' + gr + '-')) return gr;
    }
    return 12;
  }

  function scanDomVideos() {
    if (typeof document === 'undefined') return [];
    const links = Array.from(
      document.querySelectorAll(
        '[role="group"][aria-label="Danh sách nội dung"] a[href*="/v/"], aside a[href*="/v/"], main a[href*="/v/"]'
      )
    );
    const seen = new Set();
    const out = [];
    for (const a of links) {
      const href = String(a.href || '').split(/[?#]/)[0];
      if (!href || href.includes('en.khanacademy.org')) continue;
      const m = href.match(/\/v\/([^/?#]+)/);
      if (!m || seen.has(m[1])) continue;
      const rawTxt = (a.innerText || a.textContent || m[1]).replace(/\s+/g, ' ').trim();
      if (rawTxt.toLowerCase().includes('nội dung kế tiếp')) continue;
      seen.add(m[1]);
      out.push({
        grade: detectGradeFromUrl(href),
        chapter: 0,
        kind: 'v',
        slug: m[1],
        title: rawTxt || m[1],
        url: href
      });
    }
    return out;
  }

  function getVideosForGrade(grade) {
    const g = GRADES_MAP[Number(grade)];
    return g ? g.videos : GRADES_MAP[12].videos;
  }

  function getVideoPlaylist(scope, currentUrl) {
    const curHref = currentUrl || (typeof location !== 'undefined' ? location.href : '');
    if (scope === 'current_grade_videos') {
      return getVideosForGrade(detectGradeFromUrl(curHref));
    }
    const gradeMatch = String(scope || '').match(/^videos_lop_(\d+)$/);
    if (gradeMatch) {
      return getVideosForGrade(Number(gradeMatch[1]));
    }
    switch (scope) {
      case 'videos_all_6_12':
        return ALL_GRADES_VIDEOS;
      case 'videos_toan12':
        return getVideosForGrade(12);
      case 'videos_ch1':
        return getVideosForGrade(12).filter((x) => x.chapter === 1);
      case 'videos_ch3':
        return getVideosForGrade(12).filter((x) => x.chapter === 3);
      case 'videos_ch4':
        return getVideosForGrade(12).filter((x) => x.chapter === 4);
      case 'sidebar_videos': {
        const dyn = scanDomVideos();
        return dyn.length > 0 ? dyn : getVideosForGrade(detectGradeFromUrl(curHref));
      }
      default:
        return getVideosForGrade(detectGradeFromUrl(curHref));
    }
  }

  function findVideoIndex(playlist, currentUrl) {
    if (!Array.isArray(playlist) || playlist.length === 0 || !currentUrl) return -1;
    const clean = String(currentUrl).split(/[?#]/)[0];
    const exact = playlist.findIndex((x) => x.url === clean);
    if (exact !== -1) return exact;
    const m = clean.match(/\/v\/([^/?#]+)/);
    if (m) return playlist.findIndex((x) => x.slug === m[1]);
    return -1;
  }

  function getNextVideo(scope, currentUrl) {
    const list = getVideoPlaylist(scope, currentUrl);
    if (list.length === 0) return null;
    const idx = findVideoIndex(list, currentUrl);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % list.length;
    return { item: list[nextIdx], index: nextIdx, total: list.length };
  }

  function getCurrentVideoMeta(scope, currentUrl) {
    const effScope = scope === 'single_video' || scope === 'single_current' ? 'current_grade_videos' : scope;
    const list = getVideoPlaylist(effScope, currentUrl);
    let idx = findVideoIndex(list, currentUrl);
    if (idx !== -1) return { item: list[idx], index: idx, total: list.length };

    const dyn = scanDomVideos();
    idx = findVideoIndex(dyn, currentUrl);
    if (idx !== -1) return { item: dyn[idx], index: idx, total: dyn.length };
    return null;
  }

  const KAVVideoCurriculum = {
    COURSE_HOME_URL: GRADES_MAP[12].url,
    DEFAULT_FIRST_VIDEO_URL: GRADES_MAP[12].videos[0].url,
    GRADES_MAP,
    ALL_GRADES_VIDEOS,
    TOAN_12_VIDEOS: GRADES_MAP[12].videos,
    detectGradeFromUrl,
    getVideosForGrade,
    scanDomVideos,
    getVideoPlaylist,
    findVideoIndex,
    getNextVideo,
    getCurrentVideoMeta
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVVideoCurriculum;
  }
  root.KAVVideoCurriculum = KAVVideoCurriculum;
})(typeof globalThis !== 'undefined' ? globalThis : window);


/**
 * KAV Auto Study v5.0 - Complete 91-Item "Toán lớp 12 (Việt Nam)" Curriculum
 * Includes all Videos (/v/), Articles (/a/), Practice Exercises (/e/),
 * Unit Quizzes (/quiz/), Unit Tests (/test/), and Course Challenge in exact course order!
 */
(function (root) {
  'use strict';

  const BASE = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam';
  const C1 = `${BASE}/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt`;
  const C2 = `${BASE}/x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt`;
  const C3 = `${BASE}/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt`;
  const C4 = `${BASE}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt`;

  const DEFAULT_INTEGRATION_URL =
    `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration`;

  function item(chapter, kind, title, pathSuffix) {
    const url = pathSuffix.startsWith('http') ? pathSuffix : `${pathSuffix}`;
    const slugMatch = url.match(/\/(?:e|v|a|quiz|test)\/([^/?#]+)/);
    return {
      chapter,
      kind, // 'v' | 'a' | 'e' | 'quiz' | 'test'
      slug: slugMatch ? slugMatch[1] : url,
      title,
      url
    };
  }

  // Exact sequential course order across Chapters 1 -> 2 -> 3 -> 4 + Course Challenge
  const ALL_COURSE_ITEMS = [
    // ==================== CHƯƠNG 1: ỨNG DỤNG ĐẠO HÀM ====================
    item(1, 'v', 'Tìm khoảng đồng biến của hàm số khi biết đạo hàm', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-increasing-interval-given-derivative`),
    item(1, 'v', 'Tìm khoảng nghịch biến của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/increasing-decreasing-intervals-given-the-function`),
    item(1, 'v', 'Giới thiệu điểm cực đại và điểm cực tiểu của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/relative-minima-maxima`),
    item(1, 'v', 'Tìm cực trị của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/testing-critical-points-for-local-extrema`),
    item(1, 'v', 'Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-critical-numbers`),
    item(1, 'e', 'Tìm các điểm mà tại đó đạo hàm bằng 0 hoặc không xác định', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/e/find-critical-points`),
    item(1, 'a', 'Cực đại và cực tiểu của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/a/relative-minima-and-maxima-review`),
    item(1, 'v', 'Ví dụ: Tìm cực trị của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/finding-relative-maximum-example`),
    item(1, 'v', 'Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 1)', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-1`),
    item(1, 'v', 'Phân tích lỗi thường gặp khi tìm cực trị (ví dụ 2)', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/v/analyzing-mistakes-when-finding-extrema-2`),
    item(1, 'e', 'Điểm cực đại & điểm cực tiểu', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/e/critical-numbers`),
    item(1, 'a', 'Tìm cực trị của hàm số', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/a/applying-the-first-derivative-test-to-find-extrema`),
    item(1, 'quiz', 'Bài kiểm tra nhỏ 1 (Chương 1)', `${C1}/x25f2cdba93ea2a96:tinh-don-dieu-va-cuc-tri-cua-ham-so-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-quiz-1`),
    item(1, 'v', 'Định lý về giá trị nhỏ nhất và giá trị lớn nhất', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/extreme-value-theorem`),
    item(1, 'v', 'Tìm GTLN/GTNN của hàm số trên một đoạn', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/using-extreme-value-theorem`),
    item(1, 'e', 'Giá trị lớn nhất và giá trị nhỏ nhất của hàm số trên một đoạn', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/e/extreme-value-theorem`),
    item(1, 'v', 'GTLN, GTNN của hàm số trên toàn tập xác định', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/v/absolute-extrema-on-entire-domain`),
    item(1, 'e', 'GTLN, GTNN của hàm số trên toàn tập xác định', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/e/extreme-values-from-graphs`),
    item(1, 'a', 'Ôn tập về giá trị nhỏ nhất và giá trị lớn nhất', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/a/absolute-minima-and-maxima-review`),
    item(1, 'quiz', 'Bài kiểm tra nhỏ 2 (Chương 1)', `${C1}/x25f2cdba93ea2a96:gia-tri-lon-nhat-va-gia-tri-nho-nhat-cua-ham-so-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-quiz-2`),
    item(1, 'v', 'Đường tiệm cận đứng của đồ thị hàm số lôgarit', `${C1}/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/vertical-asymptote-natural-log`),
    item(1, 'v', 'Khảo sát sự biến thiên của hàm số từ đạo hàm', `${C1}/x25f2cdba93ea2a96:khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt/v/analyzing-a-function-with-its-derivative`),
    item(1, 'test', 'Bài kiểm tra lớn Chương 1 (Tinh thông)', `${C1}/x25f2cdba93ea2a96:ung-dung-dao-ham-de-giai-quyet-mot-so-bai-toan-lien-quan-den-thuc-tien-toan-lop-12-kntt/test/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt-unit-test`),

    // ==================== CHƯƠNG 2: VECTƠ TRONG KHÔNG GIAN ====================
    item(2, 'v', 'Biểu diễn điểm trên hệ trục tọa độ trong không gian', `${C2}/x25f2cdba93ea2a96:he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt/v/representing-points-in-3d`),

    // ==================== CHƯƠNG 3: NGUYÊN HÀM VÀ TÍCH PHÂN ====================
    item(3, 'v', 'Định nghĩa nguyên hàm của hàm số', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivatives-and-indefinite-integrals`),
    item(3, 'a', 'Ôn tập về nguyên hàm', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/a/antiderivatives-and-indefinite-integrals-review`),
    item(3, 'v', 'Quy tắc tính nguyên hàm của hàm số lũy thừa', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/indefinite-integrals-of-x-raised-to-a-power`),
    item(3, 'e', 'Quy tắc tính nguyên hàm của hàm số lũy thừa', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration`),
    item(3, 'e', 'Nguyên hàm của hàm số lũy thừa: số mũ âm và số mũ hữu tỉ', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/basic-integration`),
    item(3, 'a', 'Ôn tập quy tắc tính nguyên hàm của hàm số lũy thừa', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/a/reverse-power-rule-review`),
    item(3, 'e', 'Tính nguyên hàm của hàm số sin & cos', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/integrating-sin-cos`),
    item(3, 'v', 'Bài tập: Tính nguyên hàm của hàm số', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/antiderivative-of-hairier-expression`),
    item(3, 'e', 'Tính nguyên hàm lũy thừa: tổng & tích với một số', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/integration`),
    item(3, 'v', 'Nguyên hàm của hàm số sinx, cosx, và eˣ', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/basic-trig-and-exponential-antiderivatives`),
    item(3, 'e', 'Nguyên hàm: eˣ & 1/x', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/indefinite-integrals-of-e-x-1-x`),
    item(3, 'v', 'Bài tập liên quan đến tính nguyên hàm của hàm số mũ', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-exponential`),
    item(3, 'v', 'Bài tập tính nguyên hàm của hàm phân thức', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/v/finding-constant-of-integration-rational`),
    item(3, 'e', 'Tính giá trị của hàm số tại 1 điểm khi biết đạo hàm', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/indefinite-integrals`),
    item(3, 'quiz', 'Bài kiểm tra nhỏ 1 (Chương 3)', `${C3}/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-1`),
    item(3, 'v', 'Định nghĩa tích phân', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/connecting-the-first-and-second-fundamental-theorems-of-calculus`),
    item(3, 'v', 'Tính tích phân của hàm số nhân với một hằng số', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-scaled-function`),
    item(3, 'v', 'Tích phân của tổng các hàm số', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/integrating-function-sums`),
    item(3, 'v', 'Tính tích phân trên những khoảng kề nhau', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/breaking-integral-interval`),
    item(3, 'a', 'Ôn tập tính chất của tích phân', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/a/definite-integrals-properties-review`),
    item(3, 'v', 'Tính tích phân của một số hàm số thường gặp', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/reverse-power-rule-for-definite-integrals`),
    item(3, 'v', 'Tính tích phân của hàm số lượng giác', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-sine-based-function`),
    item(3, 'v', 'Tích phân của hàm số có biểu thức là phân thức hữu tỉ', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-with-power-rule`),
    item(3, 'v', 'Tính tích phân của hàm số chứa lôgarit tự nhiên', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-involving-natural-log`),
    item(3, 'e', 'Tính tích phân của một số hàm số thường gặp', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/e/evaluating-definite-integrals`),
    item(3, 'v', 'Tính tích phân của hàm số được cho bởi nhiều biểu thức', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integrals-of-piecewise-functions`),
    item(3, 'v', 'Tính tích phân của hàm số chứa dấu giá trị tuyệt đối', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/definite-integral-of-absolute-value`),
    item(3, 'e', 'Tính tích phân của các hàm số xác định theo từng khoảng', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/e/integrating-piecewise-functions`),
    item(3, 'v', 'Tính tích phân trong trường hợp đồ thị nằm dưới trục Ox', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/negative-definite-integrals`),
    item(3, 'v', 'Bài tập: Tính tích phân bằng cách tách cận', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/evaluating-function-defined-by-integral`),
    item(3, 'v', 'Bài tập: Tính tổng của hai tích phân trên các đoạn liền kề', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/v/merging-definite-integrals-over-adjacent-intervals`),
    item(3, 'e', 'Tính tích phân xác định trên các đoạn liền kề', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/e/definite-integral-properties-2`),
    item(3, 'a', 'Tìm hiểu về sự tích lũy', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/a/accumulation-and-net-change-in-context`),
    item(3, 'quiz', 'Bài kiểm tra nhỏ 2 (Chương 3)', `${C3}/x25f2cdba93ea2a96:tich-phan-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-quiz-2`),
    item(3, 'v', 'Tính tích phân bằng công thức tính diện tích', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/definite-integrals-with-area-formulas`),
    item(3, 'v', 'Bài tập: Tính tích phân từ đồ thị hàm số', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-definite-integral-from-graph`),
    item(3, 'v', 'Diện tích phần giới hạn bởi đồ thị và trục Ox', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/v/evaluating-simple-definite-integral`),
    item(3, 'e', 'Tính tích phân bằng công thức tính diện tích', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/understanding-the-fundamental-theorem-of-calculus`),
    item(3, 'e', 'Diện tích giữa hai đường cong khi biết điểm đầu và điểm cuối', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/area-between-two-curves-given-end-points`),
    item(3, 'e', 'Diện tích giữa hai đường cong', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/find-the-area-between-two-curves`),
    item(3, 'e', 'Diện tích giữa các đường cong giao nhau tại hai điểm trở lên', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/area-between-curves-that-intersect-at-more-than-two-points`),
    item(3, 'e', 'Thể tích khối có thiết diện hình vuông/chữ nhật (1)', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/volumes-of-solids-of-known-cross-section`),
    item(3, 'e', 'Thể tích khối có thiết diện hình vuông/chữ nhật (2)', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/volumes-with-square-and-rectangle-cross-sections`),
    item(3, 'e', 'Thể tích khối có thiết diện tam giác hoặc nửa hình tròn', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/e/volumes-with-triangles-and-semicircles-cross-sections`),
    item(3, 'test', 'Bài kiểm tra lớn Chương 3 (Tinh thông)', `${C3}/x25f2cdba93ea2a96:ung-dung-hinh-hoc-cua-tich-phan-toan-lop-12-kntt/test/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt-unit-test`),

    // ==================== CHƯƠNG 4: XÁC SUẤT CÓ ĐIỀU KIỆN ====================
    item(4, 'a', 'Xác suất có điều kiện và tính độc lập', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/check-independence-conditional-probability`),
    item(4, 'v', 'Giới thiệu về tính xác suất biến cố phụ thuộc', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/introduction-to-dependent-probability`),
    item(4, 'e', 'Giải thích ý nghĩa xác suất của biến cố hợp', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/interpret-probabilities-compound-events`),
    item(4, 'v', 'Xác định biến cố độc lập dựa vào phân tích xác suất', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/independent-dependent-probability`),
    item(4, 'e', 'Biến cố phụ thuộc và biến cố độc lập', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/identifying-dependent-and-independent-events`),
    item(4, 'v', 'Xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/analyzing-dependent-probability`),
    item(4, 'a', 'Tính xác suất có điều kiện từ bảng số liệu', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/conditional-probability-using-two-way-tables`),
    item(4, 'v', 'Tính xác suất có điều kiện (Video)', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/calculating-conditional-probability`),
    item(4, 'a', 'Sơ đồ hình cây và xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/tree-diagrams-conditional-probability`),
    item(4, 'v', 'Bài toán Monty Hall', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/monty-hall-problem`),
    item(4, 'v', 'Công thức nhân xác suất: biến cố phụ thuộc', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/general-multiplication-rule-example-dependent`),
    item(4, 'v', 'Phân tích công thức nhân xác suất', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/interpreting-general-multiplication-rule`),
    item(4, 'e', 'Áp dụng dạng tổng quát của quy tắc nhân xác suất', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/probability-general-multiplication`),
    item(4, 'a', 'Dạng tổng quát của quy tắc nhân', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/a/general-multiplication-rule`),
    item(4, 'v', 'Xác suất có điều kiện: đồng xu', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-1`),
    item(4, 'v', 'Ví dụ về xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/dependent-probability-example-2`),
    item(4, 'e', 'Xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/dependent_probability`),
    item(4, 'e', 'Tính xác suất có điều kiện', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/e/calculating-conditional-probability`),
    item(4, 'v', 'Xác suất có điều kiện và công thức tổ hợp', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/v/conditional-probability-and-combinations`),
    item(4, 'quiz', 'Bài kiểm tra nhỏ 1 (Chương 4)', `${C4}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-chuong-toan-lop-12-kntt/quiz/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt-quiz-1`),
    item(4, 'test', 'Bài kiểm tra lớn Chương 4 (Tinh thông)', `${C4}/x25f2cdba93ea2a96:cong-thuc-xac-suat-toan-phan-va-cong-thuc-bayes-toan-lop-12-kntt/test/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt-unit-test`),

    // ==================== THỬ THÁCH KHÓA HỌC (COURSE CHALLENGE) ====================
    item(0, 'test', 'Thử thách của khóa học Toán 12 (Tinh thông toàn khóa)', `${BASE}/test/x25f2cdba93ea2a96:course-challenge`)
  ];

  const TOAN_12_EXERCISES = ALL_COURSE_ITEMS.filter((x) => x.kind === 'e');
  const TOAN_12_VIDEOS = ALL_COURSE_ITEMS.filter((x) => x.kind === 'v');
  const TOAN_12_ARTICLES = ALL_COURSE_ITEMS.filter((x) => x.kind === 'a');
  const TOAN_12_QUIZZES_TESTS = ALL_COURSE_ITEMS.filter((x) => x.kind === 'quiz' || x.kind === 'test');
  const TOAN_12_MASTERY = ALL_COURSE_ITEMS.filter((x) => x.kind === 'e' || x.kind === 'quiz' || x.kind === 'test');

  const CHAPTER_META = [
    { chapter: 1, title: 'Chương 1: Ứng dụng đạo hàm', shortTitle: 'C1 • Đạo hàm', unitUrl: C1, unitId: 'x4fe8225a89b9385a' },
    { chapter: 2, title: 'Chương 2: Vectơ & Hệ trục Oxyz', shortTitle: 'C2 • Oxyz', unitUrl: C2, unitId: 'x4e8ef884e8e1c6c2' },
    { chapter: 3, title: 'Chương 3: Nguyên hàm & Tích phân', shortTitle: 'C3 • Tích phân', unitUrl: C3, unitId: 'xff8d2672d9111249' },
    { chapter: 4, title: 'Chương 4: Xác suất có điều kiện', shortTitle: 'C4 • Xác suất', unitUrl: C4, unitId: 'x025b6385fc731502' },
    { chapter: 0, title: 'Thử thách toàn khóa Toán 12', shortTitle: 'Toàn khóa', unitUrl: BASE, unitId: 'x25f2cdba93ea2a96' }
  ];

  /**
   * Supported Scopes:
   * - 'single_current'      : Default! Lock to current exercise/video/article
   * - 'mastery_full_toan12' : 👑 Tinh thông FULL Toán 12 (Exercises + Quizzes + Unit Tests + Course Challenge = 34 items)
   * - 'all_items_toan12'    : 🌟 Học trọn gói A-Z (46 Videos + 11 Articles + 25 Exercises + 9 Quizzes/Tests = 91 items)
   * - 'articles_toan12'     : 📖 Auto Lướt Xem Bài Ôn Tập Toán 12 (11 bài đọc lên % KAV)
   * - 'videos_toan12'       : 🎬 Auto Xem Video 100% toàn khóa Toán 12 (46 videos)
   * - 'full_toan12'         : 🎓 Giải 100% toàn bộ 25 Bài luyện tập Toán 12
   * - 'chapter_3'           : 📘 Trọn bộ Chương 3: Nguyên hàm & Tích phân (Bài tập + Quiz + Kiểm tra chương)
   * - 'chapter_1'           : 📗 Trọn bộ Chương 1: Ứng dụng đạo hàm (Bài tập + Quiz + Kiểm tra chương)
   * - 'chapter_4'           : 📙 Trọn bộ Chương 4: Xác suất có điều kiện (Bài tập + Quiz + Kiểm tra chương)
   * - 'sidebar_auto'        : 🔀 Đi tuần tự từng mục trong danh sách cột bên trái
   */
  function getPlaylistForScope(scope, currentUrl) {
    if (
      root.KAVVideoCurriculum &&
      (scope === 'current_grade_videos' ||
        scope === 'videos_all_6_12' ||
        /^videos_lop_\d+$/.test(String(scope || '')))
    ) {
      return root.KAVVideoCurriculum.getVideoPlaylist(scope, currentUrl);
    }
    switch (scope) {
      case 'mastery_full_toan12':
        return TOAN_12_MASTERY;
      case 'all_items_toan12':
        return ALL_COURSE_ITEMS;
      case 'articles_toan12':
        return TOAN_12_ARTICLES;
      case 'videos_toan12':
        return TOAN_12_VIDEOS;
      case 'full_toan12':
        return TOAN_12_EXERCISES;
      case 'chapter_1':
        return TOAN_12_MASTERY.filter((x) => x.chapter === 1);
      case 'chapter_3':
        return TOAN_12_MASTERY.filter((x) => x.chapter === 3);
      case 'chapter_4':
        return TOAN_12_MASTERY.filter((x) => x.chapter === 4);
      case 'sidebar_auto': {
        if (typeof document !== 'undefined') {
          const links = Array.from(
            document.querySelectorAll(
              '[role="group"][aria-label="Danh sách nội dung"] a[href], nav[aria-label*="Tinh thông"] a[href]'
            )
          );
          const seen = new Set();
          const dyn = [];
          for (const a of links) {
            const href = a.href;
            if (!href || seen.has(href)) continue;
            const kindM = href.match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
            if (!kindM) continue;
            seen.add(href);
            dyn.push({
              chapter: 0,
              kind: kindM[1],
              slug: kindM[2],
              title: (a.innerText || kindM[2]).replace(/\s+/g, ' ').trim(),
              url: href
            });
          }
          if (dyn.length > 0) return dyn;
        }
        return ALL_COURSE_ITEMS;
      }
      default:
        return [];
    }
  }

  function findItemIndexByUrl(playlist, currentUrl) {
    if (!Array.isArray(playlist) || playlist.length === 0 || !currentUrl) return -1;
    const cleanHref = String(currentUrl).split(/[?#]/)[0];
    const exact = playlist.findIndex((x) => x.url === cleanHref);
    if (exact !== -1) return exact;

    const kindSlug = cleanHref.match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
    if (kindSlug) {
      return playlist.findIndex((x) => x.kind === kindSlug[1] && x.slug === kindSlug[2]);
    }
    return -1;
  }

  function getNextItemInScope(scope, currentUrl) {
    const playlist = getPlaylistForScope(scope, currentUrl);
    if (playlist.length === 0) return null;
    const idx = findItemIndexByUrl(playlist, currentUrl);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % playlist.length;
    return {
      item: playlist[nextIdx],
      exercise: playlist[nextIdx], // backwards compat alias
      index: nextIdx,
      total: playlist.length
    };
  }

  function getCurrentItemMeta(scope, currentUrl) {
    const playlist = getPlaylistForScope(scope === 'single_current' ? 'all_items_toan12' : scope, currentUrl);
    const idx = findItemIndexByUrl(playlist, currentUrl);
    if (idx === -1) return null;
    return {
      item: playlist[idx],
      exercise: playlist[idx],
      index: idx,
      total: playlist.length
    };
  }

  const KAVCurriculum = {
    COURSE_HOME_URL: BASE,
    DEFAULT_INTEGRATION_URL,
    CHAPTER_META,
    ALL_COURSE_ITEMS,
    TOAN_12_EXERCISES,
    TOAN_12_VIDEOS,
    TOAN_12_ARTICLES,
    TOAN_12_QUIZZES_TESTS,
    TOAN_12_MASTERY,
    getPlaylistForScope,
    findExerciseIndexByUrl: findItemIndexByUrl,
    getNextExerciseInScope: getNextItemInScope,
    getCurrentExerciseMeta: getCurrentItemMeta
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVCurriculum;
  }
  root.KAVCurriculum = KAVCurriculum;
})(typeof globalThis !== 'undefined' ? globalThis : window);


/**
 * KAV Auto Study v6.0 - Complete Toán 12 Master Solver & Step-by-Step Engine
 * Covers all 25 exercises, 5 quizzes, and 3 unit tests + course challenge in Khan Academy Vietnam "Toán lớp 12":
 *  - Ch1: Critical points (zeros, corners, cusps, odd vertical tangents, counts, single & multi-select),
 *         Local extrema (single, multi-select, numeric, given f'(x)),
 *         Global extrema on [a,b] (EVT + continuity) & natural domain / R (boundaries, asymptotes),
 *         Monotonicity ("đồng biến" / "nghịch biến") from f(x) or f'(x).
 *  - Ch3: Exact symbolic Puiseux/Laurent/Trig/Exp/Ln antiderivatives (products, quotients, radicals, 1/e^x, sin/c),
 *         Initial-Value Problems f'(x)->f(a), Definite & Piecewise integrals (exact corner/jump splitting),
 *         Adjacent integral properties (multi-function, linear combinations, constants, reversed bounds, graphie geometry),
 *         Area between curves (2 or 3+ intersections, dx & dy) & Volumes of known cross-sections (dx & dy, exact symbolic).
 *  - Ch4: Compound event verbal/symbolic interpretation (∩, ∪, |, A^C, \overline{A}),
 *         5-part & 1-part Independence (52-card deck, dice, coins, two-way Markdown tables, symbolic & word probs),
 *         Sequential draws with/without replacement (ordered, same color, different colors, 3+ draws, card draws),
 *         Conditional probability (two-way tables, 2- & 3-number word problems, symbolic),
 *         General multiplication (multi-stage, exact BigInt half-up rounding), Total Probability & Bayes' Theorem.
 */
(function (root) {
  'use strict';

  // =========================================================================
  // 1. Exact BigInt Rational Fraction & Half-Up Decimal Rounding
  // =========================================================================
  function bigAbs(a) {
    return a < 0n ? -a : a;
  }

  function bigGcd(a, b) {
    a = bigAbs(a);
    b = bigAbs(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  class Frac {
    constructor(num, den = 1n) {
      let n = BigInt(num);
      let d = BigInt(den);
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) {
        n = -n;
        d = -d;
      }
      if (n === 0n) {
        this.n = 0n;
        this.d = 1n;
      } else {
        const g = bigGcd(n, d);
        this.n = n / g;
        this.d = d / g;
      }
    }

    static fromNumberString(str) {
      const s = String(str).trim().replace(/\{,\}/g, '.').replace(',', '.');
      if (!s.includes('.')) return new Frac(BigInt(s), 1n);
      const [intPart, decPart] = s.split('.');
      const scale = 10n ** BigInt(decPart.length);
      const sign = s.startsWith('-') ? -1n : 1n;
      const absInt = BigInt(intPart.replace(/^[+-]/, '') || '0');
      const absDec = BigInt(decPart || '0');
      return new Frac(sign * (absInt * scale + absDec), scale);
    }

    add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
    sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
    mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
    div(o) {
      if (o.n === 0n) throw new Error('Division by zero');
      return new Frac(this.n * o.d, this.d * o.n);
    }
    neg() { return new Frac(-this.n, this.d); }
    abs() { return new Frac(bigAbs(this.n), this.d); }
    isZero() { return this.n === 0n; }
    isNegative() { return this.n < 0n; }
    isInteger() { return this.d === 1n; }
    equals(o) { return this.n === o.n && this.d === o.d; }
    toNumber() { return Number(this.n) / Number(this.d); }
    key() { return `${this.n}/${this.d}`; }
    toPlainFraction() {
      return this.d === 1n ? `${this.n}` : `${this.n}/${this.d}`;
    }
    toTerminatingDecimalOrFraction(maxScalePower = 4) {
      if (this.d === 1n) return `${this.n}`;
      const scale = 10n ** BigInt(maxScalePower);
      if (scale % this.d === 0n) {
        const scaled = bigAbs(this.n) * (scale / this.d);
        const intPart = scaled / scale;
        const remPart = (scaled % scale).toString().padStart(maxScalePower, '0').replace(/0+$/, '');
        const sign = this.n < 0n ? '-' : '';
        return remPart ? `${sign}${intPart}.${remPart}` : `${sign}${intPart}`;
      }
      return this.toPlainFraction();
    }
    toLatex() {
      if (this.d === 1n) return this.n.toString();
      if (this.n < 0n) return `-\\frac{${(-this.n).toString()}}{${this.d.toString()}}`;
      return `\\frac{${this.n.toString()}}{${this.d.toString()}}`;
    }
  }

  /**
   * Exact half-up decimal rounding on BigInt rationals (avoids IEEE-754 0.7*0.35 = 0.24499999999999997 bug!).
   */
  function roundFracHalfUp(frac, decimals) {
    const d = Math.max(0, Number(decimals) || 0);
    const scale = 10n ** BigInt(d);
    const absN = bigAbs(frac.n);
    const roundedScaled = (2n * absN * scale + frac.d) / (2n * frac.d);
    if (roundedScaled === 0n) return '0';
    const sign = frac.isNegative() ? '-' : '';
    if (d === 0) return `${sign}${roundedScaled.toString()}`;
    const intPart = roundedScaled / scale;
    const decPart = (roundedScaled % scale).toString().padStart(d, '0').replace(/0+$/, '');
    return decPart ? `${sign}${intPart.toString()}.${decPart}` : `${sign}${intPart.toString()}`;
  }

  function roundNumberHalfUp(val, decimals) {
    if (!Number.isFinite(val)) return '0';
    const exact = floatToFrac(val, 200000, 1e-11);
    if (exact) return roundFracHalfUp(exact, decimals);
    const d = Math.max(0, Number(decimals) || 0);
    const factor = 10 ** d;
    const sign = val < 0 ? -1 : 1;
    const r = (sign * Math.round((Math.abs(val) + 1e-12) * factor)) / factor;
    return Number(r.toFixed(d)).toString();
  }

  /**
   * Detect rounding precision requested in Vietnamese prompt.
   */
  function detectRoundingDecimals(rawText) {
    if (!rawText) return null;
    const lower = String(rawText).toLowerCase();
    if (
      lower.includes('hàng phần mười') ||
      lower.includes('chữ số thập phân thứ nhất') ||
      lower.includes('1 chữ số thập phân') ||
      lower.includes('một chữ số thập phân')
    ) {
      return 1;
    }
    if (
      lower.includes('hàng phần trăm') ||
      lower.includes('chữ số thập phân thứ hai') ||
      lower.includes('2 chữ số thập phân') ||
      lower.includes('hai chữ số thập phân')
    ) {
      return 2;
    }
    if (
      lower.includes('hàng phần nghìn') ||
      lower.includes('chữ số thập phân thứ ba') ||
      lower.includes('3 chữ số thập phân') ||
      lower.includes('ba chữ số thập phân')
    ) {
      return 3;
    }
    if (lower.includes('hàng đơn vị') || lower.includes('số nguyên gần nhất')) {
      return 0;
    }
    return null;
  }

  /**
   * Continued-fraction approximation: converts float -> exact Frac(p, q) if within tol.
   */
  function floatToFrac(val, maxDen = 5000, tol = 1e-7) {
    if (!Number.isFinite(val)) return null;
    if (Math.abs(val) < tol) return new Frac(0n, 1n);
    const sign = val < 0 ? -1 : 1;
    let x = Math.abs(val);
    let p0 = 0, q0 = 1, p1 = 1, q1 = 0;
    for (let iter = 0; iter < 30; iter++) {
      const a = Math.floor(x);
      const p2 = a * p1 + p0;
      const q2 = a * q1 + q0;
      if (q2 > maxDen) break;
      if (Math.abs(Math.abs(val) - p2 / q2) <= tol) {
        return new Frac(BigInt(sign * p2), BigInt(q2));
      }
      p0 = p1; q0 = q1;
      p1 = p2; q1 = q2;
      const rem = x - a;
      if (rem < 1e-12) break;
      x = 1 / rem;
    }
    return null;
  }

  function pushChars(arr, str) {
    for (const ch of String(str)) arr.push(ch);
  }

  function fracToKeystrokes(frac) {
    const keys = [];
    if (frac.isNegative()) keys.push('-');
    const a = bigAbs(frac.n).toString();
    const b = frac.d.toString();
    pushChars(keys, a);
    if (frac.d !== 1n) {
      keys.push('/');
      pushChars(keys, b);
      keys.push('ArrowRight');
    }
    return keys;
  }

  // =========================================================================
  // 2. Universal LaTeX Expression Compiler & Piecewise Gauss-Legendre Integrator
  // =========================================================================
  function findBalancedGroup(str, openIdx, openChar = '{', closeChar = '}') {
    if (str[openIdx] !== openChar) return null;
    let depth = 0;
    for (let i = openIdx; i < str.length; i++) {
      if (str[i] === openChar && str[i - 1] !== '\\') depth++;
      else if (str[i] === closeChar && str[i - 1] !== '\\') {
        depth--;
        if (depth === 0) {
          return { content: str.slice(openIdx + 1, i), endIdx: i + 1 };
        }
      }
    }
    return null;
  }

  function readLatexAtom(str, startIdx) {
    let i = startIdx;
    while (i < str.length && str[i] === ' ') i++;
    if (i >= str.length) return null;
    if (str[i] === '{') {
      const grp = findBalancedGroup(str, i, '{', '}');
      if (!grp) return null;
      return { content: grp.content, endIdx: grp.endIdx };
    }
    if (str[i] === '\\') {
      let j = i + 1;
      while (j < str.length && /[a-zA-Z]/.test(str[j])) j++;
      if (j > i + 1) return { content: str.slice(i, j), endIdx: j };
    }
    return { content: str[i], endIdx: i + 1 };
  }

  function normalizeShorthandFracs(str) {
    if (!str || !str.includes('\\frac')) return str;
    let s = str;
    let out = '';
    let i = 0;
    while (i < s.length) {
      if (s.startsWith('\\frac', i) && !/[a-zA-Z]/.test(s[i + 5] || '')) {
        const a1 = readLatexAtom(s, i + 5);
        if (a1) {
          const a2 = readLatexAtom(s, a1.endIdx);
          if (a2) {
            out += `\\frac{${normalizeShorthandFracs(a1.content)}}{${normalizeShorthandFracs(a2.content)}}`;
            i = a2.endIdx;
            continue;
          }
        }
      }
      out += s[i++];
    }
    return out;
  }

  function cleanLatex(raw) {
    if (!raw) return '';
    let s = String(raw)
      .replace(/\u2212/g, '-')
      .replace(/[\u2018\u2019\u2032]/g, "'")
      .replace(/\u222b/g, '\\int ')
      .replace(/\u00b7|\u22c5|\u00d7/g, '*')
      .replace(/\\%/g, '%')
      .replace(/~/g, ' ')
      .replace(/\\gt(?![a-zA-Z])/g, '>')
      .replace(/\\lt(?![a-zA-Z])/g, '<')
      .replace(/(\d)\s*\{\s*,\s*\}\s*(\d)/g, '$1.$2')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/\\displaystyle|\\textstyle|\\scriptstyle|\\large|\\Large|\\LARGE|\\huge|\\Huge|\\small|\\footnotesize|\\tiny|\\normalsize/g, ' ')
      .replace(/\\dfrac|\\tfrac|\\cfrac/g, '\\frac')
      .replace(/\\text\s*\{\s*\|\s*\}/g, '|')
      .replace(/\\(?:text|mathrm|operatorname|mathit|mathbf)\s*\{\s*(sin|cos|tan|cot|ln|log|sec|csc)\s*\}/g, '\\$1')
      .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr|big|Big|bigg|Bigg)\s*\|/g, '|')
      .replace(/\\lvert|\\rvert/g, '|')
      .replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr|big|Big|bigg|Bigg)\s*([()[\]{}.])/g, (_, ch) =>
        ch === '.' ? '' : ch
      )
      .replace(/\\(?:left|right)\s*\\([{}])/g, '$1')
      .replace(/\\(?:,|;|!|:|quad|qquad|enspace|thinspace|medspace|thickspace)\b/g, ' ')
      .replace(/\\,|\\;|\\:|\\ /g, ' ')
      .replace(/\\!/g, '')
      .replace(/\\(?:mathrm|text|operatorname|mathit|mathbf)\s*\{\s*d\s*\}/g, 'd')
      .replace(/\\(?:mathrm|text|operatorname|mathit|mathbf)\s*\{\s*d([a-zA-Z])\s*\}/g, 'd$1')
      .replace(/\\cdot\b|\\times\b/g, '*')
      .replace(/\\div\b/g, '/')
      .replace(/\s+/g, ' ')
      .trim();

    // Expand shorthand fractions like \frac13, \frac x4, \frac{\pi}2, \frac1\pi
    s = normalizeShorthandFracs(s);

    // Unwrap nested superscripts like x^{^{\frac{1}{3}}} -> x^{\frac{1}{3}}
    for (let k = 0; k < 4 && /\^\s*\{\s*\^/.test(s); k++) {
      let idx = s.search(/\^\s*\{\s*\^/);
      if (idx === -1) break;
      const openBrace = s.indexOf('{', idx);
      const grp = findBalancedGroup(s, openBrace, '{', '}');
      if (!grp) break;
      const inner = grp.content.trim().replace(/^\^\s*/, '');
      const wrapped = inner.startsWith('{') && inner.endsWith('}') ? inner : `{${inner}}`;
      s = `${s.slice(0, idx)}^${wrapped}${s.slice(grp.endIdx)}`;
    }

    return s.replace(/\s+/g, ' ').trim();
  }

  /**
   * Converts arbitrary mathematical LaTeX expression into an executable JS function (varsObj) => number.
   * Supports \frac, \sqrt[n]{x}, |x|, \sin, \cos, \tan, \cot, \sec, \csc, \ln, \log, \exp, \pi, e, powers,
   * implicit multiplication, and optional user-defined functions customFns (e.g. { f: (x)=>..., g: (x)=>... }).
   */
  function compileGeneralMathFn(rawLatex, allowedVars = ['x', 'y', 't', 'u', 'v', 's', 'r', 'k', 'n'], customFns = {}) {
    let s = cleanLatex(rawLatex)
      .replace(/^\$+/, '')
      .replace(/\$+$/, '')
      .trim();

    if (!s) throw new Error('Empty expression');

    let guard = 0;
    while (guard++ < 100) {
      const fracIdx = s.indexOf('\\frac');
      if (fracIdx !== -1) {
        let cur = fracIdx + 5;
        while (s[cur] === ' ') cur++;
        const g1 = findBalancedGroup(s, cur, '{', '}');
        if (!g1) break;
        cur = g1.endIdx;
        while (s[cur] === ' ') cur++;
        const g2 = findBalancedGroup(s, cur, '{', '}');
        if (!g2) break;
        s = `${s.slice(0, fracIdx)}((${g1.content})/(${g2.content}))${s.slice(g2.endIdx)}`;
        continue;
      }

      const logBaseM = s.match(/\\log\s*_\s*/);
      if (logBaseM) {
        const logIdx = logBaseM.index;
        let cur = logIdx + logBaseM[0].length;
        const baseAtom = readLatexAtom(s, cur);
        if (baseAtom) {
          cur = baseAtom.endIdx;
          while (s[cur] === ' ') cur++;
          let argStr = null;
          let argEnd = cur;
          if (s[cur] === '(') {
            const gp = findBalancedGroup(s, cur, '(', ')');
            if (gp) { argStr = gp.content; argEnd = gp.endIdx; }
          } else {
            const argAtom = readLatexAtom(s, cur);
            if (argAtom) { argStr = argAtom.content; argEnd = argAtom.endIdx; }
          }
          if (argStr !== null) {
            s = `${s.slice(0, logIdx)} __logBase(${argStr}, ${baseAtom.content})${s.slice(argEnd)}`;
            continue;
          }
        }
      }

      const sqrtIdx = s.indexOf('\\sqrt');
      if (sqrtIdx !== -1) {
        let cur = sqrtIdx + 5;
        while (s[cur] === ' ') cur++;
        let deg = '2';
        if (s[cur] === '[') {
          const gb = findBalancedGroup(s, cur, '[', ']');
          if (!gb) break;
          deg = gb.content;
          cur = gb.endIdx;
          while (s[cur] === ' ') cur++;
        }
        const gr = findBalancedGroup(s, cur, '{', '}');
        if (gr) {
          s =
            deg === '2'
              ? `${s.slice(0, sqrtIdx)} Math.sqrt(${gr.content})${s.slice(gr.endIdx)}`
              : `${s.slice(0, sqrtIdx)} __nthRoot(${gr.content}, ${deg})${s.slice(gr.endIdx)}`;
          continue;
        } else {
          const mTok = s.slice(cur).match(/^[a-zA-Z0-9]+/);
          if (mTok) {
            s =
              deg === '2'
                ? `${s.slice(0, sqrtIdx)} Math.sqrt(${mTok[0]})${s.slice(cur + mTok[0].length)}`
                : `${s.slice(0, sqrtIdx)} __nthRoot(${mTok[0]}, ${deg})${s.slice(cur + mTok[0].length)}`;
            continue;
          }
        }
      }
      break;
    }

    const varSet = new Set(allowedVars);
    const customFnMap = customFns || {};
    const tokens = [];
    let i = 0;
    let barDepth = 0;

    while (i < s.length) {
      const ch = s[i];
      if (ch === ' ') { i++; continue; }
      if (ch === '%') {
        tokens.push({ type: 'OP', val: '/' }, { type: 'NUM', val: 100 });
        i++;
        continue;
      }
      if (ch === '|') {
        const prev = tokens[tokens.length - 1];
        const canClose =
          barDepth > 0 &&
          prev &&
          (prev.type === 'NUM' || prev.type === 'VAR' || prev.type === 'CONST' || prev.type === 'RPAREN');
        if (canClose) {
          tokens.push({ type: 'RPAREN' });
          barDepth--;
        } else {
          tokens.push({ type: 'FN', val: 'abs' }, { type: 'LPAREN' });
          barDepth++;
        }
        i++;
        continue;
      }
      if ('+-*/^'.includes(ch)) {
        tokens.push({ type: 'OP', val: ch });
        i++;
        continue;
      }
      if (ch === '(' || ch === '{' || ch === '[') {
        tokens.push({ type: 'LPAREN' });
        i++;
        continue;
      }
      if (ch === ')' || ch === '}' || ch === ']') {
        tokens.push({ type: 'RPAREN' });
        i++;
        continue;
      }
      if (ch === ',') {
        tokens.push({ type: 'COMMA' });
        i++;
        continue;
      }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(s[i + 1] || ''))) {
        let num = '';
        while (i < s.length && (/\d/.test(s[i]) || s[i] === '.')) num += s[i++];
        tokens.push({ type: 'NUM', val: Number(num) });
        continue;
      }
      if (ch === '\\') {
        let cmd = '';
        i++;
        while (i < s.length && /[a-zA-Z]/.test(s[i])) cmd += s[i++];
        if (cmd === 'pi') {
          tokens.push({ type: 'CONST', val: Math.PI });
        } else if (cmd === 'infty') {
          tokens.push({ type: 'CONST', val: Infinity });
        } else if (['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'ln', 'log', 'exp'].includes(cmd)) {
          tokens.push({ type: 'FN', val: cmd });
        } else {
          throw new Error(`Unknown LaTeX cmd \\${cmd}`);
        }
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        const rest = s.slice(i);
        const fnMatch = rest.match(/^(Math\.sqrt|__nthRoot|__logBase|arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|ln|log|exp)\b/);
        if (fnMatch) {
          const fnName = fnMatch[1] === 'Math.sqrt' ? 'sqrt' : fnMatch[1];
          tokens.push({ type: 'FN', val: fnName });
          i += fnMatch[1].length;
          continue;
        }
        if (Object.prototype.hasOwnProperty.call(customFnMap, ch)) {
          let look = i + 1;
          while (s[look] === ' ') look++;
          if (s[look] === '(') {
            tokens.push({ type: 'CUSTOM_FN', val: ch, fn: customFnMap[ch] });
            i++;
            continue;
          }
        }
        if (ch === 'e' && !varSet.has('e')) {
          tokens.push({ type: 'CONST', val: Math.E });
          i++;
          continue;
        }
        if (varSet.has(ch)) {
          tokens.push({ type: 'VAR', val: ch });
          i++;
          continue;
        }
        throw new Error(`Unknown symbol '${ch}'`);
      }
      throw new Error(`Unexpected char '${ch}'`);
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function canImplicitMul(tok) {
      if (!tok) return false;
      return (
        tok.type === 'NUM' ||
        tok.type === 'VAR' ||
        tok.type === 'CONST' ||
        tok.type === 'FN' ||
        tok.type === 'CUSTOM_FN' ||
        tok.type === 'LPAREN'
      );
    }

    function parseE() {
      let left = parseT();
      while (peek() && peek().type === 'OP' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const right = parseT();
        const prevLeft = left;
        left = op === '+' ? (env) => prevLeft(env) + right(env) : (env) => prevLeft(env) - right(env);
      }
      return left;
    }

    function parseT() {
      let left = parseU();
      while (peek()) {
        const t = peek();
        if (t.type === 'OP' && (t.val === '*' || t.val === '/')) {
          consume();
          const right = parseU();
          const prevLeft = left;
          left = t.val === '*' ? (env) => prevLeft(env) * right(env) : (env) => prevLeft(env) / right(env);
        } else if (canImplicitMul(t)) {
          const right = parseU();
          const prevLeft = left;
          left = (env) => prevLeft(env) * right(env);
        } else {
          break;
        }
      }
      return left;
    }

    function parseU() {
      if (peek() && peek().type === 'OP' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const inner = parseU();
        return op === '-' ? (env) => -inner(env) : inner;
      }
      return parseP();
    }

    function parseP() {
      let base = parseA();
      if (peek() && peek().type === 'OP' && peek().val === '^') {
        consume();
        const exp = parseU();
        const prevBase = base;
        base = (env) => {
          const bVal = prevBase(env);
          const eVal = exp(env);
          if (bVal < 0) {
            const f = floatToFrac(eVal, 21, 1e-7);
            if (f && f.d % 2n === 1n) {
              const root = -Math.pow(-bVal, 1 / Number(f.d));
              return Math.pow(root, Number(f.n));
            }
          }
          return Math.pow(bVal, eVal);
        };
      }
      return base;
    }

    function applyMathFn(name, argVal, arg2Val) {
      switch (name) {
        case 'sqrt': return Math.sqrt(argVal);
        case '__nthRoot':
          return argVal < 0 && Math.abs(arg2Val % 2) === 1
            ? -Math.pow(-argVal, 1 / arg2Val)
            : Math.pow(argVal, 1 / arg2Val);
        case '__logBase':
          return Math.log(argVal) / Math.log(arg2Val);
        case 'abs': return Math.abs(argVal);
        case 'sin': return Math.sin(argVal);
        case 'cos': return Math.cos(argVal);
        case 'tan': return Math.tan(argVal);
        case 'cot': return 1 / Math.tan(argVal);
        case 'sec': return 1 / Math.cos(argVal);
        case 'csc': return 1 / Math.sin(argVal);
        case 'arcsin': return Math.asin(argVal);
        case 'arccos': return Math.acos(argVal);
        case 'arctan': return Math.atan(argVal);
        case 'ln': return Math.log(argVal);
        case 'log': return Math.log10(argVal);
        case 'exp': return Math.exp(argVal);
        default: return NaN;
      }
    }

    function parseA() {
      const t = peek();
      if (!t) throw new Error('Unexpected end');
      if (t.type === 'NUM' || t.type === 'CONST') {
        consume();
        return () => t.val;
      }
      if (t.type === 'VAR') {
        consume();
        return (env) => (env && t.val in env ? env[t.val] : NaN);
      }
      if (t.type === 'LPAREN') {
        consume();
        const inner = parseE();
        if (peek() && peek().type === 'RPAREN') consume();
        return inner;
      }
      if (t.type === 'CUSTOM_FN') {
        const cTok = consume();
        let fnPower = null;
        if (peek() && peek().type === 'OP' && peek().val === '^') {
          consume();
          fnPower = parseA();
        }
        let arg = () => NaN;
        if (peek() && peek().type === 'LPAREN') {
          consume();
          arg = parseE();
          if (peek() && peek().type === 'RPAREN') consume();
        }
        return (env) => {
          const val = cTok.fn(arg(env));
          return fnPower ? Math.pow(val, fnPower(env)) : val;
        };
      }
      if (t.type === 'FN') {
        const fnName = consume().val;
        let fnPower = null;
        if (peek() && peek().type === 'OP' && peek().val === '^') {
          consume();
          fnPower = parseA();
        }
        let arg1 = null;
        let arg2 = null;
        if (peek() && peek().type === 'LPAREN') {
          consume();
          arg1 = parseE();
          if (peek() && peek().type === 'COMMA') {
            consume();
            arg2 = parseE();
          }
          if (peek() && peek().type === 'RPAREN') consume();
        } else {
          arg1 = parseP();
        }
        return (env) => {
          const val = applyMathFn(fnName, arg1(env), arg2 ? arg2(env) : undefined);
          return fnPower ? Math.pow(val, fnPower(env)) : val;
        };
      }
      throw new Error(`Unexpected token ${t.type}`);
    }

    const compiled = parseE();
    if (pos < tokens.length) throw new Error('Trailing tokens');
    return compiled;
  }

  function evalConstantLatex(rawLatex) {
    const s = cleanLatex(rawLatex);
    if (/^-\s*\\infty$/.test(s)) return -Infinity;
    if (/^\+?\s*\\infty$/.test(s)) return Infinity;
    const fn = compileGeneralMathFn(rawLatex, []);
    return fn({});
  }

  // 8-point Gauss-Legendre quadrature
  const GL_NODES = [
    -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
     0.1834346424956498,  0.525532409916329,   0.7966664774136267,  0.9602898564975363
  ];
  const GL_WEIGHTS = [
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.362683783378362,
    0.362683783378362,  0.3137066458778873, 0.2223810344533745, 0.1012285362903763
  ];

  function numericIntegrate(fn, a, b, panels = 40) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    if (Math.abs(b - a) < 1e-14) return 0;
    const sign = b >= a ? 1 : -1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const span = hi - lo;
    // Quintic endpoint clustering map phi(t) = t^3*(10 - 15*t + 6*t^2), phi'(t) = 30*t^2*(1 - t)^2 on [0, 1].
    // Smooths algebraic endpoint singularities (sqrt(x), x^(1/4), x^(1/3), sqrt(r^2 - x^2)) to ~1e-15 accuracy!
    const step = 1 / panels;
    let total = 0;

    for (let i = 0; i < panels; i++) {
      const t0 = i * step;
      const mid = t0 + 0.5 * step;
      const half = 0.5 * step;
      let sub = 0;
      for (let k = 0; k < 8; k++) {
        const t = mid + half * GL_NODES[k];
        const t2 = t * t;
        const omt = 1 - t;
        const phi = t2 * t * (10 - 15 * t + 6 * t2);
        const dphi = 30 * t2 * omt * omt;
        const x = lo + span * phi;
        const y = fn(x);
        if (!Number.isFinite(y)) return NaN;
        sub += GL_WEIGHTS[k] * y * dphi;
      }
      total += half * sub;
    }
    return sign * span * total;
  }

  /**
   * Piecewise Gauss-Legendre integration splitting at 0 and C^0 corners / jump discontinuities for ~1e-15 accuracy.
   */
  function piecewiseSmoothIntegrate(fn, a, b, breakpoints = [], panelsPerSeg = 36) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return NaN;
    if (Math.abs(b - a) < 1e-14) return 0;
    const sign = b >= a ? 1 : -1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);

    const rawBps = [0, ...(breakpoints || [])];
    const interior = rawBps
      .filter((p) => Number.isFinite(p) && p > lo + 1e-10 && p < hi - 1e-10)
      .sort((x, y) => x - y);

    const pts = [lo];
    for (const p of interior) {
      if (Math.abs(p - pts[pts.length - 1]) > 1e-9) pts.push(p);
    }
    pts.push(hi);

    let sum = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const seg = numericIntegrate(fn, pts[i], pts[i + 1], panelsPerSeg);
      if (!Number.isFinite(seg)) return NaN;
      sum += seg;
    }
    return sign * sum;
  }

  /**
   * Extract roots of |inner| subexpressions on [lo, hi] so |x - c| corners are split cleanly.
   */
  function extractAbsBreakpoints(rawLatex, variable, lo, hi) {
    const cleaned = cleanLatex(rawLatex);
    if (!cleaned.includes('|')) return [];
    const bps = [];
    const matches = Array.from(cleaned.matchAll(/\|([^|]+)\|/g));
    for (const m of matches) {
      try {
        const subFn = compileGeneralMathFn(m[1], [variable]);
        const roots = findRootsOnInterval((x) => subFn({ [variable]: x }), lo, hi, 1200);
        bps.push(...roots);
      } catch (_) {}
    }
    return bps;
  }

  /**
   * Formats a numeric result into exact symbolic LaTeX + keystrokes if it matches:
   * - Rational p/q
   * - Rational * (\pi, \sqrt{2}, \sqrt{3}, e, e^2, 1/e, \ln k)
   * - Affine r0 + r1 * (\pi, \sqrt{2}, \sqrt{3}, e, e^2, 1/e, \ln k) when contextually relevant
   */
  function numberToExactSymbolic(val, allowDecimalFallback = false, decimals = 3, hintContext = '') {
    if (!Number.isFinite(val)) return null;

    // 1. Pure rational p/q
    const r = floatToFrac(val, 1200, 1e-9);
    if (r) {
      return {
        value: val,
        latex: r.toLatex(),
        plainNumeric: r.toPlainFraction(),
        keystrokes: fracToKeystrokes(r)
      };
    }

    const ctx = String(hintContext || '');
    const hasExpCtx = !ctx || /\be\b|exp/.test(ctx);
    const hasLogCtx =
      !ctx ||
      /\\ln|\bln\b|\/.*[a-zA-Z]|\\frac\s*\{[^}]*\}\s*\{[^}]*[a-zA-Z]|\^\{\s*-1\s*\}|[a-zA-Z]\s*\^\s*-1/.test(ctx);

    const specials = [
      { factor: Math.PI, tex: '\\pi', keys: ['p', 'i'], allowAffine: true, maxDen: 2000 },
      { factor: Math.sqrt(3), tex: '\\sqrt{3}', keys: ['s', 'q', 'r', 't', '3', 'ArrowRight'], allowAffine: true, maxDen: 2000 },
      { factor: Math.sqrt(2), tex: '\\sqrt{2}', keys: ['s', 'q', 'r', 't', '2', 'ArrowRight'], allowAffine: true, maxDen: 2000 },
      { factor: Math.sqrt(5), tex: '\\sqrt{5}', keys: ['s', 'q', 'r', 't', '5', 'ArrowRight'], allowAffine: false, maxDen: 600 }
    ];

    if (hasExpCtx) {
      specials.push(
        { factor: Math.E, tex: 'e', keys: ['e'], allowAffine: true, maxDen: 240 },
        { factor: Math.E * Math.E, tex: 'e^{2}', keys: ['e', '^', '2', 'ArrowRight'], allowAffine: true, maxDen: 240 },
        { factor: 1 / Math.E, tex: '\\frac{1}{e}', keys: ['1', '/', 'e', 'ArrowRight'], allowAffine: true, isUnitFracDen: 'e', maxDen: 240 },
        { factor: 1 / (Math.E * Math.E), tex: 'e^{-2}', keys: ['e', '^', '(', '-', '2', ')', 'ArrowRight'], allowAffine: true, maxDen: 240 }
      );
    }

    if (hasLogCtx) {
      for (const k of [2, 3, 5, 6, 7, 10]) {
        const ks = String(k).split('');
        specials.push({
          factor: Math.log(k),
          tex: `\\ln\\left(${k}\\right)`,
          keys: ['l', 'n', '(', ...ks, ')'],
          allowAffine: true,
          maxDen: 240
        });
      }
    }

    function formatScaledSpecial(qFrac, sp) {
      let latex = '';
      const keys = [];
      if (qFrac.isNegative()) {
        latex += '-';
        keys.push('-');
      }
      const absQ = qFrac.abs();
      if (sp.isUnitFracDen) {
        const denTex = absQ.d === 1n ? sp.isUnitFracDen : `${absQ.d.toString()}${sp.isUnitFracDen}`;
        latex += `\\frac{${absQ.n.toString()}}{${denTex}}`;
        pushChars(keys, absQ.n.toString());
        keys.push('/');
        if (absQ.d !== 1n) pushChars(keys, absQ.d.toString());
        pushChars(keys, sp.isUnitFracDen);
        keys.push('ArrowRight');
        return { latex, keys };
      }
      if (absQ.d === 1n) {
        if (absQ.n !== 1n) {
          latex += absQ.n.toString();
          pushChars(keys, absQ.n.toString());
        }
        latex += sp.tex;
        keys.push(...sp.keys);
      } else {
        latex += `\\frac{${absQ.n === 1n ? '' : absQ.n.toString()}${sp.tex}}{${absQ.d.toString()}}`;
        if (absQ.n !== 1n) pushChars(keys, absQ.n.toString());
        keys.push(...sp.keys, '/');
        pushChars(keys, absQ.d.toString());
        keys.push('ArrowRight');
      }
      return { latex, keys };
    }

    // 2. Pure multiple q * special
    for (const sp of specials) {
      const q = floatToFrac(val / sp.factor, sp.maxDen || 240, 1e-9);
      if (q && !q.isZero()) {
        const fmt = formatScaledSpecial(q, sp);
        return {
          value: val,
          latex: fmt.latex,
          plainNumeric: roundNumberHalfUp(val, decimals),
          keystrokes: fmt.keys
        };
      }
    }

    // 3. Affine combination r0 + r1 * special (e.g. e - 1, 2e^2 - 2, 2\pi - 6, 3\ln(2) - 1)
    if (ctx) {
      for (const sp of specials) {
        if (!sp.allowAffine) continue;
        for (let den = 1; den <= 12; den++) {
          for (let num = -16; num <= 16; num++) {
            if (num === 0 || Number(bigGcd(BigInt(Math.abs(num)), BigInt(den))) !== 1) continue;
            const r1 = new Frac(BigInt(num), BigInt(den));
            const rem = val - (num / den) * sp.factor;
            const r0 = floatToFrac(rem, 24, 1e-10);
            if (r0 && !r0.isZero()) {
              const spPart = formatScaledSpecial(r1, sp);
              let latex = spPart.latex;
              const keys = [...spPart.keys];
              if (r0.isNegative()) {
                latex += r0.toLatex();
                keys.push(...fracToKeystrokes(r0));
              } else {
                latex += `+${r0.toLatex()}`;
                keys.push('+', ...fracToKeystrokes(r0));
              }
              return {
                value: val,
                latex,
                plainNumeric: roundNumberHalfUp(val, decimals),
                keystrokes: keys
              };
            }
          }
        }
      }
    }

    if (allowDecimalFallback) {
      const rounded = roundNumberHalfUp(val, decimals);
      return {
        value: val,
        latex: rounded,
        plainNumeric: rounded,
        keystrokes: rounded.split('')
      };
    }
    return null;
  }

  // =========================================================================
  // 3. Symbolic Power / Trig / Exp / Ln Indefinite & Definite Integrator
  // =========================================================================
  function extractIntegralSpec(rawLatex) {
    let source = String(rawLatex || '');
    // If embedded inside prose with $...$, extract the math span containing \int!
    const mathSpans = Array.from(source.matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    const intSpan = mathSpans.find((sp) => sp.includes('\\int') || sp.includes('\u222b'));
    if (intSpan) source = intSpan;

    const s = cleanLatex(source);
    const intIdx = s.indexOf('\\int');
    if (intIdx === -1) return null;

    let cursor = intIdx + 4;
    const skipSpaces = () => {
      while (cursor < s.length && s[cursor] === ' ') cursor++;
    };

    let lowerBound = null;
    let upperBound = null;

    for (let k = 0; k < 2; k++) {
      skipSpaces();
      if (s[cursor] === '_' || s[cursor] === '^') {
        const kind = s[cursor++];
        skipSpaces();
        let val = '';
        if (s[cursor] === '{') {
          const grp = findBalancedGroup(s, cursor, '{', '}');
          if (!grp) return null;
          val = grp.content.trim();
          cursor = grp.endIdx;
        } else {
          const m = s.slice(cursor).match(/^(?:[+-]?\s*\\[a-zA-Z]+|[+-]?[a-zA-Z0-9.]+)/);
          if (!m) return null;
          val = m[0];
          cursor += val.length;
        }
        if (kind === '_') lowerBound = val;
        else upperBound = val;
      }
    }

    let rest = s.slice(cursor).trim();
    const eqPos = rest.indexOf('=');
    if (eqPos !== -1) rest = rest.slice(0, eqPos).trim();
    rest = rest
      .replace(/\[\[☃[^\]]*\]\]/g, '')
      .replace(/\$/g, '')
      .replace(/[.,;:?!]+$/, '')
      .trim();

    let variable = null;
    let integrand = null;

    const endDiffMatch = rest.match(/^(.*?)[\s*]*d([a-zA-Z])(?:\s*[.,;:?!]*)?\s*$/);
    if (endDiffMatch) {
      integrand = endDiffMatch[1].trim();
      variable = endDiffMatch[2];
      if (!integrand || integrand === '+') integrand = '1';
      if (integrand === '-') integrand = '-1';
    } else {
      const fracDiffMatch = rest.match(/^([+-]?\s*)\\frac\s*\{([^}]*?)d([a-zA-Z])\s*\}\s*\{(.+)\}\s*$/);
      if (fracDiffMatch) {
        const sign = fracDiffMatch[1].trim();
        const numBeforeD = fracDiffMatch[2].trim() || '1';
        variable = fracDiffMatch[3];
        integrand = `${sign}\\frac{${numBeforeD}}{${fracDiffMatch[4].trim()}}`;
      }
    }

    if (!variable || !integrand) return null;
    return {
      integrand,
      variable,
      lowerBound,
      upperBound,
      isDefinite: lowerBound !== null && upperBound !== null
    };
  }

  // Puiseux / Laurent polynomial parser for exact symbolic antiderivatives
  function makeConstPoly(frac) { return frac.isZero() ? [] : [{ coeff: frac, exp: new Frac(0n, 1n) }]; }
  function makeVarPoly() { return [{ coeff: new Frac(1n, 1n), exp: new Frac(1n, 1n) }]; }

  function normalizePoly(terms) {
    const map = new Map();
    for (const t of terms) {
      if (t.coeff.isZero()) continue;
      const k = t.exp.key();
      map.set(k, map.has(k) ? { coeff: map.get(k).coeff.add(t.coeff), exp: t.exp } : t);
    }
    return Array.from(map.values())
      .filter((x) => !x.coeff.isZero())
      .sort((a, b) => (a.exp.sub(b.exp).isZero() ? 0 : a.exp.sub(b.exp).isNegative() ? 1 : -1));
  }

  function addPoly(a, b) { return normalizePoly([...a, ...b]); }
  function negPoly(a) { return a.map((t) => ({ coeff: t.coeff.neg(), exp: t.exp })); }
  function subPoly(a, b) { return addPoly(a, negPoly(b)); }
  function mulPoly(a, b) {
    const out = [];
    for (const ta of a) for (const tb of b) out.push({ coeff: ta.coeff.mul(tb.coeff), exp: ta.exp.add(tb.exp) });
    return normalizePoly(out);
  }
  function divPoly(a, b) {
    const nb = normalizePoly(b);
    if (nb.length !== 1) throw new Error('Non-monomial denominator');
    return normalizePoly(a.map((ta) => ({ coeff: ta.coeff.div(nb[0].coeff), exp: ta.exp.sub(nb[0].exp) })));
  }

  function powPoly(base, expPoly) {
    const ne = normalizePoly(expPoly);
    if (ne.length === 0) return makeConstPoly(new Frac(1n, 1n));
    if (ne.length !== 1 || !ne[0].exp.isZero()) throw new Error('Variable exponent');
    const power = ne[0].coeff;
    const nb = normalizePoly(base);
    if (nb.length === 0) return [];
    if (nb.length === 1) {
      const term = nb[0];
      const newExp = term.exp.mul(power);
      if (power.isInteger()) {
        const p = power.n;
        return p >= 0n
          ? [{ coeff: new Frac(term.coeff.n ** p, term.coeff.d ** p), exp: newExp }]
          : [{ coeff: new Frac(term.coeff.d ** -p, term.coeff.n ** -p), exp: newExp }];
      }
      if (term.coeff.equals(new Frac(1n, 1n))) return [{ coeff: new Frac(1n, 1n), exp: newExp }];
      const q = Number(power.d);
      const p = power.n;
      if (term.coeff.n > 0n && q <= 6) {
        const rn = Math.round(Math.pow(Number(term.coeff.n), 1 / q));
        const rd = Math.round(Math.pow(Number(term.coeff.d), 1 / q));
        if (BigInt(rn) ** BigInt(q) === term.coeff.n && BigInt(rd) ** BigInt(q) === term.coeff.d) {
          const rf = new Frac(BigInt(rn), BigInt(rd));
          return p >= 0n
            ? [{ coeff: new Frac(rf.n ** p, rf.d ** p), exp: newExp }]
            : [{ coeff: new Frac(rf.d ** -p, rf.n ** -p), exp: newExp }];
        }
      }
      throw new Error('Irrational root');
    }
    if (power.isInteger() && power.n >= 0n && power.n <= 8n) {
      let acc = makeConstPoly(new Frac(1n, 1n));
      for (let k = 0n; k < power.n; k++) acc = mulPoly(acc, nb);
      return acc;
    }
    throw new Error('Unsupported poly power');
  }

  function parseToPoly(exprStr, variable) {
    const s = cleanLatex(exprStr);
    const tokens = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === ' ') { i++; continue; }
      if ('+-*/^'.includes(ch)) { tokens.push({ type: 'OP', value: ch }); i++; continue; }
      if ('({['.includes(ch)) { tokens.push({ type: 'LPAREN', value: ch }); i++; continue; }
      if (')}]'.includes(ch)) { tokens.push({ type: 'RPAREN', value: ch }); i++; continue; }
      if (/\d/.test(ch) || (ch === '.' && /\d/.test(s[i + 1] || ''))) {
        let numStr = '';
        while (i < s.length && (/\d/.test(s[i]) || s[i] === '.')) numStr += s[i++];
        tokens.push({ type: 'NUM', value: numStr });
        continue;
      }
      if (ch === '\\') {
        let cmd = '\\';
        i++;
        while (i < s.length && /[a-zA-Z]/.test(s[i])) cmd += s[i++];
        if (cmd === '\\frac') { tokens.push({ type: 'FRAC' }); continue; }
        if (cmd === '\\sqrt') { tokens.push({ type: 'SQRT' }); continue; }
        throw new Error(`Unsupported cmd ${cmd}`);
      }
      if (/[a-zA-Z]/.test(ch)) {
        if (ch === variable) { tokens.push({ type: 'VAR', value: ch }); i++; continue; }
        throw new Error(`Unexpected symbol ${ch}`);
      }
      throw new Error(`Unexpected char ${ch}`);
    }

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];
    const canMul = (t) => t && ['VAR', 'NUM', 'FRAC', 'SQRT', 'LPAREN'].includes(t.type);

    function parseE() {
      let l = parseT();
      while (peek() && peek().type === 'OP' && '+-'.includes(peek().value)) {
        const op = consume().value;
        l = op === '+' ? addPoly(l, parseT()) : subPoly(l, parseT());
      }
      return l;
    }
    function parseT() {
      let l = parseU();
      while (peek()) {
        if (peek().type === 'OP' && '*/'.includes(peek().value)) {
          const op = consume().value;
          l = op === '*' ? mulPoly(l, parseU()) : divPoly(l, parseU());
        } else if (canMul(peek())) {
          l = mulPoly(l, parseU());
        } else break;
      }
      return l;
    }
    function parseU() {
      if (peek() && peek().type === 'OP' && '+-'.includes(peek().value)) {
        return consume().value === '-' ? negPoly(parseU()) : parseU();
      }
      return parseP();
    }
    function parseP() {
      let b = parseA();
      if (peek() && peek().type === 'OP' && peek().value === '^') {
        consume();
        b = powPoly(b, parseU());
      }
      return b;
    }
    function parseGroup() {
      if (peek() && peek().type === 'LPAREN') {
        consume();
        const inner = parseE();
        if (!consume()) throw new Error('Unclosed group');
        return inner;
      }
      return parseU();
    }
    function parseA() {
      const t = peek();
      if (!t) throw new Error('EOF');
      if (t.type === 'NUM') { consume(); return makeConstPoly(Frac.fromNumberString(t.value)); }
      if (t.type === 'VAR') { consume(); return makeVarPoly(); }
      if (t.type === 'LPAREN') return parseGroup();
      if (t.type === 'FRAC') { consume(); return divPoly(parseGroup(), parseGroup()); }
      if (t.type === 'SQRT') {
        consume();
        let deg = makeConstPoly(new Frac(2n, 1n));
        if (peek() && peek().type === 'LPAREN' && peek().value === '[') {
          consume();
          deg = parseE();
          consume();
        }
        return powPoly(parseGroup(), divPoly(makeConstPoly(new Frac(1n, 1n)), deg));
      }
      throw new Error('Bad token');
    }

    const res = parseE();
    if (pos < tokens.length) throw new Error('Trailing');
    return normalizePoly(res);
  }

  function evalPoly(poly, v) {
    return poly.reduce((s, t) => {
      if (v < 0 && t.exp.d % 2n === 1n) {
        const root = -Math.pow(-v, 1 / Number(t.exp.d));
        return s + t.coeff.toNumber() * Math.pow(root, Number(t.exp.n));
      }
      return s + t.coeff.toNumber() * Math.pow(v, t.exp.toNumber());
    }, 0);
  }

  function integratePoly(poly) {
    const out = [];
    for (const term of poly) {
      if (term.exp.equals(new Frac(-1n, 1n))) throw new Error('Exp -1');
      const newExp = term.exp.add(new Frac(1n, 1n));
      out.push({ coeff: term.coeff.div(newExp), exp: newExp });
    }
    return normalizePoly(out);
  }

  function formatAntiderivative(poly, variable, appendPlusC = false) {
    if (poly.length === 0) {
      const l = appendPlusC ? 'C' : '0';
      return { latex: l, display: l, keystrokes: [l] };
    }
    let latex = '';
    const keystrokes = [];

    poly.forEach((term, idx) => {
      const isNeg = term.coeff.isNegative();
      const absCoeff = term.coeff.abs();
      const a = absCoeff.n;
      const b = absCoeff.d;

      if (idx === 0) {
        if (isNeg) { latex += '-'; keystrokes.push('-'); }
      } else {
        latex += isNeg ? '-' : '+';
        keystrokes.push(isNeg ? '-' : '+');
      }

      if (term.exp.isZero()) {
        if (b === 1n) {
          latex += a.toString();
          pushChars(keystrokes, a.toString());
        } else {
          latex += `\\frac{${a}}{${b}}`;
          pushChars(keystrokes, a.toString());
          keystrokes.push('/');
          pushChars(keystrokes, b.toString());
          keystrokes.push('ArrowRight');
        }
        return;
      }

      if (!term.exp.isNegative()) {
        if (b === 1n) {
          if (a !== 1n) { latex += a.toString(); pushChars(keystrokes, a.toString()); }
        } else {
          latex += `\\frac{${a}}{${b}}`;
          pushChars(keystrokes, a.toString());
          keystrokes.push('/');
          pushChars(keystrokes, b.toString());
          keystrokes.push('ArrowRight');
        }
        latex += variable;
        keystrokes.push(variable);
        if (!term.exp.equals(new Frac(1n, 1n))) {
          if (term.exp.isInteger()) {
            const es = term.exp.n.toString();
            latex += `^{${es}}`;
            keystrokes.push('^');
            pushChars(keystrokes, es);
            keystrokes.push('ArrowRight');
          } else {
            const ps = term.exp.n.toString();
            const qs = term.exp.d.toString();
            latex += `^{\\frac{${ps}}{${qs}}}`;
            // Parenthesize fraction inside MathQuill exponent so '/' NEVER breaks out of superscript!
            keystrokes.push('^', '(');
            pushChars(keystrokes, ps);
            keystrokes.push('/');
            pushChars(keystrokes, qs);
            keystrokes.push('ArrowRight', ')', 'ArrowRight');
          }
        }
        return;
      }

      const posExp = term.exp.abs();
      const bPref = b === 1n ? '' : b.toString();
      let vDen = variable;
      if (!posExp.equals(new Frac(1n, 1n))) {
        vDen += posExp.isInteger() ? `^{${posExp.n}}` : `^{\\frac{${posExp.n}}{${posExp.d}}}`;
      }
      latex += `\\frac{${a}}{${bPref}${vDen}}`;

      pushChars(keystrokes, a.toString());
      keystrokes.push('/');
      if (b !== 1n) pushChars(keystrokes, b.toString());
      keystrokes.push(variable);
      if (!posExp.equals(new Frac(1n, 1n))) {
        if (posExp.isInteger()) {
          keystrokes.push('^');
          pushChars(keystrokes, posExp.n.toString());
          keystrokes.push('ArrowRight');
        } else {
          keystrokes.push('^', '(');
          pushChars(keystrokes, posExp.n.toString());
          keystrokes.push('/');
          pushChars(keystrokes, posExp.d.toString());
          keystrokes.push('ArrowRight', ')', 'ArrowRight');
        }
      }
      keystrokes.push('ArrowRight');
    });

    if (appendPlusC) { latex += '+C'; keystrokes.push('+', 'C'); }
    return { latex, display: latex, keystrokes };
  }

  function splitTopLevelAdditive(exprStr) {
    let s = cleanLatex(exprStr);
    while (s.startsWith('(') && s.endsWith(')')) {
      const grp = findBalancedGroup(s, 0, '(', ')');
      if (grp && grp.endIdx === s.length) s = grp.content.trim();
      else break;
    }
    const parts = [];
    let depth = 0;
    let cur = '';
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ('({['.includes(ch)) depth++;
      else if (')}]'.includes(ch)) depth = Math.max(0, depth - 1);
      if (depth === 0 && i > 0 && (ch === '+' || ch === '-') && s[i - 1] !== '^' && s[i - 1] !== '*' && s[i - 1] !== '/') {
        if (cur.trim()) parts.push(cur.trim());
        cur = ch;
      } else cur += ch;
    }
    if (cur.trim()) parts.push(cur.trim());
    return parts;
  }

  /**
   * Distributes top-level fractions \frac{A + B - C}{D} -> \frac{A}{D} + \frac{B}{D} - \frac{C}{D}
   * so integrands like \frac{2 + 5x e^x}{x}, \frac{e^{2x} - 3}{e^x}, \frac{\sin x + 2\cos x}{3} split cleanly!
   */
  function expandAdditiveIntegrandParts(exprStr) {
    const initial = splitTopLevelAdditive(exprStr);
    const expanded = [];
    for (const rawPart of initial) {
      let s = rawPart.trim();
      let outerSign = 1;
      if (s.startsWith('+')) s = s.slice(1).trim();
      else if (s.startsWith('-')) { outerSign = -1; s = s.slice(1).trim(); }

      if (s.startsWith('\\frac')) {
        let cur = 5;
        while (s[cur] === ' ') cur++;
        const gNum = findBalancedGroup(s, cur, '{', '}');
        if (gNum) {
          cur = gNum.endIdx;
          while (s[cur] === ' ') cur++;
          const gDen = findBalancedGroup(s, cur, '{', '}');
          if (gDen && s.slice(gDen.endIdx).trim() === '') {
            const numParts = splitTopLevelAdditive(gNum.content);
            if (numParts.length > 1) {
              for (const np of numParts) {
                let sub = np.trim();
                let subSign = outerSign;
                if (sub.startsWith('+')) sub = sub.slice(1).trim();
                else if (sub.startsWith('-')) { subSign = -subSign; sub = sub.slice(1).trim(); }
                expanded.push(`${subSign < 0 ? '-' : '+'}\\frac{${sub}}{${gDen.content}}`);
              }
              continue;
            }
          }
        }
      }
      expanded.push(rawPart);
    }
    return expanded;
  }

  function formatCoeffPrefix(absFrac, isFirst, isNeg) {
    let latex = '';
    const keys = [];
    if (isFirst) { if (isNeg) { latex += '-'; keys.push('-'); } }
    else { latex += isNeg ? '-' : '+'; keys.push(isNeg ? '-' : '+'); }
    if (absFrac.d === 1n) {
      if (absFrac.n !== 1n) { latex += absFrac.n.toString(); pushChars(keys, absFrac.n.toString()); }
    } else {
      latex += `\\frac{${absFrac.n}}{${absFrac.d}}`;
      pushChars(keys, absFrac.n.toString());
      keys.push('/');
      pushChars(keys, absFrac.d.toString());
      keys.push('ArrowRight');
    }
    return { latex, keys };
  }

  function parseCoeffString(rawCoeff) {
    const c = (rawCoeff || '').replace(/\*/g, '').trim();
    if (!c || c === '+') return new Frac(1n, 1n);
    if (c === '-') return new Frac(-1n, 1n);
    const poly = parseToPoly(c, '__const__');
    if (poly.length === 0) return new Frac(0n, 1n);
    if (poly.length === 1 && poly[0].exp.isZero()) return poly[0].coeff;
    throw new Error('Non-const');
  }

  /**
   * Parses linear coefficient k in expressions like "x", "-x", "3x", "\frac{1}{2}x", "\frac{x}{3}".
   */
  function parseLinearRateInVar(argStr, v) {
    const poly = parseToPoly(argStr, v);
    if (poly.length === 1 && poly[0].exp.equals(new Frac(1n, 1n))) {
      return poly[0].coeff;
    }
    throw new Error('Not linear in variable');
  }

  function formatLinearVarArg(kFrac, v) {
    if (kFrac.equals(new Frac(1n, 1n))) return { latex: v, keys: [v] };
    if (kFrac.equals(new Frac(-1n, 1n))) return { latex: `-${v}`, keys: ['-', v] };
    const keys = [...fracToKeystrokes(kFrac), v];
    return { latex: `${kFrac.toLatex()}${v}`, keys };
  }

  /**
   * Normalizes fractional transcendental terms such as:
   *  - \frac{\sin x}{3} -> \frac{1}{3}\sin x
   *  - \frac{2}{e^x} -> 2e^{-x}, \frac{3}{2e^{4x}} -> \frac{3}{2}e^{-4x}
   *  - \frac{5x e^x}{x} -> 5e^x, \frac{3x^2 \cos x}{2x^2} -> \frac{3}{2}\cos x
   */
  function normalizeFractionalTranscendentalPart(rawPart, v) {
    let s = cleanLatex(rawPart);
    let sign = 1;
    if (s.startsWith('+')) s = s.slice(1).trim();
    else if (s.startsWith('-')) { sign = -1; s = s.slice(1).trim(); }
    if (!s.startsWith('\\frac')) return rawPart;

    let cur = 5;
    while (s[cur] === ' ') cur++;
    const gNum = findBalancedGroup(s, cur, '{', '}');
    if (!gNum) return rawPart;
    cur = gNum.endIdx;
    while (s[cur] === ' ') cur++;
    const gDen = findBalancedGroup(s, cur, '{', '}');
    if (!gDen || s.slice(gDen.endIdx).trim() !== '') return rawPart;

    const numStr = gNum.content.trim();
    const denStr = gDen.content.trim();
    const signPref = sign < 0 ? '-' : '+';

    // Case 1: Constant denominator \frac{A}{c} (e.g. \frac{\sin x}{3}, \frac{3e^x}{4})
    try {
      const denC = parseCoeffString(denStr);
      if (!denC.isZero()) {
        const inv = new Frac(1n, 1n).div(denC);
        const signedInv = sign < 0 ? inv.neg() : inv;
        return `${signedInv.toLatex()}*${numStr}`;
      }
    } catch (_) {}

    // Case 2: Exponential denominator \frac{A}{c * e^{kv}} (e.g. \frac{2}{e^x}, \frac{e^{3x}}{2e^x})
    const denExpMatch = denStr.match(/^(.*?)e\s*(?:\^\s*\{([^}]+)\}|\^\s*([+-]?[a-zA-Z0-9]+))\s*$/);
    if (denExpMatch) {
      try {
        const cDen = parseCoeffString(denExpMatch[1]);
        const kDen = parseLinearRateInVar(denExpMatch[2] || denExpMatch[3], v);
        // Check if numerator is cNum or cNum * e^{kNum * v}
        const numExpMatch = numStr.match(/^(.*?)e\s*(?:\^\s*\{([^}]+)\}|\^\s*([+-]?[a-zA-Z0-9]+))\s*$/);
        if (numExpMatch) {
          const cNum = parseCoeffString(numExpMatch[1]);
          const kNum = parseLinearRateInVar(numExpMatch[2] || numExpMatch[3], v);
          const ratio = cNum.div(cDen);
          const signedRatio = sign < 0 ? ratio.neg() : ratio;
          const netK = kNum.sub(kDen);
          if (netK.isZero()) return signedRatio.toLatex();
          return `${signedRatio.toLatex()}e^{${formatLinearVarArg(netK, v).latex}}`;
        } else {
          const cNum = parseCoeffString(numStr);
          const ratio = cNum.div(cDen);
          const signedRatio = sign < 0 ? ratio.neg() : ratio;
          const netK = kDen.neg();
          return `${signedRatio.toLatex()}e^{${formatLinearVarArg(netK, v).latex}}`;
        }
      } catch (_) {}
    }

    // Case 3: Monomial denominator \frac{c * v^m * trans}{d * v^m} (e.g. \frac{5x e^x}{x}, \frac{3x^2 \sin x}{2x^2})
    try {
      const denPoly = parseToPoly(denStr, v);
      if (denPoly.length === 1 && !denPoly[0].exp.isZero()) {
        const transSplit = numStr.match(/^(.*?)(\\(?:sin|cos)\b.*|e\s*\^.*)$/);
        if (transSplit) {
          const frontPoly = parseToPoly(transSplit[1].replace(/\*\s*$/, '').trim() || '1', v);
          if (frontPoly.length === 1 && frontPoly[0].exp.equals(denPoly[0].exp)) {
            const ratio = frontPoly[0].coeff.div(denPoly[0].coeff);
            const signedRatio = sign < 0 ? ratio.neg() : ratio;
            return `${signedRatio.toLatex()}*${transSplit[2].trim()}`;
          }
        }
      }
    } catch (_) {}

    // Case 4: \frac{c}{\cos^2(kx)} or \frac{c}{\sin^2(kx)}
    const trigSqDen = denStr.match(/^\\(cos|sin)\^\{?2\}?\s*(?:\(\s*([^)]+)\s*\)|\{\s*([^}]+)\s*\}|([a-zA-Z0-9+-]+))\s*$/);
    if (trigSqDen) {
      try {
        const cNum = parseCoeffString(numStr);
        const signedC = sign < 0 ? cNum.neg() : cNum;
        const fn = trigSqDen[1] === 'cos' ? 'sec2' : 'csc2';
        const arg = trigSqDen[2] || trigSqDen[3] || trigSqDen[4];
        return `${signPref}__${fn}__(${signedC.abs().toPlainFraction()},${arg})`;
      } catch (_) {}
    }

    return rawPart;
  }

  function solveIntegralLatex(rawLatex, options = {}) {
    const hasPlusCOutside = options.hasPlusCOutside !== false;
    const spec = extractIntegralSpec(rawLatex);
    if (!spec) return { ok: false, reason: 'Không thấy ký hiệu nguyên hàm' };

    // 1. Definite integral exact evaluator (splits at |...| corners & 0 + recovers rationals, \pi, \sqrt, e, \ln!)
    if (spec.isDefinite) {
      try {
        const aVal = evalConstantLatex(spec.lowerBound);
        const bVal = evalConstantLatex(spec.upperBound);
        const fn = compileGeneralMathFn(spec.integrand, [spec.variable]);
        const lo = Math.min(aVal, bVal);
        const hi = Math.max(aVal, bVal);
        const bps = extractAbsBreakpoints(spec.integrand, spec.variable, lo, hi);
        const val = piecewiseSmoothIntegrate((x) => fn({ [spec.variable]: x }), aVal, bVal, bps, 48);
        const ctx = `${spec.integrand} ${spec.lowerBound} ${spec.upperBound}`;
        const sym = numberToExactSymbolic(val, false, 3, ctx);
        if (sym) {
          return {
            ok: true,
            kind: 'definite',
            variable: spec.variable,
            integrand: spec.integrand,
            latex: sym.latex,
            plainNumeric: sym.plainNumeric,
            display: sym.latex,
            keystrokes: sym.keystrokes,
            numericValue: val,
            evaluate: () => val,
            steps: [
              `Xác định cận tích phân từ ${spec.lowerBound} đến ${spec.upperBound}`,
              `Tính tích phân xác định ∫ (${spec.integrand}) d${spec.variable} = ${sym.latex}`
            ]
          };
        }
      } catch (_) {}
      // NEVER fall through from a definite integral to an indefinite x-expression!
      return { ok: false, reason: 'Không tính được giá trị chính xác của tích phân xác định' };
    }

    // 2. Indefinite Puiseux / Laurent polynomial integral (supports products, quotients, radicals, AND x^{-1} -> \ln|x|!)
    try {
      const v = spec.variable;
      const integrandPoly = parseToPoly(spec.integrand, v);
      const powerTerms = integrandPoly.filter((t) => !t.exp.equals(new Frac(-1n, 1n)));
      const logTerm = integrandPoly.find((t) => t.exp.equals(new Frac(-1n, 1n)));

      if (!logTerm) {
        const antiderivPoly = integratePoly(powerTerms);
        const formatted = formatAntiderivative(antiderivPoly, v, !hasPlusCOutside);
        return {
          ok: true,
          kind: 'indefinite',
          variable: v,
          integrand: spec.integrand,
          latex: formatted.latex,
          display: formatted.display,
          keystrokes: formatted.keystrokes,
          evaluate: (val) => evalPoly(antiderivPoly, val),
          steps: [
            `Áp dụng quy tắc lũy thừa: ∫ ${v}ⁿ d${v} = ${v}ⁿ⁺¹/(n+1) + C`,
            `Nguyên hàm của ${spec.integrand} theo ${v} là: ${formatted.latex}${hasPlusCOutside ? ' + C' : ''}`
          ]
        };
      } else {
        const antiderivPoly = integratePoly(powerTerms);
        const pieces = [];
        if (antiderivPoly.length > 0) {
          const fmt = formatAntiderivative(antiderivPoly, v, false);
          pieces.push({ latex: fmt.latex, keys: fmt.keystrokes });
        }
        const pref = formatCoeffPrefix(logTerm.coeff.abs(), pieces.length === 0, logTerm.coeff.isNegative());
        pieces.push({
          latex: `${pref.latex}\\ln\\left|${v}\\right|`,
          keys: [...pref.keys, 'l', 'n', '|', v, 'ArrowRight']
        });
        let fullLatex = pieces.map((p) => p.latex).join('');
        const fullKeys = pieces.flatMap((p) => p.keys);
        if (!hasPlusCOutside) { fullLatex += '+C'; fullKeys.push('+', 'C'); }
        return {
          ok: true,
          kind: 'indefinite',
          variable: v,
          integrand: spec.integrand,
          latex: fullLatex,
          display: fullLatex,
          keystrokes: fullKeys,
          evaluate: (val) => evalPoly(antiderivPoly, val) + logTerm.coeff.toNumber() * Math.log(Math.abs(val)),
          steps: [
            `Rút gọn biểu thức thành tổng các lũy thừa và hạng tử 1/${v}`,
            `Nguyên hàm theo ${v} là: ${fullLatex}${hasPlusCOutside ? ' + C' : ''}`
          ]
        };
      }
    } catch (_) {}

    // 3. Extended linear combination: Puiseux powers, 1/x, sin(kx), cos(kx), sec^2/csc^2, e^{kx}, 1/e^{kx}, a^x, c/(ax+b)
    try {
      const v = spec.variable;
      const rawParts = expandAdditiveIntegrandParts(spec.integrand);
      const pieces = [];

      for (const origPart of rawParts) {
        const idx = pieces.length;
        const part = normalizeFractionalTranscendentalPart(origPart, v);

        // 3a. Puiseux power or 1/v
        try {
          const pTerm = parseToPoly(part, v);
          const nonLog = pTerm.filter((t) => !t.exp.equals(new Frac(-1n, 1n)));
          const logT = pTerm.find((t) => t.exp.equals(new Frac(-1n, 1n)));
          if (nonLog.length > 0) {
            const intPoly = integratePoly(nonLog);
            const fmt = formatAntiderivative(intPoly, v, false);
            let l = fmt.latex;
            let k = [...fmt.keystrokes];
            if (pieces.length > 0 && !l.startsWith('-') && !l.startsWith('+')) { l = '+' + l; k = ['+', ...k]; }
            pieces.push({ latex: l, keys: k, evalAntideriv: (x) => evalPoly(intPoly, x) });
          }
          if (logT) {
            const pref = formatCoeffPrefix(logT.coeff.abs(), pieces.length === 0, logT.coeff.isNegative());
            pieces.push({
              latex: `${pref.latex}\\ln\\left|${v}\\right|`,
              keys: [...pref.keys, 'l', 'n', '|', v, 'ArrowRight'],
              evalAntideriv: (x) => logT.coeff.toNumber() * Math.log(Math.abs(x))
            });
          }
          if (pTerm.length > 0) continue;
        } catch (_) {}

        // 3b. Trig: c * \sin(kx) or c * \cos(kx)
        const trigMatch = part.match(/^(.*?)\\(sin|cos)\s*(?:\(\s*([^)]+)\s*\)|\{\s*([^}]+)\s*\}|([+-]?[a-zA-Z0-9\\frac{}]+))\s*$/);
        if (trigMatch) {
          const cFrac = parseCoeffString(trigMatch[1]);
          const fn = trigMatch[2];
          const argRaw = (trigMatch[3] ?? trigMatch[4] ?? trigMatch[5] ?? '').trim();
          const kFrac = parseLinearRateInVar(argRaw, v);
          // Normalize negative angle: sin(-kx) = -sin(kx), cos(-kx) = cos(kx)
          const absK = kFrac.abs();
          const effC = kFrac.isNegative() && fn === 'sin' ? cFrac.neg() : cFrac;
          const outCoeff = fn === 'sin' ? effC.div(absK).neg() : effC.div(absK);
          const outFn = fn === 'sin' ? 'cos' : 'sin';
          const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
          const fmtArg = formatLinearVarArg(absK, v);
          const keys = [...pref.keys, ...outFn.split(''), '(', ...fmtArg.keys, ')'];
          pieces.push({
            latex: `${pref.latex}\\${outFn}\\left(${fmtArg.latex}\\right)`,
            keys,
            evalAntideriv: (x) =>
              outFn === 'cos'
                ? outCoeff.toNumber() * Math.cos(absK.toNumber() * x)
                : outCoeff.toNumber() * Math.sin(absK.toNumber() * x)
          });
          continue;
        }

        // 3c. Exponential: c * e^{kx}
        const expMatch = part.match(/^(.*?)e\s*(?:\^\s*\{([^}]+)\}|\^\s*([+-]?[a-zA-Z0-9]+))\s*$/);
        if (expMatch) {
          const cFrac = parseCoeffString(expMatch[1]);
          const expRaw = (expMatch[2] ?? expMatch[3] ?? '').trim();
          const kFrac = parseLinearRateInVar(expRaw, v);
          const outCoeff = cFrac.div(kFrac);
          const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
          const fmtArg = formatLinearVarArg(kFrac, v);
          const keys = [...pref.keys, 'e', '^', ...fmtArg.keys, 'ArrowRight'];
          pieces.push({
            latex: `${pref.latex}e^{${fmtArg.latex}}`,
            keys,
            evalAntideriv: (x) => outCoeff.toNumber() * Math.exp(kFrac.toNumber() * x)
          });
          continue;
        }

        // 3d. Sec^2 / Csc^2 (from \frac{c}{\cos^2(kx)}, \sec^2(kx))
        const secCscMatch =
          part.match(/^([+-]?)__(sec2|csc2)__\(([^,]+),(.+)\)$/) ||
          part.match(/^(.*?)\\(sec|csc)\^\{?2\}?\s*(?:\(\s*([^)]+)\s*\)|\{\s*([^}]+)\s*\}|([a-zA-Z0-9+-]+))\s*$/);
        if (secCscMatch) {
          let cFrac, isSec, argRaw;
          if (secCscMatch[2] === 'sec2' || secCscMatch[2] === 'csc2') {
            cFrac = parseCoeffString(secCscMatch[3]);
            if (secCscMatch[1] === '-') cFrac = cFrac.neg();
            isSec = secCscMatch[2] === 'sec2';
            argRaw = secCscMatch[4].trim();
          } else {
            cFrac = parseCoeffString(secCscMatch[1]);
            isSec = secCscMatch[2] === 'sec';
            argRaw = (secCscMatch[3] ?? secCscMatch[4] ?? secCscMatch[5] ?? '').trim();
          }
          const kFrac = parseLinearRateInVar(argRaw, v).abs();
          const outCoeff = isSec ? cFrac.div(kFrac) : cFrac.div(kFrac).neg();
          const outFn = isSec ? 'tan' : 'cot';
          const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
          const fmtArg = formatLinearVarArg(kFrac, v);
          pieces.push({
            latex: `${pref.latex}\\${outFn}\\left(${fmtArg.latex}\\right)`,
            keys: [...pref.keys, ...outFn.split(''), '(', ...fmtArg.keys, ')'],
            evalAntideriv: (x) =>
              isSec
                ? outCoeff.toNumber() * Math.tan(kFrac.toNumber() * x)
                : outCoeff.toNumber() / Math.tan(kFrac.toNumber() * x)
          });
          continue;
        }

        // 3e. General base exponential c * a^x (e.g. 2^x, 5 * 3^x)
        const baseExpMatch = part.match(/^(.*?)(\d+)\s*(?:\^\s*\{\s*([a-zA-Z])\s*\}|\^\s*([a-zA-Z]))\s*$/);
        if (baseExpMatch && (baseExpMatch[3] === v || baseExpMatch[4] === v)) {
          const cFrac = parseCoeffString(baseExpMatch[1]);
          const baseNum = BigInt(baseExpMatch[2]);
          if (baseNum > 1n) {
            const isNeg = cFrac.isNegative();
            const absC = cFrac.abs();
            const signStr = idx === 0 ? (isNeg ? '-' : '') : isNeg ? '-' : '+';
            const numPrefix = absC.n === 1n ? '' : `${absC.n}\\cdot `;
            const denPrefix = absC.d === 1n ? '' : absC.d.toString();
            const latex = `${signStr}\\frac{${numPrefix}${baseNum}^{${v}}}{${denPrefix}\\ln\\left(${baseNum}\\right)}`;
            const keys = [];
            if (signStr) keys.push(signStr);
            if (absC.n !== 1n) { pushChars(keys, absC.n.toString()); keys.push('*'); }
            pushChars(keys, baseNum.toString());
            keys.push('^', v, 'ArrowRight', '/');
            if (absC.d !== 1n) pushChars(keys, absC.d.toString());
            keys.push('l', 'n', '(');
            pushChars(keys, baseNum.toString());
            keys.push(')', 'ArrowRight');
            pieces.push({
              latex,
              keys,
              evalAntideriv: (x) => (cFrac.toNumber() * Math.pow(Number(baseNum), x)) / Math.log(Number(baseNum))
            });
            continue;
          }
        }

        // 3f. Linear denominator c / (a*x + b) -> (c/a) \ln|ax+b|
        if (origPart.includes('\\frac')) {
          let s0 = cleanLatex(origPart);
          let sg = 1;
          if (s0.startsWith('+')) s0 = s0.slice(1).trim();
          else if (s0.startsWith('-')) { sg = -1; s0 = s0.slice(1).trim(); }
          if (s0.startsWith('\\frac')) {
            let cur = 5;
            while (s0[cur] === ' ') cur++;
            const gN = findBalancedGroup(s0, cur, '{', '}');
            if (gN) {
              cur = gN.endIdx;
              while (s0[cur] === ' ') cur++;
              const gD = findBalancedGroup(s0, cur, '{', '}');
              if (gD && s0.slice(gD.endIdx).trim() === '') {
                const cNum = parseCoeffString(gN.content);
                const denPoly = parseToPoly(gD.content, v);
                const maxDeg = denPoly.reduce((m, t) => Math.max(m, t.exp.toNumber()), 0);
                const minDeg = denPoly.reduce((m, t) => Math.min(m, t.exp.toNumber()), 0);
                if (maxDeg === 1 && minDeg >= 0 && denPoly.every((t) => t.exp.isInteger())) {
                  const aTerm = denPoly.find((t) => t.exp.equals(new Frac(1n, 1n)));
                  if (aTerm) {
                    const signedC = sg < 0 ? cNum.neg() : cNum;
                    const outCoeff = signedC.div(aTerm.coeff);
                    const pref = formatCoeffPrefix(outCoeff.abs(), idx === 0, outCoeff.isNegative());
                    const linFmt = formatAntiderivative(denPoly, v, false);
                    pieces.push({
                      latex: `${pref.latex}\\ln\\left|${linFmt.latex}\\right|`,
                      keys: [...pref.keys, 'l', 'n', '|', ...linFmt.keystrokes, 'ArrowRight'],
                      evalAntideriv: (x) => outCoeff.toNumber() * Math.log(Math.abs(evalPoly(denPoly, x)))
                    });
                    continue;
                  }
                }
              }
            }
          }
        }

        throw new Error('Unsupported term');
      }

      if (pieces.length > 0) {
        let fullLatex = pieces.map((p) => p.latex).join('');
        const fullKeys = pieces.flatMap((p) => p.keys);
        if (!hasPlusCOutside) { fullLatex += '+C'; fullKeys.push('+', 'C'); }
        return {
          ok: true,
          kind: 'indefinite',
          variable: v,
          integrand: spec.integrand,
          latex: fullLatex,
          display: fullLatex,
          keystrokes: fullKeys,
          evaluate: (x) => pieces.reduce((s, p) => s + p.evalAntideriv(x), 0),
          steps: [
            `Tách và rút gọn từng hạng tử nguyên hàm cơ bản (lũy thừa, sin/cos, eˣ, 1/x)`,
            `Kết quả nguyên hàm: ${fullLatex}${hasPlusCOutside ? ' + C' : ''}`
          ]
        };
      }
    } catch (_) {}

    return { ok: false, reason: 'Ngoài dạng nguyên hàm cơ bản' };
  }

  // =========================================================================
  // 4. Choice Matching Helpers (Numeric, Symbolic Antiderivative, Multi-Integral)
  // =========================================================================
  function stripMarkdownMathDelimiters(str) {
    if (!str) return '';
    const mathMatches = Array.from(String(str).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    if (mathMatches.length === 1 && String(str).replace(/\$[^$]+\$/g, '').trim().length < 5) {
      return mathMatches[0].trim();
    }
    return String(str).replace(/\$/g, '').trim();
  }

  /**
   * Evaluates a single choice as a number — including choices containing 1 or more definite integrals
   * (with optional front factors like \frac{\pi}{8} or sums \int_a^b ... dx + \int_b^c ... dx, and optional customFns!).
   */
  function evalChoiceAsNumber(choiceText, customFns = {}) {
    try {
      let s = stripMarkdownMathDelimiters(choiceText);
      const eq = s.match(/^[a-zA-Z]\s*=\s*(.+)$/);
      if (eq) s = eq[1];
      return compileGeneralMathFn(s, [], customFns)({});
    } catch (_) {
      try {
        let s = cleanLatex(stripMarkdownMathDelimiters(choiceText));
        if (!s.includes('\\int')) return NaN;
        s = s.replace(/^[=:\s]+/, '').trim();

        let guard = 0;
        while (s.includes('\\int') && guard++ < 10) {
          const intPos = s.indexOf('\\int');
          let cur = intPos + 4;
          const skipSp = () => { while (cur < s.length && s[cur] === ' ') cur++; };
          let loStr = null, hiStr = null;
          for (let k = 0; k < 2; k++) {
            skipSp();
            if (s[cur] === '_' || s[cur] === '^') {
              const kind = s[cur++];
              skipSp();
              if (s[cur] === '{') {
                const grp = findBalancedGroup(s, cur, '{', '}');
                if (!grp) return NaN;
                if (kind === '_') loStr = grp.content.trim();
                else hiStr = grp.content.trim();
                cur = grp.endIdx;
              } else {
                const m = s.slice(cur).match(/^(?:[+-]?\s*\\[a-zA-Z]+|[+-]?[a-zA-Z0-9.]+)/);
                if (!m) return NaN;
                if (kind === '_') loStr = m[0];
                else hiStr = m[0];
                cur += m[0].length;
              }
            }
          }
          if (loStr === null || hiStr === null) return NaN;

          // Scan forward to matching differential d<var> at parenthesis depth 0
          let depth = 0;
          let diffEnd = -1;
          let diffStart = -1;
          let intVar = null;
          for (let j = cur; j < s.length; j++) {
            const ch = s[j];
            if ('({['.includes(ch)) depth++;
            else if (')}]'.includes(ch)) depth = Math.max(0, depth - 1);
            if (depth === 0 && ch === 'd' && /[a-zA-Z]/.test(s[j + 1] || '') && !/[a-zA-Z]/.test(s[j - 1] || '') && !/[a-zA-Z]/.test(s[j + 2] || '')) {
              diffStart = j;
              intVar = s[j + 1];
              diffEnd = j + 2;
              break;
            }
          }
          if (diffEnd === -1 || !intVar) return NaN;

          let integrand = s.slice(cur, diffStart).replace(/[\s*]+$/, '').trim();
          if (!integrand || integrand === '+') integrand = '1';
          if (integrand === '-') integrand = '-1';

          const aVal = compileGeneralMathFn(loStr, [], customFns)({});
          const bVal = compileGeneralMathFn(hiStr, [], customFns)({});
          const fn = compileGeneralMathFn(integrand, [intVar], customFns);
          const bps = extractAbsBreakpoints(integrand, intVar, Math.min(aVal, bVal), Math.max(aVal, bVal));
          const val = piecewiseSmoothIntegrate((v) => fn({ [intVar]: v }), aVal, bVal, bps, 40);
          if (!Number.isFinite(val)) return NaN;

          const safeValStr = Math.abs(val) < 1e-11 ? '0' : val.toFixed(12);
          s = `${s.slice(0, intPos)}(${safeValStr})${s.slice(diffEnd)}`;
        }

        return compileGeneralMathFn(s, [], customFns)({});
      } catch (_) {
        return NaN;
      }
    }
  }

  function doesChoiceMatchAntiderivative(choiceLatex, variable, targetEvalFn) {
    try {
      let cleaned = cleanLatex(stripMarkdownMathDelimiters(choiceLatex))
        .replace(/[+ -]*C\s*$/i, '')
        .replace(/^\s*=\s*/, '')
        .trim();
      if (!cleaned) return false;
      const fn = compileGeneralMathFn(cleaned, [variable]);
      const posPts = [1.31, 2.17, 2.89];
      const posDiffs = posPts.map((v) => fn({ [variable]: v }) - targetEvalFn(v));
      if (posDiffs.some((d) => !Number.isFinite(d))) return false;
      if (Math.max(...posDiffs) - Math.min(...posDiffs) >= 1e-4) return false;
      // Distinguish \ln|x| from \ln(x) by also checking negative points whenever targetEvalFn is finite there!
      const negPts = [-2.17, -1.31];
      if (negPts.every((v) => Number.isFinite(targetEvalFn(v)))) {
        const negVals = negPts.map((v) => fn({ [variable]: v }));
        if (negVals.some((val) => !Number.isFinite(val))) return false;
        const negDiffs = negPts.map((v, i) => negVals[i] - targetEvalFn(v));
        if (Math.max(...negDiffs) - Math.min(...negDiffs) >= 1e-4) return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function findChoiceIndexByNumber(choices, targetVal, tol = 1e-3, customFns = {}, preferredDiffVar = null) {
    if (!Array.isArray(choices) || !Number.isFinite(targetVal)) return -1;
    const matches = [];
    choices.forEach((ch, idx) => {
      const raw = ch.content || ch.latex || '';
      const cVal = evalChoiceAsNumber(raw, customFns);
      if (Number.isFinite(cVal)) {
        const err = Math.abs(cVal - targetVal);
        if (err <= tol) {
          const hasPreferredDiff = preferredDiffVar ? new RegExp(`d${preferredDiffVar}\\b`).test(cleanLatex(raw)) : false;
          matches.push({ idx, err, hasPreferredDiff });
        }
      }
    });
    if (matches.length === 0) return -1;
    matches.sort((a, b) => {
      if (a.hasPreferredDiff !== b.hasPreferredDiff && Math.abs(a.err - b.err) < 1e-5) {
        return a.hasPreferredDiff ? -1 : 1;
      }
      return a.err - b.err;
    });
    return matches[0].idx;
  }

  // =========================================================================
  // 5. Specialized Solvers for All 25 Toán 12 Exercises + Quizzes + Unit Tests
  // =========================================================================

  /**
   * Extract function definitions like f(x) = ..., g(x) = ..., y = ... from Perseus Markdown.
   */
  function extractFunctionDefs(markdown) {
    const defs = [];
    const mathBlocks = Array.from(String(markdown).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of mathBlocks) {
      const cleaned = cleanLatex(blk);
      const m = cleaned.match(/^([fghyFGHkK])\s*(?:\(\s*([a-zA-Z])\s*\))?\s*=\s*(.+)$/);
      if (m) {
        const name = m[1];
        const variable = m[2] || 'x';
        const expr = m[3].trim();
        if (!expr.includes('\\int') && expr !== '?') {
          try {
            const fn = compileGeneralMathFn(expr, [variable]);
            defs.push({ name, variable, expr, fn: (v) => fn({ [variable]: v }) });
          } catch (_) {}
        }
      }
    }
    return defs;
  }

  /**
   * Extract explicit derivative definitions like f'(x) = ..., g^{\prime}(x) = ..., y' = ...
   */
  function extractDerivativeDefs(markdown) {
    const defs = [];
    const mathBlocks = Array.from(String(markdown).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of mathBlocks) {
      const cleaned = cleanLatex(blk);
      const m = cleaned.match(
        /^([fghyFGH])\s*(?:\\prime|'|'\s*|\^\{\s*\\prime\s*\}|\^\\prime)\s*(?:\(\s*([a-zA-Z])\s*\))?\s*=\s*(.+)$/
      );
      if (m) {
        const name = m[1];
        const variable = m[2] || 'x';
        const expr = m[3].trim();
        try {
          const fn = compileGeneralMathFn(expr, [variable]);
          defs.push({ name, variable, expr, fn: (v) => fn({ [variable]: v }) });
        } catch (_) {}
      }
    }
    return defs;
  }

  /**
   * Find roots of h(x) = 0 on [lo, hi] via dense scan + bisection refinement.
   */
  function findRootsOnInterval(hFn, lo = -25, hi = 25, steps = 4000) {
    const roots = [];
    const dx = (hi - lo) / steps;
    let prevPrevX = lo;
    let prevPrevY = hFn(lo);
    let prevX = lo;
    let prevY = prevPrevY;

    if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-7) {
      roots.push(prevX);
    }

    for (let i = 1; i <= steps; i++) {
      const curX = lo + i * dx;
      const curY = hFn(curX);

      if (Number.isFinite(curY) && Math.abs(curY) < 1e-7) {
        roots.push(curX);
      } else if (!Number.isFinite(prevY) && Number.isFinite(curY)) {
        let bad = prevX, good = curX;
        for (let it = 0; it < 50; it++) {
          const mid = 0.5 * (bad + good);
          if (Number.isFinite(hFn(mid))) good = mid;
          else bad = mid;
        }
        if (Math.abs(hFn(good)) < 1e-4) roots.push(good);
      } else if (Number.isFinite(prevY) && !Number.isFinite(curY)) {
        let good = prevX, bad = curX;
        for (let it = 0; it < 50; it++) {
          const mid = 0.5 * (good + bad);
          if (Number.isFinite(hFn(mid))) good = mid;
          else bad = mid;
        }
        if (Math.abs(hFn(good)) < 1e-4) roots.push(good);
      } else if (Number.isFinite(prevY) && Number.isFinite(curY) && prevY * curY < 0) {
        // Guard against sign jump across vertical asymptote (pole)
        if (Math.abs(prevY) < 1e3 && Math.abs(curY) < 1e3 && Math.abs(curY - prevY) < 1e3) {
          let a = prevX, b = curX, fa = prevY;
          let pole = false;
          for (let it = 0; it < 55; it++) {
            const mid = 0.5 * (a + b);
            const fm = hFn(mid);
            if (!Number.isFinite(fm) || Math.abs(fm) > 1e5) { pole = true; break; }
            if (Math.abs(fm) < 1e-13) { a = b = mid; break; }
            if (fa * fm <= 0) b = mid;
            else { a = mid; fa = fm; }
          }
          const r = 0.5 * (a + b);
          if (!pole && Number.isFinite(hFn(r)) && Math.abs(hFn(r)) < 1e-5) roots.push(r);
        }
      } else if (
        i >= 2 &&
        Number.isFinite(prevPrevY) &&
        Number.isFinite(prevY) &&
        Number.isFinite(curY) &&
        Math.abs(prevY) < 0.05 &&
        Math.abs(prevY) <= Math.abs(prevPrevY) &&
        Math.abs(prevY) <= Math.abs(curY)
      ) {
        // Tangent / even-multiplicity root (e.g. cos(x) = -cos(x)+2 -> 2cos(x)-2 touches 0 without sign change!)
        let a = prevPrevX, b = curX;
        const phi = 0.6180339887498949;
        let c = b - phi * (b - a);
        let d = a + phi * (b - a);
        let fc = Math.abs(hFn(c));
        let fd = Math.abs(hFn(d));
        for (let it = 0; it < 48; it++) {
          if (fc < fd) {
            b = d; d = c; fd = fc;
            c = b - phi * (b - a);
            fc = Math.abs(hFn(c));
          } else {
            a = c; c = d; fc = fd;
            d = a + phi * (b - a);
            fd = Math.abs(hFn(d));
          }
        }
        const r = 0.5 * (a + b);
        if (Number.isFinite(hFn(r)) && Math.abs(hFn(r)) < 1e-6) roots.push(r);
      }

      prevPrevX = prevX;
      prevPrevY = prevY;
      prevX = curX;
      prevY = curY;
    }

    roots.sort((a, b) => a - b);
    const unique = [];
    for (const r of roots) {
      if (unique.length === 0 || Math.abs(r - unique[unique.length - 1]) > 1e-4) {
        unique.push(r);
      }
    }
    return unique;
  }

  /**
   * Snap floating point coordinate to nearby exact rational if within 1e-5 (e.g. 0.9999999 -> 1, 2.333333 -> 7/3).
   */
  function snapNearRational(x) {
    const f = floatToFrac(x, 120, 1e-5);
    return f ? f.toNumber() : x;
  }

  /**
   * Test whether xVal is an interior critical point of f (f'(x)=0, corner, cusp, or vertical tangent),
   * strictly excluding points outside domain or vertical asymptotes.
   */
  function isCriticalPointOfFn(f, xVal) {
    const fx = f(xVal);
    if (!Number.isFinite(fx) || Math.abs(fx) > 1e8) return false;
    // Must be defined on a small two-sided neighborhood and continuous at xVal
    const fMinus = f(xVal - 1e-6);
    const fPlus = f(xVal + 1e-6);
    if (!Number.isFinite(fMinus) || !Number.isFinite(fPlus)) return false;
    if (Math.abs(fPlus - fx) > 0.05 * (1 + Math.abs(fx)) || Math.abs(fx - fMinus) > 0.05 * (1 + Math.abs(fx))) {
      return false;
    }

    const d5 = (f(xVal + 1e-5) - f(xVal - 1e-5)) / 2e-5;
    const d6 = (fPlus - fMinus) / 2e-6;
    const d7 = (f(xVal + 1e-7) - f(xVal - 1e-7)) / 2e-7;
    const leftD = (fx - fMinus) / 1e-6;
    const rightD = (fPlus - fx) / 1e-6;

    const isZeroDeriv = Number.isFinite(d6) && Math.abs(d6) < 1e-3 && Math.abs(rightD - leftD) < 1e-2;
    const isCornerOrCusp = !Number.isFinite(d6) || Math.abs(rightD - leftD) > 1e-2;
    const isVerticalTangent =
      Number.isFinite(d7) &&
      Number.isFinite(d5) &&
      Math.abs(d7) > 150 &&
      Math.abs(d7) > 3.5 * Math.abs(d5);

    return isZeroDeriv || isCornerOrCusp || isVerticalTangent;
  }

  /**
   * Comprehensive critical point finder on (lo, hi): catches smooth zeros of f', corners |x-a|,
   * cusps (x-a)^{2/3}, AND odd vertical tangents (x-a)^{1/3}, while rejecting vertical asymptotes!
   */
  function findCriticalPointsOnInterval(f, lo = -20, hi = 20, steps = 4000) {
    const deriv = (x) => (f(x + 1e-6) - f(x - 1e-6)) / 2e-6;
    const raw = [];
    const dx = (hi - lo) / steps;

    let prevX = lo + 1e-7;
    let prevD = deriv(prevX);

    for (let i = 1; i <= steps; i++) {
      const curX = i === steps ? hi - 1e-7 : lo + i * dx;
      const curD = deriv(curX);

      if (Number.isFinite(curD) && Math.abs(curD) < 1e-4) {
        const s = snapNearRational(curX);
        if (s > lo + 1e-7 && s < hi - 1e-7 && isCriticalPointOfFn(f, s)) raw.push(s);
      } else if (Number.isFinite(prevD) && Number.isFinite(curD) && prevD * curD <= 0) {
        // Bisect sign change of derivative — works for smooth zeros, corners, AND cusps!
        let a = prevX, b = curX, da = prevD;
        for (let it = 0; it < 55; it++) {
          const mid = 0.5 * (a + b);
          const dm = deriv(mid);
          if (!Number.isFinite(dm)) break;
          if (Math.abs(dm) < 1e-12) { a = b = mid; break; }
          if (da * dm <= 0) b = mid;
          else { a = mid; da = dm; }
        }
        const cand = snapNearRational(0.5 * (a + b));
        if (cand > lo + 1e-7 && cand < hi - 1e-7 && isCriticalPointOfFn(f, cand)) {
          raw.push(cand);
        }
      } else if (Number.isFinite(curD) && Math.abs(curD) > 40) {
        // Check nearby snapped rational for odd vertical tangent (e.g. x^{1/3} at x=0)
        const cand = snapNearRational(curX);
        if (cand > lo + 1e-7 && cand < hi - 1e-7 && isCriticalPointOfFn(f, cand)) {
          raw.push(cand);
        }
      }

      prevX = curX;
      prevD = curD;
    }

    // Also test integer & half-integer points in (lo, hi) directly for exact corners/cusps/tangents
    for (let k = Math.ceil(lo * 2); k <= Math.floor(hi * 2); k++) {
      const x = k / 2;
      if (x > lo + 1e-7 && x < hi - 1e-7 && isCriticalPointOfFn(f, x)) {
        raw.push(x);
      }
    }

    raw.sort((a, b) => a - b);
    const unique = [];
    for (const r of raw) {
      if (unique.length === 0 || Math.abs(r - unique[unique.length - 1]) > 1e-3) {
        unique.push(r);
      }
    }
    return unique;
  }

  /**
   * Scan natural domain transitions (finite <-> NaN/Infinity) to find exact finite domain endpoints
   * (like x = ±2 for \sqrt{4 - x^2}) and detect interior vertical asymptotes (like 1/(x-1)).
   */
  function analyzeDomainBoundaries(f, lo = -40, hi = 40, steps = 5000) {
    const endpoints = [];
    let unboundedAbove = false;
    let unboundedBelow = false;
    const dx = (hi - lo) / steps;

    let prevX = lo;
    let prevY = f(prevX);

    for (let i = 1; i <= steps; i++) {
      const curX = lo + i * dx;
      const curY = f(curX);
      const prevFin = Number.isFinite(prevY) && Math.abs(prevY) < 1e9;
      const curFin = Number.isFinite(curY) && Math.abs(curY) < 1e9;

      if (prevFin !== curFin) {
        let good = prevFin ? prevX : curX;
        let bad = prevFin ? curX : prevX;
        let yMidStage = f(good);
        for (let it = 0; it < 55; it++) {
          const mid = 0.5 * (good + bad);
          const ym = f(mid);
          if (Number.isFinite(ym) && Math.abs(ym) < 1e9) {
            good = mid;
            if (it === 25) yMidStage = ym;
          } else {
            bad = mid;
          }
        }
        const yNear = f(good);
        if (Math.abs(yNear) > 50 && Math.abs(yNear) > 2.5 * Math.abs(yMidStage)) {
          if (yNear > 0) unboundedAbove = true;
          if (yNear < 0) unboundedBelow = true;
        } else {
          const snapped = snapNearRational(good);
          const ySnap = f(snapped);
          endpoints.push(Number.isFinite(ySnap) ? snapped : good);
        }
      } else if (prevFin && curFin && prevY * curY < 0 && Math.abs(curY - prevY) > 200) {
        // Pole jumping across grid cell without hitting exact pole
        unboundedAbove = true;
        unboundedBelow = true;
      }

      prevX = curX;
      prevY = curY;
    }

    return { endpoints, unboundedAbove, unboundedBelow };
  }

  /**
   * Parse interval choice like "(-1; 1)", "(-\infty; -2)", "(1; +\infty)", "[-2; 3]".
   */
  function parseIntervalChoice(choiceStr) {
    const s = cleanLatex(stripMarkdownMathDelimiters(choiceStr));
    const m = s.match(/^[([[]\s*([^;,]+)\s*[;,]\s*([^)\]]+)\s*[)\]]$/);
    if (!m) return null;
    try {
      const lo = evalConstantLatex(m[1].trim());
      const hi = evalConstantLatex(m[2].trim());
      if (Number.isNaN(lo) || Number.isNaN(hi) || !(hi > lo)) return null;
      return { lo, hi };
    } catch (_) {
      return null;
    }
  }

  /**
   * CH1 Solver: Critical points, Local extrema, Global extrema on [a,b] or R, Continuity, & Monotonicity.
   */
  function findChoiceIndexByCount(choices, count) {
    if (!Array.isArray(choices) || choices.length === 0) return -1;
    const numIdx = findChoiceIndexByNumber(choices, count, 1e-3);
    if (numIdx !== -1) return numIdx;
    const viWords = {
      0: ['không', '0', 'không có'],
      1: ['một', '1'],
      2: ['hai', '2'],
      3: ['ba', '3'],
      4: ['bốn', '4'],
      5: ['năm', '5'],
      6: ['sáu', '6']
    };
    const targets = viWords[count] || [String(count)];
    return choices.findIndex((ch) => {
      const txt = stripMarkdownMathDelimiters(ch.content || ch.latex || ch.text || '')
        .toLowerCase()
        .replace(/[.*?!,;()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      return targets.includes(txt);
    });
  }

  function solveChapter1Extrema(rawContent, choices, multipleSelect, slug, widgetType) {
    if (!rawContent) return null;
    const lowerTxt = rawContent.toLowerCase().replace(/\*/g, '').replace(/[\u2018\u2019\u2032]/g, "'");

    // Parse closed interval [a; b] or [a, b], two-sided a <= x <= b / a < x < b, OR one-sided x < c, x > c
    let domLo = -20;
    let domHi = 20;
    let hasClosedInterval = false;
    let hasOpenInterval = false;
    let hasOneSidedBound = false;

    const bracketDom = rawContent.match(/\[\s*([^;\],$]+)\s*[;,]\s*([^\]$]+)\s*\]/);
    if (bracketDom) {
      try {
        domLo = evalConstantLatex(bracketDom[1]);
        domHi = evalConstantLatex(bracketDom[2]);
        hasClosedInterval = Number.isFinite(domLo) && Number.isFinite(domHi);
      } catch (_) {}
    } else {
      const cleanedRaw = cleanLatex(rawContent).replace(/\$/g, ' ');
      const boundAtom = '(?:[+-]?\\s*(?:\\\\frac\\{[^}]+\\}\\{[^}]+\\}|\\d+(?:\\.\\d+)?\\s*\\\\pi|\\\\pi|\\d+(?:\\.\\d+)?))';
      const closedIneq = cleanedRaw.match(
        new RegExp(`(${boundAtom})\\s*(?:\\\\leq|\\\\le|<=|≤)\\s*[a-zA-Z]\\s*(?:\\\\leq|\\\\le|<=|≤)\\s*(${boundAtom})`)
      );
      if (closedIneq) {
        try {
          domLo = evalConstantLatex(closedIneq[1]);
          domHi = evalConstantLatex(closedIneq[2]);
          hasClosedInterval = Number.isFinite(domLo) && Number.isFinite(domHi);
        } catch (_) {}
      } else {
        const openIneq = cleanedRaw.match(
          new RegExp(`(${boundAtom})\\s*<\\s*[a-zA-Z]\\s*<\\s*(${boundAtom})`)
        );
        if (openIneq) {
          try {
            domLo = evalConstantLatex(openIneq[1]);
            domHi = evalConstantLatex(openIneq[2]);
            hasOpenInterval = Number.isFinite(domLo) && Number.isFinite(domHi);
          } catch (_) {}
        } else {
          // One-sided domain restriction: "với $x < 3$", "với $x > 0$", "với $x \le 5$", "với $x \ge 1$"
          const ltM = cleanedRaw.match(/(?:với|cho|trên)\s+[a-zA-Z]\s*(?:<|\\le[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/i);
          const gtM = cleanedRaw.match(/(?:với|cho|trên)\s+[a-zA-Z]\s*(?:>|\\ge[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/i);
          if (ltM) {
            try {
              const v = evalConstantLatex(ltM[1]);
              if (Number.isFinite(v)) { domHi = v; hasOneSidedBound = true; }
            } catch (_) {}
          }
          if (gtM) {
            try {
              const v = evalConstantLatex(gtM[1]);
              if (Number.isFinite(v)) { domLo = v; hasOneSidedBound = true; }
            } catch (_) {}
          }
        }
      }
    }

    // 0. EVT Continuity Conceptual Question ("Hàm số nào dưới đây chắc chắn có GTLN và GTNN trên đoạn [a; b]?" / "liên tục trên đoạn")
    const defs = extractFunctionDefs(rawContent);
    const derivDefs = extractDerivativeDefs(rawContent);

    if (
      defs.length === 0 &&
      derivDefs.length === 0 &&
      hasClosedInterval &&
      Array.isArray(choices) &&
      choices.length > 0 &&
      ((lowerTxt.includes('giá trị lớn nhất') && lowerTxt.includes('giá trị nhỏ nhất')) || lowerTxt.includes('liên tục'))
    ) {
      const contIndices = [];
      choices.forEach((ch, idx) => {
        const raw = stripMarkdownMathDelimiters(ch.content || ch.latex || '');
        const cleaned = cleanLatex(raw);
        const eq = cleaned.match(/^(?:[a-zA-Z]\s*\(\s*([a-zA-Z])\s*\)|y)\s*=\s*(.+)$/);
        const vName = eq ? eq[1] || 'x' : 'x';
        const expr = eq ? eq[2].trim() : cleaned;
        try {
          const fn = compileGeneralMathFn(expr, [vName]);
          const evalAt = (x) => fn({ [vName]: x });
          let ok = true;
          const N = 2400;
          let prevY = evalAt(domLo);
          if (!Number.isFinite(prevY) || Math.abs(prevY) > 1e6) ok = false;
          for (let k = 1; k <= N && ok; k++) {
            const x = domLo + ((domHi - domLo) * k) / N;
            const y = evalAt(x);
            if (!Number.isFinite(y) || Math.abs(y) > 1e6) { ok = false; break; }
            if (Math.abs(y - prevY) > 50 * (1 + Math.min(Math.abs(y), Math.abs(prevY)))) { ok = false; break; }
            prevY = y;
          }
          // Also check exact rational points p/q with q <= 12 inside [domLo, domHi]
          for (let q = 1; q <= 12 && ok; q++) {
            for (let p = Math.ceil(domLo * q); p <= Math.floor(domHi * q); p++) {
              const y = evalAt(p / q);
              if (!Number.isFinite(y) || Math.abs(y) > 1e6) { ok = false; break; }
            }
          }
          if (ok) contIndices.push(idx);
        } catch (_) {}
      });

      if (contIndices.length > 0) {
        return {
          ok: true,
          action: multipleSelect ? 'multi_radio' : 'radio',
          choiceIndices: contIndices,
          choiceIndex: contIndices[0],
          steps: [
            `Theo Định lý GTLN - GTNN (Weierstrass), hàm số liên tục trên đoạn [${domLo}; ${domHi}] chắc chắn đạt GTLN và GTNN`,
            `Kiểm tra tính xác định và liên tục trên [${domLo}; ${domHi}] → Chọn đáp án ${contIndices.map((i) => String.fromCharCode(65 + i)).join(', ')}`
          ]
        };
      }
    }

    // 0b. Questions giving explicit derivative f'(x) = ... (Monotonicity, Extrema count, Local extrema locations)
    if (derivDefs.length > 0 && defs.length === 0) {
      const dDef = derivDefs[0];
      const df = dDef.fn;

      // Monotonicity from f'(x)
      if ((lowerTxt.includes('đồng biến') || lowerTxt.includes('nghịch biến')) && Array.isArray(choices) && choices.length > 0) {
        const wantInc = lowerTxt.includes('đồng biến') && !lowerTxt.includes('nghịch biến');
        const valid = [];
        choices.forEach((ch, idx) => {
          const iv = parseIntervalChoice(ch.content || ch.latex || '');
          if (!iv) return;
          const a = Math.max(iv.lo, -35);
          const b = Math.min(iv.hi, 35);
          if (!(b > a)) return;
          let allNonWrong = true;
          let strictCount = 0;
          const M = 60;
          for (let k = 1; k < M; k++) {
            const x = a + ((b - a) * k) / M;
            const val = df(x);
            if (!Number.isFinite(val)) { allNonWrong = false; break; }
            if (wantInc) {
              if (val < -1e-9) { allNonWrong = false; break; }
              if (val > 1e-7) strictCount++;
            } else {
              if (val > 1e-9) { allNonWrong = false; break; }
              if (val < -1e-7) strictCount++;
            }
          }
          if (allNonWrong && strictCount >= Math.floor(M * 0.8)) {
            valid.push({ idx, span: (Number.isFinite(iv.hi) ? iv.hi : 1000) - (Number.isFinite(iv.lo) ? iv.lo : -1000) });
          }
        });
        if (valid.length > 0) {
          valid.sort((a, b) => b.span - a.span);
          const indices = valid.map((v) => v.idx);
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndices: indices,
            choiceIndex: indices[0],
            steps: [
              `Xét dấu đạo hàm ${dDef.name}'(${dDef.variable}) = ${dDef.expr}`,
              `Hàm số ${wantInc ? 'đồng biến khi f\'(x) ≥ 0' : 'nghịch biến khi f\'(x) ≤ 0'} → Chọn đáp án ${String.fromCharCode(65 + indices[0])}`
            ]
          };
        }
      }

      // Sign-changing roots of f'(x) -> Extrema count or Local Extrema locations
      const roots = findRootsOnInterval(df, -25, 25, 4000).map(snapNearRational);
      const localMaxX = [];
      const localMinX = [];
      for (const r of roots) {
        const eps = 1e-3;
        const dl = df(r - eps);
        const dr = df(r + eps);
        if (!Number.isFinite(dl) || !Number.isFinite(dr)) continue;
        if (dl > 1e-9 && dr < -1e-9) localMaxX.push(r);
        else if (dl < -1e-9 && dr > 1e-9) localMinX.push(r);
      }

      if (lowerTxt.includes('số điểm cực') || lowerTxt.includes('bao nhiêu điểm cực')) {
        const count =
          lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu')
            ? localMaxX.length
            : lowerTxt.includes('cực tiểu') && !lowerTxt.includes('cực đại')
              ? localMinX.length
              : localMaxX.length + localMinX.length;
        if (Array.isArray(choices) && choices.length > 0) {
          const idx = findChoiceIndexByCount(choices, count);
          if (idx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: idx,
              steps: [
                `Tìm nghiệm bội lẻ (đổi dấu) của ${dDef.name}'(${dDef.variable}) = ${dDef.expr}`,
                `Số điểm cực trị tương ứng là ${count}`
              ]
            };
          }
        } else {
          const s = String(count);
          return {
            ok: true,
            action: 'input',
            latex: s,
            plainNumeric: s,
            keystrokes: s.split(''),
            steps: [`Số nghiệm đổi dấu của đạo hàm ${dDef.expr} là ${count}`]
          };
        }
      }

      if (lowerTxt.includes('cực đại') || lowerTxt.includes('cực tiểu')) {
        const wantMax = lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu');
        const targetList = wantMax ? localMaxX : localMinX;
        if (Array.isArray(choices) && choices.length > 0) {
          const sel = [];
          for (const xVal of targetList) {
            const idx = findChoiceIndexByNumber(choices, xVal, 1e-3);
            if (idx !== -1 && !sel.includes(idx)) sel.push(idx);
          }
          if (sel.length === 0) {
            const noneIdx = choices.findIndex((c) => (c.content || c.latex || '').toLowerCase().includes('không'));
            if (noneIdx !== -1) sel.push(noneIdx);
          }
          if (sel.length > 0) {
            return {
              ok: true,
              action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndices: sel,
              choiceIndex: sel[0],
              steps: [`Xét sự đổi dấu của f'(x) = ${dDef.expr} → đạt ${wantMax ? 'cực đại' : 'cực tiểu'} tại x = ${targetList.join(', ')}`]
            };
          }
        } else if (targetList.length > 0) {
          const sym = numberToExactSymbolic(targetList[0], true, 3);
          if (sym) return { ok: true, action: 'input', ...sym, steps: [`Đạo hàm đổi dấu tại x = ${sym.latex}`] };
        }
      }
    }

    if (defs.length === 0) return null;
    const fDef = defs[0];
    const f = fDef.fn;

    // 0c. Monotonicity given f(x) ("đồng biến trên khoảng" / "nghịch biến trên khoảng")
    if ((lowerTxt.includes('đồng biến') || lowerTxt.includes('nghịch biến')) && Array.isArray(choices) && choices.length > 0) {
      const wantInc = lowerTxt.includes('đồng biến') && !lowerTxt.includes('nghịch biến');
      const valid = [];
      choices.forEach((ch, idx) => {
        const iv = parseIntervalChoice(ch.content || ch.latex || '');
        if (!iv) return;
        const a = Math.max(iv.lo, -30);
        const b = Math.min(iv.hi, 30);
        if (!(b > a)) return;
        const M = 64;
        let ok = true;
        let prevY = f(a + (b - a) * 1e-4);
        if (!Number.isFinite(prevY)) ok = false;
        for (let k = 1; k <= M && ok; k++) {
          const x = k === M ? b - (b - a) * 1e-4 : a + ((b - a) * k) / M;
          const y = f(x);
          if (!Number.isFinite(y) || Math.abs(y - prevY) > 1e4) { ok = false; break; }
          if (wantInc && !(y > prevY - 1e-12) || (!wantInc && !(y < prevY + 1e-12))) { ok = false; break; }
          if (Math.abs(y - prevY) < 1e-12) { ok = false; break; }
          prevY = y;
        }
        if (ok) {
          valid.push({ idx, span: (Number.isFinite(iv.hi) ? iv.hi : 1000) - (Number.isFinite(iv.lo) ? iv.lo : -1000) });
        }
      });
      if (valid.length > 0) {
        valid.sort((a, b) => b.span - a.span);
        const indices = valid.map((v) => v.idx);
        return {
          ok: true,
          action: multipleSelect ? 'multi_radio' : 'radio',
          choiceIndices: indices,
          choiceIndex: indices[0],
          steps: [
            `Xét chiều biến thiên của hàm số ${fDef.name}(${fDef.variable}) = ${fDef.expr}`,
            `Hàm số ${wantInc ? 'đồng biến' : 'nghịch biến'} trên khoảng đáp án ${String.fromCharCode(65 + indices[0])}`
          ]
        };
      }
    }

    // 1. Critical points ("điểm tới hạn" / "đạo hàm bằng 0 hoặc không xác định")
    if (
      slug === 'find-critical-points' ||
      lowerTxt.includes('điểm tới hạn') ||
      lowerTxt.includes('đạo hàm của') ||
      lowerTxt.includes('đạo hàm bằng 0') ||
      lowerTxt.includes('bằng $0$ hoặc không xác định') ||
      lowerTxt.includes('bằng 0 hoặc không xác định')
    ) {
      const hasBound = hasClosedInterval || hasOpenInterval || hasOneSidedBound;
      const searchLo = hasBound ? domLo : -20;
      const searchHi = hasBound ? domHi : 20;

      // Check if asking COUNT ("có bao nhiêu điểm" / "số điểm")
      if (lowerTxt.includes('bao nhiêu điểm') || lowerTxt.includes('số điểm')) {
        const critPts = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);
        const count = critPts.length;
        if (Array.isArray(choices) && choices.length > 0) {
          const idx = findChoiceIndexByCount(choices, count);
          if (idx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: idx,
              steps: [
                `Tìm các điểm x thuộc TXĐ mà f'(x) = 0 hoặc không xác định: {${critPts.map((x) => Number(x.toFixed(4))).join('; ')}}`,
                `Tổng cộng có ${count} điểm tới hạn`
              ]
            };
          }
        } else {
          const s = String(count);
          return {
            ok: true,
            action: 'input',
            latex: s,
            plainNumeric: s,
            keystrokes: s.split(''),
            steps: [`Số điểm tới hạn của hàm số là ${count}`]
          };
        }
      }

      if (Array.isArray(choices) && choices.length > 0) {
        const selected = [];
        choices.forEach((ch, idx) => {
          const txt = (ch.content || ch.latex || '').toLowerCase();
          if (txt.includes('không có')) return;
          const xVal = evalChoiceAsNumber(ch.content || ch.latex || '');
          if (!Number.isFinite(xVal)) return;
          if (hasBound && (xVal <= domLo + 1e-7 || xVal >= domHi - 1e-7)) return;
          if (isCriticalPointOfFn(f, xVal)) selected.push(idx);
        });

        if (selected.length === 0) {
          const noneIdx = choices.findIndex((c) => (c.content || c.latex || '').toLowerCase().includes('không có'));
          if (noneIdx !== -1) selected.push(noneIdx);
        }
        if (selected.length > 0) {
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndices: selected,
            choiceIndex: selected[0],
            steps: [
              `Xét hàm số ${fDef.name}(${fDef.variable}) = ${fDef.expr}`,
              `Kiểm tra f'(c) = 0 hoặc đạo hàm không xác định (điểm nhọn, điểm gãy, tiếp tuyến đứng) trong TXĐ`,
              `Chọn đáp án: ${selected.map((i) => String.fromCharCode(65 + i)).join(', ')}`
            ]
          };
        }
      } else {
        const critPts = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);
        if (critPts.length > 0) {
          const sym = numberToExactSymbolic(critPts[0], true, 3);
          if (sym) {
            return {
              ok: true,
              action: 'input',
              latex: sym.latex,
              plainNumeric: sym.plainNumeric,
              keystrokes: sym.keystrokes,
              steps: [`Điểm tới hạn của ${fDef.expr} là x = ${sym.latex}`]
            };
          }
        }
      }
    }

    // 2. Local Extrema ("đạt cực đại" / "đạt cực tiểu" / "số điểm cực trị")
    if (
      slug === 'critical-numbers' ||
      lowerTxt.includes('cực đại') ||
      lowerTxt.includes('cực tiểu') ||
      lowerTxt.includes('điểm cực trị')
    ) {
      const searchLo = hasClosedInterval || hasOpenInterval ? domLo : -20;
      const searchHi = hasClosedInterval || hasOpenInterval ? domHi : 20;
      const critPts = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);

      const maxPts = [];
      const minPts = [];
      for (const c of critPts) {
        const fc = f(c);
        if (!Number.isFinite(fc)) continue;
        const eps = 1e-3;
        const fl = f(c - eps);
        const fr = f(c + eps);
        if (!Number.isFinite(fl) || !Number.isFinite(fr)) continue;
        if (fc > fl + 1e-10 && fc > fr + 1e-10) maxPts.push({ x: c, y: fc });
        if (fc < fl - 1e-10 && fc < fr - 1e-10) minPts.push({ x: c, y: fc });
      }

      if (lowerTxt.includes('số điểm cực') || lowerTxt.includes('bao nhiêu điểm cực')) {
        const count =
          lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu')
            ? maxPts.length
            : lowerTxt.includes('cực tiểu') && !lowerTxt.includes('cực đại')
              ? minPts.length
              : maxPts.length + minPts.length;
        if (Array.isArray(choices) && choices.length > 0) {
          const idx = findChoiceIndexByCount(choices, count);
          if (idx !== -1) {
            return { ok: true, action: 'radio', choiceIndex: idx, steps: [`Số điểm cực trị của hàm ${fDef.expr} là ${count}`] };
          }
        }
      }

      const wantMax = lowerTxt.includes('cực đại') && !lowerTxt.includes('cực tiểu');
      const asksValue = lowerTxt.includes('giá trị cực đại') || lowerTxt.includes('giá trị cực tiểu');
      const matchingExtrema = wantMax ? maxPts : minPts;

      if (Array.isArray(choices) && choices.length > 0) {
        if (matchingExtrema.length === 0) {
          const noneIdx = choices.findIndex((c) => (c.content || c.latex || '').toLowerCase().includes('không'));
          if (noneIdx !== -1) {
            return {
              ok: true,
              action: multipleSelect ? 'multi_radio' : 'radio',
              choiceIndices: [noneIdx],
              choiceIndex: noneIdx,
              steps: [`Hàm ${fDef.expr} không đổi dấu đạo hàm phù hợp → Không có cực trị tương ứng`]
            };
          }
        }
        const selected = [];
        for (const ext of matchingExtrema) {
          const target = asksValue ? ext.y : ext.x;
          const idx = findChoiceIndexByNumber(choices, target, 1e-3);
          if (idx !== -1 && !selected.includes(idx)) selected.push(idx);
        }
        if (selected.length > 0) {
          return {
            ok: true,
            action: multipleSelect ? 'multi_radio' : 'radio',
            choiceIndices: selected,
            choiceIndex: selected[0],
            steps: [
              `Xét các điểm tới hạn của ${fDef.expr}`,
              `Đạt ${wantMax ? 'cực đại' : 'cực tiểu'} tại x = ${matchingExtrema.map((e) => Number(e.x.toFixed(4))).join(', ')}`
            ]
          };
        }
      } else if (matchingExtrema.length > 0) {
        const ext = matchingExtrema[0];
        const target = asksValue ? ext.y : ext.x;
        const dec = detectRoundingDecimals(rawContent);
        const sym = dec !== null ? null : numberToExactSymbolic(target, true, 3, fDef.expr);
        const outLatex = dec !== null ? roundNumberHalfUp(target, dec) : sym.latex;
        const outPlain = dec !== null ? outLatex : sym.plainNumeric;
        const outKeys = dec !== null ? outLatex.split('') : sym.keystrokes;
        return {
          ok: true,
          action: 'input',
          latex: outLatex,
          plainNumeric: outPlain,
          keystrokes: outKeys,
          steps: [
            `Xét sự đổi dấu của đạo hàm hàm số ${fDef.expr}`,
            `Hàm số đạt ${wantMax ? 'cực đại' : 'cực tiểu'} tại x = ${Number(ext.x.toFixed(4))}, giá trị = ${Number(ext.y.toFixed(4))}`
          ]
        };
      }
    }

    // 3. Global Extrema ("giá trị lớn nhất" / "giá trị nhỏ nhất")
    if (
      slug === 'extreme-value-theorem' ||
      slug === 'extreme-values-from-graphs' ||
      lowerTxt.includes('giá trị lớn nhất') ||
      lowerTxt.includes('giá trị nhỏ nhất')
    ) {
      const wantMax = lowerTxt.includes('lớn nhất') && !lowerTxt.includes('nhỏ nhất');
      const asksXLocation =
        lowerTxt.includes('tại giá trị nào của') ||
        /giá trị(?:\s+nào)?\s+của\s*\$?[a-zA-Z]\$?/.test(lowerTxt) ||
        lowerTxt.includes('tại điểm x') ||
        lowerTxt.includes('tại x =') ||
        lowerTxt.includes('tại x=');

      const searchLo = hasClosedInterval ? domLo : -20;
      const searchHi = hasClosedInterval ? domHi : 20;
      const domInfo = hasClosedInterval
        ? { endpoints: [domLo, domHi], unboundedAbove: false, unboundedBelow: false }
        : analyzeDomainBoundaries(f, -40, 40, 5000);

      const cands = [...domInfo.endpoints];
      if (hasClosedInterval) cands.push(domLo, domHi);
      const crits = findCriticalPointsOnInterval(f, searchLo, searchHi, 4000);
      cands.push(...crits);
      for (let k = 0; k <= 1200; k++) {
        cands.push(searchLo + ((searchHi - searchLo) * k) / 1200);
      }

      let bestX = NaN;
      let bestY = wantMax ? -Infinity : Infinity;
      for (const x of cands) {
        if (hasClosedInterval && (x < domLo - 1e-9 || x > domHi + 1e-9)) continue;
        const y = f(x);
        if (!Number.isFinite(y)) continue;
        if (wantMax ? y > bestY : y < bestY) {
          bestY = y;
          bestX = x;
        }
      }

      if (!hasClosedInterval) {
        let noGlobalExtremum = wantMax ? domInfo.unboundedAbove : domInfo.unboundedBelow;
        for (const farX of [-200, -60, -25, 25, 60, 200]) {
          const fy = f(farX);
          if (Number.isFinite(fy)) {
            if (wantMax && fy > bestY + 0.1) noGlobalExtremum = true;
            if (!wantMax && fy < bestY - 0.1) noGlobalExtremum = true;
          }
        }
        // Horizontal asymptote never attained (e.g. 1/(x^2+1) -> infimum 0 as |x|->\infty, never reached!)
        if (!noGlobalExtremum && Number.isFinite(bestX) && Math.abs(bestX) > 19.5) {
          const signDir = bestX > 0 ? 1 : -1;
          const yFar1 = f(signDir * 50);
          const yFar2 = f(signDir * 150);
          if (Number.isFinite(yFar1) && Number.isFinite(yFar2)) {
            if (wantMax && yFar1 > bestY + 1e-9 && yFar2 > yFar1 + 1e-11) noGlobalExtremum = true;
            if (!wantMax && yFar1 < bestY - 1e-9 && yFar2 < yFar1 - 1e-11) noGlobalExtremum = true;
          }
        }

        if (noGlobalExtremum && Array.isArray(choices) && choices.length > 0) {
          const noneIdx = choices.findIndex((c) => (c.content || c.latex || '').toLowerCase().includes('không có'));
          if (noneIdx !== -1) {
            return {
              ok: true,
              action: 'radio',
              choiceIndex: noneIdx,
              steps: [`Hàm ${fDef.expr} không đạt ${wantMax ? 'GTLN' : 'GTNN'} hữu hạn trên miền xác định`]
            };
          }
        }
      }

      const targetVal = asksXLocation ? bestX : bestY;
      if (!Number.isFinite(targetVal)) return null;

      if (Array.isArray(choices) && choices.length > 0) {
        const idx = findChoiceIndexByNumber(choices, targetVal, 1e-2);
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [
              `Xét ${fDef.expr} ${hasClosedInterval ? `trên [${domLo}; ${domHi}]` : 'trên toàn tập xác định'}`,
              `Đạt ${wantMax ? 'GTLN' : 'GTNN'} bằng ${Number(bestY.toFixed(4))} tại x = ${Number(bestX.toFixed(4))}`
            ]
          };
        }
      } else {
        const dec = detectRoundingDecimals(rawContent);
        const sym = dec !== null ? null : numberToExactSymbolic(targetVal, true, 3, fDef.expr);
        const outLatex = dec !== null ? roundNumberHalfUp(targetVal, dec) : sym.latex;
        const outPlain = dec !== null ? outLatex : sym.plainNumeric;
        const outKeys = dec !== null ? outLatex.split('') : sym.keystrokes;
        return {
          ok: true,
          action: 'input',
          latex: outLatex,
          plainNumeric: outPlain,
          keystrokes: outKeys,
          steps: [
            `Xét ${fDef.expr} ${hasClosedInterval ? `trên [${domLo}; ${domHi}]` : 'trên tập xác định'}`,
            `Kết quả ${wantMax ? 'GTLN' : 'GTNN'}: ${outLatex}`
          ]
        };
      }
    }

    return null;
  }

  /**
   * CH3 Solver: Initial Value Problem f'(x) = expr, f(x0) = y0 -> find f(x1) OR full formula f(x)!
   */
  function solveInitialValueProblem(rawContent, choices = [], widgetType = 'expression') {
    if (!rawContent) return null;
    try {
      const cleaned = cleanLatex(rawContent).replace(/\$/g, ' ');
      const derivMatch = cleaned.match(
        /([fghyFGHsvSV])\s*(?:\\prime|'|'\s*|\^\{\s*\\prime\s*\}|\^\\prime)\s*\(\s*([a-zA-Z])\s*\)\s*=\s*([^,\n;]+?)(?:\s+v[àa]\s+|\s+biết\s+|\s+với\s+|\.\s+|\n|$)/i
      );
      if (!derivMatch) return null;

      const fnName = derivMatch[1];
      const variable = derivMatch[2];
      const derivExpr = derivMatch[3].replace(/\*\*/g, '').replace(/[.;,]+$/, '').trim();

      const withoutDeriv = cleaned.replace(derivMatch[0], ' ');
      // Match all fnName(arg) occurrences, with or without '= rhs'
      const callRegex = new RegExp(
        `${fnName}\\s*\\(\\s*([^)]+?)\\s*\\)(?:\\s*=\\s*(\\[\\[☃[^\\]]*\\]\\]|[^,;\n.?!]+))?`,
        'g'
      );

      let x0 = null;
      let y0 = null;
      let x1 = null;
      let asksFullFormula = false;

      for (const em of withoutDeriv.matchAll(callRegex)) {
        const argStr = em[1].trim();
        let rhs = (em[2] || '').trim().replace(/\s+(?:thì|Tính|tính|Tìm|tìm|Giá|giá).*$/, '').trim();

        if (rhs && !rhs.startsWith('[[☃') && rhs !== '?') {
          try {
            const parsedX0 = evalConstantLatex(argStr);
            const parsedY0 = evalConstantLatex(rhs);
            if (Number.isFinite(parsedX0) && Number.isFinite(parsedY0)) {
              x0 = parsedX0;
              y0 = parsedY0;
            }
          } catch (_) {}
        } else if (argStr === variable) {
          asksFullFormula = true;
        } else {
          try {
            const parsedX1 = evalConstantLatex(argStr);
            if (Number.isFinite(parsedX1)) x1 = parsedX1;
          } catch (_) {}
        }
      }

      if (x0 === null || y0 === null) return null;

      // Subcase A: Asking for full function formula f(x) = F(x) + C!
      if (asksFullFormula && x1 === null) {
        const antiRes = solveIntegralLatex(`\\int (${derivExpr}) d${variable}`, { hasPlusCOutside: true });
        if (antiRes && antiRes.ok && typeof antiRes.evaluate === 'function') {
          const baseAtX0 = antiRes.evaluate(x0);
          if (Number.isFinite(baseAtX0)) {
            const cVal = y0 - baseAtX0;
            if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
              const idx = choices.findIndex((ch) => {
                try {
                  let s = stripMarkdownMathDelimiters(ch.content || ch.latex || '');
                  const eq = s.match(/^(?:[a-zA-Z]\s*\(\s*[a-zA-Z]\s*\)|y)\s*=\s*(.+)$/);
                  if (eq) s = eq[1];
                  const fn = compileGeneralMathFn(s, [variable]);
                  return [0.7, 1.8].every((pt) => Math.abs(fn({ [variable]: pt }) - (antiRes.evaluate(pt) + cVal)) < 1e-4);
                } catch (_) {
                  return false;
                }
              });
              if (idx !== -1) {
                return {
                  ok: true,
                  action: 'radio',
                  choiceIndex: idx,
                  steps: [
                    `Nguyên hàm của ${derivExpr} là F(${variable}) = ${antiRes.latex} + C`,
                    `Thay ${fnName}(${x0}) = ${y0} tìm hằng số C → Chọn đáp án ${String.fromCharCode(65 + idx)}`
                  ]
                };
              }
            }

            let fullLatex = antiRes.latex;
            const fullKeys = [...antiRes.keystrokes];
            if (Math.abs(cVal) > 1e-9) {
              const cSym = numberToExactSymbolic(cVal, true, 3, rawContent);
              if (cSym) {
                if (cVal < 0) {
                  fullLatex += cSym.latex;
                  fullKeys.push(...cSym.keystrokes);
                } else {
                  fullLatex += `+${cSym.latex}`;
                  fullKeys.push('+', ...cSym.keystrokes);
                }
              }
            }
            return {
              ok: true,
              action: 'input',
              latex: fullLatex,
              plainNumeric: fullLatex,
              keystrokes: fullKeys,
              steps: [
                `Nguyên hàm của ${derivExpr} là F(${variable}) = ${antiRes.latex} + C`,
                `Từ ${fnName}(${x0}) = ${y0} ⇒ C = ${Number(cVal.toFixed(5))} ⇒ ${fnName}(${variable}) = ${fullLatex}`
              ]
            };
          }
        }
        return null;
      }

      if (x1 === null) return null;
      let ans = NaN;
      // Priority 1: Symbolic antiderivative F(x1) - F(x0) + y0 (handles singularities like 81/x^4 across x=0 AND large e^8!)
      try {
        const symAnti = solveIntegralLatex(`\\int (${derivExpr}) d${variable}`, { hasPlusCOutside: true });
        if (symAnti && symAnti.ok && typeof symAnti.evaluate === 'function') {
          const v0 = symAnti.evaluate(x0);
          const v1 = symAnti.evaluate(x1);
          if (Number.isFinite(v0) && Number.isFinite(v1)) {
            ans = y0 + (v1 - v0);
          }
        }
      } catch (_) {}
      // Priority 2: Numerical Gauss-Legendre integration fallback
      if (!Number.isFinite(ans)) {
        const df = compileGeneralMathFn(derivExpr, [variable]);
        const bps = extractAbsBreakpoints(derivExpr, variable, Math.min(x0, x1), Math.max(x0, x1));
        const delta = piecewiseSmoothIntegrate((v) => df({ [variable]: v }), x0, x1, bps, 48);
        ans = y0 + delta;
      }
      if (!Number.isFinite(ans)) return null;

      if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
        const idx = findChoiceIndexByNumber(choices, ans, 1e-3);
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [
              `Áp dụng công thức Newton-Leibniz: ${fnName}(${x1}) = ${fnName}(${x0}) + ∫ (${derivExpr}) d${variable}`,
              `Giá trị tìm được = ${Number(ans.toFixed(5))} → Chọn đáp án ${String.fromCharCode(65 + idx)}`
            ]
          };
        }
      }

      const dec = detectRoundingDecimals(rawContent);
      if (dec !== null) {
        const decStr = roundNumberHalfUp(ans, dec);
        return {
          ok: true,
          action: 'input',
          latex: decStr,
          plainNumeric: decStr,
          keystrokes: decStr.split(''),
          steps: [`Tính ${fnName}(${x1}) = ${decStr}`]
        };
      }

      const ctx = `${derivExpr} ${rawContent}`;
      const sym = numberToExactSymbolic(ans, true, 3, ctx);
      if (!sym) return null;

      return {
        ok: true,
        action: 'input',
        latex: sym.latex,
        plainNumeric: sym.plainNumeric,
        keystrokes: sym.keystrokes,
        steps: [
          `Áp dụng công thức Newton-Leibniz: ${fnName}(${x1}) = ${fnName}(${x0}) + ∫ (${derivExpr}) d${variable}`,
          `Kết quả: ${sym.latex}`
        ]
      };
    } catch (_) {
      return null;
    }
  }

  function getCrossSectionSymbolicCoeff(lowerTxt) {
    if (lowerTxt.includes('tam giác đều')) return { frac: new Frac(1n, 4n), radical: '\\sqrt{3}', num: Math.sqrt(3) / 4 };
    if (lowerTxt.includes('một phần tư hình tròn') || lowerTxt.includes('1/4 hình tròn')) return { frac: new Frac(1n, 4n), radical: '\\pi', num: Math.PI / 4 };
    if (lowerTxt.includes('nửa hình tròn') || lowerTxt.includes('nửa đường tròn') || lowerTxt.includes('bán nguyệt')) {
      if (lowerTxt.includes('bán kính nằm trong') && !lowerTxt.includes('đường kính')) return { frac: new Frac(1n, 2n), radical: '\\pi', num: Math.PI / 2 };
      return { frac: new Frac(1n, 8n), radical: '\\pi', num: Math.PI / 8 };
    }
    if (lowerTxt.includes('cạnh huyền')) return { frac: new Frac(1n, 4n), radical: '', num: 0.25 };
    if (lowerTxt.includes('tam giác vuông') || lowerTxt.includes('đường chéo')) return { frac: new Frac(1n, 2n), radical: '', num: 0.5 };
    return { frac: new Frac(1n, 1n), radical: '', num: 1 };
  }

  function formatCoeffWithRadical(frac, radical) {
    const f = frac;
    const neg = f.isNegative() ? '-' : '';
    const n = f.n < 0n ? -f.n : f.n;
    const d = f.d;
    if (radical) {
      const numStr = n === 1n ? radical : `${n}${radical}`;
      return d === 1n ? `${neg}${numStr}` : `${neg}\\frac{${numStr}}{${d}}`;
    }
    if (d === 1n) return `${neg}${n}`;
    return `${neg}\\frac{${n}}{${d}}`;
  }

  /**
   * CH3 Solver: Area Between Curves & Volumes of Known Cross-Sections (supports both dx and dy!)
   */
  function solveAreaAndVolume(rawContent, choices, widgetType, slug, graphAlts = []) {
    if (!rawContent) return null;
    const lowerTxt = cleanLatex(rawContent).toLowerCase().replace(/[$*]/g, '').replace(/\\text\{([^}]*)\}/g, '$1');

    const isArea =
      slug?.includes('area-between') ||
      lowerTxt.includes('diện tích của hình phẳng') ||
      lowerTxt.includes('diện tích hình phẳng') ||
      lowerTxt.includes('diện tích miền') ||
      lowerTxt.includes('tổng diện tích của hai hình phẳng') ||
      lowerTxt.includes('tổng diện tích');
    const isVolume =
      slug?.includes('volumes-') ||
      lowerTxt.includes('thể tích');

    if (!isArea && !isVolume) return null;

    const perpOy = lowerTxt.includes('vuông góc với trục oy') || lowerTxt.includes('vuông góc với trục tung');
    const firstQuadrant = lowerTxt.includes('góc phần tư thứ nhất') || lowerTxt.includes('góc phần tư thứ 1');
    const secondQuadrant = lowerTxt.includes('góc phần tư thứ hai') || lowerTxt.includes('góc phần tư thứ 2');
    const thirdQuadrant = lowerTxt.includes('góc phần tư thứ ba') || lowerTxt.includes('góc phần tư thứ 3');
    const fourthQuadrant = lowerTxt.includes('góc phần tư thứ tư') || lowerTxt.includes('góc phần tư thứ 4');
    const hasBothAxes = lowerTxt.includes('các trục tọa độ') || lowerTxt.includes('hai trục tọa độ');
    const hasOxAxis = hasBothAxes || lowerTxt.includes('trục hoành') || (lowerTxt.includes('trục ox') && (!isVolume || perpOy || rawContent.split(/ox/i).length - 1 >= 2));
    const hasOyAxis = hasBothAxes || (lowerTxt.includes('trục tung') && !perpOy) || (lowerTxt.includes('trục oy') && rawContent.split(/oy/i).length - 1 >= (perpOy ? 2 : 1));
    const preferredDiffVar = perpOy ? 'y' : 'x';

    // 0a. Symbolic implicit triangle through (0; a) and (b; 0) with Ox & Oy!
    if (isVolume && widgetType === 'expression') {
      const symPtY = rawContent.match(/\(\s*0\s*[;,]\s*([a-zA-Z])\s*\)/);
      const symPtX = rawContent.match(/\(\s*([a-zA-Z])\s*[;,]\s*0\s*\)/);
      if (symPtY && symPtX) {
        const ySym = symPtY[1];
        const xSym = symPtX[1];
        const sc = getCrossSectionSymbolicCoeff(lowerTxt);
        const totalFrac = sc.frac.mul(new Frac(1n, 3n));
        const coeffTex = formatCoeffWithRadical(totalFrac, sc.radical);
        // perpOy: \int_0^ySym K * (xSym*(1 - y/ySym))^2 dy = (K/3) * ySym * xSym^2
        // perpOx: \int_0^xSym K * (ySym*(1 - x/xSym))^2 dx = (K/3) * xSym * ySym^2
        const varPart = perpOy ? `${ySym}${xSym}^2` : `${xSym}${ySym}^2`;
        const latex = `${coeffTex}${varPart}`;
        return {
          ok: true,
          action: 'input',
          latex,
          plainNumeric: latex,
          keystrokes: latexToKeystrokes(latex),
          steps: [
            `Tam giác giới hạn bởi trục tọa độ và đường thẳng qua (0; ${ySym}), (${xSym}; 0)`,
            `Thể tích thiết diện vuông góc ${perpOy ? 'Oy' : 'Ox'}: V = ${latex}`
          ]
        };
      }
    }

    // 0b. Implicit ellipse/circle Ax^2 + By^2 = C
    const ellipseMatch = cleanLatex(rawContent).match(/(\d*)\s*x\^\{?2\}?\s*\+\s*(\d*)\s*y\^\{?2\}?\s*=\s*(\d+)/);
    if (isVolume && ellipseMatch) {
      const A = Number(ellipseMatch[1] || '1');
      const B = Number(ellipseMatch[2] || '1');
      const C = Number(ellipseMatch[3]);
      const hi = perpOy ? Math.sqrt(C / B) : Math.sqrt(C / A);
      const lo = firstQuadrant ? 0 : -hi;
      const spanMul = firstQuadrant ? 1 : 2;
      const spanFn = perpOy
        ? (u) => spanMul * Math.sqrt(Math.max(0, (C - B * u * u) / A))
        : (u) => spanMul * Math.sqrt(Math.max(0, (C - A * u * u) / B));

      const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
      const vol = numericIntegrate((u) => mult(spanFn(u), u), lo, hi, 64);

      return buildAreaOrVolumeResult(
        vol,
        choices,
        widgetType,
        rawContent,
        [
          `Từ phương trình ${A}x² + ${B}y² = ${C}, tính độ dài cạnh đáy thiết diện vuông góc trục ${perpOy ? 'Oy' : 'Ox'}`,
          `Tích phân diện tích thiết diện từ ${Number(lo.toFixed(3))} đến ${Number(hi.toFixed(3))} → V = ${Number(vol.toFixed(5))}`
        ],
        {},
        preferredDiffVar
      );
    }

    // 0c. Implicit parabola x^2 = k*y (with y = H) OR y^2 = k*x (with x = H)!
    if (isVolume) {
      const clAll = cleanLatex(rawContent);
      const paraX2 = clAll.match(/x\^\{?2\}?\s*=\s*(\d+(?:\.\d+)?)\s*\*?\s*y/);
      const paraY2 = clAll.match(/y\^\{?2\}?\s*=\s*(\d+(?:\.\d+)?)\s*\*?\s*x/);
      if (paraX2) {
        const k = Number(paraX2[1]);
        const yLineM = clAll.match(/y\s*=\s*([+-]?\d+(?:\.\d+)?)/);
        if (yLineM && Number(yLineM[1]) > 0) {
          const H = Number(yLineM[1]);
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          let vol;
          if (perpOy) {
            // x = +-sqrt(k*y), width s(y) = 2*sqrt(k*y) for y in [0, H]
            vol = numericIntegrate((y) => mult(2 * Math.sqrt(Math.max(0, k * y)), y), 0, H, 64);
          } else {
            const xLim = Math.sqrt(k * H);
            vol = numericIntegrate((x) => mult(Math.max(0, H - (x * x) / k), x), -xLim, xLim, 64);
          }
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Parabol x² = ${k}y cắt y = ${H}, thiết diện vuông góc ${perpOy ? 'Oy' : 'Ox'}`,
            `Thể tích V = ${Number(vol.toFixed(5))}`
          ], {}, preferredDiffVar);
        }
      } else if (paraY2) {
        const k = Number(paraY2[1]);
        const xLineM = clAll.match(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/);
        if (xLineM && Number(xLineM[1]) > 0) {
          const H = Number(xLineM[1]);
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          let vol;
          if (!perpOy) {
            vol = numericIntegrate((x) => mult(2 * Math.sqrt(Math.max(0, k * x)), x), 0, H, 64);
          } else {
            const yLim = Math.sqrt(k * H);
            vol = numericIntegrate((y) => mult(Math.max(0, H - (y * y) / k), y), -yLim, yLim, 64);
          }
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Parabol y² = ${k}x cắt x = ${H}, thiết diện vuông góc ${perpOy ? 'Oy' : 'Ox'}`,
            `Thể tích V = ${Number(vol.toFixed(5))}`
          ], {}, preferredDiffVar);
        }
      }
    }

    // Parse all math blocks to separate:
    //  - yFuncs: y = f(x), f(x) = ..., g(x) = ..., Ax + By = C
    //  - xFuncs: x = h(y) (explicit functions of y)
    //  - xConsts: x = c (vertical lines)
    //  - yConsts: y = c (horizontal lines)
    const yFuncs = [];
    const xFuncs = [];
    const xConsts = [];
    const yConsts = [];
    const customFns = {};

    const mathBlocks = Array.from(String(rawContent).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of mathBlocks) {
      const cleaned = cleanLatex(blk);
      if (cleaned.includes('\\int') || cleaned.includes('?')) continue;

      const namedM = cleaned.match(/^([fghFGH])\s*\(\s*([xy])\s*\)\s*=\s*(.+)$/);
      if (namedM) {
        const name = namedM[1];
        const v = namedM[2];
        const expr = namedM[3].trim();
        try {
          const fn = compileGeneralMathFn(expr, [v]);
          const wrapped = (val) => fn({ [v]: val });
          customFns[name] = wrapped;
          if (v === 'x') yFuncs.push({ name, expr, fn: wrapped });
          else xFuncs.push({ name, expr, fn: wrapped });
        } catch (_) {}
        continue;
      }

      // Implicit line Ax + By = C (e.g. x + y = 1, 2x + 3y = 6)
      const lineEq = cleaned.match(/^([+-]?\d*\.?\d*)\s*x\s*([+-]\s*\d*\.?\d*)\s*y\s*=\s*([+-]?\d+(?:\.\d+)?)$/);
      if (lineEq) {
        const parseC = (s) => {
          const t = s.replace(/\s+/g, '');
          if (!t || t === '+') return 1;
          if (t === '-') return -1;
          return Number(t);
        };
        const A = parseC(lineEq[1]), B = parseC(lineEq[2]), C = Number(lineEq[3]);
        if (Number.isFinite(A) && Number.isFinite(B) && Number.isFinite(C) && Math.abs(A) > 1e-9 && Math.abs(B) > 1e-9) {
          yFuncs.push({ name: 'line', expr: `(${C}-${A}*x)/${B}`, fn: (x) => (C - A * x) / B });
          xFuncs.push({ name: 'line', expr: `(${C}-${B}*y)/${A}`, fn: (y) => (C - B * y) / A });
          continue;
        }
      }

      const yEq = cleaned.match(/^y\s*=\s*(.+)$/);
      if (yEq) {
        const expr = yEq[1].trim();
        try {
          const cVal = evalConstantLatex(expr);
          if (Number.isFinite(cVal)) {
            yConsts.push(cVal);
            yFuncs.push({ name: 'y', expr, fn: () => cVal, isConst: true, constVal: cVal });
            continue;
          }
        } catch (_) {}
        try {
          const fn = compileGeneralMathFn(expr, ['x']);
          yFuncs.push({ name: 'y', expr, fn: (x) => fn({ x }) });
        } catch (_) {}
        continue;
      }

      const xEq = cleaned.match(/^x\s*=\s*(.+)$/);
      if (xEq) {
        const expr = xEq[1].trim();
        try {
          const cVal = evalConstantLatex(expr);
          if (Number.isFinite(cVal)) {
            xConsts.push(cVal);
            continue;
          }
        } catch (_) {}
        try {
          const fn = compileGeneralMathFn(expr, ['y']);
          xFuncs.push({ name: 'x', expr, fn: (y) => fn({ y }) });
        } catch (_) {}
      }
    }

    // 0d. Symbolic unnamed f, g volume integral radio choice matcher (e.g. x5627033aa470946e, x882905f9f4c7a7f3)!
    if (
      isVolume &&
      widgetType === 'radio' &&
      Array.isArray(choices) &&
      choices.length >= 2 &&
      yFuncs.filter((u) => !u.isConst).length === 0 &&
      xFuncs.length === 0
    ) {
      const altJoined = (graphAlts || []).join(' ').replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');
      // Extract symbolic bounds for x and y from rawContent & graphAlts
      let expXLo = '0', expXHi = null, expYLo = '0', expYHi = null;
      const betweenX = altJoined.match(/between\s+x\s*=\s*([a-zA-Z0-9-]+)\s+and\s+x\s*=\s*([a-zA-Z0-9-]+)/i);
      if (betweenX) { expXLo = betweenX[1]; expXHi = betweenX[2]; }
      const betweenY = altJoined.match(/between\s+y\s*=\s*([a-zA-Z0-9-]+)\s+and\s+y\s*=\s*([a-zA-Z0-9-]+)/i);
      if (betweenY) { expYLo = betweenY[1]; expYHi = betweenY[2]; }
      // Check "(c, d)" intersection point with origin "(0, 0)" / "gốc tọa độ"
      const ptSymM = altJoined.match(/(?:điểm|point)\s*\(\s*([a-zA-Z])\s*[;,]\s*([a-zA-Z])\s*\)/i);
      if (ptSymM) {
        if (!expXHi) expXHi = ptSymM[1];
        if (!expYHi) expYHi = ptSymM[2];
      }
      // Check "đường thẳng $x = p$"
      const xSymLine = rawContent.match(/\$x\s*=\s*([a-zA-Z])\$/);
      if (xSymLine && !expXHi) expXHi = xSymLine[1];
      const ySymLine = rawContent.match(/\$y\s*=\s*([a-zA-Z])\$/);
      if (ySymLine && !expYHi) expYHi = ySymLine[1];

      const wantVar = perpOy ? 'y' : 'x';
      const wantLo = perpOy ? expYLo : expXLo;
      const wantHi = perpOy ? expYHi : expXHi;
      const isRect = lowerTxt.includes('hình chữ nhật');
      const sc = getCrossSectionSymbolicCoeff(lowerTxt);

      let bestIdx = -1;
      let bestScore = -1;
      choices.forEach((ch, idx) => {
        const raw = cleanLatex(stripMarkdownMathDelimiters(ch.content || ch.latex || ''));
        if (!raw.includes('\\int')) return;
        let score = 0;
        const hasVar = new RegExp(`d${wantVar}\\b`).test(raw);
        if (!hasVar) return;
        score += 10;

        // Check bounds _lo ^hi
        const intB = raw.match(/\\int(?:_\{?([^}\^\s]+)\}?|\^\{?([^}_\s]+)\}?)(?:_\{?([^}\^\s]+)\}?|\^\{?([^}_\s]+)\}?)?/);
        const loM = raw.match(/\\int[^d]*?_\{?([^}\^\s]+)\}?/);
        const hiM = raw.match(/\\int[^d]*?\^\{?([^}_\s]+)\}?/);
        if (wantLo && loM && loM[1] === wantLo) score += 8;
        if (wantHi && hiM && hiM[1] === wantHi) score += 8;

        // Check square vs rectangle
        const hasSq = /\^\s*\{?2\}?/.test(raw);
        if (isRect && !hasSq) score += 8;
        if (!isRect && hasSq) score += 8;

        // Check front multiplier (1, 1/2, 1/4, sqrt(3)/4, pi/8)
        const beforeInt = raw.slice(0, raw.indexOf('\\int')).trim();
        let coeffVal = 1;
        if (beforeInt) {
          try {
            coeffVal = compileGeneralMathFn(beforeInt, [])({});
          } catch (_) {}
        }
        if (Math.abs(coeffVal - sc.num) < 1e-4) score += 12;
        else score -= 12;

        if (score > bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });

      if (bestIdx !== -1 && bestScore >= 20) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: bestIdx,
          steps: [
            `Thiết diện vuông góc trục ${perpOy ? 'Oy (tích phân theo dy)' : 'Ox (tích phân theo dx)'}, hệ số diện tích k = ${Number(sc.num.toFixed(4))}`,
            `Đối chiếu cận tích phân [${wantLo}; ${wantHi || '?'}] và biểu thức → Chọn đáp án ${String.fromCharCode(65 + bestIdx)}`
          ]
        };
      }
      const noneChoiceIdx = choices.findIndex((c) => /không phải các đáp án trên|không có đáp án nào|none of the above/i.test(c.content || c.latex || c.text || ''));
      if (noneChoiceIdx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: noneChoiceIdx,
          steps: [
            `Không có tích phân nào khớp đúng hệ số k = ${Number(sc.num.toFixed(4))} và biến ${wantVar}`,
            `Chọn đáp án "${choices[noneChoiceIdx].text || 'Không phải các đáp án trên'}"`
          ]
        };
      }
    }

    if (hasOxAxis && !yConsts.some((c) => Math.abs(c) < 1e-9)) {
      yConsts.push(0);
      yFuncs.push({ name: 'Ox', expr: '0', fn: () => 0, isConst: true, constVal: 0 });
    }
    if ((hasOyAxis || firstQuadrant || fourthQuadrant) && !xConsts.some((c) => Math.abs(c) < 1e-9)) {
      xConsts.push(0);
    }

    // 0e. Exact symbolic exponential volume: y = c*e^{k*x}, Ox, Oy, x = d -> exact expression with e (e.g. x8dbac920177e3eef)!
    if (isVolume && !perpOy && widgetType === 'expression' && xConsts.length >= 2) {
      const nonConstY = yFuncs.filter((u) => !u.isConst);
      if (nonConstY.length === 1) {
        const expM = cleanLatex(nonConstY[0].expr).match(/^([+-]?\d*\.?\d*)?\s*\*?\s*e\^\s*\{?\s*([+-]?\d*\.?\d*)?\s*\*?\s*x\s*\}?$/);
        if (expM) {
          const cStr = (expM[1] || '').trim();
          const kStr = (expM[2] || '').trim();
          const cF = !cStr || cStr === '+' ? new Frac(1n, 1n) : cStr === '-' ? new Frac(-1n, 1n) : Frac.fromNumberString(cStr);
          const kF = !kStr || kStr === '+' ? new Frac(1n, 1n) : kStr === '-' ? new Frac(-1n, 1n) : Frac.fromNumberString(kStr);
          const a = Math.min(...xConsts.slice(-2));
          const b = Math.max(...xConsts.slice(-2));
          const aF = floatToFrac(a, 100, 1e-6);
          const bF = floatToFrac(b, 100, 1e-6);
          if (cF && kF && aF && bF && !kF.isZero()) {
            const sc = getCrossSectionSymbolicCoeff(lowerTxt);
            const twoK = kF.mul(new Frac(2n, 1n));
            const leadFrac = sc.frac.mul(cF).mul(cF).div(twoK);
            const eB = twoK.mul(bF);
            const eA = twoK.mul(aF);
            const fmtExp = (ef) => (ef.isZero() ? '1' : ef.equals(new Frac(1n, 1n)) ? 'e' : `e^{${ef.toLatex()}}`);
            let latex;
            if (leadFrac.isNegative()) {
              latex = `${formatCoeffWithRadical(leadFrac.neg(), sc.radical)}(${fmtExp(eA)}-${fmtExp(eB)})`;
            } else {
              latex = `${formatCoeffWithRadical(leadFrac, sc.radical)}(${fmtExp(eB)}-${fmtExp(eA)})`;
            }
            return {
              ok: true,
              action: 'input',
              latex,
              plainNumeric: latex,
              keystrokes: latexToKeystrokes(latex),
              steps: [
                `Tích phân chính xác V = ∫_${a}^${b} K·(${nonConstY[0].expr})² dx`,
                `Kết quả biểu thức chính xác: ${latex}`
              ]
            };
          }
        }
      }
    }

    // Also parse explicit closed-interval bracket bounds like "trên đoạn [-1; 1]" or "[-2, 3]"!
    const withoutWidgets = String(rawContent).replace(/\[\[☃[^\]]*\]\]/g, '');
    const bracketIntervalMatch = withoutWidgets.match(/\[\s*([^;\],$]+)\s*[;,]\s*([^\]$]+)\s*\]/);
    if (bracketIntervalMatch) {
      try {
        const bLo = evalConstantLatex(bracketIntervalMatch[1]);
        const bHi = evalConstantLatex(bracketIntervalMatch[2]);
        if (Number.isFinite(bLo) && Number.isFinite(bHi) && bHi > bLo) {
          if (xFuncs.length >= 1 && yFuncs.filter((f) => !f.isConst).length === 0) {
            yConsts.push(bLo, bHi);
          } else {
            xConsts.push(bLo, bHi);
          }
        }
      } catch (_) {}
    }

    // Case A: Curves given as x = h1(y), x = h2(y) (or perpOy with xFuncs!)
    if (xFuncs.length >= 1 && (yFuncs.filter((f) => !f.isConst).length === 0 || (perpOy && xFuncs.length + xConsts.length >= 2))) {
      const h1 = xFuncs[0].fn;
      const h2 = xFuncs.length >= 2 ? xFuncs[1].fn : () => (xConsts.length > 0 ? xConsts[0] : 0);
      let cBound = null, dBound = null;
      if (yConsts.length >= 2) {
        cBound = Math.min(...yConsts.slice(-2));
        dBound = Math.max(...yConsts.slice(-2));
      } else {
        const roots = findRootsOnInterval((y) => h1(y) - h2(y), firstQuadrant ? 0 : -15, 20, 5000);
        if (roots.length >= 2) {
          cBound = roots[0];
          dBound = roots[roots.length - 1];
        } else if (roots.length === 1 && yConsts.length === 1) {
          cBound = Math.min(roots[0], yConsts[0]);
          dBound = Math.max(roots[0], yConsts[0]);
        }
      }
      if (cBound !== null && dBound !== null && dBound > cBound) {
        const intRoots = findRootsOnInterval((y) => h1(y) - h2(y), cBound, dBound, 3000);
        if (isArea) {
          const areaVal = piecewiseSmoothIntegrate((y) => Math.abs(h1(y) - h2(y)), cBound, dBound, intRoots, 48);
          return buildAreaOrVolumeResult(areaVal, choices, widgetType, rawContent, [
            `Xác định miền theo biến y ∈ [${Number(cBound.toFixed(4))}; ${Number(dBound.toFixed(4))}]`,
            `Tính S = ∫ |x₁(y) - x₂(y)| dy = ${Number(areaVal.toFixed(5))}`
          ], customFns, 'y');
        }
        if (isVolume) {
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          const vol = piecewiseSmoothIntegrate((y) => mult(Math.abs(h1(y) - h2(y)), y), cBound, dBound, intRoots, 48);
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Độ dài đáy thiết diện vuông góc Oy: s(y) = |x₁(y) - x₂(y)|`,
            `Thể tích V = ∫ A(y) dy = ${Number(vol.toFixed(5))}`
          ], customFns, 'y');
        }
      }
    }

    // Case B: Volume with cross-sections perpendicular to Oy when curves are given as y = f(x)!
    if (isVolume && perpOy && yFuncs.length >= 1) {
      const nonConstY = yFuncs.filter((u) => !u.isConst);
      if (nonConstY.length >= 1) {
        const mainF = nonConstY[0].fn;
        // Determine x-window and y-window of the bounded region
        let xLo = firstQuadrant ? 0 : -12;
        let xHi = 12;
        if (xConsts.length >= 2) {
          xLo = Math.min(...xConsts);
          xHi = Math.max(...xConsts);
        } else if (xConsts.length === 1 && yConsts.length >= 1) {
          const rts = findRootsOnInterval((x) => mainF(x) - yConsts[0], firstQuadrant ? 0 : -15, 20, 4000);
          if (rts.length >= 1) {
            const allX = [xConsts[0], ...rts];
            xLo = Math.min(...allX);
            xHi = Math.max(...allX);
          }
        } else if (yConsts.length >= 1 && nonConstY.length === 1) {
          const rts = findRootsOnInterval((x) => mainF(x) - yConsts[0], firstQuadrant ? 0 : -15, 20, 4000);
          if (rts.length >= 2) {
            xLo = rts[0];
            xHi = rts[rts.length - 1];
          }
        } else if (nonConstY.length >= 2) {
          const rts = findRootsOnInterval((x) => nonConstY[0].fn(x) - nonConstY[1].fn(x), firstQuadrant ? 0 : -15, 20, 4000);
          if (rts.length >= 2) {
            xLo = rts[0];
            xHi = rts[rts.length - 1];
          }
        }

        // Sample y range on [xLo, xHi]
        let yMin = Infinity, yMax = -Infinity;
        const activeCurves = nonConstY.length >= 2 ? [nonConstY[0].fn, nonConstY[1].fn] : [mainF, () => (yConsts[0] ?? 0)];
        for (let k = 0; k <= 400; k++) {
          const x = xLo + ((xHi - xLo) * k) / 400;
          for (const cf of activeCurves) {
            const yv = cf(x);
            if (Number.isFinite(yv)) {
              if (yv < yMin) yMin = yv;
              if (yv > yMax) yMax = yv;
            }
          }
        }
        if (yConsts.length >= 2) {
          yMin = Math.min(...yConsts);
          yMax = Math.max(...yConsts);
        }
        if (firstQuadrant && yMin < 0) yMin = 0;

        if (Number.isFinite(yMin) && Number.isFinite(yMax) && yMax > yMin) {
          const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
          const spanAtY = (y) => {
            const xs = [...xConsts.filter((c) => c >= xLo - 1e-7 && c <= xHi + 1e-7)];
            for (const cf of nonConstY) {
              const rts = findRootsOnInterval((x) => cf.fn(x) - y, xLo, xHi, 600);
              xs.push(...rts);
            }
            if (xs.length < 2) return 0;
            return Math.max(...xs) - Math.min(...xs);
          };
          const vol = numericIntegrate((y) => mult(spanAtY(y), y), yMin, yMax, 64);
          return buildAreaOrVolumeResult(vol, choices, widgetType, rawContent, [
            `Đổi biến sang y ∈ [${Number(yMin.toFixed(3))}; ${Number(yMax.toFixed(3))}] cho thiết diện vuông góc trục Oy`,
            `Thể tích V = ∫ A(y) dy = ${Number(vol.toFixed(5))}`
          ], customFns, 'y');
        }
      }
    }

    // Case C: Standard x-integration for y = f1(x) and y = f2(x)
    if (yFuncs.length < 1) return null;
    const f1 = yFuncs[0].fn;
    const f2 = yFuncs.length >= 2 ? yFuncs[1].fn : () => 0;

    let a = null, b = null;
    if (xConsts.length >= 2) {
      a = Math.min(...xConsts.slice(-2));
      b = Math.max(...xConsts.slice(-2));
    } else {
      const posHalf = firstQuadrant || fourthQuadrant;
      const negHalf = secondQuadrant || thirdQuadrant;
      const scanLo = posHalf ? -1e-6 : -15;
      const scanHi = negHalf ? 1e-6 : 20;
      const roots = findRootsOnInterval((x) => f1(x) - f2(x), scanLo, scanHi, 5000);

      // Anchor 3-intersection area problems using graphAlts when explicit x-values OR intersection coordinates (x, y) are named!
      const normAltArea = (graphAlts || [])
        .join(' ')
        .replace(/\b(?:negative|trừ)\s+(\d+(?:[.,]\d+)?)/gi, '-$1')
        .replace(/(\d),(\d)/g, '$1.$2')
        .replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');
      const altBetween = normAltArea.match(/between\s+(?:their\s+)?x\s*=\s*([+-]?\d+(?:\.\d+)?)\s+and\s+x\s*=\s*([+-]?\d+(?:\.\d+)?)/i);
      if (altBetween && normAltArea.toLowerCase().includes('third intersection')) {
        const r0 = Number(altBetween[1]);
        const r1 = Number(altBetween[2]);
        const nextRoot = roots.find((r) => r > Math.max(r0, r1) + 1e-3);
        if (nextRoot !== undefined) {
          a = Math.min(r0, r1);
          b = nextRoot;
        }
      }

      // Check explicit verified curve intersection coordinates (px, py) in graphAlts (e.g. (0, 0) & (4.5, -1); (1, 1) & (8, -1))!
      if ((a === null || b === null) && normAltArea) {
        const verifiedXs = [];
        for (const pm of normAltArea.matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[,;]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)) {
          const px = Number(pm[1]);
          const py = Number(pm[2]);
          const v1 = f1(px);
          const v2 = f2(px);
          if (
            Number.isFinite(v1) &&
            Number.isFinite(v2) &&
            Math.abs(v1 - v2) < 0.12 &&
            Math.abs(v1 - py) < 0.2
          ) {
            if (!verifiedXs.some((u) => Math.abs(u - px) < 1e-4)) verifiedXs.push(px);
          }
        }
        if (verifiedXs.length >= 2) {
          verifiedXs.sort((u, v) => u - v);
          a = verifiedXs[0];
          b = verifiedXs[verifiedXs.length - 1];
        }
      }

      if (a === null || b === null) {
        if (lowerTxt.includes('hai giao điểm liên tiếp') && roots.length >= 2) {
          // Pick first consecutive pair (preferring non-negative start if available)
          let idx0 = roots.findIndex((r) => r >= -1e-4);
          if (idx0 === -1 || idx0 + 1 >= roots.length) idx0 = 0;
          a = roots[idx0];
          b = roots[idx0 + 1];
        } else if (xConsts.length === 1 && (posHalf || negHalf)) {
          const x0 = xConsts[0];
          const sideRoots = roots.filter((r) => (posHalf ? r > x0 + 1e-4 : r < x0 - 1e-4));
          if (sideRoots.length >= 1) {
            const pickR = posHalf ? sideRoots[0] : sideRoots[sideRoots.length - 1];
            a = Math.min(x0, pickR);
            b = Math.max(x0, pickR);
          }
        } else if (roots.length === 1 && xConsts.length === 1) {
          a = Math.min(roots[0], xConsts[0]);
          b = Math.max(roots[0], xConsts[0]);
        } else if (roots.length >= 2) {
          // If Oy / x=c is ALSO explicitly given AND one root is on each side, use [x0, nearest root] if bounded with Oy
          if (xConsts.length === 1 && hasOyAxis && roots.some((r) => r > xConsts[0] + 1e-4) && !roots.some((r) => Math.abs(r - xConsts[0]) < 1e-4)) {
            const posR = roots.find((r) => r > xConsts[0] + 1e-4);
            a = xConsts[0];
            b = posR;
          } else {
            a = roots[0];
            b = roots[roots.length - 1];
          }
        }
      }
    }

    if (a === null || b === null || !(b > a)) return null;
    const interiorRoots = findRootsOnInterval((x) => f1(x) - f2(x), a, b, 3000);

    if (isArea) {
      const areaVal = piecewiseSmoothIntegrate((x) => Math.abs(f1(x) - f2(x)), a, b, interiorRoots, 48);
      return buildAreaOrVolumeResult(
        areaVal,
        choices,
        widgetType,
        rawContent,
        [
          `Xác định miền giới hạn x ∈ [${Number(a.toFixed(4))}; ${Number(b.toFixed(4))}]`,
          `Tính S = ∫ |f(x) - g(x)| dx = ${Number(areaVal.toFixed(5))}`
        ],
        customFns,
        'x'
      );
    }

    if (isVolume) {
      const mult = getCrossSectionMultiplier(lowerTxt, rawContent);
      const vol = piecewiseSmoothIntegrate((u) => mult(Math.abs(f1(u) - f2(u)), u), a, b, interiorRoots, 48);
      return buildAreaOrVolumeResult(
        vol,
        choices,
        widgetType,
        rawContent,
        [
          `Độ rộng đáy thiết diện s(x) = |f(x) - g(x)| trên [${Number(a.toFixed(3))}; ${Number(b.toFixed(3))}]`,
          `Tính thể tích khối V = ∫ A(x) dx = ${Number(vol.toFixed(5))}`
        ],
        customFns,
        'x'
      );
    }

    return null;
  }

  function getCrossSectionMultiplier(lowerTxt, rawContent = '') {
    if (lowerTxt.includes('hình chữ nhật')) {
      // Explicit formula height: "chiều cao là/bằng $...$"
      const hMatch = rawContent.match(/chiều cao\s*(?:là|bằng)\s*\$([^$]+)\$/i);
      if (hMatch && !lowerTxt.includes('lần')) {
        try {
          const cfn = compileGeneralMathFn(hMatch[1], ['x', 'y']);
          return (s, u) => s * Math.abs(cfn({ x: u, y: u }));
        } catch (_) {}
      }
      // Ratio height: "chiều cao gấp đôi/ba/k lần cạnh đáy" or "bằng một nửa"
      if (lowerTxt.includes('chiều cao gấp đôi') || lowerTxt.includes('chiều cao bằng 2 lần')) return (s) => 2 * s * s;
      if (lowerTxt.includes('chiều cao gấp ba') || lowerTxt.includes('chiều cao bằng 3 lần')) return (s) => 3 * s * s;
      if (lowerTxt.includes('một nửa') || lowerTxt.includes('nửa cạnh đáy')) return (s) => 0.5 * s * s;
      const kTimes = cleanLatex(rawContent).replace(/\$/g, '').match(/chiều cao\s*(?:gấp|bằng)\s*(\d+(?:\.\d+)?(?:\s*\/\s*\d+)?)\s*lần/i);
      if (kTimes) {
        try {
          const k = evalConstantLatex(kTimes[1]);
          if (Number.isFinite(k)) return (s) => k * s * s;
        } catch (_) {}
      }
      const constH = cleanLatex(rawContent).replace(/\$/g, '').match(/chiều cao\s*(?:là|bằng)\s*(\d+(?:\.\d+)?)/i);
      if (constH) {
        const h = Number(constH[1]);
        if (Number.isFinite(h)) return (s) => h * s;
      }
    }
    if (lowerTxt.includes('tam giác đều')) {
      return (s) => (Math.sqrt(3) / 4) * s * s;
    }
    if (lowerTxt.includes('một phần tư hình tròn') || lowerTxt.includes('1/4 hình tròn')) {
      return (s) => (Math.PI / 4) * s * s;
    }
    if (lowerTxt.includes('nửa hình tròn') || lowerTxt.includes('nửa đường tròn') || lowerTxt.includes('bán nguyệt')) {
      if (lowerTxt.includes('bán kính nằm trong') && !lowerTxt.includes('đường kính')) {
        return (s) => (Math.PI / 2) * s * s;
      }
      return (s) => (Math.PI / 8) * s * s;
    }
    if (lowerTxt.includes('cạnh huyền')) {
      return (s) => 0.25 * s * s;
    }
    if (lowerTxt.includes('tam giác vuông')) {
      return (s) => 0.5 * s * s;
    }
    if (lowerTxt.includes('đường chéo')) {
      return (s) => 0.5 * s * s;
    }
    return (s) => s * s;
  }

  function buildAreaOrVolumeResult(numVal, choices, widgetType, rawContent, steps, customFns = {}, preferredDiffVar = null) {
    if (!Number.isFinite(numVal)) return null;

    if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
      const idx = findChoiceIndexByNumber(choices, numVal, 1e-2, customFns, preferredDiffVar);
      if (idx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: idx,
          steps: [...steps, `Đối chiếu giá trị → Chọn đáp án ${String.fromCharCode(65 + idx)}`]
        };
      }
      const noneIdx = choices.findIndex((c) => /không phải các đáp án trên|không có đáp án nào|none of the above/i.test(c.content || c.latex || c.text || ''));
      if (noneIdx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: noneIdx,
          steps: [...steps, `Không có phương án nào khớp giá trị ${Number(numVal.toFixed(4))} → Chọn đáp án ${String.fromCharCode(65 + noneIdx)}`]
        };
      }
    }

    const roundDecimals = detectRoundingDecimals(rawContent);
    if (roundDecimals !== null) {
      const decStr = roundNumberHalfUp(numVal, roundDecimals);
      return {
        ok: true,
        action: 'input',
        latex: decStr,
        plainNumeric: decStr,
        keystrokes: decStr.split(''),
        steps: [...steps, `Làm tròn đến ${roundDecimals} chữ số thập phân: ${decStr}`]
      };
    }

    const sym = numberToExactSymbolic(numVal, true, 3, rawContent);
    if (!sym) return null;
    return {
      ok: true,
      action: 'input',
      latex: sym.latex,
      plainNumeric: sym.plainNumeric,
      keystrokes: sym.keystrokes,
      steps: [...steps, `Kết quả chính xác: ${sym.latex}`]
    };
  }

  /**
   * CH3 Solver: Adjacent Definite Integral Properties & Graphie Signed Areas
   * Supports multiple functions (f, g, h), linear combinations \int_a^b (3f(x) - 2g(x) + 5) dx,
   * reversed bounds \int_b^a f(x) dx = -\int_a^b f(x) dx, equal bounds, and geometric alt-texts!
   */
  function solveAdjacentIntegralProperties(rawContent, graphAlts = [], choices = [], widgetType = 'expression') {
    if (!rawContent) return null;
    const fullText = [rawContent, ...(graphAlts || [])].join('\n');
    if (!fullText.includes('\\int') && !fullText.toLowerCase().includes('diện tích')) return null;

    const edgesByFn = new Map();
    const geomPiecesByFn = new Map();

    const addEdge = (fnName, a, b, val) => {
      if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(val)) return;
      if (!edgesByFn.has(fnName)) edgesByFn.set(fnName, []);
      edgesByFn.get(fnName).push({ u: a, v: b, w: val }, { u: b, v: a, w: -val });
    };

    const addGeomPiece = (fnName, x1, x2, fn) => {
      if (!Number.isFinite(x1) || !Number.isFinite(x2) || Math.abs(x2 - x1) < 1e-9) return;
      const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
      if (!geomPiecesByFn.has(fnName)) geomPiecesByFn.set(fnName, []);
      geomPiecesByFn.get(fnName).push({ lo, hi, fn });
      addEdge(fnName, lo, hi, numericIntegrate(fn, lo, hi, 32));
    };

    // Helper to decompose a linear integrand like "3f(x) - 2g(x) + 5x - 1" into fnCoeffs + explicitFn
    function decomposeLinearIntegrand(integrandStr, intVar) {
      const parts = splitTopLevelAdditive(integrandStr);
      const fnTerms = []; // { fnName, coeff: number }
      const explicitParts = [];

      for (const p of parts) {
        const cleanedP = cleanLatex(p);
        // Check \frac{a * f(x)}{b} or c * f(x)
        const fracFn = cleanedP.match(/^([+-]?\s*)\\frac\s*\{\s*([^}]*?)\s*([fghFGH])\s*\(\s*[a-zA-Z]\s*\)\s*\}\s*\{([^}]+)\}\s*$/);
        if (fracFn) {
          const sg = fracFn[1].trim() === '-' ? -1 : 1;
          const numC = parseCoeffString(fracFn[2]).toNumber();
          const denC = parseCoeffString(fracFn[4]).toNumber();
          fnTerms.push({ fnName: fracFn[3], coeff: (sg * numC) / denC });
          continue;
        }
        const directFn = cleanedP.match(/^(.*?)([fghFGH])\s*\(\s*[a-zA-Z]\s*\)\s*$/);
        if (directFn) {
          const coeff = parseCoeffString(directFn[1]).toNumber();
          fnTerms.push({ fnName: directFn[2], coeff });
          continue;
        }
        explicitParts.push(cleanedP);
      }

      let explicitFn = null;
      if (explicitParts.length > 0) {
        const joined = explicitParts.map((ep, i) => (i > 0 && !/^[+-]/.test(ep) ? `+${ep}` : ep)).join(' ');
        const compiled = compileGeneralMathFn(joined, [intVar]);
        explicitFn = (x) => compiled({ [intVar]: x });
      }
      return { fnTerms, explicitFn };
    }

    // 1. Parse explicit given integral equations in rawContent AND strip them so only the target integral remains!
    const cleanedFull = cleanLatex(rawContent).replace(/\$/g, ' ');
    let remainingAfterGivens = cleanedFull;
    const givenIntegralRegex =
      /([+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)?\s*\*?\s*)\\int_\{?([+-]?\d+(?:\.\d+)?)\}?\^\{?([+-]?\d+(?:\.\d+)?)\}?\s*(.+?)\s*d([a-zA-Z])\s*=\s*([+-]?(?:\\frac\{[^}]+\}\{[^}]+\}|[0-9.+*/\\pi() -]+?))(?=\s*(?:,|;|v[àa](?=\s)|\.|\\int|Tính|tính|Tìm|tìm|Giá|giá|\[\[☃|$))/g;

    for (const m of cleanedFull.matchAll(givenIntegralRegex)) {
      const rhsRaw = (m[6] || '').trim();
      if (!rhsRaw || rhsRaw.includes('[[☃') || rhsRaw.includes('?')) continue;
      try {
        const outerK = m[1].trim() ? parseCoeffString(m[1]).toNumber() : 1;
        const a = Number(m[2]);
        const b = Number(m[3]);
        const rhsVal = evalConstantLatex(rhsRaw);
        const { fnTerms, explicitFn } = decomposeLinearIntegrand(m[4], m[5]);
        if (fnTerms.length === 1 && Number.isFinite(rhsVal) && Math.abs(outerK * fnTerms[0].coeff) > 1e-12) {
          const extra = explicitFn ? numericIntegrate(explicitFn, a, b, 24) : 0;
          const pureVal = (rhsVal / outerK - extra) / fnTerms[0].coeff;
          addEdge(fnTerms[0].fnName, a, b, pureVal);
          remainingAfterGivens = remainingAfterGivens.replace(m[0], ' ');
        }
      } catch (_) {}
    }

    // 2. Parse Graphie alt-text & Vietnamese/English geometric descriptions!
    const rawAltJoined = (graphAlts && graphAlts.length > 0 ? graphAlts.join('\n') : '');
    const normAlt = rawAltJoined
      .replace(/\bnegative\s+(\d+(?:\.\d+)?)/gi, '-$1')
      .replace(/(^|\s)trừ\s+(\d+(?:[.,]\d+)?)/gi, '$1-$2')
      .replace(/\bminus\s+(\d+(?:\.\d+)?)/gi, '-$1')
      .replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');

    // Detect graph function name (e.g. "Function g is graphed" or "đồ thị hàm số $h$")
    const graphFnMatch =
      normAlt.match(/\bFunction\s+([fghFGH])\s+is\s+graphed/i) ||
      rawContent.match(/(?:đồ thị hàm số|hàm số)\s*\$([fghFGH])\$/i);
    const graphFnName = graphFnMatch ? graphFnMatch[1] : 'f';

    // 2a. Signed regions above/below x-axis (Vietnamese + English KA Graphie alt!)
    const viArea1 = /từ\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?\s*(?:đến|tới)\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?[^.\n]*?(phía trên|nằm trên|phía dưới|nằm dưới)[^.\n]*?(?:diện tích(?:\s*bằng|\s*là)?|bằng|là)\s*\$([^$]+)\$|từ\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?\s*(?:đến|tới)\s*\$?x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\$?[^.\n]*?(phía trên|nằm trên|phía dưới|nằm dưới)[^.\n]*?(?:diện tích(?:\s*bằng|\s*là)?|bằng|là)\s*([+-]?[0-9]+(?:[.,][0-9]+)?(?:\s*\\pi)?(?:\s*\/\s*\d+)?)/gi;
    for (const m of fullText.matchAll(viArea1)) {
      try {
        const a = Number((m[1] || m[5]).replace(',', '.'));
        const b = Number((m[2] || m[6]).replace(',', '.'));
        const posWord = (m[3] || m[7]).toLowerCase();
        const areaVal = evalConstantLatex(m[4] || m[8]);
        const signedVal = areaVal < 0 ? areaVal : (posWord.includes('dưới') ? -areaVal : areaVal);
        addEdge(graphFnName, a, b, signedVal);
      } catch (_) {}
    }

    const enArea = /from\s*\$?x\s*=\s*([+-]?\d+(?:\.\d+)?)\$?\s*to\s*\$?x\s*=\s*([+-]?\d+(?:\.\d+)?)\$?[^.\n]*?(above|below)[^.\n]*?area\s*(?:of|is|=)?\s*\$?([+-]?[0-9.\\pi/frac{}]+)\$?/gi;
    for (const m of fullText.matchAll(enArea)) {
      try {
        const a = Number(m[1]), b = Number(m[2]);
        const v = evalConstantLatex(m[4]);
        const signedVal = v < 0 ? v : (m[3].toLowerCase() === 'below' ? -v : v);
        addEdge(graphFnName, a, b, signedVal);
      } catch (_) {}
    }

    // KA English Graphie shaded regions: "The region above/below the x-axis between x-intercepts -7 and -3 has area 8."
    const kaShadedRe = /region\s+(above|below)\s+the\s+x-axis\s+between\s+(?:x-intercepts?\s+)?([+-]?\d+(?:\.\d+)?)\s+and\s+([+-]?\d+(?:\.\d+)?)\s+has\s+area\s+([+-]?\d+(?:\.\d+)?)/gi;
    for (const m of normAlt.matchAll(kaShadedRe)) {
      const a = Number(m[2]), b = Number(m[3]), rawV = Number(m[4]);
      const signedVal = rawV < 0 ? rawV : (m[1].toLowerCase() === 'below' ? -rawV : rawV);
      addEdge(graphFnName, a, b, signedVal);
    }

    // 2b. KA Graphie coordinate sentences (line segments, semicircles, and mixed curve + segments!)
    if (normAlt.length > 15 && edgesByFn.size === 0) {
      const sentences = normAlt.split(/\.\s+/).map((s) => s.trim()).filter(Boolean);
      const parsePts = (txt) =>
        Array.from(txt.matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)).map((pm) => ({
          x: Number(pm[1]),
          y: Number(pm[2])
        }));

      for (const sent of sentences) {
        const sl = sent.toLowerCase();
        const pts = parsePts(sent);
        if (pts.length < 2) continue;

        if (sl.includes('set of segments') || sl.includes('set starts') || sl.includes('line segment')) {
          for (let i = 0; i < pts.length - 1; i++) {
            const p1 = pts[i], p2 = pts[i + 1];
            if (Math.abs(p2.x - p1.x) > 1e-9) {
              addGeomPiece(graphFnName, p1.x, p2.x, (x) => p1.y + ((p2.y - p1.y) * (x - p1.x)) / (p2.x - p1.x));
            }
          }
        } else if (sl.includes('curve')) {
          // Detect semicircular arches: consecutive triples (x1, 0) -> (xm, ±R) -> (x2, 0) where R = (x2-x1)/2
          for (let i = 0; i + 2 < pts.length; i++) {
            const p0 = pts[i], pm = pts[i + 1], p2 = pts[i + 2];
            if (Math.abs(p0.y) < 1e-6 && Math.abs(p2.y) < 1e-6 && p2.x > p0.x) {
              const r = 0.5 * (p2.x - p0.x);
              const cx = 0.5 * (p0.x + p2.x);
              if (Math.abs(pm.x - cx) < 1e-5 && Math.abs(Math.abs(pm.y) - r) < 1e-5) {
                const sg = pm.y >= 0 ? 1 : -1;
                addGeomPiece(graphFnName, p0.x, p2.x, (x) => sg * Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
                i++; // advance past midpoint so p2 can start next arch!
              }
            }
          }
        }
      }
    }

    // Split Vietnamese/English text geometric descriptions into shape clauses when no Graphie alt pieces found yet
    const geomClauses = (normAlt || fullText)
      .split(/\n|;\s*|\.\s+|,\s*(?:và|and)\s+(?=(?:một\s+|a\s+)?(?:nửa|đoạn|cung|semicircle|line))/i)
      .map((c) => c.trim())
      .filter(Boolean);

    if (geomPiecesByFn.size === 0 && edgesByFn.size === 0) {
      for (const clause of geomClauses) {
        // Semicircle descriptions FIRST so semicircle clauses aren't misread as polylines!
        if (/(?:nửa đường tròn|nửa hình tròn|semicircle)/i.test(clause)) {
          const cleanL = clause.replace(/\$/g, '');
          const isBelow = /(?:phía dưới|nằm dưới|dưới trục|below|y\s*<=?\s*0)/i.test(cleanL);
          const sign = isBelow ? -1 : 1;

          const centerRad =
            cleanL.match(/tâm\s*\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)[^.\n]*?bán kính\s*(?:r\s*=\s*|bằng\s*|là\s*)?(\d+(?:[.,]\d+)?)/i) ||
            cleanL.match(/center(?:ed)?\s*(?:at)?\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)[^.\n]*?radius\s*(\d+(?:\.\d+)?)/i);
          if (centerRad) {
            const cx = Number(centerRad[1].replace(',', '.'));
            const cy = Number(centerRad[2].replace(',', '.'));
            const r = Number(centerRad[3].replace(',', '.'));
            addGeomPiece(graphFnName, cx - r, cx + r, (x) => cy + sign * Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
          } else {
            const diamX =
              cleanL.match(/từ\s*x\s*=\s*([+-]?\d+(?:[.,]\d+)?)\s*(?:đến|tới)\s*x\s*=\s*([+-]?\d+(?:[.,]\d+)?)/i) ||
              cleanL.match(/from\s*x\s*=\s*([+-]?\d+(?:\.\d+)?)\s*to\s*x\s*=\s*([+-]?\d+(?:\.\d+)?)/i) ||
              cleanL.match(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*0\s*\)\s*(?:đến|tới|và|to|and)\s*\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*0\s*\)/i);
            if (diamX) {
              const x1 = Number(diamX[1].replace(',', '.'));
              const x2 = Number(diamX[2].replace(',', '.'));
              const cx = 0.5 * (x1 + x2);
              const r = 0.5 * Math.abs(x2 - x1);
              addGeomPiece(graphFnName, Math.min(x1, x2), Math.max(x1, x2), (x) => sign * Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
            }
          }
          continue;
        }

        // Piecewise-linear vertex paths
        if (/(?:đoạn thẳng|gấp khúc|nối|đi qua các điểm|line segment|connecting)/i.test(clause)) {
          const ptMatches = Array.from(
            clause.replace(/\$/g, '').matchAll(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/g)
          );
          if (ptMatches.length >= 2) {
            const pts = ptMatches.map((pm) => ({
              x: Number(pm[1].replace(',', '.')),
              y: Number(pm[2].replace(',', '.'))
            }));
            for (let i = 0; i < pts.length - 1; i++) {
              const p1 = pts[i], p2 = pts[i + 1];
              if (Math.abs(p2.x - p1.x) > 1e-9) {
                addGeomPiece(graphFnName, p1.x, p2.x, (x) => p1.y + ((p2.y - p1.y) * (x - p1.x)) / (p2.x - p1.x));
              }
            }
          }
        }
      }
    }

    function queryIntegral(fnName, start, end) {
      if (Math.abs(end - start) < 1e-12) return 0;
      const fallbackKey = edgesByFn.size === 1 ? Array.from(edgesByFn.keys())[0] : (geomPiecesByFn.size === 1 ? Array.from(geomPiecesByFn.keys())[0] : 'f');
      const fnEdges = edgesByFn.get(fnName) || edgesByFn.get(fallbackKey) || [];
      if (fnEdges.length > 0) {
        const visited = new Map([[start, 0]]);
        const queue = [start];
        while (queue.length > 0) {
          const cur = queue.shift();
          const acc = visited.get(cur);
          if (Math.abs(cur - end) < 1e-9) return acc;
          for (const e of fnEdges) {
            if (Math.abs(e.u - cur) < 1e-9) {
              const already = Array.from(visited.keys()).some((k) => Math.abs(k - e.v) < 1e-9);
              if (!already) {
                visited.set(e.v, acc + e.w);
                queue.push(e.v);
              }
            }
          }
        }
      }

      const pieces = geomPiecesByFn.get(fnName) || geomPiecesByFn.get(fallbackKey) || [];
      if (pieces.length > 0) {
        const sign = end >= start ? 1 : -1;
        const lo = Math.min(start, end);
        const hi = Math.max(start, end);
        let covered = 0;
        let sum = 0;
        for (const pc of pieces) {
          const segLo = Math.max(lo, pc.lo);
          const segHi = Math.min(hi, pc.hi);
          if (segHi > segLo + 1e-9) {
            sum += numericIntegrate(pc.fn, segLo, segHi, 32);
            covered += segHi - segLo;
          }
        }
        if (Math.abs(covered - (hi - lo)) < 1e-6) return sign * sum;
      }

      return NaN;
    }

    if (edgesByFn.size === 0 && geomPiecesByFn.size === 0) return null;

    // 3. Locate the target expression in remainingAfterGivens (after stripping all given integral equations!)
    if (!remainingAfterGivens.includes('\\int')) return null;
    // Split into clauses by sentence period or `**` or newline (since cleanLatex collapses \n to space!)
    const candidateLines = remainingAfterGivens
      .split(/(?:\n+|\.\s+(?=\s*(?:\\int|Tìm|Tính|Đưa|\*\*))|\*\*)/)
      .map((l) => l.trim())
      .filter((l) => l.includes('\\int'));
    let chosenLine =
      candidateLines.find((l) => l.includes('[[☃') || l.includes('=')) ||
      candidateLines[candidateLines.length - 1] ||
      remainingAfterGivens;

    const firstIntIdx = chosenLine.indexOf('\\int');
    const beforeInt = chosenLine.slice(0, firstIntIdx);
    const frontMultMatch = beforeInt.match(/([+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)\s*\*?\s*|[+-]\s*)$/);
    const prefixStart = frontMultMatch ? firstIntIdx - frontMultMatch[0].length : firstIntIdx;
    let targetExpr = chosenLine.slice(prefixStart);
    const eqPos = targetExpr.indexOf('=');
    if (eqPos !== -1) targetExpr = targetExpr.slice(0, eqPos).trim();
    targetExpr = targetExpr
      .replace(/\[\[☃[^\]]*\]\]/g, '')
      .replace(/\*\*/g, '')
      .replace(/\s+(?:là|bằng|đưa ra)(?=$|[\s:.,?!]).*$/i, '')
      .replace(/[\s?.!,;:]+$/, '')
      .trim();

    // Parse all integral terms in targetExpr so we can merge adjacent intervals (e.g. \int_{-7}^{-5} f + \int_{-5}^0 f = \int_{-7}^0 f) BEFORE evaluating!
    const parsedInts = [];
    let scanWork = targetExpr;
    let scanGuard = 0;
    while (scanWork.includes('\\int') && scanGuard++ < 12) {
      const intPos = scanWork.indexOf('\\int');
      let cur = intPos + 4;
      const skipSp = () => { while (cur < scanWork.length && scanWork[cur] === ' ') cur++; };
      let loStr = null, hiStr = null;
      for (let k = 0; k < 2; k++) {
        skipSp();
        if (scanWork[cur] === '_' || scanWork[cur] === '^') {
          const kind = scanWork[cur++];
          skipSp();
          if (scanWork[cur] === '{') {
            const grp = findBalancedGroup(scanWork, cur, '{', '}');
            if (!grp) return null;
            if (kind === '_') loStr = grp.content.trim();
            else hiStr = grp.content.trim();
            cur = grp.endIdx;
          } else {
            const m = scanWork.slice(cur).match(/^[+-]?[a-zA-Z0-9.]+/);
            if (!m) return null;
            if (kind === '_') loStr = m[0];
            else hiStr = m[0];
            cur += m[0].length;
          }
        }
      }
      if (loStr === null || hiStr === null) return null;
      let depth = 0, diffStart = -1, diffEnd = -1, intVar = null;
      for (let j = cur; j < scanWork.length; j++) {
        const ch = scanWork[j];
        if ('({['.includes(ch)) depth++;
        else if (')}]'.includes(ch)) depth = Math.max(0, depth - 1);
        if (depth === 0 && ch === 'd' && /[a-zA-Z]/.test(scanWork[j + 1] || '') && !/[a-zA-Z]/.test(scanWork[j - 1] || '') && !/[a-zA-Z]/.test(scanWork[j + 2] || '')) {
          diffStart = j;
          intVar = scanWork[j + 1];
          diffEnd = j + 2;
          break;
        }
      }
      if (diffEnd === -1 || !intVar) return null;
      const a = evalConstantLatex(loStr);
      const b = evalConstantLatex(hiStr);
      const innerStr = scanWork.slice(cur, diffStart).replace(/[\s*]+$/, '').trim();
      const idxTok = parsedInts.length;
      parsedInts.push({ a, b, innerStr, intVar, decomp: decomposeLinearIntegrand(innerStr, intVar) });
      scanWork = `${scanWork.slice(0, intPos)}__INT${idxTok}__${scanWork.slice(diffEnd)}`;
    }

    if (parsedInts.length === 0) return null;

    // Fast path: if expression is a pure linear combination of single-function integrals (e.g. \int_{-7}^{-5} f + \int_{-5}^0 f),
    // merge adjacent/chained bounds per function first!
    let exprWork = scanWork;
    let directMergedTotal = NaN;
    if (
      parsedInts.length >= 2 &&
      parsedInts.every((pi) => pi.decomp.fnTerms.length === 1 && !pi.decomp.explicitFn) &&
      /^(?:\s*[+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)?\s*\*?\s*__INT\d+__\s*)+$/.test(scanWork)
    ) {
      const segsByFn = new Map();
      const termRe = /([+-]?\s*(?:\\frac\{[^}]+\}\{[^}]+\}|\d+(?:\.\d+)?)?\s*\*?\s*)__INT(\d+)__/g;
      for (const tm of scanWork.matchAll(termRe)) {
        const kOuter = tm[1].trim() ? parseCoeffString(tm[1]).toNumber() : 1;
        const pi = parsedInts[Number(tm[2])];
        const ft = pi.decomp.fnTerms[0];
        const c = kOuter * ft.coeff;
        if (!segsByFn.has(ft.fnName)) segsByFn.set(ft.fnName, []);
        segsByFn.get(ft.fnName).push({ a: pi.a, b: pi.b, c });
      }
      let sumAll = 0;
      let allOk = true;
      for (const [fnName, segs] of segsByFn.entries()) {
        // Iteratively merge pairs with matching |c| and shared endpoint!
        const pool = segs.map((s) => ({ ...s }));
        let mergedAny = true;
        while (mergedAny) {
          mergedAny = false;
          for (let i = 0; i < pool.length && !mergedAny; i++) {
            for (let j = i + 1; j < pool.length && !mergedAny; j++) {
              const s1 = pool[i], s2 = pool[j];
              if (Math.abs(s1.c - s2.c) < 1e-9) {
                if (Math.abs(s1.b - s2.a) < 1e-9) {
                  pool[i] = { a: s1.a, b: s2.b, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                } else if (Math.abs(s2.b - s1.a) < 1e-9) {
                  pool[i] = { a: s2.a, b: s1.b, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                }
              } else if (Math.abs(s1.c + s2.c) < 1e-9) {
                // c*\int_a^m - c*\int_b^m = c*\int_a^b, or c*\int_m^b - c*\int_m^a = c*\int_a^b
                if (Math.abs(s1.b - s2.b) < 1e-9) {
                  pool[i] = { a: s1.a, b: s2.a, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                } else if (Math.abs(s1.a - s2.a) < 1e-9) {
                  pool[i] = { a: s2.b, b: s1.b, c: s1.c };
                  pool.splice(j, 1);
                  mergedAny = true;
                }
              }
            }
          }
        }
        for (const s of pool) {
          const qv = queryIntegral(fnName, s.a, s.b);
          if (!Number.isFinite(qv)) { allOk = false; break; }
          sumAll += s.c * qv;
        }
        if (!allOk) break;
      }
      if (allOk) directMergedTotal = sumAll;
    }

    let total = directMergedTotal;
    if (!Number.isFinite(total)) {
      for (let i = 0; i < parsedInts.length; i++) {
        const pi = parsedInts[i];
        let intVal = 0;
        for (const ft of pi.decomp.fnTerms) {
          const qv = queryIntegral(ft.fnName, pi.a, pi.b);
          if (!Number.isFinite(qv)) return null;
          intVal += ft.coeff * qv;
        }
        if (pi.decomp.explicitFn) {
          const ev = numericIntegrate(pi.decomp.explicitFn, pi.a, pi.b, 32);
          if (!Number.isFinite(ev)) return null;
          intVal += ev;
        }
        const safeIntVal = Math.abs(intVal) < 1e-11 ? '0' : intVal.toFixed(12);
        exprWork = exprWork.replace(`__INT${i}__`, `(${safeIntVal})`);
      }
      try {
        total = compileGeneralMathFn(exprWork, [])({});
      } catch (_) {
        return null;
      }
    }
    if (!Number.isFinite(total)) return null;

    if (widgetType === 'radio' && Array.isArray(choices) && choices.length > 0) {
      const idx = findChoiceIndexByNumber(choices, total, 1e-3);
      if (idx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: idx,
          steps: [
            `Áp dụng tính chất tuyến tính, đổi cận và cộng đoạn tích phân`,
            `Giá trị tích phân = ${Number(total.toFixed(4))} → Chọn đáp án ${String.fromCharCode(65 + idx)}`
          ]
        };
      }
    }

    const sym = numberToExactSymbolic(total, true, 3, fullText);
    if (!sym) return null;
    return {
      ok: true,
      action: 'input',
      latex: sym.latex,
      plainNumeric: sym.plainNumeric,
      keystrokes: sym.keystrokes,
      steps: [
        `Áp dụng tính chất tuyến tính, đổi cận (∫_b^a = -∫_a^b) và cộng đoạn tích phân`,
        `Kết quả tích phân = ${sym.latex}`
      ]
    };
  }

  // =========================================================================
  // 6. Chapter 4 Complete Probability Engine
  // =========================================================================

  /**
   * Parse Markdown two-way contingency tables (`| ... | ... |`), automatically handling
   * tables both WITH and WITHOUT "Tổng" / "Cộng" / "Total" summary rows & columns!
   */
  function parseTwoWayTable(markdown) {
    if (!markdown || !markdown.includes('|')) return null;
    const lines = String(markdown)
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('|') && l.endsWith('|'));
    if (lines.length < 3) return null;

    const splitRow = (line) =>
      line
        .slice(1, -1)
        .split('|')
        .map((c) => c.replace(/\$/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim());

    const isSepRow = (cells) => cells.every((c) => /^:?-{2,}:?$/.test(c));
    const isTotalLabel = (lbl) => /^(?:tổng(?:\s*cộng|\s*số)?|cộng|total)$/i.test(lbl.trim());

    const headerCells = splitRow(lines[0]);
    let dataStart = 1;
    if (dataStart < lines.length && isSepRow(splitRow(lines[dataStart]))) dataStart++;

    const colHeaders = [];
    const activeColIndices = [];
    for (let c = 1; c < headerCells.length; c++) {
      if (!isTotalLabel(headerCells[c])) {
        colHeaders.push(headerCells[c]);
        activeColIndices.push(c);
      }
    }
    if (colHeaders.length < 2) return null;

    const rowHeaders = [];
    const cells = [];
    for (let r = dataStart; r < lines.length; r++) {
      const rCells = splitRow(lines[r]);
      if (rCells.length < activeColIndices.length + 1) continue;
      if (isSepRow(rCells)) continue;
      const rLabel = rCells[0];
      if (isTotalLabel(rLabel)) continue;
      const rowVals = [];
      let valid = true;
      for (const ci of activeColIndices) {
        const num = Number(rCells[ci].replace(/\{,\}/g, '.').replace(',', '.'));
        if (!Number.isFinite(num)) { valid = false; break; }
        rowVals.push(num);
      }
      if (valid) {
        rowHeaders.push(rLabel);
        cells.push(rowVals);
      }
    }
    if (rowHeaders.length < 2) return null;

    const rowSums = cells.map((row) => row.reduce((a, b) => a + b, 0));
    const colSums = colHeaders.map((_, c) => cells.reduce((s, row) => s + row[c], 0));
    const grandTotal = rowSums.reduce((a, b) => a + b, 0);
    if (grandTotal <= 0) return null;

    return { rowHeaders, colHeaders, cells, rowSums, colSums, grandTotal };
  }

  function normalizeViPhrase(s) {
    return String(s || '')
      .replace(/\\text\s*\{([^}]*)\}/g, '$1')
      .replace(/\$/g, '')
      .replace(/\*\*/g, '')
      .replace(/[."“”'?!:;()]/g, ' ')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Match a Vietnamese phrase against table rowHeaders / colHeaders (longest header match wins
   * so "không thích bóng đá" beats "thích bóng đá" and "không nuôi thú cưng" beats "có nuôi thú cưng"!).
   */
  function matchTableDimension(table, phrase) {
    const normPhrase = normalizeViPhrase(phrase);
    if (!normPhrase) return null;

    const candidates = [];
    table.rowHeaders.forEach((h, idx) => candidates.push({ axis: 'row', idx, norm: normalizeViPhrase(h), raw: h }));
    table.colHeaders.forEach((h, idx) => candidates.push({ axis: 'col', idx, norm: normalizeViPhrase(h), raw: h }));

    // 1. Direct substring match of full normalized header (longest first!)
    const direct = candidates
      .filter((c) => c.norm.length > 0 && normPhrase.includes(c.norm))
      .sort((a, b) => b.norm.length - a.norm.length);
    if (direct.length > 0) {
      // Guard against positive header matching inside "không <header>"
      for (const d of direct) {
        if (!d.norm.includes('không') && normPhrase.includes(`không ${d.norm}`)) continue;
        return d;
      }
    }

    // 2. Strip leading action/auxiliary words ("đi ", "có ", "bị ", "học ") from headers and retry
    const stripped = candidates
      .map((c) => ({
        ...c,
        shortNorm: c.norm.replace(/^(?:đi|có|là|học|môn|loại)\s+/, '').trim()
      }))
      .filter((c) => c.shortNorm.length >= 2 && normPhrase.includes(c.shortNorm))
      .sort((a, b) => b.shortNorm.length - a.shortNorm.length);

    for (const st of stripped) {
      if (!st.norm.includes('không') && normPhrase.includes(`không ${st.shortNorm}`)) continue;
      return st;
    }

    return null;
  }

  /**
   * Sub-solver 4.1: Compound Event Interpretation (`interpret-probabilities-compound-events`)
   * Supports BOTH Formula -> Verbal Vietnamese choice AND Verbal prompt -> Symbolic choice!
   */
  function solveCompoundEventInterpretation(rawContent, choices) {
    if (!Array.isArray(choices) || choices.length < 2) return null;

    // Normalize helper that strips markdown bold/italic (*, **) as well as quotes/punctuation
    const normStrip = (s) => normalizeViPhrase(String(s || '').replace(/\*/g, ''));

    // 1. Extract event definitions:
    //    (a) Markdown symbol table: | $B_1$ | Lượt quay đầu tiên rơi vào ô phá sản |
    //    (b) Prose: "Gọi $A$ là biến cố <desc> và $B$ là biến cố <desc>"
    const eventMap = new Map(); // canonical base sym (e.g. 'A', 'B_1') -> { sym, full, core, negFull?, negCore? }
    const stripGenericSubj = (desc) =>
      desc
        .replace(/^(?:một\s+)?(?:học sinh|sinh viên|người|thành viên|khách hàng|bệnh nhân|sản phẩm|vận động viên|công nhân|trẻ em)(?:\s+được\s+chọn|\s+đó)?\s*(?:là\s+)?/, '')
        .trim();

    const tableLines = String(rawContent)
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('|') && l.endsWith('|'));

    for (const line of tableLines) {
      const cells = line.slice(1, -1).split('|').map((c) => c.trim());
      if (cells.length < 2) continue;
      if (/^:?-{2,}:?$/.test(cells[0])) continue;
      const symCell = cleanLatex(cells[0].replace(/\$/g, '').replace(/\*/g, '')).trim();
      const descCell = normStrip(cells[1]);
      if (!descCell) continue;

      const compTableM = symCell.match(/^([A-Z](?:_\{?\d+\}?)?)\s*(?:\^\s*\{?\s*[cC]\s*\}?|')$/);
      const overTableM = symCell.match(/^\\(?:overline|bar)\s*\{\s*([A-Z](?:_\{?\d+\}?)?)\s*\}$/);
      const baseTableM = symCell.match(/^([A-Z](?:_\{?\d+\}?)?)$/);
      if (compTableM || overTableM) {
        const baseSym = (compTableM ? compTableM[1] : overTableM[1]).replace(/[{}]/g, '');
        const prev = eventMap.get(baseSym) || { sym: baseSym, full: '', core: '' };
        prev.negFull = descCell;
        prev.negCore = stripGenericSubj(descCell) || descCell;
        eventMap.set(baseSym, prev);
      } else if (baseTableM) {
        const baseSym = baseTableM[1].replace(/[{}]/g, '');
        const prev = eventMap.get(baseSym) || { sym: baseSym };
        prev.full = descCell;
        prev.core = stripGenericSubj(descCell) || descCell;
        eventMap.set(baseSym, prev);
      }
    }

    const defClean = rawContent.replace(/\*\*/g, '');
    const defRegex = /(?:Gọi|và)\s*\$([A-Z](?:_\{?\d+\}?)?)\$(?:\s*là\s*biến\s*cố)\s*([^.\n]+?)(?=\s+và\s+\$[A-Z](?:_\{?\d+\}?)?\$\s*là\s*biến\s*cố|[.\n]|$)/gi;
    for (const m of defClean.matchAll(defRegex)) {
      const sym = m[1].replace(/[{}]/g, '').trim();
      const rawDesc = normStrip(m[2]);
      const core = stripGenericSubj(rawDesc);
      eventMap.set(sym, { ...(eventMap.get(sym) || {}), sym, full: rawDesc, core: core || rawDesc });
    }
    if (eventMap.size < 2) return null;

    // Parse symbolic expression like P(A \cap B), P(S_1^C \cap S_2^C), P(B_2 \mid B_1^C), P(\overline{A} \mid B)
    function parseSymbolicProbExpr(str) {
      const m = String(str).match(/P\s*\(\s*([^)]+?)\s*\)/);
      if (!m) return null;
      const inner = cleanLatex(m[1]).trim();

      let op = null;
      let parts = null;
      if (/\\mid|\|/.test(inner)) {
        op = 'GIVEN';
        parts = inner.split(/\\mid|\|/);
      } else if (/\\cap\b/.test(inner)) {
        op = 'AND';
        parts = inner.split(/\\cap\b/);
      } else if (/\\cup\b/.test(inner)) {
        op = 'OR';
        parts = inner.split(/\\cup\b/);
      }
      if (!op || !parts || parts.length !== 2) return null;

      const parseAtom = (atomStr) => {
        const a = atomStr.trim();
        const overM = a.match(/^\\(?:overline|bar)\s*\{\s*([A-Z](?:_\{?\d+\}?)?)\s*\}$/);
        if (overM) return { sym: overM[1].replace(/[{}]/g, ''), neg: true };
        const compM = a.match(/^([A-Z](?:_\{?\d+\}?)?)\s*(?:\^\s*\{\s*(?:\\text\s*\{\s*[cC]\s*\}|[cC])\s*\}|\^\s*[cC]|')$/);
        if (compM) return { sym: compM[1].replace(/[{}]/g, ''), neg: true };
        const plainM = a.match(/^([A-Z](?:_\{?\d+\}?)?)$/);
        if (plainM) return { sym: plainM[1].replace(/[{}]/g, ''), neg: false };
        return null;
      };

      const first = parseAtom(parts[0]);
      const second = parseAtom(parts[1]);
      if (!first || !second) return null;
      return { op, first, second };
    }

    // Parse verbal Vietnamese description into { op, first: {sym, neg}, second: {sym, neg} }
    function parseVerbalProbDesc(text) {
      const norm = normStrip(text);
      const allEvents = Array.from(eventMap.values());

      const parseClauseAtom = (clause) => {
        // 1. Check explicit negative descriptions from table FIRST (longest first so "không phải là lá bích" beats "là lá bích"!)
        const negCandidates = allEvents
          .filter((ev) => ev.negCore && ev.negCore.length >= 4)
          .sort((a, b) => b.negCore.length - a.negCore.length);
        for (const ev of negCandidates) {
          if (clause.includes(ev.negCore)) return { sym: ev.sym, neg: true };
        }
        // 2. Check positive descriptions
        const posCandidates = allEvents
          .filter((ev) => ev.core && ev.core.length >= 2)
          .sort((a, b) => b.core.length - a.core.length);
        for (const ev of posCandidates) {
          const idx = clause.indexOf(ev.core);
          if (idx !== -1) {
            const before = clause.slice(Math.max(0, idx - 22), idx);
            const neg = /(?:^|\s)không(?=\s|$)/.test(before);
            return { sym: ev.sym, neg };
          }
        }
        // 3. Token-overlap fallback (handles slight pronoun/word variations like "anh ấy không thực hiện thành công cú ném thứ nhất"!)
        const clauseNeg = /(?:^|\s)không(?:\s+phải)?(?=\s|$)/.test(clause);
        const ord1 = /(?:thứ nhất|đầu tiên|lần đầu|lần 1)/.test(clause);
        const ord2 = /(?:thứ hai|lần hai|lần 2)/.test(clause);
        let bestEv = null;
        let bestScore = 0;
        for (const ev of allEvents) {
          const refText = (clauseNeg && ev.negCore) ? ev.negCore : (ev.core || '');
          const evOrd1 = /(?:thứ nhất|đầu tiên|lần đầu|lần 1)/.test(refText) || ev.sym.endsWith('_1');
          const evOrd2 = /(?:thứ hai|lần hai|lần 2)/.test(refText) || ev.sym.endsWith('_2');
          if ((ord1 && !evOrd1) || (ord2 && !evOrd2)) continue;
          const words = refText.split(/\s+/).filter((w) => w.length >= 2 && w !== 'không' && w !== 'phải');
          if (words.length === 0) continue;
          const hits = words.filter((w) => clause.includes(w)).length;
          const ratio = hits / words.length;
          if (ratio >= 0.55 && hits > bestScore) {
            bestScore = hits;
            bestEv = ev;
          }
        }
        if (bestEv) return { sym: bestEv.sym, neg: clauseNeg };
        return null;
      };

      // Conditional: "<main>, biết rằng / với điều kiện <cond>" or "biết rằng <cond>, xác suất <main>"
      const condTerms = ['biết rằng', 'với điều kiện là', 'với điều kiện', 'nếu biết rằng', 'nếu biết', 'khi biết'];
      for (const ct of condTerms) {
        const pos = norm.indexOf(ct);
        if (pos !== -1) {
          if (pos < 8) {
            const rest = norm.slice(pos + ct.length);
            const xsPos = rest.indexOf('xác suất');
            if (xsPos !== -1) {
              const condAtom = parseClauseAtom(rest.slice(0, xsPos));
              const mainAtom = parseClauseAtom(rest.slice(xsPos + 8));
              if (mainAtom && condAtom) return { op: 'GIVEN', first: mainAtom, second: condAtom };
            }
          } else {
            const mainAtom = parseClauseAtom(norm.slice(0, pos));
            const condAtom = parseClauseAtom(norm.slice(pos + ct.length));
            if (mainAtom && condAtom) return { op: 'GIVEN', first: mainAtom, second: condAtom };
          }
        }
      }

      if (/(?:^|\s)hoặc(?=\s|$)/.test(norm)) {
        const sp = norm.split(/(?:^|\s)hoặc(?=\s|$)/);
        if (sp.length >= 2) {
          const a1 = parseClauseAtom(sp[0]);
          const a2 = parseClauseAtom(sp.slice(1).join(' hoặc '));
          if (a1 && a2) return { op: 'OR', first: a1, second: a2 };
        }
      }

      if (/(?:^|\s)và(?=\s|$)/.test(norm)) {
        const sp = norm.split(/(?:^|\s)và(?=\s|$)/);
        if (sp.length >= 2) {
          const a1 = parseClauseAtom(sp[0]);
          const a2 = parseClauseAtom(sp.slice(1).join(' và '));
          if (a1 && a2) return { op: 'AND', first: a1, second: a2 };
        }
      }

      // Condensed conjunction: "cả hai cú ném" / "cả hai lượt quay" / "cả hai lá bài" (for X_1 & X_2 pair!)
      if (norm.includes('cả hai') && allEvents.length === 2) {
        const e1 = allEvents.find((e) => e.sym.endsWith('_1')) || allEvents[0];
        const e2 = allEvents.find((e) => e.sym.endsWith('_2')) || allEvents[1];
        const isNegBoth = /(?:^|\s)không(?:\s+phải)?(?=\s|$)/.test(norm);
        return { op: 'AND', first: { sym: e1.sym, neg: isNegBoth }, second: { sym: e2.sym, neg: isNegBoth } };
      }

      return null;
    }

    function astEquals(a, b) {
      if (!a || !b || a.op !== b.op) return false;
      const eqAtom = (x, y) => x.sym === y.sym && x.neg === y.neg;
      if (eqAtom(a.first, b.first) && eqAtom(a.second, b.second)) return true;
      if ((a.op === 'AND' || a.op === 'OR') && eqAtom(a.first, b.second) && eqAtom(a.second, b.first)) {
        return true;
      }
      return false;
    }

    // Direction 1: Prompt has symbolic $P(...)$, choices are verbal Vietnamese
    const promptSym = parseSymbolicProbExpr(rawContent);
    if (promptSym) {
      const idx = choices.findIndex((ch) => astEquals(promptSym, parseVerbalProbDesc(ch.content || ch.latex || '')));
      if (idx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: idx,
          steps: [
            `Phân tích biểu thức xác suất: phép toán ${promptSym.op === 'GIVEN' ? 'điều kiện (biết rằng)' : promptSym.op === 'AND' ? 'giao (và)' : 'hợp (hoặc)'}`,
            `Đối chiếu biến cố và phần bù → Chọn đáp án ${String.fromCharCode(65 + idx)}`
          ]
        };
      }
    }

    // Direction 2: Prompt asks verbal meaning ("biểu diễn xác suất ..."), choices are symbolic $P(...)$
    const qPos = rawContent.toLowerCase().lastIndexOf('xác suất');
    if (qPos !== -1) {
      const promptVerbal = parseVerbalProbDesc(rawContent.slice(qPos));
      if (promptVerbal) {
        const idx = choices.findIndex((ch) => astEquals(promptVerbal, parseSymbolicProbExpr(ch.content || ch.latex || '')));
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [
              `Chuyển phát biểu lời văn sang kí hiệu xác suất (chú ý thứ tự P(kết luận | điều kiện))`,
              `Chọn đáp án ${String.fromCharCode(65 + idx)}`
            ]
          };
        }
      }
    }

    return null;
  }

  /**
   * Universal independence radio-choice selector (supports BOTH single-select AND multipleSelect!).
   */
  function selectIndependenceChoices(choices, isIndep, multipleSelect = false) {
    if (!Array.isArray(choices) || choices.length === 0) return [];
    const matched = [];
    choices.forEach((ch, idx) => {
      const raw = String(ch.content || ch.latex || '');
      const cleanRaw = cleanLatex(raw);
      const textOnly = raw.replace(/\$[^$]*\$/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();

      // Check symbolic independence identities (e.g. P(A|B)=P(A), P(B|A)=P(B), P(A∩B)=P(A)·P(B), vs \neq)
      const hasNeq = /\\neq|≠|!=/.test(cleanRaw);
      const hasIndepFormula =
        !hasNeq &&
        (/P\s*\(\s*[AB]\s*(?:\\mid|\|)\s*[AB]\s*\)\s*=\s*P\s*\(\s*[AB]\s*\)/.test(cleanRaw) ||
          /P\s*\(\s*[AB]\s*\\cap\s*[AB]\s*\)\s*=\s*P\s*\(\s*[AB]\s*\)\s*\*?\s*P\s*\(\s*[AB]\s*\)/.test(cleanRaw));

      const mentionsDep =
        hasNeq ||
        textOnly.startsWith('không') ||
        textOnly.startsWith('sai') ||
        textOnly.startsWith('phụ thuộc') ||
        textOnly.includes('không độc lập') ||
        textOnly.includes('không phải') ||
        textOnly.includes('phụ thuộc');
      const mentionsIndep =
        !mentionsDep &&
        (hasIndepFormula ||
          textOnly.startsWith('có') ||
          textOnly.startsWith('đúng') ||
          textOnly.startsWith('độc lập') ||
          textOnly.includes('độc lập'));

      if (isIndep ? mentionsIndep : mentionsDep) matched.push(idx);
    });
    if (!multipleSelect && matched.length > 1) return [matched[0]];
    return matched;
  }

  function selectIndependenceChoice(choices, isIndep) {
    const arr = selectIndependenceChoices(choices, isIndep, false);
    return arr.length > 0 ? arr[0] : -1;
  }

  function buildTwoDicePredicate(desc) {
    const d = normalizeViPhrase(desc);
    // Die 1 specific condition
    if (/(?:xúc xắc|con|lần)\s*(?:thứ nhất|đầu tiên|1|một)/.test(d)) {
      const sub = d.replace(/^.*?(?:thứ nhất|đầu tiên|1|một)/, '');
      const mFace = sub.match(/(?:mặt|số|bằng|là)\s*(\d+)/) || sub.match(/\b([1-6])\b/);
      if (mFace) { const k = Number(mFace[1]); return ([d1]) => d1 === k; }
      const p1 = buildDiePredicate(sub);
      if (p1) return ([d1]) => p1(d1);
    }
    // Die 2 specific condition
    if (/(?:xúc xắc|con|lần)\s*(?:thứ hai|2|hai)/.test(d)) {
      const sub = d.replace(/^.*?(?:thứ hai|2|hai)/, '');
      const mFace = sub.match(/(?:mặt|số|bằng|là)\s*(\d+)/) || sub.match(/\b([1-6])\b/);
      if (mFace) { const k = Number(mFace[1]); return ([, d2]) => d2 === k; }
      const p2 = buildDiePredicate(sub);
      if (p2) return ([, d2]) => p2(d2);
    }
    // Same number / doubles ("cùng một số", "cùng mặt", "giống nhau")
    if (/(?:cùng một số|cùng số|cùng mặt|giống nhau|bằng nhau)/.test(d)) {
      return ([d1, d2]) => d1 === d2;
    }
    if (/(?:khác nhau|khác số|khác mặt)/.test(d)) {
      return ([d1, d2]) => d1 !== d2;
    }
    // Sum conditions ("tổng ... bằng 8", "tổng lớn hơn 7", "tổng là số chẵn")
    if (d.includes('tổng')) {
      if (d.includes('chẵn')) return ([d1, d2]) => (d1 + d2) % 2 === 0;
      if (d.includes('lẻ')) return ([d1, d2]) => (d1 + d2) % 2 === 1;
      const geM = d.match(/(?:lớn hơn hoặc bằng|ít nhất|từ)\s*(\d+)/);
      if (geM) { const k = Number(geM[1]); return ([d1, d2]) => d1 + d2 >= k; }
      const leM = d.match(/(?:nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|không vượt quá)\s*(\d+)/);
      if (leM) { const k = Number(leM[1]); return ([d1, d2]) => d1 + d2 <= k; }
      const gtM = d.match(/lớn hơn\s*(\d+)/);
      if (gtM) { const k = Number(gtM[1]); return ([d1, d2]) => d1 + d2 > k; }
      const ltM = d.match(/(?:nhỏ hơn|bé hơn)\s*(\d+)/);
      if (ltM) { const k = Number(ltM[1]); return ([d1, d2]) => d1 + d2 < k; }
      const eqM = d.match(/(?:bằng|là)\s*(\d+)/) || d.match(/\b(\d+)\b/);
      if (eqM) { const k = Number(eqM[1]); return ([d1, d2]) => d1 + d2 === k; }
    }
    // At least one die shows face k
    const atLeastOne = d.match(/ít nhất một.*?(?:mặt|số)\s*(\d+)/);
    if (atLeastOne) {
      const k = Number(atLeastOne[1]);
      return ([d1, d2]) => d1 === k || d2 === k;
    }
    return null;
  }

  function buildStandard52Deck() {
    const suits = ['cơ', 'rô', 'chuồn', 'bích'];
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const cards = [];
    for (const s of suits) {
      const color = s === 'cơ' || s === 'rô' ? 'đỏ' : 'đen';
      for (const r of ranks) {
        const isFace = ['J', 'Q', 'K'].includes(r);
        const numVal = /^\d+$/.test(r) ? Number(r) : null;
        cards.push({ suit: s, rank: r, color, isFace, numVal });
      }
    }
    return cards;
  }

  function buildCardPredicate(desc) {
    const d = normalizeViPhrase(desc);
    const negated = d.includes('không phải');
    const wrap = (fn) => (negated ? (c) => !fn(c) : fn);

    if (/(?:^|\s)(?:lá\s+)?cơ(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'cơ');
    if (/(?:^|\s)(?:lá\s+)?rô(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'rô');
    if (/(?:^|\s)(?:lá\s+)?bích(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'bích');
    if (/(?:^|\s)(?:lá\s+)?(?:chuồn|nhép|tép)(?=\s|$|[.,;:])/.test(d)) return wrap((c) => c.suit === 'chuồn');
    if (d.includes('màu đỏ') || /(?:^|\s)lá\s+đỏ(?=\s|$|[.,;:])/.test(d) || d.endsWith(' đỏ')) return wrap((c) => c.color === 'đỏ');
    if (d.includes('màu đen') || /(?:^|\s)lá\s+đen(?=\s|$|[.,;:])/.test(d) || d.endsWith(' đen')) return wrap((c) => c.color === 'đen');
    if (d.includes('hình người') || d.includes('lá hình') || d.includes('j, q, k') || d.includes('j q k')) {
      return wrap((c) => c.isFace);
    }
    if (d.includes('lá số')) return wrap((c) => c.numVal !== null);
    if (d.includes('số chẵn')) return wrap((c) => c.numVal !== null && c.numVal % 2 === 0);
    if (d.includes('số lẻ')) return wrap((c) => c.numVal !== null && c.numVal % 2 === 1);
    const rankMatch = d.match(/lá\s*(?:bài\s+)?(10|[2-9]|át|bồi|đầm|già|[ajqk])(?=\s|$|[.,;:])/i);
    if (rankMatch) {
      const tok = rankMatch[1].toUpperCase();
      const rk = tok === 'ÁT' ? 'A' : tok === 'BỒI' ? 'J' : tok === 'ĐẦM' ? 'Q' : tok === 'GIÀ' ? 'K' : tok;
      return wrap((c) => c.rank === rk);
    }
    return null;
  }

  function buildDiePredicate(desc) {
    const d = normalizeViPhrase(desc);
    if (d.includes('số chẵn') || d.endsWith('là chẵn')) return (x) => x % 2 === 0;
    if (d.includes('số lẻ') || d.endsWith('là lẻ')) return (x) => x % 2 === 1;
    if (d.includes('nguyên tố')) return (x) => x === 2 || x === 3 || x === 5;
    if (d.includes('hợp số')) return (x) => x === 4 || x === 6;
    const divM = d.match(/(?:chia hết cho|bội của)\s*(\d+)/);
    if (divM) { const k = Number(divM[1]); return (x) => x % k === 0; }
    const facM = d.match(/ước của\s*(\d+)/);
    if (facM) { const k = Number(facM[1]); return (x) => k % x === 0; }
    const geM = d.match(/(?:lớn hơn hoặc bằng|ít nhất|từ)\s*(\d+)/);
    if (geM) { const k = Number(geM[1]); return (x) => x >= k; }
    const leM = d.match(/(?:nhỏ hơn hoặc bằng|bé hơn hoặc bằng|nhiều nhất|không vượt quá)\s*(\d+)/);
    if (leM) { const k = Number(leM[1]); return (x) => x <= k; }
    const gtM = d.match(/lớn hơn\s*(\d+)/);
    if (gtM) { const k = Number(gtM[1]); return (x) => x > k; }
    const ltM = d.match(/(?:nhỏ hơn|bé hơn)\s*(\d+)/);
    if (ltM) { const k = Number(ltM[1]); return (x) => x < k; }
    const eqM = d.match(/(?:bằng|là mặt|là số)\s*(\d+)/);
    if (eqM) { const k = Number(eqM[1]); return (x) => x === k; }
    return null;
  }

  function viWordToSmallInt(w) {
    const map = {
      'không': 0, 'một': 1, 'hai': 2, 'ba': 3, 'bốn': 4, 'tư': 4,
      'năm': 5, 'sáu': 6, 'bảy': 7, 'tám': 8, 'chín': 9, 'mười': 10,
      'mười một': 11, 'mười hai': 12, 'hai mươi': 20
    };
    const norm = String(w || '').toLowerCase().trim();
    if (norm in map) return map[norm];
    if (/^\d+$/.test(norm)) return Number(norm);
    return undefined;
  }

  function buildCoinSampleSpace(numCoins) {
    let space = [[]];
    for (let i = 0; i < numCoins; i++) {
      const next = [];
      for (const cur of space) {
        next.push([...cur, 'N'], [...cur, 'S']);
      }
      space = next;
    }
    return space;
  }

  function buildCoinPredicate(desc) {
    const d = normalizeViPhrase(desc);
    const targetSide = d.includes('sấp') && !d.includes('ngửa') ? 'S' : 'N';

    if (/(?:thứ nhất|đầu tiên|lần đầu|đồng 1|lần 1)/.test(d)) return (o) => o[0] === targetSide;
    if (/(?:thứ hai|lần hai|đồng 2|lần 2)/.test(d)) return (o) => o[1] === targetSide;
    if (/(?:thứ ba|lần ba|đồng 3|lần 3)/.test(d)) return (o) => o[2] === targetSide;
    if (/(?:cùng mặt|cùng kết quả|giống nhau)/.test(d)) return (o) => o.every((x) => x === o[0]);
    if (/(?:khác mặt|khác kết quả|khác nhau)/.test(d)) return (o) => new Set(o).size > 1;
    if (/(?:cả hai|cả ba|tất cả)\s*(?:đồng xu\s*)?(?:đều\s*)?(?:xuất hiện\s*)?(?:mặt\s*)?(?:ngửa|sấp)/.test(d)) {
      return (o) => o.every((x) => x === targetSide);
    }

    const exactM = d.match(/đúng\s*(một|hai|ba|không|\d+)/);
    if (exactM) {
      const k = viWordToSmallInt(exactM[1]);
      if (k !== undefined) return (o) => o.filter((x) => x === targetSide).length === k;
    }
    const atLeastM = d.match(/ít nhất\s*(một|hai|ba|\d+)/);
    if (atLeastM) {
      const k = viWordToSmallInt(atLeastM[1]);
      if (k !== undefined) return (o) => o.filter((x) => x === targetSide).length >= k;
    }
    const atMostM = d.match(/(?:nhiều nhất|tối đa)\s*(một|hai|ba|\d+)/);
    if (atMostM) {
      const k = viWordToSmallInt(atMostM[1]);
      if (k !== undefined) return (o) => o.filter((x) => x === targetSide).length <= k;
    }
    return null;
  }

  /**
   * Parse explicit symbolic probability assignments like $P(A)=0{,}4$, $P(A \cap B)=\frac{1}{6}$, $P(A \mid B)=0{,}3$.
   */
  function extractSymbolicProbAssignments(rawContent) {
    const map = {};
    const blocks = Array.from(String(rawContent).matchAll(/\$([^$]+)\$/g)).map((m) => m[1]);
    for (const blk of blocks) {
      const cleaned = cleanLatex(blk);
      for (const m of cleaned.matchAll(/P\s*\(\s*([^)]+?)\s*\)\s*=\s*([+-]?(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+(?:\.\d+)?)\s*(%)?))/g)) {
        const exprKey = m[1].replace(/\s+/g, '');
        let fracVal = null;
        if (m[3] && m[4]) {
          fracVal = new Frac(BigInt(m[3]), BigInt(m[4]));
        } else if (m[5] !== undefined) {
          fracVal = Frac.fromNumberString(m[5]);
          if (m[6] === '%') fracVal = fracVal.div(new Frac(100n, 1n));
        }
        if (!fracVal) continue;
        if (/^[A-Z]$/.test(exprKey)) map[`P(${exprKey})`] = fracVal;
        else if (/^([A-Z])\\cap([A-Z])$/.test(exprKey)) {
          const [, u, v] = exprKey.match(/^([A-Z])\\cap([A-Z])$/);
          map[`P(${u}&${v})`] = fracVal;
          map[`P(${v}&${u})`] = fracVal;
        } else if (/^([A-Z])\\cup([A-Z])$/.test(exprKey)) {
          const [, u, v] = exprKey.match(/^([A-Z])\\cup([A-Z])$/);
          map[`P(${u}|U|${v})`] = fracVal;
          map[`P(${v}|U|${u})`] = fracVal;
        } else if (/^([A-Z])(?:\\mid|\|)([A-Z])$/.test(exprKey)) {
          const [, u, v] = exprKey.match(/^([A-Z])(?:\\mid|\|)([A-Z])$/);
          map[`P(${u}|${v})`] = fracVal;
        }
      }
    }
    return map;
  }

  /**
   * Extract probability numbers (as exact Frac) from a clean segment, ignoring integer count labels like "vòng 1", "lớp 12".
   */
  function extractProbFracsFromText(text) {
    const cleaned = cleanLatex(text).replace(/\$/g, ' ');
    const out = [];
    for (const m of cleaned.matchAll(/(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+(?:\.\d+)?)\s*(%)?)/g)) {
      if (m[1] && m[2]) {
        const f = new Frac(BigInt(m[1]), BigInt(m[2]));
        if (!f.isNegative() && f.toNumber() <= 1) out.push(f);
      } else if (m[3] !== undefined) {
        const rawStr = m[3];
        if (m[4] === '%') {
          const f = Frac.fromNumberString(rawStr).div(new Frac(100n, 1n));
          if (f.toNumber() <= 1) out.push(f);
        } else if (rawStr.includes('.')) {
          const f = Frac.fromNumberString(rawStr);
          if (f.toNumber() > 0 && f.toNumber() < 1) out.push(f);
        }
      }
    }
    return out;
  }

  /**
   * Format an exact probability Frac according to requested rounding or clean decimal/fraction convention.
   */
  function formatProbabilityOutput(frac, roundDec, preferDecimalIfTerminating = false) {
    if (roundDec !== null && roundDec !== undefined) {
      const s = roundFracHalfUp(frac, roundDec);
      return { latex: s, plainNumeric: s, keystrokes: s.split('') };
    }
    if (preferDecimalIfTerminating) {
      const s = frac.toTerminatingDecimalOrFraction(4);
      if (!s.includes('/')) {
        return { latex: s, plainNumeric: s, keystrokes: s.split('') };
      }
    }
    const plain = frac.toPlainFraction();
    return { latex: plain, plainNumeric: plain, keystrokes: fracToKeystrokes(frac) };
  }

  /**
   * Sub-solver 4.2: Multi-widget (3-box / 4-box + single/multi radio) & Single-question Independence (`identifying-dependent-and-independent-events`)
   */
  function solveIndependenceQuestion(rawContent, choices, slug, inputCount, table, multipleSelect = false) {
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();
    const isIndepQuestion =
      slug === 'identifying-dependent-and-independent-events' ||
      lower.includes('độc lập không') ||
      lower.includes('phụ thuộc không') ||
      (inputCount >= 3 && lower.includes('biến cố'));
    if (!isIndepQuestion) return null;

    // Extract event A and B descriptions: supports "Gọi $A$ là biến cố ..., $B$ là biến cố ...", "Gọi $A$ là biến cố ... và $B$ là biến cố ...", AND "- $A$: ..."!
    const evAMatch =
      clean.match(/Gọi\s*\$?A\$?\s*là biến cố\s*([^.\n]+?)(?=(?:\s*,\s*(?:và\s+)?|\s+và\s+)\$?B\$?\s*là biến cố|[.\n]|$)/i) ||
      clean.match(/(?:^|\n)\s*[-•*]?\s*\$?A\$?\s*[:=]\s*([^\n]+)/);
    const evBMatch =
      clean.match(/\$?B\$?\s*là biến cố\s*([^.\n]+)/i) ||
      clean.match(/(?:^|\n)\s*[-•*]?\s*\$?B\$?\s*[:=]\s*([^\n]+)/);

    // Helper to build 3-input OR 4-input multi_widget result (supports both single and multi-select radio!)
    const buildMultiPartResult = (pA, pB, pAB, labelNote) => {
      const cleanedPrompt = cleanLatex(rawContent);
      const asksBgivenA = /P\s*\(\s*B\s*(?:\\mid|\|)\s*A\s*\)/.test(cleanedPrompt) && inputCount >= 4;
      const asksAgivenB = /P\s*\(\s*A\s*(?:\\mid|\|)\s*B\s*\)/.test(cleanedPrompt) && inputCount >= 4;
      const pCond = asksBgivenA ? pAB.div(pA) : pAB.div(pB);
      const isIndep = pAB.equals(pA.mul(pB));
      const radioIdxs = selectIndependenceChoices(choices, isIndep, multipleSelect);
      const inputs = [pA.toPlainFraction(), pB.toPlainFraction(), pAB.toPlainFraction()];
      if (inputCount >= 4 || asksBgivenA || asksAgivenB) {
        inputs.push(pCond.toPlainFraction());
      }
      return {
        ok: true,
        action: 'multi_widget',
        inputs,
        choiceIndex: radioIdxs[0] ?? -1,
        choiceIndices: radioIdxs,
        steps: [
          `${labelNote}: P(A)=${pA.toPlainFraction()}, P(B)=${pB.toPlainFraction()}, P(A∩B)=${pAB.toPlainFraction()}`,
          `Kiểm tra độc lập: P(A∩B) ${isIndep ? '=' : '≠'} P(A)·P(B) ⇒ ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
        ]
      };
    };

    // A. Multi-Widget Questions (3 or 4 inputs + radio: 2 Dice [any sides e.g. 6x6 or 6x4], 1 Die, 52-Card Deck, Coins, or Two-Way Table!)
    if (inputCount >= 3 && evAMatch && evBMatch) {
      const descA = evAMatch[1];
      const descB = evBMatch[1];

      // A0. Pair of dice (6x6, 6x4, 8x6, etc.: "cặp/đôi/hai con xúc xắc" OR "một con xúc xắc X mặt và một con xúc xắc Y mặt")
      const twoSeparateDiceM = lower.match(/(?:xúc xắc|súc sắc)\s+(mười hai|mười|tám|sáu|năm|bốn|\d+)\s*mặt[\s\S]{0,40}?(?:xúc xắc|súc sắc)\s+(mười hai|mười|tám|sáu|năm|bốn|\d+)\s*mặt/i);
      const isPairOfDice =
        Boolean(twoSeparateDiceM) ||
        /(?:cặp|đôi|hai con|2 con|2 viên|hai viên)\s*(?:xúc xắc|súc sắc)/.test(lower);
      if (isPairOfDice) {
        const sides1 = twoSeparateDiceM ? viWordToSmallInt(twoSeparateDiceM[1]) || 6 : 6;
        const sides2 = twoSeparateDiceM ? viWordToSmallInt(twoSeparateDiceM[2]) || 6 : 6;
        const space = [];
        for (let d1 = 1; d1 <= sides1; d1++) for (let d2 = 1; d2 <= sides2; d2++) space.push([d1, d2]);
        const predA = buildTwoDicePredicate(descA);
        const predB = buildTwoDicePredicate(descB);
        if (predA && predB) {
          const totalN = BigInt(space.length);
          const nA = space.filter(predA).length;
          const nB = space.filter(predB).length;
          const nAB = space.filter((o) => predA(o) && predB(o)).length;
          if (nA > 0 && nB > 0) {
            return buildMultiPartResult(
              new Frac(BigInt(nA), totalN),
              new Frac(BigInt(nB), totalN),
              new Frac(BigInt(nAB), totalN),
              `Không gian mẫu 2 xúc xắc ${sides1}×${sides2} (${space.length} kết quả)`
            );
          }
        }
      }

      // A1. 52-card deck
      if (lower.includes('52') && lower.includes('lá')) {
        const deck = buildStandard52Deck();
        const predA = buildCardPredicate(descA);
        const predB = buildCardPredicate(descB);
        if (predA && predB) {
          const nA = deck.filter(predA).length;
          const nB = deck.filter(predB).length;
          const nAB = deck.filter((c) => predA(c) && predB(c)).length;
          if (nA > 0 && nB > 0) {
            return buildMultiPartResult(new Frac(BigInt(nA), 52n), new Frac(BigInt(nB), 52n), new Frac(BigInt(nAB), 52n), 'Bộ bài 52 lá');
          }
        }
      }

      // A2. Single fair 6-sided die
      if (lower.includes('xúc xắc') || lower.includes('súc sắc')) {
        const faces = [1, 2, 3, 4, 5, 6];
        const predA = buildDiePredicate(descA);
        const predB = buildDiePredicate(descB);
        if (predA && predB) {
          const nA = faces.filter(predA).length;
          const nB = faces.filter(predB).length;
          const nAB = faces.filter((x) => predA(x) && predB(x)).length;
          if (nA > 0 && nB > 0) {
            return buildMultiPartResult(new Frac(BigInt(nA), 6n), new Frac(BigInt(nB), 6n), new Frac(BigInt(nAB), 6n), 'Xúc xắc 6 mặt');
          }
        }
      }

      // A3. Fair coins (2, 3, or 4 coins)
      if (lower.includes('đồng xu')) {
        const coinCntMatch = lower.match(/(hai|ba|bốn|\$?\d+\$?)\s*đồng xu/);
        const numCoins = coinCntMatch ? viWordToSmallInt(coinCntMatch[1].replace(/\$/g, '')) || 2 : 2;
        const space = buildCoinSampleSpace(numCoins);
        const predA = buildCoinPredicate(descA);
        const predB = buildCoinPredicate(descB);
        if (predA && predB) {
          const total = BigInt(space.length);
          const nA = space.filter(predA).length;
          const nB = space.filter(predB).length;
          const nAB = space.filter((o) => predA(o) && predB(o)).length;
          if (nA > 0 && nB > 0) {
            return buildMultiPartResult(new Frac(BigInt(nA), total), new Frac(BigInt(nB), total), new Frac(BigInt(nAB), total), `Không gian mẫu ${space.length} kết quả đồng xu`);
          }
        }
      }

      // A4. Two-way contingency table (multi-part)
      if (table) {
        const mA = matchTableDimension(table, descA);
        const mB = matchTableDimension(table, descB);
        if (mA && mB && mA.axis !== mB.axis) {
          const rIdx = mA.axis === 'row' ? mA.idx : mB.idx;
          const cIdx = mA.axis === 'col' ? mA.idx : mB.idx;
          const countA = mA.axis === 'row' ? table.rowSums[mA.idx] : table.colSums[mA.idx];
          const countB = mB.axis === 'row' ? table.rowSums[mB.idx] : table.colSums[mB.idx];
          const joint = table.cells[rIdx][cIdx];
          const N = BigInt(table.grandTotal);
          return buildMultiPartResult(
            new Frac(BigInt(Math.round(countA)), N),
            new Frac(BigInt(Math.round(countB)), N),
            new Frac(BigInt(Math.round(joint)), N),
            `Bảng hai chiều (N=${table.grandTotal})`
          );
        }
      }
    }

    // B. Single / Multi-Select Radio Independence Check
    if (Array.isArray(choices) && choices.length >= 2) {
      const returnRadioIndep = (isIndep, steps) => {
        const idxs = selectIndependenceChoices(choices, isIndep, multipleSelect);
        if (idxs.length === 0) return null;
        return {
          ok: true,
          action: multipleSelect ? 'multi_radio' : 'radio',
          choiceIndices: idxs,
          choiceIndex: idxs[0],
          steps
        };
      };

      // B0. Subgroup counts in prose: e.g. "6 hộp màu xanh lam (có 3 hộp có thưởng) và 2 hộp màu xanh lá (có 1 hộp có thưởng)"
      const subgroupMatches = Array.from(
        clean.matchAll(/\$?(\d+)\$?\s*[^().,;\n]+?\(\s*(?:trong đó\s*)?(?:có\s*)?\$?(\d+)\$?\s*[^)]+\)/gi)
      );
      if (subgroupMatches.length === 2) {
        const n1 = Number(subgroupMatches[0][1]), k1 = Number(subgroupMatches[0][2]);
        const n2 = Number(subgroupMatches[1][1]), k2 = Number(subgroupMatches[1][2]);
        if (n1 > 0 && n2 > 0 && k1 <= n1 && k2 <= n2) {
          const isIndep = k1 * n2 === k2 * n1;
          const res = returnRadioIndep(isIndep, [
            `So sánh tỉ lệ hai nhóm: ${k1}/${n1} ${isIndep ? '=' : '≠'} ${k2}/${n2}`,
            `Kết luận: Hai biến cố ${isIndep ? 'độc lập (P(A|B)=P(A), P(B|A)=P(B), P(A∩B)=P(A)·P(B))' : 'phụ thuộc'}`
          ]);
          if (res) return res;
        }
      }

      // B0b. Enumerated colored/typed item inventory (e.g. "Tâm có 1 áo sơ mi xanh lam, 1 áo sơ mi xanh lá, 1 mũ xanh lam, ...")
      if (evAMatch && evBMatch) {
        const strippedInv = clean
          .replace(/\\(?:blue|green|red|purple|pink|gold|maroon|orange|teal|gray|black|D)\s*\{\s*\\text\s*\{([^{}]+)\}\s*\}/gi, '$1')
          .replace(/\\text\s*\{([^{}]+)\}/gi, '$1')
          .replace(/\$/g, '');
        const hasClause = strippedInv.match(/(?:có|gồm|chứa)\s+([^.\n]+(?:\d+[^.\n]+){2,})/i);
        if (hasClause) {
          const rawItems = hasClause[1].split(/,|\svà\s/i);
          const parsedItems = [];
          for (const seg of rawItems) {
            const im = seg.trim().match(/^(\d+)\s+(.+)$/);
            if (im) {
              parsedItems.push({ count: Number(im[1]), desc: normalizeViPhrase(im[2]) });
            }
          }
          if (parsedItems.length >= 3) {
            const stripEventBoilerplate = (rawEv) =>
              ` ${normalizeViPhrase(rawEv)} `
                .replace(/\s+(?:món đồ|đồ vật|vật|quả bóng|viên bi|học sinh|quả|viên|lá|thẻ|chiếc|cái|con|quyển|cuốn|người)(?=\s)/g, ' ')
                .replace(/\s+(?:được chọn|được rút|được lấy|chọn được|rút được|lấy ra|có màu|là màu|có|là|màu|mang|thuộc|loại|loài)(?=\s)/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            const keyA = stripEventBoilerplate(evAMatch[1]);
            const keyB = stripEventBoilerplate(evBMatch[1]);
            if (keyA && keyB) {
              const matchAttr = (itemDesc, key) => {
                if (itemDesc.includes(key)) return true;
                const words = key.split(/\s+/).filter((w) => w.length >= 2);
                return words.length > 0 && words.every((w) => itemDesc.includes(w));
              };
              let total = 0, nA = 0, nB = 0, nAB = 0;
              for (const it of parsedItems) {
                const isA = matchAttr(it.desc, keyA);
                const isB = matchAttr(it.desc, keyB);
                total += it.count;
                if (isA) nA += it.count;
                if (isB) nB += it.count;
                if (isA && isB) nAB += it.count;
              }
              if (total > 0 && nA > 0 && nB > 0) {
                const isIndep = nAB * total === nA * nB;
                const res = returnRadioIndep(isIndep, [
                  `Đếm danh sách đồ vật (N=${total}): n(A)=${nA}, n(B)=${nB}, n(A∩B)=${nAB}`,
                  `Kiểm tra: n(A∩B)/N = ${nAB}/${total} ${isIndep ? '=' : '≠'} (${nA}/${total})·(${nB}/${total}) ⇒ ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
                ]);
                if (res) return res;
              }
            }
          }
        }
      }

      // B1. Two-way contingency table (1-part)
      if (table) {
        let rIdx = 0, cIdx = 0;
        if (evAMatch && evBMatch) {
          const mA = matchTableDimension(table, evAMatch[1]);
          const mB = matchTableDimension(table, evBMatch[1]);
          if (mA && mB && mA.axis !== mB.axis) {
            rIdx = mA.axis === 'row' ? mA.idx : mB.idx;
            cIdx = mA.axis === 'col' ? mA.idx : mB.idx;
          }
        } else {
          const quoted = Array.from(clean.matchAll(/["“]([^"”]+)["”]/g)).map((m) => m[1]);
          if (quoted.length >= 2) {
            const m1 = matchTableDimension(table, quoted[0]);
            const m2 = matchTableDimension(table, quoted[1]);
            if (m1 && m2 && m1.axis !== m2.axis) {
              rIdx = m1.axis === 'row' ? m1.idx : m2.idx;
              cIdx = m1.axis === 'col' ? m1.idx : m2.idx;
            }
          }
        }
        const lhs = table.cells[rIdx][cIdx] * table.grandTotal;
        const rhs = table.rowSums[rIdx] * table.colSums[cIdx];
        const isIndep = Math.abs(lhs - rhs) < 1e-7;
        const res = returnRadioIndep(isIndep, [
          `Từ bảng số liệu: n(A∩B)/N = ${table.cells[rIdx][cIdx]}/${table.grandTotal}, n(A)/N · n(B)/N = (${table.rowSums[rIdx]}/${table.grandTotal})·(${table.colSums[cIdx]}/${table.grandTotal})`,
          `Hai biến cố ${isIndep ? 'Độc lập' : 'Phụ thuộc'}`
        ]);
        if (res) return res;
      }

      // B2. Symbolic P(A), P(B), P(A \cap B) / P(A | B) / P(B | A) / P(A \cup B)
      const symMap = extractSymbolicProbAssignments(rawContent);
      const pA = symMap['P(A)'];
      const pB = symMap['P(B)'];
      let isIndep = null;
      if (pA && pB && symMap['P(A&B)']) {
        isIndep = symMap['P(A&B)'].equals(pA.mul(pB));
      } else if (pA && symMap['P(A|B)']) {
        isIndep = symMap['P(A|B)'].equals(pA);
      } else if (pB && symMap['P(B|A)']) {
        isIndep = symMap['P(B|A)'].equals(pB);
      } else if (pA && pB && symMap['P(A|U|B)']) {
        const pAB = pA.add(pB).sub(symMap['P(A|U|B)']);
        isIndep = pAB.equals(pA.mul(pB));
      }
      if (isIndep !== null) {
        const res = returnRadioIndep(isIndep, [
          `Kiểm tra điều kiện độc lập P(A ∩ B) = P(A)·P(B) (hoặc P(A|B) = P(A))`,
          `Kết luận: Hai biến cố ${isIndep ? 'độc lập' : 'phụ thuộc'}`
        ]);
        if (res) return res;
      }

      // B3. Word problem with 3 probabilities
      const fracs = extractProbFracsFromText(clean);
      if (fracs.length === 3) {
        const isIndepWord = fracs[2].equals(fracs[0].mul(fracs[1]));
        const res = returnRadioIndep(isIndepWord, [
          `Kiểm tra P(A)·P(B) = (${fracs[0].toPlainFraction()})·(${fracs[1].toPlainFraction()}) = ${fracs[0].mul(fracs[1]).toPlainFraction()}`,
          `So với P(A ∩ B) = ${fracs[2].toPlainFraction()} ⇒ ${isIndepWord ? 'Độc lập' : 'Phụ thuộc'}`
        ]);
        if (res) return res;
      }
    }

    return null;
  }

  /**
   * Sub-solver 4.3: Total Probability & Bayes' Theorem (`unit-test-ch4`, tree diagrams, medical tests)
   */
  function solveTotalProbAndBayes(rawContent, roundDec) {
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();

    // Pattern 1: Medical / Diagnostic test (prevalence p, sensitivity s, false-positive fp)
    if (
      (lower.includes('dương tính giả') || (lower.includes('mắc bệnh') && lower.includes('dương tính'))) &&
      extractProbFracsFromText(clean).length === 3
    ) {
      const nums = extractProbFracsFromText(clean);
      // Prevalence p (first), sensitivity P(+|disease) (second), false positive P(+|no disease) (third)
      const pDis = nums[0];
      const pNoDis = new Frac(1n, 1n).sub(pDis);
      const sens = nums[1];
      const fp = nums[2];
      const pPos = pDis.mul(sens).add(pNoDis.mul(fp));

      const asksBayes =
        lower.includes('thấy kết quả') ||
        lower.includes('biết rằng') ||
        lower.includes('với điều kiện') ||
        lower.includes('khi kết quả');

      const ansFrac = asksBayes ? pDis.mul(sens).div(pPos) : pPos;
      const fmt = formatProbabilityOutput(ansFrac, roundDec, true);
      return {
        ok: true,
        action: 'input',
        ...fmt,
        steps: [
          `Xác suất toàn phần P(+) = P(bệnh)·P(+|bệnh) + P(không bệnh)·P(+|không bệnh) = ${pPos.toTerminatingDecimalOrFraction(6)}`,
          asksBayes
            ? `Công thức Bayes: P(bệnh | +) = P(bệnh)·P(+|bệnh) / P(+) = ${fmt.latex}`
            : `Kết quả: ${fmt.latex}`
        ]
      };
    }

    // Pattern 2: Partition branches (Dây chuyền I / II, Máy 1 / 2, Nhà máy A / B, Phân xưởng I / II)
    const branchNounMatch = clean.match(
      /(?:^|[\s.,;:?!()"“”$])(dây chuyền|máy|phân xưởng|nhà máy|xí nghiệp|kho|lô|nhóm)\s+(?:số\s*)?(III|II|I|[123]|[ABC])(?=$|[\s.,;:?!()"“”$])/i
    );
    if (branchNounMatch) {
      const noun = branchNounMatch[1].toLowerCase();
      // Split setup before question sentence ("Chọn ngẫu nhiên")
      const qIdx = lower.indexOf('chọn ngẫu nhiên');
      const setupTxt = qIdx !== -1 ? clean.slice(0, qIdx) : clean;
      const questionTxt = qIdx !== -1 ? clean.slice(qIdx) : clean;

      const sentences = setupTxt
        .split(/(?<=[.!?\n])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const branches = [];
      for (const sent of sentences) {
        const bm = sent.match(
          new RegExp(`(?:^|[\\s.,;:?!()"“”$])${noun}\\s+(?:số\\s*)?(III|II|I|[123]|[ABC])(?=$|[\\s.,;:?!()"“”$])`, 'i')
        );
        if (!bm) continue;
        const id = bm[1].toUpperCase();
        const probs = extractProbFracsFromText(sent);
        if (probs.length >= 2) {
          branches.push({ id, prior: probs[0], rate: probs[1] });
        } else if (probs.length === 1 && sent.toLowerCase().includes('còn lại') && branches.length >= 1) {
          const usedPrior = branches.reduce((acc, b) => acc.add(b.prior), new Frac(0n, 1n));
          branches.push({ id, prior: new Frac(1n, 1n).sub(usedPrior), rate: probs[0] });
        }
      }

      if (branches.length >= 2) {
        const priorSum = branches.reduce((acc, b) => acc.add(b.prior), new Frac(0n, 1n));
        if (Math.abs(priorSum.toNumber() - 1) < 1e-6) {
          const totalProb = branches.reduce((acc, b) => acc.add(b.prior.mul(b.rate)), new Frac(0n, 1n));
          // Check if question asks for a specific branch (Bayes!) — check longest ID first so "II" beats "I"!
          const sortedBranches = [...branches].sort((a, b) => b.id.length - a.id.length);
          let targetBranch = null;
          for (const br of sortedBranches) {
            const qRe = new RegExp(`(?:^|[\\s.,;:?!()"“”$])${noun}\\s+(?:số\\s*)?${br.id}(?=$|[\\s.,;:?!()"“”$])`, 'i');
            if (qRe.test(questionTxt)) {
              targetBranch = br;
              break;
            }
          }

          const ansFrac = targetBranch ? targetBranch.prior.mul(targetBranch.rate).div(totalProb) : totalProb;
          const fmt = formatProbabilityOutput(ansFrac, roundDec, true);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Công thức xác suất toàn phần: P(E) = ∑ P(Bᵢ)·P(E|Bᵢ) = ${totalProb.toTerminatingDecimalOrFraction(6)}`,
              targetBranch
                ? `Công thức Bayes cho ${noun} ${targetBranch.id}: P(B_${targetBranch.id} | E) = ${fmt.latex}`
                : `Kết quả xác suất toàn phần: ${fmt.latex}`
            ]
          };
        }
      }
    }

    return null;
  }

  /**
   * Sub-solver 4.4: Sequential Draws from 52-Card Deck or Urn/Bag/Drawer (`dependent_probability` & card draws)
   */
  function solveUrnAndDeckDraws(rawContent, slug, roundDec) {
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();

    const withoutReplace =
      lower.includes('không đặt lại') ||
      lower.includes('không hoàn lại') ||
      lower.includes('không trả lại');
    const withReplace =
      !withoutReplace &&
      (lower.includes('đặt lại') || lower.includes('hoàn lại') || lower.includes('trả lại'));

    // A. Sequential draws from standard 52-card deck (e.g. c4-mult-two-aces: "Rút lần lượt hai lá bài không hoàn lại... cả hai là Át")
    if (lower.includes('52') && lower.includes('lá') && (withoutReplace || withReplace || lower.includes('lần lượt'))) {
      const noRep = !withReplace;
      const kMatch = lower.match(/(?:rút|lấy|chọn)\s*(?:ngẫu nhiên\s*)?(?:lần lượt\s*)?(hai|ba|bốn|\$?\d+\$?)\s*lá/);
      const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
      const deck = buildStandard52Deck();
      const qIdx = lower.indexOf('xác suất');
      const qPart = qIdx !== -1 ? clean.slice(qIdx) : clean;
      const qLower = qPart.toLowerCase();

      if (qLower.includes('cả hai') || qLower.includes('cả ba') || qLower.includes('tất cả')) {
        const pred = buildCardPredicate(qPart);
        if (pred) {
          const c = deck.filter(pred).length;
          let num = 1n, den = 1n;
          for (let j = 0; j < k; j++) {
            num *= BigInt(noRep ? Math.max(0, c - j) : c);
            den *= BigInt(noRep ? 52 - j : 52);
          }
          const frac = new Frac(num, den);
          const fmt = formatProbabilityOutput(frac, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Bộ bài 52 lá có ${c} lá thỏa mãn. Rút ${k} lá ${noRep ? 'không hoàn lại' : 'có hoàn lại'}`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }
      }
    }

    // B. Urn / Bag / Box / Drawer Sequential Draws
    if (slug === 'dependent_probability' || withoutReplace || withReplace) {
      // Restrict inventory extraction strictly BEFORE the draw action ("Lấy", "Rút", "Chọn", "Bạn lấy")!
      const actionMatch = clean.match(/(?:Bạn\s+)?(?:Lấy|Rút|Chọn|Bốc)\s+(?:ngẫu\s+nhiên|lần\s+lượt|một|hai|ba|\$?\d+)/i);
      const inventoryText = actionMatch ? clean.slice(0, actionMatch.index) : clean.split(/\n/)[0];

      const itemPairs = [];
      const countRegex =
        /\$?(\d+)\$?\s*(?:quả bóng|viên bi|cái kẹo|viên kẹo|chiếc tất|đôi tất|quả cầu|lá thăm|bút bi|quả táo|bông hoa)\s*(?:màu\s*)?([a-zA-ZÀ-ỹ]+(?:\s+[a-zA-ZÀ-ỹ]+)?)/gi;
      const stopWords = new Set(['trong', 'và', 'hoặc', 'nếu', 'khi', 'rồi', 'tiếp', 'không', 'có', 'mà', 'lấy', 'rút', 'hoàn', 'đặt', 'lần', 'ngẫu']);

      for (const m of inventoryText.matchAll(countRegex)) {
        let color = m[2].trim().toLowerCase();
        const words = color.split(/\s+/);
        while (words.length > 0 && stopWords.has(words[words.length - 1])) words.pop();
        color = words.join(' ').trim();
        if (color && !stopWords.has(color)) {
          itemPairs.push({ count: Number(m[1]), color });
        }
      }

      if (itemPairs.length >= 2) {
        const total = itemPairs.reduce((s, x) => s + x.count, 0);
        // Determine number of draws k (default 2, supports 3, 4)
        const actionPart = actionMatch ? clean.slice(actionMatch.index) : clean;
        const drawKMatch = actionPart.toLowerCase().match(/(?:lần lượt\s*|ngẫu nhiên\s*)(hai|ba|bốn|\$?\d+\$?)\s*(?:quả|viên|cái|chiếc|lá|bút|bông)/);
        let k = drawKMatch ? viWordToSmallInt(drawKMatch[1].replace(/\$/g, '')) || 2 : 2;
        if (lower.includes('cả ba')) k = 3;
        if (lower.includes('cả bốn')) k = 4;

        const qPart = lower.slice(Math.max(0, lower.indexOf('xác suất')));
        const matchedColors = [];
        for (const ip of itemPairs) {
          let idx = qPart.indexOf(ip.color);
          while (idx !== -1) {
            matchedColors.push({ pos: idx, item: ip });
            idx = qPart.indexOf(ip.color, idx + 1);
          }
        }
        matchedColors.sort((a, b) => a.pos - b.pos);

        // Case B1: Unspecified "cùng màu" / "cùng loại" (e.g. 6 black socks, 4 white socks -> both same color)
        if ((qPart.includes('cùng màu') || qPart.includes('cùng loại')) && matchedColors.length === 0) {
          let totalFav = 0n;
          for (const ip of itemPairs) {
            let term = 1n;
            for (let j = 0; j < k; j++) {
              term *= BigInt(withoutReplace ? Math.max(0, ip.count - j) : ip.count);
            }
            totalFav += term;
          }
          let totalDen = 1n;
          for (let j = 0; j < k; j++) {
            totalDen *= BigInt(withoutReplace ? total - j : total);
          }
          const p = new Frac(totalFav, totalDen);
          const fmt = formatProbabilityOutput(p, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng số phần tử N = ${total}. Cộng xác suất các trường hợp ${k} lần lấy cùng một màu`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }

        // Case B2: "khác màu" / "khác loại" (for k = 2 draws: 1 - P(cùng màu))
        if ((qPart.includes('khác màu') || qPart.includes('khác loại')) && matchedColors.length === 0 && k === 2) {
          let sameNum = 0n;
          for (const ip of itemPairs) {
            sameNum += BigInt(withoutReplace ? ip.count * (ip.count - 1) : ip.count * ip.count);
          }
          const den = BigInt(withoutReplace ? total * (total - 1) : total * total);
          const p = new Frac(den - sameNum, den);
          const fmt = formatProbabilityOutput(p, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${total}. Xác suất hai lần khác màu = 1 - P(cùng màu)`,
              `Kết quả = ${fmt.latex}`
            ]
          };
        }

        // Case B3: All k items of one specific color ("cả hai", "cả ba", "cả bốn", "tất cả ... đều màu X")
        if ((qPart.includes('cả hai') || qPart.includes('cả ba') || qPart.includes('cả bốn') || qPart.includes('tất cả')) && matchedColors.length >= 1) {
          const c1 = matchedColors[0].item;
          let num = 1n, den = 1n;
          for (let j = 0; j < k; j++) {
            num *= BigInt(withoutReplace ? Math.max(0, c1.count - j) : c1.count);
            den *= BigInt(withoutReplace ? total - j : total);
          }
          const p = new Frac(num, den);
          const fmt = formatProbabilityOutput(p, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${total}. Lấy ${k} lần liên tiếp màu ${c1.color} (${withoutReplace ? 'không hoàn lại' : 'có hoàn lại'})`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }

        // Case B4: Two specified colors in sequence (split 1st vs 2nd draw clause so typos like "xanh đỏ" in draw 1 never hijack draw 2!)
        const secondMarkerM = qPart.match(/(?:thứ hai|lần hai|lần 2|sau đó|rồi)/);
        if (secondMarkerM && secondMarkerM.index > 0) {
          const part1 = qPart.slice(0, secondMarkerM.index);
          const part2 = qPart.slice(secondMarkerM.index);
          const c1Hits = itemPairs.filter((ip) => part1.includes(ip.color));
          const c2Hits = itemPairs.filter((ip) => part2.includes(ip.color));
          if (c1Hits.length >= 1 && c2Hits.length >= 1) {
            const firstItems = part1.includes('hoặc') ? c1Hits : [c1Hits[c1Hits.length - 1]];
            const secondItem = c2Hits[0];
            const num1 = firstItems.reduce((s, x) => s + x.count, 0);
            const sameColor = firstItems.length === 1 && firstItems[0].color === secondItem.color;
            const num2 = withoutReplace && sameColor ? secondItem.count - 1 : secondItem.count;
            const den2 = withoutReplace ? total - 1 : total;
            const prob = new Frac(BigInt(num1 * num2), BigInt(total * den2));
            const fmt = formatProbabilityOutput(prob, roundDec, false);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Tổng N = ${total}. Lần 1 (${firstItems.map((x) => x.color).join('/')}): ${num1}/${total}; Lần 2 (${secondItem.color}): ${num2}/${den2}`,
                `Xác suất = ${fmt.latex}`
              ]
            };
          }
        }

        if (matchedColors.length >= 2) {
          const first = matchedColors[0].item;
          const second = matchedColors[1].item;
          const sameColor = first.color === second.color;
          const isOrdered = /(?:thứ nhất|thứ hai|lần 1|lần 2|lần đầu|đầu tiên|trước|sau đó|rồi)/.test(qPart) || sameColor;
          const num1 = first.count;
          const num2 = withoutReplace && sameColor ? second.count - 1 : second.count;
          const den2 = withoutReplace ? total - 1 : total;
          const orderMult = isOrdered ? 1 : 2;
          const prob = new Frac(BigInt(orderMult * num1 * num2), BigInt(total * den2));
          const fmt = formatProbabilityOutput(prob, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${total}. Lần 1 (${first.color}): ${num1}/${total}; Lần 2 (${second.color}): ${num2}/${den2}`,
              `Xác suất = ${fmt.latex}`
            ]
          };
        }
      }
    }

    return null;
  }

  /**
   * Sub-solver 4.5: Venn Diagram Conditional Probability (`calculating-conditional-probability` with Graphie alt text)
   */
  function solveVennConditionalProbability(rawContent, graphAlts, roundDec) {
    if (!Array.isArray(graphAlts) || graphAlts.length === 0) return null;
    const alt = graphAlts.join(' ').replace(/(^|\s)và(?=\s|$|[.,;])/gi, '$1and');
    if (!/venn\s+diagram/i.test(alt)) return null;

    // 1. Parse circle names: "The circles represent burgers and fries." or "represent dye, haircut, and permanent"
    const circM = alt.match(/circles?\s+represent\s+([^.]+)/i);
    if (!circM) return null;
    const rawCircleNames = circM[1]
      .replace(/,?\s*with\s+each\s+overlapping.*$/i, '')
      .split(/,\s*and\s+|,\s*|\s+and\s+/i)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (rawCircleNames.length < 2) return null;

    const canonCircle = (lbl) => {
      const l = lbl.toLowerCase().trim().replace(/s$/, '');
      for (let i = 0; i < rawCircleNames.length; i++) {
        const cn = rawCircleNames[i].replace(/s$/, '');
        if (l === cn || l.includes(cn) || cn.includes(l)) return i;
      }
      return -1;
    };

    // 2. Parse labeled probabilities: "Burger, 30%. Fries, 10%. Burgers and fries, 40%."
    const afterLabel = alt.split(/labeled\s+within\s+as\s+follows\.?/i)[1] || alt;
    const regionPart = afterLabel.split(/labeled\s+outside/i)[0] || afterLabel;
    const regions = []; // { circles: Set<idx>, val: Frac }
    for (const seg of regionPart.split(/\.\s*/)) {
      const m = seg.trim().match(/^(.+?),\s*(\d+(?:\.\d+)?)\s*(%)?$/);
      if (!m) continue;
      const nameParts = m[1].split(/\s+and\s+|,\s*/i).map((s) => s.trim()).filter(Boolean);
      const set = new Set();
      for (const np of nameParts) {
        const idx = canonCircle(np);
        if (idx !== -1) set.add(idx);
      }
      if (set.size > 0) {
        let f = Frac.fromNumberString(m[2]);
        if (m[3] === '%') f = f.div(new Frac(100n, 1n));
        regions.push({ circles: set, val: f });
      }
    }
    if (regions.length < 2) return null;

    // 3. Extract target & condition phrases from $P(A \mid B)$
    const pCondM = rawContent.match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
    if (!pCondM) return null;
    const tgtPhrase = normalizeViPhrase(pCondM[1]);
    const condPhrase = normalizeViPhrase(pCondM[2]);

    // 4. Map Vietnamese phrase -> circle index via VI<->EN bilingual lexicon + ordered prompt list alignment!
    const biLexicon = [
      ['burger', ['bánh mì kẹp thịt', 'burger', 'hăm bơ gơ']],
      ['frie', ['khoai tây chiên', 'khoai chiên', 'fries']],
      ['permanent', ['nhuộm vĩnh viễn', 'uốn vĩnh viễn', 'uốn', 'permanent']],
      ['haircut', ['cắt tóc', 'haircut']],
      ['dye', ['nhuộm tóc', 'nhuộm', 'dye']],
      ['coffee', ['cà phê', 'coffee']],
      ['tea', ['trà', 'tea']],
      ['dog', ['chó', 'dog']],
      ['cat', ['mèo', 'cat']],
      ['bike', ['xe đạp', 'bike']],
      ['bus', ['xe buýt', 'bus']],
      ['car', ['ô tô', 'xe hơi', 'car']],
      ['math', ['toán', 'math']],
      ['science', ['khoa học', 'science']],
      ['music', ['âm nhạc', 'nhạc', 'music']],
      ['sport', ['thể thao', 'sport']],
      ['swim', ['bơi', 'swim']],
      ['run', ['chạy', 'run']],
      ['chocolate', ['sô cô la', 'chocolate']],
      ['vanilla', ['vani', 'vanilla']],
      ['pizza', ['pizza']],
      ['soda', ['nước ngọt', 'soda']]
    ];

    // Also try extracting explicit parenthesized Vietnamese list matching circle count: e.g. "(Nhuộm, Cắt tóc, Nhuộm vĩnh viễn)"
    let orderedViNames = [];
    const parenLists = Array.from(rawContent.matchAll(/\(([^()]+)\)/g));
    for (const pl of parenLists) {
      const items = pl[1].split(/,|và/i).map((x) => normalizeViPhrase(x)).filter(Boolean);
      if (items.length === rawCircleNames.length) {
        orderedViNames = items;
        break;
      }
    }

    const matchViToCircleIdx = (viPhrase) => {
      // Priority 1: Ordered parenthesized list (longest phrase match first so "nhuộm vĩnh viễn" beats "nhuộm"!)
      if (orderedViNames.length === rawCircleNames.length) {
        const ranked = orderedViNames
          .map((vn, idx) => ({ vn, idx }))
          .sort((a, b) => b.vn.length - a.vn.length);
        for (const r of ranked) {
          if (r.vn && viPhrase.includes(r.vn)) return r.idx;
        }
      }
      // Priority 2: Bilingual lexicon (longest Vietnamese keyword match first!)
      const matches = [];
      for (const [enStem, viKeys] of biLexicon) {
        const cIdx = rawCircleNames.findIndex((c) => c.includes(enStem) || enStem.includes(c.replace(/s$/, '')));
        if (cIdx === -1) continue;
        for (const vk of viKeys) {
          if (viPhrase.includes(vk)) matches.push({ cIdx, len: vk.length });
        }
      }
      if (matches.length > 0) {
        matches.sort((a, b) => b.len - a.len);
        return matches[0].cIdx;
      }
      // Priority 3: Direct English word overlap
      for (let i = 0; i < rawCircleNames.length; i++) {
        if (viPhrase.includes(rawCircleNames[i].replace(/s$/, ''))) return i;
      }
      return -1;
    };

    const idxA = matchViToCircleIdx(tgtPhrase);
    const idxB = matchViToCircleIdx(condPhrase);
    if (idxA === -1 || idxB === -1 || idxA === idxB) return null;

    let pB = new Frac(0n, 1n);
    let pAB = new Frac(0n, 1n);
    for (const reg of regions) {
      if (reg.circles.has(idxB)) {
        pB = pB.add(reg.val);
        if (reg.circles.has(idxA)) pAB = pAB.add(reg.val);
      }
    }
    if (pB.isZero()) return null;

    const ansFrac = pAB.div(pB);
    const fmt = formatProbabilityOutput(ansFrac, roundDec, false);
    return {
      ok: true,
      action: 'input',
      ...fmt,
      steps: [
        `Đọc sơ đồ Venn: P(${rawCircleNames[idxA]} ∩ ${rawCircleNames[idxB]}) = ${pAB.toTerminatingDecimalOrFraction(4)}, P(${rawCircleNames[idxB]}) = ${pB.toTerminatingDecimalOrFraction(4)}`,
        `P(${tgtPhrase} | ${condPhrase}) = ${ansFrac.toPlainFraction()} = ${fmt.latex}`
      ]
    };
  }

  /**
   * CH4 Master Probability Dispatcher
   */
  function solveChapter4Probability(rawContent, choices, slug, inputCount = 1, multipleSelect = false, graphAlts = [], answerForms = null) {
    if (!rawContent) return null;
    const clean = rawContent.replace(/\*\*/g, '');
    const lower = clean.toLowerCase();
    const roundDec = detectRoundingDecimals(rawContent);
    const forceDecimal =
      Array.isArray(answerForms) &&
      answerForms.includes('decimal') &&
      !answerForms.includes('proper') &&
      !answerForms.includes('improper');
    const table = parseTwoWayTable(rawContent);

    // 1. Compound Event Verbal / Symbolic Interpretation (`interpret-probabilities-compound-events`)
    if (
      slug === 'interpret-probabilities-compound-events' ||
      (Array.isArray(choices) && choices.length >= 2 && (lower.includes('biểu thị điều gì') || lower.includes('có ý nghĩa gì') || lower.includes('biểu diễn xác suất') || lower.includes('giải thích ý nghĩa')))
    ) {
      const interp = solveCompoundEventInterpretation(rawContent, choices);
      if (interp && interp.ok) return interp;
    }

    // 2. Multi-Widget (3/4 inputs + single/multi radio) & 1-Part Independence (`identifying-dependent-and-independent-events`)
    const indep = solveIndependenceQuestion(rawContent, choices, slug, inputCount, table, multipleSelect);
    if (indep && indep.ok) return indep;

    // 2b. Venn Diagram Conditional Probability (`calculating-conditional-probability` with Graphie alt text)
    const venn = solveVennConditionalProbability(rawContent, graphAlts, roundDec);
    if (venn && venn.ok) return venn;

    // 3. Total Probability & Bayes' Theorem (`unit-test-ch4`, tree diagrams, medical tests)
    const bayes = solveTotalProbAndBayes(rawContent, roundDec);
    if (bayes && bayes.ok) return bayes;

    // 4. Sequential Draws (Urn/Bag/Drawer & 52-Card Deck without/with replacement)
    const draws = solveUrnAndDeckDraws(rawContent, slug, roundDec);
    if (draws && draws.ok) return draws;

    // 5. Explicit Symbolic Probability Calculation: Given P(A), P(B), P(A ∩ B), P(A | B) -> compute target!
    // Handles c4-mult-reverse (given P(A), P(A∩B) -> P(B|A)) AND c4-cond-formula-fractions!
    const symMap = extractSymbolicProbAssignments(rawContent);
    if (Object.keys(symMap).length >= 2) {
      // Strip $ before scanning so "Tính $P(B \mid A)$." matches cleanly!
      const cleanNoDollar = cleanLatex(rawContent.replace(/\$/g, ' '));
      const targetMatches = Array.from(cleanNoDollar.matchAll(/P\s*\(\s*([^)=]+?)\s*\)(?!\s*=\s*(?:\\frac|\d))/g));
      if (targetMatches.length > 0) {
        const tExpr = targetMatches[targetMatches.length - 1][1].replace(/\s+/g, '');
        let ansFrac = null;

        const condM = tExpr.match(/^([A-Z])(?:\\mid|\|)([A-Z])$/);
        const capM = tExpr.match(/^([A-Z])\\cap([A-Z])$/);
        const cupM = tExpr.match(/^([A-Z])\\cup([A-Z])$/);

        if (condM) {
          const [, u, v] = condM;
          if (symMap[`P(${u}&${v})`] && symMap[`P(${v})`]) {
            ansFrac = symMap[`P(${u}&${v})`].div(symMap[`P(${v})`]);
          } else if (symMap[`P(${v}|${u})`] && symMap[`P(${u})`] && symMap[`P(${v})`]) {
            ansFrac = symMap[`P(${v}|${u})`].mul(symMap[`P(${u})`]).div(symMap[`P(${v})`]);
          }
        } else if (capM) {
          const [, u, v] = capM;
          if (symMap[`P(${u})`] && symMap[`P(${v}|${u})`]) ansFrac = symMap[`P(${u})`].mul(symMap[`P(${v}|${u})`]);
          else if (symMap[`P(${v})`] && symMap[`P(${u}|${v})`]) ansFrac = symMap[`P(${v})`].mul(symMap[`P(${u}|${v})`]);
          else if (symMap[`P(${u})`] && symMap[`P(${v})`] && symMap[`P(${u}|U|${v})`]) {
            ansFrac = symMap[`P(${u})`].add(symMap[`P(${v})`]).sub(symMap[`P(${u}|U|${v})`]);
          }
        } else if (cupM) {
          const [, u, v] = cupM;
          if (symMap[`P(${u})`] && symMap[`P(${v})`] && symMap[`P(${u}&${v})`]) {
            ansFrac = symMap[`P(${u})`].add(symMap[`P(${v})`]).sub(symMap[`P(${u}&${v})`]);
          }
        }

        if (ansFrac) {
          const hasFractionInput = rawContent.includes('\\frac');
          const fmt = formatProbabilityOutput(ansFrac, roundDec, !hasFractionInput);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Áp dụng công thức xác suất có điều kiện / quy tắc nhân cho ${tExpr}`,
              `Kết quả: ${fmt.latex}`
            ]
          };
        }
      }
    }

    // 6. Two-Way Contingency Table Conditional / Joint / Marginal Probability (`calculating-conditional-probability`)
    if (table) {
      let targetDim = null;
      let condDim = null;

      // 6a. Explicit $P(\text{target} \mid \text{cond})$
      const pCondMatch = rawContent.match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
      if (pCondMatch) {
        targetDim = matchTableDimension(table, pCondMatch[1]);
        condDim = matchTableDimension(table, pCondMatch[2]);
      }

      // 6b. Verbal Vietnamese conditional phrasing after the table
      if (!targetDim || !condDim) {
        const lastPipe = rawContent.lastIndexOf('|');
        const postTable = lastPipe !== -1 ? clean.slice(lastPipe + 1) : clean;
        const postNorm = normalizeViPhrase(postTable);

        const condMarkers = ['biết rằng', 'với điều kiện là', 'với điều kiện', 'nếu biết', 'khi biết', 'trong số'];
        for (const cm of condMarkers) {
          const idx = postNorm.indexOf(cm);
          if (idx !== -1) {
            if (idx < postNorm.indexOf('xác suất') || postNorm.indexOf('xác suất') === -1) {
              const xsPos = postNorm.indexOf('xác suất', idx);
              if (xsPos !== -1) {
                condDim = matchTableDimension(table, postNorm.slice(idx + cm.length, xsPos));
                targetDim = matchTableDimension(table, postNorm.slice(xsPos + 8));
              }
            } else {
              const xsPos = postNorm.indexOf('xác suất');
              targetDim = matchTableDimension(table, postNorm.slice(xsPos + 8, idx));
              condDim = matchTableDimension(table, postNorm.slice(idx + cm.length));
            }
            break;
          }
        }

        // 6c. Implicit subpopulation selection: "Chọn ngẫu nhiên một học sinh lớp 10... Tính xác suất học sinh đó đi bộ"
        if (!targetDim || !condDim) {
          const xsPos = postNorm.indexOf('xác suất');
          if (xsPos !== -1) {
            const selectClause = postNorm.slice(0, xsPos);
            const targetClause = postNorm.slice(xsPos + 8);
            const selDim = matchTableDimension(table, selectClause);
            const tgtDim = matchTableDimension(table, targetClause);
            if (selDim && tgtDim && selDim.axis !== tgtDim.axis) {
              condDim = selDim;
              targetDim = tgtDim;
            }
          }
        }
      }

      if (targetDim && condDim && targetDim.axis !== condDim.axis) {
        const rIdx = targetDim.axis === 'row' ? targetDim.idx : condDim.idx;
        const cIdx = targetDim.axis === 'col' ? targetDim.idx : condDim.idx;
        const cellCount = table.cells[rIdx][cIdx];
        const condTotal = condDim.axis === 'row' ? table.rowSums[condDim.idx] : table.colSums[condDim.idx];
        if (condTotal > 0) {
          const frac = new Frac(BigInt(Math.round(cellCount)), BigInt(Math.round(condTotal)));
          const fmt = formatProbabilityOutput(frac, roundDec, false);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Từ bảng hai chiều: số phần tử giao n(A∩B) = ${cellCount}, tổng điều kiện n(${condDim.raw}) = ${condTotal}`,
              `P(${targetDim.raw} | ${condDim.raw}) = ${cellCount}/${condTotal} = ${fmt.latex}`
            ]
          };
        }
      }
    }

    // 7. Word-Problem Conditional Probability, General Multiplication & Sequential Dependent Probability
    if (
      slug === 'calculating-conditional-probability' ||
      slug === 'probability-general-multiplication' ||
      slug === 'dependent_probability' ||
      lower.includes('với điều kiện') ||
      lower.includes('biết rằng') ||
      lower.includes('xác suất')
    ) {
      const probFracs = extractProbFracsFromText(clean);
      const hasFracInPrompt = rawContent.includes('\\frac') || rawContent.includes('\\dfrac');
      const qStartIdx = Math.max(lower.lastIndexOf('tính xác suất'), lower.lastIndexOf('tính $p('), lower.lastIndexOf('tính p('), lower.lastIndexOf('xác suất để'));
      const qSentence = qStartIdx !== -1 ? lower.slice(qStartIdx) : lower;

      // 7a. Conditional probability with 3 numbers (P(A), P(B), P(A ∩ B)) — e.g. 0.3 vanilla, 0.2 sundae, 0.15 both!
      if (
        (slug === 'calculating-conditional-probability' || lower.includes('biết rằng') || lower.includes('với điều kiện') || /P\s*\([^|)]+(?:\\mid|\|)[^)]+\)/.test(rawContent)) &&
        probFracs.length === 3
      ) {
        const splitCands = [
          lower.indexOf('chọn ngẫu nhiên'),
          lower.indexOf('biết rằng'),
          lower.indexOf('với điều kiện'),
          lower.indexOf('tính xác suất'),
          lower.indexOf('tính $p('),
          lower.indexOf('tính p(')
        ].filter((idx) => idx > 0);
        const qSplitIdx = splitCands.length > 0 ? Math.min(...splitCands) : -1;
        const setupRaw = qSplitIdx > 0 ? clean.slice(0, qSplitIdx) : clean;
        const setupPart = cleanLatex(
          setupRaw
            .replace(/\\begin\{align\*?\}|\\end\{align\*?\}/g, '\n')
            .replace(/\\\\/g, '\n')
            .replace(/\\text\{([^{}]+)\}/g, '$1')
            .replace(/\\left\(|\\right\)/g, (m) => (m.includes('(') ? '(' : ')'))
            .replace(/&/g, ' ')
        );
        const qPart = (qSplitIdx > 0 ? clean.slice(qSplitIdx) : clean)
          .replace(/\\text\{([^{}]+)\}/g, '$1')
          .replace(/\\left\(|\\right\)/g, (m) => (m.includes('(') ? '(' : ')'));

        const clauseEntries = [];
        const clauseChunks = setupPart.split(/\n+|,|;|(?=\bP\s*\()|(?:^|\s)và(?=\s*(?:xác suất|\$?\d))/i);
        for (const ch of clauseChunks) {
          const pf = extractProbFracsFromText(ch);
          if (pf.length === 1) {
            const normC = normalizeViPhrase(ch).replace(/\d+(?:\.\d+)?%?/g, '').trim();
            const isJoint = /(?:^|\s)(?:cả|vừa)(?=\s|$)/.test(normC) || normC.includes(' và ');
            clauseEntries.push({ frac: pf[0], text: normC, isJoint });
          }
        }

        const jointEntry = clauseEntries.find((e) => e.isJoint) || clauseEntries.reduce((min, e) => (e.frac.toNumber() < min.frac.toNumber() ? e : min), clauseEntries[0]);
        const singleEntries = clauseEntries.filter((e) => e !== jointEntry);

        let condSnippet = normalizeViPhrase(qPart);
        const pCondInQ = qPart.match(/P\s*\(\s*([^|)]+?)\s*(?:\\mid|\|)\s*([^)]+?)\s*\)/);
        if (pCondInQ) {
          condSnippet = normalizeViPhrase(pCondInQ[2]);
        } else {
          for (const cm of ['biết rằng', 'với điều kiện', 'nếu biết', 'khi biết']) {
            const idx = condSnippet.indexOf(cm);
            if (idx !== -1) {
              const after = condSnippet.slice(idx + cm.length);
              const xsIdx = after.indexOf('xác suất');
              condSnippet = xsIdx !== -1 ? after.slice(0, xsIdx) : after;
              break;
            }
          }
        }

        let chosenMarginal = singleEntries[0]?.frac;
        let bestScore = -1;
        for (const se of singleEntries) {
          const words = se.text.split(/\s+/).filter((w) => w.length >= 2 && !['sinh', 'viên', 'học', 'người', 'khách', 'hàng', 'xác', 'suất', 'gọi', 'là', 'một'].includes(w));
          const score = words.filter((w) => condSnippet.includes(w)).length;
          if (score > bestScore) {
            bestScore = score;
            chosenMarginal = se.frac;
          }
        }

        if (jointEntry && chosenMarginal && !chosenMarginal.isZero()) {
          const condFrac = jointEntry.frac.div(chosenMarginal);
          const fmt = formatProbabilityOutput(condFrac, roundDec, !hasFracInPrompt && slug !== 'calculating-conditional-probability');
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Xác định P(A ∩ B) = ${jointEntry.frac.toPlainFraction()} và xác suất điều kiện P(B) = ${chosenMarginal.toPlainFraction()}`,
              `P(A | B) = P(A ∩ B) / P(B) = ${fmt.latex}`
            ]
          };
        }
      }

      // 7b. Conditional probability with 2 numbers (joint <= marginal)
      const asksCond =
        slug === 'calculating-conditional-probability' ||
        (slug !== 'probability-general-multiplication' && slug !== 'dependent_probability' && (lower.includes('biết rằng') || lower.includes('với điều kiện')));

      if (asksCond && probFracs.length === 2) {
        const [f0, f1] = probFracs;
        const joint = f0.toNumber() <= f1.toNumber() ? f0 : f1;
        const marginal = f0.toNumber() <= f1.toNumber() ? f1 : f0;
        if (!marginal.isZero()) {
          const condFrac = joint.div(marginal);
          const fmt = formatProbabilityOutput(condFrac, roundDec, !hasFracInPrompt && slug !== 'calculating-conditional-probability');
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Áp dụng công thức xác suất có điều kiện: P(A|B) = P(A ∩ B) / P(B) = (${joint.toPlainFraction()}) / (${marginal.toPlainFraction()})`,
              `Kết quả: ${fmt.latex}`
            ]
          };
        }
      }

      // 7c. General Multiplication & Dependent Probability — 1 repeated independent rate p^k or (1-p)^k!
      if ((slug === 'probability-general-multiplication' || lower.includes('độc lập')) && probFracs.length === 1) {
        const p = probFracs[0];
        const kMatch = qSentence.match(/cả\s*(hai|ba|bốn|\$?\d+\$?)/);
        const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
        const isComp = /(?:đều\s+không|không\s+(?:được|bị|rút|trúng|chọn))/.test(qSentence);
        const base = isComp ? new Frac(1n, 1n).sub(p) : p;
        let prod = new Frac(1n, 1n);
        for (let i = 0; i < k; i++) prod = prod.mul(base);
        const fmt = formatProbabilityOutput(prod, roundDec, true);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [
            `Mỗi lượt độc lập có xác suất ${isComp ? `1 - ${p.toTerminatingDecimalOrFraction(4)} = ` : ''}${base.toTerminatingDecimalOrFraction(4)}`,
            `Cả ${k} lượt: (${base.toTerminatingDecimalOrFraction(4)})^${k} = ${fmt.latex}`
          ]
        };
      }

      // 7c2. Equal-sector spinner / fair die repeated independent spins (e.g. "vòng quay được chia thành 6 phần bằng nhau ... quay hai lần ... không ảnh hưởng ... quay vào số 6, sau đó quay vào số 2")
      if (probFracs.length === 0 && (slug === 'probability-general-multiplication' || lower.includes('vòng quay'))) {
        const sectorsM = clean.match(/vòng quay[^.\n]*?\$?(\d+)\$?\s*phần\s*bằng\s*nhau/i);
        const indepSpin =
          lower.includes('không ảnh hưởng') ||
          lower.includes('độc lập') ||
          lower.includes('quay hai lần') ||
          lower.includes('quay 2 lần') ||
          lower.includes('quay ba lần') ||
          lower.includes('quay 3 lần');
        if (sectorsM && indepSpin) {
          const N = Number(sectorsM[1]);
          if (N >= 2 && N <= 50) {
            const spinsM = lower.match(/quay\s*(hai|ba|bốn|\$?\d+\$?)\s*lần/);
            const k = spinsM ? viWordToSmallInt(spinsM[1].replace(/\$/g, '')) || 2 : 2;
            const frac = new Frac(1n, BigInt(N) ** BigInt(k));
            const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
            return {
              ok: true,
              action: 'input',
              ...fmt,
              steps: [
                `Vòng quay ${N} phần bằng nhau, mỗi lần quay độc lập có xác suất 1/${N}`,
                `Xác suất ${k} lần liên tiếp = (1/${N})^${k} = ${frac.toPlainFraction()} → ${fmt.latex}`
              ]
            };
          }
        }
      }

      // 7d. Population N with M favorable (or \begin{array} of N items with 1 target), choose k without replacement!
      // Handles: "5 phương án, trong đó có 2 phương án đúng", "8 học sinh, trong đó có 3 học sinh đã làm", "6 lá thăm ghi 6 nguyên liệu ... không rút được Tỏi tây"!
      if (probFracs.length === 0 && (slug === 'probability-general-multiplication' || slug === 'dependent_probability')) {
        const popSubM = clean.match(/(?:gồm|có|từ)\s*\$?(\d+)\$?\s*[^.;\n]+?(?:trong đó\s*có|có)\s*\$?(\d+)\$?/i);
        let N = null, M = null;
        if (popSubM) {
          N = Number(popSubM[1]);
          M = Number(popSubM[2]);
        } else {
          // Check array/list of N distinct items (e.g. \begin{array} with 6 ingredients, target = 1 specific item!)
          const arrM = rawContent.match(/\\begin\{array\}[\s\S]*?\\end\{array\}/);
          const totalM = clean.match(/(?:từ|gồm|có)\s*\$?(\d+)\$?\s*(?:lá thăm|thẻ|nguyên liệu|món|phiếu|ô|hộp|tấm thẻ|quả|viên)/i);
          if (arrM && totalM) {
            N = Number(totalM[1]);
            M = 1;
          }
        }
        if (N && M && N > 1 && M >= 1 && M < N) {
          const kMatch = qSentence.match(/cả\s*(hai|ba|bốn|\$?\d+\$?)/) || clean.toLowerCase().match(/chọn\s*(?:ngẫu nhiên\s*)?(hai|ba|bốn|\$?\d+\$?)/);
          const k = kMatch ? viWordToSmallInt(kMatch[1].replace(/\$/g, '')) || 2 : 2;
          const isComp = /(?:đều\s+không|không\s+(?:rút|chọn|lấy|trúng|đúng|làm))/.test(qSentence);
          const fav0 = isComp ? N - M : M;
          let num = 1n, den = 1n;
          for (let j = 0; j < k; j++) {
            num *= BigInt(Math.max(0, fav0 - j));
            den *= BigInt(N - j);
          }
          const frac = new Frac(num, den);
          const fmt = formatProbabilityOutput(frac, roundDec, forceDecimal || roundDec !== null);
          return {
            ok: true,
            action: 'input',
            ...fmt,
            steps: [
              `Tổng N = ${N}, số phần tử thỏa mãn ${isComp ? `(phần bù N - M) = ${fav0}` : `M = ${fav0}`}, chọn ${k} không hoàn lại`,
              `Xác suất = ${frac.toPlainFraction()} → ${fmt.latex}`
            ]
          };
        }
      }

      // 7e. Dependent 2-stage conditional probability with optional first-stage complement (e.g. Yến trượt & Minh trúng = (1 - 2/5) * 3/8 = 9/40!)
      if (slug === 'dependent_probability' && probFracs.length === 2) {
        let p1 = probFracs[0];
        const p2 = probFracs[1];
        // Check if condition mentions complement of stage 1 (e.g. "trúng ... Nếu ... trượt ... trượt và ... trúng")
        const stage1Comp =
          /(?:nếu|khi|biết)[^.,;\n]*(?:trượt|không trúng|thất bại|không thành công|sai)/.test(lower) &&
          /(?:trượt|không trúng|thất bại|không thành công)/.test(qSentence);
        if (stage1Comp) {
          p1 = new Frac(1n, 1n).sub(p1);
        }
        const prod = p1.mul(p2);
        const fmt = formatProbabilityOutput(prod, roundDec, false);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [
            `Quy tắc nhân xác suất 2 bước: (${p1.toPlainFraction()}) × (${p2.toPlainFraction()}) = ${prod.toPlainFraction()}`,
            `Kết quả: ${fmt.latex}`
          ]
        };
      }

      // 7f. General Multiplication Rule (2, 3, or k sequential stages: P(A1 ∩ ... ∩ Ak) = p1 * p2 * ... * pk)
      if (slug === 'probability-general-multiplication' && probFracs.length >= 2) {
        const prod = probFracs.reduce((acc, f) => acc.mul(f), new Frac(1n, 1n));
        const fmt = formatProbabilityOutput(prod, roundDec, !hasFracInPrompt);
        return {
          ok: true,
          action: 'input',
          ...fmt,
          steps: [
            `Áp dụng quy tắc nhân xác suất cho ${probFracs.length} giai đoạn: ${probFracs.map((f) => f.toTerminatingDecimalOrFraction(4)).join(' × ')}`,
            `Kết quả: ${fmt.latex}`
          ]
        };
      }
    }

    return null;
  }

  // =========================================================================
  // 7. Master Question Dispatcher (Unified Entry Point for All 25 Exercises)
  // =========================================================================
  function solveFullQuestion(info = {}, slug = '') {
    const rawContent = String(info.rawQuestionContent || (info.candidates || [])[0] || '')
      .replace(/^\[\/\/\]:\s*\([^)]*\)\s*$/gm, '')
      .trim();
    const choices = info.choices || [];
    const widgetType = info.widgetType || 'expression';
    const multipleSelect = Boolean(info.multipleSelect);
    const inputCount = Number(info.inputCount) || 1;
    const graphAlts = info.graphAlts || [];

    // 1. Piecewise Definite Integral (`integrating-piecewise-functions` — split cleanly at breakpoints!)
    if (rawContent.includes('\\begin{cases}') && (rawContent.includes('\\int') || rawContent.includes('\u222b'))) {
      const pw = solvePiecewiseIntegral(rawContent, choices, widgetType);
      if (pw && pw.ok) return pw;
    }

    // 2. Standard Indefinite / Definite Integral (Ch3 core)
    const intCandidates = info.candidates || (rawContent ? [rawContent] : []);
    // Also build a substituted candidate when a stem defines "$f(x) = |x+2|$" and asks "$\int_a^b f(x) dx$"!
    const expandedIntCandidates = [...intCandidates];
    if (rawContent && (rawContent.includes('\\int') || rawContent.includes('\u222b')) && !rawContent.includes('\\begin{cases}')) {
      const fnDefsForSub = extractFunctionDefs(rawContent);
      if (fnDefsForSub.length > 0) {
        const sp = extractIntegralSpec(rawContent);
        if (sp && sp.integrand) {
          let subIntegrand = sp.integrand;
          let changed = false;
          for (const d of fnDefsForSub) {
            const re = new RegExp(`\\b${d.name}\\s*\\(\\s*${sp.variable}\\s*\\)`, 'g');
            if (re.test(subIntegrand)) {
              subIntegrand = subIntegrand.replace(re, `(${d.expr})`);
              changed = true;
            }
          }
          if (changed) {
            const rebuilt = sp.isDefinite
              ? `\\int_{${sp.lowerBound}}^{${sp.upperBound}} ${subIntegrand} d${sp.variable}`
              : `\\int ${subIntegrand} d${sp.variable}`;
            expandedIntCandidates.unshift(rebuilt);
          }
        }
      }
    }
    for (const cand of expandedIntCandidates) {
      if (!cand || (!cand.includes('\\int') && !cand.includes('\u222b'))) continue;
      const lc = rawContent.toLowerCase();
      if (
        lc.includes('diện tích của hình phẳng') ||
        lc.includes('diện tích hình phẳng') ||
        lc.includes('diện tích miền') ||
        lc.includes('tổng diện tích') ||
        lc.includes('thể tích') ||
        (cand.split(/\\int|\u222b/).length - 1 >= 2)
      ) {
        break;
      }
      const res = solveIntegralLatex(cand, { hasPlusCOutside: info.hasPlusCOutside !== false });
      if (res.ok) {
        if (widgetType === 'radio' && choices.length > 0) {
          if (res.kind === 'definite' && Number.isFinite(res.numericValue)) {
            const idx = findChoiceIndexByNumber(choices, res.numericValue, 1e-3);
            if (idx !== -1) return { ...res, action: 'radio', choiceIndex: idx };
          } else {
            const matchingIndices = [];
            choices.forEach((ch, idx) => {
              if (doesChoiceMatchAntiderivative(ch.content || ch.latex || '', res.variable, res.evaluate)) {
                matchingIndices.push(idx);
              }
            });
            if (matchingIndices.length > 0) {
              // Prefer canonical simplified radicals over unsimplified x*\sqrt[n]{x^m} with m >= n
              const canonical = matchingIndices.find((idx) => {
                const raw = cleanLatex(stripMarkdownMathDelimiters(choices[idx].content || choices[idx].latex || ''));
                const unsimp = raw.match(new RegExp(`${res.variable}\\s*\\\\sqrt\\s*\\[(\\d+)\\]\\s*\\{\\s*${res.variable}\\s*\\^\\s*\\{?(\\d+)\\}?\\s*\\}`));
                return !(unsimp && Number(unsimp[2]) >= Number(unsimp[1]));
              });
              return { ...res, action: 'radio', choiceIndex: canonical !== undefined ? canonical : matchingIndices[0] };
            }
          }
        }
        return { ...res, action: 'input' };
      }
    }

    // 3. Initial Value Problem f'(x) -> f(a) (`indefinite-integrals`)
    const ivp = solveInitialValueProblem(rawContent, choices, widgetType);
    if (ivp && ivp.ok) return ivp;

    // 4. Adjacent Integral Properties & Graph Areas (`definite-integral-properties-2`, `understanding-the-fundamental-theorem-of-calculus`)
    const adj = solveAdjacentIntegralProperties(rawContent, graphAlts, choices, widgetType);
    if (adj && adj.ok) return adj;

    // 5. Area Between Curves & Volumes of Cross-Sections (`area-between-*`, `volumes-*`)
    const av = solveAreaAndVolume(rawContent, choices, widgetType, slug, graphAlts);
    if (av && av.ok) return av;

    // 6. Chapter 1 Derivatives, Critical Points, Extrema, Continuity & Monotonicity
    const ch1 = solveChapter1Extrema(rawContent, choices, multipleSelect, slug, widgetType);
    if (ch1 && ch1.ok) return ch1;

    // 7. Chapter 4 Probability (Compound events, 5-part & 1-part independence, urns, tables, Venn diagrams, multiplication, conditional, Bayes)
    const ch4 = solveChapter4Probability(rawContent, choices, slug, inputCount, multipleSelect, graphAlts, info.answerForms || null);
    if (ch4 && ch4.ok) return ch4;

    // 8. Universal Numerical Derivative Verifier for ANY Radio Indefinite Integral (u-sub, by-parts, composite trig/exp/log!)
    const uniInt = solveUniversalRadioIndefiniteIntegral(rawContent, intCandidates, choices, widgetType);
    if (uniInt && uniInt.ok) return uniInt;

    // 9. Chapter 1 Asymptotes (TCĐ, TCN, TCX), Linear-Sub Antiderivatives & Dropdown Monotonicity/Extrema
    const asym = solveChapter1AsymptotesAndDropdown(rawContent, choices, widgetType, info.dropdownOptions || []);
    if (asym && asym.ok) return asym;

    // 10. Chapter 1 Pure Graph Alt-Text Analyzer (extreme-values-from-graphs / f'(x) graphs without formula)
    const graphCh1 = solveChapter1FromGraphAlt(rawContent, graphAlts, choices, multipleSelect, widgetType);
    if (graphCh1 && graphCh1.ok) return graphCh1;

    // 11. Chapter 2 3D Coordinates & Vectors (Oxyz: projections, symmetry, distance, midpoint, dot product)
    const ch2 = solveChapter2Oxyz(rawContent, choices, widgetType);
    if (ch2 && ch2.ok) return ch2;

    return { ok: false, reason: 'Chuyển qua cơ chế học gợi ý nâng cao / dò đáp án tự động' };
  }

  /**
   * Converts arbitrary LaTeX (including from Hints!) into real MathQuill keystrokes
   * so MathQuill always fires its `edit` callback and enables "Kiểm tra kết quả".
   */
  function latexToKeystrokes(rawLatex) {
    const s = cleanLatex(String(rawLatex || ''))
      .replace(/\\left|\\right/g, '')
      .replace(/\\cdot/g, '*')
      .replace(/\\times/g, '*')
      .replace(/\s+/g, '');
    const keys = [];
    let i = 0;

    function readBraced(str, startIdx) {
      if (str[startIdx] !== '{') return { content: str[startIdx] || '', next: startIdx + 1 };
      let depth = 0;
      let j = startIdx;
      for (; j < str.length; j++) {
        if (str[j] === '{') depth++;
        else if (str[j] === '}') {
          depth--;
          if (depth === 0) return { content: str.slice(startIdx + 1, j), next: j + 1 };
        }
      }
      return { content: str.slice(startIdx + 1), next: str.length };
    }

    function walk(str, inSup = false) {
      let idx = 0;
      while (idx < str.length) {
        if (str.startsWith('\\frac', idx)) {
          idx += 5;
          const num = readBraced(str, idx);
          const den = readBraced(str, num.next);
          idx = den.next;
          // Inside a MathQuill exponent (^), '/' breaks out of superscript unless parenthesized!
          if (inSup) keys.push('(');
          walk(num.content, inSup);
          keys.push('/');
          walk(den.content, inSup);
          keys.push('ArrowRight');
          if (inSup) keys.push(')');
          continue;
        }
        if (str.startsWith('\\sqrt', idx)) {
          idx += 5;
          if (str[idx] === '[') {
            const closeB = str.indexOf(']', idx);
            if (closeB !== -1) idx = closeB + 1;
          }
          const inner = readBraced(str, idx);
          idx = inner.next;
          keys.push('s', 'q', 'r', 't');
          walk(inner.content, false);
          keys.push('ArrowRight');
          continue;
        }
        if (str[idx] === '^') {
          idx++;
          const exp = readBraced(str, idx);
          idx = exp.next;
          keys.push('^');
          const needsParens = exp.content.startsWith('-') && !exp.content.includes('\\frac');
          if (needsParens) keys.push('(');
          walk(exp.content, true);
          if (needsParens) keys.push(')');
          keys.push('ArrowRight');
          continue;
        }
        if (str[idx] === '\\') {
          let j = idx + 1;
          while (j < str.length && /[a-zA-Z]/.test(str[j])) j++;
          const cmd = str.slice(idx + 1, j);
          if (['pi', 'sin', 'cos', 'tan', 'ln', 'log', 'theta'].includes(cmd)) {
            for (const c of cmd) keys.push(c);
          }
          idx = j;
          continue;
        }
        if (str[idx] !== '{' && str[idx] !== '}') {
          keys.push(str[idx]);
        }
        idx++;
      }
    }

    walk(s, false);
    return keys;
  }

  /**
   * 8. Universal Numerical Derivative Verifier for ANY Multiple-Choice Indefinite Integral
   * Checks F_i'(v) == integrand(v) across 6 test points -> solves u-sub, by-parts, trig, log, exp!
   */
  function solveUniversalRadioIndefiniteIntegral(rawContent, candidates, choices, widgetType) {
    if (widgetType !== 'radio' || !Array.isArray(choices) || choices.length < 2) return null;
    try {
      const pool = [rawContent, ...(candidates || [])].filter(Boolean);
      let spec = null;
      for (const c of pool) {
        const sp = extractIntegralSpec(c);
        if (sp && !sp.isDefinite && sp.integrand) {
          spec = sp;
          break;
        }
      }
      if (!spec) return null;

      const v = spec.variable || 'x';
      const gFn = compileGeneralMathFn(spec.integrand, [v]);
      const testPts = [0.37, 0.73, 1.29, 2.13, 3.07, -0.63];
      const h = 1e-5;

      let bestIdx = -1;
      let bestErr = Infinity;

      for (let idx = 0; idx < choices.length; idx++) {
        const rawCh = stripMarkdownMathDelimiters(choices[idx].content || choices[idx].latex || choices[idx].text || '');
        const cleanedCh = cleanLatex(rawCh)
          .replace(/\+\s*(?:\\text\{\s*C\s*\}|\\mathrm\{\s*C\s*\}|C)\b.*$/i, '')
          .replace(/^[A-Za-z]\s*\(\s*[a-zA-Z]\s*\)\s*=\s*/, '')
          .trim();
        if (!cleanedCh) continue;

        let fFn;
        try {
          fFn = compileGeneralMathFn(cleanedCh, [v]);
        } catch (_) {
          continue;
        }

        let validPts = 0;
        let maxRelErr = 0;
        for (const x of testPts) {
          const gv = gFn({ [v]: x });
          const fp = fFn({ [v]: x + h });
          const fm = fFn({ [v]: x - h });
          if (!Number.isFinite(gv) || !Number.isFinite(fp) || !Number.isFinite(fm)) continue;
          const deriv = (fp - fm) / (2 * h);
          const relErr = Math.abs(deriv - gv) / Math.max(1, Math.abs(gv));
          validPts++;
          if (relErr > maxRelErr) maxRelErr = relErr;
        }

        if (validPts >= 3 && maxRelErr < 1e-3 && maxRelErr < bestErr) {
          bestErr = maxRelErr;
          bestIdx = idx;
        }
      }

      if (bestIdx !== -1) {
        return {
          ok: true,
          action: 'radio',
          choiceIndex: bestIdx,
          steps: [
            `Lấy đạo hàm kiểm chứng từng đáp án F'(${v}) đối chiếu với hàm dưới dấu tích phân (${spec.integrand})`,
            `Đáp án ${String.fromCharCode(65 + bestIdx)} thỏa mãn F'(${v}) = f(${v}) chính xác trên mọi điểm thử!`
          ]
        };
      }
    } catch (_) {}
    return null;
  }

  /**
   * 9. Chapter 1 Asymptotes (Vertical/Horizontal/Oblique) & Dropdown Monotonicity/Extrema
   */
  function solveChapter1AsymptotesAndDropdown(rawContent, choices, widgetType, dropdownOptions) {
    if (!rawContent) return null;
    const lower = rawContent.toLowerCase();

    // A. Asymptotes (tiệm cận đứng / ngang / xiên)
    const isVertAsym = lower.includes('tiệm cận đứng');
    const isHorizAsym = lower.includes('tiệm cận ngang');
    if (isVertAsym || isHorizAsym) {
      const fnM = cleanLatex(rawContent).match(/(?:[fghy]\s*\(\s*x\s*\)|y)\s*=\s*([^\n.,;!?$]+)/);
      if (fnM) {
        try {
          const expr = fnM[1].trim();
          const fn = compileGeneralMathFn(expr, ['x']);

          if (isHorizAsym) {
            const pInf = fn({ x: 1e5 });
            const nInf = fn({ x: -1e5 });
            const vals = [];
            if (Number.isFinite(pInf) && Math.abs(pInf - fn({ x: 2e5 })) < 1e-2) vals.push(pInf);
            if (Number.isFinite(nInf) && Math.abs(nInf - fn({ x: -2e5 })) < 1e-2 && !vals.some((v) => Math.abs(v - nInf) < 1e-2)) {
              vals.push(nInf);
            }
            if (vals.length > 0) {
              if (widgetType === 'radio' && choices.length > 0) {
                const idx = findChoiceIndexByNumber(choices, vals[0], 1e-2);
                if (idx !== -1) {
                  return {
                    ok: true,
                    action: 'radio',
                    choiceIndex: idx,
                    steps: [`Tính giới hạn khi x → ±∞ của f(x) = ${expr}`, `Đường tiệm cận ngang: y = ${Number(vals[0].toFixed(4))}`]
                  };
                }
              } else {
                const sym = numberToExactSymbolic(vals[0], true, 3);
                if (sym) {
                  return {
                    ok: true,
                    action: 'input',
                    latex: sym.latex,
                    plainNumeric: sym.plainNumeric,
                    keystrokes: sym.keystrokes,
                    steps: [`Tiệm cận ngang y = lim_{x→∞} (${expr}) = ${sym.latex}`]
                  };
                }
              }
            }
          }

          if (isVertAsym) {
            // Find x where |f(x)| blows up > 1e4 (denominators or log arguments = 0)
            const poles = [];
            for (let x = -12; x <= 12; x += 0.05) {
              const y1 = fn({ x }), y2 = fn({ x: x + 0.05 });
              if ((Math.abs(y1) > 1e3 || !Number.isFinite(y1)) || (Number.isFinite(y1) && Number.isFinite(y2) && Math.abs(y2 - y1) > 500)) {
                // Refine pole by bisection on 1/f(x)
                let lo = x - 0.05, hi = x + 0.05;
                for (let k = 0; k < 40; k++) {
                  const mid = (lo + hi) / 2;
                  const invL = 1 / fn({ x: lo });
                  const invM = 1 / fn({ x: mid });
                  if (Number.isFinite(invL) && Number.isFinite(invM) && invL * invM <= 0) hi = mid;
                  else lo = mid;
                }
                const cand = (lo + hi) / 2;
                const snapped = Math.abs(cand - Math.round(cand * 12) / 12) < 1e-3 ? Math.round(cand * 12) / 12 : cand;
                if (Math.abs(fn({ x: snapped + 1e-5 })) > 50 || Math.abs(fn({ x: snapped - 1e-5 })) > 50) {
                  if (!poles.some((p) => Math.abs(p - snapped) < 1e-2)) poles.push(snapped);
                }
              }
            }
            if (poles.length > 0) {
              if (widgetType === 'radio' && choices.length > 0) {
                const idx = findChoiceIndexByNumber(choices, poles[0], 1e-2);
                if (idx !== -1) {
                  return {
                    ok: true,
                    action: 'radio',
                    choiceIndex: idx,
                    steps: [`Tìm nghiệm mẫu thức / điểm gián đoạn vô cực của f(x) = ${expr}`, `Tiệm cận đứng tại x = ${poles[0]}`]
                  };
                }
              } else {
                const sym = numberToExactSymbolic(poles[0], true, 3);
                if (sym) {
                  return {
                    ok: true,
                    action: 'input',
                    latex: sym.latex,
                    plainNumeric: sym.plainNumeric,
                    keystrokes: sym.keystrokes,
                    steps: [`Tiệm cận đứng tại x = ${sym.latex}`]
                  };
                }
              }
            }
          }
        } catch (_) {}
      }
    }

    // B. Dropdown monotonicity / extrema / independence
    if (widgetType === 'dropdown' && Array.isArray(dropdownOptions) && dropdownOptions.length >= 2) {
      const fnM = cleanLatex(rawContent).match(/(?:[fghy]\s*'?'\s*\(\s*x\s*\)|[fghy]\s*\(\s*x\s*\)|y)\s*=\s*([^\n.,;!?$]+)/);
      if (fnM) {
        try {
          const isDerivGiven = /['′]\s*\(\s*x\s*\)/.test(fnM[0]);
          const fn = compileGeneralMathFn(fnM[1].trim(), ['x']);
          const intM = cleanLatex(rawContent).match(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/);
          const ptM = cleanLatex(rawContent).match(/x\s*=\s*([+-]?\d+(?:\.\d+)?)/);
          if (intM) {
            const mid = (Number(intM[1]) + Number(intM[2])) / 2;
            const slope = isDerivGiven ? fn({ x: mid }) : (fn({ x: mid + 1e-5 }) - fn({ x: mid - 1e-5 })) / 2e-5;
            const wantInc = slope > 0;
            const optIdx = dropdownOptions.findIndex((o) =>
              wantInc ? /đồng biến|tăng|increasing/i.test(o) : /nghịch biến|giảm|decreasing/i.test(o)
            );
            if (optIdx !== -1) {
              return {
                ok: true,
                action: 'dropdown',
                optionIndex: optIdx,
                optionText: dropdownOptions[optIdx],
                steps: [`Tại x = ${mid}: f'(${mid}) = ${Number(slope.toFixed(4))} ${wantInc ? '> 0 → Đồng biến' : '< 0 → Nghịch biến'}`]
              };
            }
          } else if (ptM) {
            const c = Number(ptM[1]);
            const sL = isDerivGiven ? fn({ x: c - 1e-3 }) : (fn({ x: c - 5e-4 }) - fn({ x: c - 1.5e-3 })) / 1e-3;
            const sR = isDerivGiven ? fn({ x: c + 1e-3 }) : (fn({ x: c + 1.5e-3 }) - fn({ x: c + 5e-4 })) / 1e-3;
            let pat = /không phải/i;
            if (sL > 0 && sR < 0) pat = /cực đại|maximum/i;
            else if (sL < 0 && sR > 0) pat = /cực tiểu|minimum/i;
            const optIdx = dropdownOptions.findIndex((o) => pat.test(o));
            if (optIdx !== -1) {
              return {
                ok: true,
                action: 'dropdown',
                optionIndex: optIdx,
                optionText: dropdownOptions[optIdx],
                steps: [`Xét dấu f'(x) qua x = ${c}: trái=${sL > 0 ? '+' : '-'}, phải=${sR > 0 ? '+' : '-'} → ${dropdownOptions[optIdx]}`]
              };
            }
          }
        } catch (_) {}
      }
    }
    return null;
  }

  /**
   * 10. Chapter 1 Pure Graph Alt-Text Analyzer (when no formula f(x) is given, only SVG alt description!)
   */
  function solveChapter1FromGraphAlt(rawContent, graphAlts, choices, multipleSelect, widgetType) {
    if (!Array.isArray(graphAlts) || graphAlts.length === 0) return null;
    const alt = graphAlts.join(' ').replace(/\s+/g, ' ');
    const lowerQ = String(rawContent || '').toLowerCase();
    const lowerAlt = alt.toLowerCase();
    if (alt.length < 20) return null;

    // Detect unbounded arrows in alt text ("mũi tên hướng lên", "vô cùng", "increases without bound")
    const goesPosInf = /hướng lên|tăng mãi|về dương vô cùng|dương vô cực|increases without bound|upward/i.test(lowerAlt);
    const goesNegInf = /hướng xuống|giảm mãi|về âm vô cùng|âm vô cực|decreases without bound|downward/i.test(lowerAlt);

    const wantMax = /giá trị lớn nhất|cực đại tuyệt đối|maximum/i.test(lowerQ);
    const wantMin = /giá trị nhỏ nhất|cực tiểu tuyệt đối|minimum/i.test(lowerQ);

    if (widgetType === 'radio' && choices.length >= 2) {
      if (wantMax && goesPosInf && !/trên đoạn/i.test(lowerQ)) {
        const idx = choices.findIndex((c) => /không có|không tồn tại|no absolute maximum/i.test(c.text || c.content || ''));
        if (idx !== -1) {
          return { ok: true, action: 'radio', choiceIndex: idx, steps: ['Đồ thị hướng lên +∞ → Không có giá trị lớn nhất'] };
        }
      }
      if (wantMin && goesNegInf && !/trên đoạn/i.test(lowerQ)) {
        const idx = choices.findIndex((c) => /không có|không tồn tại|no absolute minimum/i.test(c.text || c.content || ''));
        if (idx !== -1) {
          return { ok: true, action: 'radio', choiceIndex: idx, steps: ['Đồ thị hướng xuống -∞ → Không có giá trị nhỏ nhất'] };
        }
      }

      // Extract explicit coordinates (x, y) or (x; y) from alt text
      const pts = Array.from(alt.matchAll(/\(\s*([+-]?\d+(?:[.,]\d+)?)\s*[;,]\s*([+-]?\d+(?:[.,]\d+)?)\s*\)/g)).map((m) => ({
        x: Number(m[1].replace(',', '.')),
        y: Number(m[2].replace(',', '.'))
      }));
      if (pts.length >= 2 && (wantMax || wantMin)) {
        const sorted = [...pts].sort((a, b) => (wantMax ? b.y - a.y : a.y - b.y));
        const best = sorted[0];
        const askX = /tại\s*(?:giá trị nào của\s*)?x|hoành độ/i.test(lowerQ);
        const targetVal = askX ? best.x : best.y;
        const idx = findChoiceIndexByNumber(choices, targetVal, 1e-2);
        if (idx !== -1) {
          return {
            ok: true,
            action: 'radio',
            choiceIndex: idx,
            steps: [`Từ mô tả đồ thị, điểm ${wantMax ? 'cao nhất' : 'thấp nhất'} là (${best.x}; ${best.y}) → ${targetVal}`]
          };
        }
      }
    }
    return null;
  }

  /**
   * 11. Chapter 2 3D Coordinates & Vectors (Oxyz)
   */
  function solveChapter2Oxyz(rawContent, choices, widgetType) {
    if (!rawContent) return null;
    const lower = rawContent.toLowerCase();
    if (!/oxyz|tọa độ|vectơ|vector|hình chiếu|trung điểm/i.test(lower)) return null;

    const pts3d = Array.from(
      cleanLatex(rawContent).matchAll(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*[;,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/g)
    ).map((m) => [Number(m[1]), Number(m[2]), Number(m[3])]);

    if (pts3d.length === 1 && /độ dài|mô-đun|magnitude|\|[^|]+\|/i.test(lower)) {
      const [x, y, z] = pts3d[0];
      const mag = Math.sqrt(x * x + y * y + z * z);
      return buildAreaOrVolumeResult(mag, choices, widgetType, rawContent, [`Độ dài vectơ = √(${x * x + y * y + z * z})`]);
    }
    if (pts3d.length === 2 && /tích vô hướng|dot product/i.test(lower)) {
      const dot = pts3d[0][0] * pts3d[1][0] + pts3d[0][1] * pts3d[1][1] + pts3d[0][2] * pts3d[1][2];
      return buildAreaOrVolumeResult(dot, choices, widgetType, rawContent, [`Tích vô hướng = ${dot}`]);
    }
    if (pts3d.length === 2 && /độ dài|khoảng cách/i.test(lower)) {
      const dx = pts3d[1][0] - pts3d[0][0], dy = pts3d[1][1] - pts3d[0][1], dz = pts3d[1][2] - pts3d[0][2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      return buildAreaOrVolumeResult(dist, choices, widgetType, rawContent, [`Khoảng cách = √(${dx * dx + dy * dy + dz * dz})`]);
    }
    return null;
  }

  /**
   * Piecewise Definite Integral Solver — extracts exact branch breakpoints so Gauss-Legendre
   * integrates each smooth branch to ~1e-15 accuracy (including 2 or 3+ branches & reversed bounds!).
   */
  function solvePiecewiseIntegral(rawContent, choices, widgetType) {
    try {
      const casesMatch = rawContent.match(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/);
      if (!casesMatch) return null;
      const rows = casesMatch[1].split(/\\\\/).map((r) => r.trim()).filter(Boolean);
      const branches = [];
      const breakpoints = [];

      for (const row of rows) {
        const parts = row.split('&');
        if (parts.length < 2) continue;
        const expr = parts[0].replace(/,\s*$/, '').trim();
        const cond = cleanLatex(parts.slice(1).join(' '))
          .replace(/\\text\s*\{[^}]*\}/g, ' ')
          .replace(/\{\s*([+-]?[0-9.\\pi/frac()]+)\s*\}/g, '$1');
        const fn = compileGeneralMathFn(expr, ['x', 't']);

        let testFn = () => true;
        const twoSided = cond.match(/([+-]?[0-9.\\pi/frac{}()]+)\s*(?:<|\\le[q]?)\s*[xt]\s*(?:<|\\le[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/);
        const lessM = cond.match(/[xt]\s*(?:<|\\le[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/);
        const greaterM = cond.match(/[xt]\s*(?:>|\\ge[q]?)\s*([+-]?[0-9.\\pi/frac{}()]+)/);
        if (twoSided) {
          const lo = evalConstantLatex(twoSided[1]), hi = evalConstantLatex(twoSided[2]);
          breakpoints.push(lo, hi);
          testFn = (x) => x > lo && x < hi;
        } else if (lessM) {
          const c = evalConstantLatex(lessM[1]);
          breakpoints.push(c);
          testFn = (x) => x < c;
        } else if (greaterM) {
          const c = evalConstantLatex(greaterM[1]);
          breakpoints.push(c);
          testFn = (x) => x > c;
        }
        breakpoints.push(...extractAbsBreakpoints(expr, 'x', -30, 30));
        branches.push({ testFn, fn: (x) => fn({ x, t: x }) });
      }

      // Search for \int_{a}^{b} anywhere outside \begin{cases}...\end{cases} (both BEFORE and AFTER!)
      const withoutCases = rawContent.replace(/\\begin\{cases\}[\s\S]*?\\end\{cases\}/, ' ');
      const intSpec = extractIntegralSpec(withoutCases);
      if (!intSpec || !intSpec.isDefinite || branches.length === 0) return null;
      const a = evalConstantLatex(intSpec.lowerBound);
      const b = evalConstantLatex(intSpec.upperBound);

      // Gauss-Legendre interior nodes never land on endpoints, so strict > / < matches interior of every subinterval!
      const pwFn = (x) => {
        for (const br of branches) {
          if (br.testFn(x)) return br.fn(x);
        }
        return branches[branches.length - 1].fn(x);
      };

      const val = piecewiseSmoothIntegrate(pwFn, a, b, breakpoints, 40);
      return buildAreaOrVolumeResult(val, choices, widgetType, rawContent, [
        `Tách tích phân từ ${intSpec.lowerBound} đến ${intSpec.upperBound} tại các điểm phân nhánh {${Array.from(new Set(breakpoints)).join('; ')}}`,
        `Tổng tích phân từng khoảng = ${Number(val.toFixed(5))}`
      ]);
    } catch (_) {
      return null;
    }
  }

  function solveQuestionCandidates(candidates, options = {}) {
    return solveFullQuestion({
      candidates,
      hasPlusCOutside: options.hasPlusCOutside
    });
  }

  const KAVSolver = {
    Frac,
    floatToFrac,
    roundFracHalfUp,
    cleanLatex,
    latexToKeystrokes,
    compileGeneralMathFn,
    numericIntegrate,
    piecewiseSmoothIntegrate,
    solveIntegralLatex,
    solveQuestionCandidates,
    solveFullQuestion,
    doesChoiceMatchAntiderivative,
    evalChoiceAsNumber
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVSolver;
  }
  root.KAVSolver = KAVSolver;
})(typeof globalThis !== 'undefined' ? globalThis : window);


/**
 * KAV Auto Study v7.0 - Gemini API Multimodal Math Solver (src/gemini_solver.js)
 * Supports user-supplied Gemini API keys, model selection (default: gemini-3.5-flash-lite),
 * thinkingLevel configuration, CORS/CSP-safe background proxy, and multimodal Graphie image input.
 */
(function (root) {
  'use strict';

  const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

  const ALLOWED_MODELS = [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Mặc định • Nhanh & Rẻ)', supportsThinkingLevel: true },
    { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Ổn định • Toán chuẩn)', supportsThinkingLevel: true },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Mới nhất • Thông minh)', supportsThinkingLevel: true },
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Siêu nhẹ)', supportsThinkingLevel: true },
    { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview (Toán khó)', supportsThinkingLevel: true },
    { id: 'gemini-3-pro-preview', label: 'Gemini 3 Pro Preview', supportsThinkingLevel: true },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Tự định tuyến 3.5 Flash-Lite)', supportsThinkingLevel: false },
    { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite', supportsThinkingLevel: false },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', supportsThinkingLevel: false }
  ];

  const THINKING_LEVELS = ['minimal', 'low', 'medium', 'high'];

  function normalizeModelId(modelId) {
    const clean = String(modelId || 'gemini-3.5-flash-lite').trim().replace(/^models\//i, '');
    return clean || 'gemini-3.5-flash-lite';
  }

  function supportsThinkingLevel(modelId) {
    const id = normalizeModelId(modelId).toLowerCase();
    return /^gemini-3/.test(id);
  }

  /**
   * Sends HTTP request via Chrome Extension background Service Worker (avoids page CSP on vi.khanacademy.org),
   * falling back to GM_xmlhttpRequest (Userscript) or direct fetch (Android WebView / Node tests).
   */
  async function transportRequest({ method = 'POST', url, body = null, timeoutMs = 25000 }) {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
      return new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: 'Hết thời gian chờ kết nối Gemini API' }), timeoutMs);
        try {
          chrome.runtime.sendMessage(
            { type: 'KAV_GEMINI_HTTP', method, url, body },
            (resp) => {
              clearTimeout(timer);
              if (chrome.runtime.lastError) {
                resolve({ ok: false, error: chrome.runtime.lastError.message || 'Background proxy error' });
                return;
              }
              resolve(resp || { ok: false, error: 'Không nhận được phản hồi từ background' });
            }
          );
        } catch (err) {
          clearTimeout(timer);
          resolve({ ok: false, error: err?.message || String(err) });
        }
      });
    }

    if (typeof GM_xmlhttpRequest === 'function') {
      return new Promise((resolve) => {
        GM_xmlhttpRequest({
          method,
          url,
          headers: body ? { 'Content-Type': 'application/json' } : {},
          data: body ? JSON.stringify(body) : undefined,
          timeout: timeoutMs,
          onload: (r) => {
            try {
              const data = JSON.parse(r.responseText || '{}');
              resolve({ ok: r.status >= 200 && r.status < 300, status: r.status, data, error: data?.error?.message });
            } catch (e) {
              resolve({ ok: false, status: r.status, error: 'Invalid JSON response' });
            }
          },
          onerror: () => resolve({ ok: false, error: 'Lỗi mạng GM_xmlhttpRequest' }),
          ontimeout: () => resolve({ ok: false, error: 'Hết thời gian chờ Gemini API' })
        });
      });
    }

    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl?.signal
      });
      const data = await resp.json().catch(() => ({}));
      return {
        ok: resp.ok,
        status: resp.status,
        data,
        error: resp.ok ? null : data?.error?.message || `HTTP ${resp.status}`
      };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function buildMathPrompt(info, slug = '') {
    const wt = info?.widgetType || 'expression';
    const multi = Boolean(info?.multipleSelect);
    const hasPlusCOutside = info?.hasPlusCOutside !== false;
    const raw = String(info?.rawQuestionContent || info?.plainText || '').trim();
    const alts = Array.isArray(info?.graphAlts) && info.graphAlts.length > 0
      ? `\nMô tả hình vẽ/đồ thị (alt text):\n${info.graphAlts.map((a, i) => `- Hình ${i + 1}: ${a}`).join('\n')}`
      : '';

    const choicesText = Array.isArray(info?.choices) && info.choices.length > 0
      ? `\nCác phương án lựa chọn (đánh chỉ số từ 0):\n${info.choices
          .map((c, i) => `  [${i}] ${c.content || c.latex || c.text}`)
          .join('\n')}`
      : '';

    const dropdownText = Array.isArray(info?.dropdownOptions) && info.dropdownOptions.length > 0
      ? `\nCác lựa chọn Dropdown (đánh chỉ số từ 0):\n${info.dropdownOptions.map((o, i) => `  [${i}] ${o}`).join('\n')}`
      : '';

    let schemaNote = '';
    if (wt === 'multi_widget') {
      schemaNote =
        `Bài có ${info.inputCount || 3} ô nhập số/phân số + 1 phần chọn đáp án (${multi ? 'chọn NHIỀU đáp án đúng' : 'chọn 1 đáp án đúng'}).\n` +
        `Trả JSON: {"action":"multi_widget","inputs":["1/6","5/36",...],"choiceIndex":0,"choiceIndices":[0,2],"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'radio' && multi) {
      schemaNote =
        `Bài trắc nghiệm CHỌN TẤT CẢ các đáp án đúng.\n` +
        `Trả JSON: {"action":"multi_radio","choiceIndices":[0,2],"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'radio') {
      schemaNote =
        `Bài trắc nghiệm chọn 1 đáp án duy nhất.\n` +
        `Trả JSON: {"action":"radio","choiceIndex":0,"steps":["Bước 1...","Bước 2..."]}`;
    } else if (wt === 'dropdown') {
      schemaNote =
        `Bài chọn Dropdown.\n` +
        `Trả JSON: {"action":"dropdown","optionIndex":0,"optionText":"...","steps":["Bước 1..."]}`;
    } else if (wt === 'numeric') {
      schemaNote =
        `Bài điền số/phân số (numeric-input). Nếu yêu cầu phân số tối giản dùng dạng "a/b" (VD: "9/56"); nếu yêu cầu làm tròn dùng dấu chấm thập phân "." (VD: "2.278", "0.67").\n` +
        `Trả JSON: {"action":"input","plainNumeric":"...","latex":"...","steps":["Bước 1...","Bước 2..."]}`;
    } else {
      schemaNote =
        `Bài điền biểu thức toán LaTeX (expression). ${
          hasPlusCOutside
            ? 'QUAN TRỌNG: "+ C" ĐÃ CÓ SẴN BÊN NGOÀI Ô NHẬP — TUYỆT ĐỐI KHÔNG VIẾT "+ C" TRONG ĐÁP ÁN!'
            : 'Nếu là nguyên hàm không có +C bên ngoài thì ghi đủ +C.'
        }\nDùng LaTeX chuẩn như \\frac{3}{4}x^{\\frac{4}{3}}, 16\\sin(x), 32\\pi, 24\\sqrt{3}.\n` +
        `Trả JSON: {"action":"input","latex":"...","plainNumeric":"...","steps":["Bước 1...","Bước 2..."]}`;
    }

    return (
      `Bạn là chuyên gia giải Toán lớp 12 Việt Nam (Khan Academy — Giải tích, Nguyên hàm, Tích phân, Ứng dụng đạo hàm, Xác suất có điều kiện).\n` +
      `Hãy giải CHÍNH XÁC 100% bài toán sau ngay lần đầu tiên. CHỈ trả về JSON hợp lệ theo đúng cấu trúc yêu cầu, không giải thích thừa ngoài JSON.\n\n` +
      `Bài tập (slug): ${slug || 'toan-12'}\n` +
      `Loại ô nhập (widgetType): ${wt}\n` +
      `Đề bài:\n${raw}${alts}${choicesText}${dropdownText}\n\n` +
      `Yêu cầu định dạng đầu ra JSON:\n${schemaNote}`
    );
  }

  function extractJsonFromGeminiResponse(apiData) {
    const candidates = apiData?.candidates;
    if (!Array.isArray(candidates) || candidates.length === 0) return null;
    const parts = candidates[0]?.content?.parts || [];
    const text = parts
      .filter((p) => typeof p.text === 'string' && !p.thought)
      .map((p) => p.text)
      .join('\n')
      .trim();
    if (!text) return null;

    // Strip optional ```json ... ``` fences
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonCandidate = fenced ? fenced[1].trim() : text;
    try {
      return JSON.parse(jsonCandidate);
    } catch (_) {
      const start = jsonCandidate.indexOf('{');
      const end = jsonCandidate.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(jsonCandidate.slice(start, end + 1));
        } catch (_) {}
      }
    }
    return null;
  }

  function convertParsedToPlan(parsed, info, modelId) {
    if (!parsed || typeof parsed !== 'object') return null;
    const wt = info?.widgetType || 'expression';
    const multi = Boolean(info?.multipleSelect);
    const choices = Array.isArray(info?.choices) ? info.choices : [];
    const steps = Array.isArray(parsed.steps) && parsed.steps.length > 0
      ? [`🤖 Gemini (${modelId}):`, ...parsed.steps.map(String)]
      : [`🤖 Giải bởi Gemini (${modelId})`];

    if (parsed.action === 'multi_widget' || wt === 'multi_widget') {
      const inputs = Array.isArray(parsed.inputs) ? parsed.inputs.map((v) => String(v).replace(',', '.').trim()) : [];
      if (inputs.length === 0) return null;
      const choiceIndices = Array.isArray(parsed.choiceIndices)
        ? parsed.choiceIndices.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < choices.length)
        : (typeof parsed.choiceIndex === 'number' && parsed.choiceIndex >= 0 && parsed.choiceIndex < choices.length ? [parsed.choiceIndex] : []);
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'multi_widget',
        inputs,
        choiceIndex: choiceIndices[0] ?? -1,
        choiceIndices,
        steps
      };
    }

    if ((parsed.action === 'multi_radio' || (wt === 'radio' && multi)) && choices.length > 0) {
      let idxs = Array.isArray(parsed.choiceIndices) ? parsed.choiceIndices.map(Number) : [];
      if (idxs.length === 0 && typeof parsed.choiceIndex === 'number') idxs = [parsed.choiceIndex];
      idxs = Array.from(new Set(idxs.filter((i) => Number.isInteger(i) && i >= 0 && i < choices.length)));
      if (idxs.length === 0) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'multi_radio',
        choiceIndices: idxs,
        choiceIndex: idxs[0],
        steps
      };
    }

    if ((parsed.action === 'radio' || wt === 'radio') && choices.length > 0) {
      const idx = Number(parsed.choiceIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= choices.length) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'radio',
        choiceIndex: idx,
        steps
      };
    }

    if (parsed.action === 'dropdown' || wt === 'dropdown') {
      const opts = Array.isArray(info?.dropdownOptions) ? info.dropdownOptions : [];
      let optIdx = Number(parsed.optionIndex);
      let optText = String(parsed.optionText || '').trim();
      if ((!Number.isInteger(optIdx) || optIdx < 0 || optIdx >= opts.length) && optText && opts.length > 0) {
        optIdx = opts.findIndex((o) => o.toLowerCase().includes(optText.toLowerCase()));
      }
      if (!optText && Number.isInteger(optIdx) && opts[optIdx]) optText = opts[optIdx];
      if (!optText && optIdx < 0) return null;
      return {
        ok: true,
        fromGemini: true,
        geminiModel: modelId,
        action: 'dropdown',
        optionIndex: optIdx >= 0 ? optIdx : 0,
        optionText: optText,
        steps
      };
    }

    // Expression or Numeric input
    let latex = String(parsed.latex || parsed.plainNumeric || '').trim();
    let plain = String(parsed.plainNumeric || parsed.latex || '').trim();
    if (!latex) return null;

    // Strip accidental $ delimiters or trailing + C when + C is outside
    latex = latex.replace(/^\$+|\$+$/g, '').trim();
    plain = plain.replace(/^\$+|\$+$/g, '').replace(/,/g, '.').trim();
    if (info?.hasPlusCOutside !== false) {
      latex = latex.replace(/\+\s*C\s*$/i, '').trim();
      plain = plain.replace(/\+\s*C\s*$/i, '').trim();
    }
    if (wt === 'numeric') {
      plain = plain.replace(/\\d?frac\{(-?\d+)\}\{(\d+)\}/g, '$1/$2');
      latex = plain;
    }

    const ks = root.KAVSolver?.latexToKeystrokes ? root.KAVSolver.latexToKeystrokes(latex) : latex.split('');
    return {
      ok: true,
      fromGemini: true,
      geminiModel: modelId,
      action: 'input',
      latex,
      plainNumeric: plain,
      keystrokes: ks,
      steps
    };
  }

  /**
   * Solve a Khan Academy question using the user's Gemini API key & chosen model.
   * Accepts either (info, opts) OR a single unified object ({ info, apiKey, model, thinkingLevel, slug, imageData, imageBase64, imageMimeType }).
   */
  async function solveWithGemini(infoOrParams, optsArg) {
    let info = infoOrParams;
    let opts = optsArg || {};
    if (!optsArg && infoOrParams && typeof infoOrParams === 'object' && ('apiKey' in infoOrParams || 'info' in infoOrParams)) {
      info = infoOrParams.info || {};
      opts = infoOrParams;
    }
    const {
      apiKey,
      model = 'gemini-3.5-flash-lite',
      thinkingLevel = 'low',
      slug = '',
      imageData = null,
      imageBase64 = null,
      imageMimeType = 'image/png'
    } = opts;

    const key = String(apiKey || '').trim();
    if (!key) return { ok: false, error: 'Chưa cấu hình Gemini API Key' };

    const modelId = normalizeModelId(model);
    const prompt = buildMathPrompt(info, slug);
    const parts = [{ text: prompt }];
    const imgB64 = imageData?.base64 || imageBase64;
    const imgMime = imageData?.mimeType || imageMimeType || 'image/png';
    if (imgB64) {
      parts.push({
        inlineData: {
          mimeType: imgMime,
          data: imgB64
        }
      });
    }

    const buildBody = (withThinking) => {
      const genConfig = {
        responseMimeType: 'application/json',
        temperature: 0.1
      };
      if (withThinking && supportsThinkingLevel(modelId) && THINKING_LEVELS.includes(thinkingLevel)) {
        genConfig.thinkingConfig = { thinkingLevel };
      }
      return {
        contents: [{ role: 'user', parts }],
        generationConfig: genConfig
      };
    };

    const url = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
    let res = await transportRequest({ method: 'POST', url, body: buildBody(true) });

    // Auto-retry cleanly without thinkingConfig if a model variant rejects it
    if (!res.ok && res.status === 400 && supportsThinkingLevel(modelId)) {
      res = await transportRequest({ method: 'POST', url, body: buildBody(false) });
    }

    if (!res.ok) {
      return { ok: false, error: res.error || `Gemini API lỗi (HTTP ${res.status || '?'})` };
    }

    const parsed = extractJsonFromGeminiResponse(res.data);
    const plan = convertParsedToPlan(parsed, info, modelId);
    if (!plan) {
      return { ok: false, error: 'Gemini trả về định dạng không khớp widget' };
    }
    return plan;
  }

  /**
   * Tests the user's Gemini API key and returns available generateContent models.
   */
  async function testConnectionAndListModels(apiKey, preferredModel = 'gemini-3.5-flash-lite') {
    const key = String(apiKey || '').trim();
    if (!key) return { ok: false, error: 'Vui lòng nhập Gemini API Key trước!' };

    const listUrl = `${GEMINI_API_BASE}/models?key=${encodeURIComponent(key)}&pageSize=100`;
    const listRes = await transportRequest({ method: 'GET', url: listUrl, timeoutMs: 12000 });
    if (!listRes.ok) {
      return { ok: false, error: listRes.error || `API Key không hợp lệ (HTTP ${listRes.status || '?'})` };
    }

    const remoteModels = (listRes.data?.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => ({
        id: String(m.name || '').replace(/^models\//, ''),
        label: m.displayName || String(m.name || '').replace(/^models\//, '')
      }))
      .filter((m) => /gemini/i.test(m.id));

    // Quick tiny ping on preferredModel to confirm quota & access
    const modelId = normalizeModelId(preferredModel);
    const pingUrl = `${GEMINI_API_BASE}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
    const pingRes = await transportRequest({
      method: 'POST',
      url: pingUrl,
      timeoutMs: 15000,
      body: {
        contents: [{ role: 'user', parts: [{ text: '2+2=? Reply only 4.' }] }],
        generationConfig: { maxOutputTokens: 16 }
      }
    });

    return {
      ok: pingRes.ok,
      modelTested: modelId,
      models: remoteModels,
      error: pingRes.ok ? null : (pingRes.error || `Model ${modelId} không phản hồi (HTTP ${pingRes.status})`)
    };
  }

  const KAVGeminiSolver = {
    ALLOWED_MODELS,
    THINKING_LEVELS,
    normalizeModelId,
    buildMathPrompt,
    extractJsonFromGeminiResponse,
    convertParsedToPlan,
    solveWithGemini,
    testConnectionAndListModels
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVGeminiSolver;
  }
  root.KAVGeminiSolver = KAVGeminiSolver;
})(typeof globalThis !== 'undefined' ? globalThis : window);


/**
 * KAV Pro v7.3 — Firestore-Linked Strict 1-Key-1-Device License Guard
 * Connects directly to DkTEST Firestore API (https://dk-test-v3.vercel.app/api/kav-keys/*)
 * Enforces 100% 1-Key = 1-Device across PC Extension, Userscript, and Native Android APK.
 */
(function (root) {
  'use strict';

  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const STATIC_KEY_PEPPER = 'KAV_STATIC_2026_DKTEST_1KEY_1DEV_V74_9F3A';
  const STORAGE_LICENSE_KEY = 'kavPro_firestoreLicense_v73';
  const STORAGE_DEVICE_ID_KEY = 'kavPro_deviceId_v73';
  const STORAGE_API_BASE_KEY = 'kavPro_dktestApiBase_v73';
  const DEFAULT_DKTEST_ORIGIN = 'https://dk-test-v3.vercel.app';
  const BUY_KEY_PATH = '/student/kav-keys';

  function kavMixHash64Hex(inputStr) {
    let h1 = 0x811c9dc5;
    let h2 = 0xcbf29ce4;
    for (let i = 0; i < inputStr.length; i++) {
      const c = inputStr.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + ((i * 0x9e3779b9) | 0);
      h2 = Math.imul(h2, 0x85ebca6b);
      h1 ^= h2 >>> 13;
      h2 ^= h1 >>> 15;
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b);
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35);
    h1 ^= h2 >>> 16;
    h2 ^= h1 >>> 16;
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function hexToBase32Pairs(hex) {
    let v1 = parseInt(hex.slice(0, 8), 16) >>> 0;
    let v2 = parseInt(hex.slice(8, 16), 16) >>> 0;
    let s1 = '';
    let s2 = '';
    for (let i = 0; i < 4; i++) {
      s1 += ALPHABET[v1 & 31];
      v1 >>>= 5;
      s2 += ALPHABET[v2 & 31];
      v2 >>>= 5;
    }
    return s1 + '-' + s2;
  }

  function hexToDeviceCode(hex) {
    return 'KAVD-' + hexToBase32Pairs(hex);
  }

  function computeStaticDeviceMac(p1, p2, normalizedDeviceId) {
    const sig1 = kavMixHash64Hex(STATIC_KEY_PEPPER + '|KAVS|' + p1 + '-' + p2 + '|' + normalizedDeviceId);
    const sig2 = kavMixHash64Hex(sig1 + '|' + normalizedDeviceId + '|' + p2 + p1 + '|' + STATIC_KEY_PEPPER);
    return hexToBase32Pairs(sig2);
  }

  function isStaticDeviceKeyFormat(key) {
    return /^KAVS-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(
      key
    );
  }

  function verifyStaticDeviceKey(rawKey, rawDeviceId) {
    const key = normalizeKeyCode(rawKey);
    const dev = String(rawDeviceId || '').trim().toUpperCase();
    if (!isStaticDeviceKeyFormat(key) || !/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)) return false;
    const parts = key.split('-');
    return parts[3] + '-' + parts[4] === computeStaticDeviceMac(parts[1], parts[2], dev);
  }

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) {
      return '';
    }
  }

  function writeCookie(name, val) {
    try {
      document.cookie = name + '=' + encodeURIComponent(val) + '; path=/; max-age=315360000; SameSite=Lax';
    } catch (_) {}
  }

  function getHardwareFingerprintSeed() {
    const parts = [];
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hw = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hw && hw.length >= 6) return 'ANDROID_HW|' + hw;
      }
    } catch (_) {}

    try {
      parts.push(navigator.platform || '');
      parts.push(String(navigator.hardwareConcurrency || ''));
      parts.push(String(navigator.maxTouchPoints || ''));
      const sw = (root.screen && root.screen.width) || 0;
      const sh = (root.screen && root.screen.height) || 0;
      parts.push(Math.min(sw, sh) + 'x' + Math.max(sw, sh) + '@' + (root.devicePixelRatio || 1));
      parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        const canvas = document.createElement('canvas');
        const gl = canvas && typeof canvas.getContext === 'function'
          ? (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
          : null;
        if (gl) {
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          if (dbg) {
            parts.push(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '');
            parts.push(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          }
        }
      }
    } catch (_) {}
    return parts.join('|');
  }

  function computeCurrentHwDigest() {
    return kavMixHash64Hex('KAV_HW_DIGEST_v73|' + getHardwareFingerprintSeed());
  }

  function detectAppKind() {
    try {
      if (root.KAVNativeAndroid) return 'android_apk';
      if (typeof chrome !== 'undefined' && chrome?.runtime?.id) return 'chrome_extension';
      if (typeof GM_xmlhttpRequest === 'function') return 'userscript';
    } catch (_) {}
    return 'web';
  }

  function getApiBase() {
    try {
      const override = root.__KAV_DKTEST_API_BASE__ || localStorage.getItem(STORAGE_API_BASE_KEY) || '';
      if (override && /^https?:\/\//i.test(override)) return override.replace(/\/+$/, '');
    } catch (_) {}
    return DEFAULT_DKTEST_ORIGIN;
  }

  function getBuyKeyUrl(deviceIdOpt) {
    const base = getApiBase() + BUY_KEY_PATH;
    const dev = String(deviceIdOpt || cachedDeviceId || '').trim();
    return dev && /^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(dev)
      ? base + '?deviceId=' + encodeURIComponent(dev)
      : base;
  }

  let cachedDeviceId = '';

  async function getOrCreateDeviceId() {
    if (cachedDeviceId) return cachedDeviceId;

    // 1. Native Android APK Hardware ID (Settings.Secure.ANDROID_ID -> 100% persistent per phone!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hwId = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hwId && hwId.length >= 6) {
          cachedDeviceId = hexToDeviceCode(kavMixHash64Hex('ANDROID_HW_v73|' + hwId));
          try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
          return cachedDeviceId;
        }
      }
    } catch (_) {}

    // 2. Check chrome.storage.local -> localStorage -> cookie
    let existing = '';
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        existing = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_DEVICE_ID_KEY], (r) => res(r?.[STORAGE_DEVICE_ID_KEY] || ''));
        });
      }
    } catch (_) {}

    if (!existing) {
      try { existing = localStorage.getItem(STORAGE_DEVICE_ID_KEY) || ''; } catch (_) {}
    }
    if (!existing) {
      existing = readCookie(STORAGE_DEVICE_ID_KEY);
    }

    if (/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) {
      cachedDeviceId = existing;
    } else {
      const randSalt = Math.random().toString(36).slice(2) + '-' + Date.now();
      const fpHex = kavMixHash64Hex(getHardwareFingerprintSeed() + '|' + randSalt);
      cachedDeviceId = hexToDeviceCode(fpHex);
    }

    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_DEVICE_ID_KEY]: cachedDeviceId });
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
    writeCookie(STORAGE_DEVICE_ID_KEY, cachedDeviceId);

    return cachedDeviceId;
  }

  function normalizeKeyCode(rawInput) {
    const cleaned = String(rawInput || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    // Static zero-read offline device-bound key: KAVS-XXXX-XXXX-XXXX-XXXX
    const staticMatch = cleaned.match(/^(KAVS-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/);
    if (staticMatch) return staticMatch[1];
    const alnum = cleaned.replace(/-/g, '');
    if (/^KAVS[A-Z0-9]{16}$/.test(alnum)) {
      return (
        alnum.slice(0, 4) +
        '-' +
        alnum.slice(4, 8) +
        '-' +
        alnum.slice(8, 12) +
        '-' +
        alnum.slice(12, 16) +
        '-' +
        alnum.slice(16, 20)
      );
    }
    // Standard 1-read online key: KAVP-XXXX-XXXX-XXXX
    const prefixed = cleaned.match(/^(KAV[PV]-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})(?:-[A-Z0-9]{6})?$/);
    if (prefixed) return prefixed[1];
    if (/^KAV[PV][A-Z0-9]{12}$/.test(alnum)) {
      return alnum.slice(0, 4) + '-' + alnum.slice(4, 8) + '-' + alnum.slice(8, 12) + '-' + alnum.slice(12, 16);
    }
    return cleaned;
  }

  function isValidKeyFormat(key) {
    if (isStaticDeviceKeyFormat(key)) return true;
    return /^KAV[PV]-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(
      key
    );
  }

  async function postDkTestJson(path, payload) {
    const url = getApiBase() + path;
    const bodyStr = JSON.stringify(payload || {});

    // 1. Chrome Extension background proxy (zero CSP/CORS blocks on Khan Academy!)
    try {
      if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage && chrome?.runtime?.id) {
        const bgRes = await new Promise((resolve) => {
          chrome.runtime.sendMessage(
            { type: 'KAV_DKTEST_FETCH', url, method: 'POST', body: bodyStr },
            (resp) => {
              if (chrome.runtime.lastError) return resolve(null);
              resolve(resp || null);
            }
          );
        });
        if (bgRes && typeof bgRes.status === 'number') {
          return bgRes;
        }
      }
    } catch (_) {}

    // 2. Native Android APK Java HttpURLConnection bridge (100% bypasses WebView CSP/CORS!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.nativePostJson === 'function') {
        const rawResp = root.KAVNativeAndroid.nativePostJson(url, bodyStr);
        if (rawResp && typeof rawResp === 'string') {
          const parsed = JSON.parse(rawResp);
          if (parsed && typeof parsed.status === 'number') {
            return parsed;
          }
        }
      }
    } catch (_) {}

    // 3. Userscript GM_xmlhttpRequest (bypasses site CSP in Tampermonkey/Violentmonkey/Safari)
    if (typeof GM_xmlhttpRequest === 'function') {
      return await new Promise((resolve) => {
        try {
          GM_xmlhttpRequest({
            method: 'POST',
            url,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            data: bodyStr,
            timeout: 15000,
            onload: (r) => {
              let data = null;
              try { data = JSON.parse(r.responseText || '{}'); } catch (_) {}
              resolve({ ok: r.status >= 200 && r.status < 300, status: r.status, data });
            },
            onerror: () => resolve({ ok: false, status: 0, networkError: true, data: null }),
            ontimeout: () => resolve({ ok: false, status: 0, networkError: true, data: null })
          });
        } catch (_) {
          resolve({ ok: false, status: 0, networkError: true, data: null });
        }
      });
    }

    // 3. Direct fetch (Android APK WebView, Popup, Tests)
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: bodyStr,
        cache: 'no-store'
      });
      const data = await resp.json().catch(() => null);
      return { ok: resp.ok, status: resp.status, data };
    } catch (_) {
      return { ok: false, status: 0, networkError: true, data: null };
    }
  }

  async function saveLicenseRecord(rec) {
    const raw = JSON.stringify(rec);
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_LICENSE_KEY]: rec }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_LICENSE_KEY, raw); } catch (_) {}
    writeCookie(STORAGE_LICENSE_KEY, raw);
  }

  async function clearSavedLicense() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.remove([STORAGE_LICENSE_KEY], r));
      }
    } catch (_) {}
    try { localStorage.removeItem(STORAGE_LICENSE_KEY); } catch (_) {}
    try { document.cookie = STORAGE_LICENSE_KEY + '=; path=/; max-age=0; SameSite=Lax'; } catch (_) {}
  }

  async function loadRawLicenseRecord() {
    let rec = null;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        rec = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_LICENSE_KEY], (r) => res(r?.[STORAGE_LICENSE_KEY] || null));
        });
      }
    } catch (_) {}
    if (!rec) {
      try {
        const s = localStorage.getItem(STORAGE_LICENSE_KEY) || readCookie(STORAGE_LICENSE_KEY);
        if (s) rec = JSON.parse(s);
      } catch (_) {}
    }
    return rec;
  }

  function maskKey(k) {
    const s = String(k || '');
    return s.length >= 19 ? s.slice(0, 9) + '-****-' + s.slice(-4) : s;
  }

  /**
   * Activates a key:
   *  - KAVS-XXXX-XXXX-XXXX-XXXX: 100% STATIC OFFLINE VERIFICATION (0 Firestore reads, 0 network calls!)
   *    Mathematically bound to exact Device ID (KAVD-XXXX-XXXX).
   *  - KAVP-XXXX-XXXX-XXXX: Strictly ONE Firestore read + bind on first activation, then saved permanently
   *    on device storage (0 repeat reads on future page loads!).
   */
  async function activateWithKey(rawInputKey) {
    const deviceId = await getOrCreateDeviceId();
    const key = normalizeKeyCode(rawInputKey);
    if (!isValidKeyFormat(key)) {
      return {
        ok: false,
        deviceId,
        reason: '❌ Định dạng Key không đúng! Nhập Key Tĩnh (KAVS-...) hoặc Key Linh hoạt (KAVP-...) mua tại DkTEST (15.000đ).'
      };
    }

    // FAST PATH 1: Static Offline Device-Bound Key (0 Firestore Reads EVER!)
    if (isStaticDeviceKeyFormat(key)) {
      if (!verifyStaticDeviceKey(key, deviceId)) {
        return {
          ok: false,
          deviceId,
          code: 'device_mismatch',
          reason:
            '❌ Key Tĩnh ' +
            maskKey(key) +
            ' không khớp với Mã thiết bị ' +
            deviceId +
            '! Mỗi thiết bị cần đúng Key sinh cho mã máy của mình.'
        };
      }
      const now = Date.now();
      const record = {
        key,
        keyMode: 'static_device',
        maskedKey: maskKey(key),
        deviceId,
        hwDigest: computeCurrentHwDigest(),
        leaseToken: 'STATIC_' + kavMixHash64Hex(key + '|' + deviceId),
        ownerName: 'Key Tĩnh 0-Read (DkTEST)',
        boundAt: new Date(now).toISOString(),
        activatedAt: now,
        lastVerifiedAt: now
      };
      await saveLicenseRecord(record);
      return {
        ok: true,
        activated: true,
        keyMode: 'static_device',
        key,
        maskedKey: record.maskedKey,
        deviceId,
        ownerName: record.ownerName,
        boundAt: record.boundAt
      };
    }

    // PATH 2: Standard Online Key (KAVP) — calls Firestore ONCE at activation and stores locally forever!
    const res = await postDkTestJson('/api/kav-keys/activate', {
      key,
      deviceId,
      deviceInfo: {
        platform: (typeof navigator !== 'undefined' && navigator.platform) || 'unknown',
        ua: (typeof navigator !== 'undefined' && String(navigator.userAgent || '').slice(0, 180)) || '',
        appKind: detectAppKind()
      }
    });

    if (res.networkError || res.status === 0) {
      return {
        ok: false,
        deviceId,
        reason: '❌ Không kết nối được tới máy chủ DkTEST. Vui lòng kiểm tra mạng Internet (hoặc dùng Key Tĩnh KAVS kích hoạt 0-Read)!'
      };
    }

    if (!res.ok || !res.data || res.data.ok !== true) {
      const msg =
        res.data?.reason ||
        res.data?.message ||
        '❌ Key không hợp lệ hoặc đã được kích hoạt trên thiết bị khác!';
      return { ok: false, deviceId, code: res.data?.error || 'activation_failed', reason: msg };
    }

    const now = Date.now();
    const record = {
      key,
      keyMode: 'online_once',
      maskedKey: maskKey(key),
      deviceId,
      hwDigest: computeCurrentHwDigest(),
      leaseToken: String(res.data.leaseToken || ''),
      ownerName: String(res.data.ownerName || 'Thành viên DkTEST'),
      boundAt: String(res.data.boundAt || new Date().toISOString()),
      activatedAt: now,
      lastVerifiedAt: now
    };
    await saveLicenseRecord(record);

    return {
      ok: true,
      activated: true,
      keyMode: 'online_once',
      key,
      maskedKey: record.maskedKey,
      deviceId,
      ownerName: record.ownerName,
      boundAt: record.boundAt
    };
  }

  /**
   * Verifies current device's saved license 100% LOCALLY by default (ZERO Firestore read spam!).
   * - KAVS keys: re-verifies cryptographic static MAC + hwDigest locally (0 network calls ever!).
   * - KAVP keys: verifies saved deviceId + hwDigest + leaseToken locally (0 Firestore reads on startup/running;
   *   only queries server when explicitly requested via `forceOnline: true`, e.g., manual button click).
   */
  async function checkSavedLicense({ forceOnline = false } = {}) {
    const deviceId = await getOrCreateDeviceId();
    const rec = await loadRawLicenseRecord();
    if (!rec || !rec.key || !rec.leaseToken) {
      return { ok: false, activated: false, deviceId };
    }

    if (rec.deviceId !== deviceId) {
      await clearSavedLicense();
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: '❌ Phát hiện dữ liệu Key từ thiết bị khác (' + rec.deviceId + '). Mỗi thiết bị cần 1 Key riêng!'
      };
    }

    const curHw = computeCurrentHwDigest();
    if (rec.hwDigest && rec.hwDigest !== curHw) {
      await clearSavedLicense();
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: '❌ Phát hiện thay đổi phần cứng / sao chép dữ liệu sang máy khác! Vui lòng kích hoạt lại Key.'
      };
    }

    // Static Key: mathematically verify locally (ZERO Firestore reads even when forceOnline is true!)
    if (isStaticDeviceKeyFormat(rec.key)) {
      if (!verifyStaticDeviceKey(rec.key, deviceId)) {
        await clearSavedLicense();
        return {
          ok: false,
          activated: false,
          deviceId,
          reason: '❌ Key Tĩnh không khớp với thiết bị hiện tại!'
        };
      }
      return {
        ok: true,
        activated: true,
        keyMode: 'static_device',
        deviceId,
        key: rec.key,
        maskedKey: rec.maskedKey || maskKey(rec.key),
        ownerName: rec.ownerName || 'Key Tĩnh 0-Read (DkTEST)',
        boundAt: rec.boundAt || ''
      };
    }

    // Online 1-Read Key: ONLY hit Firestore if caller explicitly passed forceOnline: true!
    // Never auto-polls or spams Firestore reads on page reload / background loop!
    if (forceOnline) {
      const res = await postDkTestJson('/api/kav-keys/verify', {
        key: rec.key,
        deviceId
      });

      if (!res.networkError && res.status > 0) {
        if (!res.ok || !res.data || res.data.ok !== true) {
          await clearSavedLicense();
          return {
            ok: false,
            activated: false,
            deviceId,
            code: res.data?.error || 'verify_failed',
            reason:
              res.data?.reason ||
              res.data?.message ||
              '❌ Key đã bị thu hồi hoặc gắn cho thiết bị khác trên Firestore DkTEST!'
          };
        }
        rec.lastVerifiedAt = Date.now();
        if (res.data.leaseToken) rec.leaseToken = String(res.data.leaseToken);
        if (res.data.ownerName) rec.ownerName = String(res.data.ownerName);
        await saveLicenseRecord(rec);
      }
    }

    return {
      ok: true,
      activated: true,
      keyMode: rec.keyMode || 'online_once',
      deviceId,
      key: rec.key,
      maskedKey: rec.maskedKey || maskKey(rec.key),
      ownerName: rec.ownerName || 'Thành viên DkTEST',
      boundAt: rec.boundAt || ''
    };
  }

  const KAVLicenseGuard = {
    getOrCreateDeviceId,
    activateWithKey,
    checkSavedLicense,
    clearSavedLicense,
    normalizeKeyCode,
    isValidKeyFormat,
    isStaticDeviceKeyFormat,
    verifyStaticDeviceKey,
    computeStaticDeviceMac,
    getApiBase,
    getBuyKeyUrl,
    STORAGE_LICENSE_KEY,
    STORAGE_DEVICE_ID_KEY
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVLicenseGuard;
  }
  root.KAVLicenseGuard = KAVLicenseGuard;
})(typeof globalThis !== 'undefined' ? globalThis : window);


/**
 * KAV Auto Study v6.0 - MAIN World Bridge (src/page_bridge.js)
 * Runs at document_start in page MAIN world to:
 *  1. Passively capture read-only Perseus itemDataAnswerless / itemData from Khan Academy GraphQL responses.
 *  2. Decode MathJax v3 CHTML (including nested <mjx-mfrac> -> <mjx-dbox> -> <mjx-den>), KaTeX & React Fiber.
 *  3. Enter expressions into MathQuill (.mq-editable-field) / Perseus React state & extract clean hint conclusions.
 */
(function () {
  'use strict';

  if (window.__KAV_PAGE_BRIDGE_LOADED__) return;
  window.__KAV_PAGE_BRIDGE_LOADED__ = true;

  const MIN_HASH_SEED_CHARS = 15;

  // =========================================================================
  // 0. Passive Read-Only Perseus GraphQL Capture (document_start)
  // =========================================================================
  const capturedPerseusById = new Map();
  const capturedPerseusList = [];
  const MAX_CAPTURED_ITEMS = 250;

  function registerCapturedPerseusItem(itemId, containerObj) {
    if (!containerObj || typeof containerObj !== 'object') return;
    const q = containerObj.question;
    if (!q || typeof q.content !== 'string' || !q.content.trim()) return;

    const cleanId = typeof itemId === 'string' && itemId.trim() ? itemId.trim() : '';
    const entry = {
      itemId: cleanId,
      question: q,
      hints: Array.isArray(containerObj.hints) ? containerObj.hints : [],
      capturedAt: Date.now()
    };

    if (cleanId) {
      capturedPerseusById.set(cleanId, entry);
    }

    const existingIdx = capturedPerseusList.findIndex(
      (x) => (cleanId && x.itemId === cleanId) || x.question.content === q.content
    );
    if (existingIdx !== -1) {
      capturedPerseusList.splice(existingIdx, 1);
    }
    capturedPerseusList.push(entry);
    if (capturedPerseusList.length > MAX_CAPTURED_ITEMS) {
      capturedPerseusList.shift();
    }
  }

  function tryParsePerseusJsonString(rawStr) {
    if (typeof rawStr !== 'string') return null;
    const trimmed = rawStr.trim();
    if (trimmed.length < 10 || trimmed[0] !== '{') return null;
    if (!trimmed.includes('"question"') && !trimmed.includes('"itemData')) return null;
    try {
      return JSON.parse(trimmed);
    } catch (_) {
      return null;
    }
  }

  function harvestPerseusItemsFromGraphQL(node, inheritedId = '', depth = 0, seen = new WeakSet()) {
    if (!node || depth > 14) return;

    if (typeof node === 'string') {
      const parsed = tryParsePerseusJsonString(node);
      if (parsed) harvestPerseusItemsFromGraphQL(parsed, inheritedId, depth + 1, seen);
      return;
    }

    if (typeof node !== 'object') return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) {
        harvestPerseusItemsFromGraphQL(item, inheritedId, depth + 1, seen);
      }
      return;
    }

    const localId =
      (typeof node.id === 'string' && node.id) ||
      (typeof node.itemId === 'string' && node.itemId) ||
      (typeof node.assessmentItem?.id === 'string' && node.assessmentItem.id) ||
      inheritedId;

    if (node.question && typeof node.question.content === 'string' && node.question.content.trim()) {
      registerCapturedPerseusItem(localId, node);
    }

    for (const field of ['itemDataAnswerless', 'itemData', 'data']) {
      const val = node[field];
      if (typeof val === 'string') {
        const parsed = tryParsePerseusJsonString(val);
        if (parsed) harvestPerseusItemsFromGraphQL(parsed, localId, depth + 1, seen);
      } else if (val && typeof val === 'object') {
        harvestPerseusItemsFromGraphQL(val, localId, depth + 1, seen);
      }
    }

    for (const key of Object.keys(node)) {
      if (key === 'itemDataAnswerless' || key === 'itemData' || key === 'data' || key === 'question') continue;
      const child = node[key];
      if (child && (typeof child === 'object' || typeof child === 'string')) {
        harvestPerseusItemsFromGraphQL(child, localId, depth + 1, seen);
      }
    }
  }

  // =========================================================================
  // 0b. Passive KAV Full Progress Tracker (Videos + Articles + Exercises + Mastery %)
  // =========================================================================
  const kavVideoProgressMap = new Map(); // slugOrId -> { completed, secondsWatched, lastSecondWatched, duration, points, updatedAt }
  const kavItemProgressMap = new Map(); // slug -> { slug, kind, completed, pct, status, label, masteryPoints, maxMasteryPoints, source, updatedAt }
  const kavIdToMetaMap = new Map(); // contentId or progressKey -> { slug, kind, title, url, chapter }
  const kavProgressKeyToSlug = new Map(); // progressKey (e.g. "ex0ab01753") -> { slug, kind, title }
  const kavArticleProgressMap = new Map(); // slug -> { pingCount, completed, updatedAt }
  const kavCourseCatalogMap = new Map(); // coursePath -> Array<{ chapter, kind, slug, title, url, contentId }>
  const capturedGqlTemplates = {}; // opName -> { url, headers, body }
  let kavCourseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
  let kavCurrentAccount = {
    key: '',
    kaid: '',
    username: '',
    nickname: '',
    label: '',
    isLoggedIn: false,
    updatedAt: 0
  };
  let pendingVideoMutations = 0;
  let lastSidebarToggleAttemptMs = 0;
  let origFetchRef = null;

  function resetInMemoryProgressForAccountSwitch(reasonLabel = '') {
    kavItemProgressMap.clear();
    kavVideoProgressMap.clear();
    kavArticleProgressMap.clear();
    kavCourseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
    for (const op of ['courseProgressQuery', 'unitProgressForSubject', 'SkillsToProficient_CourseProficiency']) {
      delete capturedGqlTemplates[op];
    }
    if (reasonLabel) {
      emitBridgeLog('GQL', `👤 Đã xóa cache tiến độ RAM khi chuyển tài khoản → ${reasonLabel}`);
    }
  }

  function buildAccountKey({ kaid = '', username = '', nickname = '', isLoggedIn = false } = {}) {
    const cleanKaid = String(kaid || '').trim();
    const cleanUser = String(username || '').trim();
    const cleanNick = String(nickname || '').trim();
    if (!isLoggedIn) {
      return cleanKaid ? `guest:${cleanKaid}` : 'guest';
    }
    if (cleanKaid) return cleanKaid;
    if (cleanUser) return `user:${cleanUser.toLowerCase()}`;
    if (cleanNick) return `name:${cleanNick.toLowerCase()}`;
    return 'logged_in';
  }

  function updateDetectedAccount(patch = {}) {
    const prevKey = kavCurrentAccount.key;
    const isLoggedIn = typeof patch.isLoggedIn === 'boolean' ? patch.isLoggedIn : kavCurrentAccount.isLoggedIn;
    const kaid = String(patch.kaid || '').trim() || (isLoggedIn === kavCurrentAccount.isLoggedIn ? kavCurrentAccount.kaid : '');
    const username = String(patch.username || '').trim() || (kaid && kaid === kavCurrentAccount.kaid ? kavCurrentAccount.username : '');
    const nickname = String(patch.nickname || '').trim() || (kaid && kaid === kavCurrentAccount.kaid ? kavCurrentAccount.nickname : '');

    // Don't overwrite a concrete kaid with an empty key during transient DOM states
    const nextKey = buildAccountKey({ kaid, username, nickname, isLoggedIn });
    if (!nextKey || (nextKey === 'logged_in' && prevKey && prevKey.startsWith('kaid_') && isLoggedIn)) {
      return kavCurrentAccount;
    }

    const label = !isLoggedIn
      ? 'Khách (Chưa đăng nhập)'
      : nickname || username || (kaid ? `Acc ${kaid.slice(-6)}` : 'Tài khoản KAV');

    const changed = Boolean(prevKey && nextKey !== prevKey);
    kavCurrentAccount = {
      key: nextKey,
      kaid,
      username,
      nickname,
      label,
      isLoggedIn,
      updatedAt: Date.now()
    };

    if (changed) {
      resetInMemoryProgressForAccountSwitch(`${label} (${nextKey})`);
      try {
        window.postMessage(
          { source: 'kav-account-changed', prevKey, account: { ...kavCurrentAccount } },
          '*'
        );
      } catch (_) {}
    }
    return kavCurrentAccount;
  }

  function detectCurrentAccountIdentity() {
    let isLoggedIn = detectKavLoggedIn();
    let kaid = '';
    let username = '';
    let nickname = '';

    // 1. Check window.KA profile globals
    try {
      const ka = window.KA;
      if (ka) {
        if (typeof ka.kaid === 'string' && ka.kaid) kaid = ka.kaid;
        const p = ka._userProfileData || ka.userProfileData || ka.user;
        if (p && typeof p === 'object') {
          if (typeof p.kaid === 'string' && p.kaid) kaid = p.kaid;
          if (typeof p.username === 'string' && p.username) username = p.username;
          if (typeof p.nickname === 'string' && p.nickname) nickname = p.nickname;
        }
      }
    } catch (_) {}

    // 2. Check Apollo Client in-memory cache (`User:kaid_...`, `ROOT_QUERY.user`)
    try {
      const apollo = window.__APOLLO_CLIENT__ || window.apolloClient;
      const rawCache = apollo?.cache
        ? (typeof apollo.cache.extract === 'function' ? apollo.cache.extract() : apollo.cache.data?.data)
        : null;
      if (rawCache && typeof rawCache === 'object') {
        const userKeys = Object.keys(rawCache).filter((k) => /^User:kaid_/i.test(k));
        for (const uk of userKeys) {
          const uObj = rawCache[uk];
          if (!uObj || typeof uObj !== 'object') continue;
          if (typeof uObj.kaid === 'string' && uObj.kaid) kaid = uObj.kaid;
          else if (!kaid) kaid = uk.replace(/^User:/i, '');
          if (typeof uObj.username === 'string' && uObj.username) username = uObj.username;
          if (typeof uObj.nickname === 'string' && uObj.nickname) nickname = uObj.nickname;
          if (uObj.isPhantom === true) isLoggedIn = false;
          else if (uObj.isPhantom === false || username || nickname) isLoggedIn = true;
        }
      }
    } catch (_) {}

    // 3. Check Navbar DOM for logged-in username/nickname vs #login-or-signup
    try {
      const loginEl = document.querySelector('#login-or-signup, nav a[href^="/login"], header a[href^="/login"]');
      if (loginEl && isVisible(loginEl)) {
        isLoggedIn = false;
      } else {
        const profBtn = document.querySelector(
          '[data-testid="header-profile-button"], [data-testid*="user-dropdown"], header a[href*="/profile/"], nav[aria-label="tiêu đề trang"] a[href*="/profile/"]'
        );
        if (profBtn && isVisible(profBtn)) {
          isLoggedIn = true;
          const pTxt = (profBtn.innerText || profBtn.textContent || '').replace(/\s+/g, ' ').trim();
          if (pTxt && pTxt.length <= 40 && !/đăng nhập|đăng ký|khám phá|tìm kiếm|quyên góp/i.test(pTxt)) {
            if (!nickname) nickname = pTxt;
          }
          const href = String(profBtn.getAttribute?.('href') || '');
          const um = href.match(/\/profile\/([^/?#]+)/);
          if (um && um[1] && um[1] !== 'me') {
            if (/^kaid_/i.test(um[1]) && !kaid) kaid = um[1];
            else if (!username) username = um[1];
          }
        }
      }
    } catch (_) {}

    return updateDetectedAccount({ kaid, username, nickname, isLoggedIn });
  }

  function emitBridgeLog(tag, msg) {
    try {
      window.postMessage({ source: 'kav-bridge-log', tag, msg: String(msg || ''), ts: Date.now() }, '*');
    } catch (_) {}
  }

  function getCurrentVideoSlug() {
    const m = String(location.pathname || '').match(/\/v\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  function getCurrentArticleSlug() {
    const m = String(location.pathname || '').match(/\/a\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  function getCurrentItemSlugAndKind() {
    const m = String(location.pathname || '').match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
    return m ? { kind: m[1], slug: m[2] } : { kind: 'overview', slug: '' };
  }

  function normalizeMasteryStatus(rawStatus, explicitPct = null, explicitCompleted = false) {
    const st = String(rawStatus || '').toUpperCase().trim();
    let status = 'UNSTARTED';
    let pct = 0;
    let label = 'Chưa bắt đầu';
    let completed = Boolean(explicitCompleted);

    if (
      st === 'UNFAMILIAR' ||
      st === 'UNSTARTED' ||
      st === 'NOT_STARTED' ||
      st.includes('UNFAMILIAR') ||
      st.includes('CHƯA BẮT ĐẦU') ||
      st.includes('CHƯA QUEN THUỘC')
    ) {
      status = 'UNSTARTED';
      pct = 0;
      label = 'Chưa bắt đầu';
      completed = false;
    } else if (st === 'MASTERED' || st.includes('MASTERED') || st.includes('THÀNH THẠO')) {
      status = 'MASTERED';
      pct = 100;
      label = 'Thành thạo';
      completed = true;
    } else if (st === 'PROFICIENT' || st.includes('PROFICIENT') || st.includes('ĐÃ LÀM ĐƯỢC') || st === 'COMPLETE' || st === 'COMPLETED' || st === 'DONE') {
      status = 'PROFICIENT';
      pct = 100;
      label = 'Đã hoàn thành';
      completed = true;
    } else if (st === 'FAMILIAR' || (st.includes('FAMILIAR') && !st.includes('UNFAMILIAR')) || st.includes('QUEN THUỘC')) {
      status = 'FAMILIAR';
      pct = 75;
      label = 'Quen thuộc';
    } else if (st === 'ATTEMPTED' || st.includes('ATTEMPTED') || st.includes('ĐÃ THỬ') || st === 'IN_PROGRESS' || st === 'STARTED') {
      status = 'ATTEMPTED';
      pct = 40;
      label = 'Đã thử';
    } else if (completed) {
      status = 'COMPLETE';
      pct = 100;
      label = 'Đã hoàn thành';
    }

    if (typeof explicitPct === 'number' && Number.isFinite(explicitPct) && explicitPct >= 0) {
      pct = Math.max(0, Math.min(100, Math.round(explicitPct)));
      if (pct >= 100) {
        completed = true;
        if (status === 'UNSTARTED' || status === 'ATTEMPTED') {
          status = 'MASTERED';
          label = 'Thành thạo';
        }
      }
    }
    return { status, pct, label, completed };
  }

  function upsertKavItemProgress(slugOrId, patch, { authoritative = false } = {}) {
    if (!slugOrId) return;
    let slug = String(slugOrId).trim();
    const meta = kavIdToMetaMap.get(slug) || kavProgressKeyToSlug.get(slug);
    if (meta && meta.slug) slug = meta.slug;

    const prev = kavItemProgressMap.get(slug) || {
      slug,
      kind: patch.kind || meta?.kind || '',
      completed: false,
      pct: 0,
      status: 'UNSTARTED',
      label: 'Chưa bắt đầu',
      masteryPoints: 0,
      maxMasteryPoints: 0,
      source: '',
      updatedAt: 0
    };

    const rawPct =
      typeof patch.pct === 'number' && Number.isFinite(patch.pct)
        ? Math.max(0, Math.min(100, Math.round(patch.pct)))
        : null;

    let nextPct;
    let nextCompleted;
    let nextStatus;
    let nextLabel;

    if (authoritative) {
      nextPct = rawPct !== null ? rawPct : (patch.completed ? 100 : 0);
      nextCompleted = Boolean(patch.completed || nextPct >= 100);
      nextStatus = patch.status || (nextCompleted ? 'COMPLETE' : 'UNSTARTED');
      nextLabel = patch.label || (nextCompleted ? 'Đã hoàn thành' : 'Chưa bắt đầu');
    } else {
      nextPct = rawPct !== null ? Math.max(prev.pct || 0, rawPct) : (prev.pct || 0);
      nextCompleted = Boolean(prev.completed || patch.completed || nextPct >= 100);
      const rank = { UNSTARTED: 0, ATTEMPTED: 1, FAMILIAR: 2, COMPLETE: 3, PROFICIENT: 4, MASTERED: 5 };
      nextStatus =
        (rank[patch.status] ?? 0) >= (rank[prev.status] ?? 0)
          ? patch.status || prev.status
          : prev.status;
      nextLabel =
        (rank[patch.status] ?? 0) >= (rank[prev.status] ?? 0) && patch.label
          ? patch.label
          : prev.label;
    }

    const rec = {
      slug,
      kind: patch.kind || prev.kind || meta?.kind || '',
      completed: nextCompleted,
      pct: nextCompleted ? Math.max(nextPct, 100) : nextPct,
      status: nextCompleted && nextStatus === 'UNSTARTED' ? 'COMPLETE' : nextStatus,
      label: nextCompleted && nextLabel === 'Chưa bắt đầu' ? 'Đã hoàn thành' : nextLabel,
      masteryPoints: authoritative ? (Number(patch.masteryPoints) || 0) : Math.max(prev.masteryPoints || 0, Number(patch.masteryPoints) || 0),
      maxMasteryPoints: authoritative ? (Number(patch.maxMasteryPoints) || 0) : Math.max(prev.maxMasteryPoints || 0, Number(patch.maxMasteryPoints) || 0),
      source: patch.source || prev.source,
      updatedAt: Date.now()
    };
    kavItemProgressMap.set(slug, rec);
  }

  function upsertKavVideoRecord(key, patch) {
    if (!key) return;
    const prev = kavVideoProgressMap.get(key) || {
      completed: false,
      secondsWatched: 0,
      lastSecondWatched: 0,
      duration: 0,
      points: 0,
      updatedAt: 0
    };
    const next = {
      completed: Boolean(prev.completed || patch.completed),
      secondsWatched: Math.max(prev.secondsWatched || 0, Number(patch.secondsWatched) || 0),
      lastSecondWatched: Math.max(prev.lastSecondWatched || 0, Number(patch.lastSecondWatched) || 0),
      duration: Math.max(prev.duration || 0, Number(patch.duration) || 0),
      points: Math.max(prev.points || 0, Number(patch.points) || 0),
      updatedAt: Date.now()
    };
    kavVideoProgressMap.set(key, next);
    const pct = next.completed ? 100 : (next.duration > 5 ? Math.min(99, Math.round((next.secondsWatched / (next.duration * 0.92)) * 100)) : 0);
    upsertKavItemProgress(key, {
      kind: 'v',
      completed: next.completed,
      pct,
      status: next.completed ? 'COMPLETE' : pct > 0 ? 'ATTEMPTED' : 'UNSTARTED',
      label: next.completed ? 'Đã xem 100%' : pct > 0 ? `Đang xem ${pct}%` : 'Chưa xem',
      source: 'graphql-video'
    });
  }

  function inspectOutgoingArticleGraphQLBody(rawBody, reqUrl) {
    const u = String(reqUrl || '');
    const str = typeof rawBody === 'string' ? rawBody : '';
    const isArtMut =
      /updateUserArticleProgress|ArticleProgress/i.test(u) ||
      str.includes('updateUserArticleProgress') ||
      (u.includes('bigbingo/mark_conversions') && u.includes('activity=READING'));
    if (!isArtMut) return false;
    const slug = getCurrentArticleSlug();
    if (slug) {
      const prev = kavArticleProgressMap.get(slug) || { pingCount: 0, completed: false, updatedAt: 0 };
      const isReadingConv = u.includes('activity=READING');
      const next = {
        pingCount: prev.pingCount + 1,
        completed: Boolean(prev.completed || isReadingConv || prev.pingCount >= 1),
        updatedAt: Date.now()
      };
      kavArticleProgressMap.set(slug, next);
      if (next.completed) {
        upsertKavItemProgress(slug, {
          kind: 'a',
          completed: true,
          pct: 100,
          status: 'COMPLETE',
          label: 'Đã đọc 100%',
          source: isReadingConv ? 'bigbingo-reading' : 'graphql-article'
        });
      }
      emitBridgeLog('GQL', `📖 ${isReadingConv ? 'bigbingo READING' : 'updateUserArticleProgress'} #${next.pingCount} (${slug})`);
    }
    return true;
  }

  function harvestCatalogAndProgressFromGraphQL(node, reqUrl = '', depth = 0, seen = new WeakSet(), ctxChapter = 0) {
    if (!node || typeof node !== 'object' || depth > 16) return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) harvestCatalogAndProgressFromGraphQL(item, reqUrl, depth + 1, seen, ctxChapter);
      return;
    }

    // 0. Detect KAV user identity (`kaid`, `username`, `nickname`) FIRST so account switches clear old RAM progress before writing new progress!
    if (
      (typeof node.kaid === 'string' && /^kaid_/i.test(node.kaid)) ||
      (node.__typename === 'User' && typeof node.id === 'string' && /^kaid_/i.test(node.id))
    ) {
      const detectedKaid = typeof node.kaid === 'string' && node.kaid ? node.kaid : node.id;
      const isLoggedIn =
        node.isPhantom === true
          ? false
          : node.isPhantom === false || Boolean(node.username || node.nickname)
            ? true
            : detectKavLoggedIn();
      updateDetectedAccount({
        kaid: detectedKaid,
        username: typeof node.username === 'string' ? node.username : '',
        nickname: typeof node.nickname === 'string' ? node.nickname : '',
        isLoggedIn
      });
    }

    // 1. Register id & progressKey <-> slug metadata from ContentRouteCourseData / Lesson / Exercise / Video / Article nodes
    const rawUrl = typeof node.urlWithinCurationNode === 'string'
      ? node.urlWithinCurationNode
      : typeof node.relativeUrl === 'string'
        ? node.relativeUrl
        : typeof node.kaUrl === 'string'
          ? node.kaUrl
          : typeof node.url === 'string'
            ? node.url
            : '';
    const urlKindSlug = rawUrl.match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
    const nodeId = typeof node.id === 'string' ? node.id : (typeof node.contentId === 'string' ? node.contentId : '');
    const nodeProgressKey = typeof node.progressKey === 'string' ? node.progressKey : '';
    const nodeSlug = (urlKindSlug && urlKindSlug[2]) || (typeof node.slug === 'string' ? node.slug : '');
    const nodeKind =
      (urlKindSlug && urlKindSlug[1]) ||
      (node.__typename === 'Video' ? 'v' : node.__typename === 'Article' ? 'a' : node.__typename === 'Exercise' ? 'e' : node.__typename === 'TopicQuiz' ? 'quiz' : node.__typename === 'TopicUnitTest' ? 'test' : '') ||
      (nodeProgressKey && /^ex/i.test(nodeProgressKey) ? 'e' : '');

    if (nodeSlug && nodeKind) {
      const metaEntry = {
        slug: nodeSlug,
        kind: nodeKind,
        title: node.translatedTitle || node.title || nodeSlug,
        url: rawUrl.startsWith('http') ? rawUrl : rawUrl ? `${location.origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}` : '',
        chapter: ctxChapter
      };
      if (nodeId) kavIdToMetaMap.set(nodeId, metaEntry);
      if (nodeProgressKey) {
        kavProgressKeyToSlug.set(nodeProgressKey, metaEntry);
        kavIdToMetaMap.set(nodeProgressKey, metaEntry);
      }
    }

    // 2a. Capture courseProgressQuery / SkillsToProficient_CourseProficiency `masteryMap`
    // Supports BOTH array `[{ progressKey, status }]` AND object map `{ ex0ab01753: 'mastered' | { status } }` — AUTHORITATIVE (includes 0% unfamiliar!)
    if (node.masteryMap && typeof node.masteryMap === 'object') {
      const entries = Array.isArray(node.masteryMap)
        ? node.masteryMap
            .filter((mm) => mm && typeof mm === 'object' && mm.progressKey)
            .map((mm) => [mm.progressKey, mm.status || 'UNSTARTED'])
        : Object.entries(node.masteryMap).map(([pk, val]) => [
            pk,
            typeof val === 'string' ? val : val?.status || val?.masteryStatus || 'UNSTARTED'
          ]);
      for (const [pk, rawSt] of entries) {
        if (!pk) continue;
        const norm = normalizeMasteryStatus(rawSt || 'UNSTARTED', null, false);
        const mapped = kavProgressKeyToSlug.get(pk) || kavIdToMetaMap.get(pk);
        const targetSlug = mapped?.slug || pk;
        upsertKavItemProgress(
          targetSlug,
          {
            kind: mapped?.kind || 'e',
            completed: norm.completed,
            pct: norm.pct,
            status: norm.status,
            label: norm.label,
            source: 'graphql-mastery-map'
          },
          { authoritative: true }
        );
      }
    }

    // 2b. Capture course / unit mastery summary (`currentMasteryV2`, `currentMastery`, `masteryPercentage`, `currentMasteryPoints`)
    if (node.currentMasteryV2 && typeof node.currentMasteryV2 === 'object') {
      const m2 = node.currentMasteryV2;
      const pts = Number(m2.pointsEarned || 0);
      const totalSkills = Number(m2.skillsTotal || 0);
      const maxPts = Number(m2.pointsAvailable || m2.pointsPossible || (totalSkills > 0 ? totalSkills * 100 : 0));
      if (maxPts > 0) {
        kavCourseMasteryInfo.pct = Math.max(0, Math.min(100, Math.round((pts / maxPts) * 100)));
        kavCourseMasteryInfo.points = pts;
        kavCourseMasteryInfo.maxPoints = maxPts;
        kavCourseMasteryInfo.updatedAt = Date.now();
      }
    }
    if (node.currentMastery && typeof node.currentMastery === 'object') {
      const cm = node.currentMastery;
      const pts = Number(cm.pointsEarned || 0);
      const maxPts = Number(cm.pointsAvailable || cm.pointsPossible || 0);
      const pct =
        typeof cm.percentage === 'number'
          ? Math.round(cm.percentage <= 1 ? cm.percentage * 100 : cm.percentage)
          : maxPts > 0
            ? Math.round((pts / maxPts) * 100)
            : null;
      const uk = String(node.curationNode?.id || node.unitId || node.id || '');
      const isUnit = Boolean(node.unitId || (node.__typename || '').toLowerCase().includes('unit'));
      if (pct !== null) {
        if (isUnit && uk) {
          kavCourseMasteryInfo.units[uk] = { pct, points: pts, maxPoints: maxPts };
          kavCourseMasteryInfo.updatedAt = Date.now();
        } else {
          kavCourseMasteryInfo.pct = pct;
          kavCourseMasteryInfo.points = pts;
          kavCourseMasteryInfo.maxPoints = maxPts;
          kavCourseMasteryInfo.updatedAt = Date.now();
        }
      }
    }
    if (
      typeof node.masteryPercentage === 'number' ||
      (typeof node.currentMasteryPoints === 'number' && typeof node.possibleMasteryPoints === 'number' && node.possibleMasteryPoints > 0)
    ) {
      const pts = Number(node.currentMasteryPoints ?? node.masteryPoints ?? 0);
      const maxPts = Number(node.possibleMasteryPoints ?? node.maxMasteryPoints ?? 0);
      const pct =
        typeof node.masteryPercentage === 'number'
          ? Math.round(node.masteryPercentage <= 1 ? node.masteryPercentage * 100 : node.masteryPercentage)
          : maxPts > 0
            ? Math.round((pts / maxPts) * 100)
            : null;
      const isUnit = Boolean(node.unitId || (node.__typename || '').toLowerCase().includes('unit'));
      if (isUnit && (node.unitId || node.id || node.slug)) {
        const uk = String(node.unitId || node.slug || node.id);
        kavCourseMasteryInfo.units[uk] = { pct, points: pts, maxPoints: maxPts };
        kavCourseMasteryInfo.updatedAt = Date.now();
      } else if (pct !== null && (maxPts >= 1000 || !kavCourseMasteryInfo.maxPoints || maxPts >= kavCourseMasteryInfo.maxPoints)) {
        kavCourseMasteryInfo.pct = pct;
        kavCourseMasteryInfo.points = pts;
        kavCourseMasteryInfo.maxPoints = maxPts;
        kavCourseMasteryInfo.updatedAt = Date.now();
      }
    }

    // 3. Harvest per-item progress (Exercises, Quizzes, Unit Tests, Articles, Videos!)
    const rawStatus =
      node.masteryStatus ||
      node.proficiency ||
      node.completionStatus ||
      node.progressStatus ||
      node.status ||
      '';
    const hasProgressFields =
      Boolean(rawStatus) ||
      node.completed === true ||
      node.isCompleted === true ||
      node.complete === true ||
      typeof node.bestScore === 'number' ||
      typeof node.percentComplete === 'number' ||
      typeof node.masteryPoints === 'number';

    if (hasProgressFields) {
      const targetKey = nodeSlug || nodeId || (node.content?.slug || node.content?.id || node.exerciseId || node.articleId || node.videoId || '');
      if (targetKey && !/^(?:course|unit|topic)_/i.test(targetKey)) {
        let explicitPct = null;
        if (typeof node.percentComplete === 'number') {
          explicitPct = node.percentComplete <= 1 ? node.percentComplete * 100 : node.percentComplete;
        } else if (typeof node.bestScore === 'number' && typeof node.numQuestions === 'number' && node.numQuestions > 0) {
          explicitPct = (node.bestScore / node.numQuestions) * 100;
        } else if (typeof node.bestScore === 'number' && node.bestScore <= 1 && node.bestScore > 0) {
          explicitPct = node.bestScore * 100;
        } else if (typeof node.masteryPoints === 'number' && typeof node.maxMasteryPoints === 'number' && node.maxMasteryPoints > 0) {
          explicitPct = (node.masteryPoints / node.maxMasteryPoints) * 100;
        }
        const norm = normalizeMasteryStatus(rawStatus, explicitPct, Boolean(node.completed || node.isCompleted || node.complete));
        const inferredKind =
          nodeKind ||
          (node.articleId || /article/i.test(reqUrl) || /article/i.test(node.__typename || '') ? 'a' : '') ||
          (node.videoId || /video/i.test(reqUrl) || /video/i.test(node.__typename || '') ? 'v' : '') ||
          (node.exerciseId || /exercise|practice|proficiency/i.test(node.__typename || '') ? 'e' : '');

        if (norm.completed || norm.pct > 0 || norm.status !== 'UNSTARTED') {
          upsertKavItemProgress(targetKey, {
            kind: inferredKind,
            completed: norm.completed,
            pct: norm.pct,
            status: norm.status,
            label: norm.label,
            masteryPoints: node.masteryPoints || 0,
            maxMasteryPoints: node.maxMasteryPoints || 0,
            source: 'graphql'
          });
        }
      }
    }

    // Special: direct updateUserArticleProgress response
    if (/updateUserArticleProgress/i.test(reqUrl) || node.updateUserArticleProgress) {
      const curArtSlug = getCurrentArticleSlug();
      if (curArtSlug) {
        const rec = kavArticleProgressMap.get(curArtSlug) || { pingCount: 0, completed: false, updatedAt: 0 };
        rec.pingCount = Math.max(1, rec.pingCount);
        if (rec.pingCount >= 2 || node.updateUserArticleProgress?.userArticleProgress?.completed) {
          rec.completed = true;
          upsertKavItemProgress(curArtSlug, {
            kind: 'a',
            completed: true,
            pct: 100,
            status: 'COMPLETE',
            label: 'Đã đọc 100%',
            source: 'graphql-article'
          });
        }
        rec.updatedAt = Date.now();
        kavArticleProgressMap.set(curArtSlug, rec);
      }
    }

    // Track unit index when walking `units` array in ContentRouteCourseData
    if (Array.isArray(node.units)) {
      node.units.forEach((u, idx) => {
        harvestCatalogAndProgressFromGraphQL(u, reqUrl, depth + 1, seen, idx + 1);
      });
    }

    for (const k of Object.keys(node)) {
      if (k === 'units') continue;
      const child = node[k];
      if (child && typeof child === 'object') {
        harvestCatalogAndProgressFromGraphQL(child, reqUrl, depth + 1, seen, ctxChapter);
      }
    }
  }

  function captureReadOnlyGqlTemplate(reqUrl, reqInit) {
    try {
      const u = String(reqUrl || '');
      const opMatch = u.match(/\/api\/internal\/graphql\/([A-Za-z0-9_]+)/);
      if (!opMatch) return;
      const opName = opMatch[1];
      if (
        ['courseProgressQuery', 'unitProgressForSubject', 'SkillsToProficient_CourseProficiency', 'ContentRouteCourseData'].includes(opName)
      ) {
        capturedGqlTemplates[opName] = {
          url: u,
          method: (reqInit?.method || 'GET').toUpperCase(),
          body: typeof reqInit?.body === 'string' ? reqInit.body : null,
          headers: reqInit?.headers && typeof reqInit.headers === 'object' ? { ...reqInit.headers } : null,
          capturedAt: Date.now()
        };
      }
    } catch (_) {}
  }

  function inspectOutgoingVideoGraphQLBody(rawBody, reqUrl) {
    if (!rawBody) return false;
    const str = typeof rawBody === 'string' ? rawBody : '';
    if (!str) return false;
    const isVideoMut =
      (reqUrl && /VideoProgress|LogVideo/i.test(reqUrl)) ||
      str.includes('updateUserVideoProgress') ||
      str.includes('secondsWatched') ||
      str.includes('lastSecondWatched');
    if (!isVideoMut) return false;

    try {
      const parsed = JSON.parse(str);
      const vars = parsed?.variables?.input || parsed?.variables || {};
      const sec = Number(vars.secondsWatched ?? vars.seconds_watched ?? 0);
      const lastSec = Number(vars.lastSecondWatched ?? vars.last_second_watched ?? 0);
      const dur = Number(vars.durationSeconds ?? vars.duration_seconds ?? 0);
      const cid = String(vars.contentId || vars.videoId || '');
      const slug = getCurrentVideoSlug();
      const nearEnd = dur > 5 && sec >= dur * 0.9 && lastSec >= dur * 0.9;
      if (slug) upsertKavVideoRecord(slug, { secondsWatched: sec, lastSecondWatched: lastSec, duration: dur, completed: nearEnd });
      if (cid) upsertKavVideoRecord(cid, { secondsWatched: sec, lastSecondWatched: lastSec, duration: dur, completed: nearEnd });
      emitBridgeLog('GQL', `↗ updateUserVideoProgress: watched=${Math.round(sec)}s, last=${Math.round(lastSec)}s/${Math.round(dur)}s`);
    } catch (_) {}
    return true;
  }

  function harvestKavVideoProgressFromGraphQL(node, reqUrl = '', depth = 0, seen = new WeakSet()) {
    if (!node || typeof node !== 'object' || depth > 14) return;
    if (seen.has(node)) return;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) harvestKavVideoProgressFromGraphQL(item, reqUrl, depth + 1, seen);
      return;
    }

    const statusStr = String(node.completionStatus || node.status || node.progressStatus || '').toUpperCase();
    const explicitComplete =
      node.completed === true ||
      node.isCompleted === true ||
      node.complete === true ||
      statusStr === 'COMPLETE' ||
      statusStr === 'COMPLETED' ||
      (typeof node.pointsEarned === 'number' && node.pointsEarned >= 700) ||
      (typeof node.points === 'number' && node.points >= 700);

    const secWatched = Number(node.secondsWatched ?? node.seconds_watched ?? 0);
    const lastSec = Number(node.lastSecondWatched ?? node.last_second_watched ?? 0);
    const dur = Number(node.durationSeconds ?? node.duration ?? 0);
    const pts = Number(node.pointsEarned ?? node.points ?? 0);

    const hasVideoSignals =
      explicitComplete ||
      secWatched > 0 ||
      pts > 0 ||
      node.__typename?.toLowerCase?.().includes('video');

    if (hasVideoSignals) {
      let itemSlug = '';
      if (typeof node.slug === 'string') itemSlug = node.slug;
      else if (typeof node.kaUrl === 'string' || typeof node.url === 'string') {
        const um = String(node.kaUrl || node.url).match(/\/v\/([^/?#]+)/);
        if (um) itemSlug = um[1];
      } else if (typeof node.content?.slug === 'string') {
        itemSlug = node.content.slug;
      }

      const itemId = String(node.contentId || node.videoId || node.id || node.content?.id || '');
      const isDirectVideoMutation =
        /updateUserVideoProgress|VideoProgress/i.test(reqUrl) ||
        Boolean(node.updateUserVideoProgress) ||
        node.__typename?.toLowerCase?.().includes('videoprogress');

      const curSlug = getCurrentVideoSlug();
      const targetSlug = itemSlug || (isDirectVideoMutation ? curSlug : '');

      if (targetSlug) {
        upsertKavVideoRecord(targetSlug, {
          completed: explicitComplete,
          secondsWatched: secWatched,
          lastSecondWatched: lastSec,
          duration: dur,
          points: pts
        });
      }
      if (itemId) {
        upsertKavVideoRecord(itemId, {
          completed: explicitComplete,
          secondsWatched: secWatched,
          lastSecondWatched: lastSec,
          duration: dur,
          points: pts
        });
      }
    }

    for (const k of Object.keys(node)) {
      const child = node[k];
      if (child && typeof child === 'object') {
        harvestKavVideoProgressFromGraphQL(child, reqUrl, depth + 1, seen);
      }
    }
  }

  function isKhanGraphQLUrl(urlStr) {
    if (!urlStr || typeof urlStr !== 'string') return false;
    return (
      urlStr.includes('/api/internal/graphql/') ||
      urlStr.includes('/api/internal/_mt/graphql/') ||
      urlStr.includes('/api/internal/') ||
      urlStr.includes('getAssessmentItem') ||
      urlStr.includes('getOrCreatePracticeTask') ||
      urlStr.includes('getPracticeTask') ||
      urlStr.includes('PracticeTask') ||
      urlStr.includes('VideoProgress') ||
      urlStr.includes('ArticleProgress') ||
      urlStr.includes('courseProgress') ||
      urlStr.includes('unitProgress')
    );
  }

  function installPassiveGraphQLCapture() {
    if (window.__KAV_GRAPHQL_CAPTURE_INSTALLED__) return;
    window.__KAV_GRAPHQL_CAPTURE_INSTALLED__ = true;

    try {
      if (typeof window.fetch === 'function') {
        const origFetch = window.fetch;
        origFetchRef = origFetch;
        window.fetch = function (...args) {
          let reqUrl = '';
          let reqBody = '';
          try {
            const first = args[0];
            reqUrl = typeof first === 'string' ? first : first?.url || '';
            reqBody = typeof args[1]?.body === 'string' ? args[1].body : '';
            captureReadOnlyGqlTemplate(reqUrl, args[1]);
          } catch (_) {}

          const isVidMut = inspectOutgoingVideoGraphQLBody(reqBody, reqUrl);
          const isArtMut = inspectOutgoingArticleGraphQLBody(reqBody, reqUrl);
          if (isVidMut) pendingVideoMutations++;

          const fetchPromise = origFetch.apply(this, args);
          if (isKhanGraphQLUrl(reqUrl) || isVidMut || isArtMut) {
            fetchPromise
              .then((resp) => {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
                try {
                  if (resp && typeof resp.clone === 'function') {
                    resp
                      .clone()
                      .json()
                      .then((json) => {
                        harvestPerseusItemsFromGraphQL(json);
                        harvestKavVideoProgressFromGraphQL(json, reqUrl);
                        harvestCatalogAndProgressFromGraphQL(json, reqUrl);
                      })
                      .catch(() => {});
                  }
                } catch (_) {}
              })
              .catch(() => {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
              });
          }
          return fetchPromise;
        };
      }
    } catch (_) {}

    try {
      if (typeof XMLHttpRequest !== 'undefined' && XMLHttpRequest.prototype) {
        const origOpen = XMLHttpRequest.prototype.open;
        const origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (method, url, ...rest) {
          try {
            this.__kavUrl = typeof url === 'string' ? url : String(url || '');
          } catch (_) {}
          return origOpen.call(this, method, url, ...rest);
        };
        XMLHttpRequest.prototype.send = function (...args) {
          let isVidMut = false;
          let isArtMut = false;
          try {
            isVidMut = inspectOutgoingVideoGraphQLBody(args[0], this.__kavUrl);
            isArtMut = inspectOutgoingArticleGraphQLBody(args[0], this.__kavUrl);
            if (isVidMut) pendingVideoMutations++;
            if (isKhanGraphQLUrl(this.__kavUrl) || isVidMut || isArtMut) {
              this.addEventListener('loadend', function () {
                if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
              });
              this.addEventListener('load', function () {
                try {
                  let parsed = null;
                  if (this.responseType === '' || this.responseType === 'text') {
                    if (this.responseText && this.responseText[0] === '{') {
                      parsed = JSON.parse(this.responseText);
                    }
                  } else if (this.responseType === 'json' && this.response) {
                    parsed = this.response;
                  }
                  if (parsed) {
                    harvestPerseusItemsFromGraphQL(parsed);
                    harvestKavVideoProgressFromGraphQL(parsed, this.__kavUrl);
                    harvestCatalogAndProgressFromGraphQL(parsed, this.__kavUrl);
                  }
                } catch (_) {}
              });
            }
          } catch (_) {
            if (isVidMut) pendingVideoMutations = Math.max(0, pendingVideoMutations - 1);
          }
          return origSend.apply(this, args);
        };
      }
    } catch (_) {}
  }

  installPassiveGraphQLCapture();

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function getReactFiber(el) {
    if (!el) return null;
    const keys = Object.keys(el);
    for (const k of keys) {
      if (k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')) {
        return el[k];
      }
    }
    return null;
  }

  function isInsideHintArea(el) {
    if (!el) return false;
    return Boolean(
      el.closest(
        '.perseus-hint-renderer, .perseus-hints-renderer, [data-testid*="hint"], [class*="hint-renderer"]'
      )
    );
  }

  function findQuestionRoot() {
    // Prefer Perseus renderer that is NOT a hint renderer
    const renderers = Array.from(document.querySelectorAll('.perseus-renderer, .framework-perseus'));
    for (const r of renderers) {
      if (isVisible(r) && !isInsideHintArea(r)) {
        return r;
      }
    }
    const problemArea = document.querySelector(
      '[data-testid="exercise-problem-area"], #problem-area, [role="main"], main'
    );
    return problemArea || document.body;
  }

  function findCheckAnswerButton() {
    const testIdBtn = document.querySelector(
      '[data-testid="exercise-check-answer"], [data-testid*="check-answer"], [data-test-id*="check-answer"]'
    );
    if (testIdBtn && isVisible(testIdBtn)) return testIdBtn;

    const buttons = Array.from(document.querySelectorAll('button'));
    for (const btn of buttons) {
      if (!isVisible(btn)) continue;
      const txt = (btn.innerText || btn.textContent || '').trim().toLowerCase();
      if (
        txt === 'kiểm tra kết quả' ||
        txt === 'kiểm tra' ||
        txt === 'check' ||
        txt === 'check answer'
      ) {
        return btn;
      }
    }
    return null;
  }

  function isButtonEnabled(btn) {
    if (!btn) return false;
    if (btn.disabled) return false;
    if (btn.getAttribute('aria-disabled') === 'true') return false;
    return true;
  }

  // =========================================================================
  // 1. Inspect Question LaTeX & Widget Type (Supports MathJax v3 CHTML + KaTeX + Fiber)
  // =========================================================================
  function decodeMathJaxGlyph(cp) {
    // Mathematical Italic Small a..z (U+1D44E..U+1D467), h = U+210E
    if (cp === 0x210e) return 'h';
    if (cp >= 0x1d44e && cp <= 0x1d467) return String.fromCharCode(0x61 + (cp - 0x1d44e));
    // Mathematical Italic Capital A..Z (U+1D434..U+1D44D)
    if (cp >= 0x1d434 && cp <= 0x1d44d) return String.fromCharCode(0x41 + (cp - 0x1d434));
    if (cp === 0x222b) return '\\int ';
    if (cp === 0x2212) return '-';
    if (cp === 0x00d7 || cp === 0x22c5 || cp === 0x00b7) return '*';
    if (cp === 0x03c0 || cp === 0x1d70b) return '\\pi ';
    if (cp === 0x221e) return '\\infty ';
    if (cp === 0x2264) return '\\le ';
    if (cp === 0x2265) return '\\ge ';
    if (cp === 0x2032) return "'";
    return String.fromCodePoint(cp);
  }

  /**
   * Finds a descendant tag belonging directly to `ownerNode` (e.g. `<mjx-num>` or
   * `<mjx-dbox> -> <mjx-dtable> -> <mjx-dtr> -> <mjx-den>` inside `<mjx-mfrac>`)
   * WITHOUT crossing into nested `<mjx-mfrac>` / `<mjx-msqrt>` / `<mjx-mroot>` subtrees!
   */
  function findOwnMjxPart(ownerNode, targetTag, boundaryTags) {
    if (!ownerNode || !ownerNode.children) return null;
    const queue = Array.from(ownerNode.children);
    while (queue.length > 0) {
      const cur = queue.shift();
      if (!cur) continue;
      const t = (cur.tagName || '').toLowerCase();
      if (t === targetTag) return cur;
      if (boundaryTags.includes(t)) continue;
      if (cur.children && cur.children.length > 0) {
        queue.push(...Array.from(cur.children));
      }
    }
    return null;
  }

  function decodeMathJaxNode(node) {
    if (!node) return '';
    const tag = (node.tagName || '').toLowerCase();

    if (tag === 'mjx-c') {
      const clsList = node.classList
        ? Array.from(node.classList)
        : String(node.className || '')
            .split(/\s+/)
            .filter(Boolean);
      for (const cls of clsList) {
        const m = cls.match(/^mjx-c([0-9A-Fa-f]+)$/);
        if (m) {
          return decodeMathJaxGlyph(parseInt(m[1], 16));
        }
      }
      return node.textContent || '';
    }
    if (tag === 'mjx-utext') {
      return node.textContent || '';
    }
    if (tag === 'mjx-mfrac') {
      // MathJax v3 CHTML nests denominator under <mjx-frac> -> <mjx-dbox> -> <mjx-dtable> -> <mjx-dtr> -> <mjx-den>
      // while numerator is under <mjx-frac> -> <mjx-num>. Never cross into nested inner <mjx-mfrac>!
      const num =
        findOwnMjxPart(node, 'mjx-num', ['mjx-mfrac', 'mjx-den']) ||
        (node.children && node.children.length >= 2 ? node.children[0] : null);
      const den =
        findOwnMjxPart(node, 'mjx-den', ['mjx-mfrac', 'mjx-num']) ||
        (node.children && node.children.length >= 2 ? node.children[1] : null);
      return `\\frac{${decodeMathJaxChildren(num)}}{${decodeMathJaxChildren(den)}}`;
    }
    if (tag === 'mjx-msup') {
      const base = node.children?.[0];
      const sup = node.children?.[1];
      return `${decodeMathJaxNode(base)}^{${decodeMathJaxNode(sup)}}`;
    }
    if (tag === 'mjx-msub') {
      const base = node.children?.[0];
      const sub = node.children?.[1];
      return `${decodeMathJaxNode(base)}_{${decodeMathJaxNode(sub)}}`;
    }
    if (tag === 'mjx-msubsup') {
      const base = node.children?.[0];
      if (node.children && node.children.length === 2 && (node.children[1]?.tagName || '').toLowerCase() === 'mjx-script') {
        const scriptEl = node.children[1];
        const kids = Array.from(scriptEl.children || []);
        const hasSpacer = kids.some((k) => (k.tagName || '').toLowerCase() === 'mjx-spacer');
        const nonSpacer = kids.filter((k) => (k.tagName || '').toLowerCase() !== 'mjx-spacer');
        if (nonSpacer.length >= 2) {
          const sup = hasSpacer ? nonSpacer[0] : nonSpacer[1];
          const sub = hasSpacer ? nonSpacer[1] : nonSpacer[0];
          return `${decodeMathJaxNode(base)}_{${decodeMathJaxNode(sub)}}^{${decodeMathJaxNode(sup)}}`;
        }
      }
      const sub = node.children?.[1];
      const sup = node.children?.[2];
      return `${decodeMathJaxNode(base)}_{${decodeMathJaxNode(sub)}}^{${decodeMathJaxNode(sup)}}`;
    }
    if (tag === 'mjx-msqrt') {
      const box = findOwnMjxPart(node, 'mjx-box', ['mjx-msqrt', 'mjx-mroot']) || node;
      return `\\sqrt{${decodeMathJaxChildren(box)}}`;
    }
    if (tag === 'mjx-mroot') {
      const root = findOwnMjxPart(node, 'mjx-root', ['mjx-msqrt', 'mjx-mroot', 'mjx-box']);
      const box = findOwnMjxPart(node, 'mjx-box', ['mjx-msqrt', 'mjx-mroot', 'mjx-root']);
      return `\\sqrt[${decodeMathJaxChildren(root)}]{${decodeMathJaxChildren(box)}}`;
    }

    const raw = decodeMathJaxChildren(node);
    // Normalize function names rendered as consecutive letters sin / cos / tan / cot / ln
    return raw
      .replace(/(?<!\\)\bsin\b/g, '\\sin ')
      .replace(/(?<!\\)\bcos\b/g, '\\cos ')
      .replace(/(?<!\\)\btan\b/g, '\\tan ')
      .replace(/(?<!\\)\bcot\b/g, '\\cot ')
      .replace(/(?<!\\)\bln\b/g, '\\ln ');
  }

  function decodeMathJaxChildren(parent) {
    if (!parent || !parent.children) return '';
    let out = '';
    for (const child of Array.from(parent.children)) {
      out += decodeMathJaxNode(child);
    }
    return out;
  }

  function extractSingleMathSpanLatex(sp) {
    if (!sp) return '';
    const ann = sp.querySelector('annotation[encoding="application/x-tex"]');
    if (ann && ann.textContent.trim()) return ann.textContent.trim();

    let f = getReactFiber(sp);
    for (let depth = 0; f && depth < 9; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      if (typeof p.children === 'string' && p.children.trim()) return p.children.trim();
      if (typeof p.tex === 'string' && p.tex.trim()) return p.tex.trim();
      if (typeof p.math === 'string' && p.math.trim()) return p.math.trim();
    }

    const mjxMath = sp.tagName?.toLowerCase() === 'mjx-math' ? sp : sp.querySelector('mjx-math');
    if (mjxMath) {
      const decoded = decodeMathJaxNode(mjxMath).trim();
      if (decoded) return decoded;
    }
    return '';
  }

  function extractLatexFromElement(container) {
    const results = [];
    if (!container) return results;

    const mathWrappers = container.querySelectorAll('.mathjax-wrapper, .katex, mjx-container');
    const seen = new Set();
    for (const mw of mathWrappers) {
      if (isInsideHintArea(mw)) continue;
      // Skip inner mjx-container if its parent .mathjax-wrapper was already processed
      if (mw.tagName?.toLowerCase() === 'mjx-container' && mw.closest('.mathjax-wrapper')) continue;
      const tex = extractSingleMathSpanLatex(mw);
      if (tex && !seen.has(tex)) {
        seen.add(tex);
        results.push(tex);
      }
    }

    return results;
  }

  function extractRawPerseusQuestionContent(seedEl) {
    const candidates = [];
    let f = getReactFiber(seedEl);
    const seen = new Set();

    for (let depth = 0; f && depth < 50; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;

      const possibleStrings = [
        p?.item?.question?.content,
        p?.question?.content,
        p?.assessmentItem?.item?.question?.content,
        typeof p?.content === 'string' ? p.content : null
      ];

      for (const s of possibleStrings) {
        if (typeof s === 'string' && s.trim() && !seen.has(s)) {
          seen.add(s);
          candidates.push(s.trim());
        }
      }
    }
    return candidates;
  }

  function extractPerseusQuestionObject(seedEl) {
    let f = getReactFiber(seedEl);
    for (let depth = 0; f && depth < 55; depth++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      const q =
        p?.item?.question ||
        p?.question ||
        p?.assessmentItem?.item?.question ||
        p?.itemData?.question;
      if (q && typeof q.content === 'string' && q.content.trim()) {
        return q;
      }
    }
    return null;
  }

  function extractChoiceFiberContent(choiceDomEl) {
    let f = getReactFiber(choiceDomEl);
    for (let d = 0; f && d < 12; d++, f = f.return) {
      const p = f.memoizedProps;
      if (!p) continue;
      if (typeof p.content === 'string' && p.content.trim()) return p.content.trim();
      if (p.choice && typeof p.choice.content === 'string') return p.choice.content.trim();
    }
    return '';
  }

  function extractFiberCapturedEntry(seedEl, rootEl) {
    const starts = [seedEl, rootEl].filter(Boolean);
    for (const start of starts) {
      let f = getReactFiber(start);
      for (let depth = 0; f && depth < 65; depth++, f = f.return) {
        const p = f.memoizedProps;
        if (!p || typeof p !== 'object') continue;
        const candidateIds = [
          p.itemId,
          p.assessmentItemId,
          p.id,
          p.item?.id,
          p.assessmentItem?.id,
          p.assessmentItem?.item?.id
        ];
        for (const cid of candidateIds) {
          if (typeof cid === 'string' && capturedPerseusById.has(cid)) {
            return capturedPerseusById.get(cid);
          }
        }
      }
    }
    return null;
  }

  function normalizeForMatch(s) {
    return String(s || '')
      .replace(/\\(?:dfrac|tfrac)/g, '\\frac')
      .replace(/\\(?:,|;|:|!|\s+)/g, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function matchCapturedQuestionToDom({ domLatexList, plainRootText, choices, widgetType }) {
    if (capturedPerseusList.length === 0) return null;

    const normDomMath = domLatexList.map(normalizeForMatch).filter((x) => x.length >= 2);
    const normPlain = String(plainRootText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    let bestEntry = null;
    let bestScore = 0;

    for (let i = capturedPerseusList.length - 1; i >= 0; i--) {
      const entry = capturedPerseusList[i];
      const q = entry.question;
      if (!q || typeof q.content !== 'string') continue;

      let score = 0;
      const wTypes = Object.values(q.widgets || {}).map((w) => w?.type).filter(Boolean);
      if (widgetType === 'radio' && wTypes.includes('radio')) score += 2;
      else if (widgetType === 'expression' && wTypes.includes('expression')) score += 2;
      else if (widgetType === 'numeric' && (wTypes.includes('numeric-input') || wTypes.includes('input-number'))) {
        score += 2;
      } else if (widgetType !== 'none' && wTypes.length > 0) {
        // Slight penalty on mismatched widget family
        score -= 3;
      }

      const contentNormMath = normalizeForMatch(q.content);
      let mathHits = 0;
      for (const dm of normDomMath) {
        const cleanDm = dm.replace(/=+$/, '');
        if (cleanDm.length >= 3 && contentNormMath.includes(cleanDm)) {
          mathHits++;
          score += Math.min(12, 4 + Math.floor(cleanDm.length / 3));
        }
      }

      const proseChunks = q.content
        .replace(/\[\[☃[^\]]+\]\]/g, ' ')
        .replace(/\$[^$]*\$/g, ' ')
        .replace(/[*_#>|\\]/g, ' ')
        .split(/[\n.?!:;]+/)
        .map((s) => s.replace(/\s+/g, ' ').trim().toLowerCase())
        .filter((s) => s.length >= 10);

      for (const chunk of proseChunks) {
        if (normPlain.includes(chunk)) {
          score += Math.min(10, 3 + Math.floor(chunk.length / 12));
        }
      }

      // Match radio choice strings if present
      if (Array.isArray(choices) && choices.length >= 2 && q.widgets) {
        for (const w of Object.values(q.widgets)) {
          if (w?.type === 'radio' && Array.isArray(w.options?.choices)) {
            const capChoices = w.options.choices.map((c) => normalizeForMatch(c?.content || ''));
            let cHits = 0;
            for (const domC of choices) {
              const dc = normalizeForMatch(domC.content || domC.latex || domC.text);
              if (dc.length >= 2 && capChoices.some((cc) => cc && (cc.includes(dc) || dc.includes(cc)))) {
                cHits++;
              }
            }
            if (cHits >= 2) score += cHits * 4;
          }
        }
      }

      if (mathHits === 0 && proseChunks.length > 0 && score < 6) continue;
      if (score > bestScore && score >= 6) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    return bestEntry ? bestEntry.question : null;
  }

  function computeQuestionHash(str) {
    const s = String(str || '').replace(/\s+/g, ' ').trim();
    // Reject broken empty fractions or seeds shorter than 15 meaningful non-whitespace chars!
    if (/\\frac\{\s*\}\{\s*\}/.test(s)) return '';
    const meaningfulLen = s.replace(/\s+/g, '').length;
    if (meaningfulLen < MIN_HASH_SEED_CHARS) return '';

    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'q_' + (h >>> 0).toString(36) + '_' + meaningfulLen;
  }

  function findQuestionRadioButtons(root) {
    const tiers = [
      'button[aria-label*="Đáp án"], button[aria-label*="Choice"]',
      'button[role="radio"], button[role="checkbox"], [role="radio"]',
      '.perseus-radio-option button, .perseus-radio-option',
      '[data-testid*="choice-icon"]'
    ];
    for (const sel of tiers) {
      const raw = Array.from(root.querySelectorAll(sel)).filter((el) => isVisible(el) && !isInsideHintArea(el));
      if (raw.length < 2) continue;
      // Deduplicate by choice container (<li> / label) so each choice maps 1:1 with zero index shift!
      const seen = new Set();
      const deduped = [];
      for (const el of raw) {
        const container = el.closest?.('li, [role="listitem"], label, .perseus-radio-option') || el;
        if (seen.has(container)) continue;
        seen.add(container);
        deduped.push(el);
      }
      if (deduped.length >= 2) return deduped;
    }
    return [];
  }

  function inspectQuestion() {
    const root = findQuestionRoot();
    const mqFields = Array.from(root.querySelectorAll('.mq-editable-field')).filter(
      (el) => isVisible(el) && !isInsideHintArea(el)
    );
    const mqEl = mqFields[0] || null;

    const textInputs = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input:not([type])'
      )
    ).filter(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('.mq-textarea') &&
        !el.closest('#kav-auto-overlay')
    );
    const numInput = mqEl ? null : textInputs[0] || null;

    const radioButtons = findQuestionRadioButtons(root);

    const dropdownEl = Array.from(
      root.querySelectorAll('select.perseus-dropdown, select, button[role="combobox"], [data-testid*="dropdown"] button')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay'));

    const seedEl =
      mqEl ||
      numInput ||
      radioButtons[0] ||
      dropdownEl ||
      root.querySelector('.mathjax-wrapper, mjx-container, .katex') ||
      root;

    const domLatexList = extractLatexFromElement(root);
    const plainRootText = (root.innerText || root.textContent || '').trim();

    // Extract rendered choices in LIVE SHUFFLED DOM ORDER!
    const choices = radioButtons.map((btn, index) => {
      const container = btn.closest('li, label, [class*="choice"]') || btn.parentElement || btn;
      const fiberContent = extractChoiceFiberContent(container) || extractChoiceFiberContent(btn);
      const choiceTex = extractLatexFromElement(container);
      const visText = (container.innerText || container.textContent || '')
        .replace(/^\s*\(?[A-F]\)?\s*/i, '')
        .trim();
      const bestLatex = fiberContent || choiceTex.join(' ') || visText;
      return {
        index,
        content: fiberContent || bestLatex,
        latex: bestLatex,
        text: visText
      };
    });

    // Extract dropdown options if present
    let dropdownOptions = [];
    if (dropdownEl) {
      if (dropdownEl.tagName === 'SELECT') {
        dropdownOptions = Array.from(dropdownEl.options || [])
          .map((o) => (o.textContent || '').trim())
          .filter((t) => t && !/chọn|select/i.test(t));
      }
    }

    let widgetType = 'none';
    if (textInputs.length >= 2 && choices.length >= 2) widgetType = 'multi_widget';
    else if (mqEl) widgetType = 'expression';
    else if (numInput) widgetType = 'numeric';
    else if (choices.length >= 2) widgetType = 'radio';
    else if (dropdownEl) widgetType = 'dropdown';

    // 1. Direct Fiber Perseus question -> 2. Fiber itemId in passive GraphQL cache -> 3. DOM-matched GraphQL item
    const fiberCapturedEntry = extractFiberCapturedEntry(seedEl, root);
    const qObj =
      extractPerseusQuestionObject(seedEl) ||
      fiberCapturedEntry?.question ||
      matchCapturedQuestionToDom({ domLatexList, plainRootText, choices, widgetType });

    // Extract dropdown choices from Perseus widget definition when available
    if (dropdownOptions.length === 0 && qObj?.widgets) {
      for (const w of Object.values(qObj.widgets)) {
        if (w?.type === 'dropdown' && Array.isArray(w.options?.choices)) {
          dropdownOptions = w.options.choices.map((c) => String(c?.content || '').trim()).filter(Boolean);
          if (dropdownOptions.length > 0 && widgetType === 'none') widgetType = 'dropdown';
          break;
        }
      }
    }

    const rawContents = extractRawPerseusQuestionContent(seedEl);
    let rawQuestionContent = qObj?.content || rawContents[0] || '';

    // Append visible HTML <table> as Markdown | col1 | col2 | if not already present (even when question contains P(A | B)!)
    if (!/^\s*\|.+\|\s*$/m.test(rawQuestionContent)) {
      const tbl = Array.from(root.querySelectorAll('table')).find((t) => isVisible(t) && !isInsideHintArea(t));
      if (tbl) {
        const mdRows = Array.from(tbl.querySelectorAll('tr')).map((tr) =>
          '| ' + Array.from(tr.querySelectorAll('th, td')).map((c) => (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim()).join(' | ') + ' |'
        );
        if (mdRows.length >= 2) {
          rawQuestionContent = (rawQuestionContent ? rawQuestionContent + '\n' : plainRootText + '\n') + mdRows.join('\n');
        }
      }
    }

    // Enrich shuffled DOM choices with exact Perseus radio choice content when unambiguous
    if (qObj?.widgets && choices.length >= 2) {
      for (const w of Object.values(qObj.widgets)) {
        if (w?.type === 'radio' && Array.isArray(w.options?.choices)) {
          const rawChoices = w.options.choices;
          for (const ch of choices) {
            if (ch.content && ch.content.includes('$')) continue;
            const normCh = normalizeForMatch(ch.latex || ch.text);
            if (!normCh) continue;
            const matches = rawChoices.filter((rc) => {
              const nrc = normalizeForMatch(String(rc?.content || '').replace(/\$/g, ''));
              return nrc && nrc === normCh;
            });
            if (matches.length === 1 && matches[0].content) {
              ch.content = matches[0].content.trim();
            }
          }
        }
      }
    }

    // Detect multipleSelect and numeric answerForms from Perseus widget options OR visible Vietnamese prompt
    let multipleSelect = false;
    let answerForms = null;
    if (qObj?.widgets) {
      for (const wKey of Object.keys(qObj.widgets)) {
        const w = qObj.widgets[wKey];
        if (w?.type === 'radio' && w?.options?.multipleSelect) {
          multipleSelect = true;
        }
        if (
          (w?.type === 'numeric-input' || w?.type === 'input-number') &&
          Array.isArray(w?.options?.answerForms) &&
          w.options.answerForms.length > 0 &&
          !answerForms
        ) {
          answerForms = w.options.answerForms.filter(Boolean);
        }
      }
    }
    if (/chọn tất cả|choose all/i.test(plainRootText)) {
      multipleSelect = true;
    }

    // Collect Graphie / diagram <img alt="..."> accessibility descriptions
    const graphAlts = Array.from(root.querySelectorAll('img[alt]'))
      .filter((img) => !isInsideHintArea(img) && img.alt && img.alt.trim().length > 8)
      .map((img) => img.alt.trim());

    let combinedBeforeInput = '';
    let combinedAfterInput = '';
    const inputAnchor = mqEl || numInput;

    if (inputAnchor && typeof inputAnchor.compareDocumentPosition === 'function') {
      const mathSpans = Array.from(root.querySelectorAll('.mathjax-wrapper, .katex, mjx-container')).filter(
        (el) =>
          !isInsideHintArea(el) &&
          !(el.tagName?.toLowerCase() === 'mjx-container' && el.closest?.('.mathjax-wrapper'))
      );
      const beforeParts = [];
      const afterParts = [];

      for (const sp of mathSpans) {
        const tex = extractSingleMathSpanLatex(sp);
        if (!tex) continue;
        const rel = inputAnchor.compareDocumentPosition(sp);
        if (rel & 2) beforeParts.push(tex); // Node.DOCUMENT_POSITION_PRECEDING = 2
        else if (rel & 4) afterParts.push(tex); // Node.DOCUMENT_POSITION_FOLLOWING = 4
      }
      combinedBeforeInput = beforeParts.join(' ');
      combinedAfterInput = afterParts.join(' ');
    }

    let hasPlusCOutside = true;
    if (rawQuestionContent && rawQuestionContent.includes('[[☃')) {
      const afterWidget = rawQuestionContent.split('[[☃').slice(1).join(' ');
      hasPlusCOutside = /\+\s*C\b/i.test(afterWidget);
    } else if (inputAnchor) {
      const parentTextAfter = combinedAfterInput || (inputAnchor.parentElement?.innerText || '');
      hasPlusCOutside = /\+\s*C\b/i.test(parentTextAfter);
    }

    const candidates = [];
    if (rawQuestionContent) candidates.push(rawQuestionContent);
    for (const rc of rawContents) if (!candidates.includes(rc)) candidates.push(rc);
    if (combinedBeforeInput) candidates.push(combinedBeforeInput);
    for (const dl of domLatexList) candidates.push(dl);
    if (domLatexList.length > 1) candidates.push(domLatexList.join(' '));

    const checkBtn = findCheckAnswerButton();
    const specificParts = [
      ...domLatexList,
      ...choices.map((c) => c.content || c.latex).filter(Boolean),
      plainRootText.slice(0, 350)
    ].filter(Boolean);
    const hashSeed = rawQuestionContent || specificParts.join('|');
    // Require either raw Perseus content (>= 15 non-ws chars) OR concrete math/long prompt (>= 15 non-ws chars)
    const hasConcreteDistinguisher =
      Boolean(rawQuestionContent && rawQuestionContent.replace(/\s+/g, '').length >= MIN_HASH_SEED_CHARS) ||
      domLatexList.some((t) => t.replace(/\s+/g, '').length >= 3) ||
      plainRootText.replace(/\s+/g, '').length >= 45;

    return {
      questionHash: hasConcreteDistinguisher ? computeQuestionHash(hashSeed) : '',
      rawQuestionContent,
      dropdownOptions,
      widgetType,
      multipleSelect,
      answerForms,
      inputCount: mqFields.length + textInputs.length,
      graphAlts,
      hasPlusCOutside,
      candidates,
      choices,
      plainText: plainRootText.slice(0, 800),
      checkButtonVisible: Boolean(checkBtn),
      checkButtonEnabled: isButtonEnabled(checkBtn)
    };
  }

  // =========================================================================
  // 2. MathQuill & Perseus Input Injection (4-Layer Cascade)
  // =========================================================================
  function isMathFieldObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    // Standard MathQuill MathField OR Khan Academy MathWrapper
    const hasLatex = typeof obj.latex === 'function' || typeof obj.getContent === 'function';
    const hasWrite =
      typeof obj.typedText === 'function' ||
      typeof obj.write === 'function' ||
      typeof obj.pressKey === 'function' ||
      typeof obj.setContent === 'function';
    return hasLatex && hasWrite;
  }

  function unwrapMathField(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (obj.mathField && isMathFieldObject(obj.mathField)) {
      return obj.mathField;
    }
    if (obj._mathField && isMathFieldObject(obj._mathField)) {
      return obj._mathField;
    }
    if (isMathFieldObject(obj)) {
      return obj;
    }
    return null;
  }

  function findMathFieldInstance(mqEl) {
    if (!mqEl) return null;

    // 1. Global MathQuill interface if exposed
    try {
      if (window.MathQuill) {
        if (typeof window.MathQuill.getInterface === 'function') {
          for (const ver of [2, 1, 3]) {
            try {
              const MQ = window.MathQuill.getInterface(ver);
              const mf = MQ && typeof MQ.MathField === 'function' ? MQ.MathField(mqEl) : null;
              const unwrapped = unwrapMathField(mf);
              if (unwrapped) return unwrapped;
            } catch (_) {}
          }
        }
        if (typeof window.MathQuill === 'function') {
          const mf = window.MathQuill(mqEl);
          const unwrapped = unwrapMathField(mf);
          if (unwrapped) return unwrapped;
        }
      }
    } catch (_) {}

    // 2. Walk React Fiber tree & hooks around mqEl
    let f = getReactFiber(mqEl);
    for (let depth = 0; f && depth < 25; depth++, f = f.return) {
      const sn = f.stateNode;
      if (sn && typeof sn === 'object' && !(sn instanceof Element)) {
        const direct = unwrapMathField(sn);
        if (direct && typeof direct.typedText === 'function') return direct;
        for (const key of Object.keys(sn)) {
          try {
            const unwrapped = unwrapMathField(sn[key]);
            if (unwrapped) return unwrapped;
          } catch (_) {}
        }
        if (direct) return direct;
      }

      const mp = f.memoizedProps;
      if (mp && typeof mp === 'object') {
        for (const key of Object.keys(mp)) {
          try {
            const unwrapped = unwrapMathField(mp[key]);
            if (unwrapped) return unwrapped;
          } catch (_) {}
        }
      }

      let hook = f.memoizedState;
      let hGuard = 0;
      while (hook && hGuard++ < 40) {
        try {
          const ms = hook.memoizedState;
          const directHook = unwrapMathField(ms);
          if (directHook) return directHook;
          if (ms && typeof ms === 'object' && 'current' in ms) {
            const cur = ms.current;
            const unwrappedCur = unwrapMathField(cur);
            if (unwrappedCur) return unwrappedCur;
            if (cur && typeof cur === 'object') {
              for (const k of Object.keys(cur)) {
                const sub = unwrapMathField(cur[k]);
                if (sub) return sub;
              }
            }
          }
        } catch (_) {}
        hook = hook.next;
      }
    }

    return null;
  }

  function simulateHumanFocusAndClick(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clientX = rect.left + rect.width / 2;
    const clientY = rect.top + rect.height / 2;
    const opts = { bubbles: true, cancelable: true, clientX, clientY, view: window };

    el.dispatchEvent(new PointerEvent('pointerdown', opts));
    el.dispatchEvent(new MouseEvent('mousedown', opts));
    el.dispatchEvent(new PointerEvent('pointerup', opts));
    el.dispatchEvent(new MouseEvent('mouseup', opts));
    el.dispatchEvent(new MouseEvent('click', opts));
    if (typeof el.focus === 'function') el.focus();
  }

  function setNativeValue(el, value) {
    const proto =
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    if (desc && desc.set) {
      desc.set.call(el, value);
    } else {
      el.value = value;
    }
  }

  /**
   * Commits a value into a React 16/17/18 controlled <input> reliably on both Desktop & Android WebView
   * by resetting React's internal _valueTracker before firing input/change/blur + React onChange!
   */
  function commitReactInputValue(el, value) {
    if (!el) return;
    const strVal = String(value);
    const prevVal = el.value;
    const tracker = el._valueTracker;
    if (tracker && typeof tracker.setValue === 'function') {
      tracker.setValue(prevVal === strVal ? '' : prevVal);
    }
    setNativeValue(el, strVal);
    el.dispatchEvent(new InputEvent('input', { data: strVal, inputType: 'insertText', bubbles: true, cancelable: true }));
    el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));

    // Direct React props onChange sync for Android IME WebViews
    let f = getReactFiber(el);
    for (let d = 0; f && d < 10; d++, f = f.return) {
      const p = f.memoizedProps;
      if (p && typeof p.onChange === 'function') {
        try {
          if (p.value !== undefined || d <= 2) {
            p.onChange({
              target: el,
              currentTarget: el,
              type: 'change',
              preventDefault() {},
              stopPropagation() {},
              persist() {}
            });
          }
        } catch (_) {}
      }
      if (p && typeof p.onValueChange === 'function') {
        try { p.onValueChange(strVal); } catch (_) {}
      }
    }
  }

  function readMathFieldTex(mf) {
    if (!mf) return '';
    try {
      if (typeof mf.getContent === 'function') return String(mf.getContent() || '');
      if (typeof mf.latex === 'function') return String(mf.latex() || '');
    } catch (_) {}
    return '';
  }

  /**
   * Decodes Khan Academy's rendered MathQuill DOM (`.mq-root-block`) back into LaTeX
   * so we can verify what was ACTUALLY typed even without a direct MathField JS handle!
   */
  function decodeMathQuillDom(mqEl) {
    const rootBlock = mqEl?.querySelector?.('.mq-root-block');
    if (!rootBlock) return '';

    function walkNode(node) {
      if (!node) return '';
      if (node.nodeType === 3) return (node.nodeValue || '').replace(/\u200B/g, '');
      const cls = node.classList;
      if (!cls) return Array.from(node.childNodes || []).map(walkNode).join('');
      if (cls.contains('mq-cursor') || cls.contains('mq-empty') || cls.contains('mq-textarea')) return '';
      if (cls.contains('mq-fraction')) {
        const numEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-numerator'));
        const denEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-denominator'));
        return `\\frac{${walkNode(numEl)}}{${walkNode(denEl)}}`;
      }
      if (cls.contains('mq-supsub')) {
        const supEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-sup'));
        const subEl = Array.from(node.children || []).find((c) => c.classList?.contains('mq-sub'));
        let out = '';
        if (subEl) out += `_{${walkNode(subEl)}}`;
        if (supEl) out += `^{${walkNode(supEl)}}`;
        return out;
      }
      if (cls.contains('mq-sqrt-stem')) {
        return `\\sqrt{${Array.from(node.childNodes || []).map(walkNode).join('')}}`;
      }
      if (cls.contains('mq-sqrt-prefix')) return '';
      if (cls.contains('mq-bracket-container')) {
        const inner = Array.from(node.children || []).find((c) => c.classList?.contains('mq-bracket-middle'));
        if (inner) return `(${walkNode(inner)})`;
      }
      return Array.from(node.childNodes || []).map(walkNode).join('');
    }

    return walkNode(rootBlock)
      .replace(/\u2212/g, '-')
      .replace(/\u00B7/g, '*')
      .replace(/\u03C0/g, '\\pi')
      .replace(/\s+/g, '')
      .trim();
  }

  function normalizeMathQuillTex(tex) {
    return String(tex || '')
      .replace(/\\left|\\right|\\displaystyle|\\,/g, '')
      .replace(/\\dfrac|\\tfrac/g, '\\frac')
      .replace(/\u2212/g, '-')
      .replace(/\s+/g, '')
      // Treat x^{(\frac{5}{4})} and x^{\frac{5}{4}} as equivalent valid MathQuill output!
      .replace(/\^\{\(([^()]+)\)\}/g, '^{$1}')
      .replace(/\^([0-9a-zA-Z])/g, '^{$1}')
      .replace(/\\cdot/g, '*')
      .trim();
  }

  /**
   * Verifies that the MathQuill field's actual rendered/internal LaTeX matches our target answer
   * (catches the exact `\frac{\frac{4}{5}x^5}{4}` vs `\frac{4}{5}x^{\frac{5}{4}}` outer-fraction bug!).
   */
  function isMathQuillOutputValid(actualTex, expectedLatex) {
    const act = normalizeMathQuillTex(actualTex);
    const exp = normalizeMathQuillTex(expectedLatex);
    if (!act) return false;
    if (act === exp) return true;
    // Reject empty fraction boxes or broken outer-nested fraction when target didn't have one
    if (/\\frac\{\s*\}|\}\{\s*\}/.test(act)) return false;
    if (act.startsWith('\\frac{\\frac{') && !exp.startsWith('\\frac{\\frac{')) return false;
    if (exp.includes('^{\\frac{') && !act.includes('^{\\frac{')) return false;
    // Allow minor harmless wrapping differences (e.g. \frac{4}{5}x^{\frac{5}{4}} vs \frac{4}{5}x^{(\frac{5}{4})})
    const stripParens = (s) => s.replace(/[()]/g, '');
    return stripParens(act) === stripParens(exp);
  }

  async function typeViaMathFieldInstance(mf, mqEl, latex, keystrokes, forceDirectLatex = false) {
    try {
      const hasComplexConstruct = /[\\^|()]/.test(String(latex || ''));

      // Priority 1: Direct Exact LaTeX AST injection for ANY complex expression (exponents, fractions, sqrt, trig, abs)
      // Completely immune to MathQuill's `/` breakout inside superscript (`((4/5)x^5)/4`)!
      if (forceDirectLatex || hasComplexConstruct) {
        if (typeof mf.setContent === 'function') {
          mf.setContent(latex);
        } else if (typeof mf.latex === 'function') {
          mf.latex(latex);
        }
        await sleep(60);
        try {
          if (mf.__controller && typeof mf.__controller.notify === 'function') {
            mf.__controller.notify('edit');
          }
        } catch (_) {}
        if (mqEl) {
          await syncReactExpressionProps(mqEl, latex);
        }
        await sleep(80);
        const directTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
        if (isMathQuillOutputValid(directTex, latex) && isButtonEnabled(findCheckAnswerButton())) {
          return { ok: true, actualTex: directTex, verified: true, method: 'mathFieldDirect' };
        }
      }

      // Priority 2: Clear & replay fixed Method-D parenthesized keystrokes (keeps '/' safely inside ^(...))
      if (typeof mf.setContent === 'function') {
        mf.setContent('');
      } else if (typeof mf.latex === 'function') {
        mf.latex('');
      }
      await sleep(50);

      if (typeof mf.typedText === 'function' && Array.isArray(keystrokes) && keystrokes.length > 0) {
        for (const tok of keystrokes) {
          if (tok === 'ArrowRight') {
            if (typeof mf.keystroke === 'function') mf.keystroke('Right');
          } else if (tok === 'Backspace') {
            if (typeof mf.keystroke === 'function') mf.keystroke('Backspace');
          } else {
            mf.typedText(tok);
          }
          await sleep(32 + Math.floor(Math.random() * 25));
        }
        await sleep(90);
      } else if (typeof mf.pressKey === 'function' && Array.isArray(keystrokes) && keystrokes.length > 0) {
        const keyMap = {
          '+': 'PLUS',
          '-': 'MINUS',
          '*': 'TIMES',
          '/': 'FRAC',
          '^': 'EXP',
          '(': 'LEFT_PAREN',
          ')': 'RIGHT_PAREN',
          ArrowRight: 'RIGHT',
          Backspace: 'BACKSPACE'
        };
        for (const tok of keystrokes) {
          const mapped = keyMap[tok] || (/^\d$/.test(tok) ? `NUM_${tok}` : tok);
          mf.pressKey(mapped);
          await sleep(38 + Math.floor(Math.random() * 25));
        }
        await sleep(90);
      }

      // Readback Verification! If empty OR mangled (e.g. outer fraction corruption), force exact AST!
      let currentTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
      if (!isMathQuillOutputValid(currentTex, latex)) {
        emitBridgeLog('DOM', `🔧 MathQuill readback mismatch ("${currentTex}" ≠ "${latex}") -> ép lại LaTeX chuẩn!`);
        if (typeof mf.setContent === 'function') mf.setContent(latex);
        else if (typeof mf.latex === 'function') mf.latex(latex);
        await sleep(60);
        try {
          if (mf.__controller && typeof mf.__controller.notify === 'function') {
            mf.__controller.notify('edit');
          }
        } catch (_) {}
        if (mqEl) await syncReactExpressionProps(mqEl, latex);
        await sleep(60);
        currentTex = readMathFieldTex(mf) || decodeMathQuillDom(mqEl);
      }

      return {
        ok: Boolean(currentTex),
        actualTex: currentTex,
        verified: isMathQuillOutputValid(currentTex, latex),
        method: 'mathFieldKeystrokes'
      };
    } catch (_) {
      return { ok: false, actualTex: '', verified: false, method: 'mathFieldError' };
    }
  }

  async function typeViaMathQuillTextarea(mqEl, latex, keystrokes) {
    const textarea =
      mqEl.querySelector('.mq-textarea textarea') || mqEl.querySelector('textarea');
    if (!textarea) return { ok: false, actualTex: '', verified: false };

    simulateHumanFocusAndClick(mqEl);
    textarea.focus();
    await sleep(60);

    const clearTextarea = async () => {
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', keyCode: 65, which: 65, ctrlKey: true, bubbles: true, cancelable: true })
      );
      await sleep(25);
      textarea.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Backspace', code: 'Backspace', keyCode: 8, which: 8, bubbles: true, cancelable: true })
      );
      await sleep(40);
    };

    const hasComplex = /[\\^|]/.test(String(latex || ''));

    // Try exact LaTeX Paste FIRST for complex expressions (MathQuill saneKeyboardEvents parses LaTeX directly!)
    if (hasComplex) {
      await clearTextarea();
      try {
        textarea.focus();
        const dt = new DataTransfer();
        dt.setData('text/plain', latex);
        textarea.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }));
        setNativeValue(textarea, latex);
        textarea.dispatchEvent(new InputEvent('input', { data: latex, inputType: 'insertFromPaste', bubbles: true }));
        await sleep(120);
        const pastedTex = decodeMathQuillDom(mqEl);
        if (isMathQuillOutputValid(pastedTex, latex) && isButtonEnabled(findCheckAnswerButton())) {
          return { ok: true, actualTex: pastedTex, verified: true, method: 'mqPaste' };
        }
      } catch (_) {}
    }

    // Clear and replay fixed Method-D parenthesized keystrokes
    await clearTextarea();
    if (Array.isArray(keystrokes) && keystrokes.length > 0) {
      for (const tok of keystrokes) {
        textarea.focus();
        if (tok === 'ArrowRight') {
          textarea.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, which: 39, bubbles: true, cancelable: true })
          );
          await sleep(25);
          textarea.dispatchEvent(
            new KeyboardEvent('keyup', { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, which: 39, bubbles: true, cancelable: true })
          );
        } else {
          const ch = String(tok);
          const code = ch.charCodeAt(0);
          textarea.dispatchEvent(new KeyboardEvent('keydown', { key: ch, keyCode: code, which: code, bubbles: true, cancelable: true }));
          textarea.dispatchEvent(new KeyboardEvent('keypress', { key: ch, charCode: code, keyCode: code, which: code, bubbles: true, cancelable: true }));
          setNativeValue(textarea, ch);
          textarea.dispatchEvent(new InputEvent('input', { data: ch, inputType: 'insertText', bubbles: true, cancelable: true }));
          await sleep(28 + Math.floor(Math.random() * 24));
          textarea.dispatchEvent(new KeyboardEvent('keyup', { key: ch, keyCode: code, which: code, bubbles: true, cancelable: true }));
        }
        await sleep(20);
      }
    }

    await sleep(100);
    let domTex = decodeMathQuillDom(mqEl);
    if (!isMathQuillOutputValid(domTex, latex)) {
      // Auto-repair via React onChange if DOM readback shows corruption!
      await syncReactExpressionProps(mqEl, latex);
      await sleep(80);
      domTex = decodeMathQuillDom(mqEl);
    }

    return {
      ok: isButtonEnabled(findCheckAnswerButton()),
      actualTex: domTex,
      verified: isMathQuillOutputValid(domTex, latex),
      method: 'mqTextarea'
    };
  }

  async function syncReactExpressionProps(mqEl, latex) {
    let f = getReactFiber(mqEl);
    let invoked = false;

    for (let depth = 0; f && depth < 35; depth++, f = f.return) {
      const p = f.memoizedProps;
      const sn = f.stateNode;

      // Desktop MathInput & Mobile KeypadInput signatures (on Android Mobile, p.value may start undefined!)
      if (
        p &&
        typeof p.onChange === 'function' &&
        (typeof p.value === 'string' ||
          'keypadElement' in p ||
          'buttonSets' in p ||
          'convertDotToTimes' in p ||
          'extraKeys' in p)
      ) {
        try {
          p.onChange(latex, () => {});
          invoked = true;
          await sleep(60);
          if (isButtonEnabled(findCheckAnswerButton())) return true;
        } catch (_) {}
      }

      if (sn && typeof sn === 'object' && !(sn instanceof Element)) {
        if (typeof sn.handleChange === 'function') {
          try {
            sn.handleChange(latex, () => {});
            invoked = true;
            await sleep(50);
          } catch (_) {}
        }
        if (typeof sn.changeAndTrack === 'function') {
          try {
            sn.changeAndTrack({ value: latex });
            invoked = true;
            await sleep(60);
            if (isButtonEnabled(findCheckAnswerButton())) return true;
          } catch (_) {}
        }
        if (typeof sn.insert === 'function' && !isButtonEnabled(findCheckAnswerButton())) {
          try {
            sn.insert(latex);
            invoked = true;
            await sleep(60);
            if (isButtonEnabled(findCheckAnswerButton())) return true;
          } catch (_) {}
        }
      }
    }
    return invoked && isButtonEnabled(findCheckAnswerButton());
  }

  async function fillAnswer({ latex, keystrokes, forceDirectLatex = false }) {
    const root = findQuestionRoot();
    const mqEl = Array.from(root.querySelectorAll('.mq-editable-field')).find(
      (el) => isVisible(el) && !isInsideHintArea(el)
    );

    if (mqEl) {
      simulateHumanFocusAndClick(mqEl);
      await sleep(90);

      // Layer 1: MathField / MathWrapper instance (direct AST + verified readback!)
      const mf = findMathFieldInstance(mqEl);
      let l1 = null;
      if (mf) {
        l1 = await typeViaMathFieldInstance(mf, mqEl, latex, keystrokes, forceDirectLatex);
      }

      if (!isButtonEnabled(findCheckAnswerButton()) || (l1 && !l1.verified)) {
        await syncReactExpressionProps(mqEl, latex);
      }

      const checkAfterL1 = isButtonEnabled(findCheckAnswerButton());
      const texAfterL1 = (mf ? readMathFieldTex(mf) : '') || decodeMathQuillDom(mqEl);
      if (checkAfterL1 && (!texAfterL1 || isMathQuillOutputValid(texAfterL1, latex))) {
        return {
          ok: true,
          method: l1?.method || 'mathField+sync',
          checkEnabled: true,
          actualTex: texAfterL1,
          verified: true
        };
      }

      // Layer 2: MathQuill hidden textarea (exact LaTeX paste + fixed Method-D keystrokes + DOM readback!)
      const l2 = await typeViaMathQuillTextarea(mqEl, latex, keystrokes);
      if (!isButtonEnabled(findCheckAnswerButton()) || !l2.verified) {
        await syncReactExpressionProps(mqEl, latex);
      }

      const enabled = isButtonEnabled(findCheckAnswerButton());
      const finalTex = (mf ? readMathFieldTex(mf) : '') || decodeMathQuillDom(mqEl);
      return {
        ok: enabled,
        method: l2?.method || 'mqFallback',
        checkEnabled: enabled,
        actualTex: finalTex,
        verified: !finalTex || isMathQuillOutputValid(finalTex, latex)
      };
    }

    // Numeric input (supports Perseus input-with-examples, \frac/\dfrac, & Android IME!)
    const numInput = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input:not([type])'
      )
    ).find(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('.mq-textarea') &&
        !el.closest('#kav-auto-overlay')
    );

    if (numInput) {
      simulateHumanFocusAndClick(numInput);
      const cleanVal = String(latex)
        .replace(/\\(?:d|t)?frac\{(-?\d+)\}\{(\d+)\}/g, '$1/$2')
        .replace(/^\$+|\$+$/g, '')
        .trim();
      commitReactInputValue(numInput, cleanVal);
      await sleep(100);
      const enabled = isButtonEnabled(findCheckAnswerButton());
      return { ok: enabled, method: 'numericInput', checkEnabled: enabled, actualTex: cleanVal, verified: true };
    }

    return { ok: false, reason: 'Không tìm thấy ô nhập đáp án', checkEnabled: false };
  }

  async function selectRadioChoice({ choiceIndex }) {
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const target = radioButtons[choiceIndex];
    if (!target) return { ok: false };
    simulateHumanFocusAndClick(target);
    await sleep(120);
    return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  function getReactProps(el) {
    if (!el) return null;
    const keys = Object.keys(el);
    for (const k of keys) {
      if (k.startsWith('__reactProps$')) {
        return el[k];
      }
    }
    return null;
  }

  async function triggerReactClick({ token, sendEnter = false }) {
    const el = token ? document.querySelector(`[data-kav-click-target="${token}"]`) : null;
    if (!el) return { ok: false, reason: 'Target element disappeared (likely already clicked)' };

    try {
      if (typeof el.focus === 'function') el.focus();
      simulateHumanFocusAndClick(el);
    } catch (_) {}

    const fakeEvent = {
      type: 'click',
      bubbles: true,
      cancelable: true,
      button: 0,
      buttons: 1,
      detail: 1,
      isTrusted: true,
      target: el,
      currentTarget: el,
      nativeEvent: new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      preventDefault() {},
      stopPropagation() {},
      isDefaultPrevented: () => false,
      isPropagationStopped: () => false,
      persist() {}
    };

    let invoked = false;

    // 1. Direct __reactProps$ on DOM node
    const directProps = getReactProps(el);
    if (directProps) {
      if (typeof directProps.onClick === 'function') {
        try {
          directProps.onClick(fakeEvent);
          invoked = true;
        } catch (_) {}
      }
      if (!invoked && typeof directProps.onPress === 'function') {
        try {
          directProps.onPress(fakeEvent);
          invoked = true;
        } catch (_) {}
      }
    }

    // 2. Walk up React Fiber up to 6 ancestors for Wonder Blocks Button / Pressable handlers
    if (!invoked) {
      let f = getReactFiber(el);
      for (let d = 0; f && d < 7; d++, f = f.return) {
        const mp = f.memoizedProps;
        if (!mp) continue;
        if (typeof mp.onClick === 'function') {
          try {
            mp.onClick(fakeEvent);
            invoked = true;
            break;
          } catch (_) {}
        }
        if (typeof mp.onPress === 'function') {
          try {
            mp.onPress(fakeEvent);
            invoked = true;
            break;
          } catch (_) {}
        }
      }
    }

    // 3. Optional Enter key backup (Perseus natively binds Enter to Check / Next)
    if (sendEnter) {
      const enterTarget = document.activeElement || el;
      for (const type of ['keydown', 'keypress', 'keyup']) {
        enterTarget.dispatchEvent(
          new KeyboardEvent(type, {
            key: 'Enter',
            code: 'Enter',
            keyCode: 13,
            which: 13,
            bubbles: true,
            cancelable: true
          })
        );
      }
    }

    await sleep(80);
    return { ok: true, invoked };
  }

  async function selectMultipleRadios({ choiceIndices = [] }) {
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const wantSet = new Set(choiceIndices);
    // First uncheck any pressed choice that should NOT be selected, then press desired ones
    for (let i = 0; i < radioButtons.length; i++) {
      const btn = radioButtons[i];
      const pressed = btn.getAttribute('aria-pressed') === 'true' || btn.getAttribute('aria-checked') === 'true';
      if (pressed && !wantSet.has(i)) {
        simulateHumanFocusAndClick(btn);
        await sleep(120);
      }
    }
    for (const idx of choiceIndices) {
      const btn = radioButtons[idx];
      if (!btn) continue;
      const pressed = btn.getAttribute('aria-pressed') === 'true' || btn.getAttribute('aria-checked') === 'true';
      if (!pressed) {
        simulateHumanFocusAndClick(btn);
        await sleep(180);
      }
    }
    return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  async function fillMultiWidgets({ inputs = [], choiceIndex = -1, choiceIndices = null }) {
    const root = findQuestionRoot();
    const textInputs = Array.from(
      root.querySelectorAll(
        'input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"], input:not([type])'
      )
    ).filter(
      (el) =>
        isVisible(el) &&
        !isInsideHintArea(el) &&
        !el.closest('.mq-textarea') &&
        !el.closest('#kav-auto-overlay')
    );

    for (let i = 0; i < inputs.length && i < textInputs.length; i++) {
      const inp = textInputs[i];
      const val = String(inputs[i]);
      simulateHumanFocusAndClick(inp);
      commitReactInputValue(inp, val);
      await sleep(140);
    }

    if (Array.isArray(choiceIndices) && choiceIndices.length > 0) {
      await selectMultipleRadios({ choiceIndices });
    } else if (choiceIndex >= 0) {
      await selectRadioChoice({ choiceIndex });
    }

    await sleep(120);
    return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
  }

  function isStepCounterString(s) {
    const t = String(s || '').trim();
    if (!t) return true;
    if (/^\(?\s*\d+\s+\/\s+\d+\s*\)?$/.test(t)) return true;
    const m = t.match(/^\(?\s*(\d+)\s*\/\s*(\d+)\s*\)?$/);
    if (m && m[1] === m[2]) return true;
    return false;
  }

  function stripHintStepLabels(text) {
    return String(text || '')
      // Strip leading step indicator like "3 / 3", "3/3", "(3/3)" at start of hint or line
      .replace(/(?:^|\n)\s*\(?\d+\s*\/\s*\d+\)?(?=\s|$)/g, ' ')
      // Strip spaced step indicators like "1 / 3", "2 / 3", "3 / 3" anywhere
      .replace(/\b\d+\s+\/\s+\d+\b/g, ' ')
      .trim();
  }

  function cleanExtractedConclusionLatex(rawRhs) {
    let rhs = String(rawRhs || '')
      .replace(/^\$+|\$+$/g, '')
      .replace(/\\displaystyle\b/g, '')
      .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
      // Strip trailing "+ C" / "+ c" / "+ hằng số"
      .replace(/\+\s*(?:\\text\{\s*C\s*\}|\\mathrm\{\s*C\s*\}|C)\b.*$/i, '')
      .replace(/[.,;!?]+$/g, '')
      .trim();

    // Normalize fractional exponents like x^{5/4} -> x^{\frac{5}{4}} for MathQuill compatibility
    rhs = rhs.replace(/\^\{\s*([+-]?\d+)\s*\/\s*(\d+)\s*\}/g, '^{\\frac{$1}{$2}}');
    rhs = rhs.replace(/\s+/g, ' ').trim();

    // If plain numeric with comma decimal & trailing Vietnamese words (e.g. "0,24 (làm tròn...)"), extract the number
    if (!/[\\xtya-zA-Z^]/.test(rhs.replace(/\([^)]*\)/g, '').trim())) {
      const numOnly = rhs.match(/^([+-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/);
      if (numOnly) {
        rhs = numOnly[1].replace(',', '.').replace(/\s+/g, '');
      }
    }

    if (!rhs || isStepCounterString(rhs) || /\\frac\{\s*\}\{\s*\}/.test(rhs)) return '';
    return rhs;
  }

  async function selectDropdownOption({ optionIndex = 0, optionText = '' } = {}) {
    const root = findQuestionRoot();
    const sel = Array.from(root.querySelectorAll('select.perseus-dropdown, select')).find(
      (el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay')
    );
    if (sel) {
      const opts = Array.from(sel.options || []);
      let targetIdx = -1;
      if (optionText) {
        const want = optionText.trim().toLowerCase();
        targetIdx = opts.findIndex((o) => (o.textContent || '').trim().toLowerCase().includes(want));
      }
      if (targetIdx === -1) {
        const validOpts = opts.map((o, i) => ({ o, i })).filter(({ o }) => o.value && !/chọn|select/i.test(o.textContent || ''));
        targetIdx = validOpts[optionIndex]?.i ?? 1;
      }
      if (targetIdx >= 0 && targetIdx < opts.length) {
        sel.selectedIndex = targetIdx;
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(140);
        return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }

    const comboBtn = Array.from(
      root.querySelectorAll('button[role="combobox"], [data-testid*="dropdown"] button')
    ).find((el) => isVisible(el) && !isInsideHintArea(el) && !el.closest('#kav-auto-overlay'));
    if (comboBtn) {
      simulateHumanFocusAndClick(comboBtn);
      await sleep(260);
      const menuItems = Array.from(
        document.querySelectorAll('[role="option"], [role="menuitem"], [role="listbox"] li, [role="listbox"] button')
      ).filter(isVisible);
      let pick = null;
      if (optionText) {
        const want = optionText.trim().toLowerCase();
        pick = menuItems.find((m) => (m.innerText || m.textContent || '').trim().toLowerCase().includes(want));
      }
      if (!pick) pick = menuItems[optionIndex] || menuItems[0];
      if (pick) {
        simulateHumanFocusAndClick(pick);
        await sleep(180);
        return { ok: true, checkEnabled: isButtonEnabled(findCheckAnswerButton()) };
      }
    }
    return { ok: false };
  }

  function extractHintBlockCleanText(block) {
    if (!block) return '';
    // Read `.perseus-renderer` inside `.perseus-hint-renderer` so `<span class="perseus-hint-label">1 / 3</span>` is NEVER included!
    const inner = block.querySelector?.('.perseus-renderer') || block;
    const raw = inner.innerText || inner.textContent || '';
    return stripHintStepLabels(raw);
  }

  function extractHintBlockMathSpans(block) {
    if (!block) return [];
    const inner = block.querySelector?.('.perseus-renderer') || block;
    const out = [];
    for (const sp of Array.from(inner.querySelectorAll('.mathjax-wrapper, .katex, mjx-container'))) {
      if (sp.closest?.('.perseus-hint-label')) continue;
      if (sp.tagName?.toLowerCase() === 'mjx-container' && sp.closest?.('.mathjax-wrapper')) continue;
      const t = extractSingleMathSpanLatex(sp);
      if (t && !isStepCounterString(t)) out.push(t);
    }
    return out;
  }

  function normalizeTextForHintMatch(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\\displaystyle|\\left|\\right|\\text\{|\}/g, ' ')
      .replace(/\$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractDomMarkedCorrectChoices(choices) {
    if (!Array.isArray(choices) || choices.length < 2) return [];
    const root = findQuestionRoot();
    const radioButtons = findQuestionRadioButtons(root);

    const marked = [];
    radioButtons.forEach((btn, idx) => {
      if (idx >= choices.length) return;
      const li = btn.closest('li, [role="listitem"], label, [class*="choice"]') || btn.parentElement || btn;
      const ariaBag = [
        btn.getAttribute('aria-label') || '',
        li.getAttribute('aria-label') || '',
        ...Array.from(li.querySelectorAll('[aria-label], [data-testid], svg title')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('data-testid') || ''} ${n.textContent || ''}`
        )
      ].join(' ').toLowerCase();

      const isExplicitlyCorrect =
        (/(?:đúng|chính xác|\bcorrect\b)/i.test(ariaBag) && !/không đúng|chưa chính xác|incorrect|wrong/i.test(ariaBag)) ||
        Boolean(li.querySelector('[data-testid*="correct-choice"], [class*="correct-choice"]'));
      if (isExplicitlyCorrect) marked.push(idx);
    });
    return marked;
  }

  function collectVisibleHintSteps() {
    let hintBlocks = Array.from(document.querySelectorAll('.perseus-hint-renderer')).filter(isVisible);
    if (hintBlocks.length === 0) {
      hintBlocks = Array.from(
        document.querySelectorAll('.perseus-hints-renderer > div, [data-testid="hint-renderer"], [data-testid*="perseus-hint"]')
      ).filter(isVisible);
    }
    hintBlocks = hintBlocks.filter((el) => {
      if (el.tagName === 'BUTTON' || el.getAttribute?.('role') === 'button') return false;
      const txt = extractHintBlockCleanText(el);
      if (isStepCounterString(txt) && !el.querySelector?.('.mathjax-wrapper, .katex, mjx-container')) return false;
      return Boolean(txt) || Boolean(el.querySelector?.('.mathjax-wrapper, .katex, mjx-container'));
    });

    const hintSteps = hintBlocks.map((blk) => {
      const txt = extractHintBlockCleanText(blk);
      const math = extractHintBlockMathSpans(blk);
      if (txt && math.length > 0 && !math.every((m) => txt.includes(m))) {
        return `${txt} [${math.join(' ; ')}]`;
      }
      return txt || math.join(' ; ');
    }).filter(Boolean);

    return { hintBlocks, hintSteps };
  }

  /**
   * Universal All-Widget Hint Conclusion Extractor (v7.1):
   *  - Explicitly ignores `<span class="perseus-hint-label">1 / 3</span>`
   *  - ALWAYS captures `hintSteps` (all revealed KAV solution steps) for the Wrong-Question Notebook!
   *  - Supports expression/numeric (with OR without `=`), single radio, multi-select radio, dropdown, and multi-widget!
   */
  function extractHintConclusion(payload = {}) {
    const widgetType = payload?.widgetType || 'expression';
    const choices = Array.isArray(payload?.choices) ? payload.choices : [];
    const multipleSelect = Boolean(payload?.multipleSelect || widgetType === 'multi_radio');
    const dropdownOptions = Array.isArray(payload?.dropdownOptions) ? payload.dropdownOptions : [];
    const inputCount = Number(payload?.inputCount) || 1;

    const { hintBlocks, hintSteps } = collectVisibleHintSteps();
    const allHintsText = hintSteps.join('\n');

    // Check if Khan Academy directly highlighted the correct choice(s) in DOM after clicking "Gợi ý"
    if (choices.length >= 2) {
      const domMarked = extractDomMarkedCorrectChoices(choices);
      if (domMarked.length > 0) {
        if (multipleSelect) {
          return {
            ok: true,
            kind: 'multi_choice_contents',
            choiceIndices: domMarked,
            contents: domMarked.map((i) => choices[i].content || choices[i].latex || choices[i].text),
            source: 'dom-marked',
            hintSteps,
            allHintsText
          };
        }
        const ci = domMarked[0];
        return {
          ok: true,
          kind: 'choice_content',
          choiceIndex: ci,
          content: choices[ci].content || choices[ci].latex || choices[ci].text,
          source: 'dom-marked',
          hintSteps,
          allHintsText
        };
      }
    }

    if (hintBlocks.length === 0) return { ok: false, hintSteps: [], allHintsText: '' };

    const lastHint = hintBlocks[hintBlocks.length - 1];
    const rawHintText = extractHintBlockCleanText(lastHint);
    const hintMath = extractHintBlockMathSpans(lastHint);
    const allHintMath = hintBlocks.flatMap(extractHintBlockMathSpans);

    // A. Multi-Widget (multiple numeric inputs + radio conclusion, e.g. 5-part Ch4)
    if (widgetType === 'multi_widget' && inputCount >= 2) {
      const extractedVals = [];
      for (const m of allHintMath) {
        if (!m.includes('=')) continue;
        const parts = m.split('=');
        const rhs = cleanExtractedConclusionLatex(parts[parts.length - 1]);
        if (rhs && /^[+-]?\d+(?:\.\d+)?$|^\\frac\{-?\d+\}\{\d+\}$|^-?\d+\/\d+$/.test(rhs)) {
          const plain = rhs.replace(/\\frac\{(-?\d+)\}\{(\d+)\}/, '$1/$2');
          if (extractedVals[extractedVals.length - 1] !== plain) extractedVals.push(plain);
        }
      }
      let radioIdx = -1;
      if (choices.length >= 2) {
        const lt = rawHintText.toLowerCase();
        const isYes = /(?:đúng|có|độc lập)/i.test(lt) && !/không độc lập|phụ thuộc|sai/i.test(lt);
        const isNo = /không độc lập|phụ thuộc|sai|không/i.test(lt);
        if (isYes) radioIdx = choices.findIndex((c) => /(?:đúng|có|độc lập)/i.test(c.text || c.content || '') && !/không/i.test(c.text || ''));
        else if (isNo) radioIdx = choices.findIndex((c) => /không|sai|phụ thuộc/i.test(c.text || c.content || ''));
      }
      if (extractedVals.length >= Math.min(2, inputCount)) {
        return {
          ok: true,
          kind: 'multi_widget',
          inputs: extractedVals.slice(-inputCount),
          choiceIndex: radioIdx,
          rawHintText,
          hintSteps,
          allHintsText
        };
      }
    }

    // B. Dropdown matching against revealed final hint
    if (widgetType === 'dropdown' && dropdownOptions.length >= 2) {
      const low = rawHintText.toLowerCase();
      let bestOpt = -1, bestLen = 0;
      dropdownOptions.forEach((opt, i) => {
        const oLow = opt.trim().toLowerCase();
        if (oLow.length >= 2 && low.includes(oLow) && oLow.length > bestLen) {
          bestLen = oLow.length;
          bestOpt = i;
        }
      });
      if (bestOpt !== -1) {
        return { ok: true, kind: 'dropdown', optionIndex: bestOpt, optionText: dropdownOptions[bestOpt], rawHintText, hintSteps, allHintsText };
      }
    }

    // C. Radio & Multi-Select Radio matching against final hint conclusion!
    if ((widgetType === 'radio' || choices.length >= 2) && choices.length >= 2) {
      const normLast = normalizeTextForHintMatch(rawHintText + ' ' + hintMath.join(' '));
      const matchedIndices = [];

      const scores = choices.map((ch, idx) => {
        const chTex = normalizeForMatch(ch.latex || ch.content || '');
        const chTxt = normalizeTextForHintMatch(ch.text || ch.content || '');
        let score = 0;

        for (const hm of hintMath) {
          const hmNorm = normalizeForMatch(hm);
          const hmRhs = hm.includes('=') ? normalizeForMatch(hm.split('=').pop()) : hmNorm;
          if (chTex && (hmNorm === chTex || hmRhs === chTex)) score += 20;
          else if (chTex.length >= 3 && (hmNorm.includes(chTex) || chTex.includes(hmRhs) && hmRhs.length >= 3)) score += 10;
        }

        if (chTxt.length >= 3 && normLast.includes(chTxt)) {
          score += 18 + Math.min(10, chTxt.length / 4);
        } else if (chTxt.length >= 6) {
          const words = chTxt.split(/\s+/).filter((w) => w.length >= 2);
          const criticalAntonyms = ['nghịch', 'đồng', 'không', 'sai', 'đúng', 'đại', 'tiểu', 'lớn', 'nhỏ', 'âm', 'dương', 'phụ', 'độc'];
          const missingCritical = words.some((w) => criticalAntonyms.includes(w) && !normLast.includes(w));
          const hits = words.filter((w) => normLast.includes(w)).length;
          if (!missingCritical && words.length > 0 && hits / words.length >= 0.85) {
            score += Math.round((hits / words.length) * 12);
          }
        }
        return { idx, score };
      });

      if (multipleSelect) {
        const hasExact = scores.some((sc) => sc.score >= 16);
        const minThreshold = hasExact ? 16 : 10;
        for (const sc of scores) {
          if (sc.score >= minThreshold) matchedIndices.push(sc.idx);
        }
        if (matchedIndices.length > 0) {
          return {
            ok: true,
            kind: 'multi_choice_contents',
            choiceIndices: matchedIndices,
            contents: matchedIndices.map((i) => choices[i].content || choices[i].latex || choices[i].text),
            rawHintText,
            hintSteps,
            allHintsText
          };
        }
      } else {
        scores.sort((a, b) => b.score - a.score);
        if (scores[0] && scores[0].score >= 8 && (!scores[1] || scores[0].score > scores[1].score)) {
          const ci = scores[0].idx;
          return {
            ok: true,
            kind: 'choice_content',
            choiceIndex: ci,
            content: choices[ci].content || choices[ci].latex || choices[ci].text,
            rawHintText,
            hintSteps,
            allHintsText
          };
        }
      }
    }

    // D. Single Expression / Numeric Input extraction (Priority 1: equation `... = <RHS>`, Priority 2: final math span without `=`)
    for (let i = hintMath.length - 1; i >= 0; i--) {
      const expr = stripHintStepLabels(hintMath[i]);
      if (!expr.includes('=')) continue;
      const parts = expr.split('=');
      const candidateRhs = cleanExtractedConclusionLatex(parts[parts.length - 1]);
      if (candidateRhs && !candidateRhs.includes('\\int')) {
        return { ok: true, kind: 'input', latex: candidateRhs, rawHintText, hintSteps, allHintsText };
      }
      if (i + 1 < hintMath.length) {
        const nextSpanRhs = cleanExtractedConclusionLatex(hintMath[i + 1]);
        if (nextSpanRhs && !nextSpanRhs.includes('\\int')) {
          return { ok: true, kind: 'input', latex: nextSpanRhs, rawHintText, hintSteps, allHintsText };
        }
      }
    }

    if (hintMath.length > 0 && rawHintText.includes('=')) {
      const lastSpanRhs = cleanExtractedConclusionLatex(hintMath[hintMath.length - 1]);
      if (lastSpanRhs && !lastSpanRhs.includes('\\int')) {
        return { ok: true, kind: 'input', latex: lastSpanRhs, rawHintText, hintSteps, allHintsText };
      }
    }

    if (rawHintText.includes('=')) {
      const eqParts = rawHintText.split('=');
      const textRhs = cleanExtractedConclusionLatex(eqParts[eqParts.length - 1]);
      if (textRhs) {
        return { ok: true, kind: 'input', latex: textRhs, rawHintText, hintSteps, allHintsText };
      }
    }

    // Priority 2 (NO `=` sign!): e.g. "Vậy giá trị lớn nhất của hàm số là $5$." or "Kết luận: $-\frac{3}{2}$"
    if (hintMath.length > 0 && /(?:vậy|kết luận|đáp án|kết quả|bằng|là)(?=\s|$|[:.,;])/i.test(rawHintText)) {
      const lastMath = cleanExtractedConclusionLatex(hintMath[hintMath.length - 1]);
      if (lastMath && !lastMath.includes('\\int')) {
        return { ok: true, kind: 'input', latex: lastMath, rawHintText, hintSteps, allHintsText };
      }
    }

    // Priority 3: Standalone conclusion number in Vietnamese prose (e.g. "Vậy kết quả là 0,25.")
    const proseNumM = rawHintText.match(/(?:vậy|kết luận|đáp án|kết quả|giá trị(?: lớn nhất| nhỏ nhất)?|xác suất)[^.\n]*?(?:là|bằng|:)\s*([+-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?)/i);
    if (proseNumM) {
      const numCleaned = cleanExtractedConclusionLatex(proseNumM[1]);
      if (numCleaned) {
        return { ok: true, kind: 'input', latex: numCleaned, rawHintText, hintSteps, allHintsText };
      }
    }

    return { ok: false, rawHintText, hintSteps, allHintsText };
  }

  // =========================================================================
  // 3. KAV-Verified 100% Video Engine (Default 2x Muted + Real KAV Progress)
  // =========================================================================
  let ytTelemetry = {
    iframeSrc: '',
    currentTime: 0,
    duration: 0,
    playerState: -1, // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering
    lastUpdateTs: 0
  };

  window.addEventListener('message', (event) => {
    if (!event.origin || (!event.origin.includes('youtube.com') && !event.origin.includes('youtube-nocookie.com'))) {
      return;
    }
    try {
      const msg = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      if (!msg) return;
      if (msg.event === 'infoDelivery' && msg.info) {
        if (typeof msg.info.currentTime === 'number') ytTelemetry.currentTime = msg.info.currentTime;
        if (typeof msg.info.duration === 'number' && msg.info.duration > 0) ytTelemetry.duration = msg.info.duration;
        if (typeof msg.info.playerState === 'number') ytTelemetry.playerState = msg.info.playerState;
        ytTelemetry.lastUpdateTs = Date.now();
      } else if (msg.event === 'onStateChange' && typeof msg.info === 'number') {
        ytTelemetry.playerState = msg.info;
        ytTelemetry.lastUpdateTs = Date.now();
      }
    } catch (_) {}
  });

  // Use non-colliding channel ID 97531 so we NEVER overwrite Khan Academy's own YT.Player (id: 1)!
  function sendYtCommand(iframe, func, args = []) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'listening', id: 97531, channel: 'widget' }),
        '*'
      );
      iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args, id: 97531, channel: 'widget' }),
        '*'
      );
    } catch (_) {}
  }

  function findKhanYtPlayerInstance(ytIframe) {
    const startNodes = [
      ytIframe,
      ytIframe?.parentElement,
      document.querySelector('[data-testid*="video-player"], .ka-video-player')
    ].filter(Boolean);

    for (const start of startNodes) {
      let f = getReactFiber(start);
      for (let depth = 0; f && depth < 32; depth++, f = f.return) {
        const sn = f.stateNode;
        const p = f.memoizedProps;
        for (const cand of [sn?.player, sn?._player, sn?.ytPlayer, p?.player]) {
          if (
            cand &&
            typeof cand === 'object' &&
            typeof cand.getCurrentTime === 'function' &&
            typeof cand.playVideo === 'function'
          ) {
            return cand;
          }
        }
      }
    }
    return null;
  }

  function detectKavLoggedIn() {
    try {
      const loginEl = document.querySelector('#login-or-signup');
      if (loginEl && isVisible(loginEl)) return false;
      const loginLink = Array.from(document.querySelectorAll('header a[href*="/login"], nav a[href*="/login"]')).find(isVisible);
      if (loginLink) return false;
      if (window.KA && (window.KA._userProfileData || window.KA.kaid)) return true;
      if (document.querySelector('header a[href*="/profile/"], [data-testid*="user-dropdown"], [data-testid="header-profile-button"]')) {
        return true;
      }
    } catch (_) {}
    return true;
  }

  function checkFiberCompletionStatus(el, maxDepth = 18) {
    let f = getReactFiber(el);
    for (let d = 0; f && d < maxDepth; d++, f = f.return) {
      for (const obj of [f.memoizedProps, f.memoizedState]) {
        if (!obj || typeof obj !== 'object') continue;
        for (const sub of [obj, obj.progress, obj.userProgress, obj.videoProgress, obj.item, obj.contentItem]) {
          if (!sub || typeof sub !== 'object') continue;
          const st = String(sub.completionStatus || sub.status || sub.progressStatus || '').toUpperCase();
          if (
            sub.completed === true ||
            sub.isCompleted === true ||
            sub.complete === true ||
            st === 'COMPLETE' ||
            st === 'COMPLETED'
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  function checkKavSidebarAndPageCompletion(slug) {
    if (!slug) return { completed: false, source: '' };

    // 1. Check active video link in sidebar / lesson list
    const anchors = Array.from(document.querySelectorAll(`a[href*="/v/${slug}"]`));
    for (const a of anchors) {
      // Exclude "Nội dung kế tiếp" or unrelated footer links
      const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
      if (rawTxt.includes('nội dung kế tiếp')) continue;

      // Check aria-labels, SVG titles, and sr-only status spans inside the sidebar link
      const labelBag = [
        a.getAttribute('aria-label') || '',
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.textContent || ''}`
        )
      ]
        .join(' ')
        .toLowerCase();

      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|đang tiến hành|not completed|not started|in progress/i.test(labelBag);
      const hasPos = /(?:đã hoàn thành|đã xem|\bcompleted\b)/i.test(labelBag);
      if (hasPos && !hasNeg) {
        return { completed: true, source: 'sidebar-dom' };
      }

      if (checkFiberCompletionStatus(a, 14)) {
        return { completed: true, source: 'sidebar-fiber' };
      }
    }

    // 2. Check main video container React Fiber props
    const mainVideoArea = document.querySelector('iframe.ka-player-iframe, [data-testid*="video"], main h1');
    if (mainVideoArea && checkFiberCompletionStatus(mainVideoArea, 26)) {
      return { completed: true, source: 'video-fiber' };
    }

    return { completed: false, source: '' };
  }

  async function videoControl({ mute = true, playbackRate = 2.0, forceReplay = false } = {}) {
    const targetRate = Number(playbackRate) > 0 ? Number(playbackRate) : 2.0;
    const slug = getCurrentVideoSlug();
    const isLoggedIn = detectKavLoggedIn();

    // 1. MUST click Khan Academy's cover Play button FIRST (aria-label*="Phát" / Play) so KA mounts VideoProgressLogger!
    const playOverlayBtn = Array.from(
      document.querySelectorAll(
        'button[data-testid="video-play-button"], button[data-testid*="play"], main button[aria-label*="Phát"], main button[aria-label*="Play"], main [role="button"][aria-label*="Phát"], main [role="button"][aria-label*="Play"]'
      )
    ).find((b) => {
      if (!isVisible(b)) return false;
      const aria = (b.getAttribute('aria-label') || '').toLowerCase();
      // Exclude audio/comment buttons
      if (aria.includes('bình luận') || aria.includes('chia sẻ')) return false;
      return true;
    });

    if (playOverlayBtn) {
      simulateHumanFocusAndClick(playOverlayBtn);
      const rp = getReactProps(playOverlayBtn);
      if (rp && typeof rp.onClick === 'function') {
        try { rp.onClick({ preventDefault() {}, stopPropagation() {}, target: playOverlayBtn }); } catch (_) {}
      }
      await sleep(350);
    }

    // Helper to build unified KAV + YT telemetry result
    const buildVideoStatus = (cur, dur, playerState, rawEnded) => {
      const gqlRec = (slug && kavVideoProgressMap.get(slug)) || null;
      const domCheck = checkKavSidebarAndPageCompletion(slug);
      const kavCompleted = Boolean(gqlRec?.completed || domCheck.completed);
      const kavSec = Math.max(gqlRec?.secondsWatched || 0, kavCompleted && dur > 0 ? dur : 0);

      let kavPct = 0;
      if (kavCompleted) {
        kavPct = 100;
      } else if (dur > 0 && kavSec > 0) {
        kavPct = Math.min(99, Math.round((kavSec / (dur * 0.92)) * 100));
      } else if (!isLoggedIn && dur > 0) {
        kavPct = Math.min(99, Math.round((cur / dur) * 100));
      } else if (dur > 0 && cur > 0) {
        // Before first 10s GraphQL ping fires, show conservative KAV sync progress capped at 85%
        kavPct = Math.min(85, Math.round(((cur / targetRate) / Math.max(1, dur * 0.9)) * 100));
      }

      const ytEnded = Boolean(rawEnded || playerState === 0 || (dur > 6 && cur >= dur - 0.35));

      return {
        ok: true,
        hasVideo: true,
        slug,
        isLoggedIn,
        currentTime: cur,
        duration: dur,
        playerState,
        ytEnded,
        kavCompleted,
        kavCompletionSource: gqlRec?.completed ? 'graphql' : domCheck.source || '',
        kavSecondsWatched: kavSec,
        kavPct,
        pendingMutations: pendingVideoMutations,
        muted: Boolean(mute),
        playbackRate: targetRate,
        // Strictly require KAV 100% when logged in!
        ended: isLoggedIn ? kavCompleted && pendingVideoMutations === 0 : ytEnded
      };
    };

    // 2. Check HTML5 <video> if any (including iOS WebKit native inline video)
    const html5Vid = Array.from(document.querySelectorAll('video')).find(
      (v) => !v.dataset?.kavKeepAwake
    );
    if (html5Vid) {
      try {
        html5Vid.setAttribute('playsinline', '');
        html5Vid.setAttribute('webkit-playsinline', '');
        if (mute) {
          html5Vid.muted = true;
          html5Vid.volume = 0;
        }
        if (Math.abs((html5Vid.playbackRate || 1) - targetRate) > 0.05) {
          html5Vid.playbackRate = targetRate;
        }
        if (forceReplay) {
          html5Vid.currentTime = 0;
          await html5Vid.play();
        } else if (html5Vid.paused && !html5Vid.ended) {
          await html5Vid.play();
        }
      } catch (_) {}
      const dur = html5Vid.duration || 0;
      const cur = html5Vid.currentTime || 0;
      return buildVideoStatus(
        cur,
        dur,
        html5Vid.ended ? 0 : html5Vid.paused ? 2 : 1,
        html5Vid.ended
      );
    }

    // 3. Khan Academy YouTube IFrame Player (iframe.ka-player-iframe)
    const ytIframe = document.querySelector(
      'iframe[id^="video_"], iframe.ka-player-iframe, iframe[name="ka-player-iframe"], iframe[src*="youtube-nocookie.com/embed"], iframe[src*="youtube.com/embed"]'
    );
    if (!ytIframe) {
      return { ok: false, hasVideo: false };
    }

    // Ensure playsinline + autoplay attributes for iOS Safari & mobile WebViews
    try {
      const allowAttr = ytIframe.getAttribute('allow') || '';
      if (!allowAttr.includes('autoplay')) {
        ytIframe.setAttribute('allow', (allowAttr ? allowAttr + '; ' : '') + 'autoplay; encrypted-media');
      }
    } catch (_) {}

    if (ytTelemetry.iframeSrc !== ytIframe.src) {
      ytTelemetry = {
        iframeSrc: ytIframe.src,
        currentTime: 0,
        duration: 0,
        playerState: -1,
        lastUpdateTs: Date.now()
      };
    }

    // Prefer controlling KA's own YT.Player instance so KA's internal listeners get 100% of events
    const kaPlayer = findKhanYtPlayerInstance(ytIframe);
    if (kaPlayer) {
      try {
        if (mute) {
          if (typeof kaPlayer.mute === 'function') kaPlayer.mute();
          if (typeof kaPlayer.setVolume === 'function') kaPlayer.setVolume(0);
        }
        if (typeof kaPlayer.setPlaybackRate === 'function') {
          const curRate = typeof kaPlayer.getPlaybackRate === 'function' ? kaPlayer.getPlaybackRate() : 1;
          if (curRate !== targetRate) kaPlayer.setPlaybackRate(targetRate);
        }
        if (forceReplay && typeof kaPlayer.seekTo === 'function') {
          kaPlayer.seekTo(0, true);
          kaPlayer.playVideo();
        } else {
          const st = typeof kaPlayer.getPlayerState === 'function' ? kaPlayer.getPlayerState() : ytTelemetry.playerState;
          if (st !== 1 && st !== 3 && st !== 0) {
            kaPlayer.playVideo();
          }
        }
        const pCur = typeof kaPlayer.getCurrentTime === 'function' ? kaPlayer.getCurrentTime() : 0;
        const pDur = typeof kaPlayer.getDuration === 'function' ? kaPlayer.getDuration() : 0;
        const pState = typeof kaPlayer.getPlayerState === 'function' ? kaPlayer.getPlayerState() : ytTelemetry.playerState;
        if (pCur > 0) ytTelemetry.currentTime = pCur;
        if (pDur > 0) ytTelemetry.duration = pDur;
        if (typeof pState === 'number') ytTelemetry.playerState = pState;
      } catch (_) {}
    }

    // Always mirror mute + 2x + play via non-colliding postMessage (channel 97531)
    if (mute) {
      sendYtCommand(ytIframe, 'mute', []);
      sendYtCommand(ytIframe, 'setVolume', [0]);
    }
    sendYtCommand(ytIframe, 'setPlaybackRate', [targetRate]);

    if (forceReplay) {
      sendYtCommand(ytIframe, 'seekTo', [0, true]);
      sendYtCommand(ytIframe, 'playVideo', []);
      ytTelemetry.playerState = 1;
      ytTelemetry.currentTime = 0;
    } else if (ytTelemetry.playerState !== 1 && ytTelemetry.playerState !== 0 && ytTelemetry.playerState !== 3) {
      sendYtCommand(ytIframe, 'playVideo', []);
    } else {
      try {
        ytIframe.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: 97531, channel: 'widget' }),
          '*'
        );
      } catch (_) {}
    }

    const dur = ytTelemetry.duration || 0;
    const cur = ytTelemetry.currentTime || 0;
    return buildVideoStatus(cur, dur, ytTelemetry.playerState, ytTelemetry.playerState === 0);
  }

  /**
   * Clicks an actual in-page <a> link on Khan Academy (in sidebar or unit page) via React Router
   * so navigation happens smoothly IN-PLACE without switching tabs or full page reloads!
   */
  async function clickInPageItem({ targetUrl, targetSlug }) {
    const findMatchingAnchor = () => {
      const anchors = Array.from(document.querySelectorAll('a[href]')).filter(isVisible);
      // 1. Exact pathname match
      if (targetUrl) {
        try {
          const targetPath = new URL(targetUrl, location.origin).pathname;
          const exact = anchors.find((a) => {
            try { return new URL(a.href, location.origin).pathname === targetPath; } catch (_) { return false; }
          });
          if (exact) return exact;
        } catch (_) {}
      }
      // 2. Slug match
      if (targetSlug) {
        return anchors.find((a) => a.href.includes(`/${targetSlug}`));
      }
      return null;
    };

    let anchor = findMatchingAnchor();

    // If sidebar is collapsed on narrow/mobile viewport, open content-list-toggle first!
    if (!anchor) {
      const toggleBtn = document.querySelector('button[data-testid="content-list-toggle"]');
      if (toggleBtn && isVisible(toggleBtn)) {
        simulateHumanFocusAndClick(toggleBtn);
        await sleep(500);
        anchor = findMatchingAnchor();
      }
    }

    if (!anchor) return { ok: false, clickedInDom: false };

    try {
      anchor.removeAttribute('target'); // Guarantee never opens a new tab!
      anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const prevOutline = anchor.style.outline;
      anchor.style.outline = '2px solid #10b981';
      setTimeout(() => { try { anchor.style.outline = prevOutline; } catch (_) {} }, 1200);
      await sleep(250);
      simulateHumanFocusAndClick(anchor);
      await sleep(150);
    } catch (_) {}

    return { ok: true, clickedInDom: true };
  }

  function ensureSidebarOpen(autoOpen = true) {
    const closeBtn = document.querySelector('button[data-testid="sidebar-close"], button[aria-label="Đóng danh sách nội dung"]');
    const sidebarGroup = document.querySelector('[role="group"][aria-label="Danh sách nội dung"]');
    const isOpen = Boolean(
      (closeBtn && isVisible(closeBtn)) ||
      (sidebarGroup && isVisible(sidebarGroup) && !sidebarGroup.closest('[role="dialog"]'))
    );
    if (isOpen) return { sidebarOpen: true, toggled: false };
    if (!autoOpen || window.innerWidth < 1024) return { sidebarOpen: false, toggled: false };

    const now = Date.now();
    if (now - lastSidebarToggleAttemptMs < 3500) return { sidebarOpen: false, toggled: false };
    const openBtn = document.querySelector(
      'button[data-testid="content-list-toggle"], button[aria-label*="Mở danh sách nội dung"], button[aria-label*="Open content list"]'
    );
    if (openBtn && isVisible(openBtn)) {
      lastSidebarToggleAttemptMs = now;
      simulateHumanFocusAndClick(openBtn);
      emitBridgeLog('DOM', '📂 Tự mở thanh Sidebar tiến độ KAV để theo dõi trạng thái 100%');
      return { sidebarOpen: true, toggled: true };
    }
    return { sidebarOpen: false, toggled: false };
  }

  function extractFiberItemProgress(el, maxDepth = 16) {
    let f = getReactFiber(el);
    for (let d = 0; f && d < maxDepth; d++, f = f.return) {
      for (const obj of [f.memoizedProps, f.memoizedState]) {
        if (!obj || typeof obj !== 'object') continue;
        for (const sub of [obj, obj.progress, obj.userProgress, obj.videoProgress, obj.exerciseProgress, obj.item, obj.contentItem, obj.skill]) {
          if (!sub || typeof sub !== 'object') continue;
          const st = String(sub.masteryStatus || sub.proficiency || sub.completionStatus || sub.status || sub.progressStatus || '').toUpperCase();
          const hasPct = typeof sub.percentComplete === 'number' || typeof sub.masteryPercentage === 'number';
          const explicitDone = sub.completed === true || sub.isCompleted === true || sub.complete === true;
          if (st || hasPct || explicitDone) {
            const rawPct =
              typeof sub.percentComplete === 'number'
                ? (sub.percentComplete <= 1 ? sub.percentComplete * 100 : sub.percentComplete)
                : typeof sub.masteryPercentage === 'number'
                  ? (sub.masteryPercentage <= 1 ? sub.masteryPercentage * 100 : sub.masteryPercentage)
                  : null;
            const norm = normalizeMasteryStatus(st, rawPct, explicitDone);
            if (norm.completed || norm.pct > 0 || norm.status !== 'UNSTARTED') {
              return norm;
            }
          }
        }
      }
    }
    return null;
  }

  /**
   * Reads real KAV progress & mastery % from:
   *  - Sidebar cells (`ul[data-testid="learnable-content-cells"] > li`, `[role="group"][aria-label="Danh sách nội dung"]`)
   *  - Mastery nav (`nav[aria-label*="Tinh thông"]`)
   *  - Top mastery header / banner (course & unit %!)
   *  - Passive GraphQL maps (`kavItemProgressMap`, `kavVideoProgressMap`, `kavArticleProgressMap`)
   */
  function readSidebarAndPageProgress() {
    const anchors = Array.from(document.querySelectorAll('a[href]')).filter((a) => {
      if (a.closest('#kav-auto-overlay')) return false;
      return /\/(e|v|a|quiz|test)\/[^/?#]+/.test(String(a.href || ''));
    });

    for (const a of anchors) {
      const m = String(a.href || '').match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
      if (!m) continue;
      const kind = m[1];
      const slug = m[2];
      const rawTxt = (a.innerText || a.textContent || '').replace(/\s+/g, ' ').trim();
      if (rawTxt.toLowerCase().includes('nội dung kế tiếp')) continue;

      const labelBag = [
        a.getAttribute('aria-label') || '',
        rawTxt,
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span, div')).slice(0, 30).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''}`
        )
      ].join(' ').replace(/\s+/g, ' ').trim();
      const low = labelBag.toLowerCase();

      // Parse explicit percentage (e.g. "Thành thạo • 100%", "Quen thuộc • 80%", "50%")
      const pctMatch = low.match(/(\d{1,3})\s*%/);
      const explicitPct = pctMatch ? Number(pctMatch[1]) : null;

      let statusStr = '';
      let domDone = false;
      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|chưa đọc|not completed|not started/i.test(low);
      if (/(?:thành thạo|\bmastered\b)/i.test(low) && !/chưa thành thạo/i.test(low)) {
        statusStr = 'MASTERED';
        domDone = true;
      } else if (/(?:đã làm được|\bproficient\b)/i.test(low)) {
        statusStr = 'PROFICIENT';
        domDone = true;
      } else if (/(?:quen thuộc|\bfamiliar\b)/i.test(low)) {
        statusStr = 'FAMILIAR';
      } else if (/(?:đã thử|đang tiến hành|\battempted\b|\bin progress\b)/i.test(low)) {
        statusStr = 'ATTEMPTED';
      } else if (/(?:đã hoàn thành|đã xem|đã đọc|\bcompleted\b)/i.test(low) && !hasNeg) {
        statusStr = 'COMPLETE';
        domDone = true;
      }

      // Check SVG fill / checkmark badge inside sidebar item (Khan Academy paints completed icons blue/green)
      const fiberProg = extractFiberItemProgress(a, 14);
      const domNorm = (statusStr || explicitPct !== null || domDone)
        ? normalizeMasteryStatus(statusStr, explicitPct, domDone)
        : null;

      const best = domNorm && fiberProg
        ? (domNorm.pct >= fiberProg.pct ? domNorm : fiberProg)
        : (domNorm || fiberProg);

      if (best && (best.completed || best.pct > 0 || best.status !== 'UNSTARTED')) {
        upsertKavItemProgress(slug, {
          kind,
          completed: best.completed,
          pct: best.pct,
          status: best.status,
          label: best.label,
          source: domNorm ? 'sidebar-dom' : 'sidebar-fiber'
        });
      }
    }

    // Read Course / Unit Mastery percentage banner from sidebar / mastery header
    let sidebarHeaderPct = kavCourseMasteryInfo.pct;
    const bannerNodes = Array.from(
      document.querySelectorAll(
        'aside [aria-label*="%"], aside h2, aside h3, nav[aria-label*="Tinh thông"] *, [data-testid*="mastery"], [aria-label*="tinh thông"]'
      )
    ).slice(0, 60);
    for (const el of bannerNodes) {
      if (el.closest('#kav-auto-overlay') || el.closest('a[href*="/e/"]')) continue;
      const t = `${el.getAttribute?.('aria-label') || ''} ${el.textContent || ''}`;
      const pm = t.match(/(\d{1,3})\s*%\s*(?:tinh thông|hoàn thành|mastered|thành thạo)/i) ||
                 t.match(/(?:tinh thông|mastered)[^0-9]{0,20}(\d{1,3})\s*%/i);
      if (pm) {
        sidebarHeaderPct = Math.min(100, Number(pm[1]));
        kavCourseMasteryInfo.pct = sidebarHeaderPct;
        kavCourseMasteryInfo.updatedAt = Date.now();
        break;
      }
    }

    const account = detectCurrentAccountIdentity();
    const cur = getCurrentItemSlugAndKind();
    const curProg = cur.slug ? kavItemProgressMap.get(cur.slug) || null : null;
    const progressBySlug = {};
    for (const [k, v] of kavItemProgressMap.entries()) {
      progressBySlug[k] = v;
    }

    return {
      ok: true,
      isLoggedIn: account.isLoggedIn,
      account,
      currentItem: cur,
      currentItemProgress: curProg,
      courseMastery: { ...kavCourseMasteryInfo, pct: sidebarHeaderPct },
      progressBySlug,
      completedSlugs: scanAllCompletedVideoSlugs()
    };
  }

  function extractCourseCatalogFromJson(json) {
    const items = [];
    const seen = new Set();
    const course = json?.data?.contentRoute?.listedPathData?.course;
    const units = Array.isArray(course?.unitChildren)
      ? course.unitChildren
      : Array.isArray(course?.units)
        ? course.units
        : [];
    if (!course || units.length === 0) return items;

    const addNode = (node, ch) => {
      if (!node || typeof node !== 'object') return;
      const rawUrl = node.urlWithinCurationNode || node.relativeUrl || node.url || '';
      const m = String(rawUrl).match(/\/(e|v|a|quiz|test)\/([^/?#]+)/);
      if (m) {
        const kind = m[1];
        const slug = m[2];
        const key = `${kind}:${slug}`;
        if (!seen.has(key)) {
          seen.add(key);
          const fullUrl = rawUrl.startsWith('http')
            ? rawUrl
            : `${location.origin}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
          const entry = {
            chapter: ch,
            kind,
            slug,
            contentId: node.id || '',
            progressKey: node.progressKey || '',
            title: node.translatedTitle || node.title || slug,
            url: fullUrl
          };
          items.push(entry);
          if (node.id) kavIdToMetaMap.set(node.id, entry);
          if (node.progressKey) {
            kavProgressKeyToSlug.set(node.progressKey, entry);
            kavIdToMetaMap.set(node.progressKey, entry);
          }
        }
      }
    };

    units.forEach((unit, uIdx) => {
      const ch = uIdx + 1;
      const walkChildren = (arr) => {
        if (!Array.isArray(arr)) return;
        for (const node of arr) {
          if (!node || typeof node !== 'object') continue;
          addNode(node, ch);
          if (Array.isArray(node.curatedChildren)) walkChildren(node.curatedChildren);
          if (Array.isArray(node.allOrderedChildren)) walkChildren(node.allOrderedChildren);
          if (Array.isArray(node.lessons)) walkChildren(node.lessons);
        }
      };
      walkChildren(unit.allOrderedChildren);
      walkChildren(unit.lessons);
    });

    if (Array.isArray(course.masterableExercises)) {
      for (const ex of course.masterableExercises) {
        if (!ex || typeof ex !== 'object') continue;
        const rawUrl = ex.urlWithinCurationNode || ex.relativeUrl || ex.url || '';
        const m = String(rawUrl).match(/\/(e|quiz|test)\/([^/?#]+)/);
        const slug = (m && m[2]) || ex.slug || '';
        if (!slug) continue;
        const meta = { slug, kind: (m && m[1]) || 'e', title: ex.translatedTitle || ex.title || slug };
        if (ex.id) kavIdToMetaMap.set(ex.id, meta);
        if (ex.progressKey) {
          kavProgressKeyToSlug.set(ex.progressKey, meta);
          kavIdToMetaMap.set(ex.progressKey, meta);
        }
      }
    }

    if (course.courseChallenge) {
      addNode(course.courseChallenge, 0);
    }
    return items;
  }

  function scanApolloCacheProgress() {
    try {
      const apollo = window.__APOLLO_CLIENT__ || window.apolloClient;
      if (!apollo || !apollo.cache) return 0;
      const rawCache = typeof apollo.cache.extract === 'function' ? apollo.cache.extract() : apollo.cache.data?.data;
      if (!rawCache || typeof rawCache !== 'object') return 0;
      harvestCatalogAndProgressFromGraphQL(rawCache, 'apollo-cache');
      return Object.keys(rawCache).length;
    } catch (_) {
      return 0;
    }
  }

  /**
   * Exhaustive Read-Only Full Course Scanner ("Quét cạn toàn khóa"):
   * Fetches ContentRouteCourseData + replays captured courseProgressQuery/unitProgressForSubject
   * + scans Apollo cache + live sidebar/page DOM so ALL chapters & ALL item kinds show real KAV %!
   */
  async function exhaustiveScanCourseProgress({ coursePath = '', resetBeforeScan = false } = {}) {
    const detectedCourseMatch = String(location.pathname || '').match(/^\/(math\/[^/?#]+)/);
    const targetPath = coursePath || (detectedCourseMatch ? detectedCourseMatch[1] : 'math/toan-lop-12-viet-nam');
    const doFetch = origFetchRef || window.fetch.bind(window);
    let catalogItems = kavCourseCatalogMap.get(targetPath) || [];
    let fetchedSources = [];

    // Re-detect account FIRST; if caller asked for authoritative refresh (manual scan / account switch), wipe stale RAM progress!
    detectCurrentAccountIdentity();
    if (resetBeforeScan) {
      kavItemProgressMap.clear();
      kavVideoProgressMap.clear();
      kavArticleProgressMap.clear();
      kavCourseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
    }

    // 1. Fetch complete course tree via public ContentRouteCourseData GET (fastly-cacheable!)
    // Also re-fetch when resetBeforeScan is requested so courseId, progressKey maps & user identity are fresh.
    let detectedCourseId = targetPath === 'math/toan-lop-12-viet-nam' ? 'x25f2cdba93ea2a96' : '';
    if (catalogItems.length === 0 || resetBeforeScan) {
      try {
        const tplUrl = capturedGqlTemplates.ContentRouteCourseData?.url || '';
        const hashM = tplUrl.match(/[?&]hash=(\d+)/);
        const pcvM = tplUrl.match(/[?&]pcv=([^&]+)/);
        const hash = hashM ? hashM[1] : '2095191866';
        const pcvParam = pcvM ? `&pcv=${pcvM[1]}` : '';
        const vars = encodeURIComponent(JSON.stringify({ path: targetPath, countryCode: 'VN' }));
        const gqlUrl = `/api/internal/graphql/ContentRouteCourseData?hash=${hash}&fastly_cacheable=persist_until_publish${pcvParam}&variables=${vars}&lang=vi&app=khanacademy`;
        const resp = await doFetch(gqlUrl, { credentials: 'include' });
        if (resp && resp.ok) {
          const json = await resp.json();
          const cid = json?.data?.contentRoute?.listedPathData?.course?.id;
          if (typeof cid === 'string' && cid) detectedCourseId = cid;
          const extracted = extractCourseCatalogFromJson(json);
          if (extracted.length > 0) {
            catalogItems = extracted;
            kavCourseCatalogMap.set(targetPath, extracted);
            fetchedSources.push(`ContentRouteCourseData(${extracted.length})`);
          }
          harvestCatalogAndProgressFromGraphQL(json, gqlUrl);
        }
      } catch (_) {}
    }

    // 2. Replay captured read-only user progress GraphQL templates (or fallback GET courseProgressQuery if logged in)
    let fetchedCourseProgress = false;
    for (const op of ['courseProgressQuery', 'unitProgressForSubject', 'SkillsToProficient_CourseProficiency']) {
      const tpl = capturedGqlTemplates[op];
      if (!tpl || !tpl.url) continue;
      try {
        const init = {
          method: tpl.method || 'POST',
          credentials: 'include',
          headers: tpl.headers || { 'content-type': 'application/json' }
        };
        if (tpl.body && init.method === 'POST') init.body = tpl.body;
        const resp = await doFetch(tpl.url, init);
        if (resp && resp.ok) {
          const json = await resp.json();
          harvestCatalogAndProgressFromGraphQL(json, tpl.url);
          harvestKavVideoProgressFromGraphQL(json, tpl.url);
          fetchedSources.push(op);
          if (op === 'courseProgressQuery') fetchedCourseProgress = true;
        }
      } catch (_) {}
    }
    if (!fetchedCourseProgress && detectedCourseId && detectKavLoggedIn()) {
      try {
        const vars = encodeURIComponent(JSON.stringify({ courseId: detectedCourseId }));
        const cpUrl = `/api/internal/graphql/courseProgressQuery?variables=${vars}&lang=vi&app=khanacademy`;
        const resp = await doFetch(cpUrl, { credentials: 'include' });
        if (resp && resp.ok) {
          const json = await resp.json();
          harvestCatalogAndProgressFromGraphQL(json, cpUrl);
          harvestKavVideoProgressFromGraphQL(json, cpUrl);
          fetchedSources.push('courseProgressQuery');
        }
      } catch (_) {}
    }

    // 3. Scan Apollo in-memory cache + current DOM / Sidebar / Mastery Nav
    const apolloCount = scanApolloCacheProgress();
    if (apolloCount > 0) fetchedSources.push(`apollo(${apolloCount})`);

    const live = readSidebarAndPageProgress();
    const authoritative = Boolean(
      resetBeforeScan ||
      fetchedSources.some((s) => /courseProgress|unitProgress|SkillsToProficient|apollo/i.test(s))
    );
    emitBridgeLog(
      'GQL',
      `🔍 Quét cạn [${targetPath}] (${live.account?.label || 'KAV'}): ${catalogItems.length} mục, ${Object.keys(live.progressBySlug).length} tiến độ KAV (${fetchedSources.join(', ') || 'DOM'})`
    );

    return {
      ...live,
      authoritative,
      coursePath: targetPath,
      catalogItems,
      fetchedSources,
      scannedAt: Date.now()
    };
  }

  /**
   * KAV-Verified Review Article Auto-Scroll Engine (`/a/`):
   * Scrolls the ACTUAL Khan Academy inner scroll container (`div[data-testid="article-renderer-scroll-container"]`),
   * NOT `window`, so KAV fires `POST /api/internal/graphql/updateUserArticleProgress` & `bigbingo/mark_conversions`!
   */
  async function articleControl({ stepFraction = 0.2, scrollToBottom = false } = {}) {
    const slug = getCurrentArticleSlug();
    const isLoggedIn = detectKavLoggedIn();
    const container =
      document.querySelector('[data-testid="article-renderer-scroll-container"]') ||
      document.querySelector('#content-library-content-panel [tabindex="0"]') ||
      document.querySelector('[data-testid="article-renderer"]') ||
      document.scrollingElement ||
      document.documentElement;

    if (!container) {
      return { ok: false, hasArticle: false, slug };
    }

    const isDocScroller = container === document.scrollingElement || container === document.documentElement || container === document.body;
    const maxScroll = Math.max(0, (container.scrollHeight || 0) - (container.clientHeight || window.innerHeight));
    const curTop = isDocScroller ? window.scrollY : container.scrollTop;

    let nextTop = curTop;
    if (scrollToBottom) {
      nextTop = maxScroll;
    } else if (maxScroll > 10) {
      const stepPx = Math.max(220, Math.round(maxScroll * Math.max(0.1, Math.min(0.4, stepFraction))));
      nextTop = Math.min(maxScroll, curTop + stepPx);
    }

    try {
      if (isDocScroller) {
        window.scrollTo({ top: nextTop, behavior: 'smooth' });
      } else {
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({ top: nextTop, behavior: 'smooth' });
        } else {
          container.scrollTop = nextTop;
        }
        // Dispatch scroll + wheel events so KA's reading observer immediately registers the scroll progress
        container.dispatchEvent(new Event('scroll', { bubbles: true }));
        container.dispatchEvent(new WheelEvent('wheel', { deltaY: 280, bubbles: true, cancelable: true }));
      }
    } catch (_) {}

    await sleep(320);
    const afterTop = isDocScroller ? window.scrollY : container.scrollTop;
    const scrollPct = maxScroll <= 10 ? 100 : Math.min(100, Math.round((afterTop / maxScroll) * 100));
    const atBottom = maxScroll <= 10 || afterTop >= maxScroll - 24 || scrollPct >= 97;

    // Check sidebar & GraphQL completion for this article
    const sb = readSidebarAndPageProgress();
    const artGql = (slug && kavArticleProgressMap.get(slug)) || { pingCount: 0, completed: false };
    const itemProg = (slug && kavItemProgressMap.get(slug)) || null;
    const sidebarCompleted = Boolean(itemProg?.completed);
    const kavCompleted = Boolean(artGql.completed || sidebarCompleted || (!isLoggedIn && atBottom));

    return {
      ok: true,
      hasArticle: true,
      slug,
      isLoggedIn,
      scrollTop: Math.round(afterTop),
      maxScroll: Math.round(maxScroll),
      scrollPct,
      atBottom,
      gqlPings: artGql.pingCount || 0,
      sidebarCompleted,
      kavCompleted,
      progressBySlug: sb.progressBySlug
    };
  }

  /**
   * Captures visible Graphie <img> or inline <svg> inside question root as base64 PNG (for multimodal Gemini API).
   */
  async function captureQuestionImage() {
    try {
      const root = findQuestionRoot();
      const img = Array.from(root.querySelectorAll('img')).find((el) => {
        if (!isVisible(el) || isInsideHintArea(el)) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 60 && r.height >= 40;
      });
      if (img && img.src) {
        const w = Math.min(760, Math.max(120, Math.round(img.naturalWidth || img.width || 400)));
        const h = Math.min(540, Math.max(90, Math.round((w * (img.naturalHeight || img.height || 300)) / Math.max(1, img.naturalWidth || img.width || 400))));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        try {
          const tmp = new Image();
          tmp.crossOrigin = 'anonymous';
          await new Promise((res, rej) => {
            tmp.onload = res;
            tmp.onerror = rej;
            tmp.src = img.src;
          });
          ctx.drawImage(tmp, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/png');
          return { ok: true, mimeType: 'image/png', base64: dataUrl.split(',')[1], alt: img.alt || '' };
        } catch (_) {
          // Cross-origin fallback: return URL & alt so caller still has metadata
          return { ok: false, imageUrl: img.src, alt: img.alt || '' };
        }
      }
    } catch (_) {}
    return { ok: false };
  }

  function scanAllCompletedVideoSlugs() {
    const done = new Set();
    for (const [slug, rec] of kavVideoProgressMap.entries()) {
      if (rec && rec.completed) done.add(slug);
    }
    for (const [slug, rec] of kavItemProgressMap.entries()) {
      if (rec && rec.kind === 'v' && rec.completed) done.add(slug);
    }
    for (const a of Array.from(document.querySelectorAll('a[href*="/v/"]'))) {
      const m = String(a.href || '').match(/\/v\/([^/?#]+)/);
      if (!m) continue;
      const rawTxt = (a.innerText || a.textContent || '').toLowerCase();
      if (rawTxt.includes('nội dung kế tiếp')) continue;
      const labelBag = [
        a.getAttribute('aria-label') || '',
        ...Array.from(a.querySelectorAll('[aria-label], svg title, img[alt], span')).map(
          (n) => `${n.getAttribute?.('aria-label') || ''} ${n.getAttribute?.('alt') || ''} ${n.textContent || ''}`
        )
      ].join(' ').toLowerCase();
      const hasNeg = /chưa hoàn thành|chưa bắt đầu|chưa xem|đang tiến hành|not completed|not started|in progress/i.test(labelBag);
      const hasPos = /(?:đã hoàn thành|đã xem|\bcompleted\b)/i.test(labelBag);
      if ((hasPos && !hasNeg) || checkFiberCompletionStatus(a, 12)) {
        done.add(m[1]);
      }
    }
    return Array.from(done);
  }

  function setControlledReactInputValue(el, value) {
    if (!el) return false;
    try {
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      const tracker = el._valueTracker;
      if (tracker && typeof tracker.setValue === 'function') {
        tracker.setValue('__kav_prev__');
      }
      if (setter) setter.call(el, String(value));
      else el.value = String(value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      try {
        const fiberKey = Object.keys(el).find((k) => k.startsWith('__reactProps$') || k.startsWith('__reactFiber$'));
        if (fiberKey) {
          const props = fiberKey.startsWith('__reactProps$') ? el[fiberKey] : el[fiberKey]?.memoizedProps;
          if (props && typeof props.onChange === 'function') {
            props.onChange({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} });
          }
        }
      } catch (_) {}
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Auto-fills Khan Academy Login Form (Email/Username + Password) and clicks "Đăng nhập".
   */
  async function autoFillKavLogin({ username = '', password = '' } = {}) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (!u || !p) {
      return { ok: false, reason: 'Thiếu Email/Tên đăng nhập hoặc Mật khẩu.' };
    }

    const allInputs = Array.from(document.querySelectorAll('input')).filter(
      (el) => isVisible(el) && !el.closest('#kav-auto-overlay')
    );
    const userInput =
      allInputs.find((el) => /identifier|username|email|login/i.test(`${el.id} ${el.name} ${el.getAttribute('data-testid') || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`)) ||
      allInputs.find((el) => el.type === 'email' || el.type === 'text');
    const passInput =
      allInputs.find((el) => el.type === 'password') ||
      allInputs.find((el) => /password|mật khẩu/i.test(`${el.id} ${el.name} ${el.getAttribute('data-testid') || ''} ${el.getAttribute('aria-label') || ''}`));

    if (!userInput || !passInput) {
      return {
        ok: false,
        needsLoginPage: !location.pathname.includes('/login'),
        reason: 'Chưa thấy ô nhập tài khoản / mật khẩu trên trang.'
      };
    }

    setControlledReactInputValue(userInput, u);
    await sleep(160);
    setControlledReactInputValue(passInput, p);
    await sleep(280);

    const btns = Array.from(document.querySelectorAll('button, [role="button"], input[type="submit"]')).filter(
      (b) => isVisible(b) && !b.closest('#kav-auto-overlay')
    );
    const submitBtn =
      btns.find((b) => /log-in-submit|login-submit/i.test(b.getAttribute('data-testid') || '')) ||
      btns.find((b) => b.type === 'submit' && /đăng nhập|log in|sign in/i.test((b.innerText || b.value || '').trim())) ||
      btns.find((b) => /^(đăng nhập|log in|sign in)$/i.test((b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim()));

    if (!submitBtn) {
      return { ok: false, reason: 'Không tìm thấy nút Đăng nhập.' };
    }
    if (submitBtn.disabled || submitBtn.getAttribute('aria-disabled') === 'true') {
      // Retry firing input events once more
      setControlledReactInputValue(userInput, u);
      setControlledReactInputValue(passInput, p);
      await sleep(250);
    }

    submitBtn.click();
    await sleep(500);

    const errBanner = document.querySelector('[role="alert"], [data-testid*="error"], .error-message');
    const errText = errBanner && isVisible(errBanner) && !errBanner.closest('#kav-auto-overlay')
      ? (errBanner.innerText || errBanner.textContent || '').replace(/\s+/g, ' ').trim()
      : '';

    return { ok: true, submitted: true, errorText: errText };
  }

  /**
   * Cleanly logs out the current Khan Academy account & clears RAM progress cache.
   */
  async function triggerKavLogout() {
    resetInMemoryProgressForAccountSwitch('Đang đăng xuất...');
    try {
      const directLogout = Array.from(document.querySelectorAll('a[href*="/logout"], button')).find((el) => {
        if (!isVisible(el) || el.closest('#kav-auto-overlay')) return false;
        const txt = (el.innerText || el.textContent || '').trim().toLowerCase();
        return txt === 'đăng xuất' || txt === 'log out' || String(el.getAttribute('href') || '').includes('/logout');
      });
      if (directLogout) {
        directLogout.click();
        return { ok: true, method: 'dom-click' };
      }
      // Open profile dropdown to reveal Logout button
      const profBtn = document.querySelector(
        '[data-testid="header-profile-button"], [data-testid*="user-dropdown"], nav[aria-label="tiêu đề trang"] button[aria-haspopup="menu"]'
      );
      if (profBtn && isVisible(profBtn)) {
        profBtn.click();
        await sleep(350);
        const menuLogout = Array.from(document.querySelectorAll('a[href*="/logout"], button, [role="menuitem"]')).find((el) => {
          if (!isVisible(el) || el.closest('#kav-auto-overlay')) return false;
          const txt = (el.innerText || el.textContent || '').trim().toLowerCase();
          return txt === 'đăng xuất' || txt === 'log out' || String(el.getAttribute('href') || '').includes('/logout');
        });
        if (menuLogout) {
          menuLogout.click();
          return { ok: true, method: 'menu-click' };
        }
      }
    } catch (_) {}

    // Reliable fallback: official KA logout route
    try {
      location.assign(`${location.origin}/logout`);
      return { ok: true, method: 'logout-url' };
    } catch (_) {
      return { ok: false, reason: 'Không thể điều hướng tới /logout' };
    }
  }

  // =========================================================================
  // 4. Bridge Message Listener (Cross-World Safe via postMessage)
  // =========================================================================
  window.addEventListener('message', async (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== 'kav-content-req' || !data.id) return;

    const { id, action, payload } = data;
    let result = null;
    try {
      if (action === 'inspect_question') {
        result = inspectQuestion();
      } else if (action === 'fill_answer') {
        result = await fillAnswer(payload || {});
      } else if (action === 'select_radio') {
        result = await selectRadioChoice(payload || {});
      } else if (action === 'select_multiple_radios') {
        result = await selectMultipleRadios(payload || {});
      } else if (action === 'select_dropdown') {
        result = await selectDropdownOption(payload || {});
      } else if (action === 'fill_multi_widgets') {
        result = await fillMultiWidgets(payload || {});
      } else if (action === 'extract_hint_conclusion') {
        result = extractHintConclusion(payload || {});
      } else if (action === 'video_control') {
        const sb = ensureSidebarOpen(payload?.keepSidebarOpen !== false);
        const vRes = await videoControl(payload || {});
        const prog = readSidebarAndPageProgress();
        result = { ...(vRes || {}), sidebarOpen: sb.sidebarOpen, completedSlugs: prog.completedSlugs, progressBySlug: prog.progressBySlug, courseMastery: prog.courseMastery };
      } else if (action === 'article_control') {
        const sb = ensureSidebarOpen(payload?.keepSidebarOpen !== false);
        const aRes = await articleControl(payload || {});
        result = { ...(aRes || {}), sidebarOpen: sb.sidebarOpen };
      } else if (action === 'read_sidebar_progress') {
        result = readSidebarAndPageProgress();
      } else if (action === 'get_account_identity') {
        result = { ok: true, account: detectCurrentAccountIdentity() };
      } else if (action === 'exhaustive_scan') {
        result = await exhaustiveScanCourseProgress(payload || {});
      } else if (action === 'capture_question_image') {
        result = await captureQuestionImage();
      } else if (action === 'ensure_sidebar') {
        result = ensureSidebarOpen(true);
      } else if (action === 'scan_completed') {
        const prog = readSidebarAndPageProgress();
        result = { completedSlugs: prog.completedSlugs, slugs: prog.completedSlugs, progressBySlug: prog.progressBySlug, courseMastery: prog.courseMastery, currentItemProgress: prog.currentItemProgress };
      } else if (action === 'click_inpage_item') {
        result = await clickInPageItem(payload || {});
      } else if (action === 'trigger_react_click') {
        result = await triggerReactClick(payload || {});
      } else if (action === 'auto_fill_kav_login') {
        result = await autoFillKavLogin(payload || {});
      } else if (action === 'trigger_kav_logout') {
        result = await triggerKavLogout();
      } else {
        result = { ok: false, reason: `Unknown action: ${action}` };
      }
    } catch (err) {
      result = { ok: false, reason: err?.message || String(err) };
    }

    window.postMessage(
      {
        source: 'kav-bridge-res',
        id,
        result
      },
      '*'
    );
  });

  window.KAVPageBridge = {
    decodeMathJaxNode,
    extractSingleMathSpanLatex,
    extractLatexFromElement,
    inspectQuestion,
    extractHintConclusion,
    selectDropdownOption,
    ensureSidebarOpen,
    scanAllCompletedVideoSlugs,
    readSidebarAndPageProgress,
    detectCurrentAccountIdentity,
    exhaustiveScanCourseProgress,
    articleControl,
    captureQuestionImage,
    videoControl,
    autoFillKavLogin,
    triggerKavLogout,
    ingestGraphQLPayload: harvestPerseusItemsFromGraphQL,
    ingestVideoGraphQLPayload: harvestKavVideoProgressFromGraphQL,
    ingestProgressGraphQLPayload: harvestCatalogAndProgressFromGraphQL
  };
})();


/**
 * KAV Auto Study v6.0 - Ultimate Toán 12 Mastery, Auto Video 100% & In-Page Controller
 * v6.0 fixes:
 *  - Intro splash ("Hãy cùng bắt đầu nào!") is NEVER treated as a summary screen anymore
 *    (findIntroStartButton / findSummaryRedoButton are strictly disjoint, summary requires
 *    questionsCompletedInCurrentSet >= 1 or an explicit summary heading/score badge).
 *  - 100% detection never reads the sidebar "Thành thạo • 100%" text.
 *  - Learned cache moved to kavLearnedCache_v6 (old poisoned v4 cache discarded) + value validation.
 * Features:
 *  - Real In-Page SPA Clicking (clicks sidebar / unit-page links directly, zero tab switching!).
 *  - Full Mastery ("Tinh thông full"): Exercises (/e/) + Quizzes (/quiz/) + Unit Tests (/test/) + Course Challenge.
 *  - Auto Watch Video 100% (/v/): Plays YouTube iframe to 100%, tracks progress, syncs & clicks next video!
 *  - Auto Read Article (/a/): Smoothly scrolls articles for 100% completion checkmark.
 *  - Step-by-Step Hint Learner ("Hiển thị các bước" -> "Xem thêm gợi ý" -> fills answer & retries to 100%).
 *  - Native Android IME/Enter Commit Hook (window.KAVNativeAndroid) so inputs submit reliably every time.
 */
(function () {
  'use strict';

  if (window.__KAV_CONTENT_LOADED__) return;
  window.__KAV_CONTENT_LOADED__ = true;

  const STATE_SCHEMA_VERSION = 12;
  const LEARNED_CACHE_KEY = 'kavLearnedCache_v6';
  const LEGACY_LEARNED_CACHE_KEYS = ['kavLearnedCache', 'kavLearnedCache_v4', 'kavLearnedCache_v5'];
  const PROGRESS_STORE_KEY = 'kavCourseProgress_v7';
  const PROGRESS_BY_ACCOUNT_KEY = 'kavCourseProgressByAccount_v7';
  const ANALYTICS_STORE_KEY = 'kavAnalytics_v7';
  const FAILED_NOTES_STORE_KEY = 'kavFailedNotes_v7';
  const MIN_HASH_SEED_CHARS = 15;
  const TARGET_EXERCISE_URL =
    window.KAVCurriculum?.DEFAULT_INTEGRATION_URL ||
    'https://vi.khanacademy.org/math/toan-lop-12-viet-nam/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt/x25f2cdba93ea2a96:nguyen-ham-toan-lop-12-kntt/e/intro-to-integration';

  const DEFAULT_STATE = {
    stateVersion: STATE_SCHEMA_VERSION,
    isRunning: true,
    playlistScope: 'single_current',
    loopsPerExercise: 1,
    require100Percent: true,
    neverUseHints: true,
    autoHintSkipAfter5Fails: false,
    maxWrongBeforeHintSkip: 5,
    autoLearnFromHintAfter5Fails: true,
    skipMasteredItems: true,
    videoSpeed: 2.0,
    forceDesktopMode: true,
    alwaysOpenSidebar: true,
    expanded: false,
    uiScale: 1.0,
    panelWidth: 405,
    activeTab: 'ctrl',
    currentExLoops: 0,
    mode: 'solve_100_mastery', // 'solve_100_mastery' | 'time_farm_integral' | 'article_auto_100' | 'video_auto_100' | 'skip_only'
    minThinkSec: 5,
    maxThinkSec: 15,
    targetDurationMin: 0,
    keepAwake: true,
    nightMode: false,
    autoLoginEnabled: false,
    kavAccountUser: '',
    kavAccountPass: '',
    savedKavAccounts: [],
    pendingAutoLogin: false,
    returnUrlAfterLogin: '',
    geminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
    geminiCustomModel: '',
    geminiMode: 'fallback', // 'off' | 'fallback' | 'verify' | 'primary'
    geminiThinkingLevel: 'low',
    lockedUrl: TARGET_EXERCISE_URL,
    minimized: false,
    sessionStartedAt: Date.now(),
    accumulatedMs: 0,
    stats: {
      solved: 0,
      firstTrySolved: 0,
      geminiSolved: 0,
      skipped: 0,
      loops: 0,
      videosWatched: 0,
      articlesRead: 0,
      exercisesVisited: 0,
      streak: 0,
      bestStreak: 0
    }
  };

  let state = structuredClone(DEFAULT_STATE);
  let licenseState = {
    checked: !window.KAVLicenseGuard,
    activated: !window.KAVLicenseGuard,
    keyMode: '',
    deviceId: '',
    maskedKey: '',
    ownerName: '',
    reason: ''
  };
  let loginPageAttemptCount = 0;
  let lastLoginAttemptTs = 0;
  let currentOverlayZoom = 1;
  let activeWorkerTask = null; // { sessionId, tabId, slot, role, slug, url, title, kind }
  let lastWorkerHeartbeatMs = 0;
  let cachedParallelSnapshot = null;

  function isLicenseUnlocked() {
    return !window.KAVLicenseGuard || Boolean(licenseState.activated);
  }
  let learnedCache = {};
  let courseProgressMap = {}; // slug -> { slug, kind, pct, status, label, completed, source, updatedAt }
  let courseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
  let courseProgressByAccount = {}; // accountKey -> { accountKey, accountLabel, isLoggedIn, items, mastery, updatedAt }
  let activeAccount = { key: '', kaid: '', username: '', nickname: '', label: 'Đang nhận diện...', isLoggedIn: false };
  let dynamicCourseCatalog = []; // dynamically discovered items from ContentRouteCourseData
  let analyticsData = {
    daily: {}, // YYYY-MM-DD -> { solved, firstTry, gemini, videos, articles, studySec }
    recent: [], // [{ ts, icon, title, pct, kind }]
    totalStudySec: 0,
    lastSavedAt: 0
  };
  let failedNotesList = []; // Persistent Wrong-Question Notebook (Sổ tay Ghi chú & Học lại câu sai)
  let questionAttemptState = {
    key: '',
    wrongCount: 0,
    triedAnswers: [],
    notedWithoutHint: false
  };
  let skippedWithoutLearnInCurrentSet = false;
  let currentSetMistakes = 0;
  let questionsCompletedInCurrentSet = 0;
  let setTrackingPath = location.pathname;
  let completedUrlStamp = '';
  let isBusy = false;
  let skipCurrentWaitFlag = false;
  let currentStatus = 'Đang khởi động KAV Pro v7.5...';
  let miniSummaryText = 'Sẵn sàng';
  let currentMathPreview = '👑 KAV Pro v7.5: Toán 12 100% (0 Gợi ý) • Tự Chia Đôi / Lưới Màn Hình Song Song • Key Tĩnh 0-Read';
  let thinkProgressPct = 0;
  let lastTickTs = 0;
  let idleWithoutButtonsCount = 0;
  let reqCounter = 0;
  let clickTokenCounter = 0;
  const pendingBridgeReqs = new Map();

  // Live Console, Course Catalog & Wrong-Question Notebook UI State
  const MAX_CONSOLE_LOGS = 400;
  let consoleLogs = [];
  let consoleFilter = 'ALL';
  let catalogKindFilter = 'all'; // 'all' | 'e' | 'qt' | 'a' | 'v'
  let catalogChapterFilter = 'all'; // 'all' | '1' | '2' | '3' | '4' | '0'
  let catalogStatusFilter = 'all'; // 'all' | 'todo' | 'done'
  let catalogGradeFilter = 'toan12'; // 'toan12' | 'videos_lop_11' ... 'videos_all_6_12'
  let notesStatusFilter = 'all'; // 'all' | 'todo' | 'reviewed'
  let vlistSearchQuery = '';
  let lastRenderedVlistSig = '';
  let lastRenderedStatsSig = '';
  let lastRenderedNotesSig = '';
  let isExhaustiveScanning = false;
  const completedVideoSlugSet = new Set();

  function escapeHtmlSafe(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function kavPushLog(tag, msg) {
    const now = new Date();
    const pad = (n, l = 2) => String(n).padStart(l, '0');
    const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${pad(now.getMilliseconds(), 3)}`;
    consoleLogs.push({ ts, tag, msg: String(msg || '') });
    if (consoleLogs.length > MAX_CONSOLE_LOGS) consoleLogs.shift();
    try {
      if (tag === 'ERR') console.error(`[KAV ${ts}] [${tag}] ${msg}`);
      else console.log(`[KAV ${ts}] [${tag}] ${msg}`);
    } catch (_) {}
    renderConsolePaneIfVisible();
  }

  function isMobileHardwareEnv() {
    if (window.KAVNativeAndroid) return true;
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
    // CRITICAL: Never treat touchscreen Windows/Mac/Linux laptops (e.g. 1920x1080 XPS) as mobile!
    if (/Windows NT|Macintosh|Mac OS X|Linux x86_64|Win64|WOW64/i.test(ua)) return false;
    const sw = window.screen?.width || 1920;
    const sh = window.screen?.height || 1080;
    const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    return isCoarse && navigator.maxTouchPoints > 0 && Math.min(sw, sh) <= 600;
  }

  function applyDesktopModeAndResponsiveScale() {
    const mob = isMobileHardwareEnv();
    if (state.forceDesktopMode !== false && mob) {
      try {
        let meta = document.querySelector('meta[name="viewport"]');
        if (!meta) {
          meta = document.createElement('meta');
          meta.name = 'viewport';
          (document.head || document.documentElement).appendChild(meta);
        }
        const sw = Math.min(window.screen?.width || 390, window.screen?.height || 844);
        const initScale = Math.max(0.24, Math.min(0.65, sw / 1360)).toFixed(3);
        const desired = `width=1360, initial-scale=${initScale}, minimum-scale=0.18, maximum-scale=3.0, user-scalable=yes`;
        if (meta.getAttribute('content') !== desired) {
          meta.setAttribute('content', desired);
          kavPushLog('DOM', '🖥️ Đã chuyển Mobile sang Chế độ Máy tính (1360px) để luôn mở Sidebar KAV');
        }
      } catch (_) {}
    }
    const overlayEl = document.getElementById('kav-auto-overlay');
    if (overlayEl && overlayEl.classList) {
      const cssW = Math.max(320, window.innerWidth || document.documentElement?.clientWidth || 1024);
      const cssH = Math.max(480, window.innerHeight || document.documentElement?.clientHeight || 800);
      const useMobileDesktopScale = mob && cssW >= 560;
      const userScale = Math.max(0.75, Math.min(1.45, Number(state.uiScale) || 1.0));
      const userWidth = Math.max(320, Math.min(760, Number(state.panelWidth) || 405));
      overlayEl.classList.toggle('kav-mobile-desktop', useMobileDesktopScale);
      overlayEl.classList.toggle('kav-expanded', Boolean(state.expanded));

      if (useMobileDesktopScale) {
        // Compute large finger-friendly zoom so HUD occupies ~94% of physical mobile viewport width!
        const baseZoom = Math.max(1.45, Math.min(3.15, (cssW - 20) / 415));
        const targetZoom = Math.max(1.1, Math.min(3.4, baseZoom * userScale));
        currentOverlayZoom = targetZoom;
        overlayEl.style.zoom = targetZoom.toFixed(3);
        if (state.minimized) {
          overlayEl.style.width = '';
        } else {
          const scaledW = Math.max(350, Math.round((cssW - 22) / targetZoom));
          overlayEl.style.width = `${scaledW}px`;
        }
        const bodyEl = overlayEl.querySelector('.kav-body');
        if (bodyEl) {
          const maxBodyH = Math.max(240, Math.round((cssH * 0.78) / targetZoom) - 86);
          bodyEl.style.maxHeight = `${maxBodyH}px`;
        }
      } else {
        // Clean PC Desktop Sizing (auto-compacts gently inside split-screen worker windows so video/exercise stays unobstructed!)
        let effectiveScale = userScale;
        if (activeWorkerTask?.isSplitWindow && Math.abs(userScale - 1.0) < 0.01) {
          if (cssH <= 620 || cssW <= 760) effectiveScale = 0.82;
          else if (cssW <= 1020) effectiveScale = 0.9;
        }
        currentOverlayZoom = effectiveScale;
        overlayEl.style.zoom = Math.abs(effectiveScale - 1.0) > 0.01 ? effectiveScale.toFixed(2) : '';
        if (state.minimized) {
          overlayEl.style.width = '';
        } else {
          const desiredW = state.expanded ? Math.max(userWidth, 620) : userWidth;
          const maxW = Math.max(320, Math.floor((cssW - 24) / effectiveScale));
          overlayEl.style.width = `${Math.min(desiredW, maxW)}px`;
        }
        const bodyEl = overlayEl.querySelector('.kav-body');
        if (bodyEl) {
          const maxBodyH = Math.max(180, Math.round((cssH * 0.78) / effectiveScale) - 96);
          bodyEl.style.maxHeight = `${maxBodyH}px`;
        }
      }
    }
  }
  window.addEventListener('resize', applyDesktopModeAndResponsiveScale);

  let wakeLockSentinel = null;
  let keepAliveAudioCtx = null;

  // =========================================================================
  // 1. Cross-World Bridge Helper
  // =========================================================================
  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data) return;
    if (data.source === 'kav-bridge-log') {
      kavPushLog(data.tag || 'GQL', data.msg || '');
      return;
    }
    if (data.source === 'kav-account-changed' && data.account) {
      syncActiveAccount(data.account, { triggerScanOnSwitch: true });
      return;
    }
    if (data.source !== 'kav-bridge-res' || !data.id) return;
    const resolver = pendingBridgeReqs.get(data.id);
    if (resolver) {
      pendingBridgeReqs.delete(data.id);
      resolver(data.result);
    }
  });

  function callPageBridge(action, payload = {}, timeoutMs = 8000) {
    return new Promise((resolve) => {
      const id = `kav_${Date.now()}_${++reqCounter}`;
      const timer = setTimeout(() => {
        if (pendingBridgeReqs.has(id)) {
          pendingBridgeReqs.delete(id);
          resolve({ ok: false, reason: 'Bridge timeout' });
        }
      }, timeoutMs);

      pendingBridgeReqs.set(id, (res) => {
        clearTimeout(timer);
        resolve(res);
      });

      window.postMessage({ source: 'kav-content-req', id, action, payload }, '*');
    });
  }

  // =========================================================================
  // 2. WakeLock, Native Android IME/Power Bridge & Silent Keep-Alive
  // =========================================================================
  async function syncWakeLockAndKeepAlive() {
    const shouldKeepAwake = Boolean(state.isRunning && state.keepAwake !== false);

    try {
      if (window.KAVNativeAndroid) {
        if (typeof window.KAVNativeAndroid.setKeepScreenOn === 'function') {
          window.KAVNativeAndroid.setKeepScreenOn(shouldKeepAwake);
        }
        if (typeof window.KAVNativeAndroid.setNightDim === 'function') {
          window.KAVNativeAndroid.setNightDim(Boolean(state.nightMode));
        }
      }
    } catch (_) {}

    if (shouldKeepAwake && 'wakeLock' in navigator) {
      if (!wakeLockSentinel || wakeLockSentinel.released) {
        try {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
          wakeLockSentinel.addEventListener('release', () => {
            wakeLockSentinel = null;
          });
        } catch (_) {}
      }
    } else if (!shouldKeepAwake && wakeLockSentinel) {
      try {
        await wakeLockSentinel.release();
      } catch (_) {}
      wakeLockSentinel = null;
    }

    if (shouldKeepAwake) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && !keepAliveAudioCtx) {
          keepAliveAudioCtx = new AudioCtx();
          const osc = keepAliveAudioCtx.createOscillator();
          const gain = keepAliveAudioCtx.createGain();
          osc.frequency.value = 1;
          gain.gain.value = 0.00001;
          osc.connect(gain);
          gain.connect(keepAliveAudioCtx.destination);
          osc.start();
        }
        if (keepAliveAudioCtx && keepAliveAudioCtx.state === 'suspended') {
          keepAliveAudioCtx.resume().catch(() => {});
        }
      } catch (_) {}
    } else if (keepAliveAudioCtx) {
      try {
        await keepAliveAudioCtx.close();
      } catch (_) {}
      keepAliveAudioCtx = null;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.isRunning) {
      syncWakeLockAndKeepAlive();
    }
  });

  // =========================================================================
  // 3. Storage & Learned Question Memory Cache
  // =========================================================================
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function randomBetween(min, max) {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return Math.floor(lo + Math.random() * (hi - lo + 1));
  }

  function formatDuration(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function formatMinSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function getTotalElapsedMs() {
    let total = state.accumulatedMs || 0;
    if (state.isRunning && state.sessionStartedAt) {
      total += Math.max(0, Date.now() - state.sessionStartedAt);
    }
    return total;
  }

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && Boolean(chrome?.storage?.local);
  }

  // -------------------------------------------------------------------------
  // Learned cache validation (v6): never trust/stores step counters ("3/3"),
  // empty strings or hashes computed from too-short seeds.
  // -------------------------------------------------------------------------
  function isValidQuestionHash(h) {
    return typeof h === 'string' && /^q_[0-9a-z]+_\d+$/.test(h) && Number(h.split('_').pop()) >= MIN_HASH_SEED_CHARS;
  }

  function isPoisonedLearnedValue(v) {
    const s = String(v ?? '').trim();
    if (!s) return true;
    if (!/[0-9a-zA-Z]/.test(s)) return true;
    // Hint step counters like "3/3", "2 / 2", "1 / 3" (spaced badge style)
    const frac = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (frac && frac[1] === frac[2]) return true;
    if (/^\d+\s+\/\s+\d+$/.test(s)) return true;
    return false;
  }

  function isUsableLearnedEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    if (entry.kind === 'choice_content') return !isPoisonedLearnedValue(entry.content);
    if (entry.kind === 'multi_choice_contents') {
      return Array.isArray(entry.contents) && entry.contents.length > 0 && entry.contents.every((c) => !isPoisonedLearnedValue(c));
    }
    if (entry.kind === 'dropdown') return typeof entry.optionText === 'string' && entry.optionText.trim().length > 0;
    if (entry.kind === 'multi_widget') return Array.isArray(entry.inputs) && entry.inputs.length >= 2;
    if (entry.kind === 'input') return !isPoisonedLearnedValue(entry.latex);
    return false;
  }

  function sanitizeLearnedCache(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [k, v] of Object.entries(raw)) {
      if (isValidQuestionHash(k) && isUsableLearnedEntry(v)) out[k] = v;
    }
    return out;
  }

  function persistLearnedCache() {
    if (hasChromeStorage()) {
      chrome.storage.local.set({ [LEARNED_CACHE_KEY]: learnedCache });
    } else {
      try {
        localStorage.setItem(LEARNED_CACHE_KEY, JSON.stringify(learnedCache));
      } catch (_) {}
    }
  }

  function discardLegacyLearnedCaches() {
    try {
      if (hasChromeStorage()) chrome.storage.local.remove(LEGACY_LEARNED_CACHE_KEYS);
    } catch (_) {}
    try {
      for (const k of LEGACY_LEARNED_CACHE_KEYS) localStorage.removeItem(k);
    } catch (_) {}
  }

  function todayDateKey() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function parseNonNegSec(val, fallback) {
    if (val === '' || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.min(120, Math.floor(n)) : fallback;
  }

  function isTimeFarmMode() {
    return state.mode === 'time_farm_integral' || state.playlistScope === 'time_farm_integral';
  }

  function persistProgressAndAnalytics() {
    const now = Date.now();
    const progPayload = {
      accountKey: activeAccount.key || '',
      accountLabel: activeAccount.label || '',
      isLoggedIn: Boolean(activeAccount.isLoggedIn),
      items: courseProgressMap,
      mastery: courseMasteryInfo,
      updatedAt: now
    };
    if (activeAccount.key) {
      courseProgressByAccount[activeAccount.key] = {
        accountKey: activeAccount.key,
        accountLabel: activeAccount.label || activeAccount.key,
        isLoggedIn: Boolean(activeAccount.isLoggedIn),
        items: { ...courseProgressMap },
        mastery: { ...courseMasteryInfo },
        updatedAt: now
      };
    }
    analyticsData.lastSavedAt = now;
    if (hasChromeStorage()) {
      chrome.storage.local.set({
        [PROGRESS_STORE_KEY]: progPayload,
        [PROGRESS_BY_ACCOUNT_KEY]: courseProgressByAccount,
        [ANALYTICS_STORE_KEY]: analyticsData
      });
    } else {
      try {
        localStorage.setItem(PROGRESS_STORE_KEY, JSON.stringify(progPayload));
        localStorage.setItem(PROGRESS_BY_ACCOUNT_KEY, JSON.stringify(courseProgressByAccount));
        localStorage.setItem(ANALYTICS_STORE_KEY, JSON.stringify(analyticsData));
      } catch (_) {}
    }
  }

  function syncActiveAccount(incomingAccount, { triggerScanOnSwitch = true } = {}) {
    if (!incomingAccount || typeof incomingAccount !== 'object' || !incomingAccount.key) {
      return false;
    }
    const nextKey = String(incomingAccount.key).trim();
    if (!nextKey) return false;

    if (activeAccount.key && activeAccount.key === nextKey) {
      // Refresh richer label/username if discovered later
      const betterLabel = incomingAccount.label && !incomingAccount.label.startsWith('Đang nhận diện')
        ? incomingAccount.label
        : activeAccount.label;
      if (betterLabel !== activeAccount.label) {
        activeAccount = { ...activeAccount, ...incomingAccount, label: betterLabel };
        lastRenderedStatsSig = '';
        renderOverlayStatus();
      }
      return false;
    }

    const prevKey = activeAccount.key;
    // Save outgoing account bucket before switching
    if (prevKey) {
      courseProgressByAccount[prevKey] = {
        accountKey: prevKey,
        accountLabel: activeAccount.label || prevKey,
        isLoggedIn: Boolean(activeAccount.isLoggedIn),
        items: { ...courseProgressMap },
        mastery: { ...courseMasteryInfo },
        updatedAt: Date.now()
      };
    }

    activeAccount = {
      key: nextKey,
      kaid: incomingAccount.kaid || '',
      username: incomingAccount.username || '',
      nickname: incomingAccount.nickname || '',
      label: incomingAccount.label || (incomingAccount.isLoggedIn ? `Acc ${nextKey.slice(-6)}` : 'Khách (Chưa đăng nhập)'),
      isLoggedIn: Boolean(incomingAccount.isLoggedIn)
    };

    // Load this account's OWN isolated progress bucket (or completely empty {} if brand new!)
    // CRITICAL: NEVER carry over a previous account's 100% progress into a newly switched account!
    const bucket = courseProgressByAccount[nextKey];
    courseProgressMap = bucket?.items && typeof bucket.items === 'object' ? { ...bucket.items } : {};
    courseMasteryInfo =
      bucket?.mastery && typeof bucket.mastery === 'object'
        ? { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0, ...bucket.mastery }
        : { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };

    completedVideoSlugSet.clear();
    for (const [sl, r] of Object.entries(courseProgressMap)) {
      if (r?.completed && r?.kind === 'v') completedVideoSlugSet.add(sl);
    }

    completedUrlStamp = '';
    lastRenderedVlistSig = '';
    lastRenderedStatsSig = '';
    resetCurrentSetTracking();
    persistProgressAndAnalytics();

    kavPushLog(
      'GQL',
      `👤 ${prevKey ? `Phát hiện đổi tài khoản KAV (${prevKey} → ${nextKey})` : `Nhận diện tài khoản KAV: ${activeAccount.label} (${nextKey})`} — Đã nạp tiến độ riêng (${Object.keys(courseProgressMap).length} mục)!`
    );
    renderClassVideoListIfVisible(true);
    renderStatsPaneIfVisible(true);
    renderOverlayStatus();

    if (triggerScanOnSwitch && prevKey && !isExhaustiveScanning) {
      setTimeout(() => {
        if (!isExhaustiveScanning) triggerExhaustiveScan(false, { resetBeforeScan: true });
      }, 350);
    }
    return true;
  }

  function recordAnalyticsEvent({ kind = 'e', title = '', pct = 100, icon = '✅', metric = '' } = {}) {
    const day = todayDateKey();
    if (!analyticsData.daily) analyticsData.daily = {};
    if (!analyticsData.daily[day]) {
      analyticsData.daily[day] = { solved: 0, firstTry: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
    }
    const dRec = analyticsData.daily[day];
    if (metric === 'solved') dRec.solved = (dRec.solved || 0) + 1;
    if (metric === 'firstTry') dRec.firstTry = (dRec.firstTry || 0) + 1;
    if (metric === 'gemini') dRec.gemini = (dRec.gemini || 0) + 1;
    if (metric === 'video') dRec.videos = (dRec.videos || 0) + 1;
    if (metric === 'article') dRec.articles = (dRec.articles || 0) + 1;

    if (title) {
      if (!Array.isArray(analyticsData.recent)) analyticsData.recent = [];
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const ts = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      analyticsData.recent.unshift({ ts, icon, title: String(title).slice(0, 68), pct, kind });
      if (analyticsData.recent.length > 40) analyticsData.recent.length = 40;
    }
    persistProgressAndAnalytics();
  }

  function mergeProgressMap(incoming, masteryUpdate = null, { replaceAll = false, account = null } = {}) {
    if (account && account.key) {
      syncActiveAccount(account, { triggerScanOnSwitch: false });
    }
    let changed = false;
    if (replaceAll && incoming && typeof incoming === 'object') {
      courseProgressMap = {};
      completedVideoSlugSet.clear();
      changed = true;
    }

    if (incoming && typeof incoming === 'object') {
      const rank = { UNSTARTED: 0, ATTEMPTED: 1, FAMILIAR: 2, COMPLETE: 3, PROFICIENT: 4, MASTERED: 5 };
      for (const [slug, rec] of Object.entries(incoming)) {
        if (!slug || !rec) continue;
        const isAuthRec = replaceAll || rec.source === 'graphql-mastery-map';
        const prev = courseProgressMap[slug];
        const rawPct = Math.max(0, Math.min(100, Number(rec.pct) || 0));
        const nextPct = isAuthRec ? rawPct : Math.max(prev?.pct || 0, rawPct);
        const nextDone = isAuthRec
          ? Boolean(rec.completed || nextPct >= 100)
          : Boolean(prev?.completed || rec.completed || nextPct >= 100);
        const nextStatus = isAuthRec
          ? rec.status || (nextDone ? 'COMPLETE' : 'UNSTARTED')
          : (rank[rec.status] ?? 0) >= (rank[prev?.status] ?? 0)
            ? rec.status || prev?.status || 'UNSTARTED'
            : prev?.status || 'UNSTARTED';
        const nextLabel = isAuthRec
          ? rec.label || (nextDone ? 'Đã hoàn thành' : 'Chưa bắt đầu')
          : (rank[rec.status] ?? 0) >= (rank[prev?.status] ?? 0) && rec.label
            ? rec.label
            : prev?.label || (nextDone ? 'Đã hoàn thành' : 'Chưa bắt đầu');

        if (isAuthRec || !prev || prev.pct !== nextPct || prev.completed !== nextDone || prev.status !== nextStatus) {
          courseProgressMap[slug] = {
            slug,
            kind: rec.kind || prev?.kind || '',
            pct: nextDone ? Math.max(100, nextPct) : nextPct,
            status: nextDone && nextStatus === 'UNSTARTED' ? 'COMPLETE' : nextStatus,
            label: nextDone && nextLabel === 'Chưa bắt đầu' ? 'Đã hoàn thành' : nextLabel,
            completed: nextDone,
            source: rec.source || prev?.source || 'kav',
            updatedAt: Date.now()
          };
          changed = true;
        }
        if (nextDone && (rec.kind === 'v' || prev?.kind === 'v')) {
          completedVideoSlugSet.add(slug);
        } else if (isAuthRec && !nextDone) {
          completedVideoSlugSet.delete(slug);
        }
      }
    }
    if (masteryUpdate && typeof masteryUpdate === 'object') {
      if (replaceAll) {
        courseMasteryInfo = {
          pct: typeof masteryUpdate.pct === 'number' ? masteryUpdate.pct : null,
          points: Number(masteryUpdate.points) || 0,
          maxPoints: Number(masteryUpdate.maxPoints) || 0,
          units: { ...(masteryUpdate.units || {}) },
          updatedAt: Date.now()
        };
        changed = true;
      } else if (typeof masteryUpdate.pct === 'number' && masteryUpdate.pct !== courseMasteryInfo.pct) {
        courseMasteryInfo = {
          ...courseMasteryInfo,
          ...masteryUpdate,
          units: { ...(courseMasteryInfo.units || {}), ...(masteryUpdate.units || {}) },
          updatedAt: Date.now()
        };
        changed = true;
      }
    }
    if (changed) {
      persistProgressAndAnalytics();
      lastRenderedVlistSig = '';
      lastRenderedStatsSig = '';
    }
    return changed;
  }

  function getItemProgress(slug) {
    if (!slug) return { pct: 0, completed: false, status: 'UNSTARTED', label: 'Chưa bắt đầu' };
    const rec = courseProgressMap[slug];
    if (rec) return rec;
    if (completedVideoSlugSet.has(slug)) {
      return { slug, kind: 'v', pct: 100, completed: true, status: 'COMPLETE', label: 'Đã xem 100%' };
    }
    return { slug, pct: 0, completed: false, status: 'UNSTARTED', label: 'Chưa bắt đầu' };
  }

  async function triggerExhaustiveScan(manual = false, { resetBeforeScan = false } = {}) {
    if (isExhaustiveScanning) return null;
    isExhaustiveScanning = true;
    const shouldReset = Boolean(resetBeforeScan || manual);
    try {
      if (manual) {
        setStatus('🔍 Đang nhận diện tài khoản & quét cạn toàn khóa Toán 12...', 'Quét cạn...');
      }
      const res = await callPageBridge('exhaustive_scan', { resetBeforeScan: shouldReset }, 12000);
      if (res && res.ok) {
        if (Array.isArray(res.catalogItems) && res.catalogItems.length > 0) {
          dynamicCourseCatalog = res.catalogItems;
        }
        const switched = res.account ? syncActiveAccount(res.account, { triggerScanOnSwitch: false }) : false;
        const doReplace = Boolean(shouldReset || switched || res.authoritative);
        mergeProgressMap(res.progressBySlug, res.courseMastery, { replaceAll: doReplace });
        if (Array.isArray(res.completedSlugs)) {
          res.completedSlugs.forEach((s) => completedVideoSlugSet.add(s));
        }
        const totalKnown = Object.values(courseProgressMap).filter((x) => x.completed || x.pct > 0).length;
        const accTag = activeAccount.label ? ` [${activeAccount.label}]` : '';
        kavPushLog('GQL', `✅ Quét cạn xong${accTag}: đã đồng bộ & tự lưu ${totalKnown} mục tiến độ KAV (${(res.fetchedSources || []).join(', ') || 'DOM'})`);
        if (manual) {
          setStatus(`✅ Đã đồng bộ${accTag}: ${totalKnown} mục tiến độ KAV!`, 'Quét xong');
        }
        renderClassVideoListIfVisible(true);
        renderStatsPaneIfVisible(true);
        renderOverlayStatus();
        return res;
      }
    } catch (err) {
      kavPushLog('ERR', `Lỗi quét cạn: ${err?.message || err}`);
    } finally {
      isExhaustiveScanning = false;
    }
    return null;
  }

  function persistFailedNotes() {
    if (!Array.isArray(failedNotesList)) failedNotesList = [];
    if (failedNotesList.length > 150) failedNotesList.length = 150;
    if (hasChromeStorage()) {
      chrome.storage.local.set({ [FAILED_NOTES_STORE_KEY]: failedNotesList });
    } else {
      try {
        localStorage.setItem(FAILED_NOTES_STORE_KEY, JSON.stringify(failedNotesList));
      } catch (_) {}
    }
    lastRenderedNotesSig = '';
  }

  function cleanQuestionSummaryForNote(info) {
    const raw = String(info?.rawQuestionContent || info?.plainText || '').trim();
    return raw
      .replace(/\[\[☃[^\]]+\]\]/g, '[___]')
      .replace(/!\[[^\]]*\]\([^)]+\)/g, '[Hình đồ thị]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 320);
  }

  function formatHintAnswerLabel(hintRes) {
    if (!hintRes || !hintRes.ok) return '';
    if (hintRes.kind === 'choice_content') return String(hintRes.content || '').trim();
    if (hintRes.kind === 'multi_choice_contents') return (hintRes.contents || []).join(' ; ');
    if (hintRes.kind === 'dropdown') return String(hintRes.optionText || '').trim();
    if (hintRes.kind === 'multi_widget') {
      const inp = Array.isArray(hintRes.inputs) ? hintRes.inputs.join(', ') : '';
      return inp ? `[${inp}]${hintRes.choiceIndex >= 0 ? ` + Đáp án #${String.fromCharCode(65 + hintRes.choiceIndex)}` : ''}` : '';
    }
    return String(hintRes.latex || '').trim();
  }

  function saveFailedQuestionNote({
    info,
    slug = '',
    wrongCount = 0,
    triedAnswers = [],
    hintRes = null,
    cacheEntry = null,
    userNote = '',
    manualBookmark = false
  } = {}) {
    const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta('all_items_toan12', location.href);
    const title = exMeta?.item?.title || document.title.replace(/\s*\|\s*Khan Academy.*$/i, '').trim() || slug || 'Câu hỏi KAV';
    const chapter = exMeta?.item?.chapter || 0;
    const qHash = info?.questionHash || '';
    const qText = cleanQuestionSummaryForNote(info) || `(Câu hỏi tại ${slug || location.pathname})`;
    const learnedAns = formatHintAnswerLabel(hintRes);
    const steps = Array.isArray(hintRes?.hintSteps) && hintRes.hintSteps.length > 0
      ? hintRes.hintSteps.slice(0, 12)
      : hintRes?.rawHintText
        ? [String(hintRes.rawHintText).slice(0, 400)]
        : [];

    // Deduplicate by questionHash (or same slug + exact questionText)
    const existingIdx = failedNotesList.findIndex(
      (n) => (qHash && n.questionHash === qHash) || (n.slug === slug && n.questionText === qText)
    );

    const now = Date.now();
    let savedNote;
    if (existingIdx !== -1) {
      const prev = failedNotesList[existingIdx];
      savedNote = {
        ...prev,
        url: location.href,
        wrongCount: Math.max(prev.wrongCount || 0, wrongCount),
        triedAnswers: Array.from(new Set([...(prev.triedAnswers || []), ...(triedAnswers || [])])).slice(-6),
        learnedAnswer: learnedAns || prev.learnedAnswer || '',
        learnedCacheEntry: cacheEntry || prev.learnedCacheEntry || null,
        hintSteps: steps.length > 0 ? steps : prev.hintSteps || [],
        userNote: userNote || prev.userNote || '',
        status: 'todo',
        updatedAt: now
      };
      failedNotesList.splice(existingIdx, 1);
      failedNotesList.unshift(savedNote);
    } else {
      savedNote = {
        id: `note_${now}_${Math.random().toString(36).slice(2, 6)}`,
        questionHash: qHash,
        slug: slug || getCurrentExerciseSlug(),
        chapter,
        exerciseTitle: title,
        url: location.href,
        widgetType: info?.widgetType || 'unknown',
        questionText: qText,
        wrongCount,
        triedAnswers: Array.from(new Set(triedAnswers || [])).slice(-6),
        learnedAnswer: learnedAns,
        learnedCacheEntry: cacheEntry || null,
        hintSteps: steps,
        userNote: userNote || (manualBookmark ? 'Đánh dấu thủ công để tự ôn lại.' : ''),
        status: 'todo',
        createdAt: now,
        updatedAt: now
      };
      failedNotesList.unshift(savedNote);
    }

    persistFailedNotes();
    recordAnalyticsEvent({
      kind: getCurrentPageKind() === 'overview' ? 'e' : getCurrentPageKind(),
      title: `Ghi chú: ${title}`,
      pct: 0,
      icon: '📝'
    });
    renderNotesPaneIfVisible(true);
    renderOverlayStatus();
    return savedNote;
  }

  function updateFailedNote(noteId, patch = {}) {
    const idx = failedNotesList.findIndex((n) => n.id === noteId);
    if (idx === -1) return null;
    failedNotesList[idx] = { ...failedNotesList[idx], ...patch, updatedAt: Date.now() };
    persistFailedNotes();
    renderNotesPaneIfVisible(true);
    renderOverlayStatus();
    return failedNotesList[idx];
  }

  function deleteFailedNote(noteId) {
    failedNotesList = failedNotesList.filter((n) => n.id !== noteId);
    persistFailedNotes();
    renderNotesPaneIfVisible(true);
    renderOverlayStatus();
  }

  function exportFailedNotesMarkdown() {
    const lines = [
      `# Sổ tay Câu sai & Học lại Toán 12 — KAV Pro (${todayDateKey()})`,
      `Tổng số ghi chú: ${failedNotesList.length}`,
      ''
    ];
    failedNotesList.forEach((n, idx) => {
      lines.push(`## ${idx + 1}. ${n.exerciseTitle} ${n.chapter ? `(Chương ${n.chapter})` : ''} — ${n.status === 'reviewed' ? '✅ Đã ôn' : '🔴 Cần làm lại'}`);
      lines.push(`- **Link làm lại:** ${n.url}`);
      lines.push(`- **Đề bài:** ${n.questionText}`);
      if (n.wrongCount > 0) lines.push(`- **Số lần sai:** ${n.wrongCount}${n.triedAnswers?.length ? ` (Đã thử: \`${n.triedAnswers.join('`, `')}\`)` : ''}`);
      if (n.learnedAnswer) lines.push(`- **Đáp án chuẩn:** \`${n.learnedAnswer}\``);
      if (n.hintSteps?.length) {
        lines.push(`- **Cách làm (từ Gợi ý KAV):**`);
        n.hintSteps.forEach((st, i) => lines.push(`  ${i + 1}. ${st}`));
      }
      if (n.userNote) lines.push(`- **Ghi chú cá nhân:** ${n.userNote}`);
      lines.push('');
    });
    return lines.join('\n');
  }

  async function loadState() {
    return new Promise((resolve) => {
      const applyLoaded = (saved, savedCache, savedProg, savedProgByAcc, savedAnalytics, savedNotes) => {
        learnedCache = sanitizeLearnedCache(savedCache);
        discardLegacyLearnedCaches();

        if (Array.isArray(savedNotes)) {
          failedNotesList = savedNotes.filter((n) => n && typeof n === 'object' && n.id);
        }

        if (savedProgByAcc && typeof savedProgByAcc === 'object') {
          courseProgressByAccount = { ...savedProgByAcc };
        }

        if (savedProg && typeof savedProg === 'object') {
          if (typeof savedProg.accountKey === 'string' && savedProg.accountKey) {
            activeAccount = {
              ...activeAccount,
              key: savedProg.accountKey,
              label: savedProg.accountLabel || activeAccount.label,
              isLoggedIn: Boolean(savedProg.isLoggedIn)
            };
          }
          if (savedProg.items && typeof savedProg.items === 'object') {
            courseProgressMap = { ...savedProg.items };
            for (const [sl, r] of Object.entries(courseProgressMap)) {
              if (r?.completed && r?.kind === 'v') completedVideoSlugSet.add(sl);
            }
          }
          if (savedProg.mastery && typeof savedProg.mastery === 'object') {
            courseMasteryInfo = { ...courseMasteryInfo, ...savedProg.mastery };
          }
        }
        if (savedAnalytics && typeof savedAnalytics === 'object') {
          analyticsData = {
            daily: savedAnalytics.daily || {},
            recent: Array.isArray(savedAnalytics.recent) ? savedAnalytics.recent : [],
            totalStudySec: Number(savedAnalytics.totalStudySec) || 0,
            lastSavedAt: Number(savedAnalytics.lastSavedAt) || 0
          };
        }

        if (saved) {
          const isPreV72 = !saved.stateVersion || saved.stateVersion < 10;
          const isPreV73 = !saved.stateVersion || saved.stateVersion < 11;
          const upgradedVideoSpeed =
            !saved.stateVersion || saved.stateVersion < 7
              ? 2.0
              : Number(saved.videoSpeed) > 0
                ? Number(saved.videoSpeed)
                : 2.0;
          const loadedMin = isPreV73 ? 5 : parseNonNegSec(saved.minThinkSec, 5);
          const loadedMax = isPreV73 ? 15 : Math.max(loadedMin, parseNonNegSec(saved.maxThinkSec, 15));
          state = {
            ...structuredClone(DEFAULT_STATE),
            ...saved,
            videoSpeed: upgradedVideoSpeed,
            minThinkSec: loadedMin,
            maxThinkSec: loadedMax,
            neverUseHints: isPreV72 ? true : saved.neverUseHints !== false,
            autoHintSkipAfter5Fails: isPreV72 ? false : Boolean(saved.autoHintSkipAfter5Fails),
            maxWrongBeforeHintSkip: Math.max(2, Math.min(10, Number(saved.maxWrongBeforeHintSkip) || 5)),
            autoLearnFromHintAfter5Fails: saved.autoLearnFromHintAfter5Fails !== false,
            skipMasteredItems: saved.skipMasteredItems !== false,
            uiScale: Number(saved.uiScale) >= 0.75 && Number(saved.uiScale) <= 1.45 ? Number(saved.uiScale) : 1.0,
            panelWidth: Number(saved.panelWidth) >= 320 && Number(saved.panelWidth) <= 760 ? Number(saved.panelWidth) : 405,
            autoLoginEnabled: Boolean(saved.autoLoginEnabled),
            kavAccountUser: String(saved.kavAccountUser || ''),
            kavAccountPass: String(saved.kavAccountPass || ''),
            savedKavAccounts: Array.isArray(saved.savedKavAccounts) ? saved.savedKavAccounts.slice(0, 12) : [],
            pendingAutoLogin: Boolean(saved.pendingAutoLogin),
            returnUrlAfterLogin: String(saved.returnUrlAfterLogin || ''),
            geminiModel: saved.geminiModel || 'gemini-3.5-flash-lite',
            geminiMode: saved.geminiMode || 'fallback',
            geminiThinkingLevel: saved.geminiThinkingLevel || 'low',
            playlistScope: saved.playlistScope || 'single_current',
            loopsPerExercise: Math.max(1, Number(saved.loopsPerExercise) || 1),
            require100Percent: saved.require100Percent !== false,
            stateVersion: STATE_SCHEMA_VERSION,
            stats: {
              ...DEFAULT_STATE.stats,
              ...(saved.stats || {})
            }
          };
          saveState();
        } else {
          state = structuredClone(DEFAULT_STATE);
          const onKhan = location.pathname.includes('toan-lop-') || /\/(e|v|a|quiz|test)\//.test(location.pathname);
          state.isRunning = onKhan;
          state.sessionStartedAt = state.isRunning ? Date.now() : null;
          if (/\/(e|v|a|quiz|test)\//.test(location.pathname)) {
            state.lockedUrl = location.href;
          }
          saveState();
        }
        resolve();
      };

      if (hasChromeStorage()) {
        chrome.storage.local.get(
          ['kavState', LEARNED_CACHE_KEY, PROGRESS_STORE_KEY, PROGRESS_BY_ACCOUNT_KEY, ANALYTICS_STORE_KEY, FAILED_NOTES_STORE_KEY],
          (res) => {
            applyLoaded(
              res?.kavState || null,
              res?.[LEARNED_CACHE_KEY] || {},
              res?.[PROGRESS_STORE_KEY] || null,
              res?.[PROGRESS_BY_ACCOUNT_KEY] || {},
              res?.[ANALYTICS_STORE_KEY] || null,
              res?.[FAILED_NOTES_STORE_KEY] || []
            );
          }
        );
      } else {
        try {
          const raw =
            localStorage.getItem('kavState_v7') ||
            localStorage.getItem('kavState_v6') ||
            localStorage.getItem('kavState_v5') ||
            localStorage.getItem('kavState_v4');
          const rawCache = localStorage.getItem(LEARNED_CACHE_KEY);
          const rawProg = localStorage.getItem(PROGRESS_STORE_KEY);
          const rawProgByAcc = localStorage.getItem(PROGRESS_BY_ACCOUNT_KEY);
          const rawAn = localStorage.getItem(ANALYTICS_STORE_KEY);
          const rawNotes = localStorage.getItem(FAILED_NOTES_STORE_KEY);
          applyLoaded(
            raw ? JSON.parse(raw) : null,
            rawCache ? JSON.parse(rawCache) : {},
            rawProg ? JSON.parse(rawProg) : null,
            rawProgByAcc ? JSON.parse(rawProgByAcc) : {},
            rawAn ? JSON.parse(rawAn) : null,
            rawNotes ? JSON.parse(rawNotes) : []
          );
        } catch (_) {
          applyLoaded(null, {}, null, {}, null, []);
        }
      }
    });
  }

  function saveState() {
    if (hasChromeStorage()) {
      chrome.storage.local.set({ kavState: state });
    } else {
      try {
        localStorage.setItem('kavState_v7', JSON.stringify(state));
        localStorage.setItem('kavState_v6', JSON.stringify(state));
      } catch (_) {}
    }
  }

  function rememberLearnedAnswer(questionHash, entry) {
    if (!isValidQuestionHash(questionHash) || !isUsableLearnedEntry(entry)) return false;
    learnedCache[questionHash] = entry;
    persistLearnedCache();
    return true;
  }

  function forgetLearnedAnswer(questionHash) {
    if (!questionHash || !learnedCache[questionHash]) return;
    delete learnedCache[questionHash];
    persistLearnedCache();
  }

  function getEffectiveGeminiModel() {
    if (state.geminiModel === '__custom__' && state.geminiCustomModel && state.geminiCustomModel.trim()) {
      return state.geminiCustomModel.trim();
    }
    return state.geminiModel || 'gemini-3.5-flash-lite';
  }

  function getMergedToan12Catalog() {
    const base = Array.isArray(window.KAVCurriculum?.ALL_COURSE_ITEMS)
      ? window.KAVCurriculum.ALL_COURSE_ITEMS
      : [];
    const byKey = new Map();
    const result = [];
    for (const item of base) {
      const key = `${item.kind}:${item.slug}`;
      if (!byKey.has(key)) {
        byKey.set(key, item);
        result.push(item);
      }
    }
    for (const dyn of dynamicCourseCatalog) {
      if (!dyn || !dyn.slug || !dyn.kind) continue;
      const key = `${dyn.kind}:${dyn.slug}`;
      if (!byKey.has(key)) {
        byKey.set(key, dyn);
        result.push(dyn);
      }
    }
    return result;
  }

  function computeCourseSummary() {
    const items = getMergedToan12Catalog();
    const byKind = {
      e: { done: 0, total: 0 },
      qt: { done: 0, total: 0 },
      a: { done: 0, total: 0 },
      v: { done: 0, total: 0 }
    };
    const rawChMeta = window.KAVCurriculum?.CHAPTER_META;
    const chMeta = {
      1: 'Chương 1: Ứng dụng đạo hàm',
      2: 'Chương 2: Vec-tơ & Hệ tọa độ Oxyz',
      3: 'Chương 3: Nguyên hàm & Tích phân',
      4: 'Chương 4: Xác suất có điều kiện'
    };
    if (Array.isArray(rawChMeta)) {
      for (const m of rawChMeta) {
        if (m && typeof m.chapter === 'number' && m.title) chMeta[m.chapter] = m.title;
      }
    } else if (rawChMeta && typeof rawChMeta === 'object') {
      Object.assign(chMeta, rawChMeta);
    }
    const chapters = {};
    for (const chKey of [1, 2, 3, 4]) {
      chapters[chKey] = {
        chapter: chKey,
        title: chMeta[chKey] || `Chương ${chKey}`,
        done: 0,
        total: 0,
        pct: 0,
        eDone: 0,
        eTotal: 0,
        qtDone: 0,
        qtTotal: 0,
        aDone: 0,
        aTotal: 0,
        vDone: 0,
        vTotal: 0
      };
    }

    let doneItems = 0;
    let pctSum = 0;
    for (const it of items) {
      const prog = getItemProgress(it.slug);
      const isDone = Boolean(prog.completed || prog.pct >= 100);
      const itemPct = isDone ? 100 : Math.max(0, Math.min(99, Number(prog.pct) || 0));
      if (isDone) doneItems++;
      pctSum += itemPct;

      const kBucket = it.kind === 'quiz' || it.kind === 'test' ? 'qt' : it.kind;
      if (byKind[kBucket]) {
        byKind[kBucket].total++;
        if (isDone) byKind[kBucket].done++;
      }

      const ch = Number(it.chapter) || 0;
      if (chapters[ch]) {
        chapters[ch].total++;
        if (isDone) chapters[ch].done++;
        if (kBucket === 'e') { chapters[ch].eTotal++; if (isDone) chapters[ch].eDone++; }
        if (kBucket === 'qt') { chapters[ch].qtTotal++; if (isDone) chapters[ch].qtDone++; }
        if (kBucket === 'a') { chapters[ch].aTotal++; if (isDone) chapters[ch].aDone++; }
        if (kBucket === 'v') { chapters[ch].vTotal++; if (isDone) chapters[ch].vDone++; }
      }
    }

    for (const c of Object.values(chapters)) {
      c.pct = c.total > 0 ? Math.round((c.done / c.total) * 100) : 0;
    }

    const totalItems = items.length;
    const itemCompletionPct = totalItems > 0 ? Math.round(pctSum / totalItems) : 0;
    const officialMasteryPct = typeof courseMasteryInfo.pct === 'number' ? courseMasteryInfo.pct : null;
    const curSlug = getCurrentExerciseSlug();
    const currentItemProgress = curSlug ? getItemProgress(curSlug) : null;

    return {
      totalItems,
      doneItems,
      itemCompletionPct,
      officialMasteryPct,
      displayPct: officialMasteryPct !== null ? officialMasteryPct : itemCompletionPct,
      byKind,
      chapters,
      currentItemProgress
    };
  }

  let manualJumpSlug = '';

  if (typeof chrome !== 'undefined' && chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes[LEARNED_CACHE_KEY]?.newValue) {
          learnedCache = sanitizeLearnedCache(changes[LEARNED_CACHE_KEY].newValue);
        }
        if (changes[PROGRESS_BY_ACCOUNT_KEY]?.newValue && typeof changes[PROGRESS_BY_ACCOUNT_KEY].newValue === 'object') {
          courseProgressByAccount = { ...changes[PROGRESS_BY_ACCOUNT_KEY].newValue };
        }
        if (changes[PROGRESS_STORE_KEY]?.newValue) {
          const nextProg = changes[PROGRESS_STORE_KEY].newValue;
          const nextAccKey = typeof nextProg.accountKey === 'string' ? nextProg.accountKey : '';
          if (nextAccKey && nextAccKey !== activeAccount.key) {
            activeAccount = {
              ...activeAccount,
              key: nextAccKey,
              label: nextProg.accountLabel || nextAccKey,
              isLoggedIn: Boolean(nextProg.isLoggedIn)
            };
            courseProgressMap = nextProg.items && typeof nextProg.items === 'object' ? { ...nextProg.items } : {};
            courseMasteryInfo = nextProg.mastery && typeof nextProg.mastery === 'object'
              ? { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0, ...nextProg.mastery }
              : { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
            completedVideoSlugSet.clear();
            for (const [sl, val] of Object.entries(courseProgressMap)) {
              if (val && val.kind === 'v' && (val.completed || (val.pct || 0) >= 100)) {
                completedVideoSlugSet.add(sl);
              }
            }
          } else if (nextProg.items && typeof nextProg.items === 'object') {
            courseProgressMap = { ...nextProg.items };
            if (nextProg.mastery && typeof nextProg.mastery === 'object') {
              courseMasteryInfo = { ...courseMasteryInfo, ...nextProg.mastery };
            }
          }
          lastRenderedVlistSig = '';
          lastRenderedStatsSig = '';
          renderClassVideoListIfVisible(false);
          renderStatsPaneIfVisible(false);
        }
        if (changes[ANALYTICS_STORE_KEY]?.newValue) {
          analyticsData = { ...analyticsData, ...changes[ANALYTICS_STORE_KEY].newValue };
          lastRenderedStatsSig = '';
          renderStatsPaneIfVisible(false);
        }
        if (Array.isArray(changes[FAILED_NOTES_STORE_KEY]?.newValue)) {
          failedNotesList = changes[FAILED_NOTES_STORE_KEY].newValue;
          lastRenderedNotesSig = '';
          renderNotesPaneIfVisible(false);
          renderOverlayStatus();
        }
        if (changes['kavPro_firestoreLicense_v73']) {
          refreshLicenseStatus({ forceOnline: false }).catch(() => {});
        }
        if (changes.kavState?.newValue) {
          const next = changes.kavState.newValue;
          const wasRunning = state.isRunning;
          state = {
            ...structuredClone(DEFAULT_STATE),
            ...next,
            stats: {
              ...DEFAULT_STATE.stats,
              ...(next.stats || {})
            }
          };
          syncOverlayInputsFromState();
          renderOverlayStatus();
          syncWakeLockAndKeepAlive();
          if (!wasRunning && state.isRunning) {
            if (!isLicenseUnlocked()) {
              state.isRunning = false;
              saveState();
              setStatus('🔒 Chưa kích hoạt Key Firestore cho thiết bị này!', 'Cần Key');
            } else {
              setStatus('🚀 Đã bật tự động học KAV Pro v7.3!', 'Đang chạy');
            }
          } else if (wasRunning && !state.isRunning) {
            thinkProgressPct = 0;
            setStatus('⏸ Đã tạm dừng.', 'Tạm dừng');
          }
        }
      }
    });
  }

  // =========================================================================
  // 3B. Firestore 1-Key-1-Device Guard & Auto-Login / Switch Account Helpers
  // =========================================================================
  function getBuyKeyUrlSafe() {
    return window.KAVLicenseGuard?.getBuyKeyUrl
      ? window.KAVLicenseGuard.getBuyKeyUrl(licenseState.deviceId || '')
      : 'https://dk-test-v3.vercel.app/student/kav-keys';
  }

  function openBuyKeyPage() {
    const url = getBuyKeyUrlSafe();
    try {
      if (window.KAVNativeAndroid && typeof window.KAVNativeAndroid.openExternalUrl === 'function') {
        window.KAVNativeAndroid.openExternalUrl(url);
        return;
      }
    } catch (_) {}
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (_) {
      location.href = url;
    }
  }

  async function refreshLicenseStatus({ forceOnline = false } = {}) {
    if (!window.KAVLicenseGuard) {
      licenseState = { checked: true, activated: true, keyMode: '', deviceId: '', maskedKey: '', ownerName: '', reason: '' };
      return licenseState;
    }
    try {
      const deviceId = await window.KAVLicenseGuard.getOrCreateDeviceId();
      const res = await window.KAVLicenseGuard.checkSavedLicense({ forceOnline });
      licenseState = {
        checked: true,
        activated: Boolean(res?.activated),
        keyMode: res?.keyMode || '',
        deviceId: res?.deviceId || deviceId || '',
        maskedKey: res?.maskedKey || '',
        ownerName: res?.ownerName || '',
        reason: res?.reason || ''
      };
      if (!licenseState.activated && state.isRunning) {
        state.isRunning = false;
        state.sessionStartedAt = null;
        saveState();
        syncWakeLockAndKeepAlive();
      }
    } catch (err) {
      licenseState = {
        ...licenseState,
        checked: true,
        activated: false,
        reason: err?.message || 'Lỗi kiểm tra Key bản quyền.'
      };
    }
    renderLicenseGateState();
    renderOverlayStatus();
    return licenseState;
  }

  async function activateLicenseFromUi(rawKey) {
    if (!window.KAVLicenseGuard) {
      return { ok: true, activated: true };
    }
    const res = await window.KAVLicenseGuard.activateWithKey(rawKey);
    if (res && res.ok && res.activated) {
      licenseState = {
        checked: true,
        activated: true,
        keyMode: res.keyMode || 'online_once',
        deviceId: res.deviceId || licenseState.deviceId,
        maskedKey: res.maskedKey || '',
        ownerName: res.ownerName || 'Thành viên DkTEST',
        reason: ''
      };
      const modeLbl = licenseState.keyMode === 'static_device' ? 'Key Tĩnh 0-Read' : '1-Read Firestore (tự lưu)';
      kavPushLog('GQL', `🔓 Kích hoạt thành công (${modeLbl} • ${licenseState.maskedKey}) cho máy ${licenseState.deviceId}!`);
      setStatus(`🔓 Kích hoạt thành công (${modeLbl})! Key đã lưu cố định cho máy ${licenseState.deviceId}.`, 'Đã kích hoạt');
    } else {
      licenseState = {
        ...licenseState,
        checked: true,
        activated: false,
        deviceId: res?.deviceId || licenseState.deviceId,
        reason: res?.reason || '❌ Kích hoạt Key thất bại!'
      };
      kavPushLog('ERR', `🔒 Kích hoạt Key thất bại: ${licenseState.reason}`);
    }
    renderLicenseGateState();
    renderOverlayStatus();
    return res;
  }

  // =========================================================================
  // 3C. Multi-Tab Parallel Worker Protocol (Parallel Exercises + Parallel Videos)
  // =========================================================================
  function canUseExtensionParallelApi() {
    return typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.sendMessage && chrome?.runtime?.id);
  }

  function sendBgMessage(msg) {
    if (!canUseExtensionParallelApi()) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (resp) => {
          if (chrome.runtime.lastError) return resolve(null);
          resolve(resp || null);
        });
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function registerAsParallelWorker() {
    if (!canUseExtensionParallelApi()) return null;
    const res = await sendBgMessage({ type: 'KAV_WORKER_REGISTER' });
    if (res && res.ok && res.assigned && res.task) {
      activeWorkerTask = res.task;
      if (isLicenseUnlocked()) {
        state.isRunning = true;
        if (activeWorkerTask.role === 'video') {
          state.mode = 'video_auto_100';
        } else {
          state.mode = 'solve_100_mastery';
        }
        state.playlistScope = 'single_current';
      }
      kavPushLog(
        'DOM',
        `⚡ Tab này là Luồng Song Song #${activeWorkerTask.slot} (${activeWorkerTask.role === 'video' ? 'Video' : 'Bài tập'}): ${activeWorkerTask.title}`
      );
      renderWorkerBanner();
      return activeWorkerTask;
    }
    activeWorkerTask = null;
    renderWorkerBanner();
    return null;
  }

  function sendWorkerHeartbeat({ pct, status, needsFocus = false } = {}) {
    if (!activeWorkerTask || !canUseExtensionParallelApi()) return;
    const now = Date.now();
    if (!needsFocus && now - lastWorkerHeartbeatMs < 2800) return;
    lastWorkerHeartbeatMs = now;
    sendBgMessage({
      type: 'KAV_WORKER_HEARTBEAT',
      pct: typeof pct === 'number' ? pct : undefined,
      status: status || currentStatus,
      needsFocus: Boolean(needsFocus)
    }).catch(() => {});
  }

  async function notifyWorkerItemCompleted(slug) {
    if (!activeWorkerTask || !canUseExtensionParallelApi()) return false;
    const res = await sendBgMessage({
      type: 'KAV_WORKER_ITEM_DONE',
      slug: slug || activeWorkerTask.slug || getCurrentExerciseSlug()
    });
    if (res && res.ok && res.nextTask) {
      activeWorkerTask = res.nextTask;
      completedUrlStamp = '';
      resetCurrentSetTracking();
      kavPushLog('DOM', `⚡ Luồng #${activeWorkerTask.slot} nhận bài mới: ${activeWorkerTask.title}`);
      setStatus(`⚡ Luồng #${activeWorkerTask.slot} chuyển bài tiếp: ${activeWorkerTask.title}`, `Luồng #${activeWorkerTask.slot}`);
      renderWorkerBanner();
      location.assign(activeWorkerTask.url);
      return true;
    }
    if (res && res.finished) {
      kavPushLog('DOM', `👑 Luồng #${activeWorkerTask.slot} đã hoàn thành toàn bộ hàng đợi!`);
      activeWorkerTask = null;
      toggleRunning(false);
      setStatus('👑 Luồng Song Song này đã hoàn thành 100% hàng đợi!', 'Xong luồng!');
      renderWorkerBanner();
      return true;
    }
    return false;
  }

  function buildParallelQueues(exScope, vidScope) {
    const exList = window.KAVCurriculum?.getPlaylistForScope(exScope || 'mastery_full_toan12', location.href) || [];
    const exerciseQueue = exList
      .filter((it) => it && it.slug && it.url && it.kind !== 'v')
      .map((it) => ({ slug: it.slug, url: it.url, title: it.title, kind: it.kind || 'e' }));

    let videoQueue = [];
    if (vidScope === 'videos_toan12' || vidScope === 'videos_lop_12') {
      videoQueue = (window.KAVCurriculum?.TOAN_12_VIDEOS || []).map((it) => ({
        slug: it.slug,
        url: it.url,
        title: it.title,
        kind: 'v'
      }));
    } else if (window.KAVVideoCurriculum?.getVideoPlaylist) {
      videoQueue = (window.KAVVideoCurriculum.getVideoPlaylist(vidScope || 'videos_lop_12', location.href) || []).map((v) => ({
        slug: v.slug,
        url: v.url,
        title: v.title,
        kind: 'v'
      }));
    }
    return { exerciseQueue, videoQueue };
  }

  async function refreshParallelStatus() {
    if (!canUseExtensionParallelApi()) return null;
    const res = await sendBgMessage({ type: 'KAV_PARALLEL_STATUS' });
    if (res && res.ok && res.session) {
      cachedParallelSnapshot = res.session;
      renderParallelPaneIfVisible();
      return res.session;
    }
    return null;
  }

  function getDesktopScreenBounds() {
    const s = window.screen || {};
    return {
      left: Number.isFinite(s.availLeft) ? s.availLeft : 0,
      top: Number.isFinite(s.availTop) ? s.availTop : 0,
      width: Number(s.availWidth) || Number(s.width) || 1920,
      height: Number(s.availHeight) || Number(s.height) || 1032
    };
  }

  async function startParallelFromUi({
    mode = 'parallel_hybrid',
    windowLayout = 'auto_grid',
    exerciseThreads = 2,
    videoThreads = 2,
    autoFocusVideos = true,
    videoFocusRotateSec = 8,
    exScope = 'mastery_full_toan12',
    vidScope = 'videos_lop_12'
  } = {}) {
    if (!isLicenseUnlocked()) {
      setStatus('🔒 Vui lòng kích hoạt Key bản quyền trước khi bật Đa Luồng Song Song!', 'Cần Key');
      return { ok: false, reason: 'Chưa kích hoạt Key bản quyền!' };
    }
    if (!canUseExtensionParallelApi()) {
      return {
        ok: false,
        reason: '⚠️ Chế độ Tự Chia Màn Hình Song Song cần cài Chrome / Edge Extension PC (v7.5) để mở và sắp xếp các cửa sổ!'
      };
    }
    const { exerciseQueue, videoQueue } = buildParallelQueues(exScope, vidScope);
    const res = await sendBgMessage({
      type: 'KAV_PARALLEL_START',
      config: {
        mode,
        windowLayout,
        screenBounds: getDesktopScreenBounds(),
        exerciseThreads,
        videoThreads,
        autoFocusVideos,
        videoFocusRotateSec,
        skipMastered: state.skipMasteredItems !== false,
        exerciseQueue,
        videoQueue
      }
    });
    if (res && res.ok && res.session) {
      cachedParallelSnapshot = res.session;
      kavPushLog('DOM', `🪟 Đã khởi chạy ${res.spawned} cửa sổ/luồng song song (${mode} • ${windowLayout})!`);
      renderParallelPaneIfVisible();
    }
    return res || { ok: false, reason: 'Không kết nối được với Background Service Worker.' };
  }

  async function retileParallelFromUi(windowLayout = 'auto_grid') {
    if (!canUseExtensionParallelApi()) return { ok: false };
    const res = await sendBgMessage({
      type: 'KAV_PARALLEL_RETILE',
      screenBounds: getDesktopScreenBounds(),
      windowLayout
    });
    if (res && res.session) {
      cachedParallelSnapshot = res.session;
      renderParallelPaneIfVisible();
    }
    return res || { ok: false };
  }

  async function stopParallelFromUi(closeTabs = false) {
    if (!canUseExtensionParallelApi()) return { ok: false };
    const res = await sendBgMessage({ type: 'KAV_PARALLEL_STOP', closeTabs: Boolean(closeTabs) });
    if (res && res.session) {
      cachedParallelSnapshot = res.session;
      renderParallelPaneIfVisible();
    }
    return res || { ok: false };
  }

  function saveAccountToSavedList(username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (!u || !p) return false;
    if (!Array.isArray(state.savedKavAccounts)) state.savedKavAccounts = [];
    const idx = state.savedKavAccounts.findIndex((a) => a && a.user.toLowerCase() === u.toLowerCase());
    const entry = { user: u, pass: p, updatedAt: Date.now() };
    if (idx !== -1) state.savedKavAccounts.splice(idx, 1);
    state.savedKavAccounts.unshift(entry);
    if (state.savedKavAccounts.length > 10) state.savedKavAccounts.length = 10;
    state.kavAccountUser = u;
    state.kavAccountPass = p;
    saveState();
    renderSavedAccountsList();
    renderOverlayStatus();
    return true;
  }

  function removeAccountFromSavedList(username) {
    const u = String(username || '').trim().toLowerCase();
    state.savedKavAccounts = (state.savedKavAccounts || []).filter((a) => a && a.user.toLowerCase() !== u);
    saveState();
    renderSavedAccountsList();
  }

  async function performKavAutoLogin({ username, password, forceNavigate = false } = {}) {
    const u = String(username !== undefined ? username : state.kavAccountUser || '').trim();
    const p = String(password !== undefined ? password : state.kavAccountPass || '');
    if (!u || !p) {
      setStatus('⚠️ Vui lòng nhập đầy đủ Email/Tên đăng nhập và Mật khẩu KAV!', 'Thiếu TK');
      return { ok: false, reason: 'missing_credentials' };
    }
    state.kavAccountUser = u;
    state.kavAccountPass = p;
    saveAccountToSavedList(u, p);

    const onLoginPage = /\/login\b/i.test(location.pathname);
    if (!onLoginPage) {
      state.pendingAutoLogin = true;
      state.returnUrlAfterLogin =
        /\/(logout|login)\b/i.test(location.pathname) ? TARGET_EXERCISE_URL : location.href;
      saveState();
      kavPushLog('DOM', `🔑 Chuyển tới trang đăng nhập KAV để tự đăng nhập tài khoản "${u}"...`);
      setStatus(`🔑 Đang mở trang đăng nhập để tự động vào tài khoản ${u}...`, 'Mở Login...');
      if (forceNavigate || !activeAccount.isLoggedIn) {
        location.assign('https://vi.khanacademy.org/login');
        return { ok: true, navigating: true };
      }
    }

    lastLoginAttemptTs = Date.now();
    loginPageAttemptCount++;
    setStatus(`🔑 Đang tự điền Email/Mật khẩu KAV cho "${u}" (lần ${loginPageAttemptCount})...`, 'Đăng nhập...');
    kavPushLog('DOM', `🔑 Auto-Login KAV: điền tài khoản "${u}" (lần ${loginPageAttemptCount})`);

    const res = await callPageBridge('auto_fill_kav_login', { username: u, password: p }, 6000);
    if (res && res.ok) {
      state.pendingAutoLogin = true;
      saveState();
      setStatus(`✅ Đã gửi đăng nhập "${u}" — đang đợi Khan Academy chuyển trang & nạp tiến độ...`, 'Đã gửi Login');
      kavPushLog('DOM', `✅ Đã điền & bấm Đăng nhập cho "${u}" (${res.submitMethod || 'button'})`);
      return res;
    }
    setStatus(`⚠️ Chưa thấy ô đăng nhập (${res?.reason || 'đang tải trang'}) — sẽ thử lại...`, 'Đợi form');
    return res || { ok: false, reason: 'bridge_failed' };
  }

  async function performKavLogoutAndSwitch({ username, password } = {}) {
    const u = String(username !== undefined ? username : state.kavAccountUser || '').trim();
    const p = String(password !== undefined ? password : state.kavAccountPass || '');
    if (u && p) {
      saveAccountToSavedList(u, p);
      state.pendingAutoLogin = true;
      state.returnUrlAfterLogin =
        /\/(logout|login)\b/i.test(location.pathname) ? TARGET_EXERCISE_URL : location.href;
    } else {
      state.pendingAutoLogin = false;
    }
    saveState();

    // Clear in-memory account progress right away so outgoing account never bleeds into incoming account
    courseProgressMap = {};
    courseMasteryInfo = { pct: null, points: 0, maxPoints: 0, units: {}, updatedAt: 0 };
    completedVideoSlugSet.clear();
    resetCurrentSetTracking();
    lastRenderedVlistSig = '';
    lastRenderedStatsSig = '';

    kavPushLog(
      'DOM',
      u && p
        ? `🚪 Đăng xuất tài khoản cũ & tự chuyển sang "${u}"...`
        : '🚪 Đang đăng xuất tài khoản KAV hiện tại...'
    );
    setStatus(
      u && p ? `🚪 Đang đăng xuất & tự đăng nhập sang "${u}"...` : '🚪 Đang đăng xuất tài khoản KAV...',
      'Đăng xuất...'
    );

    const res = await callPageBridge('trigger_kav_logout', { redirectToLogin: true }, 6000);
    if (!res || !res.ok) {
      location.assign('https://vi.khanacademy.org/logout');
    }
    return res || { ok: true };
  }

  if (typeof chrome !== 'undefined' && chrome?.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === 'KAV_GET_LIVE_STATUS') {
        sendResponse({
          state,
          license: licenseState,
          elapsedMs: getTotalElapsedMs(),
          currentStatus,
          currentMathPreview,
          url: location.href,
          account: activeAccount,
          courseMastery: courseMasteryInfo,
          progressSummary: computeCourseSummary(),
          analytics: analyticsData,
          failedNotes: failedNotesList,
          failedNotesCount: failedNotesList.filter((n) => n.status !== 'reviewed').length,
          failedNotesTotal: failedNotesList.length
        });
        return true;
      }
      if (msg?.type === 'KAV_GET_LICENSE') {
        refreshLicenseStatus({ forceOnline: Boolean(msg.forceOnline) })
          .then((lic) => sendResponse({ ok: true, license: lic }))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_ACTIVATE_KEY') {
        activateLicenseFromUi(msg.key || '')
          .then((res) => sendResponse({ ...res, license: licenseState }))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_AUTO_LOGIN') {
        performKavAutoLogin({
          username: msg.username,
          password: msg.password,
          forceNavigate: true
        })
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_LOGOUT_SWITCH') {
        performKavLogoutAndSwitch({
          username: msg.username,
          password: msg.password
        })
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_WORKER_STOP') {
        activeWorkerTask = null;
        renderWorkerBanner();
        toggleRunning(false);
        sendResponse({ ok: true });
        return true;
      }
      if (msg?.type === 'KAV_TOGGLE_RUN') {
        toggleRunning(msg.forceState);
        sendResponse({ ok: true, state });
        return true;
      }
      if (msg?.type === 'KAV_SKIP_WAIT') {
        skipCurrentWaitFlag = true;
        sendResponse({ ok: true });
        return true;
      }
      if (msg?.type === 'KAV_NEXT_EXERCISE') {
        hopToNextItemInPlaylist(true);
        sendResponse({ ok: true });
        return true;
      }
      if (msg?.type === 'KAV_RESET_STATS') {
        resetSessionStats();
        sendResponse({ ok: true, state });
        return true;
      }
      if (msg?.type === 'KAV_EXHAUSTIVE_SCAN') {
        triggerExhaustiveScan(true, { resetBeforeScan: true })
          .then((res) =>
            sendResponse({
              ok: Boolean(res?.ok),
              account: activeAccount,
              summary: computeCourseSummary(),
              courseMastery: courseMasteryInfo
            })
          )
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      if (msg?.type === 'KAV_TEST_GEMINI') {
        const key = msg.apiKey !== undefined ? msg.apiKey : state.geminiApiKey;
        const model = msg.model || getEffectiveGeminiModel();
        if (!window.KAVGeminiSolver) {
          sendResponse({ ok: false, error: 'Chưa nạp module KAVGeminiSolver' });
          return true;
        }
        window.KAVGeminiSolver.testConnectionAndListModels(key, model)
          .then((res) => sendResponse(res))
          .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
        return true;
      }
      return false;
    });
  }

  function isVideoOnlyScope(scope) {
    const s = String(scope || '');
    return s === 'videos_toan12' || s === 'current_grade_videos' || s === 'videos_all_6_12' || /^videos_lop_\d+$/.test(s);
  }

  function isArticleOnlyScope(scope) {
    return String(scope || '') === 'articles_toan12';
  }

  window.KAVController = {
    toggleRunning: (v) => toggleRunning(v),
    skipWait: () => {
      if (!state.isRunning) toggleRunning(true);
      skipCurrentWaitFlag = true;
    },
    hopNextExercise: () => hopToNextItemInPlaylist(true),
    setScope: (scope) => {
      state.playlistScope = scope;
      if (scope === 'time_farm_integral') {
        state.mode = 'time_farm_integral';
      } else if (isVideoOnlyScope(scope)) {
        state.mode = 'video_auto_100';
      } else if (isArticleOnlyScope(scope)) {
        state.mode = 'article_auto_100';
      } else if (state.mode === 'video_auto_100' || state.mode === 'article_auto_100' || state.mode === 'time_farm_integral') {
        state.mode = 'solve_100_mastery';
      }
      state.currentExLoops = 0;
      resetCurrentSetTracking();
      if (scope === 'single_current' && /\/(e|v|a|quiz|test)\//.test(location.pathname)) {
        state.lockedUrl = location.href;
      } else if (scope === 'time_farm_integral') {
        state.lockedUrl = TARGET_EXERCISE_URL;
      }
      saveState();
      syncOverlayInputsFromState();
      renderOverlayStatus();
      renderClassVideoListIfVisible(true);
    },
    toggleNightMode: (v) => toggleNightMode(v),
    runSingleCycle: () => runSingleCycle(),
    triggerExhaustiveScan: (manual = true, opts = {}) => triggerExhaustiveScan(manual, opts),
    getActiveAccount: () => ({ ...activeAccount }),
    syncActiveAccount: (acc, opts) => syncActiveAccount(acc, opts),
    getCourseProgressMap: () => courseProgressMap,
    getAnalyticsData: () => analyticsData,
    getCourseSummary: () => computeCourseSummary(),
    getFailedNotes: () => failedNotesList,
    saveFailedQuestionNote: (opts) => saveFailedQuestionNote(opts),
    updateFailedNote: (id, patch) => updateFailedNote(id, patch),
    deleteFailedNote: (id) => deleteFailedNote(id),
    exportFailedNotesMarkdown: () => exportFailedNotesMarkdown(),
    getQuestionAttemptState: () => ({ ...questionAttemptState }),
    bookmarkCurrentQuestion: () => bookmarkCurrentQuestionManually(),
    getState: () => state,
    setStatePatch: (patch) => {
      Object.assign(state, patch || {});
      saveState();
      applyDesktopModeAndResponsiveScale();
      syncOverlayInputsFromState();
      renderOverlayStatus();
    },
    isSummaryScreenVisible: () => isSummaryScreenVisible(),
    didSummaryAchieve100Percent: () => didSummaryAchieve100Percent(),
    findIntroStartButton: () => findIntroStartButton(),
    findSummaryRedoButton: () => findSummaryRedoButton(),
    getQuestionsCompletedInCurrentSet: () => questionsCompletedInCurrentSet,
    getLicenseState: () => ({ ...licenseState }),
    refreshLicenseStatus: (opts) => refreshLicenseStatus(opts),
    activateLicense: (key) => activateLicenseFromUi(key),
    autoLogin: (opts) => performKavAutoLogin(opts),
    logoutAndSwitch: (opts) => performKavLogoutAndSwitch(opts),
    applyResponsiveScale: () => applyDesktopModeAndResponsiveScale()
  };

  // =========================================================================
  // 4. Real In-Page SPA Item Clicking (Zero Tab Switching!)
  // =========================================================================
  function getCurrentPageKind() {
    const p = location.pathname;
    if (p.includes('/v/')) return 'v';
    if (p.includes('/a/')) return 'a';
    if (p.includes('/quiz/')) return 'quiz';
    if (p.includes('/test/')) return 'test';
    if (p.includes('/e/')) return 'e';
    return 'overview';
  }

  function getCurrentExerciseSlug() {
    const m = location.pathname.match(/\/(?:e|v|a|quiz|test)\/([^/?#]+)/);
    return m ? m[1] : '';
  }

  // -------------------------------------------------------------------------
  // v6.0+ Per-set & per-question progress tracking
  // -------------------------------------------------------------------------
  function resetQuestionAttemptTracking() {
    questionAttemptState = { key: '', wrongCount: 0, triedAnswers: [] };
  }

  function resetCurrentSetTracking() {
    questionsCompletedInCurrentSet = 0;
    currentSetMistakes = 0;
    skippedWithoutLearnInCurrentSet = false;
    resetQuestionAttemptTracking();
  }

  function syncSetTrackingWithLocation() {
    if (location.pathname !== setTrackingPath) {
      setTrackingPath = location.pathname;
      resetCurrentSetTracking();
      if (manualJumpSlug && getCurrentExerciseSlug() !== manualJumpSlug) {
        manualJumpSlug = '';
      }
    }
  }

  async function navigateInPageToItem(targetItem) {
    if (!targetItem || !targetItem.url) return false;
    state.lockedUrl = targetItem.url;
    resetCurrentSetTracking();
    saveState();

    // 1. Try clicking the actual <a> link right inside Khan Academy's DOM (SPA navigation, 0 reload!)
    const clickRes = await callPageBridge('click_inpage_item', {
      targetUrl: targetItem.url,
      targetSlug: targetItem.slug
    });

    if (clickRes && clickRes.clickedInDom) {
      await sleep(1200);
      return true;
    }

    // 2. Fallback if target belongs to another chapter not rendered in current sidebar: navigate in SAME window
    location.assign(targetItem.url);
    return true;
  }

  function pickNextItemInPlaylist(effectiveScope, currentUrl, skipCompleted = false) {
    if (!window.KAVCurriculum) return null;
    const playlist = window.KAVCurriculum.getPlaylistForScope(effectiveScope, currentUrl) || [];
    if (playlist.length === 0) return null;

    const curIdx = window.KAVCurriculum.findExerciseIndexByUrl(playlist, currentUrl);
    const startIdx = curIdx === -1 ? 0 : (curIdx + 1) % playlist.length;

    if (skipCompleted) {
      for (let offset = 0; offset < playlist.length; offset++) {
        const idx = (startIdx + offset) % playlist.length;
        const candidate = playlist[idx];
        const prog = getItemProgress(candidate.slug);
        if (!prog.completed && (prog.pct || 0) < 100) {
          return { item: candidate, index: idx, total: playlist.length, allCompleted: false };
        }
      }
      return { item: null, index: -1, total: playlist.length, allCompleted: true };
    }

    return { item: playlist[startIdx], index: startIdx, total: playlist.length, allCompleted: false };
  }

  async function hopToNextItemInPlaylist(manualTrigger = false) {
    let effectiveScope = state.playlistScope;
    if (state.mode === 'video_auto_100' && effectiveScope === 'single_current') {
      effectiveScope = 'videos_toan12';
    } else if (state.mode === 'article_auto_100' && effectiveScope === 'single_current') {
      effectiveScope = 'articles_toan12';
    } else if (effectiveScope === 'single_current' && manualTrigger) {
      effectiveScope = 'mastery_full_toan12';
    }
    if (effectiveScope === 'single_current') return false;

    // If sidebar_auto, try clicking "Nội dung kế tiếp..." button directly on page first!
    if (effectiveScope === 'sidebar_auto') {
      const nextCta = Array.from(document.querySelectorAll('a[href]')).find((a) => {
        if (!isVisible(a)) return false;
        const t = normalizeText(a);
        return t.includes('nội dung kế tiếp') || t.includes('next');
      });
      if (nextCta && nextCta.href) {
        nextCta.removeAttribute('target');
        state.currentExLoops = 0;
        resetCurrentSetTracking();
        state.lockedUrl = nextCta.href;
        saveState();
        await smartClick(nextCta, { sendEnter: false });
        return true;
      }
    }

    const shouldSkipDone = !manualTrigger && state.skipMasteredItems !== false;
    const nextInfo = pickNextItemInPlaylist(effectiveScope, location.href, shouldSkipDone);
    if (nextInfo && nextInfo.allCompleted && shouldSkipDone) {
      setStatus(`👑 Toàn bộ ${nextInfo.total} mục trong lộ trình đã đạt 100% KAV!`, 'Hoàn thành 100%!');
      kavPushLog('DOM', `🎉 Đã hoàn thành 100% toàn bộ ${nextInfo.total} mục trong lộ trình [${effectiveScope}]!`);
      toggleRunning(false);
      return true;
    }

    if (nextInfo && nextInfo.item) {
      state.currentExLoops = 0;
      resetCurrentSetTracking();
      saveState();
      setStatus(
        `📚 Bấm vào mục (${nextInfo.index + 1}/${nextInfo.total}): ${nextInfo.item.title}`,
        `Mục ${nextInfo.index + 1}/${nextInfo.total}`
      );
      await navigateInPageToItem(nextInfo.item);
      return true;
    }
    return false;
  }

  // =========================================================================
  // 5. DOM Queries & Native Android Commit/Enter Support
  // =========================================================================
  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('#kav-auto-overlay, #kav-night-veil')) return false;
    const st = window.getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
      return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2;
  }

  function isReallyEnabled(el) {
    if (!el || !isVisible(el)) return false;
    const btn = el.closest('button, a, [role="button"]') || el;
    if (btn.disabled || btn.hasAttribute('disabled')) return false;
    if (btn.getAttribute('aria-disabled') === 'true') return false;
    const st = window.getComputedStyle(btn);
    if (st.pointerEvents === 'none' || st.cursor === 'not-allowed') return false;
    return true;
  }

  function normalizeText(el) {
    return (el?.innerText || el?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function resolveClickable(el) {
    if (!el) return null;
    if (el.tagName !== 'BUTTON' && el.tagName !== 'A' && el.getAttribute('role') !== 'button') {
      const innerBtn = el.querySelector('button, a[role="button"], [role="button"]');
      if (innerBtn && isVisible(innerBtn)) return innerBtn;
    }
    return el.closest('button, a, [role="button"]') || el;
  }

  async function smartClick(rawEl, { sendEnter = false, forceBridge = false } = {}) {
    const el = resolveClickable(rawEl);
    if (!el || !isVisible(el)) return false;

    if (el.tagName === 'A') el.removeAttribute('target');
    try {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch (_) {}

    const token = `kav_btn_${Date.now()}_${++clickTokenCounter}`;
    el.setAttribute('data-kav-click-target', token);

    try {
      if (!forceBridge) {
        const rect = el.getBoundingClientRect();
        const clientX = rect.left + rect.width * (0.4 + Math.random() * 0.2);
        const clientY = rect.top + rect.height * (0.4 + Math.random() * 0.2);
        const evOpts = { bubbles: true, cancelable: true, clientX, clientY, view: window };

        if (typeof el.focus === 'function') el.focus();
        el.dispatchEvent(new PointerEvent('pointerover', evOpts));
        el.dispatchEvent(new MouseEvent('mouseover', evOpts));
        el.dispatchEvent(new PointerEvent('pointerdown', evOpts));
        el.dispatchEvent(new MouseEvent('mousedown', evOpts));
        el.dispatchEvent(new PointerEvent('pointerup', evOpts));
        el.dispatchEvent(new MouseEvent('mouseup', evOpts));
        el.click();
        await sleep(320);
      }

      if (forceBridge || (el.isConnected && isReallyEnabled(el))) {
        await callPageBridge('trigger_react_click', { token, sendEnter });
      }
      if (sendEnter && window.KAVNativeAndroid && typeof window.KAVNativeAndroid.nativeSendEnter === 'function') {
        try { window.KAVNativeAndroid.nativeSendEnter(); } catch (_) {}
      }
    } finally {
      try {
        el.removeAttribute('data-kav-click-target');
      } catch (_) {}
    }
    return true;
  }

  function performAntiIdleMicroAction(focusInputToo = false) {
    try {
      const target =
        document.querySelector('.perseus-renderer, .framework-perseus, .ka-video-player-container') ||
        document.querySelector('main') ||
        document.body;
      const rect = target.getBoundingClientRect();
      const x = Math.max(
        20,
        Math.min(window.innerWidth - 20, rect.left + Math.random() * Math.max(80, rect.width))
      );
      const y = Math.max(
        20,
        Math.min(window.innerHeight - 20, rect.top + Math.random() * Math.max(80, rect.height))
      );

      const moveOpts = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window };
      target.dispatchEvent(new PointerEvent('pointermove', moveOpts));
      target.dispatchEvent(new MouseEvent('mousemove', moveOpts));
      document.dispatchEvent(new MouseEvent('mousemove', moveOpts));
      window.dispatchEvent(new Event('focus'));

      if (focusInputToo) {
        const mq = document.querySelector('.mq-editable-field');
        if (mq && isVisible(mq)) mq.click();
      }
    } catch (_) {}
  }

  function isExcludedNavArea(el) {
    if (!el) return true;
    if (
      el.closest(
        'header, [data-testid*="sidebar"], [role="group"][aria-label="Danh sách nội dung"], [aria-label*="Menu"], #kav-auto-overlay'
      )
    ) {
      return true;
    }
    const nav = el.closest('nav');
    if (nav) {
      const r = nav.getBoundingClientRect();
      if (r.left < 50 && r.height > 250 && r.width < 420) return true;
      if (r.top < 80 && r.height < 100) return true;
    }
    return false;
  }

  function findButtonsMatching({ testIds = [], exactTexts = [], partialTexts = [], requireEnabled = true }) {
    for (const sel of testIds) {
      const nodes = Array.from(document.querySelectorAll(sel));
      for (const rawNode of nodes) {
        const btn = resolveClickable(rawNode);
        if (!isVisible(btn) || isExcludedNavArea(btn)) continue;
        if (requireEnabled && !isReallyEnabled(btn)) continue;
        return btn;
      }
    }

    const candidates = Array.from(
      document.querySelectorAll('button, a[role="button"], [role="button"], a')
    ).filter((b) => isVisible(b) && !isExcludedNavArea(b) && (!requireEnabled || isReallyEnabled(b)));

    for (const btn of candidates) {
      const txt = normalizeText(btn);
      if (!txt || txt.length > 65) continue;
      if (exactTexts.includes(txt)) return btn;
    }

    for (const btn of candidates) {
      const txt = normalizeText(btn);
      if (!txt || txt.length > 65) continue;
      if (partialTexts.some((p) => txt.includes(p))) return btn;
    }

    return null;
  }

  function findNextOrSummaryButton() {
    return findButtonsMatching({
      requireEnabled: true,
      testIds: [
        '[data-testid="exercise-next-question"]',
        '[data-testid="next-question-button"]',
        '[data-testid*="next-question"]',
        '[data-testid*="show-summary"]',
        '[data-testid*="summary-button"]'
      ],
      exactTexts: [
        'câu hỏi tiếp theo',
        'câu tiếp theo',
        'tiếp theo',
        'next question',
        'hiển thị tóm tắt',
        'hiển thị bản tóm tắt',
        'xem bản tóm tắt',
        'xem bảng tổng kết',
        'hiển thị bảng tổng kết',
        'hiển thị tổng kết',
        'xem tổng kết',
        'xem tóm tắt',
        'xem kết quả',
        'show summary'
      ],
      partialTexts: [
        'câu hỏi tiếp theo',
        'hiển thị tóm tắt',
        'bản tóm tắt',
        'bảng tổng kết',
        'xem tổng kết',
        'show summary',
        'next question'
      ]
    });
  }

  // Text that marks a "start over / retry" button. Used to keep intro-start and
  // summary-redo detection strictly DISJOINT.
  const RETRY_TEXT_MARKERS = [
    'thử lại',
    'làm lại',
    'luyện tập lại',
    'bắt đầu lại',
    'try again',
    'practice again',
    'start over',
    'again'
  ];

  function isRetryLikeButton(btn) {
    if (!btn) return false;
    const tid = (btn.getAttribute('data-testid') || '').toLowerCase();
    if (tid.includes('start-over') || tid.includes('try-again') || tid.includes('again')) return true;
    const txt = normalizeText(btn);
    return RETRY_TEXT_MARKERS.some((m) => txt.includes(m));
  }

  function isCheckLikeButton(btn) {
    if (!btn) return false;
    const tid = (btn.getAttribute('data-testid') || btn.getAttribute('data-test-id') || '').toLowerCase();
    return tid.includes('check-answer');
  }

  /**
   * ONLY intro / splash start buttons ("Hãy cùng bắt đầu nào!", "Bắt đầu bài kiểm tra", "Let's go").
   * Never returns retry / start-over buttons.
   */
  function findIntroStartButton() {
    const btn = findButtonsMatching({
      requireEnabled: true,
      testIds: [
        '[data-testid="lets-go-button"]',
        '[data-testid*="lets-go"]',
        '[data-testid*="start-button"]:not([data-testid="start-over-button"])'
      ],
      exactTexts: [
        'hãy cùng bắt đầu nào!',
        'hãy cùng bắt đầu nào',
        'cùng bắt đầu nào!',
        'cùng bắt đầu nào',
        'cùng bắt đầu',
        'bắt đầu',
        'bắt đầu luyện tập',
        'bắt đầu bài kiểm tra',
        'bắt đầu thử thách',
        "let's go",
        "let's go!",
        'start'
      ],
      partialTexts: [
        'hãy cùng bắt đầu',
        'cùng bắt đầu',
        'bắt đầu nào',
        'bắt đầu bài kiểm tra',
        'bắt đầu thử thách',
        "let's go"
      ]
    });
    if (!btn) return null;
    if (btn.getAttribute('data-testid') === 'start-over-button') return null;
    if (isRetryLikeButton(btn) || isCheckLikeButton(btn)) return null;
    return btn;
  }

  /**
   * ONLY post-summary retry buttons ("Thử lại", "Làm lại", "Luyện tập lại", "Try again").
   * Never returns intro start buttons or the in-question check button.
   */
  function findSummaryRedoButton() {
    const btn = findButtonsMatching({
      requireEnabled: true,
      testIds: [
        '[data-testid="exercise-try-again"]',
        '[data-testid*="try-again"]',
        '[data-testid*="practice-again"]',
        '[data-testid*="again-button"]'
      ],
      exactTexts: [
        'thử lại',
        'làm lại',
        'luyện tập lại',
        'làm lại bài tập',
        'làm lại bài kiểm tra',
        'try again',
        'practice again'
      ],
      partialTexts: ['thử lại', 'làm lại', 'luyện tập lại', 'làm lại bài tập', 'try again', 'practice again']
    });
    if (!btn) return null;
    if (isCheckLikeButton(btn)) return null;
    const txt = normalizeText(btn);
    if (txt.includes('kiểm tra') && !txt.includes('làm lại')) return null; // "Kiểm tra lại" = check again
    return btn;
  }

  function findCheckButton(requireEnabled = false) {
    return findButtonsMatching({
      requireEnabled,
      testIds: [
        '[data-testid="exercise-check-answer"]',
        '[data-testid*="check-answer"]',
        '[data-test-id*="check-answer"]'
      ],
      exactTexts: ['kiểm tra kết quả', 'kiểm tra lại', 'kiểm tra', 'check', 'check answer', 'check again'],
      partialTexts: ['kiểm tra kết quả', 'kiểm tra lại', 'check answer']
    });
  }

  function findEnabledSkipOrHintButton() {
    return findButtonsMatching({
      requireEnabled: true,
      testIds: ['[data-testid="exercise-skip-button"]', '[data-testid*="skip-button"]'],
      exactTexts: ['gợi ý', 'bỏ qua', 'bỏ qua câu hỏi', 'hint', 'skip', 'skip for now']
    });
  }

  function findShowStepsInWrongDialogButton() {
    // 1. Inside [role="dialog"] ("Chưa chính xác! -> Hiển thị các bước")
    const dialogs = Array.from(
      document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-testid*="modal"]')
    ).filter(isVisible);
    for (const dlg of dialogs) {
      const btns = Array.from(dlg.querySelectorAll('button, [role="button"]')).filter(isReallyEnabled);
      for (const b of btns) {
        const txt = normalizeText(b);
        if (
          txt.includes('hiển thị các bước') ||
          txt.includes('xem hướng dẫn') ||
          txt.includes('sử dụng gợi ý') ||
          txt.includes('nhận gợi ý') ||
          txt.includes('show steps') ||
          txt.includes('get a hint')
        ) {
          return b;
        }
      }
    }
    // 2. Also scan visible non-sidebar buttons outside dialogs (KA inline step/hint prompts!)
    const inlineBtns = Array.from(document.querySelectorAll('main button, [role="main"] button, form button')).filter(
      (b) => isReallyEnabled(b) && !b.closest('#kav-auto-overlay') && !isExcludedNavArea(b)
    );
    for (const b of inlineBtns) {
      const txt = normalizeText(b);
      if (
        txt.includes('hiển thị các bước') ||
        txt.includes('xem hướng dẫn từng bước') ||
        txt.includes('sử dụng gợi ý') ||
        txt.includes('nhận gợi ý') ||
        txt.includes('show steps') ||
        txt.includes('get a hint')
      ) {
        return b;
      }
    }
    return null;
  }

  function findMoreHintsStepButton() {
    return findButtonsMatching({
      requireEnabled: true,
      partialTexts: ['xem thêm gợi ý', 'nhận thêm gợi ý', 'another hint', 'next hint']
    });
  }

  function findDialogConfirmButton() {
    const dialogs = Array.from(
      document.querySelectorAll('[role="dialog"], [role="alertdialog"], [data-testid*="modal"]')
    ).filter(isVisible);

    for (const dlg of dialogs) {
      if (dlg.querySelector('[role="group"][aria-label="Danh sách nội dung"]')) continue;
      const btns = Array.from(dlg.querySelectorAll('button, [role="button"]')).filter(isReallyEnabled);

      for (const b of btns) {
        const txt = normalizeText(b);
        if (txt.includes('tiếp tục cố gắng') || txt.includes('keep trying') || txt.includes('continue')) {
          return b;
        }
      }
      for (const b of btns) {
        const txt = normalizeText(b);
        if (
          txt.includes('vẫn bỏ qua') ||
          txt === 'bỏ qua' ||
          txt.includes('xem lời giải') ||
          txt === 'skip' ||
          txt.includes('move on')
        ) {
          return b;
        }
      }
    }
    return null;
  }

  // Explicit summary headings rendered INSIDE the exercise container (never sidebar).
  const SUMMARY_HEADING_PATTERNS = [
    'đã hoàn thành bài luyện tập',
    'đã hoàn thành bài kiểm tra',
    'hoàn thành thử thách',
    'bạn đã hoàn thành bài'
  ];

  function isInsideSidebarOrNav(el) {
    if (!el) return true;
    if (isExcludedNavArea(el)) return true;
    if (el.closest('aside, [data-testid*="sidebar"], [data-testid*="content-list"], [aria-label="Danh sách nội dung"]')) {
      return true;
    }
    // Sidebar items are links to other /e/ /v/ /quiz/ pages; summary headings are not links.
    if (el.closest('a[href]')) return true;
    return false;
  }

  function findSummaryScoreBadge() {
    const badges = Array.from(document.querySelectorAll('[aria-label*="trả lời đúng"], [aria-label*="correct answers"]'));
    for (const b of badges) {
      if (!isVisible(b) || isInsideSidebarOrNav(b)) continue;
      return b;
    }
    return null;
  }

  function findExplicitSummaryHeading() {
    const scope =
      document.querySelector('[data-testid="exercise-problem-area"], #problem-area, main, [role="main"]') ||
      document.body;
    if (!scope) return null;

    const candidates = Array.from(
      scope.querySelectorAll('h1, h2, h3, h4, [role="heading"], [data-testid*="summary"], div, span, p')
    );
    for (const el of candidates) {
      if (!isVisible(el) || isInsideSidebarOrNav(el)) continue;
      // Skip large wrapper divs that contain navigation/sidebars or many child blocks
      if (
        (el.tagName === 'DIV' || el.tagName === 'SECTION') &&
        el.children &&
        el.children.length > 4 &&
        !(el.getAttribute('data-testid') || '').includes('summary')
      ) {
        continue;
      }
      const t = normalizeText(el);
      if (!t || t.length > 220) continue;
      if (SUMMARY_HEADING_PATTERNS.some((p) => t.includes(p))) return el;
    }
    return null;
  }

  /**
   * Summary screen = the set was ACTUALLY played (>= 1 question transitioned) or an explicit
   * summary heading / score badge is visible inside the exercise area. The intro splash
   * ("Bạn đã sẵn sàng luyện tập?" + "Hãy cùng bắt đầu nào!") can NEVER be a summary.
   */
  function isSummaryScreenVisible() {
    syncSetTrackingWithLocation();
    if (hasEditableQuestionWidget()) return false;
    if (findIntroStartButton()) return false;
    if (findSummaryScoreBadge() || findExplicitSummaryHeading()) return true;
    if (questionsCompletedInCurrentSet >= 1 && (findSummaryRedoButton() || findDoneSummaryButton())) {
      return true;
    }
    return false;
  }

  function parseScoreFromText(txt) {
    const s = String(txt || '').replace(/\s+/g, ' ');
    let m = s.match(/(\d+)\s*\/\s*(\d+)\s*câu(?:\s+trả\s+lời)?\s+đúng/i);
    if (m) return { got: Number(m[1]), total: Number(m[2]) };
    m = s.match(/(\d+)\s*trên\s*(\d+)\s*câu(?:\s+trả\s+lời)?\s+đúng/i);
    if (m) return { got: Number(m[1]), total: Number(m[2]) };
    m = s.match(/trả\s+lời\s+đúng\s+(\d+)\s*(?:\/|trên)\s*(\d+)/i);
    if (m) return { got: Number(m[1]), total: Number(m[2]) };
    m = s.match(/độ chính xác\s*:?\s*(\d+(?:[.,]\d+)?)\s*%/i);
    if (m) {
      const pct = Number(m[1].replace(',', '.'));
      return { got: pct, total: 100 };
    }
    return null;
  }

  function getSummaryCardText() {
    const anchor = findSummaryScoreBadge() || findExplicitSummaryHeading() || findSummaryRedoButton();
    if (!anchor) return '';
    let card = anchor;
    for (let i = 0; i < 5 && card.parentElement; i++) {
      const parent = card.parentElement;
      if (parent === document.body || parent.tagName === 'MAIN' || isInsideSidebarOrNav(parent)) break;
      if (
        parent.querySelector &&
        parent.querySelector('aside, nav, [data-testid*="sidebar"], [aria-label="Danh sách nội dung"]')
      ) {
        break;
      }
      card = parent;
    }
    return card.innerText || card.textContent || '';
  }

  /**
   * 100% ONLY when the set was really played (>= 1 question, 0 mistakes) AND an explicit summary
   * score badge (`[aria-label*="trả lời đúng"]` X trên Y -> X === Y) or summary-card score
   * ("X/Y câu đúng" / "Độ chính xác 100%") confirms 100%. NEVER checks `mainTxt.includes('100%')`!
   */
  function didSummaryAchieve100Percent() {
    syncSetTrackingWithLocation();
    if (questionsCompletedInCurrentSet < 1 || currentSetMistakes !== 0) return false;

    const badge = findSummaryScoreBadge();
    if (badge) {
      const aria = badge.getAttribute('aria-label') || '';
      const m = aria.match(/(\d+)\s*trên\s*(\d+)/i) || aria.match(/(\d+)\s*(?:of|\/)\s*(\d+)/i);
      if (m) return Number(m[2]) > 0 && Number(m[1]) === Number(m[2]);
    }

    const cardTxt = getSummaryCardText();
    const score = parseScoreFromText(cardTxt);
    if (score) return score.total > 0 && score.got === score.total;

    // Fallback ONLY if an explicit summary heading is rendered without a numeric score widget
    // (e.g. some special challenge banners), and never if any <100% percentage appears in the card.
    if (findExplicitSummaryHeading()) {
      const anyPct = cardTxt.match(/(\d+(?:[.,]\d+)?)\s*%/);
      if (anyPct) return Number(anyPct[1].replace(',', '.')) === 100;
      return true;
    }
    return false;
  }

  function findDoneSummaryButton() {
    return findButtonsMatching({
      requireEnabled: true,
      testIds: ['[data-testid*="done-button"]'],
      exactTexts: ['xong', 'hoàn thành', 'tiếp tục', 'done', 'keep going'],
      partialTexts: ['nội dung kế tiếp']
    });
  }

  function hasEditableQuestionWidget() {
    const root =
      document.querySelector('.perseus-renderer:not(.perseus-hint-renderer), .framework-perseus') ||
      document.querySelector('main') ||
      document.body;
    const mq = Array.from(root.querySelectorAll('.mq-editable-field')).find(
      (el) => isVisible(el) && !el.closest('.perseus-hint-renderer, [data-testid*="hint"]')
    );
    if (mq) return true;

    const radios = Array.from(
      root.querySelectorAll(
        'button[aria-label*="Đáp án"], button[aria-label*="Choice"], [data-testid*="choice-icon"], button[role="radio"], .perseus-radio-option'
      )
    ).filter(isVisible);
    if (radios.length >= 2) return true;

    const numInput = Array.from(
      root.querySelectorAll('input[data-testid="input-with-examples"], input.perseus-input, input[type="text"], input[type="number"]')
    ).find((el) => isVisible(el) && !el.closest('.mq-textarea') && !el.closest('#kav-auto-overlay'));
    if (numInput) return true;

    const dropdown = Array.from(
      root.querySelectorAll('select.perseus-dropdown, select, button[role="combobox"], [data-testid*="dropdown"] button')
    ).find((el) => isVisible(el) && !el.closest('#kav-auto-overlay') && !el.closest('.perseus-hint-renderer'));
    return Boolean(dropdown);
  }

  // =========================================================================
  // 6. Auto Video 100% (KAV-Verified + Default x2 Muted) & Auto Article
  // =========================================================================
  let videoWatchTracker = {
    path: '',
    startedAt: 0,
    ytEndedSince: 0,
    replayPasses: 0
  };

  async function handleVideoItemCycle() {
    if (videoWatchTracker.path !== location.pathname) {
      videoWatchTracker = {
        path: location.pathname,
        startedAt: Date.now(),
        ytEndedSince: 0,
        replayPasses: 0
      };
    }

    const speed = Number(state.videoSpeed) > 0 ? Number(state.videoSpeed) : 2.0;
    const vid = await callPageBridge('video_control', {
      mute: true,
      playbackRate: speed,
      forceReplay: false,
      keepSidebarOpen: state.alwaysOpenSidebar !== false
    });

    if (Array.isArray(vid?.completedSlugs)) {
      vid.completedSlugs.forEach((s) => completedVideoSlugSet.add(s));
    }
    if (vid?.progressBySlug || vid?.courseMastery) {
      mergeProgressMap(vid.progressBySlug, vid.courseMastery);
    }

    if (!vid || !vid.hasVideo) {
      setStatus('🎬 Đang đợi trình phát video Khan Academy khởi tạo (x2 • 🔇)...', 'Đợi video...');
      kavPushLog('TICK', `Đợi trình phát Video khởi tạo | Sidebar=${vid?.sidebarOpen ? 'MỞ' : 'ĐÓNG'}`);
      return;
    }

    const dur = vid.duration || 0;
    const cur = vid.currentTime || 0;
    const ytPct = dur > 0 ? Math.min(100, Math.round((cur / dur) * 100)) : 0;
    const kavPct = typeof vid.kavPct === 'number' ? vid.kavPct : 0;
    const kavDone = Boolean(vid.kavCompleted) && (vid.pendingMutations || 0) === 0;
    if (kavDone && vid.slug) completedVideoSlugSet.add(vid.slug);
    thinkProgressPct = vid.isLoggedIn ? kavPct : ytPct;

    kavPushLog(
      'TICK',
      `VIDEO YT=${formatMinSec(cur)}/${formatMinSec(dur)} (${ytPct}%) [x${speed} 🔇 st=${vid.playerState}] | KAV=${kavDone ? 100 : kavPct}% (done=${kavDone}, src=${vid.kavCompletionSource || 'pending'}, gql=${vid.pendingMutations || 0}) | Sidebar=${vid.sidebarOpen ? 'MỞ' : 'ĐÓNG'}`
    );

    const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta(
      state.playlistScope === 'single_current' ? 'current_grade_videos' : state.playlistScope,
      location.href
    );
    const badge = exMeta ? `[Video ${exMeta.index + 1}/${exMeta.total}] ` : '';
    const kavStateLabel = kavDone
      ? '✅ KAV Đã tính 100%'
      : !vid.isLoggedIn
        ? '⚠️ Khách (Chưa đăng nhập KAV)'
        : videoWatchTracker.replayPasses > 0
          ? `🔄 Đang chạy bồi lần ${videoWatchTracker.replayPasses} (${kavPct}%)`
          : `⏳ KAV ghi nhận ~${kavPct}%`;

    currentMathPreview =
      `🎬 ${badge}${exMeta?.item?.title || document.title}\n` +
      `▶ YT (x${speed} • 🔇): ${formatMinSec(cur)} / ${formatMinSec(dur)} (${ytPct}%) | ${kavStateLabel}`;

    // 1. Official KAV 100% completion verified (or unauthenticated guest ended)
    const guestReady = !vid.isLoggedIn && vid.ytEnded;
    const maxSafetyExceeded =
      vid.ytEnded &&
      videoWatchTracker.replayPasses >= 2 &&
      dur > 0 &&
      Date.now() - videoWatchTracker.startedAt > Math.max(45000, dur * 1250);

    if ((kavDone || guestReady || maxSafetyExceeded) && completedUrlStamp !== location.pathname) {
      completedUrlStamp = location.pathname;
      thinkProgressPct = 100;
      const vSlug = vid.slug || getCurrentExerciseSlug();
      if (vSlug) {
        completedVideoSlugSet.add(vSlug);
        mergeProgressMap({
          [vSlug]: {
            slug: vSlug,
            kind: 'v',
            pct: 100,
            status: 'COMPLETE',
            label: 'Đã xem 100%',
            completed: true,
            source: kavDone ? 'kav-gql' : 'video-ended'
          }
        });
      }
      setStatus('✅ KAV đã ghi nhận chuẩn 100% video! Đang chuyển sang video mới...', '100% KAV!');
      await sleep(guestReady ? 2600 : 1600);
      state.stats.videosWatched = (state.stats.videosWatched || 0) + 1;
      saveState();
      recordAnalyticsEvent({
        kind: 'v',
        title: exMeta?.item?.title || vSlug || 'Video KAV',
        pct: 100,
        icon: '🎬',
        metric: 'video'
      });

      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(vSlug);
        return;
      }
      if (state.playlistScope !== 'single_current' || state.mode === 'video_auto_100') {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    // Report live heartbeat to Parallel Orchestrator (request foreground focus if paused or >= 85% so KAV credits 100%!)
    if (activeWorkerTask) {
      sendWorkerHeartbeat({
        pct: Math.max(ytPct, kavPct),
        status: `YT ${ytPct}% • KAV ${kavPct}%`,
        needsFocus: Boolean(ytPct >= 85 || (vid.ytEnded && !kavDone) || vid.playerState !== 1)
      });
    }

    // 2. YouTube hit the end, BUT KAV has NOT confirmed 100% completion yet -> NEVER skip early!
    if (vid.isLoggedIn && vid.ytEnded && !kavDone) {
      if (!videoWatchTracker.ytEndedSince) {
        videoWatchTracker.ytEndedSince = Date.now();
      }
      const waitedMs = Date.now() - videoWatchTracker.ytEndedSince;
      if (waitedMs < 6500 || (vid.pendingMutations || 0) > 0) {
        setStatus(
          `⏳ YT đã hết (${ytPct}%) — Đang đợi máy chủ KAV chốt 100% (${Math.ceil((6500 - Math.min(6500, waitedMs)) / 1000)}s)...`,
          `Đợi KAV ${kavPct}%`
        );
        return;
      }

      // KAV still < 100% (e.g. 2x wall-clock delta < 90% duration) -> rewind & top-up at x2 muted!
      videoWatchTracker.replayPasses++;
      videoWatchTracker.ytEndedSince = 0;
      setStatus(
        `🔄 KAV mới tính ${kavPct}% (chưa đủ 100%) — Tự tua phát bồi x${speed} tắt tiếng đến khi KAV chốt 100%!`,
        `Bồi KAV ${kavPct}%`
      );
      await callPageBridge('video_control', {
        mute: true,
        playbackRate: speed,
        forceReplay: true
      });
      return;
    }

    videoWatchTracker.ytEndedSince = 0;
    setStatus(
      `🎬 Xem x${speed} 🔇: YT ${ytPct}% • Tiến độ KAV: ${kavPct}%`,
      `KAV ${kavPct}%`
    );
    performAntiIdleMicroAction(false);
  }

  let articleWatchTracker = {
    path: '',
    startedAt: 0,
    bottomReachedAt: 0,
    steps: 0
  };

  async function handleArticleItemCycle() {
    if (articleWatchTracker.path !== location.pathname) {
      articleWatchTracker = {
        path: location.pathname,
        startedAt: Date.now(),
        bottomReachedAt: 0,
        steps: 0
      };
    }

    if (completedUrlStamp === location.pathname) {
      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(slug);
        return;
      }
      if (state.playlistScope !== 'single_current' || state.mode === 'article_auto_100') {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    const slug = getCurrentExerciseSlug();
    const artMeta = window.KAVCurriculum?.getCurrentExerciseMeta(
      state.playlistScope === 'single_current' ? 'articles_toan12' : state.playlistScope,
      location.href
    );
    const title = artMeta?.item?.title || document.title || slug;
    const badge = artMeta ? `[Ôn tập ${artMeta.index + 1}/${artMeta.total}] ` : '[Ôn tập] ';

    // Smoothly scroll the real KAV article container (`div[data-testid="article-renderer-scroll-container"]`)
    articleWatchTracker.steps++;
    const art = await callPageBridge('article_control', {
      stepFraction: 0.22,
      scrollToBottom: articleWatchTracker.steps >= 6,
      keepSidebarOpen: state.alwaysOpenSidebar !== false
    });

    if (art?.progressBySlug) {
      mergeProgressMap(art.progressBySlug);
    }

    if (!art || !art.hasArticle) {
      setStatus('📖 Đang đợi nội dung bài ôn tập tải xong...', 'Đợi bài đọc...');
      return;
    }

    thinkProgressPct = Math.min(100, art.scrollPct || 0);
    currentMathPreview =
      `📖 ${badge}${title}\n` +
      `⬇️ Cuộn khung bài đọc: ${art.scrollPct}% (${art.scrollTop}/${art.maxScroll}px) • Ping KAV: ${art.gqlPings || 0} • ${art.kavCompleted ? '✅ KAV 100%' : '⏳ Đang lên %'}`;

    kavPushLog(
      'ART',
      `📖 Bài ôn tập [${slug}] cuộn ${art.scrollPct}% (${art.scrollTop}/${art.maxScroll}px) | GQL=${art.gqlPings || 0} | sidebarDone=${Boolean(art.sidebarCompleted)} | kavDone=${Boolean(art.kavCompleted)}`
    );

    // Wait briefly at the bottom so KAV fires updateUserArticleProgress & bigbingo READING
    if (art.atBottom) {
      if (!articleWatchTracker.bottomReachedAt) {
        articleWatchTracker.bottomReachedAt = Date.now();
      }
      const waitedAtBottom = Date.now() - articleWatchTracker.bottomReachedAt;
      const readyToFinish =
        art.kavCompleted ||
        (art.gqlPings || 0) >= 2 ||
        waitedAtBottom >= (art.isLoggedIn ? 3800 : 1800);

      if (!readyToFinish) {
        setStatus(
          `📖 Đã lướt 100% bài ôn tập — Đang chờ KAV xác nhận dấu tích (${Math.ceil((3800 - Math.min(3800, waitedAtBottom)) / 1000)}s)...`,
          'Chốt KAV...'
        );
        performAntiIdleMicroAction(false);
        return;
      }

      completedUrlStamp = location.pathname;
      thinkProgressPct = 100;
      if (slug) {
        mergeProgressMap({
          [slug]: {
            slug,
            kind: 'a',
            pct: 100,
            status: 'COMPLETE',
            label: 'Đã đọc 100%',
            completed: true,
            source: art.kavCompleted ? 'kav-gql' : 'article-scroll'
          }
        });
      }
      state.stats.articlesRead = (state.stats.articlesRead || 0) + 1;
      saveState();
      recordAnalyticsEvent({
        kind: 'a',
        title,
        pct: 100,
        icon: '📖',
        metric: 'article'
      });
      kavPushLog('ART', `✅ Hoàn thành 100% bài ôn tập: ${title}`);
      setStatus(`✅ Đã lướt xong 100% bài ôn tập "${title}"!`, 'Ôn tập 100%!');
      await sleep(1100);
      thinkProgressPct = 0;

      if (activeWorkerTask) {
        await notifyWorkerItemCompleted(slug);
        return;
      }
      if (state.playlistScope !== 'single_current' || state.mode === 'article_auto_100') {
        await hopToNextItemInPlaylist(false);
      }
      return;
    }

    setStatus(`📖 Đang lướt bài ôn tập (${art.scrollPct}%) để lên % KAV...`, `Lướt ${art.scrollPct}%`);
    performAntiIdleMicroAction(false);
    await sleep(900);
  }

  // =========================================================================
  // 7. Submit, Native Android Enter Commit, & Step-by-Step Hint Self-Learning
  // =========================================================================
  async function waitWithThinkingSimulation(totalMs, labelPrefix, miniPrefix, shouldFocusInputMidway = false) {
    skipCurrentWaitFlag = false;
    if (!totalMs || totalMs <= 0) {
      thinkProgressPct = 0;
      return state.isRunning;
    }
    const start = Date.now();
    let lastMicroAction = start;
    let focusedMidway = false;
    const tickStepMs = totalMs <= 1200 ? 100 : 220;

    while (state.isRunning) {
      if (skipCurrentWaitFlag) {
        skipCurrentWaitFlag = false;
        break;
      }
      const now = Date.now();
      const elapsed = now - start;
      if (elapsed >= totalMs) break;

      const remainSec = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
      thinkProgressPct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setStatus(`${labelPrefix} (còn ${remainSec}s)`, `${miniPrefix} ${remainSec}s`);

      if (now - lastMicroAction >= randomBetween(10000, 14000)) {
        lastMicroAction = now;
        performAntiIdleMicroAction(false);
        syncWakeLockAndKeepAlive();
      }
      if (shouldFocusInputMidway && !focusedMidway && elapsed >= totalMs * 0.55) {
        focusedMidway = true;
        performAntiIdleMicroAction(true);
      }
      if (checkAndHandleTargetDurationReached()) return false;
      await sleep(Math.min(tickStepMs, Math.max(20, totalMs - elapsed)));
    }

    thinkProgressPct = 0;
    renderOverlayStatus();
    return state.isRunning;
  }

  function checkAndHandleTargetDurationReached() {
    if (!state.isRunning) return true;
    const limitMin = Number(state.targetDurationMin) || 0;
    if (limitMin <= 0) return false;
    if (getTotalElapsedMs() >= limitMin * 60 * 1000) {
      toggleRunning(false);
      setStatus(`✅ Đã đạt mục tiêu ${limitMin} phút! Tự động dừng.`, 'Hoàn thành');
      return true;
    }
    return false;
  }

  async function clickAndVerifyNextTransition(nextBtn) {
    if (!nextBtn || !state.isRunning) return false;
    const label = nextBtn.innerText.trim() || 'Câu hỏi tiếp theo';
    const isFast = parseNonNegSec(state.maxThinkSec, 1) <= 1;

    const ok = await waitWithThinkingSimulation(
      isFast ? randomBetween(200, 420) : randomBetween(1400, 2500),
      `➡️ Chuẩn bị bấm "${label}"`,
      'Qua câu',
      false
    );
    if (!ok) return false;

    const target = findNextOrSummaryButton() || nextBtn;
    setStatus(`➡️ Đang bấm "${label}"...`, 'Bấm Tiếp...');
    syncSetTrackingWithLocation();
    await smartClick(target, { sendEnter: true });

    for (let i = 0; i < 6; i++) {
      await sleep(420);
      const dlg = findDialogConfirmButton();
      if (dlg) {
        await smartClick(dlg, { sendEnter: true });
        await sleep(450);
      }
      const stillNext = findNextOrSummaryButton();
      if (!stillNext || findSummaryScoreBadge() || findExplicitSummaryHeading()) {
        questionsCompletedInCurrentSet++;
        return true;
      }
      if (i === 2) {
        await smartClick(stillNext, { sendEnter: true, forceBridge: true });
      }
    }
    return false;
  }

  /**
   * Commits input on Android APK (using native OS InputConnection + Enter key)
   * AND clicks "Kiểm tra kết quả", polling for "Câu hỏi tiếp theo" or Wrong-Answer dialog.
   */
  async function submitCheckAndAwaitNext(typedPlainText = null) {
    // On Android APK: if Check button isn't enabled yet after JS fill, commit via native OS IME + Enter!
    if (window.KAVNativeAndroid) {
      if (!findCheckButton(true) && typedPlainText !== null && typeof window.KAVNativeAndroid.nativeCommitText === 'function') {
        try {
          window.KAVNativeAndroid.nativeCommitText(String(typedPlainText));
          await sleep(220);
        } catch (_) {}
      }
      if (typeof window.KAVNativeAndroid.nativeSendEnter === 'function') {
        try {
          window.KAVNativeAndroid.nativeSendEnter();
          await sleep(300);
        } catch (_) {}
      }
    }

    // Check if nativeSendEnter already submitted & revealed Next!
    const fastNext = findNextOrSummaryButton();
    if (fastNext) return fastNext;

    const enabledCheckBtn = findCheckButton(true);
    if (enabledCheckBtn) {
      setStatus('✅ Đang bấm "Kiểm tra kết quả"...', 'Kiểm tra...');
      await smartClick(enabledCheckBtn, { sendEnter: true });
    }

    for (let poll = 0; poll < 13 && state.isRunning; poll++) {
      await sleep(420);

      // If wrong-answer dialog ("Hiển thị các bước") appeared, return null immediately so hint-learner handles it!
      if (findShowStepsInWrongDialogButton()) return null;

      const dlg = findDialogConfirmButton();
      if (dlg) await smartClick(dlg, { sendEnter: true });

      const appearedNext = findNextOrSummaryButton();
      if (appearedNext) return appearedNext;

      if (poll === 3) {
        const retryCheck = findCheckButton(true);
        if (retryCheck) {
          await smartClick(retryCheck, { sendEnter: true, forceBridge: true });
        }
      }
    }
    return null;
  }

  function buildAlternateNumericValue(rawVal) {
    const s = String(rawVal || '').trim().replace(/\s+/g, '');
    if (!s) return null;
    const fracM = s.match(/^(-?\d+)\/(\d+)$/);
    if (fracM) {
      const n = Number(fracM[1]);
      const d = Number(fracM[2]);
      if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
      const dec = n / d;
      const exactStr = String(Number(dec.toFixed(6)));
      const round2 = Number(dec.toFixed(2));
      return exactStr.length <= 7 ? exactStr : String(round2);
    }
    const decM = s.match(/^-?\d+\.\d+$/);
    if (decM) {
      const val = Number(s);
      if (!Number.isFinite(val)) return null;
      for (let d = 2; d <= 100; d++) {
        const n = Math.round(val * d);
        if (Math.abs(n / d - val) < 1e-6) {
          const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
          const g = gcd(n, d);
          return `${n / g}/${d / g}`;
        }
      }
    }
    return null;
  }

  async function trySmartRadioChoices(info, alreadyTriedIndex = -1, attemptState = null, maxFails = 5) {
    if (!Array.isArray(info?.choices) || info.choices.length < 2 || info.multipleSelect) {
      return false;
    }

    const triedLabels = new Set(attemptState?.triedAnswers || []);
    const isFast = parseNonNegSec(state.maxThinkSec, 1) <= 1;
    for (let idx = 0; idx < info.choices.length && state.isRunning; idx++) {
      if (idx === alreadyTriedIndex) continue;
      if (attemptState && state.autoHintSkipAfter5Fails === true && attemptState.wrongCount >= maxFails) {
        return false;
      }
      const letter = String.fromCharCode(65 + idx);
      const label = `Đáp án ${letter}`;
      if (triedLabels.has(label)) continue;

      if (idx > 0 || alreadyTriedIndex !== -1) currentSetMistakes++;
      setStatus(`🔍 Đang dò đáp án ${letter}...`, `Dò ${letter}...`);
      await callPageBridge('select_radio', { choiceIndex: idx });
      await sleep(isFast ? 220 : 450);

      const nextBtn = await submitCheckAndAwaitNext();
      if (nextBtn) {
        const winningChoice = info.choices[idx];
        rememberLearnedAnswer(info.questionHash, {
          kind: 'choice_content',
          content: winningChoice.content || winningChoice.latex || winningChoice.text
        });
        resetQuestionAttemptTracking();
        state.stats.solved = (state.stats.solved || 0) + 1;
        saveState();
        currentMathPreview = `✅ Đã tìm ra & ghi nhớ đáp án đúng (${letter}): ${winningChoice.text || winningChoice.latex}`;
        renderOverlayStatus();
        await clickAndVerifyNextTransition(nextBtn);
        return true;
      }

      if (attemptState) {
        attemptState.wrongCount++;
        triedLabels.add(label);
        if (!attemptState.triedAnswers.includes(label)) attemptState.triedAnswers.push(label);
        kavPushLog('SOLVE', `⚠️ Thử ${label} chưa đúng (sai ${attemptState.wrongCount}/${maxFails})`);
      }
    }
    return false;
  }

  /**
   * Universal All-Widget Step-by-Step Hint Learner (v6.2):
   * Works for expression, numeric, single radio, multi-select radio, dropdown, and multi-widget!
   */
  async function applyHintResultToWidgets(hintRes, info) {
    if (!hintRes || !hintRes.ok) return { applied: false, plainText: null, cacheEntry: null };

    if (hintRes.kind === 'choice_content' && typeof hintRes.choiceIndex === 'number' && hintRes.choiceIndex >= 0) {
      kavPushLog('HINT', `☑️ Khớp đáp án trắc nghiệm #${String.fromCharCode(65 + hintRes.choiceIndex)} từ Gợi ý: ${hintRes.content}`);
      await callPageBridge('select_radio', { choiceIndex: hintRes.choiceIndex });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'choice_content', content: hintRes.content }
      };
    }

    if (hintRes.kind === 'multi_choice_contents' && Array.isArray(hintRes.choiceIndices) && hintRes.choiceIndices.length > 0) {
      kavPushLog('HINT', `☑️ Khớp ${hintRes.choiceIndices.length} đáp án chọn nhiều từ Gợi ý`);
      await callPageBridge('select_multiple_radios', { choiceIndices: hintRes.choiceIndices });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'multi_choice_contents', contents: hintRes.contents || [] }
      };
    }

    if (hintRes.kind === 'dropdown' && hintRes.optionText) {
      kavPushLog('HINT', `🔽 Khớp Dropdown từ Gợi ý: ${hintRes.optionText}`);
      await callPageBridge('select_dropdown', { optionIndex: hintRes.optionIndex, optionText: hintRes.optionText });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'dropdown', optionIndex: hintRes.optionIndex, optionText: hintRes.optionText }
      };
    }

    if (hintRes.kind === 'multi_widget' && Array.isArray(hintRes.inputs) && hintRes.inputs.length >= 2) {
      kavPushLog('HINT', `✍️ Khớp Multi-Widget từ Gợi ý: [${hintRes.inputs.join(', ')}] + radio=${hintRes.choiceIndex}`);
      await callPageBridge('fill_multi_widgets', { inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1 });
      return {
        applied: true,
        plainText: null,
        cacheEntry: { kind: 'multi_widget', inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1 }
      };
    }

    if (hintRes.latex && !isPoisonedLearnedValue(hintRes.latex)) {
      const ks = window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(hintRes.latex) : [];
      const fillVal =
        info?.widgetType === 'numeric'
          ? String(hintRes.latex).replace(/\\frac\{(-?\d+)\}\{(\d+)\}/, '$1/$2')
          : hintRes.latex;
      kavPushLog('HINT', `✍️ Trích xuất công thức từ Gợi ý: ${fillVal} (${ks.length} phím)`);
      await callPageBridge('fill_answer', { latex: fillVal, keystrokes: ks });
      return {
        applied: true,
        plainText: fillVal,
        cacheEntry: { kind: 'input', latex: fillVal, keystrokes: ks }
      };
    }

    return { applied: false, plainText: null, cacheEntry: null };
  }

  async function learnViaHintsAndCompleteQuestion(info) {
    currentSetMistakes++;
    setStatus('💡 Đang mở từng bước Gợi ý để tự học đáp án chuẩn...', 'Học gợi ý...');
    kavPushLog('HINT', `Bắt đầu tự học Gợi ý cho widget=${info?.widgetType || 'unknown'} (multi=${Boolean(info?.multipleSelect)})`);

    // Step A: Probe once if "Hiển thị các bước" / "Gợi ý" isn't visible yet (works for ALL widget types!)
    if (!findShowStepsInWrongDialogButton()) {
      const wt = info?.widgetType || 'none';
      if (wt === 'numeric' || wt === 'expression') {
        await callPageBridge('fill_answer', { latex: '0', keystrokes: ['0'] });
      } else if (wt === 'radio' && Array.isArray(info?.choices) && info.choices.length > 0) {
        await callPageBridge('select_radio', { choiceIndex: 0 });
      } else if (wt === 'dropdown') {
        await callPageBridge('select_dropdown', { optionIndex: 0 });
      } else if (wt === 'multi_widget') {
        const zeros = Array(Math.max(2, Number(info?.inputCount) || 2)).fill('0');
        await callPageBridge('fill_multi_widgets', { inputs: zeros, choiceIndex: 0 });
      }
      await sleep(320);
      const checkBtn = findCheckButton(true);
      if (checkBtn) {
        await smartClick(checkBtn, { sendEnter: true });
        await sleep(950);
      }
      const luckyNext = findNextOrSummaryButton();
      if (luckyNext) {
        currentSetMistakes = Math.max(0, currentSetMistakes - 1);
        if (wt === 'numeric' || wt === 'expression') {
          rememberLearnedAnswer(info?.questionHash, { kind: 'input', latex: '0', keystrokes: ['0'] });
        }
        state.stats.solved = (state.stats.solved || 0) + 1;
        saveState();
        kavPushLog('HINT', '🎯 Đáp án thăm dò trúng ngay!');
        await clickAndVerifyNextTransition(luckyNext);
        return true;
      }
    }

    // Step B: Click "Hiển thị các bước" -> loop "Xem thêm gợi ý (k/n)" -> extract & submit while still editable!
    const showStepsBtn = findShowStepsInWrongDialogButton();
    if (showStepsBtn) {
      kavPushLog('HINT', `👆 Bấm "${showStepsBtn.innerText.trim()}" để mở từng bước gợi ý`);
      await smartClick(showStepsBtn, { sendEnter: false });
      await sleep(750);

      for (let stepGuard = 0; stepGuard < 10 && state.isRunning; stepGuard++) {
        const moreHintBtn = findMoreHintsStepButton();
        if (!moreHintBtn) break;
        const lbl = moreHintBtn.innerText.trim();
        setStatus(`💡 Đang mở ${lbl}...`, 'Đọc gợi ý...');
        kavPushLog('HINT', `👆 Bấm "${lbl}"`);
        await smartClick(moreHintBtn, { sendEnter: false });
        await sleep(600);
      }

      const hintRes = await callPageBridge('extract_hint_conclusion', {
        widgetType: info?.widgetType,
        choices: info?.choices || [],
        multipleSelect: Boolean(info?.multipleSelect),
        dropdownOptions: info?.dropdownOptions || [],
        inputCount: info?.inputCount || 1
      });

      const appliedObj = await applyHintResultToWidgets(hintRes, info);
      if (appliedObj.applied) {
        currentMathPreview = `💡 Đã tự học từ Gợi ý → Điền đáp án & bấm Kiểm tra lại (sẽ làm lại lấy 100%)!`;
        renderOverlayStatus();
        await sleep(550);
        const nextAfterHint = await submitCheckAndAwaitNext(appliedObj.plainText);
        if (nextAfterHint) {
          if (appliedObj.cacheEntry) {
            rememberLearnedAnswer(info?.questionHash, appliedObj.cacheEntry);
            kavPushLog('HINT', '💾 KAV ĐÃ CHẤP NHẬN đáp án học từ Gợi ý! Đã lưu vào bộ nhớ để vòng làm lại đạt 100%.');
          }
          state.stats.skipped = (state.stats.skipped || 0) + 1;
          saveState();
          await clickAndVerifyNextTransition(nextAfterHint);
          return true;
        }
      } else {
        kavPushLog('HINT', `⚠️ Chưa trích xuất được kết luận rõ từ bước gợi ý (${hintRes?.rawHintText?.slice(0, 80) || 'trống'}) -> chuyển sang nút Gợi ý footer`);
      }
    }

    // Step C: Click footer "Gợi ý" / "Bỏ qua" (reveals ALL hints + marks exact correct choices in DOM!)
    const skipOrHintBtn = findEnabledSkipOrHintButton();
    if (skipOrHintBtn) {
      kavPushLog('HINT', `👆 Bấm nút footer "${skipOrHintBtn.innerText.trim()}" để hiển thị toàn bộ lời giải & đáp án chuẩn`);
      await smartClick(skipOrHintBtn, { sendEnter: false });
      for (let m = 0; m < 6 && state.isRunning; m++) {
        await sleep(500);
        const confirmBtn = findDialogConfirmButton();
        if (confirmBtn) await smartClick(confirmBtn, { sendEnter: true });
        if (findNextOrSummaryButton()) break;
      }

      await sleep(650);
      if (info?.questionHash) {
        const hintRes = await callPageBridge('extract_hint_conclusion', {
          widgetType: info?.widgetType,
          choices: info?.choices || [],
          multipleSelect: Boolean(info?.multipleSelect),
          dropdownOptions: info?.dropdownOptions || [],
          inputCount: info?.inputCount || 1
        });
        if (hintRes && hintRes.ok) {
          let entryToSave = null;
          if (hintRes.kind === 'choice_content' && hintRes.content) {
            entryToSave = { kind: 'choice_content', content: hintRes.content, unverified: hintRes.source !== 'dom-marked' };
          } else if (hintRes.kind === 'multi_choice_contents' && Array.isArray(hintRes.contents) && hintRes.contents.length > 0) {
            entryToSave = { kind: 'multi_choice_contents', contents: hintRes.contents, unverified: hintRes.source !== 'dom-marked' };
          } else if (hintRes.kind === 'dropdown' && hintRes.optionText) {
            entryToSave = { kind: 'dropdown', optionIndex: hintRes.optionIndex, optionText: hintRes.optionText, unverified: true };
          } else if (hintRes.kind === 'multi_widget' && Array.isArray(hintRes.inputs)) {
            entryToSave = { kind: 'multi_widget', inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1, unverified: true };
          } else if (hintRes.latex && !isPoisonedLearnedValue(hintRes.latex)) {
            const ks = window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(hintRes.latex) : [];
            entryToSave = { kind: 'input', latex: hintRes.latex, keystrokes: ks, unverified: true };
          }
          if (entryToSave && rememberLearnedAnswer(info.questionHash, entryToSave)) {
            kavPushLog('HINT', `💾 Đã lưu đáp án học được (${entryToSave.kind}) vào bộ nhớ cho vòng làm lại 100%!`);
            currentMathPreview = `💡 Đã học xong đáp án từ Gợi ý (${entryToSave.latex || entryToSave.content || entryToSave.optionText || entryToSave.kind}) → Sẽ làm lại đạt 100%!`;
          }
        }
      }

      state.stats.skipped = (state.stats.skipped || 0) + 1;
      saveState();
      renderOverlayStatus();

      for (let i = 0; i < 14 && state.isRunning; i++) {
        const dlgBtn = findDialogConfirmButton();
        if (dlgBtn) await smartClick(dlgBtn, { sendEnter: true });
        const nextBtn = findNextOrSummaryButton();
        if (nextBtn) {
          await clickAndVerifyNextTransition(nextBtn);
          return true;
        }
        await sleep(450);
      }
    }
    return false;
  }

  async function handleSummaryOrRedo(redoOrDoneBtn) {
    const got100 = didSummaryAchieve100Percent();
    const playedCount = questionsCompletedInCurrentSet;
    const slug = getCurrentExerciseSlug();
    const pageKind = getCurrentPageKind();
    const isFast = parseNonNegSec(state.maxThinkSec, 1) <= 1;
    state.stats.loops = (state.stats.loops || 0) + 1;

    // Auto-record 100% mastery immediately when achieved + sync real KAV sidebar %
    if (got100 && slug) {
      const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta('all_items_toan12', location.href);
      const itemTitle = exMeta?.item?.title || document.title || slug;
      mergeProgressMap({
        [slug]: {
          slug,
          kind: pageKind === 'overview' ? 'e' : pageKind,
          pct: 100,
          status: 'PROFICIENT',
          label: 'Đã làm được • 100%',
          completed: true,
          source: 'summary-100'
        }
      });
      recordAnalyticsEvent({
        kind: pageKind === 'overview' ? 'e' : pageKind,
        title: itemTitle,
        pct: 100,
        icon: pageKind === 'quiz' || pageKind === 'test' ? '🏆' : '👑'
      });
      callPageBridge('read_sidebar_progress', {}, 2500)
        .then((sb) => {
          if (sb?.account) syncActiveAccount(sb.account, { triggerScanOnSwitch: false });
          if (sb?.progressBySlug || sb?.courseMastery) {
            mergeProgressMap(sb.progressBySlug, sb.courseMastery);
          }
        })
        .catch(() => {});
    }

    // AUTO TIME-FARM MODE: Loop the original antiderivative exercise (intro-to-integration) forever!
    // NEVER hop to another exercise; ALWAYS click Redo ("Luyện tập lại" / "Thử lại") to farm study time continuously.
    if (isTimeFarmMode()) {
      resetCurrentSetTracking();
      state.currentExLoops = (state.currentExLoops || 0) + 1;
      saveState();
      const redoTarget = findSummaryRedoButton() || redoOrDoneBtn;
      if (redoTarget) {
        const ok = await waitWithThinkingSimulation(
          isFast ? randomBetween(240, 480) : randomBetween(900, 1600),
          `⏱️ Cày Thời Gian (vòng #${state.stats.loops}) — Tự bấm "${redoTarget.innerText.trim()}" làm tiếp bài Nguyên hàm gốc!`,
          `Cày vòng #${state.stats.loops}`,
          false
        );
        if (!ok) return;
        resetCurrentSetTracking();
        await smartClick(redoTarget, { sendEnter: true });
        await sleep(isFast ? 450 : 1100);
        return;
      }
      await navigateInPageToItem({
        url: TARGET_EXERCISE_URL,
        slug: 'intro-to-integration',
        title: 'Quy tắc tính nguyên hàm của hàm số lũy thừa'
      });
      return;
    }

    // 100% Mastery Gate: if any question needed retries (< 100%), redo immediately with learned cache!
    // Exception: if a question was skipped via 5-fail fallback in "note-only (do NOT auto-learn)" mode,
    // advance cleanly instead of looping the exact same uncached exercise forever!
    if (state.mode !== 'skip_only' && state.require100Percent && !got100 && !skippedWithoutLearnInCurrentSet) {
      saveState();
      const retryTarget = findSummaryRedoButton() || redoOrDoneBtn;
      if (retryTarget) {
        const ok = await waitWithThinkingSimulation(
          isFast ? randomBetween(260, 520) : randomBetween(1200, 2200),
          playedCount >= 1
            ? '🏆 Lượt vừa rồi chưa đạt 100% — Tự bấm "Thử lại" để đạt điểm tuyệt đối!'
            : '🔄 Chưa làm câu nào trong lượt này — Bấm "Thử lại" để làm lại bộ câu hỏi',
          'Lấy 100%...',
          false
        );
        if (!ok) return;
        resetCurrentSetTracking();
        await smartClick(retryTarget, { sendEnter: true });
        await sleep(isFast ? 480 : 1400);
        return;
      }
    }

    resetCurrentSetTracking();
    state.currentExLoops = (state.currentExLoops || 0) + 1;
    saveState();

    if (activeWorkerTask) {
      await notifyWorkerItemCompleted(slug);
      return;
    }

    if (state.playlistScope !== 'single_current') {
      const targetLoops = Math.max(1, Number(state.loopsPerExercise) || 1);
      if (state.currentExLoops >= targetLoops) {
        const ok = await waitWithThinkingSimulation(
          isFast ? randomBetween(280, 560) : randomBetween(1400, 2400),
          got100
            ? '👑 Đã đạt 100%! Đang bấm vào bài kế tiếp ngay trong trang...'
            : '✅ Đã xong bộ câu hỏi! Đang bấm vào bài kế tiếp ngay trong trang...',
          'Qua bài mới',
          false
        );
        if (!ok) return;
        if (await hopToNextItemInPlaylist(false)) return;
      }
    }

    if (redoOrDoneBtn) {
      const ok = await waitWithThinkingSimulation(
        isFast ? randomBetween(260, 520) : randomBetween(1300, 2200),
        `🔄 Đang bấm "${redoOrDoneBtn.innerText.trim()}" để làm vòng mới`,
        'Làm lại',
        false
      );
      if (!ok) return;
      resetCurrentSetTracking();
      await smartClick(redoOrDoneBtn, { sendEnter: true });
      await sleep(isFast ? 480 : 1400);
    } else if (state.lockedUrl) {
      await navigateInPageToItem({ url: state.lockedUrl, slug: getCurrentExerciseSlug() });
    }
  }

  let lastSidebarEnsureSentMs = 0;
  let lastSidebarProgressReadMs = 0;

  async function executeSolvePlanOnWidgets(plan, info, { forceDirectLatex = false } = {}) {
    let triedRadioIdx = -1;
    let plainSubmittedText = null;
    let fillRes = null;
    if (!plan || !plan.ok) return { triedRadioIdx, plainSubmittedText, fillRes };

    if (plan.action === 'multi_widget') {
      setStatus('✍️ Đang điền đầy đủ các ô & chọn kết luận...', 'Điền nhiều ô...');
      fillRes = await callPageBridge('fill_multi_widgets', {
        inputs: plan.inputs || [],
        choiceIndex: plan.choiceIndex ?? -1,
        choiceIndices: Array.isArray(plan.choiceIndices) ? plan.choiceIndices : null
      });
    } else if (plan.action === 'multi_radio') {
      setStatus('☑️ Đang chọn tất cả các đáp án đúng...', 'Chọn nhiều...');
      fillRes = await callPageBridge('select_multiple_radios', {
        choiceIndices: plan.choiceIndices || []
      });
    } else if (plan.action === 'dropdown') {
      setStatus(`🔽 Đang chọn Dropdown: ${plan.optionText || ''}`, 'Dropdown...');
      fillRes = await callPageBridge('select_dropdown', {
        optionIndex: plan.optionIndex ?? 0,
        optionText: plan.optionText || ''
      });
    } else if (plan.action === 'radio') {
      triedRadioIdx = plan.choiceIndex;
      const letter = String.fromCharCode(65 + plan.choiceIndex);
      setStatus(`☑️ Đang chọn đáp án ${letter}...`, `Chọn ${letter}`);
      fillRes = await callPageBridge('select_radio', { choiceIndex: plan.choiceIndex });
    } else {
      const valToFill =
        info?.widgetType === 'numeric' && plan.plainNumeric ? plan.plainNumeric : plan.latex;
      plainSubmittedText = valToFill;
      setStatus(`✍️ Đang gõ đáp án: ${valToFill}`, 'Đang gõ...');
      fillRes = await callPageBridge('fill_answer', {
        latex: valToFill,
        keystrokes: plan.keystrokes,
        forceDirectLatex
      });
      if (fillRes && fillRes.verified === false && fillRes.actualTex) {
        kavPushLog('DOM', `⚠️ Readback MathQuill khác đích ("${fillRes.actualTex}" vs "${valToFill}")`);
      }
    }
    return { triedRadioIdx, plainSubmittedText, fillRes };
  }

  function describePlanAttempt(plan) {
    if (!plan || !plan.ok) return '';
    if (plan.action === 'radio') return `Đáp án ${String.fromCharCode(65 + (plan.choiceIndex || 0))}`;
    if (plan.action === 'multi_radio') return `Chọn [${(plan.choiceIndices || []).map((i) => String.fromCharCode(65 + i)).join(',')}]`;
    if (plan.action === 'dropdown') return `Dropdown "${plan.optionText || ''}"`;
    if (plan.action === 'multi_widget') return `[${(plan.inputs || []).join(', ')}]`;
    return String(plan.plainNumeric || plan.latex || '').trim();
  }

  function getQuestionAttemptKey(info, slug) {
    if (isValidQuestionHash(info?.questionHash)) return info.questionHash;
    const snippet = String(info?.rawQuestionContent || info?.plainText || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120);
    return `${slug || location.pathname}|${snippet}`;
  }

  function syncQuestionAttemptKey(info, slug) {
    const key = getQuestionAttemptKey(info, slug);
    if (key && questionAttemptState.key !== key) {
      questionAttemptState = { key, wrongCount: 0, triedAnswers: [], notedWithoutHint: false };
    }
    return questionAttemptState;
  }

  function buildCacheEntryFromHintResult(hintRes) {
    if (!hintRes || !hintRes.ok) return null;
    if (hintRes.kind === 'choice_content' && hintRes.content) {
      return { kind: 'choice_content', content: hintRes.content, unverified: hintRes.source !== 'dom-marked' };
    }
    if (hintRes.kind === 'multi_choice_contents' && Array.isArray(hintRes.contents) && hintRes.contents.length > 0) {
      return { kind: 'multi_choice_contents', contents: hintRes.contents, unverified: hintRes.source !== 'dom-marked' };
    }
    if (hintRes.kind === 'dropdown' && hintRes.optionText) {
      return { kind: 'dropdown', optionIndex: hintRes.optionIndex ?? 0, optionText: hintRes.optionText, unverified: true };
    }
    if (hintRes.kind === 'multi_widget' && Array.isArray(hintRes.inputs) && hintRes.inputs.length >= 2) {
      return { kind: 'multi_widget', inputs: hintRes.inputs, choiceIndex: hintRes.choiceIndex ?? -1, unverified: true };
    }
    if (hintRes.latex && !isPoisonedLearnedValue(hintRes.latex)) {
      const ks = window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(hintRes.latex) : [];
      return { kind: 'input', latex: hintRes.latex, keystrokes: ks, unverified: true };
    }
    return null;
  }

  async function bookmarkCurrentQuestionManually() {
    try {
      const info = await callPageBridge('inspect_question', {}, 3500);
      const hintRes = await callPageBridge('extract_hint_conclusion', {
        widgetType: info?.widgetType,
        choices: info?.choices || [],
        multipleSelect: Boolean(info?.multipleSelect),
        dropdownOptions: info?.dropdownOptions || [],
        inputCount: info?.inputCount || 1
      }, 3000);
      const slug = getCurrentExerciseSlug();
      const note = saveFailedQuestionNote({
        info,
        slug,
        wrongCount: questionAttemptState.wrongCount || 0,
        triedAnswers: questionAttemptState.triedAnswers || [],
        hintRes,
        cacheEntry: buildCacheEntryFromHintResult(hintRes),
        manualBookmark: true
      });
      kavPushLog('HINT', `📝 Đã lưu câu hỏi hiện tại vào Sổ tay Ghi chú: ${note.exerciseTitle}`);
      setStatus('📝 Đã lưu câu hiện tại vào Tab Sổ tay (📝 Note) để tự ôn lại!', 'Đã ghi chú');
      return note;
    } catch (err) {
      kavPushLog('ERR', `Không thể ghi chú câu hiện tại: ${err?.message || err}`);
      return null;
    }
  }

  /**
   * 5-Fail Safety Valve:
   * Khi một câu bị làm sai đạt ngưỡng (>= maxWrongBeforeHintSkip, mặc định 5 lần):
   *  1. Tự ấn Gợi ý ("Hiển thị các bước" / "Gợi ý") và mở hết mọi bước hướng dẫn cách làm
   *  2. Trích xuất toàn bộ các bước cách làm + đáp án chuẩn -> Tự lưu vào Sổ tay Câu sai (kavFailedNotes_v7)
   *  3. Nếu bật "Tự học từ gợi ý", nạp đáp án chuẩn vào bộ nhớ cho vòng sau; nếu tắt thì giữ nguyên để người dùng tự làm lại
   *  4. Tự ấn "Bỏ qua" / "Vẫn bỏ qua" -> "Câu hỏi tiếp theo" để tuyệt đối không bao giờ bị kẹt!
   */
  async function triggerAutoHintSaveNoteAndSkip(info, slug, attemptState) {
    const maxFails = Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5));
    currentSetMistakes++;
    setStatus(
      `🚨 Đã sai ${attemptState.wrongCount}/${maxFails} lần → Tự ấn Gợi ý, lưu Sổ tay cách làm & Bỏ qua!`,
      'Sai 5→Gợi ý'
    );
    kavPushLog(
      'HINT',
      `🚨 Chạm ngưỡng ${attemptState.wrongCount}/${maxFails} lần sai ở [${slug || info?.widgetType}] → Tự ấn Gợi ý, lưu Note & Bỏ qua!`
    );

    // Step 1: Open step-by-step hints ("Hiển thị các bước" OR footer "Gợi ý"/"Bỏ qua")
    const showStepsBtn = findShowStepsInWrongDialogButton();
    if (showStepsBtn) {
      kavPushLog('HINT', `👆 Bấm "${showStepsBtn.innerText.trim()}" để mở gợi ý từng bước`);
      await smartClick(showStepsBtn, { sendEnter: false });
      await sleep(700);
    } else {
      const footerSkipOrHint = findEnabledSkipOrHintButton();
      if (footerSkipOrHint) {
        kavPushLog('HINT', `👆 Bấm nút "${footerSkipOrHint.innerText.trim()}" để mở gợi ý / bỏ qua`);
        await smartClick(footerSkipOrHint, { sendEnter: false });
        await sleep(650);
        // Confirm skip/show-solution modal if shown
        for (let m = 0; m < 4 && state.isRunning; m++) {
          const dlg = findDialogConfirmButton();
          if (dlg) {
            await smartClick(dlg, { sendEnter: true });
            await sleep(500);
          } else {
            break;
          }
        }
      }
    }

    // Expand ALL remaining hint steps ("Xem thêm gợi ý (k/n)") so the full solution is captured!
    for (let stepGuard = 0; stepGuard < 10 && state.isRunning; stepGuard++) {
      const moreBtn = findMoreHintsStepButton();
      if (!moreBtn) break;
      kavPushLog('HINT', `👆 Mở bước gợi ý: "${moreBtn.innerText.trim()}"`);
      await smartClick(moreBtn, { sendEnter: false });
      await sleep(550);
    }

    // Step 2: Extract full hint steps + final answer
    const hintRes = await callPageBridge('extract_hint_conclusion', {
      widgetType: info?.widgetType,
      choices: info?.choices || [],
      multipleSelect: Boolean(info?.multipleSelect),
      dropdownOptions: info?.dropdownOptions || [],
      inputCount: info?.inputCount || 1
    });
    const cacheEntry = buildCacheEntryFromHintResult(hintRes);

    // Step 3: Save rich Wrong-Question Note so user can review solution steps or write personal notes & redo!
    const savedNote = saveFailedQuestionNote({
      info,
      slug,
      wrongCount: attemptState.wrongCount,
      triedAnswers: attemptState.triedAnswers,
      hintRes,
      cacheEntry
    });

    if (state.autoLearnFromHintAfter5Fails !== false && cacheEntry && info?.questionHash) {
      rememberLearnedAnswer(info.questionHash, cacheEntry);
      kavPushLog('HINT', `🧠 Đã lưu cách làm vào Sổ tay & nạp đáp án chuẩn (${savedNote.learnedAnswer || cacheEntry.kind}) cho vòng làm lại 100%!`);
    } else {
      skippedWithoutLearnInCurrentSet = true;
      kavPushLog('HINT', `📝 Đã ghi chú câu sai + cách làm vào Sổ tay (Tab 📝 Note) để bạn tự mở làm lại!`);
    }

    currentMathPreview =
      `📝 Sai ${attemptState.wrongCount} lần → Đã lưu Sổ tay & Bỏ qua!\n` +
      (savedNote.learnedAnswer ? `• Đáp án chuẩn: ${savedNote.learnedAnswer}\n` : '') +
      `• Mở tab [📝 Note] để xem cách làm & ghi chú làm lại.`;
    renderOverlayStatus();

    // Step 4: Click "Bỏ qua" / "Vẫn bỏ qua" -> "Câu hỏi tiếp theo" so we NEVER get stuck!
    let nextBtn = findNextOrSummaryButton();
    if (!nextBtn) {
      const skipBtn = findEnabledSkipOrHintButton();
      if (skipBtn) {
        await smartClick(skipBtn, { sendEnter: false });
        await sleep(500);
        for (let m = 0; m < 5 && state.isRunning; m++) {
          const dlg = findDialogConfirmButton();
          if (dlg) await smartClick(dlg, { sendEnter: true });
          nextBtn = findNextOrSummaryButton();
          if (nextBtn) break;
          await sleep(450);
        }
      }
    }

    // If KA kept the question editable after expanding hints (no Skip button), submit the extracted hint answer to unlock Next
    if (!nextBtn && hintRes && hintRes.ok) {
      const appliedObj = await applyHintResultToWidgets(hintRes, info);
      if (appliedObj.applied) {
        await sleep(450);
        nextBtn = await submitCheckAndAwaitNext(appliedObj.plainText);
      }
    }

    state.stats.skipped = (state.stats.skipped || 0) + 1;
    saveState();
    resetQuestionAttemptTracking();

    if (nextBtn) {
      await clickAndVerifyNextTransition(nextBtn);
      return true;
    }

    // Final poll for Next/Summary
    for (let i = 0; i < 6 && state.isRunning; i++) {
      const dlg = findDialogConfirmButton();
      if (dlg) await smartClick(dlg, { sendEnter: true });
      const nb = findNextOrSummaryButton();
      if (nb) {
        await clickAndVerifyNextTransition(nb);
        return true;
      }
      await sleep(450);
    }
    return true;
  }

  async function trySolveWithGemini(info, slug, reasonTag = 'fallback') {
    const apiKey = String(state.geminiApiKey || '').trim();
    if (!apiKey || state.geminiMode === 'off' || !window.KAVGeminiSolver) return null;

    const model = getEffectiveGeminiModel();
    setStatus(`🤖 Đang gọi Gemini (${model}) phân tích câu hỏi...`, 'Gemini AI...');
    kavPushLog('AI', `🤖 Gọi Gemini [${model}] (${reasonTag}) cho [${slug || info?.widgetType}]`);

    let imageBase64 = null;
    let imageMimeType = 'image/png';
    const rawStr = `${info?.rawQuestionContent || ''} ${info?.plainText || ''}`;
    if ((Array.isArray(info?.graphAlts) && info.graphAlts.length > 0) || /đồ thị|hình vẽ|biểu đồ|venn|bảng/i.test(rawStr)) {
      try {
        const snap = await callPageBridge('capture_question_image', {}, 3000);
        if (snap && snap.ok && snap.base64) {
          imageBase64 = snap.base64;
          imageMimeType = snap.mimeType || 'image/png';
          kavPushLog('AI', '🖼️ Đã chụp ảnh đồ thị gửi kèm cho Gemini Multimodal');
        }
      } catch (_) {}
    }

    const res = await window.KAVGeminiSolver.solveWithGemini(info, {
      apiKey,
      model,
      thinkingLevel: state.geminiThinkingLevel || 'low',
      slug,
      imageData: imageBase64 ? { base64: imageBase64, mimeType: imageMimeType } : null
    });

    if (res && res.ok) {
      kavPushLog('AI', `✅ Gemini [${model}] giải xong: action=${res.action} -> ${res.latex || res.optionText || (res.choiceIndices ? res.choiceIndices.join(',') : res.choiceIndex ?? '')}`);
      return res;
    }
    kavPushLog('ERR', `❌ Gemini [${model}] thất bại: ${res?.error || 'Không rõ lỗi'}`);
    return null;
  }

  function recordSolvedQuestionSuccess({ plan, pageKind, firstTry = true }) {
    state.stats.solved = (state.stats.solved || 0) + 1;
    if (firstTry) {
      state.stats.firstTrySolved = (state.stats.firstTrySolved || 0) + 1;
      state.stats.streak = (state.stats.streak || 0) + 1;
      if (state.stats.streak > (state.stats.bestStreak || 0)) {
        state.stats.bestStreak = state.stats.streak;
      }
    } else {
      state.stats.streak = 0;
    }
    if (plan?.fromGemini) {
      state.stats.geminiSolved = (state.stats.geminiSolved || 0) + 1;
      recordAnalyticsEvent({ kind: pageKind, metric: 'gemini' });
    }
    recordAnalyticsEvent({ kind: pageKind, metric: 'solved' });
    if (firstTry) recordAnalyticsEvent({ kind: pageKind, metric: 'firstTry' });
    saveState();
  }

  function buildCacheEntryFromPlan(plan, info) {
    if (!plan || !plan.ok) return null;
    if (plan.action === 'radio' && Array.isArray(info?.choices) && info.choices[plan.choiceIndex]) {
      const ch = info.choices[plan.choiceIndex];
      return { kind: 'choice_content', content: ch.content || ch.latex || ch.text };
    }
    if (plan.action === 'multi_radio' && Array.isArray(plan.choiceIndices) && Array.isArray(info?.choices)) {
      const contents = plan.choiceIndices
        .map((i) => info.choices[i]?.content || info.choices[i]?.latex || info.choices[i]?.text)
        .filter(Boolean);
      if (contents.length > 0) return { kind: 'multi_choice_contents', contents };
    }
    if (plan.action === 'dropdown' && plan.optionText) {
      return { kind: 'dropdown', optionIndex: plan.optionIndex ?? 0, optionText: plan.optionText };
    }
    if (plan.action === 'multi_widget' && Array.isArray(plan.inputs)) {
      return {
        kind: 'multi_widget',
        inputs: plan.inputs,
        choiceIndex: plan.choiceIndex ?? -1,
        choiceIndices: Array.isArray(plan.choiceIndices) ? plan.choiceIndices : null
      };
    }
    if (plan.action === 'input' && plan.latex) {
      return { kind: 'input', latex: plan.latex, keystrokes: plan.keystrokes || [] };
    }
    return null;
  }

  // =========================================================================
  // 8. Main Automation Cycle (Videos + Articles + Exercises + Quizzes + Unit Tests)
  // =========================================================================
  async function runSingleCycle() {
    if (!state.isRunning || isBusy) return;
    if (!isLicenseUnlocked()) {
      state.isRunning = false;
      state.sessionStartedAt = null;
      saveState();
      renderLicenseGateState();
      renderOverlayStatus();
      return;
    }
    isBusy = true;

    try {
      applyDesktopModeAndResponsiveScale();
      if (checkAndHandleTargetDurationReached()) return;
      syncSetTrackingWithLocation();

      // A-1. Auto-Login / Switch Account Flow (works across /logout -> /login -> return URL!)
      const onLoginPage = /\/login\b/i.test(location.pathname);
      const hasSavedCreds = Boolean(String(state.kavAccountUser || '').trim() && String(state.kavAccountPass || ''));
      if (onLoginPage) {
        if ((state.pendingAutoLogin || state.autoLoginEnabled) && hasSavedCreds) {
          if (loginPageAttemptCount < 2 && Date.now() - lastLoginAttemptTs >= 4500) {
            await performKavAutoLogin({ forceNavigate: false });
          } else if (loginPageAttemptCount >= 2) {
            setStatus('⚠️ Đã thử tự đăng nhập 2 lần — kiểm tra lại mật khẩu hoặc CAPTCHA rồi bấm 🔑 Đăng nhập.', 'Đợi Login');
          }
        } else {
          setStatus('🔑 Đang ở trang Đăng nhập KAV — nhập tài khoản trong khung KAV hoặc đăng nhập tay.', 'Đăng nhập');
        }
        return;
      }

      if (state.pendingAutoLogin && activeAccount.isLoggedIn) {
        const retUrl = state.returnUrlAfterLogin || TARGET_EXERCISE_URL;
        state.pendingAutoLogin = false;
        state.returnUrlAfterLogin = '';
        loginPageAttemptCount = 0;
        saveState();
        kavPushLog('DOM', `✅ Đăng nhập KAV thành công [${activeAccount.label}] — Quét lại tiến độ riêng của tài khoản mới!`);
        await triggerExhaustiveScan(true, { resetBeforeScan: true });
        if (retUrl && retUrl !== location.href && !/\/(login|logout)\b/i.test(retUrl)) {
          location.assign(retUrl);
          return;
        }
      }

      if (!onLoginPage && activeAccount.key && !activeAccount.isLoggedIn && state.autoLoginEnabled && hasSavedCreds) {
        state.pendingAutoLogin = true;
        state.returnUrlAfterLogin = /\/logout\b/i.test(location.pathname) ? TARGET_EXERCISE_URL : location.href;
        saveState();
        kavPushLog('DOM', `🔑 Phát hiện chưa đăng nhập KAV -> tự chuyển sang trang /login để đăng nhập "${state.kavAccountUser}"!`);
        location.assign('https://vi.khanacademy.org/login');
        return;
      }

      const nowMs = Date.now();
      if (state.alwaysOpenSidebar !== false && nowMs - lastSidebarEnsureSentMs > 4000) {
        lastSidebarEnsureSentMs = nowMs;
        callPageBridge('ensure_sidebar', {}, 2500).catch(() => {});
      }
      if (nowMs - lastSidebarProgressReadMs > 6000) {
        lastSidebarProgressReadMs = nowMs;
        callPageBridge('read_sidebar_progress', {}, 2500)
          .then((sb) => {
            if (sb?.account) {
              syncActiveAccount(sb.account, { triggerScanOnSwitch: true });
            }
            if (sb?.progressBySlug || sb?.courseMastery) {
              mergeProgressMap(sb.progressBySlug, sb.courseMastery);
              renderOverlayStatus();
            }
          })
          .catch(() => {});
      }

      const pageKind = getCurrentPageKind();
      const currentSlug = getCurrentExerciseSlug();

      // A0. Auto Time-Farm Mode: ALWAYS lock & loop the original antiderivative exercise (intro-to-integration)
      if (isTimeFarmMode()) {
        if (pageKind !== 'e' || currentSlug !== 'intro-to-integration') {
          idleWithoutButtonsCount = 0;
          setStatus('⏱️ Chế độ Auto Cày Thời Gian — Đang mở bài Nguyên hàm gốc (intro-to-integration)...', 'Mở Nguyên hàm...');
          kavPushLog('DOM', '⏱️ Auto Cày Thời Gian -> Chuyển về bài Nguyên hàm gốc (intro-to-integration)');
          await navigateInPageToItem({
            url: TARGET_EXERCISE_URL,
            slug: 'intro-to-integration',
            title: 'Quy tắc tính nguyên hàm của hàm số lũy thừa'
          });
          return;
        }
      }

      // A. Video Auto-Watch Mode or currently on a /v/ video page!
      if (state.mode === 'video_auto_100' && pageKind !== 'v') {
        const videoScope =
          state.playlistScope &&
          (state.playlistScope === 'current_grade_videos' ||
            state.playlistScope === 'videos_all_6_12' ||
            state.playlistScope === 'videos_toan12' ||
            state.playlistScope.startsWith('videos_lop_'))
            ? state.playlistScope
            : 'current_grade_videos';
        const picked = pickNextItemInPlaylist(videoScope, '', state.skipMasteredItems !== false);
        if (picked && picked.item) {
          setStatus(`🎬 Đang mở video (${picked.index + 1}/${picked.total}): ${picked.item.title}`, 'Mở video...');
          kavPushLog('DOM', `🎬 Mở video trong lộ trình [${videoScope}]: ${picked.item.title}`);
          await navigateInPageToItem(picked.item);
          return;
        }
      }
      if (pageKind === 'v') {
        idleWithoutButtonsCount = 0;
        await handleVideoItemCycle();
        return;
      }

      // B. Article Auto-Read Mode or currently on an /a/ article page!
      if (state.mode === 'article_auto_100' && pageKind !== 'a') {
        const pickedArt = pickNextItemInPlaylist('articles_toan12', '', state.skipMasteredItems !== false);
        if (pickedArt && pickedArt.item) {
          setStatus(`📖 Đang mở bài ôn tập (${pickedArt.index + 1}/${pickedArt.total}): ${pickedArt.item.title}`, 'Mở ôn tập...');
          kavPushLog('ART', `📖 Mở bài ôn tập trong lộ trình [articles_toan12]: ${pickedArt.item.title}`);
          await navigateInPageToItem(pickedArt.item);
          return;
        }
      }
      if (pageKind === 'a') {
        idleWithoutButtonsCount = 0;
        await handleArticleItemCycle();
        return;
      }

      // C. Overview / Unit page: click directly into first UNFINISHED item in scope!
      if (pageKind === 'overview' && state.playlistScope !== 'single_current') {
        const picked = pickNextItemInPlaylist(state.playlistScope, '', state.skipMasteredItems !== false);
        if (picked && picked.allCompleted) {
          setStatus(`👑 Toàn bộ ${picked.total} mục trong lộ trình đã đạt 100% KAV!`, '100% Xong!');
          toggleRunning(false);
          return;
        }
        if (picked && picked.item) {
          setStatus(`👆 Đang mở bài (${picked.index + 1}/${picked.total}): ${picked.item.title}`, 'Mở bài...');
          await navigateInPageToItem(picked.item);
          return;
        }
      }

      // C2. Auto-Skip Already-100% Mastered Items in Multi-Item Playlists (reads real KAV sidebar/GQL %)
      // Never skip in Auto Time-Farm mode (loops intro-to-integration forever even at 100%).
      if (
        !isTimeFarmMode() &&
        (pageKind === 'e' || pageKind === 'quiz' || pageKind === 'test') &&
        state.playlistScope !== 'single_current' &&
        state.skipMasteredItems !== false &&
        questionsCompletedInCurrentSet === 0 &&
        currentSlug &&
        currentSlug !== manualJumpSlug &&
        !isSummaryScreenVisible()
      ) {
        const curProg = getItemProgress(currentSlug);
        if (curProg && (curProg.completed || (curProg.pct || 0) >= 100)) {
          kavPushLog('DOM', `⏭️ [${currentSlug}] đã đạt ${curProg.pct}% (${curProg.label}) trên KAV -> Tự nhảy sang bài chưa xong!`);
          setStatus(`⏭️ Bài này đã đạt ${curProg.pct}% trên KAV — Chuyển bài chưa hoàn thành...`, 'Bỏ qua 100%');
          await sleep(700);
          if (await hopToNextItemInPlaylist(false)) return;
        }
      }

      // D. Dialog confirmations ("Vẫn bỏ qua" / "Tiếp tục cố gắng nào")
      const dlgBtn = findDialogConfirmButton();
      if (dlgBtn && !findShowStepsInWrongDialogButton()) {
        idleWithoutButtonsCount = 0;
        await smartClick(dlgBtn, { sendEnter: true });
        await sleep(750);
        return;
      }

      // E. PRIORITY #1: "Câu hỏi tiếp theo" / "Hiển thị tóm tắt"
      const nextBtn = findNextOrSummaryButton();
      if (nextBtn) {
        idleWithoutButtonsCount = 0;
        await clickAndVerifyNextTransition(nextBtn);
        return;
      }

      // F. Summary Screen ("Đã hoàn thành...") — ONLY after >= 1 played question or explicit heading/badge
      if (isSummaryScreenVisible() && !findCheckButton(false)) {
        idleWithoutButtonsCount = 0;
        const redoBtn = findSummaryRedoButton() || findDoneSummaryButton();
        await handleSummaryOrRedo(redoBtn);
        return;
      }

      // G. Intro Splash ("Bạn đã sẵn sàng luyện tập?" -> "Hãy cùng bắt đầu nào!" on /e/, /quiz/, /test/)
      const startBtn = findIntroStartButton();
      if (startBtn && !findCheckButton(false) && !hasEditableQuestionWidget()) {
        idleWithoutButtonsCount = 0;
        resetCurrentSetTracking();
        const isFastStart = parseNonNegSec(state.maxThinkSec, 1) <= 1;
        const ok = await waitWithThinkingSimulation(
          isFastStart ? randomBetween(200, 420) : randomBetween(800, 1500),
          `🚀 Đang bấm "${startBtn.innerText.trim()}" để bắt đầu làm bài`,
          'Bắt đầu',
          false
        );
        if (!ok) return;

        const freshBtn = findIntroStartButton() || startBtn;
        resetCurrentSetTracking();
        await smartClick(freshBtn, { sendEnter: true });
        await sleep(isFastStart ? 350 : 800);
        const stillSplash = findIntroStartButton();
        if (stillSplash && !findCheckButton(false)) {
          await smartClick(stillSplash, { sendEnter: true, forceBridge: true });
          await sleep(isFastStart ? 350 : 700);
        }
        return;
      }

      // H. Active Problem (/e/, /quiz/, /test/)
      const anyCheckBtn = findCheckButton(false);
      const enabledSkipBtn = findEnabledSkipOrHintButton();

      if ((anyCheckBtn || enabledSkipBtn) && hasEditableQuestionWidget()) {
        idleWithoutButtonsCount = 0;

        let info = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          info = await callPageBridge('inspect_question');
          if (info && (info.rawQuestionContent || (info.candidates && info.candidates.length > 0))) break;
          await sleep(250);
        }

        const slug = getCurrentExerciseSlug();
        const attemptState = syncQuestionAttemptKey(info, slug);
        const maxFails = Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5));

        // Optional 5-Fail Safety Valve (STRICTLY OPT-IN — OFF by default so Gợi ý is NEVER touched!)
        if (state.autoHintSkipAfter5Fails === true && attemptState.wrongCount >= maxFails) {
          await triggerAutoHintSaveNoteAndSkip(info, slug, attemptState);
          return;
        }

        const exMeta = window.KAVCurriculum?.getCurrentExerciseMeta(state.playlistScope, location.href);
        const exBadge = isTimeFarmMode()
          ? '[⏱️ Cày TG] '
          : exMeta && state.playlistScope !== 'single_current'
            ? `[${exMeta.index + 1}/${exMeta.total}] `
            : '';

        if (state.mode === 'skip_only') {
          currentMathPreview = `${exBadge}Chế độ: Chỉ Bỏ qua → Tiếp theo`;
          renderOverlayStatus();
          const minMs = parseNonNegSec(state.minThinkSec, 5) * 1000;
          const maxMs = Math.max(minMs, parseNonNegSec(state.maxThinkSec, 15) * 1000);
          const ok = await waitWithThinkingSimulation(randomBetween(minMs, maxMs), '⏳ Đang chờ suy nghĩ', 'Chờ', false);
          if (!ok) return;
          await learnViaHintsAndCompleteQuestion(info);
          return;
        }

        // Layer 1: Learned Cache -> Layer 2: 100% Toán 12 Local Solver (+ Optional Gemini API)
        let plan = null;
        const hasValidHash = isValidQuestionHash(info?.questionHash);
        const cached = hasValidHash ? learnedCache[info.questionHash] : null;
        if (cached && isUsableLearnedEntry(cached)) {
          if (cached.kind === 'choice_content' && Array.isArray(info?.choices)) {
            const cIdx = info.choices.findIndex(
              (c) => c.content === cached.content || c.latex === cached.content || c.text === cached.content
            );
            if (cIdx !== -1) {
              plan = {
                ok: true,
                fromLearnedCache: true,
                action: 'radio',
                choiceIndex: cIdx,
                steps: [`Bộ nhớ chuẩn: Chọn ngay đáp án ${String.fromCharCode(65 + cIdx)}`]
              };
            }
          } else if (cached.kind === 'multi_choice_contents' && Array.isArray(info?.choices)) {
            const idxs = [];
            for (const want of cached.contents || []) {
              const ci = info.choices.findIndex((c) => c.content === want || c.latex === want || c.text === want);
              if (ci !== -1 && !idxs.includes(ci)) idxs.push(ci);
            }
            if (idxs.length > 0) {
              plan = {
                ok: true,
                fromLearnedCache: true,
                action: 'multi_radio',
                choiceIndices: idxs,
                steps: [`Bộ nhớ chuẩn: Chọn ngay ${idxs.length} đáp án`]
              };
            }
          } else if (cached.kind === 'dropdown' && cached.optionText) {
            plan = {
              ok: true,
              fromLearnedCache: true,
              action: 'dropdown',
              optionIndex: cached.optionIndex ?? 0,
              optionText: cached.optionText,
              steps: [`Bộ nhớ chuẩn: Chọn dropdown "${cached.optionText}"`]
            };
          } else if (cached.kind === 'multi_widget' && Array.isArray(cached.inputs)) {
            plan = {
              ok: true,
              fromLearnedCache: true,
              action: 'multi_widget',
              inputs: cached.inputs,
              choiceIndex: cached.choiceIndex ?? -1,
              choiceIndices: Array.isArray(cached.choiceIndices) ? cached.choiceIndices : null,
              steps: [`Bộ nhớ chuẩn: Điền [${cached.inputs.join(', ')}]`]
            };
          } else if (cached.kind === 'input' && cached.latex) {
            const ks =
              Array.isArray(cached.keystrokes) && cached.keystrokes.length > 0
                ? cached.keystrokes
                : window.KAVSolver?.latexToKeystrokes
                  ? window.KAVSolver.latexToKeystrokes(cached.latex)
                  : [];
            plan = {
              ok: true,
              fromLearnedCache: true,
              action: 'input',
              latex: cached.latex,
              plainNumeric: cached.latex,
              keystrokes: ks,
              steps: [`Bộ nhớ chuẩn: Điền ngay đáp án ${cached.latex}`]
            };
          }
        }

        const hasGeminiKey = Boolean(String(state.geminiApiKey || '').trim()) && state.geminiMode !== 'off';
        if (!plan && state.geminiMode === 'primary' && hasGeminiKey) {
          plan = await trySolveWithGemini(info, slug, 'primary');
        }
        if (!plan && window.KAVSolver) {
          plan = window.KAVSolver.solveFullQuestion(info || {}, slug);
        }
        if ((!plan || !plan.ok) && hasGeminiKey && state.geminiMode !== 'primary') {
          plan = await trySolveWithGemini(info, slug, 'fallback');
        }

        const attemptBadge = attemptState.wrongCount > 0 ? `[Thử lại ${attemptState.wrongCount + 1}/${maxFails}] ` : '';
        if (plan && plan.ok) {
          const stepLines = Array.isArray(plan.steps) ? plan.steps.join('\n• ') : plan.latex || '';
          const tagIcon = plan.fromGemini ? '🤖' : '📝';
          currentMathPreview = `${exBadge}${attemptBadge}${tagIcon} Giải trực tiếp (0 Gợi ý):\n• ${stepLines}`;
          kavPushLog(
            plan.fromGemini ? 'AI' : 'SOLVE',
            `✅ Giải trực tiếp [${slug || info?.widgetType}]${attemptState.wrongCount > 0 ? ` (lần ${attemptState.wrongCount + 1}/${maxFails})` : ''}: action=${plan.action} -> ${plan.latex || plan.optionText || (plan.choiceIndices ? plan.choiceIndices.join(',') : plan.choiceIndex ?? '')}`
          );
        } else if (state.neverUseHints !== false) {
          currentMathPreview = `${exBadge}${attemptBadge}🛡️ Chế độ 100% KHÔNG DÙNG GỢI Ý: chưa khớp công thức${state.autoHintSkipAfter5Fails === true ? ` (sai ${attemptState.wrongCount}/${maxFails} sẽ tự Gợi ý, lưu Note & Bỏ qua)` : ' (tuyệt đối không chạm nút Gợi ý)'}`;
          kavPushLog('SOLVE', `🛡️ [${slug}] (${info?.widgetType}) chưa có lời giải trực tiếp (sai ${attemptState.wrongCount}/${maxFails})`);
        } else {
          currentMathPreview = `${exBadge}💡 Tự mở gợi ý từng bước học đáp án & làm lại đạt 100%`;
          kavPushLog('SOLVE', `💡 Câu [${slug}] (${info?.widgetType}) chuyển sang học Gợi ý (do đã tắt bảo vệ Không Gợi Ý)`);
        }
        renderOverlayStatus();

        const minMs = parseNonNegSec(state.minThinkSec, 5) * 1000;
        const maxMs = Math.max(minMs, parseNonNegSec(state.maxThinkSec, 15) * 1000);
        const waitMs =
          attemptState.wrongCount >= 1
            ? Math.min(maxMs, randomBetween(250, 650))
            : randomBetween(minMs, maxMs);
        const stillRunning = await waitWithThinkingSimulation(
          waitMs,
          plan?.ok ? '🧠 Đang giải chi tiết (0 Gợi ý)' : '🧠 Đang phân tích câu hỏi',
          'Giải',
          Boolean(plan?.ok && plan.action === 'input')
        );
        if (!stillRunning) return;

        const manualNext = findNextOrSummaryButton();
        if (manualNext) {
          resetQuestionAttemptTracking();
          await clickAndVerifyNextTransition(manualNext);
          return;
        }

        const recordWrongAttempt = (failedPlan, noteLabel = '') => {
          attemptState.wrongCount++;
          const desc = noteLabel || describePlanAttempt(failedPlan);
          if (desc && !attemptState.triedAnswers.includes(desc)) {
            attemptState.triedAnswers.push(desc);
          }
          currentSetMistakes++;
          state.stats.streak = 0;
          kavPushLog(
            'SOLVE',
            `⚠️ Sai lần ${attemptState.wrongCount}/${maxFails} ở [${slug || info?.widgetType}]${desc ? ` (đã thử: ${desc})` : ''}`
          );
        };

        // Execute Computed Solution
        let triedRadioIdx = -1;
        if (plan && plan.ok) {
          const execRes = await executeSolvePlanOnWidgets(plan, info, {
            forceDirectLatex: attemptState.wrongCount >= 1
          });
          triedRadioIdx = execRes.triedRadioIdx;

          await sleep(maxMs <= 1500 ? randomBetween(180, 320) : randomBetween(450, 820));
          if (!state.isRunning) return;

          const appearedNext = await submitCheckAndAwaitNext(execRes.plainSubmittedText);
          if (appearedNext) {
            const wasFirstTry = attemptState.wrongCount === 0;
            resetQuestionAttemptTracking();
            recordSolvedQuestionSuccess({ plan, pageKind, firstTry: wasFirstTry });
            const cEntry = buildCacheEntryFromPlan(plan, info);
            if (cEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, cEntry);
            setStatus(
              wasFirstTry
                ? '🎉 Chính xác 100% ngay lần đầu (0 Gợi ý)! Sang câu tiếp...'
                : '✅ Đã sửa đúng chuẩn (0 Gợi ý)! Sang câu tiếp...',
              'Đúng 100%!'
            );
            renderOverlayStatus();
            await clickAndVerifyNextTransition(appearedNext);
            return;
          }

          // Rejected by KAV -> increment per-question wrong counter!
          recordWrongAttempt(plan);

          // Recovery 1: If cached answer was rejected, purge cache and run fresh local KAVSolver
          if (plan.fromLearnedCache && info?.questionHash && attemptState.wrongCount < maxFails) {
            forgetLearnedAnswer(info.questionHash);
            if (window.KAVSolver) {
              const freshPlan = window.KAVSolver.solveFullQuestion(info || {}, slug);
              if (freshPlan && freshPlan.ok) {
                const retryExec = await executeSolvePlanOnWidgets(freshPlan, info, { forceDirectLatex: true });
                await sleep(450);
                const retryNext = await submitCheckAndAwaitNext(retryExec.plainSubmittedText);
                if (retryNext) {
                  resetQuestionAttemptTracking();
                  recordSolvedQuestionSuccess({ plan: freshPlan, pageKind, firstTry: false });
                  const fEntry = buildCacheEntryFromPlan(freshPlan, info);
                  if (fEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, fEntry);
                  await clickAndVerifyNextTransition(retryNext);
                  return;
                }
                recordWrongAttempt(freshPlan);
              }
            }
          }

          // Recovery 2: If MathQuill readback mismatch happened on expression widget, force direct LaTeX AST injection!
          if (
            plan.action === 'input' &&
            info?.widgetType === 'expression' &&
            execRes.fillRes &&
            execRes.fillRes.verified === false &&
            attemptState.wrongCount < maxFails
          ) {
            kavPushLog('DOM', '🔧 Thử điền lại bằng LaTeX AST trực tiếp (forceDirectLatex) do MathQuill readback lệch...');
            const repairExec = await executeSolvePlanOnWidgets(plan, info, { forceDirectLatex: true });
            await sleep(450);
            const repairNext = await submitCheckAndAwaitNext(repairExec.plainSubmittedText);
            if (repairNext) {
              resetQuestionAttemptTracking();
              recordSolvedQuestionSuccess({ plan, pageKind, firstTry: false });
              const cEntry = buildCacheEntryFromPlan(plan, info);
              if (cEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, cEntry);
              setStatus('✅ Đã sửa định dạng MathQuill & đúng chuẩn! Sang câu tiếp...', 'Đã sửa chuẩn!');
              renderOverlayStatus();
              await clickAndVerifyNextTransition(repairNext);
              return;
            }
            recordWrongAttempt(plan, `${describePlanAttempt(plan)} [AST]`);
          }

          // Recovery 3: Numeric format alternate (e.g., 1/3 <-> 0.33 or 0.75 <-> 3/4) when KAV expects decimal/fraction
          if (
            plan.action === 'input' &&
            info?.widgetType === 'numeric' &&
            attemptState.wrongCount < maxFails
          ) {
            const altVal = buildAlternateNumericValue(execRes.plainSubmittedText || plan.plainNumeric || plan.latex);
            if (altVal && !attemptState.triedAnswers.includes(altVal)) {
              kavPushLog('SOLVE', `🔄 Thử định dạng số tương đương cho ô số: "${altVal}"`);
              const altPlan = {
                ...plan,
                latex: altVal,
                plainNumeric: altVal,
                keystrokes: window.KAVSolver?.latexToKeystrokes ? window.KAVSolver.latexToKeystrokes(altVal) : []
              };
              const altExec = await executeSolvePlanOnWidgets(altPlan, info, { forceDirectLatex: true });
              await sleep(450);
              const altNext = await submitCheckAndAwaitNext(altExec.plainSubmittedText);
              if (altNext) {
                resetQuestionAttemptTracking();
                recordSolvedQuestionSuccess({ plan: altPlan, pageKind, firstTry: false });
                const aEntry = buildCacheEntryFromPlan(altPlan, info);
                if (aEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, aEntry);
                setStatus(`✅ Khớp định dạng số (${altVal})! Sang câu tiếp...`, 'Đúng chuẩn!');
                renderOverlayStatus();
                await clickAndVerifyNextTransition(altNext);
                return;
              }
              recordWrongAttempt(altPlan, altVal);
            }
          }

          // Recovery 4: If local solver failed KAV check and user configured Gemini API Key, call Gemini!
          if (!plan.fromGemini && hasGeminiKey && attemptState.wrongCount < maxFails) {
            const gemPlan = await trySolveWithGemini(info, slug, 'retry-after-reject');
            if (gemPlan && gemPlan.ok) {
              const gemExec = await executeSolvePlanOnWidgets(gemPlan, info, { forceDirectLatex: true });
              await sleep(480);
              const gemNext = await submitCheckAndAwaitNext(gemExec.plainSubmittedText);
              if (gemNext) {
                resetQuestionAttemptTracking();
                recordSolvedQuestionSuccess({ plan: gemPlan, pageKind, firstTry: false });
                const gEntry = buildCacheEntryFromPlan(gemPlan, info);
                if (gEntry && info?.questionHash) rememberLearnedAnswer(info.questionHash, gEntry);
                setStatus('🤖 Gemini đã giải đúng chuẩn! Sang câu tiếp...', 'AI Đúng!');
                renderOverlayStatus();
                await clickAndVerifyNextTransition(gemNext);
                return;
              }
              recordWrongAttempt(gemPlan);
            }
          }
        } else {
          // No direct solver plan matched -> count as failed attempt for 5-fail safety valve
          if (info?.widgetType !== 'radio' || info.multipleSelect) {
            recordWrongAttempt(null, '(Chưa khớp công thức)');
          }
        }

        // Single-choice radio elimination bounded strictly by maxFails
        if (
          info?.widgetType === 'radio' &&
          !info.multipleSelect &&
          (state.autoHintSkipAfter5Fails !== true || attemptState.wrongCount < maxFails)
        ) {
          const solvedByElim = await trySmartRadioChoices(info, triedRadioIdx, attemptState, maxFails);
          if (solvedByElim) return;
        }

        // OPTIONAL 5-FAIL SAFETY VALVE (OFF by default — only runs if user explicitly enabled it!)
        if (state.autoHintSkipAfter5Fails === true && attemptState.wrongCount >= maxFails) {
          await triggerAutoHintSaveNoteAndSkip(info, slug, attemptState);
          return;
        }

        // STRICT 100% NO-HINT GUARD (Default ON): ABSOLUTELY NEVER click "Gợi ý" / "Hiển thị các bước"!
        if (state.neverUseHints !== false) {
          if (state.autoHintSkipAfter5Fails !== true && attemptState.wrongCount >= maxFails && !attemptState.notedWithoutHint) {
            attemptState.notedWithoutHint = true;
            saveFailedQuestionNote({
              info,
              slug,
              wrongCount: attemptState.wrongCount,
              triedAnswers: attemptState.triedAnswers,
              hintRes: null,
              userNote: 'Lưu tự động vào Sổ tay (Chế độ 100% 0 Gợi ý — tuyệt đối chưa chạm nút Gợi ý).'
            });
            kavPushLog('SOLVE', `📝 Đã tự ghi chú câu khó vào Tab 📝 Note (0 Gợi ý — không bấm Gợi ý/Bỏ qua).`);
          }
          setStatus(
            state.autoHintSkipAfter5Fails === true
              ? `🛡️ Sai ${attemptState.wrongCount}/${maxFails} lần (chưa mở Gợi ý — đủ ${maxFails} lần sẽ tự Gợi ý, lưu Note & Bỏ qua)...`
              : '🛡️ Chế độ 100% KHÔNG ĐỤNG GỢI Ý: Đã khóa tuyệt đối nút Gợi ý (câu khó tự lưu vào Tab 📝 Note).',
            `0 Gợi ý (${attemptState.wrongCount})`
          );
          kavPushLog(
            'SOLVE',
            `🛡️ Giữ bảo vệ 100% 0 Gợi ý ở [${slug}] (sai ${attemptState.wrongCount}/${maxFails}).`
          );
          await sleep(maxMs <= 1500 ? 600 : 1200);
          return;
        }

        // Optional immediate hint fallback ONLY when user explicitly unchecked "KHÔNG BAO GIỜ dùng Gợi ý":
        await learnViaHintsAndCompleteQuestion(info);
        return;
      }

      // I. Summary Done / orphan retry fallback (never on intro splash; never claims 100% without played questions)
      if (!hasEditableQuestionWidget() && !findIntroStartButton() && !findCheckButton(false)) {
        const orphanRedo = findSummaryRedoButton();
        if (orphanRedo) {
          idleWithoutButtonsCount = 0;
          await handleSummaryOrRedo(orphanRedo);
          return;
        }
        const doneBtn = questionsCompletedInCurrentSet >= 1 ? findDoneSummaryButton() : null;
        if (doneBtn) {
          idleWithoutButtonsCount = 0;
          await handleSummaryOrRedo(doneBtn);
          return;
        }
      }

      idleWithoutButtonsCount++;
      if (idleWithoutButtonsCount >= 12) {
        idleWithoutButtonsCount = 0;
        if (isTimeFarmMode()) {
          await navigateInPageToItem({
            url: TARGET_EXERCISE_URL,
            slug: 'intro-to-integration',
            title: 'Quy tắc tính nguyên hàm của hàm số lũy thừa'
          });
          return;
        }
        if (state.playlistScope !== 'single_current') {
          await hopToNextItemInPlaylist(false);
          return;
        }
      }

      setStatus('⏳ Đang đợi nội dung tải xong...', 'Đang tải...');
      performAntiIdleMicroAction(false);
    } catch (err) {
      kavPushLog('ERR', `Lỗi chu kỳ: ${err?.message || err}`);
      setStatus(`⚠️ Tự phục hồi: ${err?.message || err}`, 'Thử lại');
    } finally {
      isBusy = false;
    }
  }

  // =========================================================================
  // 9. State Actions & Modern Compact 5-Tab Glass HUD v7.0
  // =========================================================================
  function toggleRunning(forceValue) {
    const nextRun = typeof forceValue === 'boolean' ? forceValue : !state.isRunning;
    if (nextRun && !isLicenseUnlocked()) {
      state.isRunning = false;
      state.sessionStartedAt = null;
      saveState();
      setStatus('🔒 Vui lòng kích hoạt Key Firestore (15.000đ tại DkTEST) cho thiết bị này trước khi chạy!', 'Cần Key');
      renderLicenseGateState();
      renderOverlayStatus();
      return;
    }
    if (nextRun === state.isRunning) return;

    if (nextRun) {
      state.isRunning = true;
      state.sessionStartedAt = Date.now();
      if (state.playlistScope === 'single_current' && /\/(e|v|a|quiz|test)\//.test(location.pathname)) {
        state.lockedUrl = location.href;
      } else if (isTimeFarmMode()) {
        state.lockedUrl = TARGET_EXERCISE_URL;
      }
      setStatus(
        isTimeFarmMode()
          ? '⏱️ Đang chạy Auto Cày Thời Gian (Lặp bài Nguyên hàm gốc • 0 Gợi ý)!'
          : `🚀 Đang chạy tự động KAV Pro v7.3 (Giải 100% Toán 12 • ${parseNonNegSec(state.minThinkSec, 5)}–${parseNonNegSec(state.maxThinkSec, 15)}s • 0 Gợi ý)!`,
        isTimeFarmMode() ? 'Cày TG...' : 'Đang chạy'
      );
    } else {
      if (state.sessionStartedAt) {
        state.accumulatedMs =
          (state.accumulatedMs || 0) + Math.max(0, Date.now() - state.sessionStartedAt);
      }
      state.isRunning = false;
      state.sessionStartedAt = null;
      thinkProgressPct = 0;
      setStatus('⏸ Đã tạm dừng.', 'Tạm dừng');
    }
    saveState();
    syncWakeLockAndKeepAlive();
    syncOverlayInputsFromState();
    renderOverlayStatus();
  }

  function toggleNightMode(forceVal) {
    state.nightMode = typeof forceVal === 'boolean' ? forceVal : !state.nightMode;
    saveState();
    syncWakeLockAndKeepAlive();
    renderOverlayStatus();
  }

  function resetSessionStats() {
    state.accumulatedMs = 0;
    state.sessionStartedAt = state.isRunning ? Date.now() : null;
    state.currentExLoops = 0;
    resetCurrentSetTracking();
    state.stats = structuredClone(DEFAULT_STATE.stats);
    saveState();
    lastRenderedStatsSig = '';
    renderOverlayStatus();
    renderStatsPaneIfVisible(true);
  }

  function setStatus(msg, shortMsg) {
    currentStatus = msg;
    if (shortMsg) miniSummaryText = shortMsg;
    renderOverlayStatus();
  }

  let els = {};

  function renderConsolePaneIfVisible() {
    if (!els.consoleBox || state.activeTab !== 'console') return;
    const filtered = consoleFilter === 'ALL' ? consoleLogs : consoleLogs.filter((l) => l.tag === consoleFilter);
    els.consoleBox.innerHTML = filtered
      .map((l) => `<div class="kav-log-line"><span class="kav-log-ts">[${l.ts}]</span> <span class="kav-tag-${l.tag}">[${l.tag}]</span> ${escapeHtmlSafe(l.msg)}</div>`)
      .join('');
    els.consoleBox.scrollTop = els.consoleBox.scrollHeight;
  }

  function getCatalogItemsForCurrentFilter() {
    if (catalogGradeFilter === 'toan12') {
      return getMergedToan12Catalog().map((it) => ({ ...it, grade: 12 }));
    }
    const vids = window.KAVVideoCurriculum?.getVideoPlaylist(catalogGradeFilter, location.href) || [];
    return vids.map((v) => ({ ...v, kind: 'v' }));
  }

  function kindBadgeIcon(kind) {
    if (kind === 'e') return '🧮';
    if (kind === 'quiz' || kind === 'test') return '🏆';
    if (kind === 'a') return '📖';
    if (kind === 'v') return '🎬';
    return '📌';
  }

  function renderClassVideoListIfVisible(force = false) {
    if (!els.vlistBox || state.activeTab !== 'list') return;
    const allItems = getCatalogItemsForCurrentFilter();
    const curSlug = getCurrentExerciseSlug();
    const progCount = Object.keys(courseProgressMap).length;
    const sig = `${catalogGradeFilter}|${catalogKindFilter}|${catalogChapterFilter}|${catalogStatusFilter}|${curSlug}|${progCount}|${completedVideoSlugSet.size}|${vlistSearchQuery}|${allItems.length}`;
    if (!force && sig === lastRenderedVlistSig) return;
    lastRenderedVlistSig = sig;

    const totalDone = allItems.filter((it) => {
      const p = getItemProgress(it.slug);
      return p.completed || (p.pct || 0) >= 100;
    }).length;
    const overallPct = allItems.length > 0 ? Math.round((totalDone / allItems.length) * 100) : 0;

    if (els.vlistHeadText) {
      const titleLbl =
        catalogGradeFilter === 'toan12'
          ? 'Toán 12 Toàn khóa'
          : catalogGradeFilter === 'videos_all_6_12'
            ? 'Video Lớp 6 → 12'
            : `Video Lớp ${catalogGradeFilter.replace('videos_lop_', '')}`;
      els.vlistHeadText.textContent = `📚 ${titleLbl}: ✅ ${totalDone}/${allItems.length} (${overallPct}%)`;
    }

    const q = vlistSearchQuery.trim().toLowerCase();
    const filtered = allItems.filter((it, idx) => {
      if (catalogGradeFilter === 'toan12') {
        if (catalogKindFilter === 'e' && it.kind !== 'e') return false;
        if (catalogKindFilter === 'qt' && it.kind !== 'quiz' && it.kind !== 'test') return false;
        if (catalogKindFilter === 'a' && it.kind !== 'a') return false;
        if (catalogKindFilter === 'v' && it.kind !== 'v') return false;
        if (catalogChapterFilter !== 'all' && String(it.chapter ?? 0) !== catalogChapterFilter) return false;
      }
      const prog = getItemProgress(it.slug);
      const isDone = Boolean(prog.completed || (prog.pct || 0) >= 100);
      if (catalogStatusFilter === 'done' && !isDone) return false;
      if (catalogStatusFilter === 'todo' && isDone) return false;
      if (q) {
        const hay = `${idx + 1} c${it.chapter || 0} l${it.grade || 12} ${it.kind} ${it.title} ${it.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      els.vlistBox.innerHTML = `<div style="padding:14px; text-align:center; color:#94a3b8; font-size:11px;">Không tìm thấy mục nào khớp bộ lọc.</div>`;
      return;
    }

    els.vlistBox.innerHTML = filtered
      .map((it, idx) => {
        const isCur = it.slug === curSlug;
        const prog = getItemProgress(it.slug);
        const pct = prog.completed ? 100 : Math.max(0, Math.min(99, Number(prog.pct) || 0));
        const isDone = pct >= 100;
        const statusIcon = isDone ? '✅' : isCur ? '▶️' : pct > 0 ? '🟡' : '⬜';
        const pctClass = isDone ? 'p100' : pct > 0 ? 'pmid' : 'p0';
        const chTag = it.chapter ? `C${it.chapter}` : 'Tổng';
        const pillText = catalogGradeFilter === 'toan12' ? chTag : `L${it.grade || 12}•${chTag}`;
        return (
          `<div class="kav-vitem${isCur ? ' current' : ''}${isDone ? ' done' : ''}" data-url="${escapeHtmlSafe(it.url)}" data-slug="${escapeHtmlSafe(it.slug)}" data-title="${escapeHtmlSafe(it.title)}" data-kind="${escapeHtmlSafe(it.kind)}">` +
          `<span>${statusIcon}${kindBadgeIcon(it.kind)}</span>` +
          `<span class="kav-ch-pill">${pillText}</span>` +
          `<span class="kav-vt" title="${escapeHtmlSafe(it.title)}">${idx + 1}. ${escapeHtmlSafe(it.title)}</span>` +
          `<span class="kav-pct-tag ${pctClass}" title="${escapeHtmlSafe(prog.label || '')}">${pct}%</span>` +
          `</div>`
        );
      })
      .join('');
  }

  function renderStatsPaneIfVisible(force = false) {
    if (!els.statsOverallPct || state.activeTab !== 'stats') return;
    const sum = computeCourseSummary();
    const dayKey = todayDateKey();
    const todayRec = analyticsData.daily?.[dayKey] || { solved: 0, firstTry: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
    const totalStudySec = (Number(analyticsData.totalStudySec) || 0) + Math.floor(getTotalElapsedMs() / 1000);
    const savedAt = analyticsData.lastSavedAt || 0;
    const accSig = `${activeAccount.key || ''}|${activeAccount.label || ''}`;
    const sig = `${accSig}|${sum.doneItems}|${sum.displayPct}|${state.stats.solved}|${state.stats.firstTrySolved}|${state.stats.geminiSolved}|${state.stats.articlesRead}|${state.stats.videosWatched}|${state.stats.bestStreak}|${analyticsData.recent?.length || 0}|${savedAt}`;
    if (!force && sig === lastRenderedStatsSig) return;
    lastRenderedStatsSig = sig;

    const savedStr = savedAt ? new Date(savedAt).toLocaleTimeString('vi-VN') : 'Chưa lưu';
    if (els.statsAccount) {
      els.statsAccount.textContent = `👤 ${activeAccount.label || 'Đang nhận diện tài khoản KAV...'}`;
    }
    if (els.statsSavedAt) els.statsSavedAt.textContent = `💾 Tự lưu: ${savedStr}`;
    els.statsOverallPct.textContent = `${sum.displayPct}%`;
    if (els.statsOverallSub) {
      const kLbl = sum.officialMasteryPct !== null ? `KAV Tinh thông: ${sum.officialMasteryPct}% • ` : '';
      els.statsOverallSub.textContent = `${kLbl}Hoàn thành ${sum.doneItems}/${sum.totalItems} mục Toán 12`;
    }
    if (els.statsOverallBar) els.statsOverallBar.style.width = `${sum.displayPct}%`;

    if (els.statsKindEx) els.statsKindEx.textContent = `${sum.byKind.e.done}/${sum.byKind.e.total}`;
    if (els.statsKindQt) els.statsKindQt.textContent = `${sum.byKind.qt.done}/${sum.byKind.qt.total}`;
    if (els.statsKindArt) els.statsKindArt.textContent = `${sum.byKind.a.done}/${sum.byKind.a.total}`;
    if (els.statsKindVid) els.statsKindVid.textContent = `${sum.byKind.v.done}/${sum.byKind.v.total}`;

    if (els.statsChapterBars) {
      els.statsChapterBars.innerHTML = [1, 2, 3, 4]
        .map((ch) => {
          const c = sum.chapters[ch];
          if (!c) return '';
          return (
            `<div class="kav-ch-bar-row">` +
            `<div class="kav-ch-bar-top"><span>${escapeHtmlSafe(c.title)}</span><strong>${c.done}/${c.total} (${c.pct}%)</strong></div>` +
            `<div class="kav-progress-track"><div class="kav-progress-bar" style="width:${c.pct}%"></div></div>` +
            `</div>`
          );
        })
        .join('');
    }

    const totalSolved = Number(state.stats?.solved) || 0;
    const firstTry = Number(state.stats?.firstTrySolved) || 0;
    const accPct = totalSolved > 0 ? Math.round((firstTry / totalSolved) * 100) : 100;
    if (els.statsAccPct) els.statsAccPct.textContent = `${accPct}%`;
    if (els.statsGeminiCount) els.statsGeminiCount.textContent = String(state.stats?.geminiSolved || 0);
    if (els.statsBestStreak) els.statsBestStreak.textContent = `${state.stats?.bestStreak || 0}🔥`;
    if (els.statsTodayTime) els.statsTodayTime.textContent = formatDuration((todayRec.studySec || 0) * 1000);
    if (els.statsTotalTime) els.statsTotalTime.textContent = formatDuration(totalStudySec * 1000);

    if (els.statsHistoryBox) {
      const recents = Array.isArray(analyticsData.recent) ? analyticsData.recent.slice(0, 15) : [];
      if (recents.length === 0) {
        els.statsHistoryBox.innerHTML = `<div style="color:#64748b; text-align:center; padding:8px;">Chưa có lịch sử hoàn thành. Hãy bấm ▶ hoặc 🔄 Quét cạn!</div>`;
      } else {
        els.statsHistoryBox.innerHTML = recents
          .map(
            (r) =>
              `<div class="kav-hist-row"><span>${escapeHtmlSafe(r.icon || '✅')} ${escapeHtmlSafe(r.title)}</span><span class="kav-hist-ts">${r.pct ?? 100}% • ${escapeHtmlSafe(r.ts || '')}</span></div>`
          )
          .join('');
      }
    }
  }

  function renderNotesPaneIfVisible(force = false) {
    if (!els.notesList || state.activeTab !== 'notes') return;
    const total = failedNotesList.length;
    const todoCount = failedNotesList.filter((n) => n.status !== 'reviewed').length;
    const sig = `${notesStatusFilter}|${total}|${todoCount}|${failedNotesList.map((n) => `${n.id}:${n.status}:${n.updatedAt}:${n.questionHash && learnedCache[n.questionHash] ? 1 : 0}`).join(',')}`;
    if (!force && sig === lastRenderedNotesSig) return;
    lastRenderedNotesSig = sig;

    if (els.notesHeadText) {
      els.notesHeadText.textContent = `📝 Sổ tay Câu sai: 🔴 ${todoCount} cần ôn / ${total} tổng`;
    }

    const filtered = failedNotesList.filter((n) => {
      if (notesStatusFilter === 'todo') return n.status !== 'reviewed';
      if (notesStatusFilter === 'reviewed') return n.status === 'reviewed';
      return true;
    });

    if (filtered.length === 0) {
      els.notesList.innerHTML =
        `<div style="padding:14px 10px; text-align:center; color:#94a3b8; font-size:11px; line-height:1.5;">` +
        (total === 0
          ? '🎉 Chưa có câu sai nào!<br/>Khi câu nào bị sai quá <b>5 lần</b>, hệ thống sẽ tự mở Gợi ý, lưu cách làm vào đây & Bỏ qua — hoặc bấm <b>➕ Ghi câu này</b> để tự đánh dấu ôn lại.'
          : 'Không có ghi chú nào trong bộ lọc này.') +
        `</div>`;
      return;
    }

    els.notesList.innerHTML = filtered
      .map((n) => {
        const isDone = n.status === 'reviewed';
        const chTag = n.chapter ? `C${n.chapter}` : 'KAV';
        const badgeText = isDone
          ? '✅ Đã thuộc'
          : n.wrongCount > 0
            ? `Sai ${n.wrongCount}×`
            : '📝 Tự lưu';
        const hasCache = Boolean(n.questionHash && learnedCache[n.questionHash]);
        const canToggleCache = Boolean(n.questionHash && n.learnedCacheEntry);
        const stepsHtml =
          Array.isArray(n.hintSteps) && n.hintSteps.length > 0
            ? `<details class="kav-note-steps"><summary>📖 Xem cách làm chi tiết (${n.hintSteps.length} bước)</summary><ol>${n.hintSteps
                .map((st) => `<li>${escapeHtmlSafe(st)}</li>`)
                .join('')}</ol></details>`
            : '';
        const triedHtml =
          Array.isArray(n.triedAnswers) && n.triedAnswers.length > 0
            ? `<div class="kav-note-tried">❌ Đã thử: ${escapeHtmlSafe(n.triedAnswers.join(' • '))}</div>`
            : '';
        const ansHtml = n.learnedAnswer
          ? `<div class="kav-note-ans">✅ Đáp án chuẩn: <b>${escapeHtmlSafe(n.learnedAnswer)}</b></div>`
          : '';
        const cacheBtnHtml = canToggleCache
          ? `<button class="kav-sub-btn" data-note-action="toggle_cache" data-note-id="${escapeHtmlSafe(n.id)}" title="${hasCache ? 'Gỡ khỏi bộ nhớ tự giải để bạn tự làm lại' : 'Nạp vào bộ nhớ để bot tự giải 100% vòng sau'}">${hasCache ? '🧠 Đã nạp' : '🧠 Nạp bot'}</button>`
          : '';
        return (
          `<div class="kav-note-card${isDone ? ' reviewed' : ''}" data-note-id="${escapeHtmlSafe(n.id)}">` +
          `<div class="kav-note-head">` +
          `<span class="kav-ch-pill">${chTag}</span>` +
          `<span class="kav-note-title" title="${escapeHtmlSafe(n.exerciseTitle)}">${escapeHtmlSafe(n.exerciseTitle)}</span>` +
          `<span class="kav-note-meta">${badgeText}</span>` +
          `</div>` +
          `<div class="kav-note-q">${escapeHtmlSafe(n.questionText)}</div>` +
          triedHtml +
          ansHtml +
          stepsHtml +
          `<textarea class="kav-note-textarea" data-note-id="${escapeHtmlSafe(n.id)}" placeholder="✍️ Ghi chú cách làm / công thức cần nhớ để tự làm lại...">${escapeHtmlSafe(n.userNote || '')}</textarea>` +
          `<div class="kav-note-actions">` +
          `<button class="kav-sub-btn accent" data-note-action="retry" data-note-id="${escapeHtmlSafe(n.id)}">🔁 Mở làm lại</button>` +
          cacheBtnHtml +
          `<button class="kav-sub-btn" data-note-action="toggle_status" data-note-id="${escapeHtmlSafe(n.id)}">${isDone ? '↩️ Ôn lại' : '✅ Đã thuộc'}</button>` +
          `<button class="kav-sub-btn" data-note-action="delete" data-note-id="${escapeHtmlSafe(n.id)}" title="Xóa ghi chú">🗑️</button>` +
          `</div>` +
          `</div>`
        );
      })
      .join('');
  }

  function populateGeminiModelOptions(selectEl, extraRemoteModels = []) {
    if (!selectEl) return;
    const curated = window.KAVGeminiSolver?.ALLOWED_MODELS || [
      { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Mặc định • Nhanh & Rẻ)' },
      { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash' },
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
      { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite' },
      { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro Preview' },
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' }
    ];
    const seen = new Set();
    const opts = [];
    for (const m of curated) {
      seen.add(m.id);
      opts.push(`<option value="${escapeHtmlSafe(m.id)}">${escapeHtmlSafe(m.label || m.id)}</option>`);
    }
    for (const rm of extraRemoteModels || []) {
      if (!rm?.id || seen.has(rm.id)) continue;
      seen.add(rm.id);
      opts.push(`<option value="${escapeHtmlSafe(rm.id)}">☁️ ${escapeHtmlSafe(rm.id)}</option>`);
    }
    opts.push(`<option value="__custom__">✏️ Tự nhập mã model khác...</option>`);
    selectEl.innerHTML = opts.join('');
    if (state.geminiModel && (seen.has(state.geminiModel) || state.geminiModel === '__custom__')) {
      selectEl.value = state.geminiModel;
    } else {
      selectEl.value = 'gemini-3.5-flash-lite';
    }
  }

  function buildOverlay() {
    if (document.getElementById('kav-auto-overlay')) return;

    let veil = document.getElementById('kav-night-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'kav-night-veil';
      veil.innerHTML =
        '<div>🌙 <b>Chế độ Treo Máy Tiết Kiệm Pin đang bật</b><br/>Hệ thống vẫn đang giải 100% Toán 12 (0 Gợi ý), Auto Ôn tập & Video bên dưới. Bấm nút 🌙 trên thanh KAV để sáng lại.</div>';
      document.body.appendChild(veil);
    }

    const root = document.createElement('div');
    root.id = 'kav-auto-overlay';
    if (state.minimized && root.classList && typeof root.classList.add === 'function') {
      root.classList.add('kav-minimized');
    }

    const curTab = ['ctrl', 'parallel', 'list', 'stats', 'notes', 'ai', 'console'].includes(state.activeTab) ? state.activeTab : 'ctrl';
    root.innerHTML = `
      <div class="kav-header" id="kav-drag-handle">
        <div class="kav-brand">
          <span class="kav-dot" id="kav-status-dot"></span>
          <div class="kav-title-stack">
            <div class="kav-title-row">
              <span class="kav-title-main">👑 KAV Pro v7.5</span>
              <span class="kav-hdr-pct" id="kav-hdr-pct">KAV 0%</span>
            </div>
            <span class="kav-mini-summary" id="kav-mini-summary">00:00:00 • Sẵn sàng</span>
          </div>
        </div>
        <div class="kav-header-btns">
          <button class="kav-icon-btn kav-mini-play" id="kav-mini-play-btn" title="Chạy / Tạm dừng">▶</button>
          <button class="kav-icon-btn" id="kav-skip-wait-btn" title="Làm ngay câu này">⚡</button>
          <button class="kav-icon-btn" id="kav-next-ex-btn" title="Mục kế tiếp">⏭</button>
          <button class="kav-icon-btn" id="kav-zoom-out-btn" title="Thu nhỏ kích thước Popup">A−</button>
          <button class="kav-icon-btn" id="kav-zoom-in-btn" title="Phóng to kích thước Popup">A+</button>
          <button class="kav-icon-btn" id="kav-hdr-note-btn" title="Ghi chú câu hiện tại vào Sổ tay">📝</button>
          <button class="kav-icon-btn" id="kav-hdr-scan-btn" title="Quét cạn tiến độ toàn khóa KAV">🔄</button>
          <button class="kav-icon-btn" id="kav-expand-btn" title="Mở rộng / Thu vừa chiều ngang">⤢</button>
          <button class="kav-icon-btn" id="kav-night-btn" title="Tối màn hình tiết kiệm pin">🌙</button>
          <button class="kav-icon-btn" id="kav-min-btn" title="Thu gọn / Mở rộng">−</button>
        </div>
      </div>

      <div class="kav-worker-banner" id="kav-worker-banner">
        <span id="kav-worker-banner-txt">⚡ Luồng Song Song</span>
        <button type="button" class="kav-sub-btn" id="kav-worker-detach-btn" style="padding:2px 6px; font-size:9.5px;">⏹ Dừng luồng</button>
      </div>

      <!-- STATIC 0-READ & 1-READ LICENSE GATE -->
      <div class="kav-license-gate" id="kav-license-gate" style="display:none;">
        <div class="kav-license-card">
          <div class="kav-card-title">
            <span>🔐 Kích hoạt KAV Pro v7.5 (1 Thiết bị = 1 Key)</span>
            <span class="kav-badge-pill ok">15.000đ</span>
          </div>
          <div style="font-size:10.5px; color:#cbd5e1; line-height:1.4;">
            Hỗ trợ <b>Key Tĩnh 0-Read (KAVS-...)</b> khóa cứng tức thì theo mã máy bên dưới (0 lượt đọc Firestore) hoặc <b>Key Linh hoạt (KAVP-...)</b> chỉ kiểm tra đúng 1 lần duy nhất rồi lưu bền vững trên máy.
          </div>
          <div class="kav-device-badge">
            <span>📱 Mã thiết bị: <b id="kav-gate-device-id">Đang tạo...</b></span>
            <button type="button" class="kav-sub-btn" id="kav-gate-copy-dev" style="padding:2px 6px; font-size:10px;">📋 Copy</button>
          </div>
          <div class="kav-field">
            <label for="kav-gate-key-input">Nhập Key bản quyền (KAVS-... hoặc KAVP-...)</label>
            <input type="text" class="kav-input" id="kav-gate-key-input" placeholder="KAVS-XXXX-XXXX-XXXX-XXXX hoặc KAVP-..." autocomplete="off" style="text-transform:uppercase; font-family:ui-monospace,Consolas,monospace; font-weight:700; letter-spacing:0.6px;" />
          </div>
          <button type="button" class="kav-main-btn" id="kav-gate-activate-btn">🔓 Kích hoạt Key ngay</button>
          <button type="button" class="kav-buy-link-btn" id="kav-gate-buy-btn">🛒 Mua Key KAV Pro (15.000đ • Tự điền mã máy) →</button>
          <div class="kav-ai-status" id="kav-gate-status">💡 Bấm nút cam bên trên sẽ tự điền Mã thiết bị của bạn sang DkTEST để nhận Key Tĩnh 0-Read tức thì!</div>
        </div>
      </div>

      <div class="kav-tabs-bar" id="kav-tabs-bar">
        <button class="kav-tab-btn ${curTab === 'ctrl' ? 'active' : ''}" data-tab="ctrl">▶ Chạy</button>
        <button class="kav-tab-btn ${curTab === 'parallel' ? 'active' : ''}" data-tab="parallel" id="kav-tab-parallel-btn">⚡ Luồng</button>
        <button class="kav-tab-btn ${curTab === 'list' ? 'active' : ''}" data-tab="list">📚 Khóa</button>
        <button class="kav-tab-btn ${curTab === 'stats' ? 'active' : ''}" data-tab="stats">📊 TKê</button>
        <button class="kav-tab-btn ${curTab === 'notes' ? 'active' : ''}" data-tab="notes" id="kav-tab-notes-btn">📝 Note</button>
        <button class="kav-tab-btn ${curTab === 'ai' ? 'active' : ''}" data-tab="ai">🤖 Cài đặt</button>
        <button class="kav-tab-btn ${curTab === 'console' ? 'active' : ''}" data-tab="console">🖥️ Log</button>
      </div>

      <div class="kav-body">
        <!-- TAB 1: CONTROL -->
        <div class="kav-tab-pane ${curTab === 'ctrl' ? 'active' : ''}" id="kav-pane-ctrl">
          <div class="kav-timer-card">
            <div class="kav-timer-row">
              <span class="kav-timer-label" id="kav-cur-item-lbl">⏱ Đã treo học • Đang đồng bộ KAV</span>
              <span class="kav-timer-val" id="kav-elapsed">00:00:00</span>
            </div>
            <div class="kav-status-text" id="kav-status-msg">${escapeHtmlSafe(currentStatus)}</div>
            <div class="kav-progress-track">
              <div class="kav-progress-bar" id="kav-progress-bar"></div>
            </div>
          </div>

          <div class="kav-pill-strip">
            <span class="kav-badge-pill ok" id="kav-pill-nohint">🛡️ 0 Gợi ý</span>
            <span class="kav-badge-pill" id="kav-pill-kavitem">📌 Mục này: 0%</span>
            <span class="kav-badge-pill ai" id="kav-pill-ai">🤖 AI: Chưa gắn Key</span>
          </div>

          <div class="kav-math-preview" id="kav-math-preview">${escapeHtmlSafe(currentMathPreview)}</div>

          <div class="kav-stats-grid">
            <div class="kav-stat-box">
              <div class="kav-stat-num accent" id="kav-stat-solved">0</div>
              <div class="kav-stat-lbl">Câu đúng</div>
            </div>
            <div class="kav-stat-box">
              <div class="kav-stat-num sky" id="kav-stat-articles">0</div>
              <div class="kav-stat-lbl">Ôn tập</div>
            </div>
            <div class="kav-stat-box">
              <div class="kav-stat-num" id="kav-stat-videos">0</div>
              <div class="kav-stat-lbl">Video</div>
            </div>
            <div class="kav-stat-box">
              <div class="kav-stat-num violet" id="kav-stat-loops">0</div>
              <div class="kav-stat-lbl">Bộ 100%</div>
            </div>
          </div>

          <div class="kav-controls">
            <div class="kav-field">
              <label for="kav-scope-select">📚 Lộ trình tự học (Toán 12 A–Z • Bài tập • Ôn tập • Video)</label>
              <select class="kav-select" id="kav-scope-select">
                <option value="single_current">🔒 Khóa bài / ôn tập / video đang mở</option>
                <option value="time_farm_integral">⏱️ Auto Cày Thời Gian (Lặp Nguyên hàm gốc)</option>
                <option value="mastery_full_toan12">👑 Tinh thông FULL Toán 12 (25 Bài tập + 9 Quiz/Test)</option>
                <option value="all_items_toan12">🌟 Học trọn gói Toán 12 A–Z (Đủ 91 mục)</option>
                <option value="full_toan12">🧮 Toàn bộ 25 Bài luyện tập Toán 12</option>
                <option value="articles_toan12">📖 Toàn bộ 11 Bài ôn tập Toán 12 (Auto lướt % KAV)</option>
                <option value="chapter_1">📗 Chương 1: Ứng dụng đạo hàm</option>
                <option value="chapter_3">📘 Chương 3: Nguyên hàm & Tích phân</option>
                <option value="chapter_4">📙 Chương 4: Xác suất có điều kiện</option>
                <option value="current_grade_videos">🎬 Auto Video Lớp hiện tại (x2 🔇 100% KAV)</option>
                <option value="videos_lop_12">📘 Video Toán Lớp 12 (46 video)</option>
                <option value="videos_lop_11">📗 Video Toán Lớp 11 (179 video)</option>
                <option value="videos_lop_10">📙 Video Toán Lớp 10 (158 video)</option>
                <option value="videos_lop_9">📕 Video Toán Lớp 9 (100 video)</option>
                <option value="videos_lop_8">📒 Video Toán Lớp 8 (78 video)</option>
                <option value="videos_lop_7">📓 Video Toán Lớp 7 (116 video)</option>
                <option value="videos_lop_6">📔 Video Toán Lớp 6 (93 video)</option>
                <option value="videos_all_6_12">🌟 Toàn bộ Video Lớp 6 → 12 (770 video)</option>
                <option value="sidebar_auto">🔀 Chạy tuần tự theo cột Sidebar bên trái</option>
              </select>
            </div>

            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-mode-select">Chế độ xử lý</label>
                <select class="kav-select" id="kav-mode-select">
                  <option value="solve_100_mastery">🏆 Giải 100% (0 Gợi ý)</option>
                  <option value="time_farm_integral">⏱️ Auto Cày Thời Gian (Nguyên hàm gốc)</option>
                  <option value="article_auto_100">📖 Auto lướt Bài ôn tập</option>
                  <option value="video_auto_100">🎬 Auto Video x2 🔇</option>
                  <option value="skip_only">⏭️ Bỏ qua nhanh</option>
                </select>
              </div>
              <div class="kav-field">
                <label>Nghĩ mỗi câu (Min–Max s)</label>
                <div class="kav-inline-inputs">
                  <input type="number" class="kav-input" id="kav-min-sec" min="0" max="115" step="1" value="5" />
                  <input type="number" class="kav-input" id="kav-max-sec" min="0" max="120" step="1" value="15" />
                </div>
              </div>
            </div>

            <div class="kav-presets-row" id="kav-presets-row">
              <button type="button" class="kav-preset-btn" data-min="0" data-max="1">⚡ 0–1s</button>
              <button type="button" class="kav-preset-btn active" data-min="5" data-max="15">🚀 5–15s</button>
              <button type="button" class="kav-preset-btn" data-min="15" data-max="30">⏱ 15–30s</button>
              <button type="button" class="kav-preset-btn" data-min="30" data-max="60">🐢 30–60s</button>
            </div>

            <label class="kav-check-row">
              <input type="checkbox" id="kav-req-100" checked />
              <span>🏆 Bắt buộc đạt <b>100%</b> mới qua bài kế tiếp</span>
            </label>

            <details class="kav-acc-details" id="kav-acc-details">
              <summary>
                <span>🔑 Tài khoản KAV (Auto Đăng nhập / Đổi Acc)</span>
                <span id="kav-acc-badge" style="color:#94a3b8; font-size:10px; font-weight:700;">Mở nhập ▾</span>
              </summary>
              <div class="kav-acc-body">
                <div class="kav-field">
                  <label for="kav-acc-user">Email hoặc Tên đăng nhập KAV</label>
                  <input type="text" class="kav-input" id="kav-acc-user" placeholder="email@example.com hoặc username..." autocomplete="username" />
                </div>
                <div class="kav-field">
                  <label for="kav-acc-pass">Mật khẩu KAV</label>
                  <div class="kav-inline-row">
                    <input type="password" class="kav-input" id="kav-acc-pass" placeholder="Nhập mật khẩu Khan Academy..." autocomplete="current-password" />
                    <button type="button" class="kav-sub-btn" id="kav-acc-pass-eye" title="Hiện / Ẩn mật khẩu">👁</button>
                  </div>
                </div>
                <label class="kav-check-row">
                  <input type="checkbox" id="kav-auto-login-chk" />
                  <span>⚡ Tự động đăng nhập khi phát hiện chưa đăng nhập</span>
                </label>
                <div class="kav-btn-row">
                  <button type="button" class="kav-sub-btn accent" id="kav-acc-login-btn" style="flex:1;">🔑 Đăng nhập</button>
                  <button type="button" class="kav-sub-btn" id="kav-acc-switch-btn" style="flex:1;">🚪 Đăng xuất &amp; Đổi Acc</button>
                  <button type="button" class="kav-sub-btn" id="kav-acc-save-btn" title="Lưu vào danh sách đổi nhanh">💾</button>
                </div>
                <div class="kav-acc-saved-list" id="kav-acc-saved-list"></div>
              </div>
            </details>
          </div>

          <div class="kav-btn-row">
            <button class="kav-main-btn" id="kav-run-btn">▶ Bắt đầu chạy</button>
            <button class="kav-sub-btn" id="kav-fast-btn" title="Giải ngay câu này">⚡ Ngay</button>
            <button class="kav-sub-btn" id="kav-hop-btn" title="Qua mục kế tiếp">⏭ Kế</button>
            <button class="kav-sub-btn" id="kav-reset-btn" title="Đặt lại đồng hồ phiên">↺</button>
          </div>
        </div>

        <!-- TAB 1B: PARALLEL MULTI-THREAD ORCHESTRATOR -->
        <div class="kav-tab-pane ${curTab === 'parallel' ? 'active' : ''}" id="kav-pane-parallel">
          <div class="kav-card">
            <div class="kav-card-title">
              <span>⚡ Song Song Đa Luồng (Tự Chia Màn Hình)</span>
              <span class="kav-badge-pill ai" id="kav-par-badge">Chưa chạy</span>
            </div>
            <div style="font-size:10.5px; color:#94a3b8; line-height:1.35;">
              Tự động mở &amp; <b>chia đều màn hình cửa sổ</b> (2 luồng → chia đôi 50/50 trái–phải, 4 luồng → lưới 2×2, 6 luồng → 3×2) để <b>mọi Video &amp; Bài tập đều hiện trực tiếp trên màn ảnh cùng lúc</b> và tính 100%!
            </div>
            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-par-mode">Chế độ Song Song</label>
                <select class="kav-select" id="kav-par-mode">
                  <option value="parallel_videos">🎬 Video song song (Chia màn hình)</option>
                  <option value="parallel_hybrid">🚀 Hỗn hợp (Bài tập + Video)</option>
                  <option value="parallel_exercises">🧮 Bài tập song song (Toán 12)</option>
                </select>
              </div>
              <div class="kav-field">
                <label for="kav-par-layout">Kiểu chia màn hình</label>
                <select class="kav-select" id="kav-par-layout">
                  <option value="auto_grid">🪟 Tự chia đôi / Lưới 2×2 (Khuyên dùng)</option>
                  <option value="columns">↔️ Chia cột dọc cạnh nhau</option>
                  <option value="tabs_only">📑 Chung 1 cửa sổ (Nhiều tab)</option>
                </select>
              </div>
            </div>
            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-par-ex-n">Số luồng Bài tập (1–6)</label>
                <input type="number" class="kav-input" id="kav-par-ex-n" min="1" max="6" value="2" />
              </div>
              <div class="kav-field">
                <label for="kav-par-vid-n">Số luồng Video (1–6)</label>
                <input type="number" class="kav-input" id="kav-par-vid-n" min="1" max="6" value="2" />
              </div>
            </div>
            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-par-ex-scope">Nguồn Bài tập</label>
                <select class="kav-select" id="kav-par-ex-scope">
                  <option value="mastery_full_toan12">👑 Full Toán 12 (34 bài/thi)</option>
                  <option value="full_toan12">🧮 25 Bài luyện tập Toán 12</option>
                  <option value="articles_toan12">📖 11 Bài ôn tập Toán 12</option>
                  <option value="chapter_1">📗 Chương 1</option>
                  <option value="chapter_3">📘 Chương 3</option>
                  <option value="chapter_4">📙 Chương 4</option>
                </select>
              </div>
              <div class="kav-field">
                <label for="kav-par-vid-scope">Nguồn Video</label>
                <select class="kav-select" id="kav-par-vid-scope">
                  <option value="videos_lop_12">📘 Video Toán 12 (46)</option>
                  <option value="videos_lop_11">📗 Video Toán 11 (179)</option>
                  <option value="videos_lop_10">📙 Video Toán 10 (158)</option>
                  <option value="videos_lop_9">📕 Video Toán 9 (100)</option>
                  <option value="videos_all_6_12">🌟 Toàn bộ L6–12 (770)</option>
                </select>
              </div>
            </div>
            <div class="kav-inline-row" style="justify-content:space-between;">
              <label class="kav-check-row" style="flex:1;">
                <input type="checkbox" id="kav-par-autofocus" checked />
                <span>👁️ Tự giữ hiển thị / đảo tab Video mỗi</span>
              </label>
              <input type="number" class="kav-input" id="kav-par-rotate-sec" min="4" max="25" value="8" style="width:48px; text-align:center;" />
              <span style="font-size:10.5px; color:#94a3b8;">giây</span>
            </div>
            <div class="kav-btn-row">
              <button type="button" class="kav-main-btn" id="kav-par-start-btn">🪟 Chia đôi 2 cửa sổ &amp; Chạy</button>
              <button type="button" class="kav-sub-btn accent" id="kav-par-retile-btn" title="Sắp xếp chia lại vị trí các cửa sổ song song">📐 Chia lại</button>
              <button type="button" class="kav-sub-btn" id="kav-par-stop-btn" title="Dừng giao bài mới">⏹</button>
              <button type="button" class="kav-sub-btn" id="kav-par-close-btn" title="Đóng toàn bộ cửa sổ/tab luồng">🧹</button>
            </div>
            <div class="kav-ai-status" id="kav-par-status">💡 Mặc định: tự mở &amp; chia đều cửa sổ lên màn hình (tự bỏ qua bài/video đã 100%).</div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span>📋 Các luồng đang chạy</span>
              <span id="kav-par-progress" style="color:#34d399; font-size:10.5px;">0/0 xong</span>
            </div>
            <div class="kav-parallel-list" id="kav-par-workers-list">
              <div style="text-align:center; color:#64748b; font-size:10.5px; padding:8px;">Chưa có luồng song song nào đang chạy.</div>
            </div>
          </div>
        </div>

        <!-- TAB 2: FULL EXHAUSTIVE COURSE CATALOG -->
        <div class="kav-tab-pane ${curTab === 'list' ? 'active' : ''}" id="kav-pane-list">
          <div class="kav-vlist-head">
            <span id="kav-vlist-head-text">📚 Đang quét cạn toàn khóa Toán 12...</span>
            <button class="kav-sub-btn accent" id="kav-scan-btn" style="padding:3px 7px; font-size:10.5px;">🔄 Quét cạn</button>
          </div>

          <div class="kav-filter-pills" id="kav-kind-pills">
            <button class="kav-pill-btn active" data-kind="all">Tất cả</button>
            <button class="kav-pill-btn" data-kind="e">🧮 Bài tập</button>
            <button class="kav-pill-btn" data-kind="qt">🏆 Quiz/Test</button>
            <button class="kav-pill-btn" data-kind="a">📖 Ôn tập</button>
            <button class="kav-pill-btn" data-kind="v">🎬 Video</button>
          </div>

          <div class="kav-inline-row">
            <select class="kav-select" id="kav-cat-grade" style="flex:1.3;">
              <option value="toan12">Toán 12 Full (91 mục)</option>
              <option value="videos_lop_11">Video Lớp 11 (179)</option>
              <option value="videos_lop_10">Video Lớp 10 (158)</option>
              <option value="videos_lop_9">Video Lớp 9 (100)</option>
              <option value="videos_lop_8">Video Lớp 8 (78)</option>
              <option value="videos_lop_7">Video Lớp 7 (116)</option>
              <option value="videos_lop_6">Video Lớp 6 (93)</option>
              <option value="videos_all_6_12">Tất cả Video L6–12</option>
            </select>
            <select class="kav-select" id="kav-cat-chapter" style="flex:0.85;">
              <option value="all">Mọi chương</option>
              <option value="1">Chương 1</option>
              <option value="2">Chương 2</option>
              <option value="3">Chương 3</option>
              <option value="4">Chương 4</option>
            </select>
            <select class="kav-select" id="kav-cat-status" style="flex:0.85;">
              <option value="all">Tất cả</option>
              <option value="todo">Chưa xong</option>
              <option value="done">Đã 100%</option>
            </select>
          </div>

          <input type="text" class="kav-input" id="kav-vlist-search" placeholder="🔍 Tìm bài tập, bài ôn tập, quiz, video (VD: tích phân, bayes, C3)..." />
          <div class="kav-vlist-box" id="kav-vlist-box"></div>
        </div>

        <!-- TAB 3: AUTO-SAVED DETAILED ANALYTICS -->
        <div class="kav-tab-pane ${curTab === 'stats' ? 'active' : ''}" id="kav-pane-stats">
          <div class="kav-inline-row" style="justify-content:space-between;">
            <span style="font-size:10.5px; color:#38bdf8; font-weight:600;" id="kav-stats-account">👤 Đang nhận diện tài khoản...</span>
            <div class="kav-inline-row">
              <button class="kav-sub-btn accent" id="kav-stats-sync-btn" style="padding:3px 7px; font-size:10.5px;">🔄 Đồng bộ</button>
              <button class="kav-sub-btn" id="kav-stats-export-btn" style="padding:3px 7px; font-size:10.5px;">📥 JSON</button>
            </div>
          </div>
          <div style="font-size:10px; color:#94a3b8; margin-top:-2px;" id="kav-stats-saved-at">💾 Tự động lưu tiến độ theo từng tài khoản KAV</div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span>🎓 Tiến độ toàn khóa Toán 12 (Tự nhận biết KAV)</span>
              <strong style="color:#34d399; font-size:14px;" id="kav-stats-overall-pct">0%</strong>
            </div>
            <div style="font-size:10.5px; color:#94a3b8;" id="kav-stats-overall-sub">Đang quét tiến độ...</div>
            <div class="kav-progress-track"><div class="kav-progress-bar" id="kav-stats-overall-bar"></div></div>

            <div class="kav-stats-grid" style="margin-top:4px;">
              <div class="kav-stat-box"><div class="kav-stat-num accent" id="kav-stats-kind-e">0/25</div><div class="kav-stat-lbl">🧮 Bài tập</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num violet" id="kav-stats-kind-qt">0/9</div><div class="kav-stat-lbl">🏆 Quiz/Test</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num sky" id="kav-stats-kind-a">0/11</div><div class="kav-stat-lbl">📖 Ôn tập</div></div>
              <div class="kav-stat-box"><div class="kav-stat-num" id="kav-stats-kind-v">0/46</div><div class="kav-stat-lbl">🎬 Video</div></div>
            </div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title"><span>📂 Chi tiết theo từng Chương</span></div>
            <div id="kav-stats-chapter-bars" style="display:flex; flex-direction:column; gap:6px;"></div>
          </div>

          <div class="kav-stats-grid-3">
            <div class="kav-stat-box"><div class="kav-stat-num accent" id="kav-stats-acc">100%</div><div class="kav-stat-lbl">Đúng lần đầu</div></div>
            <div class="kav-stat-box"><div class="kav-stat-num violet" id="kav-stats-gemini">0</div><div class="kav-stat-lbl">🤖 Gemini giải</div></div>
            <div class="kav-stat-box"><div class="kav-stat-num sky" id="kav-stats-streak">0🔥</div><div class="kav-stat-lbl">Chuỗi cao nhất</div></div>
          </div>

          <div class="kav-inline-inputs">
            <div class="kav-stat-box"><div class="kav-stat-num" id="kav-stats-today-time">00:00:00</div><div class="kav-stat-lbl">⏱ Hôm nay</div></div>
            <div class="kav-stat-box"><div class="kav-stat-num accent" id="kav-stats-total-time">00:00:00</div><div class="kav-stat-lbl">📅 Tổng tích lũy</div></div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title"><span>🕘 Lịch sử hoàn thành gần đây (Tự lưu)</span></div>
            <div class="kav-history-box" id="kav-stats-history"></div>
          </div>
        </div>

        <!-- TAB 4: WRONG-QUESTION NOTEBOOK & RETRY -->
        <div class="kav-tab-pane ${curTab === 'notes' ? 'active' : ''}" id="kav-pane-notes">
          <div class="kav-vlist-head">
            <span id="kav-notes-head-text">📝 Sổ tay Câu sai: 0 cần ôn / 0 tổng</span>
            <div class="kav-inline-row">
              <button class="kav-sub-btn accent" id="kav-note-add-cur" style="padding:3px 6px; font-size:10px;" title="Lưu câu đang mở vào sổ tay">➕ Ghi câu này</button>
              <button class="kav-sub-btn" id="kav-note-export-md" style="padding:3px 6px; font-size:10px;" title="Xuất sổ tay ra file Markdown">📥 .md</button>
              <button class="kav-sub-btn" id="kav-note-clear-done" style="padding:3px 6px; font-size:10px;" title="Xóa các câu đã đánh dấu thuộc">🧹</button>
            </div>
          </div>

          <div class="kav-filter-pills" id="kav-notes-filter-pills">
            <button class="kav-pill-btn active" data-nf="all">Tất cả</button>
            <button class="kav-pill-btn" data-nf="todo">🔴 Cần ôn lại</button>
            <button class="kav-pill-btn" data-nf="reviewed">✅ Đã thuộc</button>
          </div>

          <div class="kav-notes-list" id="kav-notes-list"></div>
        </div>

        <!-- TAB 5: GEMINI AI & SETTINGS -->
        <div class="kav-tab-pane ${curTab === 'ai' ? 'active' : ''}" id="kav-pane-ai">
          <div class="kav-card">
            <div class="kav-card-title">
              <span>📐 Kích thước &amp; Tỉ lệ Popup (Kéo góc ↘ hoặc chỉnh nhanh)</span>
              <span class="kav-badge-pill" id="kav-size-lbl">100% • 405px</span>
            </div>
            <div class="kav-size-pills" id="kav-size-pills">
              <button type="button" class="kav-preset-btn" data-scale="0.85">S (85%)</button>
              <button type="button" class="kav-preset-btn active" data-scale="1">M (100%)</button>
              <button type="button" class="kav-preset-btn" data-scale="1.15">L (115%)</button>
              <button type="button" class="kav-preset-btn" data-scale="1.3">XL (130%)</button>
            </div>
            <div class="kav-field">
              <label for="kav-width-slider">Chiều rộng khung Popup (320px – 720px)</label>
              <input type="range" id="kav-width-slider" min="320" max="720" step="10" value="405" style="width:100%; accent-color:#38bdf8;" />
            </div>
          </div>

          <div class="kav-card" id="kav-lic-info-card">
            <div class="kav-card-title">
              <span>🔑 Bản quyền Firestore (1 Máy = 1 Key)</span>
              <span class="kav-badge-pill ok" id="kav-lic-pill">VIP</span>
            </div>
            <div class="kav-device-badge">
              <span>📱 <b id="kav-lic-dev-txt">---</b></span>
              <span id="kav-lic-key-txt" style="color:#6ee7b7;">Chưa kích hoạt</span>
            </div>
            <div class="kav-btn-row">
              <button type="button" class="kav-sub-btn accent" id="kav-lic-reverify-btn" style="flex:1;">🔄 Kiểm tra Firestore</button>
              <button type="button" class="kav-sub-btn" id="kav-lic-buy-more-btn">🛒 Mua 15k</button>
              <button type="button" class="kav-sub-btn" id="kav-lic-logout-btn" title="Xóa key lưu trên trình duyệt này">🔓 Đổi Key</button>
            </div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title">
              <span>🤖 Cấu hình Gemini API (Người dùng tự gắn)</span>
              <span class="kav-badge-pill ai">Multimodal</span>
            </div>

            <div class="kav-field">
              <label for="kav-gemini-key">Gemini API Key (AIza...)</label>
              <div class="kav-inline-row">
                <input type="password" class="kav-input" id="kav-gemini-key" placeholder="Dán API Key lấy từ aistudio.google.com..." autocomplete="off" />
                <button class="kav-sub-btn" id="kav-gemini-eye" title="Hiện / Ẩn API Key">👁</button>
              </div>
            </div>

            <div class="kav-field">
              <label for="kav-gemini-model">Model Gemini được phép</label>
              <select class="kav-select" id="kav-gemini-model"></select>
            </div>

            <div class="kav-field" id="kav-gemini-custom-wrap" style="display:none;">
              <label for="kav-gemini-custom-model">Mã Model tùy chỉnh</label>
              <input type="text" class="kav-input" id="kav-gemini-custom-model" placeholder="VD: gemini-3.5-flash-lite" />
            </div>

            <div class="kav-inline-inputs">
              <div class="kav-field">
                <label for="kav-gemini-mode">Chiến lược AI</label>
                <select class="kav-select" id="kav-gemini-mode">
                  <option value="fallback">⚡ Dự phòng (Solver 100% + AI backup)</option>
                  <option value="primary">🤖 Ưu tiên Gemini giải trước</option>
                  <option value="off">⛔ Tắt gọi API</option>
                </select>
              </div>
              <div class="kav-field">
                <label for="kav-gemini-thinking">Mức suy luận</label>
                <select class="kav-select" id="kav-gemini-thinking">
                  <option value="minimal">Minimal (Siêu nhanh)</option>
                  <option value="low">Low (Khuyên dùng)</option>
                  <option value="medium">Medium (Toán dài)</option>
                  <option value="high">High (Tối đa)</option>
                </select>
              </div>
            </div>

            <div class="kav-btn-row">
              <button class="kav-sub-btn accent" id="kav-gemini-test-btn" style="flex:1;">🧪 Test Key & Tải DS Model</button>
              <button class="kav-sub-btn" id="kav-gemini-save-btn">💾 Lưu Key</button>
            </div>
            <div class="kav-ai-status" id="kav-ai-status">💡 Mặc định dùng bộ giải Toán 12 cục bộ 100% không cần Key. Gắn API Key (mặc định <b>gemini-3.5-flash-lite</b>) để hỗ trợ thêm câu lạ/đồ thị!</div>
          </div>

          <div class="kav-card">
            <div class="kav-card-title"><span>⚙️ Bảo vệ & Tự động hóa</span></div>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-never-hints" checked />
              <span>🛡️ <b>KHÔNG BAO GIỜ dùng Gợi ý</b> để giải bài (Giải thẳng 100%)</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-auto-hint-5" />
              <span>🚨 (Tùy chọn • Mặc định TẮT) Sai quá <input type="number" class="kav-input" id="kav-max-wrong-5" min="2" max="10" value="5" style="width:42px; display:inline-block; padding:1px 4px; text-align:center;" /> lần → <b>Tự ấn Gợi ý, lưu Note &amp; Bỏ qua</b></span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-auto-learn-5" checked />
              <span>🧠 Tự học đáp án từ Gợi ý sau khi bỏ qua để vòng sau đạt 100%</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-skip-mastered" checked />
              <span>⏭️ Tự bỏ qua bài / video / ôn tập đã đạt <b>100%</b> trên KAV</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-desktop-sb" checked />
              <span>🖥️ Ép Chế độ Máy tính & Luôn mở Sidebar tiến độ KAV</span>
            </label>
            <label class="kav-check-row">
              <input type="checkbox" id="kav-keep-awake" checked />
              <span>💡 Giữ sáng màn hình chống tắt máy khi treo học</span>
            </label>
            <div class="kav-inline-inputs" style="margin-top:2px;">
              <div class="kav-field">
                <label for="kav-video-speed">Tốc độ Video</label>
                <select class="kav-select" id="kav-video-speed">
                  <option value="2">2.0x (Khuyên dùng)</option>
                  <option value="1.5">1.5x</option>
                  <option value="1">1.0x</option>
                </select>
              </div>
              <div class="kav-field">
                <label>Bộ nhớ cục bộ</label>
                <button class="kav-sub-btn" id="kav-clear-cache-btn">🗑️ Xóa cache câu</button>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 5: CONSOLE 1S -->
        <div class="kav-tab-pane ${curTab === 'console' ? 'active' : ''}" id="kav-pane-console">
          <div class="kav-con-bar" id="kav-con-bar">
            <button class="kav-con-pill active" data-f="ALL">Tất cả</button>
            <button class="kav-con-pill" data-f="TICK">⏱ 1s</button>
            <button class="kav-con-pill" data-f="GQL">🌐 GQL</button>
            <button class="kav-con-pill" data-f="SOLVE">🧮 Giải</button>
            <button class="kav-con-pill" data-f="AI">🤖 AI</button>
            <button class="kav-con-pill" data-f="ART">📖 Ôn</button>
            <button class="kav-con-pill" id="kav-con-copy" style="margin-left:auto;">📋 Copy</button>
            <button class="kav-con-pill" id="kav-con-clear">🗑️</button>
          </div>
          <div class="kav-console-box" id="kav-console-box"></div>
        </div>
      </div>
      <div class="kav-resize-handle" id="kav-resize-handle" title="Kéo để chỉnh kích thước Popup"></div>
    `;

    document.body.appendChild(root);

    els = {
      root,
      veil,
      dot: root.querySelector('#kav-status-dot'),
      hdrPct: root.querySelector('#kav-hdr-pct'),
      miniSummary: root.querySelector('#kav-mini-summary'),
      miniPlayBtn: root.querySelector('#kav-mini-play-btn'),
      skipWaitBtn: root.querySelector('#kav-skip-wait-btn'),
      nextExBtn: root.querySelector('#kav-next-ex-btn'),
      hdrNoteBtn: root.querySelector('#kav-hdr-note-btn'),
      hdrScanBtn: root.querySelector('#kav-hdr-scan-btn'),
      tabNotesBtn: root.querySelector('#kav-tab-notes-btn'),
      expandBtn: root.querySelector('#kav-expand-btn'),
      nightBtn: root.querySelector('#kav-night-btn'),
      minBtn: root.querySelector('#kav-min-btn'),
      curItemLbl: root.querySelector('#kav-cur-item-lbl'),
      elapsed: root.querySelector('#kav-elapsed'),
      statusMsg: root.querySelector('#kav-status-msg'),
      progressBar: root.querySelector('#kav-progress-bar'),
      pillNoHint: root.querySelector('#kav-pill-nohint'),
      pillKavItem: root.querySelector('#kav-pill-kavitem'),
      pillAi: root.querySelector('#kav-pill-ai'),
      mathPreview: root.querySelector('#kav-math-preview'),
      statSolved: root.querySelector('#kav-stat-solved'),
      statArticles: root.querySelector('#kav-stat-articles'),
      statVideos: root.querySelector('#kav-stat-videos'),
      statLoops: root.querySelector('#kav-stat-loops'),
      scopeSelect: root.querySelector('#kav-scope-select'),
      modeSelect: root.querySelector('#kav-mode-select'),
      minSec: root.querySelector('#kav-min-sec'),
      maxSec: root.querySelector('#kav-max-sec'),
      req100: root.querySelector('#kav-req-100'),
      neverHints: root.querySelector('#kav-never-hints'),
      autoHint5: root.querySelector('#kav-auto-hint-5'),
      maxWrong5: root.querySelector('#kav-max-wrong-5'),
      autoLearn5: root.querySelector('#kav-auto-learn-5'),
      skipMastered: root.querySelector('#kav-skip-mastered'),
      desktopSb: root.querySelector('#kav-desktop-sb'),
      keepAwake: root.querySelector('#kav-keep-awake'),
      videoSpeed: root.querySelector('#kav-video-speed'),
      clearCacheBtn: root.querySelector('#kav-clear-cache-btn'),
      runBtn: root.querySelector('#kav-run-btn'),
      fastBtn: root.querySelector('#kav-fast-btn'),
      hopBtn: root.querySelector('#kav-hop-btn'),
      resetBtn: root.querySelector('#kav-reset-btn'),
      dragHandle: root.querySelector('#kav-drag-handle'),
      vlistHeadText: root.querySelector('#kav-vlist-head-text'),
      scanBtn: root.querySelector('#kav-scan-btn'),
      catGrade: root.querySelector('#kav-cat-grade'),
      catChapter: root.querySelector('#kav-cat-chapter'),
      catStatus: root.querySelector('#kav-cat-status'),
      vlistSearch: root.querySelector('#kav-vlist-search'),
      vlistBox: root.querySelector('#kav-vlist-box'),
      statsAccount: root.querySelector('#kav-stats-account'),
      statsSavedAt: root.querySelector('#kav-stats-saved-at'),
      statsSyncBtn: root.querySelector('#kav-stats-sync-btn'),
      statsExportBtn: root.querySelector('#kav-stats-export-btn'),
      statsOverallPct: root.querySelector('#kav-stats-overall-pct'),
      statsOverallSub: root.querySelector('#kav-stats-overall-sub'),
      statsOverallBar: root.querySelector('#kav-stats-overall-bar'),
      statsKindEx: root.querySelector('#kav-stats-kind-e'),
      statsKindQt: root.querySelector('#kav-stats-kind-qt'),
      statsKindArt: root.querySelector('#kav-stats-kind-a'),
      statsKindVid: root.querySelector('#kav-stats-kind-v'),
      statsChapterBars: root.querySelector('#kav-stats-chapter-bars'),
      statsAccPct: root.querySelector('#kav-stats-acc'),
      statsGeminiCount: root.querySelector('#kav-stats-gemini'),
      statsBestStreak: root.querySelector('#kav-stats-streak'),
      statsTodayTime: root.querySelector('#kav-stats-today-time'),
      statsTotalTime: root.querySelector('#kav-stats-total-time'),
      statsHistoryBox: root.querySelector('#kav-stats-history'),
      notesHeadText: root.querySelector('#kav-notes-head-text'),
      noteAddCurBtn: root.querySelector('#kav-note-add-cur'),
      noteExportMdBtn: root.querySelector('#kav-note-export-md'),
      noteClearDoneBtn: root.querySelector('#kav-note-clear-done'),
      notesList: root.querySelector('#kav-notes-list'),
      geminiKey: root.querySelector('#kav-gemini-key'),
      geminiEye: root.querySelector('#kav-gemini-eye'),
      geminiModel: root.querySelector('#kav-gemini-model'),
      geminiCustomWrap: root.querySelector('#kav-gemini-custom-wrap'),
      geminiCustomModel: root.querySelector('#kav-gemini-custom-model'),
      geminiMode: root.querySelector('#kav-gemini-mode'),
      geminiThinking: root.querySelector('#kav-gemini-thinking'),
      geminiTestBtn: root.querySelector('#kav-gemini-test-btn'),
      geminiSaveBtn: root.querySelector('#kav-gemini-save-btn'),
      aiStatus: root.querySelector('#kav-ai-status'),
      consoleBox: root.querySelector('#kav-console-box'),
      tabsBar: root.querySelector('#kav-tabs-bar'),
      bodyWrap: root.querySelector('.kav-body'),
      licenseGate: root.querySelector('#kav-license-gate'),
      gateDeviceId: root.querySelector('#kav-gate-device-id'),
      gateCopyDev: root.querySelector('#kav-gate-copy-dev'),
      gateKeyInput: root.querySelector('#kav-gate-key-input'),
      gateActivateBtn: root.querySelector('#kav-gate-activate-btn'),
      gateBuyBtn: root.querySelector('#kav-gate-buy-btn'),
      gateStatus: root.querySelector('#kav-gate-status'),
      licInfoCard: root.querySelector('#kav-lic-info-card'),
      licPill: root.querySelector('#kav-lic-pill'),
      licDevTxt: root.querySelector('#kav-lic-dev-txt'),
      licKeyTxt: root.querySelector('#kav-lic-key-txt'),
      licReverifyBtn: root.querySelector('#kav-lic-reverify-btn'),
      licBuyMoreBtn: root.querySelector('#kav-lic-buy-more-btn'),
      licLogoutBtn: root.querySelector('#kav-lic-logout-btn'),
      presetsRow: root.querySelector('#kav-presets-row'),
      accBadge: root.querySelector('#kav-acc-badge'),
      accUser: root.querySelector('#kav-acc-user'),
      accPass: root.querySelector('#kav-acc-pass'),
      accPassEye: root.querySelector('#kav-acc-pass-eye'),
      autoLoginChk: root.querySelector('#kav-auto-login-chk'),
      accLoginBtn: root.querySelector('#kav-acc-login-btn'),
      accSwitchBtn: root.querySelector('#kav-acc-switch-btn'),
      accSaveBtn: root.querySelector('#kav-acc-save-btn'),
      accSavedList: root.querySelector('#kav-acc-saved-list'),
      zoomOutBtn: root.querySelector('#kav-zoom-out-btn'),
      zoomInBtn: root.querySelector('#kav-zoom-in-btn'),
      resizeHandle: root.querySelector('#kav-resize-handle'),
      sizeLbl: root.querySelector('#kav-size-lbl'),
      sizePills: root.querySelector('#kav-size-pills'),
      widthSlider: root.querySelector('#kav-width-slider'),
      workerBanner: root.querySelector('#kav-worker-banner'),
      workerBannerTxt: root.querySelector('#kav-worker-banner-txt'),
      workerDetachBtn: root.querySelector('#kav-worker-detach-btn'),
      tabParallelBtn: root.querySelector('#kav-tab-parallel-btn'),
      parBadge: root.querySelector('#kav-par-badge'),
      parMode: root.querySelector('#kav-par-mode'),
      parLayout: root.querySelector('#kav-par-layout'),
      parExN: root.querySelector('#kav-par-ex-n'),
      parVidN: root.querySelector('#kav-par-vid-n'),
      parExScope: root.querySelector('#kav-par-ex-scope'),
      parVidScope: root.querySelector('#kav-par-vid-scope'),
      parAutoFocus: root.querySelector('#kav-par-autofocus'),
      parRotateSec: root.querySelector('#kav-par-rotate-sec'),
      parStartBtn: root.querySelector('#kav-par-start-btn'),
      parRetileBtn: root.querySelector('#kav-par-retile-btn'),
      parStopBtn: root.querySelector('#kav-par-stop-btn'),
      parCloseBtn: root.querySelector('#kav-par-close-btn'),
      parStatus: root.querySelector('#kav-par-status'),
      parProgress: root.querySelector('#kav-par-progress'),
      parWorkersList: root.querySelector('#kav-par-workers-list')
    };

    if (!els.minBtn) {
      els = {};
      return;
    }

    populateGeminiModelOptions(els.geminiModel);

    // Wire 6-tab switching
    const switchOverlayTab = (tabName) => {
      state.activeTab = tabName;
      saveState();
      root.querySelectorAll('.kav-tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.activeTab));
      root.querySelectorAll('.kav-tab-pane').forEach((p) => p.classList.toggle('active', p.id === `kav-pane-${state.activeTab}`));
      if (state.activeTab === 'parallel') refreshParallelStatus();
      if (state.activeTab === 'list') renderClassVideoListIfVisible(true);
      if (state.activeTab === 'stats') renderStatsPaneIfVisible(true);
      if (state.activeTab === 'notes') renderNotesPaneIfVisible(true);
      if (state.activeTab === 'console') renderConsolePaneIfVisible();
    };
    root.querySelector('#kav-tabs-bar')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-tab-btn');
      if (!btn || !btn.dataset.tab) return;
      switchOverlayTab(btn.dataset.tab);
    });

    // Wire Header Quick-Bookmark & Notes Tab Actions
    const triggerQuickBookmark = async () => {
      await bookmarkCurrentQuestionManually();
      if (state.minimized) {
        state.minimized = false;
        els.root.classList.remove('kav-minimized');
        els.minBtn.textContent = '−';
      }
      switchOverlayTab('notes');
    };
    els.hdrNoteBtn?.addEventListener('click', triggerQuickBookmark);
    els.noteAddCurBtn?.addEventListener('click', triggerQuickBookmark);

    els.noteExportMdBtn?.addEventListener('click', () => {
      const md = exportFailedNotesMarkdown();
      try {
        const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kav_toan12_notes_${todayDateKey()}.md`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) {}
    });

    els.noteClearDoneBtn?.addEventListener('click', () => {
      const before = failedNotesList.length;
      failedNotesList = failedNotesList.filter((n) => n.status !== 'reviewed');
      if (failedNotesList.length !== before) {
        persistFailedNotes();
        renderNotesPaneIfVisible(true);
        renderOverlayStatus();
      }
    });

    root.querySelector('#kav-notes-filter-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-pill-btn');
      if (!btn || !btn.dataset.nf) return;
      notesStatusFilter = btn.dataset.nf;
      root.querySelectorAll('#kav-notes-filter-pills .kav-pill-btn').forEach((b) =>
        b.classList.toggle('active', b.dataset.nf === notesStatusFilter)
      );
      renderNotesPaneIfVisible(true);
    });

    els.notesList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-note-action]');
      if (!btn) return;
      const noteId = btn.dataset.noteId;
      const action = btn.dataset.noteAction;
      const note = failedNotesList.find((n) => n.id === noteId);
      if (!note) return;

      if (action === 'retry') {
        if (state.isRunning) toggleRunning(false);
        manualJumpSlug = note.slug || '';
        setStatus(`🔁 Đang mở lại "${note.exerciseTitle}" để bạn tự thực hành lại!`, 'Mở làm lại');
        navigateInPageToItem({ url: note.url, slug: note.slug, title: note.exerciseTitle });
      } else if (action === 'toggle_cache') {
        if (note.questionHash && note.learnedCacheEntry) {
          if (learnedCache[note.questionHash]) {
            forgetLearnedAnswer(note.questionHash);
            kavPushLog('HINT', `🧠 Đã gỡ đáp án [${note.exerciseTitle}] khỏi bộ nhớ tự giải.`);
          } else {
            rememberLearnedAnswer(note.questionHash, note.learnedCacheEntry);
            kavPushLog('HINT', `🧠 Đã nạp đáp án [${note.exerciseTitle}] vào bộ nhớ để vòng sau bot đạt 100%.`);
          }
          renderNotesPaneIfVisible(true);
        }
      } else if (action === 'toggle_status') {
        updateFailedNote(noteId, { status: note.status === 'reviewed' ? 'todo' : 'reviewed' });
      } else if (action === 'delete') {
        deleteFailedNote(noteId);
      }
    });

    const onNoteTextareaSave = (e) => {
      const ta = e.target.closest('.kav-note-textarea');
      if (!ta || !ta.dataset.noteId) return;
      const idx = failedNotesList.findIndex((n) => n.id === ta.dataset.noteId);
      if (idx === -1) return;
      if (failedNotesList[idx].userNote !== ta.value) {
        failedNotesList[idx] = { ...failedNotesList[idx], userNote: ta.value, updatedAt: Date.now() };
        persistFailedNotes();
      }
    };
    els.notesList?.addEventListener('change', onNoteTextareaSave);
    els.notesList?.addEventListener('blur', onNoteTextareaSave, true);

    // Wire Exhaustive Scan buttons
    const doScan = () => triggerExhaustiveScan(true);
    els.hdrScanBtn?.addEventListener('click', doScan);
    els.scanBtn?.addEventListener('click', doScan);
    els.statsSyncBtn?.addEventListener('click', doScan);

    // Wire Export Stats JSON
    els.statsExportBtn?.addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        summary: computeCourseSummary(),
        stats: state.stats,
        analytics: analyticsData,
        courseProgress: courseProgressMap
      };
      try {
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kav_toan12_stats_${todayDateKey()}.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) {}
    });

    // Wire Catalog filters & click-to-jump
    root.querySelector('#kav-kind-pills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-pill-btn');
      if (!btn || !btn.dataset.kind) return;
      catalogKindFilter = btn.dataset.kind;
      root.querySelectorAll('#kav-kind-pills .kav-pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.kind === catalogKindFilter));
      renderClassVideoListIfVisible(true);
    });
    els.catGrade?.addEventListener('change', () => {
      catalogGradeFilter = els.catGrade.value;
      renderClassVideoListIfVisible(true);
    });
    els.catChapter?.addEventListener('change', () => {
      catalogChapterFilter = els.catChapter.value;
      renderClassVideoListIfVisible(true);
    });
    els.catStatus?.addEventListener('change', () => {
      catalogStatusFilter = els.catStatus.value;
      renderClassVideoListIfVisible(true);
    });
    els.vlistSearch?.addEventListener('input', (e) => {
      vlistSearchQuery = e.target.value;
      renderClassVideoListIfVisible(true);
    });
    els.vlistBox?.addEventListener('click', (e) => {
      const row = e.target.closest('.kav-vitem');
      if (!row) return;
      completedUrlStamp = '';
      manualJumpSlug = row.dataset.slug || '';
      navigateInPageToItem({ url: row.dataset.url, slug: row.dataset.slug, title: row.dataset.title });
    });

    // Wire Gemini AI Settings
    const saveGeminiInputs = (showToast = false) => {
      state.geminiApiKey = (els.geminiKey?.value || '').trim();
      state.geminiModel = els.geminiModel?.value || 'gemini-3.5-flash-lite';
      state.geminiCustomModel = (els.geminiCustomModel?.value || '').trim();
      state.geminiMode = els.geminiMode?.value || 'fallback';
      state.geminiThinkingLevel = els.geminiThinking?.value || 'low';
      if (els.geminiCustomWrap) {
        els.geminiCustomWrap.style.display = state.geminiModel === '__custom__' ? 'flex' : 'none';
      }
      saveState();
      renderOverlayStatus();
      if (showToast && els.aiStatus) {
        els.aiStatus.className = 'kav-ai-status ok';
        els.aiStatus.textContent = state.geminiApiKey
          ? `✅ Đã lưu API Key & Model: ${getEffectiveGeminiModel()} (${state.geminiMode})`
          : 'ℹ️ Đã xóa API Key. Chỉ sử dụng bộ giải Toán 12 cục bộ 100%.';
      }
    };
    els.geminiKey?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiModel?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiCustomModel?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiMode?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiThinking?.addEventListener('change', () => saveGeminiInputs(true));
    els.geminiSaveBtn?.addEventListener('click', () => saveGeminiInputs(true));
    els.geminiEye?.addEventListener('click', () => {
      if (!els.geminiKey) return;
      els.geminiKey.type = els.geminiKey.type === 'password' ? 'text' : 'password';
    });
    els.geminiTestBtn?.addEventListener('click', async () => {
      saveGeminiInputs(false);
      if (!els.aiStatus) return;
      if (!state.geminiApiKey) {
        els.aiStatus.className = 'kav-ai-status err';
        els.aiStatus.textContent = '❌ Vui lòng dán Gemini API Key trước khi test!';
        return;
      }
      els.aiStatus.className = 'kav-ai-status';
      els.aiStatus.textContent = `⏳ Đang kiểm tra kết nối tới ${getEffectiveGeminiModel()}...`;
      const res = window.KAVGeminiSolver
        ? await window.KAVGeminiSolver.testConnectionAndListModels(state.geminiApiKey, getEffectiveGeminiModel())
        : { ok: false, error: 'Thiếu module KAVGeminiSolver' };
      if (res && res.ok) {
        if (Array.isArray(res.models) && res.models.length > 0) {
          populateGeminiModelOptions(els.geminiModel, res.models);
        }
        els.aiStatus.className = 'kav-ai-status ok';
        els.aiStatus.textContent = `✅ Kết nối thành công! Model ${res.modelTested} sẵn sàng (tìm thấy ${res.models?.length || 0} model Gemini).`;
        kavPushLog('AI', `✅ Test Gemini API thành công: ${res.modelTested}`);
      } else {
        els.aiStatus.className = 'kav-ai-status err';
        els.aiStatus.textContent = `❌ Lỗi: ${res?.error || 'Không thể kết nối Gemini API'}`;
        kavPushLog('ERR', `❌ Test Gemini API thất bại: ${res?.error || ''}`);
      }
    });

    // Wire Console filter & copy
    root.querySelector('#kav-con-bar')?.addEventListener('click', async (e) => {
      const btn = e.target.closest('.kav-con-pill');
      if (!btn) return;
      if (btn.id === 'kav-con-copy') {
        const dump = consoleLogs.map((l) => `[${l.ts}] [${l.tag}] ${l.msg}`).join('\n');
        try { await navigator.clipboard.writeText(dump); } catch (_) {}
        btn.textContent = '✅ Copied';
        setTimeout(() => { btn.textContent = '📋 Copy'; }, 1400);
        return;
      }
      if (btn.id === 'kav-con-clear') {
        consoleLogs = [];
        renderConsolePaneIfVisible();
        return;
      }
      if (btn.dataset.f) {
        consoleFilter = btn.dataset.f;
        root.querySelectorAll('#kav-con-bar .kav-con-pill[data-f]').forEach((b) => b.classList.toggle('active', b.dataset.f === consoleFilter));
        renderConsolePaneIfVisible();
      }
    });

    els.expandBtn?.addEventListener('click', () => {
      state.expanded = !state.expanded;
      saveState();
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    });

    const updateUiScale = (nextScale) => {
      state.uiScale = Math.max(0.75, Math.min(1.45, Math.round(nextScale * 100) / 100));
      saveState();
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    };
    els.zoomOutBtn?.addEventListener('click', () => updateUiScale((Number(state.uiScale) || 1.0) - 0.1));
    els.zoomInBtn?.addEventListener('click', () => updateUiScale((Number(state.uiScale) || 1.0) + 0.1));
    els.sizePills?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-preset-btn');
      if (!btn || !btn.dataset.scale) return;
      updateUiScale(Number(btn.dataset.scale) || 1.0);
    });
    els.widthSlider?.addEventListener('input', () => {
      state.panelWidth = Math.max(320, Math.min(760, parseInt(els.widthSlider.value, 10) || 405));
      state.expanded = state.panelWidth >= 600;
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    });
    els.widthSlider?.addEventListener('change', () => saveState());

    // Wire Parallel Multi-Tab & Auto Split-Screen Controls
    const updateParallelStartLabel = () => {
      const m = els.parMode?.value || 'parallel_videos';
      const lay = els.parLayout?.value || 'auto_grid';
      const exN = m === 'parallel_videos' ? 0 : Math.max(1, Math.min(6, parseInt(els.parExN?.value, 10) || 2));
      const vidN = m === 'parallel_exercises' ? 0 : Math.max(1, Math.min(6, parseInt(els.parVidN?.value, 10) || 2));
      if (els.parExN) els.parExN.disabled = m === 'parallel_videos';
      if (els.parVidN) els.parVidN.disabled = m === 'parallel_exercises';
      const total = exN + vidN;
      if (els.parStartBtn) {
        if (lay === 'tabs_only') {
          els.parStartBtn.textContent = `🚀 Mở ${total} tab Song Song`;
        } else if (total === 2) {
          els.parStartBtn.textContent = '🪟 Chia đôi 2 cửa sổ & Chạy';
        } else if (total === 4 && lay === 'auto_grid') {
          els.parStartBtn.textContent = '🪟 Chia 4 ô (2×2) & Chạy';
        } else {
          els.parStartBtn.textContent = `🪟 Chia ${total} cửa sổ & Chạy`;
        }
      }
    };
    els.parMode?.addEventListener('change', updateParallelStartLabel);
    els.parLayout?.addEventListener('change', updateParallelStartLabel);
    els.parExN?.addEventListener('input', updateParallelStartLabel);
    els.parVidN?.addEventListener('input', updateParallelStartLabel);
    updateParallelStartLabel();

    els.workerDetachBtn?.addEventListener('click', () => {
      activeWorkerTask = null;
      renderWorkerBanner();
      toggleRunning(false);
    });
    els.parStartBtn?.addEventListener('click', async () => {
      if (els.parStatus) {
        els.parStatus.className = 'kav-ai-status';
        els.parStatus.textContent = '⏳ Đang tự động mở & chia màn hình các cửa sổ song song...';
      }
      const res = await startParallelFromUi({
        mode: els.parMode?.value || 'parallel_videos',
        windowLayout: els.parLayout?.value || 'auto_grid',
        exerciseThreads: Math.max(1, Math.min(6, parseInt(els.parExN?.value, 10) || 2)),
        videoThreads: Math.max(1, Math.min(6, parseInt(els.parVidN?.value, 10) || 2)),
        exScope: els.parExScope?.value || 'mastery_full_toan12',
        vidScope: els.parVidScope?.value || 'videos_lop_12',
        autoFocusVideos: els.parAutoFocus ? els.parAutoFocus.checked : true,
        videoFocusRotateSec: Math.max(4, Math.min(25, parseInt(els.parRotateSec?.value, 10) || 8))
      });
      if (els.parStatus) {
        if (res && res.ok) {
          els.parStatus.className = 'kav-ai-status ok';
          els.parStatus.textContent = res.splitWindows
            ? `✅ Đã tự chia màn hình ${res.spawned} cửa sổ song song! Mọi video/bài tập đang chạy đồng thời trên màn ảnh.`
            : `✅ Đã mở ${res.spawned} tab chạy song song!`;
        } else {
          els.parStatus.className = 'kav-ai-status err';
          els.parStatus.textContent = res?.reason || '❌ Không khởi chạy được chế độ song song.';
        }
      }
    });
    els.parRetileBtn?.addEventListener('click', async () => {
      const res = await retileParallelFromUi(els.parLayout?.value || 'auto_grid');
      if (els.parStatus) {
        if (res && res.ok) {
          els.parStatus.className = 'kav-ai-status ok';
          els.parStatus.textContent = `📐 Đã căn chia lại ${res.tiled} cửa sổ song song vừa khít màn hình!`;
        } else {
          els.parStatus.className = 'kav-ai-status err';
          els.parStatus.textContent = res?.reason || '⚠️ Không có cửa sổ chia màn hình nào đang mở.';
        }
      }
    });
    els.parStopBtn?.addEventListener('click', async () => {
      await stopParallelFromUi(false);
      if (els.parStatus) {
        els.parStatus.className = 'kav-ai-status';
        els.parStatus.textContent = '⏹ Đã dừng phân phối bài mới cho tất cả các luồng.';
      }
    });
    els.parCloseBtn?.addEventListener('click', async () => {
      await stopParallelFromUi(true);
      if (els.parStatus) {
        els.parStatus.className = 'kav-ai-status';
        els.parStatus.textContent = '🧹 Đã đóng toàn bộ cửa sổ/tab luồng song song.';
      }
    });
    els.parWorkersList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-focus-tab]');
      if (!btn) return;
      const tid = Number(btn.dataset.focusTab);
      if (tid > 0) sendBgMessage({ type: 'KAV_PARALLEL_FOCUS_TAB', tabId: tid });
    });

    els.neverHints?.addEventListener('change', () => {
      state.neverUseHints = els.neverHints.checked;
      saveState();
      renderOverlayStatus();
    });

    els.autoHint5?.addEventListener('change', () => {
      state.autoHintSkipAfter5Fails = els.autoHint5.checked;
      saveState();
      renderOverlayStatus();
    });

    els.maxWrong5?.addEventListener('change', () => {
      const v = Math.max(2, Math.min(10, parseInt(els.maxWrong5.value, 10) || 5));
      state.maxWrongBeforeHintSkip = v;
      els.maxWrong5.value = String(v);
      saveState();
      renderOverlayStatus();
    });

    els.autoLearn5?.addEventListener('change', () => {
      state.autoLearnFromHintAfter5Fails = els.autoLearn5.checked;
      saveState();
    });

    els.skipMastered?.addEventListener('change', () => {
      state.skipMasteredItems = els.skipMastered.checked;
      saveState();
    });

    if (els.desktopSb) {
      els.desktopSb.checked = state.forceDesktopMode !== false;
      els.desktopSb.addEventListener('change', () => {
        state.forceDesktopMode = els.desktopSb.checked;
        state.alwaysOpenSidebar = els.desktopSb.checked;
        saveState();
        applyDesktopModeAndResponsiveScale();
        if (state.alwaysOpenSidebar) callPageBridge('ensure_sidebar');
      });
    }

    els.videoSpeed?.addEventListener('change', () => {
      state.videoSpeed = Number(els.videoSpeed.value) || 2.0;
      saveState();
    });

    els.clearCacheBtn?.addEventListener('click', () => {
      learnedCache = {};
      persistLearnedCache();
      els.clearCacheBtn.textContent = '✅ Đã xóa!';
      setTimeout(() => { els.clearCacheBtn.textContent = '🗑️ Xóa cache câu'; }, 1400);
    });

    applyDesktopModeAndResponsiveScale();

    els.minBtn.addEventListener('click', () => {
      state.minimized = !state.minimized;
      els.root.classList.toggle('kav-minimized', state.minimized);
      els.minBtn.textContent = state.minimized ? '+' : '−';
      saveState();
      applyDesktopModeAndResponsiveScale();
    });

    els.runBtn.addEventListener('click', () => toggleRunning());
    els.miniPlayBtn.addEventListener('click', () => toggleRunning());

    const triggerInstant = () => {
      if (!state.isRunning) toggleRunning(true);
      skipCurrentWaitFlag = true;
    };
    els.skipWaitBtn.addEventListener('click', triggerInstant);
    els.fastBtn.addEventListener('click', triggerInstant);

    const triggerHop = () => hopToNextItemInPlaylist(true);
    els.nextExBtn.addEventListener('click', triggerHop);
    els.hopBtn.addEventListener('click', triggerHop);

    els.nightBtn.addEventListener('click', () => toggleNightMode());
    els.resetBtn.addEventListener('click', () => resetSessionStats());

    els.scopeSelect.addEventListener('change', () => {
      state.playlistScope = els.scopeSelect.value;
      if (state.playlistScope === 'time_farm_integral') {
        state.mode = 'time_farm_integral';
        state.lockedUrl = TARGET_EXERCISE_URL;
      } else if (isVideoOnlyScope(state.playlistScope)) {
        state.mode = 'video_auto_100';
      } else if (isArticleOnlyScope(state.playlistScope)) {
        state.mode = 'article_auto_100';
      } else if (
        state.mode === 'video_auto_100' ||
        state.mode === 'article_auto_100' ||
        state.mode === 'time_farm_integral'
      ) {
        state.mode = 'solve_100_mastery';
      }
      state.currentExLoops = 0;
      resetCurrentSetTracking();
      if (state.playlistScope === 'single_current' && /\/(e|v|a|quiz|test)\//.test(location.pathname)) {
        state.lockedUrl = location.href;
      }
      kavPushLog('DOM', `📚 Chuyển lộ trình sang: ${state.playlistScope}`);
      saveState();
      syncOverlayInputsFromState();
      renderOverlayStatus();
      renderClassVideoListIfVisible(true);
    });

    els.modeSelect.addEventListener('change', () => {
      state.mode = els.modeSelect.value;
      if (state.mode === 'time_farm_integral') {
        state.playlistScope = 'time_farm_integral';
        state.lockedUrl = TARGET_EXERCISE_URL;
      } else if (state.mode === 'video_auto_100' && (state.playlistScope === 'single_current' || state.playlistScope === 'time_farm_integral')) {
        state.playlistScope = 'current_grade_videos';
      } else if (state.mode === 'article_auto_100' && (state.playlistScope === 'single_current' || state.playlistScope === 'time_farm_integral')) {
        state.playlistScope = 'articles_toan12';
      } else if (state.playlistScope === 'time_farm_integral') {
        state.playlistScope = 'single_current';
      }
      saveState();
      syncOverlayInputsFromState();
      renderOverlayStatus();
      renderClassVideoListIfVisible(true);
    });

    const onTimingChange = () => {
      const mn = Math.max(0, Math.min(115, parseNonNegSec(els.minSec.value, 5)));
      const mx = Math.max(mn, Math.min(120, parseNonNegSec(els.maxSec.value, 15)));
      state.minThinkSec = mn;
      state.maxThinkSec = mx;
      els.minSec.value = String(mn);
      els.maxSec.value = String(mx);
      saveState();
      syncPresetButtonsHighlight();
    };
    els.minSec.addEventListener('change', onTimingChange);
    els.maxSec.addEventListener('change', onTimingChange);

    els.presetsRow?.addEventListener('click', (e) => {
      const btn = e.target.closest('.kav-preset-btn');
      if (!btn) return;
      const mn = parseNonNegSec(btn.dataset.min, 5);
      const mx = Math.max(mn, parseNonNegSec(btn.dataset.max, 15));
      state.minThinkSec = mn;
      state.maxThinkSec = mx;
      els.minSec.value = String(mn);
      els.maxSec.value = String(mx);
      saveState();
      syncPresetButtonsHighlight();
      kavPushLog('DOM', `⏱️ Đổi nhanh thời gian nghĩ: ${mn}–${mx}s`);
    });

    // Wire KAV Account Auto-Login / Auto-Logout & Switch
    const syncCredsToState = () => {
      state.kavAccountUser = (els.accUser?.value || '').trim();
      state.kavAccountPass = els.accPass?.value || '';
      saveState();
      renderOverlayStatus();
    };
    els.accUser?.addEventListener('change', syncCredsToState);
    els.accPass?.addEventListener('change', syncCredsToState);
    els.accPassEye?.addEventListener('click', () => {
      if (!els.accPass) return;
      els.accPass.type = els.accPass.type === 'password' ? 'text' : 'password';
    });
    els.autoLoginChk?.addEventListener('change', () => {
      state.autoLoginEnabled = els.autoLoginChk.checked;
      syncCredsToState();
      kavPushLog('DOM', `🔑 Tự động đăng nhập KAV: ${state.autoLoginEnabled ? 'BẬT' : 'TẮT'}`);
    });
    els.accSaveBtn?.addEventListener('click', () => {
      const u = (els.accUser?.value || '').trim();
      const p = els.accPass?.value || '';
      if (!u || !p) {
        setStatus('⚠️ Nhập đủ Email/Username và Mật khẩu trước khi lưu!', 'Thiếu TK');
        return;
      }
      saveAccountToSavedList(u, p);
      els.accSaveBtn.textContent = '✅';
      setTimeout(() => { if (els.accSaveBtn) els.accSaveBtn.textContent = '💾'; }, 1200);
    });
    els.accLoginBtn?.addEventListener('click', () => {
      performKavAutoLogin({
        username: els.accUser?.value,
        password: els.accPass?.value,
        forceNavigate: true
      });
    });
    els.accSwitchBtn?.addEventListener('click', () => {
      performKavLogoutAndSwitch({
        username: els.accUser?.value,
        password: els.accPass?.value
      });
    });
    els.accSavedList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-acc-action]');
      if (!btn) return;
      const action = btn.dataset.accAction;
      const targetUser = btn.dataset.accUser || '';
      const found = (state.savedKavAccounts || []).find((a) => a && a.user === targetUser);
      if (action === 'del') {
        removeAccountFromSavedList(targetUser);
      } else if (action === 'switch' && found) {
        if (els.accUser) els.accUser.value = found.user;
        if (els.accPass) els.accPass.value = found.pass;
        performKavLogoutAndSwitch({ username: found.user, password: found.pass });
      }
    });

    // Wire Firestore 1-Key-1-Device License Gate & Settings Card
    els.gateCopyDev?.addEventListener('click', async () => {
      const dev = licenseState.deviceId || els.gateDeviceId?.textContent || '';
      try { await navigator.clipboard.writeText(dev); } catch (_) {}
      els.gateCopyDev.textContent = '✅ Đã copy';
      setTimeout(() => { if (els.gateCopyDev) els.gateCopyDev.textContent = '📋 Copy'; }, 1300);
    });
    els.gateBuyBtn?.addEventListener('click', () => openBuyKeyPage());
    els.licBuyMoreBtn?.addEventListener('click', () => openBuyKeyPage());

    const handleGateActivate = async () => {
      const rawKey = (els.gateKeyInput?.value || '').trim();
      if (!rawKey) {
        if (els.gateStatus) {
          els.gateStatus.className = 'kav-ai-status err';
          els.gateStatus.textContent = '❌ Vui lòng nhập mã Key (KAVP-XXXX-XXXX-XXXX) mua tại DkTEST!';
        }
        return;
      }
      if (els.gateActivateBtn) {
        els.gateActivateBtn.disabled = true;
        els.gateActivateBtn.textContent = '⏳ Đang xác thực Firestore DkTEST...';
      }
      if (els.gateStatus) {
        els.gateStatus.className = 'kav-ai-status';
        els.gateStatus.textContent = '⏳ Đang kết nối máy chủ Firestore DkTEST để khóa Key cho thiết bị này...';
      }
      const res = await activateLicenseFromUi(rawKey);
      if (els.gateActivateBtn) {
        els.gateActivateBtn.disabled = false;
        els.gateActivateBtn.textContent = '🔓 Kích hoạt Key (Firestore DkTEST)';
      }
      if (res && res.ok) {
        if (els.gateKeyInput) els.gateKeyInput.value = '';
        if (els.gateStatus) {
          els.gateStatus.className = 'kav-ai-status ok';
          els.gateStatus.textContent = `✅ Đã kích hoạt thành công (${res.maskedKey})!`;
        }
      } else if (els.gateStatus) {
        els.gateStatus.className = 'kav-ai-status err';
        els.gateStatus.textContent = res?.reason || '❌ Kích hoạt thất bại!';
      }
    };
    els.gateActivateBtn?.addEventListener('click', handleGateActivate);
    els.gateKeyInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleGateActivate();
    });

    els.licReverifyBtn?.addEventListener('click', async () => {
      if (els.licReverifyBtn) els.licReverifyBtn.textContent = '⏳ Đang kiểm tra...';
      await refreshLicenseStatus({ forceOnline: true });
      if (els.licReverifyBtn) els.licReverifyBtn.textContent = '🔄 Kiểm tra Firestore';
    });

    els.licLogoutBtn?.addEventListener('click', async () => {
      if (window.KAVLicenseGuard?.clearSavedLicense) {
        await window.KAVLicenseGuard.clearSavedLicense();
      }
      await refreshLicenseStatus({ forceOnline: false });
    });

    els.req100.addEventListener('change', () => {
      state.require100Percent = els.req100.checked;
      saveState();
    });

    els.keepAwake.addEventListener('change', () => {
      state.keepAwake = els.keepAwake.checked;
      saveState();
      syncWakeLockAndKeepAlive();
    });

    enablePointerAndTouchDragging(els.root, els.dragHandle);
    enableCornerResizing(els.root, els.resizeHandle);
    syncOverlayInputsFromState();
    syncSizeControlsHighlight();
    renderWorkerBanner();
    renderSavedAccountsList();
    renderLicenseGateState();
    renderOverlayStatus();
  }

  function enableCornerResizing(panel, grip) {
    if (!panel || !grip) return;
    let resizing = false;
    let startX = 0;
    let startW = 405;

    grip.addEventListener('pointerdown', (e) => {
      resizing = true;
      startX = e.clientX;
      startW = Math.max(320, Number(state.panelWidth) || panel.offsetWidth || 405);
      try { grip.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
      e.stopPropagation();
    });

    grip.addEventListener('pointermove', (e) => {
      if (!resizing) return;
      const z = Math.max(0.5, Number(currentOverlayZoom) || 1);
      // If anchored right (default), dragging left expands; if anchored left, dragging right expands
      const isRightAnchored = !panel.style.left || panel.style.left === 'auto';
      const dx = (e.clientX - startX) / z;
      const nextW = Math.max(320, Math.min(760, Math.round(startW + (isRightAnchored ? -dx : dx))));
      state.panelWidth = nextW;
      state.expanded = nextW >= 600;
      applyDesktopModeAndResponsiveScale();
      syncSizeControlsHighlight();
    });

    const stopResize = () => {
      if (!resizing) return;
      resizing = false;
      saveState();
    };
    grip.addEventListener('pointerup', stopResize);
    grip.addEventListener('pointercancel', stopResize);
  }

  function syncSizeControlsHighlight() {
    const sc = Math.max(0.75, Math.min(1.45, Number(state.uiScale) || 1.0));
    const pw = Math.max(320, Math.min(760, Number(state.panelWidth) || 405));
    if (els.sizeLbl) els.sizeLbl.textContent = `${Math.round(sc * 100)}% • ${pw}px`;
    if (els.widthSlider && document.activeElement !== els.widthSlider) {
      els.widthSlider.value = String(pw);
    }
    if (els.sizePills) {
      els.sizePills.querySelectorAll('.kav-preset-btn').forEach((b) => {
        b.classList.toggle('active', Math.abs(Number(b.dataset.scale) - sc) < 0.03);
      });
    }
  }

  function renderWorkerBanner() {
    if (!els.workerBanner) return;
    if (activeWorkerTask) {
      els.workerBanner.classList.add('active');
      if (els.workerBannerTxt) {
        const icon = activeWorkerTask.role === 'video' ? '🎬' : '🧮';
        els.workerBannerTxt.textContent = `⚡ Luồng #${activeWorkerTask.slot} (${icon}): ${activeWorkerTask.title || activeWorkerTask.slug}`;
      }
    } else {
      els.workerBanner.classList.remove('active');
    }
  }

  function renderParallelPaneIfVisible() {
    if (!els.parWorkersList) return;
    const s = cachedParallelSnapshot;
    const workers = Array.isArray(s?.workers) ? s.workers : [];
    const activeCount = workers.filter((w) => w && w.status !== 'finished').length;
    if (els.tabParallelBtn) {
      els.tabParallelBtn.textContent = s?.active && activeCount > 0 ? `⚡ Luồng(${activeCount})` : '⚡ Luồng';
    }
    if (els.parBadge) {
      els.parBadge.textContent = s?.active ? `Đang chạy ${activeCount} luồng` : 'Chưa chạy';
      els.parBadge.className = `kav-badge-pill ${s?.active ? 'ok' : 'ai'}`;
    }
    if (els.parProgress) {
      els.parProgress.textContent = s ? `${s.completedCount || 0}/${s.totalInitial || 0} xong` : '0/0 xong';
    }
    if (state.activeTab !== 'parallel') return;
    if (workers.length === 0) {
      els.parWorkersList.innerHTML = `<div style="text-align:center; color:#64748b; font-size:10.5px; padding:8px;">Chưa có luồng song song nào đang chạy. Chọn số tab rồi bấm <b>🚀 Bắt đầu Song Song</b>.</div>`;
      return;
    }
    els.parWorkersList.innerHTML = workers
      .map((w) => {
        const icon = w.role === 'video' ? '🎬' : '🧮';
        const foc = w.isFocused ? ' 👁' : '';
        return (
          `<div class="kav-worker-row${w.isFocused ? ' focused' : ''}">` +
          `<div style="min-width:0; flex:1;">` +
          `<div style="font-weight:800; color:#f8fafc; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">#${w.slot} ${icon}${foc} ${escapeHtmlSafe(w.title || w.slug)}</div>` +
          `<div style="font-size:9.5px; color:#94a3b8;">${escapeHtmlSafe(w.status || '')} • ${w.pct || 0}%</div>` +
          `</div>` +
          `<button type="button" class="kav-sub-btn accent" data-focus-tab="${w.tabId}" style="padding:2px 6px; font-size:9.5px;">Xem tab</button>` +
          `</div>`
        );
      })
      .join('');
  }

  function enablePointerAndTouchDragging(panel, handle) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    handle.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      dragging = true;
      const z = Math.max(0.5, Number(currentOverlayZoom) || 1);
      const rect = panel.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left / z;
      origTop = rect.top / z;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.left = `${origLeft}px`;
      panel.style.top = `${origTop}px`;
      try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const z = Math.max(0.5, Number(currentOverlayZoom) || 1);
      const maxX = Math.max(4, window.innerWidth / z - panel.offsetWidth - 4);
      const maxY = Math.max(4, window.innerHeight / z - panel.offsetHeight - 4);
      const nx = Math.max(4, Math.min(maxX, origLeft + (e.clientX - startX) / z));
      const ny = Math.max(4, Math.min(maxY, origTop + (e.clientY - startY) / z));
      panel.style.left = `${nx}px`;
      panel.style.top = `${ny}px`;
    });

    const stopDrag = () => { dragging = false; };
    handle.addEventListener('pointerup', stopDrag);
    handle.addEventListener('pointercancel', stopDrag);
  }

  function syncPresetButtonsHighlight() {
    if (!els.presetsRow) return;
    const mn = parseNonNegSec(state.minThinkSec, 5);
    const mx = parseNonNegSec(state.maxThinkSec, 15);
    els.presetsRow.querySelectorAll('.kav-preset-btn').forEach((b) => {
      const bMin = Number(b.dataset.min);
      const bMax = Number(b.dataset.max);
      b.classList.toggle('active', bMin === mn && bMax === mx);
    });
  }

  function renderSavedAccountsList() {
    if (!els.accSavedList) return;
    const list = Array.isArray(state.savedKavAccounts) ? state.savedKavAccounts : [];
    if (list.length === 0) {
      els.accSavedList.innerHTML = '';
      return;
    }
    els.accSavedList.innerHTML = list
      .map(
        (acc) =>
          `<div class="kav-acc-chip">` +
          `<span class="kav-acc-chip-name" title="${escapeHtmlSafe(acc.user)}">👤 ${escapeHtmlSafe(acc.user)}</span>` +
          `<button type="button" class="kav-sub-btn accent" data-acc-action="switch" data-acc-user="${escapeHtmlSafe(acc.user)}" style="padding:2px 6px; font-size:10px;">🔄 Đổi</button>` +
          `<button type="button" class="kav-sub-btn" data-acc-action="del" data-acc-user="${escapeHtmlSafe(acc.user)}" style="padding:2px 5px; font-size:10px;" title="Xóa">🗑️</button>` +
          `</div>`
      )
      .join('');
  }

  function renderLicenseGateState() {
    if (!els.root) return;
    const hasGuard = Boolean(window.KAVLicenseGuard);
    const unlocked = isLicenseUnlocked();

    if (els.gateDeviceId) {
      els.gateDeviceId.textContent = licenseState.deviceId || 'Đang tạo...';
    }
    if (els.gateStatus && licenseState.reason && !unlocked) {
      els.gateStatus.className = 'kav-ai-status err';
      els.gateStatus.textContent = licenseState.reason;
    }
    if (els.licenseGate) {
      els.licenseGate.style.display = hasGuard && !unlocked ? 'flex' : 'none';
    }
    if (els.tabsBar) {
      els.tabsBar.style.display = hasGuard && !unlocked ? 'none' : '';
    }
    if (els.bodyWrap) {
      els.bodyWrap.style.display = hasGuard && !unlocked ? 'none' : '';
    }
    if (els.licInfoCard) {
      els.licInfoCard.style.display = hasGuard ? 'flex' : 'none';
    }
    if (els.licDevTxt) els.licDevTxt.textContent = licenseState.deviceId || '---';
    if (els.licKeyTxt) {
      els.licKeyTxt.textContent = unlocked
        ? `✅ ${licenseState.maskedKey || 'Đã kích hoạt'}`
        : '🔒 Chưa kích hoạt';
    }
    if (els.licPill) {
      const modeShort = licenseState.keyMode === 'static_device' ? 'Tĩnh 0-Read' : '1-Read';
      els.licPill.textContent = unlocked ? `VIP • ${modeShort}` : 'Chưa kích hoạt';
      els.licPill.className = `kav-badge-pill ${unlocked ? 'ok' : 'warn'}`;
    }
  }

  function syncOverlayInputsFromState() {
    if (!els.root) return;
    if (els.scopeSelect) els.scopeSelect.value = state.playlistScope || 'single_current';
    if (els.modeSelect) els.modeSelect.value = state.mode || 'solve_100_mastery';
    if (els.minSec) els.minSec.value = String(parseNonNegSec(state.minThinkSec, 5));
    if (els.maxSec) els.maxSec.value = String(parseNonNegSec(state.maxThinkSec, 15));
    syncPresetButtonsHighlight();
    syncSizeControlsHighlight();
    applyDesktopModeAndResponsiveScale();
    if (els.req100) els.req100.checked = state.require100Percent !== false;
    if (els.accUser && document.activeElement !== els.accUser) {
      els.accUser.value = state.kavAccountUser || '';
    }
    if (els.accPass && document.activeElement !== els.accPass) {
      els.accPass.value = state.kavAccountPass || '';
    }
    if (els.autoLoginChk) els.autoLoginChk.checked = Boolean(state.autoLoginEnabled);
    if (els.accBadge) {
      els.accBadge.textContent = state.kavAccountUser
        ? `${state.autoLoginEnabled ? '⚡ Auto' : 'Đã lưu'}: ${state.kavAccountUser.slice(0, 14)}`
        : 'Mở nhập ▾';
    }
    if (els.neverHints) els.neverHints.checked = state.neverUseHints !== false;
    if (els.autoHint5) els.autoHint5.checked = state.autoHintSkipAfter5Fails === true;
    if (els.maxWrong5 && document.activeElement !== els.maxWrong5) {
      els.maxWrong5.value = String(Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5)));
    }
    if (els.autoLearn5) els.autoLearn5.checked = state.autoLearnFromHintAfter5Fails !== false;
    if (els.skipMastered) els.skipMastered.checked = state.skipMasteredItems !== false;
    if (els.desktopSb) els.desktopSb.checked = state.forceDesktopMode !== false;
    if (els.keepAwake) els.keepAwake.checked = state.keepAwake !== false;
    if (els.videoSpeed) els.videoSpeed.value = String(state.videoSpeed || 2);
    if (els.geminiKey && document.activeElement !== els.geminiKey) {
      els.geminiKey.value = state.geminiApiKey || '';
    }
    if (els.geminiModel) {
      const mVal = state.geminiModel || 'gemini-3.5-flash-lite';
      const opts = Array.from(els.geminiModel.options || []);
      if (opts.length === 0 || opts.some((o) => o.value === mVal)) {
        els.geminiModel.value = mVal;
      }
    }
    if (els.geminiCustomModel && document.activeElement !== els.geminiCustomModel) {
      els.geminiCustomModel.value = state.geminiCustomModel || '';
    }
    if (els.geminiCustomWrap) {
      els.geminiCustomWrap.style.display = state.geminiModel === '__custom__' ? 'flex' : 'none';
    }
    if (els.geminiMode) els.geminiMode.value = state.geminiMode || 'fallback';
    if (els.geminiThinking) els.geminiThinking.value = state.geminiThinkingLevel || 'low';
    els.root.classList.toggle('kav-minimized', Boolean(state.minimized));
    els.minBtn.textContent = state.minimized ? '+' : '−';
  }

  function renderOverlayStatus() {
    if (!els.root) return;
    const running = Boolean(state.isRunning);
    const clockStr = formatDuration(getTotalElapsedMs());
    const sum = computeCourseSummary();
    const curSlug = getCurrentExerciseSlug();
    const curProg = curSlug ? getItemProgress(curSlug) : null;

    els.dot.classList.toggle('kav-active', running);
    if (els.hdrPct) els.hdrPct.textContent = `KAV ${sum.displayPct}%`;
    if (els.curItemLbl) {
      const accShort = activeAccount.label ? ` • 👤 ${activeAccount.label}` : '';
      els.curItemLbl.textContent = isTimeFarmMode()
        ? `⏱️ Cày TG (Nguyên hàm gốc)${accShort}`
        : `⏱ Đã treo học${accShort}`;
    }
    els.elapsed.textContent = clockStr;
    els.miniSummary.textContent = `${clockStr} • ${running ? miniSummaryText : 'Tạm dừng'}`;
    els.statusMsg.textContent = currentStatus;
    els.progressBar.style.width = `${thinkProgressPct}%`;
    els.mathPreview.textContent = currentMathPreview;

    if (els.pillNoHint) {
      const noHint = state.neverUseHints !== false;
      const maxF = Math.max(2, Math.min(10, Number(state.maxWrongBeforeHintSkip) || 5));
      els.pillNoHint.textContent = noHint
        ? state.autoHintSkipAfter5Fails === true
          ? `🛡️ 0 Gợi ý (${maxF}→Note)`
          : '🛡️ 100% 0 Gợi ý'
        : '⚠️ Cho phép Gợi ý';
      els.pillNoHint.className = `kav-badge-pill ${noHint ? 'ok' : 'warn'}`;
    }
    if (els.tabNotesBtn) {
      const todoNotes = failedNotesList.filter((n) => n.status !== 'reviewed').length;
      els.tabNotesBtn.textContent = todoNotes > 0 ? `📝 Note(${todoNotes})` : '📝 Note';
    }
    if (els.pillKavItem) {
      if (curProg && curSlug) {
        const p = curProg.completed ? 100 : curProg.pct || 0;
        els.pillKavItem.textContent = `📌 Mục này: ${p}%`;
        els.pillKavItem.className = `kav-badge-pill ${p >= 100 ? 'ok' : ''}`;
      } else {
        els.pillKavItem.textContent = `📊 ${sum.doneItems}/${sum.totalItems} mục`;
        els.pillKavItem.className = 'kav-badge-pill';
      }
    }
    if (els.pillAi) {
      const hasKey = Boolean(String(state.geminiApiKey || '').trim()) && state.geminiMode !== 'off';
      els.pillAi.textContent = hasKey ? `🤖 ${getEffectiveGeminiModel()}` : '🤖 AI: Cục bộ 100%';
      els.pillAi.className = `kav-badge-pill ${hasKey ? 'ai' : ''}`;
    }

    els.statSolved.textContent = String(state.stats?.solved || 0);
    if (els.statArticles) els.statArticles.textContent = String(state.stats?.articlesRead || 0);
    els.statVideos.textContent = String(state.stats?.videosWatched || 0);
    els.statLoops.textContent = String(state.stats?.loops || 0);

    els.miniPlayBtn.textContent = running ? '⏸' : '▶';
    els.miniPlayBtn.classList.toggle('running', running);

    els.nightBtn.classList.toggle('kav-night-active', Boolean(state.nightMode));
    if (els.veil) {
      els.veil.classList.toggle('kav-veil-on', Boolean(state.nightMode));
    }

    if (running) {
      els.runBtn.textContent = '⏸ Tạm dừng';
      els.runBtn.classList.add('kav-stop');
    } else {
      els.runBtn.textContent = '▶ Bắt đầu chạy';
      els.runBtn.classList.remove('kav-stop');
    }
    renderClassVideoListIfVisible(false);
    renderStatsPaneIfVisible(false);
    renderNotesPaneIfVisible(false);
  }

  // =========================================================================
  // 10. Bootstrap, Exhaustive Scan on Startup & Periodic Study Time Auto-Save
  // =========================================================================
  let lastObservedPath = location.pathname;
  let lastStudySaveMs = Date.now();

  async function init() {
    await loadState();
    while (!document.body) await sleep(80);

    buildOverlay();
    applyDesktopModeAndResponsiveScale();
    syncWakeLockAndKeepAlive();
    kavPushLog('DOM', 'Khởi động KAV Pro v7.5 — Toán 12 100% (0 Gợi ý), Tự Chia Màn Hình Đa Luồng, Tùy chỉnh Size Popup & Key Tĩnh 0-Read');

    // Verify saved license LOCALLY (ZERO Firestore read spam on page load! Online check only runs once at KAVP activation!)
    if (window.KAVLicenseGuard) {
      await refreshLicenseStatus({ forceOnline: false });
      if (!isLicenseUnlocked()) {
        state.isRunning = false;
        state.sessionStartedAt = null;
        saveState();
        setStatus('🔒 Chưa kích hoạt Key cho thiết bị này! Nhập Key Tĩnh (KAVS) hoặc Key (KAVP) mua 15.000đ tại DkTEST.', 'Cần Key');
      }
    }

    // Check if this tab was spawned as a Multi-Tab Parallel Worker by background.js
    if (isLicenseUnlocked()) {
      await registerAsParallelWorker();
      if (activeWorkerTask?.isSplitWindow) {
        applyDesktopModeAndResponsiveScale();
      }
    }

    // Immediately detect active KAV account BEFORE first cycle so Account B NEVER inherits Account A's progress!
    try {
      const accRes = await callPageBridge('get_account_identity', {}, 1500);
      if (accRes && accRes.account && accRes.account.key) {
        syncActiveAccount(accRes.account, { triggerScanOnSwitch: false });
      }
    } catch (_) {}

    // Proactively open sidebar + run Exhaustive Full-Course Scan immediately on ANY KAV page!
    setTimeout(async () => {
      try {
        if (state.alwaysOpenSidebar !== false) {
          await callPageBridge('ensure_sidebar', {}, 3500);
        }
        await triggerExhaustiveScan(false);
      } catch (_) {}
    }, 1000);

    // If unlocked & user initiated logout->switch or auto-login on /login, fill right away!
    if (isLicenseUnlocked() && /\/login\b/i.test(location.pathname) && (state.pendingAutoLogin || state.autoLoginEnabled)) {
      if (state.kavAccountUser && state.kavAccountPass) {
        setTimeout(() => {
          if (isLicenseUnlocked() && loginPageAttemptCount === 0) {
            performKavAutoLogin({ forceNavigate: false });
          }
        }, 900);
      }
    }

    if (state.isRunning && isLicenseUnlocked()) {
      if (!state.sessionStartedAt) {
        state.sessionStartedAt = Date.now();
        saveState();
      }
      setStatus(
        activeWorkerTask
          ? `⚡ Luồng Song Song #${activeWorkerTask.slot} đang chạy: ${activeWorkerTask.title || activeWorkerTask.slug}`
          : isTimeFarmMode()
            ? '⏱️ KAV Pro v7.5 sẵn sàng — Auto Cày Thời Gian (Lặp Nguyên hàm gốc • 0 Gợi ý)!'
            : `🚀 KAV Pro v7.5 sẵn sàng (Toán 12 100% • ${parseNonNegSec(state.minThinkSec, 5)}–${parseNonNegSec(state.maxThinkSec, 15)}s • Chia màn hình đa luồng & Key 0-Read)!`,
        activeWorkerTask ? `Luồng #${activeWorkerTask.slot}` : 'Đang quét...'
      );
      setTimeout(() => {
        if (state.isRunning && isLicenseUnlocked() && !isBusy) runSingleCycle();
      }, 600);
    } else if (isLicenseUnlocked()) {
      setStatus('⏸ Đang tạm dừng. Bấm ▶ để bắt đầu.', 'Tạm dừng');
    }

    let parallelPollTick = 0;
    setInterval(() => {
      if (!document.getElementById('kav-auto-overlay') && document.body) {
        buildOverlay();
      }
      // Keep parallel worker heartbeat alive + refresh Parallel tab UI every 3s when open
      if (activeWorkerTask && state.isRunning && isLicenseUnlocked()) {
        sendWorkerHeartbeat({ status: miniSummaryText || currentStatus });
      }
      parallelPollTick++;
      if (state.activeTab === 'parallel' && parallelPollTick % 3 === 0) {
        refreshParallelStatus().catch(() => {});
      }
      // Detect SPA route transitions & auto-refresh sidebar % + account identity
      if (location.pathname !== lastObservedPath) {
        lastObservedPath = location.pathname;
        loginPageAttemptCount = 0;
        callPageBridge('read_sidebar_progress', {}, 2500)
          .then((sb) => {
            if (sb?.account) {
              syncActiveAccount(sb.account, { triggerScanOnSwitch: true });
            }
            if (sb?.progressBySlug || sb?.courseMastery) {
              mergeProgressMap(sb.progressBySlug, sb.courseMastery);
            }
          })
          .catch(() => {});
      }
      // Auto-save study time into persistent daily analytics every 15s while running
      const now = Date.now();
      if (state.isRunning && isLicenseUnlocked() && now - lastStudySaveMs >= 15000) {
        const deltaSec = Math.round((now - lastStudySaveMs) / 1000);
        lastStudySaveMs = now;
        const dKey = todayDateKey();
        if (!analyticsData.daily) analyticsData.daily = {};
        if (!analyticsData.daily[dKey]) {
          analyticsData.daily[dKey] = { solved: 0, firstTry: 0, gemini: 0, videos: 0, articles: 0, studySec: 0 };
        }
        analyticsData.daily[dKey].studySec = (analyticsData.daily[dKey].studySec || 0) + deltaSec;
        analyticsData.totalStudySec = (analyticsData.totalStudySec || 0) + deltaSec;
        persistProgressAndAnalytics();
      } else if (!state.isRunning) {
        lastStudySaveMs = now;
      }

      renderOverlayStatus();
      if (state.isRunning && isLicenseUnlocked() && !isBusy && Date.now() - lastTickTs >= 950) {
        lastTickTs = Date.now();
        runSingleCycle();
      }
    }, 950);
  }

  init();
})();

})();
