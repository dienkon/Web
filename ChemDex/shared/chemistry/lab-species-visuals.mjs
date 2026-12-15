// Unified species visual, gas, precipitate, chromophore, and flame-emission registry
// shared by BOTH ChemDex Lab 3D and ChemDex Lab 2D.

export const SHARED_GAS_PROFILES = {
  H2:   { formula: 'H2',   molarMass: 2.016,  densityRelAir: 0.07, colorHex: '#f8fafc', opacity: 0.14, fumeType: 'steam',    hazardous: false, flammable: true,  label_vi: 'Khí H₂ không màu, rất nhẹ, dễ cháy nổ' },
  O2:   { formula: 'O2',   molarMass: 32.00,  densityRelAir: 1.10, colorHex: '#e0f2fe', opacity: 0.12, fumeType: 'steam',    hazardous: false, flammable: false, label_vi: 'Khí O₂ không màu, duy trì sự cháy' },
  N2:   { formula: 'N2',   molarMass: 28.01,  densityRelAir: 0.97, colorHex: '#f1f5f9', opacity: 0.10, fumeType: 'steam',    hazardous: false, flammable: false, label_vi: 'Khí N₂ không màu, trơ' },
  N2O:  { formula: 'N2O',  molarMass: 44.01,  densityRelAir: 1.52, colorHex: '#f1f5f9', opacity: 0.14, fumeType: 'co2',      hazardous: false, flammable: false, label_vi: 'Khí N₂O không màu' },
  CO2:  { formula: 'CO2',  molarMass: 44.01,  densityRelAir: 1.52, colorHex: '#f8fafc', opacity: 0.24, fumeType: 'co2',      hazardous: false, flammable: false, label_vi: 'Khí CO₂ không màu, nặng hơn không khí' },
  CO:   { formula: 'CO',   molarMass: 28.01,  densityRelAir: 0.97, colorHex: '#e2e8f0', opacity: 0.14, fumeType: 'steam',    hazardous: true,  flammable: true,  label_vi: 'Khí CO không màu, rất độc' },
  NH3:  { formula: 'NH3',  molarMass: 17.03,  densityRelAir: 0.59, colorHex: '#f8fafc', opacity: 0.24, fumeType: 'nh4cl',    hazardous: true,  flammable: false, label_vi: 'Khí NH₃ không màu, nhẹ hơn không khí, mùi khai' },
  HCl:  { formula: 'HCl',  molarMass: 36.46,  densityRelAir: 1.26, colorHex: '#f8fafc', opacity: 0.34, fumeType: 'hcl_mist', hazardous: true,  flammable: false, label_vi: 'Khí HCl bốc khói trắng trong không khí ẩm' },
  HBr:  { formula: 'HBr',  molarMass: 80.91,  densityRelAir: 2.79, colorHex: '#f8fafc', opacity: 0.34, fumeType: 'hcl_mist', hazardous: true,  flammable: false, label_vi: 'Khí HBr bốc khói trắng trong không khí ẩm' },
  SO2:  { formula: 'SO2',  molarMass: 64.07,  densityRelAir: 2.21, colorHex: '#f1f5f9', opacity: 0.34, fumeType: 'so2',      hazardous: true,  flammable: false, label_vi: 'Khí SO₂ nặng hơn không khí, mùi hắc độc' },
  H2S:  { formula: 'H2S',  molarMass: 34.08,  densityRelAir: 1.18, colorHex: '#fefce8', opacity: 0.28, fumeType: 'h2s',      hazardous: true,  flammable: true,  label_vi: 'Khí H₂S mùi trứng thối, độc' },
  NO:   { formula: 'NO',   molarMass: 30.01,  densityRelAir: 1.04, colorHex: '#fed7aa', opacity: 0.22, fumeType: 'no2',      hazardous: true,  flammable: false, label_vi: 'Khí NO không màu, hóa nâu đỏ nhanh ngoài không khí' },
  NO2:  { formula: 'NO2',  molarMass: 46.01,  densityRelAir: 1.59, colorHex: '#b45309', opacity: 0.72, fumeType: 'no2',      hazardous: true,  flammable: false, label_vi: 'Khí NO₂ màu nâu đỏ, nặng hơn không khí, độc' },
  Cl2:  { formula: 'Cl2',  molarMass: 70.91,  densityRelAir: 2.45, colorHex: '#a3e635', opacity: 0.56, fumeType: 'cl2',      hazardous: true,  flammable: false, label_vi: 'Khí Cl₂ màu vàng lục, nặng gấp 2.45 lần không khí, rất độc' },
  Br2:  { formula: 'Br2',  molarMass: 159.81, densityRelAir: 5.51, colorHex: '#7c2d12', opacity: 0.78, fumeType: 'br2',      hazardous: true,  flammable: false, label_vi: 'Hơi Br₂ màu nâu đỏ đậm, rất nặng và độc' },
  I2:   { formula: 'I2',   molarMass: 253.81, densityRelAir: 8.76, colorHex: '#7e22ce', opacity: 0.76, fumeType: 'iodine',   hazardous: true,  flammable: false, label_vi: 'Hơi I₂ màu tím thẫm, rất nặng' },
  CH4:  { formula: 'CH4',  molarMass: 16.04,  densityRelAir: 0.55, colorHex: '#f8fafc', opacity: 0.14, fumeType: 'steam',    hazardous: false, flammable: true,  label_vi: 'Khí CH₄ không màu, nhẹ hơn không khí, dễ cháy' },
  C2H4: { formula: 'C2H4', molarMass: 28.05,  densityRelAir: 0.97, colorHex: '#f8fafc', opacity: 0.16, fumeType: 'steam',    hazardous: false, flammable: true,  label_vi: 'Khí C₂H₄ không màu, dễ cháy' },
  C2H2: { formula: 'C2H2', molarMass: 26.04,  densityRelAir: 0.90, colorHex: '#f8fafc', opacity: 0.18, fumeType: 'steam',    hazardous: false, flammable: true,  label_vi: 'Khí C₂H₂ không màu, cháy sáng' },
  SiF4: { formula: 'SiF4', molarMass: 104.08, densityRelAir: 3.59, colorHex: '#f8fafc', opacity: 0.38, fumeType: 'hcl_mist', hazardous: true,  flammable: false, label_vi: 'Khí SiF₄ bốc khói trắng trong không khí ẩm' },
  F2:   { formula: 'F2',   molarMass: 38.00,  densityRelAir: 1.31, colorHex: '#ecfccb', opacity: 0.42, fumeType: 'cl2',      hazardous: true,  flammable: false, label_vi: 'Khí F₂ màu vàng lục rất nhạt, oxi hóa cực mạnh và rất độc' },
  HF:   { formula: 'HF',   molarMass: 20.01,  densityRelAir: 0.69, colorHex: '#f8fafc', opacity: 0.44, fumeType: 'hcl_mist', hazardous: true,  flammable: false, label_vi: 'Khí/sương HF bốc khói trắng, ăn mòn thủy tinh và cực độc' },
  Ne:   { formula: 'Ne',   molarMass: 20.18,  densityRelAir: 0.70, colorHex: '#ff5722', opacity: 0.08, fumeType: 'steam',    hazardous: false, flammable: false, label_vi: 'Khí hiếm Ne trơ hóa học, phát sáng đỏ cam rực (640 nm) khi phóng điện cao áp' },
  PH3:  { formula: 'PH3',  molarMass: 34.00,  densityRelAir: 1.17, colorHex: '#f8fafc', opacity: 0.38, fumeType: 'nh4cl',    hazardous: true,  flammable: true,  label_vi: 'Khí PH₃ độc, tự bốc cháy ngoài không khí tạo vòng khói trắng' },
  CF4:  { formula: 'CF4',  molarMass: 88.00,  densityRelAir: 3.04, colorHex: '#f1f5f9', opacity: 0.14, fumeType: 'co2',      hazardous: false, flammable: false, label_vi: 'Khí CF₄ không màu, nặng hơn không khí' },
  H2O:  { formula: 'H2O',  molarMass: 18.02,  densityRelAir: 0.62, colorHex: '#f8fafc', opacity: 0.28, fumeType: 'steam',    hazardous: false, flammable: false, label_vi: 'Hơi nước trắng mờ khi ngưng tụ' },
};

