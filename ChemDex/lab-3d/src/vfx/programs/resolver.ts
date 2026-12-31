/**
 * resolver.ts — 5-Tier Reaction Program Resolution Pipeline
 *
 * Implements §2.2 Resolution Pipeline:
 * Priority (first hit wins):
 * 1. handcrafted — exact match in the program library / legacy controllers
 * 2. rule-derived — deterministic inorganic rule engine (solubility, activity, acid-base, indicators)
 * 3. cache — previously validated program in LRU / localStorage
 * 4. ai — Gemini generates structured ReactionProgram
 * 5. fallback — conservative ledger-driven mixing swirl
 */

import { ReactionProgram, validateProgram } from '../../shared/programSchema';
import { SubstanceContent } from '../../types/chemistry';
import { ALL_HANDCRAFTED_PROGRAMS, getProgramById } from './library/index';
import { assessProgramConditions } from '../../science/conditions';
import { identifySpecies } from '../../science/speciesIdentity';
import { LESSON_PROGRAM_IDS } from '../../lesson/programCompiler';
import { PrecipMorphology, GasSpecies, GAS_SPECIES_TABLE } from '../catalog/vocab';
import { aluminumReactionExtent } from '../../science/aluminumHydroxideEquilibrium';
import { resolveSharedCatalogProgram } from './sharedCatalogBridge';

export interface ResolveEnv {
  localOnly?: boolean;
  ignitedProgramId?: string;
  temperature_c?: number;
  isHeated?: boolean;
  isSealed?: boolean;
  lang?: string;
  volume_ml?: number;
  pH?: number;
  pressure_bar?: number;
  light?: boolean;
}

export interface ResolveResult {
  program: ReactionProgram;
  provenance: 'handcrafted' | 'rule-derived' | 'cache' | 'ai' | 'fallback';
}

/**
 * Creates canonical key from a list of chemical substance names/formulas.
 * e.g. ['HCl', 'NaOH'] -> 'hcl+naoh'
 */
export function canonicalProgramKey(substances: string[]): string {
  return substances
    .map(s => { const identity = identifySpecies(s); return `${identity.formula}${identity.concentration ? ':' + identity.concentration : ''}${identity.phase ? ':' + identity.phase : ''}`.toLowerCase(); })
    .filter(Boolean)
    .sort()
    .join('+');
}

/**
 * The authored library is immutable at runtime. Build its exact-key index once
 * so known reactions resolve immediately without scanning every program.
 */
const HANDCRAFTED_BY_KEY = new Map<string, ReactionProgram>();
const HANDCRAFTED_BY_REACTANT_SET = new Map<string, ReactionProgram[]>();
const HANDCRAFTED_BY_SPECIES = new Map<string, ReactionProgram[]>();
for (const program of ALL_HANDCRAFTED_PROGRAMS) {
  if (LESSON_PROGRAM_IDS.has(program.id)) continue;
  const reactants = program.chemistry.species.filter(species => species.role === 'reactant').map(species => species.formula);
  const key = canonicalProgramKey(reactants);
  if (key && !HANDCRAFTED_BY_KEY.has(key)) HANDCRAFTED_BY_KEY.set(key, program);
  const normReactants = [...new Set(reactants.map(formula => identifySpecies(formula).formula.toLowerCase()))];
  const setKey = [...normReactants].sort().join('+');
  const catalysts = program.chemistry.species.filter(species => species.role === 'catalyst').map(species => species.formula);
  if (program.chemistry.conditions?.catalyst) catalysts.push(program.chemistry.conditions.catalyst);
  // A real inventory lists its catalyst as well as its reactants. Index both
  // forms: condition checks still require the catalyst's finite, correct phase.
  const withCatalysts = [...new Set([...reactants, ...catalysts].map(formula => identifySpecies(formula).formula.toLowerCase()))].sort().join('+');
  for (const candidateKey of new Set([setKey, withCatalysts])) {
    if (candidateKey) HANDCRAFTED_BY_REACTANT_SET.set(candidateKey, [...(HANDCRAFTED_BY_REACTANT_SET.get(candidateKey) ?? []), program]);
  }
  // Also index by individual non-water reactant species so ongoing multi-slice pours/drops
  // (where products like Cu(NO3)2 + Ag already coexist with reactants Cu + AgNO3) still resolve cleanly!
  const nonWaterReactants = normReactants.filter(f => f !== 'h2o');
  const anchorSpecies = nonWaterReactants.length > 0 ? nonWaterReactants[0] : normReactants[0];
  if (anchorSpecies) {
    HANDCRAFTED_BY_SPECIES.set(anchorSpecies, [...(HANDCRAFTED_BY_SPECIES.get(anchorSpecies) ?? []), program]);
  }
}

