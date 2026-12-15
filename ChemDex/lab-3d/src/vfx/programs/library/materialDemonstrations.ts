import { FLAME_TEST_COLORS } from '../../../engine/flameEmission';
import type { ReactionProgram } from '../../../shared/programSchema';

// https://demolab.chem.wisc.edu/general-chemistry-demonstrations-topic-page/types-of-chemical-reactions-reaction-of-chlorine-and-iron/
export const ironChlorine: ReactionProgram = {
  schema: 'chemdex.program/1', id: 'fe_cl2_burn', provenance: 'handcrafted',
  chemistry: {
    equation: '2Fe(s) + 3Cl2(g) -> 2FeCl3(s)',
    species: [
      { formula: 'Fe', phase: 's', role: 'reactant', coeff: 2 },
      { formula: 'Cl2', phase: 'g', role: 'reactant', coeff: 3, colorHex: '#c5c94b' },
      { formula: 'FeCl3', phase: 's', role: 'product', coeff: 2, colorHex: '#703920' },
    ],
    deltaH_kJ_per_mol: -798.82, deltaHReferenceTemperature_K: 298.15,
    deltaHSourceUrls: ['https://webbook.nist.gov/cgi/cbook.cgi?ID=C7705080&Mask=2'],
    conditions: { activation: 'ignition', sealed: true, activationNote_vi: 'Chỉ mô phỏng trong buồng kín. Khí clo độc.' },
    kinetics: { model: 'heat_activated', halfTime_s: 1.2 },
    hazards: ['GHS06_toxic', 'GHS03_oxidizer', 'GHS05_corrosive'],
  },
  visual: {
    duration_s: 8,
    timeline: [
      { id: 'wire', atom: 'incandescentGlow', anchor: 'flame', window: [0, 0.9], intensity: 1.2, params: { glowColor: '#ff9b39', glowIntensity: 3 } },
      { id: 'fume', atom: 'smokeBillow', anchor: 'rim', window: [0.05, 1], intensity: 1, params: { smokeColor: '#914521', density: 1.2 } },
    ],
    after: { liquidColor: '#ffffff', liquidOpacity: 0, turbidity: 0, gasesOffgassed: [],
      solidsRemaining: [{ formula: 'FeCl3', mass_g: 'fromLedger' }] },
  },
  explain: {
    observation_vi: 'Dây Fe sáng rực, màu vàng lục của Cl₂ nhạt dần. Khói nâu FeCl₃ xuất hiện rồi bám lên thành bình.',
    observation_en: 'The iron wire glows as yellow-green chlorine fades. Brown iron(III) chloride fumes condense on the walls.',
    why_vi: 'Sắt bị oxi hóa lên +3. Màn khói là các hạt FeCl₃ ngưng tụ. Khí clo độc, chỉ quan sát trong mô phỏng.',
    why_en: 'Iron is oxidized to Fe(III). Condensed iron(III) chloride particles form a brown aerosol. Toxic chlorine, simulation only.',
  }, confidence: 0.9,
};

// The phase transition model shared with the manual bench controls all mass transfers.
// https://edu.rsc.org/experiments/a-reversible-reaction-of-hydrated-copperii-sulfate/437.article
export const copperHydration: ReactionProgram = {
  schema: 'chemdex.program/1', id: 'cuso4_hydration', provenance: 'handcrafted',
  chemistry: {
    equation: 'CuSO4(s) + 5H2O(l) -> CuSO4·5H2O(s)',
    species: [
      { formula: 'CuSO4', phase: 's', role: 'reactant', coeff: 1, colorHex: '#f5f3ed' },
      { formula: 'H2O', phase: 'l', role: 'reactant', coeff: 5 },
      { formula: 'CuSO4·5H2O', phase: 's', role: 'product', coeff: 1, colorHex: '#2589c5' },
    ],
    kinetics: { model: 'surface_limited', halfTime_s: 2 }, hazards: ['GHS07_harmful', 'GHS09_environmental'],
  },
  visual: { duration_s: 12, timeline: [], after: { liquidColor: '#ffffff', liquidOpacity: 0, turbidity: 0,
    solidsRemaining: [{ formula: 'CuSO4·5H2O', mass_g: 'fromLedger' }], gasesOffgassed: [] } },
  explain: {
    observation_vi: 'Bột CuSO₄ khan màu trắng chuyển dần sang xanh lam tại vùng tiếp xúc với H₂O.',
    observation_en: 'White anhydrous copper sulfate turns blue on contact with water.',
    why_vi: 'Nước tham gia vào cấu trúc tinh thể CuSO₄·5H₂O. Mẫu dùng ít nước để quan sát chất rắn ngậm nước.',
    why_en: 'Water becomes part of the pentahydrate crystal structure. Limited water keeps the hydrated solid visible.',
  }, confidence: 0.9,
};

// Same qualitative palette as the manual emission test. No conversion of
// spectator salt into a fictional product, or single wavelength for a blend.
export const flameComparisons: ReactionProgram[] = [
  ['Li', 'LiCl', 'đỏ son', 'crimson'],
  ['Sr', 'SrCl2', 'đỏ thẫm', 'deep red'],
  ['Ba', 'BaCl2', 'xanh lục vàng', 'apple green'],
  ['Ca', 'CaCl2', 'đỏ cam gạch', 'brick red'],
].map(([metal, formula, vi, en]): ReactionProgram => {
  const color = FLAME_TEST_COLORS[metal].color;
  return {
    schema: 'chemdex.program/1', provenance: 'handcrafted', id: 'flame_' + metal.toLowerCase(),
    chemistry: {
      representation: 'emission', equation: metal + '* -> ' + metal + ' + hν',
      species: [{ formula, phase: 's', role: 'spectator', coeff: 1 }],
      kinetics: { model: 'instant', halfTime_s: 0.1 },
      hazards: metal === 'Ba' ? ['GHS06_toxic'] : ['GHS07_harmful'],
    },
    visual: { duration_s: 8, timeline: [
      { id: 'flame', atom: 'flameCone', anchor: 'flame', window: [0, 1], intensity: 1.3, params: { flameColor: color } },
    ], after: { liquidColor: '#ffffff', liquidOpacity: 0, turbidity: 0, gasesOffgassed: [] } },
    explain: {
      observation_vi: `Mẫu ${formula} làm ngọn lửa có màu ${vi}.`,
      observation_en: `The ${formula} specimen gives a ${en} flame.`,
      why_vi: 'Các tiểu phân bị kích thích phát sáng khi trở về mức năng lượng thấp hơn. Sơ đồ minh họa sự phát xạ.',
      why_en: 'Excited species emit light as they return to lower energy levels. The diagram illustrates emission.',
    }, confidence: 0.9,
  };
});
