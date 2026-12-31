import type { MixResult } from '../shared/schemas';
import type { ReactionHistoryEntry, VesselState } from '../types/chemistry';
import { lookupReactionScienceDetail } from '../data/reactionScienceData';
import { identifySpecies } from '../science/speciesIdentity';

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};

function normalizeSpeciesToken(token: string): string {
  const asciiSub = token.replace(/[₀-₉]/g, ch => SUBSCRIPT_MAP[ch] ?? ch);
  // Strip leading stoichiometric numbers (e.g., "2NaOH", "3/2 O2"), state annotations, and arrows
  const stripped = asciiSub
    .replace(/^\s*\d+(?:\/\d+)?\s*/, '')
    .replace(/\((?:s|l|g|aq|r|k|dd)\)/gi, '')
    .replace(/[↑↓]/g, '')
    .trim();
  return stripped;
}

export function parseEquationSides(equation: string): { reactants: string[]; products: string[] } {
  if (!equation) return { reactants: [], products: [] };
  // For multi-step equations separated by ';', take all sides across segments
  const reactants: string[] = [];
  const products: string[] = [];
  const segments = equation.split(/;|\n/).map(s => s.trim()).filter(Boolean);
  for (const seg of segments) {
    const parts = seg.split(/->|→|⇌|⇄|==>|=/);
    if (parts.length < 2) continue;
    const lhs = parts[0].split(/\s*\+\s*/).map(normalizeSpeciesToken).filter(Boolean);
    const rhs = parts[parts.length - 1].split(/\s*\+\s*/).map(normalizeSpeciesToken).filter(Boolean);
    for (const r of lhs) if (!reactants.includes(r)) reactants.push(r);
    for (const p of rhs) if (!products.includes(p)) products.push(p);
  }
  return { reactants, products };
}

function normalizeReactionKey(reactionId?: string, equation?: string): string {
  const id = (reactionId ?? '').trim().toLowerCase();
  if (id && id !== 'local' && id !== 'multistep' && id !== 'unknown') return id;
  return (equation ?? '').replace(/\s+/g, '').toLowerCase();
}

