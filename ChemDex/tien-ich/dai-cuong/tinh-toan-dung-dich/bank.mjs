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
