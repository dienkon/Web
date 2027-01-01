import { identifySpecies } from './speciesIdentity';
import { readComposition } from './balance';
import { auditDisplayedEquation } from './equationText';
import type { VesselState } from '../types/chemistry';

const SUB_MAP: Record<string, string> = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};
const SUP_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '-',
};
const TO_SUB = '₀₁₂₃₄₅₆₇₈₉';
const TO_SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export interface FormulaSegment {
  kind: 'text' | 'sub' | 'sup' | 'dot';
  value: string;
}

export interface ParsedEquationTerm {
  raw: string;
  coeffText: string;
  coeff: number;
  formula: string;
  formulaAscii: string;
  segments: FormulaSegment[];
  phase?: string;
  symbol?: '↓' | '↑';
}

export interface RedoxHalfStep {
  role: 'oxidation' | 'reduction';
  element: string;
  fromOx: number;
  toOx: number;
  electronsPerAtom: number;
  agentFormula: string;
  display_vi: string;
  display_en: string;
}

export interface AnalyzedEquation {
  rawEquation: string;
  isReversible: boolean;
  condition?: string;
  reactants: ParsedEquationTerm[];
  products: ParsedEquationTerm[];
  completeIonic?: string;
  netIonic?: string;
  spectatorIons: string[];
  isRedox: boolean;
  classification_vi: string;
  classification_en: string;
  redoxSteps: RedoxHalfStep[];
  reducingAgent?: string;
  oxidizingAgent?: string;
  unicodeText: string;
  latexText: string;
}

export function normalizeFormulaToAscii(input: string): string {
  let s = input.trim();
  s = s.replace(/[₀₁₂₃₄₅₆₇₈₉]/g, ch => SUB_MAP[ch] ?? ch);
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]/g, m => {
    const digits = [...m.slice(0, -1)].map(c => SUP_MAP[c] ?? c).join('');
    const sign = SUP_MAP[m.slice(-1)] ?? '+';
    return digits ? `^${digits}${sign}` : `^${sign}`;
  });
  return s;
}

/**
 * Tokenizes a single chemical formula (without leading stoichiometric coeff) into
 * display segments (`text`, `sub`, `sup`, `dot`) plus optional phase & ↓/↑ marker.
 */
export function tokenizeChemicalFormula(raw: string): {
  formulaAscii: string;
  segments: FormulaSegment[];
  phase?: string;
  symbol?: '↓' | '↑';
} {
  let working = raw.trim();
  let symbol: '↓' | '↑' | undefined;
  if (working.endsWith('↓') || working.endsWith('↑')) {
    symbol = working.slice(-1) as '↓' | '↑';
    working = working.slice(0, -1).trim();
  }

  let phase: string | undefined;
  const phaseMatch = working.match(/\((aq|s|l|g|r|dd|k|conc|dil|đặc|loãng)\)$/i);
  if (phaseMatch) {
    phase = phaseMatch[1];
    working = working.slice(0, -phaseMatch[0].length).trim();
  }

  const ascii = normalizeFormulaToAscii(working);
  let body = ascii;
  let chargeSup = '';

  const caretCharge = body.match(/\^(\d*[+-])$/);
  const parenCharge = body.match(/\((\d*[+-])\)$/);
  if (caretCharge) {
    chargeSup = caretCharge[1];
    body = body.slice(0, -caretCharge[0].length);
  } else if (parenCharge) {
    chargeSup = parenCharge[1];
    body = body.slice(0, -parenCharge[0].length);
  } else if (/[+-]$/.test(body)) {
    const trail = body.match(/(?<=\])(\d*[+-])$/) ?? body.match(/([+-])$/);
    if (trail) {
      chargeSup = trail[1];
      body = body.slice(0, -trail[0].length);
    }
  }

  const segments: FormulaSegment[] = [];
  const hydrateParts = body.split(/[·.]/);
  hydrateParts.forEach((part, idx) => {
    if (idx > 0) {
      segments.push({ kind: 'dot', value: '·' });
    }
    let pos = 0;
    if (idx > 0) {
      const leadNum = part.match(/^\d+/);
      if (leadNum) {
        segments.push({ kind: 'text', value: leadNum[0] });
        pos += leadNum[0].length;
      }
    }
    while (pos < part.length) {
      const numMatch = part.slice(pos).match(/^\d+/);
      if (numMatch && pos > 0) {
        segments.push({ kind: 'sub', value: numMatch[0] });
        pos += numMatch[0].length;
        continue;
      }
      const txtMatch = part.slice(pos).match(/^[^\d]+/) ?? [part[pos]];
      segments.push({ kind: 'text', value: txtMatch[0] });
      pos += txtMatch[0].length;
    }
  });

  if (chargeSup) {
    segments.push({ kind: 'sup', value: chargeSup });
  }

  return {
    formulaAscii: chargeSup ? `${body}^${chargeSup}` : body,
    segments,
    phase,
    symbol,
  };
}

