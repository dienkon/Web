export const title = "Cân bằng thuận nghịch";
export const description =
  "Mẫu giả định aA + bB ⇌ cC + dD ở trạng thái cân bằng. Các giá trị là nồng độ mol/L hoặc áp suất tương đối.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = grid(
  ["kc", "kp"],
  [
    [1, 1, 1, 1],
    [2, 1, 1, 2],
    [1, 2, 2, 1],
    [1, 3, 1, 1],
  ],
  [0.1, 0.25, 0.5, 1],
  [0.2, 0.4, 0.8, 1],
).map(([mode, [a, b, c, d], x, y]) =>
  example(
    mode === "kc" ? "Kc" : "Kp",
    a + "A + " + b + "B ⇌ " + c + "C + " + d + "D · A = " + x + ", C = " + y,
    "Với B = 0,5 và D = 1, K = CᶜDᵈ/(AᵃBᵇ) ≈ " +
      fmt(y ** c / (x ** a * 0.5 ** b)) +
      ". Hệ số là số mũ trong biểu thức K.",
    {
      "cb-a": a,
      "cb-b": b,
      "cb-c": c,
      "cb-d": d,
      "cb-ca": x,
      "cb-cb": 0.5,
      "cb-cc": y,
      "cb-cd": 1,
    },
    null,
    "calcK",
    ["cbType", mode],
  ),
);
