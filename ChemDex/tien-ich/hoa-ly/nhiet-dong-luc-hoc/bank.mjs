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

for (const [h,s] of grid([-60,-30,-15,15,30,60],[50,75,100,120,150])) {
  const entropy=Math.sign(h)*s, t=1000*h/entropy;
  rows.push(example("Nhiệt độ cân bằng", "ΔH = "+h+" kJ/mol · ΔS = "+entropy+" J/(mol·K) · ΔG = 0",
    "T = 1000ΔH/ΔS = "+fmt(t)+" K. "+(h>0 ? "Khi tăng T qua giá trị này, ΔG âm." : "Khi tăng T qua giá trị này, ΔG dương."),
    {"nd-t":"","nd-h":h,"nd-s":entropy,"nd-g":0}));
}
for (const [h,s,t] of grid([-40,20,60],[-100,-50,50,100],[280,300,400])) {
  const g=h-t*s/1000;
  rows.push(
    example("Tìm enthalpy", "ΔG = "+g+" kJ/mol · ΔS = "+s+" J/(mol·K) · "+t+" K",
      "ΔH = ΔG + TΔS/1000 = "+h+" kJ/mol.", {"nd-g":g,"nd-h":"","nd-s":s,"nd-t":t}),
    example("Tìm entropy", "ΔG = "+g+" kJ/mol · ΔH = "+h+" kJ/mol · "+t+" K",
      "ΔS = 1000(ΔH − ΔG)/T = "+s+" J/(mol·K).", {"nd-g":g,"nd-h":h,"nd-s":"","nd-t":t})
  );
}
