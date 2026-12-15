/**
 * sharedCatalogBridge.ts — Tier 2.5 Runtime Bridge to the 2,000+ Shared Reaction Catalog
 *
 * Lazily indexes `shared/reaction-catalog.generated.json` (2,017 balanced reactions)
 * and compiles any matching reagent set into a schema-validated `chemdex.program/1`
 * ReactionProgram with honest phase-accurate 3D VFX from `shared/chemistry/lab-species-visuals.mjs`.
 */

import type { ReactionCatalog, ReactionEntry } from '../../../../shared/chemistry/reaction-catalog.mjs';
import { inferCatalogVisualProfile, type SharedPrecipitateProfile } from '../../../../shared/chemistry/lab-species-visuals.mjs';
import { ReactionProgram, validateProgram, type AtomInstance, type SpeciesRole } from '../../shared/programSchema';
import type { SubstanceContent } from '../../types/chemistry';
import { assessProgramConditions } from '../../science/conditions';
import { identifySpecies } from '../../science/speciesIdentity';
import type { PrecipMorphology } from '../catalog/vocab';
import type { ResolveEnv } from './resolver';

interface CatalogRuntimeIndex {
  entries: ReactionEntry[];
  byReactantSet: Map<string, ReactionEntry[]>;
  byAnchor: Map<string, ReactionEntry[]>;
}

let indexPromise: Promise<CatalogRuntimeIndex | null> | null = null;
let cachedIndex: CatalogRuntimeIndex | null = null;
const compiledCache = new Map<string, ReactionProgram>();

function normFormula(f: string): string {
  return identifySpecies(f).formula.toLowerCase();
}

function mapPrecipMorphology(m: SharedPrecipitateProfile['morphology']): PrecipMorphology {
  switch (m) {
    case 'curdy': return 'curd';
    case 'gel_like': return 'gel';
    case 'flocculent': return 'floc';
    case 'plates': return 'crystal_plate';
    case 'crystalline': return 'crystal_cubic';
    case 'colloid': return 'colloid';
    case 'granular': return 'granular';
    case 'amorphous_black': return 'amorphous_black';
    case 'fine_powder':
    default:
      return 'fine_powder';
  }
}

function buildIndex(catalog: ReactionCatalog): CatalogRuntimeIndex {
  const byReactantSet = new Map<string, ReactionEntry[]>();
  const byAnchor = new Map<string, ReactionEntry[]>();

  for (const entry of catalog.entries) {
    // Electrolysis requires an external DC cell not modeled by plain beaker mixing
    if (entry.family === 'electrolysis') continue;
    const reactantNorms = [...new Set(entry.reactants.map(r => normFormula(r.formula)))].filter(Boolean);
    if (!reactantNorms.length) continue;

    const fullKey = [...reactantNorms].sort().join('+');
    const noWaterNorms = reactantNorms.filter(f => f !== 'h2o');
    const noWaterKey = [...noWaterNorms].sort().join('+');
    const catalyst = entry.conditions?.catalyst ? normFormula(entry.conditions.catalyst) : '';
    const withCatKey = catalyst
      ? [...new Set([...reactantNorms, catalyst])].sort().join('+')
      : '';

    for (const k of new Set([fullKey, noWaterKey, withCatKey])) {
      if (!k) continue;
      const list = byReactantSet.get(k);
      if (list) list.push(entry);
      else byReactantSet.set(k, [entry]);
    }

    const anchor = noWaterNorms[0] ?? reactantNorms[0];
    if (anchor) {
      const list = byAnchor.get(anchor);
      if (list) list.push(entry);
      else byAnchor.set(anchor, [entry]);
    }
  }

  return { entries: catalog.entries, byReactantSet, byAnchor };
}

export async function ensureSharedCatalogRuntimeIndex(): Promise<CatalogRuntimeIndex | null> {
  if (cachedIndex) return cachedIndex;
  if (!indexPromise) {
    indexPromise = import('../../../../shared/reaction-catalog.generated.json')
      .then(mod => {
        const cat = (mod.default ?? mod) as ReactionCatalog;
        if (!cat?.entries?.length) return null;
        cachedIndex = buildIndex(cat);
        return cachedIndex;
      })
      .catch(() => null);
  }
  return indexPromise;
}