export function getHandcraftedProgramIndexStats() {
  return { exactKeys: HANDCRAFTED_BY_KEY.size, reactantSets: HANDCRAFTED_BY_REACTANT_SET.size };
}

/**
 * Tier 2: Rule-Derived Program Generator
 * Deterministically analyzes ionic species to produce fully parameterized ReactionPrograms.
 */
export function deriveProgramFromRules(substances: string[], env: ResolveEnv): ReactionProgram | null {
  const normSubs = substances.map(s => identifySpecies(s).formula.toLowerCase());
  const has = (sub: string) => normSubs.some(s => s === sub.toLowerCase());

  // Only produce a quantitative program when every counterion is known.
  const carbonates: Record<string, { formula: string; cation: string; charge: number; hydrogen: boolean; phase: 's' | 'aq' }> = {
    na2co3: { formula: 'Na2CO3', cation: 'Na', charge: 1, hydrogen: false, phase: 'aq' },
    k2co3: { formula: 'K2CO3', cation: 'K', charge: 1, hydrogen: false, phase: 'aq' },
    nahco3: { formula: 'NaHCO3', cation: 'Na', charge: 1, hydrogen: true, phase: 'aq' },
    khco3: { formula: 'KHCO3', cation: 'K', charge: 1, hydrogen: true, phase: 'aq' },
    caco3: { formula: 'CaCO3', cation: 'Ca', charge: 2, hydrogen: false, phase: 's' },
    mgco3: { formula: 'MgCO3', cation: 'Mg', charge: 2, hydrogen: false, phase: 's' },
  };
  const acids: Record<string, { formula: string; anion: string }> = {
    hcl: { formula: 'HCl', anion: 'Cl' },
    hno3: { formula: 'HNO3', anion: 'NO3' },
    ch3cooh: { formula: 'CH3COOH', anion: 'CH3COO' },
  };
  const carbonate = normSubs.map(name => carbonates[name]).find(Boolean);
  const acid = normSubs.map(name => acids[name]).find(Boolean);
  if (carbonate && acid) {
    const acidCoeff = carbonate.hydrogen ? 1 : 2;
    const saltCoeff = acidCoeff / carbonate.charge;
    const salt = carbonate.charge === 1
      ? (acid.anion === 'CH3COO' ? acid.anion + carbonate.cation : carbonate.cation + acid.anion)
      : carbonate.cation + (acid.anion.length > 2 ? '(' + acid.anion + ')' : acid.anion) + carbonate.charge;
    const coeff = (value: number) => value === 1 ? '' : String(value);
    const id = canonicalProgramKey([carbonate.formula, acid.formula]);
    return {
      schema: 'chemdex.program/1', id, provenance: 'rule-derived',
      chemistry: {
        equation: carbonate.formula + ' + ' + coeff(acidCoeff) + acid.formula + ' -> ' + coeff(saltCoeff) + salt + ' + H2O + CO2(g)',
        species: [
          { formula: carbonate.formula, role: 'reactant', coeff: 1, phase: carbonate.phase },
          { formula: acid.formula, role: 'reactant', coeff: acidCoeff, phase: 'aq' },
          { formula: salt, role: 'product', coeff: saltCoeff, phase: 'aq' },
          { formula: 'H2O', role: 'product', coeff: 1, phase: 'l' },
          { formula: 'CO2', role: 'product', coeff: 1, phase: 'g' },
        ],
        kinetics: { model: 'instant', halfTime_s: 1 }, hazards: [],
      },
      visual: {
        duration_s: 6,
        timeline: [{ id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bulk', window: [0, 0.8], intensity: 0.7, params: { gasSpecies: 'CO2', bubbleRate: 20 } }],
        after: { liquidColor: '#f8fafc', liquidOpacity: 0.95, turbidity: 0, gasesOffgassed: [{ species: 'CO2', mol: 'fromLedger', escaped: true }] },
      },
      explain: {
        observation_vi: 'Sủi bọt CO2 không màu; lượng sinh ra theo chất giới hạn.',
        observation_en: 'Colorless carbon dioxide evolves according to the limiting reagent.',
        why_vi: 'Axit tiêu thụ cacbonat hoặc hiđrocacbonat; muối tan và nước được giữ trong sổ lượng chất.',
        why_en: 'Acid consumes carbonate or bicarbonate; counterions and water remain in the inventory.',
      }, confidence: 1,
    };
  }
  // No universal metal + acid template: oxidizing acids and passivation need
  // their own reaction and conditions, rather than an invented H2 equation.

  // 3. Soluble Barium + Sulfate -> BaSO4 precipitate
  if ((has('bacl2') || has('ba(no3)2') || has('ba(oh)2')) && (has('na2so4') || has('k2so4') || has('h2so4') || has('cuso4') || has('feso4'))) {
    return getProgramById('bacl2_na2so4') || null;
  }

  // 4. Soluble Silver + Halide -> AgX precipitate
  if (has('agno3')) {
    if (has('nacl') || has('kcl') || has('hcl')) return getProgramById('agno3_nacl') || null;
    if (has('kbr') || has('nabr')) return getProgramById('agno3_kbr') || null;
    if (has('ki') || has('nai')) return getProgramById('agno3_ki') || null;
  }

  // 5. Soluble Lead + Iodide -> PbI2
  if (has('pb(no3)2') && (has('ki') || has('nai'))) {
    return getProgramById('pbno32_ki') || null;
  }

  // 6. Soluble Transition Metal + NaOH -> Metal Hydroxide Precipitate
  if (has('naoh') || has('koh')) {
    if (has('cuso4') || has('cucl2') || has('cu(no3)2')) return getProgramById('cuso4_naoh') || null;
    if (has('fecl3') || has('fe2(so4)3')) return getProgramById('fecl3_naoh') || null;
    if (has('feso4') || has('fecl2')) return getProgramById('feso4_naoh') || null;
    if (has('alcl3') || has('al2(so4)3')) return getProgramById('alcl3_naoh') || null;
  }

  // 7. Sulfide + Heavy Metal -> Metal Sulfide Black Precipitate
  if (has('na2s') || has('k2s')) {
    if (has('cuso4') || has('cucl2')) return getProgramById('na2s_cuso4') || null;
    if (has('pb(no3)2')) return getProgramById('na2s_pbno32') || null;
  }

  // 8. Classic Iodine + Starch indicator complex
  if (has('i2') && has('starch')) {
    return getProgramById('i2_starch') || null;
  }

  return null;
}

/**
 * Tier 5: Fallback Program
 * Generates a clean, truthful conservative program from the ledger and thermodynamics.
 * Zero fake dramatic effects.
 */
function createFallbackProgram(substances: string[], env: ResolveEnv): ReactionProgram {
  const id = canonicalProgramKey(substances);
  return {
    schema: 'chemdex.program/1',
    id,
    provenance: 'fallback',
    chemistry: {
      equation: `${substances.join(' + ')} (Physical Mixture)`,
      species: substances.map(s => ({ formula: s, role: 'reactant', coeff: 1, phase: 'aq' })),
      kinetics: { model: 'instant', halfTime_s: 0.5 },
      hazards: []
    },
    visual: {
      duration_s: 3.5,
      timeline: [
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0, 0.6], intensity: 0.8, params: { speed: 1.0, color: '#e2e8f0' } }
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.95,
        turbidity: 0.0,
        gasesOffgassed: []
      }
    },
    explain: {
      observation_vi: 'Chưa xác định được phản ứng có đủ dữ liệu kiểm chứng cho tổ hợp này; hiện chỉ hiển thị thao tác trộn.',
      observation_en: 'No verified reaction is available for this combination; only mixing is shown.',
      why_vi: 'Thiếu phương trình hoặc điều kiện phù hợp không có nghĩa là chứng minh các chất không phản ứng.',
      why_en: 'Missing reaction data does not establish chemical inertness.'
    },
    confidence: 0.85
  };
}

