import type { ReactionProgram } from '../shared/programSchema';

// Positive cell potentials for clean, active surfaces in aqueous solution.
// E° establishes the direction only. Timings and tints are illustrative.
// No temperature prediction without a validated reaction enthalpy.
const salts = ['CuSO4', 'CuCl2', 'AgNO3'] as const;
const substrates = ['Ni', 'Co', 'Mg'] as const;
export const schoolDisplacements = substrates.flatMap(metal =>
  salts.filter(salt => metal !== 'Mg' || salt === 'CuCl2').map((salt): ReactionProgram => {
    const silver = salt === 'AgNO3';
    const product = silver ? 'Ag' : 'Cu';
    const coeff = silver ? 2 : 1;
    const n = silver ? '2' : '';
    const ion = silver ? 'Ag(+)' : 'Cu(2+)';
    const dissolved = metal + (silver ? '(NO3)2' : salt.slice(2));
    const color = silver ? '#cbd5e1' : '#b87346';
    const liquidColor = metal === 'Co' ? '#efa5b6' : metal === 'Ni' ? '#74be94' : '#f8fafc';
    const halfTime_s = metal === 'Mg' ? 6 : 35;
    return {
      schema: 'chemdex.program/1', id: (metal + '_' + salt).toLowerCase(), provenance: 'handcrafted',
      chemistry: {
        equation: metal + '(s) + ' + n + salt + '(aq) -> ' + dissolved + '(aq) + ' + n + product + '(s)',
        ionic: metal + '(s) + ' + n + ion + '(aq) -> ' + metal + '(2+)(aq) + ' + n + product + '(s)',
        species: [
          {formula: metal, phase: 's', role: 'reactant', coeff: 1},
          {formula: salt, phase: 'aq', role: 'reactant', coeff},
          {formula: dissolved, phase: 'aq', role: 'product', coeff: 1, colorHex: liquidColor},
          {formula: product, phase: 's', role: 'product', coeff, colorHex: color},
        ],
        deltaH_kJ_per_mol: null,
        kinetics: {model: 'surface_limited', halfTime_s, stirSensitivity: .18},
        hazards: ['GHS07_harmful', 'GHS09_environmental'],
        warning_vi: 'Chỉ mô phỏng. Tránh tiếp xúc với muối kim loại.',
        warning_en: 'Simulation only. Avoid contact with metal salts.',
      },
      visual: {
        duration_s: 2 * halfTime_s, timeline: [],
        after: {liquidColor, liquidOpacity: .6, turbidity: 0, gasesOffgassed: [],
          precipitate: {substance: product, morphology: 'fine_powder', color, mass_g: 'fromLedger'}},
      },
      explain: {
        observation_vi: (silver ? 'Bạc xám' : 'Đồng nâu đỏ') + ' bám dần lên phần ' + metal + ' ngập trong dung dịch.',
        observation_en: product + ' grows on the immersed part of the ' + metal + ' surface.',
        why_vi: metal + ' nhường electron. Mô hình giả định bề mặt sạch. Màng oxide có thể làm phản ứng chậm đi.',
        why_en: metal + ' donates electrons. The model assumes a clean surface. Oxide films may slow deposition.',
      },
      confidence: .65,
    };
  })
);