export function upsertReactionHistoryEntry(
  history: ReactionHistoryEntry[],
  params: {
    vesselBefore: VesselState;
    vesselAfter: VesselState;
    mixResult: MixResult;
    reactionId?: string;
    source?: 'manual' | 'chained' | 'gas_tube';
    status?: 'running' | 'completed';
    now_ms?: number;
  },
): ReactionHistoryEntry[] {
  const { vesselBefore, vesselAfter, mixResult, source = 'manual', status = 'running' } = params;
  const equation = (mixResult.equation ?? '').trim();
  if (!equation) return history;

  const reactionId = (params.reactionId || mixResult.reaction_id || mixResult.program?.id || equation).trim();
  const key = normalizeReactionKey(reactionId, equation);
  const now = params.now_ms ?? Date.now();
  const detail = lookupReactionScienceDetail(reactionId, equation);
  const parsed = parseEquationSides(equation);
  const reactants = (mixResult.reactants?.length ? mixResult.reactants : parsed.reactants)
    .map(normalizeSpeciesToken)
    .filter(Boolean);
  const products = (mixResult.products?.length ? mixResult.products : parsed.products)
    .map(normalizeSpeciesToken)
    .filter(Boolean);

  // Coalesce repeated slices of the SAME running reaction episode in the same vessel
  const recentIdx = history.findIndex(entry =>
    entry.vesselId === vesselAfter.id
    && normalizeReactionKey(entry.reactionId, entry.equation) === key
    && entry.status !== 'interrupted'
    && (entry.status === 'running' || (now - entry.timestamp < 2500 && source === entry.source))
  );

  if (recentIdx >= 0) {
    const existing = history[recentIdx];
    const updated: ReactionHistoryEntry = {
      ...existing,
      equation,
      ionicEquation: mixResult.ionic_equation || existing.ionicEquation,
      summary: mixResult.summary || existing.summary,
      observableChanges: mixResult.observable_changes || existing.observableChanges,
      hasGas: existing.hasGas || !!mixResult.new_vessel_state?.has_gas || !!vesselAfter.hasGas,
      gasColor: mixResult.new_vessel_state?.gas_color || vesselAfter.gasColor || existing.gasColor,
      hasPrecipitate: existing.hasPrecipitate || !!mixResult.new_vessel_state?.has_precipitate || !!vesselAfter.hasPrecipitate,
      precipitateColor: mixResult.new_vessel_state?.precipitate_color || vesselAfter.precipitateColor || existing.precipitateColor,
      precipitateSubstance: mixResult.new_vessel_state?.precipitate_substance || vesselAfter.precipitateSubstance || existing.precipitateSubstance,
      phAfter: Number.isFinite(vesselAfter.ph) ? Math.round(vesselAfter.ph * 100) / 100 : existing.phAfter,
      tempAfter: Number.isFinite(vesselAfter.temperature_c) ? Math.round(vesselAfter.temperature_c * 10) / 10 : existing.tempAfter,
      status,
    };
    const next = history.slice();
    next[recentIdx] = updated;
    return next;
  }

  const nextSequence = (history.length > 0 ? Math.max(...history.map(h => h.sequence)) : 0) + 1;
  const entry: ReactionHistoryEntry = {
    id: `rx_${nextSequence}_${now}_${Math.random().toString(36).slice(2, 6)}`,
    sequence: nextSequence,
    timestamp: now,
    vesselId: vesselAfter.id,
    vesselName: vesselAfter.name || vesselBefore.name || vesselAfter.id,
    reactionId,
    equation,
    ionicEquation: mixResult.ionic_equation || undefined,
    summary: mixResult.summary || equation,
    observableChanges: mixResult.observable_changes || detail?.observable_vi || mixResult.summary || '',
    deltaH_kJ: detail?.deltaH_kJ ?? null,
    condition_vi: mixResult.conditions || detail?.activationCondition_vi,
    condition_en: mixResult.conditions || detail?.activationCondition_en,
    mechanism_vi: detail?.mechanism_vi,
    mechanism_en: detail?.mechanism_en,
    classification_vi: detail?.classification_vi,
    classification_en: detail?.classification_en,
    reactants,
    products,
    hasGas: !!mixResult.new_vessel_state?.has_gas || !!vesselAfter.hasGas,
    gasColor: mixResult.new_vessel_state?.gas_color || vesselAfter.gasColor,
    hasPrecipitate: !!mixResult.new_vessel_state?.has_precipitate || !!vesselAfter.hasPrecipitate,
    precipitateColor: mixResult.new_vessel_state?.precipitate_color || vesselAfter.precipitateColor,
    precipitateSubstance: mixResult.new_vessel_state?.precipitate_substance || vesselAfter.precipitateSubstance,
    isDangerous: !!mixResult.is_dangerous || !!mixResult.new_vessel_state?.is_explosion,
    safetyNotes: mixResult.safety_notes || mixResult.warning_message || undefined,
    phBefore: Number.isFinite(vesselBefore.ph) ? Math.round(vesselBefore.ph * 100) / 100 : undefined,
    phAfter: Number.isFinite(vesselAfter.ph) ? Math.round(vesselAfter.ph * 100) / 100 : undefined,
    tempBefore: Number.isFinite(vesselBefore.temperature_c) ? Math.round(vesselBefore.temperature_c * 10) / 10 : undefined,
    tempAfter: Number.isFinite(vesselAfter.temperature_c) ? Math.round(vesselAfter.temperature_c * 10) / 10 : undefined,
    source,
    status,
  };

  // Cap at 80 entries (newest first) to keep UI snappy indefinitely
  return [entry, ...history].slice(0, 80);
}

export function completeVesselReactionHistory(
  history: ReactionHistoryEntry[],
  vessel: VesselState,
  reactionId?: string,
): ReactionHistoryEntry[] {
  let changed = false;
  const targetKey = reactionId ? normalizeReactionKey(reactionId, undefined) : null;
  const next = history.map(entry => {
    if (entry.vesselId !== vessel.id || entry.status !== 'running') return entry;
    if (targetKey && normalizeReactionKey(entry.reactionId, entry.equation) !== targetKey) return entry;
    changed = true;
    return {
      ...entry,
      status: vessel.isShattered ? 'interrupted' as const : 'completed' as const,
      phAfter: Number.isFinite(vessel.ph) ? Math.round(vessel.ph * 100) / 100 : entry.phAfter,
      tempAfter: Number.isFinite(vessel.temperature_c) ? Math.round(vessel.temperature_c * 10) / 10 : entry.tempAfter,
      hasPrecipitate: entry.hasPrecipitate || !!vessel.hasPrecipitate,
      precipitateSubstance: vessel.precipitateSubstance || entry.precipitateSubstance,
      precipitateColor: vessel.precipitateColor || entry.precipitateColor,
    };
  });
  return changed ? next : history;
}

const GAS_CATALOG_MAP: Record<string, string> = {
  H2: 'H2',
  O2: 'O2',
  CO2: 'CO2',
  SO2: 'SO2',
  H2S: 'H2S',
  NO2: 'NO2',
  NO: 'NO2', // Nitric oxide oxidizes immediately on exposure / delivery; route to gas entry
  NH3: 'NH3 (g)',
  HCl: 'HCl (g)',
  Cl2: 'Cl2 (g)',
  CH4: 'CH4',
  C2H2: 'C2H2',
  C2H4: 'C2H4',
};

export function resolveCatalogGasFormula(rawFormula: string): string | null {
  const canonical = identifySpecies(rawFormula).formula;
  return GAS_CATALOG_MAP[canonical] ?? GAS_CATALOG_MAP[rawFormula] ?? null;
}