export const SHARED_PRECIPITATE_PROFILES = {
  BaSO4:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 4.49 },
  SrSO4:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 3.96 },
  CaSO4:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 2.96 },
  PbSO4:            { colorHex: '#f1f5f9', morphology: 'fine_powder',    density: 6.29 },
  AgCl:             { colorHex: '#f8fafc', morphology: 'curdy',          density: 5.56, photodarkening: true },
  AgBr:             { colorHex: '#fef3c7', morphology: 'curdy',          density: 6.47, photodarkening: true },
  AgI:              { colorHex: '#fde047', morphology: 'curdy',          density: 5.68 },
  Ag2O:             { colorHex: '#78350f', morphology: 'fine_powder',    density: 7.14 },
  Ag2S:             { colorHex: '#18181b', morphology: 'amorphous_black',density: 7.23 },
  Ag3PO4:           { colorHex: '#facc15', morphology: 'crystalline',    density: 6.37 },
  Ag2CrO4:          { colorHex: '#b91c1c', morphology: 'crystalline',    density: 5.63 },
  Ag2CO3:           { colorHex: '#fef08a', morphology: 'fine_powder',    density: 6.08 },
  Ag2C2:            { colorHex: '#fef9c3', morphology: 'curdy',          density: 5.30 },
  PbCl2:            { colorHex: '#f8fafc', morphology: 'crystalline',    density: 5.85 },
  PbBr2:            { colorHex: '#f8fafc', morphology: 'crystalline',    density: 6.66 },
  PbI2:             { colorHex: '#facc15', morphology: 'plates',         density: 6.16 },
  PbCrO4:           { colorHex: '#eab308', morphology: 'fine_powder',    density: 6.12 },
  PbS:              { colorHex: '#18181b', morphology: 'amorphous_black',density: 7.60 },
  PbCO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 6.58 },
  'Pb(OH)2':        { colorHex: '#f8fafc', morphology: 'gel_like',       density: 7.41, amphoteric: true },
  CaCO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 2.71 },
  BaCO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 4.29 },
  SrCO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 3.74 },
  MgCO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 2.96 },
  CaSO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 2.50 },
  BaSO3:            { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 4.44 },
  CaF2:             { colorHex: '#f1f5f9', morphology: 'gel_like',       density: 3.18 },
  CaC2O4:           { colorHex: '#f8fafc', morphology: 'crystalline',    density: 2.20 },
  Ca3PO42:          { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 3.14 },
  'Ca3(PO4)2':      { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 3.14 },
  'BaCrO4':         { colorHex: '#facc15', morphology: 'fine_powder',    density: 4.50 },
  'Cu(OH)2':        { colorHex: '#38bdf8', morphology: 'gel_like',       density: 3.37 },
  CuO:              { colorHex: '#1c1917', morphology: 'fine_powder',    density: 6.31 },
  Cu2O:             { colorHex: '#dc2626', morphology: 'crystalline',    density: 6.00 },
  CuS:              { colorHex: '#18181b', morphology: 'amorphous_black',density: 4.76 },
  CuI:              { colorHex: '#fefce8', morphology: 'fine_powder',    density: 5.67 },
  'Cu2[Fe(CN)6]':   { colorHex: '#7c2d12', morphology: 'flocculent',     density: 3.10 },
  'Fe(OH)2':        { colorHex: '#a3b899', morphology: 'gel_like',       density: 3.40 },
  'Fe(OH)3':        { colorHex: '#9a3412', morphology: 'flocculent',     density: 3.40 },
  Fe2O3:            { colorHex: '#991b1b', morphology: 'fine_powder',    density: 5.24 },
  Fe3O4:            { colorHex: '#1e293b', morphology: 'granular',       density: 5.17 },
  FeS:              { colorHex: '#18181b', morphology: 'amorphous_black',density: 4.84 },
  'Fe4[Fe(CN)6]3':  { colorHex: '#1e3a8a', morphology: 'flocculent',     density: 1.80 },
  'KFe[Fe(CN)6]':   { colorHex: '#1d4ed8', morphology: 'flocculent',     density: 1.85 },
  'Al(OH)3':        { colorHex: '#f1f5f9', morphology: 'gel_like',       density: 2.42, amphoteric: true },
  'Zn(OH)2':        { colorHex: '#f8fafc', morphology: 'gel_like',       density: 3.05, amphoteric: true },
  ZnS:              { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 4.09 },
  'Mg(OH)2':        { colorHex: '#f8fafc', morphology: 'gel_like',       density: 2.34 },
  'Cr(OH)3':        { colorHex: '#6b8e78', morphology: 'gel_like',       density: 3.11, amphoteric: true },
  Cr2O3:            { colorHex: '#3f6212', morphology: 'flocculent',     density: 5.22 },
  'Ni(OH)2':        { colorHex: '#4ade80', morphology: 'gel_like',       density: 4.10 },
  'Co(OH)2':        { colorHex: '#f472b6', morphology: 'gel_like',       density: 3.60 },
  'Mn(OH)2':        { colorHex: '#fde8e8', morphology: 'gel_like',       density: 3.26 },
  MnS:              { colorHex: '#fda4af', morphology: 'fine_powder',    density: 3.99 },
  MnO2:             { colorHex: '#292524', morphology: 'fine_powder',    density: 5.03 },
  CdS:              { colorHex: '#facc15', morphology: 'fine_powder',    density: 4.82 },
  S:                { colorHex: '#fde047', morphology: 'colloid',        density: 2.07 },
  I2:               { colorHex: '#4c1d95', morphology: 'crystalline',    density: 4.93 },
  C:                { colorHex: '#111827', morphology: 'flocculent',     density: 1.85 },
  C6H2Br3OH:        { colorHex: '#f8fafc', morphology: 'curdy',          density: 2.55 },
  C6H2Br3NH2:       { colorHex: '#f8fafc', morphology: 'curdy',          density: 2.35 },
  Cu:               { colorHex: '#c26a3d', morphology: 'granular',       density: 8.96 },
  Ag:               { colorHex: '#e2e8f0', morphology: 'crystalline',    density: 10.49 },
  Fe:               { colorHex: '#64748b', morphology: 'granular',       density: 7.87 },
  Pb:               { colorHex: '#64748b', morphology: 'crystalline',    density: 11.34 },
  'Ca(C17H35COO)2': { colorHex: '#f8fafc', morphology: 'curdy',          density: 0.94 },
  'Mg(C17H35COO)2': { colorHex: '#f8fafc', morphology: 'curdy',          density: 0.96 },
  'Be(OH)2':        { colorHex: '#f1f5f9', morphology: 'gel_like',       density: 1.92, amphoteric: true },
  BeO:              { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 3.01 },
  B2O3:             { colorHex: '#f1f5f9', morphology: 'crystalline',    density: 2.46 },
  Li2O:             { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 2.01 },
  Li3N:             { colorHex: '#7f1d1d', morphology: 'crystalline',    density: 1.27 },
  MgO:              { colorHex: '#f8fafc', morphology: 'fine_powder',    density: 3.58 },
  Al2O3:            { colorHex: '#e2e8f0', morphology: 'fine_powder',    density: 3.95 },
  SiO2:             { colorHex: '#f1f5f9', morphology: 'granular',       density: 2.65 },
  H2SiO3:           { colorHex: '#e2e8f0', morphology: 'gel_like',       density: 2.10 },
  CuSiO3:           { colorHex: '#06b6d4', morphology: 'crystalline',    density: 3.10 },
  CoSiO3:           { colorHex: '#4f46e5', morphology: 'crystalline',    density: 3.80 },
  NiSiO3:           { colorHex: '#10b981', morphology: 'crystalline',    density: 3.50 },
  'Fe2(SiO3)3':     { colorHex: '#b45309', morphology: 'flocculent',     density: 3.40 },
  CaSiO3:           { colorHex: '#f8fafc', morphology: 'crystalline',    density: 2.90 },
  P4O10:            { colorHex: '#ffffff', morphology: 'fine_powder',    density: 2.39 },
  P2O5:             { colorHex: '#ffffff', morphology: 'fine_powder',    density: 2.39 },
  PCl5:             { colorHex: '#fef9c3', morphology: 'crystalline',    density: 2.10 },
  FeF3:             { colorHex: '#dcfce7', morphology: 'fine_powder',    density: 3.52 },
  Mg3N2:            { colorHex: '#d9f99d', morphology: 'fine_powder',    density: 2.71 },
};

