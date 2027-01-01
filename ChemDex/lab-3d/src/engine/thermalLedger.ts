import type { VesselState } from '../types/chemistry';
import type { ReactionProgram } from '../shared/programSchema';
import { applyProgramToLedger } from './ledger';
import { sameMolecularFormula } from '../science/speciesIdentity';
import { applyThermalEnergy } from './thermalState';
import { ensureHeadspaceReference, gasPressurePatch } from './headspacePressure';
import { projectAqueousSolution } from './aqueousProjection';
import { reconcileReplayGas } from './replayGasBoundary';
import { stepLandoltLedger } from './landoltClockLedger';
import { partitionDryStock } from '../physical/stockLiquidContact';
import { applyCopperAmmoniaLedger } from './copperAmmoniaLedger';
import { allocateStockConsumption } from '../physical/stockConsumption';

/** Replay composition from the reaction baseline, but add only heat not already
 * delivered. The current temperature includes external heating and cooling.
 * Historical solvent loss is removed before applying the new heat packet. */
export function applyProgramWithThermalSinks(program: ReactionProgram, baseline: VesselState, current: VesselState, extent: number, elapsed_s = 0): Partial<VesselState> {
  if (program.id === 'iodine_clock') return stepLandoltLedger(current, elapsed_s)?.patch ?? {};
  if (program.id === 'cuso4_nh3' && partitionDryStock(current).inertContents.some(row => sameMolecularFormula(row.formula, 'Cu(OH)2'))) {
    // Changing which stock is immersed changes the coupled equilibrium's
    // participating Cu pool. Advance that present pool incrementally; replaying
    // the old whole-pool endpoint could dissolve or resurrect a lifted solid.
    if (!(elapsed_s > 0) || !(extent > 0)) return {};
    const fraction = -Math.expm1(-Math.LN2 * elapsed_s / program.chemistry.kinetics.halfTime_s);
    const result = applyCopperAmmoniaLedger(current, fraction);
    return result ? applyLedgerWithThermalSinks(result, current, current, elapsed_s) : {};
  }
  // Replay describes already accepted extent. The progress integrator gates
  // NEW extent by current temperature; cooling must not undo accepted matter.
  // A cold outflow baseline must also remain replayable after reheating.
  const result = applyProgramToLedger(program, baseline, extent, { deferThermal: true,
    stockContactVessel: current,
    equilibriumTemperature_c: current.temperature_c,
    conditionTemperature_c: Math.max(baseline.temperature_c, current.temperature_c,
      program.chemistry.conditions?.minTemp_c ?? -Infinity) });
  return applyLedgerWithThermalSinks(result, baseline, current, elapsed_s, program.id);
}

/** Shared by program replay and staged native chemistry. Composition and total
 * reaction heat are cumulative; only the new heat packet reaches the sample. */
