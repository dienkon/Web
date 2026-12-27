import { IRON_COMPLEX, ironEquilibrium, ironTint } from './indicatorExperiments';
import type { SubstanceContent } from '../types/chemistry';
import { identifySpecies } from './speciesIdentity';

/** Alpha compositing approximation, not Beer–Lambert absorption. Clear stocks
 * must reveal submerged solids. Particle scattering increases opacity using
 * suspended mass, independently of whether any sediment remains on the floor.
 */
export function liquidOpacity(hex: string, turbidity: number, surface = false): number {
  const rgb = /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) : [1, 1, 1];
  const chroma = Math.max(...rgb) - Math.min(...rgb);
  const absorption = Math.max(chroma, 1 - Math.max(...rgb));
  const clear = (surface ? 0.18 : 0.12) + absorption * 0.65;
  const scattering = Math.min(1, Math.max(0, Number.isFinite(turbidity) ? turbidity : 0));
  return clear + (0.96 - clear) * scattering;
}

/** Match color weights to the same alpha budget. Mixing opaque white water
 * into a pigment and then reducing alpha dilutes its chroma twice. This is
 * an alpha-compositing approximation, not measured spectral scattering. */
export function suspensionColorWeight(hex: string, turbidity: number, surface = false): number {
  const fraction = Math.min(1, Math.max(0, Number.isFinite(turbidity) ? turbidity : 0));
  const total = liquidOpacity(hex, fraction, surface);
  return total > 0 ? 0.96 * fraction / total : 0;
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}

function parseHexLinearRgb(hex: string): [number, number, number] {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return [1, 1, 1];
  return [
    srgbToLinear(parseInt(hex.slice(1, 3), 16) / 255),
    srgbToLinear(parseInt(hex.slice(3, 5), 16) / 255),
    srgbToLinear(parseInt(hex.slice(5, 7), 16) / 255),
  ];
}

/**
 * Beer–Lambert subtractive spectral blending across multiple dissolved chromophores:
 *   T_lambda = 10^(- sum_i A_{i,lambda} * w_i * pathLength_cm)
 * Preserves exact hex identity when a single chromophore has weight = 1 and pathLength_cm = 1,
 * while mixing yellow (absorbs blue) + blue (absorbs red) into vibrant emerald green!
 */
export function beerLambertBlendHex(
  chromophores: ReadonlyArray<{ hex: string; weight: number }>,
  pathLength_cm = 1.0,
): string {
  const valid = chromophores.filter(c => Number.isFinite(c.weight) && c.weight > 1e-6);
  if (valid.length === 0) return '#f8fafc';
  if (valid.length === 1 && Math.abs(valid[0].weight * pathLength_cm - 1.0) < 1e-6 && /^#[0-9a-f]{6}$/i.test(valid[0].hex)) {
    return valid[0].hex.toLowerCase();
  }

  let absorbR = 0;
  let absorbG = 0;
  let absorbB = 0;
  const path = Math.max(0.05, pathLength_cm);

  for (const { hex, weight } of valid) {
    const [lr, lg, lb] = parseHexLinearRgb(hex);
    const scale = weight * path;
    absorbR += -Math.log10(Math.max(0.008, lr)) * scale;
    absorbG += -Math.log10(Math.max(0.008, lg)) * scale;
    absorbB += -Math.log10(Math.max(0.008, lb)) * scale;
  }

  const tr = Math.pow(10, -absorbR);
  const tg = Math.pow(10, -absorbG);
  const tb = Math.pow(10, -absorbB);

  const r8 = Math.round(linearToSrgb(tr) * 255);
  const g8 = Math.round(linearToSrgb(tg) * 255);
  const b8 = Math.round(linearToSrgb(tb) * 255);
  return `#${r8.toString(16).padStart(2, '0')}${g8.toString(16).padStart(2, '0')}${b8.toString(16).padStart(2, '0')}`;
}

