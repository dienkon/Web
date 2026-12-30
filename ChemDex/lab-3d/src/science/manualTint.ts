import type { VesselState, SubstanceContent } from '../types/chemistry';
import { availableInBulk, reagentPhase } from './reagentAvailability';
import { identifySpecies } from './speciesIdentity';

// SGK 12 p.132: after mixing, only unconsumed permanganate signals
// the endpoint. RGB interpolation is qualitative, not spectrophotometry.
export function permanganateEndpoint(contents: readonly SubstanceContent[], ml: number) {
  if (!(ml > 0) || !contents.some((c) => c.formula === 'Fe2(SO4)3' && availableInBulk(c))) return null;
  let acid = 0,
    ferrous = 0,
    permanganate = 0,
    manganese = 0;
  for (const c of contents) {
    if (!availableInBulk(c)) continue;
    const f = identifySpecies(c.formula).formula;
    if (f === 'H2O') continue;
    if (reagentPhase(c) !== 'aq') return null;
    if (f === 'H2SO4') acid += c.moles;
    else if (f === 'FeSO4') ferrous += c.moles;
    else if (f === 'KMnO4') permanganate += c.moles;
    else if (f === 'MnSO4') manganese += c.moles;
    else if (!['Fe2(SO4)3', 'K2SO4'].includes(f)) return null;
  }
  if (!acid || !manganese || ferrous > 1e-9) return null;
  const excess = (permanganate * 1000) / ml;
  const pink = Math.min(1, excess / 0.00008);
  const violet = 1 - Math.exp(-Math.max(0, excess - 0.00008) * 1100);
  return (
    '#' +
    [253, 250, 223]
      .map((x, i) => {
        const light = x + pink * ([250, 196, 212][i] - x);
        return Math.round(light + violet * ([115, 23, 141][i] - light))
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}
// Reversible colour changes are derived from the remaining solution, never
// stored as a dye or replayed as a new mass-consuming reaction on each tick.
export function manualTint(v: VesselState) {
  const endpoint = permanganateEndpoint(v.contents, v.volume_ml);
  if (endpoint) return endpoint;
  if (!(v.volume_ml > 0) || !v.contents.some((c) => c.formula === 'HCl (conc)')) return;
  let chloride = 0,
    copper = 0;
  for (const c of v.contents) {
    if (!availableInBulk(c) || reagentPhase(c) !== 'aq') continue;
    const f = identifySpecies(c.formula).formula;
    if (f === 'HCl') chloride += c.moles;
    else if (f === 'CuSO4') copper += c.moles;
    else if (!['NaCl', 'KI', 'KCl', 'NaI'].includes(f)) return;
  }
  if (chloride && copper) {
    // Qualitative aqua/chloro mixture, not a speciation measurement.
    const t = Math.min(1, (chloride * 1000) / v.volume_ml / 11, chloride / (4 * copper));
    const strength = 1 - Math.exp((-50000 * copper) / v.volume_ml);
    const left = t < 0.5 ? [47, 151, 244] : [64, 159, 94],
      right = t < 0.5 ? [64, 159, 94] : [231, 196, 45];
    return (
      '#' +
      [248, 250, 252]
        .map((x, i) =>
          Math.round(x + strength * (left[i] + (right[i] - left[i]) * (t < 0.5 ? t * 2 : t * 2 - 1) - x))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    );
  }
}