export function applyLedgerWithThermalSinks(result: Partial<VesselState>, baseline: VesselState, current: VesselState, elapsed_s = 0, programId?: string): Partial<VesselState> {
  baseline = ensureHeadspaceReference(baseline);
  const gasBoundary = reconcileReplayGas(result, baseline, current);
  if (!gasBoundary) return { ...current, contents: current.contents.map(c => ({ ...c })), gasReplayBlocked: true };
  result = { ...result, ...gasBoundary };
  const returnedWater = (current.wallCondensation?.returned_g ?? 0) - (baseline.wallCondensation?.returned_g ?? 0)
    + (current.condensateReceived_g ?? 0) - (baseline.condensateReceived_g ?? 0);
  const netLostWater = (current.evaporated_ml ?? 0) - (baseline.evaporated_ml ?? 0) - returnedWater;
  const lostWater = Math.max(0, netLostWater);
  const suppliedWater = Math.max(0, -netLostWater);
  const entries = result.contents ?? baseline.contents;
  const liquidWater = entries.filter(item => sameMolecularFormula(item.formula, 'H2O') && item.phase !== 'g');
  const available = liquidWater.reduce((sum, item) => sum + item.mass_g, 0);
  const removed = Math.min(lostWater, available);
  const retained = available > 0 ? Math.max(0, 1 - removed / available) : 0;
  const waterEntries = new Set(liquidWater);
  const contents = entries.map(item => {
    if (waterEntries.has(item)) return { ...item, mass_g: item.mass_g * retained, moles: item.moles * retained };
    return { ...item, ...(item.phase === 'aq' && current.volume_ml > 0 ? { concentration_M: item.moles / (current.volume_ml / 1000) } : {}) };
  });
  if (suppliedWater > 0) {
    const liquid = contents.find(item => sameMolecularFormula(item.formula, 'H2O') && item.phase === 'l');
    if (liquid) { liquid.mass_g += suppliedWater; liquid.moles += suppliedWater / 18.015; }
    else contents.push({ formula: 'H2O', phase: 'l', mass_g: suppliedWater, moles: suppliedWater / 18.015 });
  }
  const targetHeat = result.programHeatApplied_J ?? current.programHeatApplied_J ?? baseline.programHeatApplied_J ?? 0;
  const previousHeat = current.programHeatApplied_J ?? baseline.programHeatApplied_J ?? 0;
  const inventory = { ...current, ...result, contents,
    stockMotion: result.stockMotion ?? allocateStockConsumption(current, contents),
    temperature_c: current.temperature_c, volume_ml: current.volume_ml, evaporated_ml: current.evaporated_ml,
    thermalVaporEnthalpy_J: current.thermalVaporEnthalpy_J,
    thermalVaporSensibleEnthalpy_J: current.thermalVaporSensibleEnthalpy_J,
    mass_g: Math.max(0, (result.mass_g ?? baseline.mass_g) - removed + suppliedWater) };
  // Binary peroxide: interpolate the original stock's apparent solute
  // volume down to zero as it reacts. The water pool already includes
  // product and any net evaporation. This avoids a last-frame level jump
  // when the pure-water volume model takes over. No thermal expansion.
  if (programId === 'h2o2_mno2' && baseline.volume_ml > 0
    && baseline.contents.every(c => !c.mass_g || c.phase === 's' || c.phase === 'g'
      || (c.phase === 'l' && sameMolecularFormula(c.formula, 'H2O'))
      || (c.phase === 'aq' && sameMolecularFormula(c.formula, 'H2O2')))) {
    const initialSolute = baseline.contents.reduce((sum,c) => sum + (c.phase === 'aq' ? c.mass_g : 0), 0);
    const initialWater = baseline.contents.reduce((sum,c) => sum + (c.phase === 'l' ? c.mass_g : 0), 0);
    const solute = contents.reduce((sum,c) => sum + (c.phase === 'aq' ? c.mass_g : 0), 0);
    if (initialSolute > 0 && solute < initialSolute && initialWater <= baseline.volume_ml) {
      inventory.volume_ml = available - removed + suppliedWater + (baseline.volume_ml - initialWater) * solute / initialSolute;
      for (const c of contents) if (c.phase === 'aq' && inventory.volume_ml > 0)
        c.concentration_M = c.moles * 1000 / inventory.volume_ml;
    }
  }
  const thermal = applyThermalEnergy(inventory, targetHeat - previousHeat, elapsed_s);
  const projected = { ...inventory, ...thermal, sealedHeadspace: current.sealedHeadspace ?? baseline.sealedHeadspace };
  return { ...result, ...thermal, stockMotion: inventory.stockMotion, ph: projected.ph, phModel: projected.phModel,
    phReferenceTemperature_c: projected.phReferenceTemperature_c,
    ...projectAqueousSolution(projected), programHeatApplied_J: targetHeat,
    gasReplayBlocked: false,
    ...gasPressurePatch(projected) };
}
