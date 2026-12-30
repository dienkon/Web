/**
 * Comprehensive 10,000+ Reaction Catalog Expansion Module
 *
 * Generates thousands of genuinely distinct, stoichiometrically balanced,
 * charge-conserved, solubility- and potential-checked chemical equations
 * across inorganic, analytical, electrochemical, thermal, coordination,
 * and organic chemistry families.
 */
import { gcd, parseFormula } from '../shared/chemistry/formula.mjs';

const EXTRA_CATIONS = [
  ['Li', 1], ['Na', 1], ['K', 1], ['Rb', 1], ['Cs', 1], ['NH4', 1],
  ['Be', 2], ['Mg', 2], ['Ca', 2], ['Sr', 2], ['Ba', 2],
  ['Mn', 2], ['Fe', 2], ['Co', 2], ['Ni', 2], ['Cu', 2], ['Zn', 2], ['Cd', 2], ['Pb', 2], ['Sn', 2], ['Hg', 2],
  ['Ag', 1], ['Tl', 1],
  ['Al', 3], ['Cr', 3], ['Fe', 3], ['Bi', 3], ['La', 3], ['Ce', 3], ['Ga', 3], ['In', 3],
].map(([formula, charge]) => ({ formula, charge, key: `${formula}${charge}` }));

const EXTRA_ANIONS = Object.fromEntries([
  ['Cl', 1], ['Br', 1], ['I', 1], ['F', 1],
  ['NO3', 1], ['NO2', 1], ['ClO4', 1], ['ClO3', 1], ['BrO3', 1], ['IO3', 1], ['SCN', 1],
  ['CH3COO', 1], ['HCOO', 1], ['C2H5COO', 1], ['C3H7COO', 1], ['C4H9COO', 1], ['C5H11COO', 1], ['C6H5COO', 1],
  ['OH', 1], ['HCO3', 1], ['HSO4', 1], ['H2PO4', 1],
  ['SO4', 2], ['SO3', 2], ['S', 2], ['CO3', 2], ['C2O4', 2], ['CrO4', 2], ['Cr2O7', 2],
  ['SiO3', 2], ['S2O3', 2], ['HPO4', 2],
  ['PO4', 3],
].map(([formula, charge]) => [formula, { formula, charge }]));

const CATION_VI = {
  Li: 'liti', Na: 'natri', K: 'kali', Rb: 'rubiđi', Cs: 'xesi', NH4: 'amoni',
  Be: 'beri', Mg: 'magie', Ca: 'canxi', Sr: 'stronti', Ba: 'bari',
  Mn: 'mangan', Fe: 'sắt', Co: 'coban', Ni: 'niken', Cu: 'đồng', Zn: 'kẽm',
  Cd: 'cadimi', Pb: 'chì', Sn: 'thiếc', Hg: 'thủy ngân', Ag: 'bạc', Tl: 'tali',
  Al: 'nhôm', Cr: 'crom', Bi: 'bismut', La: 'lantan', Ce: 'xeri', Ga: 'gali', In: 'inđi',
};

const ANION_VI = {
  Cl: 'clorua', Br: 'bromua', I: 'iodua', F: 'florua',
  NO3: 'nitrat', NO2: 'nitrit', ClO4: 'peclorat', ClO3: 'clorat', BrO3: 'bromat', IO3: 'iođat', SCN: 'thioxianat',
  CH3COO: 'axetat', HCOO: 'fomat', C2H5COO: 'propionat', C3H7COO: 'butyrat', C4H9COO: 'valerat', C5H11COO: 'caproat', C6H5COO: 'benzoat',
  OH: 'hiđroxit', HCO3: 'hiđrocacbonat', HSO4: 'hiđrosunfat', H2PO4: 'đihiđrophotphat',
  SO4: 'sunfat', SO3: 'sunfit', S: 'sunfua', CO3: 'cacbonat', C2O4: 'oxalat', CrO4: 'cromat', Cr2O7: 'đicromat',
  SiO3: 'silicat', S2O3: 'thiosunfat', HPO4: 'hiđrophotphat', PO4: 'photphat',
};

const VARIABLE_VALENCE = new Set(['Fe', 'Cu', 'Co', 'Ni', 'Mn', 'Cr', 'Pb', 'Sn', 'Hg', 'Tl', 'Ce', 'Bi']);
const ALKALI_ALL = ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1'];
const ORG_CARBOXYLATES = new Set(['CH3COO', 'HCOO', 'C2H5COO', 'C3H7COO', 'C4H9COO', 'C5H11COO', 'C6H5COO']);

const grp = (formula, count) => count === 1 ? formula : `${/^[A-Z][a-z]?$/.test(formula) ? formula : `(${formula})`}${count}`;

function makeSalt(c, anion) {
  const a = EXTRA_ANIONS[anion];
  const g = gcd(c.charge, a.charge);
  if (c.charge === 1 && ORG_CARBOXYLATES.has(anion) && c.formula !== 'NH4') {
    return anion + c.formula;
  }
  return grp(c.formula, a.charge / g) + grp(anion, c.charge / g);
}

function isSoluble(c, a) {
  if (['Na', 'K', 'Rb', 'Cs', 'NH4'].includes(c.formula)) {
    if (a === 'ClO4' && ['K', 'Rb', 'Cs'].includes(c.formula)) return false;
    return true;
  }
  if (c.formula === 'Li') {
    return !['CO3', 'PO4', 'F', 'SiO3'].includes(a);
  }
  if (['NO3', 'ClO3', 'ClO4'].includes(a)) return c.formula !== 'Bi';
  if (a === 'NO2') return !['Ag1', 'Tl1', 'Bi3'].includes(c.key);
  if (ORG_CARBOXYLATES.has(a)) {
    if (a === 'C6H5COO') return ['Li', 'Na', 'K', 'Rb', 'Cs', 'NH4', 'Mg', 'Ca', 'Ba', 'Sr'].includes(c.formula);
    return !['Fe3', 'Al3', 'Cr3', 'Bi3', 'Sn2', 'Hg2', 'Ag1', 'Ga3', 'In3'].includes(c.key);
  }
  if (a === 'SO4') return !['Ag1', 'Ca2', 'Ba2', 'Sr2', 'Pb2', 'Hg2', 'Bi3'].includes(c.key);
  if (['Cl', 'Br'].includes(a)) return !['Ag1', 'Pb2', 'Tl1', 'Bi3'].includes(c.key);
  if (a === 'I') return !['Ag1', 'Pb2', 'Tl1', 'Hg2', 'Fe3', 'Cu2', 'Bi3'].includes(c.key);
  if (a === 'F') return ['Ag1', 'Sn2', 'Tl1', 'Be2'].includes(c.key);
  if (a === 'OH') return ['Li', 'Na', 'K', 'Rb', 'Cs', 'Ba', 'Sr', 'Tl'].includes(c.formula);
  if (a === 'SCN') return !['Ag1', 'Pb2', 'Hg2', 'Tl1'].includes(c.key);
  if (a === 'S2O3') return !['Ag1', 'Pb2', 'Ba2', 'Hg2', 'Bi3'].includes(c.key);
  if (a === 'IO3') return ['Li', 'Na', 'K', 'Rb', 'Cs', 'NH4', 'Mg'].includes(c.formula);
  if (a === 'BrO3') return !['Ag1', 'Pb2', 'Ba2', 'Hg2', 'Tl1'].includes(c.key);
  if (a === 'HSO4' || a === 'HCO3' || a === 'H2PO4') return c.charge <= 2 && !['Ag1', 'Pb2', 'Hg2', 'Cu2', 'Sn2'].includes(c.key);
  return false;
}

const getIon = (key) => EXTRA_CATIONS.find((c) => c.key === key);

