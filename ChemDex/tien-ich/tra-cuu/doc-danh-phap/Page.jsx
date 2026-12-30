import ToolBack from "../../../src/ToolBack";
import { useState, useMemo } from "react";
import "./engine.js";
import "../names.css";
import raw from "./names.json?raw";
import elements from "../../../shared/elements.json?raw";
import components from "../../../shared/ionic-components.generated.json";
import records from "../../../shared/structure-catalog.generated.json";
import groups from "../../../shared/molecular-isomers.json";
import libraryRoutes from "../../../shared/library-routes.generated.json";
import { composition } from "../../../src/composition.mjs";
import { dictionary, lookup, formatFormulaUnicode } from "./dictionary.mjs";

const engine = window.NomenclatureEngine;
const rows = dictionary(
  JSON.parse(raw),
  JSON.parse(elements),
  components.entries,
  groups,
  engine,
  records,
);

const FILTER_GROUPS = [
  { id: "", label: "Tất cả" },
  { id: "Đơn chất", label: "Đơn chất" },
  { id: "Oxide", label: "Oxide" },
  { id: "Acid", label: "Acid" },
  { id: "Base", label: "Base" },
  { id: "Muối", label: "Muối" },
  { id: "Ion", label: "Ion" },
  { id: "__multi__", label: "Đa số oxi hóa" },
  { id: "__common__", label: "Tên thường gặp" },
  { id: "Hữu cơ & đồng phân", label: "Hữu cơ & đồng phân" },
];

const uiText = (s) => s;

const QUICK_EXAMPLES = [
  "FeCl3",
  "Fe2O3",
  uiText("Thuốc tím"),
  "CuSO4·5H2O",
  "H2SO4",
  "NaOH",
  "C2H6O",
  "CO",
  "Co",
];

function capitalizeDisplay(text) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function findDossierHref(formula) {
  if (!formula) return null;
  const clean = formula.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!clean) return null;
  for (const slug of new Set(Object.values(libraryRoutes))) {
    if (slug.endsWith("-" + clean)) {
      return "/trung-tam/tai-lieu-so/" + encodeURIComponent(slug);
    }
  }
  return null;
}

