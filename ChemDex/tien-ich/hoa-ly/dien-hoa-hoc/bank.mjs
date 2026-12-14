export const title = "Thế pin theo Nernst";
export const description =
  "Dữ liệu giả định cho phản ứng trao đổi n electron. Q là thương số hoạt độ, không mang đơn vị.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = grid(
  [0.1, 0.3, 0.5, 0.8, 1.1],
  [1, 2, 3],
  [0.001, 0.1, 1, 10, 1000],
  [273, 298.15, 323],
).map(([e, n, q, t]) =>
  example(
    n + " electron",
    "E° = " + e + " V · Q = " + q + " · T = " + t + " K",
    "E = E° − RT ln(Q)/(nF) ≈ " +
      fmt(e - (8.314 * t * Math.log(q)) / (n * 96485)) +
      " V. " +
      (q === 1
        ? "Q bằng 1 nên E bằng E°."
        : q < 1
          ? "Q nhỏ hơn 1 nên E tăng so với E°."
          : "Q lớn hơn 1 nên E giảm so với E°."),
    { "ne-e0": e, "ne-n": n, "ne-q": q, "ne-t": t },
    null,
    "calcNernst",
  ),
);
