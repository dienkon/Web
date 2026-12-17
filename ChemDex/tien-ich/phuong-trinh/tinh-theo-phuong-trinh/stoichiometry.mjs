import { parseFormula } from "../../../shared/chemistry/formula.mjs";

export function parseEquation(text) {
  const sides = text.split(/->|=|→/);
  if (sides.length !== 2) return null;
  const balance = new Map();
  const rows = [];
  for (const [side, terms] of sides.entries()) {
    for (const term of terms.split("+")) {
      const match = /^(\d*)\s*([A-Z].*)$/.exec(term.trim());
      if (!match) return null;
      const coefficient = Number(match[1] || 1);
      if (!Number.isSafeInteger(coefficient) || coefficient <= 0) return null;
      const formula = match[2];
      let atoms;
      try {
        atoms = parseFormula(formula);
      } catch {
        return null;
      }
      for (const [symbol, count] of Object.entries(atoms)) {
        const total = count * coefficient;
        const delta = (balance.get(symbol) ?? 0) + (side ? total : -total);
        if (total <= 0 || !Number.isSafeInteger(total) || !Number.isSafeInteger(delta)) return null;
        balance.set(symbol, delta);
      }
      rows.push({
        id: String(rows.length), type: side ? "product" : "reactant",
        formula, coefficient, molarMass: null, mass: null, moles: null,
      });
    }
  }
  return [...balance.values()].some(Boolean) ? null : rows;
}

// Only user-entered measurements constrain the reaction extent.
export function calculateAmounts(rows) {
  let extent;
  const positive = value => Number.isFinite(value) && value > 0;
  function constrain(value) {
    if (!positive(value)) throw Error("Giá trị nằm ngoài phạm vi tính toán.");
    if (extent !== undefined && Math.abs(extent - value) > 1e-9 * Math.max(extent, value))
      throw Error("Dữ liệu không khớp với tỉ lệ hệ số hoặc công thức m = n × M.");
    extent ??= value;
  }
  for (const { coefficient, molarMass, mass, moles } of rows) {
    if ([molarMass, mass, moles].some(v => v !== null && !positive(v)))
      throw Error("Các giá trị đã nhập phải lớn hơn 0.");
    if (moles !== null) constrain(moles / coefficient);
    if (mass !== null) {
      if (molarMass === null) throw Error("Nhập khối lượng mol M cho chất đã biết khối lượng.");
      constrain(mass / molarMass / coefficient);
    }
  }
  if (extent === undefined) throw Error("Nhập số mol hoặc cả khối lượng và khối lượng mol của một chất.");
  return rows.map(row => {
    const moles = row.moles ?? extent * row.coefficient;
    const mass = row.molarMass === null ? null : row.mass ?? moles * row.molarMass;
    if (!positive(moles) || (mass !== null && !positive(mass)))
      throw Error("Giá trị nằm ngoài phạm vi tính toán.");
    return { ...row, moles, mass };
  });
}