// -------------------------------------------------------------
// Tier 3 Cache & Tier 4 AI Storage
// -------------------------------------------------------------

const PROGRAM_CACHE = new Map<string, ReactionProgram>();
const PROGRAM_CACHE_KEY = 'chemdex_programs_cache_v1';

export function getCachedProgram(key: string, lang?: string): ReactionProgram | null {
  const cacheKey = `${key}_${lang || 'en'}`;
  if (PROGRAM_CACHE.has(cacheKey)) {
    return PROGRAM_CACHE.get(cacheKey)!;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(PROGRAM_CACHE_KEY);
      if (raw) {
        const store = JSON.parse(raw);
        if (store[cacheKey]) {
          const val = validateProgram(store[cacheKey]);
          if (val.success && val.program) {
            PROGRAM_CACHE.set(cacheKey, val.program);
            return val.program;
          }
        }
      }
    } catch {}
  }
  return null;
}

export function setCachedProgram(key: string, program: ReactionProgram, lang?: string): void {
  const cacheKey = `${key}_${lang || 'en'}`;
  PROGRAM_CACHE.set(cacheKey, program);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(PROGRAM_CACHE_KEY) || '{}';
      const store = JSON.parse(raw);
      store[cacheKey] = program;
      window.localStorage.setItem(PROGRAM_CACHE_KEY, JSON.stringify(store));
    } catch {}
  }
}

