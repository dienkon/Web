import { wetAssays, titrations, buretteProgram } from './wetProtocols';
import { dyeRanges } from '../../science/indicatorAppearance';
import { CHEMICAL_DATABASE } from '../../data/chemicals';
import { DROPPER_CAPACITY_ML, liquidDosePlan } from '../../handling/liquidDosePlan';
import { sameMolecularFormula, identifySpecies } from '../../science/speciesIdentity';
import type { SubstanceContent } from '../../types/chemistry';
import type { ReactionProgram } from '../../shared/programSchema';
import { createAutoSolidDose, type AutoSolidDose } from './autoSolid';
import { dropSchedule } from '../../handling/doseTiming';
import type { VerticalDropFlight } from '../../handling/dropFlight';

/** One finite packet keeps the source loss, airborne view and receiving event
 * on the same immutable path. Times use the experiment's absolute clock. */
export interface AutoLiquidDrop {
  volume_ml: number;
  mass_g: number;
  color: string;
  releaseAt: number;
  arrivalAt: number;
  flight: VerticalDropFlight;
  targetLocal: [number, number, number];
  contents: SubstanceContent[];
  arrived: boolean;
}

export interface AutoDonor {
  row: SubstanceContent;
  components: SubstanceContent[];
  color: string;
  remaining: number;
  totalMass_g: number;
  solutionVolume_ml: number;
  fraction: number;
  doseStartedAt?: number;
  dropStartedAt?: number;
  dropSchedule?: ReturnType<typeof dropSchedule>;
  dropFallHeight?: number;
  dropFlight?: VerticalDropFlight;
  liquidDrops?: AutoLiquidDrop[];
  doseMode: 'pour' | 'dropper' | 'burette';
  metering?: ReturnType<typeof buretteProgram>;
  solid?: AutoSolidDose;
}

export interface AutoDonorPlan {
  donors: AutoDonor[];
  /** No source material is synthesized by donor preparation. */
  addedWater_g: 0;
  /** Existing H2O redistributed into the prepared aqueous donors. */
  waterAllocated_g: number;
  /** Existing H2O remaining in its own finite donor after preparation. */
  freeWater_g: number;
}

const positive = (value: number | undefined) => Number.isFinite(value) && (value ?? 0) > 0;
function matchingStock(formula: string) {
  const identity = identifySpecies(formula);
  const candidates = CHEMICAL_DATABASE.filter(chemical => chemical.type === 'liquid'
    && positive(chemical.defaultConcentration) && sameMolecularFormula(chemical.formula, identity.formula));
  if (!candidates.length) return undefined;
  const graded = candidates.filter(candidate => identifySpecies(candidate.formula).concentration === identity.concentration);
  if (identity.concentration) return graded[0];
  const exact = candidates.find(candidate => candidate.formula.trim().toLowerCase() === formula.trim().toLowerCase());
  if (exact) return exact;
  const ungraded = graded.find(candidate => identifySpecies(candidate.formula).concentration === null);
  return ungraded ?? graded[0] ?? candidates[0];
}

function mergeContents(contents: readonly SubstanceContent[]) {
  const merged = new Map<string, SubstanceContent>();
  for (const row of contents) {
    if (!(row.mass_g > 1e-12 && row.moles > 1e-12)) continue;
    const identity = identifySpecies(row.formula);
    const key = `${identity.formula.toLowerCase()}|${identity.concentration ?? ''}|${row.phase ?? row.state ?? ''}`;
    const old = merged.get(key);
    if (old) {
      old.mass_g += row.mass_g;
      old.moles += row.moles;
    } else merged.set(key, { ...row });
  }
  return [...merged.values()];
}

