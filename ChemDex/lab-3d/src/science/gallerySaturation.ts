import type { ReactionProgram } from '../shared/programSchema';
import type { SubstanceContent } from '../types/chemistry';
import { availableReagent, REAGENT_AMOUNT_THRESHOLD_MOL } from './reagentAvailability';
import { CARBONATE_CONSTANTS_25C } from './carbonateEquilibrium';
import { AQUEOUS_CONSTANTS_25C } from './aqueousTemperature';
import { bruciteKsp } from './magnesiumHydroxidePrecipitation';
import { copperHydroxideKsp } from './copperHydroxidePrecipitation';
import { ferricHydroxideKsp } from './ferricHydroxidePrecipitation';

// Reference solids at 25 °C. The binary gallery uses molarity as an activity
// approximation. No redissolution, mixed solids or crystal-water inventory.
// https://www2.chem.wisc.edu/deptfiles/genchem/tables/KspTable.htm
// SrF2: https://www.chem.tamu.edu/class/majors/chem102h/chem/Topic_6I%20-%20Solubility%20Equilibria.pdf
export const galleryKsp25: Readonly<Record<string, number>> = {
  AgCl: 1.8e-10, AgBr: 3.3e-13, BaSO4: 1.1e-10, SrSO4: 2.8e-7, PbSO4: 1.8e-8,
  CaF2: 3.9e-11, SrF2: 2.8e-9, BaF2: 1.7e-6, MgF2: 6.4e-9,
  BaCrO4: 2e-10, SrCrO4: 3.6e-5,
  CaCO3: CARBONATE_CONSTANTS_25C.calciteKsp, Ag2CO3: 8.1e-12, MnCO3: 1.8e-11, SrCO3: 9.4e-10, BaCO3: 8.1e-9,
  'Cu(OH)2': copperHydroxideKsp(25)!, 'Fe(OH)3': ferricHydroxideKsp(25)!, 'Mg(OH)2': bruciteKsp(25)!,
  'Fe(OH)2': 7.9e-15, 'Ni(OH)2': 2.8e-16, 'Co(OH)2': 2.5e-16, 'Zn(OH)2': 4.5e-17,
  // Oxalate formula units, NTU general chemistry reference, table p.2.
  // https://teaching.ch.ntu.edu.tw/gclab/eng/wp-content/uploads/E-A05_Solubility-Product-Constants.pdf
  CuC2O4: 3e-8, FeC2O4: 2e-7, NiC2O4: 1e-7, CoC2O4: 4e-6, ZnC2O4: 2e-9,
  CaC2O4: 1e-9, SrC2O4: 5e-8, BaC2O4: 2e-8,
  // Fresh alpha forms for NiS/CoS, not the less soluble beta forms.
  // https://openstax.org/books/chemistry-atoms-first-2e/pages/j-solubility-products
  Ag2S: 1.6e-49, FeS: 3.7e-19, NiS: 4e-20, CoS: 5e-22, CuS: 8.5e-45,
};

// Cumulative hydrolysis constants M + j H2O = M(OH)j + j H+.
// WATEQ4F, with cobalt from MINTEQ v4. Mononuclear species only.
// https://github.com/phreeqc-dev/phreeqc3/tree/master/database
const hydrolysis: Record<string, number[]> = {
  'Fe(3+)': [10 ** -2.19, 10 ** -5.67, 10 ** -12.56, 10 ** -21.6],
  'Fe(2+)': [10 ** -9.5, 10 ** -20.57, 1e-31],
  'Cu(2+)': [1e-8, 10 ** -13.68, 10 ** -26.9, 10 ** -39.6],
  'Mg(2+)': [10 ** -11.44], 'Mn(2+)': [10 ** -10.59, 0, 10 ** -34.8],
  'Zn(2+)': [10 ** -8.96, 10 ** -16.9, 10 ** -28.4, 10 ** -41.2],
  'Co(2+)': [10 ** -9.697, 10 ** -18.794, 10 ** -31.491, 10 ** -46.288],
  'Ni(2+)': [10 ** -9.86, 1e-19, 1e-30],
  'Ag(+)': [1e-12, 1e-24], 'Ca(2+)': [10 ** -12.78],
  'Sr(2+)': [10 ** -13.29], 'Ba(2+)': [10 ** -13.47],
};

