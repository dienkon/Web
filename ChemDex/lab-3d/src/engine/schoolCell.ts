import { findChemical } from '../data/chemicals';
import type { VesselState, SubstanceContent } from '../types/chemistry';
import { beerLambertBlendHex } from '../science/liquidOptics';

// The two textbook comparisons use only water, sucrose and NaCl. Avoid
// classifying an arbitrary unknown electrolyte from its molecular formula.
export function indicatorLamp(v: VesselState) {
  if (!v.contents.some((c) => c.moles > 1e-9) || v.isShattered || v.isSealed || v.schoolCell) return null;
  const sample = v.contents.filter((c) => c.moles > 1e-9 && (!c.location || c.location === 'bulk'));
  if (sample.some((c) => !['NaCl', 'NaCl (aq)', 'H2O', 'C12H22O11'].includes(c.formula))) return null;
  if (v.volume_ml <= 0) return false;
  if (v.volume_ml < v.capacity_ml * 0.07) return null;
  const salt = sample
    .filter((c) => c.phase === 'aq' && (c.formula === 'NaCl' || c.formula === 'NaCl (aq)'))
    .reduce((mol, c) => mol + c.moles, 0);
  return (salt * 1000) / v.volume_ml >= 0.001;
}

export type Electrolyte = 'CuSO4' | 'CuCl2';
export interface SchoolCell {
  electrolyte: Electrolyte;
  current_A: number;
  copper_g: number;
  gas_mol: number;
  charge_C: number;
}

export function connectCell(v: VesselState, electrolyte: Electrolyte): VesselState | null {
  if (
    v.isShattered ||
    v.type !== 'beaker' ||
    v.isSealed ||
    v.volume_ml < v.capacity_ml * 0.12 ||
    v.contents.some(
      (c) =>
        c.moles > 1e-10 &&
        c.formula !== electrolyte &&
        c.formula !== 'H2O' &&
        !(v.schoolCell && c.formula === 'H2SO4' && electrolyte === 'CuSO4'),
    ) ||
    !v.contents.some((c) => c.formula === electrolyte && c.phase === 'aq' && c.moles > 1e-10)
  )
    return null;
  if (v.schoolCell && v.schoolCell.electrolyte !== electrolyte) return null;
  return {
    ...v,
    schoolCell: { electrolyte, copper_g: 0, gas_mol: 0, charge_C: 0, ...v.schoolCell, current_A: 0.5 },
  };
}

// Ideal inert electrodes. Each mole of Cu takes two faradays. Stop at
// exhaustion of Cu(II), before competing reduction of water can begin.
export function stepSchoolCell(v: VesselState, dt: number): VesselState {
  const cell = v.schoolCell;
  if (!cell || !cell.current_A || !(dt > 0)) return v;
  const off = () => ({ ...v, schoolCell: { ...cell, current_A: 0 } });
  if (!connectCell(v, cell.electrolyte) || Math.abs(v.rotationZ ?? 0) > 0.05) return off();
  const sulfate = cell.electrolyte === 'CuSO4';
  const contents = v.contents.map((c) => ({ ...c }));
  const salt = contents.find((c) => c.formula === cell.electrolyte && c.moles > 1e-10)!;
  const water = contents.find((c) => c.formula === 'H2O' && c.phase === 'l');
  const faraday = 96485.33212;
  const extent = Math.min(
    (cell.current_A * dt) / (2 * faraday),
    salt.moles,
    sulfate ? (water?.moles ?? 0) : Infinity,
  );
  if (!(extent > 0)) return off();
  const consume = (c: SubstanceContent) => {
    const mass = c.mass_g * (extent / c.moles);
    c.mass_g -= mass;
    c.moles -= extent;
    if (c.phase === 'aq') c.concentration_M = (c.moles * 1000) / v.volume_ml;
    return mass;
  };
  const consumed = consume(salt) + (sulfate ? consume(water!) : 0);
  // Copper is carried on the removable cathode, outside the liquid inventory.
  const copper = extent * 63.546;
  const gas = sulfate ? 'O2' : 'Cl2';
  const gasMol = sulfate ? extent / 2 : extent;
  const gasMass = sulfate ? gasMol * 31.998 : consumed - copper;
  if (sulfate) {
    let acid = contents.find((c) => c.formula === 'H2SO4');
    if (!acid) {
      acid = { formula: 'H2SO4', phase: 'aq', state: 'aq', moles: 0, mass_g: 0 };
      contents.push(acid);
    }
    acid.moles += extent;
    acid.mass_g += consumed - copper - gasMass;
    acid.concentration_M = (acid.moles * 1000) / v.volume_ml;
  }
  const acidM = contents.find((c) => c.formula === 'H2SO4')?.concentration_M ?? 0;
  const stock = findChemical(cell.electrolyte);
  const relative = (salt.concentration_M ?? 0) / (stock.defaultConcentration ?? 1);
  const gasLedger = { ...v.escapedGas_g, [gas]: (v.escapedGas_g?.[gas] ?? 0) + gasMass };
  return {
    ...v,
    contents,
    mass_g: v.mass_g - copper - gasMass,
    escapedGas_g: gasLedger,
    substances: contents.filter((c) => c.moles > 1e-10).map((c) => c.formula),
    liquidColor: beerLambertBlendHex([{ hex: stock.color, weight: relative }]),
    ph: acidM ? -Math.log10(acidM + 10 ** -(stock.ph ?? 7)) : v.ph,
    schoolCell: {
      ...cell,
      charge_C: cell.charge_C + extent * 2 * faraday,
      copper_g: cell.copper_g + copper,
      gas_mol: cell.gas_mol + gasMol,
      current_A: salt.moles > 1e-10 ? cell.current_A : 0,
    },
  };
}
