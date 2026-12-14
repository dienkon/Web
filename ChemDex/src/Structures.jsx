import { useLayoutEffect } from "react";
import Workspace from "./Workspace";
import report from "../shared/structure-generation-report.json";
const SHOWCASE_PRESETS = [
  { id: "cid-962", label: "H₂O · Nước" },
  { id: "cid-241", label: "C₆H₆ · Benzen" },
  { id: "chem-cuso4", label: "CuSO₄ · Đồng(II) sunfat" },
  { formula: "CuSO4·5H2O", label: "CuSO₄·5H₂O · Chất ngậm nước" },
  { id: "chem-k2cr2o7", label: "K₂Cr₂O₇ · Kali đicromat" },
  { id: "crystal-nacl", label: "NaCl · Tinh thể Halite" },
  { id: "cid-2519", label: "C₈H₁₀N₄O₂ · Caffeine" },
  { id: "chem-methyl-orange", label: "Metyl da cam · Azo 3D" },
];

export default function Structures() {
  const params = new URLSearchParams(location.search);
  const embedded = params.get("embed") === "1";
  useLayoutEffect(() => {
    const url = "/platform/structures.js";
    import(/* @vite-ignore */ url).then(({ mountStructures }) =>
      mountStructures(),
    );
  }, []);
  return (
    <Workspace title="Cấu trúc 3D">
      {!embedded && (
        <>
          <section className="hero structure-hero">
            <div>
              <div className="eyebrow">
                PHÒNG QUAN SÁT CẤU TRÚC & LIÊN KẾT 3D
              </div>
              <h1>Khám phá cấu trúc hóa học trong không gian 3D.</h1>
              <p>
                Khám phá phân tử, thành phần ion và mạng tinh thể; nguồn tọa độ
                và mức mô phỏng được ghi theo từng chất.
              </p>
              <div
                className="showcase-strip"
                aria-label="Cấu trúc 3D tiêu biểu"
              >
                <span className="showcase-label">Khám phá nhanh:</span>
                {SHOWCASE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    className="chip showcase-chip"
                    type="button"
                    data-showcase-id={p.id ?? ""}
                    data-showcase-formula={p.formula ?? ""}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="hero-stat structure-hero-stat">
              <strong>
                {report.curated + report.additional + report.solutes.length}
              </strong>
              <span>MÔ HÌNH CẤU TRÚC 3D</span>
              <div className="hero-stat-sub">
                {report.curated} mô hình tuyển chọn
              </div>
            </div>
          </section>
          <div
            className="structure-mode-tabs"
            role="tablist"
            aria-label="Chế độ học cấu trúc 3D"
          >
            <button
              type="button"
              className="mode-tab is-active"
              role="tab"
              aria-selected="true"
              data-struct-tab="library"
            >
              🧬 Thư viện 3D (
              {report.curated + report.additional + report.solutes.length})
            </button>
            <button
              type="button"
              className="mode-tab"
              role="tab"
              aria-selected="false"
              data-struct-tab="builder"
            >
              🧩 Tự lắp ghép phân tử 3D{" "}
              <span className="mode-tab-pill">Mới</span>
            </button>
            <button
              type="button"
              className="mode-tab"
              role="tab"
              aria-selected="false"
              data-struct-tab="orbitals"
            >
              ⚛️ Orbital &amp; Phân lớp 3D
            </button>
          </div>
        </>
      )}
      <div id="struct-pane-library">
        <div className="toolbar panel structure-toolbar">
          <label className="search">
            <span className="sr-only">Tìm cấu trúc</span>
            <input
              id="search"
              type="search"
              placeholder="Tìm tên chất, công thức (VD: CuSO4, K2Cr2O7, C6H6) hoặc CID…"
              defaultValue={params.get("q") ?? ""}
            />
          </label>
          <label>
            <span className="sr-only">Loại cấu trúc</span>
            <select id="kind">
              <option value="">Tất cả loại cấu trúc</option>
              <option value="molecule">Phân tử cộng hóa trị</option>
              <option value="ion">Ion đa nguyên tử</option>
              <option value="crystal">Mạng tinh thể</option>
              <option value="components">Thành phần ion & Phức chất</option>
              <option value="composition">Thành phần minh họa</option>
              <option value="atom">Đơn nguyên tử</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Nhóm chất</span>
            <select id="family">
              <option value="">Vô cơ & Hữu cơ</option>
              <option value="organic">Hóa hữu cơ</option>
              <option value="inorganic">Hóa vô cơ</option>
            </select>
          </label>
          <label className="toolbar-check">
            <input type="checkbox" id="lab" /> Có trong Lab
          </label>
          <label className="toolbar-check">
            <input type="checkbox" id="favorites" /> ★ Yêu thích
          </label>
          <button className="button primary" id="remote" type="button">
            Tra PubChem ↗
          </button>
          <button className="button" id="generate" type="button">
            Tự tạo từ công thức
          </button>
        </div>
        <div className="results-meta">
          <span id="count" role="status"></span>
          <span>Xoay 3D, đo khoảng cách và góc trên cấu dạng đang xem</span>
        </div>
        <div className="catalog-layout">
          <section className="catalog-list">
            <div className="cards" id="cards"></div>
            <div id="remote-results"></div>
          </section>
          <section className="panel viewer-panel" id="selected">
            <div className="empty">
              Chọn một chất trong thư viện để khám phá cấu trúc.
            </div>
          </section>
        </div>
        <div id="comparison"></div>
      </div>
      <div id="struct-pane-builder" hidden></div>
      <div id="struct-pane-orbitals" hidden></div>
    </Workspace>
  );
}
