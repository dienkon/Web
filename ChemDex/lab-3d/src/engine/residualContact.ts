import type { VesselState } from '../types/chemistry';
import type { ReactionProgram } from '../shared/programSchema';
import { sameMolecularFormula as same } from '../science/speciesIdentity';
import { availableInBulk } from '../science/reagentAvailability';

type Contents = VesselState['contents'];
type Contact = Pick<VesselState, 'residualContacts' | 'contents'>;

function amount(contents: Contents, formula: string) {
  return contents.reduce((n, row) => availableInBulk(row, 0) && same(row.formula, formula) ? n + row.moles : n, 0);
}

function solutes(inputs: string[]) {
  return inputs.filter(f => !same(f, 'H2O'));
}

function matches(a: string[], b: string[]) {
  return a.length === b.length && a.every(f => b.some(g => same(f, g)));
}

// An equilibrium can leave both reagents in the ledger. A spectator or
// solvent alone must not launch a second run through another resolver.
export function residualContact(vessel: Contact | undefined, inputs: string[], contents = vessel?.contents) {
  if (!vessel?.residualContacts?.length || !contents) return false;
  const pair = solutes(inputs);
  return vessel.residualContacts.some(old => matches(old, pair)
    && old.every(f => amount(contents, f) <= amount(vessel.contents, f) + 1e-12));
}

export function afterInflow(before: Contact, contents: Contents) {
  return before.residualContacts?.filter(old =>
    old.every(f => amount(contents, f) <= amount(before.contents, f) + 1e-12));
}

export function recordResidues(before: Contact, contents: Contents, reactions: string[][]) {
  const groups = afterInflow(before, contents) ?? [];
  for (const inputs of reactions) {
    const pair = solutes(inputs);
    if (pair.length >= 2 && pair.every(f => amount(contents, f) > 1e-12)
      && !groups.some(old => matches(old, pair))) groups.push(pair);
  }
  return groups.length ? groups : undefined;
}

export function programInputs(program: ReactionProgram) {
  if (program.id === 'luminol_chemiluminescence') return ['Luminol', 'H2O2'];
  if (program.chemistry.kinetics.model === 'heat_activated') return [];
  if (program.id === 'cuso4_nh3') return ['CuSO4', 'NH3'];
  return program.chemistry.species.filter(s => s.role === 'reactant' || s.role === 'catalyst').map(s => s.formula);
}
