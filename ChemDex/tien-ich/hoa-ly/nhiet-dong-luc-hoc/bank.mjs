export const title = "Năng lượng Gibbs";
export const description =
  "Mô hình coi ΔH, ΔS không đổi theo nhiệt độ. Dấu ΔG chỉ cho biết xu hướng nhiệt động, không cho biết tốc độ.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = grid(
  [-80, -40, -20, 20, 40, 80],
  [-200, -100, -50, 50, 100, 200],
  [250, 298.15, 400, 500, 800],
).map(([h, s, t]) => {
  const g = h - (t * s) / 1000;
  return example(
    g < 0 ? "ΔG âm" : g > 0 ? "ΔG dương" : "ΔG bằng 0",
    "ΔH = " + h + " kJ/mol · ΔS = " + s + " J/(mol·K) · " + t + " K",
    "Đổi ΔS sang kJ/(mol·K), rồi tính ΔG = ΔH − TΔS = " + fmt(g) + " kJ/mol.",
    { "nd-g": "", "nd-h": h, "nd-s": s, "nd-t": t },
  );
});