// https://openstax.org/books/chemistry/pages/h-ionization-constants-of-weak-acids
const diprotic: Record<string, { ka1: number; ka2: number }> = {
  'CO3(2-)': CARBONATE_CONSTANTS_25C, 'C2O4(2-)': { ka1: 6e-2, ka2: 6.1e-5 },
  'S(2-)': { ka1: 8.9e-8, ka2: 1e-19 },
};

type IonPair = NonNullable<ReactionProgram['chemistry']['ionPair']>;
/** Proton balance at a fixed extent. Unreactive counterion charges cancel
 * against the parent salts. Hydrolysis releases H+, protonation consumes it.
 * This is a closed aqueous approximation without metal-ligand complexes. */
function freeIons(pair: IonPair, metal: number, base: number) {
  const acid = diprotic[pair.anion];
  if (!acid && pair.anion !== 'OH(-)') return { cation_M: metal, anion_M: base, ph: null, residual_M: null };
  const k = hydrolysis[pair.cation] ?? [];
  const k1 = k[0] ?? 0, k2 = k[1] ?? 0, k3 = k[2] ?? 0, k4 = k[3] ?? 0;
  let lo = -16, hi = 1, logH = 0, residual = 0, free = 0, anion = 0;
  for (let i = 0; i < 44; i++) {
    logH = (lo + hi) / 2;
    const h = 10 ** logH, oh = AQUEOUS_CONSTANTS_25C.waterKw / h;
    const r1 = k1 / h, r2 = k2 / (h * h), r3 = k3 / (h * h * h), r4 = k4 / (h * h * h * h);
    free = metal / (1 + r1 + r2 + r3 + r4);
    const released = free * (r1 + 2*r2 + 3*r3 + 4*r4);
    let consumed = base;
    if (acid) {
      const mono = h / acid.ka2, neutral = mono * h / acid.ka1;
      anion = base / (1 + mono + neutral);
      consumed = anion * (mono + 2 * neutral);
    } else anion = oh;
    residual = h + consumed - oh - released;
    if (residual > 0) hi = logH;
    else lo = logH;
  }
  return { cation_M: free, anion_M: anion, ph: -logH, residual_M: residual };
}

export function gallerySaturation(program: ReactionProgram, rows: readonly SubstanceContent[], volume_ml: number) {
  const pair = program.chemistry.ionPair;
  if (!pair || !(volume_ml > 0) || !Number.isFinite(volume_ml)) return null;
  const [left, right, solid] = program.chemistry.species;
  if (!left || !right || solid?.phase !== 's') return null;
  const ksp = galleryKsp25[solid.formula];
  if (!ksp) return null;
  const liters = volume_ml / 1000;
  const available = (salt: typeof left) => rows.reduce((sum, row) =>
    sum + (availableReagent(row, salt.formula, 'aq', 0) ? row.moles : 0), 0) / salt.coeff;
  const leftExtent = available(left), rightExtent = available(right);
  const m = pair.cationCount, n = pair.anionCount;
  const scale = solid.coeff / liters;
  const totalMetal_M = leftExtent * m * scale, totalBase_M = rightExtent * n * scale;
  const ions = freeIons(pair, totalMetal_M, totalBase_M);
  const q = ions.cation_M ** m * ions.anion_M ** n;
  const belowResolution = Math.min(leftExtent * left.coeff, rightExtent * right.coeff) <= REAGENT_AMOUNT_THRESHOLD_MOL;
  return { ksp, q, ...ions, totalMetal_M, totalBase_M, leftExtent, rightExtent, m, n, scale, belowResolution };
}

/** Forward precipitation only. The returned extent uses the molecular
 * equation as written. Re-evaluate free ions after every trial withdrawal. */
export function galleryExtent(program: ReactionProgram, rows: readonly SubstanceContent[], volume_ml: number) {
  const state = gallerySaturation(program, rows, volume_ml);
  if (!state) return null;
  const { ksp, q, leftExtent, rightExtent, m, n, scale } = state;
  if (state.belowResolution || q <= ksp * (1 + 1e-10)) return 0;
  let low = 0, high = Math.min(leftExtent, rightExtent);
  for (let i = 0; i < 52; i++) {
    const x = (low + high) / 2;
    const ions = freeIons(program.chemistry.ionPair!, (leftExtent - x) * m * scale, (rightExtent - x) * n * scale);
    if (ions.cation_M ** m * ions.anion_M ** n > ksp) low = x;
    else high = x;
  }
  return low;
}