/** Turn authored inventories into finite physical transfers without inventing solvent. */
export function automaticDonors(contents: readonly SubstanceContent[], program: ReactionProgram, assay = true): AutoDonorPlan {
  const rows = mergeContents(contents);
  const water = rows.find(row => sameMolecularFormula(row.formula, 'H2O') && (row.phase ?? row.state) === 'l');
  const preparations = rows.flatMap(row => {
    const phase = row.phase ?? row.state;
    if (phase !== 'aq' && !(phase === 'l' && !sameMolecularFormula(row.formula, 'H2O')
      && identifySpecies(row.formula).concentration === 'concentrated')) return [];
    const stock = matchingStock(row.formula);
    if (phase === 'l' && !stock) return [];
    return [{ row, stock }];
  });
  const preparedRows = new Set(preparations.map(item => item.row));
  const waterBudget_g = water?.mass_g ?? 0;
  const targets = preparations.map(({ row, stock }) => {
    // Prepared dilute indicator solutions and reagent, separate from
    // catalog concentrates. Their carrier comes from the same water budget.
    const concentration_M = dyeRanges[program.id]
      ? row.formula === 'Phenolphthalein' ? .001 : ['NaOH','HCl'].includes(row.formula) ? .2 : .0001
      : program.id === 'hcl_caoh2' && row.formula === 'Ca(OH)2'
      ? .01 : stock?.defaultConcentration ?? (positive(row.concentration_M) ? row.concentration_M : 0.1);
    const density_g_ml = stock?.density ?? 1;
    const targetVolume_ml = row.moles / concentration_M * 1000;
    const targetCarrier_g = Math.max(0, targetVolume_ml * density_g_ml - row.mass_g);
    const color = stock?.color ?? program.chemistry.species.find(species => sameMolecularFormula(species.formula, row.formula))?.colorHex ?? '#e2f1fc';
    return { row, stock, concentration_M, density_g_ml, targetVolume_ml, targetCarrier_g, color };
  });
  const requestedWater_g = targets.reduce((sum, item) => sum + item.targetCarrier_g, 0);
  const allocation = requestedWater_g > waterBudget_g && requestedWater_g > 0 ? waterBudget_g / requestedWater_g : 1;
  let allocatedWater_g = 0;
  const donors: AutoDonor[] = [];

  for (const item of targets) {
    const carrierWater_g = item.targetCarrier_g * allocation;
    allocatedWater_g += carrierWater_g;
    const carrier = carrierWater_g > 1e-12 ? { formula: 'H2O', phase: 'l', mass_g: carrierWater_g,
      moles: carrierWater_g / 18.015 } : undefined;
    const totalMass_g = item.row.mass_g + carrierWater_g;
    const solutionVolume_ml = totalMass_g / item.density_g_ml;
    const row = { ...item.row, concentration_M: solutionVolume_ml > 0 ? item.row.moles / (solutionVolume_ml / 1000) : undefined };
    donors.push({ row, components: [row, ...(carrier ? [carrier] : [])], color: item.color,
      remaining: totalMass_g, totalMass_g, solutionVolume_ml, fraction: 0,
      doseMode: liquidDosePlan(solutionVolume_ml).mode });
  }

  for (const row of rows) {
    const phase = row.phase ?? row.state;
    if (preparedRows.has(row)) continue;
    if (phase === 'l' && sameMolecularFormula(row.formula, 'H2O')) {
      const freeWater_g = Math.max(0, row.mass_g - allocatedWater_g);
      if (freeWater_g > 1e-12) {
        const freeWater = { ...row, mass_g: freeWater_g, moles: freeWater_g / 18.015 };
        donors.push({ row: freeWater, components: [freeWater], color: '#e2f1fc', remaining: freeWater_g,
          totalMass_g: freeWater_g, solutionVolume_ml: freeWater_g, fraction: 0,
          doseMode: liquidDosePlan(freeWater_g).mode });
      }
      continue;
    }
    const stock = phase === 'l' ? matchingStock(row.formula) : undefined;
    const density = stock?.density ?? 1;
    const solutionVolume_ml = phase === 'l' ? row.mass_g / density : 0;
    const color = stock?.color ?? program.chemistry.species.find(species => sameMolecularFormula(species.formula, row.formula))?.colorHex
      ?? CHEMICAL_DATABASE.find(chemical => chemical.type === 'solid' && sameMolecularFormula(chemical.formula, row.formula))?.color ?? '#e2f1fc';
    donors.push({ row, components: [row], color, remaining: row.mass_g, totalMass_g: row.mass_g,
      solutionVolume_ml, fraction: 0,
      doseMode: phase === 's' || phase === 'g' ? 'pour' : liquidDosePlan(solutionVolume_ml).mode,
      ...(phase === 's' ? { solid: createAutoSolidDose(row.formula, row.mass_g) } : {}) });
  }

  // Landolt: prepare the indicator with bisulfite before starting the
  // clock. Adding starch last would detect iodine that already accumulated.
  if (program.id === 'iodine_clock') {
    const rank = ['NaHSO3', 'Starch', 'KIO3'];
    donors.sort((a, b) => rank.indexOf(a.row.formula) - rank.indexOf(b.row.formula));
  }
  if (program.id === 'cuo_h2so4_dissolve') {
    const index = donors.findIndex(d => d.row.formula === 'CuO');
    const stock = donors[index];
    // Three separately weighed virtual portions. The last crosses equivalence.
    donors.splice(index, 1, ...[.4, .4, .3].map(f => {
      const row = { ...stock.row, mass_g: stock.row.mass_g*f, moles: stock.row.moles*f };
      return { ...stock, row, components: [row], totalMass_g: row.mass_g, remaining: row.mass_g,
        solid: createAutoSolidDose(row.formula, row.mass_g) };
    }));
  }
  // Direct aluminate path. Adding base to the salt instead would pass
  // through the precipitation regime before hydroxide became excessive.
  if (program.id === 'alcl3_naoh_excess' || program.id === 'al2so43_naoh_excess')
    donors.sort((a,b) => Number(b.row.formula === 'NaOH') - Number(a.row.formula === 'NaOH'));
  // The medium must already be acidic when the oxidant reaches Fe(II).
  // The halogen displacement and iodine reduction start with the sample.
  const addLast: Record<string,string> = {
    feso4_kmno4_h2so4: 'KMnO4', k2cr2o7_feso4: 'K2Cr2O7',
    cl2_kbr: 'Cl2', kbr_cl2: 'Cl2', ki_cl2: 'Cl2', br2_ki: 'Br2', na2s2o3_i2: 'Na2S2O3',
  };
  const permanganate = program.id === 'kmno4_na2c2o4_titration' || program.id === 'kmno4_oxalic';
  if (permanganate) donors.sort((a,b)=>Number(a.row.formula==='KMnO4')-Number(b.row.formula==='KMnO4'));
  const finalReagent = addLast[program.id];
  if (finalReagent) donors.sort((a,b) => Number(a.row.formula === finalReagent) - Number(b.row.formula === finalReagent));
  // Separate an initial pipette charge from the remaining stock. Both
  // aliquots retain the same molarity and their share of the carrier water.
  const lastSolution = donors.filter(d => d.row.phase === 'aq').at(-1);
  const reagent = program.chemistry.ionPair ? program.chemistry.species[1].formula
    : assay && wetAssays.has(program.id) ? lastSolution?.row.formula
    : finalReagent ? finalReagent : program.id === 'fecl3_kscn' ? 'KSCN' : program.id === 'cuso4_nh3' ? 'NH3'
    : ['cuso4_naoh', 'fecl3_naoh', 'alcl3_naoh'].includes(program.id) ? 'NaOH' : null;
  const index = donors.findIndex(d => d.row.formula === reagent && d.row.phase === 'aq');
  const stock = donors[index];
  if (stock && stock.solutionVolume_ml > DROPPER_CAPACITY_ML) {
    const aliquot = (volume: number): AutoDonor => {
      const ratio = volume / stock.solutionVolume_ml;
      const components = stock.components.map(c => ({ ...c, mass_g: c.mass_g * ratio, moles: c.moles * ratio,
        ...(c.initialMoles !== undefined ? { initialMoles: c.initialMoles * ratio } : {}) }));
      const mass = stock.totalMass_g * ratio;
      return { ...stock, components, row: components[0], totalMass_g: mass, remaining: mass,
        solutionVolume_ml: volume, doseMode: liquidDosePlan(volume).mode };
    };
    donors.splice(index, 1, aliquot(DROPPER_CAPACITY_ML), aliquot(stock.solutionVolume_ml - DROPPER_CAPACITY_ML));
  }

  if (titrations.has(program.id) || program.id==='kmno4_na2c2o4_titration') {
    const base = lastSolution!;
    base.doseMode = 'burette';
    base.metering = buretteProgram(base);
  }
  const order = (donor: AutoDonor) => donor.row.phase === 'l' && sameMolecularFormula(donor.row.formula, 'H2O') ? 0
    : donor.row.phase === 'g' ? 2 : 1;
  return { donors: donors.sort((a, b) => order(a) - order(b)), addedWater_g: 0,
    waterAllocated_g: allocatedWater_g, freeWater_g: Math.max(0, waterBudget_g - allocatedWater_g) };
}
