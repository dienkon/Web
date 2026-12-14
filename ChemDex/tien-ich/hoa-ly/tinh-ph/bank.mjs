export const title = "Thang pH và hệ đệm";
export const description =
  "Bài tính mô phỏng ở 25 °C, lấy pKw = 14. Dùng nồng độ thay hoạt độ và bỏ qua sự tự ion hóa của nước trong các mẫu axit, bazơ.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = [
  ...grid(["acid", "base"], [1, 2, 3, 4, 5], [1, 2, 5]).map(([kind, k, m]) => {
    const c = Number((m * 10 ** -k).toPrecision(3)),
      acid = kind === "acid";
    return example(
      acid ? "Axit mạnh" : "Bazơ mạnh",
      (acid ? "HCl" : "NaOH") + " · " + c + " M",
      (acid ? "pH = −log C" : "pH = 14 + log C") +
        " ≈ " +
        fmt(acid ? -Math.log10(c) : 14 + Math.log10(c)),
      { "ph-strong-c": c },
      "strong",
      "calcStrong",
      ["strongType", kind],
    );
  }),
  ...grid(
    ["acid", "base"],
    [0.01, 0.05, 0.1, 0.2],
    [1e-4, 1e-5, 1e-6, 1e-7],
  ).map(([kind, c, k]) => {
    const x = (Math.sqrt(k * k + 4 * c * k) - k) / 2;
    return example(
      kind === "acid" ? "Axit yếu" : "Bazơ yếu",
      "C = " + c + " M · K = " + k,
      "Giải x² = K(C − x). Nồng độ ion x ≈ " +
        fmt(x) +
        " M, pH ≈ " +
        fmt(kind === "acid" ? -Math.log10(x) : 14 + Math.log10(x)),
      { "ph-weak-c": c, "ph-weak-k": k },
      "weak",
      "calcWeak",
      ["weakType", kind],
    );
  }),
  ...grid([3, 4, 5, 6, 7, 8, 9], [0.01, 0.05, 0.1, 0.2, 1]).map(([k, b]) =>
    example(
      "Hệ đệm",
      "pKa = " + k + " · [A⁻]/[HA] = " + fmt(b / 0.1),
      "Henderson–Hasselbalch · pH ≈ pKa + log([A⁻]/[HA]) = " +
        fmt(k + Math.log10(b / 0.1)),
      { "ph-buf-pka": k, "ph-buf-salt": b, "ph-buf-acid": 0.1 },
      "buffer",
      "calcBuffer",
    ),
  ),
];
