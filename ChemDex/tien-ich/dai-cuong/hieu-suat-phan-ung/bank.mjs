export const title = "Hiệu suất và chất giới hạn";
export const description =
  "Các ví dụ dùng lượng chất ban đầu theo mol, khối lượng sản phẩm theo gam.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = [
  ...grid(
    [5, 10, 20, 25, 40, 50, 100],
    [25, 40, 50, 60, 75, 80, 90, 95, 100],
  ).map(([m, h]) =>
    example(
      "Hiệu suất",
      fmt((m * h) / 100) + " g thực tế · " + m + " g lý thuyết",
      "H = 100 × m thực tế / m lý thuyết = " + h + "%.",
      { "y-h": "", "y-actual": (m * h) / 100, "y-theoretical": m },
      "yield",
    ),
  ),
  ...grid(
    [
      [1, 1],
      [1, 2],
      [2, 1],
      [2, 3],
    ],
    [1, 2, 3, 4],
    [1, 2, 3, 4],
  ).map(([[a, b], x, y]) =>
    example(
      "Chất giới hạn",
      a + "A + " + b + "B · " + x + " mol A và " + y + " mol B",
      "So sánh nA/a = " +
        fmt(x / a) +
        " và nB/b = " +
        fmt(y / b) +
        ". " +
        (x * b === y * a
          ? "Vừa đủ."
          : x * b < y * a
            ? "A hết trước."
            : "B hết trước."),
      { "lm-a": a, "lm-na": x, "lm-b": b, "lm-nb": y },
      "limit",
      "calcLimit",
    ),
  ),
];

for (const [theoretical,h] of grid([2,5,10,16,25,50],[25,50,60,75,80,90,98])) {
  const actual=Number((theoretical*h/100).toPrecision(6));
  rows.push(
    example("Tìm sản lượng thực tế", "Lý thuyết "+theoretical+" g · H = "+h+"%",
      "m thực tế = H × m lý thuyết / 100 = "+actual+" g.",
      {"y-actual":"","y-theoretical":theoretical,"y-h":h},"yield"),
    example("Tìm sản lượng lý thuyết", "Thực tế "+actual+" g · H = "+h+"%",
      "m lý thuyết = 100 × m thực tế / H = "+theoretical+" g.",
      {"y-actual":actual,"y-theoretical":"","y-h":h},"yield")
  );
}
