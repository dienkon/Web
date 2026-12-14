export const title = "Độ hấp thụ và truyền qua";
export const description =
  "Ví dụ số theo Beer–Lambert trong vùng tuyến tính, bỏ qua tán xạ. Hệ số ε tại một bước sóng giả định.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = grid(
  [100, 250, 500, 1000, 2000],
  [0.2, 0.5, 1, 2],
  [0.00001, 0.00005, 0.0001, 0.0002, 0.0005],
).map(([e, l, c]) =>
  example(
    "Cuvet " + l + " cm",
    "ε = " + e + " L/(mol·cm) · C = " + c + " M",
    "A = εℓC = " +
      fmt(e * l * c) +
      ". Độ truyền qua T = 100 × 10⁻ᴬ ≈ " +
      fmt(100 * 10 ** (-e * l * c)) +
      "%.",
    { "bl-t": "", "bl-a": "", "bl-e": e, "bl-l": l, "bl-c": c },
  ),
);