export const SHARED_AQUEOUS_CHROMOPHORES = {
  CuSO4:               '#0ea5e9',
  CuCl2:               '#06b6d4',
  'Cu(NO3)2':          '#0284c7',
  CuBr2:               '#0891b2',
  '[Cu(NH3)4]SO4':     '#1d4ed8',
  '[Cu(NH3)4](OH)2':   '#1d4ed8',
  'H2[CuCl4]':         '#65a30d',
  'Cu(C3H7O3)2':       '#1e40af',
  'Cu(C2H5O2)2':       '#1e40af',
  FeCl3:               '#d97706',
  'Fe2(SO4)3':         '#ca8a04',
  'Fe(NO3)3':          '#d97706',
  FeSO4:               '#86efac',
  FeCl2:               '#bbf7d0',
  'Fe(NO3)2':          '#bbf7d0',
  'Fe(SCN)3':          '#991b1b',
  KMnO4:               '#9333ea',
  K2MnO4:              '#15803d',
  K2Cr2O7:             '#ea580c',
  Na2Cr2O7:            '#ea580c',
  K2CrO4:              '#facc15',
  Na2CrO4:             '#facc15',
  'Cr2(SO4)3':         '#15803d',
  CrCl3:               '#166534',
  'NaCr(OH)4':         '#16a34a',
  NiSO4:               '#22c55e',
  NiCl2:               '#22c55e',
  '[Ni(NH3)6](OH)2':   '#4f46e5',
  CoCl2:               '#f472b6',
  'H2[CoCl4]':         '#1d4ed8',
  Br2:                 '#c2410c',
  I2:                  '#92400e',
  Cl2:                 '#d9f99d',
};

