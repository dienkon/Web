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

for (const [a,k,t] of grid([1e7,1e10,1e12],[.001,.1,1,10],[280,300,320,350])) {
  const ea=8.314*t*Math.log(a/k);
  rows.push(example("Tìm năng lượng hoạt hóa", "A = "+a+" s⁻¹ · k = "+k+" s⁻¹ · "+t+" K",
    "Ea = RT ln(A/k) ≈ "+fmt(ea)+" J/mol ≈ "+fmt(ea/1000)+" kJ/mol.",
    {"dh-ea":"","dh-A":a,"dh-k":k,"dh-t":t}));
}
for (const [a,k,e] of grid([1e8,1e10,1e12],[.01,.1,1,10],[40000,50000,60000])) {
  rows.push(example("Tìm nhiệt độ", "A = "+a+" s⁻¹ · k = "+k+" s⁻¹ · Ea = "+e/1000+" kJ/mol",
    "T = Ea / [R ln(A/k)] ≈ "+fmt(e/(8.314*Math.log(a/k)))+" K khi Ea tính bằng J/mol.",
    {"dh-t":"","dh-A":a,"dh-k":k,"dh-ea":e}));
}
