import type { VesselState } from '../types/chemistry';
import { captureHeadspace, gasPressurePatch, isFreeHeadspaceGas } from './headspacePressure';
import { computeMolarMass } from './ledger';
import { sameMolecularFormula } from '../science/speciesIdentity';

export function supportsGasCollection(v?: VesselState) {
  return (
    !!v &&
    !v.isShattered &&
    !v.isSealed &&
    !v.isLocked &&
    !v.studioProgramId &&
    !v.id.startsWith('lesson_vessel_') &&
    v.capacity_ml > 0 &&
    ['beaker', 'flask', 'test_tube', 'cylinder'].includes(v.type)
  );
}

export function emptyGasReceiver(v?: VesselState) {
  return (
    !!v &&
    supportsGasCollection(v) &&
    v.volume_ml === 0 &&
    v.mass_g <= 1e-10 &&
    !v.contents.some((c) => c.moles > 1e-12 || c.mass_g > 1e-10)
  );
}

export function prepareGasReceiver(v: VesselState): VesselState {
  const ready = {
    ...v,
    gasCollector: true,
    gasProbe: undefined,
    probeAir: undefined,
    isSealed: true,
    sealedHeadspace: captureHeadspace(v),
  };
  return { ...ready, ...gasPressurePatch(ready) };
}

// An ideal sample chamber displaces the initial background gas mole-for-mole.
// No water contact, gas mixing loss, compression or secondary reactions modeled.
// Count the actual outgoing pulse once, including mixtures and the final fraction.
export function collectPulse(source: VesselState, receiver: VesselState) {
  const space = receiver.sealedHeadspace,
    flux = source.gasFlux;
  if (
    !receiver.gasCollector ||
    !receiver.isSealed ||
    !space ||
    receiver.isShattered ||
    source.isSealed ||
    source.isShattered ||
    !flux ||
    !(flux.dt_s > 0) ||
    receiver.volume_ml > 0 ||
    receiver.contents.some((c) => c.moles > 0 && !isFreeHeadspaceGas(c))
  )
    return null;
  const incoming = Object.entries(flux.escaped_mol_s)
    .filter(([f, rate]) => !sameMolecularFormula(f, 'H2O') && Number.isFinite(rate) && rate > 0)
    .map(([formula, rate]) => ({ formula, mol: rate * flux.dt_s, mm: computeMolarMass(formula) }))
    .filter((g) => Number.isFinite(g.mm) && g.mm > 0);
  const offered = incoming.reduce((sum, g) => sum + g.mol, 0);
  const accepted = Math.min(offered, space.background_mol);
  if (!(accepted > 0) || !Number.isFinite(offered)) return null;
  const contents = receiver.contents.map((c) => ({ ...c }));
  let mass = 0;
  for (const g of incoming) {
    const moles = g.mol * (accepted / offered);
    const mass_g = moles * g.mm;
    mass += mass_g;
    const row = contents.find((c) => isFreeHeadspaceGas(c) && sameMolecularFormula(g.formula, c.formula));
    if (row) {
      row.moles += moles;
      row.mass_g += mass_g;
    } else contents.push({ formula: g.formula, phase: 'g', moles, mass_g });
  }
  const background_mol = space.background_mol - accepted;
  const next = {
    ...receiver,
    contents,
    substances: [...new Set(contents.map((c) => c.formula))],
    mass_g: receiver.mass_g + mass,
    sealedHeadspace: { ...space, background_mol },
  };
  return {
    source: {
      ...source,
      gasFlux: { ...flux, collectedFraction: accepted / offered },
      recoveredGas_g: (source.recoveredGas_g ?? 0) + mass,
    },
    receiver: { ...next, ...gasPressurePatch(next) },
    mol: accepted,
    ml:
      accepted *
      (space.referenceHeadspace_ml /
        (space.background_mol + receiver.contents.reduce((sum, c) => sum + c.moles, 0))),
    full: background_mol <= 1e-12,
    formula: incoming.reduce((a, b) => (a.mol > b.mol ? a : b)).formula,
  };
}