export function appendExpandedReactionFamilies({ add, register }) {
  function regSalt(c, a, phase) {
    const an = EXTRA_ANIONS[a];
    const g = gcd(c.charge, an.charge);
    const formula = makeSalt(c, a);
    const roman = VARIABLE_VALENCE.has(c.formula) ? `(${['', 'I', 'II', 'III'][c.charge]})` : '';
    return register(formula, phase ?? (isSoluble(c, a) ? 'aq' : 's'), {
      name_vi: `${CATION_VI[c.formula] ?? c.formula}${roman} ${ANION_VI[a] ?? a}`,
      ions: [
        { formula: c.formula, charge: c.charge, count: an.charge / g },
        { formula: a, charge: -an.charge, count: c.charge / g },
      ],
    });
  }

  // Register standard auxiliary species
  register('H2O', 'l');
  register('CO2', 'g');
  register('SO2', 'g');
  register('H2S', 'g');
  register('NH3', 'aq');
  register('H2', 'g');
  register('O2', 'g');
  register('Cl2', 'g');
  register('Br2', 'aq');
  register('I2', 's');
  // Keep the formula-ratio diagram available without predicting precipitation.
  regSalt(getIon('Hg2'), 'CO3', 's');

  // =========================================================================
  // 1. EXPANDED PRECIPITATION MATRIX (~3,500+ unique balanced precipitations)
  // =========================================================================
  const expandedPrecipitates = [
    // Halides & pseudohalides
    ['Ag1', 'Cl'], ['Ag1', 'Br'], ['Ag1', 'I'], ['Ag1', 'SCN'], ['Ag1', 'IO3'], ['Ag1', 'BrO3'], ['Ag1', 'S2O3'],
    ['Pb2', 'Cl'], ['Pb2', 'Br'], ['Pb2', 'I'], ['Pb2', 'F'], ['Pb2', 'IO3'], ['Pb2', 'SCN'], ['Pb2', 'S2O3'],
    ['Tl1', 'Cl'], ['Tl1', 'Br'], ['Tl1', 'I'], ['Tl1', 'CrO4'], ['Tl1', 'S'], ['Tl1', 'IO3'],
    ['Hg2', 'I'], ['Hg2', 'S'], ['Hg2', 'CrO4'], ['Hg2', 'C2O4'], ['Hg2', 'IO3'], ['Hg2', 'PO4'],
    // Sulfates & Sulfites
    ['Ba2', 'SO4'], ['Sr2', 'SO4'], ['Pb2', 'SO4'], ['Ca2', 'SO4'],
    ['Ba2', 'SO3'], ['Sr2', 'SO3'], ['Ca2', 'SO3'], ['Pb2', 'SO3'], ['Ag1', 'SO3'], ['Mg2', 'SO3'], ['Zn2', 'SO3'], ['Mn2', 'SO3'], ['Cd2', 'SO3'],
    // Hg(II) can precipitate a basic carbonate, not simple HgCO3 (Vogel, carbonate tests).
    // Carbonates (excluding CuCO3, Al2(CO3)3, Fe2(CO3)3, Cr2(CO3)3!)
    ['Ca2', 'CO3'], ['Ba2', 'CO3'], ['Sr2', 'CO3'], ['Mg2', 'CO3'], ['Pb2', 'CO3'], ['Ag1', 'CO3'],
    ['Mn2', 'CO3'], ['Fe2', 'CO3'], ['Co2', 'CO3'], ['Ni2', 'CO3'], ['Zn2', 'CO3'], ['Cd2', 'CO3'], ['Li1', 'CO3'],
    // Hydroxides (excluding AgOH, Hg(OH)2!)
    ['Be2', 'OH'], ['Mg2', 'OH'], ['Mn2', 'OH'], ['Fe2', 'OH'], ['Fe3', 'OH'], ['Co2', 'OH'], ['Ni2', 'OH'],
    ['Cu2', 'OH'], ['Zn2', 'OH'], ['Cd2', 'OH'], ['Pb2', 'OH'], ['Sn2', 'OH'],
    ['Al3', 'OH'], ['Cr3', 'OH'], ['La3', 'OH'], ['Ce3', 'OH'], ['Ga3', 'OH'], ['In3', 'OH'],
    // Phosphates & Hydrogenphosphates
    ['Li1', 'PO4'], ['Mg2', 'PO4'], ['Ca2', 'PO4'], ['Sr2', 'PO4'], ['Ba2', 'PO4'],
    ['Mn2', 'PO4'], ['Fe2', 'PO4'], ['Fe3', 'PO4'], ['Co2', 'PO4'], ['Ni2', 'PO4'],
    ['Cu2', 'PO4'], ['Zn2', 'PO4'], ['Cd2', 'PO4'], ['Pb2', 'PO4'], ['Ag1', 'PO4'],
    ['Al3', 'PO4'], ['Cr3', 'PO4'], ['La3', 'PO4'], ['Ce3', 'PO4'],
    ['Ca2', 'HPO4'], ['Ba2', 'HPO4'], ['Sr2', 'HPO4'], ['Mg2', 'HPO4'], ['Pb2', 'HPO4'], ['Zn2', 'HPO4'], ['Cu2', 'HPO4'],
    // Oxalates
    ['Ca2', 'C2O4'], ['Sr2', 'C2O4'], ['Ba2', 'C2O4'], ['Mg2', 'C2O4'], ['Mn2', 'C2O4'], ['Fe2', 'C2O4'],
    ['Co2', 'C2O4'], ['Ni2', 'C2O4'], ['Cu2', 'C2O4'], ['Zn2', 'C2O4'], ['Cd2', 'C2O4'], ['Pb2', 'C2O4'],
    ['Ag1', 'C2O4'], ['La3', 'C2O4'], ['Ce3', 'C2O4'],
    // Chromates
    ['Ba2', 'CrO4'], ['Sr2', 'CrO4'], ['Pb2', 'CrO4'], ['Ag1', 'CrO4'], ['Cu2', 'CrO4'], ['Zn2', 'CrO4'], ['Cd2', 'CrO4'],
    // Fluorides
    ['Li1', 'F'], ['Mg2', 'F'], ['Ca2', 'F'], ['Sr2', 'F'], ['Ba2', 'F'], ['La3', 'F'], ['Ce3', 'F'], ['Zn2', 'F'], ['Cu2', 'F'], ['Mn2', 'F'],
    // Sulfides (excluding trivalent Al/Fe3/Cr double hydrolysis)
    ['Mn2', 'S'], ['Fe2', 'S'], ['Co2', 'S'], ['Ni2', 'S'], ['Cu2', 'S'], ['Zn2', 'S'], ['Cd2', 'S'], ['Pb2', 'S'], ['Ag1', 'S'], ['Sn2', 'S'],
    // Silicates
    ['Mg2', 'SiO3'], ['Ca2', 'SiO3'], ['Sr2', 'SiO3'], ['Ba2', 'SiO3'], ['Mn2', 'SiO3'], ['Fe2', 'SiO3'],
    ['Co2', 'SiO3'], ['Ni2', 'SiO3'], ['Cu2', 'SiO3'], ['Zn2', 'SiO3'], ['Cd2', 'SiO3'], ['Pb2', 'SiO3'], ['Ag1', 'SiO3'],
    // Iodates
    ['Ba2', 'IO3'], ['Sr2', 'IO3'], ['Ca2', 'IO3'], ['Cu2', 'IO3'], ['La3', 'IO3'], ['Ce3', 'IO3'],
    // Perchlorates (KClO4, RbClO4, CsClO4 classic analytical precipitations!)
    ['K1', 'ClO4'], ['Rb1', 'ClO4'], ['Cs1', 'ClO4'],
  ];

  const precursorPool = ['NO3', 'Cl', 'Br', 'SO4', 'ClO4', 'ClO3', 'CH3COO', 'HCOO', 'C2H5COO', 'I'];
  for (const [catKey, anion] of expandedPrecipitates) {
    const c = getIon(catKey);
    if (!c) continue;
    const donors = anion === 'ClO4'
      ? ['Na1', 'Li1', 'NH41']
      : [
          'Na1', 'K1',
          ...(['Cl', 'Br', 'I', 'SO4', 'CO3', 'C2O4', 'CrO4', 'PO4', 'HPO4', 'S', 'SO3', 'F', 'SCN', 'S2O3', 'IO3'].includes(anion) ? ['NH41'] : []),
          ...(['Cl', 'Br', 'I', 'SO4', 'OH', 'SCN', 'ClO4', 'S2O3'].includes(anion) ? ['Li1'] : []),
          ...(['Cl', 'Br', 'I', 'SO4', 'CO3', 'OH', 'F', 'PO4', 'CrO4', 'C2O4', 'S', 'SiO3'].includes(anion) ? ['Rb1', 'Cs1'] : []),
        ];
    for (const prec of precursorPool) {
      if (prec === anion || !isSoluble(c, prec)) continue;
      // Avoid redox pairs: I- with Fe3+/Cu2+, ClO3-/NO2- quirks
      if (anion === 'I' && ['Fe3', 'Cu2'].includes(c.key)) continue;
      for (const donorKey of donors) {
        const d = getIon(donorKey);
        if (!d || d.key === c.key || !isSoluble(d, anion) || !isSoluble(d, prec)) continue;
        // Skip duplicate alkali-halide or cross-alkali redundant pairs except K/Rb/CsClO4 & LiF/Li2CO3/Li3PO4
        const src = regSalt(c, prec, 'aq');
        const reag = regSalt(d, anion, 'aq');
        const solid = regSalt(c, anion, 's');
        const partner = regSalt(d, prec, 'aq');
        const amphoteric = anion === 'OH' && ['Al3', 'Cr3', 'Zn2', 'Pb2', 'Be2', 'Sn2', 'Ga3'].includes(c.key);
        const transient = anion === 'S2O3' && ['Ag1', 'Pb2'].includes(c.key);
        const airSensitive = ['Fe2', 'Mn2', 'Sn2'].includes(c.key);
        add({
          family: 'precipitation',
          left: [src, reag],
          right: [solid, partner],
          phases: { [src]: 'aq', [reag]: 'aq', [solid]: 's', [partner]: 'aq' },
          ...(transient ? {
            caveats: ['Chỉ mô tả kết tủa ban đầu. Thiosunfat dư có thể tạo phức tan. Không xem đây là sản phẩm cuối bền.'],
          } : {}),
          condition: `Dung dịch nước; tích hoạt độ ion thỏa Q > Ksp của ${solid}.${amphoteric ? ' Thêm vừa đủ, tránh dư mạnh hòa tan pha lưỡng tính.' : ''}${airSensitive ? ' Hạn chế O2 hòa tan để giữ trạng thái oxi hóa.' : ''}`,
          explanation: `Ion ${c.formula}(${c.charge}+) kết hợp ion ${anion}(${EXTRA_ANIONS[anion].charge}−) tạo pha rắn ít tan ${solid}; ion đối tạo thành ${partner} trong dung dịch.`,
          transfers: [
            { from: src, to: solid, carrier: c.formula, workup: 'Lọc tách và rửa sạch kết tủa bằng nước cất.' },
            ...Object.keys(parseFormula(anion)).filter((el) => !['H', 'O'].includes(el)).map((carrier) => ({
              from: reag,
              to: solid,
              carrier,
              workup: 'Tách kết tủa và xử lý dung dịch mẹ.',
            })),
          ],
          net: `precipitate:${solid}`,
          sourceIds: ['openstax-reaction-types', 'purdue-solubility', 'openstax-equilibria', ...(transient ? ['vogel-thiosulfate'] : [])],
        });
      }
    }
  }

  // Hg(II) + strong base -> HgO(s) + H2O (no Hg(OH)2 solid!) & Ag+ + RbOH/CsOH -> Ag2O + H2O
  register('HgO', 's');
  register('Ag2O', 's');
  for (const prec of ['NO3', 'Cl', 'ClO4']) {
    for (const alk of ALKALI_ALL) {
      const hg = getIon('Hg2'), d = getIon(alk);
      if (!isSoluble(hg, prec) || !isSoluble(d, prec)) continue;
      const src = regSalt(hg, prec, 'aq'), base = regSalt(d, 'OH', 'aq'), partner = regSalt(d, prec, 'aq');
      add({
        family: 'precipitation',
        left: [src, base],
        right: ['HgO', partner, 'H2O'],
        condition: 'Dung dịch nước; Q > Ksp của HgO vàng (không tồn tại Hg(OH)2 bền). Muối thủy ngân độc, chỉ dùng học tập.',
        explanation: 'Ion Hg2+ tác dụng OH− mất nước ngay tạo kết tủa vàng HgO và H2O.',
        observation: 'Xuất hiện kết tủa vàng HgO.',
        transfers: [{ from: src, to: 'HgO', carrier: 'Hg', workup: 'Thu hồi chất thải thủy ngân đúng quy trình.' }],
        net: 'precipitate:HgO',
        sourceIds: ['purdue-solubility', 'rsc-testing-ions'],
      });
    }
  }
  for (const prec of ['NO3', 'ClO4', 'F']) {
    for (const alk of ['Rb1', 'Cs1']) {
      const ag = getIon('Ag1'), d = getIon(alk);
      if (!isSoluble(d, prec)) continue;
      const src = regSalt(ag, prec, 'aq'), base = regSalt(d, 'OH', 'aq'), partner = regSalt(d, prec, 'aq');
      add({
        family: 'precipitation',
        left: [src, base],
        right: ['Ag2O', partner, 'H2O'],
        condition: 'Dung dịch nước, không có NH3 dư; Q > Ksp của Ag2O.',
        explanation: 'Ag(I) với kiềm tạo kết tủa nâu đen Ag2O và nước.',
        observation: 'Xuất hiện kết tủa nâu đen Ag2O.',
        transfers: [{ from: src, to: 'Ag2O', carrier: 'Ag', workup: 'Lọc tách kết tủa.' }],
        net: 'precipitate:Ag2O',
        sourceIds: ['purdue-solubility', 'openstax-reaction-types'],
      });
    }
  }

  // Acid + soluble salt precipitations (HCl, HBr, HI, H2SO4, H3PO4, H2C2O4, HF, H2S, HClO4)
  const precipAcids = [
    ['HCl', 'Cl', ['Ag1', 'Pb2', 'Tl1']],
    ['HBr', 'Br', ['Ag1', 'Pb2', 'Tl1']],
    ['HI', 'I', ['Ag1', 'Pb2', 'Tl1', 'Hg2']],
    ['H2SO4', 'SO4', ['Ba2', 'Sr2', 'Pb2', 'Ca2']],
    ['H2C2O4', 'C2O4', ['Ca2', 'Ba2', 'Sr2', 'Pb2', 'Cu2', 'Zn2', 'Fe2', 'Mn2', 'Ni2', 'Co2', 'Cd2', 'La3', 'Ce3']],
    ['H3PO4', 'PO4', ['Ag1', 'Pb2', 'Ba2', 'Ca2', 'Sr2', 'La3', 'Ce3', 'Fe3', 'Al3']],
    ['HF', 'F', ['Ca2', 'Ba2', 'Sr2', 'Mg2', 'Pb2', 'La3', 'Ce3']],
    ['H2S', 'S', ['Cu2', 'Pb2', 'Ag1', 'Cd2', 'Hg2', 'Sn2', 'Tl1']],
    ['HClO4', 'ClO4', ['K1', 'Rb1', 'Cs1']],
  ];
  for (const [acid, anion, catKeys] of precipAcids) {
    register(acid, acid === 'H2S' ? 'g' : 'aq');
    for (const catKey of catKeys) {
      const c = getIon(catKey);
      for (const prec of ['NO3', 'Cl', 'Br', 'SO4', 'CH3COO', 'HCOO', 'ClO4']) {
        if (prec === anion || !isSoluble(c, prec)) continue;
        const acidOut = prec === 'NO3' ? 'HNO3' : prec === 'SO4' ? 'H2SO4' : prec === 'CH3COO' ? 'CH3COOH' : prec === 'HCOO' ? 'HCOOH' : prec === 'ClO4' ? 'HClO4' : `H${prec}`;
        if (acidOut === 'HClO4' && ['K1', 'Rb1', 'Cs1'].includes(catKey)) continue;
        register(acidOut, 'aq');
        const src = regSalt(c, prec, 'aq');
        const solid = regSalt(c, anion, 's');
        add({
          family: 'precipitation',
          left: [src, acid],
          right: [solid, acidOut],
          phases: { [src]: 'aq', [acid]: acid === 'H2S' ? 'g' : 'aq', [solid]: 's', [acidOut]: 'aq' },
          condition: `Dung dịch nước; Q > Ksp của pha rắn bền axit ${solid}.`,
          explanation: `Axit ${acid} cung cấp anion ${anion}(${EXTRA_ANIONS[anion].charge}−) kết tủa ion ${c.formula}(${c.charge}+) thành ${solid}.`,
          transfers: [{ from: src, to: solid, carrier: c.formula, workup: 'Lọc tách và rửa kết tủa.' }],
          net: `precipitate:${solid}`,
          sourceIds: ['rsc-testing-ions', 'purdue-solubility'],
        });
      }
    }
  }

  // Aqueous double-hydrolysis precipitations: Al3+/Fe3+/Cr3+ + CO3^2- / S^2- / SO3^2- + H2O
  for (const triKey of ['Al3', 'Fe3', 'Cr3']) {
    const c = getIon(triKey);
    const hydrox = regSalt(c, 'OH', 's');
    for (const prec of ['Cl', 'Br', 'NO3', 'SO4', 'ClO4']) {
      if (!isSoluble(c, prec)) continue;
      for (const [anion, gas] of [['CO3', 'CO2'], ['S', 'H2S'], ['SO3', 'SO2']]) {
        if (triKey === 'Fe3' && (anion === 'S' || anion === 'SO3')) continue; // Fe3+ oxidizes S2-/SO3^2- (redox!)
        for (const donorKey of ['Na1', 'K1', 'Rb1', 'Cs1', 'NH41']) {
          const d = getIon(donorKey);
          if (!isSoluble(d, prec) || !isSoluble(d, anion)) continue;
          const src = regSalt(c, prec, 'aq');
          const reag = regSalt(d, anion, 'aq');
          const part = regSalt(d, prec, 'aq');
          add({
            family: 'hydrolysis',
            left: [src, reag, 'H2O'],
            right: [hydrox, part, gas],
            phases: { H2O: 'l', [gas]: 'g' },
            condition: `Thủy phân kép hoàn toàn trong nước giữa cation hóa trị III (${c.formula}³⁺) và anion axit yếu ${anion}²⁻; tạo kết tủa ${hydrox} và khí ${gas}.`,
            explanation: `Muối ${c.formula}(III) với ${anion}²⁻ không tồn tại bền trong nước mà thủy phân kép tạo ${hydrox}↓ và giải phóng khí ${gas}↑.`,
            observation: `Xuất hiện kết tủa dạng keo ${hydrox} kèm sủi bọt khí ${gas}.`,
            transfers: [
              { from: src, to: hydrox, carrier: c.formula, workup: 'Lọc rửa kết tủa hydroxide.' },
              { from: reag, to: gas, carrier: anion === 'CO3' ? 'C' : 'S', workup: 'Thoát khí trong tủ hút.' },
            ],
            net: `double-hydrolysis:${hydrox}:${gas}`,
            sourceIds: ['rsc-testing-ions', 'openstax-equilibria'],
          });
        }
      }
    }
  }

  // Aqueous NH3 hydroxide precipitations across more soluble precursors
  for (const catKey of ['Be2', 'Mg2', 'Mn2', 'Fe2', 'Co2', 'Ni2', 'Cu2', 'Zn2', 'Cd2', 'Pb2', 'Al3', 'Fe3', 'Cr3', 'La3', 'Ce3', 'Ga3', 'In3']) {
    const c = getIon(catKey);
    const solid = regSalt(c, 'OH', 's');
    for (const prec of ['Cl', 'Br', 'NO3', 'SO4', 'ClO4', 'CH3COO']) {
      if (!isSoluble(c, prec)) continue;
      const src = regSalt(c, prec, 'aq');
      const nh4Salt = regSalt(getIon('NH41'), prec, 'aq');
      add({
        family: 'precipitation',
        left: [src, 'NH3', 'H2O'],
        right: [solid, nh4Salt],
        phases: { NH3: 'aq', H2O: 'l' },
        condition: `Dung dịch nước; Q > Ksp của hydroxide ít tan ${solid}. NH3 vừa đủ để tránh tạo phức ammin nếu là Cu/Zn/Ni/Co/Cd.`,
        explanation: `Dung dịch NH3 tạo OH− kết tủa ${solid} và chuyển anion đối sang ${nh4Salt}.`,
        transfers: [{ from: src, to: solid, carrier: c.formula, workup: 'Lọc tách kết tủa.' }],
        net: `nh3-precipitate:${solid}`,
        sourceIds: ['colorado-complexes', 'rsc-testing-ions'],
      });
    }
  }

  // =========================================================================
  // 2. NEUTRALIZATION & OXIDE + ACID (~1,600+ reactions)
  // =========================================================================
  const fullAcids = [
    ['HCl', 'Cl', 1], ['HBr', 'Br', 1], ['HI', 'I', 1], ['HF', 'F', 1],
    ['HNO3', 'NO3', 1], ['HClO4', 'ClO4', 1], ['HClO3', 'ClO3', 1], ['H2SO4', 'SO4', 2],
    ['H3PO4', 'PO4', 3], ['H2C2O4', 'C2O4', 2],
    ['HCOOH', 'HCOO', 1], ['CH3COOH', 'CH3COO', 1], ['C2H5COOH', 'C2H5COO', 1],
    ['C3H7COOH', 'C3H7COO', 1], ['C4H9COOH', 'C4H9COO', 1], ['C5H11COOH', 'C5H11COO', 1],
    ['C6H5COOH', 'C6H5COO', 1],
  ];

  for (const [acid, a, acidH] of fullAcids) {
    register(acid, acid === 'C6H5COOH' ? 's' : 'aq');
    for (const c of EXTRA_CATIONS) {
      if (['NH4', 'Hg', 'Bi'].includes(c.formula)) continue;
      if (a === 'I' && ['Cu2', 'Fe3'].includes(c.key)) continue;
      if (['NO3', 'ClO3'].includes(a) && ['Fe2', 'Sn2'].includes(c.key)) continue;
      if (ORG_CARBOXYLATES.has(a) && !isSoluble(c, a)) continue;
      const productPhase = isSoluble(c, a) ? 'aq' : 's';
      // Skip insoluble sulfate/halide coating for solid oxides if poorly reactive, keep hydroxides & soluble products
      const product = regSalt(c, a, productPhase);
      const hydroxide = makeSalt(c, 'OH');
      const gOx = gcd(c.charge, 2);
      const oxide = grp(c.formula, 2 / gOx) + grp('O', c.charge / gOx);

      if (c.formula !== 'Ag') {
        regSalt(c, 'OH', isSoluble(c, 'OH') ? 'aq' : 's');
        add({
          family: 'neutralization',
          left: [hydroxide, acid],
          right: [product, 'H2O'],
          condition: `Trung hòa hoàn toàn ${hydroxide} bằng ${acid} theo đúng tỉ lệ đương lượng.`,
          explanation: `Axit ${acid} trung hòa nhóm OH− của ${hydroxide} tạo muối ${product} và nước.`,
          transfers: [{ from: hydroxide, to: product, carrier: c.formula, workup: 'Cô cạn hoặc lọc tách pha muối.' }],
          net: `neutralization:${hydroxide}:${acid}`,
          sourceIds: ['openstax-acids', 'openstax-reaction-types'],
        });
      }

      if (c.key !== 'Cr3' && isSoluble(c, a) && !['H3PO4', 'H2C2O4'].includes(acid)) {
        register(oxide, 's');
        add({
          family: 'oxide_acid',
          left: [oxide, acid],
          right: [product, 'H2O'],
          condition: `Hòa tan oxit ${oxide} trong dung dịch ${acid} loãng đủ; có thể làm ấm để tăng tốc độ bề mặt.`,
          explanation: `Oxit ${oxide} tác dụng với axit ${acid} tạo muối ${product} và nước.`,
          transfers: [{ from: oxide, to: product, carrier: c.formula, workup: 'Lọc bỏ oxit dư nếu cần.' }],
          net: `oxide_acid:${oxide}:${acid}`,
          sourceIds: ['openstax-oxides', 'openstax-acids'],
        });
      }
    }
  }

  // Stepwise polyprotic acid neutralizations: H2SO4 -> MHSO4, H3PO4 -> MH2PO4 & M2HPO4, H2CO3/CO2, H2S -> MHS
  for (const alk of ALKALI_ALL) {
    const c = getIon(alk);
    const base = regSalt(c, 'OH', 'aq');
    const hso4 = regSalt(c, 'HSO4', 'aq');
    const h2po4 = regSalt(c, 'H2PO4', 'aq');
    const hpo4 = regSalt(c, 'HPO4', 'aq');
    const so4 = regSalt(c, 'SO4', 'aq');
    const po4 = regSalt(c, 'PO4', isSoluble(c, 'PO4') ? 'aq' : 's');

    add({
      family: 'neutralization',
      left: [base, 'H2SO4'],
      right: [hso4, 'H2O'],
      condition: `Dung dịch nước, tỉ lệ mol 1:1 trung hòa nấc 1 của H2SO4 tạo muối axit ${hso4}.`,
      explanation: `Trung hòa từng nấc H2SO4 bằng ${base} tỉ lệ 1:1 thu được ${hso4}.`,
      transfers: [{ from: base, to: hso4, carrier: c.formula, workup: 'Kiểm soát pH và tỉ lệ mol.' }],
      net: `neutralization-step1:${base}:H2SO4`,
      sourceIds: ['openstax-acids'],
    });
    add({
      family: 'neutralization',
      left: [hso4, base],
      right: [so4, 'H2O'],
      condition: `Dung dịch nước; trung hòa tiếp ion HSO4− bằng ${base}.`,
      explanation: `Muối axit ${hso4} phản ứng với kiềm ${base} tạo muối trung hòa ${so4}.`,
      transfers: [{ from: hso4, to: so4, carrier: 'S', workup: 'Kết tinh muối sunfat.' }],
      net: `neutralization:${hso4}:${base}`,
      sourceIds: ['openstax-acids'],
    });
    add({
      family: 'neutralization',
      left: [base, 'H3PO4'],
      right: [h2po4, 'H2O'],
      condition: `Dung dịch nước, tỉ lệ mol 1:1 (OH− : H3PO4 = 1:1) tạo muối đihiđrophotphat.`,
      explanation: `Trung hòa nấc 1 của H3PO4 tạo ${h2po4} và nước.`,
      transfers: [{ from: base, to: h2po4, carrier: c.formula, workup: 'Kiểm soát tỉ lệ 1:1.' }],
      net: `neutralization-step1:${base}:H3PO4`,
      sourceIds: ['openstax-acids'],
    });
    add({
      family: 'neutralization',
      left: [base, 'H3PO4'],
      right: [hpo4, 'H2O'],
      condition: `Dung dịch nước, tỉ lệ mol 2:1 (OH− : H3PO4 = 2:1) tạo muối hiđrophotphat.`,
      explanation: `Trung hòa 2 nấc proton của H3PO4 tạo ${hpo4} và nước.`,
      transfers: [{ from: base, to: hpo4, carrier: c.formula, workup: 'Kiểm soát tỉ lệ 2:1.' }],
      net: `neutralization-step2:${base}:H3PO4`,
      sourceIds: ['openstax-acids'],
    });
    add({
      family: 'neutralization',
      left: [h2po4, base],
      right: [hpo4, 'H2O'],
      condition: `Dung dịch nước, tỉ lệ 1:1 chuyển muối đihiđrophotphat sang hiđrophotphat.`,
      explanation: `Ion H2PO4− nhường proton cho OH− tạo HPO4²−.`,
      transfers: [{ from: h2po4, to: hpo4, carrier: 'P', workup: 'Điều chỉnh pH hệ đệm photphat.' }],
      net: `neutralization:${h2po4}:${base}`,
      sourceIds: ['openstax-acids'],
    });
    add({
      family: 'neutralization',
      left: [hpo4, base],
      right: [po4, 'H2O'],
      condition: `Dung dịch nước, tỉ lệ 1:1 chuyển muối hiđrophotphat sang photphat trung hòa.`,
      explanation: `Ion HPO4²− nhường proton cuối cho OH− tạo PO4³−.`,
      transfers: [{ from: hpo4, to: po4, carrier: 'P', workup: 'Tách hoặc cô cạn muối.' }],
      net: `neutralization:${hpo4}:${base}`,
      sourceIds: ['openstax-acids'],
    });
  }

  // Amines + mineral & organic acids (neutralization without inventing H2O!)
  const amineList = [
    ['NH3', 'NH4'],
    ['CH3NH2', 'CH3NH3'],
    ['C2H5NH2', 'C2H5NH3'],
    ['C3H7NH2', 'C3H7NH3'],
    ['C4H9NH2', 'C4H9NH3'],
    ['(CH3)2NH', '(CH3)2NH2'],
    ['(C2H5)2NH', '(C2H5)2NH2'],
    ['(CH3)3N', '(CH3)3NH'],
    ['C6H5NH2', 'C6H5NH3'],
  ];
  const amineAcids = [
    ['HCl', 'Cl', 1], ['HBr', 'Br', 1], ['HI', 'I', 1], ['HNO3', 'NO3', 1], ['HClO4', 'ClO4', 1],
    ['H2SO4', 'SO4', 2], ['HCOOH', 'HCOO', 1], ['CH3COOH', 'CH3COO', 1], ['C2H5COOH', 'C2H5COO', 1], ['C6H5COOH', 'C6H5COO', 1],
  ];
  for (const [amine, cat] of amineList) {
    register(amine, amine === 'C6H5NH2' ? 'l' : 'aq');
    for (const [acid, a, hN] of amineAcids) {
      register(acid, acid === 'C6H5COOH' ? 's' : 'aq');
      const prod = hN === 2
        ? `${grp(cat, 2)}${a}`
        : (ORG_CARBOXYLATES.has(a) ? `${a}${cat.includes('(') ? `(${cat})` : cat}` : `${cat}${a}`);
      register(prod, 'aq');
      add({
        family: 'neutralization',
        left: [amine, acid],
        right: [prod],
        condition: `Dung dịch nước; bazơ hữu cơ/amoniac ${amine} nhận proton từ ${acid} tạo muối amoni thế tan.`,
        explanation: `Cặp electron tự do trên nguyên tử N của ${amine} nhận H+ từ ${acid} tạo muối ${prod}.`,
        transfers: [{ from: amine, to: prod, carrier: 'N', workup: 'Giữ trong dung dịch hoặc kết tinh.' }],
        net: `protonation:${amine}:${acid}`,
        sourceIds: ['openstax-amines', 'openstax-acids'],
      });
    }
  }

  // =========================================================================
  // 3. CARBONATE, BICARBONATE, SULFITE, SULFIDE + ACID & AMMONIUM + BASE (~1,400+ reactions)
  // =========================================================================
  const carbCations = ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1', 'Mg2', 'Ca2', 'Sr2', 'Ba2', 'Mn2', 'Fe2', 'Co2', 'Ni2', 'Zn2', 'Cd2', 'Pb2', 'Ag1'];
  for (const catKey of carbCations) {
    const c = getIon(catKey);
    const carb = regSalt(c, 'CO3', ['Na', 'K', 'Rb', 'Cs'].includes(c.formula) ? 'aq' : 's');
    for (const [acid, a] of fullAcids) {
      if (['NO3', 'ClO3'].includes(a) && c.key === 'Fe2') continue;
      if (a === 'I' && c.key === 'Cu2') continue;
      if (!isSoluble(c, a)) continue;
      const prod = regSalt(c, a, 'aq');
      add({
        family: 'carbonate_acid',
        left: [carb, acid],
        right: [prod, 'CO2', 'H2O'],
        condition: `Axit ${acid} đủ để chuyển hóa hoàn toàn muối cacbonat thành muối tan ${prod} và khí CO2.`,
        explanation: `Proton từ ${acid} phản ứng với CO3²− tạo H2CO3 kém bền phân hủy thành CO2↑ và H2O.`,
        observation: 'Sủi bọt khí CO2 không màu; chất rắn tan dần nếu là muối cacbonat ít tan.',
        transfers: [
          { from: carb, to: prod, carrier: c.formula, workup: 'Chờ hết khí CO2 và xử lý axit dư.' },
          { from: carb, to: 'CO2', carrier: 'C', workup: 'Thu khí CO2 bằng phương pháp đẩy không khí ngửa bình.' },
        ],
        net: `carbonate-acid:${carb}:${acid}`,
        sourceIds: ['openstax-carbonates', 'openstax-acids'],
      });
    }
  }

  for (const catKey of ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1', 'Ca2', 'Mg2', 'Ba2', 'Sr2']) {
    const c = getIon(catKey);
    const bicarb = regSalt(c, 'HCO3', 'aq');
    for (const [acid, a] of fullAcids) {
      if (!isSoluble(c, a)) continue;
      const prod = regSalt(c, a, 'aq');
      add({
        family: 'carbonate_acid',
        left: [bicarb, acid],
        right: [prod, 'CO2', 'H2O'],
        condition: `Dung dịch nước; axit ${acid} proton hóa ion HCO3− giải phóng khí CO2.`,
        explanation: `Ion HCO3− nhận H+ từ ${acid} tạo khí CO2↑, nước và muối ${prod}.`,
        observation: 'Sủi bọt khí CO2 không màu ngay khi tiếp xúc.',
        transfers: [{ from: bicarb, to: prod, carrier: c.formula, workup: 'Thoát hết khí CO2.' }],
        net: `bicarbonate-acid:${bicarb}:${acid}`,
        sourceIds: ['openstax-carbonates'],
      });
    }
  }

  // Sulfites + non-oxidizing acids
  for (const catKey of ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1', 'Mg2', 'Ca2', 'Sr2', 'Ba2', 'Zn2', 'Mn2']) {
    const c = getIon(catKey);
    const sulfite = regSalt(c, 'SO3', ['Li', 'Na', 'K', 'Rb', 'Cs'].includes(c.formula) ? 'aq' : 's');
    for (const [acid, a] of [['HCl', 'Cl'], ['HBr', 'Br'], ['H2SO4', 'SO4'], ['HClO4', 'ClO4'], ['H3PO4', 'PO4'], ['HCOOH', 'HCOO'], ['CH3COOH', 'CH3COO']]) {
      if (!isSoluble(c, a)) continue;
      const prod = regSalt(c, a, 'aq');
      add({
        family: 'sulfite_acid',
        left: [sulfite, acid],
        right: [prod, 'SO2', 'H2O'],
        condition: `Axit không oxi hóa ${acid} loãng; khí SO2 mùi hắc độc, thao tác trong tủ hút.`,
        explanation: `Proton hóa ion SO3²− tạo H2SO3 phân hủy thành SO2↑ và H2O.`,
        observation: 'Sủi bọt khí SO2 không màu, mùi hắc.',
        transfers: [
          { from: sulfite, to: prod, carrier: c.formula, workup: 'Thu khí SO2 trong tủ hút.' },
          { from: sulfite, to: 'SO2', carrier: 'S', workup: 'Hấp thụ SO2 dư bằng dung dịch kiềm.' },
        ],
        net: `sulfite-acid:${sulfite}:${acid}`,
        sourceIds: ['openstax-sulfur'],
      });
    }
  }

  // Sulfides + non-oxidizing strong acids
  for (const catKey of ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1', 'Ca2', 'Ba2', 'Sr2', 'Mg2', 'Mn2', 'Fe2', 'Zn2']) {
    const c = getIon(catKey);
    const sulfide = regSalt(c, 'S', ['Li', 'Na', 'K', 'Rb', 'Cs'].includes(c.formula) ? 'aq' : 's');
    for (const [acid, a] of [['HCl', 'Cl'], ['HBr', 'Br'], ['H2SO4', 'SO4'], ['HClO4', 'ClO4']]) {
      if (!isSoluble(c, a)) continue;
      const prod = regSalt(c, a, 'aq');
      add({
        family: 'sulfide_acid',
        left: [sulfide, acid],
        right: [prod, 'H2S'],
        condition: `Axit loãng không oxi hóa ${acid}; khí H2S rất độc, chỉ dùng mô tả học tập / tủ hút chuyên dụng.`,
        explanation: `Ion H+ kết hợp S²− từ ${sulfide} giải phóng khí H2S và tạo muối tan ${prod}.`,
        observation: 'Sinh khí H2S không màu (độc).',
        transfers: [
          { from: sulfide, to: prod, carrier: c.formula, workup: 'Xử lý khí H2S bằng dung dịch kiềm hoặc muối đồng.' },
          { from: sulfide, to: 'H2S', carrier: 'S', workup: 'Thu khí trong hệ kín chuyên dụng.' },
        ],
        net: `sulfide-acid:${sulfide}:${acid}`,
        sourceIds: ['openstax-sulfur'],
      });
    }
  }

  // Ammonium salts + strong bases
  const nh4Anions = ['Cl', 'Br', 'I', 'F', 'NO3', 'ClO4', 'ClO3', 'SO4', 'SO3', 'CO3', 'PO4', 'C2O4', 'CH3COO', 'HCOO', 'SCN', 'CrO4'];
  for (const a of nh4Anions) {
    const nh4Salt = regSalt(getIon('NH41'), a, 'aq');
    for (const baseKey of ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1', 'Ca2', 'Sr2', 'Ba2']) {
      const c = getIon(baseKey);
      const base = regSalt(c, 'OH', c.formula === 'Ca' ? 's' : 'aq');
      const prod = regSalt(c, a, isSoluble(c, a) ? 'aq' : 's');
      add({
        family: 'ammonium_base',
        left: [nh4Salt, base],
        right: [prod, 'NH3', 'H2O'],
        phases: { NH3: 'g', H2O: 'l' },
        condition: `Kiềm ${base} đủ, đun ấm nhẹ để khí NH3 thoát ra khỏi dung dịch (làm xanh quỳ tím ẩm).`,
        explanation: `Ion NH4+ nhường proton cho OH− tạo NH3↑ và H2O; muối sinh ra là ${prod}.`,
        observation: 'Thoát khí NH3 không màu làm xanh giấy quỳ tím ẩm.',
        transfers: [{ from: nh4Salt, to: 'NH3', carrier: 'N', workup: 'Thu khí NH3 bằng bình úp ngược.' }],
        net: `ammonium-base:${nh4Salt}:${base}`,
        sourceIds: ['openstax-nitrogen', 'rsc-testing-ions'],
      });
    }
  }

  // =========================================================================
  // 4. METAL + ACID & GALVANIC METAL DISPLACEMENT (~1,000+ reactions)
  // =========================================================================
  const acidMetals = ['Be2', 'Mg2', 'Al3', 'Mn2', 'Zn2', 'Cr3', 'Fe2', 'Cd2', 'Co2', 'Ni2', 'Sn2', 'Ga3', 'In3'];
  const nonOxAcids = [
    ['HCl', 'Cl'], ['HBr', 'Br'], ['HI', 'I'], ['H2SO4', 'SO4'], ['HClO4', 'ClO4'],
    ['H3PO4', 'PO4'], ['HCOOH', 'HCOO'], ['CH3COOH', 'CH3COO'], ['C2H5COOH', 'C2H5COO'], ['C3H7COOH', 'C3H7COO'],
  ];
  for (const mKey of acidMetals) {
    const c = getIon(mKey);
    register(c.formula, 's');
    for (const [acid, a] of nonOxAcids) {
      if (!isSoluble(c, a)) continue;
      const prod = regSalt(c, a, 'aq');
      add({
        family: 'metal_acid',
        left: [c.formula, acid],
        right: [prod, 'H2'],
        phases: { [c.formula]: 's', [acid]: 'aq', H2: 'g' },
        condition: `Dung dịch ${acid} loãng, không có tính oxi hóa mạnh; kim loại ${c.formula} đứng trước H trong dãy hoạt động.`,
        explanation: `Kim loại ${c.formula} khử ion H+ của axit ${acid} loãng thành khí H2↑ và tạo muối ${prod}.`,
        observation: `Kim loại ${c.formula} tan dần kèm sủi bọt khí H2 không màu.`,
        transfers: [
          { from: c.formula, to: prod, carrier: c.formula, workup: 'Lọc bỏ kim loại dư và cô cạn dung dịch.' },
          { from: acid, to: 'H2', carrier: 'H', workup: 'Thu khí H2 bằng phương pháp đẩy nước.' },
        ],
        net: `metal-acid:${c.formula}:${acid}`,
        sourceIds: ['openstax-electrodes', 'openstax-reaction-types'],
      });
    }
    // Also metal + NaHSO4 / KHSO4
    if (c.charge === 2 && isSoluble(c, 'SO4')) {
      for (const alk of ['Na1', 'K1']) {
        const ca = getIon(alk);
        const bis = regSalt(ca, 'HSO4', 'aq');
        const mSulf = regSalt(c, 'SO4', 'aq');
        const aSulf = regSalt(ca, 'SO4', 'aq');
        add({
          family: 'metal_acid',
          left: [c.formula, bis],
          right: [mSulf, aSulf, 'H2'],
          phases: { [c.formula]: 's', H2: 'g' },
          condition: `Dung dịch ${bis} loãng (ion HSO4− phân li mạnh tạo H+); không dùng cho kim loại sau H.`,
          explanation: `Kim loại ${c.formula} khử H+ từ HSO4− giải phóng khí H2↑.`,
          transfers: [{ from: c.formula, to: mSulf, carrier: c.formula, workup: 'Tách kim loại dư.' }],
          net: `metal-acid:${c.formula}:${bis}`,
          sourceIds: ['openstax-electrodes'],
        });
      }
    }
  }

  // Screening only. E° alone does not establish selective deposition from water.
  const displacementMetals = [
    ['Mg2', -2.37], ['Be2', -1.85], ['Al3', -1.66], ['Mn2', -1.18], ['Zn2', -0.76],
    ['Cr3', -0.74], ['Ga3', -0.53], ['Fe2', -0.44], ['Cd2', -0.40], ['In3', -0.34],
    ['Tl1', -0.34], ['Co2', -0.28], ['Ni2', -0.25], ['Sn2', -0.14], ['Pb2', -0.13],
    ['Cu2', 0.34], ['Ag1', 0.80], ['Hg2', 0.85],
  ];
  const dispAnions = ['NO3', 'SO4', 'Cl', 'Br', 'ClO4', 'ClO3', 'CH3COO', 'HCOO', 'C2H5COO'];
  for (let i = 0; i < displacementMetals.length; i++) {
    for (let j = i + 1; j < displacementMetals.length; j++) {
      const [srcKey, eSrc] = displacementMetals[i];
      const [tgtKey, eTgt] = displacementMetals[j];
      if (eTgt - eSrc < 0.14) continue;
      // Strong competition from water reduction or hydrolysis needs a specific
      // protocol. Mercury also cannot use the solid deposition/workup model.
      if (['Be2', 'Al3', 'Mn2', 'Cr3', 'Hg2'].includes(tgtKey)) continue;
      if (['Pb2', 'Sn2', 'Tl1'].includes(srcKey) || tgtKey === 'Sn2') continue;
      if (srcKey === 'Fe2' && ['Ag1', 'Hg2'].includes(tgtKey)) continue; // Fe2+ -> Fe3+ side redox
      const cSrc = getIon(srcKey), cTgt = getIon(tgtKey);
      for (const a of dispAnions) {
        if (!isSoluble(cTgt, a) || !isSoluble(cSrc, a)) continue;
        const saltIn = regSalt(cTgt, a, 'aq');
        const saltOut = regSalt(cSrc, a, 'aq');
        register(cSrc.formula, 's');
        register(cTgt.formula, 's');
        add({
          family: 'displacement',
          left: [cSrc.formula, saltIn],
          right: [saltOut, cTgt.formula],
          phases: { [cSrc.formula]: 's', [cTgt.formula]: 's' },
          condition: `Dung dịch muối ${saltIn} không axit hóa mạnh; thế điện cực chuẩn E°(${cTgt.formula}) = ${eTgt.toFixed(2)} V > E°(${cSrc.formula}) = ${eSrc.toFixed(2)} V.`,
          explanation: `Kim loại ${cSrc.formula} hoạt động hơn khử ion ${cTgt.formula}(${cTgt.charge}+) thành kim loại ${cTgt.formula} và tạo muối ${saltOut}.`,
          transfers: [
            { from: cSrc.formula, to: saltOut, carrier: cSrc.formula, workup: 'Lọc tách kim loại sinh ra và kim loại dư.' },
            { from: saltIn, to: cTgt.formula, carrier: cTgt.formula, workup: 'Rửa sạch kim loại thu được.' },
          ],
          net: `displacement:${cSrc.formula}:${cTgt.formula}`,
          sourceIds: ['openstax-electrodes'],
        });
      }
    }
  }

  // =========================================================================
  // 5. HALOGEN REDOX & HALIDE DISPLACEMENTS (~350+ reactions)
  // =========================================================================
  const halideCations = ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1', 'NH41', 'Mg2', 'Ca2', 'Sr2', 'Ba2', 'Zn2', 'Cd2', 'Mn2', 'Co2', 'Ni2', 'Al3', 'Be2'];
  for (const catKey of halideCations) {
    const c = getIon(catKey);
    const brSalt = regSalt(c, 'Br', 'aq');
    const iSalt = regSalt(c, 'I', 'aq');
    const clSalt = regSalt(c, 'Cl', 'aq');
    add({
      family: 'halogen_redox',
      left: ['Cl2', brSalt],
      right: [clSalt, 'Br2'],
      phases: { Cl2: 'g', Br2: 'aq' },
      condition: 'Sục khí Cl2 vào dung dịch muối bromide; Cl2 có tính oxi hóa mạnh hơn đẩy Br2.',
      explanation: `Cl2 oxi hóa Br− trong ${brSalt} tạo Br2 nâu đỏ và muối ${clSalt}.`,
      observation: 'Dung dịch không màu chuyển sang màu vàng cam/nâu đỏ của Br2.',
      transfers: [{ from: brSalt, to: 'Br2', carrier: 'Br', workup: 'Chiết Br2 bằng dung môi hữu cơ.' }],
      net: 'halogen-displacement:Cl2:Br',
      sourceIds: ['openstax-halogens'],
    });
    add({
      family: 'halogen_redox',
      left: ['Cl2', iSalt],
      right: [clSalt, 'I2'],
      phases: { Cl2: 'g', I2: 's' },
      condition: 'Sục khí Cl2 vừa đủ vào dung dịch muối iodide; tránh dư Cl2 oxi hóa tiếp I2 thành HIO3.',
      explanation: `Cl2 oxi hóa I− trong ${iSalt} tạo I2 tím đen và muối ${clSalt}.`,
      observation: 'Dung dịch hóa nâu vàng rồi tách tinh thể I2 tím đen (xanh tím với hồ tinh bột).',
      transfers: [{ from: iSalt, to: 'I2', carrier: 'I', workup: 'Lọc hoặc thăng hoa tinh chế I2.' }],
      net: 'halogen-displacement:Cl2:I',
      sourceIds: ['openstax-halogens'],
    });
    add({
      family: 'halogen_redox',
      left: ['Br2', iSalt],
      right: [brSalt, 'I2'],
      phases: { Br2: 'aq', I2: 's' },
      condition: 'Nhỏ nước Br2 vào dung dịch muối iodide; Br2 oxi hóa I− thành I2.',
      explanation: `Br2 oxi hóa I− trong ${iSalt} tạo I2 và muối ${brSalt}.`,
      observation: 'Xuất hiện dung dịch nâu thẫm / tinh thể I2.',
      transfers: [{ from: iSalt, to: 'I2', carrier: 'I', workup: 'Tách tinh thể I2.' }],
      net: 'halogen-displacement:Br2:I',
      sourceIds: ['openstax-halogens'],
    });
  }

  // Halogen disproportionation with alkali hydroxides (cold & hot)
  for (const alk of ALKALI_ALL) {
    const c = getIon(alk);
    const base = regSalt(c, 'OH', 'aq');
    for (const [hal, an, hypo, halate, ph] of [
      ['Cl2', 'Cl', `${c.formula}ClO`, `${c.formula}ClO3`, 'g'],
      ['Br2', 'Br', `${c.formula}BrO`, `${c.formula}BrO3`, 'aq'],
      ['I2', 'I', null, `${c.formula}IO3`, 's'],
    ]) {
      const halide = regSalt(c, an, 'aq');
      if (hypo) {
        register(hypo, 'aq');
        add({
          family: 'halogen_redox',
          left: [hal, base],
          right: [halide, hypo, 'H2O'],
          phases: { [hal]: ph, H2O: 'l' },
          condition: `Phản ứng tự oxi hóa – khử của ${hal} trong dung dịch kiềm ${base} loãng ở nhiệt độ phòng (~20 °C).`,
          explanation: `${hal} vừa khử thành ${an}− vừa oxi hóa lên trạng thái (+1) trong ${hypo}.`,
          transfers: [{ from: hal, to: hypo, carrier: an, workup: 'Bảo quản lạnh tránh phân hủy.' }],
          net: `halogen-cold-alkali:${hal}:${base}`,
          sourceIds: ['openstax-halogens'],
        });
      }
      register(halate, 'aq');
      add({
        family: 'halogen_redox',
        left: [hal, base],
        right: [halide, halate, 'H2O'],
        phases: { [hal]: ph, H2O: 'l' },
        condition: `Đun nóng dung dịch kiềm ${base} đặc (~70–100 °C) với ${hal}; ưu tiên tạo muối halat ${halate}.`,
        explanation: `${hal} tự oxi hóa – khử ở nhiệt độ cao tạo ${halide} và muối halat (+5) ${halate}.`,
        transfers: [{ from: hal, to: halate, carrier: an, workup: 'Làm nguội kết tinh muối halat.' }],
        net: `halogen-hot-alkali:${hal}:${base}`,
        sourceIds: ['openstax-halogens'],
      });
    }
  }

  // =========================================================================
  // 6. ESTERIFICATION, SAPONIFICATION & ACID ESTER HYDROLYSIS (~2,200+ reactions)
  // =========================================================================
  const carboxylicAcids = [
    ['HCOOH', 'HCOO', 'axit fomic'],
    ['CH3COOH', 'CH3COO', 'axit axetic'],
    ['C2H5COOH', 'C2H5COO', 'axit propionic'],
    ['C3H7COOH', 'C3H7COO', 'axit butiric'],
    ['C4H9COOH', 'C4H9COO', 'axit valeric'],
    ['C5H11COOH', 'C5H11COO', 'axit caproic'],
    ['C6H13COOH', 'C6H13COO', 'axit enantic'],
    ['C7H15COOH', 'C7H15COO', 'axit caprylic'],
    ['C8H17COOH', 'C8H17COO', 'axit pelargonic'],
    ['C9H19COOH', 'C9H19COO', 'axit capric'],
    ['C6H5COOH', 'C6H5COO', 'axit benzoic'],
    ['C2H3COOH', 'C2H3COO', 'axit acrylic'],
    ['C3H5COOH', 'C3H5COO', 'axit metacrylic/crotonic'],
    ['C15H31COOH', 'C15H31COO', 'axit panmitic'],
    ['C17H35COOH', 'C17H35COO', 'axit stearic'],
    ['C17H33COOH', 'C17H33COO', 'axit oleic'],
  ];

  const straightAlcohols = [
    ['CH3OH', 'CH3'],
    ['C2H5OH', 'C2H5'],
    ['CH3CH2CH2OH', 'C3H7'],
    ['CH3CH2CH2CH2OH', 'C4H9'],
    ['C5H11OH', 'C5H11'],
    ['C6H13OH', 'C6H13'],
    ['C7H15OH', 'C7H15'],
    ['C8H17OH', 'C8H17'],
    ['C9H19OH', 'C9H19'],
    ['C10H21OH', 'C10H21'],
    ['C6H5CH2OH', 'CH2C6H5'],
  ];

  for (const [acid, residue, acidName] of carboxylicAcids) {
    const acidPhase = ['C6H5COOH', 'C15H31COOH', 'C17H35COOH'].includes(acid) ? 's' : 'l';
    register(acid, acidPhase);
    for (const [alcohol, alkyl] of straightAlcohols) {
      const ester = residue + alkyl;
      register(alcohol, 'l');
      register(ester, 'l');

      // Acid-catalyzed Esterification
      add({
        family: 'esterification',
        left: [acid, alcohol],
        right: [ester, 'H2O'],
        phases: { [acid]: acidPhase, [alcohol]: 'l', [ester]: 'l', H2O: 'l' },
        reversible: true,
        condition: `Đun hồi lưu ${acidName} (${acid}) và ancol mạch thẳng ${alcohol}, xúc tác H2SO4 đặc; phản ứng thuận nghịch.`,
        explanation: `Phản ứng este hóa giữa nhóm –COOH của ${acid} và –OH của ${alcohol} tạo este ${ester} và nước.`,
        transfers: [
          { from: acid, to: ester, carrier: 'C', workup: 'Rửa bằng NaHCO3 loãng và chiết tách lớp este.' },
        ],
        net: `esterification:${acid}:${alcohol}`,
        sourceIds: ['openstax-organic'],
      });

      // Acid-catalyzed Ester Hydrolysis
      add({
        family: 'hydrolysis',
        left: [ester, 'H2O'],
        right: [acid, alcohol],
        phases: { [ester]: 'l', H2O: 'l', [acid]: acidPhase, [alcohol]: 'l' },
        reversible: true,
        condition: `Đun nóng este ${ester} với nước dư, xúc tác axit H2SO4 hoặc HCl loãng; phản ứng thuận nghịch.`,
        explanation: `Thủy phân este ${ester} trong môi trường axit tái tạo axit cacboxylic ${acid} và ancol ${alcohol}.`,
        transfers: [
          { from: ester, to: acid, carrier: 'C', workup: 'Chưng cất tách ancol và kết tinh/chiết axit.' },
        ],
        net: `ester-hydrolysis:${ester}`,
        sourceIds: ['openstax-organic'],
      });

      // Saponification with NaOH, KOH, LiOH, RbOH, CsOH, Ba(OH)2, Ca(OH)2
      const sapBases = ['C15H31COOH', 'C17H35COOH', 'C17H33COOH', 'C6H5COOH', 'HCOOH', 'CH3COOH', 'C2H5COOH', 'C3H7COOH', 'C4H9COOH'].includes(acid)
        ? ['Na1', 'K1', 'Li1', 'Rb1', 'Cs1', 'Ba2', 'Ca2']
        : ['Na1', 'K1', 'Li1', 'Ba2', 'Ca2'];
      for (const bKey of sapBases) {
        const cb = getIon(bKey);
        const base = regSalt(cb, 'OH', cb.formula === 'Ca' ? 's' : 'aq');
        const saltOut = cb.charge === 1
          ? `${residue}${cb.formula}`
          : `(${residue})2${cb.formula}`;
        const saltPhase = cb.charge === 2 && ['C15H31COO', 'C17H35COO', 'C17H33COO'].includes(residue) ? 's' : 'aq';
        register(saltOut, saltPhase, {
          ions: [
            { formula: cb.formula, charge: cb.charge, count: 1 },
            { formula: residue, charge: -1, count: cb.charge },
          ],
        });
        add({
          family: 'saponification',
          left: [ester, base],
          right: [saltOut, alcohol],
          phases: { [ester]: 'l', [alcohol]: 'aq' },
          condition: `Đun nóng este ${ester} với dung dịch kiềm ${base} dư; phản ứng xà phòng hóa một chiều.`,
          explanation: `Ion OH− tấn công nhóm cacbonyl thủy phân hoàn toàn ${ester} tạo muối cacboxylat ${saltOut} và ancol ${alcohol}.`,
          transfers: [
            { from: ester, to: saltOut, carrier: 'C', workup: 'Chưng cất tách ancol và cô cạn thu muối cacboxylat.' },
          ],
          net: `saponification:${ester}:${base}`,
          sourceIds: ['openstax-organic'],
        });
      }
    }
  }

  // =========================================================================
  // 7. AMPHOTERIC METALS, OXIDES & HYDROXIDES (~250+ reactions)
  // =========================================================================
  const amphotericBases = ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1'];
  for (const alk of amphotericBases) {
    const c = getIon(alk);
    const base = regSalt(c, 'OH', 'aq');
    const m = c.formula;

    // Al(OH)3, Al2O3, Al + MOH -> MAl(OH)4 / MAlO2
    const aluminate = register(`${m}Al(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 1 }, { formula: 'Al(OH)4', charge: -1, count: 1 }] });
    const aluminateAnhyd = register(`${m}AlO2`, 's');
    const zincate = register(`${m}2Zn(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 2 }, { formula: 'Zn(OH)4', charge: -2, count: 1 }] });
    const chromite = register(`${m}Cr(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 1 }, { formula: 'Cr(OH)4', charge: -1, count: 1 }] });
    const plumbite = register(`${m}2Pb(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 2 }, { formula: 'Pb(OH)4', charge: -2, count: 1 }] });
    const stannite = register(`${m}2Sn(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 2 }, { formula: 'Sn(OH)4', charge: -2, count: 1 }] });
    const beryllate = register(`${m}2Be(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 2 }, { formula: 'Be(OH)4', charge: -2, count: 1 }] });
    const gallate = register(`${m}Ga(OH)4`, 'aq', { ions: [{ formula: m, charge: 1, count: 1 }, { formula: 'Ga(OH)4', charge: -1, count: 1 }] });

    const amphCases = [
      ['Al(OH)3', [base], [aluminate], 'Al', 'Hòa tan kết tủa keo trắng Al(OH)3 trong kiềm dư tạo phức tetrahiđroxoaluminat.'],
      ['Al2O3', [base, 'H2O'], [aluminate], 'Al', 'Hòa tan oxit lưỡng tính Al2O3 trong dung dịch kiềm mạnh.'],
      ['Al', [base, 'H2O'], [aluminate, 'H2'], 'Al', 'Nhôm kim loại tan trong dung dịch kiềm giải phóng khí H2 mạnh.'],
      ['Al2O3', [base], [aluminateAnhyd, 'H2O'], 'Al', 'Nung nóng chảy Al2O3 với kiềm rắn tạo aluminat khan.'],
      ['Zn(OH)2', [base], [zincate], 'Zn', 'Hòa tan kết tủa trắng Zn(OH)2 trong dung dịch kiềm dư.'],
      ['ZnO', [base, 'H2O'], [zincate], 'Zn', 'Hòa tan oxit lưỡng tính ZnO trong dung dịch kiềm mạnh.'],
      ['Zn', [base, 'H2O'], [zincate, 'H2'], 'Zn', 'Kẽm kim loại tan trong dung dịch kiềm nóng giải phóng khí H2.'],
      ['Cr(OH)3', [base], [chromite], 'Cr', 'Hòa tan kết tủa xám xanh Cr(OH)3 trong kiềm dư tạo dung dịch xanh lục.'],
      ['Pb(OH)2', [base], [plumbite], 'Pb', 'Hòa tan kết tủa trắng Pb(OH)2 trong kiềm dư tạo phức plumbit.'],
      ['PbO', [base, 'H2O'], [plumbite], 'Pb', 'Hòa tan oxit PbO trong dung dịch kiềm nóng.'],
      ['Sn(OH)2', [base], [stannite], 'Sn', 'Hòa tan kết tủa trắng Sn(OH)2 trong kiềm dư tạo stanit.'],
      ['Be(OH)2', [base], [beryllate], 'Be', 'Hòa tan Be(OH)2 lưỡng tính trong dung dịch kiềm dư.'],
      ['BeO', [base, 'H2O'], [beryllate], 'Be', 'Hòa tan oxit lưỡng tính BeO trong kiềm đặc nóng.'],
      ['Be', [base, 'H2O'], [beryllate, 'H2'], 'Be', 'Kim loại beri tan trong dung dịch kiềm mạnh giải phóng khí H2.'],
      ['Ga(OH)3', [base], [gallate], 'Ga', 'Hòa tan Ga(OH)3 lưỡng tính trong kiềm dư tạo galat.'],
    ];

    for (const [src, extraLeft, right, carrier, desc] of amphCases) {
      register(src, 's');
      add({
        family: 'amphoteric',
        left: [src, ...extraLeft],
        right,
        phases: right.includes('H2') ? { [src]: 's', H2O: 'l', H2: 'g' } : { [src]: 's', H2O: 'l' },
        condition: `Dung dịch ${base} đủ dư; ${desc}`,
        explanation: desc,
        transfers: [{ from: src, to: right[0], carrier, workup: 'Giữ pH kiềm ổn định.' }],
        net: `amphoteric:${src}:${base}`,
        sourceIds: ['openstax-reaction-types', 'openstax-oxides'],
      });
    }

    // Re-precipitation of aluminate/zincate/chromite/plumbite with HCl, HBr, HNO3, H2SO4, CO2
    for (const [complex, hydrox, carrier] of [
      [aluminate, 'Al(OH)3', 'Al'],
      [zincate, 'Zn(OH)2', 'Zn'],
      [chromite, 'Cr(OH)3', 'Cr'],
      [plumbite, 'Pb(OH)2', 'Pb'],
      [beryllate, 'Be(OH)2', 'Be'],
    ]) {
      for (const [acid, a] of [['HCl', 'Cl'], ['HBr', 'Br'], ['HNO3', 'NO3'], ['H2SO4', 'SO4']]) {
        const saltOut = regSalt(c, a, 'aq');
        add({
          family: 'amphoteric',
          left: [complex, acid],
          right: [hydrox, saltOut, 'H2O'],
          condition: `Nhỏ từ từ axit ${acid} vừa đủ vào dung dịch ${complex} đến vùng pH kết tủa cực đại (axit dư hòa tan lại kết tủa).`,
          explanation: `Axit trung hòa nhóm OH− phối trí của ${complex} làm tái kết tủa ${hydrox}↓.`,
          transfers: [{ from: complex, to: hydrox, carrier, workup: 'Lọc rửa kết tủa lưỡng tính.' }],
          net: `amphoteric-reprecip:${hydrox}:${acid}`,
          sourceIds: ['openstax-reaction-types'],
        });
      }
      const bicarb = regSalt(c, 'HCO3', 'aq');
      add({
        family: 'amphoteric',
        left: [complex, 'CO2'],
        right: [hydrox, bicarb],
        phases: { CO2: 'g' },
        condition: `Sục khí CO2 dư vào dung dịch ${complex}; axit cacbonic yếu không hòa tan lại kết tủa ${hydrox}.`,
        explanation: `CO2 chuyển phức hiđroxo ${complex} thành kết tủa ${hydrox}↓ và muối ${bicarb}.`,
        transfers: [{ from: complex, to: hydrox, carrier, workup: 'Lọc rửa kết tủa.' }],
        net: `amphoteric-co2:${hydrox}`,
        sourceIds: ['openstax-carbonates'],
      });
    }
  }

  // =========================================================================
  // 8. ORGANIC CONVERSIONS: ALCOHOLS, ALKENES, ALKYNES, HALOALKANES, ALDEHYDES, PHENOLS (~600+ reactions)
  // =========================================================================
  // Alcohol + alkali metals (Li, Na, K) -> alkoxide + H2
  for (const [alc, alkyl] of straightAlcohols) {
    for (const m of ['Li', 'Na', 'K']) {
      const alkoxide = register(`${alkyl}O${m}`, 's');
      register(m, 's');
      add({
        family: 'organic_conversion',
        left: [alc, m],
        right: [alkoxide, 'H2'],
        phases: { [alc]: 'l', [m]: 's', [alkoxide]: 's', H2: 'g' },
        condition: `Ancol khan ${alc} tác dụng kim loại kiềm ${m}; phản ứng êm dịu hơn so với nước.`,
        explanation: `Kim loại ${m} thế nguyên tử H linh động của nhóm –OH trong ${alc} tạo ancolat ${alkoxide} và khí H2↑.`,
        observation: `Mẫu ${m} tan dần và sủi bọt khí H2 đều.`,
        transfers: [{ from: alc, to: alkoxide, carrier: 'C', workup: 'Bảo quản ancolat tránh ẩm.' }],
        net: `alcohol-alkali:${alc}:${m}`,
        sourceIds: ['openstax-alcohols'],
      });
    }
    // Alcohol + HX (HCl, HBr, HI) -> haloalkane + H2O
    for (const [hx, x] of [['HCl', 'Cl'], ['HBr', 'Br'], ['HI', 'I']]) {
      const rx = register(`${alkyl}${x}`, 'l');
      add({
        family: 'organic_conversion',
        left: [alc, hx],
        right: [rx, 'H2O'],
        phases: { [alc]: 'l', [hx]: 'aq', [rx]: 'l', H2O: 'l' },
        condition: `Đun nóng ancol ${alc} với axit ${hx} đặc (có thể thêm ZnCl2 với HCl); phản ứng thế nhóm –OH bằng halogen.`,
        explanation: `Nhóm –OH bị proton hóa rồi thay thế bởi ion ${x}− tạo dẫn xuất halogen ${rx} và nước.`,
        transfers: [{ from: alc, to: rx, carrier: 'C', workup: 'Tách lớp dẫn xuất halogen và sấy khan.' }],
        net: `alcohol-hx:${alc}:${hx}`,
        sourceIds: ['openstax-alcohols'],
      });

      // Haloalkane alkaline hydrolysis: RX + MOH -> ROH + MX
      for (const alk of ['Na1', 'K1', 'Li1']) {
        const c = getIon(alk);
        const base = regSalt(c, 'OH', 'aq');
        const halide = regSalt(c, x, 'aq');
        add({
          family: 'hydrolysis',
          left: [rx, base],
          right: [alc, halide],
          phases: { [rx]: 'l', [alc]: 'l' },
          condition: `Đun hồi lưu dẫn xuất halogen ${rx} với dung dịch ${base} loãng (thế nucleophin SN).`,
          explanation: `Ion OH− thay thế nguyên tử halogen ${x} trong ${rx} tạo ancol ${alc} và muối ${halide}.`,
          transfers: [{ from: rx, to: alc, carrier: 'C', workup: 'Chưng cất tách ancol.' }],
          net: `haloalkane-hydrolysis:${rx}:${base}`,
          sourceIds: ['openstax-alcohols'],
        });
      }
    }
  }

  // Alkenes C2-C12: hydrogenation, halogenation (Cl2, Br2), hydrohalogenation (HCl, HBr, HI), hydration
  for (let n = 2; n <= 12; n++) {
    const alkene = `C${n}H${2 * n}`;
    const alkane = `C${n}H${2 * n + 2}`;
    const phase = n <= 4 ? 'g' : 'l';
    register(alkene, phase);
    register(alkane, phase);

    add({
      family: 'organic_conversion',
      left: [alkene, 'H2'],
      right: [alkane],
      phases: { [alkene]: phase, H2: 'g', [alkane]: phase },
      conditions: { activation: 'heating', catalyst: 'Ni' },
      condition: `Hiđro hóa anken mạch thẳng ${alkene} với xúc tác Ni (hoặc Pd/Pt), đun nóng.`,
      explanation: `Phản ứng cộng H2 phá vỡ liên kết π của ${alkene} tạo ankan ${alkane}.`,
      transfers: [{ from: alkene, to: alkane, carrier: 'C', workup: 'Lọc tách xúc tác.' }],
      net: `alkene-h2:${alkene}`,
      sourceIds: ['openstax-alcohols'],
    });
    for (const [hal, x, ph] of [['Cl2', 'Cl', 'g'], ['Br2', 'Br', 'aq']]) {
      const dibromo = register(`C${n}H${2 * n}${x}2`, 'l');
      add({
        family: 'organic_conversion',
        left: [alkene, hal],
        right: [dibromo],
        phases: { [alkene]: phase, [hal]: ph, [dibromo]: 'l' },
        condition: `Cộng ${hal} vào liên kết đôi C=C của ${alkene} ở nhiệt độ phòng (mất màu nước brom).`,
        explanation: `${alkene} cộng hợp ${hal} tạo dẫn xuất đihalogen ${dibromo}.`,
        observation: hal === 'Br2' ? 'Nước brom màu vàng cam/nâu đỏ bị mất màu nhanh.' : undefined,
        transfers: [{ from: alkene, to: dibromo, carrier: 'C', workup: 'Tách lớp hữu cơ.' }],
        net: `alkene-hal:${alkene}:${hal}`,
        sourceIds: ['openstax-alcohols'],
      });
    }
    for (const [hx, x] of [['HCl', 'Cl'], ['HBr', 'Br'], ['HI', 'I']]) {
      const mono = register(`C${n}H${2 * n + 1}${x}`, n <= 2 && x === 'Cl' ? 'g' : 'l');
      add({
        family: 'organic_conversion',
        left: [alkene, hx],
        right: [mono],
        phases: { [alkene]: phase, [hx]: 'g' },
        condition: `Cộng ${hx} vào anken ${alkene} tuân theo quy tắc Markovnikov.`,
        explanation: `Phản ứng cộng electrophin ${hx} vào nối đôi C=C tạo dẫn xuất monohalogen ${mono}.`,
        transfers: [{ from: alkene, to: mono, carrier: 'C', workup: 'Tách sản phẩm chính.' }],
        net: `alkene-hx:${alkene}:${hx}`,
        sourceIds: ['openstax-alcohols'],
      });
    }
  }

  // Alkynes C2-C10: full hydrogenation, partial hydrogenation, Br2/Cl2 addition
  for (let n = 2; n <= 10; n++) {
    const alkyne = `C${n}H${2 * n - 2}`;
    const alkene = `C${n}H${2 * n}`;
    const alkane = `C${n}H${2 * n + 2}`;
    const phase = n <= 4 ? 'g' : 'l';
    register(alkyne, phase);
    register(alkene, phase);
    register(alkane, phase);

    add({
      family: 'organic_conversion',
      left: [alkyne, 'H2'],
      right: [alkene],
      phases: { [alkyne]: phase, H2: 'g', [alkene]: phase },
      conditions: { activation: 'catalyst', catalyst: 'Pd' },
      condition: `Hiđro hóa chọn lọc ankin ${alkyne} bằng xúc tác Lindlar (Pd/PbCO3) dừng ở anken ${alkene}.`,
      explanation: `Xúc tác Lindlar khử chọn lọc liên kết ba thành liên kết đôi tạo ${alkene}.`,
      transfers: [{ from: alkyne, to: alkene, carrier: 'C', workup: 'Kiểm soát tỉ lệ mol H2 1:1.' }],
      net: `alkyne-h2-partial:${alkyne}`,
      sourceIds: ['openstax-alcohols'],
    });
    add({
      family: 'organic_conversion',
      left: [alkyne, 'H2'],
      right: [alkane],
      phases: { [alkyne]: phase, H2: 'g', [alkane]: phase },
      conditions: { activation: 'heating', catalyst: 'Ni' },
      condition: `Hiđro hóa hoàn toàn ankin ${alkyne} bằng H2 dư, xúc tác Ni, đun nóng.`,
      explanation: `Cộng 2 phân tử H2 vào liên kết ba của ${alkyne} tạo ankan no ${alkane}.`,
      transfers: [{ from: alkyne, to: alkane, carrier: 'C', workup: 'Lọc tách xúc tác Ni.' }],
      net: `alkyne-h2-full:${alkyne}`,
      sourceIds: ['openstax-alcohols'],
    });
    const tetrabromo = register(`C${n}H${2 * n - 2}Br4`, 'l');
    add({
      family: 'organic_conversion',
      left: [alkyne, 'Br2'],
      right: [tetrabromo],
      phases: { [alkyne]: phase, Br2: 'aq', [tetrabromo]: 'l' },
      condition: `Cộng brom dư tỉ lệ 1:2 vào liên kết ba của ${alkyne} làm mất màu nước brom.`,
      explanation: `Liên kết ba cộng hai phân tử Br2 tạo dẫn xuất tetrabrom ${tetrabromo}.`,
      observation: 'Nước brom mất màu nhanh.',
      transfers: [{ from: alkyne, to: tetrabromo, carrier: 'C', workup: 'Tách lớp hữu cơ.' }],
      net: `alkyne-br2:${alkyne}`,
      sourceIds: ['openstax-alcohols'],
    });
  }

  // Aldehydes C1-C8: reduction to alcohol, Br2 oxidation, Cu(OH)2 Fehling oxidation, Tollens silver mirror
  const aldehydes = [
    ['HCHO', 'CH3OH', 'HCOOH', 'HCOO'],
    ['CH3CHO', 'C2H5OH', 'CH3COOH', 'CH3COO'],
    ['C2H5CHO', 'CH3CH2CH2OH', 'C2H5COOH', 'C2H5COO'],
    ['C3H7CHO', 'CH3CH2CH2CH2OH', 'C3H7COOH', 'C3H7COO'],
    ['C4H9CHO', 'C5H11OH', 'C4H9COOH', 'C4H9COO'],
    ['C5H11CHO', 'C6H13OH', 'C5H11COOH', 'C5H11COO'],
    ['C6H13CHO', 'C7H15OH', 'C6H13COOH', 'C6H13COO'],
    ['C6H5CHO', 'C6H5CH2OH', 'C6H5COOH', 'C6H5COO'],
  ];
  for (const [ald, alc, acid, res] of aldehydes) {
    register(ald, ald === 'HCHO' ? 'g' : 'l');
    register(alc, 'l');
    register(acid, acid === 'C6H5COOH' ? 's' : 'l');
    add({
      family: 'organic_conversion',
      left: [ald, 'H2'],
      right: [alc],
      phases: { [ald]: ald === 'HCHO' ? 'g' : 'l', H2: 'g', [alc]: 'l' },
      conditions: { activation: 'heating', catalyst: 'Ni' },
      condition: `Khử anđehit ${ald} bằng H2 có xúc tác Ni, đun nóng thu ancol bậc 1 ${alc}.`,
      explanation: `Nhóm –CHO bị cộng H2 khử thành nhóm –CH2OH của ${alc}.`,
      transfers: [{ from: ald, to: alc, carrier: 'C', workup: 'Lọc tách xúc tác.' }],
      net: `aldehyde-h2:${ald}`,
      sourceIds: ['openstax-aldehydes'],
    });
    add({
      family: 'organic_conversion',
      left: [ald, 'Br2', 'H2O'],
      right: [acid, 'HBr'],
      phases: { [ald]: ald === 'HCHO' ? 'aq' : 'l', Br2: 'aq', H2O: 'l', [acid]: 'aq', HBr: 'aq' },
      condition: `Nhỏ nước brom vào dung dịch/mẫu anđehit ${ald}; nhóm –CHO bị oxi hóa thành –COOH.`,
      explanation: `Br2 trong nước oxi hóa anđehit ${ald} thành axit cacboxylic ${acid} và làm mất màu nước brom.`,
      observation: 'Nước brom vàng cam mất màu.',
      transfers: [{ from: ald, to: acid, carrier: 'C', workup: 'Chiết tách axit.' }],
      net: `aldehyde-br2:${ald}`,
      sourceIds: ['openstax-aldehydes'],
    });
    if (ald !== 'HCHO') {
      const nh4Carb = register(`${res}NH4`, 'aq');
      add({
        family: 'organic_conversion',
        left: [ald, 'AgNO3', 'NH3', 'H2O'],
        right: [nh4Carb, 'Ag', 'NH4NO3'],
        coeffs: [1, 2, 3, 1, 1, 2, 2],
        phases: { [ald]: 'aq', AgNO3: 'aq', NH3: 'aq', H2O: 'l', [nh4Carb]: 'aq', Ag: 's', NH4NO3: 'aq' },
        conditions: { activation: 'heating' },
        condition: `Phản ứng tráng gương (thuốc thử Tollens AgNO3/NH3) đun cách thủy ~60–70 °C với anđehit ${ald}.`,
        explanation: `Nhóm –CHO khử ion [Ag(NH3)2]+ thành lớp bạc kim loại sáng bóng bám thành bình và tạo muối ${nh4Carb}.`,
        observation: 'Xuất hiện lớp gương bạc sáng loáng bám đều thành ống nghiệm.',
        transfers: [
          { from: ald, to: nh4Carb, carrier: 'C', workup: 'Rửa lớp bạc bằng nước cất.' },
          { from: 'AgNO3', to: 'Ag', carrier: 'Ag', workup: 'Không để dung dịch Tollens lâu ngày.' },
        ],
        net: `tollens:${ald}`,
        sourceIds: ['openstax-aldehydes'],
      });
      for (const alk of ['Na1', 'K1']) {
        const cb = getIon(alk);
        const base = regSalt(cb, 'OH', 'aq');
        const saltOut = register(`${res}${cb.formula}`, 'aq');
        register('Cu(OH)2', 's');
        register('Cu2O', 's');
        add({
          family: 'organic_conversion',
          left: [ald, 'Cu(OH)2', base],
          right: [saltOut, 'Cu2O', 'H2O'],
          phases: { [ald]: 'aq', 'Cu(OH)2': 's', [base]: 'aq', [saltOut]: 'aq', Cu2O: 's', H2O: 'l' },
          conditions: { activation: 'heating' },
          condition: `Đun nóng anđehit ${ald} với kết tủa Cu(OH)2 trong môi trường kiềm ${base} (phản ứng Fehling).`,
          explanation: `Anđehit khử Cu(II) trong Cu(OH)2 về kết tủa đỏ gạch Cu2O và tạo muối ${saltOut}.`,
          observation: 'Kết tủa xanh lam chuyển thành kết tủa đỏ gạch Cu2O khi đun nóng.',
          transfers: [{ from: 'Cu(OH)2', to: 'Cu2O', carrier: 'Cu', workup: 'Lọc tách kết tủa đỏ gạch Cu2O.' }],
          net: `fehling:${ald}:${base}`,
          sourceIds: ['openstax-aldehydes'],
        });
      }
    }
  }

  // =========================================================================
  // 9. EXPANDED COMBUSTION MATRIX (~180+ organic & inorganic fuels)
  // =========================================================================
  const extraFuels = [
    // Alkanes C9-C20
    'C9H20', 'C10H22', 'C11H24', 'C12H26', 'C13H28', 'C14H30', 'C15H32', 'C16H34', 'C17H36', 'C18H38', 'C19H40', 'C20H42',
    // Alkenes C9-C16
    'C9H18', 'C10H20', 'C11H22', 'C12H24', 'C13H26', 'C14H28', 'C15H30', 'C16H32',
    // Alkynes C6-C12
    'C6H10', 'C7H12', 'C8H14', 'C9H16', 'C10H18', 'C11H20', 'C12H22',
    // Aromatics
    'C8H10', 'C8H8', 'C9H12', 'C10H8', 'C12H10', 'C14H10',
    // Alcohols, polyols, ethers, phenols, aldehydes, ketones, sugars
    'C5H11OH', 'C6H13OH', 'C7H15OH', 'C8H17OH', 'C9H19OH', 'C10H21OH', 'C6H5CH2OH',
    'C2H4(OH)2', 'C3H5(OH)3', 'C6H5OH', 'C4H10O', 'C2H6O',
    'HCHO', 'CH3CHO', 'C2H5CHO', 'C3H7CHO', 'C4H9CHO', 'C5H11CHO', 'C6H5CHO',
    'CH3COCH3', 'C4H8O', 'C5H10O', 'C6H12O',
    'C4H9COOH', 'C5H11COOH', 'C6H13COOH', 'C7H15COOH', 'C8H17COOH', 'C9H19COOH', 'C6H5COOH', 'C2H3COOH', 'C15H31COOH', 'C17H35COOH', 'C17H33COOH',
    'C6H12O6', 'C12H22O11', 'C5H10O5',
    // Common esters
    'HCOOCH3', 'HCOOC2H5', 'CH3COOCH3', 'CH3COOC2H5', 'C2H5COOCH3', 'C2H5COOC2H5', 'C3H7COOC2H5', 'C6H5COOCH3', 'C6H5COOC2H5',
  ];
  for (const fuel of extraFuels) {
    const counts = parseFormula(fuel);
    const phase = counts.C >= 16 || ['C6H5COOH', 'C6H5OH', 'C6H12O6', 'C12H22O11', 'C5H10O5', 'C10H8', 'C14H10'].includes(fuel) ? 's' : counts.C <= 4 && !counts.O ? 'g' : 'l';
    register(fuel, phase);
    add({
      family: 'combustion',
      left: [fuel, 'O2'],
      right: ['CO2', 'H2O'],
      phases: { [fuel]: phase, O2: 'g', CO2: 'g', H2O: 'g' },
      condition: `Mồi cháy, đốt hoàn toàn ${fuel} trong lượng O2 dư tạo CO2 và hơi nước.`,
      explanation: `Phản ứng oxi hóa hoàn toàn chuyển toàn bộ C thành CO2 và H thành H2O.`,
      transfers: [{ from: fuel, to: 'CO2', carrier: 'C', workup: 'Thu khí và làm lạnh ngưng tụ hơi nước.' }],
      net: `combustion:${fuel}`,
      sourceIds: ['openstax-combustion'],
    });
  }

  // =========================================================================
  // 10. SYNTHESIS, THERMAL DECOMPOSITION, REDOX, COMPLEXATION & ELECTROLYSIS (~800+ reactions)
  // =========================================================================
  // Direct element + halogen / oxygen / sulfur syntheses
  const directMetals = [
    ['Li', 1], ['Na', 1], ['K', 1], ['Rb', 1], ['Cs', 1],
    ['Be', 2], ['Mg', 2], ['Ca', 2], ['Sr', 2], ['Ba', 2],
    ['Al', 3], ['Zn', 2], ['Cd', 2], ['Mn', 2], ['Co', 2], ['Ni', 2], ['Cu', 2], ['Pb', 2], ['Ga', 3], ['In', 3], ['La', 3],
  ];
  for (const [sym, ch] of directMetals) {
    register(sym, 's');
    const ox = grp(sym, 2 / gcd(ch, 2)) + grp('O', ch / gcd(ch, 2));
    register(ox, 's');
    if (!['Na', 'K', 'Rb', 'Cs'].includes(sym)) {
      add({
        family: 'synthesis',
        left: [sym, 'O2'],
        right: [ox],
        phases: { [sym]: 's', O2: 'g', [ox]: 's' },
        condition: `Đun nóng hoặc đốt kim loại ${sym} trong khí O2 khô tạo oxit ${ox}.`,
        explanation: `Kim loại ${sym} bị oxi hóa trực tiếp bởi O2 tạo oxit rắn ${ox}.`,
        transfers: [{ from: sym, to: ox, carrier: sym, workup: 'Làm nguội mẫu oxit trong bình hút ẩm.' }],
        net: `direct-oxide:${sym}`,
        sourceIds: ['openstax-oxides'],
      });
    }
    for (const [hal, x, ph] of [['F2', 'F', 'g'], ['Cl2', 'Cl', 'g'], ['Br2', 'Br', 'l'], ['I2', 'I', 's']]) {
      if (x === 'I' && sym === 'Cu') continue; // Cu + I2 -> CuI, handled separately
      register(hal, ph);
      const halide = `${sym}${x}${ch === 1 ? '' : ch}`;
      register(halide, 's');
      add({
        family: 'synthesis',
        left: [sym, hal],
        right: [halide],
        phases: { [sym]: 's', [hal]: ph, [halide]: 's' },
        condition: `Phản ứng tổng hợp trực tiếp kim loại ${sym} với halogen ${hal} khan.`,
        explanation: `Halogen ${hal} oxi hóa kim loại ${sym} tạo muối halide khan ${halide}.`,
        transfers: [{ from: sym, to: halide, carrier: sym, workup: 'Bảo quản muối khan trong lọ kín.' }],
        net: `direct-halide:${sym}:${x}`,
        sourceIds: ['openstax-halogens'],
      });
    }
    if (ch <= 3) {
      const sulf = grp(sym, 2 / gcd(ch, 2)) + grp('S', ch / gcd(ch, 2));
      register('S', 's');
      register(sulf, 's');
      add({
        family: 'synthesis',
        left: [sym, 'S'],
        right: [sulf],
        phases: { [sym]: 's', S: 's', [sulf]: 's' },
        conditions: { activation: 'heating' },
        condition: `Đun nóng hỗn hợp bột kim loại ${sym} và lưu huỳnh khan.`,
        explanation: `Lưu huỳnh oxi hóa kim loại ${sym} tạo sunfua ${sulf}.`,
        transfers: [{ from: sym, to: sulf, carrier: sym, workup: 'Làm nguội hỗn hợp rắn.' }],
        net: `direct-sulfide:${sym}`,
        sourceIds: ['openstax-sulfur'],
      });
    }
  }

  // Acidic oxides (CO2, SO2, SO3, P2O5, SiO2) + basic oxides & hydroxides
  for (const alk of ['Li1', 'Na1', 'K1', 'Rb1', 'Cs1']) {
    const c = getIon(alk);
    const m = c.formula;
    const base = regSalt(c, 'OH', 'aq');
    const ox = register(`${m}2O`, 's');
    // Oxide + H2O -> MOH
    add({
      family: 'synthesis',
      left: [ox, 'H2O'],
      right: [base],
      phases: { [ox]: 's', H2O: 'l' },
      condition: `Hòa tan oxit bazơ mạnh ${ox} vào nước tạo dung dịch kiềm ${base}.`,
      explanation: `Oxit kim loại kiềm hydrat hóa hoàn toàn tạo hiđroxit tan ${base}.`,
      transfers: [{ from: ox, to: base, carrier: m, workup: 'Làm mát dung dịch kiềm.' }],
      net: `oxide-water:${ox}`,
      sourceIds: ['openstax-oxides'],
    });
    // M + H2O -> MOH + H2
    add({
      family: 'synthesis',
      left: [m, 'H2O'],
      right: [base, 'H2'],
      phases: { [m]: 's', H2O: 'l', H2: 'g' },
      condition: `Kim loại kiềm ${m} tiếp xúc nước (rất mãnh liệt với K/Rb/Cs; chỉ dùng mô tả học tập).`,
      explanation: `Kim loại kiềm ${m} khử nước giải phóng H2↑ và tạo dung dịch kiềm ${base}.`,
      transfers: [{ from: m, to: base, carrier: m, workup: 'Thao tác với lượng rất nhỏ sau tấm chắn.' }],
      net: `alkali-water:${m}`,
      sourceIds: ['uw-alkali-water'],
    });
    // CO2 / SO2 / SO3 + MOH
    for (const [gas, anNeut, anAcid] of [['CO2', 'CO3', 'HCO3'], ['SO2', 'SO3', 'HSO3'], ['SO3', 'SO4', 'HSO4']]) {
      register(gas, 'g');
      const neut = regSalt(c, anNeut, isSoluble(c, anNeut) ? 'aq' : 's');
      add({
        family: 'synthesis',
        left: [gas, base],
        right: [neut, 'H2O'],
        phases: { [gas]: 'g', H2O: 'l' },
        condition: `Hấp thụ ${gas} vào dung dịch kiềm ${base} dư (tỉ lệ mol 1:2) tạo muối trung hòa ${neut}.`,
        explanation: `Oxit axit ${gas} phản ứng với kiềm mạnh tạo muối ${neut} và nước.`,
        transfers: [{ from: gas, to: neut, carrier: gas[0], workup: 'Kiểm soát pH.' }],
        net: `acid-oxide-neut:${gas}:${base}`,
        sourceIds: ['openstax-oxides'],
      });
      if (anAcid === 'HCO3' || anAcid === 'HSO4') {
        const acidSalt = regSalt(c, anAcid, 'aq');
        add({
          family: 'synthesis',
          left: [gas, base],
          right: [acidSalt],
          phases: { [gas]: 'g' },
          condition: `Hấp thụ ${gas} dư vào dung dịch ${base} (tỉ lệ 1:1) tạo muối axit ${acidSalt}.`,
          explanation: `Oxit axit ${gas} dư chuyển kiềm thành muối axit ${acidSalt}.`,
          transfers: [{ from: gas, to: acidSalt, carrier: gas[0], workup: 'Giữ dung dịch kín.' }],
          net: `acid-oxide-acid:${gas}:${base}`,
          sourceIds: ['openstax-oxides'],
        });
      }
    }
  }

  // Basic oxides + acidic oxides (CO2, SO2, SO3, SiO2) -> salts
  for (const [mOx, cKey] of [['Li2O', 'Li1'], ['Na2O', 'Na1'], ['K2O', 'K1'], ['Rb2O', 'Rb1'], ['Cs2O', 'Cs1'], ['MgO', 'Mg2'], ['CaO', 'Ca2'], ['SrO', 'Sr2'], ['BaO', 'Ba2'], ['ZnO', 'Zn2'], ['PbO', 'Pb2']]) {
    const c = getIon(cKey);
    register(mOx, 's');
    for (const [aOx, an, ph] of [['CO2', 'CO3', 'g'], ['SO2', 'SO3', 'g'], ['SO3', 'SO4', 'g'], ['SiO2', 'SiO3', 's']]) {
      register(aOx, ph);
      const prod = regSalt(c, an, 's');
      add({
        family: 'synthesis',
        left: [mOx, aOx],
        right: [prod],
        phases: { [mOx]: 's', [aOx]: ph, [prod]: 's' },
        conditions: aOx === 'SiO2' ? { activation: 'heating' } : {},
        condition: `Phản ứng tổng hợp giữa oxit bazơ ${mOx} và oxit axit ${aOx}${aOx === 'SiO2' ? ' ở nhiệt độ cao (nung chảy)' : ''}.`,
        explanation: `Oxit bazơ ${mOx} kết hợp trực tiếp với oxit axit ${aOx} tạo muối rắn ${prod}.`,
        transfers: [{ from: mOx, to: prod, carrier: c.formula, workup: 'Làm nguội mẫu rắn.' }],
        net: `oxide-oxide:${mOx}:${aOx}`,
        sourceIds: ['openstax-oxides'],
      });
    }
  }

  // Thermal decompositions: carbonates, bicarbonates, hydroxides, nitrates, chlorates, perchlorates, oxalates
  for (const cKey of ['Be2', 'Mg2', 'Ca2', 'Sr2', 'Ba2', 'Mn2', 'Fe2', 'Co2', 'Ni2', 'Zn2', 'Cd2', 'Pb2']) {
    const c = getIon(cKey);
    const ox = grp(c.formula, 2 / gcd(c.charge, 2)) + grp('O', c.charge / gcd(c.charge, 2));
    register(ox, 's');
    const carb = regSalt(c, 'CO3', 's');
    add({
      family: 'thermal',
      left: [carb],
      right: [ox, 'CO2'],
      phases: { [carb]: 's', [ox]: 's', CO2: 'g' },
      conditions: { activation: 'heating' },
      condition: `Nung nóng muối cacbonat ${carb} ở nhiệt độ cao để phân hủy thành oxit ${ox} và CO2.`,
      explanation: `Nhiệt phân ${carb} giải phóng khí CO2 và để lại oxit kim loại ${ox}.`,
      transfers: [{ from: carb, to: ox, carrier: c.formula, workup: 'Làm nguội oxit trong bình hút ẩm tránh hấp thụ CO2 lại.' }],
      net: `thermal-carbonate:${carb}`,
      sourceIds: ['openstax-carbonates'],
    });
    const hyd = regSalt(c, 'OH', 's');
    add({
      family: 'thermal',
      left: [hyd],
      right: [ox, 'H2O'],
      phases: { [hyd]: 's', [ox]: 's', H2O: 'g' },
      conditions: { activation: 'heating' },
      condition: `Nung nóng hiđroxit rắn ${hyd} làm mất nước tạo oxit ${ox}.`,
      explanation: `Nhiệt phân tách nước khỏi ${hyd} tạo oxit rắn ${ox}.`,
      transfers: [{ from: hyd, to: ox, carrier: c.formula, workup: 'Làm nguội chất rắn.' }],
      net: `thermal-hydroxide:${hyd}`,
      sourceIds: ['openstax-oxides'],
    });
    const nit = regSalt(c, 'NO3', 's');
    if (c.key !== 'Fe2' && c.key !== 'Mn2') {
      add({
        family: 'thermal',
        left: [nit],
        right: [ox, 'NO2', 'O2'],
        phases: { [nit]: 's', [ox]: 's', NO2: 'g', O2: 'g' },
        conditions: { activation: 'heating' },
        condition: `Nhiệt phân muối nitrat khan ${nit} ở nhiệt độ cao tạo oxit kim loại, khí NO2 nâu đỏ và O2.`,
        explanation: `Muối nitrat kim loại trung bình nhiệt phân tạo oxit ${ox}, khí NO2 và O2.`,
        transfers: [{ from: nit, to: ox, carrier: c.formula, workup: 'Thực hiện trong tủ hút do sinh NO2 độc.' }],
        net: `thermal-nitrate:${nit}`,
        sourceIds: ['openstax-nitrogen', 'openstax-oxides'],
      });
    }
  }

  // Alkali bicarbonates, chlorates, perchlorates, nitrates (Rb/Cs -> nitrite, NOT Li!)
  for (const alk of ['Na1', 'K1', 'Rb1', 'Cs1']) {
    const c = getIon(alk);
    const bicarb = regSalt(c, 'HCO3', 's');
    const carb = regSalt(c, 'CO3', 's');
    add({
      family: 'thermal',
      left: [bicarb],
      right: [carb, 'CO2', 'H2O'],
      phases: { [bicarb]: 's', [carb]: 's', CO2: 'g', H2O: 'g' },
      conditions: { activation: 'heating' },
      condition: `Đun nóng muối hiđrocacbonat rắn ${bicarb} (~150–250 °C).`,
      explanation: `Nhiệt phân ${bicarb} tạo muối cacbonat trung hòa ${carb}, khí CO2 và hơi nước.`,
      transfers: [{ from: bicarb, to: carb, carrier: c.formula, workup: 'Làm nguội muối khan.' }],
      net: `thermal-bicarbonate:${bicarb}`,
      sourceIds: ['openstax-carbonates'],
    });
    const nit = regSalt(c, 'NO3', 's');
    const nitrite = regSalt(c, 'NO2', 's');
    add({
      family: 'thermal',
      left: [nit],
      right: [nitrite, 'O2'],
      phases: { [nit]: 's', [nitrite]: 's', O2: 'g' },
      conditions: { activation: 'heating' },
      condition: `Nhiệt phân muối nitrat kim loại kiềm mạnh (${nit}) tạo muối nitrit và khí O2.`,
      explanation: `Muối ${nit} nhiệt phân mất một nguyên tử O tạo ${nitrite} và O2↑.`,
      transfers: [{ from: nit, to: nitrite, carrier: c.formula, workup: 'Làm nguội mẫu rắn.' }],
      net: `thermal-alkali-nitrate:${nit}`,
      sourceIds: ['openstax-oxides'],
    });
    const chlorate = regSalt(c, 'ClO3', 's');
    const perchlorate = regSalt(c, 'ClO4', 's');
    const chloride = regSalt(c, 'Cl', 's');
    add({
      family: 'thermal',
      left: [chlorate],
      right: [chloride, 'O2'],
      phases: { [chlorate]: 's', [chloride]: 's', O2: 'g' },
      conditions: { activation: 'heating', catalyst: 'MnO2' },
      condition: `Nhiệt phân muối clorat ${chlorate} có xúc tác MnO2 giải phóng khí O2 tinh khiết.`,
      explanation: `${chlorate} phân hủy nhiệt tạo muối clorua ${chloride} và khí O2↑.`,
      transfers: [{ from: chlorate, to: 'O2', carrier: 'O', workup: 'Thu khí O2 bằng phương pháp đẩy nước.' }],
      net: `thermal-chlorate:${chlorate}`,
      sourceIds: ['openstax-oxides'],
    });
    add({
      family: 'thermal',
      left: [perchlorate],
      right: [chloride, 'O2'],
      phases: { [perchlorate]: 's', [chloride]: 's', O2: 'g' },
      conditions: { activation: 'heating' },
      condition: `Nhiệt phân muối peclorat ${perchlorate} ở nhiệt độ cao giải phóng khí O2.`,
      explanation: `${perchlorate} phân hủy hoàn toàn thành ${chloride} và 2 phân tử O2↑.`,
      transfers: [{ from: perchlorate, to: 'O2', carrier: 'O', workup: 'Tránh tiếp xúc chất hữu cơ khi đun nóng.' }],
      net: `thermal-perchlorate:${perchlorate}`,
      sourceIds: ['openstax-oxides'],
    });
  }

  // Redox: KMnO4 / NaMnO4 / K2Cr2O7 / Na2Cr2O7 + reducing agents, Thermite, H2/CO oxide reductions, HNO3/H2SO4 conc + metals
  register('KMnO4', 'aq'); register('NaMnO4', 'aq'); register('K2Cr2O7', 'aq'); register('Na2Cr2O7', 'aq');
  register('MnSO4', 'aq'); register('Cr2(SO4)3', 'aq'); register('MnO2', 's'); register('NO', 'g'); register('NO2', 'g');
  register('N2O', 'g'); register('N2', 'g'); register('CO', 'g'); register('MnCl2', 'aq'); register('CrCl3', 'aq');

  for (const [m, mNit, ch] of [
    ['Mg', 'Mg(NO3)2', 2], ['Al', 'Al(NO3)3', 3], ['Zn', 'Zn(NO3)2', 2], ['Fe', 'Fe(NO3)3', 3],
    ['Co', 'Co(NO3)2', 2], ['Ni', 'Ni(NO3)2', 2], ['Pb', 'Pb(NO3)2', 2], ['Cu', 'Cu(NO3)2', 2],
    ['Ag', 'AgNO3', 1], ['Hg', 'Hg(NO3)2', 2], ['Cd', 'Cd(NO3)2', 2], ['Mn', 'Mn(NO3)2', 2], ['Bi', 'Bi(NO3)3', 3],
  ]) {
    register(m, 's'); register(mNit, 'aq');
    add({
      family: 'redox',
      left: [m, 'HNO3'],
      right: [mNit, 'NO', 'H2O'],
      phases: { [m]: 's', HNO3: 'aq', [mNit]: 'aq', NO: 'g', H2O: 'l' },
      condition: `Dung dịch HNO3 loãng oxi hóa kim loại ${m} lên trạng thái (+${ch}) và giải phóng khí NO không màu hóa nâu ngoài không khí.`,
      explanation: `NO3− trong môi trường axit là chất oxi hóa mạnh, oxi hóa ${m} tạo ${mNit} và khí NO↑.`,
      transfers: [{ from: m, to: mNit, carrier: m, workup: 'Thực hiện trong tủ hút do khí NO/NO2 độc.' }],
      net: `metal-hno3-dil:${m}`,
      sourceIds: ['openstax-nitrogen', 'openstax-electrodes'],
    });
    add({
      family: 'redox',
      left: [m, 'HNO3'],
      right: [mNit, 'NO2', 'H2O'],
      phases: { [m]: 's', HNO3: 'aq', [mNit]: 'aq', NO2: 'g', H2O: 'l' },
      conditions: ['Fe', 'Al', 'Cr'].includes(m) ? { activation: 'heating' } : {},
      condition: `Dung dịch HNO3 đặc${['Fe', 'Al', 'Cr'].includes(m) ? ' đun nóng (thụ động ở nhiệt độ nguội)' : ''} oxi hóa ${m} sinh khí NO2 màu nâu đỏ.`,
      explanation: `HNO3 đặc oxi hóa ${m} tạo ${mNit}, nước và khí NO2 màu nâu đỏ dày đặc.`,
      observation: 'Thoát khí NO2 màu nâu đỏ mùi hắc.',
      transfers: [{ from: m, to: mNit, carrier: m, workup: 'Thực hiện trong tủ hút.' }],
      net: `metal-hno3-conc:${m}`,
      sourceIds: ['openstax-nitrogen', 'openstax-electrodes'],
    });
  }

  // Hot concentrated H2SO4 + metals -> metal sulfate + SO2 + H2O
  for (const [m, mSulf] of [
    ['Mg', 'MgSO4'], ['Al', 'Al2(SO4)3'], ['Zn', 'ZnSO4'], ['Fe', 'Fe2(SO4)3'],
    ['Co', 'CoSO4'], ['Ni', 'NiSO4'], ['Cd', 'CdSO4'], ['Mn', 'MnSO4'],
    ['Cu', 'CuSO4'], ['Ag', 'Ag2SO4'], ['Hg', 'HgSO4'],
  ]) {
    register(m, 's'); register(mSulf, ['Ag2SO4', 'HgSO4'].includes(mSulf) ? 's' : 'aq');
    add({
      family: 'redox',
      left: [m, 'H2SO4'],
      right: [mSulf, 'SO2', 'H2O'],
      phases: { [m]: 's', H2SO4: 'l', SO2: 'g', H2O: 'l' },
      conditions: { activation: 'heating' },
      condition: `Dung dịch H2SO4 đặc đun nóng oxi hóa kim loại ${m} giải phóng khí SO2 (không sinh H2).`,
      explanation: `S(+6) trong H2SO4 đặc nóng oxi hóa ${m} tạo muối sunfat ${mSulf} và khử xuống SO2↑.`,
      observation: 'Thoát khí SO2 mùi hắc khi đun nóng.',
      transfers: [{ from: m, to: mSulf, carrier: m, workup: 'Thực hiện trong tủ hút, để nguội trước khi pha loãng.' }],
      net: `metal-h2so4-conc:${m}`,
      sourceIds: ['openstax-sulfur'],
    });
  }

  // Thermite (Al + metal oxides) & H2 / CO reductions of metal oxides
  const reducibleOxides = [
    ['Fe2O3', 'Fe'], ['Fe3O4', 'Fe'], ['FeO', 'Fe'], ['CuO', 'Cu'], ['Cu2O', 'Cu'],
    ['PbO', 'Pb'], ['SnO2', 'Sn'], ['NiO', 'Ni'], ['CoO', 'Co'], ['CdO', 'Cd'],
    ['Ag2O', 'Ag'], ['Bi2O3', 'Bi'], ['MnO2', 'Mn'], ['Cr2O3', 'Cr'], ['WO3', 'W'], ['V2O5', 'V'],
  ];
  for (const [ox, metal] of reducibleOxides) {
    register(ox, 's'); register(metal, 's'); register('Al', 's'); register('Al2O3', 's'); register('C', 's');
    add({
      family: 'redox',
      left: ['Al', ox],
      right: ['Al2O3', metal],
      phases: { Al: 's', [ox]: 's', Al2O3: 's', [metal]: 's' },
      conditions: { activation: 'heating' },
      condition: `Phản ứng nhiệt nhôm (Thermite) khơi mào ở nhiệt độ cao giữa bột Al và oxit ${ox}.`,
      explanation: `Nhôm khử oxit ${ox} ở nhiệt độ cao tạo kim loại ${metal} và xỉ Al2O3.`,
      transfers: [{ from: ox, to: metal, carrier: metal, workup: 'Tách kim loại khỏi xỉ Al2O3 sau khi nguội.' }],
      net: `thermite:${ox}`,
      sourceIds: ['openstax-transition'],
    });
    if (!['Cr2O3', 'MnO2', 'V2O5'].includes(ox)) {
      add({
        family: 'redox',
        left: [ox, 'H2'],
        right: [metal, 'H2O'],
        phases: { [ox]: 's', H2: 'g', [metal]: 's', H2O: 'g' },
        conditions: { activation: 'heating' },
        condition: `Dẫn luồng khí H2 khô qua oxit ${ox} đun nóng trong ống sứ.`,
        explanation: `H2 khử oxit kim loại ${ox} thành kim loại tự do ${metal} và hơi nước.`,
        transfers: [{ from: ox, to: metal, carrier: metal, workup: 'Làm nguội kim loại trong dòng H2 tránh tái oxi hóa.' }],
        net: `h2-reduction:${ox}`,
        sourceIds: ['openstax-transition', 'openstax-oxides'],
      });
      add({
        family: 'redox',
        left: [ox, 'CO'],
        right: [metal, 'CO2'],
        phases: { [ox]: 's', CO: 'g', [metal]: 's', CO2: 'g' },
        conditions: { activation: 'heating' },
        condition: `Khử oxit kim loại ${ox} bằng khí CO ở nhiệt độ cao (luyện kim nhiệt luyện; CO rất độc).`,
        explanation: `Khí CO chiếm oxi của ${ox} tạo kim loại ${metal} và khí CO2.`,
        transfers: [{ from: ox, to: metal, carrier: metal, workup: 'Thu hồi và xử lý khí thải CO dư.' }],
        net: `co-reduction:${ox}`,
        sourceIds: ['openstax-transition'],
      });
    }
  }

  // KMnO4 / NaMnO4 / K2Cr2O7 / Na2Cr2O7 with reducing salts in H2SO4
  for (const alk of ['K', 'Na']) {
    const perm = `${alk}MnO4`, dichr = `${alk}2Cr2O7`, alkSulf = `${alk}2SO4`, alkCl = `${alk}Cl`;
    register(perm, 'aq'); register(dichr, 'aq'); register(alkSulf, 'aq'); register(alkCl, 'aq');
    const redoxPairs = [
      [[perm, 'FeSO4', 'H2SO4'], [alkSulf, 'MnSO4', 'Fe2(SO4)3', 'H2O'], null, 'Fe', 'FeSO4', 'Fe2(SO4)3', 'Oxi hóa Fe(II) lên Fe(III) bằng thuốc tím trong môi trường H2SO4 loãng.'],
      [[perm, 'Na2SO3', 'H2SO4'], [alkSulf, 'MnSO4', 'Na2SO4', 'H2O'], null, 'Mn', perm, 'MnSO4', 'Thuốc tím oxi hóa ion sunfit thành sunfat trong môi trường axit.'],
      [[perm, 'K2SO3', 'H2SO4'], [alkSulf, 'MnSO4', 'K2SO4', 'H2O'], null, 'Mn', perm, 'MnSO4', 'Thuốc tím oxi hóa kali sunfit trong môi trường axit.'],
      [[perm, 'Na2C2O4', 'H2SO4'], [alkSulf, 'MnSO4', 'Na2SO4', 'CO2', 'H2O'], null, 'C', 'Na2C2O4', 'CO2', 'Chuẩn độ oxalat bằng thuốc tím có đun ấm ~65 °C.'],
      [[perm, 'H2C2O4', 'H2SO4'], [alkSulf, 'MnSO4', 'CO2', 'H2O'], null, 'C', 'H2C2O4', 'CO2', 'Oxi hóa axit oxalic bằng thuốc tím giải phóng khí CO2.'],
      [[perm, 'NaNO2', 'H2SO4'], [alkSulf, 'MnSO4', 'NaNO3', 'H2O'], null, 'N', 'NaNO2', 'NaNO3', 'Thuốc tím oxi hóa ion nitrit thành nitrat trong môi trường axit.'],
      [[perm, 'KI', 'H2SO4'], [alkSulf, 'MnSO4', 'K2SO4', 'I2', 'H2O'], null, 'I', 'KI', 'I2', 'Thuốc tím oxi hóa ion I− thành I2 trong môi trường H2SO4.'],
      [[perm, 'NaI', 'H2SO4'], [alkSulf, 'MnSO4', 'Na2SO4', 'I2', 'H2O'], null, 'I', 'NaI', 'I2', 'Thuốc tím oxi hóa natri iodua thành I2 trong môi trường H2SO4.'],
      [[perm, 'H2O2', 'H2SO4'], [alkSulf, 'MnSO4', 'O2', 'H2O'], [2, 5, 3, 1, 2, 5, 8], 'Mn', perm, 'MnSO4', 'Thuốc tím oxi hóa H2O2 trong môi trường H2SO4 loãng giải phóng khí O2.'],
      [[perm, 'H2O2'], ['MnO2', `${alk}OH`, 'O2', 'H2O'], [2, 3, 2, 2, 3, 2], 'Mn', perm, 'MnO2', 'Thuốc tím oxi hóa H2O2 trong môi trường trung tính tạo kết tủa nâu đen MnO2 và khí O2.'],
      [[perm, 'HCl'], [alkCl, 'MnCl2', 'Cl2', 'H2O'], null, 'Cl', 'HCl', 'Cl2', 'Thuốc tím oxi hóa HCl đặc giải phóng khí Cl2 vàng lục.'],
      [[dichr, 'FeSO4', 'H2SO4'], [alkSulf, 'Cr2(SO4)3', 'Fe2(SO4)3', 'H2O'], null, 'Cr', dichr, 'Cr2(SO4)3', 'Đicromat oxi hóa Fe(II) trong môi trường H2SO4 chuyển từ cam sang xanh lục.'],
      [[dichr, 'Na2SO3', 'H2SO4'], [alkSulf, 'Cr2(SO4)3', 'Na2SO4', 'H2O'], null, 'Cr', dichr, 'Cr2(SO4)3', 'Đicromat oxi hóa natri sunfit trong môi trường axit.'],
      [[dichr, 'NaNO2', 'H2SO4'], [alkSulf, 'Cr2(SO4)3', 'NaNO3', 'H2O'], null, 'Cr', dichr, 'Cr2(SO4)3', 'Đicromat oxi hóa nitrit thành nitrat trong môi trường axit.'],
      [[dichr, 'H2C2O4', 'H2SO4'], [alkSulf, 'Cr2(SO4)3', 'CO2', 'H2O'], null, 'Cr', dichr, 'Cr2(SO4)3', 'Đicromat oxi hóa axit oxalic tạo khí CO2 và dung dịch Cr3+ xanh lục.'],
      [[dichr, 'H2O2', 'H2SO4'], [alkSulf, 'Cr2(SO4)3', 'O2', 'H2O'], [1, 3, 4, 1, 1, 3, 7], 'Cr', dichr, 'Cr2(SO4)3', 'Đicromat oxi hóa H2O2 trong môi trường axit giải phóng khí O2.'],
      [[dichr, 'HCl'], [alkCl, 'CrCl3', 'Cl2', 'H2O'], null, 'Cl', 'HCl', 'Cl2', 'Đicromat oxi hóa HCl đặc nóng giải phóng khí Cl2.'],
    ];
    for (const [left, right, coeffs, carrier, from, to, desc] of redoxPairs) {
      // Deduplicate K2SO4 if both alkSulf and K2SO4 appear in right
      const uniqueRight = [...new Set(right)];
      if (uniqueRight.length !== right.length) continue;
      for (const f of [...left, ...uniqueRight]) {
        register(f, ['O2', 'CO2', 'Cl2'].includes(f) ? 'g' : ['MnO2', 'I2'].includes(f) ? 's' : f === 'H2O' ? 'l' : 'aq');
      }
      add({
        family: 'redox',
        left,
        right: uniqueRight,
        ...(coeffs ? { coeffs } : {}),
        condition: desc,
        explanation: desc,
        transfers: [{ from, to, carrier, workup: 'Kiểm soát môi trường axit và thu hồi dung dịch sau phản ứng.' }],
        net: `redox-ox:${left.join('+')}`,
        sourceIds: ['openstax-transition', 'openstax-electrodes'],
      });
    }
  }

  // Coordination complexes (ammines, halides, thiocyanates, thiosulfates, hexacyanoferrates)
  const complexSpecs = [
    [['CuCl2', 'NH3'], ['[Cu(NH3)4]Cl2'], 'Cu', 'Phức đồng(II)-amoniac màu xanh lam thẫm.'],
    [['Cu(NO3)2', 'NH3'], ['[Cu(NH3)4](NO3)2'], 'Cu', 'Phức tetraammindong(II) nitrat xanh lam thẫm.'],
    [['CuBr2', 'NH3'], ['[Cu(NH3)4]Br2'], 'Cu', 'Phức tetraammindong(II) bromua xanh lam thẫm.'],
    [['ZnSO4', 'NH3'], ['[Zn(NH3)4]SO4'], 'Zn', 'Phức tetraamminkem(II) sunfat không màu tan tốt.'],
    [['ZnCl2', 'NH3'], ['[Zn(NH3)4]Cl2'], 'Zn', 'Phức tetraamminkem(II) clorua tan trong NH3 dư.'],
    [['Zn(NO3)2', 'NH3'], ['[Zn(NH3)4](NO3)2'], 'Zn', 'Phức tetraamminkem(II) nitrat không màu.'],
    [['NiSO4', 'NH3'], ['[Ni(NH3)6]SO4'], 'Ni', 'Phức hexaamminniken(II) sunfat màu xanh lam tím.'],
    [['NiCl2', 'NH3'], ['[Ni(NH3)6]Cl2'], 'Ni', 'Phức hexaamminniken(II) clorua màu xanh lam tím.'],
    [['Ni(NO3)2', 'NH3'], ['[Ni(NH3)6](NO3)2'], 'Ni', 'Phức hexaamminniken(II) nitrat màu xanh tím.'],
    [['CdSO4', 'NH3'], ['[Cd(NH3)4]SO4'], 'Cd', 'Phức tetraammincadimi(II) sunfat không màu.'],
    [['CdCl2', 'NH3'], ['[Cd(NH3)4]Cl2'], 'Cd', 'Phức tetraammincadimi(II) clorua tan trong NH3 dư.'],
    [['Cd(OH)2', 'NH3'], ['[Cd(NH3)4](OH)2'], 'Cd', 'Kết tủa trắng Cd(OH)2 tan trong NH3 dư tạo phức không màu.'],
    [['AgBr', 'NH3'], ['[Ag(NH3)2]Br'], 'Ag', 'Kết tủa vàng nhạt AgBr tan trong dung dịch NH3 đặc tạo phức bạc-amoniac.'],
    [['Ag2O', 'NH3', 'H2O'], ['[Ag(NH3)2]OH'], 'Ag', 'Hòa tan kết tủa Ag2O trong dung dịch NH3 tạo thuốc thử Tollens [Ag(NH3)2]OH.'],
    [['AgBr', 'Na2S2O3'], ['Na3[Ag(S2O3)2]', 'NaBr'], 'Ag', 'Dung dịch natri thiosunfat hòa tan AgBr trong quy trình định hình phim ảnh.'],
    [['AgI', 'Na2S2O3'], ['Na3[Ag(S2O3)2]', 'NaI'], 'Ag', 'Thiosunfat tạo phức tan [Ag(S2O3)2]3− với AgI.'],
    [['Fe(NO3)3', 'KSCN'], ['Fe(SCN)3', 'KNO3'], 'Fe', 'Nhận biết siêu nhạy ion Fe3+ tạo phức đỏ máu Fe(SCN)3.'],
    [['Fe2(SO4)3', 'KSCN'], ['Fe(SCN)3', 'K2SO4'], 'Fe', 'Ion Fe3+ kết hợp SCN− tạo dung dịch phức đỏ máu đặc trưng.'],
    [['FeCl3', 'NaSCN'], ['Fe(SCN)3', 'NaCl'], 'Fe', 'Phản ứng tạo phức đỏ máu giữa FeCl3 và NaSCN.'],
    [['FeCl3', 'NH4SCN'], ['Fe(SCN)3', 'NH4Cl'], 'Fe', 'Phản ứng tạo phức đỏ máu giữa FeCl3 và NH4SCN.'],
    [['Fe(NO3)3', 'NaSCN'], ['Fe(SCN)3', 'NaNO3'], 'Fe', 'Phức đỏ máu Fe(SCN)3 từ Fe(NO3)3 và NaSCN.'],
    [['Fe(NO3)3', 'NH4SCN'], ['Fe(SCN)3', 'NH4NO3'], 'Fe', 'Phức đỏ máu Fe(SCN)3 từ Fe(NO3)3 và NH4SCN.'],
    [['HgI2', 'KI'], ['K2[HgI4]'], 'Hg', 'Kết tủa đỏ HgI2 tan trong KI dư tạo thuốc thử Nessler không màu K2[HgI4].'],
    [['HgI2', 'NaI'], ['Na2[HgI4]'], 'Hg', 'Kết tủa đỏ HgI2 tan trong NaI dư tạo phức tan tetraiodomercurat(II).'],
    [['CuCl2', 'K4[Fe(CN)6]'], ['Cu2[Fe(CN)6]', 'KCl'], 'Cu', 'Nhận biết ion Cu2+ tạo kết tủa nâu đỏ Hatchett Cu2[Fe(CN)6].'],
    [['Cu(NO3)2', 'K4[Fe(CN)6]'], ['Cu2[Fe(CN)6]', 'KNO3'], 'Cu', 'Tạo kết tủa nâu đỏ Cu2[Fe(CN)6] đặc trưng cho ion Cu2+.'],
    [['Fe(NO3)3', 'K4[Fe(CN)6]'], ['Fe4[Fe(CN)6]3', 'KNO3'], 'Fe', 'Tạo kết tủa xanh phổ Prussian Blue đặc trưng cho ion Fe3+.'],
    [['Fe2(SO4)3', 'K4[Fe(CN)6]'], ['Fe4[Fe(CN)6]3', 'K2SO4'], 'Fe', 'Tạo kết tủa xanh phổ đậm Fe4[Fe(CN)6]3.'],
    [['FeCl2', 'K3[Fe(CN)6]'], ['KFe[Fe(CN)6]', 'KCl'], 'Fe', 'Nhận biết ion Fe2+ tạo kết tủa xanh đậm Turnbull Blue.'],
    [['PbCl2', 'HCl'], ['H2[PbCl4]'], 'Pb', 'Kết tủa PbCl2 tan một phần trong HCl đặc dư tạo phức [PbCl4]2−.'],
    [['AlF3', 'NaF'], ['Na3[AlF6]'], 'Al', 'Tổng hợp criolit Na3[AlF6] dùng hạ nhiệt độ nóng chảy Al2O3 trong điện phân.'],
  ];
  for (const [left, right, carrier, desc] of complexSpecs) {
    for (const f of [...left, ...right]) {
      const ph = ['AgBr', 'AgI', 'Ag2O', 'HgI2', 'PbCl2', 'AlF3', 'Cd(OH)2', 'Cu2[Fe(CN)6]', 'Fe4[Fe(CN)6]3', 'KFe[Fe(CN)6]'].includes(f)
        ? 's'
        : f === 'H2O'
          ? 'l'
          : 'aq';
      register(f, ph);
    }
    add({
      family: 'complexation',
      left,
      right,
      condition: `Dung dịch nước có phối tử dư; ${desc}`,
      explanation: desc,
      transfers: [{ from: left[0], to: right[0], carrier, workup: 'Duy trì nồng độ phối tử dư để ổn định phức.' }],
      net: `complexation:${right[0]}`,
      sourceIds: ['openstax-coordination', 'colorado-complexes'],
    });
  }

  // Electrolysis (molten & aqueous)
  const electrolysisSpecs = [
    [['KCl'], ['K', 'Cl2'], { KCl: 'l', K: 'l', Cl2: 'g' }, 'K', 'Điện phân KCl nóng chảy điều chế kim loại kali.'],
    [['LiCl'], ['Li', 'Cl2'], { LiCl: 'l', Li: 'l', Cl2: 'g' }, 'Li', 'Điện phân LiCl nóng chảy điều chế kim loại liti.'],
    [['CaCl2'], ['Ca', 'Cl2'], { CaCl2: 'l', Ca: 'l', Cl2: 'g' }, 'Ca', 'Điện phân CaCl2 nóng chảy điều chế kim loại canxi.'],
    [['BaCl2'], ['Ba', 'Cl2'], { BaCl2: 'l', Ba: 'l', Cl2: 'g' }, 'Ba', 'Điện phân BaCl2 nóng chảy điều chế kim loại bari.'],
    [['PbBr2'], ['Pb', 'Br2'], { PbBr2: 'l', Pb: 'l', Br2: 'g' }, 'Pb', 'Điện phân PbBr2 nóng chảy ở ~400 °C thu chì kim loại và hơi Br2 nâu đỏ.'],
    [['ZnCl2'], ['Zn', 'Cl2'], { ZnCl2: 'l', Zn: 'l', Cl2: 'g' }, 'Zn', 'Điện phân ZnCl2 nóng chảy thu kẽm và khí Cl2.'],
    [['NaOH'], ['Na', 'O2', 'H2O'], { NaOH: 'l', Na: 'l', O2: 'g', H2O: 'g' }, 'Na', 'Điện phân NaOH nóng chảy (quy trình Castner).'],
    [['KOH'], ['K', 'O2', 'H2O'], { KOH: 'l', K: 'l', O2: 'g', H2O: 'g' }, 'K', 'Điện phân KOH nóng chảy thu kim loại kali.'],
    [['KCl', 'H2O'], ['KOH', 'H2', 'Cl2'], { KCl: 'aq', H2O: 'l', KOH: 'aq', H2: 'g', Cl2: 'g' }, 'Cl', 'Điện phân dung dịch KCl có màng ngăn thu KOH, H2 và Cl2.'],
    [['NaBr', 'H2O'], ['NaOH', 'H2', 'Br2'], { NaBr: 'aq', H2O: 'l', NaOH: 'aq', H2: 'g', Br2: 'aq' }, 'Br', 'Điện phân dung dịch NaBr có màng ngăn.'],
    [['KBr', 'H2O'], ['KOH', 'H2', 'Br2'], { KBr: 'aq', H2O: 'l', KOH: 'aq', H2: 'g', Br2: 'aq' }, 'Br', 'Điện phân dung dịch KBr có màng ngăn.'],
    [['KI', 'H2O'], ['KOH', 'H2', 'I2'], { KI: 'aq', H2O: 'l', KOH: 'aq', H2: 'g', I2: 's' }, 'I', 'Điện phân dung dịch KI có màng ngăn tạo I2 tại anot và H2/OH− tại catot.'],
    [['Cu(NO3)2', 'H2O'], ['Cu', 'O2', 'HNO3'], { 'Cu(NO3)2': 'aq', H2O: 'l', Cu: 's', O2: 'g', HNO3: 'aq' }, 'Cu', 'Điện phân dung dịch Cu(NO3)2 với điện cực trơ.'],
    [['NiSO4', 'H2O'], ['Ni', 'O2', 'H2SO4'], { NiSO4: 'aq', H2O: 'l', Ni: 's', O2: 'g', H2SO4: 'aq' }, 'Ni', 'Điện phân dung dịch NiSO4 với điện cực trơ thu niken tại catot.'],
    [['ZnSO4', 'H2O'], ['Zn', 'O2', 'H2SO4'], { ZnSO4: 'aq', H2O: 'l', Zn: 's', O2: 'g', H2SO4: 'aq' }, 'Zn', 'Điện phân dung dịch ZnSO4 trong thủy luyện kẽm.'],
    [['FeCl2'], ['Fe', 'Cl2'], { FeCl2: 'aq', Fe: 's', Cl2: 'g' }, 'Fe', 'Điện phân dung dịch FeCl2 với điện cực trơ.'],
    [['HCl'], ['H2', 'Cl2'], { HCl: 'aq', H2: 'g', Cl2: 'g' }, 'Cl', 'Điện phân dung dịch HCl thu khí H2 (catot) và Cl2 (anot).'],
    [['HBr'], ['H2', 'Br2'], { HBr: 'aq', H2: 'g', Br2: 'aq' }, 'Br', 'Điện phân dung dịch HBr thu khí H2 và Br2.'],
  ];
  for (const [left, right, phases, carrier, desc] of electrolysisSpecs) {
    for (const f of [...left, ...right]) register(f, phases[f] ?? 'aq');
    const transferTo = right.find((f) => parseFormula(f)[carrier]) ?? right[0];
    add({
      family: 'electrolysis',
      left,
      right,
      phases,
      condition: `Cấp dòng điện một chiều vượt thế phân hủy; ${desc}`,
      explanation: desc,
      transfers: [{ from: left[0], to: transferTo, carrier, workup: 'Tách riêng sản phẩm ở hai điện cực.' }],
      net: `electrolysis:${left.join('+')}`,
      sourceIds: ['openstax-electrolysis'],
    });
  }
}
