import { useEffect, useMemo, useState } from "react";
import { loadSharedReactionCatalog } from "../shared/chemistry/catalog-loader.mjs";
import { composition } from "./composition.mjs";

function ion({ formula, charge }) {
  return formula + " (" + (charge > 0 ? "+" : "") + charge + ")";
}

export default function IonLookup() {
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(false);
  const [positive, setPositive] = useState("Ag (+1)");
  const [negative, setNegative] = useState("Cl (-1)");

  useEffect(() => {
    let active = true;
    loadSharedReactionCatalog()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const { salts, cations, solids } = useMemo(() => {
    if (!catalog) return { salts: [], cations: [], solids: new Map() };
    const nextSalts = (catalog.species || []).filter(
      (x) =>
        x.ions?.length === 2 &&
        x.ions[0].charge > 0 &&
        x.ions[1].charge < 0 &&
        x.ions.every((y) => y.formula !== "H"),
    );
    const nextCations = [...new Set(nextSalts.map((x) => ion(x.ions[0])))].sort();
    const nextSolids = new Map();
    for (const reaction of catalog.entries || []) {
      if (reaction.family !== "precipitation") continue;
      for (const product of reaction.products.filter((x) => x.phase === "s")) {
        if (!nextSolids.has(product.formula)) nextSolids.set(product.formula, reaction);
      }
    }
    return { salts: nextSalts, cations: nextCations, solids: nextSolids };
  }, [catalog]);

  if (error) {
    return <p className="text-xs text-rose-600">Không thể tải danh mục cặp ion.</p>;
  }
  if (!catalog || !salts.length) {
    return <p className="text-xs text-slate-500">Đang tải danh mục cặp ion…</p>;
  }

  const choices = salts.filter((x) => ion(x.ions[0]) === positive);
  const salt = choices.find((x) => ion(x.ions[1]) === negative) ?? choices[0] ?? salts[0];
  const example = solids.get(salt.formula);
  const mass = composition(salt.formula);
  const classes =
    "w-full px-2 py-3 rounded-xl bg-slate-50 text-slate-800 border border-slate-200";
  return (
    <>
      <p className="text-xs text-slate-600">
        {salts.length} công thức trong danh mục ({catalog.entries.length.toLocaleString("vi")} phản ứng). Chỉ hiện cặp ion đã có dữ liệu.
        Pha mô tả trong phương trình phụ thuộc điều kiện, nồng độ và nhiệt độ.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <label>
          Cation
          <select
            id="cation"
            className={classes}
            value={positive}
            onChange={(e) => setPositive(e.target.value)}
          >
            {cations.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Anion
          <select
            id="anion"
            className={classes}
            value={ion(salt.ions[1])}
            onChange={(e) => setNegative(e.target.value)}
          >
            {choices.map((x) => (
              <option key={x.formula}>{ion(x.ions[1])}</option>
            ))}
          </select>
        </label>
      </div>
      <div
        id="solubility-result"
        className="space-y-2 bg-emerald-50 text-emerald-900 rounded-xl p-4"
        aria-live="polite"
      >
        <strong>
          {salt.formula} · {salt.name_vi}
        </strong>
        <p>
          {salt.ions.map((x) => x.count + " × " + ion(x)).join(" + ")}
          {mass && " · " + mass.total + " g/mol"}
        </p>
        <p>
          {example
            ? "Có phản ứng tạo kết tủa"
            : salt.defaultPhase === "aq"
              ? "Tan trong ví dụ dung dịch (aq)"
              : "Pha rắn trong danh mục (s)"}
        </p>
        {example && (
          <>
            <p>{example.equation}</p>
            <p>
              {example.conditions?.description_vi} {example.observation_vi}
            </p>
          </>
        )}
        <a
          className="underline"
          href={"/tien-ich/?formula=" + encodeURIComponent(salt.formula)}
        >
          Xem hồ sơ và các phản ứng →
        </a>
      </div>
    </>
  );
}
