import type { VesselState } from '../types/chemistry';
import { availableReagent } from '../science/reagentAvailability';
import { contourRadius, liquidLevelForVolume, vesselInterior } from '../science/vesselDimensions';
import { computeMolarMass } from './ledger';

const glassTypes = new Set([
  'beaker',
  'test_tube',
  'flask',
  'cylinder',
  'watch_glass',
  'volumetric_flask',
  'petri_dish',
]);
export const GLASS_BANDS = 36;
export type GlassEtch = { bands: number[]; silica_g: number; highWaterY: number };

// A finite illustrative surface film, not a prediction of wall lifetime.
// Aqueous silica-equivalent pathway: SiO2 + 6 HF -> H2SiF6 + 2 H2O.
// https://www.osti.gov/servlets/purl/962799
const FILM_G_CM2 = 0.00008;
const silica = computeMolarMass('SiO2');
const water = computeMolarMass('H2O');

export function hasGlassContact(v: VesselState) {
  return (
    !v.isShattered &&
    v.volume_ml > 0 &&
    v.capacity_ml > 0 &&
    glassTypes.has(v.type) &&
    v.contents.some((c) => c.formula.startsWith('HF') && availableReagent(c, 'HF', 'aq')) &&
    v.contents.some((c) => availableReagent(c, 'H2O', 'l'))
  );
}

export function etchGlass(v: VesselState, dt: number): VesselState {
  if (!Number.isFinite(dt) || dt <= 0 || !hasGlassContact(v)) return v;
  // An upright waterline is not a credible boundary during a tilted pour.
  const q = v.physicalMotion?.rotation;
  if (Math.abs(v.rotationZ ?? 0) > 0.01 || (q && q[0] ** 2 + q[2] ** 2 > 0.000025)) return v;
  const available = v.contents.filter((c) => availableReagent(c, 'HF', 'aq'));
  const moles = available.reduce((n, c) => n + c.moles, 0);
  const sample = vesselInterior(v.type);
  const level = liquidLevelForVolume(v.type, v.volume_ml, v.capacity_ml);
  const height = sample.height / GLASS_BANDS;
  const cm = Math.cbrt(v.capacity_ml / sample.volume);
  const previous = v.glassEtch;
  const bands = Array.from({ length: GLASS_BANDS }, (_, i) => previous?.bands[i] ?? 0);
  const exposure = -Math.expm1(-dt * Math.min(1, (1000 * moles) / v.volume_ml) * 0.32);
  let requested = 0;
  const progress = bands.map((prior, i) => {
    const y = sample.floorY + i * height,
      top = y + height;
    const wet = Math.min(1, Math.max(0, (level - y) / height));
    if (!wet || prior >= wet) return 0;
    const r0 = contourRadius(sample.points, y),
      r1 = contourRadius(sample.points, top);
    const area = Math.PI * cm * cm * ((r0 + r1) * Math.hypot(height, r1 - r0) + (i === 0 ? r0 * r0 : 0));
    const change = (wet - prior) * exposure;
    requested += change * area * FILM_G_CM2;
    return change;
  });
  if (!(requested > 1e-11)) return v;
  const loss = Math.min((moles * silica) / 6, requested);
  const extent = loss / silica;
  const fraction = Math.min(1, (6 * extent) / moles);
  let spent = 0;
  const contents = v.contents.map((c) => {
    if (!available.includes(c)) return { ...c };
    spent += c.mass_g * fraction;
    const remaining = c.moles * (1 - fraction);
    return {
      ...c,
      mass_g: c.mass_g * (1 - fraction),
      moles: remaining,
      concentration_M: (remaining * 1000) / v.volume_ml,
    };
  });
  function add(formula: string, phase: 'l' | 'aq', amount: number, grams: number) {
    let row = contents.find((c) => availableReagent(c, formula, phase, 0));
    if (!row) {
      row = { formula, phase, moles: 0, mass_g: 0 };
      contents.push(row);
    }
    row.moles += amount;
    row.mass_g += grams;
    if (phase === 'aq') row.concentration_M = (row.moles * 1000) / v.volume_ml;
  }
  // Keep the dilute-solution volume fixed. Assign the inventory's rounded
  // molecular mass remainder to the aqueous product, never to a gas sink.
  add('H2O', 'l', 2 * extent, 2 * extent * water);
  add('H2SiF6', 'aq', extent, spent + loss - 2 * extent * water);
  return {
    ...v,
    contents,
    mass_g: v.mass_g + loss,
    density_g_ml: (v.mass_g + loss) / v.volume_ml,
    substances: v.substances.includes('H2SiF6') ? v.substances : [...v.substances, 'H2SiF6'],
    glassEtch: {
      bands: bands.map((prior, i) => prior + (progress[i] * loss) / requested),
      silica_g: (previous?.silica_g ?? 0) + loss,
      highWaterY: Math.max(previous?.highWaterY ?? sample.floorY, level),
    },
  };
}
