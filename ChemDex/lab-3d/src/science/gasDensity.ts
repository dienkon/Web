/**
 * Gas density & buoyancy helper for laboratory gas delivery apparatus.
 * Compares gas molar mass against dry air (M_air ≈ 28.97 g/mol) to choose
 * the textbook-accurate delivery method:
 *  - Submerged bubbling when the receiving vessel holds liquid
 *  - Deep bottom delivery (downward displacement of heavy gas) when M >= 28.97
 *  - Upturned upper delivery (buoyant light gas rising) when M < 28.97
 */

export const AIR_MOLAR_MASS_G_MOL = 28.97;
export const STANDARD_GAS_MOLAR_VOLUME_ML = 24465.4; // 25 °C, 1 atm (R·T/P in mL/mol)

export type GasDeliveryMode = 'bubble_submerged' | 'downward_heavy' | 'upward_light';

export interface GasCylinderMeta {
  cylinderColor: string;
  collarColor: string;
  plumeColor: string;
  plumeOpacity: number;
  relativeDensity: number; // d(gas/air) = M / 28.97
  densityClass: 'light' | 'heavy';
  method_vi: string;
  method_en: string;
}

const CYLINDER_STYLES: Record<string, { cylinder: string; collar: string; plume: string; opacity: number }> = {
  H2: { cylinder: '#dc2626', collar: '#fca5a5', plume: '#e2e8f0', opacity: 0.24 },
  CH4: { cylinder: '#b91c1c', collar: '#fdba74', plume: '#e2e8f0', opacity: 0.22 },
  C2H2: { cylinder: '#991b1b', collar: '#fde047', plume: '#f1f5f9', opacity: 0.24 },
  C2H4: { cylinder: '#be123c', collar: '#fda4af', plume: '#f1f5f9', opacity: 0.22 },
  NH3: { cylinder: '#0d9488', collar: '#fde047', plume: '#e0f2fe', opacity: 0.30 },
  O2: { cylinder: '#0284c7', collar: '#e0f2fe', plume: '#e0f2fe', opacity: 0.20 },
  H2S: { cylinder: '#78350f', collar: '#facc15', plume: '#fef9c3', opacity: 0.26 },
  HCl: { cylinder: '#d97706', collar: '#fef08a', plume: '#f8fafc', opacity: 0.38 },
  CO2: { cylinder: '#475569', collar: '#cbd5e1', plume: '#e2e8f0', opacity: 0.28 },
  NO2: { cylinder: '#9a3412', collar: '#fb923c', plume: '#c2410c', opacity: 0.62 },
  SO2: { cylinder: '#ca8a04', collar: '#fef08a', plume: '#fef3c7', opacity: 0.30 },
  Cl2: { cylinder: '#65a30d', collar: '#d9f99d', plume: '#bef264', opacity: 0.56 },
};

export function normalizeGasKey(formula: string): string {
  return formula.replace(/\s*\(g\)\s*/gi, '').trim();
}

export function relativeGasDensity(molarMass: number): number {
  return Math.max(0.05, molarMass / AIR_MOLAR_MASS_G_MOL);
}

export function getGasDeliveryMode(molarMass: number, vesselLiquidVolume_ml: number): GasDeliveryMode {
  if (vesselLiquidVolume_ml > 1.0) return 'bubble_submerged';
  return molarMass < AIR_MOLAR_MASS_G_MOL ? 'upward_light' : 'downward_heavy';
}

export function getGasCylinderMeta(formula: string, molarMass: number, vesselLiquidVolume_ml = 0): GasCylinderMeta {
  const key = normalizeGasKey(formula);
  const style = CYLINDER_STYLES[key] ?? {
    cylinder: '#334155',
    collar: '#94a3b8',
    plume: '#e2e8f0',
    opacity: 0.26,
  };
  const d = relativeGasDensity(molarMass);
  const densityClass: 'light' | 'heavy' = molarMass < AIR_MOLAR_MASS_G_MOL ? 'light' : 'heavy';
  const mode = getGasDeliveryMode(molarMass, vesselLiquidVolume_ml);

  const method_vi = mode === 'bubble_submerged'
    ? `Sục ống dẫn khí ngập trong dung dịch (d/kk = ${d.toFixed(2)})`
    : mode === 'downward_heavy'
      ? `Nặng hơn không khí (d = ${d.toFixed(2)}) · Ống dẫn sâu xuống đáy bình`
      : `Nhẹ hơn không khí (d = ${d.toFixed(2)}) · Đầu ống hướng lên trên`;

  const method_en = mode === 'bubble_submerged'
    ? `Submerged gas sparging into liquid (d/air = ${d.toFixed(2)})`
    : mode === 'downward_heavy'
      ? `Denser than air (d = ${d.toFixed(2)}) · Deep bottom delivery`
      : `Lighter than air (d = ${d.toFixed(2)}) · Upward delivery`;

  return {
    cylinderColor: style.cylinder,
    collarColor: style.collar,
    plumeColor: style.plume,
    plumeOpacity: style.opacity,
    relativeDensity: d,
    densityClass,
    method_vi,
    method_en,
  };
}
