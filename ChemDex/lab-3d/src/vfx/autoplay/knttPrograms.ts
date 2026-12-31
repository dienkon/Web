import type { ReactionProgram } from '../../shared/programSchema';

// Dry samples for the automatic apparatus. Thermal thresholds and time
// compression are qualitative. No aqueous carrier or dissolved gas is added.
export const schoolPrograms: ReactionProgram[] = [
  {
    id: 'kmno4_thermal',
    schema: 'chemdex.program/1',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2KMnO4(s) → K2MnO4(s) + MnO2(s) + O2(g)',
      species: [
        { formula: 'KMnO4', phase: 's', role: 'reactant', coeff: 2, colorHex: '#392448' },
        { formula: 'K2MnO4', phase: 's', role: 'product', coeff: 1, colorHex: '#23583b' },
        { formula: 'MnO2', phase: 's', role: 'product', coeff: 1, colorHex: '#342f32' },
        { formula: 'O2', phase: 'g', role: 'product', coeff: 1 },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'heat_activated', halfTime_s: 2 },
      conditions: { activation: 'warming', minTemp_c: 220 },
      hazards: ['GHS03_oxidizer'],
    },
    visual: {
      duration_s: 9,
      timeline: [
        {
          id: 'crystals',
          atom: 'solidErosion',
          anchor: 'bottom',
          window: [0, 1],
          intensity: 0.7,
          params: { initialShape: 'crystal', erosionRate: 0.1 },
        },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0,
        turbidity: 0,
        gasesOffgassed: [{ species: 'O2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Tinh thể tím sẫm biến đổi thành hỗn hợp rắn sẫm màu. O₂ thoát ra không màu.',
      observation_en: 'Dark violet crystals leave a dark solid mixture and release colourless oxygen.',
      why_vi: 'Mô hình nhiệt phân tạo manganate và manganese dioxide. Theo dõi lượng O₂ trên bảng khí.',
      why_en: 'The model produces manganate, manganese dioxide and oxygen.',
    },
    confidence: 0.85,
  },
  {
    id: 'fe_s_combination',
    schema: 'chemdex.program/1',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(s) + S(s) → FeS(s)',
      species: [
        { formula: 'Fe', phase: 's', role: 'reactant', coeff: 1, colorHex: '#77787c' },
        { formula: 'S', phase: 's', role: 'reactant', coeff: 1, colorHex: '#f6d648' },
        { formula: 'FeS', phase: 's', role: 'product', coeff: 1, colorHex: '#25252b' },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'heat_activated', halfTime_s: 1.6 },
      conditions: { activation: 'ignition' },
    },
    visual: {
      duration_s: 8,
      timeline: [
        {
          id: 'glow',
          atom: 'incandescentGlow',
          anchor: 'bottom',
          window: [0, 1],
          intensity: 1,
          params: { glowColor: '#ff571a', glowIntensity: 2 },
        },
      ],
      after: { liquidColor: '#ffffff', liquidOpacity: 0, turbidity: 0, gasesOffgassed: [] },
    },
    explain: {
      observation_vi: 'Hỗn hợp nóng sáng rồi để lại chất rắn đen.',
      observation_en: 'The mixture glows and leaves a black solid.',
      why_vi: 'Sau khi được khởi phát, phản ứng toả nhiệt tạo iron(II) sulfide.',
      why_en: 'The exothermic reaction forms iron(II) sulfide after initiation.',
    },
    confidence: 0.85,
  },
  {
    id: 's_oxygen',
    schema: 'chemdex.program/1',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'S(s) + O2(g) → SO2(g)',
      species: [
        { formula: 'S', phase: 's', role: 'reactant', coeff: 1, colorHex: '#f6d648' },
        { formula: 'O2', phase: 'g', role: 'reactant', coeff: 1 },
        { formula: 'SO2', phase: 'g', role: 'product', coeff: 1 },
      ],
      deltaH_kJ_per_mol: null,
      kinetics: { model: 'heat_activated', halfTime_s: 1.5 },
      conditions: { activation: 'ignition' },
      warning_vi: 'SO₂ độc. Chỉ quan sát mô phỏng.',
    },
    visual: {
      duration_s: 8,
      timeline: [
        {
          id: 'blue',
          atom: 'flameCone',
          anchor: 'surface',
          window: [0, 1],
          intensity: 1,
          params: { flameColor: '#295fff', tipColor: '#729cff', height_cm: 4 },
        },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0,
        turbidity: 0,
        gasesOffgassed: [{ species: 'SO2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Sulfur cháy với ngọn lửa xanh lam. Khí SO₂ không màu.',
      observation_en: 'Sulfur burns with a blue flame and forms colourless sulfur dioxide.',
      why_vi: 'Sulfur bị oxi hoá từ số oxi hoá 0 lên +4.',
      why_en: 'Sulfur is oxidised from 0 to +4.',
    },
    confidence: 0.85,
  },
];