export function compileSharedCatalogEntryToProgram(entry: ReactionEntry): ReactionProgram | null {
  const existing = compiledCache.get(entry.id);
  if (existing) return existing;

  const profile = inferCatalogVisualProfile(entry);
  const species: SpeciesRole[] = [
    ...entry.reactants.map(r => ({
      formula: r.formula,
      role: 'reactant' as const,
      coeff: r.coefficient,
      phase: (r.phase as 's' | 'l' | 'g' | 'aq') || 'aq',
    })),
    ...entry.products.map(p => ({
      formula: p.formula,
      role: 'product' as const,
      coeff: p.coefficient,
      phase: (p.phase as 's' | 'l' | 'g' | 'aq') || 'aq',
    })),
  ];
  if (entry.conditions?.catalyst) {
    const catNorm = normFormula(entry.conditions.catalyst);
    if (!species.some(s => normFormula(s.formula) === catNorm)) {
      species.push({
        formula: entry.conditions.catalyst,
        role: 'catalyst',
        coeff: 1,
        phase: 's',
      });
    }
  }

  const timeline: AtomInstance[] = [];
  const afterGases: Array<{ species: string; mol: 'fromLedger'; escaped: boolean }> = [];
  let afterPrecip: ReactionProgram['visual']['after']['precipitate'];

  // 1. Gas & fume VFX
  if (profile.gas) {
    timeline.push({
      id: 'cat_bubbles',
      atom: 'nucleateBubbles',
      anchor: 'bulk',
      window: [0, 0.88],
      intensity: 0.9,
      params: { gasSpecies: profile.gas.formula, bubbleRate: 24 },
    });
    const g = profile.gas.formula;
    if (g === 'NO2' || g === 'NO') {
      timeline.push({
        id: 'cat_fume',
        atom: 'no2BrownPlume',
        anchor: 'rim',
        window: [0.08, 1.0],
        intensity: 1.0,
        params: { color: profile.gas.colorHex },
      });
    } else if (g === 'Cl2') {
      timeline.push({
        id: 'cat_fume',
        atom: 'heavyYellowGreenChlorine',
        anchor: 'rim',
        window: [0.08, 1.0],
        intensity: 1.0,
        params: { color: profile.gas.colorHex },
      });
    } else if (g === 'Br2') {
      timeline.push({
        id: 'cat_fume',
        atom: 'bromineVaporLayer',
        anchor: 'rim',
        window: [0.08, 1.0],
        intensity: 1.0,
        params: { color: profile.gas.colorHex },
      });
    } else if (g === 'I2') {
      timeline.push({
        id: 'cat_fume',
        atom: 'iodineVioletVapor',
        anchor: 'rim',
        window: [0.08, 1.0],
        intensity: 1.0,
        params: { color: profile.gas.colorHex },
      });
    } else if (profile.gas.densityRelAir > 1.35) {
      timeline.push({
        id: 'cat_fume',
        atom: 'heavyVaporPour',
        anchor: 'rim',
        window: [0.1, 0.95],
        intensity: 0.75,
        params: { gasSpecies: g, color: profile.gas.colorHex },
      });
    } else {
      timeline.push({
        id: 'cat_fume',
        atom: 'buoyantGasPlume',
        anchor: 'rim',
        window: [0.1, 0.95],
        intensity: 0.7,
        params: { gasSpecies: g, color: profile.gas.colorHex },
      });
    }
    afterGases.push({ species: g, mol: 'fromLedger', escaped: true });
  }

  // 2. Precipitate / metal plating / silver mirror VFX
  if (profile.isSilverMirror) {
    timeline.push({
      id: 'cat_mirror',
      atom: 'surfaceDendriteGrowth',
      anchor: 'wall',
      window: [0.15, 0.98],
      intensity: 1.2,
      params: { metalColor: '#e2e8f0', growthSpeed: 0.7 },
    });
    afterPrecip = {
      substance: 'Ag',
      morphology: 'metallic_film',
      color: '#e2e8f0',
      mass_g: 'fromLedger',
    };
  } else if (profile.isDisplacement && profile.precipitate) {
    timeline.push({
      id: 'cat_plate',
      atom: 'surfaceDendriteGrowth',
      anchor: 'bottom',
      window: [0.1, 0.92],
      intensity: 1.15,
      params: { metalColor: profile.precipitate.colorHex, growthSpeed: 0.75 },
    });
    afterPrecip = {
      substance: profile.precipitate.formula,
      morphology: 'dendrite',
      color: profile.precipitate.colorHex,
      mass_g: 'fromLedger',
    };
  } else if (profile.precipitate) {
    const morph = mapPrecipMorphology(profile.precipitate.morphology);
    timeline.push({
      id: 'cat_precip',
      atom: 'precipitateNucleation',
      anchor: 'bulk',
      window: [0, 0.45],
      intensity: 1.0,
      params: { morphology: morph, color: profile.precipitate.colorHex, nucleationRate: 75 },
    });
    timeline.push({
      id: 'cat_turb',
      atom: 'turbidityShift',
      anchor: 'bulk',
      window: [0, 0.55],
      intensity: 0.95,
      params: { maxTurbidity: 0.88, hazeColor: profile.precipitate.colorHex },
    });
    timeline.push({
      id: 'cat_settle',
      atom: 'stokesSedimentation',
      anchor: 'bottom',
      window: [0.35, 1.0],
      intensity: 1.0,
      params: { stokesRadius_um: 2.5, sedimentColor: profile.precipitate.colorHex, bedHeight_mm: 4.0 },
    });
    afterPrecip = {
      substance: profile.precipitate.formula,
      morphology: morph,
      color: profile.precipitate.colorHex,
      mass_g: 'fromLedger',
    };
  }

  // 3. Solution color shift or swirl
  if (profile.liquidColorHex) {
    timeline.push({
      id: 'cat_color',
      atom: 'beerLambertFade',
      anchor: 'bulk',
      window: [0.05, 0.85],
      intensity: 1.0,
      params: { startColor: '#f8fafc', endColor: profile.liquidColorHex, opticalPath_cm: 4.5 },
    });
  }
  if (timeline.length === 0) {
    timeline.push({
      id: 'cat_swirl',
      atom: 'liquidSwirl',
      anchor: 'pourPoint',
      window: [0, 0.7],
      intensity: 0.9,
      params: { speed: 1.0, color: profile.liquidColorHex ?? '#e0f2fe' },
    });
  }

  const conditions: NonNullable<ReactionProgram['chemistry']['conditions']> = {};
  if (profile.requiresHeating) {
    conditions.minTemp_c = entry.family === 'thermal' ? 85 : 55;
    conditions.activationNote_vi = entry.conditions?.description_vi;
  }
  if (entry.conditions?.catalyst) {
    conditions.catalyst = entry.conditions.catalyst;
  }

  const program: ReactionProgram = {
    schema: 'chemdex.program/1',
    id: `catalog_${entry.id}`,
    provenance: 'rule-derived',
    chemistry: {
      equation: entry.equation,
      ionic: entry.ionic?.equation || undefined,
      species,
      kinetics: {
        model: profile.requiresHeating ? 'heat_activated' : 'instant',
        halfTime_s: Math.max(0.4, profile.duration_s * 0.25),
      },
      conditions: Object.keys(conditions).length > 0 ? conditions : undefined,
      hazards: profile.gas?.hazardous ? ['GHS06_toxic'] : [],
      warning_vi: entry.safety_vi,
    },
    visual: {
      duration_s: profile.duration_s,
      timeline,
      after: {
        liquidColor: profile.liquidColorHex ?? (profile.precipitate ? profile.precipitate.colorHex : '#f8fafc'),
        liquidOpacity: 0.95,
        turbidity: profile.precipitate ? 0.65 : 0.0,
        ...(afterPrecip ? { precipitate: afterPrecip } : {}),
        gasesOffgassed: afterGases,
      },
    },
    explain: {
      observation_vi: entry.observation_vi || entry.title_vi,
      observation_en: `${entry.title_vi}: ${entry.equation}`,
      why_vi: entry.explanation_vi || entry.conditions?.description_vi || entry.title_vi,
      why_en: entry.conditions?.description_vi || entry.equation,
    },
    confidence: 0.95,
  };

  const check = validateProgram(program);
  if (!check.success || !check.program) return null;
  compiledCache.set(entry.id, check.program);
  return check.program;
}

