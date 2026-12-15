import type { ChemicalDefinition, SolidMorphology } from '../types/chemistry';

/** Stock identity includes preparation/form. Never use this table to assign a
 * phase to reaction products or to turn an aqueous stock into the pure solid.
 * RGB, roughness and glyph dimensions are illustrative, not measured spectra.
 * Physical descriptions and limitations: docs/research/stock-and-product-appearance.vi.md.
 */
export const COLORLESS_STOCKS = new Set([
  'H2O', 'HCl (dil)', 'H2SO4 (dil)', 'H2SO4 (conc)', 'NaOH',
  'Phenolphthalein', 'NaNO3', 'AgNO3', 'BaCl2', 'Na2SO4', 'Na2CO3',
  'KI', 'Pb(NO3)2', 'H2O2 (30%)', 'NH3', 'HNO3 (conc)', 'KSCN',
  'H2C2O4', 'Na2S2O3', 'KIO3', 'NaHSO3', 'Al2(SO4)3', 'Ca(OH)2',
  'CaCl2', 'CH3COOH (dil)', 'CH3COOH (glacial)', 'NH3 (aq)', 'KOH',
  'C2H5OH', 'CH3COCH3', 'Hexane', 'CO2(aq)', 'CH3COOH', 'CH3COONa',
  'CH3COOK', 'NH4Cl(aq)', 'HNO3 (dil)', 'H3PO4', 'Ba(OH)2', 'AlCl3',
  'ZnSO4', 'MgCl2', 'KBr', 'Na2SO3', '(NH4)2SO4', 'Na2C2O4',
  'C3H5(OH)3', 'C12H22O11', 'CH3CHO', 'HCHO',
]);

export const STOCK_FORM_OVERRIDES: Readonly<Record<string, SolidMorphology>> = {
  'Fe': 'POWDER', 'Fe (nail)': 'NAIL', 'Al': 'FOIL', 'Al (foil)': 'FOIL',
};

const solidColors: Readonly<Record<string, string>> = {
  I2: '#302e36', 'I2 (solid)': '#302e36',
  Fe: '#4a4f54', 'Fe (filings)': '#62666b', 'Fe (nail)': '#85888c',
  Cu: '#b87346', 'Cu (turnings)': '#b87346',
  Mg: '#bdc1c4', 'Mg (ribbon)': '#bdc1c4', 'Mg (powder)': '#94979a',
  Al: '#c6c9cb', 'Al (foil)': '#c6c9cb',
  Zn: '#9ca2a5', 'Zn (granules)': '#9ca2a5', 'Zn (dust)': '#737a7e',
  MnO2: '#29272a', CuO: '#242225', Fe2O3: '#8e3c2e',
  S: '#ecd967', 'C (Carbon)': '#242424',
  'KMnO4 (solid)': '#322637', 'K2Cr2O7 (solid)': '#d96b28',
  'CuSO4·5H2O': '#2589c5', 'CuSO4': '#f1f5f9',
  'CoCl2.6H2O': '#be6686', 'CoCl2·6H2O': '#be6686', 'CoCl2': '#38bdf8',
  'NiSO4.6H2O': '#459f82', 'NiSO4·6H2O': '#459f82',
  'FeSO4.7H2O': '#a1bd9c', 'FeSO4·7H2O': '#a1bd9c', 'FeSO4': '#f1f5f9',
  'Li': '#d1d5db', 'Be': '#94a3b8', 'Ca': '#9ca3af', 'MgO': '#f8fafc', 'FeS': '#27272a',
  'CaC2': '#52525b', 'KClO3': '#f8fafc', '(NH4)2Cr2O7': '#ea580c',
  'Al (powder)': '#94a3b8', 'B': '#44403c', 'H3BO3': '#f8fafc', 'CO2 (s)': '#f1f5f9',
  'Si': '#475569', 'SiO2': '#f8fafc', 'P4': '#fef08a', 'P2O5': '#ffffff', 'CaF2': '#f1f5f9',
};

/** Apply only known, full stock identities; unfamiliar chemicals keep their
 * declared appearance rather than being silently made clear or metallic. */
export function applyStockAppearance(chemical: ChemicalDefinition): void {
  if (chemical.type === 'liquid' && COLORLESS_STOCKS.has(chemical.formula)) chemical.color = '#ffffff';
  if (chemical.type === 'solid' && solidColors[chemical.formula]) chemical.color = solidColors[chemical.formula];
  if (STOCK_FORM_OVERRIDES[chemical.formula]) chemical.solidMorphology = STOCK_FORM_OVERRIDES[chemical.formula];
}

export function stockSolidMaterial(chemical: ChemicalDefinition | undefined, morphology: SolidMorphology, formulaFallback?: string) {
  const effectiveFormula = chemical?.formula ?? formulaFallback ?? '';
  const metal = chemical?.category === 'metal'
    || /^(Fe|Cu|Zn|Mg|Al|Na|K|Li|Be|Ca)(?: \([^)]*\))?$/.test(effectiveFormula);
  const iodine = morphology === 'LUSTROUS_PLATES';
  const crystal = ['CUBIC_CRYSTAL', 'PRISMATIC_CRYSTAL', 'TABULAR_CRYSTAL', 'HYDRATE_CRYSTAL'].includes(morphology);
  return {
    color: chemical?.color ?? solidColors[effectiveFormula] ?? '#9c9c9c',
    // Ionic crystals are dielectrics, including dark permanganate. Metal
    // powders have a rough oxide-covered appearance rather than chrome dust.
    metalness: metal ? (morphology === 'POWDER' ? 0.15 : 0.88) : iodine ? 0.35 : 0,
    roughness: metal ? (morphology === 'POWDER' ? 0.98 : morphology === 'FILINGS' ? 0.48 : 0.28)
      : iodine ? 0.28 : crystal ? 0.27 : 0.93,
    // Qualitative surface finish: rolled/drawn metal can have directional
    // highlights. No film or emission is invented for a dry ionic crystal.
    anisotropy: metal && ['NAIL', 'FOIL', 'RIBBON', 'TURNINGS', 'FILINGS'].includes(morphology) ? 0.35 : 0,
    specularIntensity: crystal ? 0.9 : 0.5,
    flatShading: crystal || iodine,
  };
}

export function stockPhase(chemical: ChemicalDefinition): 's' | 'l' | 'aq' | 'g' {
  if (chemical.type === 'solid') return 's';
  if (chemical.type === 'gas') return 'g';
  return chemical.formula !== 'H2O' && (chemical.defaultConcentration ?? 0) > 0 ? 'aq' : 'l';
}
