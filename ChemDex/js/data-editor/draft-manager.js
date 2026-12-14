/**
 * ChemDex Data Editor - Local Draft Auto-Saver & Recovery
 * Fulfills Section AR of ChemDex CMS Specification
 * Stores uncommitted working drafts in localStorage keyed by element symbol
 */
import { state } from "./state.js";
import { showToast } from "./utils.js";

const DRAFT_PREFIX = "chemdex_draft_";

export class DraftManager {
  constructor() {
    this.owned = new Map();
    this.warned = new Set();
    this.initAutoSaver();
  }

  initAutoSaver() {
    // Listen to dataUpdate state changes and persist draft locally
    state.subscribe("dataUpdate", ({ symbol, data }) => {
      if (!symbol || !data) return;
      if (state.isDirty(symbol)) {
        this.saveDraft(symbol, data);
      }
    });

    // Clear draft when element changes are committed or discarded
    state.subscribe("dirty", ({ symbol, isDirty }) => {
      if (symbol && isDirty === false && this.owned.has(symbol)) this.clearDraft(symbol);
    });
  }

  warn(symbol, message) {
    if (this.warned.has(symbol)) return;
    this.warned.add(symbol);
    showToast(message + " Hãy xuất bản đang sửa để giữ dữ liệu.", "warning", 10000);
  }

  saveDraft(symbol, data) {
    const sym = symbol.toUpperCase();
    const key = DRAFT_PREFIX + sym;
    try {
      const previous = localStorage.getItem(key);
      if (previous && previous !== this.owned.get(sym)) {
        this.warn(sym, "Có bản nháp khác của " + sym + ". Chưa ghi đè.");
        return false;
      }
      const payload = JSON.stringify({ symbol: sym, timestamp: Date.now(), data });
      localStorage.setItem(key, payload);
      this.owned.set(sym, payload);
      if (this.warned.delete(sym)) showToast("Đã lưu lại bản nháp " + sym, "success");
      return true;
    } catch {
      this.warn(sym, "Không lưu được bản nháp " + sym + " trên máy.");
      return false;
    }
  }

  getDraft(symbol) {
    try {
      const raw = localStorage.getItem(`${DRAFT_PREFIX}${symbol.toUpperCase()}`);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.warn("Failed to parse local draft", e);
      return null;
    }
  }

  clearDraft(symbol, expected = this.owned.get(symbol.toUpperCase())) {
    const sym = symbol.toUpperCase();
    try {
      if (expected && localStorage.getItem(DRAFT_PREFIX + sym) === expected) {
        localStorage.removeItem(DRAFT_PREFIX + sym);
        this.owned.delete(sym);
        this.warned.delete(sym);
        return true;
      }
    } catch {
      this.warn(sym, "Không thể xóa bản nháp " + sym + ".");
    }
    return false;
  }

  hasDraft(symbol) {
    return !!this.getDraft(symbol);
  }

  /**
   * Check and render a recovery banner if a previous local draft exists
   */
  checkAndRenderRecoveryBanner(symbol, containerEl, onRestore, onDiscard) {
    const draft = this.getDraft(symbol);
    if (!draft || !draft.data) return;

    // Check if draft has difference with current working copy
    const working = state.getWorkingCopy(symbol);
    if (JSON.stringify(working) === JSON.stringify(draft.data)) {
      return; // Already matched
    }

    // Create banner
    const existingBanner = containerEl.querySelector(".draft-recovery-banner");
    if (existingBanner) existingBanner.remove();

    const banner = document.createElement("div");
    banner.className = "draft-recovery-banner p-3.5 mb-6 rounded-2xl bg-amber-950/60 border border-amber-500/30 flex items-center justify-between flex-wrap gap-3 text-xs text-amber-200 shadow-lg animate-fade-in";
    
    const dateStr = new Date(draft.timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

    banner.innerHTML = `
      <div class="flex items-center gap-3">
        <div class="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
          <i class="fa-solid fa-clock-rotate-left text-sm"></i>
        </div>
        <div>
          <div class="font-bold text-amber-100 flex items-center gap-2">
            <span>Phát hiện bản nháp chưa lưu từ trước (${dateStr})</span>
            <span class="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded-full border border-amber-500/30 font-mono">Bản nháp máy này</span>
          </div>
          <p class="text-[11px] text-amber-300/80 mt-0.5">
            Trình duyệt đã tự động lưu lại các chỉnh sửa của bạn trước khi đóng trang. Bạn muốn khôi phục không?
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" id="draft-discard-btn" class="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-amber-300 text-xs font-semibold transition-colors">
          Bỏ bản nháp
        </button>
        <button type="button" id="draft-restore-btn" class="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-md shadow-amber-500/20 transition-colors flex items-center gap-1.5">
          <i class="fa-solid fa-arrow-rotate-left text-xs"></i> Khôi phục bản nháp
        </button>
      </div>
    `;

    containerEl.insertBefore(banner, containerEl.firstChild);

    banner.querySelector("#draft-restore-btn").onclick = () => {
      if (JSON.stringify(this.getDraft(symbol)) !== JSON.stringify(draft)) {
        this.warn(symbol, "Bản nháp đã thay đổi. Hãy mở lại nguyên tố.");
        return;
      }
      this.owned.set(symbol.toUpperCase(), JSON.stringify(draft));
      state.setWorkingCopyDirect(symbol, draft.data);
      banner.remove();
      showToast(`Đã khôi phục bản nháp của ${symbol}`, "success");
      if (typeof onRestore === "function") onRestore();
    };

    banner.querySelector("#draft-discard-btn").onclick = () => {
      if (!this.clearDraft(symbol, JSON.stringify(draft))) {
        this.warn(symbol, "Chưa xóa vì bản nháp đã thay đổi.");
        return;
      }
      banner.remove();
      showToast(`Đã xóa bản nháp của ${symbol}`, "info");
      if (typeof onDiscard === "function") onDiscard();
    };
  }
}

export const draftManager = new DraftManager();
