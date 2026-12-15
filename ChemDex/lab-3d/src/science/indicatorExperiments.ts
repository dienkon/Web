import type { SubstanceContent, VesselState } from '../types/chemistry';
import { bulkMoles } from './benchObservation';

export const INDIGO = 'C16H8N2Na2O8S2';
export const IRON_COMPLEX = '[Fe(SCN)]Cl2';
type Sample = Pick<VesselState, 'contents' | 'volume_ml'>;
const clear = '#f8fafc';
const bulk = (r: SubstanceContent) => !r.location || r.location === 'bulk';
const dissolved = (r: SubstanceContent) => bulk(r) && (r.phase ?? r.state) === 'aq' && r.moles > 1e-12;
function tint(a: string, b: string, q: number) {
  const x = Math.min(1, Math.max(0, q));
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - x) + parseInt(b.slice(i, i + 2), 16) * x)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

// Optical state of the dye follows its liquid row when a sample is transferred.
// 0, 0.5 and 1 denote reduced, intermediate and oxidized colour respectively.
// Time-lapse footage supports the order, not absolute chemical rate constants.
const trafficSpecies = new Set([INDIGO, 'H2O', 'C6H12O6 (aq)', 'C6H12O6', 'NaOH', 'KOH', 'KCl', 'NaCl']);
export function trafficState(sample: Sample) {
  if (sample.volume_ml <= 0 || !sample.contents.some((r) => r.formula === INDIGO && dissolved(r))) return null;
  let dye = 0,
    oxidation = 0,
    glucose = 0,
    base = 0;
  for (const r of sample.contents) {
    if (!bulk(r) || r.moles <= 1e-12 || r.formula === 'H2O') continue;
    if (!trafficSpecies.has(r.formula) || !dissolved(r)) return null;
    if (r.formula === INDIGO) {
      dye += r.moles;
      oxidation += r.moles * (r.indigoOxidation ?? 1);
    } else if (r.formula === 'NaOH' || r.formula === 'KOH') base += r.moles;
    else if (r.formula.startsWith('C6H12O6')) glucose += r.moles;
  }
  if (!dye) return null;
  const liters = sample.volume_ml / 1000;
  return { fraction: oxidation / dye, dye_M: dye / liters, glucose_M: glucose / liters, base_M: base / liters };
}

export function stepTrafficLight(v: VesselState, dt: number, agitation: number): Partial<VesselState> | null {
  const mix = trafficState(v);
  if (!mix || v.isShattered || dt <= 0 || !Number.isFinite(dt)) return null;
  const active = mix.glucose_M > 0 && mix.base_M > 0.001;
  // Only an open sample exchanges oxygen with the room. A sealed sample
  // is not given an unlimited air supply by an external stirring command.
  const air = v.isSealed ? 0 : Math.max(0, Math.min(1, agitation));
  const reduction = (Math.min(1, mix.glucose_M / 0.08) * Math.min(1, mix.base_M / 0.04)) / 19;
  const rate = active ? 1.45 * air - reduction : 0;
  const fraction = Math.max(0, Math.min(1, mix.fraction + dt * rate));
  const hue = !active
    ? '#244aa5'
    : fraction < 0.48
      ? tint('#edac22', '#b31721', fraction / 0.48)
      : fraction < 0.74
        ? tint('#b31721', '#663225', (fraction - 0.48) / 0.26)
        : tint('#663225', '#408323', (fraction - 0.74) / 0.26);
  const liquidColor = tint(clear, hue, 1 - Math.exp(-mix.dye_M * 16500));
  if (Math.abs(fraction - mix.fraction) < 1e-10 && liquidColor === v.liquidColor) return null;
  return {
    liquidColor,
    contents: v.contents.map((r) => (r.formula === INDIGO && dissolved(r) ? { ...r, indigoOxidation: fraction } : r)),
  };
}

// Fe(III) + SCN− ⇌ FeSCN²⁺. Conditional classroom value at 25 °C,
// ERIC ED477268 p.85. Only for the simple chloride/thiocyanate system.
const IRON_K = 138;
const ironSpecies = new Set(['FeCl3', 'KSCN', 'KCl', IRON_COMPLEX]);
export function ironEquilibrium(v: Sample) {
  if (!(v.volume_ml > 0) || !v.contents.some((c) => c.formula === IRON_COMPLEX || c.formula === 'KSCN')) return null;
  for (const row of v.contents) {
    if (!bulk(row) || row.moles <= 1e-12 || row.formula === 'H2O') continue;
    if (!dissolved(row) || !ironSpecies.has(row.formula)) return null;
  }
  const mol = (s: string) => bulkMoles(v, s, 'aq');
  const complex = mol(IRON_COMPLEX),
    iron = mol('FeCl3') + complex,
    ligand = mol('KSCN') + complex;
  if (!(iron > 0 && ligand > 0)) return null;
  const b = iron + ligand + v.volume_ml / (1000 * IRON_K);
  const target = (2 * iron * ligand) / (b + Math.sqrt(Math.max(0, b * b - 4 * iron * ligand)));
  const delta = Math.max(-mol('KCl'), target - complex);
  return { complex, iron, ligand, delta: Math.abs(delta) < 1e-12 ? 0 : delta };
}

export function ironTint(v: Sample) {
  const n = bulkMoles(v, IRON_COMPLEX, 'aq');
  if (!n || v.volume_ml <= 0) return null;
  const strength = (n * 1000) / v.volume_ml;
  return tint(clear, '#880e1d', 1 - Math.exp(-4600 * strength));
}

// Repartition the two analytical salts and their products in either direction
// after dilution. Return no changes to solids, trapped material or other systems.
export function projectIronEquilibrium(v: VesselState): Partial<VesselState> | null {
  const eq = ironEquilibrium(v);
  if (!eq) return null;
  const { delta } = eq;
  if (!delta) {
    const color = ironTint(v);
    return color && color !== v.liquidColor ? { liquidColor: color } : null;
  }
  const [src, dest] =
    delta > 0
      ? [
          ['FeCl3', 'KSCN'],
          [IRON_COMPLEX, 'KCl'],
        ]
      : [
          [IRON_COMPLEX, 'KCl'],
          ['FeCl3', 'KSCN'],
        ];
  const amount = Math.abs(delta);
  const contents = v.contents.map((r) => ({ ...r }));
  let mass = 0;
  for (const name of src) {
    let left = amount;
    for (const r of contents) {
      if (r.formula !== name || !dissolved(r)) continue;
      const take = Math.min(r.moles, left),
        grams = (r.mass_g * take) / r.moles;
      mass += grams;
      r.moles -= take;
      r.mass_g -= grams;
      r.concentration_M = (1000 * r.moles) / v.volume_ml;
      left -= take;
      if (left <= 1e-15) break;
    }
    if (left > 1e-12) return null;
  }
  // Distribute the exact withdrawn mass despite rounded stock molar masses.
  const shares = delta > 0 ? [184.83, 74.55] : [162.2, 97.18];
  dest.forEach((formula, i) => {
    let r = contents.find((c) => c.formula === formula && bulk(c) && c.phase === 'aq');
    if (!r) {
      r = { formula, moles: 0, mass_g: 0, phase: 'aq' };
      contents.push(r);
    }
    r.moles += amount;
    r.mass_g += (mass * shares[i]) / (shares[0] + shares[1]);
    r.concentration_M = (1000 * r.moles) / v.volume_ml;
  });
  return {
    contents,
    substances: Array.from(new Set(contents.filter((c) => c.moles > 1e-12).map((c) => c.formula))),
    liquidColor: ironTint({ ...v, contents }) ?? clear,
  };
}
