import type { ReactionProgram, SpeciesRole, GhsTag } from '../../../shared/programSchema';
import type { PrecipMorphology } from '../../catalog/vocab';

// Curated soluble salts only. Do not form a Cartesian product of arbitrary stocks.
// https://openstax.org/books/chemistry-2e/pages/4-2-classifying-chemical-reactions
type Ion = [formula: string, charge: number];
type Family = [cation: Ion, anion: Ion, counterAnions: Ion[], counterCations: Ion[],
  color: string, description: string, morphology: PrecipMorphology];
const Na: Ion = ['Na', 1], K: Ion = ['K', 1], Ag: Ion = ['Ag', 1], Ba: Ion = ['Ba', 2],
  Ca: Ion = ['Ca', 2], Sr: Ion = ['Sr', 2], Pb: Ion = ['Pb', 2], Cu: Ion = ['Cu', 2],
  Mg: Ion = ['Mg', 2], Zn: Ion = ['Zn', 2], Fe: Ion = ['Fe', 2], Ni: Ion = ['Ni', 2],
  Co: Ion = ['Co', 2], Mn: Ion = ['Mn', 2], NH4: Ion = ['NH4', 1],
  Cl: Ion = ['Cl', 1], Br: Ion = ['Br', 1], SO4: Ion = ['SO4', 2], NO3: Ion = ['NO3', 1],
  OH: Ion = ['OH', 1], CO3: Ion = ['CO3', 2], S: Ion = ['S', 2], CrO4: Ion = ['CrO4', 2],
  oxalate: Ion = ['C2O4', 2], fluoride: Ion = ['F', 1];
const white = '#f4f5f4', alkali = [Na, K], copper = [SO4, NO3, Cl];
const families: Family[] = [
  [Ag, Cl, [NO3], [K, Ca, Ba, Mg, Sr, Cu, Co, NH4, ['Li', 1], ['Al', 3]], white, 'trắng vón cục', 'curd'],
  [Ag, Br, [NO3], [Na], '#f3e4bc', 'vàng kem', 'curd'],
  [Ag, CO3, [NO3], alkali, '#e8d278', 'vàng nhạt', 'fine_powder'],
  [Ag, S, [NO3], [Na], '#242225', 'đen', 'amorphous_black'],
  [Ba, SO4, [Cl, NO3], [Na, NH4, Cu, Zn, Mg, Fe, Ni, Mn, ['Al', 3], ['Fe', 3]], white, 'trắng mịn', 'fine_powder'],
  [Sr, SO4, [Cl], [Na, NH4, Cu, Zn, Mg, Fe, Ni, Mn], white, 'trắng mịn', 'fine_powder'],
  [Pb, SO4, [NO3], [NH4, Cu, Zn, Mg, Fe, Ni, Mn], white, 'trắng', 'fine_powder'],
  [Cu, OH, copper, alkali, '#6eadd2', 'xanh lam dạng keo', 'gel'],
  [Fe, OH, [SO4, Cl], alkali, '#aac6a6', 'lục nhạt, dễ hóa nâu trong không khí', 'floc'],
  [['Fe', 3], OH, [Cl, SO4], alkali, '#9c4524', 'nâu đỏ dạng bông', 'floc'],
  [Ni, OH, [SO4], [K], '#71b878', 'xanh lục', 'gel'],
  [Co, OH, [Cl], [K], '#668cc4', 'xanh, màu có thể thay đổi khi để lâu', 'floc'],
  [Mg, OH, [Cl, SO4], alkali, white, 'trắng', 'floc'],
  [Zn, OH, [SO4], [K], white, 'trắng ở lượng kiềm vừa đủ', 'gel'],
  [Cu, S, [Cl, NO3], [Na], '#202124', 'đen', 'amorphous_black'],
  [Fe, S, [Cl, SO4], [Na], '#242324', 'đen', 'amorphous_black'],
  [Ni, S, [SO4], [Na], '#262626', 'đen', 'amorphous_black'],
  [Co, S, [Cl], [Na], '#242426', 'đen', 'amorphous_black'],
  [Ba, CO3, [Cl, NO3], alkali, white, 'trắng', 'fine_powder'],
  [Ca, CO3, [Cl], [K], white, 'trắng đục', 'granular'],
  [Sr, CO3, [Cl], alkali, white, 'trắng', 'fine_powder'],
  [Mn, CO3, [SO4], alkali, '#efd4cf', 'hồng rất nhạt', 'fine_powder'],
  [Ba, CrO4, [NO3], [K], '#f0ce36', 'vàng chanh', 'fine_powder'],
  [Sr, CrO4, [Cl], [K], '#edda59', 'vàng nhạt', 'fine_powder'],
  ...[Ca, Sr, Ba].flatMap((metal): Family[] => [
    [metal, oxalate, metal === Ba ? [Cl, NO3] : [Cl], [Na], white, 'trắng mịn', 'fine_powder'],
    [metal, fluoride, metal === Ba ? [Cl, NO3] : [Cl], [Na], white, 'trắng', 'fine_powder'],
  ]),
  [Mg, fluoride, [Cl, SO4], [Na], white, 'trắng', 'fine_powder'],
  [Cu, oxalate, copper, [Na], '#8dc8ce', 'xanh nhạt', 'fine_powder'],
  [Fe, oxalate, [Cl, SO4], [Na], '#e2c154', 'vàng nhạt', 'fine_powder'],
  [Ni, oxalate, [SO4], [Na], '#8fc58d', 'xanh lục nhạt', 'fine_powder'],
  [Co, oxalate, [Cl], [Na], '#e299a4', 'hồng', 'fine_powder'],
  [Zn, oxalate, [SO4], [Na], white, 'trắng', 'fine_powder'],
];

