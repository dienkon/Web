import type { SubstanceContent } from '../types/chemistry';
import { silverChlorideKsp } from './silverChloridePrecipitation';

// Ideal net dissolution at 25 °C. Ksp * beta2 for AgCl(s) + 2 NH3(aq)
// ⇌ [Ag(NH3)2]+ + Cl− (OpenStax Chemistry, Coupled Equilibria).
// Fixed reference temperature, no activity or acid/base correction. This
// bounds forward dissolution only. AgBr and AgI need different equilibria.
const K = silverChlorideKsp(25)! * 1.7e7;

export function silverAmmoniaExtent(contents: readonly SubstanceContent[]): number | null {
  let solid = 0,
    ligand = 0,
    complex = 0,
    chloride = 0;
  for (const item of contents) {
    if (item.moles <= 1e-12 || (item.location && item.location !== 'bulk')) continue;
    if (!Number.isFinite(item.moles)) return null;
    const phase = item.phase ?? item.state;
    if (phase === 's' && item.formula === 'AgCl') {
      solid += item.moles;
      continue;
    }
    if (item.formula === 'H2O') continue;
    if (phase !== 'aq') return null;
    switch (item.formula) {
      case 'NH3':
      case 'NH3 (aq)':
        ligand += item.moles;
        break;
      case '[Ag(NH3)2]Cl':
        complex += item.moles;
        chloride += item.moles;
        break;
      case 'AgCl':
      case 'NaCl':
      case 'NaCl (aq)':
      case 'KCl':
        chloride += item.moles;
        break;
      case 'NaNO3':
      case 'KNO3':
      case 'AgNO3':
        break;
      default:
        return null;
    }
  }
  // Equal powers of volume cancel. The quotient increases monotonically
  // over the physical interval. Keep any complex from previous additions.
  const residual = (x: number) => (complex + x) * (chloride + x) - K * (ligand - 2 * x) ** 2;
  let lo = 0,
    hi = Math.min(solid, ligand / 2);
  if (hi <= 1e-12 || residual(0) >= 0) return 0;
  if (residual(hi) <= 0) return hi;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (residual(mid) < 0) lo = mid;
    else hi = mid;
  }
  return lo < 1e-12 ? 0 : lo;
}
