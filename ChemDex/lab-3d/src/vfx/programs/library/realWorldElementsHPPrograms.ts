/**
 * realWorldElementsHPPrograms.ts — Real-World Experimental Programs for Elements H -> P
 *
 * Illustrative scenarios. See docs/research/observations-h-p.vi.md for evidence and limits.
 */

import { ReactionProgram } from '../../../shared/programSchema';

export const REAL_WORLD_ELEMENTS_HP_PROGRAMS: ReactionProgram[] = [
  // 1. H: 2H2 + O2 -> 2H2O (Pop Test / H2 soap-bubble ignition)
  {
    schema: 'chemdex.program/1',
    id: 'h2_o2_pop_test',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2H2(g) + O2(g) -> 2H2O(g)',
      species: [
        { formula: 'H2', role: 'reactant', coeff: 2, phase: 'g', hazards: ['GHS02_flammable'] },
        { formula: 'O2', role: 'reactant', coeff: 1, phase: 'g' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -483.6,
      conditions: {
        activation: 'ignition',
        activationNote_vi: 'Cần tia lửa hoặc que đóm/bật lửa mồi cháy hỗn hợp khí H₂ và O₂ (thử độ tinh khiết H₂ hoặc đốt bọt xà phòng H₂).',
      },
      kinetics: { model: 'heat_activated', halfTime_s: 0.25 },
      hazards: ['GHS01_explosive', 'GHS02_flammable'],
    },
    visual: {
      duration_s: 3.4,
      timeline: [
        { id: 'h2_flash', atom: 'hydrogenFlameFaint', anchor: 'rim', window: [0.02, 0.09], intensity: 1.1, params: { flameColor: '#b6dfff', glowColor: '#60a5fa' } },
        { id: 'mist', atom: 'condensationFogOnWalls', anchor: 'wall', window: [0.22, 0.95], intensity: 0.85, params: { condensationRate: 0.9 } },
        { id: 'shake', atom: 'cameraShake', anchor: 'outside', window: [0.02, 0.25], intensity: 0.45, params: { intensity: 0.42, decay_s: 0.25 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.08,
        turbidity: 0.0,
        gasesOffgassed: [{ species: 'H2O', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Có thể thấy ánh chớp ngắn và nghe tiếng pốc. Trên kính nguội có thể đọng giọt nước, không có muội đen.',
      observation_en: 'A brief flash and pop may be accompanied by condensation on cool glass, without soot.',
      why_vi: 'Phản ứng tỏa nhiệt lớn (-483.6 kJ/mol) tạo hơi nước tinh khiết ngưng tụ ngay trên thành bình nguội.',
      why_en: 'Strongly exothermic combustion (-483.6 kJ/mol) produces clean water vapor condensing on cooler glass.',
    },
    confidence: 1.0,
  },

  // 2. Li: 4Li + O2 -> 2Li2O (Carmine-red 670.8 nm flame)
  {
    schema: 'chemdex.program/1',
    id: 'li_o2_crimson_burn',
    provenance: 'handcrafted',
    chemistry: {
      equation: '4Li(s) + O2(g) -> 2Li2O(s)',
      species: [
        { formula: 'Li', role: 'reactant', coeff: 4, phase: 's', hazards: ['GHS02_flammable'] },
        { formula: 'O2', role: 'reactant', coeff: 1, phase: 'g' },
        { formula: 'Li2O', role: 'product', coeff: 2, phase: 's', colorHex: '#f8fafc' },
      ],
      deltaH_kJ_per_mol: -1195.8,
      conditions: { activation: 'ignition', activationNote_vi: 'Cần đốt mồi kim loại liti trong oxi/không khí.' },
      kinetics: { model: 'heat_activated', halfTime_s: 1.1 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive'],
    },
    visual: {
      duration_s: 6.2,
      timeline: [
        { id: 'flame', atom: 'flameCone', anchor: 'surface', window: [0.05, 0.78], intensity: 1.75, params: { flameColor: '#dc2626', tipColor: '#fca5a5', height_cm: 6.5, turbulent: true } },
        { id: 'glow', atom: 'incandescentGlow', anchor: 'flame', window: [0.05, 0.78], intensity: 1.8, params: { glowIntensity: 4.2, glowColor: '#ef4444' } },
        { id: 'smoke', atom: 'smokeBillow', anchor: 'rim', window: [0.18, 0.96], intensity: 1.3, params: { smokeColor: '#f8fafc', density: 1.1 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [{ formula: 'Li2O', mass_g: 'fromLedger', morphologyChange: 'white_oxide_ash' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Kim loại Liti cháy rực với ngọn lửa màu đỏ son chói lọi (vạch phổ 670.8 nm) và khói trắng mịn của Li₂O.',
      observation_en: 'Metallic lithium burns brilliantly with a vivid carmine-crimson flame (670.8 nm) and fine white Li2O smoke.',
      why_vi: 'Nguyên tử Li bị kích thích nhiệt phát xạ mạnh vạch cộng hưởng đỏ son ở 670.8 nm khi tạo oxit Li₂O.',
      why_en: 'Thermally excited Li atoms emit intensely at the 670.8 nm crimson resonance doublet while forming Li2O.',
    },
    confidence: 1.0,
  },

  // 3. Be: Be + 2HCl -> BeCl2 + H2 (Passivated BeO induction delay then fine H2 bubbles)
  {
    schema: 'chemdex.program/1',
    id: 'be_hcl_passivated',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Be(s) + 2HCl(aq) -> BeCl2(aq) + H2(g)',
      ionic: 'Be(s) + 2H+(aq) -> Be2+(aq) + H2(g)',
      species: [
        { formula: 'Be', role: 'reactant', coeff: 1, phase: 's', hazards: ['GHS06_toxic'] },
        { formula: 'HCl', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'BeCl2', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -380.0,
      conditions: { activation: 'contact', activationNote_vi: 'Dung dịch HCl loãng; độ trễ phụ thuộc trạng thái màng oxit BeO.' },
      kinetics: { model: 'induction_then_fast', halfTime_s: 3.6, induction_s: 1.8 },
      hazards: ['GHS02_flammable', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.22, 0.94], intensity: 0.95, params: { bubbleRate: 30, meanRadius_mm: 0.85, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.22, 0.95], intensity: 0.75, params: { initialShape: 'chip', erosionRate: 0.14 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.02,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Ban đầu mảnh beri có thể ít biến đổi do lớp màng oxit BeO rất bền; sau khi axit hòa tan màng, bọt khí H₂ mịn bắt đầu sủi đều quanh bề mặt kim loại.',
      observation_en: 'After a possible delay breaching its protective BeO skin, the steel-grey beryllium chip evolves steady streams of fine H2 bubbles.',
      why_vi: 'Màng oxit BeO mỏng bảo vệ bề mặt kim loại giống Al₂O₃; khi bị HCl hòa tan, Be khử H⁺ sinh H₂ (lưu ý muối Beri rất độc).',
      why_en: 'A passivating BeO film delays initial attack before HCl dissolves the surface and liberates H2.',
    },
    confidence: 1.0,
  },

  // 4. Be: Be + 2NaOH + 2H2O -> Na2Be(OH)4 + H2 (Amphoteric Beryllium in alkali)
  {
    schema: 'chemdex.program/1',
    id: 'be_naoh_amphoteric',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Be(s) + 2NaOH(aq) + 2H2O(l) -> Na2Be(OH)4(aq) + H2(g)',
      ionic: 'Be(s) + 2OH-(aq) + 2H2O(l) -> Be(OH)4(2-)(aq) + H2(g)',
      species: [
        { formula: 'Be', role: 'reactant', coeff: 1, phase: 's', hazards: ['GHS06_toxic'] },
        { formula: 'NaOH', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'Na2Be(OH)4', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -340.0,
      conditions: { activation: 'contact', activationNote_vi: 'Tính lưỡng tính đặc trưng giống Nhôm (quan hệ đường chéo Be–Al).' },
      kinetics: { model: 'induction_then_fast', halfTime_s: 4.0, induction_s: 1.5 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.18, 0.94], intensity: 0.85, params: { bubbleRate: 26, meanRadius_mm: 0.9, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.18, 0.94], intensity: 0.7, params: { initialShape: 'chip', erosionRate: 0.12 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.03,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Khác với Mg và Ca, mảnh Beri tan được trong dung dịch kiềm mạnh NaOH kèm bọt khí H₂ nhỏ nổi đều (tính lưỡng tính đường chéo giống Al).',
      observation_en: 'Unlike Mg or Ca, beryllium dissolves in strong aqueous NaOH releasing fine H2 bubbles (diagonal amphoteric analogy with Al).',
      why_vi: 'Beri có bán kính ion rất nhỏ và mật độ điện tích lớn nên tạo phức hiđroxo tan [Be(OH)₄]²⁻ trong kiềm.',
      why_en: 'High charge density stabilizes the soluble tetrahydroxoberyllate(II) complex [Be(OH)4]2-.',
    },
    confidence: 1.0,
  },

  // 5. Be: BeCl2 + 2NaOH -> Be(OH)2(s) + 2NaCl (Gelatinous amphoteric precipitate)
  {
    schema: 'chemdex.program/1',
    id: 'becl2_naoh_gel',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'BeCl2(aq) + 2NaOH(aq) -> Be(OH)2(s) + 2NaCl(aq)',
      ionic: 'Be2+(aq) + 2OH-(aq) -> Be(OH)2(s)',
      species: [
        { formula: 'BeCl2', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'NaOH', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'Be(OH)2', role: 'product', coeff: 1, phase: 's', colorHex: '#f1f5f9' },
        { formula: 'NaCl', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -42.0,
      conditions: { activation: 'contact' },
      kinetics: { model: 'instant', halfTime_s: 0.6 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 4.5,
      timeline: [
        { id: 'precip', atom: 'precipitateNucleation', anchor: 'bulk', window: [0.05, 0.88], intensity: 1.05, params: { morphology: 'gel_like', color: '#f1f5f9', nucleationRate: 36 } },
        { id: 'front', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0.02, 0.44], intensity: 0.46, params: { color: '#f1f5f9', speed: 0.58 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.86,
        turbidity: 0.55,
        precipitate: { substance: 'Be(OH)2', morphology: 'gel', color: '#f1f5f9', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Xuất hiện kết tủa keo trắng bán trong suốt Be(OH)₂ dạng đám mây mềm giống Al(OH)₃ (tan lại nếu nhỏ dư NaOH).',
      observation_en: 'Forms a translucent white gelatinous Be(OH)2 precipitate resembling Al(OH)3 (redissolves in excess NaOH).',
      why_vi: 'Be(OH)₂ ít tan trong nước trung tính nhưng có tính lưỡng tính rõ rệt.',
      why_en: 'Beryllium hydroxide precipitates as an amphoteric translucent gel.',
    },
    confidence: 1.0,
  },

  // 6. B: H3BO3 + 3CH3OH -> B(OCH3)3 + 3H2O (Vivid emerald-green 546 nm flame!)
  {
    schema: 'chemdex.program/1',
    id: 'boron_methanol_green_flame',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'H3BO3(s) + 3CH3OH(l) -> B(OCH3)3(l) + 3H2O(l)',
      species: [
        { formula: 'H3BO3', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'CH3OH', role: 'reactant', coeff: 3, phase: 'l', hazards: ['GHS02_flammable', 'GHS06_toxic'] },
        { formula: 'B(OCH3)3', role: 'product', coeff: 1, phase: 'l', colorHex: '#dcfce7' },
        { formula: 'H2O', role: 'product', coeff: 3, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -18.5,
      conditions: { activation: 'warming', minTemp_c: 55, activationNote_vi: 'Đun ấm hoặc châm lửa hỗn hợp H₃BO₃ + CH₃OH tạo hơi trimetyl borat cháy màu xanh lục ngọc bích rực rỡ.' },
      kinetics: { model: 'heat_activated', halfTime_s: 1.4 },
      hazards: ['GHS02_flammable', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 8.0,
      timeline: [
        { id: 'green_flame', atom: 'flameCone', anchor: 'surface', window: [0.06, 0.92], intensity: 1.8, params: { flameColor: '#22c55e', tipColor: '#86efac', height_cm: 7.2, turbulent: true } },
        { id: 'green_glow', atom: 'flameColorByElement', anchor: 'flame', window: [0.06, 0.92], intensity: 1.65, params: { glowColor: '#22c55e', element: 'B' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.05, 0.75], intensity: 0.7, params: { initialShape: 'powder', erosionRate: 0.16 } },
      ],
      after: {
        liquidColor: '#ecfdf5',
        liquidOpacity: 0.18,
        turbidity: 0.04,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Toàn bộ mặt thoáng bùng lên ngọn lửa xanh lục ngọc lục bảo (546 nm) trong vắt, uốn lượn mềm mại và không hề có khói muội đen — dấu hiệu nhận biết kinh điển của nguyên tố Bo!',
      observation_en: 'Volatile trimethyl borate burns across the liquid surface with a mesmerizing, soot-free emerald-green flame (546 nm).',
      why_vi: 'Hơi trimetyl borat B(OCH₃)₃ cháy sinh gốc kích thích BO₂* phát xạ mạnh trong vùng lục 518–548 nm.',
      why_en: 'Combustion of volatile trimethyl borate excites BO2* molecular emission bands centered near 546 nm.',
    },
    confidence: 1.0,
  },

  // 7. C: Carbon Snake (C12H22O11 -> 12C + 11H2O, conc. H2SO4 catalyst)
  {
    schema: 'chemdex.program/1',
    id: 'carbon_snake_sucrose',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'C12H22O11(s) -> 12C(s) + 11H2O(g)',
      species: [
        { formula: 'C12H22O11', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'H2SO4 (conc)', role: 'catalyst', coeff: 1, phase: 'l' },
        { formula: 'C', role: 'product', coeff: 12, phase: 's', colorHex: '#111827' },
        { formula: 'H2O', role: 'product', coeff: 11, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -420.0,
      conditions: { activation: 'catalyst', catalyst: 'H2SO4 (conc)', activationNote_vi: 'H₂SO₄ đặc hút nước mãnh liệt từ đường saccarozơ (thực hiện trong tủ hút).' },
      kinetics: { model: 'induction_then_fast', halfTime_s: 3.5, induction_s: 2.4 },
      hazards: ['GHS05_corrosive'],
    },
    visual: {
      duration_s: 11.0,
      timeline: [
        { id: 'darkening', atom: 'beerLambertFade', anchor: 'bulk', window: [0.05, 0.45], intensity: 1.2, params: { startColor: '#fef3c7', endColor: '#18181b' } },
        { id: 'foam', atom: 'foamHead', anchor: 'surface', window: [0.28, 0.96], intensity: 2.0, params: { foamColor: '#18181b', foamHeight_mm: 90 } },
        { id: 'steam', atom: 'thermalSteam', anchor: 'rim', window: [0.25, 0.95], intensity: 1.5, params: { steamDensity: 1.35 } },
        { id: 'carbon', atom: 'precipitateNucleation', anchor: 'bulk', window: [0.28, 0.95], intensity: 1.5, params: { morphology: 'flocculent', color: '#111827', nucleationRate: 48 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.98,
        turbidity: 0.96,
        precipitate: { substance: 'C', morphology: 'amorphous_black', color: '#111827', mass_g: 'fromLedger' },
        gasesOffgassed: [{ species: 'H2O', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Đường trắng hóa vàng rơm → hổ phách → đen kịt sau ~2–3 giây cảm ứng, rồi sôi bốc hơi nước nóng nghi ngút và đùn vọt lên cột than đen xốp ("Rắn Carbon") cao quá miệng cốc!',
      observation_en: 'White sugar turns golden-amber then jet black after a brief induction delay, steaming furiously as a towering porous black Carbon Snake extrudes upward.',
      why_vi: 'H₂SO₄ đặc rút nước cực mạnh, tỏa nhiệt lớn làm hơi nước và khí CO₂/SO₂ phụ thổi phồng khối cacbon thành cột xốp cứng.',
      why_en: 'Concentrated H2SO4 dehydrates sucrose exothermically while escaping steam inflates the carbon into a rigid porous tower.',
    },
    confidence: 1.0,
  },

  // 8. C: C + O2 -> CO2 (Red-hot charcoal glowing ember & branching sparks)
  {
    schema: 'chemdex.program/1',
    id: 'c_o2_ember_burn',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'C(s) + O2(g) -> CO2(g)',
      species: [
        { formula: 'C', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'O2', role: 'reactant', coeff: 1, phase: 'g' },
        { formula: 'CO2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -393.5,
      conditions: { activation: 'ignition', activationNote_vi: 'Đốt nóng đỏ mẩu than rồi đưa vào khí O₂ tinh khiết.' },
      kinetics: { model: 'heat_activated', halfTime_s: 2.2 },
      hazards: ['GHS02_flammable'],
    },
    visual: {
      duration_s: 7.0,
      timeline: [
        { id: 'ember', atom: 'emberGlowingSolid', anchor: 'bottom', window: [0.04, 0.92], intensity: 1.8, params: { glowColor: '#fb923c', temp_c: 1350 } },
        { id: 'cast', atom: 'flareLightCast', anchor: 'bottom', window: [0.1, 0.9], intensity: 0.32, params: { colorHex: '#fb923c', intensity: 0.5 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        gasesOffgassed: [{ species: 'CO2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Mẩu than đỏ rực ở bề mặt và tiêu hao dần. Khí CO₂ không màu.',
      observation_en: 'The carbon glows orange-red at its surface and is consumed, producing colourless carbon dioxide.',
      why_vi: 'Nồng độ O₂ cao tăng mạnh tốc độ oxi hóa bề mặt cacbon, tỏa -393.5 kJ/mol.',
      why_en: 'Pure oxygen sharply accelerates heterogeneous carbon oxidation, releasing -393.5 kJ/mol.',
    },
    confidence: 1.0,
  },

  // 9. N: Luminol + H2O2 (Cold Neon-Blue Chemiluminescence!)
  {
    schema: 'chemdex.program/1',
    id: 'luminol_chemiluminescence',
    provenance: 'handcrafted',
    chemistry: {
      representation: 'emission',
      equation: 'C8H7N3O2(aq) + 2H2O2(aq) + 2OH-(aq) -> C8H5NO4(2-)(aq) + N2(g) + 4H2O(l) + hν (425 nm)',
      // Emission view only. No yield or gas inventory can be inferred from brightness.
      species: [
        { formula: 'Luminol', role: 'spectator', coeff: 1, phase: 'aq' },
        { formula: 'H2O2', role: 'spectator', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: null,
      conditions: { activation: 'contact', activationNote_vi: 'Môi trường kiềm nhẹ + vết xúc tác ion Fe/Cu; phát quang lạnh không tỏa nhiệt mạnh.' },
      kinetics: { model: 'first_order', halfTime_s: 3.8 },
      hazards: ['GHS07_harmful'],
    },
    visual: {
      duration_s: 9.5,
      timeline: [
        { id: 'glow', atom: 'luminolAndGlowstick', anchor: 'bulk', window: [0.02, 0.96], intensity: 2.0, params: { glowColor: '#38bdf8' } },
        { id: 'swirl', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0.02, 0.7], intensity: 1.1, params: { speed: 2.2, color: '#0ea5e9' } },
      ],
      after: {
        liquidColor: '#0284c7',
        liquidOpacity: 0.78,
        turbidity: 0.04,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch lập tức bừng phát ánh sáng xanh lam neon lạnh rực rỡ (425 nm) lan tỏa theo xoáy trộn và dịu dần theo thời gian, mô phỏng riêng phần phát sáng.',
      observation_en: 'The solution bursts into an ethereal cold neon-blue glow (425 nm) swirling through the liquid and fading as the reaction proceeds.',
      why_vi: 'Trạng thái kích thích của ion 3-aminophtalat giải phóng năng lượng trực tiếp dưới dạng photon xanh lam 425 nm thay vì nhiệt.',
      why_en: 'Excited 3-aminophthalate relaxes directly by emitting 425 nm blue photons (cold chemiluminescence).',
    },
    confidence: 1.0,
  },

  // 10. O: Elephant Toothpaste (2H2O2 -> 2H2O + O2, KI + SDS)
  {
    schema: 'chemdex.program/1',
    id: 'elephant_toothpaste_3d',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2H2O2(aq) -> 2H2O(l) + O2(g)',
      species: [
        { formula: 'H2O2', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'KI', role: 'catalyst', coeff: 1, phase: 'aq' },
        { formula: 'SDS', role: 'spectator', coeff: 1, phase: 'aq' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
        { formula: 'O2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -196.2,
      conditions: { activation: 'catalyst', catalyst: 'KI', activationNote_vi: 'Ion I⁻ xúc tác phân hủy H₂O₂ cực nhanh; chất hoạt động bề mặt SDS giữ khí O₂ thành cột bọt lớn nóng ấm.' },
      kinetics: { model: 'autocatalytic', halfTime_s: 0.9 },
      hazards: ['GHS03_oxidizer', 'GHS07_harmful'],
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'foam', atom: 'foamHead', anchor: 'surface', window: [0.04, 0.95], intensity: 2.2, params: { foamColor: '#fef3c7', foamHeight_mm: 100 } },
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bulk', window: [0.02, 0.88], intensity: 1.8, params: { bubbleRate: 85, meanRadius_mm: 1.8, gasSpecies: 'O2' } },
        { id: 'steam', atom: 'thermalSteam', anchor: 'rim', window: [0.12, 0.95], intensity: 1.4, params: { steamDensity: 1.2 } },
      ],
      after: {
        liquidColor: '#fef9c3',
        liquidOpacity: 0.82,
        turbidity: 0.45,
        gasesOffgassed: [{ species: 'O2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Cột bọt dày mịn màu kem-vàng nhạt (vết I₂) phun trào mạnh vượt khỏi miệng bình kèm làn hơi nước ấm bốc nghi ngút!',
      observation_en: 'A thick warm column of creamy foam erupts vigorously over the vessel rim wrapped in rising steam.',
      why_vi: 'Xúc tác I⁻ phân hủy H₂O₂ tỏa -196.2 kJ/mol, khí O₂ thoát ồ ạt bị bẫy trong màng xà phòng SDS.',
      why_en: 'Iodide catalyzes rapid exothermic H2O2 decomposition while SDS traps evolved O2 into dense warm foam.',
    },
    confidence: 1.0,
  },

  // 11. F: 2F2 + 2H2O -> 4HF + O2 (Hypergolic Fluorine igniting water!)
  {
    schema: 'chemdex.program/1',
    id: 'f2_water_hypergolic',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2F2(g) + 2H2O(l) -> 4HF(aq) + O2(g)',
      species: [
        { formula: 'F2', role: 'reactant', coeff: 2, phase: 'g', hazards: ['GHS03_oxidizer', 'GHS06_toxic'] },
        { formula: 'H2O', role: 'reactant', coeff: 2, phase: 'l' },
        { formula: 'HF', role: 'product', coeff: 4, phase: 'aq', hazards: ['GHS05_corrosive', 'GHS06_toxic'] },
        { formula: 'O2', role: 'product', coeff: 1, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -707.0,
      conditions: { activation: 'contact', activationNote_vi: 'Khí F₂ oxi hóa nước mãnh liệt ngay ở nhiệt độ phòng — phản ứng cực kỳ nguy hiểm chỉ mô phỏng an toàn.' },
      kinetics: { model: 'instant', halfTime_s: 0.45 },
      hazards: ['GHS03_oxidizer', 'GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 5.5,
      timeline: [
        { id: 'flash', atom: 'flameCone', anchor: 'surface', window: [0.02, 0.55], intensity: 1.85, params: { flameColor: '#fb923c', tipColor: '#fef9c3', height_cm: 5.5, turbulent: true } },
        { id: 'sparks', atom: 'pyrotechnicSparks', anchor: 'surface', window: [0.02, 0.52], intensity: 1.5, params: { sparkCount: 40, sparkColor: '#fed7aa', speed: 4.0 } },
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'surface', window: [0.02, 0.85], intensity: 1.6, params: { bubbleRate: 70, meanRadius_mm: 1.4, gasSpecies: 'O2' } },
        { id: 'hf_mist', atom: 'headspaceFog', anchor: 'wall', window: [0.08, 0.96], intensity: 1.45, params: { colorHex: '#f8fafc' } },
      ],
      after: {
        liquidColor: '#f1f5f9',
        liquidOpacity: 0.85,
        turbidity: 0.25,
        gasesOffgassed: [{ species: 'O2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Ngay khi dòng khí Flo (F₂) chạm mặt nước, tia lửa cam-trắng lóe bùng lên ("nước bốc cháy"), sủi bọt khí O₂ dữ dội và tỏa làn sương trắng HF cay nồng ăn mòn mờ thành thủy tinh!',
      observation_en: 'Fluorine gas hypergolically ignites water on contact with orange-white flashes, vigorous O2 evolution, and corrosive white HF mist.',
      why_vi: 'Flo có độ âm điện lớn nhất (3.98), mạnh hơn cả O₂ nên cướp electron trực tiếp từ nguyên tử O trong H₂O.',
      why_en: 'With the highest electronegativity of all elements, F2 violently oxidizes oxygen in water to O2.',
    },
    confidence: 1.0,
  },

  // 12. F + Si: SiO2 + 4HF -> SiF4 + 2H2O (Hydrofluoric Acid Glass Etching!)
  {
    schema: 'chemdex.program/1',
    id: 'hf_glass_etching',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'SiO2(s) + 4HF(aq) -> SiF4(g) + 2H2O(l)',
      species: [
        { formula: 'SiO2', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'HF', role: 'reactant', coeff: 4, phase: 'aq', hazards: ['GHS05_corrosive', 'GHS06_toxic'] },
        { formula: 'SiF4', role: 'product', coeff: 1, phase: 'g' },
        { formula: 'H2O', role: 'product', coeff: 2, phase: 'l' },
      ],
      deltaH_kJ_per_mol: -102.0,
      conditions: { activation: 'contact', activationNote_vi: 'Phản ứng đặc trưng dùng khắc mờ thủy tinh; thực tế phải chứa HF trong bình nhựa PTFE/PE.' },
      kinetics: { model: 'surface_limited', halfTime_s: 3.0 },
      hazards: ['GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'frost', atom: 'headspaceFog', anchor: 'wall', window: [0.1, 0.96], intensity: 1.35, params: { colorHex: '#e2e8f0' } },
        { id: 'etch', atom: 'residueStain', anchor: 'wall', window: [0.12, 0.96], intensity: 1.1, params: { stainColor: '#e2e8f0', opacity: 0.65 } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.08, 0.92], intensity: 0.85, params: { initialShape: 'powder', erosionRate: 0.16 } },
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.1, 0.88], intensity: 0.7, params: { bubbleRate: 22, meanRadius_mm: 0.9, gasSpecies: 'SiF4' } },
      ],
      after: {
        liquidColor: '#e2e8f0',
        liquidOpacity: 0.78,
        turbidity: 0.35,
        gasesOffgassed: [{ species: 'SiF4', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Bột cát thạch anh SiO₂ tan dần, thành bình thủy tinh chuyển mờ nhám đục vĩnh viễn kèm sương trắng khí SiF₄ bốc lên.',
      observation_en: 'Silica dissolves while the glass wall turns permanently frosted matte-white with fine wisps of fuming SiF4.',
      why_vi: 'Liên kết Si–F cực bền giúp axit yếu HF phá vỡ mạng tinh thể SiO₂ mà ngay cả HCl/H₂SO₄ đặc cũng không làm được.',
      why_en: 'Exceptionally strong Si–F bonds allow weak acid HF to cleave the SiO2 network and etch borosilicate glass.',
    },
    confidence: 1.0,
  },

  // 13. F: Fe(SCN)3 + 6NaF -> Na3[FeF6] + 3NaSCN (Instant Blood-Red Bleaching)
  {
    schema: 'chemdex.program/1',
    id: 'fescn3_naf_bleach',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe(SCN)3(aq) + 6NaF(aq) -> Na3[FeF6](aq) + 3NaSCN(aq)',
      ionic: 'Fe(SCN)3(aq) + 6F-(aq) -> FeF6(3-)(aq) + 3SCN-(aq)',
      species: [
        { formula: 'Fe(SCN)3', role: 'reactant', coeff: 1, phase: 'aq', colorHex: '#991b1b' },
        { formula: 'NaF', role: 'reactant', coeff: 6, phase: 'aq' },
        { formula: 'Na3[FeF6]', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'NaSCN', role: 'product', coeff: 3, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -48.0,
      conditions: { activation: 'contact' },
      kinetics: { model: 'instant', halfTime_s: 0.4 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 3.5,
      timeline: [
        { id: 'fade', atom: 'beerLambertFade', anchor: 'bulk', window: [0.02, 0.72], intensity: 1.3, params: { startColor: '#991b1b', endColor: '#f8fafc' } },
        { id: 'front', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0.02, 0.44], intensity: 0.46, params: { color: '#f8fafc', speed: 0.58 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.0,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch phức sắt(III) thioxianat màu đỏ máu đậm lập tức mất màu hoàn toàn, trở lại trong suốt như nước khi nhỏ NaF!',
      observation_en: 'Deep blood-red Fe(SCN)3 solution bleaches instantaneously water-clear upon adding NaF.',
      why_vi: 'Ion F⁻ tạo phức bát diện không màu [FeF₆]³⁻ bền hơn nhiều so với phức đỏ [Fe(SCN)]²⁺.',
      why_en: 'Fluoride forms the much more stable colorless hexafluoroferrate(III) complex [FeF6]3-.',
    },
    confidence: 1.0,
  },

  // 14. Na: 2Na + Cl2 -> 2NaCl (Blinding Golden-Yellow 589 nm Synthesis!)
  {
    schema: 'chemdex.program/1',
    id: 'na_cl2_synthesis',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Na(s) + Cl2(g) -> 2NaCl(s)',
      species: [
        { formula: 'Na', role: 'reactant', coeff: 2, phase: 's', hazards: ['GHS02_flammable'] },
        { formula: 'Cl2', role: 'reactant', coeff: 1, phase: 'g', hazards: ['GHS06_toxic'] },
        { formula: 'NaCl', role: 'product', coeff: 2, phase: 's', colorHex: '#ffffff' },
      ],
      deltaH_kJ_per_mol: -822.4,
      conditions: { activation: 'warming', minTemp_c: 95, activationNote_vi: 'Đun nóng chảy mẩu Na rồi đưa vào bình khí Cl₂ màu vàng lục.' },
      kinetics: { model: 'heat_activated', halfTime_s: 0.85 },
      hazards: ['GHS02_flammable', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 6.5,
      timeline: [
        { id: 'flame', atom: 'flameCone', anchor: 'surface', window: [0.04, 0.78], intensity: 2.0, params: { flameColor: '#f59e0b', tipColor: '#fef08a', height_cm: 7.5, turbulent: true } },
        { id: 'glow', atom: 'incandescentGlow', anchor: 'flame', window: [0.04, 0.78], intensity: 2.1, params: { glowIntensity: 5.2, glowColor: '#fbbf24' } },
        { id: 'sparks', atom: 'pyrotechnicSparks', anchor: 'flame', window: [0.06, 0.72], intensity: 1.5, params: { sparkCount: 52, sparkColor: '#fde047', speed: 4.2 } },
        { id: 'smoke', atom: 'smokeBillow', anchor: 'rim', window: [0.16, 0.96], intensity: 1.75, params: { smokeColor: '#ffffff', density: 1.55 } },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [{ formula: 'NaCl', mass_g: 'fromLedger', morphologyChange: 'white_salt_dust' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Mẩu Natri nóng chảy bùng cháy dữ dội với ánh sáng vàng cam 589 nm chói lọi, màu vàng lục của khí Cl₂ biến mất nhường chỗ cho đám khói trắng dày đặc của tinh thể muối ăn NaCl!',
      observation_en: 'Molten sodium erupts into a blinding golden-yellow 589 nm flame inside chlorine gas, filling the vessel with billowing white NaCl smoke.',
      why_vi: 'Phản ứng tổng hợp ion cực mạnh (-822.4 kJ/mol) tạo mạng tinh thể NaCl bền vững và kích thích vạch D natri 589 nm.',
      why_en: 'Violently exothermic ionic synthesis (-822.4 kJ/mol) excites the bright sodium D-line at 589 nm.',
    },
    confidence: 1.0,
  },

  // 15. Mg + C: 2Mg + CO2 -> 2MgO + C (Burning Magnesium inside Dry Ice / CO2!)
  {
    schema: 'chemdex.program/1',
    id: 'mg_co2_dry_ice_burn',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Mg(s) + CO2(g) -> 2MgO(s) + C(s)',
      species: [
        { formula: 'Mg', role: 'reactant', coeff: 2, phase: 's', hazards: ['GHS02_flammable'] },
        { formula: 'CO2', role: 'reactant', coeff: 1, phase: 'g' },
        { formula: 'MgO', role: 'product', coeff: 2, phase: 's', colorHex: '#ffffff' },
        { formula: 'C', role: 'product', coeff: 1, phase: 's', colorHex: '#111827' },
      ],
      deltaH_kJ_per_mol: -809.9,
      conditions: { activation: 'ignition', activationNote_vi: 'Châm cháy dải Mg trước khi đưa vào khí CO₂ / hốc đá khô; chứng minh không được dùng bình CO₂ dập đám cháy Mg!' },
      kinetics: { model: 'heat_activated', halfTime_s: 1.0 },
      hazards: ['GHS02_flammable'],
    },
    visual: {
      duration_s: 7.2,
      timeline: [
        { id: 'mg_burn', atom: 'magnesiumRibbonBurn', anchor: 'bulk', window: [0.04, 0.82], intensity: 2.3, params: { glowColor: '#ffffff' } },
        { id: 'sparks', atom: 'pyrotechnicSparks', anchor: 'bulk', window: [0.06, 0.78], intensity: 1.7, params: { sparkCount: 72, sparkColor: '#ffffff', speed: 4.8 } },
        { id: 'smoke', atom: 'smokeBillow', anchor: 'rim', window: [0.15, 0.96], intensity: 1.65, params: { smokeColor: '#f8fafc', density: 1.45 } },
        { id: 'soot', atom: 'residueStain', anchor: 'wall', window: [0.35, 0.98], intensity: 0.9, params: { stainColor: '#1f2937', opacity: 0.58 } },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [
          { formula: 'MgO', mass_g: 'fromLedger', morphologyChange: 'brittle_white_ash' },
          { formula: 'C', mass_g: 'fromLedger', morphologyChange: 'black_soot' },
        ],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Thay vì tắt lịm, dải Mg đang cháy tiếp tục bùng lóe sáng trắng chói dữ dội ngay bên trong CO₂/đá khô, để lại hỗn hợp tro trắng MgO lốm đốm muội than đen kịt C!',
      observation_en: 'Instead of extinguishing, burning Mg flares violently with strobing white light inside CO2/dry ice, leaving white MgO ash speckled with black carbon soot.',
      why_vi: 'Magie có ái lực với oxi lớn hơn cacbon nên trực tiếp khử CO₂ thành cacbon đơn chất đen.',
      why_en: 'Magnesium has a higher oxygen affinity than carbon, reducing CO2 directly into elemental black carbon.',
    },
    confidence: 1.0,
  },

  // 16. Al: Fe2O3 + 2Al -> Al2O3 + 2Fe (Thermite Reaction ~2500°C!)
  {
    schema: 'chemdex.program/1',
    id: 'al_fe2o3_thermite',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Fe2O3(s) + 2Al(s) -> Al2O3(s) + 2Fe(s)',
      species: [
        { formula: 'Fe2O3', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'Al', role: 'reactant', coeff: 2, phase: 's' },
        { formula: 'Al2O3', role: 'product', coeff: 1, phase: 's', colorHex: '#cbd5e1' },
        { formula: 'Fe', role: 'product', coeff: 2, phase: 's', colorHex: '#475569' },
      ],
      deltaH_kJ_per_mol: -851.5,
      conditions: { activation: 'ignition', activationNote_vi: 'Cần năng lượng hoạt hóa rất cao (dây mồi Mg hoặc đốt nhiệt độ cao) để khởi phát phản ứng nhiệt nhôm.' },
      kinetics: { model: 'heat_activated', halfTime_s: 1.2 },
      hazards: ['GHS02_flammable'],
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'radiance', atom: 'flareLightCast', anchor: 'bottom', window: [0.06, 0.82], intensity: 1.2, params: { colorHex: '#fde047', intensity: 2.4 } },
        { id: 'glow', atom: 'incandescentGlow', anchor: 'bottom', window: [0.06, 0.96], intensity: 2.3, params: { glowIntensity: 6.0, glowColor: '#fb923c' } },
        { id: 'sparks', atom: 'pyrotechnicSparks', anchor: 'rim', window: [0.06, 0.78], intensity: 2.1, params: { sparkCount: 110, sparkColor: '#fef08a', speed: 6.2 } },
        { id: 'smoke', atom: 'smokeBillow', anchor: 'rim', window: [0.15, 0.96], intensity: 1.5, params: { smokeColor: '#e2e8f0', density: 1.3 } },
        { id: 'shake', atom: 'cameraShake', anchor: 'outside', window: [0.08, 0.42], intensity: 0.55, params: { intensity: 0.45, decay_s: 0.6 } },
      ],
      after: {
        liquidColor: '#fb923c',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [
          { formula: 'Fe', mass_g: 'fromLedger', morphologyChange: 'molten_iron_slag' },
          { formula: 'Al2O3', mass_g: 'fromLedger', morphologyChange: 'fused_corundum' },
        ],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Hỗn hợp bột Al + Fe₂O₃ bùng nổ ánh sáng vàng-trắng chói lòa (~2500 °C), phun vòi mưa tia lửa sáng rực và tạo khối sắt nóng chảy trắng-cam nguội dần thành xỉ sắt & Al₂O₃!',
      observation_en: 'Thermite erupts in a blinding 2500 °C white-yellow blaze showering molten golden sparks and leaving a glowing incandescent iron pool cooling into slag.',
      why_vi: 'Nhôm khử Fe₂O₃ tỏa nhiệt khổng lồ (-851.5 kJ/mol), vượt xa điểm nóng chảy 1538 °C của sắt.',
      why_en: 'Exothermic aluminothermic reduction (-851.5 kJ/mol) easily exceeds iron’s 1538 °C melting point.',
    },
    confidence: 1.0,
  },

  // 17. Al: 2Al + 3I2 --(H2O drop)--> 2AlI3 (Water-drop catalyzed violet smoke fire!)
  {
    schema: 'chemdex.program/1',
    id: 'al_i2_water_catalyst',
    provenance: 'handcrafted',
    chemistry: {
      equation: '2Al(s) + 3I2(s) -> 2AlI3(s)',
      species: [
        { formula: 'Al', role: 'reactant', coeff: 2, phase: 's' },
        { formula: 'I2', role: 'reactant', coeff: 3, phase: 's' },
        { formula: 'H2O', role: 'catalyst', coeff: 1, phase: 'l' },
        { formula: 'AlI3', role: 'product', coeff: 2, phase: 's', colorHex: '#e2e8f0' },
      ],
      deltaH_kJ_per_mol: -628.0,
      conditions: { activation: 'catalyst', catalyst: 'H2O', activationNote_vi: 'Hỗn hợp bột Al + I₂ khô hoàn toàn trơ; chỉ cần nhỏ 1–2 giọt nước xúc tác sẽ bùng cháy phun cột khói tím dày đặc!' },
      kinetics: { model: 'induction_then_fast', halfTime_s: 1.1, induction_s: 1.5 },
      hazards: ['GHS02_flammable', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 7.5,
      timeline: [
        { id: 'violet_smoke', atom: 'iodineVioletVapor', anchor: 'rim', window: [0.16, 0.98], intensity: 2.2, params: { vaporColor: '#7e22ce', substance: 'I2' } },
        { id: 'flame', atom: 'flameCone', anchor: 'bottom', window: [0.22, 0.72], intensity: 1.75, params: { flameColor: '#f59e0b', tipColor: '#c084fc', height_cm: 6.5, turbulent: true } },
        { id: 'sparks', atom: 'pyrotechnicSparks', anchor: 'bulk', window: [0.22, 0.68], intensity: 1.45, params: { sparkCount: 55, sparkColor: '#fbbf24', speed: 4.4 } },
      ],
      after: {
        liquidColor: '#581c87',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [{ formula: 'AlI3', mass_g: 'fromLedger', morphologyChange: 'brownish_ash' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Sau 1–2 giây nhỏ giọt nước, hỗn hợp bột Al + I₂ bùng lên cột khói hơi iot màu tím thẫm cuồn cuộn kèm ngọn lửa cam-tím và mưa tia lửa rực rỡ!',
      observation_en: 'Seconds after a single water drop hits dry Al + I2 powder, towering clouds of dense violet iodine vapor erupt around bright orange-purple flames and sparks.',
      why_vi: 'Nước hòa tan một phần I₂ và phá màng oxit trên Al, khởi phát phản ứng tỏa nhiệt mạnh làm thăng hoa lượng lớn I₂ tím.',
      why_en: 'Water acts as a polar medium dissolving surface oxide and initiating highly exothermic AlI3 synthesis that sublimes excess I2 into thick purple smoke.',
    },
    confidence: 1.0,
  },

  // 18. Si: Na2SiO3 + 2HCl -> H2SiO3(s) + 2NaCl (Silica Gel Solidification)
  {
    schema: 'chemdex.program/1',
    id: 'na2sio3_hcl_silica_gel',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Na2SiO3(aq) + 2HCl(aq) -> H2SiO3(s) + 2NaCl(aq)',
      ionic: 'SiO3(2-)(aq) + 2H+(aq) -> H2SiO3(s)',
      species: [
        { formula: 'Na2SiO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'HCl', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'H2SiO3', role: 'product', coeff: 1, phase: 's', colorHex: '#e2e8f0' },
        { formula: 'NaCl', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -46.0,
      conditions: { activation: 'contact' },
      kinetics: { model: 'first_order', halfTime_s: 1.2 },
      hazards: ['GHS05_corrosive'],
    },
    visual: {
      duration_s: 5.2,
      timeline: [
        { id: 'gel', atom: 'precipitateNucleation', anchor: 'bulk', window: [0.05, 0.92], intensity: 1.35, params: { morphology: 'gel_like', color: '#e2e8f0', nucleationRate: 45 } },
        { id: 'front', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0.02, 0.44], intensity: 0.46, params: { color: '#e2e8f0', speed: 0.58 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.92,
        turbidity: 0.72,
        precipitate: { substance: 'H2SiO3', morphology: 'gel', color: '#e2e8f0', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Dung dịch thủy tinh lỏng Na₂SiO₃ đông tụ nhanh thành khối keo trắng bán trong suốt giống thạch (Silica gel H₂SiO₃).',
      observation_en: 'Clear sodium silicate solution rapidly polymerizes into a thick translucent white silica gel (H2SiO3).',
      why_vi: 'Axit mạnh HCl đẩy axit rất yếu H₂SiO₃ ra khỏi muối, các phân tử axit silixic trùng ngưng tạo mạng gel 3D.',
      why_en: 'Acidification liberates weak silicic acid which cross-links rapidly into a translucent 3D silica gel.',
    },
    confidence: 1.0,
  },

  // 19. Si: Chemical Garden (Na2SiO3 + CuSO4 -> CuSiO3 turquoise osmotic towers)
  {
    schema: 'chemdex.program/1',
    id: 'chemical_garden_cuso4',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Na2SiO3(aq) + CuSO4(s) -> CuSiO3(s) + Na2SO4(aq)',
      ionic: 'Cu2+(aq) + SiO3(2-)(aq) -> CuSiO3(s)',
      species: [
        { formula: 'Na2SiO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CuSO4', role: 'reactant', coeff: 1, phase: 's', colorHex: '#0284c7' },
        { formula: 'CuSiO3', role: 'product', coeff: 1, phase: 's', colorHex: '#06b6d4' },
        { formula: 'Na2SO4', role: 'product', coeff: 1, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -28.0,
      conditions: { activation: 'contact' },
      kinetics: { model: 'diffusion_limited', halfTime_s: 3.5 },
      hazards: ['GHS07_harmful'],
    },
    visual: {
      duration_s: 9.0,
      timeline: [
        { id: 'garden', atom: 'precipitateNucleation', anchor: 'bottom', window: [0.06, 0.96], intensity: 1.35, params: { morphology: 'crystalline', color: '#06b6d4', nucleationRate: 34 } },
        { id: 'front', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0.02, 0.44], intensity: 0.46, params: { color: '#06b6d4', speed: 0.58 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.12,
        precipitate: { substance: 'CuSiO3', morphology: 'crystal_needle', color: '#06b6d4', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Vườn hóa học (Chemical Garden): Từ tinh thể CuSO₄ dưới đáy cốc Na₂SiO₃, các nhánh ống silicat màu xanh ngọc bích vươn thẳng lên trên như rạn san hô dưới nước!',
      observation_en: 'Chemical Garden: Turquoise-blue copper silicate stalagmites sprout vertically upward from CuSO4 crystals submerged in water glass.',
      why_vi: 'Màng bán thấm CuSiO₃ bao quanh tinh thể bị áp suất thẩm thấu làm vỡ đỉnh, đẩy dung dịch Cu²⁺ trào lên tạo ống mới nối tiếp.',
      why_en: 'Osmotic pressure bursts the semi-permeable CuSiO3 membrane at the apex, driving vertical tubular crystal growth.',
    },
    confidence: 1.0,
  },

  // 20. Si: Chemical Garden (Na2SiO3 + CoCl2 -> CoSiO3 cobalt-violet towers)
  {
    schema: 'chemdex.program/1',
    id: 'chemical_garden_cocl2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Na2SiO3(aq) + CoCl2(s) -> CoSiO3(s) + 2NaCl(aq)',
      ionic: 'Co2+(aq) + SiO3(2-)(aq) -> CoSiO3(s)',
      species: [
        { formula: 'Na2SiO3', role: 'reactant', coeff: 1, phase: 'aq' },
        { formula: 'CoCl2', role: 'reactant', coeff: 1, phase: 's', colorHex: '#ec4899' },
        { formula: 'CoSiO3', role: 'product', coeff: 1, phase: 's', colorHex: '#4f46e5' },
        { formula: 'NaCl', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -26.0,
      conditions: { activation: 'contact' },
      kinetics: { model: 'diffusion_limited', halfTime_s: 3.2 },
      hazards: ['GHS06_toxic'],
    },
    visual: {
      duration_s: 9.0,
      timeline: [
        { id: 'garden', atom: 'precipitateNucleation', anchor: 'bottom', window: [0.06, 0.96], intensity: 1.35, params: { morphology: 'crystalline', color: '#4f46e5', nucleationRate: 36 } },
        { id: 'front', atom: 'liquidSwirl', anchor: 'pourPoint', window: [0.02, 0.44], intensity: 0.46, params: { color: '#4f46e5', speed: 0.58 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.94,
        turbidity: 0.14,
        precipitate: { substance: 'CoSiO3', morphology: 'crystal_needle', color: '#4f46e5', mass_g: 'fromLedger' },
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Vườn hóa học: Tinh thể CoCl₂ hồng trong thủy tinh lỏng Na₂SiO₃ mọc nhanh các chồi ống màu xanh tím coban đậm vươn cao!',
      observation_en: 'Chemical Garden: Rose-pink CoCl2 crystals sprout dramatic deep cobalt-violet silicate fronds in sodium silicate solution.',
      why_vi: 'Áp suất thẩm thấu liên tục phá vỡ đỉnh màng bán thấm CoSiO₃, tạo các cột tinh thể mọc thẳng đứng.',
      why_en: 'Osmotic bursting of the CoSiO3 membrane grows hollow vertical silicate tubes.',
    },
    confidence: 1.0,
  },

  // 21. Si: Si + 2NaOH + H2O -> Na2SiO3 + 2H2 (Warm alkali dissolution)
  {
    schema: 'chemdex.program/1',
    id: 'si_naoh_h2',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'Si(s) + 2NaOH(aq) + H2O(l) -> Na2SiO3(aq) + 2H2(g)',
      ionic: 'Si(s) + 2OH-(aq) + H2O(l) -> SiO3(2-)(aq) + 2H2(g)',
      species: [
        { formula: 'Si', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'NaOH', role: 'reactant', coeff: 2, phase: 'aq' },
        { formula: 'H2O', role: 'reactant', coeff: 1, phase: 'l' },
        { formula: 'Na2SiO3', role: 'product', coeff: 1, phase: 'aq' },
        { formula: 'H2', role: 'product', coeff: 2, phase: 'g' },
      ],
      deltaH_kJ_per_mol: -424.0,
      conditions: { activation: 'warming', minTemp_c: 45, activationNote_vi: 'Đun ấm dung dịch NaOH để hòa tan tinh thể Silic.' },
      kinetics: { model: 'surface_limited', halfTime_s: 4.5 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive'],
    },
    visual: {
      duration_s: 8.5,
      timeline: [
        { id: 'bubbles', atom: 'nucleateBubbles', anchor: 'bottom', window: [0.08, 0.94], intensity: 1.05, params: { bubbleRate: 36, meanRadius_mm: 1.0, gasSpecies: 'H2' } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.08, 0.94], intensity: 0.75, params: { initialShape: 'chip', erosionRate: 0.14 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.04,
        gasesOffgassed: [{ species: 'H2', mol: 'fromLedger', escaped: true }],
      },
    },
    explain: {
      observation_vi: 'Mảnh tinh thể Silic xám ánh kim xanh sủi bọt khí H₂ liên tục trong dung dịch NaOH ấm và tan dần tạo dung dịch natri silicat trong suốt.',
      observation_en: 'Lustrous blue-grey silicon chips evolve steady H2 bubbles in warm NaOH, dissolving into clear sodium silicate.',
      why_vi: 'Silic phản ứng với kiềm mạnh khi đun ấm giải phóng lượng H₂ gấp đôi số mol Si.',
      why_en: 'Warm alkali oxidizes elemental silicon to silicate while liberating 2 mol H2 per mol Si.',
    },
    confidence: 1.0,
  },

  // 22. P: 4P + 5O2 -> 2P2O5 (Red Phosphorus "Sun" in Pure O2 + Towering Snow-White P4O10 Smoke!)
  {
    schema: 'chemdex.program/1',
    id: 'red_p_o2_sun',
    provenance: 'handcrafted',
    chemistry: {
      equation: '4P(s) + 5O2(g) -> 2P2O5(s)',
      species: [
        { formula: 'P', role: 'reactant', coeff: 4, phase: 's', hazards: ['GHS02_flammable'] },
        { formula: 'O2', role: 'reactant', coeff: 5, phase: 'g' },
        { formula: 'P2O5', role: 'product', coeff: 2, phase: 's', colorHex: '#ffffff' },
      ],
      deltaH_kJ_per_mol: -2984.0,
      conditions: { activation: 'ignition', activationNote_vi: 'Đốt nóng photpho đỏ trên muôi rồi đưa vào bình khí O₂.' },
      kinetics: { model: 'heat_activated', halfTime_s: 0.9 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive'],
    },
    visual: {
      duration_s: 7.8,
      timeline: [
        { id: 'sun_glow', atom: 'incandescentGlow', anchor: 'bulk', window: [0.04, 0.8], intensity: 2.4, params: { glowIntensity: 6.4, glowColor: '#fef08a' } },
        { id: 'p4o10_smoke', atom: 'smokeBillow', anchor: 'rim', window: [0.1, 0.98], intensity: 2.2, params: { smokeColor: '#ffffff', density: 1.9 } },
        { id: 'wall_snow', atom: 'headspaceFog', anchor: 'wall', window: [0.16, 0.98], intensity: 1.6, params: { colorHex: '#ffffff' } },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [{ formula: 'P2O5', mass_g: 'fromLedger', morphologyChange: 'snow_white_powder' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Photpho đỏ bùng cháy trong khí O₂ tỏa ánh sáng vàng-trắng chói lòa như một "mặt trời thu nhỏ" và phun ngập bình đám khói trắng dày đặc như tuyết của P₄O₁₀ (P₂O₅)!',
      observation_en: 'Red phosphorus ignites in pure O2 into a blinding yellow-white glowing "sun", filling the flask with towering snow-white P4O10 smoke.',
      why_vi: 'Phản ứng tỏa nhiệt cực lớn (-2984 kJ/mol) tạo tinh thể siêu mịn P₄O₁₀ lơ lửng dày đặc như mây tuyết.',
      why_en: 'Massive exothermic oxidation (-2984 kJ/mol) generates dense microcrystalline white P4O10 smoke.',
    },
    confidence: 1.0,
  },

  // 23. P4: P4 + 5O2 -> P4O10 (White Phosphorus Pale-Green Glow & Spontaneous Ignition!)
  {
    schema: 'chemdex.program/1',
    id: 'white_p4_autoignite',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'P4(s) + 5O2(g) -> P4O10(s)',
      species: [
        { formula: 'P4', role: 'reactant', coeff: 1, phase: 's', hazards: ['GHS02_flammable', 'GHS06_toxic'] },
        { formula: 'O2', role: 'reactant', coeff: 5, phase: 'g' },
        { formula: 'P4O10', role: 'product', coeff: 1, phase: 's', colorHex: '#ffffff' },
      ],
      deltaH_kJ_per_mol: -2984.0,
      conditions: { activation: 'contact', activationNote_vi: 'Photpho trắng P₄ tự phát quang xanh lục và tự bốc cháy ngay ngoài không khí (>34 °C).' },
      kinetics: { model: 'induction_then_fast', halfTime_s: 0.85, induction_s: 1.2 },
      hazards: ['GHS02_flammable', 'GHS05_corrosive', 'GHS06_toxic'],
    },
    visual: {
      duration_s: 8.2,
      timeline: [
        { id: 'chemi_glow', atom: 'luminolAndGlowstick', anchor: 'bottom', window: [0.0, 0.25], intensity: 1.45, params: { glowColor: '#86efac' } },
        { id: 'sun_flare', atom: 'incandescentGlow', anchor: 'bulk', window: [0.16, 0.84], intensity: 2.5, params: { glowIntensity: 6.5, glowColor: '#fef08a' } },
        { id: 'smoke', atom: 'smokeBillow', anchor: 'rim', window: [0.14, 0.98], intensity: 2.3, params: { smokeColor: '#ffffff', density: 2.0 } },
      ],
      after: {
        liquidColor: '#ffffff',
        liquidOpacity: 0.0,
        turbidity: 0.0,
        solidsRemaining: [{ formula: 'P4O10', mass_g: 'fromLedger', morphologyChange: 'snow_white_powder' }],
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Photpho trắng có thể phát sáng yếu khi oxi hóa chậm. Nếu bắt cháy, ánh sáng mạnh hơn và tạo khói oxit trắng.',
      observation_en: 'White phosphorus may glow faintly during slow oxidation. Ignition produces a brighter flame and white oxide smoke.',
      why_vi: 'Cấu trúc tứ diện P₄ có sức căng vòng lớn (góc 60°) nên oxi hóa tự phát ngay ở nhiệt độ thường.',
      why_en: 'Strained tetrahedral P4 rings (60° bond angles) oxidize spontaneously in air with green chemiluminescence leading to autoignition.',
    },
    confidence: 1.0,
  },

  // 24. P: P2O5 + 3H2O -> 2H3PO4 (Violent Exothermic Hissing Dissolution)
  {
    schema: 'chemdex.program/1',
    id: 'p2o5_water_hiss',
    provenance: 'handcrafted',
    chemistry: {
      equation: 'P2O5(s) + 3H2O(l) -> 2H3PO4(aq)',
      species: [
        { formula: 'P2O5', role: 'reactant', coeff: 1, phase: 's' },
        { formula: 'H2O', role: 'reactant', coeff: 3, phase: 'l' },
        { formula: 'H3PO4', role: 'product', coeff: 2, phase: 'aq' },
      ],
      deltaH_kJ_per_mol: -188.0,
      conditions: { activation: 'contact' },
      kinetics: { model: 'instant', halfTime_s: 0.65 },
      hazards: ['GHS05_corrosive'],
    },
    visual: {
      duration_s: 4.8,
      timeline: [
        { id: 'steam', atom: 'thermalSteam', anchor: 'surface', window: [0.02, 0.85], intensity: 1.65, params: { steamDensity: 1.35 } },
        { id: 'erosion', atom: 'solidErosion', anchor: 'bottom', window: [0.02, 0.72], intensity: 1.25, params: { initialShape: 'powder', erosionRate: 0.35 } },
      ],
      after: {
        liquidColor: '#f8fafc',
        liquidOpacity: 0.96,
        turbidity: 0.02,
        gasesOffgassed: [],
      },
    },
    explain: {
      observation_vi: 'Bột trắng tuyết P₂O₅ xèo mạnh bốc hơi nước nóng khi gặp nước, tan nhanh thành dung dịch axit H₃PO₄ làm quỳ tím hóa đỏ!',
      observation_en: 'Snow-white P2O5 powder hisses vigorously with rising steam on touching water, rapidly dissolving into acidic H3PO4.',
      why_vi: 'P₂O₅ (P₄O₁₀) là chất hút nước cực mạnh, phản ứng hydrat hóa tỏa nhiệt lớn sinh axit photphoric.',
      why_en: 'Strongly exothermic hydration of hygroscopic P4O10 boils contact water droplets and forms phosphoric acid.',
    },
    confidence: 1.0,
  },
];