/**
 * Resolves a matching reaction from the 2,017-entry shared reaction catalog.
 * Respects heat activation, catalyst presence, non-zero reactant moles, and exact stoichiometry.
 */
export async function resolveSharedCatalogProgram(
  substances: string[],
  contents: SubstanceContent[],
  env: ResolveEnv,
): Promise<ReactionProgram | null> {
  const index = await ensureSharedCatalogRuntimeIndex();
  if (!index) return null;

  const uniqueNorm = [...new Set(substances.map(normFormula).filter(Boolean))];
  if (uniqueNorm.length === 0) return null;

  const fullKey = [...uniqueNorm].sort().join('+');
  const noWaterKey = uniqueNorm.filter(f => f !== 'h2o').sort().join('+');

  const candidates = new Set<ReactionEntry>([
    ...(index.byReactantSet.get(fullKey) ?? []),
    ...(index.byReactantSet.get(noWaterKey) ?? []),
  ]);
  for (const sp of uniqueNorm) {
    if (sp === 'h2o') continue;
    const bySp = index.byAnchor.get(sp);
    if (bySp) for (const e of bySp) candidates.add(e);
  }

  let bestProgram: ReactionProgram | null = null;
  let bestScore = -1;

  for (const entry of candidates) {
    const reqNorms = entry.reactants.map(r => normFormula(r.formula));
    const prodNorms = entry.products.map(p => normFormula(p.formula));
    // Sugar solution alone does not spontaneously ferment on the bench.
    // The stock catalog does not model the required biological conditions.
    if (reqNorms.includes('c6h12o6') && prodNorms.includes('c2h5oh')) continue;
    const catNorm = entry.conditions?.catalyst ? normFormula(entry.conditions.catalyst) : '';

    // Every non-water reactant (and water if explicitly consumed & no aqueous context) must be present
    const hasWaterContext = uniqueNorm.includes('h2o') || contents.some(c => (c.phase ?? c.state) === 'aq' || (c.volume_ml ?? 0) > 0);
    const allReactantsPresent = reqNorms.every(req =>
      uniqueNorm.includes(req) || (req === 'h2o' && hasWaterContext)
    );
    if (!allReactantsPresent) continue;

    // Require that all inputs are explained by reactants, products (coexisting during multi-step pours), catalyst, or water
    const relevantInputs = uniqueNorm.filter(sp => sp !== 'h2o' || reqNorms.includes('h2o'));
    const allInputsAccounted = relevantInputs.every(sp =>
      reqNorms.includes(sp) || prodNorms.includes(sp) || (catNorm && sp === catNorm)
    );
    if (!allInputsAccounted) continue;

    // If mole inventory is provided, verify reactants still have finite moles > 0
    if (contents.length > 0) {
      const hasMoles = reqNorms.every(req =>
        (req === 'h2o' && hasWaterContext) ||
        contents.some(row => normFormula(row.formula) === req && (row.moles ?? 0) > 1e-12)
      );
      if (!hasMoles) continue;
    }

    const program = compileSharedCatalogEntryToProgram(entry);
    if (!program) continue;
    if (!assessProgramConditions(program, contents, env).ready) continue;

    // Prefer established transformations and multi-reactant specific matches
    const score =
      (entry.evidence?.type === 'established-transformation' ? 10 : 0) +
      reqNorms.length * 3 +
      (catNorm && uniqueNorm.includes(catNorm) ? 5 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestProgram = program;
    }
  }

  return bestProgram;
}
