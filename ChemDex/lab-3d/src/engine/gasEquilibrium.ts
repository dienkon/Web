// Closed, ideal gas samples. Volumes in mL and amounts in mmol.
// Equilibrium constants from the references in docs/research/sgk-10-12.vi.md.
// Relaxation times and optical attenuation are illustrative.
export type GasMode = 'iodine' | 'thermal' | 'compression';
export type GasSample = {
  volume: number;
  temperature: number;
  target: number;
  // I2 or NO2, depending on the experiment
  colored: number;
};
export const iodineTotal = 1; // mmol I2 equivalents in 10 mL
export const nitrogenTotal = 1.2; // mmol NO2 equivalents
export function nitrogenKc(celsius: number) {
  const kelvin = 273.15 + celsius;
  // Kp(T) from van 't Hoff, then Kc = Kp RT for 2 NO2 -> N2O4.
  return ((215 * kelvin) / 298.15) * Math.exp((57000 / 8.314) * (1 / kelvin - 1 / 298.15));
}
export function equilibriumAmount(mode: GasMode, sample: GasSample) {
  if (mode === 'iodine') return (2 * iodineTotal) / (2 + Math.sqrt(50));
  // c + 2 Kc c² = total / volume. Positive root in stable form.
  return (
    (2 * nitrogenTotal) /
    (1 + Math.sqrt(1 + (8 * nitrogenKc(sample.temperature) * nitrogenTotal) / sample.volume))
  );
}
export function initialSamples(mode: GasMode) {
  const sample = { volume: 50, temperature: 25, target: 25, colored: 0 };
  if (mode === 'iodine') {
    const hot = { ...sample, volume: 10, temperature: 445, target: 445 };
    return [{ ...hot, colored: iodineTotal }, hot];
  }
  sample.colored = equilibriumAmount(mode, sample);
  return mode === 'thermal' ? [sample, { ...sample }, { ...sample }] : [sample];
}
export function advanceGas(mode: GasMode, s: GasSample, dt: number) {
  if (!(dt > 0) || !Number.isFinite(dt)) return s;
  const approach = (value: number, target: number, tau: number) =>
    Math.abs(value - target) < 1e-6 ? target : target + (value - target) * Math.exp(-dt / tau);
  const temperature = approach(s.temperature, s.target, 1.4);
  const colored = approach(
    s.colored,
    equilibriumAmount(mode, { ...s, temperature }),
    mode === 'iodine' ? 2.4 : 1.3,
  );
  return colored === s.colored && temperature === s.temperature ? s : { ...s, colored, temperature };
}
export function gasOpacity(mode: GasMode, s: GasSample) {
  return -Math.expm1((-(mode === 'iodine' ? 21 : 76) * s.colored) / s.volume);
}