export default function Page() {
  const [query, setQuery] = useState(
    new URLSearchParams(location.search).get("formula") || "",
  );
  const [activeGroup, setActiveGroup] = useState("");
  const [limit, setLimit] = useState(8);

  const matches = useMemo(() => lookup(rows, query), [query]);

  const results = useMemo(() => {
    return matches.filter((r) => {
      if (!activeGroup) return true;
      if (activeGroup === "__multi__") return r.multiOxidation;
      if (activeGroup === "__common__") return r.isCommonLife;
      return r.group === activeGroup;
    });
  }, [matches, activeGroup]);

  const calc = useMemo(() => composition(query), [query]);

  function handleSearchChange(nextQuery) {
    setQuery(nextQuery);
    setActiveGroup("");
    setLimit(8);
  }

  return (
    <main className="cd-names">
      <div className="cd-tool-head">
        <ToolBack />
        <div className="cd-tool-title-group">
          <h1 className="cd-tool-title">Đọc danh pháp hóa học</h1>
          <span className="cd-tool-subtitle">
            Tra cứu tên IUPAC, tên truyền thống, phân loại, ion, số oxi hóa và cách xác định số La Mã
          </span>
        </div>
        <a
          className="inorg-link"
          href="/tien-ich/tra-cuu/danh-phap-huu-co/"
          style={{ marginLeft: "auto" }}
        >
          Danh pháp hữu cơ →
        </a>
      </div>

      <p>
        Hỗ trợ tìm bằng công thức (<code>FeCl3</code>, <code>CuSO4·5H2O</code>), tiếng Việt có dấu hoặc không dấu
        (<code>{uiText("thuoc tim")}</code>, <code>{uiText("sat(III) clorua")}</code>) và tên tiếng Anh (<code>iron(III) chloride</code>).
        Phân biệt chữ hoa/thường trong <code>CO</code> và <code>Co</code>.
      </p>

      <form
        className="practice-row"
        onSubmit={(e) => {
          e.preventDefault();
          handleSearchChange(query.trim());
        }}
      >
        <input
          type="search"
          aria-label="Công thức hoặc tên chất"
          id="formulaInput"
          maxLength={120}
          autoComplete="off"
          placeholder="Nhập công thức hoặc tên: FeCl3, phèn chua, thuốc tím, iron(III) chloride…"
          value={query}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <button
          id="readBtn"
          type="submit"
          style={{
            minHeight: 44,
            padding: "0 20px",
            borderRadius: 12,
            background: "#1d4ed8",
            color: "#ffffff",
            fontWeight: 750,
            border: "none",
            cursor: "pointer",
          }}
        >
          Tra cứu
        </button>
      </form>

      <div className="name-tabs" style={{ marginBottom: 12 }} aria-label="Ví dụ tra cứu nhanh">
        {QUICK_EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            aria-pressed={query.trim() === ex}
            onClick={() => handleSearchChange(ex)}
          >
            {formatFormulaUnicode(ex)}
          </button>
        ))}
      </div>

      <div className="name-tabs" role="tablist" aria-label="Lọc theo nhóm chất vô cơ">
        {FILTER_GROUPS.map((g) => (
          <button
            key={g.id || "all"}
            type="button"
            role="tab"
            aria-selected={activeGroup === g.id}
            aria-pressed={activeGroup === g.id}
            onClick={() => {
              setActiveGroup(g.id);
              setLimit(8);
            }}
          >
            {g.label}
          </button>
        ))}
      </div>

      <section id="resultArea">
        <p role="status" style={{ fontWeight: 650 }}>
          Hiển thị {Math.min(limit, results.length)} / {results.length} kết quả phù hợp (trong tổng {rows.length} mục đã xác thực tại máy)
        </p>

        {calc &&
          (matches.length > 1 ||
            (matches[0]?.sum && matches[0]?.category === "Hữu cơ mạch thẳng")) && (
            <div className="name-note" style={{ marginBottom: 14 }}>
              <strong>Lưu ý đồng phân:</strong> Công thức phân tử <code>{query.trim()}</code> có thể ứng với nhiều đồng phân cấu tạo khác nhau.
              Danh sách bên dưới chỉ hiển thị các ví dụ đã được lưu và xác thực.
            </div>
          )}

        <div id="resultContent" style={{ display: "grid", gap: 14, marginTop: 12 }}>
          {results.slice(0, limit).map((item) => {
            const cleanForMass = item.formula.replace(/[=≡^+-]/g, "").replace(/\^[0-9]*[+-]/g, "");
            const mass = item.group !== "Ion" ? composition(cleanForMass) : null;
            const dossierHref = findDossierHref(item.sum || item.formula);
            const otherAliases = [
              ...new Set(
                item.aliases.filter(
                  (a) =>
                    a &&
                    a.toLowerCase() !== item.name.toLowerCase() &&
                    a.toLowerCase() !== (item.traditionalName || "").toLowerCase(),
                ),
              ),
            ];
            const arenaMode = item.multiOxidation ? "oxidation_state" : "compound_name";

            return (
              <article key={item.formula + "::" + item.name} className="inorg-card">
                <div className="inorg-head">
                  <span className="inorg-formula">{formatFormulaUnicode(item.formula)}</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    <span className="inorg-badge">{item.group}</span>
                    {item.multiOxidation && (
                      <span className="inorg-badge multi">Đa số oxi hóa</span>
                    )}
                    {item.isCommonLife && (
                      <span className="inorg-badge">Tên thường gặp</span>
                    )}
                  </div>
                </div>

                <dl className="inorg-kv">
                  <dt>Tên theo danh pháp</dt>
                  <dd>{capitalizeDisplay(item.name)}</dd>

                  {item.traditionalName && (
                    <>
                      <dt>Tên truyền thống</dt>
                      <dd>{item.traditionalName}</dd>
                    </>
                  )}

                  <dt>Phân loại</dt>
                  <dd>
                    {item.group}
                    {item.category && item.category !== item.group ? ` (${item.category})` : ""}
                    {item.sum ? ` · CTPT ${formatFormulaUnicode(item.sum)}` : ""}
                  </dd>

                  {item.ionDetail?.ionSummary && (
                    <>
                      <dt>Thành phần ion</dt>
                      <dd>{item.ionDetail.ionSummary}</dd>
                    </>
                  )}

                  {item.ionDetail?.oxidationState && (
                    <>
                      <dt>Số oxi hóa của {item.ionDetail.oxidationTarget}</dt>
                      <dd>{item.ionDetail.oxidationState}</dd>
                    </>
                  )}

                  {otherAliases.length > 0 && (
                    <>
                      <dt>Tên gọi khác</dt>
                      <dd style={{ fontWeight: 500 }}>{otherAliases.join(" · ")}</dd>
                    </>
                  )}

                  {mass && (
                    <>
                      <dt>Khối lượng mol</dt>
                      <dd style={{ fontWeight: 550 }}>
                        {mass.total} g/mol ({mass.atoms.map((a) => `${a.symbol} × ${a.count}`).join(", ")})
                      </dd>
                    </>
                  )}
                </dl>

                {(item.ionDetail?.howToDetermine || item.note) && (
                  <div className="inorg-explain">
                    <strong>Cách xác định & ghi chú:</strong>
                    <div style={{ marginTop: 4 }}>
                      {item.ionDetail?.howToDetermine || item.note}
                    </div>
                    {item.ionDetail?.romanReason && (
                      <div style={{ marginTop: 6 }}>
                        <strong>Vì sao dùng số La Mã:</strong> {item.ionDetail.romanReason}
                      </div>
                    )}
                  </div>
                )}

                <div className="inorg-links">
                  {dossierHref && (
                    <a className="inorg-link" href={dossierHref}>
                      Xem hồ sơ chất trong ChemDex →
                    </a>
                  )}
                  <a
                    className="inorg-link"
                    href={"/tien-ich/?formula=" + encodeURIComponent(item.sum || item.formula)}
                  >
                    Tra phản ứng & thành phần →
                  </a>
                  <a
                    className="inorg-link arena"
                    href={"/dau-truong/practice?mode=" + arenaMode}
                  >
                    {item.multiOxidation
                      ? "Luyện Số oxi hóa ở Đấu trường →"
                      : "Luyện Gọi tên ở Đấu trường →"}
                  </a>
                </div>
              </article>
            );
          })}

          {!results.length && (
            <div className="name-note">
              <strong>Chưa có dữ liệu xác nhận cho “{query.trim()}”.</strong> Hệ thống không tự suy đoán tên
              cho công thức chưa được kiểm chứng. Hãy kiểm tra lại tỉ lệ nguyên tử, chữ hoa/thường hoặc nhập rõ hơn.
              {calc && (
                <span>
                  {" "}
                  Khối lượng tính thuần theo công thức đã nhập là <strong>{calc.total} g/mol</strong> (giá trị này không xác nhận chất tồn tại).
                </span>
              )}
            </div>
          )}

          {limit < results.length && (
            <div>
              <button
                type="button"
                className="inorg-link"
                style={{ cursor: "pointer" }}
                onClick={() => setLimit((prev) => prev + 10)}
              >
                Xem thêm ({results.length - limit} kết quả còn lại)
              </button>
            </div>
          )}
        </div>
      </section>

      <p style={{ marginTop: 18, fontSize: "0.82rem", color: "#64748b" }}>
        Tên thường của sản phẩm đời sống gợi ý thành phần chính; nồng độ và độ tinh khiết phụ thuộc từng mẫu thực tế.
      </p>
    </main>
  );
}
