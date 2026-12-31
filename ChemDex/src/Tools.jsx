import { useLayoutEffect, useRef, useState } from "react";
import { tools } from "../platform/catalog.js";
import { normalize, read, write, toast } from "../platform/common.js";
import { balanceEquation } from "../shared/chemistry/formula.mjs";
import report from "../shared/structure-generation-report.json";
import reactions from "../shared/reaction-data-summary.json";
import {
  groups,
  toolGroup,
  priority,
  QUICK_KEYPAD_TOKENS,
  getToolVisual,
  BALANCE_PRESETS,
  CHAIN_PRESETS,
  GROUP_DOT,
} from "./toolData";
import Workspace from "./Workspace";
import BankDirectory from "./BankDirectory";

// Only SVG literals from toolData are rendered as markup.
function ToolIcon({ id }) {
  return (
    <span
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: getToolVisual({ id }).svg }}
    />
  );
}
function Side({ parts }) {
  return parts.map(({ coefficient, formula }, i) => (
    <span key={i}>
      {i > 0 && " + "}
      {coefficient !== 1 && <strong className="eq-coeff">{coefficient}</strong>}
      {formula
        .split(/(\d+)/)
        .map((s, j) => (j % 2 ? <sub key={j}>{s}</sub> : s))}
    </span>
  ));
}
function QuickTools() {
  const balance = useRef(null),
    chain = useRef(null);
  const [result, setResult] = useState(null);
  function solve(e) {
    e.preventDefault();
    try {
      const sides = balance.current.value.trim().split(/→|->|=|⇌/);
      if (sides.length !== 2) throw Error();
      setResult(
        balanceEquation(
          ...sides.map((side) =>
            side.split("+").map((v) => v.trim().replace(/^\d+\s*/, "")),
          ),
        ),
      );
    } catch {
      setResult(false);
    }
  }
  function insert(token) {
    const input = balance.current;
    input.setRangeText(token, input.selectionStart, input.selectionEnd, "end");
    input.focus();
  }
  return (
    <section className="quick-tools" aria-label="Công cụ nhanh">
      <form
        className="panel quick-tool quick-tool-balance"
        id="balance-form"
        onSubmit={solve}
      >
        <div className="quick-tool-head">
          <div>
            <span className="quick-tool-badge">ĐẠI SỐ TUYẾN TÍNH</span>
            <h2>Cân bằng phương trình hóa học</h2>
          </div>
          <div className="quick-tool-icon">
            <ToolIcon id="tinh-theo-phuong-trinh" />
          </div>
        </div>
        <input
          ref={balance}
          aria-label="Phương trình cần cân bằng"
          id="balance-input"
          defaultValue={BALANCE_PRESETS[0].eq}
          maxLength={300}
          required
        />
        <div className="quick-presets">
          Chèn nhanh{" "}
          {QUICK_KEYPAD_TOKENS.map((k) => (
            <button
              key={k.label}
              type="button"
              className="preset-chip"
              data-insert-token={k.insert}
              onClick={() => insert(k.insert)}
            >
              {k.label}
            </button>
          ))}
        </div>
        <div className="quick-presets">
          Mẫu thử{" "}
          {BALANCE_PRESETS.map((p) => (
            <button
              key={p.eq}
              className="preset-chip"
              data-balance-preset={p.eq}
              type="button"
              onClick={() => {
                balance.current.value = p.eq;
                balance.current.form.requestSubmit();
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="quick-tool-actions">
          <button className="button primary">Cân bằng ngay</button>
          <a href="/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/">
            Quét từ ảnh ↗
          </a>
        </div>
        <output id="balance-result" aria-live="polite">
          {result === false
            ? "Kiểm tra công thức và ngăn hai vế bằng → hoặc =."
            : result && (
                <span className="eq-balanced-rich">
                  <Side parts={result.reactants} /> →{" "}
                  <Side parts={result.products} />
                </span>
              )}
        </output>
      </form>
      <form
        className="panel quick-tool quick-tool-chain"
        id="chain-form"
        action="/tien-ich/phuong-trinh/chuoi-phan-ung/"
      >
        <div className="quick-tool-head">
          <div>
            <span className="quick-tool-badge">SUY LUẬN CHUYỂN HÓA</span>
            <h2>Giải chuỗi phản ứng thông minh</h2>
          </div>
          <div className="quick-tool-icon">
            <ToolIcon id="chuoi-phan-ung" />
          </div>
        </div>
        <input
          id="chain-input"
          name="q"
          aria-label="Chuỗi phản ứng"
          ref={chain}
          defaultValue={CHAIN_PRESETS[0].chain}
          maxLength={300}
          required
        />
        <div className="quick-presets">
          Chuỗi mẫu{" "}
          {CHAIN_PRESETS.map((p) => (
            <button
              key={p.chain}
              type="button"
              className="preset-chip"
              data-chain-preset={p.chain}
              onClick={() => (chain.current.value = p.chain)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="quick-tool-actions">
          <span>Tự động lập PTHH và điều kiện cho từng mũi tên</span>
          <button className="button primary chain-submit-btn">
            Giải ngay →
          </button>
        </div>
      </form>
    </section>
  );
}
const categories = [...groups, "Thực hành"];
const rank = (t) => (priority.includes(t.id) ? priority.indexOf(t.id) : 99);
export default function Tools() {
  const params = new URLSearchParams(location.search);
  const [query, setQuery] = useState((params.get("q") ?? "").slice(0, 100));
  const initial = params.get("category");
  const [category, setCategory] = useState(
    categories.includes(initial) || tools.some((t) => t.category === initial)
      ? initial
      : "",
  );
  const [only, setOnly] = useState(params.get("favorites") === "1");
  const [favorites, setFavorites] = useState(() =>
    [...new Set(read("favorite-tools", []))].filter((id) =>
      tools.some((t) => t.id === id),
    ),
  );
  function reset() {
    setQuery("");
    setCategory("");
    setOnly(false);
  }
  function pin(id) {
    const next = favorites.includes(id)
      ? favorites.filter((t) => t !== id)
      : [...favorites, id];
    setFavorites(next);
    if (!write("favorite-tools", next))
      toast("Không thể lưu yêu thích trên trình duyệt này.");
    if (only) document.getElementById("tool-favorites").focus();
  }
  useLayoutEffect(() => {
    const url = new URL(location.href);
    for (const [k, v] of Object.entries({
      q: query,
      category,
      favorites: only ? "1" : "",
    }))
      v ? url.searchParams.set(k, v) : url.searchParams.delete(k);
    history.replaceState(null, "", url);
    try {
      sessionStorage.setItem("cd-tools-search", url.search);
    } catch {}
    const remember = () => {
      try {
        sessionStorage.setItem("cd-tools-y:" + url.search, String(scrollY));
        sessionStorage.setItem("cd-tools-search", url.search);
      } catch {}
    };
    window.addEventListener("pagehide", remember);
    return () => window.removeEventListener("pagehide", remember);
  }, [query, only, category]);
  useLayoutEffect(() => {
    try {
      const y = Number(sessionStorage.getItem("cd-tools-y:" + location.search));
      if (y && (!document.referrer || document.referrer.startsWith(location.origin + "/tien-ich/"))) {
        requestAnimationFrame(() => window.scrollTo(0, y));
      }
    } catch {}
  }, []);
  const words = normalize(query).split(/\s+/);
  const filtered = tools
    .filter(
      (t) =>
        (!category || toolGroup(t) === category || t.category === category) &&
        (!only || favorites.includes(t.id)) &&
        words.every((w) =>
          normalize([t.title, t.description, ...t.keywords].join(" ")).includes(
            w,
          ),
        ),
    )
    .sort(
      (a, b) =>
        Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)) ||
        rank(a) - rank(b),
    );
  return (
    <Workspace title="Tiện ích học tập">
      <section className="tools-heading">
        <div className="tools-heading-main">
          <span className="eyebrow">
            KHÁM PHÁ · TÍNH TOÁN · MÔ PHỎNG 3D · THỰC HÀNH
          </span>
          <h1>Tổ Hợp Tiện Ích Học Tập Hóa Học</h1>
          <p>
            Hệ sinh thái {tools.length} công cụ chuyên sâu theo chương trình
            GDPT 2018: quét ảnh nhận diện PTHH bằng AI, giải bảo toàn electron,
            phân tích phổ IR/MS và mô phỏng 3D trực quan.
          </p>
        </div>
        <div className="tools-hero-stats">
          <div className="tools-stat-pill stat-sky">
            <strong>{tools.length}</strong>
            <span>CÔNG CỤ CHUYÊN SÂU</span>
          </div>
          <div className="tools-stat-pill stat-violet">
            <strong>
              {report.curated + report.additional + report.solutes.length}
            </strong>
            <span>CẤU TRÚC 3D</span>
          </div>
          <div className="tools-stat-pill stat-emerald">
            <strong>{reactions.reactionCount.toLocaleString("vi")}</strong>
            <span>PHẢN ỨNG HÓA HỌC</span>
          </div>
        </div>
      </section>

      <section
        className="panel ocr-spotlight"
        aria-label="Quét ảnh phương trình bằng AI"
      >
        <div className="ocr-spotlight-left">
          <span className="ocr-spotlight-badge-icon" aria-hidden="true">
            <ToolIcon id="nhan-dien-pthh-thong-minh" />
          </span>
          <div className="ocr-spotlight-body">
            <span className="quick-tool-badge">
              OCR + CHEMAI · CHỤP ẢNH GIẢI NHANH
            </span>
            <h2>Quét ảnh phương trình &amp; bài tập Hóa học thông minh</h2>
            <p className="muted">
              Chụp ảnh vở ghi hoặc tải đề bài lên: ChemAI tự nhận diện công thức
              vô cơ &amp; hữu cơ, cân bằng phương trình và chỉ rõ chất khử –
              chất oxi hóa.
            </p>
          </div>
        </div>
        <div className="ocr-spotlight-actions">
          <a
            className="button primary"
            href="/tien-ich/phuong-trinh/nhan-dien-pthh-thong-minh/"
          >
            Mở máy quét ảnh PTHH ↗
          </a>
          <a
            className="button chip-amber"
            href="/tien-ich/phuong-trinh/bao-toan-electron/"
          >
            ⚡ Bảo toàn e &amp; Quy đổi
          </a>
          <a className="button chip-teal" href="/tien-ich/hoa-ly/pho-ir-ms/">
            📈 Phổ IR &amp; MS (Hóa 11)
          </a>
          <button
            type="button"
            className="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("chemdex:open-guide", { detail: { tab: "all" } }),
              )
            }
          >
            📖 Hướng dẫn sử dụng
          </button>
        </div>
      </section>

      <BankDirectory />
      <QuickTools />
      <div className="tools-filter-bar">
        <div className="toolbar panel tools-toolbar">
          <label className="search">
            <span className="sr-only">Tìm tiện ích</span>
            <input
              id="tool-search"
              type="search"
              maxLength={100}
              placeholder="Tìm công cụ theo tên hoặc từ khóa…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="tool-categories" aria-label="Lọc nhóm tiện ích">
          <button
            className="button"
            data-tool-category=""
            aria-pressed={!category}
            onClick={() => setCategory("")}
          >
            Tất cả ({tools.length})
          </button>
          <label className="button favorite-filter">
            <input
              id="tool-favorites"
              type="checkbox"
              checked={only}
              onChange={(e) => setOnly(e.target.checked)}
            />{" "}
            ★ Đã ghim <span id="tool-favorite-count">({favorites.length})</span>
          </label>
          {categories.map((c) => (
            <button
              key={c}
              className="button"
              data-tool-category={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              <span className="cat-dot" style={{ background: GROUP_DOT[c] }} />
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="results-meta">
        <span id="tool-count" role="status">
          {filtered.length} / {tools.length} công cụ sẵn sàng
        </span>
        <button
          className="text-button"
          id="tool-reset"
          hidden={!query && !category && !only}
          onClick={reset}
        >
          Xóa bộ lọc
        </button>
      </div>
      <section
        className="tools-grid"
        id="tool-cards"
        aria-label="Danh sách tiện ích"
      >
        {filtered.map((t) => {
          const vis = getToolVisual(t),
            pinned = favorites.includes(t.id);
          return (
            <article
              key={t.id}
              className={"panel tool-card " + (pinned ? "is-pinned" : "")}
              data-tool-group={toolGroup(t)}
            >
              <div className="tool-card-side">
                <span
                  className="tool-mark tool-mark-svg"
                  style={{
                    background: vis.bg,
                    boxShadow: "0 8px 18px -6px " + vis.shadow,
                  }}
                >
                  <ToolIcon id={t.id} />
                </span>
              </div>
              <button
                className="tool-star icon-button"
                data-favorite-tool={t.id}
                aria-label={(pinned ? "Bỏ yêu thích " : "Yêu thích ") + t.title}
                aria-pressed={pinned}
                onClick={() => pin(t.id)}
              >
                {pinned ? "★" : "☆"}
              </button>
              <div className="tool-card-content">
                <a className="tool-main-link" href={t.href}>
                  <span className="tool-group-pill">{toolGroup(t)}</span>
                  <h2>{t.title}</h2>
                  <p>{t.description}</p>
                </a>
                <div className="tool-card-footer">
                  <a className="tool-open" href={t.href}>
                    Mở công cụ →
                  </a>
                  <button
                    type="button"
                    className="tool-guide-chip"
                    aria-label={"Hướng dẫn chi tiết " + t.title}
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent("chemdex:open-guide", {
                          detail: { route: t.href, tab: "current" },
                        }),
                      )
                    }
                  >
                    📖 Hướng dẫn
                  </button>
                </div>
              </div>
            </article>
          );
        })}
        {!filtered.length && (
          <div className="panel empty">
            <h2>Chưa có công cụ phù hợp</h2>
            <button className="button" id="tool-empty-reset" onClick={reset}>
              Xóa bộ lọc
            </button>
          </div>
        )}
      </section>
    </Workspace>
  );
}
