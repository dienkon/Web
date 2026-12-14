import { rows as organic } from "../danh-phap-huu-co/bank.mjs";
import { normalizeFormula } from "../../../shared/chemistry/formula.mjs";
import { composition } from "../../../src/composition.mjs";

export const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .replace(/[\s()-]+/g, "");
const formulaKey = (s) => normalizeFormula(s).replaceAll(".", "·");
export function dictionary(names, elements, components, groups, engine) {
  const rows = [];
  function add(formula, name, category, aliases = [], note = "", sum = "") {
    if (!formula || !name) return;
    const entry = rows.find(
      (r) => r.formula === formula && fold(r.name) === fold(name),
    );
    if (entry) {
      entry.aliases = [...new Set([...entry.aliases, ...aliases])];
      if (note) entry.note = note;
      return;
    }
    rows.push({ formula, name, category, aliases, note, sum });
  }
  for (const e of elements)
    add(
      e.symbol,
      e.name_en,
      "Nguyên tố",
      [e.name_vi],
      "Z = " + e.z + " · " + e.electronConfig,
    );
  const ions = new Map(
    [...names.positive, ...names.negative].map((x) => [x[0] + ":" + x[1], x]),
  );
  for (const [formula, pair] of Object.entries(components)) {
    if (pair.length !== 2) continue;
    const [p, n] = pair;
    const c = ions.get(p.formula + ":" + p.charge),
      a = ions.get(n.formula + ":" + -n.charge);
    if (!a || !c || p.charge * p.count + n.charge * n.count !== 0) continue;
    const note =
      p.formula +
      " (+" +
      p.charge +
      ") × " +
      p.count +
      " và " +
      n.formula +
      " (" +
      n.charge +
      ") × " +
      n.count +
      ". Tổng điện tích bằng 0. Đọc tên cation trước anion.";
    add(formula, c[2] + " " + a[2], "Hợp chất ion", [c[3] + " " + a[3]], note);
  }
  const sums = {
    C2H5OH: "C2H6O",
    CH3OCH3: "C2H6O",
    CH3COOH: "C2H4O2",
    HCOOCH3: "C2H4O2",
    CH3COCH3: "C3H6O",
    CH3CH2CHO: "C3H6O",
  };
  for (const [f, name, ...aliases] of names.common) {
    const water = f.split("·")[1];
    add(
      f,
      name,
      water ? "Muối ngậm nước" : "Tên thường",
      aliases,
      water
        ? "Phần " + water + " biểu thị nước kết tinh trên mỗi đơn vị công thức."
        : f === "HCl"
          ? "Trong nước gọi là hydrochloric acid."
          : "",
      sums[f],
    );
  }
  for (const group of Object.values(groups))
    for (const x of group.examples)
      add(
        group.formula,
        x.iupacName || x.name,
        "Đồng phân",
        [x.name, x.condensed],
        x.condensed + " · " + x.feature,
      );
  for (const item of organic.filter((x) => x.condensed)) {
    const existing = rows.find((r) => fold(r.name) === fold(item.name));
    if (existing) {
      existing.aliases.push(item.condensed);
      continue;
    }
    const atoms = composition(item.condensed.replace(/[=≡]/g, "")).atoms;
    const sum = atoms
      .map((a) => a.symbol + (a.count === 1 ? "" : a.count))
      .join("");
    add(item.condensed, item.name, "Hữu cơ mạch thẳng", [], item.detail, sum);
  }
  for (const [f, x] of Object.entries(engine._debug.EXACT_DB)) {
    if (rows.some((r) => r.formula === f || r.sum === f)) continue;
    add(f, x.iupac, "Tra cứu bổ sung", x.commonName ? [x.commonName] : []);
  }
  for (const [alias, f] of Object.entries(engine._debug.ENGLISH_NAMES)) {
    const match = rows.filter((r) => r.formula === f);
    if (
      match.length === 1 &&
      !match[0].aliases.some((x) => fold(x) === fold(alias))
    )
      match[0].aliases.push(alias);
  }
  return rows.map((r) => ({ ...r, keys: [r.name, ...r.aliases].map(fold) }));
}

export function lookup(rows, query) {
  const q = query.trim();
  if (!q) return rows;
  const f = formulaKey(q);
  const exact = rows.filter((x) => x.formula === f || x.sum === f);
  if (exact.length) return exact;
  const key = fold(q);
  if (!key) return [];
  const names = rows.filter((x) => x.keys.includes(key));
  if (names.length) return names;
  if (composition(q)) return [];
  return rows.filter(
    (x) => x.formula.startsWith(f) || x.keys.some((n) => n.includes(key)),
  );
}
