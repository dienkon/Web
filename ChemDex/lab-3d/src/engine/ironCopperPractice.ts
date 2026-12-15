import type { VesselState } from '../types/chemistry';
import { attachedMetalMassForRow, metalDepositCarrierFormula } from '../science/metalSurfaceAppearance';
import { sameMolecularFormula } from '../science/speciesIdentity';
import { computeMolarMass } from './ledger';
import type { ExperimentDifficultyMode, StepValidationResult } from './experimentEngine';

export const IRON_COPPER_PRACTICE = {
  id: 'single_displacement_copper', receiverId: 'beaker_1',
  volume_ml: 30, concentration_M: 0.1, ironStock: 'Fe (nail)', ironTarget_g: 0.5,
} as const;

export interface IronCopperPracticeReceipt {
  sampleRevision: number;
  enteredIron_g: number;
}

const COPPER_MOL = IRON_COPPER_PRACTICE.volume_ml / 1000 * IRON_COPPER_PRACTICE.concentration_M;
const COPPER_MOLAR_MASS = computeMolarMass('Cu');
const IRON_MOLAR_MASS = computeMolarMass('Fe');
const MOLE_TOLERANCE = COPPER_MOL * 0.01;

export function ironCopperReceipt(vessel?: VesselState): IronCopperPracticeReceipt | undefined {
  if (vessel?.id !== IRON_COPPER_PRACTICE.receiverId || vessel.isShattered || vessel.isSealed) return;
  if (vessel.ironCopperPractice?.sampleRevision === (vessel.effectSampleRevision ?? 0)) return vessel.ironCopperPractice;
}

function inventory(vessel?: VesselState) {
  let copperIon = 0, copperSolid = 0, ironIon = 0, ironSolid = 0, attached_g = 0, foreign = false;
  for (const row of vessel?.contents ?? []) {
    if (row.moles <= 1e-10) continue;
    const phase = row.phase ?? row.state;
    if (sameMolecularFormula(row.formula, 'H2O')) continue;
    if (row.location && row.location !== 'bulk') { foreign = true; continue; }
    if (phase === 'aq' && sameMolecularFormula(row.formula, 'CuSO4')) copperIon += row.moles;
    else if (phase === 'aq' && sameMolecularFormula(row.formula, 'FeSO4')) ironIon += row.moles;
    else if (phase === 's' && sameMolecularFormula(row.formula, 'Fe')) ironSolid += row.moles;
    else if (phase === 's' && sameMolecularFormula(row.formula, 'Cu')) {
      copperSolid += row.moles;
      if (row.depositCarrierId && row.depositionReactionId === 'fe_cuso4'
        && sameMolecularFormula(metalDepositCarrierFormula(row) ?? '', 'Fe')) {
        attached_g += attachedMetalMassForRow(vessel!, row);
      } else if (row.depositionReactionId !== 'fe_cuso4') foreign = true;
    } else foreign = true;
  }
  return { copperIon, copperSolid, ironIon, ironSolid, attached_g, foreign };
}

function isPrepared(vessel: VesselState | undefined, contents: ReturnType<typeof inventory>) {
  return !!vessel && !contents.foreign && contents.ironSolid === 0 && contents.ironIon === 0 && contents.copperSolid === 0
    && Math.abs(contents.copperIon - COPPER_MOL) <= MOLE_TOLERANCE
    && Math.abs(vessel.volume_ml - IRON_COPPER_PRACTICE.volume_ml) <= 0.25;
}

/** Reload the extent of this dose from conserved copper, including detached
 * deposit. Resetting to zero would re-run the fast initial plating stage. */
export function ironCopperConversion(vessel: VesselState): number {
  const { copperIon, copperSolid, ironIon, ironSolid, foreign } = inventory(vessel);
  const consumed = Math.min(copperSolid, ironIon);
  const capacity = consumed + Math.min(copperIon, ironSolid);
  return !foreign && consumed > 0 && capacity > consumed ? consumed / capacity : 0;
}