export function parseEquationTerm(rawTerm: string): ParsedEquationTerm {
  const trimmed = rawTerm.trim();
  // Match leading integer, decimal, or simple fraction coefficient (e.g. "2", "2 ", "1/2 ")
  const coeffMatch = trimmed.match(/^(\d+(?:\/\d+|\.\d+)?)\s*(?=[A-Z[(])/);
  let coeffText = '';
  let coeff = 1;
  let rest = trimmed;
  if (coeffMatch) {
    coeffText = coeffMatch[1];
    if (coeffText.includes('/')) {
      const [num, den] = coeffText.split('/').map(Number);
      coeff = den ? num / den : 1;
    } else {
      coeff = Number(coeffText) || 1;
    }
    rest = trimmed.slice(coeffMatch[0].length).trim();
  }
  const tok = tokenizeChemicalFormula(rest);
  return {
    raw: trimmed,
    coeffText,
    coeff,
    formula: tok.formulaAscii,
    formulaAscii: tok.formulaAscii,
    segments: tok.segments,
    phase: tok.phase,
    symbol: tok.symbol,
  };
}

const INSOLUBLE_SOLIDS = new Set([
  'AgCl', 'AgBr', 'AgI', 'Ag2S', 'Ag2CrO4', 'Ag2O', 'Ag',
  'BaSO4', 'BaCO3', 'BaCrO4', 'BaSO3',
  'CaCO3', 'CaSO3', 'Ca3(PO4)2', 'CaF2',
  'PbSO4', 'PbCl2', 'PbI2', 'PbS', 'PbCrO4', 'Pb',
  'Cu(OH)2', 'CuO', 'Cu2O', 'CuS', 'CuI', 'Cu', 'Cu2[Fe(CN)6]',
  'Fe(OH)2', 'Fe(OH)3', 'FeO', 'Fe2O3', 'Fe3O4', 'FeS', 'Fe', 'KFe[Fe(CN)6]',
  'Al(OH)3', 'Al2O3', 'Al',
  'Zn(OH)2', 'ZnO', 'ZnS', 'Zn',
  'Mg(OH)2', 'MgCO3', 'MgO', 'Mg',
  'Mn(OH)2', 'MnO2', 'Ni(OH)2', 'Co(OH)2', 'BiI3',
  'S', 'C', 'SiO2', 'C6H2Br3OH', 'C6H2Br3NH2',
]);

const GAS_SPECIES = new Set([
  'H2', 'O2', 'N2', 'Cl2', 'CO2', 'CO', 'SO2', 'SO3', 'NO', 'NO2', 'N2O', 'NH3', 'H2S', 'CH4', 'C2H4', 'C2H2',
]);

const WEAK_OR_MOLECULAR = new Set([
  'H2O', 'H2O2', 'CH3COOH', 'HCOOH', 'H2CO3', 'H2SO3', 'H3PO4', 'HF', 'HClO', 'HNO2',
  'C2H5OH', 'CH3OH', 'C6H12O6', 'C12H22O11', 'C6H5OH', 'C6H5NH2', 'CH3NH2',
  'CH3COOC2H5', 'CH3COOCH3', 'Br2', 'I2', 'H2C2O4',
]);

const STRONG_DISSOCIATION: Record<string, Array<{ ion: string; count: number }>> = {
  HCl: [{ ion: 'H⁺', count: 1 }, { ion: 'Cl⁻', count: 1 }],
  HBr: [{ ion: 'H⁺', count: 1 }, { ion: 'Br⁻', count: 1 }],
  HI: [{ ion: 'H⁺', count: 1 }, { ion: 'I⁻', count: 1 }],
  HNO3: [{ ion: 'H⁺', count: 1 }, { ion: 'NO₃⁻', count: 1 }],
  H2SO4: [{ ion: 'H⁺', count: 2 }, { ion: 'SO₄²⁻', count: 1 }],
  NaOH: [{ ion: 'Na⁺', count: 1 }, { ion: 'OH⁻', count: 1 }],
  KOH: [{ ion: 'K⁺', count: 1 }, { ion: 'OH⁻', count: 1 }],
  LiOH: [{ ion: 'Li⁺', count: 1 }, { ion: 'OH⁻', count: 1 }],
  'Ba(OH)2': [{ ion: 'Ba²⁺', count: 1 }, { ion: 'OH⁻', count: 2 }],
  'Ca(OH)2': [{ ion: 'Ca²⁺', count: 1 }, { ion: 'OH⁻', count: 2 }],
  NaCl: [{ ion: 'Na⁺', count: 1 }, { ion: 'Cl⁻', count: 1 }],
  KCl: [{ ion: 'K⁺', count: 1 }, { ion: 'Cl⁻', count: 1 }],
  NaBr: [{ ion: 'Na⁺', count: 1 }, { ion: 'Br⁻', count: 1 }],
  KBr: [{ ion: 'K⁺', count: 1 }, { ion: 'Br⁻', count: 1 }],
  NaI: [{ ion: 'Na⁺', count: 1 }, { ion: 'I⁻', count: 1 }],
  KI: [{ ion: 'K⁺', count: 1 }, { ion: 'I⁻', count: 1 }],
  NaNO3: [{ ion: 'Na⁺', count: 1 }, { ion: 'NO₃⁻', count: 1 }],
  KNO3: [{ ion: 'K⁺', count: 1 }, { ion: 'NO₃⁻', count: 1 }],
  NH4Cl: [{ ion: 'NH₄⁺', count: 1 }, { ion: 'Cl⁻', count: 1 }],
  NH4NO3: [{ ion: 'NH₄⁺', count: 1 }, { ion: 'NO₃⁻', count: 1 }],
  '(NH4)2SO4': [{ ion: 'NH₄⁺', count: 2 }, { ion: 'SO₄²⁻', count: 1 }],
  Na2SO4: [{ ion: 'Na⁺', count: 2 }, { ion: 'SO₄²⁻', count: 1 }],
  K2SO4: [{ ion: 'K⁺', count: 2 }, { ion: 'SO₄²⁻', count: 1 }],
  Na2CO3: [{ ion: 'Na⁺', count: 2 }, { ion: 'CO₃²⁻', count: 1 }],
  K2CO3: [{ ion: 'K⁺', count: 2 }, { ion: 'CO₃²⁻', count: 1 }],
  NaHCO3: [{ ion: 'Na⁺', count: 1 }, { ion: 'HCO₃⁻', count: 1 }],
  KHCO3: [{ ion: 'K⁺', count: 1 }, { ion: 'HCO₃⁻', count: 1 }],
  Na2SO3: [{ ion: 'Na⁺', count: 2 }, { ion: 'SO₃²⁻', count: 1 }],
  Na2S: [{ ion: 'Na⁺', count: 2 }, { ion: 'S²⁻', count: 1 }],
  Na2S2O3: [{ ion: 'Na⁺', count: 2 }, { ion: 'S₂O₃²⁻', count: 1 }],
  Na3PO4: [{ ion: 'Na⁺', count: 3 }, { ion: 'PO₄³⁻', count: 1 }],
  CH3COONa: [{ ion: 'CH₃COO⁻', count: 1 }, { ion: 'Na⁺', count: 1 }],
  CH3COOK: [{ ion: 'CH₃COO⁻', count: 1 }, { ion: 'K⁺', count: 1 }],
  BaCl2: [{ ion: 'Ba²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  'Ba(NO3)2': [{ ion: 'Ba²⁺', count: 1 }, { ion: 'NO₃⁻', count: 2 }],
  CaCl2: [{ ion: 'Ca²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  'Ca(NO3)2': [{ ion: 'Ca²⁺', count: 1 }, { ion: 'NO₃⁻', count: 2 }],
  MgCl2: [{ ion: 'Mg²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  MgSO4: [{ ion: 'Mg²⁺', count: 1 }, { ion: 'SO₄²⁻', count: 1 }],
  ZnCl2: [{ ion: 'Zn²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  ZnSO4: [{ ion: 'Zn²⁺', count: 1 }, { ion: 'SO₄²⁻', count: 1 }],
  'Zn(NO3)2': [{ ion: 'Zn²⁺', count: 1 }, { ion: 'NO₃⁻', count: 2 }],
  CuSO4: [{ ion: 'Cu²⁺', count: 1 }, { ion: 'SO₄²⁻', count: 1 }],
  CuCl2: [{ ion: 'Cu²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  'Cu(NO3)2': [{ ion: 'Cu²⁺', count: 1 }, { ion: 'NO₃⁻', count: 2 }],
  FeCl2: [{ ion: 'Fe²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  FeSO4: [{ ion: 'Fe²⁺', count: 1 }, { ion: 'SO₄²⁻', count: 1 }],
  FeCl3: [{ ion: 'Fe³⁺', count: 1 }, { ion: 'Cl⁻', count: 3 }],
  'Fe2(SO4)3': [{ ion: 'Fe³⁺', count: 2 }, { ion: 'SO₄²⁻', count: 3 }],
  'Fe(NO3)3': [{ ion: 'Fe³⁺', count: 1 }, { ion: 'NO₃⁻', count: 3 }],
  AlCl3: [{ ion: 'Al³⁺', count: 1 }, { ion: 'Cl⁻', count: 3 }],
  'Al2(SO4)3': [{ ion: 'Al³⁺', count: 2 }, { ion: 'SO₄²⁻', count: 3 }],
  AgNO3: [{ ion: 'Ag⁺', count: 1 }, { ion: 'NO₃⁻', count: 1 }],
  'Pb(NO3)2': [{ ion: 'Pb²⁺', count: 1 }, { ion: 'NO₃⁻', count: 2 }],
  NiCl2: [{ ion: 'Ni²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  NiSO4: [{ ion: 'Ni²⁺', count: 1 }, { ion: 'SO₄²⁻', count: 1 }],
  CoCl2: [{ ion: 'Co²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  MnCl2: [{ ion: 'Mn²⁺', count: 1 }, { ion: 'Cl⁻', count: 2 }],
  MnSO4: [{ ion: 'Mn²⁺', count: 1 }, { ion: 'SO₄²⁻', count: 1 }],
  KMnO4: [{ ion: 'K⁺', count: 1 }, { ion: 'MnO₄⁻', count: 1 }],
  K2CrO4: [{ ion: 'K⁺', count: 2 }, { ion: 'CrO₄²⁻', count: 1 }],
  Na2CrO4: [{ ion: 'Na⁺', count: 2 }, { ion: 'CrO₄²⁻', count: 1 }],
  K2Cr2O7: [{ ion: 'K⁺', count: 2 }, { ion: 'Cr₂O₇²⁻', count: 1 }],
  'Na[Al(OH)4]': [{ ion: 'Na⁺', count: 1 }, { ion: '[Al(OH)₄]⁻', count: 1 }],
  NaAlO2: [{ ion: 'Na⁺', count: 1 }, { ion: 'AlO₂⁻', count: 1 }],
};

export function formatFormulaUnicode(asciiFormula: string): string {
  const tok = tokenizeChemicalFormula(asciiFormula);
  const body = tok.segments
    .map(seg => {
      if (seg.kind === 'sub') return [...seg.value].map(c => TO_SUB[Number(c)] ?? c).join('');
      if (seg.kind === 'sup') {
        return [...seg.value]
          .map(c => (c === '+' ? '⁺' : c === '-' ? '⁻' : TO_SUP[Number(c)] ?? c))
          .join('');
      }
      return seg.value;
    })
    .join('');
  return `${body}${tok.phase ? `(${tok.phase})` : ''}${tok.symbol ?? ''}`;
}

function gcd(a: number, b: number): number {
  let x = Math.round(Math.abs(a));
  let y = Math.round(Math.abs(b));
  while (y > 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function deriveIonicBreakdown(
  reactants: ParsedEquationTerm[],
  products: ParsedEquationTerm[],
  arrow: string,
  condition?: string,
): { completeIonic?: string; netIonic?: string; spectatorIons: string[] } {
  // Do not dissociate dry thermal / gas-solid reactions (e.g. pyrolysis, combustion)
  if (/t°|nhiệt|đốt|nóng chảy/i.test(condition ?? '') && !reactants.some(r => r.phase === 'aq' || r.phase === 'dd')) {
    const anyAq = [...reactants, ...products].some(t => STRONG_DISSOCIATION[identifySpecies(t.formulaAscii).formula]);
    const hasSolidOnlyReactants = reactants.every(r => INSOLUBLE_SOLIDS.has(identifySpecies(r.formulaAscii).formula) || GAS_SPECIES.has(identifySpecies(r.formulaAscii).formula));
    if (!anyAq || hasSolidOnlyReactants) return { spectatorIons: [] };
  }

  const expandSide = (terms: ParsedEquationTerm[]) => {
    const list: Array<{ species: string; count: number; dissociated: boolean }> = [];
    let anyDissociated = false;
    for (const t of terms) {
      if (!Number.isInteger(t.coeff) || t.coeff <= 0) return null;
      const id = identifySpecies(t.formulaAscii).formula;
      const explicitSolidOrGas = t.phase === 's' || t.phase === 'r' || t.phase === 'g' || t.phase === 'k' || t.symbol === '↓' || t.symbol === '↑';
      const strong = !explicitSolidOrGas && !INSOLUBLE_SOLIDS.has(id) && !GAS_SPECIES.has(id) && !WEAK_OR_MOLECULAR.has(id)
        ? STRONG_DISSOCIATION[id]
        : undefined;
      if (strong) {
        anyDissociated = true;
        for (const { ion, count } of strong) {
          const existing = list.find(x => x.species === ion);
          if (existing) existing.count += t.coeff * count;
          else list.push({ species: ion, count: t.coeff * count, dissociated: true });
        }
      } else {
        const suffix = INSOLUBLE_SOLIDS.has(id) && !['Na', 'K', 'Li', 'Ca', 'Mg', 'Al', 'Zn', 'Fe', 'Cu', 'Ag', 'Pb', 'C', 'S'].includes(id) && t.phase !== 's'
          ? (products.includes(t) ? '↓' : '')
          : GAS_SPECIES.has(id) && products.includes(t) && !reactants.some(r => identifySpecies(r.formulaAscii).formula === id)
            ? '↑'
            : '';
        const disp = formatFormulaUnicode(id) + suffix;
        const existing = list.find(x => x.species === disp);
        if (existing) existing.count += t.coeff;
        else list.push({ species: disp, count: t.coeff, dissociated: false });
      }
    }
    return anyDissociated ? list : null;
  };

  const left = expandSide(reactants);
  const right = expandSide(products);
  if (!left || !right) return { spectatorIons: [] };

  const formatSide = (items: Array<{ species: string; count: number }>) =>
    items.map(it => `${it.count === 1 ? '' : it.count}${it.species}`).join(' + ');

  const completeIonic = `${formatSide(left)} ${arrow} ${formatSide(right)}`;

  const leftNet = left.map(x => ({ ...x }));
  const rightNet = right.map(x => ({ ...x }));
  const spectators = new Set<string>();

  for (const l of leftNet) {
    const r = rightNet.find(x => x.species === l.species && x.count > 0);
    if (r) {
      const cancel = Math.min(l.count, r.count);
      if (cancel > 0) {
        l.count -= cancel;
        r.count -= cancel;
        spectators.add(l.species);
      }
    }
  }

  const remLeft = leftNet.filter(x => x.count > 0);
  const remRight = rightNet.filter(x => x.count > 0);
  if (!remLeft.length || !remRight.length) {
    return { completeIonic, spectatorIons: [...spectators] };
  }

  const allCounts = [...remLeft, ...remRight].map(x => x.count);
  const divisor = allCounts.reduce((acc, c) => gcd(acc, c), allCounts[0]);
  for (const item of [...remLeft, ...remRight]) item.count = Math.round(item.count / divisor);

  const candidateNet = `${formatSide(remLeft)} ${arrow} ${formatSide(remRight)}`;
  const check = auditDisplayedEquation(candidateNet);
  if (check.length && check.every(c => c.valid)) {
    return { completeIonic, netIonic: candidateNet, spectatorIons: [...spectators] };
  }
  return { spectatorIons: [] };
}

const FIXED_OXIDATION: Record<string, number> = {
  Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Ag: 1,
  Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2, Zn: 2,
  Al: 3, F: -1,
};

const RADICAL_CHARGES: Array<{ pattern: RegExp; atoms: Record<string, number>; ox: Record<string, number>; charge: number }> = [
  { pattern: /SO4/g, atoms: { S: 1, O: 4 }, ox: { S: 6, O: -2 }, charge: -2 },
  { pattern: /SO3/g, atoms: { S: 1, O: 3 }, ox: { S: 4, O: -2 }, charge: -2 },
  { pattern: /NO3/g, atoms: { N: 1, O: 3 }, ox: { N: 5, O: -2 }, charge: -1 },
  { pattern: /NO2/g, atoms: { N: 1, O: 2 }, ox: { N: 3, O: -2 }, charge: -1 },
  { pattern: /CO3/g, atoms: { C: 1, O: 3 }, ox: { C: 4, O: -2 }, charge: -2 },
  { pattern: /PO4/g, atoms: { P: 1, O: 4 }, ox: { P: 5, O: -2 }, charge: -3 },
  { pattern: /NH4/g, atoms: { N: 1, H: 4 }, ox: { N: -3, H: 1 }, charge: 1 },
  { pattern: /NH3/g, atoms: { N: 1, H: 3 }, ox: { N: -3, H: 1 }, charge: 0 },
  { pattern: /OH/g, atoms: { O: 1, H: 1 }, ox: { O: -2, H: 1 }, charge: -1 },
  { pattern: /CN/g, atoms: { C: 1, N: 1 }, ox: { C: 2, N: -3 }, charge: -1 },
  { pattern: /SCN/g, atoms: { S: 1, C: 1, N: 1 }, ox: { S: -2, C: 4, N: -3 }, charge: -1 },
];

/** Computes formal oxidation states for inorganic formulas to detect redox electron transfer. */
export function inferElementOxidationStates(formulaInput: string): Record<string, number> | null {
  try {
    const clean = normalizeFormulaToAscii(formulaInput).split(/[·.]/)[0]; // ignore crystallization water
    const comp = readComposition(clean);
    const elements = Object.keys(comp.atoms);
    if (elements.length === 0) return null;
    if (elements.length === 1) {
      const el = elements[0];
      return { [el]: comp.charge / comp.atoms[el] };
    }

    // Special peroxides & superoxides & thiosulfate/tetrathionate
    const bare = identifySpecies(clean).formula;
    if (bare === 'H2O2' || bare === 'Na2O2' || bare === 'BaO2') {
      const cation = elements.find(e => e !== 'O')!;
      return { [cation]: FIXED_OXIDATION[cation] ?? 1, O: -1 };
    }
    if (bare === 'Fe3O4') return { Fe: 8 / 3, O: -2 };

    const ox: Record<string, number> = {};
    const remainingAtoms = { ...comp.atoms };
    let remainingCharge = comp.charge;

    // Strip known polyatomic radicals when salt has >= 3 elements
    if (elements.length >= 3) {
      for (const rad of RADICAL_CHARGES) {
        if (clean.includes(rad.pattern.source)) {
          // Estimate count ONLY if all radical atoms exist in remainingAtoms
          const parenMatch = clean.match(new RegExp(`\\(${rad.pattern.source}\\)(\\d+)`));
          const count = parenMatch ? Number(parenMatch[1]) : 1;
          const fits = Object.entries(rad.atoms).every(([el, n]) => (remainingAtoms[el] ?? 0) >= n * count);
          const leavesSomething = Object.entries(remainingAtoms).some(([el, n]) => n > (rad.atoms[el] ?? 0) * count);
          if (fits && leavesSomething) {
            for (const [el, val] of Object.entries(rad.ox)) ox[el] = val;
            for (const [el, n] of Object.entries(rad.atoms)) {
              remainingAtoms[el] -= n * count;
              if (remainingAtoms[el] <= 0) delete remainingAtoms[el];
            }
            remainingCharge -= rad.charge * count;
          }
        }
      }
    }

    for (const el of Object.keys(remainingAtoms)) {
      if (FIXED_OXIDATION[el] !== undefined) {
        ox[el] = FIXED_OXIDATION[el];
        remainingCharge -= FIXED_OXIDATION[el] * remainingAtoms[el];
        delete remainingAtoms[el];
      }
    }

    if (remainingAtoms.H !== undefined && Object.keys(remainingAtoms).length > 1) {
      ox.H = 1;
      remainingCharge -= 1 * remainingAtoms.H;
      delete remainingAtoms.H;
    }
    if (remainingAtoms.O !== undefined && Object.keys(remainingAtoms).length > 1) {
      ox.O = -2;
      remainingCharge -= -2 * remainingAtoms.O;
      delete remainingAtoms.O;
    }
    if (Object.keys(remainingAtoms).length > 1) {
      for (const hal of ['Cl', 'Br', 'I', 'S']) {
        if (remainingAtoms[hal] !== undefined && Object.keys(remainingAtoms).length > 1 && !remainingAtoms.O) {
          const v = hal === 'S' ? -2 : -1;
          ox[hal] = v;
          remainingCharge -= v * remainingAtoms[hal];
          delete remainingAtoms[hal];
        }
      }
    }

    const leftKeys = Object.keys(remainingAtoms);
    if (leftKeys.length === 1) {
      const last = leftKeys[0];
      ox[last] = remainingCharge / remainingAtoms[last];
      return ox;
    }
    return Object.keys(ox).length === elements.length ? ox : null;
  } catch {
    return null;
  }
}

function formatOxNumber(n: number): string {
  if (Math.abs(n) < 1e-6) return '0';
  const rounded = Number.isInteger(n) ? String(Math.abs(n)) : n.toFixed(1);
  return `${n > 0 ? '+' : '-'}${rounded}`;
}

export function analyzeChemicalEquation(
  equationInput: string,
  explicitIonic?: string,
  explicitCondition?: string,
  family?: string,
): AnalyzedEquation {
  // Strip trailing parenthetical prose annotations like "(Xanh thẫm)" or "(Thăng hoa)" that are not phase tags
  let cleaned = equationInput
    .trim()
    .replace(/\s+\((?!(?:aq|s|l|g|r|dd|k|conc|dil|đặc|loãng|\d*[+-])\))[^)]+\)\s*$/i, '')
    .trim();

  // Extract inline decorated arrows such as "⎯⎯t°⎯→", "—(t°)→", "--MnO2-->"
  let extractedCondition = explicitCondition?.trim() || undefined;
  const inlineCondMatch = cleaned.match(/\s*[—⎯-]{1,4}\s*\(?([^→⟶>=()—⎯-]+?)\)?\s*[—⎯-]{0,4}\s*(?:->|→|⟶)\s*/);
  if (inlineCondMatch) {
    if (!extractedCondition) {
      extractedCondition = inlineCondMatch[1].trim();
    }
    cleaned = cleaned.replace(inlineCondMatch[0], ' → ');
  }

  const isReversible = /<=>|<->|⇌/.test(cleaned);
  const arrowRegex = /\s*(?:<=>|<->|->|→|⇌|⟶)\s*/;
  const parts = cleaned.split(arrowRegex);

  const reactants = (parts[0] ?? '')
    .split(/\s+\+\s+/)
    .filter(Boolean)
    .map(parseEquationTerm);
  const products = (parts[1] ?? '')
    .split(/\s+\+\s+/)
    .map(tok => tok.trim())
    // Ignore heat symbol "+ Q" at end of exothermic textbook equations
    .filter(tok => Boolean(tok) && !/^Q\b/i.test(tok))
    .map(parseEquationTerm);

  const arrowChar = isReversible ? '⇌' : '→';
  const derived = deriveIonicBreakdown(reactants, products, arrowChar, extractedCondition);
  const netIonic = explicitIonic?.trim() || derived.netIonic;

  // Redox detection across reactants & products
  // Cancel atoms that retain their oxidation state before pairing changes.
  // Otherwise chlorate and chloride on both sides look like electron transfer.
  function inventory(terms: ParsedEquationTerm[]) {
    const states = new Map<string, Array<{ ox: number; formula: string; count: number }>>();
    for (const term of terms) {
      const map = inferElementOxidationStates(term.formulaAscii);
      if (!map) continue;
      const { atoms } = readComposition(normalizeFormulaToAscii(term.formulaAscii).split(/[·.]/)[0]);
      for (const [el, ox] of Object.entries(map)) {
        if (!states.has(el)) states.set(el, []);
        states.get(el)!.push({ ox, formula: formatFormulaUnicode(term.formulaAscii), count: term.coeff * atoms[el] });
      }
    }
    return states;
  }
  const rOxByEl = inventory(reactants);
  const pOxByEl = inventory(products);

  const redoxSteps: RedoxHalfStep[] = [];
  for (const [el, rEntries] of rOxByEl.entries()) {
    const pEntries = pOxByEl.get(el);
    if (!pEntries || family === 'precipitation') continue;
    for (const r of rEntries) {
      for (const p of pEntries) {
        if (r.ox !== p.ox) continue;
        const unchanged = Math.min(r.count, p.count);
        r.count -= unchanged;
        p.count -= unchanged;
      }
    }
    for (const rItem of rEntries) {
      for (const pItem of pEntries) {
        if (rItem.count <= 1e-9 || pItem.count <= 1e-9) continue;
        const diff = pItem.ox - rItem.ox;
        if (Math.abs(diff) >= 0.45 && Number.isInteger(Math.round(diff))) {
          const nElec = Math.abs(Math.round(diff));
          const role = diff > 0 ? 'oxidation' : 'reduction';
          if (!redoxSteps.some(s => s.element === el && s.role === role)) {
            const oxFrom = formatOxNumber(rItem.ox);
            const oxTo = formatOxNumber(pItem.ox);
            redoxSteps.push({
              role,
              element: el,
              fromOx: rItem.ox,
              toOx: pItem.ox,
              electronsPerAtom: nElec,
              agentFormula: rItem.formula,
              display_vi:
                role === 'oxidation'
                  ? `${el}(${oxFrom}) → ${el}(${oxTo}) + ${nElec}e (Quá trình oxi hóa)`
                  : `${el}(${oxFrom}) + ${nElec}e → ${el}(${oxTo}) (Quá trình khử)`,
              display_en:
                role === 'oxidation'
                  ? `${el}(${oxFrom}) → ${el}(${oxTo}) + ${nElec}e⁻ (Oxidation)`
                  : `${el}(${oxFrom}) + ${nElec}e⁻ → ${el}(${oxTo}) (Reduction)`,
            });
          }
        }
      }
    }
  }

  const hasOx = redoxSteps.some(s => s.role === 'oxidation');
  const hasRed = redoxSteps.some(s => s.role === 'reduction');
  const isRedox = hasOx && hasRed;
  const reducingAgent = isRedox ? redoxSteps.find(s => s.role === 'oxidation')?.agentFormula : undefined;
  const oxidizingAgent = isRedox ? redoxSteps.find(s => s.role === 'reduction')?.agentFormula : undefined;

  let classification_vi = 'Phản ứng hóa học';
  let classification_en = 'Chemical Reaction';
  if (isRedox) {
    if (reactants.length === 1 && products.length > 1) {
      // Stoichiometry alone cannot establish heat as the trigger. In
      // peroxide, oxygen at -1 both oxidizes to 0 and reduces to -2.
      const disproportionation = redoxSteps.some(ox => ox.role === 'oxidation' &&
        redoxSteps.some(red => red.role === 'reduction' && red.element === ox.element && red.fromOx === ox.fromOx));
      const heat = /t°|nhiệt|đun nóng|heat|Δ|\d\s*°C/i.test(extractedCondition ?? '');
      classification_vi = disproportionation ? 'Phản ứng tự oxi hóa – khử'
        : heat ? 'Phản ứng nhiệt phân oxi hóa – khử' : 'Phản ứng phân hủy oxi hóa – khử';
      classification_en = disproportionation ? 'Disproportionation'
        : heat ? 'Redox Thermal Decomposition' : 'Redox Decomposition';
    } else {
      classification_vi = 'Phản ứng oxi hóa – khử';
      classification_en = 'Redox Reaction';
    }
  } else if (family === 'precipitation') {
    classification_vi = 'Phản ứng kết tủa';
    classification_en = 'Precipitation';
  } else if (isReversible) {
    classification_vi = 'Phản ứng thuận nghịch / Cân bằng';
    classification_en = 'Reversible Equilibrium';
  } else if (netIonic && /^H⁺.*OH⁻.*→.*H₂O/.test(netIonic.replace(/\([a-z]+\)/gi, ''))) {
    classification_vi = 'Phản ứng trung hòa Axit – Bazơ';
    classification_en = 'Acid–Base Neutralization';
  } else if (products.some(p => /\[.+\]/.test(p.formulaAscii))) {
    classification_vi = 'Phản ứng tạo phức chất';
    classification_en = 'Complexation Reaction';
  } else if (reactants.length === 1 && products.length > 1) {
    classification_vi = 'Phản ứng phân hủy';
    classification_en = 'Decomposition Reaction';
  } else if (derived.netIonic || explicitIonic) {
    classification_vi = 'Phản ứng trao đổi ion trong dung dịch';
    classification_en = 'Aqueous Metathesis / Ion-Exchange';
  }

  const unicodeSide = (terms: ParsedEquationTerm[]) =>
    terms.map(t => `${t.coeffText}${formatFormulaUnicode(t.formulaAscii)}${t.phase ? `(${t.phase})` : ''}${t.symbol ?? ''}`).join(' + ');
  const unicodeText = `${unicodeSide(reactants)} ${arrowChar} ${unicodeSide(products)}`;

  const latexTerm = (t: ParsedEquationTerm) => {
    const body = t.segments
      .map(s => (s.kind === 'sub' ? `_{${s.value}}` : s.kind === 'sup' ? `^{${s.value}}` : s.kind === 'dot' ? ' \\cdot ' : `\\text{${s.value}}`))
      .join('');
    return `${t.coeffText ? `${t.coeffText}\\,` : ''}${body}${t.phase ? `\\text{(${t.phase})}` : ''}${t.symbol === '↓' ? '\\downarrow' : t.symbol === '↑' ? '\\uparrow' : ''}`;
  };
  const latexCond = extractedCondition === 't°' ? 't^\\circ' : extractedCondition ? `\\text{${extractedCondition}}` : undefined;
  const latexArrow = isReversible
    ? latexCond ? `\\xrightleftharpoons{${latexCond}}` : '\\rightleftharpoons'
    : latexCond ? `\\xrightarrow{${latexCond}}` : '\\longrightarrow';
  const latexText = `${reactants.map(latexTerm).join(' + ')} ${latexArrow} ${products.map(latexTerm).join(' + ')}`;

  return {
    rawEquation: equationInput.trim(),
    isReversible,
    condition: extractedCondition,
    reactants,
    products,
    completeIonic: derived.completeIonic,
    netIonic,
    spectatorIons: derived.spectatorIons,
    isRedox,
    classification_vi,
    classification_en,
    redoxSteps: isRedox ? redoxSteps : [],
    reducingAgent,
    oxidizingAgent,
    unicodeText,
    latexText,
  };
}

export interface LiveStoichiometryRow {
  formula: string;
  role: 'reactant' | 'product';
  coeff: number;
  currentMoles: number;
  currentMass_g: number;
  status_vi: string;
  status_en: string;
}

export function computeLiveVesselStoichiometry(
  analyzed: AnalyzedEquation,
  vessel?: Pick<VesselState, 'contents'> | null,
): LiveStoichiometryRow[] {
  if (!vessel || !vessel.contents.length) return [];
  const rows: LiveStoichiometryRow[] = [];

  const sumSpecies = (formulaAscii: string) => {
    const target = identifySpecies(formulaAscii).formula;
    let moles = 0;
    let mass_g = 0;
    for (const c of vessel.contents) {
      if (identifySpecies(c.formula).formula === target && c.moles > 1e-12) {
        moles += c.moles;
        mass_g += c.mass_g;
      }
    }
    return { moles, mass_g };
  };

  for (const r of analyzed.reactants) {
    const { moles, mass_g } = sumSpecies(r.formulaAscii);
    const exhausted = moles <= 1e-6;
    rows.push({
      formula: formatFormulaUnicode(r.formulaAscii),
      role: 'reactant',
      coeff: r.coeff,
      currentMoles: moles,
      currentMass_g: mass_g,
      status_vi: exhausted ? 'Đã phản ứng hết' : 'Còn dư trong hệ',
      status_en: exhausted ? 'Limiting / Exhausted' : 'Remaining in system',
    });
  }

  for (const p of analyzed.products) {
    const { moles, mass_g } = sumSpecies(p.formulaAscii);
    if (identifySpecies(p.formulaAscii).formula === 'H2O') continue;
    rows.push({
      formula: formatFormulaUnicode(p.formulaAscii),
      role: 'product',
      coeff: p.coeff,
      currentMoles: moles,
      currentMass_g: mass_g,
      status_vi: moles > 1e-6 ? 'Sản phẩm sinh ra' : 'Đã thoát khí / chuyển tiếp',
      status_en: moles > 1e-6 ? 'Formed in vessel' : 'Evolved / Consumed',
    });
  }

  return rows;
}
