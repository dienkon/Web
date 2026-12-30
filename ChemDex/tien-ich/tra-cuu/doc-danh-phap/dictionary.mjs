import { rows as organic } from "../danh-phap-huu-co/bank.mjs";
import { normalizeFormula, parseFormula } from "../../../shared/chemistry/formula.mjs";
import { composition } from "../../../src/composition.mjs";

export const fold = (s) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .replace(/[\s()-]+/g, "");

const formulaKey = (s) => normalizeFormula(s).replaceAll(".", "·");

const SUB_DIGITS = "₀₁₂₃₄₅₆₇₈₉";
const SUP_DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII" };
const COUNT_WORD_VI = { 1: "Một", 2: "Hai", 3: "Ba", 4: "Bốn", 5: "Năm", 6: "Sáu" };

const VARIABLE_OX_METALS = {
  Fe: "+2, +3",
  Cu: "+1, +2",
  Cr: "+2, +3, +6",
  Mn: "+2, +4, +6, +7",
  Sn: "+2, +4",
  Pb: "+2, +4",
  Hg: "+1, +2",
  Co: "+2, +3",
  Ni: "+2, +3",
  Au: "+1, +3",
  V: "+2, +3, +4, +5",
  Ti: "+2, +3, +4",
};

const VARIABLE_OX_NONMETALS = new Set(["C", "N", "P", "S", "Cl", "Br", "I"]);

const KNOWN_ACIDS = new Set([
  "HCl", "HBr", "HI", "HF", "H2S", "H2SO4", "H2SO3", "HNO3", "HNO2",
  "H3PO4", "H2CO3", "HClO", "HClO2", "HClO3", "HClO4", "H2SiO3", "HCN",
]);

const KNOWN_SIMPLE_SUBSTANCES = new Set([
  "H2", "O2", "O3", "N2", "F2", "Cl2", "Br2", "I2", "S8", "P4",
]);

export function formatFormulaUnicode(formula) {
  if (!formula) return "";
  return String(formula)
    .replace(/\^(\d*)([+-])/g, (_, n, sign) => {
      const supNum = n ? [...n].map((d) => SUP_DIGITS[+d] || d).join("") : "";
      return supNum + (sign === "+" ? "⁺" : "⁻");
    })
    .replace(/(?<=[A-Za-z)\]])(\d+)/g, (digits) =>
      [...digits].map((d) => SUB_DIGITS[+d] || d).join(""),
    );
}

function formatIonDisplay(formula, charge) {
  const base = formatFormulaUnicode(formula);
  const abs = Math.abs(charge);
  const mag = abs > 1 ? [...String(abs)].map((d) => SUP_DIGITS[+d] || d).join("") : "";
  return base + mag + (charge > 0 ? "⁺" : "⁻");
}