/** Canonical 0.1 M reference colors for dissolved aqueous chromophores. */
const AQUEOUS_CHROMOPHORE_REF: Record<string, { hex: string; refMolarity: number }> = {
  CuSO4: { hex: '#38bdf8', refMolarity: 0.10 },
  'Cu(NO3)2': { hex: '#38bdf8', refMolarity: 0.10 },
  CuCl2: { hex: '#0ea5e9', refMolarity: 0.10 },
  FeCl3: { hex: '#facc15', refMolarity: 0.08 },
  'Fe2(SO4)3': { hex: '#fde047', refMolarity: 0.05 },
  'Fe(NO3)3': { hex: '#fef08a', refMolarity: 0.08 },
  FeSO4: { hex: '#86efac', refMolarity: 0.15 },
  FeCl2: { hex: '#86efac', refMolarity: 0.15 },
  NiSO4: { hex: '#4ade80', refMolarity: 0.12 },
  NiCl2: { hex: '#4ade80', refMolarity: 0.12 },
  CoCl2: { hex: '#f472b6', refMolarity: 0.10 },
  'Co(NO3)2': { hex: '#f472b6', refMolarity: 0.10 },
  K2CrO4: { hex: '#facc15', refMolarity: 0.04 },
  Na2CrO4: { hex: '#facc15', refMolarity: 0.04 },
  K2Cr2O7: { hex: '#ea580c', refMolarity: 0.025 },
  Na2Cr2O7: { hex: '#ea580c', refMolarity: 0.025 },
  KMnO4: { hex: '#701a75', refMolarity: 0.004 },
  'Fe(SCN)3': { hex: '#881337', refMolarity: 0.005 },
  '[Fe(SCN)]Cl2': { hex: '#a6081d', refMolarity: 0.016 },
  '[Fe(SCN)]2+': { hex: '#881337', refMolarity: 0.005 },
  '[Cu(NH3)4]SO4': { hex: '#1d4ed8', refMolarity: 0.03 },
  '[Cu(NH3)4]2+': { hex: '#1d4ed8', refMolarity: 0.03 },
  I2: { hex: '#b45309', refMolarity: 0.005 },
  Br2: { hex: '#d97706', refMolarity: 0.02 },
};

/**
 * Computes subtractive Beer–Lambert color when 2+ distinct colored aqueous chromophores
 * coexist in the same bulk aqueous phase (e.g. FeCl3 yellow + CuSO4 blue -> emerald green).
 * Returns `null` for 0 or 1 chromophore so single-species callers preserve their exact appearance.
 */
export function multiChromophoreBeerLambertColor(
  contents: readonly SubstanceContent[],
  volume_ml: number,
): string | null {
  if (!(volume_ml > 0) || !Number.isFinite(volume_ml)) return null;
  const liters = volume_ml / 1000;
  const active = new Map<string, { hex: string; weight: number }>();

  for (const item of contents) {
    if (item.location && item.location !== 'bulk') continue;
    if (item.liquidLayer === 'organic') continue;
    if (!Number.isFinite(item.moles) || item.moles <= 1e-9) continue;
    const id = identifySpecies(item.formula);
    const phase = item.phase ?? id.phase;
    if (phase !== 'aq') continue;
    const spec = AQUEOUS_CHROMOPHORE_REF[id.formula] ?? AQUEOUS_CHROMOPHORE_REF[item.formula];
    if (!spec) continue;
    const molarity = item.moles / liters;
    const weight = Math.min(2.5, molarity / spec.refMolarity);
    const prev = active.get(spec.hex);
    if (prev) prev.weight += weight;
    else active.set(spec.hex, { hex: spec.hex, weight });
  }

  if (active.size < 2) return null;
  // The generic mixture scale made the classroom FeSCN complex nearly
  // invisible under the residual ferric chloride. Match both chemistry paths.
  if (contents.some(item => item.formula === IRON_COMPLEX && item.moles > 0)) {
    const sample = { contents: [...contents], volume_ml };
    if (ironEquilibrium(sample)) return ironTint(sample);
  }
  return beerLambertBlendHex([...active.values()], 1.0);
}
