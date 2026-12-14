export const title = "Khối lượng mol theo công thức";
export const description =
  "M tính bằng nguyên tử khối CIAAW 2024. Nạp công thức rồi nhập khối lượng để đổi sang mol.";
import catalog from "../../../shared/reaction-catalog.generated.json" with { type: "json" };
const entries = catalog.entries;
import { composition } from "../../../src/composition.mjs";
export const rows = catalog.species.flatMap((x) => {
  const c = composition(x.formula);
  if (!c) return [];
  return [
    {
      group: "Pha " + x.defaultPhase,
      title: x.formula + " · " + c.total + " g/mol",
      detail:
        (x.name_vi || "") +
        "\n" +
        c.atoms
          .map(
            (a) =>
              a.symbol +
              " × " +
              a.count +
              " = " +
              Number(a.grams.toFixed(6)) +
              " g/mol",
          )
          .join(" + ") +
        "\n0,1 mol tương ứng " +
        Number((c.total / 10).toFixed(7)) +
        " g.",
      values: { "mass-formula": x.formula },
    },
  ];
});
