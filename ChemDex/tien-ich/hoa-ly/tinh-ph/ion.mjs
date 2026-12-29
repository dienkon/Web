// Monoprotic solute at 25 °C. x is H3O+ for an acid, OH- for a base.
// Charge balance: x = Kw/x + C/(1 + x/K). Strong solutes have K → ∞.
export function dominantIon(c, k = Infinity) {
  if (!(Number.isFinite(c) && c > 0 && k > 0)) return NaN;
  const upper = c / 2 + Math.hypot(c / 2, 1e-7);
  if (k === Infinity) return upper;
  // Bisect in log space so a very small K still converges for large C.
  let lo = -7, hi = Math.log10(upper);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const x = 10 ** mid;
    const dissociated = x > k ? c * k / x / (1 + k / x) : c / (1 + x / k);
    if (x - 1e-14 / x < dissociated) lo = mid;
    else hi = mid;
  }
  return 10 ** ((lo + hi) / 2);
}