export function hasPreparedIronCopperReactants(vessel: VesselState): boolean {
  if (!(ironCopperReceipt(vessel)?.enteredIron_g ?? 0)) return false;
  const { copperIon, ironSolid, foreign } = inventory(vessel);
  return !foreign && copperIon > 0 && ironSolid > 0;
}

export function recordIronCopperDose(original: VesselState, dosed: VesselState, formula: string, entered_g: number): VesselState {
  const receipt = ironCopperReceipt(original);
  if (!receipt || !sameMolecularFormula(formula, 'Fe') || !Number.isFinite(entered_g) || entered_g <= 0
    || (receipt.enteredIron_g === 0 && !isPrepared(original, inventory(original)))) return dosed;
  return { ...dosed, ironCopperPractice: { ...receipt, enteredIron_g: receipt.enteredIron_g + entered_g } };
}

export function assessIronCopper(vessel: VesselState | undefined, mode: ExperimentDifficultyMode, dosing = false) {
  const receipt = ironCopperReceipt(vessel);
  const contents = inventory(receipt ? vessel : undefined);
  const entered = receipt?.enteredIron_g ?? 0;
  const target = IRON_COPPER_PRACTICE.ironTarget_g;
  const tolerance = mode === 'guided' ? 0.05 : mode === 'standard' ? 0.02 : 0.01;
  const doseError = Math.abs(entered - target);
  const prepared = !!receipt && (entered > 0 || isPrepared(vessel, contents));
  const massConsistent = !contents.foreign && Math.abs((contents.copperIon + contents.copperSolid) - COPPER_MOL) <= MOLE_TOLERANCE
    && Math.abs(contents.ironIon + contents.ironSolid - entered / IRON_MOLAR_MASS) <= MOLE_TOLERANCE
    && Math.abs(contents.ironIon - contents.copperSolid) <= MOLE_TOLERANCE;
  const dosed = prepared && entered > 0 && doseError <= tolerance + 1e-10 && massConsistent && !dosing;
  const targetCopper_g = COPPER_MOL * COPPER_MOLAR_MASS;
  const coated = dosed && contents.attached_g >= targetCopper_g * 0.95;
  const steps: StepValidationResult[] = [
    { isValid: prepared, progress: prepared ? 1 : 0,
      message_en: 'Set up the prepared copper sulfate sample.', message_vi: 'Bày mẫu dung dịch copper sulfate đã chuẩn bị.' },
    { isValid: dosed, progress: Math.min(1, entered / target), currentValue: entered, targetValue: target,
      toleranceError: Number(doseError.toFixed(3)), isWithinTolerance: dosed,
      message_en: 'Deliver the indicated iron mass into the prepared beaker.', message_vi: 'Thêm đúng khối lượng iron vào cốc đã bày.' },
    { isValid: coated, progress: Math.min(1, contents.attached_g / targetCopper_g),
      message_en: contents.foreign ? 'The sample contains material outside this reaction. Prepare a new sample.'
        : 'Watch copper build up on the iron after it touches the solution.',
      message_vi: contents.foreign ? 'Mẫu có vật chất ngoài phản ứng của bài. Hãy bày lại mẫu.'
        : 'Quan sát lớp đồng tăng dần sau khi iron tiếp xúc với dung dịch.' },
  ];
  return { steps, tolerance, metrics: {
    ironCopperDose_g: Number(entered.toFixed(6)),
    ironCopperDoseTarget_g: target,
    ironCopperDoseError_g: Number(doseError.toFixed(6)),
    ironCopperAttached_g: Number(contents.attached_g.toFixed(6)),
    ironCopperTarget_g: Number(targetCopper_g.toFixed(6)),
    ironCopperReleased_g: Number(Math.max(0, contents.copperSolid * COPPER_MOLAR_MASS - contents.attached_g).toFixed(6)),
    ironCopperRemainingCu_mmol: Number((contents.copperIon * 1000).toFixed(6)),
  } };
}
