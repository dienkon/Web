import type { SolidPiece, VesselState, BenchSpecimenPiece } from '../types/chemistry';

export function bulkMass(v: VesselState, formula: string) {
  return v.contents.reduce((m, row) => m + (row.formula === formula && row.phase === 's'
    && !row.solidOrigin && (row.location ?? 'bulk') === 'bulk' ? Math.max(0, row.mass_g) : 0), 0);
}

// Match the lab's linear single-pellet clock. For similar pieces the
// initial surface scales as mass^(2/3). Exhaust small remnants first and
// divide the remaining demand only between pieces still in contact.
export function remainingPieces(pieces: SolidPiece[], mass: number): SolidPiece[] {
  if (!(mass > 1e-10)) return [];
  const total = pieces.reduce((sum, p) => sum + p.mass_g, 0);
  if (!total || mass >= total - 1e-12) return pieces;
  if (pieces.length === 1) return [{ ...pieces[0], mass_g: mass }];
  const weights = pieces.map(p => p.initial_g ** (2/3));
  let area = weights.reduce((sum, w) => sum + w, 0);
  let demand = total - mass;
  const order = pieces.map((_, i) => i).sort((a,b) => pieces[a].mass_g / weights[a] - pieces[b].mass_g / weights[b]);
  for (const i of order) {
    if (pieces[i].mass_g * area >= demand * weights[i]) break;
    demand -= pieces[i].mass_g;
    area -= weights[i];
  }
  return pieces.map((p,i) => ({...p, mass_g: p.mass_g - weights[i] * demand / area}))
    .filter(p => p.mass_g > 1e-10);
}

// A wet fragment can disappear while an identical dry fragment remains intact.
// Only trust worker poses after their inventory matches the chemistry ledger.
export function liveSolidPieces(v: VesselState, formula: string, mass = bulkMass(v, formula)): SolidPiece[] {
  const pieces = v.solidPieces?.[formula];
  if (!pieces?.length || mass <= 1e-10) return [];
  const grains = v.stockMotion?.grains.filter(g => g.formula === formula && g.mass_g > 0);
  if (grains?.length) {
    const resolved = grains.reduce((sum, g) => sum + g.mass_g, 0);
    if (Math.abs(resolved - mass) <= Math.max(1e-10, mass * 1e-8)) {
      const masses = new Map(grains.map(g => [g.id, g.mass_g]));
      const live = pieces.filter(p => masses.has(p.id));
      if (live.length === grains.length) return live.map(p => ({ ...p, mass_g: masses.get(p.id)! * mass / resolved }));
    }
  }
  return remainingPieces(pieces, mass);
}

export function withSolidPiece(v: VesselState, formula: string, amount: number, piece?: BenchSpecimenPiece): VesselState {
  if (!piece && !['Na','K','Li','Ca'].includes(formula) && !v.solidPieces?.[formula]) return v;
  const mass = bulkMass(v, formula);
  const existing = [...liveSolidPieces(v, formula, mass)];
  const missing = mass - existing.reduce((sum, p) => sum + p.mass_g, 0);
  if (missing > 1e-9) existing.push({ id: 'legacy', mass_g: missing, initial_g: missing, profile: v.preparedSolidProfiles?.[formula] });
  const id = piece?.id ?? 'dose-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  const profile = piece && {
    shape: piece.shape, bendAmount: piece.bendAmount, polygon: piece.polygon,
    cutEdges: piece.cutEdges, thicknessRatio: piece.thicknessRatio, lengthScale: piece.lengthScale,
    bendPoints: piece.bendPoints, cutCount: piece.cutCount, freshCutAt_ms: piece.freshCutAt_ms,
  };
  return {
    ...v,
    solidPieces: { ...v.solidPieces, [formula]: [...existing, { id, mass_g: amount, initial_g: amount, profile }] },
    ...(profile && {
      preparedSolidProfiles: { ...v.preparedSolidProfiles, [formula]: profile },
      customSolidShapes: { ...v.customSolidShapes, [formula]: {shape: profile.shape, bendAmount: profile.bendAmount} },
    }),
  };
}
