import { useState } from "react";
import "./engine.js";
import raw from "./names.json?raw";
import elements from "../../../shared/elements.json?raw";
import components from "../../../shared/ionic-components.generated.json";
import groups from "../../../shared/molecular-isomers.json";
import { composition } from "../../../src/composition.mjs";
import { dictionary, lookup } from "./dictionary.mjs";
const engine = window.NomenclatureEngine;
const rows = dictionary(
  JSON.parse(raw),
  JSON.parse(elements),
  components.entries,
  groups,
  engine,
);
const categories = [...new Set(rows.map((x) => x.category))];

export default function Page() {
  const [query, search] = useState(
    new URLSearchParams(location.search).get("formula") || "",
  );
  const [category, select] = useState("");
  const [limit, show] = useState(6);
  const matches = lookup(rows, query);
  const results = matches.filter((r) => !category || category === r.category);
  const calc = composition(query);
  function change(q) {
    search(q);
    select("");
    show(6);
  }
  return (
    <main
      className="w-full max-w-2xl bg-white p-5 rounded-3xl shadow-lg text-slate-800 space-y-4"
      style={{ margin: "24px auto", overflowWrap: "anywhere" }}
    >
      <a className="text-emerald-700" href="../../">
        ← Tiện ích
      </a>
      <h1 className="font-bold text-2xl">Đọc danh pháp hóa học</h1>
      <p className="text-sm">
        Tra công thức, tên thường, tên tiếng Việt không dấu hoặc tên tiếng Anh.
        Phân biệt chữ hoa trong CO và Co.
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          change(query.trim());
        }}
      >
        <input
          type="search"
          aria-label="Công thức hoặc tên chất"
          id="formulaInput"
          maxLength={120}
          autoComplete="off"
          className="min-w-0 flex-1 border rounded-xl p-3"
          placeholder="FeCl3, phèn chua, thuốc tím…"
          value={query}
          onChange={(e) => change(e.target.value)}
        />
        <button
          id="readBtn"
          className="rounded-xl px-4 bg-emerald-700 text-white"
        >
          Tra cứu
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {["Thuốc tím", "FeCl3", "CuSO4·5H2O", "C2H6O", "CO", "Co"].map((x) => (
          <button
            key={x}
            className="text-sm p-2 bg-emerald-50 rounded-xl text-emerald-800"
            onClick={() => change(x)}
          >
            {x}
          </button>
        ))}
      </div>
      <select
        aria-label="Loại tên"
        className="border p-2 rounded-xl"
        value={category}
        onChange={(e) => {
          select(e.target.value);
          show(6);
        }}
      >
        <option value="">Tất cả nhóm</option>
        {categories.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <section id="resultArea">
        <p role="status">
          {results.length} / {rows.length} mục · Tra cứu tại máy
        </p>
        <div id="resultContent" className="space-y-3 mt-3">
          {calc &&
            (matches.length > 1 ||
              (matches[0]?.sum &&
                matches[0]?.category === "Hữu cơ mạch thẳng")) && (
              <p className="text-amber-800">
                Công thức phân tử có thể chưa xác định duy nhất cấu tạo. Danh
                sách chỉ gồm các ví dụ đã lưu.
              </p>
            )}
          {results.slice(0, limit).map((x) => {
            const mass = composition(x.formula.replace(/[=≡]/g, ""));
            return (
              <article
                key={x.formula + x.name}
                className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 space-y-2"
              >
                <small>
                  {x.category} {x.sum && " · " + x.sum}
                </small>
                <h2 className="text-lg font-bold">
                  {x.formula} · {x.name}
                </h2>
                {x.aliases.length > 0 && (
                  <p>{[...new Set(x.aliases)].join(" · ")}</p>
                )}
                <p>{x.note}</p>
                {mass && (
                  <p className="text-sm">
                    {mass.total} g/mol ·{" "}
                    {mass.atoms
                      .map((a) => a.symbol + " × " + a.count)
                      .join(", ")}
                  </p>
                )}
                <a
                  className="text-emerald-800 underline text-sm"
                  href={
                    "/tien-ich/?formula=" +
                    encodeURIComponent(x.sum || x.formula)
                  }
                >
                  Tra phản ứng và thành phần →
                </a>
              </article>
            );
          })}
          {!results.length && (
            <p>
              Chưa có tên phù hợp. Kiểm tra tỉ lệ nguyên tử hoặc nhập thêm thông
              tin cấu tạo.
              {calc &&
                " Khối lượng theo thành phần đã nhập là " +
                  calc.total +
                  " g/mol. Giá trị này không xác nhận chất tồn tại."}
            </p>
          )}
          {limit < results.length && (
            <button className="underline" onClick={() => show(limit + 10)}>
              Xem thêm
            </button>
          )}
        </div>
      </section>
      <small>
        Tên thường của sản phẩm gợi ý thành phần chính. Nồng độ và độ tinh khiết
        tùy mẫu.
      </small>
    </main>
  );
}
