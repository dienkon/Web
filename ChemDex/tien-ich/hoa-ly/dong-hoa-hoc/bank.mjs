export const title = "Tốc độ và nhiệt độ";
export const description =
  "Mẫu Arrhenius bậc một. A theo s⁻¹, Ea theo J/mol, T theo kelvin. Thay đổi một tham số để so sánh k.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = grid(
  [1e7, 1e9, 1e11, 1e13],
  [20000, 35000, 50000, 65000, 80000],
  [273, 298, 323, 348, 373, 398],
).map(([a, e, t]) =>
  example(
    "Ea = " + e / 1000 + " kJ/mol",
    "A = " + a + " s⁻¹ · " + t + " K",
    "k = A exp(−Ea/RT) ≈ " +
      fmt(a * Math.exp(-e / (8.314 * t))) +
      " s⁻¹ với R = 8,314 J/(mol·K).",
    { "dh-k": "", "dh-A": a, "dh-ea": e, "dh-t": t },
  ),
);
