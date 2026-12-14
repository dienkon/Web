export const title = "Phương trình ion đối chiếu";
export const description =
  "Lọc theo chất hoặc nhóm phản ứng. Chỉ mục gộp các phương trình có cùng biến đổi ion. Kết quả đối chiếu giữ pha và điện tích theo danh mục.";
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
export const rows = [
  ...new Map(
    entries
      .filter((r) => r.ionic?.key && /\^/.test(r.ionic.equation))
      .map((r) => [r.ionic.key, r]),
  ).values(),
].map((r) => ({
  group: r.topic_vi,
  title: r.ionic.equation,
  detail:
    r.equation + "\n" + r.conditions.description_vi + "\n" + r.explanation_vi,
  values: { equationInput: equation(r) },
}));
