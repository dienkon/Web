export interface SpeciesIdentity {
  formula: string;
  phase: 's' | 'l' | 'g' | 'aq' | null;
  concentration: 'concentrated' | 'dilute' | null;
}

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';
const SPECIES_IDENTITY_CACHE = new Map<string, Readonly<SpeciesIdentity>>();
const SPECIES_CACHE_MAX = 2048;

/** Remove labels only; never remove molecular groups or hydration waters. */
export function identifySpecies(input: string): SpeciesIdentity {
  const key = String(input ?? '');
  const cached = SPECIES_IDENTITY_CACHE.get(key);
  if (cached) return cached;

  let formula = key.trim().replace(/[₀-₉]/g, digit => String(SUBSCRIPTS.indexOf(digit)));
  let phase: SpeciesIdentity['phase'] = null;
  let concentration: SpeciesIdentity['concentration'] = null;
  formula = formula.replace(/\s*\((aq|s|l|g|solid|liquid|gas|conc|concentrated|glacial|dil|dilute|đặc|loãng)\)/gi, (_, label: string) => {
    const value = label.toLowerCase();
    if (value === 'aq' || value === 's' || value === 'l' || value === 'g') phase = value;
    else if (value === 'solid') phase = 's';
    else if (value === 'liquid') phase = 'l';
    else if (value === 'gas') phase = 'g';
    else concentration = (value === 'conc' || value === 'concentrated' || value === 'glacial' || value === 'đặc') ? 'concentrated' : 'dilute';
    return '';
  });
  // These describe the macroscopic stock, not molecular groups. Keep the full
  // label on stock rows for rendering; normalize it only for chemical identity.
  formula = formula.replace(/\s*\((wire|coil [1-4]|ribbon|powder|granules|dust|filings|nail|turnings|foil|chips|carbon)\)/gi, '');
  formula = formula.replace(/\s*\(\d+(?:\.\d+)?(?:%|\s*M)\)/g, '');
  formula = formula.replace(/^(?:chemical[-_]|reagent[-_])/i, '').replace(/\s+/g, '');
  const identity: Readonly<SpeciesIdentity> = Object.freeze({ formula, phase, concentration });
  if (SPECIES_IDENTITY_CACHE.size >= SPECIES_CACHE_MAX) {
    SPECIES_IDENTITY_CACHE.clear();
  }
  SPECIES_IDENTITY_CACHE.set(key, identity);
  return identity;
}

export function sameMolecularFormula(left: string, right: string): boolean {
  if (left === right) return true;
  return identifySpecies(left).formula.toLowerCase() === identifySpecies(right).formula.toLowerCase();
}

/** A named concentrated/dilute reagent cannot be satisfied by the other grade. */
export function matchesReagent(available: string, required: string): boolean {
  const source = identifySpecies(available);
  const target = identifySpecies(required);
  if (source.formula.toLowerCase() !== target.formula.toLowerCase()) return false;
  if (target.concentration && source.concentration !== target.concentration) return false;
  if (target.phase && source.phase && target.phase !== source.phase) return false;
  return true;
}
