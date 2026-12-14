export const title = "Tỉ lệ mol của các chất";
export const description =
  "Mỗi phương trình ghi tỉ lệ mol lý thuyết theo hệ số cân bằng. Chọn mẫu rồi phân tích trong máy tính.";
import catalog from "../../../shared/reaction-catalog.generated.json" with { type: "json" };
const entries = catalog.entries;
const equation = (r) =>
  [r.reactants, r.products]
    .map((side) =>
      side
        .map((p) => (p.coefficient === 1 ? "" : p.coefficient) + p.formula)
        .join(" + "),
    )
    .join(" -> ");
export const rows = entries.map((r) => ({
  group: r.topic_vi,
  title: r.equation,
  detail:
    "Tỉ lệ mol · " +
    [...r.reactants, ...r.products]
      .map((p) => p.formula + " × " + p.coefficient)
      .join(" : ") +
    "\n" +
    r.conditions.description_vi,
  values: { equation: equation(r) },
}));