export function clearProgramCache(): void {
  PROGRAM_CACHE.clear();
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(PROGRAM_CACHE_KEY);
    } catch {}
  }
}

/**
 * Master Reaction Program Resolver — 5-Tier Pipeline (§2.2)
 * Priority: 1. handcrafted -> 2. rule-derived -> 3. cache -> 4. ai -> 5. fallback
 */
export async function resolveReactionProgram(
  substances: string[],
  contents: SubstanceContent[] = [],
  env: ResolveEnv = {}
): Promise<ResolveResult> {
  const key = canonicalProgramKey(substances);

  const handcrafted = findHandcraftedProgram(substances, contents, env);
  if (handcrafted) return { program: handcrafted, provenance: 'handcrafted' };
  const normInput = substances.map(s => identifySpecies(s).formula.toLowerCase());

  // 2. Rule-derived program
  const ruleDerived = deriveProgramFromRules(substances, env);
  const ruleMatchesInputs = ruleDerived?.chemistry.species.filter(item => item.role === 'reactant')
    .every(item => normInput.includes(identifySpecies(item.formula).formula.toLowerCase()));
  if (ruleDerived && ruleMatchesInputs && validateProgram(ruleDerived).valid && assessProgramConditions(ruleDerived, contents, env).ready) {
    return { program: ruleDerived, provenance: 'rule-derived' };
  }

  // 2.5 Shared 2,000+ balanced reaction catalog runtime bridge
  const catalogProgram = await resolveSharedCatalogProgram(substances, contents, env);
  if (catalogProgram) {
    return { program: catalogProgram, provenance: 'rule-derived' };
  }

  // A comparison or incomplete SGK mixture must stay reproducible offline,
  // including when a previous free-form AI answer exists in cache.
  if (env.localOnly) return { program: createFallbackProgram(substances, env), provenance: 'fallback' };

  // 3. Cache lookup
  const cached = getCachedProgram(key, env.lang);
  if (cached && validateProgram(cached).valid && assessProgramConditions(cached, contents, env).ready) {
    return { program: cached, provenance: 'cache' };
  }

  return resolveRemoteOrFallback(substances, contents, env, key);
}