function gcd(a: number, b: number): number { return b ? gcd(b, a % b) : a; }
function term([name]: Ion, count: number) {
  return count === 1 ? name : (/^[A-Z][a-z]?$/.test(name) ? name : '(' + name + ')') + count;
}
function salt(a: Ion, b: Ion) {
  const charge = a[1] * b[1] / gcd(a[1], b[1]);
  return { formula: term(a, charge / a[1]) + term(b, charge / b[1]), charge };
}
const ion = ([name, n]: Ion, sign: string) => name + '(' + (n === 1 ? '' : n) + sign + ')(aq)';
const prefix = (n: number) => n === 1 ? '' : String(n);
const describe = (s: SpeciesRole) => prefix(s.coeff) + s.formula + '(' + s.phase + ')';
const key = (names: string[]) => [...names].sort().join('|');

export function buildIonGallery(existing: ReactionProgram[]): ReactionProgram[] {
  const reserved = new Set(existing.map(p => key(p.chemistry.species.filter(s => s.role === 'reactant').map(s => s.formula))));
  const programs: ReactionProgram[] = [];
  for (const [a, b, negatives, positives, color, description, morphology] of families) {
    for (const x of negatives) for (const y of positives) {
      const salts = [salt(a, x), salt(y, b), salt(a, b), salt(y, x)];
      const [left, right, solid] = salts;
      const pair = key([left.formula, right.formula]);
      if (reserved.has(pair)) continue;
      reserved.add(pair);
      // Every term transfers the same number of charge equivalents.
      const equivalents = salts.reduce((v, s) => v * s.charge / gcd(v, s.charge), 1);
      const species: SpeciesRole[] = salts.map(({ formula, charge }, index) => ({
        formula, coeff: equivalents / charge, role: index < 2 ? 'reactant' : 'product',
        phase: index === 2 ? 's' : 'aq', ...(index === 2 ? { colorHex: color } : {}),
      }));
      const equation = species.slice(0, 2).map(describe).join(' + ') + ' -> ' + species.slice(2).map(describe).join(' + ');
      const ionic = prefix(solid.charge / a[1]) + ion(a, '+') + ' + ' + prefix(solid.charge / b[1]) + ion(b, '-') + ' -> ' + solid.formula + '(s)';
      const label = (value: Ion, sign: string) => ion(value, sign).replace('(aq)', '');
      const ionPair = {
        cation: label(a, '+'), anion: label(b, '-'), cationCount: solid.charge / a[1], anionCount: solid.charge / b[1],
        spectatorCation: label(y, '+'), spectatorAnion: label(x, '-'), appearance: description,
      };
      const hazards: GhsTag[] = ['GHS07_harmful'];
      if (/Pb|Ba|CrO4|Ni|Co|NaF/.test(equation)) hazards.push('GHS06_toxic');
      if (/Ag|Pb|CrO4|Ni|Co|Cu|Zn/.test(equation)) hazards.push('GHS09_environmental');
      programs.push({
        schema: 'chemdex.program/1', provenance: 'rule-derived',
        id: ('ion_' + left.formula + '_' + right.formula).toLowerCase().replace(/[()]/g, ''),
        chemistry: { species, equation, ionic, ionPair, kinetics: { model: 'instant', halfTime_s: 0.2 }, hazards },
        visual: { duration_s: 8, timeline: [
          { id: 'birth', atom: 'precipitateNucleation', anchor: 'bulk', window: [0, 0.4], intensity: 1, params: { morphology, color } },
          { id: 'settle', atom: 'stokesSedimentation', anchor: 'bottom', window: [0.4, 1], intensity: 1, params: { sedimentColor: color } },
        ], after: { liquidColor: '#f8fafc', liquidOpacity: 0.95, turbidity: 0.65,
          precipitate: { substance: solid.formula, morphology, color, mass_g: 'fromLedger' }, gasesOffgassed: [] } },
        explain: {
          observation_vi: `Với lượng mẫu của bài, dự kiến có kết tủa ${solid.formula} ${description}.`,
          observation_en: `A ${solid.formula} precipitate forms where the solutions meet.`,
          why_vi: `${ionPair.cation} và ${ionPair.anion} tạo ${solid.formula} ít tan. ${ionPair.spectatorCation} và ${ionPair.spectatorAnion} còn trong dung dịch theo phương trình này. Màu sắc và tốc độ lắng mang tính minh họa.`,
          why_en: `Sparingly soluble ${solid.formula} separates from solution. The net ionic equation omits spectator ions.`,
        }, confidence: 0.8,
      });
    }
  }
  return programs;
}
