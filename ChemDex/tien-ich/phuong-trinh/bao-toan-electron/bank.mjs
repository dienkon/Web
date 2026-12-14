export const title = "Quy đổi Fe và O";
export const description =
  "Bài tập số học theo giả thiết Fe về +3, O có số oxi hóa −2, sản phẩm khử duy nhất. Dùng Fe = 56 và O = 16.";
import { grid, fmt, example } from "../../../src/sampleGrid.mjs";
export const rows = grid(
  [
    ["NO", 3, "HNO3"],
    ["NO2", 1, "HNO3"],
    ["N2O", 8, "HNO3"],
    ["N2", 10, "HNO3"],
    ["SO2", 2, "H2SO4"],
  ],
  [0.05, 0.1, 0.15, 0.2, 0.25],
  [0.25, 0.5, 0.75, 1, 1.25],
).map(([[gas, k, acid], x, ratio]) => {
  const y = x * ratio,
    ne = 3 * x - 2 * y,
    m = 56 * x + 16 * y;
  return example(
    gas + " nhận " + k + "e",
    fmt(m) + " g hỗn hợp · " + fmt(ne / k) + " mol " + gas,
    "56x + 16y = " +
      fmt(m) +
      " và 3x − 2y = " +
      fmt(ne) +
      ". Suy ra n(Fe) = " +
      x +
      " mol, n(O) = " +
      fmt(y) +
      " mol.",
    {
      "qd-mass": fmt(m),
      "qd-product": [gas, k, acid].join("|"),
      "qd-gas-unit": "mol",
      "qd-gas-val": fmt(ne / k),
    },
  );
});