export const SHARED_FLAME_TEST_SPECTRA = {
  Li: { element: 'Li', colorHex: '#dc2626', secondaryHex: '#f87171', wavelength_nm: 670.8, name_vi: 'Đỏ son (Li⁺)', cobaltBehavior: 'neutral' },
  Na: { element: 'Na', colorHex: '#eab308', secondaryHex: '#fef08a', wavelength_nm: 589.3, name_vi: 'Vàng rực (Na⁺)', cobaltBehavior: 'masked' },
  K:  { element: 'K',  colorHex: '#c084fc', secondaryHex: '#e9d5ff', wavelength_nm: 766.5, name_vi: 'Tím hoa cà (K⁺)', cobaltBehavior: 'enhanced' },
  Ca: { element: 'Ca', colorHex: '#f97316', secondaryHex: '#fdba74', wavelength_nm: 622.0, name_vi: 'Đỏ cam gạch (Ca²⁺)', cobaltBehavior: 'neutral' },
  Sr: { element: 'Sr', colorHex: '#ef4444', secondaryHex: '#fca5a5', wavelength_nm: 650.0, name_vi: 'Đỏ thẫm (Sr²⁺)', cobaltBehavior: 'neutral' },
  Ba: { element: 'Ba', colorHex: '#84cc16', secondaryHex: '#d9f99d', wavelength_nm: 524.2, name_vi: 'Lục vàng táo (Ba²⁺)', cobaltBehavior: 'neutral' },
  Cu: { element: 'Cu', colorHex: '#10b981', secondaryHex: '#6ee7b7', wavelength_nm: 515.0, name_vi: 'Xanh lục ngọc (Cu²⁺)', cobaltBehavior: 'neutral' },
  B:  { element: 'B',  colorHex: '#22c55e', secondaryHex: '#86efac', wavelength_nm: 548.0, name_vi: 'Xanh lục sáng (BO₃³⁻)', cobaltBehavior: 'neutral' },
};

