export const title = "Nồng độ và pha loãng";
export const description =
  "Bài mẫu tự sinh. Thể tích ở công thức mol dùng lít. Khi pha loãng, hai thể tích phải cùng đơn vị.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = [
  ...grid([1, 2, 5, 10, 20], [50, 100, 150, 200, 250]).map(([m, t]) =>
    example(
      "Nồng độ phần trăm",
      m + " g chất tan · " + t + " g dung dịch",
      "C% = 100 × m chất tan / m dung dịch = " +
        fmt((100 * m) / t) +
        "%. Khối lượng dung môi là " +
        (t - m) +
        " g.",
      { "cp-c": "", "cp-mct": m, "cp-mdd": t },
      "c-percent",
    ),
  ),
  ...grid([0.01, 0.025, 0.05, 0.1, 0.2], [0.1, 0.2, 0.25, 0.5, 1]).map(
    ([n, v]) =>
      example(
        "Nồng độ mol",
        n + " mol trong " + v * 1000 + " mL",
        "Đổi thể tích thành " + v + " L. C = n/V = " + fmt(n / v) + " M.",
        { "cm-c": "", "cm-n": n, "cm-v": v },
        "c-molar",
      ),
  ),
  ...grid([0.2, 0.5, 1, 2], [10, 20, 25, 50], [2, 4, 5, 10]).map(([c, v, k]) =>
    example(
      "Pha loãng",
      c + " M · " + v + " mL · pha loãng " + k + " lần",
      "Bảo toàn số mol. C₂ = " +
        fmt(c / k) +
        " M, V₂ = " +
        v * k +
        " mL là thể tích cuối.",
      { "dl-v2": "", "dl-c1": c, "dl-v1": v, "dl-c2": c / k },
      "dilution",
    ),
  ),
];

for (const [c,v] of grid([.02,.05,.1,.2,.5],[.025,.05,.1,.25,.5])) {
  const n=Number((c*v).toPrecision(6));
  rows.push(
    example("Tìm số mol", "C = "+c+" M · V = "+v*1000+" mL", "n = C × V = "+n+" mol khi V tính bằng lít.",
      {"cm-n":"","cm-v":v,"cm-c":c},"c-molar"),
    example("Tìm thể tích", "Có "+n+" mol · C = "+c+" M", "V = n/C = "+v+" L, tương đương "+v*1000+" mL.",
      {"cm-n":n,"cm-v":"","cm-c":c},"c-molar")
  );
}
for (const [percent,total] of grid([.9,2,5,8,10,12],[50,100,200,250,500])) {
  const mass=Number((percent*total/100).toPrecision(6));
  rows.push(
    example("Tìm khối lượng chất tan", total+" g dung dịch "+percent+"%", "m chất tan = C% × m dung dịch / 100 = "+mass+" g.",
      {"cp-mct":"","cp-mdd":total,"cp-c":percent},"c-percent"),
    example("Tìm khối lượng dung dịch", mass+" g chất tan · C% = "+percent+"%", "m dung dịch = 100 × m chất tan / C% = "+total+" g.",
      {"cp-mct":mass,"cp-mdd":"","cp-c":percent},"c-percent")
  );
}
for (const [c,v,k] of grid([.1,.2,.5,1],[100,250,500],[2,5,10])) {
  const c2=Number((c/k).toPrecision(6));
  rows.push(example("Thể tích dung dịch gốc", "Từ "+c+" M đến "+v+" mL ở "+c2+" M",
    "V₁ = C₂V₂/C₁ = "+fmt(v/k)+" mL. V₂ là thể tích dung dịch cuối.",
    {"dl-v1":"","dl-c1":c,"dl-v2":v,"dl-c2":c2},"dilution"));
}
