export const title = "Đối chiếu ion phân tử và phổ IR";
export const description =
  "MS dùng khối lượng danh định với điện tích +1. Một giá trị m/z có thể phù hợp nhiều nhóm. So sánh thêm các dải IR.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
import { bands } from "./bands.mjs";
export const rows = [
  ...bands.map((b) => ({
    group: "IR · " + b.group,
    title: b.bond + " · " + b.min + "–" + b.max + " cm⁻¹",
    detail: b.shape + " · " + b.note,
    values: { "wn-input": Math.round((b.min + b.max) / 2) },
  })),
  ...grid(
    [
      ["acid_ester", 32, "Axit hoặc este"],
      ["alcohol", 18, "Ancol"],
      ["carbonyl", 16, "Anđehit hoặc xeton"],
      ["alkane", 2, "Ankan"],
      ["alkene", 0, "Anken"],
      ["amine", 17, "Amin"],
    ],
    Array.from({ length: 24 }, (_, i) => i + 1),
  ).flatMap(([[key, b, group], n]) => {
    if (n === 1 && key === "alkene") return [];
    const m = n * 14 + b;
    return [
      example(
        "MS · " + group,
        "m/z = " + m + " · " + n + " carbon",
        "Theo mô hình đồng đẳng đã chọn, M = 14n + " +
          b +
          ". Thay M = " +
          m +
          " được n = " +
          n +
          ".",
        { "ms-class-input": key, "ms-mz-input": m },
      ),
    ];
  }),
];