/** Read-only local lookup, shared with quantitative aliquot planning. */
export function findHandcraftedProgram(substances: string[], contents: SubstanceContent[] = [], env: ResolveEnv = {}): ReactionProgram | null {
  const key = canonicalProgramKey(substances);

  // The same Al salt/base pair can yield gel or dissolved aluminate. Resolve
  // from the quantitative state before a name-only exact match or cache entry.
  if ((env.volume_ml ?? 0) > 0 && contents.some(c => c.moles > 0
    && ['AlCl3', 'Al2(SO4)3', 'Al(OH)3'].includes(identifySpecies(c.formula).formula))) {
    for (const id of ['alcl3_naoh', 'al2so43_naoh', 'aloh3_naoh', 'alcl3_naoh_excess', 'al2so43_naoh_excess']) {
      const program = getProgramById(id)!;
      if (!assessProgramConditions(program, contents, env).ready) continue;
      const extent = aluminumReactionExtent(id, contents, env.volume_ml!, env.temperature_c ?? 25);
      if (extent !== undefined && extent !== null && extent > 1e-12) return program;
    }
  }

  // 1. Handcrafted exact match
  const exact = HANDCRAFTED_BY_KEY.get(key) || getProgramById(key);
  if (exact && assessProgramConditions(exact, contents, env).ready) {
    return exact;
  }

  // Check indexed reactant sets first, then species-anchored candidates when reaction products
  // already coexist with remaining reactants (e.g. during multi-chunk solid drops or continuous pours).
  const normInput = substances.map(s => identifySpecies(s).formula.toLowerCase());
  const uniqueNorm = [...new Set(normInput)];
  const inputWithWater = [...uniqueNorm].sort().join('+');
  const inputWithoutWater = uniqueNorm.filter(input => input !== 'h2o').sort().join('+');
  const candidates = new Set<ReactionProgram>([
    ...(HANDCRAFTED_BY_REACTANT_SET.get(inputWithWater) ?? []),
    ...(HANDCRAFTED_BY_REACTANT_SET.get(inputWithoutWater) ?? []),
  ]);
  for (const sp of uniqueNorm) {
    const bySp = HANDCRAFTED_BY_SPECIES.get(sp);
    if (bySp) for (const prog of bySp) candidates.add(prog);
  }
  for (const prog of candidates) {
    if (!assessProgramConditions(prog, contents, env).ready) continue;
    const progSubs = prog.chemistry.species
      .filter(s => s.role === 'reactant')
      .map(s => identifySpecies(s.formula).formula.toLowerCase());
    const progProducts = prog.chemistry.species
      .filter(s => s.role === 'product')
      .map(s => identifySpecies(s.formula).formula.toLowerCase());
    // Tracking stock solvent may be omitted unless the program consumes water.
    const relevantInput = [...new Set(normInput.filter(input => input !== 'h2o' || progSubs.includes('h2o')))];
    const auxiliary = prog.chemistry.species.filter(s => s.role === 'catalyst' || s.role === 'spectator').map(s => identifySpecies(s.formula).formula.toLowerCase());
    if (!progSubs.length && !auxiliary.every(formula => uniqueNorm.includes(formula))) continue;
    if (prog.chemistry.conditions?.catalyst) auxiliary.push(identifySpecies(prog.chemistry.conditions.catalyst).formula.toLowerCase());
    if (
      progSubs.every(ps => relevantInput.includes(ps)) &&
      relevantInput.every(input => progSubs.includes(input) || auxiliary.includes(input) || progProducts.includes(input))
    ) {
      // If actual mole inventory is supplied, confirm all reactants still have available moles > 0
      // so already-exhausted reactions don't falsely re-match when products remain.
      if (contents.length > 0) {
        const hasAllReactantMoles = progSubs.every(ps =>
          contents.some(row => identifySpecies(row.formula).formula.toLowerCase() === ps && (row.moles ?? 0) > 1e-12)
        );
        if (!hasAllReactantMoles) continue;
      }
      return prog;
    }
  }

  return null;
}

let remoteApiUnavailableUntil = 0;

async function resolveRemoteOrFallback(substances: string[], contents: SubstanceContent[], env: ResolveEnv, key: string): Promise<ResolveResult> {
  // Never spam remote AI API for single-substance dilution/dissolution (unheated), offline mode,
  // or immediately after the remote API proved unreachable/unavailable (30s circuit breaker).
  const nonWaterCount = new Set(
    substances.map(s => identifySpecies(s).formula.toLowerCase()).filter(f => f && f !== 'h2o')
  ).size;
  const isOffline =
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    (typeof window !== 'undefined' && (
      Boolean((window as unknown as Record<string, unknown>).__CHEMDEX_OFFLINE__) ||
      window.location?.hostname === 'appassets.androidplatform.net' ||
      window.location?.protocol === 'chemdex:' ||
      window.location?.protocol === 'file:'
    ));
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const canQueryRemote =
    typeof fetch === 'function' &&
    !isOffline &&
    now >= remoteApiUnavailableUntil &&
    (nonWaterCount >= 2 || Boolean(env.isHeated));

  // 4. AI resolution (Gemini via /api/experiment/mix)
  if (canQueryRemote) {
    try {
      const res = await fetch('/api/experiment/mix/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          substances,
          volume: (env.volume_ml || 50) / 100,
          lang: env.lang || 'en',
          isHeated: env.isHeated || false
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.program) {
          const val = validateProgram(data.program);
          if (val.success && val.program && assessProgramConditions(val.program, contents, env).ready) {
            setCachedProgram(key, val.program, env.lang);
            return { program: val.program, provenance: 'ai' };
          }
        } else if (data.equation || data.summary) {
          const fallback = createFallbackProgram(substances, env);
          if (data.equation) fallback.chemistry.equation = data.equation;
          if (data.summary) {
            fallback.explain.observation_vi = data.observable_changes || data.summary;
            fallback.explain.why_vi = data.summary;
          }
          return { program: fallback, provenance: 'fallback' };
        }
      } else if (res.status === 404 || res.status >= 500) {
        remoteApiUnavailableUntil = now + 30000;
      }
    } catch {
      // Offline fallback: engage circuit breaker so rapid pour slices don't stall on network timeouts
      remoteApiUnavailableUntil = now + 30000;
    }
  }

  // 5. Fallback (safe & deterministic)
  const fallback = createFallbackProgram(substances, env);
  return { program: fallback, provenance: 'fallback' };
}