function capitalizeFirst(text) {
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function classifyInorganicGroup(row, pair, elementSymbols) {
  const f = row.formula;
  if (row.category === "Ion") return "Ion";
  if (row.category === "Đồng phân" || row.category === "Hữu cơ mạch thẳng") {
    return "Hữu cơ & đồng phân";
  }
  if (row.category === "Nguyên tố" || KNOWN_SIMPLE_SUBSTANCES.has(f)) {
    return "Đơn chất";
  }
  if (KNOWN_ACIDS.has(f)) return "Acid";
  if (pair && pair.length === 2) {
    const [, n] = pair;
    if (n.formula === "OH") return "Base";
    if (n.formula === "O") return "Oxide";
    return "Muối";
  }
  const baseFormula = f.split("·")[0];
  if (/\(OH\)\d*$/.test(baseFormula) || /^(?:Na|K|Li|Rb|Cs)OH$/.test(baseFormula)) {
    return "Base";
  }
  try {
    const atoms = parseFormula(baseFormula.replace(/[=≡]/g, ""));
    const keys = Object.keys(atoms);
    if (keys.length === 1 && elementSymbols.has(keys[0])) return "Đơn chất";
    if (keys.length === 2 && keys.includes("O") && !keys.includes("H")) {
      return "Oxide";
    }
    if (keys.includes("C") && keys.includes("H") && !/^(?:Na|K|Ca|Mg|Ba|Fe|Cu|Zn|Al|Ag|NH4)/.test(baseFormula)) {
      return "Hữu cơ & đồng phân";
    }
    if (baseFormula.startsWith("H") && keys.length >= 2 && !/^(?:H2O|H2O2|HCOONa|HCOO)/.test(baseFormula)) {
      return "Acid";
    }
  } catch {
    // Keep fallback classification
  }
  if (f.includes("·")) return "Muối";
  return "Muối";
}

function buildOxideDetail(formula, elementMap) {
  if (formula.includes("·")) return null;
  try {
    const atoms = parseFormula(formula);
    const keys = Object.keys(atoms);
    if (keys.length !== 2 || !atoms.O) return null;
    const other = keys.find((k) => k !== "O");
    if (!other || other === "H" || other === "F") return null;
    const oCount = atoms.O;
    const mCount = atoms[other];
    const ox = (2 * oCount) / mCount;
    if (!Number.isInteger(ox) || ox < 1 || ox > 8) return null;
    const oxStr = `+${ox}`;
    const isMulti = Boolean(VARIABLE_OX_METALS[other] || VARIABLE_OX_NONMETALS.has(other));
    const elInfo = elementMap.get(other);
    const oWord = COUNT_WORD_VI[oCount] || `${oCount}`;
    const totalNeg = 2 * oCount;
    const howToDetermine =
      `${oWord} nguyên tử oxygen (O) có tổng số oxi hóa là −${totalNeg}. ` +
      (mCount === 1
        ? `Nguyên tử ${elInfo?.name_en || other} (${other}) cần có số oxi hóa ${oxStr} để tổng bằng 0.`
        : `${mCount} nguyên tử ${elInfo?.name_en || other} (${other}) chia đều điện tích +${totalNeg}, nên mỗi nguyên tử ${other} có số oxi hóa ${oxStr}.`);
    const romanReason = VARIABLE_OX_METALS[other]
      ? `${elInfo?.name_en || other} (${other}) có nhiều số oxi hóa phổ biến (${VARIABLE_OX_METALS[other]}), nên danh pháp IUPAC ghi kèm số La Mã (${ROMAN[ox] || ox}) để phân biệt chính xác giữa các oxide.`
      : VARIABLE_OX_NONMETALS.has(other)
        ? `${elInfo?.name_en || other} (${other}) là phi kim có nhiều số oxi hóa, nên danh pháp dùng tiền tố chỉ số nguyên tử (mono-, di-, tri-...) để phân biệt.`
        : "";
    return {
      ionSummary: "",
      oxidationTarget: other,
      oxidationState: oxStr,
      romanNumeral: VARIABLE_OX_METALS[other] ? ROMAN[ox] || "" : "",
      isMultiOxidation: isMulti,
      howToDetermine,
      romanReason,
    };
  } catch {
    return null;
  }
}

export function dictionary(names, elements, components, groups, engine, records = []) {
  const rows = [];
  const elementMap = new Map(elements.map((e) => [e.symbol, e]));
  const elementSymbols = new Set(elements.map((e) => e.symbol));

  function add(formula, name, category, aliases = [], note = "", sum = "", extra = {}) {
    if (!formula || !name) return;
    const entry = rows.find(
      (r) => r.formula === formula && fold(r.name) === fold(name),
    );
    if (entry) {
      entry.aliases = [...new Set([...entry.aliases, ...aliases].filter(Boolean))];
      if (note && !entry.note) entry.note = note;
      else if (note && extra.preferNote) entry.note = note;
      if (extra.traditionalName && !entry.traditionalName) entry.traditionalName = extra.traditionalName;
      if (extra.ionDetail && !entry.ionDetail) entry.ionDetail = extra.ionDetail;
      if (extra.isCommonLife) entry.isCommonLife = true;
      return;
    }
    rows.push({
      formula,
      name,
      category,
      aliases: aliases.filter(Boolean),
      note,
      sum,
      traditionalName: extra.traditionalName || "",
      ionDetail: extra.ionDetail || null,
      isCommonLife: Boolean(extra.isCommonLife),
    });
  }

  for (const e of elements) {
    add(
      e.symbol,
      e.name_en,
      "Nguyên tố",
      [e.name_vi],
      "Z = " + e.z + " · " + e.electronConfig,
      "",
      { traditionalName: e.name_vi },
    );
  }

  const ions = new Map(
    [...names.positive, ...names.negative].map((x) => [x[0] + ":" + x[1], x]),
  );

  for (const [formula, pair] of Object.entries(components)) {
    if (pair.length !== 2) continue;
    const [p, n] = pair;
    const c = ions.get(p.formula + ":" + p.charge);
    const a = ions.get(n.formula + ":" + -n.charge);
    if (!a || !c || p.charge * p.count + n.charge * n.count !== 0) continue;

    const catDisp = formatIonDisplay(p.formula, p.charge);
    const anDisp = formatIonDisplay(n.formula, n.charge);
    const totalNeg = Math.abs(n.charge * n.count);
    const anCountWord = COUNT_WORD_VI[n.count] || String(n.count);
    const isVarMetal = Boolean(VARIABLE_OX_METALS[p.formula]);
    const romanMatch = c[2].match(/\(([IVX]+)\)/);
    const romanNumeral = romanMatch ? romanMatch[1] : "";
    const catNameClean = c[2].replace(/\([IVX]+\)/, "").trim();

    const howToDetermine =
      `${anCountWord} ion ${a[2]} (${anDisp}) có tổng điện tích −${totalNeg}. ` +
      (p.count === 1
        ? `Ion ${catNameClean} (${p.formula}) cần có điện tích +${p.charge} để hợp chất trung hòa.`
        : `${p.count} ion ${catNameClean} (${p.formula}) chia đều điện tích +${totalNeg}, nên mỗi ion mang điện tích +${p.charge}.`);

    const romanReason = isVarMetal && romanNumeral
      ? `${capitalizeFirst(catNameClean)} (${p.formula}) có nhiều số oxi hóa phổ biến (${VARIABLE_OX_METALS[p.formula]}), nên tên danh pháp ghi kèm số La Mã (${romanNumeral}) để xác định chính xác trạng thái oxi hóa +${p.charge}.`
      : "";

    const note =
      `${p.formula} (+${p.charge}) × ${p.count} và ${n.formula} (${n.charge}) × ${n.count}. ` +
      `Tổng điện tích bằng 0. Đọc tên cation trước anion.`;

    add(
      formula,
      c[2] + " " + a[2],
      "Hợp chất ion",
      [c[3] + " " + a[3]],
      note,
      "",
      {
        traditionalName: capitalizeFirst(c[3] + " " + a[3]),
        ionDetail: {
          ionSummary: `${catDisp} và ${anDisp}`,
          oxidationTarget: p.formula,
          oxidationState: `+${p.charge}`,
          romanNumeral,
          isMultiOxidation: isVarMetal,
          howToDetermine,
          romanReason,
        },
      },
    );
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
    const viTraditional = aliases.find((a) => /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(a)) || aliases[0] || "";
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
      {
        traditionalName: capitalizeFirst(viTraditional),
        isCommonLife: true,
      },
    );
  }

  for (const group of Object.values(groups)) {
    for (const x of group.examples) {
      add(
        group.formula,
        x.iupacName || x.name,
        "Đồng phân",
        [x.name, x.condensed],
        x.condensed + " · " + x.feature,
      );
    }
  }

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
    ) {
      match[0].aliases.push(alias);
    }
  }

  for (const record of records) {
    // Lab materials may use a solvent or representative formula for a mixture.
    if (!record.id?.startsWith("formula-")) continue;
    const { formula, name_vi, name_en, aliases = [] } = record;
    const recNames = [name_vi, name_en, ...aliases].filter((v) => v && v !== formula);
    if (!formula || !recNames.length || !composition(formula)) continue;
    const match = rows.find(
      (r) =>
        r.formula === formula &&
        ((record.ions?.length && r.category === "Hợp chất ion") ||
          recNames.some((n) => [r.name, ...r.aliases].some((a) => fold(n) === fold(a)))),
    );
    if (match) {
      match.aliases = [...new Set([...match.aliases, ...recNames])];
      if (!match.traditionalName && name_vi && name_vi !== formula) {
        match.traditionalName = name_vi;
      }
    } else if (!rows.some((r) => r.formula === formula || r.sum === formula)) {
      add(formula, recNames[0], "Thư viện cấu trúc", recNames.slice(1), record.note || "", "", {
        traditionalName: name_vi && name_vi !== recNames[0] ? name_vi : "",
      });
    }
  }

  // Add curated Ion entries from names.positive and names.negative (distinct charged formulas like Fe^3+, SO4^2-)
  for (const [sym, chStr, enName, viName] of names.positive) {
    const ch = Number(chStr);
    const ionFormula = `${sym}^${ch > 1 ? ch : ""}+`;
    const disp = formatIonDisplay(sym, ch);
    const isVar = Boolean(VARIABLE_OX_METALS[sym]);
    add(
      ionFormula,
      `${enName} ion`,
      "Ion",
      [disp, `ion ${viName}`, viName, `cation ${enName}`],
      `Cation (ion dương) mang điện tích +${ch}.`,
      "",
      {
        traditionalName: `Ion ${viName}`,
        ionDetail: {
          ionSummary: disp,
          oxidationTarget: sym,
          oxidationState: `+${ch}`,
          romanNumeral: (enName.match(/\(([IVX]+)\)/) || [])[1] || "",
          isMultiOxidation: isVar,
          howToDetermine: `Ion dương ${disp} có điện tích +${ch}. Khi ghép với anion cần cân bằng sao cho tổng điện tích bằng 0.`,
          romanReason: isVar
            ? `Nguyên tố ${sym} có nhiều số oxi hóa phổ biến (${VARIABLE_OX_METALS[sym]}), nên số La Mã giúp phân biệt rõ ion này.`
            : "",
        },
      },
    );
  }
  for (const [sym, chStr, enName, viName] of names.negative) {
    const ch = -Number(chStr);
    const absCh = Math.abs(ch);
    const ionFormula = `${sym}^${absCh > 1 ? absCh : ""}-`;
    const disp = formatIonDisplay(sym, ch);
    add(
      ionFormula,
      `${enName} ion`,
      "Ion",
      [disp, `ion ${viName}`, viName, `anion ${enName}`, `gốc ${viName}`],
      `Anion (ion âm / gốc acid) mang điện tích −${absCh}.`,
      "",
      {
        traditionalName: `Ion ${viName}`,
        ionDetail: {
          ionSummary: disp,
          oxidationTarget: sym,
          oxidationState: `−${absCh}`,
          romanNumeral: "",
          isMultiOxidation: false,
          howToDetermine: `Ion âm ${disp} mang điện tích −${absCh}. Trong tên hợp chất ion, anion luôn đọc sau cation.`,
          romanReason: "",
        },
      },
    );
  }

  return rows.map((r) => {
    const pair = components[r.formula];
    const group = classifyInorganicGroup(r, pair, elementSymbols);
    let ionDetail = r.ionDetail;
    if (!ionDetail && group === "Oxide") {
      ionDetail = buildOxideDetail(r.formula, elementMap);
    }
    const multiOxidation = Boolean(
      ionDetail?.isMultiOxidation ||
        /\([IVX]+\)/.test(r.name) ||
        (group === "Oxide" && /^(?:Fe|Cu|Cr|Mn|Sn|Pb|Hg|N|S|P|C|Cl)/.test(r.formula)),
    );
    const traditionalName =
      r.traditionalName ||
      capitalizeFirst(
        r.aliases.find(
          (a) =>
            a &&
            fold(a) !== fold(r.name) &&
            /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(a),
        ) || "",
      );

    return {
      ...r,
      group,
      multiOxidation,
      traditionalName,
      ionDetail,
      keys: [r.name, ...r.aliases].map(fold),
    };
  });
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
