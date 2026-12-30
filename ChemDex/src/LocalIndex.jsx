import { solutes } from "../shared/structure-generation-report.json";
import { useEffect, useMemo, useState } from "react";
import wiki from "../shared/substance-wiki.json";
import structures from "../shared/structure-catalog.generated.json";
import ions from "../shared/ionic-components.generated.json";
import { loadSharedReactionCatalog } from "../shared/chemistry/catalog-loader.mjs";
import { normalizeFormula } from "../shared/chemistry/formula.mjs";
import { composition, possibleSeries, esters } from "./composition.mjs";

const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
const models = Array.from(esters());
const baseSubstances = [
  ...solutes.map((x) => ({
    formula: x.formula,
    name: [...x.aliases, x.name_vi, x.name_en].join(" · "),
    text: x.note,
    url: x.identitySource,
  })),
  ...structures.map((x) => ({
    formula: x.formula,
    name: [x.name_vi, x.name_en].filter(Boolean).join(" · "),
    text: x.note,
  })),
  ...Object.values(wiki)
    .filter((x) => x.vi?.title)
    .map((x) => ({
      formula: x.formula,
      name: x.vi.title,
      url: x.vi.url,
      text: x.vi.extract,
    })),
];
function list(items, render) {
  return (
    <div>
      {items.slice(0, 6).map((x, i) => (
        <p key={i}>{render(x)}</p>
      ))}
      {items.length > 6 && (
        <small>Hiển thị 6 trong {items.length} kết quả.</small>
      )}
    </div>
  );
}
export default function LocalIndex({ query, choose }) {
  const [offset, setOffset] = useState(0);
  const [catalog, setCatalog] = useState(null);

  useEffect(() => {
    let active = true;
    loadSharedReactionCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const { substances, names } = useMemo(() => {
    const nextSubstances = [
      ...baseSubstances,
      ...((catalog?.species || [])
        .filter((x) => x.name_vi)
        .map((x) => ({
          formula: x.formula,
          name: x.name_vi,
          text: "Danh mục phản ứng",
        }))),
    ];
    return {
      substances: nextSubstances,
      names: nextSubstances.map((x) => fold(x.name)),
    };
  }, [catalog]);

  const f = normalizeFormula(query).replaceAll(".", "·");
  const families = possibleSeries(composition(f));
  const q = fold(query);
  const found = substances.filter(
    (x, i) =>
      normalizeFormula(x.formula).replaceAll(".", "·") === f ||
      (query.length >= 3 && names[i].includes(q)),
  );
  const rx = useMemo(
    () =>
      (catalog?.entries || []).filter(
        (x) =>
          [...x.reactants, ...x.products].some((p) => p.formula === f) ||
          (query.length >= 4 && fold(x.topic_vi || "").includes(q)),
      ),
    [catalog, f, q, query.length],
  );
  const candidates = models.filter((x) => x.formula === f || x.condensed === f);
  const components = Object.hasOwn(ions.entries, f) ? ions.entries[f] : null;
  return (
    <>
      <small>
        {substances.length} hồ sơ và bài đọc ·{" "}
        {catalog ? catalog.entries.length.toLocaleString("vi") : "…"} phản ứng ·{" "}
        {models.length.toLocaleString("vi")} mô hình este mạch thẳng
      </small>
      {families.length > 0 && (
        <details>
          <summary>
            Nhóm chất có thể phù hợp · {families.map((x) => x.name).join(", ")}
          </summary>
          <p>
            Chỉ đối chiếu số nguyên tử. Cần thêm dữ kiện để xác định cấu tạo.
          </p>
          {families.map((x) => (
            <p key={x.name}>
              <b>
                {x.name} · {x.pattern}
              </b>{" "}
              · n ≥ {x.minCarbon}. {x.note}
            </p>
          ))}
        </details>
      )}
      {components && (
        <p>
          Tỉ lệ ion theo công thức (không dự đoán độ tan) ·{" "}
          {components
            .map(
              (x) =>
                x.count +
                " × " +
                x.formula +
                " (" +
                (x.charge > 0 ? "+" : "") +
                x.charge +
                ")",
            )
            .join(" · ")}
        </p>
      )}
      {list(found, (x) => (
        <>
          <button
            type="button"
            className="text-button"
            onClick={() => choose(x.formula)}
          >
            {x.formula}
          </button>{" "}
          · <b>{x.name}</b> {x.text?.slice(0, 290)}
          {x.text?.length > 290 ? "…" : ""}{" "}
          {x.url?.startsWith("https://") && (
            <a href={x.url} rel="noreferrer" target="_blank">
              Nguồn ↗
            </a>
          )}
        </>
      ))}
      {rx.length > 0 && (
        <details>
          <summary>Phản ứng liên quan ({rx.length})</summary>
          {rx.slice(offset, offset + 5).map((x) => (
            <div key={x.id}>
              <b>{x.equation}</b>
              <p>
                {x.conditions?.description_vi} {x.observation_vi}{" "}
                {x.explanation_vi}
              </p>
            </div>
          ))}
          {offset > 0 && (
            <button
              type="button"
              className="text-button"
              onClick={() => setOffset(offset - 5)}
            >
              ← Trước
            </button>
          )}
          {offset + 5 < rx.length && (
            <button
              type="button"
              className="text-button"
              onClick={() => setOffset(offset + 5)}
            >
              Tiếp →
            </button>
          )}
        </details>
      )}
      {candidates.length > 0 && (
        <details>
          <summary>
            Este có thể có ({candidates.length}) · mô hình tự sinh, chưa xác
            nhận thực nghiệm
          </summary>
          <p>
            Ghép gốc axit và ancol no, đơn chức, mạch thẳng, mỗi phần từ 1 đến
            100 C. Đây chỉ là một phần các đồng phân.
          </p>
          {candidates.map((x) => (
            <p key={x.acid}>
              {x.condensed} · axit {x.acid} C + ancol {x.alcohol} C
            </p>
          ))}
        </details>
      )}
      {!families.length &&
        !found.length &&
        !rx.length &&
        !components &&
        !candidates.length && (
          <p>
            Chưa có mục khớp. Kiểm tra chữ hoa và chữ thường, ví dụ CO khác Co.
          </p>
        )}
    </>
  );
}