/**
 * Infers an honest, phase-accurate runtime visual profile for any reaction entry
 * in shared/reaction-catalog.generated.json (2,000+ entries).
 * Used by BOTH Lab 3D (Tier 2.5 catalog bridge) and Lab 2D (compiled catalog runtime).
 */
export function inferCatalogVisualProfile(entry) {
  const products = entry.products ?? [];
  const reactants = entry.reactants ?? [];
  const gasProducts = products.filter(p => p.phase === 'g' && p.formula !== 'H2O');
  const solidProducts = products.filter(p => p.phase === 's');
  const aqProducts = products.filter(p => p.phase === 'aq' || p.phase === 'l');

  const primaryGas = gasProducts[0];
  const gasProfile = primaryGas ? (SHARED_GAS_PROFILES[primaryGas.formula] ?? {
    formula: primaryGas.formula, molarMass: 30, densityRelAir: 1.0,
    colorHex: '#f8fafc', opacity: 0.2, fumeType: 'steam', hazardous: false, flammable: false,
  }) : null;

  const primarySolid = solidProducts[0];
  const solidProfile = primarySolid ? (SHARED_PRECIPITATE_PROFILES[primarySolid.formula] ?? {
    colorHex: '#e2e8f0', morphology: 'fine_powder', density: 3.0,
  }) : null;

  let liquidColorHex = null;
  for (const prod of aqProducts) {
    if (SHARED_AQUEOUS_CHROMOPHORES[prod.formula]) {
      liquidColorHex = SHARED_AQUEOUS_CHROMOPHORES[prod.formula];
      break;
    }
  }
  if (!liquidColorHex && entry.family === 'complexation') {
    for (const prod of products) {
      if (SHARED_AQUEOUS_CHROMOPHORES[prod.formula]) {
        liquidColorHex = SHARED_AQUEOUS_CHROMOPHORES[prod.formula];
        break;
      }
    }
  }

  const isDisplacement = entry.family === 'displacement';
  const isSilverMirror = solidProducts.some(p => p.formula === 'Ag') && reactants.some(r => r.formula === 'NH3');
  const isCombustion = entry.family === 'combustion';
  const requiresHeating =
    entry.conditions?.activation === 'heating' ||
    entry.family === 'thermal' ||
    isCombustion;

  let duration_s = 3.2;
  if (entry.family === 'precipitation' || entry.family === 'neutralization') duration_s = 2.0;
  else if (entry.family === 'complexation') duration_s = 2.4;
  else if (entry.family === 'carbonate_acid' || entry.family === 'sulfite_acid' || entry.family === 'sulfide_acid') duration_s = 4.2;
  else if (entry.family === 'metal_acid' || isDisplacement) duration_s = 6.5;
  else if (entry.family === 'thermal' || entry.family === 'esterification' || entry.family === 'saponification') duration_s = 6.0;
  else if (entry.family === 'halogen_redox' || entry.family === 'redox') duration_s = 3.6;

  return {
    gas: gasProfile ? {
      formula: primaryGas.formula,
      colorHex: gasProfile.colorHex,
      densityRelAir: gasProfile.densityRelAir,
      fumeType: gasProfile.fumeType,
      opacity: gasProfile.opacity,
      hazardous: gasProfile.hazardous,
    } : null,
    precipitate: primarySolid ? {
      formula: primarySolid.formula,
      colorHex: solidProfile.colorHex,
      morphology: solidProfile.morphology,
      density: solidProfile.density,
    } : null,
    liquidColorHex,
    isDisplacement,
    isSilverMirror,
    isCombustion,
    requiresHeating,
    duration_s,
  };
}
