import series from "../data/formula-series.json" with { type: "json" };
import weights from "../shared/atomic-weights.json" with { type: "json" };
import {
  parseFormula,
  normalizeFormula,
} from "../shared/chemistry/formula.mjs";

const mass = new Map(weights.elements.map((e) => [e.symbol, e.value]));
export function composition(input) {
  try {
    const formula = normalizeFormula(input);
    const atoms = Object.entries(parseFormula(formula)).map(
      ([symbol, count]) => ({ symbol, count, grams: count * mass.get(symbol) }),
    );
    if (
      atoms.some(
        (a) =>
          !Number.isSafeInteger(a.count) || a.count > 1e7 || !(a.grams > 0),
      )
    )
      return null;
    const total = atoms.reduce((s, a) => s + a.grams, 0);
    return {
      formula,
      total: +total.toFixed(6),
      atoms: atoms.map((a) => ({ ...a, percent: (100 * a.grams) / total })),
    };
  } catch {
    return null;
  }
}

// Each ordered pair denotes one saturated linear ester. The carbonyl carbon
// belongs to the acid fragment. No claim of isolation or measured properties.
export function* esters() {
  const chain = (n) => (n === 0 ? "" : n === 1 ? "CH2" : "(CH2)" + n);
  for (let acid = 1; acid <= 100; acid++) {
    for (let alcohol = 1; alcohol <= 100; alcohol++) {
      const c = acid + alcohol;
      const left = acid === 1 ? "H" : "CH3" + chain(acid - 2);
      yield {
        formula: "C" + c + "H" + 2 * c + "O2",
        condensed: left + "COO" + chain(alcohol - 1) + "CH3",
        acid,
        alcohol,
      };
    }
  }
}

// Match composition only. Structure and functional groups require additional evidence.
export function possibleSeries(result) {
  if (!result || result.atoms.some((a) => !["C", "H", "O"].includes(a.symbol)))
    return [];
  const {
    C,
    H,
    O = 0,
  } = Object.fromEntries(result.atoms.map((a) => [a.symbol, a.count]));
  return series.filter(
    (x) => C >= x.minCarbon && H === 2 * C + x.hOffset && O === x.oxygen,
  );
}
