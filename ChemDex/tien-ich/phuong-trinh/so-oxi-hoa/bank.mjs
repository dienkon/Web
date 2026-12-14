export const title = "Số oxi hóa theo nguyên tố";
export const description =
  "Các trạng thái thường gặp được lấy từ bảng tuần hoàn. Ở đơn chất, số oxi hóa bằng 0. Khi xét ion phải tính cả điện tích.";
import elements from "../../../shared/elements.json" with { type: "json" };
import components from "../../../shared/ionic-components.generated.json" with { type: "json" };
export const rows = [
  ...elements.map((x) => ({
    group: "Nguyên tố",
    title: x.symbol + " · " + x.name_en,
    detail:
      "Z = " +
      x.z +
      " · " +
      x.electronConfig +
      "\nTrạng thái tham khảo · " +
      (x.oxidationStates?.length
        ? x.oxidationStates.map((v) => (v > 0 ? "+" + v : v)).join(", ")
        : "chưa có dữ liệu"),
  })),
  ...Object.entries(components.entries).flatMap(([formula, pair]) => {
    const [c, a] = pair;
    if (
      pair.length !== 2 ||
      !/^([A-Z][a-z]?)$/.test(c.formula) ||
      c.charge <= 0
    )
      return [];
    return [
      {
        group: "Cation " + c.formula,
        title: formula + " · " + c.formula + " (+" + c.charge + ")",
        detail:
          "Ion " +
          a.formula +
          " có điện tích " +
          a.charge +
          ". Tổng điện tích bằng 0 nên " +
          c.count +
          "x + " +
          a.count +
          " × (" +
          a.charge +
          ") = 0.",
        values: { charge: 0, formula },
      },
    ];
  }),
];
